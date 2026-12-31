import type { ComponentProps, ReactNode } from "react";

export function PrintField({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="grid gap-[0.6mm] min-w-0">
      <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)]">{label}</span>
      <span className="min-h-[5mm] pb-[0.6mm] [font:700_var(--field-size,var(--text-print-value))/1.3_var(--font-sans)] border-b-[0.3mm] border-line wrap-anywhere whitespace-pre-line in-data-story:min-h-[32mm] in-data-story:py-[1.5mm] in-data-story:px-[2mm] in-data-story:font-normal in-data-story:border-[0.3mm]">
        {children}
      </span>
    </div>
  );
}

export function PrintSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-[2mm] break-inside-avoid">
      <h2 className="[font:600_var(--text-xs)/1.2_var(--font-sans)] m-0 py-[1mm] px-[2mm] text-bg bg-text">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function PrintTable({ children, ...props }: ComponentProps<"table">) {
  return (
    <table
      className="w-full border-collapse [&_tbody]:wrap-anywhere [font:400_var(--text-print-table)/1.25_var(--font-sans)] [&_:is(th,td)]:py-[0.8mm] [&_:is(th,td)]:px-[1.2mm] [&_:is(th,td)]:text-left [&_:is(th,td)]:align-top [&_thead_th]:h-auto [&_thead_th]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_thead_th]:border-b-[0.4mm] [&_thead_th]:border-line [&_tbody_tr:not([data-blank])_:is(th,td)]:h-[5.2mm] [&_tr[data-blank]_td]:h-[4.5mm] [&_tbody_:is(th,td)]:border-b-[0.2mm] [&_tbody_:is(th,td)]:border-[color-mix(in_srgb,var(--print-ink)_45%,transparent)] [&_tbody_tr]:break-inside-avoid [&_tbody_tr:not([data-trained])_th]:font-normal [&_tr[data-trained]_th]:font-bold data-wrap:[&_td:last-child]:w-[62%] data-wrap:[&_td:last-child]:[font-family:var(--font-sans)]"
      {...props}
    >
      {children}
    </table>
  );
}

export function PrintPaper({ children }: { children: ReactNode }) {
  return (
    <div
      data-print-sheet
      className="hidden print:block bg-[var(--print-paper)] text-[color:var(--print-ink)] [print-color-adjust:exact] [font:400_var(--text-print-body)/1.3_var(--font-sans)] [--text:var(--print-ink)] [--muted:var(--print-ink)] [--line:var(--print-ink)] [--line-strong:var(--print-ink)] [--brand:var(--print-ink)] [--bg:var(--print-paper)] [--surface:var(--print-paper)] [--raised:var(--print-paper)] [--hover:var(--print-paper)] [--on-brand:var(--print-paper)]"
    >
      {children}
    </div>
  );
}
