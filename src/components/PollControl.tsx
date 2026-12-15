import { IconCheckbox, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { inputClass } from "@/components/PaperControls";
import { TextButton } from "@/components/TextButton";
import { MAX_POLL_OPTIONS } from "@/utils/live/protocol";
import { createId } from "@/utils/id";
import { plural } from "@/utils/format";
import type { LivePoll } from "@/types/live";
import styles from "@/styles/live.module.scss";

interface PollControlProps {
  poll: LivePoll | null;
  votes: ReadonlyMap<string, number>;
  onPoll: (poll: LivePoll | null) => void;
}

function optionsOf(text: string): string[] {
  const lines = text.split("\n").map((line) => line.trim().slice(0, 60));
  return [...new Set(lines.filter(Boolean))].slice(0, MAX_POLL_OPTIONS);
}

function Results({ poll, votes }: { poll: LivePoll; votes: PollControlProps["votes"] }) {
  const counts = poll.options.map(
    (_, index) => [...votes.values()].filter((choice) => choice === index).length,
  );
  return (
    <ul className={styles.liveConsolePoll} aria-label={`Votos: ${poll.question}`}>
      {poll.options.map((option, index) => (
        <li key={option}>
          <span>{option}</span>
          <span>{plural(counts[index] ?? 0, "voto", "votos")}</span>
        </li>
      ))}
    </ul>
  );
}

export function PollControl({ poll, votes, onPoll }: PollControlProps) {
  const [composing, setComposing] = useState(false);
  const [question, setQuestion] = useState("");
  const [choices, setChoices] = useState("");
  const options = optionsOf(choices);

  if (poll) {
    return (
      <>
        <p className={styles.liveConsoleStatus}>{poll.question || "Votação"}</p>
        <Results poll={poll} votes={votes} />
        <TextButton onClick={() => onPoll(null)}>
          <IconX aria-hidden="true" />
          Encerrar a votação
        </TextButton>
      </>
    );
  }
  if (!composing) {
    return (
      <TextButton onClick={() => setComposing(true)}>
        <IconCheckbox aria-hidden="true" />
        Nova votação
      </TextButton>
    );
  }
  return (
    <>
      <input
        className={inputClass}
        aria-label="Pergunta da votação"
        placeholder="Para onde vocês vão?"
        maxLength={120}
        value={question}
        onChange={(event) => setQuestion(event.currentTarget.value)}
      />
      <textarea
        className={inputClass}
        aria-label="Opções da votação, uma por linha"
        placeholder={"Porão\nSótão"}
        rows={3}
        value={choices}
        onChange={(event) => setChoices(event.currentTarget.value)}
      />
      <div className={styles.liveConsoleActions}>
        <TextButton
          disabled={options.length < 2}
          onClick={() => {
            onPoll({ id: createId("poll"), question: question.trim(), options });
            setComposing(false);
          }}
        >
          <IconCheckbox aria-hidden="true" />
          Abrir a votação
        </TextButton>
        <TextButton onClick={() => setComposing(false)}>Cancelar</TextButton>
      </div>
    </>
  );
}
