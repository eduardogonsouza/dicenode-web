import { describe, expect, it } from "vitest";
import { SYSTEMS } from "@/utils/systems/systems";

const sources = import.meta.glob<string>(
  ["/src/screens/**/*.{ts,tsx}", "/src/components/**/*.{ts,tsx}", "/src/hooks/**/*.{ts,tsx}"],
  { query: "?raw", import: "default", eager: true },
);

const ALLOWED: Record<string, string> = {
  "/src/components/TokenQuickCard.tsx":
    "lê barras da criatura salva em blocos ou no formato de Ordem",
  "/src/components/TokenSheetTab.tsx": "lê elemento e VD da criatura salva no formato de Ordem",
  "/src/hooks/campaigns/useDrawerSource.ts":
    "lê ficha salva em blocos ou no formato de Ordem para a gaveta",
  "/src/hooks/characters/useCharacterSheet.ts":
    "normaliza a ficha salva no formato de Ordem ou em blocos",
  "/src/hooks/tabletop/useLinkedSheets.ts": "lê barras e dados da ficha salva ligada ao token",
  "/src/hooks/tabletop/useTokenVariants.ts":
    "lê ficha salva no formato de Ordem ou em blocos ao trocar variante",
  "/src/screens/Archive/components/CreaturePage.tsx":
    "escolhe o editor e o texto copiado conforme o formato salvo da criatura",
  "/src/screens/Archive/components/CreatureReading.tsx":
    "lê os blocos ou campos de Ordem salvos na criatura",
  "/src/screens/Archive/components/CreatureWall.tsx":
    "lê o resumo salvo da criatura na grade do bestiário",
  "/src/screens/CharacterSheet/index.tsx":
    "abre o editor de Ordem ou o de blocos conforme o formato salvo da ficha",
  "/src/screens/Characters/components/AgentCard.tsx":
    "escolhe o cartão de Ordem ou o de blocos conforme o formato salvo da ficha",
  "/src/screens/Characters/components/AgentCardActions.tsx":
    "lê os dados salvos da ficha de Ordem ou de blocos ao duplicar",
  "/src/screens/Players/components/HandSheet.tsx":
    "mostra a ficha rápida conforme o formato salvo da ficha",
  "/src/screens/Players/components/PlayerBar.tsx":
    "lê barras ou vitais da ficha salva na barra do jogador",
  "/src/screens/Profile/components/AgentsTab.tsx": "lê resumo da ficha salva no perfil",
};

const SYSTEM_SLUGS = SYSTEMS.map(({ slug }) => slug);
const SYSTEM_TOKENS = SYSTEMS.flatMap(({ slug, name, oldNames }) => [slug, name, ...oldNames]);

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const QUOTED_SYSTEM = new RegExp(`["'](?:${SYSTEM_TOKENS.map(escapeRegExp).join("|")})["']`);
const RECORD_KEY = new RegExp(`^\\s*["'](?:${SYSTEM_SLUGS.map(escapeRegExp).join("|")})["']\\s*:`);
const HAS_SYSTEM_RECORD = /\bRecord<\s*(?:SystemSlug|BlockSystem)\b/;
const SYSTEM_CHECK =
  /\bisOrdem\s*\(|[!=]==\s*(?:DEFAULT_SYSTEM|FANTASY_SYSTEM|SURVIVAL_SYSTEM|FREE_SYSTEM)\b|\b(?:DEFAULT_SYSTEM|FANTASY_SYSTEM|SURVIVAL_SYSTEM|FREE_SYSTEM)\s*[!=]==/;

const NATURAL_FILE = /^\/src\/screens\/Legal\/|\/(?:Ordem|Fantasy|Survival|Free)[^/]*\.tsx?$/;

function fileHits(file: string, source: string): string[] {
  const hasRecord = HAS_SYSTEM_RECORD.test(source);
  return source.split("\n").flatMap((line, index) => {
    const body = hasRecord ? line.replace(RECORD_KEY, "") : line;
    const hit = SYSTEM_CHECK.test(body) || QUOTED_SYSTEM.test(body);
    return hit ? [`${file}:${index + 1}: ${line.trim()}`] : [];
  });
}

describe("trava de nomes de sistema nas telas", () => {
  it("nenhuma tela, componente ou hook cita sistema fora da lista permitida", () => {
    expect(Object.keys(sources).length).toBeGreaterThan(100);
    const hitsByFile = new Map<string, string[]>();
    for (const [file, source] of Object.entries(sources)) {
      if (NATURAL_FILE.test(file)) continue;
      const hits = fileHits(file, source);
      if (hits.length > 0) hitsByFile.set(file, hits);
    }

    const unexpected = [...hitsByFile.entries()].flatMap(([file, hits]) =>
      file in ALLOWED ? [] : hits,
    );
    const stale = Object.keys(ALLOWED).filter((file) => !hitsByFile.has(file));

    expect(unexpected, "referências de sistema fora da lista permitida").toEqual([]);
    expect(stale, "arquivos na lista permitida que não precisam mais dela").toEqual([]);
  });
});
