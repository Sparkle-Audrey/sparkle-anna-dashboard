import { authorizeDashboard, unauthorized } from "@/lib/access";
import { toggleChecklist } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await authorizeDashboard(request, true))) return unauthorized();
  const { id } = await context.params;
  const item = await toggleChecklist(decodeURIComponent(id));
  if (!item) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json(item, { headers: { "cache-control": "private, no-store" } });
}
