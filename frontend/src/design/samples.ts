import type { Job } from "../jobs/job";
import type { Place } from "../components/PlaceCard";

export const SAMPLE_JOBS: Job[] = [
  {
    id: 101,
    title: "Accessibility tester",
    city: "Amman",
    salary: 900,
    currency: "JOD",
    posted_on: "2026-11-20",
    status: "Open",
    disability_type: "Visual impairment",
    description: "",
    job_type: "remote",
    accommodations: ["screen_reader_friendly_tools", "flexible_hours"],
    is_saved: false,
    has_applied: false,
  },
  {
    id: 103,
    title: "مطوّر واجهات",
    city: "إربد",
    salary: 1200,
    currency: "JOD",
    posted_on: "2026-11-10",
    status: "Closed",
    disability_type: "Hearing impairment",
    description: "",
    job_type: "full_time",
    accommodations: ["sign_language_support"],
    is_saved: false,
    has_applied: false,
  },
  {
    id: 104,
    title: "Customer support agent",
    city: "Zarqa",
    salary: 650,
    currency: "JOD",
    posted_on: "2026-11-05",
    status: "In Progress",
    disability_type: "Other",
    description: "",
    job_type: null,
    accommodations: [],
    is_saved: false,
    has_applied: false,
  },
];

export const SAMPLE_PLACE: Place = {
  id: 1,
  name: "Example rehabilitation center",
  category: "rehabilitation_centers",
  features: ["Wheelchair ramp", "Elevator", "Accessible toilet"],
  address: "Example street, Amman",
  phoneNumber: "0790000000",
  latitude: 31.95,
  longitude: 35.91,
  distanceMeters: 1240,
};

export const SAMPLE_CITIES = ["Amman", "Irbid", "Zarqa", "Madaba", "Ma'an", "Jerash"].map((city) => ({
  value: city,
  label: city,
}));

export const SWATCHES = [
  { name: "Brand", style: "bg-brand" },
  { name: "Band", style: "bg-band" },
  { name: "Logo", style: "bg-logo" },
  { name: "Subtle border", style: "bg-border-subtle" },
  { name: "Guide", style: "bg-guide" },
  { name: "Page", style: "bg-page" },
  { name: "Surface", style: "bg-surface" },
  { name: "Text", style: "bg-text" },
  { name: "Muted text", style: "bg-text-muted" },
  { name: "Border", style: "bg-border" },
  { name: "Success", style: "bg-success" },
  { name: "Info", style: "bg-info" },
  { name: "Warning", style: "bg-warning" },
  { name: "Danger", style: "bg-danger" },
];
