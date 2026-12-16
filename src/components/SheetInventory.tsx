import { IconMilitaryRank, IconTool } from "@tabler/icons-react";
import { useState, type CSSProperties } from "react";
import { InlineEditor, Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Choice } from "@/components/PaperControls";
import { NumberField } from "@/components/NumberField";
import { categoryLabel, creditLabel } from "@/utils/catalog/details";
import type { CharacterData, InventoryItem, ItemKind } from "@/types/character";
import type { OrdemCatalog, UpgradeTarget } from "@/types/ordem";
import { VARIANT_KEY } from "@/utils/campaigns/homebrew/homebrewDefaults";
import { CreateForm } from "./CreateForm";
import { EntryCard, EntryList } from "./EntryCard";
import { RichValue } from "@/components/RichValue";
import {
  carryLimit,
  inventoryLoad,
  ITEM_CATEGORIES,
  itemsByCategory,
  patente,
} from "@/utils/characters/sheet";
import { fromItem, ITEM_VARIANTS, toItem, weaponAttack } from "@/utils/characters/sheetForms";
import {
  AddBar,
  Empty,
  removeWithUndo,
  useAdding,
  type EntryLens,
  type SheetUpdate,
} from "./SheetCards";
import { InventoryPicker, UpgradePicker } from "./SheetPickers";
import { PANEL_MUTED, PANEL_LIST } from "@/components/panelClasses";

const LIMITS = [
  "w-full border-collapse [font:400_var(--text-sm)/1_var(--font-sans)] [&_:is(th,td)]:py-[5px]",
  "[&_:is(th,td)]:px-1.5 [&_:is(th,td)]:border [&_:is(th,td)]:border-line",
  "[&_th]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_th]:text-muted [&_thead_th]:text-center",
  "[&_tbody_th]:text-left [&_td]:text-center [&_td]:[font:400_var(--text-lg)/1_var(--font-stencil)]",
  "[&_td[data-over]]:text-danger",
].join(" ");

const RANK_GRID = "grid grid-cols-2 gap-y-3 gap-x-[18px]";

const RANK_FIELD = [
  "grid gap-1 m-0 min-w-0 [font:400_var(--text-lg)/1.3_var(--font-sans)]",
  "[&>span]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&>span]:text-muted",
  "[&_b]:[font:800_var(--text-display-sm)/1.3_var(--font-sans)]",
].join(" ");

const RANK_PICK = [
  "grid gap-1.5 [&>span]:[font:600_var(--text-xs)/1.2_var(--font-sans)]",
  "[&_small]:[font:400_var(--text-xs)/1.3_var(--font-sans)] [&_small]:text-muted",
].join(" ");

const LOAD_METER = [
  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-y-1 gap-x-2.5 py-2 px-2.5 bg-bg border",
  "border-line-strong rounded-sm data-over:text-danger",
  "[&>span:first-child]:[font:600_var(--text-xs)/1_var(--font-sans)]",
  "[&_b]:[font:400_var(--text-xl)/1_var(--font-stencil)] [&_small]:col-span-full",
  "[&_small]:[font:700_var(--text-micro)/1.2_var(--font-sans)]",
].join(" ");

const LOAD_BAR = [
  "relative h-2.5 border border-line-strong rounded-sm before:absolute before:inset-px before:bg-text",
  "before:[clip-path:inset(0_calc(100%-var(--fill)*100%)_0_0)]",
  "before:[transition:clip-path_var(--duration-state)_var(--ease-out)]",
].join(" ");

const ADD_ROW = "flex flex-wrap items-start justify-between gap-2";

const WEAR = [
  "h-7 py-0 px-2.5 [font:600_var(--text-xs)/1_var(--font-sans)] text-muted bg-bg border border-dashed",
  "border-line-strong rounded-sm aria-pressed:text-text aria-pressed:bg-brand-soft",
  "aria-pressed:border-solid aria-pressed:border-brand focus-visible:[outline:2px_solid_var(--brand)]",
  "focus-visible:outline-offset-2",
].join(" ");

const ITEM_UPGRADES = `${PANEL_LIST} grid gap-1 [&_b]:text-text`;

const ITEMS: EntryLens<InventoryItem> = {
  read: (data) => data.inventory.items,
  write: (data, items) => ({ ...data, inventory: { ...data.inventory, items } }),
};

interface InventoryProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  onChange: SheetUpdate;
}

const UPGRADE_TARGETS: Record<ItemKind, UpgradeTarget[]> = {
  geral: ["acessorio"],
  arma: ["arma"],
  protecao: ["protecao"],
  municao: ["municao"],
  amaldicoado: ["arma", "protecao", "acessorio"],
};

const AUTO_RANK = "auto";

const wears = (item: InventoryItem) => item.kind === "protecao" || (item.upgrades?.length ?? 0) > 0;

function itemSummary(item: InventoryItem) {
  return [
    `categoria ${categoryLabel(Number(item.category) || 0)}`,
    `${item.slots} ${item.slots === 1 ? "espaço" : "espaços"}`,
    item.quantity > 1 && `×${item.quantity}`,
    item.kind === "protecao" && `Defesa +${item.defense ?? 0}`,
    (item.upgrades?.length ?? 0) > 0 && item.upgrades?.map((upgrade) => upgrade.name).join(", "),
  ]
    .filter(Boolean)
    .join(" · ");
}

function CategoryLimits({ data, catalog }: { data: CharacterData; catalog: OrdemCatalog }) {
  const rank = patente(data, catalog);
  const carried = itemsByCategory(data);
  return (
    <table className={LIMITS}>
      <thead>
        <tr>
          <th scope="col">Categoria</th>
          {ITEM_CATEGORIES.map((label) => (
            <th key={label} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Limite da patente</th>
          {ITEM_CATEGORIES.map((label) => (
            <td key={label}>{rank?.itemLimits[label] ?? "—"}</td>
          ))}
        </tr>
        <tr>
          <th scope="row">Na mochila</th>
          {ITEM_CATEGORIES.map((label) => (
            <td
              key={label}
              data-over={(carried[label] ?? 0) > (rank?.itemLimits[label] ?? Infinity) || undefined}
            >
              {carried[label] ?? 0}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

function RankEditor({
  data,
  catalog,
  onChange,
  onClose,
}: InventoryProps & { onClose: () => void }) {
  const rank = patente(data, catalog);
  const inventory = data.inventory;
  const set = (patch: Partial<CharacterData["inventory"]>) =>
    onChange({ ...data, inventory: { ...inventory, ...patch } });
  return (
    <InlineEditor title="Patente e limites" onCancel={onClose}>
      <p className={PANEL_MUTED}>
        A patente decide quanto crédito você pede e quantos itens de cada categoria pode levar numa
        missão. Ela sai do prestígio, mas o mestre pode dar outra.
      </p>
      <div className={RANK_GRID}>
        <div className={RANK_FIELD}>
          <span>Prestígio</span>
          <NumberField
            aria-label="Prestígio"
            live
            stepLabel="prestígio"
            value={inventory.prestige}
            min={0}
            onCommit={(prestige) => set({ prestige })}
          />
        </div>
        <div className={RANK_FIELD}>
          <span>Crédito</span>
          <NumberField
            aria-label="Crédito"
            live
            stepLabel="crédito"
            value={inventory.credit}
            min={0}
            onCommit={(credit) => set({ credit })}
          />
        </div>
        <p className={RANK_FIELD}>
          <span>Limite de crédito</span>
          <b>{rank ? creditLabel(rank.creditLimit) : "—"}</b>
        </p>
      </div>
      <div className={RANK_PICK}>
        <span>Patente</span>
        <Choice
          label="Patente"
          value={inventory.rank ?? AUTO_RANK}
          options={[
            { value: AUTO_RANK, label: "Pelo prestígio" },
            ...catalog.patentes.map((entry) => ({ value: entry.id, label: entry.name })),
          ]}
          onChange={(value) => set({ rank: value === AUTO_RANK ? null : value })}
        />
        <small>
          {inventory.rank
            ? `Escolhida à mão: ${rank?.name ?? "—"}.`
            : `Pelo prestígio: ${rank?.name ?? "—"}.`}
        </small>
      </div>
      <CategoryLimits data={data} catalog={catalog} />
    </InlineEditor>
  );
}

function LoadMeter({ data }: { data: CharacterData }) {
  const load = inventoryLoad(data);
  const limit = carryLimit(data);
  return (
    <div className={LOAD_METER} data-over={load > limit || undefined}>
      <span>Carga</span>
      <span
        className={LOAD_BAR}
        aria-hidden="true"
        style={{ "--fill": Math.min(1, limit ? load / limit : 0) } as CSSProperties}
      />
      <b>
        {load}/{limit}
      </b>
      {load > limit && <small>sobrecarregado</small>}
    </div>
  );
}

export function InventoryCard({ data, catalog, onChange }: InventoryProps) {
  const adding = useAdding();
  const [editing, setEditing] = useState<number | null>(null);
  const [upgrading, setUpgrading] = useState<number | null>(null);
  const [rankOpen, setRankOpen] = useState(false);
  const inventory = data.inventory;
  const edited = editing === null ? undefined : inventory.items[editing];
  const upgraded = upgrading === null ? undefined : inventory.items[upgrading];
  const setItems = (items: InventoryItem[]) =>
    onChange({ ...data, inventory: { ...inventory, items } });
  const changeItem = (index: number, patch: Partial<InventoryItem>) =>
    setItems(inventory.items.map((entry, at) => (at === index ? { ...entry, ...patch } : entry)));
  const take = (item: InventoryItem) => {
    setItems([...inventory.items, item]);
    adding.stop();
  };
  const editor = adding.creating ? (
    <CreateForm
      title="Criar item"
      variants={ITEM_VARIANTS}
      catalog={catalog}
      onClose={adding.stop}
      onSave={(values) => {
        const item = toItem(values);
        onChange({
          ...data,
          inventory: { ...inventory, items: [...inventory.items, item] },
          attacks:
            values[VARIANT_KEY] === "arma" ? [...data.attacks, weaponAttack(values)] : data.attacks,
        });
      }}
    />
  ) : edited ? (
    <CreateForm
      title="Editar item"
      variants={ITEM_VARIANTS}
      catalog={catalog}
      values={fromItem(edited)}
      onClose={() => setEditing(null)}
      onSave={(values) =>
        setItems(inventory.items.map((item, at) => (at === editing ? toItem(values, item) : item)))
      }
    />
  ) : (
    rankOpen && (
      <RankEditor
        data={data}
        catalog={catalog}
        onChange={onChange}
        onClose={() => setRankOpen(false)}
      />
    )
  );
  return (
    <Card label="Inventário" meta={inventory.items.length || undefined} editor={editor}>
      <div className={ADD_ROW}>
        <AddBar catalogLabel="Item do livro" createLabel="Criar item" onAdd={adding.start} />
        <Button tone="secondary" onClick={() => setRankOpen(true)}>
          <IconMilitaryRank aria-hidden="true" />
          Patente: {patente(data, catalog)?.name ?? "—"}
        </Button>
      </div>
      <LoadMeter data={data} />
      {inventory.items.length === 0 ? (
        <Empty>Mochila vazia.</Empty>
      ) : (
        <EntryList label="Itens">
          {inventory.items.map((item, index) => {
            const kind = item.kind ?? "geral";
            return (
              <li key={item.uid}>
                <EntryCard
                  kind={kind}
                  element={kind === "amaldicoado" ? item.element || null : null}
                  name={item.name}
                  imageAssetId={item.imageAssetId}
                  summary={itemSummary(item)}
                  quick={
                    wears(item) && (
                      <button
                        type="button"
                        className={WEAR}
                        aria-pressed={item.equipped}
                        onClick={() => changeItem(index, { equipped: !item.equipped })}
                      >
                        {kind === "protecao" ? "Vestida" : "Em uso"}
                      </button>
                    )
                  }
                  facts={[
                    ["Categoria", categoryLabel(Number(item.category) || 0)],
                    ["Espaços", String(item.slots)],
                    ["Quantidade", item.quantity > 1 ? String(item.quantity) : ""],
                    ["Defesa", kind === "protecao" ? `+${item.defense ?? 0}` : ""],
                  ]}
                  actions={
                    <Button tone="secondary" onClick={() => setUpgrading(index)}>
                      <IconTool aria-hidden="true" />
                      Pôr melhoria
                    </Button>
                  }
                  onEdit={() => setEditing(index)}
                  onRemove={() => removeWithUndo(onChange, ITEMS, index, item.name)}
                >
                  {(item.upgrades?.length ?? 0) > 0 && (
                    <ul className={ITEM_UPGRADES}>
                      {item.upgrades?.map((upgrade) => (
                        <li key={upgrade.id ?? upgrade.name}>
                          <b>{upgrade.name}</b>
                          {upgrade.description && ` ${upgrade.description}`}
                        </li>
                      ))}
                    </ul>
                  )}
                  {item.notes && <RichValue value={item.notes} />}
                </EntryCard>
              </li>
            );
          })}
        </EntryList>
      )}
      <InventoryPicker {...adding.control("catalog")} data={data} catalog={catalog} onPick={take} />
      <UpgradePicker
        open={upgraded !== undefined}
        onOpenChange={(open) => !open && setUpgrading(null)}
        catalog={catalog}
        targets={UPGRADE_TARGETS[upgraded?.kind ?? "geral"]}
        taken={new Set(upgraded?.upgrades?.flatMap((upgrade) => (upgrade.id ? [upgrade.id] : [])))}
        onPick={(upgrade) => {
          if (upgrading !== null && upgraded) {
            changeItem(upgrading, {
              upgrades: [
                ...(upgraded.upgrades ?? []),
                { id: upgrade.id, name: upgrade.name, description: upgrade.description },
              ],
            });
          }
          setUpgrading(null);
        }}
      />
    </Card>
  );
}
