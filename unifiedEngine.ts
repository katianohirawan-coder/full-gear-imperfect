import {
  ParamModifier,
  UniversalArcanaModifiers,
  calculateArcanaModifiersForCharacter,
  createEmptyUniversalModifiers,
} from './arcanaCalculator';
import {
  CP_RATES,
  CP_ROW_META,
  NoGearPassResult,
  calculateNoGearPass,
  evalFlatMod,
  evalParamMod,
  mergeModifiers,
} from './noGearEngine';
import {
  SLOT_META,
  allocateRefinement,
  formatParamChangeText,
  getCumulativeEnhancementCost,
  getDarkAugmentBonus,
  getHolyAugmentBonus,
  getPartyElementBonusInfos,
  getReinforcementCoefficient,
  lookupGearBaseStats,
  masterData,
  resolveSetIdFromGear,
} from './gearCalculator';
import { getLevelBasePotential, getPlayerRankBonus } from './memento';
import {
  ActiveSetBonusSummary,
  BaseParamId,
  BattleParamId,
  GearSlotConfig,
  RarityFlag,
  SlotStatBreakdown,
  UnifiedCpRow,
  UnifiedEngineConfig,
  UnifiedEngineResult,
} from './types';

export { CP_RATES };

function resolveAutoExclusiveTierIndex(rarity: RarityFlag, equipmentLv: number, tierCount: number): number {
  if (tierCount <= 1) return 0;
  let idx = 0;
  if (rarity >= 512) idx = 5;
  else if (rarity >= 256) idx = 4;
  else if (equipmentLv >= 240) idx = 3;
  else if (equipmentLv >= 220) idx = 2;
  else if (equipmentLv >= 200) idx = 1;
  else idx = 0;
  return Math.min(tierCount - 1, idx);
}

interface GearAggregation {
  slots: SlotStatBreakdown[];
  activeSets: ActiveSetBonusSummary[];
  exclusivePassiveSummary: UnifiedEngineResult['exclusivePassiveSummary'];
  gearRefinement: Record<BaseParamId, number>;
  gearBaseRunes: Record<BaseParamId, number>;
  setBaseFlat: Record<BaseParamId, number>;
  setBasePctBp: Record<BaseParamId, number>;
  gearBaseBattleFlat: Partial<Record<BattleParamId, number>>;
  darkAugmentFlat: Partial<Record<BattleParamId, number>>;
  battleRunesFlat: Partial<Record<BattleParamId, number>>;
  setAndExclBattleFlat: Partial<Record<BattleParamId, number>>;
  holyAugmentPctBp: Partial<Record<BattleParamId, number>>;
  setAndExclBattlePctBp: Partial<Record<BattleParamId, number>>;
  partyFlat: Partial<Record<BattleParamId, number>>;
  partyPctBp: Partial<Record<BattleParamId, number>>;
  totalCost: { gold: number; water: number; elixir: number };
}

function aggregateGear(
  config: UnifiedEngineConfig,
  includeGear: boolean
): GearAggregation {
  const gearRefinement: Record<BaseParamId, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const gearBaseRunes: Record<BaseParamId, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const setBaseFlat: Record<BaseParamId, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const setBasePctBp: Record<BaseParamId, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const gearBaseBattleFlat: Partial<Record<BattleParamId, number>> = {};
  const darkAugmentFlat: Partial<Record<BattleParamId, number>> = {};
  const battleRunesFlat: Partial<Record<BattleParamId, number>> = {};
  const setAndExclBattleFlat: Partial<Record<BattleParamId, number>> = {};
  const holyAugmentPctBp: Partial<Record<BattleParamId, number>> = {};
  const setAndExclBattlePctBp: Partial<Record<BattleParamId, number>> = {};
  const partyFlat: Partial<Record<BattleParamId, number>> = {};
  const partyPctBp: Partial<Record<BattleParamId, number>> = {};

  const slots: SlotStatBreakdown[] = [];
  const setCounter: Record<number, number> = {};
  let totalGold = 0;
  let totalWater = 0;
  let totalElixir = 0;

  for (const slot of config.gearSlots) {
    const meta = SLOT_META[slot.slotId];
    if (!includeGear || !slot.enabled) {
      slots.push({
        slotId: slot.slotId,
        slotName: meta.name,
        primaryStatId: meta.primaryBattleParam,
        isManualOverride: Boolean(slot.manualOverride?.enabled),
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
    const isOverride = Boolean(slot.manualOverride?.enabled);

    const enhancedBase = isOverride
      ? Math.max(0, Math.floor(slot.manualOverride!.enhancedBaseValue))
      : Math.floor(baseValueLv0 * coeff);

    const isFlatRefinement =
      !isOverride &&
      slot.refinement.mode === 'flat' &&
      Boolean(slot.refinement.flatValues);

    const refAlloc: Record<BaseParamId, number> = isOverride
      ? {
          1: Math.max(0, Math.floor(slot.manualOverride!.refinementStr)),
          2: Math.max(0, Math.floor(slot.manualOverride!.refinementDex)),
          3: Math.max(0, Math.floor(slot.manualOverride!.refinementMag)),
          4: Math.max(0, Math.floor(slot.manualOverride!.refinementSta)),
        }
      : isFlatRefinement
      ? {
          1: Math.max(0, Math.floor(slot.refinement.flatValues!.str || 0)),
          2: Math.max(0, Math.floor(slot.refinement.flatValues!.dex || 0)),
          3: Math.max(0, Math.floor(slot.refinement.flatValues!.mag || 0)),
          4: Math.max(0, Math.floor(slot.refinement.flatValues!.sta || 0)),
        }
      : allocateRefinement(additionalTotal, slot.refinement);

    const effectiveAddTotal = isOverride
      ? refAlloc[1] + refAlloc[2] + refAlloc[3] + refAlloc[4]
      : additionalTotal;

    const pp =
      Math.floor(baseValueLv0 * meta.performanceFactor) +
      Math.floor(effectiveAddTotal * 2.5);

    gearBaseBattleFlat[meta.primaryBattleParam] =
      (gearBaseBattleFlat[meta.primaryBattleParam] ?? 0) + enhancedBase;

    ([1, 2, 3, 4] as BaseParamId[]).forEach((bp) => {
      gearRefinement[bp] += refAlloc[bp];
    });

    const masterHoly = getHolyAugmentBonus(slot.slotId, slot.holyAugmentLv);
    const holyBp = isOverride
      ? Math.round((slot.manualOverride!.holyAugmentPct || 0) * 100)
      : masterHoly.valueBp;
    holyAugmentPctBp[masterHoly.paramId] =
      (holyAugmentPctBp[masterHoly.paramId] ?? 0) + holyBp;

    const masterDark = getDarkAugmentBonus(slot.slotId, slot.darkAugmentLv);
    const darkFlat = isOverride
      ? Math.floor(slot.manualOverride!.darkAugmentFlat || 0)
      : masterDark.valueFlat;
    darkAugmentFlat[masterDark.paramId] =
      (darkAugmentFlat[masterDark.paramId] ?? 0) + darkFlat;

    const slotRuneBase: Partial<Record<BaseParamId, number>> = {};
    const slotRuneBattle: Partial<Record<BattleParamId, number>> = {};
    for (const socket of slot.runes) {
      if (!socket.categoryId || socket.lv < 1) continue;
      const runeDef = masterData.runes.find((r) => r.categoryId === socket.categoryId);
      if (!runeDef) continue;
      const val = runeDef.values[Math.min(15, Math.max(1, socket.lv)) - 1] ?? 0;
      if (runeDef.baseParam) {
        slotRuneBase[runeDef.baseParam] = (slotRuneBase[runeDef.baseParam] ?? 0) + val;
        gearBaseRunes[runeDef.baseParam] += val;
      }
      if (runeDef.battleParam) {
        slotRuneBattle[runeDef.battleParam] =
          (slotRuneBattle[runeDef.battleParam] ?? 0) + val;
        battleRunesFlat[runeDef.battleParam] =
          (battleRunesFlat[runeDef.battleParam] ?? 0) + val;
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

    slots.push({
      slotId: slot.slotId,
      slotName: meta.name,
      primaryStatId: meta.primaryBattleParam,
      isManualOverride: isOverride,
      baseValueLv0,
      reinforcementCoeff: coeff,
      enhancedBaseValue: enhancedBase,
      additionalParamTotal: effectiveAddTotal,
      refinementAllocated: refAlloc,
      performancePoint: pp,
      holyAugment: { lv: slot.holyAugmentLv, paramId: masterHoly.paramId, valueBp: holyBp },
      darkAugment: { lv: slot.darkAugmentLv, paramId: masterDark.paramId, valueFlat: darkFlat },
      runeBonuses: { baseFlat: slotRuneBase, battleFlat: slotRuneBattle },
      enhancementCost: cost,
    });
  }

  const activeSets: ActiveSetBonusSummary[] = [];
  if (includeGear) {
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
            setAndExclBattleFlat[btp] = (setAndExclBattleFlat[btp] ?? 0) + ef.battle.Value;
          } else {
            setAndExclBattlePctBp[btp] = (setAndExclBattlePctBp[btp] ?? 0) + ef.battle.Value;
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
  }

  let exclusivePassiveSummary: UnifiedEngineResult['exclusivePassiveSummary'] = null;
  const weaponSlot = config.gearSlots.find((s) => s.slotId === 1);
  if (includeGear && weaponSlot?.enabled && weaponSlot.category === 'exclusive') {
    const preset =
      masterData.exclusivePresets.find((p) => p.characterId === config.character.id) ??
      masterData.exclusivePresets.find(
        (p) => p.characterName.toLowerCase() === config.character.nameEn.toLowerCase()
      ) ??
      null;
    if (preset && preset.tiers.length > 0) {
      const idx =
        config.exclusiveTierIndex >= 0
          ? Math.min(preset.tiers.length - 1, config.exclusiveTierIndex)
          : resolveAutoExclusiveTierIndex(
              weaponSlot.rarity,
              weaponSlot.equipmentLv,
              preset.tiers.length
            );
      const tier = preset.tiers[idx];
      const effects: string[] = [];
      for (const b of tier.base) {
        if (b.ChangeParameterType === 1) setBaseFlat[b.BaseParameterType] += b.Value;
        else setBasePctBp[b.BaseParameterType] += b.Value;
        effects.push(formatParamChangeText(true, b.BaseParameterType, b.ChangeParameterType, b.Value));
      }
      for (const bt of tier.battle) {
        if (bt.ChangeParameterType === 1) {
          setAndExclBattleFlat[bt.BattleParameterType] =
            (setAndExclBattleFlat[bt.BattleParameterType] ?? 0) + bt.Value;
        } else {
          setAndExclBattlePctBp[bt.BattleParameterType] =
            (setAndExclBattlePctBp[bt.BattleParameterType] ?? 0) + bt.Value;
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

  if (includeGear && config.partyElementBonus !== 'none') {
    const partyInfos = getPartyElementBonusInfos(config.partyElementBonus);
    for (const info of partyInfos) {
      if (info.ChangeParameterType === 1) {
        partyFlat[info.BattleParameterType] =
          (partyFlat[info.BattleParameterType] ?? 0) + info.Value;
      } else {
        partyPctBp[info.BattleParameterType] =
          (partyPctBp[info.BattleParameterType] ?? 0) + info.Value;
      }
    }
  }

  return {
    slots,
    activeSets,
    exclusivePassiveSummary,
    gearRefinement,
    gearBaseRunes,
    setBaseFlat,
    setBasePctBp,
    gearBaseBattleFlat,
    darkAugmentFlat,
    battleRunesFlat,
    setAndExclBattleFlat,
    holyAugmentPctBp,
    setAndExclBattlePctBp,
    partyFlat,
    partyPctBp,
    totalCost: { gold: totalGold, water: totalWater, elixir: totalElixir },
  };
}

interface WithGearPassResult extends NoGearPassResult {
  gearAgg: GearAggregation;
}

function runWithGearPass(
  config: UnifiedEngineConfig,
  mergedMods: UniversalArcanaModifiers,
  modeOverride: 'pure_base' | 'account_mirror'
): WithGearPassResult {
  const { character, rarity, level, subLevel, playerRank, baseOverride, roundingMethod, defRatioMode } =
    config;

  const clampedSub = Math.min(9, Math.max(0, Math.floor(subLevel)));
  const rawLevelBase = getLevelBasePotential(level, clampedSub);
  const scaledTotalExact = rawLevelBase * rarity.m + rarity.b;
  const scaledTotal = Math.floor(scaledTotalExact);

  const gross = character.gross || 340;
  const rawStrExact = (scaledTotalExact * character.muscle) / gross;
  const rawDexExact = (scaledTotalExact * character.energy) / gross;
  const rawMagExact = (scaledTotalExact * character.intelligence) / gross;
  const rawStaExact = (scaledTotalExact * character.health) / gross;

  const rawStr = baseOverride.enabled ? baseOverride.str : Math.floor((scaledTotal * character.muscle) / gross);
  const rawDex = baseOverride.enabled ? baseOverride.dex : Math.floor((scaledTotal * character.energy) / gross);
  const rawMag = baseOverride.enabled ? baseOverride.mag : Math.floor((scaledTotal * character.intelligence) / gross);
  const rawSta = baseOverride.enabled ? baseOverride.sta : Math.floor((scaledTotal * character.health) / gross);

  const effRawStrExact = baseOverride.enabled ? baseOverride.str : rawStrExact;
  const effRawDexExact = baseOverride.enabled ? baseOverride.dex : rawDexExact;
  const effRawMagExact = baseOverride.enabled ? baseOverride.mag : rawMagExact;
  const effRawStaExact = baseOverride.enabled ? baseOverride.sta : rawStaExact;

  const addedStr =
    modeOverride === 'account_mirror' ? Math.floor(evalParamMod(mergedMods.str, level, rawStr)) : 0;
  const addedDex =
    modeOverride === 'account_mirror' ? Math.floor(evalParamMod(mergedMods.dex, level, rawDex)) : 0;
  const addedMag =
    modeOverride === 'account_mirror' ? Math.floor(evalParamMod(mergedMods.mag, level, rawMag)) : 0;
  const addedSta =
    modeOverride === 'account_mirror' ? Math.floor(evalParamMod(mergedMods.sta, level, rawSta)) : 0;

  const addedStrExact =
    modeOverride === 'account_mirror' ? evalParamMod(mergedMods.str, level, effRawStrExact) : 0;
  const addedDexExact =
    modeOverride === 'account_mirror' ? evalParamMod(mergedMods.dex, level, effRawDexExact) : 0;
  const addedMagExact =
    modeOverride === 'account_mirror' ? evalParamMod(mergedMods.mag, level, effRawMagExact) : 0;
  const addedStaExact =
    modeOverride === 'account_mirror' ? evalParamMod(mergedMods.sta, level, effRawStaExact) : 0;

  const gearAgg = aggregateGear(config, true);

  const computeBaseParam = (
    rawVal: number,
    addedVal: number,
    bpId: BaseParamId
  ) => {
    const pre =
      rawVal +
      addedVal +
      gearAgg.gearRefinement[bpId] +
      gearAgg.gearBaseRunes[bpId] +
      gearAgg.setBaseFlat[bpId];
    return Math.floor(pre * (1 + gearAgg.setBasePctBp[bpId] / 10000));
  };

  const computeBaseParamExact = (
    rawValExact: number,
    addedValExact: number,
    bpId: BaseParamId
  ) => {
    const pre =
      rawValExact +
      addedValExact +
      gearAgg.gearRefinement[bpId] +
      gearAgg.gearBaseRunes[bpId] +
      gearAgg.setBaseFlat[bpId];
    return pre * (1 + gearAgg.setBasePctBp[bpId] / 10000);
  };

  const str = computeBaseParam(rawStr, addedStr, 1);
  const dex = computeBaseParam(rawDex, addedDex, 2);
  const mag = computeBaseParam(rawMag, addedMag, 3);
  const sta = computeBaseParam(rawSta, addedSta, 4);
  const sumPotential = str + dex + mag + sta;

  const strExact = computeBaseParamExact(effRawStrExact, addedStrExact, 1);
  const dexExact = computeBaseParamExact(effRawDexExact, addedDexExact, 2);
  const magExact = computeBaseParamExact(effRawMagExact, addedMagExact, 3);
  const staExact = computeBaseParamExact(effRawStaExact, addedStaExact, 4);
  const sumPotentialExact = strExact + dexExact + magExact + staExact;

  const init = character.initialBattleParam || {
    atk: 0,
    hp: 0,
    def: 10,
    mDefRelax: 0,
    pDefRelax: 0,
    avoidance: 0,
    hit: 0,
    critical: 0,
    critResist: 0,
    speed: character.baseSpeed || 2894,
    pmDefBreak: 0,
    damageEnhance: 0,
    defPen: 0,
  };

  const rankBonus =
    modeOverride === 'account_mirror'
      ? getPlayerRankBonus(playerRank)
      : {
          atk: 0,
          hp: 0,
          hpPct: 0,
          atkPct: 0,
          hit: 0,
          crit: 0,
          debuffHit: 0,
          defPen: 0,
          evasion: 0,
          damageEnhance: 0,
          speed: 0,
          critDmgBoostPct: 0,
          counterPct: 0,
          hpDrainPct: 0,
          slots: 0,
        };

  const baseSpd = baseOverride.enabled ? baseOverride.baseSpeed : character.baseSpeed || 2894;
  const manualSpdFlat = modeOverride === 'account_mirror' ? evalFlatMod(mergedMods.speed, level) : 0;
  const gearSpdFlat =
    (gearAgg.battleRunesFlat[19] ?? 0) +
    (gearAgg.setAndExclBattleFlat[19] ?? 0) +
    (gearAgg.partyFlat[19] ?? 0);
  const spdPctTotal =
    (modeOverride === 'account_mirror' ? mergedMods.speed.pct || 0 : 0) +
    ((gearAgg.setAndExclBattlePctBp[19] ?? 0) + (gearAgg.partyPctBp[19] ?? 0)) / 100;
  const speedPrePct = baseSpd + (rankBonus.speed || 0) + manualSpdFlat + gearSpdFlat;
  const speed = Math.floor(speedPrePct * (1 + spdPctTotal / 100));
  const speedExact = speedPrePct * (1 + spdPctTotal / 100);

  const potHp = sta * 10;
  const potPDef = str;
  const potMDef = mag;
  const potHit = str * 0.5;
  const potEva = dex * 0.5;
  const potCrit = dex * 0.5;
  const potCritRes = sta * 0.5;
  const potDebuffHit = mag * 0.5;

  const potMatchingAtk =
    character.job === 'Warrior' ? str : character.job === 'Sniper' ? dex : mag;
  const potMatchingAtkExact =
    character.job === 'Warrior' ? strExact : character.job === 'Sniper' ? dexExact : magExact;

  const gearBattleFlat = (id: BattleParamId) =>
    (gearAgg.gearBaseBattleFlat[id] ?? 0) +
    (gearAgg.darkAugmentFlat[id] ?? 0) +
    (gearAgg.battleRunesFlat[id] ?? 0) +
    (gearAgg.setAndExclBattleFlat[id] ?? 0);

  const gearBattlePct = (id: BattleParamId) =>
    ((gearAgg.holyAugmentPctBp[id] ?? 0) + (gearAgg.setAndExclBattlePctBp[id] ?? 0)) / 100;

  const partyFlatFor = (id: BattleParamId) => gearAgg.partyFlat[id] ?? 0;
  const partyPctFor = (id: BattleParamId) => (gearAgg.partyPctBp[id] ?? 0) / 100;

  const computeBattle = (
    id: BattleParamId,
    derived: number,
    derivedExact: number,
    charInitVal: number,
    rankFlatVal: number,
    rankPctVal: number,
    mod: ParamModifier
  ) => {
    const gFlat = gearBattleFlat(id);
    const gPct = gearBattlePct(id);
    const pFlat = partyFlatFor(id);
    const pPct = partyPctFor(id);
    const arcFlat = modeOverride === 'account_mirror' ? evalFlatMod(mod, level) : 0;
    const arcPct = modeOverride === 'account_mirror' ? mod.pct || 0 : 0;
    // Per wazu_019 (プレイヤーランク n939527f0c94e): Rank flat ATK is added at the end
    // after percentage multipliers, whereas Rank flat HP stays inside the flat pool.
    const isRankAddedAfterPct = id === 2;
    const flatPool =
      derived + charInitVal + (isRankAddedAfterPct ? 0 : rankFlatVal) + arcFlat + gFlat;
    const pctTotal = rankPctVal + arcPct + gPct;
    const soloFloored =
      Math.floor(flatPool * (1 + pctTotal / 100)) + (isRankAddedAfterPct ? rankFlatVal : 0);
    const floored =
      pPct > 0 || pFlat > 0
        ? Math.floor(soloFloored * (1 + pPct / 100)) + pFlat
        : soloFloored;
    const soloExact =
      (derivedExact + charInitVal + (isRankAddedAfterPct ? 0 : rankFlatVal) + arcFlat + gFlat) *
        (1 + pctTotal / 100) +
      (isRankAddedAfterPct ? rankFlatVal : 0);
    const exact =
      pPct > 0 || pFlat > 0 ? soloExact * (1 + pPct / 100) + pFlat : soloExact;
    return { floored, exact, flatPool, pctTotal };
  };

  const hpRes = computeBattle(1, potHp, staExact * 10, init.hp, rankBonus.hp, rankBonus.hpPct || 0, mergedMods.hp);
  const atkRes = computeBattle(2, potMatchingAtk, potMatchingAtkExact, init.atk, rankBonus.atk, rankBonus.atkPct || 0, mergedMods.atk);
  const defRes = computeBattle(13, 0, 0, init.def ?? 10, 0, 0, mergedMods.def);
  const pDefRes = computeBattle(3, potPDef, strExact, init.pDefRelax || 0, 0, 0, mergedMods.pDef);
  const mDefRes = computeBattle(4, potMDef, magExact, init.mDefRelax || 0, 0, 0, mergedMods.mDef);
  const hitRes = computeBattle(5, potHit, strExact * 0.5, init.hit || 0, rankBonus.hit || 0, 0, mergedMods.hit);
  const evaRes = computeBattle(6, potEva, dexExact * 0.5, init.avoidance || 0, rankBonus.evasion || 0, 0, mergedMods.evasion);
  const critRes = computeBattle(7, potCrit, dexExact * 0.5, init.critical || 0, rankBonus.crit || 0, 0, mergedMods.crit);
  const cResRes = computeBattle(8, potCritRes, staExact * 0.5, init.critResist || 0, 0, 0, mergedMods.critRes);
  const debHitRes = computeBattle(15, potDebuffHit, magExact * 0.5, 0, rankBonus.debuffHit || 0, 0, mergedMods.debuffHit);
  const debResRes = computeBattle(16, 0, 0, 0, 0, 0, mergedMods.debuffRes);
  const pmBreakRes = computeBattle(14, 0, 0, init.pmDefBreak || 0, 0, 0, mergedMods.pmDefBreak);
  const defPenRes = computeBattle(12, 0, 0, init.defPen || 0, rankBonus.defPen || 0, 0, mergedMods.defPen);
  const dmgEnhRes = computeBattle(20, 0, 0, init.damageEnhance || 0, rankBonus.damageEnhance || 0, 0, mergedMods.damageEnhance);

  // Percentage-direct battle stats (in % units: e.g. 60 = 60%)
  const pctDirect = (id: BattleParamId, initPct: number, rankPct: number, modPct: number) => {
    const base = modeOverride === 'account_mirror' ? modPct + rankPct : 0;
    return (
      initPct +
      base +
      (gearBattleFlat(id) + partyFlatFor(id)) / 100 +
      gearBattlePct(id) +
      partyPctFor(id)
    );
  };

  const finalCritDmgBoostPct = pctDirect(
    9,
    init.critDmgEnhance ? init.critDmgEnhance / 100 : 0,
    rankBonus.critDmgBoostPct || 0,
    mergedMods.critDmgBoostPct || 0
  );
  const finalPCritCutPct = pctDirect(10, 0, 0, mergedMods.pCritCutPct || 0);
  const finalMCritCutPct = pctDirect(11, 0, 0, mergedMods.mCritCutPct || 0);
  const finalCounterPct = pctDirect(
    17,
    init.damageReflect ? init.damageReflect / 100 : 0,
    rankBonus.counterPct || 0,
    mergedMods.counterPct || 0
  );
  const finalHpDrainPct = pctDirect(
    18,
    init.hpDrain ? init.hpDrain / 100 : 0,
    rankBonus.hpDrainPct || 0,
    mergedMods.hpDrainPct || 0
  );

  const defRate = defRatioMode === 'screenshot_decimal' ? CP_RATES.defDecimal : CP_RATES.defExact;
  const speedMultiplier = speed / 8000;
  const speedCp = sumPotential * speedMultiplier;

  const rawRows = [
    { id: 'hp', val: hpRes.floored, ex: hpRes.exact, rate: CP_RATES.hp },
    { id: 'atk', val: atkRes.floored, ex: atkRes.exact, rate: CP_RATES.atk },
    { id: 'def', val: defRes.floored, ex: defRes.exact, rate: defRate },
    { id: 'pDef', val: pDefRes.floored, ex: pDefRes.exact, rate: CP_RATES.pDef },
    { id: 'mDef', val: mDefRes.floored, ex: mDefRes.exact, rate: CP_RATES.mDef },
    { id: 'hit', val: hitRes.floored, ex: hitRes.exact, rate: CP_RATES.hit },
    { id: 'evasion', val: evaRes.floored, ex: evaRes.exact, rate: CP_RATES.evasion },
    { id: 'crit', val: critRes.floored, ex: critRes.exact, rate: CP_RATES.crit },
    { id: 'critRes', val: cResRes.floored, ex: cResRes.exact, rate: CP_RATES.critRes },
    { id: 'debuffHit', val: debHitRes.floored, ex: debHitRes.exact, rate: CP_RATES.debuffHit },
    { id: 'debuffRes', val: debResRes.floored, ex: debResRes.exact, rate: CP_RATES.debuffRes },
    { id: 'pmDefBreak', val: pmBreakRes.floored, ex: pmBreakRes.exact, rate: CP_RATES.pmDefPen },
    { id: 'defPen', val: defPenRes.floored, ex: defPenRes.exact, rate: CP_RATES.defPen },
    { id: 'damageEnhance', val: dmgEnhRes.floored, ex: dmgEnhRes.exact, rate: CP_RATES.damageEnhance },
    { id: 'critDmgBoost', val: finalCritDmgBoostPct, ex: finalCritDmgBoostPct, rate: CP_RATES.critDmgBoost },
    { id: 'pCritCut', val: finalPCritCutPct, ex: finalPCritCutPct, rate: CP_RATES.pCritCut },
    { id: 'mCritCut', val: finalMCritCutPct, ex: finalMCritCutPct, rate: CP_RATES.mCritCut },
    { id: 'counter', val: finalCounterPct, ex: finalCounterPct, rate: CP_RATES.counter },
    { id: 'hpDrain', val: finalHpDrainPct, ex: finalHpDrainPct, rate: CP_RATES.hpDrain },
    { id: 'speedCoupling', val: speed, ex: speedExact, rate: speedMultiplier },
  ];

  const cpItems = rawRows.map((r) => {
    const cp = r.id === 'speedCoupling' ? speedCp : r.val * r.rate;
    return { id: r.id, cp, floorCp: Math.floor(cp) };
  });

  const totalCpFloat = cpItems.reduce((acc, i) => acc + i.cp, 0);
  const totalCpFloor = Math.floor(totalCpFloat);
  const totalCpFloorEach = cpItems.reduce((acc, i) => acc + i.floorCp, 0);
  const totalCpRound = Math.round(totalCpFloat);

  const exactTotalCpFloatEnd = rawRows.reduce((acc, r) => {
    if (r.id === 'speedCoupling') return acc + sumPotentialExact * (r.ex / 8000);
    return acc + r.ex * r.rate;
  }, 0);
  const totalCpFloorEnd = Math.floor(exactTotalCpFloatEnd);

  let activeCp = totalCpFloor;
  if (roundingMethod === 'floor_each') activeCp = totalCpFloorEach;
  else if (roundingMethod === 'round_grand') activeCp = totalCpRound;
  else if (roundingMethod === 'floor_end') activeCp = totalCpFloorEnd;

  const vals: Record<string, number> = {};
  rawRows.forEach((r) => {
    vals[r.id] = r.val;
  });

  const flatPools: Record<string, number> = {
    hp: hpRes.flatPool,
    atk: atkRes.flatPool,
    def: defRes.flatPool,
    pDef: pDefRes.flatPool,
    mDef: mDefRes.flatPool,
    hit: hitRes.flatPool,
    evasion: evaRes.flatPool,
    crit: critRes.flatPool,
    critRes: cResRes.flatPool,
    debuffHit: debHitRes.flatPool,
    debuffRes: debResRes.flatPool,
    pmDefBreak: pmBreakRes.flatPool,
    defPen: defPenRes.flatPool,
    damageEnhance: dmgEnhRes.flatPool,
    speedCoupling: speedPrePct,
  };

  const pctTotals: Record<string, number> = {
    hp: hpRes.pctTotal,
    atk: atkRes.pctTotal,
    def: defRes.pctTotal,
    pDef: pDefRes.pctTotal,
    mDef: mDefRes.pctTotal,
    hit: hitRes.pctTotal,
    evasion: evaRes.pctTotal,
    crit: critRes.pctTotal,
    critRes: cResRes.pctTotal,
    debuffHit: debHitRes.pctTotal,
    debuffRes: debResRes.pctTotal,
    pmDefBreak: pmBreakRes.pctTotal,
    defPen: defPenRes.pctTotal,
    damageEnhance: dmgEnhRes.pctTotal,
    speedCoupling: spdPctTotal,
  };

  return {
    rawLevelBase,
    scaledTotal,
    str,
    dex,
    mag,
    sta,
    sumPotential,
    speed,
    vals,
    flatPools,
    pctTotals,
    cpItems,
    totalCpFloat,
    totalCpFloor,
    totalCpFloorEach,
    totalCpRound,
    totalCpFloorEnd,
    activeCp,
    gearAgg,
    rawBaseMap: { 1: rawStr, 2: rawDex, 3: rawMag, 4: rawSta },
    addedCharMap: { 1: addedStr, 2: addedDex, 3: addedMag, 4: addedSta },
  };
}

export function calculateUnifiedStats(config: UnifiedEngineConfig): UnifiedEngineResult {
  const { modifiers: arcanaMods, activeCount, applicableCount } =
    calculateArcanaModifiersForCharacter(config.character, config.arcanaSelections, config.level);

  const mergedMods = mergeModifiers(arcanaMods, config.manualModifiers);
  const emptyMods = createEmptyUniversalModifiers();

  // Pure 3.1-no-gear calculations run strictly inside locked noGearEngine.ts
  const purePass = calculateNoGearPass(config, emptyMods, 'pure_base');
  const noGearPass = calculateNoGearPass(config, mergedMods, config.mode);

  const hasAnyEnabledGear = config.gearSlots.some((s) => s.enabled);
  const withGearPass: WithGearPassResult =
    !hasAnyEnabledGear && config.partyElementBonus === 'none'
      ? { ...noGearPass, gearAgg: aggregateGear(config, false) }
      : runWithGearPass(config, mergedMods, config.mode);

  const defRate = config.defRatioMode === 'screenshot_decimal' ? CP_RATES.defDecimal : CP_RATES.defExact;

  const rateLookup: Record<string, { rate: number; label: string }> = {
    hp: { rate: CP_RATES.hp, label: '× 0.05' },
    atk: { rate: CP_RATES.atk, label: '× 2.0' },
    def: { rate: defRate, label: config.defRatioMode === 'screenshot_decimal' ? '× 2.33' : '× 7/3' },
    pDef: { rate: CP_RATES.pDef, label: '× 1.5' },
    mDef: { rate: CP_RATES.mDef, label: '× 1.5' },
    hit: { rate: CP_RATES.hit, label: '× 1.0' },
    evasion: { rate: CP_RATES.evasion, label: '× 1.0' },
    crit: { rate: CP_RATES.crit, label: '× 3.0' },
    critRes: { rate: CP_RATES.critRes, label: '× 3.0' },
    debuffHit: { rate: CP_RATES.debuffHit, label: '× 1.0' },
    debuffRes: { rate: CP_RATES.debuffRes, label: '× 1.0' },
    pmDefBreak: { rate: CP_RATES.pmDefPen, label: '× 7.0' },
    defPen: { rate: CP_RATES.defPen, label: '× 7.0' },
    damageEnhance: { rate: CP_RATES.damageEnhance, label: '× 7.0' },
    critDmgBoost: { rate: CP_RATES.critDmgBoost, label: '× 2,000 / %' },
    pCritCut: { rate: CP_RATES.pCritCut, label: '× 2,000 / %' },
    mCritCut: { rate: CP_RATES.mCritCut, label: '× 2,000 / %' },
    counter: { rate: CP_RATES.counter, label: '× 1,500 / %' },
    hpDrain: { rate: CP_RATES.hpDrain, label: '× 1,500 / %' },
    speedCoupling: {
      rate: withGearPass.speed / 8000,
      label: `Pot × (${withGearPass.speed}/8000)`,
    },
  };

  const cpBreakdown: UnifiedCpRow[] = CP_ROW_META.map((meta, idx) => {
    const ngVal = noGearPass.vals[meta.id] ?? 0;
    const wgVal = withGearPass.vals[meta.id] ?? 0;
    const ngCp = noGearPass.cpItems[idx]?.cp ?? 0;
    const wgCp = withGearPass.cpItems[idx]?.cp ?? 0;
    const rl = rateLookup[meta.id];
    return {
      id: meta.id,
      name: meta.name,
      jpName: meta.jpName,
      category: meta.category,
      isPct: meta.isPct,
      isSpeed: meta.isSpeed,
      withoutGearValue: ngVal,
      finalValue: wgVal,
      deltaValue: wgVal - ngVal,
      flatPoolWithGear: withGearPass.flatPools[meta.id] ?? wgVal,
      pctTotalWithGear: withGearPass.pctTotals[meta.id] ?? 0,
      rate: rl.rate,
      rateLabel: rl.label,
      withoutGearCp: ngCp,
      finalCp: wgCp,
      deltaCp: wgCp - ngCp,
    };
  });

  const baseParams = (
    [
      [1, 'STR', noGearPass.str, withGearPass.str],
      [2, 'DEX', noGearPass.dex, withGearPass.dex],
      [3, 'MAG', noGearPass.mag, withGearPass.mag],
      [4, 'STA', noGearPass.sta, withGearPass.sta],
    ] as [BaseParamId, string, number, number][]
  ).map(([id, label, ngFinal, wgFinal]) => ({
    id,
    label,
    rawChar: withGearPass.rawBaseMap[id],
    arcanaAndManualAdded: withGearPass.addedCharMap[id],
    gearRefinement: withGearPass.gearAgg.gearRefinement[id],
    gearBaseRunes: withGearPass.gearAgg.gearBaseRunes[id],
    setAndExclusiveFlat: withGearPass.gearAgg.setBaseFlat[id],
    setAndExclusivePctBp: withGearPass.gearAgg.setBasePctBp[id],
    withoutGearFinal: ngFinal,
    withGearFinal: wgFinal,
  }));

  return {
    rawLevelBase: withGearPass.rawLevelBase,
    scaledTotal: withGearPass.scaledTotal,
    arcanaActiveCount: activeCount,
    arcanaApplicableCount: applicableCount,
    baseParams,
    sumPotentialWithoutGear: noGearPass.sumPotential,
    sumPotentialWithGear: withGearPass.sumPotential,
    speedWithoutGear: noGearPass.speed,
    speedWithGear: withGearPass.speed,
    slots: withGearPass.gearAgg.slots,
    activeSets: withGearPass.gearAgg.activeSets,
    exclusivePassiveSummary: withGearPass.gearAgg.exclusivePassiveSummary,
    cpBreakdown,
    combatPower: {
      pureBaseCp: purePass.activeCp,
      withoutGearCp: noGearPass.activeCp,
      withGearCp: withGearPass.activeCp,
      gearDeltaCp: withGearPass.activeCp - noGearPass.activeCp,
      totalCpFloat: withGearPass.totalCpFloat,
      totalCpFloor: withGearPass.totalCpFloor,
      totalCpFloorEach: withGearPass.totalCpFloorEach,
      totalCpRound: withGearPass.totalCpRound,
      totalCpFloorEnd: withGearPass.totalCpFloorEnd,
    },
    totalEnhancementCost: withGearPass.gearAgg.totalCost,
  };
}
