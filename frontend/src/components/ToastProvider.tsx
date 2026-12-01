import { X } from "lucide-react";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { IconButton } from "./IconButton";
import { StatusPill } from "./StatusPill";
import type { StatusTone } from "./statusTone";
import { ToastContext } from "./useToasts";

interface ToastMessage {
  id: number;
  tone: StatusTone;
  text: string;
}

const MAX_VISIBLE = 3;

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const nextId = useRef(0);

  const showToast = useCallback((tone: StatusTone, text: string) => {
    nextId.current += 1;
    const message = { id: nextId.current, tone, text };
    setMessages((current) => [...current, message].slice(-MAX_VISIBLE));
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);
  const dismiss = (id: number) => setMessages((current) => current.filter((message) => message.id !== id));

  return (
    <ToastContext value={value}>
      {children}
      <div
        role="status"
        aria-label={t("common.messages")}
        className="pointer-events-none fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 mx-auto grid max-w-md gap-3 lg:bottom-6"
      >
        {messages.map(({ id, tone, text }) => (
          <div
            key={id}
            className="pointer-events-auto flex items-center gap-3 rounded-slab border-2 border-border bg-surface-raised p-3 text-text"
          >
            <StatusPill tone={tone}>{t(`status.${tone}`)}</StatusPill>
            <p className="grow">{text}</p>
            <IconButton
              label={t("common.dismiss")}
              onPress={() => dismiss(id)}
              icon={<X aria-hidden className="size-5" />}
            />
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
