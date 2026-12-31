import { IconPlus } from "@tabler/icons-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { describeError } from "@/api/describeError";
import { Button } from "@/components/Button";
import { useBringCreature } from "@/hooks/archive/mutations";
import type { Campaign } from "@/types/campaigns";
import type { CatalogEntry } from "@/types/ordem";
import { entryPath } from "@/utils/archive/entries";
import { withCampaign } from "@/utils/campaigns/scope";
import { readBook } from "@/utils/systems/fantasy/book";
import { bookMonsterSchema, monsterCreature } from "@/utils/systems/fantasy/monsters";

interface BringMonsterProps {
  entry: CatalogEntry;
  campaign: Campaign | null;
}

export function BringMonster({ entry, campaign }: BringMonsterProps) {
  const navigate = useNavigate();
  const campaignId = campaign?.role === "master" ? campaign.id : null;
  const bring = useBringCreature(campaignId);
  const [monster] = readBook([entry], bookMonsterSchema);
  if (!monster) return null;
  const place = campaignId ? "Bestiário da campanha" : "Bestiário";
  return (
    <Button
      tone="primary"
      className="justify-self-start mt-2 max-w-full py-1.5 leading-[1.3] whitespace-normal"
      disabled={bring.isPending}
      onClick={() =>
        bring.mutate(monsterCreature(monster), {
          onSuccess: ({ token }) =>
            toast.success(`${entry.name} está no ${place}.`, {
              action: {
                label: "Abrir",
                onClick: () => void navigate(withCampaign(entryPath(token.id), campaignId)),
              },
            }),
          onError: (error) => toast.error(describeError(error)),
        })
      }
    >
      <IconPlus aria-hidden="true" />
      {bring.isPending ? "Trazendo…" : `Trazer para o ${place}`}
    </Button>
  );
}
