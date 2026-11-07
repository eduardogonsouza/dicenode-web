# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

O mestre de RPG, que prepara e conduz a sessão. A sessão acontece de dois jeitos: presencial, com o mestre num notebook e os jogadores olhando a tela dos jogadores numa TV ou segunda janela na mesma sala; ou online, com cada jogador abrindo a mesa no próprio navegador e a voz numa chamada à parte. Os jogadores também usam o produto: veem a cena projetada, acompanham rolagens e mantêm as próprias fichas.

## Product Purpose

O DiceNode é uma mesa virtual. O mestre monta cenas (mapa, grade, tokens, objetos, névoa de guerra, portas, desenhos, áreas de efeito, trilha sonora), conduz o combate (iniciativa, PV e recursos de cada token, rolagens) e decide o que os jogadores enxergam. Sucesso é o mestre passar a sessão inteira dentro da ferramenta sem perder o ritmo da mesa, e os jogadores verem exatamente o que ele quis mostrar, no momento em que ele quis.

## Positioning

É feito para Ordem Paranormal primeiro: fichas de agente com as regras do sistema (NEX, PE, Sanidade, PD do Sobrevivendo ao Horror), wizard de criação a partir do catálogo oficial, bestiário com ataques roláveis e o dossiê da criatura aberto dentro da mesa. A mesa em si serve a qualquer sistema. O mestre separa o que prepara (bestiário, biblioteca de tokens e objetos, campanhas) do que mostra ao vivo, e a tela dos jogadores só recebe o que ele liberou.

## Operating Context

- Sessões longas, normalmente à noite. O mestre alterna o tempo todo entre a mesa e as fichas.
- Uma segunda tela (TV, monitor ou outra janela) mostra a visão dos jogadores. Online, a mesma visão chega pela internet.
- Modo convidado: uma mesa local, offline, sem conta.
- Com conta: campanhas com membros e convites, biblioteca da conta e sincronização com o servidor.

## Capabilities and Constraints

- Telas: desktop é o principal; tablet e celular precisam funcionar, inclusive para conduzir a mesa.
- Idioma: pt-BR.
- Backend próprio em Go (`dicenode-api`); o modo convidado funciona sem rede.
- Limites da mesa: 1000 tokens por cena, 200 cenas por mesa.
- Ainda não existe: sistema de paredes e linha de visão, áudio enviado aos jogadores, outros sistemas de RPG com ficha pronta.

## Brand Commitments

- Nome: DiceNode (o backend é `dicenode-api`, este front é `dicenode-web`).
- **Tema escuro, obrigatório**, por decisão do usuário.
- Ordem Paranormal e Ordo Realitas são marcas de terceiros (Cellbit / Jambô): o produto não usa os logotipos nem a identidade visual oficial.

## Evidence on Hand

- Não há depoimentos, clientes, números de uso nem imagens oficiais. Nada disso pode ser inventado.
- O catálogo de regras de Ordem (origens, classes, poderes, trilhas, patentes, NEX) existe no seed do backend.
- O app antigo (`Things-of-the-mester`) serve só de referência de funcionalidade. O visual dele é anti-referência.

## Product Principles

1. O mestre nunca espera a ferramenta: arrastar, revelar névoa e trocar de cena acontecem na hora.
2. O que está "no ar" para os jogadores é sempre inequívoco para o mestre.
3. A preparação fica fora da mesa ao vivo; durante a sessão, só aparece o que a cena pede.
4. Ordem Paranormal é cidadã de primeira classe, sem trancar a mesa a um sistema só.
