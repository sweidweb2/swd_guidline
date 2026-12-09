/**
 * Isometric skeleton of a blank CV page, for cards of CVs without
 * sections yet. Drawn flat, then projected with an isometric matrix.
 */
export function CvEmptyIllustration() {
  // Flat page is 140 × 180; the matrix lays it on an isometric floor.
  const iso = "matrix(0.866 0.5 -0.866 0.5 172 28)";
  const bar = "fill-foreground/12";
  return (
    <div
      aria-hidden
      className="absolute inset-0 flex items-center justify-center bg-[linear-gradient(160deg,color-mix(in_oklab,var(--primary)_10%,var(--muted)),var(--muted))]"
    >
      <svg
        viewBox="0 0 320 210"
        className="h-[86%] w-auto transition-transform duration-500 ease-out group-hover:-translate-y-1"
      >
        {/* soft floor shadow */}
        <ellipse
          cx="160"
          cy="172"
          rx="118"
          ry="26"
          className="fill-foreground/[0.06]"
        />
        {/* page thickness */}
        <g transform="translate(0 7)">
          <rect
            transform={iso}
            width="140"
            height="180"
            rx="7"
            className="fill-border"
          />
        </g>
        <g transform={iso}>
          <rect
            width="140"
            height="180"
            rx="7"
            className="fill-card stroke-border"
            strokeWidth="1"
          />
          <g className="motion-safe:animate-pulse">
            <circle cx="24" cy="24" r="10" className="fill-primary/30" />
            <rect
              x="42"
              y="15"
              width="70"
              height="8"
              rx="4"
              className="fill-foreground/20"
            />
            <rect x="42" y="28" width="48" height="6" rx="3" className={bar} />
            <rect
              x="12"
              y="45"
              width="116"
              height="2.5"
              rx="1.25"
              className="fill-primary/60"
            />

            <rect
              x="12"
              y="58"
              width="34"
              height="5"
              rx="2.5"
              className="fill-primary/45"
            />
            <rect x="12" y="69" width="116" height="4" rx="2" className={bar} />
            <rect x="12" y="77" width="104" height="4" rx="2" className={bar} />
            <rect x="12" y="85" width="110" height="4" rx="2" className={bar} />

            <rect
              x="12"
              y="101"
              width="28"
              height="5"
              rx="2.5"
              className="fill-primary/45"
            />
            <rect
              x="12"
              y="112"
              width="112"
              height="4"
              rx="2"
              className={bar}
            />
            <rect x="12" y="120" width="96" height="4" rx="2" className={bar} />

            <rect
              x="12"
              y="136"
              width="30"
              height="5"
              rx="2.5"
              className="fill-primary/45"
            />
            <rect x="12" y="147" width="26" height="8" rx="4" className={bar} />
            <rect x="42" y="147" width="30" height="8" rx="4" className={bar} />
            <rect x="76" y="147" width="22" height="8" rx="4" className={bar} />
          </g>
        </g>
        {/* "add" badge, resting on the page's right corner */}
        <g>
          <circle cx="262" cy="96" r="14" className="fill-primary" />
          <path
            d="M262 89v14M255 96h14"
            className="stroke-primary-foreground"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}
