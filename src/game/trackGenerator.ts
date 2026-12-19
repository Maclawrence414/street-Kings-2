import { EnvironmentId } from './types';

export interface Vec2 {
  x: number;
  y: number;
}

export interface TrackSample {
  x: number;
  y: number;
  tx: number; // unit tangent x
  ty: number; // unit tangent y
  nx: number; // unit normal x (right of direction)
  ny: number; // unit normal y
  s: number;  // cumulative arc length from start
  curvature: number;
  isBridge?: boolean;
  isIntersection?: boolean;
}

export interface SceneryProp {
  kind:
    | 'building'
    | 'neon_billboard'
    | 'tree'
    | 'palm'
    | 'pine'
    | 'cactus'
    | 'rock'
    | 'lamp'
    | 'barn'
    | 'snow_building';
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  color: string;
  accent?: string;
  label?: string;
}

export interface TrackData {
  environmentId: EnvironmentId;
  isSprint: boolean;
  roadWidth: number;
  samples: TrackSample[];
  totalLength: number;
  props: SceneryProp[];
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

function catmullRom(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function getControlPoints(env: EnvironmentId, isSprint: boolean): Vec2[] {
  if (isSprint) {
    switch (env) {
      case 'neon_city':
        return [
          { x: 0, y: 0 },
          { x: 750, y: 0 },
          { x: 1400, y: -320 },
          { x: 1400, y: -1100 },
          { x: 2250, y: -1450 },
          { x: 3100, y: -1050 },
          { x: 3900, y: -1400 },
          { x: 4700, y: -900 },
        ];
      case 'desert_highway':
        return [
          { x: 0, y: 0 },
          { x: 950, y: -180 },
          { x: 1850, y: 260 },
          { x: 2700, y: -350 },
          { x: 3600, y: -120 },
          { x: 4500, y: 420 },
          { x: 5400, y: 120 },
        ];
      case 'mountain_roads':
        return [
          { x: 0, y: 0 },
          { x: 650, y: -220 },
          { x: 1150, y: -820 },
          { x: 550, y: -1350 },
          { x: 1250, y: -1900 },
          { x: 2250, y: -1650 },
          { x: 2950, y: -2350 },
        ];
      default:
        return [
          { x: 0, y: 0 },
          { x: 800, y: -150 },
          { x: 1600, y: 300 },
          { x: 2350, y: -250 },
          { x: 3200, y: -750 },
          { x: 4100, y: -420 },
          { x: 4950, y: -850 },
        ];
    }
  }

  switch (env) {
    case 'neon_city':
      return [
        { x: -1100, y: 800 },
        { x: 0, y: 800 },
        { x: 1100, y: 800 },
        { x: 1550, y: 350 },
        { x: 1500, y: -550 },
        { x: 750, y: -950 },
        { x: 50, y: -450 },
        { x: -750, y: -900 },
        { x: -1500, y: -450 },
        { x: -1550, y: 350 },
      ];
    case 'desert_highway':
      return [
        { x: -1300, y: 700 },
        { x: 200, y: 750 },
        { x: 1550, y: 500 },
        { x: 1850, y: -350 },
        { x: 950, y: -950 },
        { x: -200, y: -680 },
        { x: -1250, y: -950 },
        { x: -1750, y: -150 },
      ];
    case 'coastal_highway':
      return [
        { x: -1100, y: 850 },
        { x: 350, y: 920 },
        { x: 1500, y: 450 },
        { x: 1700, y: -400 },
        { x: 850, y: -900 },
        { x: -350, y: -800 },
        { x: -1400, y: -350 },
        { x: -1550, y: 450 },
      ];
    case 'mountain_roads':
      return [
        { x: -1050, y: 800 },
        { x: 150, y: 820 },
        { x: 1200, y: 580 },
        { x: 1550, y: -180 },
        { x: 820, y: -520 },
        { x: 1350, y: -1050 },
        { x: 200, y: -1250 },
        { x: -750, y: -720 },
        { x: -1450, y: -920 },
        { x: -1550, y: 120 },
      ];
    case 'countryside':
      return [
        { x: -1000, y: 720 },
        { x: 250, y: 760 },
        { x: 1300, y: 380 },
        { x: 1350, y: -480 },
        { x: 450, y: -880 },
        { x: -450, y: -580 },
        { x: -1250, y: -780 },
        { x: -1450, y: 80 },
      ];
    case 'snow_city':
      return [
        { x: -1100, y: 780 },
        { x: 100, y: 780 },
        { x: 1200, y: 740 },
        { x: 1520, y: 120 },
        { x: 1120, y: -620 },
        { x: 120, y: -850 },
        { x: -650, y: -380 },
        { x: -1350, y: -680 },
        { x: -1520, y: 160 },
      ];
  }
}

// Deterministic seeded pseudo-random
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateTrack(env: EnvironmentId, isSprint: boolean): TrackData {
  const pts = getControlPoints(env, isSprint);
  const roadWidth = env === 'mountain_roads' ? 195 : env === 'desert_highway' ? 235 : 220;
  const subSteps = 26;
  const raw: Vec2[] = [];

  if (isSprint) {
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let j = 0; j < subSteps; j++) {
        raw.push(catmullRom(p0, p1, p2, p3, j / subSteps));
      }
    }
    raw.push(pts[pts.length - 1]);
  } else {
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];
      for (let j = 0; j < subSteps; j++) {
        raw.push(catmullRom(p0, p1, p2, p3, j / subSteps));
      }
    }
  }

  const samples: TrackSample[] = [];
  let s = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < raw.length; i++) {
    const curr = raw[i];
    const prev = isSprint ? raw[Math.max(0, i - 1)] : raw[(i - 1 + raw.length) % raw.length];
    const next = isSprint
      ? raw[Math.min(raw.length - 1, i + 1)]
      : raw[(i + 1) % raw.length];

    if (i > 0) {
      s += Math.hypot(curr.x - raw[i - 1].x, curr.y - raw[i - 1].y);
    }

    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    const nx = -ty;
    const ny = tx;

    // Estimate curvature from angle change
    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    const a1 = Math.atan2(dy1, dx1);
    const a2 = Math.atan2(dy2, dx2);
    let da = a2 - a1;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;

    const isBridge =
      env === 'mountain_roads' && i > raw.length * 0.34 && i < raw.length * 0.44;
    const isIntersection =
      (env === 'neon_city' || env === 'snow_city') && (i === 28 || i === Math.floor(raw.length * 0.55));

    samples.push({
      x: curr.x,
      y: curr.y,
      tx,
      ty,
      nx,
      ny,
      s,
      curvature: Math.abs(da),
      isBridge,
      isIntersection,
    });

    minX = Math.min(minX, curr.x);
    maxX = Math.max(maxX, curr.x);
    minY = Math.min(minY, curr.y);
    maxY = Math.max(maxY, curr.y);
  }

  const last = samples[samples.length - 1];
  const first = samples[0];
  const totalLength = isSprint
    ? s
    : s + Math.hypot(first.x - last.x, first.y - last.y);

  // Place rich trackside scenery props safely outside road boundaries
  const rng = mulberry32(env.length * 9137 + (isSprint ? 131 : 7));
  const props: SceneryProp[] = [];
  const billboardTexts = ['APEX', 'NITRO', 'TURBO', 'KINGS', 'DRIFT', 'VELOCE'];

  const isNearTrack = (px: number, py: number, minDist: number) => {
    for (let k = 0; k < samples.length; k += 2) {
      const dx = px - samples[k].x;
      const dy = py - samples[k].y;
      if (dx * dx + dy * dy < minDist * minDist) return true;
    }
    return false;
  };

  for (let i = 0; i < samples.length; i += 4) {
    const sp = samples[i];
    if (sp.isBridge) continue;

    // Streetlamps in cities
    if ((env === 'neon_city' || env === 'snow_city' || env === 'coastal_highway') && i % 8 === 0) {
      for (const side of [-1, 1]) {
        const lx = sp.x + sp.nx * side * (roadWidth * 0.58);
        const ly = sp.y + sp.ny * side * (roadWidth * 0.58);
        if (!isNearTrack(lx, ly, roadWidth * 0.52)) {
          props.push({
            kind: 'lamp',
            x: lx,
            y: ly,
            w: 14,
            h: 14,
            rotation: Math.atan2(sp.ty, sp.tx),
            color: env === 'neon_city' ? '#38BDF8' : '#FDE68A',
          });
        }
      }
    }

    for (const side of [-1, 1]) {
      const dist = roadWidth * 0.92 + rng() * 210;
      const px = sp.x + sp.nx * side * dist;
      const py = sp.y + sp.ny * side * dist;
      if (isNearTrack(px, py, roadWidth * 0.74)) continue;

      if (env === 'neon_city') {
        if (rng() < 0.2) {
          props.push({
            kind: 'neon_billboard',
            x: px,
            y: py,
            w: 95,
            h: 28,
            rotation: Math.atan2(sp.ty, sp.tx),
            color: '#0F172A',
            accent: rng() > 0.5 ? '#38BDF8' : '#F59E0B',
            label: billboardTexts[Math.floor(rng() * billboardTexts.length)],
          });
        } else {
          const bw = 110 + rng() * 95;
          const bh = 110 + rng() * 95;
          props.push({
            kind: 'building',
            x: px,
            y: py,
            w: bw,
            h: bh,
            rotation: Math.atan2(sp.ty, sp.tx),
            color: rng() > 0.5 ? '#161E2E' : '#1B2438',
            accent: rng() > 0.5 ? '#38BDF8' : '#FBBF24',
          });
        }
      } else if (env === 'snow_city') {
        if (rng() < 0.65) {
          props.push({
            kind: 'snow_building',
            x: px,
            y: py,
            w: 110 + rng() * 85,
            h: 110 + rng() * 85,
            rotation: Math.atan2(sp.ty, sp.tx),
            color: '#334155',
            accent: '#FDE68A',
          });
        } else {
          props.push({
            kind: 'pine',
            x: px,
            y: py,
            w: 44 + rng() * 24,
            h: 44 + rng() * 24,
            rotation: rng() * Math.PI * 2,
            color: '#1E463B',
            accent: '#F8FAFC',
          });
        }
      } else if (env === 'desert_highway') {
        if (rng() < 0.55) {
          props.push({
            kind: 'cactus',
            x: px,
            y: py,
            w: 24 + rng() * 14,
            h: 24 + rng() * 14,
            rotation: rng() * Math.PI * 2,
            color: '#3F7D44',
          });
        } else {
          props.push({
            kind: 'rock',
            x: px,
            y: py,
            w: 60 + rng() * 75,
            h: 50 + rng() * 65,
            rotation: rng() * Math.PI * 2,
            color: '#9A5B32',
            accent: '#B87242',
          });
        }
      } else if (env === 'coastal_highway') {
        if (side === -1 && dist > roadWidth * 1.15) continue; // keep ocean side open
        if (rng() < 0.72) {
          props.push({
            kind: 'palm',
            x: px,
            y: py,
            w: 52 + rng() * 22,
            h: 52 + rng() * 22,
            rotation: rng() * Math.PI * 2,
            color: '#15803D',
          });
        } else {
          props.push({
            kind: 'building',
            x: px,
            y: py,
            w: 95 + rng() * 55,
            h: 85 + rng() * 45,
            rotation: Math.atan2(sp.ty, sp.tx),
            color: '#F1F5F9',
            accent: '#FB7185',
          });
        }
      } else if (env === 'mountain_roads') {
        if (rng() < 0.75) {
          props.push({
            kind: 'pine',
            x: px,
            y: py,
            w: 48 + rng() * 26,
            h: 48 + rng() * 26,
            rotation: rng() * Math.PI * 2,
            color: '#14532D',
          });
        } else {
          props.push({
            kind: 'rock',
            x: px,
            y: py,
            w: 75 + rng() * 65,
            h: 65 + rng() * 55,
            rotation: rng() * Math.PI * 2,
            color: '#475569',
            accent: '#64748B',
          });
        }
      } else {
        // Countryside
        if (rng() < 0.8) {
          props.push({
            kind: 'tree',
            x: px,
            y: py,
            w: 50 + rng() * 28,
            h: 50 + rng() * 28,
            rotation: rng() * Math.PI * 2,
            color: '#166534',
            accent: '#22C55E',
          });
        } else {
          props.push({
            kind: 'barn',
            x: px,
            y: py,
            w: 90 + rng() * 40,
            h: 72 + rng() * 35,
            rotation: Math.atan2(sp.ty, sp.tx),
            color: '#991B1B',
            accent: '#F8FAFC',
          });
        }
      }
    }
  }

  return {
    environmentId: env,
    isSprint,
    roadWidth,
    samples,
    totalLength,
    props,
    bounds: {
      minX: minX - 450,
      maxX: maxX + 450,
      minY: minY - 450,
      maxY: maxY + 450,
    },
  };
}

export function findClosestSampleIndex(track: TrackData, x: number, y: number, hintIdx?: number): {
  index: number;
  distSq: number;
  signedOffset: number;
} {
  const samples = track.samples;
  const n = samples.length;
  let bestIdx = 0;
  let bestDistSq = Infinity;

  if (hintIdx !== undefined && hintIdx >= 0 && hintIdx < n) {
    const window = 28;
    for (let offset = -window; offset <= window; offset++) {
      const idx = track.isSprint
        ? Math.max(0, Math.min(n - 1, hintIdx + offset))
        : (hintIdx + offset + n) % n;
      const dx = x - samples[idx].x;
      const dy = y - samples[idx].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestIdx = idx;
      }
    }
    if (bestDistSq < (track.roadWidth * 2.2) ** 2) {
      const sp = samples[bestIdx];
      const signedOffset = (x - sp.x) * sp.nx + (y - sp.y) * sp.ny;
      return { index: bestIdx, distSq: bestDistSq, signedOffset };
    }
  }

  for (let i = 0; i < n; i++) {
    const dx = x - samples[i].x;
    const dy = y - samples[i].y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = i;
    }
  }

  const sp = samples[bestIdx];
  const signedOffset = (x - sp.x) * sp.nx + (y - sp.y) * sp.ny;
  return { index: bestIdx, distSq: bestDistSq, signedOffset };
}
