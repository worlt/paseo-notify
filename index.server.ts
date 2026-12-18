import type { PluginServerContext } from "@getpaseo/plugin/server";
import { createEventDeduplicator } from "./server/dedupe";
import { createDesktopNotificationDispatcher } from "./server/dispatcher";
import { createNotifyHistoryStore } from "./server/history";
import { registerNotifyHooks } from "./server/hooks";
import { createCleanupRegistry } from "./server/lifecycle";
import { createFocusTracker } from "./server/native-tracker";
import { createSettingsStore } from "./server/settings";
import {
  clearNotifyHistoryRpc,
  listNotifyHistoryRpc,
  notifyHistorySubscription,
  focusQuerySubscription,
  reportFocusRpc,
} from "./shared/history";
import { notifySettings } from "./shared/settings";

export default function contribute(server: PluginServerContext) {
  const cleanup = createCleanupRegistry();

  const settingsHandle = server.registerSettings(notifySettings);
  const settingsStore = createSettingsStore(settingsHandle);
  cleanup.add(() => settingsStore.dispose());

  const historyStore = createNotifyHistoryStore();
  cleanup.add(() => historyStore.dispose());

  const deduplicator = createEventDeduplicator();
  cleanup.add(() => deduplicator.clear());

  const focusTracker = createFocusTracker();
  cleanup.add(() => focusTracker.clear());

  const dispatcher = createDesktopNotificationDispatcher({
    notifications: server.notifications,
    historyStore,
  });

  server.handle(listNotifyHistoryRpc, async () => ({
    items: historyStore.list(),
  }));

  server.handle(clearNotifyHistoryRpc, async () => ({
    cleared: historyStore.clear(),
  }));

  server.handle(focusQuerySubscription, (_input, context) => {
    focusTracker.subscribe(context);
  });
  server.handle(reportFocusRpc, ({ queryId, focused }) => ({
    accepted: focusTracker.report(queryId, focused),
  }));

  // Keep subscription handler synchronous so the stream stays open until `context.signal` aborts.
  server.handle(notifyHistorySubscription, (_input, context) => {
    if (context.signal.aborted) {
      return;
    }

    const pushSafe = (items = historyStore.list()) => {
      if (context.signal.aborted) {
        return;
      }
      void context.push({ items }).catch(() => {
        // Ignore push errors when the client disconnects mid-stream.
      });
    };

    pushSafe();

    const unsubscribe = historyStore.subscribe((snapshot) => {
      pushSafe(snapshot.items);
    });

    context.signal.addEventListener(
      "abort",
      () => {
        unsubscribe();
      },
      { once: true },
    );
  });

  const stopHooks = registerNotifyHooks({
    server,
    settingsStore,
    deduplicator,
    dispatcher,
    focusTracker,
  });
  cleanup.add(stopHooks);

  return async () => {
    await cleanup.dispose();
  };
}
