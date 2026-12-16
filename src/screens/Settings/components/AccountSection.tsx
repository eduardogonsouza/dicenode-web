import { IconRefresh } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { describeError } from "@/api/describeError";
import { ApiError } from "@/api/http";
import { changePassword, completeLink, startLink, unlink } from "@/api/settings";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { TextField } from "@/components/TextField";
import { FormMessage } from "@/components/FormMessage";
import { StorageMeter } from "@/components/StorageMeter";
import { NewPasswordFields } from "@/components/NewPasswordFields";
import { useIdentities } from "@/hooks/settings/queries";
import { describeOAuthError } from "@/utils/auth/errors";
import { describePasswordProblem } from "@/utils/auth/password";
import { useSession } from "@/utils/session/store";
import type { OAuthProvider, PasswordChange } from "@/types/auth";
import { needsReauthentication, ReauthenticateButton } from "./Reauthenticate";
import { SettingRow } from "./SettingRow";
import { ProviderMark } from "./ProviderMark";
import { DIALOG_FORM } from "@/components/formClasses";
import { PANEL_MUTED, PANEL_ERROR } from "@/components/panelClasses";
import { SETTINGS_ROWS } from "@/components/accountSettingsClasses";

const SETTINGS_PROVIDER_LOGO = "w-4 h-4 object-contain";

const SETTINGS_BADGE =
  "py-0.5 px-1.5 [font:600_var(--text-xs)/1.3_var(--font-sans)] text-text border border-solid border-line-strong rounded-sm";

const SETTINGS_GROUP = "m-[8px_0_0] [font:600_var(--text-xs)/1.3_var(--font-sans)] text-muted";

const PASSWORD_MESSAGES = {
  invalid_credentials: "A senha atual não confere.",
  weak_password: "Use uma senha com pelo menos 12 caracteres, misturando letras e números.",
  same_password: "A nova senha precisa ser diferente da atual.",
  reauthentication_required: "Por segurança, entre de novo antes de mudar a senha.",
};

const PROVIDERS = [
  { provider: "google", label: "Google" },
  { provider: "discord", label: "Discord" },
] as const;

const LINK_MESSAGES: Record<string, string> = {
  identity_in_use:
    "Essa conta já está ligada a outro usuário do DiceNode. Entre com ela e desvincule lá primeiro.",
  provider_already_linked:
    "Você já tem outra conta deste provedor vinculada. Desvincule-a antes de ligar uma nova.",
  last_sign_in_method:
    "Defina uma senha antes de desvincular: este é o único jeito de entrar que sobrou.",
  not_found: "Este provedor não está disponível agora.",
  access_denied: "O vínculo foi cancelado no provedor.",
};

function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [problem, setProblem] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const save = useMutation({ mutationFn: (change: PasswordChange) => changePassword(change) });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const newPassword = String(data.get("newPassword") ?? "");
    const issue = describePasswordProblem(newPassword, String(data.get("confirmation") ?? ""));
    setProblem(issue);
    if (issue) {
      return;
    }
    save.mutate(
      { currentPassword: String(data.get("currentPassword") ?? ""), newPassword },
      { onSuccess: () => setFormKey((key) => key + 1) },
    );
  };

  return (
    <form key={formKey} className={DIALOG_FORM} onSubmit={submit}>
      {!hasPassword && (
        <p className={PANEL_MUTED}>
          Você entra com Google ou Discord. Defina uma senha para entrar também com o e-mail.
        </p>
      )}
      {hasPassword && (
        <TextField
          label="Senha atual"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
        />
      )}
      <NewPasswordFields name="newPassword" label="Senha nova" confirmLabel="Repita a senha nova" />
      {(problem || save.isError) && (
        <FormMessage tone="error">
          <p>{problem ?? describeError(save.error, PASSWORD_MESSAGES)}</p>
          {!problem && needsReauthentication(save.error) && <ReauthenticateButton />}
        </FormMessage>
      )}
      {save.isSuccess && (
        <p className={PANEL_MUTED} role="status">
          Senha salva. As outras sessões foram encerradas.
        </p>
      )}
      <Button type="submit" tone="primary" disabled={save.isPending}>
        {save.isPending ? "Salvando…" : hasPassword ? "Alterar senha" : "Definir senha"}
      </Button>
    </form>
  );
}

function useFinishLink() {
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const started = useRef(false);
  const provider = PROVIDERS.find(({ provider: key }) => key === params.get("vinculando"));
  const state = params.get("state");
  const code = params.get("code");

  useEffect(() => {
    if (!provider || !state || !code || started.current) return;
    started.current = true;
    completeLink(provider.provider, state, code).then(
      () => {
        void client.invalidateQueries({ queryKey: ["identities"] });
        setParams({ vinculo: provider.provider }, { replace: true });
      },
      (error: unknown) => {
        const failed = error instanceof ApiError ? error.code : "oauth_failed";
        setParams({ erro: failed }, { replace: true });
      },
    );
  }, [provider, state, code, client, setParams]);

  return provider !== undefined;
}

function LinkResult() {
  const finishing = useFinishLink();
  const [params] = useSearchParams();
  const linked = PROVIDERS.find(({ provider }) => provider === params.get("vinculo"));
  const failed = params.get("erro");
  const done = finishing ? "Concluindo o vínculo…" : linked && `${linked.label} vinculado.`;
  if (done) {
    return (
      <p className={PANEL_MUTED} role="status">
        {done}
      </p>
    );
  }
  return (
    failed && (
      <p className={PANEL_ERROR} role="alert">
        {LINK_MESSAGES[failed] ?? describeOAuthError(failed)}
      </p>
    )
  );
}

interface ProviderRowProps {
  provider: OAuthProvider;
  label: string;
  email?: string;
  unknown?: string;
}

function ProviderRow({ provider, label, email, unknown }: ProviderRowProps) {
  const client = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const link = useMutation({ mutationFn: () => startLink(provider) });
  const remove = useMutation({
    mutationFn: () => unlink(provider),
    onSuccess: () => {
      setConfirming(false);
      void client.invalidateQueries({ queryKey: ["identities"] });
    },
  });
  const toggle = (open: boolean) => {
    setConfirming(open);
    if (!open) remove.reset();
  };
  const action = unknown ? undefined : email ? (
    <Button tone="secondary" aria-label={`Desvincular ${label}`} onClick={() => toggle(true)}>
      Desvincular
    </Button>
  ) : (
    <Button
      tone="secondary"
      aria-label={`Vincular ${label}`}
      disabled={link.isPending}
      onClick={() => link.mutate()}
    >
      Vincular
    </Button>
  );
  return (
    <>
      <SettingRow
        name={label}
        icon={<ProviderMark provider={provider} className={SETTINGS_PROVIDER_LOGO} />}
        value={
          <>
            {unknown ?? (email ? `Vinculado · ${email}` : "Não vinculado")}
            {link.isError && (
              <span className={PANEL_ERROR} role="alert">
                {describeError(link.error, LINK_MESSAGES)}
              </span>
            )}
          </>
        }
        action={action}
      />
      <ConfirmDialog
        open={confirming}
        onOpenChange={toggle}
        title={`Desvincular o ${label}?`}
        description={`Você não vai mais entrar com o ${label} até vincular de novo.`}
        confirmLabel="Desvincular"
        pending={remove.isPending}
        error={remove.isError ? describeError(remove.error, LINK_MESSAGES) : null}
        onConfirm={() => remove.mutate()}
      />
    </>
  );
}

export function AccountSection() {
  const profile = useSession()?.profile;
  const hasPassword = profile?.hasPassword ?? true;
  const identities = useIdentities();
  const unknown = identities.isError
    ? "Não foi possível carregar"
    : identities.data
      ? undefined
      : "Carregando…";
  return (
    <>
      <LinkResult />
      <ul className={SETTINGS_ROWS}>
        <SettingRow
          name="E-mail"
          value={
            <>
              {profile?.email}
              <span className={SETTINGS_BADGE}>Confirmado</span>
            </>
          }
        />
        <SettingRow
          name="Senha"
          value={hasPassword ? "Definida" : "Não definida"}
          action={hasPassword ? "Alterar senha" : "Definir senha"}
        >
          <PasswordForm hasPassword={hasPassword} />
        </SettingRow>
      </ul>
      <StorageMeter variant="panel" />
      <h3 className={SETTINGS_GROUP}>Entrar com</h3>
      <ul className={SETTINGS_ROWS}>
        {PROVIDERS.map(({ provider, label }) => (
          <ProviderRow
            key={provider}
            provider={provider}
            label={label}
            unknown={unknown}
            email={identities.data?.find((identity) => identity.provider === provider)?.email}
          />
        ))}
      </ul>
      {identities.isError && (
        <Button
          tone="secondary"
          disabled={identities.isFetching}
          onClick={() => void identities.refetch()}
        >
          <IconRefresh aria-hidden="true" />
          Tentar de novo
        </Button>
      )}
    </>
  );
}
