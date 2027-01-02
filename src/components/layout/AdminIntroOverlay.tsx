"use client";

import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { consumeAdminIntroPending } from "@/features/auth/admin-intro-flag";
import { useSession } from "@/lib/auth/session";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { UserRole } from "@/types/enums";

type IntroPhase = "hidden" | "showing" | "leaving";

const AUTO_HIDE_MS = 2600;
const LEAVE_DURATION_MS = 400;

export function AdminIntroOverlay() {
  const { user, ready } = useSession();
  const [phase, setPhase] = useState<IntroPhase>("hidden");
  const [sessionTime, setSessionTime] = useState<string>("");

  const dismiss = useCallback(() => {
    setPhase((prev) => (prev === "showing" ? "leaving" : prev));
  }, []);

  useEffect(() => {
    if (!ready || user?.role !== UserRole.ADMIN) return;
    if (consumeAdminIntroPending()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSessionTime(formatDateTime(new Date().toISOString(), "HH:mm · DD/MM/YYYY"));
      setPhase("showing");
    }
  }, [ready, user?.role]);

  useEffect(() => {
    if (phase !== "showing") return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const holdMs = prefersReduced ? 1200 : AUTO_HIDE_MS;

    const timer = window.setTimeout(() => {
      setPhase("leaving");
    }, holdMs);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        dismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [phase, dismiss]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(
      () => setPhase("hidden"),
      prefersReduced ? 0 : LEAVE_DURATION_MS
    );
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (phase === "hidden" || !user || user.role !== UserRole.ADMIN) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chào mừng quản trị viên"
      onClick={dismiss}
      className={cn(
        "admin-intro-overlay fixed inset-0 flex flex-col items-center justify-center px-6 text-center text-text-inverse select-none",
        phase === "leaving" && "admin-intro-overlay-leaving"
      )}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
        className="absolute right-6 top-6 rounded-lg border border-text-inverse/20 bg-text-inverse/10 px-3.5 py-1.5 text-caption font-medium text-text-inverse/90 transition-colors hover:bg-text-inverse/20 focus-visible:outline-2 focus-visible:outline-text-inverse"
      >
        Bỏ qua
      </button>

      <div className="max-w-lg space-y-5">
        <div className="admin-intro-badge mx-auto flex size-18 items-center justify-center rounded-2xl border border-primary-300/35 bg-primary-600/35 shadow-lg">
          <ShieldCheck
            className="size-9 text-primary-100"
            aria-hidden="true"
          />
        </div>

        <div className="admin-intro-title space-y-2">
          <p className="text-small font-medium text-primary-200">
            Hệ thống quản trị OmniBid
          </p>
          <h1 className="text-display font-bold leading-tight text-text-inverse">
            Chào mừng quản trị viên
          </h1>
          <p className="text-h2 font-semibold text-primary-100">
            {user.fullName}
          </p>
        </div>

        {sessionTime && (
          <p className="admin-intro-meta text-small text-primary-200/90 tabular">
            Phiên làm việc · {sessionTime} (GMT+7)
          </p>
        )}
      </div>

      {/* Thanh tiến trình mỏng ở đáy */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 h-1 bg-text-inverse/15 overflow-hidden"
      >
        <div className="admin-intro-progress-bar h-full w-full bg-primary-300" />
      </div>
    </div>
  );
}
