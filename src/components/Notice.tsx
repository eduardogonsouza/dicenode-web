import { IconRefresh } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Button } from "./Button";
import styles from "@/styles/components.module.scss";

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
        <div className={styles.noticeActions}>
          {onRetry && (
            <Button onClick={onRetry}>
              <IconRefresh aria-hidden="true" />
              Tentar de novo
            </Button>
          )}
          {actions}
        </div>
      )}
    </div>
  );
}
