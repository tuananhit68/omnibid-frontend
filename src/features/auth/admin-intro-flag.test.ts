// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  clearAdminIntroFlags,
  consumeAdminIntroPending,
  markAdminIntroPending,
} from "./admin-intro-flag";

describe("admin-intro-flag (1-time per login session)", () => {
  beforeEach(() => {
    clearAdminIntroFlags();
  });

  it("does not trigger before login marks it pending", () => {
    expect(consumeAdminIntroPending()).toBe(false);
  });

  it("consumes pending flag exactly once so reloads/navigation do not replay", () => {
    markAdminIntroPending();

    // Lần mount đầu sau login Admin -> chạy intro
    expect(consumeAdminIntroPending()).toBe(true);
    // F5 reload hoặc chuyển trang quay lại /admin -> không chạy lại
    expect(consumeAdminIntroPending()).toBe(false);
    expect(consumeAdminIntroPending()).toBe(false);
  });

  it("allows intro to play again after logout and a fresh Admin login", () => {
    markAdminIntroPending();
    expect(consumeAdminIntroPending()).toBe(true);

    clearAdminIntroFlags();
    expect(consumeAdminIntroPending()).toBe(false);

    markAdminIntroPending();
    expect(consumeAdminIntroPending()).toBe(true);
    expect(consumeAdminIntroPending()).toBe(false);
  });
});
