import { useRef } from "react";
import { TokenVariantStrip } from "@/screens/Archive/components/TokenVariantStrip";
import type { TokenVariantControls } from "@/hooks/tabletop/useTokenVariants";
import type { TokenEntity } from "@/types/tabletop";
import { IMAGE_ACCEPT } from "@/utils/tabletop/editor/imageFiles";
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
      <TokenVariantStrip
        poses={images.map((image) => ({ id: image, image }))}
        active={token.imageDataUrl}
        onSelect={(imageDataUrl) => patch({ imageDataUrl, variants: images })}
        onAdd={() => input.current?.click()}
        adding={pending}
      />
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
