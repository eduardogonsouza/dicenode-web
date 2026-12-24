import { lazy, Suspense } from "react";
import type { RichEditorProps } from "./RichEditor";
import { RichValue } from "./RichValue";

const RichEditor = lazy(() => import("./RichEditor"));

export function RichField(props: RichEditorProps) {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-24 text-text bg-bg border border-solid border-line rounded-md [transition:border-color_var(--duration-state)_var(--ease-out)] hover:not-focus-within:bg-[#000] hover:not-focus-within:border-muted focus-within:border-transparent focus-within:[outline:2px_solid_var(--brand)] focus-within:outline-offset-1 py-2 px-3 [font:500_var(--text-lg)/1.5_var(--font-sans)]"
          role="group"
          aria-busy="true"
          aria-label={props.label}
        >
          <RichValue value={props.value} />
        </div>
      }
    >
      <RichEditor {...props} />
    </Suspense>
  );
}
