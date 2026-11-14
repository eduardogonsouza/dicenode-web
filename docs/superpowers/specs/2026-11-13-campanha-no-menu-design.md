# Campanha no menu, sem abas na pasta

Pedido do dono em 2026-11-13, depois de ver as telas da pasta com abas. Só `dicenode-web`: a API já entrega tudo o que este desenho usa.

Substitui as decisões 1 a 4 de `2026-11-13-campanha-como-lugar-design.md` (abas da pasta, Meu agente, Grupo). As regras de dados de lá continuam valendo:

- a criatura ligada à coleção e a cópia feita por "Editar só nesta campanha";
- o homebrew que só o mestre cria;
- as imagens assinadas pela campanha;
- os objetos por campanha.

## Por quê

A pasta da campanha virou um segundo menu: abas Agentes, Bestiário e Homebrew dentro da página, repetindo o que já existe nos post-its. O dono achou estranho, e o homebrew em especial "fica todo estranho". Ele quer a campanha integrada à navegação do site, e não um lugar com navegação própria.

As telas foram escolhidas entre 60 variações (6 telas × 10). As maquetes estão em `scratchpad/telas/.superpowers/brainstorm/*/content/campanha-integrada.html`, fora do repositório.

| Tela               | Escolha               |
| ------------------ | --------------------- |
| Menu               | 2                     |
| Página da campanha | 5                     |
| Agentes            | 4                     |
| Bestiário          | 1                     |
| Homebrew           | 7 + post-it de atalho |
| Criar homebrew     | 3 + 4 + 5 + 10        |

## Objetivos

- A campanha aberta aparece no menu, com as partes dela como post-its.
- Agentes, Bestiário e Catálogo são as mesmas páginas de sempre. Elas sabem mostrar uma campanha, em vez de existir uma cópia delas dentro da pasta.
- O homebrew mora no Catálogo, misturado às entradas do livro.
- Criar homebrew pede menos campos de cara e pode começar de onde o mestre já está: lista do Catálogo, entrada do livro ou gaveta da ficha.

## Não objetivos

- Mudar a API ou o banco.
- Mudar regras de quem vê e quem edita (continuam as de hoje).
- Redirecionar os endereços antigos `/campanhas/:id/:parte`. O site ainda não foi lançado.
- Mesa rápida (`/guest`), editor da mesa e tela dos jogadores.

## Anti-objetivos

O trabalho falha, mesmo funcionando, se:

- o menu ganhar títulos de grupo ("Jogar", "Mestrar", "Geral") ou rótulos com metáfora de mural. O dono removeu os títulos e pede nomes comuns de site;
- a campanha aberta prender o usuário: precisa ser óbvio como trocar e como fechar;
- a prévia do mapa mostrar ao jogador algo que o mestre escondeu;
- existir mais de um formulário de homebrew. Lista, cópia e gaveta abrem o mesmo painel.

## Abordagens

Onde mora "qual campanha está aberta":

1. **No endereço da página, e o menu lembra a última** _(escolhida)_. As páginas leem a campanha de `?campanha=<id>` (ou de `/campanhas/:id`). Recarregar, voltar e copiar o link funcionam. O menu guarda a última campanha aberta para continuar aberta em Catálogo, Lixeira e Configurações.
2. **Só no navegador.** O menu guarda a campanha e todas as páginas leem dali. Muda menos endereço, mas o botão voltar não troca de campanha e um link copiado mostra outra coisa noutro computador.
3. **Tudo debaixo de `/campanhas/:id/…`.** Cada página ganha uma segunda rota dentro da campanha. Endereços bonitos, mas são rotas duplicadas, e Lixeira e Configurações ficam sem lugar com a campanha aberta.

O dono escolheu a 1.

## Decisões

### 1. A campanha aberta

- **Ela é a do endereço:** `/campanhas/:id`, `/campanhas/:id/membros` ou qualquer página com `?campanha=<id>`.
- **Sem campanha no endereço, ela é a última aberta,** guardada no navegador em `dicenode:campanha-aberta` (`readStored`/`writeStored`, como `dicenode:mural-recolhido`).
- **Abre** quando o usuário entra numa campanha pela lista de Campanhas, pelo convite ou por um link com campanha.
- **Fecha:**
  - em "Fechar campanha", no seletor do menu (decisão 2);
  - ao entrar em `/campanhas`;
  - quando a campanha deixa de vir em `GET /campaigns` (foi para a lixeira, o usuário saiu ou perdeu o acesso).
- **`?campanha=` com campanha que não vem em `GET /campaigns`:** a página ignora o parâmetro e mostra o escopo geral.
- **Lixeira e Configurações** nunca levam `?campanha=`. Os links do menu para elas saem sem o parâmetro, e a campanha continua aberta só no menu.

### 2. Menu (variação 2)

- **Sem campanha aberta:** o menu de hoje, com o mesmo filtro por estilo de jogo.
- **Com campanha aberta,** de cima para baixo:
  - **Post-it largo** (ocupa a linha toda), manila, com uma linha pequena "campanha aberta" e o nome da campanha em Kalam. Tocar abre uma lista com as outras campanhas (trocar), "Todas as campanhas" (`/campanhas`) e "Fechar campanha".
  - **As partes da campanha,** conforme o papel _nela_ (`campaign.role`), não o estilo de jogo da conta:

    | Parte     | Mestre | Jogador | Leva para                               |
    | --------- | ------ | ------- | --------------------------------------- |
    | Mesa      | sim    | sim     | `/campanhas/:id`                        |
    | Agentes   | sim    | sim     | `/fichas?campanha=:id`                  |
    | Bestiário | sim    | não     | `/arquivo?campanha=:id`                 |
    | Homebrew  | sim    | sim     | `/catalogo?campanha=:id&fonte=homebrew` |
    | Membros   | sim    | sim     | `/campanhas/:id/membros`                |

  - **Um tracejado** (sem título).
  - **Catálogo** (`/catalogo?campanha=:id`), **Lixeira** e **Configurações**.
- **Post-it marcado:** o da rota atual. O Catálogo com `fonte=homebrew` marca Homebrew, não Catálogo. Uma criatura aberta (`/arquivo/:entryKey?campanha=…`) marca Bestiário.
- **Menu recolhido (trilho de 76px):** o post-it largo vira um post-it pequeno manila com as iniciais da campanha (duas letras), com o nome na etiqueta de papel do hover e do foco, como os outros.
- **Celular (faixa do topo):** o post-it da campanha vem primeiro, depois as partes, Catálogo, Lixeira e Configurações, rolando de lado com o trilho de rolagem que já existe.
- **Nomes:** os rótulos seguem nomes comuns de site ("Fechar campanha", "Trocar de campanha"), sem metáfora de mural.

### 3. Lista de campanhas (`/campanhas`)

- A gaveta de pastas continua, mas a pasta não abre mais no lugar. Tocar na orelha leva a `/campanhas/:id`.
- "Nova campanha" continua como hoje (aba fantasma com o formulário). Criar leva à campanha nova.
- Some a pasta aberta com abas, junto com o "puxar a pasta" animado. O momento animado desta superfície passa a ser só a orelha em hover.

### 4. Página da campanha (`/campanhas/:id`, variação 5)

- **Cabeçalho:**
  - título com o nome da campanha e a descrição embaixo;
  - ações à direita: "Editar" e "Mover para a lixeira" (mestre), "Sair da campanha" (membro que não criou);
  - os diálogos são os de hoje.
- **Prévia da mesa:** um bloco largo, no material da prancheta.
  - **Mestre:**
    - mostra a cena ativa do retrato salvo da mesa (`GET /tabletops/:id/snapshot`) em `SceneCanvas` com `audience` dos jogadores, `cover`, sem interação;
    - por cima, no canto, o nome da mesa e "Abrir a mesa" (`/mesa/:id`);
    - embaixo, "Renomear" e "Mover mesa para a lixeira", como hoje.
  - **Jogador:** a API só entrega o retrato ao mestre, e o mapa pode ter coisas escondidas. Ele vê a mesma moldura só com a grade, o nome da mesa e "Entrar na mesa" (`/mesa/:id/jogadores`).
  - **Sem mesa:** o estado de hoje (mestre cria, jogador lê que ainda não há mesa).
- **Grupo:**
  - os retratos dos agentes da campanha (`useCampaignCharacters`), cada um levando à ficha;
  - para o mestre, um "+ Convidar" que leva a `/campanhas/:id/membros`;
  - campanha sem agentes mostra uma linha curta dizendo isso.

### 5. Membros (`/campanhas/:id/membros`)

Uma folha pautada com os blocos Membros e Convites (só o mestre), os mesmos componentes de hoje (`MembersSection`, `InvitesSection`).

### 6. Agentes (`/fichas`, variação 4)

- **Duas abas na página:**
  - **"Meus agentes":** os agentes cujo dono é a conta;
  - **"Das minhas mesas":** os agentes de outros donos nas campanhas em que a conta é mestre.
- **Dados:** já vêm em `GET /characters`, que devolve os agentes de todas as campanhas da conta. O papel vem de `GET /campaigns`.
- A aba "Das minhas mesas" só aparece se a conta mestra alguma campanha (ou a campanha do escopo, quando há).
- **Sem `?campanha=`:**
  - "Meus agentes" é a grade de hoje;
  - "Das minhas mesas" agrupa por campanha, com o nome dela como título do grupo e o nome do jogador em cada cartão.
- **Com `?campanha=`:**
  - as duas abas mostram só aquela campanha, e uma linha sob o título diz "de _O Segredo na Ilha_ · ver todos" (o link tira o parâmetro);
  - se a conta joga nela e não tem agente lá, "Meus agentes" mostra o estado vazio de hoje (`MyAgentPart`): "Criar agente" (assistente com a campanha) e "Trazer um agente meu".
- O post-it Agentes do menu geral segue o filtro de estilo de jogo de hoje. Quem só mestra chega aos agentes do grupo pela campanha aberta.
- **O convite aceito** leva a `/fichas?campanha=:id`, em vez de `/campanhas/:id/meu-agente`.

### 7. Bestiário (`/arquivo`, variação 1)

- **Escolha no topo do mural:** "Coleção", mais uma opção por campanha que a conta mestra. Ela grava em `?campanha=`. Some quando a conta não mestra nenhuma campanha.
- **Coleção:** a página de hoje.
- **Campanha:** o conteúdo que hoje está em `BestiaryPart`:
  - mural da campanha, com as cópias marcadas "só aqui";
  - "Trazer da coleção" ao lado de "Nova criatura";
  - criatura ligada com "Editar só nesta campanha", "Tirar da campanha" e "Abrir na coleção";
  - as abas "Criaturas e tokens" / "Objetos".
- **Endereço:** a criatura aberta usa as rotas do Arquivo (`/arquivo/:entryKey`, `/arquivo/objetos/:entryKey`) com o mesmo `?campanha=`.
- **Campanha só jogada:** `?campanha=` de uma campanha em que a conta só joga é ignorado (mostra a Coleção).

### 8. Homebrew no Catálogo (variação 7 + atalho)

- **Com `?campanha=`:** o Catálogo busca `GET /catalog?campaignId=:id`, que já devolve livro mais homebrew. As entradas de homebrew (`campaignId` preenchido) entram nas mesmas listas, ordenadas junto, com uma marca manila "HB · _nome da campanha_" na linha e na página de leitura.
- **Escolha "Mostrar":** com campanha, o Catálogo ganha "Tudo / Livro / Homebrew", gravada em `?fonte=` (`livro` ou `homebrew`; sem parâmetro é Tudo).
- **Post-it Homebrew:** abre o Catálogo com `fonte=homebrew`, na aba Armas. Se não houver arma, abre na primeira aba que tiver homebrew.
- **Aba Itens:** o livro não tem itens, mas o homebrew tem (geral, proteção, munição, amaldiçoado). Com campanha no escopo, o Catálogo ganha a aba **Itens**, depois de Armas. Sem campanha, ela não aparece.
  - O Catálogo ainda não conhece o tipo item. Ele precisa de linha e de página de leitura para ele, com os mesmos dados que a gaveta de itens da ficha já mostra (subtipo, categoria, espaços, Defesa).
- **Sem `?campanha=`:** o Catálogo de hoje, só o livro.
- **Jogador:** vê o homebrew misturado e marcado, sem botões de criar, editar ou apagar.

### 9. Criar, copiar e editar homebrew (3 + 4 + 5 + 10)

**O painel (4).** Existe um formulário só: o painel lateral (`Dialog` com `side`), com os campos de hoje (`homebrewForms.ts`, `ImageField`).

- **Título:** "Novo homebrew" ou "Editar _nome_".
- **No topo:** a escolha de tipo (Arma, Item, Poder, Ritual; item com o subtipo em campo próprio).
- **Rodapé:** "Criar"/"Salvar" (ink) e "Cancelar" (outline).
- **Ao salvar:** invalida o catálogo da campanha e abre a entrada criada.

**Ele abre de quatro lugares,** sempre com a campanha do escopo e só para o mestre dela:

- **(5) Linha nova na lista.**
  - Nas abas Armas, Itens, Poderes e Rituais do Catálogo com campanha, "+ Criar homebrew" no cabeçalho põe uma linha tracejada no topo da lista. Ela tem o campo do nome com foco e o tipo da aba já marcado.
  - Enter ou "Continuar" abre o painel com o nome e o tipo preenchidos. Esc ou sair do campo vazio desfaz a linha.
  - Nada é salvo antes do "Criar" do painel.
  - Nas outras abas (Origens, Classes…) o botão não aparece.
- **(3) Copiar e ajustar.**
  - Na página de leitura de uma entrada do livro de tipo arma, poder ou ritual, aparece "Copiar e ajustar".
  - Abre o painel com os campos preenchidos a partir da entrada (`homebrewValues(entry)`, que já existe para editar) e o mesmo nome, para o mestre mudar.
- **(10) Da gaveta da ficha.**
  - Na gaveta do catálogo da ficha (`CatalogDrawer`), quando a busca não acha nada e a conta é mestre da campanha do agente, o rodapé da gaveta mostra "Criar '_busca_' como _arma_ desta campanha", com o tipo da gaveta.
  - O botão abre o painel com nome e tipo preenchidos.
  - Ao criar, a gaveta volta à lista com a nova entrada visível, pronta para "Pegar".
- **Editar.** Na página de leitura de um homebrew, o mestre vê "Editar" (abre o painel com os valores) e "Apagar" (`ConfirmDialog`, tinta, como toda ação destrutiva). Apagar não quebra fichas, como já é hoje.

### 10. O que sai do código

- `CampaignFolder` com abas, `folderParts.ts` e o teste dele.
- As rotas `/campanhas/:campaignId/:part/*`.
- `parts/GroupPart`, `parts/HomebrewPart`, `parts/MyAgentPart` e `parts/BestiaryPart` como partes da pasta. O conteúdo de `BestiaryPart` e `MyAgentPart` muda de lugar (decisões 6 e 7), não é refeito.
- Os estilos `campaignsPart*`/`campaignsParts` que só servem às abas.

## Fora deste trabalho

- Segundo mestre editando a cópia de outro mestre: continua no PRODUCT.md, item 11.
- Prévia do mapa para o jogador: pediria um endpoint novo que devolva a cena como os jogadores a veem.
- Mesa rápida.

## O que fica com quem constrói

- Nomes de componentes e hooks, e como o escopo (`?campanha=`, `?fonte=`) chega às páginas.
- O visual fino de cada peça, seguindo DESIGN.md. Atualizar no DESIGN.md as seções App Shell, Gaveta de campanhas, Mural do arquivo e Catálogo.
- Os testes: e2e em `e2e/campaigns.spec.ts` para os fluxos abrir campanha → menu, convite → Agentes, homebrew pela linha nova, pela cópia e pela gaveta; Vitest para a resolução da campanha aberta (endereço, memória, campanha que sumiu).
