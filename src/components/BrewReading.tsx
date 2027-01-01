import { EntryLine } from "@/components/EntryLine";
import { useAssetUrl } from "@/components/ImageField";
import { HomebrewMark } from "@/components/Reading";
import { Block, Prose, Section, Stats } from "@/components/ReadingParts";
import { ReadingArticle } from "@/screens/Catalog/components/ReadingArticle";
import type { ReactNode } from "react";
import type { CreatedValues } from "@/types/character";
import type { CatalogEntry } from "@/types/ordem";
import { titleOf, type Brew, type BrewField } from "@/utils/campaigns/homebrew/brews/brew";
import { factsOf, readRows, shownValue } from "@/utils/campaigns/homebrew/brews/fields";
import { EMPTY_CATALOG } from "@/utils/ordem/catalog";

const LONG = ["long", "rows"];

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

interface BrewBodyProps {
  brew: Brew;
  entry: CatalogEntry;
}

export function BrewBody({ brew, entry }: BrewBodyProps) {
  const values = brew.read(entry);
  return (
    <>
      <Stats items={factsOf(brew, entry)} />
      <Prose>{values[brew.textKey]}</Prose>
      {brew.fields
        .filter(({ key, type }) => LONG.includes(type) && key !== brew.textKey)
        .map((item) => (
          <LongField key={item.key} item={item} values={values} />
        ))}
    </>
  );
}

interface BrewReadingProps extends BrewBodyProps {
  campaignName?: string;
  actions?: ReactNode;
}

export function BrewReading({ brew, entry, campaignName, actions }: BrewReadingProps) {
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
      mark={entry.campaignId && <HomebrewMark campaignName={campaignName} />}
      actions={actions}
      source={entry.campaignId ? undefined : entry.source}
    >
      <BrewBody brew={brew} entry={entry} />
    </ReadingArticle>
  );
}
