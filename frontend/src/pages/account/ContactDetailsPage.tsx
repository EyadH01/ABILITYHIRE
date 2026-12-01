import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation } from "react-router";
import { finishSignUp } from "../../api/account";
import type { Role } from "../../api/auth";
import { FileField } from "../../components/FileField";
import { RadioGroup } from "../../components/RadioGroup";
import { Select } from "../../components/Select";
import { TextField } from "../../components/TextField";
import { FormPage } from "../../forms/FormPage";
import { useFormProblems } from "../../forms/useFormProblems";
import { useFinishSignIn } from "./useFinishSignIn";

const DOCUMENT_TYPES = ".jpg,.jpeg,.png,.pdf";
const DISABILITY_TYPES = ["visual", "hearing", "mobility", "cognitive", "other"] as const;
const GENDERS = ["male", "female"] as const;

interface ContactDetailsPageProps {
  accountType: Role;
}

export function ContactDetailsPage({ accountType }: ContactDetailsPageProps) {
  const signupToken: unknown = useLocation().state?.signupToken;
  if (typeof signupToken !== "string") return <Navigate to="/signup" replace />;
  return <ContactDetailsForm accountType={accountType} signupToken={signupToken} />;
}

function ContactDetailsForm({ accountType, signupToken }: ContactDetailsPageProps & { signupToken: string }) {
  const { t } = useTranslation();
  const finishSignIn = useFinishSignIn();
  const [values, setValues] = useState({ phone: "", address: "", city: "", country: "", disabilityType: "" });
  const [gender, setGender] = useState<(typeof GENDERS)[number] | null>(null);
  const [document, setDocument] = useState<File | null>(null);
  const form = useFormProblems({
    phone: t("accountForm.phone"),
    address: t("accountForm.address"),
    city: t("accountForm.city"),
    country: t("accountForm.country"),
    gender: t("accountForm.gender"),
    disabilityType: t("accountForm.disabilityType"),
    document: t("accountForm.document"),
    email: t("accountForm.email"),
  });
  const finish = useMutation({
    mutationFn: () => {
      const data = new FormData();
      data.set("signup_token", signupToken);
      for (const [name, value] of Object.entries(values)) data.set(name, value);
      if (gender) data.set("gender", gender);
      if (document) data.set("document", document);
      return finishSignUp(data);
    },
    onMutate: form.clear,
    onSuccess: (user) => finishSignIn(user, null),
    onError: form.showError,
  });

  const field = (name: "phone" | "address" | "city" | "country") => ({
    id: name,
    label: t(`accountForm.${name}`),
    isRequired: true,
    value: values[name],
    error: form.messageFor(name),
    onChange: (event: { target: { value: string } }) => setValues({ ...values, [name]: event.target.value }),
  });

  return (
    <FormPage
      title={t("contactDetails.title")}
      introduction={t("contactDetails.introduction")}
      submitLabel={t("contactDetails.submit")}
      isSubmitting={finish.isPending}
      formError={form.formError}
      problems={form.summary}
      onSubmit={() => finish.mutate()}
    >
      <TextField {...field("phone")} type="tel" dir="ltr" autoComplete="tel" />
      <TextField {...field("address")} autoComplete="street-address" />
      <TextField {...field("city")} autoComplete="address-level2" />
      <TextField {...field("country")} autoComplete="country-name" />
      <div id="gender" tabIndex={-1}>
        <RadioGroup
          name="gender"
          label={t("accountForm.gender")}
          isRequired
          value={gender}
          error={form.messageFor("gender")}
          onChange={setGender}
          options={GENDERS.map((value) => ({ value, label: t(`gender.${value}`) }))}
        />
      </div>
      {accountType === "seeker" && (
        <>
          <Select
            id="disabilityType"
            label={t("accountForm.disabilityType")}
            isRequired
            value={values.disabilityType}
            error={form.messageFor("disabilityType")}
            onChange={(event) => setValues({ ...values, disabilityType: event.target.value })}
            options={[
              { value: "", label: t("contactDetails.chooseDisability") },
              ...DISABILITY_TYPES.map((value) => ({ value, label: t(`disabilityType.${value}`) })),
            ]}
          />
          <FileField
            id="document"
            label={t("accountForm.document")}
            hint={t("contactDetails.documentHint")}
            isRequired
            accept={DOCUMENT_TYPES}
            file={document}
            error={form.messageFor("document")}
            onChange={setDocument}
          />
        </>
      )}
    </FormPage>
  );
}
