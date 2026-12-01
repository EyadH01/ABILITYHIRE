import { useTranslation } from "react-i18next";
import { useRecommendedJobs } from "../../api/seeker";
import { ButtonLink } from "../../components/ButtonLink";
import { EmptyState } from "../../components/EmptyState";
import { LoadFailed } from "../../components/LoadFailed";
import { Section } from "../../components/Section";
import { Skeleton } from "../../components/Skeleton";
import { JobCard } from "../../jobs/JobCard";
import { useSaveJob } from "../../jobs/useSaveJob";

export function RecommendedJobs() {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useRecommendedJobs();
  const { toggle } = useSaveJob();
  return (
    <Section title={t("seeker.recommendedTitle")}>
      {isPending && <Skeleton lines={4} />}
      {isError && !data && <LoadFailed onRetry={() => void refetch()} />}
      {data && data.jobs.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.jobs.map((job) => (
            <li key={job.id}>
              <JobCard job={job} onToggleSaved={() => toggle(job)} />
            </li>
          ))}
        </ul>
      )}
      {data?.jobs.length === 0 && (
        <EmptyState
          headingLevel={3}
          title={data.city ? t("seeker.noRecommendedTitle", { city: data.city }) : t("seeker.noCityTitle")}
          text={t(data.city ? "seeker.noRecommendedText" : "seeker.noCityText")}
          action={
            <ButtonLink variant="secondary" to={data.city ? "/jobs" : "/account"}>
              {t(data.city ? "seeker.seeAllJobs" : "seeker.addCity")}
            </ButtonLink>
          }
        />
      )}
    </Section>
  );
}
