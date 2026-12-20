export async function mount(ctx, showArchive = false) {
const { traitData, config, choiceEquipment, choiceSpells, skills } = await ctx.read("data/choice-bundle.json");

const template = new DOMParser().parseFromString("\n  <details id=\"choice-panel\" data-submit-mode=\"fill\" open>\n    <span class=\"cb-corner cb-corner-tl\" aria-hidden=\"true\"></span>\n    <span class=\"cb-corner cb-corner-tr\" aria-hidden=\"true\"></span>\n    <span class=\"cb-corner cb-corner-bl\" aria-hidden=\"true\"></span>\n    <span class=\"cb-corner cb-corner-br\" aria-hidden=\"true\"></span>\n    <summary>\n      <span class=\"cb-title-wrap\">\n        <svg class=\"cb-title-sigil\" viewBox=\"0 0 16 16\" aria-hidden=\"true\">\n          <path d=\"M8 1L9.9 6.1L15 8L9.9 9.9L8 15L6.1 9.9L1 8L6.1 6.1Z\" fill=\"currentColor\" fill-opacity=\"0.24\" stroke=\"currentColor\" stroke-width=\"1.2\" stroke-linejoin=\"round\"></path>\n          <circle cx=\"8\" cy=\"8\" r=\"1.6\" fill=\"currentColor\"></circle>\n        </svg>\n        <span id=\"choice-title\"></span>\n      </span>\n      <span class=\"cb-collapse-pill\" aria-hidden=\"true\"></span>\n    </summary>\n    <div class=\"choice-content\">\n      <div class=\"cb-seam\" aria-hidden=\"true\"><span class=\"cb-seam-gem\">◆</span></div>\n      <section class=\"cb-custom-action\" aria-labelledby=\"choice-custom-title\">\n        <div class=\"cb-custom-heading\">\n          <svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M18.5 3.5L21 6l-11 11-5 1.5L6.5 13.5l12-10zM15.6 6.2l2.7 2.7M4 21h16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path></svg>\n          <div><label id=\"choice-custom-title\" for=\"choice-custom-action\">自定义行动</label>\n          <p id=\"choice-custom-hint\">不必从推荐里选。写下你想做的事。</p></div>\n        </div>\n        <div class=\"cb-custom-fields\">\n          <textarea id=\"choice-custom-action\" rows=\"2\" maxlength=\"3000\" aria-describedby=\"choice-custom-hint\" placeholder=\"例如：示意队友后退，我贴着门缝听一听\"></textarea>\n          <div class=\"cb-custom-controls\">\n            <div class=\"cb-custom-pick\">\n              <label for=\"choice-custom-ability\">检定属性（可选）</label>\n              <select id=\"choice-custom-ability\">\n                <option value=\"\">不指定</option><option>力量</option><option>敏捷</option><option>体质</option><option>智力</option><option>感知</option><option>魅力</option>\n              </select>\n            </div>\n            <button id=\"choice-custom-fill\" type=\"button\" aria-describedby=\"choice-custom-submit-hint\" disabled>填入对话框 <span aria-hidden=\"true\">↗</span></button>\n          </div>\n        </div>\n        <p id=\"choice-custom-submit-hint\">填入后可修改，不会自动发送。</p>\n        <div id=\"choice-custom-assist\"></div>\n      </section>\n      <div class=\"cb-toolbar\" id=\"choice-mode-bar\">\n        <h3>推荐行动</h3>\n        <div class=\"cb-mode-seg\" role=\"group\" aria-label=\"点击推荐行动后的行为\">\n          <button id=\"choice-mode-fill\" class=\"cb-mode-btn\" type=\"button\" data-mode=\"fill\" aria-pressed=\"true\">\n            <svg viewBox=\"0 0 16 16\" aria-hidden=\"true\">\n              <path d=\"M11.6 2.2L13.8 4.4L5.8 12.4L2.6 13.4L3.6 10.2Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.35\" stroke-linejoin=\"round\"></path>\n              <path d=\"M9.7 4.1L11.9 6.3\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.2\"></path>\n            </svg>\n            <span>填入对话框</span>\n          </button>\n          <button id=\"choice-mode-send\" class=\"cb-mode-btn\" type=\"button\" data-mode=\"send\" aria-pressed=\"false\">\n            <svg viewBox=\"0 0 16 16\" aria-hidden=\"true\">\n              <path d=\"M9.2 1.6L3.4 9H7.6L6.6 14.4L12.6 7H8.4Z\" fill=\"currentColor\" fill-opacity=\"0.22\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linejoin=\"round\"></path>\n            </svg>\n            <span>直接发送</span>\n          </button>\n        </div>\n      </div>\n      <ol id=\"choice-list\"></ol>\n      <div id=\"choice-tools\" hidden>\n        <button id=\"choice-copy\" type=\"button\">复制行动</button>\n      </div>\n      <div id=\"choice-feedback-home\">\n        <p id=\"choice-feedback\" role=\"status\"></p>\n        <textarea id=\"choice-manual\" aria-label=\"可手动复制的行动\" readonly hidden></textarea>\n      </div>\n    </div>\n  </details>\n  <svg id=\"choice-svg-ns\" hidden aria-hidden=\"true\"></svg>\n  <pre id=\"choice-raw\" hidden></pre>\n  ","text/html");
ctx.root.replaceChildren(...template.body.childNodes);
document.getElementById('choice-raw').textContent = ctx.raw;
const originSkins = new Map([
  ['影心', 'shadowheart'],
  ['盖尔', 'gale'],
  ['阿斯代伦', 'astarion'],
  ['莱埃泽尔', 'laezel'],
  ['威尔', 'wyll'],
  ['卡菈克', 'karlach'],
]);

function originSkin(mode, origin) {
  if (mode === '自建邪念') return 'dark-urge';
  return (mode === '原作起源' && originSkins.get(origin)) || 'tav';
}

const bg3LegacyTerms = new Map(Object.entries({
  "次级幻象": "初级幻影",
  "次级幻影": "初级幻影",
  "恶言相加": "恶毒嘲笑",
  "定身类人": "人类定身术",
  "援助术": "支援术",
  "灵体卫士": "精魂守卫",
  "次元门": "任意门",
  "英雄宴": "英雄盛宴",
  "高级治疗药水": "高等治疗药水",
  "解毒剂": "抗毒剂",
  "轰雷剑": "轰鸣剑",
  "颤栗之触": "冻寒之触",
  "击退魔爆": "斥力魔爆",
  "千面易容": "千面之脸",
  "孪生法术": "成双法术",
  "精妙法术": "精细法术",
  "瞬发法术": "快速法术",
  "快速法术（超魔·3级）": "快速法术（超魔）",
  "毒气喷涌": "毒气喷溅",
  "法师护甲": "魔法护甲",
  "镜影术": "镜像术",
  "加速术": "加速",
  "杂技": "体操",
  "高等精灵": "高精灵",
  "高等半精灵": "半高精灵",
  "木半精灵": "半木精灵",
  "卓尔半精灵": "半卓尔",
  "席尔德琳卓尔": "席德瑞恩卓尔",
  "蛮荒之心": "荒蛮之心",
  "幽域追踪者": "幽域追猎者",
  "风暴术法": "风暴术士",
  "阿斯摩蒂尔斯血脉": "阿斯蒙蒂斯提夫林",
  "墨菲斯托费勒斯血脉": "梅菲斯特提夫林",
  "扎瑞尔血脉": "扎瑞尔提夫林",
  "战斗铁匠": "战地匠师",
  "炼金术师": "炼金师",
  "猫头鹰人": "枭人",
  "艾拉科克拉鹰人": "鸟羽人",
  "卡拉什塔": "离梦人",
  "荒野兽化人": "化兽者",
  "萨堤尔": "半羊人",
  "哈拉尼尔": "哈籁尼尔",
  "学者": "智者",
  "勇士": "冠军勇士",
  "迅捷药水": "速度药水",
  "寒冷之触": "冻寒之触",
  "冰冻射线": "冷冻射线",
  "彩球术": "繁彩球",
  "阿加西斯之铠": "艾嘉西斯之铠",
  "寻获魔宠": "获得魔宠",
  "蛊惑影响": "诱导话术",
  "雷鸣斩": "雷鸣打击",
  "反击架势": "反击",
  "造水 / 枯水术": "造水/枯水术",
  "迷踪步": "迷踪步（2环）",
  "迷踪步（拓展/血脉习得）": "迷踪步（2环）",
  "侦测魔法 / 鉴定术": "侦测魔法与鉴定（房规合并）",
  "强效紫毒涂油": "强效紫毒涂油（房规）",
  "地狱叱喝": "炼狱叱喝",
  "神导术（检定神技）": "神导术",
  "恶言相加（辱骂减敌命中）": "恶毒嘲笑",
  "猫头鹰人 / 鹰人": "枭人 / 鸟羽人",
  "猫人": "斑猫人",
  "灵能卡拉什塔 / 变形兽人": "离梦人 / 化兽者",
  "萨堤尔 / 人马": "半羊人 / 人马",
  "原体蛇人": "蛇人",
  "软泥人": "流浆体",
  "费尔伯格": "费尔伯格人",
  "哈多齐滑翔猿": "鼯猴人",
  "特里同": "梭螺鱼人",
  "四季精灵": "雅灵",
  "影精灵": "影灵",
  "残魂宗主": "遗神邪术师",
  "残魂宗主（Arcana Unleashed 2026）": "遗神邪术师（遗神契主 · Arcana Unleashed 2026）"
}));

function canonicalBg3Term(label) {
  const exact = bg3LegacyTerms.get(label);
  if (exact) return exact;
  const suffix = label.indexOf('（');
  if (suffix < 0) return label;
  const base = bg3LegacyTerms.get(label.slice(0,suffix));
  return base ? base + label.slice(suffix) : label;
}

// Verified display names. Do not use these as keys when reading or writing saves.
// BG3 game localization: jimbozhang/bg3-wiki-zh, resource/String
const bg3DisplayTerms = new Map(Object.entries({
  '伊尔马特':'伊尔梅特',
  '克兰沃':'凯兰沃',
  '拉杜格尔':'拉杜格',
  '悠达拉':'悠妲拉',
  '西凡纳斯':'西凡那斯',
  '西凡纳斯神像':'西凡那斯神像',
  '耶格':'耶各',
  '元素裔':'元素后裔',
  '费尔伯格人':'隐逸巨人',
  '费尔伯格':'隐逸巨人',
  '肯库鸦人':'天狗',
  '米诺陶牛头人':'牛头人',
  '邪魔宗主':'邪魔',
  '受祟者':'邪念缠身',
  '魔导学徒':'魔法学徒',
  '元素行家':'元素导师',
  '隐身药水':'隐形药水',
  '强效治疗药水':'高等治疗药水',
  '羽落药水':'羽落术药水',
  '山丘巨人之力药剂':'山丘巨人力量灵药',
  '火焰抗性药剂':'火焰抗性灵药',
  '定身类人卷轴':'人类定身术卷轴',
  '强酸腐蚀瓶':'强酸瓶',
  '圣水瓶':'圣水',
  '疾风步与拨挡飞矢':'飞檐走壁与拨挡飞弹',
  '吟游诗人激励':'诗人激励',
  '易容化妆盒':'伪装工具箱',
  '油脂瓶与炼金火':'油脂瓶与炼金火焰',
  '铁蒺藜与滚珠袋':'蒺藜与金属滚珠袋',
  '冰霜箭矢组':'寒冰箭组',
  '雷鸣击退箭矢组':'轰雷箭组',
  // Larian's simplified-Chinese Patch 8 announcement (the display qualifier keeps the tabletop source).
  '咒剑宗主':'咒剑',
  '咏刃学派':'剑歌',
  '浪客/剑客':'风流剑客',
  '群聚守护者':'集群牧者',
  '魅惑学院':'迷惑学院',
  '暗影魔法':'幽影魔法',
  // Tabletop fallback (from Sheepy's public 5e glossary in simplified Chinese).
  // Sheepy 5e EN–ZH glossary, Goddess Fantasy
  '侦测魔法':'侦察魔法',
  '侦测魔法与鉴定':'侦察魔法与鉴定',
  '侦测魔法卷轴':'侦察魔法卷轴',
  '战地急救药包':'战地治疗工具',
  '草药师采药囊':'草药工具',
}));

function displayBg3Term(value) {
  if (typeof value !== 'string') return value;
  // Preserve delimiters and disambiguators. Never replace substrings inside free-form prose.
  return value.split(/( · |、|：|；|\n| \/ | — | \+ | ×|\s[+−-]\d+)/).map((part,i) => {
    if (i % 2 || !part) return part;
    const exact = bg3DisplayTerms.get(part);
    if (exact) return exact;
    const qualifier = part.indexOf('（');
    if (qualifier <= 0) return part;
    const translated = bg3DisplayTerms.get(part.slice(0,qualifier));
    return translated ? translated + part.slice(qualifier) : part;
  }).join('');
}

// Authoritative ancestry parser, mechanical racial rules, and DM/HUD projections.
// Derived purely from canonical actor fields (actor.种族 / 等级 / 六维属性) so old saves need no migration.

let configuredRaceCatalog = [];

function compactRaceCatalog(raceGroups) {
  if (!Array.isArray(raceGroups)) return [];
  if (raceGroups.length && !Array.isArray(raceGroups[0]?.items)) {
    return raceGroups.filter(item => item && typeof item.name === 'string');
  }
  return raceGroups.flatMap(group => (group?.items ?? []).map(item => ({
    name: item.name,
    source: item.source ?? '',
    summary: item.summary ?? '',
    subraces: Array.isArray(item.subraces) ? item.subraces : [],
    subraceDetails: item.subraceDetails && typeof item.subraceDetails === 'object' ? item.subraceDetails : {},
  })));
}

function configureRaceCatalog(raceGroups) {
  configuredRaceCatalog = compactRaceCatalog(raceGroups);
  return configuredRaceCatalog;
}

function racialShortKey(value) {
  return String(value ?? '').split(/[（(]/u)[0].trim();
}

function splitTrailingParen(text) {
  const str = String(text ?? '').trim();
  if (!str || !/[）)]$/u.test(str)) return null;
  let depth = 0;
  for (let i = str.length - 1; i >= 0; i--) {
    const ch = str[i];
    if (ch === '）' || ch === ')') depth++;
    else if (ch === '（' || ch === '(') {
      depth--;
      if (depth === 0) {
        const head = str.slice(0, i).trim();
        const inner = str.slice(i + 1, -1).trim();
        return head ? { head, inner } : null;
      }
    }
  }
  return null;
}

const isSourceTag = inner => !/^[\u4e00-\u9fff]/u.test(inner);

function parseAncestry(raceValue, subraceValue = '', raceCatalog = configuredRaceCatalog) {
  const catalog = raceCatalog?.length ? compactRaceCatalog(raceCatalog) : configuredRaceCatalog;
  const rawRace = String(raceValue ?? '').trim();
  const explicitSub = String(subraceValue ?? '').trim();
  let race = rawRace;
  let subrace = explicitSub;
  if (!subrace && rawRace) {
    const exactRace = catalog.find(entry => entry.name === rawRace);
    if (!exactRace) {
      const split = splitTrailingParen(rawRace);
      if (split) {
        const headKnown = catalog.some(entry => entry.name === split.head || racialShortKey(entry.name) === split.head);
        const innerIsSub = catalog.some(entry => entry.subraces?.includes(split.inner));
        if (headKnown || innerIsSub || !isSourceTag(split.inner)) {
          race = split.head;
          subrace = split.inner;
        }
      }
    }
  }
  const baseRace = racialShortKey(race);
  const baseSubrace = racialShortKey(subrace);
  const tags = new Set([rawRace, race, baseRace, subrace, baseSubrace].filter(Boolean));
  return { rawRace, race, subrace, baseRace, baseSubrace, tags };
}

function resolveRacialCatalogEntry(raceValue, subraceValue = '', raceCatalog = configuredRaceCatalog) {
  const catalog = raceCatalog?.length ? compactRaceCatalog(raceCatalog) : configuredRaceCatalog;
  const parsed = parseAncestry(raceValue, subraceValue, catalog);
  if (!parsed.rawRace && !parsed.subrace) return null;
  const byExactRace = catalog.find(entry => entry.name === parsed.race || entry.name === parsed.rawRace);
  if (byExactRace) {
    const matchedSub = parsed.subrace
      ? (byExactRace.subraces.find(name => name === parsed.subrace || racialShortKey(name) === parsed.baseSubrace) ?? '')
      : '';
    return {
      raceEntry: byExactRace,
      raceName: byExactRace.name,
      subraceName: matchedSub,
      source: byExactRace.source,
      summary: byExactRace.summary,
      subraceDetail: matchedSub ? (byExactRace.subraceDetails?.[matchedSub] ?? '') : '',
    };
  }
  const bySubrace = catalog.find(entry =>
    entry.subraces.some(name => name === parsed.rawRace || racialShortKey(name) === parsed.baseRace));
  if (bySubrace) {
    const matchedSub = bySubrace.subraces.find(name => name === parsed.rawRace || racialShortKey(name) === parsed.baseRace) ?? '';
    return {
      raceEntry: bySubrace,
      raceName: bySubrace.name,
      subraceName: matchedSub,
      source: bySubrace.source,
      summary: bySubrace.summary,
      subraceDetail: matchedSub ? (bySubrace.subraceDetails?.[matchedSub] ?? '') : '',
    };
  }
  const byShortRace = catalog.find(entry => racialShortKey(entry.name) === parsed.baseRace);
  if (byShortRace) {
    const matchedSub = parsed.subrace
      ? (byShortRace.subraces.find(name => name === parsed.subrace || racialShortKey(name) === parsed.baseSubrace) ?? '')
      : '';
    return {
      raceEntry: byShortRace,
      raceName: byShortRace.name,
      subraceName: matchedSub,
      source: byShortRace.source,
      summary: byShortRace.summary,
      subraceDetail: matchedSub ? (byShortRace.subraceDetails?.[matchedSub] ?? '') : '',
    };
  }
  return null;
}

function racialAcRules(raceValue) {
  const { tags } = parseAncestry(raceValue);
  if (tags.has('龟人')) {
    return { fixedUnarmored: 17, bonus: 0, label: '龟人天生龟壳（未穿甲固定 AC 17，可持盾）' };
  }
  if (tags.has('机关人')) {
    return { bonus: 1, label: '机关人战锻构装体（天生护甲 AC +1）' };
  }
  if (tags.has('蜥蜴人') || tags.has('自动人偶') || tags.has('螳螂人')) {
    return { naturalUnarmoredBase: 13, naturalAbility: '敏捷', bonus: 0, label: '天生自然护甲（未穿甲 AC 13 + 敏捷修正）' };
  }
  if (tags.has('象人')) {
    return { naturalUnarmoredBase: 12, naturalAbility: '体质', bonus: 0, label: '象人厚皮护甲（未穿甲 AC 12 + 体质修正）' };
  }
  return { bonus: 0 };
}

function racialHpPerLevel(raceValue) {
  const { tags } = parseAncestry(raceValue);
  return tags.has('黄金矮人') ? 1 : 0;
}

function racialInitiativeBonus(actor) {
  const { tags } = parseAncestry(actor?.种族 ?? actor?.race, actor?.subrace);
  if (!tags.has('兔人')) return 0;
  return 2 + Math.floor(((actor?.等级 ?? 1) - 1) / 4);
}

function hasHalflingLucky(raceValue) {
  const { tags } = parseAncestry(raceValue);
  return ['半身人', '轻足半身人', '壮心半身人', '鬼智半身人'].some(name => tags.has(name));
}

function applyHalflingLucky(actor, dieValue, roll) {
  if (dieValue !== 1 || !hasHalflingLucky(actor?.种族)) {
    return { value: dieValue, rerolled: false };
  }
  const reroll = roll(20);
  return { value: reroll, rerolled: true, from: 1 };
}

const poisonResistAncestries = ['矮人', '黄金矮人', '盾矮人', '灰矮人', '壮心半身人', '机关人', '重生者', '蛇人', '土灵'];

function racialCheckAdvantage(raceValue, check) {
  if (!raceValue || !check) return null;
  const { tags } = parseAncestry(raceValue);
  if (check === '隐匿') {
    if (tags.has('轻足半身人')) return '轻足半身人隐匿优势';
    if (tags.has('螳螂人') && tags.has('星界猎手')) return '螳螂人变色甲壳隐匿优势';
  }
  if (check === '毒素豁免' && poisonResistAncestries.some(name => tags.has(name))) {
    return '种族毒素豁免优势';
  }
  if (check === '死亡豁免' && tags.has('重生者')) {
    return '重生者死亡豁免优势';
  }
  return null;
}

function hasVariantHumanFreeFeat(raceValue, subraceValue = '') {
  const { tags } = parseAncestry(raceValue, subraceValue);
  return tags.has('变体人类');
}

function racialRecommendedSkills(raceValue, subraceValue = '') {
  const { tags } = parseAncestry(raceValue, subraceValue);
  const picks = [];
  const add = (...skills) => { for (const s of skills) if (!picks.includes(s)) picks.push(s); };
  if (tags.has('木精灵')) add('察觉', '隐匿');
  else if (tags.has('精灵') || tags.has('卓尔') || tags.has('高精灵') || tags.has('海精灵') || tags.has('雅灵') || tags.has('影灵') || tags.has('星界精灵')) add('察觉');
  if (tags.has('半木精灵')) add('隐匿');
  if (tags.has('半兽人')) add('威吓');
  if (tags.has('斑猫人')) add('察觉', '隐匿');
  if (tags.has('兔人')) add('察觉');
  if (tags.has('枭人') || tags.has('熊地精') || tags.has('地精')) add('隐匿');
  if (tags.has('歌利亚')) add('运动');
  if (tags.has('狮人')) add('运动', '威吓', '察觉', '求生');
  if (tags.has('科尔族')) add('运动', '体操');
  if (tags.has('龟人')) add('求生');
  if (tags.has('蜥蜴人')) add('察觉', '隐匿', '自然', '求生', '驯兽');
  if (tags.has('人马')) add('驯兽', '医药', '自然', '求生');
  if (tags.has('半羊人')) add('表演', '游说');
  if (tags.has('以太裔')) add('威吓');
  return picks;
}

function racialCantripHint(raceValue, subraceValue = '') {
  const { tags } = parseAncestry(raceValue, subraceValue);
  if (tags.has('高精灵') || tags.has('半高精灵')) return '自带 1 个法师戏法（切至「戏法」分类可直接挑选）';
  if (tags.has('卓尔') || tags.has('席德瑞恩卓尔') || tags.has('罗丝誓约卓尔') || tags.has('半卓尔')) return '自带舞光术/光系戏法（切至「戏法」分类可挑选）';
  if (tags.has('阿斯蒙蒂斯提夫林') || tags.has('扎瑞尔提夫林')) return '自带奇术戏法（切至「戏法」分类可直接挑选）';
  if (tags.has('梅菲斯特提夫林') || tags.has('吉斯洋基人') || tags.has('吉斯泽莱人')) return '自带法师之手戏法（切至「戏法」分类可直接挑选）';
  if (tags.has('森林侏儒')) return '自带初级幻影戏法（切至「戏法」分类可直接挑选）';
  if (tags.has('妖精')) return '自带德鲁伊伎俩戏法（切至「戏法」分类可直接挑选）';
  if (tags.has('提夫林')) return '提夫林血脉自带 1 个种族戏法（如奇术或法师之手，切至「戏法」分类挑选）';
  if (tags.has('星界精灵')) return '自带 1 个光系戏法（切至「戏法」分类可挑选）';
  if (tags.has('狗头人')) return '龙血狗头人可选 1 个额外术士戏法（切至「戏法」分类挑选）';
  if (tags.has('狐人')) return '沙海行商队可选 1 个应急伤害戏法（切至「戏法」分类挑选）';
  return '当前种族含额外 1 个种族戏法名额（切至「戏法」分类可挑选）';
}

function racialProficiencyGrants(raceValue) {
  const { baseRace, baseSubrace, tags } = parseAncestry(raceValue);
  const weapons = new Set();
  const armor = new Set();
  const has = (...names) => names.some(name => tags.has(name));
  if (has('半精灵', '半高精灵', '半木精灵', '半卓尔') || (baseRace === '人类' && (!baseSubrace || baseSubrace === '标准人类')) || has('标准人类')) {
    ['矛', '长矛', '长柄刀', '戟', '长戟', '长柄斧', '战戟'].forEach(name => weapons.add(name));
    ['轻甲', '盾牌'].forEach(name => armor.add(name));
  }
  if (has('高精灵', '木精灵') || (baseRace === '精灵' && !baseSubrace)) {
    ['长剑', '短剑', '短弓', '长弓'].forEach(name => weapons.add(name));
  }
  if (has('卓尔', '席德瑞恩卓尔', '罗丝誓约卓尔')) {
    ['细剑', '短剑', '手弩'].forEach(name => weapons.add(name));
  }
  if (has('矮人', '盾矮人', '黄金矮人', '灰矮人')) {
    ['战斧', '手斧', '轻锤', '战锤'].forEach(name => weapons.add(name));
  }
  if (has('盾矮人')) {
    ['轻甲', '中甲'].forEach(name => armor.add(name));
  }
  if (baseRace === '吉斯洋基人' && (!baseSubrace || baseSubrace === '吉斯洋基人')) {
    ['短剑', '长剑', '巨剑'].forEach(name => weapons.add(name));
    ['轻甲', '中甲'].forEach(name => armor.add(name));
  }
  if (baseRace === '吉夫河马人') {
    weapons.add('火器');
  }
  return { weapons: [...weapons], armor: [...armor] };
}

function racialMechanicalHighlights(actor) {
  const raceValue = actor?.种族;
  if (!raceValue || /^(?:待定|未知)$/.test(String(raceValue).trim())) return [];
  const items = [];
  const { weapons, armor } = racialProficiencyGrants(raceValue);
  if (armor.length) items.push('护甲熟练：' + armor.join('、'));
  if (weapons.length) items.push('武器熟练：' + weapons.join('、'));
  const ac = racialAcRules(raceValue);
  if (ac.label) items.push(ac.label);
  const hp = racialHpPerLevel(raceValue);
  if (hp) items.push(`矮人韧性（每级生命上限 +${hp}）`);
  const init = racialInitiativeBonus(actor);
  if (init) items.push(`野兔扳机（先攻 +${init}）`);
  if (hasHalflingLucky(raceValue)) items.push('半身人幸运（检定掷出自然 1 自动重掷）');
  const stealthAdv = racialCheckAdvantage(raceValue, '隐匿');
  if (stealthAdv) items.push(stealthAdv);
  const poisonAdv = racialCheckAdvantage(raceValue, '毒素豁免');
  if (poisonAdv) items.push(poisonAdv);
  const deathAdv = racialCheckAdvantage(raceValue, '死亡豁免');
  if (deathAdv) items.push(deathAdv);
  return items;
}

function racialPromptSummary(actor, raceCatalog = configuredRaceCatalog) {
  const raceValue = String(actor?.种族 ?? '').trim();
  if (!raceValue || /^(?:待定|未知)$/.test(raceValue)) return '';
  const resolved = resolveRacialCatalogEntry(raceValue, '', raceCatalog);
  const textParts = [];
  if (resolved?.summary) textParts.push(resolved.summary);
  if (resolved?.subraceDetail && resolved.subraceDetail !== resolved.summary) textParts.push(resolved.subraceDetail);
  const mechanical = racialMechanicalHighlights(actor);
  const parts = [
    raceValue,
    ...textParts,
    mechanical.length ? '程序已联动：' + mechanical.join('；') : '',
  ].filter(Boolean);
  return parts.length > 1 ? parts.join(' ｜ ') : '';
}

function racialHudDetail(actor, raceCatalog = configuredRaceCatalog) {
  const raceValue = String(actor?.种族 ?? '').trim();
  if (!raceValue || /^(?:待定|未知)$/.test(raceValue)) return null;
  const resolved = resolveRacialCatalogEntry(raceValue, '', raceCatalog);
  const mechanical = racialMechanicalHighlights(actor);
  return {
    title: raceValue,
    source: resolved?.source ?? '',
    summary: resolved?.summary ?? '',
    subraceDetail: resolved?.subraceDetail ?? '',
    mechanical,
  };
}


const legacyHitPoints = { 健康:10, 轻伤:7, 重伤:3, 濒死:0, 未知:10 };
const pactPrefix = '契约法术位';

const sorcererMetamagicLevel = 2;
const isMetamagic = item => item.school === '超魔';
const metamagicSpellName = name => /^(?:成双|孪生|精细|精妙|快速|瞬发)法术(?:$|[（(])/u.test(name) || /[（(]超魔(?:[·）)])/u.test(name);
const actorSorcererLevel = actor => actor?.职业等级?.术士?.等级 ?? 0;
const thirdCasters = { 战士:'奥法骑士', 游荡者:'诡术师' };
const armorTypes = {
  ar_leather_armor: { type: 'light', base: 11 },
  ar_studded_leather: { type: 'light', base: 12 },
  ar_hide_armor: { type: 'medium', base: 12 },
  ar_chain_shirt: { type: 'medium', base: 13 },
  ar_scale_mail: { type: 'medium', base: 14 },
  ar_breastplate: { type: 'medium', base: 14 },
  ar_half_plate: { type: 'medium', base: 15 },
  ar_chain_mail: { type: 'heavy', base: 16 },
  ar_splint_mail: { type: 'heavy', base: 17 },
};
const shieldIds = new Set(['ar_shield', 'ar_tower_shield']);
const acBonusIds = new Set(['ar_cloak_protection', 'tr_ring_minor_ward']);

function combatAbilityModifier(score) {
  return Math.floor(((score ?? 10) - 10) / 2);
}

function combatHitDie(name, rules) {
  return rules.classProgression[name]?.hitDie ?? 8;
}

function hasTough(feats) {
  return feats.some(feat => feat.split(/[（(]/)[0].trim() === '健壮');
}

function combatHpFromStatus(status) {
  return { 当前:legacyHitPoints[status] ?? 10, 最大:10, 临时:0 };
}

function combatHealthStatus(hp) {
  if (hp.当前 === 0) return '濒死';
  const ratio = hp.当前 / hp.最大;
  if (ratio <= 0.35) return '重伤';
  return ratio < 0.8 ? '轻伤' : '健康';
}

function withCombatHealth(actor, statusKey) {
  const hp = actor.生命值;
  const status = actor[statusKey];
  return { ...actor, 生命值:hp ?? combatHpFromStatus(status),
    [statusKey]:hp && status !== '未知' ? combatHealthStatus(hp) : status };
}

function openingArmorClass(className, ability, gearIds, race = '') {
  const dex = combatAbilityModifier(ability.敏捷);
  const shield = gearIds.some(id => shieldIds.has(id));
  const armor = gearIds.map(id => armorTypes[id]).filter(Boolean);
  const raceAc = racialAcRules(race);
  const classUnarmored = 10 + dex + (className === '野蛮人' ? combatAbilityModifier(ability.体质) :
    className === '武僧' && !shield ? combatAbilityModifier(ability.感知) : 0);
  const racialUnarmored = raceAc.fixedUnarmored ?? (raceAc.naturalUnarmoredBase
    ? raceAc.naturalUnarmoredBase + combatAbilityModifier(ability[raceAc.naturalAbility]) : 0);
  const unarmored = Math.max(classUnarmored, racialUnarmored);
  const base = armor.length ? Math.max(...armor.map(({ type, base: value }) =>
    value + (type === 'light' ? dex : type === 'medium' ? Math.min(2,dex) : 0))) : unarmored;
  const wardBonus = gearIds.filter(id => acBonusIds.has(id)).length;
  return Math.max(10, base + (shield ? 2 : 0) + wardBonus + (raceAc.bonus ?? 0));
}

function castingTrack(name, career, rules) {
  const subclass = career.子职?.split(/[（(]/)[0].trim();
  if (career.等级 >= 3 && (subclass === '秘术宗' || (subclass && subclass === thirdCasters[name]))) return 'third';
  if (name === '奇械师') return 'half_artificer';
  return rules.classProgression[name]?.casterType;
}

function spellSlotLimits(classes, rules) {
  const tables = rules.spellSlotTables;
  const standard = [];
  const limits = {};
  for (const [name, career] of Object.entries(classes)) {
    const track = castingTrack(name,career,rules);
    const level = career.等级;
    if (track === 'pact') {
      for (const [slot, max] of Object.entries(tables.pact[level] ?? {})) limits[slot] = (limits[slot] ?? 0) + max;
    } else if (['full','half','half_artificer','third'].includes(track)) {
      standard.push({ track, level });
    }
  }
  if (standard.length === 1) {
    const [{ track, level }] = standard;
    return { ...tables[track][level], ...limits };
  }
  const effective = standard.reduce((sum, { track, level }) => sum + (
    track === 'full' ? level : track === 'half_artificer' ? Math.ceil(level/2) : Math.floor(level/(track === 'third' ? 3 : 2))
  ),0);
  return { ...tables.full[effective], ...limits };
}

function classResourceLimits(classes, abilities, templates) {
  const limits = {};
  for (const [name, { 等级:level }] of Object.entries(classes)) {
    for (const resource of templates[name] ?? []) {
      if (resource.minLevel > level) continue;
      const milestone = Object.keys(resource.maxByLevel ?? {}).map(Number).filter(lv => lv <= level).at(-1);
      const 上限 = resource.abilityMod ? Math.max(resource.minMax ?? 0,combatAbilityModifier(abilities[resource.abilityMod])) :
        resource.perLevel ? level * resource.perLevel : resource.maxByLevel?.[milestone] ?? 0;
      const 恢复 = level >= (resource.shortRestAtLevel ?? Infinity) ? '短休' : resource.rest;
      const previous = limits[resource.name];
      if (!previous || 上限 > previous.上限) limits[resource.name] = { 上限, 恢复 };
    }
  }
  return limits;
}

const spent = value => value ? Math.max(0, value.上限 - value.剩余) : 0;

function combatPools(classes, abilities, rules, previous = {}, feats = previous.已选专长 ?? []) {
  const oldSlots = previous.法术位 ?? {};
  const slotLimits = spellSlotLimits(classes,rules);
  let spentPact = Object.entries(oldSlots).reduce((sum,[name,value]) =>
    sum + (name.startsWith(pactPrefix) && !Object.hasOwn(slotLimits,name) ? spent(value) : 0),0);
  const 法术位 = Object.fromEntries(Object.entries(slotLimits).map(([name, 上限]) => {
    const available = Math.max(0, 上限 - spent(oldSlots[name]));
    const carried = name.startsWith(pactPrefix) ? Math.min(available,spentPact) : 0;
    spentPact -= carried;
    return [name,{ 上限, 剩余:available - carried }];
  }));
  const oldResources = previous.职业资源 ?? {};
  const templates = rules.classResourceTemplates;
  const resourceLimits = classResourceLimits(classes,abilities,templates);
  const lucky = rules.featSubChoices?.lucky?.resourceGrant;
  if (lucky && feats.some(name => name.split(/[（(]/)[0].trim() === '幸运')) {
    resourceLimits[lucky.name] = { 上限:lucky.max, 恢复:lucky.rest };
  }
  const 职业资源 = Object.fromEntries(Object.entries(resourceLimits).map(([name, pool]) =>
    [name,{ ...pool, 剩余:Math.max(0,pool.上限 - spent(oldResources[name])) }]));
  const managed = new Set(Object.values(templates).flat().map(resource => resource.name));
  return { 法术位, 职业资源:{ ...Object.fromEntries(Object.entries(oldResources).filter(([name]) => !managed.has(name))), ...职业资源 } };
}

function initialCombatStats(className, classes, abilities, feats, gearIds, rules, race = '') {
  const max = Math.max(1, combatHitDie(className,rules) + combatAbilityModifier(abilities.体质) + (hasTough(feats) ? 2 : 0) + racialHpPerLevel(race));
  return { 生命值:{ 当前:max, 最大:max, 临时:0 }, 规则生命上限:max, 护甲等级:openingArmorClass(className,abilities,gearIds,race),
    ...combatPools(classes,abilities,rules,{},feats) };
}

function upgradedCombatStats(actor, className, classes, abilities, feat, rules) {
  const previous = actor.生命值 ?? combatHpFromStatus(actor.生命状态 ?? actor.状态);
  const oldCon = combatAbilityModifier(actor.六维属性.体质);
  const newCon = combatAbilityModifier(abilities.体质);
  const growth = Math.max(1, Math.floor(combatHitDie(className,rules)/2) + 1 + newCon + (hasTough(actor.已选专长) ? 2 : 0) + racialHpPerLevel(actor.种族));
  const retroactive = (newCon - oldCon) * actor.等级 + (hasTough([feat]) ? 2 * (actor.等级 + 1) : 0);
  const gain = growth + retroactive;
  return { 生命值:{ ...previous, 当前:previous.当前 + gain, 最大:previous.最大 + gain },
    ...(actor.规则生命上限 !== undefined ? { 规则生命上限:actor.规则生命上限+gain } : {}),
    ...combatPools(classes,abilities,rules,actor,[...actor.已选专长,feat]) };
}

function trackedCombatLimits(actor, rules) {
  const classes = actor.职业等级 ?? {};
  const known = Object.keys(classes).length && Object.keys(classes).every(name => Object.hasOwn(rules.classProgression,name));
  return { hp:actor.规则生命上限,
    ...(known ? combatPools(classes,actor.六维属性,rules,{},actor.已选专长 ?? []) : {}),
  };
}

function restCombatActor(actor, statusKey, long, ratio = long ? 1 : .5) {
  const hp = actor.生命值 ?? combatHpFromStatus(actor[statusKey]);
  const restore = (pools, recovers) => Object.fromEntries(Object.entries(pools ?? {}).map(([name,pool]) =>
    [name, long || recovers(name,pool) ? { ...pool, 剩余:pool.上限 } : pool]));
  return withCombatHealth({ ...actor,
    生命值:{ 当前:long ? Math.max(1,Math.floor(hp.最大*ratio)) : Math.min(hp.最大, hp.当前 + Math.max(1,Math.ceil(hp.最大*ratio))),
      最大:hp.最大, 临时:long ? 0 : hp.临时 },
    法术位:restore(actor.法术位,name => name.startsWith(pactPrefix)),
    职业资源:restore(actor.职业资源,(_name,pool) => pool.恢复 === '短休'),
  },statusKey);
}

function protectiveTrainingType(id) {
  if (shieldIds.has(id)) return '盾牌';
  return ({light:'轻甲',medium:'中甲',heavy:'重甲'})[armorTypes[id]?.type];
}

// Reuse the AC table used by openingArmorClass.
function armorLabel(id) {
  const armor = armorTypes[id];
  if (armor) return '基础 AC '+armor.base+({light:' + 敏捷修正',medium:' + 敏捷修正（最高 +2）',heavy:''})[armor.type];
  if (shieldIds.has(id)) return '护甲 AC +2';
  if (acBonusIds.has(id)) return '护甲 AC +1';
}


// Sword Coast card rules. Catalog ids are stable. Names resolve legacy inventory rows.
const weaponRule = (dice,kind,stat,traits,extra={}) => ({dice,kind,stat,traits,...extra});
const gearSkill = (skills,traits='',extra={}) => ({skills,traits,...extra});
const gearBuff = (buff,turns,traits,extra={}) => ({buff,turns,traits,...extra});
const loadoutRules = {
  wp_longsword:weaponRule('1d8','挥砍','力量','多用',{two:'1d10'}),
  wp_greatsword:weaponRule('2d6','挥砍','力量','重型 · 双手'),
  wp_greataxe:weaponRule('1d12','挥砍','力量','重型 · 双手'),
  wp_rapier:weaponRule('1d8','穿刺','灵巧','单手'),
  wp_twin_daggers:weaponRule('1d4','穿刺','灵巧','成对 · 可投掷',{pair:true}),
  wp_longbow:weaponRule('1d8','穿刺','敏捷','远程 · 附箭袋',{bow:true}),
  wp_hand_crossbows:weaponRule('1d6','穿刺','敏捷','远程 · 成对',{pair:true,bow:true}),
  wp_quarterstaff:weaponRule('1d6','钝击','力量','奥术法器',{two:'1d8',skills:{奥秘:1}}),
  wp_pact_blade:weaponRule('1d6','穿刺','灵巧','邪术师可改用魅力',{pact:true,hit:1}),
  wp_mace_holy:weaponRule('1d6','钝击','力量','圣徽',{skills:{宗教:1}}),
  wp_lute:gearSkill({表演:2},'吟游施法法器 · 可放副手'),
  wp_repeater_gadget:weaponRule('1d8','穿刺','敏捷','远程 · 奇械校准',{bow:true,skills:{调查:1}}),
  wp_everburn_style:weaponRule('1d8','挥砍','力量','多用 · 银质',{two:'1d10',magic:1}),
  wp_flintlock_pair:weaponRule('1d10','穿刺','敏捷','远程 · 成对，攻击会暴露位置',{pair:true}),
  wp_psionic_focus:gearSkill({洞悉:1},'可放副手',{concentration:1}),
  wp_bone_staff:weaponRule('1d6','钝击','力量','死灵法器',{two:'1d8',skills:{奥秘:1}}),
  wp_runeblade:weaponRule('2d6','挥砍','力量','双手 · 符文法器',{spell:1}),
  wp_warglaives:weaponRule('1d6','挥砍','灵巧','成对',{pair:true,skills:{体操:1}}),
  wp_scimitar:weaponRule('1d6','挥砍','灵巧','轻型 · 可放副手'),
  wp_maul:weaponRule('2d6','钝击','力量','重型 · 双手'),
  wp_halberd:weaponRule('1d10','挥砍','力量','双手 · 触及 10 尺'),
  wp_warhammer:weaponRule('1d8','钝击','力量','多用',{two:'1d10'}),
  wp_spear_javelins:weaponRule('1d6','穿刺','力量','可投掷',{two:'1d8'}),
  wp_shortsword_pair:weaponRule('1d6','穿刺','灵巧','成对 · 附赠追击',{pair:true}),
  wp_shortbow:weaponRule('1d6','穿刺','敏捷','远程 80/320 尺',{bow:true}),
  wp_heavy_crossbow:weaponRule('1d10','穿刺','敏捷','远程 100/400 尺',{bow:true}),
  wp_druid_oak_staff:weaponRule('1d6','钝击','力量','自然法器 · 橡棍术适配',{two:'1d8',skills:{自然:1}}),
  wp_monk_quarterstaff:weaponRule('1d6','钝击','力量','武僧可改用敏捷',{two:'1d8',monk:true}),
  wp_whip_barbed:weaponRule('1d4','挥砍','灵巧','触及 10 尺'),
  wp_silvered_rapier_plus1:weaponRule('1d8','穿刺','灵巧','银质',{magic:1}),
  wp_flame_etched_blade:weaponRule('1d8','挥砍','力量','微光照明',{two:'1d10',extra:'1d4 火焰'}),
  wp_frost_handaxe:weaponRule('1d6','挥砍','力量','成对 · 可投掷',{pair:true,extra:'1 寒冷'}),
  wp_arcane_orb_focus:{spell:1,traits:'可放副手 · 只提高法术命中，不提高豁免难度'},
  wp_shadow_longbow_plus1:weaponRule('1d8','穿刺','敏捷','远程',{magic:1,bow:true}),
  wp_everburn_blade:weaponRule('2d6','挥砍','力量','双手 · 常燃',{extra:'1d4 火焰'}),

  ar_leather_armor:{armor:true}, ar_studded_leather:{armor:true}, ar_hide_armor:{armor:true,traits:'非金属'},
  ar_chain_shirt:{armor:true}, ar_breastplate:{armor:true}, ar_half_plate:{armor:true,stealth:true},
  ar_scale_mail:{armor:true,stealth:true}, ar_chain_mail:{armor:true,stealth:true,traits:'力量要求 13'},
  ar_splint_mail:{armor:true,stealth:true}, ar_shield:{armor:true},
  ar_tower_shield:{armor:true,skills:{运动:1}},
  ar_apprentice_robe:gearSkill({奥秘:1},'布袍 · 沿用无甲防护'),
  ar_mage_robe:{traits:'布袍 · 沿用无甲防护',concentration:2},
  ar_cloak_protection:{armor:true,save:1},
  tr_shadow_hood:gearSkill({隐匿:1,欺瞒:1},'遮掩身份'),
  tr_circlet_focus:{concentration:2,traits:'维持法术专注'},
  tr_monocle_insight:gearSkill({调查:2,察觉:1},'辨别伪造与暗纹'),
  tr_cloak_elven_weave:{stealthAdv:true,skills:{隐匿:1}},
  tr_cloak_wolf_fur:gearSkill({求生:1,威吓:1},'御寒'),
  tr_gloves_thievery:gearSkill({巧手:2},'开锁与拆除机关'),
  tr_bracers_archery:{bowDamage:2},
  tr_gauntlets_brawler:gearSkill({运动:1},'徒手伤害 +1',{meleeDamage:1}),
  tr_boots_striding:gearSkill({运动:1,求生:1},'长途行军'),
  tr_boots_cliff_grip:gearSkill({体操:2},'防滑'),
  tr_ring_minor_ward:{armor:true,save:1},
  tr_ring_warmth_spark:{active:'微储',traits:'主动恢复 1 个已消耗的普通一环法术位。每位佩戴者每长休 1 次，换戒不刷新。'},
  tr_ring_tymoras_coin:gearSkill({游说:1,欺瞒:1},'谈判与博弈'),
  tr_amulet_antivenom:{active:'解毒',poisonSave:2,traits:'主动解除自身中毒，每长休 1 次。毒素豁免 +2。'},
  tr_amulet_silvanus_leaf:gearSkill({医药:2,自然:1},'野外急救'),
  tr_amulet_periapt_vitality:{active:'止血',deathSave:2,traits:'死亡豁免 +2。倒地时可恢复 1 HP，每长休 1 次。'},
  tr_bag_handy_pouch:gearSkill({巧手:1,运动:1},'减轻行囊拖累，不增加穿戴槽。'),

  it_healing_potion:{heal:'2d4+2'}, it_greater_healing_potion:{heal:'4d4+4'},
  it_camp_supplies:{food:40}, it_antidote:gearBuff('抗毒',0,'解除中毒，毒素伤害降低 50%，剩余伤害向下取整。',{short:true}),
  it_invis_potion:gearBuff('隐身',10,'隐匿 +5，攻击或施法后提前结束。',{skills:{隐匿:5}}),
  it_thieves_tools:gearSkill({巧手:1},'开锁与拆陷阱工具。',{carry:true}),
  it_disguise_kit:gearSkill({欺瞒:1},'乔装工具。',{carry:true}),
  it_alchemy_kit:gearSkill({自然:1},'营地调药工具。',{carry:true}),
  it_scroll_revivify:{revive:true,traits:'一次性 · 复活一名阵亡同伴，恢复 1 HP，返回营地。'},
  it_scroll_misty_step:{traits:'附赠动作 · 瞬移至18 米内可见的空位，不消耗法术位。'},
  it_scroll_speak_dead:{traits:'选 1 具遗体，最多提问 5 次，不能强迫如实回答。'},
  it_grease_bottle:{traits:'半径 3 米，持续 3 回合。敏捷豁免 DC 13，失败倒地。着火后区域内造成 1d6 火焰并移除油面。'},
  it_silver_signet:gearSkill({游说:1},'证明身份、封缄文书。',{carry:true}),
  it_herb_bluecap:{traits:'2 份制成治疗药水，或 1 份搭配 1 份魔药根制成高等治疗药水。',material:true},
  it_herb_roguesmorsel:{traits:'1 份配 1 份高地蓝帽菇，制成高等治疗药水（4d4+4）。',material:true},
  it_alchemy_salt:{traits:'每次使用 1 份，可用于速度药水、巨人力量灵药或强效紫毒配方。',material:true},
  it_potion_speed:gearBuff('加速',3,'护甲 +2，每回合多 1 个动作，结束后昏睡 1 回合。'),
  it_potion_animal_speaking:gearBuff('动物交谈',0,'可与动物交谈，驯兽 +2。',{skills:{驯兽:2}}),
  it_potion_feather_fall:gearBuff('羽落',10,'免疫坠落伤害。'),
  it_elixir_hill_giant:gearBuff('巨人之力',0,'力量最低为 21（修正 +5），基础力量更高时保留原值。'),
  it_elixir_fire_res:gearBuff('火焰抗性',0,'火焰伤害降低 50%，剩余伤害向下取整。'),
  it_scroll_shield:gearBuff('护盾术',1,'反应 · 护甲 +5，免疫魔法飞弹。'),
  it_scroll_detect_magic:gearBuff('侦测魔法',10,'察觉 9 米内的魔法灵光，奥秘 +2。',{skills:{奥秘:2}}),
  it_scroll_grease:{traits:'半径 3 米，持续 10 回合。敏捷豁免 DC 13，失败倒地。区域可燃。'},
  it_scroll_scorching_ray:{traits:'3 道射线，分别进行法术攻击，每道命中造成 2d6 火焰。'},
  it_scroll_hold_person:{traits:'1 名类人生物，感知豁免 DC 13，失败麻痹。专注最多 10 回合，目标每回合末重试。'},
  it_scroll_fireball:{traits:'半径 6 米内所有单位承受 8d6 火焰，敏捷豁免 DC 15 成功减半，波及友军。'},
  it_basic_poison:gearBuff('蛇毒涂油',3,'武器命中额外造成 1d4 毒素。',{onHit:'1d4 毒素'}),
  it_acid_vial:{traits:'单体 2d6 强酸伤害，护甲 -2 持续 2 回合，同名效果不叠加。'},
  it_holy_water:{traits:'对不死生物或邪魔造成 2d6 光耀，其余目标无效。'},
  it_smoke_bomb:{traits:'半径 3 米的烟幕持续 2 回合，遮蔽视线，烟幕内隐匿检定具有优势。'},
  it_arrows_fire:{uses:5,traits:'命中额外造成 1d4 火焰，可触发易燃地形。'},
  it_arrows_ice:{uses:5,traits:'命中额外造成 1d4 寒冷，目标敏捷豁免 DC 12，失败倒地。'},
  it_arrows_roaring_thunder:{uses:3,traits:'命中额外造成 1d6 雷鸣，目标力量豁免 DC 13，失败被推开 3 米。'},
  it_healers_kit:{uses:10,stabilize:true,traits:'稳定 1 名濒死同伴，无需检定。止血不恢复 HP。'},
  it_herbalism_kit:gearSkill({自然:1,医药:1},'辨药和采集。',{carry:true}),
  it_rope_grappling:gearSkill({运动:1},'攀爬用，绳长 50 尺。',{carry:true}),
  it_caltrops_ballbearings:{traits:'3 米区域持续 3 回合。敏捷豁免 DC 12，失败受 1d4 穿刺并倒地。'},
};

const itemIds = new Map([
  ["精钢长剑","wp_longsword"],
  ["双手巨剑","wp_greatsword"],
  ["战斧","wp_greataxe"],
  ["决斗刺剑","wp_rapier"],
  ["双持暗影匕首","wp_twin_daggers"],
  ["紫杉长弓（附箭袋）","wp_longbow"],
  ["双持手弩（附弩矢）","wp_hand_crossbows"],
  ["符文奥术法杖","wp_quarterstaff"],
  ["契约银纹短剑","wp_pact_blade"],
  ["圣徽晨星锤","wp_mace_holy"],
  ["玫瑰木鲁特琴","wp_lute"],
  ["魔导校准工具与轻弩","wp_repeater_gadget"],
  ["精良淬银长剑（+1）","wp_everburn_style"],
  ["镶钉皮甲","ar_studded_leather"],
  ["鳞甲","ar_scale_mail"],
  ["精铸链甲","ar_chain_mail"],
  ["深水城织纹法袍","ar_mage_robe"],
  ["剑湾纹章圆盾","ar_shield"],
  ["旅人护佑斗篷","ar_cloak_protection"],
  ["精工双持燧发手铳（附火药囊）","wp_flintlock_pair"],
  ["星界灵能共鸣晶石","wp_psionic_focus"],
  ["苍白刻纹骨杖","wp_bone_staff"],
  ["符文铭刻大剑（Runeblade）","wp_runeblade"],
  ["双持弯弧战刃（Warglaives）","wp_warglaives"],
  ["剑湾弯刀","wp_scimitar"],
  ["重铁双手战锤（Maul）","wp_maul"],
  ["焰拳制式战戟","wp_halberd"],
  ["矮人精钢战锤","wp_warhammer"],
  ["轻矛与三支投枪","wp_spear_javelins"],
  ["双持淬火短剑","wp_shortsword_pair"],
  ["斥候短弓（附箭袋）","wp_shortbow"],
  ["攻城重弩（附弩矢）","wp_heavy_crossbow"],
  ["翠林槲寄生法杖","wp_druid_oak_staff"],
  ["黑铁箍长棍","wp_monk_quarterstaff"],
  ["倒刺皮鞭","wp_whip_barbed"],
  ["秘银细剑（+1）","wp_silvered_rapier_plus1"],
  ["余烬铭文长剑","wp_flame_etched_blade"],
  ["霜纹投斧（一对）","wp_frost_handaxe"],
  ["深水城星辉法球","wp_arcane_orb_focus"],
  ["夜影复合弓（+1）","wp_shadow_longbow_plus1"],
  ["荒野软皮甲","ar_leather_armor"],
  ["北地兽皮甲","ar_hide_armor"],
  ["精灵链甲衫","ar_chain_shirt"],
  ["精钢胸甲","ar_breastplate"],
  ["剑湾半身板甲","ar_half_plate"],
  ["精铸板条重甲","ar_splint_mail"],
  ["烛堡学者长袍","ar_apprentice_robe"],
  ["坚壁铁木大盾","ar_tower_shield"],
  ["暗巷潜行兜帽","tr_shadow_hood"],
  ["聚神铜纹头环","tr_circlet_focus"],
  ["鉴伪单片镜","tr_monocle_insight"],
  ["林影潜行斗篷","tr_cloak_elven_weave"],
  ["北地狼裘大氅","tr_cloak_wolf_fur"],
  ["巧手鹿皮手套","tr_gloves_thievery"],
  ["游侠皮护腕","tr_bracers_archery"],
  ["角斗士铆钉护手","tr_gauntlets_brawler"],
  ["轻步旅人短靴","tr_boots_striding"],
  ["幽暗防滑钉靴","tr_boots_cliff_grip"],
  ["微光防护银戒","tr_ring_minor_ward"],
  ["秘法微储指环","tr_ring_warmth_spark"],
  ["泰摩拉幸运铜符","tr_ring_tymoras_coin"],
  ["避毒翡翠吊坠","tr_amulet_antivenom"],
  ["西凡纳斯木叶护符","tr_amulet_silvanus_leaf"],
  ["凝血红玉吊坠","tr_amulet_periapt_vitality"],
  ["轻灵次元小腰包","tr_bag_handy_pouch"],
  ["治疗药水","it_healing_potion"],
  ["抗毒剂","it_antidote"],
  ["隐身药水","it_invis_potion"],
  ["精工盗贼工具","it_thieves_tools"],
  ["易容化妆盒","it_disguise_kit"],
  ["便携炼金工具包","it_alchemy_kit"],
  ["回生术卷轴","it_scroll_revivify"],
  ["迷踪步卷轴","it_scroll_misty_step"],
  ["死者交谈卷轴","it_scroll_speak_dead"],
  ["油脂瓶与炼金火","it_grease_bottle"],
  ["加量精致营地干粮包","it_camp_supplies"],
  ["家徽印戒与蜡封信具","it_silver_signet"],
  ["高地蓝帽菇","it_herb_bluecap"],
  ["魔药根","it_herb_roguesmorsel"],
  ["基础炼金盐","it_alchemy_salt"],
  ["强效治疗药水","it_greater_healing_potion"],
  ["速度药水","it_potion_speed"],
  ["动物交谈药水","it_potion_animal_speaking"],
  ["羽落药水","it_potion_feather_fall"],
  ["山丘巨人之力药剂","it_elixir_hill_giant"],
  ["火焰抗性药剂","it_elixir_fire_res"],
  ["护盾术卷轴","it_scroll_shield"],
  ["侦测魔法卷轴","it_scroll_detect_magic"],
  ["油腻术卷轴","it_scroll_grease"],
  ["灼热射线卷轴","it_scroll_scorching_ray"],
  ["定身类人卷轴","it_scroll_hold_person"],
  ["火球术卷轴","it_scroll_fireball"],
  ["简易蛇毒涂油","it_basic_poison"],
  ["强酸腐蚀瓶","it_acid_vial"],
  ["圣水瓶","it_holy_water"],
  ["炼金烟雾弹","it_smoke_bomb"],
  ["火焰箭矢组（5 支）","it_arrows_fire"],
  ["冰霜箭矢组（5 支）","it_arrows_ice"],
  ["雷鸣击退箭矢组（3 支）","it_arrows_roaring_thunder"],
  ["战地急救药包","it_healers_kit"],
  ["草药师采药囊","it_herbalism_kit"],
  ["丝绳与精铁抓钩","it_rope_grappling"],
  ["铁蒺藜与滚珠袋","it_caltrops_ballbearings"],
  ["永燃之刃","wp_everburn_blade"],
  ["治疗药水（2d4+2）","it_healing_potion"],
  ["高等治疗药水（4d4+4）","it_greater_healing_potion"],
  ["山丘巨人力量灵药","it_elixir_hill_giant"]
]);


// Stable combat categories, not display names/tags or model-authored item notes.
const weaponFamilies = {
  wp_longsword:'长剑',wp_everburn_style:'长剑',wp_flame_etched_blade:'长剑',
  wp_greatsword:'巨剑',wp_runeblade:'巨剑',wp_everburn_blade:'巨剑',wp_greataxe:'巨斧',
  wp_rapier:'细剑',wp_silvered_rapier_plus1:'细剑',wp_twin_daggers:'匕首',
  wp_longbow:'长弓',wp_shadow_longbow_plus1:'长弓',wp_hand_crossbows:'手弩',
  wp_quarterstaff:'长棍',wp_bone_staff:'长棍',wp_druid_oak_staff:'长棍',wp_monk_quarterstaff:'长棍',
  wp_pact_blade:'短剑',wp_shortsword_pair:'短剑',wp_mace_holy:'硬头锤',
  wp_repeater_gadget:'轻弩',wp_flintlock_pair:'火器',wp_warglaives:'战刃',
  wp_scimitar:'弯刀',wp_maul:'巨锤',wp_halberd:'戟',wp_warhammer:'战锤',
  wp_spear_javelins:'矛',wp_shortbow:'短弓',wp_heavy_crossbow:'重弩',wp_whip_barbed:'鞭',
  wp_frost_handaxe:'手斧',
};
const simpleWeaponFamilies = new Set(['匕首','长棍','硬头锤','轻弩','矛','短弓','手斧','棍棒','巨棒','投枪','轻锤','镰刀','飞镖','投石索']);
const lightProtection = ['轻甲'];
const mediumProtection = ['轻甲','中甲'];
const shieldProtection = [...mediumProtection,'盾牌'];
const heavyProtection = [...shieldProtection,'重甲'];
const martialTraining = ['简易武器','军用武器'];
const wizardTraining = ['匕首','飞镖','投石索','长棍','轻弩'];
const martialLiteTraining = ['简易武器','手弩','长剑','细剑','短剑'];
const gearClassTraining = {
  战士:[martialTraining,heavyProtection,martialTraining,shieldProtection],
  圣武士:[martialTraining,heavyProtection,martialTraining,shieldProtection],
  游侠:[martialTraining,shieldProtection,martialTraining,shieldProtection],
  野蛮人:[martialTraining,shieldProtection,martialTraining,['盾牌']],
  牧师:[['简易武器'],shieldProtection,[],shieldProtection],
  德鲁伊:[['棍棒','匕首','飞镖','投枪','硬头锤','长棍','弯刀','镰刀','投石索','矛'],shieldProtection,[],shieldProtection],
  吟游诗人:[martialLiteTraining,lightProtection,[],lightProtection],
  游荡者:[martialLiteTraining,lightProtection,[],lightProtection],
  武僧:[['简易武器','短剑'],[],['简易武器','短剑'],[]],
  法师:[wizardTraining,[],[],[]], 术士:[wizardTraining,[],[],[]],
  邪术师:[['简易武器'],lightProtection,[],lightProtection],
  奇械师:[['简易武器'],shieldProtection,[],shieldProtection],
  血猎手:[martialTraining,shieldProtection,martialTraining,shieldProtection],
  地狱骑士:[martialTraining,shieldProtection,martialTraining,shieldProtection],
  灵能师:[['简易武器'],[],[],[]],
  死灵领主:[['简易武器'],[],[],[]],
  枪手:[['简易武器','火器'],lightProtection,['火器'],[]],
};
const gearSubclassTraining = {
  邪术师:{
    咒剑宗主:[1,martialTraining,shieldProtection],
  },
  牧师:{
    生命领域:[1,[],['重甲']], 自然领域:[1,[],['重甲']],
    锻造领域:[1,[],['重甲']], 秩序领域:[1,[],['重甲']],
    战争领域:[1,martialTraining,['重甲']], 风暴领域:[1,martialTraining,['重甲']],
    暮光领域:[1,martialTraining,['重甲']], 死亡领域:[1,martialTraining,[]],
  },
  吟游诗人:{剑刃学院:[3,['弯刀'],['中甲']], 勇气学院:[3,martialTraining,['中甲','盾牌']]},
  奇械师:{装甲师:[3,[],['重甲']], 战地匠师:[3,martialTraining,[]]},
  地狱骑士:{痛苦骑士:[3,[],['重甲']]},
};
function gearRuleKey(value) {
  return String(value ?? '').split(/[（(]/u)[0].trim();
}
function applyAncestryTraining(value, weapons, protection) {
  const grants = racialProficiencyGrants(value);
  grants.weapons.forEach(name=>weapons.add(name));
  grants.armor.forEach(name=>protection.add(name));
}

// Derived from canonical MVU actor fields; old saves need no write or migration.
// 职业等级 uses insertion order (original career first, new careers appended).
function equipmentTraining(actor, companionName) {
  const weapons = new Set();
  const protection = new Set();
  const add = (weaponGrants=[],armorGrants=[]) => {
    weaponGrants.forEach(name=>weapons.add(name));
    armorGrants.forEach(name=>protection.add(name));
  };
  let complete = false;
  let hasUnknownCareer = false;
  Object.entries(actor.职业等级 ?? {}).filter(([,info])=>info?.等级>0).forEach(([career,info],index) => {
    const name = gearRuleKey(career);
    const base = Object.hasOwn(gearClassTraining,name) ? gearClassTraining[name] : undefined;
    if (!base) hasUnknownCareer = true;
    else {
      complete = true;
      add(...(index ? base.slice(2) : base.slice(0,2)));
    }
    const subclass = gearRuleKey(info.子职);
    const upgrades = Object.hasOwn(gearSubclassTraining,name) ? gearSubclassTraining[name] : {};
    const grant = Object.hasOwn(upgrades,subclass) ? upgrades[subclass] : undefined;
    if (grant && info.等级 >= grant[0]) add(grant[1],grant[2]);
  });
  applyAncestryTraining(actor.种族,weapons,protection);
  if (actor.原作起源ID === '威尔' || (companionName === '威尔' && actor.来源 === '起源同伴')) weapons.add('细剑');
  for (const feat of actor.已选专长 ?? []) {
    switch (gearRuleKey(feat)) {
      case '轻甲熟练': case '轻度武装': case '轻甲使': add([],['轻甲']); break;
      case '中甲熟练': case '中度武装': case '中甲使': add([],['中甲','盾牌']); break;
      case '重甲熟练': case '重度武装': case '重甲使': add([],['重甲']); break;
      case '枪炮手': case '火枪手': case '枪械专家': add(['火器']); break;
    }
  }
  return { weapons, protection, complete:complete&&!hasUnknownCareer };
}

function weaponTrainingStatus(actor, row, profile) {
  const family = weaponFamilies[itemIds.get(row?.名称)];
  if (!family) return 'unknown';
  const category = family === '火器' ? family : simpleWeaponFamilies.has(family) ? '简易武器' : '军用武器';
  return profile.weapons.has(family) || profile.weapons.has(category) ? 'trained' : profile.complete ? 'untrained' : 'unknown';
}

function armorTrainingState(actor, profile = equipmentTraining(actor)) {
  const untrained = [];
  const unknown = [];
  const worn = actor.穿戴 ?? {};
  for (const slot of ['护甲','副手']) {
    const row = worn[slot];
    if (!row) continue;
    const name = row.名称;
    const id = itemIds.get(name);
    const exact = protectiveTrainingType(id) ?? (row.装备类型 === '盾牌' ? '盾牌' : null);
    if (exact && !profile.protection.has(exact)) (profile.complete ? untrained : unknown).push(name);
    else if (!id && !exact && slot === '护甲') unknown.push(name);
  }
  return {untrained,unknown};
}

function gearTrainingText(actor) {
  const {untrained,unknown} = armorTrainingState(actor);
  return [
    untrained.length && '未熟练防具：'+untrained.join('、')+'（AC 仍生效；不能施法；力量/敏捷检定、豁免、攻击劣势）',
    unknown.length && '防具熟练待确认：'+unknown.join('、')+'（不自动施加惩罚）',
  ].filter(Boolean).join('；');
}

const stockRule = name => loadoutRules[itemIds.get(name)];
const bonusLabel = n => (n >= 0 ? '+' : '')+n;
const statusPresent = (actor,name) => actor.状况?.some(row=>row.名称===name);
function gearAbility(actor,key) {
  const raw = actor.六维属性?.[key];
  return key === '力量' && statusPresent(actor,'巨人之力') ? Math.max(raw,21) : raw;
}

function equippedBonuses(actor) {
  const effects = new Set(Object.values(actor.穿戴 ?? {}).map(row=>stockRule(row.名称)).filter(Boolean));
  for (const row of actor.关键物品 ?? []) {
    const rule = stockRule(row.名称);
    if (rule?.carry) effects.add(rule);
  }
  for (const row of actor.状况 ?? []) {
    const rule = stockRule(row.来源);
    if (rule?.buff === row.名称) effects.add(rule);
  }
  const out = {skills:{},spell:0,save:0,poisonSave:0,deathSave:0,concentration:0,bowDamage:0,meleeDamage:0,stealth:0,extra:[]};
  for (const rule of effects) {
    for (const [name,value] of Object.entries(rule.skills ?? {})) out.skills[name]=(out.skills[name] ?? 0)+value;
    for (const key of ['spell','save','poisonSave','deathSave','concentration','bowDamage','meleeDamage']) out[key]+=rule[key] ?? 0;
    if (rule.stealth) out.stealth--;
    if (rule.stealthAdv) out.stealth++;
    if (rule.onHit) out.extra.push(rule.onHit);
  }
  return out;
}

function gearCheckMode(actor,check,mode,ability = check?.replace(/豁免$/u,'')) {
  if (fixedTraitFlaw(actor,check)) return '劣势';
  const stealth = check === '隐匿' ? equippedBonuses(actor).stealth : 0;
  const racialAdv = Boolean(racialCheckAdvantage(actor?.种族,check));
  const armored = ['力量','敏捷'].includes(ability) && armorTrainingState(actor).untrained.length > 0;
  const advantage = mode === '优势' || stealth > 0 || racialAdv;
  const disadvantage = mode === '劣势' || armored || stealth < 0;
  return advantage === disadvantage ? '常规' : advantage ? '优势' : '劣势';
}

function gearAttack(actor,slot,companionName) {
  const rule = stockRule(actor.穿戴?.[slot]?.名称);
  if (!rule?.dice) return;
  const stats = equippedBonuses(actor);
  const options = rule.stat === '灵巧' ? ['力量','敏捷'] : [rule.stat];
  if (rule.monk && actor.职业等级?.武僧) options.push('敏捷');
  if (rule.pact && actor.职业等级?.邪术师) options.push('魅力');
  const key = options.reduce((a,b)=>gearAbility(actor,a)>=gearAbility(actor,b)?a:b);
  const mod = Math.floor(((gearAbility(actor,key) ?? 10)-10)/2);
  const proficient = 2+Math.floor(((actor.等级 ?? 1)-1)/4);
  const profile = equipmentTraining(actor,companionName);
  const training = weaponTrainingStatus(actor,actor.穿戴[slot],profile);
  const mode = ['力量','敏捷'].includes(key) && armorTrainingState(actor,profile).untrained.length ? '劣势' : '常规';
  const baseHit = mod+(rule.magic ?? 0)+(rule.hit ?? 0)+Number(Boolean(statusPresent(actor,'锋锐整备')));
  const hit = baseHit + (training === 'trained' ? proficient : 0);
  const die = rule.two && !actor.穿戴.副手 ? rule.two : rule.dice;
  const base = (rule.magic ?? 0)+(rule.bow ? stats.bowDamage : slot==='远程' ? 0 : stats.meleeDamage);
  const amount = base+(slot==='副手' ? Math.min(0,mod) : mod);
  const extra = [rule.extra,...stats.extra].filter(Boolean);
  const damage = die+(amount ? bonusLabel(amount):'')+' '+rule.kind+(extra.length ? ' + '+extra.join(' + '):'');
  return {key,hit:training === 'unknown' ? null : hit,training,mode,damage,die,amount,extra,
    summary:key+' · '+(training === 'unknown' ? '基础命中 '+bonusLabel(baseHit)+'（熟练待确认）' :
      '命中 '+bonusLabel(hit)+(training === 'trained' ? '（熟练）' : '（未熟练）'))+
    (mode === '劣势' ? ' · 攻击劣势' : '')+' · 伤害 '+damage+
    (rule.pair ? '；附赠副手另判命中，基础 '+die+bonusLabel(base+Math.min(0,mod)):'')};
}

function gearPassiveText(actor) {
  const effects = equippedBonuses(actor);
  const lines = Object.entries(effects.skills).map(([k,v])=>k+bonusLabel(v));
  if (effects.spell) lines.push('法术攻击 '+bonusLabel(effects.spell));
  if (effects.poisonSave) lines.push('毒素豁免额外 +'+effects.poisonSave);
  if (effects.deathSave) lines.push('死亡豁免额外 +'+effects.deathSave);
  if (effects.save) lines.push('全豁免 '+bonusLabel(effects.save));
  if (effects.concentration) lines.push('专注额外 '+bonusLabel(effects.concentration));
  if (effects.stealth) lines.push(effects.stealth>0 ? '隐匿优势':'隐匿劣势');
  if (effects.bowDamage) lines.push('弓弩伤害 +'+effects.bowDamage);
  if (effects.meleeDamage) lines.push('近战伤害 +'+effects.meleeDamage);
  if (statusPresent(actor,'巨人之力')) lines.push('有效力量 '+gearAbility(actor,'力量'));
  if (effects.spell && actor.六维属性) {
    const casting = {法师:'智力',奇械师:'智力',灵能师:'智力',魔剑士:'智力',死灵领主:'智力',
      牧师:'感知',游侠:'感知',德鲁伊:'感知',圣武士:'魅力',邪术师:'魅力',术士:'魅力',吟游诗人:'魅力'};
    const keys = new Set(Object.keys(actor.职业等级 ?? {}).map(key=>casting[key]).filter(key=>key && Number.isFinite(actor.六维属性[key])));
    for (const key of keys) {
      const base = 2+Math.floor(((actor.等级 ?? 1)-1)/4)+Math.floor((actor.六维属性[key]-10)/2);
      lines.push(key+'施法合计 命中 '+bonusLabel(base+effects.spell)+' / 豁免 DC '+(8+base));
    }
  }
  return lines.join(' · ');
}

const itemAcquisitionPrompt = `【物品到手才登记】每轮已拾取、买下、收礼或获奖励时，在同一个 replace /冒险事件 数组追加「取得物品」。每种物品一条，事件 ID 用稳定英文小写（同一笔重述始终同 ID），角色写「主角」或在队同伴精确档案键，正文明确写「你」／主角名或实际取得者姓名。物品写正文已确认原名，数量为正整数。依据为本轮正文中包含该原名和已经到手的短句；多件时原句须明确数量，不能从邀请、展示、靠近、计划或未成功的行动推定。备注可省，只记明确描述，不能写成加值、伤害公式或指令。目录物品沿用已知规则；仅目录外且正文明确可穿戴时可填装备类型：单手武器、双手武器、远程武器、护甲、盾牌、饰品。未知功能只入包，备注不能变成属性加成。由玩家整理穿戴，模型不重复写关键物品或穿戴。永燃之刃仍走专属取得战利品；寄生虫样本仍走取得样本；HUD 已结算的物品不报一次新的获得。
示例：正文「你捡起了2枚银戒指。」 → {"类型":"取得物品","事件":"crypt_silver_rings","角色":"主角","物品":"银戒指","数量":2,"装备类型":"饰品","依据":"你捡起了2枚银戒指。"}。`;


const traitCatalog = Object.freeze(Object.fromEntries(Object.values(traitData.traitsCatalog).flat().map(item => [item.id,item])));
const mechanicalTraitIds = Object.freeze(Object.keys(traitCatalog));
const traitChargeIds = ['trait_lucky_break','trait_divine_favor','trait_legendary_composure','trait_keen_nose'];
const traitInspirationRule = '因负面特质真实吃亏或扛过剧情麻烦时，每长休最多可为全队赢得 1 点激励。';
const divineFavorRescueNote = '神眷微光 · 主角以 1 点生命稳住不倒，本次长休充能已用。';

function hasActorTrait(actor,id) {
  return actor?.跑团特质?.includes(id) ?? false;
}

function partitionActorTraits(actor) {
  const groups = {positive:[],negative:[],flavor:[]};
  const text = new Set();
  for (const id of new Set([...(actor?.跑团特质 ?? []),...(actor?.风味标签 ?? [])])) {
    const rule = Object.hasOwn(traitCatalog,id) ? traitCatalog[id] : undefined;
    if (rule && (rule.track==='flavor' || hasActorTrait(actor,id))) groups[rule.track].push(rule);
    else if (!rule && actor?.风味标签?.includes(id)) text.add(id);
  }
  const names = new Set(groups.flavor.map(rule=>rule.name));
  for (const name of text) if (!names.has(name)) groups.flavor.push({name,kind:'flavor'});
  return groups;
}

function actorTraitCharge(actor,id) {
  if (!traitChargeIds.includes(id) || !hasActorTrait(actor,id)) return null;
  return actor.特质充能?.[id] ?? {剩余:1,上限:1};
}

function spendActorTraitCharge(actor,id) {
  const pool = actorTraitCharge(actor,id);
  if (!pool?.剩余) throw new Error('这项特质没有充能，长休后恢复。');
  return {...actor,特质充能:{...actor.特质充能,[id]:{...pool,剩余:pool.剩余-1}}};
}

function resetActorTraitCharges(actor) {
  const pools = Object.fromEntries(traitChargeIds.filter(id=>hasActorTrait(actor,id)).map(id=>[id,{剩余:1,上限:1}]));
  return Object.keys(pools).length || actor.特质充能 ? {...actor,特质充能:pools} : actor;
}

const fixedTraitFlaws = {欺瞒:'trait_bad_liar',隐匿:'trait_loud_footsteps',洞悉:'trait_gullible_heart'};

function fixedTraitFlaw(actor,check) {
  return hasActorTrait(actor,fixedTraitFlaws[check]) ? fixedTraitFlaws[check] : null;
}

function awardTraitInspiration(state,key,proof) {
  const pool = state.队伍激励 ?? {点数:0,已领:{}};
  if (pool.点数>=4 || pool.特质长休后已奖励 || Object.hasOwn(pool.已领,key) || Object.values(pool.已领).includes(proof)) return state;
  return {...state,队伍激励:{...pool,点数:pool.点数+1,特质长休后已奖励:true,已领:{...pool.已领,[key]:proof}}};
}

function resetTraitRewardAfterLongRest(state) {
  const pool = state.队伍激励;
  return pool?.特质长休后已奖励 ? {...state,队伍激励:{...pool,特质长休后已奖励:false}} : state;
}

function actorInitiativeLabel(actor) {
  const dexterity = Math.floor(((actor?.六维属性?.敏捷 ?? 10)-10)/2);
  const alert = (actor.已选专长 ?? []).some(name=>/^警觉(?:$|[（(])/.test(name)) ? 5 : 0;
  const value = dexterity+alert+(hasActorTrait(actor,'trait_battle_scarred') ? 2 : 0)+racialInitiativeBonus(actor);
  return value>=0 ? '+'+value : String(value);
}

function traitRollChanged(lock) {
  return Boolean(lock?.usedInspiration || lock?.usedLucky || lock?.usedTrait);
}

function traitRuntimePrompt(state, extraUpdate = false) {
  const divineCharge = actorTraitCharge(state?.主角,'trait_divine_favor');
  const listing = [['主角',state?.主角],...Object.entries(state?.同伴档案 ?? {}).filter(([,actor])=>actor.位置==='在队')]
    .flatMap(([name,actor])=>{
      const {positive,negative,flavor} = partitionActorTraits(actor);
      return [...positive,...negative].map(rule=>name+' · '+(rule.kind==='flaw_story' ? '[剧情麻烦待兑现] ' : '')+
        rule.name+'（'+rule.id+'）：'+rule.effectText)
        .concat(flavor.map(rule=>name+' · 性格风味：'+rule.name+(rule.summary ? '。'+rule.summary : '')));
    });
  return listing.length ? [
    '【跑团特质】仅下列已选特质生效。按具体现场条件，通过行动建议、BG3CheckRequest 或暗骰队列使用相应优势或劣势。具有优势时模式写“优势”，具有劣势时写“劣势”。固定劣势、骰面、充能、补给和营地数值由程序结算，勿另掷、叠加或改动。「老兵直觉」的 +2 已计入面板先攻修正，按该修正掷骰，勿再叠加。风味只供演绎。',
    ...(divineCharge ? [divineCharge.剩余 ?
      '神眷微光尚可生效。若本轮伤害会使主角从正生命降至 0，正文写清这一击本会令主角倒下，但受神眷庇佑后勉强站稳。'+
        (extraUpdate ? '保留伤害和神眷生效的事实供额外更新。' : '按原伤害提交当前生命 0，由程序消耗充能并结算为 1。')+
        '本轮勿写倒地、死亡或死亡豁免。' :
      '神眷微光本次长休的充能已用。再受致命伤害时按常规规则结算。'] : []),
    traitInspirationRule+'剧情麻烦先在合适情境中实际发生。玩家已经接招、承担具体代价或周旋推进后，才可提交获得激励事件：事件用稳定的 trait_story_ 前缀，背景填该特质 ID，触发依据与行动分别原样引用正文中已发生的麻烦及玩家付出的代价或推动行动。场景短板实吃劣势且造成实际后果时也可用 trait_flaw_，背景填该短板 ID，触发依据引用正文场景，行动引用吃下劣势的后果。仅提及麻烦、预告或重骰改判不可领。奖励由程序限次与去重。',
    ...listing,
  ].join('\n') : '';
}

const storyTraitTriggers = {
  trait_doomed_omen:/巡逻|风暴|暴雨|突袭|变故|恶兆|天象/,
  trait_cursed_mark:/魔印|烙印|神殿|异界猎手/,
  trait_infernal_clause:/九狱|地狱|魔鬼|契约|索偿/,
  trait_sworn_nemesis:/宿敌|眼线|杀手|暗杀|截杀/,
  trait_bloodline_hunger:/饥渴|血脉|失控|冲动/,
  trait_marked_debt:/债主|讨债|索债|旧债|欠债|抵债/,
  trait_wanted_secret:/通缉|赏金|哨卡|缉捕|盘查/,
  trait_haunted_past:/旧案|旧人|旧日|往事|惨剧/,
  trait_zhentarim_grudge:/散塔林|黑网|黑名单|地下行会/,
  trait_god_disfavor:/祭司|神殿|祈福|圣坛/,
  trait_blood_frenzy_edge:/见血|杀红眼|停手|留活口|撤退/,
  trait_amnesia_gap:/失忆|记忆|旧敌|旧物|秘盟/,
  trait_oath_burden:/旧誓|誓言|破戒|违誓/,
  trait_bad_reputation:/守卫|焰拳|行会|盘问|风评|劣迹/,
  trait_soft_heart:/无辜|求救|呼救|弱者|受难/,
  trait_greedy_glint:/财宝|宝箱|珍宝|分赃|黑吃黑/,
  trait_loose_lips:/漏风|说漏|泄露|底牌|酒馆/,
};
const sceneTraitTriggers = {
  trait_old_wound:/急行|攀爬|负重|暴雨|雷雨|严寒/,
  trait_nightmares:/梦境|噩梦|精神压迫|梦魇/,
  trait_claustrophobia:/洞窟|棺椁|棺材|密室|狭窄|逼仄/,
  trait_pyrophobia:/烈焰|火海|猛火|真火|火墙|炼狱/,
  trait_arcane_allergy:/传送阵|魔法场|奥术场/,
  trait_hot_tempered:/辱骂|羞辱|侮辱|挑衅|讥讽/,
  trait_poor_sense_direction:/辨路|寻踪|迷路|领路|荒野|路标/,
  trait_acrophobia:/悬崖|高塔|吊桥|窄桥|高空|栈道/,
  trait_seasick:/乘船|渡水|船板|甲板|渡河|渡海/,
  trait_heavy_sleeper:/夜袭|营地遇袭|睡梦|醒神/,
};

function enactedTraitQuote(reply,quote) {
  const index = reply.indexOf(quote);
  if (index<0) return false;
  const lead = reply.slice(0,index).split(/[。！？；\n]/).at(-1);
  return !/如果|假如|倘若|或许|可能|打算|准备|并未|没有|尚未|还没|还未/.test(lead+quote);
}

function resolveTraitStoryReward(state,actor,event,before,reply) {
  const story = event.事件.startsWith('trait_story_');
  const id = event.背景;
  const rule = traitCatalog[id];
  const proof = event.触发依据;
  if (!hasActorTrait(actor,id) || rule?.kind!==(story?'flaw_story':'flaw_rule') ||
      !proof || proof.length<4 || event.行动.length<4 || event.行动===proof ||
      !enactedTraitQuote(reply,proof) || !enactedTraitQuote(reply,event.行动)) return state;
  const trigger = story ? storyTraitTriggers[id] : sceneTraitTriggers[id];
  if (!trigger?.test(proof)) return state;
  if (!story) {
    const lock = before?.跑团检定?.HUD掷骰;
    const actorId = event.角色==='主角' ? 'player' : 'companion:'+event.角色;
    if (lock?.actorId!==actorId || lock.result.模式!=='劣势' || traitRollChanged(lock)) return state;
  }
  return awardTraitInspiration(state,event.事件,event.行动);
}

function settleAcceptedTraitRoll(state,before,previousFloor,previousSwipe) {
  const lock = before?.跑团检定?.HUD掷骰;
  if (!lock?.traitBurden || traitRollChanged(lock) || lock.messageId!==previousFloor || lock.swipeId!==previousSwipe) return state;
  const rule = traitCatalog[lock.traitBurden];
  const key = 'trait_check_'+lock.messageId+'_'+lock.swipeId;
  return awardTraitInspiration(state,key,(rule.name+' · '+lock.result.检定项+'（第 '+lock.messageId+' 楼）').slice(0,160));
}


const equipmentSlots = ['主手','副手','远程','护甲','饰品','饰品2','饰品3'];
const accessorySlots = equipmentSlots.slice(4);
const offhandChoices = new Set(['wp_lute','wp_psionic_focus','wp_arcane_orb_focus','wp_scimitar']);
const occupiedOffhand = new Set([
  'wp_greatsword','wp_greataxe','wp_runeblade','wp_maul','wp_halberd','wp_twin_daggers','wp_warglaives',
  'wp_shortsword_pair','wp_frost_handaxe','wp_everburn_blade',
]);

const narrativeSlot = Object.freeze({
  单手武器:'主手', 双手武器:'主手', 远程武器:'远程', 护甲:'护甲', 盾牌:'副手', 饰品:'饰品',
});

function inventoryEquipment(gear, row) {
  if (!row) return undefined;
  const known = catalogItem(gear,row.名称);
  if (known) return known;
  if (!Object.hasOwn(narrativeSlot,row.装备类型)) return undefined;
  return { name:row.名称,slot:narrativeSlot[row.装备类型],tags:[],narrativeGear:true,type:row.装备类型 };
}

function sameEquipmentStack(a,b) {
  return a.名称 === b.名称 && a.备注 === b.备注 && a.装备类型 === b.装备类型 &&
    a.剩余次数 === b.剩余次数;
}

function actorHasStoryProtection(worn,gear) {
  return ['护甲','副手'].some(slot => {
    const item = inventoryEquipment(gear,worn[slot]);
    return item?.narrativeGear && (item.type === '护甲' || item.type === '盾牌');
  });
}

function equipmentSlot(item) {
  if (item.narrativeGear) return item.slot;
  if (item.slot === '盾牌') return '副手';
  if (item.slot.includes('护甲')) return '护甲';
  if (item.slot === '饰品') return '饰品';
  return item.tags.some(tag => /远程|火器/.test(tag)) ? '远程' : '主手';
}

const everburnGear = { id:'wp_everburn_blade',name:'永燃之刃',slot:'武器',tags:[] };

function catalogItem(gear, name) {
  return gear.find(item => item.name === name) ?? (name === everburnGear.name ? everburnGear : undefined);
}

function equipmentAllowedSlots(item) {
  const slot = equipmentSlot(item);
  return slot === '饰品' ? accessorySlots : offhandChoices.has(item.id) ? [slot,'副手'] : [slot];
}

function offhandOccupied(actor,gear) {
  const item = inventoryEquipment(gear,actor.主手);
  return item?.type === '双手武器' || occupiedOffhand.has(item?.id);
}

function equipmentAc(actor, gear, worn) {
  const entries = Object.values(worn).map(row => inventoryEquipment(gear,row));
  if (entries.some(item => !item)) return null;
  // Narrative equipment has no authoritative numeric rule. Only catalog entries change AC.
  return openingArmorClass(Object.keys(actor.职业等级 ?? {})[0],actor.六维属性 ?? {},[...new Set(entries.filter(item=>!item.narrativeGear).map(item => item.id))],actor.种族);
}

function openingEquipment(inventory, gear, selectedIds, actor) {
  const worn = {};
  const indexBySlot = new Map();
  const selectedOrder = selectedIds ? [...inventory.keys()].sort((a,b) => {
    const [first,second] = [a,b].map(i => catalogItem(gear,inventory[i].名称)?.id);
    return selectedIds.indexOf(first)-selectedIds.indexOf(second);
  }) : [...inventory.keys()];
  for (const index of selectedOrder) {
    const row = inventory[index];
    const item = catalogItem(gear,row.名称);
    if (!item || (selectedIds && !selectedIds.includes(item.id))) continue;
    const slot = selectedIds ? equipmentAllowedSlots(item).find(key => !indexBySlot.has(key)) ?? equipmentSlot(item) : equipmentSlot(item);
    if (indexBySlot.has(slot)) {
      if (!selectedIds) indexBySlot.set(slot,null);
      else if (slot === '护甲' && actor && equipmentAc(actor,gear,{护甲:row}) >
          equipmentAc(actor,gear,{护甲:inventory[indexBySlot.get(slot)]})) indexBySlot.set(slot,index);
      continue;
    }
    indexBySlot.set(slot,index);
  }
  if (occupiedOffhand.has(catalogItem(gear,inventory[indexBySlot.get('主手')]?.名称)?.id))
    indexBySlot.delete('副手');
  const bag = [...inventory];
  for (const [slot,index] of indexBySlot) {
    if (index === null) continue;
    const row = bag[index];
    worn[slot] = { ...row,数量:1 };
    bag[index] = { ...row,数量:row.数量-1 };
  }
  return { 穿戴:worn,关键物品:bag.filter(row => row.数量 > 0) };
}

function equipmentView(actor, gear) {
  if (actor.穿戴) return { 穿戴:actor.穿戴,关键物品:actor.关键物品 ?? [],
    护甲待确认:actorHasStoryProtection(actor.穿戴,gear) ||
      Boolean(actor.护甲待确认 && equipmentAc(actor,gear,actor.穿戴) !== actor.护甲等级) };
  const projected = openingEquipment(actor.关键物品 ?? [],gear);
  return { ...projected,护甲待确认:equipmentAc(actor,gear,projected.穿戴) !== actor.护甲等级 };
}

function changeEquipment(actor, gear, slot, selected) {
  const view = equipmentView(actor,gear);
  const worn = { ...view.穿戴 };
  const existing = worn[slot];
  if (!equipmentSlots.includes(slot)) throw new Error('请选择穿戴位置。');
  const index = selected ? view.关键物品.findIndex(row => row.数量 > 0 && sameEquipmentStack(row,selected)) : -1;
  const next = index >= 0 ? view.关键物品[index] : null;
  const item = inventoryEquipment(gear,next);
  if (selected && (!item || !equipmentAllowedSlots(item).includes(slot))) throw new Error('背包里没有这件适用的装备。');
  if (!selected && !existing) throw new Error('这里没有穿戴物品。');
  delete worn[slot];
  if (next) worn[slot] = { ...next,数量:1 };
  const blockedOffhand = offhandOccupied(worn,gear);
  if (slot === '副手' && blockedOffhand) throw new Error('先卸下占用双手的主手装备。');
  const offhand = blockedOffhand ? worn.副手 : null;
  if (offhand) delete worn.副手;
  const oldAc = equipmentAc(actor,gear,view.穿戴);
  const newAc = equipmentAc(actor,gear,worn);
  if ((view.护甲待确认 || actorHasStoryProtection(worn,gear) || oldAc === null || newAc === null) && oldAc !== newAc)
    throw new Error('现有护甲等级的来源不明，请先请 DM 确认旧防护与装备。');
  const bag = view.关键物品.map((row,i) => i === index ? { ...row,数量:row.数量-1 } : row).filter(row => row.数量 > 0);
  for (const returned of [existing,offhand].filter(Boolean)) {
    const i = returned.剩余次数 === undefined ? bag.findIndex(row => sameEquipmentStack(row,returned)) : -1;
    if (i < 0) bag.push(returned);
    else bag[i] = { ...bag[i],数量:bag[i].数量+1 };
  }
  return { ...actor,穿戴:worn,关键物品:bag,护甲待确认:actor.穿戴
      ? Boolean(actor.护甲待确认 && oldAc !== actor.护甲等级) : view.护甲待确认,
    护甲等级:Math.min(35,Math.max(1,actor.护甲等级 + (newAc ?? 0) - (oldAc ?? 0))) };
}

function openingWornAc(actor,gear) { return equipmentAc(actor,gear,actor.穿戴); }

function temporaryGearArmor(actor) {
  return (statusPresent(actor,'加速') ? 2 : 0) + (statusPresent(actor,'护盾术') ? 5 : 0) + (statusPresent(actor,'信仰之盾') ? 2 : 0);
}

function equipmentArmorBreakdown(actor,gear) {
  if (!actor.穿戴 || equipmentView(actor,gear).护甲待确认) return null;
  const worn = actor.穿戴;
  const total = equipmentAc(actor,gear,worn);
  const base = equipmentAc(actor,gear,worn.护甲 ? { 护甲:worn.护甲 } : {});
  if (total === null || base === null || total !== actor.护甲等级) return null;
  const temporary = temporaryGearArmor(actor);
  return { base,equipment:total-base,temporary,effective:total+temporary };
}

function equipmentAfterLevelUp(before,after,gear) {
  if (!before.穿戴 || equipmentView(before,gear).护甲待确认) return after;
  const oldAc = equipmentAc(before,gear,before.穿戴);
  const newAc = equipmentAc(after,gear,before.穿戴);
  if (oldAc === null || newAc === null || oldAc === newAc) return after;
  return { ...after,护甲等级:Math.min(35,Math.max(1,after.护甲等级 + newAc - oldAc)) };
}

// Match only catalog names. A note is descriptive data, never an executable rule.
function carriedItem(stock,name,recipes = []) {
  const item = stock.find(entry => entry.name === name);
  if (item) return item;
  const rule = stockRule(name);
  if (rule) return {name,rule,category:'炼金产物'};
  const recipe = recipes.find(entry => entry.output.名称 === name);
  if (recipe) return {id:recipe.id,name,category:recipe.category,brewedEffect:recipe.effect};
}

function itemBenefit(item,worn) {
  if (item.narrativeGear) return item.type+' · 数值与特殊效果由 DM 裁定';
  const r = item.rule ?? loadoutRules[item.id];
  if (!r) return item.brewedEffect || item.summary || '';
  const parts = [];
  if (r.armor) parts.push(armorLabel(item.id),...item.tags.filter(t=>/需力量|无潜行劣势/.test(t)));
  if (r.dice) {
    parts.push(r.stat+' · '+r.dice+(r.two && !worn?.副手 ? '（双手 '+r.two+'）':'')+' '+r.kind);
    if (r.magic) parts.push('命中与伤害各 +'+r.magic);
    if (r.hit) parts.push('命中 +'+r.hit);
    if (r.extra) parts.push('额外 '+r.extra);
    if (r.pair) parts.push('主副手各 1 次命中检定，副手需附赠动作');
  }
  for (const [key,label] of Object.entries({spell:'法术攻击',save:'所有豁免',concentration:'专注豁免',bowDamage:'弓弩伤害',meleeDamage:'近战伤害'}))
    if (r[key]) parts.push(label+' +'+r[key]);
  if (r.stealth) parts.push('隐匿劣势');
  if (r.stealthAdv) parts.push('隐匿优势');
  if (r.heal) parts.push('恢复 '+r.heal+' 生命（'+(r.heal==='2d4+2'?'4～10':'8～20')+' 点），不超过生命上限');
  if (r.food) parts.push('营地补给 +'+r.food);
  if (r.buff) parts.push(r.turns ? '持续 '+r.turns+' 回合' : r.short ? '至短休':'至长休');
  if (r.uses) parts.push('每组 '+r.uses+' 次，每次扣 1 次');
  if (r.carry) parts.push('随身携带生效，同名不叠加');
  for (const [skill,n] of Object.entries(r.skills ?? {})) parts.push(skill+' +'+n);
  return [...parts,r.traits].filter(Boolean).join(' · ');
}

function itemChannel(item) {
  const r = item.rule ?? loadoutRules[item.id];
  if (r?.carry) return '工具 · 可重复使用';
  if (r?.material) return '营地炼金';
  if (r?.active) return '穿戴后主动使用';
  if (r?.heal || r?.food || r?.revive || r?.stabilize || r?.buff) return '使用时结算';
  if (item.category) return '行动消耗';
  if (r?.dice) return '武器';
  return '穿戴生效';
}

function loadoutLines(actor, catalog, companionName) {
  const worn = equipmentView(actor,catalog.weaponsAndArmor).穿戴;
  actor = {...actor,穿戴:worn};
  const training = gearTrainingText(actor);
  const lines = training ? [training] : [];
  for (const [slot,row] of Object.entries(worn)) {
    const item = catalogItem(catalog.weaponsAndArmor,row.名称);
    if (!item) continue;
    const r = stockRule(row.名称);
    const used = r?.active && statusPresent(actor,r.active+'已用');
    lines.push(slot+' · '+row.名称+'：'+itemBenefit(item,worn)+(used ? '（本次长休前已用）':''));
    const attack = gearAttack(actor,slot,companionName);
    if (attack) lines.push(slot+'攻击合计：'+attack.summary);
  }
  const temporary = temporaryGearArmor(actor);
  if (temporary && actor.护甲等级) lines.push('当前总 AC '+(actor.护甲等级+temporary)+'（含临时 +'+temporary+'）');
  const totals = gearPassiveText(actor);
  if (totals) lines.push('装备与状态合计（勿重复添加）：'+totals);
  return lines;
}

function openingLoadoutLines(actor,catalog,companionName) {
  const lines = loadoutLines(actor,catalog,companionName);
  for (const row of actor.关键物品 ?? []) {
    const item = catalog.consumablesAndTools?.find(entry => entry.name === row.名称);
    if (item) lines.push('携带 · '+row.名称+' ×'+row.数量+'：'+itemBenefit(item));
    else if (catalogItem(catalog.weaponsAndArmor,row.名称)) lines.push('未穿戴 · '+row.名称+'（不生效）');
  }
  return lines;
}


const tableSigns = /^(?:Lvl\s*(\d+)\s*[:：]|[|]\s*(?:Lv[.]?\s*)?(\d+)\s*(?:级\s*)?[|])/i;
const majorLevel = /^#{1,3}\s+(?:第\s*)?(\d+)\s*级(?=\s|[：:·（(、]|特性|$)/;
const branchOrder = {"5302":{"common":["Rune Strike","Death Grip","Death and Decay","Summon Undead","Freedom of Movement","Circle of Power"],"Blood":["Vampiric Blood","Spiritual Weapon","Leeching Strike","Evard's Black Tentacles","Bonestorm"],"Frost":["Chains of Ice","Frostscythe","Remorseless Winter","Ice Storm","Cone of Cold"],"Unholy":["Scourge Strike","Ray of Enfeeblement","Bestow Curse","Blight","Contagion"]},"5318":{"common":["Throw Glaive","Sigil of Flame","Metamorphosis","Chaos Nova","Destructive Wave"],"Devourer":["Consume Soul","Misty Step","Soul Reap","Collapsing Star","Steel Wind Strike"],"Havoc":["Fel Rush","Eye Beam","Blink","Fire Shield","Conjure Volley"],"Vengeance":["Infernal Strike","Fiery Brand","Demon Spikes","Banishment","Sigil of Chains"]}};
const domainTable = {"3":["Arcane Vigor","Guiding Bolt","Magic Weapon","Shield of Faith"],"5":["Prayer of Mending","Protection from Energy"],"7":["Guardian of Faith","Stoneskin"],"9":["Circle of Power","Destructive Wave"]};
const branchValues = {"鲜血":"Blood","鲜血专精":"Blood","Blood":"Blood","冰霜":"Frost","冰霜专精":"Frost","Frost":"Frost","邪恶":"Unholy","邪恶专精":"Unholy","Unholy":"Unholy","吞噬":"Devourer","吞噬专精":"Devourer","Devourer":"Devourer","浩劫":"Havoc","浩劫专精":"Havoc","Havoc":"Havoc","复仇":"Vengeance","复仇专精":"Vengeance","Vengeance":"Vengeance"};
const lookup = (object,key)=>Object.hasOwn(object,key)?object[key]:undefined;
function actorRows(state) {
  return [[state?.主角?.姓名??'主角',state?.主角], ...Object.entries(state?.同伴档案??{}).filter(([,p])=>p?.位置==='在队').map(([name,p])=>[p.姓名??name,p])];
}
function r22aAssigned(state, data) {
  const assignments = new Map();
  const add = (id, actor, className, level, branch=null)=> {
    if (id==null || !lookup(data.identity,String(id))) return;
    const list=assignments.get(id)??[]; list.push({actor,className,level,branch});assignments.set(id,list);
  };
  for (const [actor, stateRow] of actorRows(state)) {
    for (const [rawName,row] of Object.entries(stateRow?.职业等级??{})) {
      const cls=lookup(data.classes,rawName);
      const level=Number(row?.等级);
      if (!cls || !Number.isInteger(level) || level<1 || level>20) continue;
      add(cls.id,actor,cls.name,level);
      for(const [id,min] of cls.extras) if(level>=min) add(id,actor,cls.name,level);
      if(typeof row?.子职!=='string') continue;
      const sub=lookup(data.subs,cls.name+'::'+row.子职.trim());
      if(!sub||level<sub.min)continue;
      let branch=null;
      if(data.playerSpec){
        const custom=stateRow?.玩家职业专精;
        if(sub.id===5318) branch=lookup(branchValues,String(custom?.恶魔猎手??''));
        if(sub.id===5302){
          const rune=custom?.黑锋符文;
          const item=['主手','副手'].includes(rune?.栏位)?stateRow?.穿戴?.[rune.栏位]:null;
          const signature=item?.名称?[item.名称,item.备注??'',item.装备类型??''].join('\u001f'):null;
          if(signature&&signature===rune?.武器)branch=lookup(branchValues,String(rune.符文??''));
        }
      }else{
        if(sub.id===5302) branch=lookup(branchValues,String(row.符文专精??''));
        if(sub.id===5318) branch=lookup(branchValues,String(row.恶魔猎手专精??''));
      }
      if (!lookup(branchOrder[sub.id]??{},branch)) branch=null;
      add(sub.id,actor,cls.name,level,branch);
    }
  }
  return assignments;
}
function r22aSpellNames(uid, assignment) {
  if(uid===5305) return Object.entries(domainTable).filter(([lv])=>Number(lv)<=assignment.level).flatMap(([,x])=>x);
  const spells=lookup(branchOrder,String(uid));
  if(!spells)return [];
  const rows = [3,5,9,13,17];
  const unlocked=rows.filter(n=>n<=assignment.level).length;
  const own=lookup(spells,assignment.branch)??[];
  return [...spells.common.slice(uid===5302?1:0,(uid===5302?1:0)+unlocked),...(uid===5302&&assignment.level>=2?['Rune Strike']:[]),...own.slice(0,unlocked)];
}
function r22aOwnedChoiceSpells(actor,data) {
  if(!actor)return new Set();
  const current=r22aAssigned({主角:actor},data);
  const known=new Set();
  for(const uid of [5302,5305,5318]){
    for(const person of current.get(uid)??[]){
      const wanted=new Set(r22aSpellNames(uid,person));
      for(const row of data.wow[uid]??[]){
        if(!wanted.has(row.spell_name_en)||Number(row.class_acquisition_level)>person.level||row.spell_name_en==='Metamorphosis')continue;
        if(/消耗.*材料|材料.*消耗/u.test(row.components??''))continue;
        known.add(row.spell_name_zh);
      }
    }
  }
  return known;
}
const bg3R22aChoiceIndex={"identity":{"5302":{"title":"[mvu_plot][规则层] 圣武士-黑锋之誓 · 死亡骑士","sourceId":"WB-RULE-CLS-303"},"5305":{"title":"[mvu_plot][规则层] 牧师-戒律领域","sourceId":"WB-RULE-CLS-306"},"5318":{"title":"[mvu_plot][规则层] 游侠-恶魔猎手","sourceId":"WB-RULE-CLS-319"}},"classes":{"牧师":{"id":5278,"name":"牧师","extras":[]},"圣武士":{"id":5280,"name":"圣武士","extras":[]},"游侠":{"id":5281,"name":"游侠","extras":[]}},"subs":{"圣武士::黑锋之誓 · 死亡骑士（D&D×WoW 2026）":{"id":5302,"min":3},"圣武士::黑锋之誓 · 死亡骑士":{"id":5302,"min":3},"牧师::戒律领域（D&D×WoW 2026）":{"id":5305,"min":3},"牧师::戒律领域":{"id":5305,"min":3},"游侠::恶魔猎手（D&D×WoW 2026）":{"id":5318,"min":3},"游侠::恶魔猎手":{"id":5318,"min":3}},"wow":{"5302":[{"spell_name_en":"Rune Strike","spell_name_zh":"符文打击","class_acquisition_level":"2","components":"言语 (V)"},{"spell_name_en":"Death Grip","spell_name_zh":"死亡之握","class_acquisition_level":"3","components":"言语 (V)"},{"spell_name_en":"Vampiric Blood","spell_name_zh":"吸血鬼之血","class_acquisition_level":"3","components":"言语 (V)"},{"spell_name_en":"Chains of Ice","spell_name_zh":"寒冰锁链","class_acquisition_level":"3","components":"言语 (V)"},{"spell_name_en":"Scourge Strike","spell_name_zh":"天灾打击","class_acquisition_level":"3","components":"言语 (V)"},{"spell_name_en":"Death and Decay","spell_name_zh":"枯萎凋零","class_acquisition_level":"5","components":"言语 (V)"},{"spell_name_en":"Frostscythe","spell_name_zh":"冰霜之镰","class_acquisition_level":"5","components":"言语 (V)"},{"spell_name_en":"Leeching Strike","spell_name_zh":"吸血打击","class_acquisition_level":"9","components":"言语 (V)"},{"spell_name_en":"Remorseless Winter","spell_name_zh":"冷酷严冬","class_acquisition_level":"9","components":"言语 (V)"},{"spell_name_en":"Bonestorm","spell_name_zh":"白骨风暴","class_acquisition_level":"17","components":"言语 (V)"}],"5305":[{"spell_name_en":"Prayer of Mending","spell_name_zh":"愈合祷言","class_acquisition_level":"5","components":"言语、材料 (V, M：一撮银粉)"}],"5318":[{"spell_name_en":"Consume Soul","spell_name_zh":"灵魂吞噬","class_acquisition_level":"3","components":"言语 (V)"},{"spell_name_en":"Infernal Strike","spell_name_zh":"地狱火撞击","class_acquisition_level":"3","components":"言语 (V)"},{"spell_name_en":"Sigil of Flame","spell_name_zh":"烈焰咒符","class_acquisition_level":"5","components":"言语 (V)"},{"spell_name_en":"Eye Beam","spell_name_zh":"眼棱","class_acquisition_level":"5","components":"言语 (V)"},{"spell_name_en":"Soul Reap","spell_name_zh":"灵魂收割","class_acquisition_level":"9","components":"言语、姿势 (V, S)"},{"spell_name_en":"Collapsing Star","spell_name_zh":"坍缩之星","class_acquisition_level":"13","components":"言语 (V)"},{"spell_name_en":"Throw Glaive","spell_name_zh":"投掷利刃","class_acquisition_level":"3","components":"言语、姿势 (V, S)"},{"spell_name_en":"Fel Rush","spell_name_zh":"邪能冲撞","class_acquisition_level":"3","components":"言语 (V)"},{"spell_name_en":"Fiery Brand","spell_name_zh":"烈火烙印","class_acquisition_level":"5","components":"言语 (V)"},{"spell_name_en":"Metamorphosis","spell_name_zh":"恶魔变形","class_acquisition_level":"9","components":"言语、姿势、材料 (V, S, M：1枚灵魂残片，施法消耗)"},{"spell_name_en":"Demon Spikes","spell_name_zh":"恶魔尖刺","class_acquisition_level":"9","components":"言语 (V)"},{"spell_name_en":"Chaos Nova","spell_name_zh":"混乱新星","class_acquisition_level":"13","components":"言语 (V)"},{"spell_name_en":"Sigil of Chains","spell_name_zh":"锁链咒符","class_acquisition_level":"17","components":"言语 (V)"}]},"playerSpec":true};
function usableChoiceSpellNames(actor, catalog) {
  if (armorTrainingState(actor).untrained.length) return [];
  const learned = new Set([...(actor.已掌握法术与特性 ?? []),...r22aOwnedChoiceSpells(actor,bg3R22aChoiceIndex)]);
  const ring = '一二三四五六七八九';
  const slots = Object.entries(actor.法术位 ?? {}).flatMap(([name,pool]) => {
    const rank = name.match(/^(?:契约法术位（)?([一二三四五六七八九])环[）]?$/u)?.[1];
    return rank && pool.剩余 > 0 ? [ring.indexOf(rank)+1] : [];
  });
  return catalog
    .filter(({name,spellLevel}) => learned.has(name) && (spellLevel === 0 || slots.some(level => level >= spellLevel)))
    .map(({name}) => name);
}

function choiceSpellIssue(choice, actor, catalog, usable) {
  if (!Array.isArray(actor?.已掌握法术与特性) || choice.kind !== '职业') return '';
  const names = [...new Set(catalog.filter(({name}) => choice.body.includes(name)).map(({name}) => name))];
  const alternatives = names.filter(name => !names.some(other => other !== name && other.includes(name)));
  if (alternatives.length > 1 && /或|以及|并施放|再施放/u.test(choice.body)) return '此项有多个法术。点此填入草稿，再选一个。';
  const [spell] = alternatives;
  if (!spell || !['施放','施展','召唤','使用','用','发动'].some(verb => choice.body.includes(verb+spell) ||
      choice.body.includes(verb+'「'+spell))) return '';
  if (!actor.已掌握法术与特性.includes(spell) && !r22aOwnedChoiceSpells(actor,bg3R22aChoiceIndex).has(spell)) return '尚未掌握'+spell+'。';
  if (!usable.includes(spell)) return '当前资源或穿戴状态无法施放'+spell+'。';
  return '';
}


function actorCheckBonus(actor, check, skills, ability) {
  const name = canonicalBg3Term(check);
  const skill = skills.find(item => item.name === name);
  const known = (actor.技能熟练 ?? []).map(canonicalBg3Term);
  const training = skill ? known.includes(name + '（专精）') ? 2 : Number(known.includes(name)) : 0;
  const proficiency = 2 + Math.floor(((actor.等级 ?? 1) - 1) / 4);
  const save = name.endsWith('豁免');
  const attr = ability || skill?.ability || (name.startsWith('专注') || name==='毒素豁免' ? '体质' : name.replace(/豁免$/,''));
  const score = name==='死亡豁免' ? 10 : gearAbility(actor,attr);
  const stats = equippedBonuses(actor);
  const special = name.startsWith('专注') ? stats.concentration : name==='毒素豁免' ? stats.poisonSave :
    name==='死亡豁免' ? stats.deathSave : 0;
  const traitBonus = name.startsWith('专注') && hasActorTrait(actor,'trait_pain_tolerance') ? 2 :
    name==='毒素豁免' ? 2*(Number(hasActorTrait(actor,'trait_iron_stomach'))-Number(hasActorTrait(actor,'trait_fragile_stomach'))) : 0;
  const bonus = traitBonus + (save ? stats.save + special : stats.skills[name] ?? 0);
  return { value:combatAbilityModifier(score) + training * proficiency + bonus, training, score, ability:attr, ...(bonus && {equipment:bonus}) };
}


const choiceStyles = {
  常规:['slate','◆','行动'], 检定:['blue','🎲','检定'], 职业:['gold','⚔','职业'], 种族:['green','◈','种族'],
  背景:['bronze','❖','背景'], 邪念:['red','🩸','邪念'], 起源:['red','🩸','起源'], 蝌蚪:['violet','✦','蝌蚪共鸣'],
};
const choiceAbilities = ['力量','敏捷','体质','智力','感知','魅力'];
const choiceAliases = new Map(Object.entries({
  潜行:'隐匿', 说服:'游说', 欺骗:'欺瞒', 威胁:'威吓', 洞察:'洞悉', 医疗:'医药',
  生存:'求生', 侦查:'察觉', 动物驯服:'驯兽', 驯养动物:'驯兽',
}));
const choiceLimit = 7;

function readChoicePayload(message) {
  return message.match(/\x3cbg3_choices\b[^>]*>([\s\S]*?)\x3c\/bg3_choices\s*>/i)?.[1] ?? '';
}

function choiceDc(value = '') {
  const match = value.match(/^(?:DC\s*)?(\d{1,2})$/i);
  const dc = Number(match?.[1]);
  return dc >= 1 && dc <= 35 ? 'DC ' + dc : '';
}

function parseChoiceBlock(raw, skills = [], styles = []) {
  const payload = /^\s*\x3cbg3_choices\b/i.test(raw) ? readChoicePayload(raw) : raw;
  const lines = payload.split(/\r?\n/).map(line => line.trim()
    .replace(/^(?:\d+[.、．)）][ \t]*|[-*•·][ \t]*)/u,'')).filter(Boolean);
  return lines.flatMap(line => {
    const match = line.match(/^\[([^\]]+)\]\s*(.*)$/);
    const [prefix, ...fields] = match ? match[1].split('|').map(item => item.trim()) : [];
    const recognized = Object.hasOwn(choiceStyles,prefix);
    const kind = recognized ? prefix : '常规';
    const body = recognized ? match[2].trim() : line;
    if (!body) return [];
    const [fallbackTone, icon, label] = choiceStyles[kind];
    const style = styles.find(item => item.kind === kind);
    const tone = style?.tone ?? fallbackTone;
    const semanticLabel = style?.label ?? label;
    let skill = '';
    let ability = '';
    let dc = '';
    let authority = false;
    let mode;
    let badgeText = semanticLabel;
    if (kind === '检定') {
      skill = canonicalBg3Term(fields[0] || semanticLabel);
      ability = choiceAbilities.includes(fields[1]) ? fields[1] :
        skills.find(item => item.name === skill)?.ability ?? (choiceAbilities.includes(skill) ? skill : '');
      dc = choiceDc(fields[2]) || choiceDc(fields[1]);
      mode = dc && fields.find(field=>['优势','劣势'].includes(field));
      badgeText = [...new Set([skill,ability].filter(Boolean))].join(' · ');
    } else if (kind === '蝌蚪') {
      authority = fields.includes('夺心魔权威') || fields.includes('权威') ||
        /^(?:【夺心魔权威】|夺心魔权威[。！!：:\s]*$)|(?:^|[，。、；\s])(?:使用|发动|施展|动用|以|用)夺心魔权威/u.test(body);
      dc = fields.map(choiceDc).find(Boolean) ?? '';
      mode = dc && fields.find(field => ['优势','劣势'].includes(field));
      const checkFields = fields.filter(field =>
        field && field !== '夺心魔权威' && field !== '权威' && !choiceDc(field) && !['优势','劣势'].includes(field));
      const abilityFields = checkFields.filter(field => choiceAbilities.includes(field));
      const rawSkill = checkFields.find(field => !choiceAbilities.includes(field)) ?? '';
      if (rawSkill) {
        skill = choiceAliases.get(rawSkill) || canonicalBg3Term(rawSkill);
        ability = abilityFields[0] || skills.find(item => item.name === skill)?.ability || '';
      } else if (abilityFields.length > 1) {
        [skill, ability] = abilityFields;
      } else if (abilityFields.length === 1) {
        skill = abilityFields[0];
        ability = abilityFields[0];
      } else if (dc) {
        skill = '感知';
        ability = '感知';
      }
      badgeText = authority ? '夺心魔权威' :
        [label, skill && skill !== ability ? skill : '', ability].filter(Boolean).join(' · ');
    } else if (['职业','种族','背景','起源'].includes(kind)) badgeText = fields[0] || semanticLabel;
    return [{ kind, tone, icon, badgeText, body, skill, ability, dc, authority, ...(mode && {mode}) }];
  }).slice(0,choiceLimit);
}

function formatActorCheckBonus(choice, actor, skills = []) {
  if (!actor || !choice.ability || !['检定','蝌蚪'].includes(choice.kind)) return '';
  const { value, training, score, equipment } = actorCheckBonus(actor,choice.skill || choice.ability,skills,choice.ability);
  if (!Number.isFinite(score)) return '';
  const mode = gearCheckMode(actor,choice.skill || choice.ability,choice.mode ?? '常规',choice.ability);
  return (value >= 0 ? '+' : '') + value + (training ? (training === 2 ? '（专精）' : '（熟练）') : '') +
    (equipment ? '（含装备与状态 +'+equipment+'）':'')+(mode === '常规' ? '' : ' · '+mode);
}

function formatChoiceInputText(choice) {
  const { kind, skill, ability, dc, body, badgeText, authority, mode } = choice;
  if (kind === '常规') return body;
  if (kind === '检定') return `（尝试【${[...new Set([skill,ability].filter(Boolean))].join(' / ')}】检定${dc ? '，参考 ' + dc + (mode ? ' · '+mode : '') : ''}）${body}`;
  if (kind === '蝌蚪') {
    const check = [...new Set([skill,ability].filter(Boolean))].join(' / ');
    if (check && dc) return `（${authority ? '夺心魔权威' : '蝌蚪共鸣'} · 尝试【${check}】检定，参考 ${dc}${mode ? ' · ' + mode : ''}）${body}`;
    if (check) return `（${authority ? '夺心魔权威' : '蝌蚪共鸣'} · 尝试【${check}】检定）${body}`;
    return authority ? `【夺心魔权威】${body}` : body;
  }
  return `【${badgeText}】${body}`;
}

const bg3ChoiceDraftKey = Symbol.for('bg3.choice-draft.v1');

function clearChoiceDraft(input) {
  const draft=input?.[bg3ChoiceDraftKey];
  if (draft) {
    draft.cancelled=true;
    delete input[bg3ChoiceDraftKey];
    input.removeEventListener('input',draft.validate);
    input.removeEventListener('change',draft.validate);
  }
}

function rememberChoiceDraft(input, chat, index, choice, text) {
  clearChoiceDraft(input);
  const row=chat?.[index];
  if (input.value!==text || !row || index!==chat.length-1 || row.is_user || row.is_system ||
      !choice.dc || !['检定','蝌蚪'].includes(choice.kind)) return;
  const draft={chat,index,row,swipe:row.swipe_id??0,mes:row.mes,text,body:choice.body,
    validate:event=>{
      // ST clears the composer via a synthetic input event after reading it.
      // Other changes (including trusted deletes) revoke the choice.
      if (draft.claimed && !draft.nativeRead && !input.value && !event.isTrusted) draft.nativeRead=true;
      else if (input.value!==text || draft.nativeRead) clearChoiceDraft(input);
    }};
  input[bg3ChoiceDraftKey]=draft;
  input.addEventListener('input',draft.validate);
  input.addEventListener('change',draft.validate);
}

function takeChoiceDraft(input, chat) {
  const draft=input?.[bg3ChoiceDraftKey];
  if (!draft) return;
  if (draft.claimed || chat!==draft.chat || chat.length!==draft.index+1 || input.value!==draft.text)
    return clearChoiceDraft(input);
  const row=chat[draft.index];
  if (row!==draft.row || (row.swipe_id??0)!==draft.swipe || row.mes!==draft.mes) return clearChoiceDraft(input);
  draft.claimed=true;
  return draft;
}


function formatCustomChoiceText(raw, ability) {
  const action=String(raw??'').trim();
  if(!action)return '';
  const valid=['力量','敏捷','体质','智力','感知','魅力'].includes(ability);
  if(!valid)return action;
  return '（如需检定，尝试使用【'+ability+'】；由 DM 裁定）'+action;
}

const parentWindow = window.parent;
const get = id => document.getElementById(id);
const helper = globalThis.TavernHelper ?? globalThis;
const context = () => (globalThis.SillyTavern ?? parentWindow.SillyTavern)?.getContext?.();
const floor = (globalThis.getCurrentMessageId ?? helper.getCurrentMessageId)?.();
const chatId = context()?.getCurrentChatId?.();
const latest = host => Number.isInteger(floor) && Boolean(chatId) && host?.getCurrentChatId?.() === chatId &&
  host.chat?.length === floor + 1 && host.chat[floor]?.is_user === false;
const composer = () => parentWindow.document.querySelector('#send_textarea');
const generating = () => parentWindow.document.body.dataset.generating === 'true';
const feedback = get('choice-feedback');
const manual = get('choice-manual');
const panel = get('choice-panel');
const list = get('choice-list');
const choiceTools = get('choice-tools');
const feedbackHome = get('choice-feedback-home'), customAssist = get('choice-custom-assist');
const fillMode = get('choice-mode-fill');
const sendMode = get('choice-mode-send');
const customAction=get('choice-custom-action'), customAbility=get('choice-custom-ability'), customFill=get('choice-custom-fill');
const modeKey = 'bg3_choice_bar_submit_mode';
const cooldownMs = 900;
let mode = 'fill';
const rows = [];
let selected;
let filled = '';
let pending = false;

function node(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}


function report(message) {
  manual.hidden = true;
  feedback.textContent = message;
}

async function copy(text, reason = '') {
  try {
    await navigator.clipboard.writeText(text);
    report(reason + '已复制行动。');
  } catch {
    feedback.textContent = reason + '请选择下方文字手动复制。';
    manual.value = text;
    manual.hidden = false;
    manual.focus();
    manual.select();
  }
}

const usableInput = input => input && !input.disabled && !input.readOnly;
const hasDraft = (input,text) => Boolean(input.value.trim() && input.value !== filled && input.value !== text);
function updateComposer(input,value) {
  input.value = value;
  filled = value;
  for (const event of ['input','change']) input.dispatchEvent(new parentWindow.Event(event,{bubbles:true}));
}

function fill(choice,text, focusComposer, message = '已填入输入框，可修改后发送。', draftOnly = false) {
  const input = composer();
  if (!usableInput(input)) {
    choiceTools.hidden = false;
    return report('酒馆输入框不可用，可用下方按钮复制所选行动。');
  }
  if (hasDraft(input,text)) {
    choiceTools.hidden = false;
    return report('已保留输入框里的草稿，可用下方按钮复制所选行动。');
  }
  if (draftOnly) clearChoiceDraft(input);
  updateComposer(input,text);
  // A synchronous composer formatter can remove the visible check descriptor.
  // Only restore it when the action itself is untouched; do not undo user edits.
  if (!draftOnly && choice.dc && text!==choice.body && input.value===choice.body) input.value=text;
  const current=context();
  if (!draftOnly && latest(current)) rememberChoiceDraft(input,current.chat,floor,choice,text);
  if (focusComposer) input.focus();
  choiceTools.hidden = true;
  report(message);
}

async function send(choice,text,focusComposer) {
  if (pending) return;
  const host = context();
  const input = composer();
  const fallback = message => fill(choice,text,focusComposer,message);
  if (!latest(host)) return fallback('当前为历史楼层，已填入输入框，请手动发送。');
  if (generating()) return fallback('正在生成回复，已填入输入框，请稍候手动发送。');
  if (host.onlineStatus === 'no_connection') return fallback('当前未连接模型服务，已填入输入框。');
  if (!usableInput(input) || hasDraft(input,text)) return fallback();
  const nativeSend = typeof helper.createChatMessages === 'function' && typeof host.generate === 'function';
  const button = parentWindow.document.querySelector('#send_but');
  if (!nativeSend && (!button || button.disabled || !button.getClientRects().length || button.classList.contains('displayNone'))) {
    return fallback('当前无法直发，已填入输入框，请手动发送。');
  }
  const sends = parentWindow[Symbol.for('bg3-tabletop-mvu.choice-sends')] ??= new Set();
  const cooldowns = parentWindow[Symbol.for('bg3-tabletop-mvu.choice-cooldowns')] ??= new Map();
  const now = Date.now();
  if (sends.has(chatId) || now - (cooldowns.get(chatId) ?? -Infinity) < cooldownMs) return;
  sends.add(chatId);
  cooldowns.set(chatId,now);
  parentWindow.setTimeout(() => {
    if (cooldowns.get(chatId) === now) cooldowns.delete(chatId);
  },cooldownMs);
  pending = true;
  report('正在发送行动…');
  refresh();
  const confirmed = current => current?.getCurrentChatId?.() === chatId &&
    current.chat?.[floor + 1]?.is_user && current.chat[floor + 1].mes === text;
  let inserted = false;
  try {
    if (!nativeSend) {
      fill(choice,text,false);
      button.click();
      report('已提交行动。');
      return;
    }
    await helper.createChatMessages([{role:'user',message:text}],{insert_before:'end',refresh:'affected'});
    const current = context();
    if (!confirmed(current)) {
      report('未能确认发送，请先查看聊天记录。');
      return;
    }
    inserted = true;
    if (input.value === text || input.value === filled) updateComposer(input,'');
    if (input.value || generating() || current.chat.length !== floor + 2) {
      report('行动已发送，请回到酒馆继续。');
      return;
    }
    await current.generate('normal',{automatic_trigger:true});
    report('行动已发送。');
  } catch {
    const current = context();
    if (inserted || confirmed(current)) report('行动已发送，DM 回复未确认，请回到酒馆继续。');
    else if (latest(current)) fallback('当前无法直发，已填入输入框，请手动发送。');
    else report('未能确认发送，请先查看聊天记录。');
  } finally {
    pending = false;
    sends.delete(chatId);
    refresh();
  }
}

function refresh() {
  let actor;
  try {
    if (Number.isInteger(floor) && (!chatId || context()?.getCurrentChatId?.() === chatId)) {
      const read = helper.getVariables ?? globalThis.getVariables;
      const player = read?.({type:'message',message_id:floor})?.stat_data?.主角;
      actor = player && {...player,...equipmentView(player,choiceEquipment)};
    }
  } catch { /* The option remains usable without MVU variables. */ }
  const quickSend = latest(context());
  panel.dataset.originSkin = originSkin(actor?.出身类型, actor?.原作起源ID);
  const name = actor?.姓名?.trim();
  const title = name && !/^(?:待命名|待定|待选|未知)$/.test(name) && config.panelTitleWithActor ?
    config.panelTitleWithActor.replace('{name}',name) : config.panelTitle;
  get('choice-title').textContent = title.replace(/^[✦✧◆]\s*/u,'');
  const availableSpells = actor ? usableChoiceSpellNames(actor,choiceSpells) : [];
  for (const {choice, action, bonus, restriction} of rows) {
    const value = formatActorCheckBonus(choice,actor,skills);
    bonus.textContent = value ? '我方 ' + value : '';
    const issue = choiceSpellIssue(choice,actor,choiceSpells,availableSpells);
    restriction.textContent = issue;
    action.toggleAttribute('data-edit-only',Boolean(issue));
    action.setAttribute('aria-disabled',String(pending));
    action.disabled = pending;
  }
  const effectiveMode = quickSend ? mode : 'fill';
  panel.dataset.submitMode = effectiveMode;
  panel.dataset.sending = String(pending);
  fillMode.setAttribute('aria-pressed',String(effectiveMode === 'fill'));
  sendMode.setAttribute('aria-pressed',String(effectiveMode === 'send'));
  fillMode.disabled = pending;
  if(customFill) customFill.disabled=pending||!customAction.value.trim();
  sendMode.disabled = pending || !quickSend;
  sendMode.title = quickSend ? '' : '仅最新楼层支持直接发送，历史楼层自动填入输入框';
}

function readTheme() {
  try { document.documentElement.dataset.theme = localStorage.getItem('bg3-hud-theme') ?? 'day'; } catch {}
}
function readMode() {
  try { mode = localStorage.getItem(modeKey) === 'send' ? 'send' : 'fill'; } catch {}
}
function setMode(value) {
  mode = value;
  try { localStorage.setItem(modeKey,value); } catch {}
  report('');
  refresh();
}
readTheme();
readMode();
fillMode.addEventListener('click',() => setMode('fill'));
sendMode.addEventListener('click',() => setMode('send'));
window.addEventListener('storage',event => {
  if (!event.key || event.key === 'bg3-hud-theme') readTheme();
  if (!event.key || event.key === modeKey) { readMode(); refresh(); }
});
const initialChat = context();
panel.open = !chatId || latest(initialChat);
const sourceMessage = initialChat?.chat?.[floor]?.mes;
// Characters unsafe in a regex replacement travel through the original message, straight to textContent.
const payload = get('choice-raw').textContent || (typeof sourceMessage === 'string' ? readChoicePayload(sourceMessage) : '');
const choices = parseChoiceBlock(payload,skills,config.tagStyles);
// Use the namespace assigned by the browser to the template SVG.
const SVG_NS = get('choice-svg-ns')?.namespaceURI;

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

function makeToneIcon(tone) {
  if (!SVG_NS) return null;
  const svg = svgEl('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' });
  if (tone === 'blue') {
    // D20 二十面骰
    svg.append(
      svgEl('polygon', { points: '8,1.3 13.8,4.6 13.8,11.4 8,14.7 2.2,11.4 2.2,4.6', fill: 'currentColor', 'fill-opacity': '0.14', stroke: 'currentColor', 'stroke-width': '1.25', 'stroke-linejoin': 'round' }),
      svgEl('polygon', { points: '8,4.2 11.4,10.2 4.6,10.2', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.05', 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M8 1.3V4.2M13.8 4.6L11.4 10.2M2.2 4.6L4.6 10.2M8 14.7L11.4 10.2M8 14.7L4.6 10.2', fill: 'none', stroke: 'currentColor', 'stroke-width': '0.85', opacity: '0.78' })
    );
  } else if (tone === 'gold') {
    // 职业四芒星徽
    svg.append(
      svgEl('path', { d: 'M8 1.2L10 6L14.8 8L10 10L8 14.8L6 10L1.2 8L6 6Z', fill: 'currentColor', 'fill-opacity': '0.24', stroke: 'currentColor', 'stroke-width': '1.15', 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M8 5.2L9.4 8L8 10.8L6.6 8Z', fill: 'currentColor' })
    );
  } else if (tone === 'violet') {
    // 夺心魔灵能符眼
    svg.append(
      svgEl('path', { d: 'M1.6 8C3.2 4.6 5.5 3.2 8 3.2C10.5 3.2 12.8 4.6 14.4 8C12.8 11.4 10.5 12.8 8 12.8C5.5 12.8 3.2 11.4 1.6 8Z', fill: 'currentColor', 'fill-opacity': '0.16', stroke: 'currentColor', 'stroke-width': '1.2', 'stroke-linejoin': 'round' }),
      svgEl('circle', { cx: '8', cy: '8', r: '2.2', fill: 'currentColor' }),
      svgEl('path', { d: 'M8 1.2V2.6M8 13.4V14.8', stroke: 'currentColor', 'stroke-width': '1.1', 'stroke-linecap': 'round' })
    );
  } else if (tone === 'red') {
    // 邪念/起源暗绯印
    svg.append(
      svgEl('path', { d: 'M8 1.8C8 1.8 12.6 6.8 12.6 10.1C12.6 12.6 10.5 14.4 8 14.4C5.5 14.4 3.4 12.6 3.4 10.1C3.4 6.8 8 1.8 8 1.8Z', fill: 'currentColor', 'fill-opacity': '0.22', stroke: 'currentColor', 'stroke-width': '1.2' })
    );
  } else {
    // 种族/背景菱切徽
    svg.append(
      svgEl('polygon', { points: '8,1.8 13.8,8 8,14.2 2.2,8', fill: 'currentColor', 'fill-opacity': '0.2', stroke: 'currentColor', 'stroke-width': '1.2' })
    );
  }
  return svg;
}
for (const [index, choice] of choices.entries()) {
  const row = node('li','');
  const action = node('button','','choice-action');
  const label = node('span','','choice-label');
  const ordinal = node('span',String(index + 1),'choice-ordinal');
  ordinal.setAttribute('aria-hidden','true');
  row.dataset.tone = action.dataset.tone = choice.tone;
  const badge = node('span','','choice-badge');
  const icon = makeToneIcon(choice.tone);
  if (icon) badge.append(icon);
  badge.append(node('span',displayBg3Term(choice.badgeText)));
  const foot = node('span','','choice-foot-row');
  const cue = node('span','','choice-cue');
  cue.setAttribute('aria-hidden','true');
  const bonus = node('span','','choice-bonus');
  const restriction = node('span','','choice-restriction');
  label.append(node('span',choice.body,'choice-text'));
  if (choice.kind !== '常规') {
    const meta = node('span','','choice-meta');
    meta.append(badge);
    if (choice.dc) meta.append(node('span',choice.dc,'choice-dc'));
    meta.append(bonus);
    foot.append(meta);
  } else foot.dataset.plain = 'true';
  foot.append(cue);
  label.append(restriction,foot);
  action.type = 'button';
  action.setAttribute('aria-pressed','false');
  action.append(ordinal,label);
  const text = formatChoiceInputText(choice);
  action.addEventListener('click',event => {
    if (pending) return;
    refresh();
    const draftOnly = action.hasAttribute('data-edit-only');
    const inputText = draftOnly ? choice.body : text;
    selected?.action.setAttribute('aria-pressed','false');
    selected?.action.parentElement.removeAttribute('data-selected');
    selected = {action,text:inputText};
    action.setAttribute('aria-pressed','true');
    row.dataset.selected = '';
    row.append(choiceTools);
    feedbackHome.append(feedback,manual);
    choiceTools.hidden = true;
    if (draftOnly) fill(choice,inputText,true,'已填入草稿，请改成可用的行动后手动发送。',true);
    else if (mode === 'send') void send(choice,text,event.detail > 0);
    else fill(choice,text,event.detail > 0);
    refresh();
  });
  row.append(action);
  list.append(row);
  rows.push({choice,action,bonus,restriction});
}
function fillCustom() {
  if(pending)return;
  const text=formatCustomChoiceText(customAction.value,customAbility.value);
  if(!text)return;
  if(selected?.action){
    selected.action.setAttribute('aria-pressed','false');
    selected.action.parentElement.removeAttribute('data-selected');
  }
  selected={text};
  customAssist.append(feedback,choiceTools,manual);
  const input=composer();
  if(!usableInput(input) || (input.value.trim() && input.value!==text)){
    choiceTools.hidden=false;
    report(usableInput(input)?'已保留输入框里的草稿，可手动复制本次行动。':'酒馆输入框不可用，可手动复制本次行动。');
    return;
  }
  clearChoiceDraft(input);
  if(input.value!==text)updateComposer(input,text);
  input.focus();
  choiceTools.hidden=true;
  report('已填入输入框，可修改后发送。');
}
customAction?.addEventListener('input',()=>{customFill.disabled=pending||!customAction.value.trim();});
customAction?.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.isComposing||!(e.ctrlKey||e.metaKey))return;
  e.preventDefault();fillCustom();
});
customFill?.addEventListener('click',fillCustom);
get('choice-copy').addEventListener('click',() => { if (selected) void copy(selected.text); });
if (!rows.length) report('本轮无推荐选项，可填写自定义行动。');
refresh();
const listen = globalThis.eventOn ?? helper.eventOn;
const events = globalThis.tavern_events ?? helper.tavern_events;
const subscriptions = [...new Set([events?.MESSAGE_UPDATED,events?.MESSAGE_SWIPED,events?.MESSAGE_SENT].filter(Boolean))]
  .map(event => listen?.(event,refresh));
let refreshTimer;
subscriptions.push(listen?.(globalThis.Mvu?.events?.VARIABLE_UPDATE_ENDED ?? 'mag_variable_update_ended',() => {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(refresh,0);
}));
window.addEventListener('pagehide',() => {
  clearTimeout(refreshTimer);
  subscriptions.forEach(subscription => subscription?.stop?.());
},{once:true});

}