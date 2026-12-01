import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { logIn } from "../../api/auth";
import { PasswordField } from "../../components/PasswordField";
import { TextField } from "../../components/TextField";
import { FormPage } from "../../forms/FormPage";
import { useFormProblems, type FieldProblems } from "../../forms/useFormProblems";
import { useFinishSignIn } from "./useFinishSignIn";

const PAGE_LINK = "inline-flex min-h-12 items-center";

export function SignInPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const finishSignIn = useFinishSignIn();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const form = useFormProblems({ email: t("accountForm.email"), password: t("accountForm.password") });
  const returnPath = searchParams.get("next");
  const signIn = useMutation({
    mutationFn: () => logIn(email.trim(), password),
    onSuccess: (user) => finishSignIn(user, returnPath),
    onError: form.showError,
  });

  const submit = () => {
    const problems: FieldProblems = {};
    if (!email.trim()) problems.email = "required";
    if (!password) problems.password = "required";
    form.clear();
    form.setProblems(problems);
    if (Object.keys(problems).length === 0) signIn.mutate();
  };

  return (
    <FormPage
      title={t("signIn.title")}
      submitLabel={t("signIn.submit")}
      isSubmitting={signIn.isPending}
      formError={form.formError}
      problems={form.summary}
      onSubmit={submit}
      footer={
        <p className="flex flex-wrap gap-x-6">
          <Link to="/forgot-password" className={PAGE_LINK}>
            {t("signIn.forgot")}
          </Link>
          <Link to="/signup" className={PAGE_LINK}>
            {t("navigation.signUp")}
          </Link>
        </p>
      }
    >
      <TextField
        id="email"
        type="email"
        dir="ltr"
        autoComplete="username"
        label={t("accountForm.email")}
        isRequired
        value={email}
        error={form.messageFor("email")}
        onChange={(event) => setEmail(event.target.value)}
      />
      <PasswordField
        id="password"
        autoComplete="current-password"
        label={t("accountForm.password")}
        isRequired
        value={password}
        error={form.messageFor("password")}
        onChange={(event) => setPassword(event.target.value)}
      />
    </FormPage>
  );
}
