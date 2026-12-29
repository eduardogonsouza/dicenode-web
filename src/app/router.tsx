import { createBrowserRouter } from "react-router";
import { LoadingScreen } from "@/components/LoadingScreen";
import { OAuthCallbackPage } from "@/screens/OAuthCallback";
import { UpdatePasswordPage } from "@/screens/UpdatePassword";
import { VerifyEmailPage } from "@/screens/VerifyEmail";
import { ArchivePage } from "@/screens/Archive";
import { CampaignPage } from "@/screens/Campaign";
import { CampaignsPage } from "@/screens/Campaigns";
import { MembersPage } from "@/screens/Members";
import { ForgePage } from "@/screens/Forge";
import { ProfileEditRedirect, ProfilePage } from "@/screens/Profile";
import { CatalogPage } from "@/screens/Catalog";
import { HomebrewPage } from "@/screens/Homebrew";
import { CharacterSheetPage } from "@/screens/CharacterSheet";
import { CharactersPage } from "@/screens/Characters";
import { WizardPage } from "@/screens/Wizard";
import { InvitePage } from "@/screens/Invite";
import { LandingPage } from "@/screens/Landing";
import { SettingsPage } from "@/screens/Settings";
import { AppShell } from "@/screens/AppShell";
import { TrashPage } from "@/screens/Trash";
import { RedirectIfSignedIn, RequireAuth, RequireRemote } from "./guards";
import { NotFoundPage, RouteError, RouteFallback } from "./RoutePages";

const WIDE = { wide: true };

function legalRoute(path: string, page: "AboutPage" | "TermsPage" | "PrivacyPage" | "CreditsPage") {
  return {
    path,
    HydrateFallback: () => <RouteFallback label="Abrindo…" />,
    lazy: async () => ({ Component: (await import("@/screens/Legal"))[page] }),
  };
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
      legalRoute("/sobre", "AboutPage"),
      legalRoute("/termos", "TermsPage"),
      legalRoute("/privacidade", "PrivacyPage"),
      legalRoute("/creditos", "CreditsPage"),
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
          { path: "/auth/update-password", element: <UpdatePasswordPage /> },
          { path: "/auth/verify", element: <VerifyEmailPage /> },
          { path: "/auth/callback", element: <OAuthCallbackPage /> },
          { path: "/convite/:token", element: <InvitePage /> },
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
            element: (
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            ),
            children: [
              { path: "/campanhas", element: <CampaignsPage />, handle: WIDE },
              { path: "/campanhas/:campaignId", element: <CampaignPage />, handle: WIDE },
              { path: "/campanhas/:campaignId/membros", element: <MembersPage />, handle: WIDE },
              { path: "/campanhas/:campaignId/forja", element: <ForgePage />, handle: WIDE },
              {
                path: "/campanhas/:campaignId/forja/modelos",
                handle: WIDE,
                HydrateFallback: () => <RouteFallback label="Abrindo os modelos…" />,
                lazy: async () => ({
                  Component: (await import("@/screens/Forge/Templates")).ForgeTemplatesPage,
                }),
              },
              { path: "/arquivo", element: <ArchivePage view="creatures" />, handle: WIDE },
              { path: "/arquivo/objetos", element: <ArchivePage view="objects" />, handle: WIDE },
              {
                path: "/arquivo/objetos/:entryKey",
                element: <ArchivePage view="objects" />,
                handle: WIDE,
              },
              {
                path: "/arquivo/:entryKey",
                element: <ArchivePage view="creatures" />,
                handle: WIDE,
              },
              { path: "/fichas", element: <CharactersPage />, handle: WIDE },
              { path: "/fichas/nova", element: <WizardPage />, handle: WIDE },
              { path: "/fichas/:characterId", element: <CharacterSheetPage />, handle: WIDE },
              { path: "/catalogo", element: <CatalogPage />, handle: WIDE },
              { path: "/catalogo/:kindPath", element: <CatalogPage />, handle: WIDE },
              { path: "/catalogo/:kindPath/:slug", element: <CatalogPage />, handle: WIDE },
              { path: "/homebrew", element: <HomebrewPage />, handle: WIDE },
              { path: "/homebrew/:kindPath", element: <HomebrewPage />, handle: WIDE },
              { path: "/homebrew/:kindPath/:slug", element: <HomebrewPage />, handle: WIDE },
              { path: "/lixeira", element: <TrashPage /> },
              { path: "/perfil", element: <ProfilePage />, handle: WIDE },
              { path: "/perfil/editar", element: <ProfileEditRedirect /> },
              { path: "/perfil/:userId", element: <ProfilePage />, handle: WIDE },
              { path: "/configuracoes", element: <SettingsPage />, handle: WIDE },
              { path: "/configuracoes/:secao", element: <SettingsPage />, handle: WIDE },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
