import {
  CARS,
  createDefaultCustomisation,
  createDefaultMissions,
  createEmptyUpgrades,
  INITIAL_ACHIEVEMENTS,
} from './data';
import { PlayerSave } from './types';

const SAVE_KEY = 'street_kings_2d_save_v1';

export function createInitialSave(): PlayerSave {
  const starterCar = CARS[0];
  return {
    username: 'ApexDriver',
    selectedRacerId: 'kai',
    unlockedRacerIds: ['kai'],
    selectedCarId: starterCar.id,
    ownedCars: {
      [starterCar.id]: {
        carId: starterCar.id,
        custom: createDefaultCustomisation(starterCar),
        upgrades: createEmptyUpgrades(),
        unlockedParts: [],
      },
    },
    cash: 3500,
    xp: 0,
    level: 1,
    totalRaces: 0,
    totalWins: 0,
    totalOvertakes: 0,
    totalNitroSeconds: 0,
    completedCareerIds: [],
    championshipsWon: 0,
    achievements: INITIAL_ACHIEVEMENTS.reduce<Record<string, boolean>>((acc, a) => {
      acc[a.id] = false;
      return acc;
    }, {}),
    missions: createDefaultMissions(),
    bestLapTimes: {},
    settings: {
      musicEnabled: true,
      sfxEnabled: true,
      musicVolume: 0.45,
      sfxVolume: 0.75,
      defaultDifficulty: 'normal',
      showTouchControls: 'auto',
      autoAccelerateMobile: false,
    },
  };
}

export function loadPlayerSave(): PlayerSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    const base = createInitialSave();
    return {
      ...base,
      ...parsed,
      ownedCars: {
        ...base.ownedCars,
        ...(parsed.ownedCars || {}),
      },
      achievements: {
        ...base.achievements,
        ...(parsed.achievements || {}),
      },
      settings: {
        ...base.settings,
        ...(parsed.settings || {}),
      },
      missions: parsed.missions && parsed.missions.length > 0 ? parsed.missions : base.missions,
    };
  } catch {
    return createInitialSave();
  }
}

export function savePlayerSave(save: PlayerSave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function resetPlayerSave(): PlayerSave {
  const fresh = createInitialSave();
  savePlayerSave(fresh);
  return fresh;
}
