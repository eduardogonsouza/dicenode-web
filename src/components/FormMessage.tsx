import { IconAlertCircle, IconMailCheck } from "@tabler/icons-react";
import type { ReactNode } from "react";

const FORMS_MESSAGE = [
  "grid [grid-template-columns:18px_1fr] gap-2.5 py-2.5 px-3 [font:700_var(--text-sm)/1.5_var(--font-sans)] bg-raised border",
  "border-solid border-line rounded-md [&_svg]:w-4.5 [&_svg]:h-4.5 [&_svg]:mt-[1px] [&_p]:m-0 [&_p]:text-wrap",
].join(" ");

interface FormMessageProps {
  tone: "error" | "info";
  children: ReactNode;
}

export function FormMessage({ tone, children }: FormMessageProps) {
  const Icon = tone === "error" ? IconAlertCircle : IconMailCheck;
  return (
    <div className={FORMS_MESSAGE} role={tone === "error" ? "alert" : "status"}>
      <Icon aria-hidden="true" stroke={2} />
      <div>{children}</div>
    </div>
  );
}
