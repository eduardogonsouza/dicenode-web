import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { Link, useBlocker, useNavigate, useParams, useSearchParams } from "react-router";
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconArrowLeft,
  IconArrowsMaximize,
  IconDownload,
  IconLayoutSidebarRight,
  IconPhotoOff,
  IconZoomIn,
  IconZoomOut,
} from "@tabler/icons-react";
import { Button, buttonClass } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { IconButton } from "@/components/IconButton";
import { describeError } from "@/api/describeError";
import { fetchForgeDesign, forgePath } from "@/api/forge";
import { ApiError } from "@/api/http";
import { useLeaveWarning, useMediaQuery } from "@/hooks/browser";
import { useCampaignRoute } from "@/hooks/campaigns/useCampaignRoute";
import { useForge, useForgeActions, useForgeDesignSave } from "@/hooks/forge/queries";
import { MAX_DOCUMENT_BYTES } from "@/utils/forge/design";
import { createEditorEngine, type EditorEngine } from "@/utils/forge/editor/engine";
import { useEditorState } from "@/utils/forge/editor/store";
import { fileSlug } from "@/utils/forge/files";
import { hasUnsavedChanges, initialSaveState, saveReducer } from "@/utils/forge/saveState";
import { forgeEditorPath, forgePagePath, forgeTemplatesPath } from "@/utils/forge/templates";
import { findTemplate } from "@/utils/forge/catalog";
import { ForgePlayerNotice } from "@/screens/Forge/components/ForgePlayerNotice";
import { AdjustPanel } from "./components/AdjustPanel";
import { ConflictBanner } from "./components/ConflictBanner";
import { EditorPanels } from "./components/EditorPanels";
import { HistoryPanel } from "./components/HistoryPanel";
import { LayersPanel } from "./components/LayersPanel";
import { ActionMenu, MenuBar, type MenuDef } from "./components/MenuBar";
import { PropsPanel } from "./components/PropsPanel";
import { SaveControl } from "./components/SaveControl";
import { StatusBar } from "./components/StatusBar";
import { ToolOptions } from "./components/ToolOptions";
import { ToolPalette } from "./components/ToolPalette";
import { useCanvasGestures } from "./components/useCanvasGestures";
import { useEditorKeys, type UiCommand } from "./components/useEditorKeys";
import type { Campaign } from "@/types/campaigns";
import type { EditorCommand, ForgeTemplate, InkKey, PropKey } from "@/types/forge";
import styles from "@/styles/forgeEditor.module.scss";

type Source =
  | { kind: "template"; template: ForgeTemplate }
  | { kind: "document"; documentId: string }
  | { kind: "image" }
  | { kind: "missing" };

type Phase =
  | { kind: "loading"; label: string }
  | { kind: "pick" }
  | { kind: "ready" }
  | { kind: "error"; title: string; detail: string; retry: boolean };

const COMMIT_DELAY = 400;

function fitInsets(width: number, panels: boolean) {
  if (width <= 760) return { top: 120, right: 16, bottom: 84, left: 16 };
  return { top: 136, right: panels ? 336 : 32, bottom: 56, left: 96 };
}
const SMALL = "(max-width: 760px)";

function Frame({ children }: { children: ReactNode }) {
  return <div className={styles.forgeEditorOutside}>{children}</div>;
}

export function ForgeEditorPage() {
  const { campaign, fallback } = useCampaignRoute();
  if (!campaign) return <Frame>{fallback}</Frame>;
  if (campaign.role !== "master") {
    return (
      <Frame>
        <ForgePlayerNotice campaign={campaign} />
      </Frame>
    );
  }
  return <EditorRoute campaign={campaign} />;
}

function requestedSource(documentId: string | undefined, params: URLSearchParams): Source {
  if (documentId) return { kind: "document", documentId };
  const modelo = params.get("modelo");
  if (modelo) {
    const template = findTemplate(modelo);
    return template ? { kind: "template", template } : { kind: "missing" };
  }
  if (params.get("imagem") === "1") return { kind: "image" };
  return { kind: "missing" };
}

const sourceKey = (source: Source) =>
  source.kind === "template"
    ? `modelo:${source.template.id}`
    : source.kind === "document"
      ? `documento:${source.documentId}`
      : source.kind;

function EditorRoute({ campaign }: { campaign: Campaign }) {
  const { documentId } = useParams();
  const [params] = useSearchParams();
  const requested = requestedSource(documentId, params);
  const [session, setSession] = useState({ key: sourceKey(requested), source: requested });
  const [owned, setOwned] = useState<string | null>(null);
  const requestedKey = sourceKey(requested);
  if (requestedKey !== session.key && !(documentId && documentId === owned)) {
    setSession({ key: requestedKey, source: requested });
  }
  return (
    <EditorSession
      key={session.key}
      campaign={campaign}
      source={session.source}
      onCreated={setOwned}
    />
  );
}

interface EditorSessionProps {
  campaign: Campaign;
  source: Source;
  onCreated: (documentId: string) => void;
}

function EditorSession({ campaign, source, onCreated }: EditorSessionProps) {
  const navigate = useNavigate();
  const path = forgePath({ campaignId: campaign.id });
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const startRef = useRef<HTMLInputElement>(null);
  const lastTick = useRef(0);
  const commitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const allowLeave = useRef(false);
  const opened = useRef(false);
  const small = useMediaQuery(SMALL);
  const [engine, setEngine] = useState<EditorEngine | null>(null);
  const [phase, setPhase] = useState<Phase>(() =>
    source.kind === "missing"
      ? {
          kind: "error",
          title: "Esse modelo não existe",
          detail: "O link pode estar incompleto. Escolha um modelo na lista.",
          retry: false,
        }
      : source.kind === "image"
        ? { kind: "pick" }
        : { kind: "loading", label: "Abrindo…" },
  );
  const [docName, setDocName] = useState(source.kind === "template" ? source.template.name : "");
  const [save, dispatch] = useReducer(saveReducer, initialSaveState);
  const [panelsPref, setPanelsPref] = useState<boolean | null>(null);
  const [confirmReload, setConfirmReload] = useState(false);
  const [resolving, setResolving] = useState(false);
  const panelsOpen = panelsPref ?? !small;
  const panelsRef = useRef(panelsOpen);

  const list = useForge(path);
  const actions = useForgeActions(path);
  const designSave = useForgeDesignSave(path);
  const savedDocument = list.data?.documents.find((item) => item.id === save.documentId) ?? null;
  const shared = savedDocument?.shared ?? false;
  const unsaved = hasUnsavedChanges(save) || (save.status === "new" && save.editedWhileSaving);
  const backTo =
    source.kind === "document" ? forgePagePath(campaign.id) : forgeTemplatesPath(campaign.id);
  const backLabel = source.kind === "document" ? "Documentos" : "Modelos";

  useLeaveWarning(unsaved || save.status === "saving");
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      (unsaved || save.status === "saving") &&
      !allowLeave.current &&
      currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const accent =
      getComputedStyle(document.documentElement).getPropertyValue("--color-manila").trim() ||
      "#d6c194";
    const created = createEditorEngine(canvas, {
      campaignId: campaign.id,
      accent,
      fitInsets: () => fitInsets(stage.clientWidth, panelsRef.current),
    });
    created.resize(stage.clientWidth, stage.clientHeight);
    const observer = new ResizeObserver(([entry]) => {
      if (entry) created.resize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(stage);
    const stopLive = created.subscribeLive(() => {
      const board = boardRef.current;
      const [zoom, , , , x, y] = created.getLive().viewport;
      if (board) board.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
    });
    const stopTick = created.subscribe(() => {
      const tick = created.getState().dirtyTick;
      if (tick > lastTick.current) {
        lastTick.current = tick;
        dispatch({ type: "edit" });
      }
    });
    setEngine(created);
    return () => {
      stopLive();
      stopTick();
      observer.disconnect();
      created.dispose();
    };
  }, [campaign.id]);

  const state = useEditorState(engine);

  const openWith = useCallback(
    async (open: () => Promise<{ missing: number }>, label: string, failTitle: string) => {
      setPhase({ kind: "loading", label });
      lastTick.current = 0;
      try {
        const { missing } = await open();
        setPhase({ kind: "ready" });
        return missing;
      } catch {
        setPhase({
          kind: "error",
          title: failTitle,
          detail: "As imagens não chegaram. Confira a conexão com a internet e tente de novo.",
          retry: true,
        });
        return null;
      }
    },
    [],
  );

  const loadDocument = useCallback(
    async (target: EditorEngine, documentId: string) => {
      const refreshed = await list.refetch();
      const document = refreshed.data?.documents.find((item) => item.id === documentId);
      if (!document) {
        setPhase({
          kind: "error",
          title: "Esse documento não está na Forja",
          detail: "Ele pode ter sido apagado. Volte aos documentos e escolha outro.",
          retry: false,
        });
        return;
      }
      if (!document.editable || !document.designUrl) {
        setPhase({
          kind: "error",
          title: "Esse documento não tem camadas para editar",
          detail: "Só os documentos salvos pelo editor podem ser editados de novo.",
          retry: false,
        });
        return;
      }
      setDocName(document.title);
      const designUrl = document.designUrl;
      const missing = await openWith(
        async () => target.open({ design: await fetchForgeDesign(designUrl) }),
        `Abrindo ${document.title}…`,
        "O documento não carregou",
      );
      if (missing === null) return;
      dispatch({ type: "loaded", documentId: document.id, revision: document.revision });
      if (missing > 0) {
        target.setHint(
          `${missing} ${missing === 1 ? "imagem não veio" : "imagens não vieram"}; as camadas delas ficaram vazias.`,
        );
      }
    },
    [list, openWith],
  );

  const start = useCallback(
    (target: EditorEngine) => {
      if (source.kind === "template") {
        void openWith(
          () => target.open({ template: source.template }),
          `Abrindo ${source.template.name}…`,
          "O modelo não carregou",
        );
      } else if (source.kind === "document") {
        void loadDocument(target, source.documentId);
      }
    },
    [source, openWith, loadDocument],
  );

  useEffect(() => {
    if (!engine || opened.current) return;
    opened.current = true;
    start(engine);
  }, [engine, start]);

  useCanvasGestures(stageRef, engine);

  useEffect(() => {
    panelsRef.current = panelsOpen;
    engine?.fit();
  }, [engine, panelsOpen]);

  const commitSoon = useCallback(
    (label: string) => {
      clearTimeout(commitTimer.current);
      commitTimer.current = setTimeout(() => engine?.commitProperty(label), COMMIT_DELAY);
    },
    [engine],
  );

  useEffect(() => () => clearTimeout(commitTimer.current), []);

  const saveNow = useCallback(
    async (revisionOverride?: number) => {
      if (!engine || save.status === "saving" || phase.kind !== "ready") return;
      engine.finishEditing();
      lastTick.current = engine.editCount();
      dispatch({ type: "start" });
      let image: Blob;
      let design;
      try {
        design = engine.currentDesign();
        image = await engine.renderImage();
      } catch {
        dispatch({ type: "failure", conflict: false });
        engine.setHint(
          "Uma imagem do documento não foi enviada; troque essa camada e tente de novo.",
        );
        return;
      }
      if (image.size > MAX_DOCUMENT_BYTES) {
        dispatch({ type: "failure", conflict: false });
        engine.setHint("O documento ficou grande demais para salvar.");
        return;
      }
      try {
        if (!save.documentId) {
          const created = await designSave.create.mutateAsync({
            image,
            design,
            title: docName.trim() || "Documento sem nome",
          });
          dispatch({ type: "success", documentId: created.id, revision: created.revision });
          onCreated(created.id);
          allowLeave.current = true;
          void navigate(forgeEditorPath(campaign.id, { documentId: created.id }), {
            replace: true,
          });
          allowLeave.current = false;
        } else {
          const replaced = await designSave.replace.mutateAsync({
            documentId: save.documentId,
            image,
            design,
            revision: revisionOverride ?? save.revision ?? 1,
          });
          dispatch({ type: "success", documentId: replaced.id, revision: replaced.revision });
        }
        engine.setHint("Documento salvo na Forja.");
      } catch (error) {
        const conflict =
          error instanceof ApiError && error.code === "conflict" && !!save.documentId;
        dispatch({ type: "failure", conflict });
        engine.setHint(
          conflict ? "Este documento foi salvo em outro lugar." : describeError(error),
        );
      }
    },
    [engine, save, phase.kind, designSave, docName, onCreated, navigate, campaign.id],
  );

  const overwrite = useCallback(async () => {
    if (!save.documentId) return;
    setResolving(true);
    const refreshed = await list.refetch();
    setResolving(false);
    const current = refreshed.data?.documents.find((item) => item.id === save.documentId);
    if (!current) {
      engine?.setHint("Esse documento não está mais na Forja.");
      return;
    }
    await saveNow(current.revision);
  }, [save.documentId, list, saveNow, engine]);

  const reloadSaved = useCallback(async () => {
    setConfirmReload(false);
    if (!engine || !save.documentId) return;
    await loadDocument(engine, save.documentId);
  }, [engine, save.documentId, loadDocument]);

  const renameDocument = () => {
    const title = docName.trim();
    if (!title) {
      setDocName(savedDocument?.title ?? (source.kind === "template" ? source.template.name : ""));
      return;
    }
    if (save.documentId && savedDocument && title !== savedDocument.title) {
      actions.update.mutate({ id: save.documentId, patch: { title } });
    }
  };

  const exportAs = useCallback(
    async (format: "png" | "jpg" | "pdf") => {
      if (!engine) return;
      try {
        const file = await engine.exportAs(format, fileSlug(docName));
        engine.setHint(`Exportado: ${file}`);
      } catch {
        engine.setHint("A exportação falhou. Tente de novo.");
      }
    },
    [engine, docName],
  );

  const onUi = useCallback(
    (command: UiCommand) => {
      if (command === "importImage") importRef.current?.click();
      if (command === "save") void saveNow();
      if (command === "togglePanels") setPanelsPref(!panelsOpen);
    },
    [saveNow, panelsOpen],
  );

  useEditorKeys(engine, phase.kind === "ready", onUi);

  const run = (id: EditorCommand) => engine?.command(id);
  const ink = (key: InkKey, value: string | number) => {
    engine?.setInk(key, value, false);
    commitSoon("Mudar estilo");
  };
  const prop = (key: PropKey, value: number | string | boolean, label?: string) => {
    engine?.setProperty(key, value);
    if (label === "") return;
    engine?.commitProperty(label ?? "Mudar propriedade");
  };

  const hasSelection = !!state.selection;
  const isImage = state.selection?.kind === "image";
  const canUndo = state.history.index > 0;
  const canRedo = state.history.index < state.history.entries.length - 1;
  const menus: MenuDef[] = [
    {
      label: "Arquivo",
      entries: [
        { label: "Salvar", shortcut: "Ctrl S", onSelect: () => void saveNow() },
        {
          label: "Importar imagem como camada…",
          shortcut: "Ctrl O",
          onSelect: () => onUi("importImage"),
        },
        "separator",
        { label: "Exportar PNG", onSelect: () => void exportAs("png") },
        { label: "Exportar JPG", onSelect: () => void exportAs("jpg") },
        { label: "Exportar PDF", onSelect: () => void exportAs("pdf") },
        "separator",
        { label: `Voltar aos ${backLabel.toLowerCase()}`, onSelect: () => void navigate(backTo) },
      ],
    },
    {
      label: "Editar",
      entries: [
        { label: "Desfazer", shortcut: "Ctrl Z", disabled: !canUndo, onSelect: () => run("undo") },
        {
          label: "Refazer",
          shortcut: "Ctrl Shift Z",
          disabled: !canRedo,
          onSelect: () => run("redo"),
        },
        "separator",
        {
          label: "Duplicar",
          shortcut: "Ctrl D",
          disabled: !hasSelection,
          onSelect: () => run("duplicate"),
        },
        {
          label: "Apagar",
          shortcut: "Del",
          disabled: !hasSelection,
          onSelect: () => run("remove"),
        },
        "separator",
        { label: "Selecionar tudo", shortcut: "Ctrl A", onSelect: () => run("selectAll") },
        { label: "Tirar a seleção", shortcut: "Esc", onSelect: () => run("deselect") },
      ],
    },
    {
      label: "Imagem",
      entries: [
        { label: "Recortar documento", shortcut: "C", onSelect: () => run("crop") },
        "separator",
        { label: "Girar seleção 90°", disabled: !hasSelection, onSelect: () => run("rotate90") },
        { label: "Espelhar na horizontal", disabled: !hasSelection, onSelect: () => run("flipH") },
        { label: "Espelhar na vertical", disabled: !hasSelection, onSelect: () => run("flipV") },
        {
          label: "Centralizar no documento",
          disabled: !hasSelection,
          onSelect: () => run("center"),
        },
        "separator",
        {
          label: "Substituir imagem da camada…",
          disabled: !isImage,
          onSelect: () => replaceRef.current?.click(),
        },
      ],
    },
    {
      label: "Camada",
      entries: [
        { label: "Nova camada de texto", onSelect: () => run("newText") },
        { label: "Nova camada de imagem…", onSelect: () => onUi("importImage") },
        "separator",
        {
          label: "Trazer para a frente",
          shortcut: "Ctrl Shift ]",
          disabled: !hasSelection,
          onSelect: () => run("toFront"),
        },
        {
          label: "Subir uma camada",
          shortcut: "Ctrl ]",
          disabled: !hasSelection,
          onSelect: () => run("forward"),
        },
        {
          label: "Descer uma camada",
          shortcut: "Ctrl [",
          disabled: !hasSelection,
          onSelect: () => run("backward"),
        },
        {
          label: "Mandar para o fundo",
          shortcut: "Ctrl Shift [",
          disabled: !hasSelection,
          onSelect: () => run("toBack"),
        },
        "separator",
        { label: "Travar ou destravar", disabled: !hasSelection, onSelect: () => run("lock") },
        { label: "Ocultar camada", disabled: !hasSelection, onSelect: () => run("visibility") },
      ],
    },
    {
      label: "Exibir",
      entries: [
        { label: "Aproximar", shortcut: "+", onSelect: () => run("zoomIn") },
        { label: "Afastar", shortcut: "−", onSelect: () => run("zoomOut") },
        { label: "Ajustar à tela", shortcut: "Ctrl 0", onSelect: () => run("fit") },
        { label: "Tamanho real", shortcut: "Ctrl 1", onSelect: () => run("actual") },
        "separator",
        {
          label: "Mostrar ou esconder painéis",
          shortcut: "Tab",
          onSelect: () => onUi("togglePanels"),
        },
      ],
    },
  ];

  const ready = phase.kind === "ready" && !!engine;

  return (
    <div className={styles.forgeEditor}>
      <div ref={stageRef} className={styles.forgeEditorStage}>
        <div
          ref={boardRef}
          className={styles.forgeEditorBoard}
          style={{
            width: state.doc.w,
            height: state.doc.h,
            visibility: ready ? "visible" : "hidden",
          }}
        />
        <canvas ref={canvasRef} />
      </div>

      <header className={styles.forgeEditorTop}>
        <Link to={backTo} className={styles.forgeEditorBack}>
          <IconArrowLeft aria-hidden="true" />
          <span className={styles.forgeEditorBackLabel}>{backLabel}</span>
        </Link>
        <input
          className={styles.forgeEditorName}
          aria-label="Nome do documento"
          spellCheck={false}
          maxLength={160}
          value={docName}
          onChange={(event) => setDocName(event.currentTarget.value)}
          onBlur={renameDocument}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
        <span className={styles.forgeEditorRule} aria-hidden="true" />
        <MenuBar menus={menus} />
        <span className={styles.forgeEditorSpacer} />
        <div className={styles.forgeEditorHideSmall}>
          <IconButton
            className={styles.forgeEditorIcon}
            label="Desfazer (Ctrl Z)"
            disabled={!canUndo}
            onClick={() => run("undo")}
          >
            <IconArrowBackUp aria-hidden="true" />
          </IconButton>
        </div>
        <div className={styles.forgeEditorHideSmall}>
          <IconButton
            className={styles.forgeEditorIcon}
            label="Refazer (Ctrl Shift Z)"
            disabled={!canRedo}
            onClick={() => run("redo")}
          >
            <IconArrowForwardUp aria-hidden="true" />
          </IconButton>
        </div>
        <div className={`${styles.forgeEditorZoom} ${styles.forgeEditorLate}`}>
          <IconButton
            className={styles.forgeEditorIcon}
            label="Afastar"
            onClick={() => run("zoomOut")}
          >
            <IconZoomOut aria-hidden="true" />
          </IconButton>
          <output
            className={`${styles.forgeEditorZoomLevel} ${styles.forgeEditorHideSmall}`}
            aria-label="Zoom"
          >
            {Math.round(state.zoom * 100)}%
          </output>
          <IconButton
            className={styles.forgeEditorIcon}
            label="Aproximar"
            onClick={() => run("zoomIn")}
          >
            <IconZoomIn aria-hidden="true" />
          </IconButton>
          <IconButton
            className={styles.forgeEditorIcon}
            label="Ajustar à tela (Ctrl 0)"
            onClick={() => run("fit")}
          >
            <IconArrowsMaximize aria-hidden="true" />
          </IconButton>
        </div>
        <IconButton
          className={`${styles.forgeEditorIcon} ${styles.forgeEditorLate}`}
          label={panelsOpen ? "Esconder painéis (Tab)" : "Mostrar painéis (Tab)"}
          aria-pressed={panelsOpen}
          onClick={() => onUi("togglePanels")}
        >
          <IconLayoutSidebarRight aria-hidden="true" />
        </IconButton>
        <ActionMenu
          label="Exportar"
          className={`${styles.forgeEditorIcon} ${styles.forgeEditorMenuIcon} ${styles.forgeEditorLate}`}
          icon={<IconDownload aria-hidden="true" />}
          entries={[
            { label: "PNG, com transparência", onSelect: () => void exportAs("png") },
            { label: "JPG, fundo branco", onSelect: () => void exportAs("jpg") },
            { label: "PDF, uma página", onSelect: () => void exportAs("pdf") },
          ]}
        />
        <span className={styles.forgeEditorRule} aria-hidden="true" />
        <SaveControl
          status={save.status}
          shared={shared}
          canShare={!!save.documentId}
          sharing={actions.update.isPending}
          onSave={() => void saveNow()}
          onShare={(next) =>
            save.documentId &&
            actions.update.mutate({ id: save.documentId, patch: { shared: next } })
          }
        />
      </header>

      {ready && engine && (
        <>
          <ToolOptions
            tool={state.tool}
            ink={state.ink}
            cropSize={state.cropSize}
            hasSelection={hasSelection}
            onInk={ink}
            onCommand={run}
          />
          <ToolPalette
            tool={state.tool}
            ink={state.ink}
            onTool={(id) => engine.setTool(id)}
            onInk={ink}
            onImage={() => onUi("importImage")}
          />
          {panelsOpen && (
            <EditorPanels
              panels={{
                layers: (
                  <LayersPanel
                    layers={state.layers}
                    hasSelection={hasSelection}
                    onSelect={(uid) => engine.selectLayer(uid)}
                    onToggle={(uid, flag) => engine.toggleLayer(uid, flag)}
                    onRename={(uid, name) => engine.renameLayer(uid, name)}
                    onCommand={run}
                    onImage={() => onUi("importImage")}
                  />
                ),
                props: (
                  <PropsPanel
                    selection={state.selection}
                    docName={docName}
                    doc={state.doc}
                    layerCount={state.layers.length}
                    images={state.images}
                    onProp={prop}
                    onLive={(key, value) => engine.setProperty(key, value)}
                    onCommitSoon={commitSoon}
                    onCommand={run}
                    onReplaceImage={() => replaceRef.current?.click()}
                  />
                ),
                adjust: (
                  <AdjustPanel
                    adjust={state.selection?.adj ?? null}
                    onAdjust={(key, value) => engine.setAdjust(key, value)}
                    onCommit={() => engine.commitProperty("Ajustar imagem")}
                    onReset={() => run("resetAdjust")}
                  />
                ),
                history: (
                  <HistoryPanel
                    entries={state.history.entries}
                    index={state.history.index}
                    onJump={(index) => void engine.jump(index)}
                  />
                ),
              }}
            />
          )}
          <StatusBar engine={engine} doc={state.doc} hint={state.hint} images={state.images} />
        </>
      )}

      {save.status === "conflict" && (
        <ConflictBanner
          busy={resolving}
          onOpenSaved={() => setConfirmReload(true)}
          onOverwrite={() => void overwrite()}
        />
      )}

      {phase.kind !== "ready" && (
        <div className={styles.forgeEditorMessage} role="status">
          {phase.kind === "loading" && (
            <>
              <span className={styles.forgeEditorSpinner} aria-hidden="true" />
              <strong>{phase.label}</strong>
            </>
          )}
          {phase.kind === "pick" && (
            <>
              <strong>Começar com uma imagem sua</strong>
              <p>
                A imagem vai para a Forja da campanha e o editor abre com ela como única camada, no
                tamanho dela (até 2400 px no lado maior).
              </p>
              <div className={styles.forgeEditorMessageRow}>
                <Button tone="plain" onClick={() => startRef.current?.click()}>
                  Escolher imagem
                </Button>
                <Link to={forgeTemplatesPath(campaign.id)} className={buttonClass("plain")}>
                  Voltar aos modelos
                </Link>
              </div>
            </>
          )}
          {phase.kind === "error" && (
            <>
              <IconPhotoOff aria-hidden="true" className={styles.forgeEditorMessageIcon} />
              <strong>{phase.title}</strong>
              <p>{phase.detail}</p>
              <div className={styles.forgeEditorMessageRow}>
                {phase.retry && engine && (
                  <Button tone="plain" onClick={() => start(engine)}>
                    Tentar de novo
                  </Button>
                )}
                <Link to={backTo} className={buttonClass("plain")}>
                  Voltar aos {backLabel.toLowerCase()}
                </Link>
              </div>
            </>
          )}
        </div>
      )}

      <input
        ref={importRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void engine?.addImage(file);
        }}
      />
      <input
        ref={replaceRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void engine?.replaceSelectedImage(file);
        }}
      />
      <input
        ref={startRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (!file || !engine) return;
          setDocName(file.name.replace(/\.[^.]+$/, "") || "Documento sem nome");
          void openWith(
            () => engine.open({ image: file }),
            "Enviando a imagem…",
            "A imagem não abriu",
          );
        }}
      />

      <ConfirmDialog
        open={confirmReload}
        onOpenChange={setConfirmReload}
        title="Abrir a versão salva?"
        description="O que está na tela agora vai ser descartado e o editor abre a versão salva em outro lugar."
        confirmLabel="Abrir a versão salva"
        onConfirm={() => void reloadSaved()}
      />
      <ConfirmDialog
        open={blocker.state === "blocked"}
        onOpenChange={(open) => {
          if (!open && blocker.state === "blocked") blocker.reset();
        }}
        title="Sair sem salvar?"
        description="As alterações que ainda não foram salvas na Forja vão se perder."
        confirmLabel="Sair sem salvar"
        onConfirm={() => blocker.state === "blocked" && blocker.proceed()}
      />
    </div>
  );
}
