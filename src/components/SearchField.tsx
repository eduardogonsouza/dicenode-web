import { IconX } from "@tabler/icons-react";
import type { KeyboardEvent, Ref } from "react";
import { FIELD_BASE } from "@/components/formClasses";

const FIELD = "relative flex min-w-0";
const INPUT = `${FIELD_BASE} w-full h-[max(40px,var(--control-height,0px))] py-0 pr-9 pl-3 [&::-webkit-search-cancel-button]:appearance-none`;
const CLEAR =
  "absolute top-1/2 right-1.5 grid place-items-center size-7 p-0 text-muted bg-transparent border-0 rounded-sm -translate-y-1/2 [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] hover:text-text hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-0 [&_svg]:size-[15px]";

interface SearchFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  tone?: "paper" | "desk";
  className?: string;
  ref?: Ref<HTMLInputElement>;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
}

export function SearchField({
  label,
  value,
  onChange,
  placeholder = "Procurar…",
  tone = "paper",
  className,
  ref,
  onKeyDown,
}: SearchFieldProps) {
  const clearOnEscape = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && value) {
      event.preventDefault();
      onChange("");
      return;
    }
    onKeyDown?.(event);
  };

  return (
    <div className={[FIELD, className].filter(Boolean).join(" ")} data-tone={tone}>
      <input
        ref={ref}
        type="search"
        className={INPUT}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        onKeyDown={clearOnEscape}
      />
      {value && (
        <button
          type="button"
          className={CLEAR}
          aria-label="Limpar busca"
          onClick={() => onChange("")}
        >
          <IconX aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
