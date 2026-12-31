import type {
  ChecklistItem,
  DashboardSnapshot,
  DraftReply,
  FollowUpItem,
  LeadItem,
  PriorityItem,
  ScheduleJob,
  SourceStamp,
} from "./types";

const COMMERCIAL_ACCOUNT =
  /\b(menards|shawnee\s+psi|shawnee\s+village|caritas|mediacom|eagles|midwest|centerstone|dragonfly|edward\s+jones|emcor|home\s*goods|usm|p2|lkbk|karlee)\b/i;

const COMMERCIAL_WORK = /\b(commercial|business account|office clean|janitorial)\b/i;

const PROVIDER_WORK =
  /\b(provider|providers|onboarding|applicant|applicants|clock-?outs?|clock-?ins?|payroll|specialist|specialists|staffing|unassigned|uncovered|coverage|assignments?)\b/i;

function textOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(textOf).join(" ");
  if (value && typeof value === "object") return Object.values(value as Record<string, unknown>).map(textOf).join(" ");
  return "";
}

export function isCommercialText(value: unknown): boolean {
  const text = textOf(value);
  return COMMERCIAL_ACCOUNT.test(text) || COMMERCIAL_WORK.test(text);
}

export function isProviderText(value: unknown): boolean {
  return PROVIDER_WORK.test(textOf(value));
}

function isCommercialJob(job: ScheduleJob): boolean {
  return job.kind === "commercial" || isCommercialText(job);
}

function residentialJob(job: ScheduleJob): ScheduleJob {
  return {
    ...job,
    kind: "residential",
    specialist: null,
    unassigned: false,
  };
}

function keepLead(lead: LeadItem): boolean {
  return !isCommercialText(lead) && !isProviderText(lead);
}

function keepPriority(item: PriorityItem): boolean {
  return !isCommercialText(item) && !isProviderText(item);
}

function keepDraft(item: DraftReply): boolean {
  return !isCommercialText(item) && !isProviderText(item);
}

function keepFollowUp(item: FollowUpItem): boolean {
  if (item.kind === "provider") return false;
  return !isCommercialText(item) && !isProviderText(item);
}

function keepChecklist(item: ChecklistItem): boolean {
  return !isCommercialText(item) && !isProviderText(item);
}

function keepSource(source: SourceStamp): boolean {
  return source.id !== "providers" && !/provider/i.test(source.label) && !/proveedor/i.test(source.labelEs);
}

export function residentialSnapshot(snapshot: DashboardSnapshot): DashboardSnapshot {
  const priorities = snapshot.priorities.filter(keepPriority).map((item, index) => ({ ...item, rank: index + 1 }));
  return {
    ...snapshot,
    sources: snapshot.sources.filter(keepSource),
    priorities,
    drafts: snapshot.drafts.filter(keepDraft),
    leads: snapshot.leads.filter(keepLead),
    scheduleToday: snapshot.scheduleToday.filter((job) => !isCommercialJob(job)).map(residentialJob),
    scheduleTomorrow: snapshot.scheduleTomorrow.filter((job) => !isCommercialJob(job)).map(residentialJob),
    followUps: snapshot.followUps.filter(keepFollowUp),
    checklist: snapshot.checklist.filter(keepChecklist),
  };
}
