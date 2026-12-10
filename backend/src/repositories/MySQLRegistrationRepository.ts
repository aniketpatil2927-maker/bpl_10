import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { getPool } from '../config/database';
import { AppError } from '../middleware/errorHandler';
import { Registration, Team } from '../models/types';
import { generateNextRegistrationNumber } from '../utils/registrationNumber';
import {
  CreateRegistrationRepoInput,
  DashboardSummaryResult,
  RegistrationFilterParams,
  RegistrationRepository,
  UpdateRegistrationRepoInput,
} from './interfaces';

export function mapMySqlRegistrationRow(row: RowDataPacket): Registration {
  return {
    id: Number(row.id),
    registration_no: String(row.registration_no),
    owner_name: String(row.owner_name),
    mobile: String(row.mobile),
    whatsapp_number: row.whatsapp_number ? String(row.whatsapp_number) : String(row.mobile),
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

export class MySQLRegistrationRepository implements RegistrationRepository {
  async findByMobile(mobile: string): Promise<Registration | null> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM registrations WHERE mobile = ? LIMIT 1`,
      [mobile]
    );
    return rows.length ? mapMySqlRegistrationRow(rows[0]) : null;
  }

  async findByMobileExcludingId(
    mobile: string,
    excludeId: number
  ): Promise<Registration | null> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM registrations WHERE mobile = ? AND id != ? LIMIT 1`,
      [mobile, excludeId]
    );
    return rows.length ? mapMySqlRegistrationRow(rows[0]) : null;
  }

  async create(input: CreateRegistrationRepoInput): Promise<Registration> {
    const conn = await getPool().getConnection();
    let createdId = 0;

    try {
      await conn.beginTransaction();
      const registrationNo = await generateNextRegistrationNumber(conn, 10);

      const [res] = await conn.query<ResultSetHeader>(
        `INSERT INTO registrations (
          registration_no, owner_name, mobile, whatsapp_number, gender, team_id, team_name,
          co_owner_name, feedback, declaration_accepted, status, submitted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
        [
          registrationNo,
          input.owner_name,
          input.mobile,
          input.mobile,
          input.gender,
          input.team_id,
          input.team_name,
          input.co_owner_name,
          input.feedback,
          input.declaration_accepted ? 1 : 0,
        ]
      );

      createdId = res.insertId;
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    const created = await this.findById(createdId);
    if (!created) {
      throw new AppError('Registration could not be loaded after creation.', 500);
    }
    return created;
  }

  async findByRegistrationNo(registrationNo: string): Promise<Registration | null> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM registrations WHERE registration_no = ? LIMIT 1`,
      [registrationNo.trim().toUpperCase()]
    );
    return rows.length ? mapMySqlRegistrationRow(rows[0]) : null;
  }

  async findById(id: number): Promise<Registration | null> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM registrations WHERE id = ? LIMIT 1`,
      [id]
    );
    return rows.length ? mapMySqlRegistrationRow(rows[0]) : null;
  }

  async updateById(
    id: number,
    input: UpdateRegistrationRepoInput
  ): Promise<Registration> {
    await getPool().query(
      `UPDATE registrations SET
        owner_name = ?, mobile = ?, whatsapp_number = ?, gender = ?, team_id = ?, team_name = ?,
        co_owner_name = ?, feedback = ?, status = ?, final_bid_amount = ?,
        payment_received = ?, office_notes = ?
       WHERE id = ?`,
      [
        input.owner_name,
        input.mobile,
        input.mobile,
        input.gender,
        input.team_id,
        input.team_name,
        input.co_owner_name,
        input.feedback,
        input.status,
        input.final_bid_amount,
        input.payment_received ? 1 : 0,
        input.office_notes,
        id,
      ]
    );

    const updated = await this.findById(id);
    if (!updated) {
      throw new AppError('Registration not found.', 404, 'NOT_FOUND');
    }
    return updated;
  }

  async updateDocumentPaths(
    id: number,
    pdfPath: string | null,
    imagePath: string | null
  ): Promise<void> {
    await getPool().query(
      `UPDATE registrations SET pdf_path = ?, image_path = ? WHERE id = ?`,
      [pdfPath, imagePath, id]
    );
  }

  async deleteById(id: number): Promise<void> {
    await getPool().query(`DELETE FROM registrations WHERE id = ?`, [id]);
  }

  async list(filters: RegistrationFilterParams) {
    const page = Math.max(1, filters.page);
    const limit = Math.min(100, Math.max(1, filters.limit));
    const offset = (page - 1) * limit;
    const { whereSql, params } = buildWhereClause(filters);

    const [countRows] = await getPool().query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM registrations ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);

    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM registrations ${whereSql} ORDER BY submitted_at DESC, id DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      items: rows.map(mapMySqlRegistrationRow),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async listAllForExport(
    filters: Partial<RegistrationFilterParams>
  ): Promise<Registration[]> {
    const { whereSql, params } = buildWhereClause(filters);
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM registrations ${whereSql} ORDER BY submitted_at DESC, id DESC`,
      params
    );
    return rows.map(mapMySqlRegistrationRow);
  }

  async getDashboardSummary(_teams: Team[]): Promise<DashboardSummaryResult> {
    const pool = getPool();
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
        t.id, t.code, t.name_marathi, t.name_english, t.accent_color, t.status,
        COUNT(r.id) AS registration_count,
        SUM(CASE WHEN r.status = 'approved' THEN 1 ELSE 0 END) AS approved_count
      FROM teams t
      LEFT JOIN registrations r ON r.team_id = t.id AND r.status != 'rejected'
      GROUP BY t.id
      ORDER BY t.display_order ASC, t.id ASC
    `);

    const [dailyRows] = await pool.query<RowDataPacket[]>(`
      SELECT DATE_FORMAT(submitted_at, '%Y-%m-%d') AS reg_date, COUNT(*) AS count
      FROM registrations
      WHERE submitted_at >= DATE_SUB(CURDATE(), INTERVAL 13 DAY)
      GROUP BY DATE_FORMAT(submitted_at, '%Y-%m-%d')
      ORDER BY reg_date ASC
    `);

    const [recentRows] = await pool.query<RowDataPacket[]>(`
      SELECT * FROM registrations ORDER BY submitted_at DESC, id DESC LIMIT 6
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
      recentRegistrations: recentRows.map(mapMySqlRegistrationRow),
    };
  }
}
