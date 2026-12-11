import { z } from 'zod';
import mongoose from 'mongoose';
import { CATEGORIES, CONDITIONS } from '../models/Item.js';
import { config } from '../config/env.js';

const objectId = z
  .string()
  .refine((v) => mongoose.isValidObjectId(v), { message: 'Invalid id' });

export const idParam = z.object({ id: objectId });

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password is too long')
    .regex(/\d/, 'Password must contain a number'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

const itemFields = {
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(100),
  description: z.string().trim().max(1000).optional(),
  category: z.enum(CATEGORIES).optional(),
  condition: z.enum(CONDITIONS).optional(),
};

export const createItemSchema = z.object(itemFields).strict();

export const updateItemSchema = z
  .object(itemFields)
  .partial()
  .strict()
  .refine((obj) => Object.keys(obj).length > 0, { message: 'Nothing to update' });

export const listItemsQuery = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum(CATEGORIES).optional(),
  status: z.enum(['available', 'borrowed']).optional(),
  mine: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const borrowSchema = z.object({
  dueDate: z.coerce
    .date({ invalid_type_error: 'dueDate must be a valid date' })
    .refine((d) => d > new Date(), { message: 'Due date must be in the future' })
    .refine((d) => d <= new Date(Date.now() + config.maxLoanDays * 86400000), {
      message: `Loans can be at most ${config.maxLoanDays} days`,
    }),
  note: z.string().trim().max(300).optional(),
});

export const listLoansQuery = z.object({
  role: z.enum(['borrower', 'owner']).default('borrower'),
  active: z.enum(['true', 'false']).optional(),
});
