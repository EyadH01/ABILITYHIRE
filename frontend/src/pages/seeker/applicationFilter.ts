import { APPLICATION_STATUSES, type ApplicationStatus } from "../../applications/applicationStatus";

export const IN_PROGRESS = "in_progress";
type ApplicationFilter = "" | typeof IN_PROGRESS | ApplicationStatus;

const FILTERS: ApplicationFilter[] = [IN_PROGRESS, ...APPLICATION_STATUSES];

export function readApplicationFilter(parameters: URLSearchParams): ApplicationFilter {
  return FILTERS.find((filter) => filter === parameters.get("status")) ?? "";
}
