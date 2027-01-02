// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  chatDockReducer,
  clearMinimized,
  clearPersistedDockState,
  INITIAL_CHAT_DOCK_STATE,
  loadPersistedDockState,
  makeOrderChatKey,
  makeSupportChatKey,
  parseChatThreadKey,
  savePersistedDockState,
  splitMinimizedChats,
  type ChatThreadKey,
} from "./dock-state";

describe("chatDockReducer with ChatThreadKey (order & support mixed)", () => {
  it("mixes order:* and support:* threads and auto-minimizes oldest when opening 3rd window", () => {
    let state = chatDockReducer(INITIAL_CHAT_DOCK_STATE, {
      type: "open",
      key: makeOrderChatKey(1),
      maxExpanded: 2,
    });
    state = chatDockReducer(state, {
      type: "open",
      key: makeSupportChatKey(3),
      maxExpanded: 2,
    });
    expect(state.expandedKeys).toEqual(["order:1", "support:3"]);
    expect(state.minimizedKeys).toEqual([]);

    // Mở cửa sổ thứ 3 (order:2) → cửa sổ cũ nhất (order:1) tự thu nhỏ
    state = chatDockReducer(state, {
      type: "open",
      key: makeOrderChatKey(2),
      maxExpanded: 2,
    });
    expect(state.expandedKeys).toEqual(["support:3", "order:2"]);
    expect(state.minimizedKeys).toEqual(["order:1"]);
  });

  it("re-focusing oldest window swaps out the other window when opening a 3rd", () => {
    let state = chatDockReducer(INITIAL_CHAT_DOCK_STATE, {
      type: "open",
      key: "order:1",
      maxExpanded: 2,
    });
    state = chatDockReducer(state, {
      type: "open",
      key: "support:5",
      maxExpanded: 2,
    });
    // Focus lại order:1 -> ["support:5", "order:1"]
    state = chatDockReducer(state, {
      type: "open",
      key: "order:1",
      maxExpanded: 2,
    });
    expect(state.expandedKeys).toEqual(["support:5", "order:1"]);

    // Mở thêm support:8 -> support:5 (cũ hơn) bị thu nhỏ
    state = chatDockReducer(state, {
      type: "open",
      key: "support:8",
      maxExpanded: 2,
    });
    expect(state.expandedKeys).toEqual(["order:1", "support:8"]);
    expect(state.minimizedKeys).toEqual(["support:5"]);
  });

  it("re-opening a minimized bubble swaps out the oldest expanded window", () => {
    const start = {
      expandedKeys: ["support:3", "order:2"] as ("order:2" | "support:3")[],
      minimizedKeys: ["order:1"] as ("order:1")[],
    };
    const next = chatDockReducer(start, {
      type: "open",
      key: "order:1",
      maxExpanded: 2,
    });
    expect(next.expandedKeys).toEqual(["order:2", "order:1"]);
    expect(next.minimizedKeys).toEqual(["support:3"]);
  });

  it("supports minimize, close, enforce_limit, reset, and key parsing", () => {
    expect(parseChatThreadKey("order:12")).toEqual({ kind: "order", orderId: 12 });
    expect(parseChatThreadKey("support:7")).toEqual({ kind: "support", userId: 7 });
    expect(parseChatThreadKey("invalid:1")).toBeNull();
    expect(parseChatThreadKey("order:0")).toBeNull();

    let state = chatDockReducer(
      { expandedKeys: ["order:1", "support:2"], minimizedKeys: ["order:3"] },
      { type: "enforce_limit", maxExpanded: 1 }
    );
    expect(state.expandedKeys).toEqual(["support:2"]);
    expect(state.minimizedKeys).toEqual(["order:1", "order:3"]);

    state = chatDockReducer(state, { type: "minimize", key: "support:2" });
    expect(state.expandedKeys).toEqual([]);
    expect(state.minimizedKeys).toEqual(["support:2", "order:1", "order:3"]);

    state = chatDockReducer(state, { type: "close", key: "order:1" });
    expect(state.minimizedKeys).toEqual(["support:2", "order:3"]);

    state = chatDockReducer(state, { type: "reset" });
    expect(state).toEqual(INITIAL_CHAT_DOCK_STATE);
  });
});

describe("chat dock v2 sessionStorage persistence", () => {
  beforeEach(() => {
    clearPersistedDockState();
  });

  it("persists per userId under v2 key and isolates users", () => {
    savePersistedDockState(1, {
      expandedKeys: ["support:3", "support:4"],
      minimizedKeys: ["support:5"],
    });
    expect(loadPersistedDockState(1)).toEqual({
      expandedKeys: ["support:3", "support:4"],
      minimizedKeys: ["support:5"],
    });
    // User khác đọc key riêng → rỗng, không ảnh hưởng user 1
    expect(loadPersistedDockState(9)).toEqual(INITIAL_CHAT_DOCK_STATE);
  });
});

describe("splitMinimizedChats & clearMinimized", () => {
  const sixKeys: ChatThreadKey[] = [
    "order:6",
    "order:5",
    "support:4",
    "order:3",
    "support:2",
    "order:1",
  ];

  it("splits 0, 3, 4, and 6 minimized chats accurately with threshold 4", () => {
    expect(splitMinimizedChats([], 4)).toEqual({
      visibleKeys: [],
      overflowKeys: [],
      overflowCount: 0,
    });
    expect(splitMinimizedChats(sixKeys.slice(0, 3), 4)).toEqual({
      visibleKeys: ["order:6", "order:5", "support:4"],
      overflowKeys: [],
      overflowCount: 0,
    });
    expect(splitMinimizedChats(sixKeys.slice(0, 4), 4)).toEqual({
      visibleKeys: ["order:6", "order:5", "support:4", "order:3"],
      overflowKeys: [],
      overflowCount: 0,
    });
    expect(splitMinimizedChats(sixKeys, 4)).toEqual({
      visibleKeys: ["order:6", "order:5", "support:4", "order:3"],
      overflowKeys: ["support:2", "order:1"],
      overflowCount: 2,
    });
  });

  it("splits 0, 3, 4, and 6 minimized chats accurately with threshold 2", () => {
    expect(splitMinimizedChats([], 2)).toEqual({
      visibleKeys: [],
      overflowKeys: [],
      overflowCount: 0,
    });
    expect(splitMinimizedChats(sixKeys.slice(0, 3), 2)).toEqual({
      visibleKeys: ["order:6", "order:5"],
      overflowKeys: ["support:4"],
      overflowCount: 1,
    });
    expect(splitMinimizedChats(sixKeys.slice(0, 4), 2)).toEqual({
      visibleKeys: ["order:6", "order:5"],
      overflowKeys: ["support:4", "order:3"],
      overflowCount: 2,
    });
    expect(splitMinimizedChats(sixKeys, 2)).toEqual({
      visibleKeys: ["order:6", "order:5"],
      overflowKeys: ["support:4", "order:3", "support:2", "order:1"],
      overflowCount: 4,
    });
  });

  it("clears only minimizedKeys while keeping expandedKeys intact", () => {
    const start = {
      expandedKeys: ["order:10", "support:2"] as ChatThreadKey[],
      minimizedKeys: ["order:3", "order:4", "support:5"] as ChatThreadKey[],
    };

    const cleared = clearMinimized(start);
    expect(cleared).toEqual({
      expandedKeys: ["order:10", "support:2"],
      minimizedKeys: [],
    });

    const viaReducer = chatDockReducer(start, { type: "clear_minimized" });
    expect(viaReducer).toEqual({
      expandedKeys: ["order:10", "support:2"],
      minimizedKeys: [],
    });

    // Khi không có bóng thu nhỏ nào thì giữ nguyên state
    expect(clearMinimized(cleared)).toBe(cleared);
  });
});
