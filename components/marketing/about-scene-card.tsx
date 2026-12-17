import Image, { type StaticImageData } from "next/image";
import { CheckIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type SceneCardProps = {
  /** Section anchor (e.g. "our-story"). */
  id: string;
  headingId: string;
  eyebrow: string;
  heading: string;
  body: string;
  points: readonly string[];
  image: StaticImageData;
  imageAlt: string;
  /** Side of the card where the scene's subject sits; copy goes opposite. */
  sceneSide: "left" | "right";
};

/**
 * About page card: one wide card with a scene image and the copy on the
 * empty side of the picture. On xl screens the card takes the image's exact
 * aspect ratio, so the scene is never cropped or upscaled; below xl the copy
 * comes first and the scene sits under it.
 */
export function AboutSceneCard({
  id,
  headingId,
  eyebrow,
  heading,
  body,
  points,
  image,
  imageAlt,
  sceneSide,
}: SceneCardProps) {
  const sceneLeft = sceneSide === "left";

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="w-full scroll-mt-20 px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-28"
    >
      <div className="relative isolate mx-auto flex w-full max-w-7xl flex-col overflow-hidden rounded-[2rem] border border-border bg-card xl:block xl:max-w-6xl">
        {/* Exact image ratio on xl (set inline: it differs per image). */}
        <div
          aria-hidden
          className="hidden xl:block"
          style={{ paddingTop: `${(image.height / image.width) * 100}%` }}
        />

        {/* scene: fills the card on xl, sits under the copy below xl */}
        <div className="relative order-2 aspect-[4/3] w-full sm:aspect-[16/9] lg:aspect-[2/1] xl:absolute xl:inset-0 xl:aspect-auto">
          <Image
            src={image}
            alt={imageAlt}
            fill
            placeholder="blur"
            quality={90}
            sizes="(min-width: 1280px) 1152px, 100vw"
            className={cn(
              "object-cover dark:brightness-[0.55] dark:saturate-[0.9]",
              sceneLeft
                ? "object-[15%_50%] sm:object-[12%_50%] xl:object-left"
                : "object-[88%_50%] sm:object-[90%_50%] xl:object-right",
            )}
          />
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-card to-transparent xl:hidden"
          />
          {/* Dark mode: fade the scene into the card behind the copy. */}
          <div
            aria-hidden
            className={cn(
              "absolute inset-0 hidden xl:dark:block",
              sceneLeft
                ? "bg-[linear-gradient(270deg,var(--card)_0%,color-mix(in_srgb,var(--card)_85%,transparent)_40%,transparent_65%)]"
                : "bg-[linear-gradient(90deg,var(--card)_0%,color-mix(in_srgb,var(--card)_85%,transparent)_40%,transparent_65%)]",
            )}
          />
        </div>

        <div
          className={cn(
            "relative z-10 order-1 flex max-w-2xl flex-col justify-center p-7 sm:p-10 xl:absolute xl:inset-y-0 xl:w-[54%] xl:max-w-none xl:px-12 xl:py-10",
            sceneLeft ? "xl:right-0" : "xl:left-0",
          )}
        >
          <p className="inline-flex w-fit items-center gap-3 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold tracking-[0.12em] text-[color:var(--link)] uppercase">
            <span aria-hidden className="h-px w-5 bg-current" />
            {eyebrow}
          </p>
          <h2
            id={headingId}
            className="mt-5 font-heading text-3xl leading-[1.1] font-bold tracking-tight text-balance text-foreground sm:text-4xl lg:text-5xl xl:mt-4 xl:text-[2.25rem]"
          >
            {heading}
          </h2>
          <p className="mt-5 text-base leading-relaxed text-pretty text-muted-foreground lg:text-lg xl:mt-4 xl:text-[0.95rem]">
            {body}
          </p>
          <ul className="mt-7 grid gap-3.5 xl:mt-5 xl:gap-2.5">
            {points.map((point) => (
              <li key={point} className="flex items-center gap-4">
                <span
                  aria-hidden
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[color:var(--link)]"
                >
                  <CheckIcon className="size-4" strokeWidth={2.5} />
                </span>
                <span className="text-sm leading-relaxed text-foreground sm:text-base xl:text-[0.95rem]">
                  {point}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
