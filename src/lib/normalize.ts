import { normalizeGoals } from "./goals";
import { dedupeLeads, normalizeSource } from "./leads";
import { sanitizeValue } from "./sanitize";
import type {
  Channel,
  ChecklistItem,
  DashboardSnapshot,
  DraftReply,
  FollowUpItem,
  LeadItem,
  PriorityItem,
  ScheduleJob,
  SourceStamp,
} from "./types";

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asChannel(value: unknown): Channel {
  const raw = String(value ?? "");
  if (/phone only|do not text|call only/i.test(raw)) return "PHONE ONLY — DO NOT TEXT";
  if (/email|mail/i.test(raw)) return "Email";
  return "Text";
}

export function normalizeSnapshot(input: unknown, fallback: DashboardSnapshot): DashboardSnapshot {
  const clean = sanitizeValue(input) as Record<string, unknown>;
  const sources: SourceStamp[] = Array.isArray(clean.sources)
    ? (clean.sources as SourceStamp[]).map((source) => ({
        id: asString(source.id, "unknown"),
        label: asString(source.label, "Source"),
        labelEs: asString(source.labelEs, asString(source.label, "Fuente")),
        updatedAt: source.updatedAt ? asString(source.updatedAt) : null,
        status: source.status === "failed" || source.status === "missing" ? source.status : "ok",
        error: source.error ? asString(source.error) : undefined,
      }))
    : fallback.sources;

  const leadsRaw = Array.isArray(clean.leads) ? (clean.leads as Record<string, unknown>[]) : [];
  const leads: LeadItem[] = leadsRaw.map((lead, index) => ({
    id: asString(lead.id, `lead-${index}`),
    clientName: asString(lead.clientName, "Unknown client"),
    town: asString(lead.town, "Unknown town"),
    serviceType: asString(lead.serviceType, "Clean"),
    serviceTypeEs: asString(lead.serviceTypeEs, asString(lead.serviceType, "Limpieza")),
    waitingMinutes: asNumber(lead.waitingMinutes, 0),
    preferredChannel: asChannel(lead.preferredChannel),
    source: normalizeSource(lead.source),
    nextStep: asString(lead.nextStep, "Follow up"),
    nextStepEs: asString(lead.nextStepEs, asString(lead.nextStep, "Dar seguimiento")),
    needsDirectNumber: Boolean(lead.needsDirectNumber),
  }));

  const snapshot: DashboardSnapshot = {
    isSample: Boolean(clean.isSample ?? fallback.isSample),
    updatedAt: asString(clean.updatedAt, new Date().toISOString()),
    timezone: "America/Chicago",
    sources,
    priorities: Array.isArray(clean.priorities) ? (clean.priorities as PriorityItem[]) : fallback.priorities,
    drafts: Array.isArray(clean.drafts) ? (clean.drafts as DraftReply[]) : fallback.drafts,
    goals: normalizeGoals(Array.isArray(clean.goals) ? (clean.goals as DashboardSnapshot["goals"]) : fallback.goals, sources),
    leads: dedupeLeads(leads.length ? leads : fallback.leads),
    scheduleToday: Array.isArray(clean.scheduleToday)
      ? (clean.scheduleToday as ScheduleJob[])
      : fallback.scheduleToday,
    scheduleTomorrow: Array.isArray(clean.scheduleTomorrow)
      ? (clean.scheduleTomorrow as ScheduleJob[])
      : fallback.scheduleTomorrow,
    followUps: Array.isArray(clean.followUps) ? (clean.followUps as FollowUpItem[]) : fallback.followUps,
    checklist: Array.isArray(clean.checklist) ? (clean.checklist as ChecklistItem[]) : fallback.checklist,
  };

  return sanitizeValue(snapshot) as DashboardSnapshot;
}
