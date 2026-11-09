import { useLoaderData } from "react-router";
import { normalizeTabletopDocument } from "@/features/tabletop/model/schema";
import { loadLocalTabletop, useTabletopSession } from "./session";
import { TabletopEditor } from "./TabletopEditor";

const GUEST_SCOPE = "guest";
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
  return (
    <TabletopEditor
      store={store}
      saveStatus={saveStatus}
      subtitle="sem conta, só neste navegador"
      createBlankDocument={createGuestDocument}
    />
  );
}
