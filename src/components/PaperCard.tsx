import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "./Button";
import styles from "@/styles/components.module.scss";

interface PaperCardProps {
  label: string;
  title?: string;
  meta?: ReactNode;
  ruled?: boolean;
  editor?: ReactNode;
  children?: ReactNode;
}

export function PaperCard({ label, title, meta, ruled, editor, children }: PaperCardProps) {
  return (
    <section className={styles.paperCardCard} aria-label={label} data-ruled={ruled || undefined}>
      <header className={styles.paperCardHead} data-named={title !== undefined || undefined}>
        <h2>{title ?? label}</h2>
        {meta !== undefined && <span>{meta}</span>}
      </header>
      <div className={styles.paperCardBody} hidden={Boolean(editor) || undefined}>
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
  children: ReactNode;
}

export function InlineEditor({ title, onCancel, onSave, children }: InlineEditorProps) {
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
      className={styles.inlineEditorRoot}
      aria-label={title}
      onSubmit={(event) => {
        event.preventDefault();
        onSave?.();
      }}
    >
      <h3>{title}</h3>
      {children}
      <div className={styles.inlineEditorActions}>
        {onSave ? (
          <>
            <Button tone="primary" type="submit">
              Salvar
            </Button>
            <Button tone="secondary" onClick={onCancel}>
              Cancelar
            </Button>
          </>
        ) : (
          <Button tone="primary" onClick={onCancel}>
            Pronto
          </Button>
        )}
      </div>
    </form>
  );
}
