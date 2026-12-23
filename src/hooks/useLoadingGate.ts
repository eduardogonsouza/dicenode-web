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
  const [firstPage] = useState(page);
  const [lingering, setLingering] = useState(false);
  const [opened, setOpened] = useState(false);

  if (loading && !lingering) setLingering(true);
  if (page !== firstPage && !opened) setOpened(true);

  useEffect(() => {
    if (loading || !lingering) return;
    const timer = window.setTimeout(() => {
      setLingering(false);
      setOpened(true);
    }, LINGER_MS);
    return () => window.clearTimeout(timer);
  }, [loading, lingering]);

  return (loading || lingering) && !opened;
}
