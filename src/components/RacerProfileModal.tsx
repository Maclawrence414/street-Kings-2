import React from 'react';
import { Check, Lock, X } from 'lucide-react';
import { RACERS } from '../game/data';
import { soundEngine } from '../game/soundEngine';
import { PlayerSave } from '../game/types';
import { RacerPortrait } from './RacerPortrait';

interface RacerProfileModalProps {
  save: PlayerSave;
  onClose: () => void;
  onSelectRacer: (id: string) => void;
  onUnlockRacer: (id: string, cost: number) => void;
}

export const RacerProfileModal: React.FC<RacerProfileModalProps> = ({
  save,
  onClose,
  onSelectRacer,
  onUnlockRacer,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#121723] border border-white/15 rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h3 className="font-display text-2xl font-bold text-white">SELECT DRIVER & PROFILE</h3>
            <p className="text-xs text-slate-400">
              {save.username} · Level {save.level} · ${save.cash.toLocaleString()} Street Cash
            </p>
          </div>
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="Close modal"
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
          {RACERS.map((r) => {
            const unlocked = save.unlockedRacerIds.includes(r.id);
            const selected = save.selectedRacerId === r.id;
            const meetsAuto =
              save.level >= r.unlockLevel ||
              (r.unlockWins !== undefined && save.totalWins >= r.unlockWins);
            const canBuy = save.cash >= r.unlockCash;

            return (
              <div
                key={r.id}
                className={`p-4 rounded-xl border bg-[#0B0E14] flex flex-col justify-between gap-3 ${
                  selected ? 'border-amber-400' : 'border-white/10'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <RacerPortrait racer={r} size="lg" />
                  <div className="min-w-0">
                    <div className="text-xs text-amber-400 font-medium">
                      {r.alias} · {r.gender}
                    </div>
                    <h4 className="font-display text-xl font-bold text-white">{r.name}</h4>
                    <div className="text-xs text-slate-400">{r.style}</div>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{r.bio}</p>
                  </div>
                </div>

                {unlocked ? (
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectRacer(r.id);
                    }}
                    disabled={selected}
                    className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold ${
                      selected
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    {selected ? 'Equipped Racer' : 'Select Racer'}
                  </button>
                ) : meetsAuto ? (
                  <button
                    onClick={() => {
                      soundEngine.playPurchase();
                      onUnlockRacer(r.id, 0);
                    }}
                    className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Unlock Earned Racer (Free)
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      if (canBuy) {
                        soundEngine.playPurchase();
                        onUnlockRacer(r.id, r.unlockCash);
                      }
                    }}
                    disabled={!canBuy}
                    className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold ${
                      canBuy
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    {r.unlockRequirementText} · Hire ${r.unlockCash.toLocaleString()}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
