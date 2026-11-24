import { useIsFetching } from "@tanstack/react-query";
import { useEffect, useState } from "react";

const LINGER_MS = 400;

export function useLoadingGate() {
  const loading =
    useIsFetching({
      predicate: ({ state }) => state.status === "pending" && state.fetchStatus === "fetching",
    }) > 0;
  const [lingering, setLingering] = useState(false);

  if (loading && !lingering) setLingering(true);

  useEffect(() => {
    if (loading || !lingering) return;
    const timer = window.setTimeout(() => setLingering(false), LINGER_MS);
    return () => window.clearTimeout(timer);
  }, [loading, lingering]);

  return loading || lingering;
}
