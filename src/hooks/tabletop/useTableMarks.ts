import { useState } from "react";
import type { EditorAction } from "@/types/editor";
import type { TabletopScene } from "@/types/tabletop";
import { removeDrawing, rotateDrawing } from "@/utils/tabletop/model/drawings";
import {
  moveTemplate,
  removeDoor,
  removeTemplate,
  rotateTemplate,
} from "@/utils/tabletop/model/operations";
import type { EditDocument } from "./useDocumentEdit";

interface Mark {
  kind: "drawing" | "door" | "template";
  id: string;
}

interface TableMarksOptions {
  scene: TabletopScene;
  active: boolean;
  edit: EditDocument;
}

export function useTableMarks({ scene, active, edit }: TableMarksOptions) {
  const [mark, selectMark] = useState<Mark | null>(null);
  const chosenId = (kind: Mark["kind"]) => (active && mark?.kind === kind ? mark.id : null);
  const drawingId = chosenId("drawing");
  const doorId = chosenId("door");
  const templateId = chosenId("template");
  const drawing = scene.drawings.find((stroke) => stroke.id === drawingId);
  const door = scene.doors.find((entry) => entry.id === doorId);
  const template = scene.templates.find((entry) => entry.id === templateId);

  const removeMark = () => {
    if (drawing) {
      edit((current) => removeDrawing(current, scene.id, drawing.id), "Traço apagado.");
    } else if (door) {
      edit((current) => removeDoor(current, scene.id, door.id), "Porta apagada.");
    } else if (template) {
      edit(
        (current) => removeTemplate(current, scene.id, template.id),
        template.trigger ? "Zona de gatilho apagada." : "Área apagada.",
      );
    }
    selectMark(null);
  };

  const rotateMark = (degrees: number) => {
    if (drawing) {
      edit((current) => rotateDrawing(current, scene.id, drawing.id, degrees));
      return true;
    }
    if (template?.shape === "cone" || template?.shape === "line") {
      edit((current) => rotateTemplate(current, scene.id, template.id, degrees));
      return true;
    }
    return false;
  };

  const runOnMark = (action: EditorAction): boolean => {
    if (!drawing && !door && !template) {
      return false;
    }
    if (action.type === "delete") {
      removeMark();
      return true;
    }
    if (action.type === "rotate") {
      return rotateMark(action.degrees);
    }
    if (action.type === "nudge" && template) {
      const step = scene.grid.size;
      const offset = { x: action.dx * step, y: action.dy * step };
      edit((current) => moveTemplate(current, scene.id, template.id, offset));
      return true;
    }
    if (action.type === "escape") {
      selectMark(null);
    }
    return false;
  };

  return { drawing, door, template, selectMark, runOnMark };
}
