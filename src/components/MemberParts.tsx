import type { ReactNode } from "react";

export function MemberList({ children }: { children: ReactNode }) {
  return (
    <ul className="grid m-0 p-0 list-none [&>li+li]:border-t [&>li+li]:border-line [&_[data-profile-avatar]]:[--size:46px]">
      {children}
    </ul>
  );
}

interface MemberRowProps {
  face: ReactNode;
  name: string;
  detail: string;
  waiting?: boolean;
  children: ReactNode;
}

export function MemberRow({ face, name, detail, waiting, children }: MemberRowProps) {
  return (
    <li
      className="group flex flex-wrap items-center gap-2.5 md:gap-3.5 min-h-[68px] py-3"
      data-waiting={waiting || undefined}
    >
      {face}
      <span className="grid flex-[1_1_calc(100%-250px)] md:flex-[1_1_0] min-w-0">
        <span className="[font:700_var(--text-lg)/1.35_var(--font-sans)] group-data-waiting:text-muted wrap-anywhere">
          {name}
        </span>
        <span className="[font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted max-md:truncate md:wrap-anywhere">
          {detail}
        </span>
      </span>
      {children}
    </li>
  );
}
