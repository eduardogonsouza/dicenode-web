import { IconDice5, IconIdBadge2, IconMap2, IconSkull, type Icon } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { ElementMark } from "@/components/ElementMark";
import { useMediaQuery } from "@/hooks/browser";
import { campaignIdeas, type Idea, type IdeaSources } from "@/utils/campaigns/homebrew/ideas";
import { startingValues } from "@/utils/campaigns/homebrew/homebrewDefaults";
import { answerOf, partsOf, type PartContext } from "@/utils/campaigns/homebrew/questions";
import { homebrewSpec } from "@/utils/catalog/source";
import { BrewButton, BrewWideButton } from "./BrewButton";
import { BrewTile } from "./BrewTile";
import { BrewWindow } from "./BrewWindow";
import { KindIcon } from "./KindIcon";

const SOURCE_ICONS: Record<Idea["source"], Icon> = {
  creature: IconSkull,
  agent: IconIdBadge2,
  campaign: IconMap2,
};

function RisingItem({ children }: { children: ReactNode }) {
  return (
    <li className="motion-safe:animate-screen-in motion-safe:nth-2:[animation-delay:70ms] motion-safe:nth-3:[animation-delay:140ms]">
      {children}
    </li>
  );
}

function Reason({ idea, className }: { idea: Idea; className: string }) {
  const Glyph = SOURCE_ICONS[idea.source];
  return (
    <span
      data-idea-reason=""
      className={`
        flex items-center self-end gap-2 border-0 border-t border-solid border-line
        [font:500_var(--text-md)/1.35_var(--font-sans)] text-muted [&_svg]:flex-none [&_svg]:size-4
        ${className}
      `}
    >
      <Glyph aria-hidden="true" />
      {idea.why}
    </span>
  );
}

interface IdeaCardProps {
  idea: Idea;
  context: PartContext;
  creating: boolean;
  onUse: () => void;
}

function IdeaCard({ idea, context, creating, onUse }: IdeaCardProps) {
  const values = startingValues(idea.kind, idea.values);
  return (
    <article
      className="grid content-start gap-3 h-full p-4 border border-solid border-line-strong rounded-lg bg-raised"
      aria-label={idea.name}
    >
      <header className="flex items-center gap-2 [font:700_var(--text-sm)/1.35_var(--font-sans)] [&_svg]:size-5 [&_svg]:text-brand-ink">
        <KindIcon kind={idea.kind} />
        {homebrewSpec(idea.kind).singular}
      </header>
      <h3 className="m-0 [font:700_19px/1.3_var(--font-sans)] text-balance wrap-anywhere">
        {idea.name}
      </h3>
      <dl className="flex flex-wrap gap-y-2 gap-x-4.5 m-0 mb-4">
        {partsOf(idea.kind, context).map((part) => {
          const { label, element } = answerOf(part, values);
          return (
            <div key={part.key}>
              <dt className="[font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted">
                {part.label}
              </dt>
              <dd className="flex items-center gap-1.5 m-0 mt-0.5 [font:700_var(--text-lg)/1.35_var(--font-sans)]">
                {element && <ElementMark element={element} />}
                {label}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="m-0 [font:400_var(--text-lg)/1.5_var(--font-sans)]">{idea.text}</p>
      <Reason idea={idea} className="pt-2.5" />
      <BrewButton className="self-end mt-1" disabled={creating} onClick={onUse}>
        Usar esta
      </BrewButton>
    </article>
  );
}

interface IdeaDeckProps {
  sources: IdeaSources;
  context: PartContext;
  loading: boolean;
  creating: boolean;
  onUse: (idea: Idea) => void;
}

export function IdeaDeck({ sources, context, loading, creating, onUse }: IdeaDeckProps) {
  const phone = useMediaQuery("(max-width: 760px)");
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const deal = () =>
    setIdeas(
      campaignIdeas(
        sources,
        Math.random,
        ideas.map(({ name }) => name),
      ),
    );
  const hide = () => setIdeas([]);

  if (phone) {
    return (
      <>
        <BrewWideButton className="mt-3" disabled={loading} onClick={deal}>
          <IconDice5 aria-hidden="true" />
          Me dê três ideias
        </BrewWideButton>
        <BrewWindow
          open={ideas.length > 0}
          title="Três ideias"
          firstFocus="li button"
          onClose={hide}
        >
          <p className="m-[-6px_0_14px] [font:500_var(--text-lg)/1.45_var(--font-sans)] text-muted">
            Toque em uma para usar.
          </p>
          <ul className="grid gap-2.5 m-0 mb-3.5 p-0 list-none">
            {ideas.map((idea) => (
              <RisingItem key={idea.name}>
                <BrewTile
                  className="grid w-full pt-3.5 px-4 pb-0 rounded-lg"
                  disabled={creating}
                  onClick={() => onUse(idea)}
                >
                  <span className="flex items-center gap-[7px] [font:700_var(--text-sm)/1.35_var(--font-sans)] text-brand-ink [&_svg]:size-4.5">
                    <KindIcon kind={idea.kind} />
                    {homebrewSpec(idea.kind).singular}
                  </span>
                  <strong className="mt-1.5 [font:700_19px/1.2_var(--font-sans)]">
                    {idea.name}
                  </strong>
                  <span className="mt-1 [font:400_var(--text-control)/1.4_var(--font-sans)]">
                    {idea.text}
                  </span>
                  <Reason idea={idea} className="mt-3 py-2.5" />
                </BrewTile>
              </RisingItem>
            ))}
          </ul>
          <BrewWideButton onClick={deal}>
            <IconDice5 aria-hidden="true" />
            Rolar de novo
          </BrewWideButton>
        </BrewWindow>
      </>
    );
  }

  return (
    <section
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 pt-4"
      aria-label="Ideias"
    >
      <p className="m-0 [font:500_var(--text-lg)/1.45_var(--font-sans)] text-muted">
        {ideas.length > 0
          ? "Feitas com o que já existe na sua campanha."
          : "Sem ideia? O dado inventa com o que já existe na sua campanha."}
      </p>
      <div className="flex items-center gap-2">
        {ideas.length > 0 && (
          <BrewButton tone="ghost" onClick={hide}>
            Fechar
          </BrewButton>
        )}
        <BrewButton disabled={loading} onClick={deal}>
          <IconDice5 aria-hidden="true" />
          {ideas.length > 0 ? "Rolar de novo" : "Me dê três ideias"}
        </BrewButton>
      </div>
      {ideas.length > 0 && (
        <ul className="grid col-span-full grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5 m-0 mt-2 p-0 list-none">
          {ideas.map((idea) => (
            <RisingItem key={idea.name}>
              <IdeaCard
                idea={idea}
                context={context}
                creating={creating}
                onUse={() => onUse(idea)}
              />
            </RisingItem>
          ))}
        </ul>
      )}
    </section>
  );
}
