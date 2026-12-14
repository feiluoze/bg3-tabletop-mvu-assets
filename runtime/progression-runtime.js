export function mount(ctx) {
const handlers = new Map();
const register = (event, handler, first) => {
  if (!handlers.has(event)) handlers.set(event,[]);
  handlers.get(event)[first ? "unshift" : "push"](handler);
};
const registerOn = (event,handler) => register(event,handler,false);
const registerFirst = (event,handler) => register(event,handler,true);
const { progressionRules, traitData } = ctx.rules;
const bg3WorldbookArchive = {version:ctx.rules.worldbookVersion, count:ctx.rules.worldbookCount, load:() => ctx.request('worldbook/worldbook-bundle.json').then(response => response.json())};
const scenePeriods = ['清晨','午后','黄昏','夜晚','营地长休'];
const sceneClockPattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const datePattern = /^(?:戴尔历\s*)?(?:\d{3,4}年(?:\s*\d{1,2}月\s*\d{1,2}[日号])?|\d{4}-\d{2}-\d{2})/;
const fullDatePattern = /^(?:\d{4}-\d{2}-\d{2}|(?:戴尔历\s*)?\d{3,4}年\s*\d{1,2}月\s*\d{1,2}[日号])$/;
const relativeDayPattern = /^(?:第\s*(\d+)\s*[日天]|day\s+(\d+)\b)/i;
const emptyClock = {日期:'',钟点:'',原文:''};

function parseSceneClock(value) {
  const original = value.trim();
  const text = original.normalize('NFKC');
  const date = text.match(datePattern)?.[0] ?? '';
  const time = text.match(/(?:^|[·\sT])([01]?\d|2[0-3]):([0-5]\d)(?=$|[·\s])/);
  return {日期:date,钟点:time ? time[1].padStart(2,'0')+':'+time[2] : '',原文:original};
}

function sceneClockText(scene) {
  const clock = scene?.具体时间;
  if (!clock) return scene?.时间段 ?? '';
  return clock.钟点 || clock.原文.replace(datePattern,'').replace(relativeDayPattern,'').replace(/^[\s·]+/,'') || scene.时间段;
}

function sceneDayText(scene) {
  if (!Number.isSafeInteger(scene?.经过天数)) return '';
  return ['第 '+scene.经过天数+' 日',scene.具体时间?.日期].filter(Boolean).join(' · ');
}

// Preserve old five-period writes. Route custom strings into the clock
// before Zod so an external timestamp cannot roll back unrelated commands.
function normalizeSceneClockCommands(commands) {
  for (let i=0; i<commands.length; i++) {
    const command=commands[i];
    if (command.reason !== 'json_patch' || typeof command.full_match !== 'string') continue;
    const {op,path,value}=JSON.parse(command.full_match);
    if (path !== '/世界与场景/时间段' || !['add','replace'].includes(op) ||
        scenePeriods.includes(value)) continue;
    const clock = typeof value === 'string' ? parseSceneClock(value) : emptyClock;
    if (!clock.原文) {
      commands.splice(i--,1);
      continue;
    }
    const clockPath='/世界与场景/具体时间';
    commands[i]={...command,type:'set',args:['["世界与场景"]["具体时间"]',JSON.stringify(clock)],
      full_match:JSON.stringify({op:'replace',path:clockPath,value:clock})};
  }
}

function explicitReplyClock(reply) {
  // Accept an actual time value from a matched start/end pair, independent
  // of the provider's tag prefix. A standalone tag does not set the clock.
  const pairs = [...reply.matchAll(/<([\w-]+)_start\s*>\s*([^<>\r\n]{1,100})\s*<\/\1_start\s*>[\s\S]*?<\1_end\s*>\s*([^<>\r\n]{1,100})\s*<\/\1_end\s*>/gi)];
  const hasTime = value => value && (value.日期 || value.钟点 || relativeDayPattern.test(value.原文));
  const end = pairs.map(([, , , value]) => parseSceneClock(value)).filter(hasTime).at(-1);
  const jump = [...reply.matchAll(/<bg3-time>\s*([^|<>\r\n]{1,100})(?:\|[^<>]*)?<\/bg3-time>/gi)].at(-1);
  const time = jump && parseSceneClock(jump[1]);
  return end ?? (hasTime(time) ? time : undefined);
}

function periodFromClock(clock) {
  const hour=Number(clock.slice(0,2));
  return hour < 5 || hour >= 20 ? '夜晚' : hour < 12 ? '清晨' : hour < 18 ? '午后' : '黄昏';
}

function nextIsoDate(date, days) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
  const value=new Date(date+'T00:00:00Z');
  if (Number.isNaN(value.valueOf()) || value.toISOString().slice(0,10) !== date) return '';
  value.setUTCDate(value.getUTCDate()+days);
  return Number.isNaN(value.valueOf()) ? '' : value.toISOString().slice(0,10);
}

function shiftSceneClock(clock,days) {
  return {日期:nextIsoDate(clock?.日期 ?? '',days),钟点:'',原文:''};
}

function reconcileSceneClock(scene, before, reply = '') {
  const previous=before?.具体时间 ?? emptyClock;
  const explicit=explicitReplyClock(reply);
  const changed=scene.具体时间 && JSON.stringify(scene.具体时间) !== JSON.stringify(previous);
  let clock=changed ? {...scene.具体时间} : explicit;
  if (clock && explicit && (!changed || clock.钟点 === explicit.钟点) &&
      (!changed || !clock.原文 || explicit.原文.endsWith(clock.原文))) {
    clock={...clock,日期:clock.日期 || explicit.日期,原文:explicit.原文};
  }
  const oldDay=before?.经过天数 ?? scene.经过天数;
  let day=Math.max(scene.经过天数,oldDay);
  if (!clock) {
    if (day !== oldDay || scene.时间段 !== before?.时间段) {
      if (scene.具体时间) return {...scene,经过天数:day,具体时间:day !== oldDay
        ? shiftSceneClock(previous,day-oldDay) : {...emptyClock,日期:previous.日期}};
    }
    return scene.经过天数 === day ? scene : {...scene,经过天数:day};
  }
  if (!sceneClockPattern.test(clock.钟点)) clock.钟点='';
  const writtenDay=relativeDayPattern.exec(clock.原文);
  const explicitDay=Number(writtenDay?.[1] ?? writtenDay?.[2]);
  if (Number.isSafeInteger(explicitDay)) day=Math.max(day,explicitDay);
  const dated=fullDatePattern.test(clock.日期) && fullDatePattern.test(previous.日期);
  if (day === oldDay && dated && clock.日期 !== previous.日期) {
    const a=previous.日期.match(/\d+/g).map(Number);
    const b=clock.日期.match(/\d+/g).map(Number);
    const order=([y,m,d]) => y*10000+m*100+d;
    if (order(b)>order(a)) {
      const iso=clock.日期.includes('-') && previous.日期.includes('-');
      day+=iso ? Math.max(1,Math.round((Date.parse(clock.日期)-Date.parse(previous.日期))/86400000) || 1) : 1;
    }
  } else if (day === oldDay && !writtenDay && !dated && clock.钟点 && previous.钟点 &&
      previous.钟点 >= '18:00' && clock.钟点 < '06:00') day++;
  if (!clock.日期) clock.日期=day !== oldDay ? nextIsoDate(previous.日期,day-oldDay) : previous.日期;
  const period=clock.钟点 && scene.时间段 !== '营地长休' ? periodFromClock(clock.钟点) : scene.时间段;
  return {...scene,经过天数:day,时间段:period,具体时间:clock};
}

const sceneClockUpdateRule = '【具体时间】只记正文已发生的时间变化。用 add /世界与场景/具体时间 写入 {"日期":"","钟点":"HH:mm","原文":""}，钟点用 24 小时制，日期填正文已有的日期，原文保留外部时间写法。只有「晨曦四刻」这类未定义时刻时照录原文，钟点留空。跨日同时更新 /世界与场景/经过天数 并给出已知的新日期，跨几个日夜便加几天。旧时间段仍可独立记录；普通对话不自动加时。';

const temporaryAllyStatuses=['随行','离队','死亡','失散'];
const usName = /噬脑怪[「『“"]?我们[」』”"]?|[「『“"]我们[」』”"]/;
const canonicalAllyName = name => name === '我们' || usName.exec(name)?.[0] === name ? '我们' : name;
const allyActions = {
  随行:/跟上|跟着|跟在|跟随|随行|随队|同行|加入|并肩|结伴|一起走|一起行动/,
  离队:/告别|离开队伍|离队|自行离开|独自离开|不再同行|分道扬镳/,
  死亡:/确认死亡|已经死亡|死去|死了|战死|断了气|停止呼吸|被杀死|尸体/,
  失散:/走散|失散|不知去向|下落不明|被冲散|被甩出/,
};

function allyEvidence(name,status,quote) {
  const named = name === '我们' ? usName.exec(quote) : null;
  const start = named ? named.index+named[0].length : name === '我们' ? -1 : quote.indexOf(name);
  return start >= 0 && allyActions[status].test(quote.slice(start)) &&
    !/尚未|并未|没有|没能|[未没](?:跟|走|加入)|不能|要不要|愿不愿|是否|如果|也许|打算|可能|愿意|同意|想要|准备|为了|呼唤|寻找|邀请|[？?]/.test(quote);
}

function reconcileTemporaryAllies(state,before,reply) {
  const previous=before?.临时友方 ?? state.临时友方 ?? {};
  const allies={...previous};
  const wholeReply=reply.split(/[。！？\r\n]+/);
  const us=allies.我们;
  const explicitUs=wholeReply.find(line => allyEvidence('我们','随行',line) &&
    /跟上了|跟上你|跟随你|跟着你|跟在你|随你|加入了|已加入|走到你身旁|一同前进|并肩而行|加入你的队伍/.test(line));
  if (explicitUs && !us && !Object.hasOwn(state.同伴档案 ?? {},'我们')) allies.我们={状态:'随行',备注:'噬脑怪'};
  for (const {姓名,状态,依据,备注} of (state.冒险事件 ?? []).filter(event => event.类型 === '临时友方')) {
    const name=canonicalAllyName(姓名);
    const previousAlly=allies[name];
    if (name === state.主角?.姓名 || Object.hasOwn(state.同伴档案 ?? {},name) ||
        !reply.includes(依据) || !allyEvidence(name,状态,依据) || (!previousAlly && 状态 !== '随行') ||
        (previousAlly?.状态 === '死亡' && 状态 !== '死亡')) continue;
    allies[name]={状态,备注:备注 ?? previousAlly?.备注 ?? ''};
  }
  for (const [name,ally] of Object.entries(allies)) {
    if (Object.hasOwn(state.同伴档案 ?? {},name)) {
      delete allies[name];
      continue;
    }
    if (ally.状态 === '随行') {
      const status = ['死亡','失散','离队'].find(value => wholeReply.some(line => allyEvidence(name,value,line)));
      if (status) allies[name]={...ally,状态:status};
    }
  }
  const encounter=state.当前遭遇;
  if (!encounter?.战斗中) return {...state,临时友方:allies};
  const units=encounter.参战单位.flatMap(unit => {
    const name=canonicalAllyName(unit.名称);
    if (!Object.hasOwn(allies,name)) return [unit];
    if (allies[name].状态 === '随行') return [{...unit,名称:name,阵营:'友军'}];
    return unit.阵营 === '友军' ? [] : [unit];
  });
  return {...state,临时友方:allies,当前遭遇:{...encounter,参战单位:units}};
}

const temporaryAllyUpdateRule = '【临时友方】只在正文明确已经同行时登记，例如救出噬脑怪「我们」并写明它已经跟上。提及、被救、请求同行和战斗中顺手援助都不足以入栏。用冒险事件 {"类型":"临时友方","事件":"us_join_1","姓名":"我们","状态":"随行","备注":"噬脑怪","依据":"直接摘录本轮正文中的动作"}，事件编号每次不同，后续按实记离队、死亡、失散或重逢归队。临时友方不占正式名额；确实参战时在当前遭遇登记同名友军和已有数值。';

const freeMulticlass = '自由兼职（BG3 原版）';
const strictMulticlass = '5e 严格兼职（主属性 ≥ 13）';
const pendingLevelNotes = 'bg3_pending_levelup_notes';
const levelLimit = 12;
const baseExperience = () => ({ 当前经验:0, 升级所需经验:300, 可用升级:0 });

function totalClassLevels(classes) {
  return Object.values(classes).reduce((sum, career) => sum + career.等级, 0);
}

function careerSummary(classes) {
  return Object.entries(classes).map(([name, career]) =>
    name + ' ' + career.等级 + (career.子职 ? '（' + career.子职 + '）' : '')).join(' / ');
}

function partyCanProgress(person) {
  return person.位置 === '在队' || person.位置 === '营地';
}

function xpThreshold(level, rules) {
  return rules.xpTable.find(item => item.level === level)?.nextXp ?? 0;
}

function settleExperience(actor, rules) {
  const old = actor.经验 ?? baseExperience();
  let remaining = old.当前经验;
  let pending = Math.min(old.可用升级, Math.max(0, levelLimit - actor.等级));
  let threshold = xpThreshold(actor.等级 + pending, rules);
  while (threshold > 0 && remaining >= threshold && actor.等级 + pending < levelLimit) {
    remaining -= threshold;
    pending++;
    threshold = xpThreshold(actor.等级 + pending, rules);
  }
  if (actor.经验 && remaining === old.当前经验 && pending === old.可用升级 && threshold === old.升级所需经验) return actor;
  return { ...actor, 经验:{ 当前经验:remaining, 升级所需经验:threshold, 可用升级:pending } };
}

function settlePartyExperience(state, rules) {
  const player = settleExperience(state.主角,rules);
  const party = Object.entries(state.同伴档案);
  const companions = party.map(([name, actor]) => [name, partyCanProgress(actor) ? settleExperience(actor,rules) : actor]);
  if (player === state.主角 && companions.every(([,actor],i) => actor === party[i][1])) return state;
  return { ...state, 主角:player, 同伴档案:Object.fromEntries(companions) };
}

const pendingRollNote = 'bg3_pending_roll_note';
const pendingCampNote = 'bg3_pending_camp_note';
// Message numbers and swipe indexes can both be reused after a deletion/regeneration.
// Keep only a small identity stamp in chat variables, not a copy of the narrative.
function hudNoteBranch(chat, index) {
  const row = chat?.[index];
  if (!row || row.is_user || row.is_system) return null;
  const text = String(row.send_date ?? '') + ':' + (row.mes ?? '');
  let hash = 2166136261;
  for (let i=0; i<text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i),16777619);
  return index+':'+(row.swipe_id ?? 0)+':'+(hash >>> 0).toString(36);
}
const diceModes = ['常规','优势','劣势'];
function checkOutcome(d20, total, dc, actor) {
  return d20 === 20 ? '大成功' : (d20 === 1 || (d20 === 2 && hasActorTrait(actor,'trait_unlucky_dice'))) ? '大失败' : total >= dc ? '成功' : '失败';
}
function checkDie(first, second, mode) {
  return mode === '常规' ? first : mode === '优势' ? Math.max(first,second) : Math.min(first,second);
}
function rollDie(sides, cryptoApi = globalThis.crypto, random = Math.random) {
  if (!cryptoApi?.getRandomValues) return Math.floor(random() * sides) + 1;
  const value = new Uint32Array(1);
  const limit = 2 ** 32 - (2 ** 32 % sides);
  do { cryptoApi.getRandomValues(value); } while (value[0] >= limit);
  return value[0] % sides + 1;
}
function diceQueue(roll = rollDie) {
  return { 主d20:roll(20), 备d20:roll(20), 优劣势备骰:roll(20), 神导1d4:roll(4) };
}
function factionStatus(item) {
  return item.已冻结 ? '已尘埃落定' : item.进度 >= 75 ? '一触即发' : item.进度 >= 40 ? '紧张升级' : '潜流涌动';
}
const groveClock = { decision: '翠绿林地局势', rates: [[1,3,4],[4,8,10],[9,Infinity,3]] };
const firstActClocks = new Map([
  ['德鲁伊林地仪式', groveClock],
  ['地精营地集结', groveClock],
  ['散塔林会与沃金商路', { decision: '渥金火场与大公爵线索', rates: [[1,5,2],[6,Infinity,6]] }],
  ['养育间与吉斯洋基巡逻', { rates: [[1,8,2],[9,Infinity,7]] }],
]);

function updateFirstActClocks(state, days) {
  const factions = state.势力与传闻;
  if (!factions) return state;
  const scene = state.世界与场景;
  if (scene.章节 === '序章') return state;
  const choices = state.任务与剧情标记?.关键抉择 ?? {};
  const exit = choices.第一章出口结算?.trim();
  const exited = Boolean(exit && exit !== '未触发');
  if (scene.章节 !== '第一幕' && !exited) return state;
  const afterDay = scene.经过天数;
  const firstDay = afterDay - days + 1;
  const changes = {};
  for (const [name, clock] of firstActClocks) {
    const item = factions.势力暗涌[name];
    if (!item || item.已冻结) continue;
    const decision = clock.decision && choices[clock.decision]?.trim();
    const freeze = exited || Boolean(decision && !decision.includes('未决'));
    const increase = freeze ? 0 : clock.rates.reduce((total, [start, end, rate]) =>
      total + Math.max(0, Math.min(afterDay, end) - Math.max(firstDay, start) + 1) * rate, 0);
    if (!freeze && !increase) continue;
    const next = { ...item, 进度: Math.min(100, item.进度 + increase), 已冻结: freeze };
    changes[name] = { ...next, 状态: factionStatus(next) };
  }
  if (!Object.keys(changes).length) return state;
  return { ...state, 势力与传闻: { ...factions, 势力暗涌: { ...factions.势力暗涌, ...changes } } };
}

function advanceFactions(state, days) {
  return days > 0 && state.世界与场景.章节 === '第一幕' ? updateFirstActClocks(state, days) : state;
}
function advanceFactionsAfterUpdate(state, before) {
  if (!before) return state;
  const previous = before.势力与传闻?.势力暗涌 ?? {};
  const current = state.势力与传闻?.势力暗涌 ?? {};
  const clockEdited = Object.keys(previous).length !== Object.keys(current).length ||
    Object.entries(current).some(([name, item]) =>
      ['进度', '已冻结', '摘要'].some(key => previous[name]?.[key] !== item[key]));
  const days = state.世界与场景.经过天数 - before.世界与场景.经过天数;
  return updateFirstActClocks(state, clockEdited ? 0 : Math.max(0, days));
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

function openingArmorClass(className, ability, gearIds) {
  const dex = combatAbilityModifier(ability.敏捷);
  const shield = gearIds.some(id => shieldIds.has(id));
  const armor = gearIds.map(id => armorTypes[id]).filter(Boolean);
  const unarmored = 10 + dex + (className === '野蛮人' ? combatAbilityModifier(ability.体质) :
    className === '武僧' && !shield ? combatAbilityModifier(ability.感知) : 0);
  const base = armor.length ? Math.max(...armor.map(({ type, base: value }) =>
    value + (type === 'light' ? dex : type === 'medium' ? Math.min(2,dex) : 0))) : unarmored;
  const wardBonus = gearIds.filter(id => acBonusIds.has(id)).length;
  return Math.max(10, base + (shield ? 2 : 0) + wardBonus);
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

function initialCombatStats(className, classes, abilities, feats, gearIds, rules) {
  const max = Math.max(1, combatHitDie(className,rules) + combatAbilityModifier(abilities.体质) + (hasTough(feats) ? 2 : 0));
  return { 生命值:{ 当前:max, 最大:max, 临时:0 }, 规则生命上限:max, 护甲等级:openingArmorClass(className,abilities,gearIds),
    ...combatPools(classes,abilities,rules,{},feats) };
}

function upgradedCombatStats(actor, className, classes, abilities, feat, rules) {
  const previous = actor.生命值 ?? combatHpFromStatus(actor.生命状态 ?? actor.状态);
  const oldCon = combatAbilityModifier(actor.六维属性.体质);
  const newCon = combatAbilityModifier(abilities.体质);
  const growth = Math.max(1, Math.floor(combatHitDie(className,rules)/2) + 1 + newCon + (hasTough(actor.已选专长) ? 2 : 0));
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
const militiaWeapons = ['矛','长矛','长柄刀','戟','长戟','长柄斧','战戟'];
const elvenWeapons = ['长剑','短剑','短弓','长弓'];
function gearRuleKey(value) {
  return String(value ?? '').split(/[（(]/u)[0].trim();
}
function applyAncestryTraining(value, weapons, protection) {
  const race = gearRuleKey(value);
  const subrace = gearRuleKey(String(value ?? '').match(/^[^（(]*[（(](.*)[）)]$/u)?.[1]);
  const tags = new Set([race,subrace]);
  const has = (...names) => names.some(name => tags.has(name));
  if (has('半精灵','半高精灵','半木精灵','半卓尔') || (race === '人类' && (!subrace || subrace === '标准人类')) || has('标准人类')) {
    militiaWeapons.forEach(name=>weapons.add(name));
    ['轻甲','盾牌'].forEach(name=>protection.add(name));
  }
  if (has('高精灵','木精灵') || (race === '精灵' && !subrace)) elvenWeapons.forEach(name=>weapons.add(name));
  if (has('卓尔','席德瑞恩卓尔','罗丝誓约卓尔')) ['细剑','短剑','手弩'].forEach(name=>weapons.add(name));
  if (has('矮人','盾矮人','黄金矮人','灰矮人')) ['战斧','手斧','轻锤','战锤'].forEach(name=>weapons.add(name));
  if (has('盾矮人')) mediumProtection.forEach(name=>protection.add(name));
  if (race === '吉斯洋基人' && (!subrace || subrace === '吉斯洋基人')) {
    ['短剑','长剑','巨剑'].forEach(name=>weapons.add(name));
    mediumProtection.forEach(name=>protection.add(name));
  }
  if (race === '吉夫河马人') weapons.add('火器');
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
  const armored = ['力量','敏捷'].includes(ability) && armorTrainingState(actor).untrained.length > 0;
  const advantage = mode === '优势' || stealth > 0;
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
  const value = dexterity+alert+(hasActorTrait(actor,'trait_battle_scarred') ? 2 : 0);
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

// Names, build summaries and action copy from docs/act1-playable-assets-v1-copy.md.
const act1AssetCopy = {
  mobile_camp: {
    name:'机动营地与重装驮骡', type:'营地续航', location:'第一幕非敌对地表/荒野营地',
    summary:'一匹训练有素的剑湾重装驮骡，鞍袋里备齐防潮行军帐、铸铁炊锅与压缩干柴，只要脚下是能扎营的荒野平地，就能撑起一口热饭热汤的稳妥营地。',
  },
  alchemy_case: {
    name:'便携炼金箱与秘传手札', type:'炼金续航', location:'随身携带（安全休整处展开）',
    summary:'一只包铜防震的便携炼金箱，内藏微型冷凝管、精准量勺与一本写满剑湾草药批注的旧手札，行军间隙也能把沿途菌草熬出更高成色。',
  },
  zhent_channel: {
    name:'散塔林走私密函与黑市军火渠', type:'黑市军火与暗路', location:'渥金的休眠地地下库 / 晋升之路 / 地精营地商路',
    summary:'一封盖着黑羽暗蜡、附带两枚独立编号铅牌的散塔林走私密函。在剑湾灰色商路上，这两枚铅牌比贵族徽章管用得多——前提是你别坏了黑羽的规矩。',
    button:'出示走私密函',
    request:'我亮出盖着黑羽暗蜡的散塔林走私密函，压低声音试探眼前的接头人或管事：看看凭这枚铅牌，此刻能否免盘查调取一批黑市硬货。',
  },
  weave_meter: {
    name:'便携魔网仪与秘法学派契约', type:'施法与探索', location:'随身携带（非战斗校准）',
    summary:'一枚巴掌大小的黄铜叠环星盘，内侧刻着深水城与烛堡外围学派的共鸣契纹，能在战隙间稳住丝丝魔网余韵，也能帮你拆解古代符文机关。',
  },
  safehouse_ledger: {
    name:'剑湾暗桩名册与密探暗号', type:'情报先机', location:'第一幕六个有暗桩的大区',
    summary:'一本缝在油布封皮里的密写小册，记着剑湾各地落脚暗记、哨兵换岗口令与几处肯拿实话换银币的隐秘眼线。',
    button:'查阅本区暗桩',
    request:'我找了处避人耳目的角落翻开剑湾暗桩名册，核对当前大区的落脚暗记与接头暗号，试着联系附近眼线打探这一带的巡逻空档、侧路入口或外围敌情。',
  },
  veteran_contacts: {
    name:'老兵雇佣手令与护卫人脉', type:'硬仗援军', location:'有外部道路可达的第一幕地表',
    summary:'一枚刻着剑湾退伍老兵同袍暗记的铜制雇佣手令，附一支尖啸骨哨。只要你身处马蹄与双脚赶得到的路上，哨响之处便有可靠老兵来替你顶上一阵。',
    button:'吹哨呼叫老兵',
    request:'我先确认周边并非密闭绝境且留有通往外路的通道，随后吹响骨哨并亮出老兵雇佣手令，试着呼叫附近待命的剑湾老兵或游侠斥候前来策应或掩护断后。',
  },
};


const act1Effects = {
  mobile_camp:'安全地表长休耗 20 补给，主角和随队同伴的临时生命在原值与 4 点之间取高。',
  alchemy_case:'首次成功炼制时，按原配方成本多出一份。成功长休后恢复。',
  zhent_channel:'第一幕可在已接通的门路调货 2 次，每次自选一件现有货品。长休不刷新。',
  weave_meter:'每个休整周期可在战斗外补回 1 个已消耗的一环法术位。队里无人拥有一环法术位时，可改领侦测魔法卷轴。成功长休后恢复。',
  safehouse_ledger:'在六个有暗桩的区域，主动确认后每区可领一次行动线索，并随楼层留档。长休不刷新。',
  veteran_contacts:'第一幕可呼援 2 次，每场至多一次。对方确认能赶到时，加入当前遭遇。长休不刷新。',
};
const act1Assets = Object.fromEntries(Object.entries(act1AssetCopy).map(([id,copy]) => [id,{...copy,detail:act1Effects[id]}]));

// Exact aliases for the trial. A broad area name never qualifies a specific campsite or contact point.
const act1SurfaceCamps = new Set(['林间河畔营火旁','翠绿林地外围营地','荒野·翠绿林地外围营地','残骸南侧浅滩',
  '坠毁海滩外围','染疫村落安全处','染疫村落外围营地','晋升之路安全营地','山地隘口安全营地']);
const act1SurfaceRestricted = /幽暗地域|复仇之炉|地底|地下|洞穴|地牢|内殿|星界|异界|螺壳舰内部|敌对据点|密闭/;
const act1ZhentPoints = new Set(['散塔林藏身处','散塔林会藏身处','散塔林暗库','布雷姆摊位','渥金的休眠地地下库',
  '晋升之路散塔林接头处','晋升之路豺狼人伏击洞穴','地精营地商路','破碎圣所商路','罗阿·月光摊位']);
const act1VeteranPoints = new Set(['林间河畔营火旁','残骸南侧浅滩','坠毁海滩外围','翠绿林地门前','林地大门外',
  '染疫村落外围','晋升之路','晋升之路溪畔','渥金的休眠地外围','渥金火场外','地精营地外围','山地隘口','山地隘口安全营地']);
const act1Clues = {
  grove: { aliases:['荒野·翠绿林地外围营地','翠绿林地','翠绿林地外围','林间河畔营火旁'],
    title:'翠绿林地', clue:'林地外围有沿河的小路，可以避开入口的人群。若要找侧路，石门附近先留意巡逻交接时的视线盲点。',
    action:'我沿河滩走到能看见林地守望的位置，先观察哪一段可以绕开大门。' },
  village: { aliases:['染疫村落','荒野·染疫村落','染疫村落外围','染疫村落与茶室','日光湿地','日照湿地','河边茶室','埃塞尔婶婶茶室'],
    title:'染疫村落与茶室', clue:'村口屋顶能俯瞰主街，先从侧墙观察地精弓手。想查地下通道，可绕开正门查看井口和药房的破墙。',
    action:'我绕到村外侧墙，先沿墙观察能接近哪栋屋子。' },
  goblin: { aliases:['地精营地','荒野·地精营地','地精营地外围','地精营地外院','破碎圣所','破碎圣所商路'],
    title:'地精营地', clue:'外院换岗时可先观察破碎圣所的塌墙或横梁。接近前留意战鼓和看守，避免让一处警报惊动整个外院。',
    action:'我在外院找遮挡处盯住换岗，再沿塌墙观察能否避开主入口与战鼓。' },
  road: { aliases:['晋升之路','荒野·晋升之路','晋升之路溪畔','渥金火场外','渥金的休眠地','渥金的休眠地外围','渥金的休眠地地下库','渥金休眠地与晋升之路'],
    title:'渥金休眠地与晋升之路', clue:'沿河谷靠近时留意能俯瞰车辙的豺狼人伏击高点。若要进入火场，从外围查看破窗和二楼可达处。',
    action:'我避开车辙沿溪靠近，先观察河谷高处；若看得见旅店，再查外围能否从窗边接近。' },
  underdark: { aliases:['幽暗地域','幽暗地域与复仇之炉','幽暗地域·蕈人栖息地','蕈人栖息地','黑檀湖','复仇之炉'],
    title:'幽暗地域与复仇之炉', clue:'蕈人栖息地一侧可先寻找有行人往来的落脚处，避开成片发光的陌生菌群。若要搭黑檀湖渡船，先远远观察渡口暗哨怎样查问过路人。',
    action:'我绕开发光菌群，先找向蕈人栖息地走过的足迹，再观察渡口暗哨。' },
  pass: { aliases:['山地隘口','山隘','山地隘口与养育间','山地隘口安全营地','瑰晨修道院','瑰晨修道院外围','养育间外围'],
    title:'山地隘口与养育间', clue:'山道高处适合伏击，进隘口前先查看高坡和不死牧羊人出没路段。修道院外围可先观察屋顶与破窗，找开阔入口以外的路线。',
    action:'我先登能看清山道的低坡，留在遮挡后观察，再从外侧勘查修道院的破窗。' },
};

const act1StockIds = ['it_smoke_bomb','it_greater_healing_potion','it_invis_potion','it_elixir_fire_res','it_arrows_fire'];
const act1WeaveScroll = 'it_scroll_detect_magic';
const act1OpportunityKey = '试用资产机会';
const act1ZhentRelationKey = '散塔林关系';
const act1StoryIds = ['zhent_channel','safehouse_ledger','veteran_contacts'];
const act1FirstSlots = ['一环','契约法术位（一环）'];
const act1Record = asset => asset?.试用记录 ?? { 累计:0, 休整后已用:false, 已获线索:{} };
const act1SceneKey = scene => JSON.stringify([scene.章节,scene.当前区域,scene.当前地点,scene.经过天数]);

function act1OpeningAsset(id) {
  const item = Object.hasOwn(act1Assets,id) && act1Assets[id];
  return item ? { 名称:item.name, 类型:item.type, 所在地:item.location, 状态:'可用', 备注:item.detail, 试用ID:id } : null;
}

function currentAct1Asset(state) {
  return state.主角?.资产?.find(item => item.试用ID && Object.hasOwn(act1Assets,item.试用ID));
}

function act1UpdateAsset(state, asset, patch) {
  return { ...state,主角:{ ...state.主角,资产:state.主角.资产.map(item =>
    item === asset ? { ...item,试用记录:{ ...act1Record(asset),...patch } } : item) } };
}

function act1ClueAt(scene) {
  return Object.entries(act1Clues).find(([,item]) => item.aliases.includes(scene.当前地点)) ??
    Object.entries(act1Clues).find(([,item]) => item.aliases.includes(scene.当前区域));
}

function act1KnownRoute(state, region) {
  const scene = state.世界与场景;
  return scene.章节 === '第一幕' && !state.当前遭遇?.战斗中 &&
    act1ClueAt(scene)?.[0] === region;
}

function act1SlotChoices(state, rules) {
  const members = [['player',state.主角], ...Object.entries(state.同伴档案 ?? {})
    .filter(([,actor]) => actor.位置 === '在队').map(([name,actor]) => ['companion:' + name,actor])];
  return members.flatMap(([id,actor]) => {
    const limits = spellSlotLimits(actor.职业等级 ?? {},rules);
    return act1FirstSlots.filter(slot => limits[slot] > 0).map(slot => ({
      id, actor, slot, max:Math.min(limits[slot],actor.法术位?.[slot]?.上限 ?? 0),
      label:(id === 'player' ? actor.姓名 : id.slice(10)) + ' · ' + slot,
    }));
  });
}

function act1AssetStatus(state, rules) {
  const asset = currentAct1Asset(state);
  if (!asset) return null;
  const scene = state.世界与场景;
  const encounter = state.当前遭遇;
  const decisions = state.任务与剧情标记?.关键抉择 ?? {};
  const id = asset.试用ID;
  const record = act1Record(asset);
  const result = { id, asset, record, ready:false, reason:'', confirmed:false };
  const stop = reason => ({ ...result,reason });
  if (scene.章节 !== '第一幕') return stop('第一幕开放。');
  const fighting = encounter?.战斗中;
  const underground = act1SurfaceRestricted.test(scene.当前区域 + ' ' + scene.当前地点);
  if (id === 'mobile_camp') {
    if (fighting) return stop('战斗中无法使用机动营地。');
    if (underground || !act1SurfaceCamps.has(scene.当前地点) || decisions.当前营地安全 === '受阻')
      return stop('当前地点无法展开机动营地。长休按原规则。');
    return { ...result,ready:true,reason:'在营地整备长休时自动生效。' };
  }
  if (id === 'alchemy_case' || id === 'weave_meter') {
    result.remaining = Number(!record.休整后已用);
    if (!result.remaining) return stop('本次休整周期已用，成功长休后恢复。');
    if (fighting) return stop('请先结束战斗。');
    if (id === 'alchemy_case') return { ...result,ready:true,reason:'选有足够材料的配方，首次成功炼制自动多一份。' };
    if (/反魔场|死魔区|魔网严重紊乱/.test(scene.当前地点) || decisions.当前魔网状态 === '无法校准')
      return stop('当前魔网无法校准。');
    const slots = act1SlotChoices(state,rules);
    const depleted = slots.filter(({actor,slot,max}) => actor.法术位?.[slot]?.剩余 < max);
    if (slots.length && !depleted.length) return stop(slots.some(item => !item.max)
      ? '在队施法者的一环法术位档案未就绪。' : '在队施法者的一环法术位均未消耗。');
    return { ...result,ready:true,slots:depleted,fallback:!slots.length };
  }
  if (id === 'zhent_channel') {
    result.remaining = 2 - record.累计;
    if (decisions[act1ZhentRelationKey] === '决裂敌对') {
      result.remaining = 0;
      return stop('已与散塔林会明确决裂，密函已作废。');
    }
    if (!result.remaining) return stop('第一幕两次调货已用完。');
    if (fighting || !act1ZhentPoints.has(scene.当前地点)) return stop('需在散塔林接头点、战斗外，且对方愿意接头。');
  } else if (id === 'safehouse_ledger') {
    const clue = act1ClueAt(scene);
    if (!clue) return stop('当前区域没有已布置的暗桩线索。');
    const [region, info] = clue;
    result.region = region;
    result.remaining = Number(!record.已获线索[region]);
    if (!result.remaining) return stop(info.title + '线索已领取，可在下方回看。');
    if (fighting) return stop('请先结束战斗，再询问暗桩。');
  } else {
    result.remaining = 2 - record.累计;
    if (!result.remaining) return stop('第一幕两次呼援已用完。');
    if (underground || !act1VeteranPoints.has(scene.当前地点)) return stop('当地没有可赶到的老兵接应点。');
    if (!fighting || encounter.回合数 < 1 || !encounter.参战单位.some(unit => unit.阵营 === '敌对' && unit.生命值.当前 > 0))
      return stop('要有已经开始的遭遇及仍在场的对手。');
    if (encounter.本遭遇援军) return stop('本遭遇已经用过老兵援军。');
  }
  return { ...result,ready:true,confirmed:decisions[act1OpportunityKey] === act1Opportunity(id,scene) };
}

function act1CampCost(state) {
  return currentAct1Asset(state)?.试用ID === 'mobile_camp' && act1AssetStatus(state).ready ? 20 : 40;
}

function act1ResetRest(state) {
  const asset = currentAct1Asset(state);
  return act1Record(asset).休整后已用 ? act1UpdateAsset(state,asset,{休整后已用:false}) : state;
}

function act1AlchemyBonus(state, recipe, recipes = []) {
  return currentAct1Asset(state)?.试用ID === 'alchemy_case' && recipes.includes(recipe) &&
    act1AssetStatus(state).ready ? 1 : 0;
}

function act1AlchemyBlocked(state) {
  return currentAct1Asset(state)?.试用ID === 'alchemy_case' &&
    (state.世界与场景.章节 === '序章' || state.当前遭遇?.战斗中);
}

function act1SpendAlchemy(state) {
  return act1UpdateAsset(state,currentAct1Asset(state),{休整后已用:true});
}

function act1Opportunity(id, scene) {
  return id + ' ' + act1SceneKey(scene);
}

function act1Request(id) {
  return '【资产请求：' + id + '】' + act1Assets[id].request;
}

function act1RequestedId(message) {
  const id = /^【资产请求：([a-z_]+)】/.exec(message ?? '')?.[1];
  return act1StoryIds.includes(id) ? id : null;
}

function act1RulesPrompt(state, message) {
  const id = currentAct1Asset(state)?.试用ID;
  if (!id || state.世界与场景.章节 !== '第一幕') return '';
  if (id === 'mobile_camp' || id === 'alchemy_case' || id === 'weave_meter')
    return '试用资产的数值由玩家在状态栏结算。若玩家只以文字提出试用效果，引导点相应按钮。状态栏休整、炼制及魔网仪已结算的效果只承接叙述，勿重复扣补给、加产物、补法术位或发卷轴。';
  const status = act1AssetStatus(state);
  const rules = '调货、线索与援军由玩家在状态栏确认并结算。只承接已落档的结果，勿替玩家领货、交付暗桩线索或创建资产援军。老兵以当前遭遇中登记的友军处理，结束后离场。仅当散塔林会已在事件中和玩家明确翻脸，才写关键抉择“散塔林关系”为“决裂敌对”，一般拒绝与疑虑不算。暗桩线索只提供可探索的机会，不能自动改变结果或揭露后续剧情。';
  if (act1RequestedId(message) !== id || !status.ready) return rules;
  const checks = {
    zhent_channel:'接头人为当前剧情中在场且愿意兑现的联系人，队伍确有接通门路的关系。',
    safehouse_ledger:'玩家确实联系上当地暗桩，且当下可以交接情报。只确认交接机会，线索由状态栏给出。',
    veteran_contacts:'援军确能在本场遭遇内活着赶到、当前有开放路线且愿意协战。',
  };
  return rules + ' 本轮玩家明确询问试用资产。只在当前位置与遭遇保持有效、且满足以下条件时，写入机会：' +
    checks[id] + ' 用 add（已有键用 replace）写入 /任务与剧情标记/关键抉择/' + act1OpportunityKey +
    '，值必须为 ' + JSON.stringify(act1Opportunity(id,state.世界与场景)) + '。否则不写，告诉玩家缺什么。';
}

function reconcileAct1Assets(state, before, firstOpening, playerMessage, stockNames = []) {
  if (!before) return state;
  const openingId = firstOpening && /^【第一幕试用资产】([a-z_]+)$/m.exec(playerMessage ?? '')?.[1];
  const asset = currentAct1Asset(before) ?? act1OpeningAsset(openingId);
  const rows = state.主角.资产 ?? [];
  if (asset || rows.some(row => row.试用ID)) {
    const others = rows.filter(row => !row.试用ID);
    state = { ...state,主角:{ ...state.主角,资产:asset ? [...others,asset] : others } };
  }
  if (asset?.试用ID === 'zhent_channel' && act1RequestedId(playerMessage) === 'zhent_channel') {
    const current = state.主角.关键物品;
    const previous = before.主角.关键物品;
    const stock = new Set(stockNames);
    if (current.some(item => stock.has(item.名称))) {
      const available = new Map(stockNames.map(name => [name,
        previous.filter(item => item.名称 === name).reduce((sum,item) => sum+item.数量,0),
      ]));
      const inventory = current.flatMap(item => {
        if (!stock.has(item.名称)) return [item];
        const max = available.get(item.名称);
        const quantity = Math.min(item.数量,max);
        available.set(item.名称,max-quantity);
        return quantity ? [{...item,数量:quantity}] : [];
      });
      state = {...state,主角:{...state.主角,关键物品:inventory}};
    }
  }
  const oldDecisions = before.任务与剧情标记?.关键抉择 ?? {};
  const original = state.任务与剧情标记.关键抉择;
  const { [act1OpportunityKey]: offered,...decisions } = original;
  if (oldDecisions[act1ZhentRelationKey] === '决裂敌对') decisions[act1ZhentRelationKey] = '决裂敌对';
  if (asset && act1StoryIds.includes(asset.试用ID)) {
    const id = asset.试用ID;
    const opportunity = act1Opportunity(id,state.世界与场景);
    const stays = opportunity === act1Opportunity(id,before.世界与场景) &&
      (id !== 'veteran_contacts' || (before.当前遭遇?.战斗中 && state.当前遭遇?.战斗中 &&
        state.当前遭遇.回合数 >= before.当前遭遇.回合数));
    if (stays && act1AssetStatus(state).ready &&
      (oldDecisions[act1OpportunityKey] === opportunity || (offered === opportunity && act1RequestedId(playerMessage) === id)))
      decisions[act1OpportunityKey] = opportunity;
  }
  if (offered !== decisions[act1OpportunityKey] || original[act1ZhentRelationKey] !== decisions[act1ZhentRelationKey])
    state = { ...state,任务与剧情标记:{...state.任务与剧情标记,关键抉择:decisions} };

  const encounter = state.当前遭遇;
  const prior = before.当前遭遇;
  const sameFight = prior?.战斗中 && encounter?.战斗中 && encounter.回合数 >= prior.回合数;
  const priorId = sameFight ? prior.本遭遇援军 : undefined;
  if (encounter && (prior?.本遭遇援军 || encounter.本遭遇援军 ||
      encounter.参战单位.some(unit => unit.来源资产实例))) {
    const previousUnit = priorId && prior.参战单位.find(unit => unit.来源资产实例 === priorId);
    const seen = new Set();
    const units = encounter.参战单位.flatMap(unit => {
      if (previousUnit && before.世界与场景.当前区域 === state.世界与场景.当前区域 &&
          unit.名称 === previousUnit.名称 && !seen.has(unit.名称)) {
        seen.add(unit.名称);
        return [{ ...unit,阵营:'友军',来源资产实例:priorId }];
      }
      if (unit.来源资产实例 || /^剑湾护卫老兵 #[12]$/.test(unit.名称)) return [];
      return [unit];
    });
    const { 本遭遇援军: modelId,...rest } = encounter;
    state = { ...state,当前遭遇:{ ...rest,参战单位:units,...(priorId && {本遭遇援军:priorId}) } };
  }
  return state;
}

function act1GrantItem(state,id,gear) {
  const item = gear.find(row => row.id === id);
  if (!item) throw new Error('当前目录里没有这件货品。');
  const inventory = state.主角.关键物品;
  const index = inventory.findIndex(row => row.名称 === item.name);
  const next = index < 0 ? [...inventory,{名称:item.name,数量:1,备注:item.summary}] :
    inventory.map((row,i) => i === index ? { ...row,数量:row.数量+1 } : row);
  return { ...state,主角:{ ...state.主角,关键物品:next } };
}

function applyAct1Asset(state, id, choice, rules, gear, roll) {
  const status = act1AssetStatus(state,rules);
  if (!status || status.id !== id || !status.ready) throw new Error(status?.reason || '当前资产不可用。');
  const {asset,record} = status;
  if (id === 'weave_meter') {
    if (status.fallback && choice === act1WeaveScroll)
      return act1GrantItem(act1UpdateAsset(state,asset,{休整后已用:true}),choice,gear);
    const entry = status.slots?.find(item => choice === item.id + ':' + item.slot);
    if (!entry) throw new Error('请选择实际消耗过一环法术位的在队角色。');
    const next = act1UpdateAsset(state,asset,{休整后已用:true});
    const current = entry.id === 'player' ? next.主角 : entry.actor;
    const actor = { ...current,法术位:{ ...current.法术位,[entry.slot]:{
      ...current.法术位[entry.slot],剩余:current.法术位[entry.slot].剩余+1,
    } } };
    return entry.id === 'player' ? { ...next,主角:actor } :
      { ...next,同伴档案:{ ...next.同伴档案,[entry.id.slice(10)]:actor } };
  }
  if (!act1StoryIds.includes(id) || !status.confirmed) throw new Error('当前场景需要先取得剧情确认。');
  let next;
  if (id === 'zhent_channel') {
    if (!act1StockIds.includes(choice)) throw new Error('请选择目录中的一件可调货品。');
    next = act1GrantItem(act1UpdateAsset(state,asset,{累计:record.累计+1}),choice,gear);
  } else if (id === 'safehouse_ledger') {
    const {region} = status;
    const {title,clue,action} = act1Clues[region];
    next = act1UpdateAsset(state,asset,{已获线索:{...record.已获线索,[region]:{区域:title,情报:clue,行动:action}}});
  } else {
    const instance = 'act1-veteran-' + (record.累计+1);
    next = act1UpdateAsset(state,asset,{累计:record.累计+1});
    const unit = { 名称:'剑湾护卫老兵 #' + (record.累计+1),阵营:'友军',生命值:{当前:18,最大:18,临时:0},
      护甲等级:15,先攻:roll(20)+1,状态与专注:'正常',备注:'长剑配盾顶线或掩护断后，脱战即离开，不占常驻同伴位。',
      来源资产实例:instance };
    next.当前遭遇 = { ...state.当前遭遇,本遭遇援军:instance,参战单位:[...state.当前遭遇.参战单位,unit] };
  }
  const { [act1OpportunityKey]: settled, ...decisions } = next.任务与剧情标记.关键抉择;
  return { ...next,任务与剧情标记:{ ...next.任务与剧情标记,关键抉择:decisions } };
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
  return openingArmorClass(Object.keys(actor.职业等级 ?? {})[0],actor.六维属性 ?? {},[...new Set(entries.filter(item=>!item.narrativeGear).map(item => item.id))]);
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

let act1MapPlaces = {};
let act1MapRoutes = {};
let act1MapLayers = {};

function configureAct1Map(copy) {
  act1MapLayers = Object.fromEntries(copy.layers.map(layer => [layer.id,layer]));
  act1MapPlaces = Object.fromEntries(copy.nodes.map(node => [node.id,node]));
  act1MapRoutes = Object.fromEntries(copy.nodes.flatMap(node =>
    node.neighbors.filter(edge => act1MapLayers[node.layer].act === act1MapLayers[act1MapPlaces[edge.to].layer].act)
      .map(edge => [node.id+'___'+edge.to,{ ...edge,from:node.id }])));
}

function displayMapLocation(value) {
  if (typeof value !== 'string') return value;
  return value.replace(/\s*(?:（([a-z0-9_]+)）|\(([a-z0-9_]+)\))\s*$/u,
    (suffix,full,ascii) => Object.hasOwn(act1MapPlaces,full ?? ascii) ? '' : suffix);
}

function act1PlaceId(scene) {
  if (!scene) return;
  const nodes = Object.values(act1MapPlaces).filter(node => act1MapLayers[node.layer].act === scene.章节);
  const match = name => nodes.find(node => node.aliases.includes(displayMapLocation(name)?.trim()));
  return (match(scene.当前地点) ?? match(scene.当前区域))?.id;
}

function campaignMap(state) {
  const scene = state.世界与场景;
  const current = act1PlaceId(scene);
  const stored = state.旅途地图 ?? { 地点:{},路线:{} };
  const previousName = current && stored.地点[current]?.名称;
  return { current,地点:current ? { ...stored.地点,[current]:{ 状态:'到访',
    名称:displayMapLocation(previousName || scene.当前地点) } } : stored.地点,路线:stored.路线 };
}

function mapTravelChoices(state) {
  const map = campaignMap(state);
  return Object.entries(act1MapRoutes).flatMap(([id,route]) => {
    if (route.from !== map.current || !map.地点[route.to]) return [];
    const availability = map.路线[id] ?? '未确认';
    return [{ ...route,id,availability,ready:availability === '可通行' && !state.当前遭遇?.战斗中 }];
  });
}

const disclosureAliases = node => node.aliases.filter(alias => !['幽暗地域','溪畔','风车','收费站','控制室','主舱'].includes(alias));

function disclosedPlaceName(node,reply) {
  const longer = Object.values(act1MapPlaces).filter(other=>other.id !== node.id)
    .flatMap(disclosureAliases).filter(alias=>reply.includes(alias));
  return disclosureAliases(node).filter(alias=>{
    let remaining = reply;
    for (const other of longer) if (other !== alias && other.includes(alias)) remaining = remaining.replaceAll(other,' ');
    return remaining.includes(alias);
  }).sort((a,b) => b.length-a.length)[0];
}

const mapArrival = /抵达|抵至|到达|到了|来到|走到|登上|踏上|踏入|进入|站在|站上|脚下就是/u;
const mapPassage = /可通行|畅通|放行|走得通|能(?:够)?(?:走|通|穿过|过去)|可以(?:沿|走|通|过去|穿过)|(?:阶梯|小路|通道|栈桥|廊道|走廊|坡道|道路|石径).*通(?:向|往)|穿过|越过/u;
const mapBlocked = /封[锁死闭住]|堵[住死塞]|挡住|阻断|坍塌|坍方|无路可走|过不去|不可通行|不能(?:通过|过去|走)|不让(?:过去|通行)|无法(?:通过|前进|抵达|登上|进入)|未能(?:通过|抵达|走完|进入)|(?:路|前方|前路)有阻/u;
const mapAnticipated = /尚未|还没|仍未|未到|未抵|差点|试(?:图|着)|准备|打算|计划|若|只要|也许|听说|可能|远远|遥望|本可|就能|即将|快要|将要|想要|(?:没有|无法|不能|不会)(?:抵达|到达|走到|登上|踏上|进入|通过)/u;
const mapMovement = /走|前往|上路|前进|出发|踏|穿|跨|登|爬|进|向|跟上|抵达|移动|攀|探索/u;
const mapClauses = text => text.split(/[。！？!?；;\n]+/u).map(line=>line.trim()).filter(Boolean);
const plainMapEvidence = text => text.normalize('NFKC').replace(/[\p{P}\p{Z}\s]/gu,'');

function matchesMapEvidence(line,evidence) {
  const body = plainMapEvidence(line);
  const excerpt = plainMapEvidence(evidence);
  if (excerpt.length < 4) return false;
  if (body.includes(excerpt)) return true;
  // Minor omissions may skip a pronoun or connective, within one short span.
  for (let start=body.indexOf(excerpt[0]);start>=0;start=body.indexOf(excerpt[0],start+1)) {
    let cursor = start+1, matched = 1;
    for (;matched<excerpt.length;matched++) {
      const next = body.indexOf(excerpt[matched],cursor);
      if (next < 0 || next-cursor > 3 || next-start >= excerpt.length+5) break;
      cursor = next+1;
    }
    if (matched === excerpt.length) return true;
  }
  return false;
}

function mapArrivalEvidence(node,reply,evidence,message) {
  if (!mapMovement.test(message ?? '') || /(?:不|别|不要|先不)(?:上路|前往|前进|出发|走|进|踏上)|(?:原地|留在).*(?:等待|不动)/u.test(message)) return false;
  const clauses = mapClauses(reply);
  if (clauses.some(line=>mapBlocked.test(line))) return false;
  return clauses.some(line=>disclosedPlaceName(node,line) && mapArrival.test(line) &&
    !mapAnticipated.test(line) && (!evidence || matchesMapEvidence(line,evidence)));
}

function applyMapEvent(state,event,reply,before = state,requested) {
  const map = campaignMap(state);
  if (event.类型 === '地点已知') {
    const node = Object.hasOwn(act1MapPlaces,event.地点) && act1MapPlaces[event.地点];
    if (!node || act1MapLayers[node.layer].act !== state.世界与场景.章节 || map.地点[event.地点]) return state;
    const name = disclosedPlaceName(node,reply);
    if (!name) return state;
    map.地点 = { ...map.地点,[event.地点]:{ 状态:'已知',名称:name } };
  } else {
    const route = Object.hasOwn(act1MapRoutes,event.路线) && act1MapRoutes[event.路线];
    if (!route || !map.地点[route.from] || !map.地点[route.to]) return state;
    const origin = campaignMap(before).current;
    const from = act1MapPlaces[route.from], to = act1MapPlaces[route.to];
    const clauses = mapClauses(reply);
    const namesRoute = line => {
      const destination = disclosedPlaceName(to,line);
      if (!destination) return false;
      if (route.from === origin) return true;
      const source = disclosedPlaceName(from,line);
      return source && line.indexOf(source) < line.lastIndexOf(destination) && /从|由|自|通往|通向/u.test(line);
    };
    const namedOrCurrent = line => namesRoute(line) || requested === event.路线 ||
      (route.from === origin && mapTravelChoices(state).length === 1);
    const blocked = clauses.some(line=>mapBlocked.test(line) && namedOrCurrent(line));
    const proven = clauses.some(line=>matchesMapEvidence(line,event.依据) &&
      (event.通行 === '可通行' ? namesRoute(line) && mapPassage.test(line) && !mapAnticipated.test(line) && !blocked :
        namedOrCurrent(line) && (event.通行 === '封锁' ? mapBlocked.test(line) : /未确认|不清楚|看不清|尚未探明/u.test(line))));
    if (!proven) return state;
    map.路线 = { ...map.路线,[event.路线]:event.通行 };
  }
  return { ...state,旅途地图:{ 地点:map.地点,路线:map.路线 } };
}

function mapProtocol() {
  const places = Object.values(act1MapPlaces).map(node => node.id+'='+node.name+'（'+node.worldbookId+'）').join('、');
  return places + '\n路线 ID 使用 起点ID___终点ID，限以下方向：' + Object.keys(act1MapRoutes).join('、');
}

configureAct1Map({"schemaVersion":1,"layers":[{"id":"prologue","title":"序章 · 燃烧的螺壳舰","shortTitle":"螺壳舰","subtitle":"阿弗纳斯上空突围动线","act":"序章"},{"id":"act1_surface","title":"第一幕 · 剑湾地表","shortTitle":"剑湾地表","subtitle":"荒野、林地、商道与山隘","act":"第一幕"},{"id":"act1_underdark","title":"第一幕 · 幽暗地域","shortTitle":"幽暗地域","subtitle":"地底菌林、黑檀湖与古熔炉","act":"第一幕"}],"nodes":[{"id":"pro_pod","layer":"prologue","name":"夺心魔孵化舱","worldbookId":"WB-LOC-PROLOGUE","aliases":["夺心魔孵化舱","孵化舱","阿弗纳斯·燃烧的螺壳舰"],"x":16,"y":64,"neighbors":[{"to":"pro_balcony","travelTime":"片刻攀行","crossLayer":false,"openCondition":"挣脱孵化舱苏醒后即可沿舱壁坡道登上高台。"}],"heardHint":"船体剧烈震颤，焦烟与暗紫微光从破裂的肉质舱壁间不断涌入。","visitedSummary":"布满紫色脉络的破损舱室，你刚刚从中挣脱跌落。","travelAction":"我折返查看夺心魔孵化舱四周，确认是否还有遗漏的物品或脱险线索。"},{"id":"pro_balcony","layer":"prologue","name":"孵化舱高台","worldbookId":"WB-LOC-PROLOGUE","aliases":["孵化舱高台","孵化舱上层高台","手术高台","螺壳舰高台"],"x":38,"y":36,"neighbors":[{"to":"pro_pod","travelTime":"片刻下行","crossLayer":false,"openCondition":"沿坡道原路返回孵化舱底层。"},{"to":"pro_deck","travelTime":"急行片刻","crossLayer":false,"openCondition":"穿过高台尽头撕裂的舱门即可踏上外舷甲板。"}],"heardHint":"上方血肉斜坡通往一处高台，隐约传来细碎而奇异的震动与低语。","visitedSummary":"俯瞰孵化舱的血肉手术台，尽头豁口直通翻涌烈焰的船外。","travelAction":"我沿着倾斜的肉质坡道登上孵化舱高台，先留神查看高台上的动静。"},{"id":"pro_deck","layer":"prologue","name":"螺壳舰外舷甲板","worldbookId":"WB-LOC-PROLOGUE","aliases":["螺壳舰外舷甲板","外舷甲板","外甲板","船体外甲板"],"x":62,"y":58,"neighbors":[{"to":"pro_balcony","travelTime":"急行片刻","crossLayer":false,"openCondition":"退回高台内舱。"},{"to":"pro_helm","travelTime":"急行片刻","crossLayer":false,"openCondition":"摆脱或击退外甲板魔鬼阻截后，穿过前舱破口即可冲向主舱与舵室。"}],"heardHint":"热浪与硫磺气息从前方破口倒灌而来，烈焰映红了整片天穹。","visitedSummary":"在炼狱火海上空疾坠的外露骨甲，飞龙烈焰与登船魔鬼随时逼近。","travelAction":"我压低身形穿过破口踏上螺壳舰外舷甲板，一边戒备空中烈焰一边寻找前舱通道。"},{"id":"pro_helm","layer":"prologue","name":"螺壳舰主舱与舵室","worldbookId":"WB-LOC-PROLOGUE","aliases":["螺壳舰主舱与舵室","主舱","控制室","舵室","螺壳舰舵室","神经应答器"],"x":84,"y":34,"neighbors":[{"to":"pro_deck","travelTime":"急行片刻","crossLayer":false,"openCondition":"可暂退外甲板重整。"},{"to":"a1_beach","travelTime":"位面跃迁坠毁（单向切入第一幕）","crossLayer":true,"oneWay":true,"openCondition":"仅在舵室成功接通神经应答器并完成坠毁结算后单向切入剑湾海滩，不可逆向返回序章。"}],"heardHint":"船首方向传来激烈的金铁交鸣与异界低喝，飞船的操控中枢就在前头。","visitedSummary":"通往船首中枢的主舱与舵室，接通神经应答器是逃离炼狱的唯一生路。","travelAction":"我趁势穿过主舱直奔螺壳舰舵室，先看清舱内战局与神经应答器的位置。"},{"id":"a1_beach","layer":"act1_surface","name":"螺壳舰坠毁海滩","worldbookId":"WB-LOC-A1-CRASH","aliases":["荒野·螺壳舰坠毁海滩","螺壳舰坠毁海滩","残骸南侧浅滩","残骸北侧坡道","坠毁海滩","坠毁海滩外围","悬崖路标石","螺壳舰残骸","荒野海滩"],"x":82,"y":84,"neighbors":[{"to":"a1_crypt","travelTime":"约一刻钟步行","crossLayer":false,"openCondition":"沿东侧海岸礁石小路即可抵达古老礼拜堂外墙。"},{"to":"a1_grove","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"向北越过残骸北坡与林间小径，沿大道前行即抵林地门前。"}],"heardHint":"海岸线南侧冒起冲天黑烟，扭曲的异界飞船残骸半埋在浅滩与碎岩之间。","visitedSummary":"螺壳舰坠毁后的焦黑浅滩与北侧荒野林道，散落着幸存者足迹与异界碎片。","travelAction":"我沿着海岸坡道返回螺壳舰坠毁海滩一带，留意沿途残骸与未探明的岔路。"},{"id":"a1_crypt","layer":"act1_surface","name":"阴暗墓穴与古老礼拜堂","worldbookId":"WB-LOC-A1-CRASH","aliases":["阴暗墓穴与古老礼拜堂","阴暗墓穴","古老礼拜堂","礼拜堂遗迹","荒废礼拜堂"],"x":88,"y":60,"neighbors":[{"to":"a1_beach","travelTime":"约一刻钟步行","crossLayer":false,"openCondition":"沿礁石海岸返回浅滩。"},{"to":"a1_grove","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"从礼拜堂北侧土路折入林道即可前往翠绿林地。"}],"heardHint":"海滩东侧悬崖下藏着一座爬满藤蔓的古老石门与破败礼拜堂，隐约有人声晃动。","visitedSummary":"海崖边的风化古礼拜堂与深邃石棺墓穴，常有拾荒盗墓者出没。","travelAction":"我沿东侧礁石小路前往阴暗墓穴与古老礼拜堂，先观察石门与外墙周遭的动静。"},{"id":"a1_grove","layer":"act1_surface","name":"翠绿林地","worldbookId":"WB-LOC-A1-GROVE","aliases":["翠绿林地","荒野·翠绿林地外围营地","林间河畔营火旁","翠绿林地外围","翠绿林地门前","林地大门外","德鲁伊内殿","提夫林营地","西凡纳斯林地"],"x":68,"y":56,"neighbors":[{"to":"a1_beach","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿南侧林道返回坠毁海滩。"},{"to":"a1_crypt","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿东南林间土路前往古老礼拜堂。"},{"to":"a1_village","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"出林地石门沿西行大道跨过溪桥即可抵达村口（途径林间溪洞）。"},{"to":"a1_risen_road","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"由林地北侧林坡绕经河谷涉水可通往晋升之路。"}],"heardHint":"北面山谷中坐落着德鲁伊守望的翠绿林地，眼下挤满了南下避难的提夫林与紧张对峙的哨卫。","visitedSummary":"被高大石门护住的山谷庇护所，内设提夫林难民营地与德鲁伊圣坛内殿。","travelAction":"我收拾行装启程前往翠绿林地，临近石门前先留意周边哨卫与难民动向。"},{"id":"a1_village","layer":"act1_surface","name":"染疫村落","worldbookId":"WB-LOC-A1-GROVE","aliases":["染疫村落","荒野·染疫村落","染疫村落外围","染疫村落安全处","染疫村落外围营地","风车","铁匠地下室","药剂师地下室","低语深渊","染疫村落水井"],"x":48,"y":58,"neighbors":[{"to":"a1_grove","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿东侧石桥大道返回翠绿林地。"},{"to":"a1_swamp","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿村落南侧碎石荒坡下行即入湿地边缘。"},{"to":"a1_goblin","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"穿过村西破损石拱门，沿官道过桥即抵营地外哨。"},{"to":"a1_risen_road","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"向北跃过断桥裂隙或绕溪涉水可登上晋升之路。"},{"to":"ud_selune","travelTime":"跨层下行（低语深渊直降）","crossLayer":true,"openCondition":"须先下入村中水井穿过蜘蛛洞穴，并借助羽落术或安全缓降手段方可活着直降幽暗地域。"}],"heardHint":"林地以西的旧村落早已残破荒废，近来常有成群地精在残垣与风车间游荡埋伏。","visitedSummary":"荒废破败的石砌旧村，包含高耸风车、铁匠铺与药房地下室，村中水井深不见底。","travelAction":"我启程前往染疫村落，进村前先在断墙外围观察屋顶与街口的埋伏。"},{"id":"a1_swamp","layer":"act1_surface","name":"日光湿地与河边茶室","worldbookId":"WB-LOC-A1-SIDES","aliases":["日光湿地与河边茶室","日光湿地","日照湿地","河边茶室","茶室","埃赛尔婶婶茶室","埃塞尔婶婶茶室","沼泽茶室","腐败沼泽"],"x":46,"y":84,"neighbors":[{"to":"a1_village","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿北侧缓坡返回染疫村落。"},{"to":"a1_goblin","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"沿湿地西北泥泞小径绕行荒原通往地精营地外围。"},{"to":"ud_selune","travelTime":"跨层传送（地下蘑菇环）","crossLayer":true,"openCondition":"须深入茶室后方暗道并找到、打通隐藏的地下蘑菇传送环。"}],"heardHint":"村落南边有一片阳光温柔得略显怪异的湿地水洼，据说岸边住着一位自称会配偏方的老妇人。","visitedSummary":"表象宁静却暗藏瘴气与陷阱的南部湿地，水畔木屋与沼泽深处藏着不止一桩秘辛。","travelAction":"我沿村南小坡前往日光湿地与河边茶室，一路留神脚下泥沼与四周异样。"},{"id":"a1_goblin","layer":"act1_surface","name":"地精营地与破碎圣所","worldbookId":"WB-LOC-A1-GROVE","aliases":["地精营地与破碎圣所","地精营地","荒野·地精营地","地精营地外围","地精营地外院","破碎圣所","破碎圣所商路","地精兽栏"],"x":22,"y":66,"neighbors":[{"to":"a1_village","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿东侧官道返回染疫村落。"},{"to":"a1_swamp","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"绕经东南荒草坡前往日光湿地。"},{"to":"a1_patrol","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"沿西侧崖下荒路北上接近高架桥路口。"},{"to":"a1_pass","travelTime":"约一个时段山路（边界预警）","crossLayer":false,"openCondition":"可经营地西北峡口直入山地隘口；跨入前须先结清仍为未决的林地与渥金火场局势。"},{"to":"ud_selune","travelTime":"跨层下行（圣所暗道）","crossLayer":true,"openCondition":"须进入破碎圣所深处密室，解开地板月盘机关或强行破锁方可下行至塞伦涅哨站。"}],"heardHint":"西面废墟神殿已被大群地精改作营盘，旗帜下汇聚着崇拜神秘「至上真神」的劫掠者。","visitedSummary":"喧嚣混乱的地精外院与破损神殿内厅，三方领袖与战鼓哨位盘踞其间。","travelAction":"我启程前往地精营地与破碎圣所，在桥头哨卡外先停步探查守卫与地形。"},{"id":"a1_risen_road","layer":"act1_surface","name":"晋升之路","worldbookId":"WB-LOC-A1-GROVE","aliases":["晋升之路","荒野·晋升之路","晋升之路溪畔","晋升之路安全营地","晋升之路散塔林接头处","晋升之路豺狼人伏击洞穴","溪畔","收费站"],"x":58,"y":32,"neighbors":[{"to":"a1_village","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"向南折返跨溪回到染疫村落。"},{"to":"a1_grove","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"沿东南溪谷小径返回翠绿林地外围。"},{"to":"a1_waukeen","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿北岸商道向西上坡即达旅店外围。"}],"heardHint":"北面的剑湾主商道近来极不安生，有逃散商旅传言溪畔与山坡洞穴附近屡遭豺狼人伏击。","visitedSummary":"贯通南北的剑湾碎石商道，串联起湍急溪畔、旧收费站与崖边伏击洞窟。","travelAction":"我启程前往晋升之路，沿河谷商道前行时先留意高坡与车辙旁的埋伏迹象。"},{"id":"a1_waukeen","layer":"act1_surface","name":"渥金的休眠地","worldbookId":"WB-LOC-A1-SIDES","aliases":["渥金的休眠地","沃金休眠地","渥金火场","沃金火场","渥金火场外","渥金的休眠地外围","渥金的休眠地地下库","散塔林藏身处","散塔林会藏身处","散塔林暗库","布雷姆摊位"],"x":38,"y":22,"neighbors":[{"to":"a1_risen_road","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿商道向东退回晋升之路。"},{"to":"a1_patrol","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"顺商道继续向西行进即望见高架石桥。"},{"to":"ud_selune","travelTime":"跨层下行（地下货梯）","crossLayer":true,"openCondition":"须先进入马厩地下的散塔林藏身处，识破幻象石墙并解锁隐藏货梯方可下行。"}],"heardHint":"晋升之路西端有一座商旅常歇脚的驿站旅店，远远望去北面天际似乎飘着不寻常的浓烟。","visitedSummary":"剑湾商路上的石木驿站与马厩庭院，其地下深处另藏着隐蔽的走私暗库。","travelAction":"我沿商道西行前往渥金的休眠地，临近旅店庭院前先看清现场状况与退路。"},{"id":"a1_patrol","layer":"act1_surface","name":"西侧路口与吉斯洋基巡逻点","worldbookId":"WB-LOC-A1-CRECHE","aliases":["西侧路口与吉斯洋基巡逻点","西侧路口","吉斯洋基巡逻点","山隘高架桥","隘口哨桥"],"x":18,"y":36,"neighbors":[{"to":"a1_waukeen","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿东侧商道返回渥金的休眠地。"},{"to":"a1_goblin","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"沿南侧荒原土路前往地精营地外围。"},{"to":"a1_pass","travelTime":"约一个时段山路（边界预警）","crossLayer":false,"openCondition":"通过或绕开高架石桥巡逻队即可进入山地隘口；跨入前须结清仍为未决的林地与渥金火场局势。"}],"heardHint":"渥金以西的高架断桥附近有人目击披挂奇异星界甲胄的战士出没，盘查来往行人。","visitedSummary":"扼守西行山道入口的残破石桥路口，桥下地势开阔、极易暴露在视野之下。","travelAction":"我启程前往西侧路口与吉斯洋基巡逻点，靠近高架桥前先寻高处遮挡观察敌情。"},{"id":"a1_pass","layer":"act1_surface","name":"山地隘口与瑰晨修道院","worldbookId":"WB-LOC-A1-CRECHE","aliases":["山地隘口与瑰晨修道院","山地隘口","山隘","山地隘口安全营地","瑰晨修道院","瑰晨修道院外围","养育间外围","伊雷珂养育间","养育间","伊雷珂","伊莱克"],"x":14,"y":14,"actExitBoundary":"西侧山路通往第一幕陆路出口边界（抵达时先触发第一章阶段收尾与停幕询问）","neighbors":[{"to":"a1_patrol","travelTime":"约一个时段山路","crossLayer":false,"openCondition":"可随时沿东侧山道折返剑湾荒野继续清完第一幕未尽支线。"},{"to":"a1_goblin","travelTime":"约一个时段山路","crossLayer":false,"openCondition":"可经东南峡道折返地精营地外围。"}],"heardHint":"翻过西侧高岭是一条陡峭荒凉的山路，传闻山崖尽头矗立着一座早已倾颓的古老修道院。","visitedSummary":"寒风呼啸的高山峡道与残破的瑰晨修道院建筑群，地底隐约延展着神秘据点，西侧山路直抵第一章出口边界。","travelAction":"我踏上西行山路前往山地隘口与瑰晨修道院，沿途警惕山坡伏击并先勘察修道院外围。"},{"id":"ud_selune","layer":"act1_underdark","name":"塞伦涅哨站与幽暗地域入口","worldbookId":"WB-LOC-A1-DEEP","aliases":["塞伦涅哨站与幽暗地域入口","塞伦涅信徒哨站","塞伦涅哨站","幽暗地域入口","幽暗地域"],"x":24,"y":26,"neighbors":[{"to":"a1_goblin","travelTime":"跨层返回（圣所暗道）","crossLayer":true,"openCondition":"仅当已打通破碎圣所密道时可原路折返地表。"},{"to":"a1_waukeen","travelTime":"跨层返回（散塔林货梯）","crossLayer":true,"openCondition":"仅当已解锁散塔林藏身处隐藏货梯时可乘梯返上地表。"},{"to":"a1_swamp","travelTime":"跨层返回（蘑菇传送环）","crossLayer":true,"openCondition":"仅当已开启茶室地下蘑菇环时可由此折返地表。"},{"to":"ud_myconid","travelTime":"约半个时段穿行","crossLayer":false,"openCondition":"穿过哨站石门北行，穿行发光菌林并规避沿途地底凶兽即可抵达。"},{"to":"ud_tower_lake","travelTime":"约一个时段穿行","crossLayer":false,"openCondition":"沿南侧幽暗岩径与悬崖斜坡下行可通往湖岸与高塔外围。"}],"heardHint":"地表之下隐藏着幽深的地底石廊与废弃的月神旧哨站，是通往幽暗地域的入口之一。","visitedSummary":"残存月光结界的古老塞伦涅哨站，石门之外便是荧光菌丛与凶险莫测的地底世界。","travelAction":"我动身前往塞伦涅哨站与幽暗地域入口，沿途留心石门守望雕像与四周暗影。"},{"id":"ud_myconid","layer":"act1_underdark","name":"蕈人栖息地","worldbookId":"WB-LOC-A1-DEEP","aliases":["蕈人栖息地","幽暗地域·蕈人栖息地","蕈人村落","孢子栖息地"],"x":68,"y":24,"neighbors":[{"to":"ud_selune","travelTime":"约半个时段穿行","crossLayer":false,"openCondition":"沿南侧菌林小径返回塞伦涅哨站。"},{"to":"ud_tower_lake","travelTime":"约半个时段穿行","crossLayer":false,"openCondition":"沿西南岩阶下行通往幽暗地域湖岸与奥法高塔方向。"}],"heardHint":"据说幽暗地域北侧荧光巨菇林深处有一座相对安宁的蕈人聚落，可供过客歇脚交易。","visitedSummary":"发光巨菇环抱的地下避风港，蕈人族群与零星学者行商在此往来。","travelAction":"我绕开躁动的野生菌群启程前往蕈人栖息地，靠近哨岗时保持平和姿态。"},{"id":"ud_tower_lake","layer":"act1_underdark","name":"奥术塔与幽暗地域湖岸","worldbookId":"WB-LOC-A1-DEEP","aliases":["奥术塔与幽暗地域湖岸","奥术塔","奥法高塔","幽暗地域湖岸","黑檀湖","黑檀湖渡口","衰败村落"],"x":34,"y":74,"neighbors":[{"to":"ud_selune","travelTime":"约一个时段穿行","crossLayer":false,"openCondition":"沿北侧岩径返回塞伦涅哨站。"},{"to":"ud_myconid","travelTime":"约半个时段穿行","crossLayer":false,"openCondition":"沿东北菌林高坡返回蕈人栖息地。"},{"to":"ud_grymforge","travelTime":"乘船横渡黑檀湖","crossLayer":false,"openCondition":"须先处理或说服湖岸渡口守卫并登上渡船，方可横渡漆黑暗湖抵达对岸。"}],"heardHint":"幽暗地域南侧濒临漆黑的地下湖泊，湖岸残村停泊着渡船，远方峭壁上矗立着一座被法阵封锁的废塔。","visitedSummary":"静谧凶险的黑檀湖岸渡口与西南峭壁上的废弃奥法高塔，水路可通往地底更深处。","travelAction":"我启程前往奥术塔与幽暗地域湖岸，先在遮蔽处观察渡口哨位与高塔外围法阵。"},{"id":"ud_grymforge","layer":"act1_underdark","name":"复仇之炉与精金熔炉","worldbookId":"WB-LOC-A1-DEEP","aliases":["复仇之炉与精金熔炉","复仇之炉","精金熔炉","精金铸炉","复仇之炉码头","复仇之炉升降机"],"x":78,"y":72,"actExitBoundary":"复仇之炉升降机通往第一幕地底出口边界（抵达时先触发第一章阶段收尾与停幕询问）","neighbors":[{"to":"ud_tower_lake","travelTime":"乘船返航黑檀湖岸","crossLayer":false,"openCondition":"可随时乘渡船返回幽暗地域湖岸继续探索第一幕。"}],"heardHint":"黑檀湖彼岸盘踞着一座古旧阴沉的地下石堡废墟，传闻灰矮人正强迫奴工在塌方深处挖掘。","visitedSummary":"灰矮人驻守的黑曜石古堡遗址与沉睡着熔岩锻炉的精金工坊，升降机直抵第一章出口边界。","travelAction":"我整理行装前往复仇之炉与精金熔炉，靠岸与深入回廊前先留意灰矮人守卫与地形。"}]});

const tadpolePowers = {
  favourable:{ name:'幸运的彼界', type:'检定' },
  tunnel:{ name:'强制隧道', type:'剧情' },
};
const effectEnds = ['DM确认','短休','长休','遭遇结束','第几回合'];
const incapacitatedConditions = new Set(['失能','麻痹','昏迷','震慑','石化','昏睡']);

function activePartyActor(state,id) {
  if (id === '主角') return state.主角;
  const actor = Object.hasOwn(state.同伴档案 ?? {},id) && state.同伴档案[id];
  return actor?.位置 === '在队' ? actor : null;
}

function replacePartyActor(state,id,actor) {
  return id === '主角' ? { ...state,主角:actor } : { ...state,同伴档案:{ ...state.同伴档案,[id]:actor } };
}

function partyInspiration(state) {
  return state.队伍激励 ?? { 点数:0, 已领:{} };
}

function spendInspiration(state,lockId) {
  const pool = partyInspiration(state);
  if (!pool.点数 || pool.上次使用 === lockId) throw new Error('本次检定已用过激励，或队伍激励不足。');
  return { ...state,队伍激励:{ ...pool,点数:pool.点数-1,上次使用:lockId } };
}

function tadpoleProgress(state) {
  const progress = state.主角.灵吸怪蝌蚪;
  const powers = progress.异能 ?? {};
  const gained = progress.样本 ?? {};
  const spent = Object.keys(powers).length;
  const available = Object.keys(gained).length - spent;
  return { ...progress, 异能:powers,样本:gained,已消耗:spent,可用:Math.max(0,available) };
}

function tadpoleUnlockReason(state,id) {
  const info = tadpoleProgress(state);
  if (!Object.hasOwn(tadpolePowers,id)) return '这个异能尚未开放。';
  if (state.世界与场景.章节 !== '第一幕' || !info.梦访指引) return '等梦境访客说明如何利用寄生虫。';
  if (state.当前遭遇?.战斗中) return '先离开战斗。';
  if (info.态度倾向 === '抗拒') return '主角当前选择抗拒寄生虫。';
  if (info.异能[id]) return '已经解锁。';
  if (!info.可用) return '还没有可吸收的样本。';
  return '';
}

function unlockTadpole(state,id) {
  const reason = tadpoleUnlockReason(state,id);
  if (reason) throw new Error(reason);
  const old = state.主角.灵吸怪蝌蚪;
  return replacePartyActor(state,'主角',{ ...state.主角,灵吸怪蝌蚪:{ ...old,已吸收数:old.已吸收数+1,
    异能:{...old.异能,[id]:tadpolePowers[id].type==='检定' ? { 已用目标:[] } : { 休后已用:false } } } });
}

function favourableTargetKey(value) {
  return value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
}

function favourableBonus(state,targetName) {
  const actor = state.主角;
  const progress = actor.灵吸怪蝌蚪;
  const power = progress?.异能?.favourable;
  const target = favourableTargetKey(targetName);
  if (!power || progress.态度倾向 === '抗拒' || !target || power.已用目标.some(name => favourableTargetKey(name) === target)) return 0;
  return 2+Math.floor(((actor.等级 ?? 1)-1)/4);
}

function useFavourableBeginning(state,targetName) {
  const actor = state.主角;
  const progress = actor.灵吸怪蝌蚪;
  const power = progress.异能?.favourable;
  const target = favourableTargetKey(targetName);
  const bonus = favourableBonus(state,target);
  if (!bonus)
    throw new Error('幸运的彼界只对尚未使用过的检定目标生效。');
  return { target,bonus,
    state:replacePartyActor(state,'主角',{ ...actor,灵吸怪蝌蚪:{ ...progress,异能:{ ...progress.异能,
      favourable:{ 已用目标:[...power.已用目标,target] },
    } } }) };
}

function resetActorEffects(actor, long) {
  if (!actor.状况 && !actor.专注 && !(actor.灵吸怪蝌蚪?.异能?.tunnel?.休后已用)) return actor;
  const next = { ...actor,状况:(actor.状况 ?? []).filter(item => item.结束 !== '短休' && !(long && ['长休','遭遇结束','第几回合'].includes(item.结束))),
    专注:long || ['短休','遭遇结束','第几回合'].includes(actor.专注?.结束) ? null : actor.专注 ?? null };
  const progress = next.灵吸怪蝌蚪;
  if (progress?.异能?.tunnel?.休后已用) next.灵吸怪蝌蚪 = {
    ...progress,异能:{ ...progress.异能,tunnel:{ 休后已用:false } },
  };
  return next;
}

function effectAfterTurn(actor,previous,state,before) {
  const afterFight = state.当前遭遇;
  const priorFight = before.当前遭遇;
  const long = state.世界与场景.经过天数 > before.世界与场景.经过天数 &&
    state.世界与场景.短休剩余 === 2 && state.世界与场景.时间段 === '清晨';
  const short = state.世界与场景.短休剩余 < before.世界与场景.短休剩余;
  if (long) return resetActorTraitCharges(resetActorEffects(actor,true));
  if (short) {
    const rested = resetActorEffects(actor,false);
    return rested.状况?.some(item=>item.名称==='锋锐整备') ?
      {...rested,状况:rested.状况.filter(item=>item.名称!=='锋锐整备')} : rested;
  }
  if (!actor.状况 && !actor.专注) return actor;
  const expired = item => (item.名称==='伤势稳定' && actor.生命值?.当前>0) || (item.结束 === '遭遇结束' && priorFight?.战斗中 && !afterFight?.战斗中) ||
    (item.结束 === '第几回合' && (!afterFight?.战斗中 || afterFight.回合数 >= item.回合));
  const effects = (actor.状况 ?? []).filter(item => !expired(item));
  if (afterFight?.战斗中 && actor.状况?.some(item => item.名称 === '加速' && item.来源 === '速度药水' &&
      item.回合 === afterFight.回合数 && expired(item))) {
    effects.push({名称:'昏睡',来源:'速度药水',结束:'第几回合',回合:afterFight.回合数+1,说明:'药效结束，无法行动 1 回合'});
  }
  let concentration = actor.专注;
  if (concentration && (expired(concentration) || actor.生命值?.当前 === 0 || effects.some(item => incapacitatedConditions.has(item.名称)))) concentration = null;
  // An HP delta gives a lower bound. Explicit damage reports handle concurrent healing, temporary HP and multiple blows.
  if (concentration && previous?.专注?.名称 === concentration.名称 && previous.生命值 && actor.生命值) {
    const damaged = Math.max(0,previous.生命值.当前-actor.生命值.当前) +
      Math.max(0,(previous.生命值.临时 ?? 0)-(actor.生命值.临时 ?? 0));
    if (damaged) concentration = { ...concentration,待豁免DC:Math.max(concentration.待豁免DC ?? 0,10,Math.floor(damaged/2)) };
  }
  return { ...actor,状况:effects,专注:concentration ?? null };
}

function applyActorEvent(state,event,before,message,reply) {
  const actor = activePartyActor(state,event.角色);
  if (!actor) return state;
  const old = actor.状况 ?? [];
  if (['微储已用','解毒已用','止血已用','锋锐整备'].includes(event.名称)) return state;
  let next;
  switch (event.类型) {
    case '添加状态': {
      if (event.名称==='受惊' && hasActorTrait(state.主角,'trait_night_owl') &&
          /夜袭|营地遇袭|守夜遇袭|睡梦中.*突袭/.test(event.来源+' '+reply)) return state;
      if (event.名称==='中毒' && hasActorTrait(actor,'trait_iron_stomach') &&
          /劣质|变质|饮酒过量|劣酒/.test(event.来源) && !/下毒|投毒|毒药/.test(event.来源)) return state;
      if (event.结束 === '第几回合' && (!state.当前遭遇?.战斗中 || !event.回合 || event.回合 <= state.当前遭遇.回合数)) return state;
      const {类型,角色,...status} = event;
      next = { ...actor,状况:[...old.filter(item => item.名称 !== event.名称),status] };
      if (incapacitatedConditions.has(status.名称)) next.专注 = null;
      break;
    }
    case '结束状态':
      next = { ...actor,状况:old.filter(item => item.名称 !== event.名称) };
      break;
    case '开始专注': {
      if (actor.生命值?.当前 === 0 || old.some(item => incapacitatedConditions.has(item.名称))) return state;
      if (event.结束 === '第几回合' && (!state.当前遭遇?.战斗中 || !event.回合 || event.回合 <= state.当前遭遇.回合数)) return state;
      const {类型,角色,...focus} = event;
      next = { ...actor,专注:focus };
      break;
    }
    case '结束专注':
      if (!actor.专注 || actor.专注.名称 !== event.名称) return state;
      next = { ...actor,专注:null };
      break;
    case '专注受伤':
      if (!actor.专注 || actor.专注.名称 !== event.名称) return state;
      next = { ...actor,专注:{ ...actor.专注,待豁免DC:Math.max(10,Math.floor(event.伤害/2)) } };
      break;
    case '专注裁定':
      if (!actor.专注 || actor.专注.名称 !== event.名称 || actor.专注.待豁免DC !== event.DC) return state;
      const {待豁免DC,...maintained} = actor.专注;
      next = { ...actor,专注:event.成功 ? maintained : null };
      break;
    case '获得激励': {
      if (/^trait_(story|flaw)_/.test(event.事件)) return resolveTraitStoryReward(state,actor,event,before,reply);
      if (event.事件.startsWith('trait_')) return state;
      if (!actor.背景与特长?.includes(event.背景) && !originInspirationBackground(actor,event.角色,event.背景)) return state;
      const pool = partyInspiration(state);
      if (Object.hasOwn(pool.已领,event.事件) || Object.values(pool.已领).includes(event.行动) || !reply.includes(event.行动)) return state;
      return { ...state,队伍激励:{ ...pool,点数:Math.min(4,pool.点数+1),已领:{ ...pool.已领,[event.事件]:event.行动 } } };
    }
    case '强制隧道': {
      if (event.角色 !== '主角' || !/^【蝌蚪异能：强制隧道】/.test(message ?? '')) return state;
      const progress = before?.主角.灵吸怪蝌蚪;
      if (!progress?.异能?.tunnel || progress.异能.tunnel.休后已用 || progress.态度倾向 === '抗拒') return state;
      next = { ...actor,灵吸怪蝌蚪:{...actor.灵吸怪蝌蚪,异能:{ ...actor.灵吸怪蝌蚪.异能,tunnel:{ 休后已用:true } }} };
      break;
    }
    default: return state;
  }
  return replacePartyActor(state,event.角色,next);
}

const originBackgrounds = { 影心:['侍僧'],阿斯代伦:['骗子'],盖尔:['智者'],莱埃泽尔:['士兵'],威尔:['民间英雄','平民英雄'],卡菈克:['异乡人','化外之民'] };
function originInspirationBackground(actor,id,background) {
  const origin = actor.原作起源ID ?? (actor.来源 === '起源同伴' ? id : '');
  return Boolean(Object.hasOwn(originBackgrounds,origin) && originBackgrounds[origin].includes(background));
}

function reconcilePartyAdventure(state,before,message,reply = '',firstOpening = false) {
  const { 冒险事件:events = [],...rest } = state;
  state = rest;
  const location = displayMapLocation(state.世界与场景.当前地点);
  if (location !== state.世界与场景.当前地点)
    state = {...state,世界与场景:{...state.世界与场景,当前地点:location}};
  if (before) {
    if (state.世界与场景.经过天数>before.世界与场景.经过天数 && state.世界与场景.短休剩余===2 && state.世界与场景.时间段==='清晨')
      state = resetTraitRewardAfterLongRest(state);
    for (const [id,actor] of [['主角',state.主角],...Object.entries(state.同伴档案).filter(([id,person]) =>
      person.位置 === '在队' || (before.当前遭遇?.战斗中 && !state.当前遭遇?.战斗中 && before.同伴档案[id]?.位置 === '在队'))])
      state = replacePartyActor(state,id,effectAfterTurn(actor,activePartyActor(before,id),state,before));
  }
  const map = campaignMap(state);
  const prior = before && campaignMap(before);
  const requested = /^【上路：([a-z0-9_]+)】/.exec(message ?? '')?.[1];
  if (map.current || state.旅途地图 || prior?.current) {
    if (prior?.current && map.current !== prior.current && (requested ||
        (map.current && state.世界与场景.章节 === before.世界与场景.章节 && !firstOpening))) {
      const routeId = prior.current+'___'+map.current;
      const route = mapTravelChoices(requested ? before : {...before,旅途地图:{
        地点:{...prior.地点,[map.current]:map.地点[map.current]},路线:prior.路线,
      }}).find(item => item.id === routeId);
      const arrival = route && !before.当前遭遇?.战斗中 && route.availability !== '封锁' && (requested ?
        route.id === requested && route.ready && events.some(event => event.类型 === '确认抵达' && event.地点 === route.to &&
          mapArrivalEvidence(act1MapPlaces[route.to],reply,event.依据,message)) :
        mapArrivalEvidence(act1MapPlaces[route.to],reply,undefined,message));
      if (!arrival) {
        state = { ...state,世界与场景:{ ...state.世界与场景,章节:before.世界与场景.章节,
          当前地点:displayMapLocation(before.世界与场景.当前地点),当前区域:before.世界与场景.当前区域 } };
      }
    }
    const next = campaignMap(state);
    const traversed = Object.hasOwn(act1MapPlaces,next.current) && prior?.current && prior.current+'___'+next.current;
    const connected = traversed && mapTravelChoices({...before,旅途地图:{
      地点:{ ...prior.地点,[next.current]:next.地点[next.current] },路线:prior.路线,
    }}).find(route => route.id === traversed);
    const opened = connected && mapArrivalEvidence(act1MapPlaces[next.current],reply,undefined,message) && !before.当前遭遇?.战斗中 &&
      connected.availability !== '封锁';
    state = { ...state,旅途地图:{ 地点:{ ...prior?.地点,...next.地点 },路线:next.路线 } };
    if (opened) state.旅途地图.路线 = { ...next.路线,[traversed]:'可通行' };
  }
  for (const event of events) {
    if (event.类型 === '地点已知') {
      state = applyMapEvent(state,event,reply);
    } else if (event.类型 === '路线通行') state = applyMapEvent(state,event,reply,before,requested);
    else if (state.世界与场景.章节 === '第一幕' && ['取得样本','梦访指引'].includes(event.类型)) {
      if (!reply.includes(event.来源)) continue;
      const old = state.主角.灵吸怪蝌蚪;
      if (event.类型 === '取得样本' && (Object.hasOwn(old.样本 ?? {},event.事件) || Object.values(old.样本 ?? {}).includes(event.来源))) continue;
      const next = event.类型 === '梦访指引' ? { ...old,梦访指引:true } : {
        ...old,样本:{ ...old.样本,[event.事件]:event.来源 },
      };
      state = replacePartyActor(state,'主角',{ ...state.主角,灵吸怪蝌蚪:next });
    } else state = applyActorEvent(state,event,before,message,reply);
  }
  return clearLostConcentrationEffects(state);
}

function clearLostConcentrationEffects(state) {
  for (const [id,actor] of [['主角',state.主角],...Object.entries(state.同伴档案 ?? {})]) {
    const effects = actor.状况;
    if (effects?.some(item => item.维持者 && item.专注法术)) {
      const kept = effects.filter(item => !item.维持者 || !item.专注法术 ||
        activePartyActor(state,item.维持者)?.专注?.名称 === item.专注法术);
      if (kept.length !== effects.length) state = replacePartyActor(state,id,{ ...actor,状况:kept });
    }
  }
  return state;
}

function adventureStatePrompt(state,catalog,action = '') {
  const lines = [['主角',state.主角],...Object.entries(state.同伴档案 ?? {}).filter(([,actor]) => actor.位置 === '在队')]
    .map(([name,actor]) => {
      const initiative = hasActorTrait(actor,'trait_battle_scarred') ? '先攻修正 '+actorInitiativeLabel(actor) : '';
      const equipment = Object.entries(actor.穿戴 ?? {}).filter(([,row]) => !catalog || !catalogItem(catalog.weaponsAndArmor,row.名称)).map(([slot,item]) => slot+' '+item.名称).join('、');
      const rules = catalog ? loadoutLines(actor,catalog,name) : [];
      let remaining = action;
      if (catalog) for (const row of [...(actor.关键物品 ?? [])].sort((a,b)=>b.名称.length-a.名称.length)) {
        if (!remaining.includes(row.名称)) continue;
        remaining = remaining.replaceAll(row.名称,'');
        const item = carriedItem(catalog.consumablesAndTools,row.名称,catalog.alchemyRecipes);
        if (item) rules.push(row.名称+' ×'+row.数量+(row.剩余次数 ? '（当前组剩 '+row.剩余次数+' 次）':'')+'：'+itemBenefit(item));
      }
      const applied = rules.length ? '装备依据（AC 已含，按对应动作结算一次，同名不叠加，按合计修正检定；攻击与技能分开，不重复加值）'+rules.join('；') : '';
      const effects = (actor.状况 ?? []).map(item => [item.名称,item.来源,item.结束,item.回合,item.说明].filter(Boolean).join(' / ')).join('、');
      const focus = actor.专注 && [actor.专注.名称,actor.专注.结束条件,actor.专注.待豁免DC && '待体质豁免 DC '+actor.专注.待豁免DC].filter(Boolean).join(' / ');
      return [initiative,equipment && '穿戴 '+equipment,applied,effects && '状态 '+effects,focus && '专注 '+focus].some(Boolean)
        ? name+'：'+[initiative,equipment && '穿戴 '+equipment,applied,effects && '状态 '+effects,focus && '专注 '+focus].filter(Boolean).join('；') : '';
    }).filter(Boolean);
  const map = campaignMap(state);
  const marks = Object.entries(map.地点 ?? {}).map(([id,known]) => id+' '+known.状态);
  const routes = mapTravelChoices(state).map(item => item.id+' '+item.availability);
  const pool = partyInspiration(state);
  const tadpole = tadpoleProgress(state);
  if (!lines.length && !marks.length && !pool.点数 && !Object.keys(pool.已领).length &&
      !tadpole.梦访指引 && !Object.keys(tadpole.样本).length) return '';
  return ['[队伍冒险状态]',
    ...lines,'激励 '+pool.点数+'/4'+(Object.keys(pool.已领).length ? '；已领奖事件 '+Object.keys(pool.已领).join('、') : ''),
    '样本可用 '+tadpole.可用+'；当前异能 '+(Object.keys(tadpole.异能).map(id =>
      tadpolePowers[id].name+(id==='tunnel' && tadpole.异能[id].休后已用 ? '（已用）' : '')).join('、') || '无'),
    tadpole.梦访指引 && '梦访指引已发生',
    map.current && '当前位置 '+map.current,
    marks.length && '地图 '+marks.join('、'),
    routes.length && '相邻已知路线 '+routes.join('、'),
  ].filter(Boolean).join('\n');
}


const bladeName = '永燃之刃';
const divineFavorId = 'trait_divine_favor';
const fallenCondition = /^(?:濒死|倒地|死亡|阵亡|死亡豁免|死亡豁免失败|伤势稳定)$/;

function divineFavorRescued(after,before) {
  return before?.主角?.生命值?.当前 > 0 && after?.主角?.生命值?.当前 === 1 &&
    actorTraitCharge(before.主角,divineFavorId)?.剩余 > 0 &&
    actorTraitCharge(after.主角,divineFavorId)?.剩余 === 0;
}

function settleDivineFavor(state,before) {
  const player = state.主角;
  if (!(before.主角.生命值?.当前 > 0) || player.生命值?.当前 !== 0 ||
      !actorTraitCharge(player,divineFavorId)?.剩余) return state;
  const 生命值 = {...player.生命值,当前:1};
  const rescued = {...spendActorTraitCharge(player,divineFavorId),生命值,生命状态:combatHealthStatus(生命值)};
  return {...state,主角:rescued,冒险事件:state.冒险事件?.filter(event =>
    !(event.角色 === '主角' && event.类型 === '添加状态' && fallenCondition.test(event.名称)))};
}

function stripCombatChoices(text) {
  return text.replace(/\x3cbg3_choices\b[^>]*>[\s\S]*?(?:<\/bg3_choices\s*>|$)/gi,'\n');
}

function pickupCount(raw) {
  if (/^\d+$/.test(raw)) return Number(raw);
  const value = raw.replaceAll('两','二').replaceAll('〇','零');
  const match = /^(?:([一二三四五六七八九])千)?(?:零?([一二三四五六七八九])百)?(?:零?([一二三四五六七八九]?)十)?(?:零?([一二三四五六七八九]))?$/.exec(value);
  if (!match) return NaN;
  const digit = token => token ? '零一二三四五六七八九'.indexOf(token) : 0;
  return digit(match[1])*1000 + digit(match[2])*100 +
    (match[3] === '' ? 1 : digit(match[3]))*10 + digit(match[4]);
}

function bladeHeld(actor) {
  return [...(actor.关键物品 ?? []),...Object.values(actor.穿戴 ?? {})].some(item => item.名称 === bladeName);
}

// Evidence is a quote, not a second inventory command. Inspect the surrounding
// clause too: a shortened quote must not turn “没能拿到” into “拿到”.
function pickupProof(event, reply, name, state) {
  const quote = event.依据.trim();
  const start = reply.indexOf(quote);
  const at = quote.indexOf(name);
  if (start < 0 || at < 0 || !name || /[<>\r\n]/.test(name)) return false;
  const clause = reply.slice(0,start+at).split(/[。！？；，,\n]/).at(-1);
  const verb = /拾起|拾取|捡起|捡到|拿到|拿走|取走|取得|获得|得到|收下|接过|买下|购得|买到|换得|领到|搜得|缴获|夺得|入手|带走|收获|领取|购入|收起/;
  if (!verb.test(quote.slice(0,at)) || !verb.test(clause) ||
      /尚未|未能|还未|并未|未曾|未(?=拿|捡|拾|买|得|取|收|获)|没有|没能|没法|无法|并不|不曾|不能|不敢|不想|不愿|并非|拒绝|放弃|来不及|打算|准备|想要|试图|尝试|计划|将会|如果|或许|可以|能否|即将|可能|差点|希望|别再|不要|难以|没(?=拿|捡|拾|买|得|取|收|获)/.test(clause)) return false;
  // Keep the receiver, not the person or container after 从/向. Do not
  // treat a name mentioned by an observer as the subject of a later action.
  const subject = clause.split(verb)[0].trim().replace(/^[\s「『【“《>*]+/,'');
  const subjects = event.角色 === '主角' ? ['你','我','主角',state.主角.姓名] : [event.角色];
  const receiver = subject.replace(/^(?:随后|然后|接着|这时|此时|最终|终于|于是|紧接着|同时|而)\s*/,'');
  if (/看着|看见|看到|目睹|注视|望着|见到|观察|发现|听见|听到|听说|目送|等待|等到|要求|叫来|让(?:其|他|她|商人)/.test(receiver)) return false;
  if (!subjects.some(id=>id && receiver.startsWith(id) &&
      /^(?:\s|又|也|就|才|再|已|经|便|还|终于|随后|成功|顺手|立刻|当即|随手|伸手|俯身|弯腰|小心翼翼地|小心地|直接|缓缓|轻轻|悄悄|亲手|地|了)*(?:(?:从|向|在|自)[^，。；！？\n]{1,48})?$/.test(receiver.slice(id.length)))) return false;
  if (/(?:几|多|数十|上百|两三|三四|四五|五六|六七|七八|八九)[个件枚瓶把张袋本块套根对顶双支罐条颗份只卷面粒盒串副][「『【“《\s]*$/.test(clause)) return false;
  const prefix = clause.match(/([\d零〇一二两三四五六七八九十百千万亿]+)[个件枚瓶把张袋本块套根对顶双支罐条颗份只卷面粒盒串副]?[「『【“《\s]*$/)?.[1];
  const position = start+at;
  const suffix = reply.slice(position+name.length).match(/^[」』】”》 \t]*[×xX*][ \t]*([\d零〇一二两三四五六七八九十百千万亿]+)/)?.[1];
  if (prefix && pickupCount(prefix) !== event.数量) return false;
  if (suffix && pickupCount(suffix) !== event.数量) return false;
  if (!prefix && !suffix && event.数量 !== 1) return false;
  // The same mention can be quoted with or without its subject/punctuation.
  return JSON.stringify([name,position]);
}

function reconcilePickups(state,before,events,reply,log,catalog,restricted) {
  const gear = catalog?.weaponsAndArmor ?? [];
  const seen = new Set();
  const owned = new Set();
  for (const event of events) {
    if (event.类型 !== '取得物品') continue;
    const name = event.物品.trim();
    const old = activePartyActor(before,event.角色);
    let actor = activePartyActor(state,event.角色);
    if (!old || !actor || name === bladeName) continue;
    // A legacy add and the event must not grant two copies. Only disregard
    // increases for this actor/item; keep other changes, including consumption.
    const key = JSON.stringify([event.角色,name]);
    if (!owned.has(key)) {
      owned.add(key);
      const rows = actor.关键物品 ?? [];
      const prior = (old.关键物品 ?? []).filter(row => row.名称 === name);
      const sum = list => list.reduce((n,row)=>n+row.数量,0);
      if (sum(rows.filter(row => row.名称 === name)) > sum(prior)) {
        actor = { ...actor,关键物品:[...rows.filter(row => row.名称 !== name),...prior] };
        state = replacePartyActor(state,event.角色,actor);
      }
    }
    if (Object.hasOwn(log.已结算,event.事件) || restricted.includes(name) ||
        /(?:蝌蚪|寄生虫).*样本|灵吸怪寄生虫|永燃之刃/.test(name)) continue;
    const proof = pickupProof(event,reply,name,state);
    if (!proof || seen.has(proof)) continue;
    const row = { 名称:name,数量:event.数量,备注:event.备注?.trim() ?? '' };
    if (event.装备类型 && !catalogItem(gear,name) && !catalog?.consumablesAndTools?.some(item=>item.name === name))
      row.装备类型 = event.装备类型;
    // Freeze a legacy save's virtual loadout BEFORE the new item is inserted.
    if (!actor.穿戴) actor = { ...actor,...equipmentView(actor,gear) };
    const bag = [...(actor.关键物品 ?? [])];
    const index = bag.findIndex(item=>sameEquipmentStack(item,row));
    if (index === -1) bag.push(row);
    else {
      const total = bag[index].数量+row.数量;
      if (!Number.isSafeInteger(total)) continue;
      bag[index] = { ...bag[index],数量:total };
    }
    state = replacePartyActor(state,event.角色,{ ...actor,关键物品:bag });
    seen.add(proof);
    log.已结算[event.事件] = true;
  }
  return state;
}

function reconcileCombatTurn(state, before, reply = '', bladeNote = '', catalog, restricted = []) {
  if (!before) return state;
  state = settleDivineFavor(state,before);
  reply = stripCombatChoices(reply);
  const events = state.冒险事件 ?? [];
  const prior = before.回合结算;
  const log = { ...prior,已结算:{ ...prior?.已结算 } };
  const evidence = text => text && reply.includes(text);
  const expenses = new Map();
  for (const event of events) {
    if (event.类型 !== '消耗资源' || !evidence(event.依据)) continue;
    const pool = activePartyActor(before,event.角色)?.[event.资源类型]?.[event.资源];
    if (!pool || !activePartyActor(state,event.角色)?.[event.资源类型]?.[event.资源]) continue;
    const key = JSON.stringify([event.角色,event.资源类型,event.资源]);
    const balance = expenses.get(key) ?? pool.剩余;
    expenses.set(key,balance);
    if (Object.hasOwn(log.已结算,event.事件) || event.数量 > balance) continue;
    expenses.set(key,balance-event.数量);
    log.已结算[event.事件] = true;
  }
  // An explicit expense owns this pool for this turn. A legacy absolute patch
  // can coexist in the response without debiting the same expense twice.
  for (const [key,remaining] of expenses) {
    const [id,kind,name] = JSON.parse(key);
    const actor = activePartyActor(state,id);
    state = replacePartyActor(state,id,{ ...actor,[kind]:{
      ...actor[kind],[name]:{ ...actor[kind][name],剩余:remaining },
    } });
  }

  const fromHelm = act1PlaceId(before.世界与场景) === 'pro_helm' ||
    (before.世界与场景.章节 === '序章' && /舵室/.test(before.世界与场景.当前地点));
  const helmExit = fromHelm && state.世界与场景.章节 === '第一幕' &&
    (act1PlaceId(state.世界与场景) === 'a1_beach' || /海滩|浅滩/.test(state.世界与场景.当前地点));
  const closing = events.find(event => event.类型 === '遭遇收尾' && evidence(event.依据) &&
    !Object.hasOwn(log.已结算,event.事件) && (before.当前遭遇?.战斗中 || state.当前遭遇?.战斗中 || fromHelm));
  const closed = closing || helmExit || (before.当前遭遇?.战斗中 && !state.当前遭遇?.战斗中);
  const oldPrologue = before.任务与剧情标记?.关键抉择?.序章螺壳舰经历 ?? '';
  const heldBefore = bladeHeld(before.主角) || Object.values(before.同伴档案 ?? {}).some(bladeHeld) ||
    /(?:^|[，。；、\s])(?:已)?夺得[「“]?永燃之刃/.test(oldPrologue);
  // Keep the inventory location the player chose. Old saves that already have
  // the blade can keep using their recorded item without taking it again.
  for (const [id,actor] of [['主角',state.主角],...Object.entries(state.同伴档案 ?? {})]) {
    const oldActor = id === '主角' ? before.主角 : before.同伴档案?.[id];
    const oldRows = oldActor?.关键物品?.filter(item => item.名称 === bladeName) ?? [];
    const rows = actor.关键物品?.filter(item => item.名称 === bladeName) ?? [];
    if (JSON.stringify(rows) !== JSON.stringify(oldRows)) state = replacePartyActor(state,id,{
      ...actor,关键物品:[...(actor.关键物品 ?? []).filter(item => item.名称 !== bladeName),...oldRows],
    });
  }
  const loot = fromHelm && !heldBefore && !log.永燃之刃 && events.find(event =>
    event.类型 === '取得战利品' && event.物品 === bladeName && !Object.hasOwn(log.已结算,event.事件) &&
    activePartyActor(before,event.角色) && activePartyActor(state,event.角色) &&
    evidence(event.脱手依据) && evidence(event.夺取依据) && event.夺取依据.includes(bladeName) &&
    !/(?:未能|没能|没有|来不及|打算|尚未)\S{0,6}(?:拾|捡|夺|拿|抓)/.test(event.夺取依据));
  if (loot) {
    const actor = activePartyActor(state,loot.角色);
    state = replacePartyActor(state,loot.角色,{ ...actor,关键物品:[...(actor.关键物品 ?? []),
      { 名称:bladeName,数量:1,备注:bladeNote },
    ] });
    log.永燃之刃 = true;
    log.已结算[loot.事件] = true;
  }
  if (closing) {
    log.已结算[closing.事件] = true;
    log.最近遭遇 = { 结果:closing.结果,依据:closing.依据 };
  }
  state = reconcilePickups(state,before,events,reply,log,catalog,restricted);
  if (closed) state = { ...state,当前遭遇:{ 战斗中:false,回合数:0,参战单位:[] } };
  if (helmExit) state = carryBeachState(state,before,Boolean(heldBefore || log.永燃之刃));
  return prior || Object.keys(log.已结算).length ? { ...state,回合结算:log } : state;
}

function combatTurnDelta(after,before) {
  if (!before?.主角) return [];
  const lines = divineFavorRescued(after,before) ? [divineFavorRescueNote] : [];
  const timeLine = state => [sceneDayText(state.世界与场景),sceneClockText(state.世界与场景)].filter(Boolean).join(' · ');
  if (timeLine(after) !== timeLine(before)) lines.push('时间 · '+timeLine(after));
  for (const [name,ally] of Object.entries(after.临时友方 ?? {})) {
    if (ally.状态 !== before.临时友方?.[name]?.状态) lines.push('临时友方 · '+name+' '+ally.状态);
  }
  const amount = value => value > 0 ? '+'+value : String(value);
  const delta = (label,old,value,total) => {
    if (Number.isInteger(old) && Number.isInteger(value) && old !== value)
      lines.push(`${label} ${amount(value-old)}${total === undefined ? '' : `（${value}/${total}）`}`);
  };
  for (const [name,actor] of [['主角',after.主角],...Object.entries(after.同伴档案 ?? {})]) {
    const old = name === '主角' ? before.主角 : before.同伴档案?.[name];
    if (!old || (name !== '主角' && ![old.位置,actor.位置].includes('在队'))) continue;
    delta(name+' 生命',old.生命值?.当前,actor.生命值?.当前,actor.生命值?.最大);
    delta(name+' 临时生命',old.生命值?.临时,actor.生命值?.临时);
    for (const kind of ['法术位','职业资源']) for (const [key,pool] of Object.entries(actor[kind] ?? {}))
      delta(`${name} ${key}`,old[kind]?.[key]?.剩余,pool.剩余,pool.上限);
    if (old.专注?.名称 !== actor.专注?.名称) lines.push(actor.专注
      ? name+' 开始专注 · '+actor.专注.名称 : name+' 结束专注 · '+old.专注.名称);
    if (old.专注?.待豁免DC !== actor.专注?.待豁免DC && actor.专注?.待豁免DC)
      lines.push(`${name} 专注待体质豁免 DC ${actor.专注.待豁免DC}`);
    const previousConditions = new Set((old.状况 ?? []).map(effect=>effect.名称));
    const conditions = new Set((actor.状况 ?? []).map(effect=>effect.名称));
    for (const condition of conditions) if (!previousConditions.has(condition)) lines.push(`${name} 新增状态 · ${condition}`);
    for (const condition of previousConditions) if (!conditions.has(condition)) lines.push(`${name} 状态结束 · ${condition}`);
    const inventory = subject => {
      const counts = new Map();
      for (const item of [...(subject.关键物品 ?? []),...Object.values(subject.穿戴 ?? {})])
        counts.set(item.名称,(counts.get(item.名称) ?? 0)+item.数量);
      return counts;
    };
    const oldItems = inventory(old);
    const items = inventory(actor);
    for (const item of new Set([...oldItems.keys(),...items.keys()]))
      delta(`${name} ${item}`,oldItems.get(item) ?? 0,items.get(item) ?? 0);
    for (const [slot,item] of Object.entries(actor.穿戴 ?? {}))
      if (old.穿戴?.[slot]?.名称 !== item.名称) lines.push(`${name} ${slot} · ${item.名称}`);
  }
  delta('主角经验',before.主角.经验?.当前经验,after.主角.经验?.当前经验);
  if (after.世界与场景?.当前地点 !== before.世界与场景?.当前地点)
    lines.push(`抵达 ${after.世界与场景.当前地点}`);
  return lines;
}

function carryBeachState(state,before,hasBlade) {
  const hp = state.主角.生命值;
  if (hp?.当前 === 0) {
    const 生命值 = { ...hp,当前:1 };
    state = replacePartyActor(state,'主角',{ ...state.主角,生命值,生命状态:combatHealthStatus(生命值) });
  }
  for (const [id,actor] of [['主角',state.主角],...Object.entries(state.同伴档案)]) {
    const old = id === '主角' ? before.主角 : before.同伴档案[id];
    if (!old) continue;
    const next = { ...actor };
    for (const kind of ['法术位','职业资源']) {
      const current = actor[kind] ?? {};
      next[kind] = Object.fromEntries(Object.entries(old[kind] ?? {}).map(([name,pool]) => [name,
        { ...pool,剩余:Math.min(pool.剩余,current[name]?.剩余 ?? pool.剩余) },
      ]));
    }
    if (['影心','莱埃泽尔'].includes(id) && old.位置 === '在队' && actor.位置 !== '阵亡') next.位置 = '未招募';
    state = replacePartyActor(state,id,next);
  }
  const journal = state.任务与剧情标记;
  const title = '逃离燃烧的螺壳舰';
  const quest = journal.活跃任务[title];
  const experience = journal.关键抉择.序章螺壳舰经历 ?? '';
  const knownParts = experience.split(/[；;。]/).filter(part => part && !part.includes(bladeName));
  const safeEvents = (state.冒险事件 ?? []).filter(event =>
    !['地点已知','路线通行','确认抵达'].includes(event.类型) || event.地点 === 'a1_beach');
  return { ...state,冒险事件:safeEvents,世界与场景:{ ...state.世界与场景,当前区域:'荒野·螺壳舰坠毁海滩',当前地点:'残骸南侧浅滩',时间段:'午后' },
    任务与剧情标记:{ ...journal,活跃任务:{ ...journal.活跃任务,[title]:{
      类型:'主线',关注度:'高',当前节点:'残骸南侧浅滩',...quest,状态:'已完成',
    } },关键抉择:{...journal.关键抉择,序章螺壳舰经历:[...knownParts,hasBlade ? '夺得永燃之刃' : '未夺得永燃之刃（接通神经应答器脱险）'].join('；')} },
  };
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


const unnamedCheckTarget = /^(?:目标|当前目标|该目标|对方|敌人|守卫|某人|某物|无|未指定|未知)$/;

// Called only for an attempted automatic write that failed verification.
// Restore the paired evidence as well: a stale HUD lock must not authorize a reroll.
function rejectAutomaticCheck(state,before) {
  if (state.跑团检定?.最近检定?.来源 !== '暗骰队列') return state;
  return { ...state,跑团检定:before?.跑团检定 ?? {最近检定:null} };
}

function matchesDifficulty(dc,turn) {
  if (!Number.isInteger(dc) || dc < 1 || dc > 35 || (turn.dc != null && dc !== turn.dc)) return false;
  // A single explicit DC is independent evidence against a conflicting patch.
  // Never attribute a different encounter's DC to this check in a multi-DC reply.
  const values = new Set(Array.from(turn.reply.matchAll(/(?:DC|难度等级|难度)\s*[:：=为]?\s*(\d+)/gi),m => Number(m[1])));
  return values.size !== 1 || values.has(dc);
}

// Identity is the verdict: only a newly issued HUD receipt returns a new state.
function settleAutomaticCheck(state,before,roll,turn,skills,gear) {
  if (!turn?.dice || roll?.来源 !== '暗骰队列' || !before?.主角 || !roll.检定项 || !turn.reply?.includes(roll.检定项)) return state;
  if (!matchesDifficulty(roll.难度DC,turn) || !['常规','优势','劣势'].includes(roll.模式)) return state;
  if (roll.总值 !== roll.掷骰d20+roll.修正值) return state;
  const { dice,messageId,swipeId } = turn;
  const d20 = checkDie(dice.主d20,dice.优劣势备骰,roll.模式);
  if (d20 !== roll.掷骰d20) return state;

  const player = before.主角;
  const candidates = [
    ...(roll.发起人 === player.姓名 || roll.发起人 === '主角' ? [['player',player]] : []),
    ...Object.entries(before.同伴档案 ?? {}).filter(([id,actor]) => actor.位置 === '在队' && id === roll.发起人)
      .map(([id,actor]) => ['companion:'+id,actor]),
  ];
  if (candidates.length !== 1) return state;
  const [[actorId,raw]] = candidates;
  const actor = gear && !raw.穿戴 ? {...raw,...equipmentView(raw,gear)} : raw;
  if (![checkOutcome(roll.掷骰d20,roll.总值,roll.难度DC),checkOutcome(roll.掷骰d20,roll.总值,roll.难度DC,actor)].includes(roll.判定)) return state;
  const {value,score,ability,equipment = 0} = actorCheckBonus(actor,roll.检定项,skills);
  if (!Number.isInteger(score)) return state;
  const nonCombat = !before.当前遭遇?.战斗中 && !state.当前遭遇?.战斗中;
  const target = favourableTargetKey(roll.目标 ?? '');
  const explicitTarget = target.length >= 2 && !unnamedCheckTarget.test(target) &&
    favourableTargetKey(turn.player).includes(target) && favourableTargetKey(turn.reply).includes(target);
  const power = actorId === 'player' && explicitTarget ? favourableBonus(before,target) : 0;
  const applyPower = power && favourableBonus(state,target) === power;
  const modifier = value + (roll.神导术 ? dice.神导1d4 : 0);
  // Only repair a recognizable omission, never absorb a foreign modifier.
  const missing = equipment && roll.修正值 === modifier-equipment;
  if (!missing && roll.修正值 !== modifier && (!applyPower || roll.修正值 !== modifier + power)) return state;
  const armorApplies = ['力量','敏捷'].includes(ability) && armorTrainingState(actor).untrained.length > 0;
  const mode = roll.模式 === '常规' || armorApplies || fixedTraitFlaw(actor,canonicalBg3Term(roll.检定项)) ? gearCheckMode(actor,canonicalBg3Term(roll.检定项),roll.模式,ability) : roll.模式;
  if (missing || mode !== roll.模式 || roll.判定!==checkOutcome(roll.掷骰d20,roll.总值,roll.难度DC,actor)) {
    const face = checkDie(dice.主d20,dice.优劣势备骰,mode);
    const total = face + modifier;
    const source = [missing && '装备与状态 +'+equipment,mode !== roll.模式 && '装备'+mode].filter(Boolean);
    roll = {...roll,模式:mode,掷骰d20:face,修正值:modifier,总值:total,判定:checkOutcome(face,total,roll.难度DC,actor),
      后果摘要:[roll.后果摘要,...source].filter(Boolean).join(' · ')};
  }

  if (applyPower) {
    state = useFavourableBeginning(state,target).state;
    const bonus = '幸运的彼界 +' + power;
    const total = roll.掷骰d20 + modifier + power;
    roll = { ...roll,修正值:modifier+power,总值:total,判定:checkOutcome(roll.掷骰d20,total,roll.难度DC,actor),
      后果摘要:[...new Set(roll.后果摘要.split(' · ').filter(Boolean).concat(bonus))].join(' · ') };
  }
  const values = roll.神导术 ? [dice.神导1d4,dice.主d20] : [dice.主d20];
  if (roll.模式 !== '常规') values.push(dice.优劣势备骰);
  const settings = { check:roll.检定项, dc:roll.难度DC, mode:roll.模式, guidance:Boolean(roll.神导术), eligible:nonCombat };
  const traitBurden = checkTraitBurden(actor,roll);
  const HUD掷骰 = {messageId,swipeId,result:roll,actorId,values,settings,usedInspiration:false,usedLucky:false,...(traitBurden && {traitBurden}),};
  return { ...state,跑团检定:{ ...state.跑团检定,最近检定:roll,HUD掷骰 } };
}


function usableChoiceSpellNames(actor, catalog) {
  if (armorTrainingState(actor).untrained.length) return [];
  const learned = new Set(actor.已掌握法术与特性 ?? []);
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
  if (alternatives.length > 1 && /或|以及|并施放|再施放/u.test(choice.body)) return '一项里有多个法术，请在输入框里选一个可用动作。';
  const [spell] = alternatives;
  if (!spell || !['施放','施展','召唤','使用','用','发动'].some(verb => choice.body.includes(verb+spell) ||
      choice.body.includes(verb+'「'+spell))) return '';
  if (!actor.已掌握法术与特性.includes(spell)) return '尚未掌握'+spell+'。';
  if (!usable.includes(spell)) return '当前资源或穿戴状态无法施放'+spell+'。';
  return '';
}


const choiceStyles = {
  常规:['slate','◆','行动'], 检定:['blue','🎲','检定'], 职业:['gold','⚔','职业'], 种族:['green','◈','种族'],
  背景:['bronze','❖','背景'], 邪念:['red','🩸','邪念'], 起源:['red','🩸','起源'], 蝌蚪:['violet','✦','蝌蚪共鸣'],
};
const choiceAbilities = ['力量','敏捷','体质','智力','感知','魅力'];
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
      ability = fields.find(field => choiceAbilities.includes(field)) ?? '';
      dc = fields.map(choiceDc).find(Boolean) ?? '';
      badgeText = authority ? '夺心魔权威' : [label,ability].filter(Boolean).join(' · ');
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
  if (kind === '蝌蚪') return authority ? `【夺心魔权威${dc ? ' · ' + dc : ''}】${body}` : body;
  return `【${badgeText}】${body}`;
}



const gateAbilities = ['力量','敏捷','体质','智力','感知','魅力'];
const gateAliases = new Map(Object.entries({
  潜行:'隐匿', 说服:'游说', 欺骗:'欺瞒', 威胁:'威吓', 洞察:'洞悉', 医疗:'医药',
  生存:'求生', 侦查:'察觉', 动物驯服:'驯兽', 驯养动物:'驯兽',
}));
// The packed runtime supplies its own skills. Keep standalone validation equally narrow.
const gateFallback = ['运动','体操 巧手 隐匿','','奥秘 历史 调查 自然 宗教','驯兽 洞悉 医药 察觉 求生','欺瞒 威吓 表演 游说']
  .flatMap((row,i) => row ? row.split(' ').map(name => ({name,ability:gateAbilities[i]})) : []);

function gateSkill(value, skills = gateFallback) {
  if (typeof value !== 'string') return null;
  const name = gateAliases.get(value) || canonicalBg3Term(value);
  if (gateAbilities.includes(name)) return {name,ability:name};
  if (['专注豁免','毒素豁免'].includes(name)) return {name,ability:'体质'};
  const save = name.endsWith('豁免') && name.slice(0,-2);
  if (gateAbilities.includes(save)) return {name,ability:save};
  return skills.find(item => item.name === name && gateAbilities.includes(item.ability));
}

function gateLabel(value, limit) {
  return typeof value === 'string' && value.length <= limit && value.trim() === value &&
    value.length > 0 && !/[<>{}\x00-\x1f\x7f\u2028\u2029]/u.test(value);
}

function stripCheckRequests(text) {
  return String(text ?? '').replace(/<BG3CheckRequest\b[^>]*>[\s\S]*?(?:<\/BG3CheckRequest\s*>|$)/gi,'')
    .replace(/<\s*\/?\s*BG3CheckRequest\b[^>]*(?:>|$)/gi,'').trim();
}

// Only explicit result markers and a few unambiguous premature resolutions.
// This is not a semantic check of arbitrary narrative.
function gatePremature(text) {
  return /(?:检定|判定|掷骰|结果|结论|隐匿|游说|说服|潜行)[】\]：:\s·]*(?:大?成功|大?失败|通过|未通过)|(?:d20|掷出|骰点|总值)\s*[：:=＋+（(]?\s*\d|(?:你|主角)(?:已经|已|成功地?|顺利)(?:说服|潜入|溜过|绕过|打开|撬开|解开)|(?:守卫|卫兵)(?:已经|终于|同意|点头)?(?:放行|让你通过)|(?:门锁|箱锁)(?:已经|被你|应声)?(?:打开|解开)|<BG3CheckResult\b/i.test(text);
}

function parseCheckRequest(text, {partyNames = [], skills} = {}) {
  const raw = String(text ?? '');
  const visible = raw
    .replace(/^(?: {0,3})(`{3,}|~{3,})[^\r\n]*\r?\n[\s\S]*?(?:^ {0,3}\1[ \t]*$|(?![\s\S]))/gm,'')
    .replace(/(`+)[^\r\n]*?\1/g,'')
    .replace(/<(think(?:ing)?|reasoning|analysis)((?:[_-][\w-]+)?)\b[^>]*>[\s\S]*?<\/\1\2\s*>/gi,'')
    .replace(/<(summary|comment|bbs_start|bbs_end|pre|code)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
  const markers = visible.match(/<\s*\/?\s*BG3CheckRequest\b/gi);
  if (!markers) return {ok:false,found:false,request:null,error:'',text:raw};
  // Remove non-narrative trailers only for validation. The caller must inspect
  // the ORIGINAL message separately and block any same-floor MVU writes.
  const body = visible.replace(/<bg3_choices\b[^>]*>[\s\S]*?<\/bg3_choices\s*>|<StatusPlaceHolderImpl\s*\/>|<UpdateVariable\b[^>]*>[\s\S]*?(?:<\/UpdateVariable\s*>|$)/gi,'')
    .replace(/(?:\s*<\/[a-z][\w:-]*\s*>)+\s*$/i, tail => {
      const boundary = tail.match(/^\s*<\/BG3CheckRequest\s*>/i)?.[0];
      return boundary ?? '';
    }).trim();
  const clean = stripCheckRequests(body);
  const fail = error => ({ok:false,found:true,request:null,error,text:clean});
  const match = body.match(/<BG3CheckRequest>([^<>]*)<\/BG3CheckRequest>$/);
  if (markers.length !== 2 || !match || !raw.includes(match[0])) return fail('检定请求须为正文末尾唯一完整的标签');
  if (gatePremature(clean)) return fail('请求检定前已写出结果，请停在行动发生前');
  const payload = match[1];
  if (payload.length > 1024) return fail('检定请求过长');
  let value;
  try { value = JSON.parse(payload); } catch { return fail('检定请求不是合法 JSON'); }
  // JSON.parse silently accepts duplicate keys. Count all key tokens as well;
  // a valid flat request contains exactly five, even with escaped key names.
  const keys = ['actor','check','target','dc','mode'];
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
    Object.keys(value).length !== keys.length || !keys.every(key => Object.hasOwn(value,key)) ||
    payload.match(/"(?:[^"\\]|\\.)*"\s*:/g)?.length !== keys.length) return fail('检定请求字段缺失、重复或多余');
  const {actor,check,target,dc,mode} = value;
  if (!gateLabel(actor,64) || (actor !== '主角' && !new Set(partyNames).has(actor))) return fail('发起人须为主角或在队同伴');
  const skill = gateSkill(check,skills);
  if (!skill) return fail('检定项不是有效技能、属性或豁免');
  if (!gateLabel(target,160)) return fail('请填写明确、简短的检定目标');
  if (!Number.isInteger(dc) || dc < 1 || dc > 35) return fail('DC 须为 1 至 35 的整数');
  if (!diceModes.includes(mode)) return fail('检定模式须为常规、优势或劣势');
  return {ok:true,found:true,request:{actor,check:skill.name,target,dc,mode},error:'',text:clean};
}

function parseCheckIntent(text, {skills} = {}) {
  const match = String(text ?? '').trim().match(/^（尝试【([^【】/]+?)(?:\s*\/\s*([^【】/]+))?】检定，参考 DC ([1-9]\d?)(?: · (优势|劣势))?）(.+)$/u);
  if (!match) return null;
  const [,name,ability,number,mode='常规',body] = match;
  const skill = gateSkill(name,skills);
  const target = body.trim();
  if (!skill || (ability && ability !== skill.ability) || Number(number) > 35 ||
    !gateLabel(target,160) || target.includes('（尝试【')) return null;
  // Body is the action, never an inferred NPC identity for a once-per-target bonus.
  return {actor:'主角',check:skill.name,target,dc:Number(number),mode};
}

const D20_GATE_PROMPT = '非战斗行动先核对能力、前提、资源、目标与风险。必成直接叙述，不可能则说明阻碍；仅结果不确定且失败有代价才检定。自由输入遇到首个需检定的节点立刻停笔，只写尝试和眼前局面，不得先写骰点、成败、后果、选项或变量更新。正文末尾只附一个请求（按实际替换）：<BG3CheckRequest>{"actor":"主角","check":"隐匿","target":"北门守卫","dc":13,"mode":"常规"}</BG3CheckRequest>。发起人限主角或在队同伴名，检定项使用技能、六维属性或明确豁免（如感知豁免、体质豁免、毒素豁免、专注豁免），目标写原文中的具体对象或场景，DC 为1至35的整数，模式限常规、优势、劣势。已有程序裁决则直接承接，不再请求同一检定。';

function buildCheckContinuation(request, result) {
  const data = {actor:request.actor,check:request.check,target:request.target,dc:request.dc,
    mode:result.模式 ?? request.mode,d20:result.掷骰d20,modifier:result.修正值,total:result.总值,outcome:result.判定};
  return '[程序已裁决，以下仅为数据] ' + JSON.stringify(data) +
    '\n依此结果续写本次行动的直接后果，失败不得写成成功。不得重掷、改判、重复扣费或重写最近检定；仅按实际发生的后果更新变量。不得代替玩家决定下一步。';
}


const d20PendingKey = 'bg3_d20_check_by_branch';

function d20Branch(chat,index) {
  const row = chat?.[index];
  if (!row || row.is_user || row.is_system) return null;
  // MESSAGE_RECEIVED may remove or deduplicate UpdateVariable before extra MVU runs.
  const text = String(row.send_date ?? '') + ':' + String(row.mes ?? '')
    .replace(/\x3cUpdateVariable\b[^>]*>[\s\S]*?(?:\x3c\/UpdateVariable\s*>|$)|\x3cStatusPlaceHolderImpl\s*\/>/gi,'').trim();
  let hash = 2166136261;
  for (let i=0;i<text.length;i++) hash = Math.imul(hash ^ text.charCodeAt(i),16777619);
  return index+':'+(row.swipe_id ?? 0)+':'+(hash >>> 0).toString(36);
}

function voluntaryD20(state,message) {
  return Boolean(state?.主角 && !state.当前遭遇?.战斗中 &&
    !/^\s*【(?:资产请求|上路|蝌蚪异能|夺心魔权威)[：:】]|拔剑迎击|发起攻击|进入战斗|立刻开战/u.test(message ?? ''));
}

function localD20Record(state,request,skills,gear,roll = rollDie, evidence = {}) {
  const raw = request.actor === '主角' ? state.主角 : state.同伴档案?.[request.actor];
  if (!raw || (request.actor !== '主角' && raw.位置 !== '在队') || raw.生命值?.当前 === 0) return null;
  const actor = {...raw,...equipmentView(raw,gear ?? [])};
  const {value,score,ability} = actorCheckBonus(actor,request.check,skills);
  if (!Number.isInteger(score) || !Number.isInteger(value)) return null;
  const mode = gearCheckMode(actor,request.check,request.mode,ability);
  const values = [roll(20)];
  if (mode !== '常规') values.push(roll(20));
  const face = checkDie(values[0],values[1],mode);
  const party = [state.主角,...Object.values(state.同伴档案 ?? {}).filter(x=>x.位置 === '在队')];
  const useGuidance = /(?:施放|施展|使用|加上|加个|施以)神导术/u.test(evidence.player ?? '') &&
    !/(?:不|别|无需|不要)(?:施放|施展|使用|加上|加个|施以)神导术/u.test(evidence.player ?? '') &&
    party.some(x => x.生命值?.当前 !== 0 && (x.已掌握法术与特性 ?? []).some(name=>/^神导术(?:$|[（(])/u.test(name)));
  if (useGuidance) values.unshift(roll(4));
  const target = !evidence.direct && request.actor === '主角' && typeof request.target === 'string' ?
    favourableTargetKey(request.target) : '';
  const specific = target.length > 1 && !/^(?:守卫|目标|当前目标|该目标|对方|敌人|某人|某物)$/u.test(target) &&
    favourableTargetKey(evidence.player ?? '').includes(target) && favourableTargetKey(evidence.reply ?? '').includes(target);
  const powerBonus = specific ? favourableBonus(state,target) : 0;
  const modifier = value + (useGuidance ? values[0] : 0) + powerBonus;
  const total = face+modifier;
  const result = {发起人:request.actor === '主角' ? actor.姓名 || '主角' : request.actor,检定项:request.check,
    难度DC:request.dc,掷骰d20:face,修正值:modifier,总值:total,判定:checkOutcome(face,total,request.dc,actor),
    来源:'暗骰队列',模式:mode,后果摘要:'程序在叙事结果前结算'+(powerBonus?' · 幸运的彼界 +'+powerBonus:''),
    ...(specific ? {目标:request.target} : {}), ...(useGuidance ? {神导术:true} : {})};
  const traitBurden = checkTraitBurden(actor,result);
  return {request,result,values,traitBurden,...(powerBonus ? {luckyTarget:target,powerBonus} : {}),actorId:request.actor === '主角' ? 'player' : 'companion:'+request.actor};
}

function checkTraitBurden(actor,result) {
  if (result.掷骰d20<=2 && hasActorTrait(actor,'trait_unlucky_dice')) return 'trait_unlucky_dice';
  if (result.模式==='劣势') return fixedTraitFlaw(actor,result.检定项) ?? undefined;
}

function projectLocalD20(state,record,index,swipeId) {
  const {result,values,actorId,luckyTarget,traitBurden} = record;
  const byRules = luckyTarget && favourableBonus(state,luckyTarget) ? useFavourableBeginning(state,luckyTarget).state : state;
  return {...byRules,跑团检定:{...byRules.跑团检定,最近检定:result,HUD掷骰:{
    messageId:index,swipeId,result,actorId,values,usedInspiration:false,usedLucky:false,...(traitBurden && {traitBurden}),
    settings:{check:result.检定项,dc:result.难度DC,mode:result.模式,guidance:Boolean(result.神导术),eligible:true},
  }}};
}

function pendingD20Values(values,key,record) {
  const entries = Object.entries(values[d20PendingKey] ?? {}).filter(([branch])=>branch !== key);
  return {...values,[d20PendingKey]:Object.fromEntries([...entries.slice(-47),[key,record]])};
}



const progressionKeys = new Set(['等级','职业等级','职业与子职','六维属性','技能熟练','已掌握法术与特性','已选专长']);
const numberKeys = new Set(['等级','当前经验','可用升级','升级所需经验','态度值','经过天数','短休剩余','营地补给',
  '力量','敏捷','体质','智力','感知','魅力','金币','数量','已吸收数','难度DC','掷骰d20','修正值','总值','进度','天数',
  '当前','最大','临时','护甲等级','剩余','上限','回合数','先攻']);
const aliases = { player:'主角', protagonist:'主角', companions:'同伴档案', party:'同伴档案', world:'世界与场景', scene:'世界与场景' };
const blockedKeys = new Set(['__proto__','prototype','constructor']);
const adventureOwnedFields = new Set(['穿戴','护甲待确认','状况','专注','规则生命上限']);

function pathTokens(raw) {
  if (typeof raw !== 'string') return [];
  let path = raw.trim();
  if (path.startsWith('/')) return path.slice(1).split('/').map(part => part.replaceAll('~1','/').replaceAll('~0','~'));
  if (path[0] === "'" && path.endsWith("'")) path = path.slice(1,-1);
  if (path[0] === '"' && path.endsWith('"')) {
    try { path = JSON.parse(path); } catch { return []; }
  }
  const tokens = [];
  const pathToken = /(?:\s*\.\s*)?(?:\[\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\]"']+)\s*\]|([^.[\]]+))/gy;
  while (pathToken.lastIndex < path.length) {
    const token = pathToken.exec(path);
    if (!token) return [];
    const key = (token[1] ?? token[2]).trim();
    if (key.startsWith('"')) {
      try { tokens.push(JSON.parse(key)); } catch { return []; }
    } else tokens.push(key.startsWith("'") ? key.slice(1,-1).replaceAll("\\'","'") : key);
  }
  return tokens;
}

function fullPath(raw) {
  const parts = pathTokens(raw);
  if (['stat_data','status_current_variables'].includes(parts[0])) parts.shift();
  if (Object.hasOwn(aliases,parts[0])) parts[0] = aliases[parts[0]];
  return parts;
}

function encodePath(parts) { return parts.map(key => '[' + JSON.stringify(key) + ']').join(''); }

const structuredFields = new Set(['物品栏','持有物品','进行中任务','已完成任务','最近检定','当前状态','状态','队伍','同伴档案','主角','世界与场景','经验','职业等级','六维属性','技能熟练','已掌握法术与特性','已选专长','生命值','法术位','职业资源','当前遭遇','参战单位','冒险事件','穿戴','关键物品']);
function normalizedLiteral(value, path) {
  const target = path.at(-1);
  if (typeof value !== 'string') return value;
  let parsed;
  try { parsed = JSON.parse(value); } catch { return value; }
  const clean = (data,key) => {
    if (numberKeys.has(key) && typeof data === 'string' && /^-?\d+$/.test(data.trim())) return Number(data);
    if (Array.isArray(data)) return data.map(item => clean(item,key));
    if (data && typeof data === 'object') return Object.fromEntries(
      Object.entries(data).map(([name, next]) => [name, clean(next,name)]));
    return data;
  };
  if ((structuredFields.has(target) || path.includes('关键物品') || path.includes('参战单位') || (path[0] === '同伴档案' && path.length === 2)) &&
    typeof parsed === 'string' && /^\s*[{[]/.test(parsed)) {
    try { parsed = JSON.parse(parsed); } catch { /* Leave invalid input to the Schema. */ }
  }
  return JSON.stringify(clean(parsed,target));
}

function normalizeCombatWrite(command, path, state, firstOpening) {
  const [root,name] = path;
  const actor = root === '主角' ? state.主角 : root === '同伴档案' ? state.同伴档案?.[name] : null;
  if (!actor) return true;
  const fields = path.slice(root === '主角' ? 1 : 2);
  const [kind,index,field] = fields;
  const last = command.args.length - 1;
  const writing = ['set','insert'].includes(command.type) && last > 0;
  if (kind === '关键物品') {
    if (field === '剩余次数') return false;
    if (actor.关键物品?.[index]?.名称 === '永燃之刃' && command.type !== 'insert') return false;
    if (!writing) return command.type !== 'delete' || fields.length > 1;
    let value;
    try { value = JSON.parse(command.args[last]); } catch { return false; }
    const invalid = item => item?.名称 === '永燃之刃' || (Number.isInteger(item?.数量) && item.数量 <= 0);
    if (Array.isArray(value) && fields.length === 1) {
      if (!firstOpening && !value.length && actor.关键物品?.length && state.世界与场景?.章节 === '序章') return false;
      command.args[last] = JSON.stringify(value.filter(item => !invalid(item)));
      return true;
    }
    if (fields.length === 3 && field === '数量' && Number.isInteger(value) && value <= 0) {
      command.type = 'delete';
      command.args.splice(0,command.args.length,encodePath(path.slice(0,-1)));
      return true;
    }
    if ((field === '名称' && value === '永燃之刃') || invalid(value)) return false;
    return true;
  }
  if (!['生命值','法术位','职业资源'].includes(kind) || firstOpening) return true;
  const max = kind === '生命值' ? (index === '临时' ? Infinity : actor.生命值?.最大) : actor[kind]?.[index]?.上限;
  if (!writing) return command.type === 'add' && max !== undefined;
  if (max === undefined) return false;
  if (!/^-?\d+$/.test(command.args[last])) return false;
  const value = Number(command.args[last]);
  if (!Number.isInteger(value)) return false;
  command.args[last] = String(Math.min(max,Math.max(0,value)));
  return true;
}

function actorPathProtected(parts, state, firstOpening, newActors, operation) {
  const [root, companion, companionField, ...rest] = parts;
  if (['队伍激励','旅途地图','回合结算','临时友方'].includes(root)) return true;
  if (root === '冒险事件') return !(parts.length === 1 && ['set','insert'].includes(operation)) && !(parts.length === 2 && parts[1] === '-' && operation === 'insert');
  if (root === '跑团检定' && (!companion || companion === 'HUD掷骰')) return true;
  if (!firstOpening && root === '势力与传闻') {
    if (!companion) return true;
    if (companion === '势力暗涌') {
      return !companionField || !['进度','摘要','已冻结'].includes(rest[0]) || rest.length !== 1 || !['set','add','insert'].includes(operation);
    }
  }
  if (root === '当前遭遇' && (companion === '本遭遇援军' || parts.includes('来源资产实例'))) return true;
  if (root === '世界与场景') return !firstOpening && (!companion || companion === '兼职规则');
  if (root !== '主角' && root !== '同伴档案') return false;
  if (root === '同伴档案' && !companion) return true;
  if (root === '同伴档案' && !companionField) {
    if (operation !== 'set' && operation !== 'insert') return true;
    if (Object.hasOwn(state.同伴档案 ?? {},companion) || newActors.has(companion)) return true;
    newActors.add(companion);
    return false;
  }
  const fields = root === '主角' ? parts.slice(1) : [companionField,...rest];
  const [field, child] = fields;
  if (!field) return true;
  if (['规则生命上限','跑团特质','风味标签','特质充能'].includes(field)) return true;
  if (field === '职业资源' && child === '术法点' && actorSorcererLevel(root === '主角' ? state.主角 : state.同伴档案?.[companion]) < sorcererMetamagicLevel) return true;
  if (firstOpening) return false;
  if (adventureOwnedFields.has(field)) return true;
  if (field === '灵吸怪蝌蚪') return child !== '态度倾向' || fields.length !== 2;
  if (field === '经验') return child !== '当前经验' || !['set','add'].includes(operation);
  if (field === '生命值') return fields.length !== 2 || !['当前','临时'].includes(child);
  if (field === '法术位' || field === '职业资源') return fields.length !== 3 || fields[2] !== '剩余';
  return progressionKeys.has(field);
}

function protectProgressionCommands(commands, state, firstOpening = false, openingPositions = {}) {
  if (!state) return;
  const allowed = [];
  const newActors = new Set();
  for (const command of commands) {
    const { type, args } = command;
    const path = fullPath(args[0]);
    const indexed = (type === 'insert' && args.length === 3) || (type === 'delete' && args.length === 2);
    const index = indexed ? String(args[1]).trim() : '';
    const key = /^["']/.test(index) ? pathTokens('[' + index + ']')[0] : index;
    const effective = indexed ? [...path,key] : path;
    const destination = type === 'move' ? fullPath(args[1]) : null;
    if (!effective.length || effective.some(key => !key || blockedKeys.has(key)) ||
      (destination && (!destination.length || destination.some(key => !key || blockedKeys.has(key))))) continue;
    const [root,name,field] = effective;
    if (firstOpening && root === '同伴档案' && (field === '位置' || !field)) {
      const position = openingPositions[name] ?? state.同伴档案?.[name]?.位置;
      if (field === '位置' && (!['set','insert'].includes(type) || !position ||
          ![position, JSON.stringify(position)].includes(args.at(-1)))) continue;
      if (!field && position && ['set','insert'].includes(type)) {
        try {
          const i = args.length - 1;
          const value = JSON.parse(args[i]);
          const record = typeof value === 'string' ? JSON.parse(value) : value;
          if (record && typeof record === 'object') args[i] = JSON.stringify({...record,位置:position});
        } catch { continue; }
      }
    }
    if (firstOpening && destination?.[0] === '同伴档案' && destination[2] === '位置') continue;
    if (actorPathProtected(effective,state,firstOpening,newActors,type) ||
      (destination && actorPathProtected(destination,state,firstOpening,newActors,type))) continue;
    args[0] = encodePath(path);
    if (type === 'delete' && indexed) args.splice(0,args.length,encodePath(effective));
    else if (indexed) args[1] = JSON.stringify(key);
    if (destination) args[1] = encodePath(destination);
    if (['set','insert','add'].includes(type) && args.length > 1) {
      const last = args.length - 1;
      args[last] = normalizedLiteral(args[last],effective);
      // A whole new companion may be admitted, but not model-owned trait grants.
      if (root === '同伴档案' && name && !field && ['set','insert'].includes(type)) {
        try {
          const value = JSON.parse(args[last]);
          if (value && typeof value === 'object') {
            const {跑团特质,风味标签,特质充能,...rest} = value;
            args[last] = JSON.stringify(rest);
          }
        } catch { /* Validation rejects malformed JSON. */ }
      }
      if (firstOpening && effective.at(-1) === '已掌握法术与特性') {
        try {
          const spells = JSON.parse(args[last]);
          if (Array.isArray(spells)) args[last] = JSON.stringify(spells.filter(name => !metamagicSpellName(name)));
        } catch { /* The schema handles invalid literals. */ }
      }
    }
    if (normalizeCombatWrite(command,effective,state,firstOpening)) allowed.push(command);
  }
  commands.splice(0,commands.length,...allowed);
}

function isFirstOpeningTurn(chat) {
  if (!chat?.[0]?.mes?.includes('<BG3OpeningWizard')) return false;
  const messages = chat.slice(1).filter(item => !item.is_system);
  return messages.filter(item => item.is_user).length === 1 && messages[0]?.is_user &&
    /^【我的角色与开局】(?:\s|$)/.test(messages[0].mes) && messages.length <= 2;
}

function firstOpeningPositions(chat) {
  const user = chat.find(item => item.is_user);
  const line = user?.mes?.match(/^【同伴初始位置】(\{[^\r\n]*\})$/m)?.[1];
  if (!line) return {};
  try { return JSON.parse(line); } catch { return {}; }
}

const noteQueues = [[pendingLevelNotes,'bg3-v6-levelup','队伍升级通知'],
  [pendingRollNote,'bg3-v7-player-roll','玩家确认的检定结果'],[pendingCampNote,'bg3-v7-camp','营地整备日志']];
const linesOf = value => (Array.isArray(value) ? value : [value]).filter(note => typeof note === 'string' && note.trim());
const phaseTwoCampReadable = new WeakMap();
function phaseTwoCampNotes(chat, player) {
  const record = phaseTwoCampReadable.get(player);
  if (!record || record.chat !== chat) return [];
  const row = chat[record.index];
  // A continuation appends to the current reply; its original text stamp changes.
  const matches = record.continuing ? row === record.row && (row.swipe_id ?? 0) === record.swipe :
    hudNoteBranch(chat,record.index) === record.branch;
  return matches ? record.notes : [];
}
function sceneRuleTokens(state, playerMessage = '') {
  const scene = state?.世界与场景;
  if (!scene) return [];
  const actors = [state.主角,...Object.values(state.同伴档案 ?? {}).filter(actor => actor.位置 === '在队')];
  const place = scene.当前区域+' '+scene.当前地点;
  return [
    (state.当前遭遇?.战斗中 || actors.some(actor => actor?.专注) || /拔剑|迎击|伏击|开战/.test(playerMessage)) && 'MVU_COMBAT_ACTIVE',
    (playerMessage.includes('【资产请求：') || (scene.章节 === '第一幕' &&
      state.主角?.资产?.some(asset => asset.试用ID) && /营地|商路/.test(place))) && 'MVU_ASSET_REQUEST',
    (/^\s*【上路：/.test(playerMessage) || (scene.章节 === '序章' && (act1PlaceId(scene) || /舵室/.test(place))) ||
      (scene.章节 === '第一幕' && /山隘|复仇之炉|第二幕边界/.test(place))) && 'MVU_TRAVEL_REQUEST',
  ].filter(Boolean);
}

const prologueRoute = '【序章地图】孵化舱可确认通往高台。抵达外舷甲板须经过高台，并另行确认高台至甲板这一段。东侧隔门后地点未查明，把探门描述为探查。正文、行动建议和本轮结算按同一条已确认动线描述，不把东门写成通往外舷的直连。';
const choiceActionRules = '【行动建议】一条只提议一个动作、一个能力；不要用「或」拼两个法术，也不要用职业、血统或剧情标签冒充角色已经学会的能力。动作、装备、次数、可用资源和目标都须在当前场景允许。若现场符合持有特质的优势或短板，在该项检定末尾加模式，例如 [检定|游说|DC 13|优势]，常规省略。普通蝌蚪感应写 [蝌蚪|感知|DC 数值]，行动正文说明想感应什么；只有确实打算用夺心魔权威压制或命令目标时才写 [蝌蚪|夺心魔权威|感知|DC 数值]，正文也须说清原意。';

function choiceSpellPrompt(actor, spellCatalog = [], equipment = []) {
  if (!actor) return '';
  const player = { ...actor,...equipmentView(actor,equipment) };
  const spells = usableChoiceSpellNames(player,spellCatalog);
  return '职业选项中当前可考虑的已知法术（仍须满足目标与据点条件）：'+(spells.join('、') || '无')+'。列外能力只有档案明确掌握且本轮资源确实可用时才可建议；不确定则提供可行的非施法行动。';
}

function activateSceneRules(lores, book, state, playerMessage, extra = false, campNotes = [], pendingCheck = false) {
  const tokens = sceneRuleTokens(state,playerMessage);
  for (const [index,entry] of (lores.characterLore ?? []).entries()) {
    if (entry.world === book && !entry.disable && entry.comment === '[mvu_update][mvu_plot] 变量最小更新核心' &&
        typeof entry.content === 'string') {
      const additions = [itemAcquisitionPrompt,sceneClockUpdateRule,temporaryAllyUpdateRule].filter(rule => !entry.content.includes(rule));
      if (additions.length) lores.characterLore[index] = {...entry,content:[entry.content,...additions].join('\n\n')};
    }
    if (extra && entry.world === book && !entry.disable && typeof entry.content === 'string' &&
        entry.comment === '[mvu_update][mvu_plot] 变量最小更新核心') {
      const active = lores.characterLore[index];
      lores.characterLore[index] = { ...active,...(pendingCheck && {constant:true}),content:active.content+
        '\n【检定记账】只判断最新一条助手正文。若本楼停笔并等待 BG3CheckRequest 裁决，JSONPatch 必须是空数组 []。本楼不写最近检定、不推进冒险事件，也不写其他状态。下一楼实际写出结果后再结算。记录已完成的暗骰时，正文实用了神导术就填神导术:true，明确同一对象才填目标；不得猜骰面或补写剧情。'+
        (actorTraitCharge(state?.主角,'trait_divine_favor')?.剩余 && state.主角.生命值?.当前 > 0 ?
          '\n【神眷微光】若本轮正文明确主角挨了会使生命降至 0 的伤害，并因神眷庇佑稳住，提交主角当前生命 0，由程序结算为 1 并扣充能。此轮没有倒地、死亡或死亡豁免。' : '') +
        (pendingCheck ? '\n【本楼正在等待检定】只输出空 JSONPatch：<UpdateVariable><JSONPatch>[]</JSONPatch></UpdateVariable>。' : '') };
    }
    if (entry.world === book && !entry.disable && /^\[mvu_update\]\[mvu_plot\]\[场景\] (战斗、检定与遭遇更新|装备、炼金、休整与资产更新|同伴、任务、势力与地图探索)$/.test(entry.comment) &&
        entry.key.some(key => tokens.includes(key))) {
      lores.characterLore[index] = { ...entry,constant:true };
    }
    if (entry.world === book && !entry.disable && entry.key?.includes('MVU_ASSET_REQUEST')) {
      const notes = [
        playerMessage?.startsWith('【资产请求：') && state?.世界与场景 && act1RulesPrompt(state,playerMessage),
        ...(extra ? campNotes : []),
      ].filter(Boolean);
      if (notes.length) lores.characterLore[index] = { ...entry,constant:true,
        content:entry.content+'\n\n[营地整备与第一幕试用资产结算]\n'+notes.join('\n') };
    }
  }
}

function progressionPrompts(state, queues, roll = diceQueue, playerMessage, effectCatalog, choiceSpells, extraUpdate = false) {
  const scene = state?.世界与场景;
  const active = Object.entries(state?.同伴档案 ?? {}).filter(([,actor]) => actor.位置 === '在队').map(([name]) => name);
  const priorities = ['高','中','低'];
  const tasks = Object.entries(state?.任务与剧情标记?.活跃任务 ?? {})
    .filter(([, task]) => task.状态 === '进行中')
    .sort(([,a],[,b]) => priorities.indexOf(a.关注度 ?? '中')-priorities.indexOf(b.关注度 ?? '中'))
    .map(([name]) => name.trim()).filter(Boolean);
  const opponents = state?.当前遭遇?.战斗中 ? (state.当前遭遇.参战单位 ?? []).slice(0,3).map(unit => unit.名称) : [];
  const tokens = [...new Set([
    scene?.当前区域, scene?.当前地点, scene?.章节, ...active, ...[...new Set(tasks)].slice(0, 3), ...opponents,
    ...sceneRuleTokens(state,playerMessage),
  ].map(token => token?.trim()).filter(Boolean))];
  const assetPrompt = act1RulesPrompt(state,playerMessage);
  const adventurePrompt = state?.主角?.灵吸怪蝌蚪 ? adventureStatePrompt(state,effectCatalog,playerMessage) : '';
  const traitPrompt = traitRuntimePrompt(state,extraUpdate);
  const allySummary = Object.entries(state?.临时友方 ?? {}).map(([name,ally]) => name+'（'+ally.状态+'）').join('、');
  const tadpole = state?.主角?.灵吸怪蝌蚪;
  const favourable = tadpole?.态度倾向 !== '抗拒' && tadpole?.异能?.favourable;
  const checkRules = '。本轮首次属性或技能检定用主d20，优势或劣势用主d20和优劣势备骰取高或低；实际施加神导术才用神导1d4。正文标明实际执行的检定项与明确目标。' +
    (extraUpdate ? '正文写明掷骰、加值、总值与结果，是否用了神导术也如实交代，供独立更新读取。' :
      '用一笔 replace /跑团检定/最近检定 登记结果，来源填「暗骰队列」。如实际使用神导术填神导术:true；目标仅在玩家行动和正文都明确指向同一对象时填写该对象原名。');
  const bonusRules = favourable ? ' 主角对这种明确对象的首次属性或技能检定，加熟练加值一次。已用目标：'+
    JSON.stringify(favourable.已用目标)+'。若符合条件，叙事与结果应使用加值后的总值；已用目标由程序登记。' : '';
  return [
    ...(tokens.length ? [{ id:'bg3-v6-scan', role:'system', position:'none', depth:0, should_scan:true, content:tokens.join('\n') }] : []),
    { id:'bg3-v7-dice-queue', role:'system',position:'in_chat',depth:0,should_scan:false,
      content:'[本轮真随机骰池（严格按序取用）] ' + Object.entries(roll()).map(([key,value]) => key+'='+value).join(', ') + checkRules + bonusRules },
    { id:'bg3-choice-intent',role:'system',position:'in_chat',depth:0,should_scan:false,
      content:[scene?.章节 === '序章' && act1PlaceId(scene) === 'pro_pod' && prologueRoute,
        scene && '[本轮场景] '+[sceneDayText(scene),sceneClockText(scene)].filter(Boolean).join(' · '),
        allySummary && '[已记录的临时友方] '+allySummary,
        scene && '叙事沿当前时间和实际同行者继续。明确发生的跨日、临时友方加入或离开须写进正文，只有叙事确实推进时才给新时间。',
        extraUpdate ? '【本卡更新通道】本次由额外 API 同步变量。此处写剧情、行动栏和预设要求的其他内容，省略所有 UpdateVariable 和 JSONPatch 更新块，包括套在其他结算标签内的更新块。' :
          '【本卡更新通道】随正文同步变量。整个回复至多一个 UpdateVariable 块，其中放一组 JSONPatch。若外层预设也列了变量块，将实际更新合在同一块，不重复写。',
        '启用行动栏时遵循以下规则。'+choiceActionRules,
        choiceSpellPrompt(state?.主角,choiceSpells,effectCatalog?.weaponsAndArmor)].filter(Boolean).join('\n') },
    ...(assetPrompt ? [{ id:'bg3-act1-assets',role:'system',position:'in_chat',depth:0,should_scan:false,
      content:'[第一幕试用资产结算]\n' + assetPrompt }] : []),
    ...(adventurePrompt ? [{ id:'bg3-party-adventure',role:'system',position:'in_chat',depth:0,should_scan:false,
      content:adventurePrompt }] : []),
    ...(traitPrompt ? [{id:'bg3-trait-rules',role:'system',position:'in_chat',depth:0,should_scan:false,content:traitPrompt}] : []),
    ...noteQueues.flatMap(([key,id,title]) => {
      const notes = linesOf(queues?.[key]);
      return notes.length ? [{ id, role:'system',position:'in_chat',depth:0,should_scan:false,
        content:'['+title+']\n'+notes.map(note => note.replace(/[<>{}\r\n]/g,' ').slice(0,300)).join('\n') }] : [];
    }),
  ];
}

function filterFailedD20Writes(commands, state) {
  for (let i=commands.length-1;i>=0;i--) {
    const cmd = commands[i];
    const [root,second,third,fourth] = fullPath(cmd.args[0]);
    const actor = root === '主角' ? state.主角 : root === '同伴档案' ? state.同伴档案?.[second] : null;
    const field = root === '主角' ? second : third;
    const itemField = root === '主角' ? third : fourth;
    if (root === '任务与剧情标记') {commands.splice(i,1);continue;}
    if (actor && (!field || field === '关键物品' || field === '持有物品' || field === '物品栏' || field === '金币')) {
      // On a failed locked action no ambiguous transfer or loot writes. Keep
      // known numeric spending and removal so failure can still cost something.
      let next; try { next = JSON.parse(cmd.args.at(-1)); } catch {}
      const decrease = field === '金币' && !itemField && ['set','add'].includes(cmd.type) && typeof next === 'number' &&
        (cmd.type === 'add' ? next < 0 : next <= (actor.金币 ?? 0));
      if (!decrease && cmd.type !== 'delete') {commands.splice(i,1);continue;}
    }
    if (root === '冒险事件') {
      let data; try { data = JSON.parse(cmd.args.at(-1)); } catch {}
      const notLoot = item => item && typeof item.类型 === 'string' && !['取得物品','取得战利品','完成任务','任务完成'].includes(item.类型);
      if (Array.isArray(data)) cmd.args[cmd.args.length-1] = JSON.stringify(data.filter(notLoot));
      else if (cmd.type !== 'delete' && !notLoot(data)) commands.splice(i,1);
    }
  }
}

const isD20ContinuationInput = text => /^(?:继续|继续检定|结算本次检定)[。！!.\s]*$/u.test((text ?? '').trim());

function pendingD20Reply(chat,state,options) {
  const last = chat?.at(-1);
  return Boolean(last && !last.is_user && !last.is_system && !isFirstOpeningTurn(chat) &&
    voluntaryD20(state,chat.at(-2)?.mes) && parseCheckRequest(last.mes ?? '',options).found);
}

function bindProgression({ on, first = on, host, helper, mvu, rules, events, readChannel }) {
  const provisions = new WeakMap();
  const checkWrites = new WeakMap();
  const processed = new WeakSet();
  let stagedCamp;
  let diceTurn;
  let turnPrompts;
  let d20Turn;
  let gatePrompt;
  const scope = {type:'chat'};
  const directRollKey = 'bg3_d20_action_by_branch';
  const directRolls = new WeakMap();
  const requestOptions = state => ({
    skills:rules.skills ?? [],
    partyNames:Object.entries(state?.同伴档案 ?? {}).filter(([,actor])=>actor.位置 === '在队').map(([id])=>id),
  });
  const matchesTurn = (chat,index,turn) => turn?.chat === chat && turn.player && chat[index-1] === turn.player &&
    chat[index] && !chat[index].is_user && !chat[index].is_system && index === chat.length-1 &&
    (!turn.reply || (turn.reply.row === chat[index] && turn.reply.swipe === (chat[index].swipe_id ?? 0)));
  const activeTrial = (chat,index) => matchesTurn(chat,index,d20Turn) ? d20Turn : undefined;
  const waitingReply = (chat,state) => {
    const index = (chat?.length ?? 0)-1;
    return activeTrial(chat,index)?.hold || pendingD20Reply(chat,state,requestOptions(state));
  };
  const mixedStory = chat => {
    const row = chat?.at(-1);
    return row && !row.is_user && !row.is_system && /<bg3-story\b/i.test(row.mes ?? '') &&
      parseStoryReader(row.mes).reason === 'machine-inside';
  };
  const rememberStoryRoll = (chat,index) => {
    if (!/<bg3-story\b/i.test(chat?.[index]?.mes ?? '') || !helper.updateVariablesWith) return;
    const key=d20Branch(chat,index);
    if (!key || helper.getVariables?.(scope)?.bg3_story_d20_branches?.[key]===true) return;
    try {
      helper.updateVariablesWith(vars=>{
        const items=Object.entries(vars.bg3_story_d20_branches??{}).filter(([branch])=>branch!==key);
        return {...vars,bg3_story_d20_branches:Object.fromEntries([...items.slice(-63),[key,true]])};
      },scope);
    } catch {}
  };
  const clean = (variables, commands, reply) => {
    processed.delete(variables);
    const chat = host()?.chat;
    const firstOpening = isFirstOpeningTurn(chat);
    if (mixedStory(chat) || waitingReply(chat,variables.stat_data)) {
      commands.splice(0);
      provisions.delete(variables);
      checkWrites.delete(variables);
      return;
    }
    const receipt = activeTrial(chat,(chat?.length ?? 0)-1)?.record;
    if (receipt && ['失败','大失败'].includes(receipt.result.判定)) filterFailedD20Writes(commands,variables.stat_data);
    if (receipt)
      for (let i=commands.length-1;i>=0;i--)
        if (fullPath(commands[i].args[0])[0] === '跑团检定') commands.splice(i,1);
    protectProgressionCommands(commands,variables.stat_data,firstOpening,firstOpening ? firstOpeningPositions(chat) : {});
    if (typeof reply === 'string') provisions.set(variables,reply);
    const rollCommands = commands.filter(command => fullPath(command.args[0])[0] === '跑团检定');
    const [rollCommand] = rollCommands;
    if (rollCommands.length === 1 && rollCommand.type === 'set' && fullPath(rollCommand.args[0]).join('/') === '跑团检定/最近检定') {
      try { checkWrites.set(variables,JSON.parse(rollCommand.args.at(-1))); } catch { checkWrites.delete(variables); }
    }
  };
  const names = mvu()?.events;
  return [
    first(names?.COMMAND_PARSED ?? 'mag_command_parsed',clean),
    first('mag_command_parsed_for_zod',clean),
    on(names?.VARIABLE_UPDATE_ENDED ?? 'mag_variable_update_ended', (variables,before) => {
      // The engine still owns this transaction and persists the reconciled result to the correct swipe.
      if (!processed.has(variables) && variables.stat_data?.主角 && variables.stat_data?.同伴档案) {
        processed.add(variables);
        const chat = host()?.chat;
        const userIndex = chat?.findLastIndex(item => !item.is_system && item.is_user) ?? -1;
        const message = chat?.[userIndex]?.mes;
        if (before?.stat_data && (mixedStory(chat) || waitingReply(chat,before.stat_data))) {
          variables.stat_data = before.stat_data;
          variables.bg3_turn_delta = [];
          provisions.delete(variables);
          checkWrites.delete(variables);
          return;
        }
        const state = settlePartyExperience(variables.stat_data,rules);
        const assets = reconcileAct1Assets(state,before?.stat_data,isFirstOpeningTurn(chat),message,rules.act1StockNames);
        const strip = text => stripCombatChoices(text?.replace(/<UpdateVariable\b[^>]*>[\s\S]*?(?:<\/UpdateVariable\s*>|$)|<StatusPlaceHolderImpl\s*\/>/gi,'') ?? '').trim();
        const narrative = chat?.slice(userIndex+1).findLast(item => !item.is_system && !item.is_user)?.mes;
        const parsed = provisions.get(variables);
        const extra = mvu()?.isDuringExtraAnalysis?.();
        const rawReply = extra ? strip(narrative) : strip(parsed) || strip(narrative);
        const reply = storyReaderNarrative(rawReply);
        const restricted = act1RequestedId(message) === 'zhent_channel' ? rules.act1StockNames : [];
        const settled = reconcileCombatTurn(assets,before?.stat_data,reply,rules.bladeNote,rules.effectCatalog,restricted);
        const recent = settled.跑团检定?.最近检定;
        const invalidDeathSave = divineFavorRescued(settled,before?.stat_data) && recent?.检定项 === '死亡豁免' &&
          ['主角',settled.主角.姓名].includes(recent.发起人);
        const combat = invalidDeathSave ? {...settled,跑团检定:before.stat_data.跑团检定} : settled;
        const priorFloor = chat?.slice(0,userIndex).findLastIndex(row=>!row.is_user && !row.is_system) ?? -1;
        const accepted = settleAcceptedTraitRoll(combat,before?.stat_data,priorFloor,chat?.[priorFloor]?.swipe_id ?? 0);
        const timingReply=rawReply.replace(/<(think|thinking|reasoning)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
        const timed = {...accepted,世界与场景:reconcileSceneClock(accepted.世界与场景,before?.stat_data?.世界与场景,timingReply)};
        const withAllies = reconcileTemporaryAllies(timed,before?.stat_data,reply);
        variables.stat_data = reconcilePartyAdventure(advanceFactionsAfterUpdate(withAllies,before?.stat_data),
          before?.stat_data,message,reply,isFirstOpeningTurn(chat));
        const declared = checkWrites.get(variables);
        const actual = variables.stat_data.跑团检定?.最近检定;
        const row = chat?.at(-1);
        const trial = activeTrial(chat,(chat?.length ?? 0)-1);
        let verified = false;
        if (trial?.record) {
          variables.stat_data = projectLocalD20(variables.stat_data,trial.record,userIndex+1,row.swipe_id ?? 0);
          verified = true;
        } else if (diceTurn?.chat === chat && diceTurn?.player && diceTurn.player === chat[userIndex] && chat.length === userIndex+2 &&
          row && !row.is_user && !row.is_system && reply && reply === storyReaderNarrative(strip(row.mes))) {
          const swipeId = row.swipe_id ?? 0;
          diceTurn.branch ??= { row,swipeId };
          if (diceTurn.branch.row === row && diceTurn.branch.swipeId === swipeId &&
            declared?.来源 === '暗骰队列' && actual && Object.entries(declared).every(([key,value]) => actual[key] === value)) {
            const turn = { dice:diceTurn.dice, player:message, reply, messageId:userIndex+1, swipeId };
            const settledRoll = settleAutomaticCheck(variables.stat_data,before?.stat_data,actual,turn,rules.skills ?? [],rules.effectCatalog?.weaponsAndArmor);
            verified = settledRoll !== variables.stat_data;
            variables.stat_data = settledRoll;
          }
        }
        if (!verified && before?.stat_data && actual?.来源 === '暗骰队列' &&
            (declared || JSON.stringify(actual) !== JSON.stringify(before.stat_data.跑团检定?.最近检定)))
          variables.stat_data = rejectAutomaticCheck(variables.stat_data,before.stat_data);
        if (verified) rememberStoryRoll(chat,chat.length-1);
        variables.bg3_turn_delta = combatTurnDelta(variables.stat_data,before?.stat_data);
        delete variables.bg3_manual_correction;
        provisions.delete(variables);
        checkWrites.delete(variables);
      }
    }),
    ...(events?.MESSAGE_SENT ? [on(events.MESSAGE_SENT, id => {
      const chat = host()?.chat;
      if (diceTurn?.chat === chat && !diceTurn.player && chat?.[id]?.is_user) diceTurn.player = chat[id];
      if (d20Turn?.chat === chat && !d20Turn.player && chat?.[id]?.is_user)
        d20Turn.plan(chat[id]);
      if (stagedCamp?.chat !== chat || !chat?.[id]?.is_user) return;
      if (id > stagedCamp.index && hudNoteBranch(chat,stagedCamp.index) === stagedCamp.branch)
        phaseTwoCampReadable.set(chat[id],stagedCamp);
      stagedCamp = undefined;
    })] : []),
    ...(events?.MESSAGE_DELETED ? [on(events.MESSAGE_DELETED, () => {
      const chat = host()?.chat;
      if (!Array.isArray(chat) || !helper.updateVariablesWith) return;
      const existing = helper.getVariables?.(scope)?.[directRollKey];
      if (!existing || !Object.keys(existing).length) return;
      const keep = ([id,entry]) => {
        const match = /^(\d+):\d+:[0-9a-z]+:(\d+)$/.exec(id);
        if (!match) return false;
        const priorIndex = Number(match[1]);
        const floorIndex = Number(match[2]);
        if (floorIndex >= chat.length || priorIndex >= floorIndex) return false;
        const priorRow = chat[priorIndex];
        const userRow = chat[floorIndex];
        if (!priorRow || priorRow.is_user || priorRow.is_system) return false;
        if (!userRow?.is_user || userRow.is_system) return false;
        return userRow.mes === entry?.input && (userRow.send_date ?? null) === (entry?.date ?? null);
      };
      if (Object.entries(existing).every(keep)) return;
      try {
        helper.updateVariablesWith(vars => {
          const map = vars?.[directRollKey];
          if (!map) return vars;
          const kept = Object.entries(map).filter(keep);
          if (kept.length === Object.keys(map).length) return vars;
          const next = {...vars};
          if (kept.length) next[directRollKey] = Object.fromEntries(kept);
          else delete next[directRollKey];
          return next;
        },scope);
      } catch {}
    })] : []),
    ...(events?.MESSAGE_RECEIVED ? [first(events.MESSAGE_RECEIVED, id => {
      const chat = host()?.chat;
      const row = chat?.[id];
      const trial = activeTrial(chat,id);
      if (trial && row.mes?.length > 4) {
        trial.reply = {row,swipe:row.swipe_id ?? 0};
        const parsed = parseCheckRequest(row.mes ?? '',requestOptions(trial.before));
        if (trial.review && parsed.ok && voluntaryD20(trial.before,trial.player.mes)) {
          const key = d20Branch(chat,id);
          if (key && helper.getVariables && helper.updateVariablesWith && !mixedStory(chat)) {
            helper.updateVariablesWith(vars => {
              if (vars[d20PendingKey]?.[key]) return vars;
              const record = localD20Record(trial.before,parsed.request,rules.skills ?? [],rules.effectCatalog?.weaponsAndArmor,
                undefined,{player:trial.player.mes,reply:parsed.text});
              return record ? pendingD20Values(vars,key,record) : vars;
            },scope);
          }
        }
      }
      if (!row?.is_user && !row?.is_system && row?.mes?.length > 4) {
        turnPrompts?.uninject();
        turnPrompts = undefined;
        gatePrompt?.uninject();
        gatePrompt = undefined;
      }
    })] : []),
    ...(events?.GENERATION_ENDED ? [on(events.GENERATION_ENDED, async (length) => {
      const chat = host()?.chat;
      const index = length-1;
      const trial = activeTrial(chat,index);
      const api = mvu();
      if (!trial?.record || !trial.reply || !api?.replaceMvuData || !api?.getMvuData ||
          waitingReply(chat,trial.before)) return;
      rememberStoryRoll(chat,index);
      const target = {type:'message',message_id:index};
      const current = api.getMvuData(target);
      const swipe = chat[index].swipe_id ?? 0;
      const lock = current?.stat_data?.跑团检定?.HUD掷骰;
      if (lock?.messageId === index && lock.swipeId === swipe &&
          lock.result.掷骰d20 === trial.record.result.掷骰d20 && lock.result.检定项 === trial.record.result.检定项) return;
      // A finished local result does not depend on the extra model producing a
      // patch. The existing initialized previous snapshot is mandatory.
      const existing = current?.stat_data ? current : api.getMvuData({type:'message',message_id:index-1});
      if (!existing?.stat_data?.主角 || host()?.chat !== chat || activeTrial(chat,index) !== trial) return;
      await api.replaceMvuData({...existing,stat_data:projectLocalD20(existing.stat_data,trial.record,index,swipe)},target);
    })] : []),
    ...(events?.GENERATION_AFTER_COMMANDS ? [on(events.GENERATION_AFTER_COMMANDS, async (type, options, dryRun) => {
      if (dryRun || options?.signal?.aborted || options?.skipWIAN || type === 'quiet' || type === 'impersonate') return;
      if (mvu()?.isDuringExtraAnalysis?.()) return;
      if (!helper.injectPrompts) return;
      const chat = host()?.chat;
      const replacing = ['regenerate','swipe'].includes(type);
      d20Turn = undefined;
      diceTurn = undefined;
      const extraUpdate = readChannel && await readChannel() === '额外模型解析';
      if (host()?.chat !== chat || options?.signal?.aborted) return;
      const player = chat?.findLast(item => !item.is_system && item.is_user);
      const playerReady = replacing || chat?.at(-1)?.is_user ? player : null;
      const playerIndex = playerReady ? chat.lastIndexOf(playerReady) : chat?.length ?? 0;
      const index = chat?.findLastIndex((row,i) => i < playerIndex && !row.is_user && !row.is_system) ?? -1;
      const state = mvu()?.getMvuData({type:'message',message_id:index < 0 ? 'latest' : index})?.stat_data;
      if (!state?.主角 || !state?.世界与场景) return;
      // Never narrate actions from the very reply being replaced. An already
      // appended player message still belongs to the preceding assistant floor.
      const branch = replacing ? null : hudNoteBranch(chat,index);
      const stored = helper.updateVariablesWith ? helper.getVariables?.(scope) : {};
      // Pre-migration bare strings have no verifiable origin. Do not inject them.
      const queues = branch && stored?.bg3_pending_by_branch?.[branch] || {};
      const keys = noteQueues.map(([key]) => key).filter(key => linesOf(queues[key]).length);
      const dice = diceQueue();
      diceTurn = !chat || type === 'continue' ? undefined : { chat, dice,
        player:playerReady };
      let prompts = progressionPrompts(state,queues,() => dice,player?.mes,rules.effectCatalog,rules.choiceSpells,extraUpdate).filter(prompt => prompt.id !== 'bg3-act1-assets');
      if (type !== 'continue') prompts.push({id:'bg3-story-reader-protocol',role:'system',position:'in_chat',depth:0,
        should_scan:false,content:BG3_STORY_READER_PROMPT});
      const d20Prompt = content => ({id:'bg3-d20-adjudication',role:'system',position:'in_chat',depth:0,should_scan:false,content});
      gatePrompt?.uninject();
      gatePrompt = undefined;
      if (events.MESSAGE_SENT && events.MESSAGE_RECEIVED && type !== 'continue' && chat) {
        const pendingKey = d20Branch(chat,index);
        const storedRoll = pendingKey && stored?.[d20PendingKey]?.[pendingKey];
        const pendingText = parseCheckRequest(chat[index]?.mes ?? '',requestOptions(state)).found;
        const sharedDice = prompts.find(prompt=>prompt.id === 'bg3-v7-dice-queue');
        prompts = prompts.filter(prompt=>prompt !== sharedDice);
        const prepare = row => {
          let prompt = sharedDice;
          if (!isFirstOpeningTurn(chat) && (pendingText || voluntaryD20(state,row?.mes))) {
            const ownTrait = linesOf(queues[pendingRollNote]).length > 0;
            const priorChoice = !pendingText && !ownTrait && row && parseCheckIntent(row.mes,requestOptions(state));
            const fromCard = priorChoice &&
              parseChoiceBlock(readChoicePayload(chat[index]?.mes ?? ''),rules.skills ?? [])
                .some(choice=>choice.kind === '检定' && formatChoiceInputText(choice) === row.mes.trim());
            let ticket;
            if (fromCard) {
              const key = pendingKey+':'+chat.indexOf(row);
              const input = row.mes;
              const date = row.send_date ?? null;
              const cached = directRolls.get(row);
              const saved = cached?.key === key ? cached : replacing ? stored?.[directRollKey]?.[key] : null;
              if (saved?.key === key && saved.input === input && saved.date === date) {
                ticket = saved.record;
                if (cached !== saved) directRolls.set(row,saved);
              }
              if (!ticket) {
                ticket = localD20Record(state,priorChoice,rules.skills ?? [],rules.effectCatalog?.weaponsAndArmor,
                  undefined,{direct:true,player:input});
                if (ticket) {
                  const receipt = {key,input,date,record:ticket};
                  directRolls.set(row,receipt);
                  helper.updateVariablesWith?.(vars=>{
                    const entries = Object.entries(vars[directRollKey] ?? {}).filter(([id])=>id !== key);
                    return {...vars,[directRollKey]:Object.fromEntries([...entries.slice(-47),[key,receipt]])};
                  },scope);
                }
              }
            }
            const ready = pendingText && storedRoll && isD20ContinuationInput(row?.mes) ? storedRoll : null;
            const record = ticket || ready;
            d20Turn = {chat,player:row,before:state,review:!pendingText && !ticket && !ownTrait,
              record:record || undefined,hold:Boolean(pendingText && !ready)};
            if (record) prompt = d20Prompt(buildCheckContinuation(record.request,record.result)+
              ' 本回合以已锁定结果为准，不能重掷或再次提交检定。'+
              (extraUpdate ? '' : ' 保留常规结算；即使没有其他变量变化，也按本次确认结果提交一笔最近检定 replace，程序会换成本地记录。'));
            else if (pendingText) prompt = d20Prompt(storedRoll ?
              '上一条裁决待落实。不要叙述此次结果或变动状态；请提醒玩家发送“继续”。' :
              '上一条检定请求无有效程序骰据。不可编写成功或失败，也不要改状态；请提示重新生成上一条检定请求。');
            else if (ownTrait) prompt = d20Prompt('本轮玩家已有确认的检定结果；对该行动只写对应后果，不再次要求检定或掷骰。');
            else prompt = d20Prompt(D20_GATE_PROMPT+'本提示优先于旧式暗骰、选择栏和结算协议。');
          } else d20Turn = undefined;
          gatePrompt?.uninject();
          gatePrompt = helper.injectPrompts([prompt],{once:true});
        };
        if (playerReady) prepare(playerReady);
        else {
          // In native Generate, AFTER_COMMANDS runs before the new user row
          // exists. MESSAGE_SENT is awaited before prompt assembly.
          d20Turn = {chat,player:null,plan:prepare};
        }
      }
      stagedCamp = undefined;
      if (player && (replacing || type === 'continue')) phaseTwoCampReadable.delete(player);
      if (!['regenerate','swipe'].includes(type)) {
        const chat = host()?.chat;
        const lastReply = chat?.findLastIndex(item => !item.is_system && !item.is_user);
        if (lastReply >= 0) {
          const latest = mvu()?.getMvuData({ type:'message',message_id:lastReply });
          if (latest?.bg3_turn_delta?.includes(divineFavorRescueNote)) prompts.push({
            id:'bg3-divine-favor',role:'system',position:'in_chat',depth:0,should_scan:false,
            content:divineFavorRescueNote+' 从主角仍清醒、未倒地的状态接续，无须为上一击补做死亡豁免或扣次。',
          });
          if (latest?.bg3_manual_correction?.swipe === (chat[lastReply].swipe_id ?? 0)) prompts.push({
            id:'bg3-manual-correction',role:'system',position:'in_chat',depth:0,should_scan:false,
            content:'[玩家人工纠错同步] 玩家已确认当前面板的修正，请从现有数值继续。已经结算的行动、消耗和奖励无需再处理。',
          });
        }
      }
      const injected = helper.injectPrompts(prompts,{ once:true });
      turnPrompts = injected;
      if (keys.length) {
        try {
          helper.updateVariablesWith(variables => {
            const next = { ...variables };
            const branches = { ...variables.bg3_pending_by_branch };
            delete branches[branch];
            if (Object.keys(branches).length) next.bg3_pending_by_branch = branches;
            else delete next.bg3_pending_by_branch;
            return next;
          },scope);
        } catch (error) {
          injected.uninject();
          throw error;
        }
        // Extra analysis can run after normal injections disappear. Keep a
        // branch check even after the user row is known, including continue.
        if (keys.includes(pendingCampNote)) {
          const notes = linesOf(queues[pendingCampNote]).map(note => note.replace(/[<>{}\r\n]/g,' ').slice(0,300));
          const row = chat[index];
          const record = { chat,index,branch,notes,continuing:type === 'continue',row,swipe:row.swipe_id ?? 0 };
          if (player && (record.continuing || chat.indexOf(player) > index)) phaseTwoCampReadable.set(player,record);
          else stagedCamp = record;
        }
      }
    })] : []),
  ];
}

const versionEntryTitle = '[版本标记] 请勿修改';
function worldbookVersion(entries) {
  return entries?.find(entry => (entry.comment ?? entry.name) === versionEntryTitle)?.content?.trim();
}

function toHostWorldbook(entries) {
  return entries.map(entry => {
    const e = entry.extensions;
    return { uid:entry.id,name:entry.comment,enabled:entry.enabled,content:entry.content,probability:e.probability,
      strategy:{ type:entry.constant ? 'constant' : 'selective',keys:entry.keys,
        keys_secondary:{ logic:['and_any','not_all','not_any','and_all'][e.selectiveLogic] ?? 'and_any',
          keys:entry.secondary_keys }, scan_depth:e.scan_depth },
      position:{ type:['before_character_definition','after_character_definition','before_author_note','after_author_note',
        'at_depth','before_example_messages','after_example_messages','outlet'][e.position] ?? 'before_character_definition',
        role:['system','user','assistant'][e.role] ?? 'system',depth:e.depth,order:entry.insertion_order },
      recursion:{ prevent_incoming:e.exclude_recursion,prevent_outgoing:e.prevent_recursion,delay_until:null },
      effect:{ sticky:null,cooldown:null,delay:null },extra:{ source_id:e.source_id,recipient:e.recipient,matchWholeWords:e.match_whole_words } };
  });
}

function mergeBoundWorldbook(old, versioned) {
  const idOf = entry => entry.extra?.source_id ?? entry.extensions?.source_id;
  const managed = new Map(versioned.map(entry => [idOf(entry),entry]));
  const byName = new Map(versioned.map(entry => [entry.name,entry]));
  const updates = /^WB-CORE-04[A-C]?$/;
  const switches = new Set(['WB-CORE-03','WB-CORE-08','WB-CORE-09']);
  const legacyUpdate = old.find(entry => entry.uid === 1004 && entry.name === '[mvu_update] 变量最小更新规则');
  const oldUpdate = old.find(entry => idOf(entry) === 'WB-CORE-04') ?? legacyUpdate;
  const used = new Set(old.map(entry => entry.uid));
  let nextUid = Math.max(0,...[...used].filter(Number.isInteger),...versioned.map(entry => entry.uid)) + 1;
  const merged = old.flatMap(entry => {
    const key = idOf(entry);
    const candidate = byName.get(entry.name);
    const identified = managed.get(key) ?? (entry === legacyUpdate ? managed.get('WB-CORE-04') : undefined);
    const current = identified && (entry.uid === identified.uid || entry.name === identified.name) ? identified :
      !key && candidate && (entry.uid === candidate.uid || entry.name === versionEntryTitle) ? candidate : null;
    if (!current) return [entry];
    managed.delete(idOf(current));
    byName.delete(current.name);
    return [{ ...current,uid:entry.uid ?? current.uid,
      enabled:switches.has(idOf(current)) || updates.test(idOf(current)) ? entry.enabled ?? current.enabled : current.enabled }];
  });
  for (const entry of managed.values()) merged.push({
    ...entry, uid:used.has(entry.uid) ? nextUid++ : entry.uid,
    ...(updates.test(idOf(entry)) && typeof oldUpdate?.enabled === 'boolean' ? {enabled:oldUpdate.enabled} : {}),
  });
  return merged;
}

async function reviewWorldbook({ name, api, entries, archive, choose, storage, current, now = Date.now, manual = false, onSaved }) {
  const version = archive?.version ?? worldbookVersion(entries);
  if (!name || !version || !api.getWorldbook) return 'unavailable';
  const key = 'bg3-worldbook-dismiss:' + JSON.stringify([name,version]);
  if (!manual && storage?.getItem(key)) return 'muted';
  const old = await api.getWorldbook(name);
  if (!current()) return 'changed';
  if (worldbookVersion(old) === version) return 'current';
  const decision = await choose(worldbookVersion(old),version);
  if (!current()) return 'changed';
  if (decision === 'mute') { storage?.setItem(key,'1'); return 'muted'; }
  if (decision !== 'update') return 'skipped';
  if (archive?.load) {
    try {
      const downloaded = await archive.load();
      entries = downloaded.entries;
      if (downloaded.version !== version || entries?.length !== archive.count ||
          worldbookVersion(entries) !== version) throw new Error('世界书版本或条数不符');
      toHostWorldbook(entries);
    } catch {
      throw new Error('未能下载新版世界书文件，已取消更新，你的旧世界书未被改动。');
    }
  } else if (archive) {
    const bytes = Uint8Array.from(atob(archive.data),character => character.charCodeAt(0));
    entries = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  }
  if (!current()) return 'changed';
  const backup = name+' · 更新前备份 · '+now();
  const snapshot = await api.getWorldbook(name);
  if (!current()) return 'changed';
  if (!await api.createWorldbook(backup,snapshot)) throw new Error('旧世界书未能备份，已停止更新。');
  if (!current()) return 'changed';
  const next = mergeBoundWorldbook(snapshot,toHostWorldbook(entries));
  await api.replaceWorldbook(name,next);
  const saved = await api.getWorldbook(name);
  if (worldbookVersion(saved) !== version || saved.length !== next.length)
    throw new Error(`新版世界书回读未通过，旧书已备份为「${backup}」。`);
  onSaved?.(backup);
  return 'updated';
}

function bindWorldbookReview({ host, api, storage, notice, archive, signal }) {
  let running = false;
  let rerun = false;
  const retry = async (manual = false) => {
    if (running) { rerun = true; return; }
    const context = host();
    const name = api.getCharWorldbookNames?.('current')?.primary;
    if (!context || !name) return;
    const selected = context.characterId;
    const current = () => !signal?.aborted && String(host()?.characterId) === String(selected) && api.getCharWorldbookNames('current')?.primary === name;
    running = true;
    try {
      const result = await reviewWorldbook({ name, api, archive, storage, current, manual:manual === true,
        onSaved:backup => notice?.success?.(`世界书已更新，旧书已备份为「${backup}」。`),choose:async (oldVersion,newVersion) => {
        if (!context.callGenericPopup || !context.POPUP_TYPE?.CONFIRM || !api.createWorldbook || !api.replaceWorldbook) {
          notice?.warning?.('角色世界书版本不同。当前宿主缺少备份更新所需接口，请在酒馆手动备份后更新。');
          return 'skip';
        }
        const versionText = value => /^[a-z0-9.-]{1,64}$/i.test(value ?? '') ? value : '无可读版本标记';
        const result = await context.callGenericPopup(`当前绑定 ${versionText(oldVersion)}，卡片内置 ${versionText(newVersion)}。继续会先备份，再更新卡片条目，保留自写条目。`,context.POPUP_TYPE.CONFIRM,'',{
          okButton:'这次先不更新',cancelButton:'关闭',customButtons:['更新世界书','本版本不再提醒'],
        });
        return result === 2 ? 'update' : result === 3 ? 'mute' : 'skip';
      } });
      if (result === 'current' && manual === true) notice?.success?.('当前绑定的世界书已是卡片内置版本。');
    } catch (error) { notice?.error?.(error.message); }
    finally { running = false; }
    if (rerun) { rerun = false; return retry(); }
  };
  return retry;
}

const CLASS_ALIAS = {
  "邪术师": "魔契师",
  "灵能师": "灵能使",
  "地狱骑士": "邪狱使",
  "枪手": "铳士",
};

const CLASS_EXTRAS = {
  "魔契师": ["魔契师-魔能祈唤选项"],
  "术士": ["术士-超魔法选项"],
  "灵能使": ["灵能使-灵能才赋选项","灵能使法术列表"],
  "血猎手": ["血猎手-血咒"],
  "邪狱使": ["邪狱使-禁令恩惠"],
  "铳士": ["铳士-战技选项"],
};

const SUBCLASS_ALIAS = {
  "邪术师::旧日支配者": "魔契师-旧日支配者宗主",
  "邪术师::至高妖精": "魔契师-至高妖精宗主",
  "野蛮人::狂战士": "野蛮人-狂战士道途",
  "邪术师::不死宗主": "魔契师-死灵宗主",
  "邪术师::深海宗主": "魔契师-深海意志宗主(5E)",
  "邪术师::不朽宗主": "魔契师-不朽者宗主(5E)",
  "邪术师::巨灵宗主": "魔契师-巨灵宗主(5E)",
  "邪术师::残魂宗主": "魔契师-契灵宗主",
  "邪术师::遗神邪术师": "魔契师-契灵宗主",
  "邪术师::遗神契主": "魔契师-契灵宗主",
  "邪术师::群灵宗主": "魔契师-众首宗主(5E)",
  "邪术师::大愚者宗主": "魔契师-愚神宗主",
  "战士::冠军勇士": "战士-勇士",
  "战士::符文骑士": "战士-符文骑士(5E)",
  "战士::回音骑士": "战士-回音骑士(5E)",
  "战士::武士": "战士-武士(5E)",
  "战士::骑兵": "战士-骁骑士",
  "战士::紫龙骑士": "战士-紫龙骑士",
  "战士::古冢守卫": "战士-陵墓守卫",
  "圣武士::征服之誓": "圣武士-征服之誓(5E)",
  "圣武士::救赎之誓": "圣武士-救赎之誓(5E)",
  "圣武士::守望之誓": "圣武士-守望之誓(5E)",
  "圣武士::王冠之誓": "圣武士-王冠之誓(5E)",
  "圣武士::公海之誓": "圣武士-远洋之誓(5E)",
  "圣武士::狂热之誓": "圣武士-狂热之誓(5E)",
  "圣武士::贵族巨灵之誓": "圣武士-巨灵贵族之誓",
  "圣武士::噬魔之誓": "圣武士-饮咒之誓(5E)",
  "圣武士::法卫之誓": "圣武士-护法之誓",
  "法师::塑能学派": "法师-塑能师",
  "法师::预言学派": "法师-预言师",
  "法师::防护学派": "法师-防护师",
  "法师::死灵学派": "法师-死灵师",
  "法师::咒法学派": "法师-咒法师",
  "法师::惑控学派": "法师-惑控师",
  "法师::幻术学派": "法师-幻术师",
  "法师::变化学派": "法师-变化师",
  "法师::咏刃学派": "法师-剑咏者",
  "法师::时魔法": "法师-时间魔法(5E)",
  "法师::重力魔法": "法师-重力魔法(5E)",
  "法师::战争魔法": "法师-战争魔法(5E)",
  "法师::抄录师": "法师-书士会(5E)",
  "法师::血魔法": "法师-血魔法(5E)",
  "牧师::暮光领域": "牧师-暮光领域(5E)",
  "牧师::和平领域": "牧师-和平领域(5E)",
  "牧师::锻造领域": "牧师-锻造领域(5E)",
  "牧师::秩序领域": "牧师-秩序领域(5E)",
  "牧师::血之领域": "牧师-鲜血领域(5E)",
  "牧师::月之领域": "牧师-月亮领域(5E)",
  "牧师::暗影领域": "牧师-暗影领域(5E)",
  "牧师::野心领域": "牧师-芭图: 野心领域(5E)",
  "牧师::团结领域": "牧师-欧柯塔: 团结领域(5E)",
  "牧师::力量领域": "牧师-罗纳斯: 力量领域(5E)",
  "牧师::狂热领域": "牧师-哈佐蕾: 热忱领域",
  "牧师::社群领域": "牧师-团队领域(5E)",
  "游荡者::浪客": "游荡者-风流剑客(5E)",
  "游荡者::幻影": "游荡者-鬼魅",
  "游荡者::审讯者": "游荡者-调查员(5E)",
  "游荡者::策士": "游荡者-策士(5E)",
  "游荡者::斥候": "游荡者-斥候(5E)",
  "游荡者::死亡三神之裔": "游荡者-三神门徒",
  "游荡者::蛛行潜伏者": "游荡者-蛛网追猎者",
  "游荡者::冷面外科医": "游荡者-残戮行医(5E)",
  "游荡者::窃魔者": "游荡者-窃法者",
  "野蛮人::荒蛮之心": "野蛮人-兽心道途",
  "野蛮人::狂野魔法": "野蛮人-狂野魔法道途(5E)",
  "野蛮人::先祖守卫": "野蛮人-先祖守卫道途(5E)",
  "野蛮人::野兽道途": "野蛮人-野兽道途(5E)",
  "野蛮人::巨人道途": "野蛮人-巨人道途(5E)",
  "野蛮人::风暴先驱": "野蛮人-风暴先驱道途",
  "野蛮人::战狂": "野蛮人-战狂道途(5E)",
  "野蛮人::肌肉法师道途": "野蛮人-法师道途",
  "野蛮人::巨像道途": "野蛮人-巨像道途(5E)",
  "游侠::群聚守护者": "游侠-集群牧者(5E)",
  "游侠::龙骑游侠": "游侠-龙兽守卫(5E)",
  "游侠::视界行者": "游侠-边界行者(5E)",
  "游侠::怪物杀手": "游侠-怪物杀手(5E)",
  "游侠::空骸守望者": "游侠-幽邃戍卫",
  "吟游诗人::剑刃学院": "吟游诗人-剑舞学院(5E)",
  "吟游诗人::雄辩学院": "吟游诗人-雄辩学院(5E)",
  "吟游诗人::魅惑学院": "吟游诗人-魅心学院",
  "吟游诗人::创生学院": "吟游诗人-创造学院(5E)",
  "吟游诗人::低语学院": "吟游诗人-低语学院(5E)",
  "吟游诗人::魂灵学院": "吟游诗人-精魂学院",
  "吟游诗人::悲剧学院": "吟游诗人-悲剧学院(5E)",
  "吟游诗人::安魂学院": "吟游诗人-安魂学院(5E)",
  "吟游诗人::月亮学院": "吟游诗人-皓月学院",
  "吟游诗人::面具学院": "吟游诗人-面具学院(5E)",
  "术士::龙族血脉": "术士-龙族术法",
  "术士::风暴术士": "术士-风暴术法(5E)",
  "术士::狂野魔法": "术士-狂野术法",
  "术士::畸变心智": "术士-畸变术法",
  "术士::发条灵魂": "术士-时械术法",
  "术士::神圣之魂": "术士-神圣之魂(5E)",
  "术士::暗影魔法": "术士-幽影术法",
  "术士::月之术法": "术士-月之术法(5E)",
  "术士::符文之子": "术士-符文之子(5E)",
  "术士::污化术士": "术士-亵渎术法",
  "德鲁伊::孢子结社": "德鲁伊-孢子结社(5E)",
  "德鲁伊::野火结社": "德鲁伊-野火结社(5E)",
  "德鲁伊::梦境结社": "德鲁伊-梦境结社(5E)",
  "德鲁伊::牧羊人结社": "德鲁伊-牧人结社(5E)",
  "德鲁伊::枯萎结社": "德鲁伊-枯朽结社(5E)",
  "德鲁伊::护存结社": "德鲁伊-恩护结社",
  "德鲁伊::柳条结社": "德鲁伊-柳艺结社",
  "武僧::四象宗": "武僧-四🔥象❄️武🫧者⚡️",
  "武僧::慈悲宗": "武僧-命流武者",
  "武僧::剑圣宗": "武僧-剑圣宗(5E)",
  "武僧::星界自身": "武僧-星我宗(5E)",
  "武僧::醉拳宗": "武僧-醉拳武者",
  "武僧::升龙宗": "武僧-神龙宗(5E)",
  "武僧::日魂宗": "武僧-日魂宗(5E)",
  "武僧::长死宗": "武僧-永亡宗(5E)",
  "武僧::钴魂宗": "武僧-钴魂宗(5E)",
  "武僧::秘术宗": "武僧-秘术武者",
  "奇械师::复苏师": "奇械师-苏生师",
  "血猎手::幽灵杀手教团": "血猎手-弑灵圣约",
  "血猎手::亵渎之魂教团": "血猎手-渎魂圣约",
  "血猎手::狼人教团": "血猎手-化狼圣约",
  "血猎手::突变体教团": "血猎手-突变圣约",
  "灵能师::变形师": "灵能使-蜕变使",
  "灵能师::空间扭曲师": "灵能使-裂空使",
  "灵能师::念动师": "灵能使-念动使",
  "灵能师::心灵感应师": "灵能使-传心使",
  "地狱骑士::痛苦骑士": "邪狱使-恐惧屠戮者",
  "地狱骑士::暗影大师": "邪狱使-影宗",
  "地狱骑士::契约建筑师": "邪狱使-筑灭师",
  "地狱骑士::鲜血领主": "邪狱使-猩红骑士",
  "枪手::决斗神枪手": "铳士-死瞳客",
  "枪手::魔导符文枪手": "铳士-魔弹客",
};

const FEAT_ALIAS = {
  "警觉": "【起源专长】警戒",
  "警戒": "【起源专长】警戒",
  "战地施法者": "【通用专长】战地施法者",
  "幸运": "【起源专长】幸运",
  "演员": "【通用专长】演员",
  "健壮": "【起源专长】健壮",
  "巨武器大师": "【通用专长】巨武器大师",
  "神射手": "【通用专长】神射手",
  "妖精触及": "【通用专长】妖精触碰",
  "暗影触及": "【通用专长】影界触碰",
  "心灵感应": "【通用专长】心灵感应",
  "敏锐观察": "【通用专长】观察力",
  "哨兵": "【通用专长】哨兵",
  "技能专家": "【通用专长】技艺专家",
  "魔导学徒": "【起源专长】魔法学徒",
  "元素行家": "【通用专长】元素掌控",
  "灵活移动": "【通用专长】飙速跑者",
  "耐力": "【通用专长】耐性",
  "韧性": "【通用专长】耐性",
};

const ruleTitlePrefix = '[mvu_plot][规则层] ';
const featCategories = ['【通用专长】','【起源专长】','【战斗风格专长】','【传奇恩惠专长】'];
const shortClass = value => String(value ?? '').split(/[（(/]/,1)[0].trim();
const knownTitle = (map, key) => Object.hasOwn(map,key) ? map[key] : undefined;

function activatedRuleIds(state, rules) {
  const ids = new Set();
  const names = new Map(rules.filter(entry => entry.comment.startsWith(ruleTitlePrefix))
    .map(entry => [entry.comment.slice(ruleTitlePrefix.length),entry.uid]));
  const activate = (...titles) => {
    const title = titles.find(name => names.has(name));
    if (title) ids.add(names.get(title));
  };
  const actors = [state?.主角, ...Object.values(state?.同伴档案 ?? {}).filter(person => person?.位置 === '在队')];
  for (const actor of actors) {
    for (const [rawClass, info] of Object.entries(actor?.职业等级 ?? {})) {
      const cls = shortClass(rawClass);
      const name = knownTitle(CLASS_ALIAS,cls) ?? cls;
      activate(name);
      if (name !== '术士' || info?.等级 >= 2) {
        for (const extra of knownTitle(CLASS_EXTRAS,name) ?? []) activate(extra);
      }
      if (!info?.子职) continue;
      const sub = shortClass(info.子职);
      activate(name + '-' + info.子职.trim(), knownTitle(SUBCLASS_ALIAS,cls + '::' + sub), name + '-' + sub);
    }
    const feats = actor?.已选专长;
    for (const raw of Array.isArray(feats) ? feats : String(feats ?? '').split(/[、,，]/)) {
      const full = String(raw).trim();
      const base = full.replace(/^【[^】]+专长】\s*/, '').split(/[（(【/·]/,1)[0].trim();
      if (base) activate(full, ...featCategories.map(category => category + full),
        knownTitle(FEAT_ALIAS,base), ...featCategories.map(category => category + base));
    }
  }
  return ids;
}

function activateBoundRules(lores, book, state) {
  if (!book || !state?.主角) return;
  const scopes = [lores.characterLore,lores.globalLore,lores.chatLore,lores.personaLore];
  const entries = scopes.flat().filter(entry => entry?.world === book);
  const controller = entries.find(entry => entry.uid === 1008 && entry.comment === '[mvu_plot][系统] D&D 规则层按需激活');
  if (!controller || controller.disable) return;
  const ids = activatedRuleIds(state, entries);
  for (const scope of scopes) {
    for (const [index,entry] of (scope ?? []).entries()) {
      if (entry.world !== book || !ids.delete(entry.uid)) continue;
      // Keep this in the host scan batch so MVU can apply its native recipient filter.
      scope[index] = { ...entry, disable:false, constant:true };
    }
  }
}

const mvuChannelTitle = '[config_override]';
const mvuInlineChannel = '随AI输出';
const mvuExtraChannel = '额外模型解析';

function mvuChannelDocument(book) {
  const matches = Object.entries(book?.entries ?? {}).filter(([,entry]) =>
    entry.disable === true && entry.comment?.trim().toLowerCase() === mvuChannelTitle);
  if (matches.length > 1) throw new Error('绑定书有多条 MVU 配置。请先在 MVU 设置中处理重复条目。');
  const [key, entry] = matches[0] ?? [];
  const config = entry ? JSON.parse(entry.content) : {};
  if (!config || typeof config !== 'object' || Array.isArray(config) ||
      ('额外模型解析配置' in config && (!config.额外模型解析配置 ||
        typeof config.额外模型解析配置 !== 'object' || Array.isArray(config.额外模型解析配置)))) {
    throw new Error('绑定书的 MVU 配置格式无效。请先在 MVU 设置中修正。');
  }
  return {key,entry,config};
}

function bookMvuChannel(book, settings) {
  return mvuChannelDocument(book).config.更新方式 ?? settings?.更新方式 ?? mvuInlineChannel;
}

function setBookMvuChannel(book, channel) {
  const {key,entry,config} = mvuChannelDocument(book);
  const uid = entry?.uid ?? Math.max(-1,...Object.keys(book.entries).map(Number).filter(Number.isFinite)) + 1;
  const content = JSON.stringify({
    ...config,
    更新方式:channel,
    额外模型解析配置:{...config.额外模型解析配置,启用自动请求:channel === mvuExtraChannel},
  },null,2);
  const target = {uid,comment:mvuChannelTitle,disable:true,key:[],keysecondary:[],selective:true,
    constant:false,order:100,position:1,depth:4,role:0,scanDepth:2,probability:100,useProbability:true,
    preventRecursion:true,excludeRecursion:true,matchWholeWords:false};
  return {...book,entries:{...book.entries,[key ?? uid]:{...target,...entry,content}}};
}

function sharedMvuWorldbook(host, api, name) {
  if (!Array.isArray(host?.characters) || !api?.getCharWorldbookNames || !api?.getGlobalWorldbookNames)
    return '当前宿主无法查清世界书绑定范围。';
  if (api.getGlobalWorldbookNames().includes(name)) return '这本书也作为全局世界书启用。请先为本卡单独绑定一份。';
  for (const [index,character] of host.characters.entries()) {
    if (String(index) === String(host.characterId) || !character?.avatar) continue;
    const {primary,additional} = api.getCharWorldbookNames(character.avatar);
    if (primary === name || additional.includes(name)) return '这本书也绑定给了其他角色。请先为本卡单独绑定一份。';
  }
  return '';
}

function isBg3MvuBook(book) {
  return Object.values(book?.entries ?? {}).some(entry =>
    entry.comment === '[版本标记] 请勿修改' && entry.content?.startsWith('bg3-tabletop-mvu-'));
}

const updateCoreTitle = '[mvu_update][mvu_plot] 变量最小更新核心';
const updateSceneTitles = ['战斗、检定与遭遇更新','装备、炼金、休整与资产更新','同伴、任务、势力与地图探索'];
const bg3UpdateEntries = new Map([
  [updateCoreTitle,[1004,'WB-CORE-04']],
  ...updateSceneTitles.map((title,index) => [
    '[mvu_update][mvu_plot][场景] '+title,[1010+index,'WB-CORE-04'+'ABC'[index]],
  ]),
]);

function matchesBg3MvuEntry(entry, uid, sourceId) {
  const id = entry.source_id ?? entry.extensions?.source_id ?? entry.extra?.source_id;
  return id ? id === sourceId : Number(entry.uid) === uid;
}

function routeBg3MvuEntries(lores, book, channel) {
  if (channel !== mvuExtraChannel) return;
  for (const [index,entry] of (lores.characterLore ?? []).entries()) {
    if (entry.world !== book || entry.disable) continue;
    const update = bg3UpdateEntries.get(entry.comment);
    if (update && matchesBg3MvuEntry(entry,...update)) {
      lores.characterLore[index] = {...entry,comment:entry.comment.replace('[mvu_plot]','')};
      continue;
    }
    if (matchesBg3MvuEntry(entry,1001,'WB-CORE-01') &&
        entry.comment === '[mvu_plot][系统] 博德之门3 跑团DM口径与检定规则') {
      lores.characterLore[index] = {...entry,content:entry.content.replace(
        /\n+【(?:参战单位补丁格式|地图登记)】[\s\S]*?(?=\n\n|$)/g,'')};
    }
    if (matchesBg3MvuEntry(entry,1009,'WB-CORE-09') &&
        entry.comment === '[mvu_plot][可选] BG3 对话与行动选择栏') {
      lores.characterLore[index] = {...entry,content:entry.content.replace(
        '每次叙事正文收尾之后、`\x3cUpdateVariable>` 块之前，','每次叙事正文收尾之后，')};
    }
  }
}

function normalizeBg3MvuReply(message, channel) {
  const updates = /\x3cUpdateVariable\b[^>]*>((?:(?!\x3c\/?UpdateVariable\b)[\s\S])*)\x3c\/UpdateVariable\s*>/gi;
  if (channel === mvuExtraChannel) return message.replace(updates,'').trimEnd();
  const blocks = [...message.matchAll(updates)];
  if (blocks.length < 2) return message;
  const keep = blocks.find(block => {
    const json = block[1].match(/\x3cJSONPatch\b[^>]*>([\s\S]*?)\x3c\/JSONPatch\s*>/i)?.[1];
    try { return json && Array.isArray(JSON.parse(json)); } catch { return false; }
  }) ?? blocks[0];
  return message.replace(updates,(block,body,offset) => offset === keep.index ? block : '').trimEnd();
}

// Presentation only: no host access, markup evaluation, dice or variable writes.
// Offsets refer to the original UTF-16 string, including any CRLFs. Consumers must
// treat prefix/suffix as opaque host data and render all fields as TEXT.
const storyEffects = new Set('sword bow martial water fire ice earth wind thunder shadow poison heal detox holy barrier summon artifact magic'.split(' '));
const storyNoResult = new Set(['heal','detox','holy','barrier','summon','artifact']);
const storyKinds = new Set('sword ranged armor accessory artifact potion material scroll treasure quest other'.split(' '));
const storyQualities = new Set('unknown common fine rare precious legendary'.split(' '));

// One pass across the whole message. Protected regions cannot open a story,
// close one, supply a check, or create an acquisition. A half-written private
// region remains private through EOF. No host template expansion occurs here.
function storyRegions(raw) {
  const events = [];
  const token = /<\s*(\/?)\s*(bg3-story|(?:thinking|think|reasoning|analysis)(?:[_-][\w-]+)?|summary|comment|bbs_start|bbs_end|imgthink|image|bg3_choices|BG3CheckRequest|BG3CheckResult|UpdateVariable|JSONPatch|StatusPlaceHolderImpl|details|example|pre|code)\b[^<>\n]{0,200}>|\x60{1,}|~{3,}|image###/gi;
  let match;
  while ((match = token.exec(raw))) {
    let end = token.lastIndex;
    const start = match.index, name = (match[2] || '').toLowerCase();
    if (name === 'bg3-story') {
      const exact = /^<\/?bg3-story\s*>$/i.test(match[0]);
      events.push({start,end,kind:!exact?'invalid':match[1]?'close':'open'});
      continue;
    }
    let kind = 'private';
    if (!name) {
      const img = /^image###$/i.test(match[0]);
      kind = img ? 'image' : 'example';
      const close = img ? '###' : match[0], i = raw.indexOf(close, end);
      if (i >= 0) end = i + close.length;
      else if (!img && close.length < 3) continue;
      else end = raw.length;
    } else {
      if (name === 'image') kind = 'image';
      if (['example','pre','code','details'].includes(name)) kind = 'example';
      if (!match[1] && name !== 'statusplaceholderimpl' && !/\/\s*>$/.test(match[0])) {
        // Match the same closing name, not just the first unrelated closing tag.
        const bound = new RegExp('<\\s*(/?)\\s*' + name + '\\b[^<>\\n]{0,200}>','gi');
        bound.lastIndex = end;
        let pair, depth = 1;
        while ((pair = bound.exec(raw))) {
          if (pair[1]) depth--;
          else if (!/\/\s*>$/.test(pair[0])) depth++;
          if (!depth) break;
        }
        end = depth ? raw.length : bound.lastIndex;
      }
      if (['updatevariable','jsonpatch','bg3_choices','bg3checkrequest','bg3checkresult','statusplaceholderimpl'].includes(name)) kind = 'machine';
    }
    token.lastIndex = end;
    events.push({start,end,kind});
  }
  return events;
}

function storyInline(text) {
  const tokens = [], pattern = /\*\*([^*\n]{1,320})\*\*|\*([^*\n]{1,320})\*|(「[^「」\n]{1,600}」|『[^『』\n]{1,600}』|“[^“”\n]{1,600}”)|(（[^（）\n]{1,320}）)/gu;
  let m, first = 0;
  while ((m = pattern.exec(text))) {
    if (first < m.index) tokens.push({type:'text',text:text.slice(first,m.index)});
    tokens.push({type:m[1]?'strong':m[2]?'em':m[3]?'quote':'aside',text:m[1]||m[2]||m[3]||m[4]});
    first = pattern.lastIndex;
  }
  if (first < text.length) tokens.push({type:'text',text:text.slice(first)});
  return tokens;
}

function storyProse(text, literal = false) {
  const style = /^（[^（）]+）$/u.test(text) ? 'thought' : /^【[^【】]+】$/u.test(text) ? 'notice' :
    /^[>＞]/.test(text) ? 'letter' : /^[\u3400-\u9fff]{1,8}(?:—+|～+|~+|…+)[！!？?]*$/u.test(text) ? 'sfx' : '';
  return {type:'prose',text,style,inline:literal ? [{type:'text',text}] : storyInline(text),literal};
}

function storyPlain(lines, blocks) {
  for (const raw of lines.split(/\r\n?|\n/u)) {
    const text = raw.trim();
    if (!text) continue;
    const m = text.match(/^(?:\{([^{}<>\n]{1,64})\}|【([^【】<>\n]{1,64})】)\s*(?:（([^（）\n]{1,80})）)?\s*[:：]?\s*(?:「(.*?)」|『(.*?)』|“(.*?)”|"([^"]*?)")(.*)$/u);
    if (m && (m[1] || m[2]).trim()) {
      blocks.push({type:'dialogue',name:(m[1] || m[2]).trim(),text:m[4]||m[5]||m[6]||m[7]||'',note:m[3]||'',translation:'',lang:''});
      if (m[8].trim()) blocks.push(storyProse(m[8].trim()));
    } else if (/^\*{3}(?:\s|[·・•]|$)/u.test(text)) {
      blocks.push({type:'separator',text:text.slice(3).replace(/^\s*[·・•]?\s*/u,'')});
    } else blocks.push(storyProse(text));
  }
}

function storyAttributes(s) {
  const a = {};
  const pattern = /\b(type|name|power|result|actor|user|title|from|to|lang)\s*=\s*(?:"([^"<>\n]{0,180})"|'([^'<>\n]{0,180})'|“([^”<>\n]{0,180})”|([^\s'"<>]{1,100}))/gi;
  for (const m of s.matchAll(pattern)) {
    const key = m[1].toLowerCase();
    if (!Object.hasOwn(a,key)) a[key] = (m[2] || m[3] || m[4] || m[5] || '').trim();
  }
  return a;
}

function storyField(x, max = 180) {
  if (typeof x !== 'string' || x.length > max || /[\x00-\x08\x0b\x0c\x0e-\x1f<>]/u.test(x)) return '';
  return x.trim();
}

function storyItem(x) {
  const name = storyField(x?.name,96), quantity = x?.quantity ?? 1;
  if (!name || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999999) return null;
  const actor = storyField(x.actor,64);
  if (x.actor != null && !actor) return null;
  return {name,quantity,actor,kind:storyKinds.has(x.kind)?x.kind:'other',quality:storyQualities.has(x.quality)?x.quality:'unknown',
    status:['discovered','obtained','identified'].includes(x.status)?x.status:'discovered',
    description:storyField(x.description,580),price:storyField(x.price,80)};
}

function storyTradeSide(value) {
  if (value == null || value === '') return '';
  if (typeof value === 'string') return storyField(value,320) || null;
  if (!Array.isArray(value) || value.length > 32) return null;
  const rows = value.map(x => typeof x === 'string' ? storyField(x) : storyItem(x));
  if (!rows.length) return '';
  return rows.every(Boolean) ? rows : null;
}

function storyCard(type,text,attrs,parsed) {
  const {blocks} = parsed;
  const parts = text.split('|').map(s=>s.trim());
  const prior = blocks.at(-1);
  if (type === 'env') {
    if (parts.length !== 3 || !parts.every(v => storyField(v,64))) return false;
    if (!parsed.env.place) parsed.env = {place:parts[0],time:parts[1],weather:parts[2]};
  } else if (type === 'tone') {
    if (!storyField(text,40)) return false;
    if (!parsed.tone) parsed.tone = text;
  } else if (type === 'translation') {
    if (prior?.type !== 'dialogue' || prior.translation || !text) return false;
    prior.lang = /^(en|ja|ko|de)$/i.test(attrs.lang) ? attrs.lang.toLowerCase() : '';
    prior.translation = text;
  } else if (type === 'action') {
    const effect = storyEffects.has(attrs.type) ? attrs.type : 'magic';
    const result = !storyNoResult.has(effect) && ['hit','crit','block','miss'].includes(attrs.result) ? attrs.result : '';
    blocks.push({type,text,effect,actor:attrs.actor||attrs.user||'',name:attrs.name||'',
      power:/^[123]$/.test(attrs.power) ? Number(attrs.power) : 2,result,inline:storyInline(text)});
  } else if (type === 'item' || type === 'trade') {
    if (text.length > 32768) return false;
    let data;
    try { data = JSON.parse(text); } catch { return false; }
    if (type === 'item') {
      const list = Array.isArray(data)?data:[data];
      if (!list.length || list.length > 64) return false;
      const items = list.map(storyItem);
      if (!items.every(Boolean)) return false;
      blocks.push({type,text,items});
    } else {
      const give = storyTradeSide(data?.give), get = storyTradeSide(data?.get);
      if (give === null || get === null || (!give && !get)) return false;
      blocks.push({type,text,trade:{with:storyField(data.with),give,get,balance:storyField(data.balance),note:storyField(data.note,480)}});
    }
  } else if (type === 'letter' || type === 'notice') {
    blocks.push({type,text,attrs:type === 'letter'?{to:attrs.to||'',from:attrs.from||''}:{title:attrs.title||'',from:attrs.from||''}});
  } else if (type === 'check-display') {
    if (text || blocks.some(b => b.type === 'check')) return false;
    blocks.push({type:'check',text:''});
  } else {
    if (!parts[0] || (type === 'status' && parts.length < 3) || (type === 'quest' && parts.length < 2)) return false;
    blocks.push({type,text,parts});
  }
  return true;
}

// Walk sibling tags in order. Never pair an opening tag across another card.
// A broken card is preserved as literal text instead of swallowing later prose.
function storyParseSegment(segment, parsed) {
  const tag = /<(\/?)bg3-(env|tone|translation|action|item|trade|status|scene|time|quest|letter|notice|check-display)\b([^<>\n]{0,800})>/gi;
  const {blocks} = parsed;
  let cursor = 0, pending = null, m;
  function literal(s) {
    parsed.degraded = true;
    if (s.trim()) blocks.push(storyProse(s.trim(),true));
  }
  while ((m = tag.exec(segment))) {
    const name = m[2].toLowerCase();
    const value = segment.slice(cursor,m.index);
    if (pending && m[1] && pending.type === name && !m[3].trim()) {
      const text = value.trim();
      if ((!text && name !== 'check-display') || !storyCard(name,text,pending.attrs,parsed)) {
        literal(name === 'check-display' ? '〔未核实的检定提示〕' : value);
      }
      pending = null;
    } else {
      if (pending) { literal(pending.raw + value); pending = null; }
      else storyPlain(value,blocks);
      if (m[1]) literal(m[0]);
      else if (/\/\s*$/.test(m[3])) {
        if (name !== 'check-display') literal(m[0]);
        else if (!storyCard(name,'',{},parsed)) parsed.degraded = true;
      } else pending = {type:name,raw:m[0],attrs:storyAttributes(m[3])};
    }
    cursor = tag.lastIndex;
  }
  if (pending) literal(pending.raw + segment.slice(cursor));
  else storyPlain(segment.slice(cursor),blocks);
}

function parseStoryReader(raw) {
  raw = typeof raw === 'string' ? raw : '';
  const parsed = {ok:false,reason:'missing',body:'',prefix:'',suffix:'',start:-1,end:-1,
    env:{place:'',time:'',weather:''},tone:'',blocks:[],degraded:false};
  const events = storyRegions(raw);
  const roots = events.filter(x=>['open','close','invalid'].includes(x.kind));
  const open = roots[0], close = roots[1];
  const valid = roots.length === 2 && open.kind === 'open' && close.kind === 'close';
  const mixed = valid && events.some(x=>x.kind === 'machine' && x.start >= open.end && x.start < close.start);
  const start = valid ? open.end : 0, end = valid ? close.start : raw.length;
  if (valid) {
    parsed.start = open.start;
    parsed.end = close.end;
    parsed.prefix = raw.slice(0,open.start);
    parsed.suffix = raw.slice(close.end);
    parsed.ok = !mixed;
    parsed.reason = mixed ? 'machine-inside' : '';
  } else if (roots.length) parsed.reason = roots.length > 2 ? 'ambiguous' : 'malformed';
  let cursor = start;
  const pieces = [];
  function normal(s) {
    pieces.push(s);
    if (parsed.ok) storyParseSegment(s,parsed);
  }
  for (const event of events) {
    if (event.start < start || event.start >= end) continue;
    normal(raw.slice(cursor,event.start));
    const marker = raw.slice(event.start,event.end);
    if (event.kind === 'image') {
      // Opaque integration handle only. No URL resolution or prompt execution.
      pieces.push(marker);
      if (parsed.ok) parsed.blocks.push({type:'image',marker,text:'插图'});
    } else if (event.kind === 'example') {
      pieces.push(marker);
      if (parsed.ok) parsed.blocks.push(storyProse(marker,true));
    } else pieces.push('\n');
    cursor = event.end;
  }
  normal(raw.slice(cursor,end));
  parsed.body = pieces.join('').trim();
  if (parsed.ok && !parsed.blocks.length) {
    parsed.ok = false;
    parsed.reason = 'empty';
  }
  if (!parsed.ok) parsed.blocks = parsed.body ? [storyProse(parsed.body,true)] : [];
  return parsed;
}

// For legacy evidence checks only: an item/trade sticker, a quotation or a
// displayed die is never by itself evidence of what happened in the story.
// The original message must remain the source for control/patch processing.
function storyReaderNarrative(raw) {
  const parsed = parseStoryReader(raw);
  if (!parsed.ok) return parsed.reason === 'missing' && !/<\s*\/?bg3-/i.test(parsed.body) ?
    parsed.body.replace(/<\/?[a-z][\w:-]*(?:\s[^<>]*)?>/gi,'') : '';
  return parsed.blocks.filter(b => b.type === 'action' || (b.type === 'prose' && !b.literal && !b.style))
    .map(b=>b.text).join('\n');
}

// Rendering instructions only; this is not an MVU rule or a second model.
const BG3_STORY_READER_PROMPT = [
  '【剑湾旅记 · 正文显示协议】剧情回复使用一对独占行的 <bg3-story> 与 </bg3-story>。开局表单、纯设置和指令问答不包裹。预设如有 game/content 外壳，正文根块可位于其内，但不得重复包裹。正文仍按现有 DM 规则，不替玩家决定。',
  '自然段写旁白；角色对话独占一行：{影心}「先看看门锁。」；同一角色用一致的已知称呼。玩家确实已说出的台词才可显示。仅在玩家要求双语时，于该对白后附 <bg3-translation lang="en">译文</bg3-translation>（en/ja/ko/de）。心理独白用全角括号；不额外输出思考链。',
  '以下均可缺省，只有发生才用，每个标签独占一行，禁止嵌套：<bg3-env>地点类型|时间|天气</bg3-env>（时间沿用 stat_data.世界与场景.具体时间，未记录时回退到 stat_data.世界与场景.时间段；露天地表天气可用晴/阴/雨/雷雨/雪/雾/沙尘/大风，阿弗纳斯/螺壳舰/幽暗地域/墓穴等非露天地表场景填写实际气氛如火烬/幽暗或留空，不要硬写晴），<bg3-tone>短气氛</bg3-tone>；小转场用 *** · 场景名；重要转场用 <bg3-scene>地点|说明</bg3-scene>。实际发生的时间跳转可用 <bg3-time>日期和24小时钟点|说明</bg3-time>，未知的部分留空；跨日从正文交代并同步日数。',
  '关键招式实际发动才写 <bg3-action type="fire" name="火焰箭" actor="盖尔" power="2" result="hit">换行、真实动作正文、换行</bg3-action>。类型：sword/bow/martial/water/fire/ice/earth/wind/thunder/shadow/poison/heal/detox/holy/barrier/summon/artifact/magic；力度1/2/3，攻击结果hit/crit/block/miss，拿不准省略，不因演出假造结果。每条至多三段。检定仅在程序已有当前行动裁决时，在尝试和后果之间独立写空标记 <bg3-check-display/>，不重复骰点。',
  '物品 <bg3-item>内写独立一行 JSON：{"name":"旧短剑","kind":"sword","quality":"unknown","status":"discovered","quantity":1,"description":"缺了一角"}，也可用数组，独立行闭合。状态 obtained/discovered/identified；未鉴定不得泄露品阶、真名或属性。交易 <bg3-trade> 内写 {"with":"商人","give":"6 金币","get":[{"name":"治疗药水","quantity":1}],"note":"已议价"}，独立行闭合；不写推测余额。两种标签都不能作为 MVU 入账证据；实际拾取、交易须用普通旁白明确写出角色与动作。',
  '状态 <bg3-status>角色|受伤/恢复/异常/增益/消耗/成长|结果</bg3-status>，任务 <bg3-quest>接取/更新/完成/失败|任务名|说明</bg3-quest>；只写实际事件。书面原文放 <bg3-letter from="署名" to="收信人"> 或 <bg3-notice title="标题" from="发布者"> 的独立开闭行之间。已有插件插图标记保留在正文段落之间，不发明 URL；只使用已经启用的插件要求的格式。',
  '不要输出任意 HTML、脚本、代码围栏或模板宏。先关闭 </bg3-story>，再按本卡既有机制处理 <BG3CheckRequest>（如果等待裁决，它是正文后唯一请求，不给结果、选项和更新）、<bg3_choices>、状态栏占位与 <UpdateVariable>（仅由当前通道规定是否输出、置于末尾）。正文标签不改剧情约束、MVU 或 D20 优先级。',
].join('\n');


const storyReaderBundle = (() => {

// Read-only interface to the host. Message and MVU content are never edited here.
const readerStart = '.bg3-story-edge-start,.custom-bg3-story-edge-start';
const readerEnd = '.bg3-story-edge-end,.custom-bg3-story-edge-end';
const readerName = value => typeof value === 'string' ? value.normalize('NFKC').trim() : '';
const readerCount = (actor,name) => (Array.isArray(actor?.关键物品) ? actor.关键物品 : [])
  .reduce((n,item) => n + (readerName(item?.名称) === name && Number.isSafeInteger(item.数量) ? item.数量 : 0),0);
function readerActors(state,label) {
  if (!state) return [];
  const name = readerName(label);
  if (!name) return [state.主角,...Object.values(state.同伴档案 ?? {})].filter(Boolean);
  if (name === '主角' || name === readerName(state.主角?.姓名)) return state.主角 ? [state.主角] : [];
  return Object.entries(state.同伴档案 ?? {}).filter(([key,value]) => readerName(key) === name || readerName(value?.姓名) === name).map(([,value])=>value);
}
function readerStock(state,name,who) {
  return readerActors(state,who).reduce((n,actor) => n + readerCount(actor,name),0);
}
function readerTradeSide(side,state,before,sign) {
  const rows = Array.isArray(side) ? side : [side];
  if (!rows.length) return false;
  return rows.every(row => {
    const label = typeof row === 'string' ? row : row?.text ?? row?.name;
    const gold = typeof label === 'string' && label.trim().match(/^([1-9]\d{0,6})\s*(?:枚\s*)?金币$/u);
    if (gold) return Number.isSafeInteger(state.主角?.金币) && Number.isSafeInteger(before.主角?.金币) &&
      state.主角.金币 - before.主角.金币 === sign * Number(gold[1]);
    const qty = Number(row?.quantity);
    return typeof row === 'object' && readerName(row?.name) && Number.isSafeInteger(qty) && qty > 0 &&
      (readerStock(state,readerName(row.name)) - readerStock(before,readerName(row.name))) * sign >= qty;
  });
}
function confirmStoryBlock(block, state, before) {
  if (!state?.主角 || !before?.主角 || !block) return false;
  if (block.type === 'item') {
    if (!block.items?.length) return false;
    const totals=new Map();
    for(const item of block.items) {
      const name=readerName(item.name), who=readerName(item.actor);
      if (item.status!=='obtained'||!name||!Number.isSafeInteger(item.quantity)||item.quantity<1) return false;
      const key=JSON.stringify([name,who]);
      totals.set(key,(totals.get(key)??0)+item.quantity);
    }
    for(const [key,quantity] of totals) {
      const [name,who]=JSON.parse(key);
      if (readerStock(state,name,who)-readerStock(before,name,who)<quantity) return false;
    }
    return true;
  }
  if (block.type === 'quest') {
    const [kind,name] = block.parts ?? [];
    const old = before.任务与剧情标记?.活跃任务?.[name];
    const next = state.任务与剧情标记?.活跃任务?.[name];
    if (!next || JSON.stringify(old) === JSON.stringify(next)) return false;
    return kind === '完成' ? next.状态 === '已完成' : kind === '失败' ? next.状态 === '失败' :
      kind === '接取' ? !old && next.状态 === '进行中' : kind === '更新' && Boolean(old);
  }
  if (block.type === 'trade' && block.trade) {
    const {give,get} = block.trade;
    return Boolean(give || get) && (!give || readerTradeSide(give,state,before,-1)) &&
      (!get || readerTradeSide(get,state,before,1)) && !block.trade.balance;
  }
  if (block.type==='status') {
    const [label,kind,text]=block.parts??[];
    const lhs=readerActors(before,label),rhs=readerActors(state,label);
    if (!readerName(label)||lhs.length!==1||rhs.length!==1) return false;
    const hp=/(?:HP|生命(?:值)?)\s*([+＋−－-])\s*(\d{1,4})/iu.exec(text??'');
    if (hp&&['受伤','恢复'].includes(kind)) {
      const gain=/[+＋]/u.test(hp[1]);
      const value=rhs[0].生命值?.当前-lhs[0].生命值?.当前;
      return gain===(kind==='恢复') && value===Number(hp[2])*(gain?1:-1)&&value!==0;
    }
  }
  // A narrative description can be more specific than a numeric HP delta. Do
  // not claim its exact detail was committed.
  return false;
}

function storyCheckDetail(state,index,swipe) {
  const lock = state?.跑团检定?.HUD掷骰;
  const r = lock?.result;
  if (lock?.messageId !== index || lock?.swipeId !== swipe || !r ||
      ![r.掷骰d20,r.难度DC,r.总值].every(Number.isSafeInteger) || r.掷骰d20<1 || r.掷骰d20>20 ||
      !['成功','失败','大成功','大失败'].includes(r.判定)) return undefined;
  const text = [r.发起人,r.检定项,'d20 '+r.掷骰d20,'总计 '+r.总值+' / DC '+r.难度DC,r.判定].filter(Boolean).join(' · ');
  return {
    text,
    actor: typeof r.发起人 === 'string' ? r.发起人 : '',
    skill: typeof r.检定项 === 'string' ? r.检定项 : '',
    d20: r.掷骰d20,
    modifier: Number.isSafeInteger(r.修正值) ? r.修正值 : r.总值 - r.掷骰d20,
    total: r.总值,
    dc: r.难度DC,
    outcome: r.判定,
    mode: ['优势','劣势'].includes(r.模式) ? r.模式 : '',
    guidance: Boolean(r.神导术),
    target: typeof r.目标 === 'string' ? r.目标 : '',
  };
}

function storyCheckProjection(state,index,swipe) {
  return storyCheckDetail(state,index,swipe)?.text;
}

function readerSection(marker, box) {
  let element = marker;
  while (element.parentElement && element.parentElement !== box) element = element.parentElement;
  return element.parentElement === box ? element : null;
}
function readerBounds(box) {
  const starts = box.querySelectorAll(readerStart), ends = box.querySelectorAll(readerEnd);
  if (starts.length !== 1 || ends.length !== 1 || starts[0].closest('pre,code') || ends[0].closest('pre,code')) return null;
  const start = readerSection(starts[0],box), end = readerSection(ends[0],box);
  if (!start || !end || start === end || !start.contains(starts[0]) || !end.contains(ends[0])) return null;
  const nodes = [];
  for (let n=start.nextSibling; n; n=n.nextSibling) {
    if (n===end) return {start,end,nodes};
    nodes.push(n);
  }
  return null;
}
function readerNativeImages(nodes,window) {
  const images=[];
  for (const node of nodes) {
    if (node.nodeType!==1) continue;
    for (const el of [...(node.matches('img')?[node]:[]),...node.querySelectorAll('img')]) {
      const src = el.getAttribute('src');
      if (!src) continue;
      // Included-file and plugin-returned images only. Never auto-fetch a URL
      // emitted as an instruction in a model's story tag.
      try {
        const u = new URL(src,window.location.href);
        if (u.origin === window.location.origin && /^\/(?:user\/images|images|files)\/[^?#]+/i.test(u.pathname)) images.push(u.pathname);
      } catch {}
    }
  }
  return images;
}

function storyPortraitOptions(catalog, originals, blocks, state, chapter) {
  const alternateAvatars = Object.create(null), avatars = Object.create(null);
  const player = state?.主角;
  for (const {type,name} of blocks) {
    if (type !== 'dialogue' || Object.hasOwn(avatars,name)) continue;
    avatars[name] = Object.hasOwn(originals||{},name) ? originals[name] : '';
    const speaker = readerName(name);
    const isPlayer = speaker === '主角' || speaker === readerName(player?.姓名);
    const identity = isPlayer && player ? player.原作起源ID : speaker;
    const actor = state?.同伴档案?.[identity];
    if (actor?.来源 === '自定义同伴') continue;
    if (chapter === '序章' && !(isPlayer && player?.原作起源ID) &&
        !['影心','莱埃泽尔'].includes(identity) && !['在队','营地'].includes(actor?.位置)) continue;
    if (identity === '邪念') {
      if (actor?.来源 !== '起源同伴' || actor.种族 !== '龙裔（白色龙裔）' ||
          !actor.当前顾虑或秘密?.includes('路线：官方默认')) continue;
      avatars[name] = originals?.['dark-urge'] || '';
    }
    if (!Object.hasOwn(catalog,identity)) continue;
    const variants = catalog[identity];
    // Read only the floor's known state. An upcoming punishment or an act
    // transition alone does not establish that either portrait has changed.
    const stage = readerName(actor?.个人线阶段);
    const revealed = variants.revealed && stage.split(/[，。；！？,;!?]/u).some(part => {
      if (/尚未|没有|并未|从未|可能|将|若|如果|威胁|恢复|褪去|消失/u.test(part)) return false;
      if (identity === '威尔') return /^(?:有角|长角魔裔)$|(?:已经|已)长(?:出)?角|长出了角|被米佐拉(?:变成|化为)长角|已受米佐拉.*长角/u.test(part.trim());
      return identity === '影心' && chapter === '第三幕' && /^(?:白发|银发)$|(?:头发|发色)(?:已|已经|变成了|染成了)[^。]{0,5}(?:白|银)|(?:已|已经)(?:换成|染成)(?:白发|银发)/u.test(part.trim());
    });
    alternateAvatars[name] = (revealed && variants.revealed) || variants.default;
  }
  return {avatars,alternateAvatars};
}

function bindStoryReader({win,host,mvu,listen,events,parse,render,mountFx,css,avatars,alternatePortraits={},trustedAvatars,branchKey,checkBranches}) {
  const doc=win.document;
  const records=new Map(), pending=new Set(), retryTimers=new Set();
  let alive=true, style, observer, observed, job, currentChat, currentId, currentScope, all=true;
  const localStyle=()=>{
    if (style?.isConnected) return;
    style=doc.createElement('style');
    style.textContent=css+'\n.bg3-story-native[hidden]{display:none!important}.bg3-story-edge-start,.bg3-story-edge-end{display:none!important}';
    doc.head.append(style);
  };
  const reset=(box)=>{
    const old=records.get(box);
    if (!old) return;
    old.ui?.destroy?.();
    if (old.native?.isConnected) old.native.replaceWith(...old.native.childNodes);
    old.root?.remove();
    records.delete(box);
  };
  const latestId=chat=>chat?.findLastIndex(row=>!row.is_user&&!row.is_system) ?? -1;
  const stat=id=>{
    try {
      if (id>=0) return mvu()?.getMvuData?.({type:'message',message_id:id});
    } catch {}
  };
  const go=(ctx,id,force=false)=>{
    const chat=ctx?.chat,row=chat?.[id],floor=observed?.querySelector('.mes[mesid="'+id+'"]'),box=floor?.querySelector('.mes_text');
    if (!row || row.is_user || row.is_system || !box) return;
    if (box.closest('.mes')!==floor || floor.querySelector('.edit_textarea') || box.closest('.is-editing')) {reset(box);return;}
    const old=records.get(box);
    if (old&&!old.root.isConnected) reset(box);
    if (!box.querySelector(readerStart) && !box.querySelector(readerEnd)) {reset(box);return;}
    const text=String(row.mes??'');
    const swipe=row.swipe_id??0,history=id!==latestId(chat);
    const floorData=stat(id), snapshot=floorData?.stat_data;
    const priorId=chat.slice(0,id).findLastIndex(x=>!x.is_user&&!x.is_system), before=stat(priorId)?.stat_data;
    const parsed=records.get(box)?.text===text ? records.get(box).parsed : parse(text);
    if (!parsed.ok) {reset(box);return;}
    const rootOld=records.get(box);
    const bounds=readerBounds(box);
    if (!bounds) {reset(box);return;}
    const candidates=readerNativeImages(rootOld?.native ? [...rootOld.native.childNodes] : bounds.nodes,win);
    const imageSlots=parsed.blocks.filter(block=>block.type==='image').length;
    const images=candidates.length===imageSlots ? candidates : [];
    const safeScope=String(ctx.groupId??ctx.characters?.[ctx.characterId]?.avatar??'bg3');
    const waiting=/^\s*<BG3CheckRequest>/im.test(parsed.suffix??'');
    const keyForBranch=branchKey?.(chat,id);
    const checkDetail=keyForBranch && checkBranches?.()?.[keyForBranch]===true ? storyCheckDetail(snapshot,id,swipe) : undefined;
    const check=checkDetail?.text;
    const ok=parsed.blocks.map(block=>!waiting && confirmStoryBlock(block,snapshot,before));
    const scene=snapshot?.世界与场景??before?.世界与场景;
    const portraitState=snapshot??before;
    const portraits=storyPortraitOptions(alternatePortraits,avatars,parsed.blocks,portraitState,portraitState?.世界与场景?.章节);
    const options={history,scope:'bg3:'+safeScope,playerName:snapshot?.主角?.姓名??before?.主角?.姓名,chapter:scene?.章节,
      region:scene?.当前区域,location:displayMapLocation(scene?.当前地点),time:sceneClockText(scene),period:scene?.时间段,
      date:sceneDayText(scene),
      check,checkDetail,pending:waiting,images,...portraits,trustedAvatars,mountFx,onRefresh:()=>go(host(),id,true),
      thoughts:[...String(parsed.prefix??'').matchAll(/<(think|thinking|reasoning)\b[^>]*>([\s\S]{0,30000}?)<\/\1\s*>/gi)].slice(0,2).map(match=>match[2]),
      confirmed:(_block,index)=>ok[index]===true};
    const key=JSON.stringify([swipe,history,options.playerName,options.chapter,options.region,options.location,options.time,options.period,options.date,checkDetail,ok,images,portraits]);
    if (!force && rootOld?.text===text && rootOld.key===key) return;
    // On late commit retain the nodes that the host originally rendered;
    // disabling or changing card scripts can always restore the native view.
    reset(box);
    const live=readerBounds(box);
    if (!live) return;
    localStyle();
    const root=doc.createElement('div'),native=doc.createElement('div');
    native.className='bg3-story-native'; native.hidden=true;
    root.className='bg3-story-mount';
    live.start.after(root,native);
    for (const child of live.nodes) native.append(child);
    try {
      const ui=render(root,{...parsed,env:{...parsed.env,place:displayMapLocation(parsed.env.place)}},options);
      records.set(box,{ui,root,native,text,key,parsed});
    } catch (e) {
      native.replaceWith(...native.childNodes);root.remove();
      win.console?.warn?.('[剑湾旅记] 已回退到正文原文',e?.message);
    }
  };
  const process=()=>{
    job=undefined;
    if (!alive) return;
    const chatRoot=doc.querySelector('#chat');
    if (chatRoot!==observed) {
      observer?.disconnect();observed=chatRoot;all=true;
      if (observed) observer?.observe(observed,{childList:true,subtree:true,attributes:true,attributeFilter:['src','mesid'],characterData:true});
    }
    const ctx=host();
    if (!ctx?.chat || !observed) return;
    const id=ctx.chatId,scope=ctx.groupId??ctx.characterId;
    if (currentChat!==ctx.chat || currentId!==id || currentScope!==scope) {
      for (const box of records.keys()) reset(box);
      currentChat=ctx.chat;currentId=id;currentScope=scope;all=true;
    }
    for (const box of records.keys()) if (!box.isConnected) reset(box);
    if (all) for (const floor of observed.querySelectorAll('.mes[mesid]')) {
      const id=Number(floor.getAttribute('mesid')); if (Number.isInteger(id)) pending.add(id);
    }
    all=false;pending.add(latestId(ctx.chat));
    for (const id of pending) if (id>=0) go(ctx,id);
    pending.clear();
  };
  const schedule=id=>{
    if (!alive) return;
    if (Number.isInteger(id)) pending.add(id); else all=true;
    job ??= win.requestAnimationFrame(process);
  };
  observer=typeof win.MutationObserver==='function' ? new win.MutationObserver(changes=>{
    for (const change of changes) {
      const node=change.target.nodeType===1 ? change.target : change.target.parentElement;
      if (node?.closest('.bg3-story-mount')) continue;
      const floor=node?.closest('.mes[mesid]');
      schedule(floor ? Number(floor.getAttribute('mesid')) : undefined);
    }
  }) : null;
  const eventKeys=['CHARACTER_MESSAGE_RENDERED','MESSAGE_RECEIVED','MESSAGE_UPDATED','MESSAGE_EDITED','MESSAGE_SWIPED',
    'MESSAGE_DELETED','CHAT_CHANGED','MORE_MESSAGES_LOADED','GENERATION_ENDED','GENERATION_STOPPED'];
  const listeners=[];
  for (const key of eventKeys) if (events?.[key]) listeners.push(listen(events[key],id=>{
    const target=/^MESSAGE_|^CHARACTER_MESSAGE/.test(key) && Number.isInteger(id) ? id : undefined;
    schedule(target);
    if (/GENERATION_ENDED|MESSAGE_RECEIVED|MESSAGE_SWIPED/.test(key)) delayed(target);
  }));
  function delayed(id) {
    for (const ms of [180,850,2300]) {
      const t=win.setTimeout(()=>{retryTimers.delete(t);schedule(id);},ms);retryTimers.add(t);
    }
  }
  // The native variable event can precede persistence, especially with the
  // extra model. Re-check after that event, without reading somebody else's floor.
  listeners.push(listen('mag_variable_update_ended',()=>{schedule(latestId(host()?.chat));delayed(latestId(host()?.chat));}));
  // An imported chat can render old floors before the variable engine is available.
  listeners.push(listen('global_Mvu_initialized',()=>schedule()));
  schedule();
  return {stop(){
    if (!alive) return;
    alive=false;observer?.disconnect();
    if (job!==undefined) win.cancelAnimationFrame(job);
    for (const t of retryTimers) win.clearTimeout(t);
    for (const listener of listeners) listener?.stop?.();
    for (const box of records.keys()) reset(box);
    style?.remove();
  }};
}


// Read-only story projection. Only caller-provided receipts/URLs are trusted.
// This module deliberately has no chat, network, dice, variable or prompt API.
function renderStoryReader(root, parsed, options = {}) {
  const d = root.ownerDocument, win = d.defaultView;
  const article = el('article', 'bg3-journal'), flow = el('div', 'bj-flow');
  let alive = true, fx, panel, showRaw = false, toolsOpen = false, cancelImage, prefs, editorSeq = 0;
  const scope = 'bg3.journal.v1:' + String(options.scope || 'local');
  const waiting = !!(options.pending || options.check?.pending);
  const fonts = {
    serif: '"Noto Serif SC","Source Han Serif SC","Songti SC","STSong",Georgia,serif',
    sans: 'system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif',
    kai: 'KaiTi,STKaiti,"Kaiti SC",serif',
  };
  const themes = { parchment: '羊皮昼', obsidian: '曜石夜' };
  const modes = { standard: '标准', smooth: '流畅', lite: '省电', static: '静态' };
  const frames = { plain: '素面', silver: '古铜双环', thorn: '藤枝', ember: '余烬', star: '星冠' };
  const portraits = { original: '原先头像', anime: '二次元立绘' };
  const languages = { both: '双语', original: '仅中文', fold: '折叠外语' };
  const defaults = {
    parchment: { nameColor: '#744324', textColor: '#302920', translationColor: '#52655e', accent: '#947343' },
    obsidian: { nameColor: '#e2be84', textColor: '#eae0d0', translationColor: '#9dbab6', accent: '#c8a062' },
  };
  const valid = (dict, key, alt) => Object.hasOwn(dict, key) ? key : alt;
  const clamp = (n, min, max, def) => Number.isFinite(+n) ? Math.max(min, Math.min(max, +n)) : def;
  const str = v => typeof v === 'string' || typeof v === 'number' ? String(v) : '';
  const clean = v => str(v).trim();
  const color = (s, def) => /^#[0-9a-f]{6}$/i.test(s) ? s : def;
  const reduced = win.matchMedia?.('(prefers-reduced-motion: reduce)');
  const raster = s => typeof s === 'string' && s.length < 1_500_000 && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(s) ? s : '';
  function url(s) {
    if (!s || typeof s !== 'string') return '';
    if (s.startsWith('data:')) return raster(s);
    if (s.length > 4096 || !/^https:\/\/|^\/(?![\/\\])/i.test(s)) return '';
    try {
      const u = new URL(s, d.baseURI);
      return !u.username && !u.password && (u.protocol === 'https:' || u.origin === win.location.origin && u.protocol === 'http:') ? u.href : '';
    } catch { return ''; }
  }
  function el(tag, cls, text) {
    const n = d.createElement(tag); if (cls) n.className = cls;
    if (text !== undefined) n.textContent = str(text); return n;
  }
  function button(label, fn, cls = '') {
    const n = el('button', cls, label); n.type = 'button'; n.addEventListener('click', fn); return n;
  }
  function select(label, dict, value, change) {
    const n = el('select'); n.setAttribute('aria-label', label);
    for (const [v, t] of Object.entries(dict)) { const o = el('option', '', t); o.value = v; n.append(o); }
    n.value = value; if (change) n.addEventListener('change', () => change(n.value)); return n;
  }
  function entry(v = {}) {
    v = v || {};
    const base = defaults.parchment;
    return {
      font: valid({ ...fonts, inherit: '' }, v.font, 'inherit'),
      size: clamp(v.size, 14, 32, 18),
      frame: valid(frames, v.frame, 'silver'),
      nameColor: color(v.nameColor, base.nameColor),
      textColor: color(v.textColor, base.textColor),
      translationColor: color(v.translationColor, base.translationColor),
      accent: color(v.accent, base.accent),
      image: raster(v.image),
      portrait: valid(portraits, v.portrait, 'original'),
      x: clamp(v.x, 0, 100, 50),
      y: clamp(v.y, 0, 100, 50),
      zoom: clamp(v.zoom, 1, 4, 1),
    };
  }
  function sanitize(v) {
    const people = Object.create(null);
    for (const [name, p] of Object.entries(v?.people || {}).slice(0, 200)) if (name.length <= 100 && name.trim()) people[name] = entry(p);
    return {
      version: 1, format: 'bg3-journal', people,
      theme: valid(themes, v?.theme, 'parchment'),
      font: valid(fonts, v?.font, 'serif'),
      size: clamp(v?.size, 14, 28, 18),
      leading: clamp(v?.leading, 1.4, 2.6, 1.85),
      language: valid(languages, v?.language, 'both'),
      quality: valid(modes, v?.quality, 'standard'),
      motion: v?.motion !== false,
    };
  }
  function load() { try { return sanitize(JSON.parse(win.localStorage.getItem(scope))); } catch { return sanitize(); } }
  prefs = load();
  const notice = el('div', 'bj-note'); notice.setAttribute('role', 'status');
  function save() {
    try {
      win.localStorage.setItem(scope, JSON.stringify(prefs)); notice.textContent = '';
      win.dispatchEvent(new win.CustomEvent('bg3-journal-prefs', { detail: scope })); return true;
    } catch { notice.textContent = '浏览器未能保存设置，本页仍可用。请导出装扮包。'; return false; }
  }
  function sync() { if (!alive || panel) return; prefs = load(); apply(); }
  function syncEvent(e) { if (e.detail === scope) sync(); }
  function storage(e) { if (e.key === scope) sync(); }
  const members = [...new Set((parsed.blocks || []).filter(b => b.type === 'dialogue').map(b => b.name).filter(Boolean))];
  const alternateAvatar = name => Object.hasOwn(options.alternateAvatars || {}, name) ? options.alternateAvatars[name] : '';
  function resolveColor(value, key, theme) {
    if (theme === 'obsidian' && value.toLowerCase() === defaults.parchment[key]) return defaults.obsidian[key];
    return value;
  }
  function face(name, p, preview = false) {
    const mask = el('span', 'bj-mask', Array.from(name)[0] || '◇');
    mask.dataset.frame = p.frame;
    mask.style.setProperty('--bj-accent', resolveColor(p.accent, 'accent', prefs.theme));
    const avatar = Object.hasOwn(options.avatars || {}, name) ? options.avatars[name] : '';
    const original = options.trustedAvatars ? avatar : url(avatar);
    const alternate = p.portrait === 'anime' && alternateAvatar(name);
    const anime = !p.image && (options.trustedAvatars ? alternate : url(alternate));
    const src = p.image || anime || original;
    if (anime) mask.dataset.portrait = 'anime';
    if (src) {
      const image = el('img'); image.alt = ''; image.referrerPolicy = 'no-referrer';
      image.loading = preview || src.startsWith('data:') ? 'eager' : 'lazy'; image.decoding = 'async';
      const position = (y, originY = y) => {
        image.style.objectPosition = p.x + '% ' + y + '%';
        image.style.transformOrigin = p.x + '% ' + originY + '%';
      };
      image.addEventListener('error', () => {
        if (anime && original) {
          image.addEventListener('error', () => image.remove(), { once: true });
          delete mask.dataset.portrait;
          position(p.y);
          image.style.transform = 'scale(' + p.zoom + ')';
          image.src = original;
        } else image.remove();
      }, { once: true });
      image.draggable = false;
      image.src = src; mask.append(image);
      // Watercolor anime portraits are 2:3 full/three-quarter figures; default y=50 maps to 18% with a gentle top-anchored bust scale so horns, hair ornaments and faces stay framed.
      const mappedY = anime ? (p.y <= 50 ? p.y * 0.36 : 18 + (p.y - 50) * 1.64) : (p.y === 50 && !p.image ? 18 : p.y);
      const originY = anime && p.y <= 50 ? Math.max(0, (p.y - 50) * 0.36) : mappedY;
      const scale = anime ? +(p.zoom * 1.28).toFixed(3) : p.zoom;
      position(mappedY, originY);
      image.style.transform = 'scale(' + scale + ')';
    }
    return mask;
  }
  function stylePerson(row, name, p, theme = prefs.theme) {
    const btn = row.querySelector('.bj-avatar'); if (btn) btn.replaceChildren(face(name, p));
    row.style.setProperty('--bj-name', resolveColor(p.nameColor, 'nameColor', theme));
    row.style.setProperty('--bj-speech', resolveColor(p.textColor, 'textColor', theme));
    row.style.setProperty('--bj-foreign', resolveColor(p.translationColor, 'translationColor', theme));
    row.style.setProperty('--bj-type', fonts[p.font] || fonts[prefs.font]);
    row.style.setProperty('--bj-px', p.size + 'px');
    row.style.setProperty('--bj-accent', resolveColor(p.accent, 'accent', theme));
  }

  const svgNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs = {}) {
    const n = d.createElementNS(svgNS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    return n;
  }
  function detectRealm(text, fallback = 'coast') {
    const s = str(text);
    if (/阿弗纳斯|螺壳舰|孵化舱|炼狱|外舷|焦灼|血战|地狱/.test(s)) return 'avernus';
    if (/幽暗|墓穴|礼拜堂|复仇之炉|地牢|洞窟|暗影|蕈人|幽城|神殿废墟/.test(s)) return 'underdark';
    if (/山隘|修道院|养育间|瑰晨/.test(s)) return 'pass';
    if (/林地|翠绿|海滩|海岸|村|营地|港|酒馆|博德|溪|森|野/.test(s)) return 'coast';
    return fallback;
  }

  // Adaptive Sword Coast codex frontispiece motif (fine bronze astrolabe / vault / dawn / compass geometry).
  function frontispieceArt(realm) {
    const svg = svgEl('svg', { class: 'bj-emblem', viewBox: '0 0 360 180', preserveAspectRatio: 'xMaxYMid slice', 'aria-hidden': 'true' });
    const add = (tag, attrs) => { const n = svgEl(tag, attrs); svg.append(n); return n; };
    const stroke = realm === 'underdark' ? '#a6d2dc' : realm === 'avernus' ? '#e2a36e' : '#dfbe84';
    const soft = realm === 'underdark' ? '#7eaec2' : realm === 'avernus' ? '#c86a42' : '#c69e62';
    if (realm === 'avernus') {
      // Planar astrolabe & angular horizon traces for Avernus / Nautiloid.
      add('circle', { cx: 266, cy: 90, r: 74, fill: 'none', stroke, 'stroke-width': 0.9, opacity: 0.30 });
      add('circle', { cx: 266, cy: 90, r: 58, fill: 'none', stroke: soft, 'stroke-width': 0.75, 'stroke-dasharray': '3 5', opacity: 0.36 });
      add('circle', { cx: 266, cy: 90, r: 34, fill: 'none', stroke, 'stroke-width': 0.9, opacity: 0.32 });
      add('ellipse', { cx: 266, cy: 90, rx: 92, ry: 34, transform: 'rotate(-22 266 90)', fill: 'none', stroke: soft, 'stroke-width': 0.75, opacity: 0.28 });
      add('ellipse', { cx: 266, cy: 90, rx: 92, ry: 34, transform: 'rotate(22 266 90)', fill: 'none', stroke, 'stroke-width': 0.7, opacity: 0.22 });
      add('path', { d: 'M162 90H352M266 8V172M206 30L326 150M326 30L206 150', stroke, 'stroke-width': 0.65, opacity: 0.20 });
      add('path', { d: 'M266 76L273 90L266 104L259 90ZM266 12L270 20L266 28L262 20ZM188 90L196 86L204 90L196 94Z', fill: 'none', stroke, 'stroke-width': 0.95, opacity: 0.42 });
      for (const [cx, cy, r] of [[192, 42, 1.4], [218, 146, 1.2], [324, 38, 1.5], [338, 134, 1.2], [266, 90, 2.4]]) {
        add('circle', { cx, cy, r, fill: stroke, opacity: cx === 266 ? 0.55 : 0.38 });
      }
    } else if (realm === 'underdark') {
      // Subterranean pointed arches & cavern compass geometry.
      add('path', { d: 'M200 176V94Q200 32 266 14Q332 32 332 94V176', fill: 'none', stroke, 'stroke-width': 0.95, opacity: 0.30 });
      add('path', { d: 'M218 176V98Q218 48 266 32Q314 48 314 98V176', fill: 'none', stroke: soft, 'stroke-width': 0.75, opacity: 0.26 });
      add('path', { d: 'M236 176V104Q236 66 266 52Q296 66 296 104V176', fill: 'none', stroke, 'stroke-width': 0.7, 'stroke-dasharray': '2 4', opacity: 0.30 });
      add('circle', { cx: 266, cy: 96, r: 22, fill: 'none', stroke, 'stroke-width': 0.85, opacity: 0.32 });
      add('path', { d: 'M170 96H354M266 14V170', stroke: soft, 'stroke-width': 0.65, opacity: 0.20 });
      add('path', { d: 'M266 70L272 84L266 98L260 84ZM232 62L236 70L232 78L228 70ZM300 62L304 70L300 78L296 70Z', fill: 'none', stroke, 'stroke-width': 0.85, opacity: 0.38 });
      for (const [cx, cy, r] of [[186, 56, 1.5], [208, 128, 1.2], [326, 52, 1.6], [344, 118, 1.3]]) {
        add('circle', { cx, cy, r, fill: stroke, opacity: 0.42 });
      }
    } else if (realm === 'pass') {
      // Rosymorn dawn sunburst & diamond lozenges.
      add('circle', { cx: 268, cy: 92, r: 66, fill: 'none', stroke, 'stroke-width': 0.85, opacity: 0.30 });
      add('circle', { cx: 268, cy: 92, r: 44, fill: 'none', stroke: soft, 'stroke-width': 0.75, 'stroke-dasharray': '4 4', opacity: 0.34 });
      add('path', { d: 'M268 18L318 92L268 166L218 92ZM268 42L302 92L268 142L234 92Z', fill: 'none', stroke, 'stroke-width': 0.85, opacity: 0.30 });
      add('path', { d: 'M164 92H354M268 8V174M204 28L332 156M332 28L204 156', stroke: soft, 'stroke-width': 0.65, opacity: 0.22 });
      add('circle', { cx: 268, cy: 92, r: 10, fill: 'none', stroke, 'stroke-width': 1, opacity: 0.45 });
      add('circle', { cx: 268, cy: 92, r: 2.5, fill: stroke, opacity: 0.60 });
    } else {
      // Sword Coast nautical compass rose & chart rhumb lines.
      add('circle', { cx: 268, cy: 90, r: 72, fill: 'none', stroke, 'stroke-width': 0.9, opacity: 0.28 });
      add('circle', { cx: 268, cy: 90, r: 54, fill: 'none', stroke: soft, 'stroke-width': 0.7, 'stroke-dasharray': '2 5', opacity: 0.34 });
      add('circle', { cx: 268, cy: 90, r: 26, fill: 'none', stroke, 'stroke-width': 0.8, opacity: 0.30 });
      add('path', { d: 'M158 90H354M268 8V172M206 28L330 152M330 28L206 152', stroke: soft, 'stroke-width': 0.6, opacity: 0.20 });
      add('path', {
        d: 'M268 24L276 82L334 90L276 98L268 156L260 98L202 90L260 82Z',
        fill: 'none', stroke, 'stroke-width': 0.95, opacity: 0.38,
      });
      add('path', {
        d: 'M268 52L273 85L306 90L273 95L268 128L263 95L230 90L263 85Z',
        fill: stroke, 'fill-opacity': 0.10, stroke, 'stroke-width': 0.75, opacity: 0.44,
      });
      add('circle', { cx: 268, cy: 90, r: 3, fill: stroke, opacity: 0.55 });
    }
    return svg;
  }

  // Smart location decomposition & deduplication so focus title and parent region never repeat.
  function splitPlace(text) {
    return clean(text).split(/[·・•／/—–-]+/).map(s => s.trim()).filter(Boolean);
  }
  function dedupeParts(parts, exclude = new Set()) {
    const out = [], seen = new Set(exclude);
    for (const part of parts) {
      if (!part || seen.has(part)) continue;
      seen.add(part); out.push(part);
    }
    return out;
  }
  function buildHeaderModel() {
    const env = parsed.env || {};
    const chapter = clean(options.chapter);
    const date = clean(options.date);
    const loc = clean(options.location);
    const optRegion = clean(options.region);
    const envPlace = clean(env.place);
    const rawTime = clean(options.time || options.timeOfDay || options.period || env.time);
    const rawWeather = clean(env.weather);
    const toneText = clean(parsed.tone);

    let title = '';
    let parentParts = [];
    if (loc) {
      const locParts = splitPlace(loc);
      const envParts = splitPlace(envPlace);
      const regParts = splitPlace(optRegion);
      if (envPlace && envPlace.includes(loc)) {
        title = loc;
        parentParts = dedupeParts([...regParts, ...envParts.filter(p => p !== loc && !locParts.includes(p))], new Set(locParts));
      } else if (locParts.length > 1) {
        title = locParts.at(-1);
        parentParts = dedupeParts([...regParts, ...envParts, ...locParts.slice(0, -1)], new Set([title]));
      } else {
        title = loc;
        const genericEnv = /^(?:野外|室内|城镇|地下城|室内外)$/.test(envPlace);
        parentParts = dedupeParts([...regParts, ...(genericEnv && regParts.length ? [] : envParts)], new Set([title]));
      }
    } else if (envPlace) {
      const envParts = splitPlace(envPlace);
      if (envParts.length > 1) {
        title = envParts.at(-1);
        parentParts = dedupeParts([...splitPlace(optRegion), ...envParts.slice(0, -1)], new Set([title]));
      } else {
        title = envPlace;
        parentParts = dedupeParts(splitPlace(optRegion), new Set([title]));
      }
    } else {
      title = chapter || '剑湾旅记';
    }

    const parentRegion = parentParts.join('·');
    const eyebrowParts = [chapter && chapter !== title ? chapter : '', date].filter(Boolean);
    const eyebrow = eyebrowParts.join(' · ') || '剑湾旅记';

    const contextText = [chapter, optRegion, loc, envPlace, toneText].join(' ');
    const realm = detectRealm(contextText, 'coast');

    const enclosed = realm === 'avernus' || realm === 'underdark' ||
      /室内|地下|地窖|密室|孵化舱|螺壳舰|养育间|酒馆内|神殿内|礼拜堂|墓穴|洞窟/.test(contextText);
    const hideClear = enclosed && /^(?:晴|晴朗|晴天|艳阳|万里无云|clear|sunny)$/i.test(rawWeather);
    const weatherText = hideClear ? '' : rawWeather;

    const timeText = rawTime && !date.includes(rawTime) ? rawTime : '';
    const lightingTime = /^\d{2}:\d{2}$/.test(rawTime) ? clean(options.period) : rawTime;
    const phase = /清晨|黎明|拂晓|晨|早/.test(lightingTime) ? 'morning'
      : /黄昏|傍晚|暮|夕/.test(lightingTime) ? 'dusk'
      : /夜|午夜|深更|子夜|晚/.test(lightingTime) ? 'night'
      : /白天|午|日间|上午|下午|晌午/.test(lightingTime) ? 'day'
      : 'night';
    const toneKind = /险|紧张|恐|危|战|怒|焦灼|血|肃杀|压迫/.test(toneText) ? 'danger'
      : /静|宁|安|松|温|缓|惬意/.test(toneText) ? 'calm' : '';

    return { eyebrow, title, parentRegion, timeText, weatherText, toneText, realm, phase, toneKind, rawPlace: envPlace || loc };
  }

  const info = buildHeaderModel();
  const head = el('header', 'bj-head'), banner = el('div', 'bj-banner'), headFrame = el('div', 'bj-head-frame');
  headFrame.setAttribute('aria-hidden', 'true');
  head.dataset.realm = info.realm;
  head.dataset.day = info.phase;
  if (info.toneKind) head.dataset.tone = info.toneKind;

  const weather = el('div', 'bj-weather');
  weather.dataset.bg3Weather = info.weatherText;
  weather.dataset.place = info.rawPlace;
  weather.dataset.realm = info.realm;
  weather.setAttribute('aria-hidden', 'true');

  const headTop = el('div', 'bj-head-top');
  const eyebrowEl = el('span', 'bj-eyebrow', info.eyebrow);
  const tools = el('div', 'bj-tools');
  tools.dataset.open = 'no';
  const toolsToggle = button('阅读工具', () => setToolsOpen(!toolsOpen), 'bj-tools-toggle');
  toolsToggle.setAttribute('aria-expanded', 'false');
  function setToolsOpen(next) {
    toolsOpen = !!next;
    tools.dataset.open = toolsOpen ? 'yes' : 'no';
    toolsToggle.setAttribute('aria-expanded', String(toolsOpen));
  }
  headTop.append(eyebrowEl, toolsToggle);
  banner.append(headTop, el('strong', 'bj-title', info.title));

  const metaWrap = el('div', 'bj-meta');
  const addPill = (kind, text, extra) => {
    if (!text) return;
    const pill = el('span', 'bj-pill', text);
    pill.dataset.pill = kind;
    if (extra) for (const [k, v] of Object.entries(extra)) if (v) pill.dataset[k] = v;
    metaWrap.append(pill);
  };
  addPill('region', info.parentRegion);
  addPill('time', info.timeText, { phase: info.phase });
  addPill('weather', info.weatherText);
  addPill('tone', info.toneText, { tone: info.toneKind });
  if (metaWrap.childNodes.length) banner.append(metaWrap);

  head.append(frontispieceArt(info.realm), headFrame, banner);

  const bar = el('div', 'bj-bar'), raw = el('pre', 'bj-raw', parsed.body || '');
  raw.hidden = true;
  function mountFx() {
    if (!options.mountFx || !alive || showRaw) return;
    try { fx = options.mountFx(article, { quality: prefs.quality, motion: prefs.motion && !reduced?.matches, history: !!options.history }); }
    catch { notice.textContent = '动态效果暂不可用，已切换为文字。'; }
  }
  const rawBtn = button('查看原文', () => {
    showRaw = !showRaw; raw.hidden = !showRaw; flow.hidden = showRaw;
    rawBtn.textContent = showRaw ? '返回旅记' : '查看原文';
    setToolsOpen(false);
    if (showRaw) { fx?.dispose(); fx = null; } else mountFx();
  });
  const quality = select('特效画质', modes, prefs.quality, v => { prefs.quality = v; apply(); save(); });
  const motion = button('', () => { prefs.motion = !prefs.motion; apply(); save(); });
  const themeSeg = el('div', 'bj-seg');
  themeSeg.setAttribute('role', 'group');
  themeSeg.setAttribute('aria-label', '阅读主题');
  const themeBtns = Object.entries(themes).map(([key, label]) => {
    const b = button(label, () => { prefs.theme = key; apply(); save(); });
    b.dataset.themeChoice = key;
    return b;
  });
  themeSeg.append(...themeBtns);
  const leftGroup = el('div', 'bj-bar-group');
  const rightGroup = el('div', 'bj-bar-group');
  leftGroup.append(themeSeg, button('阅读与装扮', () => openEditor()));
  rightGroup.append(quality, motion, rawBtn, button('刷新', () => {
    setToolsOpen(false);
    options.onRefresh ? options.onRefresh() : refresh();
  }));
  bar.append(leftGroup, rightGroup);
  tools.append(bar);

  const seam = el('div', 'bj-seam');
  seam.setAttribute('aria-hidden', 'true');
  seam.append(el('span', '', '✦'));

  article.dataset.history = options.history ? 'yes' : 'no';
  article.dataset.realm = info.realm;
  article.append(head, weather, tools, seam, notice, flow, raw);

  function apply() {
    article.dataset.theme = prefs.theme;
    weather.dataset.theme = prefs.theme;
    article.style.setProperty('--bj-serif', fonts[prefs.font]);
    article.style.setProperty('--bj-body', prefs.size + 'px');
    article.style.setProperty('--bj-leading', String(prefs.leading));
    article.dataset.language = prefs.language;
    quality.value = prefs.quality;
    for (const b of themeBtns) b.setAttribute('aria-pressed', String(b.dataset.themeChoice === prefs.theme));
    const active = prefs.motion && !reduced?.matches && prefs.quality !== 'static';
    article.dataset.motion = active ? 'on' : 'off';
    motion.textContent = reduced?.matches ? '已减少动态效果' : prefs.motion ? '动效：开' : '动效：关';
    motion.setAttribute('aria-pressed', String(active));
    motion.disabled = !!reduced?.matches;
    for (const row of flow.querySelectorAll('[data-speaker]')) stylePerson(row, row.dataset.speaker, prefs.people[row.dataset.speaker] || entry());
    for (const btn of flow.querySelectorAll('.bj-replay')) btn.disabled = !active || !options.mountFx;
    fx?.setQuality(prefs.quality); fx?.setMotion(active);
  }
  function closeEditor() {
    editorSeq++; cancelImage?.(); cancelImage = null; panel?.remove(); panel = null;
  }
  function openEditor(person, initialPage) {
    closeEditor(); setToolsOpen(false);
    const generation = editorSeq;
    const draft = sanitize(prefs); let who = person || members[0] || '';
    panel = el('section', 'bj-panel'); panel.setAttribute('aria-label', '阅读与人物装扮');
    const top = el('div', 'bj-top'), body = el('div', 'bj-options'), status = el('span', 'bj-note'), tabs = el('div', 'bj-tabs');
    status.setAttribute('role', 'status');
    const pick = select('人物', Object.fromEntries(members.map(x => [x, x])), who, v => { who = v; show(page); });
    const title = el('strong', '', '阅读与装扮'); top.append(title, button('关闭', closeEditor));
    let page = who ? (initialPage || '人物样式') : '阅读';
    const sections = who ? ['人物样式', '头像', '阅读'] : ['阅读'];
    for (const key of sections) tabs.append(button(key, () => show(key)));
    function field(label, input, wide = false) {
      const row = el('label', wide ? 'bj-wide' : ''); row.append(el('span', '', label), input);
      input.setAttribute('aria-label', label); body.append(row); return input;
    }
    function control(label, target, key, type, ...args) {
      const input = el('input'); input.type = type;
      if (type === 'range') { [input.min, input.max, input.step] = args; }
      input.value = target[key]; const caption = el('span', 'bj-value', input.value);
      input.addEventListener('input', () => { target[key] = type === 'range' ? +input.value : input.value; caption.textContent = input.value; preview(); });
      field(label, input); if (type === 'range') input.parentElement.append(caption); return input;
    }
    function choose(label, target, key, dict) {
      field(label, select(label, dict, target[key], value => { target[key] = value; preview(); }));
    }
    const previewBox = el('div', 'bj-preview');
    function preview() {
      if (page === '阅读') {
        previewBox.textContent = (parsed.blocks.find(b => b.type === 'prose')?.text || '剑湾旅记').slice(0, 76);
        previewBox.style.font = draft.size + 'px/' + draft.leading + ' ' + fonts[draft.font]; return;
      }
      const p = draft.people[who], b = parsed.blocks.find(v => v.type === 'dialogue' && v.name === who);
      previewBox.style.font = '';
      const sample = el('div', 'bj-dialog'), caption = el('div', 'bj-words');
      caption.append(el('strong', 'bj-name', who));
      if (b?.translation) caption.append(el('span', 'bj-foreign', b.translation));
      caption.append(el('span', 'bj-speech', (b?.text || '').slice(0, 100)));
      sample.append(caption); stylePerson(sample, who, p, draft.theme);
      if (p.font === 'inherit') sample.style.setProperty('--bj-type', fonts[draft.font]);
      previewBox.replaceChildren(face(who, p, true), sample);
    }
    // Rasterize only explicit local user inputs. Never dereference a URL from story text.
    async function picture(src) {
      const target = who; cancelImage?.(); const abort = new win.AbortController();
      cancelImage = () => abort.abort();
      status.textContent = '正在读取头像…';
      try {
        let blob = src;
        if (typeof src === 'string') {
          if (!/^https:\/\//i.test(url(src))) throw Error('请输入 HTTPS 图片链接');
          const timeout = win.setTimeout(() => abort.abort(), 12000);
          try {
            const r = await win.fetch(src, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: abort.signal, redirect: 'error' });
            if (!r.ok || Number(r.headers.get('content-length')) > 8388608) throw Error('链接不可用或图片太大');
            blob = await r.blob();
          } finally { win.clearTimeout(timeout); }
        }
        if (blob.size > 8388608 || !/^image\/(png|jpeg|webp|gif)$/.test(blob.type)) throw Error('请选择 8 MB 以内的 PNG、JPG、WebP 或 GIF');
        const bmp = await win.createImageBitmap(blob);
        try {
          if (bmp.width * bmp.height > 24000000) throw Error('图片尺寸过大');
          if (abort.signal.aborted || editorSeq !== generation || target !== who) return;
          const canvas = el('canvas'), size = Math.min(1, 480 / Math.max(bmp.width, bmp.height));
          canvas.width = Math.max(1, Math.round(bmp.width * size)); canvas.height = Math.max(1, Math.round(bmp.height * size));
          canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
          Object.assign(draft.people[who], { image: canvas.toDataURL('image/webp', .86), x: 50, y: 50, zoom: 1 });
          show('头像'); status.textContent = '拖动头像调整取景，保存后生效。';
        } finally { bmp.close(); }
      } catch (e) { if (editorSeq === generation && target === who) status.textContent = '读取失败：' + e.message; }
    }
    function exportPrefs() {
      const file = new win.Blob([JSON.stringify(prefs)], { type: 'application/json' }), a = el('a');
      a.href = win.URL.createObjectURL(file); a.download = '剑湾旅记-阅读与装扮.json'; a.click();
      win.setTimeout(() => win.URL.revokeObjectURL(a.href), 2000);
    }
    async function importPrefs(file) {
      try {
        if (!file || file.size > 6 * 1024 * 1024) throw Error();
        const data = JSON.parse(await file.text());
        if (editorSeq !== generation) return;
        if (data.format !== 'bg3-journal' || data.version !== 1 || !data.people || Array.isArray(data.people) || typeof data.people !== 'object' || Object.keys(data.people).length > 200) throw Error();
        Object.assign(draft, sanitize(data)); show('阅读'); status.textContent = '已读取装扮包，保存后替换当前设置。';
      } catch { status.textContent = '请使用本阅读器导出的装扮包（最多 6 MB）。'; }
    }
    const fontsLabels = { serif: '宋体', sans: '黑体', kai: '楷体' };
    function show(key) {
      page = key; body.replaceChildren(); status.textContent = ''; pick.hidden = key === '阅读';
      for (const btn of tabs.children) btn.setAttribute('aria-pressed', String(btn.textContent === key));
      if (key === '阅读') {
        choose('阅读主题', draft, 'theme', themes);
        choose('显示语言', draft, 'language', languages);
        choose('阅读字体', draft, 'font', fontsLabels);
        control('正文字号', draft, 'size', 'range', 14, 28, 1);
        control('行距', draft, 'leading', 'range', 1.4, 2.6, .05);
        const backup = el('input'); backup.type = 'file'; backup.accept = '.json'; backup.hidden = true;
        backup.addEventListener('change', () => importPrefs(backup.files?.[0]));
        body.append(button('导出已保存装扮', exportPrefs), button('导入装扮包', () => backup.click()), backup);
      } else {
        const p = draft.people[who] ??= entry();
        if (key === '人物样式') {
          choose('人物字体', p, 'font', { inherit: '跟随正文', ...fontsLabels });
          choose('头像框', p, 'frame', frames);
          control('对白字号', p, 'size', 'range', 14, 32, 1);
          for (const [label, k] of [['姓名', 'nameColor'], ['中文', 'textColor'], ['译文', 'translationColor'], ['边框', 'accent']]) control(label, p, k, 'color');
        } else {
          if (alternateAvatar(who)) {
            choose('头像来源', p, 'portrait', portraits);
            if (p.image) body.append(el('span', 'bj-note bj-wide', '当前使用你上传的头像。'));
          }
          const photo = el('input'); photo.type = 'file'; photo.accept = 'image/png,image/jpeg,image/webp,image/gif'; photo.hidden = true;
          photo.addEventListener('change', () => { if (photo.files?.[0]) picture(photo.files[0]); });
          const link = el('input'); link.type = 'url'; link.placeholder = 'https://'; link.autocomplete = 'off'; field('图片链接', link, true);
          body.append(photo, button('本地上传', () => photo.click()), button('读取链接', () => picture(link.value.trim())));
          const x = control('横向取景', p, 'x', 'range', 0, 100, 1), y = control('纵向取景', p, 'y', 'range', 0, 100, 1);
          control('缩放', p, 'zoom', 'range', 1, 4, .05);
          let grip;
          previewBox.onpointerdown = e => {
            if (page !== '头像' || !e.target.closest('.bj-mask')) return;
            previewBox.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY, p.x, p.y]; e.preventDefault();
          };
          previewBox.onpointermove = e => {
            if (!grip || page !== '头像') return;
            x.value = grip[2] - (e.clientX - grip[0]) / p.zoom;
            y.value = grip[3] - (e.clientY - grip[1]) / p.zoom;
            x.dispatchEvent(new win.Event('input')); y.dispatchEvent(new win.Event('input'));
          };
          previewBox.onpointerup = previewBox.onpointercancel = previewBox.onlostpointercapture = () => { grip = null; };
          body.append(
            button('重置取景', () => { Object.assign(p, { x: 50, y: 50, zoom: 1 }); show(key); }),
            button('恢复内置头像', () => { cancelImage?.(); Object.assign(p, { image: '', portrait: 'original', x: 50, y: 50, zoom: 1 }); show(key); }),
          );
        }
        body.append(button('恢复此人物默认', () => { cancelImage?.(); draft.people[who] = entry(); show(key); }));
      }
      preview();
    }
    panel.append(top, tabs, pick, previewBox, body, status, button('保存装扮', () => {
      prefs = sanitize(draft); closeEditor(); apply(); save();
    }, 'bj-save'));
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') closeEditor(); });
    tools.after(panel); show(page); panel.querySelector('button').focus({ preventScroll: true });
    panel.scrollIntoView?.({ block: 'nearest' });
  }

  const effects = { sword: '剑术', bow: '弓术', martial: '体术', water: '水', fire: '火焰', ice: '寒冰', earth: '岩土', wind: '风', thunder: '雷霆', shadow: '暗影', poison: '毒素', heal: '治疗', detox: '解毒', holy: '神圣', barrier: '结界', summon: '召唤', artifact: '魔法物品', magic: '法术' };
  const qualities = { unknown: '未知', common: '普通', fine: '精良', rare: '稀有', precious: '珍奇', legendary: '传奇' };
  const kinds = { sword: '剑', ranged: '远程', armor: '护甲', accessory: '饰品', artifact: '奇物', potion: '药剂', material: '材料', scroll: '卷轴', treasure: '财宝', quest: '任务物品', other: '物品' };
  const glyphs = { sword: '⚔', ranged: '➶', armor: '⛨', accessory: '◈', artifact: '✧', potion: '⚗', material: '❧', scroll: '§', treasure: '♢', quest: '⚑', other: '◇' };
  function commerce(side) {
    const list = el('div', 'bj-line');
    for (const v of Array.isArray(side) ? side : [side]) {
      const s = typeof v === 'string' ? v : v?.name ? [v.name, '×' + v.quantity, v.price].filter(Boolean).join(' ') : '';
      if (!s) continue;
      const row = el('div');
      for (const t of s.split(/(\d+\s*(?:金币|银币|铜币|铂金币))/)) row.append(el('span', /^\d+\s*(?:金币|银币|铜币|铂金币)$/.test(t) ? 'bj-money' : '', t));
      list.append(row);
    }
    return list;
  }
  function card(kind, title, kicker, body) {
    const n = el('section', 'bj-card bj-' + kind); n.dataset.kind = kind;
    if (kicker) n.append(el('small', 'bj-kicker', kicker));
    if (title) n.append(el('strong', 'bj-cardtitle', title));
    if (body) n.append(el('div', 'bj-content', body));
    return n;
  }

  // Faceted D20 geometric emblem SVG (pure DOM/SVG, zero innerHTML).
  function d20Emblem(numText, outcomeKey) {
    const wrap = el('div', 'bj-d20-wrap');
    wrap.setAttribute('aria-hidden', 'true');
    const svg = svgEl('svg', { class: 'bj-d20-svg', viewBox: '0 0 80 80' });
    if (outcomeKey === 'crit-success') {
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        const r1 = i % 2 ? 33.5 : 32.5, r2 = i % 2 ? 37.5 : 39.2;
        svg.append(svgEl('line', {
          x1: (40 + Math.cos(a) * r1).toFixed(1), y1: (40 + Math.sin(a) * r1).toFixed(1),
          x2: (40 + Math.cos(a) * r2).toFixed(1), y2: (40 + Math.sin(a) * r2).toFixed(1),
          class: 'bj-d20-ray',
        }));
      }
      svg.append(svgEl('circle', { cx: 40, cy: 40, r: 35.5, class: 'bj-d20-halo' }));
    } else if (outcomeKey === 'crit-fail') {
      svg.append(svgEl('circle', { cx: 40, cy: 40, r: 35, class: 'bj-d20-halo' }));
      svg.append(svgEl('path', { d: 'M14 14L22 20L19 25M66 15L58 21L61 26M15 65L23 58L20 53M65 65L57 59L60 54', class: 'bj-d20-crack' }));
    } else {
      svg.append(svgEl('circle', { cx: 40, cy: 40, r: 34.5, class: 'bj-d20-halo' }));
    }
    // Outer hexagon silhouette of the icosahedron
    svg.append(svgEl('polygon', { points: '40,8 67.2,24 67.2,56 40,72 12.8,56 12.8,24', class: 'bj-d20-body' }));
    // Facet shading polygons for sculpted bronze relief
    svg.append(svgEl('polygon', { points: '40,8 12.8,24 40,14.5', class: 'bj-d20-facet-lit' }));
    svg.append(svgEl('polygon', { points: '40,8 67.2,24 40,14.5', class: 'bj-d20-facet-mid' }));
    svg.append(svgEl('polygon', { points: '67.2,24 67.2,56 60.5,51.5', class: 'bj-d20-facet-dark' }));
    svg.append(svgEl('polygon', { points: '40,72 67.2,56 60.5,51.5 19.5,51.5 12.8,56', class: 'bj-d20-facet-dark' }));
    svg.append(svgEl('polygon', { points: '12.8,24 12.8,56 19.5,51.5', class: 'bj-d20-facet-mid' }));
    // Front equilateral face + strut lines
    svg.append(svgEl('polygon', { points: '40,14.5 60.5,51.5 19.5,51.5', class: 'bj-d20-core' }));
    svg.append(svgEl('path', {
      d: 'M40,8 L40,14.5 M12.8,24 L40,14.5 L67.2,24 M12.8,24 L19.5,51.5 L12.8,56 M67.2,24 L60.5,51.5 L67.2,56 M19.5,51.5 L40,72 L60.5,51.5',
      class: 'bj-d20-edge',
    }));
    wrap.append(svg, el('span', 'bj-d20-num', numText), el('span', 'bj-d20-sub', 'D20'));
    return wrap;
  }

  function parseCheckData(checkOpt, detailOpt) {
    const src = (detailOpt && typeof detailOpt === 'object') ? detailOpt
      : (checkOpt && typeof checkOpt === 'object') ? checkOpt : null;
    if (src && Number.isFinite(+src.d20)) {
      const d20 = +src.d20;
      const total = Number.isFinite(+src.total) ? +src.total : null;
      const dc = Number.isFinite(+src.dc) ? +src.dc : null;
      const modifier = Number.isFinite(+src.modifier) ? +src.modifier : (total !== null ? total - d20 : null);
      return {
        actor: clean(src.actor), skill: clean(src.skill), d20, modifier, total, dc,
        outcome: clean(src.outcome), mode: clean(src.mode), guidance: !!src.guidance,
        target: clean(src.target), rawText: clean(src.text || checkOpt),
      };
    }
    const raw = clean(checkOpt?.text || checkOpt);
    if (!raw) return null;
    const out = { actor: '', skill: '', d20: null, modifier: null, total: null, dc: null, outcome: '', mode: '', guidance: false, target: '', rawText: raw };
    const outcomeM = raw.match(/(大成功|大失败|成功|失败)/);
    if (outcomeM) out.outcome = outcomeM[1];
    const d20M = raw.match(/d20\s*(\d{1,2})/i);
    if (d20M) out.d20 = Number(d20M[1]);
    const totalDcM = raw.match(/(?:总计|检定)\s*(-?\d{1,3})\s*\/\s*DC\s*(\d{1,3})/i);
    if (totalDcM) { out.total = Number(totalDcM[1]); out.dc = Number(totalDcM[2]); }
    else {
      const dcM = raw.match(/DC\s*(\d{1,3})/i);
      if (dcM) out.dc = Number(dcM[1]);
    }
    if (out.d20 !== null && out.total !== null) out.modifier = out.total - out.d20;
    const segs = raw.split(/\s*·\s*/).filter(Boolean);
    const metaSegs = segs.filter(s => !/^d20\s*\d/i.test(s) && !/^总计|^DC\s*\d|^(?:大成功|大失败|成功|失败)$/i.test(s));
    if (metaSegs.length >= 2) { out.actor = metaSegs[0]; out.skill = metaSegs[1]; }
    else if (metaSegs.length === 1 && !/^检定\s*\d/.test(metaSegs[0])) { out.skill = metaSegs[0]; }
    if (raw.includes('优势')) out.mode = '优势';
    else if (raw.includes('劣势')) out.mode = '劣势';
    if (raw.includes('神导术')) out.guidance = true;
    return out;
  }

  function buildCheckCard() {
    const n = el('section', 'bj-card bj-check'); n.dataset.kind = 'check';
    if (waiting) {
      n.dataset.outcome = 'pending';
      const main = el('div', 'bj-check-main');
      const headRow = el('div', 'bj-check-head');
      headRow.append(el('strong', 'bj-cardtitle', '等待裁决'));
      main.append(headRow, el('div', 'bj-check-sub', '骰面尚未落定 · 发送「继续」揭晓真实检定结果'));
      const seal = el('div', 'bj-check-seal');
      seal.append(el('span', 'bj-seal-pip', '✦'), el('strong', 'bj-seal-word', '待裁决'), el('span', 'bj-seal-pip', '✦'));
      n.append(d20Emblem('?', 'pending'), main, seal);
      return n;
    }
    const infoCheck = parseCheckData(options.check, options.checkDetail);
    if (!infoCheck) return null;
    const outcomeKey = infoCheck.outcome === '大成功' || infoCheck.d20 === 20 ? 'crit-success'
      : infoCheck.outcome === '大失败' || infoCheck.d20 === 1 ? 'crit-fail'
      : infoCheck.outcome === '成功' ? 'success'
      : infoCheck.outcome === '失败' ? 'fail' : 'neutral';
    n.dataset.outcome = outcomeKey;
    const dieFace = infoCheck.d20 !== null ? String(infoCheck.d20) : (infoCheck.total !== null ? String(infoCheck.total) : '◇');
    const main = el('div', 'bj-check-main');
    const headRow = el('div', 'bj-check-head');
    const skillLabel = infoCheck.skill
      ? (/(?:检定|豁免|攻击|先攻)$/.test(infoCheck.skill) ? infoCheck.skill : infoCheck.skill + '检定')
      : '';
    const titleText = [infoCheck.actor, skillLabel].filter(Boolean).join(' · ') || '检定记录';
    headRow.append(el('strong', 'bj-cardtitle', titleText));
    const tags = el('div', 'bj-check-tags');
    if (infoCheck.mode) {
      const mTag = el('span', 'bj-check-tag', infoCheck.mode);
      mTag.dataset.tag = infoCheck.mode === '优势' ? 'adv' : 'dis';
      tags.append(mTag);
    }
    if (infoCheck.guidance) {
      const gTag = el('span', 'bj-check-tag', '✦ 神导术');
      gTag.dataset.tag = 'guide';
      tags.append(gTag);
    }
    if (infoCheck.d20 === 20) {
      const cTag = el('span', 'bj-check-tag', '自然 20');
      cTag.dataset.tag = 'nat20';
      tags.append(cTag);
    } else if (infoCheck.d20 === 1) {
      const cTag = el('span', 'bj-check-tag', '自然 1');
      cTag.dataset.tag = 'nat1';
      tags.append(cTag);
    }
    if (tags.childNodes.length) headRow.append(tags);
    main.append(headRow);

    if (infoCheck.target) main.append(el('div', 'bj-check-target', '目标：' + infoCheck.target));

    const formula = el('div', 'bj-formula');
    if (infoCheck.d20 !== null) {
      const dieChip = el('span', 'bj-chip bj-chip-die');
      dieChip.append(el('span', 'bj-chip-k', '骰面'), el('b', 'bj-chip-v', String(infoCheck.d20)));
      formula.append(dieChip);
      if (infoCheck.modifier !== null) {
        const sign = infoCheck.modifier >= 0 ? '+' : '−';
        const modChip = el('span', 'bj-chip bj-chip-mod', sign + Math.abs(infoCheck.modifier) + ' 修正');
        formula.append(modChip);
      }
      if (infoCheck.total !== null) {
        formula.append(el('span', 'bj-op', '='));
        formula.append(el('span', 'bj-chip bj-chip-total', String(infoCheck.total)));
      }
    } else if (infoCheck.total !== null) {
      const resChip = el('span', 'bj-chip bj-chip-total');
      resChip.append(el('span', 'bj-chip-k', '结果'), el('b', 'bj-chip-v', String(infoCheck.total)));
      formula.append(resChip);
    }
    if (infoCheck.dc !== null) {
      formula.append(el('span', 'bj-vs', 'vs'));
      const dcChip = el('span', 'bj-chip bj-chip-dc');
      dcChip.append(el('span', 'bj-chip-k', 'DC'), el('b', 'bj-chip-v', String(infoCheck.dc)));
      formula.append(dcChip);
    }
    if (formula.childNodes.length) main.append(formula);
    else main.append(el('div', 'bj-check-sub', infoCheck.rawText));

    const seal = el('div', 'bj-check-seal');
    seal.append(
      el('span', 'bj-seal-pip', outcomeKey === 'crit-success' ? '✦ ✦' : outcomeKey === 'crit-fail' ? '✕' : '◆'),
      el('strong', 'bj-seal-word', infoCheck.outcome || '已裁定'),
      el('span', 'bj-seal-pip', outcomeKey === 'crit-success' ? '✦ ✦' : outcomeKey === 'crit-fail' ? '✕' : '◆'),
    );
    n.append(d20Emblem(dieFace, outcomeKey), main, seal);
    return n;
  }

  // Ceremonial exploration / time transition banner
  function sceneOrnament(kind) {
    const svg = svgEl('svg', { class: 'bj-scene-orn', viewBox: '0 0 220 22', 'aria-hidden': 'true' });
    svg.append(svgEl('path', { d: 'M6 11H88M132 11H214', class: 'bj-orn-line' }));
    svg.append(svgEl('path', { d: 'M36 11L42 8L48 11L42 14ZM172 11L178 8L184 11L178 14Z', class: 'bj-orn-dot' }));
    if (kind === 'time') {
      svg.append(svgEl('path', { d: 'M103 4H117L110 11L117 18H103L110 11Z', class: 'bj-orn-star' }));
      svg.append(svgEl('circle', { cx: 110, cy: 11, r: 1.5, class: 'bj-orn-core' }));
    } else {
      svg.append(svgEl('path', { d: 'M110 2L112.5 8.5L119 11L112.5 13.5L110 20L107.5 13.5L101 11L107.5 8.5Z', class: 'bj-orn-star' }));
      svg.append(svgEl('circle', { cx: 110, cy: 11, r: 2, class: 'bj-orn-core' }));
    }
    return svg;
  }
  function buildSceneCard(kind, parts) {
    const n = el('section', 'bj-card bj-' + kind);
    n.dataset.kind = kind;
    const title = parts[0] || '';
    const sub = parts.slice(1).join(' · ');
    n.dataset.realm = detectRealm([title, sub].join(' '), info.realm);
    const inner = el('div', 'bj-scene-inner');
    const eyebrow = el('div', 'bj-scene-eyebrow', kind === 'scene' ? '✦ 抵达新区域 ✦' : '✦ 时光流转 ✦');
    inner.append(sceneOrnament(kind), eyebrow);
    if (title) inner.append(el('strong', 'bj-cardtitle', title));
    if (sub) {
      const rule = el('span', 'bj-scene-rule'); rule.setAttribute('aria-hidden', 'true');
      inner.append(rule, el('div', 'bj-content', sub));
    }
    n.append(inner);
    return n;
  }

  // Heraldic status shield SVG & card (no buzzkill top-left unverified banner)
  function statusTone(kindText) {
    const s = str(kindText);
    if (/增益|随行|恢复|治疗|激励|祝福|庇护|护盾|强化|优势|鼓舞|治愈/.test(s)) return 'buff';
    if (/减益|受伤|创伤|中毒|灼烧|流血|诅咒|虚弱|劣势|失散|死亡|恐惧|麻痹|倒地|昏迷/.test(s)) return 'debuff';
    if (/专注|魔网|法术|祈祷|冥想|仪式|灵能|蝌蚪|感知|启示/.test(s)) return 'focus';
    return 'neutral';
  }
  function statusShieldSvg(tone) {
    const svg = svgEl('svg', { class: 'bj-status-svg', viewBox: '0 0 48 48', 'aria-hidden': 'true' });
    svg.append(svgEl('circle', { cx: 24, cy: 24, r: 21, class: 'bj-st-ring' }));
    if (tone === 'buff') {
      svg.append(svgEl('path', { d: 'M24 7L38 12.5V24.5C38 33 32 39 24 42C16 39 10 33 10 24.5V12.5Z', class: 'bj-st-shield' }));
      svg.append(svgEl('path', { d: 'M24 14L26.8 21.2L34 24L26.8 26.8L24 34L21.2 26.8L14 24L21.2 21.2Z', class: 'bj-st-mark' }));
    } else if (tone === 'debuff') {
      svg.append(svgEl('path', { d: 'M24 7L38 12.5V24.5C38 33 32 39 24 42C16 39 10 33 10 24.5V12.5Z', class: 'bj-st-shield' }));
      svg.append(svgEl('path', { d: 'M26 12L21 22L27 24L21 36M16 18L20 20M32 28L28 26', class: 'bj-st-mark-stroke' }));
    } else if (tone === 'focus') {
      svg.append(svgEl('polygon', { points: '24,6 40,24 24,42 8,24', class: 'bj-st-shield' }));
      svg.append(svgEl('circle', { cx: 24, cy: 24, r: 7, class: 'bj-st-mark-stroke' }));
      svg.append(svgEl('circle', { cx: 24, cy: 24, r: 2.6, class: 'bj-st-mark' }));
    } else {
      svg.append(svgEl('circle', { cx: 24, cy: 24, r: 15, class: 'bj-st-shield' }));
      svg.append(svgEl('polygon', { points: '24,15 31,24 24,33 17,24', class: 'bj-st-mark' }));
    }
    return svg;
  }
  function buildStatusCard(parts, verified) {
    const subject = parts[0] || '', kindText = parts[1] || '', desc = parts.slice(2).join(' · ');
    const tone = statusTone(kindText);
    const n = el('section', 'bj-card bj-status');
    n.dataset.kind = 'status'; n.dataset.tone = tone;
    const emblem = el('div', 'bj-status-emblem'); emblem.append(statusShieldSvg(tone));
    const body = el('div', 'bj-status-body');
    const top = el('div', 'bj-status-head');
    const titleWrap = el('div', 'bj-status-titlewrap');
    if (subject) titleWrap.append(el('strong', 'bj-cardtitle', subject));
    if (kindText) titleWrap.append(el('span', 'bj-status-badge', kindText));
    const syncTag = el('span', 'bj-status-sync', verified ? '✓ 已同步' : '剧情状态');
    syncTag.dataset.verified = verified ? 'yes' : 'no';
    top.append(titleWrap, syncTag);
    body.append(top);
    if (desc) body.append(el('div', 'bj-content', desc));
    n.append(emblem, body);
    return n;
  }

  // Wax-sealed quest scroll SVG & card
  function questSealSvg(state) {
    const svg = svgEl('svg', { class: 'bj-quest-svg', viewBox: '0 0 48 48', 'aria-hidden': 'true' });
    // Scalloped wax seal outer shape
    svg.append(svgEl('path', {
      d: 'M24 4C27 4 29 6.2 31.8 6.8C34.6 7.4 37.6 7.2 39.4 9.2C41.2 11.2 40.6 14 41.6 16.8C42.6 19.6 44.5 21.5 44.2 24.4C43.9 27.3 41.8 29 41.1 31.8C40.4 34.6 40.6 37.5 38.6 39.3C36.6 41.1 33.8 40.6 31 41.6C28.2 42.6 26.5 44.5 23.6 44.2C20.7 43.9 19 41.8 16.2 41.1C13.4 40.4 10.5 40.6 8.7 38.6C6.9 36.6 7.4 33.8 6.4 31C5.4 28.2 3.5 26.5 3.8 23.6C4.1 20.7 6.2 19 6.9 16.2C7.6 13.4 7.4 10.5 9.4 8.7C11.4 6.9 14.2 7.4 17 6.4C19.8 5.4 21.1 4 24 4Z',
      class: 'bj-qs-wax',
    }));
    svg.append(svgEl('circle', { cx: 24, cy: 24, r: 14, class: 'bj-qs-rim' }));
    if (state === 'done') {
      svg.append(svgEl('path', { d: 'M17 24.5L22 29.5L32 18.5', class: 'bj-qs-glyph-stroke' }));
    } else if (state === 'fail') {
      svg.append(svgEl('path', { d: 'M18 18L30 30M30 18L18 30', class: 'bj-qs-glyph-stroke' }));
    } else if (state === 'update') {
      svg.append(svgEl('polygon', { points: '24,15 31,24 24,33 17,24', class: 'bj-qs-glyph' }));
    } else {
      svg.append(svgEl('path', { d: 'M24 14L26.4 21.6L34 24L26.4 26.4L24 34L21.6 26.4L14 24L21.6 21.6Z', class: 'bj-qs-glyph' }));
    }
    return svg;
  }
  function buildQuestCard(parts, verified) {
    const stage = parts[0] || '更新', title = parts[1] || '', desc = parts.slice(2).join(' · ');
    const state = stage === '完成' ? 'done' : stage === '失败' ? 'fail' : stage === '接取' ? 'new' : 'update';
    const n = el('section', 'bj-card bj-quest');
    n.dataset.kind = 'quest'; n.dataset.state = state;
    const seal = el('div', 'bj-quest-seal'); seal.append(questSealSvg(state));
    const body = el('div', 'bj-quest-body');
    const top = el('div', 'bj-quest-head');
    top.append(el('span', 'bj-quest-stage', '任务 · ' + stage));
    const badge = el('span', 'bj-verify-tag', verified ? '✓ 已核对' : '未入账');
    badge.dataset.verified = verified ? 'yes' : 'no';
    top.append(badge);
    body.append(top);
    if (title) body.append(el('strong', 'bj-cardtitle', title));
    if (desc) body.append(el('div', 'bj-content', desc));
    n.append(seal, body);
    return n;
  }

  function buildLootCard(item, verified) {
    const status = item.status === 'identified' ? '鉴定' : item.status === 'obtained' ? (verified ? '已获得' : '拾取 · 未入账') : '发现';
    const kind = valid(kinds, item.kind, 'other');
    const q = item.status === 'discovered' ? 'unknown' : valid(qualities, item.quality, 'unknown');
    const n = el('section', 'bj-card bj-loot');
    n.dataset.kind = 'loot'; n.dataset.quality = q;
    const glyph = el('span', 'bj-glyph', glyphs[kind]);
    glyph.setAttribute('aria-hidden', 'true');
    const top = el('div', 'bj-loot-head');
    const nameEl = el('strong', 'bj-cardtitle', item.name);
    if (item.quantity > 1 || item.quantity === 1) {
      const qty = el('span', 'bj-loot-qty', '×' + item.quantity);
      nameEl.append(' ', qty);
    }
    const badges = el('div', 'bj-loot-badges');
    if (q !== 'unknown') badges.append(el('span', 'bj-rarity-tag', qualities[q]));
    const stTag = el('span', 'bj-verify-tag', status);
    stTag.dataset.verified = (item.status === 'obtained' && verified) ? 'yes' : 'no';
    badges.append(stTag);
    top.append(nameEl, badges);
    const subMeta = [item.actor, kinds[kind], q === 'unknown' ? qualities[q] : ''].filter(Boolean).join(' · ');
    n.append(glyph, top);
    if (subMeta) n.append(el('small', 'bj-kicker', subMeta));
    if (item.description) n.append(el('div', 'bj-content', item.description));
    return n;
  }

  // 18 bespoke heraldic attribute emblems + antique bronze corner filigree (pure SVG, zero innerHTML).
  const actionGlyphPaths = {
    sword: 'M17.5 4.5L7.5 14.5M14.5 4.5H17.5V7.5M5.5 12.5L9.5 16.5M4.5 17.5L7.5 14.5',
    bow: 'M7 4.5C12.5 7 12.5 15 7 17.5M7 4.5L7 17.5M4.5 11H17.5M14.5 8.5L17.5 11L14.5 13.5',
    martial: 'M11 4L13.5 8.5L18 9.5L14.5 13L15.5 17.5L11 15L6.5 17.5L7.5 13L4 9.5L8.5 8.5Z',
    water: 'M11 3.8C11 3.8 16.5 9.6 16.5 13.2A5.5 5.5 0 0 1 5.5 13.2C5.5 9.6 11 3.8 11 3.8ZM8.5 13.8A2.8 2.8 0 0 0 11 16',
    fire: 'M11.5 3.5C14.5 6.8 16.5 9.8 16.5 13A5.5 5.5 0 0 1 5.5 13C5.5 10.2 7.2 8.2 8.5 7C8.4 9.2 9.8 9.8 10.5 8.4C11.2 7 10.6 5 11.5 3.5Z',
    ice: 'M11 3.5V18.5M4.5 7.2L17.5 14.8M17.5 7.2L4.5 14.8M11 6.5L13 5M11 6.5L9 5M11 15.5L13 17M11 15.5L9 17',
    earth: 'M3.5 16.5L8.5 6.5L12.5 12.5L15 9L18.5 16.5ZM8.5 6.5L10.2 16.5',
    wind: 'M4 8.5H13.5A2.2 2.2 0 1 0 11.8 5.2M3.5 12H16.2A2.3 2.3 0 1 1 14.5 15.5M5.5 15.2H11.5',
    thunder: 'M12.5 3.5L6.2 11.8H11L9.5 18.5L15.8 10.2H11Z',
    shadow: 'M14.5 4.8A6.8 6.8 0 1 0 17.2 14.2A5.3 5.3 0 1 1 14.5 4.8Z',
    poison: 'M9 4H13M10 4V7.5L5.8 14.5A2.5 2.5 0 0 0 8 18H14A2.5 2.5 0 0 0 16.2 14.5L12 7.5V4M7.5 13.5H14.5',
    heal: 'M11 4.5V17.5M4.5 11H17.5M11 7.2L13.8 11L11 14.8L8.2 11Z',
    detox: 'M11 4C13 7 13 9.5 11 11.5C9 9.5 9 7 11 4ZM11 11.5C14.2 10.5 16.5 12 17.5 14.5C14.5 15.5 12.5 14.2 11 11.5ZM11 11.5C7.8 10.5 5.5 12 4.5 14.5C7.5 15.5 9.5 14.2 11 11.5ZM11 11.5V18',
    holy: 'M11 3.5V18.5M3.5 11H18.5M6.2 6.2L15.8 15.8M15.8 6.2L6.2 15.8M11 8A3 3 0 1 0 11 14A3 3 0 1 0 11 8Z',
    barrier: 'M11 3.8L17.2 7.4V14.6L11 18.2L4.8 14.6V7.4ZM11 7.4L14.2 9.2V12.8L11 14.6L7.8 12.8V9.2Z',
    summon: 'M11 4L17 14.5H5ZM11 18L5 7.5H17ZM11 3.5A7.5 7.5 0 1 0 11 18.5A7.5 7.5 0 1 0 11 3.5Z',
    artifact: 'M11 3.5L16.5 9.5L11 18.5L5.5 9.5ZM5.5 9.5H16.5M11 3.5L9 9.5L11 18.5L13 9.5Z',
    magic: 'M11 3.5L12.8 9.2L18.5 11L12.8 12.8L11 18.5L9.2 12.8L3.5 11L9.2 9.2ZM6 5.5L6.7 7.3L8.5 8L6.7 8.7L6 10.5',
  };
  function actionEmblemSvg(effect) {
    const wrap = el('span', 'bj-action-emblem');
    wrap.setAttribute('aria-hidden', 'true');
    const svg = svgEl('svg', { viewBox: '0 0 22 22', class: 'bj-action-emblem-svg' });
    svg.append(svgEl('path', { d: actionGlyphPaths[effect] || actionGlyphPaths.magic, class: 'bj-act-glyph' }));
    wrap.append(svg);
    return wrap;
  }
  function actionFrameOrnament() {
    const frame = el('div', 'bj-action-frame');
    frame.setAttribute('aria-hidden', 'true');
    for (const pos of ['tl', 'tr', 'bl', 'br']) {
      const svg = svgEl('svg', { class: 'bj-corner bj-corner-' + pos, viewBox: '0 0 26 26' });
      svg.append(svgEl('path', { d: 'M1.5 24V5.5L5.5 1.5H24', class: 'bj-corner-outer' }));
      svg.append(svgEl('path', { d: 'M5.5 19.5V7.5L7.5 5.5H19.5', class: 'bj-corner-inner' }));
      svg.append(svgEl('path', { d: 'M5.5 3.5L7.5 5.5L5.5 7.5L3.5 5.5Z', class: 'bj-corner-gem' }));
      frame.append(svg);
    }
    return frame;
  }

  function draw() {
    const frag = d.createDocumentFragment(); let speaker = '', words, initial = true, checks = 0, pictures = 0;
    function check() {
      if (checks++) return;
      const cardEl = buildCheckCard();
      if (cardEl) frag.append(cardEl);
    }
    if (!parsed.ok) { flow.replaceChildren(el('pre', 'bj-raw', parsed.body || '')); return; }
    parsed.blocks.forEach((b, i) => {
      if (b.type === 'dialogue') {
        if (speaker !== b.name || !words) {
          speaker = b.name;
          const row = el('div', 'bj-dialog'); row.dataset.speaker = speaker;
          if (speaker === options.playerName) row.dataset.player = 'yes';
          const avatar = button('', () => openEditor(b.name, '头像'), 'bj-avatar');
          avatar.setAttribute('aria-label', '装扮：' + speaker);
          avatar.title = alternateAvatar(speaker) ? '点击切换立绘或调整装扮' : '点击调整人物头像与装扮';
          words = el('div', 'bj-words'); words.append(el('strong', 'bj-name', speaker)); row.append(avatar, words); frag.append(row);
        }
        if (b.note) words.append(el('small', 'bj-remark', b.note));
        if (b.translation) {
          const det = el('details', 'bj-trans'), foreign = el('span', 'bj-foreign', b.translation);
          foreign.lang = b.lang || ''; det.append(el('summary', '', '展开外语'), foreign.cloneNode(true));
          foreign.classList.add('bj-trans-full'); words.append(det, foreign);
        }
        words.append(el('div', 'bj-speech', '「' + b.text + '」')); return;
      }
      speaker = ''; words = null;
      const p = b.parts || [], a = b.attrs || {};
      let verified = false;
      if (['item', 'trade', 'status', 'quest'].includes(b.type) && !waiting) {
        try { verified = options.confirmed?.(b, i) === true; } catch { /* Unverified story text never counts as a receipt. */ }
      }
      switch (b.type) {
        case 'separator': frag.append(el('div', 'bj-separator', b.text || '✧')); break;
        case 'prose': {
          const n = el('div', 'bj-prose'); n.dataset.style = b.style || '';
          if (initial && !b.style && !b.literal && b.text.length >= 26) { n.dataset.initial = 'yes'; initial = false; }
          for (const part of b.inline || [{ type: 'text', text: b.text }]) {
            const tag = part.type === 'strong' ? 'strong' : part.type === 'em' ? 'em' : 'span';
            n.append(el(tag, 'bj-' + part.type, part.text));
          }
          frag.append(n); break;
        }
        case 'scene': case 'time': frag.append(buildSceneCard(b.type, p)); break;
        case 'letter': case 'notice': {
          const paper = card('paper', a.title || '', b.type === 'letter' ? (a.to ? '致 ' + a.to : '信笺') : '告示', b.text);
          if (a.from) paper.append(el('div', 'bj-sign', a.from)); frag.append(paper); break;
        }
        case 'check': check(); break;
        case 'status': frag.append(buildStatusCard(p, verified)); break;
        case 'quest': frag.append(buildQuestCard(p, verified)); break;
        case 'trade': {
          const t = b.trade, n = el('section', 'bj-card bj-trade'); n.dataset.kind = 'trade';
          const th = el('div', 'bj-trade-head');
          th.append(el('strong', 'bj-cardtitle', t.with || '交易'));
          const badge = el('span', 'bj-verify-tag', verified ? '✓ 已核对' : '叙事 · 未入账');
          badge.dataset.verified = verified ? 'yes' : 'no';
          th.append(badge); n.append(th);
          for (const [key, name] of [['give', '付出'], ['get', '得到'], ['balance', '余额']]) {
            if (key === 'balance' && !verified) continue;
            const line = commerce(t[key]); if (!line.childNodes.length) continue;
            line.prepend(el('small', '', name)); n.append(line);
          }
          if (t.note) n.append(el('div', 'bj-content', t.note)); frag.append(n); break;
        }
        case 'item': {
          const group = el('div', 'bj-items');
          for (const item of b.items) group.append(buildLootCard(item, verified));
          frag.append(group); break;
        }
        case 'action': {
          const effect = valid(effects, b.effect, 'magic'), power = clamp(b.power, 1, 3, 2);
          const badge = ({ crit: '暴击', block: '格挡', miss: '落空', hit: '命中' })[b.result] || '';
          const high = power >= 3 || b.result === 'crit';
          const n = el('section', 'bj-card bj-action');
          n.dataset.kind = 'action'; n.dataset.effect = effect; n.dataset.power = String(power);
          if (b.result) n.dataset.result = b.result;
          if (high) n.dataset.high = 'yes';
          if (!waiting && options.mountFx) {
            const art = el('div', 'bj-art'); art.dataset.bg3Effect = effect; art.dataset.power = String(power); art.dataset.result = b.result || '';
            art.setAttribute('aria-hidden', 'true');
            n.append(art);
          }
          const aura = el('div', 'bj-action-aura'); aura.setAttribute('aria-hidden', 'true');
          n.append(aura, actionFrameOrnament());
          const copy = el('div', 'bj-action-copy');
          const top = el('div', 'bj-action-head');
          const meta = el('div', 'bj-action-meta');
          const kickerText = [b.actor, effects[effect]].filter(Boolean).join(' · ');
          meta.append(actionEmblemSvg(effect), el('small', 'bj-kicker', kickerText));
          const pips = el('span', 'bj-action-pips');
          pips.setAttribute('aria-label', '威力 ' + power + ' 阶');
          for (let k = 1; k <= 3; k++) {
            const pip = el('span', 'bj-action-pip', k <= power ? '◆' : '◇');
            if (k <= power) pip.dataset.lit = 'yes';
            pips.append(pip);
          }
          meta.append(pips);
          top.append(meta);
          const mid = el('div', 'bj-action-mid');
          if (b.name || effects[effect]) {
            mid.append(el('strong', 'bj-cardtitle', b.name || effects[effect]));
            const rule = el('span', 'bj-action-rule'); rule.setAttribute('aria-hidden', 'true');
            mid.append(rule);
          }
          if (b.text) mid.append(el('div', 'bj-content', b.text));
          copy.append(top, mid);
          n.append(copy);
          if (!waiting && badge) {
            const resBadge = el('span', 'bj-action-res');
            resBadge.dataset.result = b.result;
            resBadge.append(el('span', 'bj-res-pip', b.result === 'crit' ? '✦' : '◆'), el('span', '', badge));
            n.append(resBadge);
          }
          if (!waiting && options.mountFx) {
            const art = n.querySelector('.bj-art');
            const foot = el('div', 'bj-action-foot');
            const btn = button('↻ 重播', () => { art.dataset.requested = 'yes'; fx?.replay(art); }, 'bj-replay');
            foot.append(btn);
            n.append(foot);
          }
          frag.append(n); break;
        }
        case 'image': {
          const image = options.images?.[pictures++], src = url(image?.url || image);
          if (!src) break;
          const figure = el('figure', 'bj-figure'), img = el('img'); img.alt = image?.alt || '旅途插图';
          img.loading = 'lazy'; img.referrerPolicy = 'no-referrer'; img.decoding = 'async';
          img.addEventListener('error', () => figure.remove(), { once: true });
          img.src = src; figure.append(img); frag.append(figure); break;
        }
        default: if (b.text) frag.append(el('div', 'bj-prose', b.text));
      }
    });
    if (!checks && (options.pending || options.check)) check();
    for (const text of options.thoughts || []) {
      if (typeof text !== 'string' || !text.trim()) continue;
      const folded = el('details', 'bj-fold'); folded.append(el('summary', '', '附注 · 展开查看'), el('pre', 'bj-raw', text)); frag.append(folded);
    }
    flow.replaceChildren(frag); apply(); mountFx();
  }
  function refresh() { if (!alive) return; fx?.dispose(); fx = null; draw(); }
  function destroy() {
    alive = false; closeEditor(); fx?.dispose(); fx = null;
    reduced?.removeEventListener?.('change', apply); win.removeEventListener('storage', storage);
    win.removeEventListener('bg3-journal-prefs', syncEvent); article.remove();
  }
  root.replaceChildren(article); draw();
  reduced?.addEventListener?.('change', apply); win.addEventListener('storage', storage);
  win.addEventListener('bg3-journal-prefs', syncEvent);
  return { destroy, refresh };
}

// 剑湾旅记 · Volumetric dark-fantasy ink-and-foil VFX stage.
// No reads or writes to the host, no network, and no verdict generation.
function mountStoryFx(root, options = {}) {
  const doc = root.ownerDocument, win = doc.defaultView;
  const { sin, cos, PI, min, max, floor, pow, sqrt, abs } = Math, tau = PI * 2;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const frac = x => x - floor(x);
  const rand = i => frac(sin(i * 51.571 + 0.83) * 13471.3);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const smooth = (from, to, t) => {
    const u = clamp((t - from) / max(0.0001, to - from));
    return u * u * (3 - 2 * u);
  };
  const mix = (a, b, t) => a + (b - a) * t;

  const profiles = {
    standard: { fps: 36, ratio: 2, density: 1 },
    smooth:   { fps: 48, ratio: 1.5, density: 0.78 },
    lite:     { fps: 18, ratio: 1, density: 0.48 },
    static:   { fps: 0, ratio: 1.5, density: 0.88 },
  };

  // Rich 18-class dark-fantasy palette: core (bright), mid (saturated), deep (shadow/smoke), bgA/bgB (sky backdrop)
  const themes = {
    sword:    { core: '#f4fbff', mid: '#78d0ff', deep: '#1f5082', accent: '#ffd98c', bgA: '#0a111c', bgB: '#15253a' },
    bow:      { core: '#fff8dc', mid: '#f2cc74', deep: '#24664c', accent: '#76eba8', bgA: '#0a1512', bgB: '#162d24' },
    martial:  { core: '#fff2d8', mid: '#ff9040', deep: '#962610', accent: '#ffd068', bgA: '#170d0a', bgB: '#2d1710' },
    water:    { core: '#e6fbff', mid: '#3cc8f0', deep: '#0c486e', accent: '#98f2ff', bgA: '#06121e', bgB: '#0c293e' },
    fire:     { core: '#fff6d4', mid: '#ff7820', deep: '#9c1c0a', accent: '#ffc848', bgA: '#180907', bgB: '#30130a' },
    ice:      { core: '#f2fdff', mid: '#6cd4ff', deep: '#164c8c', accent: '#c4f4ff', bgA: '#071320', bgB: '#122c46' },
    earth:    { core: '#fff0c8', mid: '#e2a04c', deep: '#5e3616', accent: '#ffc25c', bgA: '#140e09', bgB: '#281c11' },
    wind:     { core: '#e8fff6', mid: '#5ae0b6', deep: '#186a58', accent: '#b4ffe2', bgA: '#081614', bgB: '#122e29' },
    thunder:  { core: '#f4f2ff', mid: '#988cff', deep: '#3626ae', accent: '#7ce4ff', bgA: '#0c0b1b', bgB: '#1b173a' },
    shadow:   { core: '#f8d8ff', mid: '#b668ff', deep: '#46126c', accent: '#ff4c94', bgA: '#0e0715', bgB: '#220e32' },
    poison:   { core: '#eeffba', mid: '#98e436', deep: '#245810', accent: '#d8ff66', bgA: '#0a1409', bgB: '#172b12' },
    heal:     { core: '#fff0d1', mid: '#e6bd79', deep: '#70442d', accent: '#ffeabb', bgA: '#12101b', bgB: '#291f25' },
    detox:    { core: '#f0fffc', mid: '#5ee4d6', deep: '#18646a', accent: '#d6fff8', bgA: '#071618', bgB: '#122f33' },
    holy:     { core: '#fffbec', mid: '#ffda68', deep: '#9c6010', accent: '#fff0b2', bgA: '#151008', bgB: '#2d210f' },
    barrier:  { core: '#eaf8ff', mid: '#60b6ff', deep: '#1a4c9c', accent: '#b8e4ff', bgA: '#081120', bgB: '#132746' },
    summon:   { core: '#ffe6fa', mid: '#e674da', deep: '#581a8a', accent: '#a892ff', bgA: '#13091a', bgB: '#29123a' },
    artifact: { core: '#fff6da', mid: '#f8bc4e', deep: '#884a12', accent: '#ffe292', bgA: '#160f08', bgB: '#2e1e0e' },
    magic:    { core: '#f6edff', mid: '#b482ff', deep: '#4a28a4', accent: '#7cd8ff', bgA: '#0e0b1c', bgB: '#21183e' },
  };
  const timing = {
    sword: [1140, 0.44], bow: [1240, 0.56], martial: [1080, 0.45], water:    [1950, 0.52],
    fire:     [1440, 0.36], ice:      [2000, 0.48], earth:    [1850, 0.48], wind:     [1700, 0.45],
    thunder:  [1360, 0.58], shadow: [1680, 0.51], poison: [1850, 0.49], heal:     [2000, 0.52],
    detox: [1800, 0.48], holy: [2150, 0.58], barrier: [1620, 0.52], summon: [2200, 0.54],
    artifact: [2100, 0.58], magic: [1560, 0.53],
  };

  const weatherType = (label, realm = '') => {
    const s = String(label || '').trim().toLowerCase();
    for (const [k, pattern] of [
      ['ember', /灰烬|火烬|余烬|烈焰|火星|焦灼|熔岩|ember|ash|cinder|fire/],
      ['spores', /孢子|萤光|荧光|幽光|spore/],
      ['thunder', /雷|thunder|lightning/], ['snow', /雪|snow/], ['sand', /沙|尘|sand|dust/],
      ['fog', /雾|霾|fog|haze/], ['rain', /雨|rain/], ['wind', /风|wind/],
      ['cloud', /阴|云|cloud|overcast/], ['clear', /晴|clear|sun/],
    ]) if (pattern.test(s)) return k;
    if (!s && realm) {
      if (realm === 'avernus') return 'ember';
      if (realm === 'underdark') return 'spores';
      if (realm === 'pass' || realm === 'coast') return 'clear';
    }
    return '';
  };

  // Pre-baked offscreen volumetric sprite cache (active in real browsers; zero extra canvases in bare mocks)
  const canSprite = typeof win.OffscreenCanvas === 'function' || typeof win.HTMLCanvasElement === 'function';
  const sprites = new Map();
  function makeOffscreen(size) {
    if (typeof win.OffscreenCanvas === 'function') return new win.OffscreenCanvas(size, size);
    const cv = doc.createElement('canvas');
    cv.width = size; cv.height = size;
    return cv;
  }
  function getSprite(kind, hex) {
    if (!canSprite) return null;
    const key = kind + ':' + hex;
    let img = sprites.get(key);
    if (img) return img;
    if (sprites.size > 180) sprites.clear();
    const size = kind === 'bokeh' ? 64 : kind === 'spark' ? 96 : 128;
    const half = size / 2;
    img = makeOffscreen(size);
    const g = img.getContext('2d');
    if (!g) return null;
    if (kind === 'glow') {
      const rg = g.createRadialGradient(half, half, 0, half, half, half);
      rg.addColorStop(0, '#ffffff');
      rg.addColorStop(0.12, hex + 'e6');
      rg.addColorStop(0.38, hex + '5e');
      rg.addColorStop(0.72, hex + '16');
      rg.addColorStop(1, hex + '00');
      g.fillStyle = rg;
      g.fillRect(0, 0, size, size);
    } else if (kind === 'smoke') {
      const lobes = [
        [0, 0, 0.58, 0.78], [-0.24, -0.10, 0.44, 0.60], [0.25, -0.06, 0.42, 0.56],
        [-0.14, 0.22, 0.40, 0.52], [0.18, 0.18, 0.38, 0.48], [0.02, -0.24, 0.36, 0.48],
      ];
      for (const [ox, oy, rad, op] of lobes) {
        const cx = half + ox * half, cy = half + oy * half, rr = rad * half;
        const rg = g.createRadialGradient(cx, cy, 0, cx, cy, rr);
        rg.addColorStop(0, hex + Math.round(op * 255).toString(16).padStart(2, '0'));
        rg.addColorStop(0.52, hex + Math.round(op * 135).toString(16).padStart(2, '0'));
        rg.addColorStop(1, hex + '00');
        g.fillStyle = rg;
        g.fillRect(0, 0, size, size);
      }
    } else if (kind === 'spark') {
      // Delicate jewel-like 4-point astral star glint (slender needle rays + warm soft core)
      const rg = g.createRadialGradient(half, half, 0, half, half, half * 0.52);
      rg.addColorStop(0, '#ffffffdd');
      rg.addColorStop(0.28, hex + '7a');
      rg.addColorStop(0.72, hex + '14');
      rg.addColorStop(1, hex + '00');
      g.fillStyle = rg;
      g.fillRect(0, 0, size, size);
      g.fillStyle = '#ffffff';
      for (const [rx, ry] of [[half * 0.90, half * 0.036], [half * 0.036, half * 0.90]]) {
        g.beginPath();
        g.moveTo(half - rx, half);
        g.quadraticCurveTo(half - rx * 0.14, half - ry * 0.5, half, half - ry);
        g.quadraticCurveTo(half + rx * 0.14, half - ry * 0.5, half + rx, half);
        g.quadraticCurveTo(half + rx * 0.14, half + ry * 0.5, half, half + ry);
        g.quadraticCurveTo(half - rx * 0.14, half + ry * 0.5, half - rx, half);
        g.fill();
      }
      g.beginPath();
      g.arc(half, half, half * 0.085, 0, tau);
      g.fill();
    } else if (kind === 'bokeh') {
      const rg = g.createRadialGradient(half, half, half * 0.1, half, half, half * 0.92);
      rg.addColorStop(0, hex + '2a');
      rg.addColorStop(0.66, hex + '52');
      rg.addColorStop(0.86, '#ffffffc4');
      rg.addColorStop(0.95, hex + '3e');
      rg.addColorStop(1, hex + '00');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(half, half, half * 0.92, 0, tau);
      g.fill();
    }
    sprites.set(key, img);
    return img;
  }

  let quality = own(profiles, options.quality) ? options.quality : 'standard';
  let motion = options.motion !== false, disposed = false, raf = 0, timer = 0;
  const history = !!options.history;
  const reduce = win.matchMedia?.('(prefers-reduced-motion: reduce)');
  const records = new Map();

  function tools(c) {
    const ink = (color, alpha, width = 1) => {
      c.globalAlpha = clamp(alpha); c.fillStyle = color; c.strokeStyle = color; c.lineWidth = width;
    };
    function line(p, color, alpha = 1, width = 1, fill = false) {
      if (p.length < 4 || alpha <= 0.002) return;
      ink(color, alpha, width); c.beginPath(); c.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
      if (fill) { c.closePath(); c.fill(); } else c.stroke();
    }
    function arc(x, y, r, color, a = 1, w = 1, s = 0, e = tau, filled = false) {
      if (a <= 0.002 || r <= 0.05) return;
      ink(color, a, w); c.beginPath(); c.arc(x, y, max(0.05, r), s, e);
      if (filled) c.fill(); else c.stroke();
    }
    function glow(x, y, r, color, a) {
      if (a <= 0.002 || r <= 0.5) return;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      if (g && typeof g.addColorStop === 'function') {
        g.addColorStop(0, color); g.addColorStop(0.45, color + '55'); g.addColorStop(1, color + '00');
        ink(g, a); c.fillRect(x - r, y - r, r * 2, r * 2);
      } else {
        arc(x, y, r * 0.6, color, a * 0.4, 1, 0, tau, true);
      }
    }
    function linGrad(x0, y0, x1, y1, stops, fallback) {
      if (canSprite && typeof c.createLinearGradient === 'function') {
        const g = c.createLinearGradient(x0, y0, x1, y1);
        if (g && typeof g.addColorStop === 'function') {
          for (const [pos, col] of stops) g.addColorStop(pos, col);
          return g;
        }
      }
      return fallback;
    }
    function stamp(kind, hex, x, y, rx, ry = rx, alpha = 1, rot = 0) {
      if (alpha <= 0.003 || rx <= 0.3 || ry <= 0.3) return;
      const img = getSprite(kind, hex);
      if (img) {
        c.save();
        c.globalAlpha = clamp(alpha);
        c.translate(x, y);
        if (rot) c.rotate(rot);
        c.drawImage(img, -rx, -ry, rx * 2, ry * 2);
        c.restore();
        return;
      }
      c.save();
      c.translate(x, y);
      if (rot) c.rotate(rot);
      c.scale(1, ry / max(0.1, rx));
      if (kind === 'spark') {
        line([-rx, 0, 0, -rx * 0.10, rx, 0, 0, rx * 0.10], hex, alpha, 1, true);
        line([0, -rx, rx * 0.10, 0, 0, rx, -rx * 0.10, 0], '#ffffff', alpha * 0.9, 1, true);
      } else {
        glow(0, 0, rx, hex, alpha * (kind === 'smoke' ? 0.55 : 0.85));
      }
      c.restore();
    }
    function taperedRibbon(pts, widths, fillStyle, alpha) {
      const m = pts.length / 2;
      if (m < 2 || alpha <= 0.002) return;
      const left = [], right = [];
      for (let i = 0; i < m; i++) {
        const x = pts[i * 2], y = pts[i * 2 + 1];
        const px = pts[max(0, i - 1) * 2], py = pts[max(0, i - 1) * 2 + 1];
        const nx = pts[min(m - 1, i + 1) * 2], ny = pts[min(m - 1, i + 1) * 2 + 1];
        const dx = nx - px, dy = ny - py, len = max(0.001, sqrt(dx * dx + dy * dy));
        const ux = -dy / len, uy = dx / len;
        const w = widths[i] ?? 2;
        left.push(x + ux * w, y + uy * w);
        right.push(x - ux * w, y - uy * w);
      }
      c.save();
      c.globalAlpha = clamp(alpha);
      c.fillStyle = fillStyle;
      c.beginPath();
      c.moveTo(left[0], left[1]);
      for (let i = 1; i < m; i++) c.lineTo(left[i * 2], left[i * 2 + 1]);
      for (let i = m - 1; i >= 0; i--) c.lineTo(right[i * 2], right[i * 2 + 1]);
      c.closePath();
      c.fill();
      c.restore();
    }
    // Sculpted 3D crystal prism with distinct dark-sapphire shadow, glacier-cyan mid, and specular ridge
    function crystal(x, y, len, halfW, angle, shadowCol, midCol, litCol, coreCol, alpha) {
      if (alpha <= 0.004 || len <= 1) return;
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      // Lower shadow facet
      line([-len * 0.22, 0, len * 0.14, 0, len, 0, len * 0.08, halfW], shadowCol, alpha * 0.95, 1, true);
      // Upper mid translucent facet
      line([-len * 0.22, 0, len * 0.10, -halfW, len, 0, len * 0.14, 0], midCol, alpha * 0.92, 1, true);
      // Bright inner bevel refraction
      line([len * 0.08, -halfW * 0.62, len * 0.88, 0, len * 0.16, halfW * 0.08], litCol, alpha * 0.72, 1, true);
      // Crisp specular highlight ridge
      line([len * 0.10, -halfW, len, 0], coreCol, alpha * 0.96, 1.3);
      line([-len * 0.18, 0, len * 0.95, 0], '#ffffff', alpha * 0.78, 0.95);
      line([len * 0.08, halfW, len, 0], midCol, alpha * 0.55, 0.8);
      c.restore();
    }
    return { line, arc, glow, linGrad, stamp, taperedRibbon, crystal };
  }

  // SKYCHAIN · an ordered list of *display* coordinates supplied by the host,
  // never a count inferred from spell names, damage rolls, or nearby party members.
  function skyChain(r, t, w, h) {
    const c = r.ctx, { line, stamp, linGrad, taperedRibbon } = r.tools;
    const left = w >= 460 ? .42 : .05, span = w >= 460 ? .54 : .9;
    const scale = clamp(min(w * span / 335, h / 194), .68, 1.38);
    const miss = r.result === 'miss', block = r.result === 'block';
    const hit = r.result === 'hit' || r.result === 'crit';
    const power = [.0,.78,.93,1.1][r.power] * (r.result === 'crit' ? 1.15 : 1);
    const raw = r.el.dataset.chainPoints;
    const points = [];
    if (typeof raw === 'string' && raw.length <= 512) {
      try {
        const data = JSON.parse(raw);
        if (Array.isArray(data) && data.length <= 4) {
          for (const p of data) {
            if (!Array.isArray(p) || p.length !== 2 || !p.every(v => Number.isFinite(v) && v >= 0 && v <= 1)) break;
            const x = w * (left + span * p[0]), y = h * clamp(p[1], .12, .87);
            if (points.some(a => Math.hypot(x-a[0],y-a[1]) < 5)) break;
            points.push([x, y]);
            if (!hit) break;
          }
        }
      } catch { /* invalid geometry is a single discharge */ }
    }
    if (!points.length) points.push([w * (left + span * .54), h * .71]);
    const skyX = w * (left + span * clamp((points[0][0]/w-left)/span - .14,.04,.84));
    const skyY = h * .055;
    const arrivals = points.map((_,i) => .58 - (points.length-1-i) * (points.length === 4 ? .126 : .16));
    const charge = smooth(0,arrivals[0]-.045,t) * (1-smooth(arrivals[0],arrivals[0]+.18,t));
    const after = 1-smooth(.69,.96,t);
    const flare = (a,life) => smooth(-.012,.012,a) * (1-smooth(.013,life,a));
    const density = profiles[quality].density;
    c.save();
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.fillStyle = linGrad(0,0,0,h,[[0,'#060619'],[.67,'#39365d'],[1,'#080e1a']],'#171830');
    c.fillRect(0,0,w,h);
    // One shared, deterministic sky plate. Fine detail stays stationary while
    // the bolt walks across it; no per-frame, per-pixel noise or external asset.
    if (canSprite) {
      const key = 'skychain-clouds';
      if (!sprites.has(key)) {
        const sky = makeOffscreen(256); sky.height = 112;
        const g = sky.getContext('2d');
        if (g && typeof g.createImageData === 'function') {
          const im = g.createImageData(256,112);
          function noise(x,y) {
            const a=floor(x), b=floor(y)*173, u=smooth(0,1,frac(x)), v=smooth(0,1,frac(y));
            return mix(mix(rand(a+b),rand(a+b+1),u),mix(rand(a+b+173),rand(a+b+174),u),v);
          }
          for(let y=0;y<112;y++) for(let x=0;x<256;x++) {
            const k=(y*256+x)*4, z=y/112, a=x/48, b=y/29+.28*sin(x*.068);
            const cloud=noise(a,b)*.5+noise(a*2,b*2)*.25+noise(a*4,b*4)*.14+noise(a*9,b*8)*.075+noise(a*19,b*17)*.035;
            const ridge=noise(x/31,9)*.15+noise(x/8,13)*.058+noise(x/2,10)*.018;
            const lit=(.16+smooth(.09,.74,z)*.77)*(.25+.88*smooth(.23,.65,cloud)+.20*sin(14*cloud));
            const luminance = z>.89-ridge ? .055+ridge*.27 : z>.91-ridge*1.85 ? .13+.75*ridge : lit;
            im.data[k]=6+69*luminance;im.data[k+1]=8+72*luminance;im.data[k+2]=20+108*luminance;im.data[k+3]=255;
          }
          g.putImageData(im,0,0);sprites.set(key,sky);
        }
      }
      if(sprites.has(key)) c.drawImage(sprites.get(key),0,0,w,h);
    }
    c.globalCompositeOperation='screen';
    stamp('glow','#819fff',skyX,skyY,h*1.05,h*.45,.12+.62*charge);
    // Soft horizontal charge inside the clouds, not a white frame flash.
    for(let i=0;i<9;i++) {
      const x=skyX+(rand(41+i)-.5)*h*.78,y=skyY+rand(i+34)*h*.1;
      stamp('glow','#a2a3ff',x,y,h*.39,h*.07,charge*(.08+.14*rand(i+230)),-.12);
    }
    // Seeded midpoint displacement: the leader, return stroke, tributaries
    // and fading filament all follow the same channel, including during seek.
    function fork(a,b,seed,depth,amp) {
      const path=[a[0],a[1]];
      function split(x,y,u,v,j,d) {
        if(!d){path.push(u,v); return;}
        const dx=u-x,dy=v-y,bend=(rand(seed+17*j)-.5)*amp,drift=(rand(seed+j*5)-.5)*.34;
        const px=x+dx*(.5+drift)-dy*bend,py=y+dy*(.5+drift)+dx*bend;
        split(x,y,px,py,j*2,d-1);split(px,py,u,v,j*2+1,d-1);
      }
      split(a[0],a[1],b[0],b[1],1,depth);
      return path;
    }
    function prefix(path,p) {
      if(p>=1)return path;
      const f=clamp(p)*(path.length/2-1),k=floor(f)*2;
      return path.slice(0,k+2).concat(mix(path[k],path[k+2],frac(f)),mix(path[k+1],path[k+3],frac(f)));
    }
    for(let i=0;i<points.length;i++) {
      const a=i?points[i-1]:[skyX,skyY], b=points[i],age=t-arrivals[i],seed=218+i*429;
      const reveal=smooth(i?-.087:-.156,0,age);
      if(reveal<=0 || !after)continue;
      const end=miss?[b[0]+(b[0]>w*.74?-1:1)*h*.43,b[1]-h*.16]:b;
      const main=fork(a,end,seed,5,.47), path=prefix(main,reveal);
      const strike=age>=0 && (hit||block)?flare(age,.127):0,echo=hit?flare(age-.093,.07)*.23:0;
      const voltage=(.035+.28*reveal+strike*.75+echo)*(1-.48*smooth(.035,.20,age))*after;
      const strength=scale*power*(1-i*.085),radius=strength*(.52+strike*.98);
      const leadX=path[path.length-2],leadY=path[path.length-1];
      // The dim side channels die before the next jump.
      for(let j=0;j<floor(9*density);j++) {
        const k=2*(2+floor(rand(seed+j+49)*24));
        if(k/64>reveal)continue;
        const x=main[k],y=main[k+1], sign=j%2?1:-1;
        const ang=Math.atan2(end[1]-a[1],end[0]-a[0])+sign*(.42+rand(seed+j+109)*1.13);
        const len=min(h*.34,Math.hypot(a[0]-end[0],a[1]-end[1])*.37)*(.26+rand(seed+j)*.88);
        const arm=fork([x,y],[x+cos(ang)*len,y+sin(ang)*len],seed+j*127,4,.66);
        const intensity=voltage*(1-smooth(.045,.175,age));
        line(arm,'#798bff',intensity*.25,3*scale);
        taperedRibbon(arm,Array.from({length:17},(_,k)=>scale*(1-k/16)*.8),'#d7eaff',intensity*.82);
        line(fork([arm[14],arm[15]],[arm[14]+cos(ang+sign)*len*.38,arm[15]+sin(ang+sign)*len*.38],seed+j,3,.58),'#c6d8ff',intensity*.55,.57*scale);
      }
      // Thin white-hot core on top of a scattered blue-violet corona.
      for(let k=0;k<path.length-2;k+=8)stamp('glow','#675dff',path[k],path[k+1],scale*47,scale*40,voltage*.29);
      line(path,'#4942f8',voltage*.15,radius*11);
      line(path,'#847fff',voltage*.46,radius*4);
      line(path,'#c9eaff',voltage*.89,radius*1.83);
      taperedRibbon(path,Array.from({length:path.length/2},(_,k)=>radius*(.38+.55*rand(seed+1+k))),'#ffffff',voltage);
      stamp('glow','#afd9ff',leadX,leadY,20*scale,19*scale,(1-reveal)*.55);
      if(miss || age<0 || (!hit&&!block))continue;
      // A narrow return stroke races back along this exact channel, never
      // along the next segment. The white leading edge cools to violet.
      const [x,y]=b;
      if(age<.162) {
        const front=smooth(0,.102,age), back=smooth(.038,.162,age);
        const pulse=[];
        for(let k=0;k<=12;k++){
          const q=clamp(1-mix(back,front,k/12))*32,j=2*min(31,floor(q)),u=q-j/2;
          pulse.push(mix(main[j],main[j+2],u),mix(main[j+1],main[j+3],u));
        }
        const hot=(1-back)*(block?.6:1)*after;
        line(pulse,'#80b4ff',hot*.34,strength*5.7);
        line(pulse,'#f4fdff',hot,strength*1.48);
        stamp('glow','#89d7ff',pulse[24],pulse[25],43*strength,24*strength,.7*hot);
      }
      if(!block) {
        // Wet mist briefly catches the discharge below the terminal.
        const veil=(1-smooth(.01,.22,age))*after;
        for(let j=0;j<9;j++) {
          const dx=(rand(seed+j+409)-.5)*57*strength,dy=(j+1)*1.65*strength;
          const len=(4+rand(seed+j+442)*21)*strength;
          line([x+dx-len*.5,y+dy,x+dx+len*.5,y+dy-.46*strength],'#ada9ff',veil*.45*(1-j/10),scale);
        }
      }
      stamp('glow','#747bff',x,y,scale*115,scale*76,strike*.76);
      stamp('glow','#baf0ff',x,y,scale*38,scale*23,strike*.87);
      if(block) {
        const p=fork([x-scale*37,y+scale*7],[x+scale*37,y-scale*7],57,4,.085);
        line(p,'#9ce7ff',strike,scale*2);
        stamp('glow','#8fe2ff',x,y,scale*74,scale*4,strike,-.18);
      } else {
        stamp('glow','#e0f5ff',x,y,scale*63,scale*2.9,strike*.82,-.075);
      }
      const life=clamp(age/.205);
      for(let j=0;j<floor(20*density);j++){
        const u=rand(seed+17*j+3), ang=PI*(1.04+.93*rand(seed+j*12));
        const length=scale*(13+u*59)*(1-pow(1-life,3));
        const dx=cos(ang)*length,dy=sin(ang)*length+life*life*scale*29;
        line([x+dx,y+dy,x+dx*(.74+.23*life),y+dy*(.74+.23*life)], j%3?'#b1dfff':'#e3ceff', (1-life)*(.38+u*.62),scale*(.54+u));
      }
    }
    c.restore();
  }

  function action(r, t, w, h) {
    if (r.kind === 'thunder') return skyChain(r, t, w, h);
    const { ctx: c, kind, result } = r;
    const { line, arc, glow, linGrad, stamp, taperedRibbon, crystal } = r.tools;
    const th = themes[kind] || themes.magic;
    const [, beat] = timing[kind] || [1800, 0.5];
    const high = r.power >= 3 || result === 'crit';
    const powerScale = [0, 0.84, 1.0, 1.22][r.power] * (result === 'crit' ? 1.15 : result === 'miss' ? 0.76 : 1);
    const n = profiles[quality].density * (high ? 1.22 : 1);

    if (kind === 'fire') {
      // One moving light, then (and only then) a detonation. Static posters use
      // the existing seek/beat path; t==1 is intentionally the empty scorched set.
      const miss = result === 'miss', shield = result === 'block';
      const wide = w >= 460, s = min(h / 188, w / (wide ? 520 : 320), 1.45);
      const ax = w * (wide ? .43 : .125), ay = h * .61;
      const bx = w * (wide ? .708 : .584), by = h * .575;
      const size = s * (.72 + .12 * r.power) * (result === 'crit' ? 1.07 : 1);
      const u = t / beat, age = max(0, u - 1), struck = (shield || result === 'hit' || result === 'crit') && u >= 1;
      const windup = smooth(0, .383, u), fly = clamp((u - .383) / .617, 0, 1.86);
      const travel = miss ? min(1.86, fly * (.50 + .5 * fly)) : min(1, fly * (.5 + .5 * fly));
      const tx = mix(ax, bx, travel), ty = mix(ay, by, travel) - sin(min(1, travel) * PI) * 18 * s - (miss ? 67 * s * travel : 0);
      const flare = struck ? 1 - smooth(.04, .32, age) : 0;
      const recoil = r.active && struck && canAnimate() ? (1 - smooth(0, .19, age)) * s * (high ? 3.5 : 2) : 0;
      const seed = i => rand(i * 9.217 + 860.11);
      c.save();
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.fillStyle = linGrad(0, 0, 0, h, [[0,'#100e15'],[.67,'#25181a'],[.675,'#372323'],[1,'#100e14']], '#171116');
      c.fillRect(0, 0, w, h);
      c.translate(recoil * sin(age * 97), recoil * cos(age * 77) * .68);
      // A broken basalt shelf gives the light an actual receiver; no target marker.
      const floorY = h * .687;
      for (let i = 0; i < 28; i++) {
        const x = w * i / 27, y = floorY + seed(i) * s * 3;
        const sw = w / 26, sy = (4 + 18 * seed(i + 100) + 16*pow(sin(i*.38),4)) * s;
        line([x-sw,y,x-sw*seed(i+41),y-sy*.8,x+sw*(seed(i+24)-.3),y-sy,x+sw,y-2*s,x+sw,y+3*s], i%2 ? '#19141a' : '#16131a', .72, 1, true);
      }
      c.globalCompositeOperation = 'screen';
      const hot = struck ? (1 - smooth(.05, 1.1, age)) : (1 - smooth(1, 1.5, u)) * (.13 + .14 * windup) * smooth(0,.13,u);
      const refX = struck ? bx : tx;
      stamp('glow','#ed3b0c',refX,floorY+6*s, (struck?173:68)*size, (struck?31:12)*s,hot*.57);
      for (let i = 0; i < 62; i++) {
        const dx = (seed(i+222)-.5)*312*s, y = floorY + (3+pow(seed(i+312),2)*48)*s;
        const light = pow(max(0,1 - abs(dx)/(struck ? 154*s : 45*s)),2) * hot;
        line([refX+dx,y,refX+dx+(1+seed(i+520)*23)*s,y-.6*s], i%4 ? '#ff5a20':'#ffc772',light*(.36+seed(i+823)*.46),(.5+seed(i+712)*1.3)*s);
      }

      // Broken reflection on the masonry; darkest when the fire is spent.
      for (let i=0; i<26; i++) {
        const x=w*seed(i+506), y=floorY+(6+seed(i+760)*37)*s;
        const d=seed(i+801)*32*s;
        const lit=clamp(1-abs(refX-x)/(138*s))*hot;
        c.globalCompositeOperation='source-over';
        line([x-d,y,x-d*.42,y-2*s,x+d*.2,y-2.4*s,x+d,y,x+d*.1,y+4*s],'#100d14',.57,1,true);
        line([x-d,y,x-d*.42,y-2*s,x+d*.2,y-2.4*s],'#ce6941',.05+lit*.78,.95*s);
      }
      c.globalCompositeOperation='screen';

      // Small baked turbulence fields. Compute once per reader, never per frame.
      // Typed pixel data stays in a local, detached buffer; no texture downloads.
      function plume(ash, x, y, rx, ry, rot, alpha) {
        if (alpha < .008 || rx < .3 || ry < .3) return;
        const key = ash ? 'coal.v3' : 'pyre.v3';
        let img = sprites.get(key);
        if (!img && canSprite) {
          const dim = 128, buf = makeOffscreen(dim), ctx = buf.getContext('2d');
          if (ctx?.createImageData && ctx.putImageData) {
            const pix = ctx.createImageData(dim,dim);
            const grid = new Float32Array(4096);
            for (let i=0; i<4096; i++) grid[i]=seed(i+93);
            const sample = (a,b) => grid[(a&63) + ((b&63)<<6)];
            const noise = (a,b) => {
              const k=floor(a), l=floor(b), f=smooth(0,1,a-k), g=smooth(0,1,b-l);
              return mix(mix(sample(k,l), sample(k+1,l),f),mix(sample(k,l+1),sample(k+1,l+1),f),g);
            };
            for(let j=0;j<dim;j++) for(let i=0;i<dim;i++){
              const a=i/64-1, b=j/64-1, d=sqrt(a*a+b*b);
              if (d>1) continue;
              const v=a*3+4+noise(b*3+3,a*3+2)*1.6, z=b*3+2+noise(a*3,b*3+8)*1.6;
              const f=.53*noise(v,z)+.28*noise(v*2.4,z*2.4)+.135*noise(v*5.2,z*5.2)+.055*noise(v*12,z*12);
              const heat=clamp(.84-d*.97+(f-.48)*1.4), p=(j*dim+i)*4;
              const r0=ash ? 16 + f*47 : 139 + 116*smooth(.04,.34,heat);
              const g0=ash ? 12 + f*24 : 18 + 234*pow(heat,1.52);
              const b0=ash ? 17 + f*16 : 4 + 198*pow(heat,3.65);
              pix.data[p]=r0;pix.data[p+1]=g0;pix.data[p+2]=b0;
              pix.data[p+3]=255*(1-smooth(.72,1,d))*smooth(0,ash ? .4 : .24,heat);
            }
            ctx.putImageData(pix,0,0);img=buf;sprites.set(key,img);
          }
        }
        if (!img) { stamp(ash?'smoke':'glow',ash?'#40211a':'#ff751c',x,y,rx,ry,alpha,rot); return; }
        c.save();c.globalAlpha=clamp(alpha);c.translate(x,y);c.rotate(rot);c.drawImage(img,-rx,-ry,rx*2,ry*2);c.restore();
      }

      // Winding filaments collapse into a white pellet; attached wake, no fixed bloom.
      if (!struck && (!miss || u < 1.6)) {
        const vis = (1-smooth(1.04,1.56,u))*smooth(0,.08,u);
        const radius=(2+windup*14)*size;
        const dir = miss ? -.47 : -.08 - .23*cos(fly*PI);
        for (let i=0;i<floor(19*n);i++) {
          const a=seed(i+884)*tau+windup*2.75, dist=(1-windup)*(18+seed(i+72)*70)*s;
          const k=dist+radius*.53;
          line([ax+cos(a-.12)*(k+6*s),ay+sin(a-.12)*(k+6*s),ax+cos(a)*k,ay+sin(a)*k],'#ffaf56',vis*(1-windup),s*1.2);
        }
        stamp('glow','#ec3507',tx,ty, 5.1*radius,3.9*radius,vis*.96);
        if (fly>0) {
          const length=min(tx-ax,116*s);
          for (let j=10;j>=1;j--) {
            const q=j/10,x=tx-length*q, y=ty-length*q*sin(dir)+sin(q*7-u*10)*4*s*q;
            plume(false,x,y,(20+q*10)*size,(17-10*q)*size,dir,vis*(1-q*.9)*.83);
          }
          for(let i=0;i<floor(27*n);i++){
            const q=frac(seed(i+314)+u*1.5), x=tx-q*length, y=ty-q*length*sin(dir)+(seed(i+754)-.5)*q*42*s;
            line([x,y,x-(2+seed(i+946)*13)*s,y+(seed(i+945)-.5)*4*s],'#ff9938',vis*(1-q),s*.95);
          }
        }
        plume(false,tx,ty,radius*1.95,radius*1.66,u*6,vis);
        stamp('glow','#ffb337',tx,ty,radius*1.42,radius*1.4,vis);
        arc(tx,ty,radius*.38,'#fffeed',.91*vis,1,0,tau,true);
      }

      if (struck && age < 1.77) {
        const life=1-smooth(.67,1.75,age);
        const sweep=1-pow(1-clamp(age/.64),3);
        const span=size*(shield ? .65 : 1);
        const blast=1-smooth(.13,.86,age);
        const drift=smooth(.08,1.66,age);
        c.globalCompositeOperation='source-over';
        // Offset shapes break radial symmetry and separate smoke from its fiery rim.
        for (let k=0;k<14;k++) {
          const a=seed(k+82)*tau, dx=cos(a)*(18+seed(k+19)*87), dy=sin(a)*26-15;
          const rad=(23+seed(k+220)*44)*span*(.39+.61*sweep);
          plume(true,bx+(dx*sweep+drift*19)*span,by+(dy*sweep-drift*(33+seed(k+151)*27))*s,rad*1.25,rad,a+age,life*.86);
        }
        c.globalCompositeOperation='screen';
        stamp('glow','#f3450a',bx,by-7*s,161*span,117*span,blast*.72);
        if (shield) {
          c.save();c.translate(bx+7*s,by);c.scale(.36,1);
          arc(0,0,53*s,'#a7e2ff',blast*.96,3*s,-1.49,1.49);c.restore();
        }
        // Hot lobes run out at different times so the core caves in before the ash.
        for (let k=0;k<16;k++) {
          const a=seed(k+143)*tau;
          const move=1-pow(1-clamp(age/(.19+seed(k+161)*.21)),3);
          const dx=(shield ? -abs(cos(a))*.67 : cos(a))*(36+seed(k+219)*58);
          const dy=-10+sin(a)*(sin(a)>0 ? 18 : 46);
          const rad=(20+seed(k+340)*40)*span*(.40+.60*move);
          const alpha=1-smooth(.10+seed(k+49)*.12,.45+seed(k+479)*.5,age);
          c.globalCompositeOperation=k%3===0?'screen':'source-over';
          plume(false,bx+dx*move*span,by+(dy*move-drift*64)*s,rad,rad*(.8+.45*age),a+age*2.1,alpha*.90);
        }
        c.globalCompositeOperation='screen';
        stamp('glow','#ffbb45',bx,by,67*span,59*span,blast);
        stamp('glow','#ffedbd',bx,by,108*span,12*span,flare*.92);
        // Contact lights a broken path through the masonry. Wave fronts
        // follow the floor, then cool to thin fissures under the falling ash.
        if(!shield && age>.025) {
          const advance=1-pow(1-clamp((age-.025)/.76),2);
          for(const side of [-1,1]) {
            for(let j=0;j<3;j++) {
              const reach=(79+seed(450+j+side*6)*63)*span;
              const depth=(j*13+2)*s, count=12;
              let x=bx,y=floorY;
              for(let k=1;k<=count;k++) {
                const u=k/count,light=clamp((advance-u)*count+1);
                if(!light)break;
                const nx=bx+side*reach*u, ny=floorY+depth*u+(seed(650+side*90+j*21+k)-.5)*7*s;
                const a=light*(1-smooth(.23+.2*u,1.28+.31*u,age))*(1-.75*u);
                line([x,y,mix(x,nx,light),mix(y,ny,light)],'#ff4a0d',.39*a,2.7*s);
                line([x,y,mix(x,nx,light),mix(y,ny,light)],'#ffb455',a,.81*s);
                x=nx;y=ny;
              }
              const lift=smooth(.09,.72,age),alpha=smooth(.025,.18,age)*(1-smooth(.25,.91,age));
              plume(true,x,y-lift*11*s,(13+lift*16)*s,(4+lift*8)*s,side*.21,.46*alpha);
              stamp('glow','#ff7627',x,y,27*s,7*s,alpha*.74);
            }
          }
        }
        const num=floor(92*n);
        for (let i=0;i<num;i++) {
          const a=seed(i+644)*tau, speed=.25+seed(i+104)*.82;
          const q=clamp(age/(.6+seed(i+985)*1.07)), f=1-pow(1-q,4);
          const sx=(shield ? -abs(cos(a)) : cos(a))*speed*169*span, sy=sin(a)*speed*84*s;
          const px=bx+sx*f, py=by+sy*f+(q*q*86-12*f)*s;
          const bright=1-smooth(.18,1,q);
          const len=(.02+.21*seed(i+703))*(1-f);
          if (py>floorY+27*s || bright<=0) continue;
          line([px-sx*len,py-(sy-12*s)*len,px,py],i%4 ? '#ff8825':'#fff1bd',bright,(.47+seed(i+9)*1.35)*s);
          if (i%6===0) stamp('glow','#ff750c',px,py,6*s,4*s,bright*.86);
        }
        c.globalCompositeOperation='source-over';
        for(let i=0;i<13;i++){
          const q=clamp(age/(.72+.59*seed(i+117))), dx=(shield?-seed(i+410)*.5:seed(i+410)-.5)*236*span;
          const x=bx+dx*(1-pow(1-q,2)), y=by+(28*q*q-sin(q*PI)*(24+seed(i+185)*65))*s;
          const d=(.85+seed(i+319)*2.8)*s*smooth(.062,.175,age);
          line([x-d,y,x,y-d*.9,x+d,y+d*.2,x+d*.4,y+d*.6],'#1c1313',smooth(.06,.17,age)*(1-smooth(.66,1,q)),1,true);
          line([x-d,y,x,y-d*.9],'#ffb038',smooth(.06,.17,age)*(1-smooth(.27,.84,q)),s*.9);
        }
      }
      c.restore();
      return;
    }

    // Three-stage cinematic envelopes: Anticipation -> Climax -> Luminous Illustrated Afterglow
    const flight = smooth(beat * 0.30, beat, t);

    // Responsive coordinate framing: matches CSS @container (max-width: 440px) breakpoint!
    const wide = w >= 460;
    const fxX = wide ? w * 0.69 : w * 0.50;
    const fxY = wide ? h * 0.50 : h * 0.52;
    const scale = clamp(min(w / (wide ? 540 : 310), h / 184), 0.72, 1.38);

    c.save();
    // 1. Rich elemental sky gradient backdrop
    const sky = linGrad(0, 0, w, h, [[0, th.bgA], [0.55, th.bgB], [1, th.bgA]], th.bgB);
    c.globalAlpha = 1;
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);

    // Ambient elemental color spill across entire card width
    c.globalCompositeOperation = 'screen';
    stamp('glow', th.deep, fxX, fxY, w * 0.44, h * 0.84, 0.13);
    stamp('glow', th.mid, fxX, fxY, w * 0.26, h * 0.58, 0.025);
    stamp('glow', th.accent, wide ? w * 0.18 : w * 0.5, h * 0.18, w * 0.26, h * 0.52, 0.05);

    // Faint engraved arcane astrolabe watermark in stage background
    c.save();
    c.translate(fxX, fxY);
    arc(0, 0, 74 * scale, th.mid, 0.07, 0.85);
    arc(0, 0, 56 * scale, th.core, 0.05, 0.65);
    line([-88 * scale, 0, 88 * scale, 0], th.mid, 0.045, 0.65);
    line([0, -76 * scale, 0, 76 * scale], th.mid, 0.045, 0.65);
    c.restore();


    switch (kind) {
      case 'sword': {
        // A single honed edge. Its fan is a time history, truncated on parry.
        const hit=result==='hit'||result==='crit', stop=result==='block', crit=result==='crit';
        const age=t-beat, s=min(w/(wide?545:318),h/185,1.5);
        const p=stop&&age>=0?.55-.26*smooth(0,.23,age):smooth(beat-.22,beat+.19,t);
        const light=smooth(0,.16,t)*(1-smooth(.58,.91,t));
        c.save(); c.translate(fxX,fxY-(result==='miss'?27*s:0)); c.scale(s,s);
        const edge=u=>[-135+270*u,68-102*u-41*sin(PI*u)];
        const [x,y]=edge(p);
        for(let j=0;j<12;j++){
          const pts=[], widths=[], a=rand(j+86);
          const lead=max(0,p-(j<3?0:a*.18)), trail=max(0,lead-(j<3?.76:.25+a*.5));
          for(let i=0;i<=28;i++){
            const v=i/28,u=mix(trail,lead,v),[px,py]=edge(u);
            const offset=j===0?10:j===1?4:j===2?0:(a-.16)*45;
            pts.push(px+offset*(.5-u),py+offset*(.33+.67*sin(PI*u)));
            widths.push((j===0?15:j===1?6:j===2?1.6:.22+a*.54)*pow(sin(PI*v),.72)*(.65+.12*r.power));
          }
          taperedRibbon(pts,widths,j===0?'#3878be':j===1?'#75d8ff':j===2?'#ffffff':th.mid,light*(j<3?.88:.5)*smooth(.015,.28,p));
        }
        stamp('glow',th.mid,x,y,45,14,light*.64,-.55);
        stamp('spark','#ffffff',x,y,22,18,light,-.4);
        if(age>=0&&(hit||stop)){
          const a=1-smooth(.09,.48,age), f=1-pow(1-clamp(age/.54),3);
          const [cx,cy]=edge(stop?.55:smooth(0,.41,.22));
          if(stop)line([cx+12,cy-52,cx,cy,cx+7,cy+47],th.core,a,2);
          stamp('spark','#ffe7a9',cx,cy,crit?83:48,31,a*a,.98);
          for(let i=0;i<(crit?48:25)*n;i++){
            const dx=(stop?-1:1)*(14+rand(i+87)*106),dy=rand(i+202)*144-68;
            const xx=cx+dx*f, yy=cy+dy*f+age*age*211;
            line([xx,yy,xx-dx*.15*a,yy-dy*.15*a-4*age],i%4?'#ffbd67':th.core,a*rand(3+i),.55+rand(i+11));
          }
        }
        c.restore();break;
      }
      case 'bow': {
        // White-feathered flight, drawn taut, then free. The shaft flexes only on contact.
        const stop=result==='block', hit=result==='hit'||result==='crit', crit=result==='crit';
        const a=t-beat, s=min(w/(wide?550:324),h/190,1.5);
        const pull=smooth(0,.22,t), u=clamp((t-.22)/(beat-.22),0,1.85);
        const f=stop||hit?min(1,u):u, fly=f*(.75+.25*f);
        const x=-99+99*fly+19*(1-pull)-(stop?84*smooth(0,.29,a):0);
        const y=9*(1-fly)-sin(f*PI)*14+(stop?310*max(0,a)**2:0)-(result==='miss'?45*f:0);
        const fade=smooth(0,.16,t)*(1-smooth(.66,.96,t));
        c.save();c.translate(fxX+64*s,fxY);c.scale(s,s);
        const feather=fade*(1-smooth(.23,.48,t));
        for(let i=0;i<15;i++){
          const dx=rand(i+5)*85, dy=(rand(i+22)-.5)*150*(1-pull*.93);
          line([-120-dx,9+dy,-108-dx,9+dy*.75],th.accent,feather*.55,.8);
        }
        for(let i=0;i<10;i++){
          const pts=[],width=[];
          for(let j=0;j<=18;j++){
            const v=j/18,q=max(0,f-(1-v)*.88);
            pts.push(-99+99*q*(.75+.25*q),9*(1-q)-sin(q*PI)*14-(result==='miss'?45*q:0)+sin(q*7+i*.7)*(1-v)*(4+i*1.75));
            width.push(sin(PI*v)*(i===0?5:.62));
          }
          taperedRibbon(pts,width,i%2?th.mid:th.accent,fade*(1-smooth(0,.2,a))*.58);
        }
        c.save();c.translate(x,y);c.scale(.88,.88);
        c.rotate(-.07-.24*cos(PI*f)-(result==='miss'?.31:0)-(stop?2.3*smooth(0,.26,a):0));
        const flex=hit&&a>0?sin(a*131)*4*(1-smooth(0,.19,a)):0;
        stamp('glow','#efb53e',-32,0,72,12,fade*.55);
        line([-97,flex,-61,-flex,-14,0],'#c68a49',fade,3);
        line([-97,flex-1,-61,-flex-1,-14,-1],th.core,fade,1);
        for(const d of [-1,1]){
          line([-99,flex,-105,flex+8*d,-84,flex+7*d,-71,flex],d===1?'#b88b4b':th.core,fade,1,true);
          for(let i=0;i<6;i++)line([-98+i*4,flex,-103+i*4,flex+d*8],'#392a18',fade*.78,.9);
          line([0,0,-24,d*8,-17,0],d===1?'#bf8a3e':'#fff7ce',fade,1,true);
        }
        c.restore();
        if(a>=0&&(stop||hit)){
          const b=1-smooth(.06,.35,a), e=1-pow(1-clamp(a/.42),3);
          if(stop)line([10,-54,0,0,12,53],th.accent,b,2);
          stamp('spark',th.core,0,0,crit?52:33,42,b,.23);
          for(let i=0;i<(crit?36:18)*n;i++){
            const dx=(stop?-1:1)*(12+rand(i+13)*74), dy=(rand(i+37)-.52)*113;
            const xx=dx*e, yy=dy*e+310*a*a;
            line([xx,yy,xx-dx*.16*b,yy-dy*.16*b,xx-dx*.08*b,yy-dy*.08*b+2],i%3?th.mid:th.core,b,1,true);
          }
        }
        c.restore();break;
      }
      case 'martial': {
        // Inhale draws grit inward. A low travelling pressure front displaces the stone floor.
        const hit=result==='hit'||result==='crit',stop=result==='block',crit=result==='crit';
        const a=t-beat, s=min(w/(wide?560:316),h/180,1.45), age=max(0,a);
        const lift=smooth(.02,.27,t), front=smooth(beat-.18,beat,t), leave=smooth(0,.29,a);
        const force=crit?1.3:.76+.08*r.power, pulse=1-smooth(0,.47,age);
        c.save();c.translate(fxX,fxY+26*s);c.scale(s,s);
        c.globalCompositeOperation='source-over';
        for(let i=-8;i<=8;i++){
          const dx=i*20, q=clamp(1-abs(dx)/135), impact=hit?max(0,a-abs(i)*.019):0;
          const y=rand(i+49)*7-(hit?sin(PI*clamp(impact/.32))*q*23*force:0);
          const x=dx+Math.sign(dx)*8*leave*q*pulse*(hit?1:0);
          line([x-12,y+3,x-4,y-2,x+11,y,x+14,y+16,x-10,y+23],'#1c1314',.94,1,true);
          line([x-12,y+3,x-4,y-2,x+11,y],th.accent,.21+(impact>0?.65*pulse*q:0),1.25);
          if(impact>0)line([x-4,y,x-2,y+5,x-7,y+11,x-6,y+17],th.mid,pulse*q,1.6);
        }
        c.globalCompositeOperation='screen';
        const head=-98+98*front+(hit?0:stop?-57:164)*leave, y=-10-(result==='miss'?34:0);
        for(let i=0;i<26*n;i++){
          const k=rand(i+65), dy=(rand(i+12)-.5)*108, v=lift*.8+.2*front;
          const x=head-(1-v)*k*105-k*63, yy=y+dy*(1-.84*v);
          line([x,yy,x+10+front*21,yy-dy*.09],i%5?th.mid:th.core,lift*(1-smooth(0,.17,a))*.66,1+k*.6);
        }
        stamp('glow',th.mid,head-18,y,49,21,lift*(1-smooth(0,.22,a))*.74);
        if(a>=0&&(hit||stop)){
          const f=1-pow(1-clamp(a/.43),3);
          for(const d of [-1,1]){
            if(stop&&d===1)continue;
            for(let i=0;i<13*n;i++){
              const k=rand(i+28), x=d*(10+(45+k*87)*f), yy=-sin(PI*f)*28*k+5-age*35;
              stamp('smoke',i%2?'#ae5429':'#efb276',x,yy,14+22*f,8+29*k*f,pulse*(.16+.16*k));
              const z=-8-(23+rand(i+7)*86)*f+age*age*530;
              line([x,z,x+d*7*k,z+1,x+3,z+6*k,x-d*3,z+3],i%3?th.mid:th.core,pulse,1,true);
            }
          }
          for(let j=0;j<4;j++){
            const pts=[], widths=[];
            for(let i=0;i<=24;i++){
              const u=i/24;
              pts.push((stop?-1:1)*(9+f*(44+j*13))*sin(PI*u)-12*u,y+(u-.5)*(54+f*68));
              widths.push(sin(PI*u)*(j===0?5:1.3)*force);
            }
            taperedRibbon(pts,widths,j?th.mid:th.core,pulse*pulse);
          }
          stamp('glow','#ff8b27',0,0,93,44,pulse*pulse*.75);
        }
        c.restore();break;
      }
      case 'water': {
        // A breaking comb of water: the lip overtakes its base, curls, then collapses.
        const hit=result==='hit'||result==='crit', block=result==='block', pass=!hit&&!block;
        const d=clamp((t-beat)/(1-beat)), a=smooth(0,.18,t)*(1-smooth(.61,.98,t));
        const s=min(scale,h/173,w/(wide?555:312))*(.82+.056*r.power);
        c.save(); c.translate(fxX,fxY); c.scale(s,s); c.globalCompositeOperation='source-over';
        const x=mix(-102,37,smooth(.06,beat+.035,t))+(pass?155*smooth(beat,.93,t):block?-65*d:23*d);
        const tall=smooth(0,.39,t)*(pass?1:1-smooth(.54,.81,t));
        const floorY=45-(result==='miss'?34:0)*flight;
        const pool=linGrad(0,-55,0,51,[[0,'#c4ffff'],[.25,'#2397b0'],[.7,'#075682'],[1,'#0a2334']],'#097993');
        stamp('glow','#279fc2',x-26,floorY-45*tall,102,68,.5*a);
        for(let k=0;k<11;k++){
          const pts=[], widths=[], z=k/10;
          for(let i=0;i<=42;i++){
            const u=i/42, v=smooth(.50,1,u), curl=v*3.83;
            const px=x-165*pow(1-u,3)+31*sin(curl-1.67)*tall-19*z;
            const py=floorY-(65+18*z)*smooth(.02,.62,u)*tall+27*cos(curl+1.63)*tall*v+
              (4+z*5)*sin(u*9+z*5+t*11)*(1-v)+z*8;
            pts.push(px,py); widths.push((k===0?19:1.15)*sin(PI*u)**.62);
          }
          taperedRibbon(pts,widths,k===0?pool:k%3?th.mid:th.core,(k===0?.98:k%3?.36:.65)*a);
          if(k%2===0) for(let i=30;i<43;i++){
            const q=rand(i+k*29);
            stamp('smoke','#c3fdff',pts[i*2]+q*7,pts[i*2+1]-3*q,3+6*q,2+4*q,.47*a);
          }
        }
        if(!pass&&d>0){
          const life=1-smooth(.35,.96,d), p=result==='crit'?1.27:1;
          stamp('glow',th.core,39,3,53,66,life*.57*(1-smooth(0,.4,d)));
          for(let i=0;i<62*n;i++){
            const vx=(block?-1:rand(i+17)>.37?1:-1)*(17+rand(i+3)*135);
            const vy=(84+rand(i+77)*204)*p, u=d+.045*rand(i+1);
            const px=44+vx*u, py=-10-vy*u+318*u*u;
            const radius=.55+rand(i+51)*1.45;
            if(py<floorY) {
              line([px-vx*.019,py+(vy-582*u)*.019,px,py],th.mid,life*.6,radius);
              arc(px,py,radius*.7,th.core,life,.6,0,tau,true);
            } else {
              const l=3+rand(i+42)*12;
              line([px-l,floorY+i%11,px+l,floorY+i%11],th.accent,.48*life,.86);
            }
          }
        }
        c.restore(); break;
      }
      case 'ice': {
        // Condensed ice lancet, flank slivers and frost needles that only root on contact.
        const hit=result==='hit'||result==='crit', block=result==='block', pass=!hit&&!block;
        const s=min(scale,h/177,w/(wide?556:317))*(.84+.05*r.power);
        const d=clamp((t-beat)/(1-beat)), f=smooth(.12,beat,t), a=smooth(.01,.20,t)*(1-smooth(.66,.99,t));
        const px=mix(-50,40,f)+(pass?218*smooth(beat,.84,t):block?-90*d:0);
        const py=mix(-38,11,f)-(result==='miss'?53*f:0)+(pass?31*d:block?-104*d:0);
        c.save(); c.translate(fxX,fxY); c.scale(s,s); c.globalCompositeOperation='source-over';
        const lanceAlpha=a*(pass?1:1-smooth(0,.24,d));
        stamp('glow','#348ed2',px-36,py-17,103,29,lanceAlpha*.7,.4);
        for(const j of [-2,2,-1,1,0]){
          const ang=.43+j*.066-(result==='miss'?.47:0)-(block?4.5*d:0);
          const len=(108-abs(j)*28)*smooth(0,.27,t);
          const x=px-cos(ang)*len-abs(j)*13, y=py-sin(ang)*len+j*13;
          crystal(x,y,len,abs(j)?4:12,ang,'#123567','#478cd3','#8de8fc','#f4ffff',lanceAlpha);
          stamp('spark','#c7f8ff',x+len*cos(ang)*.23,y+len*sin(ang)*.23,9,13,lanceAlpha*.8,ang);
        }
        if(!pass&&d>0){
          const force=result==='crit'?1.24:1, light=(1-smooth(.03,.41,d));
          stamp('glow',th.accent,40,11,89,59,.68*light);
          if(hit) for(let i=0;i<13;i++){
            const j=(i*7)%13, theta=-2.96+j*.238;
            const len=(21+rand(i+4)*58)*force*smooth(.02*(i%3),.22+i*.011,d);
            crystal(40+10*cos(theta),13,len,5+rand(i)*8,theta,'#10346a','#2871b9','#87e5ff','#d7ffff',a);
          }
          for(let i=0;i<33*n;i++){
            const theta=block?-PI*.5-rand(i+51)*PI:-PI*rand(i+39);
            const l=(50+rand(i+6)*166)*d;
            crystal(40+cos(theta)*l,8+sin(theta)*l+154*d*d,3+12*rand(i+9),1+rand(i+10)*2,theta+4*d,'#285d9d',th.mid,th.accent,th.core,a);
          }
          stamp('spark',th.core,40,11,81,21,light,.42);
        }
        c.restore(); break;
      }
      case 'earth': {
        // A travelling fault levers sedimentary slabs up in sequence; the last tooth stops at a block.
        const hit=result==='hit'||result==='crit', block=result==='block', miss=result==='miss';
        const s=min(scale,h/180,w/(wide?550:318))*(.81+.06*r.power);
        const a=smooth(.02,.15,t)*(1-smooth(.73,.98,t));
        const y=miss?59:46, stop=block?3:6;
        c.save(); c.translate(fxX,fxY); c.scale(s,s); c.globalCompositeOperation='source-over';
        for(let i=0;i<stop;i++){
          const start=beat+(i-3)*.087+(block&&i===2?.087:0);
          const u=t-start, lift=smooth(0,.105,u)*(1-smooth(.22,.42,u));
          const x=-89+i*34;
          const size=(i===3&&hit?(result==='crit'?122:103):36+rand(i+5)*42)*(miss?.49:1);
          const l=lift*size;
          const fiss=smooth(-.11,0,u)*(1-smooth(.06,.38,u))*a;
          stamp('glow','#ee8a22',x+10,y,45,10,.65*fiss);
          line([x-16,y+4,x-6,y-1,x+2,y+4,x+16,y-1,x+25,y+2],th.accent,fiss,1.7);
          if(l<.5)continue;
          const dx=(block?-14:12+rand(i+3)*16)*lift, top=y-l;
          const cap=rand(i+34)*19*lift;
          const side=rand(i+58)*15*lift;
          stamp('smoke','#8c6038',x-11,y-9-33*u,52,27,.68*fiss);
          line([x-15,y,x+dx-13,top+6*lift+side,x+dx-4+side,top-cap*.48,x+dx+12,top+3*lift+cap,x+16,y], '#342620',a,1,true);
          line([x-14,y,x+dx-13,top+6*lift+side,x+dx-6+side,top+9*lift+cap*.43,x+2,y], '#805239',a,1,true);
          line([x+dx-13,top+6*lift+side,x+dx-4+side,top-cap*.48,x+dx+12,top+3*lift+cap,x+dx-6+side,top+9*lift+cap*.43], '#d7a061',a,1,true);
          line([x+dx-13,top+6*lift+side,x+dx-4+side,top-cap*.48,x+dx+12,top+3*lift+cap],th.core,a,1.3);
          for(let j=0;j<4;j++){
            const q=.29+.18*j+.12*rand(i*14+j), bx=x+dx*(1-q), by=top+l*q;
            line([bx-14,by,bx-6,by-4*lift,bx+4,by-6*lift,bx+12,by-13*lift],j%3?'#130f0b':'#e6a054',a*.33,.7+rand(j));
          }
          line([x-11,y,x+dx-10,top+16*lift+side,x+dx+side-6,top+10*lift+cap*.43,x+5,y], '#e49754',a*.22,1,true);
          line([x+6,y,x+dx-1,top+21*lift,x+dx+5,top+32*lift,x+15,y], '#170e12',a*.52,1,true);
          for(let j=0;j<15*n;j++){
            const q=rand(j+i*19), p=x+(q-.5)*220*u, v=y-(130+rand(j+42)*320)*u+838*u*u;
            const z=1+3*q;
            if(v<y)line([p-z,v,p,v-z,p+z*1.5,v,p,v+z],j%3?'#aa7443':'#ffe5a2',a,1,true);
          }
          if((hit&&i===3)||(block&&i===2))stamp('glow',th.accent,x+dx,top,48,31,fiss*.6);
        }
        c.restore(); break;
      }
      case 'wind': {
        // Edge-on pressure blades: airborne chaff describes the invisible slipstream.
        const hit=result==='hit'||result==='crit', block=result==='block', pass=!hit&&!block;
        const d=clamp((t-beat)/(1-beat)), a=smooth(.015,.21,t)*(1-smooth(.69,.97,t));
        const s=min(scale,h/179,w/(wide?550:315))*(.81+.06*r.power);
        const x=mix(-91,40,smooth(.085,beat,t))+(pass?184*smooth(beat,.92,t):block?-98*d:40*d);
        const y=result==='miss'?-36*flight:0;
        c.save(); c.translate(fxX,fxY); c.scale(s,s);
        for(let i=0;i<8;i++){
          const pts=[], widths=[], phase=i*.89+t*8;
          const cut=smooth(.04,.28,t)*(pass?1:1-smooth(.04,.51,d));
          for(let j=0;j<=36;j++){
            const u=j/36, q=2*u-1, twist=phase+q*.88;
            const bend=block?1-2*smooth(0,.32,d):1;
            pts.push(x-103*q*q*bend-6*i+sin(twist)*14*q,
              y+cut*(q*(68-i*3)+sin(twist)*17)+(hit?d*q*80:0));
            widths.push((.6+3.9*pow((1+cos(phase))*.5,3))*sin(u*PI)**1.5);
          }
          taperedRibbon(pts,widths,i%3?th.mid:th.core,a*cut*(i%3?.47:.99));
          line(pts,th.core,a*cut*.63,.76);
        }
        for(let i=0;i<41*n;i++){
          const q=rand(i+12), angle=rand(i+72)*tau+t*(4+q*5);
          const z=frac(q+t*.74), radius=(10+rand(i+66)*43)*(1+.6*d);
          const px=x-155*z+sin(angle)*18, py=y+cos(angle)*radius;
          const life=sin(PI*z)*a;
          line([px-21*z,py+sin(angle)*6,px,py],i%5?th.mid:'#ffd98a',life*.78,i%5?.85:2);
        }
        if(!pass&&d>0)for(let i=0;i<16*n;i++){
          const q=rand(i+33), angle=(block?.5+q:q*2)*PI;
          const k=(60+rand(i+47)*132)*d;
          const px=40+k*cos(angle),py=k*sin(angle);
          taperedRibbon([px,py,px-18*cos(angle),py-18*sin(angle),px-42*cos(angle+.13),py-42*sin(angle+.13)],[0,result==='crit'?2.7:1.25,0],th.core,a*(1-d));
        }
        c.restore(); break;
      }
      case 'shadow': {
        // A razor-thin seam parts into a raven-winged negative space, then folds shut.
        const hit=result==='hit'||result==='crit', block=result==='block', miss=result==='miss';
        const after=smooth(beat,1,t), a=smooth(.01,.13,t)*(1-smooth(.68,.99,t));
        const open=smooth(.12,beat,t)*(1-smooth(.6,.89,t));
        const strike=hit?smooth(beat,beat+.045,t)*(1-smooth(.62,.88,t)):0;
        c.save(); c.translate(fxX,fxY); const z=min(scale,h/181,w/(wide?463:308)); c.scale(z,z);
        c.translate(-72*(1-smooth(.03,beat,t))+(miss?147*after:0),miss?-53*smooth(.32,.78,t):0);
        c.rotate(-.27+.17*open);
        c.globalCompositeOperation='source-over';
        for(let i=0;i<11;i++) stamp('smoke','#12081d',sin(i*4.3+t)*open*62,(rand(i+41)-.5)*90,43,33,.72*a,i);
        for(const d of [-1,1]){
          c.save();c.scale(d,1);
          for(let i=0;i<12;i++){
            const u=i/11, f=smooth(.10+.14*u,beat,t)*(1-smooth(.56+.14*u,.89+.08*u,t));
            const x=(103-52*u+rand(i+8)*17)*f, y=(-72+133*u)*f;
            const p=[0,21*u, x*.37,-25+51*u, x*.66,y*.49-10, x,y];
            taperedRibbon(p,[2,16*f,11*f,0],'#0b0614',a);
            line([x*.29,-24+51*u,x*.68,y*.49-16*f,x,y],i%3?'#8353b2':'#e19ddf',a*f*.69,.8);
            line([x*.63,y*.48-8,x,y],'#714080',a*f,.58);
          }
          c.restore();
        }
        const m=(9+strike*(result==='crit'?24:12))*open*(block?.45:1);
        for(const d of [-1,1]){
          const p=[0,-73*open,d*m*.26,-43*open,d*m,-4,d*m*.52,25*open,0,69*open];
          line(p,'#09050e',a,1,true);
          taperedRibbon(p,[0,.6,1.7,.5,0],th.accent,a);
          stamp('glow',th.accent,d*m,-4,18,46,.46*a);
        }
        c.globalCompositeOperation='screen';
        if(block) line([17,-59,24,-7,18,53],'#bacbff',a*smooth(beat-.05,beat,t),2);
        for(let i=0;i<30*n;i++){
          const f=rand(i+42), v=(1-after)*f;
          const x=cos(i*8.4)*130*v,y=sin(i*8.4)*84*v;
          line([x,y,x+5*v,y-8*v,x-3*v,y-3*v],i%4?th.mid:th.accent,strike*f,1,true);
        }
        stamp('spark',th.accent,0,-3,59,11,strike,.25);
        c.restore();break;
      }
      case 'poison': {
        // Viscous suspended drop, a shearing meniscus, then rising vapour.
        const hit=result==='hit'||result==='crit',blocked=result==='block',miss=result==='miss';
        const fall=pow(smooth(.09,beat,t),1.65), age=clamp((t-beat)/(1-beat));
        const vis=smooth(.01,.12,t)*(1-smooth(.69,.99,t));
        const x=miss?85*fall+age*75:blocked?-58*age:0;
        const y=-51+69*fall+(!result||miss?160*age:blocked?-56*sin(age*PI)+32*age:0);
        const coat=linGrad(0,-15,0,15,[[0,'#344a13'],[.5,'#608e13'],[1,'#d1ec55']],th.mid);
        c.save(); c.translate(fxX,fxY);const z=min(scale,h/183,w/(wide?495:304));c.scale(z,z);
        c.globalCompositeOperation='source-over';
        const bead=(x1,y1,s,v)=>{
          c.save();c.translate(x1,y1);c.scale(s,s);
          const p=[0,-30,5,-14,12,-2,13,6,10,13,4,16,-5,16,-11,12,-13,4,-10,-6,-4,-16,0,-30];
          line(p,coat,v,1,true);line(p,'#dbff7e',v,.85);
          arc(-5,4,5,'#efffc2',v,1.8,2.9,4.6);arc(5,9,2,th.core,v,1,0,tau,true);
          c.restore();
        };
        stamp('glow',th.mid,x,y,41,55,vis*.37);
        bead(x,y,.97-.24*fall,vis*(hit?1-smooth(0,.07,age):1));
        for(let i=1;i<5;i++) bead(x-3*sin(i),y-18-i*7,.27/i,vis*(1-smooth(.01,.22,age)));
        if(blocked) line([-53,43,-16,35,26,20,51,-5],'#a6d8ff',vis*smooth(.35,beat,t),2);
        if(hit&&age>0){
          const f=pow(age,.48), q=result==='crit'?1.23:1;
          stamp('glow',th.mid,0,31,132*f,17,vis*.88);
          for(let i=0;i<18*n;i++){
            const u=rand(i+9), tx=(u-.5)*213*q*f,ty=32-(32+rand(i+7)*58)*sin(min(1,f*1.38)*PI);
            taperedRibbon([tx*.35,32,tx*.76,ty+9,tx,ty],[2.5*(1-f),1.2*(1-f),0],th.mid,vis);
            bead(tx,ty,.06+.13*u,vis);
          }
          for(let i=0;i<7;i++){
            const p=[], widths=[], xx=(i-3)*23*f;
            for(let j=0;j<=18;j++){
              const u=j/18,dy=u*f*(75+57*rand(i+21));
              const px=xx+sin(u*7+age*3+i)*u*21;
              p.push(px,33-dy);widths.push((1-u)*(9+sin(i+u*10)*4)*f);
              if(j%4===2)stamp('smoke','#74952b',px,33-dy,23,20,vis*(1-u)*.65);
            }
            taperedRibbon(p,widths,'#94b535',vis*.47);
            taperedRibbon(p,widths.map(w=>w*.12),'#e7ff92',vis*.77);
          }
        }
        c.restore();break;
      }
      case 'heal': {
        const mend = smooth(.14, .69, t);
        const gather = smooth(.07, .43, t);
        const warmth = gather * (1 - smooth(.72, .98, t));
        const seal = smooth(.54, .70, t) * (1 - smooth(.76, .96, t));
        const size = min(scale, h / 168, (wide ? w * .51 : w) / 252) * (.96 + r.power * .035);
        const fissure = [[2,-61],[-4,-41],[7,-24],[-5,-10],[4,2],[-8,22],[3,40],[-1,61]];
        c.save();
        c.translate(fxX, fxY + 4);
        c.scale(size,size);
        c.globalCompositeOperation='source-over';
        // Pointed stone arch and faint columns place the rite in a sanctuary.
        for(const [x,y,alpha] of [[0,0,.52],[-90,12,.19],[90,12,.19]]){
          c.beginPath();c.moveTo(x-46,y+72);c.lineTo(x-46,y+3);
          c.quadraticCurveTo(x-46,y-41,x,y-77);c.quadraticCurveTo(x+46,y-41,x+46,y+3);
          c.lineTo(x+46,y+72);
          c.globalAlpha=alpha;c.strokeStyle='#b8814d';c.lineWidth=1.15;c.stroke();
        }
        const beam=linGrad(0,-92,0,57,[[0,'#fdf3cc00'],[.36,'#ffeecc40'],[.79,'#ffc78724'],[1,'#ffc78700']],'#e2b473');
        line([-10,-92,6,-92,39,58,-41,58],beam,.31 + .49*warmth,1,true);
        const bronze=linGrad(-42,-53,43,55,[[0,'#6b4b35'],[.36,'#311f1a'],[.61,'#483128'],[1,'#201917']],'#34241d');
        const bevel=linGrad(-41,-47,42,50,[[0,'#ffe7a8'],[.4,'#a67144'],[.72,'#f5cd83'],[1,'#61412f']],'#c79a58');
        const gap=9*(1-mend);
        for(const side of [-1,1]){
          c.save();
          c.translate(side*gap,0);
          c.beginPath();c.moveTo(...fissure[0]);for(const p of fissure.slice(1))c.lineTo(...p);
          c.lineTo(side*66,62);c.lineTo(side*66,-62);c.closePath();c.clip();
          arc(0,0,54,'#0d0a09',.9,1,0,tau,true);
          arc(0,-1,51,bronze,1,1,0,tau,true);
          arc(0,-1,51,bevel,.98,2);
          arc(0,-1,45,bevel,.64,1);
          arc(0,-1,32,'#e4b370',.38,1);
          for(let i=0;i<24;i++){
            const ang=i*tau/24, inner=i%3===0?35:39;
            line([cos(ang)*inner,sin(ang)*inner-1,cos(ang)*42,sin(ang)*42-1],'#d8a66b',i%3===0?.69:.34,1);
          }
          // Open four-point seal, deliberately not tied to a named deity.
          const sealArt=[0,-30,7,-10,27,-1,7,8,0,28,-7,8,-27,-1,-7,-10,0,-30];
          line(sealArt,'#170e0b',.91,3);
          line(sealArt,bevel,.94,1.4);
          line([0,-20,0,18],'#d09e68',.61,1);
          arc(0,-1,7.5,bevel,.82,1.1);
          c.restore();
        }
        c.globalCompositeOperation='screen';
        stamp('glow','#ffce79',0,-4,82,68,.42*warmth);
        // Trace the actual metal faces, not an imaginary line across the gap.
        // Leave just a hairline of hammered gold once the two halves lock.
        const edge=[[.5,-51],...fissure.slice(1,-1),[1,49]];
        const travel=smooth(.12,.69,t)*3.5;
        for(const end of [-1,1]) {
          for(let i=0;i<4;i++) {
            const k=end<0?i:7-i;
            const [x0,y0]=edge[k],[x1,y1]=edge[k-end];
            const u=clamp(travel-i,0,i===3?.5:1);
            if(u<=0)continue;
            const tx=mix(x0,x1,u),ty=mix(y0,y1,u);
            for(const side of [-1,1]){
              const off=side*gap;
              const a=side===1 ? 1 : 1-smooth(.53,.69,t);
              const path=[x0+off,y0,tx+off,ty];
              line(path,'#df8b36',a*(.16+.59*warmth),2.4);
              line(path,'#ffe5a1',a*(.33+.57*warmth),.95);
              if(i===min(3,floor(travel))) {
                stamp('glow','#ffcf74',tx+off,ty,14,13,a*warmth*(1-smooth(.69,.8,t)));
              }
            }
          }
        }
        // A single glint travels over raised engraving after closure.
        for(const dir of [-1,1]){
          const z=smooth(.64,.86,t),angle=-PI/2+dir*PI*z;
          const intensity=sin(z*PI);
          arc(0,-1,51,'#ffe0a1',intensity*.87,1.65,angle-.19,angle+.19);
          stamp('spark','#ffebbc',cos(angle)*51,-1+sin(angle)*51,11,15,intensity*.93,angle);
        }
        glow(0,-1,29,'#ffe3a2',.53*seal);
        for(let i=0;i<16;i++){
          const x=(rand(28+i)-.5)*125, y=rand(57+i)*54 - t*(21+22*rand(i)) ;
          const a=warmth*(.22+.31*rand(22+i));
          arc(x,y,1.05+rand(95+i)*1.15,'#ffe8b6',a,1,0,tau,true);
        }
        c.restore();
        break;
      }
      case 'detox': {
        // The wash draws ink outward from a suspended drop. Its clean meniscus falls last.
        const wash=smooth(.17,.68,t), fall=smooth(.69,.86,t), fade=smooth(0,.14,t)*(1-smooth(.79,.98,t));
        const s=min(scale,h/182,(wide?w*.52:w)/284)*(.86+.05*r.power);
        c.save(); c.translate(fxX,fxY); c.scale(s,s);
        const base=43, y=fall*50-10*sin(PI*wash);
        for(let j=0;j<3;j++){
          const u=smooth(.79+j*.04,1+j*.03,t), a=sin(PI*u)*(1-smooth(.91,1,t));
          c.save();c.translate(0,base+j*3);c.scale(1,.16);
          arc(0,0,9+u*103,th.accent,a*.75,3-j*.7);c.restore();
        }
        c.save();c.translate(0,y);c.scale(1-fall*.84,1-fall*.66);
        const drop=[];
        for(let i=0;i<=64;i++){
          const a=i*tau/64;
          drop.push(31*sin(a)*(1-.44*cos(a)), -42*cos(a)-9*pow(max(0,cos(a)),10));
        }
        c.globalCompositeOperation='source-over';
        line(drop,linGrad(-28,-32,28,29,[[0,'#67ffee'],[.23,'#16434e'],[.58,'#062233'],[.84,'#20858a'],[1,'#abfff9']],th.deep),fade,1,true);
        c.globalCompositeOperation='screen';
        line(drop,th.accent,fade*.8,1.15);
        stamp('glow',th.mid,0,18,38,32,fade*(.18+.47*wash));
        line([-8,-32,-17,-17,-25,-3,-27,7],th.core,fade*.86,2);
        arc(0,10,29,th.accent,.72*fade,1.5,.5,1.88);
        c.restore();
        for(let i=0;i<floor(22*n);i++){
          const sign=i%2?1:-1, seed=rand(i+131), lag=.11+.29*seed, u=smooth(lag,lag+.38,t);
          const a=(1-smooth(.52,1,u))*fade, radius=2+4*rand(i+11);
          const point=q=>[sign*(6+16*seed+q*(55+52*rand(i+62))),15-32*seed-35*q*q+sin(q*5+seed*5)*q*27];
          const [x,z]=point(u);
          c.globalCompositeOperation='source-over';
          line([...point(max(0,u-.17)),...point(max(0,u-.07)),x,z],'#664575',a*.77,radius);
          arc(x,z,radius,'#220e36',a,1,0,tau,true);
          c.globalCompositeOperation='screen';
          arc(x,z,radius,'#ec99ff',a*.85,1,-2.5,-.2);
          stamp('glow','#a43bbe',x,z,12,11,a*.29);
          stamp('spark',th.core,x,z,7,7,sin(PI*u)*u*a);
        }
        stamp('spark',th.core,0,18+y,16,27,wash*fade*(1-fall));
        c.restore();break;
      }
      case 'holy': {
        // A descending shaft reaches the pavement, then unfurls gilt pinions.
        const down=smooth(.02,.36,t), lift=smooth(.31,.65,t), dim=1-smooth(.72,1,t);
        const s=min(scale,h/180,(wide?w*.53:w)/282)*(.86+.05*r.power);
        c.save();c.translate(fxX,fxY);c.scale(s,s);
        const foot=mix(-102,42,down);
        const light=linGrad(0,-98,0,foot,[[0,'#ffeeca00'],[.5,'#ffe5ab44'],[1,'#fffadcbc']],th.accent);
        for(const k of [-1,0,1]){
          const x=k*15;
          line([x-3,-109,x+4,-109,x*1.5+12,foot,x*1.5-12,foot],light,down*dim*(k?.38:.87),1,true);
        }
        stamp('glow',th.mid,0,foot,95,13,dim*down*.8);
        for(const side of [-1,1]){
          c.save();c.scale(side,1);
          for(let j=0;j<10;j++){
            const f=smooth(.29+.016*j,.58+.017*j,t), a=f*dim;
            const x=12+j*1.4, z=10+j*2.4;
            const tipX=x+(110-j*6.6)*f, tipY=z-(76-j*9.3)*f+sin(j*.34)*4+13*(1-dim);
            const midX=mix(x,tipX,.58), midY=mix(z,tipY,.58)+(15-1.3*j)*f;
            c.globalCompositeOperation='source-over';
            const pearl=linGrad(x,z,tipX,tipY,[[0,'#805122'],[.4,'#e8a555'],[.72,'#fff5cb'],[1,'#da9b54']],th.mid);
            line([x,z,midX-8,midY-5,tipX,tipY,midX+5,midY+4,x+5,z+4],pearl,a*.88,1,true);
            c.globalCompositeOperation='screen';
            line([x,z,midX,midY,tipX,tipY],th.core,a*.81,1.2);
            if(j%3===0)stamp('spark',th.core,tipX,tipY,6,9,a*(1-smooth(.64,.82,t)));
          }
          c.restore();
        }
        const center=42-lift*55;
        stamp('glow',th.mid,0,center,46,54,lift*dim*.8);
        stamp('spark',th.core,0,center,28,61,lift*dim);
        for(let i=0;i<floor(n*26);i++){
          const age=smooth(.34+.24*rand(i+1),1,t), x=(rand(i+10)-.5)*(68+110*age);
          const y=39-age*(40+84*rand(i+57));
          line([x,y,x+1,y-2-5*rand(i+201)],th.accent,sin(PI*age)*dim,1);
        }
        c.restore();break;
      }
      case 'barrier': {
        // Two enamelled vanes meet at a locking spine; the rim takes the light in sequence.
        const lock=smooth(.12,.50,t), etch=smooth(.46,.78,t), dim=smooth(.01,.19,t)*(1-smooth(.78,.99,t));
        const s=min(scale,h/176,(wide?w*.52:w)/272)*(.86+.05*r.power);
        c.save();c.translate(fxX,fxY);c.scale(s,s);
        for(const side of [-1,1]){
          c.save();c.scale(side,1);c.translate((1-lock)*61,12*(1-lock));c.rotate((1-lock)*.26);
          const rim=[0,-65,27,-52,60,-46,56,-5,45,27,26,48,0,67];
          c.globalCompositeOperation='source-over';
          const glass=linGrad(0,-40,52,22,[[0,'#3574ad'],[.27,'#153961'],[.45,'#204c77'],[.84,'#0c1d31'],[1,'#769cc3']],th.deep);
          line(rim,glass,dim*.95,1,true);
          line([0,-58,52,-40,0,54],'#849ed7',dim*.2,1,true);
          line([0,-58,9,-36,0,54],'#95c6ff',dim*.46,1,true);
          line(rim,'#b8a378',dim,4);
          line(rim,th.core,dim*.84,1);
          c.globalCompositeOperation='screen';
          line([5,-53,27,-43,50,-38,47,-6,37,21,22,39,5,53],th.mid,dim,.95);
          for(let j=0;j<6;j++){
            const k=j*2, u=clamp(etch*6-j);
            const x=mix(rim[k],rim[k+2],u), y=mix(rim[k+1],rim[k+3],u);
            line([rim[k],rim[k+1],x,y],th.accent,dim*etch,2.8);
            if(u>0&&u<1)stamp('glow',th.mid,x,y,31,31,dim*.88);
          }
          for(let j=0;j<4;j++){
            const z=-34+12*j;
            line([13,z,39-j*2,z+7,31-j*2,z+9,13,z+4],th.accent,dim*lock*.34,1,true);
          }
          c.restore();
        }
        const seal=smooth(.46,.58,t)*dim;
        stamp('glow',th.mid,0,0,24,88,seal*.83);
        line([0,-63,0,65],th.core,seal,1.6);
        line([0,-28,13,-5,0,21,-13,-5,0,-28],'#f4d18c',seal,2);
        stamp('spark',th.core,0,-5,12,23,seal);
        c.restore();break;
      }
      case 'summon': {
        // An ink-dark threshold between carved uprights. Stars recede as the opening folds shut.
        const rise=smooth(.02,.3,t), aperture=smooth(.2,.52,t)*(1-smooth(.65,.91,t)), dim=rise*(1-smooth(.84,1,t));
        const s=min(scale,h/178,(wide?w*.52:w)/268)*(.86+.05*r.power);
        c.save();c.translate(fxX,fxY);c.scale(s,s);
        const rx=3+46*aperture, y=58-64*rise;
        for(let j=0;j<3;j++){
          c.save();c.translate(0,56+j*5);c.scale(1,.14);
          arc(0,0,(66+j*12)*rise,th.accent,dim*(.64-j*.15),4);c.restore();
        }
        stamp('glow',th.mid,0,y,118,96,dim*.35);
        c.save();c.translate(0,y);c.scale(rx/49,rise||.001);
        c.globalCompositeOperation='source-over';
        arc(0,0,49,'#0a0515',dim,1,0,tau,true);
        line([-49,0,49,0,49,62,-49,62],'#0a0515',dim,1,true);
        c.globalCompositeOperation='screen';
        for(let j=0;j<floor(65*n);j++){
          const a=rand(j+5)*tau+t*.85, d=pow(rand(j+3),.65)*46*(1-.48*smooth(.56,.94,t));
          const x=cos(a)*d, z=sin(a)*d;
          const b=dim*aperture*(.45+.45*sin(a*7+t*9));
          line([x,z,x*.88,z*.88],th.mid,b*.55,1);
          arc(x,z,.5+rand(j+13),th.core,b,1,0,tau,true);
        }
        stamp('glow',th.accent,0,0,20,17,aperture*.55);
        c.restore();
        for(const side of [-1,1]){
          c.save();c.scale(side,1);
          c.globalCompositeOperation='source-over';
          line([rx,y,rx+8,y-3,rx+12,55,rx,55],'#311c42',dim,1,true);
          line([rx+6,y,rx+10,55],'#ac8567',dim,2);
          for(let j=0;j<8;j++){
            const a=j*PI/16,b=a+.179;
            const pt=(angle,k)=>[cos(angle)*(rx+k),y-sin(angle)*(49+k)*rise];
            line([...pt(a,0),...pt(a,9),...pt(b,9),...pt(b,0)],j%2?'#75516c':'#a67876',dim,1,true);
            line([...pt(a,9),...pt(b,9)],th.core,dim*.73,1);
            line([...pt(a,0),...pt(b,0)],th.mid,dim,2.4);
          }
          c.globalCompositeOperation='screen';
          line([rx,y,rx,55],th.core,dim,1.5);
          stamp('glow',th.mid,rx,26,12,53,dim*.62);
          for(let j=0;j<6;j++){
            const u=smooth(.13+.034*j,.67+.04*j,t);
            const x=rx+9+(1-u)*(64+17*rand(j)), z=48-u*94+sin(j+u*5)*17;
            stamp('spark',th.accent,x,z,5,10,sin(u*PI)*dim,.54);
          }
          c.restore();
        }
        stamp('glow',th.mid,0,56,76,14,dim*aperture*.74);
        c.restore();break;
      }
      case 'artifact': {
        // Ancient bronze gimbal: unlocking, levitating and finally relocking the stone.
        const lift=smooth(.04,.51,t)*(1-smooth(.69,.99,t)), v=smooth(.01,.2,t)*(1-smooth(.81,1,t));
        c.save();c.translate(fxX,fxY+scale*(21-25*lift));const z=min(scale,h/202,w/(wide?508:328));c.scale(z,z);
        c.globalCompositeOperation='source-over';
        const brass=linGrad(-74,20,74,-39,[[0,'#785231'],[.22,'#ffe59a'],[.5,'#946132'],[.79,'#fff2af'],[1,'#995926']],th.mid);
        const hoop=(side,i)=>{
          c.save();c.rotate((i?-1:1)*(.12+lift*.92));c.scale(1,.28+.19*lift);
          const rad=64+i*12;
          arc(0,0,rad,'#392412',v,8,side*PI,(side+1)*PI);
          arc(0,0,rad,brass,v,3,side*PI,(side+1)*PI);
          arc(0,0,rad-5,brass,v*.74,.8,side*PI,(side+1)*PI);
          for(let j=0;j<36;j++){
            const p=(j+.5)*PI/36+side*PI;
            line([cos(p)*(rad-4),sin(p)*(rad-4),cos(p)*(rad-(j%4?7:12)),sin(p)*(rad-(j%4?7:12))],th.accent,v*.82,.9);
          }
          c.restore();
        };
        hoop(1,0);hoop(1,1);
        stamp('glow',th.mid,0,0,90,75,v*lift*.6);
        const gem=[[0,-45],[25,-12],[22,16],[0,44],[-22,16],[-25,-12],[0,-45]];
        const facets=['#b77533','#5a311e','#8d5524','#f2bf65','#84401e','#ffd28a'];
        for(let i=0;i<6;i++){
          const p=[...gem[i],...gem[i+1],-8+14*lift,-7,...gem[i]];
          line(p,facets[i],v,1,true);line(p,brass,v,.88);
        }
        for(const d of [-1,1]){
          const y=d*(42+24*lift);
          line([-16,y+d*13,0,y,16,y+d*13,0,y+d*7,-16,y+d*13],brass,v,1,true);
          stamp('spark',th.core,0,y,11,15,v*lift,.05);
        }
        hoop(0,1);hoop(0,0);
        c.globalCompositeOperation='screen';
        stamp('spark',th.accent,-8+14*lift,-7,41,32,v*lift,.24);
        for(let i=0;i<18*n;i++){
          const u=rand(i+16),y=55-110*frac(u+t*.6);
          stamp('spark',th.core,(rand(i+9)-.5)*145,y,3,5,v*lift*(1-abs(y)/55),.25);
        }
        c.restore();break;
      }
      case 'magic': {
        // Staggered, hand-bent comet paths with unlit gaps between arrivals.
        const hit=result==='hit'||result==='crit',miss=result==='miss',blocked=result==='block';
        c.save();c.translate(fxX,fxY);const z=min(scale,h/180,w/(wide?530:315));c.scale(z,z);
        const dest=blocked?21:67, focus=smooth(.01,.16,t)*(1-smooth(.22,.44,t));
        stamp('glow',th.mid,-109,8,54,54,focus);
        for(let i=0;i<3;i++){
          const b=beat+.081*i,q=(t-b)/.36+1, u=clamp(q,0,1.6);
          const v=smooth(-.39,.12,q)*(1-smooth(1,hit?1.35:1.58,q));
          const tint=[th.accent,th.mid,'#dabaff'][i];
          const point=p=>{
            const s=min(1,p), k=max(0,p-1);
            return [mix(-109,dest,s)+(blocked?-110:hit?0:176)*k,8*(1-s)+(i-1)*sin(PI*s)*(56-19*s)+(miss?-41*s:0)+12*sin(tau*s+i)*sin(PI*s)+(blocked?(i-1)*120:miss?-49:0)*k];
          };
          const path=[], widths=[];
          for(let j=0;j<=30;j++){
            const f=j/30, p=max(0,u-(1-f)*.61);
            path.push(...point(p));widths.push(pow(f,1.7)*(1.9+r.power*.45));
          }
          taperedRibbon(path,widths.map(x=>x*3.5),tint,v*.14);
          taperedRibbon(path,widths,tint,v*.81);
          taperedRibbon(path,widths.map(x=>x*.34),'#ffffff',v);
          const [x,y]=point(u);
          stamp('glow',tint,x,y,28,23,v);
          stamp('spark',th.core,x,y,18,12,v,.45+i);
          for(let j=0;j<15*n;j++){
            const s=rand(i*34+j),[px,py]=point(max(0,u-s*.55));
            arc(px,py+sin(j*8)*11*s,rand(j+45)*1.4,tint,v*(1-s),1,0,tau,true);
          }
          if(q<1)continue;
          const k=smooth(1,1.64,q), lit=1-k;
          if(blocked)line([dest-8,-43,dest,0,dest-8,43],th.accent,lit,1.6);
          if(!hit)continue;
          stamp('glow',tint,dest,0,45,49,lit*.7);
          for(let j=0;j<(result==='crit'?14:7);j++){
            const angle=j*2.4+i, dx=cos(angle)*(result==='crit'?69:49),dy=sin(angle)*53;
            taperedRibbon([dest+dx*k,dy*k,dest+dx*(k+.23),dy*(k+.23)],[1.8*lit,0],result==='crit'&&j%2?'#ffd281':j%3?tint:th.core,lit);
          }
        }
        c.restore();break;
      }
    }
    c.restore();
  }

  // Preserved atmospheric journal header weather engine
  function weather(r, t, w, h) {
    const { kind: k } = r, { line, arc, glow } = r.tools;
    const densityFactor = (k === 'ember' || k === 'spores') ? 1 : (r.indoor ? 0.55 : 1);
    const scale = profiles[quality].density * densityFactor;
    if (k === 'ember') {
      glow(w * 0.82, h * 0.55, h * 1.15, '#e85a24', 0.26 * scale);
      glow(w * 0.18, h * 0.42, h * 0.85, '#f29b42', 0.16 * scale);
      const count = clamp(floor(w / 16 * scale), 16, 60);
      for (let i = 0; i < count; i++) {
        const speed = 0.22 + rand(i + 17) * 0.42;
        const f = frac(rand(i + 3) + t * speed * 0.45);
        const x = frac(rand(i + 9) + sin(t * 0.9 + i * 2.1) * 0.035 + t * 0.012) * w;
        const y = h * (1 - f);
        const fade = sin(PI * f);
        const rad = 1.3 + rand(i + 23) * 2.4;
        const tint = i % 3 === 0 ? '#ffd67e' : i % 2 ? '#ff8838' : '#ff5424';
        glow(x, y, rad * 5.2, tint, 0.48 * fade);
        arc(x, y, rad, tint, 0.92 * fade, 1, 0, tau, true);
        arc(x, y, rad * 0.48, '#fff8df', 0.96 * fade, 1, 0, tau, true);
        if (i % 3 === 0) line([x, y, x - 4 * speed, y + 8 * speed], tint, 0.42 * fade, 1.2);
      }
      return;
    }
    if (k === 'spores') {
      glow(w * 0.78, h * 0.3, h * 1.1, '#4bbad4', 0.24 * scale);
      glow(w * 0.22, h * 0.6, h * 0.9, '#9e7ce8', 0.18 * scale);
      const count = clamp(floor(w / 20 * scale), 14, 48);
      for (let i = 0; i < count; i++) {
        const pulse = 0.55 + 0.45 * sin(t * 1.8 + i * 1.7);
        const x = frac(rand(i + 7) + t * 0.008 * (i % 2 ? 1 : -1) + sin(t * 0.6 + i) * 0.02) * w;
        const y = frac(rand(i + 19) - t * 0.018) * h;
        const fade = sin(PI * y / h) * pulse;
        const rad = 1.4 + rand(i + 31) * 2.5;
        const tint = i % 3 === 0 ? '#c4a6ff' : '#74e4f2';
        glow(x, y, rad * 5.4, tint, 0.44 * fade);
        arc(x, y, rad, tint, 0.86 * fade, 1, 0, tau, true);
        arc(x, y, rad * 0.45, '#f4fdff', 0.92 * fade, 1, 0, tau, true);
      }
      return;
    }
    if (k === 'clear') {
      glow(w * 0.78, h * 0.08, h * 1.35, '#f2c262', 0.28 * scale);
      glow(w * 0.24, h * 0.28, h * 0.9, '#d4a656', 0.14 * scale);
      const count = clamp(floor(28 * scale), 8, 40);
      for (let i = 0; i < count; i++) {
        const x = frac(rand(i + 18) + t * 0.012 + sin(t * 0.7 + i) * 0.015) * w, y = frac(rand(i + 1) - t * 0.024) * h;
        const fade = sin(PI * y / h) * (0.6 + 0.4 * sin(t * 2 + i));
        const rad = 1.3 + rand(i) * 1.9;
        glow(x, y, rad * 4.4, '#f7cb6a', 0.38 * fade);
        arc(x, y, rad, '#ffe49c', 0.82 * fade, 1, 0, tau, true);
      }
      return;
    }
    if (k === 'cloud' || k === 'fog') {
      for (let i = 0; i < (k === 'fog' ? 7 : 4); i++) {
        const x = frac(rand(i + 4) + t * 0.014) * (w + h * 2) - h;
        glow(x, k === 'fog' ? rand(i + 11) * h : h * 0.22, h * 0.95, k === 'fog' ? '#9bb4be' : '#72809e', 0.26 * scale);
      }
      return;
    }
    if (k === 'thunder') {
      const a = 0.24 + 0.22 * pow(max(0, cos(t * 0.95)), 6);
      glow(w * 0.78, h * 0.1, h * 1.1, '#bfb0f0', a * scale);
      line([w * 0.78, 0, w * 0.73, h * 0.26, w * 0.76, h * 0.25, w * 0.70, h * 0.54], '#d8cfff', a * 1.35 * scale, 2.1);
      line([w * 0.78, 0, w * 0.73, h * 0.26, w * 0.76, h * 0.25, w * 0.70, h * 0.54], '#ffffff', a * scale, 0.9);
    }
    const count = clamp(floor(w / 7.5 * scale), 8, 108);
    for (let i = 0; i < count; i++) {
      const speed = 0.45 + rand(i + 39) * 0.65;
      if (k === 'wind' || k === 'sand') {
        const x = frac(rand(i) + t * speed * 0.36) * (w + 70) - 70, y = rand(i + 13) * h + 4 * sin(t * 2.2 + i);
        if (k === 'wind') line([x, y + 3.5, x + 18, y, x + 48, y - 1.5], '#78b4b8', 0.38 * speed, 1.35);
        else {
          glow(x + 2, y, 4, '#d99c4a', 0.22 * speed);
          line([x, y, x + 5.5, y - 0.6], '#dfa24e', 0.68 * speed, 1.9);
        }
      } else {
        const f = frac(rand(i + 31) + t * speed * (k === 'snow' ? 0.14 : 1.32));
        const x = rand(i) * w + (k === 'snow' ? 11 * sin(t + i) : -f * 20), y = f * h;
        if (k === 'snow') {
          const rad = 1.1 + 1.7 * speed;
          glow(x, y, rad * 3.4, '#cfe4f8', 0.34);
          arc(x, y, rad, '#89a9c7', 0.32, 1, 0, tau, true);
          arc(x - 0.4, y - 0.4, 0.8 + 1.3 * speed, '#ffffff', 0.96, 1, 0, tau, true);
        } else line([x, y, x + 2.6, y - 12 * speed], i % 3 === 0 ? '#b8d8f2' : '#6c98c2', 0.52 * speed, 1.25);
      }
    }
  }

  const canAnimate = () => motion && !reduce?.matches && quality !== 'static' && !!win.requestAnimationFrame;
  const running = r => !disposed && r.visible && !doc.hidden && canAnimate() &&
    !r.failed && (r.weather ? (!history && !(quality === 'lite' && ['clear', 'cloud', 'fog'].includes(r.kind))) : r.active);

  function release(r) {
    if (!r.canvas) return;
    r.canvas.width = 0; r.canvas.height = 0; r.canvas.remove();
    r.canvas = null; r.ctx = null; r.tools = null;
  }

  function draw(r, stamp, forcedTime = null) {
    if (!r.visible || doc.hidden || disposed || r.failed || (history && !r.started)) return;
    try {
      if (!r.canvas) {
        const cv = doc.createElement('canvas');
        cv.setAttribute('aria-hidden', 'true');
        cv.style.cssText = 'display:block;pointer-events:none;width:100%;height:100%;max-width:100%;' +
          (r.weather ? 'max-height:280px;' : '');
        r.canvas = cv; r.ctx = cv.getContext('2d');
        if (!r.ctx) throw new Error('canvas unavailable');
        r.tools = tools(r.ctx); r.el.appendChild(cv);
      }
      const width = r.el.clientWidth || 300;
      const height = min(r.weather ? 280 : 280, r.el.clientHeight || (r.weather ? 144 : 198));
      const ratio = min(profiles[quality].ratio, win.devicePixelRatio || 1, 1600 / width);
      const pw = max(1, floor(width * ratio)), ph = max(1, floor(height * ratio));
      const { canvas: cv, ctx: c } = r;
      if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
      c.setTransform(pw / width, 0, 0, ph / height, 0, 0);
      c.clearRect(0, 0, width, height);
      c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha = 1;
      const on = forcedTime === null && running(r);
      if (on && stamp != null && r.last != null) r.elapsed += clamp(stamp - r.last, 0, 115);
      r.last = on ? stamp : null;
      if (r.weather) weather(r, r.elapsed / 1000, width, height);
      else {
        const [duration, beat] = timing[r.kind];
        if (forcedTime === null && (!on || r.elapsed >= duration)) { r.active = false; r.last = null; }
        const time = forcedTime !== null
          ? clamp(forcedTime)
          : (canAnimate() && (r.active || r.elapsed > 0) ? clamp(r.elapsed / duration) : beat + 0.03);
        action(r, time, width, height);
      }
      r.el.dataset.fxState = (forcedTime === null && running(r)) ? 'playing' : 'still';
    } catch {
      release(r); r.failed = true; r.el.dataset.fxState = 'unavailable';
    }
  }

  function stopLoop() {
    if (timer) win.clearTimeout(timer);
    if (raf) win.cancelAnimationFrame(raf);
    timer = raf = 0;
  }
  function schedule() {
    if (disposed || timer || raf) return;
    let fps = 0;
    for (const r of records.values()) if (running(r)) fps = max(fps, r.weather ? min(profiles[quality].fps, quality === 'lite' ? 10 : 19) : profiles[quality].fps);
    if (!fps) return;
    timer = win.setTimeout(() => {
      timer = 0;
      if (disposed || doc.hidden) return;
      raf = win.requestAnimationFrame(stamp => {
        raf = 0;
        for (const r of records.values()) if (running(r)) draw(r, stamp);
        schedule();
      });
    }, max(1, 1000 / fps - 8));
  }
  function sync() {
    stopLoop();
    for (const r of records.values()) {
      r.last = null;
      if (doc.hidden || !r.visible) {
        if (!history || r.started) r.el.dataset.fxState = 'paused';
        if (!r.visible) release(r);
      } else draw(r, null);
    }
    schedule();
  }
  const intersection = win.IntersectionObserver ? new win.IntersectionObserver(entries => {
    if (disposed) return;
    for (const e of entries) {
      const r = records.get(e.target);
      if (r) r.visible = e.isIntersecting;
    }
    sync();
  }) : null;
  const resize = win.ResizeObserver ? new win.ResizeObserver(entries => {
    if (disposed) return;
    for (const e of entries) {
      const r = records.get(e.target);
      if (r) draw(r, null);
    }
  }) : null;

  function register(el, isWeather) {
    const d = el.dataset;
    const kind = isWeather ? weatherType(d.bg3Weather, d.realm) : own(themes, d.bg3Effect) ? d.bg3Effect : 'magic';
    if (!kind || records.has(el)) return;
    const utility = ['heal', 'detox', 'holy', 'barrier', 'summon', 'artifact'].includes(kind);
    const result = !utility && ['crit', 'block', 'miss', 'hit'].includes(d.result) ? d.result : '';
    const r = {
      el, weather: isWeather, kind, indoor: /室内|地下城|indoor|dungeon/.test(d.place || ''),
      power: [1, 2, 3].includes(+d.power) ? +d.power : 2, result, visible: !intersection, failed: false,
      active: !history, started: !history, elapsed: 0, last: null,
    };
    records.set(el, r);
    el.dataset.fxState = history ? 'history' : 'idle';
    if (!history) { intersection?.observe(el); resize?.observe(el); }
  }

  const sky = root.querySelector('[data-bg3-weather]');
  if (sky && !history) register(sky, true);
  for (const el of Array.from(root.querySelectorAll('[data-bg3-effect]')).slice(0, 24)) register(el, false);
  let listening = false;
  function listen() {
    if (listening || disposed || !records.size) return;
    listening = true;
    doc.addEventListener('visibilitychange', sync);
    win.addEventListener('pagehide', dispose);
    reduce?.addEventListener?.('change', sync);
    if (!resize) win.addEventListener('resize', sync);
  }
  function dispose() {
    if (disposed) return;
    disposed = true; stopLoop(); intersection?.disconnect(); resize?.disconnect();
    if (listening) {
      doc.removeEventListener('visibilitychange', sync);
      win.removeEventListener('pagehide', dispose);
      reduce?.removeEventListener?.('change', sync);
      if (!resize) win.removeEventListener('resize', sync);
    }
    for (const r of records.values()) { release(r); delete r.el.dataset.fxState; }
    records.clear();
    sprites.clear();
  }
  if (!history) { listen(); sync(); }
  return {
    replay(el) {
      const r = records.get(el);
      if (!r || r.weather || disposed) return false;
      if (!r.started) { r.started = true; intersection?.observe(el); resize?.observe(el); listen(); }
      r.visible = true;
      r.failed = false; r.active = canAnimate(); r.elapsed = 0; r.last = null;
      r.el.dataset.fxState = r.active ? 'playing' : 'still';
      draw(r, null); schedule();
      return !r.failed;
    },
    getPosterTime(el) {
      const r = records.get(el);
      return r && !r.weather ? timing[r.kind][1] + .025 : null;
    },
    seek(el, normTime) {
      const r = records.get(el);
      if (!r || r.weather || disposed) return false;
      if (!r.started) { r.started = true; }
      r.visible = true;
      r.failed = false; r.active = false; r.last = null;
      const [duration, beat] = timing[r.kind];
      const target = normTime === 'peak' ? beat + 0.025 : clamp(Number(normTime));
      r.elapsed = target * duration;
      draw(r, null, target);
      return !r.failed;
    },
    setMotion(value) { if (!disposed) { motion = !!value; sync(); } },
    setQuality(value) { if (!disposed && own(profiles, value)) { quality = value; sync(); } },
    dispose,
  };
}

return {bindStoryReader,renderStoryReader,mountStoryFx};
})();
const storyReaderCss = ctx.css;
const storyReaderPortraits = Object.fromEntries(Object.entries(ctx.rules.portraits).map(([name,path]) => [name,ctx.url(path)]));
const storyReaderAlternates = Object.fromEntries(Object.entries(ctx.rules.storyPortraits ?? {}).map(([name, variants]) => [name, Object.fromEntries(Object.entries(variants).map(([stage,path]) => [stage,ctx.url(path)]))]));
const terminalHistoryBundle = (() => {

// Historical view only. Tavern Helper 4.11.3 get_variables_without_clone
// uses row.variables[row.swipe_id ?? 0]. Inspect just that slot: no deferred
// "latest" reads, synthesized defaults, latest HUD values or game writes.
const terminalHistoryObject = x => x && typeof x === 'object' && !Array.isArray(x);
const terminalHistoryText = x => typeof x === 'string' ? x.trim() : '';
const terminalHistoryCount = x => Number.isSafeInteger(x) && x >= 0;
const terminalHistorySign = n => n > 0 ? '+' + n : String(n);
const terminalHistorySwipe = row => row?.swipe_id ?? 0;
const terminalHistoryStory = text => String(text ?? '').replace(/<StatusPlaceHolderImpl\s*\/>/gi,'').trim();

function terminalHistoryFloor(chat,id,read) {
  const row = chat[id], swipe = terminalHistorySwipe(row);
  if (!row || row.is_system || !terminalHistoryCount(swipe) ||
      (row.variables_initialized?.[swipe] === false)) return {};
  if (Array.isArray(row.swipes) && (typeof row.swipes[swipe] !== 'string' ||
      terminalHistoryStory(row.mes) !== terminalHistoryStory(row.swipes[swipe]))) return {edited:true};
  // Prefer the slot itself, even when another swipe has a completely valid state.
  // An optional adapter may be used by hosts without a raw variables member.
  let data;
  try {
    if ('variables' in row) data = row.variables?.[swipe];
    else if (read) data = read(id,swipe,row);
  } catch { return {}; }
  const state = data?.stat_data;
  return terminalHistoryObject(state?.主角) ? {state} : {};
}

function terminalHistoryInventory(actor) {
  if (!Array.isArray(actor?.关键物品) ||
      (actor.穿戴 != null && !terminalHistoryObject(actor.穿戴))) return null;
  const result = new Map();
  // Equipping an owned item isn't a purchase or a loss.
  for (const item of [...actor.关键物品,...Object.values(actor.穿戴 ?? {}).filter(x=>x !== null)]) {
    const name = terminalHistoryText(item?.名称);
    if (!name || !terminalHistoryCount(item.数量) || !item.数量) return null;
    const count = (result.get(name) ?? 0) + item.数量;
    if (!Number.isSafeInteger(count)) return null;
    result.set(name,count);
  }
  return result;
}

function terminalHistoryChanges(old,now) {
  const lines = [];
  let comparable=0;
  const amount = (name,a,b) => {
    if (!terminalHistoryCount(a) || !terminalHistoryCount(b)) return;
    comparable++;
    if (a !== b) lines.push(name + ' ' + terminalHistorySign(b-a));
  };
  const actor = (left,right,label) => {
    if (!left || !right) return;
    for (const [key,title] of [['当前','HP'],['临时','临时生命'],['最大','生命上限']]) {
      amount(label+title,left.生命值?.[key],right.生命值?.[key]);
    }
    if (!label) amount('金币',left.金币,right.金币);
    const a = terminalHistoryInventory(left), b = terminalHistoryInventory(right);
    if (a && b) {
      comparable++;
      for (const name of new Set([...a.keys(),...b.keys()])) amount(label+name,a.get(name) ?? 0,b.get(name) ?? 0);
    }
  };
  actor(old.主角,now.主角,'');
  for (const [name,right] of Object.entries(now.同伴档案 ?? {})) {
    const left = old.同伴档案?.[name];
    if (left?.位置 === '在队' && right?.位置 === '在队') actor(left,right,name+' · ');
  }
  const a=old.任务与剧情标记?.活跃任务, b=now.任务与剧情标记?.活跃任务;
  if (terminalHistoryObject(a) && terminalHistoryObject(b)) {
    const valid = x => ['进行中','已完成','失败'].includes(x?.状态);
    comparable++;
    for (const name of new Set([...Object.keys(a),...Object.keys(b)])) {
      const before=Object.hasOwn(a,name) ? a[name] : undefined, after=Object.hasOwn(b,name) ? b[name] : undefined;
      if (!name.trim() || (before && !valid(before)) || (after && !valid(after))) continue;
      if (!before && after) lines.push('任务新增 · '+name+'（'+after.状态+'）');
      else if (before && !after) lines.push('任务移出 · '+name);
      else if (before && after && before.状态 !== after.状态) lines.push('任务 · '+name+' → '+after.状态);
      else if (typeof before?.当前节点 === 'string' && typeof after?.当前节点 === 'string' &&
          before.当前节点 !== after.当前节点) lines.push('任务更新 · '+name);
    }
  }
  return {lines,comparable};
}

function terminalHistorySnapshot(chat,id,read) {
  const row=chat?.[id], swipe=terminalHistorySwipe(row);
  const result={floor:id,swipe,source:'unavailable',lines:[],facts:[],message:'本楼未同步'};
  if (!Array.isArray(chat) || !terminalHistoryCount(id) || !row || row.is_user || row.is_system) return result;
  const {state,edited}=terminalHistoryFloor(chat,id,read);
  if (edited) return {...result,source:'edited',message:'本楼未同步 · 回复已变化'};
  if (!state) return result;
  const p=state.主角, hp=p.生命值;
  if (terminalHistoryCount(hp?.当前) && terminalHistoryCount(hp?.最大) && hp.最大 > 0 && hp.当前 <= hp.最大)
    result.facts.push('HP '+hp.当前+'/'+hp.最大);
  if (terminalHistoryCount(p.金币)) result.facts.push('金币 '+p.金币);
  const place=terminalHistoryText(state.世界与场景?.当前地点);
  if (place) result.facts.push(place);
  const prior=chat[id-1];
  const currentName=terminalHistoryText(p.姓名);
  const before=prior?.is_user && !prior.is_system ? terminalHistoryFloor(chat,id-1,read).state : undefined;
  const namesMatch=before && currentName && terminalHistoryText(before.主角.姓名)===currentName;
  const pending=/<BG3CheckRequest\b/i.test(String(row.mes ?? ''));
  if (!result.facts.length && !namesMatch) return result;
  result.source='snapshot';
  if (pending) return {...result,pending:true,message:'本楼待检 · 不计入变化'};
  if (!namesMatch) return {...result,message:'无可核对的本轮起点'};
  const {lines,comparable}=terminalHistoryChanges(before,state);
  if (!comparable) return {...result,message:'无可核对的本轮起点'};
  return {...result,baseline:id-1,lines,message:lines.length ? '本轮变化' : '所列项目无变化'};
}

const terminalHistoryCss = [
  '#chat [data-bg3-history-hidden="1"]{display:none!important}',
  '#chat .mes details.bg3-history-snapshot{display:block;box-sizing:border-box;inline-size:fit-content;max-inline-size:100%;margin:8px 0 5px;padding:0;background:transparent;color:inherit;border:1px solid #ae926963;border-radius:8px;letter-spacing:normal;text-align:start;overflow-wrap:anywhere;font:inherit;font-size:.89em;line-height:1.55;}',
  '#chat .mes details.bg3-history-snapshot>summary{display:list-item;cursor:pointer;min-height:32px;padding:7px 11px;box-sizing:border-box;line-height:1.5;color:inherit;font-size:inherit;list-style:revert;white-space:normal;}',
  '#chat .mes details.bg3-history-snapshot>summary::marker{color:#ac8b53;}',
  '#chat .mes details.bg3-history-snapshot>summary:focus-visible{outline:2px solid #bd9960;outline-offset:2px;}',
  '#chat .mes .bg3-history-body{padding:8px 12px;border-top:1px solid #ae926944;white-space:pre-wrap;font:inherit;color:inherit;}',
  '#chat .mes .bg3-history-body small{display:block;opacity:.84;font:inherit;font-size:.92em;}',
  '@media(max-width:520px){#chat .mes details.bg3-history-snapshot>summary{min-height:42px;padding-block:10px;}}',
].join('\n');

function terminalHistoryOldFrames(floor) {
  const found = new Set();
  for (const frame of floor.querySelectorAll('.TH-render > iframe')) {
    if (frame.closest('.mes') !== floor || frame.classList.contains('bg3-live-owner')) continue;
    let hud=false;
    try { hud = !!frame.contentDocument?.getElementById('bg3-status-hud'); } catch {}
    if (!hud && frame.dataset.bg3StatusHud !== '1') continue;
    // Tavern Helper wraps each source <pre> and its sibling frame together.
    // A foreign/multi-frame container is never suppressed as a whole.
    const parent=frame.parentElement;
    const own=parent?.matches('.TH-render') && parent.querySelectorAll('iframe').length === 1 &&
      [...parent.children].every(el=>el===frame || el.matches('pre,div.TH-collapse-code-block-button'));
    found.add(own ? parent : frame);
  }
  return found;
}

function bindTerminalHistory({win,host,mvu,listen,events}) {
  const doc=win.document, records=new Map(), subscriptions=[], retries=new Set();
  let chatRoot, chatRef, chatKey, frame, stopped=false, paused=false, revisions=new WeakMap();
  const style=doc.createElement('style');
  style.textContent=terminalHistoryCss;
  const hiddenKey='data-bg3-history-hidden';
  function visibility(record,next=new Set()) {
    for (const el of record.hidden) if (!next.has(el)) el.removeAttribute(hiddenKey);
    for (const el of next) if (!record.hidden.has(el)) el.setAttribute(hiddenKey,'1');
    record.hidden=next;
  }
  function clear(floor) {
    const rec=records.get(floor);
    if (!rec) return;
    visibility(rec);
    rec.badge.remove();
    records.delete(floor);
  }
  function reset() {
    for (const floor of records.keys()) clear(floor);
  }
  const snapshotFor=(chat,id)=>{
    // On hosts exposing raw slots, the pure reader never needs to clone a
    // multi-megabyte variable tree. Only use the explicit numerical API on
    // hosts that do not expose a variables member at all.
    const read=(index,swipe,row)=>{
      const current=host();
      if (current?.chat!==chat || current.chat[index]!==row || terminalHistorySwipe(row)!==swipe) return;
      const state=mvu?.()?.getMvuData?.({type:'message',message_id:index});
      if (host()?.chat===chat && chat[index]===row && terminalHistorySwipe(row)===swipe) return state;
    };
    return terminalHistorySnapshot(chat,id,read);
  };
  function paint(floor,box,snapshot) {
    let rec=records.get(floor);
    if (rec && (rec.badge.previousElementSibling!==box || rec.badge.dataset.floor!==String(snapshot.floor) ||
        rec.badge.dataset.swipe!==String(snapshot.swipe))) {clear(floor);rec=null;}
    if (!rec) {
      const badge=doc.createElement('details'),summary=doc.createElement('summary'),body=doc.createElement('div');
      badge.className='bg3-history-snapshot';body.className='bg3-history-body';
      badge.dataset.floor=String(snapshot.floor);
      badge.dataset.swipe=String(snapshot.swipe);
      badge.append(summary,body);
      box.after(badge);
      rec={badge,summary,body,hidden:new Set()};
      records.set(floor,rec);
    }
    const key=JSON.stringify(snapshot);
    if (rec.key!==key) {
      rec.key=key;
      const {badge,summary,body}=rec;
      const {floor:id,swipe,source,lines,facts,message,baseline,pending}=snapshot;
      badge.dataset.source=source;
      if (baseline!==undefined) badge.dataset.baseline=String(baseline);
      else delete badge.dataset.baseline;
      if (pending) badge.dataset.pending='1';
      else delete badge.dataset.pending;
      const displayLines=lines.map(displayBg3Term);
      const tease=displayLines.slice(0,2).map(line=>Array.from(line).length>24 ? Array.from(line).slice(0,23).join('')+'…' : line);
      if (lines.length>2) tease.push('共 '+lines.length+' 项');
      summary.textContent=[message,...tease].join(' · ');
      body.replaceChildren();
      const head=doc.createElement('small');
      head.textContent='第 '+id+' 楼 · 回复 '+(swipe+1)+' · 只读'+(baseline!==undefined?' · 对比第 '+baseline+' 楼':'');
      body.append(head);
      if (facts.length) {
        const info=doc.createElement('small');
        info.textContent=facts.join('　');
        body.append(info);
      }
      if (displayLines.length) body.append(doc.createTextNode(displayLines.join('\n')));
      else if (!facts.length) body.append(doc.createTextNode('此回复没有可核实的状态快照。'));
    }
    visibility(rec,rec.badge.isConnected ? terminalHistoryOldFrames(floor) : new Set());
  }
  function sync() {
    frame=undefined;
    if (stopped || paused || doc.hidden) return;
    const root=doc.getElementById('chat'),ctx=host(),chat=ctx?.chat;
    if (!root || !Array.isArray(chat)) {reset();return;}
    const key=JSON.stringify([ctx.chatId,ctx.characterId,ctx.groupId]);
    if (chatRef!==chat || key!==chatKey || chatRoot!==root) {
      reset();
      revisions=new WeakMap();
      chatRef=chat;chatKey=key;chatRoot=root;
      observer?.disconnect();
      observer?.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['mesid','data-bg3-status-hud']});
    }
    if (!style.isConnected) doc.head.append(style);
    const latest=chat.findLastIndex(r=>r && !r.is_system && !r.is_user);
    const keep=new Set();
    for (const floor of root.querySelectorAll('.mes[mesid]')) {
      const value=floor.getAttribute('mesid');
      if (!/^(?:0|[1-9]\d*)$/.test(value)) continue;
      const id=Number(value),row=chat[id],box=floor.querySelector('.mes_text');
      if (!row || row.is_system || row.is_user || !box || box.closest('.mes')!==floor ||
          floor.querySelector('.edit_textarea') || floor.classList.contains('is-editing') ||
          /<BG3OpeningWizard\s*\/>/i.test(row.mes ?? '')) continue;
      const swipe=terminalHistorySwipe(row);
      let slots=revisions.get(row);
      if (!slots) {slots=new Map();revisions.set(row,slots);}
      const previous=slots.get(swipe),data=row.variables?.[swipe]?.stat_data;
      const text=terminalHistoryStory(row.mes);
      // A native edit may change both visible text and swipes[] without
      // replacing the old state. Mark that exact revision unsynced.
      const edited=previous && previous.data===data && (previous.text!==text || previous.edited);
      slots.set(swipe,{text,data,edited});
      if (id>=latest) continue;
      keep.add(floor);
      try {
        const snapshot=edited ? {floor:id,swipe,source:'edited',message:'本楼未同步 · 回复已变化',facts:[],lines:[]} : snapshotFor(chat,id);
        paint(floor,box,snapshot);
      } catch {clear(floor);}
    }
    for (const floor of records.keys()) if (!keep.has(floor)) clear(floor);
  }
  function refresh() {
    if (!stopped && !paused && !doc.hidden && frame===undefined) frame=win.requestAnimationFrame(sync);
  }
  function cancel() {
    if (frame!==undefined) win.cancelAnimationFrame(frame);
    frame=undefined;
    for (const t of retries) win.clearTimeout(t);
    retries.clear();
  }
  function delayed() {
    if (stopped || paused || doc.hidden) return;
    refresh();
    for (const t of retries) win.clearTimeout(t);
    retries.clear();
    for (const ms of [220,1050,2700]) {
      const t=win.setTimeout(()=>{retries.delete(t);refresh();},ms);
      retries.add(t);
    }
  }
  const observer=typeof win.MutationObserver==='function' ? new win.MutationObserver(changes=>{
    for (const c of changes) {
      if (c.target.closest?.('.bg3-history-snapshot,.bg3-story-mount')) continue;
      if (c.type==='attributes' || [...c.addedNodes,...c.removedNodes].some(node=>
        node.nodeType===1 && !node.matches('.bg3-history-snapshot') &&
        (node.matches('.mes,.mes_text,.TH-render,iframe,.edit_textarea') ||
         node.querySelector('.mes,.mes_text,.TH-render,iframe,.edit_textarea')))) {refresh();break;}
    }
  }) : null;
  const onLoad=e=>{if (e.target?.matches?.('.TH-render > iframe')) refresh();};
  const visibilityChange=()=>{if (doc.hidden) cancel();else delayed();};
  const changeChat=()=>{cancel();reset();chatRef=undefined;delayed();};
  const stop=()=>{
    if (stopped) return;
    stopped=true;cancel();observer?.disconnect();
    for (const sub of subscriptions) {
      try { if (typeof sub==='function') sub(); else sub?.stop?.(); } catch {}
    }
    doc.removeEventListener('visibilitychange',visibilityChange);
    doc.removeEventListener('load',onLoad,true);
    reset();style.remove();
  };
  stop.stop=stop;
  stop.refresh=refresh;
  stop.pause=()=>{paused=true;cancel();observer?.disconnect();reset();chatRoot=undefined;};
  stop.resume=()=>{if (!stopped) {paused=false;delayed();}};
  try {
    doc.addEventListener('visibilitychange',visibilityChange);
    doc.addEventListener('load',onLoad,true);
    for (const key of ['CHARACTER_MESSAGE_RENDERED','MESSAGE_RECEIVED','MESSAGE_UPDATED','MESSAGE_EDITED','MESSAGE_SWIPED',
      'MESSAGE_DELETED','CHAT_CHANGED','MORE_MESSAGES_LOADED','GENERATION_ENDED','GENERATION_STOPPED']) {
      if (events?.[key]) subscriptions.push(listen(events[key],key==='CHAT_CHANGED'?changeChat:delayed));
    }
    subscriptions.push(listen('mag_variable_update_ended',delayed));
    delayed();
  } catch (error) { stop();throw error; }
  return stop;
}

return {bindTerminalHistory};})();
const currentMvu = () => globalThis.Mvu ?? window.parent.Mvu;
const progressionHost = () => globalThis.SillyTavern?.getContext?.();
const progressionApi = globalThis.TavernHelper ?? globalThis;
async function progressionChannel(book, host = progressionHost()) {
  if (!book || !host?.loadWorldInfo) return;
  try {
    const bound = await host.loadWorldInfo(book);
    if (isBg3MvuBook(bound)) return bookMvuChannel(bound,host.extensionSettings?.mvu_settings);
  } catch { /* An invalid override is reported by the native MVU configuration panel. */ }
}
const progressionSubscriptions = bindProgression({
  on: registerOn,
  first: typeof registerFirst === 'function' ? registerFirst : registerOn,
  host: () => globalThis.SillyTavern?.getContext?.() ?? globalThis.SillyTavern,
  helper: globalThis.TavernHelper ?? globalThis,
  mvu: currentMvu,
  rules: progressionRules,
  events: globalThis.tavern_events,
  readChannel: () => progressionChannel(progressionApi.getCharWorldbookNames?.('current')?.primary),
});
if (typeof registerFirst === 'function' && globalThis.tavern_events?.WORLDINFO_ENTRIES_LOADED) {
  progressionSubscriptions.push(registerFirst(tavern_events.WORLDINFO_ENTRIES_LOADED, async lores => {
    const book = progressionApi.getCharWorldbookNames?.('current')?.primary;
    if (!book) return;
    const state = currentMvu()?.getMvuData({type:'message',message_id:'latest'})?.stat_data;
    const chat = globalThis.SillyTavern?.getContext?.()?.chat;
    const player = chat?.findLast(row => !row.is_system && row.is_user);
    activateBoundRules(lores,book,state);
    const extra = currentMvu()?.isDuringExtraAnalysis?.();
    activateSceneRules(lores,book,state,player?.mes,extra,phaseTwoCampNotes(chat,player),extra && pendingD20Reply(chat,state));
    routeBg3MvuEntries(lores,book,await progressionChannel(book));
  }));
}
if (typeof registerFirst === 'function' && globalThis.tavern_events?.MESSAGE_RECEIVED) {
  progressionSubscriptions.push(registerFirst(tavern_events.MESSAGE_RECEIVED, async id => {
    const host = progressionHost();
    const row = host?.chat?.[id];
    if (!row || row.is_user || row.is_system || typeof row.mes !== 'string' ||
        !/<UpdateVariable\b/i.test(row.mes) || !progressionApi.setChatMessages) return;
    const book = progressionApi.getCharWorldbookNames?.('current')?.primary;
    const channel = await progressionChannel(book,host);
    if (!channel || progressionHost()?.chat?.[id] !== row) return;
    const message = normalizeBg3MvuReply(row.mes,channel);
    if (message !== row.mes) await progressionApi.setChatMessages([{message_id:id,message}],{refresh:'none'});
  }));
}
const worldbookReview = bindWorldbookReview({
  host: () => globalThis.SillyTavern?.getContext?.(),
  api: globalThis.TavernHelper ?? globalThis,
  storage: window.localStorage,
  notice: globalThis.toastr,
  archive: bg3WorldbookArchive, signal:ctx.signal,
});
if (globalThis.tavern_events?.CHAT_CHANGED) progressionSubscriptions.push(registerOn(tavern_events.CHAT_CHANGED,worldbookReview));
const explicitWorldbookReview = () => void worldbookReview(true);
window.parent.addEventListener('bg3-worldbook:review',explicitWorldbookReview);
void worldbookReview();
const bg3ReaderRuntime = (() => {
  try {
    return storyReaderBundle.bindStoryReader({
      win:window.parent,host:progressionHost,mvu:currentMvu,listen:eventOn,events:globalThis.tavern_events,
      parse:parseStoryReader,render:storyReaderBundle.renderStoryReader,mountFx:storyReaderBundle.mountStoryFx,
      css:storyReaderCss,avatars:storyReaderPortraits,trustedAvatars:true,alternatePortraits:storyReaderAlternates,branchKey:d20Branch,
      checkBranches:()=>progressionApi.getVariables?.({type:'chat'})?.bg3_story_d20_branches,
    });
  } catch (error) { console.warn('[剑湾旅记] 保留原文',error?.message); }
})();
const bg3TerminalHistory = (() => {
  try {
    return terminalHistoryBundle.bindTerminalHistory({win:window.parent,host:progressionHost,mvu:currentMvu,
      listen:eventOn,events:globalThis.tavern_events});
  } catch (error) { console.warn('[剑湾快照] 保留原状态栏',error?.message); }
})();
function stop() {
  window.parent.removeEventListener('bg3-worldbook:review',explicitWorldbookReview);
  bg3ReaderRuntime?.stop();
  bg3TerminalHistory?.();
  for (const listener of progressionSubscriptions) listener?.stop?.();
}
return {handlers,stop};

}