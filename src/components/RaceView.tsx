import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CarFront,
  Flame,
  Music,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getEnvironmentById, RACE_MODES } from '../game/data';
import { HudSnapshot, InputControls, RaceSimulation } from '../game/raceEngine';
import { soundEngine } from '../game/soundEngine';
import {
  PlayerSave,
  PlayerSettings,
  RaceLaunchConfig,
  RaceResultSummary,
  ScreenId,
} from '../game/types';

interface RaceViewProps {
  config: RaceLaunchConfig;
  save: PlayerSave;
  onCompleteRace: (raw: {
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
  }) => RaceResultSummary;
  onNextChampionshipRound: (nextConfig: RaceLaunchConfig) => void;
  onRestartRace: () => void;
  onExitTo: (screen: ScreenId) => void;
  onUpdateSettings: (patch: Partial<PlayerSettings>) => void;
}

function formatRaceTime(ms: number): string {
  const totalSec = Math.max(0, ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const hundredths = Math.floor((ms % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(
    hundredths
  ).padStart(2, '0')}`;
}

export const RaceView: React.FC<RaceViewProps> = ({
  config,
  save,
  onCompleteRace,
  onNextChampionshipRound,
  onRestartRace,
  onExitTo,
  onUpdateSettings,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<RaceSimulation | null>(null);
  const inputRef = useRef<InputControls>({
    accelerate: false,
    brake: false,
    left: false,
    right: false,
    nitro: false,
  });

  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [result, setResult] = useState<RaceResultSummary | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const envInfo = getEnvironmentById(config.environment);
  const modeInfo = RACE_MODES.find((m) => m.id === config.mode);

  useEffect(() => {
    const hasTouch =
      'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 840;
    setIsTouchDevice(hasTouch);
  }, []);

  const showTouchPad =
    save.settings.showTouchControls === 'always' ||
    (save.settings.showTouchControls === 'auto' && isTouchDevice);

  // Initialize simulation & 60fps loop
  useEffect(() => {
    const sim = new RaceSimulation(config, save, (raw) => {
      const summary = onCompleteRace(raw);
      setResult(summary);
    });
    simRef.current = sim;
    setHud(sim.getHudSnapshot());
    setPaused(false);
    setResult(null);

    soundEngine.startRaceEngineLoop();
    soundEngine.startMusic();

    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const rect = canvas.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const cw = Math.max(320, Math.round(rect.width * dpr));
          const ch = Math.max(240, Math.round(rect.height * dpr));
          if (canvas.width !== cw || canvas.height !== ch) {
            canvas.width = cw;
            canvas.height = ch;
          }

          sim.update(dt, inputRef.current);

          ctx.save();
          ctx.scale(dpr, dpr);
          sim.render(ctx, rect.width, rect.height);
          ctx.restore();
        }
      }

      hudTick++;
      if (hudTick % 3 === 0) {
        setHud(sim.getHudSnapshot());
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      soundEngine.stopRaceEngineLoop();
    };
  }, [config]);

  // Keyboard bindings
  useEffect(() => {
    const setKey = (code: string, down: boolean) => {
      const inp = inputRef.current;
      if (code === 'ArrowUp' || code === 'KeyW') inp.accelerate = down;
      if (code === 'ArrowDown' || code === 'KeyS') inp.brake = down;
      if (code === 'ArrowLeft' || code === 'KeyA') inp.left = down;
      if (code === 'ArrowRight' || code === 'KeyD') inp.right = down;
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') inp.nitro = down;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!simRef.current?.raceEnded) {
          setPaused((prev) => {
            const next = !prev;
            if (simRef.current) simRef.current.paused = next;
            return next;
          });
        }
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      setKey(e.code, true);
    };

    const onKeyUp = (e: KeyboardEvent) => setKey(e.code, false);
    const onBlur = () => {
      inputRef.current = {
        accelerate: false,
        brake: false,
        left: false,
        right: false,
        nitro: false,
      };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Mini-map SVG projection
  const minimapData = useMemo(() => {
    const sim = simRef.current;
    if (!sim) return null;
    const t = sim.track;
    const { minX, maxX, minY, maxY } = t.bounds;
    const w = maxX - minX || 1;
    const h = maxY - minY || 1;
    const pts = t.samples
      .filter((_, idx) => idx % 4 === 0)
      .map((sp) => {
        const nx = ((sp.x - minX) / w) * 100 + 10;
        const ny = ((sp.y - minY) / h) * 76 + 10;
        return `${nx.toFixed(1)},${ny.toFixed(1)}`;
      });
    return {
      points: pts.join(' '),
      closed: !t.isSprint,
      project: (x: number, y: number) => ({
        x: ((x - minX) / w) * 100 + 10,
        y: ((y - minY) / h) * 76 + 10,
      }),
    };
  }, [config, hud?.countdown]);

  const togglePause = () => {
    if (result) return;
    soundEngine.playClick();
    setPaused((prev) => {
      const next = !prev;
      if (simRef.current) simRef.current.paused = next;
      return next;
    });
  };

  const hasNextChampRound =
    result &&
    config.mode === 'championship' &&
    config.championshipSeries &&
    config.championshipRound !== undefined &&
    config.championshipRound + 1 < config.championshipSeries.length;

  const handleNextRound = () => {
    if (!result || !config.championshipSeries || config.championshipRound === undefined) return;
    const nextRound = config.championshipRound + 1;
    const standingsMap: Record<string, number> = {};
    result.championshipStandings?.forEach((s) => {
      standingsMap[s.name] = s.points;
    });
    onNextChampionshipRound({
      ...config,
      environment: config.championshipSeries[nextRound],
      championshipRound: nextRound,
      championshipStandings: standingsMap,
    });
  };

  const setTouchControl = (key: keyof InputControls, val: boolean) => {
    inputRef.current[key] = val;
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#070A11] select-none">
      {/* Main 60fps 2D Racing Canvas */}
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Top HUD Bar */}
      {hud && !result && (
        <div className="absolute top-0 inset-x-0 z-20 p-3 sm:p-5 flex items-start justify-between pointer-events-none">
          {/* Top-Left: Position, Lap/Progress, Timer */}
          <div className="bg-[#0B0E14]/82 backdrop-blur-md border border-white/10 rounded-xl px-4 py-3 flex items-center gap-4 sm:gap-6 pointer-events-auto">
            {config.mode !== 'time_trial' && (
              <div>
                <div className="text-[11px] text-slate-400 font-medium">Position</div>
                <div className="font-display text-3xl font-extrabold text-amber-400 leading-none font-mono-num">
                  {hud.position}
                  <span className="text-base text-slate-400">/{hud.totalActiveRacers}</span>
                </div>
              </div>
            )}

            <div className="border-l border-white/10 pl-4">
              <div className="text-[11px] text-slate-400 font-medium">
                {config.mode === 'sprint' ? 'Route' : 'Lap'}
              </div>
              <div className="font-display text-2xl font-bold text-white leading-none font-mono-num">
                {config.mode === 'sprint'
                  ? `${hud.progressPct}%`
                  : `${hud.lap}/${hud.totalLaps}`}
              </div>
            </div>

            <div className="border-l border-white/10 pl-4">
              <div className="text-[11px] text-slate-400 font-medium">
                {config.mode === 'time_trial' ? 'Time Left' : 'Race Time'}
              </div>
              <div
                className={`font-mono-num text-lg sm:text-xl font-bold leading-none ${
                  config.mode === 'time_trial' && hud.timeRemainingMs < 10000
                    ? 'text-rose-400'
                    : 'text-white'
                }`}
              >
                {formatRaceTime(
                  config.mode === 'time_trial' ? hud.timeRemainingMs : hud.elapsedMs
                )}
              </div>
            </div>
          </div>

          {/* Top-Right: Mini-Map & Controls */}
          <div className="flex items-start gap-2.5 pointer-events-auto">
            {minimapData && (
              <div className="hidden sm:block bg-[#0B0E14]/82 backdrop-blur-md border border-white/10 rounded-xl p-2 w-32 h-24">
                <svg viewBox="0 0 120 96" className="w-full h-full">
                  {minimapData.closed ? (
                    <polygon
                      points={minimapData.points}
                      fill="none"
                      stroke="rgba(148,163,184,0.45)"
                      strokeWidth="4"
                    />
                  ) : (
                    <polyline
                      points={minimapData.points}
                      fill="none"
                      stroke="rgba(148,163,184,0.45)"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  )}
                  {hud.minimapRacers.map((mr, i) => {
                    if (mr.eliminated) return null;
                    const p = minimapData.project(mr.x, mr.y);
                    return (
                      <circle
                        key={i}
                        cx={p.x}
                        cy={p.y}
                        r={mr.isPlayer ? 4.2 : 2.8}
                        fill={mr.isPlayer ? '#F59E0B' : '#38BDF8'}
                        stroke="#0B0E14"
                        strokeWidth="1"
                      />
                    );
                  })}
                </svg>
              </div>
            )}

            <button
              onClick={togglePause}
              aria-label="Pause race"
              className="bg-[#0B0E14]/85 hover:bg-[#171E2E] border border-white/15 text-white p-3 rounded-xl transition-colors cursor-pointer"
            >
              <Pause className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Center Countdown & Event Banners */}
      {hud && !result && (hud.countdown > 0 || hud.bannerMessage) && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none">
          {hud.countdown > 0 ? (
            <div className="text-center">
              <div className="text-xs font-medium text-amber-300 tracking-widest uppercase mb-1">
                {modeInfo?.name} · {envInfo.name}
              </div>
              <div className="font-display text-8xl sm:text-9xl font-extrabold italic text-amber-400 drop-shadow-[0_6px_28px_rgba(245,158,11,0.55)]">
                {hud.countdownLabel}
              </div>
            </div>
          ) : hud.bannerMessage ? (
            <div className="font-display text-5xl sm:text-7xl font-extrabold italic text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]">
              {hud.bannerMessage}
            </div>
          ) : null}
        </div>
      )}

      {/* Bottom Speedometer & Nitro Meter (Desktop + Mobile) */}
      {hud && !result && (
        <div
          className={`absolute ${
            showTouchPad ? 'top-20 right-3 sm:right-5' : 'bottom-5 right-5'
          } z-20 bg-[#0B0E14]/82 backdrop-blur-md border border-white/10 rounded-xl px-4 py-3 w-48 pointer-events-none`}
        >
          <div className="flex items-baseline justify-between">
            <div>
              <span className="font-mono-num text-3xl font-bold text-white">{hud.speedKmh}</span>
              <span className="text-xs text-slate-400 ml-1">KM/H</span>
            </div>
            <span className="font-mono-num text-sm font-bold text-amber-400">G{hud.gear}</span>
          </div>

          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-sky-300 font-semibold flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" />
                Nitro
              </span>
              <span className="font-mono-num text-slate-200">{hud.nitroPct}%</span>
            </div>
            <div className="h-2.5 bg-slate-800 rounded-sm overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${
                  hud.nitroActive
                    ? 'bg-gradient-to-r from-sky-400 to-white'
                    : 'bg-sky-500'
                }`}
                style={{ width: `${hud.nitroPct}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Mobile / Touch Controls */}
      {showTouchPad && !paused && !result && (
        <div className="absolute bottom-4 inset-x-4 z-20 flex items-end justify-between pointer-events-none">
          <div className="flex items-center gap-3 pointer-events-auto">
            <button
              onPointerDown={() => setTouchControl('left', true)}
              onPointerUp={() => setTouchControl('left', false)}
              onPointerLeave={() => setTouchControl('left', false)}
              onPointerCancel={() => setTouchControl('left', false)}
              aria-label="Steer Left"
              className="w-16 h-16 rounded-2xl bg-[#0B0E14]/80 active:bg-amber-500 active:text-slate-950 border border-white/20 text-white flex items-center justify-center touch-none"
            >
              <ArrowLeft className="w-7 h-7" />
            </button>
            <button
              onPointerDown={() => setTouchControl('right', true)}
              onPointerUp={() => setTouchControl('right', false)}
              onPointerLeave={() => setTouchControl('right', false)}
              onPointerCancel={() => setTouchControl('right', false)}
              aria-label="Steer Right"
              className="w-16 h-16 rounded-2xl bg-[#0B0E14]/80 active:bg-amber-500 active:text-slate-950 border border-white/20 text-white flex items-center justify-center touch-none"
            >
              <ArrowRight className="w-7 h-7" />
            </button>
          </div>

          <div className="flex items-center gap-2.5 pointer-events-auto">
            <button
              onPointerDown={() => setTouchControl('nitro', true)}
              onPointerUp={() => setTouchControl('nitro', false)}
              onPointerLeave={() => setTouchControl('nitro', false)}
              onPointerCancel={() => setTouchControl('nitro', false)}
              aria-label="Nitro Boost"
              className="w-16 h-16 rounded-2xl bg-sky-500/85 active:bg-sky-400 border border-sky-300/40 text-slate-950 font-display font-bold text-sm flex flex-col items-center justify-center touch-none"
            >
              <Flame className="w-5 h-5" />
              NOS
            </button>
            <button
              onPointerDown={() => setTouchControl('brake', true)}
              onPointerUp={() => setTouchControl('brake', false)}
              onPointerLeave={() => setTouchControl('brake', false)}
              onPointerCancel={() => setTouchControl('brake', false)}
              aria-label="Brake"
              className="w-16 h-16 rounded-2xl bg-rose-500/80 active:bg-rose-400 border border-rose-300/40 text-white font-display font-bold text-sm flex items-center justify-center touch-none"
            >
              BRAKE
            </button>
            <button
              onPointerDown={() => setTouchControl('accelerate', true)}
              onPointerUp={() => setTouchControl('accelerate', false)}
              onPointerLeave={() => setTouchControl('accelerate', false)}
              onPointerCancel={() => setTouchControl('accelerate', false)}
              aria-label="Accelerate"
              className="w-16 h-20 rounded-2xl bg-amber-500/90 active:bg-amber-400 border border-amber-300/40 text-slate-950 font-display font-extrabold text-base flex items-center justify-center touch-none"
            >
              GAS
            </button>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {paused && !result && (
        <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121723] border border-white/15 rounded-2xl p-6 max-w-sm w-full space-y-4">
            <div className="text-center">
              <h3 className="font-display text-3xl font-extrabold text-white">RACE PAUSED</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {modeInfo?.name} · {envInfo.name}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  const next = !save.settings.musicEnabled;
                  onUpdateSettings({ musicEnabled: next });
                  if (next) soundEngine.startMusic();
                }}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#0B0E14] border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <Music className="w-4 h-4 text-amber-400" />
                Music: {save.settings.musicEnabled ? 'On' : 'Off'}
              </button>
              <button
                onClick={() => onUpdateSettings({ sfxEnabled: !save.settings.sfxEnabled })}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#0B0E14] border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                {save.settings.sfxEnabled ? (
                  <Volume2 className="w-4 h-4 text-amber-400" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-500" />
                )}
                SFX: {save.settings.sfxEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                onClick={togglePause}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-xl font-bold cursor-pointer"
              >
                <Play className="w-5 h-5" />
                RESUME RACE
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  onRestartRace();
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-semibold text-white cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restart Race
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  onExitTo('menu');
                }}
                className="w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-sm font-semibold text-rose-300 cursor-pointer"
              >
                Quit to Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post-Race Results Screen */}
      {result && (
        <div className="absolute inset-0 z-40 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#121723] border border-white/15 rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-5 my-auto">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-medium text-amber-400">
                  {modeInfo?.name} · {envInfo.name}
                </div>
                <h2 className="font-display text-4xl sm:text-5xl font-extrabold italic text-white mt-1">
                  {result.eliminated
                    ? 'ELIMINATED'
                    : result.config.mode === 'time_trial'
                    ? result.timeTrialSuccess
                      ? 'TARGET BEATEN'
                      : 'TIME EXPIRED'
                    : result.position === 1
                    ? '1ST PLACE VICTORY'
                    : `FINISHED P${result.position}`}
                </h2>
              </div>
              <div className="p-3 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-400/30">
                <Trophy className="w-7 h-7" />
              </div>
            </div>

            {/* Performance Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num">
              <div className="bg-[#0B0E14] border border-white/10 rounded-xl p-3">
                <div className="text-[11px] text-slate-400">Race Time</div>
                <div className="text-lg font-bold text-white mt-0.5">
                  {formatRaceTime(result.raceTimeMs)}
                </div>
              </div>
              <div className="bg-[#0B0E14] border border-white/10 rounded-xl p-3">
                <div className="text-[11px] text-slate-400">Top Speed</div>
                <div className="text-lg font-bold text-white mt-0.5">
                  {result.topSpeedKmh} KM/H
                </div>
              </div>
              <div className="bg-[#0B0E14] border border-white/10 rounded-xl p-3">
                <div className="text-[11px] text-slate-400">Overtakes</div>
                <div className="text-lg font-bold text-white mt-0.5">{result.overtakes}</div>
              </div>
              <div className="bg-[#0B0E14] border border-white/10 rounded-xl p-3">
                <div className="text-[11px] text-slate-400">Nitro Used</div>
                <div className="text-lg font-bold text-sky-400 mt-0.5">
                  {result.nitroUsedSeconds}s
                </div>
              </div>
            </div>

            {/* Rewards Earned */}
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-emerald-300 font-medium">Race Payout</div>
                <div className="font-mono-num text-2xl font-extrabold text-emerald-400">
                  +${result.cashEarned.toLocaleString()} Street Cash
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-300">Experience Gained</div>
                <div className="font-mono-num text-xl font-bold text-amber-400">
                  +{result.xpEarned} XP
                  {result.leveledUpTo ? ` · LEVEL ${result.leveledUpTo}!` : ''}
                </div>
              </div>
            </div>

            {/* Newly Unlocked Achievements / Missions */}
            {(result.newlyUnlockedAchievements.length > 0 ||
              result.completedMissions.length > 0) && (
              <div className="bg-[#0B0E14] border border-amber-400/30 rounded-xl p-4 space-y-1.5 text-xs">
                {result.newlyUnlockedAchievements.map((a) => (
                  <div key={a.id} className="text-amber-300 font-semibold">
                    Achievement Unlocked: {a.title} (+${a.rewardCash.toLocaleString()} Cash)
                  </div>
                ))}
                {result.completedMissions.map((m) => (
                  <div key={m.id} className="text-emerald-300 font-semibold">
                    Mission Ready to Claim: {m.title}
                  </div>
                ))}
              </div>
            )}

            {/* Championship Standings */}
            {result.championshipStandings && (
              <div className="bg-[#0B0E14] border border-white/10 rounded-xl p-4">
                <div className="text-xs font-semibold text-slate-300 mb-2">
                  Championship Standings (Round {(config.championshipRound ?? 0) + 1}/
                  {config.championshipSeries?.length ?? 3})
                </div>
                <div className="space-y-1.5 text-xs font-mono-num">
                  {result.championshipStandings.map((row, idx) => (
                    <div
                      key={row.name}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded ${
                        row.isPlayer ? 'bg-amber-500/15 text-amber-300 font-bold' : 'text-slate-300'
                      }`}
                    >
                      <span>
                        {idx + 1}. {row.name}
                      </span>
                      <span>{row.points} PTS</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {hasNextChampRound ? (
                <button
                  onClick={handleNextRound}
                  className="sm:col-span-3 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-xl font-extrabold cursor-pointer"
                >
                  NEXT CHAMPIONSHIP RACE
                </button>
              ) : (
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    onRestartRace();
                  }}
                  className="flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-lg font-extrabold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  RACE AGAIN
                </button>
              )}

              <button
                onClick={() => {
                  soundEngine.playClick();
                  onExitTo('garage');
                }}
                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-semibold text-white cursor-pointer"
              >
                <CarFront className="w-4 h-4 text-amber-400" />
                Garage
              </button>

              <button
                onClick={() => {
                  soundEngine.playClick();
                  onExitTo(config.careerEventId ? 'career' : 'menu');
                }}
                className={`py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-semibold text-white cursor-pointer ${
                  hasNextChampRound ? 'sm:col-span-2' : ''
                }`}
              >
                {config.careerEventId ? 'Back to Career' : 'Main Menu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
