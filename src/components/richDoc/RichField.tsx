import { lazy, Suspense } from "react";
import type { RichEditorProps } from "./RichEditor";
import { RichValue } from "./RichValue";
import styles from "@/styles/richEditor.module.scss";

const RichEditor = lazy(() => import("./RichEditor"));

export function RichField(props: RichEditorProps) {
  return (
    <Suspense
      fallback={
        <div
          className={styles.richEditorLoading}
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
