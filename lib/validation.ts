import { z } from "zod";

// 1. Manual Feedback Creation schema
export const createFeedbackSchema = z.object({
  content: z.string().min(5, "Feedback content must be at least 5 characters long"),
  channel: z.string().min(1, "Channel is required"),
  customerLabel: z.string().optional().nullable().transform(val => val || null),
  sourceRef: z.string().optional().nullable().transform(val => val || null),
  createdAt: z.string().optional().nullable().transform(val => val ? new Date(val) : new Date()),
});

// 2. CSV Row schema
export const csvRowSchema = z.object({
  content: z.string().min(5, "Feedback content must be at least 5 characters long"),
  channel: z.string().min(1, "Channel is required"),
  customer_label: z.string().optional().nullable().transform(val => val || null),
  created_at: z.string().optional().nullable().transform(val => val ? new Date(val) : new Date()),
});

// 3. Ask Loop schema
export const askLoopSchema = z.object({
  question: z.string().min(3, "Question must be at least 3 characters long"),
});

// 4. Report Generation schema
export const generateReportSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters long"),
  periodStart: z.string().transform(val => new Date(val)),
  periodEnd: z.string().transform(val => new Date(val)),
});
