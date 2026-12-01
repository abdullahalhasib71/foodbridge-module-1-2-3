import { z } from 'zod';

export const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]+/g, '').replace(/^\+?88(?=01)/, ''))
  .pipe(z.string().regex(/^01[3-9]\d{8}$/, 'Use an 11-digit Bangladeshi mobile number, for example 01712345678'));

// Bounding box of Bangladesh, so pins cannot be dropped in the sea or abroad.
export const latLng = z.object({
  lat: z.number().min(20.5).max(26.7),
  lng: z.number().min(88).max(92.7),
});

export const address = z.object({
  division: z.string().trim().min(2).max(40),
  district: z.string().trim().min(2).max(40),
  area: z.string().trim().min(2).max(80),
  details: z.string().trim().max(200).optional(),
});

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')
  .optional()
  .or(z.literal('').transform(() => undefined));
