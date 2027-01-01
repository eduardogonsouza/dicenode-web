import { expect, it } from "vitest";
import { describeCrash } from "@/utils/errors/describeCrash";

function crash(message: string, stack = "") {
  const error = new TypeError(message);
  error.stack = stack;
  return error;
}

it("tira do relato o texto da pessoa, o e-mail, os códigos e a busca do endereço", () => {
  const { message } = describeCrash(
    crash(
      'Unexpected token, "ficha da Ana" em ana@exemplo.com https://x.app/a?token=abc 0b0e8a52-7a0e-4a35-9d3a-3f5a5c1f2b11',
    ),
    "/",
  );
  expect(message).toBe("TypeError: Unexpected token, “…” em (e-mail) https://x.app/a (id)");
});
