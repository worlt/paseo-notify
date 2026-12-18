import type { PluginCleanup } from "@getpaseo/plugin";

export type CleanupTask = () => void | Promise<void>;

export interface CleanupRegistry {
  add(cleanup: PluginCleanup): void;
  dispose(): Promise<void>;
}

/**
 * Tracks plugin disposers and runs them in reverse registration order on unload/disable/reload.
 * Errors from individual disposers are isolated so remaining resources still clean up cleanly.
 */
export function createCleanupRegistry(): CleanupRegistry {
  const tasks: CleanupTask[] = [];
  let disposed = false;

  return {
    add(cleanup: PluginCleanup) {
      if (typeof cleanup !== "function") {
        return;
      }
      if (disposed) {
        void Promise.resolve(cleanup()).catch(() => {});
        return;
      }
      tasks.push(cleanup);
    },

    async dispose() {
      if (disposed) {
        return;
      }
      disposed = true;

      const pending = tasks.splice(0, tasks.length).reverse();
      for (const task of pending) {
        try {
          await task();
        } catch (error) {
          console.error("[paseo-notify] cleanup task failed", error);
        }
      }
    },
  };
}
