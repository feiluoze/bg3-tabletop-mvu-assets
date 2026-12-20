export function mount(ctx) {
const bg3Portrait = (function makePortraitStyle(window, ctx, atlas = {}) {
  const parent = window.parent || window;
  const key = 'bg3-tabletop-mvu-card-1.1:portrait-style:v1';
  const event = 'bg3-tabletop-mvu:portrait-style';
  const normalize = v => v === 'anime' ? 'anime' : 'game';
  const own = (row, id) => row && Object.hasOwn(row,id) ? row[id] : '';
  function get() { try { return normalize(parent.localStorage.getItem(key)); } catch { return normalize(parent[Symbol.for(key)]); } }
  function set(value) {
    if (value !== 'game' && value !== 'anime') return;
    const old = get();
    try { parent.localStorage.setItem(key,value); } catch { parent[Symbol.for(key)] = value; }
    if (old !== value) parent.dispatchEvent(new parent.CustomEvent(event));
  }
  function listen(fn, signal) {
    const change = e => { if (e.type === event || e.key === key || e.key === null) fn(); };
    parent.addEventListener(event,change,{signal});
    parent.addEventListener('storage',change,{signal});
    return () => { parent.removeEventListener(event,change); parent.removeEventListener('storage',change); };
  }
  function stage(id, actor, chapter, facts) {
    // Whitelist only entire persisted appearance assertions; never search plot prose,
    // infer a look from allegiance, assume punishment after a quest, or guess from scene/chapter.
    const appearance = typeof actor?.个人线阶段==='string' ? actor.个人线阶段.trim() : '';
    if (id === 'shadowheart' && ['白发','银发','已换成白发','已染成白发'].includes(appearance)) return 'white-hair';
    if (id === 'wyll' && ['有角','长角魔裔','已经长出角','已长出角','长出了角','已变成长角魔裔'].includes(appearance)) return 'horned';
    if (id === 'astarion' && facts?.['第三幕·结果·飞升完成'] === '已确认') return 'ascended';
    return 'default';
  }
  function journal(host) {
    try {
      const who = host?.groupId ?? host?.characters?.[host?.characterId]?.avatar;
      if (!who) return null;
      return JSON.parse(parent.localStorage.getItem('bg3.journal.v1:bg3:'+who) ?? 'null')?.people ?? null;
    } catch { return null; }
  }
  function migrate(host) {
    // Old journal stored an explicit per-person anime choice. A bare URI is not evidence.
    try {
      if (parent.localStorage.getItem(key) !== null) return;
      const people = journal(host);
      const legacy = Object.values(people ?? {}).some(row=>row?.portrait==='anime' && (!row.image || /\/assets\/portraits\/story\//.test(row.image)));
      if(legacy) set('anime');
    } catch {}
  }
  function custom(host,name) {
    const value=own(journal(host),name)?.image;
    return typeof value==='string' && value.length<=2097152 && /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value) ? value : '';
  }
  function anime(id, actor, chapter, facts) {
    const row = own(atlas,id);
    const path = own(row,stage(id,actor,chapter,facts)) || own(row,'default');
    return /^assets\/portraits\/nai\/[a-z0-9-]+\.webp$/u.test(path) ? ctx.url(path) : '';
  }
  const urls = (id, game, custom, actor, chapter, facts, style=get()) => {
    const alt = anime(id,actor,chapter,facts);
    return [...new Set((custom ? [custom] : []).concat(style === 'anime' ? [alt,game] : [game,alt]).filter(Boolean))];
  };
  function image(img, sources, onEmpty) {
    const pending = sources.slice();
    function next() { if (!pending.length) { onEmpty?.(); return; } img.addEventListener('error',next,{once:true}); img.src = pending.shift(); }
    next();
  }
  function mountControl(doc,target,game) {
    const panel=doc.createElement('section');
    panel.setAttribute('aria-label','头像风格');
    panel.style.cssText='display:grid;gap:.45rem;margin:.35rem 0 1rem;color:#ead8b9;font:inherit';
    const head=doc.createElement('strong');head.textContent='头像风格 · 影心预览';panel.append(head);
    const grid=doc.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem;max-width:270px';panel.append(grid);
    function button(style, label) {
      const el=doc.createElement('button');el.type='button';
      el.style.cssText='display:grid;justify-items:center;align-content:center;gap:.3em;min-height:44px;padding:.4em .25em;border:1px solid #846744;border-radius:6px;background:#241b17;color:#ead8b9;font:inherit;cursor:pointer;line-height:1.2';
      const icon=doc.createElement('img');icon.alt='';icon.loading='lazy';icon.decoding='async';icon.referrerPolicy='no-referrer';icon.style.cssText='width:min(76px,100%);aspect-ratio:1;object-fit:cover;object-position:center 26%;border-radius:4px';
      const pic=style==='game' ? game : anime('shadowheart');
      if(pic){image(icon,[pic],()=>icon.remove());el.append(icon);}
      else {const blank=doc.createElement('span');blank.textContent='暂无预览';blank.style.cssText='display:grid;place-items:center;width:min(76px,100%);aspect-ratio:1;font-size:.7em;color:#c8ac87';el.append(blank);}
      const txt=doc.createElement('span');txt.textContent=label;el.append(txt);
      el.onclick=()=>set(style);grid.append(el);return el;
    }
    const a=button('game','游戏截图'), b=button('anime','二次元立绘');
    const hint=doc.createElement('small');hint.textContent='自定义头像优先';panel.append(hint);
    if (!Object.keys(atlas).length) hint.textContent='新版立绘待接入；仍显示可用截图';
    const sync=()=>{for(const [mode,el] of [['game',a],['anime',b]]){const yes=get()===mode;el.setAttribute('aria-pressed',String(yes));el.style.borderColor=yes?'#e8bc71':'#846744';el.style.background=yes?'#47311f':'#241b17';}};
    target.prepend(panel);sync();return sync;
  }
  // Restrict name resolution to the original catalog, not arbitrary user-entered aliases.
  const ids = Object.freeze({'影心':'shadowheart','阿斯代伦':'astarion','盖尔':'gale','莱埃泽尔':'laezel','威尔':'wyll','卡菈克':'karlach','哈尔辛':'halsin','明萨拉':'minthara','贾希拉':'jaheira','明斯克':'minsc','dark-urge':'dark-urge'});
  const id = (name,game) => own(ids,name) || (/^assets\/portraits\/(?:companions|npc)\/([a-z0-9-]+)\.webp$/u.exec(game)?.[1] ?? '');
  function officialDarkUrge(actor) {
    return actor?.来源 === '起源同伴' && actor?.种族 === '龙裔（白色龙裔）' &&
      /(?:^|（)路线：官方默认(?: · 白龙裔风暴术士)?(?:[；）]|$)/u.test(String(actor?.当前顾虑或秘密??''));
  }
  return {get,set,listen,id,stage,anime,urls,image,mountControl,migrate,custom,officialDarkUrge};
})(window,ctx,{"minsc":{"default":"assets/portraits/nai/minsc.webp"},"jaheira":{"default":"assets/portraits/nai/jaheira.webp"},"shadowheart":{"default":"assets/portraits/nai/shadowheart.webp","white-hair":"assets/portraits/nai/shadowheart-white-hair.webp"},"karlach":{"default":"assets/portraits/nai/karlach.webp"},"laezel":{"default":"assets/portraits/nai/laezel.webp"},"minthara":{"default":"assets/portraits/nai/minthara.webp"},"astarion":{"default":"assets/portraits/nai/astarion.webp"},"wyll":{"default":"assets/portraits/nai/wyll.webp","horned":"assets/portraits/nai/wyll-horned.webp"},"gale":{"default":"assets/portraits/nai/gale.webp"},"halsin":{"default":"assets/portraits/nai/halsin.webp"},"dark-urge":{"default":"assets/portraits/nai/dark-urge.webp"}});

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
function alphaEnemyEncounterRows(state) {
  const encounter=state?.当前遭遇;
  if(!encounter?.战斗中 || !Array.isArray(encounter.参战单位)) return [];
  return encounter.参战单位;
}

function alphaEnemyNormalization(value) {
  return typeof value === 'string' ? value.normalize('NFKC').replace(/[\s·・]/gu,'') : '';
}

const finaleAltarNames=["骨坛","深渊骨坛","深渊核心","a2_colony_core","夺心魔殖民地·骨坛","夺心魔殖民地骨坛"],finaleApproachNames=["神经升降机","三选民会晤","夺心魔殖民地·神经升降机","夺心魔殖民地神经升降机","夺心魔殖民地·三选民会晤","夺心魔殖民地三选民会晤","殖民地·神经升降机","殖民地神经升降机","殖民地·三选民会晤","殖民地三选民会晤"];
const finalePlaceName=value=>String(value??'').normalize('NFKC').trim().replace(/\s*\((?:a2_colony|a2_colony_core)\)$/u,'').trim();
const finaleSceneKind=value=>{const name=finalePlaceName(value);return finaleAltarNames.includes(name)?'altar':finaleApproachNames.includes(name)?'approach':null;};
function act2ColonyScene(scene) { return scene?.章节==='第二幕'?finaleSceneKind(scene.当前地点):null; }
const a3AdoptedEnemyIds=new Set(['grym-a1','nere-a1','wwargaz-a1']);
const a3AdoptedStatusKeys={
 'grym-a1':'NPC：格里姆','nere-a1':'NPC：尼讷','wwargaz-a1':'NPC：瓦尔加兹'
};
const a3AdoptedDeath=function adoptedDeath(status) {
  return /^(?:死亡|阵亡|已死亡|已击杀|已摧毁|已确认死亡)$/u.test(String(status??'').normalize('NFKC').trim());
};
const a3WwargazScope=(place)=>(function tribunal(place,aliases) {
  const normalize=x=>String(x??'').normalize('NFKC').replace(/\s*\(a1_pass\)\s*$/u,'').replace(/[\s·・]/gu,'');
  return aliases.some(alias=>normalize(alias)===normalize(place));
})(place,["审判厅","审讯官大厅","审讯大厅","审讯官密室","审讯官的房间","养育间审判厅","养育间·审判厅","养育间·审讯官大厅","伊雷珂·审判厅","伊莱克·审判厅","伊雷珂养育间·审判厅","吉斯洋基养育间·审判厅","吉斯洋基养育间·审讯官大厅"]);
const a3WwargazStatus=function wwargazStatus(flags) {
  return flags?.['NPC：瓦尔加兹']??flags?.['NPC：审讯官瓦尔加兹'];
};
const a3EnemySavedStatus=(id,flags)=>id==="wwargaz-a1"?a3WwargazStatus(flags):flags?.[a3AdoptedStatusKeys[id]];
const a3AdoptedVariants={
 'grym-a1':['古代熔炉','精金熔炉','格里姆熔炉','复仇之炉·古代熔炉','复仇之炉·精金熔炉','复仇之炉','ud_grymforge'],
 'nere-a1':['复仇之炉','复仇之炉·塌方处','复仇之炉·塌方现场','复仇之炉塌方处','ud_grymforge']
};
function a3AdoptedScope(row,loc){
 if(row.id==="wwargaz-a1")return a3WwargazScope(loc?.当前地点);
 const label=String(loc?.当前地点??'').normalize('NFKC').trim().replace(/\s*\((?:ud_grymforge|a1_pass)\)$/u,'').trim();
 return (a3AdoptedVariants[row.id]??[]).some(place=>alphaEnemyNormalization(place)===alphaEnemyNormalization(label));
}
function a3AdoptedClauses(reply){
 return String(reply??'').replace(/<UpdateVariable>[\s\S]*?<\/UpdateVariable>|「[^」]*」|『[^』]*』|“[^”]*”|"[^"\n]*"/giu,'').split(/[。？！；!?\n]/u)
  .filter(line=>!/(?:打算|试图|将要|将会|也许|未能|没有|没死|没被|未死|未被|如果|假如|据说|传闻|仿佛|幻象|回忆|重演|未曾|并未|似乎|不曾|冒充|伪装)/u.test(line));
}
function a3AdoptedGrymAc(prior,reply) {
  let heated=prior?.来源遭遇档案==='grym-a1'&&prior.护甲等级===18;
  const body=String(reply??'').replace(/<UpdateVariable>[\s\S]*?<\/UpdateVariable>|「[^」]*」|『[^』]*』|“[^”]*”|"[^"\n]*"/giu,'');
  for(const sentence of body.match(/[^。？！；!?\n]+[。？！；!?]?/gu)??[]){
    if(/[？?]$/u.test(sentence))continue;
    for(const line of a3AdoptedClauses(sentence)){
      if(/(?:打算|试图|若是|只要|险些|差点|几乎|未遂|失败|没能|没(?:有)?踏入|差一点|眼看就要|本要|正要|即将|能否|是否|吗[。！!]?$)/u.test(line))continue;
      const facts=/格里姆\s*(?:(?:已经|终于|随后|随即|直接|一下子|重重地|真的|刚刚)\s*)*(?:(?:踏入|踩入|落入|坠入|浸入|被[^，、；]{0,6}推入)(?:了)?\s*(?:滚烫的)?(?:熔岩|岩浆)|(?:进入|变为|陷入|已处于)过热)|格里姆(?!的)\s*(?:(?:已经|终于|随后|随即)\s*)*(?:(?:离开|退出)(?:了)?(?:熔岩|岩浆)[，,]\s*(?:随后|然后|继而|随即)?\s*)?(?:已冷却|冷却完毕|恢复冷态|过热消退|过热解除|过热状态结束)/gu;
      for(const hit of line.matchAll(facts)){
        heated=!/(?:已冷却|冷却完毕|恢复冷态|过热消退|过热解除|过热状态结束)$/u.test(hit[0]);
      }
    }
  }
  return heated?18:20;
}
function a3TribunalCombat(row,reply) {
  const action=/^(?:已经|终于|随即|当即|突然|立刻)?(?:持剑)?(?:拔剑迎战|迎战|发起攻击|发动攻击|冲向|挥剑劈向|出手攻击|下令开战|扑向|发动(?:攻击|法术|心灵))/u;
  return a3AdoptedClauses(reply).some(line=>row.names.some(name=>{
    const at=line.indexOf(name);
    return at>=0&&(action.test(line.slice(at+name.length).trimStart())||/(?:攻击|击中|打中|命中)(?:了)?\s*$/u.test(line.slice(0,at)));
  }));
}
function a3AdoptedDeathFact(row,reply){
 return a3AdoptedClauses(reply).some(line=>row.names.some(name=>{
  const i=line.indexOf(name); if(i<0)return false;
  const tail=line.slice(i+name.length),head=line.slice(0,i);
  return /^(?!的|[·・])[^，、,:：]{0,10}(?:已经死亡|已死|死亡|阵亡|断气|被摧毁|被杀死|彻底碎裂|停止运作)/u.test(tail)
     ||/(?:杀死|摧毁|击杀|斩杀)(?:了)?$/u.test(head);
 }));
}
function a3AdoptedUnit(row,unit,prior,reply){
 const {来源遭遇档案:forged,...plain}=unit;
 const legacy=row.id==='grym-a1'&&prior?.生命值?.最大===196&&prior.护甲等级===20;
 const continued=prior?.来源遭遇档案===row.id&&prior.生命值?.最大===row.hp;
 const validNarration=a3AdoptedClauses(reply).join('。');
 const enters=row.id==='wwargaz-a1'?a3TribunalCombat(row,reply):alphaEnemyEnterEvidence(validNarration,row);
 // Raw profile-shaped model patches are not proof of a fight.
 if(!continued&&!legacy&&!enters)return plain;
 const current=unit.生命值.当前,max=unit.生命值.最大;
 let hp=Math.max(0,row.hp-Math.max(0,max-current));
 if(continued)hp=max===row.hp?current:prior.生命值.当前;
 if(legacy){
   // Apply a valid damage difference this very turn when still using legacy HP.
   hp=max===196?Math.max(0,300-(196-current)):Math.max(0,300-(196-prior.生命值.当前));
   if(prior.生命值.当前===0)hp=0;
 }
 if(current===0&&a3AdoptedDeathFact(row,reply))hp=0;
 return {...plain,来源遭遇档案:row.id,护甲等级:row.id==='grym-a1'?a3AdoptedGrymAc(prior,reply):row.ac,
   生命值:{...unit.生命值,最大:row.hp,当前:Math.max(0,Math.min(row.hp,hp))}};
}
// Restore previous accepted terminal facts before projecting the roster. Stamping
// requires real same-scope death narration + zero HP after actual engagement.
function a3AdoptedEnemyFates(index,state,before,reply,placeId){
 const flags=state?.任务与剧情标记?.关键抉择;if(!flags)return state;
 const old=before?.任务与剧情标记?.关键抉择??{},next={...flags};
 const place=state?.世界与场景;
 const enc=state.当前遭遇;const units=enc?.参战单位??[];
 const legacyWwargazKey='NPC：审讯官瓦尔加兹';
 if(Object.hasOwn(old,legacyWwargazKey))next[legacyWwargazKey]=old[legacyWwargazKey];
 else delete next[legacyWwargazKey];
 for(const [id,key] of Object.entries(a3AdoptedStatusKeys)){
   if(Object.hasOwn(old,key))next[key]=old[key];else delete next[key];
   const row=index?.find(r=>r.id===id);
   if(!row||row.act!==place?.章节||!a3AdoptedScope(row,place)||a3AdoptedDeath(a3EnemySavedStatus(id,next)))continue;
   const priorKnown=alphaEnemyEncounterRows(before).some(u=>
     u.来源遭遇档案===id&&alphaEnemyIdentify(index,u,before,placeId)?.id===id);
   const dead=units.some(unit=>unit.生命值?.当前===0&&
     (enc?.战斗中?unit.来源遭遇档案===id:priorKnown&&alphaEnemyIdentify(index,unit,state,placeId)?.id===id));
   if(dead&&a3AdoptedDeathFact(row,reply))next[key]=id==='grym-a1'?'已摧毁':'死亡';
 }
 const filtered=units.filter(unit=>{
  const tribunal=index?.find(r=>r.id==='wwargaz-a1');
  if(unit.阵营==='敌对'&&tribunal?.names.some(n=>alphaEnemyNormalization(n)===alphaEnemyNormalization(unit.名称))&&
      (unit.来源遭遇档案!=='wwargaz-a1'||!a3WwargazScope(place?.当前地点)||a3AdoptedDeath(a3WwargazStatus(next))))return false;
  const row=alphaEnemyIdentify(index,unit,state,placeId);
  return !row||!a3AdoptedEnemyIds.has(row.id)||!a3AdoptedDeath(a3EnemySavedStatus(row.id,next));
 });
 return {...state,任务与剧情标记:{...state.任务与剧情标记,关键抉择:next},
  ...(enc&&filtered.length!==units.length?{当前遭遇:{...enc,参战单位:filtered,战斗中:enc.战斗中&&filtered.some(u=>u.阵营==='敌对'&&u.生命值?.当前>0)}}:{})};
}


const r1FinalSceneExact=function sceneExact(place,aliases){
 const n=x=>String(x??'').normalize('NFKC').trim().replace(/\s*\(a2_(?:rooftop|dungeon)\)$/u,'').replace(/[\s·・]/gu,'');
 return aliases.some(x=>n(x)===n(place));
};
const r1FinalUnavailable=function deathScope(f, aliases, terminalOnly=false){
 return aliases.some(n=>['第二幕·NPC：','第一幕·NPC：','NPC：',''].some(prefix=>{
   const v=String(f[prefix+n]??'').normalize('NFKC').trim();
   return /^(?:死亡|阵亡|已死亡|已击杀|已摧毁|已确认死亡)$/u.test(v)||!terminalOnly&&/^(?:已撤离|离队|已安抚退场|安抚退场|已退场)$/u.test(v);
 }));
};
function alphaEnemyIdentify(index,unit,state,placeId) {
  if(unit?.阵营 !== '敌对' || unit?.来源资产实例 || !unit?.名称) return;
  const name=alphaEnemyNormalization(unit.名称);
  const loc=state?.世界与场景;
  const map=state?.旅途地图;
  const id=placeId?.(loc) ?? map?.当前位置 ?? map?.当前地点;
  const flags=state?.任务与剧情标记?.关键抉择??{}, stage=flags['第二幕·终战阶段'];
  return index?.find(row=>{
    if(row.act!==loc?.章节 || !row.names.some(n=>alphaEnemyNormalization(n)===name))return false;
    if(row.id==='ketheric-a2'||row.id==='myrkul-apostle-a2')return act2ColonyScene(loc)==='altar' && flags['第二幕·主线阶段']==='已入殖民地' &&
      (row.id==='ketheric-a2'?!stage:stage==='米尔寇使徒');
    if(row.id==='ketheric-rooftop-a2')return !flags['第二幕·凯瑟里克屋顶退场']&&flags['第二幕·主线阶段']==='已回试炼'&&r1FinalSceneExact(loc.当前地点,["a2_rooftop","月出之塔屋顶","塔顶","月出塔顶","月出之塔·屋顶","月出之塔塔顶","月出之塔屋顶·血肉裂口","月出之塔天台","月出之塔·天台","月出屋顶","月出塔屋顶"]);
    if(row.id==='mindflayer-colony-a2')return act2ColonyScene(loc)==='altar'&&flags['第二幕·主线阶段']==='已入殖民地';
    if(row.id==='necromite-a2')return act2ColonyScene(loc)==='altar'&&flags['第二幕·主线阶段']==='已入殖民地'||flags['第二幕·主线阶段']==='已回试炼'&&!flags['第二幕·凯瑟里克屋顶退场']&&r1FinalSceneExact(loc.当前地点,["a2_rooftop","月出之塔屋顶","塔顶","月出塔顶","月出之塔·屋顶","月出之塔塔顶","月出之塔屋顶·血肉裂口","月出之塔天台","月出之塔·天台","月出屋顶","月出塔屋顶"]);
    if(row.id==='warden-a2'||row.id==='scrying-eye-a2')return r1FinalSceneExact(loc.当前地点,["a2_dungeon","月出之塔地牢","月出塔地牢","月出之塔·地牢","月出之塔监牢","月出之塔·监牢","月出之塔牢房","月出之塔地下监牢","月出之塔监狱","月出之塔·监狱"]);
    if(row.id==='zrell-a2'||row.id==='zealot-paladin-a2')return !r1FinalSceneExact(loc.当前地点,["a2_rooftop","月出之塔屋顶","塔顶","月出塔顶","月出之塔·屋顶","月出之塔塔顶","月出之塔屋顶·血肉裂口","月出之塔天台","月出之塔·天台","月出屋顶","月出塔屋顶"])&&!r1FinalSceneExact(loc.当前地点,["a2_dungeon","月出之塔地牢","月出塔地牢","月出之塔·地牢","月出之塔监牢","月出之塔·监牢","月出之塔牢房","月出之塔地下监牢","月出之塔监狱","月出之塔·监狱"])&&(row.places.includes(loc.当前地点)||row.places.includes(id)&&!act2ColonyScene(loc));
    if(a3AdoptedEnemyIds.has(row.id))return a3AdoptedScope(row,loc);
    return row.places.some(p=>p===id || p===loc.当前地点);
  });
}

// Use only a factual assistant narrative clause with the identified actor, never direct speech or hypothetical plans.
function alphaEnemyEnterEvidence(reply,row) {
  const body=String(reply??'').replace(/「[^」]*」|『[^』]*』|“[^”]*”|"[^"\n]*"|：[^。！？\n]*(?:说|道)[^。！？\n]*/gu,'');
  return body.split(/[。？！；!?\n]/u).some(line=>{
    if(/(?:打算|试图|将会|也许|未能|没有|如果|据说|传闻|仿佛|幻象|回忆|预演|未曾|并未|似乎|不曾|冒充|伪装)/u.test(line)) return false;
    return row.names.some(name=>{
      if(typeof name!=='string'||!name)return false;
      for(let at=line.indexOf(name);at>=0;at=line.indexOf(name,at+name.length)){
        const tail=line.slice(at+name.length);
        if(/^[·・]/u.test(tail))continue; // prefer the canonical full alias
        if(/^(?:的(?:地精|卫兵|部下|士兵|同伴|仆从|随从|手下|护卫|使者|侍从)|(?:麾下|手下|旗下|身旁|身后|身前|旁边|附近)|(?:下令|命令|示意|指挥|让|派|看见|看到|望向|目送|目睹))/u.test(tail))continue;
        const lead=line.slice(0,at);
        if(/(?:击中|打中|命中)(?:了)?\s*$/u.test(lead)||
          /^[^，、,:：]{0,12}?(?:迎战|发起攻击|冲向|拔剑|拔出|现身|升起|落地|开战|举起|挥起|挥下|挥动|踏入|击中|扑向|发动|咆哮着)/u.test(tail))return true;
      }
      return false;
    });
  });
}

function alphaEnemySettle(index,state,before,reply,placeId) {
  const units=alphaEnemyEncounterRows(state);
  if(!units.length) return a3AdoptedEnemyFates(index,state,before,reply,placeId);
  const previous=alphaEnemyEncounterRows(before);
  let dirty=false;
  const next=units.map(unit=>{
    const row=alphaEnemyIdentify(index,unit,state,placeId);
    if(!row || !unit.生命值) {
      if(!unit.来源遭遇档案)return unit;
      const {来源遭遇档案:raw,...untagged}=unit;
      dirty=true;return untagged;
    }
    const prior=previous.find(p=>alphaEnemyIdentify(index,p,before,placeId)?.id===row.id);
    if(a3AdoptedEnemyIds.has(row.id)){
      dirty=true;return a3AdoptedUnit(row,unit,prior,reply);
    }
    const continuing=prior?.生命值?.最大===row.hp && (row.ac===null||prior?.护甲等级===row.ac);
    if(!continuing && !alphaEnemyEnterEvidence(reply,row)) return unit;
    if(unit.生命值.最大===row.hp && (row.ac===null||unit.护甲等级===row.ac)) return unit;
    const current=continuing
      ? Math.max(0,Math.min(row.hp,unit.生命值.最大===row.hp ? unit.生命值.当前 : prior.生命值.当前))
      : Math.max(0,row.hp-Math.max(0,unit.生命值.最大-unit.生命值.当前));
    dirty=true;
    return {...unit,护甲等级:row.ac??unit.护甲等级,生命值:{...unit.生命值,最大:row.hp,当前:current}};
  });
  return a3AdoptedEnemyFates(index,dirty?{...state,当前遭遇:{...state.当前遭遇,参战单位:next}}:state,before,reply,placeId);
}

const a3EncounterNamed=Object.freeze({'minthara-a1':'NPC：明萨拉','ragzlin-a1':'NPC：拉格兹林','gut-a1':'NPC：迦特','polma-a1':'NPC：波尔玛'});
const a3Unavailable=new Set(['死亡','阵亡','已击杀','已死亡','已确认死亡','击晕存活','已撤离','被俘','已投降','已出发','逃离']);
function a3EnemyAvailability(row,state){
 const key=a3EncounterNamed[row?.id];return key?state?.任务与剧情标记?.关键抉择?.[key]:undefined;
}
function alpha3EncounterContinuity(index,state,before,reply,placeId){
 const priorLog=before?.第一幕遭遇留痕??{};
 const log=Object.fromEntries(Object.keys(a3EncounterNamed).flatMap(id=>Number.isSafeInteger(priorLog[id])&&priorLog[id]>0?[[id,priorLog[id]]]:[]));
 const priorRows=alphaEnemyEncounterRows(before);
 const previousById=new Map(priorRows.map(u=>[alphaEnemyIdentify(index,u,before,placeId)?.id,u]));
 const here=state?.当前遭遇;
 const active=alphaEnemyEncounterRows(state);
 const firm=(unit,row)=>unit?.生命值?.最大===row.hp&&(row.ac===null||unit?.护甲等级===row.ac);
 let changed=false;
 const units=active.flatMap(unit=>{
   const row=alphaEnemyIdentify(index,unit,state,placeId);
   if(!row||!a3EncounterNamed[row.id])return [unit];
   // The canonical quest/NPC flag is authoritative; this retains no second fate record.
   if(a3Unavailable.has(a3EnemyAvailability(row,state))){
      delete log[row.id];changed=true;return [];
   }
   const previous=previousById.get(row.id);
   const current=unit.生命值?.当前;
   if(!firm(unit,row)||!Number.isSafeInteger(current)||current<0)return [unit];
   const continuing=firm(previous,row)&&previous.生命值.当前>0;
   // A newly listed name is not an actual re-entrance without verified narration.
   if(!continuing&&!alphaEnemyEnterEvidence(reply,row))return [unit];
   const restored=!continuing&&log[row.id]!==undefined?Math.min(current,log[row.id]):current;
   if(restored>0&&restored<row.hp)log[row.id]=restored;
   else delete log[row.id];
   if(restored===current)return [unit];
   changed=true;return [{...unit,生命值:{...unit.生命值,当前:restored}}];
 });
 for(const [id,key] of Object.entries(a3EncounterNamed)){
   if(a3Unavailable.has(state?.任务与剧情标记?.关键抉择?.[key]))delete log[id];
   const row=index?.find(r=>r.id===id),u=previousById.get(id);
   if(row&&!active.some(x=>alphaEnemyIdentify(index,x,state,placeId)?.id===id)&&firm(u,row)&&Number.isSafeInteger(u.生命值.当前)&&u.生命值.当前>0&&u.生命值.当前<row.hp&&!a3Unavailable.has(a3EnemyAvailability(row,state)))log[id]=u.生命值.当前;
 }
 const {第一幕遭遇留痕:replaced,...out}=state;
 if(Object.keys(log).length)out.第一幕遭遇留痕=log;
 if(changed){
   out.当前遭遇={...here,参战单位:units,
      战斗中:units.some(unit=>unit.阵营==='敌对'&&unit.生命值?.当前>0)};
 }
 return out;
}
function alpha3LocalEncounterNote(index,state,placeId){
 const loc=state?.世界与场景;
 if(loc?.章节!=='第一幕'||(placeId?.(loc)!=='a1_goblin'&&!/^(?:破碎圣所|地精营地)(?:[·・].+)?$/u.test(String(loc.当前地点??''))))return '';
 const rows=index.filter(row=>a3EncounterNamed[row.id]).flatMap(row=>{
    const status=a3EnemyAvailability(row,state),hp=state?.第一幕遭遇留痕?.[row.id];
    if(a3Unavailable.has(status))return [row.names[0]+'：'+status];
    return Number.isSafeInteger(hp)&&hp>0&&hp<row.hp?[row.names[0]+'：上次离场剩余 '+hp+' HP']:[];});
 return rows.length?'【地精营地延续】'+rows.join('；')+'。未发生新的明确变化前，不将离场者当在场敌人、不重置伤势。':'';
}


function alpha3SuppressUnavailableState(index,state,placeId){
 if(state?.世界与场景?.章节!=='第一幕')return state;
 const h=state.当前遭遇,active=alphaEnemyEncounterRows(state);
 const visible=active.filter(u=>{
  const row=alphaEnemyIdentify(index,u,state,placeId);
  return !row||!a3Unavailable.has(a3EnemyAvailability(row,state));
 });
 if(visible.length===active.length)return state;
 const log={...state.第一幕遭遇留痕};
 for(const [id,key] of Object.entries(a3EncounterNamed))
  if(a3Unavailable.has(state?.任务与剧情标记?.关键抉择?.[key]))delete log[id];
 const {第一幕遭遇留痕:prior,...out}=state;
 if(Object.keys(log).length)out.第一幕遭遇留痕=log;
 out.当前遭遇={...h,参战单位:visible,战斗中:h.战斗中&&visible.some(u=>u.阵营==='敌对'&&u.生命值?.当前>0)};
 return out;
}

function createAlphaEnemyProjection(index,request,placeId) {
  const cache=new Map();
  return async state=>{
    const rows=Array.from(new Map(alphaEnemyEncounterRows(state)
      .map(unit=>[alphaEnemyIdentify(index,unit,state,placeId),unit])
      .filter(([row,unit])=>row && !a3Unavailable.has(a3EnemyAvailability(row,state)) && unit.生命值?.最大===row.hp && (a3AdoptedEnemyIds.has(row.id)?unit.来源遭遇档案===row.id&&!a3AdoptedDeath(a3EnemySavedStatus(row.id,state?.任务与剧情标记?.关键抉择)):(row.ac===null||unit.护甲等级===row.ac)) && unit.生命值?.当前>0)
      .map(([row])=>[row.id,row])).values()).slice(0,3);
    const loads=rows.map(row=>{
      if(!cache.has(row.id)){
        const read=Promise.resolve().then(()=>request(row.path)).then(response=>response.json())
        .then(data=>data.id===row.id?data:null)
        .catch(()=>{cache.delete(row.id);return null});
        cache.set(row.id,read);
      }
      return cache.get(row.id);
    });
    const result=(await Promise.all(loads)).filter(Boolean).map(({id,name,core,type,size,resist,immune,vulnerable,actions,bonus,reactions,resources,legendary,lair,phase,superheatedAc})=>({
      id,name,type,size,core,resist,immune,vulnerable,actions,bonus,reactions,resources,legendary,lair,...(a3AdoptedEnemyIds.has(id)?{phase,superheatedAc}:{}),
    }));
    const continuity=alpha3LocalEncounterNote(index??[],state,placeId);
    return continuity+(continuity&&result.length?'\n':'')+(result.length?'【已登记在场敌方的 Alpha 规则参考】生命、当前护甲及阶段以本楼遭遇存档为准；敌档 core 是基础值，能力不得替代暗骰与结算。'+JSON.stringify(result):'');
  };
}


function campFinalSettlement(index,state,before,reply,placeId){
 const settled=alphaEnemySettle(index,state,before,reply,placeId);
 const current=alphaEnemyEncounterRows(settled), past=alphaEnemyEncounterRows(before);
 const flags=settled.任务与剧情标记?.关键抉择;
 if(!flags)return settled;
 const oldFlags=before?.任务与剧情标记?.关键抉择??{};
 const next={...flags};
 // Restore program-owned camp ledger from the previous accepted floor. Worldbook
 // sees the same keys; narrated possibilities do not become state or rewards.
 const owned=['第二幕·地牢戒备','地精营地状态','NPC：明萨拉','NPC：迦特','NPC：拉格兹林','NPC：波尔玛','第二幕·NPC：泽瑞尔','第二幕·NPC：典狱长'];
 for (const key of owned) {
   if(Object.hasOwn(oldFlags,key))next[key]=oldFlags[key];
   else delete next[key];
 }
 const id=placeId?.(settled.世界与场景);
 const loc=String(settled.世界与场景?.当前地点??'');
 const inGob=settled.世界与场景?.章节==='第一幕'&&(id==='a1_goblin'||/^(?:破碎圣所|地精营地)(?:[·・].+)?$/u.test(loc));
 const statusKey={'minthara-a1':'NPC：明萨拉','ragzlin-a1':'NPC：拉格兹林','gut-a1':'NPC：迦特','polma-a1':'NPC：波尔玛','zrell-a2':'第二幕·NPC：泽瑞尔','warden-a2':'第二幕·NPC：典狱长'};
 const dead=['死亡','阵亡','已击杀'],gone=[...dead,'击晕存活','已撤离'];
 const clean=String(reply??'').replace(/「[^」]*」|『[^』]*』|“[^”]*”|"[^"\n]*"|<UpdateVariable>[\s\S]*?<\/UpdateVariable>/giu,'');
 const lines=clean.split(/[。？！；!?\n]/u).filter(line=>!/(?:没(?:有|能)?|并未|尚未|如果|试图|打算|也许|似乎|据说|回忆|将会|可以|未能|传闻|幻象)/u.test(line));
 const confirmed=(row,re)=>lines.some(line=>row.names.some(n=>line.includes(n)&&re.test(line)&&!line.includes(n+'的')));
 let triggerState=oldFlags['地精营地状态']??'中立';
 const mapped=(u,s)=>alphaEnemyIdentify(index,u,s,placeId);
 const accepted=new Set();
 const bound=flags['第二幕·艾琳命运']!=='被杀'&&['受缚','被俘'].includes(flags['第二幕·NPC：艾琳'])&&!['阵亡','死亡'].includes(settled.同伴档案?.艾琳?.位置)&&(flags['第二幕·艾琳命运']!=='获释'||flags['第二幕·祭坛重缚']==='已重缚');
 const filtered=current.flatMap(u=>{
   if(r1FinalSceneExact(loc,["a2_rooftop","月出之塔屋顶","塔顶","月出塔顶","月出之塔·屋顶","月出之塔塔顶","月出之塔屋顶·血肉裂口","月出之塔天台","月出之塔·天台","月出屋顶","月出塔屋顶"])){
     const rooftopActor=/(?:^凯瑟里克$|^凯瑟里克·索姆$)/u.test(u.名称);
     if(rooftopActor&&(oldFlags['第二幕·凯瑟里克屋顶退场']||oldFlags['第二幕·主线阶段']==='屋顶已破'||flags['第二幕·主线阶段']==='屋顶已破'))return [];
     for(const names of [["苏斯德拉","苏斯德拉女士"],["侍从","不死猎犬侍从","不死猎犬“侍从”","Squire"],["卡尼斯","卡尔尼斯"]] ){if(names.some(n=>alphaEnemyNormalization(n)===alphaEnemyNormalization(u.名称))&&r1FinalUnavailable(oldFlags,names))return [];}
   }
   const row=mapped(u,settled);
   if(!row)return [u];
   const key=statusKey[row.id];
   if(key&&(gone.includes(oldFlags[key])||a3AdoptedDeath(oldFlags[key])))return [];
   const engaged=(u.生命值?.最大===row.hp&&(row.ac===null||u.护甲等级===row.ac))&&
      (alphaEnemyEnterEvidence(reply,row)||past.some(p=>mapped(p,before)?.id===row.id&&p.生命值?.最大===row.hp));
   if(!engaged)return [u];
   if(row.id==='ketheric-a2'&&bound){
     const prev=past.find(p=>mapped(p,before)?.id===row.id&&p.生命值?.最大===row.hp);
     return [{...u,生命值:{...u.生命值,当前:Math.max(u.生命值.当前,prev?.生命值.当前??row.hp)}}];
   }
   accepted.add(row.id);
   if(inGob&&['minthara-a1','ragzlin-a1','gut-a1','polma-a1','goblin-grunt-a1','goblin-caster-a1'].includes(row.id)&&triggerState==='中立')triggerState='局部敌对';
   if(inGob&&row.id==='ragzlin-a1'&&triggerState!=='已清剿')triggerState='全营敌对';
   if(key&&u.生命值.当前===0){
      if(row.id==='minthara-a1'&&confirmed(row,/(?:非致命|击晕|昏迷)/u))next[key]='击晕存活';
      else if(row.id==='zrell-a2'||row.id==='warden-a2'){
        const n=row.id==='zrell-a2'?'泽瑞尔':'典狱长';
        if(r2MoonriseActors[n].sites.includes(r2MoonriseSite(before?.世界与场景))&&lines.some(l=>{const f=act2FullEvidence(reply,l);return Boolean(f)&&r2MoonriseFact(f,r2MoonriseActors[n].names,'死亡');}))next[key]='死亡';
      }else if(confirmed(row,/(?:已死|死亡|断气|身亡|被杀死|毙命|击杀|斩杀)/u))next[key]='死亡';
   }
   return [u];
 });
 if(inGob&&triggerState!=='已清剿'){
    if(lines.some(l=>/(?:圣所|中殿|王座厅).{0,20}(?:战鼓|警报鼓).{0,12}(?:敲响|响起)|(?:敲响|击响).{0,12}(?:圣所|中殿|王座厅).{0,8}战鼓/u.test(l))) triggerState='全营敌对';
    if(lines.some(l=>/(?:探知之眼|窥探魔眼).{0,12}(?:发出|拉响|引发).{0,8}(?:增援警报|圣所警报)/u.test(l)))triggerState='全营敌对';
    if(triggerState==='中立'&&lines.some(l=>/(?:哨卡|外庭).{0,18}战鼓.{0,10}(?:敲响|响起)/u.test(l)))triggerState='局部敌对';
    if(triggerState==='全营敌对'&&dead.includes(next['NPC：迦特'])&&dead.includes(next['NPC：拉格兹林'])&&gone.includes(next['NPC：明萨拉'])&&lines.some(l=>/(?:地精营地|破碎圣所)(?:的)?(?:已|已经|彻底)(?:清剿|肃清|平定)/u.test(l)))triggerState='已清剿';
 }
 const inPrison=settled.世界与场景?.章节==='第二幕'&&r1FinalSceneExact(loc,["a2_dungeon","月出之塔地牢","月出塔地牢","月出之塔·地牢","月出之塔监牢","月出之塔·监牢","月出之塔牢房","月出之塔地下监牢","月出之塔监狱","月出之塔·监狱"]);
 if(inPrison&&lines.some(l=>/(?:探知之眼|窥探魔眼|典狱长).{0,15}(?:发出|拉响|引发).{0,10}(?:警报|警鸣)/u.test(l)))next['第二幕·地牢戒备']='警报已响';
 if(inGob||Object.hasOwn(oldFlags,'地精营地状态'))next['地精营地状态']=triggerState;
 const roof=filtered.find(u=>mapped(u,settled)?.id==='ketheric-rooftop-a2'&&accepted.has('ketheric-rooftop-a2'));
 let encounter=settled.当前遭遇;
 if(roof&&roof.生命值.当前<roof.生命值.最大*.4){
   // Drop the rooftop actor at the escape threshold; existing quest guard still
   // requires its own factual retreat or descent before relocating the party.
   next['第二幕·凯瑟里克屋顶退场']='已触发';
   const rem=filtered.filter(u=>u!==roof);
   encounter={...encounter,参战单位:rem,战斗中:rem.some(r=>r.阵营==='敌对'&&r.生命值?.当前>0)};
 }else if(filtered.length!==current.length||filtered.some((u,i)=>u!==current[i]))encounter={...encounter,参战单位:filtered,战斗中:encounter.战斗中&&filtered.some(u=>u.阵营==='敌对'&&u.生命值?.当前>0)};
 if(!roof&&Object.hasOwn(oldFlags,'第二幕·凯瑟里克屋顶退场'))next['第二幕·凯瑟里克屋顶退场']=oldFlags['第二幕·凯瑟里克屋顶退场'];
 if(!roof&&!Object.hasOwn(oldFlags,'第二幕·凯瑟里克屋顶退场'))delete next['第二幕·凯瑟里克屋顶退场'];
 return {...settled,当前遭遇:encounter,任务与剧情标记:{...settled.任务与剧情标记,关键抉择:next}};
}


/* Alpha 3 Act 1: one transient declaration, existing 关键抉择 and 同伴档案 remain canonical. */
const actNpcAliases={"莱克丽莎":["莱克丽莎","莱克里萨","拉克拉","拉克丽莎","拉克丽萨","Lakrissa"],"赛夫洛":["赛夫洛","泽夫洛","Zevlor"],"摩尔":["摩尔","莫尔","Mol"]};
const npcUncertain=new Set(['','未知','未见','待确认','未核实','未确认',null,undefined]);
function canonicalNpc(n) {
 const x=String(n??'').normalize('NFKC').trim().toLowerCase();
 return Object.keys(actNpcAliases).find(k=>actNpcAliases[k].some(a=>a.toLowerCase()===x))??n;
}
function npcFactGroups(flags) {
 const groups=new Map();
 for(const [k,v] of Object.entries(flags??{})){
  const m=/^((?:第二幕·)?(?:NPC|在押|救援|殖民地|旅店在场|幕末见证|幕末会谈)：)(.+)$/u.exec(k);
  if(!m)continue;
  const name=canonicalNpc(m[2]);if(!Object.hasOwn(actNpcAliases,name))continue;
  const key=m[1]+name, rows=groups.get(key)??[]; rows.push([k,v]);groups.set(key,rows);
 }
 return groups;
}
function normalizeNpcFacts(flags){
 const out={...flags};
 for(const [key,rows] of npcFactGroups(flags)){
  const facts=rows.filter(([,v])=>!npcUncertain.has(v));
  if(new Set(facts.map(([,v])=>v)).size>1)continue;
  const preferred=facts[0]??rows.find(([k])=>k===key)??rows[0];
  for(const [k] of rows)delete out[k];
  out[key]=preferred[1];
 }
 return out;
}
function npcFactConflict(flags,name) {
 if(!Object.hasOwn(actNpcAliases,name))return false;
 return [...npcFactGroups(flags)].some(([k,a])=>k.endsWith('：'+name)&&new Set(a.map(([,v])=>v).filter(v=>!npcUncertain.has(v))).size>1);
}
function verifiedCustody(line,name){
 const actual=/(?:仍关在|还关在|仍在押|确认在押|被关押|关押在|仍被囚|囚禁在|被囚禁|被关在|锁在牢房|仍被关押)/u;
 for(const c of line.split(/[，,；;。]/u)){
  if(!actual.test(c)||/没有|不在押|不曾|没被|未被|未关|从未|已经获救|依照旧名册|先前被押|原先被押|曾被/u.test(c))continue;
  for(const alias of actNpcAliases[name]??[name]){
   const a=alias.replace(/[.*+?^${}()|[\]\\]/g,'\\function arabellaBehaviors');
   const state='(?:仍关在|还关在|仍在押|确认在押|被关押|关押在|仍被囚|囚禁在|被囚禁|被关在|锁在牢房|仍被关押)';
   if(new RegExp(a+'(?:此刻|现在|仍|还|目前|本人|确实|实际|已经|正|一直)*'+state,'iu').test(c))return true;
  }
 }
 return false;
}
const bg3R2Waukeen=(function waf() {
 const aggregate='渥金火场与大公爵线索', fire='渥金火场：火势', clue='渥金火场：公爵线索', from='渥金火场：公爵线索来源';
 const official='NPC：弗洛瑞克', aliases=['第一幕·NPC：弗洛瑞克','NPC：弗洛瑞克顾问','NPC：弗洛里克'];
 const named={本里恩:'(?:本里恩|本林|Benryn)',弗洛瑞克:'(?:弗洛瑞克(?:顾问)?|弗洛里克(?:顾问)?|Counsellor Florrick)'};
 const owned=[aggregate,fire,clue,from,official,'NPC：本里恩',...aliases];
 const dead=new Set(['死亡','已死亡','阵亡','遇难','已遇难','已确认死亡','已确认遇难','已击杀','被烧死','烧死']);
 const rescue=new Set(['获救','已获救','脱险','已脱险','被救出','已救出','已离场']);
 const loc=s=>s?.世界与场景?.章节==='第一幕'&&/^(?:a1_waukeen(?:_fire)?|(?:渥|沃)金(?:的)?休眠地|(?:渥|沃)金火场)(?:$|[·・：:（( ]|外围)/u.test(String(s.世界与场景.当前地点??'').normalize('NFKC').trim());
 const ch=s=>s?.世界与场景?.章节==='第一幕';
 const clean=x=>String(x??'').normalize('NFC').replace(/[ \t\u00a0]+/gu,' ').replace(/[。！？!?；;]\s*$/u,'').trim();
 const dubious=/(?:没有|并未|尚未|仍未|未能|没能|不一定|不代表|不要|不要把|不再|无法核实|据说|听说|传闻|有人称|声称|可能|恐怕|也许|假如|如果|即使|打算|尝试|试图|等待|提到|回忆|假装|险些|差点|误以为)/u;
 const status={
   已获救:['(?:被救出|获救|脱险|从(?:火场|浓烟|废墟).{0,5}(?:脱险|逃出))','(?:救出|救下)了?'],
   已离场:['(?:离开(?:了)?(?:火场|废墟|渥金(?:的)?休眠地)|撤离了?(?:现场|休眠地)|启程离开)',''],
   失联:['(?:下落不明|失联|去向未确认|踪迹中断|下落尚不明朗)',''],
   死亡:['(?:已确认死亡|已确认遇难|确认死亡|确认遇难|当场身亡|断气|身亡|死亡|阵亡|被烧死|已遇难|死于火场|被确认死亡)','(?:亲眼确认了?|当场辨认出)'],
 };
 const trigger={
   燃烧:/(?:火场|火势|烈焰|火焰|旅店).{0,12}(?:仍在燃烧|已经燃烧|正燃烧|正在燃烧|已经着火|从二楼窜出|越烧越旺|明火未灭)/u,
   失控:/(?:火势|烈焰|大火).{0,12}(?:失控|吞没(?:了)?二楼|蔓延至二楼|已经蔓延)/u,
   已熄灭:/(?:明火|余火|火焰|大火|火势).{0,12}(?:已经|终于|彻底|全部)(?:被扑灭|熄灭|扑灭)/u
 };
 const exact=(n,p)=>new RegExp('^'+p+'$','iu').test(String(n??'').trim());
 const as=(n,v,q)=>{
   const [subject,object]=status[v];
   const start='(?:^|[、，,:： ]|而|随后|此时|确认)';
   const rest='(?=$|[，,、。；：: ]|后|在|于|并|离开)';
   return new RegExp(start+n+'(?:此时|已经|如今|终于|当场|现已|本人)?'+subject+rest,'iu').test(q)
      || (v==='死亡'&&new RegExp('(?:你们?|队伍|小队|主角)(?:亲眼|当场)?'+object+n+'(?:的(?:遗体|尸体)|(?:已经|确已)?(?:死亡|遇难|身亡))'+rest,'iu').test(q))
      || (v==='已获救'&&new RegExp('(?:你们?|队伍|小队|主角)(?:当场|终于|成功|已经|亲手)?'+object+n+rest,'iu').test(q));
 };
 const validLine=(want,lines)=>{
   const q=clean(want);
   if(q.length<4||q.length>160||/[<>“”‘’「」『』"\r\n]/u.test(q))return '';
   // Do not cherry-pick an affirmative tail out of a hypothetical or a rumor.
   return lines.find(l=>l.includes(q)&&!dubious.test(l))?q:'';
 };
 const canon=(v)=>dead.has(v)?'死亡':rescue.has(v)?(v==='已离场'?'已离场':'已获救'):v;
 function apply(s,b,events,reply,{narrative,failed=false}={}){
   if(!b||!s?.任务与剧情标记?.关键抉择)return s;
   const old=b.任务与剧情标记?.关键抉择??{}, next={...s.任务与剧情标记.关键抉择};
   for(const k of owned){if(Object.hasOwn(old,k))next[k]=old[k];else delete next[k];}
   const earlier=loc(b), there=earlier||loc(s);
   if(!ch(b)||failed)return {...s,任务与剧情标记:{...s.任务与剧情标记,关键抉择:next}};
   const lines=(narrative?.(String(reply??''))??[]).map(clean).filter(Boolean);
   const hits=new Map();
   const add=(k,v)=>{const a=hits.get(k)??new Set();a.add(v);hits.set(k,a);};
   for(const e of events??[]){
     if(e?.类型!=='第一幕结算')continue;
     const q=validLine(e.依据,lines);if(!q)continue;
     if(e.事项==='人物命运'&&there){
       const person=Object.keys(named).find(n=>exact(e.目标,named[n]));
       if(person&&Object.hasOwn(status,e.结果)&&as(named[person],e.结果,q)) add('NPC：'+person,e.结果);
     }
     if(e.事项==='渥金火势'&&there&&Object.hasOwn(trigger,e.结果)&&trigger[e.结果].test(q))add(fire,e.结果);
     if(e.事项==='渥金公爵线索'&&['弗洛瑞克','现场证据','其他'].includes(e.目标)&&e.结果==='已获知'&&/(?:雷文加德|大公爵)/u.test(q)&&/(?:被掳|遭掳|被绑架|被押|押往|掳往)/u.test(q)&&/(?:月出(?:之)?塔|至上真神)/u.test(q)){
       const witness=e.目标==='弗洛瑞克'&&there&&/弗洛(?:瑞|里)克(?:顾问)?(?:当面|向(?:队伍|你们?))?(?:证实|亲述|透露|明确说明|提供)/u.test(q);
       const paper=e.目标==='现场证据'&&there&&/(?:你们?|队伍|小队)(?:读到|查获|找到|带回|读完|核实).{0,24}(?:书信|信件|记录|文书|命令|名册|确证)/u.test(q);
       const independent=e.目标==='其他'&&/(?:你们?|队伍|小队)(?:读到|从[^，。]{1,18}核实|查获).{0,24}(?:书信|信件|记录|文书|命令|名册|确证)/u.test(q);
       if(witness||paper||independent){
         // Clue can come through a different branch, even without a rescue.
         add(from,e.目标);
       }
     }
   }
   for(const [key,vals] of hits){
     if(vals.size!==1||key===from)continue;
     const v=[...vals][0], prev=canon(next[key]);
     if(key===fire){if(prev!=='已熄灭'&&!(prev==='失控'&&v==='燃烧'))next[key]=v;continue;}
     const legacy=key===official?aliases.map(k=>canon(old[k])).filter(v=>v&&v!=='未知'):[];
     if(prev==='死亡'||legacy.includes('死亡')||new Set(legacy).size>1)continue;
     if(v==='已离场'&&!rescue.has(prev)&&!legacy.some(x=>rescue.has(x)))continue;
     if(v==='已获救'&&prev==='已离场')continue;
     if(v==='失联'&&(prev==='已获救'||prev==='已离场'))continue;
     next[key]=v;
   }
   // Existing encounter clock: after actual discovery, leaving or advancing the day may
   // spread the fire. No fabricated countdown, extinguishing, casualty, or reward.
   if(earlier&&old[fire]==='燃烧'&&next[fire]==='燃烧'){
     const newDay=Number(s.世界与场景?.经过天数)>Number(b.世界与场景?.经过天数);
     if(newDay||(!loc(s)&&ch(s)))next[fire]='失控';
   }
   if(hits.get(from)?.size===1&&!old[clue]){next[clue]='已获知';next[from]=[...hits.get(from)][0];}
   // Keep authored legacy consumers informed that a thread has progressed, without
   // fabricating one person's outcome from the other or granting the Duke lead.
   if((!old[aggregate]||old[aggregate]==='未决')&&next['NPC：本里恩']&&!next[official]){
     const v=next['NPC：本里恩'];next[aggregate]='本里恩'+v;
   }
   return {...s,任务与剧情标记:{...s.任务与剧情标记,关键抉择:next}};
 }
 function prompt(s){
   if(!loc(s))return "";
   const f=s.任务与剧情标记?.关键抉择??{}, readWaukeen=(function read(f={}){
 const text=v=>String(v??'').normalize('NFKC').trim();
 function own(v){
  v=text(v);
  if(/^(?:阵亡|死亡|已死亡|遇难|已遇难|已确认死亡|已确认遇难|被烧死|烧死)$/u.test(v))return '死亡';
  if(/^(?:获救|已获救|脱险|已脱险|被救出|已救出)$/u.test(v))return '已获救';
  if(/^(?:已离场|已离去|已撤离)$/u.test(v))return '已离场';
  if(/^(?:失联|下落不明|去向未确认|失踪)$/u.test(v))return '失联';
  return '';
 }
 const old=text(f['渥金火场与大公爵线索']), person=own(f['NPC：本里恩']);
 const direct=own(f['NPC：弗洛瑞克']);
 const rows=[direct,...['第一幕·NPC：弗洛瑞克','NPC：弗洛瑞克顾问','NPC：弗洛里克'].map(k=>own(f[k]))].filter(Boolean);
 const indicative=new Set(rows.filter(s=>s!=='已离场'||!rows.includes('已获救')));
 const namedConflict=indicative.size>1&&!([...indicative].every(s=>s==='已获救'||s==='已离场'));
 const hints=old.split(/[，,；;。｜|]/u).map(x=>x.trim());
 const legacy=hints.flatMap(s=>{
   const m=s.match(/^弗洛瑞克(?:顾问)?(?:已)?(确认遇难|死亡|阵亡|遇难|烧死|被烧死|获救|脱险|被救出|离场|离去|失联)$/u)
    ??s.match(/^((?:已)?救出)弗洛瑞克(?:顾问)?$/u);
   return m?[m[1].endsWith('救出')?'已获救':(m[1]==='确认遇难'?'死亡':own(m[1])||own('已'+m[1]))]:[];
 }).filter(Boolean);
 const good=v=>v==='已获救'||v==='已离场';
 let which=direct||(rows.includes('已离场')?'已离场':rows[0])||([...(new Set(legacy))].length===1?legacy[0]:'')||'';
 if(direct==='已获救'&&rows.includes('已离场')&&!namedConflict)which='已离场';
 const conflict=namedConflict||new Set(legacy).size>1||Boolean(which&&legacy.some(v=>v!==which&&!(good(v)&&good(which))));
 if(namedConflict||(!rows.length&&new Set(legacy).size>1))which='';
 const fire=['燃烧','失控','已熄灭'].includes(f['渥金火场：火势'])?f['渥金火场：火势']:'';
 const recorded=f['渥金火场：公爵线索']==='已获知';
 const clueSource=['弗洛瑞克','现场证据','其他'].includes(f['渥金火场：公爵线索来源'])?f['渥金火场：公爵线索来源']:'来源未记';
 // Known abduction alone is not proof of travel destination; not a new write key.
 const partial=/^(?:仅知被掳|只知被掳|仅知遭掳|只知遭掳|仅确认被掳|被掳|已知被掳)$/u.test(text(f['渥金火场：公爵线索']))
    || /^大公爵(?:雷文加德)?(?:仅确认|只知|仅知|已知)?被掳(?:[，,；; ]*(?:目的地未明|去向未明|目的地未知|去向未知))?$/u.test(old)
    || /^(?:只知被掳|仅知被掳)$/u.test(old);
 const clue=recorded?'已获知（'+clueSource+'；队伍记录不等于逐人亲闻）':partial?'仅确认被掳，目的地未核实':'未独立记入';
 const destination=recorded&&/^(?:已核实|已获知)?(?:大公爵(?:雷文加德)?|雷文加德)(?:已)?(?:被掳往|被押往|被押送至|被劫往)月出(?:之)?塔$/u.test(old);
 return {person,which,fire,clue,recorded,destination,partial,conflict,
   mode:which==='已离场'?'departed':which==='已获救'?'rescued':which==='死亡'?'dead':
    (person||which||fire||recorded||partial||conflict||(old&&old!=='未决'))?'partial':'initial'};
});
   const w=readWaukeen(f);
   return "【渥金火场状态】"+(function line(f){
 const w=readWaukeen(f);
 return '本里恩：'+(w.person||'未核实')+'；弗洛瑞克：'+(w.which||'下落尚未确认')+'；火势：'+(w.fire||'未核实')+'；公爵线索：'+w.clue+'。'+(w.conflict?'旧汇总或别名与现有记录冲突；只接续已核实的具名事实，不当首次到访。':'');
})(f)+"按分别确认的事实接续，已救不重演；个人脱险、离场、灭火、线索互不代写。"+"实际旁白后可报第一幕结算事件：人物命运（目标本里恩或弗洛瑞克；已获救/已离场/失联/死亡）；渥金火势（燃烧/失控/已熄灭）；渥金公爵线索（已获知；目标弗洛瑞克/现场证据/其他）。依据用当前非引号内的确证旁白，不补报未发生结果。";
 }
 return {apply,prompt};
})();
const bg3A3Act1=(()=>{
const grove='翠绿林地局势';
const people={
 明萨拉:'明萨拉(?:·班瑞)?',迦特:'(?:女祭司|真魂者)?迦特',拉格兹林:'(?:德罗尔·)?拉格兹林',
 波尔玛:'(?:食人魔保镖)?波尔玛',哈尔辛:'哈尔辛',卡哈:'卡哈',赛夫洛:'(?:赛夫洛|泽夫洛|Zevlor)',
 戴摩:'戴摩',罗兰:'罗兰',摩尔:'(?:摩尔|莫尔|Mol)',阿拉贝拉:'阿拉贝拉'
};
const fatal=['死亡','阵亡','已击杀','已死亡'];
const absent=[...fatal,'击晕存活','已撤离','已投降','被俘','已出发'];
const status={
 死亡:['(?:已经|终于|当场|就此)?(?:倒地身亡|死亡|阵亡|断气|身亡|毙命|丧命|被杀死|被击杀|已死|咽下最后一口气)','(?:杀死|击毙|处决|斩杀|击杀)了?'],
 击晕存活:['(?:被(?:你们?|队伍|小队)?)?(?:非致命(?:地|一击)?击晕|击晕后仍(?:有呼吸|然活着)|失去意识但(?:仍活着|仍有呼吸))','(?:非致命(?:地|一击)?击晕|用非致命一击击晕)了?'],
 已撤离:['(?:成功|已经|终于)?(?:撤离|撤出|逃出|逃离|撤退至|撤到|离开)(?:了)?(?:地精营地|破碎圣所|座狼(?:牢笼|兽栏)|林地(?:营地)?|翠绿林地|战场|当前据点)',''],
 已投降:['(?:已经|当场|最终)?(?:放下武器(?:并|后)?投降|举手投降|缴械投降|正式投降)',''],
 被俘:['(?:已|当场|已经)?(?:被俘|被关进牢笼|被押进牢笼)','(?:俘虏|擒获)了?'],
 已获救:['(?:终于|已经|成功)?(?:从(?:座狼(?:牢笼|兽栏)|牢笼|囚室)脱困|获救|脱险|逃出了牢笼)','(?:成功|终于)?(?:救出|释放)了?'],
 已入营:['(?:终于|已经|正式)?(?:入驻|加入|搬入|住进)(?:了)?(?:你们的|队伍的)?营地',''],
 已出发:['(?:已|亲自|当即|已经)?(?:率领|带领|带着)(?:她的|部下|自己的)?(?:地精|突袭队|军队).{0,8}(?:前往|奔赴|出发攻打|驶向)(?:了)?(?:翠绿)?林地',''],
};
const results={
 林地获救:/(?:翠绿)?林地(?:和|与|的)?(?:提夫林难民)?(?:终于|已经|成功|最终)?(?:得救|获救|守住了|保住了|解围)|(?:你们?|小队|队伍)(?:终于|已经|成功)?(?:保住|保卫了|守住|解围)(?:了)?(?:翠绿)?林地|(?:翠绿)?林地(?:的|遭受的)?(?:围攻|危机|突袭)(?:已经|终于|彻底)?(?:解除|被击退|就此结束)/u,
 林地陷落:/(?:翠绿)?林地(?:终于|已经|彻底|正式|最终)?(?:陷落|被攻陷|失守)|(?:地精|明萨拉).{0,18}(?:攻陷|拿下)(?:了)?(?:翠绿)?林地/u,
 林地封闭:/(?:翠绿)?林地(?:终于|已经|彻底|最终)?(?:封闭|封锁)|荆棘仪式(?:已经|终于|正式)?完成.{0,20}(?:封闭|封死|封锁)(?:了)?(?:翠绿)?林地/u,
};
const rituals={
 中止:/(?:荆棘仪式)(?:终于|已经|正式|彻底)?(?:被迫)?(?:停止|取消|中止|终止)|(?:卡哈|德鲁伊).{0,16}(?:终止|中止|取消)(?:了)?荆棘仪式/u,
 完成:/(?:荆棘仪式)(?:终于|已经|正式|彻底)?(?:完成|结束并封锁)|(?:卡哈|德鲁伊).{0,16}完成(?:了)?荆棘仪式/u,
};
const untrue=/(?:并未|尚未|仍未|还未|未能|未获救|未脱险|未击晕|未击杀|未撤离|未入营|未完成|未攻陷|没有|不能|不会|并非|不是|不曾|没能|没死|未死|无法|只是|假装|装死|谎称|拟议|应当|会被|若是|为免|等待|回忆|曾听|听他|听她|告诉.{0,10}(?:他|她|你们?)|提到|说起|称其|选项|推测)/u;
const act1=s=>s?.世界与场景?.章节==='第一幕';
const loc=(state,exact,placeId)=>{
 const scene=state?.世界与场景;
 if(!act1(state))return false;
 const district=String(scene?.当前地点??'');
 if(exact==='gob')return placeId?.(scene)==='a1_goblin'||/^(?:地精营地|荒野·地精营地|破碎圣所|座狼牢笼|座狼兽栏)(?:[·・].+)?$/u.test(district);
 if(exact==='grove')return placeId?.(scene)==='a1_grove'||/^(?:翠绿林地|林地|圣池|德鲁伊圣池|德鲁伊内殿)(?:[·・].+)?$/u.test(district);
 return /营火|营地/u.test(district)&&!/(?:地精|晋升之路|养育间|侏儒)/u.test(district);
};
const rx=(pattern,flags='u')=>new RegExp(pattern,flags);
const exactPerson=(text,key)=>typeof text==='string'&&rx('^(?:'+people[key]+')$').test(text.trim());
const clean=v=>String(v??'').normalize('NFC').replace(/[ \t\u00a0]+/gu,' ').replace(/[。？！!?；;]\s*$/u,'').trim();
const proofLine=(decl,lines)=>{
 const quote=clean(decl.依据);
 return quote.length>=4&&quote.length<=160&&!/[<>“”‘’「」『』"\r\n]/u.test(quote)
  ?lines.find(line=>line.includes(quote))&&quote :null;
};
const where=(target,states,placeId)=>{
 if(['迦特','拉格兹林','波尔玛'].includes(target))return states.some(s=>loc(s,'gob',placeId));
 if(target==='明萨拉')return states.some(s=>loc(s,'gob',placeId)||loc(s,'grove',placeId));
 if(target==='哈尔辛')return states.some(s=>loc(s,'gob',placeId)||loc(s,'grove',placeId)||loc(s,'camp',placeId));
 return states.some(s=>loc(s,'grove',placeId));
};
function actorFact(target,result,quote){
 const [sub,obj]=status[result],n='(?:'+people[target]+')', before='(?:^|[、，,:：]|(?:而|此时|随后|最终))', after='(?=$|[，,、。；：: ]|后|前|在|于|的|当场)';
 return rx(before+n+'(?:此时|现在|此刻|本人)?'+sub+after).test(quote) ||
 (obj&&rx('(?:你们?|队伍|小队|主角|[\\u4e00-\\u9fff]{1,8})(?:亲手|偷偷|一举|终于|成功|当场)?'+obj+n+after).test(quote)) ||
 (result==='已撤离'&&rx('(?:护送|押送)(?:着|了)?'+n+'(?:成功)?(?:撤出|离开|逃出|撤离)(?:了)?(?:翠绿林地|林地|破碎圣所|地精营地|座狼牢笼|战场)').test(quote));
}
function apply(s,b,events,reply,{placeId,narrative,unreal,failed=false}={}){
 if(!b||!s.任务与剧情标记?.关键抉择)return s;
 const scopes=[b,s], old=normalizeNpcFacts(b.任务与剧情标记?.关键抉择??{}), draft=normalizeNpcFacts(s.任务与剧情标记.关键抉择);
 const next={...draft}, owned=[grove,'荆棘仪式状态','提夫林难民去向',...Object.keys(people).map(n=>'NPC：'+n)];
 for(const n of ['赛夫洛','摩尔']) { for(const k of Object.keys(next)) if(k.startsWith('NPC：')&&k!=='NPC：'+n&&canonicalNpc(k.slice('NPC：'.length))===n)delete next[k]; for(const [k,v] of Object.entries(old))if(k.startsWith('NPC：')&&k!=='NPC：'+n&&canonicalNpc(k.slice(4))===n)next[k]=v; }
 const campExisting=new Set(['NPC：明萨拉','NPC：迦特','NPC：拉格兹林','NPC：波尔玛']);
 for(const k of owned){
  // The existing encounter pass owns verified 0-HP outcomes. Never erase them.
  if(act1(b)&&campExisting.has(k)&&Object.hasOwn(draft,k))continue;
  if(Object.hasOwn(old,k))next[k]=old[k];else delete next[k];
 }
 if(!act1(b))return {...s,任务与剧情标记:{...s.任务与剧情标记,关键抉择:next}};
 const lines=(narrative?.(String(reply??''))??[]).map(clean).filter(l=>l&&!unreal?.test(l)&&!untrue.test(l));
 const source=(events??[]).filter(e=>e?.类型==='第一幕结算');
 const inGrove=scopes.some(t=>loc(t,'grove',placeId)), inGob=scopes.some(t=>loc(t,'gob',placeId));
 // Older authored prose still points to a direct grove result. Read it only when same-turn
 // factual narration proves a recognized terminal and only along a relevant route.
 const legacy={获救:'林地获救',林地保全:'林地获救',救林地:'林地获救',保卫林地:'林地获救',陷落:'林地陷落',屠林:'林地陷落',封林:'林地封闭'};
 const desired=legacy[draft[grove]]??draft[grove];
 if(!source.some(e=>e.事项==='林地结局')&&Object.hasOwn(results,desired)&&draft[grove]!==old[grove]){
  const line=lines.find(l=>results[desired].test(l));
  if(line)source.push({事项:'林地结局',结果:desired,依据:line});
 }
 const selected=new Map(), conflicting=new Set();
 const push=(k,v)=>{
  if(selected.has(k)&&selected.get(k)!==v)conflicting.add(k);
  else selected.set(k,v);
 };
 if(!failed)for(const e of source){
   const q=proofLine(e,lines);if(!q)continue;
   if(e.事项==='人物命运'){
    const n=Object.keys(people).find(n=>exactPerson(e.目标,n));if(!n||npcFactConflict(old,n)||!Object.hasOwn(status,e.结果)||!where(n,scopes,placeId)||!actorFact(n,e.结果,q))continue;
    const k='NPC：'+n, v=e.结果;
    if(v==='已入营'&&(n!=='哈尔辛'||!scopes.some(t=>loc(t,'camp',placeId))))continue;
    if(v==='已出发'&&n!=='明萨拉')continue;
    if(fatal.includes(next[k])&&v!=='死亡')continue;
    if(['阵亡','玩家扮演'].includes(b.同伴档案?.[n]?.位置))continue;
    const enemy=(s.当前遭遇?.参战单位??[]).find(u=>u.阵营==='敌对'&&exactPerson(u.名称,n));
    if(enemy?.生命值?.当前>0&&['死亡','击晕存活'].includes(v))continue;
    if(next[k]==='击晕存活'&&v==='死亡'&&!/(?:补刀|处决|杀死|击杀|斩杀|毙命|断气|身亡)/u.test(q))continue;
    push(k,v);
   }else if(e.事项==='林地结局'){
    if((inGrove||inGob)&&Object.hasOwn(results,e.结果)&&results[e.结果].test(q)&&(!old[grove]||old[grove]==='未决'))push(grove,e.结果);
   }else if(e.事项==='荆棘仪式'){
    if(inGrove&&Object.hasOwn(rituals,e.结果)&&rituals[e.结果].test(q)&&!old['荆棘仪式状态'])push('荆棘仪式状态',e.结果);
   }else if(e.事项==='难民去向'){
    if(inGrove&&e.结果==='已出发'&&/(?:提夫林难民|难民队伍)(?:终于|已经|正式|实际)?(?:离开(?:了)?(?:翠绿)?林地|启程|出发)(?:[，,]|前往|走向|沿|踏上|$)/u.test(q))push('提夫林难民去向',e.结果);
    if(inGrove&&e.结果==='覆灭'&&/(?:提夫林难民|难民队伍)(?:在|随|于)?(?:林地|战斗)?(?:已经|遭遇|全部|尽数|几乎|最终)*(?:覆灭|被杀尽|罹难)/u.test(q)&&!/几乎/u.test(q))push('提夫林难民去向',e.结果);
   }
 }
 // Freeform alternative uses the already authored grove decision, while the actual
 // resolved outcome remains stable and no XP or companion approval is minted here.
 for(const [k,v] of selected)if(!conflicting.has(k))next[k]=v;
 const crew={...s.同伴档案};
 const halsin=crew.哈尔辛, orig=b.同伴档案?.哈尔辛;
 if(halsin&&halsin.位置!=='玩家扮演'&&orig?.位置!=='玩家扮演'){
  if(fatal.includes(next['NPC：哈尔辛']))crew.哈尔辛={...halsin,位置:'阵亡',状态:'濒死',生命值:{...halsin.生命值,当前:0}};
  else if(next['NPC：哈尔辛']==='已入营'&&selected.has('NPC：哈尔辛')&&!conflicting.has('NPC：哈尔辛')&&['未招募','离队'].includes(halsin.位置))
   crew.哈尔辛={...halsin,位置:'营地'};
 }
 const patch={...s,同伴档案:crew,任务与剧情标记:{...s.任务与剧情标记,关键抉择:next}};
 return patch;
}
function prompt(s,placeId){
 if(!act1(s))return '';
 const f=normalizeNpcFacts(s.任务与剧情标记?.关键抉择??{});
 const inGob=loc(s,'gob',placeId),inGrove=loc(s,'grove',placeId),inCamp=loc(s,'camp',placeId);
 if(!inGob&&!inGrove&&!inCamp)return '';
 const names=inGob?['明萨拉','迦特','拉格兹林','波尔玛','哈尔辛']:inCamp?['哈尔辛']:['明萨拉','哈尔辛','卡哈','赛夫洛','戴摩','罗兰','摩尔','阿拉贝拉'];
 const records=names.filter(n=>f['NPC：'+n]||npcFactConflict(f,n)).map(n=>n+'：'+(npcFactConflict(f,n)?'旧档记录冲突，去向待核':f['NPC：'+n]));
 if(f[grove]&&f[grove]!=='未决')records.push('林地：'+f[grove]);
 if(inGrove&&f['提夫林难民去向'])records.push('提夫林难民：'+f['提夫林难民去向']);
 if(inGrove&&f['荆棘仪式状态'])records.push('荆棘仪式：'+f['荆棘仪式状态']);
 return '【第一幕·地区状态】'+(records.length?'已知后果：'+records.join('；')+'。不在原处的人不刷新；死亡不是假死，击晕不等于死亡。':'尚无已确认的本地后果。')+
 '只在本轮正文明说结果后，把 {类型:"第一幕结算",事项:"人物命运",目标:"具名人物",结果:"死亡/击晕存活/已撤离/已投降/被俘/已获救/已入营/已出发（择一）",依据:"含姓名与结果的连续旁白短句"} 附到同一 /冒险事件 数组。'+
 (inGrove||inGob?'林地主冲突真正落定另报 事项:"林地结局"、结果:"林地获救/林地陷落/林地封闭"（择一），结果需明确，单人脱险、揭穿卡哈或击败一个头目不算。':'')+
 (inGrove?'可另报 事项:"荆棘仪式"、结果:"中止/完成"；或事项:"难民去向"、结果:"已出发/覆灭"。不把未经确认的具名难民一律判死。':'');
}
return {apply,prompt,absent,fatal};
})();



function groveR2Factory(){
 const roster={
   阿尔菲拉:['阿尔菲拉','Alfira'],内蒂:['内蒂','Nettie'],罗兰:['罗兰','Rolan'],卡尔:['卡尔','Cal'],莉娅:['莉娅','莉亚','Lia']
 };
 const keys=Object.keys(roster);
 const label='第一幕·林地后果';
 const unknown=new Set(['失联','失散','未知','尚未遇','未见','未遇','未核实','待确认']);
 const dead=new Set(['死亡','阵亡','已被杀','已杀死','已击杀','已死亡','遇害']);
 const eq=(s,t)=>String(s??'').normalize('NFKC').trim().toLowerCase()===t.toLowerCase();
 const canon=t=>keys.find(n=>roster[n].some(a=>eq(t,a)));
 const normalized=t=>String(t??'').normalize('NFC').trim().replace(/[。！？!?；;]+$/u,'').trim();
 const speculation=/(?:据说|听说|传闻|传言|打听到|据称|听闻|说不准|不确定|可能|似乎|以为|看起来|猜测|假如|如果|打算|准备|试图|希望|未能|未曾|还没|尚未|没有|并未|不见得|未(?:死|逃|遭|撤|到|入|被|失)|不(?:曾|会|再)?(?:死|亡|逃|遭|撤|到|入|失联)|想(?:让|去|要)|[？?])/u;
 const place=(s,resolve)=>{
   const sc=s?.世界与场景??{},raw=String(sc.当前地点??'');
   return resolve?.(sc)||({
    翠绿林地:'a1_grove',林地:'a1_grove',德鲁伊圣池:'a1_grove',地精营地:'a1_goblin',
    终焉光芒旅店:'a2_inn',幽影诅咒之地:'a2_wilds',雷文斯小镇:'a2_reithwin',月出之塔:'a2_moonrise',月出之塔地牢:'a2_dungeon',
   })[raw]||raw;
 };
 const nearby1=new Set(['a1_grove','a1_goblin','a1_road','a1_risen_road']);
 const nearby2=new Set(['a2_inn','a2_lakeside','a2_reithwin','a2_dungeon','a2_moonrise','a2_pass_entry','a2_ud_entry','a2_wilds']);
 const room=(s,resolve)=>{
   const sc=s?.世界与场景??{}, raw=String(sc.当前地点??'').normalize('NFKC');
   const pid=place(s,resolve);
   if(sc.章节==='第一幕'&&(nearby1.has(pid)||/^(?:翠绿林地|林地|德鲁伊圣池|复活之路)(?:[·・].+)?$/u.test(raw)))return 1;
   if(sc.章节==='第二幕'&&(nearby2.has(pid)||/^(?:终焉光芒旅店|雷文斯小镇|幽影诅咒之地|月出之塔地牢)(?:[·・].+)?$/u.test(raw)))return 2;
   return 0;
 };
 const subjects={
    已见面:'(?:正|此刻|正在)?(?:迎面走来|走到队伍面前|向队伍行礼|站在队伍面前|就在(?:你们?|队伍)面前|与你们?见面|和你们?当面交谈)',
    留守:'(?:决定|选择|已经|仍然|主动|接受劝说后|亲自|明确)*(?:留守|留下来?(?:协防|守卫|保护)|继续留在(?:翠绿)?林地)',
    已撤离:'(?:已经|成功|实际|独自|先行|随难民|随车队|带着幸存者|亲自|刚刚)*(?:安全撤离|撤离|逃离|逃出|逃脱|脱险|离开|已脱险|已逃脱|逃出生天)',
    已抵旅店:'(?:本人|已经|确实|实际|成功|安全|此刻|亲自)*(?:抵达|走进|进入|来到|回到|坐在|站在|倚在|就在|安顿在)(?:了)?(?:终焉光芒旅店|旅店)',
    失联:'(?:目前|已经|此刻|途中|从此|于撤离途中|在撤离途中|暂时|与队伍|与车队|和车队|同车队)*(?:失联|失散|失踪|失去联系)',
    死亡:'(?:已经|确实|当场|亲自|最终|此刻|重伤|随后|不幸)*(?:死亡|身亡|丧命|遇害|阵亡|被杀|死去|气绝|咽下最后一口气|明确死于)',
 };
 const alternatives={
   已见面:'(?:你们?|队伍|小队)(?:亲眼|首次|第一次|当面|现场|已经|终于|在.{1,14})*(?:遇见|见到|碰见|认出|见过|同|与)(?:了)?',
   死亡:'(?:你们?|队伍|小队)(?:亲眼|当场|亲手|现场|已经|确实|此刻)*(?:杀死|击杀|斩杀|确认死亡的|找到了遗体并认出是|认出遗体是|在遗体中认出)(?:了)?',
   已撤离:'(?:你们?|队伍|小队)(?:成功|亲眼|当场|亲手|现场)*(?:救出|护送|带离|看见|目送)(?:了)?',
   失联:'(?:你们?|队伍|小队|车队)(?:此刻|目前|已经|途中|现在)*(?:与|同|和)',
 };
 const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const reg=(p)=>new RegExp(p,'iu');
 const names=n=>'(?:'+roster[n].map(esc).join('|')+')';
 const close='(?=$|[，,。、；;：:\\s]|(?:了|并|后|于|在|到|出|回|前|去|随|同|、|，|翠绿|林地|外庭|车队|现场|当场|的人))';
 function evidence(n,v,line){
   const p=names(n);
   let matches=reg('^(?:(?:随后|这时|此时|现场|眼前|终于|之后|但是|而|在.{1,16})\\s*)?'+p+subjects[v]+close).test(line);
   if(!matches&&alternatives[v]){
     const tail=v==='失联'?'(?:已|暂时|确认)?(?:失去联系|失联|失散)':
       v==='已撤离'?'(?:安全)?(?:逃离|逃出|离开|撤出|撤离|脱险|离开战场|已获救|从.{1,12}撤出)':'';
     matches=reg('^'+alternatives[v]+p+tail+close).test(line);
   }
   if(!matches&&v==='死亡')matches=reg('^(?:你们?|队伍|小队)(?:亲眼|当场|现场|确实)*(?:确认|发现|查验)(?:了)?'+p+'(?:的遗体|已经身亡|已经死亡|确实死亡|遇害|已死)'+close).test(line);
   return matches;
 }
 function obtain(decl,n,v,segments){
   const q=normalized(decl.依据);
   if(q.length<4||q.length>160||/[<>“”「」『』"'\x60\r\n]/u.test(q.replace(/[A-Za-z]'[A-Za-z]/g,'x')))return '';
   if(!segments.some(s=>s.includes(q)))return '';
   if(speculation.test(q))return '';
   const parts=q.split(/[，,。；;！？]/u).map(s=>s.trim()).filter(Boolean);
   // Require an individually bound assertion in a non-hypothetical sentence. A list of names is not evidence.
   return parts.find(line=>evidence(n,v,line))??'';
 }
 const mapping={已见面:'已见面',已遇见:'已见面',留守:'留守',已留守:'留守',已撤离:'已撤离',已逃脱:'已撤离',已脱险:'已撤离',已获救:'已撤离',失联:'失联',失散:'失联',阵亡:'死亡',死亡:'死亡',已抵旅店:'已抵旅店',已在旅店:'已抵旅店'};
 const states=s=>s?.任务与剧情标记?.关键抉择??{};
 const canonize=(out,old,prefix)=>{
   for(const [k,value] of Object.entries(old)){
     if(!k.startsWith(prefix)||typeof value!=='string')continue;
     const name=canon(k.slice(prefix.length));
     if(!name||k===prefix+name)continue;
     const same=old[prefix+name];
     if(same!==undefined&&same!==value&&!unknown.has(same)&&!unknown.has(value)){
       out[k]=value; // do not discard the evidence behind a conflict
       if(dead.has(value)||dead.has(same))out[prefix+name]=dead.has(same)?same:value;
     }else{
       if(same===undefined||unknown.has(same))out[prefix+name]=value;
       delete out[k];
     }
   }
 };
 const settleKey=(f,k,v)=>{ f[k]=v; };
 function apply(s,b,events,reply,{placeId,narrative,unreal,failed=false}={}){
   if(!b||!s?.任务与剧情标记?.关键抉择)return s;
   const old=states(b), f={...states(s)};
   const chapter=b?.世界与场景?.章节, destination=s?.世界与场景?.章节;
   const sourceRoom=room(b,placeId), targetRoom=room(s,placeId);
   const isFirst=chapter==='第一幕',isSecond=chapter==='第二幕';
   const lines=(narrative?.(String(reply??''))??[]).map(normalized).filter(s=>s&&!unreal?.test(s)&&!speculation.test(s));
   // Keep immutable first-act facts, including without any event or after regeneration. Restore
   // known facts from old copied save aliases, but do not adopt an arbitrary candidate flag.
   for(const [k,v] of Object.entries(f)){
     const m=/^(NPC：|第一幕·林地见闻：|第二幕·林地见闻：)(.+)$/u.exec(k);
     if(k===label||m&&canon(m[2])){
       if(Object.hasOwn(old,k))f[k]=old[k];else delete f[k];
     }
   }
   for(const [k,v] of Object.entries(old)){
     const m=/^(NPC：|第一幕·林地见闻：|第二幕·林地见闻：)(.+)$/u.exec(k);
     if(k===label||m&&canon(m[2]))f[k]=v;
   }
   canonize(f,old,'NPC：');
   const beforeFates=new Map(keys.map(n=>[n,{first:f['NPC：'+n],second:old['第二幕·NPC：'+n]}]));
   if(!failed&&isFirst&&(sourceRoom===1||targetRoom===1)&&['第一幕','第二幕'].includes(destination)){
     const grove=f['翠绿林地局势'];
     if(!f[label]){
       if(grove==='林地获救')settleKey(f,label,'保卫');
       if(grove==='林地封闭')settleKey(f,label,'封林');
       if(grove==='林地陷落')settleKey(f,label,'攻陷待核');
     }
     const massacreReceipt=b.战役经验?.收据?.['A1-GOB-06'];
     const priorMassacre=Number.isSafeInteger(massacreReceipt?.经验)&&massacreReceipt.经验>0&&String(massacreReceipt.结算??'').endsWith('：已证实屠杀');
     if(f[label]==='攻陷待核'&&(priorMassacre||lines.some(l=>/(?:翠绿林地|林地|林地坡地|翠绿林地难民区).{0,24}(?:发生(?:了)?屠杀|惨遭屠杀|难民遭到屠杀|难民被屠杀|发生(?:了)?杀戮)/u.test(l)))){
       settleKey(f,label,'确证屠杀');
     }
   }
   const picked=new Map(), clashes=new Set();
   if(!failed&&(isFirst&&(sourceRoom===1||targetRoom===1)||isSecond&&destination==='第二幕'&&sourceRoom===2)){
     for(const e of events??[]){
       const v=mapping[e?.结果], n=canon(e?.目标);
       if(!v||!n||!(e.事项==='人物命运'||isSecond&&e.事项==='据点目击'&&v==='已抵旅店')||e.类型!==(isFirst?'第一幕结算':'第二幕结算'))continue;
       if(isFirst&&v==='已抵旅店'||isSecond&&(v==='留守'||v==='已抵旅店'&&place(b,placeId)!=='a2_inn'))continue;
       if(isSecond&&n==='内蒂'&&['已见面','已抵旅店'].includes(v))continue;
       if(dead.has(beforeFates.get(n).first)||dead.has(beforeFates.get(n).second))continue;
       const proof=obtain(e,n,v,lines);if(!proof)continue;
       const previous=picked.get(n);
       if(previous&&previous.v!==v){clashes.add(n);continue;}
       picked.set(n,{v,proof});
     }
   }
   for(const [n,{v,proof}] of picked){
     if(clashes.has(n))continue;
     const prefix=isFirst?'':'第二幕·', k=prefix+'NPC：'+n;
     if(isSecond&&v==='已抵旅店'&&f['第二幕·旅店屏障']!=='失守')f['第二幕·旅店在场：'+n]='已在旅店';
     if(f[k]===v||v==='已见面'&&f[k]&&!unknown.has(f[k]))continue;
     settleKey(f,k,v);
     const placeName=String(s?.世界与场景?.当前地点??b?.世界与场景?.当前地点??'').slice(0,35);
     settleKey(f,(isFirst?'第一幕·':'第二幕·')+'林地见闻：'+n,'现场旁白｜'+placeName+'｜'+proof.slice(0,85));
   }
   // Preserve the Act 2 custody, boat and roof machinery. An Act 1 death, however, must block
   // living projections and cannot be replaced by untrusted generic map or NPC fields.
   if(!isFirst)for(const n of keys){
     const {first,second}=beforeFates.get(n);
     if(dead.has(first)||dead.has(second)){
       delete f['第二幕·旅店在场：'+n];
       if(first&&dead.has(first)&&!dead.has(second)){
         if(Object.hasOwn(old,'第二幕·NPC：'+n)&&dead.has(old['第二幕·NPC：'+n]))f['第二幕·NPC：'+n]=old['第二幕·NPC：'+n];
         else delete f['第二幕·NPC：'+n];
       }else if(dead.has(second)){f['第二幕·NPC：'+n]=second;}
     }
   }
   return {...s,任务与剧情标记:{...s.任务与剧情标记,关键抉择:f}};
 }
 function prompt(s,resolve,excluded=[]){
   const flags=states(s),band=room(s,resolve),chapter=s?.世界与场景?.章节;
   if(!band&&!(chapter==='第三幕'&&flags['第二幕·交接']==='已完成'))return '';
   const ix=keys.filter(n=>!excluded.includes(n)).map(n=>{
     const a=flags['NPC：'+n],b=flags['第二幕·NPC：'+n],inn=flags['第二幕·旅店在场：'+n],cust=flags['第二幕·在押：'+n],rescue=flags['第二幕·救援：'+n];
     if(dead.has(a))return n+'：第一幕已确认死亡';
     return a||b||inn||cust||rescue ? [n,a&&'一幕：'+a,b&&'二幕：'+b,inn&&!dead.has(b)&&'先前目击：'+inn,cust&&'地牢：'+cust,rescue&&'地牢结果：'+rescue].filter(Boolean).join(' / ') : n+'：未核实去向';
   });
   return '【林地逐人承接（DM 记录）】'+(flags[label]?'林地：'+flags[label]+'。':'')+ix.join('；')+
    '。不从集体战果或他人的去向推断个人跟队、入狱、到达或死亡。已证实死亡不复刷；失联仍可再见。任何角色只知道实际亲见或另外听取的消息。'+
    (band===1?'实际见到某人、留守、撤离、失联或确证死亡时，按第一幕结算／人物命运逐人填结果「已见面、留守、已撤离、失联、死亡」及含本人的连续旁白。':
     band===2?'用第二幕结算／人物命运逐人填实际结果「已见面、已抵旅店、已撤离、失联、死亡」。只有亲见本人抵达才写到场；地牢在押与营救沿用独立结算。内蒂不随难民自动到旅店。':'');
 }
 return {apply,prompt};
}
const bg3R2Grove=groveR2Factory();
function familyFactory(){
  const names=['罗兰','卡尔','莉娅'];
  const flagsOf=s=>s?.任务与剧情标记?.关键抉择??{};
  const dead=new Set(['死亡','阵亡','已死亡','遇害','已处决','处决','已被杀','已击杀']);
  const clean=v=>typeof v==='string'?v.trim():'';
  const values=new Set(['已见面','留守','已撤离','失联','失散','已抵旅店','已在旅店','已核实','已获救','已脱险','已转移','撤退','撤离失败','营救失败','受控','死亡','阵亡','已死亡','遇害','已处决','处决','已被杀','已击杀','未营救','未核实','被俘']);
  const valid=v=>values.has(clean(v))?clean(v):'';
  function readFamily(s){
    const f=flagsOf(s),fallen=f['第二幕·旅店屏障']==='失守';
    const people=names.map(name=>{
      const first=valid(f['NPC：'+name]), act2=valid(f['第二幕·NPC：'+name]), rescue=valid(f['第二幕·救援：'+name]), custody=valid(f['第二幕·在押：'+name]);
      const sawInn=act2==='已抵旅店'||f['第二幕·旅店在场：'+name]==='已在旅店';
      const history=[first&&'第一幕：'+first,sawInn&&'曾抵达终焉光芒旅店',custody==='已核实'&&'曾核实在押',rescue==='已脱险'&&'已脱险'].filter(Boolean);
      const current=dead.has(first)?'第一幕已确认死亡':dead.has(act2)||dead.has(rescue)?'第二幕已确认死亡':
        ['失联','失散','已撤离','已转移'].includes(act2)?(act2+'，随后去向未核实'):
        rescue==='已脱险'||act2==='已获救'?'最后一次确证已脱险，后续去向未核实':
        sawInn?(fallen?'失守后去向未核实':'旅店是最后确认位置，未确认仍在原处'):
        custody==='已核实'&&['','已见面'].includes(act2)&&!['撤退','撤离失败','营救失败','已转移','受控','失联'].includes(rescue)?'最后一次核实仍在押，后续以现场为准':'后续去向未核实';
      return {name,first,act2,rescue,custody,sawInn,history,current};
    });
    return {people,fallen,curse:({'已解除':'已解除','未解除':'未解除','解除延期':'延期','延期':'延期','已净化':'已净化','解除':'已解除'})[f['第二幕·诅咒结局']]??'尚无幕末结论',ready:s?.世界与场景?.章节==='第三幕'&&f['第二幕·交接']==='已完成'&&f['第二幕·主线阶段']==='第三幕已接续'};
  }
  const lines=people=>people.map(({name,history,current})=>name+'：'+[...history,current].join('；')).join('。')+'。';
  const acceptsCalRelay=input=>/^(?:我)?(?:回到营地[，,]\s*)?(?:当面)?告诉盖尔[：:，,]\s*[「“]?(?:我(?:亲眼)?(?:看见|见到))?卡尔(?:已经|已|曾|确实)?(?:安全)?(?:抵达|到了|到达|走进)(?:了)?终焉光芒旅店[。.!！]?[」”]?\s*$/u.test(clean(input));
  function familyCue(s,resolve,input=''){
    const data=readFamily(s),{people,fallen,curse,ready}=data,scene=s?.世界与场景??{};
    if(!people.some(p=>p.history.length||p.act2))return '';
    if(ready)return '【进城交接·罗兰一家（DM 记录）】'+lines(people)+
      (fallen?'旅店屏障已失守。':'')+'诅咒结局：'+curse+'，此结果不改变个人去向。个人目击名单和转述没有独立存档；只按实际保留的对话使用已明确转述的信息，不写亲历、不补团聚。';
    if(scene.章节!=='第二幕')return '';
    const loc=clean(scene.当前地点).normalize('NFKC'), place=resolve?.(scene);
    const atCamp=/^(?:a[12]_camp|营地|队伍营地|队伍的营地|第二幕营地|冒险者营地|旅人营地|荒野营地|河边营地|林地营地|幽暗地域营地|山地隘口安全营地|暗影诅咒之地营地|终焉光芒旅店营地|博德之门营地)(?:[·・—].{1,24})?$/u.test(loc);
    if(atCamp){
      const g=s.同伴档案?.盖尔, cal=people[1];
      const relay=cal.sawInn&&g?.位置==='营地'&&!dead.has(g?.状态)&&!/(?:昏迷|倒地|失去意识|无法行动|濒死|死亡|阵亡)/u.test(clean(g?.状态))&&g?.生命值?.当前!==0&&acceptsCalRelay(input);
      return '【营地·罗兰一家（DM 边界）】营地同伴没有自动获得这些消息。当前队伍名单不是当时目击名单；先前已在正文中明确听过的消息按来路接续，不把听闻写成亲历，不重演第一次反应。'+
        (relay?'本轮只转述卡尔曾抵达旅店；这是玩家此刻要告诉盖尔的话；若说完且他确实听见，只算听闻，不算亲见。只就告诉他的这一件事回应，不从中知道罗兰或莉娅的去向。'+(fallen?'旅店过去的到达记录不能说明卡尔失守之后仍安全。':''):'本轮无可由程序确认的单项转述，不主动让留营同伴复述该家消息；明确发生的交谈才改变他们在正文里的知情范围。');
    }
    if(place==='a2_inn'||place==='a2_dungeon'||/^(?:终焉光芒旅店|月出之塔地牢|a2_(?:inn|dungeon))(?:[·・].+)?$/u.test(loc)){
      return '【罗兰一家·最后确证（DM 记录）】'+lines(people)+(fallen?'旅店已失守；既往抵达不是眼下仍在、平安或遇难。':'')+
        '解咒与个人去向分别处理。该记录不是同伴知情名单；不推断三人团聚、同行或死亡。';
    }
    return '';
  }
  return {readFamily,familyCue};
}
const bg3Alpha35Family=familyFactory();
function galeFactory({branch,narrative,family}){
 const key='bg3_alpha35_gale_v1';
 const camp=/^(?:a[12]_camp|营地|队伍营地|队伍的营地|第二幕营地|冒险者营地|旅人营地|荒野营地|河边营地|林地营地|幽暗地域营地|山地隘口安全营地|暗影诅咒之地营地|终焉光芒旅店营地|博德之门营地)(?:[·・—].{1,24})?$/u;
 const clean=x=>typeof x==='string'?x.normalize('NFKC').trim():'';
 const audible=(s)=>{
  const g=s?.同伴档案?.盖尔;
  return s?.世界与场景?.章节==='第二幕' && camp.test(clean(s.世界与场景.当前地点)) &&
   !s.当前遭遇?.战斗中 && !s.世界与场景.战斗中 && g && ['营地','在队'].includes(g.位置) &&
   !/(?:昏迷|倒地|失去意识|无法行动|濒死|已死|死亡|阵亡|离队|失联|被俘|失聪)/u.test(clean(g.状态)) &&
   (g.生命值?.当前??0)>0;
 };
 const cal=/(?:卡尔(?:已经|已|曾经|曾|确实)?(?:安全)?(?:抵达|到了|到达|走进)(?:了)?终焉光芒旅店|卡尔之前到过终焉光芒旅店)/u;
 const fall=/(?:终焉光芒旅店(?:的屏障)?|旅店屏障)(?:已经|已|后来)?(?:失守|破碎|被攻破)(?:了)?/u;
 const exact=x=>new RegExp('^(?:'+x.source+')$','u');
 const calExact=exact(cal),fallExact=exact(fall);
 const speech=/^(?:我)?(?:回到营地[,，]\s*)?(?:(?:当面)?告诉盖尔[:：,，]\s*|(?:走到|来到)盖尔(?:身边|面前)[,，]\s*(?:跟他|对他说|对他讲)(?:(?:说|讲)(?:道|起)?)?[:：,，]?\s*|跟盖尔说[:：,，]\s*)[「“"]?(?:我(?:亲眼)?(?:看见|见到))?/u;
 const end=/[。.!！]?[」”"]?\s*$/u;
 function input(x){
  const t=clean(x),head=t.match(speech)?.[0];
  if(head){
   const fact=t.slice(head.length).replace(end,'');
   if(calExact.test(fact))return 'cal';
   if(fallExact.test(fact))return 'fall';
  }
  if(/^(?:我)?(?:对盖尔说[:：,，]\s*)?(?:现在不谈卡尔(?:的近况)?|卡尔(?:的事)?(?:晚点|改日|以后)再谈|等会儿再谈卡尔)[。.!！]?$/u.test(t))return 'deferred';
  if(/^(?:我)?(?:对盖尔说[:：,，]\s*)?(?:不想谈卡尔(?:的近况)?|不回答盖尔关于卡尔的(?:询问|问题)|拒绝和盖尔谈卡尔)[。.!！]?$/u.test(t))return 'declined';
  return '';
 }
 const adverse=/(?:没(?:能|有)?(?:听见|听清|听到|说完)|未(?:听见|听清|听到|说完|说出口)|被[^。；\n]{0,16}打断|打断了(?:你|我|这段|话)|还没(?:开口|说完)|只听(?:见|到|了)(?:半句|一半|前半句)|听完(?:了)?(?:半句|前半句)|盖尔[^。；\n]{0,20}(?:没在听|不在场|已经离开)|(?:盖尔|你)[^。；\n]{0,12}(?:装作|假装|似乎)[^。；\n]{0,12}(?:听见|听完|听清))/u;
 const unreal=/(?:如果|假如|打算|试图|据说|未必|可能|设想|没听|未听|没有|并未|没说|才会|只要|还没|差点)/u;
 const heard=/^盖尔(?:抬头|停下手里的活[,，]?)?(?:确实|清楚地|认真地|安静地|都|也)?(?:听见|听到|听清|听完|听明白)/u;
 const told=/^你(?:当面)?(?:告诉盖尔|对盖尔说(?:起|道)?|跟盖尔说(?:起)?|向盖尔说起)[:：,，]?\s*/u;
 function proof(reply,kind){
  const text=narrative(String(reply??''));
  if(!text || adverse.test(text))return false;
  const lines=text.split(/[。！？；\n]+/u).map(s=>s.trim());
  if(kind==='offer')return lines.some(x=>!unreal.test(x)&&/^盖尔(?:放下书[,，]\s*)?(?:开口)?(?:问起|询问|问你)(?:了)?卡尔(?:如今的下落|后来怎么样了|之后的近况|的近况|的下落|后来去了哪里)/u.test(x));
  const body=kind==='cal'?cal:fall;
  const alternate=kind==='cal'?/卡尔(?:曾)?(?:到过|到了|抵达了?)旅店/u:/旅店(?:的屏障)?(?:已经|已|后来)?(?:失守|破碎|被攻破)(?:了)?/u;
  return lines.some((x,i)=>{
   if(unreal.test(x)||!(body.test(x)||alternate.test(x)))return false;
   if(heard.test(x))return true;
   if(!told.test(x))return false;
   const next=lines[i+1]??'';
   return /[，,]\s*盖尔[^，,]{0,10}(?:听完|听清|听见|听到)(?=这|你|了|[,，]|$)/u.test(x)||(!unreal.test(next)&&heard.test(next)&&/(?:听完|听明白|听清)(?=这|你|了[,，]|[,，]|$)|(?:听见|听到)(?:了)?(?:这段话|这句话|这则消息|你说的话)/u.test(next));
  });
 }

 const settled=seen=>!!(seen.offer||seen.passed||seen.choice);
 const quiet=/^我(?:在营地歇一会儿|在营火边坐下|坐在营火边|在篝火旁坐下|坐下休息|看向篝火|添了点柴|在篝火旁歇一会儿|在营地等一会儿)$/u;
 const care=/^我(?:先)?(?:给|替)影心包扎(?:伤口)?$/u;
 const restNote=/^队伍长休，已消耗 \d+ 补给，按营地特质恢复生命，刷新法术位、职业资源与长休充能，进入次日清晨。$/u;
 const action=x=>clean(x).replace(/[。.!！]$/u,'');
 const careActive=(s)=>{const actor=s?.同伴档案?.影心,hp=actor?.生命值;return ['营地','在队'].includes(actor?.位置)&&hp?.当前>0&&hp.当前<hp.最大;};
 function plan(s,seen,utterance,{notes=[],blocked=false}={}){
  if(!audible(s)||!seen.cal||!seen.fall||settled(seen)||input(utterance))return '';
  if(blocked)return 'busy';
  if(notes.some(n=>restNote.test(n)))return 'rest';
  if(care.test(action(utterance))&&careActive(s))return 'care';
  return quiet.test(action(utterance))?'quiet':'busy';
 }
 function occupancy(reply,reason,utterance){
  if(!['care','rest'].includes(reason)||reason==='care'&&!care.test(action(utterance)))return false;
  const text=narrative(String(reply??''));
  if(!text||adverse.test(text))return false;
  // Explicitly completed competing action. Plans, quoted dialogue and
  // a generic missing question cannot earn an extra opening.
  const completed=reason==='care'?/^你(?:先)?(?:替|给)影心包扎(?:好(?:了)?|完(?:了)?|了)伤口$/u:
   /^(?:队伍|你们)(?:已经|已|终于)?完成(?:了)?(?:一夜的)?长休$/u;
  return text.split(/[。！？；\n]+/u).map(x=>x.trim()).some(line=>!unreal.test(line)&&completed.test(line));
 }

 function userStamp(row){ // Local identity stamp, not a security control.
  if(!row?.is_user||row.is_system)return null;
  const s=String(row.send_date??'')+'|'+String(row.mes??'');
  let h=2166136261;
  for(let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i),16777619);
  return (h>>>0).toString(36);
 }
 const previous=(chat,i)=>chat.findLastIndex((r,j)=>j<i&&!r.is_user&&!r.is_system);
 function read(chat,index){
  const known={};
  for(let i=1;i<=index&&i<chat.length;i++){
   const row=chat[i], a=row?.extra?.[key], u=chat[i-1];
   if(!a||row.is_user||row.is_system||a.v!==1||!['cal','fall','offer','passed','deferred','declined','occupied'].includes(a.kind)||a.floor!==i||a.swipe!==(row.swipe_id??0)||
    a.source!==(a.kind==='offer'?'盖尔':['passed','occupied'].includes(a.kind)?'程序':'玩家')||a.receiver!==(a.kind==='offer'?'玩家':'盖尔')||
    a.mode!==(a.kind==='cal'||a.kind==='fall'?'转述':a.kind==='passed'?'机会':a.kind==='occupied'?'顺延':'对话')||a.reply!==branch(chat,i)||a.user!==userStamp(u)||
    a.prior!==branch(chat,previous(chat,i-1)))continue;
   if(a.kind==='cal'||a.kind==='fall'){
    if(input(u.mes)===a.kind && proof(row.mes,a.kind) && !known[a.kind])known[a.kind]=a;
   }else if(known.cal&&known.fall){
    if(a.kind==='occupied'){
     if(!settled(known)&&!known.occupied&&occupancy(row.mes,a.reason,u.mes)&&!proof(row.mes,'offer'))known.occupied=a;
    }else if(a.kind==='offer'){
     if(!known.offer&&!known.passed&&!known.choice&&proof(row.mes,'offer'))known.offer=a;
    }else if(a.kind==='passed'){ if(!known.offer&&!known.passed&&!known.choice)known.passed=a; }else if(!known.choice&&input(u.mes)===a.kind)known.choice=a;
   }
  }
  return known;
 }
 const fact=(s,k)=>k==='cal' ? !!family(s).people.find(p=>p.name==='卡尔')?.sawInn : family(s).fallen;
 function candidate(chat,i,s,prior,schedule,options={}){
  const u=chat[i-1], row=chat[i], kind=input(u?.mes), seen=read(chat,prior);
  if(!audible(s)||!userStamp(u)||!branch(chat,i)||row.is_user||row.is_system)return null;
  const write=(k)=>({v:1,kind:k,receiver:k==='offer'?'玩家':'盖尔',source:k==='offer'?'盖尔':['passed','occupied'].includes(k)?'程序':'玩家',
   mode:k==='cal'||k==='fall'?'转述':k==='passed'?'机会':k==='occupied'?'顺延':'对话',floor:i,swipe:row.swipe_id??0,prior:branch(chat,prior),user:userStamp(u),reply:branch(chat,i),...(k==='occupied'?{reason:schedule}:{})});
  if(kind==='cal'||kind==='fall')return !seen[kind]&&fact(s,kind)&&proof(row.mes,kind)?write(kind):null;
  if(!seen.cal||!seen.fall)return null;
  if(kind==='deferred'||kind==='declined')return !seen.choice?write(kind):null;
  if(settled(seen)||!narrative(row.mes))return null;
  const actualPlan=plan(s,seen,u.mes,options);
  if(schedule!==actualPlan)return null;
  if(actualPlan==='quiet')return write(proof(row.mes,'offer')?'offer':'passed');
  if(actualPlan==='busy'&&!options.blocked&&proof(row.mes,'offer'))return write('offer');
  if(actualPlan==='care'||actualPlan==='rest'){
   // If a fixed reply nevertheless already asked, avoid asking again.
   if(proof(row.mes,'offer'))return write('offer');
   if(!seen.occupied&&occupancy(row.mes,actualPlan,u.mes))return write('occupied');
  }
  return null;
 }
 function cue(s,seen,utterance='',schedule=''){
  if(!audible(s))return '';
  const kind=input(utterance);
  let text='';
  if(seen.cal)text+='盖尔曾听玩家当面转述：卡尔抵达过终焉光芒旅店。这是听闻，不是亲见；他不知道卡尔目前去向或是否安全。';
  if(seen.fall)text+='盖尔曾听玩家当面转述：终焉光芒旅店后来失守。';
  if(seen.cal&&!seen.fall)text+='没有凭证证明盖尔听闻失守，不能用队伍记录替他更新。';
  if(seen.fall&&!seen.cal)text+='没有凭证证明盖尔听闻卡尔到店，不能由失守消息推知。';
  if((kind==='cal'||kind==='fall')&&!seen[kind]&&fact(s,kind))text+='本轮玩家明确提出当面转述'+(kind==='cal'?'卡尔曾经到店':'旅店失守')+'；只在说完且盖尔确实听见时写入自然旁白。打断或没听见则按实情写，不补知情。';
  const both=!!seen.cal&&!!seen.fall;
  if(both && (kind==='declined'||kind==='deferred'))text+='玩家选择'+(kind==='declined'?'不谈':'稍后再谈')+'，盖尔不追问。';
  else if(seen.choice)text+='玩家已'+(seen.choice.kind==='declined'?'拒绝':'推迟')+'这段交谈；不再主动提起，除非玩家主动展开。';
  else if(seen.offer)text+='盖尔已经问过一次，不重复邀约，按玩家的回应或沉默继续。';
  else if(seen.passed)text+='不再另开主动询问；只有玩家主动展开才接着谈。';
  else if(both&&['busy','care','rest'].includes(schedule)&&!kind)text+='先完成玩家正在处理的事或本轮营地整备，本轮盖尔不主动问卡尔。';
  else if(both&&schedule==='quiet'&&!kind)text+='若当下合适且不打断玩家当前行动，盖尔可主动问一次卡尔的近况。若发生，旁白简短说明盖尔问起卡尔的近况；不替玩家回答，也不要说卡尔已经安全。';
  if(!text)return '';
  return '【盖尔·营地知情（DM 边界）】'+text+'不要由这两件事推知罗兰或莉娅的下落。';
 }
 return {key,audible,input,proof,read,candidate,cue,userStamp,plan};
}
const bg3GaleB2=galeFactory({branch:d20Branch,narrative:storyReaderNarrative,family:bg3Alpha35Family.readFamily});
const bg3GoblinFollowups=(function createGoblinFollowups(){
 const volo='瓦罗与义眼', surgery='瓦罗·手术', eye='瓦罗·义眼', cub='枭熊幼崽', rescue='枭熊幼崽·获救';
 const keys=[volo,surgery,eye,cub,rescue];
 const V='(?:瓦罗(?:·盖达姆)?|Volo)', C='(?:枭熊幼崽|小枭熊|Owlbear Cub)';
 const actor='(?:你们?|队伍|小队|主角)', lead='(?:^|[,，、]|随后|此时|最终)', tail='(?=$|[，,。；;、]|后|时|并且|并|随即)';
 const rx=s=>new RegExp(s,'iu');
 const named=(name,verb)=>rx(lead+name+'(?:本人|此时|确实)?(?:最终|已经|终于|成功|当场)?'+verb+tail);
 const done=(name,verb)=>rx(lead+actor+'(?:们|亲手|当场|终于|成功)?'+verb+name+tail);
 const endDeath='(?:死亡|断气|死去|阵亡|身亡|毙命|被杀死|被杀害|已经死了)';
 const no=/可能|假(?:如|设)|只是说|曾有传闻|装死|假死|旁人说|听到有人说|来测试|试图|拟|尚未|仍未|还未|并未|未曾|从未|没(?:能|有)|并非|不是|不曾|未能|不肯|未获救|未脱险|未植入|未完成|未离开|未入营|拒绝|避免|不要|别来/u;
 const savedV=/^(?:已救|获救|已获救|已脱险|已入营)$/u;
 const dead=/^(?:死亡|阵亡|已死亡|已击杀)$/u;
 const cubPhase={'未遇':0,'已遇见':1,'已遇':1,'已获救':2,'获救':2,'到访':3,'已到访':3,'来访':3,'已入营':4,'入营':4};
 const clean=v=>String(v??'').normalize('NFC').replace(/[ \u00a0\t]+/gu,' ').replace(/[。！？!?；;]\s*$/u,'').trim();
 const g=/^(?:a1_goblin|荒野·地精营地|地精营地|破碎圣所|座狼牢笼|座狼兽栏)(?:[·・].+)?$/u;
 const c=/^(?:camp|a1_camp|营地|荒野营地|营火|队伍营地|冒险者营地|临时营地)(?:[·・（(].+)?$/u;
 const den=/^(?:a1_owlbear(?:_cave)?|枭熊(?:洞穴|洞窟|巢穴|洞|窝|巢)|森林·枭熊洞穴)(?:[·・].+)?$/u;
 function place(state,placeId){
   const scene=state?.世界与场景;
   const p=clean(scene?.当前地点), r=clean(scene?.当前区域);
   return {act1:scene?.章节==='第一幕',
    gob:g.test(p)||(!c.test(p)&&placeId?.(scene)==='a1_goblin'),
    camp:c.test(p)||(!g.test(p)&&c.test(r)),
    den:den.test(p)||(!g.test(p)&&!c.test(p)&&den.test(r))};
 }
 function proof(event,lines,tests){
   const q=clean(event.依据);
   return q.length>=4&&q.length<=160&&!/[<>“”‘’「」『』"\r\n]/u.test(q)&&
      lines.some(l=>l.includes(q))&&tests.some(re=>re.test(q));
 }
 const rescueV=[named(V,'(?:获救|脱险|被救出|从.{0,12}(?:牢笼|囚室|地精手中)(?:逃出|脱困|走出|获释))'),done(V,'(?:救出|解救|释放)了?')];
 const leaveV=[named(V,'(?:已)?(?:离开|离开了|撤出|撤出了|逃离|逃离了|跑出|跑出了)(?:地精营地|破碎圣所|荒野营地|队伍营地|冒险者营地|营地)'),named(V,'(?:正式离队|不告而别)')];
 const sightCub=[done(C,'(?:见到|遇见|看见|认出|找到了|找见)了?'),named(C,'(?:出现在你们面前|从巢穴里探出头|从洞穴里走到你面前)')];
 const rescueCub=[named(C,'(?:获救|脱险|被救出|从.{0,12}(?:牢笼|围栏|地精手中)(?:逃出|脱困|走出|获释))'),done(C,'(?:救出|解救|释放)了?')];
 const visitCub=[named(C,'(?:来到|来到了|来访了?|现身于|出现在|跑到|走到|造访)(?:你们的|队伍的)?(?:营地|荒野营地|营火旁)')];
 const admitCub=[named(C,'(?:加入|定居于|入住|住进|留在|入驻)(?:了)?(?:你们的|队伍的)?(?:营地|荒野营地)'),rx(lead+actor+'(?:正式|最终)?收留了?'+C+'(?:并让它)?(?:住进|留在)(?:了)?营地'+tail)];
 const surgeryV=[rx(lead+V+'(?:确已|已经|终于|刚刚)?(?:完成了?对(?:你们?|主角)的(?:摘虫|眼部)手术|给(?:你|主角)(?:做完了?|完成了?)(?:摘虫|眼部)(?:手术|操作)|为(?:你|主角)(?:做完了?|完成了?)(?:摘虫|眼部)(?:手术|操作)|用冰锥(?:在|对)(?:你|主角)(?:的)?眼(?:中|部|眶)?完成了?操作)'+tail)];
 const eyeV=[rx(lead+V+'(?:确实|终于|已经)?(?:给|替|为)(?:你|主角)(?:安上|装上|植入|换上|安装了?|安置了?)了?(?:一[只颗枚]他的?|一[只颗枚]|他的)?(?:永久)?(?:假眼|义眼)'+tail),
     rx(lead+actor+'(?:的眼眶中|眼中)?(?:已经|终于)?(?:装上|植入|换上)(?:了)?瓦罗(?:的)?(?:假眼|义眼)'+tail)];
 function apply(s,b,events,reply,{placeId,narrative,unreal,failed=false}={}){
   if(!b||!s?.任务与剧情标记?.关键抉择)return s;
   const prior=b.任务与剧情标记?.关键抉择??{};
   const next={...s.任务与剧情标记.关键抉择};
   for(const k of keys)if(Object.hasOwn(prior,k))next[k]=prior[k];else delete next[k];
   const start=place(b,placeId), finish=place(s,placeId);
   if(!start.act1||failed)return {...s,任务与剧情标记:{...s.任务与剧情标记,关键抉择:next}};
   const gob=start.gob||finish.act1&&finish.gob, camp=start.camp||finish.act1&&finish.camp, cave=start.den||finish.act1&&finish.den;
   const lines=(narrative?.(String(reply??''))??[]).map(clean).filter(l=>l&&!unreal?.test(l)&&!no.test(l));
   const matched=new Set();
   for(const e of events??[]){
    if(e?.类型!=='第一幕结算'||e.事项!=='人物命运')continue;
    const n=clean(e.目标),v=clean(e.结果);
    if(rx('^'+V+'$').test(n)){
     if(v==='已获救'&&gob&&proof(e,lines,rescueV))matched.add('v-rescue');
     if(v==='已离场'&&(gob||camp)&&proof(e,lines,leaveV))matched.add('v-leave');
     if(v==='死亡'&&(gob||camp)&&proof(e,lines,[named(V,endDeath),done(V,'(?:杀死|击杀|处决)了?')]))matched.add('v-death');
     if(v==='已完成手术'&&camp&&proof(e,lines,surgeryV))matched.add('v-surgery');
     if(v==='已植入义眼'&&camp&&proof(e,lines,eyeV))matched.add('v-eye');
    }else if(rx('^'+C+'$').test(n)){
     if(v==='已遇见'&&(gob||cave)&&proof(e,lines,sightCub))matched.add('c-meet');
     if(v==='已获救'&&(gob||cave)&&proof(e,lines,rescueCub))matched.add('c-rescue');
     if(v==='已到访'&&camp&&proof(e,lines,visitCub))matched.add('c-visit');
     if(v==='已入营'&&camp&&proof(e,lines,admitCub))matched.add('c-admit');
     if(v==='死亡'&&(gob||cave||camp)&&proof(e,lines,[named(C,endDeath),done(C,'(?:杀死|击杀|处决)了?')]))matched.add('c-death');
    }
   }
   if(!dead.test(String(prior[volo]??''))){
    const liveV=['v-rescue','v-leave','v-surgery','v-eye'].some(f=>matched.has(f));
    if(matched.has('v-death')&&!liveV)next[volo]='死亡';
    else if(!matched.has('v-death')&&prior[volo]!=='已离场'){
     if(matched.has('v-rescue')&&!savedV.test(String(prior[volo]??'')))next[volo]='已获救';
     if(savedV.test(String(next[volo]??''))){
      if(matched.has('v-surgery'))next[surgery]='已完成';
      if(matched.has('v-eye')&&next[surgery]==='已完成')next[eye]='已植入';
     }
     if(matched.has('v-leave'))next[volo]='已离场';
    }
   }
   if(!dead.test(String(prior[cub]??''))){
    const liveCub=['c-meet','c-rescue','c-visit','c-admit'].some(f=>matched.has(f));
    if(matched.has('c-death')&&!liveCub)next[cub]='死亡';
    else if(!matched.has('c-death')){
     let rank=cubPhase[prior[cub]]??0;
     if(matched.has('c-meet')&&rank<1){next[cub]='已遇见';rank=1;}
     if(matched.has('c-rescue')){
      next[rescue]='已获救';
      if(rank<2){next[cub]='已获救';rank=2;}
     }
     if(matched.has('c-visit')&&rank>0&&rank<3){next[cub]='已到访';rank=3;}
     if(matched.has('c-admit')&&rank===3)next[cub]='已入营';
    }
   }
   return {...s,任务与剧情标记:{...s.任务与剧情标记,关键抉择:next}};
 }
 function prompt(state,placeId){
   const {act1,gob,camp,den:inDen}=place(state,placeId);
   const f=state?.任务与剧情标记?.关键抉择??{};
   if(!act1||!gob&&!camp&&!inDen)return '';
   const cue=[];
   if(gob||camp){
    const history=[f[volo],f[surgery]==='已完成'?'手术已完成':'',f[eye]==='已植入'?'义眼已植入':''].filter(Boolean);
    cue.push('瓦罗：'+(history.join('／')||'未确认')+'；同一救援、手术与义眼事实不再重演。手术与义眼须分别证实，仅回营、谈及治虫、同意手术或展示义眼均不成立。');
   }
   cue.push('枭熊幼崽：'+(f[cub]||'未遇')+(f[rescue]?'（救援事实已确认）':'')+'；获救、来访与正式收留是不同结果，死亡不刷新、返营不跳阶段。');
   const v=gob?'已获救/已离场/死亡':camp?'已离场/死亡/已完成手术/已植入义眼':'';
   const q=camp?'已到访/已入营/死亡':'已遇见/已获救/死亡';
   cue.push('只在本轮旁白明确呈现结果后，在同一 /冒险事件 数组另报 {类型:"第一幕结算",事项:"人物命运",目标:"'+(v?'瓦罗或':'')+'枭熊幼崽",结果:"'+q+(v?'；瓦罗用 '+v:'')+'（择一）",依据:"带姓名及完成动作的连续旁白原句"}。');
   return '【地精营地后续事实】'+cue.join('');
 }
 return {apply,prompt};
})();
const alphaEnemyProjection=createAlphaEnemyProjection(ctx.rules.alphaEnemyIndex,ctx.request,act1PlaceId);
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


const r2MoonriseActors={"苏斯德拉":{"names":["苏斯德拉","苏斯德拉女士","Susdera","Mistress Susdera"],"sites":["tower","roof"]},"侍从":{"names":["侍从","不死猎犬侍从","不死猎犬“侍从”","不死猎犬「侍从」","Squire"],"sites":["tower","roof"]},"卡尼斯":{"names":["卡尼斯","卡尔尼斯","Kar’niss","Kar'niss","Karniss"],"sites":["road","tower","roof"]},"泽瑞尔":{"names":["泽瑞尔","泽瑞尔门徒","门徒泽瑞尔","泽'瑞尔","泽’瑞尔","Z’rell","Z'rell","Zrell"],"sites":["tower"]},"典狱长":{"names":["典狱长","地牢典狱长","月出之塔典狱长","Warden","The Warden"],"sites":["prison"]},"探知之眼":{"names":["探知之眼","窥探魔眼","窥探之眼","Scrying Eye"],"sites":["prison"]}}
const r2MoonriseLocations={"tower":["a2_moonrise","月出之塔","月出塔","月出之塔大厅","月出之塔·大厅","月出之塔一层","月出之塔·一层","月出之塔二层","月出之塔·二层","月出之塔三层","月出之塔·三层","月出之塔门厅","月出之塔·门厅","月出之塔塔门","月出之塔·塔门","月出之塔大殿","月出之塔·大殿","月出之塔主厅","月出之塔·主厅","月出之塔接见厅","月出之塔·接见厅","月出之塔审判大厅","月出之塔·审判大厅","月出之塔凯瑟里克寝室","月出之塔·凯瑟里克寝室","凯瑟里克寝室","月出之塔·战后大厅","月出塔·主厅","审判大厅","主厅","接见厅","月出之塔·巴尔萨泽密室","月出之塔巴尔萨泽密室","月出之塔·巴尔萨泽房间","巴尔萨泽密室","巴尔萨泽房间"],"roof":["a2_rooftop","月出之塔屋顶","塔顶","月出塔顶","月出之塔·屋顶","月出之塔塔顶","月出之塔屋顶·血肉裂口","月出之塔天台","月出之塔·天台","月出屋顶","月出塔屋顶"],"prison":["a2_dungeon","月出之塔地牢","月出塔地牢","月出之塔·地牢","月出之塔监牢","月出之塔·监牢","月出之塔牢房","月出之塔地下监牢","月出之塔监狱","月出之塔·监狱","月出之塔·水路","月出之塔地牢·码头"],"road":["a2_pass_entry","幽影诅咒之地·山隘入口","山隘入口","a2_shallow_trail","浅影小径","a2_ambush","卡尼斯伏击点","卡尔尼斯伏击点","a2_kar_niss_ambush"]}
const r2MoonriseGuardResults=["死亡","已撤离","已安抚退场"]
function r2MoonriseSite(scene){
 if(scene?.章节!=='第二幕')return '';
 const place=String(scene.当前地点??'').normalize('NFKC').replace(/\s*\((?:a2_moonrise|a2_rooftop|a2_dungeon|a2_pass_entry|a2_shallow_trail|a2_ambush|a2_kar_niss_ambush)\)$/u,'');
 return Object.keys(r2MoonriseLocations).find(k=>r1FinalSceneExact(place,r2MoonriseLocations[k]))??'';
}
function r2MoonrisePerson(target){
 const t=alphaEnemyNormalization(String(target??'')).toLowerCase();
 return Object.keys(r2MoonriseActors).find(n=>r2MoonriseActors[n].names.some(a=>alphaEnemyNormalization(a).toLowerCase()===t))??'';
}
function r2MoonriseUnavailable(f,n){
 const rows=r2MoonriseActors[n]?.names.flatMap(a=>['第二幕·NPC：','NPC：','第一幕·NPC：',''].map(p=>f?.[p+a]))??[];
 return rows.some(x=>r1FinalUnavailable({'NPC：对象':x},['对象']));
}
function r2MoonriseFact(line,aliases,status){
 const no=/(?:未死|尚未|没有|还活着|没死|并非|不是|没被|从未|未曾|没能|未能|不曾|仍活|可能|听闻|据传|报告|听到|有人说|看到.{0,6}(?:纸条|名册|信件)|文书|字条|传话|被告知|转告|回忆|重演|幻象|仿佛|看起来|疑似|倘若|假设|据称|据报|所谓|本来|谣言|差一点|险些)/u;
 if(no.test(line)||status!=='死亡'&&/(?:失败|受阻|未果|受挫|没有成功)/u.test(line))return false;
 const escape=s=>s.replace(/[.*+?^$\x7b\x7d()|[\]\\]/gu,'\\$&');
 const proofs={
  '死亡':['(?:已|已经|当场|最终|随即|确认|真的|就此)*(?:彻底死亡|死亡|阵亡|断气|毙命|身亡|咽气|被(?:杀死|击毙|处决|摧毁|击杀)|再无气息|已死)','(?:击杀|击毙|杀死|处决|摧毁)(?:了)?'],
  '已撤离':['(?:已经|当场|主动|最终|随即|独自|成功)*(?:撤出|撤离|逃离|离开|逃走|退场|逃出了|退出|率部撤离)(?:了)?',null],
  '已安抚退场':['(?:(?:受到|经|被|受)安抚|接受劝说|放下武器|转身|垂下耳朵).{0,12}(?:离开|退场|退走|离场|离去)',null],
  '已转移':['(?:已经|此刻|实际|刚刚|确实)*(?:被(?:押送|转移|带离|押离|转押)(?:了)?|已(?:转移|转押))(?:至|到|出|离开)?',null],
  '失联':['(?:已|已经|彻底|依然|仍然)?(?:失联|下落不明|不知所踪|去向不明|不知去向|失踪)',null],
 };
 const pair=proofs[status];if(!pair)return false;
 for(const a of [...aliases].sort((a,b)=>b.length-a.length)){
  const token=escape(a), boundary=/^[a-z]/i.test(a)?'(?<![a-z])':'';
  const ahead=new RegExp(boundary+token+'(?!的|身旁|手下|身后|尸体|旁边|附近|麾下|部下|随从)\\s*[，,]?\\s*'+pair[0],'iu');
  const behind=pair[1]&&new RegExp(pair[1]+'\\s*'+boundary+token+'(?!的|身旁|手下|身后|旁边|附近|麾下|部下|随从|[a-z])','iu');
  if(ahead.test(line)||behind&&behind.test(line))return true;
 }
 return false;
}
function r2MoonriseRestoreDraft(old,draft,target){
 const allowed=k=>typeof k==='string'&&(k.startsWith('第二幕·地牢尝试：')||
     ['第二幕·NPC：','NPC：','第一幕·NPC：',''].some(p=>k.startsWith(p)&&r2MoonrisePerson(k.slice(p.length))));
 for(const k of new Set([...Object.keys(old),...Object.keys(draft)])){
  if(!allowed(k))continue;
  if(Object.hasOwn(old,k))target[k]=old[k];else delete target[k];
 }
 return target;
}
function r2MoonriseGuardDeaths(state,before,events,reply,failed){
 if(before?.世界与场景?.章节!=='第二幕'||state?.世界与场景?.章节!=='第二幕')return state;
 const old=before.任务与剧情标记?.关键抉择??{},task=state.任务与剧情标记??{},f={...task.关键抉择};
 const site=r2MoonriseSite(before.世界与场景), current=r2MoonriseSite(state.世界与场景);
 const stage=old['第二幕·主线阶段'], root='第二幕·NPC：';
 let changed=false;
 if(!act2FullTerminal.has(stage)&&site)for(const e of (Array.isArray(events)?events.slice(0,24):[])){
  if(e?.类型!=='第二幕结算'||e?.事项!=='塔内人物去向'||!r2MoonriseGuardResults.includes(e.结果)||failed&&e.结果!=='死亡')continue;
  const n=r2MoonrisePerson(e.目标), def=r2MoonriseActors[n], line=act2FullEvidence(reply,e.依据);
  if(!def?.sites.includes(site)||!line||!r2MoonriseFact(line,def.names,e.结果))continue;
  if(e.结果!=='死亡'&&(r2MoonriseUnavailable(f,n)||r2MoonriseUnavailable(old,n)))continue;
  if(f[root+n]===e.结果)continue;
  f[root+n]=e.结果;changed=true;
 }
 const h=state.当前遭遇;
 if(current&&h?.战斗中&&Array.isArray(h.参战单位)){
  const kept=h.参战单位.filter(u=>{if(u.阵营!=='敌对'||u.来源资产实例)return true;
   const n=r2MoonrisePerson(u.名称);
   return !n||!r2MoonriseActors[n].sites.includes(current)||!(r2MoonriseUnavailable(f,n)||r2MoonriseUnavailable(old,n));
  });
  if(kept.length!==h.参战单位.length)return {...state,任务与剧情标记:{...task,关键抉择:f},
   当前遭遇:{...h,参战单位:kept,战斗中:kept.some(u=>u.阵营==='敌对'&&u.生命值?.当前>0)}};
 }
 return changed?{...state,任务与剧情标记:{...task,关键抉择:f}}:state;
}
const act2FullResults = {
  '塔内人物去向':r2MoonriseGuardResults,
  '雷文斯畸变':['交涉自毁','击败'], '雷文斯证据':['已核实'], '鲁特琴':['已取得'], '遗书':['已阅读'],
  '赛尼尔线索':['唤醒阿尔特','询问遗体','查阅信件','发现奥利弗'], '湖畔护门':['成功','失败'], '精魂合体':['合体','奥利弗死亡'],
  '塔内调查':['局部戒备','全塔戒备','发现陵墓线索','目击不死','接下差事','削弱守军'],
  '陵墓通路':['已开启'], '巴尔萨泽':['死亡'], '尤格':['已击杀','已破契','未介入'], '暗夜之矛':['已取得'],
  '冥界越界':['已进入'], '艾琳命运':['获释','被杀','交出'], '冥界撤离':['已离开'], '攻塔路线':['竖琴手正攻','提前肃清','侧翼绕顶','孤军潜袭','教团内应'],
  '屋顶决战':['击退'], '凯瑟里克劝降':['已动摇','已劝降'], '殖民地入口':['已进入','密道护送','触手卷入'],
  '殖民地援救':['已脱险','死亡','已释放','已处决','协议已定'], '殖民地真相':['已目击'], '艾琳终局脱困':['已释放'], '灵魂枷锁传送印记':['已取得'], '祭坛重缚':['已重缚'], '凯瑟里克人形':['已击败'], '殖民地辨认':['已目击'], '公爵遭遇':['已目击'], '公爵见证':['已识别','已获转述'], '摩尔遭掳':['已目击'], '幕末会谈':['已会面','致歉获接纳','接受同行','已重逢'], '伊尔明斯特遗诏':['已转达'], '盖尔宝珠':['已劝止'],
  '米尔寇终战':['使徒已败','盖尔自爆','全灭'], '耐色石':['已取得'], '返塔':['已抵达'], '幕末出发':['已抵官道'], '第三幕离境':['已越界'],
  '地牢在押':['已核实'], '地牢营救':['已脱险','死亡','受控',"营救失败","已转移","失联"], '据点命运':['安全','被掳','死亡','失守','已获救'],
  '据点目击':['已在旅店'], '人物命运':['阵亡','失散','出发','在队','营地','离队','已获救'],
  '同伴抉择':['叛离莎尔','黑暗法官','决裂离队','知晓飞升','拒绝血脉交易','接受血脉交易','王冠野心','救父目标','引擎已修复','引擎失去修复','反抗维拉基斯','仍忠诚'],
};
const act2FullStage = ['陵墓已通','冥界已入','冥界已定','已回试炼','屋顶已破','已入殖民地','使徒已败','已获耐色石','已返月出','已抵官道','第三幕已接续'];
const act2FullTerminal = new Set(['盖尔自爆','全灭','第三幕已接续']);
const act2FullPrefix='第二幕·';
const act2FullRes = /(?:在队|营地|阵亡|离队)/;
const act2FullNamed = [
  '卡尔尼斯','多莉','贾希拉','伊索贝尔','马库斯','阿尔特·库拉','戴摩','罗兰','卡尔','莉娅','摩尔','阿尔菲拉','丹尼斯','贝克斯','莱克丽莎','提夫林囚徒',
  '巴克斯','乌尔布伦','明萨拉','赛夫洛','我们','米佐拉','阿拉吉·欧布罗达','尤格','泽瑞尔','地牢典狱长','巴尔萨泽','艾琳','奥利弗','赛尼尔','凯瑟里克·索姆','戈塔什','奥林','雷文加德',
  '哈尔辛','影心','阿斯代伦','盖尔','威尔','卡菈克','莱埃泽尔',
];
const act2FullPrisoners = ['乌尔布伦','莱克丽莎','丹尼斯','卡尔','莉娅','明萨拉'];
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
 '地牢营救': { '营救失败':/(?:营救|撤离|接应|水路|小船|船).{0,18}(?:失败|受阻|中止|折返|打翻|沉没|撞翻|封锁)|(?:撤回|折返|败退)/u,'已转移':/(?:转移|转押|押送|押离|带离)/u,'失联':/(?:失联|去向不明|下落不明|不知所踪|失踪|不知去向)/u, '已脱险':/(?:脱险|安全抵达|安全撤离|成功撤离|离开险境|已经安全|驶离[^，。]{0,15}靠岸)/u,'死亡':act2FullFatal,'受控':/(?:洗脑|心灵控制|失去自主|精神被控制)/u },
 '据点命运': { '安全':/(?:守住|击退|脱险|安全|未被抓走)/u,'被掳':/(?:劫走|带走|掳走|掳去|抓走|俘获|被掳)/u,'死亡':act2FullFatal,'失守':/(?:崩毁|瓦解|崩溃|失守|碎裂|彻底破碎|坍塌)/u,'已获救':/(?:救出|救醒|解救|脱离|清醒|脱险|恢复自主|摆脱控制|获救)/u },
 '人物命运': { '阵亡':act2FullFatal,'失散':/(?:失踪|失散|离散|失联)/u,'出发':/(?:出发|启程|离开|踏上|前往|走向)/u,'在队':/(?:入队|加入队伍|随队同行|编入队伍|并肩同行)/u,'营地':/(?:前往营地|驻扎营地|留在营地|回到营地|安置在营地)/u,'离队':/(?:离队|告别队伍|离开小队|与队伍决裂|不再同行)/u,'已获救':/(?:安全|脱险|脱困|离开囚笼|已获救)/u },
};
const act2FullInsideColony = scene=>Boolean(act2ColonyScene(scene)||act2FullLoc['夺心魔殖民地'].test(scene?.当前地点??''));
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
function isShadowfellExact(raw){const n=displayMapLocation(String(raw??'').normalize('NFKC')).trim();return ['a2_shadowfell','暗夜之歌祭坛',...(act1MapPlaces.a2_shadowfell?.aliases??[])].includes(n);}
function act2FullPrompt(state,player='') {
  const f=normalizeNpcFacts(state?.任务与剧情标记?.关键抉择??{});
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
   '进入堕影冥界前如实提示分水岭，但警告不等于入境；独立结算艾琳、屋顶、殖民地、使徒、耐色石、返塔、实际离境；交出艾琳须在已知未敌对月出线由在场巴尔萨泽实际接手，或用死后取得的传送印记在祭坛送交泽瑞尔。交付后由大厅的明确护送或触手入殖民地，不上屋顶。神经升降机与三选民会晤可目击并处理盖尔抉择；要开始完整终战，先写队伍实际抵达骨坛并更新当前地点，不把会晤或提及骨坛视为开战。人形阶段必须区分圣女是否受缚；只有已在骨坛并真正击败人形或符合条件的劝降，才会转入使徒。全灭及盖尔自爆不可继续。酌情绕开缺席支线 NPC，绝不补造其生死。殖民地实际押送并亲见受控人物才发“公爵遭遇”；若起源威尔或实际随队威尔在场，会认出父亲。其他人对未识别者不直呼其名；只在出现过去已证实线索或现场可证身份时用“公爵见证／已识别”。战后向仍在营地的活威尔确实转述，才发“公爵见证／已获转述”。知情不等于救出。'+JSON.stringify(act2FullResults);
}
function act2FullTrustedMove(before,state) {
  const bf=before?.任务与剧情标记?.关键抉择??{}, sf=state?.任务与剧情标记?.关键抉择??{};
  const phase=sf['第二幕·主线阶段'];
  if(!phase||phase===bf['第二幕·主线阶段']||!act2FullStage.includes(phase))return false;
  const target={'陵墓已通':'索姆大陵墓','冥界已入':'堕影冥界','已回试炼':'莎尔试炼场','屋顶已破':'月出之塔屋顶','已入殖民地':'夺心魔殖民地','已返月出':'月出之塔·战后大厅','已抵官道':'博德之门官道','第三幕已接续':'利文顿前哨营地'}[phase];
  return Boolean(target===state?.世界与场景?.当前地点 && before?.世界与场景?.当前地点!==target);
}

function a2MagicalRetreat(before,resolved,events,player,story,failed) {
  const from=before?.世界与场景;
  const facts=before?.任务与剧情标记?.关键抉择??{};
  const phase=facts['第二幕·主线阶段'];
  if(failed||from?.章节!=='第二幕'||!['已入殖民地','使徒已败','已获耐色石'].includes(phase))return null;
  const sourceId=act1PlaceId(from);
  const inside=(typeof act2FullInsideColony==='function' && act2FullInsideColony(from))||sourceId==='a2_colony'||
    /^a2_colony(?:_[a-z]+)*$/u.test(from.当前地点??'')||
    /(?:夺心魔殖民地|血肉深渊|神经升降机|三选民会晤|骨坛|深渊核心)/u.test(from.当前地点??'');
  if(!inside){
    if(!facts['第二幕·撤离战场']||!['a2_moonrise','a2_rooftop'].includes(sourceId)||
      !before.旅途地图?.地点?.a2_colony||/^【上路：|快速旅行|先不|不要/u.test(player??'')||
      !/神经|升降|通道|密道|裂口/u.test(player??'')||!/(?:进入|下去|下到|返回|回到|走下|深入|乘|穿过)/u.test(player??''))return null;
    const item=(events??[]).find(e=>e?.类型==='确认抵达'&&e.地点==='a2_colony'&&e.依据&&
      act2NarrativeSentences(story).some(line=>line.includes(e.依据)&&!act2Unreal.test(line)&&!act2DeniedOutcome(line)&&
        !act2Observer.test(line)&&/(?:你们|队伍|一行人|小队|全队)/u.test(line)&&/神经|升降|通道|密道|裂口/u.test(line)&&
        /(?:抵达|踏入|走进|回到|进入|降到)/u.test(line)&&disclosedPlaceName(act1MapPlaces.a2_colony,line)));
    return item?{id:'a2_colony',place:act1MapPlaces.a2_colony.name,returning:true}:null;
  }
  const castKinds=/(?:传送术|传送法阵|祈愿术)/u;
  if(!castKinds.test(player??'')||/快速旅行|^【上路：|不施放|先不|别用|不要用/u.test(player??''))return null;
  const sentences=act2NarrativeSentences(story).filter(line=>
    !act2Unreal.test(line)&&!act2DeniedOutcome(line)&&!act2Observer.test(line));
  const expense=(events??[]).find(e=>{
    if(e?.类型!=='消耗资源'||e.数量!==1||!(e.资源类型==='法术位'||e.资源类型==='职业资源')||
      !e.依据||!castKinds.test(e.依据)||!castKinds.test(player)||!sentences.some(l=>l.includes(e.依据))||
      !/(?:实际)?(?:施放|施展|完成.{0,8}(?:施法|咒语))/u.test(e.依据))return false;
    const p=activePartyActor(before,e.角色), q=activePartyActor(resolved,e.角色);
    if(!p||p.生命值?.当前<=0||!q||armorTrainingState(p).untrained.length||
      !(e.角色==='主角'? /你|玩家/u.test(e.依据)||(p.姓名&&e.依据.includes(p.姓名)):e.依据.includes(e.角色)))return false;
    const name=e.依据.includes('祈愿术')?'祈愿术':e.依据.match(castKinds)?.[0];
    if(!name||!player.includes(name) || name==='祈愿术'&&!/复刻|复制/u.test(e.依据))return false;
    const slot=e.资源类型==='法术位'?bg3SpellRings.indexOf(e.资源[0])+1:0;
    const rank=name==='祈愿术'?9:name==='传送术'?7:5;
    const item=progressionRules.choiceSpells.find(s=>(s.plainName??s.name?.split(/[（(]/u)[0])===name);
    return !!item && (slot>=rank&&p.已掌握法术与特性?.includes(item.name)||
      e.资源类型==='职业资源'&&bg3ArcanumPoolRank(e.资源)===rank&&bg3HasArcanum(p,item))&&
      before.回合结算?.已结算?.[e.事件]!==true&&resolved.回合结算?.已结算?.[e.事件]===true&&
      p[e.资源类型]?.[e.资源]?.剩余>q[e.资源类型]?.[e.资源]?.剩余;
  });
  if(!expense)return null;
  const arrivals=(events??[]).filter(event=>{
    if(event?.类型!=='确认抵达'||!event.依据)return false;
    const node=act1MapPlaces[event.地点];
    const safe=a2ShallowAnchor.has(event.地点), deep=['a2_reithwin','a2_house_healing','a2_waning_moon','a2_tollhouse','a2_oliver'].includes(event.地点);
    if(!node||!safe&&!deep||!before.旅途地图?.地点?.[event.地点]||
       deep&&!['月亮提灯','精魂祝福'].includes(facts['第二幕·深影防护'])||
       event.地点==='a2_inn'&&facts['第二幕·旅店屏障']==='失守'&&facts['第二幕·浅影照明']!=='有效'&&facts['第二幕·浅影祝福']!=='有效'&&!['月亮提灯','精魂祝福'].includes(facts['第二幕·深影防护']))return false;
    return sentences.some(line=>line.includes(event.依据)&&disclosedPlaceName(node,line)&&
      /传送|法阵|祈愿术/u.test(line)&&/(?:你们|队伍|一行人|小队|全队)/u.test(line)&&
      /抵达|抵至|到达|落在|来到|站在|落地|脚下/u.test(line));
  });
  const unique=[...new Set(arrivals.map(e=>e.地点))];
  if(unique.length!==1)return null;
  const node=act1MapPlaces[unique[0]];
  return {id:node.id,place:node.name??node.label??node.aliases[0],proof:arrivals[0].依据};
}
function a2ApplyMagicalRetreat(state,before,retreat) {
  if(!retreat)return state;
  if(retreat.returning) return {...state,世界与场景:{...state.世界与场景,章节:'第二幕',当前地点:retreat.place,当前区域:'幽影诅咒之地'}};
  const field=state.当前遭遇?.战斗中?state.当前遭遇:before.当前遭遇;
  const units=(field?.参战单位??[]).filter(u=>u.阵营==='敌对').slice(0,8)
    .map(u=>u.名称+' '+(u.生命值?.当前??'?')+'/'+(u.生命值?.最大??'?')).join('，');
  const site=before.世界与场景.当前地点;
  return {...state,世界与场景:{...state.世界与场景,章节:'第二幕',当前地点:retreat.place,当前区域:'幽影诅咒之地'},
    当前遭遇:{战斗中:false,回合数:0,参战单位:[]},
    回合结算:{...state.回合结算,最近遭遇:{结果:'撤离',依据:retreat.proof}},
    任务与剧情标记:{...state.任务与剧情标记,关键抉择:{...state.任务与剧情标记.关键抉择,
      '第二幕·月出行踪':'已撤离', '第二幕·撤离战场':site+' → '+retreat.place+'；保留撤离时的战场状态。'+(units?' 敌对单位：'+units:'')}}};
}

function shadowheartFateAttribution(story,excerpt,mode,present,origin,spear){
 if(typeof story!=='string'||typeof excerpt!=='string'||story.length>500000||excerpt.length>200)return '';
 const norm=s=>s.normalize('NFC').replace(/[ \t]+/gu,' ').trim();
 const quote=norm(excerpt).replace(/[。！!；;]$/u,'');
 if(quote.length<4||/[<>\r\n“”‘’「」『』"?？]/u.test(quote))return '';
 const a='(?:影心|玩家|主角|你(?!们)|巴尔萨泽|巴萨扎尔|泽瑞尔|凯瑟里克(?:·索姆)?|其他人|另一人|凶手|不明袭击者)';
 const p='(?:影心|玩家|主角|你(?!们))';
 const aly='(?:艾琳(?:女士)?|暗夜之歌)';
 const hit='(?:刺死|杀死|杀害|杀了|击杀|击毙|斩杀|处决)';
 const d='(?:然后|而后|随即|随后|终于|最终|当场|这时|此时|亲手|直接|猛然|果断|已经|确实|正式|真正|成功|明确|确认|已)';
 const adv=d+'{0,5}';
 const blade='(?:(?:用|以|持|挥动?|挥起)暗夜之矛|挥矛|持矛|一矛)';
 const key='(?:暗夜之矛)';
 const ending='(?:倒下(?:后|并|随即|，)?(?:当场)?断气|倒下(?:后|并|随即)?咽下最后一口气|咽下最后一口气|死亡|阵亡|身亡|丧命|遇害|已死|死了|陨落)';
 const forms=[
   [new RegExp('^'+adv+'('+a+')'+adv+blade+'?'+adv+hit+'(?:了)?('+aly+')$','u'),1],
   [new RegExp('^'+adv+'('+a+')'+adv+'(?:把|将)('+aly+')'+adv+blade+'?'+adv+hit+'(?:了)?$','u'),1],
   [new RegExp('^'+adv+'('+aly+')'+adv+'(?:被|让)('+a+')'+adv+blade+'?'+adv+hit+'(?:了)?$','u'),2],
   [new RegExp('^'+adv+'('+aly+')'+adv+'(?:死于|死在)('+a+')(?:的矛下|的暗夜之矛下|手中|之手|的手中)$','u'),2],
   [new RegExp('^'+adv+'('+aly+')'+adv+'(?:被'+hit+'(?:了)?|'+ending+')$','u'),0],
 ];
 const ready=new RegExp('^'+adv+'('+a+')'+adv+'(?:挥起|举起|提起|握住|握紧|手持|举着|握着)(?:了)?'+key+'$','u');
 const implied=new RegExp('^'+adv+hit+'(?:了)?('+aly+')$','u');
 const title='(?:黑暗法官)';
 const invest='(?:受封为|获封为|被封为|正式受封成为|受封成为|受封晋升为|受封晋升|受封|册封为|敕封为|晋升为|成为|获授|荣升为)';
 const official='(?:正式|当场|已经|最终|确实|已|真正|亲自|随即){0,5}';
 const awardForms=[
   new RegExp('^'+adv+'('+p+')'+official+invest+'(?:了)?'+title+'(?:的(?:身份|头衔))?$','u'),
   new RegExp('^'+adv+'(?:莎尔|夜之女神)'+official+'(?:册封|敕封|立|晋升|任命)('+p+')为'+title+'$','u'),
   new RegExp('^'+adv+'(?:莎尔|夜之女神)'+official+'(?:赐给|授予|赐予)('+p+')'+title+'(?:的)?(?:身份|头衔)$','u'),
   new RegExp('^'+adv+'('+p+')'+official+'(?:获赐|被授予|获得)'+title+'(?:的)?(?:身份|头衔)$','u'),
 ];
 const person=actor=>actor==='影心'?(origin?'原作起源影心':present?'同伴影心':'非法缺席'):
     /^(?:玩家|主角|你)$/u.test(actor)&&origin?'原作起源影心':'其他或未明';
 const matches=new Set(), witnessed=new Set(), namedRoles=new Set();
 const context=/^(?:但|但是|然而|其实|却|实则|实际上|原来|不同的是|真正的(?:艾琳|暗夜之歌)|她其实)/u;
 const imitation=/(?:幻象|幻影|分身|替身|复制品|镜像|幻觉|影像|美梦|梦境|虚影|假身|残影|假扮|记忆中的)/u;
 const contradiction=mode==='death'?/(?:失败|未遂|未果|落空|落败|并未死|还活着|仍活着|并没有死|还没死|无恙|未死|没死|未受伤|抓住了矛|崩散的是|倒下的只是|活了下来)/u:
   /(?:失败|未遂|未果|拒绝了|尚未|还未|并未|没有|仍未|未受封|拒绝受封|只是一名|只是个|不过是|落空)/u;
 const speculative=/(?:声称|宣称|传来消息|听到的消息|据传|有人(?:高声|低声|小声|悄声|大声)?(?:说|讲)|她(?:说|喊|问)(?=[，,：:])|误以为|以为|误信|以假乱真|以为自己|宣称|声称|猜测|想象|回想|听见|听到|设想|也许|仿佛|大概|可能|或许|似乎|为了|原本|曾经|当年|即将|将要|就会|便可|只是想|这一刻还没有|曾见|注定)/u;
 const sentences=act2NarrativeSentences(story);
 for(let s=0;s<sentences.length;s++){
  const raw=norm(sentences[s]), text=raw.replace(/[。！!；;]$/u,'');
  if(!raw || act2FullNo.test(raw) || speculative.test(raw) || imitation.test(raw))continue;
  const clauses=text.split(/[，,：:]/u).map(norm);
  const trailing=clauses.slice(1).some(c=>contradiction.test(c)&&(context.test(c)||c.length<=5||mode==='death'&&new RegExp(aly+'|她|死亡|阵亡|刺杀|刺死|窒息','u').test(c)));
  const after=norm(sentences[s+1]??'');
  const correction=context.test(after)&&(imitation.test(after)||contradiction.test(after))&&
      (mode==='death'?/艾琳|暗夜之歌|她|矛|幻象|刺杀|刺死/u:/影心|莎尔|受封|黑暗法官/u).test(after);
  if(trailing||correction)continue;
  let previous='';
  for(const clause of clauses){
   const inherited=ready.exec(previous)?.[1];
   previous=clause;
   let role='', found=false;
   if(mode==='death'){
    for(const [re,actorIndex] of forms){const m=re.exec(clause);if(m){role=actorIndex?m[actorIndex]:'';found=true;break;}}
    if(!found&&inherited&&implied.test(clause)){role=inherited;found=true;}
   }else{
    for(const re of awardForms){const m=re.exec(clause);if(m){role=m[1];found=true;break;}}
   }
   if(!found)continue;
   const actor=person(role);
   if(mode==='title'&&actor==='其他或未明')continue;
   witnessed.add(actor);
   if(role)namedRoles.add(actor==='其他或未明'?/^你$|^玩家$|^主角$/u.test(role)?'player':role.replace('巴萨扎尔','巴尔萨泽'):actor);
   if(text.includes(quote)&&quote.includes(clause))matches.add(actor);
  }
 }
 if(matches.size===0)return '';
 const explicit=[...witnessed].filter(k=>k!=='其他或未明');
 // An unassigned death fact cannot be used to launder contradictory actor evidence, absent or otherwise.
 if(witnessed.has('非法缺席')||explicit.length>1||mode==='death'&&namedRoles.size>1)return '';
 if(mode==='death'&&explicit.length&&!spear)return '';
 // Do not attribute an unrelated excerpt's confirmed death to a separately asserted actor.
 return matches.size===1?[...matches][0]:explicit.length===1?explicit[0]:'';
}
function settleAct2Full(candidate,before,events,player,story,failed=false) {
  if(!candidate?.世界与场景||!before?.世界与场景)return candidate;
  const previous=normalizeNpcFacts(before.任务与剧情标记?.关键抉择??{}), staged=normalizeNpcFacts(candidate.任务与剧情标记?.关键抉择??{});
  const choices={...staged}; let scene={...candidate.世界与场景}, party={...candidate.同伴档案};
  const stateTask=candidate.任务与剧情标记??{}, priorTask=before.任务与剧情标记??{};
  const tasks={...(stateTask.活跃任务??{})};
  const oldScene=before.世界与场景;
  if(oldScene.章节==='第二幕'||oldScene.章节==='第三幕')r2MoonriseRestoreDraft(previous,staged,choices);
  const key=k=>act2FullPrefix+k, get=k=>choices[key(k)], set=(k,v)=>{choices[key(k)]=v;};
  const prior=k=>previous[key(k)];
  const prisonerConflict=n=>npcFactConflict(previous,n)||npcFactConflict(choices,n);
  const prisonerGone=n=>['已脱险','死亡','已转移','已撤离','未入狱','从未入狱','从未关押'].includes(get('救援：'+n))||['已脱险','已获救','已释放','已撤离','已转移','未入狱','从未入狱','从未关押','在队','营地'].includes(get('NPC：'+n))||['已转移','未入狱','从未入狱','从未关押'].includes(get('在押：'+n))||['在队','营地','玩家扮演'].includes(companion(n)?.位置);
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
  if(oldScene.章节!=='第二幕')return candidate;
  if(scene.章节!=='第二幕')return {...candidate,任务与剧情标记:{...stateTask,关键抉择:r2MoonriseRestoreDraft(previous,staged,{...staged})}};
  const out=()=>({...candidate,同伴档案:party,世界与场景:scene,任务与剧情标记:{...stateTask,...(Object.keys(tasks).length?{活跃任务:tasks}:{}),关键抉择:choices}});
  function place(name,chapter='第二幕'){
    scene={...scene,章节:chapter,当前地点:name,当前区域:chapter==='第三幕'?'博德之门外围':'幽影诅咒之地'};
  }
  function blockScene(){scene={...scene,章节:oldScene.章节,当前地点:oldScene.当前地点,当前区域:oldScene.当前区域};}
  const at=(loc)=>loc==='堕影冥界'?isShadowfellExact(oldScene.当前地点):act2FullLoc[loc]?.test(oldScene.当前地点??'');
  const nearby=pattern=>pattern.test(oldScene.当前地点??'')||pattern.test(scene.当前地点??'');
  const deep=()=>['月亮提灯','精魂祝福'].includes(get('深影防护'));
  const stage=()=>get('主线阶段');
  const rank=()=>act2FullStage.indexOf(stage());
  const named=n=>act2FullNamed.includes(n);
  const sg=name=>act2FullStage.indexOf(name);
  const reached=name=>rank()>=sg(name);
  const inColony=()=>reached('已入殖民地')&&!reached('已返月出')&&act2FullInsideColony(oldScene);
  const atAltar=()=>inColony()&&act2ColonyScene(oldScene)==='altar';
  const companion=n=>before.同伴档案?.[n];
  const mort=n=>bg3A3Act1.fatal.includes((before?.任务与剧情标记?.关键抉择??{})['NPC：'+n])||act2FullNPCDeath.test(String(get('NPC：'+n)??''))||act2FullNPCDeath.test(String(companion(n)?.位置??''))||act2FullNPCDeath.test(String(companion(n)?.状态??''));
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
  const shadowheartInScene=()=>!mort('影心')&&companion('影心')?.位置==='在队'&&companion('影心')?.生命值?.当前!==0;
  const shadowheartIsOrigin=()=>before.主角?.生命值?.当前!==0&&!act2FullNPCDeath.test(String(before.主角?.状态??''))&&(
    before.主角?.出身类型==='原作起源'&&before.主角?.原作起源ID==='影心'||
    companion('影心')?.位置==='玩家扮演'&&(!before.主角?.原作起源ID||before.主角.原作起源ID==='影心'));
  const chained=()=>get('艾琳命运')!=='被杀'&&!mort('艾琳')&&['被俘','受缚'].includes(get('NPC：艾琳'))&&(get('艾琳命运')!=='获释'||get('祭坛重缚')==='已重缚');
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
    const {事项:t,结果:v}=e; const n=canonicalNpc(e.目标);
    line=act2FullEvidence(story,e.依据);
    if(!line || failed&&!(t==='地牢营救'&&['营救失败','失联','已转移'].includes(v))&&!['失败','阵亡','死亡','失守','全灭','被掳'].includes(v)&&!(t==='殖民地入口'&&v==='触手卷入'))continue;
    if(act2FullRouteSubjects[t]&&!act2FullRouteSubjects[t].test(line))continue;
    if(act2FullSideProof[t]&&!act2FullSideProof[t][v].test(line))continue;
    const target=(specific=act2FullNamed)=>specific.includes(n)&&!prisonerConflict(n)&&(actNpcAliases[n]??[n]).some(a=>line.toLowerCase().includes(a.toLowerCase()));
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
        if(!get('冥界入境')&&r2MoonriseSite(oldScene)==='prison'&&get('月出行踪')==='塔内'&&target(act2FullPrisoners)&&!mort(n)&&!prisonerGone(n)&&verifiedCustody(line,n)&&
           !['在队','营地','玩家扮演'].includes(companion(n)?.位置)&&
           (n!=='明萨拉'||companion(n)&&!['阵亡','离队'].includes(companion(n).位置))&&npcUncertain.has(get('在押：'+n)))set('在押：'+n,v);
        break;
      case '地牢营救':
        if(['营救失败','失联','已转移'].includes(v)){
          if(!get('冥界入境')&&r2MoonriseSite(oldScene)==='prison'&&get('月出行踪')==='塔内'&&target(act2FullPrisoners)&&
              !mort(n)&&!prisonerGone(n)&&(get('在押：'+n)==='已核实'||get('在押：'+n)==='待确认')){
            if(v==='营救失败'){
              if(/(?:救|带|护送|撤离|逃|船|接应)/u.test(player)&&
                  !/尚未|未曾|假设|可以|本来|据传|报告|信件|听闻|听到|转告|死了|溺亡|尸体|未知是否/u.test(line))set('地牢尝试：'+n,'营救失败');
            }else if(r2MoonriseFact(line,actNpcAliases[n]??[n],v)){
              set('在押：'+n,v==='已转移'?'已转移':'待确认');
              if(v==='已转移')set('救援：'+n,v);
              set('NPC：'+n,v==='失联'?'失散':v);
            }
          }
          break;
        }
        if(!get('冥界入境')&&target(act2FullPrisoners)&&get('在押：'+n)==='已核实'&&!mort(n)&&!prisonerGone(n)&&
           (v!=='死亡'||r2MoonriseSite(oldScene)==='prison'&&r2MoonriseFact(line,actNpcAliases[n]??[n],v))&&
           (v!=='已脱险'||/(?:救|带|护送|撤离|逃|船|接应)/.test(player)&&
           ((['罗兰','卡尔','莉娅'].includes(n)?(!/(?:小船|水路|暗河|船上|船只|舟)/u.test(line)||/(?:安全|平安)(?:地)?(?:靠岸|登岸|上岸|抵达.{0,8}(?:岸|接应点))|(?:已|成功)(?:靠岸|登岸|上岸).{0,16}(?:安全|脱险)|(?:抵达|到达).{0,8}(?:安全岸|安全接应点)/u.test(line)):(!/(?:小船|水路|暗河)/u.test(line)||/(?:登船|登上小船|驶离|靠岸|乘船|划船)/u.test(line)))))){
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
        if(['阿尔菲拉','内蒂','罗兰','卡尔','莉娅','莉亚','Alfira','Nettie','Rolan','Cal','Lia'].some(name=>name.toLowerCase()===String(n).trim().toLowerCase()))break;
        if(target()&&!mort(n)&&/终焉光芒|旅店/u.test(oldScene.当前地点??'')&&get('旅店屏障')!=='失守'&&
          link(n,'就在|坐在|倚在|正在|站在|走进|在旅店|来到旅店')&&/终焉光芒|旅店/u.test(line))saveOnce('旅店在场：'+n,v);
        break;
      case '人物命运':
        if(['阿尔菲拉','内蒂','罗兰','卡尔','莉娅','莉亚','Alfira','Nettie','Rolan','Cal','Lia'].some(name=>name.toLowerCase()===String(n).trim().toLowerCase()))break;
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
        const justiciar=n==='影心'&&v==='黑暗法官';
        if(justiciar){
          const source=get('艾琳致死者');
          if(!at('堕影冥界')||!reached('冥界已定')||source==='其他或未明'||
             shadowheartFateAttribution(story,e.依据,'title',shadowheartInScene(),shadowheartIsOrigin(),true)!==source||!source)break;
        }else if(!target()||!active(n))break;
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
            for(const n of act2FullPrisoners)if(get('在押：'+n)==='已核实'&&!prisonerGone(n)&&!prisonerConflict(n)&&!mort(n)){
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
      case '艾琳命运': {
        const deathSource=v==='被杀'&&(!n||['艾琳','艾琳女士','暗夜之歌'].includes(n))?
           shadowheartFateAttribution(story,e.依据,'death',shadowheartInScene(),shadowheartIsOrigin(),get('暗夜之矛')==='已取得'):'';
        if(stage()==='冥界已入'&&at('堕影冥界')&&!['获释','被杀','交出'].includes(get('艾琳命运'))&&!mort('艾琳')&&/(?:艾琳|暗夜之歌)/u.test(line)&&(
            v==='获释'&&/(?:解开|挣脱|斩断|解除|自由|获释|释放|挣开)/u.test(line)||
            v==='被杀'&&deathSource||
            v==='交出'&&!hostile()&&/(?:交出|交给|交予|移交|押送|献上|交付)/u.test(player)&&(
              !mort('巴尔萨泽')&&link('巴尔萨泽','接手|押走|带走|被押|交给|交予|接过')||
              mort('巴尔萨泽')&&get('灵魂枷锁传送印记')==='已取得'&&!mort('泽瑞尔')&&!/(?:离队|缺席|失踪|失散|离散|被俘|被囚|昏迷|失能|敌对|拒绝|不可用|无法接收)/u.test(get('NPC：泽瑞尔')??'')&&
              /祭坛/u.test(line)&&link('(?:灵魂枷锁传送印记|印记)','激活|启动|发动|点亮')&&link('泽瑞尔','接收|接管|接过|交给|交予')
            ))){
          if(advance('冥界已定')){
            set(t,v);set('NPC：艾琳',v==='被杀'?'阵亡':v==='交出'?'被俘':'获释');
            if(v==='被杀'){set('艾琳致死者',deathSource);set('旅店屏障','失守');saveOnce('旅店失守原因','艾琳阵亡');}
          }
        }
        break;
      }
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
           v==='教团内应'&&get('艾琳命运')==='交出'&&/(?:内应|真魂者|放行|引荐)/u.test(line))){
          if(!get(t))saveOnce(t,v);
          else if(stage()==='已回试炼'&&get(t)!==v&&/(?:改走|改道|改从|改用|转而|改为|改变路线|放弃原路)/u.test(player)&&
            /(?:队伍|你们?|小队|一行人|主角|众人|我们).{0,20}(?:攀上|攀到|抵达|逼近|绕到|越过|踏入|进入|潜入|向前推进|翻入|冲进|突入|通过|绕过)/u.test(line))set(t,v);
        }
        break;
      case '屋顶决战':
        if(stage()==='已回试炼'&&at('月出之塔屋顶')&&
           v==='击退'&&get('艾琳命运')!=='交出'&&/(?:坠入|败退|击溃|击退|退入|卷走)/u.test(line)&&/屋顶|塔顶|裂口/u.test(line))
          advance('屋顶已破','月出之塔屋顶');
        break;
      case '凯瑟里克劝降':
        if(!get('遗书')||!/凯瑟里克|索姆/u.test(line))break;
        if(v==='已动摇'&&reached('已回试炼')&&!reached('已入殖民地')&&at('月出之塔屋顶')&&/(?:动摇|迟疑|痛悔)/u.test(line))saveOnce('屋顶动摇',v);
        if(v==='已劝降'&&atAltar()&&!get('终战阶段')&&get('屋顶动摇')&&get('遗书')==='已阅读'&&get('艾琳命运')!=='交出'&&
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
        if(atAltar()&&!get('终战阶段')&&get('艾琳命运')!=='被杀'&&!mort('艾琳')&&(get('NPC：艾琳')==='获释'||!get('NPC：艾琳')&&get('艾琳命运')==='获释')&&/祭坛|骨坛/u.test(line)&&
          link('艾琳','重(?:新)?(?:捕获|俘获|抓获|抓住|捉住|擒获|押回)|再(?:次|度)(?:被俘|遭擒|被捕|抓获|抓住|捉住|押回)|夺回|再次落入')&&
          link('艾琳','重缚|重新束缚|重新锁住|重新缚住|再度受缚|再次绑住|重新囚禁')){set(t,v);set('NPC：艾琳','受缚');}
        break;
      case '凯瑟里克人形':
        if(atAltar()&&!get('终战阶段')&&!chained()&&get('艾琳命运')&&
          link('凯瑟里克','被击败|倒下|被击倒|倒地不起|坠入骨坛|坠入祭坛|被斩杀|被击杀')&&
          /攻击|进攻|对付|击败|出手|反击|交战|斩杀|围攻|刺|砍|法术|射/u.test(player)){
          set(t,v);set('终战阶段','米尔寇使徒');
        }
        break;
      case '摩尔遭掳':
        if(get('摩尔一幕存活')==='已经证实'&&/终焉光芒|旅店/.test(oldScene.当前地点??'')&&target(['摩尔'])&&
          link('(?:摩尔|莫尔|Mol)','被掳|劫走|掳走|抓走')&&/亲眼|目击|目睹|看见/u.test(line))saveOnce('摩尔掳走',v);
        break;
      case '殖民地辨认':
        if(inColony()&&target(['摩尔'])&&/(?:亲眼|目睹|认出|看见|看清)/u.test(line)&&get('摩尔一幕存活')==='已经证实'&&get('摩尔掳走')==='已目击')saveOnce('殖民地：摩尔',v);
        // Older models may still emit this event for the duke. The same evidence gate applies.
        if(n!=='雷文加德')break;
        /* falls through */
      case '公爵遭遇': {
        if(!inColony()||get('大公爵押送')||n&&!['雷文加德','大公爵','受控贵人'].includes(n))break;
        const core=Boolean(act2ColonyScene(oldScene))||/(?:神经升降机|深渊核心|骨坛|三选民会晤|三选民)/u.test(line);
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
        }else if(!mort(n)&& (n==='米佐拉'&&['已释放','已处决'].includes(v)||n!=='米佐拉'&&['已脱险','死亡'].includes(v))&&(n==='赛夫洛'&&npcUncertain.has(get('殖民地：'+n))?(set('殖民地：'+n,v),true):saveOnce('殖民地：'+n,v))){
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
        if(atAltar()&&chained()&&!mort('艾琳')&&/艾琳/u.test(line)&&
          /(?:松开|解开|解除|斩断|挣脱|切断|破除).{0,16}(?:枷锁|锁链|束缚|禁锢|法阵|囚锁|牢笼)|(?:枷锁|锁链|束缚|禁锢|法阵|囚锁|牢笼).{0,12}(?:碎裂|被毁|解除|断开)/u.test(line)&&
          /(?:释放|脱困|脱身|挣脱|重获自由)/u.test(line)&&/(?:救|放|解开|斩断|解除|破除)/u.test(player)){set(t,v);set('NPC：艾琳','获释');}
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
        if(v==='使徒已败'&&atAltar()&&/(?:米尔寇使徒|死神使徒)/u.test(line)&&/(?:击败|击碎|陨落|被毁|被击碎|崩解|倒下)/u.test(line)&&
           get('终战阶段')==='米尔寇使徒'&&advance(v)){
          set('米尔寇结局',v);set('NPC：凯瑟里克·索姆','阵亡');set('终战阶段','使徒已败');
          if(chained()&&!mort('艾琳')){set('NPC：艾琳','获释');saveOnce('艾琳终局脱困','使徒战后脱困');}
        }
        break;
      case '耐色石':
        if(stage()==='使徒已败'&&atAltar()&&/(?:拿到|拿起|拾起|取得|取走|收入|带走|接过|耐色石.{0,10}到手)/u.test(line)&&advance('已获耐色石'))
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
  if(!moved && act2ColonyScene(scene)==='altar' && act2ColonyScene(oldScene)!=='altar') {
    const arrivals=typeof story==='string'?story.split(/[。！？!?；;\n]/u):[];
    const proved=arrivals.some(raw=>{const phrase=act2FullEvidence(story,raw.trim()); return phrase && !/(?:有人说|传言|听见|听到|声称|目送|远处看见|想象)/u.test(phrase) &&
      /(?:队伍|你们?|小队|一行人|主角|众人|我们)[^，,。！？；\n]{0,20}(?:抵达|到达|踏入|进入|走到|踏上|来到|走上)[了至]?(?:夺心魔殖民地[·・的]?)?(?:深渊骨坛|深渊核心|骨坛)(?=$|[，,、\s]|中央|平台|的石桥|石桥|高台|台面|广场|后|之上)/u.test(phrase);});
    if(!inColony()||stage()!=='已入殖民地'||!cleanPlayer||failed||!proved||!/(?:走|去|往|登|踏|进|抵达|靠近)/u.test(player))blockScene();
  }
  if(!moved && (scene.章节!=='第二幕'||
    act2FullInsideColony(oldScene)&&!reached('已返月出')&&!act2FullInsideColony(scene)||
    at('堕影冥界')&&!get('冥界出境')&&!act2FullLoc['堕影冥界'].test(scene.当前地点??'')||
    act2FullLoc['利文顿前哨营地'].test(scene.当前地点??'')||
    act2FullLoc['博德之门官道'].test(scene.当前地点??'')&&!reached('已返月出')||
    act2FullLoc['月出之塔·战后大厅'].test(scene.当前地点??'')&&!reached('已返月出')||
    act2FullInsideColony(scene)&&!reached('已入殖民地')||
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
  if (scene?.章节==='第三幕' && scene.当前地点==='守墓人重逢营地') return '战后六个月';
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
const growthDefaultCap = 20;
function growthLevelLimit(rules) {
  const cap = rules?.maxLevel;
  if (Number.isInteger(cap) && cap >= 1 && cap <= 100 && rules.xpTable?.length === cap) return cap;
  return growthDefaultCap;
}
function growthProficiency(level) {
  const safeLevel = Number.isFinite(level) ? Math.max(1, Math.min(20, Math.trunc(level))) : 1;
  return 2 + Math.floor((safeLevel - 1) / 4);
}
const baseExperience = () => ({ 当前经验:0, 升级所需经验:300, 可用升级:0 });

function totalClassLevels(classes) {
  return Object.values(classes).reduce((sum, career) => sum + career.等级, 0);
}

const bg3ClassCanonicalAliases={"游荡者":{"瘟疫医生（Grim Hollow）":"瘟疫医生（本卡改编）","瘟疫医生":"瘟疫医生（本卡改编）"},"野蛮人":{"元素道途 · 增强萨满（D&D×WoW 2026）":"元素道途 · 元素萨满","元素道途 · 增强萨满":"元素道途 · 元素萨满","元素萨满":"元素道途 · 元素萨满","灵卫道途 · 萨满（D&D×WoW 2026）":"灵卫道途 · 增强萨满（本卡改编）","精魂守卫道途（UA 2025）":"灵卫道途 · 增强萨满（本卡改编）","灵卫道途 · 萨满":"灵卫道途 · 增强萨满（本卡改编）","精魂守卫道途":"灵卫道途 · 增强萨满（本卡改编）","灵卫道途 · 增强萨满":"灵卫道途 · 增强萨满（本卡改编）","增强萨满":"灵卫道途 · 增强萨满（本卡改编）"},"武僧":{"醉拳宗（XGE）":"秘酿宗 · 酒仙（本卡改编）","秘酿宗 · 酒仙（D&D×WoW 2026）":"秘酿宗 · 酒仙（本卡改编）","醉拳宗":"秘酿宗 · 酒仙（本卡改编）","秘酿宗 · 酒仙":"秘酿宗 · 酒仙（本卡改编）","酒仙":"秘酿宗 · 酒仙（本卡改编）"}};

function bg3ClassCanonicalSubclass(className,subclass){
 if(typeof className!=='string'||typeof subclass!=='string'||!Object.hasOwn(bg3ClassCanonicalAliases,className))return subclass;
 const rows=bg3ClassCanonicalAliases[className],raw=subclass.trim();
 return Object.hasOwn(rows,raw)?rows[raw]:subclass;
}
function bg3ClassCanonicalLevels(careers){
 if(!careers||typeof careers!=='object')return careers;
 let out=careers;
 for(const [name,row] of Object.entries(careers)){
  const next=bg3ClassCanonicalSubclass(name,row?.子职);
  if(next!==row?.子职){
   if(out===careers)out={...careers};
   out[name]={...row,子职:next};
  }
 }
 return out;
}
function bg3ClassCanonicalActor(actor,rebuildLabel=false){
 if(!actor)return actor;
 const levels=bg3ClassCanonicalLevels(actor.职业等级);
 if(levels===actor.职业等级)return actor;
 return {...actor,职业等级:levels,...(rebuildLabel?{职业与子职:careerSummary(levels)}:{})};
}
function bg3ClassCanonicalState(state){
 if(!state?.主角)return state;
 const main=bg3ClassCanonicalActor(state.主角,true);
 const original=state.同伴档案;
 let companions=original;
 for(const [id,actor] of Object.entries(original??{})){
  const next=bg3ClassCanonicalActor(actor);
  if(next!==actor){
   if(companions===original)companions={...original};
   companions[id]=next;
  }
 }
 return main===state.主角&&companions===original?state:{...state,主角:main,同伴档案:companions};
}


function careerSummary(classes) {
  return Object.entries(classes).map(([name, career]) =>
    name + ' ' + career.等级 + (career.子职 ? '（' + career.子职 + '）' : '')).join(' / ');
}

function partyCanProgress(person) {
  return person.位置 === '在队' || person.位置 === '营地';
}

// Installed as an isolated runtime module by final/xp.mjs. The model requests an award, never sets an amount or writes receipts.
const bg3A4MergeXPObjectives=[{"id":"A3-RES-01","name":"钢铁王座阶段救援","xp":3500,"stage":"夺石","places":["a3_iron_throne","a3_flymm_cargo","a3_grey_harbor"],"aliases":["钢铁王座救援","水牢救援","铁王座囚犯救援"],"proof":[],"sample":"你们护送奥米伦从潜艇平安登岸。","cite":"R2 王座具名撤离；V2 Q17：首次确认真实撤离才计；一次性总体成果, 不按人数。","trigger":{"mode":"prefix","key":"第三幕·结果·王座具名撤离：","value":"已确认"}},{"id":"A3-RES-02","name":"巴尔祭坛人质安全撤离","xp":2500,"stage":"夺石","places":["a3_bhaal_temple"],"aliases":["巴尔祭坛人质撤离","奥林人质营救","救回祭坛人质"],"proof":[],"sample":"你们从巴尔祭坛护送莱埃泽尔平安离开。","cite":"R2 奥林人质获救；V2 Q15/Q19：与是否击败奥林、取石分开。","trigger":{"mode":"prefix","key":"第三幕·结果·奥林人质获救：","value":"已确认"}},{"id":"A3-RES-03","name":"营救弗洛瑞克顾问","xp":2500,"stage":"城郊","places":["a3_wyrm_prison","a3_wyrm","a3_wyrm_crossing"],"aliases":["营救弗洛瑞克","弗洛瑞克撤离飞龙岩","弗洛瑞克监狱脱险"],"proof":["弗洛瑞克","飞龙岩监狱|飞龙岩地牢|飞龙岩牢房","护送.{0,28}(?:安全地带|脱险|平安离开)|救出.{0,18}(?:平安|安置)|安全撤出|平安脱险"],"sample":"你们护送弗洛瑞克顾问离开飞龙岩监狱并抵达安全地带。","cite":"V2 城郊监狱救援2500 / Q10。第一幕火场救援不同目标。","forbid":[[["NPC：弗洛瑞克","第三幕·NPC：弗洛瑞克","第二幕·NPC：弗洛瑞克"],["死","死亡","身亡","阵亡","已死","已死亡","已阵亡","已遇难","遇难","确认死亡","被处决"]]]},{"id":"A3-RIV-02","name":"利文顿难民妥善安置","xp":1500,"stage":"城郊","places":["a3_rivington_refugees","a3_rivington","a3_barn","a3_open_hand"],"aliases":["利文顿难民安置","安置利文顿难民","难民营救济"],"proof":["难民|流民","安置|庇护|收留|开放.{0,8}住所","安全|妥当|住下|落脚|入住|床铺"],"sample":"你们为利文顿难民争取到可用的住所，将他们安置在安全的庇护所。","cite":"V2 城郊可选难民救助1500；09–10难民、生活与阶级空间。"},{"id":"A3-CIR-01","name":"阻止马戏团冒名者伤人","xp":1500,"stage":"城郊","places":["a3_circus"],"aliases":["马戏团冒名者袭击","小丑冒名袭击","马戏团袭击危机"],"proof":["马戏团|卢克蕾提乌斯|冒牌小丑|冒名小丑","冒名者|冒牌|变形怪|袭击者","制伏|击败|挡下|驱离|赶跑|识破.{0,15}(?:阻止|护住|保住)"],"sample":"你们在末日马戏团制伏冒牌小丑，挡下了对观众的袭击。","cite":"V2 Q03/Q04 分离；城郊可选马戏团事件1500，与找齐遗体无关。"},{"id":"A3-ENTRY-01","name":"解除城郊进城危机","xp":4000,"stage":"城郊","places":["a3_rivington_road","a3_wyrm_checkpoint","a3_wyrm_crossing","a3_wyrm","a3_western_beach","a3_wyrm_scaffolding"],"aliases":["解除入城追兵","平息南翼追逃","破除入城追兵"],"proof":["追兵|袭击者|追捕|追杀|伏兵|强行拘押","击退|截住|解除|平息|劝退|说服.{0,18}(?:停止|放弃).{0,6}(?:追捕|追杀|扣押)"],"sample":"你们在飞龙关桥区击退拦截的追兵，解除了进城队伍面临的追捕。","cite":"V2 城郊危机4000；非无追兵直接通过或飞越。亦可交涉/非战斗达成等价结果。"},{"id":"A3-BASE-01","name":"建立安全城内据点","xp":3000,"stage":"城郊","places":["a3_elfsong","a3_lower_market","a3_danthelon","a3_upper","a3_patriar_street"],"aliases":["建立城内行动据点","可靠城内行动据点","稳定城内接应点"],"proof":["行动据点|接应处|接应点|安全据点","建成|建立|稳住|落实|备妥|已经用作","交接|安全|联络|可靠|接应"],"sample":"你们在精灵之歌落实了安全行动据点和可靠联络，让队伍能够稳定接应。","cite":"V2 城郊据点3000；旧稿3下城酒馆、09–10城市互动；仅租床、抵达不给。"},{"id":"A3-INTEL-01","name":"核实飞龙岩敌方军令部署","xp":3000,"stage":"城郊","places":["a3_wyrm","a3_wyrm_prison","a3_wyrm_crossing"],"aliases":["飞龙岩军令部署","飞龙岩要塞敌军部署","查实飞龙岩军令"],"proof":["飞龙岩|焰拳|钢铁卫士","军令|调兵|哨位|守军换防|兵力部署","查实|查清|核实|查明|掌握了|证实"],"sample":"你们在飞龙岩核实了军令原件，查明了守军换防与钢铁卫士兵力部署。","cite":"V2 城郊军情3000；飞龙岩军事行政，区别上城区政治审批与联络。"},{"id":"A3-GOV-01","name":"查实戈塔什权力与授权来源","xp":5000,"stage":"两城","places":["a3_council","a3_ducal_office","a3_council_forecourt","a3_watch_citadel"],"aliases":["戈塔什权力来源","戈塔什授权来源","戈塔什政治许可来源"],"proof":["戈塔什","授权来源|议会授权|权力来源|伪造军权|控制命令|胁迫议员|权力交易","查实|查明|证实|查清|拿到.{0,25}证据|取得.{0,25}证据"],"sample":"你们查实了戈塔什获取议会授权的权力交易，并取得足以公开作证的记录。","cite":"V2 5000 权力来源／直接接触；11 档案、政治查证。参礼、缺席、裸结盟均不给。"},{"id":"A3-CULT-01","name":"坐实巴尔教团对城市的渗透方式","xp":2000,"stage":"两城","places":["a3_bloomridge","a3_wine_festival","a3_patriar_street","a3_facemakers","a3_murder_tribunal","a3_under_city"],"aliases":["教团渗透城市证据","巴尔教团渗透方式","巴尔教团渗透证据"],"proof":["巴尔教团|奥林","渗透|冒名|伪装|假身份","查实|查明|证实|查清|截获.{0,16}(?:指令|信件)|破译.{0,12}(?:指令|名单)"],"sample":"你们查实了巴尔教团借伪装渗透城市的方式，截获了同谋的行动指令。","cite":"V2 两城5000预算余量，和既有追凶3000分开；单纯击败多洛尔或看到名单不给。"},{"id":"A3-DEF-01","name":"建立实际可用的街区替代防线","xp":2000,"stage":"两城","places":["a3_watch_citadel","a3_wall_walk","a3_artisan_gate","a3_hall_of_wonders","a3_lower_market","a3_foundry"],"aliases":["替代防务已生效","街区替代防线","接管实际安全疏散通道"],"proof":["守望者|焰拳|工匠|贡德人|街区","替代防线|疏散通道|安全撤离通道|接管防务","实际接管|接管了|打通了|已疏通|已经启用|已经开始护送|已派人护送|守住"],"sample":"你们和守望者打通了街区疏散通道，守望者已经开始护送市民。","cite":"V2 两城防务5000中独立2000，已有铸造厂3000，停机本身不发这笔。09–11城市防务。"},{"id":"A3-TOW-01","name":"解决拉玛吉斯高塔的囚禁威胁","xp":3000,"stage":"终局前","places":["a3_sundries","a3_ramazith"],"aliases":["高塔囚禁艾琳","拉玛吉斯高塔囚禁威胁","阻止洛若坎奴役艾琳"],"proof":["洛若坎|洛罗坎","艾琳|不死之身|囚禁","阻止|击败|制伏|劝退|劝服.{0,18}(?:放弃|撤销)|瓦解"],"sample":"你们在拉玛吉斯高塔制伏洛若坎，阻止了他囚禁艾琳的仪式。","cite":"V2 Q24 高塔的可选危机3000；投影已有艾琳事实、只到访不发。","forbid":[[["第二幕·艾琳命运","NPC：艾琳","第三幕·NPC：艾琳"],["死","死亡","身亡","阵亡","已死","已死亡","已阵亡","已遇难","遇难","确认死亡","被处决","被杀","已被杀"]]]},{"id":"A3-LIFT-01","name":"恢复旧运货梯运行","xp":2000,"stage":"夺石","places":["a3_old_freight_lift","a3_hall_of_wonders","a3_manor_lane"],"aliases":["恢复旧运货梯","修复旧运货梯","旧运货梯运转"],"proof":["旧运货梯|旧货梯","修复|修好|恢复|接通|重新启动","能够运转|恢复运转|正常运转|成功运行|实际载人"],"sample":"你们修复了旧运货梯，它已经恢复运转。","cite":"V2 深入额外工匠升降台2000；09 条目十。知道路线或借路不给。"},{"id":"A3-HMR-01","name":"实际取得俄耳甫斯之锤","xp":4000,"stage":"终局前","places":["a3_house_of_hope","a3_sharess","a3_devils_fee"],"aliases":["实际取得俄耳甫斯之锤","夺取俄耳甫斯之锤","俄耳甫斯之锤到手"],"proof":[],"sample":"你们夺取并牢牢握住了俄耳甫斯之锤。","cite":"V2 终局手段4000池目前唯一已有权威状态的锤。希望营救仍是独立事实；两类奖励共用固定4000池，按先付金额补差。","trigger":{"mode":"exact","key":"第三幕·结果·锤已取得","value":"已确认"},"includesPaid":["A3-HOPE-01"]},{"id":"A3-BREACH-01","name":"解除神殿入口阻击","xp":4000,"stage":"夺石","places":["a3_undercity_ruins","a3_bhaal_temple"],"aliases":["解除神殿入口阻击","巴尔神殿入口伏击","法斯莱尔入口阻击","远视射手封锁"],"proof":["神殿前路|神殿入口|地下城遗迹|远视射手|法斯莱尔","阻击|伏击|射手封锁","击溃|击退|化解|解除|摆脱.{0,12}(?:阻击|追兵)|绕过.{0,12}(?:伏击|阻击).{0,16}(?:站稳脚跟|稳住通路|已经甩掉)"],"sample":"你们在地下城遗迹击退了神殿入口的远视射手，解除了这处阻击。","cite":"V2 夺石前核心防线 4,000 / Helium Q-A3-19 神殿入口阻击。与裁判所、会面、奥林取石不同目标；只到地图不计。"},{"id":"A3-DOCK-01","name":"打通变体池出发航线","xp":4000,"stage":"终局前","places":["a3_undercity_ruins","a3_morphic_pool_approach"],"aliases":["打通变体池出发航线","变体池出发航线","打通变体池航道","摆渡至变体池准备"],"proof":["变体池|变身池","船只|舟船|摆渡船|渡船|船桨|航道|航线","打通.{0,10}(?:航道|航线)|验明.{0,10}(?:航道|航线)|(?:打通|验明|清理).{0,12}(?:航道|航线)|已经能够通航","备妥.{0,10}(?:渡船|船只|舟船|船桨)|(?:渡船|船只|舟船).{0,12}整备完毕"],"needs":[["第三幕·主线阶段","终局前夕"],["第三幕·结果·奥林耐色石","已确认"],["第三幕·结果·戈塔什耐色石","已确认"]],"sample":"你们验明了驶往变体池的安全航线，并备妥了渡船，船仍系在这边的码头。","cite":"V2 终局前控制三石＋可用出发路线 4,000／Neon稿8船坞整备。三石已齐且查实可用航道，单纯抵达船坞、拿石头、登船离岸都不给。"},{"id":"A3-ARCH-01","name":"核验卡苏斯编年史","xp":2000,"stage":"终局前","places":["a3_sundries","a3_ramazith"],"aliases":["核验卡苏斯编年史","取得卡苏斯编年史","核验卡尔萨斯编年史"],"proof":["(?:卡苏斯|卡尔萨斯)(?:编年史|年鉴)","取出|取得|找回|找到|翻阅|查阅","核验|辨认|确认|查实|查明","耐色瑞尔|王冠|卡苏斯|卡尔萨斯"],"sample":"你们从巫术杂货店的秘藏中取出卡苏斯编年史，核验了书中关于王冠的一页。","cite":"Helium Q-A3-24 高塔金库的独立研究成果，V2 终局前情报预算的 2,000 子目标；不剧透星界代价，不重复高塔囚禁身分结局。"},{"id":"A3-POST-01","name":"归还剑湾信使遗失急件","xp":1000,"stage":"城郊","places":["a3_couriers"],"aliases":["归还剑湾信使遗失急件","归还剑湾信使邮件","利文顿邮局寻回急件"],"proof":["剑湾信使|利文顿邮局|丹佐","急件|遗失信件|失窃信件|走失邮件","归还|交还|送还|交回"],"sample":"你们把找回的遗失信件交还给剑湾信使的邮局职员。","cite":"Helium Q-A3-06 / Neon最终原文2b恢复邮局失件。V2 信件与风车2000总项取独立信件1000，不因询问或报童消息给经验。"}];
const bg3A4MergeXP=(function a4MergeXPModule(rows,{at,inherited=[]}){
 const catalog=rows.map(r=>({...r,specs:[{places:r.primaryPlaces??r.places,proof:r.proof??[]},...(r.alternatives??[])].map(t=>({...t,proof:t.proof.map(p=>new RegExp(p,'u'))}))}));
 const byKey=new Map(catalog.filter(r=>!r.trigger).map(r=>[r.id,r]));
 const finalIDs=new Set(["A3-BREACH-01","A3-DOCK-01","A3-ARCH-01","A3-POST-01"]);
 const unresolved=/(?:尚未|未能|尚待|没能|没有成功|不曾|仍未|试图|尝试|打算|准备|如果|假如|倘若|设想|据说|听说|传闻|转述|只要|可能|也许|差点|险些|未果|落空|先前|上次|往日|回忆|失败|决定(?:要|去)|计划(?:将|要|去)|[？?])/u;
 const actor=/(?:^|^[^，,；;]{0,8}[，,])(?:你们?|队伍|主角|一行人|小队|全队)(?!的)/u;
 const passive=/(?:目睹|看见|听见|看着|旁观|望着).{0,14}(?:别人|其他人|旁人|他|她|守卫|卫兵|士兵|地精|商人|难民)/u;
 const noOutcome=/(?:没有|并未|并没|未曾|并不|不能|无法|没有能力)(?:任何|成功|能|敢|真的)?(?:取得|取回|查实|查清|侦破|查明|守住|说服|修好|保护|击败|达成|帮助|重建|解救|救出|救回|护送|解决|找到|完成|安置|撤到|获救|解除|停机|揭发|确认|截获|打开|闯过|建立)/u;
 const governed=s=>s?.世界与场景?.章节==='第三幕'&&s?.任务与剧情标记?.关键抉择?.['第二幕·交接']==='已完成'&&s?.任务与剧情标记?.关键抉择?.['第二幕·主线阶段']==='第三幕已接续';
 const normal=s=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]/gu,'');
 const role=(line,state)=>{const name=state.主角?.姓名?.trim();return actor.test(line)||(name&&line.startsWith(name)&&line.at(name.length)!=='的')};
 function settle(s,b,events,reply,verify,paid){
  if(!governed(s)||!governed(b))return [];
  const to=at(s?.世界与场景),from=at(b?.世界与场景);
  const flags=s.任务与剧情标记?.关键抉择??{};
  const confirmed=new Set(), awarded=[];
  const prior=b.任务与剧情标记?.关键抉择??{}, oldPaid=b.战役经验?.收据??{};
  for(const inheritedRow of inherited){
   if(Object.hasOwn(oldPaid,inheritedRow.id)||!Object.hasOwn(paid,inheritedRow.id))continue;
   const keys=[inheritedRow.flag,...(inheritedRow.alternates??[])].filter(k=>flags[k]===inheritedRow.value&&prior[k]!==inheritedRow.value);
   for(const e of events??[]){
    if(!['第三幕结果','第三幕线索'].includes(e?.类型)||!keys.some(k=>k.endsWith('·'+e.事项)))continue;
    const q=verify(reply,e.依据);if(q)confirmed.add(normal(q));
   }
  }
  const deniedRow=row=>(row.forbid??[]).some(([names,values])=>names.some(k=>values.includes(flags[k])||values.includes(prior[k])));
  const needsOK=row=>(row.needs??[]).every(([k,v])=>flags[k]===v)&&!deniedRow(row);
  function book(row){
   const idSet=new Set([...(row.includesPaid??[]),...(row.includesSameTurn??[]).filter(k=>!Object.hasOwn(oldPaid,k))]);
   const matched=[...idSet].flatMap(k=>Object.hasOwn(paid,k)?[paid[k].经验]:[]);
   const room=Math.max(0,row.xp-matched.reduce((d,x)=>d+x,0));
   paid[row.id]={经验:room,结算:row.name};awarded.push(row.id);
  }
  const present=(obj,t)=>t.mode==='exact'?obj[t.key]===t.value:Object.entries(obj).some(([k,v])=>k.startsWith(t.key)&&k.length>t.key.length&&v===t.value);
  for(const row of catalog.filter(x=>x.trigger)){
   if(!Object.hasOwn(paid,row.id)&&needsOK(row)&&row.places.includes(to)&&row.places.includes(from)&&present(flags,row.trigger)&&!present(prior,row.trigger))book(row);
  }
  for(const e of (Array.isArray(events)?events:[]).filter(e=>e?.类型==='经验结算'&&byKey.has(e.事项)).slice(0,8)){
   const row=byKey.get(e.事项);
   if(finalIDs.has(row.id) && (/^(?:终局已启程|变体池已进入|变体池内|战时上城区|最终决战|终战已开始|终局进行中|战役结束)$/u.test(prior["第三幕·主线阶段"]??"") || /^(?:终局已启程|变体池已进入|变体池内|战时上城区|最终决战|终战已开始|终局进行中|战役结束)$/u.test(flags["第三幕·主线阶段"]??"") || /决定(?:把|将|先|再|要|去)|只是(?:商议|问起|打听)|考虑(?:把|将|先|去)|承诺.{0,12}(?:交还|归还|护送|解除)|谎称|声称|假装|伪造/u.test(e.依据??"") || reply.split(/[。！？；;\n]/u).some(line=>!unresolved.test(line)&&!/(?:尚未|还未|未曾|没|不会|不急|不准备|之前|以前|前夕|切勿|不得|不打算|只到)/u.test(line)&&/(?:登船(?:后|就|并)?(?:启程|驶离|离岸|离开码头)|(?:乘船|划船).{0,14}(?:启程|驶向|驶入|驶出|离岸)|船(?:已经|正式|缓缓)?(?:驶离|离岸)|(?:进入|抵达|踏入)变(?:体|身)池(?!前路|入口|船坞|方向)|(?:踏入|抵达)战时上城区)/u.test(line))))continue;
   const needed=needsOK(row);
   if(!needed||Object.hasOwn(paid,row.id)||typeof e.依据!=='string'||e.依据.length>160)continue;
   const line=verify(reply,e.依据);
   if(!line||unresolved.test(line)||noOutcome.test(line)||passive.test(line)||(!row.allowParsedExternal&&!role(line,b)))continue;
   // Require the excerpt itself, not a separate description, to show both the subject
   // and result at one registered scene. A durable accepted quest fact can be required.
   const p=normal(line);
   if(confirmed.has(p)||!row.specs.some(t=>t.places.includes(to)&&t.places.includes(from)&&t.proof.every(k=>k.test(e.依据))))continue;
   book(row);confirmed.add(p);
  }
  return awarded;
 }
 function prompt(state){
  if(!governed(state))return '';
  const now=at(state.世界与场景),l=state.战役经验?.收据??{},f=state.任务与剧情标记?.关键抉择??{};
  const can=catalog.filter(x=>!x.trigger&&x.places.includes(now)&&!Object.hasOwn(l,x.id)&&(x.needs??[]).every(([k,v])=>f[k]===v));
  if(!can.length)return '';
  return '【第三幕固定目标】以下是本地点可结算的真实成果，不是强制剧情或待办。只有同轮旁白已解决时才请求 {"类型":"经验结算","事项":"目录ID","依据":"含对象及实际结果的肯定旁白原句"}；探索、交涉、潜入和战斗达到同一结果，同号只计一次，不改经验字段。不再叠报自由冒险：'+can.map(x=>x.id+' '+x.name).join('；');
 }
 return {settle,prompt};
})(bg3A4MergeXPObjectives,{at:s=>act1PlaceId(s),inherited:[{"id":"A3-RIV-01","name":"神殿凶器调查","xp":1500,"flag":"第三幕·首区·神殿凶器","value":"已确认","aliases":["神殿洞穴凶器","神殿凶器","沾血的匕首","带血的匕首"]},{"id":"A3-TOY-01","name":"阻止烟花玩具供货","xp":1500,"flag":"第三幕·结果·烟花供货已阻止","value":"已确认","aliases":["阻止爆炸玩具供货","截断烟花供货","阻止烟花玩具供货","捣毁爆炸玩具供应链"],"alternates":[]},{"id":"A3-GUILD-01","name":"地下公会冲突收束","xp":2000,"flag":"第三幕·结果·公会冲突收束","value":"已确认","aliases":["公会冲突收束","公会与石头领主","地下公会危机"],"alternates":[]},{"id":"A3-MUR-01","name":"下城追凶收束","xp":3000,"flag":"第三幕·结果·下城追凶收束","value":"已确认","aliases":["破解下城谋杀案","下城谋杀调查","击败多洛尔","杀死多洛尔","下城追凶"],"alternates":[]},{"id":"A3-MUR-02","name":"裁判所收束","xp":2000,"flag":"第三幕·结果·裁判所收束","value":"已确认","aliases":["谋杀裁判所","裁判所收束"],"alternates":[]},{"id":"A3-ORIN-01","name":"奥林争端与耐色石","xp":7000,"flag":"第三幕·结果·奥林耐色石","value":"已确认","aliases":["奥林耐色石","奥林的耐色石","取得奥林的石头","夺取奥林的石头","奥林争端"],"alternates":[]},{"id":"A3-GOR-01","name":"戈塔什争端与耐色石","xp":7000,"flag":"第三幕·结果·戈塔什耐色石","value":"已确认","aliases":["戈塔什耐色石","戈塔什的耐色石","获得戈塔什的石头","夺取戈塔什的石头"],"alternates":[]},{"id":"A3-FOUNDRY-01","name":"铸造厂停机／摧毁","xp":3000,"flag":"第三幕·结果·铸造厂停机","value":"已确认","aliases":["铸造厂停机","钢铁卫士铸造厂","钢铁卫士铸造厂关闭","让铸造厂停机","摧毁铸造厂"],"alternates":["第三幕·结果·铸造厂摧毁"]},{"id":"A3-HOPE-01","name":"希望获救","xp":3000,"flag":"第三幕·结果·希望获救","value":"已确认","aliases":["解救希望","救回希望","救出希望","希望获救","希望之邸营救"],"alternates":[]},{"id":"A3-ANSUR-01","name":"安苏终战","xp":3000,"flag":"第三幕·结果·安苏终战","value":"已确认","aliases":["安苏终战","击败安苏","战胜安苏","安苏之战"],"alternates":[]},{"id":"A3-SHAR-01","name":"哀伤之邸收束","xp":3000,"flag":"第三幕·结果·哀伤之邸收束","value":"已确认","aliases":["哀伤之邸收束","哀伤之邸决战","悲伤之邸决战","救出影心父母"],"alternates":[]},{"id":"A3-CAZ-01","name":"飞升仪式收束","xp":3000,"flag":"第三幕·结果·仪式中止","value":"已确认","aliases":["阻止飞升","阻止卡扎多尔飞升","飞升仪式","阿斯代伦飞升","卡扎多尔的仪式"],"alternates":["第三幕·结果·飞升完成"]}]});
const bg3A4Experience=(function a4XPSettlement(fixedRows,cap,tiers) {
  const FREE='A3-FREE:';
  const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]/gu,'');
  const isA3=s=>s?.世界与场景?.章节==='第三幕'&&s?.任务与剧情标记?.关键抉择?.['第二幕·交接']==='已完成'&&s?.任务与剧情标记?.关键抉择?.['第二幕·主线阶段']==='第三幕已接续';
  const prior=s=>s?.任务与剧情标记?.关键抉择??{};
  const receiptsFrom=s=>s?.战役经验?.收据??{};
  const used=receipts=>Object.entries(receipts).filter(([id])=>id.startsWith(FREE))
    .reduce((sum,[,item])=>sum+(Number.isSafeInteger(item?.经验)&&item.经验>=0?item.经验:0),0);
  const safeTarget=/^[\p{L}\p{N}\p{M}·・ \-'’（）()]{2,56}$/u;
  const validOverlap=/^A[123]-[A-Z]+-\d{2}B?$/u;
  const result=/(?:扑灭|熄灭|平息|解决|救出|救回|救下|解救|脱险|送回|护送.{0,18}安全|归还|交还|交付|挽回|化解|阻止|拆除|拆掉|关闭|修复|修好|查明|查清|侦破|查实|揭穿|揭露|找到.{0,16}(?:失物|失踪者|证据)|说服|劝退|解除|瓦解|击退|击败|制服|达成.{0,16}(?:协议|协定|停火|和解)|完成.{0,16}(?:护送|调查|修理|移交|疏散|撤离|委托|救援))/u;
  const notResult=/(?:如果|假如|倘若|若能|假设|设想|在讨论|讨论如何|传闻|据说|听说|打算|计划|准备|尝试|试图|决定(?:要)?(?:扑灭|完成|解决|救出|修复)|希望(?:能|可以|尽快|将来)|想要|差点|险些|尚未|并未|未能|失败|未果|落空|原本|回忆|先前|上次|早已|没有(?:解决|完成|查明|查清|救出|救回|查实|说服|修复|阻止|交付|扑灭))/u;
  const witnessOnly=/(?:旁观|袖手旁观|望着|看着|目睹|听见|听到|见证).{0,14}(?:别人|他人|他|她|守卫|警卫|卫兵|商人|路人|侍者|仆人|佣兵|侏儒)/u;
  const startsParty=/^(?:(?:最终|随后|于是|这时|片刻后|在场|当下)[，、,\s]*)?(?:你们?|一行人|全队|队伍|小队|主角)(?!的)/u;
  const byFixed=[...fixedRows,...bg3A4MergeXPObjectives].map(d=>[d.id,[d.name,...d.aliases].map(normalize).filter(s=>s.length>1)]);
  // One canonical objective receipt, existing save ledger only. No extra quest, timer, or memory.
  function settle(state,before,events,reply,verify,paid,{failed=false,assistantFloor=true,places}={}){
    if(failed||!assistantFloor||bg3Endgame.locked(before)||bg3Endgame.locked(state)||!isA3(before)||!isA3(state)||typeof reply!=='string'||!reply.trim()||
        ![...(places??[])].some(v=>/^a3_[a-z_0-9]+$/u.test(v??'')))return [];
    const paidNow=[];
    const oldFlags=prior(before), nowFlags=prior(state);
    for(const row of fixedRows){
      const flags=[row.flag,...(row.alternates??[])];
      if(Object.hasOwn(paid,row.id)||!flags.some(k=>nowFlags[k]===row.value)||flags.some(k=>oldFlags[k]===row.value)||
        !(row.needs??[]).every(([k,v])=>nowFlags[k]===v))continue;
      const authoredAmount=row.id==='A3-HOPE-01' ? Math.min(row.xp,Math.max(0,4000-(paid['A3-HMR-01']?.经验??0))) : row.xp;
      paid[row.id]={经验:authoredAmount,结算:row.name};paidNow.push(row.id);
    }
    paidNow.push(...bg3A4MergeXP.settle(state,before,events,reply,verify,paid));
    let remaining=Math.max(0,cap-used(paid));
    const provenThisTurn=new Set();
    for(const ev of (Array.isArray(events)?events:[]).filter(e=>e?.类型==='自由冒险经验').slice(0,8)){
      if(!remaining)break;
      if(!tiers.includes(ev.档位)||ev.档位===0||typeof ev.目标!=='string'||!safeTarget.test(ev.目标.trim())||
          typeof ev.依据!=='string'||ev.依据.length>160)continue;
      const t=normalize(ev.目标);
      if(t.length<2||t.length>56)continue;
      const id=FREE+t;
      if(Object.hasOwn(paid,id))continue;
      const overlap=ev.重叠??[];
      if(!Array.isArray(overlap)||overlap.length>8||overlap.some(k=>typeof k!=='string'||!validOverlap.test(k)||
          !Object.hasOwn(paid,k)||!Number.isSafeInteger(paid[k]?.经验)||paid[k].经验<0))continue;
      const line=verify(reply,ev.依据);
      if(!line||notResult.test(line)||witnessOnly.test(line)||!result.test(ev.依据))continue;
      const actor=before.主角?.姓名?.trim();
      if(!startsParty.test(line)&&!(actor&&line.startsWith(actor)&&line.at(actor.length)!=='的'))continue;
      const proof=normalize(line);
      if(!normalize(ev.依据).includes(t)||byFixed.some(([,aliases])=>aliases.some(k=>t.includes(k)))||provenThisTurn.has(proof))continue;
      const automaticOverlap=byFixed.filter(([,aliases])=>aliases.some(k=>proof.includes(k))).map(([key])=>key);
      // When evidence contains a known fixed component, settle it first. Do not
      // allow a renamed claim today and a full fixed award on a later floor.
      if(automaticOverlap.some(key=>!Object.hasOwn(paid,key)))continue;
      provenThisTurn.add(proof);
      const counted=[...new Set([...overlap,...automaticOverlap])].reduce((a,k)=>a+paid[k].经验,0);
      const xp=Math.min(remaining,Math.max(0,ev.档位-counted));
      // Keep zero-value receipt when an otherwise eligible aggregate is already fully paid:
      // a later change of suggested tier or repeat delivery cannot produce extra XP.
      paid[id]={经验:xp,结算:ev.目标.trim()};paidNow.push(id);remaining-=xp;
    }
    return paidNow;
  }
  function prompt(state){
    if(!isA3(state))return '';
    const receipts=receiptsFrom(state);
    const left=Math.max(0,cap-used(receipts));
    if(!left)return '【第三幕自由冒险】7,000 XP 共用额度已用完。本章仍可自由行动，正常获得有根据的金钱、物品、情报或剧情回报。不要提交自由冒险 XP。';
    const recent=Object.entries(receipts).filter(([id,item])=>id.startsWith(FREE)&&safeTarget.test(String(item?.结算??''))).slice(-6).map(([,item])=>item.结算);
    return '【第三幕自由冒险】全章剩余 '+left+'／7,000 XP。普通日常、闲聊、接委托、仅通行、重复行为＝0，不申报。解决有实际影响的小事250；有阻碍的完整目标500；复杂调查、救援或交涉1000；重大地区性成果1500。只在本轮实际解决后向 /冒险事件 追加 {"类型":"自由冒险经验","目标":"正文使用的稳定独立目标名","档位":500,"依据":"含同一目标名和当场解决动作的肯定旁白原句"}。同一目标在所有做法、重述及交付中只用同一名称；不能把固定任务成果另报。存在此前或同期已发的战斗／探索等组成奖励时，用“重叠”数组列出实际结算过或本轮固定结算的事件ID，只补差额。不要直接修改经验。'
      +(recent.length?' 最近已结算的自由目标：'+recent.map(s=>'「'+s+'」').join('、')+'。':'');
  }
  return {settle,prompt};
})([{"id":"A3-RIV-01","name":"神殿凶器调查","xp":1500,"flag":"第三幕·首区·神殿凶器","value":"已确认","aliases":["神殿洞穴凶器","神殿凶器","沾血的匕首","带血的匕首"]},{"id":"A3-TOY-01","name":"阻止烟花玩具供货","xp":1500,"flag":"第三幕·结果·烟花供货已阻止","value":"已确认","aliases":["阻止爆炸玩具供货","截断烟花供货","阻止烟花玩具供货","捣毁爆炸玩具供应链"],"alternates":[]},{"id":"A3-GUILD-01","name":"地下公会冲突收束","xp":2000,"flag":"第三幕·结果·公会冲突收束","value":"已确认","aliases":["公会冲突收束","公会与石头领主","地下公会危机"],"alternates":[]},{"id":"A3-MUR-01","name":"下城追凶收束","xp":3000,"flag":"第三幕·结果·下城追凶收束","value":"已确认","aliases":["破解下城谋杀案","下城谋杀调查","击败多洛尔","杀死多洛尔","下城追凶"],"alternates":[]},{"id":"A3-MUR-02","name":"裁判所收束","xp":2000,"flag":"第三幕·结果·裁判所收束","value":"已确认","aliases":["谋杀裁判所","裁判所收束"],"alternates":[]},{"id":"A3-ORIN-01","name":"奥林争端与耐色石","xp":7000,"flag":"第三幕·结果·奥林耐色石","value":"已确认","aliases":["奥林耐色石","奥林的耐色石","取得奥林的石头","夺取奥林的石头","奥林争端"],"alternates":[]},{"id":"A3-GOR-01","name":"戈塔什争端与耐色石","xp":7000,"flag":"第三幕·结果·戈塔什耐色石","value":"已确认","aliases":["戈塔什耐色石","戈塔什的耐色石","获得戈塔什的石头","夺取戈塔什的石头"],"alternates":[]},{"id":"A3-FOUNDRY-01","name":"铸造厂停机／摧毁","xp":3000,"flag":"第三幕·结果·铸造厂停机","value":"已确认","aliases":["铸造厂停机","钢铁卫士铸造厂","钢铁卫士铸造厂关闭","让铸造厂停机","摧毁铸造厂"],"alternates":["第三幕·结果·铸造厂摧毁"]},{"id":"A3-HOPE-01","name":"希望获救","xp":3000,"flag":"第三幕·结果·希望获救","value":"已确认","aliases":["解救希望","救回希望","救出希望","希望获救","希望之邸营救"],"alternates":[]},{"id":"A3-ANSUR-01","name":"安苏终战","xp":3000,"flag":"第三幕·结果·安苏终战","value":"已确认","aliases":["安苏终战","击败安苏","战胜安苏","安苏之战"],"alternates":[]},{"id":"A3-SHAR-01","name":"哀伤之邸收束","xp":3000,"flag":"第三幕·结果·哀伤之邸收束","value":"已确认","aliases":["哀伤之邸收束","哀伤之邸决战","悲伤之邸决战","救出影心父母"],"alternates":[]},{"id":"A3-CAZ-01","name":"飞升仪式收束","xp":3000,"flag":"第三幕·结果·仪式中止","value":"已确认","aliases":["阻止飞升","阻止卡扎多尔飞升","飞升仪式","阿斯代伦飞升","卡扎多尔的仪式"],"alternates":["第三幕·结果·飞升完成"]}],7000,[0,250,500,1000,1500]);
function bg3CampaignModule(config) {
 const index=Object.fromEntries(config.events.map(e=>[e.id,e]));
 const exact=x=>typeof x==='string'&&Object.hasOwn(index,x);
 const allowedResolve=/(?:逃离|脱险|结识|唤醒|击退|击败|击晕|战胜|击杀|逼退|身亡|死去|被杀|说服|劝离|归还|投降|投诚|救下|解救|救出|救回|答对|通过|查清|化解|解除|抵达|踏入|进入|完成|取得|夺下|得到|获准|找到|拿到|打开|启程|接通|解决|关闭|[自处]毁|打通|成功|离开|放行|放走|撤出|护住|击溃|崩塌|坍塌|逃出|汇合|躲过|炸开|接受|归队|释放|放弃|交出|交付|绑走|掳走|解开|获释|修复|终结|退去|退下|接管|查明|加入|离场|靠岸|焚毁|封印|揭穿)/u;
 const notActual=/(?:只是|差点|几乎|准备|计划|若[能可]|只要|如果|据说|传闻|尚未|未能|试图|打算|即将|可以|没有(?:抵达|完成|通过|击败|取得|救出|释放|交付)|不能(?:抵达|完成|通过|击败|取得|救出|释放|交付))/u;
  const successVerb=/(?:解救|救出|救回|救下|放走|释放|获释|击败|击晕|击退|击杀|说服|劝服|劝降|劝离|威吓|退去|退下|投降|倒下|交给|交出|交付|送回|交还|摧毁|自毁|归还|解开|取得|夺得|通过|破解|揭穿|揭露|接通|护住|清剿|解决|完成|溃散|被俘|离开|撤离|现身|唤醒|激活)/u;
 const novelExplore=new Set(['A1-PRO-01','A1-BCH-01','A1-GRV-02','A1-GOB-01','A1-UD-01','A1-GRY-01','A1-PAT-01','A1-END-01','A2-ENT-01','A2-INN-01','A2-RTH-01','A2-RTH-05','A2-MNR-01','A2-COL-01','A2-END-01']);
 const specific={
  'A1-BCH-02':/(?:招募|归队|加入了?(?:小队|队伍|旅队|队列)|同行|入队)/u,
  'A1-GRV-05':/(?:护送|救出|解救|(?:逃出|走出|离开|撤出).{0,8}林地)/u,
  'A1-VIL-02':/(?:救下|救出|救回|解救|解开.{0,8}(?:绳索|捆绳|绑带)|(?:获救|获释|脱险))/u,
  'A2-ENT-01':/(?:随|跟随|跟着|带着|护送).{0,30}(?:终焉光芒|月出(?:之塔|塔)?|旅店)|(?:击退|击败|躲过|绕开|甩开).{0,10}(?:暗影怪物|暗影怪|暗影伏击|阴影伏击)|(?:竖琴手|卡尔尼斯|卡尼斯).{0,18}(?:引路|带路|接应|护送|带领)/u,
  'A1-PRO-02':/(?:迫降|坠毁|应答器.{0,12}(?:接通|启动)|(?:接通|启动).{0,12}应答器)/u,
  'A1-CRY-02':/(?:唤醒|离开石棺|坐起|从石棺.{0,4}(?:起身|走出))/u,
  'A1-GOB-05':/(?:庆功|举杯|宴席|庆祝)/u,
  'A1-GOB-06':/(?:击溃|杀光|屠灭|攻陷|屠杀.{0,8}(?:完成|得手)|失守)/u,
  'A2-ENT-02':/(?:点亮|骗得|夺下|捡起|拿到|取得|接过|交给|获得|释放.{0,8}多莉)/u,
  'A2-INN-02':/(?:保住|守住|护住|击败.{0,12}马库斯|马库斯.{0,12}(?:被杀|阵亡|败退))/u,
  'A2-INN-03':/(?:掳走|掳去|屏障.{0,8}(?:崩塌|失守)|陷落)/u,
  'A2-MNR-02':/(?:救出|获救|逃出|离开月出|撤离|小船逃离)/u,
  'A2-MNR-03':/(?:救出|获救|逃出|离开月出|撤离|小船逃离)/u,
  'A2-SHF-01':/(?:击败|斩杀|死亡|倒下|击杀|灰飞烟灭|被毁)/u,
 };
 const relevantFlags={
  'A2-SHF-02':(old,next)=>flag(next,'第二幕·艾琳命运')==='获释'&&flag(old,'第二幕·艾琳命运')!=='获释',
  'A2-SHF-03':(old,next)=>['被杀','交出'].includes(flag(next,'第二幕·艾琳命运'))&&flag(old,'第二幕·艾琳命运')!==flag(next,'第二幕·艾琳命运'),
  'A2-AST-02':(old,next)=>flag(next,'第二幕·主线阶段')==='屋顶已破'&&flag(old,'第二幕·主线阶段')!=='屋顶已破',
  'A2-COL-02':(old,next)=>Boolean(flag(next,'第二幕·凯瑟里克人形'))&&flag(old,'第二幕·凯瑟里克人形')!==flag(next,'第二幕·凯瑟里克人形'),
  'A1-END-01':(old,next)=>old?.世界与场景?.章节==='第一幕'&&next?.世界与场景?.章节==='第二幕',
  'A2-COL-03':(old,next)=>flag(next,'第二幕·米尔寇结局')==='使徒已败'&&flag(old,'第二幕·米尔寇结局')!==flag(next,'第二幕·米尔寇结局'),
  'A2-END-01':(old,next)=>flag(next,'第二幕·交接')==='已完成'&&flag(old,'第二幕·交接')!=='已完成',
 };
 function flag(state,key){return state?.任务与剧情标记?.关键抉择?.[key];}
 function getActorXp(a){return a?.经验&&Number.isSafeInteger(a.经验.当前经验)?a.经验:baseExperience();}
 function normalizeActor(actor,rules,amount=0,legacy=pseudoLegacy(actor,rules)){
  const old=getActorXp(actor), limit=growthLevelLimit(rules);
  const effective=actor.等级+Math.max(0,Math.min(old.可用升级,limit-actor.等级));
  const next=xpThreshold(effective,rules), prev=old.升级所需经验;
  const r=legacy&&Number.isSafeInteger(prev)&&prev>0&&next>0 ? Math.floor(Math.min(old.当前经验,prev-1)*next/prev) : old.当前经验;
  const bounds=effective<limit?limit:effective;
  const room=bounds>effective?(rules.xpTable[limit-1].totalXp-rules.xpTable[effective-1].totalXp):0;
  return settleExperience({...actor,经验:{...old,升级所需经验:next,当前经验:Math.max(0,Math.min(room,r+amount))}},rules);
 }
 function pseudoLegacy(actor,rules){
  const old=getActorXp(actor), rank=actor.等级+old.可用升级;
  return old.升级所需经验!==xpThreshold(rank,rules)&&old.升级所需经验===config.legacy[rank-1]?.nextXp;
 }
 const value=id=>index[id]?.xp??0;
 const defendCap=['A1-GOB-02','A1-GOB-03','A1-GOB-04','A1-GOB-05'].reduce((sum,id)=>sum+value(id),0);
 const limits={grove:defendCap,myconid:value('A1-UD-02'),karlach:value('A1-RSN-01'),
  inn:Math.max(value('A2-INN-02'),value('A2-INN-03')),aylin:Math.max(value('A2-SHF-03'),value('A2-SHF-01')+value('A2-SHF-02'))};
 const groups={
  'A1-GOB-02':['grove','defend'],'A1-GOB-03':['grove','defend'],'A1-GOB-04':['grove','defend'],
  'A1-GOB-05':['grove','defend'],'A1-GOB-06':['grove','attack'],
  'A1-UD-02':['myconid','any'],'A1-RSN-01':['karlach','any'],
  'A2-INN-02':['inn','defend'],'A2-INN-03':['inn','attack'],
  'A2-SHF-01':['aylin','free'],'A2-SHF-02':['aylin','free'],'A2-SHF-03':['aylin','other'],
 };
 const aliases={'A2-ENT-01B':'A2-ENT-01','A2-INN-02B':'A2-INN-03','A1-RSN-01B':'A1-RSN-01','A1-UD-02B':'A1-UD-02'};
 const outcomeNotReached=/(?:没有|没能|未曾|不曾|并未|仍未|未能|从未|未)(?:能|有|被)?(?:劝降|劝服|说服|化解|救出|救下|救回|营救|解救|招募|加入|汇合|解除|触发|完成|结束|解决|成功|护送|保住|守住|打通|开启|接通|清剿|打败|关闭|抵达|进入|放行|取得|找到|收复)|(?:营救|解救|救援|任务|行动|谈判|交涉|说服|劝降|护送|尝试)(?:彻底|最终|宣告|依然|依旧)?(?:失败|告吹|落空)|(?:拒绝|放弃)(?:营救|解救|救援|救出|救下|护送|加入|招募)|(?:无法|不能|没法)(?:营救|解救|救出|救下|招募|加入|完成|解决|护送)|(?:原本|本来|曾经|早先|上次|此前)(?:已|已经)?(?:解决|完成|说服|劝降|营救|击杀|击败|清剿|攻陷)/u;
 function evidence(row,event,reply,before,next,place,verify){
  if(typeof event?.依据!=='string'||event.依据.length>160) return '';
  const sentence=verify(reply,event.依据);
  if(!sentence||notActual.test(sentence)||outcomeNotReached.test(sentence)||!allowedResolve.test(sentence)||!row.targets.some(t=>sentence.includes(t)))return '';
  if(specific[row.id] ? !specific[row.id].test(sentence) : !novelExplore.has(row.id)&&!successVerb.test(sentence))return '';
  if(row.id==='A1-GOB-06'&&!(/(?:协助|帮助|率领|跟随|随同|与|和).{0,8}(?:明萨拉|地精)|(?:你们|你|队伍|小队).{0,6}(?:攻陷|攻破|屠灭).{0,8}林地/u.test(sentence)&&/(?:攻(?:陷|破|占).{0,12}(?:林地|林地大门)|(?:林地|林地大门).{0,8}(?:失守|被攻陷)|屠灭林地|(?:击溃|杀光|赶走).{0,8}(?:林地)?(?:守卫|守军|提夫林|德鲁伊))/u.test(sentence)))return '';
  const anchor=relevantFlags[row.id];
  return (!anchor||anchor(before,next))&&row.places.some(p=>place.has(p))?sentence:'';
 }
 function settle(state,before,reply,rules,helpers={}){
  if(!before?.主角)return state;
  const place=helpers.place??new Set([act1PlaceId(state.世界与场景),act1PlaceId(before.世界与场景)]);
  const verify=helpers.verify??act2FullEvidence;
  const ledger=before.战役经验??{};
  const receipts={...ledger.收据}, pools={...ledger.互斥池};
  const legacy=ledger.曲线!=='Compact';
  let amount=0, awarded=[];
  const blocked=helpers.failed===true;
  const eligible=helpers.events??state.冒险事件; const events=Array.isArray(eligible)?eligible:[];
  const approved=helpers.approved??(() => true);
  for(const req of events.filter(e=>e?.类型==='经验结算').slice(0,8)){
   if(blocked||typeof req.事项!=='string')continue;
   const id=Object.hasOwn(aliases,req.事项)?aliases[req.事项]:req.事项;
   if(!exact(id)||Object.hasOwn(receipts,id))continue;
   const row=index[id];
   const approvedFact=approved(state,before,row)&&evidence(row,req,reply,before,state,place,verify);
   if(!approvedFact)continue;
   let xp=row.xp;
   const [pool,choice]=groups[id]??[];
   if(pool){
    const seen=pools[pool]??{分支:'',发放:0};
    if(seen.分支&&seen.分支!==choice&&pool!=='grove')continue;
    // Raid may follow some individually resolved leaders, but never re-reward the same outcome.
    if(pool==='grove'&&seen.分支&&seen.分支!==choice&&(choice==='defend'||Object.hasOwn(receipts,'A1-GOB-05')))continue;
        const limit=pool==='grove'&&choice==='attack'?value(id):limits[pool];
    xp=Math.min(xp,Math.max(0,limit-seen.发放));
    pools[pool]={分支:choice,发放:seen.发放+xp};
   }
   if(row.shared==='SH-A2-MNR-PRECLEAR'){
    const sharedCap=Math.max(value('A2-MNR-04'),value('A2-AST-01'));
    const booked=pools[row.shared]?.发放??0;
    xp=Math.min(xp,Math.max(0,sharedCap-booked));
    pools[row.shared]={分支:'共同奖池',发放:booked+xp};
   }
   // Previously resolved, cataloged targets use one key even if requested from a later scene.
   const witnessedMassacre=id==='A1-GOB-06'&&/(?:屠灭(?:了)?(?:翠绿)?林地|(?:翠绿)?林地(?:确已|已经|已|惨遭|遭到|遭受)(?:遭到|遭受)?屠杀|屠杀(?:了)?(?:翠绿)?林地(?:的)?(?:平民|难民|居民|提夫林))/u.test(approvedFact)&&!/(?:并非|不曾|未曾|没有|并未|据说|如果|打算|险些|差点)/u.test(approvedFact);
   receipts[id]={经验:xp,结算:witnessedMassacre?row.name+'：已证实屠杀':row.name};
   awarded.push(id);amount+=xp;
  }
  for(const id of bg3A4Experience.settle(state,before,events,reply,verify,receipts,{failed:blocked,assistantFloor:helpers.assistantFloor===true,places:place})){awarded.push(id);amount+=receipts[id].经验;}
  function settleTarget(a,prior){
   if(!prior||!a)return a;
   return normalizeActor({...a,经验:getActorXp(prior)},rules,amount,legacy&&pseudoLegacy(prior,rules));
  }
  const {冒险事件: ignored,...durable}=state;
  return {...durable,战役经验:{曲线:'Compact',收据:receipts,互斥池:pools,本轮:awarded},
   主角:settleTarget(state.主角,before.主角),
   同伴档案:Object.fromEntries(Object.entries(state.同伴档案??{}).map(([key,a])=>[key,partyCanProgress(a)?settleTarget(a,before.同伴档案?.[key]) : a]))};
 }
 function prompt(state){
  if(!state?.世界与场景)return '';
  const place=act1PlaceId(state.世界与场景);
  const possible=config.events.filter(e=>e.places.includes(place)&&!Object.hasOwn(state.战役经验?.收据??{},e.id));
  return '【战役经验·Compact】绝不修改经验字段。只有本轮正文实际达成目录结果时，在冒险事件追加 {"类型":"经验结算","事项":"事件ID","依据":"当前正文包含事件对象及实际结果的原句"}。程序给主角与合资格同伴同一固定奖励，潜入/交涉不减，同一目标不重复。下列只表示可能的候选，不表示事实已经发生：'+possible.slice(0,14).map(e=>e.id+' '+e.name).join('；');
 }
 return {settle,prompt,index};
}






const bg3CampaignXP=bg3CampaignModule({"calibration":{"reason":"Supplement route levels did not use the selected 128k curve.","act1":0.42,"act2Core":0.345,"act2Optional":2,"act2FourDistinctAdditionalExplorations":1800},"mode":"Compact","xpTable":[{"level":1,"totalXp":0,"nextXp":300},{"level":2,"totalXp":300,"nextXp":600},{"level":3,"totalXp":900,"nextXp":1300},{"level":4,"totalXp":2200,"nextXp":2800},{"level":5,"totalXp":5000,"nextXp":3000},{"level":6,"totalXp":8000,"nextXp":3000},{"level":7,"totalXp":11000,"nextXp":3000},{"level":8,"totalXp":14000,"nextXp":4000},{"level":9,"totalXp":18000,"nextXp":5000},{"level":10,"totalXp":23000,"nextXp":7000},{"level":11,"totalXp":30000,"nextXp":7500},{"level":12,"totalXp":37500,"nextXp":7700},{"level":13,"totalXp":45200,"nextXp":8500},{"level":14,"totalXp":53700,"nextXp":9300},{"level":15,"totalXp":63000,"nextXp":11000},{"level":16,"totalXp":74000,"nextXp":12000},{"level":17,"totalXp":86000,"nextXp":13000},{"level":18,"totalXp":99000,"nextXp":14000},{"level":19,"totalXp":113000,"nextXp":15000},{"level":20,"totalXp":128000,"nextXp":0}],"legacy":[{"level":1,"totalXp":0,"nextXp":300},{"level":2,"totalXp":300,"nextXp":600},{"level":3,"totalXp":900,"nextXp":1800},{"level":4,"totalXp":2700,"nextXp":3800},{"level":5,"totalXp":6500,"nextXp":7500},{"level":6,"totalXp":14000,"nextXp":9000},{"level":7,"totalXp":23000,"nextXp":11000},{"level":8,"totalXp":34000,"nextXp":14000},{"level":9,"totalXp":48000,"nextXp":16000},{"level":10,"totalXp":64000,"nextXp":21000},{"level":11,"totalXp":85000,"nextXp":15000},{"level":12,"totalXp":100000,"nextXp":4400},{"level":13,"totalXp":104400,"nextXp":5000},{"level":14,"totalXp":109400,"nextXp":5800},{"level":15,"totalXp":115200,"nextXp":6600},{"level":16,"totalXp":121800,"nextXp":7600},{"level":17,"totalXp":129400,"nextXp":8600},{"level":18,"totalXp":138000,"nextXp":9600},{"level":19,"totalXp":147600,"nextXp":11000},{"level":20,"totalXp":158600,"nextXp":0}],"events":[{"id":"A1-PRO-01","name":"逃离夺心魔孵化舱并结识莱埃泽尔/我们","chapter":"第一幕","places":["pro_pod","pro_balcony","pro_deck","pro_helm"],"xp":145,"authorXp":350,"weight":4,"category":"主线任务","route":"主线直推","shared":null,"mutex":null,"targets":["应答器","螺壳舰","孵化舱","我们","莱埃泽尔"],"condition":"进入舵室前区域"},{"id":"A1-PRO-02","name":"螺壳舰舵室脱险（可选击杀扎尔克指挥官）","chapter":"第一幕","places":["pro_helm","a1_beach"],"xp":230,"authorXp":550,"weight":5,"category":"剧情里程碑","route":"主线直推","shared":null,"mutex":null,"targets":["应答器","神经控制台","螺壳舰","迫降"],"condition":"连接神经控制台迫降剑湾"},{"id":"A1-BCH-01","name":"坠毁海滩探索与噬脑怪初战","chapter":"第一幕","places":["a1_beach"],"xp":210,"authorXp":500,"weight":4,"category":"主线任务","route":"主线直推","shared":null,"mutex":null,"targets":["噬脑怪","海滩残骸","崖壁"],"condition":"击败3只噬脑怪或绕行悬崖"},{"id":"A1-BCH-02","name":"招募早期起源同伴（影心/阿斯代伦/盖尔/莱埃泽尔）","chapter":"第一幕","places":["a1_beach"],"xp":250,"authorXp":600,"weight":3,"category":"同伴任务","route":"主线直推","shared":null,"mutex":null,"targets":["影心","阿斯代伦","盖尔","莱埃泽尔"],"condition":"完成招募或各自离开"},{"id":"A1-CRY-01","name":"蔓生废墟与礼拜堂盗贼团（吉姆博克/安多恩）","chapter":"第一幕","places":["a1_crypt"],"xp":275,"authorXp":650,"weight":2,"category":"支线任务","route":"正常探索","shared":"SH-A1-CRY-01","mutex":null,"targets":["吉姆博克","安多恩","盗贼","礼拜堂"],"condition":"劝离或击败盗贼团进入食厅"},{"id":"A1-CRY-02","name":"探索阴暗墓穴并唤醒守墓人","chapter":"第一幕","places":["a1_crypt"],"xp":355,"authorXp":850,"weight":2,"category":"支线任务","route":"正常探索","shared":null,"mutex":null,"targets":["守墓人","石棺","阴暗墓穴"],"condition":"击败墓穴抄写员并开启守墓人石棺"},{"id":"A1-GRV-01","name":"翠绿林地大门保卫战（地精突袭）","chapter":"第一幕","places":["a1_grove"],"xp":380,"authorXp":900,"weight":4,"category":"主线任务","route":"主线直推","shared":null,"mutex":null,"targets":["林地大门","地精突袭","守门地精"],"condition":"击退门外地精与座狼小队"},{"id":"A1-GRV-02","name":"林地内部探索与多线情报（赛夫洛/内蒂/卡哈/戴摩/摩尔）","chapter":"第一幕","places":["a1_grove"],"xp":335,"authorXp":800,"weight":4,"category":"主线任务","route":"主线直推","shared":null,"mutex":null,"targets":["赛夫洛","内蒂","卡哈","摩尔","戴摩"],"condition":"获知哈尔辛失踪、荆棘仪式与地精威胁"},{"id":"A1-GRV-03","name":"林地海岸鸟妖伏击（营救米尔克）","chapter":"第一幕","places":["a1_grove"],"xp":275,"authorXp":650,"weight":2.5,"category":"营救","route":"正常探索","shared":null,"mutex":null,"targets":["米尔克","米尔孔","鸟妖"],"condition":"击杀鸟妖救下提夫林男孩米尔克"},{"id":"A1-GRV-04","name":"调查卡哈与暗影德鲁伊阴谋","chapter":"第一幕","places":["a1_grove"],"xp":420,"authorXp":1000,"weight":2,"category":"支线任务","route":"正常探索","shared":"SH-A1-GRV-04","mutex":null,"targets":["卡哈","暗影德鲁伊"],"condition":"在林地揭发卡哈并说服其悔过或击杀暗影德鲁伊"},{"id":"A1-GRV-05","name":"救出地精囚犯萨扎（可选潜行线）","chapter":"第一幕","places":["a1_grove"],"xp":170,"authorXp":400,"weight":2,"category":"支线任务","route":"全量探索","shared":null,"mutex":"MUTEX-A1-SAZZA","targets":["萨扎"],"condition":"经地下密道护送萨扎离开林地"},{"id":"A1-VIL-01","name":"染疫村落入口伏击化解","chapter":"第一幕","places":["a1_village"],"xp":230,"authorXp":550,"weight":1.5,"category":"普通遭遇","route":"正常探索","shared":"SH-A1-VIL-01","mutex":null,"targets":["染疫村落","村口伏兵","村口地精"],"condition":"交涉通行或清剿埋伏地精"},{"id":"A1-VIL-02","name":"风车地精与营救巴克斯·鲁特","chapter":"第一幕","places":["a1_village"],"xp":275,"authorXp":650,"weight":2.5,"category":"营救","route":"正常探索","shared":"SH-A1-VIL-02","mutex":null,"targets":["巴克斯","费泽克","风车"],"condition":"驱离或击杀费泽克团伙并停下风车"},{"id":"A1-VIL-03","name":"村落食人魔三人组（朗普）与铁匠铺/药剂师密室","chapter":"第一幕","places":["a1_village"],"xp":315,"authorXp":750,"weight":1.5,"category":"隐藏区域","route":"正常探索","shared":"SH-A1-VIL-03","mutex":null,"targets":["朗普","食人魔","药剂师密室"],"condition":"招募或击杀朗普、解开魔镜谜题"},{"id":"A1-VIL-04","name":"低语深渊与相位蜘蛛女王","chapter":"第一幕","places":["a1_village"],"xp":485,"authorXp":1150,"weight":4.5,"category":"首领战","route":"正常探索","shared":null,"mutex":null,"targets":["蜘蛛女王","相位蜘蛛","低语深渊"],"condition":"击杀相位蜘蛛女王并取得紫水晶"},{"id":"A1-SWP-01","name":"日光湿地幻象识破与红帽/林地精怪遭遇","chapter":"第一幕","places":["a1_swamp"],"xp":275,"authorXp":650,"weight":1,"category":"区域发现","route":"正常探索","shared":null,"mutex":null,"targets":["红帽","湿地幻象"],"condition":"识破幻象、遭遇根德莱尔并推进至河边茶室"},{"id":"A1-SWP-02","name":"河边茶室与埃塞尔婶婶巢穴（拯救梅丽娜）","chapter":"第一幕","places":["a1_swamp"],"xp":525,"authorXp":1250,"weight":4.5,"category":"首领战","route":"正常探索","shared":null,"mutex":null,"targets":["梅丽娜","埃塞尔"],"condition":"击杀鬼婆或接受头皮交易放走鬼婆"},{"id":"A1-RSN-01","name":"晋升之路：招募卡菈克与提尔圣武士（安德斯）","chapter":"第一幕","places":["a1_risen_road"],"xp":335,"authorXp":800,"weight":3,"category":"同伴任务","route":"正常探索","shared":null,"mutex":"MUTEX-A1-KARLACH-ANDERS","targets":["卡菈克","安德斯"],"condition":"击败安德斯小队或击杀卡菈克（互斥）"},{"id":"A1-RSN-02","name":"豺狼人督军弗林德与山洞护卫（丢失的货物）","chapter":"第一幕","places":["a1_risen_road"],"xp":355,"authorXp":850,"weight":3,"category":"精英遭遇","route":"正常探索","shared":null,"mutex":null,"targets":["弗林德","豺狼人","失落货物"],"condition":"击败或利用蝌蚪控制弗林德解救鲁根与奥利"},{"id":"A1-WAU-01","name":"渥金的休眠地火场救援（弗洛瑞克顾问与本里恩）","chapter":"第一幕","places":["a1_waukeen"],"xp":295,"authorXp":700,"weight":2.5,"category":"营救","route":"正常探索","shared":null,"mutex":null,"targets":["弗洛瑞克","本里恩","火场"],"condition":"破门救出弗洛瑞克并获知雷文加德大公爵被掳"},{"id":"A1-WAU-02","name":"散塔林会地下藏身处交涉与货物归还","chapter":"第一幕","places":["a1_waukeen","a1_waukeen"],"xp":315,"authorXp":750,"weight":2,"category":"支线任务","route":"正常探索","shared":null,"mutex":null,"targets":["散塔林","货物"],"condition":"归还密封箱获准入权、救出画师奥斯卡或清剿基地"},{"id":"A1-GOB-01","name":"地精营地外庭渗透/瓦罗与枭熊幼崽/酒桶下毒","chapter":"第一幕","places":["a1_goblin"],"xp":380,"authorXp":900,"weight":2.5,"category":"潜入解决","route":"主线直推","shared":"SH-A1-GOB-01","mutex":null,"targets":["瓦罗","枭熊幼崽","地精营地","外庭"],"condition":"潜入破碎圣所并可顺带救瓦罗、救枭熊或酒桶投毒"},{"id":"A1-GOB-02","name":"破碎圣所：解决女祭司迦特","chapter":"第一幕","places":["a1_goblin"],"xp":460,"authorXp":1100,"weight":4.5,"category":"首领战","route":"主线直推","shared":"SH-A1-GOB-02","mutex":"MUTEX-A1-GROVE-VS-GOBLIN","targets":["迦特"],"condition":"击杀迦特或借科瑞拉剧情线除掉迦特"},{"id":"A1-GOB-03","name":"破碎圣所：解决明萨拉（或非致命击晕）","chapter":"第一幕","places":["a1_goblin"],"xp":590,"authorXp":1400,"weight":4.5,"category":"首领战","route":"主线直推","shared":"SH-A1-GOB-03","mutex":"MUTEX-A1-GROVE-VS-GOBLIN","targets":["明萨拉"],"condition":"击败/非致命击晕明萨拉"},{"id":"A1-GOB-04","name":"破碎圣所：解决德罗尔·拉格兹林与营救哈尔辛","chapter":"第一幕","places":["a1_goblin"],"xp":630,"authorXp":1500,"weight":4.5,"category":"首领战","route":"主线直推","shared":"SH-A1-GOB-04","mutex":"MUTEX-A1-GROVE-VS-GOBLIN","targets":["拉格兹林","哈尔辛"],"condition":"击败拉格兹林并救出熊形态哈尔辛"},{"id":"A1-GOB-05","name":"林地庆功夜（保卫林地线里程碑）","chapter":"第一幕","places":["a1_goblin","a1_grove"],"xp":670,"authorXp":1600,"weight":4,"category":"阵营冲突","route":"主线直推","shared":null,"mutex":"MUTEX-A1-GROVE-VS-GOBLIN","targets":["林地庆功","林地庆典"],"condition":"举办提夫林庆功宴并确立哈尔辛同行"},{"id":"A1-GOB-06","name":"协助明萨拉突袭翠绿林地（邪恶阵营线·互斥备选）","chapter":"第一幕","places":["a1_goblin","a1_grove"],"xp":1890,"authorXp":4500,"weight":4,"category":"阵营冲突","route":"互斥备选线","shared":null,"mutex":"MUTEX-A1-GROVE-VS-GOBLIN","targets":["袭击林地","突袭林地","明萨拉","屠灭林地"],"condition":"攻陷林地并举办地精庆功夜"},{"id":"A1-UD-01","name":"幽暗地域入口：塞伦涅哨站、牛头人与眼魔","chapter":"第一幕","places":["ud_selune"],"xp":420,"authorXp":1000,"weight":3,"category":"精英遭遇","route":"正常探索","shared":null,"mutex":null,"targets":["塞伦涅哨站","牛头人","眼魔"],"condition":"突破哨站防御并可清剿牛头人与石化眼魔"},{"id":"A1-UD-02","name":"蕈人栖息地：斯伯任务（灰矮人清剿）与救贝伦","chapter":"第一幕","places":["ud_myconid"],"xp":420,"authorXp":1000,"weight":2,"category":"支线任务","route":"正常探索","shared":null,"mutex":"MUTEX-A1-SPAW-VS-GLUT","targets":["斯伯","格拉特","贝伦","灰矮人"],"condition":"清剿湖畔灰矮人小队、救出图拉与采菇矮人贝伦"},{"id":"A1-UD-03","name":"奥米伦的寄生虫研究（采集幽暗地域菇类）","chapter":"第一幕","places":["ud_myconid"],"xp":250,"authorXp":600,"weight":2,"category":"支线任务","route":"正常探索","shared":null,"mutex":null,"targets":["奥米伦","寄生虫研究"],"condition":"赴奥术塔采回提玛斯与舌头狂菇完成药剂测试"},{"id":"A1-UD-04","name":"奥术塔探索与伯纳德谜题","chapter":"第一幕","places":["ud_tower_lake"],"xp":250,"authorXp":600,"weight":1.5,"category":"谜题","route":"全量探索","shared":null,"mutex":null,"targets":["伯纳德","奥术塔"],"condition":"用轻语花重启能源并借诗句和平应对伯纳德或击杀"},{"id":"A1-UD-05","name":"幽暗地域猎鲨魔（鲨蜥兽）与恐爪怪群","chapter":"第一幕","places":["ud_tower_lake"],"xp":275,"authorXp":650,"weight":3,"category":"精英遭遇","route":"全量探索","shared":null,"mutex":null,"targets":["鲨蜥兽","恐爪怪"],"condition":"击杀鲨蜥兽、恐爪怪及菲尔罗"},{"id":"A1-GRY-01","name":"乘船抵达复仇之炉（水上遭遇）与探索","chapter":"第一幕","places":["ud_grymforge"],"xp":275,"authorXp":650,"weight":1,"category":"区域发现","route":"正常探索","shared":null,"mutex":null,"targets":["船","复仇之炉"],"condition":"过检定/交涉或击杀科尔赛尔船队登岸"},{"id":"A1-GRY-02","name":"真魂者尼讷危机与拯救铁手侏儒（布里萨瓦尔策反）","chapter":"第一幕","places":["ud_grymforge"],"xp":545,"authorXp":1300,"weight":4.5,"category":"首领战","route":"正常探索","shared":"SH-A1-GRY-02","mutex":"MUTEX-A1-NERE-VS-GNOMES","targets":["尼讷","涅雷","布里萨瓦尔"],"condition":"炸开塌方击杀尼讷救出侏儒，或助尼讷屠杀侏儒"},{"id":"A1-GRY-03","name":"复仇之炉支线：失落护符（狂笑僧侣）与暗夜法官遗迹","chapter":"第一幕","places":["ud_grymforge"],"xp":210,"authorXp":500,"weight":2,"category":"支线任务","route":"全量探索","shared":null,"mutex":null,"targets":["狂笑僧侣","失落护符"],"condition":"击败岩浆元素/魔蝠并接受护符任务"},{"id":"A1-GRY-04","name":"精金熔炉铸造与精金卫士格里姆","chapter":"第一幕","places":["ud_grymforge"],"xp":380,"authorXp":900,"weight":4.5,"category":"首领战","route":"全量探索","shared":null,"mutex":null,"targets":["格里姆","精金卫士","精金熔炉"],"condition":"利用过热状态与锻锤/钝击击败格里姆并铸造精金装备"},{"id":"A1-PAT-01","name":"西侧路口吉斯洋基红龙巡逻队（百夫长沃斯）","chapter":"第一幕","places":["a1_patrol"],"xp":230,"authorXp":550,"weight":3,"category":"精英遭遇","route":"全量探索","shared":"SH-A1-PAT-01","mutex":null,"targets":["沃斯","吉斯洋基巡逻队"],"condition":"交涉蒙混过关或击败萨尔塞扎小队"},{"id":"A1-PAS-01","name":"瑰晨修道院外围解谜与洛山达之血前置","chapter":"第一幕","places":["a1_pass"],"xp":250,"authorXp":600,"weight":1.5,"category":"谜题","route":"全量探索","shared":null,"mutex":null,"targets":["瑰晨修道院","洛山达之血"],"condition":"清剿狗头人与巨鹰并取得仪式武器与不朽徽记"},{"id":"A1-PAS-02","name":"吉斯洋基养育间：医务室净化仪与孵化室（偷蛋/交涉）","chapter":"第一幕","places":["a1_pass"],"xp":420,"authorXp":1000,"weight":3,"category":"同伴任务","route":"正常探索","shared":null,"mutex":null,"targets":["净化仪","吉斯洋基蛋","孵化室"],"condition":"经历净化仪事件并决定吉斯洋基蛋去向"},{"id":"A1-PAS-03","name":"审讯官瓦尔加兹、维拉基斯神谕与星界棱镜试炼","chapter":"第一幕","places":["a1_pass"],"xp":670,"authorXp":1600,"weight":4.5,"category":"首领战","route":"正常探索","shared":null,"mutex":null,"targets":["瓦尔加兹","维拉基斯","星界棱镜"],"condition":"面见维拉基斯进入棱镜并击败审讯官及养育间追兵"},{"id":"A1-END-01","name":"第一章跨幕里程碑（经复仇之炉升降机或山隘进入幽影诅咒之地）","chapter":"第一幕","places":["a1_pass","ud_grymforge","a2_ud_entry","a2_pass_entry"],"xp":925,"authorXp":2200,"weight":5,"category":"剧情里程碑","route":"主线直推","shared":null,"mutex":null,"targets":["幽影诅咒之地","幽影诅咒地","幽影诅咒"],"condition":"完成第一章收束并触发伊尔明斯特营地会面（盖尔线）"},{"id":"A2-ENT-01","name":"踏入幽影诅咒之地与初遇竖琴手巡逻队","chapter":"第二幕","places":["a2_ud_entry","a2_pass_entry","a2_inn","a2_moonrise"],"xp":1210,"authorXp":3500,"weight":4,"category":"主线任务","route":"主线直推","shared":"SH-A2-ENT-01","mutex":null,"targets":["幽影诅咒","竖琴手","卡尔尼斯","卡尼斯"],"condition":"击败暗影怪物并随竖琴手前往终焉光芒旅店（或随教团前往月出之塔）"},{"id":"A2-ENT-02","name":"蜘蛛向导卡尼斯与月亮提灯争夺战","chapter":"第二幕","places":["a2_pass_entry","a2_ud_entry","a2_oliver"],"xp":1550,"authorXp":4500,"weight":3,"category":"精英遭遇","route":"主线直推","shared":"SH-A2-ENT-02","mutex":null,"targets":["卡尔尼斯","卡尼斯","多莉","月亮提灯"],"condition":"取得月亮提灯并决定释放或囚禁小妖精多莉"},{"id":"A2-INN-01","name":"终焉光芒旅店初访、贾希拉盘查与多线接取","chapter":"第二幕","places":["a2_inn"],"xp":1210,"authorXp":3500,"weight":4,"category":"主线任务","route":"主线直推","shared":null,"mutex":null,"targets":["贾希拉","终焉光芒旅店"],"condition":"获贾希拉信任、拜访戴摩修卡菈克引擎、见巴克斯与提夫林"},{"id":"A2-INN-02","name":"旅店二楼保卫战：伊索贝尔与焰拳马库斯","chapter":"第二幕","places":["a2_inn"],"xp":1795,"authorXp":5200,"weight":4,"category":"阵营冲突","route":"主线直推","shared":null,"mutex":"MUTEX-A2-ISOBEL","targets":["伊索贝尔","马库斯","旅店屏障"],"condition":"击杀马库斯与飞翼恐魔保住旅店屏障（或协助掳走伊索贝尔）"},{"id":"A2-INN-03","name":"协助马库斯掳走伊索贝尔（旅店陷落线·互斥备选）","chapter":"第二幕","places":["a2_inn"],"xp":1795,"authorXp":5200,"weight":4,"category":"阵营冲突","route":"互斥备选线","shared":null,"mutex":"MUTEX-A2-ISOBEL","targets":["伊索贝尔","马库斯","旅店屏障"],"condition":"屏障崩塌并与全旅店堕影亡灵交战（含贾希拉保卫/阵亡）"},{"id":"A2-INN-04","name":"旅店地下室魔蝠与隐藏密道/拉斐尔弈棋","chapter":"第二幕","places":["a2_inn"],"xp":2400,"authorXp":300,"weight":1.5,"category":"隐藏区域","route":"全量探索","shared":null,"mutex":null,"targets":["旅店密道","拉斐尔","魔蝠"],"condition":"清剿魔蝠并承接阿斯代伦/拉斐尔尤格交易"},{"id":"A2-CUR-01","name":"唤醒昏迷的阿尔特·库拉格（寻找赛尼尔线索）","chapter":"第二幕","places":["a2_inn"],"xp":600,"authorXp":300,"weight":3,"category":"同伴任务","route":"正常探索","shared":null,"mutex":null,"targets":["阿尔特","阿特·库拉"],"condition":"于治疗院取得磨损的鲁特琴唤醒阿尔特（或对其遗体施死者交谈）"},{"id":"A2-CUR-02","name":"湖畔传送门守卫战（护送哈尔辛救回赛尼尔）","chapter":"第二幕","places":["a2_lakeside"],"xp":800,"authorXp":400,"weight":3,"category":"精英遭遇","route":"正常探索","shared":null,"mutex":null,"targets":["赛尼尔","哈尔辛","湖畔传送门"],"condition":"抵御4回合海量亡灵与暗影浪潮保住传送门"},{"id":"A2-CUR-03","name":"奥利弗小屋捉迷藏与雷文斯广场精魂合体","chapter":"第二幕","places":["a2_oliver"],"xp":800,"authorXp":400,"weight":3,"category":"同伴任务","route":"正常探索","shared":null,"mutex":null,"targets":["奥利弗","赛尼尔"],"condition":"打破暗影护盾说服奥利弗回归赛尼尔"},{"id":"A2-RTH-01","name":"雷文斯小镇探索、阿拉贝拉寻亲与石匠行会地下室","chapter":"第二幕","places":["a2_reithwin"],"xp":600,"authorXp":300,"weight":2,"category":"支线任务","route":"正常探索","shared":null,"mutex":null,"targets":["阿拉贝拉","石匠行会","雷文斯","雷斯文"],"condition":"护送阿拉贝拉入营、探索石匠行会与莎尔地下祭坛"},{"id":"A2-RTH-02","name":"治疗院：外科医生马鲁斯·索姆与修女团","chapter":"第二幕","places":["a2_house_healing"],"xp":800,"authorXp":400,"weight":3,"category":"精英遭遇","route":"正常探索","shared":"SH-A2-RTH-02","mutex":null,"targets":["马鲁斯"],"condition":"击杀马鲁斯·索姆或通过高DC交涉令修女与马鲁斯自毁"},{"id":"A2-RTH-03","name":"残月酒馆：酒保西奥博尔德·索姆","chapter":"第二幕","places":["a2_waning_moon"],"xp":2500,"authorXp":350,"weight":3,"category":"精英遭遇","route":"全量探索","shared":"SH-A2-RTH-03","mutex":null,"targets":["西奥博尔德","西索博得"],"condition":"击杀西奥博尔德或通过体质/巧手/表演检定令其爆裂自毁"},{"id":"A2-RTH-04","name":"雷文斯征收所：税吏格灵哥斯·索姆","chapter":"第二幕","places":["a2_tollhouse"],"xp":2500,"authorXp":350,"weight":3,"category":"精英遭遇","route":"全量探索","shared":"SH-A2-RTH-04","mutex":null,"targets":["格灵哥斯"],"condition":"击碎浮空头骨削甲击杀或交涉令其自我崩溃"},{"id":"A2-RTH-05","name":"荒野探索事件（彼界之人审判/潜行枯萎树精/鱼人伏击）","chapter":"第二幕","places":["a2_reithwin"],"xp":2500,"authorXp":350,"weight":2,"category":"支线任务","route":"全量探索","shared":null,"mutex":null,"targets":["彼界之人","树精","鱼人"],"condition":"完成彼界之人审判、清剿枯萎树精首领与诅咒鱼人"},{"id":"A2-MNR-01","name":"月出之塔初访：晋见凯瑟里克与明萨拉受审","chapter":"第二幕","places":["a2_moonrise"],"xp":1380,"authorXp":4000,"weight":4,"category":"主线任务","route":"主线直推","shared":null,"mutex":null,"targets":["凯瑟里克","明萨拉","月出之塔"],"condition":"目击凯瑟里克不死之身、接下泽'瑞尔寻找巴萨扎尔的差事"},{"id":"A2-MNR-02","name":"月出之塔地牢：营救明萨拉（若第一章存活）","chapter":"第二幕","places":["a2_dungeon"],"xp":600,"authorXp":300,"weight":2.5,"category":"营救","route":"正常探索","shared":null,"mutex":null,"targets":["明萨拉"],"condition":"欺瞒/击杀审讯官并将明萨拉安全护送出塔招募入队"},{"id":"A2-MNR-03","name":"月出之塔地牢：营救铁手侏儒（乌尔布伦）与提夫林囚犯","chapter":"第二幕","places":["a2_dungeon"],"xp":900,"authorXp":450,"weight":2.5,"category":"营救","route":"正常探索","shared":null,"mutex":null,"targets":["乌尔布伦","铁手侏儒","提夫林"],"condition":"击杀典狱长与探知之眼，或后墙凿洞乘船全部安全撤至旅店"},{"id":"A2-MNR-04","name":"塔内情报收集（巴萨扎尔房间/凯瑟里克卧室信件/削弱守军）","chapter":"第二幕","places":["a2_moonrise","a2_rooftop"],"xp":600,"authorXp":300,"weight":2.5,"category":"潜入解决","route":"正常探索","shared":"SH-A2-MNR-PRECLEAR","mutex":null,"targets":["凯瑟里克信件","巴萨扎尔","巴尔萨泽","月出之塔守军"],"condition":"阅读《致凯瑟里克的信》解锁劝降前置、安抚侍从或暗杀孤立守卫"},{"id":"A2-GAU-01","name":"索姆大陵墓解谜与进入莎尔试炼场","chapter":"第二幕","places":["a2_mausoleum"],"xp":1310,"authorXp":3800,"weight":4,"category":"主线任务","route":"主线直推","shared":null,"mutex":null,"targets":["索姆大陵墓","莎尔试炼场"],"condition":"开启通往莎尔试炼场的石门"},{"id":"A2-GAU-02","name":"莎尔试炼场：会面巴萨扎尔与三项莎尔试炼+静默图书馆","chapter":"第二幕","places":["a2_gauntlet"],"xp":2245,"authorXp":6500,"weight":4,"category":"主线任务","route":"主线直推","shared":null,"mutex":null,"targets":["莎尔试炼","静默图书馆"],"condition":"完成轻步/同我/信仰跃步三试炼，并于静默图书馆击败黑暗法官取得暗夜之矛"},{"id":"A2-GAU-03","name":"奥顿恶魔尤格与鼠群契约（拉斐尔/阿斯代伦线）","chapter":"第二幕","places":["a2_gauntlet","a2_shadowfell"],"xp":800,"authorXp":400,"weight":3,"category":"同伴任务","route":"正常探索","shared":"SH-A2-GAU-03","mutex":null,"targets":["尤格","鼠群契约"],"condition":"击杀尤格、说服尤格自尽，或杀光最后一只黑暗法官老鼠助其破契"},{"id":"A2-SHF-01","name":"堕影冥界：巴萨扎尔决战（若此前存活）","chapter":"第二幕","places":["a2_shadowfell","a2_gauntlet"],"xp":1895,"authorXp":5500,"weight":4.5,"category":"首领战","route":"主线直推","shared":null,"mutex":"MUTEX-A2-NIGHTSONG","targets":["巴萨扎尔","巴尔萨泽"],"condition":"击败召唤大批不死生物的死灵法师巴萨扎尔（或交出艾琳）"},{"id":"A2-SHF-02","name":"暗夜之歌终极抉择（释放艾琳女士 / 影心叛离莎尔）","chapter":"第二幕","places":["a2_shadowfell"],"xp":2245,"authorXp":6500,"weight":5,"category":"剧情里程碑","route":"主线直推","shared":null,"mutex":"MUTEX-A2-NIGHTSONG","targets":["艾琳","暗夜之歌"],"condition":"释放艾琳女士破除凯瑟里克不死之身，触发艾琳飞向月出之塔"},{"id":"A2-SHF-03","name":"暗夜之歌黑暗线（影心成为黑暗法官 / 交出艾琳·互斥备选）","chapter":"第二幕","places":["a2_shadowfell","a2_moonrise"],"xp":2245,"authorXp":6500,"weight":5,"category":"剧情里程碑","route":"互斥备选线","shared":null,"mutex":"MUTEX-A2-NIGHTSONG","targets":["艾琳","暗夜之歌"],"condition":"终焉光芒旅店屏障崩溃，触发黑暗法官或教团内应分支"},{"id":"A2-AST-01","name":"强攻月出之塔一层大厅（泽'瑞尔与教团主力）","chapter":"第二幕","places":["a2_moonrise"],"xp":2000,"authorXp":5800,"weight":4.5,"category":"首领战","route":"主线直推","shared":"SH-A2-MNR-PRECLEAR","mutex":null,"targets":["泽'瑞尔","泽瑞尔","教团主力"],"condition":"击败门徒泽'瑞尔及大厅教团主力（若此前已提前暗杀清空则直接结算）"},{"id":"A2-AST-02","name":"月出之塔屋顶初战：凯瑟里克·索姆","chapter":"第二幕","places":["a2_rooftop"],"xp":2140,"authorXp":6200,"weight":4.5,"category":"首领战","route":"主线直推","shared":null,"mutex":null,"targets":["凯瑟里克"],"condition":"将凯瑟里克打至40%血量以下迫其召唤触手撤入空心塔"},{"id":"A2-COL-01","name":"夺心魔殖民地探索与多方营救（米佐拉/泽夫洛/我们）","chapter":"第二幕","places":["a2_colony"],"xp":900,"authorXp":450,"weight":2.5,"category":"营救","route":"正常探索","shared":null,"mutex":null,"targets":["米佐拉","泽夫洛","赛夫洛","噬脑怪"],"condition":"清剿死灵实验室与营房，决定米佐拉命运并解救泽夫洛等孵化舱囚徒"},{"id":"A2-COL-02","name":"殖民地骨坛：凯瑟里克人形阶段与解救艾琳","chapter":"第二幕","places":["a2_colony"],"xp":2000,"authorXp":5800,"weight":6,"category":"章节首领","route":"主线直推","shared":"SH-A2-COL-02","mutex":null,"targets":["凯瑟里克","艾琳"],"condition":"解救灵魂牢笼中的艾琳破除无敌并击败凯瑟里克人形，或DC18劝降直接跳段"},{"id":"A2-COL-03","name":"殖民地终战：米尔寇的使徒（神性化身）","chapter":"第二幕","places":["a2_colony"],"xp":2935,"authorXp":8500,"weight":6,"category":"章节首领","route":"主线直推","shared":null,"mutex":null,"targets":["米尔寇"],"condition":"击败米尔寇使徒并拾取凯瑟里克的耐色石"},{"id":"A2-END-01","name":"第二章收官：月出之塔战后集会、守墓人灵魂之问与启程官道","chapter":"第二幕","places":["a2_exit","a2_moonrise"],"xp":1795,"authorXp":5200,"weight":5,"category":"剧情里程碑","route":"主线直推","shared":null,"mutex":null,"targets":["官道","博德之门","战后集会"],"condition":"见证幽影诅咒消散（若完成哈尔辛线）、触发守墓人灵魂对话、向博德之门进发"}],"routeSummary":[{"id":"ROUTE-MAIN-A1","label":"主线直推路线（第一章）","type":"Compact路线试算","act":"第一幕","rawCount":"12条主线核心事件","rawActXp":"12400","rawTotal":"12400","claimedLevel":"Lv.5","compactLevel":7,"selectedActXp":5205,"grossSelectedXp":5205,"netSelectedXp":5205,"selectedLevel":5,"selectedCount":12,"notes":"仅走主线必经节点（林地→地精营地三首领→跨幕），跳过可选支线与双区域全清。"},{"id":"ROUTE-MAIN-A2","label":"主线直推路线（第二章）","type":"Compact路线试算","act":"第二幕","rawCount":"14条主线核心事件","rawActXp":"74500","rawTotal":"86900","claimedLevel":"Lv.11","compactLevel":17,"selectedActXp":25710,"grossSelectedXp":30915,"netSelectedXp":30915,"selectedLevel":11,"selectedCount":14,"notes":"直推旅店→月出初访→莎尔试炼→暗夜之歌→攻塔屋顶→殖民地米尔寇使徒，为第三幕留出 Lv.11→19 空间。"},{"id":"ROUTE-NORM-A1","label":"正常探索路线（第一章）","type":"Compact路线试算","act":"第一幕","rawCount":"33条常规探索事件（含单侧深区）","rawActXp":"30800","rawTotal":"30800","claimedLevel":"Lv.7","compactLevel":11,"selectedActXp":12935,"grossSelectedXp":12935,"netSelectedXp":12935,"selectedLevel":7,"selectedCount":33,"notes":"完成主线与多数地表/幽暗地域/养育间重点任务，所有互斥组仅计单线。"},{"id":"ROUTE-NORM-A2","label":"正常探索路线（第二章）","type":"Compact路线试算","act":"第二幕","rawCount":"24条常规探索事件","rawActXp":"78200","rawTotal":"109000","claimedLevel":"Lv.13","compactLevel":18,"selectedActXp":33110,"grossSelectedXp":46045,"netSelectedXp":45445,"selectedLevel":13,"selectedCount":24,"notes":"含解除幽影诅咒、月出地牢营救、尤格与殖民地营救，严格控制在 Lv.13，避免第二章满级溢出。"},{"id":"ROUTE-FULL-A1","label":"全量探索路线（第一章）","type":"Compact路线试算","act":"第一幕","rawCount":"40条非互斥事件（幽暗地域+山隘全清）","rawActXp":"35000","rawTotal":"35000","claimedLevel":"Lv.8","compactLevel":11,"selectedActXp":14700,"grossSelectedXp":14700,"netSelectedXp":14700,"selectedLevel":8,"selectedCount":40,"notes":"同时折返探索幽暗地域与山隘全事件，排除互斥备选线（A1-GOB-06）。"},{"id":"ROUTE-FULL-A2","label":"全量探索路线（第二章）","type":"Compact路线试算","act":"第二幕","rawCount":"28条非互斥事件","rawActXp":"79550","rawTotal":"114550","claimedLevel":"Lv.14","compactLevel":19,"selectedActXp":43010,"grossSelectedXp":57710,"netSelectedXp":57110,"selectedLevel":14,"selectedCount":28,"notes":"全清雷文斯三索姆与荒野事件，排除互斥备选线（A2-INN-03、A2-SHF-03），精确落位 Lv.14。"},{"id":"MUTEX-A1-GROVE-VS-GOBLIN","label":"翠绿林地保卫线 vs 协助明萨拉屠杀林地线","type":"永久互斥组","act":"第一幕","rawCount":"A1-GOB-02/03/04/05 vs A1-GOB-06","rawActXp":"二选一","rawTotal":"不叠加","claimedLevel":"-","compactLevel":null,"selectedActXp":null,"grossSelectedXp":null,"netSelectedXp":null,"selectedLevel":null,"selectedCount":null,"notes":"同一周目仅可结算保卫林地线或屠杀林地线其一；若屠杀林地前已暗杀部分地精首领，仅按实际击杀项补差，不得双线全额叠加。"},{"id":"MUTEX-A1-KARLACH-ANDERS","label":"助卡菈克杀安德斯 vs 替安德斯杀卡菈克","type":"永久互斥组","act":"第一幕","rawCount":"A1-RSN-01 vs A1-RSN-01B","rawActXp":"二选一","rawTotal":"不叠加","claimedLevel":"-","compactLevel":null,"selectedActXp":null,"grossSelectedXp":null,"netSelectedXp":null,"selectedLevel":null,"selectedCount":null,"notes":"晋升之路二选一冲突，命中同一事件池仅发 1 次奖励。"},{"id":"MUTEX-A1-SPAW-VS-GLUT","label":"蕈人王斯伯线 vs 格拉特夺权线","type":"永久互斥组","act":"第一幕","rawCount":"A1-UD-02 vs A1-UD-02B","rawActXp":"二选一","rawTotal":"不叠加","claimedLevel":"-","compactLevel":null,"selectedActXp":null,"grossSelectedXp":null,"netSelectedXp":null,"selectedLevel":null,"selectedCount":null,"notes":"灰矮人清剿后若格拉特发动叛变，仅作单次分支结算，不重复发放双倍阵营任务XP。"},{"id":"MUTEX-A2-ISOBEL","label":"保卫伊索贝尔 vs 协助马库斯掳走伊索贝尔","type":"永久互斥组","act":"第二幕","rawCount":"A2-INN-02 vs A2-INN-03","rawActXp":"二选一","rawTotal":"不叠加","claimedLevel":"-","compactLevel":null,"selectedActXp":null,"grossSelectedXp":null,"netSelectedXp":null,"selectedLevel":null,"selectedCount":null,"notes":"旅店二楼冲突仅结算一次（保卫成功或陷落掳走二选一）。"},{"id":"MUTEX-A2-NIGHTSONG","label":"释放艾琳女士 vs 黑暗法官击杀/交出艾琳","type":"永久互斥组","act":"第二幕","rawCount":"A2-SHF-01/02 vs A2-SHF-03","rawActXp":"二选一","rawTotal":"不叠加","claimedLevel":"-","compactLevel":null,"selectedActXp":null,"grossSelectedXp":null,"netSelectedXp":null,"selectedLevel":null,"selectedCount":null,"notes":"堕影冥界终局抉择仅结算一条结果；若在试炼场已提前击杀巴萨扎尔，冥界内不再触发 A2-SHF-01。"},{"id":"NON-MUTEX-UD-PASS","label":"幽暗地域与山隘双向折返探索","type":"非互斥折返声明","act":"第一幕","rawCount":"A1-UD-01~A1-GRY-04 与 A1-PAT-01~A1-PAS-03","rawActXp":"允许全拿","rawTotal":"可叠加","claimedLevel":"-","compactLevel":null,"selectedActXp":null,"grossSelectedXp":null,"netSelectedXp":null,"selectedLevel":null,"selectedCount":null,"notes":"【明确禁止设为永久互斥】玩家可先清幽暗地域与复仇之炉，再折返山隘探索养育间（或反之），直至进入堕影冥界前均可自由折返。"},{"id":"SH-GLOBAL-NONCOMBAT-KILL","label":"交涉/潜行/非致命击晕后再补刀防重（含明萨拉击晕）","type":"共享防重池","act":"一至二幕","rawCount":"所有带 共享奖励ID 的事件（含 A1-GOB-03、A2-ENT-02、A2-RTH-02/03/04、A2-COL-02）","rawActXp":"单池单次","rawTotal":"不叠加","claimedLevel":"-","compactLevel":null,"selectedActXp":null,"grossSelectedXp":null,"netSelectedXp":null,"selectedLevel":null,"selectedCount":null,"notes":"通过谈判、欺骗、潜入、劝降或非致命击晕解决目标时全额发放该事件奖励；事后回头补刀击杀同一批敌人/首领不再重复发放XP。"},{"id":"SH-A2-MNR-PRECLEAR","label":"月出之塔提前暗杀削弱 vs 正面攻塔总攻防重","type":"共享防重池","act":"第二幕","rawCount":"A2-MNR-04 与 A2-AST-01","rawActXp":"按池扣减","rawTotal":"不叠加","claimedLevel":"-","compactLevel":null,"selectedActXp":null,"grossSelectedXp":null,"netSelectedXp":null,"selectedLevel":null,"selectedCount":null,"notes":"攻塔前逐间潜行清理的敌军与泽瑞尔直接计入月出之塔战斗池，攻塔战不再为已阵亡敌军重复发奖，同时完整保留玩家的提前削弱优势。"}],"source":[{"name":"03_第一二章经验事件正式表.json","sha256":"a85cde59813fcbbb5a0fa63d3fc3bffbc65ccdcdaada9bed2f38910b7578ce3f"},{"name":"04_经验互斥与共享奖励.csv","sha256":"4396d8af91ceb01bda2d3f84728d691b6aa9c7d13ee42e0d850c000970825ffa"}]});

function xpThreshold(level, rules) {
  return rules.xpTable.find(item => item.level === level)?.nextXp ?? 0;
}

function settleExperience(actor, rules) {
  const levelLimit = growthLevelLimit(rules);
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


const wowSpecies=[{"id":"wow_dracthyr","label":"龙希尔","name":"龙希尔（Dracthyr · D&D×WoW）","kind":"龙类","size":"中型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:e6d4193a1de1ed55","facts":["【滑翔翼】被动。处于原生龙形态且未失能时，计算坠落伤害减免至多100尺，每下降1尺可水平滑翔2尺。","【天生武器(翼尾推击)】附赠动作。处于原生龙形态时，可用附赠动作以双翼或长尾发动徒手打击的推撞(Shove)选项。","【幻容形态】魔法动作。在原生龙形态与建卡时选定的类人幻容外观间切换；装备与游戏数值保持不变(生物类型仍为龙类)。","【龙翼飞行】5级；附赠动作，1次／长休。处于原生龙形态时，获得等同于步行速度(30尺)的飞行速度，持续10分钟。","幻容与原生外形仅切换形态；不变更装备、职业、变量中的种族或龙类身份。"],"branches":[],"spells":[]},{"id":"wow_draenei","label":"德莱尼","name":"德莱尼（Draenei · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":["INT","WIS","CHA"],"legacyId":"ext:ea769e391e15935c","facts":["【艾瑞达血统】血统施法，各法术长休免费1次；有合适法术位时可用法术位另施。选定一个血统，获得对应伤害抗性和角色1／3／5级的血统法术。","【英雄气概】触发，无需动作，1次／短休或长休。当你施放艾瑞达血统赋予的法术且当前没有英雄激励时，立刻获得英雄激励。"],"branches":[{"id":"wow_sub_draenei_std","label":"德莱尼（标准）","sourceName":"Draenei","aliases":["德莱尼(标准)","标准德莱尼","圣光流亡者"],"facts":["黯蚀伤害抗性。"],"spells":[{"name":"维生术","en":"Spare the Dying","level":1,"rank":0,"summary":"动作；令一个生命值为0且仍活着的目标稳定；不恢复生命值。"},{"name":"治愈真言","en":"Healing Word","level":3,"rank":1},{"name":"医疗祷言","en":"Prayer of Healing","level":5,"rank":2,"summary":"施法10分钟；30尺内至多5名能停留全程的生物各恢复2d8并获得短休效果；同一目标长休前不能再次从此法术受益。每升一环治疗+1d8（本卡按2024版改编）。"}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_lightforged","label":"光铸德莱尼","sourceName":"Lightforged","aliases":["光铸分支"],"facts":["光耀伤害抗性。"],"spells":[{"name":"圣火术","en":"Sacred Flame","level":1,"rank":0},{"name":"曳光弹","en":"Guiding Bolt","level":3,"rank":1},{"name":"支援术","en":"Aid","level":5,"rank":2}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_krokul","label":"破碎者（克罗库）","sourceName":"Krokul","aliases":["破碎者(克罗库)","破碎者"],"facts":["毒素伤害抗性。"],"spells":[{"name":"毒气喷溅","en":"Poison Spray","level":1,"rank":0},{"name":"致病射线","en":"Ray of Sickness","level":3,"rank":1,"summary":"动作；60尺，远程法术攻击，命中造成2d8毒素伤害并使目标中毒至施法者下回合结束；每升一环伤害+1d8（本卡按2024版改编）。"},{"name":"人类定身术","en":"Hold Person","level":5,"rank":2}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_manari","label":"悔罪艾瑞达（玛纳瑞）","sourceName":"Man'ari","aliases":["悔罪艾瑞达(玛纳瑞)","悔罪艾瑞达"],"facts":["火焰伤害抗性。"],"spells":[{"name":"火焰箭","en":"Fire Bolt","level":1,"rank":0},{"name":"炼狱叱喝","en":"Hellish Rebuke","level":3,"rank":1},{"name":"黑暗术","en":"Darkness","level":5,"rank":2}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"}],"spells":[]},{"id":"wow_dwarf","label":"矮人（艾泽拉斯）","name":"矮人（艾泽拉斯）","kind":"类人生物","size":"中型","speed":30,"darkvision":120,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":"bg3_dwarf","verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":null,"facts":["【矮人韧性】被动。毒素伤害抗性；对抗中毒状态的豁免具有优势。","【矮人坚韧】被动，按角色总等级。最大生命值+1，此后每次升级最大生命值额外+1。","【石艺(震颤感知)】附赠动作，熟练加值次／长休。接触石质表面时获得60尺震颤感知，持续10分钟。"],"branches":[],"spells":[]},{"id":"wow_earthen","label":"土灵","name":"土灵（Earthen · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":120,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:7a50654fd135114a","facts":["【艾泽里特涌动】攻击动作中替换一次攻击，熟练加值次／长休。15尺锥形：选定目标恢复等量生命值，其余目标敏捷豁免，失败受等量光耀伤害，成功减半。 替换一次攻击；敏捷豁免DC=8＋体质调整值＋熟练加值；伤害／治疗骰1d10，角色5／11／17级分别为2／3／4d10。","【土灵韧性】被动。毒素抗性且对抗中毒豁免具有优势。","【摄取矿物】被动。不会因营养不良(malnutrition)获得力竭。","【静谧冥思】被动，短休。短休消耗生命骰回血时，每颗生命骰额外+1 生命值。"],"branches":[],"spells":[]},{"id":"wow_elf","label":"精灵（艾泽拉斯）","name":"精灵（艾泽拉斯）","kind":"类人生物","size":"中型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":["INT","WIS","CHA"],"legacyId":null,"facts":["【精类血统】被动。对抗魅惑状态的豁免具有优势。","【敏锐感官】被动。获得洞悉、察觉或求生三选一技能熟练。","【出神】被动，长休。无需睡眠，4小时清醒冥想完成长休。"],"branches":[{"id":"wow_sub_night_elf","label":"暗夜精灵","sourceName":"Night Elf","aliases":[],"facts":["获得隐匿熟练；在微光或黑暗中可用附赠动作躲藏。"],"spells":[{"name":"大步奔行","en":"Longstrider","level":3,"rank":1},{"name":"行动无踪","en":"Pass Without Trace","level":5,"rank":2}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_blood_elf","label":"血精灵","sourceName":"Blood Elf","aliases":[],"facts":["以魔法伎俩为默认种族戏法；原版长休更换法师戏法由DM裁定。"],"spells":[{"name":"魔法伎俩","en":"Prestidigitation","level":1,"rank":0},{"name":"侦测魔法","en":"Detect Magic","level":3,"rank":1,"summary":"动作或仪式；专注，至多10分钟；感应30尺内魔法，随后用动作察看可见魔法灵光及学派。既不鉴定属性也不揭露诅咒。"},{"name":"奥术活力","en":"Arcane Vigor","level":5,"rank":2,"summary":"附赠动作，自身；消耗至多2颗未用生命骰，恢复掷骰总和＋施法属性调整值的生命值；每升一环可多用1颗生命骰。"}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_high_elf","label":"高等精灵（奎尔多雷）","sourceName":"High Elf","aliases":["高等精灵(奎尔多雷)","高等精灵"],"facts":["以魔法伎俩为默认种族戏法；原版长休更换法师戏法由DM裁定。"],"spells":[{"name":"魔法伎俩","en":"Prestidigitation","level":1,"rank":0},{"name":"侦测魔法","en":"Detect Magic","level":3,"rank":1,"summary":"动作或仪式；专注，至多10分钟；感应30尺内魔法，随后用动作察看可见魔法灵光及学派。既不鉴定属性也不揭露诅咒。"},{"name":"迷踪步","en":"Misty Step","level":5,"rank":2}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_void_elf","label":"虚空精灵","sourceName":"Void Elf","aliases":[],"facts":["黑暗视觉替换为120尺，不累计。"],"spells":[{"name":"心灵鞭挞","en":"Mind Sliver","level":1,"rank":0},{"name":"熵蚀拥抱","en":"Entropic Embrace","level":3,"rank":1,"summary":"掷优势或劣势的两颗d20同点时以反应施展；持续1分钟，自动通过维持专注的体质豁免，轻度遮蔽。每回合一次，额外造成1d4黯蚀伤害或额外治疗1d4；每升一环增1d4。本卡改编，DM裁定。"},{"name":"迷踪步","en":"Misty Step","level":5,"rank":2}],"darkvision":120,"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_nightborne","label":"夜之子","sourceName":"Nightborne","aliases":[],"facts":["黑暗视觉替换为120尺，不累计。"],"spells":[{"name":"奥术脉冲","en":"Arcane Pulse","level":1,"rank":0,"summary":"动作，10尺灵光；体质豁免失败则受1d8力场伤害且速度−10尺至施法者下回合开始；角色5/11/17级伤害升为2/3/4d8。本卡改编，DM裁定。"},{"name":"妖火","en":"Faerie Fire","level":3,"rank":1},{"name":"黑暗术","en":"Darkness","level":5,"rank":2}],"darkvision":120,"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"}],"spells":[]},{"id":"wow_forsaken","label":"被遗忘者","name":"被遗忘者（Forsaken · D&D×WoW）","kind":"不死生物","size":"中型或小型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:227e21c007b7f37b","facts":["【亡者耐性】被动。获得黯蚀伤害抗性。","【永存之躯】被动。不会因脱水、营养不良或窒息获得力竭；免疫魔法睡眠，4小时清醒状态完成长休。","【亡灵之触】造成伤害时触发，1次／长休。造成伤害时附加熟练加值×d4点黯蚀伤害，并恢复等同于该额外伤害的生命值。","【被遗忘者的意志】被动。对抗魅惑与恐慌状态的豁免具有优势。","保留不死生物目标标签；是否适用治疗、复活、植入蝌蚪，依技能目标和剧情由DM判定，不默认免疫或阻断开局。"],"branches":[],"spells":[]},{"id":"wow_gnome","label":"侏儒（艾泽拉斯）","name":"侏儒（艾泽拉斯）","kind":"类人生物","size":"小型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":"bg3_gnome","verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":null,"facts":["【侏儒狡黠】被动。智力、感知、魅力豁免具有优势。","【岩侏儒血统】施法或制作。习得修复术与戏法术，并可制作微型发条装置(同2024 PHB岩侏儒)。"],"branches":[],"spells":[{"name":"修复术","en":"Mending","level":1,"rank":0},{"name":"魔法伎俩","en":"Prestidigitation","level":1,"rank":0}]},{"id":"wow_mechagnome","label":"机械侏儒","name":"机械侏儒（Mechagnome · D&D×WoW）","kind":"构装体","size":"小型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:920159b267748d66","facts":["【精密构造】掷出d20后触发，熟练加值次／长休。掷出d20检定后、得知结果前，结果额外+1d4。","【紧急安全机制】反应，1次／短休或长休。当你进入重伤(Bloodied)状态时，以反应消耗1颗生命骰并恢复掷骰+体质调整值(至少1)生命值。","【机械本质】被动。毒素抗性；对抗麻痹与中毒豁免优势；不因脱水、营养不良或窒息力竭。","【哨卫休眠】被动，长休。无需睡眠，6小时清醒低功耗状态完成长休。","【专精设计】被动。获得任意2项工具熟练。","保留构装生物目标标签；治疗、复活与开局依能力及剧情裁定，不同时获得普通侏儒特性。"],"branches":[],"spells":[]},{"id":"wow_goblin","label":"地精（艾泽拉斯）","name":"地精（艾泽拉斯）","kind":"类人生物","size":"小型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":"dnd5e_goblin","verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":null,"facts":["【精类血统】被动。对抗魅惑豁免具有优势。","【小个子之怒】造成伤害时触发，熟练加值次／长休。每回合1次，对体型大于你的生物造成伤害时附加等同熟练加值的同类型伤害。","【迅捷逃脱】附赠动作。每回合可用附赠动作执行撤离或躲藏。"],"branches":[],"spells":[]},{"id":"wow_haranir","label":"哈籁尼尔","name":"哈籁尼尔（Haranir · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":120,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":["INT","WIS","CHA"],"legacyId":"ext:cded52a77b099b77","facts":["【世界树之赐】被动。获得自然与求生两项技能熟练。","【哈籁尼尔魔法】施法，各法术长休免费1次；有合适法术位时可用法术位另施。1级习得德鲁伊伎俩与荆棘之鞭；3级常驻准备纠缠术；5级常驻准备荆棘丛生。"],"branches":[],"spells":[{"name":"德鲁伊伎俩","en":"Druidcraft","level":1,"rank":0},{"name":"荆棘之鞭","en":"Thorn Whip","level":1,"rank":0},{"name":"纠缠术","en":"Entangle","level":3,"rank":1},{"name":"荆棘丛生","en":"Spike Growth","level":5,"rank":2,"summary":"动作；150尺内20尺半径变为困难地形，专注至多10分钟；区域内每移动5尺受到2d4穿刺伤害。遮蔽、察觉与路径由DM判定。"}]},{"id":"wow_human","label":"人类（艾泽拉斯）","name":"人类（艾泽拉斯）","kind":"类人生物","size":"中型或小型","speed":30,"darkvision":0,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":"bg3_human","verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":null,"facts":["【足智多谋】被动，长休。完成长休时获得英雄激励。","【技艺娴熟】被动。获得任意1项技能熟练。","【多才多艺】被动。额外选择一项起源专长；没有自动授予的来源专长。","三项艾泽拉斯起源专长是可选资格，不是人类血统或自动赠送；同次种族专长选择只选一项。"],"branches":[],"spells":[]},{"id":"wow_orc","label":"兽人（艾泽拉斯）","name":"兽人（艾泽拉斯）","kind":"类人生物","size":"中型","speed":30,"darkvision":120,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":"dnd5e_orc","verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":null,"facts":["【肾上腺素冲刺】附赠动作，熟练加值次／短休或长休。附赠动作执行疾走，并获得等同于熟练加值的临时生命值。","【坚韧不屈】生命值降至0时触发，1次／长休。生命值降至0但未即死时改为降至1点。"],"branches":[],"spells":[]},{"id":"wow_pandaren","label":"熊猫人","name":"熊猫人（Pandaren · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:c0781e232036f15b","facts":["【弹性体格】被动。仅对坠落造成的钝击伤害具有抗性。","【内心平静】被动，短休。短休消耗生命骰回血时，每颗生命骰额外+1 生命值。","【震山掌】近战命中时触发。你回合内以近战攻击命中某生物时，该生物本回合剩余时间内无法对你的移动发动借机攻击。"],"branches":[],"spells":[]},{"id":"wow_tauren","label":"牛头人","name":"牛头人（Tauren · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":0,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:3bd4964969faf02d","facts":["【巨角】攻击。徒手打击造成1d6+力量调整值点穿刺伤害。","【顶角冲刺】附赠动作。执行疾走并移动至少20尺后，以附赠动作发动1次徒手打击。","【重角顶撞】附赠动作。以攻击动作近战命中后，用附赠动作以巨角将5尺内目标推离至多10尺。","这是艾泽拉斯牛头人，不使用费伦米诺陶牛头人的种族包。","若牛头人血统能力要求豁免，DC=8＋熟练加值＋选定的力量、体质或感知调整值（本卡改编；DM裁定）。"],"branches":[{"id":"wow_sub_tauren_mulgore","label":"莫高雷牛头人","sourceName":"Mulgore","aliases":["雷霆崖氏族"],"facts":["战争践踏：替换1次攻击，5尺光环体质豁免失败者震慑至本回合结束(倒地/飞行/攀爬/游泳时不可用)。"],"spells":[],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_tauren_highmountain","label":"至高岭牛头人","sourceName":"Highmountain","aliases":["至高岭分支"],"facts":["蛮牛冲锋：动作移动不引发借机并穿越敌人，中型及以下力量豁免失败受熟练加值+力量伤害并倒地(每目标每回合1次)。"],"spells":[],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_tauren_taunka","label":"牦牛人（诺森德）","sourceName":"Taunka","aliases":["牦牛人(诺森德)","牦牛人"],"facts":["AC+1 且获得寒冷伤害抗性。"],"spells":[],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"}],"spells":[]},{"id":"wow_troll","label":"巨魔（艾泽拉斯）","name":"巨魔（Troll · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:dec6833492d13f4b","facts":["【狂暴血性】被动。处于重伤(Bloodied，生命值≤一半)状态时，所有攻击检定具有优势。","【巨魔再生】被动，短休。短休消耗生命骰回血时，直接取骰面最大值(+体质调整值)而非掷骰。","这是艾泽拉斯的类人巨魔；不继承费伦怪物的再生、弱点与敌档。"],"branches":[{"id":"wow_sub_troll_darkspear","label":"暗矛巨魔（丛林巨魔）","sourceName":"Darkspear","aliases":["暗矛巨魔(丛林巨魔)","暗矛巨魔","暗矛氏族"],"facts":["执行疾走时，本回合无视冰雪/碎石/积雪/灌木等困难地形额外移动消耗。"],"spells":[],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_troll_zandalari","label":"赞达拉巨魔","sourceName":"Zandalari","aliases":["赞达拉氏族"],"facts":["d20检定掷出自然1时，本回合结束获得英雄激励。"],"spells":[],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_troll_amani","label":"阿曼尼巨魔（森林巨魔）","sourceName":"Amani","aliases":["阿曼尼巨魔(森林巨魔)","阿曼尼巨魔"],"facts":["消耗英雄激励时恢复1颗已消耗的生命骰。"],"spells":[],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"}],"spells":[]},{"id":"wow_vulpera","label":"狐人（沃顿）","name":"狐人（Vulpera · D&D×WoW）","kind":"类人生物","size":"小型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:ceb0b5fc23833dbd","facts":["【火焰抗性】被动。获得火焰伤害抗性。","【趋吉避凶】首度受伤时触发，每战掷先攻后一次。掷出先攻后首次受到伤害时，使该伤害减少等同于你角色等级的数值(最低降至0)。","【狐人灵巧】被动。可穿过体型比你大一档的生物占据的空间(不可停留在其空间内)。"],"branches":[],"spells":[]},{"id":"wow_worgen","label":"狼人（吉尔尼斯）","name":"狼人（Worgen · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:414f13d6c1db2be0","facts":["【疾步夜行】附赠动作，熟练加值次／长休。变身为狼人形态持续1分钟(可附赠动作解除)，获2×熟练加值临时生命值；变身期间移速+10尺、获黯蚀抗性，且当敌人于5尺内结束回合时可以反应移动至多10尺不引发借机。","【本能变身】掷先攻时触发，无需动作，与疾步夜行共池。掷出先攻时若仍有疾步夜行次数，可不耗动作直接消耗1次进入狼人形态。","主动开启疾步夜行与掷先攻时本能开启用同一池，每次变身仅扣一次；外形变化不改种族或职业。"],"branches":[],"spells":[]}], wowOriginFeats=[{"id":"azeroth_origin_wow_sub_kultiran","name":"海洋之子","tag":"艾泽拉斯起源","cost":0,"summary":"本卡改编 · 游泳速度30尺；屏息时间2+体质调整值分钟（最少1分钟）。","wowOrigin":true},{"id":"azeroth_origin_wow_sub_arathi","name":"阿拉希血统","tag":"艾泽拉斯起源","cost":0,"summary":"本卡改编 · 魅惑豁免优势；昏迷豁免失败可改为成功（1d4长休恢复）。","wowOrigin":true},{"id":"azeroth_origin_wow_sub_stormwind","name":"求生意志","tag":"艾泽拉斯起源","cost":0,"summary":"本卡改编 · 你回合内可无视失能状态（非昏迷），并承受1级力竭。","wowOrigin":true}];
// Azeroth rows are projected from explicitly selected identities, never from loose Chinese prefixes.
const wowNorm=v=>String(v??'').normalize('NFKC').trim().toLowerCase();
function wowIdentity(value,subrace=''){
 const text=wowNorm(value);
 for(const r of wowSpecies){
  const names=[r.name,r.id,r.label].map(wowNorm);
  const base=names.find(n=>text===n || text.startsWith(n+'(')&&text.endsWith(')'));
  if(base){
   const sub=wowNorm(subrace)||text.slice(base.length+1,-1);
   const b=r.branches.find(x=>[x.id,x.label,...x.aliases].map(wowNorm).includes(sub));
   return {r,b,unmapped:sub&&!b?sub:''};
  }
 }
 const matches=wowSpecies.flatMap(r=>r.branches.filter(b=>wowNorm(b.id)===text).map(b=>({r,b,unmapped:''})));
 return matches[0]??null;
}
const wowPb=actor=>Math.ceil(Math.min(20,Math.max(1,Number(actor?.等级)||1))/4)+1;
function wowRaceRows(actor){
 const info=wowIdentity(actor?.种族);
 if(!info)return null;
 const {r,b}=info;
 const m=(name,max=1,rest='长休',aliases=[],min=1)=>({name,level:min,rest,aliases,max,isSpell:false,wow:true});
 const spellAbility={'wow_draenei':'感知','wow_elf':'智力','wow_gnome':'智力','wow_haranir':'感知'}[r.id];
 const spells=[...r.spells,...(b?.spells??[])].map(s=>({...s,ability:spellAbility,rest:'长休',max:1,isSpell:true,unlimited:s.rank===0,wow:true, detail:s.summary??''}));
 const pb=wowPb(actor);
 const act={
  wow_dracthyr:[m('龙翼飞行',1,'长休',[],5)],
  wow_draenei:[{...m('英雄气概',1,'短休'),unmanaged:true,detail:'按血统施法触发；激励与次数由 DM 记账。'}],
  wow_dwarf:[m('石艺',pb,'长休',['震颤感知'])],
  wow_earthen:[m('艾泽里特涌动',pb)],
  wow_forsaken:[m('亡灵之触')],
  wow_mechagnome:[m('精密构造',pb),{...m('紧急安全机制',1,'短休'),unmanaged:true,detail:'反应、生命骰消耗、回血与该次数一起由 DM 裁定。'}],
  wow_goblin:[m('小个子之怒',pb)],
  wow_orc:[m('肾上腺素冲刺',pb,'短休'),m('坚韧不屈')],
  wow_worgen:[m('疾步夜行',pb,'长休',['本能变身'])],
 }[r.id]??[];
 return [...spells,...act];
}
function wowRenderFacts(actor){
 const info=wowIdentity(actor?.种族);if(!info)return null;
 const {r,b,unmapped}=info;
 return ['艾泽拉斯／'+r.label+(b?' · '+b.label:'')+'；'+r.kind+'、'+r.size+'；步行 '+r.speed+' 尺'+(r.darkvision?'；黑暗视觉 '+r.darkvision+' 尺（非魔法黑暗）':''),
 ...r.facts,...(b?.facts??[]),
 ...(r.branches.length&&!b?['此旧记录未对应可核血统，保留身份，不自动授予新血统能力。']:[]),
 ...(['龙类','不死生物','不死','构装体','构装'].includes(r.kind)?['类型条件按所用能力或法术文本裁定；种族不改写蝌蚪、营地服务和已发生的复活剧情。']:[]),
 ...(r.id==='wow_worgen'||r.id==='wow_dracthyr'?['幻容或变身仅改变当前表现及相应效果；不得改写种族、职业、装备或剧情。']:[]),
 ...(r.spells.length||b?.spells.length?['血统法术按角色总等级解锁；1级戏法不计次数；3/5级分别有一次长休免费施放，也可另用相应法术位。默认施法属性属本卡改编；不并入职业已知配额。']:[])];
}
function wowCheckMode(race,check){
 const info=wowIdentity(race);if(!info)return null;
 if(/^(智力|感知|魅力)豁免$/u.test(check)&&info.r.id==='wow_gnome')return '艾泽拉斯岩侏儒狡黠';
 if(check==='毒素豁免'&&['wow_dwarf','wow_earthen','wow_mechagnome'].includes(info.r.id))return '艾泽拉斯种族：对抗中毒优势';
 if(check==='麻痹豁免'&&info.r.id==='wow_mechagnome')return '机械本质：对抗麻痹优势';
 if(check==='魅惑豁免'&&['wow_forsaken','wow_elf','wow_goblin'].includes(info.r.id))return '艾泽拉斯种族：对抗魅惑优势';
 if(check==='恐惧豁免'&&info.r.id==='wow_forsaken')return '被遗忘者的意志：对抗恐慌优势';
 return null;
}
function wowRacialSpell(actor,item){
 const n=wowNorm(item?.plainName??item?.name).split('(')[0];
 return (wowRaceRows(actor)??[]).find(s=>s.isSpell&&s.level<=Math.max(1,Number(actor?.等级)||1)&&
   wowNorm(s.name)===n);
}

const b2Profiles=[{"race":"人类","subrace":"标准人类","raceId":"bg3:human","branchId":"bg3:human:human","sourceRaceId":"bg3_human","sourceBranchId":null,"aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","建卡额外自选一项技能熟练；负重上限提高25%（DM裁定）。","武器熟练：长矛、长枪、戟、长柄刀。","护甲熟练：轻甲、盾牌。"],"summary":["建卡额外自选一项技能熟练；负重上限提高25%（DM裁定）。"],"extra":[],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":["长矛","长枪","戟","长柄刀"],"armorProficiencies":["轻甲","盾牌"],"skillProficiencies":{},"flexibleSkills":1,"saveAdvantages":[],"resistances":[],"breath":null},{"race":"精灵","subrace":"高精灵","raceId":"bg3:elf","branchId":"bg3:elf:high-elf","sourceRaceId":"bg3_elf","sourceBranchId":"sub_elf_high","aliases":["高等精灵"],"facts":["中型／移动 9 米；黑暗视觉 12 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","武器熟练：长剑、短剑、长弓、短弓。","察觉熟练。","任选一个法师戏法作为种族戏法，使用智力而不占职业配额。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。"],"extra":["任选一个法师戏法作为种族戏法，使用智力而不占职业配额。"],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["长剑","短剑","长弓","短弓"],"armorProficiencies":[],"skillProficiencies":{"察觉":1},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"精灵","subrace":"木精灵","raceId":"bg3:elf","branchId":"bg3:elf:wood-elf","sourceRaceId":"bg3_elf","sourceBranchId":"sub_elf_wood","aliases":[],"facts":["中型／移动 10.5 米；黑暗视觉 12 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","武器熟练：长剑、短剑、长弓、短弓。","察觉熟练。","自然掩护：隐匿熟练。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。"],"extra":["自然掩护：隐匿熟练。"],"speed":10.5,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["长剑","短剑","长弓","短弓"],"armorProficiencies":[],"skillProficiencies":{"察觉":1,"隐匿":1},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"卓尔","subrace":"罗丝誓约卓尔","raceId":"bg3:drow","branchId":"bg3:drow:lolth-sworn","sourceRaceId":"bg3_drow","sourceBranchId":"sub_drow_lolth","aliases":["罗丝誓约","罗丝宣誓卓尔"],"facts":["中型／移动 9 米；黑暗视觉 24 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","舞光术1级；妖火3级、黑暗术5级，各自长休恢复。三个血统法术用魅力、均需专注。","武器熟练：刺剑、短剑、手弩。","察觉熟练。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","舞光术1级；妖火3级、黑暗术5级，各自长休恢复。三个血统法术用魅力、均需专注。"],"extra":[],"speed":9,"darkvision":24,"vision":"黑暗视觉 24 米","size":"中型","weaponProficiencies":["刺剑","短剑","手弩"],"armorProficiencies":[],"skillProficiencies":{"察觉":1},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"卓尔","subrace":"席德瑞恩卓尔","raceId":"bg3:drow","branchId":"bg3:drow:seldarine","sourceRaceId":"bg3_drow","sourceBranchId":"sub_drow_seldarine","aliases":["席尔德琳卓尔","席德瑞恩","席德瑞恩的卓尔"],"facts":["中型／移动 9 米；黑暗视觉 24 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","舞光术1级；妖火3级、黑暗术5级，各自长休恢复。三个血统法术用魅力、均需专注。","武器熟练：刺剑、短剑、手弩。","察觉熟练。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","舞光术1级；妖火3级、黑暗术5级，各自长休恢复。三个血统法术用魅力、均需专注。"],"extra":[],"speed":9,"darkvision":24,"vision":"黑暗视觉 24 米","size":"中型","weaponProficiencies":["刺剑","短剑","手弩"],"armorProficiencies":[],"skillProficiencies":{"察觉":1},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"半精灵","subrace":"半高精灵","raceId":"bg3:half-elf","branchId":"bg3:half-elf:high-half-elf","sourceRaceId":"bg3_half_elf","sourceBranchId":"sub_halfelf_high","aliases":["高等半精灵"],"facts":["中型／移动 9 米；黑暗视觉 12 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","武器熟练：长矛、长枪、戟、长柄刀。","护甲熟练：轻甲、盾牌。","任选一个法师戏法作为种族戏法，使用智力而不占职业配额。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。"],"extra":["任选一个法师戏法作为种族戏法，使用智力而不占职业配额。"],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["长矛","长枪","戟","长柄刀"],"armorProficiencies":["轻甲","盾牌"],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"半精灵","subrace":"半木精灵","raceId":"bg3:half-elf","branchId":"bg3:half-elf:wood-half-elf","sourceRaceId":"bg3_half_elf","sourceBranchId":"sub_halfelf_wood","aliases":["木半精灵"],"facts":["中型／移动 10.5 米；黑暗视觉 12 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","武器熟练：长矛、长枪、戟、长柄刀。","护甲熟练：轻甲、盾牌。","自然掩护：隐匿熟练。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。"],"extra":["自然掩护：隐匿熟练。"],"speed":10.5,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["长矛","长枪","戟","长柄刀"],"armorProficiencies":["轻甲","盾牌"],"skillProficiencies":{"隐匿":1},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"半精灵","subrace":"半卓尔","raceId":"bg3:half-elf","branchId":"bg3:half-elf:drow-half-elf","sourceRaceId":"bg3_half_elf","sourceBranchId":"sub_halfelf_drow","aliases":["卓尔半精灵"],"facts":["中型／移动 9 米；黑暗视觉 12 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","武器熟练：长矛、长枪、戟、长柄刀。","护甲熟练：轻甲、盾牌。","舞光术1级；妖火3级、黑暗术5级，各自长休恢复。三个血统法术用魅力、均需专注；不继承卓尔武器熟练或卓尔视觉。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。"],"extra":["舞光术1级；妖火3级、黑暗术5级，各自长休恢复。三个血统法术用魅力、均需专注；不继承卓尔武器熟练或卓尔视觉。"],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["长矛","长枪","戟","长柄刀"],"armorProficiencies":["轻甲","盾牌"],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"矮人","subrace":"黄金矮人","raceId":"bg3:dwarf","branchId":"bg3:dwarf:gold","sourceRaceId":"bg3_dwarf","sourceBranchId":"sub_dwarf_gold","aliases":["金矮人"],"facts":["中型／移动 7.5 米；黑暗视觉 12 米。","矮人韧性：毒素抗性，对抗中毒豁免优势。","武器熟练：战斧、手斧、轻锤、战锤。","最大生命值每角色等级额外+1。"],"summary":["矮人韧性：毒素抗性，对抗中毒豁免优势。"],"extra":["最大生命值每角色等级额外+1。"],"speed":7.5,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["战斧","手斧","轻锤","战锤"],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["中毒"],"resistances":["毒素"],"breath":null},{"race":"矮人","subrace":"盾矮人","raceId":"bg3:dwarf","branchId":"bg3:dwarf:shield","sourceRaceId":"bg3_dwarf","sourceBranchId":"sub_dwarf_shield","aliases":[],"facts":["中型／移动 7.5 米；黑暗视觉 12 米。","矮人韧性：毒素抗性，对抗中毒豁免优势。","武器熟练：战斧、手斧、轻锤、战锤。","护甲熟练：轻甲、中甲。","额外具备轻甲和中甲熟练。"],"summary":["矮人韧性：毒素抗性，对抗中毒豁免优势。"],"extra":["额外具备轻甲和中甲熟练。"],"speed":7.5,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["战斧","手斧","轻锤","战锤"],"armorProficiencies":["轻甲","中甲"],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["中毒"],"resistances":["毒素"],"breath":null},{"race":"矮人","subrace":"灰矮人（杜尔加）","raceId":"bg3:dwarf","branchId":"bg3:dwarf:duergar","sourceRaceId":"bg3_dwarf","sourceBranchId":"sub_dwarf_duergar","aliases":["灰矮人","杜尔加"],"facts":["中型／移动 7.5 米；黑暗视觉 24 米。","矮人韧性：毒素抗性，对抗中毒豁免优势。","武器熟练：战斧、手斧、轻锤、战锤。","灰矮人变巨术：3级，自身动作、不需专注、长休恢复。灰矮人隐形术：5级，自身动作、专注至长休，战斗中每场一次，非战斗不限次。攻击、另行施法、使用动作或附赠动作、操作物品、受到伤害会破隐。"],"summary":["矮人韧性：毒素抗性，对抗中毒豁免优势。"],"extra":["灰矮人变巨术：3级，自身动作、不需专注、长休恢复。灰矮人隐形术：5级，自身动作、专注至长休，战斗中每场一次，非战斗不限次。攻击、另行施法、使用动作或附赠动作、操作物品、受到伤害会破隐。"],"speed":7.5,"darkvision":24,"vision":"黑暗视觉 24 米","size":"中型","weaponProficiencies":["战斧","手斧","轻锤","战锤"],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["中毒","幻术","魅惑","麻痹"],"resistances":["毒素"],"breath":null},{"race":"半身人","subrace":"轻足半身人","raceId":"bg3:halfling","branchId":"bg3:halfling:lightfoot","sourceRaceId":"bg3_halfling","sourceBranchId":"sub_halfling_lightfoot","aliases":[],"facts":["小型／移动 7.5 米；无黑暗视觉。","半身人幸运：攻击、属性检定或豁免掷出自然1时重掷，必须采用新结果。","无畏：对抗恐慌豁免优势。","隐匿检定优势。"],"summary":["半身人幸运：攻击、属性检定或豁免掷出自然1时重掷，必须采用新结果。","无畏：对抗恐慌豁免优势。"],"extra":["隐匿检定优势。"],"speed":7.5,"darkvision":0,"vision":"无黑暗视觉","size":"小型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["恐慌"],"resistances":[],"breath":null},{"race":"半身人","subrace":"壮心半身人","raceId":"bg3:halfling","branchId":"bg3:halfling:strongheart","sourceRaceId":"bg3_halfling","sourceBranchId":"sub_halfling_strongheart","aliases":[],"facts":["小型／移动 7.5 米；无黑暗视觉。","半身人幸运：攻击、属性检定或豁免掷出自然1时重掷，必须采用新结果。","无畏：对抗恐慌豁免优势。","毒素抗性且对抗中毒豁免优势。"],"summary":["半身人幸运：攻击、属性检定或豁免掷出自然1时重掷，必须采用新结果。","无畏：对抗恐慌豁免优势。"],"extra":["毒素抗性且对抗中毒豁免优势。"],"speed":7.5,"darkvision":0,"vision":"无黑暗视觉","size":"小型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["恐慌","中毒"],"resistances":["毒素"],"breath":null},{"race":"侏儒","subrace":"森林侏儒","raceId":"bg3:gnome","branchId":"bg3:gnome:forest","sourceRaceId":"bg3_gnome","sourceBranchId":"sub_gnome_forest","aliases":[],"facts":["小型／移动 7.5 米；黑暗视觉 12 米。","侏儒狡黠：智力、感知、魅力豁免优势。","动物交谈：1级，自身动作，长休恢复1次，不耗法术位。"],"summary":["侏儒狡黠：智力、感知、魅力豁免优势。"],"extra":["动物交谈：1级，自身动作，长休恢复1次，不耗法术位。"],"speed":7.5,"darkvision":12,"vision":"黑暗视觉 12 米","size":"小型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["智力","感知","魅力"],"resistances":[],"breath":null},{"race":"侏儒","subrace":"地底侏儒（斯奈布力）","raceId":"bg3:gnome","branchId":"bg3:gnome:deep","sourceRaceId":"bg3_gnome","sourceBranchId":"sub_gnome_deep","aliases":["深地侏儒","地底侏儒","斯奈布力"],"facts":["小型／移动 7.5 米；黑暗视觉 24 米。","侏儒狡黠：智力、感知、魅力豁免优势。","隐匿检定优势。"],"summary":["侏儒狡黠：智力、感知、魅力豁免优势。"],"extra":["隐匿检定优势。"],"speed":7.5,"darkvision":24,"vision":"黑暗视觉 24 米","size":"小型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["智力","感知","魅力"],"resistances":[],"breath":null},{"race":"侏儒","subrace":"岩侏儒","raceId":"bg3:gnome","branchId":"bg3:gnome:rock","sourceRaceId":"bg3_gnome","sourceBranchId":"sub_gnome_rock","aliases":[],"facts":["小型／移动 7.5 米；黑暗视觉 12 米。","侏儒狡黠：智力、感知、魅力豁免优势。","历史双倍熟练。","历史检定双倍熟练，不与其他专精叠加。"],"summary":["侏儒狡黠：智力、感知、魅力豁免优势。"],"extra":["历史检定双倍熟练，不与其他专精叠加。"],"speed":7.5,"darkvision":12,"vision":"黑暗视觉 12 米","size":"小型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{"历史":2},"flexibleSkills":0,"saveAdvantages":["智力","感知","魅力"],"resistances":[],"breath":null},{"race":"提夫林","subrace":"阿斯蒙蒂斯提夫林","raceId":"bg3:tiefling","branchId":"bg3:tiefling:asmodeus","sourceRaceId":"bg3_tiefling","sourceBranchId":"sub_tief_asmodeus","aliases":[],"facts":["中型／移动 9 米；黑暗视觉 12 米。","地狱抗性：火焰伤害减半。","燃火术为戏法；炼狱叱喝3级、以魅力反应施放；黑暗术5级、需要专注。两项限次法术各自长休恢复。"],"summary":["地狱抗性：火焰伤害减半。"],"extra":["燃火术为戏法；炼狱叱喝3级、以魅力反应施放；黑暗术5级、需要专注。两项限次法术各自长休恢复。"],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["火焰"],"breath":null},{"race":"提夫林","subrace":"梅菲斯特提夫林","raceId":"bg3:tiefling","branchId":"bg3:tiefling:mephistopheles","sourceRaceId":"bg3_tiefling","sourceBranchId":"sub_tief_mephistopheles","aliases":[],"facts":["中型／移动 9 米；黑暗视觉 12 米。","地狱抗性：火焰伤害减半。","法师之手1级、短休恢复；燃烧之手3级、火焰之刃5级，各自长休恢复。火焰之刃用附赠动作施放、无需专注，血统版本的攻击固定使用魅力。"],"summary":["地狱抗性：火焰伤害减半。"],"extra":["法师之手1级、短休恢复；燃烧之手3级、火焰之刃5级，各自长休恢复。火焰之刃用附赠动作施放、无需专注，血统版本的攻击固定使用魅力。"],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["火焰"],"breath":null},{"race":"提夫林","subrace":"扎瑞尔提夫林","raceId":"bg3:tiefling","branchId":"bg3:tiefling:zariel","sourceRaceId":"bg3_tiefling","sourceBranchId":"sub_tief_zariel","aliases":[],"facts":["中型／移动 9 米；黑暗视觉 12 米。","地狱抗性：火焰伤害减半。","奇术1级。炽焰斩3级、烙印斩5级；两项限次法术各自长休恢复，需要专注。"],"summary":["地狱抗性：火焰伤害减半。"],"extra":["奇术1级。炽焰斩3级、烙印斩5级；两项限次法术各自长休恢复，需要专注。"],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["火焰"],"breath":null},{"race":"吉斯洋基人","subrace":"吉斯洋基人","raceId":"bg3:githyanki","branchId":"bg3:githyanki:githyanki","sourceRaceId":"bg3_githyanki","sourceBranchId":null,"aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","星界知识每长休一次：选择一项属性，其相关技能获得熟练直到长休。","灵能法师之手1级、隐形；强化跳跃3级；迷踪步5级。这三项各自长休恢复。","武器熟练：短剑、长剑、巨剑。","护甲熟练：轻甲、中甲。"],"summary":["星界知识每长休一次：选择一项属性，其相关技能获得熟练直到长休。","灵能法师之手1级、隐形；强化跳跃3级；迷踪步5级。这三项各自长休恢复。"],"extra":[],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":["短剑","长剑","巨剑"],"armorProficiencies":["轻甲","中甲"],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":[],"breath":null},{"race":"龙裔","subrace":"黑龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:black","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_black","aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","强酸抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["强酸抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["强酸"],"breath":{"damage":"强酸","shape":"直线","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"蓝龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:blue","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_blue","aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","闪电抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["闪电抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["闪电"],"breath":{"damage":"闪电","shape":"直线","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"黄铜龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:brass","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_brass","aliases":["黄铜色龙裔","Brass Dragonborn"],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","火焰抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["火焰抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["火焰"],"breath":{"damage":"火焰","shape":"直线","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"青铜龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:bronze","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_bronze","aliases":["青铜色龙裔","Bronze Dragonborn"],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","闪电抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["闪电抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["闪电"],"breath":{"damage":"闪电","shape":"直线","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"赤铜龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:copper","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_copper","aliases":["赤铜色龙裔","红铜龙裔","Copper Dragonborn"],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","强酸抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["强酸抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["强酸"],"breath":{"damage":"强酸","shape":"直线","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"金龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:gold","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_gold","aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","火焰抗性；动作吐息，5米锥形，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["火焰抗性；动作吐息，5米锥形，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["火焰"],"breath":{"damage":"火焰","shape":"锥形","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"绿龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:green","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_green","aliases":["绿色龙裔","Green Dragonborn"],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","毒素抗性；动作吐息，5米锥形，体质豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["毒素抗性；动作吐息，5米锥形，体质豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["毒素"],"breath":{"damage":"毒素","shape":"锥形","save":"体质","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"红龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:red","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_red","aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","火焰抗性；动作吐息，5米锥形，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["火焰抗性；动作吐息，5米锥形，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["火焰"],"breath":{"damage":"火焰","shape":"锥形","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"银龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:silver","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_silver","aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","寒冷抗性；动作吐息，5米锥形，体质豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["寒冷抗性；动作吐息，5米锥形，体质豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["寒冷"],"breath":{"damage":"寒冷","shape":"锥形","save":"体质","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"白龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:white","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_white","aliases":["白色龙裔","White Dragonborn"],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","寒冷抗性；动作吐息，5米锥形，体质豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["寒冷抗性；动作吐息，5米锥形，体质豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["寒冷"],"breath":{"damage":"寒冷","shape":"锥形","save":"体质","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"半兽人","subrace":"标准半兽人","raceId":"bg3:half-orc","branchId":"bg3:half-orc:half-orc","sourceRaceId":"bg3_half_orc","sourceBranchId":null,"aliases":[],"facts":["中型／移动 9 米；黑暗视觉 12 米。","坚韧不屈：生命降到0但未即死时留1点生命，每次长休一次。","近战武器重击额外投一枚武器骰，不翻倍。","威吓熟练。"],"summary":["坚韧不屈：生命降到0但未即死时留1点生命，每次长休一次。","近战武器重击额外投一枚武器骰，不翻倍。"],"extra":[],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{"威吓":1},"flexibleSkills":0,"saveAdvantages":[],"resistances":[],"breath":null}];
// Exact original-game lineage keys; excludes extended PHB/MPMM and imported Azeroth identities.
const b2Norm=s=>String(s??'').normalize('NFKC').trim().toLowerCase();
function b2Core(value,sub=''){
 const raw=b2Norm(value),branch=b2Norm(sub);
 if(!raw)return null;
 const selected=b2Profiles.find(p=>p.subrace&&raw===b2Norm(p.race)+'('+b2Norm(p.subrace)+')');
 if(selected&&(!branch||[selected.subrace,...(selected.aliases??[])].some(n=>b2Norm(n)===branch)))return selected;
 const exact=b2Profiles.filter(p=>b2Norm(p.race)===raw);
 const same=(p,s)=>[p.subrace,...(p.aliases??[])].some(n=>b2Norm(n)===s);
 if(exact.length){
  if(branch)return exact.find(p=>same(p,branch))??null;
  if(exact.length===1)return exact[0];
  return null;
 }
 const suffix=b2Profiles.find(p=>p.subrace&&raw.startsWith(b2Norm(p.race)+'(')&&raw.endsWith(')')&&same(p,raw.slice(b2Norm(p.race).length+1,-1)));
 if(suffix&&(!branch||same(suffix,branch)))return suffix;
 const single=b2Profiles.filter(p=>p.subrace&&same(p,raw));
 return !branch&&single.length===1?single[0]:null;
}
const b2Skills=(race,sub)=>b2Core(race,sub)?.skillProficiencies??{};
const b2Invis={key:'种族·隐形术',focus:'灰矮人隐形',origin:'种族·隐形术'};
const b2Concentration={
 '种族·舞光术':{name:'舞光术',rounds:10},
 '种族·妖火':{name:'妖火',rounds:10},
 '种族·黑暗术':{name:'黑暗术',rounds:10},
 '种族·炽焰斩':{name:'炽焰斩',rounds:10},
 '种族·烙印斩':{name:'烙印斩',rounds:10},

};
function b2SetFocus(actor,event,fight,id){
 const invis=event.资源===b2Invis.key;
 const selected=invis?{name:b2Invis.focus}:b2Concentration[event.资源];
 if(!selected||actor.生命值?.当前===0)return actor;
 const timed=!invis&&fight?.战斗中&&Number.isSafeInteger(fight.回合数);
 const timing=timed?{结束:'第几回合',回合:fight.回合数+selected.rounds}:{结束:invis?'长休':'DM确认'};
 const focus={名称:selected.name,来源:event.资源,结束条件:invis?'最长至长休；破隐时直接结束':selected.rounds+' 回合，或 DM 确认时间已过',...timing};
 if(!invis)return {...actor,专注:focus};
 return {...actor,专注:focus,状况:[...(actor.状况??[]).filter(s=>s.来源!==b2Invis.origin&&s.名称!=='隐形'),
   {名称:'隐形',来源:b2Invis.origin,结束:'长休',维持者:id,专注法术:b2Invis.focus}]};
}
const b2InvisActive=a=>a?.专注?.来源===b2Invis.origin&&a.专注.名称===b2Invis.focus;
function b2EndInvis(actor){
 const status=(actor.状况??[]).filter(x=>x.来源!==b2Invis.origin);
 return {...actor,专注:b2InvisActive(actor)?null:actor.专注,状况:status};
}
function b2Breaks(actor,prior,id,reply,events,from=-1){
 if(!b2InvisActive(actor))return false;
 const who=id==='主角'?['你',actor.姓名,'主角']:[id,actor.姓名];
 const hit=(prior?.生命值?.当前??0)>(actor.生命值?.当前??0)||(prior?.生命值?.临时??0)>(actor.生命值?.临时??0);
 if(hit&&from<0)return true;
 if(events.some(e=>e.角色===id&&e.类型==='专注受伤'&&e.名称===b2Invis.focus&&e.伤害>0))return true;
 const clauses=String(reply??'').matchAll(/[^。！？；.!?;\r\n]+/gu);
 for(const m of clauses){
  if(m.index<=from)continue;
  const t=m[0].replace(/[「『“"][^」』”"\r\n]*[」』”"]/gu,'');
  if(!who.some(x=>x&&t.includes(x))||/(?:如果|据说|打算|准备|试图|未能|并未|没能|没有|不曾|可以|要不要|尚未|正要|将会|别|无法)/u.test(t))continue;
  if(/(?:受到.{0,10}(?:伤害|重击|攻击)|承受.{0,10}伤害|吃下.{0,8}伤害|发动.{0,8}攻击|发起.{0,8}攻击|挥.{0,5}(?:击|砍|斩)|用.{0,10}(?:攻击|附赠动作)|使用.{0,5}(?:动作|附赠动作|物品|道具)|执行.{0,5}(?:动作|附赠动作)|施放|施展|打开.{0,6}(?:门|锁|箱|容器)|喝下.{0,6}药|(?:拿起|拾起|捡起).{0,8}(?:物品|战利品|钥匙)|(?:推开|拉开).{0,6}(?:门|开关)|破除.{0,6}隐形)/u.test(t.replace(/(?:施放|施展|发动|使用)(?:种族·)?灰矮人隐形(?:术)?/gu,'')))return true;
 }
 return false;
}
function b2RestoreFight(actor){
 const p=actor.职业资源?.[b2Invis.key];
 return !p||p.剩余>=p.上限?actor:{...actor,职业资源:{...actor.职业资源,[b2Invis.key]:{...p,剩余:p.上限}}};
}
function b2RaceEndTurn(state,before,reply,events,invisStarts,closed){
 for(const [id,actor] of [['主角',state.主角],...Object.entries(state.同伴档案??{})]){
  const prior=activePartyActor(before,id);
  if(!prior||!activePartyActor(state,id))continue;
  let next=actor;
  if(b2InvisActive(next)&&b2Breaks(next,prior,id,reply,events,invisStarts.get(id)??-1))next=b2EndInvis(next);
  if(!b2InvisActive(next)&&next.状况?.some(x=>x.来源===b2Invis.origin))next=b2EndInvis(next);
  if(closed)next=b2RestoreFight(next);
  if(next!==actor)state=replacePartyActor(state,id,next);
 }
 return state;
}

function makeRaceEngine(){
 const prefix='种族·';
 const source={
  elf: 'https://baldursgate3.game/',
  dragon: 'https://baldursgate3.game/news/community-update-20-a-dragonborn-a-half-orc-a-monk-walk-into-a-tavern_76',
  dragonPatch: 'https://forums.larian.com/ubbthreads.php?Number=886533&ubb=showflat',
  dragonTabletop: 'https://www.dndbeyond.com/sources/dnd/basic-rules-2014/races',
 };
 const key=value=>String(value??'').normalize('NFKC').replace(/\s+/gu,'').toLowerCase();
 const variantFamilies=new Map(Object.entries({
  '人类':['标准人类','变体人类'],'精灵':['高精灵','木精灵','雅灵','影灵','海精灵'],
  '卓尔':['席德瑞恩卓尔','罗丝誓约卓尔'],'半精灵':['半高精灵','半木精灵','半卓尔'],
  '提夫林':['阿斯蒙蒂斯提夫林','梅菲斯特提夫林','扎瑞尔提夫林'],
  '吉斯洋基人':['吉斯洋基人','吉斯泽莱人'],'半兽人':['标准半兽人'],'半身人':['轻足半身人','壮心半身人','鬼智半身人'],
  '矮人':['黄金矮人','盾矮人','灰矮人','杜尔加'],'侏儒':['地底侏儒','森林侏儒','岩侏儒'],
  '龙裔':['红龙裔','金龙裔','黄铜龙裔','蓝龙裔','青铜龙裔','黑龙裔','赤铜龙裔','紫铜龙裔','绿龙裔','银龙裔','白龙裔','白色龙裔'],
 }));
 const tags=actor=>{
  const parts=String(actor?.种族??'').split(/[（()）·/、]/u).map(key).filter(Boolean), base=parts[0];
  if(!base)return new Set();
  const known=variantFamilies.get(base);
  const sub=parts[1];
  return new Set([base,...(known?.includes(sub)?[sub]:[])]);
 };
 const spell=(name,level,ability,options={})=>({name,level,ability,isSpell:true,rest:options.rest??'长休',...options});
 const drow=[spell('舞光术',1,'魅力',{unlimited:true,detail:'动作，专注10回合'}),spell('妖火',3,'魅力',{detail:'动作，敏捷豁免，专注10回合'}),spell('黑暗术',5,'魅力',{detail:'动作，专注10回合'})];
 const th=spell('奇术',1,'魅力',{unlimited:true});
 const hand=(ability='智力',options={})=>spell('法师之手',1,ability,{unlimited:true,...options});
 const dragons=[
  ['红龙裔','fire-red','火焰','锥形',[]],['金龙裔','fire-gold','火焰','锥形',[]],
  ['黄铜龙裔','fire-brass','火焰','直线',[]],['蓝龙裔','lightning-blue','闪电','直线',[]],
  ['青铜龙裔','lightning-bronze','闪电','直线',[]],['黑龙裔','acid-black','强酸','直线',[]],
  ['赤铜龙裔','acid-copper','强酸','直线',['紫铜龙裔']],['绿龙裔','poison-green','毒素','锥形',[]],
  ['银龙裔','cold-silver','寒冷','锥形',[]],['白龙裔','cold-white','寒冷','锥形',['白色龙裔']]
 ];
 const level=actor=>Math.max(1,Math.min(20,Number(actor?.等级)||1));
 const racialRows=actor=>{
  const wow=wowRaceRows(actor);if(wow)return wow;
  const t=tags(actor), has=(...names)=>names.some(n=>t.has(key(n)));
  const dragon=dragons.find(([n,,, ,aliases])=>has(n,...aliases));
  if(dragon)return [{id:'draconic-breath',name:'龙息',aliases:['吐息','喷吐'],level:1,ability:'体质',rest:'短休',isSpell:false}];
  if(has('卓尔','罗丝誓约卓尔','席德瑞恩卓尔','半卓尔'))return drow;
  if(has('阿斯蒙蒂斯提夫林'))return [spell('燃火术',1,'感知',{unlimited:true,detail:'照明；掷焰时用感知（按游戏实效）'}),spell('炼狱叱喝',3,'魅力',{detail:'受伤后反应，敏捷豁免；不需专注'}),spell('黑暗术',5,'魅力',{detail:'动作，10回合专注'})];
  if(has('梅菲斯特提夫林'))return [hand('魅力',{unlimited:false,rest:'短休',detail:'动作，与吉斯灵能不同，短休恢复'}),spell('燃烧之手',3,'魅力',{detail:'动作，近距锥形，敏捷豁免'}),spell('火焰刀',5,'魅力',{aliases:['火焰之刃'],detail:'附赠动作召出，10回合，不需专注；这把刀之后的攻击固定用魅力，不随兼职改变'})];
  if(has('扎瑞尔提夫林'))return [th,spell('炽焰斩',3,'魅力',{detail:'近战武器命中；动作＋附赠动作，后续燃烧需专注'}),spell('烙印斩',5,'魅力',{detail:'武器命中；动作＋附赠动作，维持显形需专注'})];
  if(has('吉斯泽莱人'))return [];
  if(has('吉斯洋基人'))return [hand('无',{unlimited:false,rest:'长休',detail:'动作；灵能版无形，独立于职业法师之手'}),spell('强化跳跃',3,'无',{aliases:['跳跃术'],detail:'动作，跳跃距离三倍，10回合'}),spell('迷踪步',5,'无',{detail:'附赠动作；不耗职业法术位'}),
   {id:'astral-knowledge',name:'星界知识',level:1,rest:'长休',isSpell:false}];
  if(has('森林侏儒'))return [spell('动物交谈',1,'无',{detail:'动作，持续至长休；种族施法限次，不是无限仪式'})];
  if(has('灰矮人','杜尔加'))return [spell('变巨术',3,'无',{detail:'动作；仅自身，不需专注；长休独立一次'}),spell('隐形术',5,'无',{outsideCombatUnlimited:true,oncePerCombat:true,aliases:['灰矮人隐形'],detail:'动作，自身，最长至长休且需要专注；攻击、伤害、施法、与物品互动或实际使用动作、附赠动作破隐'})];
  return [];
 };
 function renderFacts(actor){
  const wow=wowRenderFacts(actor);if(wow)return wow;
  const p=b2Core(actor?.种族);if(p){const dmg=level(actor)>=16?'5d6（本卡既有20级改编）':level(actor)>=11?'4d6':level(actor)>=6?'3d6':'2d6';return [...p.facts,...(p.breath?[dmg+'；DC=8＋体质修正＋熟练加值。']:[])];}
  const t=tags(actor),has=(...names)=>names.some(n=>t.has(key(n)));
  const dr=dragons.find(([n,,, ,aliases])=>has(n,...aliases));
  const out=[];
  const gnome=has('侏儒','岩侏儒','地底侏儒','森林侏儒','斯奈布力');
  const dwarf=has('矮人','盾矮人','黄金矮人','灰矮人','杜尔加');
  const drow=has('卓尔','罗丝誓约卓尔','席德瑞恩卓尔');
  const halfelf=has('半精灵','半高精灵','半木精灵','半卓尔');
  const elf=has('精灵','高精灵','木精灵');
  const tiefling=has('提夫林','阿斯蒙蒂斯提夫林','梅菲斯特提夫林','扎瑞尔提夫林');
  const halfling=has('半身人','轻足半身人','壮心半身人');
  const human=has('人类','标准人类','变体人类');
  const gith=has('吉斯洋基人')&&!has('吉斯泽莱人'), orc=has('半兽人','标准半兽人');
  if([dr,gnome,dwarf,drow,halfelf,elf,tiefling,halfling,human,gith,orc].some(Boolean)){
   const small=gnome||halfling;
   out.push((small?'小型':'中型')+'／移动 '+(has('木精灵','半木精灵')?10.5:small||dwarf?7.5:9)+'米');
  }
  if(dr){
   const dice=level(actor)>=16?'5d6':level(actor)>=11?'4d6':level(actor)>=6?'3d6':'2d6';
   out.push(dr[2]+'抗性；'+dr[3]+'龙息（动作，'+dice+'，DC 8＋体质修正＋熟练加值，豁免半伤；命中范围和效果由DM判定）');
  }
  if(drow||has('灰矮人','地底侏儒'))out.push('卓越黑暗视觉24米；不穿透魔法黑暗');
  else if(gnome||dwarf||halfelf||elf||tiefling||orc)out.push('黑暗视觉12米；不穿透魔法黑暗');
  if(elf||halfelf||drow)out.push('对抗魅惑豁免优势；魔法不能令其入睡');
  if(halfling)out.push('对抗恐惧豁免优势');
  if(tiefling)out.push('火焰抗性');
  if(dwarf||has('壮心半身人'))out.push('毒素抗性；对抗中毒豁免优势');
  if(gnome)out.push('智力、感知、魅力豁免优势');
  if(has('岩侏儒'))out.push('历史检定按双倍熟练');
  if(has('地底侏儒'))out.push('隐匿检定优势');
  if(gith)out.push('星界知识选择一项属性，相关技能熟练至下次长休；法师之手无形');
  if(orc)out.push('坚韧不屈：非即死的归零伤害后剩1生命，长休一次；近战武器重击多投一枚武器伤害骰（DM裁决）');
  return out;
 }
 function acknowledgedRest(kind,input,reply){
  const intent=String(input??'');
  const requested=kind==='长休'?/(?:长休|就寝|扎营(?:休息|过夜)|睡到|过夜|休息一晚)/u:/(?:短休|休息一小时|歇息一小时)/u;
  if(!requested.test(intent)||/(?:如果|要不要|能否|可以吗|打听|取消|不长休|不短休|没有)/u.test(intent))return false;
  const done=kind==='长休'?/(?:完成了?长休|长休结束|休息了一夜|睡到清晨|一夜安眠|从睡梦中醒来)/u:/(?:完成了?短休|短休结束|休息了一个小时|歇息了一个小时)/u;
  return String(reply??'').replace(/[「『“"][^」』”"\r\n]*[」』”"]/gu,'').split(/[。！？；\r\n]/u).some(x=>done.test(x)&&!/(?:未|没有|如果|据说|试图|打算|可能)/u.test(x));
 }
 function checkMode(race,check){
  if(wowIdentity(race))return wowCheckMode(race,check);
  const p=b2Core(race);if(p){const n=String(check??'');const term=n==='毒素豁免'?'中毒':n.replace(/豁免$/u,'').replace(/^恐惧$/u,'恐慌');return n==='隐匿'&&['sub_halfling_lightfoot','sub_gnome_deep'].includes(p.sourceBranchId)?'种族隐匿优势':n.endsWith('豁免')&&p.saveAdvantages.includes(term)?'种族'+term+'豁免优势':null;}
  const t=tags({种族:race}),is=(...ns)=>ns.some(n=>t.has(n));
  if(check==='隐匿'&&is('地底侏儒','斯奈布力'))return '地底侏儒隐匿优势';
  if(/^(智力|感知|魅力)豁免$/u.test(check)&&is('侏儒','地底侏儒','森林侏儒','岩侏儒','斯奈布力'))return '侏儒狡黠';
  if(check==='恐惧豁免'&&is('轻足半身人','壮心半身人','半身人'))return '半身人勇敢';
  if(check==='魅惑豁免'&&is('精灵','高精灵','木精灵','卓尔','罗丝誓约卓尔','席德瑞恩卓尔','半精灵','半高精灵','半木精灵','半卓尔','灰矮人'))return '种族魅惑豁免优势';
  if(check==='麻痹豁免'&&is('灰矮人','杜尔加'))return '灰矮人麻痹豁免优势';
  return null;
 }
 const managed=name=>typeof name==='string'&&name.startsWith(prefix);
 const poolName=row=>prefix+row.name;
 const unlocked=actor=>racialRows(actor).filter(x=>x.level<=level(actor));
 const isRecord=x=>x&&typeof x==='object'&&!Array.isArray(x);
 function sync(actor,old=actor,rest=null){
  if(!isRecord(actor))return actor;
  const rows=unlocked(actor).filter(row=>!row.unlimited&&!row.unmanaged);
  const current=actor.职业资源??{};
  if(!rows.length&&!Object.keys(current).some(managed))return actor;
  const pools=Object.fromEntries(Object.entries(current).filter(([name])=>!managed(name)));
  for(const row of rows){
   const name=poolName(row), prior=old?.职业资源?.[name];
   const cap=row.max??1;
   const remaining=prior===undefined?cap:Number.isSafeInteger(prior?.上限)&&Number.isSafeInteger(prior?.剩余)?Math.max(0,cap-Math.max(0,Math.min(prior.上限,prior.上限-prior.剩余))):0;
   pools[name]={上限:cap,恢复:row.rest,剩余:rest==='长休'||rest==='短休'&&row.rest==='短休'?cap:remaining};
  }
  return {...actor,职业资源:pools};
 }
 const knownAncestry=actor=>typeof actor?.种族==='string'&&actor.种族.trim()&&!/^(待定|未知)$/u.test(actor.种族.trim());
 function lockIdentity(actor,prior){
  if(!actor||!knownAncestry(prior)||actor.种族===prior.种族)return actor;
  // This is biological ancestry, not the current disguise, form, origin, or a lich ritual state.
  return {...actor,种族:prior.种族};
 }
 function stateSync(state,before=state){
  if(!state?.主角)return state;
  const allies=state.同伴档案??{};
  const normalize=(actor,old)=>sync(lockIdentity(actor,old),old??null);
  return {...state,主角:normalize(state.主角,before?.主角),同伴档案:Object.fromEntries(Object.entries(allies).map(([id,a])=>[id,normalize(a,before?.同伴档案?.[id])]))};
 }
 const available=(row,actor,inCombat)=>row.unlimited||row.outsideCombatUnlimited&&!inCombat||(actor?.职业资源?.[poolName(row)]?.剩余??1)>0;
 const aliases=row=>[row.name,...(row.aliases??[])];
 function validExpense(event,actor,clause,reply,inCombat,id){
  if(!clause||event.数量!==1)return false;
  const row=unlocked(actor).find(r=>!r.unlimited&&!r.unmanaged&&poolName(r)===event.资源);
  if(!row||!available(row,actor,inCombat))return false;
  const evidence=String(event.依据??'').trim().replace(/[。！？；.!?;]+$/u,'').trimEnd();
  const factual=String(reply??'').replace(/[「『“"][^」』”"\r\n]*[」』”"]/gu,'');
  if(!factual.includes(evidence))return false;
  const body=clause.body.replace(/[「『“"][^」』”"\r\n]*[」』”"]/gu,'');
  if(/(?:如果|据说|打算|未能|并未|没能|试图|准备|能否|拟|可能|将要|想要|取消|没有|失败于施放)/u.test(body))return false;
  const names=id==='主角'?['你','玩家','主角',actor?.姓名]:[id,actor?.姓名];
  const worgen=row.wow&&row.name==='疾步夜行';return names.some(n=>n&&body.includes(n))&&aliases(row).some(n=>body.includes(n))&&(/(?:施放|施展|使出|发动|释放|喷吐|唤起|催动|呼出|喷出|唤醒|启用)/u.test(body)||worgen&&/(?:先攻|化作|完成变身|变为|进入狼人形态)/u.test(body));
 }
 function prompt(actor){
  if(!actor?.种族)return [];
  const active=unlocked(actor),inCombat=true;
  const abilities=active.map(row=>{
   const ability=row.ability==='无'||!row.ability?'':'（'+row.ability+'）';
   const displayName=[row.name,ability].join('');
   if(row.unmanaged)return [displayName,row.detail].join(' ');
   if(row.unlimited)return [displayName,'不占位',row.detail].filter(Boolean).join(' ');
   const cap=row.max??1;const remaining=(actor.职业资源?.[poolName(row)]?.剩余??cap)+'/'+cap;
   const label='【'+poolName(row)+'】';
   const note=row.outsideCombatUnlimited?'；非战斗不消耗':'';
   return [displayName,remaining,row.oncePerCombat?'每战一次':row.rest,note,label,row.detail].filter(Boolean).join(' ');
  });
  return [...renderFacts(actor),...abilities];
 }
 function essenceSpell(actor,item,combat=true){
  const n=key(item?.plainName??item?.name).split('(')[0];
  return unlocked(actor).some(r=>r.isSpell&&!r.unmanaged&&aliases(r).some(v=>key(v)===n)&&available(r,actor,combat));
 }
 return {source,dragons,racialRows,renderFacts,checkMode,managed,poolName,sync,stateSync,knownAncestry,acknowledgedRest,validExpense,prompt,essenceSpell};
}

const bg3Race=makeRaceEngine();
function bg3RaceInitialPools(classes,abilities,rules,feats,race){const base=combatPools(classes,abilities,rules,{},feats);return {...base,职业资源:bg3Race.sync({等级:1,种族:race,职业资源:base.职业资源}).职业资源};}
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
  const wow=wowIdentity(rawRace,explicitSub);
  if(wow){const {r,b}=wow;return {rawRace,race:r.name,subrace:b?.label??'',baseRace:r.id,baseSubrace:b?.id??'',tags:new Set([r.id,...(b?[b.id]:[])])};}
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
  const wow=wowIdentity(raceValue);if(wow)return wow.r.id==='wow_dwarf'?1:0;
  const { tags } = parseAncestry(raceValue);
  return tags.has('黄金矮人') ? 1 : 0;
}

function racialInitiativeBonus(actor) {
  const { tags } = parseAncestry(actor?.种族 ?? actor?.race, actor?.subrace);
  if (!tags.has('兔人')) return 0;
  return growthProficiency(actor?.等级);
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
  const newMode=bg3Race.checkMode(raceValue,check);if(newMode)return newMode; if(b2Core(raceValue))return null;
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
  return [...new Set([...items,...bg3Race.prompt(actor)])];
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
    mechanical.length ? '种族规则与可用资源（未自动化的效果由DM判定）：' + mechanical.join('；') + '。实际使用有次数的血统能力，提交「消耗资源」（职业资源、准确【种族·名称】、数量1，正文含角色与已发动行为），不扣职业法术位；若另用本职法术位，按职业正常结算。' : '',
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
const bg3SpellRings = '一二三四五六七八九';
const bg3ArcanumSuffix = '〔秘法奥秘〕';
const bg3ArcanumRanks = level => [6,7,8,9].filter(rank => level >= 2*rank-1);
const bg3ArcanumName = rank => '秘法奥秘（'+bg3SpellRings[rank-1]+'环）';
const bg3ArcanumNameRank = str => Number(str.match(/（([6-9])环）〔秘法奥秘〕$/u)?.[1] || 0);
const bg3ArcanumPoolRank = str => {const n=str.match(/^秘法奥秘（([六七八九])环）$/u)?.[1];return n?bg3SpellRings.indexOf(n)+1:0;};
function bg3MaxTrackSpell(name,career,rules){const row=rules?.spellSlotTables?.[castingTrack(name,career,rules)]?.[career.等级]??{}; return Math.max(0,...Object.entries(row).filter(([,v])=>v>0).map(([k])=>bg3SpellRings.indexOf(k.match(/([一二三四五六七八九])环/u)?.[1]??'无')+1));}
function bg3HasArcanum(actor,item){return Boolean(item&&actor) && bg3ArcanumRanks(actor.职业等级?.邪术师?.等级??0).includes(item.spellLevel) && actor.已掌握法术与特性?.includes(item.name+bg3ArcanumSuffix);}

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
  if(name==='地狱骑士'&&rules.classProgression?.[name]?.architectOfRuin&&career.等级>=3&&["筑灭师","契约建筑师"].includes(subclass))return 'illArchitect';
  if (['枪手','铳士'].includes(name) && rules.classProgression[name]?.spellslingerThirdCaster===true && career.等级>=3 && ['魔导符文枪手','魔弹客'].includes(subclass)) return 'third';
  return rules.classProgression[name]?.casterType;
}

function r22aProfaneSoul(career,rules){
  const name=(career?.子职??'').split(/[（(]/u)[0].trim();
  return rules.classProgression?.血猎手?.profaneSoulPact===true &&
    career?.等级>=3 && ['亵渎之魂教团','渎魂圣约'].includes(name);
}
const r22aProfaneRanks = (level)=>level<6?[1,1]:level<7?[1,2]:level<13?[2,2]:level<19?[3,2]:[4,2];
function spellSlotLimits(classes, rules) {
  const tables = rules.spellSlotTables;
  const standard = [];
  const limits = {};
  for (const [name, career] of Object.entries(classes)) {
    const track = castingTrack(name,career,rules);
    const level = career.等级;
    if (track === 'pact') {
      const combined = name==='邪术师' && r22aProfaneSoul(classes.血猎手,rules)
        ? Math.min(20,level+Math.floor(classes.血猎手.等级/3)) : level;
      for (const [slot,max] of Object.entries(tables.pact[combined] ?? {})) limits[slot] = (limits[slot] ?? 0) + max;
    } else if (name==='血猎手' && !classes.邪术师?.等级 && r22aProfaneSoul(career,rules)){
      const [rank,max] = r22aProfaneRanks(level);
      limits[pactPrefix+'（'+['一','二','三','四'][rank-1]+'环）']=max;
    } else if (['full','half','half_artificer','third','illArchitect'].includes(track)) {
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
  for (const [name, { 等级:level, 子职:subclass }] of Object.entries(classes)) {
    for (const resource of templates[name] ?? []) {
      if (resource.minLevel > level || resource.knownSubclasses && !resource.knownSubclasses.includes(subclass?.split(/[（(]/u)[0].trim())) continue;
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
  for (const rank of bg3ArcanumRanks(classes.邪术师?.等级 ?? 0)) {
    if ((previous.已掌握法术与特性 ?? []).some(name => bg3ArcanumNameRank(name) === rank)) resourceLimits[bg3ArcanumName(rank)]={上限:1,恢复:'长休'};
  }
  const lucky = rules.featSubChoices?.lucky?.resourceGrant;
  if (lucky && feats.some(name => name.split(/[（(]/)[0].trim() === '幸运')) {
    resourceLimits[lucky.name] = { 上限:lucky.max, 恢复:lucky.rest };
  }
  const 职业资源 = Object.fromEntries(Object.entries(resourceLimits).map(([name, pool]) =>
    [name,{ ...pool, 剩余:Math.max(0,pool.上限 - spent(oldResources[name])) }]));
  const managed = new Set(Object.values(templates).flat().map(resource => resource.name));
  return { 法术位, 职业资源:{ ...Object.fromEntries(Object.entries(oldResources).filter(([name]) => !managed.has(name) && !bg3ArcanumPoolRank(name))), ...职业资源 } };
}

function initialCombatStats(className, classes, abilities, feats, gearIds, rules, race = '') {
  const max = Math.max(1, combatHitDie(className,rules) + combatAbilityModifier(abilities.体质) + (hasTough(feats) ? 2 : 0) + racialHpPerLevel(race));
  return { 生命值:{ 当前:max, 最大:max, 临时:0 }, 规则生命上限:max, 护甲等级:openingArmorClass(className,abilities,gearIds,race),
    ...bg3RaceInitialPools(classes,abilities,rules,feats,race) };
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
    ...(known ? combatPools(classes,actor.六维属性,rules,{已掌握法术与特性:actor.已掌握法术与特性},actor.已选专长 ?? []) : {}),
  };
}

function restCombatActor(actor, statusKey, long, ratio = long ? 1 : .5) {
  if(['等待重塑','永久死亡'].includes(actor.职业巫妖化?.阶段))return actor;
  const hp = actor.生命值 ?? combatHpFromStatus(actor[statusKey]);
  const restore = (pools, recovers) => Object.fromEntries(Object.entries(pools ?? {}).map(([name,pool]) =>
    [name, long || recovers(name,pool) ? { ...pool, 剩余:pool.上限 } : pool]));
  return withCombatHealth({ ...actor,
    生命值:{ 当前:long ? Math.max(1,Math.floor(hp.最大*ratio)) : Math.min(hp.最大, hp.当前 + Math.max(1,Math.ceil(hp.最大*ratio))),
      最大:hp.最大, 临时:long ? 0 : hp.临时 },
    法术位:restore(actor.法术位,name => name.startsWith(pactPrefix)),
    职业资源:Object.fromEntries(Object.entries(restore(actor.职业资源,(_name,pool) => pool.恢复 === '短休')).map(([name,pool])=>
      [name,!long && name==='灵能能量骰' && Object.entries(actor.职业等级??{}).some(([key,career])=>['灵能师','灵能使'].includes(key)&&career.等级>=1)
        ? {...pool,剩余:Math.min(pool.上限,(actor.职业资源[name]?.剩余??0)+1)}
        : !long && name==='灵光一闪' && actor.职业等级?.奇械师?.等级>=14
          ? {...pool,剩余:Math.min(pool.上限,(actor.职业资源[name]?.剩余??0)+1)} : pool])),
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
  const proficient = growthProficiency(actor.等级);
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
    const casting = {法师:'智力',奇械师:'智力',灵能师:'智力',死灵领主:'智力',
      牧师:'感知',游侠:'感知',德鲁伊:'感知',圣武士:'魅力',邪术师:'魅力',术士:'魅力',吟游诗人:'魅力'};
    const keys = new Set(Object.keys(actor.职业等级 ?? {}).map(key=>casting[key]).filter(key=>key && Number.isFinite(actor.六维属性[key])));
    for (const key of keys) {
      const base = growthProficiency(actor.等级)+Math.floor((actor.六维属性[key]-10)/2);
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
  if(act2ColonyScene(scene)) return 'a2_colony';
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
  if(route.bypassOnly||act1MapPlaces[route.to]?.phase==='endgame-only')return false;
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
    if (!node || node.phase==='endgame-only' || act1MapLayers[node.layer].act !== state.世界与场景.章节 || map.地点[event.地点]) return state;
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
    const clauses = state.世界与场景.章节==='第三幕' ? act2NarrativeSentences(reply) : mapClauses(reply);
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

configureAct1Map({"schemaVersion":1,"layers":[{"id":"prologue","title":"序章 · 燃烧的螺壳舰","shortTitle":"螺壳舰","subtitle":"阿弗纳斯上空突围动线","act":"序章"},{"id":"act1_surface","title":"第一幕 · 剑湾地表","shortTitle":"剑湾地表","subtitle":"荒野、林地、商道与山隘","act":"第一幕"},{"id":"act1_underdark","title":"第一幕 · 幽暗地域","shortTitle":"幽暗地域","subtitle":"地底菌林、黑檀湖与古熔炉","act":"第一幕"},{"id":"act2_shadow","title":"第二幕 · 幽影诅咒之地","shortTitle":"幽影诅咒之地","subtitle":"两处入口、终焉光芒与月出之塔","act":"第二幕"},{"id":"act3_rivington","title":"第三幕 · 利文顿","shortTitle":"利文顿","subtitle":"博德之门外围","act":"第三幕"},{"id":"act3_wyrm","title":"第三幕 · 飞龙关","shortTitle":"飞龙关","subtitle":"桥区与盘查","act":"第三幕"},{"id":"act3_lower","title":"第三幕 · 下城区","shortTitle":"下城区","subtitle":"下城区街道、商业与港区","act":"第三幕"},{"id":"act3_upper","title":"第三幕 · 上城区","shortTitle":"上城区","subtitle":"内城门、宽广场、议会与贵族街","act":"第三幕"},{"id":"act3_under","title":"第三幕 · 城市地下区域","shortTitle":"城市地下区域","subtitle":"下水道、隐蔽通路与地下地点","act":"第三幕"},{"id":"act3_endgame","title":"第三幕 · 终局","shortTitle":"终局","subtitle":"终局阶段记录","act":"第三幕"}],"nodes":[{"id":"pro_pod","layer":"prologue","name":"夺心魔孵化舱","worldbookId":"WB-LOC-PROLOGUE","aliases":["夺心魔孵化舱","孵化舱","阿弗纳斯·燃烧的螺壳舰"],"x":16,"y":64,"neighbors":[{"to":"pro_balcony","travelTime":"片刻攀行","crossLayer":false,"openCondition":"挣脱孵化舱苏醒后即可沿舱壁坡道登上高台。"}],"heardHint":"船体剧烈震颤，焦烟与暗紫微光从破裂的肉质舱壁间不断涌入。","visitedSummary":"布满紫色脉络的破损舱室，你刚刚从中挣脱跌落。","travelAction":"我折返查看夺心魔孵化舱四周，确认是否还有遗漏的物品或脱险线索。"},{"id":"pro_balcony","layer":"prologue","name":"孵化舱高台","worldbookId":"WB-LOC-PROLOGUE","aliases":["孵化舱高台","孵化舱上层高台","手术高台","螺壳舰高台"],"x":38,"y":36,"neighbors":[{"to":"pro_pod","travelTime":"片刻下行","crossLayer":false,"openCondition":"沿坡道原路返回孵化舱底层。"},{"to":"pro_deck","travelTime":"急行片刻","crossLayer":false,"openCondition":"穿过高台尽头撕裂的舱门即可踏上外舷甲板。"}],"heardHint":"上方血肉斜坡通往一处高台，隐约传来细碎而奇异的震动与低语。","visitedSummary":"俯瞰孵化舱的血肉手术台，尽头豁口直通翻涌烈焰的船外。","travelAction":"我沿着倾斜的肉质坡道登上孵化舱高台，先留神查看高台上的动静。"},{"id":"pro_deck","layer":"prologue","name":"螺壳舰外舷甲板","worldbookId":"WB-LOC-PROLOGUE","aliases":["螺壳舰外舷甲板","外舷甲板","外甲板","船体外甲板"],"x":62,"y":58,"neighbors":[{"to":"pro_balcony","travelTime":"急行片刻","crossLayer":false,"openCondition":"退回高台内舱。"},{"to":"pro_helm","travelTime":"急行片刻","crossLayer":false,"openCondition":"摆脱或击退外甲板魔鬼阻截后，穿过前舱破口即可冲向主舱与舵室。"}],"heardHint":"热浪与硫磺气息从前方破口倒灌而来，烈焰映红了整片天穹。","visitedSummary":"在炼狱火海上空疾坠的外露骨甲，飞龙烈焰与登船魔鬼随时逼近。","travelAction":"我压低身形穿过破口踏上螺壳舰外舷甲板，一边戒备空中烈焰一边寻找前舱通道。"},{"id":"pro_helm","layer":"prologue","name":"螺壳舰主舱与舵室","worldbookId":"WB-LOC-PROLOGUE","aliases":["螺壳舰主舱与舵室","主舱","控制室","舵室","螺壳舰舵室","神经应答器"],"x":84,"y":34,"neighbors":[{"to":"pro_deck","travelTime":"急行片刻","crossLayer":false,"openCondition":"可暂退外甲板重整。"},{"to":"a1_beach","travelTime":"位面跃迁坠毁（单向切入第一幕）","crossLayer":true,"oneWay":true,"openCondition":"仅在舵室成功接通神经应答器并完成坠毁结算后单向切入剑湾海滩，不可逆向返回序章。"}],"heardHint":"船首方向传来激烈的金铁交鸣与异界低喝，飞船的操控中枢就在前头。","visitedSummary":"通往船首中枢的主舱与舵室，接通神经应答器是逃离炼狱的唯一生路。","travelAction":"我趁势穿过主舱直奔螺壳舰舵室，先看清舱内战局与神经应答器的位置。"},{"id":"a1_beach","layer":"act1_surface","name":"螺壳舰坠毁海滩","worldbookId":"WB-LOC-A1-CRASH","aliases":["荒野·螺壳舰坠毁海滩","螺壳舰坠毁海滩","残骸南侧浅滩","残骸北侧坡道","坠毁海滩","坠毁海滩外围","悬崖路标石","螺壳舰残骸","荒野海滩"],"x":82,"y":84,"neighbors":[{"to":"a1_crypt","travelTime":"约一刻钟步行","crossLayer":false,"openCondition":"沿东侧海岸礁石小路即可抵达古老礼拜堂外墙。"},{"to":"a1_grove","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"向北越过残骸北坡与林间小径，沿大道前行即抵林地门前。"}],"heardHint":"海岸线南侧冒起冲天黑烟，扭曲的异界飞船残骸半埋在浅滩与碎岩之间。","visitedSummary":"螺壳舰坠毁后的焦黑浅滩与北侧荒野林道，散落着幸存者足迹与异界碎片。","travelAction":"我沿着海岸坡道返回螺壳舰坠毁海滩一带，留意沿途残骸与未探明的岔路。"},{"id":"a1_crypt","layer":"act1_surface","name":"阴暗墓穴与古老礼拜堂","worldbookId":"WB-LOC-A1-CRASH","aliases":["阴暗墓穴与古老礼拜堂","阴暗墓穴","古老礼拜堂","礼拜堂遗迹","荒废礼拜堂"],"x":88,"y":60,"neighbors":[{"to":"a1_beach","travelTime":"约一刻钟步行","crossLayer":false,"openCondition":"沿礁石海岸返回浅滩。"},{"to":"a1_grove","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"从礼拜堂北侧土路折入林道即可前往翠绿林地。"}],"heardHint":"海滩东侧悬崖下藏着一座爬满藤蔓的古老石门与破败礼拜堂，隐约有人声晃动。","visitedSummary":"海崖边的风化古礼拜堂与深邃石棺墓穴，常有拾荒盗墓者出没。","travelAction":"我沿东侧礁石小路前往阴暗墓穴与古老礼拜堂，先观察石门与外墙周遭的动静。"},{"id":"a1_grove","layer":"act1_surface","name":"翠绿林地","worldbookId":"WB-LOC-A1-GROVE","aliases":["翠绿林地","荒野·翠绿林地外围营地","林间河畔营火旁","翠绿林地外围","翠绿林地门前","林地大门外","德鲁伊内殿","提夫林营地","西凡纳斯林地","圣池","德鲁伊圣池","翠绿林地·圣池","林地·圣池"],"x":68,"y":56,"neighbors":[{"to":"a1_beach","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿南侧林道返回坠毁海滩。"},{"to":"a1_crypt","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿东南林间土路前往古老礼拜堂。"},{"to":"a1_village","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"出林地石门沿西行大道跨过溪桥即可抵达村口（途径林间溪洞）。"},{"to":"a1_risen_road","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"由林地北侧林坡绕经河谷涉水可通往晋升之路。"}],"heardHint":"北面山谷中坐落着德鲁伊守望的翠绿林地，眼下挤满了南下避难的提夫林与紧张对峙的哨卫。","visitedSummary":"被高大石门护住的山谷庇护所，内设提夫林难民营地与德鲁伊圣坛内殿。","travelAction":"我收拾行装启程前往翠绿林地，临近石门前先留意周边哨卫与难民动向。"},{"id":"a1_village","layer":"act1_surface","name":"染疫村落","worldbookId":"WB-LOC-A1-GROVE","aliases":["染疫村落","荒野·染疫村落","染疫村落外围","染疫村落安全处","染疫村落外围营地","风车","铁匠地下室","药剂师地下室","低语深渊","染疫村落水井"],"x":48,"y":58,"neighbors":[{"to":"a1_grove","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿东侧石桥大道返回翠绿林地。"},{"to":"a1_swamp","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿村落南侧碎石荒坡下行即入湿地边缘。"},{"to":"a1_goblin","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"穿过村西破损石拱门，沿官道过桥即抵营地外哨。"},{"to":"a1_risen_road","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"向北跃过断桥裂隙或绕溪涉水可登上晋升之路。"},{"to":"ud_selune","travelTime":"跨层下行（低语深渊直降）","crossLayer":true,"openCondition":"须先下入村中水井穿过蜘蛛洞穴，并借助羽落术或安全缓降手段方可活着直降幽暗地域。"}],"heardHint":"林地以西的旧村落早已残破荒废，近来常有成群地精在残垣与风车间游荡埋伏。","visitedSummary":"荒废破败的石砌旧村，包含高耸风车、铁匠铺与药房地下室，村中水井深不见底。","travelAction":"我启程前往染疫村落，进村前先在断墙外围观察屋顶与街口的埋伏。"},{"id":"a1_swamp","layer":"act1_surface","name":"日光湿地与河边茶室","worldbookId":"WB-LOC-A1-SIDES","aliases":["日光湿地与河边茶室","日光湿地","日照湿地","河边茶室","茶室","埃赛尔婶婶茶室","埃塞尔婶婶茶室","沼泽茶室","腐败沼泽"],"x":46,"y":84,"neighbors":[{"to":"a1_village","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿北侧缓坡返回染疫村落。"},{"to":"a1_goblin","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"沿湿地西北泥泞小径绕行荒原通往地精营地外围。"},{"to":"ud_selune","travelTime":"跨层传送（地下蘑菇环）","crossLayer":true,"openCondition":"须深入茶室后方暗道并找到、打通隐藏的地下蘑菇传送环。"}],"heardHint":"村落南边有一片阳光温柔得略显怪异的湿地水洼，据说岸边住着一位自称会配偏方的老妇人。","visitedSummary":"表象宁静却暗藏瘴气与陷阱的南部湿地，水畔木屋与沼泽深处藏着不止一桩秘辛。","travelAction":"我沿村南小坡前往日光湿地与河边茶室，一路留神脚下泥沼与四周异样。"},{"id":"a1_goblin","layer":"act1_surface","name":"地精营地与破碎圣所","worldbookId":"WB-LOC-A1-GROVE","aliases":["地精营地与破碎圣所","地精营地","荒野·地精营地","地精营地外围","地精营地外院","破碎圣所","破碎圣所商路","地精兽栏"],"x":22,"y":66,"neighbors":[{"to":"a1_village","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿东侧官道返回染疫村落。"},{"to":"a1_swamp","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"绕经东南荒草坡前往日光湿地。"},{"to":"a1_patrol","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"沿西侧崖下荒路北上接近高架桥路口。"},{"to":"a1_pass","travelTime":"约一个时段山路（边界预警）","crossLayer":false,"openCondition":"可经营地西北峡口直入山地隘口；跨入前须先结清仍为未决的林地与渥金火场局势。"},{"to":"ud_selune","travelTime":"跨层下行（圣所暗道）","crossLayer":true,"openCondition":"须进入破碎圣所深处密室，解开地板月盘机关或强行破锁方可下行至塞伦涅哨站。"}],"heardHint":"西面废墟神殿已被大群地精改作营盘，旗帜下汇聚着崇拜神秘「至上真神」的劫掠者。","visitedSummary":"喧嚣混乱的地精外院与破损神殿内厅，三方领袖与战鼓哨位盘踞其间。","travelAction":"我启程前往地精营地与破碎圣所，在桥头哨卡外先停步探查守卫与地形。"},{"id":"a1_risen_road","layer":"act1_surface","name":"晋升之路","worldbookId":"WB-LOC-A1-GROVE","aliases":["晋升之路","荒野·晋升之路","晋升之路溪畔","晋升之路安全营地","晋升之路散塔林接头处","晋升之路豺狼人伏击洞穴","溪畔","收费站"],"x":58,"y":32,"neighbors":[{"to":"a1_village","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"向南折返跨溪回到染疫村落。"},{"to":"a1_grove","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"沿东南溪谷小径返回翠绿林地外围。"},{"to":"a1_waukeen","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿北岸商道向西上坡即达旅店外围。"}],"heardHint":"北面的剑湾主商道近来极不安生，有逃散商旅传言溪畔与山坡洞穴附近屡遭豺狼人伏击。","visitedSummary":"贯通南北的剑湾碎石商道，串联起湍急溪畔、旧收费站与崖边伏击洞窟。","travelAction":"我启程前往晋升之路，沿河谷商道前行时先留意高坡与车辙旁的埋伏迹象。"},{"id":"a1_waukeen","layer":"act1_surface","name":"渥金的休眠地","worldbookId":"WB-LOC-A1-SIDES","aliases":["渥金的休眠地","沃金休眠地","渥金火场","沃金火场","渥金火场外","渥金的休眠地外围","渥金的休眠地地下库","散塔林藏身处","散塔林会藏身处","散塔林暗库","布雷姆摊位"],"x":38,"y":22,"neighbors":[{"to":"a1_risen_road","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿商道向东退回晋升之路。"},{"to":"a1_patrol","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"顺商道继续向西行进即望见高架石桥。"},{"to":"ud_selune","travelTime":"跨层下行（地下货梯）","crossLayer":true,"openCondition":"须先进入马厩地下的散塔林藏身处，识破幻象石墙并解锁隐藏货梯方可下行。"}],"heardHint":"晋升之路西端有一座商旅常歇脚的驿站旅店，远远望去北面天际似乎飘着不寻常的浓烟。","visitedSummary":"剑湾商路上的石木驿站与马厩庭院，其地下深处另藏着隐蔽的走私暗库。","travelAction":"我沿商道西行前往渥金的休眠地，临近旅店庭院前先看清现场状况与退路。"},{"id":"a1_patrol","layer":"act1_surface","name":"西侧路口与吉斯洋基巡逻点","worldbookId":"WB-LOC-A1-CRECHE","aliases":["西侧路口与吉斯洋基巡逻点","西侧路口","吉斯洋基巡逻点","山隘高架桥","隘口哨桥"],"x":18,"y":36,"neighbors":[{"to":"a1_waukeen","travelTime":"约半个时段步行","crossLayer":false,"openCondition":"沿东侧商道返回渥金的休眠地。"},{"to":"a1_goblin","travelTime":"约一个时段步行","crossLayer":false,"openCondition":"沿南侧荒原土路前往地精营地外围。"},{"to":"a1_pass","travelTime":"约一个时段山路（边界预警）","crossLayer":false,"openCondition":"通过或绕开高架石桥巡逻队即可进入山地隘口；跨入前须结清仍为未决的林地与渥金火场局势。"}],"heardHint":"渥金以西的高架断桥附近有人目击披挂奇异星界甲胄的战士出没，盘查来往行人。","visitedSummary":"扼守西行山道入口的残破石桥路口，桥下地势开阔、极易暴露在视野之下。","travelAction":"我启程前往西侧路口与吉斯洋基巡逻点，靠近高架桥前先寻高处遮挡观察敌情。"},{"id":"a1_pass","layer":"act1_surface","name":"山地隘口与瑰晨修道院","worldbookId":"WB-LOC-A1-CRECHE","aliases":["山地隘口与瑰晨修道院","山地隘口","山隘","山地隘口安全营地","瑰晨修道院","瑰晨修道院外围","养育间外围","伊雷珂养育间","养育间","伊雷珂","伊莱克"],"x":14,"y":14,"actExitBoundary":"实际越过山路边界后抵达。","neighbors":[{"to":"a1_patrol","travelTime":"约一个时段山路","crossLayer":false,"openCondition":"可随时沿东侧山道折返剑湾荒野继续清完第一幕未尽支线。"},{"to":"a1_goblin","travelTime":"约一个时段山路","crossLayer":false,"openCondition":"可经东南峡道折返地精营地外围。"},{"to":"a2_pass_entry","travelTime":"越过山隘","crossLayer":true,"openCondition":"实际越过山路边界后抵达。","needs":"act2-cross"}],"heardHint":"翻过西侧高岭是一条陡峭荒凉的山路，传闻山崖尽头矗立着一座早已倾颓的古老修道院。","visitedSummary":"寒风呼啸的高山峡道与残破的瑰晨修道院建筑群，地底隐约延展着神秘据点，西侧山路直抵第一章出口边界。","travelAction":"我踏上西行山路前往山地隘口与瑰晨修道院，沿途警惕山坡伏击并先勘察修道院外围。"},{"id":"ud_selune","layer":"act1_underdark","name":"塞伦涅哨站与幽暗地域入口","worldbookId":"WB-LOC-A1-DEEP","aliases":["塞伦涅哨站与幽暗地域入口","塞伦涅信徒哨站","塞伦涅哨站","幽暗地域入口","幽暗地域"],"x":24,"y":26,"neighbors":[{"to":"a1_goblin","travelTime":"跨层返回（圣所暗道）","crossLayer":true,"openCondition":"仅当已打通破碎圣所密道时可原路折返地表。"},{"to":"a1_waukeen","travelTime":"跨层返回（散塔林货梯）","crossLayer":true,"openCondition":"仅当已解锁散塔林藏身处隐藏货梯时可乘梯返上地表。"},{"to":"a1_swamp","travelTime":"跨层返回（蘑菇传送环）","crossLayer":true,"openCondition":"仅当已开启茶室地下蘑菇环时可由此折返地表。"},{"to":"ud_myconid","travelTime":"约半个时段穿行","crossLayer":false,"openCondition":"穿过哨站石门北行，穿行发光菌林并规避沿途地底凶兽即可抵达。"},{"to":"ud_tower_lake","travelTime":"约一个时段穿行","crossLayer":false,"openCondition":"沿南侧幽暗岩径与悬崖斜坡下行可通往湖岸与高塔外围。"}],"heardHint":"地表之下隐藏着幽深的地底石廊与废弃的月神旧哨站，是通往幽暗地域的入口之一。","visitedSummary":"残存月光结界的古老塞伦涅哨站，石门之外便是荧光菌丛与凶险莫测的地底世界。","travelAction":"我动身前往塞伦涅哨站与幽暗地域入口，沿途留心石门守望雕像与四周暗影。"},{"id":"ud_myconid","layer":"act1_underdark","name":"蕈人栖息地","worldbookId":"WB-LOC-A1-DEEP","aliases":["蕈人栖息地","幽暗地域·蕈人栖息地","蕈人村落","孢子栖息地"],"x":68,"y":24,"neighbors":[{"to":"ud_selune","travelTime":"约半个时段穿行","crossLayer":false,"openCondition":"沿南侧菌林小径返回塞伦涅哨站。"},{"to":"ud_tower_lake","travelTime":"约半个时段穿行","crossLayer":false,"openCondition":"沿西南岩阶下行通往幽暗地域湖岸与奥法高塔方向。"}],"heardHint":"据说幽暗地域北侧荧光巨菇林深处有一座相对安宁的蕈人聚落，可供过客歇脚交易。","visitedSummary":"发光巨菇环抱的地下避风港，蕈人族群与零星学者行商在此往来。","travelAction":"我绕开躁动的野生菌群启程前往蕈人栖息地，靠近哨岗时保持平和姿态。"},{"id":"ud_tower_lake","layer":"act1_underdark","name":"奥术塔与幽暗地域湖岸","worldbookId":"WB-LOC-A1-DEEP","aliases":["奥术塔与幽暗地域湖岸","奥术塔","奥法高塔","幽暗地域湖岸","黑檀湖","黑檀湖渡口","衰败村落"],"x":34,"y":74,"neighbors":[{"to":"ud_selune","travelTime":"约一个时段穿行","crossLayer":false,"openCondition":"沿北侧岩径返回塞伦涅哨站。"},{"to":"ud_myconid","travelTime":"约半个时段穿行","crossLayer":false,"openCondition":"沿东北菌林高坡返回蕈人栖息地。"},{"to":"ud_grymforge","travelTime":"乘船横渡黑檀湖","crossLayer":false,"openCondition":"须先处理或说服湖岸渡口守卫并登上渡船，方可横渡漆黑暗湖抵达对岸。"}],"heardHint":"幽暗地域南侧濒临漆黑的地下湖泊，湖岸残村停泊着渡船，远方峭壁上矗立着一座被法阵封锁的废塔。","visitedSummary":"静谧凶险的黑檀湖岸渡口与西南峭壁上的废弃奥法高塔，水路可通往地底更深处。","travelAction":"我启程前往奥术塔与幽暗地域湖岸，先在遮蔽处观察渡口哨位与高塔外围法阵。"},{"id":"ud_grymforge","layer":"act1_underdark","name":"复仇之炉与精金熔炉","worldbookId":"WB-LOC-A1-DEEP","aliases":["复仇之炉与精金熔炉","复仇之炉","精金熔炉","精金铸炉","复仇之炉码头","复仇之炉升降机","古代熔炉","格里姆熔炉","复仇之炉·古代熔炉","复仇之炉·精金熔炉","复仇之炉·塌方处","复仇之炉·塌方现场"],"x":78,"y":72,"actExitBoundary":"队伍乘升降机实际抵达地面后进入第二幕。","neighbors":[{"to":"ud_tower_lake","travelTime":"乘船返航黑檀湖岸","crossLayer":false,"openCondition":"可随时乘渡船返回幽暗地域湖岸继续探索第一幕。"},{"to":"a2_ud_entry","travelTime":"搭乘复仇之炉升降机","crossLayer":true,"openCondition":"队伍乘升降机实际抵达地面后进入第二幕。","needs":"act2-cross"}],"heardHint":"黑檀湖彼岸盘踞着一座古旧阴沉的地下石堡废墟，传闻灰矮人正强迫奴工在塌方深处挖掘。","visitedSummary":"灰矮人驻守的黑曜石古堡遗址与沉睡着熔岩锻炉的精金工坊，升降机直抵第一章出口边界。","travelAction":"我整理行装前往复仇之炉与精金熔炉，靠岸与深入回廊前先留意灰矮人守卫与地形。"},{"id":"a2_pass_entry","layer":"act2_shadow","name":"幽影诅咒之地·山隘入口","worldbookId":"WB-LOC-A2-SHADOW","aliases":["幽影诅咒之地·山隘入口","影诅之地·山隘入口","山隘入口","幽影诅咒之地山隘入口"],"x":82,"y":34,"neighbors":[{"to":"a2_inn","travelTime":"沿浅影小径","crossLayer":false,"openCondition":"照明或浅影祝福可帮助穿过浅影。","needs":"shallow"},{"to":"a2_reithwin","travelTime":"向西穿过深影","crossLayer":false,"openCondition":"进入雷文斯前需有效深影防护。","needs":"deep"}],"heardHint":"标注来自已知情报。","visitedSummary":"幽影诅咒之地·山隘入口","travelAction":"我前往幽影诅咒之地·山隘入口，留意沿途阻碍。"},{"id":"a2_ud_entry","layer":"act2_shadow","name":"幽影诅咒之地·升降机入口","worldbookId":"WB-LOC-A2-SHADOW","aliases":["幽影诅咒之地·升降机入口","影诅之地·升降机入口","升降机入口","幽暗地域升降机入口","幽影诅咒之地升降机入口"],"x":43,"y":18,"neighbors":[{"to":"a2_inn","travelTime":"沿浅影小径","crossLayer":false,"openCondition":"照明或浅影祝福可帮助穿过浅影。","needs":"shallow"},{"to":"a2_reithwin","travelTime":"向南穿过深影","crossLayer":false,"openCondition":"进入雷文斯前需有效深影防护。","needs":"deep"}],"heardHint":"标注来自已知情报。","visitedSummary":"幽影诅咒之地·升降机入口","travelAction":"我前往幽影诅咒之地·升降机入口，留意沿途阻碍。"},{"id":"a2_inn","layer":"act2_shadow","name":"终焉光芒旅店","worldbookId":"WB-LOC-A2-SHADOW","aliases":["终焉光芒旅店","终焉光芒","最后的曙光旅店","终末光芒旅店","终焉光芒旅店·门口","终焉光芒旅店·庭院","终焉光芒旅店·码头","终焉光芒旅店码头"],"x":37,"y":34,"neighbors":[{"to":"a2_pass_entry","travelTime":"沿浅影小径返回","crossLayer":false,"openCondition":"离开旅店后，屏障不随队移动。","needs":"shallow"},{"to":"a2_ud_entry","travelTime":"沿浅影小径返回","crossLayer":false,"openCondition":"离开旅店后，屏障不随队移动。","needs":"shallow"},{"to":"a2_reithwin","travelTime":"经渡口与废墟进入深影","crossLayer":false,"openCondition":"离开屏障，进入雷文斯前另备深影防护。","needs":"deep"},{"to":"a2_lakeside","travelTime":"沿旅店湖岸查看","crossLayer":false,"openCondition":"沿旅店湖岸查看，以现场为准。","needs":"shore"}],"heardHint":"标注来自已知情报。","visitedSummary":"终焉光芒旅店","travelAction":"我前往终焉光芒旅店，留意沿途阻碍。"},{"id":"a2_reithwin","layer":"act2_shadow","name":"雷文斯小镇","worldbookId":"WB-LOC-A2-SHADOW","aliases":["雷文斯小镇","雷文斯","雷文斯镇","雷斯文","雷斯文小镇","雷斯文镇","里斯文","里斯文小镇","里斯文镇"],"x":42,"y":59,"neighbors":[{"to":"a2_pass_entry","travelTime":"沿来路撤向浅影","crossLayer":false,"openCondition":"深影中的撤离仍可有风险。"},{"to":"a2_ud_entry","travelTime":"沿来路撤向浅影","crossLayer":false,"openCondition":"深影中的撤离仍可有风险。"},{"to":"a2_inn","travelTime":"退往终焉光芒旅店","crossLayer":false,"openCondition":"屏障仍在时可依托旅店避难。"},{"to":"a2_moonrise","travelTime":"循道路抵达塔门","crossLayer":false,"openCondition":"先有有效深影防护；是否放行取决于塔门现场。","needs":"deep"},{"to":"a2_house_healing","travelTime":"穿巷至治疗院","crossLayer":false,"openCondition":"穿巷至治疗院，以现场为准。","needs":"deep"},{"to":"a2_waning_moon","travelTime":"深入残月酒馆","crossLayer":false,"openCondition":"深入残月酒馆，以现场为准。","needs":"deep"},{"to":"a2_tollhouse","travelTime":"前往征收所","crossLayer":false,"openCondition":"前往征收所，以现场为准。","needs":"deep"},{"to":"a2_oliver","travelTime":"查探阴郁小屋","crossLayer":false,"openCondition":"查探阴郁小屋，以现场为准。","needs":"deep"},{"to":"a2_mausoleum","travelTime":"沿荒冢路到大陵墓","crossLayer":false,"openCondition":"沿荒冢路到大陵墓，以现场为准。","needs":"deep"}],"heardHint":"标注来自已知情报。","visitedSummary":"雷文斯小镇","travelAction":"我前往雷文斯小镇，留意沿途阻碍。"},{"id":"a2_moonrise","layer":"act2_shadow","name":"月出之塔","worldbookId":"WB-LOC-A2-SHADOW","aliases":["月出之塔","月出塔","月出之塔·门厅","月出之塔·塔门","月出之塔门厅","月出之塔塔门","月出之塔·大殿","月出之塔大殿","月出之塔·战后大厅","月出之塔战后大厅","月出塔·主厅","月出之塔接见厅","月出之塔·接见厅","审判大厅","月出之塔审判大厅","月出之塔·审判大厅","月出之塔巴尔萨泽密室","月出之塔·巴尔萨泽密室","月出之塔·巴尔萨泽房间","主厅","接见厅","巴尔萨泽密室","巴尔萨泽房间"],"x":37,"y":77,"neighbors":[{"to":"a2_reithwin","travelTime":"撤回雷文斯方向","crossLayer":false,"openCondition":"队伍离塔后仍需留意深影。"},{"to":"a2_dungeon","travelTime":"塔内下行阶梯","crossLayer":false,"openCondition":"先进入月出之塔，再处理通往地牢的通行权限。","needs":"tower"},{"to":"a2_rooftop","travelTime":"沿高塔推进至屋顶","crossLayer":false,"openCondition":"沿高塔推进至屋顶，以现场为准。","needs":"assault"},{"to":"a2_exit","travelTime":"沿西行官道至边界","crossLayer":false,"openCondition":"殖民地终战返塔后，沿西行官道前往边界；还未进入第三幕。","needs":"story-road","oneWay":true},{"to":"a2_colony","travelTime":"由大厅沿神经通道进入","crossLayer":false,"openCondition":"仅交付艾琳分支，由剧情核实护送或触手卷入后结算；不可选普通通行。","needs":"story-hall-colony","oneWay":true}],"heardHint":"标注来自已知情报。","visitedSummary":"月出之塔","travelAction":"我前往月出之塔，留意沿途阻碍。"},{"id":"a2_dungeon","layer":"act2_shadow","name":"月出之塔地牢","worldbookId":"WB-LOC-A2-SHADOW","aliases":["月出之塔地牢","月出塔地牢","月出之塔·地牢","月出之塔监牢","月出之塔·监牢","月出之塔牢房","月出之塔地下监牢","a2_dungeon","月出之塔监狱","月出之塔·监狱"],"x":63,"y":83,"neighbors":[{"to":"a2_moonrise","travelTime":"沿地牢阶梯返回","crossLayer":false,"openCondition":"原路可回塔内，若有封锁以现场为准。","needs":"tower"},{"to":"a2_inn","travelTime":"经地牢水道乘船","crossLayer":false,"openCondition":"水路与小船实际可用时，才可乘船撤往旅店码头。","needs":"boat"}],"heardHint":"标注来自已知情报。","visitedSummary":"月出之塔地牢","travelAction":"我前往月出之塔地牢，留意沿途阻碍。"},{"id":"a2_house_healing","layer":"act2_shadow","name":"治疗院","worldbookId":"WB-LOC-A2-REITHWIN","aliases":["治疗院","疗愈之屋","雷文斯治疗院","治疗院·手术室","马鲁斯的手术室"],"x":29,"y":55,"neighbors":[{"to":"a2_reithwin","travelTime":"折返旧镇","crossLayer":false,"openCondition":"折返旧镇，以现场为准。","needs":"deep"}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"治疗院","travelAction":"我前往治疗院，先确认路况并留意队伍的安全。"},{"id":"a2_waning_moon","layer":"act2_shadow","name":"残月酒馆","worldbookId":"WB-LOC-A2-REITHWIN","aliases":["残月酒馆","残月酒馆酒窖","雷文斯酒馆","雷文斯小镇·残月酒馆"],"x":45,"y":65,"neighbors":[{"to":"a2_reithwin","travelTime":"折返旧镇","crossLayer":false,"openCondition":"折返旧镇，以现场为准。","needs":"deep"}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"残月酒馆","travelAction":"我前往残月酒馆，先确认路况并留意队伍的安全。"},{"id":"a2_tollhouse","layer":"act2_shadow","name":"雷文斯征收所","worldbookId":"WB-LOC-A2-REITHWIN","aliases":["雷文斯征收所","雷文斯收费站","征收所","征收所·金库"],"x":55,"y":61,"neighbors":[{"to":"a2_reithwin","travelTime":"折返旧镇","crossLayer":false,"openCondition":"折返旧镇，以现场为准。","needs":"deep"}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"雷文斯征收所","travelAction":"我前往雷文斯征收所，先确认路况并留意队伍的安全。"},{"id":"a2_lakeside","layer":"act2_shadow","name":"湖畔传送门","worldbookId":"WB-QST-A2-CURSE","aliases":["湖畔传送门","终焉光芒旅店·湖畔","传送门湖岸","湖畔守门处","湖畔"],"x":26,"y":42,"neighbors":[{"to":"a2_inn","travelTime":"沿湖岸返回旅店","crossLayer":false,"openCondition":"沿湖岸返回旅店，以现场为准。","needs":"shallow"}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"湖畔传送门","travelAction":"我前往湖畔传送门，先确认路况并留意队伍的安全。"},{"id":"a2_oliver","layer":"act2_shadow","name":"奥利弗小屋","worldbookId":"WB-QST-A2-CURSE","aliases":["奥利弗小屋","阴郁小屋","奥利弗的阴郁小屋","阴影裂隙小屋"],"x":58,"y":47,"neighbors":[{"to":"a2_reithwin","travelTime":"折返旧镇","crossLayer":false,"openCondition":"折返旧镇，以现场为准。","needs":"deep"}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"奥利弗小屋","travelAction":"我前往奥利弗小屋，先确认路况并留意队伍的安全。"},{"id":"a2_mausoleum","layer":"act2_shadow","name":"索姆大陵墓","worldbookId":"WB-LOC-A2-GAUNTLET","aliases":["索姆大陵墓","大陵墓","索姆大陵墓入口","索姆家族陵墓","索姆大陵墓·壁画门"],"x":40,"y":47,"neighbors":[{"to":"a2_reithwin","travelTime":"退回雷文斯","crossLayer":false,"openCondition":"退回雷文斯，以现场为准。","needs":"deep"},{"to":"a2_gauntlet","travelTime":"沿大陵墓机关暗道下行","crossLayer":false,"openCondition":"沿大陵墓机关暗道下行，以现场为准。","needs":"trial"}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"索姆大陵墓","travelAction":"我前往索姆大陵墓，先确认路况并留意队伍的安全。"},{"id":"a2_gauntlet","layer":"act2_shadow","name":"莎尔试炼场","worldbookId":"WB-LOC-A2-GAUNTLET","aliases":["莎尔试炼场","莎尔神殿","莎尔试炼","莎尔试炼·银蓝水池","莎尔试炼场·银蓝水池","寂静图书馆","莎尔试炼场·寂静图书馆","神殿西侧密室","莎尔神殿东翼"],"x":48,"y":43,"neighbors":[{"to":"a2_mausoleum","travelTime":"沿壁画门原路返回","crossLayer":false,"openCondition":"沿壁画门原路返回，以现场为准。","needs":"trial-return"},{"to":"a2_shadowfell","travelTime":"真正越过银蓝水池","crossLayer":false,"openCondition":"不可逆；先明确确认入池，正式结算后更新地图。","needs":"story-pool","oneWay":true}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"莎尔试炼场","travelAction":"我前往莎尔试炼场，先确认路况并留意队伍的安全。"},{"id":"a2_shadowfell","layer":"act2_shadow","name":"堕影冥界","worldbookId":"WB-LOC-A2-GAUNTLET","aliases":["堕影冥界","暗影之地·牢笼祭坛","堕影冥界·暗夜之歌祭坛","影界祭坛","堕影冥界祭坛"],"x":53,"y":33,"neighbors":[{"to":"a2_gauntlet","travelTime":"离开堕影冥界","crossLayer":false,"openCondition":"艾琳命运确定后由剧情结算原路返回。","needs":"story-pool-return","oneWay":true}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"堕影冥界","travelAction":"我前往堕影冥界，先确认路况并留意队伍的安全。"},{"id":"a2_rooftop","layer":"act2_shadow","name":"月出之塔屋顶","worldbookId":"WB-LOC-A2-ASSAULT","aliases":["月出之塔屋顶","塔顶","月出塔顶","月出之塔·屋顶","月出之塔塔顶","月出之塔屋顶·血肉裂口","a2_rooftop","月出之塔天台","月出之塔·天台","月出屋顶","月出塔屋顶"],"x":30,"y":74,"neighbors":[{"to":"a2_moonrise","travelTime":"退回月出之塔","crossLayer":false,"openCondition":"退回月出之塔，以现场为准。","needs":"roof-return"},{"to":"a2_colony","travelTime":"跃入血肉裂口","crossLayer":false,"openCondition":"屋顶战已结算；由剧情确认实际跃入，不可原路退场。","needs":"story-colony","oneWay":true}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"月出之塔屋顶","travelAction":"我前往月出之塔屋顶，先确认路况并留意队伍的安全。"},{"id":"a2_colony","layer":"act2_shadow","name":"夺心魔殖民地","worldbookId":"WB-LOC-A2-COLONY","aliases":["夺心魔殖民地","殖民地","月出塔底血肉深渊","夺心魔殖民地·血肉深渊","夺心魔殖民地·神经囚舱区","夺心魔殖民地·骨坛","深渊骨坛","夺心魔殖民地骨坛","夺心魔殖民地神经囚舱区"],"x":40,"y":89,"neighbors":[{"to":"a2_moonrise","travelTime":"通过返塔传送门","crossLayer":false,"openCondition":"使徒已败且第一枚耐色石入手，实际穿过返塔门后结算。","needs":"story-return","oneWay":true}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"夺心魔殖民地","travelAction":"我前往夺心魔殖民地，先确认路况并留意队伍的安全。"},{"id":"a2_exit","layer":"act2_shadow","name":"通往博德之门的官道","worldbookId":"WB-END-A2-HANDOFF","aliases":["通往博德之门的官道","博德之门官道","月出之塔西侧大道","月出之塔西侧官道","幽影诅咒之地·西侧边界","幽影诅咒之地西侧边界","第二幕西侧出口"],"x":15,"y":66,"neighbors":[{"to":"a2_moonrise","travelTime":"回月出之塔战后整备","crossLayer":false,"openCondition":"未真正跨幕时，可沿官道回到月出之塔。","needs":"post-return"},{"to":"a3_rivington","travelTime":"真正越过西侧边界","crossLayer":true,"openCondition":"完成第二幕收束；剧情确认走过西侧边界进入利文顿。","needs":"story-third","oneWay":true}],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"通往博德之门的官道","travelAction":"我前往通往博德之门的官道，先确认路况并留意队伍的安全。"},{"id":"a3_rivington","layer":"act3_rivington","name":"利文顿","worldbookId":"","aliases":["利文顿","利文顿前哨","利文顿前哨营地","利文顿·前哨营地","龙息路口","利文顿入口","瑞文顿","利文顿（村镇主路与营地）"],"x":8,"y":56.00000000000001,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}],"heardHint":"按实际见闻登记。","visitedSummary":"利文顿","travelAction":"我前往利文顿，按现场情况决定如何通行。","sourceIds":["LOC-RIV-01"]},{"id":"a3_rivington_road","layer":"act3_rivington","name":"利文顿村道","worldbookId":"","aliases":["利文顿村道","利文顿·村道","利文顿大道","利文顿主路","利文顿街道","利文顿主干道","村镇主路"],"x":22,"y":52,"neighbors":[{"to":"a3_rivington","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_rivington_refugees","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_open_hand","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrm_checkpoint","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_circus","travelTime":"依实际行程","crossLayer":false,"openCondition":"须按马戏团入口实况通行。"},{"to":"a3_barn","travelTime":"依实际行程","crossLayer":false,"openCondition":"先处理谷仓守备，再按现场结果进入。"},{"to":"a3_arfurs","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_couriers","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_rivington_shop","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_gur_camp","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}],"heardHint":"按实际见闻登记。","visitedSummary":"利文顿村道","travelAction":"我前往利文顿村道，按现场情况决定如何通行。","sourceIds":["LOC-RIV-01"]},{"id":"a3_rivington_refugees","layer":"act3_rivington","name":"利文顿难民营","worldbookId":"","aliases":["利文顿难民营","利文顿·难民营","利文顿难民区","瑞文顿难民营"],"x":20,"y":80,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}],"heardHint":"按实际见闻登记。","visitedSummary":"利文顿难民营","travelAction":"我前往利文顿难民营，按现场情况决定如何通行。","sourceIds":["LOC-RIV-01"]},{"id":"a3_open_hand","layer":"act3_rivington","name":"开放之手神殿","worldbookId":"","aliases":["开放之手神殿","开掌神殿","慈爱神殿","慈爱之手神殿","开放之手神庙","利文顿·开放之手神殿"],"x":13,"y":32,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_temple_cellar","travelTime":"依实际行程","crossLayer":false,"openCondition":"按神殿内部与厨房活板门实况进入。"},{"to":"a3_circus","travelTime":"依实际行程","crossLayer":false,"openCondition":"须按马戏团入口实况通行。"},{"to":"a3_western_beach","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际通过悬崖小径的结果通行。"}],"heardHint":"按实际见闻登记。","visitedSummary":"开放之手神殿","travelAction":"我前往开放之手神殿，按现场情况决定如何通行。","sourceIds":["LOC-RIV-10"]},{"id":"a3_wyrm_checkpoint","layer":"act3_wyrm","name":"飞龙关盘查口","worldbookId":"","aliases":["飞龙关盘查口","飞龙关·盘查口","飞龙关检查站","南跨桥盘查口","飞龙关南部哨所","南桥哨所","南翼检查点","飞龙关南翼检查点","South Span Checkpoint"],"x":48,"y":53,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrm_crossing","travelTime":"依实际行程","crossLayer":false,"openCondition":"南翼检查点：核实实际放行或越过桥头。","needs":"city-checkpoint","gate":"south"},{"to":"a3_wyrm","travelTime":"依实际行程","crossLayer":false,"openCondition":"不经桥街的直接抵达须有已发生的非常规通行依据。","hidden":true,"needs":"city-checkpoint","gate":"bypass","bypassOnly":true},{"to":"a3_couriers","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_rivington_shop","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}],"heardHint":"按实际见闻登记。","visitedSummary":"飞龙关盘查口","travelAction":"我前往飞龙关盘查口，按现场情况决定如何通行。","sourceIds":["LOC-RIV-15"]},{"id":"a3_wyrm_crossing","layer":"act3_wyrm","name":"飞龙关桥区","worldbookId":"","aliases":["飞龙关桥区","飞龙关·桥区","飞龙关桥街","飞龙关主桥","飞龙关主桥与集市","飞龙关街区","飞龙关桥上街区","Wyrm's Crossing"],"x":61,"y":50,"neighbors":[{"to":"a3_wyrm_checkpoint","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrm","travelTime":"依实际行程","crossLayer":false,"openCondition":"要塞入口独立检查：按实际通行结果进入。","needs":"city-checkpoint","gate":"fortress"},{"to":"a3_fraygo","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_sharess","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_danthelon","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrm_scaffolding","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明外墙脚手架，再按现场结果通行。","hidden":true}],"heardHint":"按实际见闻登记。","visitedSummary":"飞龙关桥区","travelAction":"我前往飞龙关桥区，按现场情况决定如何通行。","sourceIds":["LOC-WYR-01"]},{"id":"a3_wyrm","layer":"act3_wyrm","name":"飞龙关","worldbookId":"","aliases":["飞龙关","飞龙关要塞","飞龙岩要塞","飞龙关·要塞","飞龙岩","飞龙岩要塞·接见厅","飞龙岩要塞接见厅","飞龙岩要塞大厅","飞龙岩要塞行政大厅","Wyrm's Rock Fortress"],"x":77,"y":43,"neighbors":[{"to":"a3_wyrm_checkpoint","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_wyrm_crossing","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_lower","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrm_scaffolding","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_wyrm_prison","travelTime":"依实际行程","crossLayer":false,"openCondition":"监狱独立管制，按现场结果进入。","needs":"city-checkpoint","gate":"prison"}],"heardHint":"按实际见闻登记。","visitedSummary":"飞龙关","travelAction":"我前往飞龙关，按现场情况决定如何通行。","sourceIds":["LOC-WYR-07"]},{"id":"a3_lower","layer":"act3_lower","name":"下城区","worldbookId":"","aliases":["下城区","博德之门·下城区","博德之门下城区","下城区入口","石化蜥蜴门","下城区·石化蜥蜴门","Basilisk Gate","石化蜥蜴门与营房","石化蜥蜴门与焰拳兵营","石化蜥蜴门营房","焰拳兵营"],"x":89,"y":50,"neighbors":[{"to":"a3_wyrm","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_upper","travelTime":"依实际行程","crossLayer":true,"openCondition":"这条直达边仅表示实际穿越内城防线的非常规方式；常规步行经内城门。","hidden":true,"needs":"city-checkpoint","gate":"upper","bypassOnly":true},{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_elfsong","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_gazette","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_inner_gate","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}],"heardHint":"按实际见闻登记。","visitedSummary":"下城区","travelAction":"我前往下城区，按现场情况决定如何通行。","sourceIds":["LOC-LOW-01"]},{"id":"a3_upper","layer":"act3_upper","name":"宽广场","worldbookId":"","aliases":["宽广场","上城区","博德之门·上城区","博德之门上城区","上城宽广场","上城区宽广场","The Wide"],"x":88,"y":31,"neighbors":[{"to":"a3_lower","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_council","travelTime":"依实际行程","crossLayer":false,"openCondition":"这条直达边仅表示实际进入议会厅的非常规方式；常规路径经过议会前庭。","hidden":true,"needs":"city-checkpoint","gate":"council","bypassOnly":true},{"to":"a3_inner_gate","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_council_forecourt","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_watch_citadel","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_hall_of_wonders","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_patriar_street","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_ramazith","travelTime":"依实际行程","crossLayer":false,"openCondition":"上城高塔的入口依现场通行条件，而不是固定等级或同伴资格。","needs":"city-checkpoint","gate":"venue"}],"heardHint":"按实际见闻登记。","visitedSummary":"宽广场","travelAction":"我前往宽广场，按现场情况决定如何通行。","sourceIds":["V2-02"],"dropAliases":["上城区入口"]},{"id":"a3_council","layer":"act3_upper","name":"上城区议会厅","worldbookId":"","aliases":["上城区议会厅","上城区·议会厅","议会厅","高厅议会翼","加冕议会厅","高厅议会厅","上城区加冕议会厅","上城区高厅议会翼"],"x":95,"y":20,"neighbors":[{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_council_forecourt","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_ducal_office","travelTime":"依实际行程","crossLayer":false,"openCondition":"进入议会厅不等于进入公爵办公处。","needs":"city-checkpoint","gate":"ducal-office"}],"heardHint":"按实际见闻登记。","visitedSummary":"上城区议会厅","travelAction":"我前往上城区议会厅，按现场情况决定如何通行。","sourceIds":["V2-02","V2-Q13"]},{"id":"a3_under_city","layer":"act3_under","name":"下城区下水道","worldbookId":"","aliases":["下城区下水道","城市地下区域","博德之门地下区域","城市下水道","地下水道","下城区地下水道","下城区下水道主网","Lower City Sewers"],"x":86,"y":86,"neighbors":[{"to":"a3_lower","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_elfsong_cellar","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_foundry","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_guildhall","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明公会通路，知情不自动等于获准进入。","hidden":true},{"to":"a3_cistern","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_undercity_ruins","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_old_freight_lift","travelTime":"依实际行程","crossLayer":false,"openCondition":"查明旧运货梯的位置，查验设备和替代攀越点。","hidden":true}],"heardHint":"按实际见闻登记。","visitedSummary":"下城区下水道","travelAction":"我前往下城区下水道，按现场情况决定如何通行。","sourceIds":["LOC-SEW-01"]},{"id":"a3_temple_cellar","layer":"act3_rivington","name":"开放之手神殿地窖","worldbookId":"","aliases":["开放之手神殿地窖","慈爱神殿地窖","慈爱神殿地下室","慈爱神殿地下停尸房","开放之手神殿地下室","开放之手神殿地下停尸房","神殿地窖","Open Hand Temple Cellar"],"sourceIds":["LOC-RIV-11"],"heardHint":"按实际见闻登记。","visitedSummary":"开放之手神殿地窖","travelAction":"我前往开放之手神殿地窖，按现场情况决定如何通行。","x":19,"y":17,"neighbors":[{"to":"a3_open_hand","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_temple_caves","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明地下通路，再按现场结果进入。","hidden":true}]},{"id":"a3_temple_caves","layer":"act3_rivington","name":"开放之手神殿地下洞穴","worldbookId":"","aliases":["开放之手神殿地下洞穴","慈爱神殿地下洞穴","慈爱神殿地下密道","开放之手神殿地下密道","慈爱神殿地窖与地下洞穴","神殿地下洞穴","Open Hand Temple Crypt"],"sourceIds":["LOC-RIV-11"],"heardHint":"按实际见闻登记。","visitedSummary":"开放之手神殿地下洞穴","travelAction":"我前往开放之手神殿地下洞穴，按现场情况决定如何通行。","x":31,"y":15,"neighbors":[{"to":"a3_temple_cellar","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_western_beach","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明洞穴通往海滩的出口。","hidden":true}]},{"id":"a3_barn","layer":"act3_rivington","name":"征用谷仓","worldbookId":"","aliases":["征用谷仓","利文顿征用谷仓","利文顿·征用谷仓","焰拳征用谷仓","Requisitioned Barn"],"sourceIds":["LOC-RIV-02"],"heardHint":"按实际见闻登记。","visitedSummary":"征用谷仓","travelAction":"我前往征用谷仓，按现场情况决定如何通行。","x":35,"y":64,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_arfurs","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_couriers","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_arfurs","layer":"act3_rivington","name":"阿尔弗格宅邸","worldbookId":"","aliases":["阿尔弗格宅邸","阿福尔宅邸","阿福尔的宅邸","阿尔弗格的宅邸","阿福尔宅邸（含地下室）","Arfur's Mansion"],"sourceIds":["LOC-RIV-03"],"heardHint":"按实际见闻登记。","visitedSummary":"阿尔弗格宅邸","travelAction":"我前往阿尔弗格宅邸，按现场情况决定如何通行。","x":8,"y":76,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_arfurs_cellar","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明宅内地下室入口，再按现场结果进入。","hidden":true},{"to":"a3_barn","travelTime":"依实际行程","crossLayer":false,"openCondition":"先处理谷仓守备，再按现场结果进入。"}]},{"id":"a3_arfurs_cellar","layer":"act3_rivington","name":"阿尔弗格宅邸地下室","worldbookId":"","aliases":["阿尔弗格宅邸地下室","阿福尔宅邸地下室","阿福尔的地下室","阿尔弗格的地下室","阿尔弗格的宅邸地下室","阿福尔的宅邸地下室","Arfur's Basement"],"sourceIds":["LOC-RIV-03"],"heardHint":"按实际见闻登记。","visitedSummary":"阿尔弗格宅邸地下室","travelAction":"我前往阿尔弗格宅邸地下室，按现场情况决定如何通行。","x":9,"y":91,"neighbors":[{"to":"a3_arfurs","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_circus","layer":"act3_rivington","name":"末日马戏团","worldbookId":"","aliases":["末日马戏团","利文顿马戏团","利文顿·末日马戏团","Circus of the Last Days"],"sourceIds":["LOC-RIV-12"],"heardHint":"按实际见闻登记。","visitedSummary":"末日马戏团","travelAction":"我前往末日马戏团，按现场情况决定如何通行。","x":6,"y":15,"neighbors":[{"to":"a3_open_hand","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_couriers","layer":"act3_rivington","name":"剑湾信使","worldbookId":"","aliases":["剑湾信使","剑湾信使邮局","剑湾信使（邮局）","剑湾信使局","剑湾信使屋顶","Sword Coast Couriers"],"sourceIds":["LOC-RIV-06"],"heardHint":"按实际见闻登记。","visitedSummary":"剑湾信使","travelAction":"我前往剑湾信使，按现场情况决定如何通行。","x":38,"y":36,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_barn","travelTime":"依实际行程","crossLayer":false,"openCondition":"先处理谷仓守备，再按现场结果进入。"},{"to":"a3_wyrm_checkpoint","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_rivington_shop","layer":"act3_rivington","name":"利文顿杂货铺","worldbookId":"","aliases":["利文顿杂货铺","利文顿铁匠铺","利文顿杂货铺（武器铁匠铺）","利文顿武器铁匠铺","Rivington General"],"sourceIds":["LOC-RIV-04"],"heardHint":"按实际见闻登记。","visitedSummary":"利文顿杂货铺","travelAction":"我前往利文顿杂货铺，按现场情况决定如何通行。","x":44,"y":74,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrm_checkpoint","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_angleiron","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明铁手侏儒的地窖入口。","hidden":true}]},{"id":"a3_western_beach","layer":"act3_rivington","name":"利文顿西侧海滩","worldbookId":"","aliases":["利文顿西侧海滩","利文顿西侧海岸","利文顿碎石海岸","利文顿海岸","碎石海岸","Western Beach"],"sourceIds":["LOC-RIV-14"],"heardHint":"按实际见闻登记。","visitedSummary":"利文顿西侧海滩","travelAction":"我前往利文顿西侧海滩，按现场情况决定如何通行。","x":34,"y":26,"neighbors":[{"to":"a3_open_hand","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_temple_caves","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_wyrm_scaffolding","layer":"act3_wyrm","name":"飞龙关外墙脚手架","worldbookId":"","aliases":["飞龙关外墙脚手架","飞龙关外墙","飞龙关外墙与脚手架绕行通道","飞龙岩外墙脚手架","飞龙关·外墙脚手架"],"sourceIds":["LOC-WYR-06"],"heardHint":"按实际见闻登记。","visitedSummary":"飞龙关外墙脚手架","travelAction":"我前往飞龙关外墙脚手架，按现场情况决定如何通行。","x":57.99999999999999,"y":84,"neighbors":[{"to":"a3_wyrm_crossing","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_wyrm","travelTime":"依实际行程","crossLayer":false,"openCondition":"这是外墙绕行，不等于正门放行。","hidden":true,"needs":"city-checkpoint","gate":"bypass"},{"to":"a3_wyrm_prison","travelTime":"依实际行程","crossLayer":false,"openCondition":"由侧门潜入或按其他实际结果进入。","hidden":true,"needs":"city-checkpoint","gate":"bypass"}]},{"id":"a3_fraygo","layer":"act3_wyrm","name":"弗雷戈招待所","worldbookId":"","aliases":["弗雷戈招待所","弗莱戈旅馆","弗雷戈旅馆","弗莱戈招待所","弗雷戈招待所（三层含暗室）","Fraygo's Flophouse"],"sourceIds":["LOC-WYR-03"],"heardHint":"按实际见闻登记。","visitedSummary":"弗雷戈招待所","travelAction":"我前往弗雷戈招待所，按现场情况决定如何通行。","x":54,"y":19,"neighbors":[{"to":"a3_wyrm_crossing","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_sharess","layer":"act3_wyrm","name":"夏芮丝的爱抚","worldbookId":"","aliases":["夏芮丝的爱抚","夏芮丝爱抚","夏芮丝的爱抚·大厅","夏芮丝的爱抚·包厢","Sharess' Caress"],"sourceIds":["LOC-WYR-04"],"heardHint":"按实际见闻登记。","visitedSummary":"夏芮丝的爱抚","travelAction":"我前往夏芮丝的爱抚，按现场情况决定如何通行。","x":68,"y":20,"neighbors":[{"to":"a3_wyrm_crossing","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_danthelon","layer":"act3_wyrm","name":"丹瑟隆的舞斧","worldbookId":"","aliases":["丹瑟隆的舞斧","丹瑟隆的飞斧","丹瑟隆舞斧","丹瑟隆飞斧","Danthelon's Dancing Axe"],"sourceIds":["LOC-WYR-02"],"heardHint":"按实际见闻登记。","visitedSummary":"丹瑟隆的舞斧","travelAction":"我前往丹瑟隆的舞斧，按现场情况决定如何通行。","x":56.99999999999999,"y":32,"neighbors":[{"to":"a3_wyrm_crossing","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_wyrm_prison","layer":"act3_wyrm","name":"飞龙岩监狱","worldbookId":"","aliases":["飞龙岩监狱","飞龙关监狱","飞龙岩地牢","飞龙岩要塞监狱","飞龙岩要塞地牢","Wyrm's Rock Prison"],"sourceIds":["LOC-WYR-09"],"heardHint":"按实际见闻登记。","visitedSummary":"飞龙岩监狱","travelAction":"我前往飞龙岩监狱，按现场情况决定如何通行。","x":72,"y":74,"neighbors":[{"to":"a3_wyrm_scaffolding","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_wyrm","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrmway","travelTime":"依实际行程","crossLayer":false,"openCondition":"确认飞龙岩监狱深处的隐蔽通道；获悉传闻不等于进入。","hidden":true}]},{"id":"a3_gur_camp","layer":"act3_rivington","name":"古尔营地","sourceIds":["LOC-RIV-07"],"worldbookId":"","aliases":["古尔营地","古尔人营地","利文顿古尔营地","Gur Camp"],"heardHint":"按实际见闻登记。","visitedSummary":"古尔营地","travelAction":"我前往古尔营地，按现场情况决定如何通行。","x":43,"y":89,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_angleiron","layer":"act3_rivington","name":"角铁地窖","sourceIds":["LOC-RIV-05"],"worldbookId":"","aliases":["角铁地窖","角铁的地窖","铁手侏儒地窖","Angleiron’s Cellar"],"heardHint":"按实际见闻登记。","visitedSummary":"角铁地窖","travelAction":"我前往角铁地窖，按现场情况决定如何通行。","x":47,"y":70,"neighbors":[{"to":"a3_rivington_shop","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_wyrmway","layer":"act3_wyrm","name":"巨龙通道","sourceIds":["LOC-WYR-10"],"worldbookId":"","aliases":["巨龙通道","飞龙之路","安苏试炼","The Wyrmway"],"heardHint":"按实际见闻登记。","visitedSummary":"巨龙通道","travelAction":"我前往巨龙通道，按现场情况决定如何通行。","x":84,"y":77,"neighbors":[{"to":"a3_wyrm_prison","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_ansur","travelTime":"依实际行程","crossLayer":true,"openCondition":"按已经找到的通路及现场试炼或其他合理方式实际抵达。","needs":"city-checkpoint","gate":"venue"}]},{"id":"a3_lower_market","layer":"act3_lower","name":"下城街市","sourceIds":["V2-02"],"worldbookId":"","aliases":["下城街市","下城区街市","下城区街道","下城区日常","下城区商业区","下城商业区","下城商业街","下城街道","博德之门街道","下城街区"],"heardHint":"按实际见闻登记。","visitedSummary":"下城街市","travelAction":"我前往下城街市，按现场情况决定如何通行。","x":82,"y":54,"neighbors":[{"to":"a3_lower","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_elfsong","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_sundries","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_fireworks","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_facemakers","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wine_festival","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_bloomridge","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_gazette","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_guildhall","travelTime":"依实际行程","crossLayer":true,"openCondition":"发现地面隐蔽入口后，再按实际结果通行。","hidden":true},{"to":"a3_inner_gate","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_artisan_gate","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_elfsong","layer":"act3_lower","name":"精灵之歌酒馆","sourceIds":["LOC-LOW-02"],"worldbookId":"","aliases":["精灵之歌酒馆","精灵之歌","Elfsong Tavern"],"heardHint":"按实际见闻登记。","visitedSummary":"精灵之歌酒馆","travelAction":"我前往精灵之歌酒馆，按现场情况决定如何通行。","x":85,"y":62,"neighbors":[{"to":"a3_lower","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_elfsong_cellar","travelTime":"依实际行程","crossLayer":true,"openCondition":"先发现酒馆下方通路。","hidden":true},{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_sundries","layer":"act3_lower","name":"巫术杂货店","sourceIds":["LOC-LOW-06"],"worldbookId":"","aliases":["巫术杂货店","巫术杂货店一层","魔法商店","Sorcerous Sundries"],"heardHint":"按实际见闻登记。","visitedSummary":"巫术杂货店","travelAction":"我前往巫术杂货店，按现场情况决定如何通行。","x":80,"y":56.99999999999999,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_ramazith","travelTime":"依实际行程","crossLayer":true,"openCondition":"通过有效入口或传送实际进入塔内；店内未自动进入高塔。","needs":"city-checkpoint","gate":"planar"}]},{"id":"a3_fireworks","layer":"act3_lower","name":"费洛吉尔的烟花店","sourceIds":["LOC-LOW-07"],"worldbookId":"","aliases":["费洛吉尔的烟花店","费洛吉尔烟花店","费洛吉尔烟火店","烟花店","Felogyr's Fireworks"],"heardHint":"按实际见闻登记。","visitedSummary":"费洛吉尔的烟花店","travelAction":"我前往费洛吉尔的烟花店，按现场情况决定如何通行。","x":78,"y":64,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_cemetery","layer":"act3_lower","name":"下城区墓园","sourceIds":["稿3.4"],"worldbookId":"","aliases":["下城区墓园","下城墓园","墓园","下城公墓","下城区公墓"],"heardHint":"按实际见闻登记。","visitedSummary":"下城区墓园","travelAction":"我前往下城区墓园，按现场情况决定如何通行。","x":91,"y":63,"neighbors":[{"to":"a3_bloomridge","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_tombstones","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_house_of_grief","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_bloomridge","layer":"act3_lower","name":"花岭公园","sourceIds":["LOC-LOW-15"],"worldbookId":"","aliases":["花岭公园","布鲁姆里奇公园","Bloomridge Park"],"heardHint":"按实际见闻登记。","visitedSummary":"花岭公园","travelAction":"我前往花岭公园，按现场情况决定如何通行。","x":88,"y":56.00000000000001,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_cemetery","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_north_wall","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_devils_fee","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_gazette","layer":"act3_lower","name":"博德之口报社","sourceIds":["LOC-LOW-04"],"worldbookId":"","aliases":["博德之口报社","博德之口","《博德之口》","Baldur's Mouth Gazette"],"heardHint":"按实际见闻登记。","visitedSummary":"博德之口报社","travelAction":"我前往博德之口报社，按现场情况决定如何通行。","x":90,"y":59,"neighbors":[{"to":"a3_lower","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_grey_harbor","layer":"act3_lower","name":"灰港码头","sourceIds":["LOC-LOW-10"],"worldbookId":"","aliases":["灰港码头","灰港","港口区","下城区港口区","灰色港湾","Grey Harbour Docks"],"heardHint":"按实际见闻登记。","visitedSummary":"灰港码头","travelAction":"我前往灰港码头，按现场情况决定如何通行。","x":74,"y":68,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_fireworks","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_water_queen","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_counting_house","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_flymm_cargo","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_foundry","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":true,"openCondition":"先确认码头的地下通路。","hidden":true}]},{"id":"a3_water_queen","layer":"act3_lower","name":"水女王之家","sourceIds":["LOC-LOW-10"],"worldbookId":"","aliases":["水女王之家","水女王之屋","水之女王之家","Water Queen's House"],"heardHint":"按实际见闻登记。","visitedSummary":"水女王之家","travelAction":"我前往水女王之家，按现场情况决定如何通行。","x":69,"y":71,"neighbors":[{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_counting_house","layer":"act3_lower","name":"会计所","sourceIds":["LOC-LOW-11"],"worldbookId":"","aliases":["会计所","会计事务所","会计所银行","会计所金库","计数之家","The Counting House"],"heardHint":"按实际见闻登记。","visitedSummary":"会计所","travelAction":"我前往会计所，按现场情况决定如何通行。","x":77,"y":70,"neighbors":[{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_cistern","travelTime":"依实际行程","crossLayer":true,"openCondition":"先查明金库附近通往地下的路线。","hidden":true}]},{"id":"a3_flymm_cargo","layer":"act3_lower","name":"弗林姆货运仓库","sourceIds":["LOC-LOW-12"],"worldbookId":"","aliases":["弗林姆货运仓库","弗林姆仓库","弗林姆货舱","弗莱姆货运仓库","弗林姆货仓","弗林姆货运","Flymm Cargo"],"heardHint":"按实际见闻登记。","visitedSummary":"弗林姆货运仓库","travelAction":"我前往弗林姆货运仓库，按现场情况决定如何通行。","x":65,"y":66,"neighbors":[{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_iron_throne","travelTime":"依实际行程","crossLayer":true,"openCondition":"必须实际抵达水下监狱；登艇、警告、掉头和下潜分别对待。","hidden":true,"needs":"city-checkpoint","gate":"submersible"}]},{"id":"a3_foundry","layer":"act3_lower","name":"钢铁卫士铸造厂","sourceIds":["LOC-LOW-13"],"worldbookId":"","aliases":["钢铁卫士铸造厂","钢铁卫士工厂","铸造厂","Steel Watch Foundry"],"heardHint":"按实际见闻登记。","visitedSummary":"钢铁卫士铸造厂","travelAction":"我前往钢铁卫士铸造厂，按现场情况决定如何通行。","x":72,"y":65,"neighbors":[{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_foundry_lab","travelTime":"依实际行程","crossLayer":false,"openCondition":"独立内区，按警戒及实际穿越情况裁定。","needs":"city-checkpoint","gate":"venue"},{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":true,"openCondition":"查明厂区检修通道后，按实际行动通行。","hidden":true}]},{"id":"a3_foundry_lab","layer":"act3_lower","name":"钢铁卫士铸造厂实验区","sourceIds":["LOC-LOW-13"],"worldbookId":"","aliases":["钢铁卫士铸造厂实验区","钢铁卫士铸造厂实验室","钢铁卫士铸造厂下层","铸造厂实验区","铸造厂实验室","铸造厂下层"],"heardHint":"按实际见闻登记。","visitedSummary":"钢铁卫士铸造厂实验区","travelAction":"我前往钢铁卫士铸造厂实验区，按现场情况决定如何通行。","x":70,"y":62,"neighbors":[{"to":"a3_foundry","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_tombstones","layer":"act3_lower","name":"坎达洛斯墓碑店","sourceIds":["LOC-LOW-16"],"worldbookId":"","aliases":["坎达洛斯墓碑店","坎达洛斯墓碑","坎达尔哈洛墓碑店","坎达洛的墓碑","Candulhallow's Tombstones"],"heardHint":"按实际见闻登记。","visitedSummary":"坎达洛斯墓碑店","travelAction":"我前往坎达洛斯墓碑店，按现场情况决定如何通行。","x":92,"y":68,"neighbors":[{"to":"a3_cemetery","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_murder_tribunal","travelTime":"依实际行程","crossLayer":true,"openCondition":"按已发现的暗入口和实际行动进入裁判所。","hidden":true}]},{"id":"a3_house_of_grief","layer":"act3_lower","name":"哀伤之邸","sourceIds":["LOC-LOW-17"],"worldbookId":"","aliases":["哀伤之邸","悲伤之邸","悲伤之屋","忧伤之邸","House of Grief"],"heardHint":"按实际见闻登记。","visitedSummary":"哀伤之邸","travelAction":"我前往哀伤之邸，按现场情况决定如何通行。","x":96,"y":63,"neighbors":[{"to":"a3_cemetery","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_sharran_cloister","travelTime":"依实际行程","crossLayer":true,"openCondition":"以实际获得接引、潜行、交涉或其他合理行动进入；不代替影心决定。","needs":"city-checkpoint","gate":"venue"}]},{"id":"a3_devils_fee","layer":"act3_lower","name":"魔鬼的小费","sourceIds":["LOC-LOW-19"],"worldbookId":"","aliases":["魔鬼的小费","魔鬼的小费杂货店","Devil's Fee"],"heardHint":"按实际见闻登记。","visitedSummary":"魔鬼的小费","travelAction":"我前往魔鬼的小费，按现场情况决定如何通行。","x":95,"y":59,"neighbors":[{"to":"a3_bloomridge","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_house_of_hope","travelTime":"依实际行程","crossLayer":true,"openCondition":"先确认阿弗纳斯实际跨界，打听仪式或提到希望之邸不算抵达。","hidden":true,"needs":"city-checkpoint","gate":"planar"}]},{"id":"a3_north_wall","layer":"act3_lower","name":"下城北墙","sourceIds":["V2-Q23"],"worldbookId":"","aliases":["下城北墙","下城区北墙","下城区北侧城墙","下城北侧城墙"],"heardHint":"按实际见闻登记。","visitedSummary":"下城北墙","travelAction":"我前往下城北墙，按现场情况决定如何通行。","x":96,"y":53,"neighbors":[{"to":"a3_bloomridge","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_manor_lane","travelTime":"依实际行程","crossLayer":true,"openCondition":"下城北墙是线索和潜入点；发现通路并实越后才抵达上城后巷。","hidden":true,"needs":"city-checkpoint","gate":"hidden-approach"},{"to":"a3_wall_walk","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_facemakers","layer":"act3_lower","name":"易容精品店","sourceIds":["LOC-LOW-14"],"worldbookId":"","aliases":["易容精品店","易容者精品店","易容师精品店","裁缝店","Facemaker's Boutique"],"heardHint":"按实际见闻登记。","visitedSummary":"易容精品店","travelAction":"我前往易容精品店，按现场情况决定如何通行。","x":91,"y":55.00000000000001,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_wine_festival","layer":"act3_lower","name":"葡萄酒节会场","sourceIds":["稿5.1"],"worldbookId":"","aliases":["葡萄酒节会场","葡萄酒节","下城区品酒会","下城葡萄酒节"],"heardHint":"按实际见闻登记。","visitedSummary":"葡萄酒节会场","travelAction":"我前往葡萄酒节会场，按现场情况决定如何通行。","x":87,"y":67,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_inner_gate","layer":"act3_upper","name":"上城区内城门","sourceIds":["V2-02"],"worldbookId":"","aliases":["上城区内城门","内城门","上城内城门","上城城门","上城区入口","Inner City Gate","博德之门内城门","博德之门（内城门）"],"heardHint":"按实际见闻登记。","visitedSummary":"上城区内城门","travelAction":"我前往上城区内城门，按现场情况决定如何通行。","x":88,"y":39,"neighbors":[{"to":"a3_lower","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"内城门通行只获得进入街区的机会；正常查验、交涉及其他合理手段皆可。","needs":"city-checkpoint","gate":"upper"},{"to":"a3_council_forecourt","travelTime":"依实际行程","crossLayer":false,"openCondition":"从内城门进入公开前庭须实际通过；不是进入议会厅。","needs":"city-checkpoint","gate":"upper"},{"to":"a3_artisan_gate","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_council_forecourt","layer":"act3_upper","name":"议会前庭","sourceIds":["V2-02"],"worldbookId":"","aliases":["议会前庭","上城区议会前庭","高厅前庭"],"heardHint":"按实际见闻登记。","visitedSummary":"议会前庭","travelAction":"我前往议会前庭，按现场情况决定如何通行。","x":92,"y":25,"neighbors":[{"to":"a3_inner_gate","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_council","travelTime":"依实际行程","crossLayer":false,"openCondition":"按现场状态查看开放旁听、邀请、调查许可、潜入或其他真实抵达。入城并不包含旁听许可。","needs":"city-checkpoint","gate":"council"},{"to":"a3_ducal_office","travelTime":"依实际行程","crossLayer":false,"openCondition":"办公处独立进出：预约、查卷、潜入与私人会面按实际结果裁定。","needs":"city-checkpoint","gate":"ducal-office"}]},{"id":"a3_ducal_office","layer":"act3_upper","name":"公爵办公处","sourceIds":["V2-Q13"],"worldbookId":"","aliases":["公爵办公处","上城区公爵办公处","上城区戈塔什办公室","戈塔什办公室","大公爵办公室","公爵办公室"],"heardHint":"按实际见闻登记。","visitedSummary":"公爵办公处","travelAction":"我前往公爵办公处，按现场情况决定如何通行。","x":97,"y":16,"neighbors":[{"to":"a3_council_forecourt","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_council","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_watch_citadel","layer":"act3_upper","name":"守望者堡垒","sourceIds":["V2-02"],"worldbookId":"","aliases":["守望者堡垒","守望者城堡","上城区守望者堡垒","Watch Citadel"],"heardHint":"按实际见闻登记。","visitedSummary":"守望者堡垒","travelAction":"我前往守望者堡垒，按现场情况决定如何通行。","x":79,"y":20,"neighbors":[{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wall_walk","travelTime":"依实际行程","crossLayer":false,"openCondition":"经开放巡道、获得守卫相助或以实际合理行动进入。","needs":"city-checkpoint","gate":"venue"}]},{"id":"a3_wall_walk","layer":"act3_upper","name":"城墙巡道","sourceIds":["V2-02"],"worldbookId":"","aliases":["城墙巡道","上城区城墙巡道","守望者城墙巡道"],"heardHint":"按实际见闻登记。","visitedSummary":"城墙巡道","travelAction":"我前往城墙巡道，按现场情况决定如何通行。","x":84,"y":17,"neighbors":[{"to":"a3_watch_citadel","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_north_wall","travelTime":"依实际行程","crossLayer":true,"openCondition":"依实际走过城墙巡道、合适落脚点和可用出口确认。","hidden":true,"needs":"city-checkpoint","gate":"hidden-approach"}]},{"id":"a3_hall_of_wonders","layer":"act3_upper","name":"万奇高堂","sourceIds":["V2-02"],"worldbookId":"","aliases":["万奇高堂","万奇大厅","奇迹大厅","Hall of Wonders","贡德主神殿","High House of Wonders"],"heardHint":"按实际见闻登记。","visitedSummary":"万奇高堂","travelAction":"我前往万奇高堂，按现场情况决定如何通行。","x":82,"y":35,"neighbors":[{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_artisan_gate","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_artisan_gate","layer":"act3_upper","name":"工匠侧门","sourceIds":["V2-02"],"worldbookId":"","aliases":["工匠侧门","上城区工匠侧门","万奇高堂侧门"],"heardHint":"按实际见闻登记。","visitedSummary":"工匠侧门","travelAction":"我前往工匠侧门，按现场情况决定如何通行。","x":82,"y":43,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_inner_gate","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_hall_of_wonders","travelTime":"依实际行程","crossLayer":false,"openCondition":"工匠差事、邀请、交涉、获悉出口及其他合理方式均由现场裁定。","needs":"city-checkpoint","gate":"upper"}]},{"id":"a3_patriar_street","layer":"act3_upper","name":"帕特里亚贵族宅邸街","sourceIds":["V2-02"],"worldbookId":"","aliases":["帕特里亚贵族宅邸街","贵族宅邸街","帕特里亚宅邸街","上城区贵族区","上城区贵族宅邸","上城贵族宅邸街","庄园生区","帕特里亚贵族住宅区","Manorborn"],"heardHint":"按实际见闻登记。","visitedSummary":"帕特里亚贵族宅邸街","travelAction":"我前往帕特里亚贵族宅邸街，按现场情况决定如何通行。","x":92,"y":33,"neighbors":[{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_cazador_palace","travelTime":"依实际行程","crossLayer":false,"openCondition":"宅邸有别于公开街道；做客、调查、潜入、强攻或其他实际结果皆可。","needs":"city-checkpoint","gate":"venue"},{"to":"a3_manor_lane","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明贵族宅邸的后巷。","hidden":true}]},{"id":"a3_cazador_palace","layer":"act3_upper","name":"卡扎多尔宫殿","sourceIds":["V2-Q23"],"worldbookId":"","aliases":["卡扎多尔宫殿","卡扎多尔的宫殿","萨尔庄园","扎尔宅邸","扎尔宫殿","吸血鬼宫殿","卡扎多尔宅邸","Szarr Palace","扎尔庄园"],"heardHint":"按实际见闻登记。","visitedSummary":"卡扎多尔宫殿","travelAction":"我前往卡扎多尔宫殿，按现场情况决定如何通行。","x":98,"y":28.999999999999996,"neighbors":[{"to":"a3_patriar_street","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_cazador_ritual","travelTime":"依实际行程","crossLayer":false,"openCondition":"先找到宫殿地下通路，实际抵达才发现仪式区域。","hidden":true},{"to":"a3_manor_lane","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_manor_lane","layer":"act3_upper","name":"庄园后巷","sourceIds":["V2-02"],"worldbookId":"","aliases":["庄园后巷","上城区庄园后巷","贵族宅邸后巷","上城庄园后巷"],"heardHint":"按实际见闻登记。","visitedSummary":"庄园后巷","travelAction":"我前往庄园后巷，按现场情况决定如何通行。","x":97,"y":38,"neighbors":[{"to":"a3_patriar_street","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_cazador_palace","travelTime":"依实际行程","crossLayer":false,"openCondition":"先发现庄园后巷的仆役通道。","hidden":true},{"to":"a3_old_freight_lift","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_north_wall","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_ramazith","layer":"act3_upper","name":"拉玛吉斯高塔","sourceIds":["LOC-LOW-06"],"worldbookId":"","aliases":["拉玛吉斯高塔","拉玛吉斯塔","Ramazith’s Tower"],"heardHint":"按实际见闻登记。","visitedSummary":"拉玛吉斯高塔","travelAction":"我前往拉玛吉斯高塔，按现场情况决定如何通行。","x":88,"y":11,"neighbors":[{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_sundries","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_high_hall_muster","layer":"act3_upper","name":"高厅战时集结处","sourceIds":["V2-Q26"],"worldbookId":"","aliases":["高厅战时集结处","战时高厅集结处","高厅集结处"],"heardHint":"按实际见闻登记。","visitedSummary":"高厅战时集结处","travelAction":"我前往高厅战时集结处，按现场情况决定如何通行。","phase":"endgame-only","x":92,"y":11,"neighbors":[],"terminalStage":"战时上城区","terminalImplemented":true},{"id":"a3_old_freight_lift","layer":"act3_under","name":"旧运货梯","sourceIds":["V2-02"],"worldbookId":"","aliases":["旧运货梯","地下旧运货梯","旧货梯","上城旧运货梯"],"heardHint":"按实际见闻登记。","visitedSummary":"旧运货梯","travelAction":"我前往旧运货梯，按现场情况决定如何通行。","x":81,"y":80,"neighbors":[{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_manor_lane","travelTime":"依实际行程","crossLayer":true,"openCondition":"先确认升降机或替代路线，查验完好情况后现场裁定。","hidden":true,"needs":"city-checkpoint","gate":"hidden-approach"}]},{"id":"a3_cazador_ritual","layer":"act3_upper","name":"卡扎多尔宫殿仪式地下室","sourceIds":["V2-Q23"],"worldbookId":"","aliases":["卡扎多尔宫殿仪式地下室","卡扎多尔仪式地下室","卡扎多尔地牢","宫殿仪式地下室","扎尔宅邸地牢","卡扎多尔飞升仪式场","卡扎多尔的飞升祭坛","卡扎多尔宫殿地下仪式厅","扎尔宅邸地下仪式厅"],"heardHint":"按实际见闻登记。","visitedSummary":"卡扎多尔宫殿仪式地下室","travelAction":"我前往卡扎多尔宫殿仪式地下室，按现场情况决定如何通行。","parentId":"a3_cazador_palace","subArea":"underground","x":98,"y":78,"neighbors":[{"to":"a3_cazador_palace","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_elfsong_cellar","layer":"act3_under","name":"精灵之歌地下室","sourceIds":["LOC-LOW-02"],"worldbookId":"","aliases":["精灵之歌地下室","精灵之歌酒馆地窖","精灵之歌酒馆地下室","君主旧居","皇帝旧居"],"heardHint":"按实际见闻登记。","visitedSummary":"精灵之歌地下室","travelAction":"我前往精灵之歌地下室，按现场情况决定如何通行。","x":87,"y":76,"neighbors":[{"to":"a3_elfsong","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明地下通路，实际进入后才登记。","hidden":true}]},{"id":"a3_iron_throne","layer":"act3_under","name":"钢铁王座","sourceIds":["LOC-LOW-12"],"worldbookId":"","aliases":["钢铁王座","铁王座","铁王座水下监狱","钢铁王座水下监狱","水下监狱","Iron Throne"],"heardHint":"按实际见闻登记。","visitedSummary":"钢铁王座","travelAction":"我前往钢铁王座，按现场情况决定如何通行。","x":65,"y":85,"neighbors":[{"to":"a3_flymm_cargo","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_guildhall","layer":"act3_under","name":"公会总部","sourceIds":["LOC-SEW-02"],"worldbookId":"","aliases":["公会总部","盗贼公会总部","盗贼公会","公会大厅","Guildhall"],"heardHint":"按实际见闻登记。","visitedSummary":"公会总部","travelAction":"我前往公会总部，按现场情况决定如何通行。","x":78,"y":89,"neighbors":[{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_cistern","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明公会通往蓄水池的连接。","hidden":true}]},{"id":"a3_cistern","layer":"act3_under","name":"废弃蓄水池","sourceIds":["LOC-SEW-03"],"worldbookId":"","aliases":["废弃蓄水池","废弃蓄水库","下城区废弃蓄水池","蓄水池","Abandoned Cistern"],"heardHint":"按实际见闻登记。","visitedSummary":"废弃蓄水池","travelAction":"我前往废弃蓄水池，按现场情况决定如何通行。","x":91,"y":87,"neighbors":[{"to":"a3_counting_house","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_guildhall","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_undercity_ruins","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明蓄水池的地下支路。","hidden":true}]},{"id":"a3_undercity_ruins","layer":"act3_under","name":"地下城遗迹","sourceIds":["LOC-SEW-04"],"worldbookId":"","aliases":["地下城遗迹","下城废墟","地下遗迹","下城遗迹","Undercity Ruins"],"heardHint":"按实际见闻登记。","visitedSummary":"地下城遗迹","travelAction":"我前往地下城遗迹，按现场情况决定如何通行。","x":92,"y":92,"neighbors":[{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_cistern","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_bhaal_temple","travelTime":"依实际行程","crossLayer":false,"openCondition":"按门禁、密道、战斗或其他实际场景结果进入；不强制完成裁判所。","needs":"city-checkpoint","gate":"venue"},{"to":"a3_morphic_pool_approach","travelTime":"依实际行程","crossLayer":false,"openCondition":"仅到池前；抵达不自动开启最终战，也不结束自由探索。","needs":"city-checkpoint","gate":"endgame-approach"}]},{"id":"a3_bhaal_temple","layer":"act3_under","name":"巴尔神殿","sourceIds":["LOC-SEW-04"],"worldbookId":"","aliases":["巴尔神殿","巴尔神庙","Temple of Bhaal"],"heardHint":"按实际见闻登记。","visitedSummary":"巴尔神殿","travelAction":"我前往巴尔神殿，按现场情况决定如何通行。","x":98,"y":94,"neighbors":[{"to":"a3_undercity_ruins","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_morphic_pool_approach","layer":"act3_under","name":"变体池前路","sourceIds":["LOC-SEW-05"],"worldbookId":"","aliases":["变体池前路","变身池前路","变体池入口","变身池入口","变体池船坞","变体池方向"],"heardHint":"按实际见闻登记。","visitedSummary":"变体池前路","travelAction":"我前往变体池前路，按现场情况决定如何通行。","phase":"pre-final-approach","x":95,"y":97,"neighbors":[{"to":"a3_undercity_ruins","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_murder_tribunal","layer":"act3_under","name":"巴尔谋杀裁判所","sourceIds":["LOC-LOW-16"],"worldbookId":"","aliases":["巴尔谋杀裁判所","谋杀裁判所","谋杀法庭","Murder Tribunal"],"heardHint":"按实际见闻登记。","visitedSummary":"巴尔谋杀裁判所","travelAction":"我前往巴尔谋杀裁判所，按现场情况决定如何通行。","x":97,"y":83,"neighbors":[{"to":"a3_tombstones","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_sharran_cloister","layer":"act3_under","name":"哀伤之邸暗影回廊","sourceIds":["LOC-LOW-17"],"worldbookId":"","aliases":["哀伤之邸暗影回廊","悲伤之邸地下室","莎尔修道院","暗影回廊","悲伤之邸暗影回廊","Cloister of Sombre Embrace"],"heardHint":"按实际见闻登记。","visitedSummary":"哀伤之邸暗影回廊","travelAction":"我前往哀伤之邸暗影回廊，按现场情况决定如何通行。","x":98,"y":67,"neighbors":[{"to":"a3_house_of_grief","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_house_of_hope","layer":"act3_under","name":"希望之邸","sourceIds":["LOC-LOW-19"],"worldbookId":"","aliases":["希望之邸","希望之屋","阿弗纳斯·希望之邸","House of Hope"],"heardHint":"按实际见闻登记。","visitedSummary":"希望之邸","travelAction":"我前往希望之邸，按现场情况决定如何通行。","x":99,"y":72,"neighbors":[{"to":"a3_devils_fee","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_ansur","layer":"act3_under","name":"巨龙密室","sourceIds":["LOC-WYR-10"],"worldbookId":"","aliases":["巨龙密室","安苏巢穴","安苏密室","巨龙安苏密室","Dragon's Sanctum"],"heardHint":"按实际见闻登记。","visitedSummary":"巨龙密室","travelAction":"我前往巨龙密室，按现场情况决定如何通行。","x":76,"y":83,"neighbors":[{"to":"a3_wyrmway","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_morphic_pool","layer":"act3_under","name":"变体池","aliases":["变体池","变身池","变体池内","变体池水域"],"phase":"endgame-only","terminalStage":"终局已启程","terminalImplemented":true,"x":50,"y":50,"neighbors":[],"worldbookId":"","heardHint":"","visitedSummary":"变体池","travelAction":"","sourceIds":["Endgame-1"]},{"id":"a3_endgame_astral","layer":"act3_endgame","name":"终局星界棱镜","aliases":["终局星界棱镜","终局星界","终局棱镜","变体池后的星界棱镜"],"phase":"endgame-only","terminalStage":"星界抉择","terminalImplemented":true,"x":50,"y":50,"neighbors":[],"worldbookId":"","heardHint":"","visitedSummary":"终局星界棱镜","travelAction":"","sourceIds":["Endgame-1"]},{"id":"a3_endgame_brain","layer":"act3_endgame","name":"终脑决战场","aliases":["终脑决战场","终脑决战","终脑顶端","耐色脑顶端"],"phase":"endgame-only","terminalStage":"最终决战","terminalImplemented":true,"x":50,"y":50,"neighbors":[],"worldbookId":"","heardHint":"","visitedSummary":"终脑决战场","travelAction":"","sourceIds":["Endgame-1"]},{"id":"a3_endgame_docks","layer":"act3_lower","name":"终局码头","aliases":["终局码头","码头余波","终战后的灰港码头","终战后的码头"],"phase":"endgame-only","terminalStage":"码头余波","terminalImplemented":true,"x":50,"y":50,"neighbors":[],"worldbookId":"","heardHint":"","visitedSummary":"终局码头","travelAction":"","sourceIds":["Endgame-1"]},{"id":"a3_endgame_reunion","layer":"act3_endgame","name":"守墓人重逢营地","aliases":["守墓人重逢营地","六个月后重逢营地","半年后重逢营地"],"phase":"endgame-only","terminalStage":"半年聚会","terminalImplemented":true,"x":62,"y":69,"neighbors":[],"worldbookId":"","heardHint":"","visitedSummary":"守墓人重逢营地","travelAction":"","sourceIds":["Neon-18"]}]});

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
  return growthProficiency(actor.等级);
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

function effectAfterTurn(actor,previous,state,before,message,reply) {
  const afterFight = state.当前遭遇;
  const priorFight = before.当前遭遇;
  const long = state.世界与场景.经过天数 > before.世界与场景.经过天数 &&
    state.世界与场景.短休剩余 === 2 && state.世界与场景.时间段 === '清晨';
  const short = state.世界与场景.短休剩余 < before.世界与场景.短休剩余;

  if (long) return resetActorTraitCharges(resetActorEffects(!priorFight?.战斗中&&!afterFight?.战斗中&&bg3Race.acknowledgedRest('长休',message,reply)?bg3Race.sync(actor,actor,'长休'):actor,true));
  if (short) {
    const rested = resetActorEffects(!priorFight?.战斗中&&!afterFight?.战斗中&&bg3Race.acknowledgedRest('短休',message,reply)?bg3Race.sync(actor,actor,'短休'):actor,false);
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
      if(event.来源===b2Invis.origin)return state;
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
      if(event.名称===b2Invis.focus||event.来源===b2Invis.origin)return state;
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

const bg3Alpha4FirstArea=(function firstAreaFacts(spec,prefix,quests){
 const chapter='第三幕', opening=prefix+'入城开篇', checkpoint=prefix+'南部哨所';
 const at=s=>act1PlaceId(s?.世界与场景);
 const now=s=>s?.任务与剧情标记??{};
 const flag=s=>now(s).关键抉择??{};
 const valid=s=>s?.世界与场景?.章节===chapter && flag(s)['第二幕·交接']==='已完成' && flag(s)['第二幕·主线阶段']==='第三幕已接续';
 const notReal=/(?:倘若|如果|假如|若要|一旦|据说|听说|传闻|似乎|仿佛|以为|猜测|也许|可能|本可|只要|将会|即将|想要|打算|企图|试图|尝试|没找到|未找到|没能|未能|未曾|尚未|并未|没有|无法|不能|拒绝|失败|落空)|[?？]/u;
 const owner=/^(?:(?:随后|片刻后|最终|于是|这时|当下|检查之后)[，,\s]*)?(?:你们|你和(?:队伍|小队|同伴|队友)|你|一行人|全队|队伍|小队|主角)(?!的)/u;
 const intent=/调查|查看|验尸|查验|查找|查探|检查|搜索|搜查|寻找|探查|搜寻|拾取|捡起|取走|辨认|质问|追问|审问|盘问|逼问|找|搜|翻|掀|打开|开启|拆|辨|问|接下|接手|接受|答应|应允|确认|继续/u;
 const npcDead=/^(?:死亡|已死亡|阵亡|已阵亡|已遇难|遇难|确认死亡|被处决)$/u;
 function settle(s,b,events,reply,input,failed,assistantFloor=true){
  if(!b)return s;
  const next=now(s), old=now(b), flags={...flag(s)}, tasks={...next.活跃任务};
  for(const k of Object.keys(flags))if(k.startsWith(prefix))delete flags[k];
  for(const k of Object.keys(flag(b)))if(k.startsWith(prefix))flags[k]=flag(b)[k];
  for(const k of quests){delete tasks[k];if(Object.hasOwn(old.活跃任务??{},k)){const t=old.活跃任务[k];tasks[k]=typeof t?.当前节点==="string"&&t.当前节点.endsWith("；下城区后续暂未开放")?{...t,当前节点:t.当前节点.replace("；下城区后续暂未开放","；可继续在城内查证")}:t;}}
  const apply=()=>({...s,任务与剧情标记:{...next,关键抉择:flags,活跃任务:tasks}});
  if(!valid(s)||failed||!reply?.trim())return apply();
  if(!valid(b)){if(at(s)==='a3_rivington')flags[opening]='首次抵达';return apply();}
  if(!assistantFloor || events?.some(e=>e.类型==='第二幕结算'&&e.事项==='第三幕离境'))return apply();
  if(flags[opening]==='首次抵达')flags[opening]='已承接';
  const from=at(b), to=at(s);
  if(from==='a3_wyrm_checkpoint' && ['a3_wyrm_crossing','a3_wyrm','a3_lower'].includes(to)){
    const local=events?.find(e=>e.类型==='城市通行'&&e.地点===to);
    flags[checkpoint]=local?.方式==='非常规'?'已绕过':'已通过';
  }
  if(!act2NarrativeSentences(input??'').some(l=>!notReal.test(l)&&intent.test(l)&&!/(?:别|不|暂不|先不|不想|不要)(?:再|去|先|动手)?(?:调查|追问|搜|查|接|答应|找|问|碰)/u.test(l)))return apply();
  const lines=act2NarrativeSentences(reply).map(l=>l.trim()).filter(l=>l&&!notReal.test(l));
  for(const ev of events??[]){
    if(ev.类型!=='第三幕线索')continue;
    const row=spec.find(x=>x[0]===ev.事项);
    if(!row)continue;
    const [name,q,allowed,objects,actions,node]=row, k=prefix+name;
    if(flags[k]||from!==to||!allowed.includes(to)||!ev.依据)continue;
    const proof=plainMapEvidence(ev.依据);
    if(proof.length<4||!objects.some(o=>proof.includes(o))||!actions.some(a=>proof.includes(a)))continue;
    if(!lines.some(l=>{
      if(!owner.test(l))return false;
      const p=plainMapEvidence(l),i=p.indexOf(proof);
      return i>=0&&!/(?:看着|望着|目睹|旁观|听见|看见|见到|让|派)\S{0,18}(?:守卫|卫兵|士兵|旅人|别人|难民|商人|他|她)/u.test(p.slice(0,i+proof.length));
    }))continue;
    if(name==='烟花店口供'&&(!spec.some(([n,i])=>i===1&&n!==name&&flags[prefix+n]==='已确认') ||
      Object.entries(flags).some(([k,v])=>/(?:NPC|见闻)[：:](?:阿福尔|阿尔弗格)(?:·格雷戈里奥)?$/u.test(k)&&npcDead.test(v))))continue;
    const task=tasks[quests[q]];
    flags[k]='已确认';
    if(!task||task.状态==='进行中')tasks[quests[q]]={类型:'支线',状态:'进行中',当前节点:node,关注度:'中'};
  }
  return apply();
 }
 function prompt(s){
   if(!valid(s))return '';
   const ids=spec.filter(([name,,places])=>places.includes(at(s))&&!flag(s)[prefix+name]).map(([name])=>name);
   const known=spec.filter(([name])=>flag(s)[prefix+name]==='已确认').map(([name])=>name);
   const parts=['第三幕首区：调查可选；无支线、无请柬时，仍按实际交涉、放行、绕行、飞行、传送或突破结算通行。进城不是参加加冕，也不是答应合作。途经、传闻、提问不是发现；不要自动给奖励或结案。保留第一、第二幕逐人存亡。铁手侏儒不保证出现或援助。作者稿里的秘密和后续是主持人备查，未被角色查实时不要泄露。'];
   if(flag(s)[checkpoint])parts.push('此前已越过南部哨所。不要重演其首次盘查；要塞北侧是另一处实际核验。');
   if(known.length)parts.push('本队已查实的首区线索：'+known.join('、')+'。后续调查可从不同线索展开，发现和结案分别确认。');
   if(ids.length)parts.push('本场可登记事实（不是预设结果）：'+ids.join('、')+'。玩家调查且正文确实查实后，在 /冒险事件 数组附 {类型:"第三幕线索",事项:"对应事项",依据:"含发现动作及对象的连续肯定旁白短句"}；不要直接写任务或线索标记。单纯到访不算调查或领委托。');
   return '【第三幕首区接口】'+parts.join('\n');
 }
 return {settle,prompt};
})([["神殿验尸",0,["a3_temple_cellar"],["伤口","验尸","遗体"],["查实","确认","查明","发现","辨认出","看出"],"发现遗体线索；可继续在城内查证"],["神殿凶器",0,["a3_temple_caves"],["凶器","沾血的匕首","带血的匕首"],["找到","发现","取得","拾起","查实"],"发现神殿洞穴凶器；可继续在城内查证"],["花纹钥匙",0,["a3_temple_caves"],["花纹钥匙","花纹的钥匙","带花纹的钥匙","碎花钥匙"],["找到","发现","取得","拾起"],"发现花纹钥匙；可追查弗雷戈招待所"],["旅店名单",0,["a3_fraygo"],["谋杀名单","受害者名单","目标名单"],["找到","发现","取得","确认","查实"],"发现弗雷戈招待所名单；可继续在城内查证"],["爆炸玩具",1,["a3_barn"],["爆炸玩具","炸弹玩具","泰迪熊","炸弹熊"],["找到","发现","查实","拆除","拆掉","拆解","确认"],"发现谷仓爆炸玩具；可继续在城内查证"],["烟花店密信",1,["a3_arfurs_cellar"],["密信","威胁信","敲诈信","草图"],["找到","发现","取得","拾起","查实"],"找到宅邸调查线索；可继续在城内查证"],["烟花店口供",1,["a3_arfurs","a3_sharess"],["费洛吉尔烟花店","费洛吉尔的烟花店","烟花店"],["查实","证实","确认","问出","逼问出","从阿福尔口中获知","从阿尔弗格口中获知"],"查实烟花店口供；可继续在城内查证"],["小丑委托",2,["a3_circus"],["德里波斯","小丑"],["接下","接受","答应寻找","应允寻找"],"接下寻找小丑的委托；跨区收集和交付暂未开放"]],"第三幕·首区·",["开放之手神殿谋杀案","可疑玩具","寻找小丑德里波斯"]);
const bg3Alpha4Results=(function cityQuestFactory(rows,{at,sentences,plain}){
 const prefix='第三幕·结果·', K=k=>prefix+k, f=s=>s?.任务与剧情标记?.关键抉择||{};
 const ownedTasks=new Set(rows.map(r=>r[1]));
 // Native camp scene; this sentinel is not a new map destination.
 const site=s=>/^(?:营地|博德之门营地)(?:[·・—].{1,24})?$/u.test((s?.世界与场景?.当前地点||s?.世界与场景?.当前区域||'').trim())?'a3_camp':at(s);
 const firstAreaOwns=new Set(['开放之手神殿谋杀案','可疑玩具']);
 const ok=s=>s?.世界与场景?.章节==='第三幕'&&f(s)['第二幕·交接']==='已完成'&&f(s)['第二幕·主线阶段']==='第三幕已接续';
 const specs=new Map(rows.map(x=>[x[0],{sites:x[2],who:new RegExp(x[3],'u'),verb:new RegExp(x[4],'u'),task:x[1],status:x[5]}]));
 const npcEnd=/^(?:死|死亡|已死|已死亡|身亡|阵亡|已阵亡|遇难|已遇难|被处决|确认死亡)$/u;
 const denied=/(?:如果|倘若|假如|尚未|并未|未能|没有|不能|未曾|还没|也许|似乎|传闻|听说|据说|谎称|假扮|伪造|幻象|声称|冒充|尝试|试图|假装|打算|拒绝|梦见|计划|预言|答应(?:去|要|将)|险些|可能|或许|误以为|刚想|不曾|并没有|没能|失败|谣言|设想|假死|承诺|许诺)|[?？]/u;
 const main=new Set(['戈塔什加冕','戈塔什合作','对抗戈塔什','追查奥林']);
 const named=new Set(['奥林绑架','奥林人质获救','王座具名在押','王座具名登艇','王座具名撤离']);
 const names=/^[\u4e00-\u9fffA-Za-z][\u4e00-\u9fffA-Za-z·.' -]{1,32}$/u;
 const generic=/^(?:人质|囚犯|囚徒|众人|所有人|全部|难民|所有囚犯|公爵|阁下|同伴|你们)$/u;
 const altSafe=['雷文加德','乌尔德·雷文加德','乌尔德雷文加德','大公爵雷文加德','雷文加德大公爵','公爵雷文加德'];
 const canon=n=>altSafe.includes(n)?'雷文加德':n;
 const alias=(n,l)=>canon(n)==='雷文加德'?l.includes('雷文加德'):l.includes(n);
 const deadActor=(n,l)=>l.split(/[，,；;。]/u).some(cl=>{
  const direct=new RegExp(n+'(?:应声|终于|当场|彻底|已经|倒地后|的肉身|最终|被你们|被击中后)*(?:被(?:击杀|击毙)|死去|身亡|死亡|断气|咽气)','u');
  const caused=new RegExp('(?:击杀|击毙|确认死亡的是)了?'+n+'(?!的|部下|卫队|幻影)','u');
  return direct.test(cl)||caused.test(cl);
 });
 const opp={加冕完成:'加冕中止',加冕中止:'加冕完成',仪式中止:'飞升完成',飞升完成:'仪式中止',卡扎多尔囚徒释放:'卡扎多尔囚徒杀死',卡扎多尔囚徒杀死:'卡扎多尔囚徒释放',铸造厂停机:'铸造厂摧毁'};
 function dead(flags,n){return flags[K(n+'死亡')]==='已确认'||Object.entries(flags).some(([k,v])=>/(?:NPC|见闻|具名囚徒)[：:]/u.test(k)&&canon(k.split(/[：:]/u).at(-1))===canon(n)&&npcEnd.test(v));}
 const record=(p,word)=>p[K(word)]==='已确认';
 function prompt(s){
   if(!ok(s))return '';
   const atId=site(s), flags=f(s);
   const offered=rows.filter(([id,,places])=>places.includes(atId)&&(!record(flags,id)||named.has(id))).map(([id])=>id);
   const confirmed=Object.entries(flags).filter(([k,v])=>k.startsWith(prefix)&&v==='已确认').map(([k])=>k.slice(prefix.length));
   const note='出席／典礼完成／政治合作／死亡／取得耐色石分别处理；不在现场不会自动出席。缺席仅表示无出席记录，不自动完成典礼或结盟。绑架必须有确切目标；解开锁链不等于人质安全离开。水牢下潜、逐名在押、登艇与安全撤离分开，返航不等于下潜；同伴缺席不代作个人选择。三石齐不自动开始终局。不要直接改写这里的已确认永久标记。';
   if(offered.length) return '【第三幕永久事实】'+note+(confirmed.length?'\n已确认：'+confirmed.join('、'):'')+'\n此场景可登记：'+offered.join('、')+'；正文确实发生时，冒险事件写 {"类型":"第三幕结果","事项":"对应事实","依据":"包含主体、对象和结果的完整肯定旁白短句"}。绑架、人质与王座囚徒另填 对象 为已核实的单个人物名。登记不等于自动发奖励。';
   return confirmed.length?'【第三幕永久事实】'+note+'\n已确认：'+confirmed.join('、'):'';
 }
 function settle(s,b,events,reply,assistant=true){
   if(!b||(!ok(b)&&!ok(s)))return s;
   const old=f(b), flags={...f(s)}, next=s.任务与剧情标记||{}, tasks={...next.活跃任务};
   for(const k of Object.keys(flags))if(k.startsWith(prefix))delete flags[k];
   for(const k of Object.keys(old))if(k.startsWith(prefix))flags[k]=old[k];
   const phaseKey='第三幕·主线阶段';
   if(Object.hasOwn(old,phaseKey))flags[phaseKey]=old[phaseKey];else delete flags[phaseKey];
   for(const k of ownedTasks){if(firstAreaOwns.has(k))continue;if(Object.hasOwn(b.任务与剧情标记?.活跃任务||{},k))tasks[k]=b.任务与剧情标记.活跃任务[k];else delete tasks[k];}
   const result=()=>({...s,任务与剧情标记:{...next,关键抉择:flags,活跃任务:tasks}});
   if(!assistant||!ok(b)||!ok(s)||!reply?.trim())return result();
   const from=site(b),to=site(s);
   const narrative=sentences(reply).map(l=>l.trim()).filter(l=>l&&!denied.test(l));
   const seen=k=>record(flags,k);
   const roster=b?.同伴档案||{}, hero=b?.主角||{};
   const astPresent=hero.原作起源ID==='阿斯代伦'||['在队','玩家扮演'].includes(roster.阿斯代伦?.位置);
   const incoming=events||[];
   // Same-floor witnesses and downstream facts don't depend on arbitrary model event order.
   const priorities=['烟花供货查实','烟花供货已阻止','参加加冕','加冕完成','加冕中止','戈塔什合作','戈塔什背约','戈塔什死亡','戈塔什耐色石','奥林绑架','奥林人质获救','奥林死亡','奥林耐色石','王座已下潜','王座具名在押','王座具名登艇','王座具名撤离','王座沉没'];
   const priority=e=>{const i=priorities.indexOf(e.事项);return i<0?priorities.length:i;};
   // For denial, prior verified death still beats a new scene or a purported return.
   const available=(n)=>!dead(old,n)&&!npcEnd.test(roster[n]?.状态||'')&&roster[n]?.位置!=='阵亡';
   for(const e of [...incoming].sort((a,b)=>priority(a)-priority(b))){
     if(e.类型!=='第三幕结果')continue;
     const x=e.事项,r=specs.get(x),n=(e.对象??'').trim();
     if(!r||!r.sites.includes(to)||(!r.sites.includes(from)&&x!=='王座已下潜'&&x!=='王座具名撤离'))continue;
     if(!e.依据||denied.test(e.依据)||!r.who.test(e.依据)||!r.verb.test(e.依据))continue;
     const proof=plain(e.依据);
     if(proof.length<4||!narrative.some(l=>plain(l)===proof))continue;
          if(named.has(x)&&(!names.test(n)||generic.test(n)||dead(flags,n)||!e.依据.split(/[，,；;。]/u).some(cl=>alias(n,cl)&&r.verb.test(cl))))continue;
     if(x.endsWith('死亡')&&!deadActor(x.slice(0,-2),e.依据))continue;
     if(x.endsWith('耐色石')&&/(?:你们|你|一行人|队伍|小队|主角).{0,15}(?:接过|领取|收下|拿到|拾起|取出|取走|取得)|(?:交给|递给)(?:你们|你|小队|队伍|主角)|落入(?:你们|你|小队|队伍|主角)(?:手中|掌心)/u.test(e.依据)===false)continue;
     const k=named.has(x)?x+'：'+canon(n):x;
     if(seen(k)||(opp[x]&&seen(opp[x])))continue;
     if(['参加加冕','加冕完成','戈塔什合作'].includes(x)&&dead(flags,'戈塔什'))continue;
     if(x==='参加加冕'&&(record(old,'加冕中止')||record(old,'加冕完成')))continue;
     if(x==='参加加冕'&&!/(?:你们|你|队伍|小队|主角|一行人).{0,15}(?:旁听|见证|亲历|亲眼看见|参加|在场)/u.test(e.依据))continue;
     if(x==='加冕完成'&&to!=='a3_council'&&!/(?:查阅|查实|核对|审阅|见到).{0,12}(?:加冕记录|仪式记录|加冕卷宗|公文)/u.test(e.依据))continue;
     if(x==='戈塔什背约'&&!seen('戈塔什合作'))continue;
     if(x==='戈塔什耐色石'&&!dead(flags,'戈塔什')&&!/(?:戈塔什.{0,15}(?:交|递|奉上)|从戈塔什.{0,10}(?:手中|身上)|从.{0,8}(?:暗格|柜|箱|抽屉|宝库).{0,10}(?:取得|取出|拿到))/u.test(e.依据))continue;
     if(x==='奥林绑架'&&(dead(flags,'奥林')||!available(n)||n===hero.姓名||n===hero.原作起源ID||roster[n]?.位置==='玩家扮演'||!/(?:奥林.{0,25}(?:掳走|劫走|绑走|绑架)|(?:掳走|劫走|绑走|绑架).{0,20}(?:的是|之人是)奥林)/u.test(e.依据)||Object.keys(flags).some(q=>q.startsWith(K('奥林绑架：')))))continue;
     if(x==='奥林人质获救'&&!seen('奥林绑架：'+canon(n)))continue;
     if(x==='奥林耐色石'&&!dead(flags,'奥林')&&!/(?:奥林.{0,15}(?:交|递|奉上)|从奥林.{0,10}(?:手中|身上))/u.test(e.依据))continue;
     if(x==='烟花供货已阻止'&&!seen('烟花供货查实'))continue;
     if(x==='王座已下潜'&&(seen('王座沉没')||/返航|调头|掉头/u.test(e.依据)))continue;
     if(x==='王座具名在押'&&(seen('王座沉没')||!available(n)||!seen('王座已下潜')||seen('王座具名撤离：'+canon(n))||
         (canon(n)==='雷文加德'&&/^(?:公爵办公处|办公处|已获救|已离场|已获自由)$/u.test(flags['第三幕·NPC：雷文加德']||flags['NPC：雷文加德']||''))))continue;
     if(x==='王座具名登艇'&&(seen('王座沉没')||!seen('王座具名在押：'+canon(n))))continue;
     if(x==='王座具名撤离'&&!seen('王座具名登艇：'+canon(n)))continue;
     if(x==='飞升完成'&&(!astPresent||!available('阿斯代伦')||!/阿斯代伦.{0,12}(?:主动|选择|同意|决定|亲手|亲自|完成)/u.test(e.依据)))continue;
     if(x==='锤已取得'&&to==='a3_sharess'&&!/(?:拉斐尔.{0,12}(?:交给|递给)(?:你们|你|队伍|小队)|你们.{0,15}(?:从拉斐尔.{0,10}接过|实际接过)).{0,8}俄耳甫斯之锤/u.test(e.依据))continue;
     if(x==='希望获救'&&!e.依据.split(/[，,；;。]/u).some(l=>/^(?:半身人)?希望(?:本人|女士|已经|终于|随后|在.*?)*(?:确认脱险|获救|平安离开|撤至安全处)|(?:救出了|救回了|搀扶着|带着)(?:半身人)?希望(?:本人|女士|，|平安|离开|一同|抵达|$|。)/u.test(l)))continue;
     flags[K(k)]='已确认';
     const was=tasks[r.task];
     const status=r.status||'进行中';
     if(!was||status!=='进行中'||was.状态==='进行中')tasks[r.task]={类型:main.has(r.task)?'主线':'支线',状态:status,当前节点:k,关注度:'中'};
   }
   if(!Object.hasOwn(old,phaseKey)&&old['第三幕·第二幕耐色石']==='已取得'&&old['第二幕·耐色石']==='已取得'&&seen('戈塔什耐色石')&&seen('奥林耐色石'))flags[phaseKey]='终局前夕';
   return result();
 }
 return {settle,prompt};
})([["下城查实名单","开放之手神殿谋杀案",["a3_lower_market","a3_elfsong","a3_bloomridge","a3_wine_festival","a3_facemakers","a3_patriar_street","a3_murder_tribunal"],"谋杀名单|受害者名单|刺杀名单","查实|证实|找到|取得|辨认"],["下城追凶收束","开放之手神殿谋杀案",["a3_lower_market","a3_elfsong","a3_bloomridge","a3_wine_festival","a3_facemakers","a3_patriar_street","a3_murder_tribunal"],"多洛|谋杀案|谋杀","绳之以法|缉捕|落网|阻止|制伏|击杀|击毙","已完成"],["烟花供货查实","可疑玩具",["a3_fireworks","a3_ducal_office","a3_council"],"供货|采购账|炸药账|进货簿|出货单","核实|证实|查实|查明|确认"],["烟花供货已阻止","可疑玩具",["a3_fireworks","a3_ducal_office","a3_council"],"爆炸玩具|供货|走私货|炸药货|采购令","查扣|销毁|查封|扣押|切断|撤销|停止运送","已完成"],["参加加冕","戈塔什加冕",["a3_council"],"加冕|典礼","旁听|见证|亲历|亲眼看见|参加|在场"],["加冕完成","戈塔什加冕",["a3_council","a3_ducal_office"],"加冕|王冠|典礼","完成|结束|戴上|正式受封","已完成"],["加冕中止","戈塔什加冕",["a3_council"],"加冕|典礼","中止|取消|终止","失败"],["戈塔什合作","戈塔什合作",["a3_council","a3_ducal_office"],"戈塔什","双方.{0,12}(?:签下|达成|缔结|同意)|你们.{0,12}(?:缔结盟约|同意.{0,8}结盟)"],["戈塔什背约","戈塔什合作",["a3_council","a3_ducal_office","a3_wyrm"],"盟约|合作","解除|终止|背弃|撕毁","失败"],["戈塔什死亡","对抗戈塔什",["a3_council","a3_ducal_office","a3_wyrm"],"戈塔什","死去|身亡|死亡|断气|咽气|击杀|击毙"],["戈塔什耐色石","对抗戈塔什",["a3_council","a3_ducal_office","a3_wyrm"],"戈塔什.{0,12}(?:的)?耐色石|耐色石.{0,12}戈塔什","交给|交出|收下|接过|拿到|拾起|取出|取走|取得","已完成"],["奥林绑架","追查奥林",["a3_lower_market","a3_elfsong","a3_bloomridge","a3_wine_festival","a3_facemakers","a3_patriar_street","a3_murder_tribunal","a3_under_city","a3_camp","a3_lower","a3_upper","a3_guildhall","a3_bhaal_temple"],"奥林","掳走|劫走|带走|绑走|绑架"],["奥林人质获救","追查奥林",["a3_bhaal_temple"],"人质|祭坛|绑缚|奥林","脱险|获救|平安离开|撤至安全处"],["奥林死亡","追查奥林",["a3_bhaal_temple"],"奥林","死去|身亡|死亡|断气|咽气|击杀|击毙|确认死亡"],["奥林耐色石","追查奥林",["a3_bhaal_temple"],"奥林.{0,12}(?:的)?耐色石|耐色石.{0,12}奥林","交给|收下|接过|拿到|拾起|取出|取走|取得","已完成"],["公会冲突收束","公会与石头领主",["a3_counting_house","a3_guildhall","a3_cistern"],"公会|散塔林|石头领主","和解|停战|议定|投降|冲突平息|溃败|撤出","已完成"],["王座已下潜","钢铁王座",["a3_flymm_cargo","a3_iron_throne"],"潜艇|钢铁王座|铁王座","下潜抵达|(?:已经|正式|实际)下潜|抵达.{0,10}(?:铁王座|水牢)|停靠"],["王座沉没","钢铁王座",["a3_iron_throne","a3_flymm_cargo","a3_grey_harbor"],"钢铁王座|铁王座|水牢","彻底淹没|彻底坍塌|结构彻底崩塌|水牢遭引爆"],["王座具名在押","钢铁王座",["a3_iron_throne"],"牢|囚|押","核实|认出|目睹|看见|确认|发现"],["王座具名登艇","钢铁王座",["a3_iron_throne"],"潜艇|救生艇","登艇|登上|爬上|踏进|进入"],["王座具名撤离","钢铁王座",["a3_iron_throne","a3_flymm_cargo","a3_grey_harbor"],"岸|安全地带|码头","平安抵达|安全抵达|平安上岸|安全上岸|平安登岸|安全登岸|平安离开水牢"],["铸造厂停机","钢铁卫士铸造厂",["a3_foundry","a3_foundry_lab"],"铸造厂|钢铁卫士|控制中枢","停机|停摆|停止运转|关停","已完成"],["铸造厂摧毁","钢铁卫士铸造厂",["a3_foundry","a3_foundry_lab"],"铸造厂|控制中枢","摧毁|炸毁|彻底崩塌|彻底烧毁","已完成"],["卡扎多尔死亡","卡扎多尔宫殿",["a3_cazador_palace","a3_cazador_ritual"],"卡扎多尔","死去|身亡|死亡|断气|咽气|击杀|击毙"],["仪式中止","卡扎多尔宫殿",["a3_cazador_ritual"],"飞升|仪式","终止|中止|打断|结束|瓦解","已完成"],["飞升完成","卡扎多尔宫殿",["a3_cazador_ritual"],"阿斯代伦.*(?:飞升|仪式)|(?:飞升|仪式).*阿斯代伦","完成|成功|飞升为","已完成"],["锤已取得","希望之邸",["a3_house_of_hope","a3_sharess"],"俄耳甫斯之锤","交给|收下|接过|拿到|拾起|夺取|取得"],["希望获救","希望之邸",["a3_house_of_hope","a3_devils_fee"],"希望","确认脱险|获救|平安离开|撤至安全处","已完成"],["卡扎多尔囚徒释放","卡扎多尔宫殿",["a3_cazador_ritual"],"吸血鬼衍体|地牢囚徒|囚徒","释放|放走|解除束缚"],["卡扎多尔囚徒杀死","卡扎多尔宫殿",["a3_cazador_ritual"],"吸血鬼衍体|地牢囚徒|囚徒","全数杀死|全数处决|尽数杀死|尽数处决"],["影心家人获救","哀伤之邸",["a3_house_of_grief","a3_sharran_cloister"],"影心.{0,8}(?:家人|父母|双亲)","平安脱险|获救|成功救出|平安离开"],["哀伤之邸收束","哀伤之邸",["a3_house_of_grief","a3_sharran_cloister"],"哀伤之邸|教团|维康妮亚","驱散|解散|投降|沈寂|击败","已完成"],["安苏终战","安苏与巨龙通道",["a3_ansur"],"安苏","击败|溃散|倒下|确认战斗结束","已完成"],["裁判所收束","谋杀裁判所",["a3_murder_tribunal"],"裁判所|沙洛佛克","击败|解散|停止审判|投降","已完成"]],{at:s=>act1PlaceId(s?.世界与场景),sentences:act2NarrativeSentences,plain:t=>plainMapEvidence(t)});
const bg3Endgame=(function endgameFactory({at,sentences,plain,places}){
 const A='第三幕', prefix=A+'·终局：', phase=A+'·主线阶段', K=k=>prefix+k, R=k=>A+'·结果·'+k;
 const S={approach:'a3_morphic_pool_approach',pool:'a3_morphic_pool',astral:'a3_endgame_astral',muster:'a3_high_hall_muster',brain:'a3_endgame_brain',docks:'a3_endgame_docks'};
 const f=s=>s?.任务与剧情标记?.关键抉择||{};
 const a3=s=>s?.世界与场景?.章节===A&&f(s)['第二幕·交接']==='已完成'&&f(s)['第二幕·主线阶段']==='第三幕已接续';
 const has=(flags,k)=>flags[K(k)]==='已确认';
 const locked=s=>a3(s)&&has(f(s),'不可逆启程');
 const phaseOf=s=>locked(s)?f(s)[K('阶段')]:'自由行动';
 const npcDead=/^(?:死亡|已死亡|死|已死|身亡|阵亡|已阵亡|遇难|已遇难|确认死亡|被处决)$/u;
 const excluded=/(?:如果|假如|倘若|据说|听说|或许|大概|也许|似乎|仿佛|假装|未能|没有|没能|并未|未曾|尚未|失败|答应(?:试试|去做)|试图|打算|预演|考虑|幻象|假象|倒影|疑问|传闻|想象|以为|误判|看起来|预感|许诺|以后再|否则)|[?？]/u;
 const uncertainInput=/(?:要不要|能不能|怎么|哪里|还要|要是|如果|假如|等等|再考虑|先不|不打算|还不|暂不|不想|不接受|先看看|不愿|不选|何时|试探|想问|询问|查看|观察|而已|还是|或者|不拒绝|别拒绝|是否|能否|吗[？?]?$)|[?？]/u;
 const normalized=t=>plain(t||'');
 const exact=(re,s)=>re.test(s);
 const D=(flags,n)=>flags[R(n+'死亡')]==='已确认'||Object.entries(flags).some(([k,v])=>(k.endsWith('NPC：'+n)||k.endsWith('见闻：'+n))&&npcDead.test(v));
 const carried=s=>['主角',...Object.keys(s?.同伴档案||{}).filter(n=>s.同伴档案[n].位置==='在队'&&!npcDead.test(s.同伴档案[n].状态||'')&&(!s.同伴档案[n].生命值||s.同伴档案[n].生命值.当前>0))].map(n=>n==='主角'?s.主角:s.同伴档案[n]).filter(Boolean);
 const readyHammer=s=>f(s)[R('锤已取得')]==='已确认'&&carried(s).some(a=>
  (a.关键物品||[]).some(i=>i?.名称==='俄耳甫斯之锤'&&i.数量>0)||
  Object.values(a.穿戴||{}).some(i=>i?.名称==='俄耳甫斯之锤'&&(i.数量===undefined||i.数量>0)));
 const partnerOK=flags=>flags[R('戈塔什合作')]==='已确认'&&flags[R('戈塔什背约')]!=='已确认'&&!D(flags,'戈塔什');
 const stones=flags=>flags['第二幕·耐色石']==='已取得'&&flags['第三幕·第二幕耐色石']==='已取得'&&flags[R('奥林耐色石')]==='已确认'&&(flags[R('戈塔什耐色石')]==='已确认'||partnerOK(flags)&&has(flags,'戈塔什持石赴约'));
 const speaker=(n,s)=>{
  if(n==='主角'||n===s?.主角?.姓名||n===s?.主角?.原作起源ID) return ['主角',s?.主角?.姓名,s?.主角?.原作起源ID,'你们','你'].filter(Boolean);
  return [n];
 };
 const realGale=s=>s?.主角?.原作起源ID!=='盖尔'&&backedByLast('盖尔',s)&&!has(f(s),'盖尔引爆');
 const isUrge=s=>['自建邪念','邪念'].includes(s?.主角?.出身类型)||s?.主角?.原作起源ID==='邪念';
 const royalAlive=(s,n)=>n==='主角'?backedByLast(n,s):(!!s?.同伴档案?.[n]&&backedByLast(n,s))||
  (n==='君主'&&!D(f(s),n)&&has(f(s),'君主合作')&&!has(f(s),'拒绝君主'))||
  (n==='俄耳甫斯'&&!D(f(s),n)&&has(f(s),'俄耳甫斯获释'));
 const backedByLast=(n,s)=>{
  if(['君主','俄耳甫斯'].includes(n))return !D(f(s),n)&&(n==='君主'?has(f(s),'君主合作')&&!has(f(s),'拒绝君主'):has(f(s),'俄耳甫斯获释'));
  const c=n==='主角'?s?.主角:s?.同伴档案?.[n];
  return !!c&&(n==='主角'||c.位置==='在队')&&!npcDead.test(c.状态||c.生命状态||'')&&(!c.生命值||c.生命值.当前>0)&&!D(f(s),n);
 };
 const participant=(n,s)=>speaker(n,s).includes('主角')?'主角':n;
 const intent=(raw,re)=>String(raw||'').split(/(?<=[。！？!?；;])|\n/u).some(l=>!uncertainInput.test(l)&&re.test(l));
 const proofOwner=(s,n,l,re)=>l.split(/[，,：:；;。]/u).some(cl=>speaker(n,s).some(nm=>{
  const at=cl.indexOf(nm);
  if(at<0)return false;
  const tail=cl.slice(at+nm.length);
  return !/^(?:们)?(?:寻找|等待|看到|看见|听说|听到|听见|认出|提醒|请求|让|请|旁观|以为|记录|见到|观察|判断|要求|代替|替|拒绝)/u.test(tail.trim())&&re.test(tail);
 }));
 const alliedSupport=s=>[...new Set(Object.entries(s?.临时友方||{}).filter(([,a])=>a?.状态==='随行')
  .map(([key,a])=>(a?.姓名??key).trim()).filter(n=>/^[\p{L}][\p{L}·.'’ -]{1,46}$/u.test(n)&&!/^(?:未知|待定|未命名|随行者|盟友)$/u.test(n)&&!D(f(s),n)))];
 const activeCore=s=>s?.当前遭遇?.战斗中===true&&(s.当前遭遇.参战单位||[]).some(n=>
  n?.阵营==='敌对'&&n?.生命值?.当前>0&&/^(?:(?:耐色脑|终脑|主脑)(?:的)?(?:心灵核心|核心意志|核心)|具象化的核心意志)$/u.test(n.名称||''));
 const checkProof=(ev,lines)=>ev.依据?.length>=4&&ev.依据.length<=160&&!excluded.test(ev.依据)&&lines.some(l=>normalized(l)===normalized(ev.依据));
 const coda=(function codaTools({K,has,D,npcDead}) {
 const kin=['卡菈克','威尔','盖尔','莱埃泽尔','俄耳甫斯'];
 const id=(s,n)=>s?.主角?.原作起源ID===n?'主角':n;
 const gone=(fl,n)=>Boolean(fl[K('去向：'+n)]&&fl[K('去向：'+n)]!=='留在费伦');
 const here=(s,fl,n)=>{
   const a=id(s,n), c=a==='主角'?s.主角:s.同伴档案?.[n];
   if(!has(fl,'码头在场：'+a)||gone(fl,n)||D(fl,n)||n==='盖尔'&&has(fl,'盖尔引爆'))return false;
   if(n==='俄耳甫斯')return has(fl,'俄耳甫斯获释');
   return !!c&&!npcDead.test(c.状态||c.生命状态||'')&&c.位置!=='阵亡'&&c.生命值?.当前!==0&&(a==='主角'||c.位置==='在队');
 };
 const mind=(s,fl,n)=>has(fl,'转化发生')&&fl[K('承担者')]===id(s,n);
 const by=(s,n,l,re)=>l.split(/[，,；;。]/u).some(cl=>[n,...(id(s,n)==='主角'?['你','主角',s.主角?.姓名]:[])].filter(Boolean).some(name=>{
   cl=cl.trim();if(!cl.startsWith(name)||name==='你'&&cl.startsWith('你们'))return false;
   const tail=cl.slice(name.length).trim();return !/(?:没有|未能|尚未|不愿|拒绝|想要|说要|提议|准备|将要|以后|日后|过些天|明天|打算|承诺|希望|可能|尝试|并非)/u.test(tail)&&re.test(tail);
 }));
 const dead=(s,n)=>{const a=id(s,n),c=a==='主角'?s?.主角:s?.同伴档案?.[n];return D(s?.任务与剧情标记?.关键抉择||{},n)||npcDead.test(c?.状态||c?.生命状态||'')||c?.位置==='阵亡';};
 return {kin,id,gone,here,mind,by,dead};
})({K,has,D,npcDead});
 const reunionPolicy=(function reunionPolicy(s){
 const d=s||{},s0=d.世界与场景||{}, f=d.任务与剧情标记?.关键抉择||{};
 const v=k=>f['第三幕·终局：'+k], y=k=>v(k)==='已确认', r=k=>f['第三幕·结果·'+k]==='已确认';
 const site=String(s0.当前地点||'').trim().replace(/\s*(?:（[a-z0-9_]+）|\([a-z0-9_]+\))$/u,'');
 const dock=['a3_endgame_docks','终局码头','码头余波','终战后的灰港码头','终战后的码头'].includes(site);
 const camp=['a3_endgame_reunion','守墓人重逢营地','六个月后重逢营地','半年后重逢营地'].includes(site);
 const endsite=['a3_endgame_brain','终脑决战场','终脑决战','终脑顶端','耐色脑顶端','a3_high_hall_muster','高厅战时集结处','战时高厅','高厅集结处'].includes(site);
 const ten=['影心','阿斯代伦','盖尔','莱埃泽尔','威尔','卡菈克','哈尔辛','明萨拉','贾希拉','明斯克'];
 const dead=n=>r(n+'死亡')||[v('NPC：'+n),v('去向：'+n),f['NPC：'+n],f['第二幕·NPC：'+n],d.同伴档案?.[n]?.状态,n==='主角'?d.主角?.生命状态:null].some(x=>/^(?:死亡|已死亡|阵亡|已阵亡|已死|身亡|遇难|已遇难|被处决)$/u.test(x||''))||
 d.同伴档案?.[n]?.位置==='阵亡'||n==='盖尔'&&y('盖尔引爆');
 const a3=s0.章节==='第三幕'&&f['第二幕·交接']==='已完成'&&f['第二幕·主线阶段']==='第三幕已接续'&&y('不可逆启程');
 const hero=a3&&d.主角?.生命值?.当前>0&&!dead('主角')&&(!d.主角?.原作起源ID||!dead(d.主角.原作起源ID));
 const open=a3&&!y('结局尾声已确认'), win=open&&v('终脑裁决')==='摧毁';
 const normal=win&&v('结局')==='正常码头', left=win&&v('结局')==='无人返港'&&v('无人返港缘由')==='幸存者离城';
 const original=normal&&dock&&v('阶段')==='码头余波'&&y('抵达码头')||left&&endsite&&v('阶段')==='战役结束';
 const urge=d.主角?.出身类型==='自建邪念'||d.主角?.原作起源ID==='邪念';
 const doom=urge&&y('受赐邪念')&&v('邪念终局')==='受神罚隔绝';
 const eligible=original&&hero&&!y('拒绝重逢')&&!doom;
 const active=win&&hero&&camp&&v('阶段')==='半年聚会'&&y('半年赴约')&&(normal||left)&&!doom;
 const recruited=n=>ten.includes(n)&&!!d.同伴档案?.[n]&&(['在队','营地'].includes(d.同伴档案[n].位置)||y('码头在场：'+n)||['在队','营地'].includes(f['第二幕·NPC：'+n]));
 const companion=n=>recruited(n)&&d.主角?.原作起源ID!==n&&!dead(n)&&d.同伴档案[n].生命值?.当前>0&&d.同伴档案[n].关系走向!=='决裂敌对'&&d.同伴档案[n].位置!=='玩家扮演'&&!(n==='影心'&&f['第二幕·同伴：影心：个人线']==='决裂离队'&&!y('码头在场：影心'))&&!(n==='威尔'&&f['第二幕·威尔契约']==='反噬坠入阿弗纳斯');
 const mode=n=>companion(n)?v('聚会在场：'+n):undefined;
 const resistance=n=>n==='莱埃泽尔'&&['随俄耳甫斯离开','投身反抗后离开'].includes(v('去向：'+n));
 const bad=/(?:^|[，,；;])\s*(?:如果|假如|倘若|能不能|要不要|是否|我(?:们)?(?:不|还不|暂不|还没|没有|只是|只想问|想问|先不|如果|打算以后))|[?？]/u;
 const intent=(text,re)=>String(text||'').split(/[。！!；;\n]/u).some(x=>!bad.test(x.trim())&&re.test(x.trim()));
 const choose=p=>intent(p,/^(?:我(?:们)?\s*)?(?:(?:愿意|决定|选择|确认|接受|答应|收下).{0,12}(?:半年.{0,5}(?:聚会|邀约|邀请|请柬)|守墓人.{0,7}(?:邀请|请柬|聚会)|赴约|赴宴|参加.{0,8}聚会)|(?:赴约|赴宴|前往|参加).{0,14}(?:营地|半年.{0,6}聚会))/u);
 const decline=p=>String(p||'').split(/[。！!；;\n]/u).some(t=>/^(?:我(?:们)?\s*)?(?:明确|决定|选择)?(?:(?:谢绝|拒绝|不参加|不去).{0,12}(?:一切重逢|所有重逢|半年.{0,6}聚会|守墓人.{0,8}(?:邀请|聚会|请柬))|(?:隐世绝迹|拒绝一切重逢))/u.test(t.trim())&&!/[?？]|如果|只是问|暂时|待会|下次/u.test(t));
 const close=p=>intent(p,/^(?:我(?:们)?\s*)?(?:决定|选择|确认)?(?:直接结束|结束(?:这场|本次)?(?:聚会|战役|尾声|故事)|向守墓人(?:正式|最后)?告别|请守墓人.{0,8}(?:宣布散场|收束聚会|结束聚会))/u);
 return {v,y,r,f,site,a3,hero,open,win,normal,left,original,eligible,active,ten,dead,companion,recruited,mode,resistance,urge,doom,choose,decline,close};
});
 const epAct=(function reunionEvents({K,places,checkProof}){
 const stage='半年聚会',id='a3_endgame_reunion';
 return function epAct(b,s,flags,ev,lines,player,events){
 const q=reunionPolicy(b),z=reunionPolicy(s),w=ev.事项;
 if(!q.open||!checkProof(ev,lines))return null;
 const text=ev.依据, obj=String(ev.对象??''), test=(...rs)=>rs.every(x=>x.test(text));
 const mark=(key,value='已确认')=>flags[K(key)]=value;
 const has=k=>flags[K(k)]==='已确认';
 const terminal=()=>q.close(player)||(String(player||'').split(/[。！!；;\n]/u).some(x=>/^(?:我(?:们)?\s*)?(?:我|我们)?(?:选择|决定)?收束(?:战役|结局|尾声)/u.test(x.trim())));
 const epilogueArrival=()=>q.choose(player)&&!terminal()&&!q.decline(player);
 const narrator=re=>text.split(/[，,；;。]/u).some(x=>re.test(x.trim()));
 const nproof=re=>text.split(/[，,；;。]/u).some(x=>x.trim().startsWith(obj)&&re.test(x.trim().slice(obj.length)));
 const name=(k,rec)=>tenObj(k)&&q.companion(k)&&z.companion(k)&&rec;
 const tenObj=k=>q.ten.includes(k);
 const direct=events.some(e=>e.类型==='第三幕终局'&&e.事项==='战后收束'&&checkProof(e,lines)&&terminal());
 if(w==='邪念终局实情'){
   if(!q.original||!q.urge||!q.hero||q.v('邪念终局'))return null;
   if(!q.y('受赐邪念')&&test(/巴尔/u,/(?:主角|你).{0,20}(?:抗拒|挣脱|摆脱|斩断)|(?:主角|你).{0,18}拒绝/u,/摆脱巴尔|摆脱.{0,9}控制|断绝.{0,9}(?:血脉|束缚|控制)/u))mark('邪念终局','已摆脱巴尔');
   else if(q.y('受赐邪念')&&test(/巴尔/u,/神罚|反噬/u,/(?:主角|你).{0,12}(?:被囚禁|遭囚禁|困在|无法赴约|迷失于)/u))mark('邪念终局','受神罚隔绝');
 }
 if(w==='半年请柬'&&q.eligible&&z.hero&&!has('拒绝重逢')&&!direct&&
    test(/守墓人/u,/半年|六个月/u,/重逢|聚会/u,/请柬|邀请/u,/(?:你|主角).{0,14}(?:收到|接到|接过)|守墓人.{0,15}(?:递给|交给|寄给)(?:你|主角)/u)&&
    (!q.left||test(/(?:主角|你).{0,15}(?:实际生还|确实活着|已平安脱身)/u,/(?:主角|你).{0,15}(?:确认可回返|已证实能回返|可以安全回返|有可用的返程)/u))) mark('半年请柬');
 if(w==='拒绝重逢'&&q.original&&q.hero&&q.decline(player)&&test(/(?:你|主角).{0,12}(?:谢绝|拒绝|隐世绝迹)/u,/重逢|聚会|请柬|隐世绝迹/u)) mark('拒绝重逢');
 if(w==='赴半年之约'&&q.eligible&&z.hero&&q.y('半年请柬')&&!has('拒绝重逢')&&flags[K('邪念终局')]!=='受神罚隔绝'&&epilogueArrival()&&
    test(/战后.{0,5}(?:半年|六个月)|(?:半年|六个月)(?:后|过去了|已过)/u,/营地/u)&&
    narrator(/^(?:(?:战后.{0,5}(?:半年|六个月)|(?:半年|六个月)后)\s*)?(?:主角|你)(?:依约|应邀|实际|已经|终于)?(?:抵达|来到|踏入|走入|进入).{0,14}(?:守墓人重逢营地|重逢营地|山谷营地|聚会营地)/u)&&
    places?.[id]?.terminalImplemented===true&&places[id].terminalStage===stage){
    mark('半年赴约');mark('阶段',stage);flags['第三幕·主线阶段']=stage;return id;
 }
 if(!q.active||!z.hero)return null;
 if(w==='聚会到场'&&name(obj,!['本人','投影','已离席'].includes(q.mode(obj)))&&test(/(?:营地|篝火|聚会|宴会)/u)&&nproof(/^(?:依约|应邀|亲自|本人|已经|实际){0,2}(?:抵达|踏入|来到|走进|走入|到达).{0,15}(?:营地|篝火|聚会|宴会)/u)&&!test(/投影/u)){
   const needsGate=(obj==='卡菈克'&&q.v('去向：卡菈克')==='阿弗纳斯'||obj==='威尔'&&q.v('去向：威尔')==='陪卡菈克赴阿弗纳斯');
   if(!needsGate||test(/守墓人/u,/通道|位面门/u,/阿弗纳斯/u))mark('聚会在场：'+obj,'本人');
 }
 if(w==='聚会投影'&&name(obj,!q.mode(obj))&&q.resistance(obj)&&nproof(/^(?:应邀|依约|实际)?(?:以|通过).{0,5}(?:星界)?投影.{0,12}(?:抵达|现身|出现|赴约)/u)&&test(/营地|篝火|聚会/u))mark('聚会在场：'+obj,'投影');
 if(w==='聚会离席'&&['本人','投影'].includes(q.mode(obj))&&nproof(/^(?:向.{0,10}告别后|已|已经|正式)?(?:离开|告别|走出|离席|散去).{0,11}(?:营地|篝火|聚会|宴会)/u))mark('聚会在场：'+obj,'已离席');
 if(w==='聚会来信'&&name(obj,!['本人','投影'].includes(q.mode(obj)))&&
   test(/信箱|木箱/u,/来信|书信|信件/u)&&narrator(new RegExp('^(?:你|主角)(?:在|从).{0,8}(?:信箱|木箱).{0,12}(?:找到|发现|取出).{0,6}'+obj+'(?:寄来|写来|署名|的书信|的来信)','u')))mark('聚会来信：'+obj);
 if(w==='聚会谢幕'&&q.close(player)&&test(/(?:聚会|重逢之宴|故事|战役).{0,12}(?:已结束|正式落幕|正式结束|已经散场|画上休止符)/u)){
  mark('结局尾声已确认');mark('阶段','战役结束');flags['第三幕·主线阶段']='战役结束';
 }
 return null;
 };
})({K,places,checkProof});
 const team=/(?:你们|队伍|小队|一行人|主角|你的队伍|你)/u;
 const endorse=/自愿|明确同意|郑重同意|点头同意|应允|亲口答应|愿意亲自/u;
 const mind=/夺心魔|灵吸怪/u;
 function prompt(s){
  if(!a3(s))return '';
  const fl=f(s),site=at(s),p=phaseOf(s);
  const cue=(names,body)=>'【第三幕终局事实】'+body+'\n仅正文实际发生，才在 /冒险事件 写 {"类型":"第三幕终局","事项":"对应事项","依据":"本轮对应的完整肯定旁白句"}；可用事项：'+names.join('、')+'。承担者／转化需填写对象；终脑裁决需填写方式：摧毁、控制或巴尔；初次对抗需填写方式：受挫或取得进展。此处只登记，不造道具、不复制奖励。';
  if(!locked(s)){
   if(site==='a3_sharess'&&!has(fl,'拉斐尔拒约')&&!D(fl,'拉斐尔'))
     return cue(['拉斐尔拒约'],'只有拉斐尔确实提出王冠换锤且玩家已明确拒绝，才登记拒约，不能预设已经发生。');
   if(site==='a3_bhaal_temple'&&isUrge(s)&&!has(fl,'受赐邪念'))
     return cue(['接受巴尔赐予'],'只有邪念起源玩家明确接受巴尔继承权且正文确实赐予才登记；身份本身不代表选择。');
   if(site!==S.approach&&!(partnerOK(fl)&&['a3_council','a3_ducal_office'].includes(site)))return '';
   const list=site===S.approach?['航道准备','不可逆告知','不可逆启程']:[];if(partnerOK(fl))list.push('戈塔什持石赴约');
   const h='准备、询问或告知不启程。玩家需先知不可逆，再主动登船，并确实抵达变体池。'+(stones(fl)?'实际三石可用。':'尚未证实三石可用；不得给石或补造持有人。');
   return cue(list,h+' 不强制加冕或等级，不因接到邀约自动结盟。');
  }
  if(p==='变体池')return cue(!fl[K('初次对抗')]?['初次对抗']:!has(fl,'撤离变体池')?['撤离变体池']:['进入星界'],'已启程，不能返回城市自由探索。先记录实际初次对抗，可能受挫或取得进展，均非终战胜负。仅实际进入终局星界才迁场；不得替玩家预选阵营。');
  if(p==='星界抉择'){
   let allowed=['君主合作','拒绝君主','承担者同意','转化发生','抵达集结'];
   if(has(fl,'拒绝君主')&&!has(fl,'君主离去'))allowed.push('君主离去');
   if(!readyHammer(s)) allowed=allowed.filter(x=>x!=='俄耳甫斯获释');
   else allowed.splice(2,0,'俄耳甫斯获释');
   if(!readyHammer(s)&&has(fl,'拉斐尔拒约')&&!has(fl,'王冠契约已签')&&!D(fl,'拉斐尔')&&fl[R('拉斐尔契约已毁')]!=='已确认')allowed.push('王冠契约交锤');
   return cue(allowed,'君主合作与拒绝明确分开。'+(readyHammer(s)?'队伍有已验证且在身的俄耳甫斯之锤。':'没有已验证且在身的俄耳甫斯之锤，不可假定能以该锤释放。')+' 承担者须实际可用并自愿，真正转化另记；不能代替主角或同伴同意、不能自动授予能力。'+(has(fl,'拒绝君主')&&!readyHammer(s)?' 无锤且拒绝君主，不假定已有可用通路；若君主确实仍在场并明确同意，可重新协商，否则先说明实际缺口。':''));
  }
  if(['战时集结','战时突围'].includes(p)){
   const present=alliedSupport(s);
   const h='当前为战时高厅，不是和平议会。'+(present.length?'既有随行记录：'+present.join('、')+'。只按实际到场与自愿援助描写，不从这些名字推定参战。':'目前没有可从随行记录核实的援军，保留无援军的基本通路。');
   if(p==='战时集结')return cue(['战线突破'],h+' 确认实际走通防线，不因点地图、路线名或高阶能力的提议就称抵达脑干。');
   const opts=['抵达终战'];
   if(realGale(s)){
    if(!has(fl,'盖尔法球可用'))opts.push('盖尔法球可用');
    else if(fl[K('盖尔决定')]==='确认引爆')opts.push('撤回引爆决定','盖尔引爆');
    else opts.push('盖尔同意引爆');
   }
   return cue(opts,h+' 此处才核对在队存活盖尔的法球和自愿选择。允许劝阻、撤回后共同作战，不触发额外转化。');
  }
  if(p==='终战'&&!has(fl,'王冠开门'))return cue(['王冠开门'],'登顶不等于能够控制耐色脑。只有已验证承担者真正使用三石与王冠开启心灵通道后才登记开门。');
  if(p==='终战'&&!has(fl,'核心压制'))return cue(['核心压制'],'开启心灵通道不等于胜利；实际进入并确实压制耐色脑核心才开放最终选择。');
  if(p==='终战')return cue(['终脑裁决'],'玩家明确选择且正文验证实际结果才结算。'+(isUrge(s)&&has(fl,'受赐邪念')?'已受赐的邪念仍需亲自选择是否以巴尔之名支配。':'只提供实际可用的摧毁或个人支配。'));
  if(p==='终脑已定')return cue(['抵达码头','无人返港'],'耐色脑毁灭不倒推全员存活。确有幸存者实际到达码头才迁场；否则须明确证实无人返回，不把沉默当死讯。');

  const tail=reunionPolicy(s);
  if(tail.active)return cue(['聚会到场','聚会投影','聚会离席','聚会来信','聚会谢幕'],'战后六个月；不再演入场，不替玩家写这半年。可自由交谈、读一件东西、随时告别守墓人。实际到场／投影／离席／发现某人实际寄来的信时，分条以对象精确写姓名、依据填同轮肯定旁白；以前在队不代表到场，已死与决裂者不出现。拒聊某位同伴不是散场。散场要玩家明确且确实结束。帐本只记当晚，不发奖励。');
  if(tail.eligible&&!tail.normal)return cue(tail.y('半年请柬')?['赴半年之约','拒绝重逢','战后收束']:['半年请柬','拒绝重逢','战后收束'],'幸存者已离城。只有本人确实活着、收到守墓人的请柬且明确具备可回返途径，才允许玩家另选六个月后赴约；否则可直接结束战役。不要虚构半年生活。');
  if(p==='战役结束'&&fl[K('结局')]&&!has(fl,'结局尾声已确认'))return cue(['战后收束'],'结局已经锁定，不重复决定或进入其他场景。'+(fl[K('结局')]==='无人返港'?(fl[K('无人返港缘由')]==='全队确认阵亡'?'本次已证实全队阵亡。':fl[K('无人返港缘由')]==='幸存者离城'?'幸存者已经离开，不写成全员阵亡。':'旧档无人返港而原因不明，不补写死讯。'):''));

  if(p==='码头余波'&&site===S.docks&&fl[K('结局')]==='正常码头'&&has(fl,'抵达码头')&&!has(fl,'结局尾声已确认')){
   const present=coda.kin.filter(n=>coda.here(s,fl,n)), opts=['码头在场','王冠去向','战后收束'];
   if(has(fl,'王冠契约已签')&&!has(fl,'王冠交付：拉斐尔')&&fl[K('王冠去向')]!=='密斯特拉')opts.push('王冠实际交付');
   if(present.some(n=>n!=='盖尔'))opts.push('码头去向');
   if(tail.eligible){opts.push('拒绝重逢',tail.y('半年请柬')?'赴半年之约':'半年请柬');}
   if(tail.original&&tail.urge&&!tail.v('邪念终局'))opts.push('邪念终局实情');
   const k=present.includes('卡菈克'), kt=coda.mind(s,fl,'卡菈克');
   if(k&&!kt&&!has(fl,'卡菈克引擎危急'))opts.push('卡菈克引擎危急');
   const hk=k?(kt?'卡菈克确已转化，不套用未转化的地狱引擎危急。':has(fl,'卡菈克引擎危急')?'卡菈克未转化，且当前引擎危险已证实；由她自主决定，威尔或主角是否同行另证。':'卡菈克未转化，但未证实当前引擎危急。'):'';
   const w=fl['第二幕·威尔契约']==='反噬坠入阿弗纳斯'?'威尔此前因契约反噬离队，不算主动同行。':present.includes('威尔')&&fl['第二幕·威尔解约']==='半年协议'?'威尔曾达成半年解约协议，不代表契约已解除或愿意同行。':'';
   const g=has(fl,'盖尔引爆')?'盖尔已牺牲，只写幸存者的反应。':present.includes('盖尔')?'盖尔在场，他的意向不等于已取得王冠。':'';
   const l=present.includes('莱埃泽尔')?'莱埃泽尔自行选择去向；俄耳甫斯的释放、离开与死亡分别处理。':'';
   const known=coda.kin.flatMap(n=>fl[K('去向：'+n)]?[n+'：'+fl[K('去向：'+n)]]:[]);
   const crown=fl[K('王冠去向')]??(has(fl,'王冠交付：拉斐尔')?'拉斐尔':null);
   return cue(opts,'仅实际在场者开口。可处理紧迫去向、拒谈、暂缓或明确结束；沉默和离场不代选。'+(tail.eligible?(tail.y('半年请柬')?' 也可选择赴半年之约；要玩家明确同意，且同轮叙事实际推进到战后六个月并抵达守墓人重逢营地才登记。':' 可提供守墓人的半年请柬但不自动入场；实际收到才登记，始终可直接结束。'):'')+(present.length?' 确认在场：'+present.join('、')+'。':'')+hk+w+g+l+(known.length?' 已确认去向：'+known.join('；')+'。':'')+(crown?' 王冠目前：'+crown+'。':' 王冠去向未证实。')+
   '\n“卡菈克引擎危急”写眼下事实；“码头去向”按当事人填写对象，写已发生的自愿赴阿弗纳斯（威尔同行另记）、有明确危急记录的卡菈克实际因引擎身故、莱埃泽尔实际追随王子／投身反抗后离开／明确留在费伦、获释王子实际离开或死亡。“王冠去向”分别记录王冠确实沉入奇昂塔河、在场盖尔实际取得、在场盖尔实际交还且密斯特拉接过；取得或交还填写对象盖尔。只谈未来，不登记。');
  }
 
  return '';
 }
 function settle(s,b,events,reply,player,assistant=true){
  if(!b||(!a3(b)&&!a3(s)))return {state:s,destination:null};
  const old=f(b), next=s?.任务与剧情标记||{}, flags={...f(s)};
  for(const k of Object.keys(flags))if(k.startsWith(prefix))delete flags[k];
  for(const [k,v] of Object.entries(old))if(k.startsWith(prefix))flags[k]=v;
  const phaseOld=phaseOf(b);
  if(locked(b))flags[phase]=old[phase];
  const nextRoster={...(s?.同伴档案??{})};
  let contractHammer=false;
  const result=d=>{
   if(flags[K('去向：卡菈克')]==='死亡'&&b?.主角?.原作起源ID!=='卡菈克'&&nextRoster.卡菈克){const c=nextRoster.卡菈克;nextRoster.卡菈克={...c,位置:'阵亡',状态:'濒死',...(c.生命值?{生命值:{...c.生命值,当前:0}}:{})};}
   if(has(flags,'盖尔引爆')){ const g=nextRoster.盖尔??b?.同伴档案?.盖尔;if(g)nextRoster.盖尔={...g,位置:'阵亡',状态:'濒死',...(g.生命值?{生命值:{...g.生命值,当前:0}}:{})}; }
   let hero=s.主角;if(flags[K('去向：卡菈克')]==='死亡'&&b?.主角?.原作起源ID==='卡菈克'&&hero?.生命值)hero={...hero,生命状态:'濒死',生命值:{...hero.生命值,当前:0}};
   if(contractHammer&&!carried(s).some(a=>(a.关键物品||[]).some(i=>i.名称==='俄耳甫斯之锤'&&i.数量>0)||Object.values(a.穿戴||{}).some(i=>i?.名称==='俄耳甫斯之锤'&&(i.数量===undefined||i.数量>0))))hero={...hero,关键物品:[...(hero?.关键物品||[]),{名称:'俄耳甫斯之锤',数量:1,备注:'拉斐尔实际交付'}]};
   return {state:{...s,主角:hero,同伴档案:nextRoster,任务与剧情标记:{...next,关键抉择:flags}},destination:d||null};
  };
  if(!a3(b)||!a3(s)||!assistant||!reply?.trim())return result();
  const site=at(b), lines=sentences(reply).map(l=>l.trim()).filter(l=>l&&!excluded.test(l));
  const seen=k=>has(old,k);
  const mark=k=>flags[K(k)]='已确认';
  let destination=null;
  const move=(to,p,projection)=>{
   if(places&&(places[to]?.terminalImplemented!==true||places[to].terminalStage!==projection))return false;
   if(!places&&[S.brain,S.docks].includes(to))return false;
   flags[K('阶段')]=p;flags[phase]=projection;destination=to;return true;
  };
  const priorParticipant=old[K('承担者')];
  const mode=old[K('终脑裁决')];

  const codaOpen=phaseOld==='码头余波'&&site===S.docks&&mode==='摧毁'&&old[K('结局')]==='正常码头'&&has(old,'抵达码头')&&!has(old,'结局尾声已确认');
  const verified=(events||[]).filter(q=>q.类型==='第三幕终局'&&checkProof(q,lines));
  const mainCrown=old[K('王冠去向')]??(has(old,'王冠交付：拉斐尔')?'拉斐尔':undefined);
  const crownChange=()=>flags[K('王冠去向')]!==old[K('王冠去向')]||has(flags,'王冠交付：拉斐尔')!==has(old,'王冠交付：拉斐尔');
  const subject=(q,n)=>q.对象===n||q.对象==='主角'&&b.主角?.原作起源ID===n;
  const ambiguous=(what,n)=>new Set(verified.filter(q=>q.事项===what&&(!n||subject(q,n))).map(q=>q.依据)).size>1;
  const here=n=>coda.here(b,old,n)&&coda.here(s,flags,n);
  const heroYes=(n,re)=>coda.id(b,n)!=='主角'||intent(player,re);
  const storedRoute=seen('俄耳甫斯获释')||seen('君主合作')&&!seen('拒绝君主');
  const sameStage=v=>phaseOld===v;

  const ordered=codaOpen?[...(events||[])].sort((a,b)=>{
   const order=q=>q.类型!=='第三幕终局'?0:q.事项==='战后收束'?4:q.事项==='码头去向'&&subject(q,'威尔')?3:q.事项==='码头去向'&&subject(q,'莱埃泽尔')?2:1;
   return order(a)-order(b);
  }):events||[];
  for(const ev of ordered){
   if(destination||ev.类型!=='第三幕终局'||!checkProof(ev,lines))continue;
   const text=ev.依据,what=ev.事项,target=typeof ev.对象==='string'?participant(ev.对象,b):'', proof=(...rs)=>rs.every(r=>exact(r,text));
   if(["半年请柬","拒绝重逢","赴半年之约","聚会到场","聚会投影","聚会离席","聚会来信","邪念终局实情","聚会谢幕"].includes(what)){
     if(!seen('结局尾声已确认')&&!has(flags,'结局尾声已确认'))destination=epAct(b,s,flags,ev,lines,player,verified)||destination;
     continue;
   }
   switch(what){
    case '拉斐尔拒约':
     if(!locked(b)&&site==='a3_sharess'&&!D(old,'拉斐尔')&&
        intent(player,/(?:我|我们).{0,10}(?:拒绝|不签).{0,15}(?:拉斐尔|契约)|拒绝.{0,10}拉斐尔/u)&&
        proof(/拉斐尔/u,/王冠/u,/俄耳甫斯之锤/u,/(?:拒绝|未签下)/u))mark(what);
     break;
    case '接受巴尔赐予':
     if(!locked(b)&&site==='a3_bhaal_temple'&&isUrge(b)&&!seen('受赐邪念')&&
       intent(player,/(?:我|我们).{0,10}(?:接受|领受).{0,10}(?:巴尔|继承权|恩赐)/u)&&
       proof(/巴尔.{0,16}(?:将|亲自|确实|赐予).{0,16}(?:继承权|恩赐)|巴尔.{0,10}(?:继承权|恩赐).{0,12}(?:已落|收下)/u,team))mark('受赐邪念');
     break;
    case '王冠契约交锤':
     if(sameStage('星界抉择')&&site===S.astral&&seen('拉斐尔拒约')&&!seen('王冠契约已签')&&!has(flags,'王冠契约已签')&&
        !D(old,'拉斐尔')&&old[R('拉斐尔契约已毁')]!=='已确认'&&!readyHammer(b)&&
        intent(player,/(?:同意|接受|签下|签署).{0,20}(?:王冠|拉斐尔).{0,12}(?:契约|换锤)|(?:同意|接受|签下|签署).{0,20}契约.{0,12}王冠/u)&&
        proof(team,/(?:签下|签署|签成).{0,10}(?:王冠契约|契约)/u,/拉斐尔.{0,16}(?:交给|递给)(?:你们|你|主角|队伍|小队).{0,10}俄耳甫斯之锤/u)){
       mark('王冠契约已签');flags[R('锤已取得')]='已确认';contractHammer=true;
     }
     break;
    case '航道准备':
     if(!locked(b)&&site===S.approach&&proof(/航道|渡船|船坞|小艇/u,/准备妥当|已经备妥|确认.{0,12}可用|可以启航|可安全通航|备妥/u)&&!/别人|敌军|敌人的/u.test(text))mark(what);
     break;
    case '不可逆告知':
     // A truthful warning may state inability to return, not actual departure.
     if(!locked(b)&&site===S.approach&&proof(team,/不可逆|无法返回|不能返回|不能回到|无法回到|再也无法返回/u,/开船|启航|出发|登船|进入变体池/u))mark(what);
     break;
    case '戈塔什持石赴约':
     if(!locked(b)&&[S.approach,'a3_council','a3_ducal_office'].includes(site)&&partnerOK(old)&&old[R('戈塔什耐色石')]!=='已确认'&&proof(/戈塔什.{0,20}(?:持有|带来|携带|当众展示|仍握着).{0,10}(?:自己的|他的)?耐色石/u,/(?:实际到场|抵达|已赴约|就位|与.*对接|共同掌石)/u)&&intent(player,/接受.{0,10}共同.{0,5}持石|确认.{0,12}联合持石|同意.{0,12}共同持石/u))mark(what);
     break;
    case '不可逆启程':
     if(!locked(b)&&site===S.approach&&seen('航道准备')&&seen('不可逆告知')&&stones(old)&&stones(flags)&&
       intent(player,/(?:确认|决定|选择|现在|立即|正式).{0,15}(?:出发|启航|登船|开船|驶向变体池)|(?:出发|登船|驶向变体池).{0,10}(?:现在|走吧)/u)&&
       proof(team,/(?:登上|登船|乘上|乘坐|划动).{0,18}(?:驶离|开离|启航|划入)|(?:启航|驶离|开离|离开).{0,12}(?:船坞|码头|原岸)/u,/(?:抵达|进入|驶入|到达).{0,6}(?:变体池|变身池)(?!前|入口)/u)&&move(S.pool,'变体池','终局已启程'))mark(what);
     break;
    case '初次对抗':
     if(sameStage('变体池')&&site===S.pool&&!old[K(what)]&&!flags[K(what)]&&proof(team,/(?:尝试驾驭|试着驾驭|以三枚耐色石|用三枚耐色石|与.*对抗|发动对抗)/u,/(?:终脑|耐色脑|主脑)/u)&&
        ((ev.方式==='受挫'&&proof(/遭到拒止|攻势受阻|被.{0,8}击退|被.{0,8}震退|对抗受挫/u))||
         (ev.方式==='取得进展'&&proof(/撕开.{0,8}(?:缺口|防线)|争取到.{0,8}(?:时间|机会)|短暂压制|取得.{0,8}突破/u))))flags[K(what)]=ev.方式;
     break;
    case '撤离变体池':
     if(sameStage('变体池')&&site===S.pool&&['受挫','取得进展'].includes(old[K('初次对抗')])&&
       proof(team,/(?:离开|退出|撤出|撤离|退至).{0,10}(?:变体池|水域|浅滩)|(?:从|自).{0,6}(?:变体池|水域|浅滩).{0,10}(?:退出|撤出|撤离)/u)&&!/返回.{0,8}(?:下城|上城|原路)|原路返回/u.test(text))mark(what);
     break;
    case '进入星界':
     if(sameStage('变体池')&&site===S.pool&&seen('撤离变体池')&&['受挫','取得进展'].includes(old[K('初次对抗')])&&proof(team,/(?:穿过|跨过|经由|借由|迈入).{0,12}(?:星界棱镜|裂隙|入口)/u,/(?:实际|成功|确实)?(?:进入|抵达|到达|踏入).{0,6}(?:星界|棱镜内部)/u))move(S.astral,'星界抉择','星界抉择');
     break;
    case '君主合作':
     if(sameStage('星界抉择')&&site===S.astral&&!seen('君主离去')&&!D(old,'君主')&&!seen('俄耳甫斯获释')&&
        intent(player,/(?:接受|同意|决定|选择).{0,12}(?:君主|与君主).{0,8}(?:合作|援助|方案)|(?:与|和)君主合作/u)&&
        proof(team,/君主.{0,15}(?:共同|达成|开始|确定|明确同意|并肩).{0,10}(?:合作|盟约|联手)/u)&&
        (!seen('拒绝君主')||proof(/君主.{0,15}(?:重新|再次|转而).{0,10}(?:同意|答应|应允).{0,10}(?:合作|联手)/u))){
       if(seen('拒绝君主')){mark('曾拒绝君主');delete flags[K('拒绝君主')];}mark(what);
     }
     break;
    case '拒绝君主':
     if(sameStage('星界抉择')&&site===S.astral&&!priorParticipant&&intent(player,/(?:明确)?拒绝.{0,12}君主|不同意.{0,10}君主/u)&&proof(team,/(?:明确)?拒绝.{0,12}君主/u))mark(what);
     break;
    case '君主离去':
     if(sameStage('星界抉择')&&site===S.astral&&seen('拒绝君主')&&
        proof(/君主.{0,16}(?:离开|离去|退出).{0,12}(?:星界棱镜|棱镜|星界)/u))mark(what);
     break;
    case '俄耳甫斯获释':
     if(sameStage('星界抉择')&&site===S.astral&&(!seen('君主合作')||seen('拒绝君主'))&&readyHammer(b)&&readyHammer(s)&&!D(old,'俄耳甫斯')&&
        intent(player,/(?:释放|解放|解救|救出).{0,12}俄耳甫斯|俄耳甫斯之锤.{0,15}(?:击碎|打破|砸碎)(?:束缚|锁链|水晶|结界)/u)&&
        proof(team,/俄耳甫斯之锤/u,/(?:打破|击碎|解除|砸碎|击破).{0,12}(?:束缚|锁链|结界|水晶)/u,/俄耳甫斯.{0,10}(?:获释|脱困|恢复自由|真正脱身)/u))mark(what);
     break;
    case '承担者同意':
     if(sameStage('星界抉择')&&site===S.astral&&storedRoute&&!priorParticipant&&!flags[K('承担者')]&&target&&backedByLast(target,b)&&
        proof(endorse,/承担|使用|操作|运用|操控|执掌/u,/耐色石/u)&&proofOwner(b,target,text,endorse)&&
        (target!=='主角'||intent(player,/(?:我|由我|主角).{0,12}(?:自愿|愿意|同意|亲自|来承担|来使用|来操作).{0,16}(?:耐色石|承担|操作|使用)/u))&&
        (target==='主角'||!/替.{0,12}(?:答应|同意|决定)|胁迫|逼迫|被迫/u.test(text)))flags[K('承担者')]=target;
     break;
    case '转化发生':
     if(sameStage('星界抉择')&&site===S.astral&&priorParticipant&&priorParticipant===target&&target!=='君主'&&!seen(what)&&backedByLast(target,b)&&
        proof(mind,/(?:实际|已经|真正|完成|成功).{0,9}(?:转化|蜕变)|(?:转化|蜕变).{0,8}(?:完成|成为)|已经成为/u)&&proofOwner(b,target,text,/(?:转化|蜕变|成为)/u)&&
        (target!=='主角'||intent(player,/(?:我|由我|主角).{0,12}(?:同意|接受|自愿|愿意|确认).{0,12}(?:转化|蜕变|成为夺心魔|成为灵吸怪)/u)))mark(what);
     break;
    case '抵达集结':
     if(sameStage('星界抉择')&&site===S.astral&&storedRoute&&priorParticipant&&backedByLast(priorParticipant,b)&&
       (priorParticipant==='君主'||seen('转化发生'))&&proof(team,/(?:抵达|进入|到达|来到).{0,10}(?:高厅战时集结处|战时高厅集结处)/u))move(S.muster,'战时集结','战时上城区');
     break;
    case '战线突破':
     if(sameStage('战时集结')&&site===S.muster&&proof(team,/穿过|绕过|突破|越过|潜过|飞越|传送到/u,/(?:抵达|到达|来到).{0,12}(?:脑干前|脑干底部|攀登点)/u))flags[K('阶段')]='战时突围';
     break;
    case '盖尔法球可用':
     if(sameStage('战时突围')&&site===S.muster&&realGale(b)&&proof(/盖尔/u,/耐色瑞尔法球|耐色法球/u,/仍可引爆|可以引爆|仍在胸口|尚可引爆/u))mark(what);
     break;
    case '盖尔同意引爆':
     if(sameStage('战时突围')&&site===S.muster&&realGale(b)&&seen('盖尔法球可用')&&old[K('盖尔决定')]!=='确认引爆'&&
        intent(player,/(?:我|我们).{0,10}(?:同意|接受|允许).{0,10}盖尔.{0,12}(?:引爆|牺牲)/u)&&
        proof(/盖尔/u,endorse,/(?:引爆|点燃).{0,12}(?:法球|宝珠)|(?:法球|宝珠).{0,12}(?:引爆|点燃)/u)&&proofOwner(b,'盖尔',text,endorse)){
       mark(what);flags[K('盖尔决定')]='确认引爆';
     }
     break;
    case '撤回引爆决定':
     if(sameStage('战时突围')&&site===S.muster&&realGale(b)&&old[K('盖尔决定')]==='确认引爆'&&
        intent(player,/(?:撤回|放弃|反悔|阻止).{0,10}(?:引爆|牺牲)|(?:劝阻|拦下|阻止).{0,10}盖尔/u)&&
        proof(/盖尔/u,/收手|撤回|取消|停止引爆准备|放弃.{0,8}引爆/u)){
       flags[K('盖尔决定')]='已撤回';delete flags[K('盖尔同意引爆')];
     }
     break;
    case '盖尔引爆':
     if(sameStage('战时突围')&&site===S.muster&&!mode&&realGale(b)&&seen('盖尔法球可用')&&old[K('盖尔决定')]==='确认引爆'&&flags[K('盖尔决定')]==='确认引爆'&&
        intent(player,/(?:我|我们).{0,10}(?:继续|同意|确认|允许).{0,10}盖尔.{0,12}(?:引爆|牺牲)/u)&&
        proof(/盖尔.{0,15}(?:引爆|点燃).{0,8}(?:法球|宝珠)/u,/(?:耐色脑|终脑|主脑).{0,12}(?:彻底崩溃|消亡|被摧毁|化为飞灰)/u,/(?:盖尔.{0,10}(?:牺牲|身亡|死亡)|与盖尔一同化为灰烬|盖尔的生命.{0,10}消逝)/u)){
       mark(what);flags[K('NPC：盖尔')]='死亡';flags[K('终脑裁决')]='摧毁';flags[K('阶段')]='终脑已定';
     }
     break;
    case '抵达终战':
     if(sameStage('战时突围')&&site===S.muster&&!mode&&old[K('盖尔决定')]!=='确认引爆'&&
       proof(team,/(?:抵达|踏入|到达|进入|登上).{0,12}(?:终脑|耐色脑).{0,8}(?:终战|战场|战区|顶端|顶部)/u)&&
       intent(player,/(?:进攻|出发|前往|登上|进入|突围|直取|投入).{0,15}(?:终脑|耐色脑|终战|最终决战)/u))move(S.brain,'终战','最终决战');
     break;
    case '王冠开门':
     if(sameStage('终战')&&site===S.brain&&!seen(what)&&priorParticipant&&backedByLast(priorParticipant,b)&&
        (priorParticipant==='君主'||seen('转化发生'))&&proof(/(?:三枚|三块|三颗)耐色石/u,/卡尔萨斯王冠|王冠/u,/(?:开启|打开|撕开|撕裂).{0,18}(?:传送门|心灵通道|裂隙)/u)&&
        proofOwner(b,priorParticipant,text,/(?:开启|打开|撕开|撕裂)/u))mark(what);
     break;
    case '核心压制':
     if(sameStage('终战')&&site===S.brain&&seen('王冠开门')&&!activeCore(b)&&!activeCore(s)&&
        proof(team,/(?:进入|踏入|穿过|抵达).{0,14}(?:心灵空间|传送门|心灵通道)/u,/(?:压制|击败|战胜|瓦解).{0,14}(?:耐色脑|终脑).{0,8}(?:核心|意志)/u))mark(what);
     break;
    case '终脑裁决': {
     if(new Set((events||[]).filter(q=>q.类型==='第三幕终局'&&q.事项===what&&checkProof(q,lines)).map(q=>q.方式)).size>1)break;
     if(!sameStage('终战')||site!==S.brain||activeCore(b)||activeCore(s)||!seen('王冠开门')||!seen('核心压制')||mode||flags[K(what)])break;
     const branch=ev.方式, hasBhaal=/巴尔|谋杀之神/u;
     const destr=branch==='摧毁'&&intent(player,/(?:摧毁|毁掉|消灭|毁灭).{0,10}(?:终脑|耐色脑|主脑)|(?:命令|要求).{0,10}(?:终脑|耐色脑|主脑).{0,10}自毁/u)&&proof(/(?:终脑|耐色脑|主脑).{0,12}(?:已被摧毁|瓦解|彻底崩溃|已经消亡)|(?:你们|队伍).{0,12}(?:摧毁了|消灭了).{0,8}(?:终脑|耐色脑|主脑)/u);
     const dominant=proof(/(?:终脑|耐色脑|主脑).{0,16}(?:臣服|受.{0,8}控制|已被.{0,6}支配)/u);
     const control=branch==='控制'&&!hasBhaal.test(player||'')&&!hasBhaal.test(text)&&intent(player,/(?:控制|支配|掌控).{0,10}(?:终脑|耐色脑|主脑)/u)&&dominant;
     const bhaal=branch==='巴尔'&&isUrge(b)&&seen('受赐邪念')&&intent(player,/(?:以巴尔之名|奉巴尔之命).{0,10}(?:支配|控制|献祭)/u)&&hasBhaal.test(text)&&dominant;
     if(destr||control||bhaal){
       flags[K(what)]=branch;
       if(destr)flags[K('阶段')]='终脑已定';
       else {flags[K('阶段')]='战役结束';flags[phase]='战役结束';flags[K('结局')]=bhaal?'巴尔血海':'绝对支配';}
     }
     break;
    }
    case '抵达码头': {
     if(!sameStage('终脑已定')||![S.brain,S.muster].includes(site)||mode!=='摧毁'||old[K('结局')])break;
     const partyLanding=team.test(text)&&royalAlive(b,'主角')&&royalAlive(s,'主角');
     const personLanding=!!target&&royalAlive(b,target)&&royalAlive(s,target)&&proofOwner(b,target,text,/(?:抵达|登上|踏上|到达|返回)/u);
     if((partyLanding||personLanding)&&proof(/(?:抵达|登上|踏上|到达|返回).{0,12}(?:战后码头|码头)/u)&&move(S.docks,'码头余波','码头余波')){
       mark('抵达码头');flags[K('结局')]='正常码头';
       if(personLanding)mark('码头在场：'+target);
       else mark('码头在场：主角');
     }
     break;
    }

    case '码头在场':
     if(codaOpen&&!coda.gone(flags,target==='主角'?b.主角?.原作起源ID:target)&&target&&royalAlive(b,target)&&royalAlive(s,target)&&
       proofOwner(b,target,text,/(?:登上|登岸|踏上|抵达|走到|站在)/u)&&proof(/码头|栈桥|安全岸/u))mark('码头在场：'+target);
     break;
    case '无人返港': {
     if(!sameStage('终脑已定')||![S.brain,S.muster].includes(site)||mode!=='摧毁'||old[K('结局')]||flags[K('结局')])break;
     const allLost=coda.dead(b,'主角')&&Object.entries(b?.同伴档案||{}).filter(([,c])=>c.位置==='在队').every(([n])=>coda.dead(b,n))&&proof(/全队阵亡|全员阵亡|无人生还/u);
     const left=!allLost&&(royalAlive(b,'主角')||Object.keys(b?.同伴档案||{}).some(n=>royalAlive(b,n)))&&
          intent(player,/(?:我决定|我们决定|我选择|我们选择).{0,12}(?:远离港口|不返港|离开博德之门)/u)&&
          proof(team,/(?:全体幸存者|所有幸存者|全队)/u,/(?:抵达.{0,8}外地|实际出城|已经出城|离开博德之门)/u);
     if(allLost||left){
       mark(what);flags[K('无人返港缘由')]=allLost?'全队确认阵亡':'幸存者离城';flags[K('结局')]='无人返港';flags[K('阶段')]='战役结束';flags[phase]='战役结束';
     }
     break;
    }
    case '卡菈克引擎危急':
     if(codaOpen&&here('卡菈克')&&!coda.mind(b,old,'卡菈克')&&coda.by(b,'卡菈克',text,/^(?:的)?(?:地狱)?引擎.{0,12}(?:濒临燃尽|即将熄灭|就要烧毁|已到极限|已濒临崩溃)/u))mark(what);
     break;
    case '码头去向': {
     const n=target==='主角'?b.主角?.原作起源ID:target;
     if(!codaOpen||!['卡菈克','威尔','莱埃泽尔','俄耳甫斯'].includes(n)||!(n==='卡菈克'?coda.here(b,old,n):here(n))||flags[K('去向：'+n)]||ambiguous(what,n))break;
     let out;
     if(n==='卡菈克'&&!coda.mind(b,old,n)&&has(old,'卡菈克引擎危急')&&coda.by(b,n,text,/^(?:的)?(?:地狱)?引擎(?:彻底|终于)?(?:烧毁|燃尽|熄灭)/u)&&coda.by(b,n,text,/^(?:随即|最终|当场|已经|确已)?(?:死亡|身亡|停止呼吸)/u))out='死亡';
     if(n==='卡菈克'&&here(n)&&!coda.mind(b,old,n)&&has(old,'卡菈克引擎危急')&&
       coda.by(b,n,text,/^(?:自愿|亲自选择|自己决定|明确同意).{0,15}(?:踏入|跨入|抵达|返回).{0,8}阿弗纳斯/u)&&heroYes(n,/(?:我|我们)(?:决定|选择|自愿).{0,14}(?:前往|返回|去|踏入).{0,8}阿弗纳斯/u))out='阿弗纳斯';
     if(n==='威尔'&&old['第二幕·威尔契约']!=='反噬坠入阿弗纳斯'&&flags[K('去向：卡菈克')]==='阿弗纳斯'&&
       coda.by(b,n,text,/^(?:自愿|自己决定|亲自选择|明确同意).{0,15}(?:与|陪同|跟随).{0,5}卡菈克.{0,10}(?:踏入|跨入|抵达|返回).{0,8}阿弗纳斯/u)&&heroYes(n,/(?:我|我们)(?:选择|决定|同意).{0,16}(?:陪|和|与)卡菈克.{0,12}阿弗纳斯/u))out='陪卡菈克赴阿弗纳斯';
     if(n==='莱埃泽尔'&&heroYes(n,/(?:我|我们)(?:选择|决定|自愿).{0,12}(?:追随|随.*升空|留下|留在|反抗)/u)){
       if(coda.here(b,old,'俄耳甫斯')&&flags[K('去向：俄耳甫斯')]!=='死亡'&&coda.by(b,n,text,/^(?:自愿|自己决定|亲自选择|明确同意).{0,12}(?:追随|随同|与)俄耳甫斯.{0,12}(?:离开|升空|启程|踏入星界)/u))out='随俄耳甫斯离开';
       else if(coda.by(b,n,text,/^(?:自愿|自己决定|亲自选择).{0,14}(?:留在费伦|留在博德之门)/u))out='留在费伦';
       else if(coda.by(b,n,text,/^(?:自愿|自己决定|亲自选择).{0,12}(?:投身|继续).{0,12}反抗维拉基斯.{0,10}(?:并|后).{0,5}(?:离开|启程|升空)/u))out='投身反抗后离开';
     }
     if(n==='俄耳甫斯'){
       if(coda.by(b,n,text,/^(?:本人|主动|自行|自愿|已经|确实)?(?:离开|升空离开|启程离开).{0,9}(?:码头|栈桥)/u))out='离开码头';
       else if(coda.by(b,n,text,/^(?:已经|当场|确已|此时)?(?:身亡|死亡|断气)(?=$|[。！])/u))out='死亡';
     }
     if(out==='死亡'&&!heroYes(n,/(?:我|我们)(?:选择|决定).{0,12}(?:留下|留在|走完最后一程)/u))break;
     if(out)flags[K('去向：'+n)]=out;
     if(out==='死亡')flags[K('NPC：'+n)]='死亡';
     break;
    }
    case '王冠去向':
     if(!codaOpen||ambiguous(what)||verified.some(x=>x.事项==='王冠实际交付')||crownChange()||['拉斐尔','密斯特拉'].includes(mainCrown))break;
     if(!mainCrown&&!target&&/^卡尔萨斯王冠.{0,10}(?:沉入|沉到了|落入|坠入).{0,8}奇昂塔河/u.test(text)){flags[K(what)]='沉入奇昂塔河';mark('王冠曾沉河');}
     else if(subject(ev,'盖尔')&&here('盖尔')){
       if(mainCrown!=='盖尔'&&coda.by(b,'盖尔',text,/^(?:确实|实际|已经|亲手)?(?:取回|捞起|取得|拿到了|收下).{0,8}卡尔萨斯王冠/u))flags[K(what)]='盖尔';
       else if(mainCrown==='盖尔'&&coda.by(b,'盖尔',text,/^(?:确实|实际|已经|亲手)?(?:把|将)卡尔萨斯王冠.{0,6}(?:交还|交给|递给)密斯特拉/u)&&proof(/密斯特拉.{0,6}(?:接过|接下|收下)/u))flags[K(what)]='密斯特拉';
     }
     break;
    case '王冠实际交付':
     if(codaOpen&&seen('王冠契约已签')&&!seen('王冠交付：拉斐尔')&&!crownChange()&&mainCrown!=='密斯特拉'&&!D(old,'拉斐尔')&&
        !verified.some(x=>x.事项==='王冠去向')&&/^拉斐尔.{0,4}(?:实际取走|接过|取走|收下|取得).{0,8}(?:卡尔萨斯王冠|王冠)/u.test(text)){
       mark('王冠交付：拉斐尔');flags[K('王冠去向')]='拉斐尔';
     }
     break;
    case '战后收束': {
     const end=old[K('结局')];
     const valid=codaOpen||
       (sameStage('战役结束')&&((site===S.brain&&['绝对支配','巴尔血海'].includes(end))||([S.brain,S.muster].includes(site)&&end==='无人返港')));
     if(valid&&!seen('结局尾声已确认')&&
        intent(player,/(?:收束|结束|结算|终结).{0,12}(?:战役|尾声|终局|故事)|^(?:(?:我|我们)(?:选择|决定)?)?直接结束[。！!]?$/u)&&!/(?:不(?:结束|收束|结算)|没打算结束|不要结束)/u.test(player||'')&&proof(/(?:战役|尾声|终局).{0,12}(?:已经收束|正式结束|就此结束|此刻结束|正式落幕)/u)) {
       mark('结局尾声已确认');flags[K('阶段')]='战役结束';flags[phase]='战役结束';
     }
     break;
    }

   }
  }
  return result(destination);
 }
 return {locked,phaseOf,prompt,settle};
})({at:s=>act1PlaceId(s?.世界与场景),sentences:act2NarrativeSentences,plain:plainMapEvidence,places:act1MapPlaces});
const projectEndgameArrival=function projectEndgameArrival(state,prior,id,places){
 const node=places[id];
 if (state?.世界与场景?.章节!=='第三幕' ||
     state?.任务与剧情标记?.关键抉择?.['第三幕·终局：不可逆启程']!=='已确认' ||
     node?.phase!=='endgame-only' || !node.terminalImplemented ||
     node.terminalStage!==state.任务与剧情标记.关键抉择['第三幕·主线阶段'] ||
     ['a3_endgame_docks','a3_endgame_reunion'].includes(id) && state.任务与剧情标记.关键抉择['第三幕·终局：终脑裁决']!=='摧毁')return state;
 const map=prior?.旅途地图??state.旅途地图??{};
 const area = node.layer==='act3_under'?'城市地下区域':node.layer==='act3_upper'?'上城区':node.layer==='act3_lower'?'下城区':'终局';
 return {...state,世界与场景:{...state.世界与场景,当前地点:node.name,当前区域:area,...(id==='a3_endgame_reunion'?{时间段:'黄昏',具体时间:{日期:'',钟点:'',原文:'战后六个月 · 傍晚'}}:{})},
   旅途地图:{...map,地点:{...map.地点,[node.id]:{状态:'到访',名称:node.name}},路线:{...map.路线}}};
};
const bg3Alpha4City=(function cityRuntime(){
const key='第三幕·飞龙关·', act='第三幕';
const finished=s=>s?.世界与场景?.章节===act&&s?.任务与剧情标记?.关键抉择?.['第二幕·交接']==='已完成'&&s.任务与剧情标记.关键抉择['第二幕·主线阶段']==='第三幕已接续';
const guardsDenied=/守卫.{0,12}(?:拒绝放行|不准通行|拦住队伍)|(?:盘查口|关卡).{0,10}(?:封锁|封闭)|(?:你们|队伍).{0,10}(?:被拦下|被挡回|无法通过|仍留在盘查口)/u;
const isCity=id=>act1MapLayers[act1MapPlaces[id]?.layer]?.act===act;
const lines=t=>act2NarrativeSentences(t??'').map(s=>s.trim()).filter(Boolean);
const clauses=t=>t.split(/[，,：:]/u);
const moving=/前往|走|踏|返回|折返|赶[往路]|穿|跨|绕|潜|飞|传送|跃|进入|进城|闯|攻入|通过|登[上入]|移动/u;
const arrived=/抵达|抵至|到达|到了|来到|走[进到入]|登[上入]|踏[上入进]|穿过|越过|进入|跨入|飞抵|落在|落到|站在|回到|返回/u;
const group=/^(?:此时|随后|最终|于是|片刻后)?(?:你们|[我你]和(?:队友|同伴)|[我你]带(?:领|着)?(?:队伍|小队|同伴|队友)|队伍|小队|一行人|全队|^你(?=沿|穿|走|抵|踏|飞|到|回|从|稳|站))/u;
const denial=/无法|不能|不得|没(?:能|有)|未(?:能|曾|到|进|抵达)|尚未|还没|拒绝|不许|不准|不让|被拦|被挡|被截|失败|落空|挡回|拦下|留在原地/u;
const future=/听说|传闻|据说|如果|假如|一旦|只要|可以|能够|试(?:图|着)|尝试|打算|想要|准备|可能|差点|即将|将要|快要|希望(?=能|能够|可以|尽快|先|能够|队伍|你们)|远远|遥望|目送|目睹|旁观|望见|看见|听见/u;
function evidence(node,reply,excerpt,message){
 if(!/^【上路：[a-z0-9_]+】/u.test(message??'') && !lines(message).some(l=>moving.test(l)&&
   !/(?:先不|不要|别|没有|暂不|不打算|不想|不急着).{0,4}(?:出发|走|前往|通过|进入|进城|飞|传送|越过|返回|移动)|(?:原地|留在).*(?:等待|不动)|(?:问路|打听|询问|问[清道]|商量|讨论).{0,16}(?:路线|怎么|能否|可否|是否|如何|能不能)|(?:如何|怎么|能否|可否|能不能|是否).{0,12}(?:前往|走|进入|进城|通过|越过|飞|传送)/u.test(l)))return false;
 const actual=lines(reply).filter(x=>!future.test(x));
 if(actual.some(l=>clauses(l).some(p=>disclosedPlaceName(node,p)&&denial.test(p))))return false;
 return actual.some(l=>clauses(l).some((p,i,a)=>{const part=p.trim(), prev=a[i-1]?.trim()??''; const name=disclosedPlaceName(node,part), passage=arrived.exec(part); if(!name||!passage||denial.test(part))return false;
  const after=part.slice(part.lastIndexOf(name)+name.length); if(/^(?:门外|城外|桥外|关外|前面|附近|的(?:外侧|前方|外围|盘查口|入口外))/u.test(after))return false;
  if(/(?:身边|眼前|看着|听着|看|望|让|派|等着).{0,12}(?:守卫|哨兵|卫兵|对方|难民|商人|行人|别人|他(?:们)?|她(?:们)?)/u.test(part.slice(0,passage.index)))return false;
  return (group.test(part)||group.test(prev)&&/^(?:(?:从|由|自)[^，。：；、]{0,8}(?:岸边|河岸|桥墩|小径|城墙|墙边|屋顶|高处|脚手架|海滩|岸上|渡口|栈道)|(?:沿(?:着)?|穿过|经由)(?:地下回廊|暗门|密道|暗道|内部通道))?(?:便|随后|终于|最终|才|已经|顺利|平安|成功|实际|确实)?(?:抵达|抵至|到达|到了|来到|走进|走入|踏入|进入|跨入|飞抵|落在|落到|站在|回到|返回)/u.test(part));})&&(!excerpt||matchesMapEvidence(l,excerpt)));
}
function outcome(event,reply){
 if(!event?.后果依据)return {};
 const actual=lines(reply).filter(l=>!future.test(l)&&!denial.test(l)&&matchesMapEvidence(l,event.后果依据));
 return Object.fromEntries(['守卫态度','局部警戒'].filter(k=>event[k]&&actual.some(l=>clauses(l).some(p=>/(?:飞龙关|守卫|哨卫|盘查|岗哨|警戒)/u.test(p)&&p.includes(event[k])))).map(k=>[key+k,event[k]]));
}
function reconcile(state,before,events,reply,message,requested,failed){
 if(!before)return {state,moved:false};
 const oldCity=before.世界与场景?.章节===act, wantsCity=state.世界与场景?.章节===act;
 const fact=state.任务与剧情标记??{},oldFlags=before.任务与剧情标记?.关键抉择??{},flags={...fact.关键抉择};
 if(oldCity||wantsCity||Object.keys(flags).some(k=>k.startsWith(key))){
   for(const k of Object.keys(flags))if(k.startsWith(key))delete flags[k];
   for(const k of Object.keys(oldFlags))if(k.startsWith(key))flags[k]=oldFlags[k];
   state={...state,任务与剧情标记:{...fact,关键抉择:flags}};
 }
 if(!oldCity&&!wantsCity)return {state,moved:false};
 const restore=()=>({...state,世界与场景:{...state.世界与场景,当前地点:before.世界与场景.当前地点,当前区域:before.世界与场景.当前区域,章节:before.世界与场景.章节}});
 const from=act1PlaceId(before.世界与场景), raw=state.世界与场景.当前地点, to=isCity(raw)?raw:act1PlaceId({...state.世界与场景,当前区域:''});
 if(!oldCity){
   const ok=finished(state)&&before.世界与场景?.章节==='第二幕'&&from==='a2_exit'&&to==='a3_rivington'&&oldFlags['第二幕·主线阶段']==='已抵官道'&&
    oldFlags['第二幕·交接']!=='已完成'&&!failed;
   return {state:ok?{...state,世界与场景:{...state.世界与场景,当前区域:'利文顿'}}:restore(),moved:false};
 }
 if(!wantsCity||!finished(before)||!isCity(to)||act1MapPlaces[to]?.phase==='endgame-only')return {state:restore(),moved:false};
 const at=act1MapPlaces[to], area=act1MapLayers[at.layer].shortTitle;
 if(to===from){const previous=restore();return {state:{...previous,世界与场景:{...previous.世界与场景,当前区域:area}},moved:false};}
 if(failed||(before.当前遭遇?.战斗中&&state.当前遭遇?.战斗中)||!isCity(from))return {state:restore(),moved:false};
 const routeId=from+'___'+to, edge=act1MapRoutes[routeId], stored=before.旅途地图?.路线?.[routeId];
 const exceptional=/飞行|飞越|飞抵|飞过|降落|传送|异界|秘道|暗道|秘密通路|绕行|绕过|潜入|潜行|脚手架|越墙|翻墙|攀爬|隐形|破门|突破|游过|船|魔法通路/u;
 const access=/获准|放行|通行|允许|通往|凭|文书|请柬|邀约|受邀|邀请|交涉|盘查后|核验后|引路|带领|接引|买通|贿赂|守卫让开|开门|侧门|登艇|潜艇|仪式|传送门|找到了|查明|摸索|发现|(?:沿|由|从).{0,12}(?:通道|小径|梯|墙|巷|路)/u;
 const localPass=(pattern,excerpt)=>lines(reply).some(l=>!future.test(l)&&!denial.test(l)&&pattern.test(l)&&
   (disclosedPlaceName(at,l)||excerpt&&matchesMapEvidence(l,excerpt)||/^(?:守卫|卫兵|岗哨|门卫|工匠|侍卫|管事).{0,24}(?:放行|允许|引路|带领|开门|让开)/u.test(l)));
 const specialGate=['upper','council','ducal-office','venue','hidden-approach','submersible','planar'].includes(edge?.gate);
 const phaseBorder={a3_house_of_hope:/阿弗纳斯|传送|跨界|异界|地狱/u,a3_iron_throne:/潜艇|下潜|抵至水下|水下通道|传送|水下呼吸/u};
 const actualBorder=!phaseBorder[to]||before.旅途地图?.地点?.[to]?.状态==='到访'||lines(reply).some(l=>!future.test(l)&&!denial.test(l)&&phaseBorder[to].test(l));
 const exception=events.find(e=>e.类型==='城市通行'&&e.地点===to&&evidence(at,reply,e.依据,message)&&
   (e.方式!=='非常规'||(!specialGate&&edge&&!edge.bypassOnly)||localPass(exceptional,e.依据)));
 const gateOK=actualBorder&&(!specialGate||stored==='可通行'||exception?.方式==='非常规'||localPass(access,exception?.依据));
 const reopened=stored==='封锁'&&Boolean(exception)&&lines(reply).some(l=>!future.test(l)&&!denial.test(l)&&/解除封锁|重新开放|恢复通行|守卫.{0,10}放行/u.test(l));
 const confirmed=events.some(e=>e.类型==='确认抵达'&&e.地点===to&&evidence(at,reply,e.依据,message));
 const travel=requested?requested===routeId&&edge&&!edge.bypassOnly&&stored==='可通行'&&confirmed :
    evidence(at,reply,undefined,message)&&(edge&&!edge.bypassOnly&&(stored!=='封锁'||reopened)||exception?.方式==='非常规');
 if(!travel||!gateOK||(edge?.needs==='city-checkpoint'&&lines(reply).some(l=>guardsDenied.test(l))&&exception?.方式!=='非常规'))return {state:restore(),moved:false};
 if(edge?.needs==='city-checkpoint'&&!specialGate||(exception&&act1MapPlaces[from].layer==='act3_wyrm'&&!specialGate))
   Object.assign(flags,outcome(exception,reply));
 const scene={...state.世界与场景,章节:act,当前区域:area,当前地点:at.name};
 const places={...before.旅途地图?.地点,[to]:{状态:'到访',名称:at.name}}, routes={...before.旅途地图?.路线};
 if(edge&&exception?.方式!=='非常规'){
   routes[routeId]='可通行';
   const reverse=to+'___'+from;
   if(act1MapRoutes[reverse]&&routes[reverse]!=='封锁'&&!act1MapRoutes[reverse].needs)routes[reverse]='可通行';
 }
 return {state:{...state,世界与场景:scene,旅途地图:{地点:places,路线:routes}},moved:true};
}
function prompt(state){
 if(!finished(state))return '';
 const from=act1PlaceId(state.世界与场景), node=act1MapPlaces[from];
 if(!isCity(from))return '';
 const roadmap=node.neighbors.filter(r=>!r.bypassOnly&&act1MapPlaces[r.to]?.phase!=='endgame-only'&&(!r.hidden||state.旅途地图?.地点?.[r.to])).map(r=>act1MapPlaces[r.to]).map(to=>to.id+'='+to.name).join('、');
 const facts=Object.entries(state.任务与剧情标记?.关键抉择??{}).filter(([x])=>x.startsWith(key)).map(([x,v])=>x+'：'+v).join('；');
 return ['【第三幕地图接口】第二幕已完成交接，从当前地点继续，不重演第二幕。当前：'+from+'='+node.name+
   '；邻接出口（是否可通行依现场裁定）：'+roadmap+'。城市分区：利文顿／飞龙关／下城区／上城区／城市地下区域。',
   '只在玩家确实行动且小队已经抵达时更新当前地点。问路、失败、仅获许可都不移动。地点已知、路线通行和确认抵达沿用地图事件。同一轮实际以非常规方式跨过封锁或抵达非相邻登记地点，可附冒险事件（类型=城市通行，地点=地点ID，依据=正文实际抵达短句，结果=已抵达，方式=非常规）。不得代替玩家决定付款、消耗或战斗。',
   '飞龙关负责盘查与驻军冲突；通行方式按实际发生结果裁定。正文明确交代守卫态度或警戒变化时，才可在同一事件附守卫态度（友善/中立/戒备/敌对）、局部警戒（平静/戒备/封锁）、后果依据（明确结果原句）；不因路线自动改变状态。',facts,
   '戈塔什加冕地点是上城区议会厅，不在飞龙关。玩家可以缺席，也可通过其他合适方式接触相关人物。',
   '自由探索阶段：宽广场是生活街区，内城门通行不等于能旁听议会或进私宅；各门禁按现场事实裁决。卡扎多尔宫殿和仪式在上城区，下城只有线索和通往上城的入口。高厅集结是战时场景，和议会厅不是同一触发点。集齐耐色石不自动结束自由探索。高阶法术、武技可按实际效果省略常规步骤；按原有资源结算，只记真正抵达的地点、真正救出的人员。'].filter(Boolean).join('\n');
}
return {reconcile,prompt};
})();
function reconcilePartyAdventure(state,before,message,reply = '',firstOpening = false,magicalRetreat = null,cityFailed=false,cityAssistantFloor=false) {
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
      state = replacePartyActor(state,id,effectAfterTurn(actor,activePartyActor(before,id),state,before,message,reply));
  }
  const requested = /^【上路：([a-z0-9_]+)】/.exec(message ?? '')?.[1];
  const endgameLocked=bg3Endgame.locked(before);
  const cityResult=endgameLocked?{state:{...state,世界与场景:{...state.世界与场景,章节:before.世界与场景.章节,当前地点:before.世界与场景.当前地点,当前区域:before.世界与场景.当前区域},旅途地图:before.旅途地图},moved:false}:bg3Alpha4City.reconcile(state,before,events,reply,message,requested,cityFailed);
  state=bg3Alpha4FirstArea.settle(cityResult.state,before,events,reply,message,cityFailed,cityAssistantFloor&&!endgameLocked);
  state=bg3Alpha4Results.settle(state,before,events,reply,cityAssistantFloor&&!cityFailed&&!endgameLocked);
  const endgameResult=bg3Endgame.settle(state,before,events,reply,message,cityAssistantFloor&&!cityFailed);
  state=endgameResult.destination?projectEndgameArrival(endgameResult.state,before,endgameResult.destination,act1MapPlaces):endgameResult.state;
  const cityWas=before?.世界与场景?.章节==='第三幕';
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
  if (!cityWas && (map.current || state.旅途地图 || prior?.current)) {
    const a2MagicArrival=Boolean(magicalRetreat && magicalRetreat.id===map.current && state.世界与场景.章节==='第二幕');
    const a2GateFailure=!a2MagicArrival && !a2Retreat && before?.世界与场景?.章节==='第二幕' && map.current!==prior?.current &&
  (!a2VerifiedStory && (act2StoryRoute(a2ProposedRoute) || state.世界与场景.章节==='第三幕' ||
       !a2ProposedRoute && (act1MapPlaces[prior?.current]?.layer==='act2_shadow' || act1MapPlaces[map.current]?.layer==='act2_shadow') ||
       a2ProposedRoute && !act2RouteAvailable(state,a2ProposedRoute)) ||
    !a2VerifiedStory && state.世界与场景.章节==='第二幕' && ((map.current==="a2_reithwin"||map.current==="a2_moonrise"&&prior?.current!=="a2_dungeon") && !act2RouteAvailable(state,{needs:"deep"}) ||
   map.current==="a2_dungeon" && !(prior?.current==="a2_moonrise" && act2After["第二幕·月出行踪"]==="塔内") ||
   prior?.current==="a2_dungeon" && map.current==="a2_inn" && !/(?:乘|搭|划|登上|驾|启航).{0,12}(?:船|舟)|(?:船|舟).{0,12}(?:离岸|启航|载|靠岸)/.test(reply)));
if (a2GateFailure) state={...state,世界与场景:{...state.世界与场景,章节:before?.世界与场景?.章节??state.世界与场景.章节,当前地点:before?.世界与场景?.当前地点??state.世界与场景.当前地点,当前区域:before?.世界与场景?.当前区域??state.世界与场景.当前区域}};
else if (!a2MagicArrival && !a2Retreat && !a2VerifiedStory && !a2Departure && !a2TowerArrival && !a2TowerDeparture && prior?.current && map.current !== prior.current && (requested ||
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
    if (!a2MagicArrival && (opened || (a2VerifiedStory || a2Departure) && traversed)) state.旅途地图.路线 = { ...next.路线,[traversed]:'可通行' };
  }
  for (const event of events) {
    if(event.类型==='第三幕终局'||event.类型==='城市通行'||event.类型==='第三幕线索'||event.类型==='第三幕结果'||event.类型==='自由冒险经验'||(bg3Endgame.locked(state)&&['地点已知','路线通行','确认抵达'].includes(event.类型)))continue;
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
    if (Object.hasOwn(log.已结算,event.事件) || restricted.includes(name) || (name==='俄耳甫斯之锤'&&bg3Endgame.locked(before)&&act1PlaceId(before.世界与场景)==='a3_endgame_astral') ||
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


const bg3OrdinaryHighRank = key => /^[七八九]环$/u.test(key) ? bg3SpellRings.indexOf(key[0])+1 : 0;
const bg3IsHighExpense = (kind,name) => kind==='法术位' && bg3OrdinaryHighRank(name) || kind==='职业资源' && bg3ArcanumPoolRank(name);
function bg3ConfirmedHighCast(event, actor, reply, catalog) {
  if (!actor || event.数量!==1 || actor.生命值?.当前===0 || !event.依据 || typeof event.依据!=='string' || armorTrainingState(actor).untrained.length) return false;
  const prose=text=>text.replace(/[「『“"]([^」』”"\r\n]*)[」』”"]/gu,(_full,inner)=>
    catalog.some(item=>item.name===inner||item.plainName===inner||item.name?.split(/[（(]/u)[0]===inner)?inner:'');
  const withoutQuotes=prose(reply);
  const proof=prose(event.依据);
  if(!proof || !withoutQuotes.includes(proof)) return false;
  const [before,after='']=withoutQuotes.split(proof);
  const clause=before.split(/[。！？；\n]/u).at(-1)+proof+after.split(/[。！？；\n]/u)[0];
  if(/(?:如果|若能|打算|试图|准备施放|尝试施放|未能|尚未|没有施放|据说|听说|将要|差点|本想|正要|想要|还没|取消施放|曾经|昨晚|昨天|回忆|梦见|幻象|书里|传闻|转述|虚构)/u.test(clause)) return false;
  if(!(event.角色==='主角'? /(?:你|玩家)/u.test(event.依据)||actor.姓名&&event.依据.includes(actor.姓名) : event.依据.includes(event.角色) || actor.姓名&&event.依据.includes(actor.姓名))) return false;
  if(!/施放|施展|发动|释放|完成.{0,8}施法|完成.{0,8}咒语/u.test(event.依据)) return false;
  const candidates=catalog.flatMap(item=>{
    const label=item.plainName??item.name.split(/[（(]/u)[0];
    return label && event.依据.includes(label)?[{label,item}]:[];
  }).sort((a,b)=>b.label.length-a.label.length);
  const largest=candidates[0];
  if(!largest || candidates.some(x=>!largest.label.includes(x.label))) return false;
  const matches=candidates.filter(x=>x.label===largest.label);
  const slot=event.资源类型==='法术位'?bg3OrdinaryHighRank(event.资源):0;
  const arcanum=event.资源类型==='职业资源'?bg3ArcanumPoolRank(event.资源):0;
  return matches.some(({item}) => (slot && item.spellLevel>0 && item.spellLevel<=slot && actor.已掌握法术与特性?.includes(item.name)) ||
    (arcanum===item.spellLevel && arcanum>0 && bg3HasArcanum(actor,item)));
}
const bg3SpecialSpellCriteria={
  travel:'记录实际到达点、经过的防护变化或误差；不自动补成抵达，没有统一禁传送。',
  duplicate:'核对可复制目标、制作时间、材料和替代上限；不要递归生成替身或恢复其耗掉的高环位。',
  revive:'核对身份、死亡是否已确认、时间、代价及灵魂是否愿意；只在实际复生时改变存亡和去向。',
  transform:'记原身份与合法形态、专注、时效和还原条件，不以新形态覆盖长期档案。',
  extraTurns:'只处理施法者的额外行动；遵照本卡采用版本的中止条件，别按新一轮全员结算。',
  wish:'区分复刻法术和额外愿望；分别裁决代价和因果，不改写未亲历的剧情事实。',
};
function bg3HighSpellProjection(state,catalog=[],input){
  if(!state?.主角) return '';
  const party=[['主角',state.主角],...Object.entries(state.同伴档案??{}).filter(([,actor])=>actor.位置==='在队')];
  const lines=[];
  const cues=new Set();
  for(const [name,actor] of party){
    const slots=Object.entries(actor.法术位??{}).filter(([key])=>bg3OrdinaryHighRank(key));
    const arcana=Object.entries(actor.职业资源??{}).filter(([key])=>bg3ArcanumPoolRank(key));
    const list=catalog.filter(item=>item.alphaHigh&&(actor.已掌握法术与特性?.includes(item.name)||bg3HasArcanum(actor,item)));
    if(!slots.length&&!arcana.length&&!list.length) continue;
    lines.push(name+'：'+slots.concat(arcana).map(([key,p])=>key+' '+p.剩余+'/'+p.上限).join('、'));
    for(const item of list) if(item.special&&input?.includes(item.plainName)) cues.add(({"传送术":"7环咒法，动作。将自己与10尺内至多8名自愿生物，或一个10尺立方内无人穿戴携带的物体送至同位面目标。熟悉度d100依次为事故／相似／偏离／准确的累计上限。永久法阵或有效关联物必达；非常熟悉5/13/24/100，偶见33/43/53/100，一见或描述43/53/73/100，虚假目的地50/100。事故受3d10力场后重掷。仅按既有局部禁制阻断，按落点核验深影防护。","拟像术":"7环幻术，12小时。触及一只野兽或一名类人生物，以其身体样本、冰雪及1500金币红宝石粉制成无装备构装拟像，生命上限为原体一半。单独记录，不继承好感与唯一身份。无法升级、休息恢复、补回法术位或再造拟像。新拟像制成才销毁旧体。拟像代许高危愿望时仅掷一次失咒骰，结果与施法本体共享。","时间停止":"9环变化，动作。仅施法者连续获得1d4+1个额外回合，可移动、增益自己、布置延迟生效的法术或取用无人携带的物品。其动作或产生的效果一旦影响其他生物或其穿戴携带之物，结算该效果后立即恢复正常时间。离开施法点超过1000尺同样终止。期间不推进其他人的回合，不恢复休息资源。","完全变形术":"9环变化，动作，30尺内可见生物或未被穿戴携带的非魔法物体。不愿者感知豁免，0生命或变形者无效。生物变生物限原CR或等级，获得新形态生命值等量临时生命，耗尽即还原。物变生物限原体型以内且CR≤9，专注结束后自主。生物变物体失能无感知。专注至多1小时，中断还原，满时持续至解除。真身身份与现形分别记录。","真复活术":"9环死灵，施法1小时，消耗价值至少25000金币的钻石。触碰死亡不超过200年、非寿终且灵魂自由自愿的死者；无遗骸可唤名在10尺内重塑。成功满血复生，恢复缺损脏器与肢体。仍在活动的不死者不能直接当作遗体。按实际灵魂归属与契约判断，不能仅凭夺心魔转化推断魂灭。复生改变当前存亡，已发生的事件与破损屏障不随之回滚。","祈愿术":"9环咒法，动作。复刻任一8环及以下法术免原耗时和材料，无反噬。其他愿望先说明风险，按措辞和实际阻力裁定完整、部分兑现或失败。下次长休前每次施法每环受1d10不可减免暗蚀伤害，力量若高于3则降至3持续2d4天，静养整日抵两天；仅掷一次d100，01–33永久失去施展祈愿术的能力。拟像与本体共享该次失咒结果。"})[item.plainName] ?? bg3SpecialSpellCriteria[item.special]);
  }
  return lines.length ? '【高环资源】'+lines.join('；')+'。普通高环位可以升环已掌握的低环法术，不授予高环法术。秘法奥秘每环只施放选定法术，使用该环职业资源，长休恢复。已实际施放才提交「消耗资源」事件（数量1、准确资源名，正文依据含角色与法术），无需改剩余数字。'+[...cues].join(' ') : '';
}

function alpha2ExpenseClause(reply,evidence){
 if(typeof reply!=='string'||typeof evidence!=='string'||!evidence.trim())return null;
 evidence=evidence.trim().replace(/[。！？；.!?;]+$/u,'').trimEnd();
 if(!evidence)return null;
 const start=reply.indexOf(evidence);
 if(start<0)return null;
 const ranges=reply.matchAll(/[^。！？；.!?;\r\n]+/gu);
 for(const m of ranges)if(m.index<=start&&m.index+m[0].length>=start+evidence.length)return {key:m.index,body:m[0]};
 return {key:start,body:evidence};
}
function alpha2R2Shard(rows) {
  return Array.isArray(rows) ? rows.filter(row => row?.名称 === '灵魂残片' && Number.isSafeInteger(row.数量) && row.数量>0) : [];
}
function alpha2R2ShardInventory(beforeRows, currentRows, spend) {
  let due=spend;
  const old=alpha2R2Shard(beforeRows);
  const newRows=(currentRows??[]).filter(x=>x?.名称!=='灵魂残片');
  for(const row of old){
    const slice=Math.min(due,row.数量);
    due-=slice;
    if(row.数量>slice)newRows.push(slice?{...row,数量:row.数量-slice}:row);
  }
  if(due>0)throw new Error('已承诺的灵魂残片不足');
  return newRows;
}
function alpha2R2MetaProof(clause, actor, event) {
  const direct=clause?.body??'';
  const plain=direct.replace(/[「『“"][^」』”"\r\n]*[」』”"]/gu,m=>{
    const label=m.slice(1,-1);
    return ['恶魔变形','Metamorphosis','灵魂残片','吞噬','浩劫','复仇'].includes(label)?label:'';
  }).trim();
  if(/如果|尚未|没有|未曾|未能|未施放|没施放|拒绝|而非|并非|试图|尝试|不曾|想要|打算|传闻|据说|一旦|取消|准备(?:消耗|施放)|未消耗|无需|代替|不必|假如|他人|别的角色/u.test(plain))return false;
  const subjects=event?.角色==='主角'?['你','玩家',actor?.姓名]:[event?.角色,actor?.姓名];
  if(!subjects.some(name=>name&&plain.startsWith(name)&&
    /^(?:亲手|当场|立刻|成功|随即|随后|同时|最终|已|确实|以附赠动作|作为附赠动作|\s)*(?:消耗|耗去|耗尽|耗费|施放|施展|完成施放|先消耗)/u.test(plain.slice(name.length))))return false;
  return /(?:消耗|耗去|耗尽|耗费)(?:了|掉)?\s*[一1]\s*枚\s*灵魂残片/u.test(plain)&&
    /(?:施放|施展)(?:了)?\s*(?:恶魔变形|Metamorphosis)/u.test(plain)&&
    /(?:化为|化作|变为|进入|变成|转为|显出)\s*(?:吞噬|浩劫|复仇)\s*形态/u.test(plain);
}
function alpha2R2MetaOwner(actor) {
  if(!actor)return false;
  return (r22aAssigned({主角:actor},bg3R22aRuleIndex).get(5318)??[])
    .some(a=>a.level>=9&&r22aSpellNames(5318,a).includes('Metamorphosis'));
}
function alpha2WowAdmit(row,actor,event,clause,owned,armorOK=true,materialOK=false){
 if(!row)return null;
 const label=row.spell_name_zh, english=row.spell_name_en;
 const names=[label,english];const direct=clause?.body??'';
 // Allow spell-name quotation marks only; quoted dialogue is not evidence for spending.
 const plain=direct.replace(/[「『“"][^」』”"\r\n]*[」』”"]/gu,chunk=>names.includes(chunk.slice(1,-1))?chunk.slice(1,-1):'');
 const explicitlyKnown=(actor?.已掌握法术与特性??[]).some(x=>x===label||x===english||x.startsWith(label+'（')||x.startsWith(english+' ('));
 const match=names.some(n=>plain.includes(n));
 const cast=/施放|施展|释放|发动|挥出|吟诵完成|咒成|打出/u.test(plain);
 const hypothetical=/如果|若能|打算|试图|准备施放|尝试施放|未能|尚未|没有施放|据说|听说|将要|差点|本想|正要|想要|还没|取消施放|曾经|昨晚|昨天|回忆|梦见|幻象|书里|传闻|转述|虚构/u;
 const attributable=typeof event?.角色==='string'&&(event.角色==='主角'?/你|玩家/u.test(plain)||Boolean(actor?.姓名&&plain.includes(actor.姓名)):plain.includes(event.角色)||Boolean(actor?.姓名&&plain.includes(actor.姓名)));
 const rank='一二三四五六七八九'.indexOf(event?.资源?.match(/^(?:契约法术位（)?([一二三四五六七八九])环[）]?$/u)?.[1]??'无')+1;
 const forcedImpact=/命中后立即/u.test(row.casting_time??'');
 const needsMaterial=row.spell_name_en==='Metamorphosis';
 const ongoing=row.spell_name_en==='Eye Beam'&&actor?.专注?.名称===label&&/(?:再次|继续|维持|重新喷射|后续)/u.test(plain);
 const namedImpact=/(?:击中|命中|打中)/u.test(plain)&&!/(?:未|没|没有|并未)(?:能)?(?:击中|命中|打中)/u.test(plain);
 const base=Number.parseInt(row.spell_level,10);
 const may=Boolean(actor)&&actor.生命值?.当前!==0&&armorOK&&attributable&&match&&cast&&!hypothetical.test(plain)&&
   (owned||explicitlyKnown)&&Number.isInteger(base)&&rank>=base&&event.资源类型==='法术位'&&event.数量===1&&
   (!forcedImpact||namedImpact)&&(!needsMaterial||owned&&materialOK)&&!ongoing;
 const result={ok:may,rank,base,label,needsMaterial,ongoing,focus:row.concentration==='是',action:row.casting_time,hitOrSave:row.attack_or_save,duration:row.duration,
   effect:row.effect_summary_zh,upcast:row.higher_level_scaling_zh??null,origin:owned?'subclass':'explicit-learned'};
 return result;
}
function alpha2WowFocus(result,state){
 if(!result?.ok||!result.focus)return null;
 const round=state?.当前遭遇?.战斗中&&state?.当前遭遇?.回合数;
 return {名称:result.label,来源:result.label,结束条件:'最长1分钟；停止专注、专注被打断或另起专注即止',
   ...(Number.isInteger(round)&&round>=1 ? {结束:'第几回合',回合:round+10}: {})};
}
function alpha2WowRuntimeRow(body){
 for(const rows of Object.values(bg3R22aRuleIndex.wow)){
  const matches=rows.filter(r=>body.includes(r.spell_name_zh)||body.includes(r.spell_name_en));
  if(matches.length)return matches.sort((a,b)=>b.spell_name_zh.length-a.spell_name_zh.length)[0];
 }
 return null;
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
  for(const [id,actor] of [["主角",before.主角],...Object.entries(before.同伴档案??{})]){
    if(!actor||!activePartyActor(state,id))continue;
    const identity=id==="主角"?["你","玩家",actor.姓名]:[id,actor.姓名];
    if(![...reply.matchAll(/[^。！？；.!?;\r\n]+/gu)].some(m=>/恶魔变形|恶魔变身|Metamorphosis/u.test(m[0])&&identity.some(n=>n&&m[0].includes(n))))continue;
    for(const [ring,pool] of Object.entries(actor.法术位??{}))if(/^(?:[三四五六七八九]环|契约法术位（[三四五]环）)$/u.test(ring)&&activePartyActor(state,id)?.法术位?.[ring])
      expenses.set(JSON.stringify([id,"法术位",ring]),pool.剩余);
  }

  const highCastSeen = new Set();
  const distinctProofs = new Set();
  const wowFocuses = new Map();
  const shardExpenses = new Map();
  const raceClaims=new Set(), wowTransformSeen=new Set(), b2Casts=new Map(), invisStarts=new Map();
  for(const event of events){
    if(event.类型!=='消耗资源'||event.资源类型!=='职业资源'||!bg3Race.managed(event.资源)||Object.hasOwn(log.已结算,event.事件))continue;
    const clause=alpha2ExpenseClause(reply,event.依据), caster=activePartyActor(before,event.角色);
    if(caster&&activePartyActor(state,event.角色)&&bg3Race.validExpense(event,caster,clause,reply,Boolean(before.当前遭遇?.战斗中||state.当前遭遇?.战斗中),event.角色))
      if(bg3Race.racialRows(caster).some(r=>!r.wow||r.isSpell&&bg3Race.poolName(r)===event.资源))raceClaims.add(JSON.stringify([event.角色,clause.key]));
  }
  for (const event of events) {
    if (event.类型 !== '消耗资源' || !evidence(event.依据)) continue;
    const oldCaster=activePartyActor(before,event.角色);
    const high=bg3IsHighExpense(event.资源类型,event.资源);
    const proof=JSON.stringify([event.角色,event.依据]);
    const sceneClause=alpha2ExpenseClause(reply,event.依据);
    if(event.资源类型==='法术位'&&sceneClause&&raceClaims.has(JSON.stringify([event.角色,sceneClause.key]))){
      const ordinary=activePartyActor(state,event.角色), name=event.资源;
      if(oldCaster?.法术位?.[name]&&ordinary?.法术位?.[name])expenses.set(JSON.stringify([event.角色,'法术位',name]),expenses.get(JSON.stringify([event.角色,'法术位',name]))??oldCaster.法术位[name].剩余);
      continue;
    }
    const wow=event.资源类型==="法术位"&&alpha2WowRuntimeRow(sceneClause?.body??event.依据);
    const meta=wow?.spell_name_en==="Metamorphosis";
    const materialOK=meta&&!shardExpenses.has(event.角色)&&alpha2R2Shard(oldCaster?.关键物品).length>0&&alpha2R2MetaProof(sceneClause,oldCaster,event);
    const wowResult=wow&&alpha2WowAdmit(wow,oldCaster,event,sceneClause,meta?alpha2R2MetaOwner(oldCaster):r22aOwnedChoiceSpells(oldCaster,bg3R22aRuleIndex).has(wow.spell_name_zh),!oldCaster||!armorTrainingState(oldCaster).untrained.length,materialOK);
    if (high && (highCastSeen.has(proof) || !wow && !bg3ConfirmedHighCast(event,oldCaster,reply,progressionRules.choiceSpells))) continue;
    const pool = oldCaster?.[event.资源类型]?.[event.资源];

    if (!pool || !activePartyActor(state,event.角色)?.[event.资源类型]?.[event.资源]) continue;
    if (bg3Race.managed(event.资源) && (event.资源类型!=='职业资源' || !bg3Race.validExpense(event,oldCaster,sceneClause,reply,Boolean(before.当前遭遇?.战斗中||state.当前遭遇?.战斗中),event.角色))) continue;
    const key = JSON.stringify([event.角色,event.资源类型,event.资源]);
    const balance = expenses.get(key) ?? pool.剩余;
    expenses.set(key,balance);
    const wowTransform=event.资源类型==='职业资源'&&event.资源==='种族·疾步夜行'&&wowIdentity(oldCaster?.种族)?.r.id==='wow_worgen';
    if(wowTransform&&wowTransformSeen.has(event.角色))continue;
    const occurrence=JSON.stringify([key,sceneClause?.key??event.依据]);
    const freeInvis=event.资源类型==='职业资源'&&event.资源===b2Invis.key&&b2Core(oldCaster?.种族)?.sourceBranchId==='sub_dwarf_duergar'&&!before.当前遭遇?.战斗中&&!state.当前遭遇?.战斗中;
    if(distinctProofs.has(occurrence)||wow&&!wowResult.ok||!freeInvis&&event.数量>balance)continue;
    distinctProofs.add(occurrence);
    if(Object.hasOwn(log.已结算,event.事件))continue;
    if(wowTransform)wowTransformSeen.add(event.角色);
    const b2=b2Core(oldCaster?.种族),invis=b2?.sourceBranchId==='sub_dwarf_duergar'&&event.资源===b2Invis.key, b2Cast=b2&&event.资源类型==='职业资源'&&(invis||Object.hasOwn(b2Concentration,event.资源));
    if(b2Cast){b2Casts.set(event.角色,event);if(invis)invisStarts.set(event.角色,sceneClause.key);else invisStarts.delete(event.角色);}
    if(meta)shardExpenses.set(event.角色,1);
    if(wowResult?.focus)wowFocuses.set(event.角色,alpha2WowFocus(wowResult,state));
    if(!freeInvis)expenses.set(key,balance-event.数量);
    if(high) highCastSeen.add(proof);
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

  for(const id of ["主角",...Object.keys(before.同伴档案??{})]){
    const old=activePartyActor(before,id),cur=activePartyActor(state,id);
    if(!old||!cur)continue;
    const spend=shardExpenses.get(id)??0;
    if(spend||JSON.stringify(alpha2R2Shard(old.关键物品))!==JSON.stringify(alpha2R2Shard(cur.关键物品)))
      state=replacePartyActor(state,id,{...cur,关键物品:alpha2R2ShardInventory(old.关键物品,cur.关键物品,spend)});
  }
  for(const [id,focus] of wowFocuses){const actor=activePartyActor(state,id);if(actor&&focus)state=replacePartyActor(state,id,{...actor,专注:focus});}
  for(const [id,event] of b2Casts){const a=activePartyActor(state,id);if(a)state=replacePartyActor(state,id,b2SetFocus(a,event,state.当前遭遇,id));}
  if(wowFocuses.size||b2Casts.size)state=clearLostConcentrationEffects(state);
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
  state=b2RaceEndTurn(state,before,reply,events,invisStarts,closed);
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
  const proficiency = growthProficiency(actor.等级);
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
  const learned = new Set([...(actor.已掌握法术与特性 ?? []),...r22aOwnedChoiceSpells(actor,bg3R22aRuleIndex)]);
  const ring = '一二三四五六七八九';
  const slots = Object.entries(actor.法术位 ?? {}).flatMap(([name,pool]) => {
    const rank = name.match(/^(?:契约法术位（)?([一二三四五六七八九])环[）]?$/u)?.[1];
    return rank && pool.剩余 > 0 ? [ring.indexOf(rank)+1] : [];
  });
  return catalog
    .filter(item => bg3Race.essenceSpell(actor,item) || (wowRacialSpell(actor,item) && slots.some(level=>level>=item.spellLevel)) || (!item.onlyAzeroth && learned.has(item.name) && (item.spellLevel===0 || slots.some(level=>level>=item.spellLevel))) || (bg3HasArcanum(actor,item) && actor.职业资源?.[bg3ArcanumName(item.spellLevel)]?.剩余>0))
    .map(({name}) => name);
}

function choiceSpellIssue(choice, actor, catalog, usable) {
  if (!Array.isArray(actor?.已掌握法术与特性) || choice.kind !== '职业') return '';
  const names = [...new Set(catalog.filter(item => (!item.onlyAzeroth||wowRacialSpell(actor,item)) && choice.body.includes(item.plainName ?? item.name)).map(({name}) => name))];
  const alternatives = names.filter(name => !names.some(other => other !== name && other.includes(name)));
  if (alternatives.length > 1 && /或|以及|并施放|再施放/u.test(choice.body)) return '此项有多个法术。点此填入草稿，再选一个。';
  const [spell] = alternatives;
  if (!spell || !['施放','施展','召唤','使用','用','发动'].some(verb => [spell,catalog.find(item=>item.name===spell)?.plainName].filter(Boolean).some(label=>choice.body.includes(verb+label)||choice.body.includes(verb+'「'+label)))) return '';
  if (!wowRacialSpell(actor,catalog.find(item=>item.name===spell)) && !bg3Race.essenceSpell(actor,catalog.find(item=>item.name===spell)) && !actor.已掌握法术与特性.includes(spell) && !r22aOwnedChoiceSpells(actor,bg3R22aRuleIndex).has(spell) && !bg3HasArcanum(actor,catalog.find(item=>item.name===spell))) return '尚未掌握'+spell+'。';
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

function guardGrowthAward(actor, prior, rules) {
  if (!prior) return actor;
  const known = prior.经验 ?? baseExperience();
  const reported = actor.经验?.当前经验;
  const max = growthLevelLimit(rules);
  const effective = actor.等级 + known.可用升级;
  const next = xpThreshold(effective,rules);
  const following = xpThreshold(effective+1,rules);
  const legacy = rules.xpAwardCaps?.findLast(row => effective >= row.minLevel)?.maxAward ?? 500;
  const scaled = Math.floor(next*45/5000)*50;
  // At most one new pending rank per normal model update; carry legitimate remainder.
  const room = Math.max(0,next + Math.max(0,following-1) - known.当前经验);
  const cap = effective >= max || !next ? 0 : Math.min(room,Math.max(legacy,scaled));
  const awarded = Number.isSafeInteger(reported) ? Math.min(cap, Math.max(0, reported - known.当前经验)) : 0;
  return { ...actor, 经验:{ ...known, 当前经验:known.当前经验 + awarded } };
}
function guardGrowthAwards(state, prior, rules) {
  if (!prior?.主角) return state;
  return { ...state, 主角:guardGrowthAward(state.主角,prior.主角,rules),
    同伴档案:Object.fromEntries(Object.entries(state.同伴档案).map(([name,actor])=>[name,
      partyCanProgress(actor) ? guardGrowthAward(actor,prior.同伴档案?.[name],rules) :
        prior.同伴档案?.[name] ? { ...actor, 经验:prior.同伴档案[name].经验 ?? baseExperience() } : actor])) };
}
function sanitizeNewCompanionGrowth(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const { 生命值,规则生命上限,法术位,职业资源,经验,职业等级,等级,已选专长,已掌握法术与特性,...other }=value;
  const cls = 职业等级 && Object.entries(职业等级).find(([name,career])=>
    name && !blockedKeys.has(name) && career && typeof career==='object');
  return { ...other, 等级:1, ...(cls ? {职业等级:{[cls[0]]:{等级:1,子职:null}}}:{}), 经验:baseExperience() };
}
function growthOpeningBuild(state,prior,message,rules,openingMessage) {
  if (!openingMessage || !prior?.主角 || !rules.openingBuildRules) return state;
  const before=prior.主角;
  const actor=state.主角;
  // Wizard direct writes are authoritative, even when a generated reply contradicts them.
  if (before.等级!==1 || Object.keys(before.职业等级??{}).length || before.规则生命上限) return state;
  const rule=rules.openingBuildRules;
  const choices=[...String(message??'').split('【开场要求】',1)[0].matchAll(/^职业与子职[：:][ \t]*([^\r\n]{1,80})[ \t]*$/gm)];
  if (choices.length!==1) return state;
  const career=choices[0][1].trim();
  const parsed=/^([^（(]+?)(?:[（(]([^）)]+)[）)])?$/u.exec(career);
  const name=parsed?.[1].trim();
  if (!name || !Object.hasOwn(rule.classProgression,name)) return state;
  const suffix=parsed[2]?.trim()??null;
  const recognized=rule.subclassNames?.[name]?.find(s=>s===suffix||s?.split('（')[0]===suffix)??null;
  const classes={[name]:{等级:1,子职:recognized}};
  const scores=Object.fromEntries(Object.entries(actor.六维属性??{}).map(([key,value])=>
    [key,Number.isInteger(value)?Math.min(20,Math.max(1,value)):10]));
  scores.体质??=10;
  const stats=initialCombatStats(name,classes,scores,actor.已选专长??[],[],rule,actor.种族);
  const damage=Math.max(0,(before.生命值?.当前??0)-(actor.生命值?.当前??before.生命值?.当前??0));
  stats.生命值.当前=Math.max(0,stats.生命值.最大-damage);
  stats.生命值.临时=actor.生命值?.临时??0;
  const { 护甲等级,...growthStats }=stats; // Keep equipment/campaign AC ownership in its existing path.
  const openingKnown=[...new Set([...(actor.已掌握法术与特性??[]),...(rule.classProgression[name].freeStartingCantrips??[])])];
  return {...state,主角:withCombatHealth({...actor,...growthStats,已掌握法术与特性:openingKnown,职业等级:classes,职业与子职:careerSummary(classes),等级:1},'生命状态')};
}
function isFreshGrowthOpening(chat) {
  const rows=chat?.slice(1).filter(row=>!row.is_system)??[];
  return rows.length<=2 && rows[0]?.is_user && !rows[1]?.is_user &&
    /^【我的角色与开局】(?:\s|$)/.test(rows[0].mes);
}
const r22aSpecOptions={"5302":{"cls":"圣武士","key":"黑锋符文","labels":["鲜血","冰霜","邪恶"]},"5318":{"cls":"游侠","key":"恶魔猎手","labels":["吞噬","浩劫","复仇"]}};
const r22aSpecRoutes={"圣武士":{"黑锋之誓 · 死亡骑士（D&D×WoW 2026）":[5302,3],"黑锋之誓 · 死亡骑士":[5302,3]},"游侠":{"恶魔猎手（D&D×WoW 2026）":[5318,3],"恶魔猎手":[5318,3]}};
function r22aSpecClass(actor,uid,routes){
  const def=r22aSpecOptions[uid];
  const row=actor?.职业等级?.[def?.cls];
  const options=routes?.[def?.cls];
  if(!row||!options||!Number.isInteger(row.等级)||row.等级<3||typeof row.子职!=='string')return null;
  const names=Object.hasOwn(options,row.子职)?options[row.子职]:[];
  if(names[0]!==uid)return null;
  return row;
}
function r22aRetainSpecState(state,before,routes){
  const same=(actor,old)=>{
    if(!actor)return actor;
    const out={...actor};
    delete out.玩家职业专精;
    const spec=old?.玩家职业专精;
    if(!spec)return out;
    const copy={};
    if(r22aSpecClass(out,5302,routes)){
      if(spec.黑锋符文)copy.黑锋符文=spec.黑锋符文;
      if(Number.isInteger(spec.长休可铭刻日))copy.长休可铭刻日=spec.长休可铭刻日;
    }
    if(r22aSpecClass(out,5318,routes)&&['吞噬','浩劫','复仇'].includes(spec.恶魔猎手))copy.恶魔猎手=spec.恶魔猎手;
    if(Object.keys(copy).length)out.玩家职业专精=copy;
    return out;
  };
  return {...state,主角:same(state.主角,before?.主角),同伴档案:Object.fromEntries(Object.entries(state.同伴档案??{}).map(([k,a])=>[k,same(a,before?.同伴档案?.[k])]))};
}
const alpha2TrapRules={"status":"本卡暂定裁定；不是官方勘误","eyeBeam":{"uid":5318,"baseSlot":2,"extraDicePerSlot":1,"sides":6,"baseDice":3,"damageType":"力场","alternate":"社区抄录字面 above 1，暂不采用","source":"https://dnd2024.wikidot.com/spell:eye-beam"},"miasma":{"uid":5319,"dice":3,"sides":6,"damageType":"毒素","alternate":{"dice":3,"sides":8},"sources":{"community":"https://www.worldanvil.com/w/alveris-enoc-the-traveler/a/ranger3A-trapper---traps-article","crossCheck":"https://www.youtube.com/watch?v=y8vOv1H4Q5E | https://www.dndbeyond.com/posts/2144-get-more-monster-slaying-fun-in-helianas-guide-to"}},"gravityWell":{"uid":5319,"collapse":{"dice":6,"sides":8,"damageType":"力场"},"alternate":{"dice":8,"sides":6},"sources":{"community":"https://www.worldanvil.com/w/alveris-enoc-the-traveler/a/ranger3A-trapper---traps-article","crossCheck":"https://www.youtube.com/watch?v=y8vOv1H4Q5E | https://www.dndbeyond.com/posts/2144-get-more-monster-slaying-fun-in-helianas-guide-to"}},"trapper":{"uid":5319,"knownByLevel":{"1":null,"2":null,"3":null,"4":null,"5":null,"6":null,"7":null,"8":null,"9":null,"10":null,"11":null,"12":null,"13":null,"14":null,"15":null,"16":null,"17":null,"18":null,"19":null,"20":null},"learningLevels":[3,5,9,13,17],"soulbind":{"enabled":false,"reason":"Preserve 原书效果待核","sources":{"community":"https://www.worldanvil.com/w/alveris-enoc-the-traveler/a/ranger3A-trapper---traps-article","crossCheck":"https://www.youtube.com/watch?v=y8vOv1H4Q5E | https://www.dndbeyond.com/posts/2144-get-more-monster-slaying-fun-in-helianas-guide-to"}},"traps":[{"name":"Bear Trap","nameZh":"捕熊夹","level":3,"kind":"physical","slot":null,"costGP":4,"enabled":true,"effect":"豁免失败受到 2d8 点穿刺伤害且速度降至0；受困生物或触及内盟友可用动作进行力量（运动）检定对抗游侠法术豁免DC以挣脱。","save":"敏捷豁免 (DEX Save)；挣脱需动作力量（运动）对抗DC","area":"5尺方格","duration":"直至挣脱"},{"name":"Tanglevine","nameZh":"纠缠藤蔓","level":3,"kind":"magic","slot":1,"costGP":null,"enabled":true,"effect":"触发后在半径20尺区域产生法术《纠缠术》(entangle) 效果，无需专注。","save":"同法术 Entangle（力量豁免，DC=游侠法术DC）","area":"半径20尺（触发体型与≤30尺距离自定，或150尺远程引爆）","duration":"1分钟（无需专注）"},{"name":"Snare Trap","nameZh":"套索陷阱","level":3,"kind":"physical","slot":null,"costGP":2,"enabled":true,"effect":"豁免失败陷入倒地 (Prone) 且速度降至0；可用动作进行力量（运动）检定对抗游侠法术豁免DC以挣脱。","save":"力量豁免 (STR Save)；挣脱需动作力量（运动）对抗DC","area":"5尺方格","duration":"直至挣脱"},{"name":"Solestriker","nameZh":"刺足荆棘","level":3,"kind":"magic","slot":1,"costGP":null,"enabled":true,"effect":"触发后在半径20尺区域产生法术《荆棘丛生》(spike growth) 效果，无需专注。","save":"同法术 Spike Growth（察觉DC=游侠法术DC）","area":"半径20尺","duration":"1分钟（无需专注）"},{"name":"Immolation","nameZh":"焚身爆燃","level":5,"kind":"magic","slot":2,"costGP":null,"enabled":true,"effect":"区域内每个生物须进行敏捷豁免，失败受到 6d6 点火焰伤害，成功减半。","save":"敏捷豁免 (DEX Save)","area":"半径20尺球状区域","duration":"立即 (Instantaneous)"},{"name":"Miasma","nameZh":"瘴气毒云","level":5,"kind":"magic","slot":2,"costGP":null,"enabled":true,"effect":"区域内生物须进行体质豁免，失败受到 3d6 点毒素伤害并陷入中毒状态，且维持专注的体质豁免具有劣势。","save":"体质豁免 (CON Save)","area":"半径20尺球状区域","duration":"1分钟（或被强风吹散）"},{"name":"Soulbind","nameZh":"缚魂封印","level":5,"kind":"magic","slot":2,"costGP":null,"enabled":false,"effect":null,"save":null,"area":null,"duration":null},{"name":"Pit Trap","nameZh":"陷坑陷阱","level":5,"kind":"physical","slot":null,"costGP":2,"enabled":true,"effect":"豁免失败坠坑倒地，若铺设尖刺则额外受 4d8 点穿刺伤害；豁免成功则倒地于邻近格，超出DC 5点及以上则不倒地。","save":"敏捷豁免 (DEX Save)","area":"5尺方格、深7尺（仅限建造处原位部署，不可移动）","duration":"永久地形（触发后1分钟重置）"},{"name":"Bewilderment","nameZh":"惑乱心智","level":9,"kind":"magic","slot":3,"costGP":null,"enabled":true,"effect":"区域内生物须进行感知豁免，失败受到 3d10 点心灵伤害并陷入法术《困惑术》(confusion) 效果，每回合结束可重复感知豁免解除。","save":"感知豁免 (WIS Save，每回合结束重复豁免)","area":"半径20尺球状区域","duration":"1分钟（无需专注）"},{"name":"Net Trap","nameZh":"捕网陷阱","level":9,"kind":"physical","slot":null,"costGP":10,"enabled":true,"effect":"豁免失败陷入束缚 (Restrained) 并被吊升至空中20尺；可用动作进行力量检定挣脱或对捕网（AC 10）造成5点挥砍伤害破网；若捕获巨型 (Huge) 或更大体型生物则捕网断裂。","save":"敏捷豁免 (DEX Save)；挣脱需动作力量检定或对AC10造成5点挥砍伤害","area":"20尺方格（含5尺触发格）","duration":"直至挣脱或破网"},{"name":"Thunder Charge","nameZh":"雷鸣爆破","level":9,"kind":"magic","slot":3,"costGP":null,"enabled":true,"effect":"区域内生物须进行体质豁免，失败受到 8d6 点雷鸣伤害并耳聋1分钟；爆炸巨响在2000尺内可闻。","save":"体质豁免 (CON Save)","area":"半径30尺球状区域","duration":"立即（耳聋持续1分钟）"},{"name":"Catapult Trap","nameZh":"弹射陷阱","level":13,"kind":"physical","slot":null,"costGP":15,"enabled":true,"effect":"豁免失败被抛飞60尺落地倒地并受 6d10 点钝击伤害；豁免成功可消耗反应移出范围；若目标为超巨型 (Gargantuan) 则陷阱损坏。","save":"敏捷豁免 (DEX Save；成功可用反应移出区域)","area":"20尺方格（含5尺触发格；仅限建造处原位部署，不可移动）","duration":"立即 (Instantaneous)"},{"name":"Infection","nameZh":"瘟疫感染","level":13,"kind":"magic","slot":4,"costGP":null,"enabled":true,"effect":"区域内生物须进行体质豁免，失败染上由你选定的一种《疫病术》(contagion) 疾病。","save":"体质豁免 (CON Save)","area":"半径20尺球状区域","duration":"同法术 Contagion"},{"name":"Snapfrost","nameZh":"瞬冻寒爆","level":13,"kind":"magic","slot":4,"costGP":null,"enabled":true,"effect":"区域内生物须进行体质豁免，失败受到 6d6 点寒冷伤害，且直至其下回合开始前速度减半并失去反应；豁免成功受一半伤害。","save":"体质豁免 (CON Save)","area":"半径20尺球状区域","duration":"1分钟（无需专注）"},{"name":"Banisher","nameZh":"放逐力场","level":17,"kind":"magic","slot":5,"costGP":null,"enabled":true,"effect":"区域内生物须进行魅力豁免，失败被放逐至一处无害半位面持续1分钟。","save":"魅力豁免 (CHA Save)","area":"半径10尺球状区域","duration":"1分钟（无需专注）"},{"name":"Gravity Well","nameZh":"重力井","level":17,"kind":"magic","slot":5,"costGP":null,"enabled":true,"effect":"形成半径30尺困难地形直至你下回合结束。触发时区域内生物敏捷豁免失败倒地、体质豁免失败打断专注；生物回合开始时力量豁免失败受 2d8 力场伤害并向中心拉近15尺；你下回合结束时坍缩，区域内生物力量豁免失败倒地、被拉向中心并受 6d8 力场伤害，成功减半。","save":"触发：敏捷豁免+体质豁免；回合开始：力量豁免；终结坍缩：力量豁免","area":"半径30尺圆形区域","duration":"持续至你下回合结束（无需专注）"}]}};
const alpha2TrapAliases=["陷阱大师（Heliana’s）","陷阱大师"];
const alpha2TrapEngine=(()=>{const KEYS=['tiny','small','medium','large','huge','gargantuan'];
const LEVELS=[3,5,9,13,17];
const CHOICES=['Defibrillate','Dissolve','Entomb','Self-Destruct'];
const IN_PLACE=new Set(['Pit Trap','Catapult Trap']);
const MAGIC_KINDS=new Set(['magic','physical']);
const LIVE=new Set(['pending','armed']);
const TRACTS={
  learn:['trap','atLevel'],rest:[],craftPhysical:['trap','instanceId'],craftMagic:['trap','instanceId'],
  closeCraft:[],deploy:['instanceId','radius','sizes'],arm:['instanceId'],conceal:['instanceId'],
  trigger:['instanceId','via'],collapse:['instanceId'],disarm:['instanceId','via'],move:['instanceId'],
  destroy:['instanceId'],salvage:['instanceId'],rearm:['instanceId'],
  selectBooby:['choice'],reactiveBooby:[],burstBooby:[],
};
const own=(o,k)=>Object.hasOwn(o??{},k);
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=(max??Number.MAX_SAFE_INTEGER);
const safeId=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_:.-]{0,95}$/iu.test(s)&&!['__proto__','prototype','constructor'].includes(s);
const finiteFeet=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const stable=o=>Array.isArray(o)?o.map(stable):o&&typeof o==='object'
 ? Object.fromEntries(Object.keys(o).sort().map(k=>[k,stable(o[k])])):o;
const fingerprint=o=>JSON.stringify(stable(o));
function need(ok,why){if(!ok)throw new Error(why);}
function row(spec,name,level){
  const trap=spec.traps.find(t=>t.name===name);
  need(trap?.enabled&&trap.name!=='Soulbind'&&trap.level<=level,'trap locked or unavailable');
  need(MAGIC_KINDS.has(trap.kind),'unrecognized trap kind');
  return trap;
}
function initialTrapperLedger(actorId){
  need(safeId(actorId),'actor ID required');
  return {version:1,actorId,known:{},instances:{},processed:{},usedProofs:{},recoveredMaterialSP:0,
    rest:{sequence:0,batchOpen:false,crafted:0,capacity:0},booby:{choice:null,usedTurns:{},burstUsed:false}};
}

// Verification is supplied by an authoritative adapter (isolated DM confirmation / deterministic host event).
// Do not expose this to arbitrary model edits or interpret event fields as proof of in-world facts.
function applyTrapperEvent({actor,ledger},event,{evidence,verified,identifySubclass}){
  need(actor&&ledger?.version===1&&typeof verified==='function'&&typeof identifySubclass==='function','missing authority adapter');
  need(evidence?.trapper?.uid===5319,'wrong rules source');
  const spec=evidence.trapper;
  need(safeId(event?.id)&&safeId(event?.actorId)&&event.actorId===ledger.actorId,'invalid event or actor');
  need(own(TRACTS,event.type)&&Object.keys(event).every(k=>['id','actorId','type',...TRACTS[event.type]].includes(k)),'unexpected event field');
  const career=actor.职业等级?.游侠;
  const level=career?.等级;
  need(integer(level,3,20)&&identifySubclass(actor)===5319,'wrong class or subclass');
  for(const k of ['instanceId','atLevel'])if(own(event,k))
    need(k==='instanceId'?safeId(event[k]):integer(event[k],3,20),'invalid event argument');
  if(own(event,'trap'))need(typeof event.trap==='string'&&event.trap!=='Soulbind','Soulbind is inert');
  if(own(ledger.processed,event.id)){
    need(ledger.processed[event.id].signature===fingerprint(event),'event ID reused with different arguments');
    return {actor,ledger,receipt:{...ledger.processed[event.id].receipt,replayed:true}};
  }
  const proof=verified(Object.freeze(structuredClone(event)));
  need(proof?.type===event.type && proof.actorId===event.actorId&&safeId(proof.id),'verified action required');
  need(!own(ledger.usedProofs,proof.id),'proof already spent');
  const next=structuredClone(ledger);
  const a=structuredClone(actor);
  const receipt={id:event.id,type:event.type};
  const get=()=>{
    const t=own(next.instances,event.instanceId)?next.instances[event.instanceId]:null;
    need(t&&t.kind===row(spec,t.name,level).kind,'unknown trap instance');
    return t;
  };
  const knownTrap=()=>{
    const t=row(spec,event.trap,level);
    need(own(next.known,t.name),'trap not learned');
    need(safeId(event.instanceId)&&!own(next.instances,event.instanceId),'invalid or reused trap instance');
    return t;
  };
  const destroy=(t,why)=>{t.stage=why;t.hidden=false;receipt.stage=t.stage;};
  const trigger=(t,via,disadvantage=false)=>{
    need(t.stage==='armed','trap not armed');
    if(t.name==='Pit Trap')t.stage='tripped';
    else if(t.name==='Gravity Well')t.stage='gravitation';
    else t.stage='spent';
    t.triggered=true;
    receipt.trigger={targetId:proof.targetId??null,trap:t.name,via,disadvantage,stage:t.stage};
    if(t.name==='Miasma')receipt.trigger.ruling=evidence.miasma;
    // This receipt is a request for narrative/DM resolution, not a damage or saving throw write.
  };
  switch(event.type){
    case 'learn': {
      const t=row(spec,event.trap,level);
      need(LEVELS.includes(event.atLevel)&&spec.learningLevels.includes(event.atLevel)&&event.atLevel>=t.level&&event.atLevel<=level&&
        proof.earnedLevel===event.atLevel&&!own(next.known,t.name),'choice not earned');
      const limit=spec.knownByLevel[event.atLevel];
      if(limit===null)need(proof.dmApprovedUnknownKnownCount===true,'known limit unresolved: explicit DM authorization needed');
      else need(integer(limit,1)&&Object.keys(next.known).length<limit,'known limit reached');
      next.known[t.name]={atLevel:event.atLevel,proofId:proof.id,limitStatus:limit===null?'dm-approved':'verified'};
      receipt.learned=t.name;
      break;
    }
    case 'rest': {
      need(proof.kind==='long'&&proof.completed===true&&integer(proof.restSequence,next.rest.sequence+1),'new completed long rest required');
      const wis=a.六维属性?.感知;
      need(integer(wis,1,30),'verified Wisdom score required');
      for(const t of Object.values(next.instances))if(t.kind==='magic'&&t.stage==='crafted')destroy(t,'expired');
      next.rest={sequence:proof.restSequence,batchOpen:true,crafted:0,capacity:Math.max(1,Math.floor((wis-10)/2))};
      next.booby={choice:null,usedTurns:{},burstUsed:false};
      receipt.rest=next.rest.sequence;
      break;
    }
    case 'craftPhysical': {
      const t=knownTrap();
      need(t.kind==='physical'&&['short','long'].includes(proof.restKind)&&proof.duringRest===true&&proof.elapsedMinutes>=60,'verified resting craft required');
      need(integer(t.costGP,1)&&integer(a.金币,t.costGP),'not enough gold');
      if(IN_PLACE.has(t.name))need(safeId(proof.constructionSpace)&&safeId(proof.site),'construction location required');
      a.金币-=t.costGP;
      next.instances[event.instanceId]={kind:t.kind,name:t.name,stage:'crafted',paidGold:t.costGP,triggered:false,
        ...(IN_PLACE.has(t.name)?{constructionSpace:proof.constructionSpace,site:proof.site}:{})};
      receipt.goldSpent=t.costGP;
      break;
    }
    case 'craftMagic': {
      const t=knownTrap();
      need(t.kind==='magic'&&next.rest.batchOpen&&proof.immediateAfterLongRest===true&&proof.restSequence===next.rest.sequence,'craft batch closed');
      need(next.rest.crafted<next.rest.capacity,'daily magical crafting limit');
      const slot=['','一环','二环','三环','四环','五环'][t.slot];
      const pool=slot&&a.法术位?.[slot];
      need(pool&&integer(pool.剩余,1)&&integer(pool.上限,pool.剩余),'no eligible slot');
      pool.剩余--;
      next.rest.crafted++;
      next.instances[event.instanceId]={kind:t.kind,name:t.name,stage:'crafted',triggered:false,createdAtRest:next.rest.sequence};
      receipt.slotSpent=slot;
      break;
    }
    case 'closeCraft':
      need(next.rest.batchOpen&&proof.restSequence===next.rest.sequence,'craft batch already closed');
      next.rest.batchOpen=false;
      break;
    case 'deploy': {
      const t=get();
      need(t.stage==='crafted'&&proof.action==='action'&&finiteFeet(proof.distanceFeet)&&proof.distanceFeet<=30&&proof.unoccupied===true&&
        safeId(proof.site)&&safeId(proof.spaceId)&&integer(proof.ownerTurn,0),'verified open ground within range required');
      if(IN_PLACE.has(t.name))need(t.constructionSpace===proof.spaceId&&t.site===proof.site,'immovable trap');
      if(t.kind==='magic'){
        need(finiteFeet(event.radius)&&event.radius<=30&&Array.isArray(event.sizes)&&event.sizes.length<=6&&
          new Set(event.sizes).size===event.sizes.length&&event.sizes.every(x=>KEYS.includes(x)),'invalid magical trigger filter');
        for(const [id,x] of Object.entries(next.instances)){
          if(id===event.instanceId||x.kind!=='magic'||x.site!==proof.site||!LIVE.has(x.stage)&&x.stage!=='gravitation')continue;
          need(own(proof.distances??{},id)&&finiteFeet(proof.distances[id]),'verified center distance required');
          const distance=proof.distances[id];
          need(distance>40||distance===40&&proof.dmAllowsAtExactly40===true,'magical trap spacing');
        }
        t.filter={radius:event.radius,sizes:[...event.sizes]};
      }else need(!own(event,'radius')&&!own(event,'sizes'),'physical traps do not get magical filters');
      Object.assign(t,{site:proof.site,spaceId:proof.spaceId,stage:'pending',armedAfterOwnerTurn:proof.ownerTurn});
      next.rest.batchOpen=false;
      receipt.stage='pending';
      break;
    }
    case 'arm': {
      const t=get();
      need(t.stage==='pending'&&proof.ownerTurnStarted===true&&integer(proof.ownerTurn,t.armedAfterOwnerTurn+1),'wait for next owner turn');
      t.stage='armed';
      receipt.stage=t.stage;
      break;
    }
    case 'conceal': {
      const t=get();
      need(LIVE.has(t.stage)&&proof.elapsedMinutes>=1,'verified concealment time required');
      t.hidden=true;
      break;
    }
    case 'trigger': {
      const t=get();
      const via=event.via;
      if(via==='remote'){
        need(t.kind==='magic'&&['bonus','reaction'].includes(proof.action)&&finiteFeet(proof.distanceFeet)&&proof.distanceFeet<=150,'invalid remote trigger');
      }else if(via==='creature'){
        need(proof.triggerMatched===true&&safeId(proof.targetId),'trigger conditions not met');
        if(t.kind==='magic')need(t.filter.sizes.includes(proof.size)&&finiteFeet(proof.targetDistanceFeet)&&proof.targetDistanceFeet<=t.filter.radius,'outside magical filter');
      }else throw new Error('unknown trigger method');
      trigger(t,via);
      break;
    }
    case 'collapse': {
      const t=get();
      need(t.name==='Gravity Well'&&t.stage==='gravitation'&&proof.expiredAtOwnerNextTurnEnd===true,'gravity collapse timing not met');
      destroy(t,'spent');
      receipt.trigger={trap:t.name,via:'collapse',ruling:evidence.gravityWell.collapse};
      break;
    }
    case 'disarm': {
      const t=get();
      need(LIVE.has(t.stage)&&proof.action==='action','cannot disarm');
      if(event.via==='owner-remote'){
        need(t.kind==='magic'&&finiteFeet(proof.distanceFeet)&&proof.distanceFeet<=150,'invalid remote disarm');
        destroy(t,'disarmed');
      }else if(event.via==='check'){
        need(proof.inReach===true&&proof.toolOrSkill===(t.kind==='magic'?'casting-arcana':'dex-thieves-tools')&&
          typeof proof.succeeded==='boolean','appropriate checked disarm required');
        if(proof.succeeded) destroy(t,'disarmed');
        else {
          need(t.stage==='armed'||proof.pendingFailureTriggers===true,'pending trap outcome requires explicit fact');
          if(t.stage==='pending')t.stage='armed';
          trigger(t,'failed-disarm',true);
        }
      }else throw new Error('unknown disarm method');
      break;
    }
    case 'move': {
      const t=get();
      need(!IN_PLACE.has(t.name)&&proof.moved===true&&t.stage==='armed','armed movable trap required');
      trigger(t,'moved');
      break;
    }
    case 'destroy': {
      const t=get();
      need(['crafted','pending','armed','tripped','disarmed'].includes(t.stage)&&proof.destroyed===true,'verified destruction required');
      destroy(t,'destroyed');
      break;
    }
    case 'salvage': {
      const t=get();
      need(t.kind==='physical'&&!t.triggered&&['crafted','disarmed'].includes(t.stage)&&proof.elapsedMinutes>=10,'verified salvage only for unused physical trap');
      need(integer(t.paidGold,1)&&integer(next.recoveredMaterialSP,0),'materials ledger invalid');
      // Silver penny valuation, not minted coin: 15 gp recovers 75 sp value of materials.
      next.recoveredMaterialSP+=t.paidGold*5;
      receipt.materialValueSP=t.paidGold*5;
      destroy(t,'salvaged');
      break;
    }
    case 'rearm': {
      const t=get();
      need(t.name==='Pit Trap'&&t.stage==='tripped'&&proof.elapsedMinutes>=1&&proof.spaceId===t.constructionSpace,'pit can only reset at original position');
      t.stage='armed';
      receipt.stage=t.stage;
      break;
    }
    case 'selectBooby':
      need(level>=15&&CHOICES.includes(event.choice)&&next.rest.sequence>0&&next.booby.choice===null&&
        proof.immediateAfterLongRest===true&&proof.restSequence===next.rest.sequence,'invalid Booby Trap assignment');
      next.booby.choice=event.choice;
      break;
    case 'reactiveBooby':
      need(level>=15&&next.booby.choice&&proof.hitByMelee===true&&safeId(proof.turnId)&&!own(next.booby.usedTurns,proof.turnId),'once per turn after melee hit');
      next.booby.usedTurns[proof.turnId]=true;
      receipt.booby={choice:next.booby.choice,stage:'passive'};
      break;
    case 'burstBooby':
      need(level>=15&&next.booby.choice&&!next.booby.burstUsed&&proof.droppedToZero===true&&proof.instantDeath!==true&&a.生命值?.当前===0,'once per rest on verified drop to zero, not instant death');
      next.booby.burstUsed=true;
      receipt.booby={choice:next.booby.choice,stage:'burst'};
      break;
  }
  next.processed[event.id]={signature:fingerprint(event),receipt:structuredClone(receipt)};
  next.usedProofs[proof.id]=true;
  return {actor:a,ledger:next,receipt};
}


return {initialTrapperLedger,applyTrapperEvent};})();

const alpha2TrapActions={
 learn:['学习陷阱'],craftPhysical:['制作物理陷阱'],craftMagic:['制作魔法陷阱'],deploy:['部署'],
 arm:['进入待发'],conceal:['隐蔽'],trigger:['触发'],collapse:['重力井坍缩'],disarm:['拆除'],
 move:['移动已布陷阱'],destroy:['销毁'],salvage:['回收材料'],rearm:['重新布设'],
 selectBooby:['选择诡雷'],reactiveBooby:['登记诡雷被动'],burstBooby:['登记归零冲击'],closeCraft:['结束长休制作窗口']
};
function alpha2TrapSubclass(actor){
  const r=actor?.职业等级?.游侠;
  return r?.等级>=3&&alpha2TrapAliases.includes(r.子职)?5319:null;
}
function alpha2TrapSite(state){
  const scene=[state?.世界与场景?.章节,state?.世界与场景?.当前区域,state?.世界与场景?.当前地点];
  if(!scene[2])throw new Error('当前地点未确认。');
  const key=JSON.stringify(scene);
  let a=2166136261,b=5381;
  for(const x of key){const i=x.codePointAt(0);a=Math.imul(a^i,16777619);b=Math.imul(b,33)^i;}
  return 's-'+(a>>>0).toString(16)+'-'+(b>>>0).toString(16);
}
function alpha2TrapCapture(state){
 const t=state?.陷阱大师账本?.ledger;
 return JSON.stringify([state?.主角?.姓名,state?.主角?.职业等级?.游侠?.等级,state?.主角?.职业等级?.游侠?.子职,
  state?.世界与场景?.经过天数,state?.世界与场景?.当前地点,state?.当前遭遇?.回合数,
  state?.当前遭遇?.战斗中,Object.keys(t?.processed??{}).length]);
}
function alpha2TrapApply(state,event,attestation,capture){
  const actor=state?.主角;
  if(alpha2TrapSubclass(actor)!==5319)throw new Error('只有达到 3 级的陷阱大师可使用账本。');
  const old=state.陷阱大师账本;
  if(capture!==alpha2TrapCapture(state)&&!Object.hasOwn(old?.ledger?.processed??{},event?.id))
    throw new Error('楼层状态已经变化，请刷新后重选。');
  if(!attestation?.confirmed)throw new Error('尚未确认事实；未扣除资源。');
  const slot=old??{ledger:alpha2TrapEngine.initialTrapperLedger('player'),last:null,restSite:null};
  const site=alpha2TrapSite(state);
  const grounds=slot.ledger.instances[event.instanceId];
  const trapRule=alpha2TrapRules.trapper.traps.find(t=>t.name===(grounds?.name??event.trap));
  if(trapRule?.level>actor.职业等级.游侠.等级&&["learn","craftPhysical","craftMagic","deploy","arm","conceal","rearm","collapse"].includes(event.type))
    throw new Error("当前游侠等级不足，已布陷阱及材料仍保留。");
  if(['arm','conceal','trigger','collapse','disarm','move','destroy','salvage','rearm'].includes(event.type)&&grounds?.site&&grounds.site!==site)
    throw new Error('此陷阱在别处，须先实际回到该地。');
  if(event.type==='rest'&&attestation.hostLong!==true)throw new Error('只能从营地的实际长休记录。');
  if(['craftMagic','selectBooby'].includes(event.type)&&slot.restSite!==site)
    throw new Error('仅可在实际长休地点的制作窗口操作。');
  const proof={...attestation.proof,id:'p-'+event.id,type:event.type,actorId:'player',site};
  const result=alpha2TrapEngine.applyTrapperEvent({actor,ledger:slot.ledger},
    {...event,actorId:'player'},{evidence:alpha2TrapRules,identifySubclass:alpha2TrapSubclass,
    verified:()=>proof});
  if(result.receipt.replayed)return state;
  const last={...result.receipt,label:alpha2TrapActions[event.type]?.[0]??'长休',
    instanceId:event.instanceId??null,name:event.trap??grounds?.name??null};
  return {...state,主角:result.actor,陷阱大师账本:{ledger:result.ledger,last,restSite:event.type==='rest'?site:slot.restSite}};
}
function alpha2TrapperRest(state) {
  if(alpha2TrapSubclass(state?.主角)!==5319)return state;
  const sequence=state?.世界与场景?.经过天数;
  const id='rest-'+sequence;
  return alpha2TrapApply(state,{id,type:'rest'},
    {confirmed:true,hostLong:true,proof:{kind:'long',completed:true,restSequence:sequence}},alpha2TrapCapture(state));
}
function alpha2TrapRetain(state,before) {
  const next={...state};
  delete next.陷阱大师账本;
  if(before?.陷阱大师账本){
    const old=before.陷阱大师账本;
    if(old.ledger.rest.batchOpen){
      let same=false;
      try{same=alpha2TrapSubclass(next.主角)===5319&&alpha2TrapSubclass(before?.主角)===5319&&
        next.主角?.职业等级?.游侠?.等级===before.主角?.职业等级?.游侠?.等级&&
        old.restSite===alpha2TrapSite(next)&&before.世界与场景?.经过天数===next.世界与场景?.经过天数&&
        !next.当前遭遇?.战斗中;}catch{}
      next.陷阱大师账本=same?old:{...old,ledger:{...old.ledger,rest:{...old.ledger.rest,batchOpen:false}}};
    }else next.陷阱大师账本=old;
  }
  return next;
}
function alpha2TrapperProjection(state){
  if(alpha2TrapSubclass(state?.主角)!==5319)return '';
  const t=state?.陷阱大师账本;
  if(!t)return '';
  const alias=new Map(alpha2TrapRules.trapper.traps.filter(x=>x.enabled).map(x=>[x.name,x]));
  let site;
  try{site=alpha2TrapSite(state);}catch{}
  const rank=state.主角.职业等级.游侠.等级;
  const known=Object.keys(t.ledger.known).map(k=>alias.get(k)).filter(r=>r?.level<=rank).map(r=>r.nameZh);
  const onSite=Object.values(t.ledger.instances).filter(x=>x.site===site&&['pending','armed','gravitation','tripped'].includes(x.stage));
  const last=t.last;
  const stage={pending:'待发前',armed:'已待发',gravitation:'重力持续',tripped:'触发后可重置',crafted:'已制作',spent:'耗用',disarmed:'已拆除',salvaged:'已回收'};
  const current=last?.name?alias.get(last.name):null;
  const trigger=last?.trigger&&current ? '最近确认的触发：'+current.nameZh+'。'+
    (last.trigger.via==='collapse'?'仅终结：6d8 力场；按已验证豁免裁定。':current.name==='Gravity Well'?'启动阶段仅按原触发条款，不得提前使用终结伤害。':current.effect)+
    ' 这是已登记的触发，不是已判中或已扣血；只按当前剧情与掷骰处理，不得自行重复触发。' : '';
  return ['【陷阱大师账本】已学：'+(known.join('、')||'无')+'；当前地点：'+
    (onSite.map(x=>alias.get(x.name)?.nameZh+'（'+stage[x.stage]+'）').join('、')||'无')+'。',
    last?.label?'最近登记：'+last.label+'。':'',trigger,
    '账本由终端操作，正文不得自行改写账本、补记已学或重复扣材料及法术位。'].filter(Boolean).join('\n');
}



function bg3RetainProvenance(state,before,isOpening) {
 const actor=(current,prior)=>{
  if(!current)return current;
  const trusted=prior?.能力来源??(isOpening?current.能力来源:undefined);
  if(trusted){if(current.能力来源===trusted)return current;return {...current,能力来源:trusted};}
  if(!Object.hasOwn(current,'能力来源'))return current;
  const clean={...current};delete clean.能力来源;return clean;
 };
 return {...state,主角:actor(state.主角,before?.主角),同伴档案:Object.fromEntries(
  Object.entries(state.同伴档案??{}).map(([key,value])=>[key,actor(value,before?.同伴档案?.[key])]))};
}
function bg3StripProvenanceFromNewActor(command){
 let body;try{body=JSON.parse(command.args.at(-1));}catch{return;}
 if(!body||typeof body!=='object'||!Object.hasOwn(body,'能力来源'))return;
 delete body.能力来源;command.args[command.args.length-1]=JSON.stringify(body);
}

const bg3Withers = (function makeWithersFinal(cost=100){
 const field='守墓人服务';
 const get=s=>{
  const old=s?.[field];
  return {resident:old?.resident===true,sequence:old?.sequence??0,active:old?.active??null,last:old?.last??null};
 };
 const targets=s=>[
  ...(s?.主角?[{id:'player',name:s.主角.姓名??'主角',actor:s.主角}]:[]),
  ...Object.entries(s?.同伴档案??{}).filter(([,actor])=>actor&&typeof actor==='object')
     .map(([name,actor])=>({id:'companion:'+name,name:actor.姓名??name,actor})),
 ];
 const battle=s=>s?.当前遭遇?.战斗中===true;
 const reason=s=>!get(s).resident?'守墓人尚未入驻营地。':battle(s)?'战斗中不能更换职业。':'';
 function status(s){
  const x=get(s),r=reason(s);
  return {visible:x.resident,available:!r,reason:r,cost,coins:s?.主角?.金币??0,targets:targets(s),transaction:x.active};
 }
 const validPosition=c=>Number.isSafeInteger(c.messageId)&&c.messageId>=0&&Number.isSafeInteger(c.swipeId)&&c.swipeId>=0;
 const validBuild=a=>{
  const rows=Object.values(a?.职业等级??{});
  return Number.isSafeInteger(a?.等级)&&a.等级>=1&&a.等级<=20&&rows.length>0&&
    rows.every(r=>Number.isSafeInteger(r?.等级)&&r.等级>=1&&r.等级<=20)&&rows.reduce((sum,r)=>sum+r.等级,0)===a.等级;
 };
 const trapRank=a=>{
  const r=a?.职业等级?.游侠;
  return r?.等级>=3&&['陷阱大师（Heliana’s）','陷阱大师'].includes(r.子职)?r.等级:null;
 };
 function transition(s,e,c={}){
  const x=get(s);
  if(!s?.主角||!e||!['begin','cancel','commit'].includes(e.type)||!validPosition(c))throw Error('无效的操作或楼层。');
  if(e.type!=='begin'&&x.last?.id===e.id&&x.last?.type===e.type)return s;
  if(e.type==='begin'){
   const r=reason(s);if(r)throw Error(r);
   if(!targets(s).some(t=>t.id===e.targetId))throw Error('构筑对象不存在。');
   if(x.active&&x.active.messageId===c.messageId&&x.active.swipeId===c.swipeId&&x.active.targetId===e.targetId)return s;
   const sequence=x.sequence+1;
   return {...s,[field]:{...x,sequence,active:{id:[c.messageId,c.swipeId,sequence].join(':'),messageId:c.messageId,swipeId:c.swipeId,targetId:e.targetId,cost}}};
  }
  const t=x.active;
  if(!t||t.id!==e.id||c.messageId!==t.messageId||c.swipeId!==t.swipeId)throw Error('此构筑不属于当前楼层或已结束。');
  const next={...x,active:null,last:{id:t.id,type:e.type,targetId:t.targetId}};
  if(e.type==='cancel')return {...s,[field]:next};
  const r=reason(s);if(r)throw Error(r);
  if(!Number.isSafeInteger(s.主角.金币)||s.主角.金币<cost)throw Error('金币不足，需要 '+cost+' 金币。');
  const before=targets(s).find(row=>row.id===t.targetId)?.actor;
  if(!before||typeof c.rebuild!=='function')throw Error('构筑对象不可读取。');
  const actor=c.rebuild({actor:structuredClone(before),actorId:t.targetId,draft:e.draft});
  if(!validBuild(actor)||actor.等级!==before.等级||JSON.stringify(actor.经验??null)!==JSON.stringify(before.经验??null))throw Error('新构筑未通过等级或经验校验。');
  if(t.targetId==='player'){
   const result={...s,主角:{...actor,金币:s.主角.金币-cost},[field]:next};
   const traps=s.陷阱大师账本;
   if(traps?.ledger?.rest?.batchOpen&&trapRank(before)!==trapRank(actor))result.陷阱大师账本={
    ...traps,ledger:{...traps.ledger,rest:{...traps.ledger.rest,batchOpen:false}}};
   return result;
  }
  const name=t.targetId.slice('companion:'.length);
  return {...s,主角:{...s.主角,金币:s.主角.金币-cost},同伴档案:{...s.同伴档案,[name]:actor},[field]:next};
 }
 const campLabel=n=>/^(?:营地|荒野营地|河边营地|林地营地|幽暗地域营地|山地隘口安全营地|暗影诅咒之地营地|终焉光芒旅店营地|博德之门营地)(?:[·・—].{1,24})?$/u.test((n??'').trim());
 const camp=s=>campLabel(s?.世界与场景?.当前地点 || s?.世界与场景?.当前区域);
 function campaignMilestone(s,{campRest=false}={}){
  const scene=s?.世界与场景??{};
  if(['第二幕','第三幕'].includes(scene.章节))return true;
  if(scene.章节!=='第一幕')return false;
  const label=scene.当前地点??'';
  const established=new Set(['地精营地','荒野·地精营地','地精营地外院','破碎圣所','幽暗地域','山地隘口','复仇之炉']);
  const visited=Object.values(s?.旅途地图?.地点??{}).some(v=>v?.状态==='到访'&&established.has(v.名称));
  const cryptDone=Object.entries(s?.任务与剧情标记?.活跃任务??{}).some(([name,q])=>/^(?:探索遗迹|探索废墟|阴暗墓穴)$/u.test(name)&&q?.状态==='已完成');
  return established.has(label)||visited||((campRest||camp(s))&&cryptDone)||(campRest&&Number(s?.主角?.等级)>=3);
 }
 const unquoted=reply=>String(reply??'').replace(/“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*"|<[^>]*>/gu,'');
 const factual=reply=>unquoted(reply).split(/[。！？；\n]/u).filter(v=>!/(未曾|尚未|从未|并未|没有|还未|还没|未能|未到|不会|不曾|不在|不去|不是|无法|可能|如果|听说|据说|打算|将会|梦见|想象|似乎|传闻|试图)/u.test(v));
 function campArrival(s,reply){
  return camp(s)&&factual(reply).some(v=>/(?:守墓人|Withers).{0,24}(?:(?:走进|踏入|出现在|现身于|抵达|留在|住在)(?:了)?(?:你们的|此处的|附近的)?(?:荒野)?营地|(?:在)?营火旁(?:站定|等候|现身))/iu.test(v));
 }
 function registerRest(s){
  const x=get(s);return x.resident||!campaignMilestone(s,{campRest:true})?s:{...s,[field]:{...x,resident:true}};
 }
 function observe(s,b,prompt,reply){
  const x=get(b);
  const resident=x.resident||campaignMilestone(s)||campArrival(s,reply);
  const next={...x,resident,active:null,last:x.active?{id:x.active.id,type:'cancel',targetId:x.active.targetId}:x.last};
  // This is a payment boundary, not an invitation gate: dialogue never commits a build.
  const topic=[prompt,reply].map(x=>String(x??'')).join('\n');
  if(/守墓人|Withers/iu.test(topic)&&/更改职业|更换职业|改变职业|洗点|重塑职业|重新训练/u.test(topic)&&
     Number.isSafeInteger(b?.主角?.金币)&&s?.主角?.金币===b.主角.金币-cost)
    s={...s,主角:{...s.主角,金币:b.主角.金币}};
  if(!resident&&!b?.[field]){const n={...s};delete n[field];return n;}
  return {...s,[field]:next};
 }
 function projection(s){
  if(!get(s).resident)return '';
  return '守墓人已入驻营地。只有玩家提交洗点工坊才写入职业构筑、结算 '+cost+' 金币；正文不代为扣费或改职业。';
 }
 return {status,targets,transition,observe,projection,registerRest};
})();
const bg3ApprovalFinal=(function makeApprovalEngine(records){
 const allowed=new Map(records.filter(r=>Number.isInteger(r.delta)).map(r=>[r.id,r]));
 const actorRe=/主角|队伍|小队|我们|你(?:们)?/u;
 const unreal=/(?:如果|假如|听说|据说|传闻|想象|打算|试图|尚未|并未|未能|没有成功|没有(?:说服|劝服|放走|放开|邀请|接纳|揭穿|揭露|鼓励|允许|同意|递给|赠给|击杀|杀死)|未(?:说服|劝服|放走|放开|邀请|接纳|揭穿|揭露|鼓励|允许|同意|赠给|击杀|杀死)|拒绝(?:放走|放开|赠给|答应|加入)|不曾|险些|本可以|是否|或许|可能)/u;
 const getFacts=(raw)=>String(raw??'').replace(/<think(?:ing)?\b[^>]*>[\s\S]*?<\/think(?:ing)?>/giu,' ').replace(/```[\s\S]*?```|“[^”]*”|「[^」]*」|『[^』]*』|"[^"\n]*"/gu,' ').split(/[。！？；!?;\n]+/u).map(x=>x.normalize('NFC').trim()).filter(x=>x&&!unreal.test(x));
 const fit=(r,scene)=>r.chapter===scene?.章节&&[scene?.当前地点,scene?.当前区域].some(v=>new RegExp(r.site,'u').test(v??''));
 const inScope=(r,prev)=>fit(r,prev?.世界与场景);
 const known=(a)=>Boolean(a)&&['在队','营地'].includes(a.位置)&&!['死亡','阵亡','昏迷','倒地','失去意识'].includes(a.状态)&&a.生命值?.当前!==0;
 const campSite=(scene)=>/^(?:营地|荒野营地|河边营地|林地营地|幽暗地域营地|山地隘口安全营地|暗影诅咒之地营地|终焉光芒旅店营地|博德之门营地|提夫林庆功宴|地精庆功宴)(?:[·・—].{1,24})?$/u.test((scene?.当前地点||scene?.当前区域||'').trim());
 const canWitness=(r,p,scene)=>known(p)&&(p.位置==='在队'||p.位置==='营地'&&(r.campWitness||r.site.includes('营地'))&&campSite(scene));
 function arabellaBehaviors(line, context=line) {
 if(!/阿拉贝拉/u.test(context))return [];
 const parent=/父母|双亲|爹娘/u;
 const disclosed=/(?:父母|双亲|爹娘).{0,18}(?:遗体|尸体|已经(?:遇害|死亡|死了)|已死|身亡)|(?:遗体|尸体|发现.{0,5}(?:死亡|身亡)).{0,15}(?:父母|双亲|爹娘)/u;
 const actions=[];
 const clauses=line.replace(/([，,])(?=\s*(?:并|然后|随后|接着|承诺|答应|同意|邀请|劝她|接纳她))/gu,'、').split(/[，,。；;]/u);
 for(const clause of clauses){
  if(!/^(?:(?:随后|接着|然后|同时|后来|于是|最后)\s*)?(?:你们?|队伍|小队|主角|玩家|我们)/u.test(clause.trim())&&!/阿拉贝拉.{0,4}接受.{0,9}(?:你们?|队伍|小队|主角|玩家|我们).{0,5}邀请/u.test(clause))continue;
  if(!/已经找到|遗体|尸体|拒绝|不答应|未答应/u.test(clause)&&/(?:答应|同意|承诺).{0,22}(?:寻找|找寻|搜寻|找)/u.test(clause)&&parent.test(clause)&&!disclosed.test(context))actions.push('寻亲');
  if(!/拒绝|不邀|没邀|未邀|未能/u.test(clause)&&/(?:邀请|邀她|接纳|劝|接受.{0,12}邀请|提供).{0,26}(?:营地|避难|留宿|收留)/u.test(clause)&&/营地/u.test(clause)&&
     (/(?:邀请|接纳|劝).{0,7}(?:阿拉贝拉|她)|阿拉贝拉.{0,8}接受|^(?:随后)?(?:你们?|队伍|小队|主角).{0,16}(?:邀她|收留她)/u.test(clause)||/阿拉贝拉.{0,12}(?:避难|暂住|留宿)/u.test(context))){
   if(!disclosed.test(context)||/(?:接受|答应了邀请|同意|跟随|随队|愿意|成功劝|进入|来到|抵达|留在)/u.test(line))actions.push('入营');
  }
 }
 return [...new Set(actions)];
}
 function encouragement(line,pc) {
 return line.split(/[，,；;]/u).some(c=>{
   if(/未|不|没|拒绝|阻止|反对|劝阻|收回|作罢|犹豫|暗示|仿佛/u.test(c))return false;
   const at=c.search(/(?:鼓励|劝说|支持|催促|示意|敦促).{0,14}影心.{0,15}(?:刺死|杀死|亲手杀|击杀).{0,8}(?:艾琳(?:女士)?|暗夜之歌)/u);
   const actor=c.slice(0,at).trim();
   return at>=0&&(/^(?:(?:随后|于是|当即|最终|接着|方才|此刻)\s*)?(?:你们?|队伍|小队|主角|玩家|我们)(?:当场|主动|明确|公开|坚定地|亲自|仍然|决定|再次|也|却|随即|\s){0,4}$/u.test(actor)||typeof pc==='string'&&pc.length>1&&actor===pc);
 });
}
 const arKey=(action,n)=>"APP-A2-04:"+action+":"+n;
 const received=(r,receipts)=>Object.hasOwn(receipts,r.id)||Boolean(r.group)&&Object.keys(receipts).some(id=>allowed.get(id)?.group===r.group);
 // Same-turn recruitment applies only to the specific documented invitation event, not to older events witnessed before joining.
 const invited=(r,n,old,next,line)=>r.id==='APP-A1-24'&&n==='影心'&&(!old||old.位置==='未招募'&&!['死亡','阵亡'].includes(old.状态))&&known(next)&&next.位置==='在队'&&/(?:影心.{0,12}(?:接受邀请|答应|加入|成为.{0,8}同伴)|成为.{0,8}同伴.{0,10}影心)/u.test(line);

 function apply(state,prev,events,raw,{failed=false}={}){
   if(!prev||!['第一幕','第二幕'].includes(prev.世界与场景?.章节))return state;
   const saved=prev.同伴好感收据??{},receipts={...saved},crew={...(state.同伴档案??{})},old=prev.同伴档案??{};
   for(const [n,v] of Object.entries(crew))if(Number.isInteger(old[n]?.态度值))crew[n]={...v,态度值:old[n].态度值};
   const facts=getFacts(raw),pairs=[];
   if(!failed)for(const e of events??[]){
     if(e?.类型!=='同伴好感' || !allowed.has(e.事项)||typeof e.依据!=='string')continue;
     const r=allowed.get(e.事项),v=e.依据.trim().normalize('NFC').replace(/[。！？；!?;]+$/u,'');
     if(v.length<9||v.length>155||!inScope(r,prev)||Object.hasOwn(receipts,r.id))continue;
     const f=facts.find(line=>line.includes(v)&&(r.id==='APP-A2-04'?arabellaBehaviors(v,line).length>0:r.proof.every(p=>new RegExp(p,'u').test(v)))&&(actorRe.test(line)||String(prev.主角?.姓名??'').length>1&&line.includes(prev.主角.姓名)));
     if(!f||(r.id==='APP-A1-01'&&/(?:恐吓|威胁|威吓|胁迫)/u.test(f)))continue;
     // Late Shadowheart results follow the already-validated story write, not a second source of truth.
     if(r.group==='艾琳抉择'){
       const flags=state?.任务与剧情标记?.关键抉择??{};
       if(flags['第二幕·艾琳命运']!==(r.id==='APP-A2-10'?'获释':'被杀'))continue;
       if(r.id==='APP-A2-12'&&(!isShadowfellExact(prev.世界与场景?.当前地点)||prev.任务与剧情标记?.关键抉择?.['第二幕·艾琳命运']==='被杀'||flags['第二幕·艾琳致死者']!=='同伴影心'||!encouragement(v,prev.主角?.姓名)||!encouragement(f,prev.主角?.姓名)||prev.同伴档案?.影心?.位置!=='在队'))continue;
     }
     const list=r.actors.filter(n=>known(crew[n])&&Number.isSafeInteger(crew[n].态度值)&&(
       canWitness(r,old[n],prev.世界与场景)&&(old[n].位置==='在队'||f.includes(n))||
       invited(r,n,old[n],crew[n],f)));
     if(r.id==='APP-A2-04'){
       for(const a of arabellaBehaviors(v,f).filter(a=>arabellaBehaviors(f).includes(a)))for(const n of list){const k=arKey(a,n);if(!receipts[k]){crew[n]={...crew[n],态度值:Math.max(-100,Math.min(100,crew[n].态度值+1))};receipts[k]=true;}}
       continue;
     }
     if(list.length)pairs.push([r,list]);
   }
   const conflict=new Set();
   for(const [r] of pairs)if(r.group&&pairs.some(([another])=>another.group===r.group&&another.id!==r.id))conflict.add(r.group);
   for(const [r,list] of pairs){
     if(Object.hasOwn(receipts,r.id)||r.group&&(conflict.has(r.group)||Object.keys(receipts).some(id=>allowed.get(id)?.group===r.group)))continue;
     for(const n of list)crew[n]={...crew[n],态度值:Math.max(-100,Math.min(100,crew[n].态度值+r.delta))};
     receipts[r.id]=true;
   }
   if(!Object.keys(receipts).length){const actual={...state,同伴档案:crew};delete actual.同伴好感收据;return actual;}
   return {...state,同伴档案:crew,同伴好感收据:receipts};
 }
 function prompt(state,input){
   const crew=state?.同伴档案??{},scene=state?.世界与场景;
   const choices=[...allowed.values()].filter(r=>fit(r,scene)&&!received(r,state.同伴好感收据??{})&&
     r.actors.some(n=>r.id==='APP-A2-04'&&['寻亲','入营'].every(a=>state.同伴好感收据?.[arKey(a,n)])?false:canWitness(r,crew[n],scene)||
       r.id==='APP-A1-24'&&(!crew[n]||crew[n].位置==='未招募'&&!['死亡','阵亡'].includes(crew[n].状态)))&&
     r.proof.some(p=>new RegExp(p,'u').test(input??'')));
   if(!choices.length)return '';
   return '【同伴好感】只在正文旁白证实玩家已完成相应行动、同伴在场目击后（招募事件须对方实际接受并加入），在 /冒险事件 附 {类型:"同伴好感",事项:"事件ID",依据:"正文连续事实原句"}。不报告重复事件、不直接改态度值；个人任务和关系仍走各自规则。'+choices.map(r=>r.id+' '+r.action+(r.id==='APP-A2-04'?'；寻亲承诺和邀请入营各报实际发生的旁白。已知父母死亡时只报成功接纳入营':'')).join('；');
 }
 return {apply,prompt};
})([{"id":"APP-A1-01","chapter":"第一幕","area":"翠绿林地","task":"拯救阿拉贝拉","action":"非威吓方式成功说服卡哈放走阿拉贝拉","actors":["影心"],"source":"https://bg3.wiki/wiki/Shadowheart/Approval","catalogValue":"+5","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与放任毒蛇咬死互斥"},"delta":5,"site":"林地","proof":["卡哈","阿拉贝拉","说服|劝服|答应","放走|放开|让.{0,4}离开"],"group":"阿拉贝拉命运","campWitness":false},{"id":"APP-A1-02","chapter":"第一幕","area":"翠绿林地","task":"拯救阿拉贝拉","action":"挺身而出保护阿拉贝拉免受卡哈毒蛇伤害","actors":["盖尔"],"source":"BG3正式版第一章","catalogValue":"待核（原作明确赞同）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与放任致死互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-03","chapter":"第一幕","area":"翠绿林地","task":"拯救阿拉贝拉","action":"挺身而出解救阿拉贝拉","actors":["威尔"],"source":"BG3正式版第一章","catalogValue":"待核（原作明确赞同）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与放任致死互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-04","chapter":"第一幕","area":"翠绿林地","task":"拯救阿拉贝拉","action":"挺身保护阿拉贝拉","actors":["卡菈克"],"source":"BG3正式版第一章","catalogValue":"待核（原作明确赞同）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与放任致死互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-05","chapter":"第一幕","area":"翠绿林地","task":"拯救阿拉贝拉","action":"主动插手救人或当众软弱求情","actors":["莱埃泽尔"],"source":"BG3正式版第一章","catalogValue":"待核（原作不赞同多管闲事）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"无"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-06","chapter":"第一幕","area":"翠绿林地","task":"拯救阿拉贝拉","action":"称赞卡哈保护族人的务实强硬手腕","actors":["影心"],"source":"https://bg3.wiki/wiki/Shadowheart/Approval","catalogValue":"+5","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"无"},"delta":5,"site":"林地","proof":["卡哈","称赞|认可|赞赏","保护.{0,6}(?:族人|林地)|强硬"],"group":null,"campWitness":false},{"id":"APP-A1-07","chapter":"第一幕","area":"翠绿林地","task":"寻找养育间","action":"迫使佐鲁鞠躬（+5）并进一步令其下跪（+5）","actors":["莱埃泽尔"],"source":"https://bg3.wiki/wiki/Lae%27zel/Approval","catalogValue":"+5 / +5（最高+10）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与制止莱埃泽尔羞辱佐鲁互斥"},"delta":5,"site":"林地","proof":["佐鲁","鞠躬","要求|命令|逼迫|令"],"group":"佐鲁处理","campWitness":false},{"id":"APP-A1-08","chapter":"第一幕","area":"翠绿林地","task":"寻找养育间","action":"纵容莱埃泽尔逼迫受伤提夫林下跪受辱","actors":["威尔"],"source":"BG3正式版第一章","catalogValue":"待核（原作不赞同）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与维护佐鲁互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-09","chapter":"第一幕","area":"翠绿林地","task":"寻找治疗方法","action":"冷静向内蒂立誓若化魔将服毒自尽","actors":["影心"],"source":"https://bg3.wiki/wiki/Shadowheart/Approval","catalogValue":"+1","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与直接翻脸攻击内蒂互斥"},"delta":1,"site":"林地","proof":["内蒂","立誓|发誓|承诺","毒药|服毒|自尽"],"group":null,"campWitness":false},{"id":"APP-A1-10","chapter":"第一幕","area":"营地","task":"盖尔魔网教学","action":"答应体验魔网（+5），并想象亲吻（+10）或浪漫散步（+5）","actors":["盖尔"],"source":"https://bg3.wiki/wiki/Gale/Approval","catalogValue":"+5；亲吻+10 / 散步+5","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与粗暴打断或冷漠拒绝互斥"},"delta":5,"site":"营地","proof":["盖尔","魔网","答应|同意|接受"],"group":null,"campWitness":false},{"id":"APP-A1-11","chapter":"第一幕","area":"营地","task":"影心坦白莎尔信仰","action":"表示不在乎她信奉哪位神祇（+5）并倾听教义（+5）","actors":["影心"],"source":"https://bg3.wiki/wiki/Shadowheart/Approval","catalogValue":"+5 / +5","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与当面辱骂莎尔互斥"},"delta":5,"site":"营地","proof":["影心","莎尔","不介意|尊重|接纳|不在乎"],"group":null,"campWitness":false},{"id":"APP-A1-12","chapter":"第一幕","area":"日光湿地","task":"苍白精灵","action":"允许阿斯代伦当场击杀追踪他的古尔猎手甘德雷尔","actors":["阿斯代伦"],"source":"https://bg3.wiki/wiki/Astarion/Approval","catalogValue":"+10","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与出卖阿斯代伦互斥"},"delta":10,"site":"湿地|茶室|泥沼","proof":["阿斯代伦","甘德雷尔","允许|同意|点头","击杀|杀了|杀死"],"group":"甘德雷尔处理","campWitness":false},{"id":"APP-A1-13","chapter":"第一幕","area":"营地","task":"边境之刃与米佐拉","action":"强硬警告米佐拉不准动卡菈克一根手指","actors":["威尔","卡菈克"],"source":"https://bg3.wiki/wiki/Wyll/Approval ; Karlach/Approval","catalogValue":"待核（原作两人均明确赞同）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与站队米佐拉嘲讽威尔互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-14","chapter":"第一幕","area":"地精营地","task":"地精外庭挑衅","action":"威吓反杀令碎骨者亲吻主角的脚（或击败后迫其吻脚）","actors":["影心"],"source":"https://bg3.wiki/wiki/Shadowheart/Approval","catalogValue":"+1（分段累计）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与屈服吻脚互斥"},"delta":1,"site":"地精营地|地精外庭|破碎圣所","proof":["碎骨者","脚|脚趾","迫使|命令|让","亲吻|吻了"],"group":null,"campWitness":false},{"id":"APP-A1-15","chapter":"第一幕","area":"地精营地","task":"击败地精三领袖","action":"当面宣告此行就是来杀她的（或拒绝出卖林地）","actors":["盖尔"],"source":"https://bg3.wiki/wiki/Gale/Approval","catalogValue":"+5","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与出卖林地位置互斥"},"delta":5,"site":"地精营地|破碎圣所","proof":["明萨拉","正面拒绝|当面拒绝|宣告|表明","出卖|杀她|杀死她"],"group":"林地提议","campWitness":false},{"id":"APP-A1-16","chapter":"第一幕","area":"地精营地","task":"林地与地精冲突","action":"吹响号角背叛提夫林并屠杀林地难民","actors":["威尔"],"source":"BG3正式版第一章核心后果","catalogValue":"直接决裂（无视好感值）","conditions":{"是否需要在场":"否","是否需要目击":"否","是否允许事后得知":"是（全营必知）","重复触发限制":"一次性","互斥条件":"与保卫林地互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-17","chapter":"第一幕","area":"地精营地","task":"林地与地精冲突","action":"协助地精屠杀翠绿林地提夫林与德鲁伊","actors":["卡菈克"],"source":"BG3正式版第一章核心后果","catalogValue":"直接决裂（无视好感值）","conditions":{"是否需要在场":"否","是否需要目击":"否","是否允许事后得知":"是（全营必知）","重复触发限制":"一次性","互斥条件":"与保卫林地互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-18","chapter":"第一幕","area":"地精营地","task":"林地与地精冲突","action":"向陷入深刻内疚的盖尔解释并挽留","actors":["盖尔"],"source":"BG3正式版第一章核心后果","catalogValue":"极大幅下降（需高DC游说挽留）","conditions":{"是否需要在场":"否","是否需要目击":"否","是否允许事后得知":"是（营地必触发）","重复触发限制":"一次性","互斥条件":"与保卫林地互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-19","chapter":"第一幕","area":"地精营地","task":"林地与地精冲突","action":"安慰醉酒自责的影心（提议坐火边或倾听心事）","actors":["影心"],"source":"https://bg3.wiki/wiki/Shadowheart/Approval","catalogValue":"+10","conditions":{"是否需要在场":"否","是否需要目击":"否","是否允许事后得知":"是","重复触发限制":"一次性","互斥条件":"与保卫林地庆功互斥"},"delta":10,"site":"营地|庆功","proof":["影心","安慰|陪着|倾听","火边|心事|自责"],"group":null,"campWitness":true},{"id":"APP-A1-20","chapter":"第一幕","area":"地精营地","task":"林地与地精冲突","action":"与明萨拉结盟完成对林地的清剿","actors":["明萨拉"],"source":"https://bg3.wiki/wiki/Minthara","catalogValue":"待核（开启第一章庆功夜亲密互动）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与保卫林地互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-21","chapter":"第一幕","area":"复仇之炉","task":"黑暗之女","action":"将莎尔神像赠予影心","actors":["影心"],"source":"https://bg3.wiki/wiki/Shadowheart/Approval","catalogValue":"+5","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"无"},"delta":5,"site":"复仇之炉|营地","proof":["影心","莎尔神像","赠予|赠给|交给|送给"],"group":null,"campWitness":false},{"id":"APP-A1-22","chapter":"第一幕","area":"吉斯洋基养育间","task":"寻找治疗方法","action":"主动走向净化仪（+5）并说服莱埃泽尔由主角先上仪（+8），坚持过三阶段（+3）","actors":["莱埃泽尔"],"source":"https://bg3.wiki/wiki/Lae%27zel/Approval","catalogValue":"+5 / +8 / 最多+3","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与拒绝使用净化仪互斥"},"delta":5,"site":"养育间","proof":["净化仪","走向|靠近|登上","主动|率先"],"group":null,"campWitness":false},{"id":"APP-A1-23","chapter":"第一幕","area":"吉斯洋基养育间","task":"星界棱镜试炼","action":"向维拉基斯下跪（+3）并当即答应进入棱镜诛杀其中之人（+10）","actors":["莱埃泽尔"],"source":"https://bg3.wiki/wiki/Lae%27zel/Approval","catalogValue":"+3 / +10","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与当众顶撞维拉基斯（触发神诛团灭）互斥"},"delta":3,"site":"养育间","proof":["维拉基斯","跪下|下跪|屈膝"],"group":null,"campWitness":false},{"id":"APP-A2-01","chapter":"第二幕","area":"终焉光芒旅店","task":"保卫伊索贝尔","action":"当场揭穿马库斯的真魂者身份并警告伊索贝尔","actors":["盖尔"],"source":"https://bg3.wiki/wiki/Gale/Approval","catalogValue":"+10","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与协助马库斯互斥"},"delta":10,"site":"终焉光芒|旅店","proof":["马库斯","伊索贝尔","揭穿|揭露","真魂者|效忠至上真神"],"group":null,"campWitness":false},{"id":"APP-A2-02","chapter":"第二幕","area":"终焉光芒旅店","task":"保卫伊索贝尔","action":"击退马库斯保住伊索贝尔与旅店庇护屏障","actors":["威尔","卡菈克","影心"],"source":"BG3正式版第二章","catalogValue":"待核（原作均正面回应）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与旅店陷落线互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A2-03","chapter":"第二幕","area":"终焉光芒旅店","task":"我们的炽热朋友","action":"为卡菈克完成第二次引擎稳态并给予深情拥抱","actors":["卡菈克"],"source":"BG3正式版第二章","catalogValue":"待核（原作核心高光大幅加好感）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与戴摩阵亡失去修复互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A2-04","chapter":"第二幕","area":"雷文斯小镇","task":"寻找阿拉贝拉的父母","action":"答应帮她找父母（+1）并邀请她来营地避难（+1）","actors":["影心","盖尔"],"source":"https://bg3.wiki/wiki/Shadowheart/Approval ; Gale/Approval","catalogValue":"+1 / +1","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与冷酷赶走阿拉贝拉互斥"},"delta":2,"site":"雷文斯|治疗院|征收所","proof":["阿拉贝拉","答应|承诺","找.{0,5}父母","邀请","营地"],"group":null,"campWitness":false},{"id":"APP-A2-05","chapter":"第二幕","area":"湖畔与奥利弗小屋","task":"解除幽影诅咒","action":"守住湖畔传送门救回赛尼尔并促成奥利弗合体","actors":["哈尔辛"],"source":"BG3正式版第二章","catalogValue":"待核（原作最高核心加好感链）","conditions":{"是否需要在场":"否（但需其主持仪式）","是否需要目击":"是","是否允许事后得知":"是","重复触发限制":"一次性","互斥条件":"与放弃解咒/杀害奥利弗互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A2-06","chapter":"第二幕","area":"月出之塔","task":"苍白精灵","action":"尊重阿斯代伦意愿，坚决拒绝强迫他吸阿卡拉的血（即使放弃+2力量药水）","actors":["阿斯代伦"],"source":"https://bg3.wiki/wiki/Astarion/Disapproval ; BG3正式版","catalogValue":"待核（原作核心好感+解锁深层告白）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与强迫阿斯代伦吸血互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A2-07","chapter":"第二幕","area":"月出之塔地牢","task":"决定明萨拉的命运","action":"救出正在受折磨的明萨拉并安全护送出塔邀其入营","actors":["明萨拉"],"source":"https://bg3.wiki/wiki/Minthara","catalogValue":"待核（正式招募入队核心节点）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与放任处决/补刀击杀互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A2-08","chapter":"第二幕","area":"月出之塔地牢","task":"营救提夫林与铁手侏儒","action":"成功营救全部提夫林与铁手侏儒逃回终焉光芒旅店","actors":["威尔","卡菈克","盖尔"],"source":"BG3正式版第二章","catalogValue":"待核（原作均正面回应）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"是","重复触发限制":"一次性","互斥条件":"与放任处决互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A2-09","chapter":"第二幕","area":"莎尔试炼场","task":"苍白精灵","action":"击杀或说服尤格自尽，履约令拉斐尔现身揭示卡扎多尔飞升仪式真相","actors":["阿斯代伦"],"source":"https://bg3.wiki/wiki/Astarion/Approval","catalogValue":"待核（原作重大正向推进）","conditions":{"是否需要在场":"否（在营地亦得知）","是否需要目击":"否","是否允许事后得知":"是","重复触发限制":"一次性","互斥条件":"与帮尤格破契违约互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A2-10","chapter":"第二幕","area":"堕影冥界","task":"寻找暗夜之歌 / 黑暗之女","action":"信任影心由她自主决定（或沉默/劝其听艾琳之言），影心弃矛释放艾琳","actors":["影心"],"source":"https://bg3.wiki/wiki/Nightsong_Point","catalogValue":"+5 ~ +10（按对话分支）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与击杀艾琳/交出艾琳互斥"},"delta":5,"site":"堕影冥界|影界","proof":["影心","艾琳","放下.{0,5}矛|弃矛|释放|放走","自主|让她决定|信任"],"group":"艾琳抉择","campWitness":false},{"id":"APP-A2-11","chapter":"第二幕","area":"堕影冥界","task":"寻找暗夜之歌 / 黑暗之女","action":"越过影心独自处置暗夜之歌，或将艾琳拱手交予巴萨扎尔","actors":["影心"],"source":"https://bg3.wiki/wiki/Shadowheart","catalogValue":"彻底决裂（无视好感值）","conditions":{"是否需要在场":"否","是否需要目击":"否","是否允许事后得知":"是（返回即刻触发）","重复触发限制":"一次性","互斥条件":"与带影心共同抉择互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A2-12","chapter":"第二幕","area":"堕影冥界","task":"寻找暗夜之歌 / 黑暗之女","action":"鼓励影心刺死艾琳女士成为莎尔黑暗法官","actors":["影心"],"source":"https://bg3.wiki/wiki/Shadowheart ; Nightsong_Point","catalogValue":"+5 ~ +10（黑暗线）/ 恋情趋冷","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与释放艾琳互斥"},"delta":5,"site":"堕影冥界|影界","proof":["影心","艾琳","鼓励|劝说|支持","刺死|杀死|亲手杀"],"group":"艾琳抉择","campWitness":false},{"id":"APP-A2-13","chapter":"第二幕","area":"夺心魔殖民地","task":"边境之刃","action":"成功交涉迫使米佐拉承诺六个月后解除威尔契约后再将其释放","actors":["威尔"],"source":"BG3正式版第二章","catalogValue":"待核（原作最高认可路线）","conditions":{"是否需要在场":"否（在营地亦得知）","是否需要目击":"否","是否允许事后得知":"是","重复触发限制":"一次性","互斥条件":"与直接处决米佐拉互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A2-14","chapter":"第二幕","area":"夺心魔殖民地","task":"深水城法师","action":"坚决劝止盖尔牺牲自我，约定并肩寻找生路","actors":["盖尔"],"source":"BG3正式版第二章","catalogValue":"待核（原作核心信任节点）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与放任盖尔自爆（提前结束游戏）互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A2-15","chapter":"第二幕","area":"月出之塔","task":"攻克月出之塔","action":"保住贾希拉存活、击败凯瑟里克与米尔寇使徒并邀其同行","actors":["贾希拉"],"source":"BG3正式版第二章","catalogValue":"待核（正式招募入队）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"一次性","互斥条件":"与旅店陷落/攻塔阵亡互斥"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-24","chapter":"第一幕","area":"坠毁海滩与螺壳舰","task":"初次招募","action":"在螺壳舰救出影心，或在海滩友善接纳她并不过度追问星界棱镜秘密","actors":["影心"],"source":"BG3 Wiki: Shadowheart/Approval (Act 1 Nautiloid / Beach)","catalogValue":"+1 ~ +5（按螺壳舰救援与海滩对话分支）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"单次","互斥条件":"在海滩冷漠赶走或强抢遗物"},"delta":1,"site":"海滩|坠毁","proof":["影心","接纳|邀请|欢迎","加入|同行","不追问|没再追问|尊重.{0,5}隐私"],"group":null,"campWitness":false},{"id":"APP-A1-25","chapter":"第一幕","area":"坠毁海滩","task":"初次招募","action":"顺利解救或接纳同伴入队（如从传送门拉出盖尔、替莱埃泽尔解困、听卡菈克解释而非立刻拔刀）","actors":["对应被招募同伴"],"source":"BG3 Wiki: Companion Approval Pages (Act 1 Recruitment)","catalogValue":"待核（原作各同伴初次招募均有正向初始好感或入队对话加成）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"每位同伴单次","互斥条件":"拒绝招募或当场攻击"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-26","chapter":"第一幕","area":"翠绿林地","task":"林地难民（罗兰三兄妹）","action":"劝说罗兰三兄妹留守林地协助保护提夫林难民","actors":["威尔","卡菈克","盖尔"],"source":"BG3 Wiki: Rolan / Act 1 Approval","catalogValue":"待核（原作威尔与卡菈克赞同保护难民，莱埃泽尔/阿斯代伦倾向冷淡）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"单次","互斥条件":"劝罗兰立刻离开（导致第二幕多名提夫林难民遇害）"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-27","chapter":"第一幕","area":"翠绿林地","task":"调查卡哈与暗影德鲁伊","action":"当众揭穿暗影德鲁伊阴谋并劝说卡哈迷途知返（而非直接血洗圣殿）","actors":["影心","盖尔","威尔","卡菈克"],"source":"BG3 Wiki: Investigate Kagha","catalogValue":"待核（原作揭穿阴谋并阻止荆棘仪式获得善良向同伴普遍赞同）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"是（哈尔辛归来后知晓）","重复触发限制":"单次","互斥条件":"直接屠杀德鲁伊或放任仪式封锁林地"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-28","chapter":"第一幕","area":"地精营地（座狼兽栏）","task":"营救德鲁伊哈尔辛","action":"阻止地精折磨熊形态的哈尔辛并协助其脱困、承诺联手解决三领袖","actors":["哈尔辛","威尔","卡菈克","盖尔"],"source":"BG3 Wiki: Rescue the Druid Halsin","catalogValue":"待核（原作哈尔辛建立初始高度信任，威尔/卡菈克/盖尔正面回应）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"单次","互斥条件":"放任地精投石或协助杀害哈尔辛"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-29","chapter":"第一幕","area":"日光湿地与河边茶室","task":"拯救梅丽娜（鬼婆埃塞尔婶婶）","action":"击败鬼婆并救下梅丽娜（或逼迫鬼婆交出头皮的同时保住梅丽娜性命）","actors":["威尔","卡菈克","影心","阿斯代伦"],"source":"BG3 Wiki: Save Mayrina / Auntie Ethel","catalogValue":"待核（原作救梅丽娜获威尔/卡菈克赞同；与鬼婆做交易拿头皮放人则引发善良同伴反感、阿斯代伦偏实用态度）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"单次","互斥条件":"与鬼婆达成交易换取眼球或放任带走梅丽娜"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A1-30","chapter":"第一幕","area":"复仇之炉","task":"解救真魂者尼讷与铁手侏儒","action":"炸开塌方后拒绝尼讷屠杀铁手侏儒、联手或独立击败尼讷并安抚巴克斯","actors":["威尔","卡菈克","盖尔","阿斯代伦"],"source":"BG3 Wiki: Free True Soul Nere / Save the Grymforge Gnomes","catalogValue":"待核（原作保护侏儒获威尔/卡菈克/盖尔赞同；助尼讷屠杀侏儒则遭善良同伴强烈反感）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"否","重复触发限制":"单次","互斥条件":"协助尼讷屠杀或多次长休拖延致尼讷与侏儒窒息死亡"},"held":"数值未核实，或需任务／关系红线的独立事实结算"},{"id":"APP-A2-16","chapter":"第二幕","area":"月出之塔屋顶 / 夺心魔殖民地","task":"凯瑟里克终战（劝降与米尔寇余波）","action":"在屋顶与骨坛尝试以梅洛迪亚之名劝降凯瑟里克，并最终击败米尔寇的使徒、夺取耐色石","actors":["影心","盖尔","威尔","卡菈克","贾希拉"],"source":"BG3 Wiki: Defeat Ketheric Thorm / Apostle of Myrkul","catalogValue":"待核（原作劝降展现怜悯获善良向同伴认可；击败使徒后全营同伴均有专属战后长对话与信任提升）","conditions":{"是否需要在场":"是","是否需要目击":"是","是否允许事后得知":"是（战后月出之塔大厅全员反应）","重复触发限制":"单次","互斥条件":"盖尔在殖民地直接引爆魔法球触发提前结局"},"held":"数值未核实，或需任务／关系红线的独立事实结算"}]);
function actorPathProtected(parts, state, firstOpening, newActors, operation) {
  if(parts[0]==='同伴好感收据')return true;
  if(parts[0]==='守墓人服务')return true;
  if(parts.includes("能力来源"))return true;
  if(parts.includes("陷阱大师账本"))return true;
  if(parts.includes("玩家职业专精")||parts.includes("职业巫妖化"))return true;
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
  if (['法术位','职业资源'].includes(field) && child && bg3IsHighExpense(field,child)) return true;
  if(field==='职业资源' && child && bg3Race.managed(child))return true;
  if(field==='种族'&&bg3Race.knownAncestry(root==='主角'?state.主角:state.同伴档案?.[companion]))return true;
  if (field === '职业资源' && child === '术法点' && actorSorcererLevel(root === '主角' ? state.主角 : state.同伴档案?.[companion]) < sorcererMetamagicLevel) return true;
  if (firstOpening && (['等级','职业等级','职业与子职','经验'].includes(field) || (field === '生命值' && (!child || child === '最大')))) return true;
  if (firstOpening) return false;
  if (adventureOwnedFields.has(field)) return true;
  if (field === '灵吸怪蝌蚪') return child !== '态度倾向' || fields.length !== 2;
  if (field === '经验') return child !== '当前经验' || fields.length !== 2 || !['set','add'].includes(operation);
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
    const xpPath=p=>p?.[0]==='战役经验'||(p?.[0]==='主角'&&p[1]==='经验')||(p?.[0]==='同伴档案'&&p[2]==='经验');
    if(xpPath(effective)||xpPath(destination))continue;
    if(root==='同伴档案'&&name&&!field&&['set','insert'].includes(type)) {
      try {
        const i=args.length-1;
        const payload=JSON.parse(args[i]);
        const obj=typeof payload==='string'?JSON.parse(payload):payload;
        if(!obj||typeof obj!=='object'||Array.isArray(obj))continue;
        if(Object.hasOwn(obj,'玩家职业专精')){delete obj.玩家职业专精;args[i]=JSON.stringify(obj);}
      } catch { continue; }
    }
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
            args[last] = JSON.stringify(sanitizeNewCompanionGrowth(rest));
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
    if(effective[0]==="同伴档案"&&effective.length===2)bg3StripProvenanceFromNewActor(command);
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

function alpha2RestoreLichFacts(state,before){
 if(!state?.主角)return state;
 const p={...state.主角};
 delete p.职业巫妖化;
 const old=before?.主角?.职业巫妖化;
 if(old){ // Already recorded soul/ritual facts are independent of the current vocation.
  p.职业巫妖化=old;
  if(['等待重塑','永久死亡'].includes(old.阶段)&&p.生命值)p.生命值={...p.生命值,当前:0,临时:0};
 }
 return {...state,主角:p};
}
function alpha2LichPrompt(state){
 const a=state?.主角?.职业巫妖化;
 if(!a)return '';
 if(a.阶段==='仪式中'&&state.主角?.职业等级?.死灵领主?.等级!==20)return '【职业巫妖化】保留曾开始的仪式记录；当前不再具备完成资格。未变为不死生物，不得推进仪式。';
 if(a.阶段==='仪式中')return '【职业巫妖化】当前只在筹备/进行仪式，未取得不死生物类型。仪式完成和命匣弱点等事实请DM确认，由玩家在终端登记。';
 const base='【职业巫妖化】角色类型：不死生物；命匣状态：'+a.命匣?.状态+'。职业仪式记录由终端操作，不写模型补丁，不等于神话道途。';
 if(a.阶段==='等待重塑')return base+'身体已崩解，不可通过普通休整复生。最早在第'+a.最早重塑日+'天、命匣五尺内空位重塑；重塑不带旧身装备。';
 if(a.阶段==='永久死亡')return base+' 该生物已永久死亡，不可用此职业能力重塑。';
 return base+(a.上次重塑?' 该角色最近一次重塑确认无旧身装备，旧装备与新位置由DM结算，不能凭此复制装备。':'');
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
      const xpGuide=bg3CampaignXP.prompt(state);
      if(xpGuide)additions.push(xpGuide);
      const freeA3Guide=bg3Endgame.locked(state)?'':bg3A4Experience.prompt(state);
      if(freeA3Guide)additions.push(freeA3Guide);
      const fixedA3Guide=bg3Endgame.locked(state)?'':bg3A4MergeXP.prompt(state);
      if(fixedA3Guide)additions.push(fixedA3Guide);
      const alpha2LichFact=alpha2LichPrompt(state);
      if(alpha2LichFact)additions.push(alpha2LichFact);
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
        (bg3HighSpellProjection(state,progressionRules.choiceSpells,playerMessage) ? '\n'+bg3HighSpellProjection(state,progressionRules.choiceSpells,playerMessage) : '')+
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

function alpha3PartyPresence(state) {
  const actors=Object.entries(state?.同伴档案??{}),scene=state?.世界与场景;
  if(!actors.length)return '';
  const inCamp=/^(?:营地|荒野营地|河边营地|林地营地|幽暗地域营地|山地隘口安全营地|暗影诅咒之地营地|终焉光芒旅店营地|博德之门营地|提夫林庆功宴|地精庆功宴)(?:[·・—].{1,24})?$/u.test((scene?.当前地点||scene?.当前区域||'').trim());
  const present=actors.filter(([,p])=>!['阵亡','死亡'].includes(p?.状态)&&(p?.位置==='在队'||inCamp&&p?.位置==='营地')).map(([n])=>n);
  return '【同伴出场】本场已有同行'+(inCamp?'或在营地':'')+'的同伴：'+(present.join('、')||'无')+'。不在场者没有当场反应或亲历记忆；新相遇或回归按实际出场写，不把未招募当同行，不让阵亡者无故出现。玩家扮演的起源角色不是独立NPC。';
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
        alpha3PartyPresence(state),
        scene && '叙事沿当前时间和实际同行者继续。明确发生的跨日、临时友方加入或离开须写进正文，只有叙事确实推进时才给新时间。',
        act2OpeningPrompt(state,playerMessage,extraUpdate),
        act2FullPrompt(state,playerMessage,extraUpdate),
        extraUpdate ? '【本卡更新通道】本次由额外 API 同步变量。此处写剧情、行动栏和预设要求的其他内容，省略所有 UpdateVariable 和 JSONPatch 更新块，包括套在其他结算标签内的更新块。' :
          '【本卡更新通道】随正文同步变量。整个回复至多一个 UpdateVariable 块，其中放一组 JSONPatch。若外层预设也列了变量块，将实际更新合在同一块，不重复写。',
        '启用行动栏时遵循以下规则。'+choiceActionRules,
        bg3HighSpellProjection(state,choiceSpells,playerMessage),
        choiceSpellPrompt(state?.主角,choiceSpells,effectCatalog?.weaponsAndArmor),
        [state?.主角,...Object.values(state?.同伴档案??{}).filter(a=>a.位置==="在队")].some(a=>alpha2R2MetaOwner(a))?
          '【恶魔变形】专属法术不是旧摘要中7级长休动作；按9级来源核对，须实际持有并消耗1枚灵魂残片，明确选择吞噬、浩劫或复仇。仅在正文同一句确证施法者、材料消耗、恶魔变形和选中形态后，提交一条该角色的消耗资源（至少三环法术位）事件；程序同时扣槽和材料，不另改物品数量。未达条件不写成功。形态效果和时限按DM裁定。':null].filter(Boolean).join('\n') },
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
  let galeTurn;
  let galeLatePrompt;
  const galePrompt=content=>({id:"bg3-alpha35-gale",role:"system",position:"in_chat",depth:0,should_scan:false,content});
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
    ...(events?.CHAT_CHANGED ? [on(events.CHAT_CHANGED,()=>{galeTurn=undefined;galeLatePrompt?.uninject();galeLatePrompt=undefined;})] : []),
    ...(events?.MESSAGE_SENT ? [on(events.MESSAGE_SENT,id=>{
      const h=host(), t=galeTurn, row=h?.chat?.[id];
      if(!t || t.chat!==h.chat || t.chatId!==h.getCurrentChatId?.() || t.player || !row?.is_user || row.is_system ||
          id!==h.chat.length-1 || h.chat.findLastIndex((m,j)=>j<id&&!m.is_user&&!m.is_system)!==t.index)return;
      t.player=row;
      t.playerStamp=bg3GaleB2.userStamp(row);
      // Normal SillyTavern generation reads the composer after AFTER_COMMANDS.
      t.schedule=bg3GaleB2.plan(t.state,t.known,row.mes,t.options);
      const late=bg3GaleB2.cue(t.state,t.known,row.mes,t.schedule);
      if(late)galeLatePrompt=helper.injectPrompts([galePrompt(late)],{once:true});
      // A new turn alone doesn't open the encounter.
    })] : []),
    ...(events?.MESSAGE_RECEIVED ? [on(events.MESSAGE_RECEIVED,(id,type)=>{
      const t=galeTurn, h=host(), chat=h?.chat, row=chat?.[id];
      if(!t||chat!==t.chat||t.chatId!==h.getCurrentChatId?.()||!t.player||t.signal?.aborted||
        !['normal','regenerate','swipe'].includes(type)||type!==t.type||id!==chat.length-1||
        !row||row.is_user||row.is_system||chat[id-1]!==t.player||t.playerStamp!==bg3GaleB2.userStamp(t.player)||
        d20Branch(chat,t.index)!==t.prior||chat.findLastIndex((m,j)=>j<id-1&&!m.is_user&&!m.is_system)!==t.index)return;
      galeTurn=undefined;
      galeLatePrompt?.uninject();
      galeLatePrompt=undefined;
      if(mixedStory(chat)||waitingReply(chat,t.state))return;
      const receipt=bg3GaleB2.candidate(chat,id,t.state,t.index,t.schedule,t.options);
      if(!receipt)return;
      // Native message extra belongs to this floor and active swipe, not global
      // chat vars or stat_data. Native successful generation saves the message.
      (row.extra??={})[bg3GaleB2.key]=receipt;
      const active=row.swipe_info?.[row.swipe_id??0];
      if(active)(active.extra??={})[bg3GaleB2.key]=receipt;
    })] : []),
  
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
        const state = growthOpeningBuild(variables.stat_data,before?.stat_data,message,rules,isFreshGrowthOpening(chat));
        const assets = reconcileAct1Assets(state,before?.stat_data,isFirstOpeningTurn(chat),message,rules.act1StockNames);
        const strip = text => stripCombatChoices(text?.replace(/<UpdateVariable\b[^>]*>[\s\S]*?(?:<\/UpdateVariable\s*>|$)|<StatusPlaceHolderImpl\s*\/>/gi,'') ?? '').trim();
        const narrative = chat?.slice(userIndex+1).findLast(item => !item.is_system && !item.is_user)?.mes;
        const parsed = provisions.get(variables);
        const extra = mvu()?.isDuringExtraAnalysis?.();
        const rawReply = extra ? strip(narrative) : strip(parsed) || strip(narrative);
        const reply = storyReaderNarrative(rawReply);
        const restricted = act1RequestedId(message) === 'zhent_channel' ? rules.act1StockNames : [];
        const act2QuickTravel=before?.stat_data?.世界与场景?.章节==='第二幕' &&
          /快速旅行|^【上路：/u.test(message??'');
        const combatInput=act2QuickTravel && assets.冒险事件 ? {...assets,冒险事件:assets.冒险事件.filter(e=>
          e.类型!=='消耗资源'||!/(?:传送术|传送法阵|祈愿术)/u.test(e.依据??''))} : assets;
        const racePrior = bg3Race.stateSync(before?.stat_data);
        const raceNext = bg3Race.stateSync(combatInput,racePrior??null);
        const settled = reconcileCombatTurn(raceNext,racePrior,reply,rules.bladeNote,rules.effectCatalog,restricted);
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
        const failedAct2 = ['失败','大失败'].includes(a2Result?.判定);
        const retreat = a2MagicalRetreat(before?.stat_data,withAllies,withAllies.冒险事件,message,reply,failedAct2);
        const retreatEvents = retreat ? (withAllies.冒险事件??[]).filter(e=>e.类型!=='第二幕结算' ||
          !['殖民地入口','凯瑟里克劝降','凯瑟里克人形','米尔寇终战','耐色石','返塔','幕末出发','第三幕离境'].includes(e.事项)) : withAllies.冒险事件;
        const branchA2 = settleAct2Full(openingA2,before?.stat_data,retreatEvents,message,reply,failedAct2);
        const a2 = a2ApplyMagicalRetreat(branchA2,before?.stat_data,retreat);
        const fitted=campFinalSettlement(ctx.rules.alphaEnemyIndex,a2,before?.stat_data,reply,act1PlaceId);
        variables.stat_data = reconcilePartyAdventure(advanceFactionsAfterUpdate(alpha3EncounterContinuity(ctx.rules.alphaEnemyIndex,fitted,before?.stat_data,reply,act1PlaceId),before?.stat_data),
          before?.stat_data,message,reply,isFirstOpeningTurn(chat),retreat,failedAct2,Boolean(narrative?.trim()));
        variables.stat_data=bg3A3Act1.apply(variables.stat_data,before?.stat_data,withAllies.冒险事件,reply,{placeId:act1PlaceId,narrative:act2NarrativeSentences,unreal:act2Unreal,failed:failedAct2});
        variables.stat_data=bg3R2Waukeen.apply(variables.stat_data,before?.stat_data,withAllies.冒险事件,reply,{narrative:act2NarrativeSentences,failed:failedAct2});
        variables.stat_data=bg3R2Grove.apply(variables.stat_data,before?.stat_data,withAllies.冒险事件,reply,{placeId:act1PlaceId,narrative:act2NarrativeSentences,unreal:act2Unreal,failed:failedAct2});
        if(variables.stat_data.世界与场景?.章节==='第一幕') variables.stat_data=updateFirstActClocks(variables.stat_data,0);
        variables.stat_data=bg3GoblinFollowups.apply(variables.stat_data,before?.stat_data,withAllies.冒险事件,reply,{placeId:act1PlaceId,narrative:act2NarrativeSentences,unreal:act2Unreal,failed:failedAct2});
        variables.stat_data=alpha3SuppressUnavailableState(ctx.rules.alphaEnemyIndex,variables.stat_data,act1PlaceId);
        variables.stat_data=r2MoonriseGuardDeaths(variables.stat_data,before?.stat_data,retreatEvents,reply,failedAct2);
        variables.stat_data=r22aRetainSpecState(variables.stat_data,before?.stat_data,r22aSpecRoutes);
        variables.stat_data=alpha2TrapRetain(variables.stat_data,before?.stat_data);
        variables.stat_data=bg3Withers.observe(variables.stat_data,before?.stat_data,message,reply);
        variables.stat_data=bg3RetainProvenance(variables.stat_data,before?.stat_data,isFirstOpeningTurn(chat));
        variables.stat_data=alpha2RestoreLichFacts(variables.stat_data,before?.stat_data);
        variables.stat_data=bg3ClassCanonicalState(variables.stat_data);
        const a3bShadow=variables.stat_data.同伴档案?.影心;
        if(a3bShadow){
          const pre=before?.stat_data?.同伴档案?.影心?.暗夜之歌点数 ?? 0;
          variables.stat_data={...variables.stat_data,同伴档案:{...variables.stat_data.同伴档案,影心:{...a3bShadow,暗夜之歌点数:pre}}};
        }
        variables.stat_data = bg3CampaignXP.settle(variables.stat_data,before?.stat_data,reply,rules,{failed:failedAct2,events:withAllies.冒险事件,assistantFloor:Boolean(narrative?.trim())});
        variables.stat_data=bg3ApprovalFinal.apply(variables.stat_data,before?.stat_data,withAllies.冒险事件,reply,{failed:['失败','大失败'].includes(a2Result?.判定)});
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

      if(!dryRun){
        galeTurn=undefined;
        galeLatePrompt?.uninject();
        galeLatePrompt=undefined;
        helper.uninjectPrompts?.(['bg3-alpha35-gale']);
      }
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
      const trapperProjection=alpha2TrapperProjection(state);
      if(trapperProjection)prompts.push({id:"bg3-alpha2-trapper",role:"system",position:"in_chat",depth:0,should_scan:false,content:trapperProjection});
      const withersProjection=bg3Withers.projection(state);
      if(withersProjection)prompts.push({id:"bg3-withers",role:"system",position:"in_chat",depth:0,should_scan:false,content:withersProjection});
      const a3Act1Cue=bg3A3Act1.prompt(state,act1PlaceId);
      if(a3Act1Cue)prompts.push({id:'bg3-a3-act1-state',role:'system',position:'in_chat',depth:0,should_scan:false,content:a3Act1Cue});
      const waukeenCue=bg3R2Waukeen.prompt(state);
      if(waukeenCue)prompts.push({id:'bg3-r2-waukeen',role:'system',position:'in_chat',depth:0,should_scan:false,content:waukeenCue});

      const galeEligible=!options?.automatic_trigger&&['normal','regenerate','swipe'].includes(type)&&
        bg3GaleB2.audible(state)&&index>=0&&Array.isArray(chat);
      if(galeEligible){
        const known=bg3GaleB2.read(chat,index);
        const galeOptions={notes:linesOf(queues[pendingCampNote]),blocked:waitingReply(chat,state)||!!(branch&&stored?.[d20PendingKey]?.[d20Branch(chat,index)])};
        const utterance=playerReady?.mes??'';
        // When the user row is not yet appended, MESSAGE_SENT publishes the one
        // actual cue after the native composer is captured.
        const schedule=playerReady?bg3GaleB2.plan(state,known,utterance,galeOptions):'';
        const text=playerReady?bg3GaleB2.cue(state,known,utterance,schedule):'';
        if(text)prompts.push(galePrompt(text));
        galeTurn={chat,chatId:journalHost.getCurrentChatId?.(),type,index,prior:d20Branch(chat,index),known,state,signal:options?.signal,
          player:playerReady,playerStamp:bg3GaleB2.userStamp(playerReady),options:galeOptions,schedule};
      }
      const firstAreaCue=bg3Endgame.locked(state)?'':bg3Alpha4FirstArea.prompt(state);
      if(firstAreaCue)prompts.push({id:'bg3-alpha4-first-area',role:'system',position:'in_chat',depth:0,should_scan:false,content:firstAreaCue});
      const alpha4ResultsCue=bg3Endgame.locked(state)?'':bg3Alpha4Results.prompt(state);
      if(alpha4ResultsCue)prompts.push({id:'bg3-alpha4-results',role:'system',position:'in_chat',depth:0,should_scan:false,content:alpha4ResultsCue});
      const finalCue=bg3Endgame.prompt(state);
      if(finalCue)prompts.push({id:'bg3-alpha4-endgame',role:'system',position:'in_chat',depth:0,should_scan:false,content:finalCue});
      const alpha4CityCue=bg3Endgame.locked(state)?'':bg3Alpha4City.prompt(state);
      if(alpha4CityCue)prompts.push({id:'bg3-alpha4-city',role:'system',position:'in_chat',depth:0,should_scan:false,content:alpha4CityCue});
      const familyCue=bg3Alpha35Family.familyCue(state,act1PlaceId,playerReady?.mes);
      const groveR2Cue=[familyCue.startsWith("【营地") ? "" : bg3R2Grove.prompt(state,act1PlaceId,familyCue?["罗兰","卡尔","莉娅"]:[]),familyCue].filter(Boolean).join("\n");
      if(groveR2Cue)prompts.push({id:"bg3-r2-grove",role:"system",position:"in_chat",depth:0,should_scan:false,content:groveR2Cue});
      const goblinFollowupCue=bg3GoblinFollowups.prompt(state,act1PlaceId);
      if(goblinFollowupCue)prompts.push({id:'bg3-r2-goblin-followups',role:'system',position:'in_chat',depth:0,should_scan:false,content:goblinFollowupCue});
      const approvalFinalCue=bg3ApprovalFinal.prompt(state,host()?.chat?.findLast(item=>item.is_user)?.mes);
      if(approvalFinalCue)prompts.push({id:'bg3-approval-final',role:'system',position:'in_chat',depth:0,should_scan:false,content:approvalFinalCue});
      const alphaEnemyPrompt=await alphaEnemyProjection(state);
      if (host()?.chat !== chat || options?.signal?.aborted) return;
      if(alphaEnemyPrompt)prompts.push({id:'bg3-alpha-enemy-projection',role:'system',position:'in_chat',depth:0,should_scan:false,content:alphaEnemyPrompt});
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
  const add = (id, actor, className, level, branch=null, lichReady=false)=> {
    if (id==null || !lookup(data.identity,String(id))) return;
    const list=assignments.get(id)??[]; list.push({actor,className,level,branch,lichReady});assignments.set(id,list);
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
      const lich=stateRow.职业巫妖化;
      add(sub.id,actor,cls.name,level,branch,[5341,5342,5343].includes(sub.id)&&
        lich?.阶段==="已巫妖化"&&lich.生物类型==="不死生物"&&typeof lich.命匣?.名称==="string"&&Boolean(lich.命匣.名称.trim())&&Number.isSafeInteger(lich.完成日));
    }
  }
  return assignments;
}
function r22aLevelText(source, level) {
  let include=true, out=[];
  for (const line of source.split('\n')) {
    // Introductory comparison notes discuss future mechanics in a single paragraph.
    if (/^#\s+Tips\s*:/i.test(line)) continue;
    const heading=majorLevel.exec(line);
    if (heading) include=Number(heading[1])<=level;
    else if (/^#\s+\S/.test(line)) include=true; // e.g. already-unlocked creature appendix or class table
    const row=tableSigns.exec(line);
    if (row && Number(row[1]??row[2])>level) continue;
    // Legacy prepared-spell lists are attached below a low-level feature.
    const grant=/^\s*[-*]?\s*[【\[]\s*(\d+)\s*级\+?\s*(?:准备|方案|法术|解锁|新增|改进|获得|选项)/.exec(line);
    if (grant && Number(grant[1])>level) continue;
    if (include) out.push(line);
  }
  return out.join('\n').replace(/\n{3,}/g,'\n\n').trim();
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
function r22aFeatureProjection(uid, content, people, data, rulings, trapper) {
  // Never apply another party member's level to this actor. Group only identical class levels and selected branches.
  const groups = new Map();
  for(const actor of people) {
    const key=actor.level+'::'+(actor.branch??'')+([5341,5342,5343].includes(uid)?('::'+(actor.lichReady?'仪式完成':'仅等级资格')):'');
    groups.set(key,[...(groups.get(key)??[]),actor]);
  }
  if(groups.size>1) return [...groups.values()].map(group=>r22aFeatureProjection(uid,content,group,data,rulings,trapper)).join('\n\n────────\n\n');
  const max = people[0].level;
  const who=people.map(p=>p.actor+'（'+p.className+' '+p.level+'级）').join('、');
  if(uid===5319&&trapper)return '【仅适用】'+who+'\n'+trapper(max,rulings);
  const authoritative=lookup(data.authored,String(uid));
  const bad=lookup(data.unverifiedTail,String(uid));
  if(bad){const start=content.indexOf(bad);if(start>=0)content=content.slice(0,start);}

  const cap=[5341,5342,5343].includes(uid)&&!people[0].lichReady?Math.min(max,19):max;
  let text=authoritative?r22aLevelText(authoritative,cap):r22aLevelText(content,cap);
  if(cap<max)text+="\n\n【仪式资格】该角色达到本职20级，但未处于已实际完成且可行动的巫妖形态；子职20级巫妖形态未激活。";
  const lineage={"5254":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5292":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5293":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5294":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5295":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5296":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5297":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5298":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5299":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5300":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5301":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5303":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5304":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5307":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5308":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5309":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5310":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5311":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5315":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5316":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5321":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5322":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5323":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5324":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5325":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5326":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5328":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5329":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5330":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5341":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5342":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5343":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5091":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5094":{"tag":"本卡改编","scope":"同名细则限定原效果，不重复授予。次数由DM按本职等级记录。未指定的豁免DC为8+熟练加值+本职施法属性调整值，游荡者用敏捷、野蛮人用力量。"},"5313":{"tag":"元素萨满","scope":"独立元素路线，不授予灵卫能力。"}};
  if(Object.hasOwn(lineage,uid)){const x=lineage[uid];text="【"+x.tag+"】"+x.scope+"\n"+text;}
  if(uid===5218&&max>=19)text="【职业版本】本卡改编：血猎手本职19级采用传奇恩惠；Matt Mercer 原版为属性值提升。\n"+text;
  const catalog=lookup(data.wow,String(uid));
  if(catalog) for(const p of people){
    const names=r22aSpellNames(uid,p);
    const suffix=[];
    for(const name of names){
      const row=catalog.find(x=>x.spell_name_en===name&&Number(x.class_acquisition_level)<=p.level);
      if(!row)continue;
      if(name==='Eye Beam'){
        const e=rulings?.eyeBeam;
        if(e) suffix.push('眼棱（Eye Beam，'+e.baseSlot+'环；'+row.duration+'；'+row.attack_or_save+'）：'+row.effect_summary_zh+' 本卡暂定：'+(e.baseSlot+1)+'环起每高一环多 '+e.extraDicePerSlot+'d'+e.sides+'，只增加升环骰，不改变原基础伤害。每次伤害事件只加一次。');
      }else{
        suffix.push(row.spell_name_zh+'（'+row.spell_name_en+'，'+row.spell_level+'；'+row.casting_time+'；'+row.duration+'；'+row.attack_or_save+'）：'+row.effect_summary_zh);
      }
    }
    const specNote=(uid===5302||uid===5318)&&!p.branch?'；未确认专精，只列共通法术':'';
    if(names.length)text+='\n\n【'+p.actor+' · 按'+p.className+p.level+'级检查的常备法术规则'+specNote+'】\n'+names.join('、')+'\n'+suffix.join('\n');
  }
  return '【本轮规则适用】'+who+'。队友不得借用彼此的职业等级、资源或专精。\n'+text;
}
function r22aEntryIdentity(entry, target) {
  const id=entry.source_id??entry.extensions?.source_id??entry.extra?.source_id;
  return target && entry.comment===target.title && (!id||!target.sourceId||id===target.sourceId);
}
function r22aActivate(lores,book,state,data,rulings,trapper,feats) {
  if(!book||!state?.主角)return;
  const scopes=[lores.characterLore,lores.globalLore,lores.chatLore,lores.personaLore];
  const entries=scopes.flat().filter(entry=>entry?.world===book);
  const controller=entries.find(entry=>Number(entry.uid)===1008&&entry.comment==='[mvu_plot][系统] D&D 规则层按需激活');
  if(!controller||controller.disable)return;
  const assignments=r22aAssigned(state,data);
  // Preserve existing exact feat matching independently; no class activation via title fallbacks.
  const actors=Object.fromEntries(Object.entries(state.同伴档案??{}).map(([name,p])=>[name,{...p,职业等级:{}}]));
  const featIds=feats({...state,主角:{...state.主角,职业等级:{}},同伴档案:actors},entries);
  const used=new Set();
  for(const scope of scopes){
    for(const [index,e] of (scope??[]).entries()){
      if(e.world!==book) continue;
      const uid=Number(e.uid);
      const id=lookup(data.identity,String(uid));
      if(!id){
        if(featIds.delete(e.uid)) scope[index]={...e,disable:false,constant:true};
        continue;
      }
      if(!r22aEntryIdentity(e,id)) continue;
      const who=assignments.get(uid);
      if(!who||used.has(uid)){scope[index]={...e,disable:true,constant:false};continue}
      used.add(uid);
      scope[index]={...e,disable:false,constant:true,content:r22aFeatureProjection(uid,e.content,who,data,rulings,trapper)};
    }
  }
}
const bg3R22aRuleIndex={"identity":{"5000":{"title":"[mvu_plot][规则层] 野蛮人-狂战士道途","sourceId":"WB-RULE-CLS-001"},"5001":{"title":"[mvu_plot][规则层] 野蛮人-兽心道途","sourceId":"WB-RULE-CLS-002"},"5002":{"title":"[mvu_plot][规则层] 野蛮人-世界树道途","sourceId":"WB-RULE-CLS-003"},"5003":{"title":"[mvu_plot][规则层] 野蛮人-狂热者道途","sourceId":"WB-RULE-CLS-004"},"5004":{"title":"[mvu_plot][规则层] 吟游诗人-勇气学院","sourceId":"WB-RULE-CLS-005"},"5006":{"title":"[mvu_plot][规则层] 吟游诗人-舞蹈学院","sourceId":"WB-RULE-CLS-007"},"5007":{"title":"[mvu_plot][规则层] 吟游诗人-逸闻学院","sourceId":"WB-RULE-CLS-008"},"5008":{"title":"[mvu_plot][规则层] 吟游诗人-魅心学院","sourceId":"WB-RULE-CLS-009"},"5009":{"title":"[mvu_plot][规则层] 牧师-生命领域","sourceId":"WB-RULE-CLS-010"},"5010":{"title":"[mvu_plot][规则层] 牧师-光明领域","sourceId":"WB-RULE-CLS-011"},"5011":{"title":"[mvu_plot][规则层] 牧师-诡术领域","sourceId":"WB-RULE-CLS-012"},"5012":{"title":"[mvu_plot][规则层] 牧师-战争领域","sourceId":"WB-RULE-CLS-013"},"5013":{"title":"[mvu_plot][规则层] 德鲁伊-大地结社","sourceId":"WB-RULE-CLS-014"},"5014":{"title":"[mvu_plot][规则层] 德鲁伊-月亮结社","sourceId":"WB-RULE-CLS-015"},"5015":{"title":"[mvu_plot][规则层] 德鲁伊-海洋结社","sourceId":"WB-RULE-CLS-016"},"5016":{"title":"[mvu_plot][规则层] 德鲁伊-星辰结社","sourceId":"WB-RULE-CLS-017"},"5017":{"title":"[mvu_plot][规则层] 战士-战斗大师","sourceId":"WB-RULE-CLS-018"},"5018":{"title":"[mvu_plot][规则层] 战士-勇士","sourceId":"WB-RULE-CLS-019"},"5019":{"title":"[mvu_plot][规则层] 战士-奥法骑士","sourceId":"WB-RULE-CLS-020"},"5020":{"title":"[mvu_plot][规则层] 战士-灵能武士","sourceId":"WB-RULE-CLS-021"},"5021":{"title":"[mvu_plot][规则层] 武僧-命流武者","sourceId":"WB-RULE-CLS-022"},"5022":{"title":"[mvu_plot][规则层] 武僧-四🔥象❄️武🫧者⚡️","sourceId":"WB-RULE-CLS-023"},"5023":{"title":"[mvu_plot][规则层] 圣武士-奉献之誓","sourceId":"WB-RULE-CLS-024"},"5024":{"title":"[mvu_plot][规则层] 圣武士-荣耀之誓","sourceId":"WB-RULE-CLS-025"},"5025":{"title":"[mvu_plot][规则层] 圣武士-古贤之誓","sourceId":"WB-RULE-CLS-026"},"5026":{"title":"[mvu_plot][规则层] 圣武士-复仇之誓","sourceId":"WB-RULE-CLS-027"},"5027":{"title":"[mvu_plot][规则层] 游侠-驯兽师","sourceId":"WB-RULE-CLS-028"},"5028":{"title":"[mvu_plot][规则层] 游侠-妖精漫游者","sourceId":"WB-RULE-CLS-029"},"5029":{"title":"[mvu_plot][规则层] 游侠-幽域追猎者","sourceId":"WB-RULE-CLS-030"},"5030":{"title":"[mvu_plot][规则层] 游侠-猎人","sourceId":"WB-RULE-CLS-031"},"5031":{"title":"[mvu_plot][规则层] 游荡者-诡术师","sourceId":"WB-RULE-CLS-032"},"5032":{"title":"[mvu_plot][规则层] 游荡者-刺客","sourceId":"WB-RULE-CLS-033"},"5033":{"title":"[mvu_plot][规则层] 游荡者-魂刃","sourceId":"WB-RULE-CLS-034"},"5034":{"title":"[mvu_plot][规则层] 游荡者-盗贼","sourceId":"WB-RULE-CLS-035"},"5035":{"title":"[mvu_plot][规则层] 术士-畸变术法","sourceId":"WB-RULE-CLS-036"},"5036":{"title":"[mvu_plot][规则层] 术士-时械术法","sourceId":"WB-RULE-CLS-037"},"5037":{"title":"[mvu_plot][规则层] 术士-龙族术法","sourceId":"WB-RULE-CLS-038"},"5038":{"title":"[mvu_plot][规则层] 术士-狂野术法","sourceId":"WB-RULE-CLS-039"},"5039":{"title":"[mvu_plot][规则层] 术士-超魔法选项","sourceId":"WB-RULE-CLS-040"},"5040":{"title":"[mvu_plot][规则层] 魔契师-魔能祈唤选项","sourceId":"WB-RULE-CLS-041"},"5041":{"title":"[mvu_plot][规则层] 魔契师-至高妖精宗主","sourceId":"WB-RULE-CLS-042"},"5042":{"title":"[mvu_plot][规则层] 魔契师-天界宗主","sourceId":"WB-RULE-CLS-043"},"5043":{"title":"[mvu_plot][规则层] 魔契师-邪魔宗主","sourceId":"WB-RULE-CLS-044"},"5044":{"title":"[mvu_plot][规则层] 魔契师-旧日支配者宗主","sourceId":"WB-RULE-CLS-045"},"5045":{"title":"[mvu_plot][规则层] 法师-防护师","sourceId":"WB-RULE-CLS-046"},"5046":{"title":"[mvu_plot][规则层] 法师-预言师","sourceId":"WB-RULE-CLS-047"},"5047":{"title":"[mvu_plot][规则层] 法师-塑能师","sourceId":"WB-RULE-CLS-048"},"5048":{"title":"[mvu_plot][规则层] 法师-幻术师","sourceId":"WB-RULE-CLS-049"},"5049":{"title":"[mvu_plot][规则层] 术士-咒火术法","sourceId":"WB-RULE-CLS-050"},"5050":{"title":"[mvu_plot][规则层] 法师-剑咏者","sourceId":"WB-RULE-CLS-051"},"5051":{"title":"[mvu_plot][规则层] 游荡者-三神门徒","sourceId":"WB-RULE-CLS-052"},"5052":{"title":"[mvu_plot][规则层] 游侠-凛冬行者","sourceId":"WB-RULE-CLS-053"},"5053":{"title":"[mvu_plot][规则层] 圣武士-巨灵贵族之誓","sourceId":"WB-RULE-CLS-054"},"5054":{"title":"[mvu_plot][规则层] 战士-旗将","sourceId":"WB-RULE-CLS-055"},"5055":{"title":"[mvu_plot][规则层] 牧师-知识领域","sourceId":"WB-RULE-CLS-056"},"5056":{"title":"[mvu_plot][规则层] 吟游诗人-皓月学院","sourceId":"WB-RULE-CLS-057"},"5057":{"title":"[mvu_plot][规则层] 奇械师","sourceId":"WB-RULE-CLS-058"},"5058":{"title":"[mvu_plot][规则层] 奇械师-炼金师","sourceId":"WB-RULE-CLS-059"},"5059":{"title":"[mvu_plot][规则层] 奇械师-装甲师","sourceId":"WB-RULE-CLS-060"},"5060":{"title":"[mvu_plot][规则层] 奇械师-魔炮师","sourceId":"WB-RULE-CLS-061"},"5061":{"title":"[mvu_plot][规则层] 奇械师-战地匠师","sourceId":"WB-RULE-CLS-062"},"5062":{"title":"[mvu_plot][规则层] 奇械师-制图师","sourceId":"WB-RULE-CLS-063"},"5063":{"title":"[mvu_plot][规则层] 吟游诗人","sourceId":"WB-RULE-CLS-064"},"5064":{"title":"[mvu_plot][规则层] 奇械师-苏生师","sourceId":"WB-RULE-CLS-065"},"5065":{"title":"[mvu_plot][规则层] 灵能使","sourceId":"WB-RULE-CLS-066"},"5066":{"title":"[mvu_plot][规则层] 灵能使-灵能才赋选项","sourceId":"WB-RULE-CLS-067"},"5067":{"title":"[mvu_plot][规则层] 灵能使法术列表","sourceId":"WB-RULE-CLS-068"},"5068":{"title":"[mvu_plot][规则层] 灵能使-蜕变使","sourceId":"WB-RULE-CLS-069"},"5069":{"title":"[mvu_plot][规则层] 灵能使-裂空使","sourceId":"WB-RULE-CLS-070"},"5070":{"title":"[mvu_plot][规则层] 灵能使-念动使","sourceId":"WB-RULE-CLS-071"},"5071":{"title":"[mvu_plot][规则层] 灵能使-传心使","sourceId":"WB-RULE-CLS-072"},"5072":{"title":"[mvu_plot][规则层] 吟游诗人-精魂学院","sourceId":"WB-RULE-CLS-073"},"5073":{"title":"[mvu_plot][规则层] 游荡者-鬼魅","sourceId":"WB-RULE-CLS-074"},"5074":{"title":"[mvu_plot][规则层] 术士-幽影术法","sourceId":"WB-RULE-CLS-075"},"5075":{"title":"[mvu_plot][规则层] 魔契师-咒剑宗主","sourceId":"WB-RULE-CLS-076"},"5076":{"title":"[mvu_plot][规则层] 魔契师-死灵宗主","sourceId":"WB-RULE-CLS-077"},"5077":{"title":"[mvu_plot][规则层] 牧师-坟墓领域","sourceId":"WB-RULE-CLS-078"},"5078":{"title":"[mvu_plot][规则层] 游侠-幽邃戍卫","sourceId":"WB-RULE-CLS-079"},"5079":{"title":"[mvu_plot][规则层] 牧师-奥秘领域","sourceId":"WB-RULE-CLS-080"},"5080":{"title":"[mvu_plot][规则层] 术士-先祖术法","sourceId":"WB-RULE-CLS-081"},"5081":{"title":"[mvu_plot][规则层] 法师-变化师","sourceId":"WB-RULE-CLS-082"},"5082":{"title":"[mvu_plot][规则层] 法师-惑控师","sourceId":"WB-RULE-CLS-083"},"5083":{"title":"[mvu_plot][规则层] 法师-死灵师","sourceId":"WB-RULE-CLS-084"},"5084":{"title":"[mvu_plot][规则层] 法师-咒法师","sourceId":"WB-RULE-CLS-085"},"5085":{"title":"[mvu_plot][规则层] 武僧-纹身武者","sourceId":"WB-RULE-CLS-086"},"5086":{"title":"[mvu_plot][规则层] 战士-魔射手","sourceId":"WB-RULE-CLS-087"},"5087":{"title":"[mvu_plot][规则层] 德鲁伊-恩护结社","sourceId":"WB-RULE-CLS-088"},"5088":{"title":"[mvu_plot][规则层] 战士-角斗士","sourceId":"WB-RULE-CLS-089"},"5089":{"title":"[mvu_plot][规则层] 术士-亵渎术法","sourceId":"WB-RULE-CLS-090"},"5090":{"title":"[mvu_plot][规则层] 魔契师-巫王宗主","sourceId":"WB-RULE-CLS-091"},"5091":{"title":"[mvu_plot][规则层] 野蛮人-灵卫道途 · 增强萨满（本卡改编）","sourceId":"WB-RULE-CLS-092"},"5092":{"title":"[mvu_plot][规则层] 野蛮人-风暴先驱道途","sourceId":"WB-RULE-CLS-093"},"5093":{"title":"[mvu_plot][规则层] 战士-骁骑士","sourceId":"WB-RULE-CLS-094"},"5094":{"title":"[mvu_plot][规则层] 武僧-秘酿宗 · 酒仙（本卡改编）","sourceId":"WB-RULE-CLS-095"},"5095":{"title":"[mvu_plot][规则层] 圣武士-破誓者","sourceId":"WB-RULE-CLS-096"},"5096":{"title":"[mvu_plot][规则层] 武僧-秘术武者","sourceId":"WB-RULE-CLS-097"},"5097":{"title":"[mvu_plot][规则层] 圣武士-护法之誓","sourceId":"WB-RULE-CLS-098"},"5098":{"title":"[mvu_plot][规则层] 游荡者-窃法者","sourceId":"WB-RULE-CLS-099"},"5099":{"title":"[mvu_plot][规则层] 魔契师-契灵宗主","sourceId":"WB-RULE-CLS-100"},"5100":{"title":"[mvu_plot][规则层] 牧师-瘟疫领域","sourceId":"WB-RULE-CLS-101"},"5101":{"title":"[mvu_plot][规则层] 德鲁伊-泰坦结社","sourceId":"WB-RULE-CLS-102"},"5102":{"title":"[mvu_plot][规则层] 术士-恶魔术法","sourceId":"WB-RULE-CLS-103"},"5103":{"title":"[mvu_plot][规则层] 战士-地狱骑士","sourceId":"WB-RULE-CLS-104"},"5105":{"title":"[mvu_plot][规则层] 魔契师-原初宗主","sourceId":"WB-RULE-CLS-106"},"5106":{"title":"[mvu_plot][规则层] 野蛮人-挽歌道途","sourceId":"WB-RULE-CLS-107"},"5107":{"title":"[mvu_plot][规则层] 武僧-猛毒武者","sourceId":"WB-RULE-CLS-108"},"5115":{"title":"[mvu_plot][规则层] 野蛮人-蔑法道途","sourceId":"WB-RULE-CLS-116"},"5116":{"title":"[mvu_plot][规则层] 吟游诗人-戏剧学院","sourceId":"WB-RULE-CLS-117"},"5117":{"title":"[mvu_plot][规则层] 牧师-天启领域","sourceId":"WB-RULE-CLS-118"},"5118":{"title":"[mvu_plot][规则层] 德鲁伊-共生结社","sourceId":"WB-RULE-CLS-119"},"5119":{"title":"[mvu_plot][规则层] 战士-英雄","sourceId":"WB-RULE-CLS-120"},"5120":{"title":"[mvu_plot][规则层] 武僧-天衡武者","sourceId":"WB-RULE-CLS-121"},"5121":{"title":"[mvu_plot][规则层] 圣武士-守护之誓","sourceId":"WB-RULE-CLS-122"},"5122":{"title":"[mvu_plot][规则层] 游侠-荒径守护者","sourceId":"WB-RULE-CLS-123"},"5123":{"title":"[mvu_plot][规则层] 游荡者-暗影潜行者","sourceId":"WB-RULE-CLS-124"},"5124":{"title":"[mvu_plot][规则层] 术士-饥欲之暗","sourceId":"WB-RULE-CLS-125"},"5125":{"title":"[mvu_plot][规则层] 魔契师-崇高猫猫庭","sourceId":"WB-RULE-CLS-126"},"5126":{"title":"[mvu_plot][规则层] 法师-司书","sourceId":"WB-RULE-CLS-127"},"5127":{"title":"[mvu_plot][规则层] 野蛮人-实验道途","sourceId":"WB-RULE-CLS-128"},"5128":{"title":"[mvu_plot][规则层] 吟游诗人-灵哨学院","sourceId":"WB-RULE-CLS-129"},"5129":{"title":"[mvu_plot][规则层] 牧师-丰收领域","sourceId":"WB-RULE-CLS-130"},"5130":{"title":"[mvu_plot][规则层] 德鲁伊-旧途结社","sourceId":"WB-RULE-CLS-131"},"5131":{"title":"[mvu_plot][规则层] 德鲁伊-柳艺结社","sourceId":"WB-RULE-CLS-132"},"5132":{"title":"[mvu_plot][规则层] 战士-陵墓守卫","sourceId":"WB-RULE-CLS-133"},"5133":{"title":"[mvu_plot][规则层] 武僧-疫瘴武者","sourceId":"WB-RULE-CLS-134"},"5134":{"title":"[mvu_plot][规则层] 圣武士-惩戒之誓","sourceId":"WB-RULE-CLS-135"},"5135":{"title":"[mvu_plot][规则层] 游侠-噩兆先驱","sourceId":"WB-RULE-CLS-136"},"5136":{"title":"[mvu_plot][规则层] 游荡者-罪人","sourceId":"WB-RULE-CLS-137"},"5137":{"title":"[mvu_plot][规则层] 魔契师-愚神宗主","sourceId":"WB-RULE-CLS-138"},"5138":{"title":"[mvu_plot][规则层] 魔契师-角之王宗主","sourceId":"WB-RULE-CLS-139"},"5139":{"title":"[mvu_plot][规则层] 法师-神秘学者","sourceId":"WB-RULE-CLS-140"},"5140":{"title":"[mvu_plot][规则层] 法师-贤者","sourceId":"WB-RULE-CLS-141"},"5141":{"title":"[mvu_plot][规则层] 铳士","sourceId":"WB-RULE-CLS-142"},"5142":{"title":"[mvu_plot][规则层] 铳士-战技选项","sourceId":"WB-RULE-CLS-143"},"5143":{"title":"[mvu_plot][规则层] 铳士-死瞳客","sourceId":"WB-RULE-CLS-144"},"5144":{"title":"[mvu_plot][规则层] 铳士-豪赌客","sourceId":"WB-RULE-CLS-145"},"5145":{"title":"[mvu_plot][规则层] 铳士-密间客","sourceId":"WB-RULE-CLS-146"},"5146":{"title":"[mvu_plot][规则层] 铳士-魔弹客","sourceId":"WB-RULE-CLS-147"},"5147":{"title":"[mvu_plot][规则层] 铳士-花枪客","sourceId":"WB-RULE-CLS-148"},"5148":{"title":"[mvu_plot][规则层] 铳士-白帽客","sourceId":"WB-RULE-CLS-149"},"5149":{"title":"[mvu_plot][规则层] 野蛮人-法师道途","sourceId":"WB-RULE-CLS-150"},"5150":{"title":"[mvu_plot][规则层] 战士-地城探险家","sourceId":"WB-RULE-CLS-151"},"5151":{"title":"[mvu_plot][规则层] 武僧-街霸武者","sourceId":"WB-RULE-CLS-152"},"5152":{"title":"[mvu_plot][规则层] 圣武士-狂欢之誓","sourceId":"WB-RULE-CLS-153"},"5153":{"title":"[mvu_plot][规则层] 游荡者-蛛网追猎者","sourceId":"WB-RULE-CLS-154"},"5154":{"title":"[mvu_plot][规则层] 魔契师-未来的你宗主","sourceId":"WB-RULE-CLS-155"},"5155":{"title":"[mvu_plot][规则层] 野蛮人-腹酿道途(5E)","sourceId":"WB-RULE-CLS-156"},"5156":{"title":"[mvu_plot][规则层] 吟游诗人-面具学院(5E)","sourceId":"WB-RULE-CLS-157"},"5157":{"title":"[mvu_plot][规则层] 德鲁伊-落英结社(5E)","sourceId":"WB-RULE-CLS-158"},"5158":{"title":"[mvu_plot][规则层] 战士-附灵(5E)","sourceId":"WB-RULE-CLS-159"},"5159":{"title":"[mvu_plot][规则层] 武僧-绵龙牧者(5E)","sourceId":"WB-RULE-CLS-160"},"5160":{"title":"[mvu_plot][规则层] 圣武士-川流之誓(5E)","sourceId":"WB-RULE-CLS-161"},"5161":{"title":"[mvu_plot][规则层] 游侠-侵蚀行者(5E)","sourceId":"WB-RULE-CLS-162"},"5162":{"title":"[mvu_plot][规则层] 游荡者-蜡艺师(5E)","sourceId":"WB-RULE-CLS-163"},"5163":{"title":"[mvu_plot][规则层] 术士-鬼之血脉(5E)","sourceId":"WB-RULE-CLS-164"},"5164":{"title":"[mvu_plot][规则层] 魔契师-灯笼宗主(5E)","sourceId":"WB-RULE-CLS-165"},"5165":{"title":"[mvu_plot][规则层] 法师-折纸魔法师(5E)","sourceId":"WB-RULE-CLS-166"},"5166":{"title":"[mvu_plot][规则层] 野蛮人-炼狱道途(5E)","sourceId":"WB-RULE-CLS-167"},"5167":{"title":"[mvu_plot][规则层] 吟游诗人-交易学院(5E)","sourceId":"WB-RULE-CLS-168"},"5168":{"title":"[mvu_plot][规则层] 牧师-宴饮领域(5E)","sourceId":"WB-RULE-CLS-169"},"5169":{"title":"[mvu_plot][规则层] 德鲁伊-巨龙结社(5E)","sourceId":"WB-RULE-CLS-170"},"5170":{"title":"[mvu_plot][规则层] 战士-钢隼(5E)","sourceId":"WB-RULE-CLS-171"},"5171":{"title":"[mvu_plot][规则层] 武僧-虚灵宗(5E)","sourceId":"WB-RULE-CLS-172"},"5172":{"title":"[mvu_plot][规则层] 圣武士-饮咒之誓(5E)","sourceId":"WB-RULE-CLS-173"},"5173":{"title":"[mvu_plot][规则层] 游侠-天鹏旅人(5E)","sourceId":"WB-RULE-CLS-174"},"5174":{"title":"[mvu_plot][规则层] 游荡者-残戮行医(5E)","sourceId":"WB-RULE-CLS-175"},"5175":{"title":"[mvu_plot][规则层] 术士-荒漠之魂(5E)","sourceId":"WB-RULE-CLS-176"},"5176":{"title":"[mvu_plot][规则层] 魔契师-众首宗主(5E)","sourceId":"WB-RULE-CLS-177"},"5177":{"title":"[mvu_plot][规则层] 法师-远古魔杖学(5E)","sourceId":"WB-RULE-CLS-178"},"5178":{"title":"[mvu_plot][规则层] 战士-紫龙骑士","sourceId":"WB-RULE-CLS-179"},"5179":{"title":"[mvu_plot][规则层] 邪狱使","sourceId":"WB-RULE-CLS-180"},"5180":{"title":"[mvu_plot][规则层] 邪狱使-禁令恩惠","sourceId":"WB-RULE-CLS-181"},"5181":{"title":"[mvu_plot][规则层] 邪狱使-筑灭师","sourceId":"WB-RULE-CLS-182"},"5182":{"title":"[mvu_plot][规则层] 邪狱使-狱言家","sourceId":"WB-RULE-CLS-183"},"5183":{"title":"[mvu_plot][规则层] 邪狱使-恐惧屠戮者","sourceId":"WB-RULE-CLS-184"},"5184":{"title":"[mvu_plot][规则层] 邪狱使-猩红骑士","sourceId":"WB-RULE-CLS-185"},"5185":{"title":"[mvu_plot][规则层] 邪狱使-影宗","sourceId":"WB-RULE-CLS-186"},"5186":{"title":"[mvu_plot][规则层] 德鲁伊-暗影结社(5E)","sourceId":"WB-RULE-CLS-187"},"5187":{"title":"[mvu_plot][规则层] 吟游诗人-暗影学院(5E)","sourceId":"WB-RULE-CLS-188"},"5188":{"title":"[mvu_plot][规则层] 牧师-监管领域(5E)","sourceId":"WB-RULE-CLS-189"},"5189":{"title":"[mvu_plot][规则层] 术士-织光者(5E)","sourceId":"WB-RULE-CLS-190"},"5190":{"title":"[mvu_plot][规则层] 魔契师-悲伤之母(5E)","sourceId":"WB-RULE-CLS-191"},"5191":{"title":"[mvu_plot][规则层] 法师-暗影(5E)","sourceId":"WB-RULE-CLS-192"},"5192":{"title":"[mvu_plot][规则层] 牧师-暗影领域(5E)","sourceId":"WB-RULE-CLS-193"},"5193":{"title":"[mvu_plot][规则层] 野蛮人-噬影徒(5E)","sourceId":"WB-RULE-CLS-194"},"5194":{"title":"[mvu_plot][规则层] 游荡者-缚影使(5E)","sourceId":"WB-RULE-CLS-195"},"5195":{"title":"[mvu_plot][规则层] 武僧-先知宗(5E)","sourceId":"WB-RULE-CLS-196"},"5196":{"title":"[mvu_plot][规则层] 德鲁伊-守望结社(5E)","sourceId":"WB-RULE-CLS-197"},"5197":{"title":"[mvu_plot][规则层] 魔契师-猎食者(5E)","sourceId":"WB-RULE-CLS-198"},"5198":{"title":"[mvu_plot][规则层] 法师-地脉魔法(5E)","sourceId":"WB-RULE-CLS-199"},"5199":{"title":"[mvu_plot][规则层] 战士-法外狂徒(5E)","sourceId":"WB-RULE-CLS-200"},"5200":{"title":"[mvu_plot][规则层] 吟游诗人-旅路学院(5E)","sourceId":"WB-RULE-CLS-201"},"5201":{"title":"[mvu_plot][规则层] 牧师-团队领域(5E)","sourceId":"WB-RULE-CLS-202"},"5202":{"title":"[mvu_plot][规则层] 牧师-黑夜领域(5E)","sourceId":"WB-RULE-CLS-203"},"5203":{"title":"[mvu_plot][规则层] 野蛮人-腐鸦道途(5E)","sourceId":"WB-RULE-CLS-204"},"5204":{"title":"[mvu_plot][规则层] 吟游诗人-安魂学院(5E)","sourceId":"WB-RULE-CLS-205"},"5205":{"title":"[mvu_plot][规则层] 牧师-审判领域(5E)","sourceId":"WB-RULE-CLS-206"},"5206":{"title":"[mvu_plot][规则层] 战士-破锋者(5E)","sourceId":"WB-RULE-CLS-207"},"5207":{"title":"[mvu_plot][规则层] 圣武士-狂热之誓(5E)","sourceId":"WB-RULE-CLS-208"},"5208":{"title":"[mvu_plot][规则层] 游荡者-厄运使者(5E)","sourceId":"WB-RULE-CLS-209"},"5209":{"title":"[mvu_plot][规则层] 野蛮人-巨像道途(5E)","sourceId":"WB-RULE-CLS-210"},"5210":{"title":"[mvu_plot][规则层] 吟游诗人-悲剧学院(5E)","sourceId":"WB-RULE-CLS-211"},"5211":{"title":"[mvu_plot][规则层] 牧师-月亮领域(5E)","sourceId":"WB-RULE-CLS-212"},"5212":{"title":"[mvu_plot][规则层] 牧师-鲜血领域(5E)","sourceId":"WB-RULE-CLS-213"},"5213":{"title":"[mvu_plot][规则层] 德鲁伊-枯朽结社(5E)","sourceId":"WB-RULE-CLS-214"},"5214":{"title":"[mvu_plot][规则层] 武僧-钴魂宗(5E)","sourceId":"WB-RULE-CLS-215"},"5215":{"title":"[mvu_plot][规则层] 圣武士-远洋之誓(5E)","sourceId":"WB-RULE-CLS-216"},"5216":{"title":"[mvu_plot][规则层] 法师-血魔法(5E)","sourceId":"WB-RULE-CLS-217"},"5217":{"title":"[mvu_plot][规则层] 术士-符文之子(5E)","sourceId":"WB-RULE-CLS-218"},"5218":{"title":"[mvu_plot][规则层] 血猎手","sourceId":"WB-RULE-CLS-219"},"5219":{"title":"[mvu_plot][规则层] 血猎手-血咒","sourceId":"WB-RULE-CLS-220"},"5220":{"title":"[mvu_plot][规则层] 血猎手-弑灵圣约","sourceId":"WB-RULE-CLS-221"},"5221":{"title":"[mvu_plot][规则层] 血猎手-化狼圣约","sourceId":"WB-RULE-CLS-222"},"5222":{"title":"[mvu_plot][规则层] 血猎手-突变圣约","sourceId":"WB-RULE-CLS-223"},"5223":{"title":"[mvu_plot][规则层] 血猎手-渎魂圣约","sourceId":"WB-RULE-CLS-224"},"5224":{"title":"[mvu_plot][规则层] 战士-回音骑士(5E)","sourceId":"WB-RULE-CLS-225"},"5225":{"title":"[mvu_plot][规则层] 法师-时间魔法(5E)","sourceId":"WB-RULE-CLS-226"},"5226":{"title":"[mvu_plot][规则层] 法师-重力魔法(5E)","sourceId":"WB-RULE-CLS-227"},"5227":{"title":"[mvu_plot][规则层] 武僧-永亡宗(5E)","sourceId":"WB-RULE-CLS-228"},"5228":{"title":"[mvu_plot][规则层] 圣武士-王冠之誓(5E)","sourceId":"WB-RULE-CLS-229"},"5229":{"title":"[mvu_plot][规则层] 魔契师-不朽者宗主(5E)","sourceId":"WB-RULE-CLS-230"},"5230":{"title":"[mvu_plot][规则层] 野蛮人-战狂道途(5E)","sourceId":"WB-RULE-CLS-231"},"5231":{"title":"[mvu_plot][规则层] 术士-月之术法(5E)","sourceId":"WB-RULE-CLS-232"},"5232":{"title":"[mvu_plot][规则层] 野蛮人-先祖守卫道途(5E)","sourceId":"WB-RULE-CLS-233"},"5234":{"title":"[mvu_plot][规则层] 吟游诗人-剑舞学院(5E)","sourceId":"WB-RULE-CLS-235"},"5235":{"title":"[mvu_plot][规则层] 吟游诗人-低语学院(5E)","sourceId":"WB-RULE-CLS-236"},"5236":{"title":"[mvu_plot][规则层] 牧师-锻造领域(5E)","sourceId":"WB-RULE-CLS-237"},"5238":{"title":"[mvu_plot][规则层] 德鲁伊-梦境结社(5E)","sourceId":"WB-RULE-CLS-239"},"5239":{"title":"[mvu_plot][规则层] 德鲁伊-牧人结社(5E)","sourceId":"WB-RULE-CLS-240"},"5240":{"title":"[mvu_plot][规则层] 战士-武士(5E)","sourceId":"WB-RULE-CLS-241"},"5241":{"title":"[mvu_plot][规则层] 武僧-日魂宗(5E)","sourceId":"WB-RULE-CLS-242"},"5242":{"title":"[mvu_plot][规则层] 武僧-剑圣宗(5E)","sourceId":"WB-RULE-CLS-243"},"5243":{"title":"[mvu_plot][规则层] 圣武士-征服之誓(5E)","sourceId":"WB-RULE-CLS-244"},"5244":{"title":"[mvu_plot][规则层] 圣武士-救赎之誓(5E)","sourceId":"WB-RULE-CLS-245"},"5245":{"title":"[mvu_plot][规则层] 游侠-边界行者(5E)","sourceId":"WB-RULE-CLS-246"},"5246":{"title":"[mvu_plot][规则层] 游侠-怪物杀手(5E)","sourceId":"WB-RULE-CLS-247"},"5247":{"title":"[mvu_plot][规则层] 游侠-集群牧者(5E)","sourceId":"WB-RULE-CLS-248"},"5248":{"title":"[mvu_plot][规则层] 游荡者-调查员(5E)","sourceId":"WB-RULE-CLS-249"},"5249":{"title":"[mvu_plot][规则层] 游荡者-策士(5E)","sourceId":"WB-RULE-CLS-250"},"5250":{"title":"[mvu_plot][规则层] 游荡者-斥候(5E)","sourceId":"WB-RULE-CLS-251"},"5251":{"title":"[mvu_plot][规则层] 游荡者-风流剑客(5E)","sourceId":"WB-RULE-CLS-252"},"5252":{"title":"[mvu_plot][规则层] 术士-神圣之魂(5E)","sourceId":"WB-RULE-CLS-253"},"5253":{"title":"[mvu_plot][规则层] 术士-风暴术法(5E)","sourceId":"WB-RULE-CLS-254"},"5254":{"title":"[mvu_plot][规则层] 法师-战争魔法(5E)","sourceId":"WB-RULE-CLS-255"},"5255":{"title":"[mvu_plot][规则层] 野蛮人-狂野魔法道途(5E)","sourceId":"WB-RULE-CLS-256"},"5256":{"title":"[mvu_plot][规则层] 野蛮人-野兽道途(5E)","sourceId":"WB-RULE-CLS-257"},"5257":{"title":"[mvu_plot][规则层] 吟游诗人-创造学院(5E)","sourceId":"WB-RULE-CLS-258"},"5258":{"title":"[mvu_plot][规则层] 吟游诗人-雄辩学院(5E)","sourceId":"WB-RULE-CLS-259"},"5259":{"title":"[mvu_plot][规则层] 牧师-秩序领域(5E)","sourceId":"WB-RULE-CLS-260"},"5260":{"title":"[mvu_plot][规则层] 牧师-和平领域(5E)","sourceId":"WB-RULE-CLS-261"},"5261":{"title":"[mvu_plot][规则层] 牧师-暮光领域(5E)","sourceId":"WB-RULE-CLS-262"},"5262":{"title":"[mvu_plot][规则层] 德鲁伊-孢子结社(5E)","sourceId":"WB-RULE-CLS-263"},"5263":{"title":"[mvu_plot][规则层] 德鲁伊-野火结社(5E)","sourceId":"WB-RULE-CLS-264"},"5264":{"title":"[mvu_plot][规则层] 战士-符文骑士(5E)","sourceId":"WB-RULE-CLS-265"},"5265":{"title":"[mvu_plot][规则层] 武僧-星我宗(5E)","sourceId":"WB-RULE-CLS-266"},"5266":{"title":"[mvu_plot][规则层] 圣武士-守望之誓(5E)","sourceId":"WB-RULE-CLS-267"},"5267":{"title":"[mvu_plot][规则层] 魔契师-深海意志宗主(5E)","sourceId":"WB-RULE-CLS-268"},"5268":{"title":"[mvu_plot][规则层] 魔契师-巨灵宗主(5E)","sourceId":"WB-RULE-CLS-269"},"5269":{"title":"[mvu_plot][规则层] 法师-书士会(5E)","sourceId":"WB-RULE-CLS-270"},"5270":{"title":"[mvu_plot][规则层] 游侠-龙兽守卫(5E)","sourceId":"WB-RULE-CLS-271"},"5271":{"title":"[mvu_plot][规则层] 武僧-神龙宗(5E)","sourceId":"WB-RULE-CLS-272"},"5272":{"title":"[mvu_plot][规则层] 野蛮人-巨人道途(5E)","sourceId":"WB-RULE-CLS-273"},"5274":{"title":"[mvu_plot][规则层] 野蛮人","sourceId":"WB-RULE-CLS-275"},"5275":{"title":"[mvu_plot][规则层] 战士","sourceId":"WB-RULE-CLS-276"},"5276":{"title":"[mvu_plot][规则层] 武僧","sourceId":"WB-RULE-CLS-277"},"5277":{"title":"[mvu_plot][规则层] 游荡者","sourceId":"WB-RULE-CLS-278"},"5278":{"title":"[mvu_plot][规则层] 牧师","sourceId":"WB-RULE-CLS-279"},"5279":{"title":"[mvu_plot][规则层] 德鲁伊","sourceId":"WB-RULE-CLS-280"},"5280":{"title":"[mvu_plot][规则层] 圣武士","sourceId":"WB-RULE-CLS-281"},"5281":{"title":"[mvu_plot][规则层] 游侠","sourceId":"WB-RULE-CLS-282"},"5282":{"title":"[mvu_plot][规则层] 术士","sourceId":"WB-RULE-CLS-283"},"5283":{"title":"[mvu_plot][规则层] 魔契师","sourceId":"WB-RULE-CLS-284"},"5284":{"title":"[mvu_plot][规则层] 法师","sourceId":"WB-RULE-CLS-285"},"5285":{"title":"[mvu_plot][规则层] 牧师-欧柯塔: 团结领域(5E)","sourceId":"WB-RULE-CLS-286"},"5286":{"title":"[mvu_plot][规则层] 牧师-罗纳斯: 力量领域(5E)","sourceId":"WB-RULE-CLS-287"},"5287":{"title":"[mvu_plot][规则层] 牧师-芭图: 野心领域(5E)","sourceId":"WB-RULE-CLS-288"},"5288":{"title":"[mvu_plot][规则层] 牧师-哈佐蕾: 热忱领域","sourceId":"WB-RULE-CLS-289"},"5289":{"title":"[mvu_plot][规则层] 术士-烈焰士","sourceId":"WB-RULE-CLS-290"},"5291":{"title":"[mvu_plot][规则层] 死灵领主","sourceId":"WB-RULE-CLS-292"},"5292":{"title":"[mvu_plot][规则层] 牧师-风暴领域","sourceId":"WB-RULE-CLS-293"},"5293":{"title":"[mvu_plot][规则层] 牧师-自然领域","sourceId":"WB-RULE-CLS-294"},"5294":{"title":"[mvu_plot][规则层] 牧师-死亡领域","sourceId":"WB-RULE-CLS-295"},"5295":{"title":"[mvu_plot][规则层] 武僧-散打宗","sourceId":"WB-RULE-CLS-296"},"5296":{"title":"[mvu_plot][规则层] 武僧-暗影宗","sourceId":"WB-RULE-CLS-297"},"5297":{"title":"[mvu_plot][规则层] 魔契师-第一吸血鬼宗主","sourceId":"WB-RULE-CLS-298"},"5298":{"title":"[mvu_plot][规则层] 魔契师-寄生宗主","sourceId":"WB-RULE-CLS-299"},"5299":{"title":"[mvu_plot][规则层] 战士-活体兵器","sourceId":"WB-RULE-CLS-300"},"5300":{"title":"[mvu_plot][规则层] 战士-深渊叛徒","sourceId":"WB-RULE-CLS-301"},"5301":{"title":"[mvu_plot][规则层] 圣武士-瘟疫之誓","sourceId":"WB-RULE-CLS-302"},"5302":{"title":"[mvu_plot][规则层] 圣武士-黑锋之誓 · 死亡骑士","sourceId":"WB-RULE-CLS-303"},"5303":{"title":"[mvu_plot][规则层] 圣武士-圣光之誓 · 神圣骑士","sourceId":"WB-RULE-CLS-304"},"5304":{"title":"[mvu_plot][规则层] 法师-魔法飞弹学派","sourceId":"WB-RULE-CLS-305"},"5305":{"title":"[mvu_plot][规则层] 牧师-戒律领域","sourceId":"WB-RULE-CLS-306"},"5306":{"title":"[mvu_plot][规则层] 牧师-巨龙领域","sourceId":"WB-RULE-CLS-307"},"5307":{"title":"[mvu_plot][规则层] 牧师-心智领域","sourceId":"WB-RULE-CLS-308"},"5308":{"title":"[mvu_plot][规则层] 游荡者-公路悍匪","sourceId":"WB-RULE-CLS-309"},"5309":{"title":"[mvu_plot][规则层] 游荡者-瘟疫医生（本卡改编）","sourceId":"WB-RULE-CLS-310"},"5310":{"title":"[mvu_plot][规则层] 游荡者-万能牌","sourceId":"WB-RULE-CLS-311"},"5311":{"title":"[mvu_plot][规则层] 游荡者-幸运儿","sourceId":"WB-RULE-CLS-312"},"5313":{"title":"[mvu_plot][规则层] 野蛮人-元素道途 · 元素萨满","sourceId":"WB-RULE-CLS-314"},"5314":{"title":"[mvu_plot][规则层] 归档-5314","sourceId":"WB-RULE-CLS-315"},"5315":{"title":"[mvu_plot][规则层] 野蛮人-深海道途","sourceId":"WB-RULE-CLS-316"},"5316":{"title":"[mvu_plot][规则层] 游侠-绿林幽魂","sourceId":"WB-RULE-CLS-317"},"5318":{"title":"[mvu_plot][规则层] 游侠-恶魔猎手","sourceId":"WB-RULE-CLS-319"},"5319":{"title":"[mvu_plot][规则层] 游侠-陷阱大师","sourceId":"WB-RULE-CLS-320"},"5320":{"title":"[mvu_plot][规则层] 吟游诗人-料理学院","sourceId":"WB-RULE-CLS-321"},"5321":{"title":"[mvu_plot][规则层] 吟游诗人-挽歌学院","sourceId":"WB-RULE-CLS-322"},"5322":{"title":"[mvu_plot][规则层] 术士-海魂术法","sourceId":"WB-RULE-CLS-323"},"5323":{"title":"[mvu_plot][规则层] 术士-凤凰血脉","sourceId":"WB-RULE-CLS-324"},"5324":{"title":"[mvu_plot][规则层] 德鲁伊-突变结社","sourceId":"WB-RULE-CLS-325"},"5325":{"title":"[mvu_plot][规则层] 德鲁伊-都市结社","sourceId":"WB-RULE-CLS-326"},"5326":{"title":"[mvu_plot][规则层] 德鲁伊-熔锻结社","sourceId":"WB-RULE-CLS-327"},"5327":{"title":"[mvu_plot][规则层] 归档-5327","sourceId":"WB-RULE-CLS-328"},"5328":{"title":"[mvu_plot][规则层] 武僧-活体兵器宗","sourceId":"WB-RULE-CLS-329"},"5329":{"title":"[mvu_plot][规则层] 奇械师-锻魂师","sourceId":"WB-RULE-CLS-330"},"5330":{"title":"[mvu_plot][规则层] 奇械师-离经叛道者","sourceId":"WB-RULE-CLS-331"},"5340":{"title":"[mvu_plot][规则层] 死灵领主-苍白主宰","sourceId":"WB-RULE-CLS-341"},"5341":{"title":"[mvu_plot][规则层] 死灵领主-骨匠织骸","sourceId":"WB-RULE-CLS-342"},"5342":{"title":"[mvu_plot][规则层] 死灵领主-噬魂使","sourceId":"WB-RULE-CLS-343"},"5343":{"title":"[mvu_plot][规则层] 死灵领主-法老秘仪","sourceId":"WB-RULE-CLS-344"}},"classes":{"奇械师":{"id":5057,"name":"奇械师","extras":[]},"吟游诗人":{"id":5063,"name":"吟游诗人","extras":[]},"灵能师":{"id":5065,"name":"灵能师","extras":[[5066,2],[5067,1]]},"灵能使":{"id":5065,"name":"灵能师","extras":[[5066,2],[5067,1]]},"枪手":{"id":5141,"name":"枪手","extras":[[5142,2]]},"铳士":{"id":5141,"name":"枪手","extras":[[5142,2]]},"地狱骑士":{"id":5179,"name":"地狱骑士","extras":[[5180,2]]},"邪狱使":{"id":5179,"name":"地狱骑士","extras":[[5180,2]]},"血猎手":{"id":5218,"name":"血猎手","extras":[[5219,1]]},"野蛮人":{"id":5274,"name":"野蛮人","extras":[]},"战士":{"id":5275,"name":"战士","extras":[]},"武僧":{"id":5276,"name":"武僧","extras":[]},"游荡者":{"id":5277,"name":"游荡者","extras":[]},"牧师":{"id":5278,"name":"牧师","extras":[]},"德鲁伊":{"id":5279,"name":"德鲁伊","extras":[]},"圣武士":{"id":5280,"name":"圣武士","extras":[]},"游侠":{"id":5281,"name":"游侠","extras":[]},"术士":{"id":5282,"name":"术士","extras":[[5039,2]]},"邪术师":{"id":5283,"name":"邪术师","extras":[[5040,1]]},"魔契师":{"id":5283,"name":"邪术师","extras":[[5040,1]]},"法师":{"id":5284,"name":"法师","extras":[]},"死灵领主":{"id":5291,"name":"死灵领主","extras":[]}},"subs":{"邪术师::邪魔宗主":{"id":5043,"min":3},"邪术师::旧日支配者":{"id":5044,"min":3},"邪术师::至高妖精":{"id":5041,"min":3},"邪术师::咒剑宗主（XGE）":{"id":5075,"min":3},"邪术师::天界宗主（XGE）":{"id":5042,"min":3},"邪术师::不死宗主（VRGR）":{"id":5076,"min":3},"邪术师::巨灵宗主（TCE）":{"id":5268,"min":3},"邪术师::深海宗主（TCE）":{"id":5267,"min":3},"邪术师::不朽宗主（SCAG）":{"id":5229,"min":3},"邪术师::第一吸血鬼宗主（Grim Hollow）":{"id":5297,"min":1},"邪术师::寄生宗主（Grim Hollow）":{"id":5298,"min":1},"邪术师::遗神邪术师（遗神契主 · Arcana Unleashed 2026）":{"id":5099,"min":3},"邪术师::巫王宗主（UA 2025）":{"id":5090,"min":3},"邪术师::未来的你宗主（Valda’s）":{"id":5154,"min":3},"邪术师::群灵宗主（Griffon’s Saddlebag）":{"id":5176,"min":3},"邪术师::大愚者宗主（Crooked Moon）":{"id":5137,"min":3},"邪术师::原初宗主（元素混沌）":{"id":5105,"min":3},"邪术师::角之王宗主（Crooked Moon）":{"id":5138,"min":3},"邪术师::咒剑宗主":{"id":5075,"min":3},"邪术师::天界宗主":{"id":5042,"min":3},"邪术师::不死宗主":{"id":5076,"min":3},"邪术师::巨灵宗主":{"id":5268,"min":3},"邪术师::深海宗主":{"id":5267,"min":3},"邪术师::不朽宗主":{"id":5229,"min":3},"邪术师::第一吸血鬼宗主":{"id":5297,"min":1},"邪术师::寄生宗主":{"id":5298,"min":1},"邪术师::遗神邪术师":{"id":5099,"min":3},"邪术师::巫王宗主":{"id":5090,"min":3},"邪术师::未来的你宗主":{"id":5154,"min":3},"邪术师::群灵宗主":{"id":5176,"min":3},"邪术师::大愚者宗主":{"id":5137,"min":3},"邪术师::原初宗主":{"id":5105,"min":3},"邪术师::角之王宗主":{"id":5138,"min":3},"战士::战斗大师":{"id":5017,"min":3},"战士::奥法骑士":{"id":5019,"min":3},"战士::冠军勇士":{"id":5018,"min":3},"战士::符文骑士（TCE）":{"id":5264,"min":3},"战士::回音骑士（EGW）":{"id":5224,"min":3},"战士::灵能武士（TCE）":{"id":5020,"min":3},"战士::武士（XGE）":{"id":5240,"min":3},"战士::魔射手（XGE）":{"id":5086,"min":3},"战士::骑兵（XGE）":{"id":5093,"min":3},"战士::紫龙骑士 / 旗手（SCAG）":{"id":5178,"min":3},"战士::活体兵器（Grim Hollow）":{"id":5299,"min":3},"战士::深渊叛徒（LoL 比尔吉沃特）":{"id":5300,"min":3},"战士::角斗士（UA 2025）":{"id":5088,"min":3},"战士::古冢守卫（Crooked Moon）":{"id":5132,"min":3},"战士::旗将（费伦英雄 2025）":{"id":5054,"min":3},"战士::地狱骑士（炼狱冠军）":{"id":5103,"min":3},"战士::符文骑士":{"id":5264,"min":3},"战士::回音骑士":{"id":5224,"min":3},"战士::灵能武士":{"id":5020,"min":3},"战士::武士":{"id":5240,"min":3},"战士::魔射手":{"id":5086,"min":3},"战士::骑兵":{"id":5093,"min":3},"战士::紫龙骑士":{"id":5178,"min":3},"战士::活体兵器":{"id":5299,"min":3},"战士::深渊叛徒":{"id":5300,"min":3},"战士::角斗士":{"id":5088,"min":3},"战士::古冢守卫":{"id":5132,"min":3},"战士::旗将":{"id":5054,"min":3},"战士::地狱骑士":{"id":5103,"min":3},"圣武士::复仇之誓":{"id":5026,"min":3},"圣武士::奉献之誓":{"id":5023,"min":3},"圣武士::古贤之誓":{"id":5025,"min":3},"圣武士::破誓者":{"id":5095,"min":3},"圣武士::征服之誓（XGE）":{"id":5243,"min":3},"圣武士::救赎之誓（XGE）":{"id":5244,"min":3},"圣武士::守望之誓（TCE）":{"id":5266,"min":3},"圣武士::荣耀之誓（TCE）":{"id":5024,"min":3},"圣武士::王冠之誓（SCAG）":{"id":5228,"min":3},"圣武士::公海之誓（TDCSR）":{"id":5215,"min":3},"圣武士::狂热之誓（Grim Hollow）":{"id":5207,"min":3},"圣武士::瘟疫之誓（Grim Hollow）":{"id":5301,"min":3},"圣武士::黑锋之誓 · 死亡骑士（D&D×WoW 2026）":{"id":5302,"min":3},"圣武士::圣光之誓 · 神圣骑士（D&D×WoW 2026）":{"id":5303,"min":3},"圣武士::贵族巨灵之誓（费伦英雄 2025）":{"id":5053,"min":3},"圣武士::狂欢之誓（Valda’s）":{"id":5152,"min":3},"圣武士::噬魔之誓（Griffon’s Saddlebag）":{"id":5172,"min":3},"圣武士::法卫之誓（护法之誓 · Arcana Unleashed 2026）":{"id":5097,"min":3},"圣武士::惩戒之誓（Crooked Moon）":{"id":5134,"min":3},"圣武士::征服之誓":{"id":5243,"min":3},"圣武士::救赎之誓":{"id":5244,"min":3},"圣武士::守望之誓":{"id":5266,"min":3},"圣武士::荣耀之誓":{"id":5024,"min":3},"圣武士::王冠之誓":{"id":5228,"min":3},"圣武士::公海之誓":{"id":5215,"min":3},"圣武士::狂热之誓":{"id":5207,"min":3},"圣武士::瘟疫之誓":{"id":5301,"min":3},"圣武士::黑锋之誓 · 死亡骑士":{"id":5302,"min":3},"圣武士::圣光之誓 · 神圣骑士":{"id":5303,"min":3},"圣武士::贵族巨灵之誓":{"id":5053,"min":3},"圣武士::狂欢之誓":{"id":5152,"min":3},"圣武士::噬魔之誓":{"id":5172,"min":3},"圣武士::法卫之誓":{"id":5097,"min":3},"圣武士::惩戒之誓":{"id":5134,"min":3},"法师::塑能学派":{"id":5047,"min":3},"法师::预言学派":{"id":5046,"min":3},"法师::防护学派":{"id":5045,"min":3},"法师::死灵学派":{"id":5083,"min":3},"法师::咏刃学派（TCE/SCAG）":{"id":5050,"min":3},"法师::时魔法（EGW）":{"id":5225,"min":3},"法师::重力魔法（EGW）":{"id":5226,"min":3},"法师::战争魔法（XGE）":{"id":5254,"min":3},"法师::抄录师（TCE）":{"id":5269,"min":3},"法师::咒法学派（PHB）":{"id":5084,"min":3},"法师::惑控学派（PHB）":{"id":5082,"min":3},"法师::幻术学派（PHB）":{"id":5048,"min":3},"法师::变化学派（PHB）":{"id":5081,"min":3},"法师::血魔法（TDCSR）":{"id":5216,"min":3},"法师::魔法飞弹学派（Valda’s）":{"id":5304,"min":2},"法师::神秘学者（Crooked Moon）":{"id":5139,"min":3},"法师::贤者（Crooked Moon）":{"id":5140,"min":3},"法师::咏刃学派":{"id":5050,"min":3},"法师::时魔法":{"id":5225,"min":3},"法师::重力魔法":{"id":5226,"min":3},"法师::战争魔法":{"id":5254,"min":3},"法师::抄录师":{"id":5269,"min":3},"法师::咒法学派":{"id":5084,"min":3},"法师::惑控学派":{"id":5082,"min":3},"法师::幻术学派":{"id":5048,"min":3},"法师::变化学派":{"id":5081,"min":3},"法师::血魔法":{"id":5216,"min":3},"法师::魔法飞弹学派":{"id":5304,"min":2},"法师::神秘学者":{"id":5139,"min":3},"法师::贤者":{"id":5140,"min":3},"牧师::生命领域":{"id":5009,"min":3},"牧师::光明领域":{"id":5010,"min":3},"牧师::风暴领域":{"id":5292,"min":1},"牧师::诡术领域":{"id":5011,"min":3},"牧师::战争领域":{"id":5012,"min":3},"牧师::暮光领域（TCE）":{"id":5261,"min":3},"牧师::和平领域（TCE）":{"id":5260,"min":3},"牧师::坟墓领域（XGE）":{"id":5077,"min":3},"牧师::锻造领域（XGE）":{"id":5236,"min":3},"牧师::秩序领域（TCE）":{"id":5259,"min":3},"牧师::奥秘领域（SCAG）":{"id":5079,"min":3},"牧师::知识领域（PHB）":{"id":5055,"min":3},"牧师::自然领域（PHB）":{"id":5293,"min":1},"牧师::死亡领域（DMG）":{"id":5294,"min":1},"牧师::血之领域（TDCSR）":{"id":5212,"min":3},"牧师::月之领域（TDCSR）":{"id":5211,"min":3},"牧师::暗影领域（D&D×WoW 2026）":{"id":5192,"min":3},"牧师::戒律领域（D&D×WoW 2026）":{"id":5305,"min":3},"牧师::野心领域（阿芒凯）":{"id":5287,"min":3},"牧师::团结领域（阿芒凯）":{"id":5285,"min":3},"牧师::力量领域（阿芒凯）":{"id":5286,"min":3},"牧师::狂热领域（阿芒凯）":{"id":5288,"min":3},"牧师::巨龙领域（Valda’s）":{"id":5306,"min":3},"牧师::心智领域（Exploring Eberron）":{"id":5307,"min":1},"牧师::社群领域（Humblewood）":{"id":5201,"min":3},"牧师::瘟疫领域（腐朽神职）":{"id":5100,"min":3},"牧师::丰收领域（Crooked Moon）":{"id":5129,"min":3},"牧师::暮光领域":{"id":5261,"min":3},"牧师::和平领域":{"id":5260,"min":3},"牧师::坟墓领域":{"id":5077,"min":3},"牧师::锻造领域":{"id":5236,"min":3},"牧师::秩序领域":{"id":5259,"min":3},"牧师::奥秘领域":{"id":5079,"min":3},"牧师::知识领域":{"id":5055,"min":3},"牧师::自然领域":{"id":5293,"min":1},"牧师::死亡领域":{"id":5294,"min":1},"牧师::血之领域":{"id":5212,"min":3},"牧师::月之领域":{"id":5211,"min":3},"牧师::暗影领域":{"id":5192,"min":3},"牧师::戒律领域":{"id":5305,"min":3},"牧师::野心领域":{"id":5287,"min":3},"牧师::团结领域":{"id":5285,"min":3},"牧师::力量领域":{"id":5286,"min":3},"牧师::狂热领域":{"id":5288,"min":3},"牧师::巨龙领域":{"id":5306,"min":3},"牧师::心智领域":{"id":5307,"min":1},"牧师::社群领域":{"id":5201,"min":3},"牧师::瘟疫领域":{"id":5100,"min":3},"牧师::丰收领域":{"id":5129,"min":3},"游荡者::刺客":{"id":5032,"min":3},"游荡者::盗贼":{"id":5034,"min":3},"游荡者::诡术师":{"id":5031,"min":3},"游荡者::浪客/剑客（XGE）":{"id":5251,"min":3},"游荡者::魂刃（TCE）":{"id":5033,"min":3},"游荡者::幻影（TCE）":{"id":5073,"min":3},"游荡者::审讯者（XGE）":{"id":5248,"min":3},"游荡者::策士（XGE）":{"id":5249,"min":3},"游荡者::斥候（XGE）":{"id":5250,"min":3},"游荡者::公路悍匪（Grim Hollow）":{"id":5308,"min":3},"游荡者::瘟疫医生（Grim Hollow）":{"id":5309,"min":3},"游荡者::死亡三神之裔（费伦英雄 2025）":{"id":5051,"min":3},"游荡者::万能牌（LoL 比尔吉沃特）":{"id":5310,"min":3},"游荡者::蛛行潜伏者（Valda’s）":{"id":5153,"min":3},"游荡者::冷面外科医（Griffon’s Saddlebag）":{"id":5174,"min":3},"游荡者::幸运儿（Obojima）":{"id":5311,"min":3},"游荡者::窃魔者（窃法者 · Arcana Unleashed 2026）":{"id":5098,"min":3},"游荡者::罪人（Crooked Moon）":{"id":5136,"min":3},"游荡者::浪客":{"id":5251,"min":3},"游荡者::魂刃":{"id":5033,"min":3},"游荡者::幻影":{"id":5073,"min":3},"游荡者::审讯者":{"id":5248,"min":3},"游荡者::策士":{"id":5249,"min":3},"游荡者::斥候":{"id":5250,"min":3},"游荡者::公路悍匪":{"id":5308,"min":3},"游荡者::瘟疫医生":{"id":5309,"min":3},"游荡者::死亡三神之裔":{"id":5051,"min":3},"游荡者::万能牌":{"id":5310,"min":3},"游荡者::蛛行潜伏者":{"id":5153,"min":3},"游荡者::冷面外科医":{"id":5174,"min":3},"游荡者::幸运儿":{"id":5311,"min":3},"游荡者::窃魔者":{"id":5098,"min":3},"游荡者::罪人":{"id":5136,"min":3},"野蛮人::狂战士":{"id":5000,"min":3},"野蛮人::荒蛮之心":{"id":5001,"min":3},"野蛮人::狂野魔法":{"id":5255,"min":3},"野蛮人::狂热者道途（XGE）":{"id":5003,"min":3},"野蛮人::先祖守卫（XGE）":{"id":5232,"min":3},"野蛮人::野兽道途（TCE）":{"id":5256,"min":3},"野蛮人::巨人道途（BGG）":{"id":5272,"min":3},"野蛮人::风暴先驱（XGE）":{"id":5092,"min":3},"野蛮人::世界树道途（PHB 2024）":{"id":5002,"min":3},"野蛮人::战狂（SCAG）":{"id":5230,"min":3},"野蛮人::元素道途 · 增强萨满（D&D×WoW 2026）":{"id":5313,"min":3},"野蛮人::灵卫道途 · 萨满（D&D×WoW 2026）":{"id":5091,"min":3},"野蛮人::深海道途（LoL 比尔吉沃特）":{"id":5315,"min":3},"野蛮人::肌肉法师道途（Valda’s）":{"id":5149,"min":3},"野蛮人::精魂守卫道途（UA 2025）":{"id":5091,"min":3},"野蛮人::挽歌道途（悲痛狂怒）":{"id":5106,"min":3},"野蛮人::巨像道途（TDCSR）":{"id":5209,"min":3},"野蛮人::狂热者道途":{"id":5003,"min":3},"野蛮人::先祖守卫":{"id":5232,"min":3},"野蛮人::野兽道途":{"id":5256,"min":3},"野蛮人::巨人道途":{"id":5272,"min":3},"野蛮人::风暴先驱":{"id":5092,"min":3},"野蛮人::世界树道途":{"id":5002,"min":3},"野蛮人::战狂":{"id":5230,"min":3},"野蛮人::元素道途 · 增强萨满":{"id":5313,"min":3},"野蛮人::灵卫道途 · 萨满":{"id":5091,"min":3},"野蛮人::深海道途":{"id":5315,"min":3},"野蛮人::肌肉法师道途":{"id":5149,"min":3},"野蛮人::精魂守卫道途":{"id":5091,"min":3},"野蛮人::挽歌道途":{"id":5106,"min":3},"野蛮人::巨像道途":{"id":5209,"min":3},"游侠::幽域追猎者":{"id":5029,"min":3},"游侠::猎人":{"id":5030,"min":3},"游侠::驯兽师":{"id":5027,"min":3},"游侠::妖精漫游者（TCE）":{"id":5028,"min":3},"游侠::群聚守护者（TCE）":{"id":5247,"min":3},"游侠::龙骑游侠（FTD）":{"id":5270,"min":3},"游侠::视界行者（XGE）":{"id":5245,"min":3},"游侠::怪物杀手（XGE）":{"id":5246,"min":3},"游侠::绿林幽魂（Grim Hollow）":{"id":5316,"min":3},"游侠::恶魔猎手（D&D×WoW 2026）":{"id":5318,"min":3},"游侠::凛冬行者（费伦英雄 2025）":{"id":5052,"min":3},"游侠::空骸守望者（鸦阁 2026）":{"id":5078,"min":3},"游侠::陷阱大师（Heliana’s）":{"id":5319,"min":3},"游侠::噩兆先驱（Crooked Moon）":{"id":5135,"min":3},"游侠::妖精漫游者":{"id":5028,"min":3},"游侠::群聚守护者":{"id":5247,"min":3},"游侠::龙骑游侠":{"id":5270,"min":3},"游侠::视界行者":{"id":5245,"min":3},"游侠::怪物杀手":{"id":5246,"min":3},"游侠::绿林幽魂":{"id":5316,"min":3},"游侠::恶魔猎手":{"id":5318,"min":3},"游侠::凛冬行者":{"id":5052,"min":3},"游侠::空骸守望者":{"id":5078,"min":3},"游侠::陷阱大师":{"id":5319,"min":3},"游侠::噩兆先驱":{"id":5135,"min":3},"吟游诗人::逸闻学院":{"id":5007,"min":3},"吟游诗人::剑刃学院":{"id":5234,"min":3},"吟游诗人::勇气学院":{"id":5004,"min":3},"吟游诗人::雄辩学院（TCE）":{"id":5258,"min":3},"吟游诗人::魅惑学院（XGE）":{"id":5008,"min":3},"吟游诗人::创生学院（TCE）":{"id":5257,"min":3},"吟游诗人::低语学院（XGE）":{"id":5235,"min":3},"吟游诗人::魂灵学院（VRGR）":{"id":5072,"min":3},"吟游诗人::舞蹈学院（PHB 2024）":{"id":5006,"min":3},"吟游诗人::悲剧学院（TDCSR）":{"id":5210,"min":3},"吟游诗人::安魂学院（Grim Hollow）":{"id":5204,"min":3},"吟游诗人::月亮学院（费伦英雄 2025）":{"id":5056,"min":3},"吟游诗人::面具学院（Valda’s）":{"id":5156,"min":3},"吟游诗人::料理学院（Heliana’s）":{"id":5320,"min":3},"吟游诗人::挽歌学院（Exploring Eberron）":{"id":5321,"min":3},"吟游诗人::灵哨学院（Crooked Moon）":{"id":5128,"min":3},"吟游诗人::雄辩学院":{"id":5258,"min":3},"吟游诗人::魅惑学院":{"id":5008,"min":3},"吟游诗人::创生学院":{"id":5257,"min":3},"吟游诗人::低语学院":{"id":5235,"min":3},"吟游诗人::魂灵学院":{"id":5072,"min":3},"吟游诗人::舞蹈学院":{"id":5006,"min":3},"吟游诗人::悲剧学院":{"id":5210,"min":3},"吟游诗人::安魂学院":{"id":5204,"min":3},"吟游诗人::月亮学院":{"id":5056,"min":3},"吟游诗人::面具学院":{"id":5156,"min":3},"吟游诗人::料理学院":{"id":5320,"min":3},"吟游诗人::挽歌学院":{"id":5321,"min":3},"吟游诗人::灵哨学院":{"id":5128,"min":3},"术士::龙族血脉":{"id":5037,"min":3},"术士::风暴术士":{"id":5253,"min":3},"术士::狂野魔法":{"id":5038,"min":3},"术士::畸变心智（TCE）":{"id":5035,"min":3},"术士::发条灵魂（TCE）":{"id":5036,"min":3},"术士::神圣之魂（XGE）":{"id":5252,"min":3},"术士::暗影魔法（XGE）":{"id":5074,"min":3},"术士::月之术法（DSDQ）":{"id":5231,"min":3},"术士::符文之子（TDCSR）":{"id":5217,"min":3},"术士::海魂术法（UA 经典）":{"id":5322,"min":1},"术士::凤凰血脉（UA 经典）":{"id":5323,"min":1},"术士::咒火术法（费伦英雄 2025）":{"id":5049,"min":3},"术士::污化术士（UA 2025）":{"id":5089,"min":3},"术士::先祖术法（UA 2025）":{"id":5080,"min":3},"术士::恶魔术法（深渊血脉）":{"id":5102,"min":3},"术士::烈焰士（炽焰血脉）":{"id":5289,"min":3},"术士::畸变心智":{"id":5035,"min":3},"术士::发条灵魂":{"id":5036,"min":3},"术士::神圣之魂":{"id":5252,"min":3},"术士::暗影魔法":{"id":5074,"min":3},"术士::月之术法":{"id":5231,"min":3},"术士::符文之子":{"id":5217,"min":3},"术士::海魂术法":{"id":5322,"min":1},"术士::凤凰血脉":{"id":5323,"min":1},"术士::咒火术法":{"id":5049,"min":3},"术士::污化术士":{"id":5089,"min":3},"术士::先祖术法":{"id":5080,"min":3},"术士::恶魔术法":{"id":5102,"min":3},"术士::烈焰士":{"id":5289,"min":3},"德鲁伊::月亮结社":{"id":5014,"min":3},"德鲁伊::大地结社":{"id":5013,"min":3},"德鲁伊::孢子结社":{"id":5262,"min":3},"德鲁伊::星辰结社（TCE）":{"id":5016,"min":3},"德鲁伊::野火结社（TCE）":{"id":5263,"min":3},"德鲁伊::梦境结社（XGE）":{"id":5238,"min":3},"德鲁伊::牧羊人结社（XGE）":{"id":5239,"min":3},"德鲁伊::海洋结社（PHB 2024）":{"id":5015,"min":3},"德鲁伊::枯萎结社（TDCSR）":{"id":5213,"min":3},"德鲁伊::突变结社（Grim Hollow）":{"id":5324,"min":2},"德鲁伊::护存结社（UA 2025）":{"id":5087,"min":3},"德鲁伊::都市结社（Valda’s）":{"id":5325,"min":2},"德鲁伊::熔锻结社（Exploring Eberron）":{"id":5326,"min":2},"德鲁伊::柳条结社（Crooked Moon）":{"id":5131,"min":3},"德鲁伊::泰坦结社（巨化惩戒）":{"id":5101,"min":3},"德鲁伊::旧途结社（Crooked Moon）":{"id":5130,"min":3},"德鲁伊::星辰结社":{"id":5016,"min":3},"德鲁伊::野火结社":{"id":5263,"min":3},"德鲁伊::梦境结社":{"id":5238,"min":3},"德鲁伊::牧羊人结社":{"id":5239,"min":3},"德鲁伊::海洋结社":{"id":5015,"min":3},"德鲁伊::枯萎结社":{"id":5213,"min":3},"德鲁伊::突变结社":{"id":5324,"min":2},"德鲁伊::护存结社":{"id":5087,"min":3},"德鲁伊::都市结社":{"id":5325,"min":2},"德鲁伊::熔锻结社":{"id":5326,"min":2},"德鲁伊::柳条结社":{"id":5131,"min":3},"德鲁伊::泰坦结社":{"id":5101,"min":3},"德鲁伊::旧途结社":{"id":5130,"min":3},"武僧::散打宗":{"id":5295,"min":3},"武僧::暗影宗":{"id":5296,"min":3},"武僧::四象宗":{"id":5022,"min":3},"武僧::慈悲宗（TCE）":{"id":5021,"min":3},"武僧::剑圣宗（XGE）":{"id":5242,"min":3},"武僧::星界自身（TCE）":{"id":5265,"min":3},"武僧::醉拳宗（XGE）":{"id":5094,"min":3},"武僧::升龙宗（FTD）":{"id":5271,"min":3},"武僧::日魂宗（SCAG）":{"id":5241,"min":3},"武僧::长死宗（SCAG）":{"id":5227,"min":3},"武僧::钴魂宗（TDCSR）":{"id":5214,"min":3},"武僧::秘酿宗 · 酒仙（D&D×WoW 2026）":{"id":5094,"min":3},"武僧::秘术宗（Arcana Unleashed 2026）":{"id":5096,"min":3},"武僧::纹身武者（UA 2025）":{"id":5085,"min":3},"武僧::活体兵器宗（Exploring Eberron）":{"id":5328,"min":3},"武僧::猛毒武者（剧毒修行）":{"id":5107,"min":3},"武僧::疫瘴武者（Crooked Moon）":{"id":5133,"min":3},"武僧::慈悲宗":{"id":5021,"min":3},"武僧::剑圣宗":{"id":5242,"min":3},"武僧::星界自身":{"id":5265,"min":3},"武僧::醉拳宗":{"id":5094,"min":3},"武僧::升龙宗":{"id":5271,"min":3},"武僧::日魂宗":{"id":5241,"min":3},"武僧::长死宗":{"id":5227,"min":3},"武僧::钴魂宗":{"id":5214,"min":3},"武僧::秘酿宗 · 酒仙":{"id":5094,"min":3},"武僧::秘术宗":{"id":5096,"min":3},"武僧::纹身武者":{"id":5085,"min":3},"武僧::活体兵器宗":{"id":5328,"min":3},"武僧::猛毒武者":{"id":5107,"min":3},"武僧::疫瘴武者":{"id":5133,"min":3},"奇械师::炼金师":{"id":5058,"min":3},"奇械师::装甲师":{"id":5059,"min":3},"奇械师::魔炮师":{"id":5060,"min":3},"奇械师::战地匠师":{"id":5061,"min":3},"奇械师::锻魂师（Exploring Eberron）":{"id":5329,"min":3},"奇械师::制图师（UA 2025 拓展）":{"id":5062,"min":3},"奇械师::复苏师（鸦阁 2026）":{"id":5064,"min":3},"奇械师::离经叛道者（Exploring Eberron）":{"id":5330,"min":3},"奇械师::锻魂师":{"id":5329,"min":3},"奇械师::制图师":{"id":5062,"min":3},"奇械师::复苏师":{"id":5064,"min":3},"奇械师::离经叛道者":{"id":5330,"min":3},"血猎手::幽灵杀手教团":{"id":5220,"min":3},"血猎手::亵渎之魂教团":{"id":5223,"min":3},"血猎手::狼人教团":{"id":5221,"min":3},"血猎手::突变体教团":{"id":5222,"min":3},"灵能师::变形师（UA 2025）":{"id":5068,"min":3},"灵能师::空间扭曲师（UA 2025）":{"id":5069,"min":3},"灵能师::念动师（UA 2025）":{"id":5070,"min":3},"灵能师::心灵感应师（UA 2025）":{"id":5071,"min":3},"灵能师::变形师":{"id":5068,"min":3},"灵能师::空间扭曲师":{"id":5069,"min":3},"灵能师::念动师":{"id":5070,"min":3},"灵能师::心灵感应师":{"id":5071,"min":3},"地狱骑士::痛苦骑士（Painkiller）":{"id":5183,"min":3},"地狱骑士::暗影大师（Shadowmaster）":{"id":5185,"min":3},"地狱骑士::契约建筑师（Architect of Ruin）":{"id":5181,"min":3},"地狱骑士::鲜血领主（Sanguine Knight）":{"id":5184,"min":3},"地狱骑士::狱言家（Hellspeaker）":{"id":5182,"min":3},"地狱骑士::痛苦骑士":{"id":5183,"min":3},"地狱骑士::暗影大师":{"id":5185,"min":3},"地狱骑士::契约建筑师":{"id":5181,"min":3},"地狱骑士::鲜血领主":{"id":5184,"min":3},"地狱骑士::狱言家":{"id":5182,"min":3},"死灵领主::苍白主宰（Pale Master）":{"id":5340,"min":3},"死灵领主::骨匠织骸（Reanimator）":{"id":5341,"min":3},"死灵领主::噬魂使（Reaper）":{"id":5342,"min":3},"死灵领主::法老秘仪（Pharaoh）":{"id":5343,"min":3},"死灵领主::苍白主宰":{"id":5340,"min":3},"死灵领主::骨匠织骸":{"id":5341,"min":3},"死灵领主::噬魂使":{"id":5342,"min":3},"死灵领主::法老秘仪":{"id":5343,"min":3},"枪手::决斗神枪手（Deadeye）":{"id":5143,"min":3},"枪手::魔导符文枪手（Spellslinger）":{"id":5146,"min":3},"枪手::豪赌客（High Roller）":{"id":5144,"min":3},"枪手::密间客（Secret Agent）":{"id":5145,"min":3},"枪手::花枪客（Trick Shot）":{"id":5147,"min":3},"枪手::白帽客（White Hat）":{"id":5148,"min":3},"枪手::决斗神枪手":{"id":5143,"min":3},"枪手::魔导符文枪手":{"id":5146,"min":3},"枪手::豪赌客":{"id":5144,"min":3},"枪手::密间客":{"id":5145,"min":3},"枪手::花枪客":{"id":5147,"min":3},"枪手::白帽客":{"id":5148,"min":3},"邪术师::崇高猫猫庭":{"id":5125,"min":3},"邪术师::灯笼宗主":{"id":5164,"min":3},"邪术师::灯笼宗主（5E）":{"id":5164,"min":3},"邪术师::悲伤之母":{"id":5190,"min":3},"邪术师::悲伤之母（5E）":{"id":5190,"min":3},"邪术师::猎食者（5E）":{"id":5197,"min":3},"邪术师::猎食者":{"id":5197,"min":3},"战士::英雄":{"id":5119,"min":3},"战士::地城探险家":{"id":5150,"min":3},"战士::附灵":{"id":5158,"min":3},"战士::附灵（5E）":{"id":5158,"min":3},"战士::钢隼":{"id":5170,"min":3},"战士::钢隼（5E）":{"id":5170,"min":3},"战士::法外狂徒（5E）":{"id":5199,"min":3},"战士::法外狂徒":{"id":5199,"min":3},"战士::破锋者":{"id":5206,"min":3},"战士::破锋者（5E）":{"id":5206,"min":3},"圣武士::守护之誓":{"id":5121,"min":3},"圣武士::川流之誓（5E）":{"id":5160,"min":3},"圣武士::川流之誓":{"id":5160,"min":3},"法师::司书":{"id":5126,"min":3},"法师::折纸魔法师（5E）":{"id":5165,"min":3},"法师::折纸魔法师":{"id":5165,"min":3},"法师::远古魔杖学":{"id":5177,"min":3},"法师::远古魔杖学（5E）":{"id":5177,"min":3},"法师::暗影学派（5E）":{"id":5191,"min":3},"法师::暗影学派":{"id":5191,"min":3},"法师::地脉魔法（5E）":{"id":5198,"min":3},"法师::地脉魔法":{"id":5198,"min":3},"牧师::天启领域":{"id":5117,"min":3},"牧师::宴饮领域（5E）":{"id":5168,"min":3},"牧师::宴饮领域":{"id":5168,"min":3},"牧师::监管领域":{"id":5188,"min":3},"牧师::监管领域（5E）":{"id":5188,"min":3},"牧师::黑夜领域":{"id":5202,"min":3},"牧师::黑夜领域（5E）":{"id":5202,"min":3},"牧师::审判领域（5E）":{"id":5205,"min":3},"牧师::审判领域":{"id":5205,"min":3},"游荡者::瘟疫医生（本卡改编）":{"id":5309,"min":3},"游荡者::暗影潜行者":{"id":5123,"min":3},"游荡者::蜡艺师（5E）":{"id":5162,"min":3},"游荡者::蜡艺师":{"id":5162,"min":3},"游荡者::缚影使":{"id":5194,"min":3},"游荡者::缚影使（5E）":{"id":5194,"min":3},"游荡者::厄运使者":{"id":5208,"min":3},"游荡者::厄运使者（5E）":{"id":5208,"min":3},"野蛮人::元素道途 · 元素萨满":{"id":5313,"min":3},"野蛮人::灵卫道途 · 增强萨满":{"id":5091,"min":3},"野蛮人::灵卫道途 · 增强萨满（本卡改编）":{"id":5091,"min":3},"野蛮人::蔑法道途":{"id":5115,"min":3},"野蛮人::实验道途":{"id":5127,"min":3},"野蛮人::腹酿道途":{"id":5155,"min":3},"野蛮人::腹酿道途（5E）":{"id":5155,"min":3},"野蛮人::炼狱道途":{"id":5166,"min":3},"野蛮人::炼狱道途（5E）":{"id":5166,"min":3},"野蛮人::噬影徒（5E）":{"id":5193,"min":3},"野蛮人::噬影徒":{"id":5193,"min":3},"野蛮人::腐鸦道途（5E）":{"id":5203,"min":3},"野蛮人::腐鸦道途":{"id":5203,"min":3},"游侠::荒径守护者":{"id":5122,"min":3},"游侠::侵蚀行者":{"id":5161,"min":3},"游侠::侵蚀行者（5E）":{"id":5161,"min":3},"游侠::天鹏旅人（5E）":{"id":5173,"min":3},"游侠::天鹏旅人":{"id":5173,"min":3},"吟游诗人::戏剧学院":{"id":5116,"min":3},"吟游诗人::交易学院（5E）":{"id":5167,"min":3},"吟游诗人::交易学院":{"id":5167,"min":3},"吟游诗人::暗影学院":{"id":5187,"min":3},"吟游诗人::暗影学院（5E）":{"id":5187,"min":3},"吟游诗人::旅路学院（5E）":{"id":5200,"min":3},"吟游诗人::旅路学院":{"id":5200,"min":3},"术士::饥欲之暗":{"id":5124,"min":3},"术士::鬼之血脉":{"id":5163,"min":3},"术士::鬼之血脉（5E）":{"id":5163,"min":3},"术士::荒漠之魂（5E）":{"id":5175,"min":3},"术士::荒漠之魂":{"id":5175,"min":3},"术士::织光者":{"id":5189,"min":3},"术士::织光者（5E）":{"id":5189,"min":3},"德鲁伊::共生结社":{"id":5118,"min":3},"德鲁伊::落英结社（5E）":{"id":5157,"min":3},"德鲁伊::落英结社":{"id":5157,"min":3},"德鲁伊::巨龙结社（5E）":{"id":5169,"min":3},"德鲁伊::巨龙结社":{"id":5169,"min":3},"德鲁伊::暗影结社（5E）":{"id":5186,"min":3},"德鲁伊::暗影结社":{"id":5186,"min":3},"德鲁伊::守望结社（5E）":{"id":5196,"min":3},"德鲁伊::守望结社":{"id":5196,"min":3},"武僧::秘酿宗 · 酒仙（本卡改编）":{"id":5094,"min":3},"武僧::天衡武者":{"id":5120,"min":3},"武僧::街霸武者":{"id":5151,"min":3},"武僧::绵龙牧者":{"id":5159,"min":3},"武僧::绵龙牧者（5E）":{"id":5159,"min":3},"武僧::虚灵宗":{"id":5171,"min":3},"武僧::虚灵宗（5E）":{"id":5171,"min":3},"武僧::先知宗":{"id":5195,"min":3},"武僧::先知宗（5E）":{"id":5195,"min":3},"野蛮人::元素萨满":{"id":5313,"min":3},"野蛮人::增强萨满":{"id":5091,"min":3},"武僧::酒仙":{"id":5094,"min":3}},"authored":{"5091":"【子职名称】灵卫道途 · 增强萨满（本卡改编）\n【所属职业】野蛮人\n## 3级 · Spiritual Protectors：狂暴激活期间，每当你用武器或徒手打击命中生物，该生物成为精魂目标，三选一：Distract（至你下回合初，目标对除你及同子职野蛮人外的目标攻击具有劣势）；Hinder（在当前武器已有精通外额外触发 Slow 精通）；Strike（额外造成 1d4 冷冻/火焰/闪电伤害，自选）。\n## 6级 · Spirit Shield：狂暴期间，30尺内可见其他生物受伤时，反应掷 狂暴伤害加值个 d6（2d6→4d6）并相加，等量减免该伤害。\n## 10级 · Consult the Spirits：免法术位、免材料成分施放 Augury 或 Clairvoyance（Clairvoyance 改为在目标地点无形召唤1名守卫精魂），感知施法，每短休或长休1次。\n## 10级 · 灵狼步（本卡改编）\n狂暴期间每个自己回合一次，以附赠动作化为灵狼移动至多半速，不引发借机攻击，移动后复原。\n## 14级 · Spirits' Fury：在攻击动作中用近战武器发动攻击掷骰并掷出 d20 原始值 **18–20** 时，可作为该动作的一部分用同一武器追加1次攻击（每回合至多触发1次，至你下回合初重置）。","5094":"【子职名称】秘酿宗 · 酒仙（本卡改编）\n【所属职业】武僧\n## 3级 · Bonus Proficiencies：表演熟练（已有则换1项武僧1级技能）+ 酿酒工具熟练。\n## 3级 · Drunken Technique：每当消耗1专注点使用坚忍防御（Patient Defense），本回合末前速度+10尺，并可在该附赠动作后立刻发动1次徒手打击。\n## 6级 · Tipsy Sway：（1）Leap to Your Feet：倒地起立仅需5尺移动；（2）Redirect Attack：敌人近战攻击未命中你时，反应+1专注点令该攻击直接命中你5尺内可见的另1生物（非攻击者，无需重掷命中）。\n## 6级 · Mystic Brew：短休或长休结束时持酿酒工具魔法酿造1品脱（盛入瓶/壶，下次短/长休结束未饮则消失；仅自身受益，耗1分钟饮尽生效1小时，酿造时可耗1专注点延长至 **8小时**）。三选一：\n- Cinnamon Dragon：魔法动作呼出30尺锥形毒焰，敏捷豁免（DC 8+感知调整值+熟练加值），失败受 **4×武艺骰** 火焰伤害并中毒至下回合末，成功半伤。\n- Heavenly Spirit：自选获得 冷冻/黯蚀/心灵/光耀 中 **2种** 伤害抗性。\n- Refreshing Dip：获得武艺骰骰池，上限 = **感知调整值 + 武僧等级一半（向下取整）**；每当你回复HP时可消耗并掷1枚该骰池的骰子，额外回复等量HP。\n## 6级 · 活血酒（本卡改编）\n秘酿生效时，受伤可用反应减免一个武艺骰加感知调整值（至少1点）的伤害，每短休一次。气与专注点共用武僧资源。\n## 11级 · Wizened Brewer（新增3种酒饮选项）：\n- Blue Lightning：每当你执行非借机攻击、非施法的反应（如拨挡攻击、借力打力）时，可作为该反应的一部分发动1次徒手打击。\n- Drunkard's Luck：若无英雄激励则立刻获得；且在无英雄激励时进行属性检定或豁免时，可为自己赋予英雄激励。\n- Stumbling Monk：每当你执行除坚忍防御外的附赠动作（如疾风连击）后，可立刻追加使用一次坚忍防御。\n## 17级 · Master Brewer：使用 Mystic Brew 酿酒时可同时选择 **2种不同配方** 合酿为1份酒饮，饮用后同时获得两种效果。\n## 17级 · Intoxicated Frenzy：使用坚忍防御后立刻移动至多等于你速度的距离；移动中每进入某生物5尺内可对其发动1次徒手打击，命中须敏捷豁免否则倒地（每生物每回合至多被此特性指定1次）。","5302":"## 1级 · Death Coil（替换圣疗）：生物类型变为不死；获 d8 骰池=1+魅力调整值（至少1），附赠动作60尺内目标体质豁免，单次最多耗魅力调整值个d8，失败受等量黯蚀伤害（成功减半），若目标为不死可改为回复等量HP，长休恢复。\n## 2级 · Runic Smite（替换圣武士至圣斩）：常备 Rune Strike，每长休免费施放1次。\n## 3级 · Runeforging：长休铭刻/转移符文至近战武器，升级可换。鲜血：铭刻/长休及击杀敌人至0HP获临时HP=魅力+圣武士等级；冰霜：武器/法术/特性无视冷冻抗性，轻型武器额外攻击命中+1d4冷冻；邪恶：无视黯蚀抗性，重型武器每回合首次命中+魅力调整值（至少1）黯蚀。\n## 3级 · Runic Power：施放 Rune Strike 后立刻耗1次引导神力：鲜血（回复等于所造成黯蚀伤害的HP）；冰霜（目标及10尺灵光内所有敌人受2d6冷冻伤害）；邪恶（诅咒至下回合末，目标下次豁免减1d6后解除）。\n## 5级 · Faithful Steed：寻获坐骑可选不死形态，猛击改黯蚀，且获每长休1次附赠动作 Ghostly Stride（本回合穿墙/穿生物视为困难地形，停在物体内受1d10力场伤）。\n## 7级 · Aura of Deathly Endurance：守护灵光内自身与盟友获冷冻、黯蚀、心灵伤害抗性。\n## 11级 · Runic Strikes（替换光耀打击）：近战武器或徒手打击命中+1d8黯蚀伤害。\n## 14级 · Improved Death Coil（替换复原之触）：Death Coil 伤害无论豁免成败均+魅力调整值（至少1）黯蚀；治疗不死时额外+圣武士等级HP。\n## 15级 · Runic Mastery（每长休1次）：鲜血（反应，10尺内盟友被命中减伤=圣武士等级，自身失去等量HP）；冰霜（攻击动作替换1次攻击，30尺锥形敏捷豁免，8d6冷冻半伤）；邪恶（施放 Summon Undead 免专注、持续1分钟，亡灵获临时HP=圣武士等级+魅力，且每回合首次命中+圣武士等级一半向上取整黯蚀）。\n## 20级 · Aspect of the Horsemen：附赠动作持续10分钟（每长休1次或耗5环位重置）：可耗4环位恢复 Runic Mastery；使用 Runic Power / Runic Mastery 可任选三系效果不受当前符文限制。","5305":"## 3级 · Holy Bolt：附赠动作展示圣徽并耗1次引导神力，对60尺内1生物发动远程法术攻击，命中造成 2d10+感知调整值 光耀伤害，并使60尺内可见的另1生物回复 1d10+感知调整值 HP。\n## 3级 · Atonement：每当你用1环及以上法术为一个或多个生物回血，受治疗者获祝福至你下回合末；每当你消耗法术位施放造成伤害的法术，每个受祝福生物额外回复等于该法术位环阶的HP。\n## 6级 · Luminous Barrier：附赠动作耗1次引导神力，为每个受 Atonement 祝福的生物施加光盾，获得 牧师等级+感知调整值 临时HP；持有该临时HP期间对所有伤害具抗性。\n## 17级 · Ultimate Penitence：强化 Holy Bolt：（1）Ascending Step：发动攻击前可传送至30尺内可见空位；（2）Ascending Volley：可在同一附赠动作中额外消耗1个法术位，追加发射等于该法术位环阶数量的圣光箭，可自由分配目标并分别掷命中。","5306":"## 3级 · Chromatic Affinity：长休结束选择强酸/冷冻/火焰/闪电/毒素之一；施放造成黯蚀或光耀伤害的牧师法术/特性时可转为所选属性。每回合一次，当你对生物造成所选属性伤害时，可额外附加等于你牧师等级的同属性伤害（次数=感知调整值，至少1，长休恢复）。\n## 3级 · Dragon Domain Spells（画面原书核实）：3 Chromatic Orb, Command, Darkvision, Dragon's Breath；5 Fly, Protection from Energy；7 Banishment, Charm Monster；9 Dominate Person, Summon Dragon。\n## 3级 · Draconic Majesty：魔法动作展示圣徽并耗1次引导神力，释放30尺灵光（无友伤），自选魅惑或恐慌，灵光内所选生物须感知豁免否则陷入该状态1分钟（目标每回合末重掷感知豁免）。\n## 6级 · Wyrm's Blessing：耗1次引导神力对自己免法术位施放 Dragon's Breath 或 Protection from Energy，免专注；若再次施放该法术、陷入失能或死亡则提前结束。\n## 17级 · Legendary Aspect：每长休可使用3次（亦可通过消耗2环及以上法术位无动作恢复1次），在其他生物回合结束后立刻执行1项传奇动作（同一选项在下回合初前不可重复）：\n- Rend：移动至多等于速度，并施放1个施法时间为动作的牧师戏法，或发动1次近战武器/徒手攻击（改用感知进行命中与伤害）。\n- Tail Swipe：10尺内所选大型及以下生物直接陷入倒地（无豁免无命中）。\n- Wing Beat：立刻移动至多等于速度，期间获得等同速度的飞行速度且不引发借机攻击。","5313":"【子职名称】元素道途 · 元素萨满\n【所属职业】野蛮人\n## 3级 · Raging Elements：开启狂暴的同一附赠动作或狂暴期间每回合附赠动作，三选一（豁免DC=8+体质调整值+熟练加值）：\n- Icefury：掷 狂暴伤害加值个 d8（2d8→4d8），对30尺内1生物发动近战(5尺内)/远程法术攻击（体质施法），命中造成冷冻伤害，且目标至你下回合末下次受火焰伤害时额外+1d10火焰。\n- Lava Burst：掷 狂暴伤害加值个 d4（2d4→4d4），30尺内1生物敏捷豁免，失败受火焰伤害且至你下回合末下次受闪电伤害时额外+1d8闪电（成功仅半伤）。\n- Lightning Bolt：掷 狂暴伤害加值个 d6（2d6→4d6），30尺内1生物敏捷豁免，失败受闪电伤害且至你下回合末下次受冷冻伤害时额外+1d6冷冻（成功仅半伤）。\n## 6级 · Echo of the Elements：习得 Elementalism 戏法；可消耗1次狂暴次数施放 Daylight、Water Walk 或 Wind Wall（感知施法；注：原文未破除狂暴中禁施法限制）。\n## 10级 · Primordial Bond：狂暴期间获得冷冻、火焰、闪电伤害抗性。\n## 14级 · Elemental Overload：强化三项元素：Icefury（无论命中与否，目标至你下回合初下次伤害掷骰减去骰面总和的一半向下取整）；Lava Burst（无论豁免成败，目标及10尺内所有敌人陷入燃烧 Burning）；Lightning Bolt（无论豁免成败，闪电弹跳至30尺内另1可见目标，敏捷豁免受等量闪电伤，成功半伤）。","5318":"## 1级 · Spellcasting（变体）：改用奥术法器（非德鲁伊法器）。\n## 2级 · Deft Explorer / Fighting Style：语言可选本书第2章语言（推荐艾瑞达语/纳斯雷兹姆语）；战斗风格新增 Void Warrior（习得2个邪术师戏法，计为游侠法术、感知施法，升级可换1个）。\n## 3级 · Soul Fragments：长休获 感知调整值（至少1）枚灵魂碎片（13级升为感知+1，17级升为感知+2），DC=游侠法术DC，离身超30尺自动传回。用法：（1）Double Jump：耗1枚免法术位施放 Feather Fall 或 Jump；（2）Soul Cleave：每回合一次攻击动作中耗1枚替换1次攻击，10尺灵光敏捷豁免，失败受 1d12+感知 心灵伤害且自身回复 感知调整值 HP；（3）Regaining：30尺内可见敌人死亡时反应恢复1枚已消耗碎片。\n## 3级 · Spectral Sight：获得10尺盲视。\n## 7级 · Torment：受你猎人印记标记的目标对除你外的目标攻击具有劣势；且每回合一次用武器或游侠法术命中印记目标时二选一：Aura of Pain（至下回合末下次豁免-1d4）或 Chaos Strike（额外+1d8火焰伤害）。\n## 11级 · Illidari Knowledge：新增碎片用法：Disrupt（耗2枚触发反应施放 Counterspell）；Warglaive Mastery（附赠动作耗1枚免法术位施放 Throw Glaive）。\n## 15级 · Soul Shatter：Soul Cleave 伤害升至 2d12+感知；投掷先攻时若碎片为0立刻恢复1枚。\n## 18级 · Improved Spectral Sight（替换野性感知）：获得30尺真视。","5320":"## 3级 · Culinary Exploration：获得厨师工具熟练（可作施法法器），使用厨师工具烹调的检定熟练加值翻倍；烹饪食谱时可额外加入1种食材并在烹饪检定成功后附加其效果。\n## 3级 · Petit Fours：短/长休期间制作等于魅力调整值（至少1）份魔法小点，选定1种风味，持续至下次短/长休。生物可用动作或附赠动作食用，获以下效果至其下回合末（另有注明除外）。附赠动作消耗1次诗人激励，可将身上任意数量小点传送至60尺内可见生物嘴边悬浮，目标可用反应立刻食用或下回合附赠动作食用，否则掉落。5种风味：Bitter（毒素抗性+抵抗中毒状态豁免优势）、Salty（感知豁免优势+免疫魅惑）、Sour（武器攻击额外+1枚诗人激励骰强酸伤害）、Sweet（获 1枚诗人激励骰+魅力调整值[至少1] 临时HP，持续1小时）、Umami（AC +2）。\n## 6级 · Culinary Specialisation（三选一）：\n- Slow Cooking：获中甲、重甲、盾牌、军用武器熟练；每回合开始获等于熟练加值的临时HP。\n- Fast Food：获中甲熟练 + 额外攻击（攻击动作打2次）。\n- Patissier：从任意法术表习得2个可施放环阶法术或戏法（不占已知数）；每长休1次，短休结束可耗1次诗人激励掷骰，恢复总环阶≤骰面值的法术位（单个法术位最高5环）。\n## 14级 · Executive Chef：能听见你的生物掷你的诗人激励骰或食用你的 Petit Fours 时，你可无动作高喊指令，该生物立刻用反应发动1次武器攻击或移动至多等于速度且不引发借机攻击（食用小点时可并入食用同一动作/附赠/反应执行）。"},"wow":{"5302":[{"batch":"R2.2优先17项","uid":"5302","subclass_zh":"死亡骑士（黑锋之誓）","subclass_en":"Oath of the Ebon Blade (Paladin)","specialization":"通用（2级符文斩 Runic Smite）","class_acquisition_level":"2","spell_name_en":"Rune Strike","spell_name_zh":"符文打击","spell_level":"1环","school":"塑能 (Evocation)","casting_time":"附赠动作（近战武器或徒手打击命中后立即施放）","components":"言语 (V)","range_area":"自身 (Self)","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"命中附伤（无额外豁免）","effect_summary_zh":"本次命中额外造成 2d8 点暗蚀伤害；若目标为天界生物，伤害额外增加 1d8。","higher_level_scaling_zh":"使用2环或更高环阶法术位施放时，每高出1环伤害额外增加 1d8。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）+ 官方预览提及（D&D Beyond）","primary_source_url":"https://dnd2024.wikidot.com/spell:rune-strike","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister及官方预览交叉印证；无官方付费原书截图。"},{"batch":"R2.2优先17项","uid":"5302","subclass_zh":"死亡骑士（黑锋之誓）","subclass_en":"Oath of the Ebon Blade (Paladin)","specialization":"通用（黑锋之誓法术）","class_acquisition_level":"3","spell_name_en":"Death Grip","spell_name_zh":"死亡之握","spell_level":"1环","school":"防护 (Abjuration)","casting_time":"附赠动作 (Bonus Action)","components":"言语 (V)","range_area":"30尺（单个可见生物）","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"力量豁免 (STR Save)","effect_summary_zh":"射程内1个可见生物须进行力量豁免，失败则被沿直线拉至你周围5尺内最近的未占据空间。","higher_level_scaling_zh":"无升环加成","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）+ 官方预览提及（D&D Beyond）","primary_source_url":"https://dnd2024.wikidot.com/spell:death-grip","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister交叉印证；无官方付费原书截图。"},{"batch":"R2.2优先17项","uid":"5302","subclass_zh":"死亡骑士（黑锋之誓）","subclass_en":"Oath of the Ebon Blade (Paladin)","specialization":"鲜血专精 (Blood)","class_acquisition_level":"3","spell_name_en":"Vampiric Blood","spell_name_zh":"吸血鬼之血","spell_level":"1环","school":"死灵 (Necromancy)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"自身 (Self)","duration":"专注，至多1分钟","concentration":"是","attack_or_save":"无（自身增益）","effect_summary_zh":"持续期间你的生命值上限提高10点；每当你恢复生命值时，额外多恢复 1d6 点生命值。","higher_level_scaling_zh":"使用2环或更高环阶法术位施放时，每高出1环每次额外治疗增加 1d6。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:vampiric-blood","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister交叉印证；无官方付费原书截图。"},{"batch":"R2.2优先17项","uid":"5302","subclass_zh":"死亡骑士（黑锋之誓）","subclass_en":"Oath of the Ebon Blade (Paladin)","specialization":"冰霜专精 (Frost)","class_acquisition_level":"3","spell_name_en":"Chains of Ice","spell_name_zh":"寒冰锁链","spell_level":"1环","school":"塑能 (Evocation)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"30尺","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"敏捷豁免 (DEX Save)","effect_summary_zh":"目标须进行敏捷豁免，失败受到 1d10 点寒冷伤害且速度减半直至其下回合结束；成功仅受一半伤害。","higher_level_scaling_zh":"使用2环或更高环阶法术位施放时，每高出1环伤害增加 1d10。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:chains-of-ice","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister交叉印证；无官方付费原书截图。"},{"batch":"R2.2优先17项","uid":"5302","subclass_zh":"死亡骑士（黑锋之誓）","subclass_en":"Oath of the Ebon Blade (Paladin)","specialization":"邪恶专精 (Unholy)","class_acquisition_level":"3","spell_name_en":"Scourge Strike","spell_name_zh":"天灾打击","spell_level":"1环","school":"死灵 (Necromancy)","casting_time":"附赠动作（近战武器或徒手打击命中后立即施放）","components":"言语 (V)","range_area":"自身 (Self)","duration":"1分钟","concentration":"否","attack_or_save":"体质豁免 (CON Save)","effect_summary_zh":"本次命中额外造成 2d6 点暗蚀伤害，目标须进行体质豁免，失败则陷入中毒状态直至法术结束（每回合结束可重复体质豁免解除）。","higher_level_scaling_zh":"使用2环或更高环阶法术位施放时，每高出1环伤害增加 1d6。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:scourge-strike","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister交叉印证；无官方付费原书截图。"},{"batch":"R2.2优先17项","uid":"5302","subclass_zh":"死亡骑士（黑锋之誓）","subclass_en":"Oath of the Ebon Blade (Paladin)","specialization":"通用（黑锋之誓法术）","class_acquisition_level":"5","spell_name_en":"Death and Decay","spell_name_zh":"枯萎凋零","spell_level":"2环","school":"死灵 (Necromancy)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"60尺（地面上半径20尺球状区域）","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"感知豁免 (WIS Save)","effect_summary_zh":"区域内生物须进行感知豁免，失败受到 2d6 点暗蚀伤害并受诅咒直至你下回合结束（你的攻击检定对受诅咒目标额外造成 1d6 点暗蚀伤害）；成功仅受一半伤害。","higher_level_scaling_zh":"无升环加成","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:death-and-decay","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister交叉印证；无官方付费原书截图。"},{"batch":"R2.2优先17项","uid":"5302","subclass_zh":"死亡骑士（黑锋之誓）","subclass_en":"Oath of the Ebon Blade (Paladin)","specialization":"冰霜专精 (Frost)","class_acquisition_level":"5","spell_name_en":"Frostscythe","spell_name_zh":"冰霜之镰","spell_level":"2环","school":"塑能 (Evocation)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"自身（20尺锥状区域）","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"体质豁免 (CON Save)","effect_summary_zh":"锥状区域内生物须进行体质豁免，失败受到 3d8 点寒冷伤害且速度降低10尺持续1分钟；成功仅受一半伤害。","higher_level_scaling_zh":"使用3环或更高环阶法术位施放时，每高出2环伤害增加 1d8。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:frostscythe","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister交叉印证；无官方付费原书截图。"},{"batch":"R2.2优先17项","uid":"5302","subclass_zh":"死亡骑士（黑锋之誓）","subclass_en":"Oath of the Ebon Blade (Paladin)","specialization":"鲜血专精 (Blood)","class_acquisition_level":"9","spell_name_en":"Leeching Strike","spell_name_zh":"吸血打击","spell_level":"3环","school":"死灵 (Necromancy)","casting_time":"附赠动作（近战武器或徒手打击命中后立即施放）","components":"言语 (V)","range_area":"自身 (Self)","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"命中附伤（无额外豁免）","effect_summary_zh":"本次命中额外造成 3d8 点暗蚀伤害，且你恢复 3d4 点生命值。","higher_level_scaling_zh":"使用4环或更高环阶法术位施放时，每高出3环伤害增加 1d8 且治疗增加 1d4。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:leeching-strike","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister交叉印证；无官方付费原书截图。"},{"batch":"R2.2优先17项","uid":"5302","subclass_zh":"死亡骑士（黑锋之誓）","subclass_en":"Oath of the Ebon Blade (Paladin)","specialization":"冰霜专精 (Frost)","class_acquisition_level":"9","spell_name_en":"Remorseless Winter","spell_name_zh":"冷酷严冬","spell_level":"3环","school":"塑能 (Evocation)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"自身（30尺灵光 Emanation，自选生物）","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"体质豁免 (CON Save)","effect_summary_zh":"灵光内你选择的生物须进行体质豁免，失败受到 6d6 点寒冷伤害，成功减半；无论豁免成功与否，目标速度均降至10尺直至其下回合结束。","higher_level_scaling_zh":"使用4环或更高环阶法术位施放时，每高出3环伤害增加 1d6。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:remorseless-winter","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister交叉印证；无官方付费原书截图。"},{"batch":"R2.2优先17项","uid":"5302","subclass_zh":"死亡骑士（黑锋之誓）","subclass_en":"Oath of the Ebon Blade (Paladin)","specialization":"鲜血专精 (Blood)","class_acquisition_level":"17","spell_name_en":"Bonestorm","spell_name_zh":"白骨风暴","spell_level":"5环","school":"防护 (Abjuration)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"自身（10尺灵光 Emanation）","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"体质豁免 (CON Save)","effect_summary_zh":"你立即恢复 4d6 点生命值；10尺灵光内每个生物须进行体质豁免，失败受到 4d8 点暗蚀伤害，成功减半。","higher_level_scaling_zh":"无升环加成","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:bonestorm","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister交叉印证；无官方付费原书截图。"}],"5305":[{"batch":"R2.2优先17项","uid":"5305","subclass_zh":"戒律领域","subclass_en":"Discipline Domain (Cleric)","specialization":"领域法术","class_acquisition_level":"5","spell_name_en":"Prayer of Mending","spell_name_zh":"愈合祷言","spell_level":"3环","school":"防护 (Abjuration)","casting_time":"动作 (Action)","components":"言语、材料 (V, M：一撮银粉)","range_area":"60尺（1名自愿生物；弹跳范围30尺）","duration":"1分钟","concentration":"否","attack_or_save":"无（治疗结界）","effect_summary_zh":"为射程内1名自愿生物施加结界；该目标下次受到伤害时恢复 1d8 + 施法关键属性调整值 点生命值，随后结界跳至30尺内另一名盟友身上；若范围内无盟友或累计治疗满5次则法术结束。","higher_level_scaling_zh":"使用4环或更高环阶法术位施放时，每高出3环最大治疗次数增加1次。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）+ 官方预览提及（D&D Beyond）","primary_source_url":"https://dnd2024.wikidot.com/spell:prayer-of-mending","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister及官方预览交叉印证；无官方付费原书截图。"}],"5318":[{"batch":"R2.2优先17项","uid":"5318","subclass_zh":"恶魔猎手","subclass_en":"Demon Hunter (Ranger)","specialization":"吞噬专精 (Devourer)","class_acquisition_level":"3","spell_name_en":"Consume Soul","spell_name_zh":"灵魂吞噬","spell_level":"1环","school":"死灵 (Necromancy)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"60尺","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"体质豁免 (CON Save)","effect_summary_zh":"目标须进行体质豁免，失败受到 4d4 点力场伤害且你获得等同于所造成力场伤害一半的临时生命值；成功仅受一半伤害。","higher_level_scaling_zh":"使用2环或更高环阶法术位施放时，每高出1环伤害增加 1d4。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:consume-soul","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister交叉印证；无官方付费原书截图。"},{"batch":"R2.2优先17项","uid":"5318","subclass_zh":"恶魔猎手","subclass_en":"Demon Hunter (Ranger)","specialization":"复仇专精 (Vengeance)","class_acquisition_level":"3","spell_name_en":"Infernal Strike","spell_name_zh":"地狱火撞击","spell_level":"1环","school":"塑能 (Evocation)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"自身（跃至30尺内未占据空间，不引发借机攻击；落地10尺灵光）","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"敏捷豁免 (DEX Save)","effect_summary_zh":"跃至30尺内一处未占据空间（不引发借机攻击），落地10尺灵光内生物须进行敏捷豁免，失败受到 2d6 点火焰伤害且直至你下回合开始前对除你以外生物的攻击检定具有劣势；成功仅受一半伤害。","higher_level_scaling_zh":"使用2环或更高环阶法术位施放时，每高出1环伤害增加 1d6。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:infernal-strike","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister交叉印证；无官方付费原书截图。"},{"batch":"R2.2优先17项","uid":"5318","subclass_zh":"恶魔猎手","subclass_en":"Demon Hunter (Ranger)","specialization":"通用（恶魔猎手法术）","class_acquisition_level":"5","spell_name_en":"Sigil of Flame","spell_name_zh":"烈焰咒符","spell_level":"2环","school":"塑能 (Evocation)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"90尺（目标及以其为中心的10尺灵光）","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"体质豁免 (CON Save)","effect_summary_zh":"目标须进行体质豁免，失败受到 2d8 点火焰伤害，成功减半；无论豁免结果如何，目标散发10尺灵光直至其下回合结束；在目标下回合开始时，目标及灵光内每个生物须进行体质豁免，失败受到 1d8 点火焰伤害。","higher_level_scaling_zh":"使用3环或更高环阶法术位施放时，每高出2环初始与后续火焰伤害均增加 1d8。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:sigil-of-flame","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister交叉印证；无官方付费原书截图。"},{"batch":"R2.2优先17项","uid":"5318","subclass_zh":"恶魔猎手","subclass_en":"Demon Hunter (Ranger)","specialization":"浩劫专精 (Havoc)","class_acquisition_level":"5","spell_name_en":"Eye Beam","spell_name_zh":"眼棱","spell_level":"2环","school":"塑能 (Evocation)","casting_time":"动作 (Action)；持续期间后续回合以魔法动作 (Magic action) 再次释放","components":"言语 (V)","range_area":"自身（15尺锥状区域）","duration":"专注，至多1分钟","concentration":"是","attack_or_save":"敏捷豁免 (DEX Save)","effect_summary_zh":"施放时及持续期间你后续回合消耗魔法动作，向15尺锥状区域喷射邪能光束；区域内每个生物须进行敏捷豁免，失败受到 3d6 点力场伤害，成功减半。","higher_level_scaling_zh":"维基原文写明“每高出1环增加 1d6”（for each spell slot level above 1），但该法术为2环，疑似上游笔误/勘误待核。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:eye-beam","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"升环描述字面为“above 1”而非“above 2”，按实录保留并标注待官方勘误核实。"},{"batch":"R2.2优先17项","uid":"5318","subclass_zh":"恶魔猎手","subclass_en":"Demon Hunter (Ranger)","specialization":"吞噬专精 (Devourer)","class_acquisition_level":"9","spell_name_en":"Soul Reap","spell_name_zh":"灵魂收割","spell_level":"3环","school":"死灵 (Necromancy)","casting_time":"动作 (Action)","components":"言语、姿势 (V, S)","range_area":"60尺","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"远程法术攻击（无视半身与四分之三掩护）","effect_summary_zh":"命中造成 6d6 点力场伤害；每掷出一个6点可额外加掷1颗d6（爆骰，额外加掷上限等于你的施法关键属性调整值）。","higher_level_scaling_zh":"使用4环或更高环阶法术位施放时，每高出3环伤害增加 1d6。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:soul-reap","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"原文全文来自社区维基抄录，已与Dungeon Mister交叉印证；无官方付费原书截图。"},{"batch":"R2.2优先17项","uid":"5318","subclass_zh":"恶魔猎手","subclass_en":"Demon Hunter (Ranger)","specialization":"吞噬专精 (Devourer)","class_acquisition_level":"13","spell_name_en":"Collapsing Star","spell_name_zh":"坍缩之星","spell_level":"4环","school":"塑能 (Evocation)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"60尺（半径20尺球状区域，自选生物）","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"体质豁免 (CON Save)","effect_summary_zh":"引导虚空能量在射程内可见一点引爆半径20尺球状区域；区域内你选择的每个生物须进行体质豁免，失败受到 4d12 点力场伤害，成功减半。","higher_level_scaling_zh":"无升环加成","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:collapsing-star","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"已读完整页面确认半径20尺且为自选目标（不误伤友军）；无升环条目。"},{"batch":"R2.2复查7项","uid":"5318","subclass_zh":"恶魔猎手","subclass_en":"Demon Hunter (Ranger)","specialization":"通用（恶魔猎手法术）","class_acquisition_level":"3","spell_name_en":"Throw Glaive","spell_name_zh":"投掷利刃","spell_level":"1环","school":"塑能 (Evocation)","casting_time":"动作 (Action)","components":"言语、姿势 (V, S)","range_area":"60尺（弹射范围30尺）","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"远程法术攻击","effect_summary_zh":"命中造成 1d8 挥砍 + 1d8 火焰伤害，随后战刃可弹射至30尺内另一不同目标（重新掷攻击与伤害；单次施法弹射上限等于所耗法术位环阶，每个目标至多受击1次）。","higher_level_scaling_zh":"使用2环或更高环阶法术位施放时，每高出1环火焰伤害增加 1d8 且最大弹射次数+1。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）+ 官方预览提及（D&D Beyond）","primary_source_url":"https://dnd2024.wikidot.com/spell:throw-glaive","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"复查确认完成。"},{"batch":"R2.2复查7项","uid":"5318","subclass_zh":"恶魔猎手","subclass_en":"Demon Hunter (Ranger)","specialization":"浩劫专精 (Havoc)","class_acquisition_level":"3","spell_name_en":"Fel Rush","spell_name_zh":"邪能冲撞","spell_level":"1环","school":"变化 (Transmutation)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"自身（移动经过5尺内生物或未被穿戴物体）","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"敏捷豁免 (DEX Save)","effect_summary_zh":"直至本回合结束，你的速度增加30尺且移动不引发借机攻击；本回合内移动至任一生物或未被穿戴物体5尺内时，目标须进行敏捷豁免，失败受到 2d6 点火焰伤害，成功减半（每目标每回合至多受伤害1次）。","higher_level_scaling_zh":"使用2环或更高环阶法术位施放时，每高出1环火焰伤害增加 1d6。","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:fel-rush","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"复查确认完成。"},{"batch":"R2.2复查7项","uid":"5318","subclass_zh":"恶魔猎手","subclass_en":"Demon Hunter (Ranger)","specialization":"复仇专精 (Vengeance)","class_acquisition_level":"5","spell_name_en":"Fiery Brand","spell_name_zh":"烈火烙印","spell_level":"2环","school":"塑能 (Evocation)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"30尺","duration":"1分钟","concentration":"否","attack_or_save":"感知豁免 (WIS Save)","effect_summary_zh":"目标须进行感知豁免，失败受到 3d10 点火焰伤害并受诅咒（你对该目标造成的所有伤害具有抗性；目标每回合结束可重复感知豁免解除）；成功仅受一半伤害。","higher_level_scaling_zh":"无升环加成","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:fiery-brand","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"复查确认完成。"},{"batch":"R2.2复查7项","uid":"5318","subclass_zh":"恶魔猎手","subclass_en":"Demon Hunter (Ranger)","specialization":"通用（恶魔猎手法术）","class_acquisition_level":"9","spell_name_en":"Metamorphosis","spell_name_zh":"恶魔变形","spell_level":"3环","school":"变化 (Transmutation)","casting_time":"附赠动作 (Bonus Action)","components":"言语、姿势、材料 (V, S, M：1枚灵魂残片，施法消耗)","range_area":"自身 (Self)","duration":"1分钟","concentration":"否","attack_or_save":"无（自身变身增益）","effect_summary_zh":"消耗1枚灵魂残片，从3种形态任选其一持续1分钟：吞噬（力场伤害骰掷出1或2时视为3）；浩劫（近战武器命中额外造成 1d6 火焰伤害）；复仇（AC +2，且生命值上限与当前生命值同时+5）。","higher_level_scaling_zh":"无升环加成","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）+ 官方预览提及（D&D Beyond）","primary_source_url":"https://dnd2024.wikidot.com/spell:metamorphosis","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"复查确认完成，特别确认材料成分为1枚灵魂残片且施法消耗。"},{"batch":"R2.2复查7项","uid":"5318","subclass_zh":"恶魔猎手","subclass_en":"Demon Hunter (Ranger)","specialization":"复仇专精 (Vengeance)","class_acquisition_level":"9","spell_name_en":"Demon Spikes","spell_name_zh":"恶魔尖刺","spell_level":"3环","school":"变化 (Transmutation)","casting_time":"附赠动作 (Bonus Action)","components":"言语 (V)","range_area":"自身 (Self)","duration":"1分钟","concentration":"否","attack_or_save":"无（反伤增益）","effect_summary_zh":"持续期间你的 AC +2；5尺内以近战攻击命中你的生物受到10点穿刺伤害。","higher_level_scaling_zh":"无升环加成","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:demon-spikes","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"复查确认完成。"},{"batch":"R2.2复查7项","uid":"5318","subclass_zh":"恶魔猎手","subclass_en":"Demon Hunter (Ranger)","specialization":"通用（恶魔猎手法术）","class_acquisition_level":"13","spell_name_en":"Chaos Nova","spell_name_zh":"混乱新星","spell_level":"4环","school":"塑能 (Evocation)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"自身（20尺灵光 Emanation，自选生物）","duration":"立即 (Instantaneous)","concentration":"否","attack_or_save":"感知豁免 (WIS Save)","effect_summary_zh":"灵光内你选择的生物受到 2d6 点力场伤害并须进行感知豁免，失败则陷入震慑 (Stunned) 状态直至你下回合结束。","higher_level_scaling_zh":"无升环加成","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:chaos-nova","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"复查确认完成。"},{"batch":"R2.2复查7项","uid":"5318","subclass_zh":"恶魔猎手","subclass_en":"Demon Hunter (Ranger)","specialization":"复仇专精 (Vengeance)","class_acquisition_level":"17","spell_name_en":"Sigil of Chains","spell_name_zh":"锁链咒符","spell_level":"5环","school":"咒法 (Conjuration)","casting_time":"动作 (Action)","components":"言语 (V)","range_area":"90尺（地面上半径20尺球状区域）","duration":"1轮 (1 round)","concentration":"否","attack_or_save":"敏捷豁免 (DEX Save)","effect_summary_zh":"区域内生物须进行敏捷豁免，失败受到 5d6 点力场伤害、向咒符中心拉近至多10尺且陷入束缚 (Restrained) 状态直至你下回合结束；成功受一半伤害且速度降低10尺直至你下回合结束。","higher_level_scaling_zh":"无升环加成","evidence_tier":"社区抄录（dnd2024.wikidot）+ 第三方全表评测印证（Dungeon Mister）","primary_source_url":"https://dnd2024.wikidot.com/spell:sigil-of-chains","cross_check_urls":"https://dnd2024.wikidot.com/spell:wow | https://dungeonmister.com/guides/spells/spells-from-dnd-world-of-warcraft/ | https://www.dndbeyond.com/posts/2254-ready-your-champion-all-9-world-of-warcraft","unverified_or_notes":"复查确认完成。"}]},"unverifiedTail":{},"playerSpec":true};
const bg3R22aPromptRulings={"status":"本卡暂定裁定；不是官方勘误","eyeBeam":{"uid":5318,"baseSlot":2,"extraDicePerSlot":1,"sides":6,"baseDice":3,"damageType":"力场","alternate":"社区抄录字面 above 1，暂不采用","source":"https://dnd2024.wikidot.com/spell:eye-beam"},"miasma":{"uid":5319,"dice":3,"sides":6,"damageType":"毒素","alternate":{"dice":3,"sides":8},"sources":{"community":"https://www.worldanvil.com/w/alveris-enoc-the-traveler/a/ranger3A-trapper---traps-article","crossCheck":"https://www.youtube.com/watch?v=y8vOv1H4Q5E | https://www.dndbeyond.com/posts/2144-get-more-monster-slaying-fun-in-helianas-guide-to"}},"gravityWell":{"uid":5319,"collapse":{"dice":6,"sides":8,"damageType":"力场"},"alternate":{"dice":8,"sides":6},"sources":{"community":"https://www.worldanvil.com/w/alveris-enoc-the-traveler/a/ranger3A-trapper---traps-article","crossCheck":"https://www.youtube.com/watch?v=y8vOv1H4Q5E | https://www.dndbeyond.com/posts/2144-get-more-monster-slaying-fun-in-helianas-guide-to"}},"trapper":{"uid":5319,"knownByLevel":{"1":null,"2":null,"3":null,"4":null,"5":null,"6":null,"7":null,"8":null,"9":null,"10":null,"11":null,"12":null,"13":null,"14":null,"15":null,"16":null,"17":null,"18":null,"19":null,"20":null},"learningLevels":[3,5,9,13,17],"soulbind":{"enabled":false,"reason":"Preserve 原书效果待核","sources":{"community":"https://www.worldanvil.com/w/alveris-enoc-the-traveler/a/ranger3A-trapper---traps-article","crossCheck":"https://www.youtube.com/watch?v=y8vOv1H4Q5E | https://www.dndbeyond.com/posts/2144-get-more-monster-slaying-fun-in-helianas-guide-to"}},"traps":[{"name":"Bear Trap","nameZh":"捕熊夹","level":3,"kind":"physical","slot":null,"costGP":4,"enabled":true,"effect":"豁免失败受到 2d8 点穿刺伤害且速度降至0；受困生物或触及内盟友可用动作进行力量（运动）检定对抗游侠法术豁免DC以挣脱。","save":"敏捷豁免 (DEX Save)；挣脱需动作力量（运动）对抗DC","area":"5尺方格","duration":"直至挣脱"},{"name":"Tanglevine","nameZh":"纠缠藤蔓","level":3,"kind":"magic","slot":1,"costGP":null,"enabled":true,"effect":"触发后在半径20尺区域产生法术《纠缠术》(entangle) 效果，无需专注。","save":"同法术 Entangle（力量豁免，DC=游侠法术DC）","area":"半径20尺（触发体型与≤30尺距离自定，或150尺远程引爆）","duration":"1分钟（无需专注）"},{"name":"Snare Trap","nameZh":"套索陷阱","level":3,"kind":"physical","slot":null,"costGP":2,"enabled":true,"effect":"豁免失败陷入倒地 (Prone) 且速度降至0；可用动作进行力量（运动）检定对抗游侠法术豁免DC以挣脱。","save":"力量豁免 (STR Save)；挣脱需动作力量（运动）对抗DC","area":"5尺方格","duration":"直至挣脱"},{"name":"Solestriker","nameZh":"刺足荆棘","level":3,"kind":"magic","slot":1,"costGP":null,"enabled":true,"effect":"触发后在半径20尺区域产生法术《荆棘丛生》(spike growth) 效果，无需专注。","save":"同法术 Spike Growth（察觉DC=游侠法术DC）","area":"半径20尺","duration":"1分钟（无需专注）"},{"name":"Immolation","nameZh":"焚身爆燃","level":5,"kind":"magic","slot":2,"costGP":null,"enabled":true,"effect":"区域内每个生物须进行敏捷豁免，失败受到 6d6 点火焰伤害，成功减半。","save":"敏捷豁免 (DEX Save)","area":"半径20尺球状区域","duration":"立即 (Instantaneous)"},{"name":"Miasma","nameZh":"瘴气毒云","level":5,"kind":"magic","slot":2,"costGP":null,"enabled":true,"effect":"区域内生物须进行体质豁免，失败受到 3d6 点毒素伤害并陷入中毒状态，且维持专注的体质豁免具有劣势。","save":"体质豁免 (CON Save)","area":"半径20尺球状区域","duration":"1分钟（或被强风吹散）"},{"name":"Soulbind","nameZh":"缚魂封印","level":5,"kind":"magic","slot":2,"costGP":null,"enabled":false,"effect":null,"save":null,"area":null,"duration":null},{"name":"Pit Trap","nameZh":"陷坑陷阱","level":5,"kind":"physical","slot":null,"costGP":2,"enabled":true,"effect":"豁免失败坠坑倒地，若铺设尖刺则额外受 4d8 点穿刺伤害；豁免成功则倒地于邻近格，超出DC 5点及以上则不倒地。","save":"敏捷豁免 (DEX Save)","area":"5尺方格、深7尺（仅限建造处原位部署，不可移动）","duration":"永久地形（触发后1分钟重置）"},{"name":"Bewilderment","nameZh":"惑乱心智","level":9,"kind":"magic","slot":3,"costGP":null,"enabled":true,"effect":"区域内生物须进行感知豁免，失败受到 3d10 点心灵伤害并陷入法术《困惑术》(confusion) 效果，每回合结束可重复感知豁免解除。","save":"感知豁免 (WIS Save，每回合结束重复豁免)","area":"半径20尺球状区域","duration":"1分钟（无需专注）"},{"name":"Net Trap","nameZh":"捕网陷阱","level":9,"kind":"physical","slot":null,"costGP":10,"enabled":true,"effect":"豁免失败陷入束缚 (Restrained) 并被吊升至空中20尺；可用动作进行力量检定挣脱或对捕网（AC 10）造成5点挥砍伤害破网；若捕获巨型 (Huge) 或更大体型生物则捕网断裂。","save":"敏捷豁免 (DEX Save)；挣脱需动作力量检定或对AC10造成5点挥砍伤害","area":"20尺方格（含5尺触发格）","duration":"直至挣脱或破网"},{"name":"Thunder Charge","nameZh":"雷鸣爆破","level":9,"kind":"magic","slot":3,"costGP":null,"enabled":true,"effect":"区域内生物须进行体质豁免，失败受到 8d6 点雷鸣伤害并耳聋1分钟；爆炸巨响在2000尺内可闻。","save":"体质豁免 (CON Save)","area":"半径30尺球状区域","duration":"立即（耳聋持续1分钟）"},{"name":"Catapult Trap","nameZh":"弹射陷阱","level":13,"kind":"physical","slot":null,"costGP":15,"enabled":true,"effect":"豁免失败被抛飞60尺落地倒地并受 6d10 点钝击伤害；豁免成功可消耗反应移出范围；若目标为超巨型 (Gargantuan) 则陷阱损坏。","save":"敏捷豁免 (DEX Save；成功可用反应移出区域)","area":"20尺方格（含5尺触发格；仅限建造处原位部署，不可移动）","duration":"立即 (Instantaneous)"},{"name":"Infection","nameZh":"瘟疫感染","level":13,"kind":"magic","slot":4,"costGP":null,"enabled":true,"effect":"区域内生物须进行体质豁免，失败染上由你选定的一种《疫病术》(contagion) 疾病。","save":"体质豁免 (CON Save)","area":"半径20尺球状区域","duration":"同法术 Contagion"},{"name":"Snapfrost","nameZh":"瞬冻寒爆","level":13,"kind":"magic","slot":4,"costGP":null,"enabled":true,"effect":"区域内生物须进行体质豁免，失败受到 6d6 点寒冷伤害，且直至其下回合开始前速度减半并失去反应；豁免成功受一半伤害。","save":"体质豁免 (CON Save)","area":"半径20尺球状区域","duration":"1分钟（无需专注）"},{"name":"Banisher","nameZh":"放逐力场","level":17,"kind":"magic","slot":5,"costGP":null,"enabled":true,"effect":"区域内生物须进行魅力豁免，失败被放逐至一处无害半位面持续1分钟。","save":"魅力豁免 (CHA Save)","area":"半径10尺球状区域","duration":"1分钟（无需专注）"},{"name":"Gravity Well","nameZh":"重力井","level":17,"kind":"magic","slot":5,"costGP":null,"enabled":true,"effect":"形成半径30尺困难地形直至你下回合结束。触发时区域内生物敏捷豁免失败倒地、体质豁免失败打断专注；生物回合开始时力量豁免失败受 2d8 力场伤害并向中心拉近15尺；你下回合结束时坍缩，区域内生物力量豁免失败倒地、被拉向中心并受 6d8 力场伤害，成功减半。","save":"触发：敏捷豁免+体质豁免；回合开始：力量豁免；终结坍缩：力量豁免","area":"半径30尺圆形区域","duration":"持续至你下回合结束（无需专注）"}]}};
const bg3R22aTrapperPrompt=(function r22aTrapperPrompt(level,rulings){
 if(!Number.isInteger(level)||level<3||level>20)return '';
 const t=rulings.trapper;
 const rows=t.traps.filter(x=>x.enabled&&x.level<=level);
 const cfg=rulings.miasma, g=rulings.gravityWell.collapse;
 return [
  '【陷阱大师 · 游侠本职 '+level+' 级】',
  '在游侠 '+t.learningLevels.filter(n=>n<=level).join('、')+' 级已有学习节点；已知总数待证，由 DM 裁定。下列是可选规则，不是角色已学列表。',
  '物理陷阱：花 1 小时制作，通常触发即耗；未触发可花 10 分钟回收一半材料费。陷坑和投射器留在建造地。已经触发的陷坑可花 1 分钟重置。',
  '魔法陷阱：长休后立即制作，至多感知调整值个（至少 1），消耗相应法术位。未部署的成品到下次长休失效。效果无需专注；DC 用游侠法术豁免 DC。',
  '常规陷阱用动作投到 30 尺内空地，下回合开始待发。可花 1 分钟隐藏；物理陷阱用敏捷（盗贼工具）、魔法陷阱用施法属性（奥秘）拆除，失败触发且豁免劣势。移动待发陷阱会触发。魔法陷阱可设触发体型与 30 尺内距离，在 150 尺内用附赠动作或反应引爆、用动作远程拆除。',
  '间距只比较两座已部署或待部署的魔法陷阱中心；少于 40 尺不行，多于 40 尺可用。资料对恰好 40 尺的写法不一，交 DM 裁定。勿限制物理陷阱。',
  level>=7?'7级 · 拆械直觉（本卡改编）：侦查、拆卸机械陷阱的检定具有优势。':'',
  level>=11?'11级 · 导向机关（本卡改编）：亲自部署的陷阱触发时，用反应让范围内一名你看见的盟友免受本次效果。每长休熟练加值次，不回收耗材。':'',
  level>=15?'15 级机关诡计：长休后从电击复苏、溶解、封棺、自毁中选 1；近战命中触发被动每回合至多 1 次，降到 0 HP 触发的爆发每长休至多 1 次。具体时机和效果按已核资料或 DM 裁定。':'',
  ...rows.map(x=>'· '+x.nameZh+'（'+x.name+'，'+(x.kind==='magic'?x.slot+'环':x.costGP+'金币')+'）：'+(x.name==='Miasma'?x.effect.replace('3d6',cfg.dice+'d'+cfg.sides):x.name==='Gravity Well'?x.effect.replace('6d8',g.dice+'d'+g.sides):x.effect)),
 ].filter(Boolean).join('\n');
});
function activateBoundRules(lores, book, state) {
  r22aActivate(lores,book,state,bg3R22aRuleIndex,bg3R22aPromptRulings,bg3R22aTrapperPrompt,activatedRuleIds);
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

const bg3OpeningImage = value => typeof value==='string' && value.length < 82000 && /^data:image\/(?:webp;base64,UklGR|jpeg;base64,\/9j\/)[A-Za-z0-9+/]*={0,2}$/.test(value) ? value : '';
function storyOpeningDraft() {
  const host=progressionHost(),chat=host?.getCurrentChatId?.();
  const owner=host?.groupId ? 'group:'+host.groupId : host?.characters?.[host.characterId]?.avatar;
  if(!chat||!owner) return null;
  try {const x=JSON.parse(window.localStorage.getItem('bg3-tabletop-mvu:opening-draft:v1:'+encodeURIComponent(owner)+':'+encodeURIComponent(chat))||'null');return x?.committed?x.draft:null;}catch{return null;}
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
    const saved=storyOpeningDraft(state);
    const uploaded=(isPlayer && player && player.姓名===saved?.name?.trim()) ? bg3OpeningImage(saved.portraitDataUrl) : '';
    if(uploaded){avatars[name]=uploaded;continue;}
    const actor = state?.同伴档案?.[identity];
    if (actor?.来源 === '自定义同伴') {
      const draft=storyOpeningDraft(state);
      avatars[name]=bg3OpeningImage(draft?.customCompanions?.find(x=>!x.legacyParked&&x.name?.trim()===speaker)?.avatarDataUrl);
      continue;
    }
    if (chapter === '序章' && !(isPlayer && player?.原作起源ID) &&
        !['影心','莱埃泽尔'].includes(identity) && !['在队','营地'].includes(actor?.位置)) {avatars[name]='';continue;}
    if (identity === '邪念' || speaker === 'dark-urge') {
      if (isPlayer || !bg3Portrait.officialDarkUrge(actor)) {avatars[name]='';continue;}
      avatars[name] = originals?.['dark-urge'] || '';
    }
    if (!isPlayer && chapter === '第二幕' && bg3Act2Index.nameKey(speaker)) {
      const npc = bg3Act2Index.resolve(speaker,state,visualEvidence);
      avatars[name] = npc?.src || '';
      if (!npc) continue;
    }
    if(isPlayer && identity) avatars[name]=originals?.[identity] || '';
    const game=avatars[name];
    const stable=bg3Portrait.id(identity,game ? ('assets/'+game.split('/assets/').at(-1)) : '') || (chapter==='第二幕' ? bg3Act2Index.resolve(speaker,state,visualEvidence)?.id : '');
    if(!stable) continue;
    // Floor-verified actors and variant state only; use the same resolver as HUD.
    alternateAvatars[name]=bg3Portrait.anime(stable,isPlayer ? player : actor,chapter,state?.任务与剧情标记?.关键抉择);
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
    const history=id!==latestId(chat);
    // SillyTavern replaces the latest .mes_text throughout a reply. Let the
    // native stream do that without remounting a full journal on each chunk.
    // For continue/swipe, leave an intact prior view in place until the host
    // itself replaces it; never move or hide native sibling controls here.
    if (!history && doc.body?.dataset?.generating==='true') return;
    // The original view stays in place until both rendered markers and a valid story exist.
    if (!box.querySelector(readerStart) || !box.querySelector(readerEnd)) {reset(box);return;}
    const text=String(row.mes??'');
    const rootOld=records.get(box);
    const parsed=rootOld?.text===text ? rootOld.parsed : parse(text);
    if (!parsed.ok) {reset(box);return;}
    const bounds=readerBounds(box,parsed.inlineChoices);
    if (!bounds) {reset(box);return;}
    const swipe=row.swipe_id??0;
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
    const pendingInfo=hasPendingTag && pendingCheckStatus ? pendingCheckStatus(chat,id,snapshot??before) : null;
    const waiting=hasPendingTag;
    let pendingMode=false, pendingError='';
    if (hasPendingTag) {
      if (!pendingInfo || pendingInfo.state==='ready') pendingMode=true;
      else pendingError=pendingInfo.error || '尚未生成有效程序骰据';
    }
    const keyForBranch=branchKey?.(chat,id);
    const checkDetail=keyForBranch && checkBranches?.()?.[keyForBranch]===true ? storyCheckDetail(snapshot,id,swipe) : undefined;
    const check=checkDetail?.text;
    const ok=parsed.blocks.map(block=>!waiting && confirmStoryBlock(block,snapshot,before));
    const scene=snapshot?.世界与场景??before?.世界与场景;
    const portraitState=snapshot??before;
    bg3Portrait.migrate(ctx);
    const portraits=storyPortraitOptions(alternatePortraits,avatars,parsed.blocks,portraitState,portraitState?.世界与场景?.章节,
      portraitState?.世界与场景?.章节==='第二幕' ? bg3Act2Index.evidence(chat.slice(Math.max(0,id-13), id+1)) : []);
    const options={history,scope,playerName:snapshot?.主角?.姓名??before?.主角?.姓名,chapter:scene?.章节,
      region:scene?.当前区域,location:displayMapLocation(scene?.当前地点),time:sceneClockText(scene),period:scene?.时间段,
      date:sceneDayText(scene),
      waiting,...portraits,portraitStyle:bg3Portrait.get(),skillBanners,trustedAvatars,mountFx,onRefresh:()=>go(host(),id,true)};
    const key=JSON.stringify([swipe,history,options.playerName,options.chapter,options.region,options.location,options.time,options.period,options.date,checkDetail,ok,cuts,portraits,options.portraitStyle,pendingMode,pendingError]);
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
      // The host can emit stop/end before clearing the body attribute. The
      // transition itself is the last fallback, including transport errors.
      if (doc.body) observer?.observe(doc.body,{attributes:true,attributeFilter:['data-generating']});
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
      if (change.type==='attributes' && change.target===doc.body && change.attributeName==='data-generating') {
        if (doc.body.dataset.generating!=='true') schedule(latestId(host()?.chat));
        continue;
      }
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
  const disposePortraitPref=bg3Portrait.listen(()=>schedule());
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
    disposePortraitPref();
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
    const explicit = p.image && !/\/assets\/portraits\/(?:companions|story)\//u.test(p.image) ? p.image : '';
    const storedUpload=original?.startsWith('data:') ? original : '';
    const primary=explicit||storedUpload;
    const anime = !primary && (options.portraitStyle === 'anime' || !original) && animeUrl;
    const src = primary || anime || original;
    if (anime) mask.dataset.portrait = 'anime';
    if (src) {
      const image = el('img'); image.alt = ''; image.referrerPolicy = 'no-referrer';
      image.loading = preview || src.startsWith('data:') ? 'eager' : 'lazy'; image.decoding = 'async';
      const position = (y, originY = y) => {
        image.style.objectPosition = p.x + '% ' + y + '%';
        image.style.transformOrigin = p.x + '% ' + originY + '%';
      };
      image.addEventListener('error', () => {
        if (!primary && (anime ? original : animeUrl)) {
          image.addEventListener('error', () => image.remove(), { once: true });
          delete mask.dataset.portrait;
          position(p.y);
          image.style.transform = 'scale(' + p.zoom + ')';
          image.src = anime ? original : animeUrl;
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
      if ((options.portraitStyle === 'anime' || !original) && anime) return 'anime';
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
                bg3Portrait.set('game');
                sourceModeByPerson[who] = 'original';
                show(key);
              },
            }),
            makeModeCard({
              id: 'anime',
              titleText: '二次元头像',
              subText: anime ? '新版立绘 · 全卡生效' : '暂未收录',
              thumbSrc: anime,
              disabled: !anime,
              onSelect: () => {
                bg3Portrait.set('anime');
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
const storyReaderAlternates = {}; // styles resolve via shared atlas, never old built-ins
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
    if(typeof (window.top ?? window.parent)?.EjsTemplate?.evalTemplate!=='function'){
      const newEjs=new Set([300101,300301,300302,300303,300304,300401,300402,300501,300502,300601,300602,300603,200706,200707,200709,200710,300701,300702,300703,300704,300705,300801,300802,300803,731102,731104,731106,731107,751101,751102,751103,751104,751105]);
      for(const name of ['characterLore','globalLore','chatLore','personaLore']){
        const list=lores[name];if(!Array.isArray(list))continue;
        for(let i=0;i<list.length;i++){const row=list[i];if(row?.world===book&&newEjs.has(Number(row.uid)))list[i]={...row,disable:true,constant:false,content:''};}
      }
    }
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
  bg3ReaderRuntime?.stop();
  bg3TerminalHistory?.();
  for (const listener of progressionSubscriptions) listener?.stop?.();
}
return {handlers,stop};

}