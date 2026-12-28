import { requireIdentity } from "../../../../cursor/identity";
import { getSnapshot } from "@/lib/store";
import { authorizeSync } from "@/lib/sync-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await authorizeSync(request))) {
    const identity = await requireIdentity(request);
    if (identity instanceof Response) return identity;
  }
  const snapshot = await getSnapshot();
  return Response.json(
    { ok: true, updatedAt: snapshot.updatedAt, isSample: snapshot.isSample },
    { headers: { "cache-control": "private, no-store" } },
  );
}
