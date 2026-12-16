import type { ReactNode } from "react";
import { Link } from "react-router";
import { Logo } from "@/components/Logo";
import { Perforation } from "@/screens/Landing/components/Perforation";
import { PageTitle } from "@/components/PageHeader";

const AUTH_SHEET_DESK = "min-h-dvh grid place-items-center py-10 px-4";

const AUTH_SHEET_SHEET =
  "w-[min(100%,460px)] overflow-hidden text-text bg-surface border border-solid border-line rounded-lg [box-shadow:var(--shadow-lg)] data-wide:w-[min(100%,760px)]";

const AUTH_SHEET_HEADER = "rounded-lg bg-surface p-[26px_32px_18px] max-sm:px-5";

const AUTH_SHEET_BRAND =
  "inline-flex no-underline hover:[filter:brightness(0.8)] focus-visible:[outline-color:var(--brand)]";

const AUTH_SHEET_TITLE =
  "m-[14px_0_0] [font:700_var(--text-xl)/1.25_var(--font-sans)] [letter-spacing:-0.01em] first:mt-0";

const AUTH_SHEET_BODY = "rounded-lg bg-surface p-[22px_32px_30px] max-sm:px-5";

interface AuthSheetProps {
  title: string;
  children: ReactNode;
  wide?: boolean;
  brand?: boolean;
}

export function AuthSheet({ title, children, wide = false, brand = true }: AuthSheetProps) {
  return (
    <main className={AUTH_SHEET_DESK}>
      <PageTitle title={title} />
      <article className={AUTH_SHEET_SHEET} data-wide={wide || undefined}>
        <header className={AUTH_SHEET_HEADER}>
          {brand && (
            <Link to="/" className={AUTH_SHEET_BRAND} aria-label="DiceNode, página inicial">
              <Logo tone="paper" />
            </Link>
          )}
          <h1 className={AUTH_SHEET_TITLE}>{title}</h1>
        </header>
        <Perforation />
        <div className={AUTH_SHEET_BODY}>{children}</div>
      </article>
    </main>
  );
}
