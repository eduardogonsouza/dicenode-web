import { createBrowserRouter } from "react-router";
import { ForgotPasswordPage } from "@/features/auth/pages/ForgotPasswordPage";
import { OAuthCallbackPage } from "@/features/auth/pages/OAuthCallbackPage";
import { SignUpPage } from "@/features/auth/pages/SignUpPage";
import { UpdatePasswordPage } from "@/features/auth/pages/UpdatePasswordPage";
import { VerifyEmailPage } from "@/features/auth/pages/VerifyEmailPage";
import { ArchivePage } from "@/features/archive/ArchivePage";
import { CampaignPage } from "@/features/campaigns/CampaignPage";
import { CampaignsPage } from "@/features/campaigns/CampaignsPage";
import { MembersPage } from "@/features/campaigns/MembersPage";
import { CatalogPage } from "@/features/catalog/CatalogPage";
import { CharacterSheetPage } from "@/features/characters/CharacterSheetPage";
import { CharactersPage } from "@/features/characters/CharactersPage";
import { WizardPage } from "@/features/characters/WizardPage";
import { InvitePage } from "@/features/invites/InvitePage";
import { LandingPage } from "@/features/landing/LandingPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { AppShell } from "@/features/shell/AppShell";
import { TrashPage } from "@/features/trash/TrashPage";
import { RedirectIfSignedIn, RequireAuth, RequireRemote } from "./guards";
import { NotFoundPage } from "./NotFoundPage";
import { RouteError } from "./RouteError";
import { RouteFallback } from "./RouteFallback";

const WIDE = { wide: true };

function legalRoute(path: string, page: "AboutPage" | "TermsPage" | "PrivacyPage" | "CreditsPage") {
  return {
    path,
    HydrateFallback: () => <RouteFallback label="Abrindo…" />,
    lazy: async () => ({ Component: (await import("@/features/legal/LegalPages"))[page] }),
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
          const page = await import("@/features/tabletop/editor/GuestTabletopPage");
          return { loader: page.loadGuestTabletop, Component: page.GuestTabletopPage };
        },
      },
      {
        path: "/guest/jogadores",
        HydrateFallback: () => <RouteFallback label="Abrindo a tela dos jogadores…" />,
        lazy: async () => {
          const page = await import("@/features/live/PlayerPages");
          return { Component: page.GuestPlayersPage };
        },
      },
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
                <SignUpPage />
              </RedirectIfSignedIn>
            ),
          },
          { path: "/auth/esqueci", element: <ForgotPasswordPage /> },
          { path: "/auth/update-password", element: <UpdatePasswordPage /> },
          { path: "/auth/verify", element: <VerifyEmailPage /> },
          { path: "/auth/callback", element: <OAuthCallbackPage /> },
          { path: "/convite/:token", element: <InvitePage /> },
          {
            path: "/mesa/:tabletopId",
            HydrateFallback: () => <RouteFallback label="Abrindo a mesa…" />,
            lazy: async () => {
              const page = await import("@/features/cloud/CloudTabletopPage");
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
              const page = await import("@/features/live/PlayerPages");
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
            element: (
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            ),
            children: [
              { path: "/campanhas", element: <CampaignsPage /> },
              { path: "/campanhas/:campaignId", element: <CampaignPage /> },
              { path: "/campanhas/:campaignId/membros", element: <MembersPage /> },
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
              { path: "/fichas/nova", element: <WizardPage /> },
              { path: "/fichas/:characterId", element: <CharacterSheetPage />, handle: WIDE },
              { path: "/catalogo", element: <CatalogPage />, handle: WIDE },
              { path: "/catalogo/:kindPath", element: <CatalogPage />, handle: WIDE },
              { path: "/catalogo/:kindPath/:slug", element: <CatalogPage />, handle: WIDE },
              { path: "/lixeira", element: <TrashPage /> },
              { path: "/configuracoes", element: <SettingsPage /> },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
