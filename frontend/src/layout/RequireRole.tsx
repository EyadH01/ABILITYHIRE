import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation } from "react-router";
import type { Role } from "../api/auth";
import { useCurrentUser } from "../api/queries";
import { ButtonLink } from "../components/ButtonLink";
import { EmptyState } from "../components/EmptyState";
import { LoadFailed } from "../components/LoadFailed";
import { Skeleton } from "../components/Skeleton";
import { Page } from "./Page";
import { PageHeader } from "./PageHeader";

interface RequireRoleProps {
  roles: Role[];
  children: ReactNode;
}

export function RequireRole({ roles, children }: RequireRoleProps) {
  const { t } = useTranslation();
  const { pathname, search, hash } = useLocation();
  const { data: user, isPending, isError, refetch } = useCurrentUser();

  if (isPending) {
    return (
      <Page>
        <PageHeader title={t("common.loading")} />
        <Skeleton lines={5} />
      </Page>
    );
  }
  if (isError) {
    return (
      <Page>
        <PageHeader title={t("app.name")} />
        <LoadFailed onRetry={() => void refetch()} />
      </Page>
    );
  }
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search + hash)}`} replace />;
  if (!roles.includes(user.role)) {
    return (
      <Page>
        <PageHeader title={t("access.title")} />
        <EmptyState
          title={t(user.role === "seeker" ? "access.publishersOnly" : "access.seekersOnly")}
          text={t("access.text")}
          action={<ButtonLink to="/dashboard">{t("access.openDashboard")}</ButtonLink>}
        />
      </Page>
    );
  }
  return children;
}
