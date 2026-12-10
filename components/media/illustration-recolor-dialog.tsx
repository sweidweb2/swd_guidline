"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  PaletteIcon,
  RotateCcwIcon,
  WandSparklesIcon,
} from "lucide-react";
import { useRouter } from "nextjs-toploader/app";
import { toast } from "sonner";

import { updateIllustration } from "@/actions/illustrations";
import { IllustrationPreview } from "@/components/media/illustration-preview";
import { useCopySvg } from "@/components/media/use-copy-svg";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useSession } from "@/hooks/use-session";
import {
  extractSvgColors,
  HEX_COLOR_RE,
  recolorSvg,
  THEME_SWATCHES,
  themeColorMap,
  type ColorMap,
} from "@/lib/svg-colors";
import { cn } from "@/lib/utils";
import type { Illustration } from "@/types/illustration";

/** Palette icon on a card: recolor the illustration, then copy or save it. */
export function IllustrationRecolorDialog({
  illustration,
}: {
  illustration: Illustration;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Recolor ${illustration.name}`}
          title="Recolor"
          className="size-11 shrink-0 sm:size-8"
        >
          <PaletteIcon />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-4xl">
        {/* Mounted only while open: colors are detected per opening and
            unsaved changes are dropped on close. */}
        <RecolorPanel
          illustration={illustration}
          onBusyChange={setBusy}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function RecolorPanel({
  illustration,
  onBusyChange,
  onDone,
}: {
  illustration: Illustration;
  onBusyChange: (busy: boolean) => void;
  onDone: () => void;
}) {
  const router = useRouter();
  const session = useSession();
  const canSave = session?.isAdmin === true;
  const [pending, startTransition] = useTransition();
  const { copied, copy } = useCopySvg();
  const [changes, setChanges] = useState<ColorMap>({});

  const colors = useMemo(
    () => extractSvgColors(illustration.svg),
    [illustration.svg],
  );
  const recolored = useMemo(
    () => recolorSvg(illustration.svg, changes),
    [illustration.svg, changes],
  );
  const changedCount = Object.keys(changes).length;

  function setColor(original: string, next: string) {
    setChanges((current) => {
      const updated = { ...current };
      if (next === original) delete updated[original];
      else updated[original] = next;
      return updated;
    });
  }

  function save() {
    onBusyChange(true);
    startTransition(async () => {
      const result = await updateIllustration(illustration.id, {
        name: illustration.name,
        svg: recolored,
      });
      onBusyChange(false);
      if (result.status !== "success") {
        toast.error(result.message);
        return;
      }
      toast.success("Colors saved");
      onDone();
      router.refresh();
    });
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Recolor “{illustration.name}”</DialogTitle>
        <DialogDescription>
          Change any color and the preview updates live. Copy
          {canSave ? " or save" : ""} uses the new colors.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-5 md:grid-cols-2 md:gap-6">
        <section
          aria-label="Detected colors"
          className="order-2 flex min-w-0 flex-col gap-3 md:order-1"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">
              {colors.length} {colors.length === 1 ? "color" : "colors"}{" "}
              detected
              {changedCount > 0 ? (
                <span className="font-normal text-muted-foreground">
                  {" "}
                  · {changedCount} changed
                </span>
              ) : null}
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={colors.length === 0 || pending}
                onClick={() => setChanges(themeColorMap(colors))}
              >
                <WandSparklesIcon />
                Apply my theme
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={changedCount === 0 || pending}
                onClick={() => setChanges({})}
              >
                <RotateCcwIcon />
                Reset
              </Button>
            </div>
          </div>

          {colors.length === 0 ? (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              No colors were found in this SVG&apos;s fill, stroke or style
              attributes.
            </p>
          ) : (
            <ul className="flex max-h-[min(26rem,50dvh)] flex-col gap-2 overflow-y-auto pr-1">
              {colors.map(({ hex, count }) => (
                <ColorRow
                  key={hex}
                  original={hex}
                  current={changes[hex] ?? hex}
                  count={count}
                  disabled={pending}
                  onChange={(next) => setColor(hex, next)}
                />
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Preview" className="order-1 md:order-2">
          <IllustrationPreview
            svg={recolored}
            name={`${illustration.name} with new colors`}
            className="border border-border"
          />
        </section>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => copy(recolored)}
        >
          {copied ? <CheckIcon className="text-primary" /> : <CopyIcon />}
          Copy SVG
        </Button>
        {canSave ? (
          <Button
            type="button"
            loading={pending}
            disabled={changedCount === 0}
            onClick={save}
          >
            {pending ? "Saving…" : "Save colors"}
          </Button>
        ) : null}
      </DialogFooter>
    </>
  );
}

function ColorRow({
  original,
  current,
  count,
  disabled,
  onChange,
}: {
  original: string;
  current: string;
  count: number;
  disabled: boolean;
  onChange: (hex: string) => void;
}) {
  // What the hex field shows while typing; null = show the current color.
  const [draft, setDraft] = useState<string | null>(null);
  const changed = current !== original;
  const invalid = draft !== null && !HEX_COLOR_RE.test(draft);

  return (
    <li className="grid gap-2 rounded-lg border border-border p-2.5">
      <div className="flex items-center gap-2">
        <span
          title={`Original ${original}`}
          className="size-6 shrink-0 rounded-md border border-border"
          style={{ backgroundColor: original }}
        />
        <ArrowRightIcon
          aria-hidden
          className="size-3.5 shrink-0 text-muted-foreground"
        />
        <label
          className="relative size-8 shrink-0 cursor-pointer overflow-hidden rounded-md border border-border has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50"
          style={{ backgroundColor: current }}
        >
          <span className="sr-only">Pick a new color for {original}</span>
          <input
            type="color"
            value={current}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value.toLowerCase())}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
        <Input
          value={draft ?? current}
          disabled={disabled}
          spellCheck={false}
          maxLength={7}
          aria-label={`Hex value replacing ${original}`}
          aria-invalid={invalid}
          onChange={(e) => {
            const value = e.target.value.trim().toLowerCase();
            setDraft(value);
            if (HEX_COLOR_RE.test(value)) onChange(value);
          }}
          onBlur={() => setDraft(null)}
          className="h-8 w-24 font-mono text-xs"
        />
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          used {count}×
        </span>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={`Reset ${original}`}
          title="Reset"
          disabled={!changed || disabled}
          onClick={() => {
            setDraft(null);
            onChange(original);
          }}
          className={cn("size-8 shrink-0", !changed && "invisible")}
        >
          <RotateCcwIcon />
        </Button>
      </div>
      <div className="flex flex-wrap gap-1.5" aria-label="Theme colors">
        {THEME_SWATCHES.map((swatch) => (
          <button
            key={swatch.hex}
            type="button"
            disabled={disabled}
            title={`${swatch.label} ${swatch.hex}`}
            aria-label={`Use ${swatch.label} (${swatch.hex}) for ${original}`}
            aria-pressed={current === swatch.hex}
            onClick={() => {
              setDraft(null);
              onChange(swatch.hex);
            }}
            className={cn(
              "size-7 rounded-full border border-border transition-transform hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50",
              current === swatch.hex &&
                "ring-2 ring-foreground ring-offset-2 ring-offset-background",
            )}
            style={{ backgroundColor: swatch.hex }}
          />
        ))}
      </div>
    </li>
  );
}
