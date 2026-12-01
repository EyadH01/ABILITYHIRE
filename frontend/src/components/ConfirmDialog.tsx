import { Dialog, Heading, Modal, ModalOverlay } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { Button } from "./Button";

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  isDangerous?: boolean;
  isLoading?: boolean;
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  isDangerous,
  isLoading,
  isOpen,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={(open) => !open && onCancel()}
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-scrim p-4 data-entering:animate-[fade-in_200ms_ease-out]"
    >
      <Modal className="w-full max-w-md rounded-panel border-2 border-border bg-page text-text">
        <Dialog role="alertdialog" className="grid gap-4 p-6 outline-none">
          <Heading slot="title" className="text-xl">
            {title}
          </Heading>
          <p>{message}</p>
          <div className="flex flex-wrap gap-3">
            <Button variant={isDangerous ? "danger" : "primary"} isLoading={isLoading} onPress={onConfirm}>
              {confirmLabel}
            </Button>
            <Button variant="secondary" onPress={onCancel}>
              {t("common.cancel")}
            </Button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
