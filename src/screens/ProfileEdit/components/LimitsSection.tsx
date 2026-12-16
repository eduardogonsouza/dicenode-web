import { useState } from "react";
import { Button } from "@/components/Button";
import { inputClass } from "@/components/PaperControls";
import { Tags } from "@/components/Tags";
import { isConfirmingEnter } from "@/utils/keys";
import { LIMIT_SUGGESTIONS } from "@/utils/profile/options";
import type { SectionProps } from "@/utils/profile/sections";
import { SectionCard } from "./SectionCard";
import { PANEL_MUTED } from "@/components/panelClasses";
import { PROFILE_LABEL } from "@/components/profileClasses";

const PROFILE_EDIT_LIST = "grid gap-1.5";

const PROFILE_EDIT_SUGGESTIONS = "flex flex-wrap gap-1.5";

const MAX_ITEMS = 20;

interface LimitListProps {
  label: string;
  hint: string;
  items: string[];
  onChange: (items: string[]) => void;
}

function LimitList({ label, hint, items, onChange }: LimitListProps) {
  const [text, setText] = useState("");
  const add = () => {
    const next = text.trim();
    if (next && !items.includes(next) && items.length < MAX_ITEMS) {
      onChange([...items, next]);
    }
    setText("");
  };
  return (
    <div className={PROFILE_EDIT_LIST}>
      <span className={PROFILE_LABEL}>{label}</span>
      <Tags
        label={label}
        items={items.map((item) => ({
          label: item,
          onRemove: () => onChange(items.filter((other) => other !== item)),
        }))}
      />
      <input
        className={inputClass}
        aria-label={`Adicionar em ${label}`}
        placeholder="Escreva e aperte Enter"
        maxLength={60}
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (isConfirmingEnter(event)) {
            event.preventDefault();
            add();
          }
        }}
      />
      <p className={PANEL_MUTED}>{hint}</p>
    </div>
  );
}

export function LimitsSection({ value, onChange, onSaved }: SectionProps<"limits">) {
  const taken = [...value.lines, ...value.veils];
  const suggestions = LIMIT_SUGGESTIONS.filter((suggestion) => !taken.includes(suggestion));
  return (
    <SectionCard
      section="limits"
      title="Antes de jogar comigo"
      meta="Quem vê: só os mestres das suas campanhas"
      body={value}
      onSaved={onSaved}
    >
      <LimitList
        label="Fora da mesa"
        hint="Não aparece na história, nem citado."
        items={value.lines}
        onChange={(lines) => onChange({ ...value, lines })}
      />
      <LimitList
        label="Só fora de cena"
        hint="Pode acontecer, mas a cena corta antes."
        items={value.veils}
        onChange={(veils) => onChange({ ...value, veils })}
      />
      {suggestions.length > 0 && (
        <div className={PROFILE_EDIT_LIST}>
          <span className={PROFILE_LABEL}>Sugestões comuns</span>
          <div className={PROFILE_EDIT_SUGGESTIONS}>
            {suggestions.map((suggestion) => (
              <Button
                key={suggestion}
                tone="secondary"
                onClick={() => onChange({ ...value, lines: [...value.lines, suggestion] })}
              >
                + {suggestion}
              </Button>
            ))}
          </div>
        </div>
      )}
    </SectionCard>
  );
}
