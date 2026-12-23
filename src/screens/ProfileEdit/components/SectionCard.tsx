import type { ReactNode } from "react";
import { toast } from "sonner";
import { describeError } from "@/api/describeError";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { useSaveProfileSection } from "@/hooks/profile/queries";
import type { DraftSection, SectionBodies } from "@/utils/profile/sections";
import { PANEL_ERROR } from "@/components/panelClasses";
import { SAVED_ON_ACCOUNT } from "@/utils/saveLabels";

const PROFILE_EDIT_FORM =
  "grid grid-cols-1 gap-4 [justify-items:start] [&>:not([data-text-button])]:justify-self-stretch [&>[data-text-button]]:justify-self-end";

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
        toast(SAVED_ON_ACCOUNT);
        onSaved();
      },
    });
  return (
    <Card label={title} meta={meta}>
      <form
        className={PROFILE_EDIT_FORM}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {children}
        {save.isError && (
          <p className={PANEL_ERROR} role="alert">
            {describeError(save.error, SAVE_MESSAGES)}
          </p>
        )}
        <Button tone="primary" type="submit" disabled={save.isPending}>
          Salvar
        </Button>
      </form>
    </Card>
  );
}
