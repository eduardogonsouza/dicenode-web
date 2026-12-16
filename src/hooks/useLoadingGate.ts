import { useIsFetching } from "@tanstack/react-query";
import { useEffect, useState } from "react";

const LINGER_MS = 400;

export function useLoadingGate(page: string) {
  const loading =
    useIsFetching({
      predicate: ({ state }) =>
        state.status === "pending" &&
        state.fetchStatus === "fetching" &&
        state.fetchFailureCount === 0,
    }) > 0;
  const [lingering, setLingering] = useState(false);
  const [openedPage, setOpenedPage] = useState<string | null>(null);

  if (loading && !lingering) setLingering(true);

  useEffect(() => {
    if (loading || !lingering) return;
    const timer = window.setTimeout(() => {
      setLingering(false);
      setOpenedPage(page);
    }, LINGER_MS);
    return () => window.clearTimeout(timer);
  }, [loading, lingering, page]);

  return (loading || lingering) && openedPage !== page;
}
