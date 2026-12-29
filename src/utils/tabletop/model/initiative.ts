import { createId } from "@/utils/id";
import { clamp } from "@/utils/schema";
import { playerScene } from "./document";
import { MAX_INITIATIVE_COMBATANTS, MAX_INITIATIVE_ROUND, MAX_INITIATIVE_SCORE } from "./limits";
import { updateDocument } from "./operations";
import type {
  Combatant,
  InitiativeState,
  ReversibleDocumentCommand,
  TabletopDocument,
  TabletopScene,
  TokenEntity,
} from "@/types/tabletop";

interface CombatantDraft {
  name: string;
  tokenId?: string;
  color?: string;
  score?: number;
}

export function updateInitiative(
  document: TabletopDocument,
  update: (initiative: InitiativeState) => InitiativeState,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => ({
    ...current,
    initiative: update(current.initiative),
  }));
}

function newcomers(state: InitiativeState, drafts: CombatantDraft[]): CombatantDraft[] {
  const present = new Set(
    state.combatants.flatMap((entry) => (entry.tokenId ? [entry.tokenId] : [])),
  );
  return drafts.filter((draft) => {
    if (!draft.tokenId) {
      return true;
    }
    const seen = present.has(draft.tokenId);
    present.add(draft.tokenId);
    return !seen;
  });
}

export function combatantsLeftOut(state: InitiativeState, drafts: CombatantDraft[]): number {
  const room = Math.max(0, MAX_INITIATIVE_COMBATANTS - state.combatants.length);
  return Math.max(0, newcomers(state, drafts).length - room);
}

export function addCombatants(state: InitiativeState, drafts: CombatantDraft[]): InitiativeState {
  const added: Combatant[] = newcomers(state, drafts).map((draft) => ({
    id: createId("initiative"),
    tokenId: draft.tokenId,
    conditions: undefined,
    name: draft.name.trim() || "Combatente",
    score: clamp(Math.round(draft.score ?? 0), -MAX_INITIATIVE_SCORE, MAX_INITIATIVE_SCORE),
    color: draft.color,
  }));
  return {
    ...state,
    combatants: [...state.combatants, ...added].slice(0, MAX_INITIATIVE_COMBATANTS),
  };
}

export function setScore(
  state: InitiativeState,
  combatantId: string,
  score: number,
): InitiativeState {
  return {
    ...state,
    combatants: state.combatants.map((entry) =>
      entry.id === combatantId
        ? {
            ...entry,
            score: clamp(Math.round(score), -MAX_INITIATIVE_SCORE, MAX_INITIATIVE_SCORE),
          }
        : entry,
    ),
  };
}

function reordered(state: InitiativeState, combatants: Combatant[]): InitiativeState {
  const current = state.combatants[state.currentTurnIndex];
  return {
    ...state,
    combatants,
    currentTurnIndex: Math.max(
      0,
      combatants.findIndex((entry) => entry === current),
    ),
  };
}

export function sortByScore(state: InitiativeState): InitiativeState {
  const sorted = reordered(
    state,
    state.combatants.toSorted((left, right) => right.score - left.score),
  );
  const notStarted = state.round === 1 && state.currentTurnIndex === 0;
  return notStarted ? { ...sorted, currentTurnIndex: 0 } : sorted;
}

export function moveCombatant(
  state: InitiativeState,
  combatantId: string,
  to: number,
): InitiativeState {
  const from = state.combatants.findIndex((entry) => entry.id === combatantId);
  const moving = state.combatants[from];
  const target = clamp(to, 0, state.combatants.length - 1);
  if (!moving || target === from) {
    return state;
  }
  return reordered(state, state.combatants.toSpliced(from, 1).toSpliced(target, 0, moving));
}

export function rollScores(
  state: InitiativeState,
  combatantIds: ReadonlySet<string>,
  roll: () => number,
): InitiativeState {
  return sortByScore({
    ...state,
    combatants: state.combatants.map((entry) =>
      combatantIds.has(entry.id)
        ? {
            ...entry,
            score: clamp(Math.round(roll()), -MAX_INITIATIVE_SCORE, MAX_INITIATIVE_SCORE),
          }
        : entry,
    ),
  });
}

export function removeCombatant(state: InitiativeState, combatantId: string): InitiativeState {
  const index = state.combatants.findIndex((entry) => entry.id === combatantId);
  if (index < 0) {
    return state;
  }
  const combatants = state.combatants.toSpliced(index, 1);
  const lastWasActing = index === state.currentTurnIndex && index === combatants.length;
  if (lastWasActing) {
    const opensRound = combatants.length > 0;
    return {
      ...state,
      combatants,
      currentTurnIndex: 0,
      round: opensRound ? nextRound(state.round) : state.round,
    };
  }
  const shift = index < state.currentTurnIndex ? 1 : 0;
  return { ...state, combatants, currentTurnIndex: state.currentTurnIndex - shift };
}

function nextRound(round: number): number {
  return Math.min(MAX_INITIATIVE_ROUND, round + 1);
}

function advanceTurn(state: InitiativeState, step: 1 | -1): InitiativeState {
  const total = state.combatants.length;
  if (total === 0) {
    return state;
  }
  const next = state.currentTurnIndex + step;
  if (next >= total) {
    return { ...state, currentTurnIndex: 0, round: nextRound(state.round) };
  }
  if (next < 0) {
    return state.round > 1
      ? { ...state, currentTurnIndex: total - 1, round: state.round - 1 }
      : state;
  }
  return { ...state, currentTurnIndex: next };
}

function tickToken(token: TokenEntity): TokenEntity {
  if (!token.conditionRounds) {
    return token;
  }
  const left = Object.entries(token.conditionRounds).map(
    ([condition, rounds]) => [condition, rounds - 1] as const,
  );
  const ended = new Set(left.filter(([, rounds]) => rounds <= 0).map(([condition]) => condition));
  const kept = left.filter(([, rounds]) => rounds > 0);
  const conditions = token.conditions?.filter((condition) => !ended.has(condition));
  return {
    ...token,
    conditions: conditions && conditions.length > 0 ? conditions : undefined,
    conditionRounds: kept.length > 0 ? Object.fromEntries(kept) : undefined,
  };
}

function tickScene(scene: TabletopScene): TabletopScene {
  return scene.tokens.some((token) => token.conditionRounds)
    ? { ...scene, tokens: scene.tokens.map(tickToken) }
    : scene;
}

function combatSceneIds(document: TabletopDocument): Set<string> {
  const fighting = new Set(document.initiative.combatants.flatMap(({ tokenId }) => tokenId ?? []));
  const scenes = document.scenes.filter((scene) =>
    scene.tokens.some((token) => fighting.has(token.id)),
  );
  return new Set((scenes.length > 0 ? scenes : [playerScene(document)]).map((scene) => scene.id));
}

function withInitiative(document: TabletopDocument, initiative: InitiativeState): TabletopDocument {
  const before = document.initiative;
  if (initiative === before) {
    return document;
  }
  const reachedRound = Math.max(before.reachedRound ?? 1, before.round);
  const roundEnded = initiative.round > reachedRound;
  const fought = roundEnded ? combatSceneIds(document) : new Set<string>();
  return {
    ...document,
    initiative: { ...initiative, reachedRound: Math.max(reachedRound, initiative.round) },
    scenes: roundEnded
      ? document.scenes.map((scene) => (fought.has(scene.id) ? tickScene(scene) : scene))
      : document.scenes,
  };
}

export function advanceCombat(
  document: TabletopDocument,
  step: 1 | -1,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) =>
    withInitiative(current, advanceTurn(current.initiative, step)),
  );
}

export function leaveCombat(
  document: TabletopDocument,
  combatantId: string,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) =>
    withInitiative(current, removeCombatant(current.initiative, combatantId)),
  );
}

export function endCombat(state: InitiativeState): InitiativeState {
  return { ...state, combatants: [], round: 1, reachedRound: undefined, currentTurnIndex: 0 };
}

export function withTokenNames(document: TabletopDocument): InitiativeState {
  const names = new Map(
    document.scenes.flatMap((scene) => scene.tokens.map(({ id, name }) => [id, name] as const)),
  );
  return {
    ...document.initiative,
    combatants: document.initiative.combatants.map((entry) => ({
      ...entry,
      name: (entry.tokenId && names.get(entry.tokenId)) || entry.name,
    })),
  };
}
