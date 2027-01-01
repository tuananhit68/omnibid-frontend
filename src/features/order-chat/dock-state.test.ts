// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  chatDockReducer,
  clearPersistedDockState,
  INITIAL_CHAT_DOCK_STATE,
  loadPersistedDockState,
  savePersistedDockState,
} from "./dock-state";

describe("chatDockReducer (multi-window Facebook-style dock)", () => {
  it("opens 1 and 2 keeping both in expandedIds", () => {
    let state = chatDockReducer(INITIAL_CHAT_DOCK_STATE, {
      type: "open",
      orderId: 1,
      maxExpanded: 2,
    });
    state = chatDockReducer(state, {
      type: "open",
      orderId: 2,
      maxExpanded: 2,
    });

    expect(state.expandedIds).toEqual([1, 2]);
    expect(state.minimizedIds).toEqual([]);
  });

  it("auto-minimizes window 1 when opening 3 while 2 windows are open", () => {
    let state = chatDockReducer(INITIAL_CHAT_DOCK_STATE, {
      type: "open",
      orderId: 1,
      maxExpanded: 2,
    });
    state = chatDockReducer(state, {
      type: "open",
      orderId: 2,
      maxExpanded: 2,
    });
    state = chatDockReducer(state, {
      type: "open",
      orderId: 3,
      maxExpanded: 2,
    });

    expect(state.expandedIds).toEqual([2, 3]);
    expect(state.minimizedIds).toEqual([1]);
  });

  it("re-focusing window 1 makes window 2 the oldest and minimizes window 2 when opening 3", () => {
    let state = chatDockReducer(INITIAL_CHAT_DOCK_STATE, {
      type: "open",
      orderId: 1,
      maxExpanded: 2,
    });
    state = chatDockReducer(state, {
      type: "open",
      orderId: 2,
      maxExpanded: 2,
    });
    // Focus lại cửa sổ 1 → [2, 1]
    state = chatDockReducer(state, {
      type: "open",
      orderId: 1,
      maxExpanded: 2,
    });
    expect(state.expandedIds).toEqual([2, 1]);

    // Mở cửa sổ 3 → cửa sổ 2 bị thu nhỏ, còn [1, 3]
    state = chatDockReducer(state, {
      type: "open",
      orderId: 3,
      maxExpanded: 2,
    });
    expect(state.expandedIds).toEqual([1, 3]);
    expect(state.minimizedIds).toEqual([2]);
  });

  it("re-opening a minimized bubble swaps out the oldest expanded window", () => {
    const start = { expandedIds: [2, 3], minimizedIds: [1] };
    const next = chatDockReducer(start, {
      type: "open",
      orderId: 1,
      maxExpanded: 2,
    });

    expect(next.expandedIds).toEqual([3, 1]);
    expect(next.minimizedIds).toEqual([2]);
  });

  it("supports minimize, close, reset, and maxExpanded = 1 on narrow viewports", () => {
    let state = chatDockReducer(INITIAL_CHAT_DOCK_STATE, {
      type: "open",
      orderId: 10,
      maxExpanded: 1,
    });
    state = chatDockReducer(state, {
      type: "open",
      orderId: 20,
      maxExpanded: 1,
    });
    expect(state.expandedIds).toEqual([20]);
    expect(state.minimizedIds).toEqual([10]);

    state = chatDockReducer(state, { type: "minimize", orderId: 20 });
    expect(state.expandedIds).toEqual([]);
    expect(state.minimizedIds).toEqual([20, 10]);

    state = chatDockReducer(state, { type: "close", orderId: 10 });
    expect(state.minimizedIds).toEqual([20]);

    state = chatDockReducer(state, { type: "reset" });
    expect(state).toEqual(INITIAL_CHAT_DOCK_STATE);
  });

  it("enforces smaller limit on viewport resize by moving overflow to minimizedIds", () => {
    const start = { expandedIds: [1, 2], minimizedIds: [3] };
    const next = chatDockReducer(start, {
      type: "enforce_limit",
      maxExpanded: 1,
    });
    expect(next.expandedIds).toEqual([2]);
    expect(next.minimizedIds).toEqual([1, 3]);
  });
});

describe("chat dock sessionStorage persistence", () => {
  beforeEach(() => {
    clearPersistedDockState();
  });

  it("persists state per userId and clears on different userId", () => {
    savePersistedDockState(3, { expandedIds: [1, 2], minimizedIds: [4] });
    expect(loadPersistedDockState(3)).toEqual({
      expandedIds: [1, 2],
      minimizedIds: [4],
    });

    // User khác → tự xóa và trả state rỗng
    expect(loadPersistedDockState(9)).toEqual(INITIAL_CHAT_DOCK_STATE);
    expect(loadPersistedDockState(3)).toEqual(INITIAL_CHAT_DOCK_STATE);
  });
});
