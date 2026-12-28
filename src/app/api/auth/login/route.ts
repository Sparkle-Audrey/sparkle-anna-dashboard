import {
  checkPasscode,
  clearLoginFailures,
  createSession,
  loginBlocked,
  passcodeConfigured,
  recordLoginFailure,
  sameOriginWrite,
  sessionCookie,
} from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOriginWrite(request)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!(await passcodeConfigured())) {
    return Response.json({ error: "passcode_unset" }, { status: 503 });
  }
  if (await loginBlocked(request)) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }

  let passcode = "";
  try {
    const body = (await request.json()) as { passcode?: unknown };
    passcode = typeof body.passcode === "string" ? body.passcode : "";
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!passcode || passcode.length > 200) {
    await recordLoginFailure(request);
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!(await checkPasscode(passcode))) {
    await recordLoginFailure(request);
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  await clearLoginFailures(request);
  const session = await createSession();
  return Response.json(
    { ok: true },
    {
      headers: {
        "cache-control": "private, no-store",
        "set-cookie": sessionCookie(request, session.cookieValue, session.maxAge),
      },
    },
  );
}
