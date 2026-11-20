# Logos oficiais de login social

Esta pasta guarda **só arquivos baixados dos sites oficiais**, sem nenhuma edição
(nem cor, nem recorte, nem proporção). Os botões de login e a tela de
Configurações procuram os logos aqui automaticamente: basta pôr o arquivo com um
dos nomes abaixo e o logo aparece. Sem o arquivo, o botão mostra só o texto.

| Arquivo                                 | O que é                                                      | De onde baixar                                                                                                                                                                 |
| --------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `google-g.svg` (ou `.png`)              | O "G" padrão do Google, nas cores oficiais                   | Diretrizes "Sign in with Google": https://developers.google.com/identity/branding-guidelines (pacote "Download sign in button assets"; use o "G" padrão, sem o botão em volta) |
| `discord-symbol-white.svg`              | O símbolo do Discord (Clyde) em branco, para o botão Blurple | Kit de marca do Discord: https://discord.com/branding ("Symbol" › branco)                                                                                                      |
| `discord-symbol-blurple.svg` (opcional) | O símbolo em Blurple, para fundos claros                     | Mesmo kit, variante Blurple                                                                                                                                                    |

O componente aceita qualquer arquivo cujo nome comece com `google` ou `discord`
(o branco do Discord tem preferência no botão). Depois de pôr os arquivos, rode
`npm run check` e confira as telas de entrada, cadastro, convite e Configurações.

## Regras seguidas pelos botões (`OAuthButtons.tsx`)

- **Google:** texto aprovado em português ("Continuar com o Google"), tema claro
  (fundo `#FFFFFF`, contorno 1px `#747775`, texto `#1F1F1F`), fonte Roboto Medium
  14/20px, 40px de altura, 12px de margem, 10px entre o "G" (20px) e o texto, logo
  sem alteração e sempre nas cores padrão.
- **Discord:** símbolo oficial sem alteração em branco sobre Blurple `#5865F2`, texto
  branco, nome escrito "Discord", sem sugerir parceria.
- **Igualdade:** os dois botões têm o mesmo tamanho, formato e destaque.
