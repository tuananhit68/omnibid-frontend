export interface ChatDockState {
  /** Thứ tự cũ nhất -> mới nhất theo thời điểm mở / focus */
  expandedIds: number[];
  /** Danh sách đơn đã thu nhỏ thành bong bóng (không trùng expandedIds) */
  minimizedIds: number[];
}

export const INITIAL_CHAT_DOCK_STATE: ChatDockState = {
  expandedIds: [],
  minimizedIds: [],
};

export type ChatDockAction =
  | { type: "open"; orderId: number; maxExpanded: number }
  | { type: "minimize"; orderId: number }
  | { type: "close"; orderId: number }
  | { type: "enforce_limit"; maxExpanded: number }
  | { type: "hydrate"; state: ChatDockState }
  | { type: "reset" };

const STORAGE_KEY = "omnibid_chat_dock_v1";

interface PersistedDock {
  userId: number;
  expandedIds: number[];
  minimizedIds: number[];
}

function sanitizeIds(ids: unknown): number[] {
  if (!Array.isArray(ids)) return [];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const val of ids) {
    if (typeof val === "number" && Number.isInteger(val) && val > 0 && !seen.has(val)) {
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
      const { orderId } = action;
      const limit = Math.max(1, Math.floor(action.maxExpanded));

      // Nếu đã nằm trong expandedIds → đưa về cuối (mới focus gần nhất)
      if (state.expandedIds.includes(orderId)) {
        const nextExpanded = [
          ...state.expandedIds.filter((id) => id !== orderId),
          orderId,
        ];
        return {
          expandedIds: nextExpanded,
          minimizedIds: state.minimizedIds.filter((id) => id !== orderId),
        };
      }

      // Nếu đang thu nhỏ hoặc mở mới: bỏ khỏi minimizedIds, nếu đủ hạn mức thì đẩy cửa sổ cũ nhất sang minimizedIds
      const nextMinimized = state.minimizedIds.filter((id) => id !== orderId);
      const nextExpanded = [...state.expandedIds];

      while (nextExpanded.length >= limit) {
        const oldest = nextExpanded.shift();
        if (oldest !== undefined && oldest !== orderId) {
          nextMinimized.unshift(oldest);
        }
      }

      nextExpanded.push(orderId);
      return {
        expandedIds: nextExpanded,
        minimizedIds: nextMinimized,
      };
    }

    case "minimize": {
      const { orderId } = action;
      if (!state.expandedIds.includes(orderId)) {
        return state;
      }
      return {
        expandedIds: state.expandedIds.filter((id) => id !== orderId),
        minimizedIds: [
          orderId,
          ...state.minimizedIds.filter((id) => id !== orderId),
        ],
      };
    }

    case "close": {
      const { orderId } = action;
      if (
        !state.expandedIds.includes(orderId) &&
        !state.minimizedIds.includes(orderId)
      ) {
        return state;
      }
      return {
        expandedIds: state.expandedIds.filter((id) => id !== orderId),
        minimizedIds: state.minimizedIds.filter((id) => id !== orderId),
      };
    }

    case "enforce_limit": {
      const limit = Math.max(1, Math.floor(action.maxExpanded));
      if (state.expandedIds.length <= limit) {
        return state;
      }
      const overflowCount = state.expandedIds.length - limit;
      const overflow = state.expandedIds.slice(0, overflowCount);
      const kept = state.expandedIds.slice(overflowCount);
      const nextMinimized = [
        ...overflow.reverse(),
        ...state.minimizedIds.filter((id) => !overflow.includes(id)),
      ];
      return {
        expandedIds: kept,
        minimizedIds: nextMinimized,
      };
    }

    case "hydrate": {
      const expandedIds = sanitizeIds(action.state.expandedIds);
      const expandedSet = new Set(expandedIds);
      const minimizedIds = sanitizeIds(action.state.minimizedIds).filter(
        (id) => !expandedSet.has(id)
      );
      return { expandedIds, minimizedIds };
    }

    case "reset":
      return INITIAL_CHAT_DOCK_STATE;
  }
}

export function loadPersistedDockState(userId: number): ChatDockState {
  if (typeof window === "undefined") return INITIAL_CHAT_DOCK_STATE;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_CHAT_DOCK_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedDock>;
    if (parsed.userId !== userId) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return INITIAL_CHAT_DOCK_STATE;
    }
    const expandedIds = sanitizeIds(parsed.expandedIds);
    const expandedSet = new Set(expandedIds);
    const minimizedIds = sanitizeIds(parsed.minimizedIds).filter(
      (id) => !expandedSet.has(id)
    );
    return { expandedIds, minimizedIds };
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
    const payload: PersistedDock = {
      userId,
      expandedIds: state.expandedIds,
      minimizedIds: state.minimizedIds,
    };
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Bỏ qua lỗi quota / private browsing
  }
}

export function clearPersistedDockState(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
