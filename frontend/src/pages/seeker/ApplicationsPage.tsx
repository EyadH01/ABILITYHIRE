import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { ApiError } from "../../api/client";
import { useApplications, useWithdraw, type SeekerApplication } from "../../api/seeker";
import { APPLICATION_STATUSES, canWithdraw } from "../../applications/applicationStatus";
import { Button } from "../../components/Button";
import { ButtonLink } from "../../components/ButtonLink";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { EmptyState } from "../../components/EmptyState";
import { LoadFailed } from "../../components/LoadFailed";
import { Pagination } from "../../components/Pagination";
import { RefreshableList } from "../../components/RefreshableList";
import { Select } from "../../components/Select";
import { Skeleton } from "../../components/Skeleton";
import { useToasts } from "../../components/useToasts";
import { Page } from "../../layout/Page";
import { PageHeader } from "../../layout/PageHeader";
import { ApplicationCard } from "./ApplicationCard";
import { IN_PROGRESS, readApplicationFilter } from "./applicationFilter";
import { readPage, withPage } from "./pageNumber";

const FINAL_TEXTS = {
  hired: "seeker.finalHired",
  not_selected: "seeker.finalNotSelected",
  withdrawn: "seeker.finalWithdrawn",
} as const;

export function ApplicationsPage() {
  const { t } = useTranslation();
  const [parameters] = useSearchParams();
  const filter = readApplicationFilter(parameters);
  return (
    <Page>
      <PageHeader title={t("navigation.applications")} />
      <StatusFilter key={filter} filter={filter} />
      <ApplicationResults filter={filter} />
    </Page>
  );
}

function StatusFilter({ filter }: { filter: string }) {
  const { t } = useTranslation();
  const [, setParameters] = useSearchParams();
  const [draft, setDraft] = useState(filter);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setParameters(draft ? { status: draft } : {});
  };

  return (
    <form onSubmit={submit} aria-label={t("seeker.filterTitle")} className="flex flex-wrap items-end gap-3">
      <div className="grow basis-64 sm:max-w-sm">
        <Select
          id="application-status"
          label={t("seeker.filterStatus")}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          options={[
            { value: "", label: t("seeker.allStatuses") },
            { value: IN_PROGRESS, label: t("seeker.inProgress") },
            ...APPLICATION_STATUSES.map((status) => ({
              value: status,
              label: t(`applicationStatus.${status}`),
            })),
          ]}
        />
      </div>
      <Button type="submit" variant="secondary">
        {t("seeker.showResults")}
      </Button>
    </form>
  );
}

function ApplicationResults({ filter }: { filter: string }) {
  const { t } = useTranslation();
  const [parameters, setParameters] = useSearchParams();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { data, isPending, isRefetching, refetch } = useApplications(filter, readPage(parameters));

  const showPage = (page: number) => {
    setParameters(withPage(parameters, page));
    headingRef.current?.focus();
  };

  return (
    <section aria-labelledby="applications-title" className="grid gap-4">
      <h2 ref={headingRef} tabIndex={-1} id="applications-title" className="text-xl">
        <span role="status">{data && t("seeker.found", { count: data.total })}</span>
        {!data && <span className="sr-only">{t("seeker.results")}</span>}
      </h2>
      {isPending && <Skeleton lines={6} />}
      {!isPending && !data && <LoadFailed onRetry={() => void refetch()} />}
      {data?.total === 0 && (
        <EmptyState
          headingLevel={3}
          title={t(filter ? "seeker.noMatchTitle" : "seeker.noApplicationsTitle")}
          text={t(filter ? "seeker.noMatchText" : "seeker.noApplicationsText")}
          action={
            <ButtonLink variant={filter ? "secondary" : "primary"} to={filter ? "/applications" : "/jobs"}>
              {t(filter ? "seeker.showAll" : "seeker.findJobs")}
            </ButtonLink>
          }
        />
      )}
      {data && data.total > 0 && (
        <RefreshableList isRefreshing={isRefetching} onRefresh={() => void refetch()}>
          <ApplicationList applications={data.applications} />
          <div className="mt-6">
            <Pagination page={data.page} total={data.pages} onChange={showPage} />
          </div>
        </RefreshableList>
      )}
    </section>
  );
}

function ApplicationList({ applications }: { applications: SeekerApplication[] }) {
  const { t } = useTranslation();
  const { showToast } = useToasts();
  const { mutate, isPending } = useWithdraw();
  const [asked, setAsked] = useState<SeekerApplication | null>(null);
  const [answeredId, setAnsweredId] = useState<number | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (answeredId === null) return;
    const frame = requestAnimationFrame(() => {
      listRef.current?.querySelector<HTMLElement>(`[data-job="${answeredId}"] a`)?.focus();
      setAnsweredId(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [answeredId]);

  const title = asked?.job?.title ?? "";
  const withdraw = () => {
    if (!asked) return;
    mutate(asked.job_id, {
      onSuccess: () => showToast("success", t("seeker.withdrawn", { title })),
      onError: (error) => showToast("danger", t(withdrawProblem(error))),
      onSettled: () => {
        setAsked(null);
        setAnsweredId(asked.job_id);
      },
    });
  };

  return (
    <>
      <ul ref={listRef} className="grid gap-4 xl:grid-cols-2">
        {applications.map((application) => (
          <li key={application.job_id} data-job={application.job_id}>
            <ApplicationCard application={application}>
              <WithdrawAction application={application} onAsk={() => setAsked(application)} />
            </ApplicationCard>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        title={t("seeker.withdrawTitle")}
        message={t("seeker.withdrawMessage", { title })}
        confirmLabel={t("seeker.withdraw")}
        isDangerous
        isLoading={isPending}
        isOpen={asked !== null}
        onConfirm={withdraw}
        onCancel={() => setAsked(null)}
      />
    </>
  );
}

function withdrawProblem(error: Error) {
  const code = error instanceof ApiError ? error.code : "";
  if (code === "application_final" || code === "application_not_found")
    return `seeker.error.${code}` as const;
  return "formError.unexpected";
}

function WithdrawAction({ application, onAsk }: { application: SeekerApplication; onAsk: () => void }) {
  const { t } = useTranslation();
  const { job, status } = application;
  if (!canWithdraw(status))
    return <p className="text-text-muted">{t(FINAL_TEXTS[status as keyof typeof FINAL_TEXTS])}</p>;
  if (!job) return null;
  return (
    <div>
      <Button variant="secondary" aria-label={t("seeker.withdrawFrom", { title: job.title })} onPress={onAsk}>
        {t("seeker.withdraw")}
      </Button>
    </div>
  );
}
