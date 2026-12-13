import { useMediaQuery } from "@/hooks/browser";
import styles from "@/styles/pages.module.scss";

export function MembersGuide({ isMaster }: { isMaster: boolean }) {
  const wide = useMediaQuery("(min-width: 861px)");
  return (
    <details className={`${styles.membersGuide} max-[861px]:-order-1`} open={wide}>
      <summary className={styles.membersGuideToggle}>Como funciona</summary>
      <div className={styles.membersGuideBody}>
        {isMaster && (
          <section className={styles.membersGuidePart}>
            <h3>Como convidar</h3>
            <ol>
              <li>
                Toque em <b>Convidar jogador</b>.
              </li>
              <li>Escolha se o link serve para qualquer pessoa ou só para um e-mail.</li>
              <li>Copie o link e mande para a pessoa. Cada link serve para uma pessoa.</li>
            </ol>
          </section>
        )}
        <section className={styles.membersGuidePart}>
          <h3>Os papéis</h3>
          <dl>
            <dt>Jogador</dt>
            <dd>Entra na mesa com o próprio agente e vê o grupo e o homebrew.</dd>
            <dt>Mestre</dt>
            <dd>Conduz a mesa, cuida do bestiário e do homebrew e convida ou remove pessoas.</dd>
          </dl>
        </section>
        <section className={styles.membersGuidePart}>
          <h3>Sem agente</h3>
          <p>
            Jogador que entrou, mas ainda não criou o agente desta campanha. Ele cria pela página
            Agentes, com a campanha aberta.
          </p>
        </section>
      </div>
    </details>
  );
}
