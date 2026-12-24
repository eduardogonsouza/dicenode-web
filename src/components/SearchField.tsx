import { IconSearch, IconX } from "@tabler/icons-react";
import type { KeyboardEvent, Ref } from "react";
import { FIELD_BASE } from "@/components/formClasses";

const FIELD = "relative flex min-w-0";
const INPUT = `${FIELD_BASE} w-full h-[max(40px,var(--control-height,0px))] py-0 pr-9 not-in-data-icon:pl-3 in-data-icon:pl-[38px] in-data-icon:leading-[1.35] in-data-icon:not-hover:not-focus-visible:border-line-strong [&::-webkit-search-cancel-button]:appearance-none`;
interface SearchFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  tone?: "paper" | "desk";
  icon?: boolean;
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
  icon = false,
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
    <div
      className={[FIELD, className].filter(Boolean).join(" ")}
      data-tone={tone}
      data-icon={icon || undefined}
    >
      {icon && (
        <IconSearch
          className="absolute top-1/2 left-3 z-1 size-[19px] text-muted pointer-events-none -translate-y-1/2"
          aria-hidden="true"
        />
      )}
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
          className="absolute top-1/2 right-1.5 grid place-items-center size-7 p-0 text-muted bg-transparent border-0 rounded-sm -translate-y-1/2 [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] hover:text-text hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-0 [&_svg]:size-[15px]"
          aria-label="Limpar busca"
          onClick={() => onChange("")}
        >
          <IconX aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
