import { IconCopy, IconLink, IconMail, IconShare, IconX } from "@tabler/icons-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { INVITE_PARAM } from "@/utils/campaigns/scope";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { IconButton } from "@/components/IconButton";
import { TextField } from "@/components/TextField";
import { invitePath } from "@/utils/auth/returnPath";
import { describeError } from "@/api/describeError";
import { formatDate } from "@/utils/format";
import type { CreatedInvite } from "@/types/campaigns";
import { createInvite, revokeInvite } from "@/api/campaigns";
import { queryKeys, useAction } from "@/hooks/campaigns/queries";
import { PanelNote, PanelError } from "@/components/PanelText";
import { MemberRow } from "@/components/MemberParts";

interface PendingInvite {
  id: string;
  email: string | null;
  expiresAt: string;
}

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
    <div className="grid gap-3 mt-3.5">
      <label className="grid gap-1.5 min-w-0">
        <span className="p-0 [font:700_var(--text-xs)/1.2_var(--font-sans)] text-muted">
          Link do convite
        </span>
        <input
          ref={field}
          className="min-h-10 px-2.5 [font:400_var(--text-sm)/1_var(--font-sans)] pointer-coarse:text-[length:var(--text-control)] tracking-normal normal-case text-text bg-bg border border-solid border-line rounded-md focus-visible:outline-brand"
          readOnly
          value={link}
          onFocus={(event) => event.target.select()}
        />
      </label>
      <div className="flex flex-wrap gap-2">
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
      <p
        className="min-h-[1.2em] m-0 [font:600_var(--text-md)/1.3_var(--font-sans)]"
        aria-live="polite"
      >
        {copy === "done" && "Link copiado."}
        {copy === "failed" && "Não deu para copiar. Segure o link para copiar."}
      </p>
      <details>
        <summary className="w-fit cursor-pointer [font:600_var(--text-md)/1.4_var(--font-sans)] pointer-coarse:py-3">
          Mostrar QR code
        </summary>
        <figure className="grid mt-3 justify-items-start gap-1.5 m-0 [&_svg]:border [&_svg]:border-solid [&_svg]:border-line">
          <QRCodeSVG value={link} size={168} marginSize={2} title="QR code do link do convite" />
          <figcaption className="m-0 max-w-[64ch] [font:500_var(--text-lg)/1.5_var(--font-sans)] text-muted">
            Quem estiver do seu lado pode apontar a câmera do celular aqui.
          </figcaption>
        </figure>
      </details>
      {invite.emailed && invite.email && (
        <PanelNote>
          Mandamos o convite para <b>{invite.email}</b>. Se não chegar, confira a caixa de spam ou
          mande este link por outro caminho.
        </PanelNote>
      )}
      <PanelNote>
        O link só aparece agora. Ele vale até {formatDate(invite.expiresAt)}{" "}
        {invite.email ? "e serve para uma pessoa." : "e pode ser usado por várias pessoas."} Se você
        cancelar o convite, ele para de funcionar e some daqui.
      </PanelNote>
    </div>
  );
}

interface InviteCardProps {
  campaignId: string;
  pendingIds: ReadonlySet<string>;
}

export function InviteCard({ campaignId, pendingIds }: InviteCardProps) {
  const [byEmail, setByEmail] = useState(false);
  const [created, setCreated] = useState<CreatedInvite | null>(null);
  const generate = useRef<HTMLButtonElement>(null);
  const inviting = useSearchParams()[0].get(INVITE_PARAM) === "1";
  const create = useAction(
    (email: string | null) => createInvite(campaignId, email),
    [queryKeys.invites(campaignId)],
  );
  const shown = created && pendingIds.has(created.id) ? created : null;

  useEffect(() => {
    if (inviting) generate.current?.focus();
  }, [inviting]);

  const invite = (email: string | null) =>
    create.mutate(email, {
      onSuccess: (next) => {
        setCreated(next);
        setByEmail(false);
      },
    });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    invite(String(new FormData(event.currentTarget).get("email") ?? "").trim());
  };

  return (
    <section
      className="p-4 md:p-5 text-text bg-surface border border-line rounded-lg"
      aria-labelledby="convite"
    >
      <div className="flex flex-wrap lg:flex-nowrap items-center gap-4 md:gap-6">
        <div className="flex-auto">
          <h2 id="convite" className="m-0 [font:700_var(--text-xl)/1.25_var(--font-sans)]">
            Chame alguém para a mesa
          </h2>
          <p className="m-0 mt-1 [font:500_var(--text-md)/1.4_var(--font-sans)] text-muted">
            Quem receber o link entra como jogador. Ele vale 7 dias.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 max-md:w-full lg:flex-nowrap max-md:*:w-full">
          <Button
            ref={generate}
            tone={shown ? "secondary" : "primary"}
            className="min-h-11 px-5 text-[length:var(--text-lg)]"
            disabled={create.isPending}
            onClick={() => invite(null)}
          >
            <IconLink aria-hidden="true" />
            {create.isPending ? "Gerando…" : shown ? "Outro link" : "Gerar link de convite"}
          </Button>
          <Button
            tone="ghost"
            className="min-h-11 md:order-first"
            aria-expanded={byEmail}
            onClick={() => setByEmail(!byEmail)}
          >
            Convidar por e-mail
          </Button>
        </div>
      </div>
      {byEmail && (
        <form className="grid justify-items-start gap-3 mt-4" onSubmit={submit}>
          <TextField label="E-mail do jogador" name="email" type="email" required />
          <PanelNote>Mandamos o convite, e só quem entrar com esse e-mail usa o link.</PanelNote>
          <Button type="submit" className="min-h-11" disabled={create.isPending}>
            Enviar convite
          </Button>
        </form>
      )}
      {create.isError && <PanelError role="alert">{describeError(create.error)}</PanelError>}
      {shown && <CreatedLink key={shown.id} invite={shown} />}
    </section>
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
      {invites.map((invite) => (
        <MemberRow
          key={invite.id}
          waiting
          face={
            <span
              className="grid flex-none place-items-center size-[46px] text-muted bg-raised border-2 border-line rounded-full [&_svg]:size-5"
              aria-hidden="true"
            >
              {invite.email ? <IconMail /> : <IconLink />}
            </span>
          }
          name={invite.email ?? "Qualquer pessoa com o link"}
          detail={`Convite sem resposta · vale até ${formatDate(invite.expiresAt)}`}
        >
          <IconButton
            className="size-10 pointer-coarse:size-11 max-md:-mr-2.5 bg-transparent border-transparent rounded-md [&_svg]:size-4.5"
            label="Cancelar convite"
            disabled={revoke.isPending}
            onClick={() => {
              revoke.reset();
              setCanceling(invite);
            }}
          >
            <IconX aria-hidden="true" />
          </IconButton>
        </MemberRow>
      ))}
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
