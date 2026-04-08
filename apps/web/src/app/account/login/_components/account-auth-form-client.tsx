"use client";

import { Button, Input } from "@our-conversation-book/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState, useTransition } from "react";
import {
  DEMO_MEMBER_EMAIL,
  DEMO_MEMBER_PASSWORD,
  GUEST_SESSION_STORAGE_KEY,
  loginMember,
  registerMember,
} from "../../../../lib/account-auth-api";

type AccountAuthFormClientProps = {
  mode: "login" | "signup";
  notice?: string | null;
  nextHref?: string | null;
};

function buildAuthHref(
  pathname: string,
  options: {
    nextHref?: string | null;
    registered?: boolean;
  } = {},
) {
  const searchParams = new URLSearchParams();

  if (options.registered) {
    searchParams.set("registered", "1");
  }

  if (options.nextHref) {
    searchParams.set("next", options.nextHref);
  }

  const query = searchParams.toString();

  return query ? `${pathname}?${query}` : pathname;
}

export function AccountAuthFormClient({
  mode,
  notice,
  nextHref,
}: AccountAuthFormClientProps) {
  const router = useRouter();
  const [isNavigating, startTransition] = useTransition();
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<string | null>(notice ?? null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSignup = mode === "signup";
  const heading = isSignup ? "회원가입" : "로그인";
  const description = isSignup
    ? "닉네임과 이메일, 비밀번호를 입력해 계정을 만들면 우리의 대화책 서비스를 이용할 수 있습니다."
    : "로그인하면 우리의 대화책 서비스를 이용할 수 있습니다.";
  const primaryLabel = isSignup
    ? isSubmitting
      ? "가입하는 중..."
      : "회원가입"
    : isSubmitting
      ? "로그인 중..."
      : "로그인";
  const alternate = useMemo(
    () =>
      isSignup
        ? {
          label: "로그인",
          href: buildAuthHref("/account/login", { nextHref }),
        }
        : {
          label: "회원가입",
          href: buildAuthHref("/account/signup", { nextHref }),
        },
    [isSignup, nextHref],
  );

  async function completeLogin(input: { email: string; password: string }) {
    const guestSessionToken = window.localStorage.getItem(
      GUEST_SESSION_STORAGE_KEY,
    );
    await loginMember({
      email: input.email,
      password: input.password,
      guestSessionToken,
    });

    startTransition(() => {
      router.push(nextHref ?? "/orders/lookup");
      router.refresh();
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextEmail = email.trim().toLowerCase();
    const nextNickname = nickname.trim();
    const nextPassword = password.trim();
    const nextPasswordConfirm = passwordConfirm.trim();

    if (!nextEmail || !nextPassword) {
      setError("이메일과 비밀번호를 모두 입력해 주세요.");
      return;
    }

    if (isSignup) {
      if (!nextNickname) {
        setError("닉네임을 입력해 주세요.");
        return;
      }

      if (!nextPasswordConfirm) {
        setError("비밀번호 확인을 입력해 주세요.");
        return;
      }

      if (nextPassword !== nextPasswordConfirm) {
        setError("비밀번호와 비밀번호 확인이 일치하지 않습니다.");
        return;
      }
    }

    setError(null);
    setLocalNotice(null);
    setIsSubmitting(true);

    try {
      if (isSignup) {
        const guestSessionToken = window.localStorage.getItem(
          GUEST_SESSION_STORAGE_KEY,
        );
        await registerMember({
          email: nextEmail,
          password: nextPassword,
          nickname: nextNickname,
          guestSessionToken,
        });

        startTransition(() => {
          router.push(
            buildAuthHref("/account/login", {
              registered: true,
              nextHref,
            }),
          );
        });
        return;
      }

      await completeLogin({
        email: nextEmail,
        password: nextPassword,
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "인증 처리 중 오류가 발생했습니다.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    setLocalNotice(null);
    setIsSubmitting(true);

    try {
      await completeLogin({
        email: DEMO_MEMBER_EMAIL,
        password: DEMO_MEMBER_PASSWORD,
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "데모 로그인 중 오류가 발생했습니다.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="relative mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-[440px] flex-col justify-center gap-6 px-4 py-12 md:gap-8 md:px-6 md:py-16">
      <div className="absolute left-1/2 top-1/2 -z-10 size-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[rgba(0,88,188,0.05)] blur-[120px]" />
      <div className="flex flex-col gap-3 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--ui-color-primary)]">
          Account
        </p>
        <h1 className="text-3xl font-extrabold tracking-[-0.04em] text-[color:var(--ui-color-foreground)] md:text-4xl">
          {heading}
        </h1>
        <p className="font-medium tracking-tight text-[color:var(--ui-color-muted)]">
          {description}
        </p>
      </div>
      <div className="rounded-xl bg-[rgba(255,255,255,0.82)] p-6 shadow-[0_8px_24px_-4px_rgba(0,0,0,0.04)] backdrop-blur-xl md:p-10">
        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-5">
            {isSignup ? (
              <div className="flex flex-col gap-2">
                <label
                  className="text-sm font-semibold text-[color:var(--ui-color-foreground)]"
                  htmlFor="member-nickname"
                >
                  닉네임
                </label>
                <Input
                  id="member-nickname"
                  name="nickname"
                  placeholder="넥네임을 입력해 주세요"
                  autoComplete="nickname"
                  className="border-0 bg-[rgba(243,244,245,1)] px-4 py-4"
                  value={nickname}
                  onChange={(event) => setNickname(event.target.value)}
                  required
                />
              </div>
            ) : null}

            <div className="flex flex-col gap-2">
              <label
                className="text-sm font-semibold text-[color:var(--ui-color-foreground)]"
                htmlFor="member-email"
              >
                이메일 주소
              </label>
              <Input
                id="member-email"
                name="email"
                type="email"
                placeholder="example@email.com"
                autoComplete="email"
                className="border-0 bg-[rgba(243,244,245,1)] px-4 py-4"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <label
                className="text-sm font-semibold text-[color:var(--ui-color-foreground)]"
                htmlFor="member-password"
              >
                비밀번호
              </label>
              <Input
                id="member-password"
                name="password"
                type="password"
                placeholder="비밀번호를 입력해 주세요"
                autoComplete={isSignup ? "new-password" : "current-password"}
                className="border-0 bg-[rgba(243,244,245,1)] px-4 py-4"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>

            {isSignup ? (
              <div className="flex flex-col gap-2">
                <label
                  className="text-sm font-semibold text-[color:var(--ui-color-foreground)]"
                  htmlFor="member-password-confirm"
                >
                  비밀번호 확인
                </label>
                <Input
                  id="member-password-confirm"
                  name="passwordConfirm"
                  type="password"
                  placeholder="비밀번호를 한 번 더 입력해 주세요"
                  autoComplete="new-password"
                  className="border-0 bg-[rgba(243,244,245,1)] px-4 py-4"
                  value={passwordConfirm}
                  onChange={(event) => setPasswordConfirm(event.target.value)}
                  required
                />
              </div>
            ) : null}
          </div>

          {error ? (
            <p
              className="rounded-xl border border-[rgba(192,57,43,0.2)] bg-[rgba(192,57,43,0.08)] px-4 py-3 text-sm font-medium text-[#9f2f21]"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          {localNotice ? (
            <p
              className="rounded-xl border border-[rgba(33,112,74,0.18)] bg-[rgba(33,112,74,0.08)] px-4 py-3 text-sm font-medium text-[#216a48]"
              role="status"
            >
              {localNotice}
            </p>
          ) : null}

          <Button
            type="submit"
            className="w-full rounded-xl py-3.5 text-base font-semibold shadow-none hover:translate-y-0 hover:shadow-none"
            disabled={isSubmitting || isNavigating}
          >
            {primaryLabel}
          </Button>
          {!isSignup ? (
            <div className="rounded-xl border border-[rgba(0,88,188,0.14)] bg-[rgba(0,88,188,0.05)] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--ui-color-primary)]">
                Demo login
              </p>
              <p className="mt-2 text-sm leading-6 text-[color:var(--ui-color-muted)]">
                데모 계정으로 바로 로그인해 주문 요청과 주문 내역을 확인할 수 있습니다.
              </p>
              <p className="mt-2 text-xs font-medium text-[color:var(--ui-color-muted)]">
                {DEMO_MEMBER_EMAIL} / {DEMO_MEMBER_PASSWORD}
              </p>
              <Button
                type="button"
                variant="secondary"
                className="mt-4 w-full rounded-xl py-3 text-sm font-semibold"
                onClick={() => void handleDemoLogin()}
                disabled={isSubmitting || isNavigating}
              >
                데모 계정으로 로그인
              </Button>
            </div>
          ) : null}
        </form>
        <div className="mt-6 border-t border-[rgba(193,198,215,0.15)] pt-6 text-center">
          <p className="text-sm text-[color:var(--ui-color-muted)]">
            {isSignup ? "이미 계정이 있나요?" : "처음 이용하시나요?"}{" "}
            <Link
              href={alternate.href}
              className="font-semibold text-[color:var(--ui-color-primary)] transition-colors hover:text-[color:var(--ui-color-primary-container)]"
            >
              {alternate.label}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
