import { timingSafeEqual } from "node:crypto";
import { ensureLocalSyncToken } from "./store";

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export async function authorizeSync(request: Request): Promise<boolean> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  if (!token) return false;
  const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  const envToken = process.env.ANNA_DASHBOARD_SYNC_TOKEN?.trim() ?? "";
  if (envToken) return safeEqual(token, envToken);
  if (published) return false;
  const local = await ensureLocalSyncToken();
  return safeEqual(token, local);
}
