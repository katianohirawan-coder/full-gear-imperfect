import { useState } from 'react';
import { ArrowRight, ChevronRight, Layers, Sparkles } from 'lucide-react';
import { CONCEPT_NODES, ConceptNode, PipelineLayer } from '../data/researchCatalog';
import { SLOT_META, masterData } from '../engine/gearCalculator';
import { GearSlotId } from '../engine/types';

interface ConceptMapViewProps {
  onOpenSandbox: () => void;
  onOpenFormulas: () => void;
}

const LAYER_LABELS: Record<PipelineLayer, { title: string; desc: string }> = {
  slot: {
    title: 'Tahap 1 · Komponen Per Slot Gear',
    desc: 'Stat lokal yang dihitung pada masing-masing dari 6 slot',
  },
  aggregate: {
    title: 'Tahap 2 · Agregasi Karakter & Pengali Global',
    desc: 'Set Bonus, Exclusive Passive, Base Param Conversion, Flat × %',
  },
  output: {
    title: 'Tahap 3 · Output Combat Power',
    desc: 'Konversi terbobot ke Character CP dan Party CP',
  },
};

export function ConceptMapView({ onOpenSandbox, onOpenFormulas }: ConceptMapViewProps) {
  const [selectedId, setSelectedId] = useState<string>('base-gear');
  const selectedNode: ConceptNode =
    CONCEPT_NODES.find((n) => n.id === selectedId) ?? CONCEPT_NODES[0];

  const slotNodes = CONCEPT_NODES.filter((n) => n.layer === 'slot');
  const aggNodes = CONCEPT_NODES.filter((n) => n.layer === 'aggregate');
  const outNodes = CONCEPT_NODES.filter((n) => n.layer === 'output');

  const isHighlightedEdge = (fromId: string, toId: string) =>
    fromId === selectedId || toId === selectedId;

  const slotRows: {
    slotId: GearSlotId;
    holyMax: string;
    darkMax: string;
    runeSide: string;
  }[] = [
    { slotId: 1, holyMax: 'ATK +60.0%', darkMax: 'ATK +105,000', runeSide: '9 Attack Runes' },
    { slotId: 2, holyMax: 'ACC +30.0%', darkMax: 'P. DEF +23,100', runeSide: '9 Attack Runes' },
    { slotId: 3, holyMax: 'CRIT DMG Boost +60.0%', darkMax: 'M. DEF +23,100', runeSide: '9 Attack Runes' },
    { slotId: 4, holyMax: 'P. CRIT DMG Cut +60.0%', darkMax: 'CRIT +11,500', runeSide: '7 Defense Runes' },
    { slotId: 5, holyMax: 'M. CRIT DMG Cut +60.0%', darkMax: 'DEF Break +4,950', runeSide: '7 Defense Runes' },
    { slotId: 6, holyMax: 'HP Drain +20.0%', darkMax: 'HP +693,000', runeSide: '7 Defense Runes' },
  ];

  return (
    <div className="space-y-10">
      {/* Hero Summary */}
      <section className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 lg:flex-row lg:items-end">
        <div className="max-w-3xl space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <span>ScobraCK/MementoMori-data</span>
            <span aria-hidden="true">·</span>
            <span>Riset wazu_019 & Mesin 3.1-no-gear</span>
            <span aria-hidden="true">·</span>
            <span>20 Baris Combat Power</span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
            Peta Konsep & Arsitektur Rumus Gear ke Combat Power
          </h1>
          <p className="text-[15px] leading-relaxed text-slate-600">
            Klik simpul mana saja pada diagram alur di bawah untuk memeriksa rumus matematis, urutan operasi
            Flat vs Percent, rujukan tabel Master, dan pengecualian pembulatan sebelum digabungkan ke kalkulator utamamu.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenFormulas}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Buka Tabel Master
          </button>
          <button
            type="button"
            onClick={onOpenSandbox}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Uji di Sandbox</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Two-Column Interactive Pipeline + Inspector */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left Stage: Pipeline Diagram */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-sky-600" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">
                Diagram Alur Pemrosesan Stat Gear
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              8 Simpul Aktif
            </span>
          </div>

          <div className="space-y-6">
            {/* Layer 1 */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  {LAYER_LABELS.slot.title}
                </span>
                <span className="text-xs text-slate-500">{LAYER_LABELS.slot.desc}</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {slotNodes.map((node) => {
                  const active = node.id === selectedId;
                  const connected =
                    node.nextNodeIds.includes(selectedId) ||
                    selectedNode.nextNodeIds.includes(node.id);
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => setSelectedId(node.id)}
                      className={`group text-left rounded-lg border p-3.5 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600 ${
                        active
                          ? 'border-sky-600 bg-sky-50/70'
                          : connected
                          ? 'border-sky-300 bg-white hover:border-sky-400'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-sky-700 tabular-nums">
                          {node.order}
                        </span>
                        <ChevronRight
                          className={`h-3.5 w-3.5 transition-transform ${
                            active
                              ? 'translate-x-0.5 text-sky-600'
                              : 'text-slate-400 group-hover:text-slate-600'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900">
                        {node.title}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                        {node.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Flow Connector 1 -> 2 */}
            <div className="flex items-center justify-center py-0.5" aria-hidden="true">
              <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
                <span className="h-px w-16 bg-slate-200" />
                <span>BaseParam Flat & BattleParam Flat/Pct → Tahap 2</span>
                <span className="h-px w-16 bg-slate-200" />
              </div>
            </div>

            {/* Layer 2 */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  {LAYER_LABELS.aggregate.title}
                </span>
                <span className="text-xs text-slate-500">{LAYER_LABELS.aggregate.desc}</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {aggNodes.map((node) => {
                  const active = node.id === selectedId;
                  const connected =
                    isHighlightedEdge(node.id, selectedId) &&
                    (node.nextNodeIds.includes(selectedId) ||
                      selectedNode.nextNodeIds.includes(node.id));
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => setSelectedId(node.id)}
                      className={`group text-left rounded-lg border p-3.5 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600 ${
                        active
                          ? 'border-sky-600 bg-sky-50/70'
                          : connected
                          ? 'border-sky-300 bg-white hover:border-sky-400'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-sky-700 tabular-nums">
                          {node.order}
                        </span>
                        <ChevronRight
                          className={`h-3.5 w-3.5 transition-transform ${
                            active
                              ? 'translate-x-0.5 text-sky-600'
                              : 'text-slate-400 group-hover:text-slate-600'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900">
                        {node.title}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                        {node.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Flow Connector 2 -> 3 */}
            <div className="flex items-center justify-center py-0.5" aria-hidden="true">
              <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
                <span className="h-px w-16 bg-slate-200" />
                <span>19 Final Battle Parameters + BaseParamSum → Tahap 3</span>
                <span className="h-px w-16 bg-slate-200" />
              </div>
            </div>

            {/* Layer 3 */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  {LAYER_LABELS.output.title}
                </span>
                <span className="text-xs text-slate-500">{LAYER_LABELS.output.desc}</span>
              </div>
              {outNodes.map((node) => {
                const active = node.id === selectedId;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedId(node.id)}
                    className={`w-full text-left rounded-lg border p-4 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-600 ${
                      active
                        ? 'border-amber-500 bg-amber-50/70'
                        : 'border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-mono font-semibold text-amber-700 tabular-nums">
                          <span>{node.order}</span>
                          <span aria-hidden="true">·</span>
                          <span>Output Terverifikasi</span>
                        </div>
                        <div className="mt-1 text-base font-bold text-slate-900">
                          {node.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-600">{node.subtitle}</div>
                      </div>
                      <Sparkles className="h-5 w-5 text-amber-600 shrink-0" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
            <span>Urutan eksekusi: Flat & BaseParam dijumlahkan sebelum seluruh pengali %.</span>
            <span className="font-mono tabular-nums">
              {masterData.reinforcementCoefficients.length - 1} Enh Lv · {masterData.sets.length} Sets ·{' '}
              {masterData.runes.length} Runes
            </span>
          </div>
        </div>

        {/* Right Inspector: Selected Node Details */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 flex flex-col justify-between space-y-5">
          <div className="space-y-5">
            <div className="border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-sky-700 tabular-nums">
                <span>Simpul {selectedNode.order}</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-500 font-sans">
                  {selectedNode.masterTables.join(' / ')}
                </span>
              </div>
              <h3 className="mt-1.5 text-xl font-bold text-slate-900">
                {selectedNode.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {selectedNode.summary}
              </p>
            </div>

            {/* Formula Box */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="text-xs font-semibold text-slate-700">Rumus Inti</div>
              <div className="font-mono text-xs leading-relaxed text-slate-900 break-words tabular-nums">
                {selectedNode.formulaLatex}
              </div>
              <div className="border-t border-slate-200 pt-2 font-mono text-[11px] leading-relaxed text-slate-600 break-words">
                {selectedNode.formulaCode}
              </div>
            </div>

            {/* Mechanics */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-800">Mekanik & Aturan Master</h4>
              <ul className="space-y-2 text-sm text-slate-600">
                {selectedNode.details.map((item, idx) => (
                  <li key={idx} className="flex gap-2.5 leading-relaxed">
                    <span className="font-mono text-xs text-slate-400 pt-0.5 tabular-nums">
                      {idx + 1}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Edge Cases */}
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <h4 className="text-xs font-semibold text-amber-800">
                Catatan Khusus & Edge Cases
              </h4>
              <ul className="space-y-2 text-xs leading-relaxed text-slate-600">
                {selectedNode.edgeCases.map((ec, idx) => (
                  <li key={idx} className="rounded-md bg-amber-50/70 px-3 py-2 text-slate-700">
                    {ec}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 flex items-center justify-between text-xs text-slate-500">
            <span>
              Alur lanjutan:{' '}
              {selectedNode.nextNodeIds.length > 0
                ? selectedNode.nextNodeIds
                    .map((id) => CONCEPT_NODES.find((n) => n.id === id)?.title)
                    .join(', ')
                : 'Output Akhir (Character & Party CP)'}
            </span>
          </div>
        </div>
      </section>

      {/* 6-Slot Architectural Mapping Table */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Pemetaan Lengkap 6 Slot Gear MementoMori
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbandingan stat utama, faktor PerformancePoint (武具固有値), Holy Augment (聖装), Dark Augment (魔装), dan sisi Rune.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            6 Slot · Maks 24 Rune Socket
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Slot</th>
                <th className="py-3 px-4">Base Stat (Enhanced)</th>
                <th className="py-3 px-4 text-right">Faktor PP</th>
                <th className="py-3 px-4">Holy Augment (Lv 40)</th>
                <th className="py-3 px-4">Dark Augment (Lv 40)</th>
                <th className="py-3 px-6">Tipe Rune Diizinkan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {slotRows.map(({ slotId, holyMax, darkMax, runeSide }) => {
                const meta = SLOT_META[slotId];
                return (
                  <tr key={slotId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                        0{slotId}
                      </span>
                      {meta.name}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-800">
                      {meta.primaryStatLabel}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                      ×{meta.performanceFactor.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-amber-700 tabular-nums">
                      {holyMax}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-sky-700 tabular-nums">
                      {darkMax}
                    </td>
                    <td className="py-3.5 px-6 text-xs text-slate-600">{runeSide}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
