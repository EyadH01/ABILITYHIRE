import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";
import { ButtonLink } from "../components/ButtonLink";
import { EmptyState } from "../components/EmptyState";

export function SignInNeeded({ text }: { text: string }) {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const next = `next=${encodeURIComponent(pathname + search)}`;
  return (
    <EmptyState
      title={t("signInNeeded.title")}
      text={text}
      action={
        <div className="flex flex-wrap gap-3">
          <ButtonLink to={`/login?${next}`}>{t("navigation.signIn")}</ButtonLink>
          <ButtonLink to="/signup" variant="secondary">
            {t("navigation.signUp")}
          </ButtonLink>
        </div>
      }
    />
  );
}
