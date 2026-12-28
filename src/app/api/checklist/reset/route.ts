import { requireIdentity } from "../../../../../cursor/identity";
import { resetChecklist } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const snapshot = await resetChecklist();
  return Response.json(snapshot, { headers: { "cache-control": "private, no-store" } });
}
