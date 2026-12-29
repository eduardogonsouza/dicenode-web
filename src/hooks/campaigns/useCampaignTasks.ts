import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { checkTask, createTask, deleteTask, listTasks } from "@/api/campaigns";
import { describeError } from "@/api/describeError";
import { toastUndo } from "@/components/Toaster";
import { queryKeys } from "@/hooks/campaigns/queries";
import type { CampaignTask } from "@/types/campaigns";

async function recreateTask(campaignId: string, { body, done }: CampaignTask) {
  const task = await createTask(campaignId, body);
  return done ? checkTask(campaignId, task.id, true) : task;
}

export function useCampaignTasks(campaignId: string) {
  const client = useQueryClient();
  const queryKey = queryKeys.tasks(campaignId);
  const query = useQuery({ queryKey, queryFn: () => listTasks(campaignId) });

  const update = (change: (tasks: CampaignTask[]) => CampaignTask[]) =>
    client.setQueryData<CampaignTask[]>(queryKey, (tasks) => tasks && change(tasks));
  const append = (task: CampaignTask) => update((tasks) => [...tasks, task]);
  const recover = (error: Error) => {
    toast.error(describeError(error));
    void client.invalidateQueries({ queryKey });
  };

  const add = useMutation({
    mutationFn: (body: string) => createTask(campaignId, body),
    onSuccess: append,
  });
  const check = useMutation({
    mutationFn: ({ id, done }: CampaignTask) => checkTask(campaignId, id, done),
    onMutate: async (changed) => {
      await client.cancelQueries({ queryKey });
      update((tasks) => tasks.map((task) => (task.id === changed.id ? changed : task)));
    },
    onError: (error, changed) => {
      update((tasks) =>
        tasks.map((task) => (task.id === changed.id ? { ...task, done: !changed.done } : task)),
      );
      recover(error);
    },
  });
  const restore = useMutation({
    mutationFn: (task: CampaignTask) => recreateTask(campaignId, task),
    onSuccess: append,
    onError: recover,
  });
  const remove = useMutation({
    mutationFn: ({ id }: CampaignTask) => deleteTask(campaignId, id),
    onMutate: async (removed) => {
      await client.cancelQueries({ queryKey });
      const previous = client.getQueryData<CampaignTask[]>(queryKey);
      update((tasks) => tasks.filter(({ id }) => id !== removed.id));
      return previous;
    },
    onSuccess: (_, removed) => toastUndo("Tarefa apagada.", () => restore.mutate(removed)),
    onError: (error, _, previous) => {
      client.setQueryData(queryKey, previous);
      recover(error);
    },
  });

  return { query, add, check, remove };
}
