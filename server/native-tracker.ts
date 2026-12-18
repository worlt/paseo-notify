type Focus = boolean | null;
interface Subscriber {
  signal: AbortSignal;
  push(query: { queryId: string; agentId: string }): Promise<void>;
}

// Silence is not proof of focus. Never reuse an answer across events or clients.
export function createFocusTracker(timeoutMs = 400) {
  const clients = new Set<Subscriber>();
  const pending = new Map<string, (focused: Focus) => void>();
  let sequence = 0;

  function report(queryId: string, focused: Focus): boolean {
    const accept = pending.get(queryId);
    if (!accept) return false;
    pending.delete(queryId);
    accept(focused);
    return true;
  }

  function check(agentId: string, signal: AbortSignal): Promise<Focus> {
    if (signal.aborted || !clients.size) return Promise.resolve(null);
    return new Promise((resolve) => {
      const requests = new Map<string, Subscriber>();
      for (const client of clients) {
        requests.set(String(++sequence), client);
      }
      const finish = (answer: Focus) => {
        clearTimeout(timer);
        signal.removeEventListener("abort", cancel);
        for (const id of requests.keys()) pending.delete(id);
        requests.clear();
        resolve(answer);
      };
      const cancel = () => finish(null);
      const timer = setTimeout(cancel, timeoutMs);
      signal.addEventListener("abort", cancel, { once: true });
      let unknown = false;
      for (const [queryId, client] of requests) {
        pending.set(queryId, (focused) => {
          requests.delete(queryId);
          if (focused) return finish(true);
          if (focused === null) unknown = true;
          if (!requests.size) finish(unknown ? null : false);
        });
        try {
          void client.push({ queryId, agentId }).catch(() => report(queryId, null));
        } catch {
          report(queryId, null);
        }
      }
    });
  }

  return {
    subscribe(client: Subscriber) {
      if (client.signal.aborted) return;
      clients.add(client);
      client.signal.addEventListener("abort", () => clients.delete(client), { once: true });
    },
    check,
    report,
    clear() {
      clients.clear();
      for (const id of pending.keys()) report(id, null);
    },
  };
}

export type FocusTracker = ReturnType<typeof createFocusTracker>;
