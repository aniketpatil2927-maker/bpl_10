import { NextFunction, Request, Response } from 'express';
import {
  createPublicRegistration,
  getActiveTeams,
  getPublicRegistrationStatus,
  renderHtmlDocumentByRegNo,
  resolveDocumentFileByRegNo,
} from '../services/registrationService';
import { getSettings, isRegistrationClosed } from '../services/settingsService';

export async function listTeamsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const teams = await getActiveTeams();
    res.json({ success: true, data: teams });
  } catch (err) {
    next(err);
  }
}

export async function getPublicConfigHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const settings = await getSettings();
    res.json({
      success: true,
      data: {
        season_title: settings.season_title,
        form_subtitle: settings.form_subtitle,
        event_info: settings.event_info,
        registration_window: settings.registration_window,
        registration_deadline: settings.registration_deadline,
        registration_closed: isRegistrationClosed(settings.registration_deadline),
        fee_summary: settings.fee_summary,
        kit_banner: settings.kit_banner,
        declaration_text: settings.declaration_text,
        rules_items: settings.rules_items,
        instructions_items: settings.instructions_items,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createRegistrationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await createPublicRegistration(req.body);
    res.status(201).json({
      success: true,
      message: 'खेळाडू नोंदणी यशस्वीरित्या पूर्ण झाली आहे!',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getRegistrationStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const regNo = String(req.params.registrationNo || '');
    const data = await getPublicRegistrationStatus(regNo);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getPublicDocumentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const regNo = String(req.params.registrationNo || '');
    const type = req.query.type === 'png' ? 'png' : req.query.type === 'html' ? 'html' : 'pdf';
    const download = req.query.download === 'true';

    if (type === 'html') {
      const html = await renderHtmlDocumentByRegNo(regNo);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(html);
      return;
    }

    const { fullPath, filename } = await resolveDocumentFileByRegNo(regNo, type);
    res.setHeader('Content-Type', type === 'pdf' ? 'application/pdf' : 'image/png');
    res.setHeader(
      'Content-Disposition',
      `${download ? 'attachment' : 'inline'}; filename="${filename}"`
    );
    res.sendFile(fullPath);
  } catch (err) {
    next(err);
  }
}
