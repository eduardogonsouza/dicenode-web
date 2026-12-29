import { matchQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";
import { describeError } from "@/api/describeError";
import { toastUndoable } from "@/components/Toaster";
import { withoutIds } from "@/utils/withoutIds";

interface PendingDelete {
  message: string;
  ids: string[];
  keys: QueryKey[];
  commit: () => Promise<unknown>;
}

export function useDeleteWithUndo() {
  const client = useQueryClient();
  return ({ message, ids, keys, commit }: PendingDelete) => {
    for (const queryKey of keys) {
      client.setQueriesData({ queryKey }, (data: unknown) => withoutIds(data, ids));
    }
    const stopHiding = client.getQueryCache().subscribe((event) => {
      if (event.type !== "updated" || event.action.type !== "success") return;
      const { query } = event;
      if (!keys.some((queryKey) => matchQuery({ queryKey }, query))) return;
      const kept = withoutIds(query.state.data, ids);
      if (kept !== query.state.data) client.setQueryData(query.queryKey, kept);
    });
    const refresh = () => {
      stopHiding();
      for (const queryKey of keys) void client.invalidateQueries({ queryKey });
    };
    toastUndoable(message, {
      onUndo: refresh,
      onKeep: () =>
        void commit().then(refresh, (error: unknown) => {
          refresh();
          toast.error(describeError(error));
        }),
    });
  };
}
