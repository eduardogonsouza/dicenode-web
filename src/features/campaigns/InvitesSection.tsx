import { useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { invitePath } from "@/features/auth/returnPath";
import { describeError } from "@/lib/api/describeError";
import { formatDate } from "@/lib/format";
import type { CreatedInvite } from "@/types/campaigns";
import { createInvite, revokeInvite } from "./api";
import { queryKeys, useAction, useInvites } from "./queries";
import sheet from "@/styles/sheet.module.css";
import styles from "./Campaigns.module.css";
import { textButtonClass } from "@/components/TextButton";

function inviteLink(token: string) {
  return `${window.location.origin}${invitePath(token)}`;
}

function CreatedLink({ invite }: { invite: CreatedInvite }) {
  const [copied, setCopied] = useState(false);
  const link = inviteLink(invite.token);
  const copy = () =>
    void navigator.clipboard.writeText(link).then(
      () => setCopied(true),
      () => setCopied(false),
    );

  return (
    <div className={styles.created}>
      <label className={styles.createdLabel}>
        Link do convite
        <input
          className={styles.createdLink}
          readOnly
          value={link}
          onFocus={(e) => e.target.select()}
        />
      </label>
      <div className={sheet.inlineActions}>
        <Button tone="ink" onClick={copy}>
          {copied ? "Copiado" : "Copiar link"}
        </Button>
      </div>
      <p className={sheet.muted}>
        O link só aparece agora. Ele vale até {formatDate(invite.expiresAt)} e serve para uma
        pessoa.
      </p>
    </div>
  );
}

export function InvitesSection({ campaignId }: { campaignId: string }) {
  const invites = useInvites(campaignId);
  const [created, setCreated] = useState<CreatedInvite | null>(null);
  const create = useAction(
    (email: string | null) => createInvite(campaignId, email),
    [queryKeys.invites(campaignId)],
  );
  const revoke = useAction(revokeInvite, [queryKeys.invites(campaignId)]);
  const pending = (invites.data ?? []).filter(({ status }) => status === "pending");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get("email") ?? "").trim();
    create.mutate(email || null, {
      onSuccess: (invite) => {
        setCreated(invite);
        form.reset();
      },
    });
  };

  return (
    <div className={sheet.stack}>
      <form className={styles.inviteForm} onSubmit={submit}>
        <TextField
          label="E-mail do jogador"
          name="email"
          type="email"
          hint="Opcional. Com e-mail, só essa pessoa consegue usar o link."
        />
        <Button type="submit" tone="ink" disabled={create.isPending}>
          {create.isPending ? "Gerando…" : "Gerar link de convite"}
        </Button>
      </form>
      {create.isError && (
        <p className={sheet.error} role="alert">
          {describeError(create.error)}
        </p>
      )}
      {created && <CreatedLink invite={created} />}
      {pending.length > 0 && (
        <ul className={sheet.list} aria-label="Convites esperando resposta">
          {pending.map((invite) => (
            <li key={invite.id} className={sheet.row}>
              <span className={sheet.rowStack}>
                <span>{invite.email ?? "Qualquer pessoa com o link"}</span>
                <span className={`${sheet.muted} ${sheet.nowrap}`}>
                  vale até {formatDate(invite.expiresAt)}
                </span>
              </span>
              <button
                type="button"
                className={textButtonClass()}
                disabled={revoke.isPending}
                onClick={() => revoke.mutate(invite.id)}
              >
                Cancelar convite
              </button>
            </li>
          ))}
        </ul>
      )}
      {revoke.isError && (
        <p className={sheet.error} role="alert">
          {describeError(revoke.error)}
        </p>
      )}
    </div>
  );
}
