import { classNames } from "./classNames";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "link" | "onBand";

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary: "bg-brand text-on-brand border-brand hover:bg-brand-hover hover:border-brand-hover",
  secondary: "bg-surface-raised text-text border-border hover:bg-surface",
  ghost: "border-transparent text-text hover:bg-surface",
  onBand: "bg-band-action text-on-band-action border-band-action hover:underline",
  danger: "bg-danger text-on-danger border-danger hover:underline",
  link: "border-transparent text-link underline underline-offset-4 hover:decoration-2",
};

export function buttonStyles(variant: ButtonVariant, isFullWidth = false) {
  return classNames(
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-bar border-2 px-6 py-2 text-center font-semibold no-underline",
    "transition-[background-color,border-color,scale] duration-150 ease-settle active:scale-[0.98]",
    "aria-disabled:opacity-70 disabled:cursor-not-allowed disabled:opacity-70",
    VARIANT_STYLES[variant],
    isFullWidth && "w-full",
  );
}
