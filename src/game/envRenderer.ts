import { getEnvironmentById } from './data';
import { SceneryProp, TrackData } from './trackGenerator';

function drawProp(ctx: CanvasRenderingContext2D, prop: SceneryProp, time: number, envId: string) {
  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.rotate(prop.rotation);

  if (prop.kind === 'building' || prop.kind === 'snow_building') {
    const hw = prop.w * 0.5;
    const hh = prop.h * 0.5;

    // Building shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(-hw + 14, -hh + 14, prop.w, prop.h);

    // Base architectural body
    ctx.fillStyle = prop.color;
    ctx.fillRect(-hw, -hh, prop.w, prop.h);

    // Rooftop stepped tier
    ctx.fillStyle = envId === 'snow_city' ? '#E2E8F0' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(-hw + 10, -hh + 10, prop.w - 20, prop.h - 20);

    // Rooftop HVAC & architectural lines
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-hw, -hh, prop.w, prop.h);

    // Illuminated window grid along perimeter
    const winColor = prop.accent || '#FBBF24';
    ctx.fillStyle = winColor;
    const cols = Math.max(2, Math.floor(prop.w / 22));
    for (let c = 0; c < cols; c++) {
      const wx = -hw + 10 + c * ((prop.w - 24) / Math.max(1, cols - 1));
      ctx.fillRect(wx, -hh + 3, 7, 3);
      ctx.fillRect(wx, hh - 6, 7, 3);
    }

    if (prop.kind === 'snow_building') {
      ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
      ctx.beginPath();
      ctx.roundRect(-hw + 14, -hh + 14, prop.w - 28, prop.h - 28, 6);
      ctx.fill();
    }
  } else if (prop.kind === 'neon_billboard') {
    const hw = prop.w * 0.5;
    const hh = prop.h * 0.5;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-hw + 6, -hh + 6, prop.w, prop.h);

    ctx.fillStyle = '#0B1120';
    ctx.fillRect(-hw, -hh, prop.w, prop.h);
    ctx.strokeStyle = prop.accent || '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-hw, -hh, prop.w, prop.h);

    ctx.fillStyle = prop.accent || '#38BDF8';
    ctx.font = 'bold 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(prop.label || 'STREET KINGS', 0, 1);
  } else if (prop.kind === 'barn') {
    const hw = prop.w * 0.5;
    const hh = prop.h * 0.5;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(-hw + 10, -hh + 10, prop.w, prop.h);
    ctx.fillStyle = prop.color;
    ctx.fillRect(-hw, -hh, prop.w, prop.h);
    // Pitched roof ridge
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-hw + 4, 0);
    ctx.lineTo(hw - 4, 0);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-hw, -hh, prop.w, prop.h);
  } else if (prop.kind === 'tree' || prop.kind === 'pine') {
    const r = prop.w * 0.5;
    const sway = Math.sin(time * 1.4 + prop.x * 0.01) * 1.8;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.arc(8, 8, r * 0.95, 0, Math.PI * 2);
    ctx.fill();

    // Trunk center dot
    ctx.fillStyle = '#451A03';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    ctx.fill();

    if (prop.kind === 'pine') {
      // Star-like layered pine canopy
      ctx.fillStyle = prop.color;
      ctx.beginPath();
      const spikes = 9;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? r : r * 0.58;
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const px = Math.cos(a) * rad + sway * 0.4;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      if (prop.accent) {
        ctx.fillStyle = prop.accent;
        ctx.beginPath();
        ctx.arc(sway * 0.3, 0, r * 0.38, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Lush deciduous canopy clusters
      ctx.fillStyle = prop.color;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.38 + sway * 0.4, Math.sin(a) * r * 0.38, r * 0.58, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = prop.accent || '#22C55E';
      ctx.beginPath();
      ctx.arc(sway * 0.5 - 3, -3, r * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (prop.kind === 'palm') {
    const r = prop.w * 0.55;
    const sway = Math.sin(time * 2 + prop.y * 0.01) * 0.08;
    ctx.rotate(sway);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.arc(10, 10, r * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // 7 palm fronds
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#15803D' : '#16A34A';
      ctx.beginPath();
      ctx.ellipse(r * 0.52, 0, r * 0.55, r * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'cactus') {
    const r = prop.w * 0.42;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.arc(5, 5, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = prop.color;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-r, -3, r * 2, 6);
  } else if (prop.kind === 'rock') {
    const hw = prop.w * 0.5;
    const hh = prop.h * 0.5;
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(7, 7, hw, hh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = prop.color;
    ctx.beginPath();
    ctx.moveTo(-hw, -hh * 0.4);
    ctx.lineTo(-hw * 0.2, -hh);
    ctx.lineTo(hw * 0.85, -hh * 0.5);
    ctx.lineTo(hw, hh * 0.45);
    ctx.lineTo(0, hh);
    ctx.lineTo(-hw * 0.75, hh * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = prop.accent || '#94A3B8';
    ctx.beginPath();
    ctx.arc(-hw * 0.15, -hh * 0.18, hw * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'lamp') {
    // Glowing light pool on asphalt/sidewalk
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 62);
    glow.addColorStop(0, envId === 'neon_city' ? 'rgba(56, 189, 248, 0.24)' : 'rgba(254, 240, 138, 0.22)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = prop.color;
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function renderEnvironmentAndTrack(
  ctx: CanvasRenderingContext2D,
  track: TrackData,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  time: number
) {
  const env = getEnvironmentById(track.environmentId);
  const samples = track.samples;
  const rw = track.roadWidth;

  // 1. Base Ground / Terrain Fill
  ctx.fillStyle = env.groundColor;
  ctx.fillRect(camX - viewW, camY - viewH, viewW * 2, viewH * 2);

  // Subtle terrain texture grid/speckles in world space
  ctx.save();
  const gridSize = 260;
  const gx0 = Math.floor((camX - viewW * 0.7) / gridSize) * gridSize;
  const gy0 = Math.floor((camY - viewH * 0.7) / gridSize) * gridSize;
  for (let gx = gx0; gx < camX + viewW * 0.7; gx += gridSize) {
    for (let gy = gy0; gy < camY + viewH * 0.7; gy += gridSize) {
      if (env.id === 'neon_city' || env.id === 'snow_city') {
        ctx.strokeStyle = 'rgba(255,255,255,0.03)';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx + 10, gy + 10, gridSize - 20, gridSize - 20);
      } else if (env.id === 'countryside') {
        ctx.fillStyle = ((gx + gy) / gridSize) % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
        ctx.fillRect(gx, gy, gridSize, gridSize);
      }
    }
  }
  ctx.restore();

  // Coastal ocean shoreline along the outer bottom/left edge
  if (env.id === 'coastal_highway') {
    ctx.save();
    const oceanGrad = ctx.createLinearGradient(0, -1500, 0, 1500);
    oceanGrad.addColorStop(0, '#0284C7');
    oceanGrad.addColorStop(1, '#0369A1');
    ctx.fillStyle = oceanGrad;
    ctx.beginPath();
    ctx.moveTo(-3600, 1180);
    for (let x = -3600; x <= 3600; x += 240) {
      ctx.lineTo(x, 1150 + Math.sin(x * 0.004 + time * 1.4) * 32);
    }
    ctx.lineTo(3600, 3600);
    ctx.lineTo(-3600, 3600);
    ctx.closePath();
    ctx.fill();

    // Sea foam edge
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    for (let x = -3600; x <= 3600; x += 240) {
      const y = 1150 + Math.sin(x * 0.004 + time * 1.4) * 32;
      if (x === -3600) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Mountain gorge chasm under bridge
  if (env.id === 'mountain_roads') {
    ctx.save();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(700, -1250, 750, 620);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(700, -1250, 750, 620);
    ctx.restore();
  }

  // Helper to stroke the whole track path
  const traceCenterPath = () => {
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      if (i === 0) ctx.moveTo(samples[i].x, samples[i].y);
      else ctx.lineTo(samples[i].x, samples[i].y);
    }
    if (!track.isSprint) ctx.closePath();
  };

  // 2. Road Shoulder / Outer Barrier Shadow & Curbs
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = track.isSprint ? 'round' : 'butt';

  // Outer shoulder/guardrail
  traceCenterPath();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = rw + 28;
  ctx.stroke();

  // Alternating colored curbs along track edges
  traceCenterPath();
  ctx.strokeStyle = env.curbSecondary;
  ctx.lineWidth = rw + 14;
  ctx.stroke();

  traceCenterPath();
  ctx.setLineDash([28, 28]);
  ctx.strokeStyle = env.curbPrimary;
  ctx.lineWidth = rw + 14;
  ctx.stroke();
  ctx.setLineDash([]);

  // 3. Main Asphalt Surface
  traceCenterPath();
  ctx.strokeStyle = env.roadColor;
  ctx.lineWidth = rw;
  ctx.stroke();

  // Subtle wet sheen / tire groove darkened racing line
  traceCenterPath();
  ctx.strokeStyle = env.id === 'neon_city' ? 'rgba(56, 189, 248, 0.06)' : 'rgba(0, 0, 0, 0.14)';
  ctx.lineWidth = rw * 0.56;
  ctx.stroke();

  // Road Edge White Lines
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const sp = samples[i];
      const ex = sp.x + sp.nx * side * (rw * 0.45);
      const ey = sp.y + sp.ny * side * (rw * 0.45);
      if (i === 0) ctx.moveTo(ex, ey);
      else ctx.lineTo(ex, ey);
    }
    if (!track.isSprint) ctx.closePath();
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Center Dashed Lane Divider
  traceCenterPath();
  ctx.setLineDash([26, 26]);
  ctx.strokeStyle = env.id === 'desert_highway' ? 'rgba(251, 191, 36, 0.65)' : 'rgba(248, 250, 252, 0.45)';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.setLineDash([]);

  // City Crosswalk Intersections
  for (let i = 0; i < samples.length; i++) {
    const sp = samples[i];
    if (sp.isIntersection) {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(Math.atan2(sp.ty, sp.tx));
      // Cross street asphalt
      ctx.fillStyle = env.roadColor;
      ctx.fillRect(-75, -rw * 1.4, 150, rw * 2.8);
      // Crosswalk zebra stripes
      ctx.fillStyle = 'rgba(248, 250, 252, 0.6)';
      for (let z = -rw * 0.4; z <= rw * 0.4; z += 22) {
        ctx.fillRect(-52, z - 6, 24, 12);
        ctx.fillRect(28, z - 6, 24, 12);
      }
      ctx.restore();
    }
    if (sp.isBridge) {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(Math.atan2(sp.ty, sp.tx));
      ctx.fillStyle = '#475569';
      ctx.fillRect(-14, -rw * 0.56, 28, 8);
      ctx.fillRect(-14, rw * 0.56 - 8, 28, 8);
      ctx.restore();
    }
  }

  // 4. Start / Finish Line Checkered Gate
  const start = samples[0];
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(Math.atan2(start.ty, start.tx));
  const squares = 12;
  const sqSize = (rw * 0.9) / squares;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < squares; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#F8FAFC' : '#0F172A';
      ctx.fillRect(-sqSize + row * sqSize, -rw * 0.45 + col * sqSize, sqSize, sqSize);
    }
  }
  // Overhead start gantry pillars
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(-8, -rw * 0.54, 16, 10);
  ctx.fillRect(-8, rw * 0.54 - 10, 16, 10);
  ctx.restore();

  // If Sprint, also draw Finish Arch at the end
  if (track.isSprint) {
    const fin = samples[samples.length - 1];
    ctx.save();
    ctx.translate(fin.x, fin.y);
    ctx.rotate(Math.atan2(fin.ty, fin.tx));
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < squares; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#F8FAFC' : '#0F172A';
        ctx.fillRect(-sqSize + row * sqSize, -rw * 0.45 + col * sqSize, sqSize, sqSize);
      }
    }
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-8, -rw * 0.54, 16, 10);
    ctx.fillRect(-8, rw * 0.54 - 10, 16, 10);
    ctx.restore();
  }

  ctx.restore();

  // 5. Render Visible Scenery Props (Frustum culled for smooth 60fps)
  const margin = 240;
  const left = camX - viewW * 0.6 - margin;
  const right = camX + viewW * 0.6 + margin;
  const top = camY - viewH * 0.6 - margin;
  const bottom = camY + viewH * 0.6 + margin;

  for (let i = 0; i < track.props.length; i++) {
    const p = track.props[i];
    if (p.x >= left && p.x <= right && p.y >= top && p.y <= bottom) {
      drawProp(ctx, p, time, env.id);
    }
  }
}
