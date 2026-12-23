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

it("troca por :id a parte do caminho que identifica alguém", () => {
  const path = "/mesa/0b0e8a52-7a0e-4a35-9d3a-3f5a5c1f2b11/jogadores";
  expect(describeCrash(crash("x"), path).path).toBe("/mesa/:id/jogadores");
  expect(describeCrash(crash("x"), "/convite/Ab3dEf").path).toBe("/convite/:id");
});

it("guarda da pilha só as linhas de código", () => {
  const stack = "TypeError: ficha da Ana\n    at abrir (https://x.app/assets/index-a1.js:10:20)";
  expect(describeCrash(crash("x", stack), "/").stack).toBe(
    "    at abrir (https://x.app/assets/index-a1.js:10:20)",
  );
});
