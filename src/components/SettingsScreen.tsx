import React, { useState } from 'react';
import { ArrowLeft, Music, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../game/soundEngine';
import { AIDifficulty, PlayerSave, PlayerSettings } from '../game/types';

interface SettingsScreenProps {
  save: PlayerSave;
  onBack: () => void;
  onUpdateSettings: (patch: Partial<PlayerSettings>) => void;
  onUpdateUsername: (name: string) => void;
  onResetSave: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  save,
  onBack,
  onUpdateSettings,
  onUpdateUsername,
  onResetSave,
}) => {
  const [nameInput, setNameInput] = useState(save.username);
  const [confirmReset, setConfirmReset] = useState(false);

  const s = save.settings;

  const commitName = () => {
    const clean = nameInput.trim().slice(0, 18);
    if (clean) {
      soundEngine.playClick();
      onUpdateUsername(clean);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      <header className="border-b border-white/10 bg-[#101521]/95 px-4 sm:px-8 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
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
              GAME SETTINGS
            </h2>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-8 py-6 space-y-6">
        {/* Audio Controls */}
        <section className="bg-[#121723] border border-white/10 rounded-xl p-6 space-y-5">
          <h3 className="font-display text-2xl font-bold text-white">Audio & Sound</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-200 flex items-center gap-2">
                  <Music className="w-4 h-4 text-amber-400" />
                  Background Music
                </span>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    const next = !s.musicEnabled;
                    onUpdateSettings({ musicEnabled: next });
                    if (next) soundEngine.startMusic();
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                    s.musicEnabled
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400 border border-white/10'
                  }`}
                >
                  {s.musicEnabled ? 'Enabled' : 'Muted'}
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={s.musicVolume}
                onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-200 flex items-center gap-2">
                  {s.sfxEnabled ? (
                    <Volume2 className="w-4 h-4 text-amber-400" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-slate-500" />
                  )}
                  Sound Effects
                </span>
                <button
                  onClick={() => {
                    onUpdateSettings({ sfxEnabled: !s.sfxEnabled });
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                    s.sfxEnabled
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400 border border-white/10'
                  }`}
                >
                  {s.sfxEnabled ? 'Enabled' : 'Muted'}
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={s.sfxVolume}
                onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </div>
          </div>
        </section>

        {/* Controls & Gameplay */}
        <section className="bg-[#121723] border border-white/10 rounded-xl p-6 space-y-5">
          <h3 className="font-display text-2xl font-bold text-white">Gameplay & Controls</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Default AI Difficulty
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B0E14] rounded-lg border border-white/10">
                {(['easy', 'normal', 'difficult'] as AIDifficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => {
                      soundEngine.playClick();
                      onUpdateSettings({ defaultDifficulty: d });
                    }}
                    className={`py-2 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                      s.defaultDifficulty === d
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                On-Screen Touch Controls
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B0E14] rounded-lg border border-white/10">
                {(['auto', 'always', 'off'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => {
                      soundEngine.playClick();
                      onUpdateSettings({ showTouchControls: mode });
                    }}
                    className={`py-2 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                      s.showTouchControls === mode
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-white">Keyboard Controls Reference</div>
              <div className="text-xs text-slate-400 mt-0.5">
                Accelerate: W / Up · Brake/Reverse: S / Down · Steer: A/D or Left/Right · Nitro: Space / Shift · Pause: Esc / P
              </div>
            </div>
          </div>
        </section>

        {/* Driver Profile & Save Management */}
        <section className="bg-[#121723] border border-white/10 rounded-xl p-6 space-y-5">
          <h3 className="font-display text-2xl font-bold text-white">Driver Profile & Save Data</h3>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={18}
              placeholder="Driver Username"
              className="flex-1 bg-[#0B0E14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
            />
            <button
              onClick={commitName}
              className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              Save Username
            </button>
          </div>

          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-400">
              All vehicles, cash, upgrades, and career records are saved locally in your browser.
            </div>
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Progress
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-2 rounded-lg bg-white/10 text-slate-200 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};
