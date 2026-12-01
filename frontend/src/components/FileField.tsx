import { Camera, FileUp } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { platform } from "../platform";
import { Button } from "./Button";
import { FieldError, RequirementNote, type FieldTexts } from "./FormField";

interface FileFieldProps extends FieldTexts {
  id: string;
  accept: string;
  file: File | null;
  onChange: (file: File) => void;
}

export function FileField({ id, label, hint, error, isRequired, accept, file, onChange }: FileFieldProps) {
  const { t } = useTranslation();
  const generatedId = useId();
  const labelId = `${generatedId}-label`;
  const describedBy = [hint && `${generatedId}-hint`, error && `${generatedId}-error`]
    .filter(Boolean)
    .join(" ");

  const pick = async (fromCamera: boolean) => {
    const picked = await platform.files.pick({ accept: fromCamera ? "image/*" : accept, fromCamera });
    if (picked) onChange(picked);
  };

  return (
    <div role="group" aria-labelledby={labelId} aria-describedby={describedBy || undefined}>
      <p id={labelId} className="mb-2 font-semibold">
        {label}
        <RequirementNote isRequired={isRequired} />
      </p>
      {hint && (
        <p id={`${generatedId}-hint`} className="mb-2 text-text-muted">
          {hint}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          id={id}
          variant="secondary"
          icon={<FileUp className="size-5" />}
          aria-describedby={describedBy || undefined}
          onPress={() => void pick(false)}
        >
          {t(file ? "common.changeFile" : "common.chooseFile")}
        </Button>
        <Button variant="secondary" icon={<Camera className="size-5" />} onPress={() => void pick(true)}>
          {t("common.takePhoto")}
        </Button>
      </div>
      <p role="status" className="mt-2">
        {file && (
          <>
            {t("common.chosenFile")} <bdi>{file.name}</bdi>
          </>
        )}
      </p>
      {error && <FieldError id={`${generatedId}-error`}>{error}</FieldError>}
    </div>
  );
}
