export function resolveApiBaseUrl() {
  const publicApiUrl =
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

  return process.env.API_SERVER_BASE_URL ?? publicApiUrl;
}
