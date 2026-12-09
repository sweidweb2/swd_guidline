/** Validation message under a form field; renders nothing when valid. */
export function FieldError({
  message,
  id,
}: {
  message?: string | null;
  id?: string;
}) {
  return message ? (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  ) : null;
}
