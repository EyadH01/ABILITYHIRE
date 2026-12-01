import { useTranslation } from "react-i18next";
import { Logo } from "../brand/Logo";

const FOOTER_LINK = "inline-flex min-h-12 min-w-12 items-center justify-center text-on-band";

export function Footer() {
  const { t } = useTranslation();
  return (
    <footer
      aria-label={t("navigation.footer")}
      className="mt-16 on-band border-t border-border-subtle more-contrast:border-t-0 bg-band pb-[calc(5rem+env(safe-area-inset-bottom))] text-on-band lg:pb-0"
    >
      <div className="page-width flex flex-wrap items-center justify-between gap-x-10 gap-y-4 py-8">
        <div>
          <Logo name={t("app.name")} />
          <p className="mt-2">{t("footer.line")}</p>
        </div>
        <ul className="flex flex-wrap gap-x-6">
          <li>
            <a href="/about" className={FOOTER_LINK}>
              {t("navigation.about")}
            </a>
          </li>
          <li>
            <a href="/help" className={FOOTER_LINK}>
              {t("navigation.help")}
            </a>
          </li>
          <li>
            <a href="mailto:support@abilityhire.com" className={FOOTER_LINK}>
              {t("footer.contact")}
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
