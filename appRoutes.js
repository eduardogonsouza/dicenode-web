const APP_ROUTES =
  /^\/(auth|campanhas|arquivo|fichas|catalogo|homebrew|lixeira|perfil|configuracoes|mesa|convite|carregando|guest\/jogadores)(\/|$)/;

export const isAppRoute = (path) => APP_ROUTES.test(path);
