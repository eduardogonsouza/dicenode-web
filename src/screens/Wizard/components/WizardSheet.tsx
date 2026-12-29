import { IconUser } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { useAssetUrl } from "@/components/ImageField";
import { buildCharacterData } from "@/utils/characters/draft";
import { defense } from "@/utils/characters/defenses";
import { shownVitals, VITALS } from "@/utils/characters/sheet";
import { firstLetter } from "@/utils/format";
import { FIRST_NEX } from "@/utils/ordem/rules";
import { attributes } from "@/utils/ordem/skills";
import type { StepProps } from "@/screens/Wizard";
import { skillLabel } from "./WizardOrigin";

interface WizardSheetProps extends Omit<StepProps, "onChange"> {
  reachable: (step: number) => boolean;
  onGo: (step: number) => void;
}

export function WizardSheet({ draft, catalog, resource, reachable, onGo }: WizardSheetProps) {
  const data = buildCharacterData(draft, catalog);
  const url = useAssetUrl(draft.imageAssetId);
  const name = draft.name.trim();
  const row = (step: number) => ({
    disabled: !reachable(step),
    onClick: () => onGo(step),
  });
  return (
    <section
      className="grid grid-cols-1 gap-0.5 min-w-0 lg:sticky lg:top-6 p-4 text-text bg-surface border border-line rounded-lg"
      aria-label="Ficha do agente"
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="grid place-items-center flex-none size-16 overflow-hidden [font-family:var(--font-stencil)] text-[length:var(--text-2xl)] leading-none text-text [background:linear-gradient(160deg,var(--line-strong),var(--color-carbon))] border-2 border-line rounded-full shadow-sm [&_svg]:size-7 [&_svg]:text-muted">
          {url ? (
            <img className="size-full object-cover" src={url} alt="" />
          ) : (
            <span aria-hidden="true">{firstLetter(name) || <IconUser />}</span>
          )}
        </span>
        <span className="grid flex-1 min-w-0">
          <span className="truncate [font:700_var(--text-control)/1.35_var(--font-sans)]">
            {name || "Sem nome ainda"}
          </span>
          <span className="[font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">
            NEX {FIRST_NEX}%
          </span>
        </span>
      </div>
      <SheetRow label="Origem" {...row(0)}>
        {data.origin?.label}
      </SheetRow>
      <SheetRow label="Classe" {...row(1)}>
        {data.klass?.label}
      </SheetRow>
      <SheetRow label="Perícias" {...row(3)}>
        {Object.keys(data.skills).map(skillLabel).join(", ")}
      </SheetRow>
      <button
        type="button"
        className="grid grid-cols-5 mt-1.5 py-3 text-text bg-transparent border-0 border-t border-line cursor-pointer enabled:hover:bg-hover disabled:cursor-default focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2"
        aria-label={`Atributos: ${attributes.map(({ key, label }) => `${label} ${data.attributes[key]}`).join(", ")}`}
        {...row(2)}
      >
        {attributes.map(({ key }) => (
          <Figure key={key} label={key.toUpperCase()} value={data.attributes[key]} />
        ))}
      </button>
      <div className="grid grid-flow-col auto-cols-fr pt-3 border-t border-line">
        {VITALS.filter(({ key }) => shownVitals({ resource }).includes(key)).map(
          ({ key, label }) => (
            <Figure key={key} label={label} value={data.klass ? data.vitals[key] : "—"} />
          ),
        )}
        <Figure label="Defesa" value={defense(data)} />
      </div>
    </section>
  );
}

interface SheetRowProps {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}

function SheetRow({ label, children, ...props }: SheetRowProps) {
  return (
    <button
      type="button"
      className="grid gap-0.5 min-h-11 -mx-2 p-2 text-left text-text bg-transparent border-0 rounded-sm cursor-pointer enabled:hover:bg-hover disabled:cursor-default focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2"
      {...props}
    >
      <span className="[font:500_var(--text-sm)/1.3_var(--font-sans)] text-muted">{label}</span>
      <span className="[font:700_var(--text-md)/1.35_var(--font-sans)] wrap-anywhere">
        {children || "—"}
      </span>
    </button>
  );
}

function Figure({ label, value }: { label: string; value: ReactNode }) {
  return (
    <span className="grid justify-items-center gap-0.5">
      <span className="[font-family:var(--font-stencil)] text-[length:var(--text-pool)] leading-none tabular-nums">
        {value}
      </span>
      <span className="[font:600_var(--text-xs)/1.3_var(--font-sans)] text-muted">{label}</span>
    </span>
  );
}
