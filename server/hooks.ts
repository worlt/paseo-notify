import type {
  PluginHookAgent,
  PluginHookContext,
  PluginHookEvents,
  PluginServerContext,
} from "@getpaseo/plugin/server";
import type { NormalizedNotifyEvent } from "../shared/events";
import type { NotifySettings } from "../shared/settings";
import type { EventDeduplicator } from "./dedupe";
import type { DesktopNotificationDispatcher, NotifyLogger } from "./dispatcher";
import type { FocusTracker } from "./native-tracker";
import {
  normalizePermissionBeforeEvent,
  normalizeTurnAfterEvent,
  sanitizeShortText,
} from "./normalizer";
import {
  type NotifySettingsStore,
  shouldSendNativeNotification,
} from "./settings";

export interface RegisterNotifyHooksOptions {
  server: PluginServerContext;
  settingsStore: NotifySettingsStore;
  deduplicator: EventDeduplicator;
  dispatcher: DesktopNotificationDispatcher;
  focusTracker: FocusTracker;
  logger?: NotifyLogger;
  now?: () => Date;
}

const DEFAULT_LOGGER: NotifyLogger = {
  info(message: string) {
    console.log(message);
  },
  warn(message: string) {
    console.warn(message);
  },
  error(message: string) {
    console.error(message);
  },
};

function readCachedWorkspaceName(
  agent: PluginHookAgent,
  context: PluginHookContext,
): string | null {
  if (!agent.workspaceId) {
    return null;
  }
  try {
    return context.paseo.workspaces.ref(agent.workspaceId).current()?.name ?? null;
  } catch {
    return null;
  }
}

function safeErrorSummary(error: unknown): string {
  if (error instanceof Error) {
    return sanitizeShortText(`${error.name}: ${error.message}`, 80) ?? "Error";
  }
  return sanitizeShortText(String(error), 80) ?? "unknown error";
}

async function readLatestAssistantPreview(
  payload: PluginHookEvents["agent.turn.after"],
  context: PluginHookContext,
): Promise<string | null> {
  try {
    const page = await context.paseo.agents
      .ref(payload.agent.id)
      .timeline.refetch({
        direction: "tail",
        limit: 1,
        wholeTurns: true,
      });

    const entries = Array.isArray(page?.entries) ? page.entries : [];
    const scopedEntries = payload.turnId
      ? entries.filter((entry) => entry.turnId === payload.turnId)
      : entries;
    const candidates = scopedEntries.length > 0 ? scopedEntries : entries;

    for (let i = candidates.length - 1; i >= 0; i -= 1) {
      const item = candidates[i]?.item;
      if (
        item &&
        item.type === "assistant_message" &&
        typeof item.text === "string" &&
        item.text.trim().length > 0
      ) {
        return item.text;
      }
    }

    return null;
  } catch {
    return null;
  }
}

async function deliver(
  event: NormalizedNotifyEvent,
  settings: NotifySettings,
  signal: AbortSignal,
  deps: Omit<RegisterNotifyHooksOptions, "server">,
): Promise<void> {
  if (signal.aborted) return;
  // Paseo's shouldNotify belongs to a specific subscription, not the entire app.
  // Cancellation has no corresponding native attention event.
  if (
    settings.skipWhenNativeNotified &&
    !settings.mobileEnabled &&
    event.kind !== "canceled"
  ) {
    const focused = settings.notifyWhenFocused
      ? await deps.focusTracker.check(event.agentId, signal)
      : false;
    if (signal.aborted) return;
    if (focused === false) {
      deps.dispatcher.recordOnly(event, settings, "native_delegated");
      return;
    }
  }
  await deps.dispatcher.dispatch(event, settings);
}

export async function handleTurnAfterHook(
  payload: PluginHookEvents["agent.turn.after"],
  context: PluginHookContext,
  deps: Omit<RegisterNotifyHooksOptions, "server">,
): Promise<void> {
  const logger = deps.logger ?? DEFAULT_LOGGER;
  try {
    if (context.signal.aborted) {
      return;
    }

    const settings = await deps.settingsStore.getCurrent();
    if (
      !shouldSendNativeNotification(
        settings,
        payload.outcome.kind,
        payload.agent.background,
      )
    ) {
      return;
    }

    const workspaceName = readCachedWorkspaceName(payload.agent, context);
    const shouldFetchPreview =
      settings.detailLevel === "summary" && payload.outcome.kind === "completed";
    const assistantPreview = shouldFetchPreview
      ? await readLatestAssistantPreview(payload, context)
      : null;

    const event = normalizeTurnAfterEvent(payload, {
      detailLevel: settings.detailLevel,
      workspaceName,
      assistantPreview,
      now: deps.now?.(),
    });

    if (deps.deduplicator.shouldDrop(event.eventId)) {
      if (settings.debugLogs) {
        logger.info(`[paseo-notify] dropped duplicate kind=${event.kind}`);
      }
      return;
    }

    await deliver(event, settings, context.signal, deps);
  } catch (error) {
    // Hard isolation boundary: hook errors must never propagate to Paseo or block an agent.
    logger.error(
      `[paseo-notify] agent.turn.after failed (isolated) reason=${safeErrorSummary(error)}`,
    );
  }
}

export async function handlePermissionBeforeHook(
  payload: PluginHookEvents["agent.permission.before"],
  context: PluginHookContext,
  deps: Omit<RegisterNotifyHooksOptions, "server">,
): Promise<void> {
  const logger = deps.logger ?? DEFAULT_LOGGER;
  try {
    if (context.signal.aborted) {
      return;
    }

    const settings = await deps.settingsStore.getCurrent();
    if (
      !shouldSendNativeNotification(
        settings,
        "permission_waiting",
        payload.agent.background,
      )
    ) {
      return;
    }

    const workspaceName = readCachedWorkspaceName(payload.agent, context);
    const event = normalizePermissionBeforeEvent(payload, {
      detailLevel: settings.detailLevel,
      workspaceName,
      now: deps.now?.(),
    });

    if (deps.deduplicator.shouldDrop(event.eventId)) {
      if (settings.debugLogs) {
        logger.info("[paseo-notify] dropped duplicate kind=permission_waiting");
      }
      return;
    }

    await deliver(event, settings, context.signal, deps);
  } catch (error) {
    // Hard isolation boundary: hook errors must never propagate to Paseo or block an agent.
    logger.error(
      `[paseo-notify] agent.permission.before failed (isolated) reason=${safeErrorSummary(error)}`,
    );
  }
}

/**
 * Registers Paseo lifecycle hooks for desktop Agent notifications and returns a disposer.
 */
export function registerNotifyHooks(
  options: RegisterNotifyHooksOptions,
): () => void {
  const deps = {
    settingsStore: options.settingsStore,
    deduplicator: options.deduplicator,
    dispatcher: options.dispatcher,
    focusTracker: options.focusTracker,
    logger: options.logger,
    now: options.now,
  };

  const stopTurnAfter = options.server.addHook(
    "agent.turn.after",
    async (payload, context) => {
      await handleTurnAfterHook(payload, context, deps);
    },
  );

  const stopPermissionBefore = options.server.addHook(
    "agent.permission.before",
    async (payload, context) => {
      await handlePermissionBeforeHook(payload, context, deps);
    },
  );

  return () => {
    try {
      stopPermissionBefore();
    } finally {
      stopTurnAfter();
    }
  };
}
