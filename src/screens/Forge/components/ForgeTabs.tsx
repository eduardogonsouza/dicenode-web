import { PageTabs } from "@/components/PageTabs";
import { forgePagePath, forgeTemplatesPath } from "@/utils/forge/templates";

export function ForgeTabs({
  campaignId,
  current,
}: {
  campaignId: string;
  current: "documentos" | "modelos";
}) {
  return (
    <PageTabs
      label="Forja"
      tabs={[
        {
          to: forgePagePath(campaignId),
          label: "Meus documentos",
          current: current === "documentos",
        },
        {
          to: forgeTemplatesPath(campaignId),
          label: "Biblioteca de modelos",
          current: current === "modelos",
        },
      ]}
    />
  );
}
