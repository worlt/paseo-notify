import { z } from "zod";

export const NOTIFY_SCREEN_ID = "notifications";
export const NOTIFY_SETTINGS_SCREEN_ID = "paseo-notify-settings";

export const notifyEventKindSchema = z.enum([
  "completed",
  "failed",
  "canceled",
  "permission_waiting",
]);
export type NotifyEventKind = z.infer<typeof notifyEventKindSchema>;

export const notifySeveritySchema = z.enum(["info", "warning", "error"]);
export type NotifySeverity = z.infer<typeof notifySeveritySchema>;

/**
 * Data-minimized notification event model.
 * Never carries full prompts, conversation bodies, code, terminal output, paths, or secrets.
 */
export const normalizedNotifyEventSchema = z.object({
  eventId: z.string().min(1),
  kind: notifyEventKindSchema,
  agentId: z.string().min(1),
  workspaceId: z.string().min(1).nullable(),
  workspaceTitle: z.string(),
  agentTitle: z.string(),
  occurredAt: z.string(),
  severity: notifySeveritySchema,
  summary: z.string().max(160).optional(),
});
export type NormalizedNotifyEvent = z.infer<typeof normalizedNotifyEventSchema>;

/**
 * Minimal payload attached to `server.notifications.send({ data })`
 * and validated inside `client.onNotificationOpen`.
 */
export const notifyOpenDataSchema = z.object({
  agentId: z.string().min(1),
  eventId: z.string().min(1).optional(),
  kind: notifyEventKindSchema.optional(),
});
export type NotifyOpenData = z.infer<typeof notifyOpenDataSchema>;
