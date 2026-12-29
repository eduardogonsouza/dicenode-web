import { useEffect } from "react";
import { useRouteError } from "react-router";
import { reportCrash } from "@/api/clientErrors";

export function useCrashReport() {
  const error = useRouteError();
  useEffect(() => reportCrash(error), [error]);
  return error;
}
