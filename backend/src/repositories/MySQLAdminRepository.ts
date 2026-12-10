import bcrypt from 'bcryptjs';
import type { RowDataPacket } from 'mysql2/promise';
import { getPool } from '../config/database';
import { AdminUser } from '../models/types';
import { AdminRepository } from './interfaces';

export class MySQLAdminRepository implements AdminRepository {
  async findByEmail(email: string): Promise<AdminUser | null> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM admin_users WHERE email = ? LIMIT 1`,
      [email.toLowerCase().trim()]
    );
    return rows.length ? (rows[0] as unknown as AdminUser) : null;
  }

  async verifyPassword(admin: AdminUser, plainPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, admin.password_hash);
  }

  async updateLastLogin(id: number): Promise<void> {
    await getPool().query(`UPDATE admin_users SET last_login_at = NOW() WHERE id = ?`, [id]);
  }

  async findById(id: number): Promise<AdminUser | null> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM admin_users WHERE id = ? LIMIT 1`,
      [id]
    );
    return rows.length ? (rows[0] as unknown as AdminUser) : null;
  }

  async updatePasswordHash(id: number, newPassword: string): Promise<void> {
    const hash = await bcrypt.hash(newPassword, 12);
    await getPool().query(`UPDATE admin_users SET password_hash = ? WHERE id = ?`, [hash, id]);
  }
}
