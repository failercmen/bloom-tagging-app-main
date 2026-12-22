import { BLOOM_LEVELS, type BloomLevel } from "./bloom";

export function bloomOrdinal(level: string): number | null {
  const idx = BLOOM_LEVELS.indexOf(level as BloomLevel);
  return idx >= 0 ? idx + 1 : null;
}

/** Cohen's kappa for two categorical label arrays of equal length. */
export function cohenKappa(a: string[], b: string[]): number | null {
  if (a.length === 0 || a.length !== b.length) return null;
  const n = a.length;
  const cats = [...new Set([...a, ...b])];
  const matrix = new Map<string, number>();
  for (const c1 of cats) {
    for (const c2 of cats) matrix.set(`${c1}|${c2}`, 0);
  }
  for (let i = 0; i < n; i++) {
    const key = `${a[i]}|${b[i]}`;
    matrix.set(key, (matrix.get(key) || 0) + 1);
  }

  let po = 0;
  for (const c of cats) po += (matrix.get(`${c}|${c}`) || 0) / n;

  const row: Record<string, number> = {};
  const col: Record<string, number> = {};
  for (const c of cats) {
    row[c] = 0;
    col[c] = 0;
  }
  for (const c1 of cats) {
    for (const c2 of cats) {
      const v = (matrix.get(`${c1}|${c2}`) || 0) / n;
      row[c1] += v;
      col[c2] += v;
    }
  }
  let pe = 0;
  for (const c of cats) pe += row[c] * col[c];
  if (Math.abs(1 - pe) < 1e-12) return 1;
  return (po - pe) / (1 - pe);
}

export function pearsonCorrelation(xs: number[], ys: number[]): number | null {
  if (xs.length < 2 || xs.length !== ys.length) return null;
  const n = xs.length;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx;
    const b = ys[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  if (dx === 0 || dy === 0) return null;
  return num / Math.sqrt(dx * dy);
}

function rank(values: number[]): number[] {
  const indexed = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array(values.length).fill(0);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) j++;
    const avg = (i + j + 2) / 2;
    for (let k = i; k <= j; k++) ranks[indexed[k].i] = avg;
    i = j + 1;
  }
  return ranks;
}

export function spearmanCorrelation(xs: number[], ys: number[]): number | null {
  if (xs.length < 2 || xs.length !== ys.length) return null;
  return pearsonCorrelation(rank(xs), rank(ys));
}

export type PairKappa = {
  taggerA: string;
  taggerB: string;
  n: number;
  agreement: number;
  kappa: number | null;
};

export type BloomErrorPoint = {
  questionId: string;
  bloom: string;
  bloomOrd: number;
  errorRate: number;
};

export function pairwiseKappas(
  byQuestion: Map<string, { taggerId: string; level: string }[]>,
  nameOf: (id: string) => string,
): PairKappa[] {
  const pairMap = new Map<string, { a: string[]; b: string[]; aId: string; bId: string }>();

  for (const tags of byQuestion.values()) {
    if (tags.length < 2) continue;
    for (let i = 0; i < tags.length; i++) {
      for (let j = i + 1; j < tags.length; j++) {
        const [x, y] =
          tags[i].taggerId < tags[j].taggerId
            ? [tags[i], tags[j]]
            : [tags[j], tags[i]];
        const key = `${x.taggerId}|${y.taggerId}`;
        let row = pairMap.get(key);
        if (!row) {
          row = { a: [], b: [], aId: x.taggerId, bId: y.taggerId };
          pairMap.set(key, row);
        }
        row.a.push(x.level);
        row.b.push(y.level);
      }
    }
  }

  return [...pairMap.values()]
    .map((row) => {
      let agree = 0;
      for (let i = 0; i < row.a.length; i++) {
        if (row.a[i] === row.b[i]) agree += 1;
      }
      return {
        taggerA: nameOf(row.aId),
        taggerB: nameOf(row.bId),
        n: row.a.length,
        agreement: row.a.length ? agree / row.a.length : 0,
        kappa: cohenKappa(row.a, row.b),
      };
    })
    .sort((a, b) => b.n - a.n);
}

export function meanErrorByBloom(points: BloomErrorPoint[]) {
  const buckets = new Map<string, number[]>();
  for (const p of points) {
    const arr = buckets.get(p.bloom) || [];
    arr.push(p.errorRate);
    buckets.set(p.bloom, arr);
  }
  return BLOOM_LEVELS.map((level) => {
    const vals = buckets.get(level) || [];
    const mean =
      vals.length > 0 ? vals.reduce((s, v) => s + v, 0) / vals.length : null;
    return { level, n: vals.length, meanError: mean };
  });
}
