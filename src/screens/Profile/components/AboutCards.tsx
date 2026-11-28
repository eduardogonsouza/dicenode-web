import { IconBan, IconEyeOff, IconLock } from "@tabler/icons-react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router";
import { buttonClass } from "@/components/Button";
import { PaperCard } from "@/components/PaperCard";
import { Tags } from "@/components/Tags";
import type { UserProfile } from "@/types/profile";
import { plural } from "@/utils/format";
import { elementColor, elementLabel } from "@/utils/ordem/skills";
import { availabilityRows } from "@/utils/profile/display";
import { DAYS, EXPERIENCE, LIKES, VISIBILITY_LABELS } from "@/utils/profile/options";
import styles from "@/styles/profile.module.scss";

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
      <PaperCard label={label}>
        <div className={styles.profileInvite}>
          <p>{invite}</p>
          <Link to={`/perfil/editar#${anchor}`} className={buttonClass("secondary")}>
            Preencher
          </Link>
        </div>
      </PaperCard>
    ) : null;
  }
  const meta = own && note && (
    <span className={styles.profileNote}>
      <IconLock aria-hidden="true" />
      {note}
    </span>
  );
  return (
    <PaperCard label={label} meta={meta || undefined}>
      <div className={styles.profileSection}>{children}</div>
    </PaperCard>
  );
}

export function LimitChips({ lines = [], veils = [] }: { lines?: string[]; veils?: string[] }) {
  return (
    <ul className={styles.profileChips}>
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
  return (
    <SectionCard
      anchor="sobre"
      label="Sobre mim"
      filled={Boolean(profile.bio) || likes.length > 0}
      own={own}
      note={profile.editable && VISIBILITY_LABELS[profile.editable.visibility.about]}
      invite="Escreva uma bio e escolha do que você gosta."
    >
      {profile.bio && <p className={styles.profileBio}>{profile.bio}</p>}
      {likes.length > 0 && (
        <div>
          <span className={styles.profileLabel}>Gosto de</span>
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
      <span className={styles.profileLabel}>Tempo de jogo</span>
      <span className={styles.profileValue}>
        {years ? `${label} · ${plural(years, "ano", "anos")}` : label}
      </span>
      <div className={styles.profileRuler} aria-hidden="true">
        {EXPERIENCE.map(({ value }, index) => (
          <i key={value} data-on={index <= step || undefined} />
        ))}
      </div>
      <div className={styles.profileRulerEnds} aria-hidden="true">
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
      <span className={styles.profileLabel}>Elemento favorito</span>
      <div className={styles.profileElement}>
        <span
          className={styles.profileEmblem}
          style={{ "--element": elementColor(element) } as CSSProperties}
          aria-hidden="true"
        />
        <span className={styles.profileValue}>{elementLabel(element)}</span>
      </div>
    </div>
  );
}

function WeekBlock({ slots }: { slots: string[] }) {
  return (
    <div>
      <span className={styles.profileLabel}>Costumo jogar</span>
      <table className={styles.profileWeek}>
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
                  {days[index] && <span className="visually-hidden">Costuma jogar</span>}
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
      <div className={styles.profilePlay}>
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
      note="Só os mestres das suas campanhas veem"
      invite="Diga o que você não quer ver na mesa."
    >
      {lines.length > 0 && (
        <div className={styles.profileLimitRow}>
          <div className={styles.profileLimitKey}>
            <p>
              <IconBan aria-hidden="true" />
              Fora da mesa
            </p>
            <p>Não aparece na história.</p>
          </div>
          <LimitChips lines={lines} />
        </div>
      )}
      {veils.length > 0 && (
        <div className={styles.profileLimitRow}>
          <div className={styles.profileLimitKey}>
            <p>
              <IconEyeOff aria-hidden="true" />
              Só fora de cena
            </p>
            <p>Pode existir, mas sem descrever.</p>
          </div>
          <LimitChips veils={veils} />
        </div>
      )}
    </SectionCard>
  );
}
