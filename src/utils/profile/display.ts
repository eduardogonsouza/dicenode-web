import type { UserProfile } from "@/types/profile";
import { plural } from "@/utils/format";
import { DAYS, TURNS } from "@/utils/profile/options";

const listFormat = new Intl.ListFormat("pt-BR");

export function availabilityRows(slots: string[]) {
  return TURNS.map(({ value, label }) => ({
    turn: value,
    label,
    days: DAYS.map((day) => slots.includes(`${day.value}-${value}`)),
  })).filter((row) => row.days.includes(true));
}

export function availabilityLines(slots: string[]) {
  return TURNS.flatMap(({ value, when }) => {
    const days = DAYS.filter((day) => slots.includes(`${day.value}-${value}`));
    const [first, ...others] = days.map(({ name }) => name);
    return first
      ? [`${listFormat.format([first, ...others.map((name) => name.toLowerCase())])} ${when}`]
      : [];
  });
}

export function rolesLine(campaigns: NonNullable<UserProfile["campaigns"]>) {
  const mastered = campaigns.filter(({ role }) => role === "master").length;
  const played = campaigns.length - mastered;
  if (mastered && played) {
    return `Mestra ${plural(mastered, "campanha", "campanhas")} e joga ${played}`;
  }
  if (campaigns.length === 0) return "";
  return `${mastered ? "Mestra" : "Joga"} ${plural(campaigns.length, "campanha", "campanhas")}`;
}
