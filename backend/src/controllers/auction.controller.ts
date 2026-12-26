import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler';
import { AuctionPlayerStatus, AuctionPlayerType } from '../models/auctionTypes';
import { auctionService } from '../services/auction.service';
import { auctionReportService } from '../services/auctionReportService';

function actorLabel(req: Request): string {
  return req.admin ? `${req.admin.name} (${req.admin.email})` : 'System';
}

export class AuctionController {
  // PUBLIC / LIVE DISPLAY
  async getCurrentSnapshot(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const snapshot = await auctionService.getSnapshot();
      res.json({ success: true, data: snapshot });
    } catch (err) {
      next(err);
    }
  }

  // SETUP
  async saveSetup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const session = await auctionService.saveSetup(req.body);
      res.json({
        success: true,
        message: 'Auction setup saved successfully.',
        data: session,
      });
    } catch (err) {
      next(err);
    }
  }

  // ICON PLAYER SELECTION
  async getIconCandidates(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await auctionService.getRegisteredPlayersForIconSelection();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getIconPlayers(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await auctionService.getIconPlayers();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async saveIconPlayers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const playerIds = req.body.playerIds || req.body.player_ids || [];
      const lock = Boolean(req.body.lock);
      const result = await auctionService.saveIconPlayers({
        playerIds,
        lock: Boolean(lock),
        performedBy: actorLabel(req),
      });
      res.json({
        success: true,
        message: lock ? 'Icon players locked and queued!' : 'Icon player selection saved.',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async reorderPlayers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const orderedIds = req.body.orderedIds || req.body.ordered_auction_player_ids || [];
      const snapshot = await auctionService.reorderQueuePlayers(orderedIds, actorLabel(req));
      res.json({
        success: true,
        message: 'Auction queue order saved.',
        data: snapshot,
      });
    } catch (err) {
      next(err);
    }
  }

  // ROUND / STAGE CONTROLS
  async startIconAuction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const snapshot = await auctionService.startIconAuction(actorLabel(req));
      res.json({
        success: true,
        message: 'Icon Player Auction started!',
        data: snapshot,
      });
    } catch (err) {
      next(err);
    }
  }

  async startMainAuction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const skipIconCheck = Boolean(req.body?.skipIconCheck);
      const snapshot = await auctionService.startMainAuction(skipIconCheck, actorLabel(req));
      res.json({
        success: true,
        message: 'Main Auction started!',
        data: snapshot,
      });
    } catch (err) {
      next(err);
    }
  }

  async startUnsoldRound(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const auctionPlayerIds = req.body.auctionPlayerIds || req.body.auction_player_ids || [];
      const snapshot = await auctionService.startUnsoldRound(auctionPlayerIds, actorLabel(req));
      res.json({
        success: true,
        message: 'Unsold Player Round started!',
        data: snapshot,
      });
    } catch (err) {
      next(err);
    }
  }

  async pauseAuction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const snapshot = await auctionService.pauseAuction(actorLabel(req));
      res.json({ success: true, message: 'Auction paused.', data: snapshot });
    } catch (err) {
      next(err);
    }
  }

  async resumeAuction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const snapshot = await auctionService.resumeAuction(actorLabel(req));
      res.json({ success: true, message: 'Auction resumed.', data: snapshot });
    } catch (err) {
      next(err);
    }
  }

  async resetTimer(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const timer = await auctionService.resetTimer();
      res.json({ success: true, data: timer });
    } catch (err) {
      next(err);
    }
  }

  async completeAuction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const snapshot = await auctionService.completeAuction(actorLabel(req));
      res.json({ success: true, message: 'Auction marked COMPLETED.', data: snapshot });
    } catch (err) {
      next(err);
    }
  }

  // LIVE BIDDING & PLAYER DECISIONS
  async placeAdminBid(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const teamId = Number(req.body.teamId ?? req.body.team_id);
      const bidAmount = req.body.bidAmount ?? req.body.bid_amount;
      const incrementAmount = req.body.incrementAmount;
      const result = await auctionService.placeBid({
        teamId,
        bidAmount,
        incrementAmount,
        bidderUserId: req.admin?.id ?? null,
        bidderLabel: actorLabel(req),
      });
      res.json({
        success: true,
        message: `Bid of ₹${result.bid.bid_amount.toLocaleString('en-IN')} placed for ${result.bid.team_name}.`,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async placeTeamOwnerBid(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.admin) {
        throw new AppError('Authentication required.', 401);
      }

      let teamId = Number(req.body.teamId ?? req.body.team_id);
      if (req.admin.role === 'team_owner') {
        if (!req.admin.teamId) {
          throw new AppError('Your team owner account is not linked to a team.', 403);
        }
        teamId = req.admin.teamId;
      }

      const bidAmount = req.body.bidAmount ?? req.body.bid_amount;
      const incrementAmount = req.body.incrementAmount;
      const result = await auctionService.placeBid({
        teamId,
        bidAmount,
        incrementAmount,
        bidderUserId: req.admin.id,
        bidderLabel: `${req.admin.name} (Team Owner)`,
      });
      res.json({
        success: true,
        message: `Bid ₹${result.bid.bid_amount.toLocaleString('en-IN')} placed!`,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async sellPlayer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await auctionService.sellCurrentPlayer(actorLabel(req));
      res.json({
        success: true,
        message: `${result.soldPlayer.player_name} SOLD to ${result.soldPlayer.sold_team_name} for ₹${(result.soldPlayer.sold_price || 0).toLocaleString('en-IN')}!`,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async markUnsold(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await auctionService.markCurrentPlayerUnsold(actorLabel(req));
      res.json({
        success: true,
        message: `${result.unsoldPlayer.player_name} marked UNSOLD.`,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async nextPlayer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const specificPlayerId = req.body?.auctionPlayerId
        ? Number(req.body.auctionPlayerId)
        : undefined;
      const snapshot = await auctionService.nextPlayer(actorLabel(req), specificPlayerId);
      res.json({
        success: true,
        message: snapshot.currentPlayer
          ? `Now LIVE: ${snapshot.currentPlayer.player_name}`
          : 'No more queued players in the active round.',
        data: snapshot,
      });
    } catch (err) {
      next(err);
    }
  }

  async prevPlayer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const snapshot = await auctionService.prevPlayer(actorLabel(req));
      res.json({
        success: true,
        message: snapshot.currentPlayer
          ? `Now LIVE: ${snapshot.currentPlayer.player_name}`
          : 'No previous remaining player in queue.',
        data: snapshot,
      });
    } catch (err) {
      next(err);
    }
  }

  async removeFromQueue(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = Number(req.params.id);
      const snapshot = await auctionService.removePlayerFromQueue(id, actorLabel(req));
      res.json({ success: true, message: 'Player removed from queue.', data: snapshot });
    } catch (err) {
      next(err);
    }
  }

  async addToQueue(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = Number(req.params.id);
      const roundId = req.body?.roundId ? Number(req.body.roundId) : null;
      const snapshot = await auctionService.addPlayerToQueue(id, roundId, actorLabel(req));
      res.json({ success: true, message: 'Player added to queue.', data: snapshot });
    } catch (err) {
      next(err);
    }
  }

  // LISTINGS, SQUADS, BIDS, REPORTS
  async getPlayers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const playerType = req.query.playerType as AuctionPlayerType | undefined;
      const status = req.query.status as AuctionPlayerStatus | undefined;
      const teamId = req.query.teamId ? Number(req.query.teamId) : undefined;
      const roundId = req.query.roundId ? Number(req.query.roundId) : undefined;
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;

      const players = await auctionService.getPlayers({
        playerType,
        status,
        teamId,
        roundId,
        search,
      });
      res.json({ success: true, data: players });
    } catch (err) {
      next(err);
    }
  }

  async getBids(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 150;
      const auctionPlayerId = req.query.auctionPlayerId
        ? Number(req.query.auctionPlayerId)
        : undefined;
      const bids = await auctionService.getBids(limit, auctionPlayerId);
      res.json({ success: true, data: bids });
    } catch (err) {
      next(err);
    }
  }

  async getAuditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 100;
      const logs = await auctionService.getAuditLogs(limit);
      res.json({ success: true, data: logs });
    } catch (err) {
      next(err);
    }
  }

  async getTeamSquads(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await auctionService.getTeamSquads();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async getReportsSummary(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await auctionService.getReportsSummary();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  // TEAM OWNER ACCOUNTS
  async listTeamOwners(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const owners = await auctionService.listTeamOwners();
      res.json({ success: true, data: owners });
    } catch (err) {
      next(err);
    }
  }

  async upsertTeamOwner(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await auctionService.upsertTeamOwner(req.body);
      res.json({
        success: true,
        message: 'Team owner login credentials saved.',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  // EXPORTS
  async exportExcel(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const buffer = await auctionReportService.generateAuctionExcelBuffer();
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="BPL_Season_10_Auction_Report.xlsx"'
      );
      res.send(buffer);
    } catch (err) {
      next(err);
    }
  }

  async exportCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const type = (req.query.type as 'players' | 'bids' | 'teams') || 'players';
      const csv = await auctionReportService.generateAuctionCsv(type);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="BPL_Season_10_Auction_${type}.csv"`
      );
      res.send(csv);
    } catch (err) {
      next(err);
    }
  }

  async exportPdf(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const teamId = req.query.teamId ? Number(req.query.teamId) : undefined;
      const pdfBuffer = await auctionReportService.generateAuctionReportPdfBuffer(teamId);
      const filename = teamId
        ? `BPL_Season_10_Team_${teamId}_Squad.pdf`
        : 'BPL_Season_10_Auction_Report.pdf';
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(pdfBuffer);
    } catch (err) {
      next(err);
    }
  }
}

export const auctionController = new AuctionController();
