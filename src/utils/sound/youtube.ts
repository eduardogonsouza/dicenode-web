const VIDEO_ID = /^[\w-]{11}$/;
const HOSTS = new Set([
  "youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
]);

export function youtubeIdOf(url: string): string | null {
  if (!URL.canParse(url)) {
    return null;
  }
  const { hostname, pathname, searchParams } = new URL(url);
  const host = hostname.replace(/^www\./, "");
  const [first = "", second = ""] = pathname.split("/").filter(Boolean);
  const id =
    host === "youtu.be"
      ? first
      : HOSTS.has(host)
        ? (searchParams.get("v") ?? (["embed", "shorts", "live"].includes(first) ? second : ""))
        : "";
  return VIDEO_ID.test(id) ? id : null;
}
