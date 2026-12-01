import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { startSignUp, type SignUpValues } from "../../api/account";
import { PasswordField } from "../../components/PasswordField";
import { RadioGroup } from "../../components/RadioGroup";
import { TextField } from "../../components/TextField";
import { FormPage } from "../../forms/FormPage";
import { useFormProblems } from "../../forms/useFormProblems";

const EMPTY_VALUES: SignUpValues = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  repeatPassword: "",
  role: null,
};

export function SignUpPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [values, setValues] = useState(EMPTY_VALUES);
  const form = useFormProblems({
    firstName: t("accountForm.firstName"),
    lastName: t("accountForm.lastName"),
    email: t("accountForm.email"),
    password: t("accountForm.password"),
    repeatPassword: t("accountForm.repeatPassword"),
    role: t("signUp.role"),
  });
  const start = useMutation({
    mutationFn: () => startSignUp(values),
    onMutate: form.clear,
    onSuccess: ({ signup_token, role }) =>
      navigate(role === "seeker" ? "/seekerinfo" : "/publisherinfo", {
        state: { signupToken: signup_token },
      }),
    onError: form.showError,
  });

  const field = (name: "firstName" | "lastName" | "email" | "password" | "repeatPassword") => ({
    id: name,
    label: t(`accountForm.${name}`),
    isRequired: true,
    value: values[name],
    error: form.messageFor(name),
    onChange: (event: { target: { value: string } }) => setValues({ ...values, [name]: event.target.value }),
  });

  return (
    <FormPage
      title={t("signUp.title")}
      introduction={t("signUp.introduction")}
      submitLabel={t("signUp.continue")}
      isSubmitting={start.isPending}
      formError={form.formError}
      problems={form.summary}
      onSubmit={() => start.mutate()}
      footer={
        <p>
          {t("signUp.haveAccount")}{" "}
          <Link to="/login" className="inline-flex min-h-12 items-center">
            {t("navigation.signIn")}
          </Link>
        </p>
      }
    >
      <div id="role" tabIndex={-1}>
        <RadioGroup
          name="role"
          label={t("signUp.role")}
          isRequired
          value={values.role}
          error={form.messageFor("role")}
          onChange={(role) => setValues({ ...values, role })}
          options={[
            { value: "seeker", label: t("signUp.seeker") },
            { value: "publisher", label: t("signUp.publisher") },
          ]}
        />
      </div>
      <TextField {...field("firstName")} autoComplete="given-name" />
      <TextField {...field("lastName")} autoComplete="family-name" />
      <TextField {...field("email")} type="email" dir="ltr" autoComplete="email" />
      <PasswordField
        {...field("password")}
        hint={t("accountForm.passwordHint")}
        autoComplete="new-password"
      />
      <PasswordField {...field("repeatPassword")} autoComplete="new-password" />
    </FormPage>
  );
}
