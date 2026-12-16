import { IconPlus } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Tags } from "@/components/Tags";
import { TAGS_KEY, creatureTags } from "@/utils/archive/entries";
import { FIELD_BASE } from "@/components/formClasses";
import {
  ARCHIVE_SECTION,
  ARCHIVE_SECTION_TITLE,
  ARCHIVE_INK_BUTTON,
} from "@/components/archiveClasses";

const ARCHIVE_TAG_ADD = [
  "flex flex-wrap gap-2 items-end [&_input]:[flex:1_1_12rem] [&_input]:min-w-0 [&_input]:py-1 [&_input]:px-1.5",
  "[&_[data-archive-add]]:inline-flex [&_[data-archive-add]]:gap-1 [&_[data-archive-add]]:items-center [&_svg]:w-3.5",
  "[&_svg]:h-3.5",
].join(" ");

const TAG_MAX_LENGTH = 40;

interface CreatureTagsProps {
  data: Record<string, unknown>;
  onData: (data: Record<string, unknown>) => void;
}

export function CreatureTags({ data, onData }: CreatureTagsProps) {
  const [text, setText] = useState("");
  const tags = creatureTags(data);
  const write = (next: string[]) => onData({ ...data, [TAGS_KEY]: next });

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const tag = text.trim();
    if (tag && !tags.some((current) => current.toLowerCase() === tag.toLowerCase())) {
      write([...tags, tag]);
    }
    setText("");
  };

  return (
    <section className={ARCHIVE_SECTION} aria-labelledby="etiquetas">
      <h3 id="etiquetas" className={ARCHIVE_SECTION_TITLE}>
        Etiquetas
      </h3>
      {tags.length > 0 && (
        <Tags
          label="Etiquetas da criatura"
          items={tags.map((tag) => ({
            label: tag,
            onRemove: () => write(tags.filter((current) => current !== tag)),
          }))}
        />
      )}
      <form className={ARCHIVE_TAG_ADD} onSubmit={add}>
        <input
          className={FIELD_BASE}
          aria-label="Nova etiqueta"
          placeholder="chefe, capítulo 2…"
          value={text}
          maxLength={TAG_MAX_LENGTH}
          onChange={(event) => setText(event.currentTarget.value)}
        />
        <button
          data-archive-add=""
          type="submit"
          className={ARCHIVE_INK_BUTTON}
          disabled={!text.trim()}
        >
          <IconPlus aria-hidden="true" />
          Pôr etiqueta
        </button>
      </form>
    </section>
  );
}
