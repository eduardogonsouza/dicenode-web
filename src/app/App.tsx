import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { RouterProvider } from "react-router/dom";
import { Toaster } from "@/components/Toaster";
import { TooltipProvider } from "@/components/Tooltip";
import { ApiError } from "@/api/http";
import { onChangeInOtherTab } from "@/utils/archive/otherTabs";
import { getSession, onSessionChange } from "@/utils/session/store";
import { useMotionMode } from "@/utils/shell/motion";
import { router } from "./router";

const MAX_RETRIES = 2;
const AUTO_REFRESH_MS = 30_000;

function shouldRetry(failures: number, error: unknown) {
  const clientError = error instanceof ApiError && error.status >= 400 && error.status < 500;
  return !clientError && failures < MAX_RETRIES;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, refetchInterval: AUTO_REFRESH_MS, retry: shouldRetry },
  },
});

onChangeInOtherTab(
  () =>
    void queryClient.invalidateQueries({
      queryKey: ["archive"],
      refetchType: document.hidden ? "none" : "active",
    }),
);

let signedInAs = getSession()?.profile.id;

onSessionChange(() => {
  const current = getSession()?.profile.id;
  if (current !== signedInAs) {
    signedInAs = current;
    queryClient.clear();
  }
});

export function App() {
  const motion = useMotionMode();
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion={motion === "always" ? "always" : "user"}>
        <TooltipProvider>
          <RouterProvider router={router} />
          <Toaster />
        </TooltipProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
