import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { requestResetCode } from "../../api/account";
import { TextField } from "../../components/TextField";
import { FormPage } from "../../forms/FormPage";
import { useFormProblems } from "../../forms/useFormProblems";

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const form = useFormProblems({ identifier: t("accountForm.email") });
  const send = useMutation({
    mutationFn: () => requestResetCode(identifier),
    onMutate: form.clear,
    onSuccess: ({ reset_token }) => navigate("/verify", { state: { resetToken: reset_token, identifier } }),
    onError: form.showError,
  });
  return (
    <FormPage
      title={t("forgotPassword.title")}
      introduction={t("forgotPassword.introduction")}
      submitLabel={t("forgotPassword.submit")}
      isSubmitting={send.isPending}
      formError={form.formError}
      problems={form.summary}
      onSubmit={() => send.mutate()}
      footer={
        <Link to="/login" className="inline-flex min-h-12 items-center">
          {t("forgotPassword.back")}
        </Link>
      }
    >
      <TextField
        id="identifier"
        type="email"
        dir="ltr"
        autoComplete="username"
        label={t("accountForm.email")}
        isRequired
        value={identifier}
        error={form.messageFor("identifier")}
        onChange={(event) => setIdentifier(event.target.value)}
      />
    </FormPage>
  );
}
