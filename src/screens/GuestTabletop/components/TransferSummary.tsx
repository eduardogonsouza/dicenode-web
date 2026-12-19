import type { TabletopDocument } from "@/types/tabletop";
export function TransferSummary({ table }: { table: TabletopDocument }) {
  const total = table.scenes.reduce((sum, scene) => sum + scene.tokens.length, 0);
  return (
    <div className="transfer">
      <p>
        A nova campanha recebe uma cópia da mesa com as imagens. A original fica neste navegador.
      </p>
      <details>
        <summary>
          {table.scenes.length} {table.scenes.length === 1 ? "cena" : "cenas"} · {total}{" "}
          {total === 1 ? "token" : "tokens"}
        </summary>
        {table.scenes.map((scene) => (
          <div className="ux-row" key={scene.id}>
            <b>{scene.name}</b>
            <span>
              {scene.tokens.length} {scene.tokens.length === 1 ? "token" : "tokens"}
            </span>
          </div>
        ))}
      </details>
    </div>
  );
}
