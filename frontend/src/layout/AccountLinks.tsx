import { useTranslation } from "react-i18next";
import { useCurrentUser, useLogOut } from "../api/queries";
import { Button } from "../components/Button";
import { buttonStyles } from "../components/buttonStyles";

export function AccountLinks() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const logOut = useLogOut();
  if (user) {
    return (
      <Button variant="secondary" isLoading={logOut.isPending} onPress={() => logOut.mutate()}>
        {t("navigation.signOut")}
      </Button>
    );
  }
  return (
    <a href="/login" className={buttonStyles("secondary")}>
      {t("navigation.signIn")}
    </a>
  );
}
