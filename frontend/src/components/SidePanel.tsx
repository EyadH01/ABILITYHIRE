import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Dialog, Heading, Modal, ModalOverlay } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { IconButton } from "./IconButton";

interface SidePanelProps {
  title: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  children: ReactNode;
}

export function SidePanel({ title, isOpen, onOpenChange, children }: SidePanelProps) {
  const { t } = useTranslation();
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      className="fixed inset-0 z-50 flex items-end justify-end bg-scrim data-entering:animate-[fade-in_200ms_ease-out] sm:items-stretch"
    >
      <Modal className="max-h-[90dvh] w-full rounded-t-panel border-border bg-page text-text [--panel-offset:100%] data-entering:animate-[sheet-in_250ms_ease-out] rtl:[--panel-offset:-100%] sm:max-h-none sm:w-[26rem] sm:rounded-none sm:border-s-2 sm:data-entering:animate-[panel-in_250ms_ease-out]">
        <Dialog className="flex max-h-[inherit] flex-col outline-none sm:h-dvh">
          <div className="flex items-center justify-between gap-4 border-b-2 border-border px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:pe-[max(1.25rem,env(safe-area-inset-right))]">
            <Heading slot="title" className="text-xl">
              {title}
            </Heading>
            <IconButton
              label={t("common.close")}
              onPress={() => onOpenChange(false)}
              icon={<X aria-hidden className="size-6" />}
            />
          </div>
          <div className="overflow-y-auto px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
