import type { RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/database';
import { env } from '../config/env';
import { BplSettings } from '../models/types';
import { sanitizeText } from '../utils/sanitize';

export const DEFAULT_SETTINGS: BplSettings = {
  season_title: 'बेलेवाडी प्रीमियर लीग (BPL - Season 10)',
  form_subtitle: 'संघ मालकी नोंदणी अर्ज (Team Ownership Registration Form)',
  event_info: 'BPL Season 10 • २०२७ • अधिकृत संघ मालकी नोंदणी व लिलाव प्रक्रिया',
  prevent_duplicate_mobile: env.preventDuplicateMobile,
  declaration_text:
    'मी BPL Season 10 चे वरील सर्व मालकी नियम व अटी वाचल्या असून, संघाची रक्कम वेळेत भरून देण्याची मी हमी देतो.',
  rules_items: [
    'प्रत्येक संघामध्ये एकूण ११+ राखीव खेळाडू लिलावाद्वारे (Auction) निवडले जातील.',
    'संघ मालकाने नोंदणी शुल्क व संघाची अंतिम बोली रक्कम कमिटीने ठरवून दिलेल्या मुदतीत जमा करणे बंधनकारक राहील.',
    'स्पर्धेतील सर्व सामने आयोजक कमिटीच्या नियमावलीनुसार व पंचांच्या अंतिम निर्णयानुसार खेळवले जातील.',
    'संघ मालक किंवा सह-मालकाने स्पर्धेदरम्यान शिस्त व खेळाडूवृत्तीचे काटेकोर पालन करणे आवश्यक आहे.',
    'एकदा नोंदणी व संघ मालकी निश्चित झाल्यानंतर रक्कम परत (Refund) केली जाणार नाही.',
  ],
  prize_items: [
    { rank: 'प्रथम क्रमांक (Winner)', prize: '₹ १,००,०००/- + भव्य चषक', description: 'विजेता संघ' },
    { rank: 'द्वितीय क्रमांक (Runner-Up)', prize: '₹ ५१,०००/- + चषक', description: 'उपविजेता संघ' },
    { rank: 'तृतीय क्रमांक (3rd Place)', prize: '₹ २१,०००/- + चषक', description: 'तृतीय क्रमांक संघ' },
    { rank: 'मालिकावीर / वैयक्तिक बक्षिसे', prize: 'विशेष चषक व पारितोषिके', description: 'सर्वोत्कृष्ट फलंदाज, गोलंदाज व मालिकावीर' },
  ],
};

export async function getSettings(): Promise<BplSettings> {
  const [rows] = await pool.query<RowDataPacket[]>(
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
    prevent_duplicate_mobile:
      map.has('prevent_duplicate_mobile')
        ? map.get('prevent_duplicate_mobile') === 'true'
        : DEFAULT_SETTINGS.prevent_duplicate_mobile,
    declaration_text: map.get('declaration_text') || DEFAULT_SETTINGS.declaration_text,
    rules_items: parseJson<string[]>('rules_items', DEFAULT_SETTINGS.rules_items),
    prize_items: parseJson('prize_items', DEFAULT_SETTINGS.prize_items),
  };
}

export async function seedDefaultSettings(): Promise<void> {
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
    await pool.query(
      `INSERT INTO app_settings (setting_key, setting_value)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_key = setting_key`,
      [key, value]
    );
  }
}

export async function updateSettings(input: BplSettings): Promise<BplSettings> {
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
    await pool.query(
      `INSERT INTO app_settings (setting_key, setting_value)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [key, value]
    );
  }

  return getSettings();
}
