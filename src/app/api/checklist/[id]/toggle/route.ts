import { toggleChecklist } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const item = await toggleChecklist(decodeURIComponent(id));
  if (!item) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json(item, { headers: { "cache-control": "private, no-store" } });
}
