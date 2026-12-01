import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApplicationStatus } from "../applications/applicationStatus";
import type { Job } from "../jobs/job";
import { request } from "./client";
import { changeFavorite } from "./jobs";

export interface SeekerApplication {
  job_id: number;
  applied_on: string;
  status: ApplicationStatus;
  job: Pick<Job, "title" | "city" | "salary" | "currency" | "status"> | null;
}

interface PageOf {
  total: number;
  page: number;
  pages: number;
}

interface ApplicationPage extends PageOf {
  applications: SeekerApplication[];
}

interface SavedJobPage extends PageOf {
  jobs: Job[];
}

interface Dashboard {
  applications: number;
  in_progress: number;
  saved_jobs: number;
  unread_notifications: number;
  latest_applications: SeekerApplication[];
}

interface Recommendations {
  jobs: Job[];
  city: string | null;
}

const APPLICATIONS_KEY = ["seeker", "applications"];

export function useSeekerDashboard() {
  return useQuery({
    queryKey: ["seeker", "dashboard"],
    queryFn: () => request<Dashboard>("/api/seeker/dashboard"),
  });
}

export function useRecommendedJobs() {
  return useQuery({
    queryKey: ["seeker", "recommended"],
    queryFn: () => request<Recommendations>("/api/seeker/recommended-jobs"),
  });
}

export function useApplications(status: string, page: number) {
  const parameters = new URLSearchParams({ page: String(page) });
  if (status) parameters.set("status", status);
  return useQuery({
    queryKey: [...APPLICATIONS_KEY, status, page],
    queryFn: ({ signal }) => request<ApplicationPage>(`/api/applications?${parameters}`, { signal }),
    refetchOnWindowFocus: false,
  });
}

export function useWithdraw() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (jobId: number) => request(`/api/applications/${jobId}/withdraw`, { method: "POST" }),
    onSuccess: (_, jobId) => {
      queryClient.setQueriesData<ApplicationPage>(
        { queryKey: APPLICATIONS_KEY },
        (data) =>
          data && {
            ...data,
            applications: data.applications.map((application) =>
              application.job_id === jobId ? { ...application, status: "withdrawn" } : application,
            ),
          },
      );
      void queryClient.invalidateQueries({ queryKey: ["seeker"], refetchType: "none" });
      void queryClient.invalidateQueries({ queryKey: ["jobs"], refetchType: "none" });
    },
    onError: () => queryClient.invalidateQueries({ queryKey: APPLICATIONS_KEY }),
  });
}

export function useSavedJobs(page: number) {
  return useQuery({
    queryKey: ["seeker", "saved", page],
    queryFn: ({ signal }) => request<SavedJobPage>(`/api/saved-jobs?page=${page}`, { signal }),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
  });
}

export function useChangeSavedJob(page: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ job, isSaved }: { job: Job; isSaved: boolean }) => changeFavorite(job.id, isSaved),
    onSuccess: (_, { job, isSaved }) => {
      queryClient.setQueryData<SavedJobPage>(["seeker", "saved", page], (data) => {
        if (!data?.jobs.some(({ id, is_saved }) => id === job.id && is_saved !== isSaved)) return data;
        return {
          ...data,
          total: data.total + (isSaved ? 1 : -1),
          jobs: data.jobs.map((other) => (other.id === job.id ? { ...other, is_saved: isSaved } : other)),
        };
      });
      void queryClient.invalidateQueries({ queryKey: ["seeker"], refetchType: "none" });
      void queryClient.invalidateQueries({ queryKey: ["jobs"], refetchType: "none" });
    },
  });
}
