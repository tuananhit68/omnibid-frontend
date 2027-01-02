import type { ChatAttachment, ChatAttachmentScope } from "@/lib/api/contract";
import {
  CHAT_IMAGE_MAX_BYTES,
  CHAT_MAX_ATTACHMENTS_PER_MESSAGE,
  validateChatImageFile,
} from "@/features/order-chat/attachments-api";
import { UserRole } from "@/types/enums";
import { requireMockAuth } from "../auth";
import { mockNowIso } from "../db";
import { mockError } from "../errors";

interface StoredMockAttachment {
  attachment: ChatAttachment;
  uploaderId: number;
  attached: boolean;
}

let nextAttachmentId = 8000;
const MOCK_ATTACHMENTS = new Map<number, StoredMockAttachment>();

const FALLBACK_MOCK_IMG_DATA_URL =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">' +
      '<rect width="640" height="420" fill="#eef2ff"/>' +
      '<rect x="220" y="130" width="200" height="140" rx="16" fill="#c7d2fe"/>' +
      '<circle cx="272" cy="176" r="18" fill="#6366f1"/>' +
      '<path d="M236 254l48-52 38 36 26-24 56 40H236z" fill="#4f46e5"/>' +
      "</svg>"
  );

function buildMockImageUrl(file: File): string {
  if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
    try {
      return URL.createObjectURL(file);
    } catch {
      return FALLBACK_MOCK_IMG_DATA_URL;
    }
  }
  return FALLBACK_MOCK_IMG_DATA_URL;
}

export function handleUploadChatAttachment(
  authHeader: string | undefined,
  rawData: unknown
): ChatAttachment {
  const user = requireMockAuth(authHeader, [UserRole.USER, UserRole.ADMIN]);

  if (!(rawData instanceof FormData)) {
    throw mockError("VALIDATION_ERROR", "Dữ liệu tải ảnh lên không hợp lệ.");
  }

  const fileEntry = rawData.get("file");
  const scopeRaw = String(rawData.get("scope") ?? "").trim().toUpperCase();
  const targetId = Number(rawData.get("targetId"));

  if (scopeRaw !== "ORDER" && scopeRaw !== "SUPPORT") {
    throw mockError("VALIDATION_ERROR", "Phạm vi đính kèm không hợp lệ.");
  }
  if (!Number.isInteger(targetId) || targetId <= 0) {
    throw mockError("VALIDATION_ERROR", "Mã đích đính kèm không hợp lệ.");
  }
  if (!(fileEntry instanceof File)) {
    throw mockError("CHAT_ATTACHMENT_UNSUPPORTED_TYPE");
  }

  if (fileEntry.size > CHAT_IMAGE_MAX_BYTES) {
    throw mockError("CHAT_ATTACHMENT_TOO_LARGE");
  }

  const validationErr = validateChatImageFile(fileEntry);
  if (validationErr) {
    throw mockError("CHAT_ATTACHMENT_UNSUPPORTED_TYPE", validationErr);
  }

  const id = ++nextAttachmentId;
  const scope = scopeRaw as ChatAttachmentScope;
  const attachment: ChatAttachment = {
    id,
    scope,
    targetId,
    url: buildMockImageUrl(fileEntry),
    originalFilename: fileEntry.name || `image-${id}.jpg`,
    contentType: fileEntry.type || "image/jpeg",
    fileSizeBytes: fileEntry.size,
    width: 1200,
    height: 900,
    createdAt: mockNowIso(),
  };

  MOCK_ATTACHMENTS.set(id, {
    attachment,
    uploaderId: user.id,
    attached: false,
  });

  return attachment;
}

export function consumeMockChatAttachments(
  rawIds: unknown,
  uploaderId: number,
  scope: ChatAttachmentScope,
  targetId: number
): ChatAttachment[] {
  if (!Array.isArray(rawIds) || rawIds.length === 0) return [];
  if (rawIds.length > CHAT_MAX_ATTACHMENTS_PER_MESSAGE) {
    throw mockError(
      "VALIDATION_ERROR",
      `Mỗi tin nhắn chỉ được đính kèm tối đa ${CHAT_MAX_ATTACHMENTS_PER_MESSAGE} ảnh.`
    );
  }

  const ids = rawIds.map((v) => Number(v));
  const resolved: StoredMockAttachment[] = [];

  for (const id of ids) {
    const stored = MOCK_ATTACHMENTS.get(id);
    if (
      !stored ||
      stored.attached ||
      stored.uploaderId !== uploaderId ||
      stored.attachment.scope !== scope ||
      stored.attachment.targetId !== targetId
    ) {
      throw mockError("CHAT_ATTACHMENT_INVALID_STATE");
    }
    resolved.push(stored);
  }

  for (const stored of resolved) {
    stored.attached = true;
  }

  return resolved.map((s) => s.attachment);
}
