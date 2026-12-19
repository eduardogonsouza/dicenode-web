import { RecoveryHelp } from "@/screens/ForgotPassword/RecoveryHelp";
import { useActionState, useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
import { requestPasswordReset } from "@/api/auth";
import { AuthSheet } from "@/components/AuthSheet";
import { FormMessage } from "@/components/FormMessage";
import { describeAuthError } from "@/utils/auth/errors";
import type { AuthFormState } from "@/types/auth";
import { textButtonClass } from "@/components/TextButton";
import { AUTH_FORM, AUTH_TEXT } from "@/components/authClasses";
const FORMS_ROW = "flex flex-wrap items-center justify-between gap-3";
async function submit(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "").trim();
  try {
    await requestPasswordReset(email);
    return {
      status: "done",
      email,
    };
  } catch (error) {
    return {
      status: "error",
      email,
      message: describeAuthError(error),
    };
  }
}
export function ForgotPasswordPage() {
  const [mode, setMode] = useState<false | "edit" | "help">(false);
  const [state, action, pending] = useActionState(submit, {
    status: "idle",
  });
  return (
    <AuthSheet title="Esqueci a senha">
      <RecoveryHelp done={state.status === "done"} mode={mode} change={setMode} />
      {mode === "help" ? null : state.status === "done" && mode !== "edit" ? (
        <div className={AUTH_FORM}>
          <FormMessage tone="info">
            <p>
              Se existir uma conta com {state.email}, o link para criar uma senha nova chega em
              instantes. Ele vale por 1 hora.
            </p>
          </FormMessage>
          {
            <button className="compare-action" onClick={() => setMode("edit")}>
              Corrigir e-mail
            </button>
          }
          <Link to="/" className={textButtonClass()}>
            Voltar para a entrada
          </Link>
        </div>
      ) : (
        <form
          action={(data) => {
            setMode(false);
            return action(data);
          }}
          className={AUTH_FORM}
        >
          <p className={AUTH_TEXT}>
            Informe seu e-mail para receber um link e criar uma senha nova.
          </p>
          <TextField
            label="E-mail"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state.email}
          />
          {state.status === "error" && (
            <FormMessage tone="error">
              <p>{state.message}</p>
            </FormMessage>
          )}
          <div className={FORMS_ROW}>
            <Link to="/" className={textButtonClass()}>
              Voltar
            </Link>
            <Button type="submit" tone="primary" disabled={pending}>
              {pending ? "Enviando…" : "Enviar link"}
            </Button>
          </div>
        </form>
      )}
    </AuthSheet>
  );
}
