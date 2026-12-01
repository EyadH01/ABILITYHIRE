import { useState, type ReactNode } from "react";
import { COLOR_FILTER_IDS } from "../accessibility/colorFilterIds";
import { ColorFilters } from "../accessibility/ColorFilters";
import { Logo, LogoMark } from "../brand/Logo";
import { PathScene } from "../brand/PathScene";
import { Breadcrumbs } from "../components/Breadcrumbs";
import { Button } from "../components/Button";
import { Checkbox } from "../components/Checkbox";
import { Combobox } from "../components/Combobox";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { EmptyState } from "../components/EmptyState";
import { ErrorSummary } from "../components/ErrorSummary";
import { JobCard } from "../components/JobCard";
import { Pagination } from "../components/Pagination";
import { PlaceCard } from "../components/PlaceCard";
import { RadioGroup } from "../components/RadioGroup";
import { RefreshableList } from "../components/RefreshableList";
import { Select } from "../components/Select";
import { SidePanel } from "../components/SidePanel";
import { Skeleton } from "../components/Skeleton";
import { StatusPill } from "../components/StatusPill";
import { Switch } from "../components/Switch";
import { Tabs } from "../components/Tabs";
import { TextArea } from "../components/TextArea";
import { TextField } from "../components/TextField";
import { STATUS_TONES } from "../components/statusTone";
import { useToasts } from "../components/useToasts";
import { usePageTitle } from "../layout/usePageTitle";
import { PLACE_CATEGORY_IDS } from "../places/placeCategories";
import { PlaceLegend } from "../places/PlaceLegend";
import { PlaceMarker } from "../places/PlaceMarker";
import { usePreferences } from "../preferences/usePreferences";
import { SAMPLE_CITIES, SAMPLE_JOBS, SAMPLE_PLACE, SWATCHES } from "./samples";

const THEMES = [
  { name: "Light", theme: "light", contrast: "normal" },
  { name: "Dark", theme: "dark", contrast: "normal" },
  { name: "Calm", theme: "calm", contrast: "normal" },
  { name: "Light, high contrast", theme: "light", contrast: "more" },
  { name: "Dark, high contrast", theme: "dark", contrast: "more" },
] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-6 border-t border-border-subtle more-contrast:border-t-2 pt-8">
      <h2 className="text-title">{title}</h2>
      {children}
    </section>
  );
}

function ThemeControls() {
  const { theme, contrast, language, setPreference, setLanguage } = usePreferences();
  return (
    <div className="flex flex-wrap gap-3">
      {THEMES.map((choice) => (
        <Button
          key={choice.name}
          variant={choice.theme === theme && choice.contrast === contrast ? "primary" : "secondary"}
          aria-pressed={choice.theme === theme && choice.contrast === contrast}
          onPress={() => {
            setPreference("theme", choice.theme);
            setPreference("contrast", choice.contrast);
          }}
        >
          {choice.name}
        </Button>
      ))}
      <Button variant="secondary" onPress={() => setLanguage(language === "en" ? "ar" : "en")}>
        {language === "en" ? "Right to left" : "Left to right"}
      </Button>
    </div>
  );
}

function Foundations() {
  return (
    <>
      <Section title="Identity">
        <div className="flex flex-wrap items-center gap-8">
          <Logo name="AbilityHire" />
          <LogoMark className="size-20 rounded-slab bg-logo text-on-logo" />
          <LogoMark className="size-20 text-text" />
        </div>
        <div className="overflow-hidden rounded-panel bg-band p-4">
          <PathScene title="Four people on a path of tactile paving" className="mx-auto w-full max-w-2xl" />
        </div>
      </Section>
      <Section title="Color">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {SWATCHES.map(({ name, style }) => (
            <li key={name}>
              <span aria-hidden className={`block h-16 rounded-slab border-2 border-border ${style}`} />
              {name}
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Type">
        <p className="text-display font-semibold">Work that fits</p>
        <p lang="ar" dir="rtl" className="text-display font-semibold">
          عمل يناسبك
        </p>
        <p className="text-title font-semibold">Title, عنوان</p>
        <p className="text-xl">Subtitle, عنوان فرعي</p>
        <p className="max-w-prose">
          Body text in Readex Pro. Its wide, open letters were drawn to make reading easier, in Latin and in
          Arabic.
        </p>
        <p lang="ar" dir="rtl" className="max-w-prose">
          نص عادي بخط ريدكس برو. صُممت حروفه الواسعة والمفتوحة لتسهيل القراءة بالعربية واللاتينية.
        </p>
        <p className="text-text-muted">Muted text, نص ثانوي</p>
      </Section>
      <Section title="Shapes">
        <div className="flex flex-wrap items-center gap-6">
          <span className="guide-path h-24 w-40">Guide: follow</span>
          <span className="flex items-center gap-3">
            <span aria-hidden className="slab-dots size-12 rounded-slab bg-guide text-on-guide" />
            Dots: stop and decide
          </span>
        </div>
      </Section>
    </>
  );
}

function ColorVisionSection() {
  const [filter, setFilter] = useState("none");
  return (
    <Section title="Categories and color vision">
      <ColorFilters />
      <div className="max-w-sm">
        <Select
          label="Show as seen with"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          options={["none", ...COLOR_FILTER_IDS].map((id) => ({
            value: id,
            label: id === "none" ? "Full color vision" : id,
          }))}
        />
      </div>
      <div
        data-testid="color-vision-sample"
        className="grid gap-6 bg-page p-4"
        style={{ filter: filter === "none" ? undefined : `url(#color-filter-${filter})` }}
      >
        <PlaceLegend />
        <div className="flex flex-wrap items-center gap-6">
          {PLACE_CATEGORY_IDS.map((category) => (
            <PlaceMarker key={category} category={category} isSelected className="size-10" />
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          {STATUS_TONES.map((tone) => (
            <StatusPill key={tone} tone={tone}>
              {tone}
            </StatusPill>
          ))}
        </div>
      </div>
    </Section>
  );
}

function FormComponents() {
  const [city, setCity] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>("seeker");
  const [isOn, setIsOn] = useState(true);
  const [showErrors, setShowErrors] = useState(false);
  return (
    <Section title="Forms">
      <div className="grid max-w-xl gap-6">
        {showErrors && (
          <ErrorSummary problems={[{ fieldId: "design-email", message: "Enter an email address" }]} />
        )}
        <TextField
          id="design-email"
          type="email"
          label="Email"
          hint="We only use it to sign you in"
          isRequired
          error={showErrors ? "Enter an email address" : undefined}
        />
        <TextArea label="Message" />
        <Select label="City" options={SAMPLE_CITIES} />
        <Combobox label="Find a city" options={SAMPLE_CITIES} value={city} onChange={setCity} />
        <RadioGroup
          label="I want to"
          name="design-role"
          isRequired
          value={role}
          onChange={setRole}
          options={[
            { value: "seeker", label: "Find a job" },
            { value: "publisher", label: "Post jobs" },
          ]}
        />
        <Checkbox label="Tell me about new jobs" hint="You can change this later" />
        <Switch label="Notifications" isOn={isOn} onChange={setIsOn} />
        <div>
          <Button variant="secondary" onPress={() => setShowErrors(!showErrors)}>
            {showErrors ? "Hide errors" : "Show errors"}
          </Button>
        </div>
      </div>
    </Section>
  );
}

function ActionComponents() {
  const { showToast } = useToasts();
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  return (
    <>
      <Section title="Buttons">
        <div className="flex flex-wrap gap-3">
          <Button>Apply</Button>
          <Button variant="secondary">Save</Button>
          <Button variant="ghost">Skip</Button>
          <Button variant="danger">Delete job</Button>
          <Button variant="link">Read more</Button>
          <Button isLoading>Sending</Button>
          <Button isDisabled>Not available</Button>
        </div>
      </Section>
      <Section title="Status">
        <div className="flex flex-wrap gap-3">
          {STATUS_TONES.map((tone) => (
            <StatusPill key={tone} tone={tone}>
              {tone}
            </StatusPill>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          {STATUS_TONES.map((tone) => (
            <Button key={tone} variant="secondary" onPress={() => showToast(tone, `A ${tone} message`)}>
              {`Show ${tone}`}
            </Button>
          ))}
        </div>
      </Section>
      <Section title="Panels and dialogs">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onPress={() => setIsPanelOpen(true)}>
            Open side panel
          </Button>
          <Button variant="secondary" onPress={() => setIsConfirmOpen(true)}>
            Open confirmation
          </Button>
        </div>
        <SidePanel title="Filters" isOpen={isPanelOpen} onOpenChange={setIsPanelOpen}>
          <TextField label="Keywords" />
        </SidePanel>
        <ConfirmDialog
          title="Delete this job?"
          message="People will no longer find it. You cannot undo this."
          confirmLabel="Delete job"
          isDangerous
          isOpen={isConfirmOpen}
          onConfirm={() => setIsConfirmOpen(false)}
          onCancel={() => setIsConfirmOpen(false)}
        />
      </Section>
    </>
  );
}

function ContentComponents() {
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const toggleSaved = (id: number) =>
    setSavedIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  return (
    <>
      <Section title="Cards">
        <RefreshableList isRefreshing={false} onRefresh={() => setSavedIds([])}>
          <div className="grid gap-4 md:grid-cols-2">
            {SAMPLE_JOBS.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                isSaved={savedIds.includes(job.id)}
                onToggleSaved={() => toggleSaved(job.id)}
              />
            ))}
            <PlaceCard place={SAMPLE_PLACE} />
          </div>
        </RefreshableList>
      </Section>
      <Section title="Table">
        <DataTable
          caption="Your jobs"
          rows={SAMPLE_JOBS}
          rowId={(job) => job.id}
          columns={[
            { id: "title", header: "Title", render: (job) => job.title, sortValue: (job) => job.title },
            { id: "city", header: "City", render: (job) => job.city },
            { id: "salary", header: "Salary", render: (job) => job.salary, sortValue: (job) => job.salary },
          ]}
        />
        <Pagination page={page} total={3} onChange={setPage} />
      </Section>
      <Section title="Navigation">
        <Breadcrumbs crumbs={[{ label: "Jobs", to: "/jobs" }]} current="Accessibility tester" />
        <Tabs
          label="Places"
          items={[
            { id: "list", label: "List", content: "The list view" },
            { id: "map", label: "Map", content: "The map view" },
          ]}
        />
      </Section>
      <Section title="Empty and loading">
        <EmptyState
          headingLevel={3}
          title="No saved jobs yet"
          text="Save a job to find it here later."
          action={<Button variant="secondary">Find a job</Button>}
        />
        <Skeleton />
      </Section>
    </>
  );
}

export default function DesignPage() {
  usePageTitle("Style guide");
  return (
    <div className="page-width grid gap-10 py-10">
      <div className="grid gap-4">
        <h1 tabIndex={-1} className="text-title">
          Style guide
        </h1>
        <ThemeControls />
      </div>
      <Foundations />
      <ColorVisionSection />
      <ActionComponents />
      <FormComponents />
      <ContentComponents />
    </div>
  );
}
