import { IconCheck, IconMilitaryRank, IconMinus, IconPlus, IconTool } from "@tabler/icons-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { InlineEditor, Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { ICON_BUTTON_ICON } from "@/components/controlClasses";
import { IconButton } from "@/components/IconButton";
import { OptionsMenu } from "@/components/OptionsMenu";
import { elementLabel } from "@/utils/ordem/skills";
import { Choice } from "@/components/PaperControls";
import { NumberField } from "@/components/NumberField";
import { categoryLabel, creditLabel } from "@/utils/catalog/details";
import type { CharacterData, InventoryItem } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { VARIANT_KEY } from "@/utils/campaigns/homebrew/homebrewDefaults";
import { CreateForm } from "./CreateForm";
import { EntryBody } from "./EntryCard";
import { RichValue } from "@/components/RichValue";
import {
  carryLimit,
  inventoryLoad,
  ITEM_CATEGORIES,
  ITEM_UPGRADE_TARGETS,
  itemsByCategory,
  patente,
} from "@/utils/characters/sheet";
import {
  fromItem,
  ITEM_KIND_LABEL,
  ITEM_VARIANTS,
  toItem,
  weaponAttack,
} from "@/utils/characters/sheetForms";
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

const ITEMS: EntryLens<InventoryItem> = {
  read: (data) => data.inventory.items,
  write: (data, items) => ({ ...data, inventory: { ...data.inventory, items } }),
};

interface InventoryProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  onChange: SheetUpdate;
}

const AUTO_RANK = "auto";

const wears = (item: InventoryItem) => item.kind === "protecao" || (item.upgrades?.length ?? 0) > 0;

function itemSummary(item: InventoryItem) {
  return [
    ITEM_KIND_LABEL[item.kind ?? "geral"],
    item.kind === "amaldicoado" && elementLabel(item.element),
    item.kind === "protecao" && `Defesa +${item.defense ?? 0}`,
    `${item.slots} ${item.slots === 1 ? "espaço" : "espaços"}`,
    item.kind !== "municao" && item.quantity > 1 && `×${item.quantity}`,
    ...(item.upgrades ?? []).map((upgrade) => upgrade.name),
  ]
    .filter(Boolean)
    .join(" · ");
}

function ItemSide({
  item,
  onChange,
}: {
  item: InventoryItem;
  onChange: (patch: Partial<InventoryItem>) => void;
}) {
  if (item.kind === "municao") {
    return (
      <div
        className="flex flex-none items-center gap-1.5"
        role="group"
        aria-label={`Quantidade de ${item.name}`}
      >
        <IconButton
          label="Gastar um"
          className="[&_svg]:size-4"
          disabled={item.quantity <= 0}
          onClick={() => onChange({ quantity: item.quantity - 1 })}
        >
          <IconMinus aria-hidden="true" />
        </IconButton>
        <b
          className="min-w-[30px] text-center text-[length:var(--text-xl)] leading-[1.35] font-normal tabular-nums [font-family:var(--font-stencil)]"
          role="status"
        >
          {item.quantity}
        </b>
        <IconButton
          label="Pôr mais um"
          className="[&_svg]:size-4"
          onClick={() => onChange({ quantity: item.quantity + 1 })}
        >
          <IconPlus aria-hidden="true" />
        </IconButton>
      </div>
    );
  }
  return (
    wears(item) && (
      <button
        type="button"
        className="inline-flex flex-none items-center justify-center gap-2 min-w-28 min-h-8 pointer-coarse:min-h-11 py-0 px-3 [font:600_var(--text-sm)/1.35_var(--font-sans)] whitespace-nowrap text-text border border-line-strong rounded-sm not-aria-pressed:bg-raised not-aria-pressed:hover:bg-hover-raised aria-pressed:not-hover:bg-brand-soft aria-pressed:hover:bg-[#b026ff40] aria-pressed:shadow-[inset_0_0_0_1px_var(--brand)] [&_svg]:size-4 [&_svg]:text-brand-ink [transition:background-color_var(--duration-state)_var(--ease-out)] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
        aria-pressed={item.equipped}
        onClick={() => onChange({ equipped: !item.equipped })}
      >
        {item.equipped && <IconCheck aria-hidden="true" />}
        {item.equipped ? "Equipado" : "Equipar"}
      </button>
    )
  );
}

function ItemRow({
  item,
  onChange,
  onUpgrade,
  onEdit,
  onRemove,
}: {
  item: InventoryItem;
  onChange: (patch: Partial<InventoryItem>) => void;
  onUpgrade: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <li className="@container/entry min-w-0 not-first:border-t not-first:border-line">
      <div className="flex items-center gap-3 min-h-16 py-2.5">
        <button
          type="button"
          className="flex-1 min-w-0 min-h-0 pointer-coarse:min-h-11 p-0 text-left text-text bg-transparent border-0 rounded-sm cursor-pointer text-[length:var(--text-md)] leading-[1.35] font-medium wrap-anywhere [&_strong]:block [&_strong]:text-[length:var(--text-control)] [&_strong]:font-bold [&_span]:text-muted [@media(hover:hover)]:hover:[&_strong]:underline underline-offset-4 decoration-line-strong focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <strong>{item.name}</strong>
          <span>{itemSummary(item)}</span>
        </button>
        <ItemSide item={item} onChange={onChange} />
        <OptionsMenu
          label={`Mais ações de ${item.name}`}
          triggerClassName={ICON_BUTTON_ICON}
          options={[
            { label: "Editar", onSelect: onEdit },
            { label: "Remover", danger: true, onSelect: onRemove },
          ]}
        />
      </div>
      <div
        className="border-line rounded-md overflow-hidden data-entry-open:mb-3 data-entry-open:border [&>div>div>div]:border-t-0"
        data-entry-open={open || undefined}
      >
        <EntryBody
          open={open}
          name={item.name}
          imageAssetId={item.imageAssetId}
          facts={[
            ["Categoria", categoryLabel(Number(item.category) || 0)],
            ["Espaços", String(item.slots)],
            ["Quantidade", item.quantity === 1 ? "" : String(item.quantity)],
            ["Defesa", item.kind === "protecao" ? `+${item.defense ?? 0}` : ""],
          ]}
          actions={
            <Button tone="secondary" onClick={onUpgrade}>
              <IconTool aria-hidden="true" />
              Pôr melhoria
            </Button>
          }
        >
          {((item.upgrades?.length ?? 0) > 0 || item.notes) && (
            <>
              {(item.upgrades?.length ?? 0) > 0 && (
                <ul className={`${PANEL_LIST} grid gap-1 [&_b]:text-text`}>
                  {item.upgrades?.map((upgrade) => (
                    <li key={upgrade.id ?? upgrade.name}>
                      <b>{upgrade.name}</b>
                      {upgrade.description && ` ${upgrade.description}`}
                    </li>
                  ))}
                </ul>
              )}
              {item.notes && <RichValue value={item.notes} />}
            </>
          )}
        </EntryBody>
      </div>
    </li>
  );
}

function CategoryLimits({ data, catalog }: { data: CharacterData; catalog: OrdemCatalog }) {
  const rank = patente(data, catalog);
  const carried = itemsByCategory(data);
  return (
    <table className="w-full border-collapse [font:400_var(--text-sm)/1_var(--font-sans)] [&_:is(th,td)]:py-[5px] [&_:is(th,td)]:px-1.5 [&_:is(th,td)]:border [&_:is(th,td)]:border-line [&_th]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_th]:text-muted [&_thead_th]:text-center [&_tbody_th]:text-left [&_td]:text-center [&_td]:[font:400_var(--text-lg)/1_var(--font-stencil)] [&_td[data-over]]:text-danger">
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

function RankField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 m-0 min-w-0 [font:400_var(--text-lg)/1.3_var(--font-sans)] [&>span]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&>span]:text-muted [&_b]:[font:800_var(--text-display-sm)/1.3_var(--font-sans)]">
      <span>{label}</span>
      {children}
    </div>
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
      <div className="grid grid-cols-2 gap-y-3 gap-x-[18px]">
        <RankField label="Prestígio">
          <NumberField
            aria-label="Prestígio"
            live
            stepLabel="prestígio"
            value={inventory.prestige}
            min={0}
            onCommit={(prestige) => set({ prestige })}
          />
        </RankField>
        <RankField label="Crédito">
          <NumberField
            aria-label="Crédito"
            live
            stepLabel="crédito"
            value={inventory.credit}
            min={0}
            onCommit={(credit) => set({ credit })}
          />
        </RankField>
        <RankField label="Limite de crédito">
          <b>{rank ? creditLabel(rank.creditLimit) : "—"}</b>
        </RankField>
      </div>
      <div className="grid gap-1.5 [&>span]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_small]:[font:400_var(--text-xs)/1.3_var(--font-sans)] [&_small]:text-muted">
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
    <div
      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 data-over:text-danger text-[length:var(--text-md)] leading-[1.35] font-semibold [&_b]:font-normal [&_b]:[font-family:var(--font-stencil)] [&_b]:tabular-nums [&_small]:col-span-full [&_small]:text-[length:var(--text-sm)]"
      data-over={load > limit || undefined}
    >
      <span>Carga</span>
      <span
        className="h-2 p-px bg-bg border border-line-strong rounded-full overflow-hidden [&>i]:block [&>i]:h-full [&>i]:w-(--fill) [&>i]:rounded-full [&>i]:bg-text [&>i]:[transition:width_var(--duration-state)_var(--ease-out)]"
        aria-hidden="true"
        style={{ "--fill": `${Math.min(1, limit ? load / limit : 0) * 100}%` } as CSSProperties}
      >
        <i />
      </span>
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
    <Card label="Inventário" editor={editor}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <AddBar catalogLabel="Item do livro" createLabel="Criar item" onAdd={adding.start} />
        <Button tone="secondary" onClick={() => setRankOpen(true)}>
          <IconMilitaryRank aria-hidden="true" />
          Patente: {patente(data, catalog)?.name ?? "—"}
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-2">
        <LoadMeter data={data} />
        {inventory.items.length === 0 ? (
          <Empty>Mochila vazia.</Empty>
        ) : (
          <ul className={PANEL_LIST} aria-label="Itens">
            {inventory.items.map((item, index) => (
              <ItemRow
                key={item.uid}
                item={item}
                onChange={(patch) => changeItem(index, patch)}
                onUpgrade={() => setUpgrading(index)}
                onEdit={() => setEditing(index)}
                onRemove={() => removeWithUndo(onChange, ITEMS, index, item.name)}
              />
            ))}
          </ul>
        )}
      </div>
      <InventoryPicker {...adding.control("catalog")} data={data} catalog={catalog} onPick={take} />
      <UpgradePicker
        open={upgraded !== undefined}
        onOpenChange={(open) => !open && setUpgrading(null)}
        catalog={catalog}
        targets={ITEM_UPGRADE_TARGETS[upgraded?.kind ?? "geral"]}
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
