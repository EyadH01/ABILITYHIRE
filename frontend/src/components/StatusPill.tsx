import { CircleAlert, CircleCheck, Info, Minus, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { classNames } from "./classNames";
import type { StatusTone } from "./statusTone";

const TONES = {
  success: { icon: CircleCheck, style: "border-success bg-success-surface text-success" },
  info: { icon: Info, style: "border-info bg-info-surface text-info" },
  warning: { icon: TriangleAlert, style: "border-warning bg-warning-surface text-warning" },
  danger: { icon: CircleAlert, style: "border-danger bg-danger-surface text-danger" },
  neutral: { icon: Minus, style: "border-neutral bg-neutral-surface text-neutral" },
};

export function StatusPill({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  const { icon: Icon, style } = TONES[tone];
  return (
    <span
      className={classNames(
        "inline-flex items-center gap-1.5 rounded-bar border px-3 py-0.5 font-medium",
        style,
      )}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      {children}
    </span>
  );
}
