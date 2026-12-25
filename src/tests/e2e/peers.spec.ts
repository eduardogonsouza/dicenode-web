import { expect, test } from "@playwright/test";
import { at, clickAt, dragBetween, openBlankTable, tokenNode } from "./table";

test.use({ viewport: { width: 1680, height: 1000 } });

test("two tabs of the same tabletop see each other's edits", async ({ context }) => {
  const first = await context.newPage();
  await openBlankTable(first);
  await first.waitForTimeout(3_000);

  const second = await context.newPage();
  await openBlankTable(second);
  await second.waitForTimeout(1_000);

  await first.bringToFront();
  await first.keyboard.press("t");
  await clickAt(first, 660, 340);
  await expect(tokenNode(second, "Criatura 1")).toHaveCSS("transform", at(675, 325));

  await second.bringToFront();
  await second.keyboard.press("v");
  await dragBetween(second, [675, 325], [830, 480]);
  await expect(tokenNode(first, "Criatura 1")).toHaveCSS("transform", at(825, 475));

  const late = await context.newPage();
  await openBlankTable(late);
  await expect(tokenNode(late, "Criatura 1")).toHaveCSS("transform", at(825, 475));
});
