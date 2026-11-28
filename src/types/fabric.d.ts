import type { ImageAdjust } from "@/types/forge";

declare module "fabric" {
  interface FabricObject {
    name?: string;
    uid?: string;
    lockedLayer?: boolean;
    adj?: Partial<ImageAdjust>;
  }
  interface SerializedObjectProps {
    name?: string;
    uid?: string;
    lockedLayer?: boolean;
    adj?: Partial<ImageAdjust>;
  }
}
