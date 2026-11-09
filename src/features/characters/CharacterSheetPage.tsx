import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ConfirmDialog } from "@/components/Dialog";
import { normalizeCharacter, MAX_NEX, MIN_NEX } from "@/features/character/normalize";
import { useCampaigns } from "@/features/campaigns/queries";
import { RollReadout } from "@/features/dice/RollReadout";
import { rollDice } from "@/features/dice/dice";
import { ApiError } from "@/lib/api/http";
import { describeError } from "@/lib/api/describeError";
import { useDebouncedSave } from "@/lib/useDebouncedSave";
import type { CharacterData } from "@/types/character";
import type { CharacterRecord, SaveState } from "@/types/characters";
import type { RollRequest, RollResult } from "@/types/dice";
import type { OrdemCatalog } from "@/types/ordem";
import { deleteCharacter, saveCharacterData, updateCharacter } from "./api";
import { characterKeys, useCharacter, useOrdemCatalog } from "./queries";
import { maxVitals, patente, setNex } from "./sheet";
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
import styles from "./Characters.module.css";

interface SheetEditorProps {
  record: CharacterRecord;
  catalog: OrdemCatalog;
  onReload: () => void;
}

const SAVE_LABELS: Record<SaveState, string> = {
  saved: "salva",
  saving: "salvando…",
  conflict: "alguém mudou esta ficha",
  readonly: "só leitura",
  failed: "não salvou",
};

const NEX_STEP = 5;

function saveFailureState(error: Error): SaveState {
  if (error instanceof ApiError && error.status === 409) {
    return "conflict";
  }
  if (error instanceof ApiError && error.status === 404) {
    return "readonly";
  }
  return "failed";
}

function SheetEditor({ record, catalog, onReload }: SheetEditorProps) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const normalized = normalizeCharacter(record.data);
  const [data, setData] = useState(normalized.data);
  const [saved, setSaved] = useState(normalized.data);
  const [state, setState] = useState<SaveState>(normalized.readOnly ? "readonly" : "saved");
  const [header, setHeader] = useState({ name: record.name, player: record.playerName ?? "" });
  const [savedHeader, setSavedHeader] = useState(header);
  const [roll, setRoll] = useState<RollResult | null>(null);
  const [deleting, setDeleting] = useState(false);
  const revision = useRef(record.revision);
  const locked = state === "readonly" || state === "conflict";

  const saveData = useMutation({
    scope: { id: `character:${record.id}` },
    mutationFn: (value: CharacterData) => saveCharacterData(record.id, revision.current, value),
    onSuccess: (next) => {
      revision.current = next.revision;
      client.setQueryData(characterKeys.one(record.id), next);
      setState("saved");
    },
    onError: (error) => setState(saveFailureState(error)),
  });

  useDebouncedSave(data, saved, (value: CharacterData) => {
    setSaved(value);
    if (locked) {
      return;
    }
    setState("saving");
    saveData.mutate(value);
  });

  useDebouncedSave(header, savedHeader, (value) => {
    setSavedHeader(value);
    if (!locked && value.name.trim()) {
      void updateCharacter(record.id, {
        name: value.name.trim(),
        playerName: value.player.trim() || null,
      }).then(() => client.invalidateQueries({ queryKey: characterKeys.list }));
    }
  });

  const max = maxVitals(data, catalog);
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
          <button
            type="button"
            aria-label="Baixar o NEX"
            disabled={locked || data.progression.nex <= MIN_NEX}
            onClick={() => setData(setNex(data, data.progression.nex - NEX_STEP))}
          >
            −
          </button>
          <span className={styles.nexValue}>{data.progression.nex}%</span>
          <button
            type="button"
            aria-label="Subir o NEX"
            disabled={locked || data.progression.nex >= MAX_NEX}
            onClick={() => setData(setNex(data, data.progression.nex + NEX_STEP))}
          >
            +
          </button>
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

      {state === "conflict" && (
        <p className={styles.notice} role="alert">
          Alguém salvou esta ficha enquanto você editava. Suas mudanças desde então não foram
          gravadas.{" "}
          <button type="button" className={styles.textButton} onClick={onReload}>
            Abrir a versão mais nova
          </button>
        </p>
      )}
      {state === "readonly" && (
        <p className={styles.notice}>
          Só quem criou a ficha e o mestre da campanha podem mudar esta ficha.
        </p>
      )}
      {state === "failed" && (
        <p className={styles.notice} role="alert">
          Não deu para salvar agora. A próxima mudança tenta de novo.
        </p>
      )}

      <fieldset className={styles.board} disabled={locked}>
        <legend className={styles.visuallyHidden}>Ficha de {header.name}</legend>
        <VitalsCard data={data} max={max} onChange={setData} />
        <AttributesCard data={data} onChange={setData} />
        <AttacksCard data={data} onChange={setData} onRoll={toss} />
        <SkillsCard data={data} onChange={setData} onRoll={toss} />
        <PowersCard data={data} catalog={catalog} onChange={setData} />
        <RitualsCard data={data} onChange={setData} />
        <InventoryCard data={data} onChange={setData} />
        <IdentityCard data={data} onChange={setData} />
      </fieldset>

      <div className={styles.sheetFoot}>
        <Link to="/fichas" className={styles.textButton}>
          ← Todas as fichas
        </Link>
        {!locked && (
          <button type="button" className={styles.textButton} onClick={() => setDeleting(true)}>
            Mandar para a lixeira
          </button>
        )}
      </div>

      {roll && (
        <RollReadout roll={roll} className={styles.rollDock}>
          <button type="button" aria-label="Fechar a rolagem" onClick={() => setRoll(null)}>
            <X aria-hidden="true" />
          </button>
        </RollReadout>
      )}

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Mandar ${header.name} para a lixeira?`}
        description="A ficha sai da lista e fica na lixeira, de onde dá para restaurar."
        confirmLabel="Mandar para a lixeira"
        onConfirm={() =>
          void deleteCharacter(record.id).then(() => {
            void client.invalidateQueries({ queryKey: characterKeys.list });
            void client.invalidateQueries({ queryKey: characterKeys.trash });
            void navigate("/fichas");
          })
        }
      />
    </div>
  );
}

export function CharacterSheetPage() {
  const { characterId = "" } = useParams();
  const character = useCharacter(characterId);
  const { catalog, isPending: catalogPending } = useOrdemCatalog();
  const [generation, setGeneration] = useState(0);

  if (character.isPending || catalogPending) {
    return <p className={styles.notice}>Abrindo a ficha…</p>;
  }
  if (character.isError) {
    return (
      <p className={styles.notice} role="alert">
        {describeError(character.error)} <Link to="/fichas">Voltar às fichas</Link>
      </p>
    );
  }
  return (
    <SheetEditor
      key={`${character.data.id}-${generation}`}
      record={character.data}
      catalog={catalog}
      onReload={() => void character.refetch().then(() => setGeneration((value) => value + 1))}
    />
  );
}
