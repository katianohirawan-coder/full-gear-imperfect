import potentialMapRaw from '../data/noGear/potentialMap.json';
import playerRankMapRaw from '../data/noGear/playerRankMap.json';
import srRaritiesRaw from '../data/noGear/srRarities.json';
import rarityTablesRaw from '../data/noGear/rarityTables.json';
import mementoCharactersRaw from '../data/noGear/mementoCharacters.json';

export type JobType = 'Warrior' | 'Sniper' | 'Sorcerer';
export type ElementId = 1 | 2 | 3 | 4 | 5 | 6;

export interface ElementInfo {
  id: ElementId;
  name: string;
  jpName: string;
}

export const ELEMENT_DEFINITIONS: Record<ElementId, ElementInfo> = {
  1: { id: 1, name: 'Azure', jpName: '藍 (Water)' },
  2: { id: 2, name: 'Crimson', jpName: '紅 (Fire)' },
  3: { id: 3, name: 'Emerald', jpName: '翠 (Wind)' },
  4: { id: 4, name: 'Amber', jpName: '黄 (Earth)' },
  5: { id: 5, name: 'Radiance', jpName: '天 (Light)' },
  6: { id: 6, name: 'Chaos', jpName: '冥 (Dark)' },
};

export interface CharacterInitialBattleParam {
  atk: number;
  hp: number;
  def: number;
  mDefRelax: number;
  pDefRelax: number;
  avoidance: number;
  hit: number;
  critical: number;
  critResist: number;
  speed: number;
  pmDefBreak: number;
  damageEnhance: number;
  defPen: number;
  damageReflect?: number;
  hpDrain?: number;
  critDmgEnhance?: number;
}

export interface CharacterEntry {
  id: number;
  nameJp: string;
  nameEn: string;
  job: JobType;
  elementType: ElementId;
  baseRarity: 'N' | 'R' | 'SR';
  muscle: number;
  energy: number;
  intelligence: number;
  health: number;
  gross: number;
  baseSpeed: number;
  initialBattleParam: CharacterInitialBattleParam;
}

export interface RarityEntry {
  label: string;
  m: number;
  b: number;
  rarityFlags: number;
}

export interface PlayerRankBonus {
  atk: number;
  hp: number;
  hpPct: number;
  atkPct: number;
  hit: number;
  crit: number;
  debuffHit?: number;
  defPen: number;
  evasion?: number;
  damageEnhance?: number;
  speed?: number;
  critDmgBoostPct?: number;
  counterPct?: number;
  hpDrainPct?: number;
  slots: number;
}

export const MAX_PLAYER_RANK = 1100;
export const CHARACTERS: CharacterEntry[] = mementoCharactersRaw as CharacterEntry[];
export const SR_RARITIES: RarityEntry[] = srRaritiesRaw as RarityEntry[];
export const RARITY_TABLES: Record<'N' | 'R' | 'SR', RarityEntry[]> =
  rarityTablesRaw as Record<'N' | 'R' | 'SR', RarityEntry[]>;

export function getRaritiesForCharacter(char: CharacterEntry): RarityEntry[] {
  const base = char.baseRarity || 'SR';
  return RARITY_TABLES[base] || RARITY_TABLES['SR'] || SR_RARITIES;
}

export const POTENTIAL_MAP: Record<string, number> = potentialMapRaw as Record<string, number>;
export const PLAYER_RANK_MAP: Record<string, PlayerRankBonus> =
  playerRankMapRaw as unknown as Record<string, PlayerRankBonus>;

export function getLevelBasePotential(level: number, subLevel = 0): number {
  const clampedLevel = Math.max(1, Math.min(1000, Math.floor(level)));
  const clampedSub = Math.max(0, Math.min(9, Math.floor(subLevel)));
  const keyWithSub = `${clampedLevel}.${clampedSub}`;
  if (POTENTIAL_MAP[keyWithSub] !== undefined) {
    return POTENTIAL_MAP[keyWithSub];
  }
  const keyLevel = `${clampedLevel}`;
  if (POTENTIAL_MAP[keyLevel] !== undefined) {
    return POTENTIAL_MAP[keyLevel];
  }
  const lastBase = POTENTIAL_MAP['1000.0'] || 16400000;
  return lastBase + (clampedLevel - 1000) * 16000;
}

export function getPlayerRankBonus(rank: number): PlayerRankBonus {
  const clampedRank = Math.max(1, Math.min(MAX_PLAYER_RANK, Math.floor(rank)));
  const found = PLAYER_RANK_MAP[String(clampedRank)];
  if (found) return found;
  return {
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
}
