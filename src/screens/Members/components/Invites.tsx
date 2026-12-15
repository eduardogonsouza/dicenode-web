import { IconCopy, IconLink, IconPlus } from "@tabler/icons-react";
import { QRCodeSVG } from "qrcode.react";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { INVITE_PARAM } from "@/utils/campaigns/scope";
import { Button, buttonClass } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { invitePath } from "@/utils/auth/returnPath";
import { describeError } from "@/api/describeError";
import { formatDate } from "@/utils/format";
import type { CreatedInvite } from "@/types/campaigns";
import { createInvite, revokeInvite } from "@/api/campaigns";
import { queryKeys, useAction } from "@/hooks/campaigns/queries";
import sheet from "@/styles/components.module.scss";
import styles from "@/styles/pages.module.scss";

interface PendingInvite {
  id: string;
  email: string | null;
  expiresAt: string;
}

const WAYS = [
  {
    value: "any",
    title: "Link para qualquer pessoa",
    detail: "Quem receber o link entra. Bom para mandar no grupo da mesa.",
  },
  {
    value: "email",
    title: "Link só para um e-mail",
    detail: "Mandamos o convite para esse e-mail, e só quem entrar com ele consegue usar o link.",
  },
] as const;

type Way = (typeof WAYS)[number]["value"];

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
    <div className={styles.membersLink}>
      <label className={styles.membersField}>
        <span className={styles.membersLabel}>Link do convite</span>
        <input
          className={styles.campaignsCreatedLink}
          readOnly
          value={link}
          onFocus={(event) => event.target.select()}
        />
      </label>
      <Button tone="primary" className={styles.membersStart} onClick={copy}>
        <IconCopy aria-hidden="true" />
        {copied ? "Copiado" : "Copiar link"}
      </Button>
      <p className={styles.membersLive} aria-live="polite">
        {copied ? "Link copiado." : ""}
      </p>
      <figure className={styles.membersQr}>
        <QRCodeSVG value={link} size={168} marginSize={2} title="QR code do link do convite" />
        <figcaption className={sheet.sheetMuted}>
          Quem estiver do seu lado pode apontar a câmera do celular aqui.
        </figcaption>
      </figure>
      {invite.emailed && invite.email && (
        <p className={sheet.sheetMuted}>
          Mandamos o convite para <b>{invite.email}</b>. Se não chegar, confira a caixa de spam ou
          mande este link por outro caminho.
        </p>
      )}
      <p className={sheet.sheetMuted}>
        O link só aparece agora. Ele vale até {formatDate(invite.expiresAt)} e serve para uma
        pessoa. Se você cancelar o convite, ele para de funcionar e some daqui.
      </p>
    </div>
  );
}

export function InviteCard({
  campaignId,
  pendingIds,
}: {
  campaignId: string;
  pendingIds: ReadonlySet<string>;
}) {
  const [way, setWay] = useState<Way>("any");
  const [created, setCreated] = useState<CreatedInvite | null>(null);
  const inviting = useSearchParams()[0].get(INVITE_PARAM) === "1";
  const create = useAction(
    (email: string | null) => createInvite(campaignId, email),
    [queryKeys.invites(campaignId)],
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get("email") ?? "").trim();
    create.mutate(way === "email" && email ? email : null, {
      onSuccess: (invite) => {
        setCreated(invite);
        form.reset();
      },
    });
  };

  return (
    <details className={styles.membersInvite} open={inviting || undefined}>
      <summary className={buttonClass("primary", styles.membersInviteToggle)}>
        <IconPlus aria-hidden="true" />
        Convidar jogador
      </summary>
      <form className={styles.membersInviteForm} onSubmit={submit}>
        <fieldset className={styles.membersWays}>
          <legend className={styles.membersLabel}>Como o link vai funcionar</legend>
          {WAYS.map((option) => (
            <label key={option.value} className={styles.membersWay}>
              <input
                type="radio"
                name="way"
                value={option.value}
                checked={way === option.value}
                onChange={() => setWay(option.value)}
              />
              <span className={styles.membersWayTitle}>{option.title}</span>
              <span className={styles.membersWayDetail}>{option.detail}</span>
            </label>
          ))}
        </fieldset>
        {way === "email" && (
          <TextField label="E-mail do jogador" name="email" type="email" required />
        )}
        <Button
          type="submit"
          tone="primary"
          className={styles.membersStart}
          disabled={create.isPending}
        >
          <IconLink aria-hidden="true" />
          {create.isPending ? "Gerando…" : "Gerar link de convite"}
        </Button>
        {create.isError && (
          <p className={sheet.sheetError} role="alert">
            {describeError(create.error)}
          </p>
        )}
      </form>
      {created && pendingIds.has(created.id) && <CreatedLink invite={created} />}
    </details>
  );
}

export function PendingInvites({
  campaignId,
  invites,
}: {
  campaignId: string;
  invites: readonly PendingInvite[];
}) {
  const revoke = useAction(revokeInvite, [queryKeys.invites(campaignId)]);

  return (
    <>
      <ul className={styles.membersList}>
        {invites.map((invite) => (
          <li key={invite.id} className={`${styles.membersCard} ${styles.membersWaiting}`}>
            <div className={styles.membersHead}>
              <span className={styles.membersWho}>
                <span className={styles.membersName}>
                  {invite.email ?? "Qualquer pessoa com o link"}
                </span>
                <span className={styles.membersHint}>
                  Convite · vale até {formatDate(invite.expiresAt)}
                </span>
              </span>
              <Button
                tone="secondary"
                disabled={revoke.isPending}
                onClick={() => revoke.mutate(invite.id)}
              >
                Cancelar convite
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {revoke.isError && (
        <p className={sheet.sheetError} role="alert">
          {describeError(revoke.error)}
        </p>
      )}
    </>
  );
}
