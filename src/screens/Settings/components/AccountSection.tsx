import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { describeError } from "@/api/describeError";
import { changePassword } from "@/api/settings";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { FormMessage } from "@/components/auth/components/FormMessage";
import { NewPasswordFields } from "@/components/auth/components/NewPasswordFields";
import { useIdentities } from "@/hooks/settings/queries";
import { describePasswordProblem } from "@/utils/auth/password";
import { useSession } from "@/utils/session/store";
import type { PasswordChange } from "@/types/auth";
import { needsReauthentication, ReauthenticateButton } from "./Reauthenticate";
import { SettingRow } from "./SettingRow";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/settings.module.scss";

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

function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [problem, setProblem] = useState<string | null>(null);
  const save = useMutation({ mutationFn: (change: PasswordChange) => changePassword(change) });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const newPassword = String(data.get("newPassword") ?? "");
    const issue = describePasswordProblem(newPassword, String(data.get("confirmation") ?? ""));
    setProblem(issue);
    if (issue) {
      return;
    }
    save.mutate(
      { currentPassword: String(data.get("currentPassword") ?? ""), newPassword },
      { onSuccess: () => form.reset() },
    );
  };

  return (
    <form className={sheet.sheetDialogForm} onSubmit={submit}>
      {!hasPassword && (
        <p className={sheet.sheetMuted}>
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
        <p className={sheet.sheetMuted} role="status">
          Senha salva. As outras sessões foram encerradas.
        </p>
      )}
      <Button type="submit" tone="ink" disabled={save.isPending}>
        {save.isPending ? "Salvando…" : hasPassword ? "Alterar senha" : "Definir senha"}
      </Button>
    </form>
  );
}

function useProviderStatus() {
  const identities = useIdentities();
  return (provider: string) => {
    if (identities.isError) return "Não foi possível carregar";
    if (!identities.data) return "Carregando…";
    const linked = identities.data.find((identity) => identity.provider === provider);
    return linked ? `Vinculado · ${linked.email}` : "Não vinculado";
  };
}

export function AccountSection() {
  const profile = useSession()?.profile;
  const hasPassword = profile?.hasPassword ?? true;
  const statusOf = useProviderStatus();
  return (
    <>
      <ul className={styles.settingsRows}>
        <SettingRow
          name="E-mail"
          value={
            <>
              {profile?.email}
              <span className={styles.settingsBadge}>Confirmado</span>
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
      <h3 className={styles.settingsGroup}>Entrar com</h3>
      <ul className={styles.settingsRows}>
        {PROVIDERS.map(({ provider, label }) => (
          <SettingRow key={provider} name={label} value={statusOf(provider)} />
        ))}
      </ul>
    </>
  );
}
