import type { PluginSettings, PluginSettingsState } from "@getpaseo/plugin/server";
import type { NotifyEventKind } from "../shared/events";
import {
  DEFAULT_NOTIFY_SETTINGS,
  type NotifySettings,
  type notifySettingsSchema,
} from "../shared/settings";
import { resolveNativeChannelTargets } from "./mobile-channel";

export interface NotifySettingsStore {
  getCurrent(): Promise<NotifySettings>;
  getCached(): NotifySettings;
  dispose(): void | Promise<void>;
}

function resolveSettingsState(
  state: PluginSettingsState<typeof notifySettingsSchema>,
): NotifySettings {
  if (state.status === "ready") {
    return state.values;
  }
  return { ...DEFAULT_NOTIFY_SETTINGS };
}

/**
 * Wraps Paseo's host settings handle with safe default fallback and subscription cleanup.
 */
export function createSettingsStore(
  handle: PluginSettings<typeof notifySettingsSchema>,
): NotifySettingsStore {
  let cached: NotifySettings = { ...DEFAULT_NOTIFY_SETTINGS };
  let initialized = false;

  const unsubscribe = handle.subscribe((nextState) => {
    cached = resolveSettingsState(nextState);
    initialized = true;
  });

  return {
    async getCurrent() {
      if (initialized) {
        return cached;
      }
      try {
        const state = await handle.read();
        cached = resolveSettingsState(state);
        initialized = true;
        return cached;
      } catch {
        return { ...DEFAULT_NOTIFY_SETTINGS };
      }
    },

    getCached() {
      return cached;
    },

    dispose() {
      if (typeof unsubscribe === "function") {
        return unsubscribe();
      }
    },
  };
}

/**
 * Evaluates independent channel and event switches for a normalized notification event.
 */
export function isEventEnabled(
  settings: NotifySettings,
  kind: NotifyEventKind,
  isBackground: boolean,
): boolean {
  const targets = resolveNativeChannelTargets(settings);
  if (!targets.shouldSend) {
    return false;
  }
  return isEventKindEnabled(settings, kind, isBackground);
}

/**
 * Evaluates whether Paseo's unified native notification channel (desktop/web + official mobile push)
 * should fire for this event.
 */
export function shouldSendNativeNotification(
  settings: NotifySettings,
  kind: NotifyEventKind,
  isBackground: boolean,
): boolean {
  return isEventEnabled(settings, kind, isBackground);
}

/**
 * Evaluates whether the desktop notification switch alone allows this event.
 */
export function shouldSendDesktopNotification(
  settings: NotifySettings,
  kind: NotifyEventKind,
  isBackground: boolean,
): boolean {
  if (!settings.desktopEnabled) {
    return false;
  }
  return isEventKindEnabled(settings, kind, isBackground);
}

function isEventKindEnabled(
  settings: NotifySettings,
  kind: NotifyEventKind,
  isBackground: boolean,
): boolean {
  if (isBackground && !settings.includeBackgroundAgents) {
    return false;
  }

  switch (kind) {
    case "completed":
      return settings.onCompleted;
    case "failed":
      return settings.onFailed;
    case "canceled":
      return settings.onCanceled;
    case "permission_waiting":
      return settings.onPermissionWaiting;
  }
}
