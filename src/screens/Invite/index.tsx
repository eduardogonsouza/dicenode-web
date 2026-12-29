import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { Button, buttonClass } from "@/components/Button";
import { signOut } from "@/api/auth";
import { FormMessage } from "@/components/FormMessage";
import { TextButton } from "@/components/TextButton";
import { AccountTerms, OAuthButtons } from "@/components/OAuthButtons";
import { forgetPendingInvite, invitePath, rememberPendingInvite } from "@/utils/auth/returnPath";
import { acceptInvite, previewInvite } from "@/api/campaigns";
import { queryKeys } from "@/hooks/campaigns/queries";
import { withCampaign } from "@/utils/campaigns/scope";
import { describeError } from "@/api/describeError";
import { useSession } from "@/utils/session/store";
import type { InvitePreview } from "@/types/campaigns";
import type { CharacterRecord } from "@/types/character";
import { AuthDivider } from "@/components/AuthParts";
import { updateCharacter } from "@/api/characters";
import { refreshCharacters, useCharacters } from "@/hooks/characters/queries";
import { AgentChoice, type InviteChoice } from "./components/AgentChoice";
import { InviteCard } from "./components/InviteCard";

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

function SignedOutActions({ token }: { token: string }) {
  const path = invitePath(token);
  return (
    <div className="grid gap-3.5">
      <Link to="/" state={{ from: path }} className={buttonClass("primary")}>
        Entrar para aceitar
      </Link>
      <Link to="/auth/cadastro" className={buttonClass("secondary")}>
        Criar conta
      </Link>
      <AuthDivider>ou entre com</AuthDivider>
      <OAuthButtons returnTo={path} />
      <AccountTerms />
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
    <div className="grid grid-cols-1 gap-3.5">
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
      <div className="flex items-center gap-2.5">
        <Link to="/campanhas" className={buttonClass("ghost")} onClick={forgetPendingInvite}>
          Recusar
        </Link>
        <Button
          tone="primary"
          className="flex-1 min-h-11 px-5 text-[length:var(--text-lg)]"
          disabled={accept.isPending}
          onClick={() => accept.mutate()}
        >
          {accept.isPending ? "Entrando…" : action}
        </Button>
      </div>
      <p className="flex flex-wrap items-center gap-x-2 m-0 [font:400_var(--text-sm)/1.35_var(--font-sans)] text-muted wrap-anywhere">
        Você está entrando como {email}.
        <TextButton onClick={() => void signOut()}>Usar outra conta</TextButton>
      </p>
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
    <InviteCard preview={preview.data} branded={!session}>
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
      {preview.data &&
        (preview.data.status === "pending" ? (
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
        ))}
    </InviteCard>
  );
}
