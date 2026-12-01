import { useTranslation } from "react-i18next";
import { buttonStyles } from "../components/buttonStyles";
import { EmptyState } from "../components/EmptyState";
import { usePageTitle } from "../layout/usePageTitle";

interface PlaceholderPageProps {
  name:
    | "navigation.dashboard"
    | "navigation.postJob"
    | "navigation.myJobs"
    | "navigation.applicants"
    | "navigation.applications"
    | "navigation.saved"
    | "navigation.findJobs"
    | "navigation.notifications"
    | "navigation.account"
    | "navigation.map"
    | "navigation.assistant";
  currentPage?: string;
}

export function PlaceholderPage({ name, currentPage }: PlaceholderPageProps) {
  const { t } = useTranslation();
  usePageTitle(t(name));
  return (
    <div className="page-width grid gap-6 py-10">
      <h1 tabIndex={-1} className="text-title">
        {t(name)}
      </h1>
      <EmptyState
        title={t("placeholder.title")}
        text={t("placeholder.text")}
        action={
          currentPage && (
            <a href={currentPage} className={buttonStyles("secondary")}>
              {t("placeholder.openCurrent")}
            </a>
          )
        }
      />
    </div>
  );
}
