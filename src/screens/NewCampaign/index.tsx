import { useSearchParams } from "react-router";
import { Button } from "@/components/Button";
import { CampaignForm } from "@/components/CampaignForm";
import { PageTitle } from "@/components/PageHeader";
import { StepHeader } from "@/components/StepHeader";
import { SystemCover } from "@/components/SystemCover";
import { SystemPick } from "@/components/SystemPick";
import { SYSTEM_PARAM } from "@/utils/catalog/source";
import { systemOf } from "@/utils/systems/systems";

export function NewCampaignPage() {
  const [params, setParams] = useSearchParams();
  const system = systemOf(params.get(SYSTEM_PARAM) ?? "");
  const chooseAgain = () => setParams({});

  return (
    <>
      <PageTitle title="Nova campanha" />
      {!system && (
        <SystemPick
          title="O que vocês vão jogar?"
          note="Escolha o sistema da campanha. Ele não muda depois."
          back={{ to: "/campanhas", label: "Voltar para as campanhas" }}
          onPick={(slug) => setParams({ [SYSTEM_PARAM]: slug })}
        />
      )}
      <section aria-label="Nova campanha" hidden={!system}>
        {system && (
          <StepHeader
            title="Nova campanha"
            back={{ to: "/campanhas/nova", label: "Voltar para os sistemas" }}
          />
        )}
        <div className="grid items-start gap-8 lg:grid-cols-[300px_minmax(0,600px)] max-lg:gap-5 md:max-lg:grid-cols-[220px_minmax(0,1fr)] max-md:gap-3">
          {system && (
            <div className="grid gap-3 max-md:grid-cols-[96px_minmax(0,1fr)] max-md:items-center">
              <div className="relative aspect-[3/4] overflow-hidden bg-surface border border-line-strong rounded-lg max-md:[&>span]:hidden">
                <SystemCover system={system} />
              </div>
              <div className="grid gap-2 max-md:justify-items-start">
                <p className="md:hidden m-0 [font:700_var(--text-touch)/1.45_var(--font-sans)]">
                  {system.name}
                </p>
                <Button className="min-h-11 font-bold" onClick={chooseAgain}>
                  Trocar sistema
                </Button>
              </div>
            </div>
          )}
          <CampaignForm system={system?.slug ?? ""} closeLabel="Voltar" onClose={chooseAgain} />
        </div>
      </section>
    </>
  );
}
