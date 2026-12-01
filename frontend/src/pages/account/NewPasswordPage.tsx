import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router";
import { setPasswordWithCode, setPasswordWithLink, type NewPassword } from "../../api/account";
import { PasswordField } from "../../components/PasswordField";
import { useToasts } from "../../components/useToasts";
import { FormPage } from "../../forms/FormPage";
import { useFormProblems } from "../../forms/useFormProblems";

export function NewPasswordAfterCodePage() {
  const resetToken: unknown = useLocation().state?.resetToken;
  if (typeof resetToken !== "string") return <Navigate to="/forgot-password" replace />;
  return <NewPasswordForm save={(passwords) => setPasswordWithCode(resetToken, passwords)} />;
}

export function NewPasswordFromLinkPage() {
  const { token = "" } = useParams();
  return <NewPasswordForm save={(passwords) => setPasswordWithLink(token, passwords)} />;
}

function NewPasswordForm({ save }: { save: (passwords: NewPassword) => Promise<unknown> }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { showToast } = useToasts();
  const [passwords, setPasswords] = useState<NewPassword>({ password: "", repeatPassword: "" });
  const form = useFormProblems({
    password: t("newPassword.password"),
    repeatPassword: t("accountForm.repeatPassword"),
  });
  const change = useMutation({
    mutationFn: () => save(passwords),
    onMutate: form.clear,
    onSuccess: () => {
      showToast("success", t("newPassword.changed"));
      return navigate("/login", { replace: true });
    },
    onError: form.showError,
  });
  return (
    <FormPage
      title={t("newPassword.title")}
      introduction={t("newPassword.introduction")}
      submitLabel={t("newPassword.submit")}
      isSubmitting={change.isPending}
      formError={form.formError}
      problems={form.summary}
      onSubmit={() => change.mutate()}
      footer={
        <Link to="/forgot-password" className="inline-flex min-h-12 items-center">
          {t("newPassword.startAgain")}
        </Link>
      }
    >
      <PasswordField
        id="password"
        autoComplete="new-password"
        label={t("newPassword.password")}
        hint={t("accountForm.passwordHint")}
        isRequired
        value={passwords.password}
        error={form.messageFor("password")}
        onChange={(event) => setPasswords({ ...passwords, password: event.target.value })}
      />
      <PasswordField
        id="repeatPassword"
        autoComplete="new-password"
        label={t("accountForm.repeatPassword")}
        isRequired
        value={passwords.repeatPassword}
        error={form.messageFor("repeatPassword")}
        onChange={(event) => setPasswords({ ...passwords, repeatPassword: event.target.value })}
      />
    </FormPage>
  );
}
