import { z } from "zod";

export const PathwaiBlockSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  label: z.string().min(1),
  prompt: z.string(),
  required: z.boolean(),
  layout: z.enum(["headline", "body", "metric", "media", "two-column", "bullet"]),
  slideOrder: z.number().int().min(0),
});

export const PathwaiRoomSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(["about", "projects", "metrics", "timeline", "custom"]),
  shared: z.boolean(),
  visibility: z.enum(["public", "community", "private"]),
  blocks: z.array(PathwaiBlockSchema).max(24),
});

export const PathwaiDirectorySchema = z.object({
  visibility: z.enum(["public", "community"]),
  cardFields: z.array(z.string().min(1)).max(12),
  sortFields: z.array(z.string().min(1)).max(12),
  searchFields: z.array(z.string().min(1)).max(12),
  filters: z.object({
    industry: z.boolean(),
    skills: z.boolean(),
    stage: z.boolean(),
  }),
});

export const PathwaiCommunityConfigSchema = z.object({
  theme: z.enum(["auto", "light", "warm", "dark"]),
  textSize: z.enum(["S", "M", "L"]),
  density: z.enum(["list", "compact"]),
  rooms: z.array(PathwaiRoomSchema).min(1).max(12),
  directory: PathwaiDirectorySchema,
});

export const PathwaiCheckoutRequestSchema = z.object({
  communityName: z.string().trim().min(1).max(120),
  selectedPresetId: z.string().trim().min(1).max(64).default("accelerator"),
  logoUploaded: z.boolean().optional().default(false),
  planCode: z.string().trim().min(1).max(64).optional().default("starter"),
  interval: z.enum(["month", "year"]).optional().default("month"),
  config: PathwaiCommunityConfigSchema,
});

export const PathwaiCheckoutDraftSchema = PathwaiCheckoutRequestSchema.extend({
  version: z.literal(1),
  status: z.enum(["checkout_started", "provisioned"]),
  checkoutSessionId: z.string().min(1),
  tenantId: z.string().uuid().nullable().optional(),
  redirectUrl: z.string().url().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  provisionedAt: z.string().nullable().optional(),
});

export const PathwaiProvisionConfirmSchema = z.object({
  sessionId: z.string().trim().min(1),
});

export type PathwaiCheckoutRequest = z.infer<typeof PathwaiCheckoutRequestSchema>;
export type PathwaiCheckoutDraft = z.infer<typeof PathwaiCheckoutDraftSchema>;
export type PathwaiCommunityConfig = z.infer<typeof PathwaiCommunityConfigSchema>;

export function parsePathwaiCheckoutDraft(value: unknown) {
  const result = PathwaiCheckoutDraftSchema.safeParse(value);
  return result.success ? result.data : null;
}
