import { destroySession, sameOriginWrite, sessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOriginWrite(request)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  await destroySession(request);
  return Response.json(
    { ok: true },
    {
      headers: {
        "cache-control": "private, no-store",
        "set-cookie": sessionCookie(request, "", 0),
      },
    },
  );
}
