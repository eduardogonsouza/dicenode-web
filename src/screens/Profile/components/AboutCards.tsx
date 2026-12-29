import { IconBan, IconCalendar, IconEyeOff, IconLock } from "@tabler/icons-react";
import type { CSSProperties, ReactNode } from "react";
import { Card } from "@/components/Card";
import { Tag, Tags } from "@/components/Tags";
import type { UserProfile } from "@/types/profile";
import { plural } from "@/utils/format";
import { elementColor, elementLabel } from "@/utils/ordem/skills";
import { availabilityLines, availabilityRows } from "@/utils/profile/display";
import { DAYS, EXPERIENCE, LIKES, VISIBILITY_LABELS } from "@/utils/profile/options";
import { ProfileLabel } from "@/components/ProfileParts";
import { EditLink } from "./EditLink";

interface AboutCardProps {
  profile: UserProfile;
  own?: boolean;
}

interface SectionCardProps {
  anchor: "sobre" | "jogo" | "limites";
  label: string;
  filled: boolean;
  own?: boolean;
  note?: string;
  invite: string;
  children: ReactNode;
}

const RULER_ENDS = EXPERIENCE.filter((_, index, all) => index === 0 || index === all.length - 1);

function SectionCard({ anchor, label, filled, own, note, invite, children }: SectionCardProps) {
  if (!filled) {
    return own ? (
      <Card label={label} title={label}>
        <div className="flex flex-wrap gap-3 items-center justify-between [&_p]:[font:400_var(--text-lg)/1.4_var(--font-sans)] [&_p]:text-muted">
          <p>{invite}</p>
          <EditLink section={anchor} label="Preencher" />
        </div>
      </Card>
    ) : null;
  }
  const meta = own && (
    <span className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
      {note && (
        <span className="inline-flex gap-1 items-center [font:400_var(--text-xs)/1.3_var(--font-sans)] [&_svg]:w-3.5 [&_svg]:h-3.5 [&_svg]:flex-none">
          <IconLock aria-hidden="true" />
          {note}
        </span>
      )}
      <EditLink section={anchor} iconOnly />
    </span>
  );
  return (
    <Card label={label} title={label} meta={meta || undefined}>
      <div className="grid gap-3.5">{children}</div>
    </Card>
  );
}

export function LimitChips({ lines = [], veils = [] }: { lines?: string[]; veils?: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1 items-start content-start [&_li]:py-[5px] [&_li]:px-2.5 [&_li]:[font:600_var(--text-md)/1.2_var(--font-sans)] [&_li]:[border-radius:var(--radius-pill)] [&_li[data-kind=line]]:text-text [&_li[data-kind=line]]:bg-raised [&_li[data-kind=line]]:border [&_li[data-kind=line]]:border-solid [&_li[data-kind=line]]:border-line-strong [&_li[data-kind=veil]]:bg-surface [&_li[data-kind=veil]]:[border:1.5px_dashed_var(--line-strong)]">
      {lines.map((item) => (
        <li key={`line-${item}`} data-kind="line">
          {item}
        </li>
      ))}
      {veils.map((item) => (
        <li key={`veil-${item}`} data-kind="veil">
          {item}
        </li>
      ))}
    </ul>
  );
}

export function AboutMeCard({ profile, own }: AboutCardProps) {
  const likes = (profile.likes ?? []).map((value) => ({
    label: LIKES.find((like) => like.value === value)?.label ?? value,
  }));
  const times = availabilityLines(profile.availability ?? []);
  return (
    <SectionCard
      anchor="sobre"
      label="Sobre mim"
      filled={Boolean(profile.bio) || likes.length > 0}
      own={own}
      note={profile.editable && VISIBILITY_LABELS[profile.editable.visibility.about]}
      invite="Escreva uma bio e escolha do que você gosta."
    >
      {profile.bio && (
        <p className="max-w-[62ch] m-0 [font:400_var(--text-lg)/1.55_var(--font-sans)] whitespace-pre-line wrap-anywhere">
          {profile.bio}
        </p>
      )}
      {times.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {times.map((time) => (
            <Tag key={time} tone="neutral">
              <IconCalendar className="size-4" aria-hidden="true" />
              {time}
            </Tag>
          ))}
        </div>
      )}
      {likes.length > 0 && (
        <div>
          <ProfileLabel>Gosto de</ProfileLabel>
          <Tags items={likes} label="Gosto de" />
        </div>
      )}
    </SectionCard>
  );
}

function ExperienceBlock({ experience, years }: { experience: string; years?: number }) {
  const step = EXPERIENCE.findIndex(({ value }) => value === experience);
  const label = EXPERIENCE[step]?.label;
  return (
    <div>
      <ProfileLabel>Tempo de jogo</ProfileLabel>
      <span className="block [font:600_var(--text-control)/1.3_var(--font-sans)]">
        {years ? `${label} · ${plural(years, "ano", "anos")}` : label}
      </span>
      <div
        className="flex gap-[3px] mt-1.5 [&_i]:flex-1 [&_i]:h-2.5 [&_i]:bg-raised [&_i]:border [&_i]:border-solid [&_i]:border-line [&_i[data-on]]:bg-text [&_i[data-on]]:border-line-strong"
        aria-hidden="true"
      >
        {EXPERIENCE.map(({ value }, index) => (
          <i key={value} data-on={index <= step || undefined} />
        ))}
      </div>
      <div
        className="flex justify-between mt-[3px] [font:400_var(--text-xs)/1.3_var(--font-sans)] text-muted"
        aria-hidden="true"
      >
        {RULER_ENDS.map(({ value, label: end }) => (
          <span key={value}>{end}</span>
        ))}
      </div>
    </div>
  );
}

function ElementBlock({ element }: { element: string }) {
  return (
    <div>
      <ProfileLabel>Elemento favorito</ProfileLabel>
      <div className="flex gap-3 items-center">
        <span
          className="w-8 h-8 flex-none [background:var(--element)] [border:3px_solid_var(--line-strong)] rounded-full"
          style={{ "--element": elementColor(element) } as CSSProperties}
          aria-hidden="true"
        />
        <span className="block [font:600_var(--text-control)/1.3_var(--font-sans)]">
          {elementLabel(element)}
        </span>
      </div>
    </div>
  );
}

function WeekBlock({ slots }: { slots: string[] }) {
  return (
    <div>
      <ProfileLabel>Costumo jogar</ProfileLabel>
      <table className="w-full [border-collapse:separate] [border-spacing:3px] [font:400_var(--text-xs)/1.3_var(--font-sans)] text-muted [&_th]:font-semibold [&_th[scope=row]]:text-left [&_td]:h-5.5 [&_td]:bg-surface [&_td]:border [&_td]:border-solid [&_td]:border-line [&_td[data-on]]:bg-muted [&_td[data-on]]:border-muted">
        <thead>
          <tr>
            <td />
            {DAYS.map(({ value, label }) => (
              <th key={value} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {availabilityRows(slots).map(({ turn, label, days }) => (
            <tr key={turn}>
              <th scope="row">{label}</th>
              {DAYS.map(({ value }, index) => (
                <td key={value} data-on={days[index] || undefined}>
                  {days[index] && <span className="sr-only">Costuma jogar</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function HowIPlayCard({ profile, own }: AboutCardProps) {
  const { experience, favoriteElement } = profile;
  const slots = profile.availability ?? [];
  return (
    <SectionCard
      anchor="jogo"
      label="Como eu jogo"
      filled={Boolean(experience || favoriteElement) || slots.length > 0}
      own={own}
      note={profile.editable && VISIBILITY_LABELS[profile.editable.visibility.play]}
      invite="Conte seu tempo de jogo, seu elemento e quando costuma jogar."
    >
      <div className="grid [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
        {experience && <ExperienceBlock experience={experience} years={profile.experienceYears} />}
        {favoriteElement && <ElementBlock element={favoriteElement} />}
        {slots.length > 0 && <WeekBlock slots={slots} />}
      </div>
    </SectionCard>
  );
}

export function LimitsCard({ profile, own }: AboutCardProps) {
  const { lines = [], veils = [] } = profile.limits ?? {};
  return (
    <SectionCard
      anchor="limites"
      label="Antes de jogar comigo"
      filled={lines.length + veils.length > 0}
      own={own}
      note="Só mestres"
      invite="Diga o que você não quer ver na mesa."
    >
      {lines.length > 0 && (
        <div className="flex flex-wrap gap-[6px_12px] items-start">
          <ProfileLimitKey>
            <p>
              <IconBan aria-hidden="true" />
              Fora da mesa
            </p>
            <p>Não aparece na história.</p>
          </ProfileLimitKey>
          <LimitChips lines={lines} />
        </div>
      )}
      {veils.length > 0 && (
        <div className="flex flex-wrap gap-[6px_12px] items-start">
          <ProfileLimitKey>
            <p>
              <IconEyeOff aria-hidden="true" />
              Só fora de cena
            </p>
            <p>Pode existir, mas sem descrever.</p>
          </ProfileLimitKey>
          <LimitChips veils={veils} />
        </div>
      )}
    </SectionCard>
  );
}

function ProfileLimitKey({ children }: { children: ReactNode }) {
  return (
    <div className="[flex:0_0_160px] [&_p:first-child:not(:last-child)]:flex [&_p:first-child:not(:last-child)]:gap-1.5 [&_p:first-child:not(:last-child)]:items-center [&_p:first-child:not(:last-child)]:[font:700_var(--text-md)/1.3_var(--font-sans)] [&_p:last-child]:[font:400_var(--text-sm)/1.4_var(--font-sans)] [&_p:last-child]:text-muted [&_svg]:w-4 [&_svg]:h-4 [&_svg]:flex-none">
      {children}
    </div>
  );
}
