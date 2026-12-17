export function mount(ctx) {
function createAct2PortraitIndex(entries, imageById) {
  const norm=v=>typeof v==='string'?v.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase():'';
  const alias=new Map(),byKey=new Map();
  for(const e of entries){
    byKey.set(e.key,e);
    for(const n of [e.label,...e.aliases]){
      const k=norm(n);
      if(!k)continue;
      if(alias.has(k)&&alias.get(k)!==e.key)throw new Error('duplicate portrait alias: '+n);
      alias.set(k,e.key);
    }
  }
  const longest=[...alias.keys()].sort((a,b)=>b.length-a.length);
  const symbols=/假冒|假扮|冒牌|替身|二重身|变形怪|伪装|幻影|画像|梦境|投影|尚未|未曾|从未|未见|未认|没见|不认得|身份不明|身份未知|素未谋面|传闻|据说|听说|曾听|据传|或许|如果|可能|猜想|假如|相似|同名/u;
  const stages=['陵墓已通','冥界已入','冥界已定','已回试炼','屋顶已破','已入殖民地','使徒已败','已获耐色石','已返月出','已抵官道','第三幕已接续'];
  const get=(s,k)=>s?.任务与剧情标记?.关键抉择?.['第二幕·'+k];
  const current=s=>s?.世界与场景?.章节==='第二幕';
  const nameKey=n=>alias.get(norm(n))??'';
  const has=(names,key)=>names.some(n=>nameKey(n)===key);
  const quote=/[「『“"][^」』”"\r\n]{0,500}[」』”"]/gu;
  const speakerSignal=/(?:队伍|你们?|一行人|我们|小队).{0,18}(?:见到|认出|看见|目睹|遇见|面对|找到|接触|会见|交谈|相遇|走到)/u;
  const actorSignal=/(?:站在|走来|来到|开口|抬起|转身|迎上|从.{0,15}走出|出现|自报姓名|向.{0,8}介绍自己|掀开|朝.{0,10}走来)/u;
  function evidence(rows){
    const witnessed=[];
    if(!Array.isArray(rows))return witnessed;
    for(let i=Math.max(0,rows.length-14);i<rows.length;i++){
      const row=rows[i];if(!row||row.is_user||row.is_system||typeof row.mes!=='string'||row.mes.length>200000)continue;
      const block=row.mes.replace(/\x60{3}[\s\S]*?(?:\x60{3}|$)|<!--[^]*?(?:-->|$)|<(?:think|thinking|analysis|reasoning|UpdateVariable)\b[^>]*>[^]*?<\/(?:think|thinking|analysis|reasoning|UpdateVariable)>/gi,'').match(/<bg3-story(?:\s[^>]*)?>([\s\S]{0,90000}?)<\/bg3-story>/i)?.[1];
      if(!block)continue;
      for(const raw of block.split(/[。！？；\r\n]+/u)){
        const line=raw.replace(quote,'').trim();
        if(line.length<6||line.length>240||/[{}<>]/u.test(line)||symbols.test(line))continue;
        if(speakerSignal.test(line)||actorSignal.test(line)&&/面前|眼前|队伍|一行人|此时|门口|迎面|从阴影/u.test(line))witnessed.push(norm(line));
      }
    }
    return witnessed.slice(-160);
  }
  function confirmedNarration(rows,e){
    return Array.isArray(rows)&&rows.some(normalized=>typeof normalized==='string'&&e.aliases.some(a=>{
      const n=norm(a);
      if(n.length<2)return false;
      let at=-1;
      const roman=/^[a-z '.·-]+$/i.test(n);
      while((at=normalized.indexOf(n,at+1))>=0){
        if(roman&&(/[a-z]/u.test(normalized[at-1]??'')||/[a-z]/u.test(normalized[at+n.length]??'')))continue;
        const moreSpecific=longest.some(long=>{
          if(long.length<=n.length||alias.get(long)===e.key||!long.includes(n))return false;
          const begin=Math.max(0,at-long.length+n.length);
          const inside=normalized.indexOf(long,begin);
          return inside>=0&&inside<=at&&inside+long.length>=at+n.length;
        });
        if(!moreSpecific)return true;
      }
      return false;
    }));
  }
  function identityRow(s,e,rows){
    // Never infer an identity from a catalogue alias, map marker, task title, hearsay, or the selected chapter alone.
    if(!current(s)||!e)return false;
    const f=s.任务与剧情标记?.关键抉择??{};
    const aliases=[e.label,...e.aliases];
    const p=s.同伴档案??{};
    for(const [n,x] of Object.entries(p))if(has([n],e.key)&&
      ['在队','营地','玩家扮演'].includes(x?.位置)&&!symbols.test(x?.当前状态??''))return true;
    for(const field of ['人际与家人','临时友方']){
      for(const [n,x] of Object.entries(s[field]??{})){
        if(!has([n],e.key))continue;
        const v=String(x?.当前状态??x?.状态??'');
        if(v&&!symbols.test(v)&&/(?:见过|相遇|熟识|已认识|相识|见面|随行|待命|在场|幸存|脱险|撤离|受伤|阵亡|交谈|获救|被掳|关押|离散)/u.test(v))return true;
      }
    }
    for(const n of aliases){
      for(const type of ['NPC：','旅店在场：','在押：','救援：','殖民地：','幕末见证：','幕末会谈：','畸变：']){
        const v=f['第二幕·'+type+n];
        if(typeof v==='string'&&!symbols.test(v)&&v!=='未知'&&v!=='未触发')return true;
      }
    }
    const units=s.当前遭遇?.战斗中?s.当前遭遇.参战单位:undefined;
    if(Array.isArray(units)&&units.some(u=>has([u?.名称],e.key)&&
      u?.可见!==false&&u?.已识别!==false&&u?.已现身!==false&&
      !symbols.test([u?.名称,u?.身份,u?.备注].filter(Boolean).join(' '))))return true;
    if(e.key==='karniss'&&get(s,'卡尔尼斯灯线')==='已携灯撤离')return true;
    if(e.key==='thaniel'&&(get(s,'护门结果')==='成功'||get(s,'精魂合体')==='合体'))return true;
    if(e.key==='oliver'&&get(s,'精魂合体'))return true;
    if(e.key==='elminster'&&get(s,'伊尔明斯特遗诏')==='已转达')return true;
    return confirmedNarration(rows,e);
  }
  function choose(s,e,rows){
    if(!current(s)||!e)return null;
    const loc=String(s.世界与场景.当前地点??'');
    const step=stages.indexOf(get(s,'主线阶段'));
    if(e.key==='ravengard'&&get(s,'公爵辨认')!=='已识别'&&get(s,'殖民地：雷文加德')!=='已目击')return null;
    if(e.key==='aylin'){
      if(step<1&&get(s,'冥界入境')!=='已进入')return null;
      const status=get(s,'NPC：艾琳'), fate=get(s,'艾琳命运'), freedom=get(s,'艾琳终局脱困');
      if(status==='阵亡'||fate==='被杀'||!identityRow(s,e,rows))return null;
      if(status==='获释'||(fate==='获释'&&!['被俘','受缚'].includes(status))||freedom){
        return {e,asset:e.freeAsset??'',form:'已解缚'};
      }
      if(['被俘','受缚'].includes(status)||fate==='交出'||(step===1&&/堕影冥界|a2_shadowfell/u.test(loc))){
        return {e,asset:e.captiveAsset??'',form:'囚禁态'};
      }
      return {e,asset:'',form:''};
    }
    if(e.key==='apostle-of-myrkul'){
      if(get(s,'终战阶段')!=='米尔寇使徒'||step!==5||!/殖民地|骨坛|深渊|神经升降机|a2_colony/u.test(loc))return null;
      return {e,asset:e.asset??'',form:'使徒'};
    }
    if(e.key==='ravengard')return {e,asset:e.asset??'',form:''};
    if(!identityRow(s,e,rows))return null;
    return {e,asset:e.asset??'',form:''};
  }
  function resolve(name,s,rows,custom=''){
    const e=byKey.get(nameKey(name)), info=choose(s,e,rows);
    if(!info)return null;
    const override=typeof custom==='string'&&custom.length<=2097152&&/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(custom)?custom:'';
    return {id:info.e.key,name:info.e.label,form:info.form,src:override||imageById[info.asset]||'',asset:info.asset};
  }
  function roster(s,rows){
    const out=[];for(const e of entries){const r=choose(s,e,rows);if(r)out.push({id:e.key,name:e.label,form:r.form});}
    return out;
  }
  function userPortraits(win,ctx){
    try {
      const scope=String(ctx?.groupId??ctx?.characters?.[ctx?.characterId]?.avatar??'bg3');
      const people=JSON.parse(win.localStorage.getItem('bg3.journal.v1:bg3:'+scope)??'null')?.people;
      if(!people||typeof people!=='object')return () => '';
      return name=>{
      const who=nameKey(name);
      if(!who)return '';
      const exact=Object.hasOwn(people,name)?people[name]?.image:'';
      return exact||Object.entries(people).find(([n,v])=>nameKey(n)===who&&typeof v?.image==='string'&&v.image)?.[1]?.image||'';
      };
    } catch {return () => '';}
  }
  return Object.freeze({nameKey,resolve,roster,userPortraits,evidence});
}
const bg3Act2PortraitKey=Symbol.for("bg3.act2NpcPortraits.7318.v1");
const bg3Act2PortraitParent=window.parent;
const bg3Act2Index=bg3Act2PortraitParent[bg3Act2PortraitKey]??createAct2PortraitIndex(ctx.rules.act2NpcEntries,Object.fromEntries(Object.entries(ctx.rules.act2NpcPaths).map(([id,path])=>[id,ctx.url(path)])));
if(!bg3Act2PortraitParent[bg3Act2PortraitKey]){bg3Act2PortraitParent[bg3Act2PortraitKey]=bg3Act2Index;bg3Act2PortraitParent.dispatchEvent(new Event("bg3:act2-npc-portraits-ready"));}

const handlers = new Map();
const register = (event, handler, first) => {
  if (!handlers.has(event)) handlers.set(event,[]);
  handlers.get(event)[first ? "unshift" : "push"](handler);
};
const registerOn = (event,handler) => register(event,handler,false);
const registerFirst = (event,handler) => register(event,handler,true);
const { progressionRules, traitData } = ctx.rules;
const bg3WorldbookArchive = {version:ctx.rules.worldbookVersion, count:ctx.rules.worldbookCount, load:()=>ctx.request('worldbook/worldbook-bundle.json').then(r=>r.json())};
function act1ExitSettled(value) {
const exit = String(value ?? '').trim();
return !/未|待确认|折返|打算|如果|尚未|取消|拒绝|？|\?/.test(exit) &&
/^(?:已结算|已确认(?:离开第一幕|越界)|已踏入(?:幽影|暗影|阴影)诅咒之地|第一[章幕](?:出口)?已结算)(?:$|[；;，,。·：:])/.test(exit);
}

function updateFirstActClocks(state, days) {
const factions = state.势力与传闻;
if (!factions) return state;
const scene = state.世界与场景;
if (scene.章节 === '序章') return state;
const choices = state.任务与剧情标记?.关键抉择 ?? {};
const exit = choices.第一章出口结算?.trim();
const exited = act1ExitSettled(exit);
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

function inspectAct2Handoff(state, evidence = {}) {
const scene = state.世界与场景;
const choices = state.任务与剧情标记?.关键抉择 ?? {};
const exit = choices.第一章出口结算?.trim();
const settled = evidence.settled === true && act1ExitSettled(exit);
const route = ['幽暗地域','山隘'].includes(evidence.enteredVia) ? evidence.enteredVia : null;
const phase = scene.章节 === '第二幕' ? 'resume'
: scene.章节 !== '第一幕' ? 'outside'
: !settled ? 'await-settlement'
: !route ? 'await-crossing' : 'ready';
const people = Object.entries(state.同伴档案 ?? {}).map(([name, actor]) =>
[name, {位置:actor.位置, 状态:actor.状态, 个人线阶段:actor.个人线阶段}]);
return {
phase, chapter:scene.章节, day:scene.经过天数,
route: phase === 'ready' ? route : null,
decisions:{...choices}, companions:Object.fromEntries(people),
};
}


const act2Matters = ['山隘入境','幽暗地域入境','浅影照明','浅光熄灭','月亮提灯','精魂祝福','深影失护','旅店屏障','旅店失守','抵达月出','撤出月出',"卡尔尼斯携灯撤离","补给灯现身","取得月灯备用"];
const act2Own = '第二幕·';
const act2Deep = ['月亮提灯','精魂祝福'];

const act2Entered = /(?:穿过|走进|踏入|进入|抵达|来到|跨入|走入|走出|迈入|已到|越过)/;
const act2Cross = /(?:幽影|暗影|阴影)诅咒之地/;
const act2Light = /(?:点燃|举起|亮起|照亮|点亮|护住|驱开|抵住|驱散|撑住)/;
const act2IntentNo = /(?:只是问|只问|打听|询问路线|考虑是否|暂不|暂且不|我不|不想|先不|如果|假如|可否|能否|是否|？|\?)/;

const act2Methods = {
  山隘入境: [/(?:山隘|山口|山道)/, act2Cross, act2Entered],
  幽暗地域入境: [/(?:幽暗地域|复仇之炉|格里姆熔炉|升降机)/, act2Cross, act2Entered],
  浅影照明: [/(?:火把|光亮术|光源|火光|洛山达之血|洛山达的鲜血|塞伦涅(?:的)?(?:祝福|庇佑)|月之祝福)/,act2Light],
  浅光熄灭:[/(?:火把|光亮术|光源|火光|洛山达之血|洛山达的鲜血)/,/(?:熄灭|熄了|消散|丢失|放下)/],
  月亮提灯: [/(?:提灯|月灯)/,/(?:燃亮|点亮|亮起|照亮|护住|撑开|驱开|驱散|逼退|笼罩)/],
  精魂祝福: [/(?:精魂|妖精|皮克精|小仙子|小妖精|多莉)/,/(?:赐予|赐下|施加|获得|得到|蒙受|降下|笼罩|护住|生效)/,/(?:祝福|庇佑|护佑)/],
  深影失护: [/(?:月亮提灯|月灯|精魂祝福|妖精祝福|庇佑)/,/(?:熄灭|失效|丢失|消散|破碎|被夺走|已经离开灯光|离开了灯光)/],
  旅店屏障: [/(?:终焉光芒|终末光芒|最后的曙光|旅店|旅馆)/,/(?:屏障|结界)/,/(?:亮起|笼罩|护住|穿过|踏进|走进|已在|进入)/],
  旅店失守: [/(?:终焉光芒|终末光芒|最后的曙光|旅店|旅馆)/,/(?:屏障|结界)/,/(?:崩溃|破碎|消散|熄灭|瓦解|破裂)/],
  抵达月出: [/(?:月出之塔|月出塔)/,act2Entered],
  月出调查: [/(?:查实|核实|抄下|查清|确认|查明|找到|读到|发现|记下|看清)/,/(?:名册|轮岗|牢房|巡逻|口令|交班|守卫|囚犯|囚徒|监牢|账册|地图)/],
  核实囚徒: [/(?:亲眼|认出|核对|核实|确认|看清|见到|找到)/,/(?:被囚|在押|关押|关在|被关|牢房里的|牢中|关在牢里|囚禁)/],
  撤出月出: [/(?:月出之塔|月出塔)/,/(?:撤出|退出|逃出|离开|撤离)/],
  救出囚徒: [/(?:逃出|撤出|脱险|抵达安全|安全抵达|登上.{0,6}船.{0,6}离岸)/],
};
// Hypothesis, hearsay and process do not constitute a resolved result.
const act2Unreal = /(?:打算|计划|试图|试着|如果|假如|若(?:能|要|想|你|他们|队伍|月亮提灯|月灯)|要是|一旦|据说|听说|传闻|似乎|声称|以为|梦见|想象|差点|险些|也许|可能|还待|尚待|考虑|决定(?:(?:先|立即|试着|暂且)?(?:进入|踏入|穿过|离开|撤出|照亮|点亮|点燃|救出))|即将|准备(?:出发|进入|抵达|点亮|救出)|(?:想|希望)(?:要|能|可以|把|去|进入|抵达|救出)|有人说|[？?])/u;
// Negation must govern the resolution, not an adverse consequence after a success.
const act2Outcome = /(?:穿过|走进|踏入|进入|抵达|来到|跨入|走入|走出|迈入|越过|继续前往|点燃|燃亮|点亮|亮起|照亮|生效|获得|得到|护住|撑开|驱开|驱散|逼退|笼罩|撤出|退出|逃出|离开|撤离|脱险|救(?:出|下)|解救|查实|核实|抄下|查清|确认|查明|找到|读到|发现|记下|看清|认出|见到|核对|熄灭|失效|丢失|消散|破碎|被夺走|崩溃|瓦解|破裂)/u;
const act2Negative = /(?:未能|没能|无法|不能|不曾|未曾|并未|还没|尚未|仍未|没有|未|并不|没有成功|未成功)(?:(?:真正|成功|顺利|如愿|及时|最终|确实|能|再|把|将|让){0,2})(?:[^，,。！？!?；;：:\n]{0,10})/gu;
const act2BenefitAbsence = /^(?:再|已(?:经)?)?(?:没有|不再|未再)(?:受到?|有|见)?(?:任何|一点|一丝|更多|新的)?(?:暗影|阴影|黑雾|浓雾|诅咒|影诅)/u;
const act2Observer = /(?:看见|望见|目送|注视|看着|听见|转述|目睹|旁观)/u;
const act2Move = /(?:山隘入境|幽暗地域入境|抵达月出|撤出月出)/u;
const act2Topic = /(?:浅影|深影|影诅|幽影|暗影|黑雾|浓雾|诅咒)/u;
const act2IsobelBlessing = /(?:伊索贝尔[^。！？!?；;\n]{0,30}(?:祝福|庇佑|护佑)|塞伦涅(?:的)?(?:祝福|庇佑|护佑)|月之祝福)/u;

// Insert separators, not empty strings: adjacent fragments must not form invented evidence.
function act2NarrativeSentences(story) {
  return story
    .replace(/<!--[\s\S]*?(?:-->|$)/g, '\n')
    .replace(/[\x60~]{3,}[\s\S]*?(?:[\x60~]{3,}|$)|\x60[^\x60\n]*(?:\x60|$)/g, '\n')
    .replace(/^\s*>\s.*$/gm, '\n')
    .replace(/<([\w:-]+)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '\n')
    .replace(/<(?:think|thinking|reasoning|pre|code|example|details)\b[^>]*>[\s\S]*$/gi, '\n')
    .replace(/[“‘「『"][^”’」』"\n]*(?:[”’」』"]|(?=\n|$))/gu, '\n')
    .split(/(?<=[。！？!?；;])|\n/u);
}
function act2DeniedOutcome(sentence) {
  for (const clause of sentence.split(/[，,：:]/u)) {
    for (const match of clause.matchAll(act2Negative)) {
      const todo=clause.slice(match.index);
      if (!act2BenefitAbsence.test(todo) && act2Outcome.test(todo.replace(/^(?:未能|没能|无法|不能|不曾|未曾|并未|还没|尚未|仍未|没有|未|并不)/u,''))) return true;
    }
    if (/(?:失败|未果|落空|止步)(?:[。；;！!]|$)/u.test(clause.trim())) return true;
  }
  return false;
}
function act2Acted(sentence) {
  if (act2Observer.test(sentence)) return false;
  const move=/(?:穿过|走进|踏入|进入|抵达|来到|跨入|走入|走出|迈入|越过|撤出|退出|逃出|离开|撤离|已到)/u;
  let own=true;
  let acted=false;
  for(const raw of sentence.split(/[，,：:]/u)){
    const clause=raw.trim(), verb=move.exec(clause);
    const subject=/^(?:随即|随后|终于|接着|此时|不久|片刻后|这时)*(?:你的队伍|你们?|队伍|队友们|一行人|冒险者们|小队|众人|我们|主角|[你您]的同伴)/u;
    const third=/^(?:这时|随后|接着|随即|终于)*(?:他们|她们|他|她|那一队|敌方|敌军|商队|车队|守卫|斥候|竖琴手|卡尔尼斯|卓尔|马库斯|几名|一群|另一队)/u;
    if(subject.test(clause)) own=true;
    else if(third.test(clause)) own=false;
    if(!verb) continue;
    const prefix=clause.slice(0,verb.index);
    const implied=/^(?:随即|随后|终于|接着|此时|不久|片刻后|一路上|这时|在片刻之后|在[^，,。！？!?；;：:\n]{1,15}之后)*(?:(?:从|由|沿着|沿)[^，,。！？!?；;：:\n]{1,18})?$/u;
    if(own && implied.test(prefix)) acted=true;
    else if(subject.test(prefix) && !/(?:等着|让|送|等到)[^，,。！？!?；;]{0,12}$/u.test(prefix)) acted=true;
    else own=false;
  }
  return acted;
}
function act2ProtectionInScope(sentence, matter) {
  const own=/(?:队伍|小队|一行人|众人|你们?|主角|我们|在队|脚下|身边|周围)/u;
  const distant=/(?:守卫|囚徒|其他人|陌生人|敌人|敌方|路人|另一队|他们|远处|远方|卡尔尼斯|马库斯|车队|巡逻队)/u;
  const blessing=/向|为|给|赐予|笼罩|护住|罩住|庇护|护佑/u;
  if (matter === '精魂祝福' && distant.test(sentence) && !own.test(sentence)) return false;
  if (matter === '月亮提灯' || matter === '浅影照明') {
    const clauses=sentence.split(/[，,：:]/u);
    const foreign=clauses[0].trim().match(/^(?:远处的?)?(?:卡尔尼斯|马库斯|守卫|敌人|车队|巡逻队|他们|另一队|路人)/u);
    if(foreign && !clauses.some(part=>own.test(part)&&/(?:护住|罩住|笼罩|照亮|跟进|跟随|走进|取得|接过|撑开|驱散|逼退|不再)/u.test(part))) return false;
  }
  return !(matter === '精魂祝福' && blessing.test(sentence) && /(?:给|赐予|护住|庇护)(?:那群|那些|那队|远处的)?(?:守卫|囚徒|敌人|路人|另一队|车队|巡逻队)/u.test(sentence) && !own.test(sentence));
}
function act2Fact(event, story) {
  if(typeof event?.依据!=='string'||typeof story!=='string'||!story||!Object.hasOwn(act2Methods,event.事项)) return '';
  const normal=s=>s.normalize('NFC').replace(/[ \t\u00a0]+/gu,' ').replace(/[。！？!?；;。]\s*$/u,'').trim();
  const quote=normal(event.依据);
  if(quote.length<4||quote.length>160||/[<>“”「」『』"\r\n]/u.test(quote)) return '';
  for(const original of act2NarrativeSentences(story)){
    const sentence=normal(original);
    if(!sentence.includes(quote) || act2Unreal.test(original) || act2DeniedOutcome(sentence)) continue;
    if(act2Move.test(event.事项) && !act2Acted(sentence)) continue;
    if(!act2ProtectionInScope(sentence,event.事项)) continue;
    if(!act2Methods[event.事项].some(re=>re.test(quote)) && !act2BenefitAbsence.test(quote.replace(/^(?:周围|身边|而且|此后|从此|我们|你们?|队伍)[，, ]*/u,'')) && !act2IsobelBlessing.test(quote) && !(event.事项==='浅影照明' && /祝福|庇佑|护佑/.test(quote))) continue;
    if(event.事项==='浅影照明' && act2IsobelBlessing.test(sentence) &&
       /(?:赐予|降下|赐下|施加|得到|获得|笼罩|覆盖|护住|抵住|庇护|生效|护着|散开)/u.test(sentence)) return sentence;
    const namedLantern=/(?:月亮提灯|月灯)/u.test(sentence);
    const immediateLantern=/提灯(?:里|中|的|内)?[^，,。！？!?；;]{0,14}(?:绿光|银光|月光)/u.test(sentence) &&
       act2Topic.test(sentence) && /(?:撑开|驱开|驱散|逼退|再没有|不再)/u.test(sentence);
    if(event.事项==='月亮提灯' && !namedLantern && !immediateLantern) continue;
    if(act2Methods[event.事项].every(re=>re.test(sentence))) return sentence;
  }
  return '';
}

const a2BranchEvents=['卡尔尼斯携灯撤离','补给灯现身','取得月灯备用'];
const a2ShallowFallback=/^(?:浅影(?:区)?[·・ ]*)?(?:(?:东侧|东面|东边|东部)河(?:滩|岸|渡口)|(?:河岸)?渡口(?:东侧|东边|东面)(?:荒路)?|(?:山隘)?南(?:面|边|侧)?(?:山道|山路|浅影)?(?:废墟|遗迹|残垣))$/u;
const a2BranchRumor=/(?:只说|只提|听见|转述|未(?:能|曾|取得|看见|得到|抵达|靠近|进入|点亮)|没(?:有|能)|不(?:会|能|曾)|图上|画着|也许|如果)/u;
const a2BranchMoonLamp=/(?:备用月亮提灯|备用月灯|月亮提灯|月灯)/u;
const a2BranchSupply=/(?:教团|至上真神|真魂者)(?:的?)(?:外勤)?(?:补给(?:小)?队|运补小队|运补队|物资小队)|补给巡逻队/u;
const a2BranchPickup=/(?:接过|收下|取下|拾起|捡起|拿到|拿走|拿起|取得|交(?:到|给)(?:你们?|队伍)|接到手|纳入|从[^，。]{1,14}取出|搜出了?)/u;
const a2BranchReceive=/(?:^|[，。；])(?:随后|接着|然后|此时|随即|这时|最终)?(?:队伍|你们?|小队|主角|一行人|众人|我们)[^，。]{0,42}(?:接过|收下|取下|拾起|捡起|拿到|拿走|拿起|取得|接到手|纳入|取出|搜出了?)|交(?:到|给)(?:你们?|队伍)/u;
const a2BranchLight=/(?:燃亮|点亮|亮起|照亮|护住|撑开|驱开|驱散|逼退|笼罩)/u;
const a2BranchGroup=/(?:队伍|你们?|小队|主角|一行人|众人|我们)/u;
const a2BranchSpare=/(?:备用(?:的)?(?:月亮)?提灯|备用月灯|补给(?:队|车|箱|物资)|巴尔萨泽.{0,10}(?:密室|房间|密间))/u;
const a2BranchHall=/^(?:月出之塔|月出塔)(?:[·・ ]?(?:门厅|主厅|大殿|战后大厅|大门内|密室|巴尔萨泽(?:的)?(?:房间|密室)))?$/u;
const a2BranchBalth=/巴尔萨泽.{0,10}(?:密室|房间|密间)|(?:密室|房间|密间).{0,10}巴尔萨泽/u;
const a2ShallowAnchor=new Set(['a2_pass_entry','a2_ud_entry','a2_inn','a2_lakeside']);
const a2BranchDeepSites=new Set(['a2_reithwin','a2_mausoleum','a2_house_healing','a2_waning_moon','a2_tollhouse','a2_oliver','a2_moonrise']);
const a2BranchSiteLabel=/(?:浅影(?:区)?[·・ ]*)?(?:东(?:侧|面|边|部)河(?:滩|岸|渡口)|(?:河岸)?渡口(?:东侧|东边|东面)(?:荒路)?|(?:山隘)?南(?:面|边|侧)?(?:山道|山路|浅影)?(?:废墟|遗迹|残垣))/u;
function a2BranchWording(get){
 const owned=Boolean(get('月灯补给来源')), absent=get('卡尔尼斯灯线')==='已携灯撤离'&&!act2Deep.includes(get('深影防护'))&&!owned;
 return (get('旅店屏障')==='失守'?'旅店已经失守，无屏障可穿，不能重复领伊索贝尔祝福；可调查废墟、撤离或沿真实地形前行。':'')+
 (absent?'卡尔尼斯已带原灯撤回月出。若玩家仍在浅影东侧河滩或南面山道废墟，可让实际可见的教团补给队携可用备用月灯路过；交涉、伏击或搜获都须写清具体拿到。未带防护不要去深影，可撤往本入口或旅店外围。':'')+
 (owned?'备用月灯已到手；写明实际开启并护住队伍才计深影防护。':'')+
 ' 新事项：卡尔尼斯携灯撤离（看见卡尔尼斯带原灯退回月出）；补给灯现身（浅影站点与实际可见补给队携完好备用灯）；取得月灯备用（写清队伍拿到的动作，目标只能是补给队或巴尔萨泽密室，后者必须已进塔）。';
}
function a2BranchFact(e,story){
 if(typeof e.依据!=='string'||typeof story!=='string')return '';
 const norm=s=>s.normalize('NFC').replace(/[ \t\u00a0]+/gu,' ').replace(/[。！？!?；;]/gu,'').trim();
 const q=norm(e.依据);
 if(q.length<4||q.length>160||/[<>“”「」『』"\r\n]/u.test(q))return '';
 for(const raw of act2NarrativeSentences(story)){
  const line=norm(raw);
  if(!line.includes(q)||act2Unreal.test(raw)||a2BranchRumor.test(line)||act2DeniedOutcome(line)||!a2BranchMoonLamp.test(line))continue;
  if(e.事项==='卡尔尼斯携灯撤离'&&/卡尔尼斯/u.test(line)&&/月出之塔|月出塔/u.test(line)&&/(?:带着|带走|携带|携着|提着|拎着|拿着|仍在.{0,8}手里)/u.test(line)&&/(?:退回|撤回|撤向|逃回|逃往|逃入|撤退|逃走|遁走)/u.test(line)&&/退|逃|携|灯/u.test(q))return line;
  if(e.事项==='补给灯现身'&&a2BranchSupply.test(line)&&/(?:备用|替换)/u.test(line)&&/(?:完好|可用|运转|发出|灯芯|亮光|完完整整|无损)/u.test(line)&&/(?:出现|抵达|走过|经过|走近|驻扎|现身|走来|站着|走出|行经|碰见|眼前|看到|看见)/u.test(line)&&/补给|备用|灯/u.test(q))return line;
  if(e.事项==='取得月灯备用'&&a2BranchReceive.test(line)&&a2BranchPickup.test(q)&&/(?:备用|完好|可用)/u.test(line)&&
     (e.目标==='补给队'&&a2BranchSupply.test(line)||e.目标==='巴尔萨泽密室'&&a2BranchBalth.test(line)))return line;
 }
 return '';
}
function a2BranchSite(parts){
 for(const text of parts){
  const m=String(text??'').match(a2BranchSiteLabel);
  if(m)return /河|渡口/u.test(m[0])?'浅影东侧河滩':'南面山道废墟';
 }
 return '';
}
function a2BranchSettle(e,story,player,past,placeKey,get,set){
 const line=a2BranchFact(e,story);
 if(!line)return;
 const blocked=act2IntentNo.test(player);
 if(e.事项==='卡尔尼斯携灯撤离'){
  if(a2ShallowAnchor.has(placeKey)&&get('深影防护')!=='月亮提灯')set('卡尔尼斯灯线','已携灯撤离');
  return;
 }
 const source=e.目标, hold=get('月灯补给来源'), deep=act2Deep.includes(get('深影防护'));
 const usable=hold&&get('月灯状态')!=='损坏'&&get('月灯状态')!=='遗失';
 const site=a2BranchSite([past.当前地点,line]);
 if(e.事项==='补给灯现身'){
  if(!deep&&!usable&&a2ShallowAnchor.has(placeKey)&&site&&get('卡尔尼斯灯线')==='已携灯撤离'){
   set('补给月灯地点',site);set('月灯地点',placeKey);
  }
  return;
 }
 if(blocked||usable||!/(?:取|接|收|捡|带走|夺|拿|交涉|换|交易|伏击|搜|拾|征调|要.{0,4}灯|提灯)/u.test(player))return;
 const supply=source==='补给队'&&!deep&&a2ShallowAnchor.has(placeKey)&&get('卡尔尼斯灯线')==='已携灯撤离'&&get('月灯地点')===placeKey&&get('补给月灯地点')&&(!site||get('补给月灯地点')===site);
 const balth=source==='巴尔萨泽密室'&&placeKey==='a2_moonrise'&&get('月出行踪')==='塔内'&&a2BranchBalth.test(line);
 if(supply||balth){set('月灯补给来源',source);set('月灯状态','已取得');set('月灯使用来源','未启用');}
}
function a2BranchCanLight(line,player,get,past){
 const source=get('月灯补给来源'), status=get('月灯状态');
 const hand=/(?:举|用|点|提|持|拿|带|照|打开|燃)/u.test(player)&&!act2IntentNo.test(player);
 if(source){
  return !['损坏','遗失'].includes(status)&&hand&&a2BranchGroup.test(line)&&a2BranchLight.test(line)&&
    (status==='有效'||!a2BranchRumor.test(line))&&
    !(a2BranchBalth.test(line)&&source!=='巴尔萨泽密室'||a2BranchSupply.test(line)&&source!=='补给队');
 }
 if(a2BranchSpare.test(line)||a2BranchBalth.test(past?.当前地点??'')||get('卡尔尼斯灯线')==='已携灯撤离')return false;
 return true;
}

function act2OpeningPrompt(state,player='',extra=false) {
  const chapter=state?.世界与场景?.章节;
  if (chapter!=='第二幕' && !(chapter==='第一幕' && /山隘|升降机|前往.{0,10}诅咒之地|进入.{0,10}诅咒之地|通过.{0,10}出口/.test(player ?? ''))) return '';
  const prefix='切幕只发生于玩家真的越界。火把、光亮术、洛山达之血与伊索贝尔的塞伦涅祝福只护浅影；旅店屏障只护本地。深影要用点亮的月亮提灯或已生效的皮克精祝福。';
  if(extra) return prefix+' 交代真正发生的行动和后果。';
  const common='只把已发生事项作为 replace /冒险事件 数组内的 {类型:"第二幕进展",事项:"事项名",依据:"正文中一段连续叙述"}；依据取自本轮正文中的肯定结果，可摘取叙述子句；不要摘对白、传闻、拟议行动。跨幕或进出月出要确实是玩家一行。';
  return (chapter==='第一幕' ? prefix+' 玩家明确越界时，先结算第一章出口；入境事项为山隘入境或幽暗地域入境，正文写明从哪一路真正进入幽影诅咒之地。' :
    prefix+' 本批可记录浅影照明（含伊索贝尔祝福）、浅光熄灭、月亮提灯、精魂祝福、深影失护、旅店屏障、旅店失守、抵达月出及撤出月出。深影与月出入离使用本协议，中后段剧情结算使用单独的第二幕结算事件。')+common+(chapter==="第二幕" ? a2BranchWording(k=>state.任务与剧情标记?.关键抉择?.[act2Own+k]) : "");
}
function settleAct2Opening(candidate, before, events, player, story, failed=false) {
  if(!before?.世界与场景 || !candidate?.世界与场景) return candidate;
  const prev=before.任务与剧情标记?.关键抉择 ?? {};
  let choices={...(candidate.任务与剧情标记?.关键抉择 ?? {})};
  for(const k of Object.keys(choices)) if(k.startsWith(act2Own)) delete choices[k];
  for(const [k,v] of Object.entries(prev)) if(k.startsWith(act2Own)) choices[k]=v;
  const get=k=>choices[act2Own+k], set=(k,v)=>{choices[act2Own+k]=v;};
  let scene={...candidate.世界与场景};
  const past=before.世界与场景, was=past.章节;
  if(!['第一幕','第二幕'].includes(was) && scene.章节!=='第二幕') return candidate;
  if(was!=='第二幕' && scene.章节==='第二幕' || was==='第二幕' && scene.章节!==was)
    scene={...scene,章节:was,当前地点:past.当前地点,当前区域:past.当前区域};
  let chapter=was, crossed=false;
  const a2LockedPast=act1PlaceId(past);
  if(was==="第二幕" && a2ShallowAnchor.has(a2LockedPast))set("最近浅影地点",a2LockedPast);
  function prisoner(e) {
    const n=e.目标;
    if(typeof n!=='string'||!/^\p{L}[\p{L}·]{1,23}$/u.test(n) || /全部|全体|大家|囚徒|囚犯|侏儒|难民|提夫林|队伍|你们|主角/.test(n)) return false;
    const companion=before.同伴档案?.[n];
    return !['阵亡','在队','营地','玩家扮演'].includes(companion?.位置) && companion?.状态!=='阵亡';
  }
  const hasExit=act1ExitSettled(prev.第一章出口结算) && !/待玩家|停幕|自由续跑|已抵.*边界/.test(prev.第一章出口结算??'');
  if(was==='第一幕'&&!hasExit && act1ExitSettled(choices.第一章出口结算)) {
    if(Object.hasOwn(prev,'第一章出口结算')) choices.第一章出口结算=prev.第一章出口结算; else delete choices.第一章出口结算;
  }
  for(const e of (player?.trim() && Array.isArray(events) ? events : [])){
    if(e?.类型!=='第二幕进展'||!act2Matters.includes(e.事项)) continue;
    if(a2BranchEvents.includes(e.事项)){if(chapter==="第二幕"&&!failed)a2BranchSettle(e,story,player,past,a2LockedPast,get,set);continue;}
    const narrativeFact=act2Fact(e,story);
    if(!narrativeFact) continue;
    const a=e.事项, q=e.依据;
    if(failed && !['浅光熄灭','深影失护','旅店失守','撤出月出'].includes(a)) continue;
    if(a.endsWith('入境')){
      const route=a.replace('入境','');
      const intent=/(?:进入|出发|穿过|通过|走进|沿|前往|乘|搭|越过|踏入|走出|走向|跨过|穿越)/.test(player) && !act2IntentNo.test(player);
      const explicit=route==='山隘' ? /山隘|山口|山道/.test(player) : /幽暗地域|升降机|复仇之炉|格里姆熔炉/.test(player);
      const site=act1PlaceId(past);
      const near=site?site===(route==='山隘'?'a1_pass':'ud_grymforge'):(route==='山隘'?/山隘|山地隘口|瑰晨修道院/:/复仇之炉|格里姆熔炉|升降机/).test(past.当前地点??'');
      if(!near || before.当前遭遇?.战斗中 || /看见|望见|目送|注视|看着|听见|转述/.test(q)) continue;
      // A genuine passage can settle the exit in this same engine transaction.
      if(intent && explicit && !hasExit) choices.第一章出口结算='已结算';
      const handoff=inspectAct2Handoff({...before,任务与剧情标记:{...before.任务与剧情标记,关键抉择:choices}},{settled:true,enteredVia:route});
      if(!crossed && intent && explicit && handoff.phase==='ready'){
        chapter='第二幕'; crossed=true;
        for(const [name,value] of Object.entries(prev)) if(!name.startsWith(act2Own) && name!=='第一章出口结算' && !/未决|未结算/.test(String(value))) choices[name]=value; set('入口',route);scene={...scene,章节:chapter,当前区域:'幽影诅咒之地',当前地点:route==='山隘'?'幽影诅咒之地·山隘入口':'幽影诅咒之地·升降机入口'};
      }
      continue;
    }
    if(chapter!=='第二幕') continue;
    if(a==='浅影照明') {
      if(act2IsobelBlessing.test(narrativeFact)){
        if(get('旅店屏障')!=='失守'&&!(Array.isArray(events)&&events.some(x=>x?.类型==='第二幕进展'&&x.事项==='旅店失守'&&act2Fact(x,story))))set('浅影祝福','有效');
      } else set('浅影照明','有效');
    }
    if(a==='浅光熄灭') set('浅影照明','失效');
    if(a==='精魂祝福') set('深影防护',a);
    if(a==='月亮提灯'&&get('深影防护')!=='精魂祝福'&&a2BranchCanLight(narrativeFact,player,get,past)&&
       !(get('深影防护')==='月亮提灯'&&get('月灯状态')==='已取得'&&!a2BranchSpare.test(narrativeFact)&&!a2BranchSpare.test(player))){
      set('深影防护',a);
      if(get('月灯补给来源')){set('月灯状态','有效');set('月灯使用来源',get('月灯补给来源'));}
    }
    if(a==='深影失护'){
      const lamp=/提灯|月灯/u.test(narrativeFact), fairy=/精魂|妖精|皮克精|多莉|祝福|庇佑/u.test(narrativeFact);
      if(lamp&&get('月灯补给来源')&&(get('月灯使用来源')===get('月灯补给来源')||a2BranchSpare.test(narrativeFact)))set('月灯状态',/破碎|损坏/u.test(narrativeFact)?'损坏':/丢失|被夺走/u.test(narrativeFact)?'遗失':'熄灭');
      if(lamp&&get('深影防护')==='月亮提灯'||fairy&&get('深影防护')==='精魂祝福')set('深影防护','失效');
    }
    if(a==='旅店屏障' && get('旅店屏障')!=='失守') set('旅店屏障','有效');
    if(a==='旅店失守') set('旅店屏障','失守');
    if(a==='抵达月出' && act2Deep.includes(get('深影防护')) && !act2IntentNo.test(player)) {set('月出行踪','塔内'); if(!/月出之塔|月出塔/.test(scene.当前地点))scene.当前地点='月出之塔·门厅';}
    if(a==='撤出月出' && get('月出行踪')==='塔内') {set('月出行踪','已撤离'); if(/月出之塔|月出塔/.test(scene.当前地点))scene.当前地点='幽影诅咒之地·塔外';}
  }
  const hasMoon=/(?:月出之塔|月出塔)/;
  if((was==='第一幕' && !crossed && (act2Cross.test(scene.当前地点)||act2Cross.test(scene.当前区域)||hasMoon.test(scene.当前地点))) ||
    (chapter==='第二幕' && get('月出行踪')!=='塔内' && hasMoon.test(scene.当前地点) && !hasMoon.test(past.当前地点))) {
    scene.当前地点=past.当前地点;scene.当前区域=past.当前区域;
  }
  const stageBefore=before.任务与剧情标记 ?? {};
  const stageAfter=candidate.任务与剧情标记 ?? {};
  const stageTasks=crossed?{...(stageAfter.活跃任务??{}),...(stageBefore.活跃任务??{})}:stageAfter.活跃任务;
  const companions=crossed?{...candidate.同伴档案,...before.同伴档案}:candidate.同伴档案;
  return {...candidate,同伴档案:companions,世界与场景:scene,任务与剧情标记:{...stageAfter,...(stageTasks && {活跃任务:stageTasks}),关键抉择:choices}};
}


const act2FullResults = {
  '雷文斯畸变':['交涉自毁','击败'], '雷文斯证据':['已核实'], '鲁特琴':['已取得'], '遗书':['已阅读'],
  '赛尼尔线索':['唤醒阿尔特','询问遗体','查阅信件','发现奥利弗'], '湖畔护门':['成功','失败'], '精魂合体':['合体','奥利弗死亡'],
  '塔内调查':['局部戒备','全塔戒备','发现陵墓线索','目击不死','接下差事','削弱守军'],
  '陵墓通路':['已开启'], '巴尔萨泽':['死亡'], '尤格':['已击杀','已破契','未介入'], '暗夜之矛':['已取得'],
  '冥界越界':['已进入'], '艾琳命运':['获释','被杀','交出'], '冥界撤离':['已离开'], '攻塔路线':['竖琴手正攻','提前肃清','侧翼绕顶','孤军潜袭','教团内应'],
  '屋顶决战':['击退'], '凯瑟里克劝降':['已动摇','已劝降'], '殖民地入口':['已进入','密道护送','触手卷入'],
  '殖民地援救':['已脱险','死亡','已释放','已处决','协议已定'], '殖民地真相':['已目击'], '艾琳终局脱困':['已释放'], '灵魂枷锁传送印记':['已取得'], '祭坛重缚':['已重缚'], '凯瑟里克人形':['已击败'], '殖民地辨认':['已目击'], '公爵遭遇':['已目击'], '公爵见证':['已识别','已获转述'], '摩尔遭掳':['已目击'], '幕末会谈':['已会面','致歉获接纳','接受同行','已重逢'], '伊尔明斯特遗诏':['已转达'], '盖尔宝珠':['已劝止'],
  '米尔寇终战':['使徒已败','盖尔自爆','全灭'], '耐色石':['已取得'], '返塔':['已抵达'], '幕末出发':['已抵官道'], '第三幕离境':['已越界'],
  '地牢在押':['已核实'], '地牢营救':['已脱险','死亡','受控'], '据点命运':['安全','被掳','死亡','失守','已获救'],
  '据点目击':['已在旅店'], '人物命运':['阵亡','失散','出发','在队','营地','离队','已获救'],
  '同伴抉择':['叛离莎尔','黑暗法官','决裂离队','知晓飞升','拒绝血脉交易','接受血脉交易','王冠野心','救父目标','引擎已修复','引擎失去修复','反抗维拉基斯','仍忠诚'],
};
const act2FullStage = ['陵墓已通','冥界已入','冥界已定','已回试炼','屋顶已破','已入殖民地','使徒已败','已获耐色石','已返月出','已抵官道','第三幕已接续'];
const act2FullTerminal = new Set(['盖尔自爆','全灭','第三幕已接续']);
const act2FullPrefix='第二幕·';
const act2FullRes = /(?:在队|营地|阵亡|离队)/;
const act2FullNamed = [
  '卡尔尼斯','多莉','贾希拉','伊索贝尔','马库斯','阿尔特·库拉','戴摩','罗兰','卡尔','莉娅','摩尔','阿尔菲拉','拉克拉','丹尼斯','贝克斯','莱克丽莎','提夫林囚徒',
  '巴克斯','乌尔布伦','明萨拉','赛夫洛','我们','米佐拉','阿拉吉·欧布罗达','尤格','泽瑞尔','地牢典狱长','巴尔萨泽','艾琳','奥利弗','赛尼尔','凯瑟里克·索姆','戈塔什','奥林','雷文加德',
  '哈尔辛','影心','阿斯代伦','盖尔','威尔','卡菈克','莱埃泽尔',
];
const act2FullPrisoners = ['乌尔布伦','莱克丽莎','丹尼斯','贝克斯','卡尔','莉娅','拉克拉','明萨拉'];
const act2FullThorm = ['马鲁斯','西奥巴德','格灵哥斯'];
const act2FullKnownChecks = ['治疗院','残月酒馆','征收所','广场地下室'];
const act2FullNPCDeath = /阵亡|已死|死亡|丧命|处决|身亡|杀死|尸体/;
const act2FullFatal = /(?:已死|死亡|阵亡|丧命|击毙|击杀|身亡|杀死|被杀|处决|咽下最后一口气|陨落)/u;
const act2FullNo = /(?:如果|假如|若[能你队想是]|据说|听说|传闻|计划|试图|想要|打算|准备|险些|差点|未能|未曾|并未|没有成功|没能|无法|并没有|并不是|吗[？?]|[？?])/u;
const act2FullChoose = /(?:穿|越|进|踏|走|出发|离开|前往|跃|乘|搭|回到|返回|返塔|带队)/u;
const act2FullMovement = /(?:队伍|你们?|小队|一行人|主角|众人|我们)[^，。！？；\n]{0,30}(?:实际|终于|真正)?(?:抵达|到达|回到|返抵|踏入|进入|越过|穿过|跃入|跳入|落到|走出|跨入|跨过|踏出|踏上|返回|回到)/u;
const act2FullLoc = {
 '雷文斯小镇':/(?:雷文斯|雷斯文|治疗院|残月酒馆|征收所)/u,
 '索姆大陵墓':/(?:索姆大陵墓|大陵墓|家族陵墓)/u,
 '莎尔试炼':/(?:莎尔试炼|莎尔神殿|寂静图书馆)/u,
 '堕影冥界':/(?:堕影冥界|暗夜之歌祭坛)/u,
 '月出之塔屋顶':/(?:月出之塔.{0,2}屋顶|月出塔.{0,2}屋顶|月出.{0,4}塔顶|塔顶|屋顶)/u,
 '夺心魔殖民地':/(?:夺心魔殖民地|血肉深渊|神经囚舱|深渊骨坛)/u,
 '月出之塔·战后大厅':/(?:月出之塔.{0,2}战后大厅|月出塔.{0,2}大厅|月出.{0,4}大厅)/u,
 '博德之门官道':/(?:博德之门官道|西侧官道|幽影边界)/u,
 '利文顿前哨营地':/(?:利文顿|龙息路口)/u,
};
const act2FullRouteSubjects = {
 '陵墓通路':/(?:索姆大陵墓|大陵墓|门扉|莎尔试炼|壁画机关)/u,
 '冥界越界':/(?:堕影冥界|莎尔.{0,4}水池|银蓝水池)/u,
 '冥界撤离':/(?:堕影冥界|暗夜之歌祭坛)/u,
 '屋顶决战':/(?:凯瑟里克|索姆)/u,
 '殖民地入口':/(?:夺心魔殖民地|殖民地|血肉深渊|血肉裂口|塔底裂口|肉巢|肉洞|神经密道|神经通道|神经秘道|神经升降)/u,
 '米尔寇终战':/(?:米尔寇|使徒|盖尔|宝珠|队伍|众人)/u,
 '耐色石':/(?:米尔寇耐色石|耐色石)/u,
 '返塔':/(?:月出之塔|月出塔|月出大厅)/u,
 '幕末出发':/(?:博德之门官道|西侧官道|月出之塔西侧|月出之塔西门)/u,
 '第三幕离境':/(?:利文顿|博德之门|龙息路口|幽影边界)/u,
};
const act2FullSideProof = {
 '雷文斯畸变': { '交涉自毁':/(?:自裁|自尽|自毁|自戕|撑爆|崩溃炸裂)/u,'击败':/(?:击败|杀死|被杀|已死|伏诛|击杀|斩杀)/u},
 '雷文斯证据': { '已核实':/(?:读到|阅读|取得|搜出|搜得|发现|拼出|核实|看清|找到).{0,25}(?:病历|账册|书信|手记|档案|信件|证据|残页)|(?:病历|账册|书信|手记|档案|信件|证据|残页).{0,25}(?:到手|已经取出|落在手中|证实|证据确凿)/u },
 '鲁特琴': { '已取得':/(?:拿到|拿起|拾起|取得|找到|收入|带走|收好|夺取|取回|鲁特琴.{0,10}到手)/u },
 '遗书': { '已阅读':/(?:读完|阅读|看完|翻看|读到|读过|看见.{0,10}字迹|看清)/u },
 '赛尼尔线索': { '唤醒阿尔特':/(?:唤醒|醒来|清醒|睁开眼)/u,'询问遗体':/(?:死者交谈|遗体.{0,18}说出|尸体.{0,18}说出)/u,'查阅信件':/(?:读到|读完|展开|阅读|翻开|看完)/u,'发现奥利弗':/(?:找到|发现|遇到|认出|相遇)/u },
 '湖畔护门': { '成功':/(?:哈尔辛.{0,20}(?:带出|抱着|带着).{0,15}赛尼尔|赛尼尔.{0,20}(?:返回|归来|脱险)|门.{0,20}(?:撑到|一直撑住|成功守住))/u,'失败':/(?:门扉|传送门).{0,15}(?:被毁|崩塌|坍塌|碎裂)|哈尔辛.{0,12}(?:迷失|失踪|重伤退场)/u },
 '精魂合体': { '合体':/(?:合一|合体|合二为一|重归一体|精魂融合|融为一体)/u,'奥利弗死亡':act2FullFatal },
 '塔内调查': { '局部戒备':/(?:局部戒备|岗哨.{0,10}(?:封锁|戒严)|此层.{0,10}戒严)/u, '全塔戒备':/(?:全塔.{0,10}(?:戒备|戒严|封锁)|全面戒严)/u,'发现陵墓线索':/(?:找到|读到|发现|指明|读出|标明|写明)/u,'目击不死':/(?:伤口.{0,15}(?:合拢|闭合)|毫发无伤|伤.{0,12}愈合)/u,'接下差事':/(?:接下|应下|接受|已委任|差事已定)/u,'削弱守军':/(?:拔除|击溃|清剿|肃清|击败|消灭|瓦解)/u },
 '巴尔萨泽': { '死亡':act2FullFatal },
 '尤格': { '已击杀':act2FullFatal, '已破契':/(?:契约|契书).{0,16}(?:破解|破除|瓦解|失效|撕毁|解除)/u,'未介入':/(?:离开|放弃|绕过|不接|拒绝)/u },
 '暗夜之矛': { '已取得':/(?:拿到|握住|取得|收起|拔出|到手|带走|拿起)/u },
 '殖民地援救': { '已脱险':/(?:安全|脱险|脱困|离开囚笼|走出牢笼|已获救)/u,'死亡':act2FullFatal,'已释放':/(?:释放|解救|脱离|离开囚舱|走出囚舱)/u,'已处决':/(?:湮灭|处决|死亡|灰飞烟灭|化作飞灰)/u,'协议已定':/(?:签下|签字|写入|达成协议|协议成立).{0,22}(?:解约|解除契约|半年)|(?:解约|解除契约|半年).{0,22}(?:签下|签字|写入|达成协议|协议成立)/u },
 '殖民地真相': { '已目击':/(?:亲眼|看见|目睹|看清|确认)/u },
 '盖尔宝珠': { '已劝止':/(?:放弃|劝止|作罢|压下|收起|停下|未引爆)/u },
 '地牢在押': { '已核实':/(?:关押|在押|关在|囚禁|囚徒名册|牢房里|被关|牢笼中)/u },
 '地牢营救': { '已脱险':/(?:脱险|安全抵达|安全撤离|成功撤离|离开险境|已经安全|驶离[^，。]{0,15}靠岸)/u,'死亡':act2FullFatal,'受控':/(?:洗脑|心灵控制|失去自主|精神被控制)/u },
 '据点命运': { '安全':/(?:守住|击退|脱险|安全|未被抓走)/u,'被掳':/(?:劫走|带走|掳走|掳去|抓走|俘获|被掳)/u,'死亡':act2FullFatal,'失守':/(?:崩毁|瓦解|崩溃|失守|碎裂|彻底破碎|坍塌)/u,'已获救':/(?:救出|救醒|解救|脱离|清醒|脱险|恢复自主|摆脱控制|获救)/u },
 '人物命运': { '阵亡':act2FullFatal,'失散':/(?:失踪|失散|离散|失联)/u,'出发':/(?:出发|启程|离开|踏上|前往|走向)/u,'在队':/(?:入队|加入队伍|随队同行|编入队伍|并肩同行)/u,'营地':/(?:前往营地|驻扎营地|留在营地|回到营地|安置在营地)/u,'离队':/(?:离队|告别队伍|离开小队|与队伍决裂|不再同行)/u,'已获救':/(?:安全|脱险|脱困|离开囚笼|已获救)/u },
};
function act2FullEvidence(story, excerpt) {
  if(typeof story!=='string'||typeof excerpt!=='string'||story.length>500000||excerpt.length>200) return '';
  const normal=s=>s.normalize('NFC').trim().replace(/[ \t]+/gu,' ').replace(/[。！？!?；;]\s*$/u,'');
  const q=normal(excerpt);
  if(q.length<4 || /[<>\r\n“”「」『』"]/u.test(q)) return '';
  const plain=story.replace(/<!--[\s\S]*?(?:-->|$)/g,'\n')
    .replace(/[\x60~]{3,}[\s\S]*?(?:[\x60~]{3,}|$)|\x60[^\x60\n]*(?:\x60|$)/g,'\n')
    .replace(/^\s*>\s.*$/gm,'\n')
    .replace(/<([\w:-]+)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'\n')
    .replace(/<(?:think|thinking|reasoning|pre|code|example|details)\b[^>]*>[\s\S]*$/gi,'\n')
    .replace(/[“‘「『"][^”’」』"\n]*(?:[”’」』"]|(?=\n|$))/gu,'\n');
  for(const raw of plain.split(/[。！？!?；;\n]/u)){
    const line=normal(raw);
    if(line.includes(q)&&!act2FullNo.test(raw)&&!/(?:未|没有|不曾|没)(?:被)?(?:死亡|阵亡|击败|杀死|入内|取得|脱险|获得|进入|抵达)/u.test(line))return line;
  }
  return '';
}
function act2FullPrompt(state,player='') {
  const f=state?.任务与剧情标记?.关键抉择??{};
  if(state?.世界与场景?.章节==='第三幕'&&f['第二幕·交接']==='已完成'){
    const keep=Object.fromEntries(Object.entries(f).filter(([k])=>
       /(?:第二幕·(?:诅咒结局|艾琳命运|米尔寇结局|耐色石|旅店屏障|NPC：|同伴：|殖民地：|尤格|贾希拉态度|同伴起点|幕末会谈：|幕末随行：|艾琳终局脱困|摩尔掳走|雷文加德情报|大公爵押送|公爵(?:客观遭遇|目击|辨认)|威尔(?:公爵见证|见证身份))|^第三幕·第二幕)/u.test(k)));
    return '【第三幕接续】仅使用已确认的第二幕落点，未知不视为存活或死亡；不重演第二幕。公爵客观遭遇为程序记录，公爵辨认未识别时不泄露贵人身份，也不替未目击且未听转述的威尔反应。'+JSON.stringify(keep);
  }
  if(state?.世界与场景?.章节!=='第二幕') return '';
  const snapshot=Object.fromEntries(Object.entries(f).filter(([k])=>k.startsWith('第二幕·')));
  if(act2FullTerminal.has(f['第二幕·主线阶段'])) return '【终局已结算】'+JSON.stringify(snapshot)+'；停止推进，不再发结算事件。';
  return '【第二幕结算】以下是本楼前已有事实，未触发不是失败：'+JSON.stringify(snapshot)+
   '。把本轮真实结局写在普通旁白，随后在 /冒险事件 数组附 {类型:"第二幕结算",事项:"下列键",结果:"该键的值",依据:"正文连续短句",目标:"确知的具名人物或地点（需要时）"}；勿引用对白、猜测、计划或奖励栏。'+
   '进入堕影冥界前如实提示分水岭，但警告不等于入境；独立结算艾琳、屋顶、殖民地、使徒、耐色石、返塔、实际离境；交出艾琳须在已知未敌对月出线由在场巴尔萨泽实际接手，或用死后取得的传送印记在祭坛送交泽瑞尔。交付后由大厅的明确护送或触手入殖民地，不上屋顶。人形阶段必须区分圣女是否受缚；真正击败人形或符合条件的劝降才会转入使徒。全灭及盖尔自爆不可继续。酌情绕开缺席支线 NPC，绝不补造其生死。殖民地实际押送并亲见受控人物才发“公爵遭遇”；若起源威尔或实际随队威尔在场，会认出父亲。其他人对未识别者不直呼其名；只在出现过去已证实线索或现场可证身份时用“公爵见证／已识别”。战后向仍在营地的活威尔确实转述，才发“公爵见证／已获转述”。知情不等于救出。'+JSON.stringify(act2FullResults);
}
function act2FullTrustedMove(before,state) {
  const bf=before?.任务与剧情标记?.关键抉择??{}, sf=state?.任务与剧情标记?.关键抉择??{};
  const phase=sf['第二幕·主线阶段'];
  if(!phase||phase===bf['第二幕·主线阶段']||!act2FullStage.includes(phase))return false;
  const target={'陵墓已通':'索姆大陵墓','冥界已入':'堕影冥界','已回试炼':'莎尔试炼场','屋顶已破':'月出之塔屋顶','已入殖民地':'夺心魔殖民地','已返月出':'月出之塔·战后大厅','已抵官道':'博德之门官道','第三幕已接续':'利文顿前哨营地'}[phase];
  return Boolean(target===state?.世界与场景?.当前地点 && before?.世界与场景?.当前地点!==target);
}
function settleAct2Full(candidate,before,events,player,story,failed=false) {
  if(!candidate?.世界与场景||!before?.世界与场景)return candidate;
  const previous=before.任务与剧情标记?.关键抉择??{}, staged=candidate.任务与剧情标记?.关键抉择??{};
  const choices={...staged}; let scene={...candidate.世界与场景}, party={...candidate.同伴档案};
  const stateTask=candidate.任务与剧情标记??{}, priorTask=before.任务与剧情标记??{};
  const tasks={...(stateTask.活跃任务??{})};
  const oldScene=before.世界与场景;
  const key=k=>act2FullPrefix+k, get=k=>choices[key(k)], set=(k,v)=>{choices[key(k)]=v;};
  const prior=k=>previous[key(k)];
  // Restore these program-owned variables when called outside opening settlement or in Act III.
  const openNames=new Set(['入口','浅影照明','浅影祝福','深影防护','旅店屏障','月出行踪','卡尔尼斯灯线','补给月灯地点','月灯补给来源','月灯地点','最近浅影地点','月灯状态','月灯使用来源']);
  for(const k of Object.keys(choices)){
    if(k.startsWith(act2FullPrefix)&&!openNames.has(k.slice(act2FullPrefix.length))&&!Object.hasOwn(previous,k)) delete choices[k];
    if(k.startsWith('第三幕·第二幕')&&!Object.hasOwn(previous,k)) delete choices[k];
  }
  for(const [k,v] of Object.entries(previous)){
    if(k.startsWith(act2FullPrefix)&&!openNames.has(k.slice(act2FullPrefix.length))||k.startsWith('第三幕·第二幕'))choices[k]=v;
  }
  if(oldScene.章节==='第三幕') {
    for(const k of Object.keys(choices))if(k.startsWith(act2FullPrefix)&&!Object.hasOwn(previous,k))delete choices[k];
    for(const [k,v] of Object.entries(previous))if(k.startsWith(act2FullPrefix))choices[k]=v;
    if(scene.章节==='第二幕')scene={...oldScene};
    return {...candidate,世界与场景:scene,任务与剧情标记:{...stateTask,关键抉择:choices}};
  }
  if(oldScene.章节!=='第二幕'||scene.章节!=='第二幕')return candidate;
  const out=()=>({...candidate,同伴档案:party,世界与场景:scene,任务与剧情标记:{...stateTask,...(Object.keys(tasks).length?{活跃任务:tasks}:{}),关键抉择:choices}});
  function place(name,chapter='第二幕'){
    scene={...scene,章节:chapter,当前地点:name,当前区域:chapter==='第三幕'?'博德之门外围':'幽影诅咒之地'};
  }
  function blockScene(){scene={...scene,章节:oldScene.章节,当前地点:oldScene.当前地点,当前区域:oldScene.当前区域};}
  const at=(loc)=>act2FullLoc[loc]?.test(oldScene.当前地点??'');
  const nearby=pattern=>pattern.test(oldScene.当前地点??'')||pattern.test(scene.当前地点??'');
  const deep=()=>['月亮提灯','精魂祝福'].includes(get('深影防护'));
  const stage=()=>get('主线阶段');
  const rank=()=>act2FullStage.indexOf(stage());
  const named=n=>act2FullNamed.includes(n);
  const sg=name=>act2FullStage.indexOf(name);
  const reached=name=>rank()>=sg(name);
  const inColony=()=>reached('已入殖民地')&&!reached('已返月出')&&at('夺心魔殖民地');
  const companion=n=>before.同伴档案?.[n];
  const mort=n=>act2FullNPCDeath.test(String(get('NPC：'+n)??''))||act2FullNPCDeath.test(String(companion(n)?.位置??''))||act2FullNPCDeath.test(String(companion(n)?.状态??''));
  const isAbsent=n=>mort(n)||['离队','未招募','玩家扮演'].includes(companion(n)?.位置);
  const active=n=>!isAbsent(n)&&['在队','营地'].includes(companion(n)?.位置);
  for(const [n,a] of Object.entries(before.同伴档案??{})){
    if(mort(n)&&!['阵亡','死亡'].includes(String(party[n]?.位置))) party[n]=a;
  }
  if(reached('已返月出'))for(const n of ['哈尔辛','贾希拉']){
    if(companion(n)&&party[n]&&['在队','营地'].includes(party[n].位置)&&!['在队','营地'].includes(companion(n).位置))party[n]={...party[n],位置:companion(n).位置};
  }
  if(/终焉光芒|旅店/u.test(oldScene.当前地点??'')&&get('旅店屏障')==='失守')for(const [n,a] of Object.entries(before.同伴档案??{})){
    if(party[n]&&party[n].位置!==a.位置)party[n]={...party[n],位置:a.位置,状态:a.状态};
  }
  const wyllIdentity=()=>{
    const pc=before.主角??{}, wyll=companion('威尔');
    const explicitOrigin=pc.出身类型==='原作起源'&&pc.原作起源ID==='威尔';
    const priorOrigin=wyll?.位置==='玩家扮演'&&(!pc.原作起源ID||pc.原作起源ID==='威尔');
    if(explicitOrigin||priorOrigin)return !act2FullNPCDeath.test(String(pc.状态??''))?'原作起源':'';
    if(mort('威尔'))return '';
    return ['在队','营地'].includes(wyll?.位置)?wyll.位置:'';
  };
  const chained=()=>['被俘','受缚'].includes(get('NPC：艾琳'));
  const hall=()=>at('月出之塔·战后大厅')||/(?:月出(?:之)?塔.{0,5}(?:大殿|接见厅|主厅)|审判大厅)/u.test(oldScene.当前地点??'')||/^月出(?:之)?塔$/u.test(oldScene.当前地点??'')&&/(?:大殿|接见厅|主厅|审判大厅)/u.test(line);
  const hostile=()=>Boolean(get('塔内：全塔戒备'))||/敌对|全塔戒备/u.test(get('月出行踪')??'');
  const link=(subject,verb)=>new RegExp(subject+'.{0,26}(?:'+verb+')|(?:'+verb+').{0,26}'+subject,'u').test(line);
  const cleanPlayer=typeof player==='string'&&!act2FullNo.test(player)&&!/(?:只是|仅仅|只想)(?:问|打听)|(?:先不|不要|暂不)(?:进入|离开|走|跨|去)/u.test(player);
  const moveLine=pattern=>cleanPlayer&&act2FullChoose.test(player)&&act2FullMovement.test(line)&&pattern.test(line);
  let line='', moved=false, didPhase=false;
  // Preserve already terminal tasks even on a terminal re-generation.
  for(const [name,task] of Object.entries(priorTask.活跃任务??{}))if(['已完成','失败'].includes(task?.状态))tasks[name]=task;
  if(prior('旅店屏障')==='失守')set('旅店屏障','失守');
  if(act2FullTerminal.has(stage())) {blockScene(); return out();}
  for(const [k,v] of Object.entries(previous)){
    if(k.startsWith(act2FullPrefix)||typeof v!=='string')continue;
    if(k.includes('摩尔')&&/(?:存活|幸存|已逃脱|活着)/u.test(v)&&!act2FullNPCDeath.test(v))set('摩尔一幕存活','已经证实');
    if(/雷文加德|威尔.*父|弗洛[瑞里]克/.test(k)&&/(?:确认|救出|亲耳|亲眼|委托|已知|已听|已见)/u.test(v)&&!/(?:未|没|传闻|据说|听说|猜测|怀疑|似乎|大概|可能)/u.test(v))set('雷文加德一幕线索','已经证实');
  }
  if(!get('雷文加德一幕线索'))for(const [name,task] of Object.entries(priorTask.活跃任务??{})){
    const note=[name,task?.当前节点,task?.进展,task?.进度].filter(x=>typeof x==='string').join(' ');
    if(/(?:弗洛[瑞里]克|威尔).{0,38}(?:已透露|已证实|救出后告知|确认|委托).{0,25}(?:雷文加德|父亲|公爵)/u.test(note)&&!/尚未|并未|未能|如果|据说/u.test(note))set('雷文加德一幕线索','已经证实');
  }
  for(const e of (Array.isArray(events)&&cleanPlayer?events.slice(0,24):[])){
    if(e?.类型!=='第二幕结算'||!Object.hasOwn(act2FullResults,e.事项)||!act2FullResults[e.事项].includes(e.结果))continue;
    const {事项:t,结果:v,目标:n}=e;
    line=act2FullEvidence(story,e.依据);
    if(!line || failed&&!['失败','阵亡','死亡','失守','全灭','被掳'].includes(v)&&!(t==='殖民地入口'&&v==='触手卷入'))continue;
    if(act2FullRouteSubjects[t]&&!act2FullRouteSubjects[t].test(line))continue;
    if(act2FullSideProof[t]&&!act2FullSideProof[t][v].test(line))continue;
    const target=(specific=act2FullNamed)=>specific.includes(n)&&line.includes(n);
    const saveOnce=(name,value)=>{if(!get(name)){set(name,value);return true;}return false;};
    const advance=(name,loc,chapter)=>{if(didPhase)return false;set('主线阶段',name);didPhase=true;if(loc){moved=true;place(loc,chapter);}return true;};
    if(didPhase&&['陵墓通路','冥界越界','艾琳命运','冥界撤离','屋顶决战','殖民地入口','米尔寇终战','耐色石','返塔','幕末出发','第三幕离境'].includes(t))continue;
    switch(t) {
      case '雷文斯畸变':
        if(deep()&&at('雷文斯小镇')&&target(act2FullThorm))saveOnce('畸变：'+n,v);
        break;
      case '雷文斯证据':
        if(deep()&&at('雷文斯小镇')&&target(act2FullKnownChecks))saveOnce('证据：'+n,v);
        break;
      case '鲁特琴':
        if(at('雷文斯小镇')&&/鲁特琴/.test(line))saveOnce(t,v);
        break;
      case '遗书':
        if((at('雷文斯小镇')||nearby(/月出(?:之)?塔|寝室/))&&/(?:亡妻遗书|梅洛迪亚|家族档案)/u.test(line))saveOnce(t,v);
        break;
      case '赛尼尔线索':
        if(!get('护门结果')&&/赛尼尔|奥利弗/u.test(line)&&(
          v==='唤醒阿尔特'&&get('鲁特琴')&&nearby(/终焉光芒|旅店/u)&&!mort('阿尔特·库拉')&&/阿尔特/.test(line)||
          v==='询问遗体'&&nearby(/终焉光芒|旅店/u)&&/阿尔特/.test(line)||
          v==='查阅信件'&&/(?:阿尔特|治疗院|湖畔)/.test(line)||
          v==='发现奥利弗'&&nearby(/雷文斯|奥利弗|阴郁小屋/)&&!mort('奥利弗')))
          saveOnce('赛尼尔线索',v);
        break;
      case '湖畔护门':
        if(get('赛尼尔线索')&&active('哈尔辛')&&nearby(/湖畔|旅店|传送门/)&&/哈尔辛|赛尼尔|传送门/u.test(line))
          saveOnce('护门结果',v);
        break;
      case '精魂合体':
        if(active('哈尔辛')&&get('护门结果')==='成功'&&/奥利弗/.test(line)&&
          (v==='合体'&&!mort('奥利弗')&&/赛尼尔/.test(line)||v==='奥利弗死亡')){
          if(saveOnce('精魂合体',v)&&v==='奥利弗死亡')set('NPC：奥利弗','阵亡');
        }
        break;
      case '塔内调查':
        if(get('月出行踪')==='塔内'&&!get('冥界入境')&&
          (v!=='发现陵墓线索'||/大陵墓|陵墓|巴尔萨泽/u.test(line))&&
          (v!=='接下差事'||!mort('泽瑞尔')&&/泽瑞尔/.test(line)))saveOnce('塔内：'+v,'已确认');
        break;
      case '陵墓通路':
        if(!stage()&&deep()&&(at('雷文斯小镇')||at('索姆大陵墓'))&&cleanPlayer&&act2FullChoose.test(player)&&
          /(?:机关|壁画|门|入口).{0,21}(?:开启|打开|洞开|解锁|打开了)|(?:进入|踏入|走进)(?:索姆)?大陵墓/u.test(line))
          advance('陵墓已通','索姆大陵墓');
        break;
      case '巴尔萨泽':
        if(reached('陵墓已通')&&!reached('已入殖民地')&&/巴尔萨泽/.test(line)&&saveOnce(t,v))set('NPC：巴尔萨泽','阵亡');
        break;
      case '尤格':
        if(reached('陵墓已通')&&!reached('已入殖民地')&&/尤格/.test(line)&&saveOnce(t,v)&&v==='已击杀')set('NPC：尤格','阵亡');
        break;
      case '暗夜之矛':
        if(reached('陵墓已通')&&!reached('屋顶已破')&&/暗夜之矛/.test(line))saveOnce(t,v);
        break;
      case '地牢在押':
        if(!get('冥界入境')&&get('月出行踪')==='塔内'&&target(act2FullPrisoners)&&!mort(n)&&
           !['在队','营地','玩家扮演'].includes(companion(n)?.位置)&&
           (n!=='明萨拉'||companion(n)&&!['阵亡','离队'].includes(companion(n).位置))) saveOnce('在押：'+n,v);
        break;
      case '地牢营救':
        if(!get('冥界入境')&&target(act2FullPrisoners)&&get('在押：'+n)==='已核实'&&!mort(n)&&
           (v!=='已脱险'||/(?:救|带|护送|撤离|逃|船|接应)/.test(player)&&
           (!/(?:小船|水路|暗河)/u.test(line)||/(?:登船|登上小船|驶离|靠岸|乘船|划船)/u.test(line)))){
          if(!get('救援：'+n)||get('救援：'+n)==='受控'&&v!=='受控'){set('救援：'+n,v);set('NPC：'+n,v==='死亡'?'阵亡':v==='已脱险'?'已获救':'受控');}
        }
        break;
      case '据点命运': {
        const priest=get('NPC：伊索贝尔');
        const inn=/终焉光芒|旅店/u.test(oldScene.当前地点??'');
        if(n==='伊索贝尔'&&target()&&!mort(n)){
          if(v==='已获救'&&inColony()&&priest==='被掳'&&/(?:救|放|解除|唤醒)/u.test(player)){
            set('NPC：伊索贝尔','已获救');
          }else if(inn&&v==='安全'&&!['被掳','已获救'].includes(priest)&&get('旅店屏障')!=='失守'){
            set('NPC：伊索贝尔','安全');
          }else if((inn||inColony()&&priest==='被掳')&&v==='死亡'){
            set('NPC：伊索贝尔','阵亡');set('旅店屏障','失守');
          }else if(inn&&v==='被掳'&&!['被掳','已获救'].includes(priest)){
            set('NPC：伊索贝尔','被掳');set('旅店屏障','失守');
          }
        }
        if(n==='终焉光芒旅店'&&v==='失守'&&/(?:屏障|结界)/.test(line)&&/(?:旅店|终焉光芒)/.test(line)&&inn)set('旅店屏障','失守');
        if(get('旅店屏障')==='失守'&&/(?:伊索贝尔|终焉光芒旅店|旅店)/u.test(line)&&['被掳','死亡','失守'].includes(v))
          saveOnce('旅店失守原因',v==='被掳'?'伊索贝尔被掳':v==='死亡'?'伊索贝尔阵亡':'结界崩溃');
        break;
      }
      case '据点目击':
        if(target()&&!mort(n)&&/终焉光芒|旅店/u.test(oldScene.当前地点??'')&&get('旅店屏障')!=='失守'&&
          link(n,'就在|坐在|倚在|正在|站在|走进|在旅店|来到旅店')&&/终焉光芒|旅店/u.test(line))saveOnce('旅店在场：'+n,v);
        break;
      case '人物命运':
        if(!target()||mort(n)||n==='伊索贝尔'||['艾琳','凯瑟里克·索姆','巴尔萨泽','尤格','奥利弗','米佐拉'].includes(n))break;
        if(n==='明萨拉'&&['已获救','在队','营地'].includes(v)&&get('救援：明萨拉')!=='已脱险')break;
        if(['在队','营地'].includes(v)&&reached('已返月出')&&['哈尔辛','贾希拉'].includes(n)&&get('幕末会谈：'+n)!=='接受同行')break;
        if(v==='阵亡'&&/(?:旅店|终焉光芒|暗影诅咒)/u.test(line)&&(!/终焉光芒|旅店/u.test(oldScene.当前地点??'')||
          (get('旅店在场：'+n)!=='已在旅店'&&companion(n)?.位置!=='在队')))break;
        if(['在队','营地'].includes(v)&&companion(n)&&!/(?:邀请|欢迎|答应|同意|接纳|让.{0,10}(?:加入|同行|回营)|收留|组队|编入|招募|加入队伍|一起去|带上)/u.test(player))break;
        if(['在队','营地'].includes(v)&&companion(n)?.位置==='玩家扮演')break;
        set('NPC：'+n,v);
        if(act2FullRes.test(v)&&companion(n)&&party[n])party[n]={...party[n],位置:v,...(v==='阵亡'&&{状态:'阵亡'})};
        break;
      case '同伴抉择':{
        if(!target()||!active(n))break;
        const spec={
          '影心':{'叛离莎尔':/拒绝莎尔|背叛莎尔|叛离莎尔|放弃莎尔/u,'黑暗法官':/黑暗法官/u,'决裂离队':/离队|决裂/u},
          '阿斯代伦':{'知晓飞升':/飞升仪式/u,'接受血脉交易':/接受|同意|咬|成交/u,'拒绝血脉交易':/拒绝|不咬|反对/u},
          '盖尔':{'王冠野心':/王冠.*(?:想要|夺取|据为己有)|(?:想要|夺取|据为己有).*王冠/u},
          '威尔':{'救父目标':/救父|营救.{0,8}(?:父亲|大公爵)/u},
          '卡菈克':{'引擎已修复':/(?:引擎.{0,12}(?:修好|修复完成)|完成.{0,8}修复)/u,'引擎失去修复':/修复.{0,15}(?:无望|失败|无从着手)/u},
          '莱埃泽尔':{'反抗维拉基斯':/反抗|背离|不再效忠/u,'仍忠诚':/仍.*(?:女王|维拉基斯)|继续效忠/u},
        };
        if(!spec[n]?.[v]?.test(line))break;
        if(n==='影心'&&(v==='叛离莎尔'&&get('艾琳命运')!=='获释'||v==='黑暗法官'&&get('艾琳命运')!=='被杀'))break;
        if(n==='卡菈克'&&v==='引擎已修复'&&(mort('戴摩')||act2FullNPCDeath.test(String(choices['戴摩与卡菈克引擎']??''))||!/(?:戴摩|地狱铁)/u.test(line)))break;
        const group=n==='阿斯代伦'&&v.includes('交易')?'血脉交易':'个人线';
        if(saveOnce('同伴：'+n+'：'+group,v)&&n==='影心'&&v==='决裂离队'&&party[n])party[n]={...party[n],位置:'离队'};
        break;
      }
      case '冥界越界':
        if(stage()==='陵墓已通'&&at('莎尔试炼')&&moveLine(act2FullRouteSubjects[t])){
          if(advance('冥界已入','堕影冥界')){
            set('冥界入境','已进入');
            for(const n of act2FullPrisoners)if(get('在押：'+n)==='已核实'&&!['已脱险','死亡'].includes(get('救援：'+n))&&!mort(n)){
              set('救援：'+n,'死亡');set('NPC：'+n,'阵亡');
            }
          }
        }
        break;
      case '灵魂枷锁传送印记':
        if(mort('巴尔萨泽')&&reached('陵墓已通')&&!reached('冥界已定')&&
          (at('索姆大陵墓')||at('莎尔试炼')||at('堕影冥界'))&&/巴尔萨泽/.test(line)&&
          link('灵魂枷锁传送印记','取得|拿到|到手|拾起|搜得|搜出|收起|取走'))saveOnce(t,v);
        break;
      case '艾琳命运':
        if(stage()==='冥界已入'&&at('堕影冥界')&&/(?:艾琳|暗夜之歌)/u.test(line)&&(
            v==='获释'&&/(?:解开|挣脱|斩断|解除|自由|获释|释放|挣开)/u.test(line)||
            v==='被杀'&&get('暗夜之矛')&&active('影心')&&/影心/.test(line)&&act2FullFatal.test(line)||
            v==='交出'&&!hostile()&&/(?:交出|交给|交予|移交|押送|献上|交付)/u.test(player)&&(
              !mort('巴尔萨泽')&&link('巴尔萨泽','接手|押走|带走|被押|交给|交予|接过')||
              mort('巴尔萨泽')&&get('灵魂枷锁传送印记')==='已取得'&&!mort('泽瑞尔')&&!/(?:离队|缺席|失踪|失散|离散|被俘|被囚|昏迷|失能|敌对|拒绝|不可用|无法接收)/u.test(get('NPC：泽瑞尔')??'')&&
              /祭坛/u.test(line)&&link('(?:灵魂枷锁传送印记|印记)','激活|启动|发动|点亮')&&link('泽瑞尔','接收|接管|接过|交给|交予')
            ))){
          if(advance('冥界已定')){
            set(t,v);set('NPC：艾琳',v==='被杀'?'阵亡':v==='交出'?'被俘':'获释');
            if(v==='被杀'){set('旅店屏障','失守');saveOnce('旅店失守原因','艾琳阵亡');}
          }
        }
        break;
      case '冥界撤离':
        if(stage()==='冥界已定'&&at('堕影冥界')&&cleanPlayer&&act2FullChoose.test(player)&&
           /(?:队伍|小队|你们?|主角|众人|一行人|我们).{0,24}(?:离开|返回|回到|上岸|踏出|走出)/u.test(line)&&
           /莎尔试炼|莎尔神殿|水池.{0,6}外/u.test(line)&&advance('已回试炼','莎尔试炼场'))set('冥界出境',v);
        break;
      case '攻塔路线':
        if(reached('已回试炼')&&!reached('已入殖民地')&&cleanPlayer&&/攻|塔|绕|潜|混入|发难/.test(player)&&
          (v==='竖琴手正攻'&&get('旅店屏障')==='有效'&&get('艾琳命运')==='获释'&&!isAbsent('贾希拉')&&/(?:竖琴手|贾希拉).{0,15}(?:攻|集结|突入)/u.test(line)||
           v==='提前肃清'&&get('塔内：削弱守军')&&/(?:清空|空虚|提前肃清|守军.{0,9}溃散)/u.test(line)||
           v==='侧翼绕顶'&&/(?:外墙|侧翼|破窗|攀援|藤蔓).{0,15}(?:屋顶|塔顶|绕过)/u.test(line)||
           v==='孤军潜袭'&&(get('旅店屏障')==='失守'||isAbsent('贾希拉')||get('艾琳命运')!=='获释'||!get('旅店屏障'))&&/(?:孤军|潜袭|绕后|伪装|没有援军)/u.test(line)||
           v==='教团内应'&&get('艾琳命运')==='交出'&&/(?:内应|真魂者|放行|引荐)/u.test(line)))saveOnce(t,v);
        break;
      case '屋顶决战':
        if(stage()==='已回试炼'&&at('月出之塔屋顶')&&
           v==='击退'&&get('艾琳命运')!=='交出'&&/(?:坠入|败退|击溃|击退|退入|卷走)/u.test(line)&&/屋顶|塔顶|裂口/u.test(line))
          advance('屋顶已破','月出之塔屋顶');
        break;
      case '凯瑟里克劝降':
        if(!get('遗书')||!/凯瑟里克|索姆/u.test(line))break;
        if(v==='已动摇'&&reached('已回试炼')&&!reached('已入殖民地')&&at('月出之塔屋顶')&&/(?:动摇|迟疑|痛悔)/u.test(line))saveOnce('屋顶动摇',v);
        if(v==='已劝降'&&inColony()&&!get('终战阶段')&&get('屋顶动摇')&&get('遗书')==='已阅读'&&get('艾琳命运')!=='交出'&&
          /(?:放下武器|主动投降|接受劝降|自我坠入|自行坠入|主动退入|主动坠入)/u.test(line)&&
          /(?:劝|遗书|梅洛迪亚|求饶|说服)/u.test(player)){
          set('殖民地劝降',v);set('终战阶段','米尔寇使徒');set('凯瑟里克人形','劝降跳过');
        }
        break;
      case '殖民地入口':
        if(v==='已进入'&&stage()==='屋顶已破'&&at('月出之塔屋顶')&&moveLine(act2FullRouteSubjects[t])&&
          advance('已入殖民地','夺心魔殖民地'))set('殖民地入场','屋顶追击');
        if(v!=='已进入'&&stage()==='已回试炼'&&get('艾琳命运')==='交出'&&hall()&&
          (v==='密道护送'&&!hostile()&&/(?:跟|前往|接受|随|进)/u.test(player)&&
            link('凯瑟里克','下令|授权|许可|命令|吩咐')&&/(?:神经密道|神经通道|神经秘道|神经升降)/u.test(line)&&
            link('(?:神经密道|神经通道|神经秘道|神经升降|殖民地)','护送|押送|带入|抵达|踏入|进入|穿过')||
           v==='触手卷入'&&link('(?:卷须|触手)','卷走|拖入|拽入|卷入|拽下|拖下')&&
            /殖民地|血肉裂口|血肉深渊/u.test(line))&&advance('已入殖民地','夺心魔殖民地'))set('殖民地入场',v);
        break;
      case '祭坛重缚':
        if(inColony()&&!get('终战阶段')&&get('艾琳命运')==='获释'&&!mort('艾琳')&&/祭坛|骨坛/u.test(line)&&
          link('艾琳','重缚|重新束缚|重新锁住|重新缚住|再度受缚|再次绑住|重新囚禁')&&saveOnce(t,v))set('NPC：艾琳','受缚');
        break;
      case '凯瑟里克人形':
        if(inColony()&&!get('终战阶段')&&!chained()&&get('艾琳命运')&&
          link('凯瑟里克','被击败|倒下|被击倒|倒地不起|坠入骨坛|坠入祭坛|被斩杀|被击杀')&&
          /攻击|进攻|对付|击败|出手|反击|交战|斩杀|围攻|刺|砍|法术|射/u.test(player)){
          set(t,v);set('终战阶段','米尔寇使徒');
        }
        break;
      case '摩尔遭掳':
        if(get('摩尔一幕存活')==='已经证实'&&/终焉光芒|旅店/.test(oldScene.当前地点??'')&&target(['摩尔'])&&
          link('摩尔','被掳|劫走|掳走|抓走')&&/亲眼|目击|目睹|看见/u.test(line))saveOnce('摩尔掳走',v);
        break;
      case '殖民地辨认':
        if(inColony()&&target(['摩尔'])&&/(?:亲眼|目睹|认出|看见|看清)/u.test(line)&&get('摩尔一幕存活')==='已经证实'&&get('摩尔掳走')==='已目击')saveOnce('殖民地：摩尔',v);
        // Older models may still emit this event for the duke. The same evidence gate applies.
        if(n!=='雷文加德')break;
        /* falls through */
      case '公爵遭遇': {
        if((!inColony()&&!(reached('已入殖民地')&&!reached('已返月出')&&/^(?:神经升降机|深渊核心|骨坛|三选民会晤|a2_colony_core)$/u.test(oldScene.当前地点??'')))||get('大公爵押送')||n&&!['雷文加德','大公爵','受控贵人'].includes(n))break;
        const core=/(?:神经升降机|深渊核心|骨坛|三选民会晤|a2_colony_core)/u.test(oldScene.当前地点??'')||/(?:神经升降机|深渊核心|骨坛|三选民会晤|三选民)/u.test(line);
        const sight=/(?:亲眼|目睹|看见|看清|认出|眼前|亲见|瞧见)/u.test(line);
        const person=/(?:雷文加德|大公爵|受控贵人|[老年中]+贵人|受控男子|受控俘虏|(?:衣着|衣袍|衣饰).{0,12}(?:华贵|显贵)|(?:华服|贵族|贵人|贵胄|俘虏|囚徒))/u.test(line);
        const escort=/(?:被押送|被押走|押送|押走|押进|押过|押着|被看押|被带走|被带入|被押离|傀儡般.{0,18}(?:走入|离去))/u.test(line);
        const puppet=/(?:受控|被控制|遭控制|被操控|目光呆滞|眼神空洞|失去自主|至上真神的.{0,12}意志|蝌蚪.{0,14}(?:操控|迫使|支配))/u.test(line);
        if(!core||!sight||!person||!escort||!puppet)break;
        const role=wyllIdentity(), firsthand=['原作起源','在队'].includes(role);
        set('大公爵押送','受控现身');set('公爵客观遭遇','受控现身');set('公爵目击','已目击');
        const doc=/(?:从|凭|辨认|认出|看清|确认|标明|证实|核实|刻有|写有)/u.test(line)&&/(?:印玺|家徽|徽记|信物|签印|姓名)/u.test(line)&&/(?:雷文加德|大公爵)/u.test(line);
        const recognized=firsthand||doc||get('雷文加德一幕线索')==='已经证实'&&/(?:雷文加德|大公爵)/u.test(line);
        set('公爵辨认',recognized?'已识别':'未识别');
        if(recognized)set('殖民地：雷文加德','已目击');
        if(firsthand){set('威尔公爵见证','亲眼见证');set('威尔见证身份',role);}
        break;
      }
      case '公爵见证': {
        if(get('公爵目击')!=='已目击'||!/(?:雷文加德|大公爵|威尔.{0,12}父亲)/u.test(line))break;
        if(v==='已识别'&&['雷文加德','大公爵'].includes(n)&&!reached('已抵官道')&&get('公爵辨认')==='未识别'){
          const comparison=/(?:认出|确认|辨认|辨识|证实|核实|对照|明确标明)/u.test(line);
          const sourced=get('雷文加德一幕线索')==='已经证实'||/(?:印玺|家徽|徽记|信物|署名|签印|亲认|本人证实|身份文书|雷文加德家纹)/u.test(line);
          if(comparison&&sourced){set('公爵辨认','已识别');set('殖民地：雷文加德','已目击');}
        }
        if(v==='已获转述'&&n==='威尔'&&wyllIdentity()==='营地'&&get('公爵辨认')==='已识别'&&!get('威尔公爵见证')&&
          stage()==='已返月出'&&(hall()||/营地/u.test(oldScene.当前地点??''))&&
          /(?:对威尔|向威尔|告诉威尔|和威尔|找威尔).{0,20}(?:说|转述|讲|谈|告知|告诉)|(?:转述|告知|告诉).{0,10}威尔/u.test(player)&&
          /(?:对|向)威尔.{0,10}(?:转述|讲明|告知|说起|讲述)|(?:转述|告诉|告知).{0,10}威尔/u.test(line)&&
          /(?:受控|被控制|押送|押走|带走|被操控)/u.test(line)){
          set('威尔公爵见证','战后获转述');set('威尔见证身份','营地');
        }
        break;
      }
      case '殖民地援救':
        if(!inColony()||!target(['赛夫洛','我们','米佐拉']))break;
        if(n==='我们'&&act2FullNPCDeath.test(String(previous['序章螺壳舰经历']??'').match(/我们.{0,14}(?:阵亡|被杀|死亡|已死)/u)?.[0]??''))break;
        if(n==='米佐拉'&&v==='协议已定'){
          if(get('殖民地：米佐拉')==='已释放'&&active('威尔'))saveOnce('威尔解约','半年协议');
        }else if(!mort(n)&& (n==='米佐拉'&&['已释放','已处决'].includes(v)||n!=='米佐拉'&&['已脱险','死亡'].includes(v))&&saveOnce('殖民地：'+n,v)){
          set('NPC：'+n,['死亡','已处决'].includes(v)?'阵亡':'已获救');
          if(n==='米佐拉'&&v==='已处决'&&active('威尔')&&party.威尔){
            set('威尔契约','反噬坠入阿弗纳斯');set('NPC：威尔','离队');party.威尔={...party.威尔,位置:'离队'};
          }
        }
        break;
      case '殖民地真相':
        if(inColony()&&/(?:三选民|戈塔什和奥林|戈塔什与奥林)/u.test(line)&&/主脑|耐色石/u.test(line))saveOnce(t,v);
        break;
      case '艾琳终局脱困':
        if(inColony()&&chained()&&!mort('艾琳')&&/艾琳/u.test(line)&&
          /(?:松开|解开|解除|斩断|挣脱|切断|破除).{0,16}(?:枷锁|锁链|束缚|禁锢|法阵|囚锁|牢笼)|(?:枷锁|锁链|束缚|禁锢|法阵|囚锁|牢笼).{0,12}(?:碎裂|被毁|解除|断开)/u.test(line)&&
          /(?:释放|脱困|脱身|挣脱|重获自由)/u.test(line)&&/(?:救|放|解开|斩断|解除|破除)/u.test(player)&&
          saveOnce(t,v))set('NPC：艾琳','获释');
        break;
      case '伊尔明斯特遗诏':
        if(!reached('已入殖民地')&&active('盖尔')&&/伊尔明斯特/u.test(line)&&/盖尔/u.test(line)&&
           /(?:密斯特拉|魔法女神).{0,19}(?:遗诏|命令|意旨|要求|神谕)/u.test(line)&&/(?:转达|传达|告知|交给|转述)/u.test(line))saveOnce(t,v);
        break;
      case '盖尔宝珠':
        if(inColony()&&active('盖尔')&&/盖尔/.test(line)&&/宝珠/.test(line))saveOnce(t,v);
        break;
      case '米尔寇终战':
        if(stage()!=='已入殖民地'||!inColony())break;
        if(v==='全灭'&&/(?:队伍|全队|众人).{0,14}(?:全灭|无一生还|尽数阵亡)/u.test(line)&&advance(v)){set('米尔寇结局','全灭');break;}
        if(v==='盖尔自爆'&&companion('盖尔')?.位置==='在队'&&get('殖民地真相')&&get('伊尔明斯特遗诏')==='已转达'&&
          /盖尔.*宝珠/.test(line)&&/(?:引爆|爆炸|自爆)/u.test(line)&&/(?:要求|让|同意|允许|支持).{0,15}(?:盖尔|自爆|引爆)/u.test(player)&&advance(v)){set('米尔寇结局','盖尔自爆');break;}
        if(v==='使徒已败'&&/(?:米尔寇使徒|死神使徒)/u.test(line)&&/(?:击败|击碎|陨落|被毁|被击碎|崩解|倒下)/u.test(line)&&
           get('终战阶段')==='米尔寇使徒'&&advance(v)){
          set('米尔寇结局',v);set('NPC：凯瑟里克·索姆','阵亡');set('终战阶段','使徒已败');
          if(chained()&&!mort('艾琳')){set('NPC：艾琳','获释');saveOnce('艾琳终局脱困','使徒战后脱困');}
        }
        break;
      case '耐色石':
        if(stage()==='使徒已败'&&inColony()&&/(?:拿到|拿起|拾起|取得|取走|收入|带走|接过|耐色石.{0,10}到手)/u.test(line)&&advance('已获耐色石'))
          set('耐色石',v);
        break;
      case '返塔':
        if(stage()==='已获耐色石'&&inColony()&&/(?:传送门|传送裂口)/u.test(line)&&moveLine(act2FullRouteSubjects[t])&&advance('已返月出','月出之塔·战后大厅')){
          set('幕末','已收束');set('月出行踪','塔内');
        }
        break;
      case '幕末会谈':
        if(stage()!=='已返月出'||!hall()||!target(['艾琳','伊索贝尔','贾希拉','哈尔辛'])||mort(n))break;
        if(v==='已会面'&&link(n,'见到|见面|交谈|谈起|会面|来见|碰面|走来|开口')&&
          (n!=='伊索贝尔'||['安全','已获救'].includes(get('NPC：伊索贝尔')))){
          saveOnce('幕末见证：'+n,v);
        }
        if(v==='已重逢'&&n==='艾琳'&&get('NPC：艾琳')==='获释'&&!mort('伊索贝尔')&&
          get('NPC：伊索贝尔')!=='被掳'&&/伊索贝尔/u.test(line)&&/(?:重逢|相认|相拥)/u.test(line)){
          saveOnce('幕末重逢','已确认');
          saveOnce('幕末见证：艾琳','已会面');saveOnce('幕末见证：伊索贝尔','已会面');
          if(!get('NPC：伊索贝尔'))set('NPC：伊索贝尔','安全');
        }
        if(v==='致歉获接纳'&&n==='艾琳'&&get('艾琳命运')==='交出'&&get('NPC：艾琳')==='获释'&&
          /(?:道歉|致歉|对不起|原谅)/u.test(player)&&link(n,'接受道歉|接纳|原谅|愿意交谈'))set('幕末会谈：'+n,v);
        if(v==='接受同行'&&get('幕末见证：'+n)==='已会面'&&/邀请|同行|回营|加入|招募|我.{0,4}(?:同意|接受|答应)/u.test(player)&&link(n,'同意|接受|愿意|答应|提出.{0,8}(?:同行|加入)')&&
          (n!=='艾琳'||get('艾琳命运')!=='交出'||get('幕末会谈：艾琳')==='致歉获接纳')&&
          (n!=='哈尔辛'||get('精魂合体')==='合体'&&!isAbsent(n))&&
          (n!=='贾希拉'||!/(?:敌对|失散|离队|拒绝)/u.test(get('NPC：贾希拉')??''))&&
          (n!=='艾琳'||get('NPC：艾琳')==='获释'&&(mort('伊索贝尔')||get('幕末重逢')==='已确认'))&&
          (n!=='伊索贝尔'||['安全','已获救'].includes(get('NPC：伊索贝尔')))){
          set('幕末会谈：'+n,v);
          if(['艾琳','伊索贝尔'].includes(n)&&get('幕末会谈：艾琳')==='接受同行'&&
             (mort('伊索贝尔')||get('幕末重逢')==='已确认'&&get('幕末会谈：伊索贝尔')==='接受同行')){
            set('幕末随行：艾琳','营地');
            if(!mort('伊索贝尔'))set('幕末随行：伊索贝尔','营地');
          }
          if(['哈尔辛','贾希拉'].includes(n)&&party[n]&&party[n].位置!=='玩家扮演'){
            party[n]={...party[n],位置:'在队'};set('NPC：'+n,'在队');set('幕末随行：'+n,'在队');
          }
        }
        break;
      case '幕末出发':
        if(stage()==='已返月出'&&at('月出之塔·战后大厅')&&moveLine(act2FullRouteSubjects[t])&&
          advance('已抵官道','博德之门官道'))set('幕末出发',v);
        break;
      case '第三幕离境':
        if(stage()==='已抵官道'&&get('耐色石')==='已取得'&&get('幕末')==='已收束'&&
          at('博德之门官道')&&moveLine(act2FullRouteSubjects[t])&&
          /(?:越过|穿过|踏出|离开|真正抵达).{0,20}(?:边界|幽影|诅咒之地|利文顿|龙息路口)/u.test(line)&&
          advance('第三幕已接续','利文顿前哨营地','第三幕')){
          const curse=get('精魂合体')==='合体'&&get('米尔寇结局')==='使徒已败'?'已解除':'未解除';
          set('诅咒结局',curse);set('交接','已完成');set('月出行踪','已撤离');
          choices['第三幕·第二幕交接']='已完成';
          choices['第三幕·第二幕耐色石']=get('耐色石');
          choices['第三幕·第二幕诅咒']=curse;
          if((curse==='未解除'||get('幕末随行：哈尔辛')!=='在队')&&active('哈尔辛')&&party.哈尔辛){
            party.哈尔辛={...party.哈尔辛,位置:'离队'};set('NPC：哈尔辛',curse==='未解除'?'留守':'未确认同行');
          }
        }
        break;
    }
    if(act2FullTerminal.has(stage()))break;
  }
  // Protect source task terminals and never infer the completion of skipped plot branches.
  for(const [name,task] of Object.entries(priorTask.活跃任务??{})){
    if(['已完成','失败'].includes(task?.状态))tasks[name]=task;
  }
  if(!moved && (scene.章节!=='第二幕'||
    at('夺心魔殖民地')&&!reached('已返月出')&&!act2FullLoc['夺心魔殖民地'].test(scene.当前地点??'')||
    at('堕影冥界')&&!get('冥界出境')&&!act2FullLoc['堕影冥界'].test(scene.当前地点??'')||
    act2FullLoc['利文顿前哨营地'].test(scene.当前地点??'')||
    act2FullLoc['博德之门官道'].test(scene.当前地点??'')&&!reached('已返月出')||
    act2FullLoc['月出之塔·战后大厅'].test(scene.当前地点??'')&&!reached('已返月出')||
    act2FullLoc['夺心魔殖民地'].test(scene.当前地点??'')&&!reached('已入殖民地')||
    act2FullLoc['月出之塔屋顶'].test(scene.当前地点??'')&&!reached('已回试炼')||
    act2FullLoc['堕影冥界'].test(scene.当前地点??'')&&!reached('冥界已入')||
    act2FullLoc['莎尔试炼'].test(scene.当前地点??'')&&rank()<0||
    (act2FullLoc['索姆大陵墓'].test(scene.当前地点??'')||act2FullLoc['雷文斯小镇'].test(scene.当前地点??''))&&
      !deep()&&oldScene.当前地点!==scene.当前地点)){
    blockScene();
  }
  return out();
}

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

const sceneClockUpdateRule = '【具体时间】正文时间变才用add /世界与场景/具体时间 {"日期":"","钟点":"HH:mm","原文":""}。日期据正文，钟点24小时制，照录外部原文；晨曦四刻等未定义时刻，钟点留空。跨日按日数累加经过天数，同填已知新日期。时间段可独记；普通对话不自动加时。';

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

const temporaryAllyUpdateRule = '【临时友方】正文明确已同行才记，提及,获救,请求同行,临时助战均不算。/冒险事件 {"类型":"临时友方","事件":"us_1","姓名":"我们","状态":"随行","备注":"噬脑怪","依据":"「我们」跟上你"}。编号唯一，依据直摘本轮正文动作；据实记离队,死亡,失散,重逢归队。不占正式名额；参战时当前遭遇记同名友军及已有数值。';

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

configureRaceCatalog(ctx.rules.raceCatalog ?? []);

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

let act1MapPlaces = {};
let act1MapRoutes = {};
let act1MapLayers = {};

function configureAct1Map(copy) {
  act1MapLayers = Object.fromEntries(copy.layers.map(layer => [layer.id,layer]));
  act1MapPlaces = Object.fromEntries(copy.nodes.map(node => [node.id,node]));
  act1MapRoutes = Object.fromEntries(copy.nodes.flatMap(node =>
    node.neighbors.filter(edge => edge.needs === "act2-cross" || edge.needs === "story-third" || act1MapLayers[node.layer].act === act1MapLayers[act1MapPlaces[edge.to].layer].act)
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

const act2Stages = ['陵墓已通','冥界已入','冥界已定','已回试炼','屋顶已破','已入殖民地','使徒已败','已获耐色石','已返月出','已抵官道','第三幕已接续'];
function a2StageIndex(c) { return act2Stages.indexOf(c['第二幕·主线阶段']); }
function act2StoryRoute(route) {return typeof route?.needs === 'string' && route.needs.startsWith('story-');}
function act2RouteAvailable(state,route) {
  const c=state.任务与剧情标记?.关键抉择 ?? {};
  const stage=a2StageIndex(c);
  const atLeast=name=>stage>=act2Stages.indexOf(name);
  const hasDeep=["月亮提灯","精魂祝福"].includes(c["第二幕·深影防护"]);
  if(route.needs==="act2-cross" || act2StoryRoute(route)) return false;
  if(route.needs==="deep") return hasDeep;
  if(route.needs==="tower") return c["第二幕·月出行踪"]==="塔内" &&
    (route.to!=='a2_dungeon' || !atLeast('冥界已入'));
  if(route.needs==="boat") return stage<1;
  if(route.needs==="shore") return c["第二幕·旅店屏障"]==="有效" || hasDeep || c["第二幕·浅影照明"]==="有效" || c["第二幕·浅影祝福"]==="有效";
  if(route.needs==="trial") return atLeast('陵墓已通') && !atLeast('冥界已入') || atLeast('已回试炼');
  if(route.needs==="trial-return") return stage<1 || atLeast('已回试炼');
  if(route.needs==="assault") return stage>=3 && !atLeast('已入殖民地');
  if(route.needs==="roof-return") return stage>=3 && stage<=4;
  if(route.needs==="post-return") return atLeast('已抵官道');
  return true;
}
function mapTravelChoices(state) {
  const map = campaignMap(state);
  return Object.entries(act1MapRoutes).flatMap(([id,route]) => {
    if (route.from !== map.current || !map.地点[route.to]) return [];
    const availability = !act2RouteAvailable(state,route) ? "封锁" : map.路线[id] ?? "未确认";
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
const mapMovement = /走|前往|上路|前进|出发|踏|穿|跨|登|爬|进|向|跟上|抵达|移动|攀|探索|折返|退回|回到|返回|返塔/u;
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
  return clauses.some(line=>disclosedPlaceName(node,line) &&
    (node.layer==='act2_shadow' ? (mapArrival.test(line)||/走进|走入|跨入/u.test(line)) && act2Acted(line) : mapArrival.test(line)) &&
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
    if (!route || !map.地点[route.from] || !map.地点[route.to] || route.needs === "act2-cross" || act2StoryRoute(route) ||
        act1MapLayers[act1MapPlaces[route.from].layer].act !== state.世界与场景.章节 ||
        event.通行 === "可通行" && !act2RouteAvailable(state,route)) return state;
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

configureAct1Map({"schemaVersion":1,"layers":[{"id":"prologue","title":"序章 · 燃烧的螺壳舰","shortTitle":"螺壳舰","subtitle":"阿弗纳斯上空突围动线","act":"序章"},{"id":"act1_surface","title":"第一幕 · 剑湾地表","shortTitle":"剑湾地表","subtitle":"荒野、林地、商道与山隘","act":"第一幕"},{"id":"act1_underdark","title":"第一幕 · 幽暗地域","shortTitle":"幽暗地域","subtitle":"地底菌林、黑檀湖与古熔炉","act":"第一幕"},{"id":"act2_shadow","title":"第二幕 · 幽影诅咒之地","shortTitle":"幽影诅咒之地","subtitle":"两处入口、终焉光芒与月出之塔","act":"第二幕"},{"id":"act3_rivington","title":"第三幕 · 利文顿","shortTitle":"利文顿","subtitle":"第三幕交接记录","act":"第三幕"}],"nodes":[{"id":"pro_pod","layer":"prologue","name":"夺心魔孵化舱","worldbookId":"WB-LOC-PROLOGUE","aliases":["夺心魔孵化舱","孵化舱","阿弗纳斯·燃烧的螺壳舰"],"x":16,"y":64,"neighbors":[{"to":"pro_balcony","travelTime":"片刻攀行","crossLayer":false,"openCondition":"挣脱孵化舱苏醒后即可沿舱壁坡道登上高台。"}],"heardHint":"船体剧烈震颤，焦烟与暗紫微光从破裂的肉质舱壁间不断涌入。","visitedSummary":"布满紫色脉络的破损舱室，你刚刚从中挣脱跌落。","travelAction":"我折返查看夺心魔孵化舱四周，确认是否还有遗漏的物品或脱险线索。"},{"id":"pro_balcony","layer":"prologue","name":"孵化舱高台","worldbookId":"WB-LOC-PROLOGUE","aliases":["孵化舱高台","孵化舱上层高台","手术高台","螺壳舰高台"],"x":38,"y":36,"neighbors":[{"to":"pro_pod","travelTime":"片刻下行","crossLayer":false,"openCondition":"沿坡道原路返回孵化舱底层。"},{"to":"pro_deck","travelTime":"急行片刻","crossLayer":false,"openCondition":"穿过高台尽头撕裂的舱门即可踏上外舷甲板。"}],"heardHint":"上方血肉斜坡通往一处高台，隐约传来细碎而奇异的震动与低语。","visitedSummary":"俯瞰孵化舱的血肉手术台，尽头豁口直通翻涌烈焰的船外。","travelAction":"我沿着倾斜的肉质坡道登上孵化舱高台，先留神查看高台上的动静。"},{"id":"pro_deck","layer":"prologue","name":"螺壳舰外舷甲板","worldbookId":"WB-LOC-PROLOGUE","aliases":["螺壳舰外舷甲板","外舷甲板","外甲板","船体外甲板"],"x":62,"y":58,"neighbors":[{"to":"pro_balcony","travelTime":"急行片刻","crossLayer":false,"openCondition":"退回高台内舱。"},{"to":"pro_helm","travelTime":"急行片刻","crossLayer":false,"openCondition":"摆脱或击退外甲板魔鬼阻截后，穿过前舱破口即可冲向主舱与舵室。"}],"heardHint":"热浪与硫磺气息从前方破口倒灌而来，烈焰映红了整片天穹。","visitedSummary":"在炼狱火海上空疾坠的外露骨甲，飞龙烈焰与登船魔鬼随时逼近。","travelAction":"我压低身形穿过破口踏上螺壳舰外舷甲板，一边戒备空中烈焰一边寻找前舱通道。"},{"id":"pro_helm","layer":"prologue","name":"螺壳舰主舱与舵室","worldbookId":"WB-LOC-PROLOGUE","aliases":["螺壳舰主舱与舵室","主舱","控制室","舵室","螺壳舰舵室","神经应答器"],"x":84,"y":34,"neighbors":[{"to":"pro_deck","travelTime":"急行片刻","crossLayer":false,"openCondition":"可暂退外甲板重整。"},{"to":"a1_beach","travelTime":"位面跃迁坠毁（单向切入第一幕）","crossLayer":true,"oneWay":true,"openCondition":"仅在舵室成功接通神经应答器并完成坠毁结算后单向切入剑湾海滩，不可逆向返回序章。"}],"heardHint":"船首方向传来激烈的金铁交鸣与异界低喝，飞船的操控中枢就在前头。","visitedSummary":"通往船首中枢的主舱与舵室，接通神经应答器是逃离炼狱的唯一生路。","travelAction":"我趁势穿过主舱直奔螺壳舰舵室，先看清舱内战局与神经应答器的位置。"},{"id":"a1_beach","layer":"act1_surface","name":"螺壳舰坠毁海滩","worldbookId":"WB-LOC-A1-CRASH","aliases":["荒野·螺壳舰坠毁海滩","螺壳舰坠毁海滩","残骸南侧浅滩","残骸北侧坡道","坠毁海滩","坠毁海滩外围","悬崖路标石","螺壳舰残骸","荒野海滩"],"x":82,"y":84,"neighbors":[{"to":"a1_crypt","travelTime":"约一刻钟步行","crossLayer":false,"openCondition":"沿东侧海岸礁石小路即可抵达古老礼拜堂外墙。"},{"to":"a1_grove","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"向北越过残骸北坡与林间小径，沿大道前行即抵林地门前。"}],"heardHint":"海岸线南侧冒起冲天黑烟，扭曲的异界飞船残骸半埋在浅滩与碎岩之间。","visitedSummary":"螺壳舰坠毁后的焦黑浅滩与北侧荒野林道，散落着幸存者足迹与异界碎片。","travelAction":"我沿着海岸坡道返回螺壳舰坠毁海滩一带，留意沿途残骸与未探明的岔路。"},{"id":"a1_crypt","layer":"act1_surface","name":"阴暗墓穴与古老礼拜堂","worldbookId":"WB-LOC-A1-CRASH","aliases":["阴暗墓穴与古老礼拜堂","阴暗墓穴","古老礼拜堂","礼拜堂遗迹","荒废礼拜堂"],"x":88,"y":60,"neighbors":[{"to":"a1_beach","travelTime":"约一刻钟步行","crossLayer":false,"openCondition":"沿礁石海岸返回浅滩。"},{"to":"a1_grove","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"从礼拜堂北侧土路折入林道即可前往翠绿林地。"}],"heardHint":"海滩东侧悬崖下藏着一座爬满藤蔓的古老石门与破败礼拜堂，隐约有人声晃动。","visitedSummary":"海崖边的风化古礼拜堂与深邃石棺墓穴，常有拾荒盗墓者出没。","travelAction":"我沿东侧礁石小路前往阴暗墓穴与古老礼拜堂，先观察石门与外墙周遭的动静。"},{"id":"a1_grove","layer":"act1_surface","name":"翠绿林地","worldbookId":"WB-LOC-A1-GROVE","aliases":["翠绿林地","荒野·翠绿林地外围营地","林间河畔营火旁","翠绿林地外围","翠绿林地门前","林地大门外","德鲁伊内殿","提夫林营地","西凡纳斯林地"],"x":68,"y":56,"neighbors":[{"to":"a1_beach","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿南侧林道返回坠毁海滩。"},{"to":"a1_crypt","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿东南林间土路前往古老礼拜堂。"},{"to":"a1_village","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"出林地石门沿西行大道跨过溪桥即可抵达村口（途径林间溪洞）。"},{"to":"a1_risen_road","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"由林地北侧林坡绕经河谷涉水可通往晋升之路。"}],"heardHint":"北面山谷中坐落着德鲁伊守望的翠绿林地，眼下挤满了南下避难的提夫林与紧张对峙的哨卫。","visitedSummary":"被高大石门护住的山谷庇护所，内设提夫林难民营地与德鲁伊圣坛内殿。","travelAction":"我收拾行装启程前往翠绿林地，临近石门前先留意周边哨卫与难民动向。"},{"id":"a1_village","layer":"act1_surface","name":"染疫村落","worldbookId":"WB-LOC-A1-GROVE","aliases":["染疫村落","荒野·染疫村落","染疫村落外围","染疫村落安全处","染疫村落外围营地","风车","铁匠地下室","药剂师地下室","低语深渊","染疫村落水井"],"x":48,"y":58,"neighbors":[{"to":"a1_grove","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿东侧石桥大道返回翠绿林地。"},{"to":"a1_swamp","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿村落南侧碎石荒坡下行即入湿地边缘。"},{"to":"a1_goblin","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"穿过村西破损石拱门，沿官道过桥即抵营地外哨。"},{"to":"a1_risen_road","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"向北跃过断桥裂隙或绕溪涉水可登上晋升之路。"},{"to":"ud_selune","travelTime":"跨层下行（低语深渊直降）","crossLayer":true,"openCondition":"须先下入村中水井穿过蜘蛛洞穴，并借助羽落术或安全缓降手段方可活着直降幽暗地域。"}],"heardHint":"林地以西的旧村落早已残破荒废，近来常有成群地精在残垣与风车间游荡埋伏。","visitedSummary":"荒废破败的石砌旧村，包含高耸风车、铁匠铺与药房地下室，村中水井深不见底。","travelAction":"我启程前往染疫村落，进村前先在断墙外围观察屋顶与街口的埋伏。"},{"id":"a1_swamp","layer":"act1_surface","name":"日光湿地与河边茶室","worldbookId":"WB-LOC-A1-SIDES","aliases":["日光湿地与河边茶室","日光湿地","日照湿地","河边茶室","茶室","埃赛尔婶婶茶室","埃塞尔婶婶茶室","沼泽茶室","腐败沼泽"],"x":46,"y":84,"neighbors":[{"to":"a1_village","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿北侧缓坡返回染疫村落。"},{"to":"a1_goblin","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"沿湿地西北泥泞小径绕行荒原通往地精营地外围。"},{"to":"ud_selune","travelTime":"跨层传送（地下蘑菇环）","crossLayer":true,"openCondition":"须深入茶室后方暗道并找到、打通隐藏的地下蘑菇传送环。"}],"heardHint":"村落南边有一片阳光温柔得略显怪异的湿地水洼，据说岸边住着一位自称会配偏方的老妇人。","visitedSummary":"表象宁静却暗藏瘴气与陷阱的南部湿地，水畔木屋与沼泽深处藏着不止一桩秘辛。","travelAction":"我沿村南小坡前往日光湿地与河边茶室，一路留神脚下泥沼与四周异样。"},{"id":"a1_goblin","layer":"act1_surface","name":"地精营地与破碎圣所","worldbookId":"WB-LOC-A1-GROVE","aliases":["地精营地与破碎圣所","地精营地","荒野·地精营地","地精营地外围","地精营地外院","破碎圣所","破碎圣所商路","地精兽栏"],"x":22,"y":66,"neighbors":[{"to":"a1_village","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿东侧官道返回染疫村落。"},{"to":"a1_swamp","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"绕经东南荒草坡前往日光湿地。"},{"to":"a1_patrol","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"沿西侧崖下荒路北上接近高架桥路口。"},{"to":"a1_pass","travelTime":"约一个时段山路（边界预警）","crossLayer":false,"openCondition":"可经营地西北峡口直入山地隘口；跨入前须先结清仍为未决的林地与渥金火场局势。"},{"to":"ud_selune","travelTime":"跨层下行（圣所暗道）","crossLayer":true,"openCondition":"须进入破碎圣所深处密室，解开地板月盘机关或强行破锁方可下行至塞伦涅哨站。"}],"heardHint":"西面废墟神殿已被大群地精改作营盘，旗帜下汇聚着崇拜神秘「至上真神」的劫掠者。","visitedSummary":"喧嚣混乱的地精外院与破损神殿内厅，三方领袖与战鼓哨位盘踞其间。","travelAction":"我启程前往地精营地与破碎圣所，在桥头哨卡外先停步探查守卫与地形。"},{"id":"a1_risen_road","layer":"act1_surface","name":"晋升之路","worldbookId":"WB-LOC-A1-GROVE","aliases":["晋升之路","荒野·晋升之路","晋升之路溪畔","晋升之路安全营地","晋升之路散塔林接头处","晋升之路豺狼人伏击洞穴","溪畔","收费站"],"x":58,"y":32,"neighbors":[{"to":"a1_village","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"向南折返跨溪回到染疫村落。"},{"to":"a1_grove","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"沿东南溪谷小径返回翠绿林地外围。"},{"to":"a1_waukeen","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿北岸商道向西上坡即达旅店外围。"}],"heardHint":"北面的剑湾主商道近来极不安生，有逃散商旅传言溪畔与山坡洞穴附近屡遭豺狼人伏击。","visitedSummary":"贯通南北的剑湾碎石商道，串联起湍急溪畔、旧收费站与崖边伏击洞窟。","travelAction":"我启程前往晋升之路，沿河谷商道前行时先留意高坡与车辙旁的埋伏迹象。"},{"id":"a1_waukeen","layer":"act1_surface","name":"渥金的休眠地","worldbookId":"WB-LOC-A1-SIDES","aliases":["渥金的休眠地","沃金休眠地","渥金火场","沃金火场","渥金火场外","渥金的休眠地外围","渥金的休眠地地下库","散塔林藏身处","散塔林会藏身处","散塔林暗库","布雷姆摊位"],"x":38,"y":22,"neighbors":[{"to":"a1_risen_road","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿商道向东退回晋升之路。"},{"to":"a1_patrol","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"顺商道继续向西行进即望见高架石桥。"},{"to":"ud_selune","travelTime":"跨层下行（地下货梯）","crossLayer":true,"openCondition":"须先进入马厩地下的散塔林藏身处，识破幻象石墙并解锁隐藏货梯方可下行。"}],"heardHint":"晋升之路西端有一座商旅常歇脚的驿站旅店，远远望去北面天际似乎飘着不寻常的浓烟。","visitedSummary":"剑湾商路上的石木驿站与马厩庭院，其地下深处另藏着隐蔽的走私暗库。","travelAction":"我沿商道西行前往渥金的休眠地，临近旅店庭院前先看清现场状况与退路。"},{"id":"a1_patrol","layer":"act1_surface","name":"西侧路口与吉斯洋基巡逻点","worldbookId":"WB-LOC-A1-CRECHE","aliases":["西侧路口与吉斯洋基巡逻点","西侧路口","吉斯洋基巡逻点","山隘高架桥","隘口哨桥"],"x":18,"y":36,"neighbors":[{"to":"a1_waukeen","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿东侧商道返回渥金的休眠地。"},{"to":"a1_goblin","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"沿南侧荒原土路前往地精营地外围。"},{"to":"a1_pass","travelTime":"约一个时段山路（边界预警）","crossLayer":false,"openCondition":"通过或绕开高架石桥巡逻队即可进入山地隘口；跨入前须结清仍为未决的林地与渥金火场局势。"}],"heardHint":"渥金以西的高架断桥附近有人目击披挂奇异星界甲胄的战士出没，盘查来往行人。","visitedSummary":"扼守西行山道入口的残破石桥路口，桥下地势开阔、极易暴露在视野之下。","travelAction":"我启程前往西侧路口与吉斯洋基巡逻点，靠近高架桥前先寻高处遮挡观察敌情。"},{"id":"a1_pass","layer":"act1_surface","name":"山地隘口与瑰晨修道院","worldbookId":"WB-LOC-A1-CRECHE","aliases":["山地隘口与瑰晨修道院","山地隘口","山隘","山地隘口安全营地","瑰晨修道院","瑰晨修道院外围","养育间外围","伊雷珂养育间","养育间","伊雷珂","伊莱克"],"x":14,"y":14,"actExitBoundary":"实际越过山路边界后抵达。","neighbors":[{"to":"a1_patrol","travelTime":"约一个时段山路","crossLayer":false,"openCondition":"可随时沿东侧山道折返剑湾荒野继续清完第一幕未尽支线。"},{"to":"a1_goblin","travelTime":"约一个时段山路","crossLayer":false,"openCondition":"可经东南峡道折返地精营地外围。"},{"to":"a2_pass_entry","travelTime":"越过山隘","crossLayer":true,"openCondition":"实际越过山路边界后抵达。","needs":"act2-cross"}],"heardHint":"翻过西侧高岭是一条陡峭荒凉的山路，传闻山崖尽头矗立着一座早已倾颓的古老修道院。","visitedSummary":"寒风呼啸的高山峡道与残破的瑰晨修道院建筑群，地底隐约延展着神秘据点，西侧山路直抵第一章出口边界。","travelAction":"我踏上西行山路前往山地隘口与瑰晨修道院，沿途警惕山坡伏击并先勘察修道院外围。"},{"id":"ud_selune","layer":"act1_underdark","name":"塞伦涅哨站与幽暗地域入口","worldbookId":"WB-LOC-A1-DEEP","aliases":["塞伦涅哨站与幽暗地域入口","塞伦涅信徒哨站","塞伦涅哨站","幽暗地域入口","幽暗地域"],"x":24,"y":26,"neighbors":[{"to":"a1_goblin","travelTime":"跨层返回（圣所暗道）","crossLayer":true,"openCondition":"仅当已打通破碎圣所密道时可原路折返地表。"},{"to":"a1_waukeen","travelTime":"跨层返回（散塔林货梯）","crossLayer":true,"openCondition":"仅当已解锁散塔林藏身处隐藏货梯时可乘梯返上地表。"},{"to":"a1_swamp","travelTime":"跨层返回（蘑菇传送环）","crossLayer":true,"openCondition":"仅当已开启茶室地下蘑菇环时可由此折返地表。"},{"to":"ud_myconid","travelTime":"约半个时段穿行","crossLayer":false,"openCondition":"穿过哨站石门北行，穿行发光菌林并规避沿途地底凶兽即可抵达。"},{"to":"ud_tower_lake","travelTime":"约一个时段穿行","crossLayer":false,"openCondition":"沿南侧幽暗岩径与悬崖斜坡下行可通往湖岸与高塔外围。"}],"heardHint":"地表之下隐藏着幽深的地底石廊与废弃的月神旧哨站，是通往幽暗地域的入口之一。","visitedSummary":"残存月光结界的古老塞伦涅哨站，石门之外便是荧光菌丛与凶险莫测的地底世界。","travelAction":"我动身前往塞伦涅哨站与幽暗地域入口，沿途留心石门守望雕像与四周暗影。"},{"id":"ud_myconid","layer":"act1_underdark","name":"蕈人栖息地","worldbookId":"WB-LOC-A1-DEEP","aliases":["蕈人栖息地","幽暗地域·蕈人栖息地","蕈人村落","孢子栖息地"],"x":68,"y":24,"neighbors":[{"to":"ud_selune","travelTime":"约半个时段穿行","crossLayer":false,"openCondition":"沿南侧菌林小径返回塞伦涅哨站。"},{"to":"ud_tower_lake","travelTime":"约半个时段穿行","crossLayer":false,"openCondition":"沿西南岩阶下行通往幽暗地域湖岸与奥法高塔方向。"}],"heardHint":"据说幽暗地域北侧荧光巨菇林深处有一座相对安宁的蕈人聚落，可供过客歇脚交易。","visitedSummary":"发光巨菇环抱的地下避风港，蕈人族群与零星学者行商在此往来。","travelAction":"我绕开躁动的野生菌群启程前往蕈人栖息地，靠近哨岗时保持平和姿态。"},{"id":"ud_tower_lake","layer":"act1_underdark","name":"奥术塔与幽暗地域湖岸","worldbookId":"WB-LOC-A1-DEEP","aliases":["奥术塔与幽暗地域湖岸","奥术塔","奥法高塔","幽暗地域湖岸","黑檀湖","黑檀湖渡口","衰败村落"],"x":34,"y":74,"neighbors":[{"to":"ud_selune","travelTime":"约一个时段穿行","crossLayer":false,"openCondition":"沿北侧岩径返回塞伦涅哨站。"},{"to":"ud_myconid","travelTime":"约半个时段穿行","crossLayer":false,"openCondition":"沿东北菌林高坡返回蕈人栖息地。"},{"to":"ud_grymforge","travelTime":"乘船横渡黑檀湖","crossLayer":false,"openCondition":"须先处理或说服湖岸渡口守卫并登上渡船，方可横渡漆黑暗湖抵达对岸。"}],"heardHint":"幽暗地域南侧濒临漆黑的地下湖泊，湖岸残村停泊着渡船，远方峭壁上矗立着一座被法阵封锁的废塔。","visitedSummary":"静谧凶险的黑檀湖岸渡口与西南峭壁上的废弃奥法高塔，水路可通往地底更深处。","travelAction":"我启程前往奥术塔与幽暗地域湖岸，先在遮蔽处观察渡口哨位与高塔外围法阵。"},{"id":"ud_grymforge","layer":"act1_underdark","name":"复仇之炉与精金熔炉","worldbookId":"WB-LOC-A1-DEEP","aliases":["复仇之炉与精金熔炉","复仇之炉","精金熔炉","精金铸炉","复仇之炉码头","复仇之炉升降机"],"x":78,"y":72,"actExitBoundary":"队伍乘升降机实际抵达地面后进入第二幕。","neighbors":[{"to":"ud_tower_lake","travelTime":"乘船返航黑檀湖岸","crossLayer":false,"openCondition":"可随时乘渡船返回幽暗地域湖岸继续探索第一幕。"},{"to":"a2_ud_entry","travelTime":"搭乘复仇之炉升降机","crossLayer":true,"openCondition":"队伍乘升降机实际抵达地面后进入第二幕。","needs":"act2-cross"}],"heardHint":"黑檀湖彼岸盘踞着一座古旧阴沉的地下石堡废墟，传闻灰矮人正强迫奴工在塌方深处挖掘。","visitedSummary":"灰矮人驻守的黑曜石古堡遗址与沉睡着熔岩锻炉的精金工坊，升降机直抵第一章出口边界。","travelAction":"我整理行装前往复仇之炉与精金熔炉，靠岸与深入回廊前先留意灰矮人守卫与地形。"},{"id":"a2_pass_entry","layer":"act2_shadow","name":"幽影诅咒之地·山隘入口","worldbookId":"WB-LOC-A2-SHADOW","aliases":["幽影诅咒之地·山隘入口","影诅之地·山隘入口","山隘入口","幽影诅咒之地山隘入口"],"x":82,"y":34,"neighbors":[{"to":"a2_inn","travelTime":"沿浅影小径","crossLayer":false,"openCondition":"照明或浅影祝福可帮助穿过浅影。","needs":"shallow"},{"to":"a2_reithwin","travelTime":"向西穿过深影","crossLayer":false,"openCondition":"进入雷文斯前需有效深影防护。","needs":"deep"}],"heardHint":"标注来自已知情报。","visitedSummary":"幽影诅咒之地·山隘入口","travelAction":"我前往幽影诅咒之地·山隘入口，留意沿途阻碍。"},{"id":"a2_ud_entry","layer":"act2_shadow","name":"幽影诅咒之地·升降机入口","worldbookId":"WB-LOC-A2-SHADOW","aliases":["幽影诅咒之地·升降机入口","影诅之地·升降机入口","升降机入口","幽暗地域升降机入口","幽影诅咒之地升降机入口"],"x":43,"y":18,"neighbors":[{"to":"a2_inn","travelTime":"沿浅影小径","crossLayer":false,"openCondition":"照明或浅影祝福可帮助穿过浅影。","needs":"shallow"},{"to":"a2_reithwin","travelTime":"向南穿过深影","crossLayer":false,"openCondition":"进入雷文斯前需有效深影防护。","needs":"deep"}],"heardHint":"标注来自已知情报。","visitedSummary":"幽影诅咒之地·升降机入口","travelAction":"我前往幽影诅咒之地·升降机入口，留意沿途阻碍。"},{"id":"a2_inn","layer":"act2_shadow","name":"终焉光芒旅店","worldbookId":"WB-LOC-A2-SHADOW","aliases":["终焉光芒旅店","终焉光芒","最后的曙光旅店","终末光芒旅店","终焉光芒旅店·门口","终焉光芒旅店·庭院","终焉光芒旅店·码头","终焉光芒旅店码头"],"x":37,"y":34,"neighbors":[{"to":"a2_pass_entry","travelTime":"沿浅影小径返回","crossLayer":false,"openCondition":"离开旅店后，屏障不随队移动。","needs":"shallow"},{"to":"a2_ud_entry","travelTime":"沿浅影小径返回","crossLayer":false,"openCondition":"离开旅店后，屏障不随队移动。","needs":"shallow"},{"to":"a2_reithwin","travelTime":"经渡口与废墟进入深影","crossLayer":false,"openCondition":"离开屏障，进入雷文斯前另备深影防护。","needs":"deep"},{"to":"a2_lakeside","travelTime":"沿旅店湖岸查看","crossLayer":false,"openCondition":"沿旅店湖岸查看，以现场为准。","needs":"shore"}],"heardHint":"标注来自已知情报。","visitedSummary":"终焉光芒旅店","travelAction":"我前往终焉光芒旅店，留意沿途阻碍。"},{"id":"a2_reithwin","layer":"act2_shadow","name":"雷文斯小镇","worldbookId":"WB-LOC-A2-SHADOW","aliases":["雷文斯小镇","雷文斯","雷文斯镇","雷斯文","雷斯文小镇","雷斯文镇","里斯文","里斯文小镇","里斯文镇"],"x":42,"y":59,"neighbors":[{"to":"a2_pass_entry","travelTime":"沿来路撤向浅影","crossLayer":false,"openCondition":"深影中的撤离仍可有风险。"},{"to":"a2_ud_entry","travelTime":"沿来路撤向浅影","crossLayer":false,"openCondition":"深影中的撤离仍可有风险。"},{"to":"a2_inn","travelTime":"退往终焉光芒旅店","crossLayer":false,"openCondition":"屏障仍在时可依托旅店避难。"},{"to":"a2_moonrise","travelTime":"循道路抵达塔门","crossLayer":false,"openCondition":"先有有效深影防护；是否放行取决于塔门现场。","needs":"deep"},{"to":"a2_house_healing","travelTime":"穿巷至治疗院","crossLayer":false,"openCondition":"穿巷至治疗院，以现场为准。","needs":"deep"},{"to":"a2_waning_moon","travelTime":"深入残月酒馆","crossLayer":false,"openCondition":"深入残月酒馆，以现场为准。","needs":"deep"},{"to":"a2_tollhouse","travelTime":"前往征收所","crossLayer":false,"openCondition":"前往征收所，以现场为准。","needs":"deep"},{"to":"a2_oliver","travelTime":"查探阴郁小屋","crossLayer":false,"openCondition":"查探阴郁小屋，以现场为准。","needs":"deep"},{"to":"a2_mausoleum","travelTime":"沿荒冢路到大陵墓","crossLayer":false,"openCondition":"沿荒冢路到大陵墓，以现场为准。","needs":"deep"}],"heardHint":"标注来自已知情报。","visitedSummary":"雷文斯小镇","travelAction":"我前往雷文斯小镇，留意沿途阻碍。"},{"id":"a2_moonrise","layer":"act2_shadow","name":"月出之塔","worldbookId":"WB-LOC-A2-SHADOW","aliases":["月出之塔","月出塔","月出之塔·门厅","月出之塔·塔门","月出之塔门厅","月出之塔塔门","月出之塔·大殿","月出之塔大殿","月出之塔·战后大厅","月出之塔战后大厅","月出塔·主厅","月出之塔接见厅","月出之塔·接见厅","审判大厅","月出之塔审判大厅","月出之塔·审判大厅","月出之塔巴尔萨泽密室","月出之塔·巴尔萨泽密室","月出之塔·巴尔萨泽房间","主厅","接见厅","巴尔萨泽密室","巴尔萨泽房间"],"x":37,"y":77,"neighbors":[{"to":"a2_reithwin","travelTime":"撤回雷文斯方向","crossLayer":false,"openCondition":"队伍离塔后仍需留意深影。"},{"to":"a2_dungeon","travelTime":"塔内下行阶梯","crossLayer":false,"openCondition":"先进入月出之塔，再处理通往地牢的通行权限。","needs":"tower"},{"to":"a2_rooftop","travelTime":"沿高塔推进至屋顶","crossLayer":false,"openCondition":"沿高塔推进至屋顶，以现场为准。","needs":"assault"},{"to":"a2_exit","travelTime":"沿西行官道至边界","crossLayer":false,"openCondition":"殖民地终战返塔后，沿西行官道前往边界；还未进入第三幕。","needs":"story-road","oneWay":true},{"to":"a2_colony","travelTime":"由大厅沿神经通道进入","crossLayer":false,"openCondition":"仅交付艾琳分支，由剧情核实护送或触手卷入后结算；不可选普通通行。","needs":"story-hall-colony","oneWay":true}],"heardHint":"标注来自已知情报。","visitedSummary":"月出之塔","travelAction":"我前往月出之塔，留意沿途阻碍。"},{"id":"a2_dungeon","layer":"act2_shadow","name":"月出之塔地牢","worldbookId":"WB-LOC-A2-SHADOW","aliases":["月出之塔地牢","月出塔地牢","月出之塔·地牢","月出之塔监牢","月出之塔·监牢","月出之塔牢房","月出之塔地下监牢"],"x":63,"y":83,"neighbors":[{"to":"a2_moonrise","travelTime":"沿地牢阶梯返回","crossLayer":false,"openCondition":"原路可回塔内，若有封锁以现场为准。","needs":"tower"},{"to":"a2_inn","travelTime":"经地牢水道乘船","crossLayer":false,"openCondition":"水路与小船实际可用时，才可乘船撤往旅店码头。","needs":"boat"}],"heardHint":"标注来自已知情报。","visitedSummary":"月出之塔地牢","travelAction":"我前往月出之塔地牢，留意沿途阻碍。"},{"id":"a2_house_healing","layer":"act2_shadow","name":"治疗院","worldbookId":"WB-LOC-A2-REITHWIN","aliases":["治疗院","疗愈之屋","雷文斯治疗院","治疗院·手术室","马鲁斯的手术室"],"x":29,"y":55,"neighbors":[{"to":"a2_reithwin","travelTime":"折返旧镇","crossLayer":false,"openCondition":"折返旧镇，以现场为准。","needs":"deep"}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"治疗院","travelAction":"我前往治疗院，先确认路况并留意队伍的安全。"},{"id":"a2_waning_moon","layer":"act2_shadow","name":"残月酒馆","worldbookId":"WB-LOC-A2-REITHWIN","aliases":["残月酒馆","残月酒馆酒窖","雷文斯酒馆","雷文斯小镇·残月酒馆"],"x":45,"y":65,"neighbors":[{"to":"a2_reithwin","travelTime":"折返旧镇","crossLayer":false,"openCondition":"折返旧镇，以现场为准。","needs":"deep"}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"残月酒馆","travelAction":"我前往残月酒馆，先确认路况并留意队伍的安全。"},{"id":"a2_tollhouse","layer":"act2_shadow","name":"雷文斯征收所","worldbookId":"WB-LOC-A2-REITHWIN","aliases":["雷文斯征收所","雷文斯收费站","征收所","征收所·金库"],"x":55,"y":61,"neighbors":[{"to":"a2_reithwin","travelTime":"折返旧镇","crossLayer":false,"openCondition":"折返旧镇，以现场为准。","needs":"deep"}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"雷文斯征收所","travelAction":"我前往雷文斯征收所，先确认路况并留意队伍的安全。"},{"id":"a2_lakeside","layer":"act2_shadow","name":"湖畔传送门","worldbookId":"WB-QST-A2-CURSE","aliases":["湖畔传送门","终焉光芒旅店·湖畔","传送门湖岸","湖畔守门处","湖畔"],"x":26,"y":42,"neighbors":[{"to":"a2_inn","travelTime":"沿湖岸返回旅店","crossLayer":false,"openCondition":"沿湖岸返回旅店，以现场为准。","needs":"shallow"}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"湖畔传送门","travelAction":"我前往湖畔传送门，先确认路况并留意队伍的安全。"},{"id":"a2_oliver","layer":"act2_shadow","name":"奥利弗小屋","worldbookId":"WB-QST-A2-CURSE","aliases":["奥利弗小屋","阴郁小屋","奥利弗的阴郁小屋","阴影裂隙小屋"],"x":58,"y":47,"neighbors":[{"to":"a2_reithwin","travelTime":"折返旧镇","crossLayer":false,"openCondition":"折返旧镇，以现场为准。","needs":"deep"}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"奥利弗小屋","travelAction":"我前往奥利弗小屋，先确认路况并留意队伍的安全。"},{"id":"a2_mausoleum","layer":"act2_shadow","name":"索姆大陵墓","worldbookId":"WB-LOC-A2-GAUNTLET","aliases":["索姆大陵墓","大陵墓","索姆大陵墓入口","索姆家族陵墓","索姆大陵墓·壁画门"],"x":40,"y":47,"neighbors":[{"to":"a2_reithwin","travelTime":"退回雷文斯","crossLayer":false,"openCondition":"退回雷文斯，以现场为准。","needs":"deep"},{"to":"a2_gauntlet","travelTime":"沿大陵墓机关暗道下行","crossLayer":false,"openCondition":"沿大陵墓机关暗道下行，以现场为准。","needs":"trial"}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"索姆大陵墓","travelAction":"我前往索姆大陵墓，先确认路况并留意队伍的安全。"},{"id":"a2_gauntlet","layer":"act2_shadow","name":"莎尔试炼场","worldbookId":"WB-LOC-A2-GAUNTLET","aliases":["莎尔试炼场","莎尔神殿","莎尔试炼","莎尔试炼·银蓝水池","莎尔试炼场·银蓝水池","寂静图书馆","莎尔试炼场·寂静图书馆","神殿西侧密室","莎尔神殿东翼"],"x":48,"y":43,"neighbors":[{"to":"a2_mausoleum","travelTime":"沿壁画门原路返回","crossLayer":false,"openCondition":"沿壁画门原路返回，以现场为准。","needs":"trial-return"},{"to":"a2_shadowfell","travelTime":"真正越过银蓝水池","crossLayer":false,"openCondition":"不可逆；先明确确认入池，正式结算后更新地图。","needs":"story-pool","oneWay":true}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"莎尔试炼场","travelAction":"我前往莎尔试炼场，先确认路况并留意队伍的安全。"},{"id":"a2_shadowfell","layer":"act2_shadow","name":"堕影冥界","worldbookId":"WB-LOC-A2-GAUNTLET","aliases":["堕影冥界","暗影之地·牢笼祭坛","堕影冥界·暗夜之歌祭坛","影界祭坛","堕影冥界祭坛"],"x":53,"y":33,"neighbors":[{"to":"a2_gauntlet","travelTime":"离开堕影冥界","crossLayer":false,"openCondition":"艾琳命运确定后由剧情结算原路返回。","needs":"story-pool-return","oneWay":true}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"堕影冥界","travelAction":"我前往堕影冥界，先确认路况并留意队伍的安全。"},{"id":"a2_rooftop","layer":"act2_shadow","name":"月出之塔屋顶","worldbookId":"WB-LOC-A2-ASSAULT","aliases":["月出之塔屋顶","塔顶","月出塔顶","月出之塔·屋顶","月出之塔塔顶","月出之塔屋顶·血肉裂口"],"x":30,"y":74,"neighbors":[{"to":"a2_moonrise","travelTime":"退回月出之塔","crossLayer":false,"openCondition":"退回月出之塔，以现场为准。","needs":"roof-return"},{"to":"a2_colony","travelTime":"跃入血肉裂口","crossLayer":false,"openCondition":"屋顶战已结算；由剧情确认实际跃入，不可原路退场。","needs":"story-colony","oneWay":true}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"月出之塔屋顶","travelAction":"我前往月出之塔屋顶，先确认路况并留意队伍的安全。"},{"id":"a2_colony","layer":"act2_shadow","name":"夺心魔殖民地","worldbookId":"WB-LOC-A2-COLONY","aliases":["夺心魔殖民地","殖民地","月出塔底血肉深渊","夺心魔殖民地·血肉深渊","夺心魔殖民地·神经囚舱区","夺心魔殖民地·骨坛","深渊骨坛","夺心魔殖民地骨坛","夺心魔殖民地神经囚舱区"],"x":40,"y":89,"neighbors":[{"to":"a2_moonrise","travelTime":"通过返塔传送门","crossLayer":false,"openCondition":"使徒已败且第一枚耐色石入手，实际穿过返塔门后结算。","needs":"story-return","oneWay":true}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"夺心魔殖民地","travelAction":"我前往夺心魔殖民地，先确认路况并留意队伍的安全。"},{"id":"a2_exit","layer":"act2_shadow","name":"通往博德之门的官道","worldbookId":"WB-END-A2-HANDOFF","aliases":["通往博德之门的官道","博德之门官道","月出之塔西侧大道","月出之塔西侧官道","幽影诅咒之地·西侧边界","幽影诅咒之地西侧边界","第二幕西侧出口"],"x":15,"y":66,"neighbors":[{"to":"a2_moonrise","travelTime":"回月出之塔战后整备","crossLayer":false,"openCondition":"未真正跨幕时，可沿官道回到月出之塔。","needs":"post-return"},{"to":"a3_rivington","travelTime":"真正越过西侧边界","crossLayer":true,"openCondition":"完成第二幕收束；剧情确认走过西侧边界进入利文顿。","needs":"story-third","oneWay":true}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"通往博德之门的官道","travelAction":"我前往通往博德之门的官道，先确认路况并留意队伍的安全。"},{"id":"a3_rivington","layer":"act3_rivington","name":"利文顿","worldbookId":"WB-END-A2-HANDOFF","aliases":["利文顿","利文顿前哨","利文顿前哨营地","利文顿·前哨营地","龙息路口","利文顿入口"],"x":40,"y":48,"neighbors":[],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"利文顿","travelAction":"我前往利文顿，先确认路况并留意队伍的安全。"}]});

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
  const act2Before=before?.任务与剧情标记?.关键抉择 ?? {};
  const act2After=state.任务与剧情标记?.关键抉择 ?? {};
  const a2ProposedRoute=prior?.current && map.current && act1MapRoutes[prior.current+'___'+map.current];
  const a2OldStage=act2Before['第二幕·主线阶段'];
  const a2NewStage=act2After['第二幕·主线阶段'];
  const a2VerifiedStory=Boolean(a2ProposedRoute) && (
    prior.current==='a2_reithwin' && map.current==='a2_mausoleum' && !act2Stages.includes(a2OldStage) && a2NewStage==='陵墓已通' && act2RouteAvailable(state,a2ProposedRoute) ||
    a2ProposedRoute.needs==='assault' && a2OldStage==='已回试炼' && a2NewStage==='屋顶已破' ||
    a2ProposedRoute.needs==='story-pool' && a2OldStage==='陵墓已通' && a2NewStage==='冥界已入' ||
    a2ProposedRoute.needs==='story-pool-return' && a2OldStage==='冥界已定' && a2NewStage==='已回试炼' &&
      act2Before['第二幕·冥界出境']!=='已离开' && act2After['第二幕·冥界出境']==='已离开' ||
    a2ProposedRoute.needs==='story-hall-colony' && a2OldStage==='已回试炼' && a2NewStage==='已入殖民地' &&
      act2Before['第二幕·艾琳命运']==='交出' && ['密道护送','触手卷入'].includes(act2After['第二幕·殖民地入场']) ||
    a2ProposedRoute.needs==='story-colony' && a2OldStage==='屋顶已破' && a2NewStage==='已入殖民地' ||
    a2ProposedRoute.needs==='story-return' && a2OldStage==='已获耐色石' && a2NewStage==='已返月出' ||
    a2ProposedRoute.needs==='story-road' && a2OldStage==='已返月出' && a2NewStage==='已抵官道' ||
    a2ProposedRoute.needs==='story-third' && a2OldStage==='已抵官道' && a2NewStage==='第三幕已接续' && act2After['第二幕·交接']==='已完成');
  const a2Retreat=before?.世界与场景?.章节==='第二幕' && state.世界与场景.章节==='第二幕' &&
    a2BranchDeepSites.has(prior?.current) && !act2RouteAvailable(state,{needs:'deep'}) && a2ShallowAnchor.has(map.current) &&
    (map.current===act2Before['第二幕·最近浅影地点'] || map.current==='a2_inn' || map.current==='a2_lakeside' ||
       map.current===(act2Before['第二幕·入口']==='山隘'?'a2_pass_entry':'a2_ud_entry')) &&
    /退回|退去|撤退|撤回|撤往|折返|原路撤|返回|逃回/u.test(message??'') && !act2IntentNo.test(message??'') &&
    act2NarrativeSentences(reply).some(line=>a2BranchGroup.test(line) && !act2Unreal.test(line)&&!act2DeniedOutcome(line)&&
       /(?:退回|撤回|退至|撤到|折返|逃回|返回|回到|退到了|撤到了|抵达)/u.test(line)&&disclosedPlaceName(act1MapPlaces[map.current],line));
  const a2TravelState=before && before.世界与场景.章节==="第二幕" ? {...before,任务与剧情标记:state.任务与剧情标记} : before;
  const a2Departure=before?.世界与场景?.章节==="第一幕" && state.世界与场景.章节==="第二幕" &&
    (prior?.current==="a1_pass" && map.current==="a2_pass_entry" && act2After["第二幕·入口"]==="山隘" ||
     prior?.current==="ud_grymforge" && map.current==="a2_ud_entry" && act2After["第二幕·入口"]==="幽暗地域");
  const a2TowerArrival=before?.世界与场景?.章节==="第二幕" && state.世界与场景.章节==="第二幕" && map.current==="a2_moonrise" &&
    act2Before["第二幕·月出行踪"]!=="塔内" && act2After["第二幕·月出行踪"]==="塔内";
  const a2TowerDeparture=before?.世界与场景?.章节==="第二幕" && state.世界与场景.章节==="第二幕" &&
    act2Before["第二幕·月出行踪"]==="塔内" && act2After["第二幕·月出行踪"]==="已撤离";
  const requested = /^【上路：([a-z0-9_]+)】/.exec(message ?? '')?.[1];
  if (map.current || state.旅途地图 || prior?.current) {
    const a2GateFailure=!a2Retreat && before?.世界与场景?.章节==='第二幕' && map.current!==prior?.current &&
  (!a2VerifiedStory && (act2StoryRoute(a2ProposedRoute) || state.世界与场景.章节==='第三幕' ||
       !a2ProposedRoute && (act1MapPlaces[prior?.current]?.layer==='act2_shadow' || act1MapPlaces[map.current]?.layer==='act2_shadow') ||
       a2ProposedRoute && !act2RouteAvailable(state,a2ProposedRoute)) ||
    !a2VerifiedStory && state.世界与场景.章节==='第二幕' && ((map.current==="a2_reithwin"||map.current==="a2_moonrise"&&prior?.current!=="a2_dungeon") && !act2RouteAvailable(state,{needs:"deep"}) ||
   map.current==="a2_dungeon" && !(prior?.current==="a2_moonrise" && act2After["第二幕·月出行踪"]==="塔内") ||
   prior?.current==="a2_dungeon" && map.current==="a2_inn" && !/(?:乘|搭|划|登上|驾|启航).{0,12}(?:船|舟)|(?:船|舟).{0,12}(?:离岸|启航|载|靠岸)/.test(reply)));
if (a2GateFailure) state={...state,世界与场景:{...state.世界与场景,章节:before?.世界与场景?.章节??state.世界与场景.章节,当前地点:before?.世界与场景?.当前地点??state.世界与场景.当前地点,当前区域:before?.世界与场景?.当前区域??state.世界与场景.当前区域}};
else if (!a2Retreat && !a2VerifiedStory && !a2Departure && !a2TowerArrival && !a2TowerDeparture && prior?.current && map.current !== prior.current && (requested ||
        (map.current && state.世界与场景.章节 === before.世界与场景.章节 && !firstOpening))) {
      const routeId = prior.current+'___'+map.current;
      const route = mapTravelChoices(requested ? a2TravelState : {...a2TravelState,旅途地图:{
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
    const connected = traversed && mapTravelChoices({...a2TravelState,旅途地图:{
      地点:{ ...prior.地点,[next.current]:next.地点[next.current] },路线:prior.路线,
    }}).find(route => route.id === traversed);
    const opened = connected && mapArrivalEvidence(act1MapPlaces[next.current],reply,undefined,message) && !before.当前遭遇?.战斗中 &&
      connected.availability !== '封锁';
    state = { ...state,旅途地图:{ 地点:{ ...prior?.地点,...next.地点 },路线:next.路线 } };
    if (opened || (a2VerifiedStory || a2Departure) && traversed) state.旅途地图.路线 = { ...next.路线,[traversed]:'可通行' };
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
      const racial = racialPromptSummary(actor);
      const initiative = hasActorTrait(actor,'trait_battle_scarred') || racialInitiativeBonus(actor) > 0 ? '先攻修正 '+actorInitiativeLabel(actor) : '';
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
      const segments = [racial && '种族天赋 '+racial,initiative,equipment && '穿戴 '+equipment,applied,effects && '状态 '+effects,focus && '专注 '+focus].filter(Boolean);
      return segments.length ? name+'：'+segments.join('；') : '';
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
  if (alternatives.length > 1 && /或|以及|并施放|再施放/u.test(choice.body)) return '此项有多个法术。点此填入草稿，再选一个。';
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


const gateAbilities = ['力量','敏捷','体质','智力','感知','魅力'];
const gateAliases = new Map(Object.entries({
  潜行:'隐匿', 说服:'游说', 欺骗:'欺瞒', 威胁:'威吓', 洞察:'洞悉', 医疗:'医药',
  生存:'求生', 侦查:'察觉', 动物驯服:'驯兽', 驯养动物:'驯兽',
}));
// The packed runtime supplies its own skills. Keep standalone validation equally narrow.
const gateFallback = ['运动','体操 巧手 隐匿','','奥秘 历史 调查 自然 宗教','驯兽 洞悉 医药 察觉 求生','欺瞒 威吓 表演 游说']
  .flatMap((row,i) => row ? row.split(' ').map(name => ({name,ability:gateAbilities[i]})) : []);

function gateResolveSingle(raw, skills) {
  const name = gateAliases.get(raw) || canonicalBg3Term(raw);
  if (gateAbilities.includes(name)) return {name,ability:name};
  if (['专注豁免','毒素豁免'].includes(name)) return {name,ability:'体质'};
  const save = name.endsWith('豁免') && name.slice(0,-2);
  if (gateAbilities.includes(save)) return {name,ability:save};
  return skills.find(item => item.name === name && gateAbilities.includes(item.ability)) ?? null;
}

function gateSkill(value, skills = gateFallback) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized = trimmed.endsWith('检定') && trimmed.length > 2 ? trimmed.slice(0,-2).trim() : trimmed;
  const direct = gateResolveSingle(normalized,skills) ?? (normalized !== trimmed ? gateResolveSingle(trimmed,skills) : null);
  if (direct) return direct;
  const pair = normalized.match(/^([^\s()（）/·]+)\s*[（(]\s*([^\s()（）/·]+)\s*[）)]$/) ||
    normalized.match(/^([^\s()（）/·]+)\s*[/·]\s*([^\s()（）/·]+)$/);
  if (!pair) return null;
  const [, left, right] = pair;
  if (gateAbilities.includes(left)) {
    const skill = gateResolveSingle(right,skills);
    return skill && skill.ability === left && !skill.name.endsWith('豁免') && skill.name !== left ? skill : null;
  }
  if (gateAbilities.includes(right)) {
    const skill = gateResolveSingle(left,skills);
    return skill && skill.ability === right && !skill.name.endsWith('豁免') && skill.name !== right ? skill : null;
  }
  return null;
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

const gateVoidTags = new Set(['hr','br','img','input','meta','link','wbr']);
const gateStripTags = /^(?:pre|code|example|style|summary|comment|bbs_start|bbs_end|(?:think(?:ing)?|reasoning|analysis)(?:[_-][\w-]+)?)$/i;
const gateEscape = s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

function gateScanTagEnd(text, start) {
  const limit = Math.min(text.length, start + 16384);
  let quote = '';
  for (let i = start; i < limit; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) quote = '';
      else if (ch === '\n' && (text[i - 1] === '\n' || (text[i - 1] === '\r' && text[i - 2] === '\n'))) return -1;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '<') return -1;
    else if (ch === '>') return i + 1;
  }
  return -1;
}

function gateFindTagClose(text, start, tagName, skipComments) {
  if (/^(?:style|script)$/i.test(tagName)) {
    const close = new RegExp('<\\s*\\/\\s*' + gateEscape(tagName) + '\\s*>', 'gi');
    close.lastIndex = start;
    return close.test(text) ? close.lastIndex : -1;
  }
  const bound = new RegExp((skipComments ? '<!--|' : '') + '<\\s*(\\/?)\\s*' + gateEscape(tagName) + '(?=[\\s/>])','gi');
  bound.lastIndex = start;
  let pair, depth = 1;
  while ((pair = bound.exec(text))) {
    if (pair[0] === '<!--') {
      const close = text.indexOf('-->',bound.lastIndex);
      bound.lastIndex = close < 0 ? text.length : close + 3;
      continue;
    }
    const tagEnd = gateScanTagEnd(text, bound.lastIndex);
    if (tagEnd < 0) continue;
    bound.lastIndex = tagEnd;
    const rawTag = text.slice(pair.index, tagEnd);
    if (pair[1]) {
      if (/^<\s*\/\s*[^\s>]+\s*>$/.test(rawTag)) depth--;
    } else if (!/\/\s*>$/.test(rawTag)) depth++;
    if (!depth) return tagEnd;
  }
  return -1;
}

function gateVisible(raw) {
  const scan = /^[ \t]{0,3}(\x60{3,}|~{3,})[^\r\n]*|<!--|<(\/?)([a-zA-Z][\w:-]*)(?=[\s/>])|\x60+/gm;
  const parts = [];
  let cursor = 0, m;
  while ((m = scan.exec(raw))) {
    parts.push(raw.slice(cursor,m.index));
    if (m[1]) {
      const ch = m[1][0], len = m[1].length;
      const closeFence = new RegExp('^[ \\t]{0,3}' + gateEscape(ch) + '{' + len + ',}[ \\t]*$','gm');
      closeFence.lastIndex = scan.lastIndex;
      const endMatch = closeFence.exec(raw);
      cursor = endMatch ? closeFence.lastIndex : raw.length;
      scan.lastIndex = cursor;
      continue;
    }
    if (m[0][0] === '\x60') {
      const len = m[0].length;
      const eol = raw.indexOf('\n',scan.lastIndex);
      const limit = eol < 0 ? raw.length : (raw[eol - 1] === '\r' ? eol - 1 : eol);
      let pos = scan.lastIndex, found = -1;
      while (pos <= limit - len) {
        const hit = raw.indexOf(m[0],pos);
        if (hit < 0 || hit > limit - len) break;
        if (raw[hit - 1] !== '\x60' && raw[hit + len] !== '\x60') { found = hit + len; break; }
        pos = hit + 1;
      }
      if (found >= 0) {
        cursor = scan.lastIndex = found;
      } else {
        parts.push(m[0]);
        cursor = scan.lastIndex;
      }
      continue;
    }
    if (m[0] === '<!--') {
      const close = raw.indexOf('-->',scan.lastIndex);
      cursor = scan.lastIndex = close < 0 ? raw.length : close + 3;
      continue;
    }
    const tagEnd = gateScanTagEnd(raw, scan.lastIndex);
    if (tagEnd < 0) {
      parts.push(m[0]);
      cursor = scan.lastIndex;
      continue;
    }
    const fullTag = raw.slice(m.index, tagEnd);
    const closing = Boolean(m[2]), name = m[3];
    if (!closing && gateStripTags.test(name)) {
      if (/\/\s*>$/.test(fullTag)) {
        cursor = scan.lastIndex = tagEnd;
      } else {
        const skipComments = !/^(?:pre|code|example|style|script)$/i.test(name);
        const end = gateFindTagClose(raw,tagEnd,name,skipComments);
        cursor = scan.lastIndex = end >= 0 ? end : raw.length;
      }
      continue;
    }
    parts.push(fullTag);
    cursor = scan.lastIndex = tagEnd;
  }
  parts.push(raw.slice(cursor));
  return parts.join('');
}

function gateIsBg3ProtocolTag(name) {
  return /^bg3(?:[-_]|check)/i.test(name) || ['updatevariable','jsonpatch','statusplaceholderimpl'].includes(name.toLowerCase());
}

function gateCheckBeforeStory(before, after) {
  if (/<\s*\/?\s*bg3-story\b/i.test(after)) return {ok:false,hasStory:false};
  const tagRe = /<\s*(\/?)\s*bg3-story\b([^<>\n]*)>/gi;
  let depth = 0, seen = false, m;
  while ((m = tagRe.exec(before))) {
    if (m[2].trim()) return {ok:false,hasStory:false};
    if (m[1]) {
      if (!depth) return {ok:false,hasStory:false};
      depth--;
    } else {
      seen = true;
      depth++;
    }
  }
  return {ok:depth === 0,hasStory:seen && depth === 0};
}

function gateTrailingOk(after, allowTailBlocks) {
  let i = 0;
  const len = after.length;
  const hrLine = /^(?: {0,3})(?:[-*_]{3,}|={3,}|(?:[-*_] ){2,}[-*_]?|─{3,}|━{3,})[ \t]*(?:\r?\n|$)/;
  const tailBarLine = /^(?:>[ \t]?|\[\/\/\]:\s*#|【[^】\r\n]{1,40}】|\[[^\]\r\n]{1,60}\]|〔[^〕\r\n]{1,40}〕|（(?:注|提示|备注|摘要|统计|状态|字数|耗时|模型|系统|记忆)[^）\r\n]{0,80}）|\((?:Note|Tip|Meta|Summary|Stats|Status|Time|Cost|Tokens?|Model)[^)\r\n]{0,80}\)|[✦✧◆◇❖◈•·⚙️📊⏱️📝💡📌🔗🏷️]|(?:Words?|Chars?|Tokens?|Time|Duration|Latency|Cost|Model|Turn|Status|字数|字符|耗时|用时|模型|时间|轮次|回合|状态|备注|附注)\s*[:：]|(?: {0,3})[─━═~～·•✦✧◆◇\-*_= \t]{2,}(?:\r?\n|$))/iu;
  const openTagRe = /^<([a-zA-Z][\w:-]*)(?=[\s/>])/;
  const closeTagRe = /^<\/([a-zA-Z][\w:-]*)\s*>/;
  const nextTagBoundary = /^(?:<UpdateVariable\b|<bg3_choices\b|<StatusPlaceHolderImpl\b|<\/[a-zA-Z][\w:-]*\s*>|<[a-zA-Z][\w:-]*(?=[\s/>]))/i;
  while (i < len) {
    const wsStart = i;
    while (i < len && /\s/.test(after[i])) i++;
    if (i >= len) break;
    const onNewLine = /[\r\n]/.test(after.slice(wsStart,i)) || (wsStart > 0 && /[\r\n]/.test(after[wsStart - 1]));
    const rest = after.slice(i);
    let m = rest.match(/^<bg3_choices\b[^>]*>[\s\S]*?<\/bg3_choices\s*>/i) ||
      rest.match(/^<StatusPlaceHolderImpl\s*\/>/i) ||
      rest.match(/^<UpdateVariable\b[^>]*>[\s\S]*?(?:<\/UpdateVariable\s*>|$)/i);
    if (m) { i += m[0].length; continue; }
    if ((m = rest.match(closeTagRe))) {
      if (gateIsBg3ProtocolTag(m[1])) return false;
      i += m[0].length;
      continue;
    }
    if ((m = rest.match(openTagRe))) {
      const tagEnd = gateScanTagEnd(after, i + m[0].length);
      if (tagEnd < 0) return false;
      const openTag = after.slice(i, tagEnd);
      const tagName = m[1];
      if (gateIsBg3ProtocolTag(tagName)) return false;
      const lower = tagName.toLowerCase();
      if (lower === 'hr' && !allowTailBlocks) return false;
      if (/\/\s*>$/.test(openTag) || gateVoidTags.has(lower)) {
        i = tagEnd;
        continue;
      }
      const end = gateFindTagClose(after,tagEnd,tagName,false);
      if (end < 0) return false;
      const inner = after.slice(tagEnd,end);
      if (/<\s*\/?\s*bg3-story\b|<BG3CheckResult\b/i.test(inner)) return false;
      i = end;
      continue;
    }
    if (allowTailBlocks && (hrLine.test(rest) || (onNewLine && tailBarLine.test(rest)))) {
      const hr = rest.match(hrLine)?.[0];
      let end = hr ? i + hr.length : (() => {
        const lineEnd = after.indexOf('\n',i);
        return lineEnd < 0 ? len : lineEnd + 1;
      })();
      const isQuote = !hr && rest.startsWith('>');
      while (end < len) {
        const tail = after.slice(end);
        const ws = tail.match(/^[ \t]*(?:\r?\n|$)/);
        if (ws && ws[0].length) { end += ws[0].length; continue; }
        if (nextTagBoundary.test(tail)) break;
        if (!hr && !isQuote && !tailBarLine.test(tail)) break;
        if (isQuote && !tail.startsWith('>')) break;
        const lineEnd = after.indexOf('\n',end);
        end = lineEnd < 0 ? len : lineEnd + 1;
      }
      const footer = after.slice(i,end);
      if (gatePremature(footer) || /<\s*\/?\s*bg3-story\b|<BG3CheckResult\b/i.test(footer)) return false;
      i = end;
      continue;
    }
    return false;
  }
  return true;
}

function gateTrailingHardViolation(after, allowTailBlocks) {
  if (/<\s*\/?\s*(?:bg3-story|BG3CheckRequest|BG3CheckResult|bg3-(?!choices\b)[\w:-]*|JSONPatch|StatusPlaceHolderImpl)\b/i.test(after)) {
    return true;
  }
  const trimmed = after.trim();
  if (!trimmed) return false;
  if (/^[^\r\n<]/.test(after)) return true;
  const plain = after
    .replace(/<bg3_choices\b[^>]*>[\s\S]*?<\/bg3_choices\s*>/gi,'')
    .replace(/<UpdateVariable\b[^>]*>[\s\S]*?<\/UpdateVariable\s*>/gi,'')
    .replace(/<([a-zA-Z][\w:-]*)(?=[\s/>])[\s\S]*?<\/\1\s*>/g,'')
    .replace(/<\/[a-zA-Z][\w:-]*\s*>/g,'');
  const unclosed = plain.search(/<[a-zA-Z][\w:-]*/);
  if (unclosed < 0) return true;
  const beforeUnclosed = plain.slice(0,unclosed);
  return gatePremature(beforeUnclosed) || (beforeUnclosed.trim() !== '' && !gateTrailingOk(beforeUnclosed,allowTailBlocks));
}

function validateCheckRequest(text, {partyNames = [], playerName = '', companionAliases = {}, skills} = {}) {
  const raw = String(text ?? '');
  const visible = gateVisible(raw);
  const markers = visible.match(/<\s*\/?\s*BG3CheckRequest\b/gi);
  if (!markers) return {ok:false,found:false,request:null,error:'',text:raw,hard:false};
  // Remove non-narrative trailers only for validation. The caller must inspect
  // the ORIGINAL message separately and block any same-floor MVU writes.
  const stripControls = s => s.replace(/<bg3_choices\b[^>]*>[\s\S]*?<\/bg3_choices\s*>|<StatusPlaceHolderImpl\s*\/>|<UpdateVariable\b[^>]*>[\s\S]*?(?:<\/UpdateVariable\s*>|$)/gi,'');
  const stripClosedControls = s => s.replace(/<bg3_choices\b[^>]*>[\s\S]*?<\/bg3_choices\s*>|<StatusPlaceHolderImpl\s*\/>|<UpdateVariable\b[^>]*>[\s\S]*?<\/UpdateVariable\s*>/gi,'');
  const cleanFallback = stripCheckRequests(stripControls(visible)).trim();
  const fail = (error, cleanText = cleanFallback, hard = true) => ({ok:false,found:true,request:null,error,text:cleanText,hard});
  const match = visible.match(/<BG3CheckRequest\s*>([^<>]*)<\/BG3CheckRequest\s*>/);
  if (markers.length !== 2 || !match || !raw.includes(match[0])) return fail('检定请求须为正文末尾唯一完整的标签');
  const before = visible.slice(0,match.index);
  const after = visible.slice(match.index + match[0].length);
  const storyCheck = gateCheckBeforeStory(before,after);
  const beforeStripped = stripClosedControls(before);
  if (!storyCheck.ok || /<\s*(?:bg3_choices|UpdateVariable)\b/i.test(beforeStripped)) {
    return fail('检定请求须为正文末尾唯一完整的标签');
  }
  const clean = stripCheckRequests(beforeStripped).trim();
  if (gatePremature(clean)) return fail('请求检定前已写出结果，请停在行动发生前',clean);
  const trailingOk = gateTrailingOk(after,storyCheck.hasStory);
  const payload = match[1];
  if (payload.length > 1024) return fail('检定请求过长',clean);
  let value;
  try { value = JSON.parse(payload); } catch { return fail('检定请求不是合法 JSON',clean); }
  // JSON.parse silently accepts duplicate keys. Count all key tokens as well;
  // a valid flat request contains exactly five, even with escaped key names.
  const keys = ['actor','check','target','dc','mode'];
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
    Object.keys(value).length !== keys.length || !keys.every(key => Object.hasOwn(value,key)) ||
    payload.match(/"(?:[^"\\]|\\.)*"\s*:/g)?.length !== keys.length) return fail('检定请求字段缺失、重复或多余',clean);
  const {actor,check,target,dc,mode} = value;
  if (!gateLabel(actor,64)) return fail('发起人须为主角或在队同伴',clean);
  const playerTrim = typeof playerName === 'string' ? playerName.trim() : '';
  const partySet = new Set(partyNames);
  let resolvedActor = '';
  if (actor === '主角' || (playerTrim && actor === playerTrim)) resolvedActor = '主角';
  else if (companionAliases && Object.hasOwn(companionAliases,actor)) resolvedActor = companionAliases[actor];
  else if (partySet.has(actor)) resolvedActor = actor;
  if (!resolvedActor) return fail('发起人须为主角或在队同伴',clean);
  const skill = gateSkill(check,skills);
  if (!skill) return fail('检定项不是有效技能、属性或豁免',clean);
  if (!gateLabel(target,160)) return fail('请填写明确、简短的检定目标',clean);
  if (!Number.isInteger(dc) || dc < 1 || dc > 35) return fail('DC 须为 1 至 35 的整数',clean);
  if (!diceModes.includes(mode)) return fail('检定模式须为常规、优势或劣势',clean);
  if (!trailingOk) return fail('检定请求须为正文末尾唯一完整的标签',cleanFallback,gateTrailingHardViolation(after,storyCheck.hasStory));
  return {ok:true,found:true,request:{actor:resolvedActor,check:skill.name,target,dc,mode},error:'',text:clean,hard:false};
}

function parseCheckRequest(text, options = {}) {
  const {ok, found, request, error, text:cleanText} = validateCheckRequest(text, options);
  return {ok, found, request, error, text:cleanText};
}

function isHardCheckViolation(text, options = {}) {
  return validateCheckRequest(text, options).hard;
}

function parseCheckIntent(text, {skills} = {}) {
  const match = String(text ?? '').trim().match(/^（(?:(?:蝌蚪共鸣|夺心魔权威) · )?尝试【([^【】/]+?)(?:\s*\/\s*([^【】/]+))?】检定，参考 DC ([1-9]\d?)(?: · (优势|劣势))?）(.+)$/u);
  if (!match) return null;
  const [,name,ability,number,mode='常规',body] = match;
  const skill = gateSkill(name,skills);
  const target = body.trim();
  if (!skill || (ability && ability !== skill.ability) || Number(number) > 35 ||
    !gateLabel(target,160) || /（(?:(?:蝌蚪共鸣|夺心魔权威) · )?尝试【/u.test(target)) return null;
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

function resolveD20Actor(state, actorName) {
  const name = typeof actorName === 'string' ? actorName.trim() : '';
  if (!name) return null;
  const player = state?.主角;
  const playerName = typeof player?.姓名 === 'string' ? player.姓名.trim() : '';
  const directComp = state?.同伴档案?.[name];
  if (name === '主角' || (player && playerName && name === playerName && (!directComp || directComp.位置 === '玩家扮演'))) {
    return player ? {isPlayer:true, key:'主角', raw:player} : null;
  }
  if (directComp) return {isPlayer:false, key:name, raw:directComp};
  const matched = Object.entries(state?.同伴档案 ?? {}).find(([, comp]) =>
    comp?.位置 === '在队' && typeof comp?.姓名 === 'string' && comp.姓名.trim() === name);
  return matched ? {isPlayer:false, key:matched[0], raw:matched[1]} : null;
}

function localD20Record(state,request,skills,gear,roll = rollDie, evidence = {}) {
  const resolved = resolveD20Actor(state,request.actor);
  if (!resolved || (!resolved.isPlayer && resolved.raw.位置 !== '在队') || resolved.raw.生命值?.当前 === 0) return null;
  const raw = resolved.raw;
  const actor = {...raw,...equipmentView(raw,gear ?? [])};
  const {value,score,ability} = actorCheckBonus(actor,request.check,skills);
  if (!Number.isInteger(score) || !Number.isInteger(value)) return null;
  const mode = gearCheckMode(actor,request.check,request.mode,ability);
  const firstRoll = applyHalflingLucky(actor,roll(20),roll);
  const values = [firstRoll.value];
  const luckyNotes = firstRoll.rerolled ? ['半身人幸运重掷自然 1（1→'+firstRoll.value+'）'] : [];
  if (mode !== '常规') {
    const secondRoll = applyHalflingLucky(actor,roll(20),roll);
    values.push(secondRoll.value);
    if (secondRoll.rerolled) luckyNotes.push('半身人幸运重掷自然 1（1→'+secondRoll.value+'）');
  }
  const face = checkDie(values[0],values[1],mode);
  const party = [state.主角,...Object.values(state.同伴档案 ?? {}).filter(x=>x.位置 === '在队')];
  const useGuidance = /(?:施放|施展|使用|加上|加个|施以)神导术/u.test(evidence.player ?? '') &&
    !/(?:不|别|无需|不要)(?:施放|施展|使用|加上|加个|施以)神导术/u.test(evidence.player ?? '') &&
    party.some(x => x.生命值?.当前 !== 0 && (x.已掌握法术与特性 ?? []).some(name=>/^神导术(?:$|[（(])/u.test(name)));
  if (useGuidance) values.unshift(roll(4));
  const target = !evidence.direct && resolved.isPlayer && typeof request.target === 'string' ?
    favourableTargetKey(request.target) : '';
  const specific = target.length > 1 && !/^(?:守卫|目标|当前目标|该目标|对方|敌人|某人|某物)$/u.test(target) &&
    favourableTargetKey(evidence.player ?? '').includes(target) && favourableTargetKey(evidence.reply ?? '').includes(target);
  const powerBonus = specific ? favourableBonus(state,target) : 0;
  const modifier = value + (useGuidance ? values[0] : 0) + powerBonus;
  const total = face+modifier;
  const displayActor = resolved.isPlayer ? actor.姓名 || '主角' : (actor.姓名 || resolved.key);
  const result = {发起人:displayActor,检定项:request.check,
    难度DC:request.dc,掷骰d20:face,修正值:modifier,总值:total,判定:checkOutcome(face,total,request.dc,actor),
    来源:'暗骰队列',模式:mode,后果摘要:['程序在叙事结果前结算',powerBonus ? '幸运的彼界 +'+powerBonus : '',...luckyNotes].filter(Boolean).join(' · '),
    ...(specific ? {目标:request.target} : {}), ...(useGuidance ? {神导术:true} : {})};
  const traitBurden = checkTraitBurden(actor,result);
  return {request:{...request,actor:resolved.key},result,values,traitBurden,...(powerBonus ? {luckyTarget:target,powerBonus} : {}),actorId:resolved.isPlayer ? 'player' : 'companion:'+resolved.key};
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
      // 已绑定的 1.0.2 旧书包含完整旧版规则；避免每轮再追加同义短版。
      const additions = [itemAcquisitionPrompt,sceneClockUpdateRule,temporaryAllyUpdateRule].filter(rule => {
        if (entry.content.includes(rule)) return false;
        if (rule === sceneClockUpdateRule) return !/【具体时间】只记正文已发生的时间变化。[^\n]+旧时间段仍可独立记录；普通对话不自动加时。/.test(entry.content);
        if (rule === temporaryAllyUpdateRule) return !/【临时友方】只在正文明确已经同行时登记[^\n]+确实参战时在当前遭遇登记同名友军和已有数值。/.test(entry.content);
        return true;
      });
      if (additions.length) lores.characterLore[index] = {...entry,content:[entry.content,...additions].join('\n\n')};
    }
    if (extra && entry.world === book && !entry.disable && typeof entry.content === 'string' &&
        entry.comment === '[mvu_update][mvu_plot] 变量最小更新核心') {
      const active = lores.characterLore[index];
      lores.characterLore[index] = { ...active,...(pendingCheck && {constant:true}),content:active.content+
        '\n【检定记账】只判断最新一条助手正文。若本楼停笔并等待 BG3CheckRequest 裁决，JSONPatch 必须是空数组 []。本楼不写最近检定、不推进冒险事件，也不写其他状态。下一楼实际写出结果后再结算。记录已完成的暗骰时，正文实用了神导术就填神导术:true，明确同一对象才填目标；不得猜骰面或补写剧情。'+
        (act2OpeningPrompt(state,playerMessage,false)? '\n'+act2OpeningPrompt(state,playerMessage,false):'') +
        (act2FullPrompt(state,playerMessage,false)? '\n'+act2FullPrompt(state,playerMessage,false):'') +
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
        act2OpeningPrompt(state,playerMessage,extraUpdate),
        act2FullPrompt(state,playerMessage,extraUpdate),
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

function buildCheckRequestOptions(state, skills = []) {
  const companions = Object.entries(state?.同伴档案 ?? {}).filter(([, actor]) => actor?.位置 === '在队');
  const companionAliases = Object.create(null);
  const partyNames = [];
  for (const [id, actor] of companions) {
    partyNames.push(id);
    const displayName = typeof actor?.姓名 === 'string' ? actor.姓名.trim() : '';
    if (displayName && displayName !== id) {
      partyNames.push(displayName);
      companionAliases[displayName] = id;
    }
  }
  const playerName = typeof state?.主角?.姓名 === 'string' ? state.主角.姓名.trim() : '';
  return { skills, partyNames, playerName, companionAliases };
}

function bindProgression({ on, first = on, host, helper, mvu, rules, events, readChannel, choiceInput, journalEnabled = () => true }) {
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
  const requestOptions = state => buildCheckRequestOptions(state,rules.skills ?? []);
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
        const a2Result=activeTrial(chat,(chat?.length??0)-1)?.record?.result ?? checkWrites.get(variables);
        const openingA2 = settleAct2Opening(withAllies,before?.stat_data,withAllies.冒险事件,message,reply,['失败','大失败'].includes(a2Result?.判定));
        const a2 = settleAct2Full(openingA2,before?.stat_data,withAllies.冒险事件,message,reply,['失败','大失败'].includes(a2Result?.判定));
        variables.stat_data = reconcilePartyAdventure(advanceFactionsAfterUpdate(a2,before?.stat_data),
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
    ...(events?.CHAT_CHANGED && choiceInput ? [on(events.CHAT_CHANGED,()=>clearChoiceDraft(choiceInput()))] : []),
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
      const varsNow = helper.getVariables?.(scope);
      const existing = varsNow?.[directRollKey];
      const existingPending = varsNow?.[d20PendingKey];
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
      const keepPending = ([id]) => {
        const match = /^(\d+):(\d+):[0-9a-z]+$/.exec(id);
        if (!match) return false;
        const idx = Number(match[1]);
        const swipe = Number(match[2]);
        if (idx >= chat.length) return false;
        const row = chat[idx];
        if (!row || row.is_user || row.is_system) return false;
        return (row.swipe_id ?? 0) !== swipe || d20Branch(chat,idx) === id;
      };
      const directStale = existing && !Object.entries(existing).every(keep);
      const pendingStale = existingPending && !Object.entries(existingPending).every(keepPending);
      if (!directStale && !pendingStale) return;
      try {
        helper.updateVariablesWith(vars => {
          const next = {...vars};
          let changed = false;
          if (vars?.[directRollKey]) {
            const kept = Object.entries(vars[directRollKey]).filter(keep);
            if (kept.length !== Object.keys(vars[directRollKey]).length) {
              if (kept.length) next[directRollKey] = Object.fromEntries(kept);
              else delete next[directRollKey];
              changed = true;
            }
          }
          if (vars?.[d20PendingKey]) {
            const kept = Object.entries(vars[d20PendingKey]).filter(keepPending);
            if (kept.length !== Object.keys(vars[d20PendingKey]).length) {
              if (kept.length) next[d20PendingKey] = Object.fromEntries(kept);
              else delete next[d20PendingKey];
              changed = true;
            }
          }
          return changed ? next : vars;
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
            let savedRecord = helper.getVariables(scope)?.[d20PendingKey]?.[key];
            if (!savedRecord) {
              helper.updateVariablesWith(vars => {
                if (vars[d20PendingKey]?.[key]) { savedRecord = vars[d20PendingKey][key]; return vars; }
                const record = localD20Record(trial.before,parsed.request,rules.skills ?? [],rules.effectCatalog?.weaponsAndArmor,
                  undefined,{player:trial.player.mes,reply:parsed.text});
                if (!record) return vars;
                savedRecord = record;
                return pendingD20Values(vars,key,record);
              },scope);
            }
            if (savedRecord) trial.pending = {key,record:savedRecord};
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
      const row = chat?.[index];
      const trial = activeTrial(chat,index);
      if (trial && row && !row.is_user && !row.is_system && row.mes?.length > 4) {
        trial.reply ??= {row,swipe:row.swipe_id ?? 0};
        if (trial.review && voluntaryD20(trial.before,trial.player?.mes) && !mixedStory(chat) &&
            helper.getVariables && helper.updateVariablesWith) {
          const key = d20Branch(chat,index);
          const existing = key && helper.getVariables(scope)?.[d20PendingKey]?.[key];
          if (key && !existing) {
            const parsed = parseCheckRequest(row.mes ?? '',requestOptions(trial.before));
            if (parsed.ok) {
              helper.updateVariablesWith(vars => {
                if (vars[d20PendingKey]?.[key]) return vars;
                const record = trial.pending?.record ?? localD20Record(trial.before,parsed.request,rules.skills ?? [],
                  rules.effectCatalog?.weaponsAndArmor,undefined,{player:trial.player.mes,reply:parsed.text});
                if (!record) return vars;
                const next = pendingD20Values(vars,key,record);
                if (trial.pending?.key && trial.pending.key !== key && next[d20PendingKey]) {
                  const map = {...next[d20PendingKey]};
                  delete map[trial.pending.key];
                  next[d20PendingKey] = map;
                }
                return next;
              },scope);
            }
          }
        }
      }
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
      const journalHost = host();
      const chat = journalHost?.chat;
      // Native Generate has not yet read/cleared the composer or applied
      // USER_INPUT regex. Capture only an unedited current choice, not its die.
      const draft = type==='normal' && !options?.automatic_trigger ? takeChoiceDraft(choiceInput?.(),chat) : undefined;
      const readerPromptId = 'bg3-story-reader-protocol';
      const readerInitiallyEnabled = type !== 'continue' && journalEnabled(journalHost);
      if (!readerInitiallyEnabled) helper.uninjectPrompts?.([readerPromptId]);
      const replacing = ['regenerate','swipe'].includes(type);
      d20Turn = undefined;
      diceTurn = undefined;
      const extraUpdate = readChannel && await readChannel() === '额外模型解析';
      if (host()?.chat !== chat || options?.signal?.aborted) return;
      const readerEnabled = type !== 'continue' && journalEnabled(host());
      if (readerInitiallyEnabled && !readerEnabled) helper.uninjectPrompts?.([readerPromptId]);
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
      if (readerEnabled) prompts.push({id:readerPromptId,role:'system',position:'in_chat',depth:0,
        should_scan:false,content:BG3_STORY_READER_PROMPT});
      const d20Prompt = content => ({id:'bg3-d20-adjudication',role:'system',position:'in_chat',depth:0,should_scan:false,content});
      gatePrompt?.uninject();
      gatePrompt = undefined;
      if (events.MESSAGE_SENT && events.MESSAGE_RECEIVED && type !== 'continue' && chat) {
        const pendingKey = d20Branch(chat,index);
        const storedRoll = pendingKey && stored?.[d20PendingKey]?.[pendingKey];
        const pendingCheck = parseCheckRequest(chat[index]?.mes ?? '',requestOptions(state));
        const pendingText = pendingCheck.found;
        const sharedDice = prompts.find(prompt=>prompt.id === 'bg3-v7-dice-queue');
        prompts = prompts.filter(prompt=>prompt !== sharedDice);
        const prepare = row => {
          let prompt = sharedDice;
          const continuation = isD20ContinuationInput(row?.mes);
          const hasStoredPending = Boolean(pendingText && storedRoll);
          const blockingPending = hasStoredPending || (pendingText && continuation);
          if (!isFirstOpeningTurn(chat) && (blockingPending || voluntaryD20(state,row?.mes))) {
            const ownTrait = linesOf(queues[pendingRollNote]).length > 0;
            const ready = hasStoredPending && continuation ? storedRoll : null;
            const actionText = row?.mes?.trim();
            const fromDraft = draft?.nativeRead && !draft.cancelled && draft.index===index && chat[index]===draft.row &&
              (chat[index].swipe_id??0)===draft.swipe && chat[index].mes===draft.mes &&
              chat[index+1]===row && actionText===draft.body;
            const candidate = fromDraft ? draft.text : actionText;
            const priorChoice = !ready && !ownTrait && row && parseCheckIntent(candidate,requestOptions(state));
            const fromCard = priorChoice &&
              parseChoiceBlock(readChoicePayload(chat[index]?.mes ?? ''),rules.skills ?? [])
                .some(choice=>(choice.kind === '检定' || (choice.kind === '蝌蚪' && Boolean(choice.dc))) &&
                  formatChoiceInputText(choice) === candidate);
            let ticket;
            if (!ready && !ownTrait && row && pendingKey) {
              const key = pendingKey+':'+chat.indexOf(row);
              const input = row.mes;
              const date = row.send_date ?? null;
              const cached = directRolls.get(row);
              const saved = cached?.key === key ? cached : replacing ? stored?.[directRollKey]?.[key] : null;
              if (saved?.key === key && saved.input === input && saved.date === date) {
                ticket = saved.record;
                if (cached !== saved) directRolls.set(row,saved);
              }
              if (!ticket && fromCard) {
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
            const record = ticket || ready;
            d20Turn = {chat,player:row,before:state,review:!blockingPending && !ticket && !ownTrait,
              record:record || undefined,hold:Boolean(blockingPending && !record)};
            if (record) prompt = d20Prompt(buildCheckContinuation(record.request,record.result)+
              ' 本回合以已锁定结果为准，不能重掷或再次提交检定。'+
              (extraUpdate ? '' : ' 保留常规结算；即使没有其他变量变化，也按本次确认结果提交一笔最近检定 replace，程序会换成本地记录。'));
            else if (blockingPending) prompt = d20Prompt(hasStoredPending ?
              '上一条裁决待落实。不要叙述此次结果或变动状态；请提醒玩家发送“继续”。' :
              '上一条检定请求无有效程序骰据。不可编写成功或失败，也不要改状态；请提示重新生成上一条检定请求，或直接输入新行动继续。');
            else if (ownTrait) prompt = d20Prompt('本轮玩家已有确认的检定结果；对该行动只写对应后果，不再次要求检定或掷骰。');
            else prompt = d20Prompt(D20_GATE_PROMPT+'本提示优先于旧式暗骰、选择栏和结算协议。');
          } else d20Turn = undefined;
          if (draft) clearChoiceDraft(choiceInput?.());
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

function bg3JournalScopeKey(ctx) {
  const scope = String(ctx?.groupId ?? ctx?.characters?.[ctx?.characterId]?.avatar ?? 'bg3');
  return 'bg3.journal.v1:bg3:' + scope;
}

function bg3JournalEnabled(win,ctx) {
  try { return JSON.parse(win.localStorage.getItem(bg3JournalScopeKey(ctx)))?.enabled !== false; }
  catch { return true; }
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
  const token = storyScan(/<!--|<\s*(\/?)\s*(bg3-story|(?:thinking|think|reasoning|analysis)(?:[_-][\w-]+)?|summary|comment|bbs_start|bbs_end|imgthink|image|bg3_choices|BG3CheckRequest|BG3CheckResult|UpdateVariable|JSONPatch|StatusPlaceHolderImpl|details|example|pre|code)\b[^<>\n]{0,200}>|\x60{1,}|~{3,}|image###/);
  let match;
  while ((match = storyNext(token,raw))) {
    if (/^(?:!\[|<img\s)/i.test(match[0])) continue;
    let end = token.lastIndex;
    const start = match.index, name = (match[2] || '').toLowerCase();
    if (match[0] === '<!--') {
      const close = raw.indexOf('-->', end);
      end = close < 0 ? raw.length : close + 3;
      events.push({start,end,kind:'html-comment'});
      token.lastIndex = end;
      continue;
    }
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
        const bound = new RegExp((['example','pre','code'].includes(name) ? '' : '<!--|') + '<\\s*(/?)\\s*' + name + '\\b[^<>\\n]{0,200}>','gi');
        bound.lastIndex = end;
        let pair, depth = 1;
        while ((pair = bound.exec(raw))) {
          if (pair[0] === '<!--') {
            const close = raw.indexOf('-->', bound.lastIndex);
            bound.lastIndex = close < 0 ? raw.length : close + 3;
            continue;
          }
          if (pair[1]) depth--;
          else if (!/\/\s*>$/.test(pair[0])) depth++;
          if (!depth) break;
        }
        end = depth ? raw.length : bound.lastIndex;
      }
      if (['updatevariable','jsonpatch','bg3_choices','bg3checkrequest','bg3checkresult','statusplaceholderimpl'].includes(name)) kind = 'machine';
    }
    token.lastIndex = end;
    events.push({start,end,kind,name});
  }
  return events;
}

// Details and optional folded previews may contain displayed code samples.
function storyWithoutComments(text) {
  const scan=/<!--|<(pre|code|example)\b[^<>\n]*>|\x60+|~{3,}/gi;
  const parts=[];
  let cursor=0,m;
  while((m=scan.exec(text))) {
    const start=scan.lastIndex;
    if(m[0]==='<!--') {
      parts.push(text.slice(cursor,m.index));
      const close=text.indexOf('-->',start);
      scan.lastIndex=cursor=close<0?text.length:close+3;
    } else if(m[1]) {
      const close=new RegExp('</'+m[1]+'\\s*>','gi');
      close.lastIndex=start;
      scan.lastIndex=close.test(text)?close.lastIndex:text.length;
    } else {
      const close=text.indexOf(m[0],start);
      if(close>=0) scan.lastIndex=close+m[0].length;
      else if(m[0].length>=3) scan.lastIndex=text.length;
    }
  }
  parts.push(text.slice(cursor));
  return parts.join('');
}

// An exact lower-case, unpaired and attribute-free element internal to uninterrupted
// prose is treated as a transparent writer anchor. Ambiguous quoted/escaped text,
// reserved HTML/protocol tags and line-boundary markers remain literal. This is a
// presentation policy, not proof that the writer did not intend literal angle text.
const storyReserved = new Set('a abbr address area article aside audio b base bdi bdo blockquote body br button canvas caption cite col colgroup content data datalist dd del details dfn dialog div dl dt em embed fieldset figcaption figure footer form game h1 h2 h3 h4 h5 h6 head header hgroup hr html i iframe img input ins kbd label legend li link main map mark menu meta meter nav noscript object ol optgroup option output p picture portal pre progress q rp rt ruby s samp script search section select slot small source span strong style sub summary sup table tbody td template textarea tfoot th thead time title tr track u ul var video wbr svg math'.split(' '));

function storyTransparentAnchors(text, closed) {
  return text.split(/(\r\n?|\n)/u).map(line => {
    if (/[「」『』《》〈〉“”‘’«»"'\\]/u.test(line)) return line;
    return line.replace(/(?<=\p{Script=Han})<([a-z][a-z0-9-]{0,31})>(?=\p{Script=Han})/gu, (all, key) =>
      storyReserved.has(key) || key.startsWith('bg3-') || closed.has(key) ? all : '');
  }).join('');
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

// Only the ordinary prose stream supplies image slots. Never execute attributes,
// treat alt text as evidence, or mine a prompt/quoted example for a URL.
const storyWritten = /<img[ \t]|!\[[^\[\]\r\n]*\]\(([^<>()\s]+(?:\([^()\s]*\)[^<>()\s]*)?)(?:[ \t]+"[^"\r\n]*")?\)/gi;
function storyScan(pattern) {
  return new RegExp(pattern.source+'|'+storyWritten.source,'gi');
}
function storyNext(re,text) {
  let m;
  while ((m=re.exec(text))) {
    if (!/^<img\s/i.test(m[0])) return m;
    // Quotes in a tag can contain '>' and even a displayed protocol example.
    let quote='';
    for (let i=re.lastIndex;i<text.length;i++) {
      const c=text[i];
      if (c==='\n'||c==='\r') break;
      if (quote) { if (c===quote) quote=''; }
      else if (c==='"'||c==="'") quote=c;
      else if (c==='<') break;
      else if (c==='>') {
        re.lastIndex=i+1;
        m[0]=text.slice(m.index,re.lastIndex);
        return m;
      }
    }
  }
}
function storyWithoutImages(text) {
  const re=new RegExp(storyWritten);
  let cursor=0,m,s='';
  while ((m=storyNext(re,text))) {
    s+=text.slice(cursor,m.index)+'\n';
    cursor=re.lastIndex;
  }
  return s+text.slice(cursor);
}
function storyIllustrated(text,blocks) {
  const re=new RegExp(storyWritten);
  let cursor=0,m;
  while ((m=storyNext(re,text))) {
    const prior=text.slice(cursor,m.index);
    if (/[「『“《][^」』”》]*$|\\$/u.test(prior) || prior.split('"').length%2===0) continue;
    if (prior.trim()) blocks.push(storyProse(prior.trim()));
    const tag=m[0];
    const attr=!m[1] && Array.from(tag.matchAll(/\s([^\s=<>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+))/g))
      .find(a=>a[1].toLowerCase()==='src');
    const src=m[1] || (attr && (attr[2] ?? attr[3] ?? attr[4])) || '';
    blocks.push({type:'image',src:src.replace(/&amp;/gi,'&'),text:'插图'});
    cursor=m.index+tag.length;
  }
  if (text.slice(cursor).trim()) blocks.push(storyProse(text.slice(cursor).trim()));
}
function storyPlain(lines, blocks) {
  for (const raw of lines.split(/\r\n?|\n/u)) {
    const text = raw.trim();
    if (!text) continue;
    const m = text.match(/^(?:\{([^{}<>\n]{1,64})\}|【([^【】<>\n]{1,64})】)\s*(?:（([^（）\n]{1,80})）)?\s*[:：]?\s*(?:「(.*?)」|『(.*?)』|“(.*?)”|"([^"]*?)")(.*)$/u);
    if (m && (m[1] || m[2]).trim()) {
      blocks.push({type:'dialogue',name:(m[1] || m[2]).trim(),text:m[4]||m[5]||m[6]||m[7]||'',note:m[3]||'',translation:'',lang:''});
      if (m[8].trim()) storyIllustrated(m[8].trim(),blocks);
    } else if (/^\*{3}(?:\s|[·・•]|$)/u.test(text)) {
      blocks.push({type:'separator',text:text.slice(3).replace(/^\s*[·・•]?\s*/u,'')});
    } else storyIllustrated(text,blocks);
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
function storyParseSegment(segment, parsed, cleanPlain) {
  const tag = storyScan(/<(\/?)bg3-(env|tone|translation|action|item|trade|status|scene|time|quest|letter|notice|check-display)\b([^<>\n]{0,800})>/);
  const {blocks} = parsed;
  let cursor = 0, pending = null, m;
  const visible = [];
  function literal(s) {
    parsed.degraded = true;
    if (s.trim()) blocks.push(storyProse(s.trim(),true));
  }
  while ((m = storyNext(tag,segment))) {
    if (!m[2]) continue;
    const name = m[2].toLowerCase();
    const rawValue = segment.slice(cursor,m.index);
    const value = pending ? rawValue : cleanPlain(rawValue);
    visible.push(value,m[0]);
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
  const tail = pending ? segment.slice(cursor) : cleanPlain(segment.slice(cursor));
  if (pending) literal(pending.raw + tail);
  else storyPlain(tail,blocks);
  visible.push(tail);
  return visible.join('');
}

function parseStoryReaderImpl(raw, evidence = null) {
  raw = typeof raw === 'string' ? raw : '';
  const parsed = {ok:false,reason:'missing',body:'',prefix:'',suffix:'',start:-1,end:-1,
    env:{place:'',time:'',weather:''},tone:'',blocks:[],degraded:false};
  const events = storyRegions(raw);
  const roots = events.filter(x=>['open','close','invalid'].includes(x.kind));
  const open = roots[0], close = roots[1];
  const valid = roots.length === 2 && open.kind === 'open' && close.kind === 'close';
  const machines = valid ? events.filter(x=>x.kind === 'machine' && x.start >= open.end && x.start < close.start) : [];
  const only = machines[0];
  // An invisible comment after a tail choice does not turn it into prose.
  let afterChoices = only?.end ?? 0;
  const tailGap = [];
  if (valid && only) {
    for (const event of events) {
      if (event.kind !== 'html-comment' || event.start < afterChoices || event.end > close.start) continue;
      tailGap.push(raw.slice(afterChoices,event.start));
      afterChoices = event.end;
    }
    tailGap.push(raw.slice(afterChoices,close.start));
  }
  const tailChoices = machines.length === 1 && only.name === 'bg3_choices' && only.end <= close.start &&
    !tailGap.join('').trim() && events.filter(x=>x.name === 'bg3_choices').length === 1;
  const choicesText = tailChoices ?
    /^<bg3_choices\s*>([\s\S]*?)<\/bg3_choices\s*>$/i.exec(raw.slice(only.start,only.end))?.[1] : '';
  if (choicesText?.trim() && !/<\s*\/?\s*(?:bg3-story|bg3_choices|BG3CheckRequest|BG3CheckResult|UpdateVariable|JSONPatch|StatusPlaceHolderImpl)\b/i.test(choicesText)) {
    parsed.inlineChoices = {start:only.start,end:only.end};
  }
  const mixed = machines.length > 0 && !parsed.inlineChoices;
  const start = valid ? open.end : 0, end = valid ? parsed.inlineChoices?.start ?? close.start : raw.length;
  if (valid) {
    parsed.start = open.start;
    parsed.end = close.end;
    parsed.prefix = raw.slice(0,open.start);
    parsed.suffix = raw.slice(close.end);
    // UI affordances use the same scanner as the story envelope; otherwise markers
    // inside a hidden comment could independently reopen a preview or flag a roll.
    parsed.thoughts = events.filter(x=>x.end <= open.start &&
      x.kind === 'private' && /^(?:think|thinking|reasoning)$/.test(x.name)).slice(0,2)
      .map(x=>/^<(think|thinking|reasoning)\b[^>]*>([\s\S]{0,30000}?)<\/\1\s*>$/i.exec(raw.slice(x.start,x.end))?.[2])
      .filter(Boolean).map(storyWithoutComments);
    parsed.pendingCheck = events.some(x=>x.start >= close.end && x.kind === 'machine' &&
      x.name === 'bg3checkrequest' && /^<BG3CheckRequest\s*>/i.test(raw.slice(x.start,x.end)) &&
      /^[\t ]*$/.test(raw.slice(Math.max(close.end,raw.lastIndexOf('\n',x.start-1)+1),x.start)));
    parsed.ok = !mixed;
    parsed.reason = mixed ? 'machine-inside' : '';
  } else if (roots.length) parsed.reason = roots.length > 2 ? 'ambiguous' : 'malformed';
  let cursor = start;
  const pieces = [];
  const closed = new Set(Array.from(raw.matchAll(/<\s*\/\s*([a-z][a-z0-9-]*)\s*>/gi), m => m[1].toLowerCase()));
  // Do not use presentation cleanup to manufacture evidence, repair a malformed
  // card payload, or alter the raw fallback. Raw source offsets are unchanged.
  const cleanPlain = evidence ? (s=>s) : (s=>storyTransparentAnchors(s,closed));
  function normal(s) {
    if (evidence) evidence.push(s);
    pieces.push(parsed.ok ? storyParseSegment(s,parsed,cleanPlain) : s);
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
      const visible=event.name==='details'?storyWithoutComments(marker):marker;
      pieces.push(visible);
      if (parsed.ok) parsed.blocks.push(storyProse(visible,true));
    } else pieces.push('\n');
    if (evidence) evidence.push('\n');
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

function parseStoryReader(raw) {
  return parseStoryReaderImpl(raw);
}

// For legacy evidence checks only: an item/trade sticker, a quotation or a
// displayed die is never by itself evidence of what happened in the story.
// The original message must remain the source for control/patch processing.
function storyReaderNarrative(raw) {
  const evidence = [];
  const parsed = parseStoryReaderImpl(raw,evidence);
  if (!parsed.ok) return parsed.reason === 'missing' && !/<\s*\/?bg3-/i.test(parsed.body) ?
    storyWithoutImages(evidence.join('')).trim().replace(/<\/?[a-z][\w:-]*(?:\s[^<>]*)?>/gi,'') : '';
  return parsed.blocks.filter(b => b.type === 'action' || (b.type === 'prose' && !b.literal && !b.style))
    .map(b=>storyWithoutImages(b.text)).join('\n');
}

// Rendering instructions only; this is not an MVU rule or a second model.
const BG3_STORY_READER_PROMPT = [
  '【博德之门3 · 正文显示协议】剧情回复使用一对独占行的 <bg3-story> 与 </bg3-story>。开局表单、纯设置和指令问答不包裹。预设如有 game/content 外壳，正文根块可位于其内，但不得重复包裹。预设要求的写作锚点、HTML 注释或其他侧栏、状态块放在 <bg3-story> 外，不穿插在正文段落之间。正文仍按现有 DM 规则，不替玩家决定。',
  '自然段写旁白；角色对话独占一行：{影心}「先看看门锁。」；同一角色用一致的已知称呼。玩家确实已说出的台词才可显示。仅在玩家要求双语时，于该对白后附 <bg3-translation lang="en">译文</bg3-translation>（en/ja/ko/de）。心理独白用全角括号；不额外输出思考链。',
  '以下均可缺省，只有发生才用，每个标签独占一行，禁止嵌套：<bg3-env>地点类型|时间|天气</bg3-env>（时间沿用 stat_data.世界与场景.具体时间，未记录时回退到 stat_data.世界与场景.时间段；露天地表天气可用晴/阴/雨/雷雨/雪/雾/沙尘/大风，阿弗纳斯/螺壳舰/幽暗地域/墓穴等非露天地表场景填写实际气氛如火烬/幽暗或留空，不要硬写晴），<bg3-tone>短气氛</bg3-tone>；小转场用 *** · 场景名；重要转场用 <bg3-scene>地点|说明</bg3-scene>。实际发生的时间跳转可用 <bg3-time>日期和24小时钟点|说明</bg3-time>，未知的部分留空；跨日从正文交代并同步日数。',
  '关键招式实际发动才写 <bg3-action type="fire" name="火焰箭" actor="盖尔" power="2" result="hit">换行、真实动作正文、换行</bg3-action>。类型：sword/bow/martial/water/fire/ice/earth/wind/thunder/shadow/poison/heal/detox/holy/barrier/summon/artifact/magic；力度1/2/3，攻击结果hit/crit/block/miss，拿不准省略，不因演出假造结果。每条至多三段。检定仅在程序已有当前行动裁决时，在尝试和后果之间独立写空标记 <bg3-check-display/>，不重复骰点。',
  '物品 <bg3-item>内写独立一行 JSON：{"name":"旧短剑","kind":"sword","quality":"unknown","status":"discovered","quantity":1,"description":"缺了一角"}，也可用数组，独立行闭合。状态 obtained/discovered/identified；未鉴定不得泄露品阶、真名或属性。交易 <bg3-trade> 内写 {"with":"商人","give":"6 金币","get":[{"name":"治疗药水","quantity":1}],"note":"已议价"}，独立行闭合；不写推测余额。两种标签都不能作为 MVU 入账证据；实际拾取、交易须用普通旁白明确写出角色与动作。',
  '状态 <bg3-status>角色|受伤/恢复/异常/增益/消耗/成长|结果</bg3-status>，任务 <bg3-quest>接取/更新/完成/失败|任务名|说明</bg3-quest>；只写实际事件。书面原文放 <bg3-letter from="署名" to="收信人"> 或 <bg3-notice title="标题" from="发布者"> 的独立开闭行之间。已有插件插图标记保留在正文段落之间，不发明 URL；只使用已经启用的插件要求的格式。',
  '不要输出任意 HTML、脚本、代码围栏或模板宏。最后一段正文结束后，单独一行写 </bg3-story>。闭合后才另起一行写 <bg3_choices>，整块抉择栏留在正文外。等待裁决时按本卡规则，只在正文后给 <BG3CheckRequest>，不给结果、选项和变量更新。状态栏占位与 <UpdateVariable> 也放在正文外，变量更新由当前通道决定是否输出并置于末尾。正文标签不改剧情约束、MVU 或 D20 优先级。',
].join('\n');


const storyReaderBundle = (() => {

// Read-only interface to the host. Message and MVU content are never edited here.
const readerStart = '.bg3-story-edge-start,.custom-bg3-story-edge-start';
const readerEnd = '.bg3-story-edge-end,.custom-bg3-story-edge-end';
const readerChoiceStart = '.bg3-reader-choice-edge-start,.custom-bg3-reader-choice-edge-start';
const readerChoiceEnd = '.bg3-reader-choice-edge-end,.custom-bg3-reader-choice-edge-end';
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
function readerBounds(box, inlineChoices) {
  const starts = box.querySelectorAll(readerStart), ends = box.querySelectorAll(readerEnd);
  if (starts.length !== 1 || ends.length !== 1 || starts[0].closest('pre,code') || ends[0].closest('pre,code')) return null;
  const start = readerSection(starts[0],box), end = readerSection(ends[0],box);
  if (!start || !end || start === end || !start.contains(starts[0]) || !end.contains(ends[0])) return null;
  const nodes = [];
  for (let n=start.nextSibling; n; n=n.nextSibling) {
    if (n===end) {
      if (!inlineChoices) return {start,end,nodes};
      const first = box.querySelectorAll(readerChoiceStart), last = box.querySelectorAll(readerChoiceEnd);
      if (first.length !== 1 || last.length !== 1) return null;
      const beforeChoice = nodes.indexOf(readerSection(first[0],box));
      const afterChoice = nodes.indexOf(readerSection(last[0],box));
      if (beforeChoice < 0 || afterChoice <= beforeChoice + 1 ||
          nodes.slice(afterChoice + 1).some(node => node.nodeType !== 3 || node.textContent.trim())) return null;
      // Leave the card's rendered choice where the host created it. Reparenting
      // the choice iframe can reload it and clear its pending interaction.
      return {start,end,nodes:nodes.slice(0,beforeChoice)};
    }
    nodes.push(n);
  }
  return null;
}
const readerControl='iframe,button,form,input,select,textarea,details,summary,canvas,svg,video,audio,object,embed,progress,[role],[tabindex],[contenteditable],[onclick]';
function readerHas(node,selector) {
  return node.nodeType===1 && (node.matches(selector) || node.querySelector(selector));
}

// Align monotone prose anchors, not the number of images. A card can own many
// nodes, or just a loading label. Uncertain interactive spans stay native.
function readerCuts(nodes,{blocks,body}) {
  if (!blocks.some(b=>b.type==='image')) {
    const index=nodes.findIndex(n=>readerHas(n,readerControl));
    if (index<0) return [];
    return index && nodes.slice(index).every(n=>readerHas(n,readerControl)||!n.textContent.trim()) ?
      [[blocks.length,index,nodes.length-1]] : null;
  }
  const plain=s=>s.replace(/[\s*_"「」“”]/gu,'');
  const source=plain(body);
  const rows=nodes.map(n=>{
    const text=n.nodeType===8?'':n.textContent.trim();
    const control=readerHas(n,readerControl);
    const raw=!control && !readerHas(n,'img[src],img[srcset]') && /image###|^<image\b|^<img\s|^!\[/i.test(text);
    const label=plain(text);
    const widget=control || !raw && (readerHas(n,'img[src],img[srcset],picture,[style],div[class],span[class]') ||
      label && !source.includes(label) && !n.matches?.('pre,code'));
    return {control,raw,label,widget};
  });
  const cuts=[];
  let start=0, slots=[];
  for (let i=0;i<=blocks.length;i++) {
    const block=blocks[i];
    if (block?.type==='image') { slots.push(i); continue; }
    let end=rows.length;
    if (block) {
      const anchor=plain(block.text||'');
      if (!anchor) continue;
      end=start;
      while (end<rows.length && !rows[end].label.includes(anchor)) end++;
      if (end===rows.length) continue;
      if (rows[end].control) return null;
    }
    if (slots.length) {
      const group=[];
      for (let j=start;j<end;j++) if (rows[j].widget || rows[j].raw) group.push(j);
      if (slots.length===1) {
        const live=group.filter(j=>rows[j].widget);
        if (live.length) {
          if (group.some(j=>rows[j].raw && j>live[0] && j<live.at(-1))) return null;
          cuts.push([slots[0],live[0],live.at(-1)]);
        }
      } else if (group.some(j=>rows[j].widget)) {
        if (group.length!==slots.length) return null;
        group.forEach((j,k)=>{ if (rows[j].widget) cuts.push([slots[k],j,j]); });
      }
      slots=[];
    }
    start=end+1;
  }
  if (rows.some((r,i)=>r.control && !cuts.some(([,a,b])=>a<=i && i<=b))) return null;
  return cuts;
}

// A plugin can hydrate inside our hidden wrapper. Only the browser's state-
// preserving move is safe for a connected frame. Older hosts can instead keep
// that synthetic parent as a transparent container.
function readerUnwrap(native) {
  if (!native.parentNode) return;
  const parent=native.parentNode;
  if (!native.querySelector('iframe')) return native.replaceWith(...native.childNodes);
  native.hidden=false;
  native.removeAttribute('class');
  native.style.display='contents';
  if (!parent.moveBefore || !native.isConnected) return;
  while (native.firstChild) parent.moveBefore(native.firstChild,native);
  native.remove();
}

function storyPortraitOptions(catalog, originals, blocks, state, chapter, visualEvidence) {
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
    if (!isPlayer && chapter === '第二幕' && bg3Act2Index.nameKey(speaker)) {
      const npc = bg3Act2Index.resolve(speaker,state,visualEvidence);
      avatars[name] = npc?.src || '';
      if (!npc) continue;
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

function bindStoryReader({win,host,mvu,listen,events,parse,render,mountFx,css,avatars,alternatePortraits={},skillBanners={},trustedAvatars,branchKey,checkBranches,pendingCheckStatus}) {
  const doc=win.document;
  const records=new Map(), pending=new Set(), retryTimers=new Set();
  let alive=true, style, observer, observed, job, currentChat, currentId, currentScope, all=true;
  const localStyle=()=>{
    if (style?.isConnected) return;
    style=doc.createElement('style');
    style.textContent=css+'\n.bg3-story-native[hidden],.bg3-check-pending-note[hidden],.bg3-story-pending-hidden[hidden]{display:none!important}.bg3-story-edge-start,.bg3-story-edge-end{display:none!important}';
    doc.head.append(style);
  };
  const collectPendingNotes=box=>{
    const found=[];
    const inside=el=>Boolean(el?.closest?.('.bg3-story-mount,.bg3-story-native'));
    for (const el of box.querySelectorAll?.('.bg3-check-pending-note')??[]) {
      if (!inside(el)) found.push(el);
    }
    for (const el of box.querySelectorAll?.('p,div,blockquote,aside,span,strong')??[]) {
      if (inside(el) || found.some(item=>item===el || item.contains?.(el))) continue;
      if (el.getAttribute?.('class')?.trim()) continue;
      const text=(el.textContent??'').trim();
      if (/^🎲\s*本次行动待裁决.{0,80}$/u.test(text)) found.push(el);
    }
    return found;
  };
  const reset=(box)=>{
    const old=records.get(box);
    if (!old) return;
    records.delete(box);
    for (const note of old.hiddenNotes??[]) {
      note.hidden=false;
      note.classList?.remove('bg3-story-pending-hidden');
    }
    for (const {ui,root,native} of old.parts) {
      try { ui?.destroy?.(); } catch {}
      readerUnwrap(native);
      root.remove();
    }
  };
  const latestId=chat=>chat?.findLastIndex(row=>!row.is_user&&!row.is_system) ?? -1;
  const stat=id=>{
    try {
      if (id>=0) return mvu()?.getMvuData?.({type:'message',message_id:id});
    } catch {}
  };
  const go=(ctx,id,force=false)=>{
    if (!bg3JournalEnabled(win,ctx)) return;
    const chat=ctx?.chat,row=chat?.[id],floor=observed?.querySelector('.mes[mesid="'+id+'"]'),box=floor?.querySelector('.mes_text');
    if (!row || row.is_user || row.is_system || !box) return;
    if (box.closest('.mes')!==floor || floor.querySelector('.edit_textarea') || box.closest('.is-editing')) {reset(box);return;}
    const old=records.get(box);
    if (old?.parts.some(p=>p.root.parentNode!==box || p.native.parentNode!==box)) reset(box);
    // The original view stays in place until both rendered markers and a valid story exist.
    if (!box.querySelector(readerStart) || !box.querySelector(readerEnd)) {reset(box);return;}
    const text=String(row.mes??'');
    const rootOld=records.get(box);
    const parsed=rootOld?.text===text ? rootOld.parsed : parse(text);
    if (!parsed.ok) {reset(box);return;}
    const bounds=readerBounds(box,parsed.inlineChoices);
    if (!bounds) {reset(box);return;}
    const swipe=row.swipe_id??0,history=id!==latestId(chat);
    const snapshot=stat(id)?.stat_data;
    let priorId=id-1;
    while (priorId>=0 && (chat[priorId].is_user || chat[priorId].is_system)) priorId--;
    const before=stat(priorId)?.stat_data;
    const parts=rootOld?.parts??[];
    const nodes=bounds.nodes.flatMap(n=>parts.some(p=>p.root===n)?[]:parts.some(p=>p.native===n)?[...n.childNodes]:[n]);
    const cuts=readerCuts(nodes,parsed);
    if (!cuts) {reset(box);return;}
    const spans=[];
    let from=0,first=0;
    for (const [to,start,end] of [...cuts,[parsed.blocks.length,nodes.length,nodes.length]]) {
      if (from>parsed.blocks.length) break;
      const blocks=parsed.blocks.slice(from,to),children=nodes.slice(first,start);
      const images=blocks.some(b=>b.type==='image') ? readerNativeImages(children,win) : [];
      spans.push({blocks,children,images,from,first});
      from=to+1;
      first=end+1;
    }
    const scope=bg3JournalScopeKey(ctx).slice('bg3.journal.v1:'.length);
    const hasPendingTag=parsed.pendingCheck===true;
    const isGenerating=!history && doc.body?.dataset?.generating==='true';
    const pendingInfo=hasPendingTag && pendingCheckStatus ? pendingCheckStatus(chat,id,snapshot??before) : null;
    const waiting=hasPendingTag;
    let pendingMode=false, pendingError='';
    if (hasPendingTag) {
      if (!pendingInfo || pendingInfo.state==='ready') pendingMode=true;
      else if (isGenerating && (pendingInfo.state==='missing' || (pendingInfo.state==='invalid' && !pendingInfo.hard))) pendingMode='checking';
      else pendingError=pendingInfo.error || '尚未生成有效程序骰据';
    }
    const keyForBranch=branchKey?.(chat,id);
    const checkDetail=keyForBranch && checkBranches?.()?.[keyForBranch]===true ? storyCheckDetail(snapshot,id,swipe) : undefined;
    const check=checkDetail?.text;
    const ok=parsed.blocks.map(block=>!waiting && confirmStoryBlock(block,snapshot,before));
    const scene=snapshot?.世界与场景??before?.世界与场景;
    const portraitState=snapshot??before;
    const portraits=storyPortraitOptions(alternatePortraits,avatars,parsed.blocks,portraitState,portraitState?.世界与场景?.章节,
      portraitState?.世界与场景?.章节==='第二幕' ? bg3Act2Index.evidence(chat.slice(Math.max(0,id-13), isGenerating?id:id+1)) : []);
    const options={history,scope,playerName:snapshot?.主角?.姓名??before?.主角?.姓名,chapter:scene?.章节,
      region:scene?.当前区域,location:displayMapLocation(scene?.当前地点),time:sceneClockText(scene),period:scene?.时间段,
      date:sceneDayText(scene),
      waiting,...portraits,skillBanners,trustedAvatars,mountFx,onRefresh:()=>go(host(),id,true)};
    const key=JSON.stringify([swipe,history,isGenerating,options.playerName,options.chapter,options.region,options.location,options.time,options.period,options.date,checkDetail,ok,cuts,portraits,pendingMode,pendingError]);
    if (!force && rootOld?.text===text && rootOld.key===key &&
        nodes.length===rootOld.nodes.length && nodes.every((n,i)=>n===rootOld.nodes[i]) &&
        spans.every(({images},i)=>images.length===parts[i].images.length && images.every((s,j)=>s===parts[i].images[j]))) return;
    reset(box);
    const live=readerBounds(box,parsed.inlineChoices);
    if (!live || live.nodes.length!==nodes.length || live.nodes.some((n,i)=>n!==nodes[i])) return;
    localStyle();
    const islands=cuts.flatMap(([,a,b])=>nodes.slice(a,b+1));
    const hiddenNotes=hasPendingTag ? collectPendingNotes(box) : [];
    for (const note of hiddenNotes) {
      note.hidden=true;
      note.classList?.add('bg3-story-pending-hidden');
    }
    const record={parts:[],nodes,text,key,parsed,islands,hiddenNotes},dropProgress={used:false};
    const checkAt=spans.findIndex(s=>s.blocks.some(b=>b.type==='check'));
    records.set(box,record);
    try {
      spans.forEach(({blocks,children,images,from,first},segment)=>{
        const root=doc.createElement('div'),native=doc.createElement('div');
        const part={root,native,images};
        record.parts.push(part);
        native.className='bg3-story-native'; native.hidden=true;
        root.className='bg3-story-mount';
        (first?nodes[first-1]:live.start).after(root,native);
        for (const child of children) native.append(child);
        const last=segment===spans.length-1,showCheck=checkAt<0?last:segment===checkAt;
        part.ui=render(root,{...parsed,blocks,body:segment?'':parsed.body,env:{...parsed.env,place:displayMapLocation(parsed.env.place)}},
          {...options,segment,headless:segment>0,last,dropProgress,images,
            ...(showCheck?{check,checkDetail,pending:pendingMode,pendingError}:{}),thoughts:segment?[]:parsed.thoughts??[],
            confirmed:(_block,index)=>ok[from+index]===true});
      });
    } catch (e) {
      reset(box);
      win.console?.warn?.('[剑湾旅记] 已回退到正文原文',e?.message);
    }
  };
  const process=()=>{
    job=undefined;
    if (!alive) return;
    const chatRoot=doc.querySelector('#chat');
    if (chatRoot!==observed) {
      observer?.disconnect();observed=chatRoot;all=true;
      if (observed) observer?.observe(observed,{childList:true,subtree:true,attributes:true,attributeFilter:['src','srcset','class','style','mesid'],characterData:true});
    }
    const ctx=host();
    if (!ctx?.chat || !observed) return;
    const id=ctx.chatId,scope=ctx.groupId??ctx.characterId;
    if (currentChat!==ctx.chat || currentId!==id || currentScope!==scope) {
      for (const box of records.keys()) reset(box);
      currentChat=ctx.chat;currentId=id;currentScope=scope;all=true;
    }
    if (!bg3JournalEnabled(win,ctx)) { unwrapAll(); return; }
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
      const target=change.target,node=target.nodeType===1 ? target : target.parentElement;
      if (node?.closest('.bg3-story-mount')) continue;
      const box=node?.closest('.mes_text');
      if (change.type==='attributes' && !box && !node?.matches('.mes')) continue;
      if (records.get(box)?.islands.some(el=>el.contains(target))) continue;
      const floor=node?.closest('.mes[mesid]');
      schedule(floor ? Number(floor.getAttribute('mesid')) : undefined);
    }
  }) : null;
  function unwrapAll() {
    for (const box of records.keys()) reset(box);
    pending.clear();
    all=true;
  }
  function prefsChanged(event) {
    const ctx=host(), key=event.type==='storage' ? event.key : event.detail;
    if (key != null && key !== bg3JournalScopeKey(ctx)) return;
    if (!bg3JournalEnabled(win,ctx)) unwrapAll();
    else schedule();
  }
  win.addEventListener?.('storage',prefsChanged);
  win.addEventListener?.('bg3-journal-prefs',prefsChanged);
  const eventKeys=['CHARACTER_MESSAGE_RENDERED','MESSAGE_RECEIVED','MESSAGE_UPDATED','MESSAGE_EDITED','MESSAGE_SWIPED',
    'MESSAGE_DELETED','CHAT_CHANGED','MORE_MESSAGES_LOADED','GENERATION_ENDED','GENERATION_STOPPED'];
  const listeners=[];
  for (const key of eventKeys) if (events?.[key]) listeners.push(listen(events[key],id=>{
    const target=/^MESSAGE_|^CHARACTER_MESSAGE/.test(key) && Number.isInteger(id) ? id : undefined;
    schedule(target);
    if (/GENERATION_ENDED|GENERATION_STOPPED|MESSAGE_RECEIVED|MESSAGE_SWIPED/.test(key)) delayed(target);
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
    win.removeEventListener?.('storage',prefsChanged);
    win.removeEventListener?.('bg3-journal-prefs',prefsChanged);
    if (job!==undefined) win.cancelAnimationFrame(job);
    for (const t of retryTimers) win.clearTimeout(t);
    for (const listener of listeners) listener?.stop?.();
    for (const box of records.keys()) reset(box);
    style?.remove();
  }};
}


// Narrow allowlist for story illustrations; portrait assets keep their own policy.
function storyImageUrl(value, view) {
  if (typeof value !== 'string') return '';
  const src = value.trim();
  if (src.startsWith('data:')) {
    if(src.length > 8388608 || !/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(src)) return '';
    return src;
  }
  if (src.length > 4096 || !/^(?:https:\/\/|blob:|\/(?![\/\\]))/i.test(src) || /[\x00-\x20\\]/.test(src)) return '';
  try {
    const origin=view.location?.origin, u=new URL(src,view.location?.href);
    if (u.username || u.password) return '';
    if (u.protocol==='blob:') return origin && origin!=='null' && u.origin===origin ? u.href : '';
    if (u.origin===origin && /^\/(?:user\/images|images|files)\/[^/]/i.test(u.pathname)) return u.href;
    if (u.protocol==='https:' && u.origin!==origin) return u.href;
  } catch {}
  return '';
}

function readerNativeImages(nodes, win) {
  const found = new Set(), images=[];
  for (const node of nodes) {
    if (node.nodeType!==1) continue;
    for (const image of [...(node.matches('img')?[node]:[]),...node.querySelectorAll('img')]) {
      if (found.has(image) || image.closest('button,[role="button"]')) continue;
      found.add(image);
      const width=image.naturalWidth || Number(image.getAttribute('width'));
      const height=image.naturalHeight || Number(image.getAttribute('height'));
      if ((width>0 && width<=48) || (height>0 && height<=48)) continue;
      const src=storyImageUrl(image.currentSrc || image.getAttribute('src'),win);
      if(src)images.push(src);
    }
  }
  return images;
}

// Read-only story projection. Only caller-provided receipts/URLs are trusted.
// This module deliberately has no chat, network, dice, variable or prompt API.
function renderStoryReader(root, parsed, options = {}) {
  const d = root.ownerDocument, win = d.defaultView;
  const article = el('article', 'bg3-journal'), flow = el('div', 'bj-flow');
  let alive = true, fx, panel, showRaw = false, toolsOpen = false, cancelImage, prefs, editorSeq = 0;
  const scope = 'bg3.journal.v1:' + String(options.scope || 'local');
  const headless = options.headless === true || options.segment > 0;
  const drop = options.dropProgress;
  const allowInitial = options.dropCap !== false && !drop?.used;
  const waiting = !!(options.waiting || options.pending || options.check?.pending);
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
      enabled: v?.enabled !== false,
    };
  }
  function load() { try { return sanitize(JSON.parse(win.localStorage.getItem(scope))); } catch { return sanitize(); } }
  prefs = load();
  const notice = el('div', 'bj-note'); notice.setAttribute('role', 'status');
  function save() {
    try {
      // Visual editors, including imported presets, never own the mount toggle.
      prefs.enabled = load().enabled;
      win.localStorage.setItem(scope, JSON.stringify(prefs)); notice.textContent = '';
      win.dispatchEvent(new win.CustomEvent('bg3-journal-prefs', { detail: scope })); return true;
    } catch { notice.textContent = '浏览器未能保存设置，本页仍可用。请导出装扮包。'; return false; }
  }
  function sync() { if (!alive || panel) return; prefs = load(); apply(); }
  function syncEvent(e) { if (e.detail === scope) sync(); }
  function storage(e) { if (e.key === scope || e.key === null) sync(); }
  const members = [...new Set((parsed.blocks || []).filter(b => b.type === 'dialogue').map(b => b.name).filter(Boolean))];
  const alternateAvatar = name => Object.hasOwn(options.alternateAvatars || {}, name) ? options.alternateAvatars[name] : '';
  function skillBannerSrc(effect) {
    const raw = Object.hasOwn(options.skillBanners || {}, effect) ? options.skillBanners[effect] : '';
    if (!raw) return '';
    return options.trustedAvatars ? raw : url(raw);
  }
  function resolveColor(value, key, theme) {
    if (theme === 'obsidian' && value.toLowerCase() === defaults.parchment[key]) return defaults.obsidian[key];
    return value;
  }
  function portraitUrls(name) {
    const rawAvatar = Object.hasOwn(options.avatars || {}, name) ? options.avatars[name] : '';
    const rawAnime = alternateAvatar(name);
    return {
      original: options.trustedAvatars ? rawAvatar : url(rawAvatar),
      anime: options.trustedAvatars ? rawAnime : url(rawAnime),
    };
  }
  function customImportSvg() {
    const svg = svgEl('svg', { class: 'bj-portrait-upload-svg', viewBox: '0 0 28 28', 'aria-hidden': 'true' });
    svg.append(svgEl('rect', { x: 4, y: 5, width: 20, height: 18, rx: 3.5, class: 'bj-up-frame' }));
    svg.append(svgEl('path', { d: 'M14 17.5V10.5M10.5 13.5L14 10L17.5 13.5', class: 'bj-up-arrow' }));
    svg.append(svgEl('path', { d: 'M9 20H19', class: 'bj-up-base' }));
    return svg;
  }
  function emptyPortraitSvg() {
    const svg = svgEl('svg', { class: 'bj-portrait-empty-svg', viewBox: '0 0 28 28', 'aria-hidden': 'true' });
    svg.append(svgEl('circle', { cx: 14, cy: 11, r: 3.8, class: 'bj-empty-stroke' }));
    svg.append(svgEl('path', { d: 'M7.5 22C8.3 18.4 10.9 16.8 14 16.8C17.1 16.8 19.7 18.4 20.5 22', class: 'bj-empty-stroke' }));
    return svg;
  }
  function face(name, p, preview = false, theme = prefs.theme) {
    const mask = el('span', 'bj-mask', Array.from(name)[0] || '◇');
    mask.dataset.frame = p.frame;
    mask.style.setProperty('--bj-accent', resolveColor(p.accent, 'accent', theme));
    const { original, anime: animeUrl } = portraitUrls(name);
    const anime = !p.image && p.portrait === 'anime' && animeUrl;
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
    if (headless || !options.mountFx || !alive || showRaw) return;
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
  if (headless) {
    article.dataset.segment='continuation';
    article.append(flow);
  } else {
    if (options.last === false) article.dataset.segment='opening';
    article.append(head, weather, tools, seam, notice, flow, raw);
  }

  function apply() {
    article.dataset.theme = prefs.theme;
    weather.dataset.theme = prefs.theme;
    article.style.setProperty('--bj-serif', fonts[prefs.font]);
    article.style.setProperty('--bj-body', prefs.size + 'px');
    article.style.setProperty('--bj-leading', String(prefs.leading));
    article.dataset.language = prefs.language;
    article.dataset.quality = prefs.quality;
    quality.value = prefs.quality;
    for (const b of themeBtns) b.setAttribute('aria-pressed', String(b.dataset.themeChoice === prefs.theme));
    const active = prefs.motion && !reduced?.matches && prefs.quality !== 'static';
    article.dataset.motion = active ? 'on' : 'off';
    motion.textContent = reduced?.matches ? '已减少动态效果' : prefs.motion ? '动效：开' : '动效：关';
    motion.setAttribute('aria-pressed', String(active));
    motion.disabled = !!reduced?.matches;
    for (const row of flow.querySelectorAll('[data-speaker]')) stylePerson(row, row.dataset.speaker, prefs.people[row.dataset.speaker] || entry());
    fx?.setQuality(prefs.quality); fx?.setMotion(active);
  }
  function closeEditor() {
    editorSeq++; cancelImage?.(); cancelImage = null; panel?.remove(); panel = null;
  }
  function openEditor(person, initialPage) {
    closeEditor(); setToolsOpen(false);
    const generation = editorSeq;
    const draft = sanitize(prefs); let who = person || members[0] || '';
    const sourceModeByPerson = Object.create(null), stashedCustom = Object.create(null);
    panel = el('section', 'bj-panel'); panel.setAttribute('aria-label', '阅读与人物装扮');
    const top = el('div', 'bj-top'), body = el('div', 'bj-options'), status = el('span', 'bj-note'), tabs = el('div', 'bj-tabs');
    status.setAttribute('role', 'status');
    const pick = select('人物', Object.fromEntries(members.map(x => [x, x])), who, v => { who = v; show(page); });
    const title = el('strong', '', '阅读与装扮'); top.append(title, button('关闭', closeEditor, 'bj-close-btn'));
    let page = who ? (initialPage || '人物样式') : '阅读';
    const sections = who ? ['人物样式', '头像', '阅读'] : ['阅读'];
    for (const key of sections) tabs.append(button(key, () => show(key), 'bj-tab-btn'));
    function field(label, input, wide = false, container = body) {
      const row = el('label', wide ? 'bj-wide' : ''); row.append(el('span', '', label), input);
      input.setAttribute('aria-label', label); container.append(row); return input;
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
    function resolveSourceMode(name, p) {
      const { original, anime } = portraitUrls(name);
      if (Object.hasOwn(sourceModeByPerson, name)) {
        const chosen = sourceModeByPerson[name];
        if (chosen === 'original' && original) return 'original';
        if (chosen === 'anime' && anime) return 'anime';
        if (chosen === 'custom') return 'custom';
      }
      if (p.image) return 'custom';
      if (p.portrait === 'anime' && anime) return 'anime';
      if (original) return 'original';
      if (anime) return 'anime';
      return 'custom';
    }
    function buildModeThumb(src, kind) {
      const thumb = el('span', 'bj-portrait-thumb');
      thumb.dataset.kind = kind;
      if (src) {
        const img = el('img'); img.alt = ''; img.referrerPolicy = 'no-referrer';
        img.loading = 'eager'; img.decoding = 'async'; img.draggable = false;
        if (kind === 'anime') {
          img.style.objectPosition = '50% 18%';
          img.style.transformOrigin = '50% 0%';
          img.style.transform = 'scale(1.28)';
        } else if (kind === 'original') {
          img.style.objectPosition = '50% 18%';
        }
        img.addEventListener('error', () => {
          img.remove();
          thumb.replaceChildren(kind === 'custom' ? customImportSvg() : emptyPortraitSvg());
        }, { once: true });
        img.src = src;
        thumb.append(img);
      } else {
        thumb.append(kind === 'custom' ? customImportSvg() : emptyPortraitSvg());
      }
      return thumb;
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
      previewBox.replaceChildren(face(who, p, true, draft.theme), sample);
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
          const dataUrl = canvas.toDataURL('image/webp', .86);
          Object.assign(draft.people[who], { image: dataUrl, x: 50, y: 50, zoom: 1 });
          stashedCustom[who] = dataUrl;
          sourceModeByPerson[who] = 'custom';
          show('头像'); status.textContent = '已载入自定义头像，拖动上方预览调整取景，保存后生效。';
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
        body.append(button('导出已保存装扮', exportPrefs, 'bj-action-btn'), button('导入装扮包', () => backup.click(), 'bj-action-btn'), backup);
      } else {
        const p = draft.people[who] ??= entry();
        if (key === '人物样式') {
          choose('人物字体', p, 'font', { inherit: '跟随正文', ...fontsLabels });
          choose('头像框', p, 'frame', frames);
          control('对白字号', p, 'size', 'range', 14, 32, 1);
          for (const [label, k] of [['姓名', 'nameColor'], ['中文', 'textColor'], ['译文', 'translationColor'], ['边框', 'accent']]) control(label, p, k, 'color');
          body.append(button('恢复此人物默认', () => {
            cancelImage?.(); delete stashedCustom[who]; delete sourceModeByPerson[who];
            draft.people[who] = entry(); show(key);
          }, 'bj-action-btn bj-wide'));
        } else {
          const { original, anime } = portraitUrls(who);
          const activeMode = resolveSourceMode(who, p);
          sourceModeByPerson[who] = activeMode;
          const customPreview = p.image || stashedCustom[who] || '';

          const section = el('div', 'bj-portrait-section bj-wide');
          const secHead = el('div', 'bj-portrait-section-head');
          secHead.append(el('span', 'bj-portrait-section-title', '头像来源'), el('span', 'bj-portrait-section-hint', '点选即刻切换预览'));
          const modesGrid = el('div', 'bj-portrait-modes');
          modesGrid.setAttribute('role', 'group');
          modesGrid.setAttribute('aria-label', '头像来源');

          const makeModeCard = ({ id, titleText, subText, thumbSrc, disabled, onSelect }) => {
            const btn = el('button', 'bj-portrait-mode-btn');
            btn.type = 'button';
            btn.dataset.source = id;
            const pressed = activeMode === id && !disabled;
            btn.setAttribute('aria-pressed', String(pressed));
            if (disabled) {
              btn.disabled = true;
              btn.setAttribute('aria-disabled', 'true');
            }
            const badge = el('span', 'bj-portrait-mode-badge', '✓ 当前');
            badge.setAttribute('aria-hidden', String(!pressed));
            const thumb = buildModeThumb(thumbSrc, id);
            const titleEl = el('span', 'bj-portrait-mode-title', titleText);
            const subEl = el('span', 'bj-portrait-mode-sub', subText);
            btn.append(badge, thumb, titleEl, subEl);
            btn.addEventListener('click', () => { if (!disabled) onSelect(); });
            return btn;
          };

          modesGrid.append(
            makeModeCard({
              id: 'original',
              titleText: '游戏头像',
              subText: original ? '内置原画' : '无内置',
              thumbSrc: original,
              disabled: !original,
              onSelect: () => {
                if (p.image) stashedCustom[who] = p.image;
                p.image = '';
                p.portrait = 'original';
                sourceModeByPerson[who] = 'original';
                show(key);
              },
            }),
            makeModeCard({
              id: 'anime',
              titleText: '二次元头像',
              subText: anime ? '水彩立绘' : '暂未收录',
              thumbSrc: anime,
              disabled: !anime,
              onSelect: () => {
                if (p.image) stashedCustom[who] = p.image;
                p.image = '';
                p.portrait = 'anime';
                sourceModeByPerson[who] = 'anime';
                show(key);
              },
            }),
            makeModeCard({
              id: 'custom',
              titleText: '自选导入',
              subText: customPreview ? '已载入自选图' : '本地图 / 链接',
              thumbSrc: customPreview,
              disabled: false,
              onSelect: () => {
                if (!p.image && stashedCustom[who]) p.image = stashedCustom[who];
                sourceModeByPerson[who] = 'custom';
                show(key);
              },
            }),
          );
          section.append(secHead, modesGrid);
          body.append(section);

          const customBox = el('div', 'bj-portrait-custom bj-wide');
          customBox.hidden = activeMode !== 'custom';
          customBox.append(el('div', 'bj-portrait-custom-tip', p.image
            ? '✓ 已载入自定义头像，可继续替换或拖动上方预览调整取景。'
            : '上传本地图片（PNG / JPG / WebP / GIF）或粘贴 HTTPS 图片链接即可替换头像。'));
          const photo = el('input'); photo.type = 'file'; photo.accept = 'image/png,image/jpeg,image/webp,image/gif'; photo.hidden = true;
          photo.addEventListener('change', () => { if (photo.files?.[0]) picture(photo.files[0]); });
          const link = el('input'); link.type = 'url'; link.placeholder='https://'; link.autocomplete = 'off';
          field('图片链接', link, true, customBox);
          const customActions = el('div', 'bj-portrait-custom-actions');
          customActions.append(
            photo,
            button('本地上传', () => photo.click(), 'bj-action-btn bj-action-btn-primary'),
            button('读取链接', () => picture(link.value.trim()), 'bj-action-btn'),
          );
          customBox.append(customActions);
          body.append(customBox);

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
          const utilRow = el('div', 'bj-portrait-util-row bj-wide');
          utilRow.append(
            button('重置取景', () => { Object.assign(p, { x: 50, y: 50, zoom: 1 }); show(key); }, 'bj-action-btn'),
            button('恢复内置头像', () => {
              cancelImage?.(); delete stashedCustom[who];
              Object.assign(p, { image: '', portrait: 'original', x: 50, y: 50, zoom: 1 });
              sourceModeByPerson[who] = original ? 'original' : (anime ? 'anime' : 'custom');
              show(key);
            }, 'bj-action-btn'),
            button('恢复此人物默认', () => {
              cancelImage?.(); delete stashedCustom[who]; delete sourceModeByPerson[who];
              draft.people[who] = entry(); show(key);
            }, 'bj-action-btn'),
          );
          body.append(utilRow);
        }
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

  // Faceted D20 geometric emblem SVG (pure DOM/SVG, zero HTML-string injection).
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
    if (options.pendingError) {
      n.dataset.outcome = 'invalid';
      const main = el('div', 'bj-check-main');
      const headRow = el('div', 'bj-check-head');
      headRow.append(el('strong', 'bj-cardtitle', '检定请求未生效'));
      main.append(headRow, el('div', 'bj-check-sub', clean(options.pendingError) + ' · 请重新生成上条回复或改用新行动推进'));
      const seal = el('div', 'bj-check-seal');
      seal.append(el('span', 'bj-seal-pip', '✕'), el('strong', 'bj-seal-word', '未生效'), el('span', 'bj-seal-pip', '✕'));
      n.append(d20Emblem('!', 'invalid'), main, seal);
      return n;
    }
    if (options.pending === 'checking') {
      n.dataset.outcome = 'pending';
      const main = el('div', 'bj-check-main');
      const headRow = el('div', 'bj-check-head');
      headRow.append(el('strong', 'bj-cardtitle', '正在确认骰据'));
      main.append(headRow, el('div', 'bj-check-sub', '正在生成程序暗骰，请稍候…'));
      const seal = el('div', 'bj-check-seal');
      seal.append(el('span', 'bj-seal-pip', '✦'), el('strong', 'bj-seal-word', '锁定中'), el('span', 'bj-seal-pip', '✦'));
      n.append(d20Emblem('…', 'pending'), main, seal);
      return n;
    }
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

  // 18 bespoke heraldic attribute emblems + antique bronze corner filigree (pure SVG, zero HTML-string injection).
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
    const frag = d.createDocumentFragment(); let speaker = '', words, initial = allowInitial, checks = 0, pictures = 0;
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
          if (initial && !b.style && !b.literal && b.text.length >= 26) { n.dataset.initial = 'yes'; initial = false; if(drop)drop.used=true; }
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
          const bannerSrc = !waiting ? skillBannerSrc(effect) : '';
          const n = el('section', 'bj-card bj-action');
          n.dataset.kind = 'action'; n.dataset.effect = effect; n.dataset.power = String(power);
          if (b.result) n.dataset.result = b.result;
          if (high) n.dataset.high = 'yes';
          n.dataset.hasArt = bannerSrc ? 'yes' : 'no';
          if (!waiting) {
            const art = el('div', 'bj-art');
            art.dataset.bg3Effect = effect; art.dataset.power = String(power); art.dataset.result = b.result || '';
            art.setAttribute('aria-hidden', 'true');
            if (bannerSrc) {
              const img = el('img', 'bj-fx-art');
              img.alt = '';
              img.loading = 'lazy';
              img.decoding = 'async';
              img.referrerPolicy = 'no-referrer';
              img.draggable = false;
              img.addEventListener('load', () => { art.dataset.artState = 'loaded'; }, { once: true });
              img.addEventListener('error', () => {
                img.remove();
                art.dataset.artState = 'fallback';
                n.dataset.hasArt = 'no';
              }, { once: true });
              img.src = bannerSrc;
              if (img.complete && img.naturalWidth > 0) art.dataset.artState = 'loaded';
              art.append(img);
            } else {
              art.dataset.artState = 'fallback';
            }
            n.append(art);
          }
          const scrim = el('div', 'bj-action-scrim'); scrim.setAttribute('aria-hidden', 'true');
          const aura = el('div', 'bj-action-aura'); aura.setAttribute('aria-hidden', 'true');
          const sheen = el('div', 'bj-action-sheen'); sheen.setAttribute('aria-hidden', 'true');
          n.append(scrim, aura, sheen, actionFrameOrnament());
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
          frag.append(n); break;
        }
        case 'image': {
          const image = options.images?.[pictures++];
          const src = storyImageUrl(b.src,win) || storyImageUrl(image?.url || image,win);
          const placeholder = () => el('div','bj-image-placeholder','旅途插图 · 暂无图像');
          if (!src) { frag.append(placeholder()); break; }
          const figure = el('figure', 'bj-figure'), img = el('img'); img.alt = b.alt || image?.alt || '旅途插图';
          img.loading = 'lazy'; img.referrerPolicy = 'no-referrer'; img.decoding = 'async';
          img.addEventListener('error', () => figure.replaceWith(placeholder()), { once: true });
          img.src = src; figure.append(img); frag.append(figure); break;
        }
        default: if (b.text) frag.append(el('div', 'bj-prose', b.text));
      }
    });
    if (!checks && options.last !== false && (options.pending || options.pendingError || options.check)) check();
    for (const text of (headless ? [] : (options.thoughts || []))) {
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

// 剑湾旅记 · Atmospheric header weather Canvas engine + real-art skill banner viewport reveal controller.
// No reads or writes to the host, no network, and no verdict generation.
function mountStoryFx(root, options = {}) {
  const doc = root.ownerDocument, win = doc.defaultView;
  const { sin, cos, PI, min, max, floor, pow } = Math, tau = PI * 2;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const frac = x => x - floor(x);
  const rand = i => frac(sin(i * 51.571 + 0.83) * 13471.3);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  const profiles = {
    standard: { fps: 36, ratio: 2, density: 1 },
    smooth:   { fps: 48, ratio: 1.5, density: 0.78 },
    lite:     { fps: 18, ratio: 1, density: 0.48 },
    static:   { fps: 0, ratio: 1.5, density: 0.88 },
  };

  const skillKeys = new Set([
    'sword', 'bow', 'martial', 'water', 'fire', 'ice', 'earth', 'wind', 'thunder',
    'shadow', 'poison', 'heal', 'detox', 'holy', 'barrier', 'summon', 'artifact', 'magic',
  ]);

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

  let quality = own(profiles, options.quality) ? options.quality : 'standard';
  let motion = options.motion !== false, disposed = false, raf = 0, timer = 0;
  const history = !!options.history;
  const reduce = win.matchMedia?.('(prefers-reduced-motion: reduce)');
  const weatherRecords = new Map();
  const bannerRecords = new Map();

  function tools(c) {
    const ink = (color, alpha, width = 1) => {
      c.globalAlpha = clamp(alpha); c.fillStyle = color; c.strokeStyle = color; c.lineWidth = width;
    };
    function line(p, color, alpha = 1, width = 1, fill = false) {
      if (p.length < 4) return;
      c.beginPath(); c.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
      if (fill) c.closePath();
      ink(color, alpha, width);
      if (fill) c.fill(); else c.stroke();
    }
    function arc(x, y, rad, color, alpha = 1, width = 1, a0 = 0, a1 = tau, fill = false) {
      if (rad <= 0) return;
      c.beginPath(); c.arc(x, y, rad, a0, a1);
      ink(color, alpha, width);
      if (fill) c.fill(); else c.stroke();
    }
    function glow(x, y, rad, color, alpha) {
      if (rad <= 0 || alpha <= 0) return;
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, color); g.addColorStop(1, 'transparent');
      c.globalAlpha = clamp(alpha); c.fillStyle = g;
      c.beginPath(); c.arc(x, y, rad, 0, tau); c.fill();
    }
    return { line, arc, glow };
  }

  // Preserved 10-type atmospheric journal header weather engine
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

  const canAnimate = () => motion && !reduce?.matches && quality !== 'static';
  const canRaf = () => canAnimate() && !!win.requestAnimationFrame;
  const runningWeather = r => !disposed && r.visible && !doc.hidden && canRaf() &&
    !r.failed && !history && !(quality === 'lite' && ['clear', 'cloud', 'fog'].includes(r.kind));

  function releaseWeather(r) {
    if (!r.canvas) return;
    r.canvas.width = 0; r.canvas.height = 0; r.canvas.remove();
    r.canvas = null; r.ctx = null; r.tools = null;
  }

  function drawWeather(r, stamp) {
    if (!r.visible || doc.hidden || disposed || r.failed || history) return;
    try {
      if (!r.canvas) {
        const cv = doc.createElement('canvas');
        cv.setAttribute('aria-hidden', 'true');
        cv.style.cssText = 'display:block;pointer-events:none;width:100%;height:100%;max-width:100%;max-height:280px;';
        r.canvas = cv; r.ctx = cv.getContext('2d');
        if (!r.ctx) throw new Error('canvas unavailable');
        r.tools = tools(r.ctx); r.el.appendChild(cv);
      }
      const width = r.el.clientWidth || 300;
      const height = min(280, r.el.clientHeight || 144);
      const ratio = min(profiles[quality].ratio, win.devicePixelRatio || 1, 1600 / width);
      const pw = max(1, floor(width * ratio)), ph = max(1, floor(height * ratio));
      const { canvas: cv, ctx: c } = r;
      if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
      c.setTransform(pw / width, 0, 0, ph / height, 0, 0);
      c.clearRect(0, 0, width, height);
      c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha = 1;
      const on = runningWeather(r);
      if (on && stamp != null && r.last != null) r.elapsed += clamp(stamp - r.last, 0, 115);
      r.last = on ? stamp : null;
      weather(r, r.elapsed / 1000, width, height);
      r.el.dataset.fxState = on ? 'playing' : 'still';
    } catch {
      releaseWeather(r); r.failed = true; r.el.dataset.fxState = 'unavailable';
    }
  }

  function syncBanner(b) {
    if (disposed) return;
    b.el.dataset.fxQuality = quality;
    if (history || !canAnimate()) {
      b.el.dataset.fxState = 'still';
      return;
    }
    if (doc.hidden) {
      b.el.dataset.fxState = 'paused';
      return;
    }
    if (b.visible) b.seen = true;
    b.el.dataset.fxState = b.seen ? 'revealed' : 'idle';
  }

  function stopLoop() {
    if (timer) win.clearTimeout(timer);
    if (raf) win.cancelAnimationFrame(raf);
    timer = raf = 0;
  }

  function schedule() {
    if (disposed || timer || raf) return;
    let fps = 0;
    for (const r of weatherRecords.values()) {
      if (runningWeather(r)) fps = max(fps, min(profiles[quality].fps, quality === 'lite' ? 10 : 19));
    }
    if (!fps) return;
    timer = win.setTimeout(() => {
      timer = 0;
      if (disposed || doc.hidden) return;
      raf = win.requestAnimationFrame(stamp => {
        raf = 0;
        for (const r of weatherRecords.values()) if (runningWeather(r)) drawWeather(r, stamp);
        schedule();
      });
    }, max(1, 1000 / fps - 8));
  }

  function sync() {
    stopLoop();
    for (const r of weatherRecords.values()) {
      r.last = null;
      if (doc.hidden || !r.visible) {
        if (!history) r.el.dataset.fxState = 'paused';
        if (!r.visible) releaseWeather(r);
      } else drawWeather(r, null);
    }
    for (const b of bannerRecords.values()) syncBanner(b);
    schedule();
  }

  const intersection = win.IntersectionObserver ? new win.IntersectionObserver(entries => {
    if (disposed) return;
    for (const e of entries) {
      const w = weatherRecords.get(e.target);
      if (w) w.visible = e.isIntersecting;
      const b = bannerRecords.get(e.target);
      if (b) {
        b.visible = e.isIntersecting;
        if (e.isIntersecting) b.seen = true;
      }
    }
    sync();
  }, { threshold: 0.12 }) : null;

  const resize = win.ResizeObserver ? new win.ResizeObserver(entries => {
    if (disposed) return;
    for (const e of entries) {
      const w = weatherRecords.get(e.target);
      if (w) drawWeather(w, null);
    }
  }) : null;

  const sky = root.querySelector('[data-bg3-weather]');
  if (sky && !history) {
    const d = sky.dataset;
    const kind = weatherType(d.bg3Weather, d.realm);
    if (kind) {
      const r = {
        el: sky, kind, indoor: /室内|地下城|indoor|dungeon/.test(d.place || ''),
        visible: !intersection, failed: false, elapsed: 0, last: null, canvas: null, ctx: null, tools: null,
      };
      weatherRecords.set(sky, r);
      sky.dataset.fxState = 'idle';
      intersection?.observe(sky);
      resize?.observe(sky);
    }
  }

  for (const el of Array.from(root.querySelectorAll('[data-bg3-effect]')).slice(0, 24)) {
    const rawKind = el.dataset.bg3Effect;
    const kind = skillKeys.has(rawKind) ? rawKind : 'magic';
    const b = { el, kind, visible: !intersection, seen: !intersection };
    bannerRecords.set(el, b);
    if (!history) intersection?.observe(el);
    syncBanner(b);
  }

  let listening = false;
  function listen() {
    if (listening || disposed || (!weatherRecords.size && !bannerRecords.size)) return;
    listening = true;
    doc.addEventListener('visibilitychange', sync);
    win.addEventListener('pagehide', dispose);
    reduce?.addEventListener?.('change', sync);
    if (!resize && weatherRecords.size) win.addEventListener('resize', sync);
  }

  function dispose() {
    if (disposed) return;
    disposed = true; stopLoop(); intersection?.disconnect(); resize?.disconnect();
    if (listening) {
      doc.removeEventListener('visibilitychange', sync);
      win.removeEventListener('pagehide', dispose);
      reduce?.removeEventListener?.('change', sync);
      if (!resize && weatherRecords.size) win.removeEventListener('resize', sync);
    }
    for (const r of weatherRecords.values()) { releaseWeather(r); delete r.el.dataset.fxState; }
    for (const b of bannerRecords.values()) { delete b.el.dataset.fxState; delete b.el.dataset.fxQuality; }
    weatherRecords.clear();
    bannerRecords.clear();
  }

  if (!history) { listen(); sync(); }

  return {
    reveal(el) {
      const b = bannerRecords.get(el);
      if (!b || disposed || history || !canAnimate()) return false;
      b.visible = true;
      b.seen = true;
      el.dataset.fxState = 'idle';
      void el.offsetWidth;
      el.dataset.fxState = 'revealed';
      return true;
    },
    setQuality(next) {
      if (own(profiles, next) && next !== quality) {
        quality = next;
        sync();
      }
    },
    setMotion(next) {
      if (!!next !== motion) {
        motion = !!next;
        sync();
      }
    },
    dispose,
  };
}

return {bindStoryReader,renderStoryReader,mountStoryFx};
})();
const storyReaderCss = ctx.css;
const storyReaderPortraits = Object.fromEntries(Object.entries(ctx.rules.portraits).map(([name,path]) => [name,ctx.url(path)]));
const storyReaderAlternates = Object.fromEntries(Object.entries(ctx.rules.storyPortraits ?? {}).map(([name, variants]) => [name, Object.fromEntries(Object.entries(variants).map(([stage,path]) => [stage,ctx.url(path)]))]));
const storyReaderSkillBanners = Object.fromEntries(Object.entries(ctx.rules.skillBanners ?? {}).map(([key, path]) => [key, ctx.url(path)]));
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
    const key=JSON.stringify([ctx.getCurrentChatId?.() ?? ctx.chatId,ctx.characterId,ctx.groupId]);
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
  const onLoad=e=>{
    const el=e.target;
    if (!el?.matches?.('.TH-render > iframe')) return;
    // Same wrapper, new document: retire the prior HUD's hidden marker before reclassifying.
    const rec=records.get(el.closest('.mes'));
    if (rec) for (const mount of [el,el.parentElement]) {
      if (rec.hidden.delete(mount)) mount.removeAttribute(hiddenKey);
    }
    refresh();
  };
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
  choiceInput: () => window.parent.document?.getElementById('send_textarea'),
  journalEnabled: context => bg3JournalEnabled(window.parent,context),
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
      css:storyReaderCss,avatars:storyReaderPortraits,trustedAvatars:true,alternatePortraits:storyReaderAlternates,skillBanners:storyReaderSkillBanners,branchKey:d20Branch,
      checkBranches:()=>progressionApi.getVariables?.({type:'chat'})?.bg3_story_d20_branches,
      pendingCheckStatus:(chat,id,state)=>{
        const row=chat?.[id];
        if (!row || row.is_user || row.is_system) return {state:'invalid',error:'检定楼层无效',hard:true};
        const raw=row.mes ?? '';
        const opts=buildCheckRequestOptions(state,progressionRules.skills ?? []);
        const gate=parseCheckRequest(raw,opts);
        if (!gate.found || !gate.ok) return {state:'invalid',error:gate.error || '检定请求未通过校验',hard:isHardCheckViolation(raw,opts)};
        const key=d20Branch(chat,id);
        const stored=key && progressionApi.getVariables?.({type:'chat'})?.[d20PendingKey]?.[key];
        return stored ? {state:'ready'} : {state:'missing',error:'尚未生成有效程序骰据'};
      },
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