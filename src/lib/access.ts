import { authorizeSync } from "./sync-auth";
import { readSession, sameOriginWrite } from "./session";

export async function authorizeDashboard(request: Request, mutating = false): Promise<boolean> {
  if (await authorizeSync(request)) return true;
  if (mutating && !sameOriginWrite(request)) return false;
  return (await readSession(request)) !== null;
}

export function unauthorized(): Response {
  return Response.json({ error: "unauthorized" }, { status: 401, headers: { "cache-control": "private, no-store" } });
}
