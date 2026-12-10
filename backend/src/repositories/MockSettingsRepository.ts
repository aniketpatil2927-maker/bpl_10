import { BplSettings } from '../models/types';
import { sanitizeText } from '../utils/sanitize';
import { SettingsRepository } from './interfaces';
import { mockState } from './mockStore';

export class MockSettingsRepository implements SettingsRepository {
  async get(): Promise<BplSettings> {
    return {
      ...mockState.settings,
      rules_items: [...mockState.settings.rules_items],
      prize_items: mockState.settings.prize_items.map((p) => ({ ...p })),
    };
  }

  async update(input: BplSettings): Promise<BplSettings> {
    mockState.settings = {
      season_title: sanitizeText(input.season_title),
      form_subtitle: sanitizeText(input.form_subtitle),
      event_info: sanitizeText(input.event_info),
      prevent_duplicate_mobile: Boolean(input.prevent_duplicate_mobile),
      declaration_text: sanitizeText(input.declaration_text),
      rules_items: input.rules_items.map((r) => sanitizeText(r)).filter(Boolean),
      prize_items: input.prize_items.map((p) => ({
        rank: sanitizeText(p.rank),
        prize: sanitizeText(p.prize),
        description: sanitizeText(p.description),
      })),
    };
    return this.get();
  }
}
