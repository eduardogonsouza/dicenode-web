import { IconBell, IconCalendarPlus } from "@tabler/icons-react";
import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { describeError } from "@/api/describeError";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { CampaignPanel } from "@/components/CampaignPanel";
import { FieldInput } from "@/components/FieldInput";
import { Notice } from "@/components/Notice";
import { OptionsMenu } from "@/components/OptionsMenu";
import { PanelError, PanelNote } from "@/components/PanelText";
import { Choice } from "@/components/PaperControls";
import { SmallButton } from "@/components/SmallButton";
import { useMembers } from "@/hooks/campaigns/queries";
import { useCampaignSession } from "@/hooks/campaigns/useCampaignSession";
import {
  answersLine,
  sessionLabel,
  sessionReminder,
  toLocalInput,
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
    const typed = new Date(String(new FormData(event.currentTarget).get("at")));
    const valid = typed > new Date();
    setPast(!valid);
    if (valid) save(typed.toISOString());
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
    <CampaignPanel
      title="Próxima sessão"
      action={
        isMaster &&
        at &&
        !editing && (
          <OptionsMenu
            label="Opções da sessão"
            triggerClassName="grid place-items-center size-8 pointer-coarse:size-11 pointer-coarse:-my-1.5 -mr-2 p-0 text-muted bg-transparent border-0 rounded-sm cursor-pointer hover:text-text hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] [&_svg]:size-4.5"
            options={[{ label: "Mudar o dia", onSelect: () => setEditing(true) }]}
          />
        )
      }
    >
      {editing ? (
        <ScheduleForm
          at={at}
          answered={goingOf.size > 0}
          schedule={schedule}
          onClose={() => {
            schedule.reset();
            setEditing(false);
          }}
        />
      ) : (
        <div className="grid gap-1">
          {at ? (
            <p className="m-0 [font:700_var(--text-vital)/1.1_var(--font-sans)]">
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
          {at && (confirmed.length > 0 || isMaster) && (
            <div className="flex items-center gap-2 mt-2.5">
              <span
                className="flex flex-1 [&_[data-profile-avatar]]:[--size:34px] [&_[data-profile-avatar]:not(:first-child)]:-ml-2"
                aria-hidden="true"
              >
                {confirmed.slice(0, FACES).map(({ userId, displayName, avatarUrl }) => (
                  <Avatar key={userId} name={displayName ?? "Sem nome"} url={avatarUrl} size="md" />
                ))}
              </span>
              {isMaster && (
                <SmallButton onClick={() => copyReminder(campaign, at)}>
                  <IconBell aria-hidden="true" />
                  Lembrar
                </SmallButton>
              )}
            </div>
          )}
          {at && answers && !isMaster && (
            <div className="mt-2">
              <Choice
                wide
                label="Você vai?"
                value={answerValue(mine)}
                options={ANSWERS}
                onChange={(value) => answer.mutate(value === "going")}
              />
            </div>
          )}
          {isMaster && !at && (
            <Button className="justify-self-start mt-2" onClick={() => setEditing(true)}>
              <IconCalendarPlus aria-hidden="true" />
              Marcar o dia
            </Button>
          )}
        </div>
      )}
    </CampaignPanel>
  );
}
