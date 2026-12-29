import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSoundRequests } from "@/utils/live/soundFiles";
import { clockOffset, correctionFor, timelineTarget } from "@/utils/sound/sync";
import { audioFate } from "@/utils/tabletop/editor/audioFate";

const DAY = 24 * 60 * 60 * 1_000;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

it("acerta o relógio pela resposta mais rápida", () => {
  const slow = { sentAt: 0, masterAt: 9_000, receivedAt: 2_000 };
  const fast = { sentAt: 3_000, masterAt: 8_050, receivedAt: 3_100 };
  expect(clockOffset([slow, fast])).toBe(5_000);
});

it("corrige pouco atraso mudando a velocidade e muito atraso pulando", () => {
  expect(correctionFor(10, 10.02, 60, false)).toEqual({ type: "none" });
  expect(correctionFor(10, 10.1, 60, false)).toEqual({ type: "rate", rate: 1.025 });
  expect(correctionFor(10, 14, 60, false)).toEqual({ type: "seek" });
  expect(correctionFor(59.98, 0.01, 60, true)).toEqual({ type: "none" });
});

it("sabe em que ponto uma música que repete está e quando a que não repete acabou", () => {
  expect(timelineTarget(0, 130_000, 60, true)).toEqual({ position: 10, over: false });
  expect(timelineTarget(0, 130_000, 60, false)).toEqual({ position: 60, over: true });
});

it("junta os pedaços do som fora de ordem e pede de novo quando o mestre some", async () => {
  const ask = vi.fn();
  const requests = createSoundRequests(ask);
  const arriving = requests.request("som");
  void requests.request("som");
  expect(ask).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(10_000);
  expect(ask).toHaveBeenCalledTimes(2);
  const part = (index: number, text: string) =>
    requests.receive({
      type: "sound-file",
      id: "som",
      index,
      total: 2,
      mime: "audio/webm",
      data: btoa(text),
    });
  part(1, "mundo");
  part(0, "ola-");
  expect(await (await arriving)?.text()).toBe("ola-mundo");
});

it("desiste do som depois de seis pedidos sem resposta", async () => {
  const requests = createSoundRequests(() => undefined);
  const arriving = requests.request("som");
  vi.advanceTimersByTime(70_000);
  expect(await arriving).toBeNull();
});

it("só apaga o arquivo sem uso depois de uma semana, e nunca o que está em uso", () => {
  expect(audioFate({}, true, 0)).toBeNull();
  const orphan = audioFate({}, false, 0);
  expect(orphan).toEqual({ orphanedAt: 0 });
  expect(audioFate({ orphanedAt: 0 }, false, 6 * DAY)).toBeNull();
  expect(audioFate({ orphanedAt: 0 }, false, 8 * DAY)).toBe("delete");
  expect(audioFate({ orphanedAt: 0 }, true, 8 * DAY)).toEqual({ orphanedAt: undefined });
});
