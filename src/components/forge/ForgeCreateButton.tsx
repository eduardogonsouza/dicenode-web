import { IconPlus, IconUpload } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { SplitButton } from "@/components/SplitButton";
import { ForgeImportDialog } from "./ForgeImportDialog";

interface ForgeCreateButtonProps {
  path: string;
  onChanged?: () => void;
}

export function ForgeCreateButton({ path, onChanged }: ForgeCreateButtonProps) {
  const [importing, setImporting] = useState(false);
  return (
    <>
      <SplitButton
        menuLabel="Outras formas de criar"
        options={[
          {
            label: "Importar arquivos",
            description: "PDF, imagem, texto ou markdown do seu computador.",
            icon: IconUpload,
            onSelect: () => setImporting(true),
          },
        ]}
      >
        <Button tone="ink">
          <IconPlus aria-hidden="true" />
          Criar novo
        </Button>
      </SplitButton>
      <ForgeImportDialog
        path={path}
        open={importing}
        onClose={() => setImporting(false)}
        onChanged={onChanged}
      />
    </>
  );
}
