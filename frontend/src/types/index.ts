export type PlayerRole = 'batsman' | 'bowler' | 'all_rounder' | 'wk';
export type PlayerAvailability = 'feb_28' | 'mar_1' | 'both';
export type RegistrationStatus = 'pending' | 'approved' | 'rejected';

export interface Team {
  id: number;
  code: string;
  name_marathi: string;
  name_english: string;
  logo: string;
  accent_color: string;
  status: 'active' | 'inactive';
  display_order: number;
  registration_count?: number;
  approved_count?: number;
}

export interface BplPublicSettings {
  season_title: string;
  form_subtitle: string;
  event_info: string;
  registration_window: string;
  registration_deadline: string;
  registration_closed?: boolean;
  fee_summary: string;
  kit_banner: string;
  declaration_text: string;
  rules_items: string[];
  instructions_items: string[];
}

export interface BplAdminSettings extends BplPublicSettings {
  prevent_duplicate_mobile: boolean;
}

export interface PublicRegistration {
  registration_no: string;
  player_name: string;
  mobile: string;
  alternate_mobile: string | null;
  player_role: PlayerRole;
  jersey_name: string;
  jersey_number: string;
  jersey_size: string;
  jersey_size_other: string | null;
  track_pant_size: string;
  bpl_experience: string;
  availability: PlayerAvailability;
  has_photo: boolean;
  status: RegistrationStatus;
  submitted_at: string;
  has_pdf: boolean;
  has_image: boolean;
}

export interface AdminRegistration extends PublicRegistration {
  id: number;
  whatsapp_number: string | null;
  photo_data: string | null;
  declaration_accepted: boolean;
  assigned_team_id: number | null;
  assigned_team_name: string | null;
  fee_paid: boolean;
  deposit_paid: boolean;
  kit_issued: boolean;
  office_notes: string | null;
  pdf_path: string | null;
  image_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardData {
  stats: {
    total: number;
    today: number;
    batsman: number;
    bowler: number;
    allRounder: number;
    wicketKeeper: number;
    pending: number;
    approved: number;
    rejected: number;
    feePaidCount: number;
    depositPaidCount: number;
    kitIssuedCount: number;
  };
  roleStats: Array<{
    role: PlayerRole;
    labelMarathi: string;
    labelEnglish: string;
    count: number;
    color: string;
  }>;
  availabilityStats: Array<{
    availability: PlayerAvailability;
    labelMarathi: string;
    count: number;
  }>;
  jerseySizeStats: Array<{
    size: string;
    count: number;
  }>;
  teamStats: Array<{
    id: number;
    code: string;
    name_marathi: string;
    name_english: string;
    accent_color: string;
    status: string;
    count: number;
    approvedCount: number;
  }>;
  dailyCounts: Array<{
    date: string;
    count: number;
  }>;
  recentRegistrations: AdminRegistration[];
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: 'super_admin' | 'admin' | 'team_owner';
  teamId?: number | null;
}

export interface PaginatedRegistrations {
  items: AdminRegistration[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
