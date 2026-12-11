/** Professional isometric SVGs for the project lifecycle cards. */

import type { ReactNode } from "react";

type IllustProps = { className?: string };

function Frame({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 180 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      {children}
    </svg>
  );
}

function Ground({ color = "#121212" }: { color?: string }) {
  return (
    <ellipse
      cx="90"
      cy="118"
      rx="52"
      ry="9"
      fill={color}
      opacity="0.07"
      className="dark:opacity-[0.22]"
    />
  );
}

/** Isometric tile (diamond + two sides) */
function IsoTile({
  x,
  y,
  w = 28,
  h = 16,
  d = 12,
  top,
  left,
  right,
  stroke,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  d?: number;
  top: string;
  left: string;
  right: string;
  stroke: string;
}) {
  const hx = w / 2;
  const hy = h / 2;
  return (
    <g>
      <path
        d={`M${x} ${y} L${x + hx} ${y - hy} L${x + w} ${y} L${x + hx} ${y + hy} Z`}
        fill={top}
        stroke={stroke}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d={`M${x} ${y} L${x} ${y + d} L${x + hx} ${y + hy + d} L${x + hx} ${y + hy} Z`}
        fill={left}
        stroke={stroke}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d={`M${x + w} ${y} L${x + w} ${y + d} L${x + hx} ${y + hy + d} L${x + hx} ${y + hy} Z`}
        fill={right}
        stroke={stroke}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </g>
  );
}

export function IllustDiscover({ className }: IllustProps) {
  return (
    <Frame className={className}>
      <Ground color="#3D7A8C" />
      {/* Desk platform */}
      <IsoTile
        x={46}
        y={78}
        w={88}
        h={44}
        d={10}
        top="#C5E6F0"
        left="#8EBFCF"
        right="#6FA8BC"
        stroke="#3F7E90"
      />
      {/* Document stack */}
      <path
        d="M62 72 L90 58 L118 72 L90 86 Z"
        fill="#F7FBFD"
        stroke="#3F7E90"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M62 72 L62 78 L90 92 L90 86 Z"
        fill="#D7EBF2"
        stroke="#3F7E90"
        strokeWidth="1.2"
      />
      <path
        d="M118 72 L118 78 L90 92 L90 86 Z"
        fill="#B4D6E4"
        stroke="#3F7E90"
        strokeWidth="1.2"
      />
      <path
        d="M72 70 L96 58"
        stroke="#7EAEBE"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M70 76 L100 61"
        stroke="#7EAEBE"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Magnifier */}
      <g>
        <circle
          cx="96"
          cy="58"
          r="22"
          fill="#EAF7FB"
          stroke="#2F6678"
          strokeWidth="3"
        />
        <circle cx="96" cy="58" r="22" fill="#FFFFFF66" />
        <circle
          cx="96"
          cy="58"
          r="14"
          fill="#FFFFFF55"
          stroke="#6FA8BC"
          strokeWidth="1.2"
        />
        {/* Handle */}
        <path
          d="M112 74 L128 92"
          stroke="#2F6678"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M112 74 L128 92"
          stroke="#5A9BB0"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M126 90 L134 86 L138 94 L130 98 Z"
          fill="#3F7E90"
          stroke="#2F6678"
          strokeWidth="1"
        />
      </g>
      {/* Spark accents */}
      <path
        d="M52 48 v8 M48 52 h8"
        stroke="#5A9BB0"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="138" cy="44" r="2.5" fill="#7EBECE" />
      <circle cx="48" cy="92" r="2" fill="#A8D4E2" />
    </Frame>
  );
}

export function IllustScope({ className }: IllustProps) {
  return (
    <Frame className={className}>
      <Ground color="#8B7355" />
      {/* Clipboard back */}
      <g>
        <path
          d="M58 40 L102 18 L128 34 L84 56 Z"
          fill="#EEDCC4"
          stroke="#8B6F4E"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M58 40 L58 96 L84 118 L84 56 Z"
          fill="#D9C09A"
          stroke="#8B6F4E"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M128 34 L128 90 L84 118 L84 56 Z"
          fill="#C4A67A"
          stroke="#8B6F4E"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Paper */}
        <path
          d="M66 48 L102 30 L116 39 L80 57 Z"
          fill="#FFF9F0"
          stroke="#A68B6A"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path
          d="M66 48 L66 92 L80 106 L80 57 Z"
          fill="#F3E6D4"
          stroke="#A68B6A"
          strokeWidth="1.1"
        />
        <path
          d="M116 39 L116 83 L80 106 L80 57 Z"
          fill="#E8D4B8"
          stroke="#A68B6A"
          strokeWidth="1.1"
        />
        {/* Clip */}
        <path
          d="M78 30 L98 20 L108 26 L88 36 Z"
          fill="#B8956E"
          stroke="#7A5E3E"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M84 28 L100 20"
          stroke="#EEDCC4"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Checklist */}
        <path
          d="M72 62 L78 66 L86 58"
          stroke="#2D8A5E"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M90 56 L108 46"
          stroke="#B8956E"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="74" cy="74" r="3.2" stroke="#8B6F4E" strokeWidth="1.4" />
        <path
          d="M88 70 L110 58"
          stroke="#B8956E"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="72" cy="86" r="3.2" stroke="#8B6F4E" strokeWidth="1.4" />
        <path
          d="M86 82 L108 70"
          stroke="#B8956E"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>
    </Frame>
  );
}

export function IllustPricing({ className }: IllustProps) {
  return (
    <Frame className={className}>
      <Ground color="#2D8A5E" />
      {/* Coin stack */}
      <g>
        {[0, 1, 2].map((i) => {
          const cy = 96 - i * 14;
          return (
            <g key={i}>
              <ellipse
                cx="78"
                cy={cy}
                rx="26"
                ry="9"
                fill={i === 2 ? "#E5F8EC" : "#B7E9C9"}
                stroke="#3F8F63"
                strokeWidth="1.4"
              />
              <path
                d={`M52 ${cy - 12} L52 ${cy} Q78 ${cy + 12} 104 ${cy} L104 ${cy - 12} Q78 ${cy} 52 ${cy - 12}Z`}
                fill="#7BC99A"
                stroke="#3F8F63"
                strokeWidth="1.2"
              />
              <ellipse
                cx="78"
                cy={cy - 12}
                rx="26"
                ry="9"
                fill="#D4F3E0"
                stroke="#3F8F63"
                strokeWidth="1.4"
              />
            </g>
          );
        })}
        <text
          x="78"
          y="58"
          textAnchor="middle"
          fill="#1F6B45"
          fontSize="16"
          fontWeight="700"
          fontFamily="ui-sans-serif,system-ui,sans-serif"
        >
          $
        </text>
      </g>
      {/* Price tag */}
      <g>
        <path
          d="M112 42 L138 28 L150 36 L124 50 Z"
          fill="#FFF6DF"
          stroke="#B8923E"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M112 42 L112 56 L124 64 L124 50 Z"
          fill="#F0DFA8"
          stroke="#B8923E"
          strokeWidth="1.2"
        />
        <circle
          cx="142"
          cy="33"
          r="3.2"
          fill="#F7E8B4"
          stroke="#B8923E"
          strokeWidth="1.1"
        />
        <path
          d="M120 48 L132 40"
          stroke="#B8923E"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
      <circle cx="48" cy="48" r="2.5" fill="#7BC99A" />
    </Frame>
  );
}

export function IllustDesign({ className }: IllustProps) {
  return (
    <Frame className={className}>
      <Ground color="#C47890" />
      {/* Artboard */}
      <g>
        <path
          d="M42 70 L90 44 L138 70 L90 96 Z"
          fill="#FFE6EE"
          stroke="#B45F7A"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M42 70 L42 84 L90 110 L90 96 Z"
          fill="#F0B9CB"
          stroke="#B45F7A"
          strokeWidth="1.4"
        />
        <path
          d="M138 70 L138 84 L90 110 L90 96 Z"
          fill="#E08AA6"
          stroke="#B45F7A"
          strokeWidth="1.4"
        />
        {/* Nested frames */}
        <path
          d="M62 68 L90 52 L108 62 L80 78 Z"
          fill="#FFFFFFCC"
          stroke="#C47890"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M74 80 L98 66 L112 74 L88 88 Z"
          fill="#FFD0DEAA"
          stroke="#C47890"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M70 72 L84 64"
          stroke="#C47890"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>
      {/* Palette */}
      <g>
        <circle
          cx="128"
          cy="40"
          r="9"
          fill="#FFB4C8"
          stroke="#B45F7A"
          strokeWidth="1.3"
        />
        <circle
          cx="142"
          cy="48"
          r="7.5"
          fill="#B8E0D2"
          stroke="#5F9A86"
          strokeWidth="1.3"
        />
        <circle
          cx="132"
          cy="56"
          r="6.5"
          fill="#FFE0A0"
          stroke="#B8923E"
          strokeWidth="1.3"
        />
      </g>
      {/* Pen */}
      <path
        d="M48 46 L58 40 L64 52 L54 58 Z"
        fill="#2A2A2A"
        stroke="#121212"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M58 40 L72 26"
        stroke="#E08AA6"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M58 40 L72 26"
        stroke="#FFB4C8"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </Frame>
  );
}

export function IllustPlanning({ className }: IllustProps) {
  return (
    <Frame className={className}>
      <Ground color="#5A8FB0" />
      <g>
        {/* Base block */}
        <IsoTile
          x={38}
          y={86}
          w={56}
          h={28}
          d={14}
          top="#D2E8F6"
          left="#9BC5DE"
          right="#6FA8C8"
          stroke="#3F6F90"
        />
        {/* Mid tower */}
        <IsoTile
          x={78}
          y={72}
          w={48}
          h={24}
          d={28}
          top="#E8F3FA"
          left="#A8CEE6"
          right="#7EB4D4"
          stroke="#3F6F90"
        />
        {/* Small cube */}
        <IsoTile
          x={52}
          y={62}
          w={32}
          h={16}
          d={12}
          top="#C5DFF0"
          left="#8EBAD6"
          right="#5F9BC0"
          stroke="#3F6F90"
        />
        {/* Blueprint lines on tower top */}
        <path
          d="M90 64 L110 54"
          stroke="#3F6F9088"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M94 70 L118 58"
          stroke="#3F6F9070"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M98 60 L102 74"
          stroke="#3F6F9070"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M140 40 v10 M135 45 h10"
        stroke="#5A8FB0"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </Frame>
  );
}

export function IllustSetup({ className }: IllustProps) {
  return (
    <Frame className={className}>
      <Ground color="#C49860" />
      {/* Laptop */}
      <g>
        <path
          d="M36 88 L90 58 L144 88 L90 118 Z"
          fill="#F6DDB8"
          stroke="#A87A3E"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M52 78 L90 56 L128 78 L90 100 Z"
          fill="#2A2A2A"
          stroke="#121212"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M58 78 L90 60 L122 78 L90 96 Z"
          fill="#163528"
          stroke="#0D1F18"
          strokeWidth="1"
        />
        {/* Terminal */}
        <path
          d="M70 76 L86 67"
          stroke="var(--primary)"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.95"
        />
        <path
          d="M68 82 L100 64"
          stroke="var(--primary)"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.7"
        />
        <path
          d="M72 88 L94 76"
          stroke="var(--primary)"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.45"
        />
        <path d="M76 90 L82 87 L84 90 L78 93 Z" fill="var(--primary)" />
        {/* Keyboard hints */}
        <path
          d="M70 100 L90 110 L110 100"
          stroke="#C49860"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>
      {/* Gear */}
      <g>
        <circle
          cx="138"
          cy="46"
          r="14"
          fill="#FFE8C8"
          stroke="#A87A3E"
          strokeWidth="1.5"
        />
        <circle
          cx="138"
          cy="46"
          r="5.5"
          fill="#F6DDB8"
          stroke="#A87A3E"
          strokeWidth="1.2"
        />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <rect
            key={deg}
            x={138 - 3}
            y={46 - 17}
            width="6"
            height="7"
            rx="1.2"
            fill="#E8C090"
            stroke="#A87A3E"
            strokeWidth="0.9"
            transform={`rotate(${deg} 138 46)`}
          />
        ))}
      </g>
    </Frame>
  );
}

export function IllustImplementation({ className }: IllustProps) {
  return (
    <Frame className={className}>
      <Ground color="#4A9898" />
      <g>
        {[
          { y: 94, top: "#D5F4F4", left: "#9FDBDB", right: "#6CBCBC" },
          { y: 76, top: "#C2EEEE", left: "#8AD0D0", right: "#5AADAD" },
          { y: 58, top: "#AEE6E6", left: "#74C0C0", right: "#4A9898" },
        ].map((b, i) => (
          <g key={i}>
            <path
              d={`M52 ${b.y} L90 ${b.y - 20} L128 ${b.y} L90 ${b.y + 20} Z`}
              fill={b.top}
              stroke="#347878"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path
              d={`M52 ${b.y} L52 ${b.y + 14} L90 ${b.y + 34} L90 ${b.y + 20} Z`}
              fill={b.left}
              stroke="#347878"
              strokeWidth="1.3"
            />
            <path
              d={`M128 ${b.y} L128 ${b.y + 14} L90 ${b.y + 34} L90 ${b.y + 20} Z`}
              fill={b.right}
              stroke="#347878"
              strokeWidth="1.3"
            />
            <path
              d={`M64 ${b.y + 2} L82 ${b.y - 8}`}
              stroke="#34787888"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d={`M68 ${b.y + 8} L92 ${b.y - 5}`}
              stroke="#34787855"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
      <path
        d="M142 36 v14 M135 43 h14"
        stroke="#4A9898"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </Frame>
  );
}

export function IllustTesting({ className }: IllustProps) {
  return (
    <Frame className={className}>
      <Ground color="#D48860" />
      <g>
        {/* Shield */}
        <path
          d="M90 28 L126 46 L126 78 L90 108 L54 78 L54 46 Z"
          fill="#FFE6D6"
          stroke="#C06E42"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M90 28 L126 46 L126 78 L90 108"
          fill="#F0B892"
          stroke="#C06E42"
          strokeWidth="1.2"
          opacity="0.35"
        />
        <path
          d="M90 38 L114 52 L114 74 L90 96 L66 74 L66 52 Z"
          fill="#FFF7F0"
          stroke="#E09A70"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        {/* Check */}
        <path
          d="M74 68 L86 80 L110 54"
          stroke="#1F6B45"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M74 68 L86 80 L110 54"
          stroke="#2D8A5E"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <circle cx="42" cy="58" r="3" fill="#E09A70" opacity="0.55" />
      <circle cx="144" cy="64" r="2.5" fill="#E09A70" opacity="0.4" />
      <path
        d="M40 88 L50 82"
        stroke="#C06E42"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.45"
      />
    </Frame>
  );
}

export function IllustDeployment({ className }: IllustProps) {
  return (
    <Frame className={className}>
      <Ground color="#2D8A5E" />
      {/* Cloud */}
      <g>
        <ellipse
          cx="90"
          cy="96"
          rx="44"
          ry="12"
          fill="#C8F0D8"
          stroke="#3F8F63"
          strokeWidth="1.2"
        />
        <path
          d="M52 86 Q52 68 70 68 Q76 54 90 54 Q108 54 114 68 Q134 68 134 86 Q134 98 90 98 Q46 98 52 86Z"
          fill="#E8F8EF"
          stroke="#3F8F63"
          strokeWidth="1.5"
        />
        <path
          d="M60 84 Q70 72 90 72 Q112 72 122 84"
          stroke="#7BC99A"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.5"
        />
      </g>
      {/* Rocket */}
      <g>
        <path
          d="M84 78 L96 48 L108 78 L96 88 Z"
          fill="#FFFFFF"
          stroke="#1F6B45"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M84 78 L84 90 L96 100 L96 88 Z"
          fill="#A8E6C0"
          stroke="#1F6B45"
          strokeWidth="1.3"
        />
        <path
          d="M108 78 L108 90 L96 100 L96 88 Z"
          fill="#7BC99A"
          stroke="#1F6B45"
          strokeWidth="1.3"
        />
        <path
          d="M88 50 L96 34 L104 50 L96 56 Z"
          fill="#4FA87A"
          stroke="#1F6B45"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <circle
          cx="96"
          cy="66"
          r="4"
          fill="#E8F8EF"
          stroke="#1F6B45"
          strokeWidth="1.1"
        />
        <path
          d="M84 88 L72 98 L84 94 Z"
          fill="#3F8F63"
          stroke="#1F6B45"
          strokeWidth="1"
        />
        <path
          d="M108 88 L120 98 L108 94 Z"
          fill="#1F6B45"
          stroke="#14523A"
          strokeWidth="1"
        />
        <path
          d="M90 100 Q96 116 102 100 Q96 108 90 100Z"
          fill="#FF9A4A"
          stroke="#E07A28"
          strokeWidth="1"
        />
        <path d="M93 100 Q96 110 99 100" fill="#FFE08A" />
      </g>
      <circle cx="48" cy="44" r="2.2" fill="#7BC99A" />
      <circle cx="140" cy="40" r="1.8" fill="#A8E6C0" />
      <circle cx="54" cy="60" r="1.4" fill="#3F8F63" />
    </Frame>
  );
}

export function IllustMaintenance({ className }: IllustProps) {
  return (
    <Frame className={className}>
      <Ground color="#C4A050" />
      {/* Pot */}
      <g>
        <path
          d="M62 92 L90 76 L118 92 L90 108 Z"
          fill="#EED59A"
          stroke="#A8863A"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M62 92 L62 104 L90 120 L90 108 Z"
          fill="#D4B86A"
          stroke="#A8863A"
          strokeWidth="1.4"
        />
        <path
          d="M118 92 L118 104 L90 120 L90 108 Z"
          fill="#C4A050"
          stroke="#A8863A"
          strokeWidth="1.4"
        />
        <ellipse
          cx="90"
          cy="90"
          rx="22"
          ry="7"
          fill="#7A6248"
          stroke="#5C4A36"
          strokeWidth="1"
        />
        {/* Plant */}
        <path
          d="M90 90 Q88 70 90 52"
          stroke="#1F6B45"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M90 72 Q72 64 64 72 Q76 82 90 72Z"
          fill="#7BC99A"
          stroke="#1F6B45"
          strokeWidth="1.3"
        />
        <path
          d="M90 64 Q112 54 120 64 Q106 74 90 64Z"
          fill="#A8E6C0"
          stroke="#1F6B45"
          strokeWidth="1.3"
        />
        <path
          d="M90 52 Q80 40 90 34 Q100 42 90 52Z"
          fill="#4FA87A"
          stroke="#1F6B45"
          strokeWidth="1.3"
        />
      </g>
      {/* Floating gear */}
      <g>
        <circle
          cx="136"
          cy="44"
          r="11"
          fill="#FFF3D0"
          stroke="#A8863A"
          strokeWidth="1.4"
        />
        <circle
          cx="136"
          cy="44"
          r="4"
          fill="#F0DFA8"
          stroke="#A8863A"
          strokeWidth="1.1"
        />
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <rect
            key={deg}
            x={136 - 2.4}
            y={44 - 13.5}
            width="4.8"
            height="5.5"
            rx="1"
            fill="#E8C878"
            stroke="#A8863A"
            strokeWidth="0.8"
            transform={`rotate(${deg} 136 44)`}
          />
        ))}
      </g>
      <circle cx="46" cy="52" r="2.2" fill="#E8C878" />
    </Frame>
  );
}
