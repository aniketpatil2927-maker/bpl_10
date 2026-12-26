import axios from 'axios';
import { API_URL } from '../config/api';
import {
  AdminRegistration,
  AdminUser,
  BplAdminSettings,
  BplPublicSettings,
  DashboardData,
  PaginatedRegistrations,
  PlayerAvailability,
  PlayerRole,
  PublicRegistration,
  Team,
} from '../types';

export const API_BASE_URL = API_URL;

const TOKEN_STORAGE_KEY = 'bpl_admin_token';
const ADMIN_USER_KEY = 'bpl_admin_user';
const TEAM_TOKEN_STORAGE_KEY = 'bpl_team_token';
const TEAM_USER_KEY = 'bpl_team_user';

export function getStoredAdminToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredAdminSession(token: string, admin: AdminUser, rememberMe: boolean): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
  sessionStorage.removeItem(ADMIN_USER_KEY);

  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(TOKEN_STORAGE_KEY, token);
  storage.setItem(ADMIN_USER_KEY, JSON.stringify(admin));
}

export function getStoredAdminUser(): AdminUser | null {
  const raw = localStorage.getItem(ADMIN_USER_KEY) || sessionStorage.getItem(ADMIN_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AdminUser;
  } catch {
    return null;
  }
}

export function clearAdminSession(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
  sessionStorage.removeItem(ADMIN_USER_KEY);
}

export function getStoredTeamToken(): string | null {
  return localStorage.getItem(TEAM_TOKEN_STORAGE_KEY) || sessionStorage.getItem(TEAM_TOKEN_STORAGE_KEY);
}

export function setStoredTeamSession(token: string, user: AdminUser, rememberMe: boolean): void {
  localStorage.removeItem(TEAM_TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TEAM_TOKEN_STORAGE_KEY);
  localStorage.removeItem(TEAM_USER_KEY);
  sessionStorage.removeItem(TEAM_USER_KEY);

  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(TEAM_TOKEN_STORAGE_KEY, token);
  storage.setItem(TEAM_USER_KEY, JSON.stringify(user));
}

export function getStoredTeamUser(): AdminUser | null {
  const raw = localStorage.getItem(TEAM_USER_KEY) || sessionStorage.getItem(TEAM_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AdminUser;
  } catch {
    return null;
  }
}

export function clearTeamSession(): void {
  localStorage.removeItem(TEAM_TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TEAM_TOKEN_STORAGE_KEY);
  localStorage.removeItem(TEAM_USER_KEY);
  sessionStorage.removeItem(TEAM_USER_KEY);
}

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  const isTeamContext =
    window.location.pathname.startsWith('/team') || config.url === '/auction/team-bid';
  const token = isTeamContext
    ? getStoredTeamToken() || getStoredAdminToken()
    : getStoredAdminToken();

  if (token && (config.url?.startsWith('/admin') || config.url?.startsWith('/auction'))) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (
        window.location.pathname.startsWith('/team') &&
        window.location.pathname !== '/team/login'
      ) {
        clearTeamSession();
        window.location.href = '/team/login';
      } else if (
        window.location.pathname.startsWith('/admin') &&
        window.location.pathname !== '/admin/login'
      ) {
        clearAdminSession();
        window.location.href = '/admin/login';
      }
    }
    return Promise.reject(error);
  }
);

// Public APIs
export async function getTeams(): Promise<Team[]> {
  const res = await apiClient.get<{ success: boolean; data: Team[] }>('/teams');
  return res.data.data;
}
export const fetchPublicTeams = getTeams;

export async function fetchPublicSettings(): Promise<BplPublicSettings> {
  const res = await apiClient.get<{ success: boolean; data: BplPublicSettings }>(
    '/public/settings'
  );
  return res.data.data;
}

export async function submitRegistration(payload: {
  player_name: string;
  mobile: string;
  alternate_mobile?: string;
  player_role: PlayerRole;
  jersey_name: string;
  jersey_number: string;
  jersey_size: string;
  jersey_size_other?: string;
  track_pant_size: string;
  bpl_experience: string;
  availability: PlayerAvailability;
  photo_data?: string | null;
  declaration_accepted: boolean;
}) {
  const res = await apiClient.post<{
    success: boolean;
    message: string;
    data: {
      registration: PublicRegistration;
      documentReady: boolean;
      documentError: string | null;
    };
  }>('/registrations', payload);
  return res.data.data;
}

export async function getRegistrationStatus(registrationNo: string): Promise<PublicRegistration> {
  const res = await apiClient.get<{ success: boolean; data: PublicRegistration }>(
    `/registrations/${encodeURIComponent(registrationNo)}/status`
  );
  return res.data.data;
}

export function getPublicDocumentUrl(
  registrationNo: string,
  type: 'pdf' | 'png' | 'html',
  download = false
): string {
  return `${API_URL}/registrations/${encodeURIComponent(
    registrationNo
  )}/document?type=${type}&download=${download ? 'true' : 'false'}`;
}

export function downloadDocument(
  identifier: string | number,
  type: 'pdf' | 'png' | 'html' = 'pdf',
  isAdmin = false
): void {
  const url = isAdmin
    ? getAdminDocumentUrl(Number(identifier), type, true)
    : getPublicDocumentUrl(String(identifier), type, true);
  window.open(url, '_blank', 'noopener,noreferrer');
}

// Admin APIs
export async function adminLogin(payload: {
  email: string;
  password: string;
  rememberMe: boolean;
}) {
  const res = await apiClient.post<{
    success: boolean;
    data: { token: string; admin: AdminUser };
  }>('/admin/login', payload);
  return res.data.data;
}
export const loginAdminApi = adminLogin;

export async function getDashboard(): Promise<DashboardData> {
  const res = await apiClient.get<{ success: boolean; data: DashboardData }>(
    '/admin/dashboard'
  );
  return res.data.data;
}
export const fetchDashboardData = getDashboard;

export async function getRegistrations(params: {
  page?: number;
  limit?: number;
  search?: string;
  playerRole?: string;
  availability?: string;
  teamId?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
}): Promise<PaginatedRegistrations> {
  const res = await apiClient.get<{ success: boolean; data: PaginatedRegistrations }>(
    '/admin/registrations',
    { params }
  );
  return res.data.data;
}
export const fetchAdminRegistrations = getRegistrations;

export async function getRegistration(id: number): Promise<AdminRegistration> {
  const res = await apiClient.get<{ success: boolean; data: AdminRegistration }>(
    `/admin/registrations/${id}`
  );
  return res.data.data;
}
export const fetchAdminRegistrationById = getRegistration;

export async function updateAdminRegistration(
  id: number,
  payload: {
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
    status: 'pending' | 'approved' | 'rejected';
    assigned_team_id: number | null;
    fee_paid: boolean;
    deposit_paid: boolean;
    kit_issued: boolean;
    office_notes: string | null;
  }
): Promise<AdminRegistration> {
  const res = await apiClient.put<{ success: boolean; data: AdminRegistration }>(
    `/admin/registrations/${id}`,
    payload
  );
  return res.data.data;
}

export async function deleteAdminRegistration(id: number): Promise<void> {
  await apiClient.delete(`/admin/registrations/${id}`);
}

export async function fetchAdminTeams(): Promise<Team[]> {
  const res = await apiClient.get<{ success: boolean; data: Team[] }>('/admin/teams');
  return res.data.data;
}

export async function fetchAdminSettings(): Promise<BplAdminSettings> {
  const res = await apiClient.get<{ success: boolean; data: BplAdminSettings }>(
    '/admin/settings'
  );
  return res.data.data;
}

export async function updateAdminSettings(
  payload: BplAdminSettings
): Promise<BplAdminSettings> {
  const res = await apiClient.put<{ success: boolean; data: BplAdminSettings }>(
    '/admin/settings',
    payload
  );
  return res.data.data;
}

export async function changeAdminPasswordApi(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await apiClient.post('/admin/change-password', payload);
}

export function getAdminDocumentUrl(
  id: number,
  type: 'pdf' | 'png' | 'html',
  download = false,
  regenerate = false
): string {
  const token = getStoredAdminToken() || '';
  return `${API_URL}/admin/registrations/${id}/document?type=${type}&download=${
    download ? 'true' : 'false'
  }&regenerate=${regenerate ? 'true' : 'false'}&token=${encodeURIComponent(token)}`;
}

export async function downloadAdminExport(
  kind: 'excel' | 'pdf',
  filters?: Record<string, string | undefined>
): Promise<void> {
  const res = await apiClient.get(`/admin/export/${kind}`, {
    params: filters,
    responseType: 'blob',
  });
  const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute(
    'download',
    kind === 'excel'
      ? 'BPL_Season_10_Player_Registrations_2027.xlsx'
      : 'BPL_Season_10_Players_Report_2027.pdf'
  );
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}
