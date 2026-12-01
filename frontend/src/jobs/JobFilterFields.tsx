import { useTranslation } from "react-i18next";
import { useFilterOptions } from "../api/jobQueries";
import { CheckboxGroup } from "../components/CheckboxGroup";
import { Select } from "../components/Select";
import { TextField } from "../components/TextField";
import { LocationCombobox } from "../locations/LocationCombobox";
import { ACCOMMODATIONS, JOB_TYPES } from "./job";
import type { JobFilters } from "./jobFilters";

interface JobFilterFieldsProps {
  filters: JobFilters;
  appliedLocation: string | null;
  salaryError?: string;
  onChange: (filters: JobFilters) => void;
}

function withSelected(options: string[], selected: string) {
  return !selected || options.includes(selected) ? options : [selected, ...options];
}

export function JobFilterFields({ filters, appliedLocation, salaryError, onChange }: JobFilterFieldsProps) {
  const { t } = useTranslation();
  const { data: options } = useFilterOptions(true);
  const choices = (values: string[], selected: string) => [
    { value: "", label: t("jobs.any") },
    ...withSelected(values, selected).map((value) => ({ value, label: value })),
  ];
  return (
    <div className="grid gap-6">
      <LocationCombobox
        key={appliedLocation}
        label={t("job.city")}
        hasGovernorates
        value={filters}
        onChange={(location) => onChange({ ...filters, ...location })}
      />
      <TextField
        id="min-salary"
        inputMode="numeric"
        dir="ltr"
        label={t("jobs.minSalary")}
        value={filters.minSalary}
        error={salaryError}
        onChange={(event) => onChange({ ...filters, minSalary: event.target.value })}
      />
      <CheckboxGroup
        label={t("job.type")}
        values={filters.jobTypes}
        options={JOB_TYPES.map((value) => ({ value, label: t(`jobType.${value}`) }))}
        onChange={(jobTypes) => onChange({ ...filters, jobTypes })}
      />
      <CheckboxGroup
        label={t("jobs.accommodations")}
        values={filters.accommodations}
        options={ACCOMMODATIONS.map((value) => ({ value, label: t(`accommodation.${value}`) }))}
        onChange={(accommodations) => onChange({ ...filters, accommodations })}
      />
      <Select
        label={t("job.welcomes")}
        value={filters.disabilityType}
        options={choices(options?.disability_types ?? [], filters.disabilityType)}
        onChange={(event) => onChange({ ...filters, disabilityType: event.target.value })}
      />
    </div>
  );
}
