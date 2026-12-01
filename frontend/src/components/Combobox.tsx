import { Check, ChevronDown } from "lucide-react";
import {
  Button,
  ComboBox,
  FieldError,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Text,
} from "react-aria-components";
import { useTranslation } from "react-i18next";
import { classNames } from "./classNames";
import { CONTROL_STYLES, RequirementNote, type FieldTexts } from "./FormField";
import type { Option } from "./option";

interface ComboboxProps extends FieldTexts {
  name?: string;
  options: Option[];
  value: string | null;
  onChange: (value: string | null) => void;
}

export function Combobox({ label, hint, error, isRequired, name, options, value, onChange }: ComboboxProps) {
  const { t } = useTranslation();
  return (
    <ComboBox
      name={name}
      isRequired={isRequired}
      isInvalid={Boolean(error)}
      validationBehavior="aria"
      menuTrigger="input"
      allowsEmptyCollection
      defaultItems={options}
      selectedKey={value}
      onSelectionChange={(key) => onChange(key === null ? null : String(key))}
    >
      <Label className="mb-2 block font-semibold">
        {label}
        <RequirementNote isRequired={isRequired} />
      </Label>
      {hint && (
        <Text slot="description" className="mb-2 block text-text-muted">
          {hint}
        </Text>
      )}
      <span className="relative block">
        <Input className={classNames(CONTROL_STYLES, "pe-14")} />
        <Button
          aria-label={t("common.openList")}
          className="absolute inset-y-0 end-0 grid w-12 place-items-center rounded-slab"
        >
          <ChevronDown aria-hidden className="size-5" />
        </Button>
      </span>
      <FieldError className="mt-2 block font-medium text-danger">{error}</FieldError>
      <Popover className="w-(--trigger-width) overflow-auto rounded-slab border-2 border-border bg-surface-raised text-text">
        <ListBox
          className="max-h-80 overflow-auto p-1 outline-none"
          renderEmptyState={() => <p className="p-3">{t("common.noOptions")}</p>}
        >
          {(option: Option) => (
            <ListBoxItem
              id={option.value}
              textValue={option.label}
              className="flex min-h-12 items-center gap-2 rounded-slab px-3 py-2 data-focused:bg-brand data-focused:text-on-brand"
            >
              {({ isSelected }) => (
                <>
                  <Check aria-hidden className={classNames("size-5 shrink-0", !isSelected && "invisible")} />
                  {option.label}
                </>
              )}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  );
}
