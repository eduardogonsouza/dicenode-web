import { useState } from "react";
import { describeError } from "@/api/describeError";
import { compactForgeImage, looksSupported } from "@/utils/forge/files";
import { useForgeActions } from "./queries";

export const UNSUPPORTED_FILE = "Esse formato não entra na forja. Use PDF, imagem, .txt ou .md.";

const UPLOAD_ERRORS = {
  unsupported_file: UNSUPPORTED_FILE,
  payload_too_large: "Esse arquivo passa do limite de tamanho.",
  conflict: "A forja ou o armazenamento da conta está cheio.",
  forbidden: "Só o mestre manda documentos para a forja.",
};

export function useForgeUpload(path: string, onChanged?: () => void) {
  const { upload } = useForgeActions(path, onChanged);
  const [refused, setRefused] = useState<string[]>([]);

  const uploadOne = (file: File) =>
    compactForgeImage(file)
      .then((compact) => upload.mutateAsync({ file: compact }))
      .then(
        () => true,
        () => false,
      );

  const send = async (files: readonly File[]) => {
    const rejected = files.filter((file) => !looksSupported(file));
    setRefused(rejected.map((file) => file.name));
    const results = await files
      .filter(looksSupported)
      .reduce<Promise<boolean[]>>(
        (previous, file) => previous.then(async (done) => [...done, await uploadOne(file)]),
        Promise.resolve([]),
      );
    return rejected.length === 0 && results.every(Boolean);
  };

  const error =
    refused.length > 0
      ? `${refused.join(", ")}: ${UNSUPPORTED_FILE}`
      : upload.isError
        ? describeError(upload.error, UPLOAD_ERRORS)
        : null;

  return { send, pending: upload.isPending, error };
}
