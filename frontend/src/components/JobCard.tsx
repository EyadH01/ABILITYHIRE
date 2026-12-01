import { Bookmark, MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { formatDate, formatSalary } from "../i18n/format";
import { IconButton } from "./IconButton";
import { StatusPill } from "./StatusPill";
import type { StatusTone } from "./statusTone";

export interface Job {
  id: number;
  title: string;
  city: string;
  salary: number;
  postedOn: string;
  status: "Open" | "Closed" | "In Progress";
  disabilityType: string;
}

interface JobCardProps {
  job: Job;
  isSaved?: boolean;
  onToggleSaved?: () => void;
  actions?: ReactNode;
}

const JOB_STATUSES = {
  Open: { tone: "success", label: "job.open" },
  Closed: { tone: "neutral", label: "job.closed" },
  "In Progress": { tone: "info", label: "job.inProgress" },
} as const satisfies Record<Job["status"], { tone: StatusTone; label: string }>;

export function JobCard({ job, isSaved = false, onToggleSaved, actions }: JobCardProps) {
  const { t, i18n } = useTranslation();
  const status = JOB_STATUSES[job.status];
  return (
    <article className="flex h-full flex-col gap-4 rounded-slab border border-border-subtle more-contrast:border-2 bg-surface-raised p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-xl">
          <Link to={`/jobs/${job.id}`} className="text-text">
            <bdi>{job.title}</bdi>
          </Link>
        </h3>
        {onToggleSaved && (
          <IconButton
            label={t(isSaved ? "job.unsave" : "job.save", { title: job.title })}
            onPress={onToggleSaved}
            icon={<Bookmark aria-hidden className={isSaved ? "size-6 fill-current" : "size-6"} />}
            className="-me-2 -mt-2"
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
          <bdi>{formatSalary(job.salary, i18n.language)}</bdi>
        </dd>
        <dt className="text-text-muted">{t("job.welcomes")}</dt>
        <dd>
          <bdi>{job.disabilityType}</bdi>
        </dd>
        <dt className="text-text-muted">{t("job.posted")}</dt>
        <dd>
          <time dateTime={job.postedOn}>{formatDate(job.postedOn, i18n.language)}</time>
        </dd>
      </dl>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
        <StatusPill tone={status.tone}>{t(status.label)}</StatusPill>
        {actions}
      </div>
    </article>
  );
}
