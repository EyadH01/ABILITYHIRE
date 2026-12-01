import { useTranslation } from "react-i18next";
import { RadioGroup } from "../components/RadioGroup";
import { Select } from "../components/Select";
import { SidePanel } from "../components/SidePanel";
import { Switch } from "../components/Switch";
import { TEXT_SIZES, THEMES } from "../preferences/preferences";
import { usePreferences } from "../preferences/usePreferences";
import { LanguageSwitch } from "./LanguageSwitch";

interface PreferencesPanelProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function PreferencesPanel({ isOpen, onOpenChange }: PreferencesPanelProps) {
  const { t } = useTranslation();
  const { theme, contrast, textSize, setPreference } = usePreferences();
  return (
    <SidePanel title={t("preferences.title")} isOpen={isOpen} onOpenChange={onOpenChange}>
      <div className="grid gap-6">
        <LanguageSwitch />
        <RadioGroup
          label={t("preferences.theme")}
          name="theme"
          isRequired
          options={THEMES.map((value) => ({
            value,
            label: t(`preferences.${value}`),
            hint: value === "calm" ? t("preferences.calmHint") : undefined,
          }))}
          value={theme}
          onChange={(value) => setPreference("theme", value)}
        />
        <Switch
          label={t("preferences.contrast")}
          hint={t("preferences.contrastHint")}
          isOn={contrast === "more"}
          onChange={(isOn) => setPreference("contrast", isOn ? "more" : "normal")}
        />
        <Select
          label={t("preferences.textSize")}
          isRequired
          value={textSize}
          onChange={(event) =>
            setPreference("textSize", TEXT_SIZES.find((size) => size === event.target.value) ?? "2")
          }
          options={TEXT_SIZES.map((size) => ({ value: size, label: t(`preferences.textSize${size}`) }))}
        />
      </div>
    </SidePanel>
  );
}
