import { DAYS, TURNS } from "@/utils/profile/options";

export function availabilityRows(slots: string[]) {
  return TURNS.map(({ value, label }) => ({
    turn: value,
    label,
    days: DAYS.map((day) => slots.includes(`${day.value}-${value}`)),
  })).filter((row) => row.days.includes(true));
}
