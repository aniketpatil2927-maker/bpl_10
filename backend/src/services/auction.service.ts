import { RowDataPacket } from 'mysql2/promise';
import { getPool } from '../config/database';
import { AppError } from '../middleware/errorHandler';
import {
  AuctionAuditLogView,
  AuctionBidView,
  AuctionPlayerStatus,
  AuctionPlayerType,
  AuctionPlayerView,
  AuctionRound,
  AuctionSession,
  LiveAuctionSnapshot,
  TeamPurseView,
} from '../models/auctionTypes';
import { AuctionRepository } from '../repositories/auction.repository';

export interface AuctionBroadcaster {
  emitEvent: (event: string, payload: unknown) => void;
  emitSnapshot: (snapshot: LiveAuctionSnapshot) => void;
}

class AuctionService {
  private repo = new AuctionRepository();
  private broadcaster: AuctionBroadcaster | null = null;
  private timerRemaining = 15;
  private timerRunning = false;
  private timerInterval: NodeJS.Timeout | null = null;
  private lastSessionId: number | null = null;

  setBroadcaster(broadcaster: AuctionBroadcaster): void {
    this.broadcaster = broadcaster;
  }

  private emit(event: string, payload: unknown): void {
    this.broadcaster?.emitEvent(event, payload);
  }

  private startCountdown(seconds: number): void {
    this.stopCountdown();
    this.timerRemaining = Math.max(0, Math.floor(seconds));
    this.timerRunning = this.timerRemaining > 0;
    this.emit('auction:timer_update', {
      timerRemaining: this.timerRemaining,
      timerRunning: this.timerRunning,
      timeUp: this.timerRemaining === 0,
    });

    if (!this.timerRunning) return;

    this.timerInterval = setInterval(() => {
      if (!this.timerRunning) return;
      if (this.timerRemaining > 0) {
        this.timerRemaining -= 1;
      }
      const timeUp = this.timerRemaining <= 0;
      if (timeUp) {
        this.timerRemaining = 0;
        this.timerRunning = false;
        this.stopCountdown();
      }
      this.emit('auction:timer_update', {
        timerRemaining: this.timerRemaining,
        timerRunning: this.timerRunning,
        timeUp,
      });
    }, 1000);
  }

  private pauseCountdown(): void {
    this.timerRunning = false;
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.emit('auction:timer_update', {
      timerRemaining: this.timerRemaining,
      timerRunning: false,
      timeUp: this.timerRemaining <= 0,
    });
  }

  private resumeCountdown(): void {
    if (this.timerRemaining <= 0) {
      this.timerRunning = false;
      this.emit('auction:timer_update', {
        timerRemaining: 0,
        timerRunning: false,
        timeUp: true,
      });
      return;
    }
    this.startCountdown(this.timerRemaining);
  }

  private stopCountdown(): void {
    this.timerRunning = false;
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private async requireSession(): Promise<AuctionSession> {
    const session = await this.repo.getLatestSession();
    if (!session) {
      throw new AppError(
        'Auction session is not configured yet. Please complete Auction Setup first.',
        404
      );
    }
    if (this.lastSessionId !== session.id) {
      this.lastSessionId = session.id;
      this.timerRemaining = session.timer_seconds;
    }
    return session;
  }

  async getSnapshot(): Promise<LiveAuctionSnapshot> {
    const session = await this.repo.getLatestSession();
    if (!session) {
      return {
        session: null,
        rounds: [],
        currentRound: null,
        currentPlayer: null,
        upNext: [],
        teamPurses: [],
        recentBids: [],
        timerRemaining: 15,
        timerRunning: false,
        progress: {
          iconTotal: 0,
          iconSold: 0,
          iconUnsold: 0,
          iconRemaining: 0,
          mainTotal: 0,
          mainSold: 0,
          mainUnsold: 0,
          mainRemaining: 0,
          overallTotal: 0,
          overallSold: 0,
          overallUnsold: 0,
          totalSpent: 0,
          totalRemainingPurse: 0,
        },
      };
    }

    if (this.lastSessionId !== session.id) {
      this.lastSessionId = session.id;
      this.timerRemaining = session.timer_seconds;
    }

    const [rounds, allPlayers, teamPurses, recentBids] = await Promise.all([
      this.repo.getRounds(session.id),
      this.repo.getPlayersBySession(session.id),
      this.repo.getTeamPurses(session),
      this.repo.getRecentBids(session.id, 20),
    ]);

    const currentRound =
      rounds.find((r) => r.id === session.current_round_id) ||
      rounds.find((r) => r.status === 'ACTIVE') ||
      null;

    const currentPlayer =
      (session.current_player_id
        ? allPlayers.find(
            (p) => p.id === session.current_player_id && p.auction_status === 'LIVE'
          )
        : allPlayers.find((p) => p.auction_status === 'LIVE')) || null;

    const currentRoundQueued = allPlayers
      .filter((p) => {
        if (p.auction_status !== 'QUEUED') return false;
        if (currentRound) return p.round_id === currentRound.id;
        return true;
      })
      .sort((a, b) => a.queue_position - b.queue_position);

    const upNext = (
      currentRoundQueued.length > 0
        ? currentRoundQueued
        : allPlayers
            .filter((p) => p.auction_status === 'QUEUED')
            .sort((a, b) => a.queue_position - b.queue_position)
    ).slice(0, 15);

    const iconPlayers = allPlayers.filter((p) => p.player_type === 'ICON');
    const mainPlayers = allPlayers.filter((p) => p.player_type !== 'ICON');

    const iconSold = iconPlayers.filter((p) => p.auction_status === 'SOLD').length;
    const iconUnsold = iconPlayers.filter((p) => p.auction_status === 'UNSOLD').length;
    const iconRemaining = iconPlayers.filter((p) =>
      ['QUEUED', 'LIVE', 'PENDING'].includes(p.auction_status)
    ).length;

    const mainSold = mainPlayers.filter((p) => p.auction_status === 'SOLD').length;
    const mainUnsold = mainPlayers.filter((p) => p.auction_status === 'UNSOLD').length;
    const mainRemaining = mainPlayers.filter((p) =>
      ['QUEUED', 'LIVE', 'PENDING'].includes(p.auction_status)
    ).length;

    const totalSpent = teamPurses.reduce((acc, t) => acc + t.spent_amount, 0);
    const totalRemainingPurse = teamPurses.reduce((acc, t) => acc + t.remaining_purse, 0);

    return {
      session,
      rounds,
      currentRound,
      currentPlayer,
      upNext,
      teamPurses,
      recentBids,
      timerRemaining: this.timerRemaining,
      timerRunning: this.timerRunning,
      progress: {
        iconTotal: iconPlayers.length,
        iconSold,
        iconUnsold,
        iconRemaining,
        mainTotal: mainPlayers.length,
        mainSold,
        mainUnsold,
        mainRemaining,
        overallTotal: allPlayers.length,
        overallSold: iconSold + mainSold,
        overallUnsold: iconUnsold + mainUnsold,
        totalSpent,
        totalRemainingPurse,
      },
    };
  }

  private async broadcastFullSnapshot(): Promise<LiveAuctionSnapshot> {
    const snapshot = await this.getSnapshot();
    this.broadcaster?.emitSnapshot(snapshot);
    return snapshot;
  }

  async saveSetup(input: Parameters<AuctionRepository['createOrUpdateSetup']>[0]) {
    const session = await this.repo.createOrUpdateSetup(input);
    this.timerRemaining = session.timer_seconds;
    await this.broadcastFullSnapshot();
    return session;
  }

  async getRegisteredPlayersForIconSelection() {
    const session = await this.repo.getLatestSession();
    const players = await this.repo.listAllRegisteredPlayersWithAuctionStatus(session?.id ?? null);
    return { session, players };
  }

  async saveIconPlayers(params: { playerIds: number[]; lock: boolean; performedBy: string }) {
    const session = await this.requireSession();
    if (params.lock && (params.playerIds.length < 8 || params.playerIds.length > 10)) {
      throw new AppError(
        `Please select between 8 and 10 Icon Players before locking (currently ${params.playerIds.length}).`,
        400
      );
    }
    if (params.playerIds.length > 10) {
      throw new AppError('Maximum 10 Icon Players can be selected.', 400);
    }
    const result = await this.repo.saveIconPlayers({
      sessionId: session.id,
      playerIds: params.playerIds,
      lock: params.lock,
      performedBy: params.performedBy,
    });
    await this.broadcastFullSnapshot();
    return result;
  }

  async getIconPlayers(): Promise<{ session: AuctionSession; players: AuctionPlayerView[] }> {
    const session = await this.requireSession();
    const players = await this.repo.getIconPlayers(session.id);
    return { session, players };
  }

  async reorderQueuePlayers(orderedAuctionPlayerIds: number[], performedBy: string) {
    const session = await this.requireSession();
    await this.repo.reorderQueuePlayers(session.id, orderedAuctionPlayerIds, performedBy);
    return this.broadcastFullSnapshot();
  }

  async startIconAuction(performedBy: string) {
    const session = await this.requireSession();
    await this.repo.startIconAuction(session.id, performedBy);
    this.startCountdown(session.timer_seconds);
    const snapshot = await this.broadcastFullSnapshot();
    this.emit('auction:started', { stage: 'ICON_AUCTION', session: snapshot.session });
    this.emit('auction:round_changed', { round: snapshot.currentRound, stage: 'ICON_AUCTION' });
    this.emit('auction:player_changed', { player: snapshot.currentPlayer });
    return snapshot;
  }

  async startMainAuction(skipIconCheck: boolean, performedBy: string) {
    const session = await this.requireSession();
    await this.repo.startMainAuction(session.id, skipIconCheck, performedBy);
    this.startCountdown(session.timer_seconds);
    const snapshot = await this.broadcastFullSnapshot();
    this.emit('auction:round_changed', { round: snapshot.currentRound, stage: 'MAIN_AUCTION' });
    this.emit('auction:player_changed', { player: snapshot.currentPlayer });
    return snapshot;
  }

  async placeBid(params: {
    teamId: number;
    bidAmount?: number;
    incrementAmount?: number;
    bidderUserId: number | null;
    bidderLabel: string;
  }) {
    const session = await this.requireSession();
    if (session.status !== 'LIVE') {
      throw new AppError(`Cannot place bid while auction is ${session.status}.`, 400);
    }
    if (!session.current_player_id) {
      throw new AppError('No player is currently LIVE on the auction block.', 400);
    }

    const [player] = await this.repo.getPlayersBySession(session.id);
    const allPlayers = player ? await this.repo.getPlayersBySession(session.id) : [];
    const current = allPlayers.find((p) => p.id === session.current_player_id);
    if (!current || current.auction_status !== 'LIVE') {
      throw new AppError('Current player is not LIVE.', 400);
    }

    let finalBidAmount = params.bidAmount;
    if (!finalBidAmount) {
      const inc = params.incrementAmount ?? session.bid_increment;
      finalBidAmount =
        current.current_bid && current.current_bid > 0
          ? current.current_bid + inc
          : current.base_price;
    }

    if (finalBidAmount < current.base_price) {
      throw new AppError(`Bid must be at least base price ₹${current.base_price.toLocaleString('en-IN')}.`, 400);
    }
    if (current.current_bid && finalBidAmount <= current.current_bid) {
      throw new AppError(
        `Bid must be greater than current bid ₹${current.current_bid.toLocaleString('en-IN')}.`,
        400
      );
    }

    const { bid, player: updatedPlayer } = await this.repo.placeBidTx({
      sessionId: session.id,
      auctionPlayerId: current.id,
      teamId: params.teamId,
      bidAmount: finalBidAmount,
      bidderUserId: params.bidderUserId,
      bidderLabel: params.bidderLabel,
    });

    // Reset timer on every valid bid
    this.startCountdown(session.timer_seconds);

    const snapshot = await this.broadcastFullSnapshot();
    this.emit('auction:bid', { bid, player: updatedPlayer });
    this.emit('team:purse_updated', { teamPurses: snapshot.teamPurses });

    return { bid, player: updatedPlayer, snapshot };
  }

  async sellCurrentPlayer(performedBy: string) {
    const session = await this.requireSession();
    if (!session.current_player_id) {
      throw new AppError('No LIVE player to sell.', 400);
    }

    this.stopCountdown();
    const soldPlayer = await this.repo.sellPlayerTx({
      sessionId: session.id,
      auctionPlayerId: session.current_player_id,
      performedBy,
    });

    const snapshot = await this.broadcastFullSnapshot();
    this.emit('auction:player_sold', { player: soldPlayer });
    this.emit('team:purse_updated', { teamPurses: snapshot.teamPurses });
    return { soldPlayer, snapshot };
  }

  async markCurrentPlayerUnsold(performedBy: string) {
    const session = await this.requireSession();
    if (!session.current_player_id) {
      throw new AppError('No LIVE player to mark unsold.', 400);
    }

    this.stopCountdown();
    const unsoldPlayer = await this.repo.markUnsoldTx({
      sessionId: session.id,
      auctionPlayerId: session.current_player_id,
      performedBy,
    });

    const snapshot = await this.broadcastFullSnapshot();
    this.emit('auction:player_unsold', { player: unsoldPlayer });
    return { unsoldPlayer, snapshot };
  }

  async nextPlayer(performedBy: string, specificPlayerId?: number) {
    const session = await this.requireSession();
    if (session.status === 'PAUSED') {
      throw new AppError('Resume the auction before loading the next player.', 400);
    }

    // If current player is still LIVE without sale/unsold, move to end of queue so only remaining unsold players stay queued
    if (session.current_player_id) {
      const [maxRows] = await getPool().query<RowDataPacket[]>(
        `SELECT COALESCE(MAX(queue_position), 0) AS max_pos FROM auction_players WHERE auction_session_id = ?`,
        [session.id]
      );
      const nextPos = Number(maxRows[0]?.max_pos || 0) + 1;
      await getPool().query(
        `UPDATE auction_players SET auction_status = 'QUEUED', queue_position = ? WHERE id = ? AND auction_status = 'LIVE'`,
        [nextPos, session.current_player_id]
      );
      await getPool().query(
        `INSERT INTO auction_audit_logs (auction_session_id, action, player_id, performed_by)
         VALUES (?, 'PLAYER_SKIPPED', ?, ?)`,
        [session.id, session.current_player_id, performedBy]
      );
    }

    const prevRoundId = session.current_round_id;
    const activated = await this.repo.activateNextPlayer(session.id, specificPlayerId);

    if (activated) {
      this.startCountdown(session.timer_seconds);
    } else {
      this.stopCountdown();
    }

    const snapshot = await this.broadcastFullSnapshot();
    if (snapshot.currentRound && snapshot.currentRound.id !== prevRoundId) {
      this.emit('auction:round_changed', {
        round: snapshot.currentRound,
        stage: snapshot.session?.stage,
      });
    }
    this.emit('auction:player_changed', { player: snapshot.currentPlayer });
    return snapshot;
  }

  async prevPlayer(performedBy: string) {
    const session = await this.requireSession();
    if (session.status === 'PAUSED') {
      throw new AppError('Resume the auction before loading the previous player.', 400);
    }

    const prevRoundId = session.current_round_id;
    const activated = await this.repo.activatePreviousPlayer(session.id);

    if (activated) {
      await getPool().query(
        `INSERT INTO auction_audit_logs (auction_session_id, action, player_id, performed_by)
         VALUES (?, 'PLAYER_PREVIOUS', ?, ?)`,
        [session.id, activated.player_id, performedBy]
      );
      this.startCountdown(session.timer_seconds);
    } else {
      this.stopCountdown();
    }

    const snapshot = await this.broadcastFullSnapshot();
    if (snapshot.currentRound && snapshot.currentRound.id !== prevRoundId) {
      this.emit('auction:round_changed', {
        round: snapshot.currentRound,
        stage: snapshot.session?.stage,
      });
    }
    this.emit('auction:player_changed', { player: snapshot.currentPlayer });
    return snapshot;
  }

  async pauseAuction(performedBy: string) {
    const session = await this.requireSession();
    await this.repo.updateSessionStatusAndStage(session.id, {
      status: 'PAUSED',
      auditAction: 'AUCTION_PAUSED',
      performedBy,
    });
    this.pauseCountdown();
    const snapshot = await this.broadcastFullSnapshot();
    this.emit('auction:paused', { session: snapshot.session });
    return snapshot;
  }

  async resumeAuction(performedBy: string) {
    const session = await this.requireSession();
    await this.repo.updateSessionStatusAndStage(session.id, {
      status: 'LIVE',
      auditAction: 'AUCTION_RESUMED',
      performedBy,
    });
    if (session.current_player_id) {
      this.resumeCountdown();
    }
    const snapshot = await this.broadcastFullSnapshot();
    this.emit('auction:resumed', { session: snapshot.session });
    return snapshot;
  }

  async resetTimer() {
    const session = await this.requireSession();
    this.startCountdown(session.timer_seconds);
    return { timerRemaining: this.timerRemaining, timerRunning: this.timerRunning };
  }

  async startUnsoldRound(auctionPlayerIds: number[], performedBy: string) {
    const session = await this.requireSession();
    await this.repo.addUnsoldToRound(session.id, auctionPlayerIds, performedBy);
    this.startCountdown(session.timer_seconds);
    const snapshot = await this.broadcastFullSnapshot();
    this.emit('auction:round_changed', { round: snapshot.currentRound, stage: 'UNSOLD_ROUND' });
    this.emit('auction:player_changed', { player: snapshot.currentPlayer });
    return snapshot;
  }

  async completeAuction(performedBy: string) {
    const session = await this.requireSession();
    this.stopCountdown();
    await this.repo.updateSessionStatusAndStage(session.id, {
      status: 'COMPLETED',
      stage: 'COMPLETED',
      auditAction: 'AUCTION_COMPLETED',
      performedBy,
    });
    const snapshot = await this.broadcastFullSnapshot();
    this.emit('auction:completed', { session: snapshot.session });
    return snapshot;
  }

  async removePlayerFromQueue(auctionPlayerId: number, performedBy: string) {
    const session = await this.requireSession();
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT id, auction_status, player_id FROM auction_players WHERE id = ? AND auction_session_id = ? LIMIT 1`,
      [auctionPlayerId, session.id]
    );
    if (rows.length === 0) throw new AppError('Auction player not found.', 404);
    if (rows[0].auction_status === 'SOLD' || rows[0].auction_status === 'LIVE') {
      throw new AppError('Cannot remove a LIVE or SOLD player from the queue.', 400);
    }

    await getPool().query(
      `UPDATE auction_players SET auction_status = 'PENDING', round_id = NULL WHERE id = ?`,
      [auctionPlayerId]
    );
    await getPool().query(
      `INSERT INTO auction_audit_logs (auction_session_id, action, player_id, performed_by)
       VALUES (?, 'PLAYER_REMOVED_FROM_QUEUE', ?, ?)`,
      [session.id, rows[0].player_id, performedBy]
    );

    return this.broadcastFullSnapshot();
  }

  async addPlayerToQueue(auctionPlayerId: number, roundId: number | null, performedBy: string) {
    const session = await this.requireSession();
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT id, auction_status, player_id FROM auction_players WHERE id = ? AND auction_session_id = ? LIMIT 1`,
      [auctionPlayerId, session.id]
    );
    if (rows.length === 0) throw new AppError('Auction player not found.', 404);
    if (rows[0].auction_status === 'SOLD') {
      throw new AppError('Player is already SOLD.', 400);
    }

    const targetRoundId = roundId ?? session.current_round_id;
    const [maxRows] = await getPool().query<RowDataPacket[]>(
      `SELECT COALESCE(MAX(queue_position), 0) AS max_pos FROM auction_players WHERE auction_session_id = ?`,
      [session.id]
    );
    const nextPos = Number(maxRows[0]?.max_pos || 0) + 1;

    await getPool().query(
      `UPDATE auction_players SET auction_status = 'QUEUED', round_id = ?, queue_position = ? WHERE id = ?`,
      [targetRoundId, nextPos, auctionPlayerId]
    );
    await getPool().query(
      `INSERT INTO auction_audit_logs (auction_session_id, action, player_id, performed_by)
       VALUES (?, 'PLAYER_ADDED_TO_QUEUE', ?, ?)`,
      [session.id, rows[0].player_id, performedBy]
    );

    return this.broadcastFullSnapshot();
  }

  async getPlayers(filter?: {
    playerType?: AuctionPlayerType;
    status?: AuctionPlayerStatus;
    teamId?: number;
    roundId?: number;
    search?: string;
  }): Promise<AuctionPlayerView[]> {
    const session = await this.repo.getLatestSession();
    if (!session) return [];
    return this.repo.getPlayersBySession(session.id, filter);
  }

  async getBids(limit = 100, auctionPlayerId?: number): Promise<AuctionBidView[]> {
    const session = await this.repo.getLatestSession();
    if (!session) return [];
    return this.repo.getRecentBids(session.id, limit, auctionPlayerId);
  }

  async getAuditLogs(limit = 100): Promise<AuctionAuditLogView[]> {
    const session = await this.repo.getLatestSession();
    if (!session) return [];
    return this.repo.getAuditLogs(session.id, limit);
  }

  async getTeamSquads(): Promise<{
    session: AuctionSession | null;
    teams: Array<TeamPurseView & { squad: AuctionPlayerView[] }>;
  }> {
    const session = await this.repo.getLatestSession();
    if (!session) return { session: null, teams: [] };

    const [purses, soldPlayers] = await Promise.all([
      this.repo.getTeamPurses(session),
      this.repo.getPlayersBySession(session.id, { status: 'SOLD' }),
    ]);

    const teams = purses.map((purse) => ({
      ...purse,
      squad: soldPlayers
        .filter((p) => p.sold_team_id === purse.team_id)
        .sort((a, b) => (b.sold_price || 0) - (a.sold_price || 0)),
    }));

    return { session, teams };
  }

  async getReportsSummary() {
    const snapshot = await this.getSnapshot();
    const { teams } = await this.getTeamSquads();
    const allPlayers = await this.getPlayers();
    const soldPlayers = allPlayers.filter((p) => p.auction_status === 'SOLD');
    const unsoldPlayers = allPlayers.filter((p) => p.auction_status === 'UNSOLD');

    const sortedByPrice = [...soldPlayers].sort(
      (a, b) => (b.sold_price || 0) - (a.sold_price || 0)
    );
    const highestSoldPlayer = sortedByPrice[0] || null;
    const avgSoldPrice =
      soldPlayers.length > 0
        ? Math.round(
            soldPlayers.reduce((sum, p) => sum + (p.sold_price || 0), 0) / soldPlayers.length
          )
        : 0;

    return {
      session: snapshot.session,
      progress: snapshot.progress,
      highestSoldPlayer,
      avgSoldPrice,
      topSales: sortedByPrice.slice(0, 10),
      unsoldCount: unsoldPlayers.length,
      teamSummary: teams,
    };
  }

  async upsertTeamOwner(input: { team_id: number; name: string; email: string; password: string }) {
    return this.repo.upsertTeamOwnerAccount(input);
  }

  async listTeamOwners() {
    return this.repo.listTeamOwners();
  }
}

export const auctionService = new AuctionService();
