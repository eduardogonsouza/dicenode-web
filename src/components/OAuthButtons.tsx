import { Link } from "react-router";
import { oauthStartUrl } from "@/api/auth";
import type { OAuthProvider } from "@/types/auth";
import { ProviderMark } from "@/screens/Settings/components/ProviderMark";

const PROVIDERS: readonly { id: OAuthProvider; text: string; className: string }[] = [
  {
    id: "google",
    text: "Continuar com o Google",
    className:
      "[color:var(--brand-google-text)] [background:var(--brand-google-fill)] [box-shadow:inset_0_0_0_1px_var(--brand-google-stroke)] hover:[background:var(--brand-google-hover)]",
  },
  {
    id: "discord",
    text: "Continuar com o Discord",
    className:
      "[color:var(--brand-discord-text)] [background:var(--brand-discord-fill)] hover:[background:var(--brand-discord-hover)]",
  },
];

export function OAuthButtons({ returnTo }: { returnTo: string }) {
  return (
    <>
      <div className="grid gap-2.5">
        {PROVIDERS.map(({ id, text, className }) => (
          <a
            key={id}
            href={oauthStartUrl(id, returnTo)}
            className={`flex items-center justify-center gap-2.5 h-10 pointer-coarse:h-11 py-0 px-3 [font:500_var(--text-md)/20px_'Roboto',system-ui,sans-serif] [letter-spacing:0.25px] no-underline whitespace-nowrap [border-radius:var(--radius-xs)] [transition:background-color_var(--duration-state)_var(--ease-out),box-shadow_var(--duration-state)_var(--ease-out)] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px] forced-colors:[border:1px_solid_ButtonText] ${className}`}
          >
            <ProviderMark
              provider={id}
              onColor={id === "discord"}
              className="flex-none w-5 h-5 object-contain"
            />
            <span>{text}</span>
          </a>
        ))}
      </div>
      <p className="m-0 [font:400_var(--text-xs)/1.55_var(--font-sans)] text-muted [&_a]:text-inherit [&_a]:underline [&_a]:[text-underline-offset:3px]">
        Ao criar uma conta, você confirma ter pelo menos 13 anos e aceita os{" "}
        <Link to="/termos">Termos de uso</Link> e a{" "}
        <Link to="/privacidade">Política de privacidade</Link>.
      </p>
    </>
  );
}
