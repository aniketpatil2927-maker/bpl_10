import { Router } from 'express';
import {
  adminDeleteRegistrationHandler,
  adminGetRegistrationHandler,
  adminListRegistrationsHandler,
  adminUpdateRegistrationHandler,
} from '../controllers/adminController';
import {
  createRegistrationHandler,
  getPublicConfigHandler,
  getPublicDocumentHandler,
  getRegistrationStatusHandler,
  listTeamsHandler,
} from '../controllers/publicController';
import { authenticateAdmin, requireRole } from '../middleware/auth';
import { publicRegistrationLimiter } from '../middleware/rateLimiter';
import { validateBody } from '../middleware/validate';
import { updateRegistrationSchema } from '../validators/adminValidator';
import { createRegistrationSchema } from '../validators/registrationValidator';

const router = Router();

// Public routes
router.get('/teams', listTeamsHandler);
router.get('/public/settings', getPublicConfigHandler);
router.post(
  '/registrations',
  publicRegistrationLimiter,
  validateBody(createRegistrationSchema),
  createRegistrationHandler
);
router.get('/registrations/:registrationNo/status', getRegistrationStatusHandler);
router.get('/registrations/:registrationNo/document', getPublicDocumentHandler);

// Protected REST CRUD routes on /api/registrations (JWT required)
router.get(
  '/registrations',
  authenticateAdmin,
  requireRole('admin', 'super_admin'),
  adminListRegistrationsHandler
);
router.get(
  '/registrations/:id',
  authenticateAdmin,
  requireRole('admin', 'super_admin'),
  adminGetRegistrationHandler
);
router.put(
  '/registrations/:id',
  authenticateAdmin,
  requireRole('admin', 'super_admin'),
  validateBody(updateRegistrationSchema),
  adminUpdateRegistrationHandler
);
router.delete(
  '/registrations/:id',
  authenticateAdmin,
  requireRole('admin', 'super_admin'),
  adminDeleteRegistrationHandler
);

export default router;
