import { authorizeDashboard, unauthorized } from "@/lib/access";
import { resetChecklist } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await authorizeDashboard(request, true))) return unauthorized();
  const snapshot = await resetChecklist();
  return Response.json(snapshot, { headers: { "cache-control": "private, no-store" } });
}
