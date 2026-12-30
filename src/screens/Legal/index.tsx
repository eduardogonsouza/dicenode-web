import type { ReactNode } from "react";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { Logo } from "@/components/Logo";
import { AuthSheet } from "@/components/AuthSheet";
import {
  BUY_ORDEM_URL,
  CONTACT_EMAIL,
  FAN_NOTICE,
  LEGAL_UPDATED_AT,
  ORDEM_LICENSE_URL,
  ORDEM_RIGHTS,
} from "@/utils/legal/links";
import { SiteFooter } from "@/components/SiteFooter";
import { FORGE_IMAGE_KEYS, FORGE_IMAGES } from "@/utils/forge/credits";
import { useSheetScale } from "@/utils/characters/sheetScale";

const LICENSES = {
  mit: { name: "Licença MIT", url: "https://opensource.org/license/mit" },
  ofl: { name: "SIL Open Font License 1.1", url: "https://openfontlicense.org" },
  ccBy: { name: "Licença CC BY 3.0", url: "https://creativecommons.org/licenses/by/3.0/" },
  ordem: { name: "Licença da Comunidade de Ordem Paranormal", url: ORDEM_LICENSE_URL },
};

const CREDITS = [
  {
    group: "Sistemas de jogo",
    items: [
      {
        name: "Ordem Paranormal RPG",
        url: "https://ordemparanormal.com.br/",
        note: "Rafael Lange e Jambô Editora, termos de regra e diagrama de atributos usados nas fichas",
        license: LICENSES.ordem,
      },
    ],
  },
  {
    group: "Ícones",
    items: [
      {
        name: "Tabler Icons",
        url: "https://tabler.io/icons",
        note: "Paweł Kuna",
        license: LICENSES.mit,
      },
      {
        name: "Game-icons.net",
        url: "https://game-icons.net",
        note: "Lorc, Delapouite e colaboradores, usados sem alteração nas marcas do mapa",
        license: LICENSES.ccBy,
      },
    ],
  },
  {
    group: "Fontes",
    items: [
      {
        name: "Courier Prime",
        url: "https://fonts.google.com/specimen/Courier+Prime",
        note: "Alan Dague-Greene",
        license: LICENSES.ofl,
      },
      {
        name: "Saira Stencil One",
        url: "https://fonts.google.com/specimen/Saira+Stencil+One",
        note: "Omnibus-Type",
        license: LICENSES.ofl,
      },
      {
        name: "Libre Franklin",
        url: "https://fonts.google.com/specimen/Libre+Franklin",
        note: "Impallari Type",
        license: LICENSES.ofl,
      },
      {
        name: "Roboto",
        url: "https://fonts.google.com/specimen/Roboto",
        note: "The Roboto Project Authors, no botão de entrar com o Google",
        license: LICENSES.ofl,
      },
    ],
  },
];

function LegalDocument({
  title,
  dated = true,
  children,
}: {
  title: string;
  dated?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <header className="flex items-center justify-between gap-4 h-18 py-0 px-8 [border-bottom:1px_solid_var(--line)] [&_a]:no-underline max-sm:px-4">
        <Link
          to="/"
          className="inline-flex no-underline hover:[filter:brightness(0.8)]"
          aria-label="DiceNode, página inicial"
        >
          <Logo className="[--logo-size:var(--text-touch)]" />
        </Link>
        <Link to="/#entrar" className={buttonClass("secondary")}>
          Entrar
        </Link>
      </header>
      <AuthSheet title={title} wide brand={false}>
        <div
          className="grid gap-3.5 [font:400_var(--text-lg)/1.65_var(--font-sans)] [&_h2]:m-[18px_0_0] [&_h2]:pb-1.5 [&_h2]:[font:700_var(--text-xl)/1.3_var(--font-sans)] [&_h2]:[letter-spacing:-0.01em] [&_h2]:[border-bottom:1px_solid_var(--line)] [&_h3]:[font:700_var(--text-lg)/1.4_var(--font-sans)] [&_section]:grid [&_section]:gap-3.5 [&_p]:max-w-[54ch] [&_p]:m-0 [&_ul]:max-w-[54ch] [&_ul]:m-0 [&_ul]:grid [&_ul]:gap-2 [&_ul]:pl-5 [&_ul]:[list-style:square] [&_a]:text-inherit [&_a]:underline [&_a]:[text-underline-offset:3px] [@media(hover:hover)]:[&_a:hover]:text-text [@media(hover:hover)]:[&_a:hover]:[text-decoration-color:var(--brand-ink)] [@media(hover:hover)]:[&_a:hover]:[text-decoration-thickness:2px]"
          style={{ zoom: useSheetScale() }}
        >
          {dated && (
            <p className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
              Atualizado em {LEGAL_UPDATED_AT}
            </p>
          )}
          {children}
        </div>
      </AuthSheet>
      <SiteFooter />
    </>
  );
}

function ContactLine({ lead }: { lead: string }) {
  if (!CONTACT_EMAIL) {
    return null;
  }
  return (
    <p>
      {lead} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
    </p>
  );
}

export function TermsPage() {
  return (
    <LegalDocument title="Termos de uso">
      <h2>O DiceNode</h2>
      <p>
        O DiceNode é uma mesa virtual de RPG: o mestre monta mapas, névoa e tokens e decide o que
        vai para a tela dos jogadores. A mesa rápida funciona sem conta e fica guardada só no seu
        navegador. Com conta, campanhas, mesas, fichas e arquivos ficam guardados no servidor.
      </p>

      <h2>Sua conta</h2>
      <p>
        Para criar uma conta, você precisa ter pelo menos 13 anos e, se tiver menos de 18, a
        autorização dos seus pais ou responsáveis. Você confirma o seu e-mail ou entra com Google ou
        Discord. Você responde pelo que acontece na sua conta, então guarde bem a sua senha. Você
        pode excluir a conta quando quiser, em Configurações, e tudo o que está nela é apagado.
      </p>

      <h2>O seu conteúdo</h2>
      <p>
        Mapas, imagens, áudios, fichas e textos que você envia continuam seus. Você autoriza o
        DiceNode apenas a guardá-los e a mostrá-los a quem você deu acesso, como os membros da sua
        campanha e a tela dos jogadores. Envie só o que você tem direito de usar.
      </p>

      <h2>Uso aceitável</h2>
      <ul>
        <li>
          Não use o DiceNode para conteúdo ilegal, discurso de ódio, assédio ou para violar direitos
          de outras pessoas.
        </li>
        <li>Não tente acessar contas, campanhas ou arquivos de outras pessoas.</li>
        <li>Não tente burlar os limites de envio e de espaço nem sobrecarregar o serviço.</li>
      </ul>
      <p>Contas que descumprirem estes termos podem ser suspensas ou excluídas.</p>

      <h2>Limites e disponibilidade</h2>
      <p>
        Há limite de tamanho por arquivo e de espaço por conta. O DiceNode é um projeto
        independente: fazemos o possível para mantê-lo no ar e guardar bem os seus dados, mas podem
        acontecer pausas para manutenção e falhas. Guarde uma cópia das mesas importantes com
        “Baixar uma cópia da mesa”, no menu Mesa.
      </p>

      <h2>Ordem Paranormal</h2>
      <p>
        {ORDEM_RIGHTS} {FAN_NOTICE} Os nomes e as regras do jogo citados no catálogo pertencem aos
        seus donos. Para jogar, tenha o{" "}
        <a href={BUY_ORDEM_URL} target="_blank" rel="noreferrer">
          livro oficial
        </a>
        .
      </p>

      <h2>Fichas importadas de outros serviços</h2>
      <p>
        Você pode trazer uma ficha de outro serviço, como o C.R.I.S., colando o link dela. A
        importação é não oficial e não tem vínculo com o serviço de origem: o DiceNode lê só os
        dados públicos e as imagens daquela ficha, a seu pedido. Importe apenas fichas suas ou que
        você tenha permissão para usar. O resultado pode vir incompleto, então confira a ficha
        depois. Junto da ficha criada fica guardada uma cópia dos dados lidos, para corrigir erros
        da importação; ela é apagada quando a ficha é excluída de vez.
      </p>

      <h2>Mudanças</h2>
      <p>
        Quando estes termos mudarem, a data no topo muda junto. Continuar usando o DiceNode depois
        disso significa aceitar a nova versão. Estes termos seguem as leis do Brasil.
      </p>
      <ContactLine lead="Dúvidas sobre estes termos? Escreva para" />
    </LegalDocument>
  );
}

export function PrivacyPage() {
  return (
    <LegalDocument title="Política de privacidade">
      <p>
        Esta política explica quais dados o DiceNode guarda, para quê e como você controla isso,
        conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018). O DiceNode é mantido por{" "}
        <Link to="/sobre">Eduardo Souza</Link>, o controlador dos seus dados: a pessoa que decide
        como eles são tratados.
      </p>

      <h2>O que guardamos</h2>
      <ul>
        <li>
          <strong>Conta:</strong> o seu e-mail, o nome que você escolheu e a senha, guardada só como
          hash, nunca em texto.
        </li>
        <li>
          <strong>Entrada com Google ou Discord:</strong> recebemos o e-mail, o nome e o
          identificador da conta. Não recebemos a sua senha nem outros dados.
        </li>
        <li>
          <strong>O que você cria:</strong> campanhas, mesas, fichas, criaturas, convites e os
          arquivos que você envia, como imagens e áudios.
        </li>
        <li>
          <strong>Fichas importadas:</strong> uma cópia dos dados públicos lidos no serviço de
          origem, junto da ficha criada, e as imagens daquela ficha, guardadas entre as suas.
        </li>
        <li>
          <strong>Registros técnicos:</strong> o servidor anota o endereço IP, a página pedida e o
          horário de cada acesso, para conter abusos e investigar falhas. Quando uma página trava, o
          app manda ao servidor a mensagem técnica do erro, o navegador e o tipo de página, sem o
          seu nome, o seu e-mail nem o código da mesa ou da ficha.
        </li>
      </ul>

      <h2>Para que usamos</h2>
      <ul>
        <li>Manter a sua conta e a sua sessão.</li>
        <li>Guardar e sincronizar as suas mesas e fichas entre aparelhos.</li>
        <li>Mostrar o que você compartilha aos membros da campanha e à tela dos jogadores.</li>
        <li>Mandar e-mails de confirmação de conta e de troca de senha.</li>
      </ul>
      <p>
        A base legal é a execução do serviço que você pede ao criar a conta e, para os registros
        técnicos, o interesse legítimo em manter o serviço seguro. Não vendemos dados, não mostramos
        anúncios e não usamos ferramentas de análise ou de rastreamento.
      </p>

      <h2>No seu navegador</h2>
      <p>
        O DiceNode não usa cookies. O navegador guarda neste aparelho a sua sessão, a mesa rápida,
        as preferências, um código que protege o login com Google ou Discord, o e-mail do cadastro
        até você confirmar e uma cópia das mesas da nuvem, para a mesa abrir mesmo sem rede. Apagar
        os dados do site no navegador remove tudo isso, inclusive mudanças que ainda não subiram.
      </p>

      <h2>Com quem compartilhamos</h2>
      <ul>
        <li>
          Membros da campanha veem o seu nome e o que você põe nela. Os jogadores veem só o que o
          mestre põe no ar.
        </li>
        <li>
          Prestadores que fazem o serviço funcionar: hospedagem, armazenamento de arquivos e envio
          de e-mail. Eles usam os dados só para isso, e alguns podem guardá-los fora do Brasil.
        </li>
        <li>Google ou Discord, só quando você escolhe entrar por eles.</li>
        <li>Autoridades, quando a lei obrigar.</li>
      </ul>

      <h2>Por quanto tempo</h2>
      <p>
        Enquanto a sua conta existir. O que vai para a lixeira fica lá até você apagar de vez. Ao
        excluir a conta, apagamos a conta, as campanhas que você criou, as mesas, as fichas e os
        arquivos enviados. Os registros técnicos ficam só pelo tempo necessário para a segurança.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Pela LGPD, você pode confirmar se tratamos os seus dados, acessá-los, corrigi-los, pedir a
        exclusão e revogar o consentimento. Em Editar perfil você muda o nome e o que os outros
        veem; em Configurações você troca a senha, sai de todos os aparelhos e exclui a conta.
      </p>
      <ContactLine lead="Para os outros pedidos, escreva para" />

      <h2>Crianças e adolescentes</h2>
      <p>
        O DiceNode não é feito para menores de 13 anos e não guarda de propósito dados de quem tem
        menos que isso. Ao saber de uma conta assim, apagamos a conta e tudo o que está nela. Pais e
        responsáveis também podem excluí-la em Configurações. Os dados de adolescentes servem só
        para prestar o serviço, sempre no melhor interesse deles, como pede o art. 14 da LGPD.
      </p>
      <ContactLine lead="Para avisar de uma conta assim, escreva para" />

      <h2>Segurança</h2>
      <p>
        A senha fica só como hash, e os arquivos são entregues por links assinados que vencem em uma
        hora. Nenhum sistema é infalível: se um incidente atingir os seus dados, você será avisado.
      </p>

      <h2>Mudanças</h2>
      <p>Quando esta política mudar, a data no topo muda junto.</p>
    </LegalDocument>
  );
}

export function AboutPage() {
  return (
    <LegalDocument title="Sobre o DiceNode" dated={false}>
      <p>
        O DiceNode é uma mesa virtual de RPG. O mestre monta as cenas, conduz o combate e decide o
        que aparece na tela dos jogadores, e o grupo encontra as fichas, os itens e as criaturas da
        campanha num lugar só.
      </p>
      <p>
        Hoje as regras prontas são as de Ordem Paranormal, e a mesa já serve a qualquer sistema. A
        ideia é crescer para outros jogos, como Ordem Paranormal RPG II, D&D e Call of Cthulhu, e
        deixar você criar o seu próprio sistema, do zero ou a partir de um que já existe.
      </p>

      <h2>Equipe</h2>
      <h3>Eduardo “LesteOFF” Souza</h3>
      <p>
        Olá, eu sou o Eduardo e criei o DiceNode. Conheci o RPG por amigos que me incentivavam a ler
        e estudar sobre ele. Com o tempo fui pegando cada vez mais gosto, até conhecer Ordem
        Paranormal. Desde o primeiro momento achei incrível: um universo cheio de possibilidades e
        ideias, de coisas para criar e simplesmente se divertir.
      </p>
      <p>
        Juntei um grupo de amigos e virei mestre de uma campanha, mas sentia que faltava algo: uma
        mesa virtual, um lugar para olharmos as fichas e os itens e para eu compartilhar os itens
        que criava. Procurei bastante e não achei, então decidi criar este site. Ele já se chamou
        “Things of the Master”, mas achei o nome um pouco longo e decidi mudar!
      </p>
      <p>Desde então, venho melhorando o DiceNode o máximo que posso.</p>
    </LegalDocument>
  );
}

export function CreditsPage() {
  return (
    <LegalDocument title="Créditos e licenças">
      <p>O DiceNode é feito sobre o trabalho aberto de outras pessoas.</p>
      {CREDITS.map(({ group, items }) => (
        <section key={group}>
          <h2>{group}</h2>
          <ul>
            {items.map(({ name, url, note, license }) => (
              <li key={name}>
                <a href={url} target="_blank" rel="noreferrer">
                  {name}
                </a>
                : {note}.{" "}
                <a href={license.url} target="_blank" rel="noreferrer">
                  {license.name}
                </a>
                .
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section>
        <h2>Imagens da Forja</h2>
        <p>Fundos e fotos dos modelos da Forja, todos do Wikimedia Commons.</p>
        <ul>
          {FORGE_IMAGE_KEYS.map((key) => {
            const { file, page, author, license, licenseUrl } = FORGE_IMAGES[key];
            return (
              <li key={key}>
                <a href={page} target="_blank" rel="noreferrer">
                  {file}
                </a>
                : {author}.{" "}
                {licenseUrl ? (
                  <a href={licenseUrl} target="_blank" rel="noreferrer">
                    {license}
                  </a>
                ) : (
                  license
                )}
                .
              </li>
            );
          })}
        </ul>
      </section>
      <h2>Bibliotecas</h2>
      <p>
        O código usa bibliotecas de código aberto com licenças MIT e semelhantes, como React, React
        Router, TanStack Query, Base UI, zod, cmdk, sonner, idb, match-sorter, Fabric.js e jsPDF.
      </p>
    </LegalDocument>
  );
}
