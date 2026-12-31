import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "./Button";

interface CardProps {
  label: string;
  title?: string;
  meta?: ReactNode;
  ruled?: boolean;
  hideHead?: "always" | "wide";
  editor?: ReactNode;
  children?: ReactNode;
}

export function Card({ label, title, meta, ruled, hideHead, editor, children }: CardProps) {
  return (
    <section
      className="grid grid-cols-[minmax(0,1fr)] content-start gap-3 min-w-0 p-4 text-text bg-surface border border-line rounded-lg"
      aria-label={label}
      data-ruled={ruled || undefined}
    >
      <header
        className="flex items-baseline justify-between gap-3 pb-2 border-b border-line [font:600_var(--text-md)/1.3_var(--font-sans)] text-text data-[hide=always]:sr-only data-[hide=wide]:@min-[861px]/sheet:sr-only"
        data-hide={hideHead}
      >
        <h2
          className={
            title === undefined
              ? "m-0 [font:inherit]"
              : "m-0 [font:700_var(--text-xl)/1.2_var(--font-sans)] tracking-[-0.01em]"
          }
        >
          {title ?? label}
        </h2>
        {meta !== undefined && <span className="font-medium text-muted">{meta}</span>}
      </header>
      <div className={editor ? "hidden" : "contents"} hidden={Boolean(editor) || undefined}>
        {children}
      </div>
      {editor}
    </section>
  );
}

interface InlineEditorProps {
  title: string;
  onCancel: () => void;
  onSave?: () => void;
  saveLabel?: string;
  closeLabel?: string;
  children: ReactNode;
}

export function InlineEditor({
  title,
  onCancel,
  onSave,
  saveLabel = "Salvar",
  closeLabel,
  children,
}: InlineEditorProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [opener] = useState(() => document.activeElement);
  const cancelRef = useRef(onCancel);

  useEffect(() => {
    cancelRef.current = onCancel;
  });

  useEffect(() => {
    const form = formRef.current;
    const first =
      form?.querySelector<HTMLElement>("input:not([hidden]):not(:disabled), select, textarea") ??
      form?.querySelector<HTMLElement>("button:not(:disabled)");
    first?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && event.target instanceof Node && form?.contains(event.target)) {
        event.preventDefault();
        cancelRef.current();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus();
      }
    };
  }, [opener]);

  return (
    <form
      ref={formRef}
      className="grid gap-4"
      aria-label={title}
      onSubmit={(event) => {
        event.preventDefault();
        onSave?.();
      }}
    >
      <h3 className="m-0 [font:700_var(--text-xl)/1.2_var(--font-sans)]">{title}</h3>
      {children}
      <div className="flex flex-wrap gap-2 pt-3 border-t border-line">
        {onSave ? (
          <>
            <Button tone="primary" type="submit">
              {saveLabel}
            </Button>
            <Button tone="secondary" onClick={onCancel}>
              Cancelar
            </Button>
          </>
        ) : (
          <Button tone={closeLabel ? "secondary" : "primary"} onClick={onCancel}>
            {closeLabel ?? "Pronto"}
          </Button>
        )}
      </div>
    </form>
  );
}
