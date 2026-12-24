import { IconCheck } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { Button, buttonClass } from "@/components/Button";
import { signOut } from "@/api/auth";
import { Avatar } from "@/components/Avatar";
import { AuthSheet } from "@/components/AuthSheet";
import { FormMessage } from "@/components/FormMessage";
import { OAuthButtons } from "@/components/OAuthButtons";
import { forgetPendingInvite, invitePath, rememberPendingInvite } from "@/utils/auth/returnPath";
import { acceptInvite, previewInvite } from "@/api/campaigns";
import { queryKeys } from "@/hooks/campaigns/queries";
import { withCampaign } from "@/utils/campaigns/scope";
import { describeError } from "@/api/describeError";
import { sessionLabel, upcomingSession } from "@/utils/campaigns/session";
import { formatDate, plural } from "@/utils/format";
import { useSession } from "@/utils/session/store";
import type { InvitePreview } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";
import { AuthDivider } from "@/components/AuthParts";
import { updateCharacter } from "@/api/characters";
import { refreshCharacters, useCharacters } from "@/hooks/characters/queries";
import { AgentChoice, type InviteChoice } from "./components/AgentChoice";

const CLOSED_MESSAGES: Record<Exclude<InvitePreview["status"], "pending">, string> = {
  accepted: "Este convite já foi usado. Cada link serve para uma pessoa só.",
  revoked: "Este convite foi cancelado, ou a campanha não existe mais.",
  expired: "Este convite expirou. Peça um link novo para quem mestra a campanha.",
};

const ACCEPT_MESSAGES = {
  forbidden: "Este convite foi enviado para outro e-mail. Entre com essa conta para aceitar.",
  email_not_confirmed: "Confirme o seu e-mail antes de aceitar o convite.",
  conflict: "Este convite deixou de valer agora mesmo. Peça um link novo.",
  not_found: CLOSED_MESSAGES.revoked,
};

const LOOKUP_MESSAGES = {
  not_found: "Este convite não existe. Confira se o link chegou inteiro.",
  validation_error: "Este convite não existe. Confira se o link chegou inteiro.",
};

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_minmax(0,1fr)] items-baseline gap-3">
      <dt className="[font:600_var(--text-xs)/26px_var(--font-sans)] text-muted">{label}</dt>
      <dd className="flex items-center gap-2.5 m-0 [font:400_var(--text-md)/26px_var(--font-sans)] wrap-anywhere [&_strong]:[font:800_var(--text-touch)/26px_var(--font-sans)]">
        {children}
      </dd>
    </div>
  );
}

function InviteDetails({ preview }: { preview: InvitePreview }) {
  const sessionAt = upcomingSession(preview.nextSessionAt);
  return (
    <>
      {preview.coverUrl && (
        <img
          className="w-full aspect-[16/7] object-cover rounded-md"
          src={preview.coverUrl}
          alt=""
          draggable={false}
        />
      )}
      <dl className="grid gap-1.5 m-0">
        <Detail label="Campanha">
          <strong>{preview.campaignName}</strong>
        </Detail>
        {preview.invitedBy && (
          <Detail label="Quem convidou">
            <Avatar name={preview.invitedBy} url={preview.invitedByAvatarUrl} size="md" />
            {preview.invitedBy}
          </Detail>
        )}
        {preview.players ? (
          <Detail label="Grupo">{plural(preview.players, "pessoa joga", "pessoas jogam")}</Detail>
        ) : null}
        {sessionAt && <Detail label="Próxima sessão">{sessionLabel(sessionAt)}</Detail>}
        {preview.expiresAt && <Detail label="Vale até">{formatDate(preview.expiresAt)}</Detail>}
        {preview.emailHint && <Detail label="Enviado para">{preview.emailHint}</Detail>}
      </dl>
      {preview.campaignDescription && (
        <p className="m-0 max-h-[9lh] overflow-y-auto [font:400_var(--text-md)/1.55_var(--font-sans)] text-pretty whitespace-pre-line wrap-anywhere">
          {preview.campaignDescription}
        </p>
      )}
    </>
  );
}

function SignedOutActions({ token }: { token: string }) {
  const path = invitePath(token);
  return (
    <div className="grid gap-4">
      <Link to="/" state={{ from: path }} className={buttonClass("primary")}>
        Entrar para aceitar
      </Link>
      <Link to="/auth/cadastro" className={buttonClass("secondary")}>
        Criar conta
      </Link>
      <AuthDivider>ou entre com</AuthDivider>
      <OAuthButtons returnTo={path} />
    </div>
  );
}

interface SignedInActionsProps {
  token: string;
  email: string;
  emailHint: string | null;
}

function bringAgent(client: QueryClient, agent: CharacterRecord, campaignId: string) {
  void updateCharacter(agent.id, { campaignId }).then(
    () => {
      refreshCharacters(client);
      toast(`${agent.name} entrou na campanha.`);
    },
    (error: unknown) =>
      toast.error("Você entrou, mas o agente não foi junto.", {
        description: describeError(error),
        duration: Infinity,
        action: {
          label: "Tentar de novo",
          onClick: () => bringAgent(client, agent, campaignId),
        },
      }),
  );
}

function SignedInActions({ token, email, emailHint }: SignedInActionsProps) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const myId = useSession()?.profile.id;
  const loose = (useCharacters().data ?? []).filter(
    (agent) => agent.ownerId === myId && agent.campaignId === null,
  );
  const [choice, setChoice] = useState<InviteChoice>({ kind: "new" });
  const accept = useMutation({
    mutationFn: () => acceptInvite(token),
    onSuccess: ({ campaignId }) => {
      forgetPendingInvite();
      client.removeQueries({ queryKey: queryKeys.campaigns });
      const agent = choice.kind === "agent" && loose.find(({ id }) => id === choice.characterId);
      if (agent) {
        bringAgent(client, agent, campaignId);
      }
      void navigate(
        choice.kind === "new"
          ? withCampaign("/fichas/nova", campaignId)
          : `/campanhas/${campaignId}`,
      );
    },
  });
  const action = choice.kind === "new" ? "Entrar e criar agente" : "Entrar na campanha";

  return (
    <div className="grid gap-4">
      <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]">
        Você está entrando como {email}.
      </p>
      {emailHint && !matchesEmailHint(email, emailHint) && (
        <FormMessage tone="info">
          <p>
            Este convite foi enviado para {emailHint}. Se não for você, use a conta desse e-mail.
          </p>
        </FormMessage>
      )}
      <AgentChoice agents={loose} value={choice} disabled={accept.isPending} onChange={setChoice} />
      {accept.isError && (
        <FormMessage tone="error">
          <p>{describeError(accept.error, ACCEPT_MESSAGES)}</p>
        </FormMessage>
      )}
      <Button tone="primary" disabled={accept.isPending} onClick={() => accept.mutate()}>
        <IconCheck aria-hidden="true" />
        {accept.isPending ? "Entrando…" : action}
      </Button>
      <button
        type="button"
        className="justify-self-start p-0 [font:700_var(--text-sm)/1.4_var(--font-sans)] text-text [background:none] border-0 underline underline-offset-[3px] focus-visible:outline-brand"
        onClick={() => void signOut()}
      >
        Usar outra conta
      </button>
    </div>
  );
}

const MASK = "***";

function matchesEmailHint(email: string, hint: string): boolean {
  const maskAt = hint.indexOf(MASK);
  if (maskAt < 0 || !hint.includes("@")) {
    return true;
  }
  const normalized = email.trim().toLowerCase();
  const prefix = hint.slice(0, maskAt).toLowerCase();
  const domain = hint.slice(maskAt + MASK.length).toLowerCase();
  const at = normalized.lastIndexOf("@");
  return at > 0 && normalized.slice(0, at).startsWith(prefix) && normalized.slice(at) === domain;
}

export function InvitePage() {
  const { token = "" } = useParams();
  const session = useSession();
  const preview = useQuery({
    queryKey: ["invite", token],
    queryFn: () => previewInvite(token),
    retry: false,
  });
  const pending = preview.data?.status === "pending";

  useEffect(() => {
    if (pending && !session) {
      rememberPendingInvite(token);
    }
  }, [pending, session, token]);

  return (
    <AuthSheet title="Convite para campanha">
      {preview.isPending && (
        <p className="m-0 [font:400_var(--text-md)/1.55_var(--font-sans)]" role="status">
          Abrindo o convite…
        </p>
      )}
      {preview.isError && (
        <div className="grid gap-4">
          <FormMessage tone="error">
            <p>{describeError(preview.error, LOOKUP_MESSAGES)}</p>
          </FormMessage>
          <Button
            tone="primary"
            disabled={preview.isFetching}
            onClick={() => void preview.refetch()}
          >
            {preview.isFetching ? "Tentando de novo…" : "Tentar de novo"}
          </Button>
          <Link to="/" className={buttonClass("secondary")}>
            Ir para a entrada
          </Link>
        </div>
      )}
      {preview.data && (
        <div className="grid gap-4">
          <InviteDetails preview={preview.data} />
          {preview.data.status === "pending" ? (
            session ? (
              <SignedInActions
                token={token}
                email={session.profile.email}
                emailHint={preview.data.emailHint ?? null}
              />
            ) : (
              <SignedOutActions token={token} />
            )
          ) : (
            <>
              <FormMessage tone="error">
                <p>{CLOSED_MESSAGES[preview.data.status]}</p>
              </FormMessage>
              <Link to={session ? "/campanhas" : "/"} className={buttonClass("secondary")}>
                {session ? "Ir para as suas campanhas" : "Ir para a entrada"}
              </Link>
            </>
          )}
        </div>
      )}
    </AuthSheet>
  );
}
