import { useEffect, useState } from 'react';
import { CareerScreen } from './components/CareerScreen';
import { CustomiseScreen } from './components/CustomiseScreen';
import { GarageScreen } from './components/GarageScreen';
import { MainMenu } from './components/MainMenu';
import { PlayMenu } from './components/PlayMenu';
import { RacerProfileModal } from './components/RacerProfileModal';
import { RaceView } from './components/RaceView';
import { SettingsScreen } from './components/SettingsScreen';
import { ShopScreen } from './components/ShopScreen';
import {
  CAREER_EVENTS,
  createDefaultCustomisation,
  createEmptyUpgrades,
  getCarById,
  getXpRequiredForLevel,
  INITIAL_ACHIEVEMENTS,
} from './game/data';
import { soundEngine } from './game/soundEngine';
import { loadPlayerSave, resetPlayerSave, savePlayerSave } from './game/storage';
import {
  Achievement,
  CarCustomisation,
  DailyMission,
  PlayerSave,
  PlayerSettings,
  RaceLaunchConfig,
  RaceResultSummary,
  ScreenId,
  UpgradeType,
} from './game/types';

export default function App() {
  const [save, setSave] = useState<PlayerSave>(() => loadPlayerSave());
  const [screen, setScreen] = useState<ScreenId>('menu');
  const [raceConfig, setRaceConfig] = useState<RaceLaunchConfig | null>(null);
  const [raceNonce, setRaceNonce] = useState(0);
  const [showProfileModal, setShowProfileModal] = useState(false);

  useEffect(() => {
    savePlayerSave(save);
    soundEngine.applySettings(save.settings);
  }, [save]);

  const updateSave = (updater: (prev: PlayerSave) => PlayerSave) => {
    setSave((prev) => updater(prev));
  };

  const applyXpAndLevel = (xp: number, level: number, gain: number) => {
    let curXp = xp + gain;
    let curLv = level;
    let leveledUpTo: number | undefined;
    while (curXp >= getXpRequiredForLevel(curLv)) {
      curXp -= getXpRequiredForLevel(curLv);
      curLv++;
      leveledUpTo = curLv;
    }
    return { xp: curXp, level: curLv, leveledUpTo };
  };

  const handleBuyCar = (carId: string) => {
    const car = getCarById(carId);
    updateSave((prev) => {
      if (prev.ownedCars[carId] || prev.cash < car.price || prev.level < car.unlockLevel) {
        return prev;
      }
      const nextOwned = {
        ...prev.ownedCars,
        [carId]: {
          carId,
          custom: createDefaultCustomisation(car),
          upgrades: createEmptyUpgrades(),
          unlockedParts: [],
        },
      };
      const ownedCount = Object.keys(nextOwned).length;
      const ach = { ...prev.achievements };
      let bonusCash = 0;
      if (ownedCount >= 3 && !ach.collector_3) {
        ach.collector_3 = true;
        bonusCash += 2500;
      }
      if (ownedCount >= 6 && !ach.collector_6) {
        ach.collector_6 = true;
        bonusCash += 6000;
      }
      return {
        ...prev,
        cash: prev.cash - car.price + bonusCash,
        selectedCarId: carId,
        ownedCars: nextOwned,
        achievements: ach,
      };
    });
  };

  const handleSelectCar = (carId: string) => {
    updateSave((prev) => (prev.ownedCars[carId] ? { ...prev, selectedCarId: carId } : prev));
  };

  const handleApplyCustom = (
    carId: string,
    patch: Partial<CarCustomisation>,
    partKey: string | null,
    cost: number
  ) => {
    updateSave((prev) => {
      const carState = prev.ownedCars[carId];
      if (!carState || prev.cash < cost) return prev;
      const nextCustom = { ...carState.custom, ...patch };
      const nextUnlocked =
        partKey && !carState.unlockedParts.includes(partKey)
          ? [...carState.unlockedParts, partKey]
          : carState.unlockedParts;

      const ach = { ...prev.achievements };
      let bonusCash = 0;
      if (
        !ach.custom_stylist &&
        nextCustom.spoiler !== 'none' &&
        nextUnlocked.length >= 2
      ) {
        ach.custom_stylist = true;
        bonusCash += 1000;
      }

      return {
        ...prev,
        cash: prev.cash - cost + bonusCash,
        achievements: ach,
        ownedCars: {
          ...prev.ownedCars,
          [carId]: {
            ...carState,
            custom: nextCustom,
            unlockedParts: nextUnlocked,
          },
        },
      };
    });
  };

  const handleBuyUpgrade = (carId: string, upgradeType: UpgradeType, cost: number) => {
    updateSave((prev) => {
      const carState = prev.ownedCars[carId];
      if (!carState || prev.cash < cost) return prev;
      const curLv = carState.upgrades[upgradeType];
      if (curLv >= 5) return prev;

      const nextLv = curLv + 1;
      const ach = { ...prev.achievements };
      let bonusCash = 0;
      if (nextLv >= 5 && !ach.tuned_machine) {
        ach.tuned_machine = true;
        bonusCash += 2200;
      }

      return {
        ...prev,
        cash: prev.cash - cost + bonusCash,
        achievements: ach,
        ownedCars: {
          ...prev.ownedCars,
          [carId]: {
            ...carState,
            upgrades: {
              ...carState.upgrades,
              [upgradeType]: nextLv,
            },
          },
        },
      };
    });
  };

  const handleUnlockRacer = (racerId: string, cost: number) => {
    updateSave((prev) => {
      if (prev.unlockedRacerIds.includes(racerId) || prev.cash < cost) return prev;
      return {
        ...prev,
        cash: prev.cash - cost,
        unlockedRacerIds: [...prev.unlockedRacerIds, racerId],
        selectedRacerId: racerId,
      };
    });
  };

  const handleSelectRacer = (racerId: string) => {
    updateSave((prev) =>
      prev.unlockedRacerIds.includes(racerId) ? { ...prev, selectedRacerId: racerId } : prev
    );
  };

  const handleClaimMission = (missionId: string) => {
    updateSave((prev) => {
      const m = prev.missions.find((x) => x.id === missionId);
      if (!m || m.claimed || m.progress < m.target) return prev;
      const lvRes = applyXpAndLevel(prev.xp, prev.level, m.rewardXp);
      return {
        ...prev,
        cash: prev.cash + m.rewardCash,
        xp: lvRes.xp,
        level: lvRes.level,
        missions: prev.missions.map((item) =>
          item.id === missionId ? { ...item, claimed: true } : item
        ),
      };
    });
  };

  const handleStartRace = (cfg: RaceLaunchConfig) => {
    setRaceConfig(cfg);
    setRaceNonce((n) => n + 1);
    setScreen('race');
  };

  const handleCompleteRace = (raw: {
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
  }): RaceResultSummary => {
    const cfg = raceConfig!;
    const won =
      !raw.eliminated && (cfg.mode === 'time_trial' ? raw.timeTrialSuccess : raw.position === 1);

    const diffMult =
      cfg.difficulty === 'difficult' ? 1.4 : cfg.difficulty === 'normal' ? 1.15 : 1.0;

    let baseCash = 550;
    if (cfg.mode === 'time_trial') {
      baseCash = raw.timeTrialSuccess ? 1550 : 400;
    } else if (cfg.mode === 'street_challenge') {
      baseCash = won ? 2400 : 650;
    } else if (cfg.mode === 'knockout') {
      baseCash = raw.eliminated ? 450 : won ? 2100 : 1100;
    } else {
      const posTable = [1600, 1100, 800, 550, 400, 300];
      baseCash = posTable[Math.min(posTable.length - 1, raw.position - 1)] || 300;
    }

    const careerEv = cfg.careerEventId
      ? CAREER_EVENTS.find((c) => c.id === cfg.careerEventId)
      : undefined;
    const isFirstCareerClear =
      careerEv && won && !save.completedCareerIds.includes(careerEv.id);

    let cashEarned = Math.round(baseCash * diffMult + raw.overtakes * 35);
    let xpEarned = Math.round((won ? 160 : 85) * diffMult);
    if (isFirstCareerClear && careerEv) {
      cashEarned += careerEv.rewardCash;
      xpEarned += careerEv.rewardXp;
    }

    // Championship points calculation
    const ptsTable = [10, 8, 6, 4, 2, 1];
    let championshipPointsEarned: number | undefined;
    let championshipStandings:
      | Array<{ id: string; name: string; points: number; isPlayer: boolean }>
      | undefined;
    let wonChampionship = false;

    if (cfg.mode === 'championship') {
      const map: Record<string, { id: string; name: string; points: number; isPlayer: boolean }> =
        {};
      const prevMap = cfg.championshipStandings || {};
      raw.standings.forEach((s, idx) => {
        const pts = ptsTable[idx] ?? 1;
        if (s.isPlayer) championshipPointsEarned = pts;
        map[s.name] = {
          id: s.id,
          name: s.name,
          points: (prevMap[s.name] || 0) + pts,
          isPlayer: s.isPlayer,
        };
      });
      championshipStandings = Object.values(map).sort((a, b) => b.points - a.points);
      const isFinalRound =
        cfg.championshipSeries &&
        cfg.championshipRound !== undefined &&
        cfg.championshipRound + 1 >= cfg.championshipSeries.length;
      if (isFinalRound && championshipStandings[0]?.isPlayer) {
        wonChampionship = true;
        cashEarned += 4800;
        xpEarned += 350;
      }
    }

    // Compute missions & achievements outside setSave so we can return exact summary
    const nextTotalRaces = save.totalRaces + 1;
    const nextTotalWins = save.totalWins + (won ? 1 : 0);
    const nextOvertakes = save.totalOvertakes + raw.overtakes;
    const nextNitro = save.totalNitroSeconds + raw.nitroUsedSeconds;

    const newlyUnlockedAchievements: Achievement[] = [];
    const nextAch = { ...save.achievements };
    const unlockAch = (id: string) => {
      if (!nextAch[id]) {
        nextAch[id] = true;
        const found = INITIAL_ACHIEVEMENTS.find((a) => a.id === id);
        if (found) {
          newlyUnlockedAchievements.push(found);
          cashEarned += found.rewardCash;
        }
      }
    };

    if (won) unlockAch('first_victory');
    if (nextNitro >= 30) unlockAch('nitro_addict');
    if (nextOvertakes >= 25) unlockAch('clean_passer');
    if (wonChampionship) unlockAch('champion');
    if (cfg.mode === 'knockout' && won) unlockAch('survivor');
    if (cfg.environment === 'snow_city' && won) unlockAch('snow_master');

    const completedMissions: DailyMission[] = [];
    const nextMissions = save.missions.map((m) => {
      let delta = 0;
      if (m.type === 'races') delta = 1;
      else if (m.type === 'wins' && won) delta = 1;
      else if (m.type === 'overtakes') delta = raw.overtakes;
      const prevMet = m.progress >= m.target;
      const nextProg = m.progress + delta;
      const updated = { ...m, progress: nextProg };
      if (!prevMet && nextProg >= m.target && !m.claimed) {
        completedMissions.push(updated);
      }
      return updated;
    });

    const lvRes = applyXpAndLevel(save.xp, save.level, xpEarned);

    updateSave((prev) => ({
      ...prev,
      cash: prev.cash + cashEarned,
      xp: lvRes.xp,
      level: lvRes.level,
      totalRaces: prev.totalRaces + 1,
      totalWins: prev.totalWins + (won ? 1 : 0),
      totalOvertakes: prev.totalOvertakes + raw.overtakes,
      totalNitroSeconds: prev.totalNitroSeconds + raw.nitroUsedSeconds,
      championshipsWon: prev.championshipsWon + (wonChampionship ? 1 : 0),
      completedCareerIds:
        isFirstCareerClear && careerEv
          ? [...prev.completedCareerIds, careerEv.id]
          : prev.completedCareerIds,
      achievements: nextAch,
      missions: nextMissions,
      bestLapTimes: {
        ...prev.bestLapTimes,
        [cfg.environment]: Math.min(
          prev.bestLapTimes[cfg.environment] ?? Infinity,
          raw.bestLapMs
        ),
      },
    }));

    return {
      config: cfg,
      position: raw.position,
      totalRacers: raw.totalRacers,
      raceTimeMs: raw.raceTimeMs,
      bestLapMs: raw.bestLapMs,
      topSpeedKmh: raw.topSpeedKmh,
      overtakes: raw.overtakes,
      nitroUsedSeconds: raw.nitroUsedSeconds,
      eliminated: raw.eliminated,
      timeTrialSuccess: raw.timeTrialSuccess,
      cashEarned,
      xpEarned,
      leveledUpTo: lvRes.leveledUpTo,
      newlyUnlockedAchievements,
      completedMissions,
      championshipPointsEarned,
      championshipStandings,
    };
  };

  const handleUpdateSettings = (patch: Partial<PlayerSettings>) => {
    updateSave((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100">
      {screen === 'menu' && (
        <MainMenu
          save={save}
          onNavigate={setScreen}
          onOpenProfile={() => setShowProfileModal(true)}
        />
      )}

      {screen === 'play' && (
        <PlayMenu
          save={save}
          onBack={() => setScreen('menu')}
          onStartRace={handleStartRace}
        />
      )}

      {screen === 'garage' && (
        <GarageScreen
          save={save}
          onBack={() => setScreen('menu')}
          onSelectCar={handleSelectCar}
          onBuyCar={handleBuyCar}
          onNavigate={setScreen}
        />
      )}

      {screen === 'shop' && (
        <ShopScreen
          save={save}
          onBack={() => setScreen('menu')}
          onBuyUpgrade={handleBuyUpgrade}
          onBuyCar={handleBuyCar}
          onUnlockRacer={handleUnlockRacer}
          onSelectRacer={handleSelectRacer}
        />
      )}

      {screen === 'customise' && (
        <CustomiseScreen
          save={save}
          onBack={() => setScreen('menu')}
          onApplyCustom={handleApplyCustom}
        />
      )}

      {screen === 'career' && (
        <CareerScreen
          save={save}
          onBack={() => setScreen('menu')}
          onStartCareerEvent={handleStartRace}
          onClaimMission={handleClaimMission}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          save={save}
          onBack={() => setScreen('menu')}
          onUpdateSettings={handleUpdateSettings}
          onUpdateUsername={(username) => updateSave((prev) => ({ ...prev, username }))}
          onResetSave={() => setSave(resetPlayerSave())}
        />
      )}

      {screen === 'race' && raceConfig && (
        <RaceView
          key={`${raceConfig.environment}-${raceConfig.mode}-${raceNonce}`}
          config={raceConfig}
          save={save}
          onCompleteRace={handleCompleteRace}
          onNextChampionshipRound={(nextCfg) => handleStartRace(nextCfg)}
          onRestartRace={() => setRaceNonce((n) => n + 1)}
          onExitTo={(target) => setScreen(target)}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {showProfileModal && (
        <RacerProfileModal
          save={save}
          onClose={() => setShowProfileModal(false)}
          onSelectRacer={handleSelectRacer}
          onUnlockRacer={handleUnlockRacer}
        />
      )}
    </div>
  );
}
