import { apiRequest } from "@/lib/api/client";
import type { ChatAttachment, ChatAttachmentScope } from "@/lib/api/contract";

export const CHAT_IMAGE_MAX_BYTES = 10 * 1024 * 1024;
export const CHAT_MAX_ATTACHMENTS_PER_MESSAGE = 5;
export const CHAT_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

const CHAT_COMPRESS_THRESHOLD_BYTES = 1024 * 1024;
const CHAT_COMPRESS_MAX_EDGE = 1600;
const CHAT_COMPRESS_QUALITY = 0.82;

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function getLowerExtension(filename: string): string {
  const trimmed = filename.trim().toLowerCase();
  const lastDot = trimmed.lastIndexOf(".");
  if (lastDot < 0) return "";
  return trimmed.slice(lastDot);
}

/**
 * Kiểm tra tệp ảnh đính kèm trong chat (chỉ JPG/PNG/WebP/GIF, > 0 byte và <= 10 MB).
 * Trả về thông báo lỗi tiếng Việt hoặc null nếu hợp lệ.
 */
export function validateChatImageFile(file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return "Ảnh không hợp lệ (tệp rỗng).";
  }

  if (file.size > CHAT_IMAGE_MAX_BYTES) {
    return "Ảnh vượt quá dung lượng tối đa 10 MB.";
  }

  const ext = getLowerExtension(file.name);
  const mime = (file.type ?? "").trim().toLowerCase();

  if (ext === ".svg" || mime === "image/svg+xml") {
    return "Không hỗ trợ định dạng SVG. Chỉ chấp nhận ảnh JPG, PNG, WebP hoặc GIF.";
  }

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return "Chỉ chấp nhận tệp ảnh định dạng JPG, PNG, WebP hoặc GIF.";
  }

  if (mime && !ALLOWED_MIMES.has(mime)) {
    return "Chỉ chấp nhận tệp ảnh định dạng JPG, PNG, WebP hoặc GIF.";
  }

  return null;
}

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("IMAGE_LOAD_FAILED"));
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Nén/thu nhỏ nhẹ ảnh lớn (> 1 MB, không áp dụng cho GIF) bằng Canvas thuần
 * trước khi upload lên Cloudinary. Nếu lỗi canvas thì giữ nguyên tệp gốc.
 */
export async function compressChatImageIfNeeded(file: File): Promise<File> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return file;
  }

  const mime = (file.type ?? "").toLowerCase();
  const ext = getLowerExtension(file.name);
  if (
    file.size <= CHAT_COMPRESS_THRESHOLD_BYTES ||
    mime === "image/gif" ||
    ext === ".gif"
  ) {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (width <= 0 || height <= 0) return file;

    const maxEdge = Math.max(width, height);
    const scale =
      maxEdge > CHAT_COMPRESS_MAX_EDGE ? CHAT_COMPRESS_MAX_EDGE / maxEdge : 1;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outputMime = mime === "image/webp" ? "image/webp" : "image/jpeg";
    const blob = await canvasToBlob(canvas, outputMime, CHAT_COMPRESS_QUALITY);
    if (!blob || blob.size <= 0 || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^/.]+$/, "") || "image";
    const outExt = outputMime === "image/webp" ? ".webp" : ".jpg";
    return new File([blob], `${baseName}${outExt}`, {
      type: outputMime,
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadChatImage(
  file: File,
  scope: ChatAttachmentScope,
  targetId: number
): Promise<ChatAttachment> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("scope", scope);
  formData.append("targetId", String(targetId));

  return apiRequest<ChatAttachment>({
    method: "POST",
    url: "/chat/attachments",
    data: formData,
  });
}
