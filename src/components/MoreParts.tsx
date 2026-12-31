import { IconChevronDown, IconMenu2, type Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import { useShellMenu } from "@/hooks/shellMenu";

interface MorePartsProps<T extends string> {
  parts: readonly { value: T; label: string; icon: Icon }[];
  render: (part: T) => ReactNode;
}

export function MoreParts<T extends string>({ parts, render }: MorePartsProps<T>) {
  const openMenu = useShellMenu();
  return (
    <div className="grid gap-3">
      {parts.map(({ value, label, icon: PartIcon }) => (
        <details key={value} className="grid gap-3">
          <summary className="grid grid-cols-[auto_1fr_auto] items-center gap-3 min-h-[54px] px-4 [font:700_var(--text-control)/1_var(--font-sans)] list-none text-text bg-surface in-open:bg-brand-soft shadow-md in-open:shadow-[inset_0_0_0_1px_var(--brand)] cursor-pointer [&::-webkit-details-marker]:hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2">
            <PartIcon className="size-5" aria-hidden="true" />
            {label}
            <IconChevronDown className="size-5 text-muted in-open:rotate-180" aria-hidden="true" />
          </summary>
          {render(value)}
        </details>
      ))}
      {openMenu && (
        <Button className="mt-2 w-full" onClick={openMenu}>
          <IconMenu2 aria-hidden="true" />
          Menu do DiceNode
        </Button>
      )}
    </div>
  );
}
