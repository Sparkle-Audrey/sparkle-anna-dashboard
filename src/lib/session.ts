import { createHmac, randomBytes } from "node:crypto";
import { safeEqual, isPublished } from "./safe-equal";
import { sql } from "./db";
import { ensureLocalSecret } from "./store";

export const SESSION_COOKIE = "anna_ops_session";
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_FAILURES = 8;
const WINDOW_MS = 15 * 60 * 1000;

function cookieSecure(request: Request): boolean {
  if (isPublished()) return true;
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwarded === "https") return true;
  return new URL(request.url).protocol === "https:";
}

export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  return (forwarded || realIp || "local").slice(0, 128);
}

async function signingKey(): Promise<string> {
  return ensureLocalSecret("SESSION_SIGNING_KEY", () => randomBytes(32).toString("hex"));
}

async function expectedPasscode(): Promise<string | null> {
  const envPasscode = process.env.ANNA_DASHBOARD_PASSCODE?.trim() ?? "";
  if (envPasscode) return envPasscode;
  if (isPublished()) return null;
  return ensureLocalSecret("ANNA_DASHBOARD_PASSCODE", () => `local-${randomBytes(9).toString("base64url")}`);
}

function sign(sessionId: string, expiresAt: number, key: string): string {
  return createHmac("sha256", key).update(`${sessionId}.${expiresAt}`).digest("base64url");
}

function readCookie(request: Request): string {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) return rest.join("=");
  }
  return "";
}

export function sessionCookie(request: Request, value: string, maxAge: number): string {
  const parts = [
    `${SESSION_COOKIE}=${value}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (cookieSecure(request)) parts.push("Secure");
  return parts.join("; ");
}

export async function passcodeConfigured(): Promise<boolean> {
  return (await expectedPasscode()) !== null;
}

export async function checkPasscode(candidate: string): Promise<boolean> {
  const expected = await expectedPasscode();
  const probe = expected ?? "passcode-unset";
  const matched = safeEqual(candidate, probe);
  return Boolean(expected) && matched;
}

export async function loginBlocked(request: Request): Promise<boolean> {
  const key = clientKey(request);
  const rows = await sql<{ failures: number; window_started_at: string }>(
    "select failures, window_started_at from login_failures where client_key = $1",
    [key],
  );
  const row = rows[0];
  if (!row) return false;
  const started = new Date(row.window_started_at).getTime();
  if (Date.now() - started > WINDOW_MS) {
    await sql("delete from login_failures where client_key = $1", [key]);
    return false;
  }
  return row.failures >= MAX_FAILURES;
}

export async function recordLoginFailure(request: Request): Promise<void> {
  const key = clientKey(request);
  const rows = await sql<{ failures: number; window_started_at: string }>(
    "select failures, window_started_at from login_failures where client_key = $1",
    [key],
  );
  const row = rows[0];
  const started = row ? new Date(row.window_started_at).getTime() : 0;
  if (!row || Date.now() - started > WINDOW_MS) {
    await sql(
      `insert into login_failures (client_key, failures, window_started_at)
       values ($1, 1, now())
       on conflict (client_key) do update set failures = 1, window_started_at = now()`,
      [key],
    );
    return;
  }
  await sql("update login_failures set failures = failures + 1 where client_key = $1", [key]);
}

export async function clearLoginFailures(request: Request): Promise<void> {
  await sql("delete from login_failures where client_key = $1", [clientKey(request)]);
}

export async function createSession(): Promise<{ cookieValue: string; maxAge: number }> {
  const sessionId = randomBytes(24).toString("base64url");
  const expiresAt = Date.now() + SESSION_MS;
  await sql("insert into dashboard_sessions (id, expires_at) values ($1, $2)", [
    sessionId,
    new Date(expiresAt).toISOString(),
  ]);
  const signature = sign(sessionId, expiresAt, await signingKey());
  return { cookieValue: `${sessionId}.${expiresAt}.${signature}`, maxAge: Math.floor(SESSION_MS / 1000) };
}

export async function readSession(request: Request): Promise<string | null> {
  const raw = readCookie(request);
  const [sessionId, expiresRaw, signature] = raw.split(".");
  if (!sessionId || !expiresRaw || !signature) return null;
  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;
  const expected = sign(sessionId, expiresAt, await signingKey());
  if (!safeEqual(signature, expected)) return null;
  const rows = await sql<{ id: string }>(
    "select id from dashboard_sessions where id = $1 and expires_at > now()",
    [sessionId],
  );
  return rows[0]?.id ?? null;
}

export async function destroySession(request: Request): Promise<void> {
  const sessionId = await readSession(request);
  if (sessionId) await sql("delete from dashboard_sessions where id = $1", [sessionId]);
}

export function sameOriginWrite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return true;
  if (site) return false;
  const origin = request.headers.get("origin");
  return Boolean(origin && origin !== "null");
}
