const MONEY_KEY =
  /(^|[_\-\s])(price|pricing|amount|total|balance|payroll|invoice|quoted?amount|quoted_amount|cost|fee|revenue|payment|usd|dollar|wage|compensation|profit|margin|deposit|refund)([_\-\s]|$)/i;

const MONEY_TEXT =
  /(?:\$|usd\s*|us\$)\s*\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s*(?:usd|dollars?)/gi;

export function stripMoneyText(value: string): string {
  return value.replace(MONEY_TEXT, "").replace(/\s{2,}/g, " ").trim();
}

export function sanitizeValue(value: unknown): unknown {
  if (typeof value === "string") return stripMoneyText(value);
  if (typeof value === "number" || typeof value === "boolean" || value == null) return value;
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (MONEY_KEY.test(key)) continue;
      out[key] = sanitizeValue(nested);
    }
    return out;
  }
  return value;
}

export function containsDollarSign(value: unknown): boolean {
  if (typeof value === "string") return value.includes("$");
  if (Array.isArray(value)) return value.some(containsDollarSign);
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).some(containsDollarSign);
  }
  return false;
}
