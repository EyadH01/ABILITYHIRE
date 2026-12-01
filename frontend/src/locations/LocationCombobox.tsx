import { Check, ChevronDown } from "lucide-react";
import { useMemo } from "react";
import {
  Button,
  Collection,
  ComboBox,
  Header,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  Popover,
} from "react-aria-components";
import { useTranslation } from "react-i18next";
import { useLocations } from "../api/locations";
import { classNames } from "../components/classNames";
import { CONTROL_STYLES, RequirementNote } from "../components/FormField";
import { usePreferences } from "../preferences/usePreferences";
import { choiceOf, keyOf, locationSections, simplifyName, type LocationChoice } from "./locationChoice";

interface LocationComboboxProps {
  label: string;
  value: LocationChoice;
  hasGovernorates?: boolean;
  onChange: (value: LocationChoice) => void;
}

const ITEM_STYLES =
  "flex min-h-12 items-center gap-2 rounded-slab px-3 py-2 data-focused:bg-brand data-focused:text-on-brand";

export function LocationCombobox({ label, value, hasGovernorates = false, onChange }: LocationComboboxProps) {
  const { t } = useTranslation();
  const { language } = usePreferences();
  const { data: governorates = [] } = useLocations();
  const sections = useMemo(
    () =>
      locationSections(
        governorates,
        language,
        hasGovernorates ? (governorate) => t("location.allOf", { governorate }) : null,
      ),
    [governorates, language, hasGovernorates, t],
  );
  const searchTexts = useMemo(
    () =>
      new Map(sections.flatMap(({ options }) => options.map((option) => [option.label, option.searchText]))),
    [sections],
  );
  if (sections.length === 0) return null;

  return (
    <ComboBox
      key={language}
      menuTrigger="focus"
      allowsEmptyCollection
      defaultSelectedKey={keyOf(value)}
      defaultFilter={(text, input) => (searchTexts.get(text) ?? "").includes(simplifyName(input))}
      onSelectionChange={(key) => onChange(choiceOf(key === null ? null : String(key)))}
    >
      <Label className="mb-2 block font-semibold">
        {label}
        <RequirementNote />
      </Label>
      <span className="relative block">
        <Input className={classNames(CONTROL_STYLES, "pe-14")} />
        <Button
          aria-label={t("common.openList")}
          className="absolute inset-y-0 end-0 grid w-12 place-items-center rounded-slab"
        >
          <ChevronDown aria-hidden className="size-5" />
        </Button>
      </span>
      <Popover className="w-(--trigger-width) overflow-auto rounded-slab border-2 border-border bg-surface-raised text-text">
        <ListBox
          className="max-h-80 overflow-auto p-1 outline-none"
          items={sections}
          renderEmptyState={() => <p className="p-3">{t("common.noOptions")}</p>}
        >
          {(section) => (
            <ListBoxSection id={section.key}>
              <Header className="px-3 pt-3 pb-1 font-semibold text-text-muted">{section.label}</Header>
              <Collection items={section.options}>
                {(option) => (
                  <ListBoxItem id={option.key} textValue={option.label} className={ITEM_STYLES}>
                    {({ isSelected }) => (
                      <>
                        <Check
                          aria-hidden
                          className={classNames("size-5 shrink-0", !isSelected && "invisible")}
                        />
                        {option.label}
                      </>
                    )}
                  </ListBoxItem>
                )}
              </Collection>
            </ListBoxSection>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  );
}
