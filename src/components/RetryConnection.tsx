import { useEffect, useState } from "react";
import { TextButton } from "@/components/TextButton";
import type { LiveConnection } from "@/types/live";

interface RetryConnectionProps {
  connection: LiveConnection;
  onRetry: () => void;
}

function secondsUntil(retryAt: number) {
  return Math.max(0, Math.ceil((retryAt - Date.now()) / 1_000));
}

function Countdown({ retryAt }: { retryAt: number }) {
  const [left, setLeft] = useState(() => secondsUntil(retryAt));
  useEffect(() => {
    const timer = setInterval(() => setLeft(secondsUntil(retryAt)), 1_000);
    return () => clearInterval(timer);
  }, [retryAt]);
  return left > 0 && <span aria-hidden="true">Nova tentativa em {left} s.</span>;
}

export function RetryConnection({ connection, onRetry }: RetryConnectionProps) {
  const { status, retryAt } = connection;
  if (status !== "offline" && status !== "denied") {
    return null;
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      {retryAt !== null && <Countdown key={retryAt} retryAt={retryAt} />}
      <TextButton onClick={onRetry}>Tentar agora</TextButton>
    </span>
  );
}
