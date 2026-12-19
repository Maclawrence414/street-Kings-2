import React, { useState } from 'react';
import { ArrowLeft, Check, RotateCcw, RotateCw } from 'lucide-react';
import { ShowroomViewAngle } from '../game/carRenderer';
import {
  BODYKIT_STYLES,
  BUMPER_STYLES,
  CARS,
  createDefaultCustomisation,
  DECAL_COLORS,
  DECAL_STYLES,
  PAINT_COLORS,
  PAINT_FINISHES,
  RIM_STYLES,
  SKIRT_STYLES,
  SPOILER_STYLES,
  WHEEL_COLORS,
} from '../game/data';
import { soundEngine } from '../game/soundEngine';
import { CarCustomisation, PlayerSave } from '../game/types';
import { CarShowcaseCanvas } from './CarShowcaseCanvas';

interface CustomiseScreenProps {
  save: PlayerSave;
  onBack: () => void;
  onApplyCustom: (
    carId: string,
    patch: Partial<CarCustomisation>,
    partKey: string | null,
    cost: number
  ) => void;
}

type CustomTab = 'paint' | 'wheels' | 'body' | 'decals';
const VIEW_ANGLES: ShowroomViewAngle[] = ['side', 'quarter', 'top'];

export const CustomiseScreen: React.FC<CustomiseScreenProps> = ({
  save,
  onBack,
  onApplyCustom,
}) => {
  const [tab, setTab] = useState<CustomTab>('paint');
  const [angleIdx, setAngleIdx] = useState(0);

  const car = CARS.find((c) => c.id === save.selectedCarId) || CARS[0];
  const owned = save.ownedCars[car.id];
  const currentCustom = owned ? owned.custom : createDefaultCustomisation(car);
  const unlockedParts = owned?.unlockedParts || [];

  const isUnlocked = (partKey: string, price: number) =>
    price === 0 || unlockedParts.includes(partKey);

  const purchaseOrEquip = (
    patch: Partial<CarCustomisation>,
    partKey: string,
    price: number
  ) => {
    if (isUnlocked(partKey, price)) {
      soundEngine.playClick();
      onApplyCustom(car.id, patch, null, 0);
    } else if (save.cash >= price) {
      soundEngine.playPurchase();
      onApplyCustom(car.id, patch, partKey, price);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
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
              CUSTOMISE STUDIO
            </h2>
          </div>

          <div className="flex items-center gap-4 text-xs sm:text-sm font-mono-num">
            <span className="text-slate-300 hidden sm:inline">{car.name}</span>
            <span className="text-emerald-400 font-semibold whitespace-nowrap">
              ${save.cash.toLocaleString()} Street Cash
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Interactive Car Viewport */}
        <div className="lg:col-span-7 relative rounded-xl overflow-hidden border border-white/10 bg-[#0D111A] h-[300px] sm:h-[440px]">
          <img
            src="/src/assets/images/garage_showroom_bg_1797681941178.jpg"
            alt="Customisation studio bay"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-65"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-transparent to-[#0B0E14]/50 pointer-events-none" />

          <div className="relative z-10 w-full h-full">
            <CarShowcaseCanvas
              car={car}
              custom={currentCustom}
              angle={VIEW_ANGLES[angleIdx]}
            />
          </div>

          <div className="absolute bottom-4 right-4 z-20 flex items-center gap-1.5 bg-[#0B0E14]/85 border border-white/10 rounded-lg p-1">
            <button
              onClick={() => {
                soundEngine.playClick();
                setAngleIdx((p) => (p - 1 + VIEW_ANGLES.length) % VIEW_ANGLES.length);
              }}
              aria-label="Rotate car left"
              className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <span className="text-xs font-medium text-slate-200 px-2 capitalize whitespace-nowrap">
              {VIEW_ANGLES[angleIdx] === 'quarter'
                ? '3/4 View'
                : `${VIEW_ANGLES[angleIdx]} View`}
            </span>
            <button
              onClick={() => {
                soundEngine.playClick();
                setAngleIdx((p) => (p + 1) % VIEW_ANGLES.length);
              }}
              aria-label="Rotate car right"
              className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right: Customisation Controls */}
        <aside className="lg:col-span-5 bg-[#121723] border border-white/10 rounded-xl p-5 flex flex-col gap-4 max-h-[560px] overflow-y-auto">
          <div className="grid grid-cols-4 gap-1 p-1 bg-[#0B0E14] rounded-lg border border-white/10 shrink-0">
            {(
              [
                { id: 'paint', label: 'Paint' },
                { id: 'wheels', label: 'Wheels' },
                { id: 'body', label: 'Body Kits' },
                { id: 'decals', label: 'Decals' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  soundEngine.playClick();
                  setTab(t.id);
                }}
                className={`py-2 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === t.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'paint' && (
            <div className="space-y-5">
              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2.5">Body Paint Color</h4>
                <div className="grid grid-cols-2 gap-2">
                  {PAINT_COLORS.map((p) => {
                    const key = `paint:${p.id}`;
                    const ownedPart = isUnlocked(key, p.price);
                    const equipped = currentCustom.paintColor === p.hex;
                    const canBuy = save.cash >= p.price;

                    return (
                      <button
                        key={p.id}
                        onClick={() => purchaseOrEquip({ paintColor: p.hex }, key, p.price)}
                        disabled={!ownedPart && !canBuy}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                          equipped
                            ? 'bg-amber-500/15 border-amber-400'
                            : 'bg-[#0B0E14] border-white/10 hover:border-white/25'
                        } ${!ownedPart && !canBuy ? 'opacity-45 cursor-not-allowed' : ''}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-5 h-5 rounded-md border border-white/20 shrink-0"
                            style={{ backgroundColor: p.hex }}
                          />
                          <span className="text-xs font-medium text-white truncate">{p.name}</span>
                        </div>
                        <span className="text-[11px] font-mono-num text-slate-300 shrink-0">
                          {equipped ? (
                            <Check className="w-3.5 h-3.5 text-amber-400" />
                          ) : ownedPart ? (
                            'Owned'
                          ) : (
                            `$${p.price}`
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2.5">Paint Finish</h4>
                <div className="grid grid-cols-2 gap-2">
                  {PAINT_FINISHES.map((f) => {
                    const key = `finish:${f.id}`;
                    const ownedPart = isUnlocked(key, f.price);
                    const equipped = currentCustom.paintFinish === f.id;
                    const canBuy = save.cash >= f.price;

                    return (
                      <button
                        key={f.id}
                        onClick={() => purchaseOrEquip({ paintFinish: f.id }, key, f.price)}
                        disabled={!ownedPart && !canBuy}
                        className={`flex items-center justify-between p-2.5 rounded-lg border text-xs transition-all cursor-pointer ${
                          equipped
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#0B0E14] border-white/10 text-slate-200 hover:border-white/25'
                        } ${!ownedPart && !canBuy ? 'opacity-45 cursor-not-allowed' : ''}`}
                      >
                        <span className="font-medium truncate">{f.name}</span>
                        <span className="font-mono-num text-[11px] text-slate-300">
                          {equipped ? 'Active' : ownedPart ? 'Owned' : `$${f.price}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'wheels' && (
            <div className="space-y-5">
              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2.5">Rim Design</h4>
                <div className="space-y-2">
                  {RIM_STYLES.map((r) => {
                    const key = `rim:${r.id}`;
                    const ownedPart = isUnlocked(key, r.price);
                    const equipped = currentCustom.rimStyle === r.id;
                    const canBuy = save.cash >= r.price;

                    return (
                      <button
                        key={r.id}
                        onClick={() => purchaseOrEquip({ rimStyle: r.id }, key, r.price)}
                        disabled={!ownedPart && !canBuy}
                        className={`w-full flex items-center justify-between p-3 rounded-lg border text-xs transition-all cursor-pointer ${
                          equipped
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#0B0E14] border-white/10 text-slate-200 hover:border-white/25'
                        } ${!ownedPart && !canBuy ? 'opacity-45 cursor-not-allowed' : ''}`}
                      >
                        <span className="font-semibold">{r.name}</span>
                        <span className="font-mono-num text-[11px] text-slate-300">
                          {equipped ? 'Equipped' : ownedPart ? 'Owned' : `$${r.price}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2.5">Wheel Color</h4>
                <div className="grid grid-cols-2 gap-2">
                  {WHEEL_COLORS.map((wc) => {
                    const key = `wheelcol:${wc.id}`;
                    const ownedPart = isUnlocked(key, wc.price);
                    const equipped = currentCustom.wheelColor === wc.hex;
                    const canBuy = save.cash >= wc.price;

                    return (
                      <button
                        key={wc.id}
                        onClick={() => purchaseOrEquip({ wheelColor: wc.hex }, key, wc.price)}
                        disabled={!ownedPart && !canBuy}
                        className={`flex items-center justify-between p-2.5 rounded-lg border text-xs transition-all cursor-pointer ${
                          equipped
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#0B0E14] border-white/10 text-slate-200 hover:border-white/25'
                        } ${!ownedPart && !canBuy ? 'opacity-45 cursor-not-allowed' : ''}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-4 h-4 rounded-full border border-white/20 shrink-0"
                            style={{ backgroundColor: wc.hex }}
                          />
                          <span className="truncate">{wc.name}</span>
                        </div>
                        <span className="font-mono-num text-[11px] text-slate-300">
                          {equipped ? 'Active' : ownedPart ? 'Owned' : `$${wc.price}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'body' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2">Rear Spoilers</h4>
                <div className="space-y-1.5">
                  {SPOILER_STYLES.map((s) => {
                    const key = `spoiler:${s.id}`;
                    const ownedPart = isUnlocked(key, s.price);
                    const equipped = currentCustom.spoiler === s.id;
                    const canBuy = save.cash >= s.price;

                    return (
                      <button
                        key={s.id}
                        onClick={() => purchaseOrEquip({ spoiler: s.id }, key, s.price)}
                        disabled={!ownedPart && !canBuy}
                        className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-xs cursor-pointer ${
                          equipped
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#0B0E14] border-white/10 text-slate-200 hover:border-white/25'
                        } ${!ownedPart && !canBuy ? 'opacity-45 cursor-not-allowed' : ''}`}
                      >
                        <span className="font-medium">{s.name}</span>
                        <span className="font-mono-num text-[11px]">
                          {equipped ? 'Equipped' : ownedPart ? 'Owned' : `$${s.price}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2">Front Bumpers</h4>
                <div className="space-y-1.5">
                  {BUMPER_STYLES.map((b) => {
                    const key = `bumper:${b.id}`;
                    const ownedPart = isUnlocked(key, b.price);
                    const equipped = currentCustom.bumper === b.id;
                    const canBuy = save.cash >= b.price;

                    return (
                      <button
                        key={b.id}
                        onClick={() => purchaseOrEquip({ bumper: b.id }, key, b.price)}
                        disabled={!ownedPart && !canBuy}
                        className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-xs cursor-pointer ${
                          equipped
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#0B0E14] border-white/10 text-slate-200 hover:border-white/25'
                        } ${!ownedPart && !canBuy ? 'opacity-45 cursor-not-allowed' : ''}`}
                      >
                        <span className="font-medium">{b.name}</span>
                        <span className="font-mono-num text-[11px]">
                          {equipped ? 'Equipped' : ownedPart ? 'Owned' : `$${b.price}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2">Side Skirts</h4>
                <div className="space-y-1.5">
                  {SKIRT_STYLES.map((sk) => {
                    const key = `skirts:${sk.id}`;
                    const ownedPart = isUnlocked(key, sk.price);
                    const equipped = currentCustom.skirts === sk.id;
                    const canBuy = save.cash >= sk.price;

                    return (
                      <button
                        key={sk.id}
                        onClick={() => purchaseOrEquip({ skirts: sk.id }, key, sk.price)}
                        disabled={!ownedPart && !canBuy}
                        className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-xs cursor-pointer ${
                          equipped
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#0B0E14] border-white/10 text-slate-200 hover:border-white/25'
                        } ${!ownedPart && !canBuy ? 'opacity-45 cursor-not-allowed' : ''}`}
                      >
                        <span className="font-medium">{sk.name}</span>
                        <span className="font-mono-num text-[11px]">
                          {equipped ? 'Equipped' : ownedPart ? 'Owned' : `$${sk.price}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2">Widebody Kits</h4>
                <div className="space-y-1.5">
                  {BODYKIT_STYLES.map((bk) => {
                    const key = `bodykit:${bk.id}`;
                    const ownedPart = isUnlocked(key, bk.price);
                    const equipped = currentCustom.bodyKit === bk.id;
                    const canBuy = save.cash >= bk.price;

                    return (
                      <button
                        key={bk.id}
                        onClick={() => purchaseOrEquip({ bodyKit: bk.id }, key, bk.price)}
                        disabled={!ownedPart && !canBuy}
                        className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-xs cursor-pointer ${
                          equipped
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#0B0E14] border-white/10 text-slate-200 hover:border-white/25'
                        } ${!ownedPart && !canBuy ? 'opacity-45 cursor-not-allowed' : ''}`}
                      >
                        <span className="font-medium">{bk.name}</span>
                        <span className="font-mono-num text-[11px]">
                          {equipped ? 'Equipped' : ownedPart ? 'Owned' : `$${bk.price}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'decals' && (
            <div className="space-y-5">
              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2.5">
                  Racing Stripes & Liveries
                </h4>
                <div className="space-y-2">
                  {DECAL_STYLES.map((d) => {
                    const key = `decal:${d.id}`;
                    const ownedPart = isUnlocked(key, d.price);
                    const equipped = currentCustom.decal === d.id;
                    const canBuy = save.cash >= d.price;

                    return (
                      <button
                        key={d.id}
                        onClick={() => purchaseOrEquip({ decal: d.id }, key, d.price)}
                        disabled={!ownedPart && !canBuy}
                        className={`w-full flex items-center justify-between p-3 rounded-lg border text-xs cursor-pointer ${
                          equipped
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#0B0E14] border-white/10 text-slate-200 hover:border-white/25'
                        } ${!ownedPart && !canBuy ? 'opacity-45 cursor-not-allowed' : ''}`}
                      >
                        <span className="font-semibold">{d.name}</span>
                        <span className="font-mono-num text-[11px]">
                          {equipped ? 'Equipped' : ownedPart ? 'Owned' : `$${d.price}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2.5">Decal Accent Color</h4>
                <div className="flex flex-wrap gap-2">
                  {DECAL_COLORS.map((dc) => {
                    const active = currentCustom.decalColor === dc.hex;
                    return (
                      <button
                        key={dc.id}
                        onClick={() => {
                          soundEngine.playClick();
                          onApplyCustom(car.id, { decalColor: dc.hex }, null, 0);
                        }}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#0B0E14] border-white/10 text-slate-300'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-white/20"
                          style={{ backgroundColor: dc.hex }}
                        />
                        {dc.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
};
