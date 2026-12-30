import { plural } from "@/utils/format";
import type { Campaign, CampaignMember, CampaignSession } from "@/types/campaigns";

const DAY_MS = 24 * 60 * 60 * 1_000;
const SESSION_LENGTH_MS = 6 * 60 * 60 * 1_000;
const WEEK_DAYS = 7;
const NAMED_LIMIT = 2;

const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "long" });
const dayAndMonth = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });
const names = new Intl.ListFormat("pt-BR", { type: "conjunction" });

function daysAhead(date: Date, now: Date) {
  const day = (value: Date) => Date.UTC(value.getFullYear(), value.getMonth(), value.getDate());
  return Math.round((day(date) - day(now)) / DAY_MS);
}

function hour(date: Date) {
  const minutes = date.getMinutes();
  return `${date.getHours()}h${minutes ? String(minutes).padStart(2, "0") : ""}`;
}

function dayName(date: Date, now: Date) {
  const ahead = daysAhead(date, now);
  if (ahead === -1) return "Ontem";
  if (ahead === 0) return "Hoje";
  if (ahead === 1) return "Amanhã";
  if (ahead >= WEEK_DAYS) return dayAndMonth.format(date);
  const name = weekday.format(date).replace("-feira", "");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function knowsSessions(campaign: Campaign) {
  return campaign.nextSessionAt !== undefined;
}

export function upcomingSession(at: string | null | undefined, now = new Date()) {
  return at && Date.parse(at) + SESSION_LENGTH_MS > now.getTime() ? at : null;
}

export function sessionLabel(at: string, now = new Date()) {
  const date = new Date(at);
  return `${dayName(date, now)}, ${hour(date)}`;
}

export function sessionCountdown(at: string, now = new Date()) {
  const ahead = daysAhead(new Date(at), now);
  return [sessionLabel(at, now), ahead > 1 && `faltam ${ahead} dias`].filter(Boolean).join(" · ");
}

export function sessionReminder(name: string, at: string, link: string) {
  const date = new Date(at);
  return `${name}\nPróxima sessão: ${weekday.format(date)}, ${dayAndMonth.format(date)}, ${hour(date)}\n${link}`;
}

export function toLocalInput(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function listed(people: readonly CampaignMember[]) {
  return people.length > NAMED_LIMIT
    ? plural(people.length, "pessoa", "pessoas")
    : names.format(people.map(({ displayName }) => displayName ?? "quem está sem nome"));
}

export function answersLine(
  players: readonly CampaignMember[],
  answers: CampaignSession["answers"],
) {
  const goingOf = new Map(answers.map(({ userId, going }) => [userId, going]));
  const confirmed = players.filter(({ userId }) => goingOf.get(userId) === true);
  const declined = players.filter(({ userId }) => goingOf.get(userId) === false);
  const missing = players.filter(({ userId }) => !goingOf.has(userId));
  if (players.length === 0) return "Ninguém joga nesta campanha ainda.";
  if (missing.length === players.length) return "Ninguém respondeu ainda.";
  if (confirmed.length === players.length) return "Todo mundo confirmou.";
  return [
    confirmed.length > 0 && `${plural(confirmed.length, "confirmou", "confirmaram")}.`,
    declined.length > 0 && `${listed(declined)} ${declined.length === 1 ? "não vai" : "não vão"}.`,
    missing.length > 0 && `${missing.length === 1 ? "Falta" : "Faltam"} ${listed(missing)}.`,
  ]
    .filter(Boolean)
    .join(" ");
}
