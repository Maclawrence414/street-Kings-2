import React, { useState } from 'react';
import { ArrowLeft, Check, Lock, ShieldCheck, Wrench } from 'lucide-react';
import {
  CARS,
  computeEffectiveStats,
  createEmptyUpgrades,
  RACERS,
  UPGRADE_CATALOG,
} from '../game/data';
import { soundEngine } from '../game/soundEngine';
import { PlayerSave, UpgradeType } from '../game/types';
import { RacerPortrait } from './RacerPortrait';
import { StatBars } from './StatBars';

interface ShopScreenProps {
  save: PlayerSave;
  onBack: () => void;
  onBuyUpgrade: (carId: string, upgradeType: UpgradeType, cost: number) => void;
  onBuyCar: (carId: string) => void;
  onUnlockRacer: (racerId: string, cost: number) => void;
  onSelectRacer: (racerId: string) => void;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({
  save,
  onBack,
  onBuyUpgrade,
  onBuyCar,
  onUnlockRacer,
  onSelectRacer,
}) => {
  const [tab, setTab] = useState<'upgrades' | 'dealership' | 'racers'>('upgrades');

  const activeCar = CARS.find((c) => c.id === save.selectedCarId) || CARS[0];
  const owned = save.ownedCars[activeCar.id];
  const upgrades = owned ? owned.upgrades : createEmptyUpgrades();
  const effectiveStats = computeEffectiveStats(activeCar, upgrades);

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      {/* Header */}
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
              TUNING & STREET SHOP
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#0B0E14] rounded-lg border border-white/10">
              {(
                [
                  { id: 'upgrades', label: 'Performance Parts' },
                  { id: 'dealership', label: 'Car Dealership' },
                  { id: 'racers', label: 'Racers' },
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
            <span className="text-emerald-400 font-mono-num text-sm font-semibold whitespace-nowrap">
              ${save.cash.toLocaleString()}
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6">
        {tab === 'upgrades' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {UPGRADE_CATALOG.map((u) => {
                const level = upgrades[u.type];
                const isMax = level >= 5;
                const cost = Math.round(u.baseCost * (1 + level * 0.65));
                const canAfford = save.cash >= cost;

                return (
                  <div
                    key={u.type}
                    className="bg-[#121723] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-xl font-bold text-white flex items-center gap-2">
                          <Wrench className="w-4 h-4 text-amber-400" />
                          {u.name}
                        </h3>
                        <span className="font-mono-num text-xs text-amber-400 font-semibold">
                          Stage {level}/5
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                        {u.description}
                      </p>
                      <div className="text-xs text-emerald-400 mt-2 font-medium">
                        {u.effectText}
                      </div>

                      {/* 5-step stage bar */}
                      <div className="grid grid-cols-5 gap-1.5 mt-3">
                        {[1, 2, 3, 4, 5].map((step) => (
                          <div
                            key={step}
                            className={`h-2 rounded-sm ${
                              level >= step ? 'bg-amber-400' : 'bg-slate-800'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        if (!isMax && canAfford) {
                          soundEngine.playPurchase();
                          onBuyUpgrade(activeCar.id, u.type, cost);
                        }
                      }}
                      disabled={isMax || !canAfford}
                      className={`w-full py-2.5 px-4 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        isMax
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 cursor-default'
                          : canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isMax
                        ? 'MAXED OUT (STAGE 5)'
                        : `INSTALL STAGE ${level + 1} · $${cost.toLocaleString()}`}
                    </button>
                  </div>
                );
              })}
            </div>

            <aside className="lg:col-span-4 bg-[#121723] border border-white/10 rounded-xl p-5 h-fit space-y-4">
              <div>
                <div className="text-xs text-amber-400 font-medium">
                  Active Vehicle Being Tuned
                </div>
                <h3 className="font-display text-2xl font-bold text-white mt-0.5">
                  {activeCar.name}
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  {activeCar.category} · Upgrades apply immediately to race physics and top speed.
                </p>
              </div>
              <StatBars stats={effectiveStats} />
            </aside>
          </div>
        )}

        {tab === 'dealership' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CARS.map((c) => {
              const isOwned = Boolean(save.ownedCars[c.id]);
              const levelMet = save.level >= c.unlockLevel;
              const canAfford = save.cash >= c.price;

              return (
                <div
                  key={c.id}
                  className="bg-[#121723] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-amber-400 font-medium">
                        {c.manufacturer} · {c.category}
                      </span>
                      <span className="text-xs text-slate-400 font-mono-num">
                        Req Lv.{c.unlockLevel}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-bold text-white mt-1">{c.name}</h3>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                      {c.description}
                    </p>
                    <div className="grid grid-cols-3 gap-2 mt-3 text-xs font-mono-num text-slate-300 border-t border-white/10 pt-3">
                      <div>SPD {c.stats.speed}</div>
                      <div>ACC {c.stats.acceleration}</div>
                      <div>HND {c.stats.handling}</div>
                    </div>
                  </div>

                  {isOwned ? (
                    <div className="w-full py-2.5 px-4 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold text-center">
                      Owned in Garage
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        if (levelMet && canAfford) {
                          soundEngine.playPurchase();
                          onBuyCar(c.id);
                        }
                      }}
                      disabled={!levelMet || !canAfford}
                      className={`w-full py-2.5 px-4 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        levelMet && canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {!levelMet
                        ? `Unlocks at Level ${c.unlockLevel}`
                        : `Purchase · $${c.price.toLocaleString()}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === 'racers' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                  className={`bg-[#121723] border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                    selected ? 'border-amber-400' : 'border-white/10'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <RacerPortrait racer={r} size="lg" />
                    <div className="min-w-0">
                      <div className="text-xs text-amber-400 font-medium">
                        {r.alias} · {r.gender}
                      </div>
                      <h3 className="font-display text-2xl font-bold text-white truncate">
                        {r.name}
                      </h3>
                      <div className="text-xs text-slate-400 mt-0.5">{r.style}</div>
                      <p className="text-xs text-slate-300 mt-2 leading-relaxed">{r.bio}</p>
                    </div>
                  </div>

                  {unlocked ? (
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        onSelectRacer(r.id);
                      }}
                      disabled={selected}
                      className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-bold whitespace-nowrap ${
                        selected
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      {selected ? 'Active Driver' : 'Select Driver'}
                    </button>
                  ) : meetsAuto ? (
                    <button
                      onClick={() => {
                        soundEngine.playPurchase();
                        onUnlockRacer(r.id, 0);
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Claim Unlocked Racer (Free)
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
                      className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-bold whitespace-nowrap ${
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
        )}
      </main>
    </div>
  );
};
