import { describe, expect, it } from "vitest";
import {
  CHAT_IMAGE_MAX_BYTES,
  validateChatImageFile,
} from "./attachments-api";

describe("validateChatImageFile", () => {
  it("accepts valid jpg, jpeg, png, webp, and gif images within 10 MB", () => {
    expect(
      validateChatImageFile({
        name: "photo.jpg",
        type: "image/jpeg",
        size: 512_000,
      })
    ).toBeNull();
    expect(
      validateChatImageFile({
        name: "PHOTO.JPEG",
        type: "image/jpeg",
        size: 2 * 1024 * 1024,
      })
    ).toBeNull();
    expect(
      validateChatImageFile({
        name: "screenshot.png",
        type: "image/png",
        size: 1_000,
      })
    ).toBeNull();
    expect(
      validateChatImageFile({
        name: "banner.webp",
        type: "image/webp",
        size: CHAT_IMAGE_MAX_BYTES,
      })
    ).toBeNull();
    expect(
      validateChatImageFile({
        name: "anim.gif",
        type: "image/gif",
        size: 400_000,
      })
    ).toBeNull();
  });

  it("rejects empty files (0 bytes)", () => {
    expect(
      validateChatImageFile({
        name: "empty.png",
        type: "image/png",
        size: 0,
      })
    ).toBeTruthy();
  });

  it("rejects files larger than 10 MB", () => {
    expect(
      validateChatImageFile({
        name: "huge.jpg",
        type: "image/jpeg",
        size: CHAT_IMAGE_MAX_BYTES + 1,
      })
    ).toContain("10 MB");
  });

  it("rejects SVG files by extension or MIME type", () => {
    expect(
      validateChatImageFile({
        name: "vector.svg",
        type: "image/svg+xml",
        size: 2048,
      })
    ).toContain("SVG");
    expect(
      validateChatImageFile({
        name: "fake.png",
        type: "image/svg+xml",
        size: 2048,
      })
    ).toContain("SVG");
  });

  it("rejects non-image files such as PDF or double extensions", () => {
    expect(
      validateChatImageFile({
        name: "invoice.pdf",
        type: "application/pdf",
        size: 50_000,
      })
    ).toBeTruthy();
    expect(
      validateChatImageFile({
        name: "photo.jpg.exe",
        type: "application/octet-stream",
        size: 50_000,
      })
    ).toBeTruthy();
  });
});
