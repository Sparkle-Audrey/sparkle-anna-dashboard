import { LEAD_SOURCES, type LeadItem, type LeadSource } from "./types";

export function normalizeSource(value: unknown): LeadSource {
  const raw = String(value ?? "").trim().toLowerCase();
  if (raw.includes("quo") || raw.includes("phone") || raw.includes("call") || raw.includes("sms")) return "Quo";
  if (raw.includes("gmail") || raw.includes("email") || raw.includes("mail")) return "Gmail";
  if (raw.includes("rebolt") || raw.includes("website") || raw.includes("form")) return "Website / Rebolt";
  if (raw.includes("meta") || raw.includes("facebook") || raw.includes("instagram")) return "Meta Ads";
  if (raw.includes("lsa") || raw.includes("local service")) return "Google LSA";
  if ((LEAD_SOURCES as readonly string[]).includes(String(value))) return value as LeadSource;
  return "Other";
}

function dedupeKey(lead: LeadItem): string {
  return `${lead.clientName.trim().toLowerCase()}|${lead.town.trim().toLowerCase()}|${lead.serviceType.trim().toLowerCase()}`;
}

export function dedupeLeads(leads: LeadItem[]): LeadItem[] {
  const byId = new Map<string, LeadItem>();
  const byPerson = new Map<string, LeadItem>();
  for (const lead of leads) {
    const existingId = byId.get(lead.id);
    const existingPerson = byPerson.get(dedupeKey(lead));
    const current = existingId ?? existingPerson;
    if (!current || lead.waitingMinutes < current.waitingMinutes) {
      if (current) {
        byId.delete(current.id);
        byPerson.delete(dedupeKey(current));
      }
      byId.set(lead.id, lead);
      byPerson.set(dedupeKey(lead), lead);
    }
  }
  return [...byId.values()].sort((a, b) => b.waitingMinutes - a.waitingMinutes);
}
