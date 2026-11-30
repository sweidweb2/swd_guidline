import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { publicPath, ROUTES } from "@/constants/routes";

import marbleCoder from "@/public/images/home/marble-coder.png";

const PRINCIPLES = [
  "Ask the right questions before you write any code.",
  "Put every agreement in writing: scope, price and timeline.",
  "Deliver in small, reviewed steps, and keep the client in the loop.",
];

/** Home section 3: image left, mindset text right (stacked on mobile). */
export function HomeMindset() {
  return (
    <section
      aria-labelledby="mindset-heading"
      className="relative w-full px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-28"
    >
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-10 lg:gap-16">
        <div className="relative mx-auto w-full max-w-md md:max-w-none">
          {/* soft glow so the marble sits on the page instead of floating */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-[8%] top-[10%] bottom-0 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--primary)_22%,transparent),transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--primary)_14%,transparent),transparent)]"
          />
          <Image
            src={marbleCoder}
            alt="Marble statue of a philosopher thinking while coding on a laptop, with headphones around his neck"
            sizes="(min-width: 1024px) 560px, (min-width: 768px) 45vw, 90vw"
            placeholder="blur"
            className="relative h-auto w-full [mask-image:linear-gradient(to_bottom,black_78%,transparent)] drop-shadow-[0_24px_30px_rgba(18,18,18,0.12)] dark:drop-shadow-[0_24px_30px_rgba(0,0,0,0.5)]"
          />
        </div>

        <div className="min-w-0 text-center md:text-left">
          <p className="mb-2 text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            The mindset
          </p>
          <h2
            id="mindset-heading"
            className="font-heading text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl lg:text-4xl"
          >
            Think like a philosopher. Ship like an engineer.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground text-pretty">
            Great freelance work starts before the first line of code. SWD
            Guideline gives you the questions, documents and checklists to
            understand the client, agree on the scope, and deliver with
            confidence.
          </p>

          <ul className="mt-6 grid gap-3 text-left">
            {PRINCIPLES.map((text) => (
              <li key={text} className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-foreground"
                >
                  <CheckIcon className="size-3.5" />
                </span>
                <span className="text-sm leading-relaxed text-foreground sm:text-base">
                  {text}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center md:justify-start">
            <Button
              asChild
              className="min-h-11 w-full sm:min-h-10 sm:w-auto sm:px-5"
            >
              <Link href={ROUTES.clientDiscovery}>
                Start with client discovery
                <ArrowRightIcon />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="min-h-11 w-full sm:min-h-10 sm:w-auto sm:px-5"
            >
              <Link href={publicPath("inspirations")}>Browse inspirations</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
