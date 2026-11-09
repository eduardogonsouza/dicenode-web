import { createBrowserRouter } from "react-router";
import { ForgotPasswordPage } from "@/features/auth/pages/ForgotPasswordPage";
import { OAuthCallbackPage } from "@/features/auth/pages/OAuthCallbackPage";
import { SignUpPage } from "@/features/auth/pages/SignUpPage";
import { UpdatePasswordPage } from "@/features/auth/pages/UpdatePasswordPage";
import { VerifyEmailPage } from "@/features/auth/pages/VerifyEmailPage";
import { CampaignsPage } from "@/features/campaigns/CampaignsPage";
import { InvitePage } from "@/features/invites/InvitePage";
import { LandingPage } from "@/features/landing/LandingPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { AppShell } from "@/features/shell/AppShell";
import { TrashPage } from "@/features/trash/TrashPage";
import { RedirectIfSignedIn, RequireAuth, RequireRemote } from "./guards";
import { NotFoundPage } from "./NotFoundPage";

export const router = createBrowserRouter([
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
    HydrateFallback: () => null,
    lazy: async () => {
      const page = await import("@/features/tabletop/editor/GuestTabletopPage");
      return { loader: page.loadGuestTabletop, Component: page.GuestTabletopPage };
    },
  },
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
        element: (
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        ),
        children: [
          { path: "/campanhas", element: <CampaignsPage /> },
          { path: "/campanhas/:campaignId", element: <CampaignsPage /> },
          { path: "/lixeira", element: <TrashPage /> },
          { path: "/configuracoes", element: <SettingsPage /> },
        ],
      },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
]);
