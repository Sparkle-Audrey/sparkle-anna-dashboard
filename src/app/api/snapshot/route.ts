import { requireIdentity } from "../../../../cursor/identity";
import { containsDollarSign, sanitizeValue } from "@/lib/sanitize";
import { getSnapshot, saveSnapshot } from "@/lib/store";
import { authorizeSync } from "@/lib/sync-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await authorizeSync(request))) {
    const identity = await requireIdentity(request);
    if (identity instanceof Response) return identity;
  }
  const snapshot = sanitizeValue(await getSnapshot());
  return Response.json(snapshot, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request) {
  if (!(await authorizeSync(request))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const snapshot = await saveSnapshot(body);
  if (containsDollarSign(snapshot)) {
    return Response.json({ error: "financial_fields_blocked" }, { status: 422 });
  }
  return Response.json(sanitizeValue(snapshot), { headers: { "cache-control": "private, no-store" } });
}
