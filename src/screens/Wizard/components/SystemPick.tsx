import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { PageTitle } from "@/components/PageHeader";
import { PanelError } from "@/components/PanelText";
import { SystemCover } from "@/components/SystemCover";
import { SYSTEMS } from "@/utils/systems/systems";

interface SystemPickProps {
  pending: boolean;
  error: string | null;
  onPick: (system: string) => void;
}

export function SystemPick({ pending, error, onPick }: SystemPickProps) {
  return (
    <section className="grid grid-cols-1 gap-[18px] w-full" aria-labelledby="escolha-do-sistema">
      <PageTitle title="Novo agente" />
      <div className="grid gap-1 min-w-0">
        <h1
          id="escolha-do-sistema"
          className="m-0 [font:700_var(--text-2xl)/1.15_var(--font-sans)] max-md:text-[length:var(--text-nav-title-sm)] tracking-[-0.01em] text-balance"
        >
          Qual é o sistema?
        </h1>
        <p className="m-0 [font:500_var(--text-lg)/1.45_var(--font-sans)] text-muted">
          A ficha não troca de sistema depois de criada.
        </p>
      </div>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 m-0 p-0 list-none">
        {SYSTEMS.map((system) => (
          <li key={system.slug} className="grid">
            <button
              type="button"
              className="group/cover relative block w-full aspect-[8/5] md:aspect-[2/1] p-0 overflow-hidden bg-surface border border-line-strong rounded-lg cursor-pointer transition-colors duration-(--duration-state) ease-(--ease-out) enabled:hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={pending}
              onClick={() => onPick(system.slug)}
            >
              <SystemCover system={system} summary />
            </button>
          </li>
        ))}
      </ul>
      {error && <PanelError role="alert">{error}</PanelError>}
      <div className="-ml-4">
        <Link to="/fichas" className={buttonClass("ghost")}>
          Cancelar
        </Link>
      </div>
    </section>
  );
}
