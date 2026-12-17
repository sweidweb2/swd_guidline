/**
 * Text colors offered by the rich-text editor — the Google Docs palette
 * (10 columns × 8 rows). Only these colors survive sanitizing.
 */

const HUES = [
  "red berry",
  "red",
  "orange",
  "yellow",
  "green",
  "cyan",
  "cornflower blue",
  "blue",
  "purple",
  "magenta",
] as const;

const GRAYS: [string, string][] = [
  ["#000000", "black"],
  ["#434343", "dark gray 4"],
  ["#666666", "dark gray 3"],
  ["#999999", "dark gray 2"],
  ["#b7b7b7", "dark gray 1"],
  ["#cccccc", "gray"],
  ["#d9d9d9", "light gray 1"],
  ["#efefef", "light gray 2"],
  ["#f3f3f3", "light gray 3"],
  ["#ffffff", "white"],
];

const SHADES: [string, string[]][] = [
  [
    "",
    [
      "#980000",
      "#ff0000",
      "#ff9900",
      "#ffff00",
      "#00ff00",
      "#00ffff",
      "#4a86e8",
      "#0000ff",
      "#9900ff",
      "#ff00ff",
    ],
  ],
  [
    "light 3",
    [
      "#e6b8af",
      "#f4cccc",
      "#fce5cd",
      "#fff2cc",
      "#d9ead3",
      "#d0e0e3",
      "#c9daf8",
      "#cfe2f3",
      "#d9d2e9",
      "#ead1dc",
    ],
  ],
  [
    "light 2",
    [
      "#dd7e6b",
      "#ea9999",
      "#f9cb9c",
      "#ffe599",
      "#b6d7a8",
      "#a2c4c9",
      "#a4c2f4",
      "#9fc5e8",
      "#b4a7d6",
      "#d5a6bd",
    ],
  ],
  [
    "light 1",
    [
      "#cc4125",
      "#e06666",
      "#f6b26b",
      "#ffd966",
      "#93c47d",
      "#76a5af",
      "#6d9eeb",
      "#6fa8dc",
      "#8e7cc3",
      "#c27ba0",
    ],
  ],
  [
    "dark 1",
    [
      "#a61c00",
      "#cc0000",
      "#e69138",
      "#f1c232",
      "#6aa84f",
      "#45818e",
      "#3c78d8",
      "#3d85c6",
      "#674ea7",
      "#a64d79",
    ],
  ],
  [
    "dark 2",
    [
      "#85200c",
      "#990000",
      "#b45f06",
      "#bf9000",
      "#38761d",
      "#134f5c",
      "#1155cc",
      "#0b5394",
      "#351c75",
      "#741b47",
    ],
  ],
  [
    "dark 3",
    [
      "#5b0f00",
      "#660000",
      "#783f04",
      "#7f6000",
      "#274e13",
      "#0c343d",
      "#1c4587",
      "#073763",
      "#20124d",
      "#4c1130",
    ],
  ],
];

export type PaletteColor = { hex: string; name: string };

/** Palette rows, top to bottom, as shown in the picker. */
export const TEXT_COLOR_ROWS: PaletteColor[][] = [
  GRAYS.map(([hex, name]) => ({ hex, name })),
  ...SHADES.map(([shade, hexes]) =>
    hexes.map((hex, i) => ({
      hex,
      name: shade ? `${shade} ${HUES[i]}` : HUES[i],
    })),
  ),
];

const PALETTE = new Set(TEXT_COLOR_ROWS.flat().map((c) => c.hex));

/**
 * Normalize a CSS color (hex `#abc`/`#aabbcc` or `rgb(r, g, b)`) to a
 * lowercase 6-digit hex. Returns null when it isn't a palette color.
 */
export function toPaletteHex(value: string | null | undefined): string | null {
  if (!value) return null;
  const v = value.trim().toLowerCase();

  let hex: string | null = null;
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(v);
  const long = /^#[0-9a-f]{6}$/.exec(v);
  const rgb = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/.exec(
    v,
  );

  if (long) hex = v;
  else if (short)
    hex = `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  else if (rgb) {
    const parts = rgb.slice(1, 4).map(Number);
    if (parts.some((n) => n > 255)) return null;
    hex = `#${parts.map((n) => n.toString(16).padStart(2, "0")).join("")}`;
  }

  return hex && PALETTE.has(hex) ? hex : null;
}

export function isPaletteColor(value: string): boolean {
  return toPaletteHex(value) !== null;
}

/**
 * Highlighter colors (text background) — soft palette tones that keep dark
 * text readable. Only these survive sanitizing as `background-color`.
 */
export const HIGHLIGHT_COLORS: PaletteColor[] = [
  { hex: "#ffe599", name: "yellow" },
  { hex: "#b6d7a8", name: "green" },
  { hex: "#9fc5e8", name: "blue" },
  { hex: "#b4a7d6", name: "purple" },
  { hex: "#ea9999", name: "red" },
  { hex: "#f9cb9c", name: "orange" },
];

const HIGHLIGHTS = new Set(HIGHLIGHT_COLORS.map((c) => c.hex));

/** Normalized highlight hex, or null when it isn't one of HIGHLIGHT_COLORS. */
export function toHighlightHex(
  value: string | null | undefined,
): string | null {
  const hex = toPaletteHex(value);
  return hex && HIGHLIGHTS.has(hex) ? hex : null;
}
