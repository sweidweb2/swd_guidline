import type {
  FieldErrors,
  FieldValues,
  Path,
  UseFormRegister,
} from "react-hook-form";

import { FieldError } from "@/components/forms/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";

type UserFields = { fullName: string; email: string; password?: string };

type UserFormFieldsProps<T extends FieldValues & UserFields> = {
  register: UseFormRegister<T>;
  errors: FieldErrors<UserFields>;
  /** Prefix for input ids, unique per dialog. */
  idPrefix: string;
  passwordLabel: string;
  passwordPlaceholder: string;
};

/** Full name, email and password inputs shared by the create/edit dialogs. */
export function UserFormFields<T extends FieldValues & UserFields>({
  register,
  errors,
  idPrefix,
  passwordLabel,
  passwordPlaceholder,
}: UserFormFieldsProps<T>) {
  const field = (name: keyof UserFields) => ({
    id: `${idPrefix}-${name}`,
    "aria-invalid": Boolean(errors[name]),
    ...register(name as Path<T>),
  });

  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-fullName`}>Full name</Label>
        <Input autoComplete="name" {...field("fullName")} />
        <FieldError message={errors.fullName?.message} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-email`}>Email</Label>
        <Input type="email" autoComplete="email" {...field("email")} />
        <FieldError message={errors.email?.message} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-password`}>{passwordLabel}</Label>
        <PasswordInput
          autoComplete="new-password"
          placeholder={passwordPlaceholder}
          {...field("password")}
        />
        <FieldError message={errors.password?.message} />
      </div>
    </>
  );
}
