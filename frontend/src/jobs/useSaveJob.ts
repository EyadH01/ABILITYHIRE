import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import { useToggleFavorite } from "../api/jobQueries";
import { useCurrentUser } from "../api/queries";
import { useToasts } from "../components/useToasts";
import type { Job } from "./job";

export const SAVE_PARAMETER = "save";

export function useSaveJob() {
  const { t } = useTranslation();
  const { showToast } = useToasts();
  const { mutate } = useToggleFavorite();
  const { data: user } = useCurrentUser();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  const change = useCallback(
    (job: Job, isSaved: boolean) =>
      mutate(
        { job, isSaved },
        {
          onSuccess: () =>
            showToast("success", t(isSaved ? "job.saved" : "job.removed", { title: job.title })),
          onError: () => showToast("danger", t("formError.unexpected")),
        },
      ),
    [mutate, showToast, t],
  );

  const toggle = (job: Job) => {
    if (user) {
      change(job, !job.is_saved);
      return;
    }
    const parameters = new URLSearchParams(search);
    parameters.set(SAVE_PARAMETER, String(job.id));
    void navigate(`/login?next=${encodeURIComponent(`${pathname}?${parameters}`)}`);
  };

  return { toggle, change };
}
