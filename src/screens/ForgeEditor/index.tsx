import { DownloadDialog } from "./components/DownloadDialog";
import { unpackProject } from "@/utils/forge/project";
import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Link, useBlocker, useNavigate, useParams, useSearchParams } from "react-router";
import {
  IconAdjustments,
  IconAdjustmentsOff,
  IconArrowBackUp,
  IconArrowForwardUp,
  IconArrowLeft,
  IconArrowsMaximize,
  IconDownload,
  IconHelp,
  IconLayoutSidebarRight,
  IconPhotoOff,
  IconStack2,
  IconZoomIn,
  IconZoomOut,
} from "@tabler/icons-react";
import { Button, buttonClass } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { describeError } from "@/api/describeError";
import { fetchForgeDesign, forgePath } from "@/api/forge";
import { ApiError } from "@/api/http";
import { useLeaveWarning, useMediaQuery } from "@/hooks/browser";
import { readStored, writeStored } from "@/utils/storage";
import { useCampaignRoute } from "@/hooks/campaigns/useCampaignRoute";
import { useForge, useForgeActions, useForgeDesignSave } from "@/hooks/forge/queries";
import { MAX_DOCUMENT_BYTES } from "@/utils/forge/design";
import { createEditorEngine, type EditorEngine } from "@/utils/forge/editor/engine";
import { useEditorState } from "@/utils/forge/editor/store";
import { hasUnsavedChanges, initialSaveState, saveReducer } from "@/utils/forge/saveState";
import { forgeEditorPath, forgePagePath, forgeTemplatesPath } from "@/utils/forge/templates";
import { findTemplate } from "@/utils/forge/catalog";
import { ForgePlayerNotice } from "@/screens/Forge/components/ForgePlayerNotice";
import { AdjustPanel } from "./components/AdjustPanel";
import { ConflictBanner } from "./components/ConflictBanner";
import { EditorPanels } from "./components/EditorPanels";
import { ForgeGuide } from "./components/ForgeGuide";
import { HistoryPanel } from "./components/HistoryPanel";
import { LayersPanel } from "./components/LayersPanel";
import { MenuBar, type MenuDef } from "./components/MenuBar";
import { PropsPanel } from "./components/PropsPanel";
import { SaveControl } from "./components/SaveControl";
import { StatusBar } from "./components/StatusBar";
import { ToolOptions } from "./components/ToolOptions";
import { ToolPalette } from "./components/ToolPalette";
import { useCanvasGestures } from "./components/useCanvasGestures";
import { useEditorKeys, type UiCommand } from "./components/useEditorKeys";
import type { Campaign } from "@/types/campaigns";
import type { EditorCommand, ForgeTemplate, InkKey, PropKey } from "@/types/forge";
import { ForgeEditorDark, ForgeEditorIcon } from "@/components/ForgeEditorParts";
import { setForgeFull, useForgeFull } from "@/utils/forge/editor/mode";
import { SimpleTools } from "./components/SimpleTools";

const PROJECT_TOO_BIG =
  "Este projeto passa de 50 MB. Abra o original, reduza as imagens e baixe o projeto de novo.";

function projectFailure(error: unknown) {
  return error instanceof ApiError
    ? `As imagens do projeto não foram enviadas. ${describeError(error)}`
    : "Este arquivo não é um projeto da Forja ou está danificado. Use um .forja baixado pelo editor.";
}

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
const TOOL_LABELS_KEY = "dicenode-forge-tool-labels";

interface Layout {
  full: boolean;
  panels: boolean;
  toolLabels: boolean;
  layers: boolean;
}

function fitInsets(width: number, { full, panels, toolLabels, layers }: Layout) {
  if (!full) {
    return width <= 760
      ? { top: 70, right: 16, bottom: 196, left: 16 }
      : { top: 78, right: layers ? 336 : 40, bottom: 156, left: 40 };
  }
  if (width <= 760) return { top: 120, right: 16, bottom: 84, left: 16 };
  const left = toolLabels && width >= 1101 ? 196 : 96;
  return { top: 136, right: panels ? 336 : 32, bottom: 56, left };
}
const SMALL = "(max-width: 760px)";
const SIMPLE_FOOT = 190;

interface ImageInputProps {
  inputRef: RefObject<HTMLInputElement | null>;
  onFile: (file: File) => void;
}

function ImageInput({ inputRef, onFile }: ImageInputProps) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      hidden
      onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) onFile(file);
      }}
    />
  );
}

function Frame({ children }: { children: ReactNode }) {
  return <div className="max-w-[880px] my-0 mx-auto py-8 px-4">{children}</div>;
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
  const [guideOpen, setGuideOpen] = useState(false);
  const [confirmReload, setConfirmReload] = useState(false);
  const [resolving, setResolving] = useState(false);
  const panelsOpen = panelsPref ?? !small;
  const full = useForgeFull();
  const [layersOpen, setLayersOpen] = useState(false);
  const [toolLabels, setToolLabels] = useState(
    () => readStored(TOOL_LABELS_KEY, z.boolean()) ?? true,
  );
  const layoutRef = useRef<Layout>({
    full,
    panels: panelsOpen,
    toolLabels,
    layers: layersOpen,
  });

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
      getComputedStyle(document.documentElement).getPropertyValue("--brand").trim() || "#d6c194";
    const created = createEditorEngine(canvas, {
      campaignId: campaign.id,
      accent,
      fitInsets: () => fitInsets(stage.clientWidth, layoutRef.current),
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
    layoutRef.current = { full, panels: panelsOpen, toolLabels, layers: layersOpen };
    engine?.setWriteOnClick(!full);
    engine?.fit();
  }, [engine, full, panelsOpen, toolLabels, layersOpen]);

  const toggleToolLabels = () => {
    setToolLabels((current) => {
      const next = !current;
      writeStored(TOOL_LABELS_KEY, next);
      return next;
    });
  };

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

  const [downloading, setDownloading] = useState(false);
  const projectInput = useRef<HTMLInputElement>(null);
  const [pendingProject, setPendingProject] = useState<File | null>(null);
  async function openProject(file: File) {
    setPendingProject(null);
    if (!engine || save.status === "saving" || phase.kind === "loading") return;
    setPhase({ kind: "loading", label: "Abrindo projeto…" });
    try {
      const design = await unpackProject(file);
      const { missing } = await engine.open({ design });
      lastTick.current = engine.editCount();
      dispatch({ type: "import" });
      setDocName(file.name.replace(/\.forja$/i, "").slice(0, 160));
      if (missing)
        engine.setHint("Algumas camadas não carregaram. Confira o projeto antes de salvar.");
    } catch (error) {
      toast(projectFailure(error));
    } finally {
      setPhase({ kind: "ready" });
    }
  }
  const onUi = useCallback(
    (command: UiCommand) => {
      if (command === "importImage") importRef.current?.click();
      if (command === "save") void saveNow();
      if (command === "togglePanels") {
        if (full) setPanelsPref(!panelsOpen);
        else setLayersOpen((open) => !open);
      }
    },
    [saveNow, full, panelsOpen],
  );

  useEditorKeys(engine, phase.kind === "ready" && !downloading, onUi);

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

  const noSelection = !state.selection;
  const canUndo = state.history.index > 0;
  const canRedo = state.history.index < state.history.entries.length - 1;
  const item = (label: string, onSelect: () => void, shortcut?: string, disabled = false) => ({
    label,
    onSelect,
    disabled,
    ...(shortcut ? { shortcut } : {}),
  });
  const cmd = (label: string, id: EditorCommand, shortcut?: string, disabled = false) =>
    item(label, () => run(id), shortcut, disabled);
  const share = (next: boolean) =>
    save.documentId && actions.update.mutate({ id: save.documentId, patch: { shared: next } });
  const shareEntries = save.documentId
    ? [
        item(
          shared ? "Esconder dos jogadores" : "Mostrar aos jogadores",
          () => share(!shared),
          undefined,
          actions.update.isPending,
        ),
      ]
    : [];

  const fileEntries: MenuDef["entries"] = [
    item("Baixar…", () => setDownloading(true)),
    {
      label: save.status === "saving" ? "Abrir projeto… (salvando)" : "Abrir projeto…",
      disabled: save.status === "saving",
      onSelect: () => projectInput.current?.click(),
    },
    "separator",
    item(`Voltar aos ${backLabel.toLowerCase()}`, () => void navigate(backTo)),
  ];
  const guideEntry = item("Como usar o editor", () => setGuideOpen(true));

  const simpleMenus: MenuDef[] = [
    {
      label: "Documento",
      entries: [
        { label: "Salvar", shortcut: "Ctrl S", onSelect: () => void saveNow() },
        ...shareEntries,
        "separator",
        ...fileEntries,
      ],
    },
    {
      label: "Exibir",
      entries: [
        cmd("Refazer", "redo", "Ctrl Shift Z", !canRedo),
        cmd("Ajustar à tela", "fit", "Ctrl 0"),
        {
          label: layersOpen ? "Fechar camadas" : "Camadas",
          shortcut: "Tab",
          onSelect: () => onUi("togglePanels"),
        },
        guideEntry,
        item("Mais ferramentas", () => setForgeFull(true)),
      ],
    },
  ];

  const fullMenus: MenuDef[] = [
    {
      label: "Arquivo",
      entries: [
        { label: "Salvar", shortcut: "Ctrl S", onSelect: () => void saveNow() },
        ...shareEntries,
        {
          label: "Importar imagem como camada…",
          shortcut: "Ctrl O",
          onSelect: () => onUi("importImage"),
        },
        "separator",
        ...fileEntries,
      ],
    },
    {
      label: "Editar",
      entries: [
        cmd("Desfazer", "undo", "Ctrl Z", !canUndo),
        cmd("Refazer", "redo", "Ctrl Shift Z", !canRedo),
        "separator",
        cmd("Duplicar", "duplicate", "Ctrl D", noSelection),
        cmd("Apagar", "remove", "Del", noSelection),
        "separator",
        cmd("Selecionar tudo", "selectAll", "Ctrl A"),
        cmd("Tirar a seleção", "deselect", "Esc"),
      ],
    },
    {
      label: "Imagem",
      entries: [
        cmd("Recortar documento", "crop", "C"),
        "separator",
        cmd("Girar seleção 90°", "rotate90", undefined, noSelection),
        cmd("Espelhar na horizontal", "flipH", undefined, noSelection),
        cmd("Espelhar na vertical", "flipV", undefined, noSelection),
        cmd("Centralizar no documento", "center", undefined, noSelection),
        "separator",
        {
          label: "Substituir imagem da camada…",
          disabled: state.selection?.kind !== "image",
          onSelect: () => replaceRef.current?.click(),
        },
      ],
    },
    {
      label: "Camada",
      entries: [
        cmd("Nova camada de texto", "newText"),
        { label: "Nova camada de imagem…", onSelect: () => onUi("importImage") },
        "separator",
        cmd("Trazer para a frente", "toFront", "Ctrl Shift ]", noSelection),
        cmd("Subir uma camada", "forward", "Ctrl ]", noSelection),
        cmd("Descer uma camada", "backward", "Ctrl [", noSelection),
        cmd("Mandar para o fundo", "toBack", "Ctrl Shift [", noSelection),
        "separator",
        cmd("Travar ou destravar", "lock", undefined, noSelection),
        cmd("Ocultar camada", "visibility", undefined, noSelection),
      ],
    },
    {
      label: "Exibir",
      entries: [
        cmd("Aproximar", "zoomIn", "+"),
        cmd("Afastar", "zoomOut", "−"),
        cmd("Ajustar à tela", "fit", "Ctrl 0"),
        cmd("Tamanho real", "actual", "Ctrl 1"),
        "separator",
        {
          label: "Mostrar ou esconder painéis",
          shortcut: "Tab",
          onSelect: () => onUi("togglePanels"),
        },
        guideEntry,
        item("Voltar à tela simples", () => setForgeFull(false)),
      ],
    },
  ];

  const ready = phase.kind === "ready" && !!engine;
  const layerActions: ComponentProps<typeof LayersPanel> = {
    layers: state.layers,
    hasSelection: !noSelection,
    onSelect: (uid) => engine?.selectLayer(uid),
    onToggle: (uid, flag) => engine?.toggleLayer(uid, flag),
    onRename: (uid, name) => engine?.renameLayer(uid, name),
    onCommand: run,
    onImage: () => onUi("importImage"),
  };

  return (
    <div
      className="[--bar:54px] [--edge:12px] [--rail:70px] [--panel:300px] relative isolate h-dvh overflow-hidden text-text bg-bg lg:data-tool-labels:[--rail:172px] max-md:[--panel:min(300px,calc(100vw-24px))]"
      data-tool-labels={toolLabels ? "" : undefined}
      data-simple={full ? undefined : ""}
    >
      <div
        ref={stageRef}
        className="absolute inset-0 overflow-hidden bg-bg [background-image:radial-gradient(rgba(255,255,255,0.0392156863)_1px,transparent_1px)] [background-size:22px_22px] touch-none [&_.canvas-container]:absolute! [&_.canvas-container]:inset-0"
      >
        <div
          ref={boardRef}
          className="absolute top-0 left-0 [transform-origin:0_0] pointer-events-none [background-color:#fff] [background-image:conic-gradient(#e6e6e6_25%,#fff_0_50%,#e6e6e6_0_75%,#fff_0)] [background-size:20px_20px] [box-shadow:0_0_0_1px_rgba(0,0,0,0.6),var(--shadow-lg)]"
          style={{
            width: state.doc.w,
            height: state.doc.h,
            visibility: ready ? "visible" : "hidden",
          }}
        />
        <canvas ref={canvasRef} />
      </div>

      <header
        data-proof=""
        className="absolute inset-[0_0_auto] z-5 flex items-center gap-2.5 h-[var(--bar)] min-w-0 py-0 px-3 [background:color-mix(in_srgb,var(--bg)_92%,transparent)] [border-bottom:1px_solid_var(--line)] max-md:gap-1 max-md:px-1.5"
      >
        <h1 className="sr-only">Editor da Forja: {docName}</h1>
        <Link
          to={backTo}
          className="flex flex-none items-center gap-1.5 h-8.5 p-[0_10px_0_6px] text-text cursor-pointer [font:600_var(--text-xs)/1_var(--font-sans)] [&_svg]:w-4.5 [&_svg]:h-4.5 hover:text-text focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px] pointer-coarse:min-h-11 pointer-coarse:min-w-11 max-md:justify-center max-md:p-0"
        >
          <IconArrowLeft aria-hidden="true" />
          <span className="whitespace-nowrap max-lg:sr-only">{backLabel}</span>
        </Link>
        <input
          className="[flex:0_1_260px] min-w-[120px] h-8.5 py-0 px-2.5 [font:600_var(--text-lg)/1_var(--font-sans)] text-text border border-solid [border-color:transparent] rounded-sm text-ellipsis hover:not-focus-visible:border-line focus-visible:[outline:none] focus-visible:border-brand focus-visible:bg-bg max-md:flex-[1_1_80px] max-md:min-w-20"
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
        <span
          className="flex-none self-center w-[1px] h-5.5 bg-line max-md:hidden"
          aria-hidden="true"
        />
        <MenuBar menus={full ? fullMenus : simpleMenus} compact={!full} />
        <span className="flex-1 max-md:hidden" />
        <ForgeEditorIcon
          className={`max-[360px]:hidden`}
          label="Desfazer (Ctrl Z)"
          disabled={!canUndo}
          onClick={() => run("undo")}
        >
          <IconArrowBackUp aria-hidden="true" />
        </ForgeEditorIcon>
        <ForgeEditorIcon
          className={`max-md:hidden`}
          label="Refazer (Ctrl Shift Z)"
          disabled={!canRedo}
          onClick={() => run("redo")}
        >
          <IconArrowForwardUp aria-hidden="true" />
        </ForgeEditorIcon>
        <div className="flex flex-none items-center max-md:hidden in-data-simple:hidden">
          <ForgeEditorIcon
            className={`max-md:hidden`}
            label="Afastar"
            onClick={() => run("zoomOut")}
          >
            <IconZoomOut aria-hidden="true" />
          </ForgeEditorIcon>
          <output
            className="min-w-[5ch] font-bold text-[length:var(--text-xs)] leading-none [font-family:var(--font-sans)] tabular-nums text-center max-md:hidden"
            aria-label="Zoom"
          >
            {Math.round(state.zoom * 100)}%
          </output>
          <ForgeEditorIcon
            className={`max-md:hidden`}
            label="Aproximar"
            onClick={() => run("zoomIn")}
          >
            <IconZoomIn aria-hidden="true" />
          </ForgeEditorIcon>
          <ForgeEditorIcon label="Ajustar à tela (Ctrl 0)" onClick={() => run("fit")}>
            <IconArrowsMaximize aria-hidden="true" />
          </ForgeEditorIcon>
        </div>
        {full ? (
          <>
            <ForgeEditorIcon
              className={`max-md:hidden`}
              label={
                panelsOpen
                  ? "Esconder camadas e propriedades (Tab)"
                  : "Camadas e propriedades (Tab)"
              }
              aria-pressed={panelsOpen}
              onClick={() => onUi("togglePanels")}
            >
              <IconLayoutSidebarRight aria-hidden="true" />
            </ForgeEditorIcon>
            <ForgeEditorIcon
              className={`max-md:hidden`}
              label="Voltar à tela simples"
              onClick={() => setForgeFull(false)}
            >
              <IconAdjustmentsOff aria-hidden="true" />
            </ForgeEditorIcon>
          </>
        ) : (
          <>
            <Button
              tone={layersOpen ? "secondary" : "ghost"}
              className="flex-none px-3 max-lg:hidden"
              aria-pressed={layersOpen}
              onClick={() => onUi("togglePanels")}
            >
              <IconStack2 aria-hidden="true" />
              Camadas
            </Button>
            <Button
              tone="ghost"
              className="flex-none px-3 max-lg:hidden"
              title="Menus, paleta de ferramentas e painéis completos"
              onClick={() => setForgeFull(true)}
            >
              <IconAdjustments aria-hidden="true" />
              Mais ferramentas
            </Button>
          </>
        )}
        <ForgeEditorIcon
          label="Baixar documento"
          className={`max-md:hidden`}
          disabled={!engine || phase.kind !== "ready"}
          onClick={() => setDownloading(true)}
        >
          <IconDownload aria-hidden="true" />
        </ForgeEditorIcon>
        <ForgeEditorIcon
          className={`max-md:hidden`}
          label="Como usar o editor"
          onClick={() => setGuideOpen(true)}
        >
          <IconHelp aria-hidden="true" />
        </ForgeEditorIcon>
        <span
          className="flex-none self-center w-[1px] h-5.5 bg-line max-md:hidden"
          aria-hidden="true"
        />
        <SaveControl
          status={save.status}
          shared={shared}
          canShare={!!save.documentId}
          sharing={actions.update.isPending}
          onSave={() => void saveNow()}
          onShare={share}
        />
      </header>

      {ready && engine && (
        <>
          <ToolOptions
            tool={state.tool}
            ink={state.ink}
            cropSize={state.cropSize}
            engine={engine}
            selectionColor={
              state.selection?.kind === "image" || state.selection?.kind === "multiple"
                ? null
                : (state.selection?.fill ?? state.selection?.stroke ?? null)
            }
            onInk={ink}
            onCommand={run}
            bottomLimit={full ? undefined : SIMPLE_FOOT}
          />
        </>
      )}

      {ready && engine && !full && (
        <>
          {layersOpen && (
            <ForgeEditorDark
              className="absolute z-6 top-[calc(var(--bar)+var(--edge))] right-(--edge) w-(--panel) max-h-[min(560px,calc(100%-var(--bar)-200px))] p-3 overflow-y-auto"
              aria-label="Camadas"
            >
              <LayersPanel {...layerActions} />
            </ForgeEditorDark>
          )}
          <SimpleTools engine={engine} state={state} onImage={() => onUi("importImage")} />
        </>
      )}

      {ready && engine && full && (
        <>
          <ToolPalette
            tool={state.tool}
            ink={state.ink}
            labels={toolLabels}
            onToggleLabels={toggleToolLabels}
            onTool={(id) => engine.setTool(id)}
            onInk={ink}
            onImage={() => onUi("importImage")}
          />
          {panelsOpen && (
            <EditorPanels
              panels={{
                layers: <LayersPanel {...layerActions} />,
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
        <div
          className="absolute inset-0 z-6 grid place-content-center [justify-items:center] gap-3.5 p-6 text-center [background:color-mix(in_srgb,var(--bg)_86%,transparent)] [&_strong]:[font:600_var(--text-display-sm)/1.3_var(--font-sans)] [&_strong]:text-text [&_p]:max-w-[48ch] [&_p]:[font:400_var(--text-md)/1.5_var(--font-sans)]"
          role="status"
        >
          {phase.kind === "loading" && (
            <>
              <span
                className="w-6.5 h-6.5 [border:3px_solid_var(--line-strong)] [border-top-color:var(--brand)] rounded-full animate-forge-editor-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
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
              <div className="flex flex-wrap justify-center gap-2">
                <Button tone="secondary" onClick={() => startRef.current?.click()}>
                  Escolher imagem
                </Button>
                <Link to={forgeTemplatesPath(campaign.id)} className={buttonClass("secondary")}>
                  Voltar aos modelos
                </Link>
              </div>
            </>
          )}
          {phase.kind === "error" && (
            <>
              <IconPhotoOff aria-hidden="true" className="w-7.5 h-7.5 text-brand-ink" />
              <strong>{phase.title}</strong>
              <p>{phase.detail}</p>
              <div className="flex flex-wrap justify-center gap-2">
                {phase.retry && engine && (
                  <Button tone="secondary" onClick={() => start(engine)}>
                    Tentar de novo
                  </Button>
                )}
                <Link to={backTo} className={buttonClass("secondary")}>
                  Voltar aos {backLabel.toLowerCase()}
                </Link>
              </div>
            </>
          )}
        </div>
      )}

      {engine && downloading && (
        <DownloadDialog name={docName} engine={engine} close={() => setDownloading(false)} />
      )}
      <input
        type="file"
        hidden
        accept=".forja"
        ref={projectInput}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          if (file.size > MAX_DOCUMENT_BYTES) toast(PROJECT_TOO_BIG);
          else setPendingProject(file);
        }}
      />
      <ImageInput inputRef={importRef} onFile={(file) => void engine?.addImage(file)} />
      <ImageInput
        inputRef={replaceRef}
        onFile={(file) => void engine?.replaceSelectedImage(file)}
      />
      <ImageInput
        inputRef={startRef}
        onFile={(file) => {
          if (!engine) return;
          setDocName(file.name.replace(/\.[^.]+$/, "") || "Documento sem nome");
          void openWith(
            () => engine.open({ image: file }),
            "Enviando a imagem…",
            "A imagem não abriu",
          );
        }}
      />

      <ForgeGuide
        open={guideOpen}
        onOpenChange={setGuideOpen}
        panelsOpen={full && panelsOpen}
        onSelectTool={() => engine?.setTool("select")}
        onImportImage={() => onUi("importImage")}
        onTextTool={() => engine?.setTool("text")}
        onShowPanels={() => {
          setForgeFull(true);
          setPanelsPref(true);
        }}
      />
      <ConfirmDialog
        open={pendingProject !== null}
        onOpenChange={(open) => {
          if (!open) setPendingProject(null);
        }}
        title="Abrir como novo documento?"
        description={
          unsaved
            ? "As imagens do projeto serão enviadas à Forja. As alterações não salvas deste documento serão descartadas."
            : "As imagens do projeto serão enviadas à Forja."
        }
        confirmLabel="Abrir projeto"
        tone={unsaved ? "danger" : "primary"}
        onConfirm={() => pendingProject && void openProject(pendingProject)}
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
