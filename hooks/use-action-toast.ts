"use client";

import { useTransition } from "react";
import { toast } from "sonner";

/** Any server-action result: `{ status: "success", ...payload }` or a failure with a message. */
type AnyResult = { status: string; message?: string };
type Success<R> = Extract<R, { status: "success" }>;
type Failure<R> = Exclude<R, { status: "success" }>;

type RunOptions<R> = {
  /** Toast text on success; derive it from the result when it varies. */
  success: string | ((result: Success<R>) => string);
  onSuccess?: (result: Success<R>) => void;
  onError?: (failure: Failure<R>) => void;
};

/**
 * Run a server action in a transition: success toast + `onSuccess(result)`,
 * or an error toast with the action's message + `onError`.
 */
export function useActionToast() {
  const [pending, startTransition] = useTransition();

  function run<R extends AnyResult>(
    action: () => Promise<R>,
    { success, onSuccess, onError }: RunOptions<R>,
  ) {
    startTransition(async () => {
      const result = await action();
      if (result.status === "success") {
        const ok = result as Success<R>;
        toast.success(typeof success === "function" ? success(ok) : success);
        onSuccess?.(ok);
      } else {
        toast.error(result.message ?? "Something went wrong");
        onError?.(result as Failure<R>);
      }
    });
  }

  return { pending, run };
}
