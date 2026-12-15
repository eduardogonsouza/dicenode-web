import { IconAlertTriangle, IconArrowRight, IconFolders } from "@tabler/icons-react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { useId, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useAssetUrl } from "@/components/ImageField";
import { TextButton } from "@/components/TextButton";
import { skills } from "@/utils/ordem/skills";
import type {
  CatalogEntry,
  ClassDef,
  ItemDef,
  ConditionDef,
  OrdemCatalog,
  OriginDef,
  PatenteDef,
  PowerDef,
  RitualDef,
  TrailDef,
  UpgradeDef,
  VitalFormula,
  WeaponDef,
} from "@/types/ordem";
import {
  categoryLabel,
  conditionGroupLabel,
  creditLabel,
  creditNote,
  grantingOrigin,
  gripLabel,
  humanize,
  itemKindLabel,
  parseRitualVersion,
  powerKindLabel,
  proficiencyLabel,
  purposeLabel,
  readDetails,
  sentence,
  sentencesOf,
  sourceLine,
  upgradeTargetLabel,
  upgradeTypeLabel,
  type EntryDetails,
} from "@/utils/catalog/details";
import { ElementName, EntryLine } from "./EntryLine";
import { costOf, type KindSpec } from "@/utils/catalog/kinds";
import { costLabel } from "@/utils/catalog/powerCost";
import { RulesReading } from "./RulesReading";
import styles from "@/styles/catalog.module.scss";

interface ReadingProps {
  entry: CatalogEntry;
  kind: KindSpec;
  catalog: OrdemCatalog;
  entries: readonly CatalogEntry[];
  campaignName?: string;
  actions?: ReactNode;
}

type Stat = readonly [label: string, value: ReactNode];

const CATEGORIES = ["I", "II", "III", "IV"];
const GAIN_LABELS = { nex: "por NEX", stage: "por estágio", none: null } as const;

const skillLabel = (key: string) => skills.find((skill) => skill.key === key)?.label ?? key;

const isShown = (value: ReactNode) =>
  value !== null && value !== undefined && value !== "" && value !== false;

function Stats({ items }: { items: readonly Stat[] }) {
  const shown = items.filter(([, value]) => isShown(value));
  if (shown.length === 0) {
    return null;
  }
  return (
    <dl className={styles.catalogStats}>
      {shown.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.catalogSection} aria-label={title}>
      <h3 className={styles.catalogSectionTitle}>{title}</h3>
      {children}
    </section>
  );
}

function Prose({ children }: { children: ReactNode }) {
  if (children === null || children === undefined || children === "" || children === false) {
    return null;
  }
  return <p className={styles.catalogProse}>{children}</p>;
}

function Block({ title, tag, children }: { title: string; tag?: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.catalogBlock}>
      <h4>
        {tag && <span className={styles.catalogNex}>{tag}</span>}
        {title}
      </h4>
      <Prose>{children}</Prose>
    </div>
  );
}

function Links({ items }: { items: ReadonlyArray<{ to: string; label: string }> }) {
  return items.map((item, index) => (
    <span key={item.to}>
      {index > 0 && ", "}
      <Link to={item.to}>{item.label}</Link>
    </span>
  ));
}

function Vital({
  label,
  vital,
  gain,
}: {
  label: string;
  vital: VitalFormula;
  gain: string | null;
}) {
  return (
    <div>
      <dt>{label}</dt>{" "}
      <dd>
        <b>{vital.base}</b>
        {vital.attribute && <span> + {vital.attribute.toUpperCase()}</span>}
        {gain && (
          <small>
            +{vital.perNex} {gain}
          </small>
        )}
      </dd>
    </div>
  );
}

const FOLDER_SPRING = { type: "spring", stiffness: 260, damping: 22 } as const;

const FAN: Variants = {
  open: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } },
  closed: { transition: { staggerChildren: 0.035, staggerDirection: -1 } },
};

const FOLDER: Variants = {
  closed: (index: number) => ({
    opacity: 0,
    x: -36 - (index % 4) * 46,
    y: -26,
    rotate: -9 + (index % 4) * 2,
    scale: 0.9,
    transition: { duration: 0.18, ease: "easeIn" },
  }),
  open: { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, transition: FOLDER_SPRING },
};

function TrailFolders({ trails, owner }: { trails: readonly TrailDef[]; owner: string }) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const toggled = useRef(false);
  const listRef = useRef<HTMLUListElement>(null);
  const stackRef = useRef<HTMLButtonElement>(null);
  const toggle = (next: boolean) => {
    toggled.current = true;
    setOpen(next);
  };
  const focusFirst = (definition: unknown) => {
    if (definition === "open" && toggled.current) {
      listRef.current?.querySelector("a")?.focus({ preventScroll: true });
    }
  };
  const focusStack = () => {
    if (toggled.current) {
      stackRef.current?.focus({ preventScroll: true });
    }
  };
  return (
    <Section title={`Trilhas · ${trails.length}`}>
      <AnimatePresence mode="wait" initial={false}>
        {open ? (
          <motion.div
            key="open"
            className={styles.catalogTrailsOpen}
            initial="closed"
            animate="open"
            exit="closed"
          >
            <motion.ul
              ref={listRef}
              id={listId}
              className={styles.catalogTrails}
              variants={FAN}
              onAnimationComplete={focusFirst}
            >
              {trails.map((trail, index) => {
                const first = trail.abilities[0];
                return (
                  <motion.li key={trail.id} custom={index} variants={FOLDER}>
                    <Link to={`/catalogo/trilhas/${trail.id}`} className={styles.catalogTrail}>
                      <span className={styles.catalogTrailTab} aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className={styles.catalogTrailName}>{trail.name}</span>
                      {first && (
                        <span className={styles.catalogTrailFirst}>
                          {first.nex > 0 ? `NEX ${first.nex}%` : "Começa com"} · {first.name}
                        </span>
                      )}
                      <span className={styles.catalogTrailText}>{trail.description}</span>
                      <span className={styles.catalogTrailOpen}>
                        Abrir trilha <IconArrowRight aria-hidden="true" />
                      </span>
                    </Link>
                  </motion.li>
                );
              })}
            </motion.ul>
            <TextButton className={styles.catalogTrailsClose} onClick={() => toggle(false)}>
              <IconFolders aria-hidden="true" />
              Fechar as trilhas
            </TextButton>
          </motion.div>
        ) : (
          <motion.button
            key="stack"
            type="button"
            ref={stackRef}
            className={styles.catalogTrailStack}
            aria-expanded={false}
            aria-controls={listId}
            onClick={() => toggle(true)}
            initial={{ opacity: 0, y: -10, scale: 0.94, rotate: -2 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: 0, transition: FOLDER_SPRING }}
            exit={{ opacity: 0, y: -8, scale: 0.96, rotate: 2, transition: { duration: 0.14 } }}
            whileTap={{ scale: 0.97 }}
            onAnimationComplete={focusStack}
          >
            <span className={styles.catalogTrailStackTab}>Trilhas</span>
            <span className={styles.catalogTrailStackCount}>{trails.length}</span>
            <span className={styles.catalogTrailStackLabel}>
              {trails.length === 1 ? "trilha" : "trilhas"} de {owner}
            </span>
            <span className={styles.catalogTrailOpen}>
              Ver as trilhas <IconArrowRight aria-hidden="true" />
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </Section>
  );
}

const MEMO: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } },
};

const MEMO_LINE: Variants = {
  hidden: { opacity: 0, x: -10 },
  shown: { opacity: 1, x: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
};

function Requirements({ text }: { text: string }) {
  const sentences = sentencesOf(text);
  return (
    <section className={styles.catalogMemo} aria-label="Antes de escolher">
      <h3 className={styles.catalogMemoTitle}>
        <motion.span
          className={styles.catalogMemoIcon}
          animate={{ rotate: [0, -14, 11, -7, 4, 0] }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          <IconAlertTriangle aria-hidden="true" />
        </motion.span>
        Antes de escolher
      </h3>
      <motion.ol
        className={styles.catalogMemoList}
        variants={MEMO}
        initial="hidden"
        animate="shown"
      >
        {sentences.map((line) => (
          <motion.li key={line} variants={MEMO_LINE}>
            {line}
          </motion.li>
        ))}
      </motion.ol>
    </section>
  );
}

function OriginReading({ origin, catalog }: { origin: OriginDef; catalog: OrdemCatalog }) {
  const powers = origin.grants.flatMap((grant) =>
    grant.kind === "power" ? (catalog.findPower(grant.powerId) ?? []) : [],
  );
  const trained = origin.grants.flatMap((grant) =>
    grant.kind === "skill-trained" ? [skillLabel(grant.skill)] : [],
  );
  const choices = origin.grants.flatMap((grant) =>
    grant.kind === "skill-choice"
      ? [`${grant.count} entre ${grant.from.map(skillLabel).join(", ") || "qualquer perícia"}`]
      : [],
  );
  const items = origin.grants.flatMap((grant) => (grant.kind === "item" ? [grant.itemId] : []));
  return (
    <>
      <Stats
        items={[
          ["Perícias treinadas", trained.join(", ")],
          ["Escolha", choices.join("; ")],
          [
            "Poder",
            powers.length > 0 && (
              <Links
                items={powers.map((power) => ({
                  to: `/catalogo/poderes/${power.id}`,
                  label: `Poder: ${power.name}`,
                }))}
              />
            ),
          ],
          ["Itens", items.join(", ")],
        ]}
      />
      <Prose>{origin.description}</Prose>
      {powers.length > 0 && (
        <Section title="Poder de origem">
          {powers.map((power) => (
            <Block key={power.id} title={power.name}>
              {power.description}
            </Block>
          ))}
        </Section>
      )}
    </>
  );
}

function ClassReading({
  klass,
  details,
  catalog,
}: {
  klass: ClassDef;
  details: EntryDetails;
  catalog: OrdemCatalog;
}) {
  const gain = GAIN_LABELS[klass.progression];
  const trails = catalog.trailsForClass(klass.id);
  const { trained, choices, freeBase, freeUsesIntellect } = klass.skills;
  return (
    <>
      <dl className={styles.catalogVitals}>
        <Vital label="PV" vital={klass.pv} gain={gain} />
        <Vital label="PE" vital={klass.pe} gain={gain} />
        <Vital label="SAN" vital={klass.san} gain={gain} />
        {klass.pd && <Vital label="PD" vital={klass.pd} gain={gain} />}
      </dl>
      <Stats
        items={[
          ["Perícias treinadas", trained.map(skillLabel).join(", ")],
          ...choices.map((choice, index): Stat => [
            choices.length > 1 ? `Escolha ${index + 1}` : "Escolha",
            `${choice.count} entre ${choice.from.map(skillLabel).join(", ")}`,
          ]),
          ["Perícias livres", `${freeBase}${freeUsesIntellect ? " + INT" : ""} à escolha`],
          ["Proficiências", klass.proficiencies.map(proficiencyLabel).join(", ")],
        ]}
      />
      {klass.tagline && <p className={styles.catalogLede}>{klass.tagline}</p>}
      {klass.paragraphs.map((paragraph) => (
        <Prose key={paragraph}>{paragraph}</Prose>
      ))}
      <Section title="Habilidades">
        {klass.abilities.map((ability) => (
          <Block
            key={ability.name}
            title={ability.name}
            tag={ability.stage > 0 && `Estágio ${ability.stage}`}
          >
            {ability.description}
          </Block>
        ))}
      </Section>
      {trails.length > 0 && <TrailFolders trails={trails} owner={klass.name} />}
      {details.nexTable.length > 0 && (
        <details className={styles.catalogFold}>
          <summary>Progressão por NEX</summary>
          <div className={styles.catalogTableScroll}>
            <table className={styles.catalogProgress}>
              <thead>
                <tr>
                  <th scope="col">NEX</th>
                  <th scope="col">Habilidades</th>
                  <th scope="col">Limite de PE</th>
                </tr>
              </thead>
              <tbody>
                {details.nexTable.map((row) => (
                  <tr key={row.nex_percentual}>
                    <th scope="row">{row.nex_percentual}%</th>
                    <td>{row.habilidades.join(", ")}</td>
                    <td>{row.limite_pe}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {details.equipment && (
        <Section title="Equipamento">
          <Prose>{details.equipment}</Prose>
        </Section>
      )}
    </>
  );
}

function TrailReading({
  trail,
  details,
  catalog,
}: {
  trail: TrailDef;
  details: EntryDetails;
  catalog: OrdemCatalog;
}) {
  const klass = catalog.findClass(trail.classId);
  return (
    <>
      <Stats
        items={[
          ["Classe", klass && <Link to={`/catalogo/classes/${klass.id}`}>{klass.name}</Link>],
        ]}
      />
      {details.requirements && <Requirements text={details.requirements} />}
      <Prose>{trail.description}</Prose>
      <Section title="Habilidades">
        <ol className={styles.catalogTrack}>
          {trail.abilities.map((ability) => (
            <li
              key={ability.name}
              className={`${styles.catalogStep} @max-[561px]/reading:grid-cols-[62px_minmax(0,1fr)]`}
            >
              <span
                className={`${styles.catalogMark} @max-[561px]/reading:pr-2.5 @max-[561px]/reading:[&_span]:text-[18px]`}
              >
                {ability.nex > 0 && (
                  <>
                    <small>NEX</small> <span>{ability.nex}%</span>
                  </>
                )}
                {ability.nex === 0 && ability.stage > 0 && (
                  <>
                    <small>Estágio</small> <span>{ability.stage}</span>
                  </>
                )}
              </span>
              <div className={styles.catalogStepBody}>
                <h4>{ability.name}</h4>
                <Prose>{ability.description}</Prose>
              </div>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}

function PowerReading({
  entry,
  power,
  details,
  catalog,
}: {
  entry: CatalogEntry;
  power: PowerDef;
  details: EntryDetails;
  catalog: OrdemCatalog;
}) {
  const klass = catalog.findClass(power.classId);
  const origin = grantingOrigin(catalog, power.id);
  const cost = costOf(entry, catalog);
  return (
    <>
      <Stats
        items={[
          ["Tipo", powerKindLabel(power.kind)],
          ["Classe", klass && <Link to={`/catalogo/classes/${klass.id}`}>{klass.name}</Link>],
          ["Origem", origin && <Link to={`/catalogo/origens/${origin.id}`}>{origin.name}</Link>],
          ["Custo", cost ? costLabel(cost) : "Sem custo"],
          ["Pré-requisito", power.prerequisites],
          ["Duração", details.extra.duracao],
          ["Frequência", details.extra.frequencia],
          ["Repetível", power.repeatable && "Sim"],
        ]}
      />
      <Prose>{power.description}</Prose>
    </>
  );
}

function PatenteReading({
  patente,
  details,
  catalog,
  entries,
}: {
  patente: PatenteDef;
  details: EntryDetails;
  catalog: OrdemCatalog;
  entries: readonly CatalogEntry[];
}) {
  const note = creditNote(entries, patente.creditLimit);
  return (
    <>
      <ol className={styles.catalogRanks} aria-label="Carreira na Ordem">
        {catalog.patentes.map((rank) => (
          <li key={rank.id}>
            <Link
              to={`/catalogo/patentes/${rank.id}`}
              className={styles.catalogRank}
              aria-current={rank.id === patente.id ? "true" : undefined}
            >
              <span className={styles.catalogBars} aria-hidden="true">
                {Array.from({ length: rank.order }, (_, bar) => (
                  <i key={bar} />
                ))}
              </span>
              <span className={styles.catalogRankName}>{rank.name}</span>
              <span className={styles.catalogRankPrestige}>
                <b>{rank.minPrestige}</b> PP
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <Stats
        items={[
          ["Prestígio mínimo", `${patente.minPrestige} PP`],
          ["Limite de crédito", creditLabel(patente.creditLimit)],
        ]}
      />
      {note && <Prose>{note}</Prose>}
      <Section title="Itens por categoria">
        <Stats
          items={CATEGORIES.map((category): Stat => [
            category,
            patente.itemLimits[category] || "—",
          ])}
        />
        {details.extra.itens_categoria_0 && (
          <Prose>Categoria 0: {details.extra.itens_categoria_0}</Prose>
        )}
      </Section>
    </>
  );
}

function WeaponReading({ weapon }: { weapon: WeaponDef }) {
  return (
    <>
      <Stats
        items={[
          ["Dano", `${weapon.damage} ${humanize(weapon.damageType)}`],
          ["Crítico", weapon.critical],
          ["Alcance", weapon.range && sentence(humanize(weapon.range))],
          ["Proficiência", proficiencyLabel(weapon.proficiency)],
          ["Empunhadura", gripLabel(weapon.grip)],
          ["Uso", purposeLabel(weapon.purpose)],
          ["Categoria", categoryLabel(weapon.category)],
          ["Espaços", weapon.slots],
        ]}
      />
      <Prose>
        {weapon.note ||
          `${purposeLabel(weapon.purpose)} de ${gripLabel(weapon.grip).toLowerCase()}, ${proficiencyLabel(weapon.proficiency).toLowerCase()}.`}
      </Prose>
    </>
  );
}

export function HomebrewMark({ campaignName }: { campaignName: string | undefined }) {
  return <span className={styles.catalogHomebrew}>HB · {campaignName ?? "campanha"}</span>;
}

function ItemReading({ item }: { item: ItemDef }) {
  return (
    <>
      <Stats
        items={[
          ["Tipo", itemKindLabel(item.itemKind)],
          ["Categoria", categoryLabel(item.category)],
          ["Espaços", item.slots],
          ["Defesa", item.defense ? `+${item.defense}` : ""],
          ["Elemento", item.element ? humanize(item.element) : ""],
        ]}
      />
      {item.description && <Prose>{item.description}</Prose>}
    </>
  );
}

function RitualVersions({ versions }: { versions: readonly string[] }) {
  return (
    <Section title="Versões">
      <div className={styles.catalogVersions}>
        {versions.map((text) => {
          const version = parseRitualVersion(text);
          if (!version) {
            return <Prose key={text}>{text}</Prose>;
          }
          return (
            <div key={text} className={styles.catalogVersion}>
              <h4>
                {version.name}
                <span className={styles.catalogVersionCost}>{version.cost}</span>
              </h4>
              <Prose>{sentence(version.effect)}</Prose>
              {version.requirement && (
                <p className={styles.catalogVersionNeed}>{version.requirement}</p>
              )}
            </div>
          );
        })}
      </div>
    </Section>
  );
}

function RitualReading({ ritual }: { ritual: RitualDef }) {
  return (
    <>
      <Stats
        items={[
          ["Execução", sentence(ritual.execution)],
          ["Alcance", sentence(ritual.range)],
          ["Alvo", sentence(ritual.target)],
          ["Duração", sentence(ritual.duration)],
          ["Resistência", sentence(ritual.resistance)],
        ]}
      />
      <Prose>{ritual.description}</Prose>
      {ritual.upgrades.length > 0 && <RitualVersions versions={ritual.upgrades} />}
    </>
  );
}

function UpgradeReading({ upgrade }: { upgrade: UpgradeDef }) {
  const curse = upgrade.type === "maldicao";
  return (
    <>
      <Stats
        items={[
          ["Tipo", upgradeTypeLabel(upgrade.type)],
          ["Para", upgradeTargetLabel(upgrade.target)],
          ["Elemento", curse && <ElementName value={upgrade.element || "varia"} />],
          ["Categoria", !curse && "+I no item"],
        ]}
      />
      <Prose>{upgrade.description}</Prose>
    </>
  );
}

function ConditionReading({ condition }: { condition: ConditionDef }) {
  const group = conditionGroupLabel(condition.group);
  return (
    <>
      <Stats items={[["Tipo", group && `Condição de ${group.toLowerCase()}`]]} />
      <Prose>{condition.description}</Prose>
    </>
  );
}

function ReadingBody({
  entry,
  details,
  catalog,
  entries,
}: Omit<ReadingProps, "kind" | "campaignName" | "actions"> & { details: EntryDetails }) {
  const slug = entry.slug;
  switch (entry.kind) {
    case "origin": {
      const origin = catalog.findOrigin(slug);
      return origin && <OriginReading origin={origin} catalog={catalog} />;
    }
    case "class": {
      const klass = catalog.findClass(slug);
      return klass && <ClassReading klass={klass} details={details} catalog={catalog} />;
    }
    case "trail": {
      const trail = catalog.findTrail(slug);
      return trail && <TrailReading trail={trail} details={details} catalog={catalog} />;
    }
    case "power": {
      const power = catalog.findPower(slug);
      return (
        power && <PowerReading entry={entry} power={power} details={details} catalog={catalog} />
      );
    }
    case "patente": {
      const patente = catalog.findPatente(slug);
      return (
        patente && (
          <PatenteReading patente={patente} details={details} catalog={catalog} entries={entries} />
        )
      );
    }
    case "weapon": {
      const weapon = catalog.findWeapon(slug);
      return weapon && <WeaponReading weapon={weapon} />;
    }
    case "ritual": {
      const ritual = catalog.findRitual(slug);
      return ritual && <RitualReading ritual={ritual} />;
    }
    case "item": {
      const item = catalog.items.find((candidate) => candidate.id === slug);
      return item && <ItemReading item={item} />;
    }
    case "upgrade": {
      const upgrade = catalog.findUpgrade(slug);
      return upgrade && <UpgradeReading upgrade={upgrade} />;
    }
    case "condition": {
      const condition = catalog.findCondition(slug);
      return condition && <ConditionReading condition={condition} />;
    }
    default:
      return <RulesReading data={entry.data} />;
  }
}

export function Reading({ entry, kind, catalog, entries, campaignName, actions }: ReadingProps) {
  const line = kind.line?.(entry, catalog);
  const details = readDetails(entry);
  const source = sourceLine(entry, details);
  const imageId = (entry.data as { imageAssetId?: unknown } | null)?.imageAssetId;
  const imageUrl = useAssetUrl(typeof imageId === "string" ? imageId : null);
  return (
    <motion.article
      className={`${styles.catalogReading} max-[801px]:p-[20px_16px_16px]`}
      aria-label={entry.name}
      initial={{ opacity: 0, y: 14, rotate: -0.5 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 30 }}
    >
      <header className={styles.catalogHead}>
        {imageUrl && <img className={styles.catalogReadingImage} src={imageUrl} alt="" />}
        <h2 className={`${styles.catalogReadingName} @max-[561px]/reading:text-[24px]`}>
          {entry.name}
        </h2>
        <p className={styles.catalogKind}>
          <b>{kind.singular}</b>
          {line && <EntryLine line={line} />}
        </p>
        {entry.campaignId && <HomebrewMark campaignName={campaignName} />}
      </header>
      <ReadingBody entry={entry} details={details} catalog={catalog} entries={entries} />
      {actions && <div className={styles.catalogReadingActions}>{actions}</div>}
      {source && <p className={styles.catalogSource}>{source}</p>}
    </motion.article>
  );
}
