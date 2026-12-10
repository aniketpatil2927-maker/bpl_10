import { Team } from '../models/types';
import { TeamRepository } from './interfaces';
import { mockTeamsData } from './mockStore';

export class MockTeamRepository implements TeamRepository {
  async findActive(): Promise<Team[]> {
    return mockTeamsData
      .filter((t) => t.status === 'active')
      .sort((a, b) => a.display_order - b.display_order);
  }

  async findAll(): Promise<Team[]> {
    return [...mockTeamsData].sort((a, b) => a.display_order - b.display_order);
  }

  async findById(id: number): Promise<Team | null> {
    return mockTeamsData.find((t) => t.id === id) || null;
  }
}
