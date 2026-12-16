import { lazy, Suspense } from "react";
import type { RichEditorProps } from "./RichEditor";
import { RichValue } from "./RichValue";
import { EDITOR_FRAME } from "./formClasses";

const LOADING = `${EDITOR_FRAME} py-2 px-3 [font:500_var(--text-lg)/1.5_var(--font-sans)]`;

const RichEditor = lazy(() => import("./RichEditor"));

export function RichField(props: RichEditorProps) {
  return (
    <Suspense
      fallback={
        <div
          className={LOADING}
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
