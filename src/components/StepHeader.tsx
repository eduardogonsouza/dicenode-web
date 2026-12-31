import { IconArrowLeft } from "@tabler/icons-react";
import { useEffect, useRef } from "react";
import { Link } from "react-router";

interface StepHeaderProps {
  title: string;
  note?: string;
  back: { to: string; label: string };
}

export function StepHeader({ title, note, back }: StepHeaderProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <header className="flex items-center gap-3.5 mb-6 max-md:mb-4">
      <Link
        to={back.to}
        aria-label={back.label}
        className="grid flex-none place-items-center size-11 text-text bg-raised border border-line-strong rounded-md [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:bg-hover-raised hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-5"
      >
        <IconArrowLeft aria-hidden="true" />
      </Link>
      <div className="min-w-0">
        <h1
          ref={heading}
          tabIndex={-1}
          className="m-0 [font:700_var(--text-2xl)/1.15_var(--font-sans)] max-md:text-[length:var(--text-nav-title-sm)] tracking-[-0.01em] text-text outline-none"
        >
          {title}
        </h1>
        {note && (
          <p className="mt-1 mx-0 mb-0 [font:500_var(--text-lg)/1.45_var(--font-sans)] max-md:text-[length:var(--text-md)] text-muted">
            {note}
          </p>
        )}
      </div>
    </header>
  );
}
