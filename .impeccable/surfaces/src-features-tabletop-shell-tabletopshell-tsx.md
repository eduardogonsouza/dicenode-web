---
version: 1
slug: "src-features-tabletop-shell-tabletopshell-tsx"
primary_target: "src/features/tabletop/shell/TabletopShell.tsx"
related_targets: ["src/app/App.tsx"]
---

# Mesa do mestre

Scope: o editor da mesa (desktop, tablet e celular). Mode: Operate.
Audience: o mestre conduzindo a sessão, presencial ou online, por horas, à noite. Job: montar e conduzir a cena e decidir o que os jogadores veem.
Constraints: tema escuro; sem imagens geradas (code-first); dados de exemplo rotulados.
Memorable moment: pôr uma cena no ar — a faixa vermelha corre até a aba e o mapa ganha a etiqueta "No ar".
Unresolved: a tela dos jogadores e o monitor flutuante ganham forma na fase 9.

## Direction contract

THESIS: a mesa é um dossiê de caso aberto sobre um tampo grafite, com o mapa de plotagem preso na pasta; recusa o editor genérico de painéis cinza flutuando sobre um canvas preto.

OWN-WORLD: tampo grafite neutro em volta (#232427), pastas manila (#d6c194) como abas e moldura, papel pautado (#e8e2d4) nos cartões, tinta de máquina de escrever (Courier Prime), rótulos e números em estêncil (Saira Stencil One), corpo em Libre Franklin. O mapa é uma prancheta escura (#121a1d) com réguas, grade fina e marcas de lápis de cera (giz #e9e3cf, inimigo #e06a52). Vermelho de carimbo (#c0312a) só significa "no ar".

STORY: o mestre entende de relance qual cena os jogadores veem, seleciona um token e lê a ficha no cartão ao lado, troca de cena pelas abas da pasta e põe no ar com um gesto.

FIRST VIEWPORT: 1440×900. Barra superior com marca, caso e campanha, estado de arquivamento, Desfazer e o botão vermelho de pôr no ar à direita. Trilho de ferramentas à esquerda (70px), abas de cena em cima do palco, pasta manila com a prancheta ocupando o centro inteiro, coluna de cartões à direita (310px): ficha do token selecionado, ordem de ação e o monitor "Jogadores veem".

FORM: fusão escolhida pelo usuário — Dossiê de Caso (pick) com o mapa da Mesa de Plotagem (assigned, índice 7 da lista). Seed de579fb9.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
