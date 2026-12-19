export type ScreenId =
  | 'menu'
  | 'play'
  | 'garage'
  | 'career'
  | 'shop'
  | 'customise'
  | 'settings'
  | 'race';

export type CarCategory =
  | 'Street'
  | 'Sports'
  | 'Muscle'
  | 'Supercar'
  | 'Hypercar'
  | 'Racing';

export type ChassisType =
  | 'coupe'
  | 'hatch'
  | 'muscle'
  | 'supercar'
  | 'hypercar'
  | 'gt3';

export interface CarStats {
  speed: number;        // 1 - 100
  acceleration: number; // 1 - 100
  handling: number;     // 1 - 100
  braking: number;      // 1 - 100
  nitro: number;        // 1 - 100
}

export interface CarSpec {
  id: string;
  name: string;
  manufacturer: string;
  category: CarCategory;
  chassisType: ChassisType;
  price: number;
  unlockLevel: number;
  description: string;
  defaultColor: string;
  defaultAccent: string;
  length: number; // world px length
  width: number;  // world px width
  driftFactor: number; // 0.88 (high grip) to 0.96 (heavy drift tail)
  stats: CarStats;
}

export type PaintFinish = 'gloss' | 'metallic' | 'matte' | 'pearl';
export type RimStyle = 'stock_5spoke' | 'mesh_pro' | 'turbine_aero' | 'deep_dish';
export type SpoilerStyle = 'none' | 'lip' | 'gt_wing' | 'swan_neck';
export type BumperStyle = 'stock' | 'splitter' | 'aero_canards';
export type SkirtStyle = 'stock' | 'carbon_blade' | 'wide_flare';
export type DecalStyle = 'none' | 'dual_stripe' | 'center_stripe' | 'side_livery' | 'apex_numeral';
export type BodyKitStyle = 'stock' | 'street_wide' | 'track_aero';

export type UpgradeType = 'engine' | 'turbo' | 'brakes' | 'tyres' | 'suspension' | 'nitro';

export interface CarUpgrades {
  engine: number;     // 0 - 5
  turbo: number;      // 0 - 5
  brakes: number;     // 0 - 5
  tyres: number;      // 0 - 5
  suspension: number; // 0 - 5
  nitro: number;      // 0 - 5
}

export interface CarCustomisation {
  paintColor: string;
  paintFinish: PaintFinish;
  rimStyle: RimStyle;
  wheelColor: string;
  spoiler: SpoilerStyle;
  bumper: BumperStyle;
  skirts: SkirtStyle;
  decal: DecalStyle;
  decalColor: string;
  bodyKit: BodyKitStyle;
}

export interface OwnedCarState {
  carId: string;
  custom: CarCustomisation;
  upgrades: CarUpgrades;
  unlockedParts: string[]; // part keys like 'spoiler:gt_wing'
}

export interface RacerCharacter {
  id: string;
  name: string;
  alias: string;
  gender: 'Male' | 'Female';
  style: string;
  bio: string;
  portraitUrl: string | null; // null uses custom illustrated SVG avatar
  accentColor: string;
  unlockRequirementText: string;
  unlockCash: number;
  unlockLevel: number;
  unlockWins?: number;
  outfitColors: { primary: string; secondary: string; hair: string; skin: string };
}

export type EnvironmentId =
  | 'neon_city'
  | 'desert_highway'
  | 'coastal_highway'
  | 'mountain_roads'
  | 'countryside'
  | 'snow_city';

export type RaceModeId =
  | 'circuit'
  | 'sprint'
  | 'time_trial'
  | 'knockout'
  | 'street_challenge'
  | 'championship';

export type AIDifficulty = 'easy' | 'normal' | 'difficult';

export interface EnvironmentInfo {
  id: EnvironmentId;
  name: string;
  subtitle: string;
  description: string;
  lighting: string;
  roadSurface: string;
  accentHex: string;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  roadColor: string;
  curbPrimary: string;
  curbSecondary: string;
  gripMultiplier: number;
  particleType: 'rain_glow' | 'dust' | 'breeze' | 'mist' | 'leaves' | 'snow';
}

export interface CareerEvent {
  id: string;
  tier: number;
  tierName: string;
  title: string;
  mode: RaceModeId;
  environment: EnvironmentId;
  difficulty: AIDifficulty;
  laps: number;
  rewardCash: number;
  rewardXp: number;
  unlockLevel: number;
  rivalName?: string;
  description: string;
}

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  rewardCash: number;
  rewardXp: number;
  claimed: boolean;
  type: 'races' | 'wins' | 'nitro' | 'overtakes' | 'upgrades';
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  rewardCash: number;
  unlocked: boolean;
}

export interface PlayerSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number; // 0 - 1
  sfxVolume: number;   // 0 - 1
  defaultDifficulty: AIDifficulty;
  showTouchControls: 'auto' | 'always' | 'off';
  autoAccelerateMobile: boolean;
}

export interface PlayerSave {
  username: string;
  selectedRacerId: string;
  unlockedRacerIds: string[];
  selectedCarId: string;
  ownedCars: Record<string, OwnedCarState>;
  cash: number;
  xp: number;
  level: number;
  totalRaces: number;
  totalWins: number;
  totalOvertakes: number;
  totalNitroSeconds: number;
  completedCareerIds: string[];
  championshipsWon: number;
  achievements: Record<string, boolean>;
  missions: DailyMission[];
  bestLapTimes: Record<string, number>; // key: envId
  settings: PlayerSettings;
}

export interface RaceLaunchConfig {
  mode: RaceModeId;
  environment: EnvironmentId;
  difficulty: AIDifficulty;
  laps: number;
  careerEventId?: string;
  championshipSeries?: EnvironmentId[];
  championshipRound?: number; // 0, 1, 2
  championshipStandings?: Record<string, number>;
  rivalName?: string;
}

export interface RaceResultSummary {
  config: RaceLaunchConfig;
  position: number;
  totalRacers: number;
  raceTimeMs: number;
  bestLapMs: number;
  topSpeedKmh: number;
  overtakes: number;
  nitroUsedSeconds: number;
  eliminated: boolean;
  timeTrialSuccess: boolean;
  cashEarned: number;
  xpEarned: number;
  leveledUpTo?: number;
  newlyUnlockedAchievements: Achievement[];
  completedMissions: DailyMission[];
  championshipPointsEarned?: number;
  championshipStandings?: Array<{ id: string; name: string; points: number; isPlayer: boolean }>;
}
