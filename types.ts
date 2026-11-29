import { ArcanaSelectionMap } from './arcana';
import { UniversalArcanaModifiers } from './arcanaCalculator';
import { CharacterEntry, RarityEntry } from './memento';

export type JobType = 'Warrior' | 'Sniper' | 'Sorcerer';

export type ElementType =
  | 'Azure'
  | 'Crimson'
  | 'Emerald'
  | 'Amber'
  | 'Radiance'
  | 'Chaos';

export type PartyElementBonusType =
  | 'none'
  | 'regular_3'
  | 'regular_3_2'
  | 'regular_4'
  | 'regular_5'
  | 'chaos_1'
  | 'chaos_2'
  | 'chaos_3'
  | 'chaos_4'
  | 'chaos_5';

export type GearSlotId = 1 | 2 | 3 | 4 | 5 | 6;
export type GearCategory = 'normal' | 'series' | 'exclusive';
export type RarityFlag = 1 | 2 | 4 | 8 | 16 | 32 | 64 | 128 | 256 | 512;
export type BaseParamId = 1 | 2 | 3 | 4;

export type BattleParamId =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20; // 20: Damage Enhance

export type RoundingMethod = 'floor_grand' | 'floor_each' | 'round_grand' | 'floor_end';
export type DefRatioMode = 'exact_fraction' | 'screenshot_decimal';

export interface RuneSocket {
  categoryId: number | null;
  lv: number;
}

export interface RefinementFlatValues {
  str: number;
  dex: number;
  mag: number;
  sta: number;
}

export interface RefinementRatio {
  strPct: number;
  dexPct: number;
  magPct: number;
  staPct: number;
  mode?: 'pct' | 'flat';
  flatValues?: RefinementFlatValues;
}

export interface ManualSlotOverride {
  enabled: boolean;
  enhancedBaseValue: number;
  refinementStr: number;
  refinementDex: number;
  refinementMag: number;
  refinementSta: number;
  holyAugmentPct: number; // e.g. 60 for 60%
  darkAugmentFlat: number;
}

export interface GearSlotConfig {
  slotId: GearSlotId;
  enabled: boolean;
  category: GearCategory;
  rarity: RarityFlag;
  equipmentLv: number;
  enhancementLv: number;
  holyAugmentLv: number;
  darkAugmentLv: number;
  refinement: RefinementRatio;
  runes: [RuneSocket, RuneSocket, RuneSocket, RuneSocket];
  manualOverride?: ManualSlotOverride;
}

export interface CharacterBaseStub {
  name: string;
  job: JobType;
  element: ElementType;
  characterLv: number;
  baseParams: Record<BaseParamId, number>;
  baseBattleFlat: Partial<Record<BattleParamId, number>>;
  baseBattlePctBp: Partial<Record<BattleParamId, number>>;
  partyElementBonus: PartyElementBonusType;
  exclusiveCharacterId: number;
  exclusiveTierIndex: number;
}

export interface EditableBaseOverride {
  enabled: boolean;
  str: number;
  dex: number;
  mag: number;
  sta: number;
  baseSpeed: number;
}

export interface UnifiedEngineConfig {
  character: CharacterEntry;
  rarity: RarityEntry;
  level: number;
  subLevel: number;
  mode: 'pure_base' | 'account_mirror';
  playerRank: number;
  arcanaSelections: ArcanaSelectionMap;
  manualModifiers: UniversalArcanaModifiers;
  baseOverride: EditableBaseOverride;
  partyElementBonus: PartyElementBonusType;
  exclusiveTierIndex: number; // 0..5 or -1 for auto-match Weapon rarity
  gearSlots: GearSlotConfig[];
  roundingMethod: RoundingMethod;
  defRatioMode: DefRatioMode;
}

export interface ActiveSetBonusSummary {
  setId: number;
  setName: string;
  rarityLabel: string;
  equippedCount: number;
  activeTiers: {
    requiredCount: number;
    description: string;
    isBaseParam: boolean;
    paramId: number;
    changeType: 1 | 2;
    value: number;
  }[];
}

export interface SlotStatBreakdown {
  slotId: GearSlotId;
  slotName: string;
  primaryStatId: BattleParamId;
  isManualOverride: boolean;
  baseValueLv0: number;
  reinforcementCoeff: number;
  enhancedBaseValue: number;
  additionalParamTotal: number;
  refinementAllocated: Record<BaseParamId, number>;
  performancePoint: number;
  holyAugment: {
    lv: number;
    paramId: BattleParamId;
    valueBp: number;
  };
  darkAugment: {
    lv: number;
    paramId: BattleParamId;
    valueFlat: number;
  };
  runeBonuses: {
    baseFlat: Partial<Record<BaseParamId, number>>;
    battleFlat: Partial<Record<BattleParamId, number>>;
  };
  enhancementCost: {
    gold: number;
    water: number;
    elixir: number;
  };
}

export interface UnifiedCpRow {
  id: string;
  name: string;
  jpName: string;
  category: 'Offense' | 'Defense' | 'Survival' | 'Utility' | 'Special';
  isPct?: boolean;
  isSpeed?: boolean;
  withoutGearValue: number;
  finalValue: number;
  deltaValue: number;
  flatPoolWithGear: number;
  pctTotalWithGear: number;
  rate: number;
  rateLabel: string;
  withoutGearCp: number;
  finalCp: number;
  deltaCp: number;
}

export interface UnifiedBaseParamRow {
  id: BaseParamId;
  label: string;
  rawChar: number;
  arcanaAndManualAdded: number;
  gearRefinement: number;
  gearBaseRunes: number;
  setAndExclusiveFlat: number;
  setAndExclusivePctBp: number;
  withoutGearFinal: number;
  withGearFinal: number;
}

export interface UnifiedEngineResult {
  rawLevelBase: number;
  scaledTotal: number;
  arcanaActiveCount: number;
  arcanaApplicableCount: number;
  baseParams: UnifiedBaseParamRow[];
  sumPotentialWithoutGear: number;
  sumPotentialWithGear: number;
  speedWithoutGear: number;
  speedWithGear: number;
  slots: SlotStatBreakdown[];
  activeSets: ActiveSetBonusSummary[];
  exclusivePassiveSummary: {
    characterName: string;
    tierMemo: string;
    effects: string[];
  } | null;
  cpBreakdown: UnifiedCpRow[];
  combatPower: {
    pureBaseCp: number;
    withoutGearCp: number;
    withGearCp: number;
    gearDeltaCp: number;
    totalCpFloat: number;
    totalCpFloor: number;
    totalCpFloorEach: number;
    totalCpRound: number;
    totalCpFloorEnd: number;
  };
  totalEnhancementCost: {
    gold: number;
    water: number;
    elixir: number;
  };
}

export interface StatLineBreakdown {
  paramId: BattleParamId;
  label: string;
  isPercentStat: boolean;
  fromBaseParams: number;
  flatFromCharacter: number;
  flatFromGearBase: number;
  flatFromDarkAugment: number;
  flatFromRunes: number;
  flatFromSetAndExclusive: number;
  totalFlat: number;
  pctBpFromCharacter: number;
  pctBpFromHolyAugment: number;
  pctBpFromSetAndExclusive: number;
  pctBpFromPartyElement: number;
  totalPctBp: number;
  finalValue: number;
  cpWeightLabel: string;
  cpContribution: number;
}

export interface FullCalculationResult {
  slots: SlotStatBreakdown[];
  activeSets: ActiveSetBonusSummary[];
  exclusivePassiveSummary: {
    characterName: string;
    tierMemo: string;
    effects: string[];
  } | null;
  baseParameters: {
    id: BaseParamId;
    label: string;
    charBase: number;
    gearRefinement: number;
    gearRunes: number;
    setAndExclusiveFlat: number;
    pctMultiplierBp: number;
    finalValue: number;
  }[];
  totalBaseParamSum: number;
  battleStats: StatLineBreakdown[];
  combatPower: {
    totalWithGear: number;
    nakedWithoutGear: number;
    gearDelta: number;
    nakedSpdUsed: number;
    finalSpdUsed: number;
  };
  totalEnhancementCost: {
    gold: number;
    water: number;
    elixir: number;
  };
}
