import { WifiOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useOnlineStatus } from "../platform/useOnlineStatus";

export function OfflineNotice() {
  const { t } = useTranslation();
  const isOnline = useOnlineStatus();
  return (
    <div role="status">
      {!isOnline && (
        <p className="page-width mt-4 flex items-center gap-3 rounded-slab border-2 border-warning bg-warning-surface p-4">
          <WifiOff aria-hidden className="size-6 shrink-0 text-warning" />
          {t("common.offline")}
        </p>
      )}
    </div>
  );
}
