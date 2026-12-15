import { getPool } from '../config/database';
import { BplSettings } from '../models/types';
import { getSettingsRepository } from '../repositories';

export const DEFAULT_SETTINGS: BplSettings = {
  season_title: 'बेलवाडी प्रीमियर लीग (BPL - Season 10)',
  form_subtitle: 'खेळाडू नोंदणी अर्ज (Player Registration Form)',
  event_info: 'स्पर्धेचा दिनांक: २८ फेब्रुवारी २०२७ व १ मार्च २०२७',
  registration_window: 'नोंदणी: १ डिसेंबर २०२६ ते १९ डिसेंबर २०२६ (अंतिम तारीख)',
  registration_deadline: '2026-12-19T23:59:59+05:30',
  fee_summary: 'फी: ₹ २५०/- + डिपॉझिट: ₹ १००/-',
  kit_banner:
    '★ विशेष सुविधा (BPL Season 10 Kit): लिलावात निवड झालेल्या सर्व खेळाडूंना BPL ची अधिकृत जर्सी + ट्रॅक पँट + कॅप (Jersey + Track Pant + Cap) दिली जाईल.',
  prevent_duplicate_mobile:
    (process.env.PREVENT_DUPLICATE_MOBILE || 'true').toLowerCase() === 'true',
  declaration_text: 'मी वरील सर्व नियम, अटी व सूचना वाचल्या असून त्या मला पूर्णपणे मान्य आहेत.',
  rules_items: [
    'नोंदणी कालावधी: खेळाडू नोंदणी १ डिसेंबर २०२६ ते १९ डिसेंबर २०२६ (सकाळपर्यंत) सुरू राहील. मुदत संपल्यानंतर कोणताही अर्ज स्वीकारला जाणार नाही.',
    'नोंदणी फी व हमी डिपॉझिट: अर्जासोबत ₹ २५०/- नोंदणी फी व ₹ १००/- हमी डिपॉझिट (Security Deposit) जमा करणे अनिवार्य आहे. खेळाडूने संघात निवड झाल्यावर वेळेवर उपस्थित राहून खेळल्यास, त्याचे ₹ १००/- डिपॉझिट स्पर्धेनंतर परत केले जाईल.',
    'लिलाव प्रक्रिया व बक्षीस वितरण (Auction & Winning Prize): खेळाडूंचा लिलाव पूर्णपणे पॉईंट्सवर (Points) आधारित असेल. तसेच, स्पर्धेतील बक्षिसाची रक्कम (Winning Prize) ही संबंधित संघाचे मालक (Team Owner) किंवा आयकॉन खेळाडू (Icon Player) यांच्याकडे सुपूर्द केली जाईल आणि ते त्यांच्या निर्णयानुसार संघातील खेळाडूंमध्ये त्याचे वाटप करतील.',
    'स्पर्धेत जास्तीत जास्त सहा (६) संघ असतील; परंतु मॅनेजमेंट ही संख्या आलेल्या अर्जांच्या संख्येनुसार कमी करू शकते.',
    'फक्त लिलावात निवडलेले खेळाडूच BPL मध्ये खेळू शकतील व निवड झालेल्या सर्व खेळाडूंना BPL किट (जर्सी, ट्रॅक पँट व कॅप) परिधान करणे अनिवार्य राहील.',
    'मैदानावर किंवा मैदानाबाहेर घडणाऱ्या कोणत्याही वैद्यकीय किंवा अपघाती घटनेसाठी मॅनेजमेंट जबाबदार राहणार नाही.',
    'मॅनेजमेंट बहुमताने कधीही नियमांमध्ये बदल करू शकते, त्याबद्दल खेळाडूंना पूर्वकल्पना दिली जाईल.',
    'कडक कारवाई: लिलावानंतर निवड झालेल्या खेळाडूने योग्य व ठोस कारणाशिवाय BPL मध्ये खेळण्यास नकार दिल्यास किंवा अनुपस्थित राहिल्यास, कमिटी व मॅनेजमेंटकडून त्या खेळाडूवर कडक कारवाई करण्यात येईल (पुढील हंगामासाठी बंदी व डिपॉझिट जप्तीसह).',
    'मैदान परिसरात धूम्रपान आणि मद्यपान करण्यास सक्त मनाई आहे. कोणत्याही प्रकारे गैरवर्तन केल्यास दंड आकारला जाईल व योग्य ती कारवाई केली जाईल.',
    'गाव आपलं आहे, खेळ आपला आहे; खेळ आनंदासाठी व आपला समजून खेळा. काहीही शंका असल्यास कमिटीशी संपर्क साधावा.',
  ],
  instructions_items: [
    'विश्वास व जबाबदारी (₹ १००/- डिपॉझिट): खेळाडूने स्पर्धेत नक्की येऊन खेळावे व संघ मालकाने त्याच्यावर दाखवलेला विश्वास सार्थ ठरवून संघाचे कोणतेही नुकसान होऊ नये, या उद्देशाने हे ₹ १००/- डिपॉझिट घेतले जात आहे. वेळेवर हजर राहून पूर्ण स्पर्धा खेळणाऱ्या खेळाडूचे डिपॉझिट सन्मानाने परत केले जाईल.',
    'वेळेचे बंधन व जप्ती: सर्व खेळाडूंनी सामन्याच्या वेळेपूर्वी किमान ३० मिनिटे आधी मैदानावर उपस्थित राहावे. संघात निवड होऊनही अनुपस्थित राहिल्यास डिपॉझिट जप्त केले जाईल व कमिटीकडून कडक कारवाई केली जाईल.',
    'मैदानावरील पंचांचा (Umpires) आणि आयोजक कमिटीचा निर्णय अंतिम व सर्व खेळाडूंवर बंधनकारक राहील.',
  ],
};

export function isRegistrationClosed(deadlineIso: string, now = new Date()): boolean {
  const deadlineMs = Date.parse(deadlineIso);
  if (Number.isNaN(deadlineMs)) {
    return false;
  }
  return now.getTime() > deadlineMs;
}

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
    ['registration_window', DEFAULT_SETTINGS.registration_window],
    ['registration_deadline', DEFAULT_SETTINGS.registration_deadline],
    ['fee_summary', DEFAULT_SETTINGS.fee_summary],
    ['kit_banner', DEFAULT_SETTINGS.kit_banner],
    ['prevent_duplicate_mobile', String(DEFAULT_SETTINGS.prevent_duplicate_mobile)],
    ['declaration_text', DEFAULT_SETTINGS.declaration_text],
    ['rules_items', JSON.stringify(DEFAULT_SETTINGS.rules_items)],
    ['instructions_items', JSON.stringify(DEFAULT_SETTINGS.instructions_items)],
  ];

  for (const [key, value] of entries) {
    await getPool().query(
      `INSERT INTO app_settings (setting_key, setting_value)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [key, value]
    );
  }
}
