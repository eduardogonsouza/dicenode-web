import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { z } from "zod";
import { useCampaigns } from "@/features/campaigns/queries";
import { CAMPAIGN_PARAM } from "@/features/campaigns/scope";
import { readStored, removeStored, writeStored } from "@/lib/storage";
import { OPEN_CAMPAIGN_KEY, resolveOpenCampaign } from "./openCampaign";

function withoutCampaign(pathname: string, search: string) {
  if (pathname.startsWith("/campanhas/")) return "/campanhas";
  const params = new URLSearchParams(search);
  params.delete(CAMPAIGN_PARAM);
  return params.size > 0 ? `${pathname}?${params.toString()}` : pathname;
}

export function useOpenCampaign() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const campaigns = useCampaigns();
  const [stored, setStored] = useState(() => readStored(OPEN_CAMPAIGN_KEY, z.string()));
  const { campaign, remember } = resolveOpenCampaign({
    pathname,
    search,
    stored,
    campaigns: campaigns.data,
  });
  if (remember !== stored) setStored(remember);

  useEffect(() => {
    if (remember) writeStored(OPEN_CAMPAIGN_KEY, remember);
    else removeStored(OPEN_CAMPAIGN_KEY);
  }, [remember]);

  const close = () => {
    setStored(null);
    removeStored(OPEN_CAMPAIGN_KEY);
    void navigate(withoutCampaign(pathname, search));
  };

  return { campaign, close };
}
