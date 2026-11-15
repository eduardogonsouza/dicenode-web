import { CAMPAIGN_SOURCE } from "@/features/ordem/catalog";
import styles from "./characters.module.scss";

export const ONLY_HERE = "Só nesta mesa";

export const isOnlyHere = (source: string | undefined) => source === CAMPAIGN_SOURCE;

interface OnlyHereProps {
  source: string | undefined;
  below?: boolean;
}

export function OnlyHere({ source, below = false }: OnlyHereProps) {
  return isOnlyHere(source) ? (
    <span className={styles.charactersOnlyHere} data-below={below || undefined}>
      {ONLY_HERE}
    </span>
  ) : null;
}
