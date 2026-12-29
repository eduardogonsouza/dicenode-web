import { IconCloud, IconPlus, IconTrash } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import type { AccountSound } from "@/api/sounds";
import { describeError } from "@/api/describeError";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { FileDropZone } from "@/components/FileDropZone";
import { PanelError, PanelNote } from "@/components/PanelText";
import { PaperInput } from "@/components/PaperControls";
import { SearchField } from "@/components/SearchField";
import { SoundGroup, SoundRowButton } from "@/components/SoundParts";
import { useAccountSounds, useDeleteAccountSound } from "@/hooks/archive/useAccountSounds";
import type { useSoundFiles, SoundImport } from "@/hooks/tabletop/useSoundFiles";
import { CHANNEL_LABELS, SOUND_LABELS, type SoundKind } from "@/utils/sound/kinds";
import { SOUND_ACCEPT } from "@/utils/sound/soundFile";
import { formatBytes } from "@/utils/forge/files";
import { searchBy } from "@/utils/search";

function ImportProgress({ name, at, total, done }: SoundImport) {
  return (
    <div className="grid gap-2 p-3 bg-bg border border-line rounded-md" role="status">
      <div className="flex gap-2 [font:600_var(--text-sm)/1.35_var(--font-sans)]">
        <span className="flex-1 min-w-0 truncate">{name}</span>
        <span className="flex-none text-muted tabular-nums">
          {total > 1 && `${at} de ${total} · `}
          {done}%
        </span>
      </div>
      <span className="h-1.5 bg-raised rounded-full overflow-hidden" aria-hidden="true">
        <span
          className="block h-full bg-brand rounded-full origin-left"
          style={{ transform: `scaleX(${done / 100})` }}
        />
      </span>
      <span className="[font:500_var(--text-xs)/1.35_var(--font-sans)] text-muted">
        Comprimindo sem perder qualidade
      </span>
    </div>
  );
}

interface AccountSoundsProps {
  known: ReadonlySet<string>;
  onUse: (sound: AccountSound) => void;
}

function AccountSounds({ known, onUse }: AccountSoundsProps) {
  const sounds = useAccountSounds(true);
  const removal = useDeleteAccountSound();
  const [query, setQuery] = useState("");
  const [leaving, setLeaving] = useState<AccountSound | null>(null);
  if (sounds.isPending) {
    return <PanelNote role="status">Abrindo os sons da conta…</PanelNote>;
  }
  if (sounds.isError) {
    return (
      <PanelError role="alert">
        <span>{describeError(sounds.error)}</span>
      </PanelError>
    );
  }
  const { items, usedBytes, quotaBytes } = sounds.data;
  if (items.length === 0) {
    return (
      <PanelNote>
        Os sons que você põe numa mesa da sua conta aparecem aqui, para usar em qualquer outra.
      </PanelNote>
    );
  }
  return (
    <div className="grid gap-2">
      <SearchField
        label="Procurar nos sons da conta"
        placeholder="Procurar pelo nome"
        value={query}
        onChange={setQuery}
        icon
      />
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-1 m-0 p-0 list-none">
        {searchBy(items, query, ["name"]).map((item) => {
          const here = known.has(item.assetId);
          return (
            <li key={item.id} className="flex items-center bg-bg border border-line rounded-md">
              <span className="grid flex-1 gap-0.5 min-w-0 py-1.5 pl-3">
                <span className="truncate [font:600_var(--text-md)/1.3_var(--font-sans)]">
                  {item.name}
                </span>
                <span className="[font:500_var(--text-xs)/1.3_var(--font-sans)] text-muted">
                  {SOUND_LABELS[item.kind]} · {here ? "nesta mesa" : formatBytes(item.sizeBytes)}
                </span>
              </span>
              {!here && (
                <SoundRowButton
                  aria-label={`Usar ${item.name} nesta mesa`}
                  title="Usar nesta mesa"
                  onClick={() => onUse(item)}
                >
                  <IconPlus aria-hidden="true" />
                </SoundRowButton>
              )}
              <SoundRowButton
                aria-label={`Apagar ${item.name} da conta`}
                title="Apagar da conta"
                onClick={() => {
                  removal.reset();
                  setLeaving(item);
                }}
              >
                <IconTrash aria-hidden="true" />
              </SoundRowButton>
            </li>
          );
        })}
      </ul>
      <PanelNote>
        {formatBytes(usedBytes)} de {formatBytes(quotaBytes)} usados.
      </PanelNote>
      {leaving && (
        <ConfirmDialog
          open
          onOpenChange={() => setLeaving(null)}
          title="Apagar da conta?"
          description={`"${leaving.name}" sai dos sons da conta. As mesas que já usam este som continuam com ele.`}
          confirmLabel="Apagar"
          tone="danger"
          pending={removal.isPending}
          error={removal.isError ? describeError(removal.error) : null}
          onConfirm={() => removal.mutate(leaving.id, { onSuccess: () => setLeaving(null) })}
        />
      )}
    </div>
  );
}

interface SoundAddProps {
  kind: SoundKind;
  files: ReturnType<typeof useSoundFiles>;
  knownAssets: ReadonlySet<string> | null;
}

export function SoundAdd({ kind, files, knownAssets }: SoundAddProps) {
  const [accountOpen, setAccountOpen] = useState(false);
  const { importing, errors } = files;

  const addLink = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("url");
    if (field instanceof HTMLInputElement && files.addLink(field.value.trim(), kind)) {
      field.value = "";
    }
  };

  return (
    <SoundGroup title={`Acrescentar em ${CHANNEL_LABELS[kind]}`}>
      {importing ? (
        <ImportProgress {...importing} />
      ) : (
        <FileDropZone
          shape="line"
          accept={SOUND_ACCEPT}
          title="Arraste os sons para cá"
          touchTitle="Escolher arquivos de som"
          onFiles={(picked) => void files.importFiles(picked, kind)}
        />
      )}
      <form className="flex items-center gap-2" onSubmit={addLink}>
        <div className="flex-1 min-w-0 [&>input]:h-10 pointer-coarse:[&>input]:h-11 [&>input]:px-3">
          <PaperInput
            name="url"
            type="url"
            aria-label="Link do som"
            onChange={files.clearErrors}
            placeholder={kind === "music" ? "Link do YouTube ou .mp3" : "Link do arquivo .mp3"}
          />
        </div>
        <Button type="submit">Usar link</Button>
      </form>
      {errors.map((error) => (
        <PanelError key={error} role="alert">
          <span>{error}</span>
        </PanelError>
      ))}
      {knownAssets && (
        <Button aria-expanded={accountOpen} onClick={() => setAccountOpen(!accountOpen)}>
          <IconCloud aria-hidden="true" />
          {accountOpen ? "Fechar os sons da conta" : "Sons da conta"}
        </Button>
      )}
      {knownAssets && accountOpen && (
        <AccountSounds
          known={knownAssets}
          onUse={({ assetId, name, kind: savedKind }) =>
            files.add([{ name, kind: savedKind, assetId, blobId: `audio-${assetId}` }])
          }
        />
      )}
    </SoundGroup>
  );
}
