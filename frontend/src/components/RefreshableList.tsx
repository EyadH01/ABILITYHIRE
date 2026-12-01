import { RefreshCw } from "lucide-react";
import { useRef, useState, type ReactNode, type TouchEvent } from "react";
import { useTranslation } from "react-i18next";
import { platform } from "../platform";
import { Button } from "./Button";

interface RefreshableListProps {
  isRefreshing: boolean;
  onRefresh: () => void;
  children: ReactNode;
}

const PULL_DISTANCE = 80;

export function RefreshableList({ isRefreshing, onRefresh, children }: RefreshableListProps) {
  const { t } = useTranslation();
  const startY = useRef<number | null>(null);
  const [isReady, setIsReady] = useState(false);

  const begin = (event: TouchEvent) => {
    startY.current = window.scrollY <= 0 ? (event.touches[0]?.clientY ?? null) : null;
  };
  const move = (event: TouchEvent) => {
    if (startY.current === null) return;
    setIsReady((event.touches[0]?.clientY ?? 0) - startY.current > PULL_DISTANCE);
  };
  const end = () => {
    if (isReady && !isRefreshing) {
      platform.haptics.tap();
      onRefresh();
    }
    startY.current = null;
    setIsReady(false);
  };

  return (
    <div onTouchStart={begin} onTouchMove={move} onTouchEnd={end} onTouchCancel={() => setIsReady(false)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p aria-hidden className="font-semibold">
          {isReady && t("common.releaseToRefresh")}
        </p>
        <Button
          variant="ghost"
          isLoading={isRefreshing}
          onPress={onRefresh}
          icon={<RefreshCw className="size-5" />}
        >
          {t("common.refresh")}
        </Button>
      </div>
      {children}
    </div>
  );
}
