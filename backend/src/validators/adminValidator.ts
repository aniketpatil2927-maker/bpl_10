import { z } from 'zod';
import { extractTenDigitMobile } from '../utils/sanitize';

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Valid email address is required.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  rememberMe: z.boolean().optional().default(false),
});

export const updateRegistrationSchema = z.object({
  owner_name: z.string().trim().min(2).max(150),
  mobile: z
    .string()
    .trim()
    .refine((val) => /^[6-9]\d{9}$/.test(extractTenDigitMobile(val)), {
      message: 'Valid 10-digit Indian mobile number is required.',
    }),
  gender: z.enum(['male']).optional().default('male'),
  team_id: z.coerce.number().int().positive(),
  co_owner_name: z.string().trim().max(150).nullable().optional(),
  feedback: z.string().trim().max(1000).nullable().optional(),
  status: z.enum(['pending', 'approved', 'rejected']),
  final_bid_amount: z.coerce.number().min(0).max(99999999).nullable().optional(),
  payment_received: z.boolean().optional().default(false),
  office_notes: z.string().trim().max(500).nullable().optional(),
});

export const updateSettingsSchema = z.object({
  season_title: z.string().trim().min(3).max(200),
  form_subtitle: z.string().trim().min(3).max(200),
  event_info: z.string().trim().min(3).max(300),
  prevent_duplicate_mobile: z.boolean(),
  declaration_text: z.string().trim().min(10).max(1000),
  rules_items: z.array(z.string().trim().min(2).max(500)).min(1).max(20),
  prize_items: z
    .array(
      z.object({
        rank: z.string().trim().min(1).max(100),
        prize: z.string().trim().min(1).max(100),
        description: z.string().trim().max(200).default(''),
      })
    )
    .min(1)
    .max(15),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(100),
});
