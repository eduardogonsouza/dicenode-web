import { IconCopy, IconFileUpload, IconPhoto } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { StepActions, StepBody, StepFoot } from "@/components/DialogSteps";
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
  const fileRef = useRef<HTMLInputElement>(null);
  const hasDocument = files.some((file) => !isImageFile(file));

  return (
    <>
      <StepBody>
        {json.catalogFailed && (
          <Notice tone="alert" onRetry={json.reloadCatalog}>
            O catálogo não abriu, e a importação precisa dele.
          </Notice>
        )}
        <InstructionsButton
          disabled={!json.isReady}
          textOf={() => aiInstructions(target.kind, json.catalog)}
        />
        <div className="grid justify-items-start gap-2">
          <PanelNote>Escolha o JSON e, se tiver, as imagens dele.</PanelNote>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => fileRef.current?.click()}>
              <IconFileUpload aria-hidden="true" />
              Escolher arquivos
            </Button>
            {files.length > 0 && (
              <Button tone="ghost" onClick={() => onFiles([])}>
                Tirar arquivos
              </Button>
            )}
          </div>
          {files.length > 0 && (
            <p className="m-0 [font:500_var(--text-md)/1.45_var(--font-sans)] text-text">
              {files.map(({ name }) => name).join(", ")}
            </p>
          )}
          <input
            ref={fileRef}
            type="file"
            multiple
            hidden
            accept={`.json,application/json,${IMAGE_ACCEPT}`}
            onChange={(event) => {
              onFiles([...files, ...(event.currentTarget.files ?? [])]);
              event.currentTarget.value = "";
            }}
          />
        </div>
        {!hasDocument && (
          <TextField
            label="Ou cole o JSON aqui"
            name="json"
            rows={7}
            value={text}
            onValueChange={onText}
          />
        )}
        {json.error && <PanelError role="alert">{json.error}</PanelError>}
      </StepBody>
      <StepFoot>
        <span role="status" className="[font:500_var(--text-md)/1.4_var(--font-sans)] text-muted">
          {!json.isReady && !json.catalogFailed && "Abrindo o catálogo…"}
        </span>
        <StepActions>
          <Button
            tone="primary"
            disabled={!json.isReady || (!hasDocument && !text.trim())}
            onClick={() => json.read(text, files)}
          >
            Ver prévia
          </Button>
        </StepActions>
      </StepFoot>
    </>
  );
}

function InstructionsButton({ disabled, textOf }: { disabled: boolean; textOf: () => string }) {
  const [shown, setShown] = useState<string | null>(null);
  const copy = () => {
    const instructions = textOf();
    navigator.clipboard.writeText(instructions).then(
      () => toast("Instruções copiadas."),
      () => setShown(instructions),
    );
  };
  return (
    <div className="grid justify-items-start gap-2 pb-3.5 border-b border-line">
      <PanelNote>
        Quer que uma IA escreva? Copie as instruções, faça o seu pedido no fim e traga a resposta
        para cá.
      </PanelNote>
      <Button disabled={disabled} onClick={copy}>
        <IconCopy aria-hidden="true" />
        Copiar instruções para IA
      </Button>
      {shown && (
        <div className="w-full">
          <TextField
            label="O navegador não deixou copiar. Selecione o texto e copie."
            name="instructions"
            rows={6}
            value={shown}
          />
        </div>
      )}
    </div>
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
