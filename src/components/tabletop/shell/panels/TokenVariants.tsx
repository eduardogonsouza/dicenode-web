import { useRef } from "react";
import { IconPlus } from "@tabler/icons-react";
import type { TokenVariantControls } from "@/hooks/tabletop/useTokenVariants";
import type { TokenEntity } from "@/types/tabletop";
import { IMAGE_ACCEPT } from "@/utils/tabletop/editor/imageFiles";
import { TOKEN_POSE_SLOTS } from "@/utils/tabletop/model/tokenVariants";
import styles from "@/styles/tabletop.module.scss";

interface TokenVariantsProps {
  controls: TokenVariantControls;
  token: TokenEntity;
  patch: (values: Partial<TokenEntity>) => void;
}

export function TokenVariants({ controls, token, patch }: TokenVariantsProps) {
  const input = useRef<HTMLInputElement>(null);
  const { images, pending, add } = controls;
  return (
    <section className={styles.panelSection} aria-label="Variantes">
      <h3 className={styles.panelSectionTitle}>Variantes</h3>
      <div className={styles.tokenVariants}>
        {images.slice(0, TOKEN_POSE_SLOTS).map((image, index) => (
          <button
            key={image}
            type="button"
            aria-label={`Variante ${index + 1}`}
            aria-pressed={token.imageDataUrl === image}
            onClick={() => patch({ imageDataUrl: image, variants: images })}
          >
            <kbd>{index + 1}</kbd>
            <img src={image} alt="" />
          </button>
        ))}
        {images.length < TOKEN_POSE_SLOTS && (
          <button
            type="button"
            aria-label={`Adicionar variante ${images.length + 1}`}
            disabled={pending}
            onClick={() => input.current?.click()}
          >
            <kbd>{images.length + 1}</kbd>
            <IconPlus aria-hidden="true" />
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={IMAGE_ACCEPT}
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) add(file, patch);
        }}
      />
    </section>
  );
}

