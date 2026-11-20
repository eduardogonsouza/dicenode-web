import { useState } from "react";
import { useLoaderData } from "react-router";
import { useAccountLibrary } from "@/utils/cloud/accountLibrary";
import { GuestUploadDialog } from "@/screens/GuestTabletop/components/GuestUploadDialog";
import { env } from "@/utils/env";
import { useSession } from "@/utils/session/store";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import { loadLocalTabletop, useTabletopSession } from "@/utils/tabletop/editor/session";
import { TabletopEditor } from "@/components/tabletop/editor/TabletopEditor";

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
  });
}

export function loadGuestTabletop() {
  return loadLocalTabletop(GUEST_SCOPE, createGuestDocument);
}

export function GuestTabletopPage() {
  const loaded = useLoaderData<typeof loadGuestTabletop>();
  const { store, saveStatus } = useTabletopSession(GUEST_SCOPE, loaded);
  const session = useSession();
  const [uploading, setUploading] = useState(false);
  const signedIn = env.remoteEnabled && session !== null;
  const account = useAccountLibrary(signedIn);
  return (
    <>
      <TabletopEditor
        store={store}
        saveStatus={saveStatus}
        trail={GUEST_TRAIL}
        createBlankDocument={createGuestDocument}
        live={GUEST_LIVE}
        account={signedIn ? account : undefined}
        menuExtras={signedIn ? [{ label: "Guardar na conta…", run: () => setUploading(true) }] : []}
      />
      {uploading && (
        <GuestUploadDialog
          open
          onOpenChange={setUploading}
          document={() => store.getSnapshot().document}
        />
      )}
    </>
  );
}
