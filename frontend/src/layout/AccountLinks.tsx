import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";
import { useCurrentUser, useLogOut } from "../api/queries";
import { Button } from "../components/Button";
import { ButtonLink } from "../components/ButtonLink";

export function AccountLinks() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const { pathname, search } = useLocation();
  const logOut = useLogOut();
  if (user) {
    return (
      <Button variant="secondary" isLoading={logOut.isPending} onPress={() => logOut.mutate()}>
        {t("navigation.signOut")}
      </Button>
    );
  }
  return (
    <ButtonLink
      to={pathname === "/login" ? "/login" : `/login?next=${encodeURIComponent(pathname + search)}`}
      variant="secondary"
    >
      {t("navigation.signIn")}
    </ButtonLink>
  );
}
