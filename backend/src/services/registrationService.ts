import path from 'path';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { Registration, Team } from '../models/types';
import { getRegistrationRepository, getTeamRepository } from '../repositories';
import { logger } from '../utils/logger';
import { normalizeIndianMobile, sanitizeText } from '../utils/sanitize';
import { CreateRegistrationInput } from '../validators/registrationValidator';
import {
  generateRegistrationDocuments,
  renderRegistrationDocumentHtml,
} from './documentGenerator';
import { getSettings } from './settingsService';
import { documentStorage } from './storage/LocalStorageService';

export async function getActiveTeams(): Promise<Team[]> {
  return getTeamRepository().findActive();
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

export async function createPublicRegistration(input: CreateRegistrationInput) {
  const regRepo = getRegistrationRepository();
  const teamRepo = getTeamRepository();
  const settings = await getSettings();

  const normalizedMobile = normalizeIndianMobile(input.mobile);
  const ownerName = sanitizeText(input.owner_name);
  const coOwnerName = sanitizeText(input.co_owner_name) || null;
  const feedback = sanitizeText(input.feedback) || null;

  if (settings.prevent_duplicate_mobile) {
    const existing = await regRepo.findByMobile(normalizedMobile);
    if (existing) {
      throw new AppError(
        `हा मोबाईल क्रमांक (${normalizedMobile}) आधीच नोंदणीकृत आहे (नोंदणी क्र.: ${existing.registration_no}).`,
        409,
        'DUPLICATE_MOBILE'
      );
    }
  }

  const team = await teamRepo.findById(input.team_id);
  if (!team || team.status !== 'active') {
    throw new AppError('कृपया वैध सक्रिय संघ निवडा.', 400, 'INVALID_TEAM');
  }

  const registration = await regRepo.create({
    owner_name: ownerName,
    mobile: normalizedMobile,
    gender: input.gender,
    team_id: team.id,
    team_name: team.name_marathi,
    co_owner_name: coOwnerName,
    feedback,
    declaration_accepted: Boolean(input.declaration_accepted),
    year: env.registrationYear,
  });

  logger.info('Registration created', {
    registrationNo: registration.registration_no,
    teamId: team.id,
  });

  const teams = await getActiveTeams();
  let documentReady = false;
  let documentError: string | null = null;

  try {
    const generated = await generateRegistrationDocuments({
      registration,
      teams,
      settings,
    });
    await regRepo.updateDocumentPaths(registration.id, generated.pdfPath, generated.imagePath);
    registration.pdf_path = generated.pdfPath;
    registration.image_path = generated.imagePath;
    documentReady = true;
  } catch (docErr) {
    logger.warn('Document binary generation skipped or unavailable', {
      registrationNo: registration.registration_no,
      reason: docErr instanceof Error ? docErr.message : 'Renderer unavailable',
    });
    documentError = 'Document binary preview unavailable; HTML form view is ready.';
  }

  return {
    registration: toPublicRegistrationDto(registration),
    documentReady,
    documentError,
  };
}

export async function getPublicRegistrationStatus(registrationNo: string) {
  const reg = await getRegistrationRepository().findByRegistrationNo(registrationNo);
  if (!reg) {
    throw new AppError('नोंदणी क्रमांक सापडला नाही.', 404, 'NOT_FOUND');
  }
  return toPublicRegistrationDto(reg);
}

export async function renderHtmlDocumentByRegNo(registrationNo: string): Promise<string> {
  const reg = await getRegistrationRepository().findByRegistrationNo(registrationNo);
  if (!reg) {
    throw new AppError('Registration not found.', 404, 'NOT_FOUND');
  }
  const [teams, settings] = await Promise.all([getActiveTeams(), getSettings()]);
  return renderRegistrationDocumentHtml({ registration: reg, teams, settings });
}

export async function resolveDocumentFileByRegNo(
  registrationNo: string,
  type: 'pdf' | 'png'
): Promise<{ fullPath: string; filename: string }> {
  const regRepo = getRegistrationRepository();
  const reg = await regRepo.findByRegistrationNo(registrationNo);

  if (!reg) {
    throw new AppError('Registration not found.', 404, 'NOT_FOUND');
  }

  const storedFile = type === 'pdf' ? reg.pdf_path : reg.image_path;

  if (storedFile && (await documentStorage.exists(storedFile))) {
    const safeBase = path.basename(storedFile);
    return {
      fullPath: documentStorage.getFilePath(safeBase),
      filename: safeBase,
    };
  }

  // Generate on-demand (handles ephemeral Render filesystem or newly created mock entries)
  const [teams, settings] = await Promise.all([getActiveTeams(), getSettings()]);
  const generated = await generateRegistrationDocuments({
    registration: reg,
    teams,
    settings,
  });

  await regRepo.updateDocumentPaths(reg.id, generated.pdfPath, generated.imagePath);
  const targetFile = type === 'pdf' ? generated.pdfPath : generated.imagePath;
  const safeBase = path.basename(targetFile);

  return {
    fullPath: documentStorage.getFilePath(safeBase),
    filename: safeBase,
  };
}
