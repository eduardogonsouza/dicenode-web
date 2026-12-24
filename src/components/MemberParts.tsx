import type { ReactNode } from "react";

export function MemberList({ children }: { children: ReactNode }) {
  return (
    <ul className="grid gap-2.5 m-0 p-0 list-none in-data-campaign-group:gap-0 in-data-campaign-group:[&>li:not(:last-child)]:border-b in-data-campaign-group:[&>li:not(:last-child)]:border-solid in-data-campaign-group:[&>li:not(:last-child)]:border-line">
      {children}
    </ul>
  );
}

export function MemberWaiting({ children }: { children: ReactNode }) {
  return (
    <li className="p-3 border border-line rounded-md in-data-campaign-group:px-0 in-data-campaign-group:border-0 bg-transparent border-dashed">
      {children}
    </li>
  );
}
