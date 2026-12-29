import { IconPencil } from "@tabler/icons-react";
import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router";
import { buttonClass } from "@/components/Button";
import { EDIT_PARAM, type EditKey } from "@/utils/profile/sections";

export function closedSection(state: unknown): unknown {
  return typeof state === "object" && state !== null && "closed" in state ? state.closed : null;
}

interface EditLinkProps {
  section: EditKey;
  label?: string;
  iconOnly?: boolean;
}

export function EditLink({ section, label = "Editar aqui", iconOnly }: EditLinkProps) {
  const link = useRef<HTMLAnchorElement>(null);
  const justClosed = closedSection(useLocation().state) === section;

  useEffect(() => {
    if (justClosed) {
      link.current?.focus();
    }
  }, [justClosed]);

  return (
    <Link
      ref={link}
      to={`/perfil?${EDIT_PARAM}=${section}`}
      preventScrollReset
      className={
        iconOnly
          ? buttonClass(
              "ghost",
              "min-h-8 pointer-coarse:min-h-11 min-w-8 pointer-coarse:min-w-11 px-0",
            )
          : buttonClass("secondary")
      }
      title={iconOnly ? label : undefined}
    >
      <IconPencil aria-hidden="true" />
      {iconOnly ? <span className="sr-only">{label}</span> : label}
    </Link>
  );
}
