import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { Registration, Team } from '../models/types';
import {
  getAdminRepository,
  getRegistrationRepository,
  getTeamRepository,
} from '../repositories';
import { RegistrationFilterParams } from '../repositories/interfaces';
import { logger } from '../utils/logger';
import { normalizeIndianMobile, sanitizeText } from '../utils/sanitize';
import { generateRegistrationDocuments } from './documentGenerator';
import { getActiveTeams } from './registrationService';
import { getSettings } from './settingsService';
import { documentStorage } from './storage/LocalStorageService';

export type { RegistrationFilterParams };

export async function loginAdmin(email: string, password: string, rememberMe = false) {
  const adminRepo = getAdminRepository();
  const admin = await adminRepo.findByEmail(email);

  if (!admin) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (admin.status !== 'active') {
    throw new AppError('Admin account is disabled.', 403, 'ACCOUNT_DISABLED');
  }

  const match = await adminRepo.verifyPassword(admin, password);
  if (!match) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  await adminRepo.updateLastLogin(admin.id);
  logger.info('Admin login succeeded', { adminId: admin.id, role: admin.role });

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
  const teams = await getTeamRepository().findAll();
  return getRegistrationRepository().getDashboardSummary(teams);
}

export async function listRegistrations(filters: RegistrationFilterParams) {
  return getRegistrationRepository().list(filters);
}

export async function listAllRegistrationsForExport(
  filters: Partial<RegistrationFilterParams>
): Promise<Registration[]> {
  return getRegistrationRepository().listAllForExport(filters);
}

export async function getRegistrationById(id: number): Promise<Registration> {
  const reg = await getRegistrationRepository().findById(id);
  if (!reg) {
    throw new AppError('Registration not found.', 404, 'NOT_FOUND');
  }
  return reg;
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
  const regRepo = getRegistrationRepository();
  const teamRepo = getTeamRepository();
  const existing = await getRegistrationById(id);
  const settings = await getSettings();
  const normalizedMobile = normalizeIndianMobile(input.mobile);

  if (settings.prevent_duplicate_mobile && normalizedMobile !== existing.mobile) {
    const dup = await regRepo.findByMobileExcludingId(normalizedMobile, id);
    if (dup) {
      throw new AppError(
        `Mobile number ${normalizedMobile} is already used by another registration.`,
        409,
        'DUPLICATE_MOBILE'
      );
    }
  }

  const team = await teamRepo.findById(input.team_id);
  if (!team) {
    throw new AppError('Selected team not found.', 400, 'INVALID_TEAM');
  }

  const updated = await regRepo.updateById(id, {
    owner_name: sanitizeText(input.owner_name),
    mobile: normalizedMobile,
    gender: input.gender,
    team_id: input.team_id,
    team_name: team.name_marathi,
    co_owner_name: sanitizeText(input.co_owner_name) || null,
    feedback: sanitizeText(input.feedback) || null,
    status: input.status,
    final_bid_amount: input.final_bid_amount ?? null,
    payment_received: Boolean(input.payment_received),
    office_notes: sanitizeText(input.office_notes) || null,
  });

  try {
    const teams = await getActiveTeams();
    const generated = await generateRegistrationDocuments({
      registration: updated,
      teams,
      settings,
    });
    await regRepo.updateDocumentPaths(id, generated.pdfPath, generated.imagePath);
  } catch (err) {
    logger.warn('Document regeneration skipped on update', {
      registrationId: id,
      reason: err instanceof Error ? err.message : 'Renderer unavailable',
    });
  }

  return getRegistrationById(id);
}

export async function regenerateDocumentPathsForId(id: number): Promise<void> {
  const reg = await getRegistrationById(id);
  const [teams, settings] = await Promise.all([getActiveTeams(), getSettings()]);
  const generated = await generateRegistrationDocuments({
    registration: reg,
    teams,
    settings,
  });
  await getRegistrationRepository().updateDocumentPaths(
    reg.id,
    generated.pdfPath,
    generated.imagePath
  );
}

export async function deleteRegistrationById(id: number): Promise<void> {
  const existing = await getRegistrationById(id);
  await getRegistrationRepository().deleteById(id);

  for (const relFile of [existing.pdf_path, existing.image_path]) {
    if (relFile) {
      await documentStorage.deleteFile(relFile);
    }
  }
}

export async function getAllTeamsForAdmin(): Promise<Team[]> {
  return getTeamRepository().findAll();
}

export async function changeAdminPassword(
  adminId: number,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const adminRepo = getAdminRepository();
  const admin = await adminRepo.findById(adminId);
  if (!admin) {
    throw new AppError('Admin user not found.', 404);
  }
  const valid = await adminRepo.verifyPassword(admin, currentPassword);
  if (!valid) {
    throw new AppError('Current password is incorrect.', 400);
  }
  await adminRepo.updatePasswordHash(adminId, newPassword);
}
