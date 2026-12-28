import type { GoalMetric, SourceStamp } from "./types";

export const REQUIRED_GOALS: Array<Omit<GoalMetric, "current" | "target"> & { target: number }> = [
  {
    id: "leads-sla",
    label: "New leads contacted within SLA",
    labelEs: "Leads nuevos contactados a tiempo",
    unit: "count",
    period: "Today",
    periodEs: "Hoy",
    sourceId: "leads",
    target: 5,
  },
  {
    id: "quotes-sent",
    label: "Quotes sent",
    labelEs: "Cotizaciones enviadas",
    unit: "count",
    period: "Today",
    periodEs: "Hoy",
    sourceId: "leads",
    target: 4,
  },
  {
    id: "bookings-closed",
    label: "Residential bookings closed",
    labelEs: "Reservas residenciales cerradas",
    unit: "count",
    period: "This week",
    periodEs: "Esta semana",
    sourceId: "schedule",
    target: 3,
  },
  {
    id: "recurring-added",
    label: "Recurring clients added",
    labelEs: "Clientes recurrentes agregados",
    unit: "count",
    period: "This month",
    periodEs: "Este mes",
    sourceId: "recurring",
    target: 3,
  },
  {
    id: "confirmations",
    label: "Next-day confirmations completed",
    labelEs: "Confirmaciones del día siguiente completadas",
    unit: "count",
    period: "Today",
    periodEs: "Hoy",
    sourceId: "schedule",
    target: 6,
  },
  {
    id: "followups-cleared",
    label: "Client follow-ups cleared",
    labelEs: "Seguimientos de clientes cerrados",
    unit: "count",
    period: "Today",
    periodEs: "Hoy",
    sourceId: "followups",
    target: 8,
  },
  {
    id: "lead-response",
    label: "Lead response time",
    labelEs: "Tiempo de respuesta a leads",
    unit: "minutes",
    period: "Business hours",
    periodEs: "Horario laboral",
    sourceId: "leads",
    target: 5,
  },
];

export function normalizeGoals(goals: GoalMetric[] | undefined, sources: SourceStamp[]): GoalMetric[] {
  const byId = new Map((goals ?? []).map((goal) => [goal.id, goal]));
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  return REQUIRED_GOALS.map((required) => {
    const incoming = byId.get(required.id);
    const source = sourceById.get(required.sourceId);
    const sourceMissing = !source || source.status === "missing" || source.status === "failed";
    const current =
      sourceMissing || incoming?.current == null || Number.isNaN(Number(incoming.current))
        ? null
        : Number(incoming.current);
    const target =
      incoming?.target == null || Number.isNaN(Number(incoming.target))
        ? required.target
        : Number(incoming.target);
    return {
      ...required,
      ...incoming,
      id: required.id,
      label: incoming?.label || required.label,
      labelEs: incoming?.labelEs || required.labelEs,
      unit: incoming?.unit || required.unit,
      period: incoming?.period || required.period,
      periodEs: incoming?.periodEs || required.periodEs,
      sourceId: required.sourceId,
      current,
      target,
    };
  });
}

export function formatGoalValue(value: number | null, unit: GoalMetric["unit"], lang: "en" | "es"): string {
  if (value == null) return "Missing";
  if (unit === "minutes") return lang === "es" ? `${value} min` : `${value} min`;
  if (unit === "percent") return `${value}%`;
  return String(value);
}
