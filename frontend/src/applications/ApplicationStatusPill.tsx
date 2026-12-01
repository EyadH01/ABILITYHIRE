import { useTranslation } from "react-i18next";
import { StatusPill } from "../components/StatusPill";
import { APPLICATION_STATUS_TONES, type ApplicationStatus } from "./applicationStatus";

export function ApplicationStatusPill({ status }: { status: ApplicationStatus }) {
  const { t } = useTranslation();
  return <StatusPill tone={APPLICATION_STATUS_TONES[status]}>{t(`applicationStatus.${status}`)}</StatusPill>;
}
