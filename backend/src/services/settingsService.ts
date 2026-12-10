import { getPool } from '../config/database';
import { BplSettings } from '../models/types';
import { getSettingsRepository } from '../repositories';

export const DEFAULT_SETTINGS: BplSettings = {
  season_title: 'बेलवाडी प्रीमियर लीग (BPL - Season 10)',
  form_subtitle: 'संघ मालकी नोंदणी अर्ज (Team Ownership Registration Form)',
  event_info: 'BPL Season 10 • २०२७ • अधिकृत संघ मालकी नोंदणी व लिलाव प्रक्रिया',
  prevent_duplicate_mobile:
    (process.env.PREVENT_DUPLICATE_MOBILE || 'true').toLowerCase() === 'true',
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
    {
      rank: 'मालिकावीर / वैयक्तिक बक्षिसे',
      prize: 'विशेष चषक व पारितोषिके',
      description: 'सर्वोत्कृष्ट फलंदाज, गोलंदाज व मालिकावीर',
    },
  ],
};

export async function getSettings(): Promise<BplSettings> {
  return getSettingsRepository().get();
}

export async function updateSettings(input: BplSettings): Promise<BplSettings> {
  return getSettingsRepository().update(input);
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
    await getPool().query(
      `INSERT INTO app_settings (setting_key, setting_value)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_key = setting_key`,
      [key, value]
    );
  }
}
