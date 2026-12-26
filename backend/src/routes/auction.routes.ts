import { Router } from 'express';
import { auctionController } from '../controllers/auction.controller';
import { authenticateAdmin, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  addUnsoldToRoundSchema,
  auctionSetupSchema,
  createTeamOwnerSchema,
  placeBidSchema,
  reorderPlayersSchema,
  selectIconPlayersSchema,
} from '../validators/auction.validation';

const router = Router();

// Public live display & read-only snapshot endpoints
router.get('/current', (req, res, next) => auctionController.getCurrentSnapshot(req, res, next));
router.get('/live', (req, res, next) => auctionController.getCurrentSnapshot(req, res, next));
router.get('/squads', (req, res, next) => auctionController.getTeamSquads(req, res, next));

// Team owner (or admin) live bidding endpoint
router.post(
  '/team-bid',
  authenticateAdmin,
  requireRole('team_owner', 'admin', 'super_admin'),
  validateBody(placeBidSchema),
  (req, res, next) => auctionController.placeTeamOwnerBid(req, res, next)
);

// Protected Admin Auction endpoints
router.use(authenticateAdmin, requireRole('admin', 'super_admin'));

router.post('/setup', validateBody(auctionSetupSchema), (req, res, next) =>
  auctionController.saveSetup(req, res, next)
);
router.get('/icon-candidates', (req, res, next) =>
  auctionController.getIconCandidates(req, res, next)
);
router.get('/icon-players', (req, res, next) => auctionController.getIconPlayers(req, res, next));
router.post('/icon-players', validateBody(selectIconPlayersSchema), (req, res, next) =>
  auctionController.saveIconPlayers(req, res, next)
);
router.post('/reorder', validateBody(reorderPlayersSchema), (req, res, next) =>
  auctionController.reorderPlayers(req, res, next)
);

router.post('/start-icon', (req, res, next) => auctionController.startIconAuction(req, res, next));
router.post('/start-main', (req, res, next) => auctionController.startMainAuction(req, res, next));
router.post('/start-unsold', validateBody(addUnsoldToRoundSchema), (req, res, next) =>
  auctionController.startUnsoldRound(req, res, next)
);
router.post('/pause', (req, res, next) => auctionController.pauseAuction(req, res, next));
router.post('/resume', (req, res, next) => auctionController.resumeAuction(req, res, next));
router.post('/reset-timer', (req, res, next) => auctionController.resetTimer(req, res, next));
router.post('/complete', (req, res, next) => auctionController.completeAuction(req, res, next));

router.post('/bid', validateBody(placeBidSchema), (req, res, next) =>
  auctionController.placeAdminBid(req, res, next)
);
router.post('/sell', (req, res, next) => auctionController.sellPlayer(req, res, next));
router.post('/unsold', (req, res, next) => auctionController.markUnsold(req, res, next));
router.post('/next-player', (req, res, next) => auctionController.nextPlayer(req, res, next));
router.post('/prev-player', (req, res, next) => auctionController.prevPlayer(req, res, next));

router.post('/queue/:id/remove', (req, res, next) =>
  auctionController.removeFromQueue(req, res, next)
);
router.post('/queue/:id/add', (req, res, next) => auctionController.addToQueue(req, res, next));

router.get('/players', (req, res, next) => auctionController.getPlayers(req, res, next));
router.get('/bids', (req, res, next) => auctionController.getBids(req, res, next));
router.get('/audit-logs', (req, res, next) => auctionController.getAuditLogs(req, res, next));
router.get('/reports', (req, res, next) => auctionController.getReportsSummary(req, res, next));

router.get('/team-owners', (req, res, next) => auctionController.listTeamOwners(req, res, next));
router.post('/team-owners', validateBody(createTeamOwnerSchema), (req, res, next) =>
  auctionController.upsertTeamOwner(req, res, next)
);

router.get('/export/excel', (req, res, next) => auctionController.exportExcel(req, res, next));
router.get('/export/csv', (req, res, next) => auctionController.exportCsv(req, res, next));
router.get('/export/pdf', (req, res, next) => auctionController.exportPdf(req, res, next));

export default router;
