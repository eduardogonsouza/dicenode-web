import { PageTitle } from "@/components/PageTitle";
import styles from "./RouteFallback.module.css";

export function RouteFallback({ label }: { label: string }) {
  return (
    <main className={styles.fallback}>
      <PageTitle title={label} />
      <p role="status">{label}</p>
    </main>
  );
}
