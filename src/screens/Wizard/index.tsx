import { Fragment, useEffect, useRef, type ReactElement } from "react";
import { useSearchParams } from "react-router";
import { describeError } from "@/api/describeError";
import { Notice } from "@/components/Notice";
import { PageTitle } from "@/components/PageHeader";
import { SystemPick } from "@/components/SystemPick";
import { useCampaignScope, useScopePending } from "@/hooks/campaigns/queries";
import { useSheetCreation } from "@/hooks/characters/useWizard";
import { CAMPAIGN_PARAM } from "@/utils/campaigns/scope";
import { fantasyGuide } from "@/utils/systems/guides/fantasy";
import { freeGuide } from "@/utils/systems/guides/free";
import { survivalGuide } from "@/utils/systems/guides/survival";
import { newSystemSheet } from "@/utils/systems/sheets";
import {
  DEFAULT_SYSTEM,
  systemOf,
  type BlockSystem,
  type SystemSlug,
} from "@/utils/systems/systems";
import { FantasySteps } from "./components/FantasySteps";
import { FreeSteps } from "./components/FreeSteps";
import { OrdemWizard } from "./components/OrdemWizard";
import { SurvivalSteps } from "./components/SurvivalSteps";
import { SystemWizard } from "./components/SystemWizard";

const SYSTEM_PARAM = "sistema";

const BLOCK_GUIDES: Record<BlockSystem, (system: BlockSystem) => ReactElement> = {
  "fantasia-5e": (system) => (
    <SystemWizard system={system} guide={fantasyGuide} Steps={FantasySteps} />
  ),
  "sobrevivencia-zumbi": (system) => (
    <SystemWizard system={system} guide={survivalGuide} Steps={SurvivalSteps} />
  ),
  livre: (system) => <SystemWizard system={system} guide={freeGuide} Steps={FreeSteps} />,
};

const GUIDES: Record<SystemSlug, () => ReactElement> = {
  "ordem-paranormal": () => <OrdemWizard />,
  ...(Object.fromEntries(
    Object.entries(BLOCK_GUIDES).map(([slug, render]) => [slug, () => render(slug as BlockSystem)]),
  ) as Record<BlockSystem, () => ReactElement>),
};

function QuickSheet({ campaignId, system }: { campaignId: string | null; system: string }) {
  const { startBlank, error } = useSheetCreation(true);
  const create = () => void startBlank(system, campaignId, newSystemSheet(system));
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    create();
  });
  return (
    <>
      <PageTitle title="Novo agente" />
      {error ? (
        <Notice tone="alert" onRetry={create}>
          {describeError(error)}
        </Notice>
      ) : (
        <Notice tone="status">Criando a ficha…</Notice>
      )}
    </>
  );
}

function SystemQuestion() {
  const [search, setSearch] = useSearchParams();
  const pick = (system: SystemSlug) => {
    const next = new URLSearchParams(search);
    next.set(SYSTEM_PARAM, system);
    setSearch(next);
  };
  return (
    <>
      <PageTitle title="Novo agente" />
      <SystemPick
        title="O que você vai jogar?"
        note="Escolha o sistema da ficha. Ele não muda depois."
        back={{ to: "/fichas", label: "Voltar para os agentes" }}
        onPick={pick}
      />
    </>
  );
}

export function WizardPage() {
  const [search] = useSearchParams();
  const scope = useCampaignScope();
  const scopePending = useScopePending();
  const asked = search.get(SYSTEM_PARAM);
  if (scopePending) return <Notice tone="status">Abrindo a campanha…</Notice>;
  const system = scope ? scope.system : asked && systemOf(asked)?.slug;
  if (!system && !search.has(CAMPAIGN_PARAM)) return <SystemQuestion />;
  const slug = systemOf(system || DEFAULT_SYSTEM)?.slug;
  return slug ? (
    <Fragment key={`${scope?.id ?? ""}:${slug}`}>{GUIDES[slug]()}</Fragment>
  ) : (
    <QuickSheet campaignId={scope?.id ?? null} system={system || DEFAULT_SYSTEM} />
  );
}
