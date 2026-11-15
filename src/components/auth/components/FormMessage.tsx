import { IconAlertCircle, IconMailCheck } from "@tabler/icons-react";
import type { ReactNode } from "react";
import styles from "@/styles/auth.module.scss";

interface FormMessageProps {
  tone: "error" | "info";
  children: ReactNode;
}

export function FormMessage({ tone, children }: FormMessageProps) {
  const Icon = tone === "error" ? IconAlertCircle : IconMailCheck;
  return (
    <div className={styles.formsMessage} role={tone === "error" ? "alert" : "status"}>
      <Icon aria-hidden="true" stroke={2} />
      <div>{children}</div>
    </div>
  );
}
