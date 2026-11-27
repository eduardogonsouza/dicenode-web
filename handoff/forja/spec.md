# Forja: modelos editáveis e editor de documentos

Protótipo aprovado: `docs/superpowers/mockups/2026-11-27-forja-modelos/index.html`, variante 3 (Fole). Biblioteca escolhida pelo dono: Fabric.js.

## Por quê

O mestre de RPG precisa de documentos do mundo do jogo (carta, recorte de jornal, cartaz de procurado, ficha policial, conversa no celular) para entregar aos jogadores. Hoje a aba Modelos da Forja só mostra 18 nomes com "(em breve)". O roadmap do PRODUCT.md pede "escolher, preencher, mostrar" (item 4) e adianta parte do "mostrar aos jogadores" (item 1).

Com esta entrega, o mestre escolhe um modelo, muda os textos e as fotos num editor de página inteira, salva o documento na Forja da campanha, volta a editar quando quiser e só mostra aos jogadores quando decidir.

## Objetivos

1. **Galeria:** a aba Modelos lista modelos reais, montados em camadas sobre fundos de banco de imagens livre, com miniatura do documento montado. Clicar num modelo abre o editor.
2. **Editor:** ocupa a tela inteira, com o layout Fole do protótipo. Tem camadas, texto editável no próprio documento, pincel, borracha, formas, recorte, ajustes de imagem, mover, redimensionar e girar, desfazer e refazer, e exportação em PNG, JPG e PDF.
3. **Salvar na Forja:** o documento salvo vira um item de Meus documentos. Ele guarda a imagem final e também as camadas, para ser editado de novo de qualquer computador.
4. **Rascunho:** o documento salvo pelo editor começa visível só para o mestre. Ele aparece aos jogadores só quando o mestre manda mostrar.

## Fora do escopo

- **Reformulação da tela da Forja** (Meus documentos e a casca da aba Modelos). Fica para uma spec própria, pedida pelo dono. Aqui, Meus documentos só ganha o mínimo: "Editar", "Mostrar aos jogadores" / "Esconder dos jogadores" e a marca de rascunho.
- Documento de várias páginas.
- Dois mestres editando o mesmo documento ao mesmo tempo.
- Empurrar o documento para a tela dos jogadores ao vivo a partir do editor. Continua valendo o aviso `forge` que já existe na mesa.
- Modelo por link de outro site. No protótipo isso dependia de CORS de terceiros; no app sai.
- Modelos salvos pelo usuário como novos modelos da galeria.

## O que não pode acontecer

- O jogador ver um rascunho ou receber o arquivo de camadas, por qualquer rota (campanha ou mesa).
- O mestre perder edição: sair com alterações não salvas sem aviso, ou uma falha ao salvar descartar o que está na tela.
- Imagem puxada do Wikimedia Commons em produção. Os fundos vão junto com o app.
- Dado de imagem (`data:`) dentro do arquivo de camadas. Imagem enviada pelo mestre vira asset.
- Cópia de visual de marca (WhatsApp, Instagram, SCP) ou de documento oficial real (RG, CNH, passaporte). Os modelos são genéricos e fictícios.
- Fabric, jsPDF e as fontes dos documentos entrando no pacote das outras telas. Eles carregam só na Forja.

## Restrições

- **Projeto:** regras do `dicenode-web/CLAUDE.md`.
  - Sem comentários no código, SCSS Modules em `src/styles/`, componentes conforme a regra de pastas.
  - zod para entrada não confiável, Vitest só em regra pura.
  - Dependência nova só quando o instalado não resolve; versão exata com duas semanas ou mais.
- **Visual:** o PRODUCT.md e o DESIGN.md mandam (tema escuro, tampo grafite, Courier caixa-alta nos rótulos, vermelho de carimbo só para "no ar").
  - O protótipo usou uma paleta própria (âmbar) porque o pedido original pedia. No app, o editor usa os tokens do `base.scss` e o estilo da mesa, que já é "prancheta em tela cheia com tudo flutuando".
- **Versões:**
  - `fabric` 7.4.0 (MIT, publicada em 18/05/2026), na API de Promises da série 7. O protótipo usou a 5.3.1: a lógica migra, a API muda.
  - `jspdf` em versão exata com duas semanas ou mais, só para exportar PDF, carregado com `import()` na hora.
- **Fontes dos documentos** pelos pacotes `@fontsource` (o app já usa esse caminho): Special Elite, IM Fell English, Old Standard TT, UnifrakturMaguntia, Caveat e Rye. Kalam, Courier Prime, Libre Franklin e Saira Stencil One já estão instaladas. Importadas só no pedaço da Forja.
- **API em Go** com migração embutida. A próxima é a `00019`.
- **Limites:** os documentos da Forja valem 200 por campanha; o tamanho por arquivo é `MaxAssetBytes`.

## Abordagens consideradas

Como guardar o documento editável (escolha do dono: **A**):

- **A. Documento de imagem com as camadas junto (escolhida).** O documento continua sendo uma imagem PNG, que é o que os jogadores veem. A API ganha um segundo arquivo opcional ligado ao mesmo documento, com as camadas em JSON, que só o mestre recebe. Custa uma migração, o envio aceitando os dois arquivos e uma rota para salvar por cima. É a única em que o documento continua sendo uma coisa só.
- **B. Camadas como outro documento na lista.** Quase não mexe na API, mas cada documento vira dois itens que precisam ficar escondidos e sincronizados. Renomear ou apagar um sem o outro quebra a ligação.
- **C. Camadas só no IndexedDB do navegador.** Não mexe na API, mas só edita no mesmo computador e perde tudo ao limpar o navegador.

Biblioteca (escolha do dono: **Fabric.js**): ganhou do Konva por já trazer edição de texto no canvas, filtros por WebGL, pincel e JSON prontos. O Konva exigiria um campo HTML sobre o canvas para editar texto. Polotno e tldraw caíram pela licença; Pixi por não ter seleção nem texto editável; o Toast UI Image Editor está arquivado.

Visibilidade (escolha do dono): **rascunho por padrão** no que sai do editor, com "Mostrar aos jogadores".

## Design

### API (`dicenode-api`)

- **Migração `00019_forge_design_and_sharing.sql`:** `forge_documents` ganha:
  - `design_path text null`: caminho do JSON de camadas no armazenamento.
  - `design_asset_ids uuid[] not null default '{}'`: as imagens enviadas que o documento usa.
  - `shared boolean not null default true`: os documentos que já existem continuam visíveis, como hoje.
  - `revision integer not null default 1`.
- **Limpeza de assets:** `assetsrepo.DeleteUnreferenced` passa a considerar `forge_documents.design_asset_ids` como uso. Sem isso, as fotos que o mestre põe no documento somem na limpeza de 24 h.
- **Entidade `ForgeDocument`:**
  - Ganha `Shared bool` (`json:"shared"`), `Editable bool` (`json:"editable"`, verdadeiro quando há `design_path`), `Revision int` (`json:"revision"`) e `DesignURL *string` (`json:"designUrl,omitempty"`, assinado).
  - O `designUrl` só sai para o mestre. `design_path` nunca sai.
- **Listar** (`GET /campaigns/:id/forge` e `GET /tabletops/:id/forge`):
  - Quem não é mestre recebe só os documentos com `shared = true`.
  - O mestre recebe todos, com `shared`, `editable` e `designUrl`.
- **Enviar** (`POST`):
  - Continua aceitando `file` e `title`.
  - Aceita também `design` opcional, só junto de um `file` do tipo imagem. O `design` deve ser UTF-8 válido, JSON de objeto, com `v` numérico e no máximo `MaxAssetBytes`, e é gravado com gzip, como o texto.
  - Aceita `shared` opcional (`"false"` cria rascunho; sem o campo, fica `true`, como hoje).
  - A soma dos dois arquivos conta no espaço do usuário. O limite de 200 documentos conta os rascunhos.
- **Imagens das camadas** (no envio e ao salvar por cima):
  - A API lê no `design` todo `asset:<uuid>`.
  - Confere que cada asset é do mestre que está salvando; asset de outra pessoa recusa com `invalid_forge_design`.
  - Grava os ids em `design_asset_ids`.
- **Salvar por cima** (`PUT /:documentId`, só mestre, com o mesmo `uploadLimit`):
  - Multipart com `file` (imagem), `design` e `revision`, os três obrigatórios.
  - Se `revision` não for a atual, responde `409` com `code: "conflict"`, como as fichas e a mesa.
  - Se der certo, troca os dois arquivos e os `design_asset_ids`, soma 1 em `revision` e mantém id, título, `shared` e data de criação.
  - Apaga os arquivos antigos do armazenamento depois de gravar os novos. Se gravar falhar, o documento continua com os antigos.
  - Não conta no limite de 200, porque não cria documento.
- **Aviso aos jogadores:** quando um documento passa a visível, deixa de ser visível ou é salvo por cima já visível, a API manda `{"type":"forge"}` pelo `live.Hub` da mesa ativa da campanha, se houver alguém conectado. A tela dos jogadores já recarrega a lista com esse aviso.
  - O `Hub.Broadcast` hoje recebe quem enviou. Quem constrói confere se aceita envio do servidor (`from` nulo) ou cria um método para isso.
  - O aviso enviado pelo front ao enviar arquivo na mesa continua como está.
- **Mudar** (`PATCH /:documentId`): o corpo passa a aceitar `{title?, shared?}`. Pelo menos um dos dois é obrigatório.
- **Apagar:** também apaga o arquivo de camadas.
- **Erros:** códigos novos só se preciso (`invalid_forge_design`). Mensagens em pt-BR, como o resto.
- **Swagger:** anotações `// @...` nas rotas novas e alteradas (única exceção à regra de comentários na API).
- **Teste em `usecases_test.go`:**
  - Um jogador lista a Forja da campanha e da mesa e não vê o rascunho nem `designUrl`.
  - O mestre vê os dois.
  - `PUT` com `revision` velha dá conflito.
  - Asset de outra pessoa no `design` é recusado.

### Formato das camadas

```json
{ "v": 1, "width": 800, "height": 1100, "templateId": "procurado", "objects": [ ... ] }
```

- `objects` é a saída de `canvas.toObject(PROPS)` do Fabric, com as propriedades próprias `name`, `uid`, `lockedLayer` e `adj` (os ajustes de imagem, de onde os filtros são refeitos).
- **Fonte das imagens:**
  - Fundo e foto de modelo: `/forge/<arquivo>.jpg`, caminho do próprio app.
  - Imagem enviada pelo mestre: `asset:<id>`, o mesmo prefixo `ASSET_PREFIX` de `utils/richDoc.ts`, enviada por `uploadImage`.
- **Ao abrir:**
  - `asset:<id>` é assinado no escopo da campanha (`AssetScope`), baixado com `fetch` e trocado por um `blob:` antes de o Fabric carregar, como a mesa da nuvem faz. O canvas nunca fica "contaminado" e a exportação funciona.
  - Imagem que não baixa mostra aviso e deixa a camada vazia; não derruba o documento.
- **Ao salvar,** toda `src` volta para `/forge/...` ou `asset:<id>`.
- **Leitura validada por zod** (`utils/forge/design.ts`): versão conhecida, dimensões positivas até 2400 e `objects` em array. A conversão de `src` tem teste no Vitest.

### Modelos

- `utils/forge/templates.ts` passa a guardar cada modelo com `w`, `h` e `layers`, no formato do protótipo: imagem com recorte, texto, retângulo, círculo, linha e traço.
  - Entram os 21 modelos do protótipo: os 18 de hoje mais "Cartaz de desaparecida", "Página de diário" e "Folha em branco".
  - Os ids continuam os mesmos.
- **Fundos e fotos:** as 15 imagens do Commons que os modelos do protótipo usam, baixadas em 960 px para `public/forge/` com os nomes abaixo.
  - **Os nomes são fixos:** documentos salvos guardam esses caminhos, então nunca mudam depois de lançados. Imagem nova entra com nome novo.
  - O nome do autor de cada uma é conferido na página do Commons na hora de baixar.
  - Os créditos ficam em `utils/forge/credits.ts` e aparecem na página `/creditos` (seção "Imagens da Forja") e no rodapé do editor.
  - As CC BY-SA mantêm a atribuição exigida.

| Arquivo | Baixar de | Página | Licença |
|---|---|---|---|
| `papel-velho.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Old_Paper_texture.jpg/960px-Old_Paper_texture.jpg | https://commons.wikimedia.org/wiki/File:Old_Paper_texture.jpg | Domínio público |
| `fibra.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/5/58/Pergament.1.jpg/960px-Pergament.1.jpg | https://commons.wikimedia.org/wiki/File:Pergament.1.jpg | CC0 |
| `pergaminho.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/8/84/Parchment.00.jpg/960px-Parchment.00.jpg | https://commons.wikimedia.org/wiki/File:Parchment.00.jpg | CC BY 2.0 |
| `pautado-amassado.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Free_Wrinkled_Lined_Blank_Notebook_Paper_High_Resolution_Creative_Commons_%288077064004%29.jpg/960px-Free_Wrinkled_Lined_Blank_Notebook_Paper_High_Resolution_Creative_Commons_%288077064004%29.jpg | https://commons.wikimedia.org/wiki/File:Free_Wrinkled_Lined_Blank_Notebook_Paper_High_Resolution_Creative_Commons_(8077064004).jpg | CC BY 2.0 |
| `kraft.png` | https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Kraft_tileable_1024x1024.png/960px-Kraft_tileable_1024x1024.png | https://commons.wikimedia.org/wiki/File:Kraft_tileable_1024x1024.png | Domínio público |
| `pasta-manila.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3f/Manila_folder.jpg/960px-Manila_folder.jpg | https://commons.wikimedia.org/wiki/File:Manila_folder.jpg | CC BY 2.0 |
| `couro.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Free_dirty_distressed_scratched_leather_texture_for_layers_creative_commons_%283005071597%29.jpg/960px-Free_dirty_distressed_scratched_leather_texture_for_layers_creative_commons_%283005071597%29.jpg | https://commons.wikimedia.org/wiki/File:Free_dirty_distressed_scratched_leather_texture_for_layers_creative_commons_(3005071597).jpg | CC BY 2.0 |
| `capa-couro.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Free_antique_leather_book_cover_texture_for_layers_%282978544161%29.jpg/960px-Free_antique_leather_book_cover_texture_for_layers_%282978544161%29.jpg | https://commons.wikimedia.org/wiki/File:Free_antique_leather_book_cover_texture_for_layers_(2978544161).jpg | CC BY 2.0 |
| `retrato-homem-1.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a1/Portrait_of_a_man%2C_possibly_of_the_surname_%27Davis%27_%288180973529%29.jpg/960px-Portrait_of_a_man%2C_possibly_of_the_surname_%27Davis%27_%288180973529%29.jpg | https://commons.wikimedia.org/wiki/File:Portrait_of_a_man,_possibly_of_the_surname_%27Davis%27_(8180973529).jpg | Sem restrições conhecidas |
| `retrato-homem-2.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/0/09/Portrait_of_a_man_%28possibly_of_the_surname_Waddell%29_%288188617435%29.jpg/960px-Portrait_of_a_man_%28possibly_of_the_surname_Waddell%29_%288188617435%29.jpg | https://commons.wikimedia.org/wiki/File:Portrait_of_a_man_(possibly_of_the_surname_Waddell)_(8188617435).jpg | Sem restrições conhecidas |
| `retrato-mulher-1.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3e/Portrait_of_a_woman_%288180955473%29.jpg/960px-Portrait_of_a_woman_%288180955473%29.jpg | https://commons.wikimedia.org/wiki/File:Portrait_of_a_woman_(8180955473).jpg | Sem restrições conhecidas |
| `retrato-mulher-2.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/Portrait_of_an_unknown_woman_%288434218942%29.jpg/960px-Portrait_of_an_unknown_woman_%288434218942%29.jpg | https://commons.wikimedia.org/wiki/File:Portrait_of_an_unknown_woman_(8434218942).jpg | Sem restrições conhecidas |
| `rua-neblina.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Foggy_winter_night_in_Donetsk1.jpg/960px-Foggy_winter_night_in_Donetsk1.jpg | https://commons.wikimedia.org/wiki/File:Foggy_winter_night_in_Donetsk1.jpg | CC BY-SA 2.0 |
| `casa-abandonada.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/2005_year_-_Abandoned_village_in_the_Tver_region._Village_houses_in_Russia.jpg/960px-2005_year_-_Abandoned_village_in_the_Tver_region._Village_houses_in_Russia.jpg | https://commons.wikimedia.org/wiki/File:2005_year_-_Abandoned_village_in_the_Tver_region._Village_houses_in_Russia.jpg | CC BY-SA 4.0 |
| `cidade-noite.jpg` | https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Flickr_-_paul_bica_-_foggy_night.jpg/960px-Flickr_-_paul_bica_-_foggy_night.jpg | https://commons.wikimedia.org/wiki/File:Flickr_-_paul_bica_-_foggy_night.jpg | CC BY 2.0 |

- **Retratos:** são negativos com borda preta e número embaixo. Entram com o recorte `PORTRAIT = [0.06, 0.08, 0.15, 0.08]` (topo, direita, baixo, esquerda) do protótipo.
- **Layers dos modelos:** copiadas do `TEMPLATES` do protótipo, trocando a chave do asset pelo caminho `/forge/<arquivo>`.
- **Miniaturas:** desenhadas na tela de Modelos a partir das próprias camadas, com `StaticCanvas` do Fabric, uma por vez, e guardadas em memória enquanto o app está aberto.
- **Começar com uma imagem minha:** botão na aba Modelos. A imagem sobe como asset e o editor abre com ela como única camada, do tamanho dela (limitado a 2400 px no lado maior).

### Rotas e telas

- `/campanhas/:campaignId/forja/modelos`: a página atual, com a mesma casca (`PageHeader`, `ForgeTabs`, busca, filtro por categoria).
  - A grade vira colunas de alturas variadas (o "masonry" do Fole) com as miniaturas reais.
  - A aba perde o "(em breve)".
- `/campanhas/:campaignId/forja/editor?modelo=<id>` (novo) e `/campanhas/:campaignId/forja/editor/:documentId` (editar).
  - Ficam fora do `AppShell`, em tela cheia como `/mesa/:id`, carregadas por `lazy`, com `RequireAuth`.
  - Só o mestre entra; jogador vê o `ForgePlayerNotice`.
  - Modelo ou documento que não existe mostra erro com volta para Modelos.
- **Editor, layout Fole** (tudo flutua sobre a prancheta, como na mesa):
  - **Barra do topo:** voltar, nome do documento, menus Arquivo / Editar / Imagem / Camada / Exibir, desfazer e refazer, zoom, painéis, estado de gravação e "Salvar".
  - **Barra de opções da ferramenta:** logo abaixo, no centro.
  - **Paleta de ferramentas:** à esquerda. Selecionar, Mão, Recortar, Pincel, Borracha, Texto, Retângulo, Elipse, Linha, Conta-gotas e Imagem, mais as duas cores.
  - **Painel à direita, com abas:** Camadas (olho, cadeado, renomear com dois cliques, subir e descer), Propriedades, Ajustes e Histórico.
  - **Rodapé à esquerda:** zoom, tamanho, posição do cursor e créditos.
  - **Funções:** as mesmas do protótipo, com os mesmos atalhos. O seletor de variante sai.
    - Todas foram testadas funcionando no protótipo, sem nada pela metade: o protótipo é a lista de aceite.
  - **Imagens enviadas pelo mestre:** a ferramenta "Imagem", "Substituir imagem" e "Começar com uma imagem minha" usam o mesmo caminho: `uploadImage` vira `asset:<id>` e entra na tela como `blob:`.
- **Salvar:**
  - O primeiro "Salvar" cria o documento (`POST` com `file`, `design`, `title` = nome do documento e `shared=false`) e troca a URL para `/forja/editor/:documentId`.
  - Os seguintes usam `PUT` com a `revision` que o editor tem. O nome mudado no editor vai por `PATCH {title}`, separado.
  - **A imagem que os jogadores veem** sai no tamanho do documento (multiplicador 1; o documento tem no máximo 2400 px no lado maior).
    - Formato WebP com qualidade 0,92, porque ocupa bem menos que PNG e mantém transparência. No Safari, que não gera WebP no canvas, cai para PNG.
    - Se passar de `MaxAssetBytes` (50 MB por padrão), o salvamento para com "O documento ficou grande demais para salvar" e não envia nada.
  - **Conflito (`409`):** acontece com o mesmo documento aberto em duas abas ou dois computadores. A barra mostra "Este documento foi salvo em outro lugar" com duas saídas:
    - "Abrir a versão salva": recarrega e descarta o que está na tela, com confirmação.
    - "Salvar a minha por cima": busca a `revision` atual e reenvia.
  - O estado aparece como "Rascunho salvo", "Alterações não salvas", "Salvando…" ou "Não foi possível salvar" com "Tentar de novo".
  - `useLeaveWarning` avisa ao sair com alterações não salvas.
  - Falha ao salvar nunca mexe no que está na tela.
- **Mostrar aos jogadores:** botão no editor e item no menu de Meus documentos, os dois por `PATCH {shared}`. Quando o documento está visível, a barra diz "Visível para os jogadores".
- **Meus documentos (mínimo):**
  - Documento com `editable` ganha "Editar" no menu de opções.
  - Todo documento ganha "Mostrar aos jogadores" / "Esconder dos jogadores".
  - Rascunho mostra a etiqueta "Rascunho: só você vê".
- **Celular e tablet:** o editor funciona com os botões de zoom e o painel recolhível. Pinça com dois dedos para zoom e arrastar, como no `Board` da mesa.
- **Exportar:** PNG, JPG (fundo branco) e PDF de uma página, baixados no navegador. Não depende de salvar.

### Código

- `screens/ForgeEditor/` (tela nova) com `components/` só dela.
- O motor do Fabric fica num módulo de funções puras e de ações sobre o canvas (`utils/forge/editor/*.ts`: camadas, histórico, recorte, ajustes, exportação), sem React. A tela liga o canvas por `ref` e lê o estado por um store pequeno com `useSyncExternalStore`, como o editor da mesa.
- **Consultas e mutações** em `hooks/forge/queries.ts`: salvar, salvar por cima e mudar visibilidade. Elas invalidam a lista.
- **Estilos:** `styles/forgeEditor.module.scss`.
- **Testes Vitest** (regra pura):
  - leitura e conversão do formato de camadas (`asset:` ↔ `blob:`, recusa de `data:`);
  - recorte de imagem dentro da caixa (`coverCrop`) e conta do recorte do documento.
- **E2E:** nenhum novo obrigatório.
- **`CLAUDE.md` do web:** ganha uma seção "Forja: modelos e editor" no fim.

## Respostas da revisão (escolhas minhas, marcadas para o dono conferir)

1. **As fotos enviadas que só o arquivo de camadas usa seriam apagadas pela limpeza de 24 h.** Entra a coluna `design_asset_ids`, preenchida pela API a partir do `design` e considerada na limpeza.
2. **Mostrar ou esconder avisa os jogadores na hora** pelo `live.Hub` da mesa ativa, para o jogador na mesa não precisar recarregar.
3. **Duas abas com o mesmo documento:** conflito `409` com escolha, como as fichas e a mesa já fazem, em vez de a última gravação vencer calada.
4. **A imagem final é WebP** no tamanho do documento, com PNG no Safari. Passar do limite é erro claro, sem diminuir sozinho.
5. **Rascunhos contam no limite de 200;** salvar por cima não conta.
6. **Nomes fixos dos arquivos em `public/forge/`,** porque os documentos salvos guardam o caminho.

## O que fica para quem constrói

- O desenho exato de cada controle no estilo da mesa (botões, abas e campos do painel), desde que use os componentes que já existem: `IconButton`, `OptionsMenu`, `Tooltip`, `NumberField`, `Select`.
- O recorte final de cada retrato, se o `PORTRAIT` do protótipo não servir para algum.
- A ordem das propriedades no painel e os textos de ajuda das ferramentas, mantendo os nomes de ação do protótipo.
