import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { UnifiedEngineConfig, UnifiedEngineResult } from '../engine/types';

interface IntegrationSchemaViewProps {
  config: UnifiedEngineConfig;
  result: UnifiedEngineResult;
}

const TS_CONTRACT = `export interface UnifiedEngineConfig {
  character: CharacterEntry;      // Dari 3.1-no-gear mementoCharacters.json
  rarity: RarityEntry;            // m, b multiplier per rarity (N/R/SR -> LR+10)
  level: number;                  // 1..1000
  subLevel: number;               // 0..9
  mode: 'pure_base' | 'account_mirror';
  playerRank: number;             // 1..1100 (PlayerRankBonus)
  arcanaSelections: ArcanaSelectionMap;
  manualModifiers: UniversalArcanaModifiers; // Full Sandbox flat/perLevel/pct
  baseOverride: EditableBaseOverride;
  partyElementBonus: PartyElementBonusType;
  exclusiveTierIndex: number;     // -1 = Auto sesuai Weapon rarity
  gearSlots: GearSlotConfig[];    // 6 slot + Refinement + Holy/Dark + 4 Runes + ManualOverride
  roundingMethod: 'floor_grand' | 'floor_each' | 'round_grand' | 'floor_end';
  defRatioMode: 'exact_fraction' | 'screenshot_decimal'; // 7/3 vs 2.33
}

// Urutan Eksekusi Terverifikasi (3-Lapis):
// 1. BaseParamFinal = floor((RawChar + Arcana/Manual + Refine + BaseRune + SetBaseFlat) * (1 + SetBasePctBp/10000))
// 2. DerivedBattle  = STR->(P.DEF, ACC/2), DEX->(EVD/2, CRIT/2), MAG->(M.DEF, DebuffACC/2), STA->(HP*10, CRITRES/2), JobStat->ATK
// 3. BattleFinal    = floor((Derived + Init + RankFlat + ArcFlat + GearBase + DarkAug + BattleRune + SetFlat + PartyFlat) * (1 + TotalPct/100))
// 4. CombatPower    = roundMode(sum_{s!=SPD}(BattleFinal[s] * Rate[s]) + SumPotential * (FinalSPD / 8000))`;

export function IntegrationSchemaView({ config, result }: IntegrationSchemaViewProps) {
  const [copied, setCopied] = useState<'ts' | 'json' | null>(null);

  const exportPayload = JSON.stringify(
    {
      schemaVersion: '2.0-unified',
      character: {
        id: config.character.id,
        nameEn: config.character.nameEn,
        job: config.character.job,
        rarity: config.rarity.label,
        level: `${config.level}.${config.subLevel}`,
        playerRank: config.playerRank,
        mode: config.mode,
        roundingMethod: config.roundingMethod,
        defRatioMode: config.defRatioMode,
      },
      arcanaActiveCount: result.arcanaActiveCount,
      arcanaApplicableCount: result.arcanaApplicableCount,
      partyElementBonus: config.partyElementBonus,
      gearLoadout: config.gearSlots,
      calculatedSummary: {
        pureBaseCp: result.combatPower.pureBaseCp,
        withoutGearCp: result.combatPower.withoutGearCp,
        withGearCp: result.combatPower.withGearCp,
        gearDeltaCp: result.combatPower.gearDeltaCp,
        sumPotentialWithoutGear: result.sumPotentialWithoutGear,
        sumPotentialWithGear: result.sumPotentialWithGear,
        speedWithoutGear: result.speedWithoutGear,
        speedWithGear: result.speedWithGear,
        activeSets: result.activeSets,
        exclusivePassiveSummary: result.exclusivePassiveSummary,
        cpBreakdown20Rows: result.cpBreakdown.map((row) => ({
          id: row.id,
          name: row.name,
          withoutGearValue: row.withoutGearValue,
          finalValue: row.finalValue,
          deltaValue: row.deltaValue,
          rateLabel: row.rateLabel,
          withoutGearCp: Math.floor(row.withoutGearCp),
          finalCp: Math.floor(row.finalCp),
          deltaCp: Math.floor(row.deltaCp),
        })),
      },
    },
    null,
    2
  );

  const handleCopy = async (text: string, type: 'ts' | 'json') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([exportPayload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mementomori-${config.character.nameEn.toLowerCase()}-unified.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Unified Engine v2.0</span>
            <span aria-hidden="true">·</span>
            <span>3.1-no-gear + Master Gear</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Kontrak Integrasi & Ekspor Payload Gabungan
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-3xl">
            Skema TypeScript terpadu yang menggabungkan kalkulator karakter 3.1-no-gear (Level, Rarity, Rank, Arcana) dengan sistem Gear 6-slot dan 20 baris audit Combat Power.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadJson}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Unduh Payload JSON</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Antarmuka Input & Urutan Operasi (TypeScript)
            </h2>
            <button
              type="button"
              onClick={() => handleCopy(TS_CONTRACT, 'ts')}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied === 'ts' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copied === 'ts' ? 'Tersalin' : 'Salin TS'}</span>
            </button>
          </div>
          <pre className="p-5 font-mono text-xs leading-relaxed text-slate-800 overflow-x-auto bg-slate-50/60">
            {TS_CONTRACT}
          </pre>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Snapshot Payload Sandbox Saat Ini (JSON)
            </h2>
            <button
              type="button"
              onClick={() => handleCopy(exportPayload, 'json')}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied === 'json' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copied === 'json' ? 'Tersalin' : 'Salin JSON'}</span>
            </button>
          </div>
          <pre className="max-h-[460px] overflow-auto p-5 font-mono text-xs leading-relaxed text-slate-800 bg-slate-50/60 tabular-nums">
            {exportPayload}
          </pre>
        </div>
      </div>
    </div>
  );
}
