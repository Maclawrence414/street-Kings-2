import React, { useEffect, useRef } from 'react';
import {
  Award,
  CarFront,
  Flag,
  Paintbrush,
  Settings,
  ShoppingBag,
  Trophy,
  UserCheck,
} from 'lucide-react';
import {
  createDefaultCustomisation,
  getCarById,
  getRacerById,
  INITIAL_ACHIEVEMENTS,
} from '../game/data';
import { soundEngine } from '../game/soundEngine';
import { PlayerSave, ScreenId } from '../game/types';
import { CarShowcaseCanvas } from './CarShowcaseCanvas';
import { RacerPortrait } from './RacerPortrait';

interface MainMenuProps {
  save: PlayerSave;
  onNavigate: (screen: ScreenId) => void;
  onOpenProfile: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  save,
  onNavigate,
  onOpenProfile,
}) => {
  const trafficCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const car = getCarById(save.selectedCarId);
  const owned = save.ownedCars[save.selectedCarId];
  const custom = owned ? owned.custom : createDefaultCustomisation(car);
  const racer = getRacerById(save.selectedRacerId);

  const unlockedAchievements = Object.values(save.achievements).filter(Boolean).length;

  // Subtle distant city traffic light streaks & atmospheric particles on main menu
  useEffect(() => {
    const canvas = trafficCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const streaks = Array.from({ length: 14 }, (_, i) => ({
      x: Math.random() * 1400,
      y: 0.42 + (i % 5) * 0.035,
      speed: 80 + Math.random() * 160,
      dir: i % 2 === 0 ? 1 : -1,
      color: i % 2 === 0 ? '#FEF08A' : '#EF4444',
      len: 28 + Math.random() * 44,
    }));

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.round(rect.width) || canvas.height !== Math.round(rect.height)) {
        canvas.width = Math.max(300, Math.round(rect.width));
        canvas.height = Math.max(200, Math.round(rect.height));
      }
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      for (const s of streaks) {
        s.x += s.speed * s.dir * dt;
        if (s.x > w + 100) s.x = -100;
        if (s.x < -100) s.x = w + 100;
        const py = h * s.y;
        const grad = ctx.createLinearGradient(s.x, py, s.x - s.len * s.dir, py);
        grad.addColorStop(0, s.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(s.x, py);
        ctx.lineTo(s.x - s.len * s.dir, py);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const navClick = (screen: ScreenId) => {
    soundEngine.playClick();
    soundEngine.startMusic();
    onNavigate(screen);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0B0E14] flex flex-col justify-between">
      {/* Nighttime Metropolis Illustrated Backdrop */}
      <img
        src="/src/assets/images/menu_city_backdrop_1797681941269.jpg"
        alt="Neon nighttime city skyline"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-70 scale-[1.02]"
      />
      <canvas
        ref={trafficCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
      {/* Atmospheric readability scrim */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#070A11]/85 via-[#0B0E14]/35 to-[#070A11]/95 pointer-events-none" />

      {/* Top Header: Emblem + Player Profile Bar */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-8 pt-5 pb-3 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold italic tracking-tight text-white drop-shadow-lg whitespace-nowrap">
            STREET KINGS <span className="text-amber-400">2D</span>
          </h1>
        </div>

        {/* Driver Profile Summary */}
        <button
          onClick={() => {
            soundEngine.playClick();
            onOpenProfile();
          }}
          className="group flex items-center gap-3.5 bg-[#111622]/85 hover:bg-[#171E2E]/95 border border-white/10 hover:border-amber-400/50 rounded-xl px-3.5 py-2.5 transition-all duration-150 text-left shrink-0"
        >
          <RacerPortrait racer={racer} size="sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <span className="truncate max-w-[140px]">{save.username}</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-amber-400 font-mono-num">Lv.{save.level}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-mono-num mt-0.5">
              <span className="text-emerald-400 font-semibold">
                ${save.cash.toLocaleString()} Street Cash
              </span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span>{save.totalRaces} Races</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                {unlockedAchievements}/{INITIAL_ACHIEVEMENTS.length}
              </span>
            </div>
          </div>
          <UserCheck className="w-4 h-4 text-slate-400 group-hover:text-amber-400 transition-colors ml-1 shrink-0" />
        </button>
      </header>

      {/* Center Stage: Live Customized Luxury Sports Car */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 flex flex-col justify-center items-center py-2">
        <div className="w-full max-w-4xl h-[240px] sm:h-[320px] md:h-[360px] relative flex items-center justify-center">
          <CarShowcaseCanvas car={car} custom={custom} angle="side" />
        </div>
        <div className="mt-1 text-center">
          <p className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white">
            {car.name}
          </p>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            {car.manufacturer} <span aria-hidden="true">·</span> {car.category}{' '}
            <span aria-hidden="true">·</span> Driver: {racer.name}
          </p>
        </div>
      </main>

      {/* Bottom Primary Menu Navigation Grid (6 required buttons) */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-8 pb-7 pt-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <button
            onClick={() => navClick('play')}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-2.5 bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 font-display text-xl font-extrabold tracking-wide py-4 px-5 rounded-xl shadow-lg shadow-amber-500/20 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Flag className="w-5 h-5" />
            PLAY
          </button>

          <button
            onClick={() => navClick('garage')}
            className="flex items-center justify-center gap-2 bg-[#141A26]/90 hover:bg-[#1C2436] active:scale-[0.98] border border-white/10 hover:border-white/25 text-white font-display text-lg font-bold tracking-wide py-4 px-4 rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CarFront className="w-5 h-5 text-amber-400" />
            GARAGE
          </button>

          <button
            onClick={() => navClick('career')}
            className="flex items-center justify-center gap-2 bg-[#141A26]/90 hover:bg-[#1C2436] active:scale-[0.98] border border-white/10 hover:border-white/25 text-white font-display text-lg font-bold tracking-wide py-4 px-4 rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trophy className="w-5 h-5 text-amber-400" />
            CAREER
          </button>

          <button
            onClick={() => navClick('shop')}
            className="flex items-center justify-center gap-2 bg-[#141A26]/90 hover:bg-[#1C2436] active:scale-[0.98] border border-white/10 hover:border-white/25 text-white font-display text-lg font-bold tracking-wide py-4 px-4 rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            SHOP
          </button>

          <button
            onClick={() => navClick('customise')}
            className="flex items-center justify-center gap-2 bg-[#141A26]/90 hover:bg-[#1C2436] active:scale-[0.98] border border-white/10 hover:border-white/25 text-white font-display text-lg font-bold tracking-wide py-4 px-4 rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Paintbrush className="w-5 h-5 text-amber-400" />
            CUSTOMISE
          </button>

          <button
            onClick={() => navClick('settings')}
            className="flex items-center justify-center gap-2 bg-[#141A26]/90 hover:bg-[#1C2436] active:scale-[0.98] border border-white/10 hover:border-white/25 text-white font-display text-lg font-bold tracking-wide py-4 px-4 rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-5 h-5 text-slate-300" />
            SETTINGS
          </button>
        </div>
      </footer>
    </div>
  );
};
