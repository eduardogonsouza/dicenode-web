import { useState, type ReactNode } from "react";
import {
  IconEye,
  IconEyeOff,
  IconLink,
  IconListNumbers,
  IconShieldHalf,
  IconLock,
  IconLockOpen,
  IconTrash,
  IconUnlink,
} from "@tabler/icons-react";
import { OptionsMenu } from "@/components/OptionsMenu";
import { Card } from "@/components/Card";
import { createPatchObjectCommand } from "@/utils/tabletop/model/commands";
import {
  alignEntities,
  distributeEntities,
  removeEntities,
  setEntityFlags,
  type Alignment,
} from "@/utils/tabletop/model/entities";
import { groupIdsOf, setGroup } from "@/utils/tabletop/model/groups";
import { createId } from "@/utils/id";
import { NO_SHEETS, poolOf } from "@/utils/tabletop/model/linkedVitals";
import { MAX_MAP_TEXT } from "@/utils/tabletop/model/schema";
import { findEntity } from "@/utils/tabletop/stage/gestures";
import type { CreatureLinks, SheetLinks, TokenOwner } from "@/types/editor";
import type { EntityRef, ObjectEntity, TabletopScene, TokenEntity } from "@/types/tabletop";
import {
  Choice,
  ColorRow,
  NumberInput,
  RangeRow,
  SwitchRow,
  TextInput,
} from "@/components/PaperControls";
import { WAX_OPTIONS } from "@/components/waxOptions";
import { AmountForm } from "./AmountForm";
import { TokenInspector, type TokenTab } from "./TokenInspector";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import {
  PANEL_ACTIONS,
  PANEL_BODY,
  PANEL_MUTED,
  PANEL_SECTION,
  PANEL_SECTION_TITLE,
} from "@/components/panelClasses";
import { TextButton } from "@/components/TextButton";

interface InspectorPanelProps {
  scene: TabletopScene;
  selection: EntityRef[];
  edit: EditDocument;
  onSelect: (refs: EntityRef[]) => void;
  onAddToInitiative: (tokens: TokenEntity[]) => void;
  onDamage: (tokens: TokenEntity[]) => void;
  owners?: TokenOwner[];
  links?: SheetLinks;
  creatureLinks?: CreatureLinks;
  imageOf?: (token: TokenEntity) => string | null;
  renderVariants?: (token: TokenEntity) => ReactNode;
}

interface ObjectInspectorProps {
  scene: TabletopScene;
  object: ObjectEntity;
  edit: EditDocument;
  onDeselect: () => void;
}

interface GroupInspectorProps {
  scene: TabletopScene;
  selection: EntityRef[];
  edit: EditDocument;
  onDeselect: () => void;
  onAddToInitiative: (tokens: TokenEntity[]) => void;
  onDamage: (tokens: TokenEntity[]) => void;
  links?: SheetLinks;
}

const ACTIONS_SECTION_CLASS = `${PANEL_ACTIONS} mt-2.5`;

const LAYERS = [
  { value: "below-tokens", label: "Abaixo" },
  { value: "above-tokens", label: "Acima" },
] as const;

const ALIGNMENTS: ReadonlyArray<{ value: Alignment; label: string }> = [
  { value: "left", label: "Alinhar pela esquerda" },
  { value: "centerX", label: "Centralizar na horizontal" },
  { value: "right", label: "Alinhar pela direita" },
  { value: "top", label: "Alinhar pelo topo" },
  { value: "centerY", label: "Centralizar na vertical" },
  { value: "bottom", label: "Alinhar pela base" },
];

const DISTRIBUTIONS = [
  { axis: "x", label: "Espaçar por igual na horizontal" },
  { axis: "y", label: "Espaçar por igual na vertical" },
] as const;

function objectKind(object: ObjectEntity) {
  return object.text ? "texto" : object.shape ? "forma" : object.icon ? "marca" : "objeto";
}

const degrees = (value: number) => `${value}°`;
const percent = (value: number) => `${Math.round(value * 100)}%`;

function ObjectInspector({ scene, object, edit, onDeselect }: ObjectInspectorProps) {
  const cell = scene.grid.size;
  const patch = (values: Partial<ObjectEntity>) =>
    edit((document) => createPatchObjectCommand(document, scene.id, object.id, values));
  const resize = (key: "width" | "height", cells: number) => {
    const size = Math.max(12, cells * cell);
    if (!object.lockAspectRatio) {
      patch({ [key]: size });
      return;
    }
    const ratio = object.width / object.height;
    patch(
      key === "width"
        ? { width: size, height: Math.max(12, size / ratio) }
        : { height: size, width: Math.max(12, size * ratio) },
    );
  };

  return (
    <Card label="Ficha" title={object.name} meta={objectKind(object)}>
      <div className={PANEL_BODY}>
        <TextInput label="Nome" value={object.name} onCommit={(name) => patch({ name })} />
        {object.text && (
          <TextInput
            label="Texto"
            value={object.text}
            maxLength={MAX_MAP_TEXT}
            onCommit={(text) => {
              if (object.text) {
                patch({ text, width: (object.width / object.text.length) * text.length });
              }
            }}
          />
        )}
        {(object.shape === "rectangle" || object.shape === "ellipse") && (
          <SwitchRow
            label="Pintar por dentro"
            checked={object.fill}
            onChange={(fill) => patch({ fill })}
          />
        )}
        <NumberInput
          label="Largura em quadros"
          value={Math.round((object.width / cell) * 10) / 10}
          min={0.5}
          step={0.5}
          onCommit={(cells) => resize("width", cells)}
        />
        <NumberInput
          label="Altura em quadros"
          value={Math.round((object.height / cell) * 10) / 10}
          min={0.5}
          step={0.5}
          onCommit={(cells) => resize("height", cells)}
        />
        <SwitchRow
          label="Mudar largura e altura juntas"
          checked={object.lockAspectRatio}
          onChange={(lockAspectRatio) => patch({ lockAspectRatio })}
        />
        <RangeRow
          label="Girar"
          value={object.rotation}
          min={0}
          max={345}
          step={15}
          format={degrees}
          onCommit={(rotation) => patch({ rotation })}
        />
        <RangeRow
          label="Quanto o objeto aparece"
          value={object.opacity}
          min={0.1}
          max={1}
          step={0.05}
          format={percent}
          onCommit={(opacity) => patch({ opacity })}
        />
        <SwitchRow
          label="Espelhar na horizontal"
          checked={object.mirrorX}
          onChange={(mirrorX) => patch({ mirrorX })}
        />
        <SwitchRow
          label="Espelhar na vertical"
          checked={object.mirrorY}
          onChange={(mirrorY) => patch({ mirrorY })}
        />
        {(object.icon || object.text || object.shape) && (
          <>
            <Choice
              label="Cor"
              value={object.color}
              options={WAX_OPTIONS}
              onChange={(color) => patch({ color })}
              swatches
            />
            <ColorRow
              label="Outra cor"
              value={object.color}
              onCommit={(color) => patch({ color })}
            />
          </>
        )}
        <section className={PANEL_SECTION} aria-label="No mapa">
          <h3 className={PANEL_SECTION_TITLE}>No mapa</h3>
          <Choice
            label="Fica acima ou abaixo dos tokens"
            value={object.layer}
            options={LAYERS}
            onChange={(layer) => patch({ layer, stackOrder: undefined })}
          />
          <SwitchRow
            label="Jogadores veem"
            checked={object.visible}
            onChange={(visible) => patch({ visible })}
          />
          <SwitchRow
            label="Travado no lugar"
            checked={object.locked}
            onChange={(locked) => patch({ locked })}
          />
        </section>
        <div className={ACTIONS_SECTION_CLASS}>
          <TextButton
            onClick={() => {
              edit(
                (document) =>
                  removeEntities(document, scene.id, [{ kind: "object", id: object.id }]),
                `${object.name} apagado.`,
              );
              onDeselect();
            }}
          >
            <IconTrash aria-hidden="true" />
            Apagar
          </TextButton>
        </div>
      </div>
    </Card>
  );
}

function GroupInspector({
  scene,
  selection,
  edit,
  onDeselect,
  onAddToInitiative,
  onDamage,
  links,
}: GroupInspectorProps) {
  const tokens = scene.tokens.filter((token) =>
    selection.some((ref) => ref.kind === "token" && ref.id === token.id),
  );
  const flags = (values: { visible?: boolean; locked?: boolean }) =>
    edit((document) => setEntityFlags(document, scene.id, selection, values));
  const groupIds = groupIdsOf(scene, selection);
  const grouped = groupIds.some((id) => id !== null);
  const oneGroup = grouped && groupIds.length === 1;
  const regroup = (groupId: string | undefined) =>
    edit((document) => setGroup(document, scene.id, selection, groupId));

  return (
    <Card label="Ficha" title={`${selection.length} itens selecionados`}>
      <div className={PANEL_BODY}>
        <div className={PANEL_ACTIONS}>
          <TextButton onClick={() => flags({ visible: true })}>
            <IconEye aria-hidden="true" />
            Mostrar aos jogadores
          </TextButton>
          <TextButton onClick={() => flags({ visible: false })}>
            <IconEyeOff aria-hidden="true" />
            Esconder dos jogadores
          </TextButton>
          <TextButton onClick={() => flags({ locked: true })}>
            <IconLock aria-hidden="true" />
            Travar no lugar
          </TextButton>
          <TextButton onClick={() => flags({ locked: false })}>
            <IconLockOpen aria-hidden="true" />
            Destravar
          </TextButton>
        </div>
        <section className={PANEL_SECTION} aria-label="Grupo">
          <h3 className={PANEL_SECTION_TITLE}>Grupo</h3>
          <div className={PANEL_ACTIONS}>
            {!oneGroup && (
              <TextButton onClick={() => regroup(createId("group"))}>
                <IconLink aria-hidden="true" />
                Agrupar
              </TextButton>
            )}
            {grouped && (
              <TextButton onClick={() => regroup(undefined)}>
                <IconUnlink aria-hidden="true" />
                Separar
              </TextButton>
            )}
          </div>
          {oneGroup && (
            <p className={PANEL_MUTED}>Para mexer em um só, escolha pelo painel “Camadas”.</p>
          )}
        </section>
        <section className={PANEL_SECTION} aria-label="Alinhar">
          <h3 className={PANEL_SECTION_TITLE}>Alinhar e espaçar</h3>
          <OptionsMenu
            label="Alinhar"
            tone="secondary"
            options={[
              ...ALIGNMENTS.map(({ value, label }) => ({
                label,
                onSelect: () =>
                  edit((document) => alignEntities(document, scene.id, selection, value)),
              })),
              ...(selection.length > 2
                ? DISTRIBUTIONS.map(({ axis, label }) => ({
                    label,
                    onSelect: () =>
                      edit((document) => distributeEntities(document, scene.id, selection, axis)),
                  }))
                : []),
            ]}
          />
        </section>
        {tokens.some((token) => poolOf(token, links?.sheets ?? NO_SHEETS, "hp")) && (
          <section className={PANEL_SECTION} aria-label="Dano ou cura em todos">
            <h3 className={PANEL_SECTION_TITLE}>Dano ou cura em todos</h3>
            <AmountForm sceneId={scene.id} tokens={tokens} edit={edit} links={links} />
            <TextButton onClick={() => onDamage(tokens)}>
              <IconShieldHalf aria-hidden="true" />
              Com metade e resistência
            </TextButton>
          </section>
        )}
        <div className={ACTIONS_SECTION_CLASS}>
          {tokens.length > 0 && (
            <TextButton onClick={() => onAddToInitiative(tokens)}>
              <IconListNumbers aria-hidden="true" />
              Pôr na ordem de ação
            </TextButton>
          )}
          <TextButton
            onClick={() => {
              edit(
                (document) => removeEntities(document, scene.id, selection),
                `${selection.length} itens apagados.`,
              );
              onDeselect();
            }}
          >
            <IconTrash aria-hidden="true" />
            Apagar todos
          </TextButton>
        </div>
      </div>
    </Card>
  );
}

export function InspectorPanel({
  scene,
  selection,
  edit,
  onSelect,
  onAddToInitiative,
  onDamage,
  owners,
  links,
  creatureLinks,
  imageOf,
  renderVariants,
}: InspectorPanelProps) {
  const [tab, setTab] = useState<TokenTab>("sheet");
  const present = selection.filter((ref) => findEntity(scene, ref));
  const deselect = () => onSelect([]);
  const [only] = present;

  if (present.length > 1) {
    return (
      <GroupInspector
        scene={scene}
        selection={present}
        edit={edit}
        onDeselect={deselect}
        onAddToInitiative={onAddToInitiative}
        onDamage={onDamage}
        links={links}
      />
    );
  }
  if (only?.kind === "token") {
    const index = scene.tokens.findIndex((token) => token.id === only.id);
    const token = scene.tokens[index];
    return (
      token && (
        <TokenInspector
          key={token.id}
          scene={scene}
          token={token}
          number={index + 1}
          edit={edit}
          tab={tab}
          onTabChange={setTab}
          onDeselect={deselect}
          onAddToInitiative={onAddToInitiative}
          owners={owners}
          links={links}
          creatureLinks={creatureLinks}
          image={imageOf?.(token) ?? null}
          variants={renderVariants?.(token)}
        />
      )
    );
  }
  const object = only && scene.objects.find((entry) => entry.id === only.id);
  if (object) {
    return <ObjectInspector scene={scene} object={object} edit={edit} onDeselect={deselect} />;
  }
  return null;
}
