import { describe, expect, it } from "vitest";
import { getAvatarInitials } from "./ChatAvatar";

describe("getAvatarInitials", () => {
  it("extracts 2 initials from multi-word Vietnamese names", () => {
    expect(getAvatarInitials("Hoàng Huy")).toBe("HH");
    expect(getAvatarInitials("Văn Long")).toBe("VL");
    expect(getAvatarInitials("Nguyễn Thị Lan Anh")).toBe("NA");
  });

  it("extracts up to 2 uppercase letters from single-word names", () => {
    expect(getAvatarInitials("Minh")).toBe("MI");
    expect(getAvatarInitials("A")).toBe("A");
  });

  it("falls back cleanly and never returns '#'", () => {
    expect(getAvatarInitials(null)).toBe("ND");
    expect(getAvatarInitials(undefined)).toBe("ND");
    expect(getAvatarInitials("")).toBe("ND");
    expect(getAvatarInitials("   ")).toBe("ND");
    expect(getAvatarInitials("###")).toBe("ND");
    expect(getAvatarInitials("", "ĐH")).toBe("ĐH");
  });
});
