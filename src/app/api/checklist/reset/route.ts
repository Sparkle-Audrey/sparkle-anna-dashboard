import { resetChecklist } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST() {
  const snapshot = await resetChecklist();
  return Response.json(snapshot, { headers: { "cache-control": "private, no-store" } });
}
