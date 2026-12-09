"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { updateUser } from "@/actions/users";
import { UserFormFields } from "@/components/users/user-form-fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Profile } from "@/types/user";
import { updateUserSchema, type UpdateUserInput } from "@/validations/user";

type EditUserDialogProps = {
  user: Profile | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function EditUserDialog({
  user,
  open,
  onOpenChange,
}: EditUserDialogProps) {
  const { pending, run } = useActionToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateUserInput>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: { id: "", fullName: "", email: "", password: "" },
  });

  useEffect(() => {
    if (user) {
      reset({
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        password: "",
      });
    }
  }, [user, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit user</DialogTitle>
          <DialogDescription>
            Update name or email. Leave password blank to keep the current one.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={handleSubmit((values) =>
            run(() => updateUser(values), {
              success: "User updated",
              onSuccess: () => onOpenChange(false),
            }),
          )}
          noValidate
        >
          <input type="hidden" {...register("id")} />
          <UserFormFields
            register={register}
            errors={errors}
            idPrefix="edit"
            passwordLabel="New password (optional)"
            passwordPlaceholder="Leave blank to keep current"
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
