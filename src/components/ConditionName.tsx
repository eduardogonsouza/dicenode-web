import { Popover } from "@base-ui/react/popover";
import type { ReactNode } from "react";
import { useConditionEffect } from "@/hooks/characters/useConditionEffect";

const TRIGGER = [
  "relative p-0 [font:inherit] text-left text-inherit bg-transparent border-0 cursor-pointer",
  "underline decoration-dotted underline-offset-[3px] hover:decoration-solid",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2",
  "pointer-coarse:min-h-11",
].join(" ");

const POPUP =
  "grid gap-1.5 w-[min(320px,calc(100vw-32px))] max-h-[min(360px,var(--available-height,60dvh))] overflow-y-auto p-4 text-text bg-surface border border-solid border-line rounded-lg shadow-lg";

const TITLE = "m-0 [font:700_var(--text-lg)/1.3_var(--font-sans)]";

const EFFECT =
  "m-0 [font:400_var(--text-md)/1.5_var(--font-sans)] text-text whitespace-pre-line wrap-anywhere";

export function ConditionName({ name, children = name }: { name: string; children?: ReactNode }) {
  const effect = useConditionEffect()(name);
  if (!effect) {
    return children;
  }
  return (
    <Popover.Root>
      <Popover.Trigger className={TRIGGER}>
        {children}
        <span className="sr-only">: ver o que faz</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner className="z-30" sideOffset={8} collisionPadding={12}>
          <Popover.Popup className={POPUP}>
            <Popover.Title className={TITLE}>{name}</Popover.Title>
            <Popover.Description className={EFFECT}>{effect}</Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
