import { PlayerRole, RegistrationStatus } from './index';

export type AuctionStage =
  | 'SETUP'
  | 'ICON_SELECTION'
  | 'ICON_AUCTION'
  | 'MAIN_AUCTION'
  | 'UNSOLD_ROUND'
  | 'COMPLETED';

export type AuctionSessionStatus = 'DRAFT' | 'READY' | 'LIVE' | 'PAUSED' | 'COMPLETED';
export type AuctionPlayerType = 'REGULAR' | 'ICON' | 'UNSOLD';
export type AuctionPlayerStatus = 'PENDING' | 'QUEUED' | 'LIVE' | 'SOLD' | 'UNSOLD' | 'SKIPPED';
export type AuctionRoundType = 'ICON' | 'MAIN' | 'UNSOLD';
export type AuctionRoundStatus = 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'SKIPPED';

export interface AuctionCategoryConfig {
  key: string;
  label: string;
  order: number;
  basePrice: number;
}

export interface AuctionSession {
  id: number;
  season_id: number;
  auction_name: string;
  auction_date: string | null;
  stage: AuctionStage;
  status: AuctionSessionStatus;
  initial_purse: number;
  max_squad_size: number;
  min_squad_size: number;
  icon_player_count: number;
  icon_locked: boolean;
  bid_increment: number;
  timer_seconds: number;
  allow_unsold_round: boolean;
  auto_sell: boolean;
  categories: AuctionCategoryConfig[];
  base_prices: Record<string, number>;
  current_round_id: number | null;
  current_player_id: number | null;
  started_at: string | null;
  paused_at: string | null;
  completed_at: string | null;
}

export interface AuctionRound {
  id: number;
  auction_session_id: number;
  round_name: string;
  round_type: AuctionRoundType;
  category_key: string;
  round_order: number;
  status: AuctionRoundStatus;
}

export interface AuctionPlayerView {
  id: number;
  auction_session_id: number;
  player_id: number;
  registration_no: string;
  player_name: string;
  mobile: string;
  player_role: PlayerRole;
  jersey_name: string;
  jersey_number: string;
  bpl_experience: string;
  availability: string;
  photo_data: string | null;
  player_type: AuctionPlayerType;
  category: string;
  round_id: number | null;
  queue_position: number;
  base_price: number;
  current_bid: number | null;
  highest_bidder_team_id: number | null;
  highest_bidder_team_name: string | null;
  highest_bidder_team_code: string | null;
  auction_status: AuctionPlayerStatus;
  sold_team_id: number | null;
  sold_team_name: string | null;
  sold_team_code: string | null;
  sold_price: number | null;
  started_at: string | null;
  sold_at: string | null;
}

export interface AuctionBidView {
  id: number;
  auction_session_id: number;
  auction_player_id: number;
  player_name: string;
  registration_no: string;
  round_name: string;
  team_id: number;
  team_name: string;
  team_code: string;
  bid_amount: number;
  bidder_user_id: number | null;
  bidder_label: string | null;
  bid_time: string;
  is_winning_bid: boolean;
}

export interface TeamPurseView {
  id: number;
  auction_session_id: number;
  team_id: number;
  team_code: string;
  team_name_marathi: string;
  team_name_english: string;
  accent_color: string;
  initial_purse: number;
  spent_amount: number;
  remaining_purse: number;
  players_bought: number;
  players_remaining: number;
  max_possible_bid: number;
  can_bid: boolean;
  block_reason: string | null;
  highest_purchase: number;
  average_purchase: number;
}

export interface LiveAuctionSnapshot {
  session: AuctionSession | null;
  rounds: AuctionRound[];
  currentRound: AuctionRound | null;
  currentPlayer: AuctionPlayerView | null;
  upNext: AuctionPlayerView[];
  teamPurses: TeamPurseView[];
  recentBids: AuctionBidView[];
  timerRemaining: number;
  timerRunning: boolean;
  progress: {
    iconTotal: number;
    iconSold: number;
    iconUnsold: number;
    iconRemaining: number;
    mainTotal: number;
    mainSold: number;
    mainUnsold: number;
    mainRemaining: number;
    overallTotal: number;
    overallSold: number;
    overallUnsold: number;
    totalSpent: number;
    totalRemainingPurse: number;
  };
}

export interface IconCandidatePlayer {
  id: number;
  registration_no: string;
  player_name: string;
  mobile: string;
  player_role: PlayerRole;
  jersey_name: string;
  jersey_number: string;
  bpl_experience: string;
  availability: string;
  photo_data: string | null;
  status: RegistrationStatus;
  auction_player_id: number | null;
  player_type: AuctionPlayerType | null;
  auction_status: AuctionPlayerStatus | null;
  base_price: number | null;
  queue_position: number | null;
}

export interface TeamSquadItem extends TeamPurseView {
  squad: AuctionPlayerView[];
}

export interface AuctionReportsSummary {
  session: AuctionSession | null;
  progress: LiveAuctionSnapshot['progress'];
  highestSoldPlayer: AuctionPlayerView | null;
  avgSoldPrice: number;
  topSales: AuctionPlayerView[];
  unsoldCount: number;
  teamSummary: TeamSquadItem[];
}

export interface TeamOwnerAccount {
  id: number;
  name: string;
  email: string;
  team_id: number;
  team_name_marathi: string;
  team_name_english: string;
  status: 'active' | 'inactive';
  created_at: string;
}
