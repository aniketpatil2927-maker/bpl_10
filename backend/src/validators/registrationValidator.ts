import { z } from 'zod';
import { extractTenDigitMobile } from '../utils/sanitize';

const isValidOptionalMobile = (val: string | undefined) => {
  if (!val || !val.trim()) return true;
  return /^[6-9]\d{9}$/.test(extractTenDigitMobile(val));
};

const isValidPhotoData = (val: string | null | undefined) => {
  if (!val) return true;
  if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(val)) {
    return false;
  }
  return val.length <= 950_000;
};

export const createRegistrationSchema = z.object({
  player_name: z
    .string({ required_error: 'खेळाडूचे पूर्ण नाव आवश्यक आहे.' })
    .trim()
    .min(2, 'खेळाडूचे पूर्ण नाव किमान २ अक्षरांचे असावे.')
    .max(150, 'नाव कमाल १५० अक्षरांपर्यंत असावे.'),
  mobile: z
    .string({ required_error: 'मोबाईल क्रमांक आवश्यक आहे.' })
    .trim()
    .refine((val) => /^[6-9]\d{9}$/.test(extractTenDigitMobile(val)), {
      message: 'कृपया वैध १० अंकी मोबाईल क्रमांक प्रविष्ट करा.',
    }),
  alternate_mobile: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine(isValidOptionalMobile, {
      message: 'पर्यायी मोबाईल क्रमांक १० अंकी वैध असावा.',
    }),
  player_role: z.enum(['batsman', 'bowler', 'all_rounder', 'wk'], {
    errorMap: () => ({ message: 'कृपया खेळाडूची भूमिका निवडा.' }),
  }),
  jersey_name: z
    .string({ required_error: 'जर्सीवरील नाव आवश्यक आहे.' })
    .trim()
    .min(1, 'जर्सीवरील नाव आवश्यक आहे.')
    .max(40, 'जर्सीवरील नाव कमाल ४० अक्षरांपर्यंत असावे.'),
  jersey_number: z
    .string({ required_error: 'पसंतीचा जर्सी क्रमांक आवश्यक आहे.' })
    .trim()
    .regex(/^\d{1,3}$/, 'जर्सी क्रमांक ० ते ९९९ दरम्यान असावा.'),
  jersey_size: z.enum(['34', '36', '38', '40', '42', '44', 'other'], {
    errorMap: () => ({ message: 'कृपया जर्सीची साईज निवडा.' }),
  }),
  jersey_size_other: z
    .string()
    .trim()
    .max(25, 'इतर माप कमाल २५ अक्षरांपर्यंत असावे.')
    .optional()
    .default(''),
  track_pant_size: z.enum(['28', '30', '32', '34', '36', '38', '40'], {
    errorMap: () => ({ message: 'कृपया ट्रॅक पँट साईज निवडा.' }),
  }),
  bpl_experience: z
    .string({ required_error: 'BPL चा अनुभव नमूद करा.' })
    .trim()
    .min(2, 'BPL चा अनुभव नमूद करा (उदा. नाही किंवा होय - हंगाम ९).')
    .max(150),
  availability: z.enum(['feb_28', 'mar_1', 'both'], {
    errorMap: () => ({ message: 'कृपया स्पर्धेसाठी उपलब्धता निवडा.' }),
  }),
  photo_data: z
    .string()
    .nullable()
    .optional()
    .refine(isValidPhotoData, {
      message: 'फोटो JPG/PNG स्वरूपात व ७०० KB पेक्षा कमी असावा.',
    }),
  declaration_accepted: z.literal(true, {
    errorMap: () => ({ message: 'कृपया नियम, अटी व सूचना मान्य करा.' }),
  }),
});

export type CreateRegistrationInput = z.infer<typeof createRegistrationSchema>;
