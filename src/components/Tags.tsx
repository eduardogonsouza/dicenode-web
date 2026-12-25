import { IconX } from "@tabler/icons-react";
import type { HTMLAttributes, ReactNode } from "react";
import { IconButton } from "./IconButton";

interface TagItem {
  label: string;
  content?: ReactNode;
  onRemove?: () => void;
}

interface TagsProps {
  items: readonly TagItem[];
  label?: string;
  removeVerb?: string;
}

interface TagProps {
  children: ReactNode;
  tone?: "brand" | "neutral";
}

function TagBox({ as: Box, ...props }: HTMLAttributes<HTMLElement> & { as: "span" | "li" }) {
  return (
    <Box
      className="inline-flex items-center gap-[var(--space-1)] min-h-6 py-0.5 px-[var(--space-2)] [font:600_var(--text-xs)/1.3_var(--font-sans)] text-text align-middle bg-brand-soft border border-solid [border-color:transparent] rounded-sm data-[tone=neutral]:text-text data-[tone=neutral]:bg-raised data-[tone=neutral]:border-line-strong data-removable:pr-0.5 [&_[data-tag-remove]]:[--control-height:22px] [&_[data-tag-remove]]:text-inherit [&_[data-tag-remove]]:bg-transparent [&_[data-tag-remove]]:[border-color:transparent] [&_[data-tag-remove]]:rounded-sm [&_[data-tag-remove]_svg]:w-3.5 [&_[data-tag-remove]_svg]:h-3.5"
      {...props}
    />
  );
}

export function Tag({ children, tone = "brand" }: TagProps) {
  return (
    <TagBox as="span" data-tone={tone === "neutral" ? tone : undefined}>
      {children}
    </TagBox>
  );
}

export function Tags({ items, label, removeVerb = "Tirar" }: TagsProps) {
  return (
    <ul className="flex flex-wrap gap-1.5 m-0 p-0 list-none" aria-label={label}>
      {items.map(({ label: text, content = text, onRemove }, index) => (
        <TagBox
          as="li"
          key={`${text}-${index}`}
          data-tone="neutral"
          data-removable={onRemove ? "" : undefined}
        >
          {content}
          {onRemove && (
            <IconButton data-tag-remove="" label={`${removeVerb} ${text}`} onClick={onRemove}>
              <IconX aria-hidden="true" />
            </IconButton>
          )}
        </TagBox>
      ))}
    </ul>
  );
}
