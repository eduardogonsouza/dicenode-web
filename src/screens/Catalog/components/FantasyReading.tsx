import { Block, CatalogFold, Prose, Section, Stats } from "@/components/ReadingParts";
import type {
  BookBackground,
  BookClass,
  BookFeat,
  BookFeature,
  BookItem,
  BookMonster,
  BookSpecies,
  BookSpell,
  BookWeapon,
} from "@/types/fantasyBook";
import type { CatalogEntry } from "@/types/ordem";
import {
  bookBackgroundSchema,
  bookClassSchema,
  bookConditionSchema,
  bookFeatSchema,
  bookItemSchema,
  bookSpeciesSchema,
  bookSpellSchema,
  bookWeaponSchema,
  classFeatures,
  durationLine,
  higherTitle,
  itemFacts,
  levelLine,
  weaponFacts,
} from "@/utils/systems/fantasy/book";
import { ABILITIES, FANTASY_SKILLS } from "@/utils/systems/fantasy/labels";
import {
  abilityLine,
  actionTitle,
  bookMonsterSchema,
  legendaryLine,
  monsterFacts,
  monsterParts,
  monsterStats,
  withUnits,
} from "@/utils/systems/fantasy/monsters";
import { ABILITY_KEYS } from "@/utils/systems/fantasy/schema";

const listed = (items: readonly string[]) => items.join(", ");

function skillsLine({ choose, from }: BookClass["skills"]) {
  if (from.length === 0) return `${choose} à escolha`;
  return `${choose} entre ${listed(from.map((key) => FANTASY_SKILLS[key].label))}`;
}

function Features({ items }: { items: readonly BookFeature[] }) {
  return items.map((item) => (
    <Block key={`${item.level}-${item.name}`} title={item.name} tag={`Nível ${item.level}`}>
      {item.text}
    </Block>
  ));
}

function ClassLevels({ klass }: { klass: BookClass }) {
  return (
    <CatalogFold>
      <summary>Ver os 20 níveis</summary>
      <ol className="grid m-0 p-0 list-none">
        {klass.table.map((_, index) => {
          const level = index + 1;
          const names = classFeatures(klass, level)
            .filter((item) => item.level === level)
            .map(({ name }) => name);
          return (
            <li
              key={level}
              className="grid grid-cols-[34px_minmax(0,1fr)] items-baseline gap-2 py-2 border-t border-line"
            >
              <b className="[font:400_var(--text-vital)/1_var(--font-stencil)]">
                <span className="sr-only">Nível </span>
                {level}
              </b>
              <span className="grid gap-0.5 [font:500_var(--text-md)/1.4_var(--font-sans)]">
                {names.length > 0 && <span>{listed(names)}</span>}
                <span className="text-muted">{levelLine(klass, level)}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </CatalogFold>
  );
}

function ClassReading({ klass }: { klass: BookClass }) {
  return (
    <>
      <Stats
        items={[
          ["Dado de vida", `d${klass.hitDie}`],
          ["Atributo principal", klass.primary],
          ["Resistências", klass.saves.map((key) => ABILITIES[key]).join(" e ")],
          ["Atributo de magia", klass.spellAbility && ABILITIES[klass.spellAbility]],
          ["Armas", klass.weapons],
          ["Armaduras", klass.armor],
          ["Ferramentas", klass.tools],
        ]}
      />
      <Section title="Perícias">
        <Prose>{skillsLine(klass.skills)}.</Prose>
      </Section>
      <Section title="Equipamento inicial">
        <Prose>{klass.equipment}.</Prose>
      </Section>
      <ClassLevels klass={klass} />
      <Section title="Características">
        <Features items={klass.features} />
      </Section>
      {klass.subclass && (
        <Section title={`Subclasse · ${klass.subclass.name}`}>
          <Features items={klass.subclass.features} />
        </Section>
      )}
    </>
  );
}

function SpeciesReading({ species }: { species: BookSpecies }) {
  return (
    <>
      <Stats
        items={[
          ["Tipo", species.creatureType],
          ["Tamanho", species.size],
          ["Deslocamento", species.speed],
        ]}
      />
      <Section title="Traços">
        {species.traits.map(({ name, text }) => (
          <Block key={name} title={name}>
            {text}
          </Block>
        ))}
      </Section>
    </>
  );
}

function BackgroundReading({ background }: { background: BookBackground }) {
  return (
    <>
      <Stats
        items={[
          ["Atributos", listed(background.abilities.map((key) => ABILITIES[key]))],
          ["Talento", background.feat],
          ["Perícias", background.skills.map((key) => FANTASY_SKILLS[key].label).join(" e ")],
          ["Ferramenta", background.tool],
        ]}
      />
      <Prose>{background.text}</Prose>
      <Section title="Equipamento">
        <Prose>{background.equipment}.</Prose>
      </Section>
    </>
  );
}

function FeatReading({ feat }: { feat: BookFeat }) {
  return (
    <>
      <Stats
        items={[
          ["Categoria", feat.category],
          ["Pré-requisito", feat.prerequisite],
          ["Repetível", feat.repeatable && "Sim"],
        ]}
      />
      <Prose>{feat.text}</Prose>
    </>
  );
}

function SpellReading({ spell }: { spell: BookSpell }) {
  return (
    <>
      <Stats
        items={[
          ["Tempo", `${spell.time}${spell.ritual ? " ou ritual" : ""}`],
          ["Alcance", spell.range],
          ["Componentes", spell.components],
          ["Duração", durationLine(spell)],
          ["Resistência", listed(spell.saves.map((key) => ABILITIES[key]))],
          ["Classes", listed(spell.classes)],
        ]}
      />
      <Prose>{spell.text}</Prose>
      {spell.higher && (
        <Section title={higherTitle(spell)}>
          <Prose>{spell.higher}</Prose>
        </Section>
      )}
    </>
  );
}

function WeaponReading({ weapon }: { weapon: BookWeapon }) {
  return (
    <>
      <Stats items={weaponFacts(weapon)} />
      <Prose>{weapon.description}</Prose>
    </>
  );
}

function ItemReading({ item }: { item: BookItem }) {
  return (
    <>
      <Stats items={itemFacts(item)} />
      <Prose>{item.description}</Prose>
    </>
  );
}

function MonsterAbilities({ monster }: { monster: BookMonster }) {
  return (
    <dl className="grid grid-cols-2 gap-2 m-0 @min-[300px]/reading:grid-cols-3 @min-[560px]/reading:grid-cols-6">
      {ABILITY_KEYS.map((key) => {
        const { label, score, modifier, save } = abilityLine(monster, key);
        return (
          <div
            key={key}
            className="grid content-start justify-items-center gap-1 min-w-0 px-1 py-2.5 text-center bg-bg border border-line rounded-md"
          >
            <dt className="[font:600_var(--text-xs)/1.3_var(--font-sans)] text-muted">{label}</dt>
            <dd className="grid justify-items-center gap-1 m-0">
              <b className="[font-family:var(--font-stencil)] text-[length:var(--text-pool)] font-normal leading-none tabular-nums">
                {score}
              </b>
              <span className="[font:500_var(--text-xs)/1.4_var(--font-sans)] text-muted">
                Mod. {modifier}
                <br />
                Resist. {save}
              </span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function MonsterReading({ monster }: { monster: BookMonster }) {
  return (
    <>
      <Stats items={monsterStats(monster)} />
      <MonsterAbilities monster={monster} />
      <dl className="grid gap-2 m-0 [font:500_var(--text-control)/1.5_var(--font-sans)]">
        {monsterFacts(monster).map(([label, value]) => (
          <div key={label} className="wrap-anywhere">
            <dt className="inline font-bold">{label}: </dt>
            <dd className="inline m-0">{withUnits(value)}</dd>
          </div>
        ))}
      </dl>
      {monsterParts(monster).map(({ key, label, items }) => (
        <Section key={key} title={label}>
          {key === "legendaryActions" && <Prose>{legendaryLine(monster)}</Prose>}
          {items.map((item) => (
            <Block key={item.name} title={actionTitle(item)}>
              {withUnits(item.text)}
            </Block>
          ))}
        </Section>
      ))}
    </>
  );
}

export function FantasyReading({ entry }: { entry: Pick<CatalogEntry, "kind" | "data"> }) {
  switch (entry.kind) {
    case "class": {
      const { data } = bookClassSchema.safeParse(entry.data);
      return data && <ClassReading klass={data} />;
    }
    case "species": {
      const { data } = bookSpeciesSchema.safeParse(entry.data);
      return data && <SpeciesReading species={data} />;
    }
    case "background": {
      const { data } = bookBackgroundSchema.safeParse(entry.data);
      return data && <BackgroundReading background={data} />;
    }
    case "feat": {
      const { data } = bookFeatSchema.safeParse(entry.data);
      return data && <FeatReading feat={data} />;
    }
    case "spell": {
      const { data } = bookSpellSchema.safeParse(entry.data);
      return data && <SpellReading spell={data} />;
    }
    case "monster": {
      const { data } = bookMonsterSchema.safeParse(entry.data);
      return data && <MonsterReading monster={data} />;
    }
    case "weapon": {
      const { data } = bookWeaponSchema.safeParse(entry.data);
      return data && <WeaponReading weapon={data} />;
    }
    case "item": {
      const { data } = bookItemSchema.safeParse(entry.data);
      return data && <ItemReading item={data} />;
    }
    case "condition": {
      const { data } = bookConditionSchema.safeParse(entry.data);
      return data && <Prose>{data.description}</Prose>;
    }
    default:
      return null;
  }
}
