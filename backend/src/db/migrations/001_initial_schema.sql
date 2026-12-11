-- Migration 001: Initial BPL Season 10 Player Registration Schema (Railway & Local MySQL compatible)

CREATE TABLE IF NOT EXISTS teams (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(40) NOT NULL,
  name_marathi VARCHAR(120) NOT NULL,
  name_english VARCHAR(120) NOT NULL,
  logo VARCHAR(255) NOT NULL,
  accent_color VARCHAR(20) NOT NULL DEFAULT '#0F274A',
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_teams_code (code),
  INDEX idx_teams_status_order (status, display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('super_admin', 'admin') NOT NULL DEFAULT 'admin',
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_users_email (email),
  INDEX idx_admin_users_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS registration_sequences (
  seq_year INT NOT NULL,
  last_seq INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (seq_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS registrations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  registration_no VARCHAR(32) NOT NULL,
  player_name VARCHAR(160) NOT NULL,
  mobile VARCHAR(20) NOT NULL,
  whatsapp_number VARCHAR(20) NULL DEFAULT NULL,
  alternate_mobile VARCHAR(20) NULL DEFAULT NULL,
  player_role ENUM('batsman', 'bowler', 'all_rounder', 'wk') NOT NULL DEFAULT 'batsman',
  jersey_name VARCHAR(60) NOT NULL,
  jersey_number VARCHAR(10) NOT NULL,
  jersey_size VARCHAR(20) NOT NULL,
  jersey_size_other VARCHAR(30) NULL DEFAULT NULL,
  track_pant_size VARCHAR(20) NOT NULL,
  bpl_experience VARCHAR(160) NOT NULL DEFAULT 'नाही',
  availability ENUM('feb_28', 'mar_1', 'both') NOT NULL DEFAULT 'both',
  photo_data MEDIUMTEXT NULL,
  declaration_accepted TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  assigned_team_id INT UNSIGNED NULL DEFAULT NULL,
  assigned_team_name VARCHAR(120) NULL DEFAULT NULL,
  fee_paid TINYINT(1) NOT NULL DEFAULT 0,
  deposit_paid TINYINT(1) NOT NULL DEFAULT 0,
  kit_issued TINYINT(1) NOT NULL DEFAULT 0,
  office_notes VARCHAR(500) NULL DEFAULT NULL,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  pdf_path VARCHAR(500) NULL DEFAULT NULL,
  image_path VARCHAR(500) NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_registrations_no (registration_no),
  INDEX idx_registrations_mobile (mobile),
  INDEX idx_registrations_role (player_role),
  INDEX idx_registrations_availability (availability),
  INDEX idx_registrations_assigned_team (assigned_team_id),
  INDEX idx_registrations_status (status),
  INDEX idx_registrations_submitted_at (submitted_at),
  INDEX idx_registrations_created_at (created_at),
  CONSTRAINT fk_registrations_assigned_team
    FOREIGN KEY (assigned_team_id) REFERENCES teams(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(80) NOT NULL,
  setting_value LONGTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
