import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { readFromState, returnPathAfterSignIn } from "@/utils/auth/returnPath";
import { env } from "@/utils/env";
import { useSession } from "@/utils/session/store";

interface GuardProps {
  children: ReactNode;
}

export function RequireAuth({ children }: GuardProps) {
  const session = useSession();
  const location = useLocation();
  if (!session) {
    return <Navigate to="/" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return children;
}

export function RedirectIfSignedIn({ children }: GuardProps) {
  const session = useSession();
  const location = useLocation();
  if (session) {
    return <Navigate to={returnPathAfterSignIn(readFromState(location.state))} replace />;
  }
  return children;
}

export function RequireRemote() {
  return env.remoteEnabled ? <Outlet /> : <Navigate to="/" replace />;
}
