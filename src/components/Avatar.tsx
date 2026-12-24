import { firstLetter } from "@/utils/format";

const PROFILE_AVATAR = [
  "[--size:40px] grid flex-none place-items-center w-[var(--size)] h-[var(--size)] overflow-hidden",
  "[font:400_calc(var(--size)_*_0.36)/1_var(--font-stencil)] text-text",
  "[background:linear-gradient(160deg,var(--line-strong),var(--color-carbon))] [border:2px_solid_var(--line)] rounded-full",
  "[box-shadow:0_2px_5px_rgba(0,0,0,0.4)] data-[size=sm]:[--size:28px] data-[size=lg]:[--size:64px]",
  "data-[size=lg]:[border-width:3px] data-[size=xl]:[--size:120px] data-[size=xl]:[border-width:4px] [&_img]:w-full",
  "[&_img]:h-full [&_img]:object-cover",
].join(" ");

interface AvatarProps {
  name: string;
  url?: string | null;
  size: "sm" | "md" | "lg" | "xl";
}

export function Avatar({ name, url, size }: AvatarProps) {
  return (
    <span data-profile-avatar="" className={PROFILE_AVATAR} data-size={size} aria-hidden="true">
      {url ? <img src={url} alt="" /> : firstLetter(name)}
    </span>
  );
}
