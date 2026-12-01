import { PlusIcon } from "lucide-react";
import {
  siCalendly,
  siClaude,
  siCloudflare,
  siCursor,
  siCypress,
  siDiscord,
  siDocker,
  siFigma,
  siGithub,
  siHostinger,
  siLinear,
  siMailtrap,
  siN8n,
  siNotion,
  siPostman,
  siSentry,
  siStripe,
  siSupabase,
  siVercel,
  type SimpleIcon,
} from "simple-icons";

type Tool = {
  icon: SimpleIcon;
  text: string;
};

/** Tools freelance developers use most, in project order. */
const TOOLS: Tool[] = [
  {
    icon: siGithub,
    text: "Host the code, review pull requests and run CI on every push.",
  },
  {
    icon: siCursor,
    text: "Write code faster with an AI-first editor that knows your codebase.",
  },
  {
    icon: siClaude,
    text: "Draft specs, review code and answer client questions faster.",
  },
  {
    icon: siFigma,
    text: "Design screens, collect feedback and hand off exact specs.",
  },
  {
    icon: siSupabase,
    text: "Database, auth and storage with row-level security built in.",
  },
  {
    icon: siVercel,
    text: "Deploy every branch with its own preview link for the client.",
  },
  {
    icon: siStripe,
    text: "Take deposits, milestone payments and subscriptions.",
  },
  {
    icon: siHostinger,
    text: "Affordable hosting, domains and business email for client sites.",
  },
  {
    icon: siSentry,
    text: "Catch production errors before the client notices them.",
  },
  {
    icon: siCypress,
    text: "Test real user flows end to end before every release.",
  },
  {
    icon: siPostman,
    text: "Test and document APIs, and share collections with the team.",
  },
  {
    icon: siDocker,
    text: "Run the same environment locally, in CI and in production.",
  },
  {
    icon: siCloudflare,
    text: "DNS, CDN and protection for every client domain.",
  },
  {
    icon: siMailtrap,
    text: "Catch and inspect test emails safely, then send real ones reliably.",
  },
  {
    icon: siLinear,
    text: "Plan sprints and track issues from requirements to release.",
  },
  {
    icon: siNotion,
    text: "Keep proposals, docs and meeting notes in one place.",
  },
  {
    icon: siDiscord,
    text: "Talk with clients and get alerts from deploys and errors.",
  },
  {
    icon: siCalendly,
    text: "Let clients book discovery calls without the back-and-forth.",
  },
  { icon: siN8n, text: "Automate the busywork between all of your tools." },
];

/** Near-black brand colors would vanish in dark mode: use the text color. */
function logoColor(hex: string) {
  const n = parseInt(hex, 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance < 0.22 ? "currentColor" : `#${hex}`;
}

function BrandLogo({ icon }: { icon: SimpleIcon }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-6 text-foreground"
      fill={logoColor(icon.hex)}
    >
      <path d={icon.path} />
    </svg>
  );
}

/** Home section: developer tools grid with a hand-drawn header doodle. */
export function HomeTools() {
  return (
    <section
      aria-labelledby="tools-heading"
      className="relative w-full px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-28"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-10 flex items-end justify-between gap-6 sm:mb-12">
          <div className="max-w-xl">
            <h2
              id="tools-heading"
              className="font-heading text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl lg:text-4xl"
            >
              Pick the right{" "}
              <span className="relative inline-block whitespace-nowrap">
                tools
                <HandUnderline />
              </span>
              , then make them work together
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground text-pretty">
              This guide shows you which tools to choose for each project, what
              each one does, and how to connect them to automate the busywork
              and run your freelance work like a well-oiled factory.
            </p>
          </div>
          <ToolsDoodle className="hidden h-auto w-56 shrink-0 sm:block lg:w-72" />
        </div>

        <ul className="grid grid-cols-1 gap-x-8 gap-y-9 sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-4">
          {TOOLS.map(({ icon, text }) => (
            <li key={icon.slug} className="flex flex-col gap-3">
              <BrandLogo icon={icon} />
              <p className="text-sm leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {icon.title}.
                </span>{" "}
                {text}
              </p>
            </li>
          ))}
          <li className="flex flex-col gap-3">
            <PlusIcon
              aria-hidden
              className="size-6 text-primary"
              strokeWidth={2.5}
            />
            <p className="text-sm leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">
                And many more.
              </span>{" "}
              Zapier, Make, Tailwind and others, each with when to use it, how
              to set it up and what it costs.
            </p>
          </li>
        </ul>
      </div>
    </section>
  );
}

/** Marker-style underline under a word, in the brand color. */
function HandUnderline() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 120 14"
      preserveAspectRatio="none"
      className="pointer-events-none absolute -bottom-2 left-0 h-3 w-full overflow-visible"
      fill="none"
    >
      <path
        d="M3 9 C 30 3, 62 3, 90 6 S 112 9, 117 5"
        stroke="var(--primary)"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Original hand-drawn doodle: a code window wired to a gear and a lightning
 * bolt (automation), with sparkles. Stroke-only ink + brand-color accents.
 */
function ToolsDoodle({ className }: { className?: string }) {
  const ink = "var(--foreground)";
  const accent = "var(--primary)";
  return (
    <svg
      aria-hidden
      viewBox="0 0 320 210"
      className={className}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* code window */}
      <path
        d="M118 42 C 150 38, 200 39, 232 43 C 236 44, 238 47, 238 51 L 237 112 C 237 117, 234 119, 229 119 C 196 121, 150 121, 122 118 C 117 118, 114 115, 114 110 L 113 50 C 113 45, 115 42, 118 42 Z"
        stroke={ink}
        strokeWidth="2.6"
      />
      <path
        d="M115 58 C 155 56, 200 57, 237 59"
        stroke={ink}
        strokeWidth="2.2"
      />
      <circle cx="125" cy="50" r="2.4" fill={ink} />
      <circle cx="134" cy="50" r="2.4" fill={ink} />
      <circle cx="143" cy="50" r="2.4" fill={ink} />
      <path d="M156 76 L 142 88 L 156 100" stroke={accent} strokeWidth="4" />
      <path d="M194 76 L 208 88 L 194 100" stroke={accent} strokeWidth="4" />
      <path d="M182 72 L 168 104" stroke={accent} strokeWidth="4" />

      {/* gear */}
      <circle cx="58" cy="142" r="21" stroke={ink} strokeWidth="2.6" />
      <circle
        cx="58"
        cy="142"
        r="7.5"
        fill={accent}
        stroke={ink}
        strokeWidth="2.2"
      />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <path
          key={deg}
          d="M58 116 L 58 109"
          stroke={ink}
          strokeWidth="4.5"
          transform={`rotate(${deg} 58 142)`}
        />
      ))}

      {/* cable from gear to the window, with a plug */}
      <path
        d="M80 136 C 104 128, 96 154, 122 146 C 140 140, 132 126, 144 121"
        stroke={ink}
        strokeWidth="2.4"
        strokeDasharray="1 6"
      />
      <path
        d="M140 124 L 150 116 M 144 128 L 154 120"
        stroke={ink}
        strokeWidth="2.4"
      />

      {/* lightning bolt = automation */}
      <path
        d="M286 64 L 266 102 L 282 102 L 270 140 L 304 94 L 287 94 L 299 64 Z"
        fill={accent}
        stroke={ink}
        strokeWidth="2.4"
      />
      <path
        d="M239 84 C 250 76, 252 92, 262 84"
        stroke={ink}
        strokeWidth="2.2"
        strokeDasharray="4 5"
      />

      {/* sparkles */}
      <path
        d="M92 30 L 95 39 L 104 42 L 95 45 L 92 54 L 89 45 L 80 42 L 89 39 Z"
        fill={accent}
        stroke={ink}
        strokeWidth="1.8"
      />
      <path
        d="M262 26 L 264 32 L 270 34 L 264 36 L 262 42 L 260 36 L 254 34 L 260 32 Z"
        stroke={ink}
        strokeWidth="1.8"
      />
      <path
        d="M210 150 C 216 146, 222 154, 228 150 S 240 146, 246 150"
        stroke={ink}
        strokeWidth="2.2"
      />
      <path
        d="M176 170 C 190 164, 204 176, 218 168"
        stroke={accent}
        strokeWidth="3"
      />
    </svg>
  );
}
