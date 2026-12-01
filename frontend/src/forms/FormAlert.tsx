import { CircleAlert } from "lucide-react";

export function FormAlert({ message }: { message: string | null }) {
  return (
    <div role="alert">
      {message && (
        <p className="flex items-start gap-3 rounded-slab border-2 border-danger bg-danger-surface p-4">
          <CircleAlert aria-hidden className="mt-1 size-5 shrink-0 text-danger" />
          {message}
        </p>
      )}
    </div>
  );
}
