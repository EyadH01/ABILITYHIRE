import { useEffect } from "react";
import { getServerMessages } from "../api/messages";
import { STATUS_TONES } from "../components/statusTone";
import { useToasts } from "../components/useToasts";

export function ServerMessages() {
  const { showToast } = useToasts();
  useEffect(() => {
    let isCurrent = true;
    getServerMessages()
      .then((messages) => {
        if (!isCurrent) return;
        for (const { tone, text } of messages) {
          showToast(STATUS_TONES.find((known) => known === tone) ?? "info", text);
        }
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [showToast]);
  return null;
}
