import { IconPlayerPlayFilled } from "@tabler/icons-react";
import { tableAction } from "@/components/TableLink";
import type { Campaign } from "@/types/campaigns";
import { OVERVIEW_KEY, type NavNote } from "./campaignNav";

const FIXED_COUNT = 4;
const PAGES_BEFORE_TABLE = 2;

export const TABLE_KEY = "mesa";

export function mobileNotes(
  notes: readonly NavNote[],
  campaign: Campaign | null,
  onAir: boolean,
): NavNote[] {
  const pages = notes.map((note) =>
    note.key === OVERVIEW_KEY ? { ...note, label: "Geral" } : note,
  );
  const table = campaign?.tabletopId ? tableAction(campaign, onAir) : null;
  if (!table) return pages.slice(0, FIXED_COUNT);
  return pages
    .toSpliced(PAGES_BEFORE_TABLE, 0, {
      key: TABLE_KEY,
      to: table.to,
      label: table.live ? "No ar" : "Mesa",
      icon: IconPlayerPlayFilled,
    })
    .slice(0, FIXED_COUNT);
}
