export type PlayerRole = 'batsman' | 'bowler' | 'all_rounder' | 'wk';
export type PlayerAvailability = 'feb_28' | 'mar_1' | 'both';
export type RegistrationStatus = 'pending' | 'approved' | 'rejected';
export type AdminRole = 'super_admin' | 'admin' | 'team_owner';

export interface Team {
  id: number;
  code: string;
  name_marathi: string;
  name_english: string;
  logo: string;
  accent_color: string;
  status: 'active' | 'inactive';
  display_order: number;
  created_at: Date;
  updated_at: Date;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: AdminRole;
  team_id?: number | null;
  status: 'active' | 'inactive';
  last_login_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface Registration {
  id: number;
  registration_no: string;
  player_name: string;
  mobile: string;
  whatsapp_number: string | null;
  alternate_mobile: string | null;
  player_role: PlayerRole;
  jersey_name: string;
  jersey_number: string;
  jersey_size: string;
  jersey_size_other: string | null;
  track_pant_size: string;
  bpl_experience: string;
  availability: PlayerAvailability;
  photo_data: string | null;
  declaration_accepted: boolean;
  status: RegistrationStatus;
  assigned_team_id: number | null;
  assigned_team_name: string | null;
  fee_paid: boolean;
  deposit_paid: boolean;
  kit_issued: boolean;
  office_notes: string | null;
  submitted_at: Date;
  pdf_path: string | null;
  image_path: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface BplSettings {
  season_title: string;
  form_subtitle: string;
  event_info: string;
  registration_window: string;
  registration_deadline: string;
  fee_summary: string;
  kit_banner: string;
  prevent_duplicate_mobile: boolean;
  declaration_text: string;
  rules_items: string[];
  instructions_items: string[];
}
