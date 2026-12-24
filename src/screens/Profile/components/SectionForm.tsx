import type { ReactNode } from "react";
import { toast } from "sonner";
import { describeError } from "@/api/describeError";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { useSaveProfileSection } from "@/hooks/profile/queries";
import type { DraftSection, SectionBodies } from "@/utils/profile/sections";
import { SAVED_ON_ACCOUNT } from "@/utils/saveLabels";
import { PanelError } from "@/components/PanelText";

const SAVE_MESSAGES = {
  invalid_discord: "Use só letras minúsculas, números, ponto e sublinhado.",
  showcase_not_owned: "Escolha só agentes seus.",
  invalid_availability: "Algum horário não é válido.",
};

interface SectionFormProps<S extends DraftSection> {
  section: S;
  title: string;
  meta: ReactNode;
  body: SectionBodies[S];
  onSaved: () => void;
  onCancel: () => void;
  children: ReactNode;
}

export function SectionForm<S extends DraftSection>({
  section,
  title,
  meta,
  body,
  onSaved,
  onCancel,
  children,
}: SectionFormProps<S>) {
  const save = useSaveProfileSection(section);
  const submit = () =>
    save.mutate(body, {
      onSuccess: () => {
        toast(SAVED_ON_ACCOUNT);
        onSaved();
      },
    });
  return (
    <Card label={title} meta={meta}>
      <form
        className="grid grid-cols-1 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {children}
        {save.isError && (
          <PanelError role="alert">{describeError(save.error, SAVE_MESSAGES)}</PanelError>
        )}
        <div className="flex flex-wrap gap-2 pt-3 border-t border-line">
          <Button tone="primary" type="submit" disabled={save.isPending}>
            {save.isPending ? "Salvando…" : "Salvar"}
          </Button>
          <Button disabled={save.isPending} onClick={onCancel}>
            Cancelar
          </Button>
        </div>
      </form>
    </Card>
  );
}
