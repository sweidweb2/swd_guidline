import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { HomeBrandsShowcase } from "@/components/marketing/home-brands-showcase";
import { HOME_BRANDS_LEFT, HOME_BRANDS_RIGHT } from "@/constants/home-brands";
import { publicPath } from "@/constants/routes";

/**
 * Home section: "Brands I've worked with" — two animated logo columns
 * around the text (placeholder logos for now, see constants/home-brands).
 */
export function HomeBrands() {
  const brands = [...HOME_BRANDS_LEFT, ...HOME_BRANDS_RIGHT];

  return (
    <section
      aria-labelledby="brands-heading"
      className="relative w-full overflow-hidden px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-28"
    >
      <div className="mx-auto w-full max-w-6xl">
        <HomeBrandsShowcase left={HOME_BRANDS_LEFT} right={HOME_BRANDS_RIGHT}>
          <p className="mb-3 text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            Trusted by
          </p>
          <h2
            id="brands-heading"
            className="font-heading text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl lg:text-5xl"
          >
            <span className="block text-muted-foreground/70">
              Real clients, real launches.
            </span>
            <span className="block text-foreground">
              Brands I&apos;ve worked with.
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm text-muted-foreground text-pretty sm:text-base">
            Clinics, shops, studios and startups: websites, dashboards and apps
            built from first call to launch.
          </p>
          {/* The logos are images; screen readers get the names. */}
          <p className="sr-only">
            Brands: {brands.map((b) => b.name).join(", ")}.
          </p>
          <Link
            href={publicPath("portfolio")}
            className="group mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-muted px-6 text-sm font-medium text-foreground transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-muted/70 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            See my projects
            <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </HomeBrandsShowcase>
      </div>
    </section>
  );
}
