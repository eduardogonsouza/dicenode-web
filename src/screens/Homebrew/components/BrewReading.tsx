import { EntryLine } from "@/components/EntryLine";
import { useAssetUrl } from "@/components/ImageField";
import { HomebrewMark } from "@/components/Reading";
import { Block, Prose, Section, Stats } from "@/components/ReadingParts";
import { ReadingArticle } from "@/screens/Catalog/components/ReadingArticle";
import type { CreatedValues } from "@/types/character";
import type { CatalogEntry } from "@/types/ordem";
import { titleOf, type Brew, type BrewField } from "@/utils/campaigns/homebrew/brews/brew";
import { readRows, shownValue } from "@/utils/campaigns/homebrew/brews/fields";
import { EMPTY_CATALOG } from "@/utils/ordem/catalog";

const LONG = ["long", "rows"];

function statsOf(fields: readonly BrewField[], values: CreatedValues) {
  return fields
    .filter(({ type }) => !LONG.includes(type))
    .map((item) => [item.label, shownValue(item, values)] as const);
}

function LongField({ item, values }: { item: BrewField; values: CreatedValues }) {
  const value = values[item.key] ?? "";
  if (item.type !== "rows") {
    return (
      value && (
        <Section title={item.label}>
          <Prose>{value}</Prose>
        </Section>
      )
    );
  }
  const rows = readRows(value);
  const [title, ...others] = item.of.filter(({ type }) => type === "text");
  const facts = [...item.of.filter(({ type }) => type !== "text" && type !== "long"), ...others];
  const text = item.of.find(({ type }) => type === "long");
  return (
    rows.length > 0 && (
      <Section title={item.label}>
        {rows.map((row, index) => (
          <Block
            key={index}
            title={row[title?.key ?? ""] ?? ""}
            tag={facts
              .filter((fact) => shownValue(fact, row))
              .map((fact) => `${fact.label} ${shownValue(fact, row)}`)
              .join(" · ")}
          >
            {row[text?.key ?? ""]}
          </Block>
        ))}
      </Section>
    )
  );
}

interface BrewReadingProps {
  brew: Brew;
  entry: CatalogEntry;
  campaignName: string;
}

export function BrewReading({ brew, entry, campaignName }: BrewReadingProps) {
  const values = brew.read(entry);
  const imageUrl = useAssetUrl(values.imageAssetId || null);
  const line = brew.line?.(entry, EMPTY_CATALOG);
  return (
    <ReadingArticle
      name={entry.name}
      category={titleOf(brew, values)}
      image={
        imageUrl && (
          <img
            className="w-24 h-24 mb-2 object-cover border border-solid border-line-strong rounded-md"
            src={imageUrl}
            alt=""
          />
        )
      }
      line={line && <EntryLine line={line} />}
      mark={<HomebrewMark campaignName={campaignName} />}
    >
      <Stats items={statsOf(brew.fields, values)} />
      <Prose>{values[brew.textKey]}</Prose>
      {brew.fields
        .filter(({ key, type }) => LONG.includes(type) && key !== brew.textKey)
        .map((item) => (
          <LongField key={item.key} item={item} values={values} />
        ))}
    </ReadingArticle>
  );
}
