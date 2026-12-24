import type { ComponentProps } from "react";
import { EmptyState } from "@/components/EmptyState";

export function ForgeMarkdown({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={`m-0 p-[18px_18px_22px] text-text bg-surface [:where(&)]:[box-shadow:var(--shadow-md)] [font:400_1em/1.65_var(--font-sans)] wrap-anywhere [&>:first-child]:mt-0 [&>:last-child]:mb-0 [&_h1]:m-[1.2em_0_0.4em] [&_h1]:[font-family:var(--font-sans)] [&_h1]:font-extrabold [&_h1]:leading-[1.25] [&_h2]:m-[1.2em_0_0.4em] [&_h2]:[font-family:var(--font-sans)] [&_h2]:font-extrabold [&_h2]:leading-[1.25] [&_h3]:m-[1.2em_0_0.4em] [&_h3]:[font-family:var(--font-sans)] [&_h3]:font-extrabold [&_h3]:leading-[1.25] [&_h4]:m-[1.2em_0_0.4em] [&_h4]:[font-family:var(--font-sans)] [&_h4]:font-extrabold [&_h4]:leading-[1.25] [&_h1]:text-[length:1.6em] [&_h2]:text-[length:1.33em] [&_h2]:pb-1 [&_h2]:[border-bottom:2px_solid_var(--line-strong)] [&_h3]:text-[length:1.13em] [&_p]:m-[0_0_0.9em] [&_ul]:m-[0_0_0.9em] [&_ol]:m-[0_0_0.9em] [&_blockquote]:m-[0_0_0.9em] [&_table]:m-[0_0_0.9em] [&_pre]:m-[0_0_0.9em] [&_a]:text-text [&_a]:underline [&_ul]:pl-[1.4em] [&_ol]:pl-[1.4em] [&_ul]:[list-style:disc] [&_ol]:[list-style:decimal] [&_li+li]:mt-[0.2em] [&_ul.contains-task-list]:pl-0 [&_ul.contains-task-list]:list-none [&_code]:[font:400_0.92em_var(--font-sans)] [&_code]:py-0 [&_code]:px-[3px] [&_code]:bg-bg [&_pre]:py-2.5 [&_pre]:px-3 [&_pre]:overflow-x-auto [&_pre]:bg-bg [&_pre_code]:p-0 [&_pre_code]:[background:none] [&_blockquote]:p-[2px_0_2px_12px] [&_blockquote]:text-muted [&_blockquote]:[border-left:3px_solid_var(--line-strong)] [&_hr]:border-0 [&_hr]:[border-top:1px_solid_var(--line)] [&_img]:max-w-full [&_img]:h-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_table]:[border-collapse:collapse] [&_th]:py-1 [&_th]:px-2 [&_th]:border [&_th]:border-solid [&_th]:border-line [&_td]:py-1 [&_td]:px-2 [&_td]:border [&_td]:border-solid [&_td]:border-line ${className ?? ""}`}
      {...props}
    />
  );
}

export function ForgeText({ className, ...props }: ComponentProps<"pre">) {
  return (
    <pre
      className={`m-0 p-[18px_18px_22px] text-text bg-surface [:where(&)]:[box-shadow:var(--shadow-md)] overflow-x-auto [font:400_0.93em/1.7_var(--font-sans)] whitespace-pre-wrap wrap-anywhere ${className ?? ""}`}
      {...props}
    />
  );
}

export function ForgeStatus({ children, ...props }: ComponentProps<"p">) {
  return (
    <p
      className="m-0 py-6 px-0 [font:400_var(--text-md)/1.6_var(--font-sans)] text-muted text-center"
      {...props}
    >
      {children}
    </p>
  );
}

export function ForgeEmpty({ children, ...props }: ComponentProps<typeof EmptyState>) {
  return (
    <EmptyState
      className="[&>div]:w-full in-data-forge-page:min-h-[calc(100dvh_-_280px)] in-data-forge-page:content-center in-data-forge-page:py-12"
      {...props}
    >
      {children}
    </EmptyState>
  );
}
