import { Toaster as Sonner } from "sonner";
import styles from "./Toaster.module.css";

const BAR_OFFSET = 66;

export function Toaster() {
  return (
    <Sonner
      position="top-center"
      offset={BAR_OFFSET}
      mobileOffset={BAR_OFFSET}
      duration={5_000}
      toastOptions={{ unstyled: true, classNames: { toast: styles.toast } }}
    />
  );
}
