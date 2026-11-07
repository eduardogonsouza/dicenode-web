import { CircleAlert, MailCheck } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./forms.module.css";

interface FormMessageProps {
  tone: "error" | "info";
  children: ReactNode;
}

export function FormMessage({ tone, children }: FormMessageProps) {
  const Icon = tone === "error" ? CircleAlert : MailCheck;
  return (
    <div className={styles.message} role={tone === "error" ? "alert" : "status"}>
      <Icon aria-hidden="true" strokeWidth={2} />
      <div>{children}</div>
    </div>
  );
}
