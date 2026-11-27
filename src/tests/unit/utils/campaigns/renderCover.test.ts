import { icons } from "@iconify-json/tabler";
import { describe, expect, it } from "vitest";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import { coverScene } from "@/utils/campaigns/cover";
import { coverMarkup } from "@/utils/campaigns/renderCover";
import stage from "@/styles/tabletop.module.scss";

const document = normalizeTabletopDocument({
  activeSceneId: "s1",
  scenes: [
    {
      id: "s1",
      name: "Estúdio",
      objects: [
        {
          id: "m1",
          libraryId: "stamp",
          icon: "skull",
          color: "#e2cf7c",
          x: 200,
          y: 200,
          width: 70,
          height: 70,
        },
      ],
    },
  ],
});

describe("cover markup", () => {
  it("desenha a cena com uma marca e o ícone dela", async () => {
    const markup = await coverMarkup(coverScene(document), new Map());
    expect(markup.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    const path = /d="([^"]{12})/.exec(icons.icons.skull!.body)![1]!;
    expect(markup).toContain(path);
  });

  it("leva o contorno das marcas e a fonte dos nomes dentro da imagem", async () => {
    const markup = await coverMarkup(coverScene(document), new Map());
    expect(markup).toContain(`.${stage.stageStampOutline}`);
    expect(markup).toMatch(/@font-face\s*\{\s*font-family:\s*"Courier Prime"/);
    expect(markup).toContain("data:font/woff2;base64,");
  });
});
