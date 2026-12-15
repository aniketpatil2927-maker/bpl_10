import path from 'path';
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
import { getSettings, isRegistrationClosed } from './settingsService';
import { documentStorage } from './storage/LocalStorageService';

export async function getActiveTeams(): Promise<Team[]> {
  return getTeamRepository().findActive();
}

export function toPublicRegistrationDto(reg: Registration) {
  return {
    registration_no: reg.registration_no,
    player_name: reg.player_name,
    mobile: reg.mobile,
    alternate_mobile: reg.alternate_mobile,
    player_role: reg.player_role,
    jersey_name: reg.jersey_name,
    jersey_number: reg.jersey_number,
    jersey_size: reg.jersey_size,
    jersey_size_other: reg.jersey_size_other,
    track_pant_size: reg.track_pant_size,
    bpl_experience: reg.bpl_experience,
    availability: reg.availability,
    has_photo: Boolean(reg.photo_data),
    status: reg.status,
    submitted_at: reg.submitted_at,
    has_pdf: Boolean(reg.pdf_path),
    has_image: Boolean(reg.image_path),
  };
}

export async function createPublicRegistration(input: CreateRegistrationInput) {
  const regRepo = getRegistrationRepository();
  const settings = await getSettings();

  if (isRegistrationClosed(settings.registration_deadline)) {
    throw new AppError(
      'खेळाडू नोंदणीची अंतिम तारीख (१९ डिसेंबर २०२६) समाप्त झाली आहे. आता नवीन नोंदणी बंद आहे.',
      403,
      'REGISTRATION_CLOSED'
    );
  }

  const normalizedMobile = normalizeIndianMobile(input.mobile);
  const normalizedAlt =
    input.alternate_mobile && input.alternate_mobile.trim()
      ? normalizeIndianMobile(input.alternate_mobile)
      : null;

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

  const registration = await regRepo.create({
    player_name: sanitizeText(input.player_name),
    mobile: normalizedMobile,
    alternate_mobile: normalizedAlt,
    player_role: input.player_role,
    jersey_name: sanitizeText(input.jersey_name),
    jersey_number: sanitizeText(input.jersey_number),
    jersey_size: input.jersey_size,
    jersey_size_other:
      input.jersey_size === 'other' ? sanitizeText(input.jersey_size_other) || null : null,
    track_pant_size: input.track_pant_size,
    bpl_experience: sanitizeText(input.bpl_experience) || 'नाही',
    availability: input.availability,
    photo_data: input.photo_data || null,
    declaration_accepted: Boolean(input.declaration_accepted),
  });

  logger.info('Player registration created', {
    registrationNo: registration.registration_no,
    role: registration.player_role,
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
