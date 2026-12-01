import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "./Button";

interface PaginationProps {
  page: number;
  total: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, total, onChange }: PaginationProps) {
  const { t } = useTranslation();
  if (total <= 1) return null;
  return (
    <nav aria-label={t("pagination.label")} className="flex flex-wrap items-center justify-between gap-3">
      <Button
        variant="secondary"
        isDisabled={page <= 1}
        onPress={() => onChange(page - 1)}
        icon={<ChevronLeft className="icon-directional size-5" />}
      >
        {t("pagination.previous")}
      </Button>
      <p aria-current="page">{t("pagination.current", { page, total })}</p>
      <Button
        variant="secondary"
        isDisabled={page >= total}
        onPress={() => onChange(page + 1)}
        icon={<ChevronRight className="icon-directional size-5" />}
      >
        {t("pagination.next")}
      </Button>
    </nav>
  );
}
