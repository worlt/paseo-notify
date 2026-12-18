const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_ENTRIES = 500;
const MAX_NOTIFICATION_KEY_LENGTH = 128;

export interface EventDeduplicatorOptions {
  windowMs?: number;
  maxEntries?: number;
  now?: () => number;
}

export interface EventDeduplicator {
  shouldDrop(rawKey: string): boolean;
  clear(): void;
  size(): number;
}

function stableHashHex(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/**
 * Ensures the deduplication key fits Paseo's 1..128 character limit while staying deterministic.
 */
export function toNotificationKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    return "paseo-notify:empty";
  }
  if (trimmed.length <= MAX_NOTIFICATION_KEY_LENGTH) {
    return trimmed;
  }
  const hash = stableHashHex(trimmed);
  const prefixLength = MAX_NOTIFICATION_KEY_LENGTH - hash.length - 1;
  return `${trimmed.slice(0, prefixLength)}:${hash}`;
}

/**
 * Local sliding-window deduplicator to avoid duplicate notifications and history rows
 * when overlapping or repeated lifecycle hook events arrive.
 */
export function createEventDeduplicator(
  options: EventDeduplicatorOptions = {},
): EventDeduplicator {
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES;
  const now = options.now ?? (() => Date.now());
  const seen = new Map<string, number>();

  function prune(currentMs: number): void {
    for (const [key, timestamp] of seen) {
      if (currentMs - timestamp >= windowMs) {
        seen.delete(key);
      }
    }
    while (seen.size > maxEntries) {
      const oldestKey = seen.keys().next().value;
      if (oldestKey === undefined) {
        break;
      }
      seen.delete(oldestKey);
    }
  }

  return {
    shouldDrop(rawKey: string): boolean {
      const key = toNotificationKey(rawKey);
      const currentMs = now();
      prune(currentMs);

      const previous = seen.get(key);
      if (previous !== undefined && currentMs - previous < windowMs) {
        return true;
      }

      seen.set(key, currentMs);
      if (seen.size > maxEntries) {
        prune(currentMs);
      }
      return false;
    },

    clear(): void {
      seen.clear();
    },

    size(): number {
      return seen.size;
    },
  };
}
