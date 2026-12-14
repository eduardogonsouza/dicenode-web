import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getCharacter, saveCharacterData } from "@/api/characters";
import { getCreature, updateCreature } from "@/api/archive";
import { describeError } from "@/api/describeError";
import { archiveKeys } from "@/hooks/archive/queries";
import { characterKeys } from "@/hooks/characters/queries";
import type { AccountLibrary } from "@/types/editor";
import type { TokenEntity } from "@/types/tabletop";
import { assetIdFor, tokenVariantImages } from "@/utils/cloud/assets";
import { readImageFile, TOKEN_IMAGE_SIZE } from "@/utils/tabletop/editor/imageFiles";
import {
  TOKEN_POSE_SLOTS,
  tokenPoses,
  tokenVariantIds,
} from "@/utils/tabletop/model/tokenVariants";
import { normalizeCharacter } from "@/utils/characters/normalize";

type Patch = (values: Partial<TokenEntity>) => void;

export function useTokenVariants(
  token: TokenEntity | undefined,
  account: AccountLibrary | undefined,
) {
  const client = useQueryClient();
  const characterId = token?.characterId;
  const creatureId = characterId ? undefined : token?.creatureId;
  const source = account && token ? (account.poseAssetIds?.(token) ?? []) : [];
  const scope = account?.campaignId ?? null;
  const shared = useQuery({
    queryKey: ["token-poses", scope, source],
    queryFn: () => tokenVariantImages(source, scope),
    enabled: source.length > 0,
    staleTime: Infinity,
    refetchInterval: false,
  });
  const images = token ? tokenPoses(token, shared.data) : [];
  const loading = source.length > 0 && shared.isPending;
  const save = useMutation({
    mutationFn: async ({
      file,
      patch,
      current,
    }: {
      file: File;
      patch: Patch;
      current: string[];
    }) => {
      const { imageDataUrl } = await readImageFile(file, TOKEN_IMAGE_SIZE);
      if (current.includes(imageDataUrl)) {
        patch({ imageDataUrl, variants: current });
        return;
      }
      const variants = [...current, imageDataUrl];
      if (account && (characterId || creatureId)) {
        const ids = await Promise.all(variants.map(assetIdFor));
        if (characterId) {
          const record = await getCharacter(characterId);
          const sheet = normalizeCharacter(record.data);
          if (sheet.readOnly) {
            throw new Error("Esta ficha está em uma versão mais recente.");
          }
          if (tokenVariantIds(record.data).some((id) => !ids.includes(id))) {
            await client.invalidateQueries({ queryKey: characterKeys.list });
            throw new Error("As variantes da ficha mudaram. Tente de novo.");
          }
          await saveCharacterData(characterId, record.revision, {
            ...sheet.data,
            ...(record.data as Record<string, unknown>),
            tokenVariantAssetIds: ids,
          });
          void client.invalidateQueries({ queryKey: characterKeys.list });
        } else if (creatureId) {
          const creature = await getCreature(creatureId);
          if (tokenVariantIds(creature.data).some((id) => !ids.includes(id))) {
            void client.invalidateQueries({ queryKey: archiveKeys.creatures });
            if (scope) void client.invalidateQueries({ queryKey: archiveKeys.campaign(scope) });
            throw new Error("As variantes da criatura mudaram. Tente de novo.");
          }
          await updateCreature(creatureId, {
            data: { ...creature.data, tokenVariantAssetIds: ids },
          });
          void client.invalidateQueries({ queryKey: archiveKeys.creatures });
          if (scope) void client.invalidateQueries({ queryKey: archiveKeys.campaign(scope) });
        }
      }
      patch({ imageDataUrl, variants });
    },
    onError: (error) => toast.error(describeError(error)),
  });

  return {
    images,
    pending: save.isPending || loading,
    add(file: File, patch: Patch) {
      if (token && !save.isPending && !loading && images.length < TOKEN_POSE_SLOTS) {
        save.mutate({ file, patch, current: images });
      }
    },
  };
}

export type TokenVariantControls = ReturnType<typeof useTokenVariants>;
