import { TextButton } from "./TextButton";

interface ClearSearchProps {
  query: string;
  filtered: boolean;
  onClearQuery: () => void;
  onClearFilter: () => void;
}

export function ClearSearch({ query, filtered, onClearQuery, onClearFilter }: ClearSearchProps) {
  if (!query.trim() && !filtered) return null;
  return (
    <div className="flex flex-wrap gap-4 px-2">
      {query.trim() && <TextButton onClick={onClearQuery}>Limpar busca</TextButton>}
      {filtered && <TextButton onClick={onClearFilter}>Tirar filtros</TextButton>}
    </div>
  );
}
