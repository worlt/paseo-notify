import type {
  PluginNotificationOpenTarget,
  PluginNotificationSendInput,
  PluginNotifications,
} from "@getpaseo/plugin/server";
import {
  NOTIFY_SCREEN_ID,
  type NormalizedNotifyEvent,
  type NotifyEventKind,
} from "../shared/events";
import type { NotifyDeliveryStatus, NotifyHistoryEntry } from "../shared/history";
import type { NotifySettings } from "../shared/settings";
import { toNotificationKey } from "./dedupe";
import type { NotifyHistoryStore } from "./history";
import { sanitizeShortText } from "./normalizer";

const MAX_TITLE_LENGTH = 160;
const MAX_BODY_LENGTH = 500;

const KIND_TITLES: Record<NotifyEventKind, string> = {
  completed: "任务完成",
  failed: "任务失败",
  canceled: "任务已取消",
  permission_waiting: "等待权限确认",
};

const KIND_FALLBACK_BODIES: Record<NotifyEventKind, string> = {
  completed: "已完成本轮回复，点击查看",
  failed: "执行过程中出错，点击查看详情",
  canceled: "本轮任务已取消",
  permission_waiting: "正在等待你的权限确认，点击处理",
};

const GENERIC_AGENT_TITLES = new Set(["", "Agent", "未命名 Agent"]);
const GENERIC_WORKSPACE_TITLES = new Set(["", "未命名工作区"]);

export interface NotifyLogger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

export interface DesktopNotificationDispatcher {
  dispatch(
    event: NormalizedNotifyEvent,
    settings: NotifySettings,
  ): Promise<NotifyHistoryEntry>;
  recordOnly(
    event: NormalizedNotifyEvent,
    settings: NotifySettings,
    deliveryStatus: NotifyDeliveryStatus,
  ): NotifyHistoryEntry;
}

export interface DesktopDispatcherOptions {
  notifications: PluginNotifications;
  historyStore: NotifyHistoryStore;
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

function clampText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength - 1)}…`;
}

export function buildNotificationPayload(
  event: NormalizedNotifyEvent,
  settings: NotifySettings,
): PluginNotificationSendInput {
  const statusLabel = KIND_TITLES[event.kind];
  const hasRealAgentTitle = !GENERIC_AGENT_TITLES.has(event.agentTitle.trim());
  const hasRealWorkspaceTitle = !GENERIC_WORKSPACE_TITLES.has(event.workspaceTitle.trim());

  const titleSubject = hasRealAgentTitle
    ? event.agentTitle.trim()
    : hasRealWorkspaceTitle
      ? event.workspaceTitle.trim()
      : null;

  const title = clampText(
    titleSubject ? `${statusLabel} · ${titleSubject}` : statusLabel,
    MAX_TITLE_LENGTH,
  );

  const showWorkspacePrefix =
    hasRealWorkspaceTitle &&
    titleSubject !== null &&
    titleSubject !== event.workspaceTitle.trim();

  let rawBody: string;
  if (settings.detailLevel === "summary" && event.summary) {
    const coreSummary =
      event.kind === "permission_waiting"
        ? `正在等待你确认：${event.summary}`
        : event.summary;
    rawBody = showWorkspacePrefix
      ? `${event.workspaceTitle.trim()}｜${coreSummary}`
      : coreSummary;
  } else {
    const fallback = KIND_FALLBACK_BODIES[event.kind];
    rawBody = showWorkspacePrefix
      ? `${event.workspaceTitle.trim()} · ${fallback}`
      : fallback;
  }

  const body = clampText(rawBody, MAX_BODY_LENGTH);

  // Dual-mode focused reminder strategy:
  // - notifyWhenFocused=true: use screen target to avoid Paseo's agent-only focused suppression,
  //   while `data.agentId` lets client `onNotificationOpen` jump straight to the agent.
  // - notifyWhenFocused=false: use native agent target to respect Paseo's built-in suppression.
  const open: PluginNotificationOpenTarget = settings.notifyWhenFocused
    ? { type: "screen", screenId: NOTIFY_SCREEN_ID }
    : { type: "agent", agentId: event.agentId };

  return {
    title,
    body,
    key: toNotificationKey(event.eventId),
    open,
    data: {
      agentId: event.agentId,
      eventId: event.eventId,
      kind: event.kind,
      pulseMobile: settings.mobileEnabled,
    },
  };
}

function resolveDeliveryResult(rawResult: unknown): {
  status: NotifyDeliveryStatus;
  notificationId?: string;
} {
  if (!rawResult || typeof rawResult !== "object") {
    return { status: "failed" };
  }

  const candidate = rawResult as { status?: unknown; notificationId?: unknown };
  switch (candidate.status) {
    case "sent":
      return {
        status: "sent",
        notificationId:
          typeof candidate.notificationId === "string"
            ? candidate.notificationId
            : undefined,
      };
    case "deduplicated":
      return { status: "deduplicated" };
    case "rate_limited":
      return { status: "rate_limited" };
    case "suppressed":
      return { status: "suppressed" };
    default:
      return { status: "failed" };
  }
}

function formatSafeError(error: unknown): string {
  if (error instanceof Error) {
    const safeName = sanitizeShortText(error.name, 32) ?? "Error";
    const safeMsg = sanitizeShortText(error.message, 80);
    return safeMsg ? `${safeName}: ${safeMsg}` : safeName;
  }
  return sanitizeShortText(String(error), 80) ?? "unknown error";
}

export function createDesktopNotificationDispatcher(
  options: DesktopDispatcherOptions,
): DesktopNotificationDispatcher {
  const logger = options.logger ?? DEFAULT_LOGGER;
  const now = options.now ?? (() => new Date());

  const recordEntry = (
    event: NormalizedNotifyEvent,
    settings: NotifySettings,
    deliveryStatus: NotifyDeliveryStatus,
    notificationId?: string,
  ): NotifyHistoryEntry => {
    const entry: NotifyHistoryEntry = {
      event,
      deliveryStatus,
      focusedBypass: settings.notifyWhenFocused,
      ...(notificationId ? { notificationId } : {}),
      recordedAt: now().toISOString(),
    };

    if (settings.historyEnabled) {
      try {
        options.historyStore.record(entry);
      } catch (error) {
        logger.error(
          `[paseo-notify] history record failed (isolated) reason=${formatSafeError(error)}`,
        );
      }
    }

    return entry;
  };

  return {
    async dispatch(
      event: NormalizedNotifyEvent,
      settings: NotifySettings,
    ): Promise<NotifyHistoryEntry> {
      const payload = buildNotificationPayload(event, settings);
      let deliveryStatus: NotifyDeliveryStatus = "failed";
      let notificationId: string | undefined;

      try {
        const result = await options.notifications.send(payload);
        const resolved = resolveDeliveryResult(result);
        deliveryStatus = resolved.status;
        notificationId = resolved.notificationId;

        if (settings.debugLogs) {
          logger.info(
            `[paseo-notify] dispatch kind=${event.kind} status=${deliveryStatus} desktop=${settings.desktopEnabled} mobile=${settings.mobileEnabled} focusedBypass=${settings.notifyWhenFocused}`,
          );
        }
      } catch (error) {
        deliveryStatus = "failed";
        logger.error(
          `[paseo-notify] notification send failed (isolated) kind=${event.kind} reason=${formatSafeError(error)}`,
        );
      }

      return recordEntry(event, settings, deliveryStatus, notificationId);
    },

    recordOnly(
      event: NormalizedNotifyEvent,
      settings: NotifySettings,
      deliveryStatus: NotifyDeliveryStatus,
    ): NotifyHistoryEntry {
      if (settings.debugLogs) {
        logger.info(
          `[paseo-notify] record-only kind=${event.kind} status=${deliveryStatus}`,
        );
      }
      return recordEntry(event, settings, deliveryStatus);
    },
  };
}
