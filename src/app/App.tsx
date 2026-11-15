import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { RouterProvider } from "react-router/dom";
import { Toaster } from "@/components/Toaster";
import { TooltipProvider } from "@/components/Tooltip";
import { ApiError } from "@/lib/api/http";
import { getSession, onSessionChange } from "@/lib/session/store";
import { router } from "./router";

const MAX_RETRIES = 2;

function shouldRetry(failures: number, error: unknown) {
  const clientError = error instanceof ApiError && error.status >= 400 && error.status < 500;
  return !clientError && failures < MAX_RETRIES;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: shouldRetry },
  },
});

let signedInAs = getSession()?.profile.id;

onSessionChange(() => {
  const current = getSession()?.profile.id;
  if (current !== signedInAs) {
    signedInAs = current;
    queryClient.clear();
  }
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <RouterProvider router={router} />
          <Toaster />
        </TooltipProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
