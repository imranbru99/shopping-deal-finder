import { APP_PREFIXES } from "./constants";

export function formatMoney(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export function parseDollarsToCents(raw: string) {
  const cleaned = raw.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents)) return null;
  return cents;
}

export function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(value);
}

export function formatWhen(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(value);
}

export function startOfWeek(date = new Date()) {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = day === 0 ? 6 : day - 1;
  copy.setHours(0, 0, 0, 0);
  copy.setDate(copy.getDate() - diff);
  return copy;
}

export function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function toDatetimeLocal(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function weekSeries(dates: Date[], weeks = 8) {
  const start = startOfWeek(new Date());
  const buckets = Array.from({ length: weeks }, (_, index) => {
    const weekStart = addDays(start, (index - (weeks - 1)) * 7);
    return {
      start: weekStart,
      label: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(weekStart),
      value: 0,
    };
  });
  for (const date of dates) {
    const time = date.getTime();
    for (let index = 0; index < buckets.length; index += 1) {
      const bucket = buckets[index];
      const end = addDays(bucket.start, 7).getTime();
      if (time >= bucket.start.getTime() && time < end) {
        bucket.value += 1;
        break;
      }
    }
  }
  return buckets.map(({ label, value }) => ({ label, value }));
}

export function parseFeatures(value: string) {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) return parsed;
  } catch {
    return value.split("\n").map((line) => line.trim()).filter(Boolean);
  }
  return value.split("\n").map((line) => line.trim()).filter(Boolean);
}

export function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function formChecked(formData: FormData, key: string) {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

export function safeNext(value: string) {
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("://")) {
    return "/dashboard";
  }
  const ok = APP_PREFIXES.some((prefix) => value === prefix || value.startsWith(`${prefix}/`) || value.startsWith(`${prefix}?`));
  return ok ? value : "/dashboard";
}

export function pageWindow(raw: string | undefined, size = 12) {
  const page = Math.max(1, Number.parseInt(raw || "1", 10) || 1);
  return { page, size, skip: (page - 1) * size };
}

export function moneyOrError(raw: string, label: string) {
  if (!raw) return { error: `Enter ${label}.` as const };
  const cents = parseDollarsToCents(raw);
  if (cents == null) return { error: `Enter ${label} like 41.50.` as const };
  if (cents < 1) return { error: `${label} must be at least $0.01.` as const };
  if (cents > 10_000_000) return { error: `${label} must stay under $100,000.` as const };
  return { cents };
}
