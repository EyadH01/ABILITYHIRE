import { useTranslation } from "react-i18next";
import { ButtonLink } from "../components/ButtonLink";
import { EmptyState } from "../components/EmptyState";
import { usePageTitle } from "../layout/usePageTitle";

export function NotFoundPage() {
  const { t } = useTranslation();
  usePageTitle(t("notFound.pageTitle"));
  return (
    <div className="page-width py-10">
      <EmptyState
        headingLevel={1}
        title={t("notFound.title")}
        text={t("notFound.text")}
        action={<ButtonLink to="/">{t("notFound.goHome")}</ButtonLink>}
      />
    </div>
  );
}
