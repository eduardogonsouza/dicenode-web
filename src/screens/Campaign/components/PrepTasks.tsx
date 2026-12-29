import { IconPlus, IconTrash } from "@tabler/icons-react";
import type { FormEvent } from "react";
import { describeError } from "@/api/describeError";
import { CampaignPanel } from "@/components/CampaignPanel";
import { FieldInput } from "@/components/FieldInput";
import { IconButton } from "@/components/IconButton";
import { Notice } from "@/components/Notice";
import { PanelError, PanelNote } from "@/components/PanelText";
import { useCampaignTasks } from "@/hooks/campaigns/useCampaignTasks";

const MAX_TASK = 200;
const ADD_MESSAGES = {
  task_limit: "São no máximo 100 tarefas por campanha. Apague uma para acrescentar outra.",
};

export function PrepTasks({ campaignId }: { campaignId: string }) {
  const { query, add, check, remove } = useCampaignTasks(campaignId);
  const tasks = query.data ?? [];
  const done = tasks.filter((task) => task.done).length;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get("body")).trim();
    if (body && !add.isPending) {
      add.mutate(body, { onSuccess: () => form.reset() });
    }
  };

  return (
    <CampaignPanel
      title="Antes da sessão"
      action={
        tasks.length > 0 && (
          <span className="text-[length:var(--text-md)] font-semibold leading-none text-muted tabular-nums">
            {done}/{tasks.length}
            <span className="sr-only"> feitas</span>
          </span>
        )
      }
    >
      {query.isPending && <PanelNote role="status">Buscando as tarefas…</PanelNote>}
      {query.isError && (
        <Notice tone="alert" onRetry={() => void query.refetch()}>
          {describeError(query.error)}
        </Notice>
      )}
      {query.isSuccess && (
        <div className="grid gap-2.5">
          {tasks.length === 0 && (
            <PanelNote>Anote o que falta preparar. Só quem mestra vê esta lista.</PanelNote>
          )}
          {tasks.length > 0 && (
            <ul className="grid m-0 p-0 list-none">
              {tasks.map((task) => (
                <li key={task.id} className="group relative flex items-center">
                  <label className="flex flex-1 items-center gap-2.5 min-w-0 pointer-coarse:min-h-11 py-[9px] cursor-pointer">
                    <input
                      className="flex-none size-5 m-0 accent-brand cursor-pointer"
                      type="checkbox"
                      checked={task.done}
                      onChange={(event) =>
                        check.mutate({ ...task, done: event.currentTarget.checked })
                      }
                    />
                    <span
                      className="min-w-0 [font:500_var(--text-md)/1.4_var(--font-sans)] wrap-anywhere data-done:text-muted data-done:line-through"
                      data-done={task.done || undefined}
                    >
                      {task.body}
                    </span>
                  </label>
                  <IconButton
                    className="pointer-coarse:size-11 pointer-coarse:-mr-3 pointer-fine:absolute pointer-fine:top-1/2 pointer-fine:right-0 pointer-fine:size-8 pointer-fine:-translate-y-1/2 pointer-fine:bg-raised pointer-coarse:bg-transparent text-muted border-transparent pointer-fine:not-group-hover:not-focus-visible:opacity-0"
                    label={`Apagar ${task.body}`}
                    onClick={() => remove.mutate(task)}
                  >
                    <IconTrash aria-hidden="true" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
          <form className="flex gap-2" onSubmit={submit}>
            <FieldInput
              className="flex-1 min-w-0 h-[max(40px,var(--control-height,0px))] px-3"
              name="body"
              aria-label="Nova tarefa"
              placeholder="Acrescentar tarefa"
              autoComplete="off"
              maxLength={MAX_TASK}
              required
            />
            <IconButton
              type="submit"
              className="size-[max(40px,var(--control-height,0px))] rounded-md"
              label="Acrescentar"
              disabled={add.isPending}
            >
              <IconPlus aria-hidden="true" />
            </IconButton>
          </form>
          {add.isError && (
            <PanelError role="alert">{describeError(add.error, ADD_MESSAGES)}</PanelError>
          )}
        </div>
      )}
    </CampaignPanel>
  );
}
