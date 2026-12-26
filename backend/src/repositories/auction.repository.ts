import bcrypt from 'bcryptjs';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { getPool } from '../config/database';
import { AppError } from '../middleware/errorHandler';
import {
  AuctionAuditLogView,
  AuctionBidView,
  AuctionCategoryConfig,
  AuctionPlayerView,
  AuctionRound,
  AuctionSession,
  AuctionStage,
  TeamPurseView,
} from '../models/auctionTypes';

export const DEFAULT_AUCTION_CATEGORIES: AuctionCategoryConfig[] = [
  { key: 'batsman', label: 'Batsmen (फलंदाज)', order: 1, basePrice: 2000 },
  { key: 'all_rounder', label: 'All-Rounders (अष्टपैलू)', order: 2, basePrice: 3000 },
  { key: 'bowler', label: 'Bowlers (गोलंदाज)', order: 3, basePrice: 2000 },
  { key: 'wk', label: 'Wicket Keepers (यष्टीरक्षक)', order: 4, basePrice: 2500 },
];

function mapSessionRow(row: RowDataPacket): AuctionSession {
  let categories: AuctionCategoryConfig[] = DEFAULT_AUCTION_CATEGORIES;
  let basePrices: Record<string, number> = { icon: 10000 };
  try {
    if (row.categories_json) categories = JSON.parse(String(row.categories_json));
  } catch {
    // fallback default
  }
  try {
    if (row.base_prices_json) basePrices = JSON.parse(String(row.base_prices_json));
  } catch {
    // fallback default
  }

  return {
    id: Number(row.id),
    season_id: Number(row.season_id),
    auction_name: String(row.auction_name),
    auction_date: row.auction_date ? String(row.auction_date).slice(0, 10) : null,
    stage: row.stage,
    status: row.status,
    initial_purse: Number(row.initial_purse),
    max_squad_size: Number(row.max_squad_size),
    min_squad_size: Number(row.min_squad_size),
    icon_player_count: Number(row.icon_player_count),
    icon_locked: Boolean(row.icon_locked),
    bid_increment: Number(row.bid_increment),
    timer_seconds: Number(row.timer_seconds),
    allow_unsold_round: Boolean(row.allow_unsold_round),
    auto_sell: Boolean(row.auto_sell),
    categories,
    base_prices: basePrices,
    current_round_id: row.current_round_id ? Number(row.current_round_id) : null,
    current_player_id: row.current_player_id ? Number(row.current_player_id) : null,
    started_at: row.started_at ? new Date(row.started_at) : null,
    paused_at: row.paused_at ? new Date(row.paused_at) : null,
    completed_at: row.completed_at ? new Date(row.completed_at) : null,
    created_at: new Date(row.created_at),
    updated_at: new Date(row.updated_at),
  };
}

function mapAuctionPlayerRow(row: RowDataPacket): AuctionPlayerView {
  return {
    id: Number(row.id),
    auction_session_id: Number(row.auction_session_id),
    player_id: Number(row.player_id),
    registration_no: String(row.registration_no || ''),
    player_name: String(row.player_name || ''),
    mobile: String(row.mobile || ''),
    player_role: row.player_role || 'all_rounder',
    jersey_name: String(row.jersey_name || ''),
    jersey_number: String(row.jersey_number || ''),
    bpl_experience: String(row.bpl_experience || 'नाही'),
    availability: String(row.availability || 'both'),
    photo_data: row.photo_data ? String(row.photo_data) : null,
    player_type: row.player_type,
    category: String(row.category || 'all_rounder'),
    round_id: row.round_id ? Number(row.round_id) : null,
    queue_position: Number(row.queue_position || 0),
    base_price: Number(row.base_price || 0),
    current_bid: row.current_bid !== null && row.current_bid !== undefined ? Number(row.current_bid) : null,
    highest_bidder_team_id: row.highest_bidder_team_id ? Number(row.highest_bidder_team_id) : null,
    highest_bidder_team_name: row.highest_bidder_team_name ? String(row.highest_bidder_team_name) : null,
    highest_bidder_team_code: row.highest_bidder_team_code ? String(row.highest_bidder_team_code) : null,
    auction_status: row.auction_status,
    sold_team_id: row.sold_team_id ? Number(row.sold_team_id) : null,
    sold_team_name: row.sold_team_name ? String(row.sold_team_name) : null,
    sold_team_code: row.sold_team_code ? String(row.sold_team_code) : null,
    sold_price: row.sold_price !== null && row.sold_price !== undefined ? Number(row.sold_price) : null,
    started_at: row.started_at ? new Date(row.started_at) : null,
    sold_at: row.sold_at ? new Date(row.sold_at) : null,
  };
}

const AUCTION_PLAYER_SELECT = `
  SELECT
    ap.*,
    r.registration_no,
    r.player_name,
    r.mobile,
    r.player_role,
    r.jersey_name,
    r.jersey_number,
    r.bpl_experience,
    r.availability,
    r.photo_data,
    ht.name_marathi AS highest_bidder_team_name,
    ht.code AS highest_bidder_team_code,
    st.name_marathi AS sold_team_name,
    st.code AS sold_team_code
  FROM auction_players ap
  INNER JOIN registrations r ON r.id = ap.player_id
  LEFT JOIN teams ht ON ht.id = ap.highest_bidder_team_id
  LEFT JOIN teams st ON st.id = ap.sold_team_id
`;

export class AuctionRepository {
  async getLatestSession(): Promise<AuctionSession | null> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM auction_sessions ORDER BY id DESC LIMIT 1`
    );
    return rows.length ? mapSessionRow(rows[0]) : null;
  }

  async createOrUpdateSetup(input: {
    season_id: number;
    auction_name: string;
    auction_date?: string | null;
    initial_purse: number;
    max_squad_size: number;
    min_squad_size: number;
    icon_player_count: number;
    bid_increment: number;
    timer_seconds: number;
    allow_unsold_round: boolean;
    auto_sell: boolean;
    categories: AuctionCategoryConfig[];
    icon_base_price: number;
    performed_by: string;
  }): Promise<AuctionSession> {
    const conn = await getPool().getConnection();
    let sessionId = 0;

    try {
      await conn.beginTransaction();

      const [existingRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM auction_sessions WHERE season_id = ? ORDER BY id DESC LIMIT 1 FOR UPDATE`,
        [input.season_id]
      );

      const basePricesMap: Record<string, number> = { icon: input.icon_base_price };
      for (const c of input.categories) {
        basePricesMap[c.key] = c.basePrice;
      }

      if (existingRows.length === 0) {
        const [ins] = await conn.query<ResultSetHeader>(
          `INSERT INTO auction_sessions (
            season_id, auction_name, auction_date, stage, status,
            initial_purse, max_squad_size, min_squad_size, icon_player_count,
            bid_increment, timer_seconds, allow_unsold_round, auto_sell,
            categories_json, base_prices_json
          ) VALUES (?, ?, ?, 'ICON_SELECTION', 'READY', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            input.season_id,
            input.auction_name,
            input.auction_date || null,
            input.initial_purse,
            input.max_squad_size,
            input.min_squad_size,
            input.icon_player_count,
            input.bid_increment,
            input.timer_seconds,
            input.allow_unsold_round ? 1 : 0,
            input.auto_sell ? 1 : 0,
            JSON.stringify(input.categories),
            JSON.stringify(basePricesMap),
          ]
        );
        sessionId = ins.insertId;

        // Initialize team purses for all active teams
        const [teams] = await conn.query<RowDataPacket[]>(
          `SELECT id FROM teams WHERE status = 'active' ORDER BY display_order ASC`
        );
        for (const t of teams) {
          await conn.query(
            `INSERT INTO team_purses (auction_session_id, season_id, team_id, initial_purse, spent_amount, remaining_purse, players_bought)
             VALUES (?, ?, ?, ?, 0, ?, 0)`,
            [sessionId, input.season_id, t.id, input.initial_purse, input.initial_purse]
          );
        }

        // Create default rounds: ICON + configured categories + UNSOLD
        await conn.query(
          `INSERT INTO auction_rounds (auction_session_id, round_name, round_type, category_key, round_order, status)
           VALUES (?, 'Icon Player Round', 'ICON', 'icon', 1, 'PENDING')`,
          [sessionId]
        );

        const sortedCats = [...input.categories].sort((a, b) => a.order - b.order);
        let orderIdx = 2;
        for (const cat of sortedCats) {
          await conn.query(
            `INSERT INTO auction_rounds (auction_session_id, round_name, round_type, category_key, round_order, status)
             VALUES (?, ?, 'MAIN', ?, ?, 'PENDING')`,
            [sessionId, cat.label, cat.key, orderIdx++]
          );
        }

        if (input.allow_unsold_round) {
          await conn.query(
            `INSERT INTO auction_rounds (auction_session_id, round_name, round_type, category_key, round_order, status)
             VALUES (?, 'Unsold Players Round', 'UNSOLD', 'unsold', ?, 'PENDING')`,
            [sessionId, orderIdx]
          );
        }

        await conn.query(
          `INSERT INTO auction_audit_logs (auction_session_id, action, performed_by, metadata)
           VALUES (?, 'AUCTION_CREATED', ?, ?)`,
          [sessionId, input.performed_by, JSON.stringify({ auction_name: input.auction_name })]
        );
      } else {
        const current = mapSessionRow(existingRows[0]);
        sessionId = current.id;

        await conn.query(
          `UPDATE auction_sessions SET
            auction_name = ?,
            auction_date = ?,
            initial_purse = ?,
            max_squad_size = ?,
            min_squad_size = ?,
            icon_player_count = ?,
            bid_increment = ?,
            timer_seconds = ?,
            allow_unsold_round = ?,
            auto_sell = ?,
            categories_json = ?,
            base_prices_json = ?
           WHERE id = ?`,
          [
            input.auction_name,
            input.auction_date || null,
            input.initial_purse,
            input.max_squad_size,
            input.min_squad_size,
            input.icon_player_count,
            input.bid_increment,
            input.timer_seconds,
            input.allow_unsold_round ? 1 : 0,
            input.auto_sell ? 1 : 0,
            JSON.stringify(input.categories),
            JSON.stringify(basePricesMap),
            sessionId,
          ]
        );

        // Update remaining purse safely based on spent_amount
        await conn.query(
          `UPDATE team_purses
           SET initial_purse = ?, remaining_purse = GREATEST(0, ? - spent_amount)
           WHERE auction_session_id = ?`,
          [input.initial_purse, input.initial_purse, sessionId]
        );

        await conn.query(
          `INSERT INTO auction_audit_logs (auction_session_id, action, performed_by, metadata)
           VALUES (?, 'AUCTION_SETUP_UPDATED', ?, ?)`,
          [sessionId, input.performed_by, JSON.stringify({ auction_name: input.auction_name })]
        );
      }

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    const updated = await this.getLatestSession();
    if (!updated) throw new AppError('Failed to load auction session.', 500);
    return updated;
  }

  async getRounds(sessionId: number): Promise<AuctionRound[]> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM auction_rounds WHERE auction_session_id = ? ORDER BY round_order ASC, id ASC`,
      [sessionId]
    );
    return rows.map((r) => ({
      id: Number(r.id),
      auction_session_id: Number(r.auction_session_id),
      round_name: String(r.round_name),
      round_type: r.round_type,
      category_key: String(r.category_key),
      round_order: Number(r.round_order),
      status: r.status,
      started_at: r.started_at ? new Date(r.started_at) : null,
      completed_at: r.completed_at ? new Date(r.completed_at) : null,
    }));
  }

  async listAllRegisteredPlayersWithAuctionStatus(sessionId: number | null) {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT
        r.id AS reg_id,
        r.registration_no,
        r.player_name,
        r.mobile,
        r.player_role,
        r.jersey_name,
        r.jersey_number,
        r.bpl_experience,
        r.availability,
        r.photo_data,
        r.status AS registration_status,
        ap.id AS auction_player_id,
        ap.player_type,
        ap.category,
        ap.queue_position,
        ap.base_price,
        ap.auction_status,
        ap.sold_price,
        st.name_marathi AS sold_team_name
      FROM registrations r
      LEFT JOIN auction_players ap
        ON ap.player_id = r.id AND ap.auction_session_id = ?
      LEFT JOIN teams st ON st.id = ap.sold_team_id
      WHERE r.status != 'rejected'
      ORDER BY r.id ASC`,
      [sessionId ?? 0]
    );

    return rows.map((row) => ({
      player_id: Number(row.reg_id),
      registration_no: String(row.registration_no),
      player_name: String(row.player_name || ''),
      mobile: String(row.mobile),
      gender: 'male',
      player_role: String(row.player_role || 'all_rounder'),
      jersey_name: String(row.jersey_name || ''),
      jersey_number: String(row.jersey_number || ''),
      bpl_experience: String(row.bpl_experience || 'नाही'),
      availability: String(row.availability || 'both'),
      photo_data: row.photo_data ? String(row.photo_data) : null,
      registration_status: String(row.registration_status),
      auction_player_id: row.auction_player_id ? Number(row.auction_player_id) : null,
      player_type: row.player_type ? String(row.player_type) : 'REGULAR',
      category: row.category ? String(row.category) : String(row.player_role || 'all_rounder'),
      queue_position: row.queue_position ? Number(row.queue_position) : 0,
      base_price: row.base_price ? Number(row.base_price) : 2000,
      auction_status: row.auction_status ? String(row.auction_status) : 'PENDING',
      sold_price: row.sold_price ? Number(row.sold_price) : null,
      sold_team_name: row.sold_team_name ? String(row.sold_team_name) : null,
    }));
  }

  async saveIconPlayers(params: {
    sessionId: number;
    playerIds: number[];
    lock: boolean;
    performedBy: string;
  }): Promise<AuctionPlayerView[]> {
    const conn = await getPool().getConnection();
    try {
      await conn.beginTransaction();

      const [sessRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM auction_sessions WHERE id = ? FOR UPDATE`,
        [params.sessionId]
      );
      if (sessRows.length === 0) throw new AppError('Auction session not found.', 404);
      const session = mapSessionRow(sessRows[0]);

      if (['ICON_AUCTION', 'MAIN_AUCTION', 'UNSOLD_ROUND', 'COMPLETED'].includes(session.stage) && session.status === 'LIVE') {
        throw new AppError('Cannot edit Icon Players while auction is LIVE.', 409);
      }

      const [iconRoundRows] = await conn.query<RowDataPacket[]>(
        `SELECT id, status FROM auction_rounds WHERE auction_session_id = ? AND round_type = 'ICON' LIMIT 1`,
        [params.sessionId]
      );
      if (iconRoundRows.length > 0 && iconRoundRows[0].status !== 'PENDING') {
        throw new AppError('Cannot edit Icon Players after Icon Auction has started.', 409);
      }

      const iconRoundId = iconRoundRows.length ? Number(iconRoundRows[0].id) : null;
      const iconBasePrice = Number(session.base_prices?.icon ?? 10000);

      // Remove previous un-auctioned ICON entries for this session
      await conn.query(
        `DELETE FROM auction_players WHERE auction_session_id = ? AND player_type = 'ICON' AND auction_status IN ('PENDING', 'QUEUED')`,
        [params.sessionId]
      );

      // Verify unique playerIds
      const uniqueIds = Array.from(new Set(params.playerIds));
      if (uniqueIds.length < 8 || uniqueIds.length > 10) {
        throw new AppError('Select between 8 and 10 unique Icon Players.', 400);
      }

      for (let idx = 0; idx < uniqueIds.length; idx += 1) {
        const pid = uniqueIds[idx];
        const [regRows] = await conn.query<RowDataPacket[]>(
          `SELECT id, player_role FROM registrations WHERE id = ? AND status != 'rejected' LIMIT 1`,
          [pid]
        );
        if (regRows.length === 0) {
          throw new AppError(`Player ID ${pid} is not eligible.`, 400);
        }

        await conn.query(
          `INSERT INTO auction_players (
            auction_session_id, player_id, player_type, category, round_id,
            queue_position, base_price, auction_status
          ) VALUES (?, ?, 'ICON', ?, ?, ?, ?, 'QUEUED')
          ON DUPLICATE KEY UPDATE
            player_type = 'ICON',
            round_id = VALUES(round_id),
            queue_position = VALUES(queue_position),
            base_price = VALUES(base_price),
            auction_status = 'QUEUED'`,
          [
            params.sessionId,
            pid,
            String(regRows[0].player_role || 'all_rounder'),
            iconRoundId,
            idx + 1,
            iconBasePrice,
          ]
        );
      }

      await conn.query(
        `UPDATE auction_sessions SET icon_locked = ?, icon_player_count = ?, stage = 'ICON_SELECTION' WHERE id = ?`,
        [params.lock ? 1 : 0, uniqueIds.length, params.sessionId]
      );

      await conn.query(
        `INSERT INTO auction_audit_logs (auction_session_id, action, performed_by, metadata)
         VALUES (?, ?, ?, ?)`,
        [
          params.sessionId,
          params.lock ? 'ICON_PLAYERS_LOCKED' : 'ICON_PLAYER_SELECTED',
          params.performedBy,
          JSON.stringify({ count: uniqueIds.length, playerIds: uniqueIds }),
        ]
      );

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    return this.getIconPlayers(params.sessionId);
  }

  async getIconPlayers(sessionId: number): Promise<AuctionPlayerView[]> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `${AUCTION_PLAYER_SELECT}
       WHERE ap.auction_session_id = ? AND ap.player_type = 'ICON'
       ORDER BY ap.queue_position ASC, ap.id ASC`,
      [sessionId]
    );
    return rows.map(mapAuctionPlayerRow);
  }

  async reorderQueuePlayers(
    sessionId: number,
    orderedIds: number[],
    performedBy: string
  ): Promise<void> {
    const conn = await getPool().getConnection();
    try {
      await conn.beginTransaction();
      for (let i = 0; i < orderedIds.length; i += 1) {
        await conn.query(
          `UPDATE auction_players SET queue_position = ? WHERE id = ? AND auction_session_id = ?`,
          [i + 1, orderedIds[i], sessionId]
        );
      }
      await conn.query(
        `INSERT INTO auction_audit_logs (auction_session_id, action, performed_by, metadata)
         VALUES (?, 'QUEUE_REORDERED', ?, ?)`,
        [sessionId, performedBy, JSON.stringify({ orderedIds })]
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async startIconAuction(sessionId: number, performedBy: string): Promise<void> {
    const conn = await getPool().getConnection();
    try {
      await conn.beginTransaction();
      const [sessRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM auction_sessions WHERE id = ? FOR UPDATE`,
        [sessionId]
      );
      if (sessRows.length === 0) throw new AppError('Auction session not found.', 404);
      const session = mapSessionRow(sessRows[0]);

      const [iconRows] = await conn.query<RowDataPacket[]>(
        `SELECT id FROM auction_players WHERE auction_session_id = ? AND player_type = 'ICON' ORDER BY queue_position ASC`,
        [sessionId]
      );
      if (iconRows.length < 8) {
        throw new AppError('Cannot start auction – select at least 8 Icon Players.', 400);
      }
      if (!session.icon_locked) {
        await conn.query(`UPDATE auction_sessions SET icon_locked = 1 WHERE id = ?`, [sessionId]);
      }

      const [roundRows] = await conn.query<RowDataPacket[]>(
        `SELECT id FROM auction_rounds WHERE auction_session_id = ? AND round_type = 'ICON' LIMIT 1`,
        [sessionId]
      );
      const iconRoundId = roundRows.length ? Number(roundRows[0].id) : null;
      if (iconRoundId) {
        await conn.query(
          `UPDATE auction_rounds SET status = 'ACTIVE', started_at = COALESCE(started_at, NOW()) WHERE id = ?`,
          [iconRoundId]
        );
      }

      // Activate first queued icon player if no live player
      const [firstPlayerRows] = await conn.query<RowDataPacket[]>(
        `SELECT id, base_price FROM auction_players
         WHERE auction_session_id = ? AND player_type = 'ICON' AND auction_status IN ('QUEUED', 'PENDING')
         ORDER BY queue_position ASC, id ASC LIMIT 1`,
        [sessionId]
      );
      const firstId = firstPlayerRows.length ? Number(firstPlayerRows[0].id) : null;
      if (firstId) {
        await conn.query(
          `UPDATE auction_players SET auction_status = 'LIVE', started_at = NOW() WHERE id = ?`,
          [firstId]
        );
      }

      await conn.query(
        `UPDATE auction_sessions SET
          stage = 'ICON_AUCTION',
          status = 'LIVE',
          current_round_id = ?,
          current_player_id = ?,
          started_at = COALESCE(started_at, NOW())
         WHERE id = ?`,
        [iconRoundId, firstId, sessionId]
      );

      await conn.query(
        `INSERT INTO auction_audit_logs (auction_session_id, action, player_id, performed_by)
         VALUES (?, 'AUCTION_STARTED', ?, ?)`,
        [sessionId, firstId, performedBy]
      );

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async startMainAuction(
    sessionId: number,
    skipIconCheck: boolean,
    performedBy: string
  ): Promise<void> {
    const conn = await getPool().getConnection();
    try {
      await conn.beginTransaction();
      const [sessRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM auction_sessions WHERE id = ? FOR UPDATE`,
        [sessionId]
      );
      if (sessRows.length === 0) throw new AppError('Auction session not found.', 404);
      const session = mapSessionRow(sessRows[0]);

      const [pendingIcons] = await conn.query<RowDataPacket[]>(
        `SELECT COUNT(*) AS cnt FROM auction_players
         WHERE auction_session_id = ? AND player_type = 'ICON' AND auction_status IN ('PENDING', 'QUEUED', 'LIVE')`,
        [sessionId]
      );
      if (Number(pendingIcons[0]?.cnt || 0) > 0 && !skipIconCheck) {
        throw new AppError('Cannot start Main Auction – Icon Auction is not completed.', 400);
      }

      // Close ICON round
      await conn.query(
        `UPDATE auction_rounds SET status = CASE WHEN status = 'ACTIVE' THEN 'COMPLETED' ELSE status END, completed_at = COALESCE(completed_at, NOW())
         WHERE auction_session_id = ? AND round_type = 'ICON'`,
        [sessionId]
      );

      // Load MAIN rounds in order
      const [mainRounds] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM auction_rounds WHERE auction_session_id = ? AND round_type = 'MAIN' ORDER BY round_order ASC`,
        [sessionId]
      );
      const roundByCat = new Map<string, number>();
      for (const mr of mainRounds) {
        roundByCat.set(String(mr.category_key), Number(mr.id));
      }
      const fallbackRoundId = mainRounds.length ? Number(mainRounds[0].id) : null;

      // Populate remaining eligible REGULAR players (NEVER touch ICON players!)
      const [eligibleRows] = await conn.query<RowDataPacket[]>(
        `SELECT r.id, r.player_role
         FROM registrations r
         WHERE r.status != 'rejected'
           AND r.id NOT IN (
             SELECT ap.player_id FROM auction_players ap WHERE ap.auction_session_id = ?
           )
         ORDER BY r.id ASC`,
        [sessionId]
      );

      let pos = 1;
      for (const reg of eligibleRows) {
        const cat = String(reg.player_role || 'all_rounder');
        const roundId = roundByCat.get(cat) ?? fallbackRoundId;
        const basePrice = Number(session.base_prices?.[cat] ?? 2000);

        await conn.query(
          `INSERT INTO auction_players (
            auction_session_id, player_id, player_type, category, round_id,
            queue_position, base_price, auction_status
          ) VALUES (?, ?, 'REGULAR', ?, ?, ?, ?, 'QUEUED')`,
          [sessionId, reg.id, cat, roundId, pos++, basePrice]
        );
      }

      // Find first non-empty MAIN round
      let activeRoundId: number | null = null;
      let firstPlayerId: number | null = null;

      for (const mr of mainRounds) {
        const [pRows] = await conn.query<RowDataPacket[]>(
          `SELECT id FROM auction_players
           WHERE auction_session_id = ? AND round_id = ? AND auction_status IN ('QUEUED', 'PENDING')
           ORDER BY queue_position ASC, id ASC LIMIT 1`,
          [sessionId, mr.id]
        );
        if (pRows.length > 0) {
          activeRoundId = Number(mr.id);
          firstPlayerId = Number(pRows[0].id);
          break;
        } else {
          await conn.query(
            `UPDATE auction_rounds SET status = 'COMPLETED', completed_at = NOW() WHERE id = ?`,
            [mr.id]
          );
        }
      }

      if (activeRoundId) {
        await conn.query(
          `UPDATE auction_rounds SET status = 'ACTIVE', started_at = NOW() WHERE id = ?`,
          [activeRoundId]
        );
      }
      if (firstPlayerId) {
        await conn.query(
          `UPDATE auction_players SET auction_status = 'LIVE', started_at = NOW() WHERE id = ?`,
          [firstPlayerId]
        );
      }

      await conn.query(
        `UPDATE auction_sessions SET
          stage = 'MAIN_AUCTION',
          status = ?,
          current_round_id = ?,
          current_player_id = ?
         WHERE id = ?`,
        [firstPlayerId ? 'LIVE' : 'COMPLETED', activeRoundId, firstPlayerId, sessionId]
      );

      await conn.query(
        `INSERT INTO auction_audit_logs (auction_session_id, action, performed_by, metadata)
         VALUES (?, 'ROUND_CHANGED', ?, ?)`,
        [sessionId, performedBy, JSON.stringify({ stage: 'MAIN_AUCTION', poolCount: eligibleRows.length })]
      );

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async placeBidTx(params: {
    sessionId: number;
    auctionPlayerId: number;
    teamId: number;
    bidAmount: number;
    bidderUserId: number | null;
    bidderLabel: string;
  }): Promise<{ bid: AuctionBidView; player: AuctionPlayerView }> {
    const conn = await getPool().getConnection();
    let insertedBidId = 0;

    try {
      await conn.beginTransaction();

      const [sessRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM auction_sessions WHERE id = ? FOR UPDATE`,
        [params.sessionId]
      );
      if (sessRows.length === 0) throw new AppError('Auction session not found.', 404);
      const session = mapSessionRow(sessRows[0]);

      if (session.status === 'PAUSED') {
        throw new AppError('Bid rejected – auction is currently paused.', 409);
      }
      if (session.status !== 'LIVE') {
        throw new AppError('Bid rejected – auction is not live.', 409);
      }

      const [apRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM auction_players WHERE id = ? AND auction_session_id = ? FOR UPDATE`,
        [params.auctionPlayerId, params.sessionId]
      );
      if (apRows.length === 0) throw new AppError('Auction player not found.', 404);
      const ap = apRows[0];

      if (ap.auction_status === 'SOLD') {
        throw new AppError('Player has already been sold.', 409);
      }
      if (ap.auction_status !== 'LIVE') {
        throw new AppError('Bid rejected – this player is not currently LIVE.', 409);
      }

      // Verify team active
      const [teamRows] = await conn.query<RowDataPacket[]>(
        `SELECT id, name_marathi, status FROM teams WHERE id = ? LIMIT 1`,
        [params.teamId]
      );
      if (teamRows.length === 0 || teamRows[0].status !== 'active') {
        throw new AppError('Bid rejected – team is not active.', 400);
      }

      // Lock team purse
      const [purseRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM team_purses WHERE auction_session_id = ? AND team_id = ? FOR UPDATE`,
        [params.sessionId, params.teamId]
      );
      if (purseRows.length === 0) throw new AppError('Team purse record not found.', 404);
      const purse = purseRows[0];

      const playersBought = Number(purse.players_bought);
      const remainingPurse = Number(purse.remaining_purse);

      if (playersBought >= session.max_squad_size) {
        throw new AppError('Team squad limit reached.', 409);
      }

      // Max possible bid reserve for remaining minimum squad slots
      const minCatPrice = Math.min(
        ...Object.values(session.base_prices).map((v) => Number(v) || 1000),
        1000
      );
      const slotsLeftAfterThis = Math.max(0, session.min_squad_size - playersBought - 1);
      const maxPossibleBid = Math.max(0, remainingPurse - slotsLeftAfterThis * minCatPrice);

      if (params.bidAmount > remainingPurse || params.bidAmount > maxPossibleBid) {
        throw new AppError(
          `Bid rejected – team purse is insufficient (Max Bid: ₹${maxPossibleBid.toLocaleString('en-IN')}).`,
          409
        );
      }

      const currentBid = ap.current_bid !== null && ap.current_bid !== undefined ? Number(ap.current_bid) : null;
      const basePrice = Number(ap.base_price);

      if (currentBid === null) {
        if (params.bidAmount < basePrice) {
          throw new AppError(`Bid must be at least Base Price (₹${basePrice.toLocaleString('en-IN')}).`, 400);
        }
      } else {
        if (params.bidAmount <= currentBid) {
          throw new AppError('Bid must be greater than the current highest bid.', 400);
        }
        if (params.bidAmount - currentBid < session.bid_increment && params.bidAmount < currentBid + 100) {
          throw new AppError(`Minimum bid increment is ₹${session.bid_increment.toLocaleString('en-IN')}.`, 400);
        }
      }

      const [bidRes] = await conn.query<ResultSetHeader>(
        `INSERT INTO auction_bids (
          auction_session_id, auction_player_id, team_id, bid_amount,
          bidder_user_id, bidder_label, bid_time, is_winning_bid
        ) VALUES (?, ?, ?, ?, ?, ?, NOW(), 0)`,
        [
          params.sessionId,
          params.auctionPlayerId,
          params.teamId,
          params.bidAmount,
          params.bidderUserId,
          params.bidderLabel,
        ]
      );
      insertedBidId = bidRes.insertId;

      await conn.query(
        `UPDATE auction_players SET current_bid = ?, highest_bidder_team_id = ? WHERE id = ?`,
        [params.bidAmount, params.teamId, params.auctionPlayerId]
      );

      await conn.query(
        `INSERT INTO auction_audit_logs (auction_session_id, action, player_id, team_id, bid_amount, performed_by)
         VALUES (?, 'BID_PLACED', ?, ?, ?, ?)`,
        [params.sessionId, ap.player_id, params.teamId, params.bidAmount, params.bidderLabel]
      );

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    const [bidRows] = await getPool().query<RowDataPacket[]>(
      `SELECT b.*, r.player_name, r.registration_no, COALESCE(ar.round_name, 'Auction') AS round_name,
              t.name_marathi AS team_name, t.code AS team_code
       FROM auction_bids b
       INNER JOIN auction_players ap ON ap.id = b.auction_player_id
       INNER JOIN registrations r ON r.id = ap.player_id
       LEFT JOIN auction_rounds ar ON ar.id = ap.round_id
       INNER JOIN teams t ON t.id = b.team_id
       WHERE b.id = ? LIMIT 1`,
      [insertedBidId]
    );

    const [apRows] = await getPool().query<RowDataPacket[]>(
      `${AUCTION_PLAYER_SELECT} WHERE ap.id = ? LIMIT 1`,
      [params.auctionPlayerId]
    );

    const b = bidRows[0];
    return {
      bid: {
        id: Number(b.id),
        auction_session_id: Number(b.auction_session_id),
        auction_player_id: Number(b.auction_player_id),
        player_name: String(b.player_name),
        registration_no: String(b.registration_no),
        round_name: String(b.round_name),
        team_id: Number(b.team_id),
        team_name: String(b.team_name),
        team_code: String(b.team_code),
        bid_amount: Number(b.bid_amount),
        bidder_user_id: b.bidder_user_id ? Number(b.bidder_user_id) : null,
        bidder_label: b.bidder_label ? String(b.bidder_label) : null,
        bid_time: new Date(b.bid_time),
        is_winning_bid: Boolean(b.is_winning_bid),
      },
      player: mapAuctionPlayerRow(apRows[0]),
    };
  }

  async sellPlayerTx(params: {
    sessionId: number;
    auctionPlayerId: number;
    performedBy: string;
  }): Promise<AuctionPlayerView> {
    const conn = await getPool().getConnection();
    try {
      await conn.beginTransaction();

      // 1. Lock player auction row
      const [apRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM auction_players WHERE id = ? AND auction_session_id = ? FOR UPDATE`,
        [params.auctionPlayerId, params.sessionId]
      );
      if (apRows.length === 0) throw new AppError('Auction player not found.', 404);
      const ap = apRows[0];

      // 2. Verify player is still LIVE
      if (ap.auction_status === 'SOLD') {
        throw new AppError('Player has already been sold.', 409);
      }
      if (ap.auction_status !== 'LIVE') {
        throw new AppError('Only a LIVE player can be marked SOLD.', 409);
      }

      // 3. Verify winning team & bid
      if (!ap.highest_bidder_team_id || ap.current_bid === null) {
        throw new AppError('Cannot sell player without any valid bid. Mark UNSOLD instead.', 400);
      }

      const winningTeamId = Number(ap.highest_bidder_team_id);
      const soldPrice = Number(ap.current_bid);

      const [sessRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM auction_sessions WHERE id = ? FOR UPDATE`,
        [params.sessionId]
      );
      const session = mapSessionRow(sessRows[0]);

      // 4. Lock & verify team purse
      const [purseRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM team_purses WHERE auction_session_id = ? AND team_id = ? FOR UPDATE`,
        [params.sessionId, winningTeamId]
      );
      if (purseRows.length === 0) throw new AppError('Winning team purse not found.', 404);
      const purse = purseRows[0];

      if (Number(purse.players_bought) >= session.max_squad_size) {
        throw new AppError('Team squad limit reached.', 409);
      }
      if (Number(purse.remaining_purse) < soldPrice) {
        throw new AppError('Bid rejected – insufficient remaining purse.', 409);
      }

      const [teamRows] = await conn.query<RowDataPacket[]>(
        `SELECT id, name_marathi FROM teams WHERE id = ? LIMIT 1`,
        [winningTeamId]
      );
      const teamName = String(teamRows[0]?.name_marathi || '');

      // 5. Find & mark final winning bid
      const [winBidRows] = await conn.query<RowDataPacket[]>(
        `SELECT id FROM auction_bids
         WHERE auction_player_id = ? AND team_id = ? AND bid_amount = ?
         ORDER BY id DESC LIMIT 1`,
        [params.auctionPlayerId, winningTeamId, soldPrice]
      );
      const finalBidId = winBidRows.length ? Number(winBidRows[0].id) : null;
      if (finalBidId) {
        await conn.query(`UPDATE auction_bids SET is_winning_bid = 1 WHERE id = ?`, [finalBidId]);
      }

      // 6. Insert auction result
      await conn.query(
        `INSERT INTO auction_results (
          auction_session_id, player_id, auction_player_id, player_type,
          status, team_id, base_price, sold_price, final_bid_id, completed_at
        ) VALUES (?, ?, ?, ?, 'SOLD', ?, ?, ?, ?, NOW())`,
        [
          params.sessionId,
          ap.player_id,
          params.auctionPlayerId,
          ap.player_type,
          winningTeamId,
          ap.base_price,
          soldPrice,
          finalBidId,
        ]
      );

      // 7. Update auction_players & registrations
      await conn.query(
        `UPDATE auction_players SET
          auction_status = 'SOLD',
          sold_team_id = ?,
          sold_price = ?,
          sold_at = NOW()
         WHERE id = ?`,
        [winningTeamId, soldPrice, params.auctionPlayerId]
      );

      await conn.query(
        `UPDATE registrations SET assigned_team_id = ?, assigned_team_name = ? WHERE id = ?`,
        [winningTeamId, teamName, ap.player_id]
      );

      // 8. Update team purse & squad count
      const newSpent = Number(purse.spent_amount) + soldPrice;
      const newRemaining = Number(purse.initial_purse) - newSpent;
      const newBought = Number(purse.players_bought) + 1;
      if (newRemaining < 0) {
        throw new AppError('Negative purse is not allowed.', 409);
      }

      await conn.query(
        `UPDATE team_purses SET
          spent_amount = ?,
          remaining_purse = ?,
          players_bought = ?
         WHERE id = ?`,
        [newSpent, newRemaining, newBought, purse.id]
      );

      // 9. Clear active player pointer
      await conn.query(
        `UPDATE auction_sessions SET current_player_id = NULL WHERE id = ? AND current_player_id = ?`,
        [params.sessionId, params.auctionPlayerId]
      );

      // 10. Audit log
      await conn.query(
        `INSERT INTO auction_audit_logs (auction_session_id, action, player_id, team_id, bid_amount, performed_by)
         VALUES (?, 'PLAYER_SOLD', ?, ?, ?, ?)`,
        [params.sessionId, ap.player_id, winningTeamId, soldPrice, params.performedBy]
      );

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    const [rows] = await getPool().query<RowDataPacket[]>(
      `${AUCTION_PLAYER_SELECT} WHERE ap.id = ? LIMIT 1`,
      [params.auctionPlayerId]
    );
    return mapAuctionPlayerRow(rows[0]);
  }

  async markUnsoldTx(params: {
    sessionId: number;
    auctionPlayerId: number;
    performedBy: string;
  }): Promise<AuctionPlayerView> {
    const conn = await getPool().getConnection();
    try {
      await conn.beginTransaction();

      const [apRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM auction_players WHERE id = ? AND auction_session_id = ? FOR UPDATE`,
        [params.auctionPlayerId, params.sessionId]
      );
      if (apRows.length === 0) throw new AppError('Auction player not found.', 404);
      const ap = apRows[0];

      if (ap.auction_status === 'SOLD') {
        throw new AppError('Player has already been sold.', 409);
      }

      await conn.query(
        `INSERT INTO auction_results (
          auction_session_id, player_id, auction_player_id, player_type,
          status, team_id, base_price, sold_price, final_bid_id, completed_at
        ) VALUES (?, ?, ?, ?, 'UNSOLD', NULL, ?, NULL, NULL, NOW())`,
        [params.sessionId, ap.player_id, params.auctionPlayerId, ap.player_type, ap.base_price]
      );

      await conn.query(
        `UPDATE auction_players SET
          auction_status = 'UNSOLD',
          current_bid = NULL,
          highest_bidder_team_id = NULL,
          sold_team_id = NULL,
          sold_price = NULL
         WHERE id = ?`,
        [params.auctionPlayerId]
      );

      await conn.query(
        `UPDATE auction_sessions SET current_player_id = NULL WHERE id = ? AND current_player_id = ?`,
        [params.sessionId, params.auctionPlayerId]
      );

      await conn.query(
        `INSERT INTO auction_audit_logs (auction_session_id, action, player_id, performed_by)
         VALUES (?, 'PLAYER_UNSOLD', ?, ?)`,
        [params.sessionId, ap.player_id, params.performedBy]
      );

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    const [rows] = await getPool().query<RowDataPacket[]>(
      `${AUCTION_PLAYER_SELECT} WHERE ap.id = ? LIMIT 1`,
      [params.auctionPlayerId]
    );
    return mapAuctionPlayerRow(rows[0]);
  }

  async activateNextPlayer(sessionId: number, specificPlayerId?: number): Promise<AuctionPlayerView | null> {
    const conn = await getPool().getConnection();
    let chosenId: number | null = null;

    try {
      await conn.beginTransaction();
      const [sessRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM auction_sessions WHERE id = ? FOR UPDATE`,
        [sessionId]
      );
      if (sessRows.length === 0) throw new AppError('Auction session not found.', 404);
      const session = mapSessionRow(sessRows[0]);

      // Skip any previous LIVE player if moving manually
      if (session.current_player_id) {
        await conn.query(
          `UPDATE auction_players SET auction_status = 'QUEUED' WHERE id = ? AND auction_status = 'LIVE'`,
          [session.current_player_id]
        );
      }

      if (specificPlayerId) {
        const [specRows] = await conn.query<RowDataPacket[]>(
          `SELECT id, round_id FROM auction_players WHERE id = ? AND auction_session_id = ? AND auction_status IN ('QUEUED', 'PENDING', 'SKIPPED') LIMIT 1`,
          [specificPlayerId, sessionId]
        );
        if (specRows.length === 0) {
          throw new AppError('Selected player is not available in the queue.', 400);
        }
        chosenId = Number(specRows[0].id);
        await conn.query(
          `UPDATE auction_players SET auction_status = 'LIVE', started_at = NOW() WHERE id = ?`,
          [chosenId]
        );
        await conn.query(
          `UPDATE auction_sessions SET current_player_id = ?, current_round_id = COALESCE(?, current_round_id), status = 'LIVE' WHERE id = ?`,
          [chosenId, specRows[0].round_id, sessionId]
        );
      } else {
        // Find next queued player in current round, or advance round within same stage
        let nextRows: RowDataPacket[] = [];
        if (session.current_round_id) {
          const [r] = await conn.query<RowDataPacket[]>(
            `SELECT id, round_id FROM auction_players
             WHERE auction_session_id = ? AND round_id = ? AND auction_status IN ('QUEUED', 'PENDING', 'SKIPPED')
             ORDER BY queue_position ASC, id ASC LIMIT 1`,
            [sessionId, session.current_round_id]
          );
          nextRows = r;
        }

        if (nextRows.length === 0 && session.stage === 'MAIN_AUCTION') {
          if (session.current_round_id) {
            await conn.query(
              `UPDATE auction_rounds SET status = 'COMPLETED', completed_at = NOW() WHERE id = ?`,
              [session.current_round_id]
            );
          }

          const [nextMainRounds] = await conn.query<RowDataPacket[]>(
            `SELECT id FROM auction_rounds
             WHERE auction_session_id = ? AND round_type = 'MAIN' AND status = 'PENDING'
             ORDER BY round_order ASC`,
            [sessionId]
          );
          for (const mr of nextMainRounds) {
            const [r] = await conn.query<RowDataPacket[]>(
              `SELECT id, round_id FROM auction_players
               WHERE auction_session_id = ? AND round_id = ? AND auction_status IN ('QUEUED', 'PENDING', 'SKIPPED')
               ORDER BY queue_position ASC, id ASC LIMIT 1`,
              [sessionId, mr.id]
            );
            if (r.length > 0) {
              await conn.query(
                `UPDATE auction_rounds SET status = 'ACTIVE', started_at = NOW() WHERE id = ?`,
                [mr.id]
              );
              nextRows = r;
              break;
            } else {
              await conn.query(
                `UPDATE auction_rounds SET status = 'COMPLETED', completed_at = NOW() WHERE id = ?`,
                [mr.id]
              );
            }
          }
        }

        if (nextRows.length > 0) {
          chosenId = Number(nextRows[0].id);
          await conn.query(
            `UPDATE auction_players SET auction_status = 'LIVE', started_at = NOW() WHERE id = ?`,
            [chosenId]
          );
          await conn.query(
            `UPDATE auction_sessions SET current_player_id = ?, current_round_id = COALESCE(?, current_round_id), status = 'LIVE' WHERE id = ?`,
            [chosenId, nextRows[0].round_id, sessionId]
          );
        } else {
          // Current round / stage completed
          if (session.current_round_id) {
            await conn.query(
              `UPDATE auction_rounds SET status = 'COMPLETED', completed_at = NOW() WHERE id = ?`,
              [session.current_round_id]
            );
          }
          await conn.query(
            `UPDATE auction_sessions SET current_player_id = NULL, status = 'READY' WHERE id = ?`,
            [sessionId]
          );
        }
      }

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    if (!chosenId) return null;
    const [rows] = await getPool().query<RowDataPacket[]>(
      `${AUCTION_PLAYER_SELECT} WHERE ap.id = ? LIMIT 1`,
      [chosenId]
    );
    return rows.length ? mapAuctionPlayerRow(rows[0]) : null;
  }

  async activatePreviousPlayer(sessionId: number): Promise<AuctionPlayerView | null> {
    const conn = await getPool().getConnection();
    let chosenId: number | null = null;

    try {
      await conn.beginTransaction();
      const [sessRows] = await conn.query<RowDataPacket[]>(
        `SELECT * FROM auction_sessions WHERE id = ? FOR UPDATE`,
        [sessionId]
      );
      if (sessRows.length === 0) throw new AppError('Auction session not found.', 404);
      const session = mapSessionRow(sessRows[0]);

      // Put current LIVE player back at the front of the queue so Next Player returns to it
      if (session.current_player_id) {
        const [minRows] = await conn.query<RowDataPacket[]>(
          `SELECT COALESCE(MIN(queue_position), 1) AS min_pos FROM auction_players WHERE auction_session_id = ?`,
          [sessionId]
        );
        const frontPos = Number(minRows[0]?.min_pos || 1) - 1;
        await conn.query(
          `UPDATE auction_players SET auction_status = 'QUEUED', queue_position = ? WHERE id = ? AND auction_status = 'LIVE'`,
          [frontPos, session.current_player_id]
        );
      }

      // Pick the last queued remaining player (most recently skipped by Next Player)
      const [prevRows] = await conn.query<RowDataPacket[]>(
        `SELECT id, round_id FROM auction_players
         WHERE auction_session_id = ? AND auction_status IN ('QUEUED', 'PENDING', 'SKIPPED')
           AND (? IS NULL OR id != ?)
         ORDER BY queue_position DESC, id DESC LIMIT 1`,
        [sessionId, session.current_player_id, session.current_player_id]
      );

      if (prevRows.length > 0) {
        chosenId = Number(prevRows[0].id);
        await conn.query(
          `UPDATE auction_players SET auction_status = 'LIVE', started_at = NOW() WHERE id = ?`,
          [chosenId]
        );
        await conn.query(
          `UPDATE auction_sessions SET current_player_id = ?, current_round_id = COALESCE(?, current_round_id), status = 'LIVE' WHERE id = ?`,
          [chosenId, prevRows[0].round_id, sessionId]
        );
      }

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    if (!chosenId) return null;
    const [rows] = await getPool().query<RowDataPacket[]>(
      `${AUCTION_PLAYER_SELECT} WHERE ap.id = ? LIMIT 1`,
      [chosenId]
    );
    return rows.length ? mapAuctionPlayerRow(rows[0]) : null;
  }

  async addUnsoldToRound(
    sessionId: number,
    auctionPlayerIds: number[],
    performedBy: string
  ): Promise<void> {
    const conn = await getPool().getConnection();
    try {
      await conn.beginTransaction();

      let [unsoldRounds] = await conn.query<RowDataPacket[]>(
        `SELECT id FROM auction_rounds WHERE auction_session_id = ? AND round_type = 'UNSOLD' LIMIT 1`,
        [sessionId]
      );
      let unsoldRoundId: number;
      if (unsoldRounds.length === 0) {
        const [ins] = await conn.query<ResultSetHeader>(
          `INSERT INTO auction_rounds (auction_session_id, round_name, round_type, category_key, round_order, status)
           VALUES (?, 'Unsold Players Round', 'UNSOLD', 'unsold', 99, 'ACTIVE')`,
          [sessionId]
        );
        unsoldRoundId = ins.insertId;
      } else {
        unsoldRoundId = Number(unsoldRounds[0].id);
        await conn.query(
          `UPDATE auction_rounds SET status = 'ACTIVE', started_at = COALESCE(started_at, NOW()) WHERE id = ?`,
          [unsoldRoundId]
        );
      }

      for (let i = 0; i < auctionPlayerIds.length; i += 1) {
        await conn.query(
          `UPDATE auction_players SET
            player_type = 'UNSOLD',
            round_id = ?,
            queue_position = ?,
            auction_status = 'QUEUED',
            current_bid = NULL,
            highest_bidder_team_id = NULL
           WHERE id = ? AND auction_session_id = ? AND auction_status = 'UNSOLD'`,
          [unsoldRoundId, i + 1, auctionPlayerIds[i], sessionId]
        );
      }

      const [firstRows] = await conn.query<RowDataPacket[]>(
        `SELECT id FROM auction_players WHERE auction_session_id = ? AND round_id = ? AND auction_status = 'QUEUED' ORDER BY queue_position ASC LIMIT 1`,
        [sessionId, unsoldRoundId]
      );
      const firstId = firstRows.length ? Number(firstRows[0].id) : null;
      if (firstId) {
        await conn.query(
          `UPDATE auction_players SET auction_status = 'LIVE', started_at = NOW() WHERE id = ?`,
          [firstId]
        );
      }

      await conn.query(
        `UPDATE auction_sessions SET
          stage = 'UNSOLD_ROUND',
          status = ?,
          current_round_id = ?,
          current_player_id = ?
         WHERE id = ?`,
        [firstId ? 'LIVE' : 'READY', unsoldRoundId, firstId, sessionId]
      );

      await conn.query(
        `INSERT INTO auction_audit_logs (auction_session_id, action, performed_by, metadata)
         VALUES (?, 'UNSOLD_ROUND_STARTED', ?, ?)`,
        [sessionId, performedBy, JSON.stringify({ count: auctionPlayerIds.length })]
      );

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async updateSessionStatusAndStage(
    sessionId: number,
    updates: { status?: string; stage?: AuctionStage; auditAction?: string; performedBy: string }
  ): Promise<void> {
    const sets: string[] = [];
    const params: Array<string | number> = [];

    if (updates.status) {
      sets.push(`status = ?`);
      params.push(updates.status);
      if (updates.status === 'PAUSED') sets.push(`paused_at = NOW()`);
      if (updates.status === 'COMPLETED') sets.push(`completed_at = NOW()`);
    }
    if (updates.stage) {
      sets.push(`stage = ?`);
      params.push(updates.stage);
    }

    if (sets.length > 0) {
      await getPool().query(`UPDATE auction_sessions SET ${sets.join(', ')} WHERE id = ?`, [
        ...params,
        sessionId,
      ]);
    }

    if (updates.auditAction) {
      await getPool().query(
        `INSERT INTO auction_audit_logs (auction_session_id, action, performed_by) VALUES (?, ?, ?)`,
        [sessionId, updates.auditAction, updates.performedBy]
      );
    }
  }

  async getTeamPurses(session: AuctionSession): Promise<TeamPurseView[]> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT
        tp.*,
        t.code AS team_code,
        t.name_marathi AS team_name_marathi,
        t.name_english AS team_name_english,
        t.accent_color,
        COALESCE(MAX(ap.sold_price), 0) AS highest_purchase,
        COALESCE(AVG(ap.sold_price), 0) AS average_purchase
      FROM team_purses tp
      INNER JOIN teams t ON t.id = tp.team_id
      LEFT JOIN auction_players ap
        ON ap.auction_session_id = tp.auction_session_id
        AND ap.sold_team_id = tp.team_id
        AND ap.auction_status = 'SOLD'
      WHERE tp.auction_session_id = ?
      GROUP BY tp.id
      ORDER BY t.display_order ASC`,
      [session.id]
    );

    const baseValues = Object.values(session.base_prices).map((v) => Number(v)).filter((v) => v > 0);
    const minCatPrice = baseValues.length > 0 ? Math.min(...baseValues) : 100;

    return rows.map((r) => {
      const initialPurse = Number(r.initial_purse);
      const spentAmount = Number(r.spent_amount);
      const remainingPurse = Number(r.remaining_purse);
      const playersBought = Number(r.players_bought);
      const playersRemaining = Math.max(0, session.max_squad_size - playersBought);
      const slotsLeftAfterThis = Math.max(0, session.min_squad_size - playersBought - 1);
      const maxPossibleBid =
        playersRemaining <= 0
          ? 0
          : Math.max(0, remainingPurse - slotsLeftAfterThis * minCatPrice);

      let canBid = true;
      let blockReason: string | null = null;
      if (playersRemaining <= 0) {
        canBid = false;
        blockReason = 'Squad Full';
      } else if (maxPossibleBid < minCatPrice) {
        canBid = false;
        blockReason = 'Insufficient Purse';
      }

      return {
        id: Number(r.id),
        auction_session_id: Number(r.auction_session_id),
        team_id: Number(r.team_id),
        team_code: String(r.team_code),
        team_name_marathi: String(r.team_name_marathi),
        team_name_english: String(r.team_name_english),
        accent_color: String(r.accent_color || '#0F274A'),
        initial_purse: initialPurse,
        spent_amount: spentAmount,
        remaining_purse: remainingPurse,
        players_bought: playersBought,
        players_remaining: playersRemaining,
        max_possible_bid: maxPossibleBid,
        can_bid: canBid,
        block_reason: blockReason,
        highest_purchase: Number(r.highest_purchase || 0),
        average_purchase: Math.round(Number(r.average_purchase || 0)),
      };
    });
  }

  async getPlayersBySession(
    sessionId: number,
    filter?: { playerType?: string; status?: string; roundId?: number }
  ): Promise<AuctionPlayerView[]> {
    const conds = ['ap.auction_session_id = ?'];
    const params: Array<string | number> = [sessionId];

    if (filter?.playerType) {
      conds.push('ap.player_type = ?');
      params.push(filter.playerType);
    }
    if (filter?.status) {
      conds.push('ap.auction_status = ?');
      params.push(filter.status);
    }
    if (filter?.roundId) {
      conds.push('ap.round_id = ?');
      params.push(filter.roundId);
    }

    const [rows] = await getPool().query<RowDataPacket[]>(
      `${AUCTION_PLAYER_SELECT}
       WHERE ${conds.join(' AND ')}
       ORDER BY ap.queue_position ASC, ap.id ASC`,
      params
    );
    return rows.map(mapAuctionPlayerRow);
  }

  async getRecentBids(sessionId: number, limit = 15, auctionPlayerId?: number): Promise<AuctionBidView[]> {
    const conds = ['b.auction_session_id = ?'];
    const params: Array<string | number> = [sessionId];
    if (auctionPlayerId) {
      conds.push('b.auction_player_id = ?');
      params.push(auctionPlayerId);
    }

    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT b.*, r.player_name, r.registration_no, COALESCE(ar.round_name, 'Auction') AS round_name,
              t.name_marathi AS team_name, t.code AS team_code
       FROM auction_bids b
       INNER JOIN auction_players ap ON ap.id = b.auction_player_id
       INNER JOIN registrations r ON r.id = ap.player_id
       LEFT JOIN auction_rounds ar ON ar.id = ap.round_id
       INNER JOIN teams t ON t.id = b.team_id
       WHERE ${conds.join(' AND ')}
       ORDER BY b.id DESC
       LIMIT ?`,
      [...params, limit]
    );

    return rows.map((b) => ({
      id: Number(b.id),
      auction_session_id: Number(b.auction_session_id),
      auction_player_id: Number(b.auction_player_id),
      player_name: String(b.player_name),
      registration_no: String(b.registration_no),
      round_name: String(b.round_name),
      team_id: Number(b.team_id),
      team_name: String(b.team_name),
      team_code: String(b.team_code),
      bid_amount: Number(b.bid_amount),
      bidder_user_id: b.bidder_user_id ? Number(b.bidder_user_id) : null,
      bidder_label: b.bidder_label ? String(b.bidder_label) : null,
      bid_time: new Date(b.bid_time),
      is_winning_bid: Boolean(b.is_winning_bid),
    }));
  }

  async getAuditLogs(sessionId: number, limit = 100): Promise<AuctionAuditLogView[]> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT * FROM auction_audit_logs WHERE auction_session_id = ? ORDER BY id DESC LIMIT ?`,
      [sessionId, limit]
    );
    return rows.map((r) => ({
      id: Number(r.id),
      auction_session_id: Number(r.auction_session_id),
      action: String(r.action),
      player_id: r.player_id ? Number(r.player_id) : null,
      team_id: r.team_id ? Number(r.team_id) : null,
      bid_amount: r.bid_amount !== null ? Number(r.bid_amount) : null,
      performed_by: r.performed_by ? String(r.performed_by) : null,
      metadata: r.metadata ? String(r.metadata) : null,
      created_at: new Date(r.created_at),
    }));
  }

  async upsertTeamOwnerAccount(input: {
    team_id: number;
    name: string;
    email: string;
    password: string;
  }) {
    const passwordHash = await bcrypt.hash(input.password, 12);
    await getPool().query(
      `INSERT INTO admin_users (name, email, password_hash, role, team_id, status, is_active)
       VALUES (?, ?, ?, 'team_owner', ?, 'active', TRUE)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         password_hash = VALUES(password_hash),
         role = 'team_owner',
         team_id = VALUES(team_id),
         status = 'active',
         is_active = TRUE`,
      [input.name, input.email.toLowerCase(), passwordHash, input.team_id]
    );
  }

  async listTeamOwners() {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT u.id, u.name, u.email, u.team_id, u.status, t.name_marathi AS team_name
       FROM admin_users u
       LEFT JOIN teams t ON t.id = u.team_id
       WHERE u.role = 'team_owner'
       ORDER BY u.id ASC`
    );
    return rows.map((r) => ({
      id: Number(r.id),
      name: String(r.name),
      email: String(r.email),
      team_id: r.team_id ? Number(r.team_id) : null,
      team_name: r.team_name ? String(r.team_name) : null,
      status: String(r.status),
    }));
  }
}
