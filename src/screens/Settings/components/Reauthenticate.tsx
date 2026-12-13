import { IconLogin } from "@tabler/icons-react";
import { useNavigate } from "react-router";
import { signOut } from "@/api/auth";
import { ApiError } from "@/api/http";
import { Button } from "@/components/Button";

export const needsReauthentication = (error: unknown) =>
  error instanceof ApiError && error.code === "reauthentication_required";

export function ReauthenticateButton() {
  const navigate = useNavigate();
  const reauthenticate = async () => {
    await signOut();
    void navigate("/", { state: { from: "/configuracoes" } });
  };
  return (
    <Button tone="secondary" onClick={() => void reauthenticate()}>
      <IconLogin aria-hidden="true" />
      Entrar de novo
    </Button>
  );
}
