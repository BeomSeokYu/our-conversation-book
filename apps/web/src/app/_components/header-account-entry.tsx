"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@our-conversation-book/ui";
import {
  fetchMemberSession,
  logoutMember,
  type MemberSessionResponse,
} from "../../lib/account-auth-api";
import { AccountEntryMenu } from "./account-entry-menu";

type HeaderAccountEntryProps = {
  mobile?: boolean;
};

function getAccountLabel(nickname: string | null | undefined, email: string) {
  return nickname || email;
}

function getAccountMonogram(label: string) {
  return label.trim().charAt(0).toUpperCase() || "?";
}

function AuthLinks({ mobile = false }: { mobile?: boolean }) {
  const baseClassName = mobile
    ? "w-full justify-center rounded-[1rem] py-3"
    : "hidden rounded-full px-5 md:inline-flex";

  if (mobile) {
    return (
      <div className="flex flex-col gap-2">
        <Button asChild variant="secondary" className={baseClassName}>
          <Link href="/account/login">로그인</Link>
        </Button>
        <Button
          asChild
          className={`${baseClassName} !text-white hover:!text-white visited:!text-white`}
        >
          <Link href="/account/signup">회원가입</Link>
        </Button>
        <p className="px-1 text-xs leading-5 text-[color:var(--ui-color-muted)]">
          로그인하면 책 만들기와 주문 과정을 같은 계정으로 더 편하게 이어갈 수 있어요.
        </p>
      </div>
    );
  }

  return (
    <>
      <Button asChild variant="secondary" className={baseClassName}>
        <Link href="/account/login">로그인</Link>
      </Button>
      <Button
        asChild
        className={`${baseClassName} !text-white hover:!text-white visited:!text-white`}
      >
        <Link href="/account/signup">회원가입</Link>
      </Button>
    </>
  );
}

export function HeaderAccountEntry({
  mobile = false,
}: HeaderAccountEntryProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [session, setSession] = useState<MemberSessionResponse | null>(null);

  useEffect(() => {
    let isActive = true;

    async function loadSession() {
      try {
        const response = await fetchMemberSession();

        if (!isActive) {
          return;
        }

        setSession(response);
      } catch {
        if (!isActive) {
          return;
        }

        setSession(null);
      }
    }

    void loadSession();

    return () => {
      isActive = false;
    };
  }, [pathname]);

  async function handleLogout() {
    await logoutMember();
    setSession(null);
    startTransition(() => {
      router.push("/");
      router.refresh();
    });
  }

  if (!session?.authenticated) {
    return <AuthLinks mobile={mobile} />;
  }

  if (mobile) {
    const label = getAccountLabel(session.customer.nickname, session.customer.email);
    const monogram = getAccountMonogram(label);

    return (
      <div className="flex flex-col gap-3">
        <div className="rounded-[1.3rem] border border-[rgba(193,198,215,0.16)] bg-[linear-gradient(180deg,rgba(244,248,255,0.96),rgba(245,246,248,0.9))] px-4 py-4">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,var(--ui-color-primary),var(--ui-color-primary-container))] text-sm font-bold text-white shadow-[0_18px_34px_-16px_rgba(0,88,188,0.45)]">
              {monogram}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[color:var(--ui-color-primary)]">
                로그인한 계정
              </p>
              <p className="mt-2 truncate text-sm font-semibold text-[color:var(--ui-color-foreground)]">
                {label}
              </p>
              {session.customer.nickname ? (
                <p className="mt-1 truncate text-xs text-[color:var(--ui-color-muted)]">
                  {session.customer.email}
                </p>
              ) : null}
              <p className="mt-2 text-xs leading-5 text-[color:var(--ui-color-muted)]">
                주문 확인 메뉴에서 계정 기준 주문 상태를 계속 확인할 수 있어요.
              </p>
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-between rounded-[1rem] border border-[rgba(159,47,33,0.12)] px-4 py-3 text-[#9f2f21] hover:bg-[rgba(159,47,33,0.06)] hover:text-[#7b241a]"
          onClick={handleLogout}
        >
          <span>로그아웃</span>
          <span className="text-xs font-medium text-current/70">계정 종료</span>
        </Button>
      </div>
    );
  }

  return (
    <AccountEntryMenu
      nickname={session.customer.nickname}
      email={session.customer.email}
      onLogout={handleLogout}
    />
  );
}
