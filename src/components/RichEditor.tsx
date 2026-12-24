import {
  BlockNoteSchema,
  defaultBlockSpecs,
  defaultInlineContentSpecs,
  filterSuggestionItems,
  type PartialBlock,
} from "@blocknote/core";
import { pt } from "@blocknote/core/locales";
import { BlockNoteView } from "@blocknote/mantine";
import {
  BlockNoteViewEditor,
  createReactInlineContentSpec,
  FormattingToolbar,
  getDefaultReactSlashMenuItems,
  getFormattingToolbarItems,
  SuggestionMenuController,
  useCreateBlockNote,
} from "@blocknote/react";
import "@/styles/richEditor.css";
import { signAssets } from "@/api/archive";
import { useAssetScope } from "@/hooks/archive/assetScope";
import { uploadImage } from "@/hooks/archive/queries";
import { TOKEN_IMAGE_SIZE } from "@/utils/tabletop/editor/imageFiles";
import { ASSET_PREFIX, readDoc, serializeDoc, uniqueTitles, type DocBlock } from "@/utils/richDoc";
import { useSession } from "@/utils/session/store";
import { useMentionTargets } from "./mentions";

const MENTION = "py-0 px-1 font-bold text-brand-ink bg-brand-soft";
const EDITOR_THEME =
  "[&_.bn-container]:[--bn-font-family:var(--font-sans)] [&_.bn-container]:[--bn-border-radius:var(--radius-sm)] [&_.bn-container]:[--bn-colors-editor-text:var(--text)] [&_.bn-container]:[--bn-colors-editor-background:transparent] [&_.bn-container]:[--bn-colors-menu-text:var(--text)] [&_.bn-container]:[--bn-colors-menu-background:var(--surface)] [&_.bn-container]:[--bn-colors-tooltip-text:var(--text)] [&_.bn-container]:[--bn-colors-tooltip-background:var(--raised)] [&_.bn-container]:[--bn-colors-hovered-text:var(--text)] [&_.bn-container]:[--bn-colors-hovered-background:var(--hover)] [&_.bn-container]:[--bn-colors-selected-text:var(--text)] [&_.bn-container]:[--bn-colors-selected-background:var(--brand-soft)] [&_.bn-container]:[--bn-colors-disabled-text:var(--disabled-text)] [&_.bn-container]:[--bn-colors-disabled-background:var(--disabled-bg)] [&_.bn-container]:[--bn-colors-border:var(--line)] [&_.bn-container]:[--bn-colors-side-menu:var(--muted)] [&_.bn-container]:[--bn-colors-shadow:#000000]";
const TOOLBAR =
  "[&_.bn-formatting-toolbar]:flex-wrap [&_.bn-formatting-toolbar]:gap-0 [&_.bn-formatting-toolbar]:w-full [&_.bn-formatting-toolbar]:max-w-none [&_.bn-formatting-toolbar]:py-0.5 [&_.bn-formatting-toolbar]:px-1 [&_.bn-formatting-toolbar]:bg-transparent [&_.bn-formatting-toolbar]:[border-width:0_0_1px] [&_.bn-formatting-toolbar]:border-solid [&_.bn-formatting-toolbar]:border-line [&_.bn-formatting-toolbar]:rounded-t-md [&_.bn-formatting-toolbar]:rounded-b-none [&_.bn-formatting-toolbar]:shadow-none [&_.bn-formatting-toolbar]:items-center [&_.bn-formatting-toolbar_:is(.mantine-Button-root,.mantine-ActionIcon-root):not([data-selected],:hover)]:bg-transparent pointer-coarse:[&_.bn-formatting-toolbar_:is(.mantine-Button-root,.mantine-ActionIcon-root)]:min-w-11 pointer-coarse:[&_.bn-formatting-toolbar_:is(.mantine-Button-root,.mantine-ActionIcon-root)]:min-h-11";
const EDITOR = `min-h-24 text-text bg-bg border border-solid border-line rounded-md [transition:border-color_var(--duration-state)_var(--ease-out)] hover:not-focus-within:bg-[#000] hover:not-focus-within:border-muted focus-within:border-transparent focus-within:[outline:2px_solid_var(--brand)] focus-within:outline-offset-1 ${EDITOR_THEME} ${TOOLBAR} flex flex-col [&>.bn-container]:flex-1 [&>.bn-container]:flex [&>.bn-container]:flex-col [&_.bn-editor]:flex-1 [&_.bn-editor]:py-2 [&_.bn-editor]:px-3 [&_.bn-editor]:text-[length:var(--text-lg)] [&_.bn-editor]:leading-[1.5]`;

const Mention = createReactInlineContentSpec(
  {
    type: "mention",
    propSchema: {
      kind: { default: "" },
      id: { default: "" },
      name: { default: "" },
      to: { default: "" },
    },
    content: "none",
  },
  {
    render: ({ inlineContent }) => <span className={MENTION}>@{inlineContent.props.name}</span>,
  },
);

const UPLOAD_ONLY = new Set(["video", "audio", "file"]);

const blockSpecs = Object.fromEntries(
  Object.entries(defaultBlockSpecs).filter(([type]) => !UPLOAD_ONLY.has(type)),
) as Omit<typeof defaultBlockSpecs, "video" | "audio" | "file">;

const schema = BlockNoteSchema.create({
  blockSpecs,
  inlineContentSpecs: { ...defaultInlineContentSpecs, mention: Mention },
});

type Editor = typeof schema.BlockNoteEditor;

const UNSAVED_FORMATTING = new Set([
  "textAlignLeftButton",
  "textAlignCenterButton",
  "textAlignRightButton",
  "colorStyleButton",
  "nestBlockButton",
  "unnestBlockButton",
]);

const toolbarItems = getFormattingToolbarItems().filter(
  (item) => !UNSAVED_FORMATTING.has(String(item.key)),
);

const textBlocks = (value: string): PartialBlock[] =>
  value.split(/\r?\n/).map((line) => ({ type: "paragraph", content: line }));

function initialContent(value: string) {
  if (!value) {
    return undefined;
  }
  return (readDoc(value) as PartialBlock[] | null) ?? textBlocks(value);
}

async function uploadFile(file: File) {
  const image = await uploadImage(file, TOKEN_IMAGE_SIZE);
  return `${ASSET_PREFIX}${image.assetId}`;
}

function useAssetResolver() {
  const scope = useAssetScope();
  return async (url: string) => {
    if (!url.startsWith(ASSET_PREFIX)) {
      return url;
    }
    const { assets } = await signAssets([url.slice(ASSET_PREFIX.length)], scope);
    return assets[0]?.url ?? "";
  };
}

function slashItems(editor: Editor, allowImages: boolean) {
  return getDefaultReactSlashMenuItems(editor).filter(
    (item) => allowImages || item.title !== pt.slash_menu.image.title,
  );
}

export type RichEditorProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export default function RichEditor({ label, value, onChange, placeholder }: RichEditorProps) {
  const signedIn = useSession() !== null;
  const targets = useMentionTargets();
  const resolveFileUrl = useAssetResolver();
  const editor = useCreateBlockNote({
    schema,
    dictionary: {
      ...pt,
      placeholders: { ...pt.placeholders, emptyDocument: placeholder ?? pt.placeholders.default },
    },
    initialContent: initialContent(value),
    uploadFile: signedIn ? uploadFile : undefined,
    resolveFileUrl,
  });

  const titles = uniqueTitles(targets.map((target) => target.name));
  const mentionItems = (query: string) =>
    filterSuggestionItems(
      targets.map((target, index) => ({
        title: titles[index] ?? target.name,
        subtext: target.kind === "agent" ? "Agente" : "Criatura",
        onItemClick: () => editor.insertInlineContent([{ type: "mention", props: target }, " "]),
      })),
      query,
    );

  return (
    <div className={EDITOR} role="group" aria-label={label}>
      <BlockNoteView
        editor={editor}
        theme="dark"
        slashMenu={false}
        sideMenu={false}
        formattingToolbar={false}
        renderEditor={false}
        onChange={() => onChange(serializeDoc(editor.document as DocBlock[]))}
      >
        <FormattingToolbar>{toolbarItems}</FormattingToolbar>
        <BlockNoteViewEditor />
        <SuggestionMenuController
          triggerCharacter="/"
          getItems={async (query) => filterSuggestionItems(slashItems(editor, signedIn), query)}
        />
        <SuggestionMenuController
          triggerCharacter="@"
          getItems={async (query) => mentionItems(query)}
        />
      </BlockNoteView>
    </div>
  );
}
