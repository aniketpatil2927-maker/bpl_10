export type Gender = 'male' | 'female';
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

export interface PrizeItem {
  rank: string;
  prize: string;
  description: string;
}

export interface BplPublicSettings {
  season_title: string;
  form_subtitle: string;
  event_info: string;
  declaration_text: string;
  rules_items: string[];
  prize_items: PrizeItem[];
}

export interface BplAdminSettings extends BplPublicSettings {
  prevent_duplicate_mobile: boolean;
}

export interface PublicRegistration {
  registration_no: string;
  owner_name: string;
  mobile: string;
  gender: Gender;
  team_id: number;
  team_name: string;
  co_owner_name: string | null;
  feedback: string | null;
  status: RegistrationStatus;
  submitted_at: string;
  has_pdf: boolean;
  has_image: boolean;
}

export interface AdminRegistration extends PublicRegistration {
  id: number;
  declaration_accepted: boolean;
  final_bid_amount: number | null;
  payment_received: boolean;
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
    male: number;
    female: number;
    pending: number;
    approved: number;
    rejected: number;
    teamsFilled: number;
    totalTeams: number;
  };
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
  role: 'super_admin' | 'admin';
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
