export type Gender = 'male' | 'female';
export type RegistrationStatus = 'pending' | 'approved' | 'rejected';
export type AdminRole = 'super_admin' | 'admin';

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
  status: 'active' | 'inactive';
  last_login_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface Registration {
  id: number;
  registration_no: string;
  owner_name: string;
  mobile: string;
  whatsapp_number?: string | null;
  gender: Gender;
  team_id: number;
  team_name: string;
  co_owner_name: string | null;
  feedback: string | null;
  declaration_accepted: boolean;
  status: RegistrationStatus;
  final_bid_amount: number | null;
  payment_received: boolean;
  office_notes: string | null;
  submitted_at: Date;
  pdf_path: string | null;
  image_path: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface PrizeItem {
  rank: string;
  prize: string;
  description: string;
}

export interface BplSettings {
  season_title: string;
  form_subtitle: string;
  event_info: string;
  prevent_duplicate_mobile: boolean;
  declaration_text: string;
  rules_items: string[];
  prize_items: PrizeItem[];
}
