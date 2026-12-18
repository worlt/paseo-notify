import { defineRpc, defineSubscription } from "@getpaseo/plugin";
import { z } from "zod";
import { normalizedNotifyEventSchema } from "./events";

export const notifyDeliveryStatusSchema = z.enum([
  "sent",
  "deduplicated",
  "rate_limited",
  "suppressed",
  "native_delegated",
  "focus_unknown",
  "failed",
]);
export type NotifyDeliveryStatus = z.infer<typeof notifyDeliveryStatusSchema>;

/**
 * Local notification history entry.
 * Contains only data-minimized fields from NormalizedNotifyEvent plus delivery metadata.
 */
export const notifyHistoryEntrySchema = z.object({
  event: normalizedNotifyEventSchema,
  deliveryStatus: notifyDeliveryStatusSchema,
  focusedBypass: z.boolean(),
  notificationId: z.string().optional(),
  recordedAt: z.string(),
});
export type NotifyHistoryEntry = z.infer<typeof notifyHistoryEntrySchema>;

export const notifyHistorySnapshotSchema = z.object({
  items: z.array(notifyHistoryEntrySchema),
});
export type NotifyHistorySnapshot = z.infer<typeof notifyHistorySnapshotSchema>;

export const listNotifyHistoryRpc = defineRpc({
  name: "notify.history.list",
  input: z.object({}),
  output: notifyHistorySnapshotSchema,
});

export const clearNotifyHistoryRpc = defineRpc({
  name: "notify.history.clear",
  input: z.object({}),
  output: z.object({
    cleared: z.number().int().nonnegative(),
  }),
});

export const notifyHistorySubscription = defineSubscription({
  name: "notify.history.stream",
  input: z.object({}),
  event: notifyHistorySnapshotSchema,
});

// One short-lived query per subscriber and event. No prompt or reply content.
export const focusQuerySubscription = defineSubscription({
  name: "notify.focus.query",
  input: z.object({}),
  event: z.object({ queryId: z.string().min(1), agentId: z.string().min(1) }),
});

export const reportFocusRpc = defineRpc({
  name: "notify.focus.report",
  input: z.object({ queryId: z.string().min(1), focused: z.boolean().nullable() }),
  output: z.object({ accepted: z.boolean() }),
});
