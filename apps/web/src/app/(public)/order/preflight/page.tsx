import { PreflightClient } from "./_components/preflight-client";

export default async function OrderPreflightPage({
  searchParams,
}: {
  searchParams: Promise<{ job?: string | string[] }>;
}) {
  const { job } = await searchParams;
  const jobId = Array.isArray(job) ? job[0] : job;

  return <PreflightClient jobId={jobId} />;
}
