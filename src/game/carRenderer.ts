import { CarCustomisation, CarSpec } from './types';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function shadeHex(hex: string, factor: number): string {
  const { r, g, b } = hexToRgb(hex);
  const adjust = (c: number) =>
    Math.max(0, Math.min(255, Math.round(factor > 0 ? c + (255 - c) * factor : c * (1 + factor))));
  return `rgb(${adjust(r)}, ${adjust(g)}, ${adjust(b)})`;
}

function rgbaHex(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface TopDownCarRenderState {
  steerAngle: number; // radians, e.g. -0.45..0.45
  braking: boolean;
  nitroActive: boolean;
  headlightsOn: boolean;
  wheelSpin: number;
  time: number;
}

function createPaintFill(
  ctx: CanvasRenderingContext2D,
  custom: CarCustomisation,
  halfW: number,
  halfL: number
): CanvasGradient | string {
  const base = custom.paintColor;
  if (custom.paintFinish === 'matte') {
    const g = ctx.createLinearGradient(0, -halfW, 0, halfW);
    g.addColorStop(0, shadeHex(base, -0.08));
    g.addColorStop(0.5, base);
    g.addColorStop(1, shadeHex(base, -0.15));
    return g;
  }
  if (custom.paintFinish === 'pearl') {
    const g = ctx.createLinearGradient(-halfL, -halfW, halfL, halfW);
    g.addColorStop(0, shadeHex(base, 0.25));
    g.addColorStop(0.45, base);
    g.addColorStop(0.75, '#A78BFA');
    g.addColorStop(1, shadeHex(base, -0.25));
    return g;
  }
  if (custom.paintFinish === 'metallic') {
    const g = ctx.createLinearGradient(0, -halfW, 0, halfW);
    g.addColorStop(0, shadeHex(base, -0.22));
    g.addColorStop(0.28, shadeHex(base, 0.34));
    g.addColorStop(0.5, shadeHex(base, 0.08));
    g.addColorStop(0.75, shadeHex(base, 0.28));
    g.addColorStop(1, shadeHex(base, -0.32));
    return g;
  }
  // Gloss
  const g = ctx.createLinearGradient(0, -halfW, 0, halfW);
  g.addColorStop(0, shadeHex(base, -0.18));
  g.addColorStop(0.35, shadeHex(base, 0.18));
  g.addColorStop(0.5, base);
  g.addColorStop(1, shadeHex(base, -0.25));
  return g;
}

function traceBodyPath(
  ctx: CanvasRenderingContext2D,
  spec: CarSpec,
  custom: CarCustomisation
) {
  const wideExtra =
    custom.bodyKit === 'street_wide' ? 2.5 : custom.bodyKit === 'track_aero' ? 3.5 : 0;
  const L = spec.length * 0.5;
  const W = spec.width * 0.5 + wideExtra;

  ctx.beginPath();
  if (spec.chassisType === 'hatch') {
    ctx.moveTo(L * 0.96, -W * 0.72);
    ctx.quadraticCurveTo(L * 1.03, 0, L * 0.96, W * 0.72);
    ctx.lineTo(L * 0.4, W * 0.98);
    ctx.lineTo(-L * 0.75, W * 0.96);
    ctx.quadraticCurveTo(-L * 0.98, W * 0.85, -L * 0.98, 0);
    ctx.quadraticCurveTo(-L * 0.98, -W * 0.85, -L * 0.75, -W * 0.96);
    ctx.lineTo(L * 0.4, -W * 0.98);
    ctx.closePath();
  } else if (spec.chassisType === 'muscle') {
    ctx.moveTo(L * 0.98, -W * 0.86);
    ctx.lineTo(L * 1.02, 0);
    ctx.lineTo(L * 0.98, W * 0.86);
    ctx.lineTo(L * 0.45, W * 1.02);
    ctx.lineTo(-L * 0.45, W * 1.02);
    ctx.lineTo(-L * 0.98, W * 0.9);
    ctx.lineTo(-L * 0.98, -W * 0.9);
    ctx.lineTo(-L * 0.45, -W * 1.02);
    ctx.lineTo(L * 0.45, -W * 1.02);
    ctx.closePath();
  } else if (spec.chassisType === 'supercar' || spec.chassisType === 'hypercar') {
    ctx.moveTo(L * 0.95, -W * 0.58);
    ctx.quadraticCurveTo(L * 1.06, 0, L * 0.95, W * 0.58);
    ctx.bezierCurveTo(L * 0.55, W * 1.05, L * 0.1, W * 0.96, -L * 0.15, W * 1.02);
    ctx.bezierCurveTo(-L * 0.55, W * 1.08, -L * 0.88, W * 0.92, -L * 0.98, W * 0.76);
    ctx.lineTo(-L * 1.0, -W * 0.76);
    ctx.bezierCurveTo(-L * 0.88, -W * 0.92, -L * 0.55, -W * 1.08, -L * 0.15, -W * 1.02);
    ctx.bezierCurveTo(L * 0.1, -W * 0.96, L * 0.55, -W * 1.05, L * 0.95, -W * 0.58);
    ctx.closePath();
  } else {
    // Coupe / GT3
    ctx.moveTo(L * 0.96, -W * 0.7);
    ctx.quadraticCurveTo(L * 1.04, 0, L * 0.96, W * 0.7);
    ctx.bezierCurveTo(L * 0.55, W * 1.02, -L * 0.45, W * 1.04, -L * 0.95, W * 0.84);
    ctx.lineTo(-L * 0.98, -W * 0.84);
    ctx.bezierCurveTo(-L * 0.45, -W * 1.04, L * 0.55, -W * 1.02, L * 0.96, -W * 0.7);
    ctx.closePath();
  }
}

export function drawCarTopDown(
  ctx: CanvasRenderingContext2D,
  spec: CarSpec,
  custom: CarCustomisation,
  state: TopDownCarRenderState
) {
  const wideExtra =
    custom.bodyKit === 'street_wide' ? 2.5 : custom.bodyKit === 'track_aero' ? 3.5 : 0;
  const L = spec.length * 0.5;
  const W = spec.width * 0.5 + wideExtra;

  // 1. Headlight projection cones (underneath body)
  if (state.headlightsOn) {
    ctx.save();
    for (const side of [-1, 1]) {
      const hy = side * W * 0.56;
      const grad = ctx.createRadialGradient(L * 0.95, hy, 2, L * 3.1, hy, L * 2.5);
      grad.addColorStop(0, 'rgba(255, 250, 225, 0.36)');
      grad.addColorStop(0.5, 'rgba(224, 242, 254, 0.14)');
      grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(L * 0.92, hy - 3);
      ctx.lineTo(L * 4.4, hy - 32);
      ctx.lineTo(L * 4.4, hy + 32);
      ctx.lineTo(L * 0.92, hy + 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Ground drop shadow
  ctx.save();
  ctx.translate(-3, 5);
  traceBodyPath(ctx, spec, custom);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.fill();
  ctx.restore();

  // 3. Nitro exhaust flames & glow
  if (state.nitroActive) {
    ctx.save();
    const flicker = 0.85 + Math.sin(state.time * 48) * 0.25;
    const flameLen = (24 + Math.random() * 12) * flicker;
    for (const ey of [-W * 0.44, W * 0.44]) {
      const fGrad = ctx.createLinearGradient(-L, ey, -L - flameLen, ey);
      fGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      fGrad.addColorStop(0.35, 'rgba(56, 189, 248, 0.9)');
      fGrad.addColorStop(0.75, 'rgba(59, 130, 246, 0.45)');
      fGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.moveTo(-L * 0.95, ey - 4.2);
      ctx.quadraticCurveTo(-L - flameLen * 0.5, ey - 5.5, -L - flameLen, ey);
      ctx.quadraticCurveTo(-L - flameLen * 0.5, ey + 5.5, -L * 0.95, ey + 4.2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Wheels (4 corners with front wheel steering)
  const wheelPositions = [
    { x: L * 0.58, y: -W * 0.98, front: true },
    { x: L * 0.58, y: W * 0.98, front: true },
    { x: -L * 0.58, y: -W * 1.0, front: false },
    { x: -L * 0.58, y: W * 1.0, front: false },
  ];
  for (const wp of wheelPositions) {
    ctx.save();
    ctx.translate(wp.x, wp.y);
    if (wp.front) ctx.rotate(state.steerAngle * 0.65);
    ctx.fillStyle = '#0B0F17';
    ctx.strokeStyle = custom.wheelColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-7, -3.2, 14, 6.4, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 5. Front Bumper Splitter / Canards & Side Skirts (under body edges)
  if (custom.bumper !== 'stock') {
    ctx.save();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(L * 0.85, -W * 0.82);
    ctx.quadraticCurveTo(L * 1.12, 0, L * 0.85, W * 0.82);
    ctx.lineTo(L * 0.72, W * 0.72);
    ctx.lineTo(L * 0.72, -W * 0.72);
    ctx.closePath();
    ctx.fill();

    if (custom.bumper === 'aero_canards') {
      ctx.fillStyle = '#F59E0B';
      for (const side of [-1, 1]) {
        ctx.fillRect(L * 0.78, side * W * 0.86 - 1.5, 6, 3);
      }
    }
    ctx.restore();
  }

  if (custom.skirts !== 'stock') {
    ctx.save();
    ctx.fillStyle = custom.skirts === 'carbon_blade' ? '#111827' : shadeHex(custom.paintColor, -0.2);
    const skirtExtra = custom.skirts === 'wide_flare' ? 3 : 1.8;
    ctx.fillRect(-L * 0.42, -W - skirtExtra * 0.5, L * 0.84, skirtExtra + 2);
    ctx.fillRect(-L * 0.42, W - 2, L * 0.84, skirtExtra + 2);
    ctx.restore();
  }

  // 6. Main Painted Chassis Body
  ctx.save();
  traceBodyPath(ctx, spec, custom);
  ctx.fillStyle = createPaintFill(ctx, custom, W, L);
  ctx.fill();

  // Clip decals & panel lines to body silhouette
  ctx.clip();

  // Body kit widebody fender flares
  if (custom.bodyKit !== 'stock') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    for (const wx of [L * 0.58, -L * 0.58]) {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(wx, side * W * 0.96, 11, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Racing Decals / Stripes
  if (custom.decal !== 'none') {
    ctx.fillStyle = custom.decalColor;
    if (custom.decal === 'dual_stripe') {
      ctx.fillRect(-L * 1.05, -5.5, L * 2.1, 3.8);
      ctx.fillRect(-L * 1.05, 1.7, L * 2.1, 3.8);
    } else if (custom.decal === 'center_stripe') {
      ctx.fillRect(-L * 1.05, -4.5, L * 2.1, 9);
      ctx.fillStyle = 'rgba(15,23,42,0.5)';
      ctx.fillRect(-L * 1.05, -6, L * 2.1, 1.5);
      ctx.fillRect(-L * 1.05, 4.5, L * 2.1, 1.5);
    } else if (custom.decal === 'side_livery') {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(L * 0.45, side * W * 0.55);
        ctx.lineTo(-L * 0.85, side * W * 0.92);
        ctx.lineTo(-L * 0.95, side * W * 0.62);
        ctx.closePath();
        ctx.fill();
      }
    } else if (custom.decal === 'apex_numeral') {
      ctx.fillRect(-L * 1.05, -3, L * 2.1, 6);
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(L * 0.52, 0, 8, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('01', L * 0.52, 0.5);
    }
  }

  // Hood vents / shut lines
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(L * 0.35, -W * 0.62);
  ctx.lineTo(L * 0.82, -W * 0.45);
  ctx.moveTo(L * 0.35, W * 0.62);
  ctx.lineTo(L * 0.82, W * 0.45);
  ctx.stroke();

  if (spec.chassisType === 'muscle') {
    // Supercharger intake scoop
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(L * 0.38, -5, L * 0.28, 10);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(L * 0.62, -4, 3, 8);
  } else if (spec.chassisType === 'supercar' || spec.chassisType === 'hypercar') {
    // Mid-engine louvers
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(-L * 0.42 - i * 5, -W * 0.42, 2.5, W * 0.84);
    }
  }

  // Specular roof & hood gloss streak
  if (custom.paintFinish !== 'matte') {
    const sheen = ctx.createLinearGradient(-L * 0.7, -W, L * 0.7, W * 0.5);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.48, 'rgba(255,255,255,0.22)');
    sheen.addColorStop(0.54, 'rgba(255,255,255,0.04)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-L, -W, L * 2, W * 2);
  }

  ctx.restore();

  // Body outer crisp rim outline
  ctx.save();
  traceBodyPath(ctx, spec, custom);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  // 7. Cabin Glass & Roofline
  ctx.save();
  const cabFront = spec.chassisType === 'supercar' || spec.chassisType === 'hypercar' ? L * 0.42 : L * 0.28;
  const cabRear = spec.chassisType === 'hatch' ? -L * 0.72 : -L * 0.55;
  const cabW = W * 0.72;

  // Windshield + rear glass dark tint
  const glassGrad = ctx.createLinearGradient(cabRear, 0, cabFront, 0);
  glassGrad.addColorStop(0, '#090D16');
  glassGrad.addColorStop(0.5, '#1E293B');
  glassGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.moveTo(cabFront, -cabW * 0.85);
  ctx.quadraticCurveTo(cabFront + 6, 0, cabFront, cabW * 0.85);
  ctx.lineTo(cabRear, cabW * 0.75);
  ctx.quadraticCurveTo(cabRear - 4, 0, cabRear, -cabW * 0.75);
  ctx.closePath();
  ctx.fill();

  // Painted Roof Panel inside cabin
  const roofF = cabFront - 11;
  const roofR = cabRear + 9;
  ctx.fillStyle = custom.bodyKit === 'track_aero' ? '#111827' : shadeHex(custom.paintColor, 0.05);
  ctx.beginPath();
  ctx.roundRect(roofR, -cabW * 0.64, roofF - roofR, cabW * 1.28, 4);
  ctx.fill();

  // Glass reflection glint
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cabFront - 3, -cabW * 0.55);
  ctx.lineTo(cabFront - 7, -cabW * 0.15);
  ctx.stroke();
  ctx.restore();

  // 8. Side Mirrors
  ctx.save();
  ctx.fillStyle = shadeHex(custom.paintColor, -0.1);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(L * 0.18, side * (W + 1.5), 3.2, 2, side * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 9. Headlights & Taillights
  ctx.save();
  for (const side of [-1, 1]) {
    // Headlight lens
    ctx.fillStyle = state.headlightsOn ? '#FEF9C3' : '#E2E8F0';
    ctx.beginPath();
    ctx.ellipse(L * 0.9, side * W * 0.56, 3.8, 2.2, side * -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Taillight bar
    ctx.fillStyle = state.braking ? '#FF2E2E' : '#991B1B';
    ctx.fillRect(-L * 0.98, side * W * 0.52 - 3, 2.8, 6);
    if (state.braking) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.48)';
      ctx.beginPath();
      ctx.arc(-L * 0.98, side * W * 0.52, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 10. Rear Spoiler / Wing
  if (custom.spoiler !== 'none') {
    ctx.save();
    if (custom.spoiler === 'lip') {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-L * 0.96, -W * 0.78, 4.5, W * 1.56);
    } else if (custom.spoiler === 'gt_wing') {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-L * 0.92, -W * 0.48, 5, 2.5);
      ctx.fillRect(-L * 0.92, W * 0.48 - 2.5, 5, 2.5);
      ctx.fillStyle = '#090D16';
      ctx.fillRect(-L * 1.04, -W * 0.96, 6.5, W * 1.92);
      ctx.fillStyle = custom.paintColor;
      ctx.fillRect(-L * 1.05, -W * 0.98, 7, 2.2);
      ctx.fillRect(-L * 1.05, W * 0.98 - 2.2, 7, 2.2);
    } else if (custom.spoiler === 'swan_neck') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(-L * 0.88, -W * 0.35, 8, 2.2);
      ctx.fillRect(-L * 0.88, W * 0.35 - 2.2, 8, 2.2);
      ctx.fillStyle = '#0B0F17';
      ctx.beginPath();
      ctx.roundRect(-L * 1.07, -W * 1.04, 8, W * 2.08, 2);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-L * 1.07, -W * 1.04, 8, 2.2);
      ctx.fillRect(-L * 1.07, W * 1.04 - 2.2, 8, 2.2);
    }
    ctx.restore();
  }
}

function drawWheelRimSide(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  custom: CarCustomisation,
  spinAngle: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Tire rubber
  ctx.fillStyle = '#0A0D12';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Tire sidewall highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r - 2.5, 0, Math.PI * 2);
  ctx.stroke();

  // Brake rotor & caliper
  const rimR = r * 0.67;
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.78, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.65, -0.5, 0.7);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();

  // Rim spokes rotated
  ctx.rotate(spinAngle);
  ctx.strokeStyle = custom.wheelColor;
  ctx.fillStyle = custom.wheelColor;

  // Outer lip
  ctx.lineWidth = custom.rimStyle === 'deep_dish' ? 3.5 : 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, rimR, 0, Math.PI * 2);
  ctx.stroke();

  const spokes =
    custom.rimStyle === 'stock_5spoke'
      ? 5
      : custom.rimStyle === 'mesh_pro'
      ? 10
      : custom.rimStyle === 'turbine_aero'
      ? 8
      : 6;

  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    if (custom.rimStyle === 'turbine_aero') {
      ctx.quadraticCurveTo(
        Math.cos(a + 0.35) * rimR * 0.55,
        Math.sin(a + 0.35) * rimR * 0.55,
        Math.cos(a) * rimR,
        Math.sin(a) * rimR
      );
      ctx.lineWidth = 3;
    } else {
      ctx.lineTo(Math.cos(a) * rimR, Math.sin(a) * rimR);
      ctx.lineWidth = custom.rimStyle === 'mesh_pro' ? 1.6 : 2.8;
    }
    ctx.stroke();
  }

  // Center hub
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export type ShowroomViewAngle = 'side' | 'top' | 'quarter';

export function drawCarShowroom(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  spec: CarSpec,
  custom: CarCustomisation,
  angle: ShowroomViewAngle,
  time: number
) {
  ctx.clearRect(0, 0, width, height);

  if (angle === 'top') {
    ctx.save();
    ctx.translate(width * 0.5, height * 0.5);
    const scale = Math.min(width / 230, height / 135) * 1.45;
    ctx.scale(scale, scale);
    ctx.rotate(Math.sin(time * 0.45) * 0.04);

    // Subtle showroom floor spotlight ring
    const floorGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 95);
    floorGlow.addColorStop(0, rgbaHex(custom.paintColor, 0.22));
    floorGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = floorGlow;
    ctx.beginPath();
    ctx.ellipse(0, 0, 95, 58, 0, 0, Math.PI * 2);
    ctx.fill();

    drawCarTopDown(ctx, spec, custom, {
      steerAngle: Math.sin(time * 0.8) * 0.25,
      braking: false,
      nitroActive: false,
      headlightsOn: true,
      wheelSpin: time * 2,
      time,
    });
    ctx.restore();
    return;
  }

  // Illustrated 2D Side / Three-Quarter Profile
  const cx = width * 0.5;
  const cy = height * 0.58;
  const scale = Math.min(width / 460, height / 230) * (angle === 'quarter' ? 1.08 : 1.15);
  const idleBob = Math.sin(time * 2.1) * 1.4;

  ctx.save();
  ctx.translate(cx, cy + idleBob);
  ctx.scale(scale, scale);

  // Showroom ground reflection & contact shadow
  const shadowGrad = ctx.createRadialGradient(0, 56, 20, 0, 56, 195);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.36)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(0, 58, 190, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle floor paint reflection
  const refGrad = ctx.createLinearGradient(0, 52, 0, 92);
  refGrad.addColorStop(0, rgbaHex(custom.paintColor, 0.24));
  refGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = refGrad;
  ctx.beginPath();
  ctx.ellipse(0, 68, 155, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Car facing RIGHT (+x is front, -x is rear)
  const frontX = 148;
  const rearX = -148;
  const wheelR = 29;
  const frontWheelX = 95;
  const rearWheelX = -95;
  const wheelY = 34;

  // Headlight glow beam extending right
  const beam = ctx.createRadialGradient(frontX - 10, 8, 4, frontX + 125, 14, 150);
  const glowPulse = 0.28 + Math.sin(time * 3) * 0.06;
  beam.addColorStop(0, `rgba(254, 249, 195, ${glowPulse})`);
  beam.addColorStop(0.5, 'rgba(186, 230, 253, 0.1)');
  beam.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(frontX - 8, 2);
  ctx.lineTo(frontX + 210, -28);
  ctx.lineTo(frontX + 210, 55);
  ctx.lineTo(frontX - 8, 16);
  ctx.closePath();
  ctx.fill();

  // Rear Spoiler behind cabin
  if (custom.spoiler !== 'none') {
    ctx.save();
    if (custom.spoiler === 'lip') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(rearX + 12, -16);
      ctx.lineTo(rearX - 4, -24);
      ctx.lineTo(rearX + 4, -12);
      ctx.closePath();
      ctx.fill();
    } else if (custom.spoiler === 'gt_wing') {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(rearX + 10, -34, 5, 22);
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(rearX - 8, -38);
      ctx.lineTo(rearX + 28, -33);
      ctx.lineTo(rearX + 25, -28);
      ctx.lineTo(rearX - 10, -33);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = custom.paintColor;
      ctx.fillRect(rearX - 6, -42, 16, 12);
    } else if (custom.spoiler === 'swan_neck') {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(rearX + 16, -15);
      ctx.lineTo(rearX + 4, -44);
      ctx.lineTo(rearX + 12, -44);
      ctx.lineTo(rearX + 22, -15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#090D16';
      ctx.fillRect(rearX - 14, -46, 42, 7);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(rearX - 14, -47, 14, 10);
    }
    ctx.restore();
  }

  // Body Silhouette Path (varies by ChassisType)
  ctx.save();
  ctx.beginPath();
  if (spec.chassisType === 'hatch') {
    ctx.moveTo(rearX + 6, 32);
    ctx.lineTo(rearX + 4, -18);
    ctx.quadraticCurveTo(rearX + 12, -48, rearX + 48, -50);
    ctx.lineTo(15, -50);
    ctx.quadraticCurveTo(65, -24, frontX - 6, -6);
    ctx.quadraticCurveTo(frontX + 4, 12, frontX - 4, 34);
    ctx.lineTo(rearX + 12, 34);
    ctx.closePath();
  } else if (spec.chassisType === 'muscle') {
    ctx.moveTo(rearX + 2, 32);
    ctx.lineTo(rearX, -18);
    ctx.lineTo(rearX + 36, -24);
    ctx.lineTo(rearX + 65, -48);
    ctx.lineTo(28, -48);
    ctx.lineTo(68, -20);
    ctx.lineTo(frontX - 2, -12);
    ctx.lineTo(frontX + 4, 32);
    ctx.closePath();
  } else if (spec.chassisType === 'supercar' || spec.chassisType === 'hypercar') {
    ctx.moveTo(rearX + 4, 34);
    ctx.lineTo(rearX + 2, -14);
    ctx.quadraticCurveTo(rearX + 35, -30, -35, -45);
    ctx.quadraticCurveTo(25, -48, 72, -16);
    ctx.quadraticCurveTo(frontX - 10, -8, frontX + 6, 22);
    ctx.lineTo(frontX, 36);
    ctx.closePath();
  } else {
    // Coupe / GT3
    ctx.moveTo(rearX + 4, 33);
    ctx.lineTo(rearX + 2, -14);
    ctx.quadraticCurveTo(rearX + 28, -24, -40, -47);
    ctx.lineTo(22, -47);
    ctx.quadraticCurveTo(65, -22, frontX - 4, -8);
    ctx.quadraticCurveTo(frontX + 5, 14, frontX - 2, 34);
    ctx.closePath();
  }

  // Paint gradient fill
  const pGrad = ctx.createLinearGradient(0, -50, 0, 38);
  if (custom.paintFinish === 'matte') {
    pGrad.addColorStop(0, shadeHex(custom.paintColor, -0.05));
    pGrad.addColorStop(0.55, custom.paintColor);
    pGrad.addColorStop(1, shadeHex(custom.paintColor, -0.25));
  } else if (custom.paintFinish === 'pearl') {
    pGrad.addColorStop(0, shadeHex(custom.paintColor, 0.3));
    pGrad.addColorStop(0.45, custom.paintColor);
    pGrad.addColorStop(0.7, '#818CF8');
    pGrad.addColorStop(1, shadeHex(custom.paintColor, -0.3));
  } else {
    pGrad.addColorStop(0, shadeHex(custom.paintColor, 0.25));
    pGrad.addColorStop(0.35, custom.paintColor);
    pGrad.addColorStop(0.6, shadeHex(custom.paintColor, -0.15));
    pGrad.addColorStop(1, shadeHex(custom.paintColor, -0.4));
  }
  ctx.fillStyle = pGrad;
  ctx.fill();

  // Clip side decals to side body
  ctx.save();
  ctx.clip();
  if (custom.decal === 'side_livery' || custom.decal === 'dual_stripe') {
    ctx.fillStyle = custom.decalColor;
    ctx.beginPath();
    ctx.moveTo(rearX + 18, 12);
    ctx.lineTo(frontX - 35, 16);
    ctx.lineTo(frontX - 45, 23);
    ctx.lineTo(rearX + 10, 20);
    ctx.closePath();
    ctx.fill();
  } else if (custom.decal === 'apex_numeral') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.ellipse(0, 6, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('01', 0, 7);
  } else if (custom.decal === 'center_stripe') {
    ctx.fillStyle = custom.decalColor;
    ctx.fillRect(-150, -48, 300, 5);
  }

  // Side intake vent for supercar/hypercar
  if (spec.chassisType === 'supercar' || spec.chassisType === 'hypercar' || spec.chassisType === 'gt3') {
    ctx.fillStyle = '#090D16';
    ctx.beginPath();
    ctx.moveTo(-18, -6);
    ctx.lineTo(-56, -12);
    ctx.lineTo(-50, 18);
    ctx.lineTo(-14, 14);
    ctx.closePath();
    ctx.fill();
  }

  // Body specular highlight
  if (custom.paintFinish !== 'matte') {
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rearX + 24, -12);
    ctx.quadraticCurveTo(0, -16, frontX - 24, -4);
    ctx.stroke();
  }
  ctx.restore();

  // Body outline
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  // Side Windows
  ctx.save();
  const winGrad = ctx.createLinearGradient(0, -44, 0, -12);
  winGrad.addColorStop(0, '#334155');
  winGrad.addColorStop(0.5, '#0F172A');
  winGrad.addColorStop(1, '#020617');
  ctx.fillStyle = winGrad;
  ctx.beginPath();
  if (spec.chassisType === 'hatch') {
    ctx.moveTo(rearX + 34, -20);
    ctx.lineTo(rearX + 52, -43);
    ctx.lineTo(12, -43);
    ctx.lineTo(54, -18);
  } else {
    ctx.moveTo(-58, -19);
    ctx.lineTo(-32, -40);
    ctx.lineTo(18, -40);
    ctx.lineTo(58, -17);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0B0F17';
  ctx.lineWidth = 2;
  ctx.stroke();

  // B-pillar
  ctx.fillStyle = '#0B0F17';
  ctx.fillRect(-6, -41, 4, 23);
  ctx.restore();

  // Side mirror
  ctx.fillStyle = shadeHex(custom.paintColor, -0.1);
  ctx.beginPath();
  ctx.roundRect(44, -20, 11, 7, 3);
  ctx.fill();

  // Front Bumper Splitter / Aero Canards
  if (custom.bumper !== 'stock') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(frontX - 38, 30, 48, 6);
    if (custom.bumper === 'aero_canards') {
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(frontX - 18, 12, 16, 4);
    }
  }

  // Side Skirts
  if (custom.skirts !== 'stock') {
    ctx.fillStyle = custom.skirts === 'carbon_blade' ? '#090D16' : shadeHex(custom.paintColor, -0.2);
    ctx.fillRect(rearWheelX + 32, 29, frontWheelX - rearWheelX - 64, 8);
  }

  // Headlight & Taillight details
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.ellipse(frontX - 10, 4, 10, 4.5, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.roundRect(rearX + 2, -8, 12, 8, 2);
  ctx.fill();

  // Wheel arches
  ctx.fillStyle = '#06080C';
  for (const wx of [rearWheelX, frontWheelX]) {
    ctx.beginPath();
    ctx.arc(wx, wheelY, wheelR + 4.5, Math.PI, 0);
    ctx.fill();
    if (custom.bodyKit !== 'stock') {
      ctx.strokeStyle = custom.bodyKit === 'track_aero' ? '#0F172A' : shadeHex(custom.paintColor, -0.18);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(wx, wheelY, wheelR + 6, Math.PI * 1.05, -0.05);
      ctx.stroke();
    }
  }

  // Render Front & Rear Detailed Rims
  drawWheelRimSide(ctx, rearWheelX, wheelY, wheelR, custom, angle === 'quarter' ? 0.3 : 0);
  drawWheelRimSide(ctx, frontWheelX, wheelY, wheelR, custom, angle === 'quarter' ? 0.6 : 0);

  ctx.restore();
}
