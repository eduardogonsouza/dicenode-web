import { CreateForm, type CreateField } from "@/components/CreateForm";

interface EntryFormProps {
  noun: string;
  name?: string;
  fields: readonly CreateField[];
  values?: Record<string, string>;
  onSave: (typed: Record<string, string | undefined>) => unknown;
  onClose: () => void;
}

export function EntryForm({ noun, name, fields, values, onSave, onClose }: EntryFormProps) {
  return (
    <CreateForm
      title={name ? `Editar ${name}` : `Criar ${noun}`}
      variants={[{ value: "item", label: noun, fields }]}
      values={values}
      onClose={onClose}
      onSave={onSave}
    />
  );
}
