import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { readFromState, returnPathAfterSignIn } from "@/features/auth/returnPath";
import { env } from "@/lib/env";
import { useSession } from "@/lib/session/store";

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
