import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/http";
import { getSession, onSessionChange } from "@/lib/session/store";

const MAX_RETRIES = 2;

function shouldRetry(failures: number, error: unknown) {
  const clientError = error instanceof ApiError && error.status >= 400 && error.status < 500;
  return !clientError && failures < MAX_RETRIES;
}

export const queryClient = new QueryClient({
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
