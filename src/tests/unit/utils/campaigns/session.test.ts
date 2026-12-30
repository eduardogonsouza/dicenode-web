import { describe, expect, it } from "vitest";
import {
  answersLine,
  sessionLabel,
  toLocalInput,
  upcomingSession,
} from "@/utils/campaigns/session";
import type { CampaignMember } from "@/types/campaigns";

const now = new Date(2026, 11, 22, 10, 0);
const at = (day: number, hours: number, minutes = 0) =>
  new Date(2026, 11, day, hours, minutes).toISOString();

describe("sessionLabel", () => {
  it("usa o nome do dia só quando ele não deixa dúvida", () => {
    expect(sessionLabel(at(22, 20), now)).toBe("Hoje, 20h");
    expect(sessionLabel(at(23, 0), now)).toBe("Amanhã, 0h");
    expect(sessionLabel(at(25, 20, 5), now)).toBe("Sexta, 20h05");
    expect(sessionLabel(at(28, 20), now)).toBe("Segunda, 20h");
    expect(sessionLabel(at(29, 20), now)).toBe("29 de dezembro, 20h");
  });
});

describe("upcomingSession", () => {
  it("fica à vista enquanto a sessão acontece e some depois", () => {
    expect(upcomingSession(at(22, 5), now)).toBe(at(22, 5));
    expect(upcomingSession(at(22, 4), now)).toBeNull();
    expect(upcomingSession(at(22, 11), now)).toBe(at(22, 11));
    expect(upcomingSession(undefined, now)).toBeNull();
  });
});

describe("toLocalInput", () => {
  it("volta ao mesmo instante ao ser lido no fuso do aparelho", () => {
    expect(new Date(toLocalInput(new Date(at(25, 20)))).toISOString()).toBe(at(25, 20));
  });
});

describe("answersLine", () => {
  const players = ["Ana", "Breno", "Caio", "Luíza"].map(
    (displayName) => ({ userId: displayName, displayName }) as CampaignMember,
  );
  const answers = (going: string[], staying: string[] = []) => [
    ...going.map((userId) => ({ userId, going: true })),
    ...staying.map((userId) => ({ userId, going: false })),
  ];

  it("conta quem vai e nomeia quem falta", () => {
    expect(answersLine(players, [])).toBe("Ninguém respondeu ainda.");
    expect(answersLine(players, answers(["Ana", "Breno", "Caio"]))).toBe(
      "3 confirmaram. Falta Luíza.",
    );
    expect(answersLine(players, answers(["Ana"], ["Breno"]))).toBe(
      "1 confirmou. Breno não vai. Faltam Caio e Luíza.",
    );
    expect(answersLine(players, answers(["Ana"]))).toBe("1 confirmou. Faltam 3 pessoas.");
    expect(answersLine(players, answers(["Ana", "Breno", "Caio", "Luíza"]))).toBe(
      "Todo mundo confirmou.",
    );
  });

  it("não conta a resposta de quem não joga", () => {
    expect(answersLine(players, answers(["mestre"]))).toBe("Ninguém respondeu ainda.");
  });
});
