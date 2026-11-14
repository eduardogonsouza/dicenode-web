import { IconDevices, IconLogin, IconUserX } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { textButtonClass } from "@/components/TextButton";
import { TextField } from "@/components/TextField";
import { CONTACT_EMAIL, LEGAL_LINKS } from "@/features/legal/links";
import { signOut } from "@/features/auth/api";
import { FormMessage } from "@/features/auth/components/FormMessage";
import { NewPasswordFields } from "@/features/auth/components/NewPasswordFields";
import { describePasswordProblem } from "@/features/auth/password";
import { PageHeader } from "@/components/PageHeader";
import { describeError } from "@/lib/api/describeError";
import { ApiError } from "@/lib/api/http";
import { useSession } from "@/lib/session/store";
import sheet from "@/components/components.module.scss";
import type { PasswordChange } from "@/types/auth";
import { Choice } from "@/components/PaperControls";
import { PLAY_STYLES } from "@/features/shell/playStyle";
import {
  changePassword,
  deleteAccount,
  setPlayStyle,
  signOutEverywhere,
  updateDisplayName,
} from "./api";
import styles from "../pages.module.scss";

const PASSWORD_MESSAGES = {
  invalid_credentials: "A senha atual não confere.",
  weak_password: "Use uma senha com pelo menos 12 caracteres, misturando letras e números.",
  same_password: "A nova senha precisa ser diferente da atual.",
  reauthentication_required: "Por segurança, entre de novo antes de mudar a senha.",
};

const DELETE_MESSAGES = {
  bad_request: "O e-mail digitado não confere com o da conta.",
  reauthentication_required: "Por segurança, entre de novo antes de excluir a conta.",
};

const needsReauthentication = (error: unknown) =>
  error instanceof ApiError && error.code === "reauthentication_required";

function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.settingsPageSection} aria-label={title}>
      <h2 className={sheet.sheetSectionTitle}>{title}</h2>
      {children}
    </section>
  );
}

function ReauthenticateButton() {
  const navigate = useNavigate();
  const reauthenticate = async () => {
    await signOut();
    void navigate("/", { state: { from: "/configuracoes" } });
  };
  return (
    <Button tone="outline" onClick={() => void reauthenticate()}>
      <IconLogin aria-hidden="true" />
      Entrar de novo
    </Button>
  );
}

function ProfileForm() {
  const profile = useSession()?.profile;
  const save = useMutation({ mutationFn: updateDisplayName });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("displayName") ?? "").trim();
    save.mutate(name || null);
  };

  return (
    <form className={sheet.sheetDialogForm} onSubmit={submit} onChange={() => save.reset()}>
      <p className={sheet.sheetMuted}>Conta: {profile?.email}</p>
      <TextField
        label="Como quer ser chamado"
        name="displayName"
        autoComplete="nickname"
        optional
        defaultValue={profile?.displayName ?? ""}
        hint="É o nome que os jogadores veem nas campanhas."
      />
      {save.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(save.error)}
        </p>
      )}
      {save.isSuccess && (
        <p className={sheet.sheetMuted} role="status">
          Nome salvo.
        </p>
      )}
      <Button type="submit" tone="ink" disabled={save.isPending}>
        {save.isPending ? "Salvando…" : "Salvar nome"}
      </Button>
    </form>
  );
}

function PlayStyleForm() {
  const current = useSession()?.profile.playStyle ?? "both";
  const save = useMutation({ mutationFn: setPlayStyle });
  const shown = PLAY_STYLES.find((style) => style.value === (save.variables ?? current));

  return (
    <div className={sheet.sheetDialogForm}>
      <Choice
        label="Como você usa o DiceNode"
        value={save.variables ?? current}
        options={PLAY_STYLES}
        onChange={(value) => save.mutate(value)}
      />
      <p className={sheet.sheetMuted}>{shown?.hint} O menu mostra só o que serve para isso.</p>
      {save.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(save.error)}
        </p>
      )}
    </div>
  );
}

function PasswordForm() {
  const hasPassword = useSession()?.profile.hasPassword ?? true;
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

function SessionsBlock() {
  const [confirming, setConfirming] = useState(false);
  const signOutAll = useMutation({ mutationFn: signOutEverywhere });
  return (
    <div className={sheet.sheetDialogForm}>
      <p className={sheet.sheetMuted}>
        Encerra a sessão neste aparelho e em todos os outros onde a conta estiver aberta.
      </p>
      <Button tone="outline" onClick={() => setConfirming(true)}>
        <IconDevices aria-hidden="true" />
        Sair de todos os aparelhos
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Sair de todos os aparelhos?"
        description="Você vai precisar entrar de novo em cada aparelho."
        confirmLabel="Sair de todos"
        pending={signOutAll.isPending}
        error={signOutAll.isError ? describeError(signOutAll.error) : null}
        onConfirm={() => signOutAll.mutate()}
      />
    </div>
  );
}

function DeleteAccountBlock() {
  const email = useSession()?.profile.email ?? "";
  const [typed, setTyped] = useState<string | null>(null);
  const [mismatch, setMismatch] = useState(false);
  const remove = useMutation({ mutationFn: deleteAccount });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    remove.reset();
    const value = String(new FormData(event.currentTarget).get("confirmEmail") ?? "").trim();
    const matches = value.toLowerCase() === email.toLowerCase();
    setMismatch(!matches);
    setTyped(matches ? value : null);
  };

  return (
    <form className={sheet.sheetDialogForm} onSubmit={submit}>
      <p className={sheet.sheetMuted}>
        Apaga a conta, as campanhas que você criou, as mesas e as imagens enviadas. Isso não tem
        volta.
      </p>
      <TextField
        label="Digite o e-mail da conta para confirmar"
        name="confirmEmail"
        type="email"
        autoComplete="off"
        required
        hint={`A conta é ${email}.`}
      />
      {mismatch && (
        <FormMessage tone="error">
          <p>{DELETE_MESSAGES.bad_request}</p>
        </FormMessage>
      )}
      {remove.isError && (
        <FormMessage tone="error">
          <p>{describeError(remove.error, DELETE_MESSAGES)}</p>
          {needsReauthentication(remove.error) && <ReauthenticateButton />}
        </FormMessage>
      )}
      <Button type="submit" tone="outline">
        <IconUserX aria-hidden="true" />
        Excluir minha conta
      </Button>
      <ConfirmDialog
        open={typed !== null && !remove.isError}
        onOpenChange={(open) => !open && setTyped(null)}
        title="Excluir a conta de vez?"
        description="Tudo o que é seu no DiceNode some. Quem participa das suas campanhas perde o acesso a elas."
        confirmLabel="Excluir a conta"
        pending={remove.isPending}
        onConfirm={() => typed && remove.mutate(typed)}
      />
    </form>
  );
}

export function SettingsPage() {
  return (
    <div className={styles.settingsPagePage}>
      <PageHeader title="Configurações" />
      <div className={`${sheet.sheetPaper} ${styles.settingsPageSheet}`}>
        <SettingsSection title="Perfil">
          <ProfileForm />
        </SettingsSection>
        <SettingsSection title="Jogar ou mestrar">
          <PlayStyleForm />
        </SettingsSection>
        <SettingsSection title="Senha">
          <PasswordForm />
        </SettingsSection>
        <SettingsSection title="Sessões">
          <SessionsBlock />
        </SettingsSection>
        <SettingsSection title="Excluir a conta">
          <DeleteAccountBlock />
        </SettingsSection>
        <SettingsSection title="Termos e créditos">
          <nav className={sheet.sheetInlineActions} aria-label="Termos e créditos">
            {LEGAL_LINKS.map(({ to, label }) => (
              <Link key={to} to={to} className={textButtonClass()}>
                {label}
              </Link>
            ))}
            {CONTACT_EMAIL && (
              <a href={`mailto:${CONTACT_EMAIL}`} className={textButtonClass()}>
                Entre em contato
              </a>
            )}
          </nav>
        </SettingsSection>
      </div>
    </div>
  );
}
