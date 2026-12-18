import type { NotifyHistoryEntry, NotifyHistorySnapshot } from "../shared/history";

const DEFAULT_MAX_HISTORY_ENTRIES = 100;

export type NotifyHistoryListener = (snapshot: NotifyHistorySnapshot) => void;

export interface NotifyHistoryStore {
  record(entry: NotifyHistoryEntry): void;
  list(): NotifyHistoryEntry[];
  clear(): number;
  subscribe(listener: NotifyHistoryListener): () => void;
  dispose(): void;
}

/**
 * Bounded in-memory local notification history store.
 * Keeps only data-minimized entries and leaves no stray files on disk after uninstall.
 */
export function createNotifyHistoryStore(
  options: { maxEntries?: number } = {},
): NotifyHistoryStore {
  const maxEntries = Math.max(1, options.maxEntries ?? DEFAULT_MAX_HISTORY_ENTRIES);
  let entries: NotifyHistoryEntry[] = [];
  const listeners = new Set<NotifyHistoryListener>();

  function emit(): void {
    const snapshot: NotifyHistorySnapshot = { items: [...entries] };
    for (const listener of listeners) {
      try {
        listener(snapshot);
      } catch {
        // Isolate subscriber errors so recording and other subscribers stay unaffected.
      }
    }
  }

  return {
    record(entry: NotifyHistoryEntry): void {
      entries = [entry, ...entries].slice(0, maxEntries);
      emit();
    },

    list(): NotifyHistoryEntry[] {
      return [...entries];
    },

    clear(): number {
      const count = entries.length;
      if (count === 0) {
        return 0;
      }
      entries = [];
      emit();
      return count;
    },

    subscribe(listener: NotifyHistoryListener): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    dispose(): void {
      listeners.clear();
      entries = [];
    },
  };
}
