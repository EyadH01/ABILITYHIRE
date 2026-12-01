import { ACCOMMODATIONS, JOB_TYPES, type Accommodation, type JobType } from "./job";

export interface JobFilters {
  keywords: string;
  city: string;
  governorate: string;
  minSalary: string;
  disabilityType: string;
  jobTypes: JobType[];
  accommodations: Accommodation[];
}

export function readFilters(parameters: URLSearchParams): JobFilters {
  return {
    keywords: parameters.get("keywords") ?? "",
    city: parameters.get("city") ?? parameters.get("location") ?? "",
    governorate: parameters.get("governorate") ?? "",
    minSalary: parameters.get("min_salary") ?? parameters.get("minSalary") ?? "",
    disabilityType: parameters.get("disability_type") ?? parameters.get("disabilityType") ?? "",
    jobTypes: JOB_TYPES.filter((type) => parameters.getAll("job_type").includes(type)),
    accommodations: ACCOMMODATIONS.filter((tag) => parameters.getAll("accommodation").includes(tag)),
  };
}

export function writeFilters(filters: JobFilters) {
  const parameters = new URLSearchParams();
  const texts = {
    keywords: filters.keywords,
    city: filters.city,
    governorate: filters.governorate,
    min_salary: filters.minSalary,
    disability_type: filters.disabilityType,
  };
  for (const [name, value] of Object.entries(texts)) if (value.trim()) parameters.set(name, value.trim());
  for (const type of filters.jobTypes) parameters.append("job_type", type);
  for (const tag of filters.accommodations) parameters.append("accommodation", tag);
  return parameters;
}

export function countFilters(filters: JobFilters) {
  return [...writeFilters(filters).keys()].filter((name) => name !== "keywords").length;
}
