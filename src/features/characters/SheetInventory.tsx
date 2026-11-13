import { IconMilitaryRank, IconTool } from "@tabler/icons-react";
import { useState, type CSSProperties } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { Choice } from "@/components/PaperControls";
import { NumberField } from "@/components/NumberField";
import { categoryLabel, creditLabel } from "@/features/catalog/details";
import type { CharacterData, InventoryItem, ItemKind } from "@/types/character";
import type { OrdemCatalog, UpgradeTarget, WeaponDef } from "@/types/ordem";
import { CreateDialog, VARIANT_KEY } from "./CreateDialog";
import { EntryCard, EntryList } from "./EntryCard";
import {
  carryLimit,
  inventoryLoad,
  ITEM_CATEGORIES,
  itemsByCategory,
  patente,
  weaponItem,
} from "./sheet";
import { fromItem, ITEM_VARIANTS, toItem, weaponAttack } from "./sheetForms";
import {
  AddBar,
  Card,
  Empty,
  removeWithUndo,
  useAdding,
  type EntryLens,
  type SheetUpdate,
} from "./SheetCards";
import { UpgradePicker, WeaponPicker } from "./SheetPickers";
import styles from "./characters.module.scss";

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
    <table className={styles.charactersLimits}>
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

function RankDialog({
  open,
  onOpenChange,
  data,
  catalog,
  onChange,
}: InventoryProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const rank = patente(data, catalog);
  const inventory = data.inventory;
  const set = (patch: Partial<CharacterData["inventory"]>) =>
    onChange({ ...data, inventory: { ...inventory, ...patch } });
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Patente e limites" wide>
      <p className={styles.charactersHint}>
        A patente decide quanto crédito você pede e quantos itens de cada categoria pode levar numa
        missão. Ela sai do prestígio, mas o mestre pode dar outra.
      </p>
      <div className={styles.charactersRankGrid}>
        <label className={styles.charactersRankField}>
          <span>Prestígio</span>
          <NumberField
            className={styles.charactersField}
            live
            value={inventory.prestige}
            min={0}
            onCommit={(prestige) => set({ prestige })}
          />
        </label>
        <label className={styles.charactersRankField}>
          <span>Crédito</span>
          <NumberField
            className={styles.charactersField}
            live
            value={inventory.credit}
            min={0}
            onCommit={(credit) => set({ credit })}
          />
        </label>
        <p className={styles.charactersRankField}>
          <span>Limite de crédito</span>
          <b>{rank ? creditLabel(rank.creditLimit) : "—"}</b>
        </p>
      </div>
      <div className={styles.charactersRankPick}>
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
    </Dialog>
  );
}

function LoadMeter({ data }: { data: CharacterData }) {
  const load = inventoryLoad(data);
  const limit = carryLimit(data);
  return (
    <div className={styles.charactersLoadMeter} data-over={load > limit || undefined}>
      <span>Carga</span>
      <span
        className={styles.charactersLoadBar}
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
  const take = (weapon: WeaponDef) => {
    setItems([...inventory.items, weaponItem(weapon)]);
    adding.stop();
  };

  return (
    <Card title="Inventário" meta={inventory.items.length || undefined}>
      <div className={styles.charactersAddRow}>
        <AddBar catalogLabel="Item do catálogo" createLabel="Criar item" onAdd={adding.start} />
        <Button tone="outline" onClick={() => setRankOpen(true)}>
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
                        className={styles.charactersWear}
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
                    <Button tone="outline" onClick={() => setUpgrading(index)}>
                      <IconTool aria-hidden="true" />
                      Pôr melhoria
                    </Button>
                  }
                  onEdit={() => setEditing(index)}
                  onRemove={() => removeWithUndo(onChange, ITEMS, index, item.name)}
                >
                  {(item.upgrades?.length ?? 0) > 0 && (
                    <ul className={styles.charactersItemUpgrades}>
                      {item.upgrades?.map((upgrade) => (
                        <li key={upgrade.id ?? upgrade.name}>
                          <b>{upgrade.name}</b>
                          {upgrade.description && ` ${upgrade.description}`}
                        </li>
                      ))}
                    </ul>
                  )}
                  {item.notes && <p>{item.notes}</p>}
                </EntryCard>
              </li>
            );
          })}
        </EntryList>
      )}
      <RankDialog
        open={rankOpen}
        onOpenChange={setRankOpen}
        data={data}
        catalog={catalog}
        onChange={onChange}
      />
      <WeaponPicker
        {...adding.control("catalog")}
        onlyItem
        data={data}
        catalog={catalog}
        onPick={take}
      />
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
      <CreateDialog
        {...adding.control("create")}
        title="Criar item"
        variants={ITEM_VARIANTS}
        catalog={catalog}
        onCreate={(values) => {
          const item = toItem(values);
          onChange({
            ...data,
            inventory: { ...inventory, items: [...inventory.items, item] },
            attacks:
              values[VARIANT_KEY] === "arma"
                ? [...data.attacks, weaponAttack(values)]
                : data.attacks,
          });
        }}
      />
      <CreateDialog
        open={edited !== undefined}
        onOpenChange={(open) => !open && setEditing(null)}
        title="Editar item"
        submitLabel="Salvar"
        variants={ITEM_VARIANTS}
        catalog={catalog}
        values={edited && fromItem(edited)}
        onCreate={(values) =>
          setItems(
            inventory.items.map((item, at) => (at === editing ? toItem(values, item) : item)),
          )
        }
      />
    </Card>
  );
}
