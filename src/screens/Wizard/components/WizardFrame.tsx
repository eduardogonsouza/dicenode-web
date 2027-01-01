import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconFile,
  IconRestore,
} from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Button, buttonClass } from "@/components/Button";
import { ConfirmDialog } from "@/components/Dialog";
import { IconButton } from "@/components/IconButton";
import { PageTitle } from "@/components/PageHeader";
import type { useWizardSteps } from "@/hooks/characters/useWizard";
import { WizardProgress } from "./WizardProgress";

interface WizardFrameProps {
  steps: readonly string[];
  walk: ReturnType<typeof useWizardSteps>;
  title: string;
  lead: string;
  missing: readonly (string | null)[];
  hint: string | null;
  started: boolean;
  creating: boolean;
  disabled?: boolean;
  onCreate: () => void;
  onBlank: () => void;
  onRestart: () => void;
  aside?: ReactNode;
  children: ReactNode;
}

export function WizardFrame({
  steps,
  walk,
  title,
  lead,
  missing,
  hint,
  started,
  creating,
  disabled = false,
  onCreate,
  onBlank,
  onRestart,
  aside,
  children,
}: WizardFrameProps) {
  const [restarting, setRestarting] = useState(false);
  const { step, stageRef, target, blockedAt, reachable, revisit, advance, back, restart } = walk;
  const last = step === steps.length - 1;
  return (
    <>
      <PageTitle title="Novo agente" />
      <ConfirmDialog
        open={restarting}
        onOpenChange={setRestarting}
        title="Começar do zero?"
        description="As escolhas deste rascunho serão apagadas."
        confirmLabel="Apagar e recomeçar"
        tone="danger"
        onConfirm={() => {
          setRestarting(false);
          onRestart();
          restart();
        }}
      />
      <div className="grid grid-cols-1 gap-5 w-full">
        <WizardProgress
          steps={steps}
          current={step}
          missing={missing}
          reachable={reachable}
          onGo={revisit}
        />
        <div
          className="grid grid-cols-1 lg:data-aside:grid-cols-[minmax(0,1fr)_320px] items-start gap-5 lg:gap-8"
          data-aside={aside ? "" : undefined}
        >
          <section
            ref={stageRef}
            tabIndex={-1}
            className="grid grid-cols-1 gap-[18px] min-w-0 focus:outline-none"
            aria-label={steps[step]}
          >
            <div className="flex max-md:flex-wrap items-start justify-between gap-x-4 gap-y-3">
              <div className="grid flex-1 gap-1 min-w-0">
                <h1 className="m-0 [font:700_var(--text-2xl)/1.15_var(--font-sans)] max-md:text-[length:var(--text-nav-title-sm)] tracking-[-0.01em] text-balance">
                  {title}
                </h1>
                <p
                  className="m-0 [font:500_var(--text-lg)/1.45_var(--font-sans)] text-muted"
                  aria-live="polite"
                >
                  {lead}
                </p>
              </div>
              <div className="flex-none max-md:order-last max-md:basis-full">
                <Button onClick={onBlank} disabled={creating}>
                  <IconFile aria-hidden="true" />
                  Ficha em branco
                </Button>
              </div>
              {started && (
                <IconButton
                  className="size-10 pointer-coarse:size-11 text-muted bg-transparent border-transparent rounded-md [&_svg]:size-4.5"
                  label="Começar do zero"
                  onClick={() => setRestarting(true)}
                >
                  <IconRestore aria-hidden="true" />
                </IconButton>
              )}
            </div>
            {children}
          </section>
          {aside}
        </div>
        <footer className="sticky bottom-[calc(10px+env(safe-area-inset-bottom))] md:bottom-[18px] z-5 flex max-md:flex-wrap items-center gap-2 p-2 md:py-2.5 md:pr-2.5 md:pl-3.5 bg-surface border border-line-strong rounded-lg shadow-lg">
          {step === 0 ? (
            <Link to="/fichas" className={buttonClass("ghost")}>
              Cancelar
            </Link>
          ) : (
            <Button tone="ghost" onClick={back}>
              <IconArrowLeft aria-hidden="true" />
              {steps[step - 1]}
            </Button>
          )}
          <p
            className="flex-1 m-0 max-md:order-first max-md:basis-full max-md:px-2.5 max-md:pt-1 max-md:empty:sr-only md:text-right [font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted"
            role="status"
          >
            {hint}
          </p>
          <Button
            tone="primary"
            className="ml-auto min-h-11 px-5 text-[length:var(--text-lg)]"
            disabled={blockedAt !== -1 || disabled || creating}
            onClick={last ? onCreate : advance}
          >
            {last ? (creating ? "Criando…" : "Criar agente") : steps[target]}
            {last ? <IconCheck aria-hidden="true" /> : <IconArrowRight aria-hidden="true" />}
          </Button>
        </footer>
      </div>
    </>
  );
}
