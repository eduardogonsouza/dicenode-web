import { IconPlus } from "@tabler/icons-react";
import { TOKEN_POSE_SLOTS } from "@/utils/tabletop/model/tokenVariants";
import styles from "@/styles/tokenVariants.module.scss";

interface TokenVariantStripProps {
  poses: readonly { id: string; image?: string }[];
  active: string | null;
  onSelect: (id: string) => void;
  onAdd?: () => void;
  adding?: boolean;
}

export function TokenVariantStrip({
  poses,
  active,
  onSelect,
  onAdd,
  adding,
}: TokenVariantStripProps) {
  return (
    <div className={styles.strip}>
      {poses.slice(0, TOKEN_POSE_SLOTS).map(({ id, image }, index) => (
        <button
          key={id}
          type="button"
          aria-label={`Variante ${index + 1}`}
          aria-pressed={active === id}
          onClick={() => onSelect(id)}
        >
          <kbd>{index + 1}</kbd>
          {image && <img src={image} alt="" />}
        </button>
      ))}
      {onAdd && poses.length < TOKEN_POSE_SLOTS && (
        <button
          type="button"
          aria-label={`Adicionar variante ${poses.length + 1}`}
          disabled={adding}
          onClick={onAdd}
        >
          <kbd>{poses.length + 1}</kbd>
          <IconPlus aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
