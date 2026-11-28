import { InspirationsBrowser } from "@/components/marketing/inspirations-browser";
import { DUMMY_INSPIRATIONS } from "@/constants/dummy-inspirations";

export function InspirationsBrowserSection() {
  return (
    <InspirationsBrowser
      items={DUMMY_INSPIRATIONS}
      compact
      className="h-full min-h-0"
    />
  );
}

export function PlaceholderHeroSection() {
  return (
    <div className="flex h-full min-h-0 flex-col justify-center gap-4 px-4 sm:px-8">
      <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
        Dummy · Hero
      </p>
      <h3 className="font-heading max-w-xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        A clear headline that fits the brief.
      </h3>
      <p className="max-w-md text-sm text-muted-foreground text-pretty sm:text-base">
        Supporting line for freelancers. Swap this static block for a real
        section when ready.
      </p>
      <div className="flex flex-col gap-2 pt-2 sm:flex-row">
        <span className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground sm:min-h-9">
          Primary CTA
        </span>
        <span className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium sm:min-h-9">
          Secondary
        </span>
      </div>
    </div>
  );
}

export function PlaceholderFeaturesSection() {
  const items = [
    {
      title: "Brief",
      body: "Capture scope before you start building.",
    },
    {
      title: "Build",
      body: "Ship in clear passes with review gates.",
    },
    {
      title: "Deliver",
      body: "Hand off with notes the client can follow.",
    },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col justify-center gap-6 px-4 sm:px-8">
      <div className="max-w-xl space-y-2">
        <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
          Dummy · Features
        </p>
        <h3 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
          Three beats, one job each
        </h3>
      </div>
      <ul className="grid gap-4 sm:grid-cols-3">
        {items.map((item) => (
          <li
            key={item.title}
            className="rounded-lg border border-border bg-background/80 p-4"
          >
            <p className="font-heading text-sm font-semibold">{item.title}</p>
            <p className="mt-1 text-sm text-muted-foreground text-pretty">
              {item.body}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
