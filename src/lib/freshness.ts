import type { Freshness, SourceStamp } from "./types";

const LIVE_MS = 20 * 60 * 1000;
const FRESH_MS = 24 * 60 * 60 * 1000;

export function freshnessFor(stamp: Pick<SourceStamp, "updatedAt" | "status">, now = Date.now()): Freshness {
  if (stamp.status === "failed" || stamp.status === "missing") return "FAILED";
  if (!stamp.updatedAt) return "STALE";
  const age = now - new Date(stamp.updatedAt).getTime();
  if (Number.isNaN(age)) return "STALE";
  if (age <= LIVE_MS) return "LIVE";
  if (age <= FRESH_MS) return "FRESH";
  return "STALE";
}

export function formatWhen(iso: string | null, lang: "en" | "es"): string {
  if (!iso) return lang === "es" ? "Sin hora" : "No timestamp";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return lang === "es" ? "Hora inválida" : "Invalid time";
  return new Intl.DateTimeFormat(lang === "es" ? "es-MX" : "en-US", {
    timeZone: "America/Chicago",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function chicagoDayKey(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function waitingLabel(minutes: number, lang: "en" | "es"): string {
  if (minutes < 60) return lang === "es" ? `${minutes} min` : `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours < 24) {
    return lang === "es" ? `${hours} h ${rest} min` : `${hours}h ${rest}m`;
  }
  const days = Math.floor(hours / 24);
  return lang === "es" ? `${days} d` : `${days}d`;
}
