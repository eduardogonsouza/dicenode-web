import { Menu } from "@base-ui/react/menu";
import {
  IconChevronDown,
  IconDice5,
  IconFocusCentered,
  IconIdBadge2,
  IconX,
} from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { describeError } from "@/api/describeError";
import { Avatar } from "@/components/Avatar";
import { Button, buttonClass } from "@/components/Button";
import { DiceButton } from "@/components/DiceButton";
import { IconButton } from "@/components/IconButton";
import { MenuItem, MenuPopup } from "@/components/Menu";
import { PanelNote } from "@/components/PanelText";
import { PointBars, VitalBars } from "@/components/VitalBars";
import { useThumbnailUrls } from "@/hooks/archive/queries";
import { useCampaignResource } from "@/hooks/campaigns/queries";
import { useSheetRoll } from "@/hooks/characters/rolls";
import { useSheetSource } from "@/hooks/characters/useCharacterSheet";
import { RollReadout } from "@/screens/Archive/components/RollReadout";
import { withCampaignResource } from "@/utils/campaigns/resource";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { maxVitals, skillBonus, skillTest } from "@/utils/characters/sheet";
import { formatModifier, rollDice } from "@/utils/dice/dice";
import { readLastSkill, rememberSkill } from "@/utils/live/lastSkill";
import { barValues, normalizeBlockSheet, rollRequest } from "@/utils/systems/blockSheet";
import { isOrdem } from "@/utils/systems/systems";
import { skills } from "@/utils/ordem/skills";
import type { SheetRoll } from "@/types/blockSheet";
import type { CharacterData, CharacterRecord } from "@/types/character";
import type { RollRequest, RollResult } from "@/types/dice";
import type { OrdemCatalog, SkillSpec } from "@/types/ordem";
import { CluesButton } from "./CluesButton";
import { RollDelivery } from "./HandSheet";
import { SheetSearchNote, StaleSheetNote, type SheetSearch } from "./SheetSearch";

interface PlayerBarProps {
  tabletopId: string;
  characterId: string | undefined;
  search: SheetSearch;
  onSheet: () => void;
  onCenterToken?: () => void;
}

export function PlayerBar({
  tabletopId,
  characterId,
  search,
  onSheet,
  onCenterToken,
}: PlayerBarProps) {
  const actions = (
    <>
      <Button onClick={onSheet}>
        <IconIdBadge2 aria-hidden="true" />
        Minha ficha
      </Button>
      <CluesButton tabletopId={tabletopId} />
      {onCenterToken && (
        <Button aria-label="Centralizar meu token" onClick={onCenterToken}>
          <IconFocusCentered aria-hidden="true" />
          Meu token
        </Button>
      )}
    </>
  );
  return (
    <section
      className="relative z-2 col-start-1 row-start-2 justify-self-center grid gap-2.5 w-[min(900px,calc(100%-24px-env(safe-area-inset-left)-env(safe-area-inset-right)))] mb-[max(14px,env(safe-area-inset-bottom))] max-md:mb-[max(10px,env(safe-area-inset-bottom))] py-3 px-3.5 bg-surface border border-line-strong rounded-lg shadow-md [&_[data-text-button]]:min-h-11 max-md:[&_[data-text-button]]:px-2"
      aria-label="Minha ficha"
    >
      {characterId ? (
        <OwnAgent key={characterId} characterId={characterId} actions={actions} />
      ) : (
        <BarRow
          about={<SheetSearchNote search={search} />}
          actions={search.state === "searching" ? actions : withLooseDice(actions)}
        />
      )}
    </section>
  );
}

const withLooseDice = (actions: ReactNode) => (
  <>
    {actions}
    <LooseDice />
  </>
);

function LooseDice() {
  const [roll, setRoll] = useState<RollResult | null>(null);
  return (
    <DiceButton
      roll={roll}
      onRoll={(request) => setRoll(rollDice(request))}
      status={<PanelNote>Sem ficha aberta, a rolagem aparece só para você.</PanelNote>}
    />
  );
}

function BarRow({ about, actions }: { about: ReactNode; actions: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 min-w-0">
      <div className="flex flex-1 items-center gap-3 min-w-[min(220px,100%)] [&_[data-profile-avatar]]:[--size:56px] [@media(max-height:500px)]:[&_[data-profile-avatar]]:hidden">
        {about}
      </div>
      <div className="flex gap-2 [@media(max-width:760px)_and_(min-height:501px)]:w-full max-md:flex-wrap max-md:[&>*]:flex-auto max-xs:[&_[data-text-button]>svg]:hidden">
        {actions}
      </div>
    </div>
  );
}

function OwnAgent({ characterId, actions }: { characterId: string; actions: ReactNode }) {
  const { character, catalog, rulesPending } = useSheetSource(characterId);
  if (!character.data && character.isError) {
    return (
      <BarRow
        about={<PanelNote>{describeError(character.error)}</PanelNote>}
        actions={withLooseDice(actions)}
      />
    );
  }
  if (!character.data || rulesPending) {
    return <BarRow about={<PanelNote>Abrindo a ficha…</PanelNote>} actions={actions} />;
  }
  if (!isOrdem(character.data.system)) {
    return <BlockRow record={character.data} stale={character.isError} actions={actions} />;
  }
  return (
    <AgentRow
      record={character.data}
      stale={character.isError}
      catalog={catalog}
      actions={actions}
    />
  );
}

const SHOWN_BARS = 3;

interface AgentRowProps {
  record: CharacterRecord;
  stale: boolean;
  catalog: OrdemCatalog;
  actions: ReactNode;
}

function RowFrame({
  record,
  stale,
  rolling,
  bars,
  actions,
}: {
  record: CharacterRecord;
  stale: boolean;
  rolling: ReturnType<typeof useSheetRoll>;
  bars: ReactNode;
  actions: ReactNode;
}) {
  const images = useThumbnailUrls([record.imageAssetId]);
  return (
    <>
      {rolling.roll && (
        <div className="flex items-start gap-2 min-w-0">
          <div className="grid flex-1 gap-1.5 min-w-0">
            <RollReadout roll={rolling.roll} className="py-2 px-3 rounded-md" />
            <RollDelivery rolling={rolling} />
          </div>
          <IconButton label="Fechar o resultado" onClick={rolling.clear}>
            <IconX aria-hidden="true" />
          </IconButton>
        </div>
      )}
      <BarRow
        about={
          <>
            <Avatar
              name={record.name}
              url={record.imageAssetId ? images.get(record.imageAssetId) : undefined}
              size="md"
            />
            <div className="grid flex-1 gap-[7px] min-w-0">
              <strong className="truncate [font:700_var(--text-control)/1.35_var(--font-sans)]">
                {record.name}
              </strong>
              {bars}
              {stale && <StaleSheetNote />}
            </div>
          </>
        }
        actions={actions}
      />
    </>
  );
}

function BlockRow({ record, stale, actions }: Omit<AgentRowProps, "catalog">) {
  const rolling = useSheetRoll(record.id, true);
  const { data, readOnly } = normalizeBlockSheet(record.data);
  return (
    <RowFrame
      record={record}
      stale={stale}
      rolling={rolling}
      bars={
        <PointBars
          points={barValues(data)
            .slice(0, SHOWN_BARS)
            .map(({ id, name, current, max }) => ({ id, label: name, name, current, limit: max }))}
        />
      }
      actions={
        <>
          {actions}
          <DiceButton
            roll={rolling.roll}
            busy={rolling.pending}
            onRoll={(request) => rolling.toss(request)}
            status={<RollDelivery rolling={rolling} />}
          />
          {!readOnly && (
            <OwnRolls
              rolls={data.rolls}
              busy={rolling.pending}
              onRoll={(request) => rolling.toss(request)}
            />
          )}
        </>
      }
    />
  );
}

function OwnRolls({
  rolls,
  busy,
  onRoll,
}: {
  rolls: readonly SheetRoll[];
  busy: boolean;
  onRoll: (request: RollRequest) => void;
}) {
  const ready = rolls.flatMap((roll) => {
    const request = rollRequest(roll);
    return request ? [{ ...roll, request }] : [];
  });
  return (
    ready.length > 0 && (
      <Menu.Root>
        <Menu.Trigger className={buttonClass("primary", "flex-1 min-h-11")} disabled={busy}>
          <IconDice5 aria-hidden="true" />
          Rolar
          <IconChevronDown aria-hidden="true" />
        </Menu.Trigger>
        <MenuPopup side="top" className="max-h-[min(420px,var(--available-height))]">
          {ready.map(({ id, name, dice, request }) => (
            <MenuItem key={id} onClick={() => onRoll(request)}>
              <span className="flex-1 min-w-0 wrap-anywhere">{name}</span>
              <span className="[font-family:var(--font-stencil)] text-[length:var(--text-lg)] tabular-nums">
                {dice}
              </span>
            </MenuItem>
          ))}
        </MenuPopup>
      </Menu.Root>
    )
  );
}

function AgentRow({ record, stale, catalog, actions }: AgentRowProps) {
  const { resource } = useCampaignResource(record.campaignId);
  const rolling = useSheetRoll(record.id, true);
  const { data: stored, readOnly } = normalizeCharacter(record.data);
  const data = withCampaignResource(stored, resource);
  return (
    <RowFrame
      record={record}
      stale={stale}
      rolling={rolling}
      bars={<VitalBars data={data} max={maxVitals(data, catalog)} />}
      actions={
        <>
          {actions}
          <DiceButton
            roll={rolling.roll}
            busy={rolling.pending}
            onRoll={(request) => rolling.toss(request)}
            status={<RollDelivery rolling={rolling} />}
          />
          {!readOnly && (
            <SkillRoll
              characterId={record.id}
              data={data}
              busy={rolling.pending}
              onRoll={(skill) => rolling.toss(skillTest(data, skill))}
            />
          )}
        </>
      }
    />
  );
}

interface SkillRollProps {
  characterId: string;
  data: CharacterData;
  busy: boolean;
  onRoll: (skill: SkillSpec) => void;
}

function SkillRoll({ characterId, data, busy, onRoll }: SkillRollProps) {
  const [lastKey, setLastKey] = useState(() => readLastSkill(characterId));
  const last = skills.find((skill) => skill.key === lastKey);
  const trained = (skill: SkillSpec) => (data.skills[skill.key]?.trained ?? 0) > 0;
  const rollable = skills
    .filter((skill) => trained(skill) || !skill.trainedOnly)
    .sort((a, b) => Number(trained(b)) - Number(trained(a)));
  const roll = (skill: SkillSpec) => {
    rememberSkill(characterId, skill.key);
    setLastKey(skill.key);
    onRoll(skill);
  };
  return (
    <span className="inline-flex min-w-0">
      {last && (
        <Button
          tone="primary"
          className="flex-1 min-w-0 rounded-r-none"
          disabled={busy}
          onClick={() => roll(last)}
        >
          <IconDice5 aria-hidden="true" />
          <span className="min-w-0 truncate">Rolar {last.label}</span>
        </Button>
      )}
      <Menu.Root>
        <Menu.Trigger
          className={buttonClass(
            "primary",
            last
              ? "flex-none w-11 min-h-11 px-0 rounded-l-none border-l-on-brand/40"
              : "flex-1 min-h-11",
          )}
          aria-label={last ? "Escolher outra perícia" : undefined}
          disabled={busy}
        >
          {!last && (
            <>
              <IconDice5 aria-hidden="true" />
              Rolar
            </>
          )}
          <IconChevronDown aria-hidden="true" />
        </Menu.Trigger>
        <MenuPopup side="top" className="max-h-[min(420px,var(--available-height))]">
          {rollable.map((skill) => (
            <MenuItem key={skill.key} onClick={() => roll(skill)}>
              <span
                className="flex-1 min-w-0 data-trained:font-bold"
                data-trained={trained(skill) || undefined}
              >
                {skill.label}
              </span>
              <span className="[font-family:var(--font-stencil)] text-[length:var(--text-lg)] tabular-nums">
                {formatModifier(skillBonus(data, skill))}
              </span>
            </MenuItem>
          ))}
        </MenuPopup>
      </Menu.Root>
    </span>
  );
}
