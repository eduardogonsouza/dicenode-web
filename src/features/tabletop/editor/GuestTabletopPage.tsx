import { useState } from "react";
import { useLoaderData } from "react-router";
import { GuestUploadDialog } from "@/features/cloud/GuestUploadDialog";
import { env } from "@/lib/env";
import { useSession } from "@/lib/session/store";
import { normalizeTabletopDocument } from "@/features/tabletop/model/schema";
import { loadLocalTabletop, useTabletopSession } from "./session";
import { TabletopEditor } from "./TabletopEditor";

import { GUEST_SCOPE } from "@/features/live/scopes";

const GUEST_LIVE = {
  target: { scope: GUEST_SCOPE, tabletopId: null },
  playersPath: "/guest/jogadores",
};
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
  const canUpload = env.remoteEnabled && session !== null;
  return (
    <>
      <TabletopEditor
        store={store}
        saveStatus={saveStatus}
        subtitle="sem conta, só neste navegador"
        createBlankDocument={createGuestDocument}
        live={GUEST_LIVE}
        menuExtras={
          canUpload ? [{ label: "Guardar na conta…", run: () => setUploading(true) }] : []
        }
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
