import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { AdminUser } from '../models/types';
import { AdminRepository } from './interfaces';
import { mockState } from './mockStore';

function safeTimingEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export class MockAdminRepository implements AdminRepository {
  private getTempAdmin(): AdminUser | null {
    if (!env.adminAuth.email || !env.adminAuth.password) {
      return null;
    }

    return {
      id: 1,
      name: env.adminAuth.name,
      email: env.adminAuth.email.toLowerCase(),
      password_hash: mockState.adminPasswordOverride || '',
      role: 'super_admin',
      status: 'active',
      last_login_at: mockState.adminLastLoginAt,
      created_at: new Date(),
      updated_at: new Date(),
    };
  }

  async findByEmail(email: string): Promise<AdminUser | null> {
    const tempAdmin = this.getTempAdmin();
    if (!tempAdmin) return null;
    if (tempAdmin.email !== email.toLowerCase().trim()) return null;
    return tempAdmin;
  }

  async verifyPassword(admin: AdminUser, plainPassword: string): Promise<boolean> {
    if (admin.password_hash) {
      return bcrypt.compare(plainPassword, admin.password_hash);
    }
    return safeTimingEqual(plainPassword, env.adminAuth.password);
  }

  async updateLastLogin(_id: number): Promise<void> {
    mockState.adminLastLoginAt = new Date();
  }

  async findById(id: number): Promise<AdminUser | null> {
    const tempAdmin = this.getTempAdmin();
    if (!tempAdmin || tempAdmin.id !== id) return null;
    return tempAdmin;
  }

  async updatePasswordHash(_id: number, newPassword: string): Promise<void> {
    mockState.adminPasswordOverride = await bcrypt.hash(newPassword, 12);
  }
}
