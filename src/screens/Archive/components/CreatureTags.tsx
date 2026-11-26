import { IconPlus } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Tags } from "@/components/Tags";
import { TAGS_KEY, creatureTags } from "@/utils/archive/entries";
import field from "@/styles/components.module.scss";
import styles from "@/styles/archive.module.scss";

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
    <section className={styles.archiveSection} aria-labelledby="etiquetas">
      <h3 id="etiquetas" className={styles.archiveSectionTitle}>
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
      <form className={styles.archiveTagAdd} onSubmit={add}>
        <input
          className={field.fieldPaperField}
          aria-label="Nova etiqueta"
          placeholder="chefe, capítulo 2…"
          value={text}
          maxLength={TAG_MAX_LENGTH}
          onChange={(event) => setText(event.currentTarget.value)}
        />
        <button type="submit" className={styles.archiveInkButton} disabled={!text.trim()}>
          <IconPlus aria-hidden="true" />
          Pôr etiqueta
        </button>
      </form>
    </section>
  );
}
