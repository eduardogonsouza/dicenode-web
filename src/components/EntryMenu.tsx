import { OptionsMenu, type MenuOption } from "@/components/OptionsMenu";

export function EntryMenu({ name, options }: { name: string; options: readonly MenuOption[] }) {
  return (
    <OptionsMenu
      label={`Mais ações de ${name}`}
      options={options}
      triggerClassName="grid flex-none place-items-center size-[var(--control-height,32px)] p-0 text-text bg-raised border border-line-strong rounded-sm cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] hover:bg-hover-raised hover:border-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2 [&_svg]:size-4"
    />
  );
}
