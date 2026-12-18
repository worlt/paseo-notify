import {
  type PluginScreenProps,
  useRpc,
  useSettings,
  useSubscription,
} from "@getpaseo/plugin/client";
import { Loading, ScrollView } from "@getpaseo/plugin/client/ui";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { NotifyEventKind } from "../shared/events";
import {
  type NotifyDeliveryStatus,
  type NotifyHistoryEntry,
  type NotifyHistorySnapshot,
  clearNotifyHistoryRpc,
  listNotifyHistoryRpc,
  notifyHistorySubscription,
} from "../shared/history";
import { notifySettings } from "../shared/settings";
import { notifyText, useNotifyLocale } from "./locale";

function formatDisplayTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export function NotificationsScreen({
  theme,
  layout,
  navigation,
}: PluginScreenProps) {
  const settings = useSettings(notifySettings);
  const locale = useNotifyLocale();
  const listHistory = useRpc(listNotifyHistoryRpc);
  const clearHistory = useRpc(clearNotifyHistoryRpc);

  const [items, setItems] = useState<NotifyHistoryEntry[]>([]);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const subscriptionInput = useMemo(() => ({}), []);

  const handleSnapshot = useCallback((snapshot: NotifyHistorySnapshot) => {
    setItems(snapshot.items);
    setInitialLoaded(true);
    setErrorText(null);
  }, []);

  const subscriptionState = useSubscription(
    notifyHistorySubscription,
    subscriptionInput,
    handleSnapshot
  );

  useEffect(() => {
    let active = true;
    void listHistory({})
      .then((snapshot) => {
        if (!active) {
          return;
        }
        setItems(snapshot.items);
        setInitialLoaded(true);
      })
      .catch(() => {
        if (!active) {
          return;
        }
        setInitialLoaded(true);
        setErrorText(
          notifyText(
            locale,
            "无法加载本地通知历史，请稍后重试。",
            "Could not load notification history. Try again."
          )
        );
      });

    return () => {
      active = false;
    };
  }, [listHistory, locale]);

  const handleClear = useCallback(() => {
    if (clearing) {
      return;
    }
    setClearing(true);
    setErrorText(null);
    void clearHistory({})
      .then(() => {
        setItems([]);
      })
      .catch(() => {
        setErrorText(
          notifyText(
            locale,
            "清空通知历史失败。",
            "Could not clear notification history."
          )
        );
      })
      .finally(() => {
        setClearing(false);
      });
  }, [clearHistory, clearing, locale]);

  const styles = useMemo(
    () => ({
      root: {
        flex: 1,
        backgroundColor: theme.colors.surface0,
      },
      content: {
        padding: layout.compact ? 16 : 24,
        gap: 12,
      },
      headerCard: {
        padding: 16,
        borderRadius: 10,
        backgroundColor: theme.colors.surface1,
        borderWidth: 1,
        borderColor: theme.colors.border,
        gap: 8,
      },
      headerRow: {
        flexDirection: "row" as const,
        alignItems: "center" as const,
        justifyContent: "space-between" as const,
        gap: 12,
      },
      title: {
        color: theme.colors.foreground,
        fontSize: layout.compact ? 16 : 18,
        fontWeight: "600" as const,
      },
      body: {
        color: theme.colors.foregroundMuted,
        fontSize: 13,
        lineHeight: 19,
      },
      clearButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: theme.colors.surface2,
        borderWidth: 1,
        borderColor: theme.colors.border,
      },
      clearButtonText: {
        color: theme.colors.foreground,
        fontSize: 12,
        fontWeight: "500" as const,
      },
      errorBanner: {
        padding: 12,
        borderRadius: 8,
        backgroundColor: theme.colors.surface1,
        borderWidth: 1,
        borderColor: theme.colors.statusDanger,
      },
      errorText: {
        color: theme.colors.statusDanger,
        fontSize: 13,
      },
      itemCard: {
        padding: 14,
        borderRadius: 10,
        backgroundColor: theme.colors.surface1,
        borderWidth: 1,
        borderColor: theme.colors.border,
        gap: 6,
      },
      itemTopRow: {
        flexDirection: "row" as const,
        alignItems: "center" as const,
        justifyContent: "space-between" as const,
        gap: 8,
      },
      itemKind: {
        fontSize: 13,
        fontWeight: "600" as const,
      },
      itemTime: {
        color: theme.colors.foregroundMuted,
        fontSize: 12,
      },
      itemTitle: {
        color: theme.colors.foreground,
        fontSize: 14,
        fontWeight: "500" as const,
      },
      itemMeta: {
        color: theme.colors.foregroundMuted,
        fontSize: 12,
        lineHeight: 18,
      },
      itemSummary: {
        color: theme.colors.foreground,
        fontSize: 12,
        lineHeight: 18,
      },
      emptyCard: {
        padding: 20,
        borderRadius: 10,
        backgroundColor: theme.colors.surface1,
        borderWidth: 1,
        borderColor: theme.colors.border,
      },
    }),
    [theme, layout.compact]
  );

  const kindColor = useCallback(
    (kind: NotifyEventKind) => {
      switch (kind) {
        case "completed":
          return theme.colors.statusSuccess;
        case "failed":
          return theme.colors.statusDanger;
        case "canceled":
        case "permission_waiting":
          return theme.colors.statusWarning;
      }
    },
    [theme.colors]
  );

  const historyStatusText =
    settings.status === "ready"
      ? settings.values.historyEnabled
        ? notifyText(
            locale,
            `本地通知历史已开启（内存保留最近 100 条精简记录，当前 ${items.length} 条）。`,
            `Notification history is on. Up to 100 compact entries are kept in memory. ${items.length} currently stored.`
          )
        : notifyText(
            locale,
            "本地通知历史当前已关闭，可在 Settings → Plugins → Paseo Notify 中重新开启。",
            "Notification history is off. You can turn it on in Settings → Plugins → Paseo Notify."
          )
      : notifyText(
          locale,
          "正在读取通知设置…",
          "Loading notification settings…"
        );

  const kindLabels: Record<NotifyEventKind, string> = {
    completed: notifyText(locale, "任务完成", "Task completed"),
    failed: notifyText(locale, "任务失败", "Task failed"),
    canceled: notifyText(locale, "任务已取消", "Task canceled"),
    permission_waiting: notifyText(
      locale,
      "等待权限确认",
      "Waiting for permission"
    ),
  };
  const deliveryStatusLabels: Record<NotifyDeliveryStatus, string> = {
    sent: notifyText(locale, "已发送", "Sent"),
    native_delegated: notifyText(
      locale,
      "由 Paseo 处理（仅记录）",
      "Handled by Paseo (recorded only)"
    ),
    focus_unknown: notifyText(
      locale,
      "焦点未确认（仅记录）",
      "Focus unknown (recorded only)"
    ),
    deduplicated: notifyText(locale, "已去重", "Duplicate suppressed"),
    rate_limited: notifyText(locale, "已限流", "Rate limited"),
    suppressed: notifyText(locale, "聚焦抑制", "Suppressed while focused"),
    failed: notifyText(locale, "发送失败", "Failed to send"),
  };

  if (!initialLoaded && subscriptionState.status === "connecting") {
    return (
      <View style={styles.root}>
        <Loading />
      </View>
    );
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.headerCard}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>
            {notifyText(
              locale,
              "Paseo Notify 通知记录",
              "Paseo Notify history"
            )}
          </Text>
          {items.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={notifyText(
                locale,
                "清空通知历史",
                "Clear notification history"
              )}
              disabled={clearing}
              onPress={handleClear}
              style={styles.clearButton}
            >
              <Text style={styles.clearButtonText}>
                {clearing
                  ? notifyText(locale, "清空中…", "Clearing…")
                  : notifyText(locale, "清空记录", "Clear history")}
              </Text>
            </Pressable>
          ) : null}
        </View>
        <Text style={styles.body}>{historyStatusText}</Text>
      </View>

      {errorText ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{errorText}</Text>
        </View>
      ) : null}

      {items.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.body}>
            {notifyText(
              locale,
              "暂无通知记录。当 Agent 完成、失败、取消或等待权限确认时，符合开关条件的精简提醒会显示在这里。",
              "No notifications yet. Compact alerts appear here when an Agent completes, fails, is canceled, or waits for permission, if enabled."
            )}
          </Text>
        </View>
      ) : (
        items.map((entry) => {
          const canOpenAgent = typeof navigation?.openAgent === "function";
          const statusLabel = deliveryStatusLabels[entry.deliveryStatus];
          const showWorkspaceInMeta =
            entry.event.workspaceTitle !== entry.event.agentTitle &&
            entry.event.workspaceTitle !== "未命名工作区";
          const metaParts = [
            ...(showWorkspaceInMeta
              ? [
                  notifyText(
                    locale,
                    `工作区：${entry.event.workspaceTitle}`,
                    `Workspace: ${entry.event.workspaceTitle}`
                  ),
                ]
              : []),
            notifyText(
              locale,
              `状态：${statusLabel}`,
              `Status: ${statusLabel}`
            ),
          ];

          return (
            <Pressable
              key={`${entry.event.eventId}:${entry.recordedAt}`}
              accessibilityRole={canOpenAgent ? "button" : undefined}
              disabled={!canOpenAgent}
              onPress={() => {
                navigation?.openAgent({
                  agentId: entry.event.agentId,
                  focusHost: true,
                });
              }}
              style={styles.itemCard}
            >
              <View style={styles.itemTopRow}>
                <Text
                  style={[
                    styles.itemKind,
                    { color: kindColor(entry.event.kind) },
                  ]}
                >
                  {kindLabels[entry.event.kind]}
                </Text>
                <Text style={styles.itemTime}>
                  {formatDisplayTime(entry.event.occurredAt)}
                </Text>
              </View>
              <Text style={styles.itemTitle}>{entry.event.agentTitle}</Text>
              {entry.event.summary ? (
                <Text style={styles.itemSummary}>{entry.event.summary}</Text>
              ) : null}
              <Text style={styles.itemMeta}>{metaParts.join(" · ")}</Text>
            </Pressable>
          );
        })
      )}
    </ScrollView>
  );
}
