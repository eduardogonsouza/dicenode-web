import { IconCopy, IconFileText, IconPhoto, IconX } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { StepActions, StepBody, StepFoot } from "@/components/DialogSteps";
import { FileDropZone } from "@/components/FileDropZone";
import { IconButton } from "@/components/IconButton";
import { Notice } from "@/components/Notice";
import { PanelError, PanelNote } from "@/components/PanelText";
import { Tag } from "@/components/Tags";
import { TextField } from "@/components/TextField";
import type { ImportTarget } from "@/hooks/transfer/saveItem";
import { useJsonImport, type TakenName } from "@/hooks/transfer/useJsonImport";
import { ImportProgress } from "@/screens/Characters/components/ImportCrisGallery";
import { plural } from "@/utils/format";
import { IMAGE_ACCEPT, isImageFile } from "@/utils/tabletop/editor/imageFiles";
import { aiInstructions } from "@/utils/transfer/instructions";
import type { TransferKind } from "@/types/transfer";
import type { ReviewRow } from "@/utils/transfer/review";

interface ImportJsonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  target: ImportTarget;
  taken: readonly TakenName[];
}

type JsonImport = ReturnType<typeof useJsonImport>;

const PICTURE_STATE = { none: null, ready: "Com imagem", missing: "Imagem não encontrada" };

const SOURCE: Record<TransferKind, string> = {
  agentes: "a ficha do agente",
  criaturas: "a ficha da criatura",
  objetos: "a lista dos objetos",
  homebrew: "o seu homebrew",
};

export function ImportJsonDialog({
  open,
  onOpenChange,
  title,
  target,
  taken,
}: ImportJsonDialogProps) {
  const json = useJsonImport(target, taken, open, (count) => {
    onOpenChange(false);
    toast.success(plural(count, "item importado.", "itens importados."));
  });
  const [text, setText] = useState("");
  const [files, setFiles] = useState<readonly File[]>([]);
  const isSaving = json.step === "saving";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next || !isSaving) onOpenChange(next);
      }}
      title={title}
      framedHead={null}
    >
      {json.step === "choose" && (
        <ChooseStep
          json={json}
          target={target}
          text={text}
          files={files}
          onText={setText}
          onFiles={setFiles}
        />
      )}
      {json.step === "review" && <ReviewStep json={json} />}
      {isSaving && <SavingStep json={json} />}
      {json.step === "failed" && <FailedStep json={json} onClose={() => onOpenChange(false)} />}
    </Dialog>
  );
}

function ChooseStep({
  json,
  target,
  text,
  files,
  onText,
  onFiles,
}: {
  json: JsonImport;
  target: ImportTarget;
  text: string;
  files: readonly File[];
  onText: (text: string) => void;
  onFiles: (files: readonly File[]) => void;
}) {
  const hasDocument = files.some((file) => !isImageFile(file));
  const hasSource = hasDocument || text.trim() !== "";

  return (
    <>
      <StepBody>
        {json.catalogFailed && (
          <Notice tone="alert" onRetry={json.reloadCatalog}>
            O catálogo não abriu, e a importação precisa dele.
          </Notice>
        )}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_280px]">
          <section className="grid content-start gap-3.5 min-w-0" aria-label="Arquivo">
            <div className="grid text-muted [&_b]:text-text">
              <FileDropZone
                shape="strip"
                accept={`.json,application/json,${IMAGE_ACCEPT}`}
                title="Arraste o arquivo JSON para cá"
                touchTitle="Toque para escolher o arquivo JSON"
                onFiles={(added) => onFiles([...files, ...added])}
              />
            </div>
            {files.length > 0 ? (
              <PickedFiles files={files} onChange={onFiles} />
            ) : (
              <PanelNote>
                Serve o arquivo que você baixou do DiceNode. Se as imagens vieram separadas, mande
                junto.
              </PanelNote>
            )}
            {!hasDocument && (
              <TextField
                label="Ou cole o JSON aqui"
                name="json"
                rows={6}
                value={text}
                onValueChange={onText}
              />
            )}
            {json.error && <PanelError role="alert">{json.error}</PanelError>}
          </section>
          <ConvertGuide
            source={SOURCE[target.kind]}
            disabled={!json.isReady}
            textOf={() =>
              aiInstructions(
                target.kind,
                json.catalog,
                target.kind === "homebrew" ? target.system : undefined,
              )
            }
          />
        </div>
      </StepBody>
      <StepFoot>
        <span role="status" className="[font:500_var(--text-md)/1.4_var(--font-sans)] text-muted">
          {json.isReady
            ? !hasSource && "Escolha um arquivo ou cole o JSON para continuar."
            : !json.catalogFailed && "Abrindo o catálogo…"}
        </span>
        <StepActions>
          <Button
            tone="primary"
            disabled={!json.isReady || !hasSource}
            onClick={() => json.read(text, files)}
          >
            Ver prévia
          </Button>
        </StepActions>
      </StepFoot>
    </>
  );
}

function PickedFiles({
  files,
  onChange,
}: {
  files: readonly File[];
  onChange: (files: readonly File[]) => void;
}) {
  return (
    <ul className="grid gap-1.5 m-0 p-0 list-none" aria-label="Arquivos escolhidos">
      {files.map((file, index) => {
        const FileIcon = isImageFile(file) ? IconPhoto : IconFileText;
        return (
          <li
            key={index}
            className="flex items-center gap-2.5 min-w-0 min-h-11 py-1 pr-1.5 pl-3 bg-raised border border-solid border-line rounded-md [&>svg]:flex-none [&>svg]:size-4.5 [&>svg]:text-muted"
          >
            <FileIcon aria-hidden="true" />
            <span className="flex-1 min-w-0 truncate [font:500_var(--text-md)/1.4_var(--font-sans)] text-text">
              {file.name}
            </span>
            <IconButton
              label={`Tirar ${file.name}`}
              onClick={() => onChange(files.filter((_, position) => position !== index))}
            >
              <IconX aria-hidden="true" />
            </IconButton>
          </li>
        );
      })}
    </ul>
  );
}

function ConvertGuide({
  source,
  disabled,
  textOf,
}: {
  source: string;
  disabled: boolean;
  textOf: () => string;
}) {
  const [shown, setShown] = useState<string | null>(null);
  const copy = () => {
    const instructions = textOf();
    navigator.clipboard.writeText(instructions).then(
      () => toast("Instruções copiadas."),
      () => setShown(instructions),
    );
  };
  const steps = [
    "Copie as instruções.",
    `Cole numa IA, como ChatGPT, Gemini ou Claude, e mande junto ${source}.`,
    "Copie a resposta e cole nesta janela.",
  ];
  return (
    <section
      className="grid content-start gap-3 min-w-0 pt-5 border-t border-line md:pt-0 md:pl-6 md:border-t-0 md:border-l"
      aria-labelledby="convert-guide"
    >
      <h3
        id="convert-guide"
        className="m-0 [font:700_var(--text-control)/1.35_var(--font-sans)] text-text"
      >
        Está em PDF, foto ou texto?
      </h3>
      <PanelNote>Uma IA passa para JSON por você.</PanelNote>
      <ol className="grid gap-2.5 m-0 p-0 list-none">
        {steps.map((step, index) => (
          <li
            key={step}
            className="grid grid-cols-[20px_minmax(0,1fr)] items-baseline gap-2 [font:500_var(--text-md)/1.45_var(--font-sans)] text-text"
          >
            <span className="[font-family:var(--font-stencil)] text-muted" aria-hidden="true">
              {index + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
      <Button className="mt-1 justify-center" disabled={disabled} onClick={copy}>
        <IconCopy aria-hidden="true" />
        Copiar instruções
      </Button>
      {shown && (
        <TextField
          label="O navegador não deixou copiar. Selecione o texto e copie."
          name="instructions"
          rows={6}
          value={shown}
        />
      )}
    </section>
  );
}

function ReviewStep({ json }: { json: JsonImport }) {
  const imageRef = useRef<HTMLInputElement>(null);
  const [imageFor, setImageFor] = useState(0);
  const count = json.chosen.size;

  return (
    <>
      <StepBody>
        {json.limit && <PanelError role="alert">{json.limit}</PanelError>}
        <ul className="grid m-0 p-0 list-none">
          {json.rows.map((row) => (
            <ReviewItem
              key={row.index}
              row={row}
              checked={json.chosen.has(row.index)}
              onToggle={() => json.toggle(row.index)}
              onImage={() => {
                setImageFor(row.index);
                imageRef.current?.click();
              }}
            />
          ))}
        </ul>
        <input
          ref={imageRef}
          type="file"
          hidden
          accept={IMAGE_ACCEPT}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) json.setImage(imageFor, file);
            event.currentTarget.value = "";
          }}
        />
      </StepBody>
      <StepFoot>
        <span role="status" className="[font:500_var(--text-md)/1.4_var(--font-sans)] text-muted">
          {json.rows.length} no arquivo · {plural(count, "marcado", "marcados")}
        </span>
        <StepActions>
          <Button onClick={json.back}>Voltar</Button>
          <Button tone="primary" disabled={count === 0 || json.limit !== null} onClick={json.start}>
            Importar {count}
          </Button>
        </StepActions>
      </StepFoot>
    </>
  );
}

function ReviewItem({
  row,
  checked,
  onToggle,
  onImage,
}: {
  row: ReviewRow;
  checked: boolean;
  onToggle: () => void;
  onImage: () => void;
}) {
  const name = row.name || `Item ${row.index + 1}`;
  const picture = PICTURE_STATE[row.image];
  return (
    <li className="flex items-start gap-3 py-2 border-0 not-last:border-b border-solid border-line">
      <label className="flex flex-1 items-start gap-2.5 min-w-0 min-h-11 py-1.5 cursor-pointer has-disabled:cursor-not-allowed">
        <input
          className="flex-none size-5 m-0 accent-brand"
          type="checkbox"
          checked={checked}
          disabled={row.problem !== null}
          onChange={onToggle}
        />
        <span className="grid gap-1 min-w-0">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <b className="[font:600_var(--text-md)/1.4_var(--font-sans)] text-text">{name}</b>
            {row.exists && <Tag tone="neutral">Já existe</Tag>}
          </span>
          {[row.detail, picture].filter(Boolean).length > 0 && (
            <span className="[font:500_var(--text-sm)/1.4_var(--font-sans)] text-muted">
              {[row.detail, picture].filter(Boolean).join(" · ")}
            </span>
          )}
          {row.problem && (
            <span className="[font:600_var(--text-sm)/1.4_var(--font-sans)] text-text">
              Não entra: {row.problem}
            </span>
          )}
          {row.warnings.map((warning) => (
            <span
              key={warning}
              className="[font:500_var(--text-sm)/1.4_var(--font-sans)] text-text"
            >
              {warning}
            </span>
          ))}
        </span>
      </label>
      {!row.problem && (
        <Button
          className="flex-none pointer-coarse:min-h-11 max-sm:px-3"
          aria-label={`${row.image === "ready" ? "Trocar" : "Escolher"} imagem de ${name}`}
          onClick={onImage}
        >
          <IconPhoto aria-hidden="true" />
          <span className="max-sm:hidden">
            {row.image === "ready" ? "Trocar imagem" : "Escolher imagem"}
          </span>
        </Button>
      )}
    </li>
  );
}

function SavingStep({ json }: { json: JsonImport }) {
  const [stopping, setStopping] = useState(false);
  return (
    <>
      <StepBody>
        <ImportProgress
          label="Importando"
          done={json.progress.done}
          total={json.progress.total || 1}
        />
        <PanelNote>Deixe esta janela aberta até terminar.</PanelNote>
      </StepBody>
      <StepFoot>
        <span role="status" className="[font:500_var(--text-md)/1.4_var(--font-sans)] text-muted">
          {stopping && "Parando depois deste item…"}
        </span>
        <StepActions>
          <Button
            disabled={stopping}
            onClick={() => {
              setStopping(true);
              json.stop();
            }}
          >
            Parar
          </Button>
        </StepActions>
      </StepFoot>
    </>
  );
}

function NamesByReason({ outcomes }: { outcomes: JsonImport["failures"] }) {
  const reasons = [...new Set(outcomes.map(({ reason }) => reason))];
  return reasons.map((reason) => (
    <span key={reason} className="block">
      {outcomes
        .filter((outcome) => outcome.reason === reason)
        .map(({ name }) => name)
        .join(", ")}
      : {reason}
    </span>
  ));
}

function FailedStep({ json, onClose }: { json: JsonImport; onClose: () => void }) {
  const { done, total } = json.progress;
  const isPartial = done < total;
  return (
    <>
      <StepBody>
        {json.failures.length > 0 && (
          <Notice tone="alert">
            <b>Não entraram:</b>
            <NamesByReason outcomes={json.failures} />
          </Notice>
        )}
        {json.incomplete.length > 0 && (
          <Notice>
            <b>Entraram com falta:</b>
            <NamesByReason outcomes={json.incomplete} />
          </Notice>
        )}
      </StepBody>
      <StepFoot>
        <span role="status" className="[font:500_var(--text-md)/1.4_var(--font-sans)] text-muted">
          {done} de {total} importados
        </span>
        <StepActions>
          <Button tone={isPartial ? "secondary" : "primary"} onClick={onClose}>
            Fechar
          </Button>
          {isPartial && (
            <Button tone="primary" onClick={json.start}>
              {json.failures.length > 0 ? "Tentar de novo" : "Continuar"}
            </Button>
          )}
        </StepActions>
      </StepFoot>
    </>
  );
}
