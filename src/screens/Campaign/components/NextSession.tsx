import { IconCalendarPlus, IconCopy } from "@tabler/icons-react";
import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { describeError } from "@/api/describeError";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { CampaignPanel } from "@/components/CampaignPanel";
import { FieldInput } from "@/components/FieldInput";
import { Notice } from "@/components/Notice";
import { PanelError, PanelNote } from "@/components/PanelText";
import { Choice } from "@/components/PaperControls";
import { useMembers } from "@/hooks/campaigns/queries";
import { useCampaignSession } from "@/hooks/campaigns/useCampaignSession";
import {
  answersLine,
  sessionLabel,
  sessionReminder,
  toLocalInput,
  upcomingSession,
} from "@/utils/campaigns/session";
import { useSession } from "@/utils/session/store";
import type { Campaign } from "@/types/campaigns";

const PAST_DATE = "Escolha uma data que ainda não passou.";
const FACES = 6;
const ANSWERS = [
  { value: "going", label: "Vou" },
  { value: "staying", label: "Não vou" },
] as const;

type SessionControls = ReturnType<typeof useCampaignSession>;

function answerValue(going: boolean | undefined) {
  if (going === undefined) return "";
  return going ? "going" : "staying";
}

function copyReminder(campaign: Campaign, at: string) {
  const link = `${window.location.origin}/campanhas/${campaign.id}`;
  navigator.clipboard.writeText(sessionReminder(campaign.name, at, link)).then(
    () => toast("Lembrete copiado. Cole no grupo da mesa."),
    () => toast.error("Não deu para copiar o lembrete. Tente de novo."),
  );
}

interface ScheduleFormProps {
  at: string | null;
  answered: boolean;
  schedule: SessionControls["schedule"];
  onClose: () => void;
}

function ScheduleForm({ at, answered, schedule, onClose }: ScheduleFormProps) {
  const id = useId();
  const [past, setPast] = useState(false);
  const save = (next: string | null) => schedule.mutate(next, { onSuccess: onClose });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = new Date(String(new FormData(event.currentTarget).get("at"))).toISOString();
    const valid = upcomingSession(typed) !== null;
    setPast(!valid);
    if (valid) save(typed);
  };
  return (
    <form className="grid gap-3" onSubmit={submit}>
      <label className="grid gap-[5px]" htmlFor={id}>
        <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
          Dia e hora
        </span>
        <FieldInput
          id={id}
          className="w-full min-w-0 h-11 px-3 scheme-dark"
          type="datetime-local"
          name="at"
          max="9999-12-31T23:59"
          required
          defaultValue={at ? toLocalInput(new Date(at)) : undefined}
        />
      </label>
      {answered && <PanelNote>Mudar o dia apaga as respostas de todo mundo.</PanelNote>}
      {past && <PanelError role="alert">{PAST_DATE}</PanelError>}
      {!past && schedule.isError && (
        <PanelError role="alert">
          {describeError(schedule.error, { bad_request: PAST_DATE })}
        </PanelError>
      )}
      <div className="flex flex-wrap gap-2 [&>button]:min-h-11">
        <Button type="submit" tone="primary" disabled={schedule.isPending}>
          {schedule.isPending ? "Salvando…" : "Salvar"}
        </Button>
        <Button tone="secondary" onClick={onClose}>
          Cancelar
        </Button>
        {at && (
          <Button tone="ghost" disabled={schedule.isPending} onClick={() => save(null)}>
            Tirar a data
          </Button>
        )}
      </div>
    </form>
  );
}

export function NextSession({ campaign }: { campaign: Campaign }) {
  const isMaster = campaign.role === "master";
  const myId = useSession()?.profile.id;
  const members = useMembers(campaign.id);
  const { at, answers, failure, retry, schedule, answer } = useCampaignSession(campaign);
  const [editing, setEditing] = useState(false);
  if (!at && !isMaster) return null;

  const players = (members.data ?? []).filter(({ role }) => role === "player");
  const goingOf = new Map(answers?.map(({ userId, going }) => [userId, going]));
  const confirmed = players.filter(({ userId }) => goingOf.get(userId));
  const mine = answer.isPending ? answer.variables : goingOf.get(myId ?? "");

  return (
    <CampaignPanel title="Próxima sessão">
      {editing ? (
        <ScheduleForm
          at={at}
          answered={goingOf.size > 0}
          schedule={schedule}
          onClose={() => setEditing(false)}
        />
      ) : (
        <div className="grid gap-3">
          {at ? (
            <p className="m-0 [font:800_var(--text-2xl)/1.15_var(--font-sans)] tracking-[-0.015em]">
              <time dateTime={at}>{sessionLabel(at)}</time>
            </p>
          ) : (
            <PanelNote>Marque o dia e cada jogador responde se vai.</PanelNote>
          )}
          {at && failure && (
            <Notice tone="alert" onRetry={retry}>
              {describeError(failure)}
            </Notice>
          )}
          {at && answers && members.isSuccess && (
            <PanelNote>{answersLine(players, answers)}</PanelNote>
          )}
          {at && confirmed.length > 0 && (
            <span
              className="flex [&_[data-profile-avatar]]:[--size:34px] [&_[data-profile-avatar]:not(:first-child)]:-ml-2"
              aria-hidden="true"
            >
              {confirmed.slice(0, FACES).map(({ userId, displayName, avatarUrl }) => (
                <Avatar key={userId} name={displayName ?? "Sem nome"} url={avatarUrl} size="md" />
              ))}
            </span>
          )}
          {at && answers && !isMaster && (
            <Choice
              wide
              label="Você vai?"
              value={answerValue(mine)}
              options={ANSWERS}
              onChange={(value) => answer.mutate(value === "going")}
            />
          )}
          {isMaster && (
            <div className="flex flex-wrap gap-2 [&>button]:min-h-11">
              {at && (
                <Button tone="secondary" onClick={() => copyReminder(campaign, at)}>
                  <IconCopy aria-hidden="true" />
                  Copiar lembrete
                </Button>
              )}
              <Button tone={at ? "ghost" : "secondary"} onClick={() => setEditing(true)}>
                {!at && <IconCalendarPlus aria-hidden="true" />}
                {at ? "Mudar o dia" : "Marcar o dia"}
              </Button>
            </div>
          )}
        </div>
      )}
    </CampaignPanel>
  );
}
