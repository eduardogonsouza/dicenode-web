import { IconBook2, IconFileUpload } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { ForgeDropZone } from "@/components/ForgeDropZone";
import { ForgeEmpty } from "@/components/ForgeParts";
import type { ForgeDocument } from "@/types/forge";
import { ForgeCard, RevealButton } from "./ForgeCard";
import { ForgeChip } from "./ForgeChip";
import type { ForgeManagerState } from "./ForgePanel";

type Audience = "all" | "shared" | "hidden";

const AUDIENCES: readonly { id: Audience; label: string }[] = [
  { id: "all", label: "Tudo" },
  { id: "shared", label: "Os jogadores têm" },
  { id: "hidden", label: "Só você vê" },
];

const seenBy = (audience: Audience) => (document: ForgeDocument) =>
  audience === "all" || document.shared === (audience === "shared");

export function ForgeBoard({
  manager,
  visible,
  onClear,
}: {
  manager: ForgeManagerState;
  visible: readonly ForgeDocument[];
  onClear: () => void;
}) {
  const [audience, setAudience] = useState<Audience>("all");
  const { documents, upload } = manager;
  const sendHidden = (files: File[]) => void upload.send(files, { shared: false });

  if (documents.length === 0) {
    return (
      <ForgeEmpty
        icon={IconFileUpload}
        title="A forja está vazia"
        actions={<ForgeDropZone shape="full" pending={upload.pending} onFiles={sendHidden} />}
      >
        Aqui ficam os papéis da campanha: mapas, cartas, pistas, fotos e regras da casa. O que você
        manda começa escondido; você decide o que os jogadores veem e quando.
      </ForgeEmpty>
    );
  }

  const shown = visible.filter(seenBy(audience));
  const showAll = () => {
    setAudience("all");
    onClear();
  };

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-2 min-w-0" role="group" aria-label="Mostrar documentos">
          {AUDIENCES.map(({ id, label }) => (
            <ForgeChip
              key={id}
              label={label}
              count={documents.filter(seenBy(id)).length}
              pressed={audience === id}
              onClick={() => setAudience(id)}
            />
          ))}
        </div>
        {documents.some((document) => document.shared) && (
          <Button tone="ghost" className="ml-auto" onClick={manager.openShelf}>
            <IconBook2 aria-hidden="true" />
            Ver como eles
          </Button>
        )}
      </div>
      {shown.length > 0 ? (
        <ul
          className="grid grid-cols-2 gap-x-3.5 gap-y-5 m-0 p-0 list-none md:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] md:gap-x-5 md:gap-y-7"
          aria-label="Documentos"
        >
          {shown.map((document) => (
            <ForgeCard
              key={document.id}
              document={document}
              options={manager.menuOf(document)}
              onOpen={() => manager.setReading(document.id)}
            >
              <RevealButton
                document={document}
                pending={manager.updatingId === document.id}
                onToggle={() => manager.toggleShared(document)}
              />
            </ForgeCard>
          ))}
        </ul>
      ) : (
        <EmptyState
          bare
          title="Nada por aqui"
          actions={<Button onClick={showAll}>Ver todos os documentos</Button>}
        />
      )}
      <ForgeDropZone
        shape="line"
        title="Solte arquivos aqui para guardar"
        touchTitle="Escolher arquivos para guardar"
        pending={upload.pending}
        onFiles={sendHidden}
      />
    </div>
  );
}
