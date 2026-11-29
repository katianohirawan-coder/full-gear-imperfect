import { useMemo, useState } from 'react';
import { ConceptMapView } from './components/ConceptMapView';
import { FormulaExplorerView } from './components/FormulaExplorerView';
import { GearSandboxView } from './components/GearSandboxView';
import { IntegrationSchemaView } from './components/IntegrationSchemaView';
import { ActiveTab, TopBar } from './components/TopBar';
import { PRESET_LOADOUTS } from './data/researchCatalog';
import { createEmptyUniversalModifiers } from './engine/arcanaCalculator';
import { CHARACTERS, getRaritiesForCharacter } from './engine/memento';
import { GearSlotConfig, UnifiedEngineConfig } from './engine/types';
import { calculateUnifiedStats } from './engine/unifiedEngine';

function createInitialConfig(): UnifiedEngineConfig {
  const defaultChar = CHARACTERS[0];
  const rars = getRaritiesForCharacter(defaultChar);
  const initialRarity = rars[0];
  const nakedSlots = PRESET_LOADOUTS.find((p) => p.id === 'empty-naked')?.slots ?? PRESET_LOADOUTS[0].slots;

  return {
    character: defaultChar,
    rarity: initialRarity,
    level: 1,
    subLevel: 0,
    mode: 'account_mirror',
    playerRank: 1,
    arcanaSelections: {},
    manualModifiers: createEmptyUniversalModifiers(),
    baseOverride: {
      enabled: false,
      str: 0,
      dex: 0,
      mag: 0,
      sta: 0,
      baseSpeed: defaultChar.baseSpeed,
    },
    partyElementBonus: 'none',
    exclusiveTierIndex: -1,
    gearSlots: nakedSlots.map((s) => ({
      ...s,
      enabled: false,
      runes: [...s.runes] as GearSlotConfig['runes'],
    })),
    roundingMethod: 'floor_grand',
    defRatioMode: 'exact_fraction',
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('concept-map');
  const [config, setConfig] = useState<UnifiedEngineConfig>(() => createInitialConfig());

  const calculationResult = useMemo(() => calculateUnifiedStats(config), [config]);

  const handleExportJson = () => {
    setActiveTab('integration');
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onExportJson={handleExportJson}
      />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-6 py-8">
        {activeTab === 'concept-map' && (
          <ConceptMapView
            onOpenSandbox={() => setActiveTab('sandbox')}
            onOpenFormulas={() => setActiveTab('formulas')}
          />
        )}
        {activeTab === 'formulas' && <FormulaExplorerView />}
        {activeTab === 'sandbox' && (
          <GearSandboxView
            config={config}
            onChangeConfig={setConfig}
            result={calculationResult}
          />
        )}
        {activeTab === 'integration' && (
          <IntegrationSchemaView config={config} result={calculationResult} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500">
          <span>
            MementoMori Gear & Combat Power Lab · Referensi Master ScobraCK, Riset wazu_019 & 3.1-no-gear
          </span>
          <span className="font-mono tabular-nums">
            EquipmentMB · SphereMB · EquipmentSetMB · SacredTreasureMB
          </span>
        </div>
      </footer>
    </div>
  );
}
