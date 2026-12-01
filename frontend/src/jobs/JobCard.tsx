import { Bookmark, MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { IconButton } from "../components/IconButton";
import { StatusPill } from "../components/StatusPill";
import type { StatusTone } from "../components/statusTone";
import { formatDate, formatSalary, languageOf } from "../i18n/format";
import { AccommodationList } from "./AccommodationList";
import type { Job } from "./job";

interface JobCardProps {
  job: Job;
  onToggleSaved?: () => void;
  actions?: ReactNode;
}

const JOB_STATUSES = {
  Open: { tone: "success", label: "job.open" },
  Closed: { tone: "neutral", label: "job.closed" },
  "In Progress": { tone: "info", label: "job.inProgress" },
} as const satisfies Record<Job["status"], { tone: StatusTone; label: string }>;

export function JobCard({ job, onToggleSaved, actions }: JobCardProps) {
  const { t, i18n } = useTranslation();
  const status = JOB_STATUSES[job.status];
  return (
    <article className="flex h-full flex-col gap-4 rounded-slab border border-border-subtle bg-surface-raised p-5 more-contrast:border-2">
      <div className="flex items-start justify-between gap-3">
        <h3 className="grow text-xl">
          <Link
            to={`/jobs/${job.id}`}
            dir="auto"
            lang={languageOf(job.title)}
            className="block min-h-12 content-center text-start"
          >
            {job.title}
          </Link>
        </h3>
        {onToggleSaved && (
          <IconButton
            label={t(job.is_saved ? "job.unsave" : "job.save", { title: job.title })}
            onPress={onToggleSaved}
            icon={<Bookmark aria-hidden className={job.is_saved ? "size-6 fill-current" : "size-6"} />}
            className="-me-2"
          />
        )}
      </div>
      <p className="flex items-center gap-2">
        <MapPin aria-hidden className="size-5 shrink-0" />
        <span className="sr-only">{t("job.city")}: </span>
        <bdi>{job.city}</bdi>
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-text-muted">{t("job.salary")}</dt>
        <dd className="font-semibold">
          <bdi>{formatSalary(job.salary, job.currency, i18n.language)}</bdi>
        </dd>
        {job.job_type && (
          <>
            <dt className="text-text-muted">{t("job.type")}</dt>
            <dd>{t(`jobType.${job.job_type}`)}</dd>
          </>
        )}
        <dt className="text-text-muted">{t("job.posted")}</dt>
        <dd>
          <time dateTime={job.posted_on}>{formatDate(job.posted_on, i18n.language)}</time>
        </dd>
      </dl>
      {job.accommodations.length > 0 ? (
        <AccommodationList accommodations={job.accommodations} />
      ) : (
        <p className="text-text-muted">{t("job.askEmployer")}</p>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
        <span className="flex flex-wrap gap-2">
          <StatusPill tone={status.tone}>{t(status.label)}</StatusPill>
          {job.has_applied && <StatusPill tone="info">{t("job.applied")}</StatusPill>}
        </span>
        {actions}
      </div>
    </article>
  );
}
