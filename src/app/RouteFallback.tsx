import { PageTitle } from "@/components/PageTitle";
import styles from "../features/pages.module.scss";

export function RouteFallback({ label }: { label: string }) {
  return (
    <main className={styles.routeFallbackFallback}>
      <PageTitle title={label} />
      <p role="status">{label}</p>
    </main>
  );
}
