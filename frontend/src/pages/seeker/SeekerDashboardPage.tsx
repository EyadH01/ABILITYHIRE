import { Bell, Bookmark, ClipboardList, Hourglass } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCurrentUser, useUnreadCount } from "../../api/queries";
import { useSeekerDashboard } from "../../api/seeker";
import { ButtonLink } from "../../components/ButtonLink";
import { EmptyState } from "../../components/EmptyState";
import { LoadFailed } from "../../components/LoadFailed";
import { Section } from "../../components/Section";
import { Skeleton } from "../../components/Skeleton";
import { StatTiles } from "../../components/StatTiles";
import { Page } from "../../layout/Page";
import { PageHeader } from "../../layout/PageHeader";
import { ApplicationCard } from "./ApplicationCard";
import { IN_PROGRESS } from "./applicationFilter";
import { RecommendedJobs } from "./RecommendedJobs";

export function SeekerDashboardPage() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  return (
    <Page>
      <PageHeader
        title={t("navigation.dashboard")}
        description={t("seeker.greeting", { name: user?.first_name })}
        actions={<ButtonLink to="/jobs">{t("seeker.findJobs")}</ButtonLink>}
      />
      <Overview />
      <RecommendedJobs />
    </Page>
  );
}

function Overview() {
  const { t } = useTranslation();
  const { data, isPending, refetch } = useSeekerDashboard();
  const { data: unread } = useUnreadCount(true);

  if (isPending) return <Skeleton lines={6} />;
  if (!data) return <LoadFailed onRetry={() => void refetch()} />;
  return (
    <>
      <StatTiles
        tiles={[
          {
            label: t("seeker.tiles.applications"),
            value: data.applications,
            to: "/applications",
            icon: ClipboardList,
          },
          {
            label: t("seeker.tiles.inProgress"),
            value: data.in_progress,
            to: `/applications?status=${IN_PROGRESS}`,
            icon: Hourglass,
          },
          { label: t("seeker.tiles.savedJobs"), value: data.saved_jobs, to: "/saved", icon: Bookmark },
          {
            label: t("seeker.tiles.unread"),
            value: unread ?? data.unread_notifications,
            to: "/notifications",
            icon: Bell,
          },
        ]}
      />
      <Section
        title={t("seeker.latestTitle")}
        action={
          data.applications > 0 && (
            <ButtonLink variant="link" to="/applications">
              {t("seeker.allApplications")}
            </ButtonLink>
          )
        }
      >
        {data.applications > 0 ? (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.latest_applications.map((application) => (
              <li key={application.job_id}>
                <ApplicationCard application={application} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            headingLevel={3}
            title={t("seeker.noApplicationsTitle")}
            text={t("seeker.noApplicationsText")}
            action={
              <ButtonLink variant="secondary" to="/jobs">
                {t("seeker.findJobs")}
              </ButtonLink>
            }
          />
        )}
      </Section>
    </>
  );
}
