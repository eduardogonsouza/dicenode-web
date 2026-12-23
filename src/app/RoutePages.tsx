import { IconRefresh } from "@tabler/icons-react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { PageTitle } from "@/components/PageHeader";
import { textButtonClass } from "@/components/TextButton";
import { AuthSheet } from "@/components/AuthSheet";
import { LoadingScreen } from "@/components/LoadingScreen";
import { useCrashReport } from "@/hooks/useCrashReport";
import { useSession } from "@/utils/session/store";
import { AUTH_FORM, AUTH_TEXT } from "@/components/authClasses";

function useHomeLink() {
  return useSession()
    ? { to: "/campanhas", label: "Ir para as suas campanhas" }
    : { to: "/", label: "Voltar ao início" };
}

export function NotFoundPage() {
  const home = useHomeLink();
  return (
    <AuthSheet title="Página não encontrada">
      <div className={AUTH_FORM}>
        <p className={AUTH_TEXT}>Este endereço não existe ou mudou de lugar.</p>
        <Link to={home.to} className={buttonClass("secondary")}>
          {home.label}
        </Link>
      </div>
    </AuthSheet>
  );
}

export function RouteError() {
  const home = useHomeLink();
  useCrashReport();
  return (
    <AuthSheet title="Algo deu errado">
      <div className={AUTH_FORM}>
        <p className={AUTH_TEXT}>Esta página travou. O que já estava salvo continua guardado.</p>
        <Button tone="primary" onClick={() => window.location.reload()}>
          <IconRefresh aria-hidden="true" />
          Tentar de novo
        </Button>
        <Link to={home.to} className={textButtonClass()}>
          {home.label}
        </Link>
      </div>
    </AuthSheet>
  );
}

export function RouteFallback({ label }: { label: string }) {
  return (
    <main>
      <PageTitle title={label} />
      <LoadingScreen label={label} />
    </main>
  );
}
