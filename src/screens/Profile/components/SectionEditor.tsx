import { useEffect, useRef, useState, type ComponentType } from "react";
import { useBlocker, useNavigate } from "react-router";
import { ConfirmDialog } from "@/components/Dialog";
import { useLeaveWarning } from "@/hooks/browser";
import type { UserProfile } from "@/types/profile";
import {
  isChanged,
  savedBody,
  type DraftSection,
  type EditKey,
  type SectionProps,
} from "@/utils/profile/sections";
import { AboutSection } from "./AboutSection";
import { closedSection } from "./EditLink";
import { IdentitySection } from "./IdentitySection";
import { LimitsSection } from "./LimitsSection";
import { PlaySection } from "./PlaySection";
import { ShowcaseSection } from "./ShowcaseSection";

interface DraftProps<S extends DraftSection> {
  editKey: EditKey;
  section: S;
  profile: UserProfile;
  Fields: ComponentType<SectionProps<S>>;
}

function Draft<S extends DraftSection>({ editKey, section, profile, Fields }: DraftProps<S>) {
  const [value, setValue] = useState(() => savedBody(section, profile));
  const holder = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const changed = isChanged(section, profile, value);
  const close = () =>
    void navigate(editKey === "vitrine" ? "/perfil?aba=agentes" : "/perfil", {
      replace: true,
      preventScrollReset: true,
      state: { closed: editKey },
    });

  useLeaveWarning(changed);
  const blocker = useBlocker(
    ({ nextLocation }) => changed && closedSection(nextLocation.state) !== editKey,
  );

  useEffect(() => {
    const form = holder.current?.querySelector("form");
    form?.querySelector<HTMLElement>("input:not([type=file]), textarea, select")?.focus();
  }, []);

  return (
    <div ref={holder}>
      <Fields
        profile={profile}
        value={value}
        onChange={setValue}
        onSaved={close}
        onCancel={close}
      />
      <ConfirmDialog
        open={blocker.state === "blocked"}
        onOpenChange={(open) => !open && blocker.reset?.()}
        title="Sair sem salvar?"
        description="O que você mudou nesta parte do perfil se perde."
        confirmLabel="Sair sem salvar"
        cancelLabel="Continuar editando"
        tone="danger"
        onConfirm={() => blocker.proceed?.()}
      />
    </div>
  );
}

export function SectionEditor({ section, profile }: { section: EditKey; profile: UserProfile }) {
  const shared = { editKey: section, profile };
  switch (section) {
    case "identidade":
      return <Draft {...shared} section="identity" Fields={IdentitySection} />;
    case "sobre":
      return <Draft {...shared} section="about" Fields={AboutSection} />;
    case "jogo":
      return <Draft {...shared} section="play" Fields={PlaySection} />;
    case "limites":
      return <Draft {...shared} section="limits" Fields={LimitsSection} />;
    case "vitrine":
      return <Draft {...shared} section="showcase" Fields={ShowcaseSection} />;
  }
}
