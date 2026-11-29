import { useMemo, useState } from 'react';
import {
  BATTLE_PARAM_META,
  BATTLE_PARAM_ORDER,
  RARITY_META,
  formatParamChangeText,
  getCumulativeEnhancementCost,
  masterData,
} from '../engine/gearCalculator';
import { RESEARCH_FINDINGS } from '../data/researchCatalog';
import { RarityFlag } from '../engine/types';

type SubSection =
  | 'cp-weights'
  | 'gear-scaling'
  | 'enhancement'
  | 'augments'
  | 'sets'
  | 'runes'
  | 'findings';

const SUB_TABS: { id: SubSection; label: string }[] = [
  { id: 'cp-weights', label: 'Bobot Combat Power' },
  { id: 'gear-scaling', label: 'Base Gear (Lv 1–1000)' },
  { id: 'enhancement', label: 'Enhancement (+1–+1000)' },
  { id: 'augments', label: 'Holy & Dark Augment' },
  { id: 'sets', label: '14 Set Bonus' },
  { id: 'runes', label: '16 Rune (Lv 1–15)' },
  { id: 'findings', label: 'Temuan & Anomali' },
];

export function FormulaExplorerView() {
  const [subTab, setSubTab] = useState<SubSection>('cp-weights');
  const [selectedRarity, setSelectedRarity] = useState<RarityFlag>(512);
  const [sampleBaseSum, setSampleBaseSum] = useState<number>(800000);
  const [runeSearch, setRuneSearch] = useState<string>('');
  const [enhStepView, setEnhStepView] = useState<'milestones' | 'high'>('milestones');

  const raritySeriesRows = useMemo(() => {
    if (selectedRarity <= 16) {
      const table = masterData.equipment.normal[String(selectedRarity)] ?? {};
      return Object.entries(table)
        .map(([lv, vals]) => ({
          lv: Number(lv),
          wep: vals[0],
          armor: vals[1],
          add: vals[2],
          exclWep: null as number | null,
          exclAdd: null as number | null,
        }))
        .sort((a, b) => a.lv - b.lv);
    }
    const table = masterData.equipment.series[String(selectedRarity)] ?? {};
    const exTable = masterData.equipment.exclusive[String(selectedRarity)] ?? {};
    return Object.entries(table)
      .map(([lv, vals]) => {
        const ex = exTable[lv];
        return {
          lv: Number(lv),
          wep: vals[0],
          armor: vals[1],
          add: vals[2],
          exclWep: ex ? ex[0] : null,
          exclAdd: ex ? ex[1] : null,
        };
      })
      .sort((a, b) => a.lv - b.lv);
  }, [selectedRarity]);

  const enhancementLevels = useMemo(() => {
    const milestones = [
      1, 10, 20, 30, 40, 50, 60, 61, 80, 100, 120, 140, 160, 180, 200, 220, 240, 241, 260, 280,
      300, 320, 340, 360, 380, 400, 440, 480, 500, 501, 550, 600, 650, 700, 750, 800, 850, 900,
      950, 1000,
    ];
    const high = Array.from({ length: 41 }, (_, i) => 600 + i * 10);
    const list = enhStepView === 'milestones' ? milestones : high;
    return list.map((lv) => ({
      lv,
      coeff: masterData.reinforcementCoefficients[lv] ?? 1,
      wepCost: getCumulativeEnhancementCost(1, lv),
      armorCost: getCumulativeEnhancementCost(3, lv),
    }));
  }, [enhStepView]);

  const filteredRunes = useMemo(() => {
    const q = runeSearch.trim().toLowerCase();
    if (!q) return masterData.runes;
    return masterData.runes.filter(
      (r) => r.name.toLowerCase().includes(q) || r.memo.toLowerCase().includes(q)
    );
  }, [runeSearch]);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Data Master ScobraCK</span>
          <span aria-hidden="true">·</span>
          <span>Verifikasi Rumus wazu_019</span>
          <span aria-hidden="true">·</span>
          <span>100% Angka Presisi Game</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Eksplorator Rumus & Referensi Tabel Master
        </h1>
      </div>

      {/* Interactive Segmented Control */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
        {SUB_TABS.map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. Combat Power Weights */}
      {subTab === 'cp-weights' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Tabel Konversi 19 Battle Parameters ke Combat Power (戦闘力)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sumber terverifikasi langsung dari tabel riset wazu_019 (戦闘力１ & 戦闘力２).
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label
                  htmlFor="base-sum-input"
                  className="text-xs font-medium text-slate-600 whitespace-nowrap"
                >
                  Simulasi Total BaseParam (STR+DEX+MAG+STA):
                </label>
                <input
                  id="base-sum-input"
                  type="number"
                  min={0}
                  step={50000}
                  value={sampleBaseSum}
                  onChange={(e) => setSampleBaseSum(Math.max(0, Number(e.target.value) || 0))}
                  className="w-36 rounded-lg border border-slate-200 px-3 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-sky-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto border-t border-slate-100 pt-2">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">ID</th>
                    <th className="py-2.5 px-4">Battle Parameter</th>
                    <th className="py-2.5 px-4 text-right">Bobot Combat Power</th>
                    <th className="py-2.5 px-4 text-right">Contoh +1 Unit / +1%</th>
                    <th className="py-2.5 px-4">Karakteristik & Sumber Gear Utama</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {BATTLE_PARAM_ORDER.map((id) => {
                    const meta = BATTLE_PARAM_META[id];
                    const spdWeight = sampleBaseSum / 8000;
                    const unitCp =
                      meta.cpWeight === 'SPD' ? spdWeight.toFixed(2) : meta.cpWeight.toLocaleString('en-US');
                    let note = 'Stat tempur standar';
                    if (id === 19) note = 'Dinamis: 1 SPD = (STR+DEX+MAG+STA) / 8,000 CP';
                    else if (id === 12 || id === 14)
                      note = 'Sangat kuat di PvP/PvE, namun kenaikan Rune-nya kecil dibanding ACC/EVD';
                    else if (id === 5 || id === 6 || id === 15 || id === 16)
                      note = 'Angka per Lv Rune sangat besar (+59,300 di Lv9) → efektif mendongkrak CP';
                    else if (id === 9 || id === 10 || id === 11)
                      note = 'Dapat dinaikkan tinggi lewat Holy Augment (Gauntlet/Helmet/Armor +60%)';
                    else if (id === 17 || id === 18)
                      note = 'Shoes Holy Augment (+20% HP Drain) & Chaos Party Bonus';
                    else if (id === 2)
                      note = 'Weapon Base × Enhancement + Holy ATK% + Set + Job Base Stat';

                    return (
                      <tr key={id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-400 tabular-nums">
                          {id}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900">{meta.label}</td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-sky-700 tabular-nums">
                          {meta.cpWeightLabel}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-800 tabular-nums">
                          +{unitCp} CP
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600">{note}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Element Bonus Reference */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Party Element Bonus (ElementBonusMB — 9 Kondisi)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Diterapkan di lapisan pengali global untuk Party Combat Power. Party Chaos bersifat kumulatif tiap anggota (1–5).
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Konfigurasi Party</th>
                    <th className="py-2.5 px-4">Efek Master</th>
                    <th className="py-2.5 px-4">Dampak ke Combat Power</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {masterData.elementBonuses.map((eb) => (
                    <tr key={eb.Id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-medium text-slate-900">{eb.Memo}</td>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-800">
                        {eb.BattleParameterChangeInfos.map((i) =>
                          formatParamChangeText(false, i.BattleParameterType, i.ChangeParameterType, i.Value)
                        ).join(' · ')}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        {eb.ConditionType === 0
                          ? 'Mengalikan HP & ATK seluruh tim → kenaikan CP sangat besar'
                          : 'Khusus karakter Chaos; nilai tetap (Drain/Break/Counter/CritDmg) memberi CP konstan'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. Base Gear Scaling */}
      {subTab === 'gear-scaling' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Tabel Base Stat & Additional Parameter Total (EquipmentMB)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Nilai murni pada Enhancement +0 sebelum dikalikan ReinforcementCoefficient.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {([1, 2, 4, 8, 16, 32, 64, 128, 256, 512] as RarityFlag[]).map((r) => {
                const meta = RARITY_META[r];
                const active = selectedRarity === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSelectedRarity(r)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {meta.label}
                    {meta.setName ? ` · ${meta.setName}` : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto max-h-[520px] overflow-y-auto border-t border-slate-100">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-2.5 px-4">Gear Lv</th>
                  <th className="py-2.5 px-4 text-right">Weapon ATK (+0)</th>
                  <th className="py-2.5 px-4 text-right">Armor / Sub Base (+0)</th>
                  <th className="py-2.5 px-4 text-right">Additional Total</th>
                  <th className="py-2.5 px-4 text-right">Exclusive Wep ATK (+0)</th>
                  <th className="py-2.5 px-4 text-right">Exclusive Add Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-xs tabular-nums">
                {raritySeriesRows.map((row) => (
                  <tr key={row.lv} className="hover:bg-slate-50/70">
                    <td className="py-2 px-4 font-semibold text-slate-900">Lv {row.lv}</td>
                    <td className="py-2 px-4 text-right text-slate-800">
                      {row.wep.toLocaleString('en-US')}
                    </td>
                    <td className="py-2 px-4 text-right text-slate-800">
                      {row.armor.toLocaleString('en-US')}
                    </td>
                    <td className="py-2 px-4 text-right text-sky-700">
                      {row.add.toLocaleString('en-US')}
                    </td>
                    <td className="py-2 px-4 text-right text-amber-700">
                      {row.exclWep !== null ? row.exclWep.toLocaleString('en-US') : '—'}
                    </td>
                    <td className="py-2 px-4 text-right text-amber-700">
                      {row.exclAdd !== null ? row.exclAdd.toLocaleString('en-US') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Enhancement */}
      {subTab === 'enhancement' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Koefisien Enhancement (+1 s/d +1000) & Biaya Akumulatif
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Dari EquipmentReinforcementParameterMB & EquipmentReinforcementMaterialMB. Biaya Armor = tepat 50% Weapon.
              </p>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setEnhStepView('milestones')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  enhStepView === 'milestones'
                    ? 'bg-sky-600 text-white'
                    : 'border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Milestone +1..+1000
              </button>
              <button
                type="button"
                onClick={() => setEnhStepView('high')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  enhStepView === 'high'
                    ? 'bg-sky-600 text-white'
                    : 'border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Rentang +600..+1000
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[520px] overflow-y-auto border-t border-slate-100">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-2.5 px-4">Enh Lv</th>
                  <th className="py-2.5 px-4 text-right">Multiplier</th>
                  <th className="py-2.5 px-4 text-right">Wep Gold (Kumulatif)</th>
                  <th className="py-2.5 px-4 text-right">Wep Water</th>
                  <th className="py-2.5 px-4 text-right">Wep Elixir</th>
                  <th className="py-2.5 px-4 text-right">Armor Elixir (50%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-xs tabular-nums">
                {enhancementLevels.map((row) => (
                  <tr
                    key={row.lv}
                    className={
                      row.lv === 60 || row.lv === 240 || row.lv === 500
                        ? 'bg-amber-50/70'
                        : 'hover:bg-slate-50/70'
                    }
                  >
                    <td className="py-2 px-4 font-semibold text-slate-900">+{row.lv}</td>
                    <td className="py-2 px-4 text-right text-sky-700 font-semibold">
                      ×{row.coeff.toFixed(4)}
                    </td>
                    <td className="py-2 px-4 text-right text-slate-700">
                      {row.wepCost.gold.toLocaleString('en-US')}
                    </td>
                    <td className="py-2 px-4 text-right text-slate-700">
                      {row.wepCost.water.toLocaleString('en-US')}
                    </td>
                    <td className="py-2 px-4 text-right text-amber-700">
                      {row.wepCost.elixir.toLocaleString('en-US')}
                    </td>
                    <td className="py-2 px-4 text-right text-slate-600">
                      {row.armorCost.elixir.toLocaleString('en-US')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Holy & Dark Augments */}
      {subTab === 'augments' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Holy Augment (聖装 · %) vs Dark Augment (魔装 · Flat) Lv 0–40
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Holy Augment menggunakan basis points (6,000 = 60.0%). Dark Augment langsung menambah Flat stat.
            </p>
          </div>
          <div className="overflow-x-auto max-h-[520px] overflow-y-auto border-t border-slate-100">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-2.5 px-3">Lv</th>
                  <th className="py-2.5 px-3 text-right">EXP Total</th>
                  <th className="py-2.5 px-3 text-right">Holy Wep ATK%</th>
                  <th className="py-2.5 px-3 text-right">Holy Hands CritDmg</th>
                  <th className="py-2.5 px-3 text-right">Holy Feet Drain</th>
                  <th className="py-2.5 px-3 text-right">Dark Wep ATK</th>
                  <th className="py-2.5 px-3 text-right">Dark Body Break</th>
                  <th className="py-2.5 px-3 text-right">Dark Feet HP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-xs tabular-nums">
                {masterData.holyAugment.map((h, i) => {
                  const d = masterData.darkAugment[i];
                  return (
                    <tr key={h.lv} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 font-semibold text-slate-900">Lv {h.lv}</td>
                      <td className="py-2 px-3 text-right text-slate-500">{h.exp}</td>
                      <td className="py-2 px-3 text-right text-amber-700">
                        +{(h.weaponAtkPct / 100).toFixed(1)}%
                      </td>
                      <td className="py-2 px-3 text-right text-amber-700">
                        +{(h.gauntletCritDmgPct / 100).toFixed(1)}%
                      </td>
                      <td className="py-2 px-3 text-right text-amber-700">
                        +{(h.shoesHpDrainPct / 100).toFixed(1)}%
                      </td>
                      <td className="py-2 px-3 text-right text-sky-700">
                        +{d.weaponAtk.toLocaleString('en-US')}
                      </td>
                      <td className="py-2 px-3 text-right text-sky-700">
                        +{d.armorDefBreak.toLocaleString('en-US')}
                      </td>
                      <td className="py-2 px-3 text-right text-sky-700">
                        +{d.shoesHp.toLocaleString('en-US')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. 14 Gear Sets */}
      {subTab === 'sets' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Seluruh 14 Series Gear Set Bonuses (EquipmentSetMB)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Exclusive Weapon ikut terhitung ke set dengan Rarity yang sama (SSR=Astaroth, UR=Michael, LR=Metatron).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Nama Set</th>
                  <th className="py-2.5 px-4">Tier Master</th>
                  <th className="py-2.5 px-4">2-Piece Bonus</th>
                  <th className="py-2.5 px-4">4-Piece Bonus</th>
                  <th className="py-2.5 px-4">6-Piece Bonus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {masterData.sets.map((s) => {
                  const fmt = (count: number) => {
                    const ef = s.effects.find((e) => e.count === count);
                    if (!ef) return '—';
                    if (ef.base) {
                      return formatParamChangeText(
                        true,
                        ef.base.BaseParameterType,
                        ef.base.ChangeParameterType,
                        ef.base.Value
                      );
                    }
                    if (ef.battle) {
                      return formatParamChangeText(
                        false,
                        ef.battle.BattleParameterType,
                        ef.battle.ChangeParameterType,
                        ef.battle.Value
                      );
                    }
                    return '—';
                  };
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900">{s.name}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500">{s.memo}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-800">{fmt(2)}</td>
                      <td className="py-3 px-4 font-mono text-xs text-sky-700 font-semibold">
                        {fmt(4)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-amber-700 font-semibold">
                        {fmt(6)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. 16 Runes */}
      {subTab === 'runes' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Semua 16 Tipe Rune (SphereMB · Lv 1–15)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                9 Attack Runes (Weapon, Accessory, Gauntlet) · 7 Defense Runes (Helmet, Armor, Shoes).
              </p>
            </div>
            <input
              type="search"
              placeholder="Cari nama rune (SPD, Break, ATK...)"
              value={runeSearch}
              onChange={(e) => setRuneSearch(e.target.value)}
              className="w-64 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Rune</th>
                  <th className="py-2.5 px-3">Sisi</th>
                  <th className="py-2.5 px-2 text-right">Lv 1</th>
                  <th className="py-2.5 px-2 text-right">Lv 5</th>
                  <th className="py-2.5 px-2 text-right">Lv 8</th>
                  <th className="py-2.5 px-2 text-right">Lv 9</th>
                  <th className="py-2.5 px-2 text-right">Lv 10</th>
                  <th className="py-2.5 px-2 text-right">Lv 12</th>
                  <th className="py-2.5 px-2 text-right">Lv 15</th>
                  <th className="py-2.5 px-3 text-right">Efisiensi Lv8→9</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-xs tabular-nums">
                {filteredRunes.map((r) => {
                  const eff8to9 = ((r.values[8] / (2 * r.values[7])) * 100).toFixed(1);
                  return (
                    <tr key={r.categoryId} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-900">
                        {r.name}
                      </td>
                      <td className="py-2.5 px-3 font-sans text-slate-600">
                        {r.isAttack ? 'Attack (Kiri)' : 'Defense (Kanan)'}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-700">
                        {r.values[0].toLocaleString('en-US')}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-700">
                        {r.values[4].toLocaleString('en-US')}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-700">
                        {r.values[7].toLocaleString('en-US')}
                      </td>
                      <td className="py-2.5 px-2 text-right text-sky-700 font-semibold">
                        {r.values[8].toLocaleString('en-US')}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-700">
                        {r.values[9].toLocaleString('en-US')}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-700">
                        {r.values[11].toLocaleString('en-US')}
                      </td>
                      <td className="py-2.5 px-2 text-right text-amber-700 font-semibold">
                        {r.values[14].toLocaleString('en-US')}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-600">{eff8to9}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. Findings */}
      {subTab === 'findings' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {RESEARCH_FINDINGS.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono text-sky-700">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.source}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{item.keyTakeaway}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-800 break-words">
                {item.formula}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
