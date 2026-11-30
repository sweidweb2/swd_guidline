import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils";

import { SCOPE_DEFINITION_ACCENT } from "./config";

/**
 * Cover illustration for a doc card: a page with the document's
 * abbreviation and a symbol of what it is. The six core docs (fixed ids from
 * the content migration) get their own art; others get a generic page with
 * their initials.
 */

type Art = {
  abbr: string;
  accent: string;
  pastel: string;
  motif: (accent: string) => ReactNode;
};

const LINE = "var(--doc-line)";

const lines = (rows: { y: number; w: number }[], x = 92) =>
  rows.map((r) => (
    <rect key={r.y} x={x} y={r.y} width={r.w} height="4" rx="2" fill={LINE} />
  ));

const ART: Record<string, Art> = {
  // PRD — checklist of requirements
  "5c09e000-0000-4000-8000-000000000001": {
    abbr: "PRD",
    accent: "#6B7DB3",
    pastel: "#ECEFF8",
    motif: (a) => (
      <g>
        {[56, 74, 92].map((y, i) => (
          <g key={y}>
            <rect
              x="92"
              y={y - 5}
              width="11"
              height="11"
              rx="2.5"
              fill="none"
              stroke={a}
              strokeWidth="2"
            />
            {i < 2 ? (
              <path
                d={`M94.5 ${y + 0.5} l2.6 2.6 l5 -5.6`}
                fill="none"
                stroke={a}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
            <rect
              x="109"
              y={y - 1}
              width={i === 1 ? 30 : 40}
              height="4"
              rx="2"
              fill={LINE}
            />
          </g>
        ))}
        <circle
          cx="170"
          cy="96"
          r="13"
          fill="none"
          stroke={a}
          strokeWidth="4"
        />
        <path
          d="M179 105 l10 10"
          stroke={a}
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
    ),
  },
  // SOW — dashed boundary: what's in, what's out
  "5c09e000-0000-4000-8000-000000000002": {
    abbr: "SOW",
    accent: "#A68B6A",
    pastel: "#F5EBE0",
    motif: (a) => (
      <g>
        <rect
          x="88"
          y="48"
          width="64"
          height="40"
          rx="5"
          fill="none"
          stroke={a}
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        {lines([
          { y: 56, w: 44 },
          { y: 66, w: 36 },
          { y: 76, w: 48 },
        ])}
        <rect x="92" y="98" width="40" height="4" rx="2" fill={LINE} />
        <path
          d="M88 100 h48"
          stroke="#cc4125"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="172" cy="100" r="12" fill={a} />
        <path
          d="M166 100 l4 4 l8 -8"
          fill="none"
          stroke="#fff"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    ),
  },
  // Estimate — price rows + coin stack
  "5c09e000-0000-4000-8000-000000000003": {
    abbr: "EST",
    accent: "#3FA876",
    pastel: "#E5F6EC",
    motif: (a) => (
      <g>
        {[54, 66, 78].map((y) => (
          <g key={y}>
            <rect x="92" y={y} width="30" height="4" rx="2" fill={LINE} />
            <rect
              x="132"
              y={y}
              width="16"
              height="4"
              rx="2"
              fill={a}
              opacity="0.55"
            />
          </g>
        ))}
        <path d="M92 90 h56" stroke={LINE} strokeWidth="1.5" />
        <rect x="128" y="95" width="20" height="5" rx="2.5" fill={a} />
        {[110, 102, 94].map((y) => (
          <g key={y}>
            <ellipse
              cx="176"
              cy={y + 6}
              rx="16"
              ry="6"
              fill={a}
              opacity="0.85"
            />
            <ellipse cx="176" cy={y} rx="16" ry="6" fill={a} />
          </g>
        ))}
        <text
          x="176"
          y="98"
          textAnchor="middle"
          fontSize="10"
          fontWeight="700"
          fill="#fff"
        >
          $
        </text>
      </g>
    ),
  },
  // Timeline — gantt bars + milestone flag
  "5c09e000-0000-4000-8000-000000000004": {
    abbr: "PLAN",
    accent: "#D49A4A",
    pastel: "#FFF1E0",
    motif: (a) => (
      <g>
        {[0, 1, 2, 3].map((i) => (
          <line
            key={i}
            x1={96 + i * 16}
            y1="50"
            x2={96 + i * 16}
            y2="106"
            stroke={LINE}
            strokeWidth="1"
            strokeDasharray="2 3"
          />
        ))}
        <rect
          x="92"
          y="54"
          width="26"
          height="8"
          rx="4"
          fill={a}
          opacity="0.55"
        />
        <rect
          x="106"
          y="68"
          width="30"
          height="8"
          rx="4"
          fill={a}
          opacity="0.75"
        />
        <rect x="124" y="82" width="24" height="8" rx="4" fill={a} />
        <path d="M150 100 l5 -5 l5 5 l-5 5 z" fill={a} />
        <path
          d="M178 112 V76"
          stroke={a}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M178 77 h17 l-5 7 l5 7 h-17 z" fill={a} />
      </g>
    ),
  },
  // Contract — signature + seal
  "5c09e000-0000-4000-8000-000000000005": {
    abbr: "MSA",
    accent: "#C47890",
    pastel: "#FCEEF2",
    motif: (a) => (
      <g>
        {lines([
          { y: 52, w: 52 },
          { y: 62, w: 44 },
          { y: 72, w: 50 },
        ])}
        <path
          d="M94 96 c6 -10 10 -10 12 0 s6 8 10 -2 s6 -8 9 2 s5 6 10 -3"
          fill="none"
          stroke={a}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path d="M92 102 h54" stroke={LINE} strokeWidth="1.5" />
        <circle cx="174" cy="96" r="15" fill={a} />
        <circle
          cx="174"
          cy="96"
          r="10.5"
          fill="none"
          stroke="#fff"
          strokeWidth="1.5"
          strokeDasharray="2 2"
        />
        <path
          d="M168 96 l4 4 l8 -8"
          fill="none"
          stroke="#fff"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M166 109 l-4 14 l7 -4 l3 7 l3 -14" fill={a} />
      </g>
    ),
  },
  // NDA — redacted lines + padlock
  "5c09e000-0000-4000-8000-000000000006": {
    abbr: "NDA",
    accent: "#5B6B7F",
    pastel: "#E9EDF2",
    motif: (a) => (
      <g>
        <rect
          x="92"
          y="52"
          width="48"
          height="6"
          rx="1.5"
          fill={a}
          opacity="0.85"
        />
        {lines([{ y: 64, w: 40 }])}
        <rect
          x="92"
          y="74"
          width="34"
          height="6"
          rx="1.5"
          fill={a}
          opacity="0.85"
        />
        {lines([{ y: 86, w: 44 }])}
        <path
          d="M166 92 v-8 a10 10 0 0 1 20 0 v8"
          fill="none"
          stroke={a}
          strokeWidth="4.5"
        />
        <rect x="160" y="90" width="32" height="26" rx="5" fill={a} />
        <circle cx="176" cy="101" r="3.5" fill="#fff" />
        <rect x="174.6" y="102" width="2.8" height="7" rx="1.4" fill="#fff" />
      </g>
    ),
  },
};

function initials(name: string) {
  return (
    name
      .replace(/\(.*?\)/g, "")
      .split(/[\s/&-]+/)
      .filter((w) => /^[A-Za-z]/.test(w))
      .slice(0, 3)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "DOC"
  );
}

export function DocCoverArt({
  docId,
  coverName,
  className,
}: {
  docId: string;
  coverName: string;
  className?: string;
}) {
  const art = ART[docId];
  const accent = art?.accent ?? SCOPE_DEFINITION_ACCENT;
  const pastel = art?.pastel ?? "#F5EBE0";
  const abbr = art?.abbr ?? initials(coverName);
  const tabWidth = 14 + abbr.length * 8;

  return (
    <div
      aria-hidden
      className={cn(
        "doc-cover-art relative flex aspect-[16/9] items-center justify-center overflow-hidden rounded-lg",
        "[--doc-line:#d7dae2] [--doc-sheet:#ffffff] dark:[--doc-line:#3d3d3d] dark:[--doc-sheet:#262626]",
        className,
      )}
      style={
        { "--doc-accent": accent, "--doc-pastel": pastel } as CSSProperties
      }
    >
      <svg
        viewBox="0 0 240 135"
        className="h-full w-full transition-transform duration-500 ease-out group-hover:-translate-y-0.5 group-hover:scale-[1.03]"
      >
        {/* page with folded corner */}
        <g filter={`url(#doc-shadow-${docId})`}>
          <path
            d="M84 16 h58 l14 14 v86 a6 6 0 0 1 -6 6 h-66 a6 6 0 0 1 -6 -6 v-94 a6 6 0 0 1 6 -6 z"
            fill="var(--doc-sheet)"
          />
        </g>
        <path
          d="M142 16 v10 a4 4 0 0 0 4 4 h10 z"
          fill={accent}
          opacity="0.35"
        />
        {/* abbreviation tab */}
        <rect x="70" y="24" width={tabWidth} height="20" rx="5" fill={accent} />
        <text
          x={70 + tabWidth / 2}
          y="38"
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          letterSpacing="1"
          fill="#fff"
        >
          {abbr}
        </text>
        {art ? (
          art.motif(accent)
        ) : (
          <g>
            {lines([
              { y: 56, w: 52 },
              { y: 68, w: 44 },
              { y: 80, w: 50 },
              { y: 92, w: 36 },
            ])}
          </g>
        )}
        <defs>
          <filter
            id={`doc-shadow-${docId}`}
            x="-20%"
            y="-20%"
            width="140%"
            height="150%"
          >
            <feDropShadow dx="0" dy="4" stdDeviation="5" floodOpacity="0.12" />
          </filter>
        </defs>
      </svg>
    </div>
  );
}
