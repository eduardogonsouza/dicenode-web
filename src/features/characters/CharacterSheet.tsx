import { IconX } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { MAX_NEX, MIN_NEX } from "@/features/character/normalize";
import { useCampaigns } from "@/features/campaigns/queries";
import { RollReadout } from "@/features/dice/RollReadout";
import { rollDice } from "@/features/dice/dice";
import type { SaveState } from "@/types/characters";
import type { RollRequest, RollResult } from "@/types/dice";
import { patente, setNex } from "./sheet";
import {
  AttacksCard,
  AttributesCard,
  IdentityCard,
  InventoryCard,
  PowersCard,
  RitualsCard,
  SkillsCard,
  VitalsCard,
} from "./SheetCards";
import type { CharacterSheetSession } from "./useCharacterSheet";
import styles from "./Characters.module.css";
import { Notice } from "@/components/Notice";
import { TextButton } from "@/components/TextButton";
import { Stepper } from "@/components/Stepper";

export const SAVE_LABELS: Record<SaveState, string> = {
  saved: "salva",
  saving: "salvando…",
  conflict: "alguém mudou esta ficha",
  readonly: "só leitura",
  failed: "não salvou",
};

const NEX_STEP = 5;

interface CharacterSheetProps {
  sheet: CharacterSheetSession;
  onReload: () => void;
  children?: ReactNode;
}

export function CharacterSheet({ sheet, onReload, children }: CharacterSheetProps) {
  const { record, catalog, data, setData, header, setHeader, state, locked, max } = sheet;
  const [roll, setRoll] = useState<RollResult | null>(null);
  const rank = patente(data, catalog);
  const trails = catalog.trailsForClass(data.klass?.id);
  const role = [data.klass?.label, data.origin?.label].filter(Boolean).join(" · ");
  const toss = (request: RollRequest) => setRoll(rollDice(request));
  const campaigns = useCampaigns();
  const campaignName = record.campaignId
    ? (campaigns.data?.find((campaign) => campaign.id === record.campaignId)?.name ?? "—")
    : "sem campanha";

  return (
    <div className={styles.sheetPage} data-rolling={roll ? "" : undefined}>
      <header className={styles.agent}>
        <div className={styles.agentName}>
          <input
            aria-label="Nome do agente"
            value={header.name}
            maxLength={160}
            disabled={locked}
            onChange={(event) => setHeader({ ...header, name: event.currentTarget.value })}
          />
          <p>
            {role || "sem classe"}
            {trails.length > 0 && (
              <select
                aria-label="Trilha"
                value={data.trail?.id ?? ""}
                disabled={locked}
                onChange={(event) => {
                  const trail = catalog.findTrail(event.currentTarget.value);
                  setData({ ...data, trail: trail ? { id: trail.id, label: trail.name } : null });
                }}
              >
                <option value="">sem trilha</option>
                {trails.map((trail) => (
                  <option key={trail.id} value={trail.id}>
                    {trail.name}
                  </option>
                ))}
              </select>
            )}
          </p>
        </div>
        <div className={styles.nex}>
          <span className={styles.nexLabel}>NEX</span>
          <Stepper
            label="o NEX"
            canLower={!locked && data.progression.nex > MIN_NEX}
            canRaise={!locked && data.progression.nex < MAX_NEX}
            onLower={() => setData(setNex(data, data.progression.nex - NEX_STEP))}
            onRaise={() => setData(setNex(data, data.progression.nex + NEX_STEP))}
          >
            <span className={styles.nexValue}>{data.progression.nex}%</span>
          </Stepper>
        </div>
        <dl className={styles.agentFacts}>
          <div>
            <dt>Patente</dt>
            <dd>{rank?.name ?? "—"}</dd>
          </div>
          <div>
            <dt>Campanha</dt>
            <dd>{campaignName}</dd>
          </div>
          <div>
            <dt>
              <label htmlFor="player-name">Jogador</label>
            </dt>
            <dd>
              <input
                id="player-name"
                value={header.player}
                maxLength={120}
                disabled={locked}
                onChange={(event) => setHeader({ ...header, player: event.currentTarget.value })}
              />
            </dd>
          </div>
        </dl>
        <p className={styles.saveState} data-state={state} role="status">
          {SAVE_LABELS[state]}
        </p>
      </header>

      <SheetNotice state={state} onReload={onReload} />

      <fieldset className={styles.board} disabled={locked}>
        <legend className="visually-hidden">Ficha de {header.name}</legend>
        <VitalsCard data={data} max={max} onChange={setData} />
        <AttributesCard data={data} onChange={setData} />
        <AttacksCard data={data} onChange={setData} onRoll={toss} />
        <SkillsCard data={data} onChange={setData} onRoll={toss} />
        <PowersCard data={data} catalog={catalog} onChange={setData} />
        <RitualsCard data={data} onChange={setData} />
        <InventoryCard data={data} onChange={setData} />
        <IdentityCard data={data} onChange={setData} />
      </fieldset>

      {children}

      {roll && (
        <RollReadout roll={roll} className={styles.rollDock}>
          <button type="button" aria-label="Fechar a rolagem" onClick={() => setRoll(null)}>
            <IconX aria-hidden="true" />
          </button>
        </RollReadout>
      )}
    </div>
  );
}

export function SheetNotice({ state, onReload }: { state: SaveState; onReload: () => void }) {
  if (state === "conflict") {
    return (
      <Notice
        tone="alert"
        actions={
          <TextButton tone="manila" onClick={onReload}>
            Abrir a versão mais nova
          </TextButton>
        }
      >
        Alguém salvou esta ficha enquanto você editava. Suas mudanças desde então não foram
        gravadas.
      </Notice>
    );
  }
  if (state === "readonly") {
    return <Notice>Só quem criou a ficha e o mestre da campanha podem mudar esta ficha.</Notice>;
  }
  if (state === "failed") {
    return (
      <Notice tone="alert">Não deu para salvar agora. A próxima mudança tenta de novo.</Notice>
    );
  }
  return null;
}
