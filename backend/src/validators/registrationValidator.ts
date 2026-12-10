import { z } from 'zod';
import { extractTenDigitMobile } from '../utils/sanitize';

export const createRegistrationSchema = z.object({
  owner_name: z
    .string({ required_error: 'संघ मालकाचे पूर्ण नाव आवश्यक आहे.' })
    .trim()
    .min(2, 'संघ मालकाचे पूर्ण नाव किमान २ अक्षरांचे असावे.')
    .max(150, 'नाव कमाल १५० अक्षरांपर्यंत असावे.'),
  mobile: z
    .string({ required_error: 'मोबाईल क्रमांक आवश्यक आहे.' })
    .trim()
    .refine((val) => /^[6-9]\d{9}$/.test(extractTenDigitMobile(val)), {
      message: 'कृपया वैध १० अंकी भारतीय मोबाईल क्रमांक प्रविष्ट करा.',
    }),
  gender: z.enum(['male']).optional().default('male'),
  team_id: z.coerce
    .number({ invalid_type_error: 'कृपया संघ निवडा.' })
    .int()
    .positive('कृपया वैध संघ निवडा.'),
  co_owner_name: z
    .string()
    .trim()
    .max(150, 'सह-मालकाचे नाव कमाल १५० अक्षरांपर्यंत असावे.')
    .optional()
    .default(''),
  feedback: z
    .string()
    .trim()
    .max(1000, 'सूचना / अभिप्राय कमाल १००० अक्षरांपर्यंत असावा.')
    .optional()
    .default(''),
  declaration_accepted: z.literal(true, {
    errorMap: () => ({ message: 'कृपया घोषणा स्वीकारा.' }),
  }),
});

export type CreateRegistrationInput = z.infer<typeof createRegistrationSchema>;
