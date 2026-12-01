import { Accessibility, ArrowUpDown, CircleParking, Toilet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useFeaturedJobs, useMapCities } from "../api/jobQueries";
import { PathScene } from "../brand/PathScene";
import { ButtonLink } from "../components/ButtonLink";
import { buttonStyles } from "../components/buttonStyles";
import { Skeleton } from "../components/Skeleton";
import { JobCard } from "../jobs/JobCard";
import { usePageTitle } from "../layout/usePageTitle";

const STEPS = [
  { title: "home.step1Title", text: "home.step1Text" },
  { title: "home.step2Title", text: "home.step2Text" },
  { title: "home.step3Title", text: "home.step3Text" },
] as const;

const PLACE_FEATURES = [
  { label: "home.ramps", icon: Accessibility },
  { label: "home.elevators", icon: ArrowUpDown },
  { label: "home.toilets", icon: Toilet },
  { label: "home.parking", icon: CircleParking },
] as const;

function FeaturedJobs() {
  const { t } = useTranslation();
  const { data: jobs, isPending } = useFeaturedJobs();
  if (!isPending && !jobs?.length) return null;
  return (
    <section aria-labelledby="featured-title" className="page-width pt-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="featured-title" className="text-title">
          {t("home.featuredTitle")}
        </h2>
        <Link to="/jobs" className="inline-flex min-h-12 items-center">
          {t("home.allJobs")}
        </Link>
      </div>
      {isPending ? (
        <Skeleton lines={4} />
      ) : (
        <ul className="mt-6 grid gap-4 lg:grid-cols-3">
          {jobs?.map((job) => (
            <li key={job.id}>
              <JobCard job={job} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CityLinks() {
  const { t, i18n } = useTranslation();
  const { data: cities } = useMapCities();
  if (!cities?.length) return null;
  return (
    <section aria-labelledby="cities-title" className="bg-surface pb-14">
      <div className="page-width">
        <h2 id="cities-title" className="text-xl">
          {t("home.citiesTitle")}
        </h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {cities.map(({ name, places }) => (
            <li key={name}>
              <Link
                to={`/map?city=${encodeURIComponent(name)}`}
                className="grid h-full min-h-20 content-center rounded-slab border border-border-subtle bg-surface-raised p-3 more-contrast:border-2"
              >
                <span className="font-semibold">
                  {i18n.exists(`city.${name}`) ? t(`city.${name}` as "city.Amman") : name}
                </span>{" "}
                <span className="text-text-muted">{t("home.cityPlaces", { count: places })}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HomePage() {
  const { t } = useTranslation();
  usePageTitle(t("home.pageTitle"));
  return (
    <>
      <section className="on-band overflow-hidden bg-band text-on-band">
        <div className="page-width grid items-end gap-6 pt-10 lg:grid-cols-[1fr_1.15fr] lg:pt-12">
          <div className="self-center lg:pb-36">
            <h1 tabIndex={-1} className="text-display">
              {t("home.title")}
            </h1>
            <p className="mt-5 max-w-prose text-lg">{t("home.introduction")}</p>
            <div className="mt-8">
              <ButtonLink to="/jobs" variant="onBand">
                {t("home.findJobs")}
              </ButtonLink>
            </div>
          </div>
          <PathScene title={t("home.sceneAlt")} className="w-full pb-6" />
        </div>
      </section>

      <FeaturedJobs />

      <section aria-labelledby="path-title" className="page-width pt-16">
        <h2 id="path-title" className="text-title">
          {t("home.pathTitle")}
        </h2>
        <ol className="mt-8 grid gap-10 guide-path lg:ps-0 lg:before:hidden lg:grid-cols-3 lg:gap-0">
          {STEPS.map(({ title, text }, index) => (
            <li key={title} className="relative lg:pe-10">
              <div aria-hidden className="relative hidden items-center lg:mb-6 lg:flex">
                <span className="slab-dots size-12 shrink-0 rounded-slab bg-guide text-on-guide" />
                {index < STEPS.length - 1 && (
                  <span className="guide-strip ms-3 -me-7 h-7 grow rounded-slab" />
                )}
              </div>
              <span
                aria-hidden
                className="slab-dots absolute -start-12 top-0 size-9 rounded-slab bg-guide text-on-guide lg:hidden"
              />
              <h3 className="text-xl">{t(title)}</h3>
              <p className="mt-1 max-w-prose">{t(text)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="map-title" className="mt-20 bg-surface">
        <div className="page-width grid gap-8 py-14 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 id="map-title" className="text-title">
              {t("home.mapTitle")}
            </h2>
            <p className="mt-3 mb-6 max-w-prose">{t("home.mapText")}</p>
            <ButtonLink to="/map" variant="secondary">
              {t("home.openMap")}
            </ButtonLink>
          </div>
          <ul className="grid grid-cols-2 gap-3">
            {PLACE_FEATURES.map(({ label, icon: Icon }) => (
              <li
                key={label}
                className="flex flex-col gap-3 rounded-slab border border-border-subtle more-contrast:border-2 bg-surface-raised p-4 sm:flex-row sm:items-center"
              >
                <span
                  aria-hidden
                  className="grid size-12 shrink-0 place-items-center rounded-slab bg-guide text-on-guide"
                >
                  <Icon className="size-7" />
                </span>
                <span className="font-semibold">{t(label)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CityLinks />

      <section aria-labelledby="employers-title" className="page-width pt-14">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <h2 id="employers-title" className="text-title">
              {t("home.employersTitle")}
            </h2>
            <p className="mt-3 max-w-prose">{t("home.employersText")}</p>
          </div>
          <a href="/postjobs" className={buttonStyles("secondary")}>
            {t("home.postJob")}
          </a>
        </div>
      </section>
    </>
  );
}
