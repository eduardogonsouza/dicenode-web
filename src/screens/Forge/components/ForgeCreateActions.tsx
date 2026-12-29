import { IconPlus, IconUpload } from "@tabler/icons-react";
import { useRef, type ChangeEvent } from "react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { FORGE_ACCEPT } from "@/utils/forge/files";
import { forgeTemplatesPath } from "@/utils/forge/templates";

interface ForgeCreateActionsProps {
  campaignId: string;
  onFiles: (files: File[]) => void;
}

export function ForgeCreateActions({ campaignId, onFiles }: ForgeCreateActionsProps) {
  const picker = useRef<HTMLInputElement>(null);

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    onFiles([...(input.files ?? [])]);
    input.value = "";
  };

  return (
    <div className="flex flex-wrap justify-end gap-2 ml-auto max-md:*:px-3">
      <Button onClick={() => picker.current?.click()}>
        <IconUpload aria-hidden="true" />
        Enviar imagem
      </Button>
      <Link to={forgeTemplatesPath(campaignId)} className={buttonClass("primary")}>
        <IconPlus aria-hidden="true" />
        Criar documento
      </Link>
      <input
        ref={picker}
        type="file"
        multiple
        hidden
        tabIndex={-1}
        aria-label="Enviar arquivos prontos"
        accept={FORGE_ACCEPT}
        onChange={pick}
      />
    </div>
  );
}
