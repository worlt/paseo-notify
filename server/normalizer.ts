import type { PluginHookAgent, PluginHookEvents } from "@getpaseo/plugin/server";
import {
  type NormalizedNotifyEvent,
  type NotifyEventKind,
  type NotifySeverity,
  normalizedNotifyEventSchema,
} from "../shared/events";
import type { NotifyDetailLevel } from "../shared/settings";

const DEFAULT_AGENT_TITLE = "Agent";
const DEFAULT_WORKSPACE_TITLE = "未命名工作区";
const MAX_AGENT_TITLE_LENGTH = 80;
const MAX_WORKSPACE_TITLE_LENGTH = 60;
const MAX_SUMMARY_LENGTH = 140;
const NO_TURN_BUCKET_MS = 5_000;

const PERMISSION_KIND_LABELS: Record<string, string> = {
  tool: "工具权限",
  plan: "计划确认",
  question: "等待回答",
  mode: "模式切换",
  other: "权限请求",
};

const SAFE_TOOL_NAME_PATTERN = /^[A-Za-z0-9._:/-]{1,40}$/;

export interface NormalizeOptions {
  detailLevel: NotifyDetailLevel;
  workspaceName?: string | null;
  assistantPreview?: string | null;
  now?: Date;
}

function truncateText(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }
  if (maxLength <= 1) {
    return value.slice(0, maxLength);
  }
  return `${value.slice(0, maxLength - 1)}…`;
}

/**
 * Redacts potential secrets, URL query parameters, and absolute filesystem paths,
 * then collapses whitespace and truncates to a short single-line string.
 */
export function sanitizeShortText(
  raw: string | null | undefined,
  maxLength = MAX_SUMMARY_LENGTH,
): string | undefined {
  if (typeof raw !== "string") {
    return undefined;
  }

  let text = raw.replace(/[\r\n\t\x00-\x1f\x7f]+/g, " ").trim();
  if (!text) {
    return undefined;
  }

  // Redact common bearer tokens, key/value secret assignments, and known token formats.
  text = text.replace(/\bBearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [redacted]");
  text = text.replace(
    /\b(api[_-]?key|access[_-]?token|refresh[_-]?token|token|secret|password|passwd|authorization|cookie)\s*[:=]\s*[^\s,;]+/gi,
    "$1=[redacted]",
  );
  text = text.replace(
    /\b(?:sk-[A-Za-z0-9_-]{8,}|gh[pousr]_[A-Za-z0-9_]{8,}|xox[baprs]-[A-Za-z0-9-]{8,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}(?:\.[A-Za-z0-9_-]+)?)\b/g,
    "[redacted]",
  );

  // Strip URL query strings to avoid leaking signed tokens or session parameters.
  text = text.replace(/(https?:\/\/[^\s?#]+)\?[^\s#]+/gi, "$1?[redacted]");

  // Strip Windows and Unix absolute paths to avoid leaking personal directory structure.
  text = text.replace(/[A-Za-z]:\\[^\s"'`]+/g, "[path]");
  text = text.replace(
    /(?:^|[\s([{"'`])(\/(?:Users|home|root|etc|var|opt|tmp|mnt|Volumes)\/[^\s"'`\])},;]+)/g,
    (match, pathPart: string) => match.replace(pathPart, "[path]"),
  );

  text = text.replace(/\s+/g, " ").trim();
  if (!text) {
    return undefined;
  }

  return truncateText(text, maxLength);
}

/**
 * Converts a raw assistant markdown reply into a clean, readable, secret-redacted preview
 * suitable for OS toast notifications (similar to Paseo's native finished notification).
 */
export function sanitizeAssistantPreview(
  raw: string | null | undefined,
  maxLength = MAX_SUMMARY_LENGTH,
): string | undefined {
  if (typeof raw !== "string") {
    return undefined;
  }

  let text = raw;
  // Remove fenced code blocks completely so code never leaks into notifications.
  text = text.replace(/```[\s\S]*?```/g, " [代码] ");
  // Convert markdown links [label](url) to just label.
  text = text.replace(/\[([^\]]+)\]\((?:https?:\/\/|file:\/\/|[^)\s]+)\)/g, "$1");
  // Strip common markdown heading/quote/list/emphasis markers.
  text = text.replace(/^[ \t]*(?:#{1,6}\s+|>\s+|[-*+]\s+)/gm, "");
  text = text.replace(/[*_`~]+/g, "");

  return sanitizeShortText(text, maxLength);
}

/**
 * Extracts only the final folder segment from a workspace path so personal paths never leak.
 */
export function extractWorkspaceBasename(cwd: string | null | undefined): string {
  if (typeof cwd !== "string") {
    return DEFAULT_WORKSPACE_TITLE;
  }

  const trimmed = cwd.trim().replace(/[\\/]+$/, "");
  if (!trimmed) {
    return DEFAULT_WORKSPACE_TITLE;
  }

  const segments = trimmed.split(/[\\/]+/).filter(Boolean);
  const last = segments[segments.length - 1];
  if (!last || /^[A-Za-z]:$/.test(last)) {
    return DEFAULT_WORKSPACE_TITLE;
  }

  return sanitizeShortText(last, MAX_WORKSPACE_TITLE_LENGTH) ?? DEFAULT_WORKSPACE_TITLE;
}

export function resolveWorkspaceTitle(
  agent: Pick<PluginHookAgent, "cwd">,
  workspaceName?: string | null,
): string {
  const safeName = sanitizeShortText(workspaceName, MAX_WORKSPACE_TITLE_LENGTH);
  if (safeName) {
    return safeName;
  }
  return extractWorkspaceBasename(agent.cwd);
}

export function resolveAgentTitle(
  title: string | null | undefined,
  workspaceTitle?: string | null,
): string {
  const safeTitle = sanitizeShortText(title, MAX_AGENT_TITLE_LENGTH);
  if (safeTitle) {
    return safeTitle;
  }
  const safeWorkspace = sanitizeShortText(workspaceTitle, MAX_AGENT_TITLE_LENGTH);
  if (safeWorkspace && safeWorkspace !== DEFAULT_WORKSPACE_TITLE) {
    return safeWorkspace;
  }
  return DEFAULT_AGENT_TITLE;
}

function severityForKind(kind: NotifyEventKind): NotifySeverity {
  switch (kind) {
    case "completed":
      return "info";
    case "canceled":
    case "permission_waiting":
      return "warning";
    case "failed":
      return "error";
  }
}

function buildTurnSummary(
  outcome: PluginHookEvents["agent.turn.after"]["outcome"],
  assistantPreview?: string | null,
): string | undefined {
  if (outcome.kind === "completed") {
    return sanitizeAssistantPreview(assistantPreview, MAX_SUMMARY_LENGTH);
  }

  if (outcome.kind === "failed") {
    const code = sanitizeShortText(outcome.error.code, 32);
    const message = sanitizeShortText(outcome.error.message, MAX_SUMMARY_LENGTH);
    if (code && message && !message.includes(code)) {
      return truncateText(`${code}: ${message}`, MAX_SUMMARY_LENGTH);
    }
    return code ?? message;
  }

  if (outcome.kind === "canceled") {
    return sanitizeShortText(outcome.reason, MAX_SUMMARY_LENGTH);
  }

  return undefined;
}

function buildPermissionSummary(
  request: PluginHookEvents["agent.permission.before"]["request"],
): string {
  const kindLabel = PERMISSION_KIND_LABELS[request.kind] ?? PERMISSION_KIND_LABELS.other;
  const rawName = typeof request.name === "string" ? request.name.trim() : "";
  if (rawName && SAFE_TOOL_NAME_PATTERN.test(rawName)) {
    return truncateText(`${kindLabel}（${rawName}）`, MAX_SUMMARY_LENGTH);
  }
  return kindLabel;
}

export function normalizeTurnAfterEvent(
  payload: PluginHookEvents["agent.turn.after"],
  options: NormalizeOptions,
): NormalizedNotifyEvent {
  const now = options.now ?? new Date();
  const kind: NotifyEventKind = payload.outcome.kind;
  const turnSegment =
    payload.turnId && payload.turnId.trim().length > 0
      ? payload.turnId.trim()
      : `noturn-${Math.floor(now.getTime() / NO_TURN_BUCKET_MS)}`;

  const summary =
    options.detailLevel === "summary"
      ? buildTurnSummary(payload.outcome, options.assistantPreview)
      : undefined;
  const workspaceTitle = resolveWorkspaceTitle(payload.agent, options.workspaceName);

  return normalizedNotifyEventSchema.parse({
    eventId: `turn:${payload.agent.id}:${turnSegment}:${kind}`,
    kind,
    agentId: payload.agent.id,
    workspaceId: payload.agent.workspaceId,
    workspaceTitle,
    agentTitle: resolveAgentTitle(payload.agent.title, workspaceTitle),
    occurredAt: now.toISOString(),
    severity: severityForKind(kind),
    ...(summary ? { summary } : {}),
  });
}

export function normalizePermissionBeforeEvent(
  payload: PluginHookEvents["agent.permission.before"],
  options: NormalizeOptions,
): NormalizedNotifyEvent {
  const now = options.now ?? new Date();
  const requestId =
    payload.request.id && payload.request.id.trim().length > 0
      ? payload.request.id.trim()
      : `req-${Math.floor(now.getTime() / NO_TURN_BUCKET_MS)}`;

  const summary =
    options.detailLevel === "summary" ? buildPermissionSummary(payload.request) : undefined;
  const workspaceTitle = resolveWorkspaceTitle(payload.agent, options.workspaceName);

  return normalizedNotifyEventSchema.parse({
    eventId: `perm:${payload.agent.id}:${requestId}`,
    kind: "permission_waiting",
    agentId: payload.agent.id,
    workspaceId: payload.agent.workspaceId,
    workspaceTitle,
    agentTitle: resolveAgentTitle(payload.agent.title, workspaceTitle),
    occurredAt: now.toISOString(),
    severity: severityForKind("permission_waiting"),
    ...(summary ? { summary } : {}),
  });
}
