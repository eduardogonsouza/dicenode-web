import { IconFolder } from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { TextField } from "@/components/TextField";
import { MAX_FOLDER_NAME } from "@/utils/tabletop/model/limits";
import type { TabletopScene } from "@/types/tabletop";

const FOLDERS = "grid gap-2";
const NEW_FOLDER = "grid gap-2 max-md:[--control-height:44px]";

interface SceneFolderDialogProps {
  scene: TabletopScene;
  folders: string[];
  onMove: (folder: string) => void;
  onClose: () => void;
}

export function SceneFolderDialog({ scene, folders, onMove, onClose }: SceneFolderDialogProps) {
  const [name, setName] = useState("");
  const move = (folder: string) => {
    onMove(folder);
    onClose();
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) {
      move(name);
    }
  };
  const others = folders.filter((folder) => folder !== scene.folder);

  return (
    <Dialog open onOpenChange={onClose} title={`Mover ${scene.name} para pasta`}>
      {others.length > 0 && (
        <div className={FOLDERS}>
          {others.map((folder) => (
            <Button key={folder} onClick={() => move(folder)}>
              <IconFolder aria-hidden="true" />
              {folder}
            </Button>
          ))}
        </div>
      )}
      <form className={NEW_FOLDER} onSubmit={submit}>
        <TextField
          label="Nova pasta"
          name="folder"
          maxLength={MAX_FOLDER_NAME}
          value={name}
          onValueChange={setName}
        />
        <Button type="submit" tone="primary" disabled={!name.trim()}>
          Criar e mover
        </Button>
      </form>
      {scene.folder && <Button onClick={() => move("")}>Tirar da pasta {scene.folder}</Button>}
    </Dialog>
  );
}
