import { IconFlask, IconPlus } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { useCampaignBestiary } from "@/hooks/campaigns/bestiary/queries";
import { useCampaignCharacters } from "@/hooks/characters/queries";
import type { useCatalogHomebrew } from "@/hooks/catalog/useCatalogHomebrew";
import type { Campaign } from "@/types/campaigns";
import type { CatalogEntry } from "@/types/ordem";
import { readText } from "@/utils/archive/entries";
import { homebrewData } from "@/utils/campaigns/homebrew/homebrew";
import { startingValues } from "@/utils/campaigns/homebrew/homebrewDefaults";
import type { Idea } from "@/utils/campaigns/homebrew/ideas";
import { GUIDES, type PartContext } from "@/utils/campaigns/homebrew/questions";
import { isOrdem } from "@/utils/systems/systems";
import { normalizeCharacter } from "@/utils/characters/normalize";
import { BrewButton } from "./BrewButton";
import { BrewNote } from "./BrewText";
import { HomebrewList } from "./HomebrewList";
import { IdeaDeck } from "./IdeaDeck";
import { KindWindow } from "./KindWindow";

interface HomebrewHomeProps {
  campaign: Campaign;
  entries: readonly CatalogEntry[];
  context: PartContext;
  homebrew: ReturnType<typeof useCatalogHomebrew>;
}

export function HomebrewHome({ campaign, entries, context, homebrew }: HomebrewHomeProps) {
  const [choosing, setChoosing] = useState(false);
  const bestiary = useCampaignBestiary(homebrew.master ? campaign.id : null);
  const characters = useCampaignCharacters(homebrew.master ? campaign.id : null);
  const sources = useMemo(
    () => ({
      creatures: (bestiary.data?.creatures ?? []).map(({ name, data }) => ({
        name,
        element: readText(data, "elemento"),
      })),
      agents: (characters.data ?? [])
        .filter(({ system }) => isOrdem(system))
        .map(({ name, data }) => {
          const sheet = normalizeCharacter(data).data;
          return { name, classId: sheet.klass?.id ?? "", resource: sheet.resource };
        }),
      campaign: campaign.name,
      resource: campaign.resource,
    }),
    [bestiary.data, characters.data, campaign],
  );
  const list = (
    <HomebrewList
      entries={entries}
      context={context}
      campaignId={campaign.id}
      master={homebrew.master}
    />
  );

  if (!homebrew.master) {
    return entries.length > 0 ? (
      list
    ) : (
      <EmptyState icon={IconFlask} title="Nenhum homebrew ainda">
        Quando o mestre criar, aparece aqui e nas gavetas da sua ficha.
      </EmptyState>
    );
  }

  const keep = ({ kind, name, values, text }: Idea) =>
    homebrew.add(
      homebrewData(startingValues(kind, { ...values, name, [GUIDES[kind].textKey]: text })),
    );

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
        <BrewNote as="p">Ritual, arma, item, poder e mais.</BrewNote>
      </section>
      <IdeaDeck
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
        open={choosing}
        creating={homebrew.creating}
        error={homebrew.createError}
        onClose={() => setChoosing(false)}
        onPick={homebrew.create}
      />
    </>
  );
}
