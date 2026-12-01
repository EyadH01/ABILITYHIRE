import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { SeekerApplication } from "../../api/seeker";
import { ApplicationStatusPill } from "../../applications/ApplicationStatusPill";
import { Card } from "../../components/Card";
import { formatDate, formatSalary, languageOf } from "../../i18n/format";
import { JobStatusPill } from "../../jobs/JobStatusPill";

export function ApplicationCard({
  application: { job, job_id, applied_on, status },
  children,
}: {
  application: SeekerApplication;
  children?: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  return (
    <Card>
      <h3 className="text-xl">
        {job ? (
          <Link
            to={`/jobs/${job_id}`}
            dir="auto"
            lang={languageOf(job.title)}
            className="block min-h-12 content-center text-start"
          >
            {job.title}
          </Link>
        ) : (
          t("seeker.jobUnavailable")
        )}
      </h3>
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
        <dt className="text-text-muted">{t("seeker.applicationStatus")}</dt>
        <dd>
          <ApplicationStatusPill status={status} />
        </dd>
        <dt className="text-text-muted">{t("seeker.appliedOn")}</dt>
        <dd>
          <time dateTime={applied_on}>{formatDate(applied_on, i18n.language)}</time>
        </dd>
        {job && (
          <>
            <dt className="text-text-muted">{t("seeker.jobStatus")}</dt>
            <dd>
              <JobStatusPill status={job.status} />
            </dd>
            <dt className="text-text-muted">{t("job.city")}</dt>
            <dd>
              <bdi>{job.city}</bdi>
            </dd>
            <dt className="text-text-muted">{t("job.salary")}</dt>
            <dd className="font-semibold">
              <bdi>{formatSalary(job.salary, job.currency, i18n.language)}</bdi>
            </dd>
          </>
        )}
      </dl>
      {children}
    </Card>
  );
}
