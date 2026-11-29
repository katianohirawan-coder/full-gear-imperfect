import masterDataRaw from '../data/masterData.json';
import {
  ActiveSetBonusSummary,
  BaseParamId,
  BattleParamId,
  CharacterBaseStub,
  FullCalculationResult,
  GearSlotConfig,
  GearSlotId,
  PartyElementBonusType,
  RarityFlag,
  SlotStatBreakdown,
  StatLineBreakdown,
} from './types';

export interface MasterDataShape {
  equipment: {
    normal: Record<string, Record<string, [number, number, number]>>;
    series: Record<string, Record<string, [number, number, number]>>;
    exclusive: Record<string, Record<string, [number, number]>>;
  };
  reinforcementCoefficients: number[];
  reinforcementMaterialsWeapon: [number, number, number][];
  holyAugment: {
    lv: number;
    exp: number;
    weaponAtkPct: number;
    subAccPct: number;
    gauntletCritDmgPct: number;
    helmetPCritCutPct: number;
    armorMCritCutPct: number;
    shoesHpDrainPct: number;
  }[];
  darkAugment: {
    lv: number;
    exp: number;
    weaponAtk: number;
    subPDef: number;
    gauntletMDef: number;
    helmetCrit: number;
    armorDefBreak: number;
    shoesHp: number;
  }[];
  sets: {
    id: number;
    memo: string;
    name: string;
    effects: {
      count: number;
      base: { BaseParameterType: BaseParamId; ChangeParameterType: 1 | 2; Value: number } | null;
      battle: { BattleParameterType: BattleParamId; ChangeParameterType: 1 | 2; Value: number } | null;
    }[];
  }[];
  runes: {
    categoryId: number;
    name: string;
    memo: string;
    isAttack: boolean;
    baseParam: BaseParamId | null;
    battleParam: BattleParamId | null;
    values: number[];
    combineCost: { type: number; count: number }[];
  }[];
  elementBonuses: {
    Id: number;
    Memo: string;
    ConditionType: number;
    Phase: number;
    BattleParameterChangeInfos: {
      BattleParameterType: BattleParamId;
      ChangeParameterType: 1 | 2;
      Value: number;
    }[];
  }[];
  exclusivePresets: {
    characterId: number;
    characterName: string;
    tiers: {
      id: number;
      memo: string;
      base: { BaseParameterType: BaseParamId; ChangeParameterType: 1 | 2; Value: number }[];
      battle: { BattleParameterType: BattleParamId; ChangeParameterType: 1 | 2; Value: number }[];
    }[];
  }[];
}

export const masterData = masterDataRaw as unknown as MasterDataShape;

export const SLOT_META: Record<
  GearSlotId,
  {
    name: string;
    shortName: string;
    primaryBattleParam: BattleParamId;
    primaryStatLabel: string;
    isAttackRuneSide: boolean;
    performanceFactor: number;
  }
> = {
  1: {
    name: 'Weapon',
    shortName: 'Wep',
    primaryBattleParam: 2,
    primaryStatLabel: 'ATK',
    isAttackRuneSide: true,
    performanceFactor: 2.0,
  },
  2: {
    name: 'Accessory',
    shortName: 'Sub',
    primaryBattleParam: 16,
    primaryStatLabel: 'Debuff RES',
    isAttackRuneSide: true,
    performanceFactor: 1.0,
  },
  3: {
    name: 'Gauntlet',
    shortName: 'Hands',
    primaryBattleParam: 13,
    primaryStatLabel: 'DEF',
    isAttackRuneSide: true,
    performanceFactor: 2.33,
  },
  4: {
    name: 'Helmet',
    shortName: 'Head',
    primaryBattleParam: 3,
    primaryStatLabel: 'P. DEF',
    isAttackRuneSide: false,
    performanceFactor: 1.5,
  },
  5: {
    name: 'Armor',
    shortName: 'Body',
    primaryBattleParam: 4,
    primaryStatLabel: 'M. DEF',
    isAttackRuneSide: false,
    performanceFactor: 1.5,
  },
  6: {
    name: 'Shoes',
    shortName: 'Feet',
    primaryBattleParam: 13,
    primaryStatLabel: 'DEF',
    isAttackRuneSide: false,
    performanceFactor: 2.33,
  },
};

export const RARITY_META: Record<
  RarityFlag,
  { label: string; setName?: string; minLv: number; maxLv: number }
> = {
  1: { label: 'D', minLv: 1, maxLv: 180 },
  2: { label: 'C', minLv: 1, maxLv: 180 },
  4: { label: 'B', minLv: 1, maxLv: 180 },
  8: { label: 'A', minLv: 1, maxLv: 180 },
  16: { label: 'S', minLv: 1, maxLv: 180 },
  32: { label: 'R', setName: 'Naamah', minLv: 180, maxLv: 1000 },
  64: { label: 'SR', setName: 'Sandalphon', minLv: 180, maxLv: 1000 },
  128: { label: 'SSR', setName: 'Astaroth', minLv: 180, maxLv: 1000 },
  256: { label: 'UR', setName: 'Michael', minLv: 240, maxLv: 1000 },
  512: { label: 'LR', setName: 'Metatron', minLv: 240, maxLv: 1000 },
};

export const BASE_PARAM_LABELS: Record<BaseParamId, string> = {
  1: 'STR',
  2: 'DEX',
  3: 'MAG',
  4: 'STA',
};

export const BATTLE_PARAM_META: Record<
  BattleParamId,
  {
    label: string;
    isPercentStat: boolean;
    cpWeight: number | 'SPD';
    cpWeightLabel: string;
  }
> = {
  1: { label: 'HP', isPercentStat: false, cpWeight: 0.05, cpWeightLabel: '0.05' },
  2: { label: 'ATK', isPercentStat: false, cpWeight: 2.0, cpWeightLabel: '2.00' },
  3: { label: 'P. DEF', isPercentStat: false, cpWeight: 1.5, cpWeightLabel: '1.50' },
  4: { label: 'M. DEF', isPercentStat: false, cpWeight: 1.5, cpWeightLabel: '1.50' },
  5: { label: 'ACC', isPercentStat: false, cpWeight: 1.0, cpWeightLabel: '1.00' },
  6: { label: 'EVD', isPercentStat: false, cpWeight: 1.0, cpWeightLabel: '1.00' },
  7: { label: 'CRIT', isPercentStat: false, cpWeight: 3.0, cpWeightLabel: '3.00' },
  8: { label: 'CRIT RES', isPercentStat: false, cpWeight: 3.0, cpWeightLabel: '3.00' },
  9: { label: 'CRIT DMG Boost', isPercentStat: true, cpWeight: 2000, cpWeightLabel: '2,000 / 1%' },
  10: { label: 'P. CRIT DMG Cut', isPercentStat: true, cpWeight: 2000, cpWeightLabel: '2,000 / 1%' },
  11: { label: 'M. CRIT DMG Cut', isPercentStat: true, cpWeight: 2000, cpWeightLabel: '2,000 / 1%' },
  12: { label: 'DEF Break', isPercentStat: false, cpWeight: 7.0, cpWeightLabel: '7.00' },
  13: { label: 'DEF', isPercentStat: false, cpWeight: 2.33, cpWeightLabel: '2.33' },
  14: { label: 'PM. DEF Break', isPercentStat: false, cpWeight: 7.0, cpWeightLabel: '7.00' },
  15: { label: 'Debuff ACC', isPercentStat: false, cpWeight: 1.0, cpWeightLabel: '1.00' },
  16: { label: 'Debuff RES', isPercentStat: false, cpWeight: 1.0, cpWeightLabel: '1.00' },
  17: { label: 'Counter', isPercentStat: true, cpWeight: 1500, cpWeightLabel: '1,500 / 1%' },
  18: { label: 'HP Drain', isPercentStat: true, cpWeight: 1500, cpWeightLabel: '1,500 / 1%' },
  19: { label: 'SPD', isPercentStat: false, cpWeight: 'SPD', cpWeightLabel: 'BaseSum / 8,000' },
  20: { label: 'Damage Enhance', isPercentStat: false, cpWeight: 7.0, cpWeightLabel: '7.00' },
};

export const BATTLE_PARAM_ORDER: BattleParamId[] = [
  1, 2, 13, 3, 4, 19, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18,
];

export function getAvailableEquipmentLevels(
  category: GearSlotConfig['category'],
  rarity: RarityFlag
): number[] {
  if (category === 'normal') {
    const map = masterData.equipment.normal[String(rarity)] ?? {};
    return Object.keys(map).map(Number).sort((a, b) => a - b);
  }
  if (category === 'exclusive') {
    const effRarity: RarityFlag = rarity >= 128 ? rarity : 128;
    const map = masterData.equipment.exclusive[String(effRarity)] ?? {};
    return Object.keys(map).map(Number).sort((a, b) => a - b);
  }
  const map = masterData.equipment.series[String(rarity)] ?? {};
  return Object.keys(map).map(Number).sort((a, b) => a - b);
}

export function lookupGearBaseStats(
  slotId: GearSlotId,
  category: GearSlotConfig['category'],
  rarity: RarityFlag,
  lv: number
): { baseValueLv0: number; additionalTotal: number; resolvedLv: number } {
  let table: Record<string, [number, number] | [number, number, number]> | undefined;
  if (category === 'normal') {
    table = masterData.equipment.normal[String(rarity)];
  } else if (category === 'exclusive' && slotId === 1) {
    const effRarity = rarity >= 128 ? rarity : 128;
    table = masterData.equipment.exclusive[String(effRarity)];
  } else {
    table = masterData.equipment.series[String(rarity)];
  }

  if (!table || Object.keys(table).length === 0) {
    return { baseValueLv0: 0, additionalTotal: 0, resolvedLv: lv };
  }

  const available = Object.keys(table).map(Number).sort((a, b) => a - b);
  let resolved = available[0];
  for (const a of available) {
    if (a <= lv) resolved = a;
  }

  const row = table[String(resolved)];
  if (category === 'exclusive' && slotId === 1) {
    const [wepBase, addTotal] = row as [number, number];
    return { baseValueLv0: wepBase, additionalTotal: addTotal, resolvedLv: resolved };
  }
  const [wepBase, armorBase, addTotal] = row as [number, number, number];
  return {
    baseValueLv0: slotId === 1 ? wepBase : armorBase,
    additionalTotal: addTotal,
    resolvedLv: resolved,
  };
}

export function getReinforcementCoefficient(enhLv: number): number {
  const clamped = Math.max(0, Math.min(1000, Math.floor(enhLv)));
  return masterData.reinforcementCoefficients[clamped] ?? 1.0;
}

export function getCumulativeEnhancementCost(
  slotId: GearSlotId,
  enhLv: number
): { gold: number; water: number; elixir: number } {
  const clamped = Math.max(0, Math.min(1000, Math.floor(enhLv)));
  const isWeapon = slotId === 1;
  let gold = 0;
  let water = 0;
  let elixir = 0;
  for (let i = 1; i <= clamped; i++) {
    const row = masterData.reinforcementMaterialsWeapon[i];
    if (!row) continue;
    if (isWeapon) {
      gold += row[0];
      water += row[1];
      elixir += row[2];
    } else {
      gold += Math.floor(row[0] / 2);
      water += Math.floor(row[1] / 2);
      elixir += Math.floor(row[2] / 2);
    }
  }
  return { gold, water, elixir };
}

export function resolveSetIdFromGear(rarity: RarityFlag, equipmentLv: number): number | null {
  if (rarity === 512) return 14; // Metatron LR240
  if (rarity === 256) return 13; // Michael UR240
  if (rarity === 128) {
    if (equipmentLv >= 240) return 12;
    if (equipmentLv >= 220) return 9;
    if (equipmentLv >= 200) return 6;
    if (equipmentLv >= 180) return 3;
  }
  if (rarity === 64) {
    if (equipmentLv >= 240) return 11;
    if (equipmentLv >= 220) return 8;
    if (equipmentLv >= 200) return 5;
    if (equipmentLv >= 180) return 2;
  }
  if (rarity === 32) {
    if (equipmentLv >= 240) return 10;
    if (equipmentLv >= 220) return 7;
    if (equipmentLv >= 200) return 4;
    if (equipmentLv >= 180) return 1;
  }
  return null;
}

export function getPartyElementBonusInfos(bonusType: PartyElementBonusType) {
  const idxMap: Record<PartyElementBonusType, number | null> = {
    none: null,
    regular_3: 1,
    regular_3_2: 2,
    regular_4: 3,
    regular_5: 4,
    chaos_1: 5,
    chaos_2: 6,
    chaos_3: 7,
    chaos_4: 8,
    chaos_5: 9,
  };
  const targetId = idxMap[bonusType];
  if (!targetId) return [];
  // Chaos bonuses are cumulative across phases 1..N in-game
  if (bonusType.startsWith('chaos_')) {
    const maxPhase = Number(bonusType.split('_')[1]);
    return masterData.elementBonuses
      .filter((eb) => eb.ConditionType === 1 && eb.Phase <= maxPhase)
      .flatMap((eb) => eb.BattleParameterChangeInfos);
  }
  const found = masterData.elementBonuses.find((eb) => eb.Id === targetId);
  return found ? found.BattleParameterChangeInfos : [];
}

export function allocateRefinement(
  total: number,
  ratio: GearSlotConfig['refinement']
): Record<BaseParamId, number> {
  const sumPct = ratio.strPct + ratio.dexPct + ratio.magPct + ratio.staPct;
  if (total <= 0 || sumPct <= 0) {
    return { 1: 0, 2: 0, 3: 0, 4: 0 };
  }
  const norm = (pct: number) => Math.floor((total * Math.max(0, pct)) / sumPct);
  const str = norm(ratio.strPct);
  const dex = norm(ratio.dexPct);
  const mag = norm(ratio.magPct);
  const sta = Math.max(0, total - str - dex - mag);
  return { 1: str, 2: dex, 3: mag, 4: sta };
}

export function getHolyAugmentBonus(
  slotId: GearSlotId,
  lv: number
): { paramId: BattleParamId; valueBp: number } {
  const clamped = Math.max(0, Math.min(40, Math.floor(lv)));
  const row = masterData.holyAugment[clamped] ?? masterData.holyAugment[0];
  switch (slotId) {
    case 1:
      return { paramId: 2, valueBp: row.weaponAtkPct };
    case 2:
      return { paramId: 5, valueBp: row.subAccPct };
    case 3:
      return { paramId: 9, valueBp: row.gauntletCritDmgPct };
    case 4:
      return { paramId: 10, valueBp: row.helmetPCritCutPct };
    case 5:
      return { paramId: 11, valueBp: row.armorMCritCutPct };
    case 6:
      return { paramId: 18, valueBp: row.shoesHpDrainPct };
  }
}

export function getDarkAugmentBonus(
  slotId: GearSlotId,
  lv: number
): { paramId: BattleParamId; valueFlat: number } {
  const clamped = Math.max(0, Math.min(40, Math.floor(lv)));
  const row = masterData.darkAugment[clamped] ?? masterData.darkAugment[0];
  switch (slotId) {
    case 1:
      return { paramId: 2, valueFlat: row.weaponAtk };
    case 2:
      return { paramId: 3, valueFlat: row.subPDef };
    case 3:
      return { paramId: 4, valueFlat: row.gauntletMDef };
    case 4:
      return { paramId: 7, valueFlat: row.helmetCrit };
    case 5:
      return { paramId: 12, valueFlat: row.armorDefBreak };
    case 6:
      return { paramId: 1, valueFlat: row.shoesHp };
  }
}

export function formatParamChangeText(
  isBase: boolean,
  paramId: number,
  changeType: 1 | 2,
  value: number
): string {
  const label = isBase
    ? BASE_PARAM_LABELS[paramId as BaseParamId]
    : BATTLE_PARAM_META[paramId as BattleParamId]?.label ?? `Stat #${paramId}`;
  if (changeType === 2) {
    return `${label} +${(value / 100).toFixed(value % 100 === 0 ? 0 : 2)}%`;
  }
  const meta = !isBase ? BATTLE_PARAM_META[paramId as BattleParamId] : null;
  if (meta?.isPercentStat) {
    return `${label} +${(value / 100).toFixed(value % 100 === 0 ? 0 : 1)}%`;
  }
  return `${label} +${value.toLocaleString('en-US')}`;
}

export function calculateGearAndCombatPower(
  character: CharacterBaseStub,
  gearSlots: GearSlotConfig[]
): FullCalculationResult {
  const computePass = (activeGear: GearSlotConfig[]) => {
    const slotBreakdowns: SlotStatBreakdown[] = [];

    const gearRefinementTotals: Record<BaseParamId, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const runeBaseFlatTotals: Record<BaseParamId, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const gearBaseBattleFlat: Partial<Record<BattleParamId, number>> = {};
    const darkAugmentBattleFlat: Partial<Record<BattleParamId, number>> = {};
    const runeBattleFlat: Partial<Record<BattleParamId, number>> = {};
    const holyAugmentBattlePctBp: Partial<Record<BattleParamId, number>> = {};

    const setCounter: Record<number, number> = {};
    let totalGold = 0;
    let totalWater = 0;
    let totalElixir = 0;

    for (const slot of activeGear) {
      const meta = SLOT_META[slot.slotId];
      if (!slot.enabled) {
        slotBreakdowns.push({
          slotId: slot.slotId,
          slotName: meta.name,
          primaryStatId: meta.primaryBattleParam,
          isManualOverride: false,
          baseValueLv0: 0,
          reinforcementCoeff: 1,
          enhancedBaseValue: 0,
          additionalParamTotal: 0,
          refinementAllocated: { 1: 0, 2: 0, 3: 0, 4: 0 },
          performancePoint: 0,
          holyAugment: { lv: 0, paramId: getHolyAugmentBonus(slot.slotId, 0).paramId, valueBp: 0 },
          darkAugment: { lv: 0, paramId: getDarkAugmentBonus(slot.slotId, 0).paramId, valueFlat: 0 },
          runeBonuses: { baseFlat: {}, battleFlat: {} },
          enhancementCost: { gold: 0, water: 0, elixir: 0 },
        });
        continue;
      }

      const { baseValueLv0, additionalTotal, resolvedLv } = lookupGearBaseStats(
        slot.slotId,
        slot.category,
        slot.rarity,
        slot.equipmentLv
      );
      const coeff = getReinforcementCoefficient(slot.enhancementLv);
      const enhancedBase = Math.floor(baseValueLv0 * coeff);
      const refAlloc = allocateRefinement(additionalTotal, slot.refinement);
      const pp =
        Math.floor(baseValueLv0 * meta.performanceFactor) +
        Math.floor(additionalTotal * 2.5);

      gearBaseBattleFlat[meta.primaryBattleParam] =
        (gearBaseBattleFlat[meta.primaryBattleParam] ?? 0) + enhancedBase;

      ([1, 2, 3, 4] as BaseParamId[]).forEach((bp) => {
        gearRefinementTotals[bp] += refAlloc[bp];
      });

      const holy = getHolyAugmentBonus(slot.slotId, slot.holyAugmentLv);
      holyAugmentBattlePctBp[holy.paramId] =
        (holyAugmentBattlePctBp[holy.paramId] ?? 0) + holy.valueBp;

      const dark = getDarkAugmentBonus(slot.slotId, slot.darkAugmentLv);
      darkAugmentBattleFlat[dark.paramId] =
        (darkAugmentBattleFlat[dark.paramId] ?? 0) + dark.valueFlat;

      const slotRuneBase: Partial<Record<BaseParamId, number>> = {};
      const slotRuneBattle: Partial<Record<BattleParamId, number>> = {};
      for (const socket of slot.runes) {
        if (!socket.categoryId || socket.lv < 1) continue;
        const runeDef = masterData.runes.find((r) => r.categoryId === socket.categoryId);
        if (!runeDef) continue;
        const val = runeDef.values[Math.min(15, Math.max(1, socket.lv)) - 1] ?? 0;
        if (runeDef.baseParam) {
          slotRuneBase[runeDef.baseParam] = (slotRuneBase[runeDef.baseParam] ?? 0) + val;
          runeBaseFlatTotals[runeDef.baseParam] += val;
        }
        if (runeDef.battleParam) {
          slotRuneBattle[runeDef.battleParam] =
            (slotRuneBattle[runeDef.battleParam] ?? 0) + val;
          runeBattleFlat[runeDef.battleParam] =
            (runeBattleFlat[runeDef.battleParam] ?? 0) + val;
        }
      }

      if (slot.category === 'series' || slot.category === 'exclusive') {
        const setId = resolveSetIdFromGear(slot.rarity, resolvedLv);
        if (setId) {
          setCounter[setId] = (setCounter[setId] ?? 0) + 1;
        }
      }

      const cost = getCumulativeEnhancementCost(slot.slotId, slot.enhancementLv);
      totalGold += cost.gold;
      totalWater += cost.water;
      totalElixir += cost.elixir;

      slotBreakdowns.push({
        slotId: slot.slotId,
        slotName: meta.name,
        primaryStatId: meta.primaryBattleParam,
        isManualOverride: false,
        baseValueLv0,
        reinforcementCoeff: coeff,
        enhancedBaseValue: enhancedBase,
        additionalParamTotal: additionalTotal,
        refinementAllocated: refAlloc,
        performancePoint: pp,
        holyAugment: { lv: slot.holyAugmentLv, paramId: holy.paramId, valueBp: holy.valueBp },
        darkAugment: { lv: slot.darkAugmentLv, paramId: dark.paramId, valueFlat: dark.valueFlat },
        runeBonuses: { baseFlat: slotRuneBase, battleFlat: slotRuneBattle },
        enhancementCost: cost,
      });
    }

    // Set bonuses
    const activeSets: ActiveSetBonusSummary[] = [];
    const setBaseFlat: Record<BaseParamId, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const setBasePctBp: Record<BaseParamId, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const setBattleFlat: Partial<Record<BattleParamId, number>> = {};
    const setBattlePctBp: Partial<Record<BattleParamId, number>> = {};

    for (const [sidStr, count] of Object.entries(setCounter)) {
      const setId = Number(sidStr);
      const setDef = masterData.sets.find((s) => s.id === setId);
      if (!setDef) continue;
      const activeTiers: ActiveSetBonusSummary['activeTiers'] = [];
      for (const ef of setDef.effects) {
        if (count < ef.count) continue;
        if (ef.base) {
          const bp = ef.base.BaseParameterType;
          if (ef.base.ChangeParameterType === 1) setBaseFlat[bp] += ef.base.Value;
          else setBasePctBp[bp] += ef.base.Value;
          activeTiers.push({
            requiredCount: ef.count,
            description: formatParamChangeText(true, bp, ef.base.ChangeParameterType, ef.base.Value),
            isBaseParam: true,
            paramId: bp,
            changeType: ef.base.ChangeParameterType,
            value: ef.base.Value,
          });
        }
        if (ef.battle) {
          const btp = ef.battle.BattleParameterType;
          if (ef.battle.ChangeParameterType === 1) {
            setBattleFlat[btp] = (setBattleFlat[btp] ?? 0) + ef.battle.Value;
          } else {
            setBattlePctBp[btp] = (setBattlePctBp[btp] ?? 0) + ef.battle.Value;
          }
          activeTiers.push({
            requiredCount: ef.count,
            description: formatParamChangeText(false, btp, ef.battle.ChangeParameterType, ef.battle.Value),
            isBaseParam: false,
            paramId: btp,
            changeType: ef.battle.ChangeParameterType,
            value: ef.battle.Value,
          });
        }
      }
      if (activeTiers.length > 0) {
        activeSets.push({
          setId,
          setName: setDef.name,
          rarityLabel: setDef.memo,
          equippedCount: count,
          activeTiers,
        });
      }
    }

    // Exclusive Weapon passive (if Weapon slot is enabled & exclusive)
    let exclusivePassiveSummary: FullCalculationResult['exclusivePassiveSummary'] = null;
    const weaponSlot = activeGear.find((s) => s.slotId === 1);
    if (weaponSlot?.enabled && weaponSlot.category === 'exclusive') {
      const preset = masterData.exclusivePresets.find(
        (p) => p.characterId === character.exclusiveCharacterId
      );
      if (preset && preset.tiers.length > 0) {
        const tier =
          preset.tiers[Math.min(preset.tiers.length - 1, Math.max(0, character.exclusiveTierIndex))];
        const effects: string[] = [];
        for (const b of tier.base) {
          if (b.ChangeParameterType === 1) setBaseFlat[b.BaseParameterType] += b.Value;
          else setBasePctBp[b.BaseParameterType] += b.Value;
          effects.push(formatParamChangeText(true, b.BaseParameterType, b.ChangeParameterType, b.Value));
        }
        for (const bt of tier.battle) {
          if (bt.ChangeParameterType === 1) {
            setBattleFlat[bt.BattleParameterType] = (setBattleFlat[bt.BattleParameterType] ?? 0) + bt.Value;
          } else {
            setBattlePctBp[bt.BattleParameterType] = (setBattlePctBp[bt.BattleParameterType] ?? 0) + bt.Value;
          }
          effects.push(formatParamChangeText(false, bt.BattleParameterType, bt.ChangeParameterType, bt.Value));
        }
        exclusivePassiveSummary = {
          characterName: preset.characterName,
          tierMemo: tier.memo,
          effects,
        };
      }
    }

    // Aggregate Base Parameters
    const baseParameters = ([1, 2, 3, 4] as BaseParamId[]).map((id) => {
      const charBase = character.baseParams[id] ?? 0;
      const gearRefinement = gearRefinementTotals[id];
      const gearRunes = runeBaseFlatTotals[id];
      const setAndExclusiveFlat = setBaseFlat[id];
      const pctMultiplierBp = setBasePctBp[id];
      const finalValue = Math.floor(
        (charBase + gearRefinement + gearRunes + setAndExclusiveFlat) * (1 + pctMultiplierBp / 10000)
      );
      return {
        id,
        label: BASE_PARAM_LABELS[id],
        charBase,
        gearRefinement,
        gearRunes,
        setAndExclusiveFlat,
        pctMultiplierBp,
        finalValue,
      };
    });

    const finalBaseMap: Record<BaseParamId, number> = {
      1: baseParameters[0].finalValue,
      2: baseParameters[1].finalValue,
      3: baseParameters[2].finalValue,
      4: baseParameters[3].finalValue,
    };
    const totalBaseParamSum = finalBaseMap[1] + finalBaseMap[2] + finalBaseMap[3] + finalBaseMap[4];

    // BaseParam -> BattleParam derived values
    const derivedBattle: Partial<Record<BattleParamId, number>> = {
      1: finalBaseMap[4] * 10, // HP += STA * 10
      2:
        character.job === 'Warrior'
          ? finalBaseMap[1]
          : character.job === 'Sniper'
          ? finalBaseMap[2]
          : finalBaseMap[3], // ATK += matching job stat
      3: finalBaseMap[1], // P. DEF += STR
      4: finalBaseMap[3], // M. DEF += MAG
      5: finalBaseMap[1] * 0.5, // ACC += STR / 2
      6: finalBaseMap[2] * 0.5, // EVD += DEX / 2
      7: finalBaseMap[2] * 0.5, // CRIT += DEX / 2
      8: finalBaseMap[4] * 0.5, // CRIT RES += STA / 2
      15: finalBaseMap[3] * 0.5, // Debuff ACC += MAG / 2
    };

    // Party element bonuses
    const partyInfos = getPartyElementBonusInfos(character.partyElementBonus);
    const partyFlat: Partial<Record<BattleParamId, number>> = {};
    const partyPctBp: Partial<Record<BattleParamId, number>> = {};
    for (const info of partyInfos) {
      if (info.ChangeParameterType === 1) {
        partyFlat[info.BattleParameterType] =
          (partyFlat[info.BattleParameterType] ?? 0) + info.Value;
      } else {
        partyPctBp[info.BattleParameterType] =
          (partyPctBp[info.BattleParameterType] ?? 0) + info.Value;
      }
    }

    // Build all 19 Battle Stats
    const battleStats: StatLineBreakdown[] = BATTLE_PARAM_ORDER.map((paramId) => {
      const meta = BATTLE_PARAM_META[paramId];
      const fromBaseParams = derivedBattle[paramId] ?? 0;
      const flatFromCharacter = character.baseBattleFlat[paramId] ?? 0;
      const flatFromGearBase = gearBaseBattleFlat[paramId] ?? 0;
      const flatFromDarkAugment = darkAugmentBattleFlat[paramId] ?? 0;
      const flatFromRunes = runeBattleFlat[paramId] ?? 0;
      const flatFromSetAndExclusive =
        (setBattleFlat[paramId] ?? 0) + (partyFlat[paramId] ?? 0);

      const pctBpFromCharacter = character.baseBattlePctBp[paramId] ?? 0;
      const pctBpFromHolyAugment = holyAugmentBattlePctBp[paramId] ?? 0;
      const pctBpFromSetAndExclusive = setBattlePctBp[paramId] ?? 0;
      const pctBpFromPartyElement = partyPctBp[paramId] ?? 0;

      const totalFlat =
        fromBaseParams +
        flatFromCharacter +
        flatFromGearBase +
        flatFromDarkAugment +
        flatFromRunes +
        flatFromSetAndExclusive;

      const totalPctBp =
        pctBpFromCharacter +
        pctBpFromHolyAugment +
        pctBpFromSetAndExclusive +
        pctBpFromPartyElement;

      let finalValue = 0;
      let cpContribution = 0;

      if (meta.isPercentStat) {
        // Basis points directly represent percentage points (e.g., 6000 bp = 60.0%)
        // Both ChangeType=1 (basis points) and HolyAugmentPct (basis points) accumulate directly
        const totalBp = totalFlat + totalPctBp;
        finalValue = totalBp / 100; // in % units, e.g., 60.0
        const weight = typeof meta.cpWeight === 'number' ? meta.cpWeight : 0;
        cpContribution = finalValue * weight;
      } else {
        finalValue = Math.floor(totalFlat * (1 + totalPctBp / 10000));
        if (meta.cpWeight === 'SPD') {
          cpContribution = finalValue * (totalBaseParamSum / 8000);
        } else {
          cpContribution = finalValue * meta.cpWeight;
        }
      }

      return {
        paramId,
        label: meta.label,
        isPercentStat: meta.isPercentStat,
        fromBaseParams,
        flatFromCharacter,
        flatFromGearBase,
        flatFromDarkAugment,
        flatFromRunes,
        flatFromSetAndExclusive,
        totalFlat,
        pctBpFromCharacter,
        pctBpFromHolyAugment,
        pctBpFromSetAndExclusive,
        pctBpFromPartyElement,
        totalPctBp,
        finalValue,
        cpWeightLabel: meta.cpWeightLabel,
        cpContribution,
      };
    });

    const totalCombatPower = Math.floor(
      battleStats.reduce((sum, s) => sum + s.cpContribution, 0)
    );
    const spdStat = battleStats.find((s) => s.paramId === 19)?.finalValue ?? 0;

    return {
      slotBreakdowns,
      activeSets,
      exclusivePassiveSummary,
      baseParameters,
      totalBaseParamSum,
      battleStats,
      totalCombatPower,
      spdStat,
      totalEnhancementCost: {
        gold: totalGold,
        water: totalWater,
        elixir: totalElixir,
      },
    };
  };

  const withGear = computePass(gearSlots);
  const nakedGear = gearSlots.map((s) => ({ ...s, enabled: false }));
  const withoutGear = computePass(nakedGear);

  return {
    slots: withGear.slotBreakdowns,
    activeSets: withGear.activeSets,
    exclusivePassiveSummary: withGear.exclusivePassiveSummary,
    baseParameters: withGear.baseParameters,
    totalBaseParamSum: withGear.totalBaseParamSum,
    battleStats: withGear.battleStats,
    combatPower: {
      totalWithGear: withGear.totalCombatPower,
      nakedWithoutGear: withoutGear.totalCombatPower,
      gearDelta: withGear.totalCombatPower - withoutGear.totalCombatPower,
      nakedSpdUsed: withoutGear.spdStat,
      finalSpdUsed: withGear.spdStat,
    },
    totalEnhancementCost: withGear.totalEnhancementCost,
  };
}
