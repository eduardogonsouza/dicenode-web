import { useEffect, useMemo, useState } from "react";
import { ConditionEffects } from "@/hooks/characters/conditionEffects";
import { usePeerSession, usePeerSounding } from "@/hooks/live/usePeerSession";
import { createPeerSession } from "@/utils/live/peerSession";
import { useLoaderData, useNavigate } from "react-router";
import {
  forgetPendingGuestUpload,
  hasPendingGuestUpload,
  rememberPendingGuestUpload,
} from "@/utils/auth/returnPath";
import { useAccountLibrary } from "@/utils/cloud/accountLibrary";
import { GuestUploadDialog } from "./components/GuestUploadDialog";
import { UnsavedTableNotice } from "./components/UnsavedTableNotice";
import { useLeaveWarning } from "@/hooks/browser";
import type { LoadedTabletop } from "@/types/editor";
import { env } from "@/utils/env";
import { useSession } from "@/utils/session/store";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import { loadLocalTabletop, useTabletopSession } from "@/utils/tabletop/editor/session";
import { TabletopEditor } from "@/components/TabletopEditor";

import { GUEST_SCOPE } from "@/utils/live/scopes";

const GUEST_LIVE = {
  target: { scope: GUEST_SCOPE, tabletopId: null },
  playersPath: "/guest/jogadores",
};
const GUEST_TRAIL = [{ label: "Início", to: "/" }, { label: "Mesa rápida" }];
const FIRST_SCENE_ID = "scene-guest-1";

function createGuestDocument() {
  return normalizeTabletopDocument({
    title: "Mesa rápida",
    scenes: [{ id: FIRST_SCENE_ID, name: "Cena 1" }],
    playerSceneId: FIRST_SCENE_ID,
    shownToPlayers: false,
  });
}

export function loadGuestTabletop() {
  return loadLocalTabletop(GUEST_SCOPE, createGuestDocument);
}

export function GuestTabletopPage() {
  const loaded = useLoaderData<typeof loadGuestTabletop>();
  const [unsavedAccepted, setUnsavedAccepted] = useState(false);
  if (loaded.storage === "unavailable" && !unsavedAccepted) {
    return <UnsavedTableNotice onContinue={() => setUnsavedAccepted(true)} />;
  }
  return <GuestTabletop loaded={loaded} />;
}

function GuestTabletop({ loaded }: { loaded: LoadedTabletop }) {
  const [peers] = useState(() => createPeerSession());
  const { store, saveStatus } = useTabletopSession(
    GUEST_SCOPE,
    loaded,
    (before, after, _command, origin) => peers.local(before, after, origin),
  );
  useLeaveWarning(saveStatus !== "ok");
  const leading = usePeerSession(peers, store, GUEST_SCOPE, null);
  const sounding = usePeerSounding(peers);
  const live = useMemo(() => ({ ...GUEST_LIVE, leading, sounding }), [leading, sounding]);
  const session = useSession();
  const navigate = useNavigate();
  const signedIn = env.remoteEnabled && session !== null;
  const [uploading, setUploading] = useState(() => signedIn && hasPendingGuestUpload());
  const account = useAccountLibrary(signedIn);
  useEffect(() => {
    if (signedIn) {
      forgetPendingGuestUpload();
    }
  }, [signedIn]);
  const signUpToSave = () => {
    rememberPendingGuestUpload();
    void navigate("/auth/cadastro");
  };
  const menuExtras = signedIn
    ? [{ label: "Levar para uma campanha…", run: () => setUploading(true) }]
    : env.remoteEnabled
      ? [{ label: "Criar conta e levar para uma campanha…", run: signUpToSave }]
      : [];
  return (
    <ConditionEffects campaignId={null}>
      <TabletopEditor
        store={store}
        saveStatus={saveStatus}
        trail={GUEST_TRAIL}
        createBlankDocument={createGuestDocument}
        live={live}
        account={signedIn ? account : undefined}
        menuExtras={menuExtras}
      />
      {uploading && (
        <GuestUploadDialog
          open
          onOpenChange={setUploading}
          document={() => store.getSnapshot().document}
        />
      )}
    </ConditionEffects>
  );
}
