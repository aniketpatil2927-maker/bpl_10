import type { RowDataPacket } from 'mysql2/promise';
import { getPool } from '../config/database';
import { BplSettings } from '../models/types';
import { DEFAULT_SETTINGS } from '../services/settingsService';
import { sanitizeText } from '../utils/sanitize';
import { SettingsRepository } from './interfaces';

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
      season_title: map.get('season_title') || DEFAULT_SETTINGS.season_title,
      form_subtitle: map.get('form_subtitle') || DEFAULT_SETTINGS.form_subtitle,
      event_info: map.get('event_info') || DEFAULT_SETTINGS.event_info,
      registration_window:
        map.get('registration_window') || DEFAULT_SETTINGS.registration_window,
      registration_deadline:
        map.get('registration_deadline') || DEFAULT_SETTINGS.registration_deadline,
      fee_summary: map.get('fee_summary') || DEFAULT_SETTINGS.fee_summary,
      kit_banner: map.get('kit_banner') || DEFAULT_SETTINGS.kit_banner,
      prevent_duplicate_mobile:
        map.has('prevent_duplicate_mobile')
          ? map.get('prevent_duplicate_mobile') === 'true'
          : DEFAULT_SETTINGS.prevent_duplicate_mobile,
      declaration_text: map.get('declaration_text') || DEFAULT_SETTINGS.declaration_text,
      rules_items: parseJson<string[]>('rules_items', DEFAULT_SETTINGS.rules_items),
      instructions_items: parseJson<string[]>(
        'instructions_items',
        DEFAULT_SETTINGS.instructions_items
      ),
    };
  }

  async update(input: BplSettings): Promise<BplSettings> {
    const sanitized: BplSettings = {
      season_title: sanitizeText(input.season_title),
      form_subtitle: sanitizeText(input.form_subtitle),
      event_info: sanitizeText(input.event_info),
      registration_window: sanitizeText(input.registration_window),
      registration_deadline: sanitizeText(input.registration_deadline),
      fee_summary: sanitizeText(input.fee_summary),
      kit_banner: sanitizeText(input.kit_banner),
      prevent_duplicate_mobile: Boolean(input.prevent_duplicate_mobile),
      declaration_text: sanitizeText(input.declaration_text),
      rules_items: input.rules_items.map((r) => sanitizeText(r)).filter(Boolean),
      instructions_items: input.instructions_items.map((i) => sanitizeText(i)).filter(Boolean),
    };

    const entries: Array<[string, string]> = [
      ['season_title', sanitized.season_title],
      ['form_subtitle', sanitized.form_subtitle],
      ['event_info', sanitized.event_info],
      ['registration_window', sanitized.registration_window],
      ['registration_deadline', sanitized.registration_deadline],
      ['fee_summary', sanitized.fee_summary],
      ['kit_banner', sanitized.kit_banner],
      ['prevent_duplicate_mobile', String(sanitized.prevent_duplicate_mobile)],
      ['declaration_text', sanitized.declaration_text],
      ['rules_items', JSON.stringify(sanitized.rules_items)],
      ['instructions_items', JSON.stringify(sanitized.instructions_items)],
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
