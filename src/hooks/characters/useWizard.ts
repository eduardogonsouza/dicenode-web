import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import type { z } from "zod";
import { createCharacter } from "@/api/characters";
import { characterKeys } from "@/hooks/characters/queries";
import type { CharacterDraft } from "@/types/character";
import { readStored, removeStored, writeStored } from "@/utils/storage";

interface WizardProgress<Draft> {
  draft: Draft;
  step: number;
  campaignId: string;
}

export function useWizardProgress<Draft>(
  name: string,
  schema: z.ZodType<WizardProgress<Draft>>,
  blank: () => Draft,
  presetCampaignId: string | null,
) {
  const key = presetCampaignId === null ? name : `${name}:${presetCampaignId}`;
  const [saved] = useState(() => readStored(key, schema));
  const [draft, setDraft] = useState(() => saved?.draft ?? blank());
  const [step, setStep] = useState(saved?.step ?? 0);
  const [campaignId, setCampaignId] = useState(saved?.campaignId ?? presetCampaignId ?? "");
  useEffect(() => {
    writeStored(key, { draft, step, campaignId });
  }, [key, draft, step, campaignId]);
  const clear = () => removeStored(key);
  const reset = () => {
    clear();
    setDraft(blank());
    setCampaignId(presetCampaignId ?? "");
  };
  return { draft, setDraft, step, setStep, campaignId, setCampaignId, reset, clear };
}

interface WizardStepsInput {
  step: number;
  setStep: (step: number) => void;
  missing: readonly (string | null)[];
  ready?: boolean;
  canWait?: (step: number) => boolean;
}

export function useWizardSteps({
  step,
  setStep,
  missing,
  ready = true,
  canWait = () => false,
}: WizardStepsInput) {
  const [resume, setResume] = useState<number | null>(null);
  const stageRef = useRef<HTMLElement>(null);
  const target = resume ?? step + 1;
  const firstBlocked = (before: number) =>
    missing.findIndex((text, at) => at < before && text !== null && !canWait(at));
  const goTo = (next: number) => {
    setStep(next);
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => stageRef.current?.focus());
  };
  const leaveTo = (next: number) => {
    setResume(null);
    goTo(next);
  };
  return {
    step,
    stageRef,
    target,
    blockedAt: firstBlocked(step + 1),
    reachable: (next: number) => next <= step || (ready && firstBlocked(next) === -1),
    revisit: (next: number) => {
      setResume(next < step ? (resume ?? step) : null);
      goTo(next);
    },
    advance: () => {
      const blocked = firstBlocked(target);
      if (blocked === -1) leaveTo(target);
      else goTo(blocked);
    },
    back: () => leaveTo(step - 1),
    restart: () => leaveTo(0),
  };
}

export function useSheetCreation(replace = false) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const create = useMutation({
    networkMode: "always",
    mutationFn: createCharacter,
    onSuccess: () => client.invalidateQueries({ queryKey: characterKeys.list }),
  });
  const busy = useRef(false);
  const start = async (draft: CharacterDraft<object>, onCreated?: () => void) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const record = await create.mutateAsync(draft);
      onCreated?.();
      void navigate(`/fichas/${record.id}`, { replace });
    } catch {
      busy.current = false;
    }
  };
  const startBlank = (system: string, campaignId: string | null, data: object) =>
    start({
      name: "Ficha sem nome",
      campaignId,
      playerName: null,
      system,
      imageAssetId: null,
      data,
    });
  return {
    start,
    startBlank,
    creating: create.isPending || create.isSuccess,
    error: create.error,
  };
}
