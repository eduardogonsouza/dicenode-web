import type { OAuthProvider } from "@/types/auth";

// Official logos are dropped into src/assets/brands as downloaded (see the
// README there). They are found by name, so a missing file just means no logo
// and never a broken build.
const files = import.meta.glob<string>("../../../assets/brands/*.{svg,png}", {
  eager: true,
  query: "?url",
  import: "default",
});

const byName = Object.entries(files).map(([path, url]) => ({
  name: path.split("/").pop()?.toLowerCase() ?? "",
  url,
}));

/** The official logo for a provider; `onColor` asks for the variant made for a coloured fill. */
export function providerLogo(provider: OAuthProvider, onColor = false): string | null {
  const own = byName.filter(({ name }) => name.startsWith(provider));
  const preferred = onColor ? own.find(({ name }) => name.includes("white")) : undefined;
  return (preferred ?? own.find(({ name }) => !name.includes("white")) ?? own[0])?.url ?? null;
}

export function ProviderMark({
  provider,
  onColor = false,
  className,
}: {
  provider: OAuthProvider;
  onColor?: boolean;
  className?: string;
}) {
  const url = providerLogo(provider, onColor);
  return url ? <img className={className} src={url} alt="" aria-hidden="true" /> : null;
}
