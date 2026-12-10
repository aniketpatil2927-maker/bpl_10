import { AdminUser, BplSettings, Registration, RegistrationStatus, Team } from '../models/types';

export interface RegistrationFilterParams {
  page: number;
  limit: number;
  search?: string;
  teamId?: number;
  gender?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface CreateRegistrationRepoInput {
  owner_name: string;
  mobile: string;
  gender: 'male' | 'female';
  team_id: number;
  team_name: string;
  co_owner_name: string | null;
  feedback: string | null;
  declaration_accepted: boolean;
  year: number;
}

export interface UpdateRegistrationRepoInput {
  owner_name: string;
  mobile: string;
  gender: 'male' | 'female';
  team_id: number;
  team_name: string;
  co_owner_name: string | null;
  feedback: string | null;
  status: RegistrationStatus;
  final_bid_amount: number | null;
  payment_received: boolean;
  office_notes: string | null;
}

export interface DashboardSummaryResult {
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
  recentRegistrations: Registration[];
}

export interface TeamRepository {
  findActive(): Promise<Team[]>;
  findAll(): Promise<Team[]>;
  findById(id: number): Promise<Team | null>;
}

export interface RegistrationRepository {
  findByMobile(mobile: string): Promise<Registration | null>;
  findByMobileExcludingId(mobile: string, excludeId: number): Promise<Registration | null>;
  create(input: CreateRegistrationRepoInput): Promise<Registration>;
  findByRegistrationNo(registrationNo: string): Promise<Registration | null>;
  findById(id: number): Promise<Registration | null>;
  updateById(id: number, input: UpdateRegistrationRepoInput): Promise<Registration>;
  updateDocumentPaths(id: number, pdfPath: string | null, imagePath: string | null): Promise<void>;
  deleteById(id: number): Promise<void>;
  list(filters: RegistrationFilterParams): Promise<{
    items: Registration[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }>;
  listAllForExport(filters: Partial<RegistrationFilterParams>): Promise<Registration[]>;
  getDashboardSummary(teams: Team[]): Promise<DashboardSummaryResult>;
}

export interface AdminRepository {
  findByEmail(email: string): Promise<AdminUser | null>;
  verifyPassword(admin: AdminUser, plainPassword: string): Promise<boolean>;
  updateLastLogin(id: number): Promise<void>;
  findById(id: number): Promise<AdminUser | null>;
  updatePasswordHash(id: number, newPassword: string): Promise<void>;
}

export interface SettingsRepository {
  get(): Promise<BplSettings>;
  update(input: BplSettings): Promise<BplSettings>;
}
