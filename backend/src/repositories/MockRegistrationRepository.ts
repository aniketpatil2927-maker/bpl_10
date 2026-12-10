import { AppError } from '../middleware/errorHandler';
import { Registration, Team } from '../models/types';
import {
  CreateRegistrationRepoInput,
  DashboardSummaryResult,
  RegistrationFilterParams,
  RegistrationRepository,
  UpdateRegistrationRepoInput,
} from './interfaces';
import { mockRegistrationsStore, mockState } from './mockStore';

function toYmd(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function applyFilters(
  list: Registration[],
  filters: Partial<RegistrationFilterParams>
): Registration[] {
  return list.filter((reg) => {
    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      const hay = [
        reg.registration_no,
        reg.owner_name,
        reg.mobile,
        reg.co_owner_name || '',
        reg.team_name,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    if (filters.teamId && reg.team_id !== filters.teamId) {
      return false;
    }

    if (filters.gender && reg.gender !== filters.gender) {
      return false;
    }

    if (filters.status && reg.status !== filters.status) {
      return false;
    }

    const regYmd = toYmd(new Date(reg.submitted_at));
    if (filters.dateFrom && regYmd < filters.dateFrom) {
      return false;
    }
    if (filters.dateTo && regYmd > filters.dateTo) {
      return false;
    }

    return true;
  });
}

export class MockRegistrationRepository implements RegistrationRepository {
  async findByMobile(mobile: string): Promise<Registration | null> {
    return mockRegistrationsStore.find((r) => r.mobile === mobile) || null;
  }

  async findByMobileExcludingId(
    mobile: string,
    excludeId: number
  ): Promise<Registration | null> {
    return (
      mockRegistrationsStore.find((r) => r.mobile === mobile && r.id !== excludeId) || null
    );
  }

  async create(input: CreateRegistrationRepoInput): Promise<Registration> {
    const seq = (mockState.seqByYear.get(input.year) ?? 0) + 1;
    mockState.seqByYear.set(input.year, seq);
    const registrationNo = `BPL-${input.year}-${String(seq).padStart(3, '0')}`;
    const now = new Date();

    const record: Registration = {
      id: mockState.nextId++,
      registration_no: registrationNo,
      owner_name: input.owner_name,
      mobile: input.mobile,
      gender: input.gender,
      team_id: input.team_id,
      team_name: input.team_name,
      co_owner_name: input.co_owner_name,
      feedback: input.feedback,
      declaration_accepted: input.declaration_accepted,
      status: 'pending',
      final_bid_amount: null,
      payment_received: false,
      office_notes: null,
      submitted_at: now,
      pdf_path: null,
      image_path: null,
      created_at: now,
      updated_at: now,
    };

    mockRegistrationsStore.unshift(record);
    return { ...record };
  }

  async findByRegistrationNo(registrationNo: string): Promise<Registration | null> {
    const clean = registrationNo.trim().toUpperCase();
    const found = mockRegistrationsStore.find(
      (r) => r.registration_no.toUpperCase() === clean
    );
    return found ? { ...found } : null;
  }

  async findById(id: number): Promise<Registration | null> {
    const found = mockRegistrationsStore.find((r) => r.id === id);
    return found ? { ...found } : null;
  }

  async updateById(
    id: number,
    input: UpdateRegistrationRepoInput
  ): Promise<Registration> {
    const idx = mockRegistrationsStore.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new AppError('Registration not found.', 404, 'NOT_FOUND');
    }

    const updated: Registration = {
      ...mockRegistrationsStore[idx],
      ...input,
      updated_at: new Date(),
    };
    mockRegistrationsStore[idx] = updated;
    return { ...updated };
  }

  async updateDocumentPaths(
    id: number,
    pdfPath: string | null,
    imagePath: string | null
  ): Promise<void> {
    const idx = mockRegistrationsStore.findIndex((r) => r.id === id);
    if (idx !== -1) {
      mockRegistrationsStore[idx].pdf_path = pdfPath;
      mockRegistrationsStore[idx].image_path = imagePath;
      mockRegistrationsStore[idx].updated_at = new Date();
    }
  }

  async deleteById(id: number): Promise<void> {
    const idx = mockRegistrationsStore.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new AppError('Registration not found.', 404, 'NOT_FOUND');
    }
    mockRegistrationsStore.splice(idx, 1);
  }

  async list(filters: RegistrationFilterParams) {
    const sorted = [...mockRegistrationsStore].sort(
      (a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime()
    );
    const filtered = applyFilters(sorted, filters);
    const page = Math.max(1, filters.page);
    const limit = Math.min(100, Math.max(1, filters.limit));
    const total = filtered.length;
    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit).map((r) => ({ ...r }));

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async listAllForExport(
    filters: Partial<RegistrationFilterParams>
  ): Promise<Registration[]> {
    const sorted = [...mockRegistrationsStore].sort(
      (a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime()
    );
    return applyFilters(sorted, filters).map((r) => ({ ...r }));
  }

  async getDashboardSummary(teams: Team[]): Promise<DashboardSummaryResult> {
    const todayYmd = toYmd(new Date());
    const all = mockRegistrationsStore;

    const total = all.length;
    const today = all.filter((r) => toYmd(new Date(r.submitted_at)) === todayYmd).length;
    const male = all.filter((r) => r.gender === 'male').length;
    const female = all.filter((r) => r.gender === 'female').length;
    const pending = all.filter((r) => r.status === 'pending').length;
    const approved = all.filter((r) => r.status === 'approved').length;
    const rejected = all.filter((r) => r.status === 'rejected').length;

    const activeRegs = all.filter((r) => r.status !== 'rejected');
    const filledTeamSet = new Set(activeRegs.map((r) => r.team_id));

    const teamStats = teams.map((t) => {
      const teamRegs = activeRegs.filter((r) => r.team_id === t.id);
      return {
        id: t.id,
        code: t.code,
        name_marathi: t.name_marathi,
        name_english: t.name_english,
        accent_color: t.accent_color,
        status: t.status,
        count: teamRegs.length,
        approvedCount: teamRegs.filter((r) => r.status === 'approved').length,
      };
    });

    const dailyMap = new Map<string, number>();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 13);
    const cutoffYmd = toYmd(cutoff);

    for (const r of all) {
      const ymd = toYmd(new Date(r.submitted_at));
      if (ymd >= cutoffYmd) {
        dailyMap.set(ymd, (dailyMap.get(ymd) ?? 0) + 1);
      }
    }

    const dailyCounts = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));

    const recentRegistrations = [...all]
      .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime())
      .slice(0, 6)
      .map((r) => ({ ...r }));

    return {
      stats: {
        total,
        today,
        male,
        female,
        pending,
        approved,
        rejected,
        teamsFilled: filledTeamSet.size,
        totalTeams: teams.filter((t) => t.status === 'active').length,
      },
      teamStats,
      dailyCounts,
      recentRegistrations,
    };
  }
}
