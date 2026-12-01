import { Search, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { useJobSearch } from "../../api/jobQueries";
import { useCurrentUser } from "../../api/queries";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { LoadFailed } from "../../components/LoadFailed";
import { RefreshableList } from "../../components/RefreshableList";
import { SidePanel } from "../../components/SidePanel";
import { Skeleton } from "../../components/Skeleton";
import { TextField } from "../../components/TextField";
import type { Job } from "../../jobs/job";
import { JobCard } from "../../jobs/JobCard";
import { JobFilterFields } from "../../jobs/JobFilterFields";
import { countFilters, readFilters, writeFilters, type JobFilters } from "../../jobs/jobFilters";
import { usePageTitle } from "../../layout/usePageTitle";
import { SAVE_PARAMETER, useSaveJob } from "../../jobs/useSaveJob";
import { keyOf } from "../../locations/locationChoice";

const NO_FILTERS = readFilters(new URLSearchParams());

export function JobsPage() {
  const { t } = useTranslation();
  usePageTitle(t("navigation.findJobs"));
  return (
    <div className="page-width grid gap-6 py-8">
      <h1 tabIndex={-1} className="text-title">
        {t("jobs.title")}
      </h1>
      <JobSearch />
    </div>
  );
}

function JobSearch() {
  const { t } = useTranslation();
  const [parameters, setParameters] = useSearchParams();
  const filters = readFilters(parameters);
  const address = writeFilters(filters).toString();
  const [draft, setDraft] = useState(filters);
  const [draftAddress, setDraftAddress] = useState(address);
  if (draftAddress !== address) {
    setDraftAddress(address);
    setDraft(filters);
  }
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const search = useJobSearch(filters);
  const isSalaryIgnored = search.data?.pages[0]?.ignored.includes("min_salary");
  const filterCount = countFilters(filters);

  const apply = (next: JobFilters) => {
    setParameters(writeFilters(next));
    setIsPanelOpen(false);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    apply(draft);
  };
  const fields = (
    <JobFilterFields
      appliedLocation={keyOf(filters)}
      filters={draft}
      salaryError={isSalaryIgnored ? t("jobs.salaryError") : undefined}
      onChange={setDraft}
    />
  );
  const clearButton = (
    <Button variant="ghost" onPress={() => apply({ ...NO_FILTERS, keywords: filters.keywords })}>
      {t("jobs.clearFilters")}
    </Button>
  );

  return (
    <>
      <form role="search" onSubmit={submit} className="flex flex-wrap items-end gap-3">
        <div className="grow basis-64">
          <TextField
            id="keywords"
            type="search"
            label={t("jobs.keywords")}
            value={draft.keywords}
            onChange={(event) => setDraft({ ...draft, keywords: event.target.value })}
          />
        </div>
        <Button type="submit" icon={<Search className="size-5" />}>
          {t("jobs.search")}
        </Button>
        <div className="lg:hidden">
          <Button
            variant="secondary"
            icon={<SlidersHorizontal className="size-5" />}
            onPress={() => setIsPanelOpen(true)}
          >
            {t("jobs.filters", { count: filterCount })}
          </Button>
        </div>
      </form>
      <SidePanel title={t("jobs.filterTitle")} isOpen={isPanelOpen} onOpenChange={setIsPanelOpen}>
        <form onSubmit={submit} className="grid gap-6">
          {fields}
          <div className="flex flex-wrap gap-3">
            <Button type="submit">{t("jobs.showResults")}</Button>
            {clearButton}
          </div>
        </form>
      </SidePanel>
      <div className="grid items-start gap-8 lg:grid-cols-[17rem_1fr]">
        <form onSubmit={submit} aria-label={t("jobs.filterTitle")} className="hidden gap-6 lg:grid">
          {fields}
          <Button type="submit" variant="secondary">
            {t("jobs.showResults")}
          </Button>
          {clearButton}
        </form>
        <JobResults search={search} onClear={() => apply(NO_FILTERS)} />
      </div>
    </>
  );
}

function useSaveAfterSignIn(jobs: Job[]) {
  const [parameters, setParameters] = useSearchParams();
  const { data: user } = useCurrentUser();
  const { change } = useSaveJob();
  const handledId = useRef<string | null>(null);
  const jobId = parameters.get(SAVE_PARAMETER);
  const job = jobs.find(({ id }) => String(id) === jobId);

  useEffect(() => {
    if (!user || !job || handledId.current === jobId) return;
    handledId.current = jobId;
    if (!job.is_saved) change(job, true);
    setParameters(
      (current) => {
        current.delete(SAVE_PARAMETER);
        return current;
      },
      { replace: true },
    );
  }, [user, job, jobId, change, setParameters]);
}

function JobResults({ search, onClear }: { search: ReturnType<typeof useJobSearch>; onClear: () => void }) {
  const { t } = useTranslation();
  const { toggle } = useSaveJob();
  const jobs = search.data?.pages.flatMap((page) => page.jobs) ?? [];
  const total = search.data?.pages[0]?.total ?? 0;

  useSaveAfterSignIn(jobs);

  return (
    <section aria-labelledby="results-title" className="grid gap-4">
      <h2 id="results-title" className="text-xl">
        <span role="status">{search.isSuccess && t("jobs.found", { count: total })}</span>
        {!search.isSuccess && <span className="sr-only">{t("jobs.results")}</span>}
      </h2>
      {search.isPending && <Skeleton lines={6} />}
      {search.isError && <LoadFailed onRetry={() => void search.refetch()} />}
      {search.isSuccess && total === 0 && (
        <EmptyState
          headingLevel={3}
          title={t("jobs.emptyTitle")}
          text={t("jobs.emptyText")}
          action={
            <Button variant="secondary" onPress={onClear}>
              {t("jobs.clearFilters")}
            </Button>
          }
        />
      )}
      {jobs.length > 0 && (
        <RefreshableList
          isRefreshing={search.isRefetching && !search.isFetchingNextPage}
          onRefresh={() => void search.refetch()}
        >
          <ul className="grid gap-4 xl:grid-cols-2">
            {jobs.map((job) => (
              <li key={job.id}>
                <JobCard job={job} onToggleSaved={() => toggle(job)} />
              </li>
            ))}
          </ul>
          {search.hasNextPage && (
            <div className="mt-6">
              <Button
                variant="secondary"
                isLoading={search.isFetchingNextPage}
                onPress={() => void search.fetchNextPage()}
              >
                {t("jobs.loadMore")}
              </Button>
            </div>
          )}
        </RefreshableList>
      )}
    </section>
  );
}
