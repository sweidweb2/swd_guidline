/**
 * Isometric illustrations for the project lifecycle cards.
 *
 * Every scene is built from real 3D coordinates (x → down-right,
 * y → down-left, z → up) projected with a 2:1 pixel-isometric camera, so all
 * ten share one grid, one light direction (from the back-left: tops lightest,
 * left faces mid, right faces darkest) and one stroke weight.
 * Draw order is back-to-front by hand (lower x + y first).
 */

import type { ReactNode } from "react";

type IllustProps = { className?: string };
type V3 = readonly [number, number, number];
type V2 = readonly [number, number];

/* ------------------------------------------------------------------ */
/* Projection + colour helpers                                          */
/* ------------------------------------------------------------------ */

const OX = 90;
const OY = 80;

function project([x, y, z]: V3): V2 {
  return [OX + (x - y), OY + (x + y) / 2 - z];
}

const fmt = (n: number) => Number(n.toFixed(2));

function pt(p: V3) {
  const [x, y] = project(p);
  return `${fmt(x)} ${fmt(y)}`;
}

function polyPath(points: readonly V3[]) {
  return `M${points.map(pt).join(" L")} Z`;
}

function linePath(points: readonly V3[]) {
  return `M${points.map(pt).join(" L")}`;
}

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (shift: number) => {
    const ca = (pa >> shift) & 255;
    const cb = (pb >> shift) & 255;
    return Math.round(ca + (cb - ca) * t);
  };
  const out = (ch(16) << 16) | (ch(8) << 8) | ch(0);
  return `#${out.toString(16).padStart(6, "0")}`;
}

type Tone = { top: string; left: string; right: string; line: string };

/** Three face shades + outline from one base colour. */
function tone(base: string, lift = 0): Tone {
  return {
    top: mix(base, "#ffffff", 0.5 + lift),
    left: mix(base, "#ffffff", 0.16 + lift),
    right: mix(base, "#000000", 0.1 - lift / 2),
    line: mix(base, "#000000", 0.48),
  };
}

const PAPER: Tone = {
  top: "#ffffff",
  left: "#eef0f4",
  right: "#dadfe6",
  line: "#5d6675",
};

const INK: Tone = {
  top: "#3a4152",
  left: "#262c39",
  right: "#1c212c",
  line: "#11141b",
};

const STROKE = 0.85;

/* ------------------------------------------------------------------ */
/* Primitives                                                           */
/* ------------------------------------------------------------------ */

function Frame({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="20 7 140 109"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {children}
    </svg>
  );
}

function Face({
  points,
  fill,
  line,
  width = STROKE,
  opacity,
}: {
  points: readonly V3[];
  fill: string;
  line?: string;
  width?: number;
  opacity?: number;
}) {
  return (
    <path
      d={polyPath(points)}
      fill={fill}
      stroke={line ?? "none"}
      strokeWidth={line ? width : undefined}
      opacity={opacity}
    />
  );
}

function Line({
  points,
  color,
  width = 1.4,
  dash,
  opacity,
}: {
  points: readonly V3[];
  color: string;
  width?: number;
  dash?: string;
  opacity?: number;
}) {
  return (
    <path
      d={linePath(points)}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      opacity={opacity}
    />
  );
}

/** Axis-aligned box: `at` is the min corner, `size` is [w (x), d (y), h (z)]. */
function Box({
  at: [x, y, z],
  size: [w, d, h],
  tone: t,
  shine = true,
}: {
  at: V3;
  size: V3;
  tone: Tone;
  shine?: boolean;
}) {
  const top: V3[] = [
    [x, y, z + h],
    [x + w, y, z + h],
    [x + w, y + d, z + h],
    [x, y + d, z + h],
  ];
  const left: V3[] = [
    [x, y + d, z],
    [x + w, y + d, z],
    [x + w, y + d, z + h],
    [x, y + d, z + h],
  ];
  const right: V3[] = [
    [x + w, y, z],
    [x + w, y + d, z],
    [x + w, y + d, z + h],
    [x + w, y, z + h],
  ];
  return (
    <g>
      <Face points={left} fill={t.left} line={t.line} />
      <Face points={right} fill={t.right} line={t.line} />
      <Face points={top} fill={t.top} line={t.line} />
      {shine && h > 1.5 ? (
        <Line
          points={[
            [x + 0.6, y + d, z + h - 0.6],
            [x + w, y + d, z + h - 0.6],
          ]}
          color="#ffffff"
          width={0.7}
          opacity={0.55}
        />
      ) : null}
    </g>
  );
}

/** Soft contact shadow of a footprint, cast toward the front-right. */
function Shadow({
  at: [x, y, z],
  size: [w, d],
  offset = 4,
}: {
  at: V3;
  size: V2;
  offset?: number;
}) {
  return (
    <Face
      points={[
        [x + offset, y + 1, z + 0.05],
        [x + w + offset, y + 1, z + 0.05],
        [x + w + offset, y + d + 1.5, z + 0.05],
        [x + offset, y + d + 1.5, z + 0.05],
      ]}
      fill="#0f172a"
      opacity={0.09}
    />
  );
}

/** Upright cylinder (axis = z). Optional ring bands for stacked coins etc. */
function Cylinder({
  center: [cx, cy, z],
  r,
  h,
  tone: t,
  bands = 0,
  topFill,
}: {
  center: V3;
  r: number;
  h: number;
  tone: Tone;
  bands?: number;
  topFill?: string;
}) {
  const [sx, sy] = project([cx, cy, z]);
  const rx = r * Math.SQRT2;
  const ry = r / Math.SQRT2;
  const yb = sy;
  const yt = sy - h;
  const side = `M${fmt(sx - rx)} ${fmt(yt)} L${fmt(sx - rx)} ${fmt(yb)} A${fmt(rx)} ${fmt(ry)} 0 0 0 ${fmt(sx + rx)} ${fmt(yb)} L${fmt(sx + rx)} ${fmt(yt)} Z`;
  const rightHalf = `M${fmt(sx)} ${fmt(yt + ry)} L${fmt(sx)} ${fmt(yb + ry)} A${fmt(rx)} ${fmt(ry)} 0 0 0 ${fmt(sx + rx)} ${fmt(yb)} L${fmt(sx + rx)} ${fmt(yt)} A${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(sx)} ${fmt(yt + ry)} Z`;
  const bandLines = Array.from({ length: bands }, (_, i) => {
    const yy = yb - ((i + 1) * h) / (bands + 1);
    return `M${fmt(sx - rx)} ${fmt(yy)} A${fmt(rx)} ${fmt(ry)} 0 0 0 ${fmt(sx + rx)} ${fmt(yy)}`;
  });
  return (
    <g>
      <path d={side} fill={t.left} />
      <path d={rightHalf} fill={t.right} />
      <path d={side} stroke={t.line} strokeWidth={STROKE} />
      {bandLines.map((d) => (
        <path key={d} d={d} stroke={t.line} strokeWidth={0.6} opacity={0.55} />
      ))}
      <ellipse
        cx={fmt(sx)}
        cy={fmt(yt)}
        rx={fmt(rx)}
        ry={fmt(ry)}
        fill={topFill ?? t.top}
        stroke={t.line}
        strokeWidth={STROKE}
      />
    </g>
  );
}

/** 2D outline (u, v) laid on the vertical plane y = const (faces lower-left). */
function onPlaneY(y: number, [ox, oz]: V2, pts: readonly V2[]): V3[] {
  return pts.map(([u, v]) => [ox + u, y, oz + v] as const);
}

/** 2D outline (u, v) laid on the floor plane z = const. */
function onFloor(z: number, [ox, oy]: V2, pts: readonly V2[]): V3[] {
  return pts.map(([u, v]) => [ox + u, oy + v, z] as const);
}

function circlePts(r: number, n = 40, start = 0): V2[] {
  return Array.from({ length: n }, (_, i) => {
    const a = start + (i / n) * Math.PI * 2;
    return [Math.cos(a) * r, Math.sin(a) * r] as const;
  });
}

function gearPts(r: number, teeth: number, depth: number): V2[] {
  const pts: V2[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i += 1) {
    const a = i * step;
    const q = step / 4;
    for (const [aa, rr] of [
      [a - q * 1.1, r - depth],
      [a - q * 0.55, r],
      [a + q * 0.55, r],
      [a + q * 1.1, r - depth],
    ] as const) {
      pts.push([Math.cos(aa) * rr, Math.sin(aa) * rr]);
    }
  }
  return pts;
}

/** Shape on plane y with a visible thickness (back copy drawn first). */
function Plate({
  y,
  at,
  pts,
  depth = 2.5,
  tone: t,
  hole,
}: {
  y: number;
  at: V2;
  pts: readonly V2[];
  depth?: number;
  tone: Tone;
  hole?: { r: number; fill: string };
}) {
  const back = onPlaneY(y - depth, at, pts);
  const front = onPlaneY(y, at, pts);
  return (
    <g>
      <Face points={back} fill={t.right} line={t.line} />
      {/* side walls: connect back and front silhouettes */}
      {front.map((p, i) => {
        const j = (i + 1) % front.length;
        return (
          <Face
            key={i}
            points={[back[i], back[j], front[j], p]}
            fill={t.right}
          />
        );
      })}
      <Face points={front} fill={t.left} line={t.line} />
      {hole ? (
        <Face
          points={onPlaneY(y + 0.01, at, circlePts(hole.r, 28))}
          fill={hole.fill}
          line={t.line}
        />
      ) : null}
    </g>
  );
}

/** Text lying on the floor plane z (reads along +x). */
function FloorText({
  z,
  at: [u, v],
  children,
  size,
  color,
}: {
  z: number;
  at: V2;
  children: string;
  size: number;
  color: string;
}) {
  return (
    <text
      transform={`matrix(1 0.5 -1 0.5 ${OX} ${OY - z})`}
      x={u}
      y={v}
      fontSize={size}
      fontWeight={800}
      fill={color}
      textAnchor="middle"
      dominantBaseline="central"
      fontFamily="ui-sans-serif, system-ui, sans-serif"
    >
      {children}
    </text>
  );
}

function Sparkle({
  at: [x, y],
  color,
  s = 3.5,
}: {
  at: V2;
  color: string;
  s?: number;
}) {
  return (
    <path
      d={`M${x} ${y - s} V${y + s} M${x - s} ${y} H${x + s}`}
      stroke={color}
      strokeWidth={1.5}
    />
  );
}

/** Shared stage: ground shadow + low plinth tinted with the step colour. */
function Stage({ accent, children }: { accent: string; children: ReactNode }) {
  const plinth: Tone = {
    top: mix(accent, "#ffffff", 0.88),
    left: mix(accent, "#ffffff", 0.66),
    right: mix(accent, "#ffffff", 0.5),
    line: mix(accent, "#000000", 0.25),
  };
  return (
    <>
      <path
        d={polyPath([
          [-24, -26, 0],
          [34, -26, 0],
          [34, 32, 0],
          [-24, 32, 0],
        ])}
        fill="#0f172a"
        opacity={0.07}
        className="dark:opacity-[0.35]"
      />
      <Box at={[-28, -28, 0]} size={[56, 56, 5]} tone={plinth} />
      {children}
    </>
  );
}

const FLOOR = 5;

/* ------------------------------------------------------------------ */
/* 01 · Client discovery — research board, notes, magnifier             */
/* ------------------------------------------------------------------ */

export function IllustDiscover({ className }: IllustProps) {
  const a = "#4FA8C0";
  const t = tone(a);
  return (
    <Frame className={className}>
      <Stage accent={a}>
        <Shadow at={[-26, -24, FLOOR]} size={[40, 5]} />
        {/* Persona board */}
        <Box at={[-26, -26, FLOOR]} size={[40, 4, 34]} tone={PAPER} />
        <Face
          points={onPlaneY(-21.99, [-20, FLOOR + 18], circlePts(6.5, 32))}
          fill={t.top}
          line={t.line}
        />
        <Face
          points={onPlaneY(
            -21.98,
            [-20, FLOOR + 16.5],
            [
              [-4, -4],
              [4, -4],
              [3, 0],
              [-3, 0],
            ],
          )}
          fill={a}
        />
        <Face
          points={onPlaneY(-21.98, [-20, FLOOR + 21], circlePts(2.4, 20))}
          fill={a}
        />
        <Line
          points={[
            [-10, -21.98, FLOOR + 25],
            [8, -21.98, FLOOR + 25],
          ]}
          color={t.line}
          width={1.6}
        />
        <Line
          points={[
            [-10, -21.98, FLOOR + 20],
            [4, -21.98, FLOOR + 20],
          ]}
          color="#aab3c0"
          width={1.4}
        />
        <Line
          points={[
            [-10, -21.98, FLOOR + 15],
            [6, -21.98, FLOOR + 15],
          ]}
          color="#aab3c0"
          width={1.4}
        />
        {/* insight bars */}
        {[4, 8, 6, 10].map((h, i) => (
          <Face
            key={i}
            points={onPlaneY(
              -21.98,
              [-20 + i * 6, FLOOR + 4],
              [
                [0, 0],
                [3.6, 0],
                [3.6, h - 1],
                [0, h - 1],
              ],
            )}
            fill={i === 3 ? a : t.top}
          />
        ))}

        {/* Sticky notes on the floor */}
        <Shadow at={[-28, 6, FLOOR]} size={[16, 14]} offset={2} />
        <Box
          at={[-28, 6, FLOOR]}
          size={[15, 13, 1.2]}
          tone={tone("#F2C94C", 0.1)}
        />
        <Box at={[-25, 2, FLOOR + 1.2]} size={[15, 13, 1.2]} tone={PAPER} />
        <Line
          points={[
            [-22, 5.5, FLOOR + 2.45],
            [-13, 5.5, FLOOR + 2.45],
          ]}
          color={a}
          width={1.2}
        />
        <Line
          points={[
            [-22, 9, FLOOR + 2.45],
            [-15, 9, FLOOR + 2.45],
          ]}
          color="#aab3c0"
          width={1.2}
        />

        {/* Magnifier */}
        <Shadow at={[4, 8, FLOOR]} size={[22, 6]} offset={6} />
        <Line
          points={[
            [16, 12, FLOOR + 15],
            [27, 12, FLOOR + 3],
          ]}
          color={t.line}
          width={6.5}
        />
        <Line
          points={[
            [16, 12, FLOOR + 15],
            [27, 12, FLOOR + 3],
          ]}
          color={t.right}
          width={4}
        />
        <Plate
          y={12}
          at={[8, FLOOR + 22]}
          pts={circlePts(11.5, 44)}
          depth={2.4}
          tone={t}
          hole={{ r: 8.6, fill: "#e9f7fb" }}
        />
        <Face
          points={onPlaneY(
            12.02,
            [8, FLOOR + 22],
            [
              [-5, 3.5],
              [-2, 6.2],
              [-1.2, 5.2],
              [-4, 2.5],
            ],
          )}
          fill="#ffffff"
          opacity={0.9}
        />
      </Stage>
      <Sparkle at={[150, 30]} color={a} />
      <circle cx="30" cy="40" r="2" fill={t.top} />
    </Frame>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Scope definition — checklist clipboard, boxed deliverable, flag  */
/* ------------------------------------------------------------------ */

export function IllustScope({ className }: IllustProps) {
  const a = "#A68B6A";
  const t = tone(a);
  const card = tone("#C9A57A", 0.05);
  const z0 = FLOOR + 3.2;
  return (
    <Frame className={className}>
      <Stage accent={a}>
        {/* Boundary flag */}
        <Line
          points={[
            [20, -26, FLOOR],
            [20, -26, FLOOR + 34],
          ]}
          color={t.line}
          width={1.6}
        />
        <Face
          points={onPlaneY(
            -26,
            [20, FLOOR + 22],
            [
              [0, 12],
              [13, 9],
              [9, 6],
              [13, 3],
              [0, 0],
            ],
          )}
          fill={a}
          line={t.line}
        />
        <Face
          points={onFloor(FLOOR + 0.05, [20, -26], circlePts(2.4, 20))}
          fill={t.line}
        />

        {/* Clipboard */}
        <Shadow at={[-26, -20, FLOOR]} size={[32, 44]} />
        <Box at={[-26, -20, FLOOR]} size={[32, 44, 2]} tone={card} />
        <Box
          at={[-23.5, -16, FLOOR + 2]}
          size={[27, 37, 1.2]}
          tone={PAPER}
          shine={false}
        />
        <Box
          at={[-15, -23, FLOOR + 2]}
          size={[11, 6, 3]}
          tone={tone("#7c6a55")}
        />
        {[-10, -1, 8].map((row, i) => (
          <g key={row}>
            <Face
              points={onFloor(
                z0 + 0.02,
                [-20, row],
                [
                  [0, 0],
                  [5, 0],
                  [5, 5],
                  [0, 5],
                ],
              )}
              fill={i < 2 ? "#3FA876" : "#ffffff"}
              line={i < 2 ? "#2b7a55" : "#aab3c0"}
            />
            {i < 2 ? (
              <Line
                points={onFloor(
                  z0 + 0.04,
                  [-20, row],
                  [
                    [1.2, 2.6],
                    [2.3, 3.8],
                    [4, 1.2],
                  ],
                )}
                color="#ffffff"
                width={1.1}
              />
            ) : null}
            <Line
              points={onFloor(
                z0 + 0.03,
                [-20, row],
                [
                  [8, 2.5],
                  [i === 1 ? 17 : 20, 2.5],
                ],
              )}
              color={i === 2 ? "#c3cad4" : "#8c96a5"}
              width={1.5}
            />
          </g>
        ))}

        {/* Deliverable box */}
        <Shadow at={[10, 4, FLOOR]} size={[18, 18]} />
        <Box at={[10, 4, FLOOR]} size={[18, 18, 15]} tone={card} />
        <Face
          points={[
            [17, 4, FLOOR + 15.02],
            [21, 4, FLOOR + 15.02],
            [21, 22, FLOOR + 15.02],
            [17, 22, FLOOR + 15.02],
          ]}
          fill={mix("#C9A57A", "#ffffff", 0.75)}
        />
        <Face
          points={[
            [17, 22.02, FLOOR + 15],
            [21, 22.02, FLOOR + 15],
            [21, 22.02, FLOOR + 9],
            [17, 22.02, FLOOR + 9],
          ]}
          fill={mix("#C9A57A", "#ffffff", 0.6)}
        />
        <Face
          points={[
            [28.02, 7, FLOOR + 5],
            [28.02, 13, FLOOR + 5],
            [28.02, 13, FLOOR + 10],
            [28.02, 7, FLOOR + 10],
          ]}
          fill="#ffffff"
          opacity={0.85}
        />
      </Stage>
      <Sparkle at={[34, 36]} color={a} />
    </Frame>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · Pricing — coin stacks, invoice, price tag                       */
/* ------------------------------------------------------------------ */

export function IllustPricing({ className }: IllustProps) {
  const a = "#3FA876";
  const t = tone(a);
  const gold = tone("#E0B13E", 0.04);
  return (
    <Frame className={className}>
      <Stage accent={a}>
        {/* Invoice */}
        <Shadow at={[-28, -10, FLOOR]} size={[18, 26]} offset={2} />
        <Box at={[-28, -10, FLOOR]} size={[18, 26, 1.2]} tone={PAPER} />
        {[-6, -2, 2].map((v, i) => (
          <Line
            key={v}
            points={[
              [-25, v, FLOOR + 1.25],
              [i === 0 ? -15 : -17, v, FLOOR + 1.25],
            ]}
            color={i === 0 ? a : "#b4bcc8"}
            width={1.3}
          />
        ))}
        <Line
          points={[
            [-25, 9, FLOOR + 1.25],
            [-14, 9, FLOOR + 1.25],
          ]}
          color={t.line}
          width={1.8}
        />

        {/* Coin stacks */}
        <Cylinder
          center={[-4, -18, FLOOR]}
          r={8}
          h={12}
          tone={gold}
          bands={3}
        />
        <Cylinder
          center={[14, -10, FLOOR]}
          r={8}
          h={20}
          tone={gold}
          bands={5}
        />
        <FloorText z={FLOOR + 20} at={[14, -10]} size={9} color={gold.line}>
          $
        </FloorText>
        <Cylinder center={[0, 4, FLOOR]} r={10} h={30} tone={t} bands={7} />
        <FloorText z={FLOOR + 30} at={[0, 4]} size={11} color="#ffffff">
          $
        </FloorText>

        {/* Price tag */}
        <Plate
          y={22}
          at={[8, FLOOR + 4]}
          pts={[
            [0, 0],
            [14, 0],
            [18, 6],
            [14, 12],
            [0, 12],
          ]}
          depth={1.6}
          tone={tone("#F2C94C", 0.12)}
          hole={undefined}
        />
        <Face
          points={onPlaneY(22.02, [22, FLOOR + 10], circlePts(1.4, 16))}
          fill="#ffffff"
          line={tone("#F2C94C").line}
        />
        <Line
          points={[
            [11, 22.03, FLOOR + 12],
            [18, 22.03, FLOOR + 12],
          ]}
          color={tone("#F2C94C").line}
          width={1.4}
        />
        <Line
          points={[
            [11, 22.03, FLOOR + 8],
            [16, 22.03, FLOOR + 8],
          ]}
          color={tone("#F2C94C").line}
          width={1.2}
          opacity={0.6}
        />
      </Stage>
      <Sparkle at={[44, 30]} color={a} />
      <circle cx="150" cy="44" r="2.2" fill={t.top} />
    </Frame>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · UI / UX design — floating screen layers + swatches              */
/* ------------------------------------------------------------------ */

export function IllustDesign({ className }: IllustProps) {
  const a = "#C47890";
  const t = tone(a);
  const z1 = FLOOR + 30;
  return (
    <Frame className={className}>
      <Stage accent={a}>
        <Shadow at={[-22, -24, FLOOR]} size={[40, 32]} offset={6} />
        {/* Wireframe layer */}
        <Box
          at={[-22, -24, FLOOR + 6]}
          size={[40, 32, 1.5]}
          tone={tone(a, 0.3)}
        />
        {/* Middle layer */}
        <Box
          at={[-20, -22, FLOOR + 17]}
          size={[40, 32, 1.5]}
          tone={tone("#7C8FD0", 0.28)}
        />
        {/* Final screen */}
        <Box at={[-18, -20, z1 - 1.5]} size={[40, 32, 1.5]} tone={PAPER} />
        <Face
          points={onFloor(
            z1 + 0.02,
            [-18, -20],
            [
              [0, 0],
              [40, 0],
              [40, 5],
              [0, 5],
            ],
          )}
          fill={a}
        />
        <Face
          points={onFloor(
            z1 + 0.02,
            [-14, -11],
            [
              [0, 0],
              [16, 0],
              [16, 14],
              [0, 14],
            ],
          )}
          fill={t.top}
          line={t.left}
          width={0.6}
        />
        <Face
          points={onFloor(
            z1 + 0.03,
            [-10, -7],
            [
              [0, 6],
              [4, 2],
              [7, 5],
              [9, 3.5],
              [12, 6],
              [12, 8],
              [0, 8],
            ],
          )}
          fill={t.left}
        />
        {[-10, -6].map((v, i) => (
          <Line
            key={v}
            points={[
              [6, v, z1 + 0.03],
              [i === 0 ? 17 : 14, v, z1 + 0.03],
            ]}
            color={i === 0 ? "#5d6675" : "#b4bcc8"}
            width={1.4}
          />
        ))}
        <Face
          points={onFloor(
            z1 + 0.03,
            [6, -1],
            [
              [0, 0],
              [11, 0],
              [11, 4],
              [0, 4],
            ],
          )}
          fill={a}
        />

        {/* Swatches */}
        <Cylinder center={[18, 10, FLOOR]} r={4} h={2.5} tone={t} />
        <Cylinder
          center={[8, 17, FLOOR]}
          r={4}
          h={2.5}
          tone={tone("#7C8FD0")}
        />
        <Cylinder
          center={[21, 21, FLOOR]}
          r={4}
          h={2.5}
          tone={tone("#F2C94C")}
        />
      </Stage>
      <Sparkle at={[152, 28]} color={a} />
      <circle cx="28" cy="46" r="2" fill={t.left} />
    </Frame>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · Technical planning — services graph + database                  */
/* ------------------------------------------------------------------ */

export function IllustPlanning({ className }: IllustProps) {
  const a = "#6B7DB3";
  const t = tone(a);
  const z = FLOOR + 0.06;
  return (
    <Frame className={className}>
      <Stage accent={a}>
        {/* blueprint grid */}
        {[-20, -10, 0, 10, 20].map((g) => (
          <g key={g} opacity={0.35}>
            <Line
              points={[
                [g, -27, z],
                [g, 27, z],
              ]}
              color={t.left}
              width={0.5}
            />
            <Line
              points={[
                [-27, g, z],
                [27, g, z],
              ]}
              color={t.left}
              width={0.5}
            />
          </g>
        ))}
        {/* connectors */}
        <Line
          points={[
            [-16, -14, z],
            [12, -14, z],
            [12, 14, z],
          ]}
          color={a}
          width={1.4}
          dash="3 2.5"
        />
        <Line
          points={[
            [-16, -14, z],
            [-16, 14, z],
            [12, 14, z],
          ]}
          color={a}
          width={1.4}
          dash="3 2.5"
        />

        <Shadow at={[-22, -20, FLOOR]} size={[12, 12]} />
        <Box at={[-22, -20, FLOOR]} size={[12, 12, 12]} tone={t} />
        <Shadow at={[6, -20, FLOOR]} size={[12, 12]} />
        <Box at={[6, -20, FLOOR]} size={[12, 12, 20]} tone={tone("#4F5F94")} />
        {/* windows on the tall service */}
        {[14, 9].map((h) => (
          <Line
            key={h}
            points={[
              [18.02, -17, FLOOR + h],
              [18.02, -11, FLOOR + h],
            ]}
            color="#ffffff"
            width={1.2}
            opacity={0.7}
          />
        ))}
        <Cylinder
          center={[-16, 14, FLOOR]}
          r={6.5}
          h={16}
          tone={tone("#3FA876")}
          bands={2}
        />
        <Shadow at={[5, 7, FLOOR]} size={[14, 14]} />
        <Box at={[5, 7, FLOOR]} size={[14, 14, 9]} tone={tone(a, 0.2)} />
        <Face
          points={onFloor(
            FLOOR + 9.05,
            [8, 10],
            circlePts(2.2, 18).map(([u, v]) => [u + 4, v + 4] as const),
          )}
          fill={a}
        />
      </Stage>
      <Sparkle at={[150, 32]} color={a} />
      <Sparkle at={[34, 42]} color={t.left} s={2.5} />
    </Frame>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · Development setup — laptop with code, gear, mug                 */
/* ------------------------------------------------------------------ */

export function IllustSetup({ className }: IllustProps) {
  const a = "#D49A4A";
  const t = tone(a);
  const alu: Tone = {
    top: "#f3f4f7",
    left: "#d9dde5",
    right: "#c3c9d3",
    line: "#5d6675",
  };
  const sy = -8.01;
  const code: [number, number, number, string][] = [
    [-16, -6, 26, "#7EE0A8"],
    [-13, 0, 22, "#F2C94C"],
    [-13, 6, 18, "#9FB4FF"],
    [-16, -4, 14, "#7EE0A8"],
    [-13, 4, 10, "#ffffff"],
  ];
  return (
    <Frame className={className}>
      <Stage accent={a}>
        {/* Gear (behind, right) */}
        <Plate
          y={-14}
          at={[24, FLOOR + 30]}
          pts={gearPts(8.5, 9, 2.2)}
          depth={2.6}
          tone={t}
          hole={{ r: 3, fill: t.top }}
        />
        {/* Laptop */}
        <Shadow at={[-20, -8, FLOOR]} size={[40, 28]} />
        <Box
          at={[-20, -11, FLOOR + 2]}
          size={[40, 3, 28]}
          tone={INK}
          shine={false}
        />
        <Face
          points={[
            [-18, sy + 0.02, FLOOR + 4],
            [18, sy + 0.02, FLOOR + 4],
            [18, sy + 0.02, FLOOR + 28],
            [-18, sy + 0.02, FLOOR + 28],
          ]}
          fill="#1b2130"
        />
        {code.map(([u0, u1, h, c], i) => (
          <Line
            key={i}
            points={[
              [u0, sy + 0.03, FLOOR + h],
              [u1, sy + 0.03, FLOOR + h],
            ]}
            color={c}
            width={1.5}
          />
        ))}
        <Line
          points={[
            [-16, sy + 0.03, FLOOR + 6],
            [-14, sy + 0.03, FLOOR + 6],
          ]}
          color="#ffffff"
          width={1.6}
        />
        <Box at={[-20, -8, FLOOR]} size={[40, 28, 2.2]} tone={alu} />
        <Face
          points={onFloor(
            FLOOR + 2.25,
            [-16, -5],
            [
              [0, 0],
              [32, 0],
              [32, 13],
              [0, 13],
            ],
          )}
          fill="#d2d7df"
        />
        <Face
          points={onFloor(
            FLOOR + 2.26,
            [-6, 11],
            [
              [0, 0],
              [12, 0],
              [12, 6],
              [0, 6],
            ],
          )}
          fill="#e2e6ec"
          line="#c3c9d3"
          width={0.5}
        />

        {/* Mug */}
        <Cylinder
          center={[-22, 20, FLOOR]}
          r={4}
          h={9}
          tone={t}
          topFill="#6b4a2b"
        />
      </Stage>
      <Sparkle at={[36, 34]} color={a} />
    </Frame>
  );
}

/* ------------------------------------------------------------------ */
/* 07 · Implementation — layered modules with one slice shipping out    */
/* ------------------------------------------------------------------ */

export function IllustImplementation({ className }: IllustProps) {
  const a = "#3A9E9E";
  const t = tone(a);
  const soft = tone(a, 0.25);
  return (
    <Frame className={className}>
      <Stage accent={a}>
        <Shadow at={[-22, -22, FLOOR]} size={[34, 34]} />
        <Box at={[-22, -22, FLOOR]} size={[34, 34, 7]} tone={soft} />
        <Box at={[-22, -22, FLOOR + 8.5]} size={[34, 34, 7]} tone={soft} />
        {/* Sliding feature slice */}
        <Box at={[-10, -22, FLOOR + 17]} size={[34, 34, 7]} tone={t} />
        <Box at={[-22, -22, FLOOR + 25.5]} size={[34, 34, 7]} tone={soft} />
        {/* slot detail on the active slice */}
        <Line
          points={[
            [24.02, -16, FLOOR + 20.5],
            [24.02, -4, FLOOR + 20.5],
          ]}
          color="#ffffff"
          width={1.6}
        />
        {/* motion arrow on the floor */}
        <Line
          points={[
            [10, 18, FLOOR + 0.06],
            [20, 18, FLOOR + 0.06],
          ]}
          color={t.line}
          width={1.6}
        />
        <Face
          points={onFloor(
            FLOOR + 0.06,
            [20, 18],
            [
              [0, -3],
              [4, 0],
              [0, 3],
            ],
          )}
          fill={t.line}
        />
        {/* incoming module */}
        <Box
          at={[-8, -8, FLOOR + 40]}
          size={[8, 8, 8]}
          tone={tone("#F2C94C", 0.05)}
        />
      </Stage>
      <Sparkle at={[44, 26]} color={a} />
      <circle cx="148" cy="40" r="2.2" fill={t.left} />
    </Frame>
  );
}

/* ------------------------------------------------------------------ */
/* 08 · Testing & QA — shield with check, passing test report           */
/* ------------------------------------------------------------------ */

export function IllustTesting({ className }: IllustProps) {
  const a = "#E07A5F";
  const t = tone(a);
  const ry = -20.99;
  const shield: V2[] = (
    [
      [-11, 22],
      [0, 26],
      [11, 22],
      [11, 10],
      [8, 4],
      [0, -2],
      [-8, 4],
      [-11, 10],
    ] as const
  ).map(([u, v]) => [u * 1.35, v * 1.35] as const);
  return (
    <Frame className={className}>
      <Stage accent={a}>
        {/* Test report */}
        <Shadow at={[0, -25, FLOOR]} size={[26, 4]} />
        <Box at={[0, -25, FLOOR]} size={[26, 4, 26]} tone={PAPER} />
        {[20, 14, 8].map((h, i) => (
          <g key={h}>
            <Face
              points={onPlaneY(ry, [3, FLOOR + h - 1.5], circlePts(1.8, 16))}
              fill={i === 2 ? "#F2C94C" : "#3FA876"}
            />
            <Line
              points={[
                [7, ry, FLOOR + h - 1.5],
                [i === 1 ? 18 : 22, ry, FLOOR + h - 1.5],
              ]}
              color="#b4bcc8"
              width={1.5}
            />
          </g>
        ))}

        {/* Shield */}
        <Shadow at={[-24, 4, FLOOR]} size={[30, 6]} offset={6} />
        <Plate y={8} at={[-8, FLOOR + 8]} pts={shield} depth={4} tone={t} />
        <Face
          points={onPlaneY(
            8.02,
            [-8, FLOOR + 8],
            shield.map(([u, v]) => [u * 0.72, v * 0.78 + 2.6] as const),
          )}
          fill={t.top}
        />
        <Line
          points={onPlaneY(
            8.04,
            [-8, FLOOR + 8],
            [
              [-6, 16],
              [-1.5, 10.5],
              [7, 21.5],
            ],
          )}
          color="#2b7a55"
          width={3.6}
        />
      </Stage>
      <Sparkle at={[148, 34]} color={a} />
      <circle cx="34" cy="44" r="2" fill={t.top} />
    </Frame>
  );
}

/* ------------------------------------------------------------------ */
/* 09 · Deployment — rocket lifting off a launch pad                    */
/* ------------------------------------------------------------------ */

export function IllustDeployment({ className }: IllustProps) {
  const a = "#62B84A";
  const t = tone(a);
  const body: Tone = {
    top: "#ffffff",
    left: "#f1f3f6",
    right: "#d6dbe3",
    line: "#5d6675",
  };
  const base: V3 = [0, 0, FLOOR + 3];
  const [px, py] = project(base);
  const lift = 14;
  const [bx, by] = [px, py - lift];
  const bodyH = 28;
  const r = 7;
  const rx = r * Math.SQRT2;
  const ry = r / Math.SQRT2;
  return (
    <Frame className={className}>
      <Stage accent={a}>
        {/* Status server */}
        <Shadow at={[-28, -26, FLOOR]} size={[10, 10]} />
        <Box at={[-28, -26, FLOOR]} size={[10, 10, 20]} tone={INK} />
        {[15, 10, 5].map((h, i) => (
          <Face
            key={h}
            points={onPlaneY(-15.98, [-26, FLOOR + h], circlePts(1, 12))}
            fill={i === 2 ? "#F2C94C" : "#7EE0A8"}
          />
        ))}

        {/* Launch pad */}
        <Cylinder
          center={[0, 0, FLOOR]}
          r={16}
          h={3}
          tone={tone("#7b8494", 0.25)}
        />
        <ellipse
          cx={px}
          cy={py}
          rx={11 * Math.SQRT2}
          ry={11 / Math.SQRT2}
          stroke={a}
          strokeWidth={1.4}
          strokeDasharray="3 2"
        />

        {/* Smoke puffs */}
        {[
          [-15, 3, 6],
          [-8, 6, 5],
          [12, 5, 6.5],
          [19, 1, 4.5],
        ].map(([dx, dy, rr]) => (
          <circle
            key={dx}
            cx={px + dx}
            cy={py + dy}
            r={rr}
            fill="#ffffff"
            stroke="#dfe4ea"
            strokeWidth={0.8}
          />
        ))}

        {/* Flame */}
        <path
          d={`M${bx - 5} ${by + 2} Q${bx - 4} ${by + 10} ${bx} ${by + 15} Q${bx + 4} ${by + 10} ${bx + 5} ${by + 2} Z`}
          fill="#F2994A"
        />
        <path
          d={`M${bx - 2.6} ${by + 2} Q${bx - 2} ${by + 7} ${bx} ${by + 10} Q${bx + 2} ${by + 7} ${bx + 2.6} ${by + 2} Z`}
          fill="#FCE38A"
        />
        {/* Fins (back) */}
        <path
          d={`M${bx + rx - 1} ${by - 9} L${bx + rx + 6} ${by + 1} L${bx + rx - 1} ${by - 1} Z`}
          fill={t.right}
          stroke={t.line}
          strokeWidth={STROKE}
        />
        <path
          d={`M${bx - rx + 1} ${by - 9} L${bx - rx - 6} ${by + 1} L${bx - rx + 1} ${by - 1} Z`}
          fill={t.left}
          stroke={t.line}
          strokeWidth={STROKE}
        />
        {/* Body */}
        <path
          d={`M${bx - rx} ${by - bodyH} L${bx - rx} ${by} A${rx} ${ry} 0 0 0 ${bx + rx} ${by} L${bx + rx} ${by - bodyH} Z`}
          fill={body.left}
          stroke={body.line}
          strokeWidth={STROKE}
        />
        <path
          d={`M${bx + 2} ${by - bodyH + ry} L${bx + 2} ${by + ry - 0.2} A${rx} ${ry} 0 0 0 ${bx + rx} ${by} L${bx + rx} ${by - bodyH} Z`}
          fill={body.right}
          opacity={0.9}
        />
        {/* Nose */}
        <path
          d={`M${bx - rx} ${by - bodyH} Q${bx - rx + 1} ${by - bodyH - 12} ${bx} ${by - bodyH - 17} Q${bx + rx - 1} ${by - bodyH - 12} ${bx + rx} ${by - bodyH} A${rx} ${ry} 0 0 1 ${bx - rx} ${by - bodyH} Z`}
          fill={a}
          stroke={t.line}
          strokeWidth={STROKE}
        />
        <path
          d={`M${bx + 1.5} ${by - bodyH - 14} Q${bx + rx - 1.5} ${by - bodyH - 9} ${bx + rx} ${by - bodyH}`}
          stroke={t.right}
          strokeWidth={2}
          opacity={0.7}
        />
        {/* Window */}
        <circle
          cx={bx - 1}
          cy={by - 17}
          r={4}
          fill="#cfe9ff"
          stroke={body.line}
          strokeWidth={1.1}
        />
        <circle cx={bx - 2.2} cy={by - 18.2} r={1.2} fill="#ffffff" />
        {/* Band + front fin */}
        <path
          d={`M${bx - rx} ${by - 4} A${rx} ${ry} 0 0 0 ${bx + rx} ${by - 4}`}
          stroke={a}
          strokeWidth={2}
        />
        <path
          d={`M${bx} ${by - 6} L${bx} ${by + 6} L${bx + 1.6} ${by + 4.5} L${bx + 1.6} ${by - 5} Z`}
          fill={t.line}
        />
      </Stage>
      <Sparkle at={[150, 28]} color={a} />
      <Sparkle at={[36, 30]} color={t.left} s={2.5} />
    </Frame>
  );
}

/* ------------------------------------------------------------------ */
/* 10 · Maintenance & care — growing plant, health monitor, gear         */
/* ------------------------------------------------------------------ */

export function IllustMaintenance({ className }: IllustProps) {
  const a = "#C9A227";
  const t = tone(a);
  const wood = tone("#C98F5A", 0.05);
  const leaf = tone("#4FAE6A");
  const [sx, sy] = project([3, 7, FLOOR + 13]);
  return (
    <Frame className={className}>
      <Stage accent={a}>
        {/* Health monitor */}
        <Shadow at={[2, -27, FLOOR]} size={[22, 4]} />
        <Box at={[2, -27, FLOOR]} size={[22, 4, 18]} tone={PAPER} />
        <Line
          points={onPlaneY(
            -22.98,
            [4, FLOOR + 9],
            [
              [0, 0],
              [5, 0],
              [7, 5],
              [9.5, -4],
              [12, 2],
              [13.5, 0],
              [18, 0],
            ],
          )}
          color="#3FA876"
          width={1.4}
        />

        {/* Gear */}
        <Plate
          y={0}
          at={[-25, FLOOR + 27]}
          pts={gearPts(7, 8, 2)}
          depth={2.4}
          tone={t}
          hole={{ r: 2.4, fill: t.top }}
        />

        {/* Planter */}
        <Shadow at={[-8, -4, FLOOR]} size={[22, 22]} />
        <Box at={[-8, -4, FLOOR]} size={[22, 22, 13]} tone={wood} />
        <Line
          points={[
            [-8, 18, FLOOR + 6.5],
            [14, 18, FLOOR + 6.5],
            [14, -4, FLOOR + 6.5],
          ]}
          color={wood.line}
          width={0.6}
          opacity={0.5}
        />
        <Face
          points={onFloor(
            FLOOR + 13.05,
            [-6, -2],
            [
              [0, 0],
              [18, 0],
              [18, 18],
              [0, 18],
            ],
          )}
          fill="#6b4a2b"
        />
        {/* Stem + leaves (screen space, rooted at the soil centre) */}
        <path
          d={`M${sx} ${sy} C${sx - 1} ${sy - 10} ${sx + 2} ${sy - 18} ${sx} ${sy - 28}`}
          stroke={leaf.line}
          strokeWidth={1.8}
        />
        <path
          d={`M${sx} ${sy - 12} C${sx - 6} ${sy - 18} ${sx - 16} ${sy - 17} ${sx - 19} ${sy - 12} C${sx - 13} ${sy - 7} ${sx - 5} ${sy - 7} ${sx} ${sy - 12} Z`}
          fill={leaf.left}
          stroke={leaf.line}
          strokeWidth={STROKE}
        />
        <path
          d={`M${sx} ${sy - 12} C${sx - 7} ${sy - 12} ${sx - 12} ${sy - 12} ${sx - 17} ${sy - 12}`}
          stroke={leaf.line}
          strokeWidth={0.6}
          opacity={0.6}
        />
        <path
          d={`M${sx + 0.5} ${sy - 20} C${sx + 6} ${sy - 27} ${sx + 16} ${sy - 27} ${sx + 19} ${sy - 22} C${sx + 13} ${sy - 16} ${sx + 5} ${sy - 16} ${sx + 0.5} ${sy - 20} Z`}
          fill={leaf.top}
          stroke={leaf.line}
          strokeWidth={STROKE}
        />
        <path
          d={`M${sx} ${sy - 28} C${sx - 4} ${sy - 33} ${sx - 3} ${sy - 38} ${sx + 1} ${sy - 40} C${sx + 4} ${sy - 36} ${sx + 3} ${sy - 31} ${sx} ${sy - 28} Z`}
          fill={leaf.right}
          stroke={leaf.line}
          strokeWidth={STROKE}
        />

        {/* Watering drops */}
        {[
          [22, 10],
          [27, 4],
        ].map(([x, y]) => {
          const [dx, dy] = project([x, y, FLOOR + 24]);
          return (
            <path
              key={x}
              d={`M${dx} ${dy - 4} Q${dx + 3} ${dy} ${dx} ${dy + 2} Q${dx - 3} ${dy} ${dx} ${dy - 4} Z`}
              fill="#6FB7E8"
            />
          );
        })}
      </Stage>
      <Sparkle at={[38, 34]} color={a} />
    </Frame>
  );
}
