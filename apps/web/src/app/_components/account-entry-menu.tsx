"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@our-conversation-book/ui";

type AccountEntryMenuProps = {
  nickname?: string | null;
  email: string;
  onLogout: () => Promise<void> | void;
};

function getAccountLabel(nickname: string | null | undefined, email: string) {
  return nickname || email;
}

function getAccountMonogram(label: string) {
  return label.trim().charAt(0).toUpperCase() || "?";
}

export function AccountEntryMenu({
  nickname,
  email,
  onLogout,
}: AccountEntryMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();
  const label = getAccountLabel(nickname, email);
  const monogram = getAccountMonogram(label);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative hidden md:block">
      <Button
        variant="ghost"
        className={`min-w-[11.5rem] gap-3 rounded-full px-2.5 py-2 text-left text-[color:var(--ui-color-foreground)] ${
          isOpen ? "bg-[rgba(0,88,188,0.06)]" : "bg-transparent"
        }`}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,var(--ui-color-primary),var(--ui-color-primary-container))] text-xs font-bold text-white shadow-[0_12px_24px_-12px_rgba(0,88,188,0.45)]">
            {monogram}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-[color:var(--ui-color-foreground)]">
              {label}
            </span>
            <span className="block truncate text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-[color:var(--ui-color-muted)]">
              계정
            </span>
          </span>
        </span>
        <span
          aria-hidden
          className={`text-[0.78rem] text-[color:var(--ui-color-muted)] transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        >
          ▾
        </span>
      </Button>
      {isOpen ? (
        <div
          id={panelId}
          role="dialog"
          aria-label="계정 메뉴"
          className="absolute right-0 top-full z-50 mt-3 flex w-[18rem] flex-col rounded-[1.6rem] border border-[rgba(193,198,215,0.24)] bg-[rgba(255,255,255,0.96)] p-3 shadow-[0_30px_90px_-30px_rgba(0,18,44,0.3)] backdrop-blur-xl"
        >
          <div className="rounded-[1.3rem] bg-[linear-gradient(180deg,rgba(244,248,255,0.96),rgba(245,246,248,0.9))] px-4 py-4">
            <div className="flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,var(--ui-color-primary),var(--ui-color-primary-container))] text-sm font-bold text-white shadow-[0_18px_34px_-16px_rgba(0,88,188,0.45)]">
                {monogram}
              </span>
              <div className="min-w-0">
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[color:var(--ui-color-primary)]">
                  로그인한 계정
                </p>
                <p className="mt-2 truncate text-sm font-semibold text-[color:var(--ui-color-foreground)]">
                  {label}
                </p>
                {nickname ? (
                  <p className="mt-1 truncate text-xs text-[color:var(--ui-color-muted)]">
                    {email}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
          <div className="mt-3 h-px bg-[rgba(193,198,215,0.22)]" />
          <Button
            variant="ghost"
            className="mt-3 w-full justify-between rounded-[1rem] border border-[rgba(159,47,33,0.12)] px-4 py-3 text-[#9f2f21] hover:bg-[rgba(159,47,33,0.06)] hover:text-[#7b241a]"
            onClick={async () => {
              setIsOpen(false);
              await onLogout();
            }}
          >
            <span>로그아웃</span>
            <span className="text-xs font-medium text-current/70">계정 종료</span>
          </Button>
        </div>
      ) : null}
    </div>
  );
}
