import Image, { type StaticImageData } from "next/image";

import buildBlocks from "@/public/images/home/build-blocks.png";
import reviewFinePrint from "@/public/images/home/review-fine-print.png";
import untangle from "@/public/images/home/untangle.png";

type Card = {
  image: StaticImageData;
  alt: string;
  title: string;
  text: string;
};

const CARDS: Card[] = [
  {
    image: untangle,
    alt: "A person pulling a tangled line into a neat coil",
    title: "Untangle the chaos",
    text: "Turn a client's messy ideas into a clear, step-by-step plan you can actually deliver.",
  },
  {
    image: reviewFinePrint,
    alt: "A person studying a document through a big magnifying glass",
    title: "Read the fine print",
    text: "Check every requirement, contract clause and edge case before it turns into a late-night surprise.",
  },
  {
    image: buildBlocks,
    alt: "Hands stacking building blocks into a small house",
    title: "Build on solid foundations",
    text: "Start from a proven structure: clear scope, the right stack and reusable pieces that fit together.",
  },
];

/** Home section 5: three illustrated principle cards. */
export function HomePrinciples() {
  return (
    <section
      aria-labelledby="principles-heading"
      className="relative w-full px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-28"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="mx-auto mb-8 max-w-xl text-center sm:mb-10 lg:mb-12">
          <p className="mb-2 text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
            Why it works
          </p>
          <h2
            id="principles-heading"
            className="font-heading text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl"
          >
            Less guessing. More shipping.
          </h2>
          <p className="mt-3 text-sm text-muted-foreground text-pretty sm:text-base">
            Three habits that keep every freelance project calm, clear and on
            track.
          </p>
        </div>

        <ul className="grid grid-cols-1 gap-5 md:grid-cols-3 lg:gap-6">
          {CARDS.map((card) => (
            <li key={card.title} className="flex">
              <article className="group flex w-full flex-col rounded-2xl border border-border/80 bg-card/80 p-2.5 transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_20px_40px_-24px_rgba(18,18,18,0.3)] dark:border-white/[0.08] dark:bg-[#1a1a1a]">
                {/* Light "paper" panel; multiply blends the drawing's white into it. */}
                <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-[color-mix(in_srgb,var(--primary)_5%,#f8f9fc)] p-5 dark:bg-[#ecece8]">
                  <Image
                    src={card.image}
                    alt={card.alt}
                    sizes="(min-width: 1024px) 360px, (min-width: 768px) 30vw, 90vw"
                    className="h-full w-full object-contain mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-1.5 px-3 pt-4 pb-3 sm:px-4">
                  <h3 className="font-heading text-lg font-semibold tracking-tight text-foreground">
                    {card.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {card.text}
                  </p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
