import { useTranslation } from "react-i18next";
import { StatusPill } from "../components/StatusPill";
import type { StatusTone } from "../components/statusTone";
import type { Job } from "./job";

const JOB_STATUSES = {
  Open: { tone: "success", label: "job.open" },
  Closed: { tone: "neutral", label: "job.closed" },
  "In Progress": { tone: "info", label: "job.inProgress" },
} as const satisfies Record<Job["status"], { tone: StatusTone; label: string }>;

export function JobStatusPill({ status }: { status: Job["status"] }) {
  const { t } = useTranslation();
  const { tone, label } = JOB_STATUSES[status];
  return <StatusPill tone={tone}>{t(label)}</StatusPill>;
}
