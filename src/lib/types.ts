export const LEAD_SOURCES = [
  "Quo",
  "Gmail",
  "Website / Rebolt",
  "Meta Ads",
  "Google LSA",
  "Other",
] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number];
export type LeadSourceFilter = "All" | LeadSource;
export type Channel = "Text" | "Email" | "PHONE ONLY — DO NOT TEXT";
export type Freshness = "LIVE" | "FRESH" | "STALE" | "FAILED" | "SAMPLE";
export type Lang = "en" | "es";
export type ChecklistGroup = "morning" | "midday" | "endOfDay";
export type GoalUnit = "count" | "minutes" | "percent";

export interface SourceStamp {
  id: string;
  label: string;
  labelEs: string;
  updatedAt: string | null;
  status: "ok" | "failed" | "missing";
  error?: string;
}

export interface PriorityItem {
  id: string;
  rank: number;
  title: string;
  titleEs: string;
  detail: string;
  detailEs: string;
}

export interface DraftReply {
  id: string;
  kind: "client" | "quote" | "reschedule";
  recipient: string;
  channel: Channel;
  body: string;
  backTranslationEs: string;
}

export interface GoalMetric {
  id: string;
  label: string;
  labelEs: string;
  current: number | null;
  target: number | null;
  unit: GoalUnit;
  period: string;
  periodEs: string;
  sourceId: string;
}

export interface LeadItem {
  id: string;
  clientName: string;
  town: string;
  serviceType: string;
  serviceTypeEs: string;
  waitingMinutes: number;
  preferredChannel: Channel;
  source: LeadSource;
  nextStep: string;
  nextStepEs: string;
  needsDirectNumber?: boolean;
}

export interface ScheduleJob {
  id: string;
  day: "today" | "tomorrow";
  timeWindow: string;
  clientName: string;
  serviceType: string;
  serviceTypeEs: string;
  specialist: string | null;
  confirmation: "confirmed" | "pending" | "unconfirmed";
  unassigned: boolean;
  kind: "residential" | "commercial";
}

export interface FollowUpItem {
  id: string;
  kind: "reschedule" | "skip" | "missedCall" | "provider";
  title: string;
  titleEs: string;
  detail: string;
  detailEs: string;
  nextStep: string;
  nextStepEs: string;
}

export interface ChecklistItem {
  id: string;
  group: ChecklistGroup;
  label: string;
  labelEs: string;
  done: boolean;
}

export interface DashboardSnapshot {
  isSample: boolean;
  updatedAt: string;
  timezone: "America/Chicago";
  sources: SourceStamp[];
  priorities: PriorityItem[];
  drafts: DraftReply[];
  goals: GoalMetric[];
  leads: LeadItem[];
  scheduleToday: ScheduleJob[];
  scheduleTomorrow: ScheduleJob[];
  followUps: FollowUpItem[];
  checklist: ChecklistItem[];
}

export interface HealthResponse {
  ok: true;
  updatedAt: string;
  isSample: boolean;
}
