import { useTranslation } from "react-i18next";
import { buttonStyles } from "../components/buttonStyles";
import { EmptyState } from "../components/EmptyState";
import { usePageTitle } from "../layout/usePageTitle";

export function CrashPage() {
  const { t } = useTranslation();
  usePageTitle(t("crash.title"));
  return (
    <main className="page-width py-10">
      <EmptyState
        headingLevel={1}
        title={t("crash.title")}
        text={t("crash.text")}
        action={
          <a href="/" className={buttonStyles("primary")}>
            {t("notFound.goHome")}
          </a>
        }
      />
    </main>
  );
}
