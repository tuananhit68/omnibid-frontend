"use client";

import { SquarePen } from "lucide-react";
import type { SupportChatThread } from "@/lib/api/contract";
import { cn } from "@/lib/cn";
import type { ChatThreadMeta } from "../ChatDockContext";
import { AdminChatPopoverBody } from "./AdminChatPopoverBody";
import { UserChatPopoverBody } from "./UserChatPopoverBody";

export interface MinimizedComposeButtonProps {
  open: boolean;
  isAdmin: boolean;
  currentUserId: number;
  totalUnreadConversations: number;
  supportThread?: SupportChatThread;
  onToggle: () => void;
  onClose: () => void;
  onSelectOrder: (orderId: number, meta?: ChatThreadMeta) => void;
  onSelectSupport: (userId: number, meta?: ChatThreadMeta) => void;
}

export function MinimizedComposeButton({
  open,
  isAdmin,
  currentUserId,
  totalUnreadConversations,
  supportThread,
  onToggle,
  onClose,
  onSelectOrder,
  onSelectSupport,
}: MinimizedComposeButtonProps) {
  return (
    <div className="pointer-events-auto relative">
      <button
        type="button"
        onClick={onToggle}
        aria-label="Mở danh sách đoạn chat"
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Mở danh sách đoạn chat"
        className={cn(
          "flex size-11 md:size-12 items-center justify-center rounded-full border border-border-brand ring-2 ring-surface shadow-md transition-all duration-150 motion-reduce:transition-none hover:scale-105 focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
          open
            ? "bg-primary-600 text-text-inverse"
            : "bg-surface text-text hover:bg-primary-50 hover:text-primary-600"
        )}
      >
        <SquarePen className="size-5" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={isAdmin ? "Tin nhắn hỗ trợ" : "Tin nhắn"}
          className="chat-rail-popover chat-popover-left-enter motion-reduce:animate-none absolute bottom-0 right-full z-50 mr-3 overflow-hidden rounded-xl border border-border-brand bg-surface shadow-lg"
        >
          {isAdmin ? (
            <AdminChatPopoverBody
              totalUnreadConversations={totalUnreadConversations}
              onSelectUser={(uid, meta) => {
                onSelectSupport(uid, meta);
                onClose();
              }}
            />
          ) : (
            <UserChatPopoverBody
              currentUserId={currentUserId}
              totalUnreadConversations={totalUnreadConversations}
              supportThread={supportThread}
              onSelectOrder={(oid, meta) => {
                onSelectOrder(oid, meta);
                onClose();
              }}
              onSelectSupport={(uid, meta) => {
                onSelectSupport(uid, meta);
                onClose();
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
