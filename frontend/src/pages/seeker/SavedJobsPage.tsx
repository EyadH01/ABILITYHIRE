import { useEffect, useId, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { useChangeSavedJob, useSavedJobs } from "../../api/seeker";
import { Button } from "../../components/Button";
import { ButtonLink } from "../../components/ButtonLink";
import { Card } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { LoadFailed } from "../../components/LoadFailed";
import { Pagination } from "../../components/Pagination";
import { RefreshableList } from "../../components/RefreshableList";
import { Skeleton } from "../../components/Skeleton";
import { useToasts } from "../../components/useToasts";
import type { Job } from "../../jobs/job";
import { JobCard } from "../../jobs/JobCard";
import { Page } from "../../layout/Page";
import { PageHeader } from "../../layout/PageHeader";
import { readPage, withPage } from "./pageNumber";

export function SavedJobsPage() {
  const { t } = useTranslation();
  return (
    <Page>
      <PageHeader title={t("navigation.saved")} />
      <SavedJobs />
    </Page>
  );
}

function SavedJobs() {
  const { t } = useTranslation();
  const [parameters, setParameters] = useSearchParams();
  const page = readPage(parameters);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { data, isPending, isRefetching, refetch } = useSavedJobs(page);
  const showPage = (next: number) => {
    setParameters(withPage(parameters, next));
    headingRef.current?.focus();
  };

  return (
    <section aria-labelledby="saved-title" className="grid gap-4">
      <h2 ref={headingRef} tabIndex={-1} id="saved-title" className="text-xl">
        <span role="status">{data && t("seeker.savedFound", { count: data.total })}</span>
        {!data && <span className="sr-only">{t("navigation.saved")}</span>}
      </h2>
      {isPending && <Skeleton lines={6} />}
      {!isPending && !data && <LoadFailed onRetry={() => void refetch()} />}
      {data?.jobs.length === 0 && (
        <EmptyState
          headingLevel={3}
          title={t("seeker.noSavedTitle")}
          text={t("seeker.noSavedText")}
          action={<ButtonLink to="/jobs">{t("seeker.findJobs")}</ButtonLink>}
        />
      )}
      {data && data.jobs.length > 0 && (
        <RefreshableList isRefreshing={isRefetching} onRefresh={() => void refetch()}>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.jobs.map((job) => (
              <SavedJob key={job.id} job={job} page={page} />
            ))}
          </ul>
          <div className="mt-6">
            <Pagination page={data.page} total={data.pages} onChange={showPage} />
          </div>
        </RefreshableList>
      )}
    </section>
  );
}

function SavedJob({ job, page }: { job: Job; page: number }) {
  const { t } = useTranslation();
  const { showToast } = useToasts();
  const { mutate, isPending } = useChangeSavedJob(page);
  const itemRef = useRef<HTMLLIElement>(null);
  const wasSaved = useRef(job.is_saved);
  const messageId = useId();

  useEffect(() => {
    if (wasSaved.current === job.is_saved) return;
    wasSaved.current = job.is_saved;
    itemRef.current?.querySelector<HTMLElement>("a, button")?.focus();
  }, [job.is_saved]);

  const change = () => {
    const isSaved = !job.is_saved;
    mutate(
      { job, isSaved },
      {
        onSuccess: () => {
          if (isSaved) showToast("success", t("job.saved", { title: job.title }));
        },
        onError: () => showToast("danger", t("formError.unexpected")),
      },
    );
  };

  return (
    <li ref={itemRef}>
      {job.is_saved ? (
        <JobCard job={job} onToggleSaved={change} />
      ) : (
        <Card>
          <p id={messageId}>{t("seeker.removed", { title: job.title })}</p>
          <div>
            <Button variant="secondary" aria-describedby={messageId} isLoading={isPending} onPress={change}>
              {t("seeker.undo")}
            </Button>
          </div>
        </Card>
      )}
    </li>
  );
}
