import { createContext, useContext } from "react";
import type { StatusTone } from "./statusTone";

interface ToastContextValue {
  showToast: (tone: StatusTone, text: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export function useToasts() {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToasts needs a ToastProvider");
  return value;
}
