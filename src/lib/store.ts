import { residentialSnapshot } from "./anna-scope";
import { chicagoDayKey } from "./freshness";
import { normalizeGoals } from "./goals";
import { dedupeLeads } from "./leads";
import { normalizeSnapshot } from "./normalize";
import { sanitizeValue } from "./sanitize";
import { buildSampleSnapshot } from "./sample";
import { sql } from "./db";
import type { ChecklistItem, DashboardSnapshot } from "./types";

const SNAPSHOT_ID = "anna-ops";

async function readStored(): Promise<DashboardSnapshot | null> {
  const rows = await sql<{ payload: DashboardSnapshot; is_sample: boolean; updated_at: string }>(
    "select payload, is_sample, updated_at from dashboard_snapshots where id = $1",
    [SNAPSHOT_ID],
  );
  if (!rows[0]) return null;
  const payload = typeof rows[0].payload === "string" ? JSON.parse(rows[0].payload) : rows[0].payload;
  return {
    ...payload,
    isSample: rows[0].is_sample,
    updatedAt: new Date(rows[0].updated_at).toISOString(),
  };
}

async function writeStored(snapshot: DashboardSnapshot): Promise<void> {
  await sql(
    `insert into dashboard_snapshots (id, payload, is_sample, updated_at)
     values ($1, $2::jsonb, $3, $4)
     on conflict (id) do update set payload = excluded.payload, is_sample = excluded.is_sample, updated_at = excluded.updated_at`,
    [SNAPSHOT_ID, JSON.stringify(snapshot), snapshot.isSample, snapshot.updatedAt],
  );
}

async function applyChecklist(snapshot: DashboardSnapshot): Promise<DashboardSnapshot> {
  const day = chicagoDayKey();
  const rows = await sql<{ item_id: string; done: boolean; day_key: string }>(
    "select item_id, done, day_key from checklist_checks where day_key = $1",
    [day],
  );
  const done = new Map(rows.map((row) => [row.item_id, row.done]));
  return {
    ...snapshot,
    checklist: snapshot.checklist.map((item) => ({
      ...item,
      done: done.has(item.id) ? Boolean(done.get(item.id)) : item.done,
    })),
  };
}

export async function getSnapshot(): Promise<DashboardSnapshot> {
  const stored = await readStored();
  const base = stored ?? buildSampleSnapshot();
  if (!stored) await writeStored(base);
  const normalized = normalizeSnapshot(base, buildSampleSnapshot());
  const withGoals = {
    ...normalized,
    leads: dedupeLeads(normalized.leads),
    goals: normalizeGoals(normalized.goals, normalized.sources),
  };
  return sanitizeValue(residentialSnapshot(await applyChecklist(withGoals))) as DashboardSnapshot;
}

export async function saveSnapshot(input: unknown): Promise<DashboardSnapshot> {
  const current = await getSnapshot();
  const next = normalizeSnapshot(
    {
      ...(typeof input === "object" && input ? input : {}),
      isSample: false,
      updatedAt: new Date().toISOString(),
    },
    current,
  );
  await writeStored(residentialSnapshot(next));
  return getSnapshot();
}

export async function toggleChecklist(itemId: string): Promise<ChecklistItem | null> {
  const snapshot = await getSnapshot();
  const item = snapshot.checklist.find((entry) => entry.id === itemId);
  if (!item) return null;
  const day = chicagoDayKey();
  const nextDone = !item.done;
  await sql(
    `insert into checklist_checks (item_id, done, day_key, updated_at)
     values ($1, $2, $3, now())
     on conflict (item_id) do update set done = excluded.done, day_key = excluded.day_key, updated_at = now()`,
    [itemId, nextDone, day],
  );
  return { ...item, done: nextDone };
}

export async function resetChecklist(): Promise<DashboardSnapshot> {
  const day = chicagoDayKey();
  await sql("delete from checklist_checks where day_key = $1", [day]);
  const snapshot = await getSnapshot();
  const resetItems = snapshot.checklist.map((item) => ({ ...item, done: false }));
  await writeStored({ ...snapshot, checklist: resetItems });
  return getSnapshot();
}

export { sql };

export async function getSecret(name: string): Promise<string | null> {
  const rows = await sql<{ value: string }>("select value from app_secrets where name = $1", [name]);
  return rows[0]?.value ?? null;
}

export async function ensureLocalSecret(name: string, create: () => string): Promise<string> {
  const existing = await getSecret(name);
  if (existing) return existing;
  const value = create();
  await sql("insert into app_secrets (name, value) values ($1, $2) on conflict (name) do nothing", [name, value]);
  return (await getSecret(name)) ?? value;
}
