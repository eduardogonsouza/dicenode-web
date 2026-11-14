import { useRef, useState } from "react";
import { Dialog } from "@/components/Dialog";
import type { CreatedValues } from "@/features/characters/createdValues";
import { describeError } from "@/lib/api/describeError";
import type { HomebrewKind } from "@/types/homebrew";
import type { CatalogEntry } from "@/types/ordem";
import { homebrewData } from "./homebrew";
import { HomebrewForm } from "./HomebrewForm";
import { useHomebrewActions } from "./queries";
import sheet from "@/components/components.module.scss";
import styles from "../../pages.module.scss";

export interface HomebrewStart {
  kind: HomebrewKind;
  values?: CreatedValues;
  entry?: CatalogEntry;
}

interface HomebrewPanelProps {
  campaignId: string;
  start: HomebrewStart | null;
  onClose: () => void;
  onSaved?: (entry: CatalogEntry) => void;
}

function PanelBody({
  campaignId,
  start,
  onClose,
  onSaved,
}: HomebrewPanelProps & { start: HomebrewStart }) {
  const actions = useHomebrewActions(campaignId);
  const action = start.entry ? actions.update : actions.create;
  const saving = useRef(false);

  const done = (entry: CatalogEntry) => {
    onSaved?.(entry);
    onClose();
  };
  const settle = { onSuccess: done, onSettled: () => (saving.current = false) };
  const save = (values: CreatedValues) => {
    if (saving.current) return;
    saving.current = true;
    const draft = homebrewData(values);
    if (start.entry) {
      actions.update.mutate(
        { id: start.entry.id, draft: { name: draft.name, data: draft.data } },
        settle,
      );
    } else {
      actions.create.mutate(draft, settle);
    }
  };

  return (
    <div className={`${sheet.sheetDialogForm} ${styles.campaignsPanel}`}>
      <HomebrewForm
        kind={start.kind}
        values={start.values}
        editing={Boolean(start.entry)}
        pending={action.isPending}
        onCancel={onClose}
        onSave={save}
      />
      {action.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(action.error)}
        </p>
      )}
    </div>
  );
}

export function HomebrewPanel({ start, onClose, ...props }: HomebrewPanelProps) {
  const [last, setLast] = useState(start);
  const [opening, setOpening] = useState(0);
  if (start && start !== last) {
    setLast(start);
    setOpening(opening + 1);
  }
  const shown = start ?? last;
  return (
    <Dialog
      open={start !== null}
      onOpenChange={(open) => !open && onClose()}
      title={shown?.entry ? `Editar ${shown.entry.name}` : "Novo homebrew"}
      side
    >
      {shown && <PanelBody key={opening} {...props} start={shown} onClose={onClose} />}
    </Dialog>
  );
}
