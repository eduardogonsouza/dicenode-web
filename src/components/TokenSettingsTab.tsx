import { IconCopy, IconId, IconPhoto, IconPhotoOff, IconTrash } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { Select } from "@/components/FormControls";
import {
  Choice,
  ColorRow,
  NumberInput,
  Row,
  Swatch,
  SwitchRow,
  TextInput,
} from "@/components/PaperControls";
import { ProfileLink } from "@/components/ProfileLink";
import { TextButton } from "@/components/TextButton";
import {
  ImageFileError,
  IMAGE_ACCEPT,
  readImageFile,
  TOKEN_IMAGE_SIZE,
} from "@/utils/tabletop/editor/imageFiles";
import { duplicateToken, removeEntities } from "@/utils/tabletop/model/entities";
import { linkSheet } from "@/utils/tabletop/model/linkedVitals";
import { tokenHeight } from "@/utils/tabletop/model/geometry";
import { clampTokenSize } from "@/utils/live/projection";
import { waxColors } from "@/utils/tabletop/stage/canvasTheme";
import { createId } from "@/utils/id";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import type { TokenOwner, TokenSheet } from "@/types/editor";
import type { TabletopScene, TokenEntity } from "@/types/tabletop";
import styles from "@/styles/tabletop.module.scss";
import sheet from "@/styles/components.module.scss";

interface TokenSettingsTabProps {
  scene: TabletopScene;
  token: TokenEntity;
  edit: EditDocument;
  patch: (values: Partial<TokenEntity>) => void;
  onDeselect: () => void;
  owners?: TokenOwner[];
}

interface PlayerSectionProps {
  token: TokenEntity;
  owners: TokenOwner[];
  patch: (values: Partial<TokenEntity>) => void;
  onSheetImage: (sheet: TokenSheet | undefined) => void;
}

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

const MOVER_HINT = "Essa pessoa arrasta o token na tela dela e vê “Sua vez” na ordem de ação.";

const DEFAULT_AURA_METERS = 3;
const DEFAULT_LIGHT_METERS = 6;

function sheetOwner(owners: TokenOwner[], characterId: string | undefined) {
  return owners.find((owner) => owner.sheets.some((entry) => entry.id === characterId));
}

function PlayerSection({ token, owners, patch, onSheetImage }: PlayerSectionProps) {
  const linkedOwner = token.characterId ? sheetOwner(owners, token.characterId) : undefined;
  const mover = linkedOwner ?? owners.find((owner) => owner.id === token.ownerId);
  return (
    <section className={styles.panelSection} aria-label="Jogador">
      <h3 className={styles.panelSectionTitle}>Quem move</h3>
      {token.characterId ? (
        <p className={sheet.sheetMuted}>
          {linkedOwner ? "Vem da ficha ligada a este token." : "Ninguém: a ficha é do mestre."}
        </p>
      ) : (
        <Row label="Jogador">
          {(id) => (
            <Select
              compact
              id={id}
              value={token.ownerId ?? ""}
              options={[
                { value: "", label: "Ninguém" },
                ...owners.map((owner) => ({ value: owner.id, label: owner.name })),
              ]}
              onChange={(event) => patch({ ownerId: event.currentTarget.value || undefined })}
            />
          )}
        </Row>
      )}
      {mover && <ProfileLink userId={mover.id} name={mover.name} avatarUrl={mover.avatarUrl} />}
      <p className={sheet.sheetMuted}>{MOVER_HINT}</p>
      {!token.characterId && mover && mover.sheets.length > 0 && (
        <Row label="Ligar à ficha">
          {(id) => (
            <Select
              compact
              id={id}
              value=""
              options={[
                { value: "", label: "Nenhuma" },
                ...mover.sheets.map((entry) => ({ value: entry.id, label: entry.name })),
              ]}
              onChange={(event) => {
                const chosen = event.currentTarget.value || undefined;
                if (chosen) {
                  patch(linkSheet(chosen, mover.id));
                  onSheetImage(mover.sheets.find((entry) => entry.id === chosen));
                }
              }}
            />
          )}
        </Row>
      )}
    </section>
  );
}

export function TokenSettingsTab({
  scene,
  token,
  edit,
  patch,
  onDeselect,
  owners,
}: TokenSettingsTabProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const cell = scene.grid.size;
  const linkedSheet = owners
    ? sheetOwner(owners, token.characterId)?.sheets.find((entry) => entry.id === token.characterId)
    : undefined;

  const applySheetImage = async (chosen: TokenSheet | undefined) => {
    const image = await chosen?.loadImage?.();
    if (image) {
      patch({ imageDataUrl: image, variants: [image] });
    }
  };

  const resize = (cells: number) => {
    const size = clampTokenSize(cells * cell);
    const height =
      token.height && !token.freeAspect
        ? clampTokenSize((token.height * size) / token.size)
        : token.height;
    patch({ size, height });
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
    <>
      <TextInput label="Nome" value={token.name} onCommit={(name) => patch({ name })} />
      <NumberInput
        label={token.freeAspect ? "Largura em quadros" : "Tamanho em quadros"}
        value={token.size / cell}
        min={0.5}
        max={12}
        step={0.5}
        onCommit={resize}
      />
      {token.freeAspect && (
        <NumberInput
          label="Altura em quadros"
          value={tokenHeight(token) / cell}
          min={0.5}
          max={12}
          step={0.5}
          onCommit={(cells) => patch({ height: clampTokenSize(cells * cell) })}
        />
      )}
      <SwitchRow
        label="Manter a proporção"
        checked={token.freeAspect !== true}
        onChange={(keep) => patch({ freeAspect: keep ? undefined : true })}
      />
      <Choice
        label="Cor do token"
        value={token.color}
        options={COLOR_OPTIONS}
        onChange={(color) => patch({ color })}
        swatches
      />
      <ColorRow label="Outra cor" value={token.color} onCommit={(color) => patch({ color })} />

      <section className={styles.panelSection} aria-label="Na mesa">
        <h3 className={styles.panelSectionTitle}>Na mesa</h3>
        <SwitchRow
          label="Jogadores veem"
          checked={token.visible}
          onChange={(visible) => patch({ visible })}
        />
        <SwitchRow
          label="Esconder PV dos jogadores"
          checked={token.hpHiddenFromPlayers === true}
          onChange={(hidden) => patch({ hpHiddenFromPlayers: hidden ? true : undefined })}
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

      <section className={styles.panelSection} aria-label="Aura">
        <h3 className={styles.panelSectionTitle}>Aura</h3>
        <SwitchRow
          label="Círculo em volta do token"
          checked={token.aura !== undefined}
          onChange={(on) =>
            patch({ aura: on ? { meters: DEFAULT_AURA_METERS, color: token.color } : undefined })
          }
        />
        {token.aura && (
          <>
            <NumberInput
              label="Alcance em metros"
              value={token.aura.meters}
              min={0.5}
              max={200}
              step={0.5}
              onCommit={(meters) =>
                token.aura &&
                patch({ aura: { ...token.aura, meters: Math.min(200, Math.max(0.5, meters)) } })
              }
            />
            <ColorRow
              label="Cor da aura"
              value={token.aura.color}
              onCommit={(color) => token.aura && patch({ aura: { ...token.aura, color } })}
            />
          </>
        )}
      </section>

      <section className={styles.panelSection} aria-label="Luz">
        <h3 className={styles.panelSectionTitle}>Luz</h3>
        <SwitchRow
          label="Carrega luz"
          checked={token.light !== undefined}
          onChange={(on) => patch({ light: on ? { meters: DEFAULT_LIGHT_METERS } : undefined })}
        />
        {token.light && (
          <NumberInput
            label="Raio em metros"
            value={token.light.meters}
            min={0.5}
            max={200}
            step={0.5}
            onCommit={(meters) =>
              patch({ light: { meters: Math.min(200, Math.max(0.5, meters)) } })
            }
          />
        )}
        {token.light && scene.lighting.darkness === 0 && (
          <p className={sheet.sheetMuted}>A luz só aparece com a cena escura (painel Cena).</p>
        )}
      </section>

      {owners && (
        <PlayerSection
          token={token}
          owners={owners}
          patch={patch}
          onSheetImage={(chosen) => void applySheetImage(chosen)}
        />
      )}

      <section className={styles.panelSection} aria-label="Imagem">
        <h3 className={styles.panelSectionTitle}>Imagem</h3>
        {token.imageDataUrl && (
          <>
            <Choice
              label="Moldura"
              value={token.frame}
              options={FRAMES}
              onChange={(frame) => patch({ frame })}
            />
            <SwitchRow
              label="Espelhar na horizontal"
              checked={token.mirrorX}
              onChange={(mirrorX) => patch({ mirrorX })}
            />
            <SwitchRow
              label="Espelhar na vertical"
              checked={token.mirrorY}
              onChange={(mirrorY) => patch({ mirrorY })}
            />
          </>
        )}
        <div className={styles.panelActions}>
          <TextButton onClick={() => fileRef.current?.click()}>
            <IconPhoto aria-hidden="true" />
            {token.imageDataUrl ? "Trocar imagem" : "Pôr imagem"}
          </TextButton>
          {token.imageDataUrl && (
            <TextButton onClick={() => patch({ imageDataUrl: null, variants: [] })}>
              <IconPhotoOff aria-hidden="true" />
              Tirar imagem
            </TextButton>
          )}
          {linkedSheet?.loadImage && (
            <TextButton onClick={() => void applySheetImage(linkedSheet)}>
              <IconId aria-hidden="true" />
              Usar a imagem da ficha
            </TextButton>
          )}
        </div>
        {imageError && (
          <p className={sheet.sheetError} role="alert">
            {imageError}
          </p>
        )}
        <input
          ref={fileRef}
          type="file"
          accept={IMAGE_ACCEPT}
          className={styles.panelFile}
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            void chooseImage(event.currentTarget.files?.[0]);
            event.currentTarget.value = "";
          }}
        />
      </section>

      <div className={`${styles.panelActions} ${styles.panelSection}`}>
        <TextButton
          onClick={() =>
            edit((document) => duplicateToken(document, scene.id, token.id, createId("token")))
          }
        >
          <IconCopy aria-hidden="true" />
          Duplicar
        </TextButton>
        <TextButton
          onClick={() => {
            edit(
              (document) => removeEntities(document, scene.id, [{ kind: "token", id: token.id }]),
              `${token.name} apagado.`,
            );
            onDeselect();
          }}
        >
          <IconTrash aria-hidden="true" />
          Apagar token
        </TextButton>
      </div>
    </>
  );
}
