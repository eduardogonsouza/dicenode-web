import { expect, it } from "vitest";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
import { groupIdsOf, setGroup, withGroups } from "@/utils/tabletop/model/groups";
import { activeScene } from "@/utils/tabletop/model/document";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";

const token = (id: string) => ({ kind: "token", id }) as const;

function grouped() {
  const document = normalizeTabletopDocument({
    title: "Mesa",
    scenes: [
      {
        id: "s1",
        name: "Cena",
        tokens: ["a", "b", "c"].map((id) => ({ id, name: id, x: 100, y: 100 })),
      },
    ],
  });
  const command = setGroup(document, "s1", [token("a"), token("b")], "g1");
  return applyDocumentCommand(document, command!);
}

it("escolher um do grupo traz os outros, e só eles", () => {
  const scene = activeScene(grouped());
  expect(withGroups(scene, [token("a")])).toEqual([token("a"), token("b")]);
  expect(withGroups(scene, [token("c")])).toEqual([token("c")]);
  expect(groupIdsOf(scene, [token("a"), token("c")])).toEqual(["g1", null]);
});

it("o grupo sobrevive a salvar e abrir, e separar desfaz", () => {
  const reopened = normalizeTabletopDocument(JSON.parse(JSON.stringify(grouped())));
  expect(withGroups(activeScene(reopened), [token("b")])).toHaveLength(2);
  const command = setGroup(reopened, "s1", [token("a"), token("b")], undefined);
  const split = activeScene(applyDocumentCommand(reopened, command!));
  expect(withGroups(split, [token("a")])).toEqual([token("a")]);
});
