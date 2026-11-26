import { clamp } from "@/utils/schema";
import { MAX_RESOURCE_VALUE, MAX_RESOURCES } from "./limits";
import { updateDocument } from "./operations";
import type { PartyResource, ReversibleDocumentCommand, TabletopDocument } from "@/types/tabletop";

type ResourcePatch = Partial<Omit<PartyResource, "id">>;

export function addResource(
  document: TabletopDocument,
  resource: Pick<PartyResource, "id" | "name">,
): ReversibleDocumentCommand | null {
  if (document.resources.length >= MAX_RESOURCES) {
    return null;
  }
  return updateDocument(document, (current) => ({
    ...current,
    resources: [...current.resources, { ...resource, value: 0, visible: true }],
  }));
}

export function patchResource(
  document: TabletopDocument,
  resourceId: string,
  patch: ResourcePatch,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => ({
    ...current,
    resources: current.resources.map((resource) => {
      if (resource.id !== resourceId) {
        return resource;
      }
      const next = { ...resource, ...patch };
      return {
        ...next,
        value: clamp(Math.round(next.value), -MAX_RESOURCE_VALUE, MAX_RESOURCE_VALUE),
      };
    }),
  }));
}

export function removeResource(
  document: TabletopDocument,
  resourceId: string,
): ReversibleDocumentCommand | null {
  return updateDocument(document, (current) => ({
    ...current,
    resources: current.resources.filter((resource) => resource.id !== resourceId),
  }));
}
