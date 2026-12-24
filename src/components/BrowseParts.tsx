import type { ReactNode, ComponentProps } from "react";

export function BrowseHeader({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-row-reverse flex-wrap items-center justify-between gap-x-4 gap-y-3 w-full max-md:*:basis-full md:[&>[data-browse-tools]]:flex-auto">
      {children}
    </div>
  );
}

export function BrowseActions({ children, ...props }: ComponentProps<"span">) {
  return (
    <span
      className="relative z-[1] flex flex-wrap justify-end gap-1.5 ml-auto data-[view=grid]:grid data-[view=grid]:grid-cols-1 data-[view=grid]:m-0 data-[view=grid]:p-2.5 [&>:is(a,[aria-haspopup=menu])]:min-h-[max(32px,var(--control-height,0px))] [&>:is(a,[aria-haspopup=menu])]:px-3 [&>:is(a,[aria-haspopup=menu])]:xs:py-[5px] [&>:is(a,[aria-haspopup=menu])]:font-bold [&>:is(a,[aria-haspopup=menu])]:text-[length:var(--text-md)] [&>:is(a,[aria-haspopup=menu])]:xs:leading-[1.2] [&>:is(a,[aria-haspopup=menu])]:tracking-normal [&>:is(a,[aria-haspopup=menu])]:normal-case [&>:is(a,[aria-haspopup=menu])]:text-center [&>:is(a,[aria-haspopup=menu])]:xs:whitespace-normal"
      {...props}
    >
      {children}
    </span>
  );
}
