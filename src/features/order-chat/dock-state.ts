export type ChatThreadKey = `order:${number}` | `support:${number}`;

export type ParsedChatThreadKey =
  | { kind: "order"; orderId: number }
  | { kind: "support"; userId: number };

export interface ChatDockState {
  /** Thứ tự cũ nhất -> mới nhất theo thời điểm mở / focus */
  expandedKeys: ChatThreadKey[];
  /** Danh sách luồng đã thu nhỏ thành bong bóng (không trùng expandedKeys) */
  minimizedKeys: ChatThreadKey[];
}

export const INITIAL_CHAT_DOCK_STATE: ChatDockState = {
  expandedKeys: [],
  minimizedKeys: [],
};

export interface MinimizedSplitResult<T = ChatThreadKey> {
  visibleKeys: T[];
  overflowKeys: T[];
  overflowCount: number;
}

export type ChatDockAction =
  | { type: "open"; key: ChatThreadKey; maxExpanded: number }
  | { type: "minimize"; key: ChatThreadKey }
  | { type: "close"; key: ChatThreadKey }
  | { type: "clear_minimized" }
  | { type: "enforce_limit"; maxExpanded: number }
  | { type: "hydrate"; state: ChatDockState }
  | { type: "reset" };

export function splitMinimizedChats<T>(
  minimizedIds: readonly T[],
  maxVisible: number
): MinimizedSplitResult<T> {
  const limit = Math.max(0, Math.floor(maxVisible));
  const visibleKeys = minimizedIds.slice(0, limit);
  const overflowKeys = minimizedIds.slice(limit);
  return {
    visibleKeys,
    overflowKeys,
    overflowCount: overflowKeys.length,
  };
}

export function clearMinimized(state: ChatDockState): ChatDockState {
  if (state.minimizedKeys.length === 0) return state;
  return {
    ...state,
    minimizedKeys: [],
  };
}

const THREAD_KEY_RE = /^(order|support):(\d+)$/;

export function makeOrderChatKey(orderId: number): ChatThreadKey {
  return `order:${orderId}`;
}

export function makeSupportChatKey(userId: number): ChatThreadKey {
  return `support:${userId}`;
}

export function parseChatThreadKey(key: string): ParsedChatThreadKey | null {
  const match = key.match(THREAD_KEY_RE);
  if (!match) return null;
  const id = Number(match[2]);
  if (!Number.isInteger(id) || id <= 0) return null;
  return match[1] === "order"
    ? { kind: "order", orderId: id }
    : { kind: "support", userId: id };
}

export function isValidChatThreadKey(value: unknown): value is ChatThreadKey {
  return typeof value === "string" && parseChatThreadKey(value) !== null;
}

function sanitizeKeys(keys: unknown): ChatThreadKey[] {
  if (!Array.isArray(keys)) return [];
  const seen = new Set<ChatThreadKey>();
  const out: ChatThreadKey[] = [];
  for (const val of keys) {
    if (isValidChatThreadKey(val) && !seen.has(val)) {
      seen.add(val);
      out.push(val);
    }
  }
  return out;
}

export function chatDockReducer(
  state: ChatDockState,
  action: ChatDockAction
): ChatDockState {
  switch (action.type) {
    case "open": {
      const { key } = action;
      const limit = Math.max(1, Math.floor(action.maxExpanded));

      if (state.expandedKeys.includes(key)) {
        const nextExpanded = [
          ...state.expandedKeys.filter((k) => k !== key),
          key,
        ];
        return {
          expandedKeys: nextExpanded,
          minimizedKeys: state.minimizedKeys.filter((k) => k !== key),
        };
      }

      const nextMinimized = state.minimizedKeys.filter((k) => k !== key);
      const nextExpanded = [...state.expandedKeys];

      while (nextExpanded.length >= limit) {
        const oldest = nextExpanded.shift();
        if (oldest !== undefined && oldest !== key) {
          nextMinimized.unshift(oldest);
        }
      }

      nextExpanded.push(key);
      return {
        expandedKeys: nextExpanded,
        minimizedKeys: nextMinimized,
      };
    }

    case "minimize": {
      const { key } = action;
      if (!state.expandedKeys.includes(key)) {
        return state;
      }
      return {
        expandedKeys: state.expandedKeys.filter((k) => k !== key),
        minimizedKeys: [
          key,
          ...state.minimizedKeys.filter((k) => k !== key),
        ],
      };
    }

    case "close": {
      const { key } = action;
      if (
        !state.expandedKeys.includes(key) &&
        !state.minimizedKeys.includes(key)
      ) {
        return state;
      }
      return {
        expandedKeys: state.expandedKeys.filter((k) => k !== key),
        minimizedKeys: state.minimizedKeys.filter((k) => k !== key),
      };
    }

    case "clear_minimized":
      return clearMinimized(state);

    case "enforce_limit": {
      const limit = Math.max(1, Math.floor(action.maxExpanded));
      if (state.expandedKeys.length <= limit) {
        return state;
      }
      const overflowCount = state.expandedKeys.length - limit;
      const overflow = state.expandedKeys.slice(0, overflowCount);
      const kept = state.expandedKeys.slice(overflowCount);
      const nextMinimized = [
        ...overflow.reverse(),
        ...state.minimizedKeys.filter((k) => !overflow.includes(k)),
      ];
      return {
        expandedKeys: kept,
        minimizedKeys: nextMinimized,
      };
    }

    case "hydrate": {
      const expandedKeys = sanitizeKeys(action.state.expandedKeys);
      const expandedSet = new Set(expandedKeys);
      const minimizedKeys = sanitizeKeys(action.state.minimizedKeys).filter(
        (k) => !expandedSet.has(k)
      );
      return { expandedKeys, minimizedKeys };
    }

    case "reset":
      return INITIAL_CHAT_DOCK_STATE;
  }
}

function storageKeyForUser(userId: number): string {
  return `omnibid_chat_dock_v2_${userId}`;
}

export function loadPersistedDockState(userId: number): ChatDockState {
  if (typeof window === "undefined") return INITIAL_CHAT_DOCK_STATE;
  try {
    const raw = window.sessionStorage.getItem(storageKeyForUser(userId));
    if (!raw) return INITIAL_CHAT_DOCK_STATE;
    const parsed = JSON.parse(raw) as Partial<ChatDockState>;
    const expandedKeys = sanitizeKeys(parsed.expandedKeys);
    const expandedSet = new Set(expandedKeys);
    const minimizedKeys = sanitizeKeys(parsed.minimizedKeys).filter(
      (k) => !expandedSet.has(k)
    );
    return { expandedKeys, minimizedKeys };
  } catch {
    return INITIAL_CHAT_DOCK_STATE;
  }
}

export function savePersistedDockState(
  userId: number,
  state: ChatDockState
): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      storageKeyForUser(userId),
      JSON.stringify(state)
    );
  } catch {
    // Bỏ qua lỗi quota / private browsing
  }
}

export function clearPersistedDockState(userId?: number | null): void {
  if (typeof window === "undefined") return;
  try {
    if (userId != null) {
      window.sessionStorage.removeItem(storageKeyForUser(userId));
    } else {
      const toRemove: string[] = [];
      for (let i = 0; i < window.sessionStorage.length; i++) {
        const k = window.sessionStorage.key(i);
        if (k && k.startsWith("omnibid_chat_dock_")) {
          toRemove.push(k);
        }
      }
      toRemove.forEach((k) => window.sessionStorage.removeItem(k));
    }
  } catch {
    // ignore
  }
}
