import { LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { buttonStyles, type ButtonVariant } from "./buttonStyles";

interface ButtonProps extends Omit<AriaButtonProps, "className" | "children" | "style" | "isPending"> {
  variant?: ButtonVariant;
  icon?: ReactNode;
  isLoading?: boolean;
  isFullWidth?: boolean;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  icon,
  isLoading,
  isFullWidth,
  children,
  ...props
}: ButtonProps) {
  const { t } = useTranslation();
  return (
    <AriaButton {...props} isPending={isLoading} className={buttonStyles(variant, isFullWidth)}>
      {isLoading ? (
        <LoaderCircle aria-hidden className="size-5 animate-[spinner_1s_linear_infinite]" />
      ) : (
        icon && <span aria-hidden>{icon}</span>
      )}
      <span>{children}</span>
      {isLoading && <span className="sr-only">{t("common.loading")}</span>}
    </AriaButton>
  );
}
