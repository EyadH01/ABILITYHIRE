import type { Job } from "../components/JobCard";
import type { Place } from "../components/PlaceCard";

export const SAMPLE_JOBS: Job[] = [
  {
    id: 101,
    title: "Accessibility tester",
    city: "Amman",
    salary: 900,
    postedOn: "2026-11-20",
    status: "Open",
    disabilityType: "Visual impairment",
  },
  {
    id: 103,
    title: "مطوّر واجهات",
    city: "إربد",
    salary: 1200,
    postedOn: "2026-11-10",
    status: "Closed",
    disabilityType: "Hearing impairment",
  },
  {
    id: 104,
    title: "Customer support agent",
    city: "Zarqa",
    salary: 650,
    postedOn: "2026-11-05",
    status: "In Progress",
    disabilityType: "Other",
  },
];

export const SAMPLE_PLACE: Place = {
  id: 1,
  name: "Example rehabilitation center",
  category: "Rehabilitation centers",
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
