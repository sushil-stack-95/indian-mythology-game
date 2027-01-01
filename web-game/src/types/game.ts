export type LanguageCode = 'en' | 'hi';

export type AgeStage = 'young' | 'youth' | 'adult' | 'elder' | 'custom_hero';

export type AbilityId = 'sky_dash' | 'sun_dive' | 'wing_gust' | 'talon_strike';

export type CameraPreset = 'chase' | 'dive_wing' | 'side_story' | 'boss_lockon' | 'moksha' | 'closeup';

export type ChapterBiome =
  | 'mountain_canyon'
  | 'surya_sky'
  | 'panchavati_forest'
  | 'storm_ravine'
  | 'moksha_grove'
  | 'endless_sky';

export interface LocalizedText {
  en: string;
  hi: string;
}

export interface FlightTuning {
  vMin: number;
  vCruise: number;
  vMax: number;
  gravityEffective: number;
  diveAcceleration: number;
  climbBleedFactor: number;
  pitchSpeed: number;
  maxBankAngleDeg: number;
  yawFromBankDegPerSec: number;
  autoLevelSpeed: number;
  flapImpulse: number;
  maxFlapCharges: number;
  flapRechargeSec: number;
  velocityAlignRate: number;
  baseDrag: number;
  inducedDragMultiplier: number;
}

export interface CharacterVisuals {
  scale: number;
  primaryFeatherHex: number;
  secondaryFeatherHex: number;
  tipFeatherHex: number;
  beakHex: number;
  eyeHex: number;
  trailHex: number;
  hasBronzeArmor: boolean;
  hasRoyalRegalia: boolean;
  hasBattleScars: boolean;
  hasSolarAura: boolean;
}

export interface CharacterConfig {
  id: string;
  heroFamily: 'jatayu' | 'sampati' | 'hanuman' | 'garuda' | 'arjuna';
  displayName: LocalizedText;
  title: LocalizedText;
  ageStage: AgeStage;
  unlockedByDefault: boolean;
  comingSoon?: boolean;
  meshBuilderId: 'avian_rig' | 'upcoming_placeholder';
  abilities: AbilityId[];
  visuals: CharacterVisuals;
  tuning: FlightTuning;
}

export interface KathaScrollDef {
  id: string;
  title: LocalizedText;
  lore: LocalizedText;
  position: [number, number, number];
}

export interface DialogueBeat {
  id: string;
  triggerProgress: number; // 0..1 chapter progress or event trigger
  speaker: LocalizedText;
  line: LocalizedText;
  durationSec: number;
  cameraPreset?: CameraPreset;
}

export type FinishBeaconStyle = 'cliff_nest' | 'solar_corona' | 'ashram_dome' | 'moksha_banyan';

export interface FinishLineConfig {
  position: [number, number, number];
  minRingsRequired: number;
  minScoutsRequired?: number;
  label: LocalizedText;
  style: FinishBeaconStyle;
}

export interface ChapterConfig {
  id: string;
  index: number; // 1..5, 0 for Endless
  title: LocalizedText;
  subtitle: LocalizedText;
  biome: ChapterBiome;
  characterId: string;
  objectiveSummary: LocalizedText;
  isEndless?: boolean;
  hasHeatMechanic?: boolean;
  hasCombat?: boolean;
  hasBoss?: boolean;
  noFailState?: boolean;
  noInterstitialZone?: boolean;
  ringCount: number;
  finishLine?: FinishLineConfig;
  scrolls: KathaScrollDef[];
  dialogues: DialogueBeat[];
}

export type AdFormat = 'rewarded' | 'interstitial' | 'banner' | 'app_open';

export type AdPlacementId =
  | 'R1_REVIVE'
  | 'R2_DOUBLE_SHARDS'
  | 'R3_SCROLL_HINT'
  | 'R4_PRE_BLESSING'
  | 'R5_DAILY_DOUBLE'
  | 'I1_CHAPTER_TRANSITION'
  | 'I2_RETRY_COOLDOWN'
  | 'I3_ENDLESS_EXIT'
  | 'B1_MENU_BANNER'
  | 'A1_APP_OPEN';

export interface SaveData {
  unlockedChapterIndex: number; // 1..5
  featherShards: number;
  collectedScrollIds: string[];
  selectedHeroId: string;
  endlessBestScore: number;
  language: LanguageCode;
  invertY: boolean;
  lastDailyClaimIso: string | null;
  adFreeInterstitials: boolean;
}
