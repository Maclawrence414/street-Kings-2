import React, { useState } from 'react';
import { ArrowLeft, Award, CheckCircle2, Flag, Lock, Target, Trophy } from 'lucide-react';
import {
  CAREER_EVENTS,
  getEnvironmentById,
  getXpRequiredForLevel,
  INITIAL_ACHIEVEMENTS,
  RACE_MODES,
} from '../game/data';
import { soundEngine } from '../game/soundEngine';
import { CareerEvent, EnvironmentId, PlayerSave, RaceLaunchConfig } from '../game/types';

interface CareerScreenProps {
  save: PlayerSave;
  onBack: () => void;
  onStartCareerEvent: (config: RaceLaunchConfig) => void;
  onClaimMission: (missionId: string) => void;
}

export const CareerScreen: React.FC<CareerScreenProps> = ({
  save,
  onBack,
  onStartCareerEvent,
  onClaimMission,
}) => {
  const [tab, setTab] = useState<'events' | 'missions' | 'achievements'>('events');

  const xpNeeded = getXpRequiredForLevel(save.level);
  const xpPct = Math.min(100, Math.round((save.xp / xpNeeded) * 100));
  const tiers = [1, 2, 3, 4];

  const launchEvent = (ev: CareerEvent) => {
    soundEngine.playClick();
    if (ev.mode === 'championship') {
      const series: EnvironmentId[] = ['neon_city', 'mountain_roads', 'snow_city'];
      onStartCareerEvent({
        mode: 'championship',
        environment: series[0],
        difficulty: ev.difficulty,
        laps: ev.laps,
        careerEventId: ev.id,
        championshipSeries: series,
        championshipRound: 0,
        championshipStandings: {},
      });
      return;
    }

    onStartCareerEvent({
      mode: ev.mode,
      environment: ev.environment,
      difficulty: ev.difficulty,
      laps: ev.laps,
      careerEventId: ev.id,
      rivalName: ev.rivalName,
    });
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      <header className="border-b border-white/10 bg-[#101521]/95 px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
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
              CAREER & PROGRESSION
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#0B0E14] rounded-lg border border-white/10">
              {(
                [
                  { id: 'events', label: 'Career Ladder' },
                  { id: 'missions', label: 'Daily Missions' },
                  { id: 'achievements', label: 'Achievements' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    soundEngine.playClick();
                    setTab(t.id);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tab === t.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 space-y-6">
        {/* Driver Level & Career Overview Strip */}
        <section className="bg-[#121723] border border-white/10 rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div className="md:col-span-2 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">
                Driver Level {save.level}
              </span>
              <span className="font-mono-num text-slate-300">
                {save.xp} / {xpNeeded} XP
              </span>
            </div>
            <div className="h-2.5 bg-slate-800 rounded-sm overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between md:justify-start md:gap-8 text-xs font-mono-num md:col-span-2">
            <div>
              <div className="text-slate-400">Events Cleared</div>
              <div className="text-lg font-bold text-white">
                {save.completedCareerIds.length} / {CAREER_EVENTS.length}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Total Wins</div>
              <div className="text-lg font-bold text-emerald-400">{save.totalWins}</div>
            </div>
            <div>
              <div className="text-slate-400">Street Cash</div>
              <div className="text-lg font-bold text-amber-400">
                ${save.cash.toLocaleString()}
              </div>
            </div>
          </div>
        </section>

        {tab === 'events' && (
          <div className="space-y-7">
            {tiers.map((tierNum) => {
              const events = CAREER_EVENTS.filter((e) => e.tier === tierNum);
              const tierName = events[0]?.tierName || `Tier ${tierNum}`;
              return (
                <section key={tierNum}>
                  <h3 className="font-display text-2xl font-bold text-white mb-3">{tierName}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {events.map((ev) => {
                      const unlocked = save.level >= ev.unlockLevel;
                      const completed = save.completedCareerIds.includes(ev.id);
                      const env = getEnvironmentById(ev.environment);
                      const mode = RACE_MODES.find((m) => m.id === ev.mode);

                      return (
                        <div
                          key={ev.id}
                          className={`bg-[#121723] border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                            completed
                              ? 'border-emerald-500/40'
                              : unlocked
                              ? 'border-white/10'
                              : 'border-white/5 opacity-60'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="text-amber-400 font-medium">
                                {mode?.name} · {env.name}
                              </span>
                              {completed ? (
                                <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Cleared
                                </span>
                              ) : !unlocked ? (
                                <span className="inline-flex items-center gap-1 text-slate-400">
                                  <Lock className="w-3.5 h-3.5" />
                                  Lv.{ev.unlockLevel}
                                </span>
                              ) : null}
                            </div>

                            <h4 className="font-display text-2xl font-bold text-white mt-1">
                              {ev.title}
                            </h4>
                            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                              {ev.description}
                            </p>

                            <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-mono-num">
                              <span className="text-emerald-400 font-semibold">
                                +${ev.rewardCash.toLocaleString()} Cash
                              </span>
                              <span className="text-slate-300">+{ev.rewardXp} XP</span>
                            </div>
                          </div>

                          <button
                            onClick={() => unlocked && launchEvent(ev)}
                            disabled={!unlocked}
                            className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-bold whitespace-nowrap ${
                              unlocked
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <Flag className="w-4 h-4" />
                            {unlocked
                              ? completed
                                ? 'Replay Event'
                                : 'Enter Event'
                              : `Unlocks at Level ${ev.unlockLevel}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {tab === 'missions' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {save.missions.map((m) => {
              const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
              const ready = m.progress >= m.target && !m.claimed;

              return (
                <div
                  key={m.id}
                  className="bg-[#121723] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-amber-400 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5" />
                        Daily Mission
                      </span>
                      <span className="font-mono-num">
                        {Math.min(m.progress, m.target)} / {m.target}
                      </span>
                    </div>
                    <h4 className="font-display text-2xl font-bold text-white mt-1">{m.title}</h4>
                    <p className="text-xs text-slate-300 mt-1">{m.description}</p>
                    <div className="h-2 bg-slate-800 rounded-sm overflow-hidden mt-3">
                      <div
                        className="h-full bg-emerald-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-3 text-xs font-mono-num text-emerald-400 font-semibold">
                      Reward: ${m.rewardCash.toLocaleString()} Cash · +{m.rewardXp} XP
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (ready) {
                        soundEngine.playPurchase();
                        onClaimMission(m.id);
                      }
                    }}
                    disabled={!ready}
                    className={`w-full py-2.5 px-4 rounded-lg text-xs font-bold whitespace-nowrap ${
                      m.claimed
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : ready
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {m.claimed ? 'Claimed' : ready ? 'Claim Reward' : 'In Progress'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'achievements' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {INITIAL_ACHIEVEMENTS.map((a) => {
              const unlocked = Boolean(save.achievements[a.id]);
              return (
                <div
                  key={a.id}
                  className={`bg-[#121723] border rounded-xl p-5 flex items-start gap-3.5 ${
                    unlocked ? 'border-amber-400/60' : 'border-white/10 opacity-70'
                  }`}
                >
                  <div
                    className={`p-2.5 rounded-lg shrink-0 ${
                      unlocked ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {unlocked ? <Trophy className="w-5 h-5" /> : <Award className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-display text-xl font-bold text-white">{a.title}</h4>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">{a.description}</p>
                    <div className="text-xs font-mono-num mt-2 text-emerald-400">
                      {unlocked ? 'Unlocked' : `Bonus: $${a.rewardCash.toLocaleString()}`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
