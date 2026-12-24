import { IconCopy, IconLink, IconPlus, IconShare } from "@tabler/icons-react";
import { QRCodeSVG } from "qrcode.react";
import { useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { INVITE_PARAM } from "@/utils/campaigns/scope";
import { Button, buttonClass } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { TextField } from "@/components/TextField";
import { invitePath } from "@/utils/auth/returnPath";
import { describeError } from "@/api/describeError";
import { formatDate } from "@/utils/format";
import type { CreatedInvite } from "@/types/campaigns";
import { createInvite, revokeInvite } from "@/api/campaigns";
import { queryKeys, useAction } from "@/hooks/campaigns/queries";
import { PANEL_ERROR, PANEL_MUTED } from "@/components/panelClasses";
import {
  MEMBER_FIELD,
  MEMBER_HEAD,
  MEMBER_HINT,
  MEMBER_LABEL,
  MEMBER_LIST,
  MEMBER_NAME,
  MEMBER_WAITING,
  MEMBER_WHO,
} from "@/components/memberClasses";

const INVITE = "p-3.5 border border-dashed border-line rounded-lg";

const INVITE_TOGGLE = "w-fit list-none [&::-webkit-details-marker]:hidden";

const INVITE_STEP = "grid gap-3 mt-3.5";

const START = "justify-self-start";

const LINK_ACTIONS = "flex flex-wrap gap-2";

const LINK_INPUT = [
  "min-h-10 px-2.5 [font:400_var(--text-sm)/1_var(--font-sans)] pointer-coarse:text-[length:var(--text-control)]",
  "tracking-normal normal-case text-text bg-bg border border-solid border-line rounded-md focus-visible:outline-brand",
].join(" ");

const LIVE = "min-h-[1.2em] m-0 [font:600_var(--text-md)/1.3_var(--font-sans)]";

const QR =
  "grid justify-items-start gap-1.5 m-0 [&_svg]:border [&_svg]:border-solid [&_svg]:border-line";

const WAY_LIST =
  "grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-2 min-w-0 m-0 p-0 border-0 [&_legend]:mb-2";

const WAY = [
  "relative grid gap-1 py-3 pr-3 pl-10 bg-surface border border-solid border-line-strong rounded-md cursor-pointer",
  "hover:not-has-checked:bg-hover has-checked:border-brand",
  "has-checked:[background:linear-gradient(var(--brand-soft),var(--brand-soft)),var(--surface)]",
  "has-focus-visible:[outline:2px_solid_var(--brand)] has-focus-visible:outline-offset-2",
].join(" ");

const WAY_RADIO = [
  "absolute top-[13px] left-3 size-[18px] m-0 appearance-none bg-surface border-2 border-solid border-line-strong rounded-full cursor-pointer",
  "checked:bg-brand checked:shadow-[inset_0_0_0_3px_var(--line)]",
].join(" ");

const WAY_TITLE = "[font:800_var(--text-lg)/1.25_var(--font-sans)]";

const WAY_DETAIL = "[font:400_var(--text-md)/1.4_var(--font-sans)] text-muted";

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
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");
  const field = useRef<HTMLInputElement>(null);
  const link = inviteLink(invite.token);
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopy("done");
    } catch {
      setCopy("failed");
      field.current?.focus();
      field.current?.select();
    }
  };
  const shareLink = async () => {
    try {
      await navigator.share({ title: "Convite para a campanha", url: link });
    } catch (failure) {
      if (!(failure instanceof DOMException && failure.name === "AbortError")) {
        await copyLink();
      }
    }
  };

  return (
    <div className={INVITE_STEP}>
      <label className={MEMBER_FIELD}>
        <span className={MEMBER_LABEL}>Link do convite</span>
        <input
          ref={field}
          className={LINK_INPUT}
          readOnly
          value={link}
          onFocus={(event) => event.target.select()}
        />
      </label>
      <div className={LINK_ACTIONS}>
        <Button tone="primary" onClick={() => void copyLink()}>
          <IconCopy aria-hidden="true" />
          {copy === "done" ? "Copiado" : "Copiar link"}
        </Button>
        {"share" in navigator && (
          <Button onClick={() => void shareLink()}>
            <IconShare aria-hidden="true" />
            Compartilhar
          </Button>
        )}
      </div>
      <p className={LIVE} aria-live="polite">
        {copy === "done" && "Link copiado."}
        {copy === "failed" && "Não deu para copiar. Segure o link para copiar."}
      </p>
      <figure className={QR}>
        <QRCodeSVG value={link} size={168} marginSize={2} title="QR code do link do convite" />
        <figcaption className={PANEL_MUTED}>
          Quem estiver do seu lado pode apontar a câmera do celular aqui.
        </figcaption>
      </figure>
      {invite.emailed && invite.email && (
        <p className={PANEL_MUTED}>
          Mandamos o convite para <b>{invite.email}</b>. Se não chegar, confira a caixa de spam ou
          mande este link por outro caminho.
        </p>
      )}
      <p className={PANEL_MUTED}>
        O link só aparece agora. Ele vale até {formatDate(invite.expiresAt)}{" "}
        {invite.email ? "e serve para uma pessoa." : "e pode ser usado por várias pessoas."} Se você
        cancelar o convite, ele para de funcionar e some daqui.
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
    <details className={INVITE} open={inviting || undefined}>
      <summary className={buttonClass("primary", INVITE_TOGGLE)}>
        <IconPlus aria-hidden="true" />
        Convidar jogador
      </summary>
      <form className={INVITE_STEP} onSubmit={submit}>
        <fieldset className={WAY_LIST}>
          <legend className={MEMBER_LABEL}>Como o link vai funcionar</legend>
          {WAYS.map((option) => (
            <label key={option.value} className={WAY}>
              <input
                className={WAY_RADIO}
                type="radio"
                name="way"
                value={option.value}
                checked={way === option.value}
                onChange={() => setWay(option.value)}
              />
              <span className={WAY_TITLE}>{option.title}</span>
              <span className={WAY_DETAIL}>{option.detail}</span>
            </label>
          ))}
        </fieldset>
        {way === "email" && (
          <TextField label="E-mail do jogador" name="email" type="email" required />
        )}
        <Button type="submit" tone="primary" className={START} disabled={create.isPending}>
          <IconLink aria-hidden="true" />
          {create.isPending ? "Gerando…" : "Gerar link de convite"}
        </Button>
        {create.isError && (
          <p className={PANEL_ERROR} role="alert">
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
  const [canceling, setCanceling] = useState<PendingInvite | null>(null);

  return (
    <>
      <ul className={MEMBER_LIST}>
        {invites.map((invite) => (
          <li key={invite.id} className={MEMBER_WAITING}>
            <div className={MEMBER_HEAD}>
              <span className={MEMBER_WHO}>
                <span className={MEMBER_NAME}>{invite.email ?? "Qualquer pessoa com o link"}</span>
                <span className={MEMBER_HINT}>
                  Convite · vale até {formatDate(invite.expiresAt)}
                </span>
              </span>
              <Button
                tone="secondary"
                disabled={revoke.isPending}
                onClick={() => {
                  revoke.reset();
                  setCanceling(invite);
                }}
              >
                Cancelar convite
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={canceling !== null}
        onOpenChange={(open) => {
          if (!open && !revoke.isPending) setCanceling(null);
        }}
        title={
          canceling?.email
            ? `Cancelar o convite de ${canceling.email}?`
            : "Cancelar o link para qualquer pessoa?"
        }
        description="O link para de funcionar na hora. Para convidar de novo, gere outro."
        confirmLabel="Cancelar convite"
        cancelLabel="Manter convite"
        tone="danger"
        pending={revoke.isPending}
        error={revoke.isError ? describeError(revoke.error) : null}
        onConfirm={() =>
          canceling && revoke.mutate(canceling.id, { onSuccess: () => setCanceling(null) })
        }
      />
    </>
  );
}
