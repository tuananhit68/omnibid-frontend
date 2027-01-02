"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/Toast";
import type { ChatAttachmentScope } from "@/lib/api/contract";
import { ApiError } from "@/lib/api/types";
import { getErrorMessage } from "@/lib/errors";
import {
  CHAT_MAX_ATTACHMENTS_PER_MESSAGE,
  compressChatImageIfNeeded,
  uploadChatImage,
  validateChatImageFile,
} from "./attachments-api";
import type { PendingChatImage } from "./components/ChatAttachmentStrip";

let pendingImageSeq = 0;

export interface ChatAttachmentTarget {
  scope: ChatAttachmentScope;
  targetId: number;
}

export function useChatImageQueue(options: {
  canAttach: boolean;
  isBusy: boolean;
  onActivity?: () => void;
}) {
  const { canAttach, isBusy, onActivity } = options;
  const toast = useToast();
  const pendingRef = useRef<PendingChatImage[]>([]);

  const [pendingImages, setPendingImages] = useState<PendingChatImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    pendingRef.current = pendingImages;
  }, [pendingImages]);

  useEffect(() => {
    return () => {
      for (const item of pendingRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const enqueueImageFiles = useCallback(
    (incomingFiles: File[]) => {
      if (!canAttach || incomingFiles.length === 0) return;

      const availableSlots =
        CHAT_MAX_ATTACHMENTS_PER_MESSAGE - pendingRef.current.length;
      if (availableSlots <= 0) {
        toast.error(
          `Mỗi tin nhắn chỉ được đính kèm tối đa ${CHAT_MAX_ATTACHMENTS_PER_MESSAGE} ảnh.`
        );
        return;
      }

      const accepted: PendingChatImage[] = [];
      let exceededLimit = false;

      for (const file of incomingFiles) {
        if (accepted.length >= availableSlots) {
          exceededLimit = true;
          break;
        }
        const err = validateChatImageFile(file);
        if (err) {
          toast.error(`${file.name ? `${file.name}: ` : ""}${err}`);
          continue;
        }
        pendingImageSeq += 1;
        accepted.push({
          localId: `chat-img-${pendingImageSeq}-${Date.now()}`,
          file,
          previewUrl: URL.createObjectURL(file),
        });
      }

      if (exceededLimit) {
        toast.error(
          `Chỉ chọn được tối đa ${CHAT_MAX_ATTACHMENTS_PER_MESSAGE} ảnh cho mỗi tin nhắn.`
        );
      }

      if (accepted.length > 0) {
        setUploadError(null);
        onActivity?.();
        setPendingImages((prev) => [...prev, ...accepted]);
      }
    },
    [canAttach, onActivity, toast]
  );

  const removeImage = useCallback(
    (localId: string) => {
      if (isBusy) return;
      setPendingImages((prev) => {
        const target = prev.find((item) => item.localId === localId);
        if (target) {
          URL.revokeObjectURL(target.previewUrl);
        }
        return prev.filter((item) => item.localId !== localId);
      });
      setUploadError(null);
    },
    [isBusy]
  );

  const uploadAllPending = useCallback(
    async (
      target: ChatAttachmentTarget
    ): Promise<{ ok: true; ids: number[] } | { ok: false }> => {
      if (pendingRef.current.length === 0) {
        return { ok: true, ids: [] };
      }

      setUploading(true);
      setUploadError(null);
      try {
        const working = [...pendingRef.current];
        const ids: number[] = [];

        for (let i = 0; i < working.length; i += 1) {
          const item = working[i];
          if (item.uploadedAttachmentId !== undefined) {
            ids.push(item.uploadedAttachmentId);
            continue;
          }

          const readyFile = await compressChatImageIfNeeded(item.file);
          const uploaded = await uploadChatImage(
            readyFile,
            target.scope,
            target.targetId
          );
          ids.push(uploaded.id);
          working[i] = { ...item, uploadedAttachmentId: uploaded.id };
          // Giữ tạm ID đã upload để lần bấm gửi lại sau lỗi mạng không upload ảnh trùng
          setPendingImages([...working]);
        }

        return { ok: true, ids };
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? getErrorMessage(err.code, err.message)
            : getErrorMessage("INTERNAL_ERROR");
        setUploadError(msg);
        return { ok: false };
      } finally {
        setUploading(false);
      }
    },
    []
  );

  const clearPendingImages = useCallback(() => {
    for (const item of pendingRef.current) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setPendingImages([]);
    setUploadError(null);
  }, []);

  return {
    pendingImages,
    uploading,
    uploadError,
    setUploadError,
    enqueueImageFiles,
    removeImage,
    uploadAllPending,
    clearPendingImages,
  };
}
