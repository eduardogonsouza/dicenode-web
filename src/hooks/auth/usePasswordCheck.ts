import { useState, type FormEvent } from "react";
import { describePasswordProblem } from "@/utils/auth/password";

export function usePasswordCheck(field: string) {
  const [problem, setProblem] = useState<string | null>(null);

  const check = (event: FormEvent<HTMLFormElement>) => {
    const form = new FormData(event.currentTarget);
    const found = describePasswordProblem(
      String(form.get(field) ?? ""),
      String(form.get("confirmation") ?? ""),
    );
    setProblem(found);
    if (found) {
      event.preventDefault();
    }
  };

  return { problem, check };
}
