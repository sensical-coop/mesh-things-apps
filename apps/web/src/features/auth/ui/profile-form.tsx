import { OwnerUpdate, type OwnerProfile } from "@mtt/contracts";
import { Button } from "@mtt/ui/components/base/buttons/button";
import { FieldGroup } from "@mtt/ui/components/ui/field";
import { Input } from "@mtt/ui/components/ui/input";
import { useMutation } from "@tanstack/react-query";
import { type FormEvent, type ReactElement, useState } from "react";
import { useIntl } from "react-intl";
import { FormField } from "@/components/form/form-field";
import { SaveButton } from "@/components/form/save-button";
import { StatusCopy } from "@/components/status-copy";
import { dialogActionsClass } from "@/lib/dialog-actions";
import { formLevelMessage, issueErrors, readApiError } from "@/lib/api-errors";
import { authRepository } from "@/features/auth/repository";
import { useRefreshMe } from "@/features/auth/queries";

export function ProfileForm({
  me,
  onChangePassword,
}: {
  me: OwnerProfile | undefined;
  onChangePassword: () => void;
}): ReactElement {
  const { formatMessage } = useIntl();
  const refreshMe = useRefreshMe();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const update = useMutation({
    ...authRepository.update(),
    onSuccess: async () => {
      setErrors({});
      await refreshMe();
    },
    onError: (error) => setErrors(readApiError(error).fields),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = OwnerUpdate.safeParse({
      name: String(form.get("name") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
    });
    if (!parsed.success) {
      setErrors(issueErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    update.mutate({ data: parsed.data });
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={onSubmit}>
      <FieldGroup className="grid gap-x-8 gap-y-5 md:grid-cols-2">
        <FormField
          id="profile-name"
          label={formatMessage({ id: "page.profile.name", defaultMessage: "Name" })}
          error={errors.name}
        >
          <Input id="profile-name" name="name" required autoComplete="name" defaultValue={me?.name} />
        </FormField>
        <FormField
          id="profile-email"
          label={formatMessage({ id: "page.profile.email", defaultMessage: "Email" })}
          hint={formatMessage({
            id: "page.profile.emailHint",
            defaultMessage: "Changing your email requires verification.",
          })}
          error={errors.email}
        >
          <Input
            id="profile-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            defaultValue={me?.email}
          />
        </FormField>
      </FieldGroup>
      {update.error ? (
        <StatusCopy>
          {formatMessage({
            id: "page.profile.error",
            defaultMessage: "The profile was not saved. Check the fields and try again.",
          })}
          {formLevelMessage(update.error) ? ` ${formLevelMessage(update.error)}` : ""}
        </StatusCopy>
      ) : null}
      <div className={dialogActionsClass}>
        <Button type="button" variant="secondary" size="small" onClick={onChangePassword}>
          {formatMessage({ id: "page.profile.changePassword", defaultMessage: "Change password" })}
        </Button>
        <SaveButton pending={update.isPending} saved={update.isSuccess} savedKey={update.submittedAt} />
      </div>
    </form>
  );
}
