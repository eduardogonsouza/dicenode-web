import { useEffect, useRef } from "react";
import { CampaignForm } from "@/components/CampaignForm";
import { PaperCard } from "@/components/PaperCard";
import styles from "@/styles/pages.module.scss";

export function NewCampaignCard({ onDone }: { onDone: () => void }) {
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const form = formRef.current;
    form?.scrollIntoView({ block: "center", behavior: "smooth" });
    form?.querySelector("input")?.focus({ preventScroll: true });
  }, []);

  return (
    <li className={styles.campaignsNewCard}>
      <PaperCard label="Nova campanha" ruled>
        <CampaignForm formRef={formRef} onDone={onDone} />
      </PaperCard>
    </li>
  );
}
