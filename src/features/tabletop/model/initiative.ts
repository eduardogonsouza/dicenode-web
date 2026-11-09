import { createId } from "@/lib/id";
import { clamp } from "@/lib/schema";
import { MAX_INITIATIVE_COMBATANTS, MAX_INITIATIVE_ROUND, MAX_INITIATIVE_SCORE } from "./limits";
import { updateDocument } from "./operations";
import type {
  Combatant,
  InitiativeState,
  ReversibleDocumentCommand,
  TabletopDocument,
} from "@/types/tabletop";

export interface CombatantDraft {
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

export function addCombatants(state: InitiativeState, drafts: CombatantDraft[]): InitiativeState {
  const present = new Set(
    state.combatants.flatMap((entry) => (entry.tokenId ? [entry.tokenId] : [])),
  );
  const fresh = drafts.filter((draft) => {
    if (!draft.tokenId) {
      return true;
    }
    const seen = present.has(draft.tokenId);
    present.add(draft.tokenId);
    return !seen;
  });
  const added: Combatant[] = fresh.map((draft) => ({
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

export function sortByScore(state: InitiativeState): InitiativeState {
  const current = state.combatants[state.currentTurnIndex];
  const combatants = state.combatants.toSorted((left, right) => right.score - left.score);
  return {
    ...state,
    combatants,
    currentTurnIndex: Math.max(
      0,
      combatants.findIndex((entry) => entry === current),
    ),
  };
}

export function removeCombatant(state: InitiativeState, combatantId: string): InitiativeState {
  const index = state.combatants.findIndex((entry) => entry.id === combatantId);
  if (index < 0) {
    return state;
  }
  const combatants = state.combatants.toSpliced(index, 1);
  const shift = index < state.currentTurnIndex ? 1 : 0;
  return {
    ...state,
    combatants,
    currentTurnIndex: clamp(state.currentTurnIndex - shift, 0, Math.max(0, combatants.length - 1)),
  };
}

export function advanceTurn(state: InitiativeState, step: 1 | -1): InitiativeState {
  const total = state.combatants.length;
  if (total === 0) {
    return state;
  }
  const next = state.currentTurnIndex + step;
  if (next >= total) {
    return {
      ...state,
      currentTurnIndex: 0,
      round: Math.min(MAX_INITIATIVE_ROUND, state.round + 1),
    };
  }
  if (next < 0) {
    return state.round > 1
      ? { ...state, currentTurnIndex: total - 1, round: state.round - 1 }
      : state;
  }
  return { ...state, currentTurnIndex: next };
}

export function endCombat(state: InitiativeState): InitiativeState {
  return { ...state, combatants: [], round: 1, currentTurnIndex: 0 };
}
