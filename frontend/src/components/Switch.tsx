import { useId } from "react";

interface SwitchProps {
  label: string;
  hint?: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

export function Switch({ label, hint, isOn, onChange }: SwitchProps) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex min-h-12 items-center justify-between gap-4">
      <span>
        <span className="block font-semibold">{label}</span>
        {hint && (
          <span id={`${id}-hint`} className="block text-text-muted">
            {hint}
          </span>
        )}
      </span>
      <span className="relative inline-flex shrink-0">
        <input
          id={id}
          type="checkbox"
          role="switch"
          aria-label={label}
          aria-describedby={hint ? `${id}-hint` : undefined}
          checked={isOn}
          onChange={(event) => onChange(event.target.checked)}
          className="peer h-8 w-14 appearance-none rounded-bar border-2 border-border bg-surface-raised checked:border-brand checked:bg-brand forced-colors:appearance-auto"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute start-1.5 top-1.5 size-5 rounded-bar bg-border transition-transform duration-200 ease-settle peer-checked:translate-x-6 peer-checked:bg-on-brand rtl:peer-checked:-translate-x-6 forced-colors:hidden"
        />
      </span>
    </label>
  );
}
