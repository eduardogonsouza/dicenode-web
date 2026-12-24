import type { ComponentProps, ElementType } from "react";
import { IconButton } from "@/components/IconButton";

export function ForgeEditorIcon({
  className,
  ...props
}: Omit<ComponentProps<typeof IconButton>, "className"> & { className?: string }) {
  return (
    <IconButton
      className={`[:where(&)]:[--control-height:34px] [:where(&)]:text-text [&_svg]:w-4.5 [&_svg]:h-4.5 [&:hover:not([aria-pressed=true]):not(:disabled)]:text-text [&:hover:not([aria-pressed=true]):not(:disabled)]:[background:#000] disabled:text-line-strong focus-visible:[outline-color:var(--brand)] [&[aria-pressed=true]:not(:disabled)]:text-brand-ink [&[aria-pressed=true]:not(:disabled)]:bg-brand-soft [&[aria-pressed=true]:not(:disabled)]:[box-shadow:inset_0_0_0_1px_var(--brand)] ${className ?? ""}`}
      {...props}
    />
  );
}

export function ForgeEditorDark<T extends ElementType = "aside">({
  as,
  className,
  ...props
}: { as?: T; className?: string } & Omit<ComponentProps<T>, "className">) {
  const Tag: ElementType = as ?? "aside";
  return (
    <Tag
      className={`[background:color-mix(in_srgb,var(--bg)_92%,transparent)] border border-solid border-line rounded-md [box-shadow:var(--shadow-md)] ${className ?? ""}`}
      {...props}
    />
  );
}

export function ForgeEditorSwatch<T extends ElementType = "span">({
  as,
  ...props
}: { as?: T } & ComponentProps<T>) {
  const Tag: ElementType = as ?? "span";
  return (
    <Tag
      className="in-data-forge-editor-float-swatch:rounded-sm [:where(&)]:relative [:where(&)]:block [:where(&)]:flex-none [:where(&)]:w-6.5 [:where(&)]:h-6.5 [:where(&)]:overflow-hidden [:where(&)]:border [:where(&)]:border-solid [:where(&)]:border-line [:where(&)]:rounded-sm [:where(&)]:[box-shadow:inset_0_0_0_2px_var(--line)] [&_input]:absolute [&_input]:inset-[-6px] [&_input]:w-[calc(100%_+_12px)] [&_input]:h-[calc(100%_+_12px)] [&_input]:cursor-pointer [&_input]:border-0 focus-within:[outline:2px_solid_var(--brand)] focus-within:[outline-offset:1px] lg:[[data-tool-labels]_[data-forge-editor-inks]_&]:relative lg:[[data-tool-labels]_[data-forge-editor-inks]_&]:inset-auto max-lg:in-data-forge-editor-inks:absolute lg:not-in-data-tool-labels:in-data-forge-editor-inks:absolute in-data-forge-editor-inks:border-line in-data-forge-editor-inks:[box-shadow:inset_0_0_0_2px_var(--bg)] max-lg:[[data-forge-editor-inks]_&:first-child]:top-0 max-lg:[[data-forge-editor-inks]_&:first-child]:left-0 lg:not-in-data-tool-labels:[[data-forge-editor-inks]_&:first-child]:top-0 lg:not-in-data-tool-labels:[[data-forge-editor-inks]_&:first-child]:left-0 [[data-forge-editor-inks]_&:first-child]:z-1 max-lg:[[data-forge-editor-inks]_&:last-child]:right-0 max-lg:[[data-forge-editor-inks]_&:last-child]:bottom-0 lg:not-in-data-tool-labels:[[data-forge-editor-inks]_&:last-child]:right-0 lg:not-in-data-tool-labels:[[data-forge-editor-inks]_&:last-child]:bottom-0 [[data-forge-editor-inks]_&:focus-within]:[outline-color:var(--brand)]"
      {...props}
    />
  );
}
