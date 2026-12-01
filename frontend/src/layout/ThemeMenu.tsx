import { Check, Leaf, Moon, Sun } from "lucide-react";
import { Button, Menu, MenuItem, MenuTrigger, Popover } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { classNames } from "../components/classNames";
import { THEMES, type Theme } from "../preferences/preferences";
import { usePreferences } from "../preferences/usePreferences";

const THEME_ICONS = { light: Sun, dark: Moon, calm: Leaf };

export function ThemeMenu() {
  const { t } = useTranslation();
  const { theme, setPreference } = usePreferences();
  const CurrentIcon = THEME_ICONS[theme];

  const choose = (key: Theme | undefined) => {
    if (key) setPreference("theme", key);
  };

  return (
    <MenuTrigger>
      <Button
        aria-label={t("preferences.themeButton", { theme: t(`preferences.${theme}`) })}
        className="grid size-12 place-items-center rounded-bar text-text hover:bg-surface"
      >
        <CurrentIcon aria-hidden className="size-6" />
      </Button>
      <Popover className="rounded-slab border-2 border-border bg-surface-raised text-text">
        <Menu
          aria-label={t("preferences.theme")}
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[theme]}
          onSelectionChange={(keys) => choose(THEMES.find((key) => keys !== "all" && keys.has(key)))}
          className="min-w-48 p-1 outline-none"
        >
          {THEMES.map((key) => {
            const Icon = THEME_ICONS[key];
            return (
              <MenuItem
                key={key}
                id={key}
                textValue={t(`preferences.${key}`)}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-slab px-3 data-focused:bg-brand data-focused:text-on-brand"
              >
                {({ isSelected }) => (
                  <>
                    <Icon aria-hidden className="size-5" />
                    <span className="grow">{t(`preferences.${key}`)}</span>
                    <Check aria-hidden className={classNames("size-5", !isSelected && "invisible")} />
                  </>
                )}
              </MenuItem>
            );
          })}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
}
