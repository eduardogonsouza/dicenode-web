import { Tabs } from "@base-ui/react/tabs";
import { useState, type ReactNode, type ComponentProps } from "react";
import { ArchiveVariants } from "@/components/TokenVariants";
import { readArchiveVariants } from "@/utils/tabletop/model/tokenVariants";
import { OptionsMenu } from "@/components/OptionsMenu";
import { toastUndo } from "@/components/Toaster";
import { useAssetUrls } from "@/hooks/archive/queries";
import { firstLetter } from "@/utils/format";
import { useImageUpload } from "@/components/ImageField";
import { PanelError } from "@/components/PanelText";

type View = "retrato" | "token";

interface ImageSlotProps {
  noun: View;
  name: string;
  assetId: string | null;
  fallbackId?: string | null;
  previewUrl?: string;
  locked: boolean;
  onChange: (assetId: string | null) => void;
}

interface PortraitProps {
  name: string;
  portraitId: string | null;
  tokenId: string | null;
  variantData?: unknown;
  locked: boolean;
  onPortrait: (assetId: string | null) => void;
  onToken: (assetId: string | null) => void;
  onVariants: (data: Record<string, unknown>) => void;
  children: ReactNode;
}

function ImageSlot({
  noun,
  name,
  assetId,
  fallbackId = null,
  previewUrl,
  locked,
  onChange,
}: ImageSlotProps) {
  const { uploading, error, input, pick } = useImageUpload(onChange);
  const urls = useAssetUrls([assetId, fallbackId]);
  const own = urls.get(assetId ?? "");
  const url = previewUrl ?? own ?? urls.get(fallbackId ?? "");
  const action = own ? `Trocar ${noun}` : `Pôr ${noun}`;
  const frameProps = {
    type: "button" as const,
    className:
      "grid place-items-center size-[88px] p-0 overflow-hidden [font:400_var(--text-roll-result)/1_var(--font-stencil)] text-text bg-surface border-2 border-line-strong shadow-md enabled:hover:border-muted [&_img]:size-full [&_img]:object-cover data-initials:before:content-[attr(data-initials)] data-[shape=token]:rounded-[50%] data-[shape=token]:shadow-[0_0_0_3px_var(--line-strong)] data-borrowed:border-dashed data-borrowed:[&_img]:opacity-60 data-busy:opacity-60 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-[3px] not-in-data-sections:max-[601px]:size-16 not-in-data-sections:max-[601px]:text-[length:var(--text-vital)] in-data-sections:size-15 in-data-sections:text-[length:var(--text-time)]",
    "data-shape": noun,
    "data-borrowed": !previewUrl && !own && url ? "" : undefined,
    title: uploading ? "Enviando…" : action,
    disabled: locked || uploading,
    "data-busy": uploading || undefined,
    "data-initials": url ? undefined : firstLetter(name) || "?",
  };
  const image = url && <img src={url} alt="" />;
  const remove = () => {
    const previous = assetId;
    onChange(null);
    toastUndo(noun === "retrato" ? "Retrato removido." : "Token removido.", () =>
      onChange(previous),
    );
  };

  return (
    <div className="relative grid grid-rows-[auto_12px] justify-items-center gap-1 in-data-sections:grid-rows-[auto]">
      <div className="relative w-max">
        {assetId && !locked ? (
          <OptionsMenu
            label={`Opções do ${noun}`}
            trigger={<button {...frameProps} />}
            options={[
              { label: `${action}…`, onSelect: pick },
              { label: `Remover ${noun}`, onSelect: remove, danger: true },
            ]}
          >
            {image}
          </OptionsMenu>
        ) : (
          <button {...frameProps} aria-label={action} onClick={pick}>
            {image}
          </button>
        )}
      </div>
      <small className="block h-3 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted in-data-sections:hidden">
        {noun === "token" && !previewUrl && !own ? "usa o retrato" : ""}
      </small>
      {input}
      {error && <PanelError role="alert">{error}</PanelError>}
    </div>
  );
}

export function AgentHeader({
  name,
  portraitId,
  tokenId,
  variantData,
  locked,
  onPortrait,
  onToken,
  onVariants,
  children,
}: PortraitProps) {
  const [view, setView] = useState<View>("retrato");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const baseId = tokenId ?? portraitId;
  const saved = readArchiveVariants(variantData).map((entry) => entry.assetId);
  const fallback = baseId ? [baseId] : [];
  const ids = saved.length ? saved : fallback;
  const urls = useAssetUrls(view === "token" ? [...ids] : []);
  const selected = previewId && ids.includes(previewId) ? previewId : null;
  const active = selected ?? baseId ?? ids[0] ?? null;
  return (
    <Tabs.Root className="grid" value={view} onValueChange={(value) => setView(value as View)}>
      <Tabs.List
        className="flex gap-[3px] pl-[18px] in-data-sections:pl-3"
        aria-label="Imagem do agente"
      >
        <PortraitTab value="retrato">Retrato</PortraitTab>
        <PortraitTab value="token">Token</PortraitTab>
      </Tabs.List>
      <header className="grid grid-cols-[auto_minmax(240px,1fr)_auto_minmax(0,auto)_auto] items-center gap-y-3 gap-x-[26px] py-4 px-[22px] text-text bg-surface border border-line rounded-lg not-in-data-sections:min-[601px]:max-[1361px]:grid-cols-[auto_minmax(0,1fr)_auto] not-in-data-sections:max-[601px]:grid-cols-[auto_minmax(0,1fr)] in-data-sections:grid-cols-[auto_minmax(0,1fr)_auto] in-data-sections:[grid-template-areas:'portrait_name_name'_'nex_nex_nex'_'facts_facts_facts'] in-data-sections:gap-y-1.5 in-data-sections:gap-x-3 in-data-sections:py-3 in-data-sections:px-3.5">
        <PortraitPanel value="retrato">
          <ImageSlot
            noun="retrato"
            name={name}
            assetId={portraitId}
            locked={locked}
            onChange={onPortrait}
          />
        </PortraitPanel>
        <PortraitPanel value="token">
          <ImageSlot
            noun="token"
            name={name}
            assetId={tokenId}
            fallbackId={portraitId}
            locked={locked}
            previewUrl={urls.get(selected ?? (!baseId ? (active ?? "") : ""))}
            onChange={(id) => {
              setPreviewId(null);
              onToken(id);
            }}
          />
        </PortraitPanel>
        {children}
        {view === "token" && (
          <details className="col-span-full border-t border-line-strong pt-2 [&_summary]:w-fit [&_summary]:min-h-[var(--control-height,32px)] [&_summary]:py-[5px] [&_summary]:cursor-pointer [&_summary]:font-bold [&>div]:max-w-[360px]">
            <summary>Variantes</summary>
            <ArchiveVariants
              data={variantData}
              fallbackAssetIds={fallback}
              previewAssetId={active}
              onPreview={setPreviewId}
              onChange={onVariants}
              locked={locked}
            />
          </details>
        )}
      </header>
    </Tabs.Root>
  );
}

function PortraitTab({ children, ...props }: ComponentProps<typeof Tabs.Tab>) {
  return (
    <Tabs.Tab
      className="h-[26px] px-3.5 py-0 [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-surface border border-line-strong border-b-0 rounded-t-md not-aria-selected:hover:bg-hover aria-selected:bg-brand-soft aria-selected:shadow-[inset_0_0_0_1px_var(--brand)] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 in-data-sections:h-[22px] in-data-sections:px-2.5"
      {...props}
    >
      {children}
    </Tabs.Tab>
  );
}

function PortraitPanel({ children, ...props }: ComponentProps<typeof Tabs.Panel>) {
  return (
    <Tabs.Panel
      className="not-[[hidden]]:grid justify-items-center in-data-sections:[grid-area:portrait] in-data-sections:self-start"
      {...props}
    >
      {children}
    </Tabs.Panel>
  );
}
