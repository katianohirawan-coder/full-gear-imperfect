import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Search } from 'lucide-react';
import {
  ALL_ARCANA_TIERS,
  ARCANA_TIER_LABELS,
  ArcanaSelectionMap,
  ArcanaTierKey,
} from '../engine/arcana';
import {
  ARCANA_CATALOG,
  UniversalArcanaModifiers,
  createEmptyUniversalModifiers,
  isCharacterInArcanaGroup,
} from '../engine/arcanaCalculator';
import {
  BASE_PARAM_LABELS,
  RARITY_META,
  SLOT_META,
  allocateRefinement,
  getAvailableEquipmentLevels,
  lookupGearBaseStats,
  masterData,
} from '../engine/gearCalculator';
import {
  CHARACTERS,
  ELEMENT_DEFINITIONS,
  ElementId,
  MAX_PLAYER_RANK,
  getPlayerRankBonus,
  getRaritiesForCharacter,
} from '../engine/memento';
import { PRESET_LOADOUTS } from '../data/researchCatalog';
import {
  BaseParamId,
  DefRatioMode,
  GearCategory,
  GearSlotConfig,
  GearSlotId,
  JobType,
  PartyElementBonusType,
  RarityFlag,
  RefinementFlatValues,
  RoundingMethod,
  UnifiedEngineConfig,
  UnifiedEngineResult,
} from '../engine/types';

interface GearSandboxViewProps {
  config: UnifiedEngineConfig;
  onChangeConfig: (next: UnifiedEngineConfig) => void;
  result: UnifiedEngineResult;
}

const JOB_TO_MAIN_PARAM: Record<JobType, BaseParamId> = {
  Warrior: 1,
  Sniper: 2,
  Sorcerer: 3,
};

const PARTY_BONUS_OPTIONS: { value: PartyElementBonusType; label: string }[] = [
  { value: 'none', label: 'Tanpa Bonus Party (Stat 1 Karakter)' },
  { value: 'regular_3', label: 'Regular 3 Sama (+10% HP/ATK)' },
  { value: 'regular_3_2', label: 'Regular 3+2 (+15% HP/ATK)' },
  { value: 'regular_4', label: 'Regular 4 Sama (+20% HP, +15% ATK)' },
  { value: 'regular_5', label: 'Regular 5 Sama (+25% HP/ATK)' },
  { value: 'chaos_1', label: 'Chaos 1 (+25% DEF)' },
  { value: 'chaos_2', label: 'Chaos 2 (+DEF, +5% Drain)' },
  { value: 'chaos_3', label: 'Chaos 3 (+DEF, Drain, +1k Break)' },
  { value: 'chaos_4', label: 'Chaos 4 (+DEF, Drain, Break, +10% Counter)' },
  { value: 'chaos_5', label: 'Chaos 5 (+Full Chaos + 30% CritDmg)' },
];

const ROUNDING_OPTIONS: { value: RoundingMethod; label: string }[] = [
  { value: 'floor_grand', label: 'Floor Grand Total (Default 3.1)' },
  { value: 'floor_each', label: 'Floor Per Row' },
  { value: 'round_grand', label: 'Round Grand Total' },
  { value: 'floor_end', label: 'Float Precision Floor End' },
];

const MANUAL_MODIFIER_ROWS: {
  key: Exclude<
    keyof UniversalArcanaModifiers,
    'critDmgBoostPct' | 'pCritCutPct' | 'mCritCutPct' | 'counterPct' | 'hpDrainPct'
  >;
  label: string;
}[] = [
  { key: 'str', label: 'STR' },
  { key: 'dex', label: 'DEX' },
  { key: 'mag', label: 'MAG' },
  { key: 'sta', label: 'STA' },
  { key: 'hp', label: 'HP' },
  { key: 'atk', label: 'ATK' },
  { key: 'def', label: 'DEF' },
  { key: 'pDef', label: 'P.DEF' },
  { key: 'mDef', label: 'M.DEF' },
  { key: 'hit', label: 'ACC' },
  { key: 'evasion', label: 'EVD' },
  { key: 'crit', label: 'CRIT' },
  { key: 'critRes', label: 'CRIT RES' },
  { key: 'debuffHit', label: 'Debuff ACC' },
  { key: 'debuffRes', label: 'Debuff RES' },
  { key: 'defPen', label: 'DEF Break' },
  { key: 'pmDefBreak', label: 'PM. DEF Break' },
  { key: 'damageEnhance', label: 'Damage Enhance' },
  { key: 'speed', label: 'SPD' },
];

const PCT_MODIFIER_FIELDS: {
  key: 'critDmgBoostPct' | 'pCritCutPct' | 'mCritCutPct' | 'counterPct' | 'hpDrainPct';
  label: string;
}[] = [
  { key: 'critDmgBoostPct', label: 'CRIT DMG Boost (%)' },
  { key: 'pCritCutPct', label: 'P.CRIT Cut (%)' },
  { key: 'mCritCutPct', label: 'M.CRIT Cut (%)' },
  { key: 'counterPct', label: 'Counter (%)' },
  { key: 'hpDrainPct', label: 'HP Drain (%)' },
];

export function GearSandboxView({ config, onChangeConfig, result }: GearSandboxViewProps) {
  const [configTab, setConfigTab] = useState<'char' | 'arcana' | 'manual'>('char');
  const [expandedSlot, setExpandedSlot] = useState<GearSlotId>(1);
  const [breakdownTab, setBreakdownTab] = useState<'cp' | 'base' | 'sets'>('cp');
  const [charSearch, setCharSearch] = useState('');
  const [elementFilter, setElementFilter] = useState<ElementId | 'all'>('all');
  const [arcanaSearch, setArcanaSearch] = useState('');
  const [bulkGearLv, setBulkGearLv] = useState<number>(300);

  const availableRarities = useMemo(
    () => getRaritiesForCharacter(config.character),
    [config.character]
  );

  const filteredCharacters = useMemo(() => {
    const q = charSearch.trim().toLowerCase();
    return CHARACTERS.filter((c) => {
      if (elementFilter !== 'all' && c.elementType !== elementFilter) return false;
      if (!q) return true;
      return (
        c.nameEn.toLowerCase().includes(q) ||
        c.nameJp.toLowerCase().includes(q) ||
        c.job.toLowerCase().includes(q)
      );
    });
  }, [charSearch, elementFilter]);

  const filteredArcanas = useMemo(() => {
    const q = arcanaSearch.trim().toLowerCase();
    return ARCANA_CATALOG.filter((a) => {
      if (!q) return true;
      return (
        a.nameEn.toLowerCase().includes(q) ||
        a.characters.some((c) => c.nameEn.toLowerCase().includes(q))
      );
    });
  }, [arcanaSearch]);

  const rankBonus = useMemo(() => getPlayerRankBonus(config.playerRank), [config.playerRank]);

  const exclusiveCharPreset =
    masterData.exclusivePresets.find((p) => p.characterId === config.character.id) ??
    masterData.exclusivePresets.find(
      (p) => p.characterName.toLowerCase() === config.character.nameEn.toLowerCase()
    ) ??
    null;

  const updateConfig = (patch: Partial<UnifiedEngineConfig>) => {
    onChangeConfig({ ...config, ...patch });
  };

  const selectCharacter = (nextChar: typeof config.character) => {
    const rars = getRaritiesForCharacter(nextChar);
    const matchingRar = rars.find((r) => r.label === config.rarity.label) ?? rars[0];
    updateConfig({
      character: nextChar,
      rarity: matchingRar,
      baseOverride: config.baseOverride.enabled
        ? config.baseOverride
        : { ...config.baseOverride, baseSpeed: nextChar.baseSpeed },
    });
  };

  const updateSlot = (slotId: GearSlotId, patch: Partial<GearSlotConfig>) => {
    updateConfig({
      gearSlots: config.gearSlots.map((s) => (s.slotId === slotId ? { ...s, ...patch } : s)),
    });
  };

  const applyPreset = (presetId: string) => {
    const found = PRESET_LOADOUTS.find((p) => p.id === presetId);
    if (!found) return;
    updateConfig({
      ...(presetId === 'empty-naked' ? { partyElementBonus: 'none' as PartyElementBonusType } : {}),
      gearSlots: found.slots.map((s) => ({
        ...s,
        runes: [...s.runes] as GearSlotConfig['runes'],
      })),
    });
  };

  const applyBulkGearLevel = (targetLv: number, syncEnhancement: boolean) => {
    updateConfig({
      gearSlots: config.gearSlots.map((s) => {
        const valid = getAvailableEquipmentLevels(s.category, s.rarity);
        const resolvedLv = valid.includes(targetLv)
          ? targetLv
          : valid.reduce((prev, cur) => (cur <= targetLv ? cur : prev), valid[0] ?? targetLv);
        return {
          ...s,
          equipmentLv: resolvedLv,
          enhancementLv: syncEnhancement ? Math.min(1000, resolvedLv) : s.enhancementLv,
        };
      }),
    });
  };

  const applyRefinementPreset = (slotId: GearSlotId, modePreset: 'max60' | 'even25') => {
    const main = JOB_TO_MAIN_PARAM[config.character.job];
    const slot = config.gearSlots.find((s) => s.slotId === slotId);
    const nextRatio =
      modePreset === 'even25'
        ? { strPct: 25, dexPct: 25, magPct: 25, staPct: 25 }
        : {
            strPct: main === 1 ? 60 : 5,
            dexPct: main === 2 ? 60 : 5,
            magPct: main === 3 ? 60 : 5,
            staPct: 30,
          };

    if (slot?.refinement.mode === 'flat') {
      const { additionalTotal } = lookupGearBaseStats(
        slot.slotId,
        slot.category,
        slot.rarity,
        slot.equipmentLv
      );
      const alloc = allocateRefinement(additionalTotal, nextRatio);
      updateSlot(slotId, {
        refinement: {
          ...nextRatio,
          mode: 'flat',
          flatValues: { str: alloc[1], dex: alloc[2], mag: alloc[3], sta: alloc[4] },
        },
      });
      return;
    }

    updateSlot(slotId, {
      refinement: {
        ...nextRatio,
        mode: slot?.refinement.mode ?? 'pct',
        flatValues: slot?.refinement.flatValues,
      },
    });
  };

  const toggleRefinementMode = (
    slot: GearSlotConfig,
    nextMode: 'pct' | 'flat',
    currentAllocated: Record<BaseParamId, number>
  ) => {
    if (nextMode === 'flat') {
      const existing = slot.refinement.flatValues;
      updateSlot(slot.slotId, {
        refinement: {
          ...slot.refinement,
          mode: 'flat',
          flatValues: existing ?? {
            str: currentAllocated[1],
            dex: currentAllocated[2],
            mag: currentAllocated[3],
            sta: currentAllocated[4],
          },
        },
      });
      return;
    }
    updateSlot(slot.slotId, {
      refinement: {
        ...slot.refinement,
        mode: 'pct',
      },
    });
  };

  const toggleSlotManualOverride = (slot: GearSlotConfig, enabled: boolean) => {
    const breakdown = result.slots.find((s) => s.slotId === slot.slotId);
    if (!enabled) {
      updateSlot(slot.slotId, {
        manualOverride: slot.manualOverride
          ? { ...slot.manualOverride, enabled: false }
          : undefined,
      });
      return;
    }
    updateSlot(slot.slotId, {
      manualOverride: {
        enabled: true,
        enhancedBaseValue: slot.manualOverride?.enhancedBaseValue ?? breakdown?.enhancedBaseValue ?? 0,
        refinementStr:
          slot.manualOverride?.refinementStr ?? breakdown?.refinementAllocated[1] ?? 0,
        refinementDex:
          slot.manualOverride?.refinementDex ?? breakdown?.refinementAllocated[2] ?? 0,
        refinementMag:
          slot.manualOverride?.refinementMag ?? breakdown?.refinementAllocated[3] ?? 0,
        refinementSta:
          slot.manualOverride?.refinementSta ?? breakdown?.refinementAllocated[4] ?? 0,
        holyAugmentPct:
          slot.manualOverride?.holyAugmentPct ?? (breakdown ? breakdown.holyAugment.valueBp / 100 : 0),
        darkAugmentFlat:
          slot.manualOverride?.darkAugmentFlat ?? breakdown?.darkAugment.valueFlat ?? 0,
      },
    });
  };

  const syncManualOverrideFromMaster = (slot: GearSlotConfig) => {
    const { baseValueLv0, additionalTotal } = lookupGearBaseStats(
      slot.slotId,
      slot.category,
      slot.rarity,
      slot.equipmentLv
    );
    const coeff =
      masterData.reinforcementCoefficients[
        Math.max(0, Math.min(1000, Math.floor(slot.enhancementLv)))
      ] ?? 1.0;
    const alloc = allocateRefinement(additionalTotal, slot.refinement);
    const holyRow =
      masterData.holyAugment[Math.max(0, Math.min(40, Math.floor(slot.holyAugmentLv)))] ??
      masterData.holyAugment[0];
    const darkRow =
      masterData.darkAugment[Math.max(0, Math.min(40, Math.floor(slot.darkAugmentLv)))] ??
      masterData.darkAugment[0];

    const holyBpMap: Record<GearSlotId, number> = {
      1: holyRow.weaponAtkPct,
      2: holyRow.subAccPct,
      3: holyRow.gauntletCritDmgPct,
      4: holyRow.helmetPCritCutPct,
      5: holyRow.armorMCritCutPct,
      6: holyRow.shoesHpDrainPct,
    };
    const darkFlatMap: Record<GearSlotId, number> = {
      1: darkRow.weaponAtk,
      2: darkRow.subPDef,
      3: darkRow.gauntletMDef,
      4: darkRow.helmetCrit,
      5: darkRow.armorDefBreak,
      6: darkRow.shoesHp,
    };

    updateSlot(slot.slotId, {
      manualOverride: {
        enabled: true,
        enhancedBaseValue: Math.floor(baseValueLv0 * coeff),
        refinementStr:
          slot.refinement.mode === 'flat' && slot.refinement.flatValues
            ? slot.refinement.flatValues.str
            : alloc[1],
        refinementDex:
          slot.refinement.mode === 'flat' && slot.refinement.flatValues
            ? slot.refinement.flatValues.dex
            : alloc[2],
        refinementMag:
          slot.refinement.mode === 'flat' && slot.refinement.flatValues
            ? slot.refinement.flatValues.mag
            : alloc[3],
        refinementSta:
          slot.refinement.mode === 'flat' && slot.refinement.flatValues
            ? slot.refinement.flatValues.sta
            : alloc[4],
        holyAugmentPct: holyBpMap[slot.slotId] / 100,
        darkAugmentFlat: darkFlatMap[slot.slotId],
      },
    });
  };

  const deltaPct =
    result.combatPower.withGearCp > 0
      ? ((result.combatPower.gearDeltaCp / result.combatPower.withGearCp) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-6">
      {/* Header + Presets */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 xl:flex-row xl:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Integrasi 3.1-no-gear</span>
            <span aria-hidden="true">·</span>
            <span>Master Gear 6-Slot</span>
            <span aria-hidden="true">·</span>
            <span>Full Editable Sandbox</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Sandbox Karakter, Gear & Combat Power
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PRESET_LOADOUTS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {p.id === 'empty-naked' && <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total CP (Karakter + Gear)</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {result.combatPower.withGearCp.toLocaleString('en-US')}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            Final SPD {result.speedWithGear.toLocaleString('en-US')} · Pot{' '}
            {result.sumPotentialWithGear.toLocaleString('en-US')}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Baseline 3.1-no-gear (Terkunci)</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-800 tabular-nums">
            {result.combatPower.withoutGearCp.toLocaleString('en-US')}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            SPD {result.speedWithoutGear.toLocaleString('en-US')} · Pot{' '}
            {result.sumPotentialWithoutGear.toLocaleString('en-US')}
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-5">
          <div className="text-xs font-medium text-amber-800">Kontribusi Gear (+Delta CP)</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-amber-700 tabular-nums">
            +{result.combatPower.gearDeltaCp.toLocaleString('en-US')}
          </div>
          <div className="mt-1 text-xs text-amber-800/80 font-mono tabular-nums">
            {deltaPct}% dari total · +Pot{' '}
            {(result.sumPotentialWithGear - result.sumPotentialWithoutGear).toLocaleString('en-US')}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Pure Base & Biaya Enhancement</div>
          <div className="mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
            {result.combatPower.pureBaseCp.toLocaleString('en-US')} CP
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {result.totalEnhancementCost.elixir.toLocaleString('en-US')} Elixir ·{' '}
            {(result.totalEnhancementCost.gold / 1_000_000).toFixed(1)}M Gold
          </div>
        </div>
      </section>

      {/* Character, Rank, Arcana & Full Manual Editor */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {config.character.nameEn} ({config.character.nameJp}) · {config.rarity.label} · Lv{' '}
              {config.level}.{config.subLevel} · Rank {config.playerRank}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Job {config.character.job} · Elemen{' '}
              {ELEMENT_DEFINITIONS[config.character.elementType]?.name} · Arcana Aktif{' '}
              {result.arcanaApplicableCount}/{result.arcanaActiveCount}
              {config.baseOverride.enabled ? ' · Base Override Aktif' : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 shrink-0">
            {(
              [
                ['char', 'Karakter, Rank & Presisi'],
                ['arcana', `Arcana Manager (${result.arcanaActiveCount})`],
                ['manual', 'Full Manual Editor'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setConfigTab(id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  configTab === id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Sub-tab 1: Character, Rank & Precision */}
        {configTab === 'char' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
              <div className="lg:col-span-2 space-y-1.5">
                <label className="block text-xs font-medium text-slate-600">
                  Filter & Pilih Karakter ({filteredCharacters.length})
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={charSearch}
                      onChange={(e) => setCharSearch(e.target.value)}
                      placeholder="Cari nama/job..."
                      className="w-full rounded-lg border border-slate-200 pl-8 pr-2.5 py-1.5 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </div>
                  <select
                    value={elementFilter}
                    onChange={(e) =>
                      setElementFilter(
                        e.target.value === 'all' ? 'all' : (Number(e.target.value) as ElementId)
                      )
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-sky-600 focus:outline-none"
                  >
                    <option value="all">Semua Elemen</option>
                    {Object.values(ELEMENT_DEFINITIONS).map((el) => (
                      <option key={el.id} value={el.id}>
                        {el.name}
                      </option>
                    ))}
                  </select>
                </div>
                <select
                  value={config.character.id}
                  onChange={(e) => {
                    const nextChar = CHARACTERS.find((c) => c.id === Number(e.target.value));
                    if (nextChar) selectCharacter(nextChar);
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  {!filteredCharacters.some((c) => c.id === config.character.id) && (
                    <option value={config.character.id} disabled>
                      {config.character.nameEn} (Aktif · pilih hasil filter)
                    </option>
                  )}
                  {filteredCharacters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameEn} ({c.job} · {ELEMENT_DEFINITIONS[c.elementType]?.name})
                    </option>
                  ))}
                </select>
                {(charSearch.trim().length > 0 || elementFilter !== 'all') &&
                  filteredCharacters.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1 max-h-24 overflow-y-auto">
                      {filteredCharacters.slice(0, 18).map((c) => {
                        const isSelected = c.id === config.character.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => selectCharacter(c)}
                            className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              isSelected
                                ? 'border-sky-600 bg-sky-50 text-sky-800'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {c.nameEn}
                          </button>
                        );
                      })}
                    </div>
                  )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Rarity Karakter
                </label>
                <select
                  value={config.rarity.label}
                  onChange={(e) => {
                    const nextRar =
                      availableRarities.find((r) => r.label === e.target.value) ??
                      availableRarities[0];
                    updateConfig({ rarity: nextRar });
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  {availableRarities.map((r) => (
                    <option key={r.label} value={r.label}>
                      {r.label} (m={r.m})
                    </option>
                  ))}
                </select>
                <div className="mt-1.5 text-[11px] font-mono text-slate-500 tabular-nums">
                  RawLvBase: {result.rawLevelBase.toLocaleString('en-US')}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Level (1–1000) & Sub (.0–.9)
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={config.level}
                    onChange={(e) =>
                      updateConfig({
                        level: Math.max(1, Math.min(1000, Number(e.target.value) || 1)),
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-sky-600 focus:outline-none"
                  />
                  <select
                    value={config.subLevel}
                    onChange={(e) => updateConfig({ subLevel: Number(e.target.value) })}
                    className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-sky-600 focus:outline-none"
                  >
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => (
                      <option key={s} value={s}>
                        .{s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mt-1.5 text-[11px] font-mono text-slate-500 tabular-nums">
                  Scaled: {result.scaledTotal.toLocaleString('en-US')}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Player Rank (1–{MAX_PLAYER_RANK})
                </label>
                <input
                  type="number"
                  min={1}
                  max={MAX_PLAYER_RANK}
                  value={config.playerRank}
                  onChange={(e) =>
                    updateConfig({
                      playerRank: Math.max(
                        1,
                        Math.min(MAX_PLAYER_RANK, Number(e.target.value) || 1)
                      ),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-sky-600 focus:outline-none"
                />
                <div className="mt-1.5 text-[11px] font-mono text-slate-500 tabular-nums">
                  +{rankBonus.atk.toLocaleString('en-US')} ATK · +{rankBonus.atkPct}% ATK
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Mode Kalkulasi Dasar
                </label>
                <select
                  value={config.mode}
                  onChange={(e) =>
                    updateConfig({ mode: e.target.value as 'pure_base' | 'account_mirror' })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  <option value="account_mirror">Account Mirror (Rank + Arcana)</option>
                  <option value="pure_base">Pure Base Only (Tanpa Rank/Arcana)</option>
                </select>
              </div>
            </div>

            {/* Row 2: Party Element Bonus, Exclusive Tier, DEF Ratio & Rounding */}
            <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Bonus Party (Opsional Battle)
                </label>
                <select
                  value={config.partyElementBonus}
                  onChange={(e) =>
                    updateConfig({ partyElementBonus: e.target.value as PartyElementBonusType })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  {PARTY_BONUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className="mt-1.5 text-[11px] text-slate-500">
                  Tidak aktif di layar stat 1 karakter.
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Exclusive Passive Tier
                </label>
                <select
                  value={config.exclusiveTierIndex}
                  onChange={(e) => updateConfig({ exclusiveTierIndex: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  <option value={-1}>Auto (Sesuai Rarity Weapon)</option>
                  {exclusiveCharPreset?.tiers.map((t, idx) => (
                    <option key={t.id} value={idx}>
                      {t.memo}
                    </option>
                  ))}
                </select>
                <div className="mt-1.5 text-[11px] text-slate-500 truncate">
                  {exclusiveCharPreset
                    ? `${exclusiveCharPreset.characterName} · 6 tier Master aktif`
                    : 'Karakter ini belum memiliki Exclusive Weapon'}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Rasio Bobot DEF
                </label>
                <select
                  value={config.defRatioMode}
                  onChange={(e) => updateConfig({ defRatioMode: e.target.value as DefRatioMode })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  <option value="exact_fraction">7/3 Eksak (2.3333... · Default 3.1)</option>
                  <option value="screenshot_decimal">2.33 (Desimal Artikel wazu_019)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Metode Pembulatan CP
                </label>
                <select
                  value={config.roundingMethod}
                  onChange={(e) =>
                    updateConfig({ roundingMethod: e.target.value as RoundingMethod })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
                >
                  {ROUNDING_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 4 Rounding Mode Audit Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 px-4 py-2.5 text-xs text-slate-600 font-mono tabular-nums">
              <span>
                Floor Grand:{' '}
                <strong className="text-slate-900">
                  {result.combatPower.totalCpFloor.toLocaleString('en-US')}
                </strong>
              </span>
              <span>
                Floor Each:{' '}
                <strong className="text-slate-900">
                  {result.combatPower.totalCpFloorEach.toLocaleString('en-US')}
                </strong>
              </span>
              <span>
                Round Grand:{' '}
                <strong className="text-slate-900">
                  {result.combatPower.totalCpRound.toLocaleString('en-US')}
                </strong>
              </span>
              <span>
                Float End:{' '}
                <strong className="text-slate-900">
                  {result.combatPower.totalCpFloorEnd.toLocaleString('en-US')}
                </strong>
              </span>
            </div>
          </div>
        )}

        {/* Sub-tab 2: Arcana Manager */}
        {configTab === 'arcana' && (
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={arcanaSearch}
                  onChange={(e) => setArcanaSearch(e.target.value)}
                  placeholder="Cari nama Arcana atau karakter..."
                  className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const allLr: ArcanaSelectionMap = {};
                    for (const a of ARCANA_CATALOG) {
                      const tier: ArcanaTierKey = a.tiers.LR ? 'LR' : a.tiers.UR ? 'UR' : 'SR';
                      allLr[a.id] = { active: true, tier };
                    }
                    updateConfig({ arcanaSelections: allLr });
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Aktifkan Semua LR
                </button>
                <button
                  type="button"
                  onClick={() => updateConfig({ arcanaSelections: {} })}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Reset Arcana
                </button>
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
              {filteredArcanas.map((arcana) => {
                const sel = config.arcanaSelections[arcana.id] ?? {
                  active: false,
                  tier: (arcana.tiers.LR ? 'LR' : arcana.tiers.UR ? 'UR' : 'SR') as ArcanaTierKey,
                };
                const availableTiers = ALL_ARCANA_TIERS.filter((t) => Boolean(arcana.tiers[t]));
                const activeTier = availableTiers.includes(sel.tier)
                  ? sel.tier
                  : availableTiers[0] ?? 'SR';
                const tierData = arcana.tiers[activeTier];
                const inGroup = isCharacterInArcanaGroup(arcana, config.character);
                const appliesToChar = tierData?.target === 'all' || inGroup;

                return (
                  <div
                    key={arcana.id}
                    className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs ${
                      sel.active ? 'bg-sky-50/40' : 'bg-white'
                    }`}
                  >
                    <label className="flex flex-1 items-start gap-2.5 cursor-pointer min-w-[240px]">
                      <input
                        type="checkbox"
                        checked={sel.active}
                        onChange={(e) =>
                          updateConfig({
                            arcanaSelections: {
                              ...config.arcanaSelections,
                              [arcana.id]: { active: e.target.checked, tier: activeTier },
                            },
                          })
                        }
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                      />
                      <div>
                        <div className="font-semibold text-slate-900">
                          {arcana.nameEn}
                          {appliesToChar && (
                            <span className="ml-2 font-mono text-[11px] font-medium text-sky-700">
                              {tierData?.target === 'all' ? 'All Allies' : 'Match Grup'}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {arcana.characters.map((c) => c.nameEn).join(', ')}
                          {tierData?.bonusText ? ` · ${tierData.bonusText}` : ''}
                        </div>
                      </div>
                    </label>

                    <select
                      value={activeTier}
                      onChange={(e) =>
                        updateConfig({
                          arcanaSelections: {
                            ...config.arcanaSelections,
                            [arcana.id]: {
                              active: true,
                              tier: e.target.value as ArcanaTierKey,
                            },
                          },
                        })
                      }
                      className="w-24 rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-900"
                    >
                      {availableTiers.map((t) => (
                        <option key={t} value={t}>
                          {ARCANA_TIER_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Sub-tab 3: Full Manual Sandbox Editor */}
        {configTab === 'manual' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600">
                Edit semua nilai Base Parameter, Base Speed, dan Modifier tambahan secara bebas.
                Urutan formula eksekusi inti tetap terkunci agar konsisten dengan game.
              </p>
              <button
                type="button"
                onClick={() =>
                  updateConfig({
                    manualModifiers: createEmptyUniversalModifiers(),
                    baseOverride: {
                      enabled: false,
                      str: result.baseParams[0]?.rawChar ?? 0,
                      dex: result.baseParams[1]?.rawChar ?? 0,
                      mag: result.baseParams[2]?.rawChar ?? 0,
                      sta: result.baseParams[3]?.rawChar ?? 0,
                      baseSpeed: config.character.baseSpeed,
                    },
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Semua Edit Manual</span>
              </button>
            </div>

            {/* Raw Base STR/DEX/MAG/STA & Base SPD Override */}
            <div className="rounded-lg bg-slate-50 p-4 space-y-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.baseOverride.enabled}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    updateConfig({
                      baseOverride: {
                        enabled,
                        str:
                          config.baseOverride.str ||
                          result.baseParams[0]?.rawChar ||
                          0,
                        dex:
                          config.baseOverride.dex ||
                          result.baseParams[1]?.rawChar ||
                          0,
                        mag:
                          config.baseOverride.mag ||
                          result.baseParams[2]?.rawChar ||
                          0,
                        sta:
                          config.baseOverride.sta ||
                          result.baseParams[3]?.rawChar ||
                          0,
                        baseSpeed:
                          config.baseOverride.baseSpeed || config.character.baseSpeed,
                      },
                    });
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                />
                <span>Override Raw Base STR, DEX, MAG, STA & Base SPD Karakter</span>
              </label>

              {config.baseOverride.enabled && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {(
                    [
                      ['str', 'Raw STR'],
                      ['dex', 'Raw DEX'],
                      ['mag', 'Raw MAG'],
                      ['sta', 'Raw STA'],
                      ['baseSpeed', 'Base SPD'],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        {label}
                      </label>
                      <input
                        type="number"
                        value={config.baseOverride[field]}
                        onChange={(e) =>
                          updateConfig({
                            baseOverride: {
                              ...config.baseOverride,
                              [field]: Number(e.target.value) || 0,
                            },
                          })
                        }
                        className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Universal Modifier Matrix */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-9 max-h-72 overflow-y-auto rounded-lg border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-3">Parameter</th>
                      <th className="py-2 px-2 text-right">Manual Flat</th>
                      <th className="py-2 px-2 text-right">Per Level</th>
                      <th className="py-2 px-3 text-right">Manual %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {MANUAL_MODIFIER_ROWS.map((row) => {
                      const val = config.manualModifiers[row.key];
                      const updateRow = (
                        field: 'flat' | 'perLevel' | 'pct',
                        num: number
                      ) => {
                        updateConfig({
                          manualModifiers: {
                            ...config.manualModifiers,
                            [row.key]: { ...val, [field]: num },
                          },
                        });
                      };
                      return (
                        <tr key={row.key} className="hover:bg-slate-50/70">
                          <td className="py-1.5 px-3 font-medium text-slate-800">{row.label}</td>
                          <td className="py-1.5 px-2">
                            <input
                              type="number"
                              value={val.flat}
                              onChange={(e) => updateRow('flat', Number(e.target.value) || 0)}
                              className="w-full rounded border border-slate-200 px-2 py-1 text-right font-mono text-xs tabular-nums"
                            />
                          </td>
                          <td className="py-1.5 px-2">
                            <input
                              type="number"
                              value={val.perLevel}
                              onChange={(e) => updateRow('perLevel', Number(e.target.value) || 0)}
                              className="w-full rounded border border-slate-200 px-2 py-1 text-right font-mono text-xs tabular-nums"
                            />
                          </td>
                          <td className="py-1.5 px-3">
                            <input
                              type="number"
                              step="0.1"
                              value={val.pct}
                              onChange={(e) => updateRow('pct', Number(e.target.value) || 0)}
                              className="w-full rounded border border-slate-200 px-2 py-1 text-right font-mono text-xs tabular-nums"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-3 space-y-2.5">
                <div className="text-xs font-semibold text-slate-800">
                  Modifier Persen Langsung
                </div>
                {PCT_MODIFIER_FIELDS.map((pf) => (
                  <div key={pf.key}>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      {pf.label}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={config.manualModifiers[pf.key]}
                      onChange={(e) =>
                        updateConfig({
                          manualModifiers: {
                            ...config.manualModifiers,
                            [pf.key]: Number(e.target.value) || 0,
                          },
                        })
                      }
                      className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Main Split: 6 Gear Slots (Left) + Live Audit Breakdown (Right) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: 6 Slot Configurator */}
        <div className="space-y-3 lg:col-span-7">
          {/* Batch Sync Gear Level Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
            <span className="font-semibold text-slate-800">
              Samakan Gear Lv Semua Slot
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bulkGearLv}
                onChange={(e) => setBulkGearLv(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
              >
                {getAvailableEquipmentLevels('series', 256).map((lv) => (
                  <option key={lv} value={lv}>
                    Lv {lv}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => applyBulkGearLevel(bulkGearLv, false)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Terapkan Gear Lv
              </button>
              <button
                type="button"
                onClick={() => applyBulkGearLevel(bulkGearLv, true)}
                className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Samakan Lv + Enh
              </button>
            </div>
          </div>
          {config.gearSlots.map((slot) => {
            const meta = SLOT_META[slot.slotId];
            const breakdown = result.slots.find((s) => s.slotId === slot.slotId)!;
            const isExpanded = expandedSlot === slot.slotId;
            const rarMeta = RARITY_META[slot.rarity];
            const validLevels = getAvailableEquipmentLevels(slot.category, slot.rarity);
            const allowedRunes = masterData.runes.filter(
              (r) => r.isAttack === meta.isAttackRuneSide
            );

            return (
              <div
                key={slot.slotId}
                className={`rounded-xl border transition-colors ${
                  slot.enabled
                    ? 'border-slate-200 bg-white'
                    : 'border-slate-200 bg-slate-100/60 opacity-80'
                }`}
              >
                {/* Slot Accordion Header */}
                <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => setExpandedSlot(isExpanded ? (0 as GearSlotId) : slot.slotId)}
                    className="flex flex-1 items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono text-slate-400 tabular-nums">
                          0{slot.slotId}
                        </span>
                        <span className="font-semibold text-slate-900 text-sm">
                          {meta.name}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-xs text-sky-700">
                          {slot.enabled
                            ? `${rarMeta.label}${rarMeta.setName ? ` ${rarMeta.setName}` : ''} Lv${slot.equipmentLv} +${slot.enhancementLv}${breakdown.isManualOverride ? ' · Manual' : ''}`
                            : 'Nonaktif'}
                        </span>
                      </div>
                      {slot.enabled && (
                        <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-xs text-slate-600 tabular-nums">
                          <span>
                            {meta.primaryStatLabel}:{' '}
                            <strong className="text-slate-900">
                              +{breakdown.enhancedBaseValue.toLocaleString('en-US')}
                            </strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Add Total: +{breakdown.additionalParamTotal.toLocaleString('en-US')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>PP: {breakdown.performancePoint.toLocaleString('en-US')}</span>
                        </div>
                      )}
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                    )}
                  </button>

                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={slot.enabled}
                      onChange={(e) => updateSlot(slot.slotId, { enabled: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                    />
                    <span>Aktif</span>
                  </label>
                </div>

                {/* Expanded Slot Controls */}
                {isExpanded && slot.enabled && (
                  <div className="border-t border-slate-100 px-5 py-4 space-y-5">
                    {/* Row 1: Category, Rarity, Gear Lv, Enhancement */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Kategori
                        </label>
                        <select
                          value={slot.category}
                          onChange={(e) => {
                            const nextCat = e.target.value as GearCategory;
                            const nextRarity: RarityFlag =
                              nextCat === 'normal'
                                ? 16
                                : nextCat === 'exclusive' && slot.rarity < 128
                                ? 128
                                : slot.rarity < 32
                                ? 128
                                : slot.rarity;
                            const nextLvs = getAvailableEquipmentLevels(nextCat, nextRarity);
                            updateSlot(slot.slotId, {
                              category: nextCat,
                              rarity: nextRarity,
                              equipmentLv: nextLvs.includes(slot.equipmentLv)
                                ? slot.equipmentLv
                                : nextLvs[0] ?? 180,
                            });
                          }}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                        >
                          {slot.slotId === 1 && (
                            <option value="exclusive">Exclusive Weapon</option>
                          )}
                          <option value="series">Series Gear</option>
                          <option value="normal">Normal (D–S)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Rarity
                        </label>
                        <select
                          value={slot.rarity}
                          onChange={(e) => {
                            const nextRarity = Number(e.target.value) as RarityFlag;
                            const nextLvs = getAvailableEquipmentLevels(slot.category, nextRarity);
                            updateSlot(slot.slotId, {
                              rarity: nextRarity,
                              equipmentLv: nextLvs.includes(slot.equipmentLv)
                                ? slot.equipmentLv
                                : nextLvs[0] ?? 240,
                            });
                          }}
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                        >
                          {slot.category === 'normal'
                            ? ([1, 2, 4, 8, 16] as RarityFlag[]).map((r) => (
                                <option key={r} value={r}>
                                  Rank {RARITY_META[r].label}
                                </option>
                              ))
                            : (slot.category === 'exclusive'
                                ? ([128, 256, 512] as RarityFlag[])
                                : ([32, 64, 128, 256, 512] as RarityFlag[])
                              ).map((r) => (
                                <option key={r} value={r}>
                                  {RARITY_META[r].label} ({RARITY_META[r].setName})
                                </option>
                              ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Gear Lv
                        </label>
                        <select
                          value={slot.equipmentLv}
                          onChange={(e) =>
                            updateSlot(slot.slotId, { equipmentLv: Number(e.target.value) })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
                        >
                          {validLevels.map((lv) => (
                            <option key={lv} value={lv}>
                              Lv {lv}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Enhancement (+0–1000)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={1000}
                          value={slot.enhancementLv}
                          onChange={(e) =>
                            updateSlot(slot.slotId, {
                              enhancementLv: Math.max(
                                0,
                                Math.min(1000, Number(e.target.value) || 0)
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
                        />
                      </div>
                    </div>

                    {/* Exclusive Weapon Unique Passive Indicator (Slot 1) */}
                    {slot.slotId === 1 && slot.category === 'exclusive' && (
                      <div className="rounded-lg bg-amber-50/70 px-3.5 py-2.5 text-xs">
                        {result.exclusivePassiveSummary ? (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-amber-900">
                              Pasif Unik: {result.exclusivePassiveSummary.characterName} (
                              {result.exclusivePassiveSummary.tierMemo})
                            </span>
                            <span className="font-mono text-amber-800 tabular-nums">
                              {result.exclusivePassiveSummary.effects.join(' · ')}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-600">
                            {config.character.nameEn} tidak memiliki pasif Exclusive Weapon di Master table (stat dasar senjata 2.3× tetap dihitung).
                          </span>
                        )}
                      </div>
                    )}

                    {/* Row 2: Holy & Dark Augments */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-4">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-medium text-amber-800">
                            Holy Augment (聖装) Lv {slot.holyAugmentLv}
                          </span>
                          <span className="font-mono text-amber-700 tabular-nums">
                            +{(breakdown.holyAugment.valueBp / 100).toFixed(2)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={40}
                          value={slot.holyAugmentLv}
                          onChange={(e) =>
                            updateSlot(slot.slotId, { holyAugmentLv: Number(e.target.value) })
                          }
                          className="w-full accent-amber-600"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-medium text-sky-800">
                            Dark Augment (魔装) Lv {slot.darkAugmentLv}
                          </span>
                          <span className="font-mono text-sky-700 tabular-nums">
                            +{breakdown.darkAugment.valueFlat.toLocaleString('en-US')}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={40}
                          value={slot.darkAugmentLv}
                          onChange={(e) =>
                            updateSlot(slot.slotId, { darkAugmentLv: Number(e.target.value) })
                          }
                          className="w-full accent-sky-600"
                        />
                      </div>
                    </div>

                    {/* Row 3: Refinement Distribution */}
                    {(() => {
                      const isFlatMode = slot.refinement.mode === 'flat';
                      const isRow5Locked = Boolean(slot.manualOverride?.enabled);
                      const sumPct =
                        slot.refinement.strPct +
                        slot.refinement.dexPct +
                        slot.refinement.magPct +
                        slot.refinement.staPct;
                      const flatSum =
                        breakdown.refinementAllocated[1] +
                        breakdown.refinementAllocated[2] +
                        breakdown.refinementAllocated[3] +
                        breakdown.refinementAllocated[4];
                      const flatDiff = flatSum - breakdown.additionalParamTotal;

                      return (
                        <div className="border-t border-slate-100 pt-4 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-700">
                              Refinement · Master:{' '}
                              <span className="font-mono tabular-nums">
                                {breakdown.additionalParamTotal.toLocaleString('en-US')}
                              </span>{' '}
                              <span className="font-normal text-slate-500 font-mono tabular-nums">
                                (Maks 60%: {Math.floor(breakdown.additionalParamTotal * 0.6).toLocaleString('en-US')})
                              </span>
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={isRow5Locked}
                                onClick={() => applyRefinementPreset(slot.slotId, 'max60')}
                                className="text-xs font-semibold text-sky-700 hover:text-sky-800 cursor-pointer whitespace-nowrap disabled:opacity-40"
                              >
                                60% {BASE_PARAM_LABELS[JOB_TO_MAIN_PARAM[config.character.job]]} + 30% STA
                              </button>
                              <span className="text-slate-300" aria-hidden="true">|</span>
                              <button
                                type="button"
                                disabled={isRow5Locked}
                                onClick={() => applyRefinementPreset(slot.slotId, 'even25')}
                                className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap disabled:opacity-40"
                              >
                                Merata 25%
                              </button>
                              <div className="inline-flex rounded-md bg-slate-100 p-0.5 ml-1">
                                <button
                                  type="button"
                                  disabled={isRow5Locked}
                                  onClick={() =>
                                    toggleRefinementMode(slot, 'pct', breakdown.refinementAllocated)
                                  }
                                  className={`rounded px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                    !isFlatMode
                                      ? 'bg-white text-slate-900 shadow-xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  Mode %
                                </button>
                                <button
                                  type="button"
                                  disabled={isRow5Locked}
                                  onClick={() =>
                                    toggleRefinementMode(slot, 'flat', breakdown.refinementAllocated)
                                  }
                                  className={`rounded px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                    isFlatMode
                                      ? 'bg-white text-sky-700 shadow-xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  Input Flat
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {(
                              [
                                ['strPct', 'str', 1],
                                ['dexPct', 'dex', 2],
                                ['magPct', 'mag', 3],
                                ['staPct', 'sta', 4],
                              ] as const
                            ).map(([pctKey, flatKey, bpId]) => {
                              const allocVal = breakdown.refinementAllocated[bpId];
                              const sharePct =
                                breakdown.additionalParamTotal > 0
                                  ? ((allocVal / breakdown.additionalParamTotal) * 100).toFixed(1)
                                  : '0.0';
                              return (
                                <div key={pctKey} className="space-y-1">
                                  <div className="flex items-center justify-between text-[11px] text-slate-600">
                                    <span>
                                      {BASE_PARAM_LABELS[bpId]} ({isFlatMode ? `${sharePct}%` : '%'})
                                    </span>
                                    <span className="font-mono text-slate-800 tabular-nums">
                                      +{allocVal.toLocaleString('en-US')}
                                    </span>
                                  </div>
                                  {isFlatMode ? (
                                    <input
                                      type="number"
                                      min={0}
                                      disabled={isRow5Locked}
                                      value={
                                        slot.refinement.flatValues?.[flatKey] ?? allocVal
                                      }
                                      onChange={(e) => {
                                        const nextFlat: RefinementFlatValues = {
                                          str: slot.refinement.flatValues?.str ?? breakdown.refinementAllocated[1],
                                          dex: slot.refinement.flatValues?.dex ?? breakdown.refinementAllocated[2],
                                          mag: slot.refinement.flatValues?.mag ?? breakdown.refinementAllocated[3],
                                          sta: slot.refinement.flatValues?.sta ?? breakdown.refinementAllocated[4],
                                          [flatKey]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                                        };
                                        updateSlot(slot.slotId, {
                                          refinement: {
                                            ...slot.refinement,
                                            mode: 'flat',
                                            flatValues: nextFlat,
                                          },
                                        });
                                      }}
                                      className="w-full rounded-md border border-sky-200 bg-sky-50/30 px-2 py-1 font-mono text-xs text-slate-900 tabular-nums disabled:bg-slate-100 disabled:text-slate-400"
                                    />
                                  ) : (
                                    <input
                                      type="number"
                                      min={0}
                                      max={100}
                                      step="0.1"
                                      disabled={isRow5Locked}
                                      value={slot.refinement[pctKey]}
                                      onChange={(e) =>
                                        updateSlot(slot.slotId, {
                                          refinement: {
                                            ...slot.refinement,
                                            [pctKey]: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                                          },
                                        })
                                      }
                                      className="w-full rounded-md border border-slate-200 px-2 py-1 font-mono text-xs text-slate-900 tabular-nums disabled:bg-slate-100 disabled:text-slate-400"
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {isRow5Locked ? (
                            <p className="text-[11px] text-amber-700">
                              Input Refinement Row 3 terkunci karena Override Manual (Row 5) di bawah sedang aktif.
                            </p>
                          ) : isFlatMode ? (
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-600">
                              <span>
                                Total Input Flat:{' '}
                                <strong className="text-slate-900">
                                  {flatSum.toLocaleString('en-US')}
                                </strong>{' '}
                                / Master {breakdown.additionalParamTotal.toLocaleString('en-US')}
                              </span>
                              <span
                                className={
                                  flatDiff === 0 ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'
                                }
                              >
                                {flatDiff === 0
                                  ? 'Cocok 100% dengan Total Master'
                                  : `Selisih: ${flatDiff > 0 ? '+' : ''}${flatDiff.toLocaleString('en-US')}`}
                              </span>
                            </div>
                          ) : Math.abs(sumPct - 100) > 0.01 ? (
                            <p className="text-[11px] text-amber-700 font-mono tabular-nums">
                              Total rasio saat ini {sumPct.toFixed(1)}% (otomatis dinormalisasi ke 100% dari{' '}
                              {breakdown.additionalParamTotal.toLocaleString('en-US')}). Gunakan Input Flat untuk angka game persis.
                            </p>
                          ) : null}
                        </div>
                      );
                    })()}

                    {/* Row 4: 4 Rune Sockets */}
                    <div className="border-t border-slate-100 pt-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">
                          4 Socket Rune ({meta.isAttackRuneSide ? 'Attack Runes' : 'Defense Runes'})
                        </span>
                        <span className="text-slate-500">Tanpa duplikat dalam 1 slot</span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {slot.runes.map((socket, idx) => {
                          const usedElsewhere = new Set(
                            slot.runes
                              .filter((_, i) => i !== idx)
                              .map((r) => r.categoryId)
                              .filter(Boolean)
                          );
                          return (
                            <div key={idx} className="flex items-center gap-2">
                              <select
                                value={socket.categoryId ?? ''}
                                onChange={(e) => {
                                  const nextRunes = [...slot.runes] as GearSlotConfig['runes'];
                                  nextRunes[idx] = {
                                    ...socket,
                                    categoryId: e.target.value ? Number(e.target.value) : null,
                                  };
                                  updateSlot(slot.slotId, { runes: nextRunes });
                                }}
                                className="flex-1 rounded-md border border-slate-200 px-2 py-1.5 text-xs text-slate-900"
                              >
                                <option value="">— Kosong —</option>
                                {allowedRunes.map((r) => (
                                  <option
                                    key={r.categoryId}
                                    value={r.categoryId}
                                    disabled={usedElsewhere.has(r.categoryId)}
                                  >
                                    {r.name}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={socket.lv}
                                disabled={!socket.categoryId}
                                onChange={(e) => {
                                  const nextRunes = [...slot.runes] as GearSlotConfig['runes'];
                                  nextRunes[idx] = { ...socket, lv: Number(e.target.value) };
                                  updateSlot(slot.slotId, { runes: nextRunes });
                                }}
                                className="w-20 rounded-md border border-slate-200 px-2 py-1.5 font-mono text-xs text-slate-900 tabular-nums disabled:opacity-40"
                              >
                                {Array.from({ length: 15 }, (_, k) => k + 1).map((lv) => (
                                  <option key={lv} value={lv}>
                                    Lv {lv}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Row 5: Per-Slot Manual Override */}
                    <div className="border-t border-slate-100 pt-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(slot.manualOverride?.enabled)}
                            onChange={(e) => toggleSlotManualOverride(slot, e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                          />
                          <span>Override Manual Base Stat & Augment Slot Ini (Abaikan Master & Slider)</span>
                        </label>
                        {slot.manualOverride?.enabled && (
                          <button
                            type="button"
                            onClick={() => syncManualOverrideFromMaster(slot)}
                            className="text-xs font-semibold text-sky-700 hover:text-sky-800 cursor-pointer whitespace-nowrap"
                          >
                            Ambil Ulang dari Master
                          </button>
                        )}
                      </div>

                      {slot.manualOverride?.enabled && (
                        <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-4">
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              Enhanced {meta.primaryStatLabel}
                            </label>
                            <input
                              type="number"
                              value={slot.manualOverride.enhancedBaseValue}
                              onChange={(e) =>
                                updateSlot(slot.slotId, {
                                  manualOverride: {
                                    ...slot.manualOverride!,
                                    enhancedBaseValue: Number(e.target.value) || 0,
                                  },
                                })
                              }
                              className="w-full rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              Holy Augment (%)
                            </label>
                            <input
                              type="number"
                              step="0.1"
                              value={slot.manualOverride.holyAugmentPct}
                              onChange={(e) =>
                                updateSlot(slot.slotId, {
                                  manualOverride: {
                                    ...slot.manualOverride!,
                                    holyAugmentPct: Number(e.target.value) || 0,
                                  },
                                })
                              }
                              className="w-full rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              Dark Augment (Flat)
                            </label>
                            <input
                              type="number"
                              value={slot.manualOverride.darkAugmentFlat}
                              onChange={(e) =>
                                updateSlot(slot.slotId, {
                                  manualOverride: {
                                    ...slot.manualOverride!,
                                    darkAugmentFlat: Number(e.target.value) || 0,
                                  },
                                })
                              }
                              className="w-full rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs tabular-nums"
                            />
                          </div>
                          <div />
                          {(
                            [
                              ['refinementStr', 'Refine STR'],
                              ['refinementDex', 'Refine DEX'],
                              ['refinementMag', 'Refine MAG'],
                              ['refinementSta', 'Refine STA'],
                            ] as const
                          ).map(([field, label]) => (
                            <div key={field}>
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                {label}
                              </label>
                              <input
                                type="number"
                                value={slot.manualOverride![field]}
                                onChange={(e) =>
                                  updateSlot(slot.slotId, {
                                    manualOverride: {
                                      ...slot.manualOverride!,
                                      [field]: Number(e.target.value) || 0,
                                    },
                                  })
                                }
                                className="w-full rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs tabular-nums"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Live Calculation Audit Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">Audit 3-Lapis & CP</h2>
            <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  ['cp', '20 Baris CP'],
                  ['base', 'Base & SPD'],
                  ['sets', 'Set & Exclusive'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBreakdownTab(id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    breakdownTab === id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {breakdownTab === 'cp' && (
            <div className="space-y-3">
              <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-2">Stat</th>
                      <th className="py-2 px-2 text-right">Tanpa Gear</th>
                      <th className="py-2 px-2 text-right">Final + Gear</th>
                      <th className="py-2 px-2 text-right">Rate</th>
                      <th className="py-2 px-2 text-right">CP</th>
                      <th className="py-2 px-2 text-right">+Delta CP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {result.cpBreakdown.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-2 px-2 font-sans font-medium text-slate-900">
                          {row.name}
                        </td>
                        <td className="py-2 px-2 text-right text-slate-500">
                          {row.isPct
                            ? `${row.withoutGearValue.toFixed(1)}%`
                            : row.withoutGearValue.toLocaleString('en-US')}
                        </td>
                        <td className="py-2 px-2 text-right font-semibold text-slate-900">
                          {row.isPct
                            ? `${row.finalValue.toFixed(1)}%`
                            : row.finalValue.toLocaleString('en-US')}
                        </td>
                        <td className="py-2 px-2 text-right text-slate-500 whitespace-nowrap">
                          {row.rateLabel}
                        </td>
                        <td className="py-2 px-2 text-right text-sky-700 font-semibold">
                          {Math.floor(row.finalCp).toLocaleString('en-US')}
                        </td>
                        <td className="py-2 px-2 text-right text-amber-700">
                          {row.deltaCp > 0
                            ? `+${Math.floor(row.deltaCp).toLocaleString('en-US')}`
                            : '0'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs font-mono tabular-nums text-slate-600">
                <span>
                  No Gear:{' '}
                  <strong className="text-slate-900">
                    {result.combatPower.withoutGearCp.toLocaleString('en-US')}
                  </strong>
                </span>
                <span>
                  +Gear Delta:{' '}
                  <strong className="text-amber-700">
                    +{result.combatPower.gearDeltaCp.toLocaleString('en-US')}
                  </strong>
                </span>
                <span>
                  Total:{' '}
                  <strong className="text-sky-700">
                    {result.combatPower.withGearCp.toLocaleString('en-US')}
                  </strong>
                </span>
              </div>
            </div>
          )}

          {breakdownTab === 'base' && (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600">
                      <th className="py-2 px-2">Attr</th>
                      <th className="py-2 px-2 text-right">Raw Char</th>
                      <th className="py-2 px-2 text-right">Arc/Man</th>
                      <th className="py-2 px-2 text-right">Refine</th>
                      <th className="py-2 px-2 text-right">Rune</th>
                      <th className="py-2 px-2 text-right">Set%</th>
                      <th className="py-2 px-2 text-right">Final</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {result.baseParams.map((bp) => (
                      <tr key={bp.id}>
                        <td className="py-2.5 px-2 font-sans font-semibold text-slate-900">
                          {bp.label}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-600">
                          {bp.rawChar.toLocaleString('en-US')}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-600">
                          +{bp.arcanaAndManualAdded.toLocaleString('en-US')}
                        </td>
                        <td className="py-2.5 px-2 text-right text-sky-700">
                          +{bp.gearRefinement.toLocaleString('en-US')}
                        </td>
                        <td className="py-2.5 px-2 text-right text-sky-700">
                          +{bp.gearBaseRunes.toLocaleString('en-US')}
                        </td>
                        <td className="py-2.5 px-2 text-right text-amber-700">
                          +{(bp.setAndExclusivePctBp / 100).toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold text-slate-900">
                          {bp.withGearFinal.toLocaleString('en-US')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-lg bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1.5 font-mono tabular-nums">
                <div className="flex justify-between">
                  <span>SumPotential (Tanpa Gear → +Gear):</span>
                  <strong className="text-slate-900">
                    {result.sumPotentialWithoutGear.toLocaleString('en-US')} →{' '}
                    {result.sumPotentialWithGear.toLocaleString('en-US')}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Speed (Tanpa Gear → +Gear):</span>
                  <strong className="text-slate-900">
                    {result.speedWithoutGear.toLocaleString('en-US')} →{' '}
                    {result.speedWithGear.toLocaleString('en-US')}
                  </strong>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5">
                  <span>Speed Coupling CP:</span>
                  <strong className="text-sky-700">
                    {Math.floor(
                      (result.sumPotentialWithGear * result.speedWithGear) / 8000
                    ).toLocaleString('en-US')}{' '}
                    ({(result.sumPotentialWithGear / 8000).toFixed(2)} CP/SPD)
                  </strong>
                </div>
              </div>
            </div>
          )}

          {breakdownTab === 'sets' && (
            <div className="space-y-4 text-xs">
              <div className="space-y-2">
                <h3 className="font-semibold text-slate-800">Set Bonus Aktif</h3>
                {result.activeSets.length === 0 ? (
                  <p className="text-slate-500">
                    Belum ada kombinasi 2/4/6-piece set yang aktif.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {result.activeSets.map((set) => (
                      <div
                        key={set.setId}
                        className="rounded-lg bg-slate-50 p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between font-semibold text-slate-900">
                          <span>{set.setName}</span>
                          <span className="font-mono text-sky-700 tabular-nums">
                            {set.equippedCount} pcs ({set.rarityLabel})
                          </span>
                        </div>
                        <ul className="space-y-1 font-mono text-slate-700">
                          {set.activeTiers.map((t, i) => (
                            <li key={i}>
                              [{t.requiredCount}pc] {t.description}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3">
                <h3 className="font-semibold text-slate-800">Exclusive Weapon Passive</h3>
                {result.exclusivePassiveSummary ? (
                  <div className="rounded-lg bg-amber-50/70 p-3 space-y-1.5">
                    <div className="font-semibold text-slate-900">
                      {result.exclusivePassiveSummary.characterName} ·{' '}
                      <span className="font-mono text-amber-800">
                        {result.exclusivePassiveSummary.tierMemo}
                      </span>
                    </div>
                    <ul className="space-y-1 font-mono text-slate-700">
                      {result.exclusivePassiveSummary.effects.map((ef, i) => (
                        <li key={i}>{ef}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-slate-500">
                    Slot Weapon tidak menggunakan kategori Exclusive Weapon atau karakter ini belum memiliki preset pasif.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
