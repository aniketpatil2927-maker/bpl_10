-- Migration 002: BPL Season 10 Professional Cricket Player Auction System

CREATE TABLE IF NOT EXISTS auction_sessions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  season_id INT NOT NULL DEFAULT 10,
  auction_name VARCHAR(180) NOT NULL DEFAULT 'BPL Season 10 Player Auction',
  auction_date DATE NULL DEFAULT NULL,
  stage ENUM('SETUP', 'ICON_SELECTION', 'ICON_AUCTION', 'MAIN_AUCTION', 'UNSOLD_ROUND', 'COMPLETED') NOT NULL DEFAULT 'SETUP',
  status ENUM('DRAFT', 'READY', 'LIVE', 'PAUSED', 'COMPLETED') NOT NULL DEFAULT 'DRAFT',
  initial_purse DECIMAL(12, 2) NOT NULL DEFAULT 200000.00,
  max_squad_size INT NOT NULL DEFAULT 15,
  min_squad_size INT NOT NULL DEFAULT 11,
  icon_player_count INT NOT NULL DEFAULT 10,
  icon_locked TINYINT(1) NOT NULL DEFAULT 0,
  bid_increment DECIMAL(12, 2) NOT NULL DEFAULT 1000.00,
  timer_seconds INT NOT NULL DEFAULT 15,
  allow_unsold_round TINYINT(1) NOT NULL DEFAULT 1,
  auto_sell TINYINT(1) NOT NULL DEFAULT 0,
  categories_json TEXT NOT NULL,
  base_prices_json TEXT NOT NULL,
  current_round_id BIGINT UNSIGNED NULL DEFAULT NULL,
  current_player_id BIGINT UNSIGNED NULL DEFAULT NULL,
  started_at DATETIME NULL DEFAULT NULL,
  paused_at DATETIME NULL DEFAULT NULL,
  completed_at DATETIME NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_auction_sessions_season (season_id),
  INDEX idx_auction_sessions_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auction_rounds (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  auction_session_id BIGINT UNSIGNED NOT NULL,
  round_name VARCHAR(120) NOT NULL,
  round_type ENUM('ICON', 'MAIN', 'UNSOLD') NOT NULL,
  category_key VARCHAR(60) NOT NULL,
  round_order INT NOT NULL DEFAULT 1,
  status ENUM('PENDING', 'ACTIVE', 'COMPLETED', 'SKIPPED') NOT NULL DEFAULT 'PENDING',
  started_at DATETIME NULL DEFAULT NULL,
  completed_at DATETIME NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_auction_rounds_session_order (auction_session_id, round_order),
  CONSTRAINT fk_auction_rounds_session
    FOREIGN KEY (auction_session_id) REFERENCES auction_sessions(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auction_players (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  auction_session_id BIGINT UNSIGNED NOT NULL,
  player_id BIGINT UNSIGNED NOT NULL,
  player_type ENUM('REGULAR', 'ICON', 'UNSOLD') NOT NULL DEFAULT 'REGULAR',
  category VARCHAR(60) NOT NULL DEFAULT 'all_rounder',
  round_id BIGINT UNSIGNED NULL DEFAULT NULL,
  queue_position INT NOT NULL DEFAULT 0,
  base_price DECIMAL(12, 2) NOT NULL DEFAULT 2000.00,
  current_bid DECIMAL(12, 2) NULL DEFAULT NULL,
  highest_bidder_team_id INT UNSIGNED NULL DEFAULT NULL,
  auction_status ENUM('PENDING', 'QUEUED', 'LIVE', 'SOLD', 'UNSOLD', 'SKIPPED') NOT NULL DEFAULT 'PENDING',
  sold_team_id INT UNSIGNED NULL DEFAULT NULL,
  sold_price DECIMAL(12, 2) NULL DEFAULT NULL,
  started_at DATETIME NULL DEFAULT NULL,
  sold_at DATETIME NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_session_player (auction_session_id, player_id),
  INDEX idx_auction_players_session_status (auction_session_id, auction_status),
  INDEX idx_auction_players_type_pos (auction_session_id, player_type, queue_position),
  INDEX idx_auction_players_round (round_id),
  CONSTRAINT fk_auction_players_session
    FOREIGN KEY (auction_session_id) REFERENCES auction_sessions(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_auction_players_reg
    FOREIGN KEY (player_id) REFERENCES registrations(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_auction_players_round
    FOREIGN KEY (round_id) REFERENCES auction_rounds(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_auction_players_high_team
    FOREIGN KEY (highest_bidder_team_id) REFERENCES teams(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_auction_players_sold_team
    FOREIGN KEY (sold_team_id) REFERENCES teams(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auction_bids (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  auction_session_id BIGINT UNSIGNED NOT NULL,
  auction_player_id BIGINT UNSIGNED NOT NULL,
  team_id INT UNSIGNED NOT NULL,
  bid_amount DECIMAL(12, 2) NOT NULL,
  bidder_user_id INT UNSIGNED NULL DEFAULT NULL,
  bidder_label VARCHAR(120) NULL DEFAULT NULL,
  bid_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_winning_bid TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  INDEX idx_auction_bids_player_amount (auction_player_id, bid_amount),
  INDEX idx_auction_bids_session_time (auction_session_id, bid_time),
  CONSTRAINT fk_auction_bids_session
    FOREIGN KEY (auction_session_id) REFERENCES auction_sessions(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_auction_bids_player
    FOREIGN KEY (auction_player_id) REFERENCES auction_players(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_auction_bids_team
    FOREIGN KEY (team_id) REFERENCES teams(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_auction_bids_user
    FOREIGN KEY (bidder_user_id) REFERENCES admin_users(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auction_results (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  auction_session_id BIGINT UNSIGNED NOT NULL,
  player_id BIGINT UNSIGNED NOT NULL,
  auction_player_id BIGINT UNSIGNED NOT NULL,
  player_type ENUM('REGULAR', 'ICON', 'UNSOLD') NOT NULL,
  status ENUM('SOLD', 'UNSOLD') NOT NULL,
  team_id INT UNSIGNED NULL DEFAULT NULL,
  base_price DECIMAL(12, 2) NOT NULL,
  sold_price DECIMAL(12, 2) NULL DEFAULT NULL,
  final_bid_id BIGINT UNSIGNED NULL DEFAULT NULL,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_auction_results_session_status (auction_session_id, status),
  INDEX idx_auction_results_team (team_id),
  CONSTRAINT fk_auction_results_session
    FOREIGN KEY (auction_session_id) REFERENCES auction_sessions(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_auction_results_reg
    FOREIGN KEY (player_id) REFERENCES registrations(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_auction_results_ap
    FOREIGN KEY (auction_player_id) REFERENCES auction_players(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_auction_results_team
    FOREIGN KEY (team_id) REFERENCES teams(id)
    ON DELETE SET NULL,
  CONSTRAINT fk_auction_results_bid
    FOREIGN KEY (final_bid_id) REFERENCES auction_bids(id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS team_purses (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  auction_session_id BIGINT UNSIGNED NOT NULL,
  season_id INT NOT NULL DEFAULT 10,
  team_id INT UNSIGNED NOT NULL,
  initial_purse DECIMAL(12, 2) NOT NULL,
  spent_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  remaining_purse DECIMAL(12, 2) NOT NULL,
  players_bought INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_session_team_purse (auction_session_id, team_id),
  CONSTRAINT fk_team_purses_session
    FOREIGN KEY (auction_session_id) REFERENCES auction_sessions(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_team_purses_team
    FOREIGN KEY (team_id) REFERENCES teams(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auction_audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  auction_session_id BIGINT UNSIGNED NOT NULL,
  action VARCHAR(80) NOT NULL,
  player_id BIGINT UNSIGNED NULL DEFAULT NULL,
  team_id INT UNSIGNED NULL DEFAULT NULL,
  bid_amount DECIMAL(12, 2) NULL DEFAULT NULL,
  performed_by VARCHAR(150) NULL DEFAULT NULL,
  metadata TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_auction_audit_session_time (auction_session_id, created_at),
  CONSTRAINT fk_auction_audit_session
    FOREIGN KEY (auction_session_id) REFERENCES auction_sessions(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
