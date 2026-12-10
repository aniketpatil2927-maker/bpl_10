import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/database';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { AdminUser, Registration, Team } from '../models/types';
import { normalizeIndianMobile, sanitizeText } from '../utils/sanitize';
import { generateRegistrationDocuments } from './documentGenerator';
import { getActiveTeams, mapRegistrationRow } from './registrationService';
import { getSettings } from './settingsService';

export interface RegistrationFilterParams {
  page: number;
  limit: number;
  search?: string;
  teamId?: number;
  gender?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}

export async function loginAdmin(email: string, password: string, rememberMe = false) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM admin_users WHERE email = ? LIMIT 1`,
    [email.toLowerCase().trim()]
  );

  if (rows.length === 0) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const admin = rows[0] as unknown as AdminUser;
  if (admin.status !== 'active') {
    throw new AppError('Admin account is disabled.', 403, 'ACCOUNT_DISABLED');
  }

  const match = await bcrypt.compare(password, admin.password_hash);
  if (!match) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  await pool.query(`UPDATE admin_users SET last_login_at = NOW() WHERE id = ?`, [admin.id]);

  const signOptions: SignOptions = {
    expiresIn: (rememberMe ? '7d' : env.jwtExpiresIn) as SignOptions['expiresIn'],
  };

  const token = jwt.sign(
    {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    },
    env.jwtSecret,
    signOptions
  );

  return {
    token,
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
  };
}

export async function getDashboardData() {
  const [summaryRows] = await pool.query<RowDataPacket[]>(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN DATE(submitted_at) = CURDATE() THEN 1 ELSE 0 END) AS today,
      SUM(CASE WHEN gender = 'male' THEN 1 ELSE 0 END) AS male,
      SUM(CASE WHEN gender = 'female' THEN 1 ELSE 0 END) AS female,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
      SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
      COUNT(DISTINCT CASE WHEN status != 'rejected' THEN team_id END) AS teams_filled
    FROM registrations
  `);

  const [teamRows] = await pool.query<RowDataPacket[]>(`
    SELECT
      t.id,
      t.code,
      t.name_marathi,
      t.name_english,
      t.accent_color,
      t.status,
      COUNT(r.id) AS registration_count,
      SUM(CASE WHEN r.status = 'approved' THEN 1 ELSE 0 END) AS approved_count
    FROM teams t
    LEFT JOIN registrations r ON r.team_id = t.id AND r.status != 'rejected'
    GROUP BY t.id
    ORDER BY t.display_order ASC, t.id ASC
  `);

  const [dailyRows] = await pool.query<RowDataPacket[]>(`
    SELECT
      DATE_FORMAT(submitted_at, '%Y-%m-%d') AS reg_date,
      COUNT(*) AS count
    FROM registrations
    WHERE submitted_at >= DATE_SUB(CURDATE(), INTERVAL 13 DAY)
    GROUP BY DATE_FORMAT(submitted_at, '%Y-%m-%d')
    ORDER BY reg_date ASC
  `);

  const [recentRows] = await pool.query<RowDataPacket[]>(`
    SELECT * FROM registrations
    ORDER BY submitted_at DESC, id DESC
    LIMIT 6
  `);

  const summary = summaryRows[0] || {};
  return {
    stats: {
      total: Number(summary.total || 0),
      today: Number(summary.today || 0),
      male: Number(summary.male || 0),
      female: Number(summary.female || 0),
      pending: Number(summary.pending || 0),
      approved: Number(summary.approved || 0),
      rejected: Number(summary.rejected || 0),
      teamsFilled: Number(summary.teams_filled || 0),
      totalTeams: teamRows.filter((t) => t.status === 'active').length,
    },
    teamStats: teamRows.map((t) => ({
      id: Number(t.id),
      code: String(t.code),
      name_marathi: String(t.name_marathi),
      name_english: String(t.name_english),
      accent_color: String(t.accent_color),
      status: String(t.status),
      count: Number(t.registration_count || 0),
      approvedCount: Number(t.approved_count || 0),
    })),
    dailyCounts: dailyRows.map((d) => ({
      date: String(d.reg_date),
      count: Number(d.count || 0),
    })),
    recentRegistrations: recentRows.map(mapRegistrationRow),
  };
}

function buildWhereClause(filters: Partial<RegistrationFilterParams>) {
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (filters.search && filters.search.trim()) {
    const term = `%${filters.search.trim()}%`;
    conditions.push(
      `(registration_no LIKE ? OR owner_name LIKE ? OR mobile LIKE ? OR co_owner_name LIKE ? OR team_name LIKE ?)`
    );
    params.push(term, term, term, term, term);
  }

  if (filters.teamId) {
    conditions.push(`team_id = ?`);
    params.push(filters.teamId);
  }

  if (filters.gender && ['male', 'female'].includes(filters.gender)) {
    conditions.push(`gender = ?`);
    params.push(filters.gender);
  }

  if (filters.status && ['pending', 'approved', 'rejected'].includes(filters.status)) {
    conditions.push(`status = ?`);
    params.push(filters.status);
  }

  if (filters.dateFrom) {
    conditions.push(`DATE(submitted_at) >= ?`);
    params.push(filters.dateFrom);
  }

  if (filters.dateTo) {
    conditions.push(`DATE(submitted_at) <= ?`);
    params.push(filters.dateTo);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { whereSql, params };
}

export async function listRegistrations(filters: RegistrationFilterParams) {
  const page = Math.max(1, filters.page);
  const limit = Math.min(100, Math.max(1, filters.limit));
  const offset = (page - 1) * limit;

  const { whereSql, params } = buildWhereClause(filters);

  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM registrations ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM registrations ${whereSql} ORDER BY submitted_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map(mapRegistrationRow),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function listAllRegistrationsForExport(
  filters: Partial<RegistrationFilterParams>
): Promise<Registration[]> {
  const { whereSql, params } = buildWhereClause(filters);
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM registrations ${whereSql} ORDER BY submitted_at DESC, id DESC`,
    params
  );
  return rows.map(mapRegistrationRow);
}

export async function getRegistrationById(id: number): Promise<Registration> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM registrations WHERE id = ? LIMIT 1`,
    [id]
  );
  if (rows.length === 0) {
    throw new AppError('Registration not found.', 404, 'NOT_FOUND');
  }
  return mapRegistrationRow(rows[0]);
}

export async function updateRegistrationById(
  id: number,
  input: {
    owner_name: string;
    mobile: string;
    gender: 'male' | 'female';
    team_id: number;
    co_owner_name?: string | null;
    feedback?: string | null;
    status: 'pending' | 'approved' | 'rejected';
    final_bid_amount?: number | null;
    payment_received?: boolean;
    office_notes?: string | null;
  }
): Promise<Registration> {
  const existing = await getRegistrationById(id);
  const settings = await getSettings();
  const normalizedMobile = normalizeIndianMobile(input.mobile);

  if (settings.prevent_duplicate_mobile && normalizedMobile !== existing.mobile) {
    const [dupRows] = await pool.query<RowDataPacket[]>(
      `SELECT id FROM registrations WHERE mobile = ? AND id != ? LIMIT 1`,
      [normalizedMobile, id]
    );
    if (dupRows.length > 0) {
      throw new AppError(
        `Mobile number ${normalizedMobile} is already used by another registration.`,
        409,
        'DUPLICATE_MOBILE'
      );
    }
  }

  const [teamRows] = await pool.query<RowDataPacket[]>(
    `SELECT id, name_marathi FROM teams WHERE id = ? LIMIT 1`,
    [input.team_id]
  );
  if (teamRows.length === 0) {
    throw new AppError('Selected team not found.', 400, 'INVALID_TEAM');
  }

  const teamName = String(teamRows[0].name_marathi);

  await pool.query(
    `UPDATE registrations SET
      owner_name = ?,
      mobile = ?,
      gender = ?,
      team_id = ?,
      team_name = ?,
      co_owner_name = ?,
      feedback = ?,
      status = ?,
      final_bid_amount = ?,
      payment_received = ?,
      office_notes = ?
     WHERE id = ?`,
    [
      sanitizeText(input.owner_name),
      normalizedMobile,
      input.gender,
      input.team_id,
      teamName,
      sanitizeText(input.co_owner_name) || null,
      sanitizeText(input.feedback) || null,
      input.status,
      input.final_bid_amount ?? null,
      input.payment_received ? 1 : 0,
      sanitizeText(input.office_notes) || null,
      id,
    ]
  );

  const updated = await getRegistrationById(id);
  const teams = await getActiveTeams();

  const generated = await generateRegistrationDocuments({
    registration: updated,
    teams,
    settings,
  });

  await pool.query(
    `UPDATE registrations SET pdf_path = ?, image_path = ? WHERE id = ?`,
    [generated.pdfPath, generated.imagePath, id]
  );

  return getRegistrationById(id);
}

export async function deleteRegistrationById(id: number): Promise<void> {
  const existing = await getRegistrationById(id);
  await pool.query(`DELETE FROM registrations WHERE id = ?`, [id]);

  for (const relFile of [existing.pdf_path, existing.image_path]) {
    if (relFile) {
      const fullPath = path.join(env.storageDir, path.basename(relFile));
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    }
  }
}

export async function getAllTeamsForAdmin(): Promise<Team[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM teams ORDER BY display_order ASC, id ASC`
  );
  return rows as unknown as Team[];
}

export async function changeAdminPassword(
  adminId: number,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, password_hash FROM admin_users WHERE id = ? LIMIT 1`,
    [adminId]
  );
  if (rows.length === 0) {
    throw new AppError('Admin user not found.', 404);
  }
  const valid = await bcrypt.compare(currentPassword, String(rows[0].password_hash));
  if (!valid) {
    throw new AppError('Current password is incorrect.', 400);
  }
  const newHash = await bcrypt.hash(newPassword, 12);
  await pool.query(`UPDATE admin_users SET password_hash = ? WHERE id = ?`, [newHash, adminId]);
}
