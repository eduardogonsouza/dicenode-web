import { Button } from "@/components/Button";

const FORGE_EDITOR_BANNER = [
  "absolute z-6 top-[calc(var(--bar)_+_var(--edge))] left-1/2 flex flex-wrap items-center justify-center gap-2.5",
  "max-w-[calc(100%_-_var(--edge)_*_2)] py-2 px-3 [transform:translateX(-50%)] text-text bg-surface border border-solid",
  "border-line-strong [box-shadow:var(--shadow-md)] [font:600_var(--text-md)/1.3_var(--font-sans)]",
].join(" ");

interface ConflictBannerProps {
  busy: boolean;
  onOpenSaved: () => void;
  onOverwrite: () => void;
}

export function ConflictBanner({ busy, onOpenSaved, onOverwrite }: ConflictBannerProps) {
  return (
    <div className={FORGE_EDITOR_BANNER} role="alert">
      Este documento foi salvo em outro lugar.
      <Button tone="secondary" disabled={busy} onClick={onOpenSaved}>
        Abrir a versão salva
      </Button>
      <Button tone="primary" disabled={busy} onClick={onOverwrite}>
        Salvar a minha por cima
      </Button>
    </div>
  );
}
