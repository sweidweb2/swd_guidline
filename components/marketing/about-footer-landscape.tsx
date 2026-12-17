import Image from "next/image";

import landscape from "@/public/images/about-footer-landscape.webp";

/**
 * Decorative ruins landscape at the very bottom of the About page, sitting
 * directly on the footer. Its sky is white, so in light mode it blends into
 * the page; in dark mode it's dimmed, its top fades in and its bottom fades
 * into the footer so no white band shows.
 */
export function AboutFooterLandscape() {
  return (
    <div
      aria-hidden
      className="pointer-events-none relative -mb-px w-full overflow-hidden select-none [mask-image:linear-gradient(to_bottom,transparent,black_18%)]"
    >
      <Image
        src={landscape}
        alt=""
        placeholder="blur"
        quality={90}
        sizes="100vw"
        className="block h-auto w-full dark:brightness-[0.5] dark:saturate-[0.85]"
      />
      {/* Dark mode: the white sky would read as a gray band, so fade most
          of the scene into the background and keep a misty silhouette. */}
      <div className="absolute inset-x-0 top-0 hidden h-[78%] bg-gradient-to-b from-background via-background/80 to-transparent dark:block" />
      <div className="absolute inset-x-0 bottom-0 hidden h-1/4 bg-gradient-to-t from-background to-transparent dark:block" />
    </div>
  );
}
