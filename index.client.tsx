import type { PluginCleanup } from "@getpaseo/plugin";
import type {
  PluginClientContext,
  PluginSidebarItemProps,
} from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { NotificationsScreen } from "./client/notifications-screen";
import { notifyText, pluginMessages, useNotifyLocale } from "./client/locale";
import { NotifySettingsScreen } from "./client/settings-screen";
import {
  NOTIFY_SCREEN_ID,
  NOTIFY_SETTINGS_SCREEN_ID,
  notifyOpenDataSchema,
} from "./shared/events";
import { AppState } from "react-native";
import { focusQuerySubscription, reportFocusRpc } from "./shared/history";

function isViewingAgent(
  client: PluginClientContext,
  agentId: string
): boolean | null {
  try {
    const state = AppState.currentState;
    if (!state || state === "unknown") return null;
    if (state !== "active") return false;
    // Paseo suppresses its own reminder while the selected agent stays visible.
    // A floating window can take keyboard focus without hiding this page.
    const page = (globalThis as { document?: { visibilityState?: string } })
      .document;
    if (page?.visibilityState === "hidden") return false;

    // Paseo 0.20.3 memoizes the same composer for both selectors. Never read its contents.
    const current = client.composers({ focused: true })[0];
    if (!current) return false;
    const target = client.composers({ agentId })[0];
    return target ? current === target : null;
  } catch {
    return null;
  }
}

function NotificationsSidebarItem({
  currentScreen,
  openScreen,
}: PluginSidebarItemProps) {
  const locale = useNotifyLocale();
  return (
    <SidebarRow
      icon="Bell"
      label={notifyText(locale, "通知记录", "Notification history")}
      active={currentScreen?.screenId === NOTIFY_SCREEN_ID}
      onPress={() => openScreen({ screenId: NOTIFY_SCREEN_ID })}
    />
  );
}

export default function contribute(client: PluginClientContext) {
  const disposers: PluginCleanup[] = [];

  disposers.push(
    client.addSettingsScreen({
      id: NOTIFY_SETTINGS_SCREEN_ID,
      title: "Paseo Notify",
      icon: "Bell",
      Component: NotifySettingsScreen,
    })
  );

  disposers.push(
    client.addScreen({
      id: NOTIFY_SCREEN_ID,
      title: pluginMessages.message("history"),
      Component: NotificationsScreen,
    })
  );

  disposers.push(
    client.addSidebarFooterItem({
      id: "notifications-entry",
      title: pluginMessages.message("history"),
      Component: NotificationsSidebarItem,
    })
  );

  disposers.push(
    client.addCommandCenterItem({
      id: "open-notifications",
      title: pluginMessages.message("openHistory"),
      icon: "Bell",
      context: "global",
      onSelect({ openScreen }) {
        openScreen({ screenId: NOTIFY_SCREEN_ID });
      },
    })
  );

  disposers.push(
    client.onNotificationOpen(({ event, navigation, openScreen }) => {
      const parsed = notifyOpenDataSchema.safeParse(event.data);
      if (parsed.success) {
        navigation.openAgent({
          agentId: parsed.data.agentId,
          focusHost: true,
        });
        return;
      }
      openScreen({ screenId: NOTIFY_SCREEN_ID });
    })
  );

  try {
    const subscription = client.subscribe(
      focusQuerySubscription,
      {},
      ({ queryId, agentId }) => {
        const focused = isViewingAgent(client, agentId);
        void client.rpc(reportFocusRpc, { queryId, focused }).catch(() => {
          // The server bounds the wait if the client disconnects mid-query.
        });
      }
    );
    void subscription.ready.catch(() => {});
    disposers.push(() => subscription.release());
  } catch {
    // Keep history and settings available even if the subscription is unavailable.
  }

  return async () => {
    for (const dispose of disposers.reverse()) {
      if (typeof dispose === "function") {
        try {
          await dispose();
        } catch {
          // Isolate cleanup failures so remaining registrations still release.
        }
      }
    }
  };
}
