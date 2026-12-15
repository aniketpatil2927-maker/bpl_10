import { z } from 'zod';
import { extractTenDigitMobile } from '../utils/sanitize';

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Valid email address is required.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  rememberMe: z.boolean().optional().default(false),
});

export const updateRegistrationSchema = z.object({
  player_name: z.string().trim().min(2).max(150),
  mobile: z
    .string()
    .trim()
    .refine((val) => /^[6-9]\d{9}$/.test(extractTenDigitMobile(val)), {
      message: 'Valid 10-digit Indian mobile number is required.',
    }),
  alternate_mobile: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine(
      (val) => !val || !val.trim() || /^[6-9]\d{9}$/.test(extractTenDigitMobile(val)),
      { message: 'Valid 10-digit alternate mobile number is required.' }
    ),
  player_role: z.enum(['batsman', 'bowler', 'all_rounder', 'wk']),
  jersey_name: z.string().trim().min(1).max(40),
  jersey_number: z.string().trim().regex(/^\d{1,3}$/),
  jersey_size: z.enum(['34', '36', '38', '40', '42', '44', 'other']),
  jersey_size_other: z.string().trim().max(25).nullable().optional(),
  track_pant_size: z.enum(['28', '30', '32', '34', '36', '38', '40']),
  bpl_experience: z.string().trim().min(1).max(150),
  availability: z.enum(['feb_28', 'mar_1', 'both']),
  status: z.enum(['pending', 'approved', 'rejected']),
  assigned_team_id: z.coerce.number().int().positive().nullable().optional(),
  fee_paid: z.boolean().optional().default(false),
  deposit_paid: z.boolean().optional().default(false),
  kit_issued: z.boolean().optional().default(false),
  office_notes: z.string().trim().max(500).nullable().optional(),
});

export const updateSettingsSchema = z.object({
  season_title: z.string().trim().min(3).max(200),
  form_subtitle: z.string().trim().min(3).max(200),
  event_info: z.string().trim().min(3).max(300),
  registration_window: z.string().trim().min(3).max(200),
  registration_deadline: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: 'Valid registration deadline date/time is required.',
    }),
  fee_summary: z.string().trim().min(3).max(200),
  kit_banner: z.string().trim().min(3).max(400),
  prevent_duplicate_mobile: z.boolean(),
  declaration_text: z.string().trim().min(10).max(1000),
  rules_items: z.array(z.string().trim().min(2).max(600)).min(1).max(20),
  instructions_items: z.array(z.string().trim().min(2).max(600)).min(1).max(15),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(100),
});
