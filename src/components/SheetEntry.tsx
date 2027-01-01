import type { Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { EntryMenu } from "@/components/EntryMenu";
import type { MenuOption } from "@/components/OptionsMenu";

interface SheetEntryProps {
  icon: Icon;
  name: string;
  detail?: string;
  imageUrl?: string;
  menu?: readonly MenuOption[];
  aside?: ReactNode;
  rolls?: ReactNode;
  open?: boolean;
  children?: ReactNode;
}

export function SheetEntry({
  icon: Glyph,
  name,
  detail,
  imageUrl,
  menu = [],
  aside,
  rolls,
  open = false,
  children,
}: SheetEntryProps) {
  return (
    <article
      className="@container/entry min-w-0 overflow-hidden text-text bg-surface border border-line rounded-md [font-family:var(--font-sans)] text-[length:var(--text-md)] leading-[1.35] font-medium"
      aria-label={name}
      data-entry-open={open || undefined}
    >
      <div className="flex flex-wrap items-center gap-y-2.5 gap-x-3 py-2.5 px-3">
        <span
          className="grid flex-none place-items-center size-11 overflow-hidden bg-raised rounded-sm"
          aria-hidden="true"
        >
          {imageUrl ? (
            <img className="size-full object-cover" src={imageUrl} alt="" />
          ) : (
            <Glyph className="size-[22px]" />
          )}
        </span>
        <div className="flex-1 min-w-0 wrap-anywhere">
          <h3 className="m-0 text-[length:var(--text-control)] leading-[1.3] font-bold text-balance">
            {name}
          </h3>
          {detail && (
            <p className="m-0 text-[length:var(--text-sm)] text-muted whitespace-pre-line text-pretty">
              {detail}
            </p>
          )}
        </div>
        {aside}
        <EntryMenu name={name} options={menu} />
        {rolls && <div className="flex flex-wrap basis-full gap-2 [&>button]:grow">{rolls}</div>}
      </div>
      {children}
    </article>
  );
}

export function EntryText({ name, text }: { name: string; text: string }) {
  if (!text) return null;
  return (
    <details className="border-t border-line">
      <summary
        className="flex items-center min-h-9 pointer-coarse:min-h-11 px-3 cursor-pointer [font:600_var(--text-sm)/1.3_var(--font-sans)] text-muted hover:text-text hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2"
        aria-label={`Ler ${name}`}
      >
        Ler o texto
      </summary>
      <p className="m-0 px-3 pb-3 pt-1 whitespace-pre-line wrap-anywhere [font:400_var(--text-md)/1.5_var(--font-sans)]">
        {text}
      </p>
    </details>
  );
}

export function SheetEntries({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul className="m-0 p-0 list-none grid grid-cols-1 gap-2" aria-label={label}>
      {children}
    </ul>
  );
}
