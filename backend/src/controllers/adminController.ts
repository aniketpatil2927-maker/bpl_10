import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler';
import {
  changeAdminPassword,
  deleteRegistrationById,
  getAllTeamsForAdmin,
  getDashboardData,
  getRegistrationById,
  listAllRegistrationsForExport,
  listRegistrations,
  loginAdmin,
  updateRegistrationById,
} from '../services/adminService';
import {
  generateAdminReportPdfBuffer,
  generateRegistrationDocuments,
} from '../services/documentGenerator';
import { buildRegistrationsExcelBuffer } from '../services/excelExportService';
import { getActiveTeams, resolveDocumentFileByRegNo } from '../services/registrationService';
import { getSettings, updateSettings } from '../services/settingsService';
import { pool } from '../config/database';

export async function adminLoginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password, rememberMe } = req.body;
    const result = await loginAdmin(email, password, rememberMe);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function adminMeHandler(req: Request, res: Response): Promise<void> {
  res.json({ success: true, data: req.admin });
}

export async function adminDashboardHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await getDashboardData();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function adminListRegistrationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 15);
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const teamId = req.query.teamId ? Number(req.query.teamId) : undefined;
    const gender = typeof req.query.gender === 'string' ? req.query.gender : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined;
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined;

    const result = await listRegistrations({
      page,
      limit,
      search,
      teamId,
      gender,
      status,
      dateFrom,
      dateTo,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function adminGetRegistrationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid registration ID.', 400);
    }
    const data = await getRegistrationById(id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function adminUpdateRegistrationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid registration ID.', 400);
    }
    const updated = await updateRegistrationById(id, req.body);
    res.json({
      success: true,
      message: 'Registration updated and documents regenerated.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function adminDeleteRegistrationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid registration ID.', 400);
    }
    await deleteRegistrationById(id);
    res.json({ success: true, message: 'Registration deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function adminGetDocumentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid registration ID.', 400);
    }
    const reg = await getRegistrationById(id);

    if (req.query.regenerate === 'true') {
      const teams = await getActiveTeams();
      const settings = await getSettings();
      const generated = await generateRegistrationDocuments({
        registration: reg,
        teams,
        settings,
      });
      await pool.query(
        `UPDATE registrations SET pdf_path = ?, image_path = ? WHERE id = ?`,
        [generated.pdfPath, generated.imagePath, reg.id]
      );
    }

    const type = req.query.type === 'png' ? 'png' : 'pdf';
    const download = req.query.download === 'true';

    const { fullPath, filename } = await resolveDocumentFileByRegNo(reg.registration_no, type);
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

export async function adminExportExcelHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const teamId = req.query.teamId ? Number(req.query.teamId) : undefined;
    const gender = typeof req.query.gender === 'string' ? req.query.gender : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined;
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined;

    const rows = await listAllRegistrationsForExport({
      search,
      teamId,
      gender,
      status,
      dateFrom,
      dateTo,
    });
    const buffer = await buildRegistrationsExcelBuffer(rows);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="BPL_Season_10_Registrations_2027.xlsx"'
    );
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function adminExportPdfReportHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dashboard = await getDashboardData();
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const teamId = req.query.teamId ? Number(req.query.teamId) : undefined;
    const gender = typeof req.query.gender === 'string' ? req.query.gender : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : undefined;
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : undefined;

    const registrations = await listAllRegistrationsForExport({
      search,
      teamId,
      gender,
      status,
      dateFrom,
      dateTo,
    });

    const buffer = await generateAdminReportPdfBuffer({
      generatedAt: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      totals: dashboard.stats,
      teamStats: dashboard.teamStats,
      registrations,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="BPL_Season_10_Report_2027.pdf"'
    );
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function adminTeamsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const teams = await getAllTeamsForAdmin();
    const dashboard = await getDashboardData();
    const countMap = new Map(dashboard.teamStats.map((t) => [t.id, t]));
    const enriched = teams.map((team) => ({
      ...team,
      registration_count: countMap.get(team.id)?.count ?? 0,
      approved_count: countMap.get(team.id)?.approvedCount ?? 0,
    }));
    res.json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
}

export async function adminGetSettingsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const settings = await getSettings();
    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
}

export async function adminUpdateSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const updated = await updateSettings(req.body);
    res.json({
      success: true,
      message: 'Settings updated successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function adminChangePasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.admin) {
      throw new AppError('Authentication required.', 401);
    }
    await changeAdminPassword(
      req.admin.id,
      req.body.currentPassword,
      req.body.newPassword
    );
    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}
