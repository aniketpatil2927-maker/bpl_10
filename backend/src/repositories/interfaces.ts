import {
  AdminUser,
  BplSettings,
  PlayerAvailability,
  PlayerRole,
  Registration,
  RegistrationStatus,
  Team,
} from '../models/types';

export interface RegistrationFilterParams {
  page: number;
  limit: number;
  search?: string;
  playerRole?: string;
  availability?: string;
  teamId?: number;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface CreateRegistrationRepoInput {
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
  photo_data: string | null;
  declaration_accepted: boolean;
}

export interface UpdateRegistrationRepoInput {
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
  status: RegistrationStatus;
  assigned_team_id: number | null;
  assigned_team_name: string | null;
  fee_paid: boolean;
  deposit_paid: boolean;
  kit_issued: boolean;
  office_notes: string | null;
}

export interface DashboardSummaryResult {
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
