import { BLOOM_LEVELS } from "~/lib/bloom";
import { useI18n } from "~/lib/i18n";

/** Top (Create) → bottom (Remember): deep teal → mint */
const LAYER_COLORS = [
  { fill: "#0f4c4a", text: "#f4fffc" },
  { fill: "#166963", text: "#f4fffc" },
  { fill: "#1f857c", text: "#f4fffc" },
  { fill: "#3ea396", text: "#f8fffc" },
  { fill: "#6fc0b0", text: "#083532" },
  { fill: "#a8d9cb", text: "#0b3b37" },
] as const;

const VB_W = 360;
const VB_H = 400;
const TOP_W = 96;
const BOTTOM_W = 328;
const TOP_Y = 18;
const BOTTOM_Y = 382;
const GAP = 5;

function layerGeometry(index: number) {
  const usable = BOTTOM_Y - TOP_Y;
  const step = usable / LAYER_COLORS.length;
  const y0 = TOP_Y + index * step;
  const y1 = y0 + step - GAP;
  const t0 = index / LAYER_COLORS.length;
  const t1 = (index + 1) / LAYER_COLORS.length;
  const w0 = TOP_W + (BOTTOM_W - TOP_W) * t0;
  const w1 = TOP_W + (BOTTOM_W - TOP_W) * t1;
  const x0l = (VB_W - w0) / 2;
  const x0r = x0l + w0;
  const x1l = (VB_W - w1) / 2;
  const x1r = x1l + w1;
  return {
    points: `${x0l},${y0} ${x0r},${y0} ${x1r},${y1} ${x1l},${y1}`,
    cx: VB_W / 2,
    cy: (y0 + y1) / 2,
  };
}

export function BloomPyramid() {
  const { t } = useI18n();
  // Pyramid shows highest cognitive process on top
  const levelsTopFirst = [...BLOOM_LEVELS].reverse();

  return (
    <div className="bloom-pyramid" role="img" aria-label={t("bloomGuide.imageAlt")}>
      <svg
        className="bloom-pyramid-svg"
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter
            id="bloom-pyramid-soft"
            x="-20%"
            y="-10%"
            width="140%"
            height="130%"
          >
            <feDropShadow
              dx="0"
              dy="10"
              stdDeviation="12"
              floodColor="#0f3d3a"
              floodOpacity="0.18"
            />
          </filter>
          <filter id="bloom-layer-shadow" x="-5%" y="-5%" width="110%" height="120%">
            <feDropShadow
              dx="0"
              dy="2"
              stdDeviation="2"
              floodColor="#062826"
              floodOpacity="0.22"
            />
          </filter>
          <linearGradient id="bloom-sheen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.08" />
          </linearGradient>
        </defs>

        <g filter="url(#bloom-pyramid-soft)">
          {levelsTopFirst.map((level, index) => {
            const { points, cx, cy } = layerGeometry(index);
            const colors = LAYER_COLORS[index];
            const number = BLOOM_LEVELS.length - index;
            return (
              <g key={level} filter="url(#bloom-layer-shadow)">
                <polygon points={points} fill={colors.fill} />
                <polygon points={points} fill="url(#bloom-sheen)" />
                <text
                  x={cx}
                  y={cy - 7}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={colors.text}
                  className="bloom-pyramid-num"
                >
                  {number}
                </text>
                <text
                  x={cx}
                  y={cy + 11}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={colors.text}
                  className="bloom-pyramid-label"
                >
                  {t(`bloom.${level}`)}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
