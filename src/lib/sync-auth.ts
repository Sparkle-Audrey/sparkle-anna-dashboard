import { safeEqual, isPublished } from "./safe-equal";
import { ensureLocalSecret, getSecret } from "./store";

export function bearerToken(request: Request): string {
  const header = request.headers.get("authorization") ?? "";
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
}

export async function authorizeSync(request: Request): Promise<boolean> {
  const token = bearerToken(request);
  if (!token) return false;
  const envToken = process.env.ANNA_DASHBOARD_SYNC_TOKEN?.trim() ?? "";
  if (envToken) return safeEqual(token, envToken);
  if (isPublished()) return false;
  const local = await ensureLocalSecret("ANNA_DASHBOARD_SYNC_TOKEN", () => `local-${crypto.randomUUID()}`);
  const stored = (await getSecret("ANNA_DASHBOARD_SYNC_TOKEN")) ?? local;
  return safeEqual(token, stored);
}
