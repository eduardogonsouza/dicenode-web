import {
  IconBolt,
  IconPentagram,
  IconPhoto,
  IconShield,
  IconSword,
  IconTrash,
} from "@tabler/icons-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { DialogActions } from "@/components/Dialog";
import { Choice } from "@/components/PaperControls";
import { VARIANT_KEY, type CreatedValues } from "@/features/characters/createdValues";
import { useImageUpload } from "@/features/characters/ImageField";
import {
  ItemEntry,
  PowerEntry,
  RitualEntry,
  ritualOf,
  WeaponEntry,
} from "@/features/characters/SheetPickers";
import { buildOrdemCatalog, CAMPAIGN_SOURCE } from "@/features/ordem/catalog";
import type { HomebrewKind } from "@/types/homebrew";
import { homebrewData } from "./homebrew";
import { Details, Essentials } from "./HomebrewFields";
import { ITEM_VARIANTS, startingValues } from "./homebrewDefaults";
import styles from "../../pages.module.scss";

const KINDS = [
  { kind: "weapon", label: "Arma", icon: IconSword },
  { kind: "item", label: "Item", icon: IconShield },
  { kind: "power", label: "Poder", icon: IconBolt },
  { kind: "ritual", label: "Ritual", icon: IconPentagram },
] as const;

interface PreviewProps {
  values: CreatedValues;
  onImage: (assetId: string) => void;
}

function ImagePick({ assetId, onImage }: { assetId: string; onImage: (assetId: string) => void }) {
  const { uploading, error, input, pick } = useImageUpload(onImage);
  return (
    <div className={styles.homebrewImagePick}>
      <Button tone="outline" disabled={uploading} onClick={pick}>
        <IconPhoto aria-hidden="true" />
        {uploading ? "Enviando…" : assetId ? "Trocar imagem" : "Pôr imagem"}
      </Button>
      {assetId && !uploading && (
        <Button tone="outline" onClick={() => onImage("")}>
          <IconTrash aria-hidden="true" />
          Tirar imagem
        </Button>
      )}
      {input}
      {error && (
        <p className={styles.homebrewImageError} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function Preview({ values, onImage }: PreviewProps) {
  const draft = homebrewData(values);
  const catalog = buildOrdemCatalog([
    {
      id: "preview",
      kind: draft.kind,
      slug: "preview",
      name: draft.name || "Sem nome",
      source: CAMPAIGN_SOURCE,
      ownerId: null,
      campaignId: "preview",
      data: draft.data,
    },
  ]);
  const [weapon] = catalog.weapons;
  const [item] = catalog.items;
  const [power] = catalog.powers;
  const [ritual] = catalog.rituals;
  return (
    <section className={styles.homebrewPreview} aria-label="Como fica na ficha">
      <div className={styles.homebrewPreviewHead}>
        <span className={styles.homebrewFieldLabel}>Como fica na ficha</span>
        <ImagePick assetId={values.imageAssetId ?? ""} onImage={onImage} />
      </div>
      <ul className={styles.homebrewPreviewList}>
        <li>
          {weapon && <WeaponEntry weapon={weapon} defaultOpen />}
          {item && <ItemEntry item={item} defaultOpen />}
          {power && <PowerEntry power={power} defaultOpen />}
          {ritual && <RitualEntry ritual={ritualOf(ritual)} defaultOpen />}
        </li>
      </ul>
    </section>
  );
}

interface KindTabsProps {
  kind: HomebrewKind;
  onPick: (kind: HomebrewKind) => void;
}

function KindTabs({ kind, onPick }: KindTabsProps) {
  return (
    <div className={styles.homebrewKinds} role="group" aria-label="O que é">
      {KINDS.map(({ kind: option, label, icon: Icon }) => (
        <button
          key={option}
          type="button"
          className={styles.homebrewKind}
          aria-pressed={option === kind}
          onClick={() => onPick(option)}
        >
          <Icon aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

interface HomebrewFormProps {
  kind: HomebrewKind;
  values: CreatedValues | undefined;
  editing: boolean;
  pending: boolean;
  onCancel: () => void;
  onSave: (values: CreatedValues) => void;
}

export function HomebrewForm({
  kind: firstKind,
  values: given,
  editing,
  pending,
  onCancel,
  onSave,
}: HomebrewFormProps) {
  const [kind, setKind] = useState(firstKind);
  const [values, setValues] = useState(() => startingValues(firstKind, given ?? {}));
  const set = (key: string, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  const pickKind = (next: HomebrewKind) => {
    setKind(next);
    setValues((current) => startingValues(next, { name: current.name ?? "" }));
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (values.name?.trim()) onSave(values);
  };

  return (
    <form className={styles.homebrewForm} onSubmit={submit}>
      {!editing && <KindTabs kind={kind} onPick={pickKind} />}
      {kind === "item" && (
        <Choice
          label="Tipo de item"
          value={values[VARIANT_KEY] ?? "geral"}
          options={ITEM_VARIANTS}
          onChange={(variant) =>
            setValues((current) => startingValues("item", { ...current, [VARIANT_KEY]: variant }))
          }
        />
      )}
      <label className={styles.homebrewName}>
        <span className={styles.homebrewFieldLabel}>Nome</span>
        <input
          className={styles.homebrewNameInput}
          value={values.name ?? ""}
          placeholder="Dê um nome"
          required
          onChange={(event) => set("name", event.target.value)}
        />
      </label>
      <Preview values={values} onImage={(assetId) => set("imageAssetId", assetId)} />
      <Essentials kind={kind} values={values} onSet={set} />
      <details className={styles.homebrewMore}>
        <summary>Mais detalhes</summary>
        <div className={styles.homebrewMoreBody}>
          <Details kind={kind} values={values} onSet={set} />
        </div>
      </details>
      <DialogActions>
        <Button tone="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button tone="ink" type="submit" disabled={pending}>
          {pending ? "Salvando…" : editing ? "Salvar" : "Criar"}
        </Button>
      </DialogActions>
    </form>
  );
}
