const numbers = new Intl.NumberFormat("pt-BR");
const decimals = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const DAY_MS = 24 * 60 * 60 * 1_000;

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dateTimeFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});
const relativeFormat = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
const timeFormat = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });
const weekdayFormat = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

const STEPS: readonly { unit: Intl.RelativeTimeFormatUnit; ms: number }[] = [
  { unit: "year", ms: 365 * DAY_MS },
  { unit: "month", ms: 30 * DAY_MS },
  { unit: "week", ms: 7 * DAY_MS },
  { unit: "day", ms: DAY_MS },
  { unit: "hour", ms: 60 * 60 * 1_000 },
  { unit: "minute", ms: 60 * 1_000 },
];

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

function calendarDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function formatDayHeading(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const daysAgo = Math.round((calendarDay(now) - calendarDay(date)) / DAY_MS);
  if (daysAgo === 0) return "Hoje";
  if (daysAgo === 1) return "Ontem";
  const label = weekdayFormat.format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatRelative(iso: string, now = Date.now()): string {
  const elapsed = Date.parse(iso) - now;
  const step = STEPS.find(({ ms }) => Math.abs(elapsed) >= ms);
  return step ? relativeFormat.format(Math.round(elapsed / step.ms), step.unit) : "agora há pouco";
}

export function formatDecimal(value: number): string {
  return decimals.format(value);
}

export function plural(count: number, one: string, other: string): string {
  return `${numbers.format(count)} ${count >= 1 && count < 2 ? one : other}`;
}

const MINOR_WORDS = new Set([
  "o",
  "a",
  "os",
  "as",
  "um",
  "uma",
  "de",
  "da",
  "do",
  "das",
  "dos",
  "e",
  "na",
  "no",
  "nas",
  "nos",
  "em",
]);

export function initials(name: string): string {
  const bare = name.replace(/\([^)]*\)/g, " ").trim() || name.trim();
  const all = bare.split(/\s+/).filter(Boolean);
  const meaningful = all.filter((word) => !MINOR_WORDS.has(word.toLowerCase()));
  const words = meaningful.length > 0 ? meaningful : all;
  const first = words[0] ?? "";
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  const letters = last ? `${first[0] ?? ""}${last[0] ?? ""}` : first.slice(0, 2);
  return letters.toUpperCase();
}

export function firstLetter(name: string): string {
  return (/[\p{L}\p{N}]/u.exec(name)?.[0] ?? "").toUpperCase();
}
