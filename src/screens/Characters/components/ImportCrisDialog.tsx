import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { Button, buttonClass } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { Notice } from "@/components/Notice";
import { TextField } from "@/components/TextField";
import { useCrisImport, type CrisFailure, type SavedAgent } from "@/hooks/characters/useCrisImport";
import { crisLinks, MAX_CRIS_LINKS } from "@/utils/characters/crisLinks";
import { plural } from "@/utils/format";
import {
  AgentCard,
  FailedCard,
  Gallery,
  ImportProgress,
  ImportSteps,
  LinkGuide,
  LoadingCard,
} from "./ImportCrisGallery";
import { AgentRow } from "./ImportCrisRow";
import { PanelError } from "@/components/PanelText";

const NOTICE =
  "Importação não oficial, sem vínculo com o C.R.I.S., usa somente os dados públicos da ficha.";
const CONSENT =
  "A ficha é minha ou tenho permissão; entendo que é não oficial e pode vir incompleta.";
const CONSENT_MANY =
  "As fichas são minhas ou tenho permissão; entendo que é não oficial e elas podem vir incompletas.";
const CATALOG_FAILED =
  "A ficha foi encontrada, mas o catálogo do livro não carregou. Busque de novo em instantes.";
const LINK_HINT = `Um link por linha, até ${MAX_CRIS_LINKS} por vez.`;
const TOO_MANY = `Cole até ${MAX_CRIS_LINKS} links por vez.`;
const SAVE_PHOTO = "Salve a imagem no C.R.I.S. e envie pela ficha.";
const LOST_PHOTO_TOAST_MS = 20_000;

interface ImportCrisDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaignId: string | null;
}

function FailureNotice({
  title,
  failure,
  children,
}: {
  title: string;
  failure: CrisFailure;
  children?: ReactNode;
}) {
  return (
    <Notice tone="alert" actions={children}>
      <b>{title}</b>
      <span className="block">{failure.reason}</span>
    </Notice>
  );
}

function lostImagesMessage(photos: string[], pictures: string[] = []) {
  const lost = [
    photos.length > 0 && `Sem a foto: ${photos.join(", ")}.`,
    pictures.length > 0 && `Faltaram imagens: ${pictures.join(", ")}.`,
  ].filter(Boolean);
  return lost.length > 0 ? [...lost, SAVE_PHOTO].join(" ") : null;
}

function lostWhenSaved(saved: Iterable<SavedAgent>) {
  const all = [...saved];
  return lostImagesMessage(
    all.filter(({ photoLost }) => photoLost).map(({ record }) => record.name),
    all
      .filter(({ picturesLost }) => picturesLost > 0)
      .map(({ record, picturesLost }) => `${record.name} (${picturesLost})`),
  );
}

export function ImportCrisDialog({ open, onOpenChange, campaignId }: ImportCrisDialogProps) {
  const navigate = useNavigate();
  const formId = useId();
  const [text, setText] = useState("");
  const [tooMany, setTooMany] = useState(false);
  const [adding, setAdding] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const cris = useCrisImport(campaignId, open, openOnlyAgent);
  const { catalog, agents, entries, failures, missing, saved } = cris;
  const links = crisLinks(text);

  function openOnlyAgent(done: SavedAgent[]) {
    const [only] = done;
    if (!only || entries.length > 1) {
      return;
    }
    const lostImages = lostWhenSaved(done);
    if (lostImages) {
      toast(lostImages, { duration: LOST_PHOTO_TOAST_MS });
    }
    leave();
    void navigate(`/fichas/${only.record.id}`);
  }

  function leave() {
    cris.reset();
    setText("");
    setTooMany(false);
    setAdding(false);
    setAgreed(false);
    onOpenChange(false);
  }

  function changeOpen(next: boolean) {
    if (next) {
      onOpenChange(true);
    } else if (!cris.isCreating) {
      leave();
    }
  }

  function addLinks() {
    setText(failures.map(({ link }) => link).join("\n"));
    setAgreed(false);
    setAdding(true);
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const exceeds = links.length > MAX_CRIS_LINKS;
    setTooMany(exceeds);
    if (!exceeds && links.length > 0) {
      setAdding(false);
      cris.search(links);
    }
  }

  const failureNotices = failures.map((failure) => (
    <FailureNotice key={failure.link} title={failure.link} failure={failure}>
      <Button disabled={cris.retrying !== null} onClick={() => cris.retry(failure.link)}>
        {cris.retrying === failure.link ? "Buscando…" : "Tentar de novo"}
      </Button>
      <Button disabled={cris.retrying !== null} onClick={() => cris.remove(failure.link)}>
        Tirar
      </Button>
    </FailureNotice>
  ));
  const moreLinks = (
    <Button disabled={cris.isCreating || cris.retrying !== null} onClick={addLinks}>
      Mais links
    </Button>
  );

  if (cris.isSearching) {
    const settled = entries.filter(({ status }) => status === "found" || status === "failed");
    return (
      <Dialog
        open={open}
        onOpenChange={changeOpen}
        title="Procurando seus agentes"
        framedHead={<ImportSteps current={1} />}
      >
        <StepBody key="searching">
          <Gallery>
            {entries.map(({ link, status }) => {
              const agent = agents.find((found) => found.link === link);
              if (agent) {
                return <AgentCard key={link} agent={agent} />;
              }
              return status === "failed" ? (
                <FailedCard key={link} />
              ) : (
                <LoadingCard key={link} isWaiting={status === "waiting"} />
              );
            })}
          </Gallery>
        </StepBody>
        <StepFoot>
          <ImportProgress
            label="Fichas verificadas:"
            done={settled.length}
            total={entries.length}
          />
          <StepActions>
            <Button onClick={cris.stop}>Parar a busca</Button>
          </StepActions>
        </StepFoot>
      </Dialog>
    );
  }

  if (adding || agents.length === 0 || !catalog) {
    return (
      <Dialog
        open={open}
        onOpenChange={changeOpen}
        title="Importar do C.R.I.S."
        framedHead={<ImportSteps current={0} />}
      >
        <StepBody key="links">
          <div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-7 max-md:grid-cols-1 max-md:gap-5">
            <form id={formId} className="grid content-start gap-3.5" onSubmit={search}>
              <TextField
                label="Links das fichas"
                name="links"
                required
                rows={7}
                value={text}
                onValueChange={setText}
                placeholder="crisordemparanormal.com/agente/…"
                hint={LINK_HINT}
              />
              {(tooMany || cris.catalogFailed) && (
                <PanelError role="alert">{tooMany ? TOO_MANY : CATALOG_FAILED}</PanelError>
              )}
              {!adding &&
                failures.map((failure) => (
                  <FailureNotice key={failure.link} title={failure.link} failure={failure} />
                ))}
            </form>
            <LinkGuide />
          </div>
        </StepBody>
        <StepFoot>
          <p className="m-0 [font:400_var(--text-version)/1.5_var(--font-sans)] text-muted">
            {NOTICE}
          </p>
          <StepActions>
            {adding && <Button onClick={() => setAdding(false)}>Voltar</Button>}
            <Button type="submit" form={formId} tone="primary">
              {links.length > 1 ? "Buscar fichas" : "Buscar ficha"}
            </Button>
          </StepActions>
        </StepFoot>
      </Dialog>
    );
  }

  if (missing.length === 0 && !cris.isCreating) {
    const lostImages = lostWhenSaved(saved.values());
    return (
      <Dialog
        open={open}
        onOpenChange={changeOpen}
        title={plural(agents.length, "agente criado", "agentes criados")}
        framedHead={<ImportSteps current={2} />}
      >
        <StepBody key="done">
          <Gallery>
            {agents.map((agent) => (
              <AgentCard key={agent.link} agent={agent}>
                <Link
                  to={`/fichas/${saved.get(agent.link)?.record.id}`}
                  className={buttonClass("secondary", "w-full mt-2")}
                  aria-label={`Abrir ficha de ${agent.result.name}`}
                >
                  Abrir ficha
                </Link>
              </AgentCard>
            ))}
          </Gallery>
          {lostImages && <Notice>{lostImages}</Notice>}
          {failureNotices}
        </StepBody>
        <StepFoot>
          <p className="m-0 [font:400_var(--text-version)/1.5_var(--font-sans)] text-muted">
            As fichas já estão em Agentes.
          </p>
          <StepActions>
            {moreLinks}
            <Button tone="primary" onClick={leave}>
              Concluir
            </Button>
          </StepActions>
        </StepFoot>
      </Dialog>
    );
  }

  const savesPictures = cris.pictures.done < cris.pictures.total;
  const foundWithoutPhoto = lostImagesMessage(
    agents.filter(({ photoLost }) => photoLost).map(({ result }) => result.name),
  );
  return (
    <Dialog
      open={open}
      onOpenChange={changeOpen}
      title="Confira antes de criar"
      framedHead={<ImportSteps current={1} />}
    >
      <StepBody key="review">
        {failureNotices}
        {cris.createFailures.map((failure) => (
          <FailureNotice
            key={failure.link}
            title={`Não deu para criar: ${agents.find(({ link }) => link === failure.link)?.result.name}`}
            failure={failure}
          />
        ))}
        <ul className="grid gap-2 m-0 p-0 list-none">
          {agents.map((agent) => (
            <AgentRow
              key={agent.link}
              agent={agent}
              catalog={catalog}
              isSaved={saved.has(agent.link)}
              startsOpen={entries.length === 1}
            />
          ))}
        </ul>
        {foundWithoutPhoto && <Notice>{foundWithoutPhoto}</Notice>}
      </StepBody>
      <StepFoot>
        {cris.isCreating ? (
          <ImportProgress
            label={savesPictures ? "Imagens salvas:" : "Agentes criados:"}
            done={savesPictures ? cris.pictures.done : saved.size}
            total={savesPictures ? cris.pictures.total : agents.length}
          />
        ) : (
          <label className="flex items-start gap-2.5 cursor-pointer [font:400_var(--text-md)/1.4_var(--font-sans)]">
            <input
              className="flex-none size-[18px] m-0 mt-0.5 accent-brand"
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
            />
            {missing.length === 1 ? CONSENT : CONSENT_MANY}
          </label>
        )}
        <StepActions>
          {moreLinks}
          <Button
            tone="primary"
            disabled={!agreed || cris.isCreating || cris.retrying !== null}
            onClick={cris.create}
          >
            {cris.isCreating
              ? "Criando…"
              : missing.length === 1
                ? "Criar agente"
                : `Criar ${missing.length} agentes`}
          </Button>
        </StepActions>
      </StepFoot>
    </Dialog>
  );
}

function StepBody({ children }: { children: ReactNode }) {
  return (
    <div className="grid flex-1 content-start gap-3.5 min-h-0 overflow-y-auto pt-0.5 px-6 pb-5 max-sm:px-4 wrap-anywhere">
      {children}
    </div>
  );
}

function StepFoot({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-none items-center gap-4 py-3.5 px-6 border-t border-line [&>:first-child]:flex-1 [&>:first-child]:min-w-0 max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:px-4 max-sm:pb-[calc(18px+env(safe-area-inset-bottom))]">
      {children}
    </div>
  );
}

function StepActions({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-none gap-2 max-sm:[&>:last-child]:flex-1 max-sm:[&>[data-text-button]]:min-h-11">
      {children}
    </div>
  );
}
