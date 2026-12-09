"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import type { ActionResult } from "@/lib/actions";

/**
 * Run a server action in a transition: success toast + `onSuccess`, or an
 * error toast with the action's message.
 */
export function useActionToast() {
  const [pending, startTransition] = useTransition();

  function run(
    action: () => Promise<ActionResult>,
    successMessage: string,
    onSuccess: () => void,
  ) {
    startTransition(async () => {
      const result = await action();
      if (result.status === "success") {
        toast.success(successMessage);
        onSuccess();
      } else {
        toast.error(result.message);
      }
    });
  }

  return { pending, run };
}
