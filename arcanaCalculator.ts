import arcanaListRaw from '../data/noGear/arcanaList.json';
import { ArcanaItem, ArcanaSelectionMap } from './arcana';
import { CharacterEntry } from './memento';

export interface ParamModifier {
  flat: number;
  perLevel: number;
  pct: number;
}

export const createEmptyModifier = (): ParamModifier => ({
  flat: 0,
  perLevel: 0,
  pct: 0,
});

export interface UniversalArcanaModifiers {
  str: ParamModifier;
  dex: ParamModifier;
  mag: ParamModifier;
  sta: ParamModifier;
  hp: ParamModifier;
  atk: ParamModifier;
  def: ParamModifier;
  pDef: ParamModifier;
  mDef: ParamModifier;
  hit: ParamModifier;
  evasion: ParamModifier;
  crit: ParamModifier;
  critRes: ParamModifier;
  debuffHit: ParamModifier;
  debuffRes: ParamModifier;
  defPen: ParamModifier;
  pmDefBreak: ParamModifier;
  damageEnhance: ParamModifier;
  speed: ParamModifier;
  critDmgBoostPct: number;
  pCritCutPct: number;
  mCritCutPct: number;
  counterPct: number;
  hpDrainPct: number;
}

export const createEmptyUniversalModifiers = (): UniversalArcanaModifiers => ({
  str: createEmptyModifier(),
  dex: createEmptyModifier(),
  mag: createEmptyModifier(),
  sta: createEmptyModifier(),
  hp: createEmptyModifier(),
  atk: createEmptyModifier(),
  def: createEmptyModifier(),
  pDef: createEmptyModifier(),
  mDef: createEmptyModifier(),
  hit: createEmptyModifier(),
  evasion: createEmptyModifier(),
  crit: createEmptyModifier(),
  critRes: createEmptyModifier(),
  debuffHit: createEmptyModifier(),
  debuffRes: createEmptyModifier(),
  defPen: createEmptyModifier(),
  pmDefBreak: createEmptyModifier(),
  damageEnhance: createEmptyModifier(),
  speed: createEmptyModifier(),
  critDmgBoostPct: 0,
  pCritCutPct: 0,
  mCritCutPct: 0,
  counterPct: 0,
  hpDrainPct: 0,
});

export const ARCANA_CATALOG: ArcanaItem[] = arcanaListRaw as unknown as ArcanaItem[];

export function isCharacterInArcanaGroup(
  arcana: ArcanaItem,
  character: CharacterEntry
): boolean {
  return (
    arcana.characterIds.includes(character.id) ||
    arcana.characters.some((c) => c.nameEn.toLowerCase() === character.nameEn.toLowerCase())
  );
}

export function calculateArcanaModifiersForCharacter(
  character: CharacterEntry,
  arcanaSelections: ArcanaSelectionMap,
  _characterLevel: number
): {
  modifiers: UniversalArcanaModifiers;
  activeCount: number;
  applicableCount: number;
} {
  const result = createEmptyUniversalModifiers();
  let activeCount = 0;
  let applicableCount = 0;

  for (const arcana of ARCANA_CATALOG) {
    const sel = arcanaSelections[arcana.id];
    if (!sel || !sel.active) continue;
    activeCount++;
    const tierData = arcana.tiers[sel.tier];
    if (!tierData) continue;

    const isGlobal = tierData.target === 'all';
    const isCharInGroup = isCharacterInArcanaGroup(arcana, character);
    if (!isGlobal && !isCharInGroup) continue;

    applicableCount++;
    for (const b of tierData.bonuses) {
      const { param: p, type: t, value: v } = b;
      if (p === 'critDmgBoost') {
        result.critDmgBoostPct += v;
      } else if (p === 'pCritCut') {
        result.pCritCutPct += v;
      } else if (p === 'mCritCut') {
        result.mCritCutPct += v;
      } else if (p === 'counter') {
        result.counterPct += v;
      } else if (p === 'hpDrain') {
        result.hpDrainPct += v;
      } else if (p in result) {
        const modKey = p as keyof UniversalArcanaModifiers;
        const targetMod = result[modKey];
        if (targetMod && typeof targetMod === 'object') {
          if (t === 'flat') targetMod.flat += v;
          else if (t === 'perLevel') targetMod.perLevel += v;
          else if (t === 'pct') targetMod.pct += v;
        }
      }
    }
  }

  return { modifiers: result, activeCount, applicableCount };
}
