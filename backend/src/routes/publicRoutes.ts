import { Router } from 'express';
import {
  createRegistrationHandler,
  getPublicConfigHandler,
  getPublicDocumentHandler,
  getRegistrationStatusHandler,
  listTeamsHandler,
} from '../controllers/publicController';
import { publicRegistrationLimiter } from '../middleware/rateLimiter';
import { validateBody } from '../middleware/validate';
import { createRegistrationSchema } from '../validators/registrationValidator';

const router = Router();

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

export default router;
