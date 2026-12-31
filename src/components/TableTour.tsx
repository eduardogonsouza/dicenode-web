import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { TOUR_PARTS, type TourPart, type TourStep } from "@/utils/tabletop/editor/tour";
import { placeTour, spotlights, veilPath, type TourPlace } from "@/utils/tabletop/editor/tourPlace";

interface TableTourProps {
  steps: readonly TourStep[];
  index: number;
  onGo: (index: number) => void;
  onFinish: () => void;
}

function useTourPlace(step: TourStep) {
  const balloonRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<{ place: TourPlace; still: boolean } | null>(null);

  useEffect(() => {
    let frame = 0;
    let measured = "";
    let applied = "";
    const follow = () => {
      frame = requestAnimationFrame(follow);
      const balloon = balloonRef.current;
      const place =
        balloon && placeTour(step, { width: balloon.offsetWidth, height: balloon.offsetHeight });
      if (!place) return;
      const key = JSON.stringify(place);
      if (key === measured && key !== applied) {
        applied = key;
        setShown((before) => ({
          place,
          still:
            before?.place.screen.width !== place.screen.width ||
            before.place.screen.height !== place.screen.height,
        }));
      }
      measured = key;
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [step]);

  return { balloonRef, shown };
}

function Spotlight({ area, still }: { area: DOMRect; still: boolean }) {
  return (
    <div
      className="absolute rounded-[18px] [outline:2px_solid_var(--brand)] outline-offset-[-1px] data-off:outline-transparent pointer-events-none not-data-still:[transition:left_var(--duration-moment)_var(--ease-out),top_var(--duration-moment)_var(--ease-out),width_var(--duration-moment)_var(--ease-out),height_var(--duration-moment)_var(--ease-out)] motion-reduce:transition-none"
      style={{ left: area.x, top: area.y, width: area.width, height: area.height }}
      data-off={area.width === 0 || undefined}
      data-still={still || undefined}
      data-tour-light={area.width > 0 || undefined}
    />
  );
}

function TourParts({ current, onPick }: { current: TourPart; onPick: (part: TourPart) => void }) {
  return (
    <nav
      className="flex gap-0.5 -mt-2 -mx-2 mb-3 [@media(max-height:600px)]:hidden"
      aria-label="Partes do tutorial"
    >
      {TOUR_PARTS.map((part) => (
        <button
          key={part}
          type="button"
          className="flex-auto min-h-11 px-2 [font:600_var(--text-sm)/1_var(--font-sans)] text-muted bg-transparent border border-solid border-transparent rounded-md cursor-pointer not-aria-[current=step]:hover:bg-hover aria-[current=step]:text-text aria-[current=step]:bg-brand-soft aria-[current=step]:border-brand focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
          aria-current={part === current ? "step" : undefined}
          onClick={() => onPick(part)}
        >
          {part}
        </button>
      ))}
    </nav>
  );
}

export function TableTour({ steps, index, onGo, onFinish }: TableTourProps) {
  const step = steps[index] ?? steps[0]!;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { balloonRef, shown } = useTourPlace(step);
  const last = index === steps.length - 1;
  const siblings = steps.filter(({ part }) => part === step.part);
  const advance = () => (last ? onFinish() : onGo(index + 1));

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    event.stopImmediatePropagation();
    const onButton = event.target instanceof HTMLButtonElement;
    if (event.key === "Enter" && !onButton) advance();
    if (event.key === "ArrowRight" && !last) onGo(index + 1);
    if (event.key === "ArrowLeft" && index > 0) onGo(index - 1);
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => handleKey(event);
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  useEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
    return () =>
      document.querySelector<HTMLElement>('[data-tour="menu"]')?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    balloonRef.current?.focus({ preventScroll: true });
  }, [balloonRef, index]);

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-0 m-0 p-0 w-full h-full max-w-none max-h-none overflow-hidden text-text bg-transparent border-0 [outline:none] backdrop:bg-transparent"
      aria-labelledby="tour-title"
      aria-describedby="tour-text"
      onClose={onFinish}
    >
      {shown && (
        <>
          <div
            className="absolute inset-0 bg-[#000000a3] not-data-still:[transition:clip-path_var(--duration-moment)_var(--ease-out)] motion-reduce:transition-none"
            style={{ clipPath: veilPath(shown.place) }}
            data-still={shown.still || undefined}
          />
          {spotlights(shown.place).map((area, order) => (
            <Spotlight key={order} area={area} still={shown.still} />
          ))}
        </>
      )}
      <div
        ref={balloonRef}
        className="absolute top-0 left-0 [@media(min-height:601px)]:w-[min(372px,calc(100vw-24px))] p-5 bg-raised border border-solid border-line-strong rounded-lg shadow-lg [outline:none] not-data-placed:opacity-0 not-data-still:[transition:transform_var(--duration-moment)_var(--ease-out)] motion-reduce:transition-none [@media(min-height:361px)_and_(max-height:600px)]:w-[min(480px,calc(100vw-24px))] [@media(max-height:360px)]:not-data-wide:w-[340px] [@media(max-height:360px)]:data-wide:w-[480px] [@media(max-height:600px)]:py-3 [@media(max-height:600px)]:px-4"
        style={shown ? { transform: `translate(${shown.place.x}px, ${shown.place.y}px)` } : {}}
        data-placed={shown ? "" : undefined}
        data-still={!shown || shown.still || undefined}
        data-wide={step.joined || undefined}
        data-tour-balloon
        tabIndex={-1}
      >
        {shown?.place.fits && (
          <span
            className="absolute size-3.5 bg-raised border-solid border-line-strong border-t border-l data-[side=bottom]:-top-2 data-[side=bottom]:rotate-45 data-[side=right]:-left-2 data-[side=right]:-rotate-45 data-[side=top]:-bottom-2 data-[side=top]:rotate-[225deg] data-[side=left]:-right-2 data-[side=left]:rotate-[135deg]"
            style={
              shown.place.side === "top" || shown.place.side === "bottom"
                ? { left: shown.place.arrow }
                : { top: shown.place.arrow }
            }
            data-side={shown.place.side}
            aria-hidden="true"
          />
        )}
        <TourParts
          current={step.part}
          onPick={(part) => onGo(steps.findIndex((entry) => entry.part === part))}
        />
        <div aria-live="polite">
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="tour-title"
              className="[font:700_var(--text-xl)/1.25_var(--font-sans)] text-balance"
            >
              {step.title}
            </h2>
            {siblings.length > 1 && (
              <span className="flex-none text-[length:var(--text-sm)] font-semibold leading-none tabular-nums text-muted">
                {siblings.indexOf(step) + 1} de {siblings.length}
              </span>
            )}
          </div>
          <p
            id="tour-text"
            className="mt-2 text-[length:var(--text-lg)] font-normal leading-normal text-pretty [@media(max-height:600px)]:mt-1 [@media(max-height:600px)]:text-[length:var(--text-md)] [@media(max-height:600px)]:leading-[1.4]"
          >
            {step.text}
          </p>
        </div>
        <div className="flex items-center justify-end gap-2 mt-5 [@media(max-height:600px)]:mt-2">
          {index > 0 && (
            <Button
              tone="ghost"
              className="min-h-11 -ml-3 mr-auto px-3 no-underline"
              onClick={() => onGo(index - 1)}
            >
              Voltar
            </Button>
          )}
          {!last && (
            <Button className="min-h-11 bg-surface" onClick={onFinish}>
              Pular
            </Button>
          )}
          <Button tone="primary" className="min-h-11" onClick={advance}>
            {last ? "Começar" : "Avançar"}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
