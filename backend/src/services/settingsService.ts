import { getPool, isDatabaseActive } from '../config/database';
import { BplSettings } from '../models/types';
import { getSettingsRepository } from '../repositories';
import { DEFAULT_BPL_SETTINGS } from '../repositories/mockStore';

export const DEFAULT_SETTINGS = DEFAULT_BPL_SETTINGS;

export async function getSettings(): Promise<BplSettings> {
  return getSettingsRepository().get();
}

export async function updateSettings(input: BplSettings): Promise<BplSettings> {
  return getSettingsRepository().update(input);
}

export async function seedDefaultSettings(): Promise<void> {
  if (!isDatabaseActive()) {
    // Also supports direct seed script execution where pool is initialized explicitly
  }
  const entries: Array<[string, string]> = [
    ['season_title', DEFAULT_SETTINGS.season_title],
    ['form_subtitle', DEFAULT_SETTINGS.form_subtitle],
    ['event_info', DEFAULT_SETTINGS.event_info],
    ['prevent_duplicate_mobile', String(DEFAULT_SETTINGS.prevent_duplicate_mobile)],
    ['declaration_text', DEFAULT_SETTINGS.declaration_text],
    ['rules_items', JSON.stringify(DEFAULT_SETTINGS.rules_items)],
    ['prize_items', JSON.stringify(DEFAULT_SETTINGS.prize_items)],
  ];

  for (const [key, value] of entries) {
    await getPool().query(
      `INSERT INTO app_settings (setting_key, setting_value)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_key = setting_key`,
      [key, value]
    );
  }
}
