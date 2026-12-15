/**
 * Finds and swaps the colors an SVG uses — for the recolor dialog. Colors are
 * grouped by their #rrggbb value; replacing keeps each use's own alpha.
 */

export type SvgColor = { hex: string; count: number };
/** Original #rrggbb → replacement #rrggbb. */
export type ColorMap = Record<string, string>;

/** Paint attributes / CSS properties that hold a color. */
const COLOR_RE =
  /(?<![\w-])(fill|stroke|stop-color|flood-color|lighting-color|color)(\s*=\s*["']\s*|\s*:\s*)(#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{3,4}\b|rgba?\([^)]*\)|[a-z]+\b)/gi;

const NAMED: Record<string, string> = {
  black: "#000000",
  white: "#ffffff",
  red: "#ff0000",
  green: "#008000",
  lime: "#00ff00",
  blue: "#0000ff",
  yellow: "#ffff00",
  orange: "#ffa500",
  purple: "#800080",
  gray: "#808080",
  grey: "#808080",
  silver: "#c0c0c0",
  maroon: "#800000",
  navy: "#000080",
  teal: "#008080",
  olive: "#808000",
  aqua: "#00ffff",
  cyan: "#00ffff",
  fuchsia: "#ff00ff",
  magenta: "#ff00ff",
  pink: "#ffc0cb",
  brown: "#a52a2a",
  gold: "#ffd700",
};

export const HEX_COLOR_RE = /^#[0-9a-f]{6}$/;

const toHex = (n: number) =>
  Math.round(Math.min(255, Math.max(0, n)))
    .toString(16)
    .padStart(2, "0");

type Parsed = { hex: string; alpha: string | null };

/** Normalizes one color token; null for none/url()/currentColor/unknown. */
function parseColor(token: string): Parsed | null {
  const value = token.trim().toLowerCase();
  if (value.startsWith("#")) {
    const digits =
      value.length <= 5
        ? [...value.slice(1)].map((c) => c + c).join("")
        : value.slice(1);
    return {
      hex: `#${digits.slice(0, 6)}`,
      alpha: digits.length === 8 ? digits.slice(6) : null,
    };
  }
  const rgb = /^rgba?\(([^)]*)\)$/.exec(value);
  if (rgb) {
    const parts = rgb[1]!.split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const channel = (p: string) =>
      p.endsWith("%")
        ? (Number.parseFloat(p) / 100) * 255
        : Number.parseFloat(p);
    const [r, g, b] = parts.slice(0, 3).map(channel);
    if ([r, g, b].some((n) => Number.isNaN(n))) return null;
    return {
      hex: `#${toHex(r!)}${toHex(g!)}${toHex(b!)}`,
      alpha: parts[3] ?? null,
    };
  }
  const named = NAMED[value];
  return named ? { hex: named, alpha: null } : null;
}

/** Rewrites a token with a new color, keeping its alpha and notation. */
function formatLike(token: string, parsed: Parsed, hex: string): string {
  if (parsed.alpha === null) return hex;
  if (token.trim().startsWith("#")) {
    return `${hex}${parsed.alpha.length === 1 ? parsed.alpha.repeat(2) : parsed.alpha}`;
  }
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${parsed.alpha})`;
}

/** Unique colors in the SVG, most used first. */
export function extractSvgColors(svg: string): SvgColor[] {
  const counts = new Map<string, number>();
  for (const match of svg.matchAll(COLOR_RE)) {
    const parsed = parseColor(match[3]!);
    if (parsed) counts.set(parsed.hex, (counts.get(parsed.hex) ?? 0) + 1);
  }
  return [...counts]
    .map(([hex, count]) => ({ hex, count }))
    .sort((a, b) => b.count - a.count || a.hex.localeCompare(b.hex));
}

/** Replaces every use of each mapped color; other markup is untouched. */
export function recolorSvg(svg: string, map: ColorMap): string {
  if (Object.keys(map).length === 0) return svg;
  return svg.replace(
    COLOR_RE,
    (match, prop: string, sep: string, token: string) => {
      const parsed = parseColor(token);
      const next = parsed && map[parsed.hex];
      return next && HEX_COLOR_RE.test(next)
        ? `${prop}${sep}${formatLike(token, parsed, next)}`
        : match;
    },
  );
}

/** Site palette offered as one-click picks (mirrors app/globals.css). */
export const THEME_SWATCHES = [
  { hex: "#0b8457", label: "Accent" },
  { hex: "#111111", label: "Dark" },
  { hex: "#191919", label: "Dark raised" },
  { hex: "#222222", label: "Dark soft" },
  { hex: "#52525b", label: "Muted text" },
  { hex: "#e4e4e7", label: "Light gray" },
  { hex: "#fafafa", label: "Off-white" },
  { hex: "#ffffff", label: "White" },
] as const;

function hsl(hex: string): { s: number; l: number } {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(
    (c) => c / 255,
  );
  const max = Math.max(r!, g!, b!);
  const min = Math.min(r!, g!, b!);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : l > 0.5 ? d / (2 - max - min) : d / (max + min);
  return { s, l };
}

/**
 * "Apply my theme": neutrals map to the site's darks / greys / lights by
 * lightness, and the most used accent color becomes the accent green. Other accents
 * (status greens, etc.) and pure white stay as they are.
 */
export function themeColorMap(colors: SvgColor[]): ColorMap {
  const map: ColorMap = {};
  let accentDone = false;
  for (const { hex } of colors) {
    const { s, l } = hsl(hex);
    const neutral = s < 0.15 || l < 0.06 || l > 0.97;
    let next: string | null = null;
    if (neutral) {
      if (l >= 0.985) next = null;
      else if (l >= 0.92) next = "#fafafa";
      else if (l >= 0.75) next = "#e4e4e7";
      else if (l >= 0.2) next = "#52525b";
      else next = "#111111";
    } else if (!accentDone) {
      accentDone = true;
      next = "#0b8457";
    }
    if (next && next !== hex) map[hex] = next;
  }
  return map;
}
