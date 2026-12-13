import { IconPhotoUp, IconPlus, IconTemplate, IconUpload } from "@tabler/icons-react";
import { useRef, type ChangeEvent } from "react";
import { Link, useNavigate } from "react-router";
import { buttonClass } from "@/components/Button";
import { SplitButton } from "@/screens/Characters/components/SplitButton";
import { FORGE_ACCEPT } from "@/utils/forge/files";
import { forgeEditorPath, forgeTemplatesPath } from "@/utils/forge/templates";

interface ForgeCreateMenuProps {
  campaignId: string;
  onFiles: (files: File[]) => void;
}

export function ForgeCreateMenu({ campaignId, onFiles }: ForgeCreateMenuProps) {
  const navigate = useNavigate();
  const picker = useRef<HTMLInputElement>(null);
  const templates = forgeTemplatesPath(campaignId);

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    onFiles([...(input.files ?? [])]);
    input.value = "";
  };

  return (
    <SplitButton
      menuLabel="Outras formas de criar um documento"
      options={[
        {
          label: "A partir de um modelo",
          description: "Carta, jornal, celular, ficha… Tudo pode ser trocado no editor.",
          icon: IconTemplate,
          onSelect: () => void navigate(templates),
        },
        {
          label: "Com uma imagem minha",
          description: "Abre o editor com a sua imagem de fundo para escrever por cima.",
          icon: IconPhotoUp,
          onSelect: () => void navigate(forgeEditorPath(campaignId, { image: true })),
        },
        {
          label: "Enviar arquivos prontos",
          description: "PDF, imagem, texto ou markdown. Entram escondidos dos jogadores.",
          icon: IconUpload,
          onSelect: () => picker.current?.click(),
        },
      ]}
    >
      <Link to={templates} className={buttonClass("primary")}>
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
    </SplitButton>
  );
}
