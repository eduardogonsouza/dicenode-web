import { useEffect, useState } from "react";
import { Dialog } from "@/components/Dialog";
import { Button } from "@/components/Button";
import type { EditorEngine } from "@/utils/forge/editor/engine";
import { fileSlug } from "@/utils/forge/files";

export function DownloadDialog({
  engine,
  name,
  close,
}: {
  engine: EditorEngine;
  name: string;
  close: () => void;
}) {
  const [format, setFormat] = useState("pdf");
  const [url, setUrl] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    let preview = "";
    void engine
      .renderImage()
      .then((blob) => {
        if (active) {
          preview = URL.createObjectURL(blob);
          setUrl(preview);
        }
      })
      .catch(() => {
        if (active) setFeedback("A prévia não carregou. Feche e tente novamente.");
      });
    return () => {
      active = false;
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [engine]);
  async function download() {
    setBusy(true);
    setFeedback("");
    try {
      const slug = fileSlug(name);
      if (format === "pdf" || format === "jpg" || format === "png")
        await engine.exportAs(format, slug);
      else {
        const link = document.createElement("a");
        link.download = slug + ".forja";
        link.href = URL.createObjectURL(await engine.projectFile());
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      }
      setFeedback("Download iniciado.");
    } catch (error) {
      setFeedback(
        error instanceof Error && error.message === "Projeto maior que 50 MB"
          ? "O projeto ultrapassa o limite de 50 MB. Reduza as imagens e tente novamente."
          : "Não foi possível baixar. Confira as imagens e tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
      title="Baixar documento"
    >
      {url ? (
        <img
          src={url}
          className="mx-auto max-h-[46dvh] max-w-full object-contain"
          style={{
            background:
              format === "png" || format === "forja"
                ? "repeating-conic-gradient(var(--muted) 0 25%,var(--text) 0 50%) 0/18px 18px"
                : "var(--print-paper)",
          }}
          alt={"Prévia de " + name}
        />
      ) : (
        !feedback && <p>Preparando prévia…</p>
      )}
      <label className="grid gap-2">
        Formato
        <select
          className="min-h-11 rounded-md border border-line bg-raised px-2"
          value={format}
          disabled={busy}
          onChange={(e) => {
            setFormat(e.target.value);
            setFeedback("");
          }}
        >
          <option value="pdf">PDF · uma página</option>
          <option value="png">PNG · transparente</option>
          <option value="jpg">JPG · fundo branco</option>
          <option value="forja">Projeto editável (.forja)</option>
        </select>
      </label>
      {format === "forja" && (
        <p>Para continuar editando, use Arquivo → Abrir projeto na Forja. Limite de 50 MB.</p>
      )}
      {feedback && <p role="status">{feedback}</p>}
      <Button tone="primary" disabled={busy || !url} onClick={() => void download()}>
        {busy
          ? "Preparando…"
          : format === "forja"
            ? "Baixar projeto"
            : "Baixar " + format.toUpperCase()}
      </Button>
    </Dialog>
  );
}
