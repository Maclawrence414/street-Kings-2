import { drawCarTopDown } from './carRenderer';
import {
  AI_RIVAL_NAMES,
  CARS,
  computeEffectiveStats,
  createDefaultCustomisation,
  createEmptyUpgrades,
  getCarById,
  getEnvironmentById,
  PAINT_COLORS,
} from './data';
import { renderEnvironmentAndTrack } from './envRenderer';
import { soundEngine } from './soundEngine';
import { findClosestSampleIndex, generateTrack, TrackData } from './trackGenerator';
import {
  AIDifficulty,
  CarCustomisation,
  CarSpec,
  CarStats,
  PlayerSave,
  RaceLaunchConfig,
} from './types';

export interface RacerEntity {
  id: string;
  name: string;
  isPlayer: boolean;
  spec: CarSpec;
  custom: CarCustomisation;
  stats: CarStats;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  steerAngle: number;
  speed: number;
  nitro: number; // 0..100
  nitroActive: boolean;
  braking: boolean;
  wheelSpin: number;
  sampleIdx: number;
  lap: number; // 1-based current lap
  lapProgress: number; // 0..1 within current lap
  totalProgress: number; // continuous progress for sorting positions
  lapStartMs: number;
  bestLapMs: number;
  finished: boolean;
  finishTimeMs: number;
  eliminated: boolean;
  // AI fields
  aiPersonality: 'aggressive' | 'precision' | 'speedster';
  aiLaneOffset: number;
  aiTargetOffset: number;
  aiPaceFactor: number;
}

interface SkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface EnvParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

export interface HudSnapshot {
  countdown: number; // 3, 2, 1, 0 (GO!), -1 (racing)
  countdownLabel: string;
  speedKmh: number;
  gear: number;
  position: number;
  totalActiveRacers: number;
  lap: number;
  totalLaps: number;
  progressPct: number;
  elapsedMs: number;
  timeRemainingMs: number;
  nitroPct: number;
  nitroActive: boolean;
  overtakes: number;
  topSpeedKmh: number;
  bannerMessage: string | null;
  minimapRacers: Array<{ x: number; y: number; isPlayer: boolean; eliminated: boolean }>;
  standingsPreview: Array<{ id: string; name: string; isPlayer: boolean; eliminated: boolean }>;
}

export interface InputControls {
  accelerate: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  nitro: boolean;
}

export class RaceSimulation {
  public track: TrackData;
  public racers: RacerEntity[] = [];
  public player!: RacerEntity;
  public config: RaceLaunchConfig;
  public timeRemainingMs: number;
  public elapsedMs = 0;
  public countdownTimer = 3.2;
  public lastCountdownInt = 4;
  public raceStarted = false;
  public raceEnded = false;
  public paused = false;

  private skidMarks: SkidMark[] = [];
  private particles: Particle[] = [];
  private envParticles: EnvParticle[] = [];
  private time = 0;
  private camX = 0;
  private camY = 0;
  private camZoom = 1;
  private shakeIntensity = 0;
  private prevPlayerPos = 1;
  private overtakes = 0;
  private topSpeedKmh = 0;
  private nitroUsedSeconds = 0;
  private wasNitroActive = false;
  private bannerMessage: string | null = null;
  private bannerTimer = 0;
  private knockoutRoundCleared = 0;

  private onFinishCallback: (summary: {
    position: number;
    totalRacers: number;
    raceTimeMs: number;
    bestLapMs: number;
    topSpeedKmh: number;
    overtakes: number;
    nitroUsedSeconds: number;
    eliminated: boolean;
    timeTrialSuccess: boolean;
    standings: Array<{ id: string; name: string; isPlayer: boolean }>;
  }) => void;

  constructor(
    config: RaceLaunchConfig,
    save: PlayerSave,
    onFinish: RaceSimulation['onFinishCallback']
  ) {
    this.config = config;
    this.onFinishCallback = onFinish;
    this.track = generateTrack(config.environment, config.mode === 'sprint');

    // Time trial target clock
    const approxTimePerLapSec = (this.track.totalLength / 440) * 1.18;
    this.timeRemainingMs =
      config.mode === 'time_trial'
        ? Math.round(approxTimePerLapSec * config.laps * 1000 + 6000)
        : 0;

    this.spawnGrid(save);
    this.initEnvParticles();

    this.camX = this.player.x;
    this.camY = this.player.y;
  }

  private spawnGrid(save: PlayerSave) {
    const playerCar = getCarById(save.selectedCarId);
    const owned = save.ownedCars[save.selectedCarId];
    const playerCustom = owned ? owned.custom : createDefaultCustomisation(playerCar);
    const playerUpgrades = owned ? owned.upgrades : createEmptyUpgrades();
    const playerStats = computeEffectiveStats(playerCar, playerUpgrades);

    const numOpponents =
      this.config.mode === 'time_trial'
        ? 0
        : this.config.mode === 'street_challenge'
        ? 1
        : this.config.mode === 'knockout'
        ? 4
        : 5;

    const totalSlots = numOpponents + 1;
    const samples = this.track.samples;
    const startIdx = this.track.isSprint ? 2 : samples.length - 12;

    const diffBase =
      this.config.difficulty === 'easy'
        ? 0.85
        : this.config.difficulty === 'normal'
        ? 0.96
        : 1.05;

    const candidateCars = CARS.filter((c) => {
      const avg = (c.stats.speed + c.stats.acceleration) / 2;
      const pAvg = (playerStats.speed + playerStats.acceleration) / 2;
      return Math.abs(avg - pAvg) <= 22;
    });
    const pool = candidateCars.length >= 3 ? candidateCars : CARS;

    // Create AI opponents ahead of player on grid
    for (let i = 0; i < totalSlots; i++) {
      const isPlayer = i === totalSlots - 1;
      const row = Math.floor(i / 2);
      const col = i % 2 === 0 ? -1 : 1;

      const sIdx = this.track.isSprint
        ? Math.max(0, startIdx + (totalSlots - 1 - i) * 1)
        : (startIdx - row * 3 + samples.length) % samples.length;

      const sp = samples[sIdx];
      const latOffset = col * (this.track.roadWidth * 0.19);
      const x = sp.x + sp.nx * latOffset - sp.tx * (row * 16);
      const y = sp.y + sp.ny * latOffset - sp.ty * (row * 16);
      const angle = Math.atan2(sp.ty, sp.tx);

      if (isPlayer) {
        const initialLap = !this.track.isSprint && sIdx > samples.length * 0.5 ? 0 : 1;
        const entity: RacerEntity = {
          id: 'player',
          name: save.username || 'Player',
          isPlayer: true,
          spec: playerCar,
          custom: playerCustom,
          stats: playerStats,
          x,
          y,
          vx: 0,
          vy: 0,
          angle,
          steerAngle: 0,
          speed: 0,
          nitro: 100,
          nitroActive: false,
          braking: false,
          wheelSpin: 0,
          sampleIdx: sIdx,
          lap: initialLap,
          lapProgress: sIdx / samples.length,
          totalProgress: initialLap - 1 + sIdx / samples.length,
          lapStartMs: 0,
          bestLapMs: Infinity,
          finished: false,
          finishTimeMs: 0,
          eliminated: false,
          aiPersonality: 'precision',
          aiLaneOffset: latOffset,
          aiTargetOffset: latOffset,
          aiPaceFactor: 1,
        };
        this.player = entity;
        this.racers.push(entity);
      } else {
        const aiSpec = pool[(i * 3 + 1) % pool.length];
        const aiCustom = createDefaultCustomisation(aiSpec);
        aiCustom.paintColor = PAINT_COLORS[(i * 2 + 1) % PAINT_COLORS.length].hex;
        aiCustom.spoiler = i % 2 === 0 ? 'gt_wing' : 'lip';
        aiCustom.decal = i % 3 === 0 ? 'dual_stripe' : 'side_livery';
        const personalities: Array<'aggressive' | 'precision' | 'speedster'> = [
          'aggressive',
          'precision',
          'speedster',
        ];
        const aiName =
          this.config.mode === 'street_challenge' && this.config.rivalName
            ? this.config.rivalName
            : AI_RIVAL_NAMES[i % AI_RIVAL_NAMES.length];

        const paceVariance = 0.94 + (i / Math.max(1, totalSlots)) * 0.12;
        const aiStats = { ...aiSpec.stats };
        const initialLap = !this.track.isSprint && sIdx > samples.length * 0.5 ? 0 : 1;
        const entity: RacerEntity = {
          id: `ai_${i}`,
          name: aiName,
          isPlayer: false,
          spec: aiSpec,
          custom: aiCustom,
          stats: aiStats,
          x,
          y,
          vx: 0,
          vy: 0,
          angle,
          steerAngle: 0,
          speed: 0,
          nitro: 100,
          nitroActive: false,
          braking: false,
          wheelSpin: 0,
          sampleIdx: sIdx,
          lap: initialLap,
          lapProgress: sIdx / samples.length,
          totalProgress: initialLap - 1 + sIdx / samples.length,
          lapStartMs: 0,
          bestLapMs: Infinity,
          finished: false,
          finishTimeMs: 0,
          eliminated: false,
          aiPersonality: personalities[i % 3],
          aiLaneOffset: latOffset,
          aiTargetOffset: latOffset,
          aiPaceFactor: diffBase * paceVariance,
        };
        this.racers.push(entity);
      }
    }
    this.prevPlayerPos = this.racers.length;
  }

  private initEnvParticles() {
    for (let i = 0; i < 75; i++) {
      this.envParticles.push({
        x: (Math.random() - 0.5) * 1800,
        y: (Math.random() - 0.5) * 1100,
        vx: (Math.random() - 0.5) * 80,
        vy: 60 + Math.random() * 140,
        size: 1.5 + Math.random() * 2.5,
        alpha: 0.25 + Math.random() * 0.45,
      });
    }
  }

  private showBanner(msg: string, duration = 2.2) {
    this.bannerMessage = msg;
    this.bannerTimer = duration;
  }

  private spawnParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    speed: number,
    life: number,
    size: number
  ) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: size * (0.7 + Math.random() * 0.6),
        color,
        alpha: 1,
        life,
        maxLife: life,
      });
    }
  }

  public update(dt: number, input: InputControls) {
    if (this.paused || this.raceEnded) return;
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= clampedDt;
      if (this.bannerTimer <= 0) this.bannerMessage = null;
    }

    // Countdown sequence
    if (!this.raceStarted) {
      this.countdownTimer -= clampedDt;
      const curInt = Math.ceil(this.countdownTimer);
      if (curInt < this.lastCountdownInt && curInt >= 1 && curInt <= 3) {
        this.lastCountdownInt = curInt;
        soundEngine.playCountdown(false);
      }
      if (this.countdownTimer <= 0) {
        this.raceStarted = true;
        soundEngine.playCountdown(true);
        this.showBanner('GO!', 1.2);
      }
      // Still update camera gently during countdown
      this.camX += (this.player.x - this.camX) * 0.12;
      this.camY += (this.player.y - this.camY) * 0.12;
      return;
    }

    this.elapsedMs += clampedDt * 1000;
    if (this.config.mode === 'time_trial') {
      this.timeRemainingMs -= clampedDt * 1000;
      if (this.timeRemainingMs <= 0) {
        this.timeRemainingMs = 0;
        this.concludeRace(false, false);
        return;
      }
    }

    const env = getEnvironmentById(this.track.environmentId);

    // Update each racer
    for (const r of this.racers) {
      if (r.eliminated) continue;
      if (r.finished) {
        // Gentle coast down after finish
        r.vx *= 0.96;
        r.vy *= 0.96;
        r.x += r.vx * clampedDt;
        r.y += r.vy * clampedDt;
        continue;
      }

      if (r.isPlayer) {
        this.stepCarPhysics(r, clampedDt, input, env.gripMultiplier);
      } else {
        const aiInput = this.computeAIInput(r, env.gripMultiplier);
        this.stepCarPhysics(r, clampedDt, aiInput, env.gripMultiplier);
      }

      this.updateTrackProgress(r);
    }

    // Car-to-car collisions
    this.resolveCarCollisions();

    // Update race order & overtakes
    const sorted = this.getSortedRacers();
    const playerRank = sorted.findIndex((r) => r.isPlayer) + 1;
    if (playerRank < this.prevPlayerPos && this.elapsedMs > 2500) {
      this.overtakes += this.prevPlayerPos - playerRank;
    }
    this.prevPlayerPos = playerRank;

    // Knockout elimination check
    if (this.config.mode === 'knockout') {
      const completedLap = this.knockoutRoundCleared + 1;
      const activeRacers = this.racers.filter((r) => !r.eliminated);
      const finishedRoundCount = activeRacers.filter(
        (r) => r.lap > completedLap || r.finished
      ).length;

      if (activeRacers.length > 1 && finishedRoundCount >= activeRacers.length - 1) {
        // Last active racer gets knocked out
        const rankedActive = sorted.filter((r) => !r.eliminated);
        const last = rankedActive[rankedActive.length - 1];
        if (last) {
          last.eliminated = true;
          this.knockoutRoundCleared++;
          if (last.isPlayer) {
            this.showBanner('KNOCKED OUT!', 2.5);
            this.concludeRace(true, false);
            return;
          } else {
            this.showBanner(`${last.name} ELIMINATED`, 2.0);
          }
        }
      }
    }

    // Engine sound update
    const maxSpeedPx = this.getTopSpeedPx(this.player.stats);
    const speedNorm = Math.min(1, this.player.speed / maxSpeedPx);
    const fwdX = Math.cos(this.player.angle);
    const fwdY = Math.sin(this.player.angle);
    const latSpeed = Math.abs(-fwdY * this.player.vx + fwdX * this.player.vy);
    soundEngine.updateRaceEngine(
      speedNorm,
      this.player.nitroActive,
      Math.min(1, latSpeed / 220)
    );

    // Camera follow with look-ahead & dynamic speed zoom
    const lookAhead = 75 + speedNorm * 115;
    const targetCamX = this.player.x + Math.cos(this.player.angle) * lookAhead;
    const targetCamY = this.player.y + Math.sin(this.player.angle) * lookAhead;
    this.camX += (targetCamX - this.camX) * Math.min(1, clampedDt * 6.5);
    this.camY += (targetCamY - this.camY) * Math.min(1, clampedDt * 6.5);

    const targetZoom = 1.02 - speedNorm * 0.14 - (this.player.nitroActive ? 0.05 : 0);
    this.camZoom += (targetZoom - this.camZoom) * Math.min(1, clampedDt * 4);

    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - clampedDt * 24);
    }

    // Decay skidmarks & particles
    for (let i = this.skidMarks.length - 1; i >= 0; i--) {
      this.skidMarks[i].alpha -= clampedDt * 0.085;
      if (this.skidMarks[i].alpha <= 0) this.skidMarks.splice(i, 1);
    }
    if (this.skidMarks.length > 520) {
      this.skidMarks.splice(0, this.skidMarks.length - 520);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= clampedDt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // Update environmental particles relative to camera
    for (const ep of this.envParticles) {
      ep.x += ep.vx * clampedDt;
      ep.y += ep.vy * clampedDt;
      if (ep.y > 580) ep.y = -580;
      if (ep.x > 950) ep.x = -950;
      if (ep.x < -950) ep.x = 950;
    }

    // Check if player finished race
    if (this.player.finished) {
      this.concludeRace(false, true);
    }
  }

  private getTopSpeedPx(stats: CarStats): number {
    return 440 + stats.speed * 3.85; // ~650 to ~825 px/sec
  }

  private stepCarPhysics(
    r: RacerEntity,
    dt: number,
    input: InputControls,
    envGrip: number
  ) {
    const prevX = r.x;
    const prevY = r.y;

    const baseTopSpeed = this.getTopSpeedPx(r.stats) * (r.isPlayer ? 1 : r.aiPaceFactor);
    const accelRate = (280 + r.stats.acceleration * 4.4) * (r.isPlayer ? 1 : r.aiPaceFactor);
    const brakeRate = 480 + r.stats.braking * 5.2;
    const turnRate = 2.1 + (r.stats.handling / 100) * 1.45;

    // Nitro logic
    const canNitro = input.nitro && r.nitro > 4 && input.accelerate;
    if (canNitro) {
      r.nitroActive = true;
      const drainRate = 24 - (r.stats.nitro / 100) * 9;
      r.nitro = Math.max(0, r.nitro - drainRate * dt);
      if (r.isPlayer) {
        this.nitroUsedSeconds += dt;
        if (!this.wasNitroActive) {
          soundEngine.playNitroBurst();
          this.shakeIntensity = Math.max(this.shakeIntensity, 6);
        }
      }
    } else {
      r.nitroActive = false;
      const recharge = 4.5 + (r.stats.nitro / 100) * 4.5;
      r.nitro = Math.min(100, r.nitro + recharge * dt);
    }
    if (r.isPlayer) this.wasNitroActive = r.nitroActive;

    const fwdX = Math.cos(r.angle);
    const fwdY = Math.sin(r.angle);
    const rightX = -fwdY;
    const rightY = fwdX;

    let fwdSpeed = r.vx * fwdX + r.vy * fwdY;
    let latSpeed = r.vx * rightX + r.vy * rightY;

    // Steering input
    let steer = 0;
    if (input.left) steer -= 1;
    if (input.right) steer += 1;
    r.steerAngle += (steer * 0.48 - r.steerAngle) * Math.min(1, dt * 14);

    const steerFactor = Math.min(1, Math.abs(fwdSpeed) / 140);
    const reverseSign = fwdSpeed < -15 ? -1 : 1;
    r.angle += steer * turnRate * steerFactor * reverseSign * dt;

    // Throttle / Brake
    r.braking = false;
    const effectiveTop = r.nitroActive ? baseTopSpeed * 1.32 : baseTopSpeed;
    const effectiveAccel = r.nitroActive ? accelRate * 1.65 : accelRate;

    if (input.accelerate) {
      if (fwdSpeed < effectiveTop) {
        fwdSpeed += effectiveAccel * dt;
      } else {
        fwdSpeed *= 0.992;
      }
    } else if (input.brake) {
      r.braking = true;
      if (fwdSpeed > 15) {
        fwdSpeed = Math.max(0, fwdSpeed - brakeRate * dt);
      } else {
        fwdSpeed = Math.max(-180, fwdSpeed - accelRate * 0.55 * dt);
      }
    } else {
      // Natural rolling resistance
      fwdSpeed *= Math.pow(0.62, dt);
    }

    // Track proximity & off-road / guardrail handling
    const closest = findClosestSampleIndex(this.track, r.x, r.y, r.sampleIdx);
    r.sampleIdx = closest.index;
    const halfRoad = this.track.roadWidth * 0.5;
    const absOff = Math.abs(closest.signedOffset);

    if (absOff > halfRoad * 0.95) {
      // Off-road curb / shoulder drag
      fwdSpeed *= Math.pow(0.45, dt);
      if (r.isPlayer && Math.random() < 0.35 && Math.abs(fwdSpeed) > 120) {
        const env = getEnvironmentById(this.track.environmentId);
        this.spawnParticles(
          r.x,
          r.y,
          1,
          env.id === 'snow_city' ? '#E2E8F0' : '#D97706',
          70,
          0.35,
          4
        );
      }
    }

    // Lateral grip / Drift physics
    const grip =
      r.spec.driftFactor -
      ((r.stats.handling - 50) / 100) * 0.045 +
      (1 - envGrip) * 0.12;
    const clampedGrip = Math.max(0.8, Math.min(0.965, grip));
    latSpeed *= Math.pow(clampedGrip, dt * 60);

    // Recombine velocity
    const nFwdX = Math.cos(r.angle);
    const nFwdY = Math.sin(r.angle);
    const nRightX = -nFwdY;
    const nRightY = nFwdX;

    r.vx = nFwdX * fwdSpeed + nRightX * latSpeed;
    r.vy = nFwdY * fwdSpeed + nRightY * latSpeed;
    r.x += r.vx * dt;
    r.y += r.vy * dt;

    // Outer guardrail wall deflection so no car ever escapes track bounds
    const maxAllowed = halfRoad * 1.18;
    const postClosest = findClosestSampleIndex(this.track, r.x, r.y, r.sampleIdx);
    if (Math.abs(postClosest.signedOffset) > maxAllowed) {
      const sp = this.track.samples[postClosest.index];
      const sign = Math.sign(postClosest.signedOffset);
      r.x = sp.x + sp.nx * sign * maxAllowed;
      r.y = sp.y + sp.ny * sign * maxAllowed;
      r.vx *= 0.68;
      r.vy *= 0.68;
      // Nudge angle toward track tangent
      const trackAngle = Math.atan2(sp.ty, sp.tx);
      let diff = trackAngle - r.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      r.angle += diff * 0.32;

      if (r.isPlayer && Math.abs(fwdSpeed) > 160) {
        soundEngine.playCollision(0.45);
        this.shakeIntensity = Math.max(this.shakeIntensity, 7);
        this.spawnParticles(r.x, r.y, 6, '#FBBF24', 180, 0.32, 3);
      }
    }

    r.speed = Math.hypot(r.vx, r.vy);
    r.wheelSpin += r.speed * dt * 0.08;

    const kmh = Math.round(r.speed * 0.39);
    if (r.isPlayer && kmh > this.topSpeedKmh) {
      this.topSpeedKmh = kmh;
    }

    // Tyre skid marks & smoke during heavy drift or hard braking
    const isDrifting = Math.abs(latSpeed) > 95 || (r.braking && r.speed > 260);
    if (isDrifting) {
      const rearX = -nFwdX * (r.spec.length * 0.34);
      const rearY = -nFwdY * (r.spec.length * 0.34);
      const tireOff = r.spec.width * 0.42;
      for (const side of [-1, 1]) {
        this.skidMarks.push({
          x1: prevX + rearX + nRightX * tireOff * side,
          y1: prevY + rearY + nRightY * tireOff * side,
          x2: r.x + rearX + nRightX * tireOff * side,
          y2: r.y + rearY + nRightY * tireOff * side,
          alpha: 0.42,
        });
      }
      if (Math.random() < 0.45) {
        this.spawnParticles(
          r.x + rearX,
          r.y + rearY,
          1,
          'rgba(203, 213, 225, 0.7)',
          35,
          0.45,
          5.5
        );
      }
    }
  }

  private computeAIInput(r: RacerEntity, envGrip: number): InputControls {
    const samples = this.track.samples;
    const n = samples.length;
    const lookSteps = r.aiPersonality === 'precision' ? 10 : 12;
    const targetIdx = this.track.isSprint
      ? Math.min(n - 1, r.sampleIdx + lookSteps)
      : (r.sampleIdx + lookSteps) % n;

    // Check if another car is directly ahead to attempt an overtake
    let avoidShift = 0;
    for (const other of this.racers) {
      if (other.id === r.id || other.eliminated) continue;
      const dx = other.x - r.x;
      const dy = other.y - r.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 145) {
        const fwdDot = dx * Math.cos(r.angle) + dy * Math.sin(r.angle);
        if (fwdDot > 25) {
          const sideDot = dx * -Math.sin(r.angle) + dy * Math.cos(r.angle);
          avoidShift = sideDot >= 0 ? -this.track.roadWidth * 0.25 : this.track.roadWidth * 0.25;
          break;
        }
      }
    }

    const desiredOff = Math.max(
      -this.track.roadWidth * 0.34,
      Math.min(this.track.roadWidth * 0.34, r.aiTargetOffset + avoidShift)
    );
    r.aiLaneOffset += (desiredOff - r.aiLaneOffset) * 0.06;

    const targetSample = samples[targetIdx];
    const tx = targetSample.x + targetSample.nx * r.aiLaneOffset;
    const ty = targetSample.y + targetSample.ny * r.aiLaneOffset;

    const desiredAngle = Math.atan2(ty - r.y, tx - r.x);
    let angleDiff = desiredAngle - r.angle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

    // Curvature check further ahead for realistic corner braking
    const curveIdx = this.track.isSprint
      ? Math.min(n - 1, r.sampleIdx + 16)
      : (r.sampleIdx + 16) % n;
    const upcomingCurvature = samples[curveIdx].curvature;

    const sharpCorner = upcomingCurvature > 0.14 || Math.abs(angleDiff) > 0.65;
    const needBrake = sharpCorner && r.speed > (380 * envGrip);
    const useNitro =
      !sharpCorner &&
      Math.abs(angleDiff) < 0.14 &&
      r.nitro > 45 &&
      r.aiPersonality !== 'precision' &&
      this.config.difficulty !== 'easy';

    return {
      accelerate: !needBrake,
      brake: needBrake,
      left: angleDiff < -0.06,
      right: angleDiff > 0.06,
      nitro: useNitro,
    };
  }

  private resolveCarCollisions() {
    for (let i = 0; i < this.racers.length; i++) {
      const a = this.racers[i];
      if (a.eliminated) continue;
      for (let j = i + 1; j < this.racers.length; j++) {
        const b = this.racers[j];
        if (b.eliminated) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = (a.spec.width + b.spec.width) * 0.56;

        if (dist > 0 && dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          // Impulse exchange
          const relVx = b.vx - a.vx;
          const relVy = b.vy - a.vy;
          const relDot = relVx * nx + relVy * ny;
          if (relDot < 0) {
            const impulse = relDot * 0.85;
            a.vx += impulse * nx;
            a.vy += impulse * ny;
            b.vx -= impulse * nx;
            b.vy -= impulse * ny;

            if ((a.isPlayer || b.isPlayer) && Math.abs(relDot) > 75) {
              soundEngine.playCollision(Math.min(1, Math.abs(relDot) / 280));
              this.shakeIntensity = Math.max(this.shakeIntensity, 8);
              this.spawnParticles(
                (a.x + b.x) * 0.5,
                (a.y + b.y) * 0.5,
                9,
                '#FBBF24',
                220,
                0.35,
                3.2
              );
            }
          }
        }
      }
    }
  }

  private updateTrackProgress(r: RacerEntity) {
    const n = this.track.samples.length;
    const prevProg = r.lapProgress;
    const newProg = r.sampleIdx / n;

    if (!this.track.isSprint) {
      // Detect start/finish line crossing forward
      if (prevProg > 0.82 && newProg < 0.18) {
        const lapTime = this.elapsedMs - r.lapStartMs;
        if (r.lap >= 1 && lapTime > 4000 && lapTime < r.bestLapMs) {
          r.bestLapMs = lapTime;
        }
        r.lapStartMs = this.elapsedMs;
        r.lap++;
        if (r.lap > this.config.laps) {
          r.finished = true;
          r.finishTimeMs = this.elapsedMs;
        } else if (r.isPlayer && r.lap === this.config.laps && this.config.laps > 1) {
          this.showBanner('FINAL LAP!', 2.0);
        }
      } else if (prevProg < 0.15 && newProg > 0.85 && r.lap > 0) {
        r.lap--;
      }
      r.lapProgress = newProg;
      r.totalProgress = Math.max(0, (r.lap - 1) + r.lapProgress);
    } else {
      r.lapProgress = newProg;
      r.totalProgress = newProg;
      if (r.sampleIdx >= n - 3) {
        r.finished = true;
        r.finishTimeMs = this.elapsedMs;
        r.bestLapMs = this.elapsedMs;
      }
    }
  }

  public getSortedRacers(): RacerEntity[] {
    return [...this.racers].sort((a, b) => {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      if (a.finished && b.finished) return a.finishTimeMs - b.finishTimeMs;
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      return b.totalProgress - a.totalProgress;
    });
  }

  private concludeRace(eliminated: boolean, timeTrialSuccess: boolean) {
    if (this.raceEnded) return;
    this.raceEnded = true;
    soundEngine.stopRaceEngineLoop();

    const sorted = this.getSortedRacers();
    const pos = Math.max(1, sorted.findIndex((r) => r.isPlayer) + 1);
    const won = !eliminated && (this.config.mode === 'time_trial' ? timeTrialSuccess : pos === 1);

    if (won) {
      soundEngine.playVictory();
    } else {
      soundEngine.playDefeat();
    }

    this.onFinishCallback({
      position: pos,
      totalRacers: this.racers.length,
      raceTimeMs: this.elapsedMs,
      bestLapMs: isFinite(this.player.bestLapMs) ? this.player.bestLapMs : this.elapsedMs,
      topSpeedKmh: this.topSpeedKmh,
      overtakes: this.overtakes,
      nitroUsedSeconds: Math.round(this.nitroUsedSeconds),
      eliminated,
      timeTrialSuccess,
      standings: sorted.map((r) => ({ id: r.id, name: r.name, isPlayer: r.isPlayer })),
    });
  }

  public getHudSnapshot(): HudSnapshot {
    const sorted = this.getSortedRacers();
    const position = Math.max(1, sorted.findIndex((r) => r.isPlayer) + 1);
    const activeCount = this.racers.filter((r) => !r.eliminated).length;
    const speedKmh = Math.round(this.player.speed * 0.39);
    const maxKmh = Math.round(this.getTopSpeedPx(this.player.stats) * 0.39);
    const gear = Math.min(6, Math.max(1, Math.ceil((speedKmh / Math.max(1, maxKmh)) * 6)));

    let countdownLabel = '';
    if (!this.raceStarted) {
      countdownLabel = String(Math.max(1, Math.ceil(this.countdownTimer)));
    }

    const totalUnits = this.track.isSprint ? 1 : this.config.laps;
    const progressPct = Math.min(100, Math.round((this.player.totalProgress / totalUnits) * 100));

    return {
      countdown: this.raceStarted ? -1 : Math.ceil(this.countdownTimer),
      countdownLabel,
      speedKmh,
      gear,
      position,
      totalActiveRacers: activeCount,
      lap: Math.max(1, Math.min(this.config.laps, this.player.lap)),
      totalLaps: this.config.laps,
      progressPct,
      elapsedMs: this.elapsedMs,
      timeRemainingMs: this.timeRemainingMs,
      nitroPct: Math.round(this.player.nitro),
      nitroActive: this.player.nitroActive,
      overtakes: this.overtakes,
      topSpeedKmh: this.topSpeedKmh,
      bannerMessage: this.bannerMessage,
      minimapRacers: this.racers.map((r) => ({
        x: r.x,
        y: r.y,
        isPlayer: r.isPlayer,
        eliminated: r.eliminated,
      })),
      standingsPreview: sorted.map((r) => ({
        id: r.id,
        name: r.name,
        isPlayer: r.isPlayer,
        eliminated: r.eliminated,
      })),
    };
  }

  public render(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.save();
    ctx.clearRect(0, 0, width, height);

    const shakeX = (Math.random() - 0.5) * this.shakeIntensity;
    const shakeY = (Math.random() - 0.5) * this.shakeIntensity;

    // Camera transform
    ctx.translate(width * 0.5 + shakeX, height * 0.5 + shakeY);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    const viewW = width / this.camZoom;
    const viewH = height / this.camZoom;

    // 1. Track & Layered Environment
    renderEnvironmentAndTrack(ctx, this.track, this.camX, this.camY, viewW, viewH, this.time);

    // 2. Tyre Skid Marks
    ctx.save();
    ctx.lineWidth = 3.2;
    for (let i = 0; i < this.skidMarks.length; i++) {
      const s = this.skidMarks[i];
      ctx.strokeStyle = `rgba(10, 12, 16, ${s.alpha})`;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Racers
    const isDarkEnv =
      this.track.environmentId === 'neon_city' ||
      this.track.environmentId === 'snow_city' ||
      this.track.environmentId === 'mountain_roads';

    for (const r of this.racers) {
      if (r.eliminated) continue;
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.angle);
      drawCarTopDown(ctx, r.spec, r.custom, {
        steerAngle: r.steerAngle,
        braking: r.braking,
        nitroActive: r.nitroActive,
        headlightsOn: isDarkEnv,
        wheelSpin: r.wheelSpin,
        time: this.time,
      });
      ctx.restore();

      // Subtle floating tag above AI rivals (and player)
      if (!r.isPlayer) {
        ctx.save();
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        const tw = ctx.measureText(r.name).width + 12;
        ctx.beginPath();
        ctx.roundRect(r.x - tw * 0.5, r.y - 44, tw, 18, 4);
        ctx.fill();
        ctx.fillStyle = '#E2E8F0';
        ctx.fillText(r.name, r.x, r.y - 31);
        ctx.restore();
      }
    }

    // 4. Smoke, Dust & Spark Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // 5. Screen-space Atmospheric Overlay & Environmental Particles
    const env = getEnvironmentById(this.track.environmentId);
    ctx.save();
    ctx.translate(width * 0.5, height * 0.5);
    for (const ep of this.envParticles) {
      ctx.globalAlpha = ep.alpha;
      if (env.particleType === 'snow') {
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, ep.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (env.particleType === 'rain_glow') {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.32)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ep.x, ep.y);
        ctx.lineTo(ep.x - 4, ep.y + 16);
        ctx.stroke();
      } else if (env.particleType === 'dust') {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, ep.size * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 6. Nitro Motion Speed Streaks on Screen Edges
    if (this.player.nitroActive) {
      ctx.save();
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.32,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.65
      );
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0.22)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + Math.sin(this.time * 12 + i) * 0.1;
        const r1 = Math.min(width, height) * 0.42;
        const r2 = Math.max(width, height) * 0.72;
        ctx.beginPath();
        ctx.moveTo(width * 0.5 + Math.cos(a) * r1, height * 0.5 + Math.sin(a) * r1);
        ctx.lineTo(width * 0.5 + Math.cos(a) * r2, height * 0.5 + Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
