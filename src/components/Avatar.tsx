import { initials } from "@/utils/format";
import styles from "@/styles/profile.module.scss";

interface AvatarProps {
  name: string;
  url?: string | null;
  size: "sm" | "md" | "lg" | "xl";
}

export function Avatar({ name, url, size }: AvatarProps) {
  return (
    <span className={styles.profileAvatar} data-size={size} aria-hidden="true">
      {url ? <img src={url} alt="" /> : initials(name)}
    </span>
  );
}
