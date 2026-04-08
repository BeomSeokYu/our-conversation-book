import { AccountAuthFormClient } from "./_components/account-auth-form-client";

function normalizeNextHref(value?: string | string[]) {
  const nextHref = Array.isArray(value) ? value[0] : value;

  if (!nextHref || !nextHref.startsWith("/") || nextHref.startsWith("//")) {
    return null;
  }

  return nextHref;
}

export default async function AccountLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string | string[]; next?: string | string[] }>;
}) {
  const { registered, next } = await searchParams;
  const isRegistered =
    (Array.isArray(registered) ? registered[0] : registered) === "1";
  const nextHref = normalizeNextHref(next);

  return (
    <AccountAuthFormClient
      mode="login"
      nextHref={nextHref}
      notice={
        isRegistered
          ? "회원가입이 완료되었습니다. 이제 로그인해 내 서재와 주문 내역을 확인해 보세요."
          : null
      }
    />
  );
}
