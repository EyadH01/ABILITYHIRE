import { Eye, EyeOff } from "lucide-react";
import { useState, type InputHTMLAttributes } from "react";
import { useTranslation } from "react-i18next";
import { classNames } from "./classNames";
import { CONTROL_STYLES, FormField, type FieldTexts } from "./FormField";
import { IconButton } from "./IconButton";

type PasswordFieldProps = FieldTexts &
  Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "required" | "type">;

export function PasswordField({ label, hint, error, isRequired, id, ...input }: PasswordFieldProps) {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;
  return (
    <FormField id={id} label={label} hint={hint} error={error} isRequired={isRequired}>
      {(control) => (
        <span className="relative block">
          <input
            {...input}
            {...control}
            type={isVisible ? "text" : "password"}
            dir="ltr"
            autoCapitalize="none"
            spellCheck={false}
            className={classNames(CONTROL_STYLES, "pe-14 text-start")}
          />
          <IconButton
            label={t(isVisible ? "common.hidePassword" : "common.showPassword", { field: label })}
            onPress={() => setIsVisible(!isVisible)}
            icon={<Icon aria-hidden className="size-5" />}
            className="!absolute inset-y-0 end-0 my-auto"
          />
        </span>
      )}
    </FormField>
  );
}
