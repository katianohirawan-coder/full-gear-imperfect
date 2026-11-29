import { CharacterBaseStub, GearSlotConfig } from '../engine/types';

export type PipelineLayer = 'slot' | 'aggregate' | 'output';

export interface ConceptNode {
  id: string;
  order: string;
  layer: PipelineLayer;
  title: string;
  subtitle: string;
  masterTables: string[];
  summary: string;
  formulaLatex: string;
  formulaCode: string;
  details: string[];
  edgeCases: string[];
  nextNodeIds: string[];
}

export const CONCEPT_NODES: ConceptNode[] = [
  {
    id: 'base-gear',
    order: '01',
    layer: 'slot',
    title: 'Base Gear & Enhancement',
    subtitle: 'Rarity, Gear Level, Slot Factor & +Lv Coefficient',
    masterTables: ['EquipmentMB', 'EquipmentReinforcementParameterMB', 'EquipmentReinforcementMaterialMB'],
    summary:
      'Setiap slot Gear memiliki satu Base Stat utama yang dikalikan koefisien Enhancement (+0 hingga +1000). Nilai dasar tumbuh linear terhadap Gear Level dan memiliki rasio tetap antar Rarity.',
    formulaLatex: 'EnhancedBase = floor(BaseValue(Slot, Category, Rarity, GearLv) × ReinforcementCoeff(EnhLv))',
    formulaCode:
      'Weapon = 2.0× ArmorBase (2.3× jika Exclusive) | R:SR:SSR:UR:LR = 1.0 : 1.3 : 1.714 : 2.571 : 3.086',
    details: [
      'Slot 1 (Weapon) = ATK · Slot 2 (Accessory) = Debuff RES · Slot 3 & 6 (Gauntlet & Shoes) = DEF · Slot 4 (Helmet) = P. DEF · Slot 5 (Armor) = M. DEF.',
      'Series Gear Rarity R (Naamah) = 1.00× · SR (Sandalphon) = 1.30× · SSR (Astaroth) = ~1.714× · UR (Michael) = ~2.571× · LR (Metatron) = ~3.086× (atau 1.8× dari Satan).',
      'Enhancement hanya mengalikan Base Stat utama dan sama sekali tidak memengaruhi Additional Parameter (Refinement).',
      'Biaya Enhancement Armor/Accessory selalu tepat 50% (1/2) dari biaya Weapon pada +Lv yang sama.',
    ],
    edgeCases: [
      'Enhancement +60 memberi koefisien 1.90× dengan 0 Upgrade Elixir (hanya Water + Gold).',
      'Setelah +240 (5.9342×), efisiensi Upgrade Elixir per kenaikan stat menurun karena syarat Elixir per +10Lv melonjak.',
      'PerformancePoint (武具固有値) = floor(Base_Lv0 × SlotFactor) + floor(AddTotal × 2.5), di mana SlotFactor: Weapon=2.0, Hands/Feet=2.33, Head/Body=1.5, Sub=1.0.',
    ],
    nextNodeIds: ['augments', 'battle-bucket'],
  },
  {
    id: 'refinement',
    order: '02',
    layer: 'slot',
    title: 'Refinement (Additional Stats)',
    subtitle: 'Distribusi STR, DEX, MAG, STA & Batas Maks 60%',
    masterTables: ['EquipmentMB (AdditionalParameterTotal)', 'EquipmentExclusiveEffectMB'],
    summary:
      'Total tambahan Base Parameter ditentukan oleh Rarity dan Gear Level (tumbuh linear) lalu didistribusikan ke 4 atribut (STR, DEX, MAG, STA) dengan batas maksimum 60% pada satu atribut.',
    formulaLatex: 'Alloc(stat_i) ≤ floor(AdditionalParameterTotal × 0.60),   Σ Alloc = AdditionalParameterTotal',
    formulaCode:
      'Exclusive Weapon memiliki AdditionalParameterTotal = 1.15× Series Armor/Weapon pada Lv & Rarity setara',
    details: [
      'Normal Gear Lv 1–180 membuka jumlah sub-stat bertahap: D=0, C=1, B=2, A=3, S=4 sub-stat. Series Gear Lv 180+ selalu memiliki 4 sub-stat.',
      'Saat berevolusi naik Gear Level, tambahan poin baru dibagikan rata (~25% per stat), sehingga rasio 60% akan turun sedikit dan perlu di-Refinement ulang bila mengejar min-max.',
      'Prioritas utama Refinement untuk Attacker adalah Job-matching stat (Warrior=STR, Sniper=DEX, Sorcerer=MAG) hingga mendekati 60%, disusul STA untuk HP & CRIT RES.',
    ],
    edgeCases: [
      'Anomali 武具図鑑 (Equipment Index): 図鑑 menampilkan floor(Total / 4) per stat, sedangkan item asli di inventaris mendistribusikan sisa pembagian (modulo 4) secara acak sehingga total aktual bisa lebih besar 1–3 poin.',
      'Refinement tidak terpengaruh oleh Enhancement (+Lv), tetapi sangat memengaruhi ATK dan Combat Power karena masuk ke basis konversi Base Parameter sebelum multiplier % bekerja.',
    ],
    nextNodeIds: ['base-conversion'],
  },
  {
    id: 'augments',
    order: '03',
    layer: 'slot',
    title: 'Holy & Dark Augments',
    subtitle: 'Legend Sacred Treasure (%) & Matchless Sacred Treasure (Flat)',
    masterTables: ['EquipmentLegendSacredTreasureMB', 'EquipmentMatchlessSacredTreasureMB'],
    summary:
      'Setiap slot memiliki sepasang augment independen Lv 0–40: Dark Augment (魔装) memberi Flat Battle Parameter, sedangkan Holy Augment (聖装) memberi Percent Multiplier.',
    formulaLatex: 'SlotAugment = DarkFlat(Slot, DarkLv)  +  HolyPct(Slot, HolyLv) / 10000',
    formulaCode:
      'Weapon Dark Lv40 = +105,000 ATK | Weapon Holy Lv40 = +60.00% ATK (6,000 bp)',
    details: [
      'Holy Augment (Legend Sacred Treasure): Weapon = ATK% (maks 60%), Accessory = ACC% (maks 30%), Gauntlet = CRIT DMG Boost (maks +60%), Helmet = P. CRIT DMG Cut (maks +60%), Armor = M. CRIT DMG Cut (maks +60%), Shoes = HP Drain (maks +20%).',
      'Dark Augment (Matchless Sacred Treasure): Weapon = Flat ATK (maks 105,000), Accessory = Flat P. DEF (23,100), Gauntlet = Flat M. DEF (23,100), Helmet = Flat CRIT (11,500), Armor = Flat DEF Break (4,950), Shoes = Flat HP (693,000).',
      'Dark Augment masuk ke penjumlahan Flat sebelum dikalikan total persentase (%), sedangkan Holy Augment langsung menambah pool %.',
    ],
    edgeCases: [
      'Holy Augment pada Gauntlet, Helmet, Armor, dan Shoes menambah stat persentase langsung (CRIT DMG Boost/Cut, HP Drain) yang berbobot tinggi di Combat Power (2,000 CP per 1% Crit Dmg, 1,500 CP per 1% Drain).',
      'Dark Augment Armor Lv 40 memberi +4,950 DEF Break yang krusial di PvP/PvE, namun dihitung 4,950 × 7 = +34,650 CP saja.',
    ],
    nextNodeIds: ['battle-bucket'],
  },
  {
    id: 'runes',
    order: '04',
    layer: 'slot',
    title: 'Runes (Spheres)',
    subtitle: '24 Socket (Kiri 9 Tipe Attack · Kanan 7 Tipe Defense · Lv 1–15)',
    masterTables: ['SphereMB', 'TradeShopSphereMB'],
    summary:
      'Total 6 slot Gear × 4 socket = 24 Rune maksimal. Sisi kiri (Weapon, Accessory, Gauntlet) khusus 9 Attack Runes; sisi kanan (Helmet, Armor, Shoes) khusus 7 Defense Runes.',
    formulaLatex: 'RuneBonus = Σ SphereValue(CategoryId, Lv),   dilarang duplikat CategoryId pada slot yang sama',
    formulaCode:
      'BaseParam Runes (STR/DEX/MAG/STA) → Base Pool | BattleParam Runes (ATK/SPD/PM.DEF Break/HP/dll) → Flat Pool',
    details: [
      '9 Attack Runes: STR, DEX, MAG, ATK, PM. DEF Break, ACC, CRIT, Debuff ACC, SPD (maks 3× SPD Rune karena hanya bisa 1 per slot sisi kiri).',
      '7 Defense Runes: STA, HP, P. DEF, M. DEF, EVD, CRIT RES, Debuff RES.',
      'Semua nilai Rune bersifat Flat Addition (ditambahkan sebelum seluruh pengali % seperti Holy Augment, Set Bonus, dan Party Element Bonus).',
    ],
    edgeCases: [
      'Atenuasi Sintesis (wazu_019): menggabungkan 2 Rune Lv N menjadi 1 Rune Lv N+1 hampir selalu menghasilkan nilai total < 2× (khususnya PM. DEF Break & SPD mengalami penyusutan ~15% per merge). Jangan merge jika socket masih kosong.',
      'PM. DEF Break Rune Lv 9 = 2,200 (×7 = 15,400 CP), jauh lebih kecil CP-nya dibanding ACC/EVD Rune Lv 9 = 59,300 (×1 = 59,300 CP), walau PM. DEF Break jauh lebih mematikan di pertarungan.',
    ],
    nextNodeIds: ['base-conversion', 'battle-bucket'],
  },
  {
    id: 'exclusive-set',
    order: '05',
    layer: 'aggregate',
    title: 'Set Bonus, Exclusive & Synchro',
    subtitle: 'Efek 2/4/6-Piece, Exclusive Weapon Passive & Weapon Synchro',
    masterTables: ['EquipmentSetMB', 'EquipmentExclusiveEffectMB', 'EquipmentSynchroGroupMB'],
    summary:
      'Menggabungkan bonus set dari Series/Exclusive Gear (2, 4, atau 6 potong) dan efek pasif karakter dari Exclusive Weapon yang membuka tier di SSR180 → SSR200 → SSR220 → SSR240 → UR → LR.',
    formulaLatex: 'SetActive = Σ Effect(SetId, count ≥ reqCount)  +  ExclusivePassive(CharId, Tier)',
    formulaCode:
      'Metatron LR: 2pc DEF Break +7,000 | 4pc STA +30% | 6pc ATK +20%',
    details: [
      'Exclusive Weapon (Category 3) dihitung sebagai bagian dari set Rarity setara (SSR=Astaroth, UR=Michael, LR=Metatron) sehingga tetap memicu 2/4/6-piece Set Bonus.',
      'Kombinasi populer endgame: 4-pc Michael/Metatron (untuk STA +20%/+30% & DEF Break) + 2-pc Satan/Michael (untuk HP +25% atau ATK +16%).',
      'Weapon Synchro menyamakan level efektif Exclusive Weapon dengan level terendah dari 2–5 senjata utama di Base Slots, menghemat ratusan Magic Crystal.',
    ],
    edgeCases: [
      'Catatan penting Set 4-pc UR/LR: bonusnya menaikkan STA (+20% / +30%) pada lapisan Base Parameter, bukan hanya HP% — sehingga menaikkan HP sekaligus CRIT RES secara proporsional.',
      'Di pertarungan, Exclusive Weapon pasif aktif penuh hanya jika dikenakan oleh karakter pemiliknya (tetap dihitung di stat dasar jika dipakai untuk simulasi stat umum).',
    ],
    nextNodeIds: ['base-conversion', 'battle-bucket'],
  },
  {
    id: 'base-conversion',
    order: '06',
    layer: 'aggregate',
    title: 'Konversi Base Parameter',
    subtitle: 'STR, DEX, MAG, STA → Stat Tempur Turunan',
    masterTables: ['CharacterPotentialMB', 'CharacterPotentialCoefficientMB'],
    summary:
      'Seluruh sumber Base Parameter (Character Base + Refinement Gear + Rune STR/DEX/MAG/STA + Set/Exclusive Flat) dikalikan multiplier BaseParam% lalu dikonversi menjadi Battle Parameters.',
    formulaLatex: 'FinalBase(p) = floor((CharBase(p) + Refine(p) + RuneBase(p) + SetFlat(p)) × (1 + BasePctBp(p)/10000))',
    formulaCode:
      'STR → P.DEF +1, ACC +0.5 | DEX → EVD +0.5, CRIT +0.5 | MAG → M.DEF +1, DebuffACC +0.5 | STA → HP +10, CRIT RES +0.5 | JobStat → ATK +1',
    details: [
      'Setiap 1 poin Base Parameter otomatis menghasilkan +2.0 Combat Power dasar dari stat turunannya sebelum pengali %.',
      'Jika Base Parameter cocok dengan Job karakter (Warrior=STR, Sniper=DEX, Sorcerer=MAG), setiap +1 poin juga menambah ATK +1 (+2.0 CP dasar lagi = +4.0 CP total sebelum % & SPD).',
      'Total seluruh 4 Base Parameter (BaseParamSum = STR + DEX + MAG + STA) menentukan bobot konversi SPD ke Combat Power.',
    ],
    edgeCases: [
      'Karena multiplier ATK% (Holy Augment + Exclusive + Set + Party) hanya mengalikan ATK hasil turunan, Job-matching stat memberi lonjakan Combat Power jauh lebih besar daripada stat non-Job.',
    ],
    nextNodeIds: ['battle-bucket'],
  },
  {
    id: 'battle-bucket',
    order: '07',
    layer: 'aggregate',
    title: 'Agregasi Flat × Percent',
    subtitle: 'Urutan Operasi Pengali Global & Party Element Bonus',
    masterTables: ['ElementBonusMB', 'EquipmentLegendSacredTreasureMB', 'EquipmentSetMB'],
    summary:
      'Seluruh sumber Flat (Character + Turunan BaseParam + Enhanced Gear Base + Dark Augment + Battle Rune + Set/Exclusive Flat) dijumlahkan terlebih dahulu, baru dikalikan total seluruh % Bonus secara aditif.',
    formulaLatex: 'FinalATK = floor((Derived + EquipBase + Dark + ATKRune + ArcFlat) × (1 + ΣPctBp/10000)) + RankATK',
    formulaCode:
      'PctBp = HolyAugment% + Exclusive% + SetBonus% + Arcana% + Rank660+% | RankHP ikut di Flat Pool, RankATK ditambah di akhir',
    details: [
      'Seluruh persentase di Master table menggunakan satuan basis points (10,000 = 100%; contoh: 2,500 = +25.00%).',
      'Penting (wazu_019 プレイヤーランク): Bonus Flat HP dari Player Rank ikut masuk ke Flat Pool (dikalikan HP%), sedangkan Bonus Flat ATK dari Player Rank ditambahkan di paling akhir setelah pengali % (Holy Augment, Exclusive, Set, Arcana%).',
      'Party Element Bonus (Regular 3/3+2/4/5) menambahkan +10% hingga +25% HP & ATK secara aditif ke pengali D di pertarungan (tidak aktif di layar stat 1 karakter).',
      'Stat bertipe Persen Langsung (CRIT DMG Boost, P/M CRIT DMG Cut, Counter, HP Drain) dijumlahkan langsung dalam basis points tanpa basis Flat awal.',
    ],
    edgeCases: [
      'Party Chaos (冥) memberi bonus unik bertahap 1..5 anggota: 1=+25% DEF, 2=+5% HP Drain, 3=+1,000 DEF Break, 4=+10% Counter, 5=+30% CRIT DMG Boost. Chaos 5-member tidak mendapat bonus ATK%/HP%, sehingga CP tampak ~10% lebih rendah.',
    ],
    nextNodeIds: ['combat-power'],
  },
  {
    id: 'combat-power',
    order: '08',
    layer: 'output',
    title: 'Formula Combat Power (戦闘力)',
    subtitle: 'Bobot Eksak 20 Baris CP (19 Battle Stats + Speed Coupling)',
    masterTables: ['Verifikasi Tabel Gambar wazu_019 (戦闘力１ & 戦闘力２) + 3.1-no-gear'],
    summary:
      'Combat Power dihitung sebagai penjumlahan terbobot dari seluruh Final Battle Parameters termasuk Damage Enhance (×7). Bobot stat konvensional bernilai tetap (DEF memakai rasio eksak 7/3 atau 2.33 pada ringkasan), sedangkan bobot SPD bergantung dinamis pada jumlah 4 Base Parameters.',
    formulaLatex: 'CP = floor( Σ_{s≠SPD} (FinalStat_s × Weight_s) + SPD × (BaseParamSum / 8000) )',
    formulaCode:
      'HP×0.05 | ATK×2 | DEF×7/3 | P/M.DEF×1.5 | CRIT/CRIT.RES×3 | DEF.Break/PM.Break/DmgEnh×7 | ACC/EVD/Debuff×1 | CRIT.DMG/Cut×2000/% | Counter/Drain×1500/%',
    details: [
      'Setiap 1% CRIT DMG Boost, P. CRIT DMG Cut, dan M. CRIT DMG Cut bernilai tepat +2,000 CP (terbukti di 戦闘力２: +30% CRIT DMG Boost = +60,000 CP).',
      'Setiap 1% HP Drain dan Counter bernilai tepat +1,500 CP (terbukti di 戦闘力２: +5% HP Drain = +7,500 CP, +10% Counter = +15,000 CP).',
      'Kontribusi SPD bersifat bilinear: semakin tinggi Level/Refinement/Rune Base (BaseParamSum), semakin mahal nilai 1 poin SPD dalam Combat Power.',
    ],
    edgeCases: [
      'Hubungan Augment × Rune: Dark Augment & Battle Rune berbagi Flat Pool (keduanya dikali Holy Augment %), Base Rune (STR/DEX/MAG/STA) masuk ke Derived Stats lalu ikut dikali Holy Augment %, sedangkan SPD Rune × Base Rune berinteraksi silang di Speed Coupling.',
      'Karena adanya perkalian silang antara Base/Rank/Arcana dan Gear (Holy/Set/Exclusive), kontribusi CP Gear tidak dapat disamakan dengan akun nyata tanpa menyertakan data karakter asli.',
    ],
    nextNodeIds: [],
  },
];

export interface ResearchFinding {
  id: string;
  title: string;
  category: string;
  source: string;
  keyTakeaway: string;
  formula: string;
}

export const RESEARCH_FINDINGS: ResearchFinding[] = [
  {
    id: 'pp-formula',
    title: 'Verifikasi Rumus PerformancePoint (武具固有値)',
    category: 'EquipmentMB',
    source: 'ScobraCK Master + wazu_019 (武具について１)',
    keyTakeaway:
      'Field PerformancePoint di EquipmentMB.json ternyata menggunakan bobot Combat Power dasar dari stat Lv0 (tanpa Enhancement) ditambah AdditionalParameterTotal × 2.5.',
    formula:
      'PerformancePoint = floor(BaseValue_Lv0 × Factor_Slot) + floor(AdditionalParameterTotal × 2.5)',
  },
  {
    id: 'refine-modulo',
    title: 'Pembulatan Refinement antara Equipment Index vs Item Asli',
    category: 'Refinement',
    source: 'wazu_019 (武具について４)',
    keyTakeaway:
      'Di Equipment Index, tiap sub-stat bernilai floor(AdditionalTotal / 4), sedangkan pada item aktual sisa pembagian (0–3 poin) dialokasikan ke atribut acak. Batas maksimum per stat saat Refinement adalah tepat 60% dari AdditionalTotal.',
    formula: 'MaxSingleSubStat = floor(AdditionalParameterTotal × 0.60)',
  },
  {
    id: 'rune-attenuation',
    title: 'Atenuasi Sintesis Rune (Mengapa Jangan Terburu-buru Merge)',
    category: 'SphereMB',
    source: 'wazu_019 (ルーンについて) + SphereMB.json',
    keyTakeaway:
      'Hampir seluruh Rune memiliki rasio pertumbuhan < 2.0× per kenaikan 1 level. Pada PM. DEF Break Rune (Lv 8 = 1,300 vs Lv 9 = 2,200), menggabungkan 2× Lv 8 justru menghilangkan 400 poin (efisiensi 84.6%). Rune probabilitas (ACC/EVD/CRIT) relatif aman hingga Lv 12.',
    formula: 'MergeEfficiency(Lv N → N+1) = Value(N+1) / (2 × Value(N))',
  },
  {
    id: 'chaos-cp-gap',
    title: 'Fenomena "Low CP" pada Party Chaos (冥属性)',
    category: 'ElementBonusMB',
    source: 'wazu_019 (戦闘力２) + ElementBonusMB.json',
    keyTakeaway:
      'Party 5 Regular mendapat +25% HP dan +25% ATK untuk seluruh tim, melipatgandakan bobot ATK×2 dan HP×0.05. Party 5 Chaos hanya mendapat DEF+25%, Drain+5%, DEF Break+1000, Counter+10%, CRIT DMG+30% untuk anggota Chaos, sehingga selisih CP bisa ~10% lebih rendah pada kekuatan setara.',
    formula: 'Chaos5 Flat CP Add ≈ 7,500 (Drain) + 7,000 (Break) + 15,000 (Counter) + 60,000 (CritDmg) + 25%×DEF×2.33',
  },
  {
    id: 'elixir-breakpoints',
    title: 'Titik Patah Biaya Upgrade Elixir (+60 & +240)',
    category: 'EquipmentReinforcementMaterialMB',
    source: 'wazu_019 (装備強化 素材必要量) + Master Table',
    keyTakeaway:
      'Enhancement +1 s/d +60 (1.90× stat dasar) tidak membutuhkan Upgrade Elixir sama sekali. Rentang +61 s/d +240 (5.9342×) memiliki rasio stat-per-Elixir paling hemat sebelum lonjakan biaya Elixir di +241+.',
    formula: 'ArmorCost(Lv) = floor(WeaponCost(Lv) / 2)',
  },
];

export const DEFAULT_CHARACTER_STUB: CharacterBaseStub = {
  name: 'Florence (Simulasi Lv 300)',
  job: 'Warrior',
  element: 'Crimson',
  characterLv: 300,
  baseParams: {
    1: 185000, // STR
    2: 145000, // DEX
    3: 110000, // MAG
    4: 165000, // STA
  },
  baseBattleFlat: {
    1: 240000, // Base HP flat
    2: 35000, // Base ATK flat
    19: 3250, // Base Character SPD
  },
  baseBattlePctBp: {
    1: 2500, // +25% HP from Arcana/Rank/Passives
    2: 3000, // +30% ATK from Arcana/Rank/Passives
  },
  partyElementBonus: 'regular_5',
  exclusiveCharacterId: 4, // Florence
  exclusiveTierIndex: 5, // LR
};

export const PRESET_LOADOUTS: {
  id: string;
  label: string;
  description: string;
  slots: GearSlotConfig[];
}[] = [
  {
    id: 'endgame-4satan-2michael',
    label: 'Endgame 2pc Metatron + 4pc Michael (Lv300 +300)',
    description: 'Kombinasi kompetitif populer: Exclusive Weapon LR + Accessory Metatron, 4 Armor Michael.',
    slots: [
      {
        slotId: 1,
        enabled: true,
        category: 'exclusive',
        rarity: 512,
        equipmentLv: 300,
        enhancementLv: 300,
        holyAugmentLv: 40,
        darkAugmentLv: 30,
        refinement: { strPct: 60, dexPct: 10, magPct: 5, staPct: 25 },
        runes: [
          { categoryId: 5, lv: 11 }, // PM. DEF Break
          { categoryId: 9, lv: 10 }, // SPD
          { categoryId: 4, lv: 11 }, // ATK
          { categoryId: 1, lv: 10 }, // STR
        ],
      },
      {
        slotId: 2,
        enabled: true,
        category: 'series',
        rarity: 512,
        equipmentLv: 300,
        enhancementLv: 240,
        holyAugmentLv: 25,
        darkAugmentLv: 20,
        refinement: { strPct: 60, dexPct: 10, magPct: 5, staPct: 25 },
        runes: [
          { categoryId: 5, lv: 11 },
          { categoryId: 9, lv: 10 },
          { categoryId: 4, lv: 10 },
          { categoryId: 6, lv: 10 }, // ACC
        ],
      },
      {
        slotId: 3,
        enabled: true,
        category: 'series',
        rarity: 256,
        equipmentLv: 300,
        enhancementLv: 280,
        holyAugmentLv: 30,
        darkAugmentLv: 20,
        refinement: { strPct: 58, dexPct: 10, magPct: 5, staPct: 27 },
        runes: [
          { categoryId: 5, lv: 10 },
          { categoryId: 9, lv: 10 },
          { categoryId: 4, lv: 10 },
          { categoryId: 1, lv: 10 },
        ],
      },
      {
        slotId: 4,
        enabled: true,
        category: 'series',
        rarity: 256,
        equipmentLv: 300,
        enhancementLv: 240,
        holyAugmentLv: 20,
        darkAugmentLv: 20,
        refinement: { strPct: 55, dexPct: 10, magPct: 5, staPct: 30 },
        runes: [
          { categoryId: 10, lv: 10 }, // STA
          { categoryId: 11, lv: 10 }, // HP
          { categoryId: 14, lv: 10 }, // EVD
          { categoryId: 15, lv: 9 }, // CRIT RES
        ],
      },
      {
        slotId: 5,
        enabled: true,
        category: 'series',
        rarity: 256,
        equipmentLv: 300,
        enhancementLv: 240,
        holyAugmentLv: 20,
        darkAugmentLv: 35,
        refinement: { strPct: 55, dexPct: 10, magPct: 5, staPct: 30 },
        runes: [
          { categoryId: 10, lv: 10 },
          { categoryId: 11, lv: 10 },
          { categoryId: 14, lv: 10 },
          { categoryId: 16, lv: 9 }, // Debuff RES
        ],
      },
      {
        slotId: 6,
        enabled: true,
        category: 'series',
        rarity: 256,
        equipmentLv: 300,
        enhancementLv: 280,
        holyAugmentLv: 20,
        darkAugmentLv: 25,
        refinement: { strPct: 58, dexPct: 10, magPct: 5, staPct: 27 },
        runes: [
          { categoryId: 10, lv: 10 },
          { categoryId: 11, lv: 10 },
          { categoryId: 14, lv: 10 },
          { categoryId: 12, lv: 9 }, // P.DEF
        ],
      },
    ],
  },
  {
    id: 'midgame-satan-240',
    label: 'Midgame Exclusive SSR + 4pc Satan (Lv240 +240)',
    description: 'Build umum pemain midgame sebelum transisi ke UR Michael & LR Metatron.',
    slots: [
      {
        slotId: 1,
        enabled: true,
        category: 'exclusive',
        rarity: 128,
        equipmentLv: 240,
        enhancementLv: 240,
        holyAugmentLv: 20,
        darkAugmentLv: 15,
        refinement: { strPct: 55, dexPct: 10, magPct: 10, staPct: 25 },
        runes: [
          { categoryId: 5, lv: 9 },
          { categoryId: 9, lv: 8 },
          { categoryId: 4, lv: 9 },
          { categoryId: 1, lv: 8 },
        ],
      },
      {
        slotId: 2,
        enabled: true,
        category: 'series',
        rarity: 64,
        equipmentLv: 240,
        enhancementLv: 120,
        holyAugmentLv: 10,
        darkAugmentLv: 5,
        refinement: { strPct: 50, dexPct: 15, magPct: 10, staPct: 25 },
        runes: [
          { categoryId: 5, lv: 8 },
          { categoryId: 9, lv: 8 },
          { categoryId: 4, lv: 8 },
          { categoryId: null, lv: 1 },
        ],
      },
      {
        slotId: 3,
        enabled: true,
        category: 'series',
        rarity: 128,
        equipmentLv: 240,
        enhancementLv: 200,
        holyAugmentLv: 15,
        darkAugmentLv: 10,
        refinement: { strPct: 55, dexPct: 10, magPct: 10, staPct: 25 },
        runes: [
          { categoryId: 5, lv: 8 },
          { categoryId: 9, lv: 8 },
          { categoryId: 4, lv: 8 },
          { categoryId: null, lv: 1 },
        ],
      },
      {
        slotId: 4,
        enabled: true,
        category: 'series',
        rarity: 64,
        equipmentLv: 240,
        enhancementLv: 160,
        holyAugmentLv: 10,
        darkAugmentLv: 10,
        refinement: { strPct: 45, dexPct: 15, magPct: 10, staPct: 30 },
        runes: [
          { categoryId: 10, lv: 8 },
          { categoryId: 11, lv: 8 },
          { categoryId: 14, lv: 8 },
          { categoryId: null, lv: 1 },
        ],
      },
      {
        slotId: 5,
        enabled: true,
        category: 'series',
        rarity: 128,
        equipmentLv: 240,
        enhancementLv: 160,
        holyAugmentLv: 10,
        darkAugmentLv: 15,
        refinement: { strPct: 45, dexPct: 15, magPct: 10, staPct: 30 },
        runes: [
          { categoryId: 10, lv: 8 },
          { categoryId: 11, lv: 8 },
          { categoryId: 14, lv: 8 },
          { categoryId: null, lv: 1 },
        ],
      },
      {
        slotId: 6,
        enabled: true,
        category: 'series',
        rarity: 128,
        equipmentLv: 240,
        enhancementLv: 200,
        holyAugmentLv: 10,
        darkAugmentLv: 10,
        refinement: { strPct: 50, dexPct: 15, magPct: 10, staPct: 25 },
        runes: [
          { categoryId: 10, lv: 8 },
          { categoryId: 11, lv: 8 },
          { categoryId: 14, lv: 8 },
          { categoryId: null, lv: 1 },
        ],
      },
    ],
  },
  {
    id: 'empty-naked',
    label: 'Reset Kosong (Tanpa Gear)',
    description: 'Menonaktifkan semua 6 slot Gear untuk mengisolasi Baseline Combat Power karakter.',
    slots: ([1, 2, 3, 4, 5, 6] as const).map((slotId) => ({
      slotId,
      enabled: false,
      category: slotId === 1 ? 'exclusive' : 'series',
      rarity: 128,
      equipmentLv: 240,
      enhancementLv: 0,
      holyAugmentLv: 0,
      darkAugmentLv: 0,
      refinement: { strPct: 25, dexPct: 25, magPct: 25, staPct: 25 },
      runes: [
        { categoryId: null, lv: 1 },
        { categoryId: null, lv: 1 },
        { categoryId: null, lv: 1 },
        { categoryId: null, lv: 1 },
      ],
    })),
  },
];
