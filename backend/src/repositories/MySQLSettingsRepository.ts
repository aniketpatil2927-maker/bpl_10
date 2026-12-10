import type { RowDataPacket } from 'mysql2/promise';
import { getPool } from '../config/database';
import { BplSettings } from '../models/types';
import { sanitizeText } from '../utils/sanitize';
import { SettingsRepository } from './interfaces';
import { DEFAULT_BPL_SETTINGS } from './mockStore';

export class MySQLSettingsRepository implements SettingsRepository {
  async get(): Promise<BplSettings> {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT setting_key, setting_value FROM app_settings`
    );

    const map = new Map<string, string>();
    for (const row of rows) {
      map.set(String(row.setting_key), String(row.setting_value));
    }

    const parseJson = <T>(key: string, fallback: T): T => {
      const raw = map.get(key);
      if (!raw) return fallback;
      try {
        return JSON.parse(raw) as T;
      } catch {
        return fallback;
      }
    };

    return {
      season_title: map.get('season_title') || DEFAULT_BPL_SETTINGS.season_title,
      form_subtitle: map.get('form_subtitle') || DEFAULT_BPL_SETTINGS.form_subtitle,
      event_info: map.get('event_info') || DEFAULT_BPL_SETTINGS.event_info,
      prevent_duplicate_mobile:
        map.has('prevent_duplicate_mobile')
          ? map.get('prevent_duplicate_mobile') === 'true'
          : DEFAULT_BPL_SETTINGS.prevent_duplicate_mobile,
      declaration_text: map.get('declaration_text') || DEFAULT_BPL_SETTINGS.declaration_text,
      rules_items: parseJson<string[]>('rules_items', DEFAULT_BPL_SETTINGS.rules_items),
      prize_items: parseJson('prize_items', DEFAULT_BPL_SETTINGS.prize_items),
    };
  }

  async update(input: BplSettings): Promise<BplSettings> {
    const sanitized: BplSettings = {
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

    const entries: Array<[string, string]> = [
      ['season_title', sanitized.season_title],
      ['form_subtitle', sanitized.form_subtitle],
      ['event_info', sanitized.event_info],
      ['prevent_duplicate_mobile', String(sanitized.prevent_duplicate_mobile)],
      ['declaration_text', sanitized.declaration_text],
      ['rules_items', JSON.stringify(sanitized.rules_items)],
      ['prize_items', JSON.stringify(sanitized.prize_items)],
    ];

    for (const [key, value] of entries) {
      await getPool().query(
        `INSERT INTO app_settings (setting_key, setting_value)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, value]
      );
    }

    return this.get();
  }
}
