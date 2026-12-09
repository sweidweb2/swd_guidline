import type { FieldError as FormFieldError } from "react-hook-form";

/** Validation message under a form field; renders nothing when valid. */
export function FieldError({
  error,
}: {
  error?: Pick<FormFieldError, "message">;
}) {
  return error?.message ? (
    <p className="text-sm text-destructive">{error.message}</p>
  ) : null;
}
