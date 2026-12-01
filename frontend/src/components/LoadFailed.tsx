import { useTranslation } from "react-i18next";
import { Button } from "./Button";

export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="grid justify-items-start gap-4 rounded-slab border-2 border-danger bg-danger-surface p-5"
    >
      <p>{t("common.loadFailed")}</p>
      <Button variant="secondary" onPress={onRetry}>
        {t("common.tryAgain")}
      </Button>
    </div>
  );
}
