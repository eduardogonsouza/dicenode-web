import { useEffect, useRef } from "react";
import { useYoutubeScreens, type YoutubeScreen } from "@/utils/sound/youtubeDriver";

function Screen({ mount }: Pick<YoutubeScreen, "mount">) {
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = holder.current;
    if (!box) {
      return;
    }
    const target = document.createElement("div");
    box.append(target);
    mount(target);
    return () => box.replaceChildren();
  }, [mount]);
  return (
    <div
      ref={holder}
      className="w-[260px] h-[204px] max-sm:w-[200px] max-sm:h-[200px] overflow-hidden bg-bg border border-line rounded-md shadow-lg [&_iframe]:block [&_iframe]:size-full [&_iframe]:border-0"
    />
  );
}

export function YoutubeScreens({ className }: { className: string }) {
  const screens = useYoutubeScreens();
  return (
    screens.length > 0 && (
      <div className={className} role="group" aria-label="Vídeo do YouTube que está tocando">
        {screens.map(({ id, mount }) => (
          <Screen key={id} mount={mount} />
        ))}
      </div>
    )
  );
}
