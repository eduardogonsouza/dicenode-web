import { OptionTabs } from "@/components/OptionTabs";

export function RecoveryHelp({
  done,
  mode,
  change,
}: {
  done: boolean;
  mode: false | "help" | "edit";
  change: (value: "edit" | "help") => void;
}) {
  if (done && mode !== "edit") return null;
  return (
    <div className="ux recovery">
      <OptionTabs
        items={["Solicitar link", "Já solicitei"]}
        index={mode === "help" ? 1 : 0}
        choose={(i) => change(i ? "help" : "edit")}
      />
      {mode === "help" && (
        <>
          <h3>O link não chegou?</h3>
          <p>
            Confira o spam e procure por DiceNode na caixa de entrada. O link vale por uma hora.
          </p>
          <button onClick={() => change("edit")}>Corrigir e-mail</button>
        </>
      )}
    </div>
  );
}
