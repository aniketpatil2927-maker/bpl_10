import type { RowDataPacket } from 'mysql2/promise';
import { getPool } from '../config/database';
import { Team } from '../models/types';
import { TeamRepository } from './interfaces';

export class MySQLTeamRepository implements TeamRepository {
  async findActive(): Promise<Team[]> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM teams WHERE status = 'active' ORDER BY display_order ASC, id ASC`
    );
    return rows as unknown as Team[];
  }

  async findAll(): Promise<Team[]> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM teams ORDER BY display_order ASC, id ASC`
    );
    return rows as unknown as Team[];
  }

  async findById(id: number): Promise<Team | null> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM teams WHERE id = ? LIMIT 1`,
      [id]
    );
    return rows.length ? (rows[0] as unknown as Team) : null;
  }
}
