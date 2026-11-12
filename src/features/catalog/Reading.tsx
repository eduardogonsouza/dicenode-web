import type { ReactNode } from "react";
import { Link } from "react-router";
import { elementColor, elementLabel, skills } from "@/features/ordem/skills";
import type {
  CatalogEntry,
  ClassAbility,
  ClassDef,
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
  CIRCLE_COST,
  circleLabel,
  conditionGroupLabel,
  creditLabel,
  creditNote,
  grantingOrigin,
  gripLabel,
  humanize,
  powerKindLabel,
  proficiencyLabel,
  purposeLabel,
  readDetails,
  sourceLine,
  upgradeTypeLabel,
  type EntryDetails,
} from "./details";
import { RulesReading } from "./RulesReading";
import styles from "./catalog.module.scss";

interface ReadingProps {
  entry: CatalogEntry;
  kindLabel: string;
  catalog: OrdemCatalog;
  entries: readonly CatalogEntry[];
}

const CATEGORIES = ["I", "II", "III", "IV"];
const GAIN_LABELS = { nex: "por NEX", stage: "por estágio", none: null } as const;

const skillLabel = (key: string) => skills.find((skill) => skill.key === key)?.label ?? key;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.catalogSection} aria-label={title}>
      <h3 className={styles.catalogSectionTitle}>{title}</h3>
      {children}
    </section>
  );
}

function SlipGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.catalogSlipGroup} aria-label={title}>
      <h3 className={styles.catalogSlipTitle}>{title}</h3>
      {children}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.catalogFact}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Tags({ items }: { items: string[] }) {
  return (
    <ul className={styles.catalogTags}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function Figure({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className={styles.catalogFigure}>
      <dt>{label}</dt>{" "}
      <dd>
        <b>{value}</b>
        {note}
      </dd>
    </div>
  );
}

function Abilities({ abilities }: { abilities: ClassAbility[] }) {
  return abilities.map((ability) => (
    <div key={ability.name} className={styles.catalogAbility}>
      <b>
        {ability.stage > 0 && <span className={styles.catalogNex}>Estágio {ability.stage}</span>}
        {ability.name}
      </b>
      <p className={styles.catalogProse}>{ability.description}</p>
    </div>
  ));
}

function VitalFigure({
  label,
  vital,
  gain,
}: {
  label: string;
  vital: VitalFormula;
  gain: string | null;
}) {
  return (
    <Figure
      label={label}
      value={vital.base}
      note={
        <>
          {vital.attribute && <span> + {vital.attribute.toUpperCase()}</span>}
          {gain && (
            <small>
              {" "}
              (+{vital.perNex} {gain})
            </small>
          )}
        </>
      }
    />
  );
}

function OriginReading({ origin, catalog }: { origin: OriginDef; catalog: OrdemCatalog }) {
  const powers = origin.grants.flatMap((grant) =>
    grant.kind === "power" ? (catalog.findPower(grant.powerId) ?? []) : [],
  );
  return (
    <div className={styles.catalogBody}>
      <div className={styles.catalogMain}>
        <p className={styles.catalogProse}>{origin.description}</p>
        {powers.length > 0 && (
          <Section title="Poder de origem">
            {powers.map((power) => (
              <div key={power.id} className={styles.catalogAbility}>
                <b>{power.name}</b>
                <p className={styles.catalogProse}>{power.description}</p>
              </div>
            ))}
          </Section>
        )}
      </div>
      <aside className={styles.catalogSlip}>
        <SlipGroup title="Recebe">
          <ul className={styles.catalogGrants}>
            {origin.grants.map((grant, index) => (
              <li key={index}>
                {grant.kind === "skill-trained" && `Treino em ${skillLabel(grant.skill)}`}
                {grant.kind === "skill-choice" &&
                  `Escolha ${grant.count} entre ${grant.from.map(skillLabel).join(", ") || "qualquer perícia"}`}
                {grant.kind === "power" && (
                  <Link to={`/catalogo/poderes/${grant.powerId}`}>
                    Poder: {catalog.findPower(grant.powerId)?.name ?? grant.powerId}
                  </Link>
                )}
                {grant.kind === "item" && `Item: ${grant.itemId}`}
              </li>
            ))}
          </ul>
        </SlipGroup>
      </aside>
    </div>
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
    <div className={styles.catalogBody}>
      <div className={styles.catalogMain}>
        <p className={styles.catalogLede}>{klass.tagline}</p>
        {klass.paragraphs.map((paragraph) => (
          <p key={paragraph} className={styles.catalogProse}>
            {paragraph}
          </p>
        ))}
        <Section title="Habilidades">
          <Abilities abilities={klass.abilities} />
        </Section>
        {details.nexTable.length > 0 && (
          <Section title="Progressão">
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
          </Section>
        )}
        {details.equipment && (
          <Section title="Equipamento">
            <p className={styles.catalogProse}>{details.equipment}</p>
          </Section>
        )}
      </div>
      <aside className={styles.catalogSlip}>
        <SlipGroup title="Vitais">
          <dl className={styles.catalogFigures}>
            <VitalFigure label="PV" vital={klass.pv} gain={gain} />
            <VitalFigure label="PE" vital={klass.pe} gain={gain} />
            <VitalFigure label="SAN" vital={klass.san} gain={gain} />
            {klass.pd && <VitalFigure label="PD" vital={klass.pd} gain={gain} />}
          </dl>
        </SlipGroup>
        <SlipGroup title="Perícias">
          {trained.length > 0 && <Tags items={trained.map(skillLabel)} />}
          <ul className={styles.catalogGrants}>
            {choices.map((choice, index) => (
              <li key={index}>
                {choice.count} entre {choice.from.map(skillLabel).join(", ")}
              </li>
            ))}
            <li>
              {freeBase}
              {freeUsesIntellect && " + INT"} à escolha
            </li>
          </ul>
        </SlipGroup>
        {klass.proficiencies.length > 0 && (
          <SlipGroup title="Proficiências">
            <Tags items={klass.proficiencies.map(proficiencyLabel)} />
          </SlipGroup>
        )}
        {trails.length > 0 && (
          <SlipGroup title="Trilhas">
            <ul className={styles.catalogGrants}>
              {trails.map((trail) => (
                <li key={trail.id}>
                  <Link to={`/catalogo/trilhas/${trail.id}`}>{trail.name}</Link>
                </li>
              ))}
            </ul>
          </SlipGroup>
        )}
      </aside>
    </div>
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
    <div className={styles.catalogMain}>
      {klass && (
        <p className={styles.catalogSource}>
          Trilha de <Link to={`/catalogo/classes/${klass.id}`}>{klass.name}</Link>
        </p>
      )}
      <p className={styles.catalogProse}>{trail.description}</p>
      {details.requirements && (
        <Section title="Requisitos">
          <p className={styles.catalogProse}>{details.requirements}</p>
        </Section>
      )}
      <Section title="Habilidades">
        <ol className={styles.catalogTrack}>
          {trail.abilities.map((ability) => (
            <li key={ability.name} className={styles.catalogStep}>
              <span className={styles.catalogMark}>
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
                <b>{ability.name}</b>
                <p className={styles.catalogProse}>{ability.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}

function PowerReading({
  power,
  details,
  catalog,
}: {
  power: PowerDef;
  details: EntryDetails;
  catalog: OrdemCatalog;
}) {
  const klass = catalog.findClass(power.classId);
  const origin = grantingOrigin(catalog, power.id);
  const { custo_pe: cost, duracao: duration, frequencia: frequency } = details.extra;
  return (
    <div className={styles.catalogBody}>
      <div className={styles.catalogMain}>
        <p className={styles.catalogProse}>{power.description}</p>
      </div>
      <aside className={styles.catalogSlip}>
        <dl className={styles.catalogFacts}>
          <Fact label="Tipo">{powerKindLabel(power.kind)}</Fact>
          {klass && (
            <Fact label="Classe">
              <Link to={`/catalogo/classes/${klass.id}`}>{klass.name}</Link>
            </Fact>
          )}
          {origin && (
            <Fact label="Origem">
              <Link to={`/catalogo/origens/${origin.id}`}>{origin.name}</Link>
            </Fact>
          )}
          {power.prerequisites && <Fact label="Pré-requisito">{power.prerequisites}</Fact>}
          {cost !== null && <Fact label="Custo">{cost} PE</Fact>}
          {duration && <Fact label="Duração">{duration}</Fact>}
          {frequency && <Fact label="Frequência">{frequency}</Fact>}
          {power.repeatable && <Fact label="Repetível">Sim</Fact>}
        </dl>
      </aside>
    </div>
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
    <div className={styles.catalogMain}>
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
      <dl className={styles.catalogPatente}>
        <Figure label="Prestígio mínimo" value={patente.minPrestige} />
        <Figure label="Limite de crédito" value={creditLabel(patente.creditLimit)} />
      </dl>
      {note && <p className={styles.catalogProse}>{note}</p>}
      <Section title="Itens por categoria">
        <dl className={styles.catalogCategories}>
          {CATEGORIES.map((category) => (
            <Figure key={category} label={category} value={patente.itemLimits[category] || "—"} />
          ))}
        </dl>
        {details.extra.itens_categoria_0 && (
          <p className={styles.catalogProse}>Categoria 0: {details.extra.itens_categoria_0}</p>
        )}
      </Section>
    </div>
  );
}

function WeaponReading({ weapon }: { weapon: WeaponDef }) {
  return (
    <div className={styles.catalogBody}>
      <div className={styles.catalogMain}>
        <p className={styles.catalogProse}>
          {weapon.note ||
            `${purposeLabel(weapon.purpose)} de ${gripLabel(weapon.grip).toLowerCase()}, ${proficiencyLabel(weapon.proficiency).toLowerCase()}.`}
        </p>
      </div>
      <aside className={styles.catalogSlip}>
        <dl className={styles.catalogFacts}>
          <Fact label="Dano">
            {weapon.damage} {humanize(weapon.damageType)}
          </Fact>
          <Fact label="Crítico">{weapon.critical}</Fact>
          {weapon.range && <Fact label="Alcance">{humanize(weapon.range)}</Fact>}
          <Fact label="Proficiência">{proficiencyLabel(weapon.proficiency)}</Fact>
          <Fact label="Empunhadura">{gripLabel(weapon.grip)}</Fact>
          <Fact label="Uso">{purposeLabel(weapon.purpose)}</Fact>
          <Fact label="Categoria">{categoryLabel(weapon.category)}</Fact>
          <Fact label="Espaços">{weapon.slots}</Fact>
        </dl>
      </aside>
    </div>
  );
}

function RitualReading({ ritual }: { ritual: RitualDef }) {
  return (
    <div className={styles.catalogBody}>
      <div className={styles.catalogMain}>
        <p className={styles.catalogProse}>{ritual.description}</p>
        {ritual.upgrades.length > 0 && (
          <Section title="Versões">
            {ritual.upgrades.map((upgrade) => (
              <p key={upgrade} className={styles.catalogProse}>
                {upgrade}
              </p>
            ))}
          </Section>
        )}
      </div>
      <aside className={styles.catalogSlip}>
        <dl className={styles.catalogFacts}>
          <Fact label="Círculo">
            {circleLabel(ritual.circle)} · {CIRCLE_COST[ritual.circle] ?? "?"} PE
          </Fact>
          <Fact label="Elemento">
            <span className={styles.catalogElement}>
              <span
                className={styles.catalogElementDot}
                style={{ background: elementColor(ritual.element) }}
              />
              {elementLabel(ritual.element) ?? humanize(ritual.element)}
            </span>
          </Fact>
          {ritual.execution && <Fact label="Execução">{ritual.execution}</Fact>}
          {ritual.range && <Fact label="Alcance">{ritual.range}</Fact>}
          {ritual.target && <Fact label="Alvo">{ritual.target}</Fact>}
          {ritual.duration && <Fact label="Duração">{ritual.duration}</Fact>}
          {ritual.resistance && <Fact label="Resistência">{ritual.resistance}</Fact>}
        </dl>
      </aside>
    </div>
  );
}

const UPGRADE_TARGETS: Record<string, string> = {
  arma: "Armas",
  municao: "Munições",
  protecao: "Proteções",
  acessorio: "Utensílios e vestimentas",
};

function UpgradeReading({ upgrade }: { upgrade: UpgradeDef }) {
  return (
    <div className={styles.catalogBody}>
      <div className={styles.catalogMain}>
        <p className={styles.catalogProse}>{upgrade.description}</p>
      </div>
      <aside className={styles.catalogSlip}>
        <dl className={styles.catalogFacts}>
          <Fact label="Tipo">{upgradeTypeLabel(upgrade.type)}</Fact>
          <Fact label="Para">{UPGRADE_TARGETS[upgrade.target] ?? upgrade.target}</Fact>
          {upgrade.type === "maldicao" && (
            <Fact label="Elemento">
              <span className={styles.catalogElement}>
                <span
                  className={styles.catalogElementDot}
                  style={{ background: elementColor(upgrade.element) }}
                />
                {elementLabel(upgrade.element) ?? "Varia"}
              </span>
            </Fact>
          )}
          {upgrade.type === "modificacao" && <Fact label="Categoria">+I no item</Fact>}
        </dl>
      </aside>
    </div>
  );
}

function ConditionReading({ condition }: { condition: ConditionDef }) {
  const group = conditionGroupLabel(condition.group);
  return (
    <div className={styles.catalogBody}>
      <div className={styles.catalogMain}>
        <p className={styles.catalogProse}>{condition.description}</p>
      </div>
      {group && (
        <aside className={styles.catalogSlip}>
          <dl className={styles.catalogFacts}>
            <Fact label="Tipo">Condição de {group.toLowerCase()}</Fact>
          </dl>
        </aside>
      )}
    </div>
  );
}

export function Reading({ entry, kindLabel, catalog, entries }: ReadingProps) {
  const details = readDetails(entry);
  const origin = entry.kind === "origin" ? catalog.findOrigin(entry.slug) : null;
  const klass = entry.kind === "class" ? catalog.findClass(entry.slug) : null;
  const trail = entry.kind === "trail" ? catalog.findTrail(entry.slug) : null;
  const power = entry.kind === "power" ? catalog.findPower(entry.slug) : null;
  const patente = entry.kind === "patente" ? catalog.findPatente(entry.slug) : null;
  const weapon = entry.kind === "weapon" ? catalog.findWeapon(entry.slug) : null;
  const ritual = entry.kind === "ritual" ? catalog.findRitual(entry.slug) : null;
  const upgrade = entry.kind === "upgrade" ? catalog.findUpgrade(entry.slug) : null;
  const condition = entry.kind === "condition" ? catalog.findCondition(entry.slug) : null;
  const typed =
    origin ?? klass ?? trail ?? power ?? patente ?? weapon ?? ritual ?? upgrade ?? condition;

  return (
    <article
      className={styles.catalogReading}
      aria-label={entry.name}
      data-plain={!typed || undefined}
    >
      <header className={styles.catalogHead}>
        <h2 className={styles.catalogReadingName}>{entry.name}</h2>
        <p className={styles.catalogSource}>
          <b>{kindLabel}</b> · {sourceLine(entry, details)}
        </p>
      </header>
      {origin && <OriginReading origin={origin} catalog={catalog} />}
      {klass && <ClassReading klass={klass} details={details} catalog={catalog} />}
      {trail && <TrailReading trail={trail} details={details} catalog={catalog} />}
      {power && <PowerReading power={power} details={details} catalog={catalog} />}
      {patente && (
        <PatenteReading patente={patente} details={details} catalog={catalog} entries={entries} />
      )}
      {weapon && <WeaponReading weapon={weapon} />}
      {ritual && <RitualReading ritual={ritual} />}
      {upgrade && <UpgradeReading upgrade={upgrade} />}
      {condition && <ConditionReading condition={condition} />}
      {!typed && (
        <div className={styles.catalogMain}>
          <RulesReading data={entry.data} />
        </div>
      )}
    </article>
  );
}
