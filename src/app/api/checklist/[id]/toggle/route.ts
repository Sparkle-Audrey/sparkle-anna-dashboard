import { requireIdentity } from "../../../../../../cursor/identity";
import { toggleChecklist } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const { id } = await context.params;
  const item = await toggleChecklist(decodeURIComponent(id));
  if (!item) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json(item, { headers: { "cache-control": "private, no-store" } });
}
