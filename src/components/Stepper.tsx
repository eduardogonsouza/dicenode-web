import { IconMinus, IconPlus } from "@tabler/icons-react";
import type { ReactNode } from "react";
import styles from "@/styles/components.module.scss";

interface StepperProps {
  label: string;
  onLower: () => void;
  onRaise: () => void;
  canLower?: boolean;
  canRaise?: boolean;
  children?: ReactNode;
}

export function Stepper({
  label,
  onLower,
  onRaise,
  canLower = true,
  canRaise = true,
  children,
}: StepperProps) {
  return (
    <span className={styles.stepper}>
      <button type="button" aria-label={`Baixar ${label}`} disabled={!canLower} onClick={onLower}>
        <IconMinus aria-hidden="true" />
      </button>
      {children}
      <button type="button" aria-label={`Subir ${label}`} disabled={!canRaise} onClick={onRaise}>
        <IconPlus aria-hidden="true" />
      </button>
    </span>
  );
}
