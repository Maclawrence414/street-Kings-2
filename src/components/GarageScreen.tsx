import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  GitCompare,
  Lock,
  Paintbrush,
  RotateCcw,
  RotateCw,
  Wrench,
} from 'lucide-react';
import { ShowroomViewAngle } from '../game/carRenderer';
import {
  CARS,
  computeEffectiveStats,
  createDefaultCustomisation,
  createEmptyUpgrades,
} from '../game/data';
import { soundEngine } from '../game/soundEngine';
import { CarCategory, PlayerSave, ScreenId } from '../game/types';
import { CarShowcaseCanvas } from './CarShowcaseCanvas';
import { StatBars } from './StatBars';

interface GarageScreenProps {
  save: PlayerSave;
  onBack: () => void;
  onSelectCar: (carId: string) => void;
  onBuyCar: (carId: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

const CATEGORIES: Array<'All' | CarCategory> = [
  'All',
  'Street',
  'Sports',
  'Muscle',
  'Supercar',
  'Hypercar',
  'Racing',
];

const VIEW_ANGLES: ShowroomViewAngle[] = ['side', 'quarter', 'top'];

export const GarageScreen: React.FC<GarageScreenProps> = ({
  save,
  onBack,
  onSelectCar,
  onBuyCar,
  onNavigate,
}) => {
  const [category, setCategory] = useState<'All' | CarCategory>('All');
  const [inspectedCarId, setInspectedCarId] = useState<string>(save.selectedCarId);
  const [compareCarId, setCompareCarId] = useState<string | null>(null);
  const [angleIdx, setAngleIdx] = useState(0);

  const filteredCars =
    category === 'All' ? CARS : CARS.filter((c) => c.category === category);

  const car = CARS.find((c) => c.id === inspectedCarId) || CARS[0];
  const owned = save.ownedCars[car.id];
  const isOwned = Boolean(owned);
  const isSelected = save.selectedCarId === car.id;
  const custom = owned ? owned.custom : createDefaultCustomisation(car);
  const upgrades = owned ? owned.upgrades : createEmptyUpgrades();
  const effectiveStats = computeEffectiveStats(car, upgrades);

  const compareCar = compareCarId ? CARS.find((c) => c.id === compareCarId) : null;
  const compareOwned = compareCar ? save.ownedCars[compareCar.id] : null;
  const compareStats = compareCar
    ? computeEffectiveStats(compareCar, compareOwned ? compareOwned.upgrades : createEmptyUpgrades())
    : null;

  const canAfford = save.cash >= car.price;
  const levelMet = save.level >= car.unlockLevel;

  const rotateView = (delta: number) => {
    soundEngine.playClick();
    setAngleIdx((prev) => (prev + delta + VIEW_ANGLES.length) % VIEW_ANGLES.length);
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#101521]/95 px-4 sm:px-8 py-4">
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
              SHOWROOM GARAGE
            </h2>
          </div>

          <div className="flex items-center gap-4 text-xs sm:text-sm font-mono-num">
            <span className="text-slate-300 hidden sm:inline">
              Collection: {Object.keys(save.ownedCars).length}/{CARS.length}
            </span>
            <span className="text-emerald-400 font-semibold whitespace-nowrap">
              ${save.cash.toLocaleString()} Street Cash
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left/Center: Showroom Viewport + Car List */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          {/* Showroom Display */}
          <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#0D111A] h-[270px] sm:h-[340px]">
            <img
              src="/src/assets/images/garage_showroom_bg_1797681941178.jpg"
              alt="Luxury automotive showroom"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-70"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-transparent to-[#0B0E14]/55 pointer-events-none" />

            <div className="relative z-10 w-full h-full">
              <CarShowcaseCanvas
                car={car}
                custom={custom}
                angle={VIEW_ANGLES[angleIdx]}
              />
            </div>

            {/* Rotate View Controls */}
            <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5 bg-[#0B0E14]/85 border border-white/10 rounded-lg p-1">
              <button
                onClick={() => rotateView(-1)}
                aria-label="Rotate car view left"
                className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <span className="text-xs font-medium text-slate-200 px-2 capitalize whitespace-nowrap">
                {VIEW_ANGLES[angleIdx] === 'quarter'
                  ? '3/4 View'
                  : `${VIEW_ANGLES[angleIdx]} View`}
              </span>
              <button
                onClick={() => rotateView(1)}
                aria-label="Rotate car view right"
                className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded transition-colors cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>

            {/* Car Title Overlay */}
            <div className="absolute top-4 left-5 z-20">
              <div className="text-xs text-amber-400 font-medium">
                {car.manufacturer} · {car.category}
              </div>
              <h3 className="font-display text-3xl font-extrabold text-white tracking-wide">
                {car.name}
              </h3>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  soundEngine.playClick();
                  setCategory(cat);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-[#131926] text-slate-300 hover:text-white border border-white/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Vehicle Collection Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[340px] overflow-y-auto pr-1">
            {filteredCars.map((item) => {
              const itemOwned = Boolean(save.ownedCars[item.id]);
              const active = inspectedCarId === item.id;
              const equipped = save.selectedCarId === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    soundEngine.playClick();
                    setInspectedCarId(item.id);
                  }}
                  className={`text-left p-3.5 rounded-xl border transition-all duration-150 cursor-pointer ${
                    active
                      ? 'bg-amber-500/12 border-amber-400'
                      : 'bg-[#131926] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-lg font-bold text-white truncate">
                      {item.name}
                    </span>
                    {equipped ? (
                      <span className="text-[11px] font-semibold text-amber-400 whitespace-nowrap">
                        Active
                      </span>
                    ) : itemOwned ? (
                      <span className="text-[11px] text-emerald-400 whitespace-nowrap">Owned</span>
                    ) : (
                      <span className="text-[11px] font-mono-num text-slate-300 whitespace-nowrap">
                        ${item.price.toLocaleString()}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {item.category} · Top Speed {item.stats.speed}
                    {!itemOwned && save.level < item.unlockLevel && (
                      <span className="text-rose-400"> · Req Lv.{item.unlockLevel}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Vehicle Specifications, Compare & Actions */}
        <aside className="lg:col-span-4 bg-[#121723] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-5 h-fit">
          <div className="space-y-4">
            <div>
              <p className="text-xs text-slate-300 leading-relaxed">{car.description}</p>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-xs font-semibold text-slate-200">
                {compareCar ? `Comparing vs ${compareCar.name}` : 'Performance Telemetry'}
              </span>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setCompareCarId(compareCarId ? null : save.selectedCarId === car.id ? CARS[0].id : save.selectedCarId);
                }}
                className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  compareCar
                    ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                <GitCompare className="w-3.5 h-3.5" />
                {compareCar ? 'Clear Compare' : 'Compare'}
              </button>
            </div>

            {compareCar && (
              <select
                value={compareCar.id}
                onChange={(e) => setCompareCarId(e.target.value)}
                className="w-full bg-[#0B0E14] border border-white/15 rounded-lg px-3 py-2 text-xs text-slate-200"
              >
                {CARS.map((c) => (
                  <option key={c.id} value={c.id}>
                    Compare against: {c.name} ({c.category})
                  </option>
                ))}
              </select>
            )}

            <StatBars stats={effectiveStats} compareStats={compareStats} />
          </div>

          {/* Action Buttons */}
          <div className="space-y-2.5 border-t border-white/10 pt-4">
            {isOwned ? (
              <>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    onSelectCar(car.id);
                  }}
                  disabled={isSelected}
                  className={`w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl font-display text-xl font-bold tracking-wide transition-all whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  <Check className="w-5 h-5" />
                  {isSelected ? 'EQUIPPED IN GARAGE' : 'SELECT VEHICLE'}
                </button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectCar(car.id);
                      onNavigate('customise');
                    }}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                  >
                    <Paintbrush className="w-4 h-4 text-amber-400" />
                    Customise
                  </button>
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectCar(car.id);
                      onNavigate('shop');
                    }}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                  >
                    <Wrench className="w-4 h-4 text-amber-400" />
                    Upgrade
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                {!levelMet && (
                  <div className="flex items-center gap-2 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>Requires Driver Level {car.unlockLevel} to unlock.</span>
                  </div>
                )}
                <button
                  onClick={() => {
                    if (canAfford && levelMet) {
                      soundEngine.playPurchase();
                      onBuyCar(car.id);
                    }
                  }}
                  disabled={!canAfford || !levelMet}
                  className={`w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl font-display text-xl font-bold tracking-wide transition-all whitespace-nowrap ${
                    canAfford && levelMet
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {canAfford && levelMet
                    ? `BUY FOR $${car.price.toLocaleString()}`
                    : !levelMet
                    ? `LOCKED · LEVEL ${car.unlockLevel}`
                    : `NEED $${car.price.toLocaleString()} CASH`}
                </button>
              </div>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
};
