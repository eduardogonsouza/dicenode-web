import { useState } from "react";
import { describeError } from "@/api/describeError";
import { compactForgeImage, looksSupported } from "@/utils/forge/files";
import { useForgeActions } from "./queries";

const UNSUPPORTED_FILE = "Esse formato não entra na forja. Use PDF, imagem, .txt ou .md.";

const UPLOAD_ERRORS = {
  unsupported_file: UNSUPPORTED_FILE,
  payload_too_large: "Esse arquivo passa do limite de tamanho.",
  conflict: "A forja ou o armazenamento da conta está cheio.",
  limit_reached: "A forja está cheia. Apague documentos que não usa e tente de novo.",
  forbidden: "Só o mestre manda documentos para a forja.",
};

export function useForgeUpload(path: string, onChanged?: () => void) {
  const { upload } = useForgeActions(path, onChanged);
  const [failures, setFailures] = useState<string[]>([]);

  const uploadOne = (file: File, shared: boolean) =>
    compactForgeImage(file)
      .then((compact) => upload.mutateAsync({ file: compact, shared }))
      .then(
        () => null,
        (failure: unknown) => `${file.name}: ${describeError(failure, UPLOAD_ERRORS)}`,
      );

  const send = async (files: readonly File[], { shared = true }: { shared?: boolean } = {}) => {
    const refused = files
      .filter((file) => !looksSupported(file))
      .map((file) => `${file.name}: ${UNSUPPORTED_FILE}`);
    const failed = await files
      .filter(looksSupported)
      .reduce<Promise<string[]>>(async (previous, file) => {
        const done = await previous;
        const failure = await uploadOne(file, shared);
        return failure ? [...done, failure] : done;
      }, Promise.resolve([]));
    const all = [...refused, ...failed];
    setFailures(all);
    return all.length === 0;
  };

  const error = failures.length > 0 ? failures.join(" ") : null;

  return { send, pending: upload.isPending, error };
}
