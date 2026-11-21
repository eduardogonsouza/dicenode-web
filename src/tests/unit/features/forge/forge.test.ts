import { describe, expect, it } from "vitest";
import { downMessageSchema } from "@/utils/live/protocol";
import { formatBytes, looksSupported, unseenCount } from "@/utils/forge/files";
import { forgeListSchema } from "@/utils/forge/schema";
import type { ForgeDocument } from "@/types/forge";

function document(id: string, createdAt: string): ForgeDocument {
  return {
    id,
    campaignId: "campanha",
    uploadedBy: null,
    title: id,
    kind: "pdf",
    contentType: "application/pdf",
    sizeBytes: 10,
    createdAt,
  };
}

describe("forge", () => {
  it("counts the documents newer than the last one the player saw", () => {
    const documents = [
      document("c", "2026-11-20T10:00:00Z"),
      document("b", "2026-11-19T10:00:00Z"),
      document("a", "2026-11-18T10:00:00Z"),
    ];
    expect(unseenCount(documents, null)).toBe(3);
    expect(unseenCount(documents, "2026-11-19T10:00:00Z")).toBe(1);
    expect(unseenCount(documents, "2026-11-20T10:00:00Z")).toBe(0);
  });

  it("accepts only the formats the forge stores", () => {
    const file = (name: string, type = "") => new File(["x"], name, { type });
    expect(looksSupported(file("mapa.PDF"))).toBe(true);
    expect(looksSupported(file("notas.md"))).toBe(true);
    expect(looksSupported(file("foto", "image/webp"))).toBe(true);
    expect(looksSupported(file("planilha.xlsx"))).toBe(false);
    expect(looksSupported(file("pagina.html", "text/html"))).toBe(false);
  });

  it("formats sizes in Portuguese", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1,5 KB");
    expect(formatBytes(3 * 1024 * 1024)).toBe("3 MB");
  });

  it("parses the API list and the live notice", () => {
    const parsed = forgeListSchema.parse({
      documents: [{ ...document("a", "2026-11-18T10:00:00Z"), url: "https://x" }],
      canEdit: false,
      expiresInSeconds: 3600,
    });
    expect(parsed.documents[0]?.url).toBe("https://x");
    expect(downMessageSchema.safeParse({ type: "forge" }).success).toBe(true);
  });
});
