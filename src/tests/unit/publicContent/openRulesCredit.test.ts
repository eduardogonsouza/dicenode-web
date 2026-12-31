import { expect, test } from "vitest";
import { OPEN_RULES_CHANGES, OPEN_RULES_CREDIT } from "@/publicContent/openRulesCredit";

test("o crédito das regras abertas sai com o texto pedido pela licença", () => {
  expect(OPEN_RULES_CREDIT).toBe(
    [
      'This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC,',
      "available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0",
      "International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.",
    ].join(" "),
  );
  expect(OPEN_RULES_CHANGES).toBe("O conteúdo foi traduzido e adaptado pelo DiceNode.");
});
