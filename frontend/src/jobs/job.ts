export const JOB_TYPES = ["full_time", "part_time", "remote", "hybrid", "internship", "contract"] as const;
export const ACCOMMODATIONS = [
  "wheelchair_access",
  "screen_reader_friendly_tools",
  "sign_language_support",
  "flexible_hours",
  "remote_option",
  "accessible_transport",
  "quiet_workspace",
  "assistive_technology_provided",
  "accessible_restroom",
] as const;

export type JobType = (typeof JOB_TYPES)[number];
export type Accommodation = (typeof ACCOMMODATIONS)[number];

export interface Job {
  id: number;
  title: string;
  description: string;
  city: string;
  salary: number;
  currency: string;
  posted_on: string;
  status: "Open" | "Closed" | "In Progress";
  disability_type: string | null;
  job_type: JobType | null;
  accommodations: Accommodation[];
  is_saved: boolean;
  has_applied: boolean;
}
