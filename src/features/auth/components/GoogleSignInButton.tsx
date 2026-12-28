"use client";

import { useEffect, useRef, useState } from "react";
import { IS_MOCK_MODE } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";

const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdConfiguration {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void;
  ux_mode?: "popup" | "redirect";
  auto_select?: boolean;
}

interface GoogleButtonOptions {
  type?: "standard" | "icon";
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "large" | "medium" | "small";
  text?: "signin_with" | "signup_with" | "continue_with" | "signin";
  shape?: "rectangular" | "pill" | "circle" | "square";
  logo_alignment?: "left" | "center";
  width?: number;
  locale?: string;
}

interface GoogleAccountsId {
  initialize: (config: GoogleIdConfiguration) => void;
  renderButton: (parent: HTMLElement, options: GoogleButtonOptions) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

let gisLoadPromise: Promise<void> | null = null;

function loadGisScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("GIS requires browser environment"));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => {
          gisLoadPromise = null;
          reject(new Error("Failed to load Google Identity Services"));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error("Failed to load Google Identity Services"));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

function GoogleVectorMark() {
  return (
    <svg
      className="size-4 shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="currentColor"
        d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.71 4.34-5.27 4.34-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.8 0 3.01.77 3.7 1.43l2.52-2.44C16.77 4.16 14.68 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.17s4.01 8.97 8.97 8.97c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.14-1.27z"
      />
    </svg>
  );
}

export interface GoogleSignInButtonProps {
  onCredential: (idToken: string) => void;
  onError?: (message: string) => void;
  loading?: boolean;
  disabled?: boolean;
}

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";

export function GoogleSignInButton({
  onCredential,
  onError,
  loading = false,
  disabled = false,
}: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const [scriptFailed, setScriptFailed] = useState(false);

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  }, [onCredential, onError]);

  useEffect(() => {
    if (IS_MOCK_MODE || !GOOGLE_CLIENT_ID) return;

    let cancelled = false;

    loadGisScript()
      .then(() => {
        if (cancelled) return;
        const googleId = window.google?.accounts?.id;
        const container = containerRef.current;
        if (!googleId || !container) {
          setScriptFailed(true);
          return;
        }

        googleId.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (response.credential) {
              onCredentialRef.current(response.credential);
            } else {
              onErrorRef.current?.(
                "Không nhận được thông tin xác thực từ Google. Vui lòng thử lại."
              );
            }
          },
          ux_mode: "popup",
          auto_select: false,
        });

        container.innerHTML = "";
        const width = Math.min(
          Math.max(Math.floor(container.clientWidth || 360), 240),
          400
        );
        googleId.renderButton(container, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "center",
          width,
          locale: "vi",
        });
      })
      .catch(() => {
        if (!cancelled) {
          setScriptFailed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Ở live mode, nếu chưa cấu hình NEXT_PUBLIC_GOOGLE_CLIENT_ID thì ẩn an toàn
  if (!IS_MOCK_MODE && !GOOGLE_CLIENT_ID) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="relative flex items-center" role="separator">
        <div className="flex-1 border-t border-border-subtle" />
        <span className="px-3 text-caption text-text-tertiary">Hoặc</span>
        <div className="flex-1 border-t border-border-subtle" />
      </div>

      {IS_MOCK_MODE ? (
        <Button
          type="button"
          variant="outline"
          size="lg"
          loading={loading}
          disabled={disabled || loading}
          leftIcon={<GoogleVectorMark />}
          onClick={() => onCredential("mock-google-id-token")}
          className="w-full"
        >
          Tiếp tục với Google
        </Button>
      ) : scriptFailed ? (
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled
          leftIcon={<GoogleVectorMark />}
          className="w-full"
        >
          Tiếp tục với Google (tạm thời không khả dụng)
        </Button>
      ) : (
        <div
          className={
            loading || disabled ? "pointer-events-none opacity-60" : undefined
          }
        >
          <div
            ref={containerRef}
            className="flex min-h-11 w-full items-center justify-center"
          />
        </div>
      )}
    </div>
  );
}
