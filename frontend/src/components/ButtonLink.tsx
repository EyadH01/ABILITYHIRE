import type { ReactNode } from "react";
import { Link, type LinkProps } from "react-router";
import { buttonStyles, type ButtonVariant } from "./buttonStyles";

interface ButtonLinkProps extends Omit<LinkProps, "className"> {
  variant?: ButtonVariant;
  isFullWidth?: boolean;
  children: ReactNode;
}

export function ButtonLink({ variant = "primary", isFullWidth, ...props }: ButtonLinkProps) {
  return <Link {...props} className={buttonStyles(variant, isFullWidth)} />;
}
