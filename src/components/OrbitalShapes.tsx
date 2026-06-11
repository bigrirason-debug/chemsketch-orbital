import type { Colors } from "../theme";
import type {
  AtomSymbol,
  HybridType,
  OrbitalType,
  RecognizedElement,
  RingType,
} from "../types";

/**
 * 모든 도형은 원점(0,0) 중심으로 그려진다.
 * 위치·크기는 부모에서 transform으로 적용한다.
 */

// 그라디언트 정의 — 캔버스(또는 미리보기 SVG)당 한 번만 포함
export function OrbitalDefs({ colors }: { colors: Colors }) {
  return (
    <defs>
      <radialGradient id="g-orb-s" cx="35%" cy="30%" r="65%">
        <stop offset="0%" stopColor={colors.orbitalS} stopOpacity="0.85" />
        <stop offset="100%" stopColor={colors.orbitalS} stopOpacity="0.15" />
      </radialGradient>
      <radialGradient id="g-orb-p" cx="35%" cy="30%" r="65%">
        <stop offset="0%" stopColor={colors.orbitalP} stopOpacity="0.85" />
        <stop offset="100%" stopColor={colors.orbitalP} stopOpacity="0.15" />
      </radialGradient>
      <radialGradient id="g-orb-d" cx="35%" cy="30%" r="65%">
        <stop offset="0%" stopColor={colors.orbitalD} stopOpacity="0.85" />
        <stop offset="100%" stopColor={colors.orbitalD} stopOpacity="0.15" />
      </radialGradient>
    </defs>
  );
}

function Lobe({
  angle,
  dist,
  rx,
  ry,
  fill,
  stroke,
}: {
  angle: number;
  dist: number;
  rx: number;
  ry: number;
  fill: string;
  stroke: string;
}) {
  return (
    <ellipse
      cx={0}
      cy={-dist}
      rx={rx}
      ry={ry}
      fill={fill}
      stroke={stroke}
      strokeOpacity={0.4}
      strokeWidth={1}
      transform={`rotate(${angle})`}
    />
  );
}

export function SOrbital({ colors }: { colors: Colors }) {
  return (
    <circle
      r={30}
      fill="url(#g-orb-s)"
      stroke={colors.orbitalS}
      strokeOpacity={0.5}
      strokeWidth={1.5}
    />
  );
}

export function POrbital({
  variant,
  colors,
}: {
  variant: "px" | "py" | "pz";
  colors: Colors;
}) {
  const fill = "url(#g-orb-p)";
  const stroke = colors.orbitalP;
  const lobes =
    variant === "px" ? [90, 270] : [0, 180]; // px 가로, py·pz 세로
  return (
    <g>
      {lobes.map((a) => (
        <Lobe key={a} angle={a} dist={20} rx={12} ry={20} fill={fill} stroke={stroke} />
      ))}
      {variant === "pz" && (
        <ellipse
          rx={16}
          ry={5}
          fill="none"
          stroke={stroke}
          strokeOpacity={0.6}
          strokeWidth={1.5}
        />
      )}
    </g>
  );
}

export function DOrbital({
  variant,
  colors,
}: {
  variant: "dxy" | "dxz" | "dyz" | "dz2" | "dx2y2";
  colors: Colors;
}) {
  const fill = "url(#g-orb-d)";
  const stroke = colors.orbitalD;
  if (variant === "dz2") {
    return (
      <g>
        <Lobe angle={0} dist={22} rx={10} ry={18} fill={fill} stroke={stroke} />
        <Lobe angle={180} dist={22} rx={10} ry={18} fill={fill} stroke={stroke} />
        <ellipse
          rx={20}
          ry={6}
          fill="none"
          stroke={stroke}
          strokeOpacity={0.7}
          strokeWidth={2}
        />
      </g>
    );
  }
  const angles = variant === "dx2y2" ? [0, 90, 180, 270] : [45, 135, 225, 315];
  return (
    <g>
      {angles.map((a) => (
        <Lobe key={a} angle={a} dist={20} rx={9} ry={16} fill={fill} stroke={stroke} />
      ))}
    </g>
  );
}

const HYBRID_LABELS: Record<HybridType, { label: string; boxes: number }> = {
  sp: { label: "sp", boxes: 2 },
  sp2: { label: "sp²", boxes: 3 },
  sp3: { label: "sp³", boxes: 4 },
  sp3d: { label: "sp³d", boxes: 5 },
  sp3d2: { label: "sp³d²", boxes: 6 },
};

export function HybridDiagram({
  variant,
  colors,
}: {
  variant: HybridType;
  colors: Colors;
}) {
  const { label, boxes } = HYBRID_LABELS[variant];
  const boxSize = 18;
  const gap = 4;
  const total = boxes * boxSize + (boxes - 1) * gap;
  const startX = -total / 2;
  return (
    <g>
      {Array.from({ length: boxes }, (_, i) => {
        const x = startX + i * (boxSize + gap);
        return (
          <g key={i}>
            <rect
              x={x}
              y={-boxSize / 2}
              width={boxSize}
              height={boxSize}
              fill={colors.surface}
              stroke={colors.bond}
              strokeWidth={1.5}
              rx={2}
            />
            {/* 전자 화살표 ↑ */}
            <line
              x1={x + boxSize / 2}
              y1={boxSize / 2 - 4}
              x2={x + boxSize / 2}
              y2={-boxSize / 2 + 4}
              stroke={colors.accent}
              strokeWidth={1.8}
            />
            <path
              d={`M ${x + boxSize / 2 - 3} ${-boxSize / 2 + 7} L ${x + boxSize / 2} ${-boxSize / 2 + 4} L ${x + boxSize / 2 + 3} ${-boxSize / 2 + 7}`}
              fill="none"
              stroke={colors.accent}
              strokeWidth={1.8}
              strokeLinecap="round"
            />
          </g>
        );
      })}
      <text
        y={boxSize / 2 + 16}
        textAnchor="middle"
        fontSize={13}
        fontWeight={700}
        fill={colors.foreground}
      >
        {label}
      </text>
    </g>
  );
}

const ATOM_COLORS: Record<AtomSymbol, string> = {
  C: "#4A4A58",
  H: "#9AA0B5",
  N: "#4F8EF7",
  O: "#EF4444",
  S: "#F59E0B",
  P: "#FB923C",
  Cl: "#22C55E",
  F: "#10B981",
  Br: "#B45309",
  I: "#7C3AED",
};

export function Atom({ symbol }: { symbol: AtomSymbol }) {
  return (
    <g>
      <circle r={14} fill={ATOM_COLORS[symbol]} />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={symbol.length > 1 ? 11 : 13}
        fontWeight={700}
        fill="#FFFFFF"
      >
        {symbol}
      </text>
    </g>
  );
}

function hexagonPoints(r: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${r * Math.cos(a)},${r * Math.sin(a)}`;
  }).join(" ");
}

export function Ring({ variant, colors }: { variant: RingType; colors: Colors }) {
  return (
    <g>
      <polygon
        points={hexagonPoints(28)}
        fill="none"
        stroke={colors.bond}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {variant === "benzene" && (
        <circle r={17} fill="none" stroke={colors.bond} strokeWidth={2} />
      )}
    </g>
  );
}

/** 위치를 갖는 요소(bond 제외)를 원점 기준으로 렌더링 */
export function renderShape(el: RecognizedElement, colors: Colors) {
  switch (el.kind) {
    case "orbital":
      return renderOrbital(el.orbitalType, colors);
    case "hybrid":
      return <HybridDiagram variant={el.hybridType} colors={colors} />;
    case "atom":
      return <Atom symbol={el.symbol} />;
    case "ring":
      return <Ring variant={el.ringType} colors={colors} />;
    default:
      return null;
  }
}

export function renderOrbital(type: OrbitalType, colors: Colors) {
  if (type === "s") return <SOrbital colors={colors} />;
  if (type === "px" || type === "py" || type === "pz") {
    return <POrbital variant={type} colors={colors} />;
  }
  return <DOrbital variant={type} colors={colors} />;
}

/** 결합(bond) — 두 끝점 좌표를 받아 단일/이중/삼중 결합선 렌더링 */
export function BondLines({
  x1,
  y1,
  x2,
  y2,
  bondType,
  colors,
  width = 2.5,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  bondType: "single" | "double" | "triple";
  colors: Colors;
  width?: number;
}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  // 수직 방향 단위 벡터
  const nx = -dy / len;
  const ny = dx / len;
  const offsets =
    bondType === "single" ? [0] : bondType === "double" ? [-2.5, 2.5] : [-4, 0, 4];
  return (
    <g>
      {offsets.map((o) => (
        <line
          key={o}
          x1={x1 + nx * o}
          y1={y1 + ny * o}
          x2={x2 + nx * o}
          y2={y2 + ny * o}
          stroke={colors.bond}
          strokeWidth={width}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}
