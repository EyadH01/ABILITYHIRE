import type { StatusTone } from "../components/statusTone";

export const APPLICATION_STATUSES = [
  "submitted",
  "viewed",
  "shortlisted",
  "interview",
  "hired",
  "not_selected",
  "withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_TONES: Record<ApplicationStatus, StatusTone> = {
  submitted: "info",
  viewed: "info",
  shortlisted: "warning",
  interview: "warning",
  hired: "success",
  not_selected: "neutral",
  withdrawn: "neutral",
};

export function canWithdraw(status: ApplicationStatus) {
  return !["hired", "not_selected", "withdrawn"].includes(status);
}
