import { useEffect, useRef } from "react";
import { CampaignForm } from "@/components/CampaignForm";
import { Card } from "@/components/Card";

const NEW_CARD = "col-span-full max-w-[640px]";

export function NewCampaignCard({ onDone }: { onDone: () => void }) {
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const form = formRef.current;
    form?.scrollIntoView({ block: "center", behavior: "smooth" });
    form?.querySelector("input")?.focus({ preventScroll: true });
  }, []);

  return (
    <li className={NEW_CARD}>
      <Card label="Nova campanha" ruled>
        <CampaignForm formRef={formRef} onDone={onDone} />
      </Card>
    </li>
  );
}
