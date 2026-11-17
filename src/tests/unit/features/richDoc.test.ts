import { describe, expect, it } from "vitest";
import { plainText, readDoc, serializeDoc, uniqueTitles } from "@/utils/richDoc";

const text = (value: string, styles = {}) => ({ type: "text", text: value, styles });

const doc = JSON.stringify([
  { type: "heading", props: { level: 2 }, content: [text("Golpe")] },
  {
    type: "paragraph",
    content: [
      text("+2", { bold: true }),
      text(" na Defesa contra "),
      { type: "mention", props: { kind: "creature", id: "c1", name: "Zumbi", to: "/arquivo/c1" } },
    ],
  },
  {
    type: "toggleListItem",
    content: [text("Verdadeiro")],
    children: [{ type: "paragraph", content: [text("resistência a Sangue 5")] }],
  },
]);

describe("rich documents stored as strings", () => {
  it("only reads a JSON array of typed blocks as a document", () => {
    expect(readDoc("[Opcional] texto")).toBeNull();
    expect(readDoc("")).toBeNull();
    expect(readDoc("[1, 2]")).toBeNull();
    expect(readDoc("texto antigo")).toBeNull();
    expect(readDoc(doc)).toHaveLength(3);
  });

  it("flattens a document into the words the sheet parses", () => {
    expect(plainText(doc)).toBe(
      "Golpe\n+2 na Defesa contra Zumbi\nVerdadeiro\nresistência a Sangue 5",
    );
    expect(plainText("texto antigo")).toBe("texto antigo");
  });

  it("saves an empty editor as an empty string", () => {
    expect(serializeDoc([{ type: "paragraph", content: [] }])).toBe("");
    expect(serializeDoc([{ type: "paragraph", content: [text("  ")] }])).toBe("");
    expect(readDoc(serializeDoc(JSON.parse(doc)))).toHaveLength(3);
  });

  it("numbers repeated names in the mention menu", () => {
    expect(uniqueTitles(["Vicente", "Zumbi", "Vicente", "Vicente"])).toEqual([
      "Vicente",
      "Zumbi",
      "Vicente (2)",
      "Vicente (3)",
    ]);
  });
});
