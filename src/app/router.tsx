import { createBrowserRouter } from "react-router";
import { EntryPage } from "@/features/auth/pages/EntryPage";
import { ForgotPasswordPage } from "@/features/auth/pages/ForgotPasswordPage";
import { OAuthCallbackPage } from "@/features/auth/pages/OAuthCallbackPage";
import { SignedInPage } from "@/features/auth/pages/SignedInPage";
import { SignUpPage } from "@/features/auth/pages/SignUpPage";
import { UpdatePasswordPage } from "@/features/auth/pages/UpdatePasswordPage";
import { VerifyEmailPage } from "@/features/auth/pages/VerifyEmailPage";
import { RedirectIfSignedIn, RequireAuth, RequireRemote } from "./guards";
import { NotFoundPage } from "./NotFoundPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: (
      <RedirectIfSignedIn>
        <EntryPage />
      </RedirectIfSignedIn>
    ),
  },
  {
    path: "/guest",
    HydrateFallback: () => null,
    lazy: async () => ({
      Component: (await import("@/features/tabletop/shell/TabletopShell")).TabletopShell,
    }),
  },
  {
    path: "/auth",
    element: <RequireRemote />,
    children: [
      {
        path: "cadastro",
        element: (
          <RedirectIfSignedIn>
            <SignUpPage />
          </RedirectIfSignedIn>
        ),
      },
      { path: "esqueci", element: <ForgotPasswordPage /> },
      { path: "update-password", element: <UpdatePasswordPage /> },
      { path: "verify", element: <VerifyEmailPage /> },
      { path: "callback", element: <OAuthCallbackPage /> },
    ],
  },
  {
    path: "/campanhas",
    element: (
      <RequireAuth>
        <SignedInPage />
      </RequireAuth>
    ),
  },
  { path: "*", element: <NotFoundPage /> },
]);
