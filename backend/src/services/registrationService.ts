import fs from 'fs';
import path from 'path';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/database';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { Registration, Team } from '../models/types';
import { generateNextRegistrationNumber } from '../utils/registrationNumber';
import { normalizeIndianMobile, sanitizeText } from '../utils/sanitize';
import { CreateRegistrationInput } from '../validators/registrationValidator';
import { generateRegistrationDocuments } from './documentGenerator';
import { getSettings } from './settingsService';

export function mapRegistrationRow(row: RowDataPacket): Registration {
  return {
    id: Number(row.id),
    registration_no: String(row.registration_no),
    owner_name: String(row.owner_name),
    mobile: String(row.mobile),
    gender: row.gender,
    team_id: Number(row.team_id),
    team_name: String(row.team_name),
    co_owner_name: row.co_owner_name ? String(row.co_owner_name) : null,
    feedback: row.feedback ? String(row.feedback) : null,
    declaration_accepted: Boolean(row.declaration_accepted),
    status: row.status,
    final_bid_amount:
      row.final_bid_amount !== null && row.final_bid_amount !== undefined
        ? Number(row.final_bid_amount)
        : null,
    payment_received: Boolean(row.payment_received),
    office_notes: row.office_notes ? String(row.office_notes) : null,
    submitted_at: new Date(row.submitted_at),
    pdf_path: row.pdf_path ? String(row.pdf_path) : null,
    image_path: row.image_path ? String(row.image_path) : null,
    created_at: new Date(row.created_at),
    updated_at: new Date(row.updated_at),
  };
}

export async function getActiveTeams(): Promise<Team[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM teams WHERE status = 'active' ORDER BY display_order ASC, id ASC`
  );
  return rows as unknown as Team[];
}

export async function createPublicRegistration(input: CreateRegistrationInput) {
  const settings = await getSettings();
  const normalizedMobile = normalizeIndianMobile(input.mobile);
  const ownerName = sanitizeText(input.owner_name);
  const coOwnerName = sanitizeText(input.co_owner_name) || null;
  const feedback = sanitizeText(input.feedback) || null;

  const conn = await pool.getConnection();
  let createdRegId = 0;
  let registrationNo = '';

  try {
    await conn.beginTransaction();

    // Check duplicate mobile rule if enabled
    if (settings.prevent_duplicate_mobile) {
      const [existing] = await conn.query<RowDataPacket[]>(
        `SELECT id, registration_no FROM registrations WHERE mobile = ? LIMIT 1`,
        [normalizedMobile]
      );
      if (existing.length > 0) {
        throw new AppError(
          `हा मोबाईल क्रमांक (${normalizedMobile}) आधीच नोंदणीकृत आहे (नोंदणी क्र.: ${existing[0].registration_no}).`,
          409,
          'DUPLICATE_MOBILE'
        );
      }
    }

    // Verify selected team exists & is active
    const [teamRows] = await conn.query<RowDataPacket[]>(
      `SELECT id, name_marathi FROM teams WHERE id = ? AND status = 'active' LIMIT 1`,
      [input.team_id]
    );
    if (teamRows.length === 0) {
      throw new AppError('कृपया वैध सक्रिय संघ निवडा.', 400, 'INVALID_TEAM');
    }
    const teamName = String(teamRows[0].name_marathi);

    // Atomic unique registration number generation
    registrationNo = await generateNextRegistrationNumber(conn, env.registrationYear);

    const [insertResult] = await conn.query<ResultSetHeader>(
      `INSERT INTO registrations (
        registration_no,
        owner_name,
        mobile,
        gender,
        team_id,
        team_name,
        co_owner_name,
        feedback,
        declaration_accepted,
        status,
        submitted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
      [
        registrationNo,
        ownerName,
        normalizedMobile,
        input.gender,
        input.team_id,
        teamName,
        coOwnerName,
        feedback,
        input.declaration_accepted ? 1 : 0,
      ]
    );

    createdRegId = insertResult.insertId;
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  // Fetch inserted record & generate documents
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM registrations WHERE id = ? LIMIT 1`,
    [createdRegId]
  );
  const registration = mapRegistrationRow(rows[0]);
  const teams = await getActiveTeams();

  let documentReady = false;
  let documentError: string | null = null;

  try {
    const generated = await generateRegistrationDocuments({
      registration,
      teams,
      settings,
    });

    await pool.query(
      `UPDATE registrations SET pdf_path = ?, image_path = ? WHERE id = ?`,
      [generated.pdfPath, generated.imagePath, registration.id]
    );
    registration.pdf_path = generated.pdfPath;
    registration.image_path = generated.imagePath;
    documentReady = true;
  } catch (docErr) {
    console.error('[Document Generation Failed]', docErr);
    documentError = 'Document generation failed.';
  }

  return {
    registration: toPublicRegistrationDto(registration),
    documentReady,
    documentError,
  };
}

export function toPublicRegistrationDto(reg: Registration) {
  return {
    registration_no: reg.registration_no,
    owner_name: reg.owner_name,
    mobile: reg.mobile,
    gender: reg.gender,
    team_id: reg.team_id,
    team_name: reg.team_name,
    co_owner_name: reg.co_owner_name,
    feedback: reg.feedback,
    status: reg.status,
    submitted_at: reg.submitted_at,
    has_pdf: Boolean(reg.pdf_path),
    has_image: Boolean(reg.image_path),
  };
}

export async function getPublicRegistrationStatus(registrationNo: string) {
  const cleanNo = registrationNo.trim().toUpperCase();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM registrations WHERE registration_no = ? LIMIT 1`,
    [cleanNo]
  );
  if (rows.length === 0) {
    throw new AppError('नोंदणी क्रमांक सापडला नाही.', 404, 'NOT_FOUND');
  }
  return toPublicRegistrationDto(mapRegistrationRow(rows[0]));
}

export async function resolveDocumentFileByRegNo(
  registrationNo: string,
  type: 'pdf' | 'png'
): Promise<{ fullPath: string; filename: string }> {
  const cleanNo = registrationNo.trim().toUpperCase();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM registrations WHERE registration_no = ? LIMIT 1`,
    [cleanNo]
  );

  if (rows.length === 0) {
    throw new AppError('Registration not found.', 404, 'NOT_FOUND');
  }

  const reg = mapRegistrationRow(rows[0]);
  const storedFile = type === 'pdf' ? reg.pdf_path : reg.image_path;

  if (!storedFile) {
    // Generate on-demand if missing
    const teams = await getActiveTeams();
    const settings = await getSettings();
    const generated = await generateRegistrationDocuments({
      registration: reg,
      teams,
      settings,
    });
    await pool.query(
      `UPDATE registrations SET pdf_path = ?, image_path = ? WHERE id = ?`,
      [generated.pdfPath, generated.imagePath, reg.id]
    );
    const targetFile = type === 'pdf' ? generated.pdfPath : generated.imagePath;
    const safeBase = path.basename(targetFile);
    return {
      fullPath: path.join(env.storageDir, safeBase),
      filename: safeBase,
    };
  }

  const safeBase = path.basename(storedFile);
  const fullPath = path.join(env.storageDir, safeBase);

  if (!fs.existsSync(fullPath)) {
    const teams = await getActiveTeams();
    const settings = await getSettings();
    const generated = await generateRegistrationDocuments({
      registration: reg,
      teams,
      settings,
    });
    await pool.query(
      `UPDATE registrations SET pdf_path = ?, image_path = ? WHERE id = ?`,
      [generated.pdfPath, generated.imagePath, reg.id]
    );
    const targetFile = type === 'pdf' ? generated.pdfPath : generated.imagePath;
    const rebuiltBase = path.basename(targetFile);
    return {
      fullPath: path.join(env.storageDir, rebuiltBase),
      filename: rebuiltBase,
    };
  }

  return { fullPath, filename: safeBase };
}
