import { Popover } from "@base-ui/react/popover";
import { IconHelp } from "@tabler/icons-react";

export function HelpHint({
  about,
  edge,
  children,
}: {
  about: string;
  edge?: boolean;
  children: string;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        className="grid flex-none place-items-center size-8 pointer-coarse:size-11 -my-1.5 pointer-coarse:-my-3 not-data-edge:-ml-2 pointer-coarse:not-data-edge:-ml-3 data-edge:-mr-[7px] pointer-coarse:data-edge:-mr-[13px] p-0 text-muted bg-transparent border-0 rounded-sm cursor-pointer hover:text-text hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2 [&_svg]:size-[18px]"
        data-edge={edge || undefined}
        aria-label={`Como funciona: ${about}`}
      >
        <IconHelp aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner className="z-30" sideOffset={6} collisionPadding={12}>
          <Popover.Popup
            className="grid gap-1 w-[min(300px,calc(100vw-24px))] p-3 text-text bg-raised border border-line-strong rounded-md shadow-md [font:400_var(--text-md)/1.45_var(--font-sans)]"
            aria-label={about}
          >
            <strong className="font-bold">{about}</strong>
            <p className="m-0">{children}</p>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
