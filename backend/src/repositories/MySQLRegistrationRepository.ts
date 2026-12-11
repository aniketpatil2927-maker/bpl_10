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
    player_name: String(row.player_name || ''),
    mobile: String(row.mobile),
    whatsapp_number: row.whatsapp_number ? String(row.whatsapp_number) : String(row.mobile),
    alternate_mobile: row.alternate_mobile ? String(row.alternate_mobile) : null,
    player_role: row.player_role || 'batsman',
    jersey_name: String(row.jersey_name || ''),
    jersey_number: String(row.jersey_number || ''),
    jersey_size: String(row.jersey_size || '38'),
    jersey_size_other: row.jersey_size_other ? String(row.jersey_size_other) : null,
    track_pant_size: String(row.track_pant_size || '32'),
    bpl_experience: String(row.bpl_experience || 'नाही'),
    availability: row.availability || 'both',
    photo_data: row.photo_data ? String(row.photo_data) : null,
    declaration_accepted: Boolean(row.declaration_accepted),
    status: row.status,
    assigned_team_id:
      row.assigned_team_id !== null && row.assigned_team_id !== undefined
        ? Number(row.assigned_team_id)
        : null,
    assigned_team_name: row.assigned_team_name ? String(row.assigned_team_name) : null,
    fee_paid: Boolean(row.fee_paid),
    deposit_paid: Boolean(row.deposit_paid),
    kit_issued: Boolean(row.kit_issued),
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
      `(registration_no LIKE ? OR player_name LIKE ? OR mobile LIKE ? OR alternate_mobile LIKE ? OR jersey_name LIKE ? OR jersey_number LIKE ?)`
    );
    params.push(term, term, term, term, term, term);
  }

  if (filters.playerRole && ['batsman', 'bowler', 'all_rounder', 'wk'].includes(filters.playerRole)) {
    conditions.push(`player_role = ?`);
    params.push(filters.playerRole);
  }

  if (filters.availability && ['feb_28', 'mar_1', 'both'].includes(filters.availability)) {
    conditions.push(`availability = ?`);
    params.push(filters.availability);
  }

  if (filters.teamId) {
    conditions.push(`assigned_team_id = ?`);
    params.push(filters.teamId);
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
          registration_no, player_name, mobile, whatsapp_number, alternate_mobile,
          player_role, jersey_name, jersey_number, jersey_size, jersey_size_other,
          track_pant_size, bpl_experience, availability, photo_data,
          declaration_accepted, status, submitted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
        [
          registrationNo,
          input.player_name,
          input.mobile,
          input.mobile,
          input.alternate_mobile,
          input.player_role,
          input.jersey_name,
          input.jersey_number,
          input.jersey_size,
          input.jersey_size_other,
          input.track_pant_size,
          input.bpl_experience,
          input.availability,
          input.photo_data,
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
        player_name = ?, mobile = ?, whatsapp_number = ?, alternate_mobile = ?,
        player_role = ?, jersey_name = ?, jersey_number = ?, jersey_size = ?,
        jersey_size_other = ?, track_pant_size = ?, bpl_experience = ?, availability = ?,
        status = ?, assigned_team_id = ?, assigned_team_name = ?,
        fee_paid = ?, deposit_paid = ?, kit_issued = ?, office_notes = ?
       WHERE id = ?`,
      [
        input.player_name,
        input.mobile,
        input.mobile,
        input.alternate_mobile,
        input.player_role,
        input.jersey_name,
        input.jersey_number,
        input.jersey_size,
        input.jersey_size_other,
        input.track_pant_size,
        input.bpl_experience,
        input.availability,
        input.status,
        input.assigned_team_id,
        input.assigned_team_name,
        input.fee_paid ? 1 : 0,
        input.deposit_paid ? 1 : 0,
        input.kit_issued ? 1 : 0,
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
        SUM(CASE WHEN player_role = 'batsman' THEN 1 ELSE 0 END) AS batsman,
        SUM(CASE WHEN player_role = 'bowler' THEN 1 ELSE 0 END) AS bowler,
        SUM(CASE WHEN player_role = 'all_rounder' THEN 1 ELSE 0 END) AS all_rounder,
        SUM(CASE WHEN player_role = 'wk' THEN 1 ELSE 0 END) AS wk,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
        SUM(CASE WHEN fee_paid = 1 THEN 1 ELSE 0 END) AS fee_paid_count,
        SUM(CASE WHEN deposit_paid = 1 THEN 1 ELSE 0 END) AS deposit_paid_count,
        SUM(CASE WHEN kit_issued = 1 THEN 1 ELSE 0 END) AS kit_issued_count
      FROM registrations
    `);

    const [availRows] = await pool.query<RowDataPacket[]>(`
      SELECT availability, COUNT(*) AS cnt
      FROM registrations
      GROUP BY availability
    `);

    const [jerseyRows] = await pool.query<RowDataPacket[]>(`
      SELECT
        CASE WHEN jersey_size = 'other' AND jersey_size_other IS NOT NULL AND jersey_size_other != ''
          THEN CONCAT('Other (', jersey_size_other, ')')
          ELSE jersey_size
        END AS sz,
        COUNT(*) AS cnt
      FROM registrations
      GROUP BY sz
      ORDER BY sz ASC
    `);

    const [teamRows] = await pool.query<RowDataPacket[]>(`
      SELECT
        t.id, t.code, t.name_marathi, t.name_english, t.accent_color, t.status,
        COUNT(r.id) AS registration_count,
        SUM(CASE WHEN r.status = 'approved' THEN 1 ELSE 0 END) AS approved_count
      FROM teams t
      LEFT JOIN registrations r ON r.assigned_team_id = t.id AND r.status != 'rejected'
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
    const batsman = Number(summary.batsman || 0);
    const bowler = Number(summary.bowler || 0);
    const allRounder = Number(summary.all_rounder || 0);
    const wicketKeeper = Number(summary.wk || 0);

    const availMap = new Map<string, number>();
    for (const row of availRows) {
      availMap.set(String(row.availability), Number(row.cnt || 0));
    }

    return {
      stats: {
        total: Number(summary.total || 0),
        today: Number(summary.today || 0),
        batsman,
        bowler,
        allRounder,
        wicketKeeper,
        pending: Number(summary.pending || 0),
        approved: Number(summary.approved || 0),
        rejected: Number(summary.rejected || 0),
        feePaidCount: Number(summary.fee_paid_count || 0),
        depositPaidCount: Number(summary.deposit_paid_count || 0),
        kitIssuedCount: Number(summary.kit_issued_count || 0),
      },
      roleStats: [
        {
          role: 'batsman',
          labelMarathi: 'फलंदाज',
          labelEnglish: 'Batsman',
          count: batsman,
          color: '#2563EB',
        },
        {
          role: 'bowler',
          labelMarathi: 'गोलंदाज',
          labelEnglish: 'Bowler',
          count: bowler,
          color: '#F97316',
        },
        {
          role: 'all_rounder',
          labelMarathi: 'अष्टपैलू',
          labelEnglish: 'All-Rounder',
          count: allRounder,
          color: '#10B981',
        },
        {
          role: 'wk',
          labelMarathi: 'यष्टीरक्षक',
          labelEnglish: 'WK',
          count: wicketKeeper,
          color: '#8B5CF6',
        },
      ],
      availabilityStats: [
        {
          availability: 'feb_28',
          labelMarathi: '२८ फेब्रुवारी २०२७',
          count: availMap.get('feb_28') ?? 0,
        },
        {
          availability: 'mar_1',
          labelMarathi: '१ मार्च २०२७',
          count: availMap.get('mar_1') ?? 0,
        },
        {
          availability: 'both',
          labelMarathi: 'दोन्ही दिवस उपलब्ध',
          count: availMap.get('both') ?? 0,
        },
      ],
      jerseySizeStats: jerseyRows.map((j) => ({
        size: String(j.sz),
        count: Number(j.cnt || 0),
      })),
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
