import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation, useNavigate } from "react-router";
import { requestResetCode, verifyResetCode } from "../../api/account";
import { Button } from "../../components/Button";
import { TextField } from "../../components/TextField";
import { useToasts } from "../../components/useToasts";
import { FormPage } from "../../forms/FormPage";
import { useFormProblems } from "../../forms/useFormProblems";

const CODE_LENGTH = 6;

interface ResetState {
  resetToken: string;
  identifier: string;
}

function isResetState(state: unknown): state is ResetState {
  const candidate = state as Partial<ResetState> | null;
  return typeof candidate?.resetToken === "string" && typeof candidate.identifier === "string";
}

export function VerifyCodePage() {
  const state: unknown = useLocation().state;
  if (!isResetState(state)) return <Navigate to="/forgot-password" replace />;
  return <VerifyCodeForm {...state} />;
}

function VerifyCodeForm({ resetToken, identifier }: ResetState) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { showToast } = useToasts();
  const [code, setCode] = useState("");
  const form = useFormProblems({ code: t("verifyCode.code") });
  const verify = useMutation({
    mutationFn: () => verifyResetCode(resetToken, code),
    onMutate: form.clear,
    onSuccess: () => navigate("/reset-password-otp", { replace: true, state: { resetToken } }),
    onError: form.showError,
  });
  const resend = useMutation({
    mutationFn: () => requestResetCode(identifier),
    onMutate: form.clear,
    onSuccess: ({ reset_token }) => {
      setCode("");
      showToast("success", t("verifyCode.sentAgain"));
      return navigate("/verify", { replace: true, state: { resetToken: reset_token, identifier } });
    },
    onError: form.showError,
  });
  return (
    <FormPage
      title={t("verifyCode.title")}
      introduction={t("verifyCode.introduction", { identifier })}
      submitLabel={t("verifyCode.submit")}
      isSubmitting={verify.isPending}
      formError={form.formError}
      problems={form.summary}
      onSubmit={() => verify.mutate()}
      footer={
        <Button variant="secondary" isLoading={resend.isPending} onPress={() => resend.mutate()}>
          {t("verifyCode.sendAgain")}
        </Button>
      }
    >
      <TextField
        id="code"
        dir="ltr"
        inputMode="numeric"
        autoComplete="one-time-code"
        label={t("verifyCode.code")}
        hint={t("verifyCode.hint")}
        isRequired
        value={code}
        error={form.messageFor("code")}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))}
      />
    </FormPage>
  );
}
