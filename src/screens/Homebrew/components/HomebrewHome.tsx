import { IconFlask, IconPlus } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { useCampaignBestiary } from "@/hooks/campaigns/bestiary/queries";
import { useCampaignCharacters } from "@/hooks/characters/queries";
import type { useCatalogHomebrew } from "@/hooks/catalog/useCatalogHomebrew";
import type { Campaign } from "@/types/campaigns";
import type { CatalogEntry } from "@/types/ordem";
import { readText } from "@/utils/archive/entries";
import type { Brew, BrewSystem } from "@/utils/campaigns/homebrew/brews/brew";
import type { Idea } from "@/utils/campaigns/homebrew/ideas";
import type { PartContext } from "@/utils/campaigns/homebrew/questions";
import { BrewButton } from "./BrewButton";
import { BrewNote } from "./BrewText";
import { HomebrewList } from "./HomebrewList";
import { IdeaDeck } from "./IdeaDeck";
import { KindWindow } from "./KindWindow";

interface HomebrewHomeProps {
  campaign: Campaign;
  system: BrewSystem;
  entries: readonly CatalogEntry[];
  context: PartContext;
  homebrew: ReturnType<typeof useCatalogHomebrew>;
}

export function HomebrewHome({ campaign, system, entries, context, homebrew }: HomebrewHomeProps) {
  const [choosing, setChoosing] = useState(false);
  const bestiary = useCampaignBestiary(homebrew.master ? campaign.id : null);
  const characters = useCampaignCharacters(homebrew.master ? campaign.id : null);
  const sources = useMemo(
    () => ({
      creatures: (bestiary.data?.creatures ?? []).map(({ name, data }) => ({
        name,
        element: readText(data, "elemento"),
      })),
      agents: system.ideaAgents(characters.data ?? []),
      campaign: campaign.name,
      resource: campaign.resource,
    }),
    [bestiary.data, characters.data, campaign, system],
  );
  const list = (
    <HomebrewList
      entries={entries}
      context={context}
      campaign={campaign}
      master={homebrew.master}
    />
  );

  if (!homebrew.master) {
    return entries.length > 0 ? (
      list
    ) : (
      <EmptyState icon={IconFlask} title="Nenhum homebrew ainda">
        {system.emptyText}
      </EmptyState>
    );
  }

  const keep = (brew: Brew, { name, values, text }: Idea) =>
    homebrew.add(brew.write(brew.start({ ...values, name, [brew.textKey]: text })));

  return (
    <>
      <section
        className="grid justify-items-center gap-3.5 py-12 px-6 border border-solid border-line rounded-lg bg-surface text-center max-md:py-7 max-md:px-4"
        data-brew-hero=""
      >
        <BrewButton
          tone="primary"
          className="min-h-[60px] px-7 text-[length:19px] rounded-lg max-md:w-full"
          aria-haspopup="dialog"
          onClick={() => {
            homebrew.forgetError();
            setChoosing(true);
          }}
        >
          <IconPlus aria-hidden="true" />
          Criar homebrew
        </BrewButton>
        <BrewNote as="p">{system.pitch}</BrewNote>
      </section>
      <IdeaDeck
        system={system}
        sources={sources}
        context={context}
        loading={[bestiary, characters].some(
          ({ isPending, failureCount }) => isPending && failureCount === 0,
        )}
        creating={homebrew.creating}
        onUse={keep}
      />
      {list}
      <KindWindow
        brews={system.brews}
        open={choosing}
        creating={homebrew.creating}
        error={homebrew.createError}
        onClose={() => setChoosing(false)}
        onPick={homebrew.create}
      />
    </>
  );
}
