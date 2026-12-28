import { readSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const sessionId = await readSession(request);
  if (!sessionId) {
    return Response.json({ error: "unauthorized" }, { status: 401, headers: { "cache-control": "private, no-store" } });
  }
  return Response.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
}
