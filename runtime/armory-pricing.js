/* 《剑湾手札》P7-E.1 统一装备估价引擎 (standalone, zero external deps)
 * 严格遵循 P7-E1-自定义装备估价/01-统一估价设计.md 与 03-属性保底九件试价.csv。
 * 原则：总价 = ceil(基础模板价 + 有效能力费 + 特殊机制费 + 组合费)。
 * 不受玩家剩余点数、财富、属性高低、等级、文案长度、名称华丽度或 AI 报价影响。
 */
(function (root) {
  'use strict';

  const PRICING_VERSION = 'p7e3-unified-v4';

  function getAbilitiesModule() {
    if (root.BG3ArmoryAbilities) return root.BG3ArmoryAbilities;
    try { if (typeof require === 'function') return require('./armory-abilities.js'); } catch {}
    return null;
  }

  // Non-magical ability floor surcharges (identical for all 6 abilities; index = score - 10)
  const ABILITY_FLOOR_FEES = Object.freeze([
    0, 3, 8, 12, 20, 25, 40, 50, 75, 85, // 10..19
    125, 145, 195, 215, 275, 305, 375, 415, 495, 545, // 20..29
  ]); // 30 => special house rule

  const ENHANCEMENT_FEES = Object.freeze([0, 20, 55, 110]);
  const WEAPON_HIT_FEES = Object.freeze([0, 14, 38, 78]);
  const ALL_HIT_FEES = Object.freeze([0, 30, 80, 160]);
  const AC_FEES = Object.freeze([0, 35, 90, 175]);
  const ALL_SAVE_FEES = Object.freeze([0, 35, 90, 175]);
  const SINGLE_SAVE_FEES = Object.freeze([0, 10, 25, 50]);
  const SPELL_HIT_FEES = Object.freeze([0, 20, 55, 110]);
  const SPELL_DC_FEES = Object.freeze([0, 40, 105, 200]);
  const ABILITY_BONUS_FEES = Object.freeze([0, 25, 65, 125, 205]);
  const SPELL_LEVEL_FEES = Object.freeze([8, 15, 25, 40, 65, 95, 135, 185, 250, 330]);

  const FREQ_MULT = Object.freeze({ hit: 1.0, turn: 0.5, crit: 0.2 });
  const TARGET_MULT = Object.freeze({ any: 1.0, two: 0.7, one: 0.5 });

  // Non-magical base template prices (cosmetic flair, heraldry, lore = 0)
  const BASE_WEAPON_COST = Object.freeze({
    巨剑: 15, 巨锤: 15, 巨斧: 12,
    长剑: 10, 战斧: 12, 战锤: 12, 细剑: 10, 刺剑: 10, 弯刀: 10, 短剑: 10, 匕首: 8,
    长戟: 14, 战戟: 14, 长枪: 10, 骑枪: 14, 战镰: 12, 鞭: 10, 镰刀: 7, 手斧: 6, 木棒: 5,
    钉头锤: 10, 晨星锤: 11, 连枷: 10, 战镐: 9, 三叉戟: 10, 矛: 10, 长棍: 10, 拳套: 8,
    长弓: 15, 短弓: 10, 重弩: 16, 轻弩: 10, 手弩: 14, 投石索: 4, 飞镖: 6, 投枪: 10,
    投掷刃: 10, 吹箭: 8, 标枪: 8, 手铳: 18, 火枪: 18, 散弹铳: 18,
  });

  const BASE_ARMOR_COST_BY_DEF = (armorType, armorBase, dexCap, stealth, minStrength) => {
    // Distinguish alternative base AC formulas (cloth robes like Mage Armor 13+DEX / Archmagi 15+DEX)
    // from stackable magic AC bonuses! In equipmentAc(), typed armor replaces base AC and does NOT stack with unarmored defense.
    if (armorType === '布甲') {
      if (armorBase <= 10) return { base: 5, extraAc: 0, upgrade: 0, bonusNote: '', formulaLabel: '基础法袍' };
      if (armorBase <= 12) return { base: 18, extraAc: 0, upgrade: 0, bonusNote: '', formulaLabel: `替代护甲公式（AC ${armorBase}+敏，无甲可用）` };
      if (armorBase === 13) return { base: 20, extraAc: 0, upgrade: 0, bonusNote: '', formulaLabel: '替代护甲公式（AC 13+敏，等效法师护甲）' };
      // e.g. Robe of the Archmagi (15+DEX) = Mage Armor base (13+DEX, 20 pts) + 2 magic AC (90 pts) = 110 pts!
      return { base: 20, extraAc: armorBase - 13, upgrade: 0, bonusNote: '', formulaLabel: `替代护甲公式（基准 13+敏，额外 +${armorBase - 13} AC）` };
    }
    if (armorType === '轻甲') {
      const base = armorBase <= 11 ? (stealth ? 5 : 8) : 12;
      const extraAc = Math.max(0, armorBase - 12);
      return { base, extraAc, upgrade: 0, bonusNote: '', formulaLabel: armorBase <= 11 ? '基础皮甲' : '基础镶钉皮甲' };
    }
    if (armorType === '中甲') {
      let base = armorBase <= 12 ? 10 : armorBase === 13 ? 15 : armorBase === 14 ? (stealth ? 15 : 25) : 32;
      const extraAc = Math.max(0, armorBase - 15);
      let upgrade = 0;
      const notes = [];
      if (armorBase >= 15 && !stealth) { upgrade += 20; notes.push('免除隐匿劣势'); }
      if (dexCap > 2) { upgrade += (dexCap - 2) * 15; notes.push(`敏捷上限+${dexCap - 2}`); }
      return { base, extraAc, upgrade, bonusNote: notes.join('、'), formulaLabel: armorBase >= 15 ? '基础半身板甲' : armorBase === 14 ? '基础胸甲/鳞甲' : '基础中甲' };
    }
    if (armorType === '重甲') {
      let base = armorBase <= 14 ? 12 : armorBase <= 16 ? 18 : armorBase === 17 ? 34 : 45;
      const extraAc = Math.max(0, armorBase - 18);
      let upgrade = 0;
      const notes = [];
      if (armorBase >= 16 && !stealth) { upgrade += 20; notes.push('免除隐匿劣势'); }
      if (armorBase >= 16 && !minStrength) { upgrade += 15; notes.push('免除力量门槛'); }
      return { base, extraAc, upgrade, bonusNote: notes.join('、'), formulaLabel: armorBase >= 18 ? '基础全身板甲' : armorBase === 17 ? '基础板条重甲' : '基础链甲' };
    }
    return { base: 10, extraAc: 0, upgrade: 0, bonusNote: '', formulaLabel: '基础护甲' };
  };

  const PHYSICAL_DAMAGE = new Set(['挥砍', '穿刺', '钝击']);
  const ELEMENTAL_DAMAGE = new Set(['火焰', '寒冷', '闪电', '雷鸣', '强酸', '毒素', '光耀', '黯蚀', '心灵', '力场']);

  function avgDice(expr) {
    const s = String(expr || '').trim();
    const m = /^(\d+)d(\d+)(?:\s*\+\s*(\d+))?$/i.exec(s);
    if (m) return Number(m[1]) * (Number(m[2]) + 1) / 2 + (Number(m[3]) || 0);
    const n = Number(s);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function abilityFloorFee(score) {
    const n = Math.trunc(Number(score) || 0);
    if (n <= 10) return { fee: 0, special: false };
    if (n >= 30) return { fee: 0, special: true, reason: `属性固定至 ${n} 属于特殊房规` };
    return { fee: ABILITY_FLOOR_FEES[n - 10] ?? 0, special: false };
  }

  function suggestRarity(cost) {
    if (!Number.isFinite(cost) || cost <= 20) return 'common';
    if (cost <= 49) return 'uncommon';
    if (cost <= 99) return 'rare';
    if (cost <= 219) return 'very_rare';
    return 'legendary';
  }

  function tierTableFee(table, level) {
    const n = Math.max(0, Math.trunc(Number(level) || 0));
    if (n < table.length) return table[n];
    const last = table[table.length - 1];
    const prev = table[table.length - 2] ?? 0;
    return last + (n - (table.length - 1)) * Math.max(10, last - prev);
  }

  function parseExtraExpr(expr) {
    const s = String(expr || '').trim();
    const m = /^(\d+d\d+(?:\+\d+)?|\d+)\s*(.+)$/i.exec(s);
    if (!m) return null;
    return { dice: m[1], type: m[2].trim(), avg: avgDice(m[1]) };
  }

  function detectSpecialFlags(item) {
    const flags = [];
    const txt = [
      item?.name, item?.summary,
      ...(Array.isArray(item?.definition?.effects?.manual) ? item.definition.effects.manual : typeof item?.definition?.effects?.manual === 'string' ? [item.definition.effects.manual] : []),
      ...((item?.definition?.actions || []).map(a => a.description || '')),
    ].filter(Boolean).join(' ');
    if (/额外行动|多一次动作|多一个动作/u.test(txt) && item?.armoryCategory !== 'consumable_tool') flags.push('额外行动');
    if (/无限施法|不耗法术位.*无限|任意次数施法/u.test(txt)) flags.push('无限施法');
    if (/免专注|无需专注/u.test(txt) && item?.armoryCategory !== 'consumable_tool') flags.push('免专注');
    if (/无限召唤/u.test(txt)) flags.push('无限召唤');
    if (/永久.*(?:提升|增加|改变).*属性|属性永久/u.test(txt)) flags.push('永久属性变更');
    if (/无限复制|无限生成.*金/u.test(txt)) flags.push('无限复制/经济循环');
    if (/永久复活|无限复活/u.test(txt)) flags.push('永久复活');
    if (/改写因果|重写现实/u.test(txt)) flags.push('改写因果');
    return [...new Set(flags)];
  }

  function resolveBaseCost(item, def, rule) {
    if (item.armoryCategory === 'consumable_tool') return { cost: 0, label: '消耗品/工具' };
    if (def.shieldAC) return { cost: item.id === 'ar_tower_shield' ? 14 : 10, label: item.id === 'ar_tower_shield' ? '基础大盾' : '基础盾牌' };
    if (def.armorBase && def.armorType) {
      const r = BASE_ARMOR_COST_BY_DEF(def.armorType, def.armorBase, def.dexCap ?? 2, !!def.stealth, def.minStrength);
      return {
        cost: r.base,
        extraAc: r.extraAc || 0,
        upgrade: r.upgrade || 0,
        bonusNote: r.bonusNote || '',
        label: r.formulaLabel || `基础${def.armorType}`,
      };
    }
    if (item.slot === '护甲' || item.slot === '服装/护甲') {
      const c = item.id === 'ar_leather_armor' ? 8 : item.id === 'ar_hide_armor' ? 10 : item.id === 'ar_studded_leather' ? 12 : item.id === 'ar_scale_mail' ? 15 : item.id === 'ar_chain_shirt' ? 15 : item.id === 'ar_chain_mail' ? 18 : item.id === 'ar_breastplate' ? 25 : item.id === 'ar_half_plate' ? 32 : item.id === 'ar_splint_mail' ? 34 : 5;
      return { cost: c, label: item.slot === '服装/护甲' ? '基础法袍' : '基础护甲' };
    }
    if (item.armoryCategory === 'focus_staff') return { cost: 10, label: '基础施法媒介' };
    // Paired weapons (e.g. dual hand crossbows, twin daggers, twin shortswords, dual flintlocks)
    if (rule.pair) {
      const fam = def.family || (/手弩/.test(item.name) ? '手弩' : /火铳/.test(item.name) ? '手铳' : /匕首/.test(item.name) ? '匕首' : /短剑/.test(item.name) ? '短剑' : /战刃/.test(item.name) ? '弯刀' : /投斧/.test(item.name) ? '手斧' : '');
      const single = BASE_WEAPON_COST[fam] || 10;
      const pairCost = Math.min(28, Math.round(single * 1.75));
      return { cost: pairCost, label: `成对${fam || '双持武器'}` };
    }
    if (def.family && BASE_WEAPON_COST[def.family] !== undefined) {
      return { cost: BASE_WEAPON_COST[def.family], label: `基础${def.family}` };
    }
    if (rule.dice || def.dice) {
      const d = rule.dice || def.dice;
      if (d === '2d6') return { cost: 15, label: '基础双手重武器' };
      if (d === '1d12') return { cost: 12, label: '基础重型武器' };
      if (d === '1d10') return { cost: 14, label: '基础长兵/重弩' };
      return { cost: 10, label: '基础武器' };
    }
    const slotFriendly = { 头部: '基础头饰', 披风: '基础披风', 手套: '基础手套', 靴子: '基础靴子', 项链: '基础项链', 戒指: '基础戒指', 腰带: '基础腰带', 特殊饰品: '基础奇物' };
    return { cost: 5, label: slotFriendly[item.slot] || '基础饰品' };
  }

  function priceConsumable(item) {
    const rule = item.rule || item.armoryRule || {};
    const sub = item.subCategory || item.category || '';
    const txt = (item.summary || '') + ' ' + (rule.traits || '');
    const breakdown = [];
    let cost = 0;

    // Exact rule-driven pricing for consumables & tools (NEVER rely solely on item.name!)
    if (rule.heal) {
      const avg = avgDice(rule.heal);
      cost = Math.max(6, Math.round(avg * 1.15));
      breakdown.push({ cat: 'special', label: `一次性恢复 ${rule.heal}`, cost });
    } else if (rule.food) {
      cost = Math.max(6, Math.round(rule.food * 0.25));
      breakdown.push({ cat: 'special', label: `营地补给 +${rule.food}`, cost });
    } else if (rule.revive || /复活|回生/.test(item.name + txt)) {
      const is5th = /5\s*环|死者复活/.test(item.name + ' ' + (item.tags || []).join(' '));
      cost = is5th ? 48 : 28; // includes expensive material component value
      breakdown.push({ cat: 'special', label: is5th ? '5环复活卷轴（含昂贵材料价值）' : '3环回生急救卷轴（含钻石材料）', cost });
    } else if (/卷轴/.test(item.name) || sub === '卷轴') {
      const ringM = /(\d)\s*环/.exec((item.tags || []).join(' ') + ' ' + txt);
      const ring = ringM ? Number(ringM[1]) : (/火球|反制|飞行|加速|闪电束|移除诅咒/.test(item.name) ? 3 : /迷踪|死者交谈|隐形|蛛网|复原|灼热|定身/.test(item.name) ? 2 : /任意门/.test(item.name) ? 4 : /高等复原/.test(item.name) ? 5 : 1);
      cost = Math.ceil((SPELL_LEVEL_FEES[ring] ?? 15) * 0.4);
      breakdown.push({ cat: 'special', label: `${ring}环一次性卷轴`, cost });
    } else if (rule.buff || /药剂|药水/.test(item.name) || sub === '药水' || sub === '药剂') {
      const floorM = /力量最低为?\s*(\d{2})/.exec(txt);
      const isHaste = rule.buff === '加速' || /额外动作|多\s*1\s*个动作|加速\s*\d+\s*回合/.test(txt);
      if (floorM) {
        const ff = abilityFloorFee(Number(floorM[1])).fee;
        cost = Math.max(5, Math.ceil(ff * 0.2));
        breakdown.push({ cat: 'ability', label: `至长休属性保底 ${floorM[1]}`, cost });
      } else if (isHaste) {
        // High-impact combat haste elixir (+2 AC + extra action for 3 turns, lethargy drawback)
        cost = 26;
        breakdown.push({ cat: 'special', label: '短时加速药水（额外动作与+2 AC，含昏睡代价）', cost });
      } else if (rule.buff === '隐身' || /隐身|隐形/.test(txt)) {
        cost = 18;
        breakdown.push({ cat: 'special', label: '一次性隐身药水', cost });
      } else if (/飞行速度|飞翔/.test(txt)) {
        cost = 32;
        breakdown.push({ cat: 'special', label: '一次性飞行药水', cost });
      } else if (/抗性/.test(item.name) || /伤害降低\s*50%/.test(txt)) {
        cost = rule.short ? 8 : 12;
        breakdown.push({ cat: 'special', label: rule.short ? '解毒与短休抗毒剂' : '至长休单系抗性药剂', cost });
      } else if (/读心|窥探.*念头/.test(txt)) {
        cost = 22;
        breakdown.push({ cat: 'special', label: '一次性读心药水', cost });
      } else if (/临时生命|体型增大|身体缩小/.test(txt)) {
        cost = 16;
        breakdown.push({ cat: 'special', label: '单次强化/变形药水', cost });
      } else if (rule.onHit) {
        cost = 10;
        breakdown.push({ cat: 'extra', label: `武器涂油（${rule.onHit}）`, cost });
      } else {
        cost = 8;
        breakdown.push({ cat: 'special', label: '基础探索/功能药剂', cost });
      }
    } else if (/箭|弩矢|火药/.test(item.name) || sub === '弹药') {
      const qty = item.packQty || rule.uses || Number((/（(\d+)/.exec(item.name) || [])[1]) || 1;
      if (/精钢羽箭|精钢弩矢/.test(item.name)) {
        cost = 4;
        breakdown.push({ cat: 'base', label: `普通弹药（${qty} 支）`, cost });
      } else if (/火药/.test(item.name)) {
        cost = 8;
        breakdown.push({ cat: 'base', label: `火药与铅弹（${qty} 发）`, cost });
      } else if (/屠龙/.test(item.name)) {
        cost = qty * Math.ceil(56 * 0.5 * 0.15) * 4; // rare slaying ammo
        breakdown.push({ cat: 'extra', label: `对龙特制重箭（${qty} 支）`, cost });
      } else if (/屠魔/.test(item.name)) {
        cost = qty * 8;
        breakdown.push({ cat: 'extra', label: `对邪魔特制圣箭（${qty} 支）`, cost });
      } else if (/镀银/.test(item.name)) {
        cost = 15;
        breakdown.push({ cat: 'extra', label: `镀银破魔箭（${qty} 支）`, cost });
      } else if (/群射/.test(item.name)) {
        cost = qty * 8;
        breakdown.push({ cat: 'extra', label: `弹射特制箭（${qty} 支）`, cost });
      } else if (/1d6/.test(txt)) {
        cost = qty * Math.ceil(28 * 0.15);
        breakdown.push({ cat: 'extra', label: `1d6 附伤箭矢（单支 15% × ${qty}）`, cost });
      } else if (/1d4/.test(txt)) {
        cost = qty * Math.ceil(20 * 0.15);
        breakdown.push({ cat: 'extra', label: `1d4 附伤箭矢（单支 15% × ${qty}）`, cost });
      } else {
        cost = Math.max(8, qty * 4);
        breakdown.push({ cat: 'extra', label: `特制功能弹药（${qty} 支）`, cost });
      }
    } else if (/紫虫/.test(item.name)) {
      cost = 46;
      breakdown.push({ cat: 'special', label: '高危萃取剧毒', cost });
    } else if (/锐锋/.test(item.name)) {
      cost = 26;
      breakdown.push({ cat: 'special', label: '临时强化磨刀油', cost });
    } else if (/秘银|精金|龙血/.test(item.name)) {
      cost = 24;
      breakdown.push({ cat: 'base', label: '稀贵锻造/炼金材料', cost });
    } else if (rule.carry || /工具|行囊|提灯|攀岩|撬棍|炊具|睡袋|铁铲|隐墨|急救/.test(item.name)) {
      cost = Number.isFinite(item.cost) && item.cost > 0 ? Math.min(12, item.cost) : 8;
      if (rule.skills) {
        const skPts = Object.values(rule.skills).reduce((s, v) => s + v, 0) * 4;
        cost = Math.max(cost, 4 + skPts);
      }
      breakdown.push({ cat: 'special', label: '常驻工具/旅行补给', cost });
    } else {
      // alchemy materials, grenades, basic poisons, oils
      cost = Number.isFinite(item.cost) && item.cost > 0 ? item.cost : 10;
      breakdown.push({ cat: 'special', label: '消耗品/材料常规估价', cost });
    }

    const totalCost = Math.max(1, Math.ceil(cost));
    return {
      pricingVersion: PRICING_VERSION,
      baseCost: breakdown[0]?.cat === 'base' ? breakdown[0].cost : 0,
      enhancementCost: 0,
      extraDamageCost: breakdown.filter(b => b.cat === 'extra').reduce((s, b) => s + b.cost, 0),
      abilityCost: breakdown.filter(b => b.cat === 'ability').reduce((s, b) => s + b.cost, 0),
      specialCost: breakdown.filter(b => b.cat === 'special').reduce((s, b) => s + b.cost, 0),
      comboCost: 0,
      totalCost,
      suggestedRarity: suggestRarity(totalCost),
      requiresHouseRule: false,
      specialFlags: [],
      breakdown,
      summaryText: breakdown.map(b => `${b.label} ${b.cost}`).join(' + '),
    };
  }

  /**
   * Canonical unified pricing entry.
   * Ignores item.cost / item.price / AI cost / player wealth / player level / prose length!
   * @param {Object} item
   * @returns {Object} Detailed itemized quote
   */
  function priceItem(item) {
    // Official regional opening list has explicit fixed point prices; custom items still use pricing rules.
    const regionalOpeningPrices={"rg_ud_blingden_lens":[9,"common"],"rg_ud_darklake_float_belt":[12,"common"],"rg_ud_myconid_spore_cape":[15,"uncommon"],"rg_ud_duergar_rock_boots":[13,"common"],"rg_ud_darkforge_lantern_shield":[15,"uncommon"],"rg_ud_deeproad_echo_flute":[10,"common"],"rg_p8_falconry_gauntlets":[9,"common"],"rg_p8_vet_kit_belt":[12,"common"],"rg_p8_pack_scent_cloak":[13,"common"],"rg_p8_quick_stirrup_boots":[10,"common"],"rg_p8_herd_dual_whistle":[9,"common"],"rg_p8_rider_face_helm":[11,"common"],"rg_p9_waterproof_herb_belt":[10,"common"],"rg_p9_nyanzaru_bug_cloak":[13,"common"],"rg_p9_lagoon_diving_goggles":[10,"common"],"rg_p9_track_brace_shield":[18,"uncommon"],"rg_p9_cliff_zipline_gloves":[12,"common"],"rg_p9_oldcity_ocarina":[12,"common"],"rg_p10_silverymoon_medic_cloak":[15,"uncommon"],"rg_p10_mithral_winch_belt":[12,"common"],"rg_p10_vault_book_gloves":[9,"common"],"rg_p10_solidstone_brace_shield":[17,"uncommon"],"rg_p10_everlund_harp":[15,"uncommon"],"rg_p10_icewind_crampon_boots":[12,"common"],"rg_ct_shangyang_scale_belt":[9,"common"],"rg_ct_changyuan_phalanx_shield":[19,"uncommon"],"rg_ct_weijing_ritual_sheng":[11,"common"],"rg_ct_nangao_forge_visor":[11,"common"],"rg_ct_nanjiang_vine_cloak":[12,"common"],"rg_ct_caravan_hook_gloves":[10,"common"],"rg_hg_chunwang_shakuhachi":[11,"common"],"rg_hg_fuwei_boarding_shield":[16,"uncommon"],"rg_hg_jihai_web_boots":[14,"common"],"rg_hg_chilei_ink_gloves":[9,"common"],"rg_ob_bazhi_seal_pouch":[10,"common"],"rg_hg_fengtao_horse_cape":[11,"common"]};
    if(item&&Object.hasOwn(regionalOpeningPrices,item.id)){const [cost,rarity]=regionalOpeningPrices[item.id];return {pricingVersion:'regional-opening-v1',baseCost:cost,enhancementCost:0,extraDamageCost:0,abilityCost:0,specialCost:0,narrativeAbilityCost:0,comboCost:0,totalCost:cost,suggestedRarity:rarity,requiresHouseRule:false,specialFlags:[],hasUnrecognizedAbility:false,breakdown:[{cat:'base',label:'地区开局固定定价',cost}],summaryText:String(item.coreLine||item.summary||'')};}
    if (!item || typeof item !== 'object') {
      return { pricingVersion: PRICING_VERSION, baseCost: 0, enhancementCost: 0, extraDamageCost: 0, abilityCost: 0, specialCost: 0, comboCost: 0, totalCost: 0, suggestedRarity: 'common', requiresHouseRule: false, specialFlags: [], breakdown: [], summaryText: '' };
    }
    if (item.armoryCategory === 'consumable_tool') return priceConsumable(item);

    const def = item.definition || item.armoryDef || {};
    const rule = item.rule || item.armoryRule || {};
    const fx = def.effects || {};
    const breakdown = [];
    const strongClauses = []; // for combo synergy fee (>= 30 post-discount)
    const specialFlags = detectSpecialFlags(item);

    // 1. Base non-magical template
    const base = resolveBaseCost(item, def, rule);
    let baseCost = base.cost;
    breakdown.push({ cat: 'base', label: base.label, cost: baseCost });

    let enhancementCost = 0;
    let extraDamageCost = 0;
    let abilityCost = 0;
    let specialCost = 0;

    if (base.upgrade > 0) {
      specialCost += base.upgrade;
      breakdown.push({ cat: 'special', label: `限制解除升级（${base.bonusNote}）`, cost: base.upgrade });
    }

    // 2. Enhancement (+1 / +2 / +3) — includes weapon hit & damage once, NEVER double-billed
    const enh = Math.max(Number(rule.magic) || 0, Number(def.enhancement) || 0);
    if (enh > 0) {
      const c = tierTableFee(ENHANCEMENT_FEES, enh);
      enhancementCost += c;
      breakdown.push({ cat: 'enhancement', label: `本武器强化 +${enh}（含命中与伤害）`, cost: c });
      strongClauses.push(c);
    }

    // Weapon-only hit / flat damage (only if not already covered by enhancement)
    const wHit = Number(rule.hit) || 0;
    if (wHit > 0) {
      const c = tierTableFee(WEAPON_HIT_FEES, wHit);
      enhancementCost += c;
      breakdown.push({ cat: 'enhancement', label: `本武器命中 +${wHit}`, cost: c });
      strongClauses.push(c);
    }
    const wDmg = Number(rule.damage) || 0;
    if (wDmg > 0) {
      const c = wDmg * 8;
      enhancementCost += c;
      breakdown.push({ cat: 'enhancement', label: `本武器伤害 +${wDmg}`, cost: c });
      strongClauses.push(c);
    }

    // Global hit / category damage (effects.hit, effects.damage, meleeDamage, bowDamage)
    const allHit = Number(fx.hit) || 0;
    if (allHit > 0) {
      const c = tierTableFee(ALL_HIT_FEES, allHit);
      specialCost += c;
      breakdown.push({ cat: 'special', label: `全部武器命中 +${allHit}`, cost: c });
      strongClauses.push(c);
    }
    const allDmg = Number(fx.damage) || 0;
    if (allDmg > 0) {
      const c = allDmg * 16;
      specialCost += c;
      breakdown.push({ cat: 'special', label: `全部武器伤害 +${allDmg}`, cost: c });
      strongClauses.push(c);
    }
    const meleeDmg = Math.max(Number(rule.meleeDamage) || 0, Number(fx.meleeDamage) || 0);
    if (meleeDmg > 0) {
      const c = meleeDmg * 12;
      specialCost += c;
      breakdown.push({ cat: 'special', label: `近战伤害 +${meleeDmg}`, cost: c });
      strongClauses.push(c);
    }
    const bowDmg = Math.max(Number(rule.bowDamage) || 0, Number(fx.bowDamage) || 0);
    if (bowDmg > 0) {
      const c = bowDmg * 12;
      specialCost += c;
      breakdown.push({ cat: 'special', label: `弓弩伤害 +${bowDmg}`, cost: c });
      strongClauses.push(c);
    }

    // 3. Extra damage dice (deduplicate rule.extra vs def.effects.extra!)
    const seenExtra = new Set();
    const rawExtras = [
      ...(rule.extra ? [rule.extra] : []),
      ...(Array.isArray(fx.extra) ? fx.extra : []),
    ];
    for (const ex of rawExtras) {
      const key = String(ex).replace(/\s+/g, '');
      if (seenExtra.has(key)) continue;
      seenExtra.add(key);
      const parsed = parseExtraExpr(ex);
      if (!parsed || parsed.avg <= 0) continue;
      const freqKey = rule.extraFreq || 'hit'; // 'hit' | 'turn' | 'crit'
      const targKey = rule.extraTarget || 'any'; // 'any' | 'two' | 'one'
      const mult = Math.max(0.2, (FREQ_MULT[freqKey] ?? 1) * (TARGET_MULT[targKey] ?? 1));
      const rawCost = parsed.avg * 8;
      const c = Number((rawCost * mult).toFixed(2));
      extraDamageCost += c;
      const freqLbl = freqKey === 'turn' ? '·每回合1次' : freqKey === 'crit' ? '·仅暴击' : '';
      const targLbl = targKey === 'one' ? '·单一族类' : targKey === 'two' ? '·两类敌人' : '';
      breakdown.push({ cat: 'extra', label: `额外伤害 ${parsed.dice} ${parsed.type}${freqLbl}${targLbl}`, cost: c });
      strongClauses.push(c);
    }

    // Conditional extra damage array (e.g. Duskbell: 对邪魔 1d6 光耀)
    for (const cx of rule.conditionalExtra || []) {
      const avg = avgDice(cx.dice);
      if (avg <= 0) continue;
      const isTwo = /[与和、\/]/.test(String(cx.target || ''));
      const targMult = isTwo ? 0.7 : 0.5;
      const freqMult = cx.freq === 'turn' ? 0.5 : cx.freq === 'crit' ? 0.2 : 1.0;
      const mult = Math.max(0.2, targMult * freqMult);
      const c = Number((avg * 8 * mult).toFixed(2));
      extraDamageCost += c;
      breakdown.push({ cat: 'extra', label: `条件附伤：对${cx.target} ${cx.dice} ${cx.type}（×${mult}）`, cost: c });
      strongClauses.push(c);
    }

    // 4. Ability Floors & Ability Bonuses (identical table for all 6 abilities!)
    const fixedMap = fx.fixed || {};
    const bonusMap = fx.ability || {};
    const allAbKeys = new Set([...Object.keys(fixedMap), ...Object.keys(bonusMap)]);
    for (const ab of allAbKeys) {
      const floorVal = Number(fixedMap[ab]) || 0;
      const bonusVal = Number(bonusMap[ab]) || 0;
      if (floorVal > 0 && bonusVal > 0) {
        const fBase = abilityFloorFee(floorVal);
        const fRaised = abilityFloorFee(floorVal + bonusVal);
        const bFee = tierTableFee(ABILITY_BONUS_FEES, bonusVal);
        if (fBase.special || fRaised.special) specialFlags.push(`${ab}保底${Math.max(floorVal, floorVal + bonusVal)}`);
        const c = Math.max(fRaised.fee, fBase.fee + bFee);
        abilityCost += c;
        breakdown.push({ cat: 'ability', label: `${ab}保底 ${floorVal} 并加值 +${bonusVal}`, cost: c });
        strongClauses.push(c);
      } else if (floorVal > 0) {
        const f = abilityFloorFee(floorVal);
        if (f.special) specialFlags.push(f.reason);
        abilityCost += f.fee;
        breakdown.push({ cat: 'ability', label: `${ab}固定最低 ${floorVal}`, cost: f.fee });
        if (f.fee > 0) strongClauses.push(f.fee);
      } else if (bonusVal > 0) {
        const c = tierTableFee(ABILITY_BONUS_FEES, bonusVal);
        abilityCost += c;
        breakdown.push({ cat: 'ability', label: `${ab} +${bonusVal}`, cost: c });
        strongClauses.push(c);
      }
    }

    // 5. Extra AC (ONLY magic bonus above non-magical base armor/shield!)
    let magicAc = (Number(fx.ac) || 0) + (base.extraAc || 0);
    if (def.shieldAC && def.shieldAC > 2) magicAc += (def.shieldAC - 2);
    // Preserve baseline ar_cloak_protection / tr_ring_minor_ward AC +1
    if (item.id === 'ar_cloak_protection' || item.id === 'tr_ring_minor_ward') magicAc = Math.max(magicAc, 1);
    if (magicAc > 0) {
      const c = tierTableFee(AC_FEES, magicAc);
      specialCost += c;
      breakdown.push({ cat: 'special', label: `额外护甲等级 +${magicAc}`, cost: c });
      strongClauses.push(c);
    }

    // 6. Saves (all saves vs single saves; 6 singles collapse to all-saves tier!)
    const allSave = Math.max(Number(rule.save) || 0, Number(fx.save) || 0);
    if (allSave > 0) {
      const c = tierTableFee(ALL_SAVE_FEES, allSave);
      specialCost += c;
      breakdown.push({ cat: 'special', label: `全部豁免 +${allSave}`, cost: c });
      strongClauses.push(c);
    }
    const singleSaves = fx.saves || {};
    const saveEntries = Object.entries(singleSaves).filter(([, v]) => Number(v) > 0);
    if (saveEntries.length >= 6 && allSave === 0) {
      const maxS = Math.max(...saveEntries.map(([, v]) => Number(v)));
      const c = tierTableFee(ALL_SAVE_FEES, maxS);
      specialCost += c;
      breakdown.push({ cat: 'special', label: `全部豁免 +${maxS}（六项合并）`, cost: c });
      strongClauses.push(c);
    } else {
      for (const [k, v] of saveEntries) {
        const c = tierTableFee(SINGLE_SAVE_FEES, Number(v));
        specialCost += c;
        breakdown.push({ cat: 'special', label: `${k}豁免 +${v}`, cost: c });
        strongClauses.push(c);
      }
    }

    // 7. Spell attack & Spell DC (separate pricing!)
    const spellHit = Math.max(Number(rule.spell) || 0, Number(fx.spell) || 0);
    if (spellHit > 0) {
      const c = tierTableFee(SPELL_HIT_FEES, spellHit);
      specialCost += c;
      breakdown.push({ cat: 'special', label: `法术攻击 +${spellHit}`, cost: c });
      strongClauses.push(c);
    }
    const spellDc = Number(fx.spellDC) || 0;
    if (spellDc > 0) {
      const c = tierTableFee(SPELL_DC_FEES, spellDc);
      specialCost += c;
      breakdown.push({ cat: 'special', label: `法术豁免 DC +${spellDc}`, cost: c });
      strongClauses.push(c);
    }

    // 8. Skills, initiative, maxHp, movement, concentration, stealthAdv
    const mergedSkills = { ...(rule.skills || {}), ...(fx.skills || {}) };
    for (const [sk, val] of Object.entries(mergedSkills)) {
      const v = Number(val) || 0;
      if (v > 0) {
        const c = v * 4;
        specialCost += c;
        breakdown.push({ cat: 'special', label: `${sk} +${v}`, cost: c });
      }
    }
    const concVal = Math.max(Number(rule.concentration) || 0, Number(fx.concentration) || 0);
    if (concVal > 0) {
      const c = concVal * 6;
      specialCost += c;
      breakdown.push({ cat: 'special', label: `专注豁免 +${concVal}`, cost: c });
    }
    if (Number(rule.poisonSave) > 0) {
      const c = Number(rule.poisonSave) * 5;
      specialCost += c;
      breakdown.push({ cat: 'special', label: `毒素豁免 +${rule.poisonSave}`, cost: c });
    }
    if (Number(rule.deathSave) > 0) {
      const c = Number(rule.deathSave) * 6;
      specialCost += c;
      breakdown.push({ cat: 'special', label: `死亡豁免 +${rule.deathSave}`, cost: c });
    }
    if (Number(fx.initiative) > 0) {
      const c = Number(fx.initiative) * 10;
      specialCost += c;
      breakdown.push({ cat: 'special', label: `先攻 +${fx.initiative}`, cost: c });
    }
    if (Number(fx.maxHp) > 0) {
      const c = Number(fx.maxHp) * 2;
      specialCost += c;
      breakdown.push({ cat: 'special', label: `生命上限 +${fx.maxHp}`, cost: c });
    }
    if (Number(fx.movement) > 0) {
      const steps = fx.movement / 1.5;
      const c = Math.round(steps * 10);
      specialCost += c;
      breakdown.push({ cat: 'special', label: `移动速度 +${fx.movement} 米`, cost: c });
    }
    if (rule.stealthAdv) {
      const c = 25;
      specialCost += c;
      breakdown.push({ cat: 'special', label: '隐匿优势倾向', cost: c });
    }

    // 9. Resistances & immunities (deduplicated)
    const resists = [...new Set(fx.resistances || [])];
    const physRes = resists.filter(r => PHYSICAL_DAMAGE.has(r));
    const elemRes = resists.filter(r => !PHYSICAL_DAMAGE.has(r));
    for (const r of elemRes) {
      const c = 40;
      specialCost += c;
      breakdown.push({ cat: 'special', label: `${r}抗性`, cost: c });
      strongClauses.push(c);
    }
    if (physRes.length >= 3) {
      const c = 100;
      specialCost += c;
      breakdown.push({ cat: 'special', label: `物理三系抗性（${physRes.join('/')}）`, cost: c });
      strongClauses.push(c);
    } else {
      for (const r of physRes) {
        const c = 40;
        specialCost += c;
        breakdown.push({ cat: 'special', label: `${r}抗性`, cost: c });
        strongClauses.push(c);
      }
    }
    if ((fx.immunities || []).length) {
      specialFlags.push(`伤害免疫：${fx.immunities.join('、')}`);
    }

    // 10. Active powers & 9-category special abilities via BG3ArmoryAbilities
    const Ab = getAbilitiesModule();
    if (rule.active) {
      const c = rule.active === '微储' ? 25 : rule.active === '解毒' ? 18 : 20;
      specialCost += c;
      breakdown.push({ cat: 'special', label: `主动「${rule.active}」（1次/长休）`, cost: c });
    }
    for (const act of def.actions || []) {
      const res = Ab ? Ab.priceActiveAction(act) : { label: `主动「${act.name}」`, cost: 15 };
      specialCost += res.cost;
      breakdown.push({ cat: 'special', label: res.label, cost: res.cost });
      if (res.cost >= 30) strongClauses.push(res.cost);
    }

    let pending=[];let narrativeAbilityCost = 0;
    let hasUnrecognizedAbility = false;
    let unrecognizedText = null;
    let unrecognizedClauses = [];
    let suggestedQuestions = [];
    if (Ab) {
      const sp = Ab.analyzeSpecialAbilities(item);pending=sp.pending||[];
      for (const f of sp.s6Flags) if (!specialFlags.includes(f)) specialFlags.push(f);
      for (const m of sp.matched) {
        specialCost += m.cost;
        narrativeAbilityCost += m.cost;
        breakdown.push({ cat: 'special', label: m.label, cost: m.cost, tier: m.tier, abilityId: m.id, effectMode: m.effectMode });
        if (m.cost >= 30) strongClauses.push(m.cost);
      }
      if (sp.unrecognizedClauses && sp.unrecognizedClauses.length) {
        hasUnrecognizedAbility = true;
        unrecognizedClauses = sp.unrecognizedClauses;
        unrecognizedText = sp.unrecognizedText;
        suggestedQuestions = sp.suggestedQuestions || [];
        // Unconfirmed text is descriptive only.
      } else if (sp.suggestedQuestions && sp.suggestedQuestions.length) {
        suggestedQuestions = sp.suggestedQuestions;
      }
    }

    // 11. Combo synergy fee: 3rd+ independent strong clause (>=30 post-discount) adds +25%
    let comboCost = 0;
    const sortedStrong = [...strongClauses].filter(v => v >= 30).sort((a, b) => b - a);
    if (sortedStrong.length >= 3) {
      for (let i = 2; i < sortedStrong.length; i++) {
        comboCost += sortedStrong[i] * 0.25;
      }
      comboCost = Number(comboCost.toFixed(2));
      breakdown.push({ cat: 'combo', label: '高阶组合加成', cost: comboCost });
    }

    const rawTotal = baseCost + enhancementCost + extraDamageCost + abilityCost + specialCost + comboCost;
    const totalCost = Math.ceil(rawTotal);

    return {
      pricingVersion: PRICING_VERSION,
      baseCost,
      enhancementCost: Number(enhancementCost.toFixed(2)),
      extraDamageCost: Number(extraDamageCost.toFixed(2)),
      abilityCost: Number(abilityCost.toFixed(2)),
      specialCost: Number(specialCost.toFixed(2)),
      narrativeAbilityCost: Number(narrativeAbilityCost.toFixed(2)),
      comboCost,
      totalCost,
      suggestedRarity: suggestRarity(totalCost),
      requiresHouseRule: specialFlags.length > 0,
      specialFlags,
      hasUnrecognizedAbility,
      isProvisionalEstimate:false,pending,
      unrecognizedClauses,
      unrecognizedText,
      suggestedQuestions,
      effectClassification: Ab && Ab.classifyItemEffects ? Ab.classifyItemEffects(item) : null,
      breakdown,
      summaryText: breakdown.filter(b => b.cost > 0 || b.cat === 'base').map(b => `${b.label} ${b.cost}`).join(' + '),
    };
  }

  /**
   * Compact core-effect one-liner for catalog list (replaces repetitive "自动生效" tags).
   */
  function coreSummaryLine(item) {
    const def = item?.definition || item?.armoryDef || {};
    const rule = item?.rule || item?.armoryRule || {};
    const fx = def.effects || {};
    const parts = [];

    const enh = Math.max(Number(rule.magic) || 0, Number(def.enhancement) || 0);
    if (enh > 0) parts.push(`强化+${enh}`);
    if (def.armorBase && def.armorType) parts.push(`AC ${def.armorBase}${def.armorType === '重甲' ? '' : (def.dexCap === 2 ? '+敏(限2)' : '+敏')}`);
    if (def.shieldAC) parts.push(`盾AC+${def.shieldAC}`);
    for (const [k, v] of Object.entries(fx.fixed || {})) parts.push(`${k}最低${v}`);
    for (const [k, v] of Object.entries(fx.ability || {})) parts.push(`${k}+${v}`);
    if (fx.ac) parts.push(`AC+${fx.ac}`);
    if (rule.save || fx.save) parts.push(`全豁免+${(rule.save || 0) + (fx.save || 0)}`);
    if (rule.spell || fx.spell) parts.push(`法术命中+${(rule.spell || 0) + (fx.spell || 0)}`);
    if (fx.spellDC) parts.push(`法术DC+${fx.spellDC}`);
    if (rule.extra) parts.push(`额外${rule.extra}`);
    for (const cx of rule.conditionalExtra || []) parts.push(`对${cx.target}${cx.dice}${cx.type}`);
    if (fx.resistances?.length) parts.push(`${fx.resistances.slice(0, 2).join('/')}抗性`);
    if (fx.initiative) parts.push(`先攻+${fx.initiative}`);
    if (fx.movement) parts.push(`移速+${fx.movement}米`);
    if (fx.maxHp) parts.push(`HP+${fx.maxHp}`);
    if (rule.meleeDamage) parts.push(`近战+${rule.meleeDamage}`);
    if (rule.bowDamage) parts.push(`弓弩+${rule.bowDamage}`);
    if (rule.concentration) parts.push(`专注+${rule.concentration}`);
    if (rule.stealthAdv) parts.push('隐匿优势');
    if (rule.active) parts.push(`主动:${rule.active}`);
    if (def.actions?.length) parts.push(`主动:${def.actions[0].name}`);
    if (!parts.length && rule.skills) {
      const sk = Object.entries(rule.skills).slice(0, 2).map(([k, v]) => `${k}+${v}`).join(' ');
      if (sk) parts.push(sk);
    }
    if (!parts.length && fx.skills) {
      const sk = Object.entries(fx.skills).slice(0, 2).map(([k, v]) => `${k}+${v}`).join(' ');
      if (sk) parts.push(sk);
    }
    if (!parts.length && rule.dice) parts.push(`${rule.dice}${rule.kind || ''}`);
    if (!parts.length && rule.heal) parts.push(`回${rule.heal}`);
    if (!parts.length) return String(item?.summary || '').slice(0, 24);
    return parts.slice(0, 3).join(' · ');
  }

  const API = {
    PRICING_VERSION,
    ABILITY_FLOOR_FEES,
    ENHANCEMENT_FEES,
    WEAPON_HIT_FEES,
    ALL_HIT_FEES,
    AC_FEES,
    ALL_SAVE_FEES,
    SINGLE_SAVE_FEES,
    SPELL_HIT_FEES,
    SPELL_DC_FEES,
    ABILITY_BONUS_FEES,
    SPELL_LEVEL_FEES,
    FREQ_MULT,
    TARGET_MULT,
    BASE_WEAPON_COST,
    abilityFloorFee,
    suggestRarity,
    avgDice,
    priceItem,
    coreSummaryLine,
  };

  root.BG3ArmoryPricing = API;
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : window);
