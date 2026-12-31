import type { ReactElement } from "react";
import { createBrowserRouter, redirectDocument } from "react-router";
import { LoadingScreen } from "@/components/LoadingScreen";
import { LandingPage } from "@/screens/Landing";
import { RedirectIfSignedIn, RequireAuth, RequireRemote } from "./guards";
import { NotFoundPage, RouteError, RouteFallback } from "./RoutePages";

const WIDE = { wide: true };

type LegalPage = "TermsPage" | "PrivacyPage" | "CreditsPage" | "SurvivalLicensePage";

function legalRoute(path: string, page: LegalPage) {
  return {
    path,
    HydrateFallback: () => <RouteFallback label="Abrindo…" />,
    lazy: async () => ({ Component: (await import("@/screens/Legal"))[page] }),
  };
}

type SignedInScreens = typeof import("./signedInScreens");

function signedIn(render: (screens: SignedInScreens) => ReactElement) {
  return async () => ({ element: render(await import("./signedInScreens")) });
}

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      {
        path: "/",
        element: (
          <RedirectIfSignedIn>
            <LandingPage />
          </RedirectIfSignedIn>
        ),
      },
      {
        path: "/guest",
        HydrateFallback: () => <RouteFallback label="Abrindo a mesa rápida…" />,
        lazy: async () => {
          const page = await import("@/screens/GuestTabletop");
          return { loader: page.loadGuestTabletop, Component: page.GuestTabletopPage };
        },
      },
      {
        path: "/guest/jogadores",
        HydrateFallback: () => <RouteFallback label="Abrindo a tela dos jogadores…" />,
        lazy: async () => {
          const page = await import("@/screens/Players");
          return { Component: page.GuestPlayersPage };
        },
      },
      { path: "/carregando", element: <LoadingScreen /> },
      { path: "/sobre", loader: () => redirectDocument("/sobre") },
      legalRoute("/termos", "TermsPage"),
      legalRoute("/privacidade", "PrivacyPage"),
      legalRoute("/creditos", "CreditsPage"),
      legalRoute("/licencas/sobrevivencia-zumbi", "SurvivalLicensePage"),
      {
        element: <RequireRemote />,
        children: [
          {
            path: "/auth/cadastro",
            element: (
              <RedirectIfSignedIn>
                <LandingPage initialForm="create" />
              </RedirectIfSignedIn>
            ),
          },
          { path: "/auth/esqueci", element: <LandingPage initialForm="forgot" /> },
          {
            path: "/auth/update-password",
            HydrateFallback: () => <RouteFallback label="Abrindo…" />,
            lazy: async () => ({
              Component: (await import("@/screens/UpdatePassword")).UpdatePasswordPage,
            }),
          },
          {
            path: "/auth/verify",
            HydrateFallback: () => <RouteFallback label="Abrindo…" />,
            lazy: async () => ({
              Component: (await import("@/screens/VerifyEmail")).VerifyEmailPage,
            }),
          },
          {
            path: "/auth/callback",
            HydrateFallback: () => <RouteFallback label="Abrindo…" />,
            lazy: async () => ({
              Component: (await import("@/screens/OAuthCallback")).OAuthCallbackPage,
            }),
          },
          {
            path: "/convite/:token",
            HydrateFallback: () => <RouteFallback label="Abrindo o convite…" />,
            lazy: async () => ({ Component: (await import("@/screens/Invite")).InvitePage }),
          },
          {
            path: "/mesa/:tabletopId",
            HydrateFallback: () => <RouteFallback label="Abrindo a mesa…" />,
            lazy: async () => {
              const page = await import("@/screens/CloudTabletop");
              return {
                loader: page.loadCloudTabletop,
                Component: page.CloudTabletopPage,
                ErrorBoundary: page.CloudTabletopError,
              };
            },
          },
          {
            path: "/mesa/:tabletopId/jogadores",
            HydrateFallback: () => <RouteFallback label="Abrindo a tela dos jogadores…" />,
            lazy: async () => {
              const page = await import("@/screens/Players");
              return {
                Component: () => (
                  <RequireAuth>
                    <page.CloudPlayersPage />
                  </RequireAuth>
                ),
              };
            },
          },
          {
            path: "/campanhas/:campaignId/forja/editor/:documentId?",
            HydrateFallback: () => <RouteFallback label="Abrindo o editor…" />,
            lazy: async () => {
              const page = await import("@/screens/ForgeEditor");
              return {
                Component: () => (
                  <RequireAuth>
                    <page.ForgeEditorPage />
                  </RequireAuth>
                ),
              };
            },
          },
          {
            HydrateFallback: () => <RouteFallback label="Abrindo…" />,
            lazy: signedIn(({ AppShell }) => (
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            )),
            children: [
              {
                path: "/campanhas",
                lazy: signedIn(({ CampaignsPage }) => <CampaignsPage />),
                handle: WIDE,
              },
              {
                path: "/campanhas/nova",
                lazy: signedIn(({ NewCampaignPage }) => <NewCampaignPage />),
                handle: WIDE,
              },
              {
                path: "/campanhas/:campaignId",
                lazy: signedIn(({ CampaignPage }) => <CampaignPage />),
                handle: WIDE,
              },
              {
                path: "/campanhas/:campaignId/membros",
                lazy: signedIn(({ MembersPage }) => <MembersPage />),
                handle: WIDE,
              },
              {
                path: "/campanhas/:campaignId/forja",
                lazy: signedIn(({ ForgePage }) => <ForgePage />),
                handle: WIDE,
              },
              {
                path: "/campanhas/:campaignId/forja/modelos",
                handle: WIDE,
                HydrateFallback: () => <RouteFallback label="Abrindo os modelos…" />,
                lazy: async () => ({
                  Component: (await import("@/screens/Forge/Templates")).ForgeTemplatesPage,
                }),
              },
              {
                path: "/arquivo",
                lazy: signedIn(({ ArchivePage }) => <ArchivePage view="creatures" />),
                handle: WIDE,
              },
              {
                path: "/arquivo/objetos",
                lazy: signedIn(({ ArchivePage }) => <ArchivePage view="objects" />),
                handle: WIDE,
              },
              {
                path: "/arquivo/objetos/:entryKey",
                lazy: signedIn(({ ArchivePage }) => <ArchivePage view="objects" />),
                handle: WIDE,
              },
              {
                path: "/arquivo/:entryKey",
                lazy: signedIn(({ ArchivePage }) => <ArchivePage view="creatures" />),
                handle: WIDE,
              },
              {
                path: "/fichas",
                lazy: signedIn(({ CharactersPage }) => <CharactersPage />),
                handle: WIDE,
              },
              {
                path: "/fichas/nova",
                lazy: signedIn(({ WizardPage }) => <WizardPage />),
                handle: WIDE,
              },
              {
                path: "/fichas/:characterId",
                lazy: signedIn(({ CharacterSheetPage }) => <CharacterSheetPage />),
                handle: WIDE,
              },
              {
                path: "/catalogo",
                lazy: signedIn(({ CatalogPage }) => <CatalogPage />),
                handle: WIDE,
              },
              {
                path: "/catalogo/:kindPath",
                lazy: signedIn(({ CatalogPage }) => <CatalogPage />),
                handle: WIDE,
              },
              {
                path: "/catalogo/:kindPath/:slug",
                lazy: signedIn(({ CatalogPage }) => <CatalogPage />),
                handle: WIDE,
              },
              {
                path: "/homebrew",
                lazy: signedIn(({ HomebrewPage }) => <HomebrewPage />),
                handle: WIDE,
              },
              {
                path: "/homebrew/:kindPath",
                lazy: signedIn(({ HomebrewPage }) => <HomebrewPage />),
                handle: WIDE,
              },
              {
                path: "/homebrew/:kindPath/:slug",
                lazy: signedIn(({ HomebrewPage }) => <HomebrewPage />),
                handle: WIDE,
              },
              { path: "/lixeira", lazy: signedIn(({ TrashPage }) => <TrashPage />) },
              {
                path: "/perfil",
                lazy: signedIn(({ ProfilePage }) => <ProfilePage />),
                handle: WIDE,
              },
              {
                path: "/perfil/editar",
                lazy: signedIn(({ ProfileEditRedirect }) => <ProfileEditRedirect />),
              },
              {
                path: "/perfil/:userId",
                lazy: signedIn(({ ProfilePage }) => <ProfilePage />),
                handle: WIDE,
              },
              {
                path: "/configuracoes",
                lazy: signedIn(({ SettingsPage }) => <SettingsPage />),
                handle: WIDE,
              },
              {
                path: "/configuracoes/:secao",
                lazy: signedIn(({ SettingsPage }) => <SettingsPage />),
                handle: WIDE,
              },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
