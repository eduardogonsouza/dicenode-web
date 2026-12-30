import { useNavigate } from "react-router";
import { acceptSession, revokeSession } from "@/api/auth";
import { Button } from "@/components/Button";
import type { Session } from "@/types/auth";
import { returnPathAfterSignIn } from "@/utils/auth/returnPath";

interface ConfirmAccountProps {
  session: Session;
  returnTo?: string | null;
}

export function ConfirmAccount({ session, returnTo }: ConfirmAccountProps) {
  const navigate = useNavigate();

  function enter() {
    acceptSession(session);
    void navigate(returnPathAfterSignIn(returnTo), { replace: true });
  }

  function refuse() {
    void revokeSession(session);
    void navigate("/", { replace: true });
  }

  return (
    <div className="grid gap-5">
      <div
        className="grid gap-2 [font:400_var(--text-md)/1.55_var(--font-sans)] [&_p]:m-0"
        role="status"
      >
        <p>
          Você vai entrar na conta{" "}
          <strong className="[overflow-wrap:anywhere]">{session.profile.email}</strong>.
        </p>
        <p className="text-muted">Se este e-mail não é seu, não entre.</p>
      </div>
      <div className="grid gap-2">
        <Button tone="primary" className="min-h-11" onClick={enter}>
          Entrar nesta conta
        </Button>
        <Button className="min-h-11" onClick={refuse}>
          Não é a minha conta
        </Button>
      </div>
    </div>
  );
}
