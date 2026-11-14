# Campanha como lugar de tudo + homebrew da campanha

Pedido do dono em 2026-11-13 ("ideia 3" mais o homebrew da campanha). Toca `dicenode-api` e `dicenode-web`.

## Problema

Fichas e criaturas ficam soltas na conta, e a campanha é só uma pasta com mesa e membros. O jogador pode criar uma criatura achando que é a ficha, e o mestre pode criar uma ficha quando queria uma criatura.

## Decisões

1. **A pasta da campanha ganha abas, que mudam conforme o papel.**
   - Jogador: **Meu agente · Mesa · Grupo · Homebrew**.
   - Mestre: **Mesa · Agentes do grupo · Bestiário · Homebrew · Membros e convites**.
   - Endereço: `/campanhas/:id/:parte`. Sem parte, o jogador cai em "Meu agente" e o mestre em "Mesa".
2. **O convite aceito leva a `/campanhas/:id/meu-agente`.**
3. **Meu agente.**
   - Se o jogador tem um agente nesta campanha, a aba mostra esse agente e o link para a ficha.
   - Se não tem, oferece "Criar agente", que abre o assistente já com a campanha escolhida, e "Trazer um agente meu", que liga a esta campanha um agente que ainda não está em nenhuma.
4. **Grupo / Agentes do grupo.**
   - Mostra os agentes da campanha. O jogador só lê; o mestre abre e edita, como já acontece hoje.
   - Os membros aparecem no Grupo do jogador.
5. **Bestiário da campanha (só o mestre).**
   - **"Trazer da coleção":** liga uma criatura da coleção pessoal (`/arquivo`).
   - **Criatura ligada:** é a mesma da coleção, então editar na coleção muda ela aqui também.
   - **"Editar só nesta campanha":** copia a criatura e o token para a campanha e desfaz a ligação. A partir daí, edições na campanha não tocam a coleção nem outras campanhas.
   - **"Nova criatura":** cria a criatura direto na campanha, sem passar pela coleção.
   - **"Tirar da campanha":** desliga a criatura ligada; a cópia da campanha é apagada.
6. **A coleção pessoal (`/arquivo`) não mostra o que é só da campanha.**
7. **A biblioteca da mesa da nuvem** mostra a coleção e também as criaturas que são só daquela campanha, com a etiqueta "Campanha".
8. **Homebrew da campanha.**
   - Só o mestre cria, edita e apaga. Todos os membros veem.
   - Tipos: arma, item (geral, proteção, munição, amaldiçoado), poder e ritual.
   - Entram nas gavetas da ficha de todo agente da campanha, com a etiqueta "Campanha". Mestre e jogador põem nas fichas pelas gavetas.
   - Apagar um homebrew não quebra a ficha, porque a ficha guarda nome e texto da referência.
9. **Imagens dentro da campanha:** qualquer membro pode pedir o link assinado de uma imagem que pertença a um membro da mesma campanha. É isso que permite ver retratos no Grupo e criaturas de outro mestre.
10. **Objetos da biblioteca por campanha**, com as mesmas regras das criaturas: trazer da coleção (ligado), "Editar só nesta campanha" (cópia), "Novo objeto" e "Tirar da campanha". O Bestiário da campanha tem as abas "Criaturas e tokens" e "Objetos", como o Arquivo.
11. **Imagem no homebrew:** campo "Imagem" no criar e editar; a imagem vai junto quando o homebrew é posto na ficha. Na ficha de um agente de campanha, toda imagem é assinada pela campanha, então o jogador vê a imagem que o mestre enviou.

## Fora deste trabalho

- Segundo mestre editando a cópia feita por outro mestre (a API grava pelo dono). Guardado no PRODUCT.md, item 11 do roadmap.
- Mesa rápida: continua como hoje.
