import { API_URL } from '../config/api';
import {
  AuctionBidView,
  AuctionCategoryConfig,
  AuctionPlayerStatus,
  AuctionPlayerType,
  AuctionPlayerView,
  AuctionReportsSummary,
  AuctionSession,
  IconCandidatePlayer,
  LiveAuctionSnapshot,
  TeamOwnerAccount,
  TeamSquadItem,
} from '../types/auction';
import { apiClient, getStoredAdminToken } from './api';

export async function getAuctionSnapshot(): Promise<LiveAuctionSnapshot> {
  const { data } = await apiClient.get<{ success: boolean; data: LiveAuctionSnapshot }>(
    '/auction/current',
    { params: { _t: Date.now() } }
  );
  return data.data;
}

export async function saveAuctionSetup(payload: {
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
}): Promise<AuctionSession> {
  const { data } = await apiClient.post<{ success: boolean; data: AuctionSession }>(
    '/auction/setup',
    payload
  );
  return data.data;
}

export async function getIconCandidates(): Promise<{
  session: AuctionSession | null;
  players: IconCandidatePlayer[];
}> {
  const { data } = await apiClient.get('/auction/icon-candidates');
  return data.data;
}

export async function getIconPlayers(): Promise<{
  session: AuctionSession;
  players: AuctionPlayerView[];
}> {
  const { data } = await apiClient.get('/auction/icon-players');
  return data.data;
}

export async function saveIconPlayers(playerIds: number[], lock: boolean) {
  const { data } = await apiClient.post('/auction/icon-players', { playerIds, lock });
  return data.data;
}

export async function reorderAuctionPlayers(orderedIds: number[]): Promise<LiveAuctionSnapshot> {
  const { data } = await apiClient.post('/auction/reorder', { orderedIds });
  return data.data;
}

export async function startIconAuction(): Promise<LiveAuctionSnapshot> {
  const { data } = await apiClient.post('/auction/start-icon');
  return data.data;
}

export async function startMainAuction(skipIconCheck = false): Promise<LiveAuctionSnapshot> {
  const { data } = await apiClient.post('/auction/start-main', { skipIconCheck });
  return data.data;
}

export async function startUnsoldRound(auctionPlayerIds: number[]): Promise<LiveAuctionSnapshot> {
  const { data } = await apiClient.post('/auction/start-unsold', { auctionPlayerIds });
  return data.data;
}

export async function pauseAuction(): Promise<LiveAuctionSnapshot> {
  const { data } = await apiClient.post('/auction/pause');
  return data.data;
}

export async function resumeAuction(): Promise<LiveAuctionSnapshot> {
  const { data } = await apiClient.post('/auction/resume');
  return data.data;
}

export async function resetAuctionTimer() {
  const { data } = await apiClient.post('/auction/reset-timer');
  return data.data;
}

export async function completeAuction(): Promise<LiveAuctionSnapshot> {
  const { data } = await apiClient.post('/auction/complete');
  return data.data;
}

export async function placeAdminBid(payload: {
  teamId: number;
  bidAmount?: number;
  incrementAmount?: number;
}) {
  const { data } = await apiClient.post('/auction/bid', payload);
  return data.data;
}

export async function placeTeamOwnerBid(payload: {
  teamId: number;
  bidAmount?: number;
  incrementAmount?: number;
}) {
  const { data } = await apiClient.post('/auction/team-bid', payload);
  return data.data;
}

export async function sellCurrentPlayer() {
  const { data } = await apiClient.post('/auction/sell');
  return data.data;
}

export async function markCurrentPlayerUnsold() {
  const { data } = await apiClient.post('/auction/unsold');
  return data.data;
}

export async function loadNextPlayer(auctionPlayerId?: number): Promise<LiveAuctionSnapshot> {
  const { data } = await apiClient.post('/auction/next-player', { auctionPlayerId });
  return data.data;
}

export async function loadPreviousPlayer(): Promise<LiveAuctionSnapshot> {
  const { data } = await apiClient.post('/auction/prev-player');
  return data.data;
}

export async function removePlayerFromQueue(auctionPlayerId: number): Promise<LiveAuctionSnapshot> {
  const { data } = await apiClient.post(`/auction/queue/${auctionPlayerId}/remove`);
  return data.data;
}

export async function addPlayerToQueue(
  auctionPlayerId: number,
  roundId?: number | null
): Promise<LiveAuctionSnapshot> {
  const { data } = await apiClient.post(`/auction/queue/${auctionPlayerId}/add`, { roundId });
  return data.data;
}

export async function getAuctionPlayers(params?: {
  playerType?: AuctionPlayerType;
  status?: AuctionPlayerStatus;
  teamId?: number;
  roundId?: number;
  search?: string;
}): Promise<AuctionPlayerView[]> {
  const { data } = await apiClient.get<{ success: boolean; data: AuctionPlayerView[] }>(
    '/auction/players',
    { params }
  );
  return data.data;
}

export async function getAuctionBids(
  limit = 150,
  auctionPlayerId?: number
): Promise<AuctionBidView[]> {
  const { data } = await apiClient.get<{ success: boolean; data: AuctionBidView[] }>(
    '/auction/bids',
    { params: { limit, auctionPlayerId } }
  );
  return data.data;
}

export async function getTeamSquads(): Promise<{
  session: AuctionSession | null;
  teams: TeamSquadItem[];
}> {
  const { data } = await apiClient.get('/auction/squads');
  return data.data;
}

export async function getAuctionReports(): Promise<AuctionReportsSummary> {
  const { data } = await apiClient.get<{ success: boolean; data: AuctionReportsSummary }>(
    '/auction/reports'
  );
  return data.data;
}

export async function listTeamOwners(): Promise<TeamOwnerAccount[]> {
  const { data } = await apiClient.get<{ success: boolean; data: TeamOwnerAccount[] }>(
    '/auction/team-owners'
  );
  return data.data;
}

export async function upsertTeamOwner(payload: {
  team_id: number;
  name: string;
  email: string;
  password: string;
}) {
  const { data } = await apiClient.post('/auction/team-owners', payload);
  return data.data;
}

export function getAuctionExportUrl(format: 'excel' | 'csv' | 'pdf', query = ''): string {
  const token = getStoredAdminToken();
  const base = `${API_URL}/auction/export/${format}`;
  const sep = query ? `?${query}&token=${encodeURIComponent(token || '')}` : `?token=${encodeURIComponent(token || '')}`;
  return `${base}${sep}`;
}
