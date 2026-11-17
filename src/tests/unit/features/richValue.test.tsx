import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { RichValue } from "@/components/richDoc/RichValue";

vi.mock("@/components/characters/ImageField", () => ({ useAssetUrl: () => undefined }));

const text = (value: string, styles = {}) => ({ type: "text", text: value, styles });

const render = (value: string) =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <RichValue value={value} />
      </MemoryRouter>
    </QueryClientProvider>,
  );

const doc = JSON.stringify([
  { type: "heading", props: { level: 2 }, content: [text("Golpe")] },
  { type: "bulletListItem", content: [text("um")] },
  { type: "bulletListItem", content: [text("dois", { bold: true })] },
  { type: "quote", content: [text("Cuidado")] },
  {
    type: "toggleListItem",
    content: [text("Verdadeiro")],
    children: [{ type: "paragraph", content: [text("Causa 2d6 de dano.")] }],
  },
  {
    type: "paragraph",
    content: [
      { type: "mention", props: { kind: "creature", id: "c1", name: "Zumbi", to: "/arquivo/c1" } },
      { type: "link", href: "javascript:alert(1)", content: [text("perigo")] },
    ],
  },
]);

describe("RichValue shows stored descriptions", () => {
  it("renders every block of a document", () => {
    const html = render(doc);
    expect(html).toContain("<h4>Golpe</h4>");
    expect(html).toMatch(/<ul[^>]*><li>um<\/li><li><b>dois<\/b><\/li><\/ul>/);
    expect(html).toMatch(/<blockquote[^>]*>Cuidado<\/blockquote>/);
    expect(html).toMatch(/<details[^>]*><summary>Verdadeiro<\/summary>/);
    expect(html).toMatch(/<span class="[^"]*">2d6<\/span>/);
    expect(html).toMatch(/<a [^>]*href="\/arquivo\/c1"[^>]*>@Zumbi<\/a>/);
  });

  it("never turns a script link into an anchor", () => {
    expect(render(doc)).not.toContain("javascript:");
  });

  it("keeps old plain text on the existing formatter", () => {
    expect(render("Discente (+2 PE): muda o alvo.")).toContain('data-version="discente"');
  });
});
