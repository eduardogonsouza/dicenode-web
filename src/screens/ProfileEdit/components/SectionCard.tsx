import type { ReactNode } from "react";
import { toast } from "sonner";
import { describeError } from "@/api/describeError";
import { Button } from "@/components/Button";
import { PaperCard } from "@/components/PaperCard";
import { useSaveProfileSection } from "@/hooks/profile/queries";
import type { DraftSection, SectionBodies } from "@/utils/profile/sections";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/profile.module.scss";

const SAVE_MESSAGES = {
  invalid_discord: "Use só letras minúsculas, números, ponto e sublinhado.",
  showcase_not_owned: "Escolha só agentes seus.",
  invalid_availability: "Algum horário não é válido.",
};

interface SectionCardProps<S extends DraftSection> {
  section: S;
  title: string;
  meta: ReactNode;
  body: SectionBodies[S];
  onSaved: () => void;
  children: ReactNode;
}

export function SectionCard<S extends DraftSection>({
  section,
  title,
  meta,
  body,
  onSaved,
  children,
}: SectionCardProps<S>) {
  const save = useSaveProfileSection(section);
  const submit = () =>
    save.mutate(body, {
      onSuccess: () => {
        toast("Salvo");
        onSaved();
      },
    });
  return (
    <PaperCard label={title} meta={meta}>
      <form
        className={styles.profileEditForm}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {children}
        {save.isError && (
          <p className={sheet.sheetError} role="alert">
            {describeError(save.error, SAVE_MESSAGES)}
          </p>
        )}
        <Button tone="primary" type="submit" disabled={save.isPending}>
          Salvar
        </Button>
      </form>
    </PaperCard>
  );
}
