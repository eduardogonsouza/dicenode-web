import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { describeError } from "@/api/describeError";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { ARCHIVE_SECTION, ARCHIVE_SECTION_TITLE } from "@/components/archiveClasses";
import { PANEL_MUTED } from "@/components/panelClasses";
import { useAdoptToken, useDeleteEntry } from "@/hooks/archive/mutations";
import { useThumbnailUrls } from "@/hooks/archive/queries";
import type { ArchiveEntry, Creature, TokenItem } from "@/types/archive";
import { entryPath } from "@/utils/archive/entries";
import { Portrait } from "./Portrait";

const LIST = "grid gap-2 m-0 p-0 list-none";
const ROW = "flex flex-wrap items-center gap-3";

interface Pair {
  creature: Creature;
  token: TokenItem;
  oldToken: TokenItem | null;
}

function pairsOf(entry: ArchiveEntry, halves: readonly ArchiveEntry[]): Pair[] {
  return halves.flatMap((half) => {
    const sheet = entry.creature ? entry : half;
    const token = entry.creature ? half.token : entry.token;
    return sheet.creature && token
      ? [{ creature: sheet.creature, token, oldToken: sheet.token }]
      : [];
  });
}

export function JoinToken({
  entry,
  halves,
}: {
  entry: ArchiveEntry;
  halves: readonly ArchiveEntry[];
}) {
  const navigate = useNavigate();
  const adopt = useAdoptToken();
  const remove = useDeleteEntry();
  const [chosen, setChosen] = useState<Pair | null>(null);
  const pairs = pairsOf(entry, halves);
  const thumbnails = useThumbnailUrls(halves.map((half) => half.imageAssetId));
  if (pairs.length === 0) {
    return null;
  }

  const join = async ({ creature, token, oldToken }: Pair) => {
    await adopt.mutateAsync({ creatureId: creature.id, tokenId: token.id });
    setChosen(null);
    if (oldToken) {
      remove(`O token antigo de ${token.name} saiu do bestiário.`, {
        token: oldToken,
        creature: null,
      });
    } else {
      toast(`A ficha de ${token.name} agora usa este token.`);
    }
    void navigate(entryPath(token.id));
  };

  return (
    <section className={ARCHIVE_SECTION}>
      <h3 className={ARCHIVE_SECTION_TITLE}>Outro cartão com este nome</h3>
      <p className={PANEL_MUTED}>
        {entry.creature
          ? "Há um token sem ficha com o mesmo nome. Junte os dois num cartão só."
          : "Há uma criatura com ficha e o mesmo nome. Junte os dois num cartão só."}
      </p>
      <ul className={LIST}>
        {pairs.map((pair, index) => {
          const half = halves[index];
          return (
            <li key={`${pair.creature.id}-${pair.token.id}`} className={ROW}>
              {half && (
                <Portrait
                  name={half.name}
                  url={half.imageAssetId ? thumbnails.get(half.imageAssetId) : undefined}
                  element={half.element}
                  size="wall"
                />
              )}
              <Button
                onClick={() => {
                  adopt.reset();
                  setChosen(pair);
                }}
              >
                {entry.creature ? "Usar este token" : "Usar o token nesta ficha"}
              </Button>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={chosen !== null}
        onOpenChange={(open) => {
          if (!open && !adopt.isPending) setChosen(null);
        }}
        title={`Juntar os dois cartões de ${entry.name}?`}
        description={
          chosen?.oldToken
            ? "A ficha passa a usar o token sem ficha, e o token que ela usava sai do bestiário. As mesas que já usam o token antigo continuam com a cópia delas."
            : "A ficha passa a usar o token sem ficha. Nada é apagado."
        }
        confirmLabel="Juntar"
        pending={adopt.isPending}
        error={adopt.isError ? describeError(adopt.error) : null}
        onConfirm={() => {
          if (chosen) void join(chosen).catch(() => undefined);
        }}
      />
    </section>
  );
}
