import { X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { PaperCard } from "@/components/PaperCard";
import {
  readImageFile,
  ImageFileError,
  IMAGE_ACCEPT,
  TOKEN_IMAGE_SIZE,
} from "@/features/tabletop/editor/imageFiles";
import { createPatchTokenCommand } from "@/features/tabletop/model/commands";
import { applyDamage, duplicateToken, removeEntities } from "@/features/tabletop/model/entities";
import { MAX_TOKEN_CONDITIONS, MAX_TOKEN_HP } from "@/features/tabletop/model/limits";
import { waxColors } from "@/features/tabletop/stage/canvasTheme";
import { createId } from "@/lib/id";
import type { ResourcePool, TokenOwner } from "@/types/editor";
import type { TabletopScene, TokenEntity } from "@/types/tabletop";
import {
  ActionLink,
  Choice,
  ColorRow,
  NumberInput,
  Row,
  Swatch,
  SwitchRow,
  TextInput,
  inputClass,
} from "@/components/PaperControls";
import { AmountForm } from "./AmountForm";
import type { EditDocument } from "./types";
import styles from "./Panel.module.css";

interface TokenInspectorProps {
  scene: TabletopScene;
  token: TokenEntity;
  number: number;
  edit: EditDocument;
  onDeselect: () => void;
  onAddToInitiative: (tokens: TokenEntity[]) => void;
  owners?: TokenOwner[];
}

interface PoolRowProps {
  label: string;
  pool: TokenEntity["hp"];
  onCommit: (pool: TokenEntity["hp"]) => void;
}

const POOLS: readonly { key: ResourcePool; label: string }[] = [
  { key: "hp", label: "PV" },
  { key: "pe", label: "PE" },
  { key: "san", label: "SAN" },
  { key: "pd", label: "PD" },
];

const FRAMES = [
  { value: "circle", label: "Círculo" },
  { value: "square", label: "Quadrado" },
  { value: "none", label: "Sem" },
] as const;

const COLOR_OPTIONS = waxColors.map(({ name, value }) => ({
  value: value as string,
  name,
  label: <Swatch color={value} />,
}));

function bounded(value: number) {
  return Math.max(-MAX_TOKEN_HP, Math.min(MAX_TOKEN_HP, Math.round(value)));
}

function PoolRow({ label, pool, onCommit }: PoolRowProps) {
  const commit = (current: number, max: number) =>
    onCommit(
      current === 0 && max === 0
        ? undefined
        : { current: bounded(current), max: Math.max(0, bounded(max)) },
    );
  return (
    <div className={styles.pool}>
      {label}
      <input
        key={`current-${pool?.current}`}
        type="number"
        aria-label={`${label} atual`}
        className={inputClass}
        defaultValue={pool?.current ?? 0}
        onBlur={(event) => commit(event.currentTarget.valueAsNumber || 0, pool?.max ?? 0)}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
      />
      <span>/</span>
      <input
        key={`max-${pool?.max}`}
        type="number"
        aria-label={`${label} máximo`}
        className={inputClass}
        defaultValue={pool?.max ?? 0}
        onBlur={(event) => commit(pool?.current ?? 0, event.currentTarget.valueAsNumber || 0)}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
      />
    </div>
  );
}

export function TokenInspector({
  scene,
  token,
  number,
  edit,
  onDeselect,
  onAddToInitiative,
  owners,
}: TokenInspectorProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const cell = scene.grid.size;
  const patch = (values: Partial<TokenEntity>) =>
    edit((document) => createPatchTokenCommand(document, scene.id, token.id, values));
  const conditions = token.conditions ?? [];
  const ownerSheets = owners?.find((owner) => owner.id === token.ownerId)?.sheets ?? [];

  const addCondition = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("condition");
    if (!(field instanceof HTMLInputElement)) {
      return;
    }
    const value = field.value.trim().slice(0, 40);
    field.value = "";
    if (value && !conditions.includes(value) && conditions.length < MAX_TOKEN_CONDITIONS) {
      patch({ conditions: [...conditions, value] });
    }
  };

  const chooseImage = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    try {
      const image = await readImageFile(file, TOKEN_IMAGE_SIZE);
      setImageError(null);
      patch({ imageDataUrl: image.imageDataUrl, variants: [image.imageDataUrl] });
    } catch (error) {
      setImageError(
        error instanceof ImageFileError ? error.message : "Não deu para usar essa imagem.",
      );
    }
  };

  return (
    <PaperCard label="Ficha" title={token.name} meta={`Nº ${number}`}>
      <div className={styles.body}>
        <TextInput label="Nome" value={token.name} onCommit={(name) => patch({ name })} />
        <NumberInput
          label="Tamanho em quadros"
          value={token.size / cell}
          min={0.5}
          max={12}
          step={0.5}
          onCommit={(cells) => patch({ size: Math.max(12, Math.min(600, cells * cell)) })}
        />
        <Choice
          label="Cor do token"
          value={token.color}
          options={COLOR_OPTIONS}
          onChange={(color) => patch({ color })}
          swatches
        />
        <ColorRow label="Outra cor" value={token.color} onCommit={(color) => patch({ color })} />

        <section className={styles.section} aria-label="Recursos">
          <h3 className={styles.sectionTitle}>Recursos</h3>
          {POOLS.map(({ key, label }) => (
            <PoolRow
              key={key}
              label={label}
              pool={token[key]}
              onCommit={(pool) => patch({ [key]: pool })}
            />
          ))}
          {token.hp && (
            <AmountForm
              onApply={(amount) =>
                edit((document) => applyDamage(document, scene.id, [token.id], amount))
              }
            />
          )}
          <SwitchRow
            label="Esconder PV dos jogadores"
            checked={token.hpHiddenFromPlayers === true}
            onChange={(hidden) => patch({ hpHiddenFromPlayers: hidden ? true : undefined })}
          />
        </section>

        {owners && (
          <section className={styles.section} aria-label="Jogador">
            <h3 className={styles.sectionTitle}>Jogador</h3>
            <Row label="Controlado por">
              {(id) => (
                <select
                  id={id}
                  className={inputClass}
                  value={token.ownerId ?? ""}
                  onChange={(event) =>
                    patch({
                      ownerId: event.currentTarget.value || undefined,
                      characterId: undefined,
                    })
                  }
                >
                  <option value="">Ninguém</option>
                  {owners.map((owner) => (
                    <option key={owner.id} value={owner.id}>
                      {owner.name}
                    </option>
                  ))}
                </select>
              )}
            </Row>
            {ownerSheets.length > 0 && (
              <Row label="Ficha">
                {(id) => (
                  <select
                    id={id}
                    className={inputClass}
                    value={token.characterId ?? ""}
                    onChange={(event) =>
                      patch({ characterId: event.currentTarget.value || undefined })
                    }
                  >
                    <option value="">A primeira do jogador</option>
                    {ownerSheets.map((sheet) => (
                      <option key={sheet.id} value={sheet.id}>
                        {sheet.name}
                      </option>
                    ))}
                  </select>
                )}
              </Row>
            )}
          </section>
        )}

        <section className={styles.section} aria-label="Condições">
          <h3 className={styles.sectionTitle}>Condições</h3>
          {conditions.length > 0 && (
            <ul className={styles.chips} aria-label="Condições do token">
              {conditions.map((condition) => (
                <li key={condition} className={styles.chip}>
                  {condition}
                  <button
                    type="button"
                    aria-label={`Tirar ${condition}`}
                    onClick={() =>
                      patch({
                        conditions: conditions.filter((entry) => entry !== condition),
                      })
                    }
                  >
                    <X aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form className={styles.inline} onSubmit={addCondition}>
            <input
              name="condition"
              aria-label="Nova condição"
              placeholder="Abalado, caído…"
              className={inputClass}
              maxLength={40}
            />
            <button type="submit" className={styles.ink}>
              Pôr
            </button>
          </form>
        </section>

        <section className={styles.section} aria-label="Mesa">
          <h3 className={styles.sectionTitle}>Na mesa</h3>
          <SwitchRow
            label="Jogadores veem"
            checked={token.visible}
            onChange={(visible) => patch({ visible })}
          />
          <SwitchRow
            label="Nome embaixo"
            checked={token.showLabel}
            onChange={(showLabel) => patch({ showLabel })}
          />
          <SwitchRow
            label="Travado"
            checked={token.locked}
            onChange={(locked) => patch({ locked })}
          />
        </section>

        <section className={styles.section} aria-label="Imagem">
          <h3 className={styles.sectionTitle}>Imagem</h3>
          {token.imageDataUrl && (
            <Choice
              label="Moldura"
              value={token.frame}
              options={FRAMES}
              onChange={(frame) => patch({ frame })}
            />
          )}
          <div className={styles.actions}>
            <ActionLink onClick={() => fileRef.current?.click()}>
              {token.imageDataUrl ? "Trocar imagem" : "Pôr imagem"}
            </ActionLink>
            {token.imageDataUrl && (
              <ActionLink onClick={() => patch({ imageDataUrl: null, variants: [] })}>
                Tirar imagem
              </ActionLink>
            )}
          </div>
          {imageError && (
            <p className={styles.error} role="alert">
              {imageError}
            </p>
          )}
          <input
            ref={fileRef}
            type="file"
            accept={IMAGE_ACCEPT}
            className={styles.file}
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              void chooseImage(event.currentTarget.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
        </section>

        <div className={`${styles.actions} ${styles.section}`}>
          <ActionLink
            onClick={() =>
              edit((document) => duplicateToken(document, scene.id, token.id, createId("token")))
            }
          >
            Duplicar
          </ActionLink>
          <ActionLink onClick={() => onAddToInitiative([token])}>Pôr na iniciativa</ActionLink>
          <ActionLink
            onClick={() => {
              edit((document) =>
                removeEntities(document, scene.id, [{ kind: "token", id: token.id }]),
              );
              onDeselect();
            }}
          >
            Apagar
          </ActionLink>
        </div>
      </div>
    </PaperCard>
  );
}
