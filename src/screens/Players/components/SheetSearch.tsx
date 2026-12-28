import { PanelNote } from "@/components/PanelText";
import { TextButton } from "@/components/TextButton";

export interface SheetSearch {
  state: "searching" | "failed" | "done";
  retry: () => void;
}

export function SheetSearchNote({ search }: { search: SheetSearch }) {
  if (search.state === "failed") {
    return (
      <PanelNote role="alert">
        Não deu para buscar a sua ficha.{" "}
        <TextButton onClick={search.retry}>Tentar de novo</TextButton>
      </PanelNote>
    );
  }
  return (
    <PanelNote>
      {search.state === "searching"
        ? "Procurando a sua ficha…"
        : "Você ainda não tem ficha nesta campanha."}
    </PanelNote>
  );
}

export function StaleSheetNote() {
  return (
    <p className="m-0 [font:500_var(--text-sm)/1.4_var(--font-sans)] text-muted" role="status">
      Sem conexão com a ficha. Mostrando a última versão.
    </p>
  );
}
