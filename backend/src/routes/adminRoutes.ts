import { Router } from 'express';
import {
  adminChangePasswordHandler,
  adminDashboardHandler,
  adminDeleteRegistrationHandler,
  adminExportExcelHandler,
  adminExportPdfReportHandler,
  adminGetDocumentHandler,
  adminGetRegistrationHandler,
  adminGetSettingsHandler,
  adminListRegistrationsHandler,
  adminLoginHandler,
  adminMeHandler,
  adminTeamsHandler,
  adminUpdateRegistrationHandler,
  adminUpdateSettingsHandler,
} from '../controllers/adminController';
import { authenticateAdmin, requireRole } from '../middleware/auth';
import { adminLoginLimiter } from '../middleware/rateLimiter';
import { validateBody } from '../middleware/validate';
import {
  adminLoginSchema,
  changePasswordSchema,
  updateRegistrationSchema,
  updateSettingsSchema,
} from '../validators/adminValidator';

const router = Router();

router.post('/login', adminLoginLimiter, validateBody(adminLoginSchema), adminLoginHandler);

// All routes below require valid Admin JWT
router.use(authenticateAdmin);
router.use(requireRole('admin', 'super_admin'));

router.get('/me', adminMeHandler);
router.get('/profile', adminMeHandler);
router.get('/dashboard', adminDashboardHandler);
router.get('/teams', adminTeamsHandler);

router.get('/registrations', adminListRegistrationsHandler);
router.get('/registrations/:id', adminGetRegistrationHandler);
router.put(
  '/registrations/:id',
  validateBody(updateRegistrationSchema),
  adminUpdateRegistrationHandler
);
router.delete('/registrations/:id', adminDeleteRegistrationHandler);
router.get('/registrations/:id/document', adminGetDocumentHandler);

router.get('/export/excel', adminExportExcelHandler);
router.get('/export/pdf', adminExportPdfReportHandler);

router.get('/settings', adminGetSettingsHandler);
router.put('/settings', validateBody(updateSettingsSchema), adminUpdateSettingsHandler);
router.post('/change-password', validateBody(changePasswordSchema), adminChangePasswordHandler);

export default router;
