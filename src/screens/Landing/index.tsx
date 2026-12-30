import "@/styles/public.css";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, type Location } from "react-router";
import { homeMarkup } from "@/publicContent/home";
import { hasPendingInvite, readFromState, returnPathAfterSignIn } from "@/utils/auth/returnPath";
import { env } from "@/utils/env";
import { startFilms } from "@/utils/landing/films";
import { startOpening } from "@/utils/landing/opening";
import { AccessPanel, type AccessForm } from "./components/AccessPanel";

const FORM_LINKS: Readonly<Record<string, AccessForm>> = {
  "/#entrar": "enter",
  "/auth/cadastro": "create",
};
const markup = { __html: homeMarkup(env.remoteEnabled) };

function formOnArrival({ hash, state }: Location): AccessForm | null {
  const sentToSignIn = hash === "#entrar" || Boolean(readFromState(state)) || hasPendingInvite();
  return env.remoteEnabled && sentToSignIn ? "enter" : null;
}

const scrollToHash = () =>
  document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });

export function LandingPage({ initialForm }: { initialForm?: AccessForm }) {
  const arrival = useLocation();
  const navigate = useNavigate();
  const returnTo = returnPathAfterSignIn(readFromState(arrival.state));
  const [form, setForm] = useState(() => initialForm ?? formOnArrival(arrival));
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (form) import("@/app/signedInScreens").catch(() => undefined);
  }, [form]);

  useEffect(() => {
    if (!page.current) return;
    const stopOpening = startOpening(page.current, scrollToHash);
    const stopFilms = startFilms(page.current);
    return () => {
      stopOpening();
      stopFilms();
    };
  }, []);

  useEffect(() => {
    const root = page.current;
    const follow = (event: MouseEvent) => {
      const isPlainClick =
        event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      const href = link?.getAttribute("href");
      if (!isPlainClick || !href) return;
      const target = FORM_LINKS[href];
      if (!target && href !== "/guest") return;
      event.preventDefault();
      if (target) setForm(target);
      else void navigate(href);
    };
    root?.addEventListener("click", follow);
    return () => root?.removeEventListener("click", follow);
  }, [navigate]);

  return (
    <>
      <div ref={page} className="publica" dangerouslySetInnerHTML={markup} />
      {form && (
        <AccessPanel
          form={form}
          returnTo={returnTo}
          onChange={setForm}
          onClose={() => setForm(null)}
        />
      )}
    </>
  );
}
