import React, { useMemo, useState } from 'react';
import { ArrowLeft, Flag, Gauge, Layers } from 'lucide-react';
import { ENVIRONMENTS, getCarById, RACE_MODES } from '../game/data';
import { soundEngine } from '../game/soundEngine';
import { generateTrack } from '../game/trackGenerator';
import {
  AIDifficulty,
  EnvironmentId,
  PlayerSave,
  RaceLaunchConfig,
  RaceModeId,
} from '../game/types';

interface PlayMenuProps {
  save: PlayerSave;
  onBack: () => void;
  onStartRace: (config: RaceLaunchConfig) => void;
}

export const PlayMenu: React.FC<PlayMenuProps> = ({ save, onBack, onStartRace }) => {
  const [selectedMode, setSelectedMode] = useState<RaceModeId>('circuit');
  const [selectedEnv, setSelectedEnv] = useState<EnvironmentId>('neon_city');
  const [difficulty, setDifficulty] = useState<AIDifficulty>(save.settings.defaultDifficulty);

  const modeInfo = RACE_MODES.find((m) => m.id === selectedMode) || RACE_MODES[0];
  const envInfo = ENVIRONMENTS.find((e) => e.id === selectedEnv) || ENVIRONMENTS[0];
  const activeCar = getCarById(save.selectedCarId);

  const trackPreviewPath = useMemo(() => {
    const t = generateTrack(selectedEnv, selectedMode === 'sprint');
    const { minX, maxX, minY, maxY } = t.bounds;
    const w = maxX - minX || 1;
    const h = maxY - minY || 1;
    const pts = t.samples
      .filter((_, idx) => idx % 3 === 0)
      .map((sp) => {
        const nx = ((sp.x - minX) / w) * 200 + 20;
        const ny = ((sp.y - minY) / h) * 120 + 15;
        return `${nx.toFixed(1)},${ny.toFixed(1)}`;
      });
    return {
      points: pts.join(' '),
      closed: !t.isSprint,
      start: pts[0]?.split(',').map(Number) || [20, 20],
    };
  }, [selectedEnv, selectedMode]);

  const handleLaunch = () => {
    soundEngine.playClick();
    if (selectedMode === 'championship') {
      const baseSeries: EnvironmentId[] = [selectedEnv, 'mountain_roads', 'snow_city'];
      const series: EnvironmentId[] = baseSeries.filter(
        (v, idx, arr) => arr.indexOf(v) === idx
      );
      while (series.length < 3) {
        const next = ENVIRONMENTS.find((e) => !series.includes(e.id));
        if (next) series.push(next.id);
        else break;
      }
      onStartRace({
        mode: 'championship',
        environment: series[0],
        difficulty,
        laps: 2,
        championshipSeries: series,
        championshipRound: 0,
        championshipStandings: {},
      });
      return;
    }

    onStartRace({
      mode: selectedMode,
      environment: selectedEnv,
      difficulty,
      laps: modeInfo.defaultLaps,
      rivalName: selectedMode === 'street_challenge' ? 'Elena "Redline" Navarro' : undefined,
    });
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-white/10 bg-[#101521]/90 px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                soundEngine.playClick();
                onBack();
              }}
              className="flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 px-3.5 py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Menu
            </button>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white whitespace-nowrap">
              RACE SETUP
            </h2>
          </div>

          <div className="hidden sm:flex items-center gap-3 text-xs text-slate-300 font-mono-num">
            <span>Active Car: {activeCar.name}</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-emerald-400 font-semibold">
              ${save.cash.toLocaleString()} Street Cash
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left & Middle: Mode + Environment Selectors */}
        <div className="lg:col-span-8 space-y-6">
          {/* Race Mode Selection */}
          <section>
            <h3 className="text-sm font-semibold text-slate-300 mb-3">01. Select Race Mode</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {RACE_MODES.map((m) => {
                const active = selectedMode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedMode(m.id);
                    }}
                    className={`text-left p-4 rounded-xl border transition-all duration-150 cursor-pointer ${
                      active
                        ? 'bg-amber-500/12 border-amber-400 text-white'
                        : 'bg-[#131926] border-white/10 hover:border-white/25 text-slate-200'
                    }`}
                  >
                    <div className="font-display text-xl font-bold tracking-wide">{m.name}</div>
                    <div className="text-xs text-amber-400 mt-0.5">{m.tagline}</div>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">{m.description}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Environment Selection */}
          <section>
            <h3 className="text-sm font-semibold text-slate-300 mb-3">02. Select Environment</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {ENVIRONMENTS.map((env) => {
                const active = selectedEnv === env.id;
                return (
                  <button
                    key={env.id}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedEnv(env.id);
                    }}
                    className={`text-left p-4 rounded-xl border transition-all duration-150 cursor-pointer ${
                      active
                        ? 'bg-slate-800/90 border-amber-400 text-white'
                        : 'bg-[#131926] border-white/10 hover:border-white/25 text-slate-200'
                    }`}
                  >
                    <div
                      className="h-2 w-full rounded-sm mb-3"
                      style={{
                        background: `linear-gradient(90deg, ${env.skyTop}, ${env.accentHex})`,
                      }}
                    />
                    <div className="font-display text-xl font-bold tracking-wide">{env.name}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{env.subtitle}</div>
                    <div className="text-[11px] text-slate-400 mt-2">{env.roadSurface}</div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Track Preview, AI Difficulty & Launch CTA */}
        <aside className="lg:col-span-4 bg-[#121723] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-5 h-fit">
          <div className="space-y-4">
            <div>
              <div className="text-xs text-amber-400 font-medium">
                {modeInfo.name} · {envInfo.name}
              </div>
              <h3 className="font-display text-2xl font-bold text-white mt-0.5">
                Track & Race Brief
              </h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">{envInfo.description}</p>
            </div>

            {/* Live Track Spline Mini-Map */}
            <div className="bg-[#0B0E14] border border-white/10 rounded-lg p-3">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-amber-400" />
                  Track Layout
                </span>
                <span className="font-mono-num">
                  {selectedMode === 'sprint'
                    ? 'Point-to-Point'
                    : `${modeInfo.defaultLaps} Laps`}
                </span>
              </div>
              <svg viewBox="0 0 240 150" className="w-full h-36">
                {trackPreviewPath.closed ? (
                  <polygon
                    points={trackPreviewPath.points}
                    fill="none"
                    stroke={envInfo.accentHex}
                    strokeWidth="5"
                    strokeLinejoin="round"
                  />
                ) : (
                  <polyline
                    points={trackPreviewPath.points}
                    fill="none"
                    stroke={envInfo.accentHex}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                <circle
                  cx={trackPreviewPath.start[0]}
                  cy={trackPreviewPath.start[1]}
                  r="5.5"
                  fill="#F59E0B"
                  stroke="#0B0E14"
                  strokeWidth="2"
                />
              </svg>
            </div>

            {/* AI Difficulty Selector */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Opponent AI Difficulty
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0B0E14] rounded-lg border border-white/10">
                {(['easy', 'normal', 'difficult'] as AIDifficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => {
                      soundEngine.playClick();
                      setDifficulty(d);
                    }}
                    className={`py-2 px-2 rounded-md text-xs font-semibold capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      difficulty === d
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Estimated Rewards */}
            <div className="border-t border-white/10 pt-3 flex items-center justify-between text-xs">
              <span className="text-slate-400">1st Place Payout</span>
              <span className="font-mono-num text-emerald-400 font-semibold">
                +
                {(
                  (selectedMode === 'street_challenge'
                    ? 2400
                    : selectedMode === 'championship'
                    ? 4800
                    : 1600) *
                  (difficulty === 'difficult' ? 1.4 : difficulty === 'normal' ? 1.15 : 1)
                ).toLocaleString()}{' '}
                Cash
              </span>
            </div>
          </div>

          <button
            onClick={handleLaunch}
            className="w-full flex items-center justify-center gap-2.5 bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 font-display text-2xl font-extrabold tracking-wide py-4 px-6 rounded-xl shadow-lg shadow-amber-500/20 transition-all duration-150 whitespace-nowrap cursor-pointer"
          >
            <Flag className="w-5 h-5" />
            START RACE
          </button>
        </aside>
      </main>
    </div>
  );
};
