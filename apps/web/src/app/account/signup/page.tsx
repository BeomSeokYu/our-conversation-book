import { AccountAuthFormClient } from "../login/_components/account-auth-form-client";

function normalizeNextHref(value?: string | string[]) {
  const nextHref = Array.isArray(value) ? value[0] : value;

  if (!nextHref || !nextHref.startsWith("/") || nextHref.startsWith("//")) {
    return null;
  }

  return nextHref;
}

export default async function AccountSignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;

  return (
    <AccountAuthFormClient
      mode="signup"
      nextHref={normalizeNextHref(next)}
    />
  );
}
