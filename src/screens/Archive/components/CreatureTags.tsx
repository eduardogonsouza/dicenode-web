import { IconPlus } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Tags } from "@/components/Tags";
import { TAGS_KEY, creatureTags } from "@/utils/archive/entries";
import { FieldInput } from "@/components/FieldInput";
import { ArchiveSectionTitle, ArchiveInkButton } from "@/components/ArchiveParts";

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
    <section className="grid gap-1.5 mt-4" aria-labelledby="etiquetas">
      <ArchiveSectionTitle id="etiquetas">Etiquetas</ArchiveSectionTitle>
      {tags.length > 0 && (
        <Tags
          label="Etiquetas da criatura"
          items={tags.map((tag) => ({
            label: tag,
            onRemove: () => write(tags.filter((current) => current !== tag)),
          }))}
        />
      )}
      <form
        className="flex flex-wrap gap-2 items-end [&_input]:[flex:1_1_12rem] [&_input]:min-w-0 [&_input]:py-1 [&_input]:px-1.5 [&_[data-archive-add]]:inline-flex [&_[data-archive-add]]:gap-1 [&_[data-archive-add]]:items-center [&_svg]:w-3.5 [&_svg]:h-3.5"
        onSubmit={add}
      >
        <FieldInput
          aria-label="Nova etiqueta"
          placeholder="chefe, capítulo 2…"
          value={text}
          maxLength={TAG_MAX_LENGTH}
          onChange={(event) => setText(event.currentTarget.value)}
        />
        <ArchiveInkButton data-archive-add="" type="submit" disabled={!text.trim()}>
          <IconPlus aria-hidden="true" />
          Pôr etiqueta
        </ArchiveInkButton>
      </form>
    </section>
  );
}
