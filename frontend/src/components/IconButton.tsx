import type { ReactNode } from "react";
import { Button, type ButtonProps } from "react-aria-components";
import { classNames } from "./classNames";

interface IconButtonProps extends Omit<ButtonProps, "className" | "children" | "style"> {
  label: string;
  icon: ReactNode;
  isPressed?: boolean;
  className?: string;
}

export function IconButton({ label, icon, isPressed, className, ...props }: IconButtonProps) {
  return (
    <Button
      {...props}
      aria-label={label}
      aria-pressed={isPressed}
      className={classNames(
        "relative inline-grid size-12 shrink-0 place-items-center rounded-bar text-text hover:bg-surface",
        className,
      )}
    >
      {icon}
    </Button>
  );
}
