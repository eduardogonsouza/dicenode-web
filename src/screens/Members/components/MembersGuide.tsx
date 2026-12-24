import { IconX } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import type { ReactNode } from "react";

interface MembersGuideProps {
  isMaster: boolean;
  onHide: () => void;
}

export function MembersGuide({ isMaster, onHide }: MembersGuideProps) {
  return (
    <aside
      className="rounded-lg p-4 text-text bg-surface border border-solid border-line max-[861px]:-order-1"
      aria-labelledby="como-funciona-membros"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="como-funciona-membros"
          className="m-0 [font:700_var(--text-xl)/1.2_var(--font-sans)]"
        >
          Como funciona
        </h2>
        <Button
          tone="ghost"
          className="min-h-9 px-2.5 text-[length:var(--text-xs)]"
          onClick={onHide}
        >
          <IconX aria-hidden="true" />
          Esconder
        </Button>
      </div>
      <div className="grid gap-4 mt-3">
        {isMaster && (
          <GuidePart>
            <h3>Como convidar</h3>
            <ol>
              <li>
                Toque em <b>Convidar jogador</b>.
              </li>
              <li>Escolha se o link serve para qualquer pessoa ou só para um e-mail.</li>
              <li>Copie o link e mande para a pessoa. Cada link serve para uma pessoa.</li>
            </ol>
          </GuidePart>
        )}
        <GuidePart>
          <h3>Os papéis</h3>
          <dl>
            <dt>Jogador</dt>
            <dd>Entra na mesa com o próprio agente e vê o grupo e o homebrew.</dd>
            <dt>Mestre</dt>
            <dd>Conduz a mesa, cuida do bestiário e do homebrew e convida ou remove pessoas.</dd>
          </dl>
        </GuidePart>
        <GuidePart>
          <h3>Sem agente</h3>
          <p>
            Jogador que entrou, mas ainda não criou o agente desta campanha. Ele cria pela página
            Agentes, com a campanha aberta.
          </p>
        </GuidePart>
      </div>
    </aside>
  );
}

function GuidePart({ children }: { children: ReactNode }) {
  return (
    <section className="grid gap-1.5 [&_h3]:m-0 [&_h3]:[font:800_var(--text-lg)/1.2_var(--font-sans)] [&_:is(p,li,dd)]:m-0 [&_:is(p,li,dd)]:[font:400_var(--text-md)/1.45_var(--font-sans)] [&_ol]:grid [&_ol]:gap-1.5 [&_ol]:m-0 [&_ol]:pl-5 [&_ol]:list-decimal [&_dl]:grid [&_dl]:gap-1 [&_dl]:m-0 [&_dt]:mt-1 [&_dt]:[font:800_var(--text-md)/1.2_var(--font-sans)] [&_dd]:text-muted">
      {children}
    </section>
  );
}
