import type { ReactNode } from "react";
import { Button } from "./Button";
import styles from "./Notice.module.css";

interface NoticeProps {
  children: ReactNode;
  tone?: "status" | "alert";
  onRetry?: () => void;
  actions?: ReactNode;
}

export function Notice({ children, tone, onRetry, actions }: NoticeProps) {
  return (
    <div className={styles.notice} role={tone}>
      <p>{children}</p>
      {(onRetry || actions) && (
        <div className={styles.actions}>
          {onRetry && <Button onClick={onRetry}>Tentar de novo</Button>}
          {actions}
        </div>
      )}
    </div>
  );
}
