import { IconTrash } from "@tabler/icons-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { Dialog, DialogActions } from "@/components/Dialog";
import { FIELD_BASE } from "@/components/formClasses";
import { plural } from "@/utils/format";
import { cleanImageName, MAX_IMAGE_NAME } from "@/utils/tabletop/editor/imageNames";

const LIST = "grid gap-2 m-0 p-0 list-none";
const ROW = "grid grid-cols-[56px_minmax(0,1fr)_44px] items-center gap-2";
const THUMBNAIL = "size-14 object-contain bg-bg border border-line rounded-sm";
const NAME = `${FIELD_BASE} w-full min-w-0 min-h-11 px-3`;
const REMOVE =
  "grid place-items-center size-11 p-0 text-muted bg-raised border border-line-strong rounded-md cursor-pointer hover:bg-hover hover:text-text focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-[18px]";

export interface NamedImage {
  file: File;
  name: string;
}

interface ImportReviewProps {
  files: File[];
  onImport: (images: NamedImage[]) => void;
  onClose: () => void;
}

function Thumbnail({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (image.current) {
      image.current.src = url;
    }
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <img ref={image} className={THUMBNAIL} alt="" />;
}

export function ImportReview({ files, onImport, onClose }: ImportReviewProps) {
  const [images, setImages] = useState(() =>
    files.map((file, key) => ({ key, file, name: cleanImageName(file.name) })),
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onImport(images.map(({ file, name }) => ({ file, name: name.trim() || "Imagem" })));
  };

  return (
    <Dialog open onOpenChange={onClose} title="Conferir as imagens">
      <form onSubmit={submit}>
        <ul className={LIST}>
          {images.map((image) => (
            <li key={image.key} className={ROW}>
              <Thumbnail file={image.file} />
              <input
                className={NAME}
                aria-label={`Nome de ${image.file.name}`}
                maxLength={MAX_IMAGE_NAME}
                value={image.name}
                onChange={(event) => {
                  const name = event.currentTarget.value;
                  setImages((current) =>
                    current.map((entry) => (entry.key === image.key ? { ...entry, name } : entry)),
                  );
                }}
              />
              <button
                type="button"
                className={REMOVE}
                aria-label={`Não importar ${image.name}`}
                onClick={() =>
                  setImages((current) => current.filter((entry) => entry.key !== image.key))
                }
              >
                <IconTrash aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <DialogActions>
          <Button onClick={onClose}>Cancelar</Button>
          <Button type="submit" tone="primary" disabled={images.length === 0}>
            Importar {plural(images.length, "imagem", "imagens")}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
