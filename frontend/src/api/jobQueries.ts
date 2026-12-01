import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Job } from "../jobs/job";
import { writeFilters, type JobFilters } from "../jobs/jobFilters";
import { changeFavorite, getFeaturedJobs, getFilterOptions, getMapCities, searchJobs } from "./jobs";

const FIVE_MINUTES = 5 * 60_000;

export function useFeaturedJobs() {
  return useQuery({ queryKey: ["jobs", "featured"], queryFn: getFeaturedJobs, staleTime: FIVE_MINUTES });
}

export function useMapCities() {
  return useQuery({ queryKey: ["mapCities"], queryFn: getMapCities, staleTime: FIVE_MINUTES });
}

export function useFilterOptions(isSignedIn: boolean) {
  return useQuery({
    queryKey: ["jobs", "filters"],
    queryFn: getFilterOptions,
    staleTime: FIVE_MINUTES,
    enabled: isSignedIn,
  });
}

export function useJobSearch(filters: JobFilters, isSignedIn: boolean) {
  return useInfiniteQuery({
    queryKey: ["jobs", "search", writeFilters(filters).toString()],
    queryFn: ({ pageParam, signal }) => searchJobs(filters, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.has_more ? last.page + 1 : undefined),
    enabled: isSignedIn,
  });
}

interface JobPages {
  pages: { jobs: Job[] }[];
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ job, isSaved }: { job: Job; isSaved: boolean }) => changeFavorite(job.id, isSaved),
    onSuccess: (_, { job, isSaved }) => {
      queryClient.setQueriesData<JobPages>(
        { queryKey: ["jobs", "search"] },
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              jobs: page.jobs.map((other) => (other.id === job.id ? { ...other, is_saved: isSaved } : other)),
            })),
          },
      );
    },
  });
}
