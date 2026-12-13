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
import "@blocknote/mantine/style.css";
import { signAssets } from "@/api/archive";
import { useAssetScope } from "@/hooks/archive/assetScope";
import { uploadImage } from "@/hooks/archive/queries";
import { TOKEN_IMAGE_SIZE } from "@/utils/tabletop/editor/imageFiles";
import { ASSET_PREFIX, readDoc, serializeDoc, uniqueTitles, type DocBlock } from "@/utils/richDoc";
import { useSession } from "@/utils/session/store";
import { useMentionTargets } from "./mentions";
import styles from "@/styles/richEditor.module.scss";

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
    render: ({ inlineContent }) => (
      <span className={styles.mention}>@{inlineContent.props.name}</span>
    ),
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
    <div
      className={`${styles.richEditor} pointer-coarse:[&_.bn-formatting-toolbar_button]:min-w-11 pointer-coarse:[&_.bn-formatting-toolbar_button]:min-h-11`}
      role="group"
      aria-label={label}
    >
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
