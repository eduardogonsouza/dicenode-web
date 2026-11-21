import { IconFile, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Dialog, DialogActions } from "@/components/Dialog";
import { IconButton } from "@/components/IconButton";
import { UNSUPPORTED_FILE, useForgeUpload } from "@/hooks/forge/useForgeUpload";
import { formatBytes, looksSupported } from "@/utils/forge/files";
import { plural } from "@/utils/format";
import { ForgeDropZone } from "./ForgeDropZone";
import styles from "@/styles/forge.module.scss";
import sheet from "@/styles/components.module.scss";

interface ForgeImportDialogProps {
  path: string;
  open: boolean;
  onClose: () => void;
  onChanged?: () => void;
}

function importLabel(pending: boolean, count: number) {
  if (pending) return "Importando…";
  return count === 0 ? "Importar" : `Importar ${plural(count, "arquivo", "arquivos")}`;
}

export function ForgeImportDialog({ path, open, onClose, onChanged }: ForgeImportDialogProps) {
  const [files, setFiles] = useState<File[]>([]);
  const upload = useForgeUpload(path, onChanged);
  const accepted = files.filter(looksSupported);

  const close = () => {
    setFiles([]);
    onClose();
  };

  const importAll = () => {
    void upload.send(accepted).then((ok) => ok && close());
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()} title="Importar arquivos" wide>
      <div className={styles.forgeImport}>
        <ForgeDropZone
          shape="wide"
          onFiles={(added) => setFiles((current) => [...current, ...added])}
        />
        {files.length > 0 && (
          <ul className={styles.forgeImportList} aria-label="Arquivos escolhidos">
            {files.map((file, index) => (
              <li key={`${file.name}-${file.lastModified}-${index}`}>
                <IconFile aria-hidden="true" />
                <span>
                  <b>{file.name}</b>
                  <small>{formatBytes(file.size)}</small>
                  {!looksSupported(file) && <p className={sheet.sheetError}>{UNSUPPORTED_FILE}</p>}
                </span>
                <IconButton
                  label={`Tirar ${file.name} da lista`}
                  onClick={() => setFiles((current) => current.filter((_, at) => at !== index))}
                >
                  <IconX aria-hidden="true" />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
        {upload.error && (
          <p className={sheet.sheetError} role="alert">
            {upload.error}
          </p>
        )}
      </div>
      <DialogActions>
        <Button tone="outline" onClick={close}>
          Cancelar
        </Button>
        <Button tone="ink" disabled={accepted.length === 0 || upload.pending} onClick={importAll}>
          {importLabel(upload.pending, accepted.length)}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
