import type { Job } from "../jobs/job";
import { writeFilters, type JobFilters } from "../jobs/jobFilters";
import { request } from "./client";

interface JobPage {
  jobs: Job[];
  total: number;
  page: number;
  has_more: boolean;
  ignored: string[];
}

interface FilterOptions {
  cities: string[];
  disability_types: string[];
}

interface MapCity {
  name: string;
  places: number;
}

export function searchJobs(filters: JobFilters, page: number, signal: AbortSignal) {
  const parameters = writeFilters(filters);
  parameters.set("page", String(page));
  return request<JobPage>(`/api/jobs?${parameters}`, { signal });
}

export async function getFeaturedJobs() {
  return (await request<{ jobs: Job[] }>("/api/jobs/featured")).jobs;
}

export function getFilterOptions() {
  return request<FilterOptions>("/api/jobs/filters");
}

export async function getMapCities() {
  return (await request<{ cities: MapCity[] }>("/api/map/cities")).cities;
}

export function changeFavorite(jobId: number, isSaved: boolean) {
  return request(`/api/favorites/${jobId}`, { method: isSaved ? "PUT" : "DELETE" });
}
