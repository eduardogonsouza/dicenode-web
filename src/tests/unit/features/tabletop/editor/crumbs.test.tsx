import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { Crumbs, type Crumb } from "@/components/Crumbs";

const render = (items: readonly Crumb[]) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <Crumbs items={items} />
    </MemoryRouter>,
  );

const hrefs = (html: string) =>
  [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map(([, href]) => href);

describe("Crumbs", () => {
  it("renders links for every item but the last", () => {
    const html = render([
      { label: "Campanhas", to: "/campanhas" },
      { label: "O Segredo na Ilha", to: "/campanhas/abc" },
      { label: "Porão" },
    ]);

    expect(hrefs(html)).toEqual(["/campanhas", "/campanhas/abc"]);
    expect(html).toContain('aria-label="Você está em"');
    expect(html).toContain('<span aria-current="page">Porão</span>');
  });

  it("a single item renders no link", () => {
    const html = render([{ label: "Porão" }]);

    expect(hrefs(html)).toEqual([]);
    expect(html).toContain('<span aria-current="page">Porão</span>');
  });
});
