"use client";

import { useId, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import {
  ExternalLinkIcon,
  LinkIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { useForm } from "react-hook-form";

import {
  deleteStartupInvestor,
  updateStartupInvestor,
} from "@/actions/startup-investors";
import { FieldError } from "@/components/forms/field-error";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { STARTUP_INVESTOR_LIMITS as L } from "@/constants/crm";
import { useActionToast } from "@/hooks/use-action-toast";
import type {
  StartupInvestor,
  StartupInvestorPage,
} from "@/types/startup-investor";
import {
  startupInvestorSchema,
  type StartupInvestorInput,
  type StartupInvestorValues,
} from "@/validations/startup-investor";

/** "https://www.acme.vc/path" → "acme.vc/path" for display. */
function shortUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}

function ExternalLink({ href, label }: { href: string; label?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      title={href}
      className="inline-flex max-w-full items-center gap-1 truncate text-[color:var(--link)] hover:underline"
    >
      <span className="truncate">{label ?? shortUrl(href)}</span>
      <ExternalLinkIcon className="size-3 shrink-0 opacity-70" />
    </a>
  );
}

const dash = <span className="text-muted-foreground/60">—</span>;

/** The investors of the current page; edit and delete from each row. */
export function StartupInvestorsTable({
  data,
  filtered,
}: {
  data: StartupInvestorPage;
  /** Filters are active (changes the empty message). */
  filtered: boolean;
}) {
  const [editing, setEditing] = useState<StartupInvestor | null>(null);
  const [deleting, setDeleting] = useState<StartupInvestor | null>(null);
  const start = (data.page - 1) * data.pageSize;

  return (
    <>
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table className="min-w-[56rem]">
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead>
              <TableHead className="w-[18%]">Name</TableHead>
              <TableHead className="w-[16%]">Website</TableHead>
              <TableHead className="w-[16%]">Referral</TableHead>
              <TableHead className="w-[16%]">Goal</TableHead>
              <TableHead>Note</TableHead>
              <TableHead className="w-28">Added</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="h-28 text-center whitespace-normal text-muted-foreground"
                >
                  {filtered
                    ? "No investors match these filters."
                    : "No investors yet. Add the first one in the row above."}
                </TableCell>
              </TableRow>
            ) : (
              data.items.map((row, i) => (
                <TableRow key={row.id} className="align-top">
                  <TableCell className="text-muted-foreground tabular-nums">
                    {start + i + 1}
                  </TableCell>
                  <TableCell className="max-w-0 font-medium">
                    <span className="block truncate" title={row.name}>
                      {row.name}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-0">
                    {row.website ? <ExternalLink href={row.website} /> : dash}
                  </TableCell>
                  <TableCell className="max-w-0">
                    {row.referralPlatform || row.referralLink ? (
                      <div className="flex min-w-0 flex-col gap-1">
                        {row.referralPlatform ? (
                          <span className="w-fit max-w-full truncate rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                            {row.referralPlatform}
                          </span>
                        ) : null}
                        {row.referralLink ? (
                          <a
                            href={row.referralLink}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            title={row.referralLink}
                            className="inline-flex max-w-full items-center gap-1 text-xs text-[color:var(--link)] hover:underline"
                          >
                            <LinkIcon className="size-3 shrink-0" />
                            <span className="truncate">
                              {shortUrl(row.referralLink)}
                            </span>
                          </a>
                        ) : null}
                      </div>
                    ) : (
                      dash
                    )}
                  </TableCell>
                  <TableCell className="max-w-0 whitespace-normal">
                    {row.goal ? (
                      <p className="line-clamp-2 break-words" title={row.goal}>
                        {row.goal}
                      </p>
                    ) : (
                      dash
                    )}
                  </TableCell>
                  <TableCell className="max-w-0 whitespace-normal">
                    {row.note ? (
                      <p
                        className="line-clamp-2 break-words text-muted-foreground"
                        title={row.note}
                      >
                        {row.note}
                      </p>
                    ) : (
                      dash
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">
                    {format(new Date(row.createdAt), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="min-h-11 min-w-11 sm:min-h-8 sm:min-w-8"
                          aria-label={`Actions for ${row.name}`}
                        >
                          <MoreHorizontalIcon />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setEditing(row)}>
                          <PencilIcon />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => setDeleting(row)}
                        >
                          <Trash2Icon />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {editing ? (
        <EditInvestorDialog
          key={editing.id}
          investor={editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      <DeleteInvestorDialog
        investor={deleting}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function toInput(row: StartupInvestor): StartupInvestorInput {
  return {
    name: row.name,
    website: row.website ?? "",
    referralLink: row.referralLink ?? "",
    referralPlatform: row.referralPlatform ?? "",
    goal: row.goal ?? "",
    note: row.note ?? "",
  };
}

function EditInvestorDialog({
  investor,
  onClose,
}: {
  investor: StartupInvestor;
  onClose: () => void;
}) {
  const ids = useId();
  const router = useRouter();
  const { pending, run } = useActionToast();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StartupInvestorInput, unknown, StartupInvestorValues>({
    resolver: zodResolver(startupInvestorSchema),
    defaultValues: toInput(investor),
  });

  const field = (
    name: keyof StartupInvestorInput,
    label: string,
    max: number,
    opts: { multiline?: boolean; required?: boolean; url?: boolean } = {},
  ) => (
    <div className="grid gap-2">
      <Label htmlFor={`${ids}-${name}`}>
        {label}
        {opts.required ? (
          <span aria-hidden className="text-destructive">
            *
          </span>
        ) : null}
      </Label>
      {opts.multiline ? (
        <Textarea
          id={`${ids}-${name}`}
          rows={4}
          maxLength={max}
          aria-invalid={Boolean(errors[name])}
          disabled={pending}
          {...register(name)}
        />
      ) : (
        <Input
          id={`${ids}-${name}`}
          autoComplete="off"
          inputMode={opts.url ? "url" : undefined}
          maxLength={max}
          aria-invalid={Boolean(errors[name])}
          disabled={pending}
          {...register(name)}
        />
      )}
      <FieldError message={errors[name]?.message} />
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit investor</DialogTitle>
          <DialogDescription className="break-words">
            {investor.name}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          noValidate
          onSubmit={handleSubmit((values) =>
            run(
              () =>
                updateStartupInvestor(investor.id, {
                  name: values.name,
                  website: values.website ?? "",
                  referralLink: values.referralLink ?? "",
                  referralPlatform: values.referralPlatform ?? "",
                  goal: values.goal ?? "",
                  note: values.note ?? "",
                }),
              {
                success: "Investor saved",
                onSuccess: () => {
                  onClose();
                  router.refresh();
                },
              },
            ),
          )}
        >
          {field("name", "Name", L.nameMax, { required: true })}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("website", "Website", L.urlMax, { url: true })}
            {field("referralPlatform", "Referral platform", L.platformMax)}
          </div>
          {field("referralLink", "Referral link", L.urlMax, { url: true })}
          {field("goal", "Goal", L.goalMax, { multiline: true })}
          {field("note", "Note", L.noteMax, { multiline: true })}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteInvestorDialog({
  investor,
  onClose,
}: {
  investor: StartupInvestor | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const { pending, run } = useActionToast();

  return (
    <AlertDialog
      open={Boolean(investor)}
      onOpenChange={(open) => !open && !pending && onClose()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">
            Delete “{investor?.name}”?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This row is removed from the table for good.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            loading={pending}
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={(event) => {
              event.preventDefault();
              if (!investor) return;
              run(() => deleteStartupInvestor(investor.id), {
                success: "Investor deleted",
                onSuccess: () => {
                  onClose();
                  router.refresh();
                },
              });
            }}
          >
            {pending ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
