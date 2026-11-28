import { useEffect, useState } from "react";
import type { ForgeTemplate } from "@/types/forge";

export function useTemplateThumbnail(template: ForgeTemplate, enabled: boolean): string | null {
  const [thumbnail, setThumbnail] = useState<{ id: string; url: string } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void import("@/utils/forge/editor/thumbnail")
      .then(({ renderTemplateThumbnail }) => renderTemplateThumbnail(template))
      .then((url) => {
        if (alive) setThumbnail({ id: template.id, url });
      })
      .catch(() => null);
    return () => {
      alive = false;
    };
  }, [template, enabled]);
  return thumbnail?.id === template.id ? thumbnail.url : null;
}
