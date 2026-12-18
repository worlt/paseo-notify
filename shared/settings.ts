import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const notifyDetailLevelSchema = z.enum(["minimal", "summary"]);
export type NotifyDetailLevel = z.infer<typeof notifyDetailLevelSchema>;

/**
 * Paseo Notify host-scoped settings contract.
 *
 * Security boundary:
 * - Stored by Paseo as plain host JSON (not a credential vault).
 * - Must NEVER contain push tokens, API keys, pairing secrets, or personal endpoints.
 * - Removed automatically when the plugin is uninstalled via `paseo plugin remove`.
 */
export const notifySettingsSchema = z.object({
  // 1. Channel switches (independent)
  desktopEnabled: z.boolean().default(true),
  mobileEnabled: z.boolean().default(false),

  // 2. Event type switches (independent)
  onCompleted: z.boolean().default(true),
  onFailed: z.boolean().default(true),
  onCanceled: z.boolean().default(true),
  onPermissionWaiting: z.boolean().default(true),
  includeBackgroundAgents: z.boolean().default(false),

  // 3. Notification behavior switches (independent)
  notifyWhenFocused: z.boolean().default(true),
  skipWhenNativeNotified: z.boolean().default(true),
  soundEnabled: z.boolean().default(true),
  historyEnabled: z.boolean().default(true),

  // 4. Privacy & diagnostics switches (independent)
  detailLevel: notifyDetailLevelSchema.default("summary"),
  debugLogs: z.boolean().default(false),
});

export type NotifySettings = z.infer<typeof notifySettingsSchema>;

export const DEFAULT_NOTIFY_SETTINGS: Readonly<NotifySettings> = notifySettingsSchema.parse({});

export const notifySettings = defineSettings({
  id: "notify-settings",
  scope: "host",
  version: 1,
  schema: notifySettingsSchema,
});
