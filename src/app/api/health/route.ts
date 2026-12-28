import { getSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await getSnapshot();
  return Response.json(
    { ok: true, updatedAt: snapshot.updatedAt, isSample: snapshot.isSample },
    { headers: { "cache-control": "private, no-store" } },
  );
}
