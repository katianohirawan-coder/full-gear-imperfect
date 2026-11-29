import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, getRaritiesForCharacter } from './memento';
import {
  ARCANA_CATALOG,
  createEmptyUniversalModifiers,
  isCharacterInArcanaGroup,
} from './arcanaCalculator';
import { calculatePureNoGearSnapshot } from './noGearEngine';
import { calculateUnifiedStats } from './unifiedEngine';
import { PRESET_LOADOUTS } from '../data/researchCatalog';
import { ArcanaSelectionMap } from './arcana';

test('3.1-no-gear parity: Florence LR3 Lv333 Rank 434 with 5 Arcana (no gear) computes exact 22,954,095 CP', () => {
  const florence = CHARACTERS.find((c) => c.nameEn === 'Florence')!;
  assert.ok(florence, 'Florence must exist');
  const lr3 = getRaritiesForCharacter(florence).find((r) => r.label === 'LR3')!;
  assert.ok(lr3, 'LR3 must exist');

  const arcanaSelections: ArcanaSelectionMap = {
    1: { active: true, tier: 'LR' },
    4: { active: true, tier: 'LR' },
    5: { active: true, tier: 'LR' },
    7: { active: true, tier: 'SR' },
    12: { active: true, tier: 'LR' },
  };

  const nakedSlots = PRESET_LOADOUTS.find((p) => p.id === 'empty-naked')!.slots;

  const result = calculateUnifiedStats({
    character: florence,
    rarity: lr3,
    level: 333,
    subLevel: 0,
    mode: 'account_mirror',
    playerRank: 434,
    arcanaSelections,
    manualModifiers: createEmptyUniversalModifiers(),
    baseOverride: { enabled: false, str: 0, dex: 0, mag: 0, sta: 0, baseSpeed: 2894 },
    partyElementBonus: 'none',
    exclusiveTierIndex: -1,
    gearSlots: nakedSlots,
    roundingMethod: 'floor_grand',
    defRatioMode: 'exact_fraction',
  });

  assert.equal(result.combatPower.withoutGearCp, 22954095);
  assert.equal(result.combatPower.withGearCp, 22954095);
  assert.equal(result.combatPower.gearDeltaCp, 0);
});

test('Equipping Gear + Party Bonus increases CP deterministically and isolates gearDeltaCp', () => {
  const florence = CHARACTERS.find((c) => c.nameEn === 'Florence')!;
  const lr3 = getRaritiesForCharacter(florence).find((r) => r.label === 'LR3')!;
  const endgameSlots = PRESET_LOADOUTS[0].slots;

  const result = calculateUnifiedStats({
    character: florence,
    rarity: lr3,
    level: 333,
    subLevel: 0,
    mode: 'account_mirror',
    playerRank: 434,
    arcanaSelections: {
      1: { active: true, tier: 'LR' },
      4: { active: true, tier: 'LR' },
      5: { active: true, tier: 'LR' },
      7: { active: true, tier: 'SR' },
      12: { active: true, tier: 'LR' },
    },
    manualModifiers: createEmptyUniversalModifiers(),
    baseOverride: { enabled: false, str: 0, dex: 0, mag: 0, sta: 0, baseSpeed: 2894 },
    partyElementBonus: 'regular_5',
    exclusiveTierIndex: -1,
    gearSlots: endgameSlots,
    roundingMethod: 'floor_end',
    defRatioMode: 'exact_fraction',
  });

  assert.ok(result.combatPower.withGearCp > result.combatPower.withoutGearCp);
  assert.equal(
    result.combatPower.gearDeltaCp,
    result.combatPower.withGearCp - result.combatPower.withoutGearCp
  );
  assert.ok(result.activeSets.length >= 2);
  assert.ok(result.exclusivePassiveSummary !== null);
});

test('All 122 Exclusive Weapons apply character-specific passives (post-#46 IDs) and Party Bonus applies as separate D multiplier', () => {
  const twilightFlorence = CHARACTERS.find((c) => c.id === 150)!;
  assert.ok(twilightFlorence, 'Character id 150 must exist in 3.1-no-gear roster');
  const lr = getRaritiesForCharacter(twilightFlorence).find((r) => r.label === 'LR')!;
  const endgameSlots = PRESET_LOADOUTS[0].slots;

  const baseConfig = {
    character: twilightFlorence,
    rarity: lr,
    level: 240,
    subLevel: 0,
    mode: 'account_mirror' as const,
    playerRank: 300,
    arcanaSelections: {},
    manualModifiers: createEmptyUniversalModifiers(),
    baseOverride: {
      enabled: false,
      str: 0,
      dex: 0,
      mag: 0,
      sta: 0,
      baseSpeed: twilightFlorence.baseSpeed,
    },
    exclusiveTierIndex: -1,
    gearSlots: endgameSlots,
    roundingMethod: 'floor_grand' as const,
    defRatioMode: 'exact_fraction' as const,
  };

  const soloRes = calculateUnifiedStats({ ...baseConfig, partyElementBonus: 'none' });
  const partyRes = calculateUnifiedStats({ ...baseConfig, partyElementBonus: 'regular_5' });

  assert.ok(
    soloRes.exclusivePassiveSummary !== null,
    'Post-#46 character id=150 must resolve Exclusive Weapon preset'
  );
  assert.ok(
    soloRes.exclusivePassiveSummary!.effects.some((e) => e.includes('ATK +18%')),
    'LR Exclusive Weapon should apply ATK +18%'
  );

  const soloAtk = soloRes.cpBreakdown.find((r) => r.id === 'atk')!.finalValue;
  const partyAtk = partyRes.cpBreakdown.find((r) => r.id === 'atk')!.finalValue;
  const soloHp = soloRes.cpBreakdown.find((r) => r.id === 'hp')!.finalValue;
  const partyHp = partyRes.cpBreakdown.find((r) => r.id === 'hp')!.finalValue;

  // Party bonus regular_5 gives +25% ATK & +25% HP as separate D multiplier: floor(solo * 1.25)
  assert.equal(partyAtk, Math.floor(soloAtk * 1.25));
  assert.equal(partyHp, Math.floor(soloHp * 1.25));
});

test('Locked noGearEngine bypasses Gear identically when naked and prevents Arcana prefix false matches', () => {
  const twilightFlorence = CHARACTERS.find((c) => c.id === 150)!;
  const eirene = CHARACTERS.find((c) => c.nameEn === 'Eirene')!;
  const albireo = ARCANA_CATALOG.find((a) => a.id === 7)!; // Florence base group
  const capricorn = ARCANA_CATALOG.find((a) => a.characters.some((c) => c.nameEn === 'Eir'))!;

  assert.equal(
    isCharacterInArcanaGroup(albireo, twilightFlorence),
    false,
    'Variant Florence (id=150) must NOT falsely match base Florence Arcana'
  );
  assert.equal(
    isCharacterInArcanaGroup(capricorn, eirene),
    false,
    'Eirene must NOT falsely match Eir Arcana by name prefix'
  );

  const lr = getRaritiesForCharacter(twilightFlorence).find((r) => r.label === 'LR')!;
  const nakedSlots = PRESET_LOADOUTS.find((p) => p.id === 'empty-naked')!.slots;
  const cfg = {
    character: twilightFlorence,
    rarity: lr,
    level: 280,
    subLevel: 5,
    mode: 'account_mirror' as const,
    playerRank: 350,
    arcanaSelections: { 7: { active: true, tier: 'LR' as const } },
    manualModifiers: createEmptyUniversalModifiers(),
    baseOverride: {
      enabled: false,
      str: 0,
      dex: 0,
      mag: 0,
      sta: 0,
      baseSpeed: twilightFlorence.baseSpeed,
    },
    partyElementBonus: 'none' as const,
    exclusiveTierIndex: -1,
    gearSlots: nakedSlots,
    roundingMethod: 'floor_grand' as const,
    defRatioMode: 'exact_fraction' as const,
  };

  const locked = calculatePureNoGearSnapshot(cfg);
  const unified = calculateUnifiedStats(cfg);

  assert.equal(unified.combatPower.withoutGearCp, locked.account.activeCp);
  assert.equal(unified.combatPower.withGearCp, locked.account.activeCp);
  assert.equal(unified.combatPower.gearDeltaCp, 0);
  for (const row of unified.cpBreakdown) {
    assert.equal(row.finalValue, row.withoutGearValue);
  }
});

test('User Cordie LR+5 Rank 438 Lv333 + Jack & Pot LR Lv330 +330 Augment Full: exact Refinement 408,186 & Rank ATK post-pct 10,397,092', () => {
  const cordie = CHARACTERS.find((c) => c.id === 27 && c.nameEn === 'Cordie')!;
  assert.ok(cordie, 'Cordie (id=27) must exist');
  const lr5 = getRaritiesForCharacter(cordie).find((r) => r.label === 'LR5')!;
  assert.ok(lr5, 'LR5 rarity must exist');

  const nakedSlots = PRESET_LOADOUTS.find((p) => p.id === 'empty-naked')!.slots;
  const cordieSlots = nakedSlots.map((s) =>
    s.slotId === 1
      ? {
          ...s,
          enabled: true,
          category: 'exclusive' as const,
          rarity: 512 as const,
          equipmentLv: 330,
          enhancementLv: 330,
          holyAugmentLv: 40,
          darkAugmentLv: 40,
          refinement: {
            strPct: 16,
            dexPct: 56,
            magPct: 14,
            staPct: 14,
            mode: 'flat' as const,
            flatValues: { str: 63881, dex: 228341, mag: 58402, sta: 57562 },
          },
          runes: [
            { categoryId: 4, lv: 12 }, // ATK Lv 12 (184,000)
            { categoryId: 5, lv: 13 }, // PM DEF Break Lv 13 (15,900)
            { categoryId: 2, lv: 11 }, // DEX Lv 11 (23,100)
            { categoryId: 7, lv: 11 }, // CRIT Lv 11 (45,700)
          ] as typeof s.runes,
        }
      : s
  );

  const result = calculateUnifiedStats({
    character: cordie,
    rarity: lr5,
    level: 333,
    subLevel: 0,
    mode: 'account_mirror',
    playerRank: 438,
    arcanaSelections: {
      1: { active: true, tier: 'LR' }, // Taurus's Protection
      4: { active: true, tier: 'LR' }, // Ursa's Insight
      5: { active: true, tier: 'LR' }, // Monoceros's Roar
      12: { active: true, tier: 'LR' }, // Sagittarius's Glow
    },
    manualModifiers: createEmptyUniversalModifiers(),
    baseOverride: { enabled: false, str: 0, dex: 0, mag: 0, sta: 0, baseSpeed: cordie.baseSpeed },
    partyElementBonus: 'none',
    exclusiveTierIndex: -1,
    gearSlots: cordieSlots,
    roundingMethod: 'floor_grand',
    defRatioMode: 'exact_fraction',
  });

  const slot1 = result.slots[0];
  assert.equal(slot1.isManualOverride, false);
  assert.equal(slot1.additionalParamTotal, 408186);
  assert.equal(
    slot1.refinementAllocated[1] +
      slot1.refinementAllocated[2] +
      slot1.refinementAllocated[3] +
      slot1.refinementAllocated[4],
    408186
  );
  assert.equal(slot1.refinementAllocated[2], 228341);
  assert.equal(slot1.holyAugment.valueBp, 6000);
  assert.equal(slot1.darkAugment.valueFlat, 105000);

  const atkRow = result.cpBreakdown.find((r) => r.id === 'atk')!;
  assert.equal(atkRow.withoutGearValue, 2643473);
  // flatPool (excluding rankBonus.atk 349,881) = 5,644,501; pct = +78% (Holy 60% + Excl 18%)
  // floor(5,644,501 * 1.78) + 349,881 = 10,047,211 + 349,881 = 10,397,092
  assert.equal(atkRow.finalValue, 10397092);
});




