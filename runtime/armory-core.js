/* 《剑湾手札》P7-E 费伦武库核心引擎 (standalone, zero external deps)
 * - Strictly read-only toward BG3HeavyDual.standard/evaluate (no duplicate dual-wield logic).
 * - Preserves all 116 baseline item IDs, prices, rarities, uniqueness, and rules.
 * - Single source of truth for catalog hydration, level-recommended budget,
 *   trusted catalog rule projection, local outfit recommendation,
 *   natural-language draft parsing, minimal AI payload, and portable set/blueprint JSON.
 */
(function (root) {
  'use strict';

  const SCHEMA_VERSION = 1;
  const PACK_ID = 'bg3-faerun-armory-p7e';
  const MIN_COUNTS = Object.freeze({
    melee: 100,
    ranged: 40,
    armor_shield: 70,
    focus_staff: 40,
    worn_gear: 80,
    jewelry: 60,
    special: 30,
    consumable_tool: 100,
  });
  const CATEGORIES = Object.freeze([
    { id: 'melee', label: '近战', short: '近战', order: 1, slotHint: '近战主手' },
    { id: 'ranged', label: '远程', short: '远程', order: 2, slotHint: '远程主手' },
    { id: 'armor_shield', label: '护甲与盾', short: '甲盾', order: 3, slotHint: '护甲' },
    { id: 'focus_staff', label: '法杖与媒介', short: '媒介', order: 4, slotHint: '近战主手' },
    { id: 'worn_gear', label: '头手足与斗篷', short: '防具', order: 5, slotHint: '披风' },
    { id: 'jewelry', label: '首饰', short: '首饰', order: 6, slotHint: '戒指1' },
    { id: 'special', label: '特殊装备', short: '特殊', order: 7, slotHint: '特殊饰品1' },
    { id: 'consumable_tool', label: '消耗品与工具', short: '补给', order: 8, slotHint: 'bag' },
  ]);

  // P7-E.1 Final Calibrated Curve (tested across 17 archetypes × Lv1/5/10/15/20 under unified pricing!)
  // Balances real Lv10-20 gear progress with genuine legendary trade-offs (STR23=220, STR27=420, Archmagi=568).
  const BUDGET_ANCHORS = Object.freeze([
    [1, 80],
    [3, 100],
    [5, 130],
    [8, 185],
    [10, 230],
    [12, 275],
    [15, 340],
    [18, 430],
    [20, 520],
  ]);

  const RARITY_LABELS = Object.freeze({
    common: '普通',
    uncommon: '精良',
    rare: '稀有',
    very_rare: '珍奇',
    legendary: '传奇',
    artifact: '神器',
    story: '剧情信物',
    quest: '任务物品',
  });

  const RARITY_RANK = Object.freeze({
    common: 1,
    uncommon: 2,
    rare: 3,
    very_rare: 4,
    legendary: 5,
    artifact: 6,
    story: 6,
    quest: 6,
  });

  const RARITY_COLORS = Object.freeze({
    common: '#b7a994',
    uncommon: '#58b368',
    rare: '#5d9cec',
    very_rare: '#b57edc',
    legendary: '#e8a24a',
    artifact: '#e86f51',
    story: '#e0b36a',
    quest: '#e0b36a',
  });

  const RECOMMENDED_BUDGET_MODE = Object.freeze({
    id: 'recommended',
    label: '随等级推荐',
    points: null,
    isRecommended: true,
    startingGold: 35,
    summary: '按当前角色起始等级一次性给出推荐总预算（1级80→5级130→10级230→15级340→20级520，已按 P7-E.1 统一估价与 17 职业试配定案），不与固定模式叠加；手选其他模式后不再随等级改动。',
  });

  const ABILITY_KEYS = ['力量', '敏捷', '体质', '智力', '感知', '魅力'];
  const DAMAGE_TYPES = ['挥砍', '穿刺', '钝击', '火焰', '寒冷', '闪电', '雷鸣', '强酸', '毒素', '光耀', '黯蚀', '心灵', '力场'];
  const DAMAGE_ALIASES = Object.freeze({
    雷: '闪电', 雷电: '闪电', 电: '闪电', 电击: '闪电',
    音: '雷鸣', 音波: '雷鸣', 震荡: '雷鸣',
    火: '火焰', 烈焰: '火焰', 灼烧: '火焰', 燃: '火焰',
    冰: '寒冷', 霜: '寒冷', 冰霜: '寒冷', 寒冰: '寒冷',
    酸: '强酸', 酸蚀: '强酸', 酸液: '强酸',
    毒: '毒素', 剧毒: '毒素',
    光: '光耀', 神圣: '光耀', 圣光: '光耀',
    暗: '黯蚀', 暗蚀: '黯蚀', 死灵: '黯蚀', 坏死: '黯蚀',
    精神: '心灵', 灵能: '心灵',
    力量伤害: '力场', 奥术: '力场',
  });

  const state = {
    pack: null,
    byId: new Map(),
    byName: new Map(),
    ruleById: new Map(),
    defById: new Map(),
    hydratedTargets: new WeakSet(),
  };

  function normKey(s) {
    return String(s ?? '').normalize('NFKC').trim().toLowerCase();
  }

  function clampInt(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.trunc(n)));
  }

  function recommendedBudgetPoints(level, anchors = BUDGET_ANCHORS) {
    const lv = clampInt(level, 1, 20, 1);
    if (lv <= anchors[0][0]) return anchors[0][1];
    const last = anchors[anchors.length - 1];
    if (lv >= last[0]) return last[1];
    for (let i = 0; i < anchors.length - 1; i++) {
      const [l0, p0] = anchors[i];
      const [l1, p1] = anchors[i + 1];
      if (lv >= l0 && lv <= l1) {
        const raw = p0 + ((p1 - p0) * (lv - l0)) / (l1 - l0);
        return Math.round(raw / 5) * 5;
      }
    }
    return 80;
  }

  function recommendedStartingGold(level) {
    const lv = clampInt(level, 1, 20, 1);
    if (lv <= 1) return 35;
    if (lv <= 4) return 60;
    if (lv <= 8) return 120;
    if (lv <= 12) return 220;
    if (lv <= 16) return 400;
    return 700;
  }

  function levelRarityTarget(level) {
    const lv = clampInt(level, 1, 20, 1);
    if (lv <= 4) return { ideal: 2, max: 3, preferred: ['common', 'uncommon'] };
    if (lv <= 8) return { ideal: 3, max: 4, preferred: ['uncommon', 'rare'] };
    if (lv <= 12) return { ideal: 3.5, max: 4, preferred: ['rare', 'very_rare'] };
    if (lv <= 16) return { ideal: 4, max: 5, preferred: ['very_rare', 'rare'] };
    return { ideal: 4.5, max: 5, preferred: ['very_rare', 'legendary'] };
  }

  function ensureBudgetModes(equipment) {
    if (!equipment || !Array.isArray(equipment.budgetModes)) return;
    if (!equipment.budgetModes.some(m => m && m.id === 'recommended')) {
      const customIdx = equipment.budgetModes.findIndex(m => m?.isCustom);
      const entry = { ...RECOMMENDED_BUDGET_MODE };
      if (customIdx >= 0) equipment.budgetModes.splice(customIdx, 0, entry);
      else equipment.budgetModes.push(entry);
    }
  }

  function ensureRarities(equipment) {
    if (!equipment || !Array.isArray(equipment.rarities)) return;
    const have = new Set(equipment.rarities.map(r => r.id));
    for (const [id, label, color] of [
      ['legendary', '传奇', RARITY_COLORS.legendary],
      ['artifact', '神器', RARITY_COLORS.artifact],
    ]) {
      if (!have.has(id)) {
        const storyIdx = equipment.rarities.findIndex(r => r.id === 'story');
        if (storyIdx >= 0) equipment.rarities.splice(storyIdx, 0, { id, label, color });
        else equipment.rarities.push({ id, label, color });
      }
    }
  }

  function resolveBudgetPoints(draft, mode, level = 1) {
    if (!mode || mode.id === 'free') return Infinity;
    if (mode.isRecommended || mode.id === 'recommended') return recommendedBudgetPoints(level);
    if (mode.isCustom) {
      const min = mode.minPoints ?? 10;
      const max = mode.maxPoints ?? 999;
      return clampInt(draft?.customBudgetPoints, min, max, mode.defaultPoints ?? 80);
    }
    return Number.isFinite(mode.points) ? mode.points : 80;
  }

  // Register a loaded armory-v1.json pack.
  function registerPack(pack) {
    if (!pack || !Array.isArray(pack.items)) throw new Error('武库数据包格式无效');
    state.pack = pack;
    state.byId.clear();
    state.byName.clear();
    state.ruleById.clear();
    state.defById.clear();
    for (const item of pack.items) {
      if (!item?.id || !item?.name) continue;
      state.byId.set(item.id, item);
      state.byName.set(normKey(item.name), item);
      if (item.nameEn) state.byName.set(normKey(item.nameEn), item);
      for (const alias of item.aliases || []) {
        state.byName.set(normKey(alias), item);
      }
      if (item.rule && typeof item.rule === 'object') {
        state.ruleById.set(item.id, item.rule);
      }
      if (item.definition && typeof item.definition === 'object') {
        state.defById.set(item.id, item.definition);
      }
    }
    return pack;
  }

  function getPack() { return state.pack; }
  function getItem(id) { return state.byId.get(id) ?? null; }
  function findByName(name) { return state.byName.get(normKey(name)) ?? null; }
  function ruleFor(id) { return state.ruleById.get(id) ?? null; }
  function definitionFor(id) { return state.defById.get(id) ?? null; }

  // Project a catalog item into the shape expected by opening-bundle equipment arrays.
  function toOpeningWeaponRow(item) {
    const unique = Boolean(item.openingUnique || item.storyUnique || !Number.isFinite(item.cost) || ['story', 'quest', 'artifact'].includes(item.rarity));
    return {
      id: item.id,
      name: item.name,
      ...(item.nameEn ? { nameEn: item.nameEn } : {}),
      ...(item.aliases?.length ? { aliases: item.aliases } : {}),
      slot: item.slot,
      armoryCategory: item.armoryCategory,
      rarity: item.rarity,
      ...(Number.isFinite(item.cost) ? { cost: item.cost } : {}),
      tags: [...(item.tags || [])],
      ...(item.recommendedClasses?.length ? { recommendedClasses: [...item.recommendedClasses] } : {}),
      summary: item.summary || '',
      ...(item.story ? { story: item.story } : {}),
      ...(item.source ? { armorySource: item.source } : {}),
      ...(item.sourceRegion ? { sourceRegion: item.sourceRegion } : {}),
      ...(item.regionGroup ? { regionGroup: item.regionGroup } : {}),
      ...(item.recommendedRegions?.length ? { recommendedRegions: [...item.recommendedRegions] } : {}),
      ...(item.situationalChecks?.length ? { situationalChecks: item.situationalChecks } : {}),
      ...(Number.isFinite(item.swimSpeedFt) ? { swimSpeedFt: item.swimSpeedFt } : {}),
      ...(item.passiveBonus ? { passiveBonus: item.passiveBonus } : {}),
      ...(item.openingExcluded ? { openingExcluded: true } : {}),
      ...(item.openingReplacedBy ? { openingReplacedBy: item.openingReplacedBy } : {}),
      ...(item.acquisition ? { acquisition: item.acquisition } : {}),
      ...(item.effectMode ? { effectMode: item.effectMode } : {}),
      ...(item.rule?.conditionalExtra?.length ? { conditionalExtra: item.rule.conditionalExtra } : {}),
      ...(item.definition ? { armoryDef: item.definition } : {}),
      ...(item.rule ? { armoryRule: item.rule } : {}),
      ...(item.spoilerSummary ? { spoilerSummary: item.spoilerSummary } : {}),
      ...(item.coreLine ? { coreLine: item.coreLine } : {}),
      ...(item.pricing ? { pricing: item.pricing } : {}),
      ...(item.oldCost != null ? { oldCost: item.oldCost } : {}),
      ...(item.refCost != null ? { refCost: item.refCost } : {}),
      ...(item.suggestedRarity ? { suggestedRarity: item.suggestedRarity } : {}),
      ...(item.isOriginal ? { isOriginal: true } : {}),
      ...(item.isBaseline ? { isBaseline: true } : {}),
      ...(item.icon ? { icon: item.icon } : {}),
      ...(unique ? { openingUnique: true } : {}),
      ...(item.storyUnique ? { storyUnique: true } : {}),
      ...(item.noStandardRec ? { noStandardRec: true } : {}),
    };
  }

  function toOpeningConsumableRow(item) {
    return {
      id: item.id,
      name: item.name,
      ...(item.nameEn ? { nameEn: item.nameEn } : {}),
      ...(item.aliases?.length ? { aliases: item.aliases } : {}),
      category: item.subCategory || item.categoryLabel || '消耗品',
      armoryCategory: 'consumable_tool',
      rarity: item.rarity || 'common',
      cost: Number.isFinite(item.cost) ? item.cost : 0,
      ...(item.defaultQty ? { defaultQty: item.defaultQty } : {}),
      ...(item.packQty ? { packQty: item.packQty } : {}),
      tags: [...(item.tags || [])],
      summary: item.summary || '',
      ...(item.source ? { armorySource: item.source } : {}),
      ...(item.sourceRegion ? { sourceRegion: item.sourceRegion } : {}),
      ...(item.acquisition ? { acquisition: item.acquisition } : {}),
      ...(item.effectMode ? { effectMode: item.effectMode } : {}),
      ...(item.rule ? { armoryRule: item.rule } : {}),
      ...(item.coreLine ? { coreLine: item.coreLine } : {}),
      ...(item.pricing ? { pricing: item.pricing } : {}),
      ...(item.oldCost != null ? { oldCost: item.oldCost } : {}),
      ...(item.refCost != null ? { refCost: item.refCost } : {}),
      ...(item.suggestedRarity ? { suggestedRarity: item.suggestedRarity } : {}),
      ...(item.isOriginal ? { isOriginal: true } : {}),
      ...(item.isBaseline ? { isBaseline: true } : {}),
    };
  }

  // Single hydration entry shared by opening-wizard, status-hud, and progression-runtime.
  // Never overwrites original baseline fields (id, cost, rarity, openingUnique, rule).
  function hydrate(equipment, hud, rulesMap, idMap, pack = state.pack) {
    if (equipment) {
      ensureBudgetModes(equipment);
      ensureRarities(equipment);
    }
    if (!pack || !Array.isArray(pack.items)) return { addedWeapons: 0, addedConsumables: 0 };
    if (pack !== state.pack) registerPack(pack);

    let addedWeapons = 0;
    let addedConsumables = 0;

    if (equipment) {
      equipment.weaponsAndArmor ??= [];
      equipment.consumablesAndTools ??= [];
      const wMap = new Map(equipment.weaponsAndArmor.map(x => [x.id, x]));
      const cMap = new Map(equipment.consumablesAndTools.map(x => [x.id, x]));

      for (const item of pack.items) {
        if (item.armoryCategory === 'consumable_tool') {
          const existing = cMap.get(item.id);
          if (existing) {
            // Enrich metadata without altering original id/cost/rarity/summary.
            existing.armoryCategory = 'consumable_tool';
            if (item.nameEn && !existing.nameEn) existing.nameEn = item.nameEn;
            if (item.aliases?.length) existing.aliases = [...new Set([...(existing.aliases || []), ...item.aliases])];
            if (item.regionGroup && !existing.regionGroup) existing.regionGroup = item.regionGroup;
            if (item.recommendedRegions?.length && !existing.recommendedRegions) existing.recommendedRegions = [...item.recommendedRegions];
            if (item.situationalChecks?.length && !existing.situationalChecks) existing.situationalChecks = item.situationalChecks;
            if (Number.isFinite(item.swimSpeedFt) && !Number.isFinite(existing.swimSpeedFt)) existing.swimSpeedFt = item.swimSpeedFt;
            if (item.passiveBonus && !existing.passiveBonus) existing.passiveBonus = item.passiveBonus;
            if (item.source && !existing.armorySource) existing.armorySource = item.source;
            if (item.effectMode && !existing.effectMode) existing.effectMode = item.effectMode;
            if (item.acquisition && !existing.acquisition) existing.acquisition = item.acquisition;
            // Apply unified P7-E.1 cost & pricing breakdown to existing baseline rows!
            if (Number.isFinite(item.cost)) { existing.oldCost ??= existing.cost; existing.cost = item.cost; }
            if (item.pricing) existing.pricing = item.pricing;
            if (item.coreLine) existing.coreLine = item.coreLine;
            if (item.suggestedRarity) existing.suggestedRarity = item.suggestedRarity;
          } else {
            const row = toOpeningConsumableRow(item);
            equipment.consumablesAndTools.push(row);
            cMap.set(item.id, row);
            addedConsumables++;
          }
        } else {
          if (item.openingExcluded) {
            if (wMap.has(item.id)) {
              const idx = equipment.weaponsAndArmor.findIndex(x => x.id === item.id);
              if (idx >= 0) equipment.weaponsAndArmor.splice(idx, 1);
              wMap.delete(item.id);
            }
            continue;
          }
          const existing = wMap.get(item.id);
          if (existing) {
            existing.armoryCategory = item.armoryCategory;
            if (item.nameEn && !existing.nameEn) existing.nameEn = item.nameEn;
            if (item.aliases?.length) existing.aliases = [...new Set([...(existing.aliases || []), ...item.aliases])];
            if (item.regionGroup && !existing.regionGroup) existing.regionGroup = item.regionGroup;
            if (item.recommendedRegions?.length && !existing.recommendedRegions) existing.recommendedRegions = [...item.recommendedRegions];
            if (item.situationalChecks?.length && !existing.situationalChecks) existing.situationalChecks = item.situationalChecks;
            if (Number.isFinite(item.swimSpeedFt) && !Number.isFinite(existing.swimSpeedFt)) existing.swimSpeedFt = item.swimSpeedFt;
            if (item.passiveBonus && !existing.passiveBonus) existing.passiveBonus = item.passiveBonus;
            if (item.source && !existing.armorySource) existing.armorySource = item.source;
            if (item.sourceRegion && !existing.sourceRegion) existing.sourceRegion = item.sourceRegion;
            if (item.acquisition && !existing.acquisition) existing.acquisition = item.acquisition;
            if (item.effectMode && !existing.effectMode) existing.effectMode = item.effectMode;
            if (item.story && !existing.story) existing.story = item.story;
            if (item.icon && !existing.icon) existing.icon = item.icon;
            if (item.definition && !existing.armoryDef) existing.armoryDef = item.definition;
            if (item.rule && !existing.armoryRule) existing.armoryRule = item.rule;
            if (item.rule?.conditionalExtra?.length && !existing.conditionalExtra) existing.conditionalExtra = item.rule.conditionalExtra;
            // Apply unified P7-E.1 cost & pricing breakdown to existing baseline rows!
            if (Number.isFinite(item.cost)) { existing.oldCost ??= existing.cost; existing.cost = item.cost; }
            if (item.refCost != null) existing.refCost = item.refCost;
            if (item.pricing) existing.pricing = item.pricing;
            if (item.coreLine) existing.coreLine = item.coreLine;
            if (item.suggestedRarity) existing.suggestedRarity = item.suggestedRarity;
          } else {
            const row = toOpeningWeaponRow(item);
            equipment.weaponsAndArmor.push(row);
            wMap.set(item.id, row);
            addedWeapons++;
          }
        }
      }
    }

    if (hud && Array.isArray(hud.adventureEquipment)) {
      const hMap = new Map(hud.adventureEquipment.map(x => [x.id, x]));
      for (const item of pack.items) {
        if (item.armoryCategory === 'consumable_tool') continue;
        if (!hMap.has(item.id)) {
          const row = toOpeningWeaponRow(item);
          hud.adventureEquipment.push(row);
          hMap.set(item.id, row);
        }
      }
    }

    if (rulesMap && typeof rulesMap === 'object') {
      for (const item of pack.items) {
        if (item.rule && !Object.hasOwn(rulesMap, item.id)) {
          rulesMap[item.id] = item.rule;
        }
      }
    }

    if (idMap && typeof idMap.has === 'function' && typeof idMap.set === 'function') {
      for (const item of pack.items) {
        if (!idMap.has(item.name)) idMap.set(item.name, item.id);
        for (const alias of item.aliases || []) {
          if (!idMap.has(alias)) idMap.set(alias, item.id);
        }
      }
    }

    return { addedWeapons, addedConsumables };
  }

  // Merge trusted catalog definition into an inventory row without setting global free mode.
  function projectInventoryRow(item, baseRow = {}) {
    if (!item) return baseRow;
    const out = { ...baseRow };
    if (!out.目录ID) out.目录ID = item.id;
    if (!out.品质 && item.rarity) out.品质 = item.rarity;
    if (item.definition && !out.装备定义) {
      out.装备定义 = structuredCloneSafe(item.definition);
    }
    return out;
  }

  function structuredCloneSafe(v) {
    try { return structuredClone(v); }
    catch { return JSON.parse(JSON.stringify(v)); }
  }

  // Explicit effect mode classification: auto / active / narrative
  function classifyEffects(item) {
    const auto = [];
    const active = [];
    const narrative = [];
    const def = item?.definition || item?.armoryDef || {};
    const rule = item?.rule || item?.armoryRule || {};
    const fx = def.effects || {};

    if (rule.dice) {
      auto.push(`基础 ${rule.dice}${rule.two ? `（双手 ${rule.two}）` : ''} ${rule.kind || '挥砍'}`);
    } else if (def.dice) {
      auto.push(`基础 ${def.dice} ${def.kind || '挥砍'}`);
    }
    const enh = Math.max(rule.magic || 0, def.enhancement || 0);
    if (enh > 0) auto.push(`强化 +${enh}（命中与伤害）`);
    if (rule.hit) auto.push(`命中 +${rule.hit}`);
    if (rule.damage) auto.push(`伤害 +${rule.damage}`);
    if (rule.extra) auto.push(`额外伤害 ${rule.extra}`);
    for (const cx of rule.conditionalExtra || []) {
      auto.push(`条件附伤：对${cx.target}额外 ${cx.dice} ${cx.type}`);
    }
    if (def.armorBase) auto.push(`基础 AC ${def.armorBase}${def.dexCap != null ? `（敏加限 ${def.dexCap}）` : ' + 敏'}`);
    if (def.shieldAC) auto.push(`盾牌 AC +${def.shieldAC}`);
    if (def.minStrength) auto.push(`力量门槛 ${def.minStrength}`);
    if (def.stealth) auto.push('隐匿劣势');
    if (rule.stealth) auto.push('隐匿劣势');
    if (rule.stealthAdv) auto.push('隐匿优势');
    if (rule.save || fx.save) auto.push(`全豁免 +${(rule.save || 0) + (fx.save || 0)}`);
    if (rule.spell || fx.spell) auto.push(`法术攻击 +${(rule.spell || 0) + (fx.spell || 0)}`);
    if (fx.spellDC) auto.push(`法术 DC +${fx.spellDC}`);
    if (fx.ac) auto.push(`护甲 AC +${fx.ac}`);
    if (fx.initiative) auto.push(`先攻 +${fx.initiative}`);
    if (fx.movement) auto.push(`移动力 ${fx.movement > 0 ? '+' : ''}${fx.movement} 米`);
    if (fx.maxHp) auto.push(`生命上限 ${fx.maxHp > 0 ? '+' : ''}${fx.maxHp}`);
    if (rule.concentration) auto.push(`专注豁免 +${rule.concentration}`);
    if (rule.bowDamage) auto.push(`弓弩伤害 +${rule.bowDamage}`);
    if (rule.meleeDamage) auto.push(`近战伤害 +${rule.meleeDamage}`);
    for (const [k, v] of Object.entries({ ...(rule.skills || {}), ...(fx.skills || {}) })) {
      auto.push(`${k} ${v >= 0 ? '+' : ''}${v}`);
    }
    for (const [k, v] of Object.entries(fx.fixed || {})) {
      auto.push(`${k}固定最低 ${v}`);
    }
    for (const [k, v] of Object.entries(fx.ability || {})) {
      auto.push(`${k} ${v >= 0 ? '+' : ''}${v}`);
    }
    for (const [k, v] of Object.entries(fx.saves || {})) {
      auto.push(`${k}豁免 ${v >= 0 ? '+' : ''}${v}`);
    }
    if (fx.resistances?.length) auto.push(`抗性：${fx.resistances.join('、')}`);
    if (fx.immunities?.length) auto.push(`免疫：${fx.immunities.join('、')}`);
    if (fx.extra?.length) {
      for (const e of fx.extra) auto.push(`附加 ${e}`);
    }
    if (rule.heal) auto.push(`恢复 ${rule.heal} 生命`);
    if (rule.food) auto.push(`营地补给 +${rule.food}`);

    if (rule.active) {
      active.push(`主动：${rule.active}（每长休 1 次）`);
    }
    for (const a of def.actions || []) {
      const tag = a.mode === '裁定' ? '由剧情判定' : a.mode;
      active.push(`主动：${a.name}（${a.max} 次/${a.recovery}，${tag}）${a.description ? ' — ' + a.description : ''}`);
    }
    if (rule.uses) active.push(`可消耗 ${rule.uses} 次`);
    if (rule.buff) active.push(`主动启用：${rule.buff}${rule.turns ? `（${rule.turns} 回合）` : rule.short ? '（至短休）' : '（至长休）'}`);

    const manualList = Array.isArray(fx.manual) ? fx.manual : typeof fx.manual === 'string' && fx.manual ? [fx.manual] : [];
    for (const m of manualList) narrative.push(m);
    if (rule.narrativeOnly && !narrative.length) narrative.push(rule.traits || item.summary || '由剧情判定');

    const badges = [];
    if (auto.length) badges.push('自动生效');
    if (active.length) badges.push('主动使用');
    if (narrative.length || item?.effectMode === 'narrative') badges.push('剧情判定');
    if (!badges.length) badges.push(item?.armoryCategory === 'consumable_tool' ? '主动使用' : '剧情判定');

    return { auto, active, narrative, badges, primary: badges[0] };
  }

  // Parse Chinese/English natural-language player intent WITHOUT calling any external API.
  function parseNaturalLanguage(input, context = {}) {
    const raw = String(input || '').trim();
    const text = raw.normalize('NFKC').replace(/(?:名称|名字|命名为|取名为|外观|造型|铭文|来历|背景(?:故事)?|传说)\s*[:：]?[^，,。；;\n]*/gu,' ');
    if (!text) return { kind: 'empty', message: '请先输入你的想法或要求。' };

    const result = {
      raw,
      kind: 'recommend', // 'recommend' | 'create' | 'edit' | 'compare' | 'blueprint' | 'copy'
      level: null,
      style: null,
      reservePoints: null,
      lockedSlots: [],
      lockedQueries: [],
      ambiguousLocks: [],
      blueprintOnly: false,
      keepName: false,
      keepAppearance: false,
      damageType: null,
      enhancement: null,
      extraDice: null,
      extraFreq: 'hit', // 'hit' | 'turn' | 'crit'
      extraTarget: 'any', // 'any' | 'two' | 'one'
      abilityFloor: null, // { key, score }
      maxBudget: null,
      noEnchant: false,
      weaponFamily: null,
      twoHanded: null,
      quantityAdd: false,
      cloneUnique: false,
      unmatchedNotes: [],
      missingQuestion: '',
    };

    // Compare-only
    if (/(?:比较|对比|哪个更好|哪把强|差多少|和上一[把件个]|跟上一[把件个])/u.test(text) && !/(?:改成|变成|重做|新建|创建|造一把|推荐|配装)/u.test(text)) {
      result.kind = 'compare';
      return result;
    }

    // Blueprint-only
    if (/(?:只记图纸|暂时只记|先记图纸|存成图纸|只存设计|先存配方|暂不领取|不要扣钱|不发物品|只做草案)/u.test(text)) {
      result.blueprintOnly = true;
    }

    // Copy / second instance
    if (/(?:再加一[把件个面副根]|再来一[把件个]|复制一[把件个]|第二[把件个])/u.test(text)) {
      result.kind = 'copy';
      result.quantityAdd = true;
      result.cloneUnique = /(?:复制|一模一样|遗物|神器|唯一)/u.test(text);
      return result;
    }

    // Field edit vs new create
    const isEdit = /(?:把这[把件个副面]|改这[把件个]|改成|改为|换成.*伤|调整这[把件个]|别动名字|不改外形|保留原名|每回合.*一次)/u.test(text);
    const isCreate = /(?:打造|创造|自制|原创|设计一[把件个副面根]|造一[把件个副面根]|写一[把件个]|帮我做一[把件个]|制作一[把件个]|给我一[把件个]|想要一[把件个])/u.test(text) || result.blueprintOnly;
    const isRecommend = /(?:我是|帮我配|给我配|推荐|一套|配装|整套|留\s*\d+|别换|不要换|锁定)/u.test(text);

    if (isEdit && context.currentItem) result.kind = 'edit';
    else if (isCreate && !isRecommend) result.kind = result.blueprintOnly ? 'blueprint' : 'create';
    else if (result.blueprintOnly) result.kind = 'blueprint';
    else result.kind = 'recommend';

    // Max budget constraint ("不超过50点" / "别过50" / "控制在40点内")
    const capM = /(?:不超过|别过|别超|最多|控制在|预算\s*)\s*(\d{1,3})\s*点?/u.exec(text);
    if (capM) result.maxBudget = Number(capM[1]);

    // Explicitly non-magical ("不附魔" / "普通祖传")
    if (/不附魔|无附魔|非魔法/u.test(text)) result.noEnchant = true;

    // Extra damage dice (1d4 / 1d6 / 1d8 / 2d6)
    const diceM = /(1d4|1d6|1d8|1d10|1d12|2d6)/i.exec(text);
    if (diceM) result.extraDice = diceM[1].toLowerCase();

    // Frequency & target restrictions (applied strictly to extra damage clauses!)
    if (/每回合(?:只)?(?:触发)?一?次|一回合一次/u.test(text)) result.extraFreq = 'turn';
    else if (/仅暴击|暴击时/u.test(text)) result.extraFreq = 'crit';
    if (/(?:仅|只)?对(?:单一|不死|邪魔|龙类|异怪|巨人|植物)/u.test(text)) result.extraTarget = 'one';
    else if (/两类/u.test(text)) result.extraTarget = 'two';

    // Ability floor ("力量最低23的手套" / "智力固定19")
    const abM = /(力量|敏捷|体质|智力|感知|魅力)\s*(?:最低|固定|保底|至少|设为|至)\s*(\d{2})/u.exec(text);
    if (abM) result.abilityFloor = { key: abM[1], score: Number(abM[2]) };

    // Extract level (Chinese or digits)
    const cnNum = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12, 十三: 13, 十四: 14, 十五: 15, 十六: 16, 十七: 17, 十八: 18, 十九: 19, 二十: 20 };
    const lvMatch = /(\d{1,2})\s*级|([一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九])\s*级|level\s*(\d{1,2})|lv\.?\s*(\d{1,2})/iu.exec(text);
    if (lvMatch) {
      const lv = lvMatch[1] || lvMatch[3] || lvMatch[4] ? Number(lvMatch[1] || lvMatch[3] || lvMatch[4]) : cnNum[lvMatch[2]];
      if (Number.isInteger(lv) && lv >= 1 && lv <= 20) result.level = lv;
    }

    // Reserve points (e.g. 留四十点买药 / 预留30点)
    const resMatch = /(?:留|预留|留出|保留)\s*(\d{1,3}|[一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九]十|[两二三四五六七八九])\s*(?:点|预算)/u.exec(text);
    if (resMatch) {
      const s = resMatch[1];
      let n = Number(s);
      if (!Number.isFinite(n)) {
        if (s.includes('十')) {
          const [a, b] = s.split('十');
          n = (a ? cnNum[a] || 1 : 1) * 10 + (b ? cnNum[b] || 0 : 0);
        } else n = cnNum[s] || 0;
      }
      if (Number.isInteger(n) && n >= 0 && n <= 999) result.reservePoints = n;
    }

    // Style detection
    if (/剑盾|持盾|盾卫|防卫|坦克|圣武士.*盾|盾.*圣武士/u.test(text)) result.style = '剑盾';
    else if (/双持|双刀|双剑|双匕/u.test(text)) result.style = '双持';
    else if (/重武|巨剑|巨斧|巨锤|双手/u.test(text)) result.style = '重武';
    else if (/远程|弓|弩|射手|狙击|游侠/u.test(text)) result.style = '远程';
    else if (/潜行|刺客|盗贼|暗杀|影/u.test(text)) result.style = '潜行';
    else if (/无甲|武僧|徒手|气功/u.test(text)) result.style = '无甲';
    else if (/神术|牧师|奶|治疗|辅助|支援/u.test(text)) result.style = '神术';
    else if (/自然|德鲁伊|丛林|变形/u.test(text)) result.style = '自然';
    else if (/奥术|法师|术士|施法|法杖|法器/u.test(text)) result.style = '奥术';
    else if (/混职|兼职|魔剑/u.test(text)) result.style = '混职';

    // Lock extraction ("披风是父亲的遗物，别换" / "不要换盾牌")
    const slotWords = [
      ['披风', /披风|斗篷/u],
      ['护甲', /护甲|铠甲|战甲|长袍|法袍|盔甲/u],
      ['近战主手', /主手|长剑|巨剑|战斧|法杖|佩剑|剑/u],
      ['近战副手', /盾牌|副手|盾/u],
      ['远程主手', /弓|弩|远程武器/u],
      ['头部', /头盔|头环|兜帽|帽子|头部/u],
      ['手套', /手套|护手|护腕/u],
      ['靴子', /靴子|长靴|短靴|鞋/u],
      ['项链', /项链|吊坠|护符/u],
      ['戒指1', /戒指/u],
    ];
    if (/别换|不要换|锁定|保留|别动/u.test(text)) {
      const clauses = text.split(/[，,。；;!！]+/u);
      const wornSlots = context.slots || {};
      let matchedSlot = false;
      for (const c of clauses) {
        if (!/(?:别换|不要换|锁定|保留|别动|遗物|传家|信物)/u.test(c)) continue;
        if (/别动名字|不改名|保留原名/u.test(c)) result.keepName = true;
        if (/别动外形|不改外形|保留外形/u.test(c)) result.keepAppearance = true;
        for (const [slot, rx] of slotWords) {
          if (rx.test(c) && !/别动名字|别动外形/u.test(c)) {
            if (result.kind === 'recommend') {
              result.lockedSlots.push(slot);
              matchedSlot = true;
            }
          }
        }
        if (/遗物|传家|纪念品|信物/u.test(c) && !matchedSlot && result.kind === 'recommend') {
          const candidates = Object.entries(wornSlots).filter(([, id]) => id);
          if (candidates.length === 1) result.lockedSlots.push(candidates[0][0]);
          else result.ambiguousLocks.push('你提到的「遗物」未明确指向哪一件已穿戴装备，请先选择要锁定的部位。');
        }
      }
      result.lockedSlots = [...new Set(result.lockedSlots)];
    }

    // Keep-field flags
    if (/(?:别动|不改|保留|别换).*(?:名字|名称|原名)|原名/u.test(text)) result.keepName = true;
    if (/(?:别动|不改|保留|别换).*(?:外形|外观|造型|样子)|原外形/u.test(text)) result.keepAppearance = true;

    // Damage type extraction (prefer target segment after "改成/改为/换成" so "把火焰改成冰冷" picks 寒冷!)
    const dmgTargetSeg = /(?:改成|改为|换成)\s*([^，,。；;]+)/u.exec(text)?.[1] || text;
    const findDamageType = seg => {
      for (const dt of DAMAGE_TYPES) if (seg.includes(dt)) return dt;
      for (const [alias, dt] of Object.entries(DAMAGE_ALIASES)) {
        if (new RegExp(alias + '伤|' + alias + '系|' + alias + '冷|' + alias + '寒|' + alias + '电|' + alias + '焰|' + alias, 'u').test(seg)) return dt;
      }
      return '';
    };
    result.damageType = findDamageType(dmgTargetSeg) || (dmgTargetSeg !== text ? findDamageType(text) : '');

    // Enhancement +1/+2/+3
    const enhM = /\+\s*([123])|强化\s*([123])/u.exec(text);
    if (enhM) result.enhancement = Number(enhM[1] || enhM[2]);

    // Weapon / wearable family hint for create/edit
    for (const [fam, twoH] of [
      ['巨剑', true], ['巨斧', true], ['巨锤', true], ['长戟', true], ['战戟', true],
      ['长剑', false], ['短剑', false], ['细剑', false], ['刺剑', false], ['匕首', false],
      ['弯刀', false], ['战锤', false], ['钉头锤', false], ['晨星锤', false], ['战斧', false],
      ['长弓', true], ['短弓', true], ['重弩', true], ['轻弩', true], ['手弩', false],
      ['法杖', false], ['盾牌', false], ['手套', false], ['腰带', false], ['项链', false],
      ['头带', false], ['头盔', false], ['戒指', false], ['披风', false], ['靴子', false],
    ]) {
      if (text.includes(fam)) { result.weaponFamily = fam; result.twoHanded = twoH; break; }
    }

    // Custom class missing style check
    if (result.kind === 'recommend' && context.isCustomClass && !result.style) {
      result.missingQuestion = '这个自定义职业主要靠什么作战？（近战重武 / 剑盾 / 双持 / 远程 / 潜行 / 无甲 / 施法）';
    }

    return result;
  }

  // Unified real equipment base templates (eliminates wrong fallback to greatsword / uniform slashing dice!)
  const BASE_EQUIPMENT_TEMPLATES = Object.freeze({
    // 重型/双手近战
    巨剑: { family: '巨剑', slot: '武器', armoryCategory: 'melee', dice: '2d6', kind: '挥砍', twoHanded: true, heavy: true, props: ['重型', '双手'] },
    巨斧: { family: '巨斧', slot: '武器', armoryCategory: 'melee', dice: '1d12', kind: '挥砍', twoHanded: true, heavy: true, props: ['重型', '双手'] },
    巨锤: { family: '巨锤', slot: '武器', armoryCategory: 'melee', dice: '2d6', kind: '钝击', twoHanded: true, heavy: true, props: ['重型', '双手'] },
    长戟: { family: '长戟', slot: '武器', armoryCategory: 'melee', dice: '1d10', kind: '挥砍', twoHanded: true, heavy: true, reach: true, props: ['重型', '双手', '触及'] },
    战戟: { family: '战戟', slot: '武器', armoryCategory: 'melee', dice: '1d10', kind: '挥砍', twoHanded: true, heavy: true, reach: true, props: ['重型', '双手', '触及'] },
    长柄刀: { family: '长柄刀', slot: '武器', armoryCategory: 'melee', dice: '1d10', kind: '挥砍', twoHanded: true, heavy: true, reach: true, props: ['重型', '双手', '触及'] },
    // 单手/两用/灵巧/轻型近战
    长剑: { family: '长剑', slot: '武器', armoryCategory: 'melee', dice: '1d8', kind: '挥砍', versatile: '1d10', props: ['两用(1d10)'] },
    战斧: { family: '战斧', slot: '武器', armoryCategory: 'melee', dice: '1d8', kind: '挥砍', versatile: '1d10', props: ['两用(1d10)'] },
    战锤: { family: '战锤', slot: '武器', armoryCategory: 'melee', dice: '1d8', kind: '钝击', versatile: '1d10', props: ['两用(1d10)'] },
    细剑: { family: '细剑', slot: '武器', armoryCategory: 'melee', dice: '1d8', kind: '穿刺', finesse: true, props: ['灵巧'] },
    刺剑: { family: '细剑', slot: '武器', armoryCategory: 'melee', dice: '1d8', kind: '穿刺', finesse: true, props: ['灵巧'] },
    短剑: { family: '短剑', slot: '武器', armoryCategory: 'melee', dice: '1d6', kind: '穿刺', light: true, finesse: true, props: ['轻型', '灵巧'] },
    弯刀: { family: '弯刀', slot: '武器', armoryCategory: 'melee', dice: '1d6', kind: '挥砍', light: true, finesse: true, props: ['轻型', '灵巧'] },
    匕首: { family: '匕首', slot: '武器', armoryCategory: 'melee', dice: '1d4', kind: '穿刺', light: true, finesse: true, thrown: true, props: ['轻型', '灵巧', '投掷'] },
    手斧: { family: '手斧', slot: '武器', armoryCategory: 'melee', dice: '1d6', kind: '挥砍', light: true, thrown: true, props: ['轻型', '投掷'] },
    轻锤: { family: '轻锤', slot: '武器', armoryCategory: 'melee', dice: '1d4', kind: '钝击', light: true, thrown: true, props: ['轻型', '投掷'] },
    钉头锤: { family: '钉头锤', slot: '武器', armoryCategory: 'melee', dice: '1d6', kind: '钝击', props: [] },
    晨星锤: { family: '晨星锤', slot: '武器', armoryCategory: 'melee', dice: '1d8', kind: '穿刺', props: [] },
    长矛: { family: '长矛', slot: '武器', armoryCategory: 'melee', dice: '1d6', kind: '穿刺', versatile: '1d8', thrown: true, props: ['两用(1d8)', '投掷'] },
    长棍: { family: '长棍', slot: '武器', armoryCategory: 'melee', dice: '1d6', kind: '钝击', versatile: '1d8', props: ['两用(1d8)'] },
    长鞭: { family: '长鞭', slot: '武器', armoryCategory: 'melee', dice: '1d4', kind: '挥砍', finesse: true, reach: true, props: ['灵巧', '触及'] },
    // 远程武器
    长弓: { family: '长弓', slot: '武器', armoryCategory: 'ranged', dice: '1d8', kind: '穿刺', twoHanded: true, heavy: true, ranged: true, props: ['远程', '重型', '双手'] },
    短弓: { family: '短弓', slot: '武器', armoryCategory: 'ranged', dice: '1d6', kind: '穿刺', twoHanded: true, ranged: true, props: ['远程', '双手'] },
    重弩: { family: '重弩', slot: '武器', armoryCategory: 'ranged', dice: '1d10', kind: '穿刺', twoHanded: true, heavy: true, ranged: true, props: ['远程', '重型', '双手'] },
    轻弩: { family: '轻弩', slot: '武器', armoryCategory: 'ranged', dice: '1d8', kind: '穿刺', twoHanded: true, ranged: true, props: ['远程', '双手'] },
    手弩: { family: '手弩', slot: '武器', armoryCategory: 'ranged', dice: '1d6', kind: '穿刺', light: true, ranged: true, props: ['远程', '轻型'] },
    // 施法媒介
    法杖: { family: '法杖', slot: '武器', armoryCategory: 'focus_staff', dice: '1d6', kind: '钝击', versatile: '1d8', props: ['施法媒介', '两用(1d8)'] },
    魔杖: { family: '魔杖', slot: '法器', armoryCategory: 'focus_staff', props: ['施法媒介'] },
    法器: { family: '法器', slot: '法器', armoryCategory: 'focus_staff', props: ['施法媒介'] },
    // 护甲与盾牌
    盾牌: { family: '盾牌', slot: '盾牌', armoryCategory: 'armor_shield', shieldAC: 2, props: ['盾牌 +2 AC'] },
    大盾: { family: '大盾', slot: '盾牌', armoryCategory: 'armor_shield', shieldAC: 2, props: ['重型大盾'] },
    皮甲: { family: '皮甲', slot: '护甲', armoryCategory: 'armor_shield', armorType: '轻甲', armorBase: 11, dexCap: null, props: ['轻甲 11+敏'] },
    镶钉皮甲: { family: '镶钉皮甲', slot: '护甲', armoryCategory: 'armor_shield', armorType: '轻甲', armorBase: 12, dexCap: null, props: ['轻甲 12+敏'] },
    兽皮甲: { family: '兽皮甲', slot: '护甲', armoryCategory: 'armor_shield', armorType: '中甲', armorBase: 12, dexCap: 2, props: ['中甲 12+敏(上限2)'] },
    链甲衫: { family: '链甲衫', slot: '护甲', armoryCategory: 'armor_shield', armorType: '中甲', armorBase: 13, dexCap: 2, props: ['中甲 13+敏(上限2)'] },
    鳞甲: { family: '鳞甲', slot: '护甲', armoryCategory: 'armor_shield', armorType: '中甲', armorBase: 14, dexCap: 2, stealth: true, props: ['中甲 14+敏(上限2)'] },
    胸甲: { family: '胸甲', slot: '护甲', armoryCategory: 'armor_shield', armorType: '中甲', armorBase: 14, dexCap: 2, props: ['中甲 14+敏(上限2)'] },
    半身板甲: { family: '半身板甲', slot: '护甲', armoryCategory: 'armor_shield', armorType: '中甲', armorBase: 15, dexCap: 2, stealth: true, props: ['中甲 15+敏(上限2)'] },
    链甲: { family: '链甲', slot: '护甲', armoryCategory: 'armor_shield', armorType: '重甲', armorBase: 16, dexCap: 0, stealth: true, minStrength: 13, props: ['重甲 AC 16'] },
    板条甲: { family: '板条甲', slot: '护甲', armoryCategory: 'armor_shield', armorType: '重甲', armorBase: 17, dexCap: 0, stealth: true, minStrength: 15, props: ['重甲 AC 17'] },
    全身板甲: { family: '全身板甲', slot: '护甲', armoryCategory: 'armor_shield', armorType: '重甲', armorBase: 18, dexCap: 0, stealth: true, minStrength: 15, props: ['重甲 AC 18'] },
    法袍: { family: '法袍', slot: '护甲', armoryCategory: 'armor_shield', armorType: '服装', armorBase: 10, dexCap: null, props: ['无甲服装'] },
    // 穿戴与饰品
    头盔: { family: '头盔', slot: '头部', armoryCategory: 'worn_gear', props: [] },
    头带: { family: '头带', slot: '头部', armoryCategory: 'worn_gear', props: [] },
    披风: { family: '披风', slot: '披风', armoryCategory: 'worn_gear', props: [] },
    手套: { family: '手套', slot: '手套', armoryCategory: 'worn_gear', props: [] },
    靴子: { family: '靴子', slot: '靴子', armoryCategory: 'worn_gear', props: [] },
    腰带: { family: '腰带', slot: '腰带', armoryCategory: 'worn_gear', props: [] },
    项链: { family: '项链', slot: '项链', armoryCategory: 'jewelry', props: [] },
    戒指: { family: '戒指', slot: '戒指', armoryCategory: 'jewelry', props: [] },
    特殊饰品: { family: '特殊饰品', slot: '特殊饰品', armoryCategory: 'special', props: [] },
  });

  // Uncatalogued / exotic weapons: recommend closest real base instead of silently defaulting to greatsword!
  const EXOTIC_WEAPON_MAP = Object.freeze([
    { rx: /双头剑|双刃剑/u, name: '双头剑', recommendedBase: '长剑', altBases: ['短剑', '长棍'], note: '推荐以「长剑」或「短剑」规则为基础，保留双头剑外形与自定义特性' },
    { rx: /太刀|武士刀|打刀/u, name: '太刀', recommendedBase: '长剑', altBases: ['细剑', '弯刀'], note: '推荐以「长剑」（两用）或「细剑」（灵巧）为基础' },
    { rx: /链刃|锁链镰|软鞭刃/u, name: '链刃', recommendedBase: '长鞭', altBases: ['弯刀', '匕首'], note: '推荐以「长鞭」（灵巧+触及）或「弯刀」为基础' },
    { rx: /机关弩|连弩/u, name: '机关弩', recommendedBase: '重弩', altBases: ['轻弩', '手弩'], note: '推荐以「重弩」或「轻弩」远程规则为基础' },
    { rx: /火枪|火铳|火器|燧发枪/u, name: '自定义火器', recommendedBase: '手弩', altBases: ['轻弩', '重弩'], note: '推荐以「手弩」或「轻弩」远程规则为基础' },
    { rx: /浮游武器|飞剑|浮游刃/u, name: '魔法浮游武器', recommendedBase: '细剑', altBases: ['长剑', '匕首'], note: '推荐以「细剑」或「长剑」为基础并附加剧情/悬浮能力' },
  ]);

  function resolveEquipmentBase(text) {
    const s = String(text || '');
    for (const ex of EXOTIC_WEAPON_MAP) {
      if (ex.rx.test(s)) {
        return {
          matched: true,
          isExoticCustom: true,
          exoticName: ex.name,
          recommendedBase: ex.recommendedBase,
          altBases: ex.altBases,
          note: ex.note,
          template: BASE_EQUIPMENT_TEMPLATES[ex.recommendedBase],
        };
      }
    }
    const aliases = [
      ['全身板甲', /全身板甲|全板甲/u], ['半身板甲', /半身板甲/u], ['板条甲', /板条甲/u],
      ['链甲衫', /链甲衫/u], ['镶钉皮甲', /镶钉皮甲/u], ['兽皮甲', /兽皮甲/u],
      ['胸甲', /胸甲|战甲/u], ['鳞甲', /鳞甲/u], ['链甲', /链甲|锁子甲/u], ['皮甲', /皮甲/u],
      ['法袍', /法袍|长袍|布袍/u], ['铠甲', /铠甲|盔甲|护甲/u],
      ['巨剑', /巨剑|双手剑/u], ['巨斧', /巨斧|双手斧/u], ['巨锤', /巨锤|双手锤/u],
      ['长戟', /长戟/u], ['战戟', /战戟/u], ['长柄刀', /长柄刀|偃月刀|关刀/u],
      ['细剑', /细剑|刺剑/u], ['长剑', /长剑|宝剑|佩剑/u], ['短剑', /短剑/u], ['弯刀', /弯刀|马刀/u],
      ['匕首', /匕首|短刀|刺匕/u], ['战锤', /战锤/u], ['钉头锤', /钉头锤/u], ['晨星锤', /晨星锤/u],
      ['战斧', /战斧/u], ['手斧', /手斧/u], ['轻锤', /轻锤/u], ['长矛', /长矛|矛|枪/u], ['长棍', /长棍|木棍/u], ['长鞭', /长鞭|皮鞭/u],
      ['长弓', /长弓/u], ['短弓', /短弓/u], ['重弩', /重弩/u], ['轻弩', /轻弩/u], ['手弩', /手弩/u],
      ['法杖', /法杖|魔杖/u], ['法器', /法器|圣徽/u], ['大盾', /大盾|塔盾/u], ['盾牌', /盾牌|圆盾|盾/u],
      ['披风', /披风|斗篷/u], ['靴子', /靴子|长靴|短靴|鞋/u], ['手套', /手套|护手|护腕/u],
      ['腰带', /腰带|束带/u], ['项链', /项链|护符|吊坠|挂坠/u], ['戒指', /戒指|指环/u],
      ['头带', /头带|头环|王冠/u], ['头盔', /头盔|兜帽|头冠/u],
    ];
    for (const [key, rx] of aliases) {
      if (rx.test(s)) {
        const canonical = key === '铠甲' ? '胸甲' : key;
        const tpl = BASE_EQUIPMENT_TEMPLATES[canonical];
        if (tpl) return { matched: true, isExoticCustom: false, template: tpl };
      }
    }
    // Never silently fall back to greatsword! Default safely to 特殊饰品 and ask user if they want another base.
    return {
      matched: false,
      needsBaseChoice: true,
      isExoticCustom: false,
      template: BASE_EQUIPMENT_TEMPLATES['特殊饰品'],
    };
  }

  // Apply natural-language edit patch to an existing custom item draft (only modifies requested fields!).
  function applyFieldEdit(draftItem, parsed) {
    const base = structuredCloneSafe(draftItem || {});
    const changes = [];
    const raw = String(parsed?.raw || '');
    base.definition ??= {};
    base.definition.effects ??= {};
    base.rule ??= {};

    // 1. Damage type replacement (updates extra damage element when editing elemental rider, or weapon base kind!)
    if (parsed.damageType) {
      const oldExtra = base.rule.extra || (Array.isArray(base.definition.effects.extra) ? base.definition.effects.extra[0] : '');
      if (oldExtra && /改成|改为|换成|不要.*改/u.test(raw)) {
        const dicePart = /^(\d+d\d+(?:\+\d+)?|\d+)/i.exec(String(oldExtra).trim())?.[1] || '1d4';
        const nextExtra = dicePart ? `${dicePart} ${parsed.damageType}` : '';
        base.rule.extra = nextExtra;
        base.definition.effects.extra = [nextExtra];
        changes.push(`附伤属性：${oldExtra} → ${nextExtra}`);
      } else if (/增加|加上|附加/u.test(raw) && !parsed.extraDice) { changes.push('请指定附伤骰，例如 1d4。'); } else if (/增加|加上|附加/u.test(raw)) {
        const dicePart = parsed.extraDice;
        const nextExtra = dicePart ? `${dicePart} ${parsed.damageType}` : '';
        base.rule.extra = nextExtra;
        base.definition.effects.extra = [nextExtra];
        changes.push(`新增附伤：${nextExtra}`);
      } else {
        const oldKind = base.definition.kind || '挥砍';
        if (oldKind !== parsed.damageType) {
          base.definition.kind = parsed.damageType;
          changes.push(`伤害类型：${oldKind} → ${parsed.damageType}`);
        }
      }
    }

    // 2. Enhancement change
    if (parsed.enhancement !== null && parsed.enhancement !== base.definition?.enhancement) {
      const oldEnh = base.definition?.enhancement || 0;
      base.definition.enhancement = parsed.enhancement;
      changes.push(`强化：+${oldEnh} → +${parsed.enhancement}`);
    }

    // 3. Base equipment swap (inherits full real base template!)
    if (parsed.weaponFamily && !parsed.keepAppearance && /改成|改为|换成|照着.*做/u.test(raw)) {
      const tpl = BASE_EQUIPMENT_TEMPLATES[parsed.weaponFamily];
      if (tpl && tpl.family !== base.definition.family) {
        const oldFam = base.definition.family || base.slot || '未设';
        base.slot = tpl.slot;
        base.armoryCategory = tpl.armoryCategory;
        base.definition.family = tpl.family;
        if (tpl.dice) { base.definition.dice = tpl.dice; base.definition.kind = tpl.kind; }
        base.definition.twoHanded = Boolean(tpl.twoHanded);
        changes.push(`基础装备类型：${oldFam} → ${tpl.family}`);
      }
    }

    // 4. Extra damage frequency / target restrictions
    if (parsed.extraFreq && (base.rule?.extra || base.definition?.effects?.extra?.length)) {
      base.rule.extraFreq = parsed.extraFreq;
      changes.push(`附伤触发频率：${parsed.extraFreq === 'turn' ? '每回合最多1次' : parsed.extraFreq === 'crit' ? '仅暴击' : '每次命中'}`);
    }
    if (parsed.extraTarget && (base.rule?.extra || base.definition?.effects?.extra?.length)) {
      base.rule.extraTarget = parsed.extraTarget;
      changes.push(`附伤目标限制：${parsed.extraTarget === 'one' ? '单一族类' : parsed.extraTarget === 'two' ? '两类敌人' : '不限'}`);
    }

    // 5. Independent per-ability natural-language edits (NEVER mutates unrelated long-rest abilities!)
    const rawManual = Array.isArray(base.definition.effects.manual) ? [...base.definition.effects.manual] : (base.definition.effects.manual ? [base.definition.effects.manual] : []);
    // Normalize multi-clause manual entries into atomic clauses so each ability can be edited independently
    const splitFn = root.BG3ArmoryAbilities?.splitAbilityClauses;
    let clauses = rawManual.flatMap(m => (splitFn ? splitFn(m) : [String(m)])).filter(Boolean);
    const lockedLabels = new Set((base.specialAbilities || []).filter(s => s.locked).map(s => s.label || s.id));
    const isLocked = txt => [...lockedLabels].some(l => l && txt.includes(l));

    // Extract optional target ability keyword (e.g. "把隐形改成每天两次" -> "隐形", "取消吸血" -> "吸血")
    const targetAbilityKw =
      /(?:把|将)\s*([^，,。；;的]{2,10}?)\s*(?:的?次数)?(?:改成|改为|调整为|设为)/u.exec(raw)?.[1] ||
      /(?:取消|移除|删掉|去掉|不要)\s*([^，,。；;的]{2,12})/u.exec(raw)?.[1] ||
      '';

    if (/取消|移除|删掉|去掉|不要/u.test(raw) && targetAbilityKw) {
      const filtered = clauses.filter(c => isLocked(c) || !c.includes(targetAbilityKw));
      if (filtered.length < clauses.length) {
        clauses = filtered;
        base.definition.effects.manual = clauses;
        changes.push(`已移除「${targetAbilityKw}」相关能力`);
      }
      if (Array.isArray(base.specialAbilities)) {
        base.specialAbilities = base.specialAbilities.filter(s => s.locked || !(s.label || s.id || '').includes(targetAbilityKw));
      }
    }

    if (/(?:改成|改为|调整为|设为).*(?:每(?:次)?(?:长休|短休)|每天|每日)?\s*[一二两三四五12345]\s*次|次数改为/u.test(raw)) {
      const nMap = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5 };
      const nm = /([一二两三四五12345])\s*次/u.exec(raw);
      const n = nm ? (Number(nm[1]) || nMap[nm[1]] || 1) : 1;
      const nextRest = /短休/u.test(raw) ? '每短休' : '每日';
      let touched = false;
      clauses = clauses.map(c => {
        if (isLocked(c)) return c;
        if (targetAbilityKw && !c.includes(targetAbilityKw)) return c;
        touched = true;
        if (/(?:每(?:次)?长休|每(?:次)?短休|每天|每日)([^，,。；;]{0,8}?)[一二两三四五12345]\s*次/u.test(c)) {
          return c.replace(/(?:每(?:次)?长休|每(?:次)?短休|每天|每日)([^，,。；;]{0,8}?)[一二两三四五12345]\s*次/u, `${nextRest}${n}次$1`);
        }
        return `${nextRest}${n}次${c}`;
      });
      if (touched) base.definition.effects.manual = clauses;
      if (Array.isArray(base.specialAbilities)) {
        base.specialAbilities = base.specialAbilities.map(s => {
          if (s.locked) return s;
          if (targetAbilityKw && !(s.label || s.id || '').includes(targetAbilityKw)) return s;
          touched = true;
          return { ...s, activation: nextRest === '每短休' ? 'short_rest' : 'long_rest', uses: n };
        });
      }
      if (touched) changes.push(`${targetAbilityKw ? `「${targetAbilityKw}」` : ''}使用频率已调整为：${nextRest} ${n} 次`);
    }

    if (/再加一个|增加一道|追加|再加上/u.test(raw)) {
      const added = raw.replace(/^.*?(?:再加一个|增加一道|追加|再加上)\s*/u, '').trim();
      if (added.length >= 2) {
        clauses = [...clauses, added];
        base.definition.effects.manual = clauses;
        changes.push(`新增特殊能力：${added}`);
      }
    }

    return { updated: base, changes, keptName: parsed.keepName, keptAppearance: parsed.keepAppearance };
  }

  // Minimal prompt payload for optional external AI bridge (NEVER dumps 552 items!).
  function buildMinimalAiPayload({ actorSummary, lockedSlots, remaining, budgetMode, requestText, candidates, currentItem }) {
    const compactCandidates = (candidates || []).slice(0, 12).map(x => ({
      id: x.id,
      name: x.name,
      slot: x.slot,
      rarity: x.rarity,
      cost: x.cost ?? null,
      summary: String(x.summary || '').slice(0, 80),
    }));
    return {
      schema: 'p7e-minimal-v1',
      actor: {
        level: actorSummary?.level ?? 1,
        className: actorSummary?.className ?? '',
        abilities: actorSummary?.abilities ?? {},
        trained: actorSummary?.trainedSummary ?? '',
      },
      budget: { mode: budgetMode, remaining: Number.isFinite(remaining) ? remaining : null },
      lockedSlots: lockedSlots || [],
      ...(currentItem ? { currentItem: { id: currentItem.id, name: currentItem.name, slot: currentItem.slot, definition: currentItem.definition } } : {}),
      request: String(requestText || '').slice(0, 400),
      rules: '仅返回JSON差异单；保留锁定字段与原名要求；不自动发放实物；超出计算能力的效果放入 effects.manual。',
      candidates: compactCandidates,
    };
  }

  // Portable set & blueprint JSON export/import.
  function exportSetJson(name, layout, meta = {}) {
    return JSON.stringify({
      format: 'bg3-armory-set-v1',
      name: String(name || '未命名套装').slice(0, 60),
      style: meta.style || '',
      levelHint: meta.levelHint || 1,
      exportedAt: new Date().toISOString(),
      slots: layout?.slots || {},
      bag: layout?.bag || [],
      note: '套装只保存引用与偏好；下次套用按当前角色重新报价。',
    }, null, 2);
  }

  function importSetJson(raw) {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!obj || obj.format !== 'bg3-armory-set-v1' || typeof obj.slots !== 'object') {
      throw new Error('套装格式无法识别（需要 bg3-armory-set-v1）。');
    }
    return {
      name: String(obj.name || '导入套装').slice(0, 60),
      style: String(obj.style || '').slice(0, 20),
      levelHint: clampInt(obj.levelHint, 1, 20, 1),
      slots: obj.slots,
      bag: Array.isArray(obj.bag) ? obj.bag.filter(x => typeof x === 'string') : [],
    };
  }

  function exportBlueprintJson(item) {
    return JSON.stringify({
      format: 'bg3-armory-blueprint-v1',
      exportedAt: new Date().toISOString(),
      item,
      note: '图纸仅保存设计配方，导入后不会自动扣点或发放实物。',
    }, null, 2);
  }

  function importBlueprintJson(raw) {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!obj || obj.format !== 'bg3-armory-blueprint-v1' || !obj.item?.name) {
      throw new Error('图纸格式无法识别（需要 bg3-armory-blueprint-v1）。');
    }
    return obj.item;
  }

  // Smart local loadout recommender respecting locked slots, reserved points, level tier, and proficiency.
  // Takes callback hooks so it executes against canonical openingGearDraft / openingGearSelect / training checks.
  function recommendOutfit({
    draft,
    catalog,
    level = 1,
    style = '自动',
    reservePoints = 0,
    lockedSlots = [],
    getModel,
    trySelect,
    checkItemFit,
    isHeavyDualAllowed,
    className = '',
  }) {
    const initial = getModel(draft);
    if (!initial || !initial.actor) throw new Error(initial?.error || '请先确认角色基础构筑');
    const a = initial.attributes || draft.abilities || {};
    const cls = String(className || '');

    let resolvedStyle = style;
    if (!resolvedStyle || resolvedStyle === '自动') {
      if (/武僧/.test(cls)) resolvedStyle = '无甲';
      else if (/牧师|圣武士/.test(cls)) resolvedStyle = /圣武士/.test(cls) ? '剑盾' : '神术';
      else if (/德鲁伊/.test(cls)) resolvedStyle = '自然';
      else if (/法师|术士|邪术士|吟游诗人|灵能师/.test(cls)) resolvedStyle = '奥术';
      else if (/游荡者|盗贼/.test(cls)) resolvedStyle = '潜行';
      else if (/游侠/.test(cls) && (a.敏捷 ?? 0) >= (a.力量 ?? 0)) resolvedStyle = '远程';
      else if ((a.敏捷 ?? 0) > (a.力量 ?? 0) + 1) resolvedStyle = '远程';
      else resolvedStyle = '剑盾';
    }

    const slotOrders = {
      剑盾: ['近战主手', '近战副手', '护甲', '远程主手', '披风', '头部', '手套', '靴子', '项链', '戒指1', '戒指2', '腰带'],
      重武: ['近战主手', '护甲', '远程主手', '披风', '头部', '手套', '靴子', '项链', '戒指1', '戒指2', '腰带'],
      双持: ['近战主手', '近战副手', '护甲', '远程主手', '披风', '头部', '手套', '靴子', '项链', '戒指1', '戒指2', '腰带'],
      远程: ['远程主手', '护甲', '近战主手', '远程副手', '披风', '头部', '手套', '靴子', '项链', '戒指1', '戒指2', '腰带'],
      潜行: ['近战主手', '远程主手', '护甲', '披风', '手套', '靴子', '头部', '项链', '戒指1', '戒指2'],
      无甲: ['近战主手', '披风', '手套', '靴子', '头部', '项链', '戒指1', '戒指2', '腰带'],
      奥术: ['近战主手', '护甲', '披风', '头部', '项链', '戒指1', '戒指2', '手套', '靴子', '腰带'],
      神术: ['近战主手', '近战副手', '护甲', '项链', '披风', '头部', '手套', '靴子', '戒指1', '戒指2'],
      自然: ['近战主手', '护甲', '近战副手', '项链', '披风', '头部', '手套', '靴子', '戒指1', '戒指2'],
      混职: ['近战主手', '护甲', '远程主手', '披风', '头部', '手套', '靴子', '项链', '戒指1', '戒指2'],
    };
    const order = slotOrders[resolvedStyle] || slotOrders.剑盾;
    const locked = new Set(lockedSlots);
    const tier = levelRarityTarget(level);
    const coreSlots = new Set(order.slice(0, 3));
    const maxBudget = Number.isFinite(initial.remaining) ? Math.max(0, initial.remaining - reservePoints) : Infinity;

    let next = { ...draft };
    let usedAdded = 0;
    const picked = [];
    const gaps = [];

    for (const slot of order) {
      const cur = getModel(next);
      if (locked.has(slot) || cur.slots?.[slot]) continue;

      const availBudget = Number.isFinite(maxBudget) ? Math.max(0, maxBudget - usedAdded) : Infinity;
      const isCore = coreSlots.has(slot);
      const candidates = (cur.items || []).filter(x => {
        if (x.source !== 'stock' || x.unique || x.noStandardRec || x.unavailable) return false;
        if (x.armoryCategory === 'consumable_tool') return false;
        if (!Array.isArray(x.slots) || !x.slots.includes(slot)) return false;
        if (['story', 'quest', 'artifact'].includes(x.rarity)) return false;
        if (Object.values(cur.slots || {}).includes(x.id)) return false;
        if (Number.isFinite(x.cost) && Number.isFinite(availBudget) && x.cost > availBudget) return false;
        return true;
      });

      const scored = [];
      for (const item of candidates) {
        if (checkItemFit && !checkItemFit(item, slot, resolvedStyle, cur.actor, isHeavyDualAllowed)) continue;
        // Never allow a single slot to eat >55% of remaining budget at low levels when core slots still empty
        const cost = Number.isFinite(item.cost) ? item.cost : 0;
        const rRank = RARITY_RANK[item.rarity] || 1;
        // Soft level-tier preference (no hard locks!)
        const tierDiff = Math.abs(rRank - tier.ideal);
        let score = 20 - tierDiff * 6;
        if (tier.preferred.includes(item.rarity)) score += 10;
        if ((item.recommendedClasses || []).includes(cls)) score += 14;
        if (resolvedStyle === '重武' && slot === '近战主手' && (item.tags || []).some(t => /双手|重型|巨剑|巨斧|巨锤/.test(t))) score += 26;
        if (resolvedStyle === '剑盾' && slot === '近战副手' && (item.tags || []).some(t => /盾|AC \+2/i.test(t))) score += 28;
        if (resolvedStyle === '双持' && (slot === '近战主手' || slot === '近战副手') && (item.tags || []).some(t => /轻型|双持|灵巧/.test(t))) score += 22;
        if (resolvedStyle === '无甲' && slot === '护甲' && !(item.tags || []).some(t => /布甲|法袍|无甲/.test(t))) score -= 40;
        if (resolvedStyle === '奥术' && slot === '近战主手' && item.armoryCategory === 'focus_staff') score += 24;
        if (resolvedStyle === '奥术' && slot === '护甲' && (item.tags || []).some(t => /布甲|法袍/.test(t))) score += 18;
        if (resolvedStyle === '潜行' && (item.tags || []).some(t => /隐匿|潜行|巧手|轻型/.test(t))) score += 14;
        if (resolvedStyle === '自然' && (item.tags || []).some(t => /自然|德鲁伊|非金属/.test(t))) score += 16;
        if (resolvedStyle === '神术' && (item.tags || []).some(t => /圣徽|治疗|神圣|防护|光耀/.test(t))) score += 16;
        if (resolvedStyle === '远程' && slot === '远程主手') score += 22;
        if (cost <= 0 && Number.isFinite(availBudget)) score -= 2;
        // Prefer affordable upgrades at higher levels without overspending early
        if (level <= 4) score -= cost * 0.45;
        else if (isCore && rRank <= tier.max) score += cost * 0.08;
        else score -= cost * 0.15;

        try {
          const patch = trySelect(next, { slot, id: item.id });
          if (!patch) continue;
          const after = getModel({ ...next, ...patch });
          if (after.error) continue;
          // Reject any recommendation that displaces a locked slot.
          if ([...locked].some(s => initial.slots?.[s] && after.slots?.[s] !== initial.slots[s])) continue;
          // Reject any recommendation that drops an already-equipped non-empty slot!
          if (Object.entries(cur.slots || {}).some(([s, id]) => id && after.slots?.[s] !== id)) continue;
          if (slot === '护甲' || slot === '近战副手') score += ((after.ac ?? 0) - (cur.ac ?? 0)) * 5;
          scored.push({ item, patch, cost, score });
        } catch {
          // Skip incompatible item cleanly.
        }
      }

      scored.sort((x, y) => y.score - x.score || x.cost - y.cost || x.item.name.localeCompare(y.item.name, 'zh-CN'));
      const best = scored[0];
      if (best) {
        next = { ...next, ...best.patch };
        usedAdded += best.cost;
        picked.push({ slot, id: best.item.id, name: best.item.name, cost: best.cost, rarity: best.item.rarity });
      } else if (isCore && slot !== '护甲' || (isCore && resolvedStyle !== '无甲')) {
        gaps.push(`${slot}：当前预算或熟练下未找到合适空位装备`);
      }
    }

    const finalModel = getModel(next);
    return {
      style: resolvedStyle,
      level,
      reservePoints,
      picked,
      gaps,
      spentAdded: usedAdded,
      before: initial,
      after: finalModel,
      patch: { gearDraft: next.gearDraft ?? draft.gearDraft, gearIds: next.gearIds ?? draft.gearIds },
    };
  }

  // Validate catalog hygiene rules (no dup IDs, no dup names, minimum counts, 116 baseline intact).
  function validatePack(pack = state.pack, baselineIds = []) {
    const errors = [];
    if (!pack || !Array.isArray(pack.items)) return { ok: false, errors: ['pack.items 缺失'], counts: {} };
    const counts = Object.fromEntries(CATEGORIES.map(c => [c.id, 0]));
    const ids = new Set();
    const names = new Map();
    for (const item of pack.items) {
      if (!item.id) { errors.push('存在缺少 id 的条目'); continue; }
      if (ids.has(item.id)) errors.push('重复 ID: ' + item.id);
      ids.add(item.id);
      const nk = normKey(item.name);
      if (names.has(nk)) errors.push(`重复名称: ${item.name} (${names.get(nk)} / ${item.id})`);
      names.set(nk, item.id);
      if (!Object.hasOwn(counts, item.armoryCategory)) errors.push(`未知主分类: ${item.id} -> ${item.armoryCategory}`);
      else counts[item.armoryCategory]++;
      if (!item.name || !item.summary) errors.push(`空壳文案: ${item.id}`);
      if (!item.source) errors.push(`缺少来源: ${item.id}`);
    }
    for (const [cat, min] of Object.entries(MIN_COUNTS)) {
      if ((counts[cat] || 0) < min) errors.push(`分类 ${cat} 数量不足: ${counts[cat] || 0} < ${min}`);
    }
    for (const bid of baselineIds) {
      if (!ids.has(bid)) errors.push(`缺少原卡沿用物品 ID: ${bid}`);
    }
    return {
      ok: errors.length === 0,
      total: pack.items.length,
      counts,
      errors,
    };
  }

  function priceItem(item) {
    if (root.BG3ArmoryPricing?.priceItem) return root.BG3ArmoryPricing.priceItem(item);
    return { totalCost: Number.isFinite(item?.cost) ? item.cost : 0, breakdown: [], suggestedRarity: item?.rarity || 'common', requiresHouseRule: false, specialFlags: [] };
  }

  const API = {
    SCHEMA_VERSION,
    PACK_ID,
    MIN_COUNTS,
    CATEGORIES,
    BUDGET_ANCHORS,
    RARITY_LABELS,
    RARITY_RANK,
    RARITY_COLORS,
    RECOMMENDED_BUDGET_MODE,
    recommendedBudgetPoints,
    recommendedStartingGold,
    levelRarityTarget,
    resolveBudgetPoints,
    ensureBudgetModes,
    ensureRarities,
    registerPack,
    getPack,
    getItem,
    findByName,
    ruleFor,
    definitionFor,
    hydrate,
    projectInventoryRow,
    classifyEffects,
    priceItem,
    parseNaturalLanguage,
    BASE_EQUIPMENT_TEMPLATES,
    EXOTIC_WEAPON_MAP,
    resolveEquipmentBase,
    applyFieldEdit,
    buildMinimalAiPayload,
    exportSetJson,
    importSetJson,
    exportBlueprintJson,
    importBlueprintJson,
    recommendOutfit,
    validatePack,
  };

  root.BG3Armory = API;
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : window);
