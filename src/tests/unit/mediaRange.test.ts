import { expect, test } from "vitest";
import { sliceFor } from "../../../mediaRange.js";

const film = () => new Response("0123456789", { headers: { "Content-Type": "video/mp4" } });

test.each([
  ["bytes=0-1", "bytes 0-1/10", "01"],
  ["bytes=4-", "bytes 4-9/10", "456789"],
  ["bytes=-3", "bytes 7-9/10", "789"],
  ["bytes=8-50", "bytes 8-9/10", "89"],
])("entrega só o trecho pedido: %s", async (range, header, body) => {
  const response = await sliceFor(film(), range);
  expect(response.status).toBe(206);
  expect(response.headers.get("Content-Range")).toBe(header);
  expect(response.headers.get("Content-Type")).toBe("video/mp4");
  expect(await response.text()).toBe(body);
});

test("recusa trecho depois do fim do arquivo", async () => {
  const response = await sliceFor(film(), "bytes=20-");
  expect(response.status).toBe(416);
  expect(response.headers.get("Content-Range")).toBe("bytes */10");
});

test("sem pedido de trecho, devolve a resposta inteira", async () => {
  const whole = film();
  expect(await sliceFor(whole, null)).toBe(whole);
  expect(await sliceFor(whole, "bytes=-")).toBe(whole);
});
