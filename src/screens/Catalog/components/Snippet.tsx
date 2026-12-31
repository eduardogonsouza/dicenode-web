import type { Piece } from "@/utils/search";

export function Snippet({ pieces }: { pieces: Piece[] }) {
  return (
    <span className="[font:400_var(--text-md)/1.45_var(--font-sans)] text-text [&_mark]:py-0 [&_mark]:px-[1px] [&_mark]:text-inherit [&_mark]:[background:color-mix(in_oklab,var(--brand)_75%,transparent)] [[aria-current=page]_&]:text-text [[aria-current=page]_&_mark]:[background:color-mix(in_oklab,var(--brand)_40%,transparent)]">
      {pieces.map((piece, index) =>
        piece.hit ? <mark key={index}>{piece.text}</mark> : piece.text,
      )}
    </span>
  );
}
