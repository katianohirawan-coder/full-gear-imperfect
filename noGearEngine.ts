import {
  ParamModifier,
  UniversalArcanaModifiers,
  calculateArcanaModifiersForCharacter,
  createEmptyUniversalModifiers,
} from './arcanaCalculator';
import {
  CharacterEntry,
  RarityEntry,
  getLevelBasePotential,
  getPlayerRankBonus,
} from './memento';
import {
  BaseParamId,
  DefRatioMode,
  RoundingMethod,
  UnifiedCpRow,
} from './types';
import { ArcanaSelectionMap } from './arcana';

/**
 * LOCKED 3.1-no-gear Calculation Module
 *
 * Isolates all pure character, Rank, Arcana, and Combat Power calculations
 * from Gear / Augment / Rune / Set / Exclusive Weapon systems.
 * Do not inject Gear modifiers into this module.
 */

export const CP_RATES = {
  hp: 0.05,
  atk: 2.0,
  defExact: 7 / 3,
  defDecimal: 2.33,
  pmDefPen: 7.0,
  defPen: 7.0,
  damageEnhance: 7.0,
  pDef: 1.5,
  mDef: 1.5,
  hit: 1.0,
  evasion: 1.0,
  crit: 3.0,
  critRes: 3.0,
  critDmgBoost: 2000.0,
  pCritCut: 2000.0,
  mCritCut: 2000.0,
  debuffHit: 1.0,
  debuffRes: 1.0,
  counter: 1500.0,
  hpDrain: 1500.0,
} as const;

export const CP_ROW_META: {
  id: string;
  name: string;
  jpName: string;
  category: UnifiedCpRow['category'];
  isPct?: boolean;
  isSpeed?: boolean;
}[] = [
  { id: 'hp', name: 'HP (Hit Points)', jpName: 'HP', category: 'Survival' },
  { id: 'atk', name: 'Attack (ATK)', jpName: '攻撃力', category: 'Offense' },
  { id: 'def', name: 'Defense (DEF)', jpName: '防御力', category: 'Defense' },
  { id: 'pDef', name: 'Physical Defense (P.DEF)', jpName: '物理防御', category: 'Defense' },
  { id: 'mDef', name: 'Magic Defense (M.DEF)', jpName: '魔法防御', category: 'Defense' },
  { id: 'hit', name: 'Accuracy (ACC)', jpName: '命中', category: 'Utility' },
  { id: 'evasion', name: 'Evasion (EVD)', jpName: '回避', category: 'Survival' },
  { id: 'crit', name: 'Critical (CRIT)', jpName: 'クリティカル', category: 'Offense' },
  { id: 'critRes', name: 'Crit Resistance (CRIT RES)', jpName: 'クリ耐性', category: 'Survival' },
  { id: 'debuffHit', name: 'Debuff ACC', jpName: '弱体効果命中', category: 'Utility' },
  { id: 'debuffRes', name: 'Debuff RES', jpName: '弱体効果耐性', category: 'Survival' },
  { id: 'pmDefBreak', name: 'PM. DEF Break', jpName: '物魔防御貫通', category: 'Offense' },
  { id: 'defPen', name: 'DEF Break', jpName: '防御貫通', category: 'Offense' },
  { id: 'damageEnhance', name: 'Damage Enhance', jpName: 'ダメージ強化', category: 'Offense' },
  { id: 'critDmgBoost', name: 'CRIT DMG Boost', jpName: 'クリダメ強化', category: 'Offense', isPct: true },
  { id: 'pCritCut', name: 'P.CRIT Cut', jpName: '物クリ緩和', category: 'Defense', isPct: true },
  { id: 'mCritCut', name: 'M.CRIT Cut', jpName: '魔クリ緩和', category: 'Defense', isPct: true },
  { id: 'counter', name: 'Counter Attack', jpName: 'カウンタ', category: 'Special', isPct: true },
  { id: 'hpDrain', name: 'HP Drain', jpName: 'ドレイン', category: 'Special', isPct: true },
  { id: 'speedCoupling', name: 'Speed Coupling CP', jpName: 'スピード連動', category: 'Utility', isSpeed: true },
];

export interface NoGearConfig {
  character: CharacterEntry;
  rarity: RarityEntry;
  level: number;
  subLevel: number;
  mode: 'pure_base' | 'account_mirror';
  playerRank: number;
  arcanaSelections: ArcanaSelectionMap;
  manualModifiers: UniversalArcanaModifiers;
  baseOverride: {
    enabled: boolean;
    str: number;
    dex: number;
    mag: number;
    sta: number;
    baseSpeed: number;
  };
  roundingMethod: RoundingMethod;
  defRatioMode: DefRatioMode;
}

export interface NoGearPassResult {
  rawLevelBase: number;
  scaledTotal: number;
  str: number;
  dex: number;
  mag: number;
  sta: number;
  sumPotential: number;
  speed: number;
  vals: Record<string, number>;
  flatPools: Record<string, number>;
  pctTotals: Record<string, number>;
  cpItems: { id: string; cp: number; floorCp: number }[];
  totalCpFloat: number;
  totalCpFloor: number;
  totalCpFloorEach: number;
  totalCpRound: number;
  totalCpFloorEnd: number;
  activeCp: number;
  rawBaseMap: Record<BaseParamId, number>;
  addedCharMap: Record<BaseParamId, number>;
}

function mergeParamMod(a: ParamModifier, b: ParamModifier): ParamModifier {
  return {
    flat: (a.flat || 0) + (b.flat || 0),
    perLevel: (a.perLevel || 0) + (b.perLevel || 0),
    pct: (a.pct || 0) + (b.pct || 0),
  };
}

export function mergeModifiers(
  a: UniversalArcanaModifiers,
  b: UniversalArcanaModifiers
): UniversalArcanaModifiers {
  return {
    str: mergeParamMod(a.str, b.str),
    dex: mergeParamMod(a.dex, b.dex),
    mag: mergeParamMod(a.mag, b.mag),
    sta: mergeParamMod(a.sta, b.sta),
    hp: mergeParamMod(a.hp, b.hp),
    atk: mergeParamMod(a.atk, b.atk),
    def: mergeParamMod(a.def, b.def),
    pDef: mergeParamMod(a.pDef, b.pDef),
    mDef: mergeParamMod(a.mDef, b.mDef),
    hit: mergeParamMod(a.hit, b.hit),
    evasion: mergeParamMod(a.evasion, b.evasion),
    crit: mergeParamMod(a.crit, b.crit),
    critRes: mergeParamMod(a.critRes, b.critRes),
    debuffHit: mergeParamMod(a.debuffHit, b.debuffHit),
    debuffRes: mergeParamMod(a.debuffRes, b.debuffRes),
    defPen: mergeParamMod(a.defPen, b.defPen),
    pmDefBreak: mergeParamMod(a.pmDefBreak, b.pmDefBreak),
    damageEnhance: mergeParamMod(a.damageEnhance, b.damageEnhance),
    speed: mergeParamMod(a.speed, b.speed),
    critDmgBoostPct: (a.critDmgBoostPct || 0) + (b.critDmgBoostPct || 0),
    pCritCutPct: (a.pCritCutPct || 0) + (b.pCritCutPct || 0),
    mCritCutPct: (a.mCritCutPct || 0) + (b.mCritCutPct || 0),
    counterPct: (a.counterPct || 0) + (b.counterPct || 0),
    hpDrainPct: (a.hpDrainPct || 0) + (b.hpDrainPct || 0),
  };
}

export function evalParamMod(mod: ParamModifier, charLevel: number, baseValue = 0): number {
  const flat = mod.flat || 0;
  const fromLevel = (mod.perLevel || 0) * charLevel;
  const fromPct = baseValue > 0 ? (baseValue * (mod.pct || 0)) / 100 : 0;
  return flat + fromLevel + fromPct;
}

export function evalFlatMod(mod: ParamModifier, charLevel: number): number {
  return (mod.flat || 0) + (mod.perLevel || 0) * charLevel;
}

export function calculateNoGearPass(
  config: NoGearConfig,
  mergedMods: UniversalArcanaModifiers,
  modeOverride: 'pure_base' | 'account_mirror'
): NoGearPassResult {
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

  const str = rawStr + addedStr;
  const dex = rawDex + addedDex;
  const mag = rawMag + addedMag;
  const sta = rawSta + addedSta;
  const sumPotential = str + dex + mag + sta;

  const strExact = effRawStrExact + addedStrExact;
  const dexExact = effRawDexExact + addedDexExact;
  const magExact = effRawMagExact + addedMagExact;
  const staExact = effRawStaExact + addedStaExact;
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
  const spdPctTotal = modeOverride === 'account_mirror' ? mergedMods.speed.pct || 0 : 0;
  const speedPrePct = baseSpd + (rankBonus.speed || 0) + manualSpdFlat;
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

  const computeBattle = (
    derived: number,
    derivedExact: number,
    charInitVal: number,
    rankFlatVal: number,
    rankPctVal: number,
    mod: ParamModifier
  ) => {
    const arcFlat = modeOverride === 'account_mirror' ? evalFlatMod(mod, level) : 0;
    const arcPct = modeOverride === 'account_mirror' ? mod.pct || 0 : 0;
    const flatPool = derived + charInitVal + rankFlatVal + arcFlat;
    const pctTotal = rankPctVal + arcPct;
    const floored = Math.floor(flatPool * (1 + pctTotal / 100));
    const exact = (derivedExact + charInitVal + rankFlatVal + arcFlat) * (1 + pctTotal / 100);
    return { floored, exact, flatPool, pctTotal };
  };

  const hpRes = computeBattle(potHp, staExact * 10, init.hp, rankBonus.hp, rankBonus.hpPct || 0, mergedMods.hp);
  const atkRes = computeBattle(potMatchingAtk, potMatchingAtkExact, init.atk, rankBonus.atk, rankBonus.atkPct || 0, mergedMods.atk);
  const defRes = computeBattle(0, 0, init.def ?? 10, 0, 0, mergedMods.def);
  const pDefRes = computeBattle(potPDef, strExact, init.pDefRelax || 0, 0, 0, mergedMods.pDef);
  const mDefRes = computeBattle(potMDef, magExact, init.mDefRelax || 0, 0, 0, mergedMods.mDef);
  const hitRes = computeBattle(potHit, strExact * 0.5, init.hit || 0, rankBonus.hit || 0, 0, mergedMods.hit);
  const evaRes = computeBattle(potEva, dexExact * 0.5, init.avoidance || 0, rankBonus.evasion || 0, 0, mergedMods.evasion);
  const critRes = computeBattle(potCrit, dexExact * 0.5, init.critical || 0, rankBonus.crit || 0, 0, mergedMods.crit);
  const cResRes = computeBattle(potCritRes, staExact * 0.5, init.critResist || 0, 0, 0, mergedMods.critRes);
  const debHitRes = computeBattle(potDebuffHit, magExact * 0.5, 0, rankBonus.debuffHit || 0, 0, mergedMods.debuffHit);
  const debResRes = computeBattle(0, 0, 0, 0, 0, mergedMods.debuffRes);
  const pmBreakRes = computeBattle(0, 0, init.pmDefBreak || 0, 0, 0, mergedMods.pmDefBreak);
  const defPenRes = computeBattle(0, 0, init.defPen || 0, rankBonus.defPen || 0, 0, mergedMods.defPen);
  const dmgEnhRes = computeBattle(0, 0, init.damageEnhance || 0, rankBonus.damageEnhance || 0, 0, mergedMods.damageEnhance);

  const pctDirect = (initPct: number, rankPct: number, modPct: number) => {
    const base = modeOverride === 'account_mirror' ? modPct + rankPct : 0;
    return initPct + base;
  };

  const finalCritDmgBoostPct = pctDirect(
    init.critDmgEnhance ? init.critDmgEnhance / 100 : 0,
    rankBonus.critDmgBoostPct || 0,
    mergedMods.critDmgBoostPct || 0
  );
  const finalPCritCutPct = pctDirect(0, 0, mergedMods.pCritCutPct || 0);
  const finalMCritCutPct = pctDirect(0, 0, mergedMods.mCritCutPct || 0);
  const finalCounterPct = pctDirect(
    init.damageReflect ? init.damageReflect / 100 : 0,
    rankBonus.counterPct || 0,
    mergedMods.counterPct || 0
  );
  const finalHpDrainPct = pctDirect(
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
    rawBaseMap: { 1: rawStr, 2: rawDex, 3: rawMag, 4: rawSta },
    addedCharMap: { 1: addedStr, 2: addedDex, 3: addedMag, 4: addedSta },
  };
}

export function calculatePureNoGearSnapshot(config: NoGearConfig) {
  const { modifiers, activeCount, applicableCount } = calculateArcanaModifiersForCharacter(
    config.character,
    config.arcanaSelections,
    config.level
  );
  const mergedMods = mergeModifiers(modifiers, config.manualModifiers);
  const pure = calculateNoGearPass(config, createEmptyUniversalModifiers(), 'pure_base');
  const account = calculateNoGearPass(config, mergedMods, config.mode);
  return { pure, account, activeCount, applicableCount };
}
