import type { ReactNode } from "react";
import { PrintField, PrintPaper, PrintSection, PrintTable } from "@/components/PrintParts";
import type { BlockSheet } from "@/types/blockSheet";
import { plainText } from "@/utils/richDoc";
import { barValues } from "@/utils/systems/blockSheet";

interface BlockPrintProps {
  name: string;
  player: string;
  campaign: string;
  data: BlockSheet;
  children?: ReactNode;
}

export function PrintBars({ data }: { data: BlockSheet }) {
  return (
    <PrintSection title="Barras">
      <div className="grid grid-cols-2 gap-[2mm]">
        {barValues(data).map(({ id, name, max, current, temp }) => (
          <div
            key={id}
            className="flex items-baseline justify-between gap-[2mm] py-[2mm] px-[2.5mm] border-[0.4mm] border-line"
          >
            <span className="min-w-0 wrap-anywhere [font:600_var(--text-xs)/1.2_var(--font-sans)]">
              {name}
              {temp > 0 && ` (+${temp} temporários)`}
            </span>
            <span className="[font:400_var(--text-print-vital)/1_var(--font-stencil)] whitespace-nowrap">
              {current} / <b>{max}</b>
            </span>
          </div>
        ))}
      </div>
    </PrintSection>
  );
}

export function BlockPrint({ name, player, campaign, data, children }: BlockPrintProps) {
  return (
    <PrintPaper>
      <div className="grid grid-cols-1 gap-[4mm]">
        <header className="grid grid-cols-[2fr_1.4fr_1.4fr] gap-[4mm] pb-[2mm] border-b-[0.6mm] border-line [--field-size:var(--text-print-heading)]">
          <PrintField label="Personagem">{name}</PrintField>
          <PrintField label="Jogador">{player}</PrintField>
          <PrintField label="Campanha">{campaign}</PrintField>
        </header>
        {data.bars.length > 0 && <PrintBars data={data} />}
        {children}
        {data.numbers.length > 0 && (
          <PrintSection title="Números">
            <div className="grid grid-cols-4 gap-y-[2.5mm] gap-x-[3mm]">
              {data.numbers.map((entry) => (
                <PrintField key={entry.id} label={entry.name}>
                  {entry.value}
                </PrintField>
              ))}
            </div>
          </PrintSection>
        )}
        {data.rolls.length > 0 && (
          <PrintSection title="Rolagens">
            <PrintTable>
              <thead>
                <tr>
                  <th scope="col">Rolagem</th>
                  <th scope="col">Dados</th>
                </tr>
              </thead>
              <tbody>
                {data.rolls.map((entry) => (
                  <tr key={entry.id}>
                    <th scope="row">{entry.name}</th>
                    <td>{entry.dice}</td>
                  </tr>
                ))}
              </tbody>
            </PrintTable>
          </PrintSection>
        )}
        <PrintSection title="Condições">
          <PrintField label="Em efeito">{data.conditions.join(", ")}</PrintField>
        </PrintSection>
        <PrintSection title="Anotações">
          <div data-story>
            <PrintField label="Anotações">{plainText(data.notes)}</PrintField>
          </div>
        </PrintSection>
      </div>
    </PrintPaper>
  );
}
