/* P10: optional independent campaign ledger. Native time/location/inventory/combat are read-only here. */
(function(root){'use strict';
const KEY='P10巨人战役',MOD='p10.skt',TITLE='风暴之王的雷霆',VERSION=1;
const own=(o,k)=>Object.hasOwn(o??{},k),obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o),arr=x=>Array.isArray(x)?x:[],str=(x,n=500)=>typeof x==='string'?x.trim().slice(0,n):'',copy=x=>JSON.parse(JSON.stringify(x)),id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:@/-]{0,149}$/.test(x)&&!['constructor','prototype','__proto__'].includes(x),dict=x=>obj(x)&&Object.entries(x).every(([k,v])=>id(k)&&obj(v)),uniq=a=>[...new Set(a)],validMinute=n=>Number.isSafeInteger(n)&&n>=0,actorId=x=>x==='player'||id(x),chapter=x=>Number.isInteger(x)&&x>=1&&x<=12;
const FACETS=Object.freeze({throne:'王位',queen:'王后真相',king:'国王',dragon:'蓝龙',lords:'巨人领主',livelihood:'民生',pacts:'盟约'});
const TOWNS=Object.freeze({bryn:'布林·山德',golden:'金色原野',triboar:'三猪镇'});
const MOD_ID=x=>id(x)&&x.startsWith(MOD+'.'),FACT_ID=x=>id(x)&&x.startsWith('p10.fact.'),Visibility=new Set(['public','known','gm']);
const fresh=()=>({version:VERSION,status:'off',startedAt:null,lastMinute:null,activeMinutes:0,currentSceneId:'',events:{},receipts:{},scenes:{},knownNodes:{},facts:{},rumors:{},towns:{},strongholds:{},oracle:{},conches:{},passages:{},sightings:{},outcomes:{},aftermath:{},history:{}});
let formal=false,publicSource=null,content={campaign:[],facts:[],branches:[],gmNotes:[],places:[],actors:[],geography:[],objects:[]}, index={nodes:new Map(),facts:new Map(),branches:new Map(),places:new Map(),actors:new Map(),geography:new Map(),objects:new Map()};
function install(input){
 if(!obj(input))throw Error('P10 内容结构无效');
 const c={campaign:arr(input.campaign),facts:arr(input.facts),branches:arr(input.branches),gmNotes:arr(input.gmNotes??input['gm-notes']??input.gm_notes),places:arr(input.places),actors:arr(input.actors),geography:arr(input.geography),objects:arr(input.objects)};
 const make=(rows,key,valid)=>{const m=new Map();for(const x of rows){if(!obj(x)||!valid(x[key],x)||m.has(x[key]))throw Error('P10 内容标识不合法或重复：'+str(x?.[key],100));m.set(x[key],x);}return m;};
 const nodes=make(c.campaign,'id',(k,x)=>MOD_ID(k)&&chapter(x.chapter)&&(!x.when?.module||x.when.module===MOD));
 const facts=make(c.facts,'id',k=>FACT_ID(k));
 const branches=make(c.branches,'id',k=>nodes.has(k));
 const places=make(c.places,'id',k=>id(k));const actors=make(c.actors,'id',k=>id(k));
 const geography=make(c.geography,'id',k=>id(k));const objects=make(c.objects,'id',k=>MOD_ID(k));
 const gm=make(c.gmNotes,'id',k=>id(k)&&k.startsWith('p10.'));
 for(const note of gm.values()){if(!Array.isArray(note.refs)||!Array.isArray(note.knownBy)||!Array.isArray(note.sourceIds)||typeof note.secret!=='string')throw Error('保密资料缺失边界：'+note.id);}
 for(const x of nodes.values()){
  if(x.visibility!=null&&!Visibility.has(x.visibility))throw Error('无效公开范围：'+x.id);
  if(!Array.isArray(x.refs)||!Array.isArray(x.actions)||!Array.isArray(x.exits))throw Error('缺失场景结构：'+x.id);
  for(const to of x.exits)if(!MOD_ID(to))throw Error('场景出口命名空间无效：'+x.id+' -> '+to);
 }
 for(const b of branches.values()){
  for(const k of ['requires','reveals','effects','next','alternatives'])if(!Array.isArray(b[k])||b[k].some(v=>typeof v!=='string'))throw Error('分支字段无效：'+b.id+' '+k);
  for(const next of b.next)if(!MOD_ID(next))throw Error('分支出口命名空间无效：'+b.id+' -> '+next);
  for(const fid of b.reveals)if(!FACT_ID(fid))throw Error('分支事实命名空间无效：'+b.id+' -> '+fid);
 }
 content=copy(c);index={nodes:new Map(content.campaign.map(x=>[x.id,x])),facts:new Map(content.facts.map(x=>[x.id,x])),branches:new Map(content.branches.map(x=>[x.id,x])),places:new Map(content.places.map(x=>[x.id,x])),actors:new Map(content.actors.map(x=>[x.id,x])),geography:new Map(content.geography.map(x=>[x.id,x])),objects:new Map(content.objects.map(x=>[x.id,x]))};
 return {ok:true,nodes:nodes.size,facts:facts.size,branches:branches.size,gmNotes:gm.size,chapters:uniq(c.campaign.map(x=>x.chapter)).sort((a,b)=>a-b)};
}
function setContent(publicData){
 if(!obj(publicData))throw Error('P10 公共资料结构无效');
 // Public snapshot must never include GM notes; a data packet not yet formal is an empty production catalog.
 const safe={...publicData,gmNotes:[],'gm-notes':[],gm_notes:[]};
 if(publicData.formal!==true){safe.campaign=[];safe.facts=[];safe.branches=[];safe.objects=[];}
 const result=install(safe);formal=publicData.formal===true;publicSource=copy(safe);return result;
}
function setAuthorContent(authorData,authorization={}){
 if(!obj(authorData)||authorData.formal!==true||authorization.authorized!==true||!formal||!publicSource)throw Error('私密资料只允许主持侧显式安装');
 // Merge full author records or the private subset. No private note is returned by a public view.
 const a=authorData.records&&obj(authorData.records)?authorData.records:authorData;
 const merged={...publicSource};
 for(const k of ['campaign','facts','branches','places','actors','geography','objects']){
   const m=new Map(arr(publicSource[k]).map(x=>[x.id,x]));
   for(const q of arr(a[k]))if(q?.id)m.set(q.id,q);
   merged[k]=[...m.values()];
 }
 merged.gmNotes=arr(a.gmNotes??a['gm-notes']??a.gm_notes);
 return install(merged);
}
function formalAvailable(){return formal;}
function ready(){return formal&&index.nodes.size>0;}
let authorFlight=null;
async function ensureAuthor(read,authorization={}){
 if(authorization.authorized!==true||!formal||typeof read!=='function')return {ok:false,error:'请先确认参加冒险。'};
 if(ready())return {ok:true,nodes:index.nodes.size};
 if(authorFlight)return authorFlight;
 authorFlight=(async()=>{try{const a=await read('private/p10-author.json');return setAuthorContent(a,{authorized:true});}catch(e){return {ok:false,error:'暂时不能读取战役资料，未开启。'};}finally{authorFlight=null;}})();
 return authorFlight;
}
function free(s){return s?.拓展?.费伦自由纪?.mode==='faerun_free'&&s.拓展.费伦自由纪.mode_locked===true;}
function clock(s){const p=root.BG3P8Companions?.clock?.(s);if(validMinute(p))return p;const w=s?.世界与场景??{},m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(w.具体时间?.钟点??'');return m&&Number.isSafeInteger(w.经过天数)&&w.经过天数>=1?(w.经过天数-1)*1440+Number(m[1])*60+Number(m[2]):null;}
function where(s){
 const w=s?.世界与场景??{},p=root.BG3P7Bridge?.actual?.(s)??{},a=root.BG3P10Map?.actual?.(s)??root.BG3P10Atlas?.actual?.(s)??{},tr=root.BG3P10Travel?.actual?.(s)??{},loc=w.当前地点,reg=w.当前区域;
 const ids=[p.placeId,a.placeId,a.id,tr.placeId,tr.id,w.当前地点ID].filter(id);
 const possible=content.places.filter(x=>[x.id,x.name,...arr(x.aliases)].includes(loc));
 if(possible.length===1&&(loc===possible[0].id||ids.some(k=>k===possible[0].id||arr(index.geography.get(possible[0].id)?.atlasIds).includes(k)||k===possible[0].parent)||[possible[0].parent,possible[0].district].includes(reg)||str(loc,150)===possible[0].name))ids.push(possible[0].id);
 if(id(loc)&&index.places.has(loc))ids.push(loc);
 // Native atlas alias linkage is only actual location lookup, never a route grant.
 for(const g of content.geography)if(arr(g.atlasIds).some(k=>ids.includes(k)))ids.push(g.id);
 return uniq(ids.filter(id));
}
// Gemini refs also include research leads (SM18/MH21), witnesses and remote relay locations.
const REAL_PLACES=Object.freeze({
 'p10.skt.ch9.lyn-armaal':['p10.place.skt-lyn-armaal'],
 'p10.skt.ch8.ironslag':['p10.place.skt-ironslag'],
 'p10.skt.ch11.grand-dame':['p10.place.yt-river-docks','p10.place.yt-waterbaron-hall'],
 'p10.skt.ch11.morkoth':['p10.place.purple-rocks','p10.place.trackless-sea'],
 'p10.skt.ch12.epilogue':['SM38','MH25','p10.place.skt-maelstrom']
});
const BOARDING_NAMES=Object.freeze({'p10.skt.ch11.grand-dame':/大妇人号|Grand Dame/iu,'p10.skt.ch11.morkoth':/莫科斯号|Morkoth/iu});
function actualBoarding(n,s,proof){
 const rx=BOARDING_NAMES[n?.id];if(!rx)return true;
 return rx.test(String(s?.世界与场景?.当前地点??''))||rx.test(proof)&&/(?:登上|登船|登临|潜入船|踏上|进入船|船舱内|船上|已在.*船|aboard)/iu.test(proof);
}
function nodePlaces(n){if(own(REAL_PLACES,n?.id))return REAL_PLACES[n.id];return uniq([...arr(n?.when?.at),...arr(n?.places),...arr(n?.placeIds),...arr(n?.refs).filter(k=>index.places.has(k)||/^(?:faerun|sword-coast)-\d+-\d+$/.test(k)||/^S[M]\d+$|^MH\d+$/.test(k)||k.startsWith('p10.place.'))].filter(id))}
function matchesDestination(n,at){return id(at)&&nodePlaces(n).some(k=>k===at||arr(index.geography.get(k)?.atlasIds).includes(at));}
function located(n,s){return !!n&&where(s).some(k=>matchesDestination(n,k))}
function raw(s){return own(s?.拓展,KEY)?s.拓展[KEY]:fresh()}
function validStore(r){
 if(!obj(r)||r.version!==VERSION||!['off','active','paused','abandoned','completed'].includes(r.status)||!validMinute(r.activeMinutes)||typeof r.currentSceneId!=='string'||(r.currentSceneId&&!MOD_ID(r.currentSceneId)))return false;
 if(r.status==='off'?(r.startedAt!==null||r.lastMinute!==null):(!validMinute(r.startedAt)||!validMinute(r.lastMinute)||r.lastMinute<r.startedAt))return false;
 const ks=['events','receipts','scenes','knownNodes','facts','rumors','towns','strongholds','oracle','conches','passages','sightings','outcomes','aftermath','history'];
 if(!ks.every(k=>dict(r[k]))||Object.keys(r).some(k=>!['version','status','startedAt','lastMinute','activeMinutes','currentSceneId',...ks].includes(k)))return false;
 if(Object.keys(r.scenes).some(k=>!MOD_ID(k))||Object.keys(r.knownNodes).some(k=>!MOD_ID(k))||Object.keys(r.facts).some(k=>!FACT_ID(k))||Object.keys(r.outcomes).some(k=>!own(FACETS,k)))return false;
 if(Object.values(r.scenes).some(x=>!Number.isSafeInteger(x.visits)||x.visits<1||!validMinute(x.lastAt)||!Array.isArray(x.history)))return false;
 if(Object.values(r.facts).some(x=>!str(x.evidence)||!Array.isArray(x.knownBy)||x.knownBy.some(k=>!actorId(k))))return false;
 if(Object.values(r.conches).some(x=>!id(x.instanceId)||!actorId(x.holder)||!str(x.evidence)||!validMinute(x.atMinute)))return false;
 if(Object.values(r.receipts).some(x=>!id(x.eventId)||!str(x.kind)))return false;
 return true;
}
function write(s,r){if(!validStore(r))throw Error('巨人冒险记录无效');return {...s,拓展:{...s.拓展,[KEY]:r}}}
function refresh(s){const old=raw(s),t=clock(s);if(!own(s?.拓展,KEY)||!validStore(old)||!free(s)||t===null||old.status==='off'||t<=old.lastMinute)return s;const n=copy(old);if(n.status==='active')n.activeMinutes+=t-n.lastMinute;n.lastMinute=t;return write(s,n)}
const knownBy=(r,k,viewer='player')=>own(r.facts,k)&&arr(r.facts[k].knownBy).includes(viewer);
const has=(r,k,viewer='player')=>{const f=index.facts.get(k);if(f?.owner===MOD&&(f?.setBy==='player_opt_in'||arr(f?.setBy).includes('player_opt_in'))&&/(?:[.-])enabled$/u.test(k))return r.status==='active';if(k==='p10.fact.skt.has-conch')return Object.values(r.passages).some(p=>p.to==='p10.skt.ch10.maelstrom');return knownBy(r,k,viewer);};
function requirements(n,r){
 const b=index.branches.get(n.id),required=uniq([...arr(n.when?.requires),...arr(b?.requires)]),excluded=arr(n.when?.excludes);
 const alternatives=arr(b?.alternatives).filter(k=>index.facts.has(k));
 if(excluded.some(k=>has(r,k))||arr(n.when?.stages).length&&!arr(n.when.stages).includes(r.status))return false;
 return required.every(k=>has(r,k))||(alternatives.length>0&&alternatives.some(k=>has(r,k)));
}
function actorExists(s,k){return k==='player'||own(s?.同伴档案,k)||k.startsWith('companion:')&&own(s?.同伴档案,k.slice(10))||index.actors.has(k)}
function visibleKnown(r,k,viewer='player'){return own(r.scenes,k)||arr(r.knownNodes[k]?.knownBy).includes(viewer)}
function nextNodes(n){const b=index.branches.get(n.id);return uniq([...arr(n.exits),...arr(b?.next)]).filter(k=>index.nodes.has(k))}
function town(n){const x=[n?.town,n?.townId,n?.name,n?.title,...nodePlaces(n),...arr(n?.refs).map(k=>index.places.get(k)?.name)].filter(Boolean).join(' ');return /布林[·・\s-]*山德|bryn[\s-]*shander|\bbryn\b/i.test(x)?'bryn':/金色原野|黄金原野|goldenfields|\bgolden\b/i.test(x)?'golden':/三猪镇|triboar/i.test(x)?'triboar':null}
function bag(s){
 const ret=[];for(const [holder,actor] of [['player',s?.主角],...Object.entries(s?.同伴档案??{}).map(([k,v])=>['companion:'+k,v])]){
  for(const field of ['关键物品','背包'])for(const row of arr(actor?.[field]))if(row?.数量===1&&id(row.实例ID)&&!ret.some(x=>x.holder===holder&&x.row.实例ID===row.实例ID))ret.push({holder,row});
 }
 return ret;
}
function conchName(row){const ident=row?.目录ID,name=row?.名称??row?.物品??row?.名字??'';const o=index.objects.get(ident);if(o&&(o.kind==='conch'||o.type==='conch'))return true;return /^(?:传送海螺|巨人(?:传送)?海螺|Conch of Teleportation)(?:（[^）]{1,40}）| \([^)]{1,40}\))?$/i.test(name)}
function heldConches(s,r){return Object.values(r.conches).filter(c=>bag(s).some(x=>x.holder===c.holder&&x.row.实例ID===c.instanceId&&conchName(x.row)))}
const statusLabel={off:'未开启',active:'进行中',paused:'已暂停',abandoned:'已退出',completed:'已完结'};
const REAL_LABELS=Object.freeze({'p10.skt.ch1.nightstone':'夜石村','p10.skt.ch1.caves':'滴水洞窟','p10.skt.ch1.zephyros':'云塔','p10.skt.ch3.frontier':'北地旅途','p10.skt.ch4.eye-arrival':'父神之眼','p10.skt.ch4.relic-hunt':'乌斯伽圣丘','p10.skt.ch4.airship':'飞空艇约定','p10.skt.ch4.eye-return':'重返父神之眼','p10.skt.ch11.grand-dame':'大妇人号','p10.skt.ch11.morkoth':'莫科斯号','p10.skt.ch12.epilogue':'战后余波'});
function nodeName(n){return str(n?.name??n?.title,100)||REAL_LABELS[n?.id]||str(index.places.get(nodePlaces(n)[0])?.name,100)||str(n?.visible,52)||'已知地点';}
function terminal(n,r){return n?.chapter===12&&(index.nodes.has('p10.skt.ch12.epilogue')?n.id==='p10.skt.ch12.epilogue'&&has(r,'p10.fact.skt.iymrith-fate-decided'):true);}
function publicNode(n,r,s,viewer='player'){
 const record=r.scenes[n.id],known=r.knownNodes[n.id],isHere=r.status==='active'&&r.currentSceneId===n.id&&located(n,s);
 // Remote hearsay exposes only the actually heard words, not formal narrative data.
 const label=record?str(record.label,100)||nodeName(n):str(known?.label,100)||'听来的地点';
 const details=record?str(record.summary,500):str(known?.summary,500);
 // Real source actions contain unearned clues or future outcomes; present neutral intent, not the original hidden label.
 const simple={combat:'准备应对战斗',talk:'展开交涉',travel:'另寻行程',care:'设法救助',explore:'观察与查证',investigate:'继续调查',stealth:'谨慎潜行',rest:'暂作休整'};
 const actions=isHere&&n.visibility!=='gm'?arr(n.actions).map(a=>({label:n.id.includes('.fixture.')?str(a.label,120):(simple[a.intent]||'采取其他办法'),intent:str(a.intent,80)})).filter((a,i,list)=>a.label&&list.findIndex(b=>b.label===a.label)===i):[];
 return {id:n.id,label,summary:details,visited:record?.visits??0,here:isHere,lastAt:record?.lastAt??known?.atMinute,actions,knownExits:uniq(Object.values(r.history).filter(q=>q.kind==='route'&&(q.from===n.id||q.to===n.id)).map(q=>q.from===n.id?q.to:q.from)).filter(k=>visibleKnown(r,k,viewer)&&own(r.scenes,k))};
}
function view(s,viewer='player'){
 const r=raw(s);const invalid=!validStore(r);if(invalid)return {id:MOD,name:TITLE,status:'off',available:free(s),formalAvailable:formal,ready:false,invalid:true,nodes:[],facts:[],rumors:[],sightings:[],relations:[],outcomes:[],oracle:[],conches:[],aftermath:[],prior:[],canComplete:false};
 const x=raw(refresh(s)),visible=x.status==='off'?[]:content.campaign.filter(n=>visibleKnown(x,n.id,viewer)).map(n=>publicNode(n,x,s,viewer));
 const nodeIds=new Set(visible.map(n=>n.id));const links=[];for(const n of visible)for(const to of n.knownExits)if(nodeIds.has(to)&&!links.some(a=>a.from===to&&a.to===n.id))links.push({from:n.id,to});
 const facts=Object.entries(x.facts).filter(([,f])=>arr(f.knownBy).includes(viewer)).map(([key,f])=>({key,sceneId:f.sceneId,summary:str(f.summary,500),evidence:str(f.evidence,300),atMinute:f.atMinute,source:str(f.sourceLabel,100)}));
 const rumors=Object.values(x.rumors).filter(f=>arr(f.knownBy).includes(viewer)).map(f=>({summary:str(f.summary,500),source:str(f.sourceLabel,100),atMinute:f.atMinute}));
 const sightings=Object.values(x.sightings).filter(q=>arr(q.knownBy).includes(viewer)).map(q=>({label:q.label,region:q.region,direction:q.direction,seenAt:q.seenAt,note:q.note,exact:q.exact&&q.seenAt===clock(s)?q.exact:''}));
 return {id:MOD,name:TITLE,status:x.status,statusLabel:statusLabel[x.status],available:free(s),formalAvailable:formal,ready:ready(),nodes:visible,links,here:visible.find(n=>n.here)?.id??'',facts,rumors,sightings,relations:Object.entries(x.history).filter(([,q])=>q.kind==='relation'&&arr(q.knownBy).includes(viewer)).map(([key,q])=>({key,sceneId:q.sceneId,label:q.label,summary:q.summary,source:q.sourceLabel})),outcomes:Object.entries(x.outcomes).filter(([,q])=>arr(q.knownBy).includes(viewer)).map(([k,q])=>({label:FACETS[k],summary:q.summary,source:q.sourceLabel})),oracle:Object.values(x.oracle).filter(q=>arr(q.knownBy).includes(viewer)).map(q=>({question:q.question,answer:q.answer,source:q.sourceLabel})),conches:heldConches(s,x).map(c=>({label:c.label,holder:c.holder,note:'仍在真实背包；按已知使用条件办理。'})),aftermath:Object.values(x.aftermath).filter(q=>arr(q.knownBy).includes(viewer)).map(q=>({label:q.label,summary:q.summary})),prior:Object.values(x.history).filter(q=>q.kind==='prior'&&arr(q.knownBy).includes(viewer)).map(q=>({label:q.label,summary:q.summary})),canComplete:x.status==='active'&&!!visible.find(q=>q.here&&terminal(index.nodes.get(q.id),x))};
}
function apply(s,a,ctx={}){
 const fail=error=>({ok:false,state:s,error});if(!free(s)||!obj(a)||a.confirmed!==true||!id(a.eventId)||s?.当前遭遇?.战斗中)return fail('仅在自由冒险且战斗外确认事项。');
 const old=raw(s);if(!validStore(old))return fail('冒险旧档需检查，未修改。');if(own(old.events,a.eventId))return {ok:true,state:s,duplicate:true};
 const t=clock(s);if(t===null)return fail('游戏时间未确定。');const r=copy(raw(refresh(s))),proof=str(a.evidence,600),manual=ctx.manual===true,story=ctx.storyAuthority===true&&typeof ctx.storyMessage==='string'&&typeof ctx.storyReply==='string'&&!!proof&&ctx.storyReply.includes(proof);
 const n=index.nodes.get(a.sceneId||r.currentSceneId),active=()=>r.status==='active',isHere=()=>located(n,s)&&r.currentSceneId===n?.id;
 const native=id(a.receiptId)&&!own(r.receipts,a.receiptId)?ctx.nativeReceipts?.[a.receiptId]:null;
 function useReceipt(kinds,check=()=>true){if(!obj(native)||!arr(kinds).includes(native.kind)||native.valid===false||!check(native))return false;r.receipts[a.receiptId]={kind:native.kind,eventId:a.eventId};return true;}
 const evidence=()=>!!proof&&(story||manual||native?.actual===true),settled=()=>active()&&evidence();
 const audience=(allowOthers=false)=>{const a0=arr(a.knownBy).filter(k=>actorId(k)&&actorExists(s,k));return uniq(allowOthers?a0.length?a0:['player']:a0.filter(k=>k==='player'||a0.length===1&&k.startsWith('companion:')).length?a0.filter(k=>k==='player'||k.startsWith('companion:')):['player'])};
 const rec=x=>({...x,evidence:proof,atMinute:t,eventId:a.eventId,knownBy:audience()});
 // The module never calls native APIs to move, mint items, modify combat, or pay people.
 switch(a.type){
 case 'activate':{
  if(r.status!=='off'||!ready()||!(manual||story&&explicitLifecycle(ctx.storyMessage,'activate')))return fail('需要玩家明确开启可选冒险。');
  r.status='active';r.startedAt=t;r.lastMinute=t;break;
 }
 case 'pause':case 'resume':case 'leave':{
  if(!(manual||story&&explicitLifecycle(ctx.storyMessage,a.type)))return fail('需要玩家明确确认。');
  if(a.type==='pause'&&!active()||a.type==='resume'&&!['paused','abandoned'].includes(r.status)||a.type==='leave'&&!['active','paused'].includes(r.status))return fail('当前没有可进行此操作的冒险。');
  r.status=a.type==='pause'?'paused':a.type==='resume'?'active':'abandoned';r.lastMinute=t;break;
 }
 case 'hear':{
  if(!settled()||!n||n.visibility==='gm'||!str(a.label,100)||!str(a.summary,500))return fail('需要实际听到的地点称呼和消息。');
  // Never use formal unknown name, label, chapter number or narrative text as fallback.
  if(story&&(!ctx.storyReply.includes(a.label)||!ctx.storyReply.includes(a.summary)))return fail('地点消息须为实际听闻的原文。');
  if(!r.knownNodes[n.id])r.knownNodes[n.id]=rec({label:str(a.label,100),summary:str(a.summary,500),sourceLabel:str(a.sourceLabel,100)});
  break;
 }
 case 'scene':case 'revisit':{
  if(a.type==='revisit'&&['paused','abandoned','completed'].includes(r.status)){
   if(!n||!own(r.scenes,n.id)||!located(n,s)||!evidence())return fail('仅可补记已亲历地点的实际回访。');
   const v=r.scenes[n.id];v.visits++;v.lastAt=t;v.summary=str(a.summary??proof,500);v.history.push({eventId:a.eventId,kind:'revisit-after',evidence:proof,atMinute:t});break;
  }
  if(!settled()||!n||!located(n,s)||!actualBoarding(n,s,proof))return fail('尚未实际抵达或确认此处。');
  const already=own(r.scenes,n.id);
  const prior=index.nodes.get(r.currentSceneId);
  const entered=Object.values(r.passages).some(p=>p.to===n.id);const linked=!n.interior||already||entered||prior&&nextNodes(prior).includes(n.id);
  const gates=requirements(n,r)||entered||already;
  // A verified native arrival/alternate passage can establish non-scripted entry; no unseen rewards or facts are granted.
  const alternate=!(gates&&linked)&&useReceipt(['arrival','travel','passage'],q=>q.actual===true&&(q.to===n.id||matchesDestination(n,q.to??q.placeId)));
  if(!gates&&!alternate||!linked&&!alternate)return fail('当前没有已确认的进入条件或既成行程。');
  if(n.chapter===10&&!Object.keys(r.passages).length){
   const passage=useReceipt(['arrival','travel','passage'],q=>(q.to===n.id||matchesDestination(n,q.to??q.placeId))&&q.actual===true&&q.method&&!/(?:海螺|conch|传送|teleport)/iu.test(q.method));
   if(!passage)return fail('王廷入口需要已确认的真实通行；拥有地点图签或海螺并不等于抵达。');
   r.passages[a.eventId]=rec({method:'已证实的替代通行',to:n.id,receiptId:a.receiptId});
  }
  if(n.visibility==='gm'&&(!str(a.label,100)||!story||!ctx.storyReply.includes(a.label)))return fail('隐藏场景须以玩家已经看见的称呼记录。');
  const v=r.scenes[n.id]??{visits:0,history:[],firstAt:t,label:str(a.label,100)&&(!story||ctx.storyReply.includes(a.label))?str(a.label,100):n.visibility==='gm'?'已亲历的场景':nodeName(n)};
  v.visits++;v.lastAt=t;v.summary=str(a.summary??proof,500);v.history.push({eventId:a.eventId,kind:a.type,evidence:proof,atMinute:t});r.scenes[n.id]=v;if(prior&&prior.id!==n.id&&nextNodes(prior).includes(n.id)&&own(r.scenes,prior.id))r.history[a.eventId]=rec({kind:'route',from:prior.id,to:n.id});r.currentSceneId=n.id;
  const townId=n.chapter===2&&town(n);if(townId){r.towns[townId]??={visits:0,results:[]};r.towns[townId].visits++;r.towns[townId].lastSceneId=n.id;}
  if(n.chapter>=5&&n.chapter<=9){const k='ch'+n.chapter;r.strongholds[k]??={visits:0,results:[]};r.strongholds[k].visits++;r.strongholds[k].lastSceneId=n.id;}
  break;
 }
 case 'resolve':{
  if(!settled()||!isHere()||!str(a.result,500))return fail('必须在已抵达的场景中记录实际结果。');
  if(a.alternative!==true&&(!Number.isInteger(a.actionIndex)||!n.actions[a.actionIndex]))return fail('请选择已见行动或记录自由解法。');
  const v=r.scenes[n.id],q=rec({kind:'resolve',summary:str(a.result,500),alternative:a.alternative===true,actionIndex:Number.isInteger(a.actionIndex)?a.actionIndex:null});v.history.push(q);v.summary=q.summary;
  const townId=n.chapter===2&&town(n);if(townId&&r.towns[townId])r.towns[townId].results.push(q);
  if(n.chapter>=5&&n.chapter<=9&&r.strongholds['ch'+n.chapter])r.strongholds['ch'+n.chapter].results.push(q);
  break;
 }
 case 'rumor':{
  if(!settled()||!str(a.summary,500))return fail('只记已经听到的消息。');
  if(story&&!ctx.storyReply.includes(a.summary))return fail('传闻须有实际原文。');
  r.rumors[a.eventId]=rec({summary:str(a.summary,500),sourceLabel:str(a.sourceLabel,100)});break;
 }
 case 'fact':{
  const f=index.facts.get(a.factId),b=n&&index.branches.get(n.id),declared=arr(b?.reveals).includes(a.factId);
  if(!settled()||!f||f.owner!==MOD||!str(a.summary,500)||['p10.fact.skt.enabled','p10.fact.skt.paused','p10.fact.skt.has-conch','p10.fact.skt.completed'].includes(f.id))return fail('需要本战役可独立记录的事实与明确摘要。');
  // A guessed secret or a node merely listed in a map is not evidence. Explicit branch revelation or independent native fact receipt.
  const extraBranch=Object.hasOwn({'p10.fact.skt.harshnag-absent':['p10.skt.ch3.frontier','p10.skt.ch4.eye-arrival'],'p10.fact.skt.goose-chip-lost':['p10.skt.ch10.maelstrom','p10.skt.ch11.grand-dame'],'p10.fact.skt.iymrith-exposed-early':['p10.skt.ch10.maelstrom']},f.id)&&({'p10.fact.skt.harshnag-absent':['p10.skt.ch3.frontier','p10.skt.ch4.eye-arrival'],'p10.fact.skt.goose-chip-lost':['p10.skt.ch10.maelstrom','p10.skt.ch11.grand-dame'],'p10.fact.skt.iymrith-exposed-early':['p10.skt.ch10.maelstrom']}[f.id]).includes(n?.id);
  if(!(isHere()&&(declared||extraBranch)&&story||useReceipt(['fact-evidence'],q=>q.factId===f.id&&q.actual===true)))return fail('本处尚无证实这项事实的依据。');
  if(story&&!ctx.storyReply.includes(a.summary))return fail('事实摘要须来自本轮实际可见答复。');
  r.facts[f.id]=rec({summary:str(a.summary,500),sourceLabel:str(a.sourceLabel,100),sceneId:n?.id??''});break;
 }
 case 'oracle':{
  if(!settled()||!isHere()||n.chapter!==4||!str(a.question,300)||!str(a.answer,400)||story&&(!ctx.storyMessage.includes(a.question)||!ctx.storyReply.includes(a.answer)))return fail('神谕仅保存实际提问与已听到的回答。');
  r.oracle[a.eventId]=rec({question:str(a.question,300),answer:str(a.answer,400),sourceLabel:str(a.sourceLabel,100)||nodeName(n)});break;
 }
 case 'conch':{
  const item=bag(s).find(x=>x.holder===a.holder&&x.row.实例ID===a.instanceId&&conchName(x.row));
  if(!settled()||!item||!useReceipt(['inventory'],q=>q.instanceId===a.instanceId&&q.holder===a.holder&&q.actual===true)||!isHere()||n.chapter<5||n.chapter>9)return fail('须有据点现场确认的原物交接与真实背包实例。');
  if(Object.values(r.conches).some(c=>c.instanceId===a.instanceId))return fail('此海螺已记录，不再重复登记。');
  r.conches[a.instanceId]=rec({instanceId:a.instanceId,holder:a.holder,label:str(item.row.名称??item.row.物品,100)||'传送海螺',sourceNode:n.id});break;
 }
 case 'custody':{
  if(!settled()||!id(a.instanceId)||!own(r.conches,a.instanceId))return fail('未记录过这件真实海螺。');
  const prev=r.conches[a.instanceId],item=bag(s).find(x=>x.holder===a.holder&&x.row.实例ID===a.instanceId&&conchName(x.row));
  if(!item||!useReceipt(['inventory'],q=>q.instanceId===a.instanceId&&q.holder===a.holder&&q.actual===true&&q.fromHolder===prev.holder))return fail('须有同一原物的真实交接回执。');
  r.conches[a.instanceId]={...prev,holder:a.holder,evidence:proof,eventId:a.eventId,atMinute:t};break;
 }
 case 'court-passage':{
  if(!settled()||!n||n.chapter!==10||!located(n,s))return fail('须实际抵达王廷，查看地图不会移动。');
  const q=native;if(!q||q.actual!==true||!(q.to===n.id||matchesDestination(n,q.to??q.placeId)))return fail('需真实通行回执。');
  if(q.method==='conch'){
   // One actual held instance is sufficient; do not require the other four branches.
   if(q.usable!==true||q.conditionsMet!==true||!heldConches(s,r).some(c=>c.instanceId===q.instanceId))return fail('未找到实际可用且已满足使用条件的海螺。');
  }else if(!str(q.method,80)||(/(?:海螺|conch|传送|teleport)/iu.test(q.method)&&q.conditionsMet!==true))return fail('须确认实际替代通行方式与必要条件。');
  if(!useReceipt(['passage','arrival','travel'],x=>x===q))return fail('通行回执无效。');
  r.passages[a.eventId]=rec({method:q.method==='conch'?'海螺':'已证实的替代通行',to:n.id,instanceId:q.method==='conch'?q.instanceId:'',receiptId:a.receiptId});break;
 }
 case 'sighting':{
  if(!settled()||!id(a.objectId)||!str(a.label,100)||!str(a.region,150)||story&&!ctx.storyReply.includes(a.label))return fail('仅记录实际目击的地点或船只。');
  const tracked=str(a.exact,150)&&useReceipt(['tracking'],q=>q.objectId===a.objectId&&q.actual===true&&q.exact===a.exact);
  if(a.exact&&!tracked)return fail('未确认追踪成功，不记录精确现位。');
  r.sightings[a.objectId]=rec({label:str(a.label,100),region:str(a.region,150),direction:str(a.direction,100),seenAt:t,note:str(a.summary??proof,300),exact:tracked?str(a.exact,150):''});break;
 }
 case 'relation':{
  if(!settled()||!id(a.actorId)||!index.actors.has(a.actorId)||!str(a.summary,500))return fail('仅记录实际接触或收到可信来信的人。');
  const actor=index.actors.get(a.actorId),names=[actor.name,...arr(actor.aliases)];if(story&&!names.some(v=>v&&ctx.storyReply.includes(v))||!isHere()&&!useReceipt(['message','encounter'],q=>q.actorId===a.actorId&&q.actual===true))return fail('关系来源尚未证实。');
  r.history[a.eventId]=rec({kind:'relation',sceneId:isHere()?n.id:'',actorId:a.actorId,label:str(actor.name,100),summary:str(a.summary,500),sourceLabel:str(a.sourceLabel,100)});break;
 }
 case 'outcome':{
  if(!settled()||!isHere()||!own(FACETS,a.facet)||!str(a.summary,500))return fail('需要当前场景实际发生的独立结果。');
  const allowed={throne:[10,12],queen:[10,11,12],king:[10,11,12],dragon:[10,12],lords:[5,6,7,8,9,10,12],livelihood:[1,2,3,5,6,7,8,9,12],pacts:[1,2,3,4,5,6,7,8,9,10,11,12]};
  if(!allowed[a.facet].includes(n.chapter))return fail('该结果与当前事件无直接关系。');
  // Never infer a successful rescue, full restored order or allegiance from one branch completion.
  r.outcomes[a.facet]=rec({summary:str(a.summary,500),sourceLabel:str(a.sourceLabel,100)||nodeName(n)});break;
 }
 case 'aftermath':{
  if(!['active','paused','abandoned','completed'].includes(r.status)||!evidence()||!str(a.summary,500)||!str(a.label,100))return fail('仅记录真实余波。');
  r.aftermath[a.eventId]=rec({label:str(a.label,100),summary:str(a.summary,500)});break;
 }
 case 'history':{
  if(!['active','paused'].includes(r.status)||!manual||!proof||!str(a.summary,500)||a.actualPrior!==true)return fail('旧经历仅补记玩家明确确认的一件事实。');
  // No auto-grant, no automatic visited/arrival or chapter switch.
  r.history[a.eventId]=rec({kind:'prior',sceneId:n&&visibleKnown(r,n.id)?n.id:'',label:str(a.label,100)||'已确认的旧经历',summary:str(a.summary,500)});break;
 }
 case 'complete':{
  if(!active()||!isHere()||!terminal(n,r)||!(manual||story)||!proof||a.confirmEnding!==true)return fail('只在实际终局之后确认结束；其他路线可选择退出或继续。');
  r.status='completed';if(index.facts.has('p10.fact.skt.completed'))r.facts['p10.fact.skt.completed']=rec({summary:'已明确确认主线告一段落。',sourceLabel:'本人决定',sceneId:n.id});break;
 }
 default:return fail('未识别的冒险事项。');
 }
 r.events[a.eventId]={type:a.type,atMinute:t};return {ok:true,state:write(s,r)};
}
function explicitLifecycle(message,type){const m=str(message,1500),words={activate:'开启|启动|开始|加入',pause:'暂停|搁置',resume:'继续|恢复|重返',leave:'退出|离开|结束'};return !!words[type]&&m.includes(TITLE)&&new RegExp(words[type],'u').test(m)&&!/(?:不|别|拒绝|是否|吗|？|\?)/u.test(m)}
function strip(s){if(!own(s?.拓展,KEY))return s;const ext={...s.拓展};delete ext[KEY];return {...s,拓展:ext}}
function restoreOwned(n,b){const ext={...n.拓展};if(own(b?.拓展,KEY))ext[KEY]=copy(b.拓展[KEY]);else delete ext[KEY];return {...n,拓展:ext}}
function filterCommands(commands,b){if(!Array.isArray(commands))return;for(let i=commands.length-1;i>=0;i--){const x=commands[i];let p;try{if(x?.reason==='json_patch')p=JSON.parse(x.full_match)}catch{}const loc=String(p?.path??x?.args?.[0]??x?.path??'');if(loc.includes(KEY)||String(p?.from??'').includes(KEY)){commands.splice(i,1);continue;}if(!p||!obj(p.value))continue;const scrub=v=>{if(!v||typeof v!=='object')return;for(const k of Object.keys(v))if(k===KEY)delete v[k];else scrub(v[k]);};scrub(p.value);if(loc==='/拓展'&&own(b?.拓展,KEY))p.value[KEY]=copy(b.拓展[KEY]);if((loc==='/'||!loc)&&obj(p.value.拓展)&&own(b?.拓展,KEY))p.value.拓展[KEY]=copy(b.拓展[KEY]);x.full_match=JSON.stringify(p);if(x.args?.length>=2)x.args[1]=JSON.stringify(p.value);}}
function gate(e,s,viewer='player'){
 const r=raw(s);if(!validStore(r)||!free(s)||r.status!=='active'||!obj(e))return false;
 const g=e.when??{},known=arr(g.requires).every(k=>has(r,k,viewer))&&!arr(g.excludes).some(k=>has(r,k,viewer));
 if(e.scope==='secret'||e.visibility==='gm'){return arr(g.requires).length>0&&known&&arr(g.at).length>0&&arr(g.at).some(k=>where(s).includes(k));}
 return known&&(!arr(g.at).length||arr(g.at).some(k=>where(s).includes(k)));
}
function eligibleHere(s){
 const r=raw(s);if(!free(s)||!validStore(r)||r.status!=='active')return [];
 // Only candidates at the actual place. This is host context, not a player map projection.
 return content.campaign.filter(n=>n.visibility!=='gm'&&located(n,s)&&(requirements(n,r)||Object.values(r.passages).some(q=>q.to===n.id))&&(n.chapter!==10||Object.values(r.passages).some(q=>q.to===n.id)||own(r.scenes,n.id))).map(n=>({id:n.id,label:nodeName(n),visible:n.id.includes('.fixture.')?str(n.visible,500):'实际抵达相关地点；仅按玩家行动揭示当下可见信息。',choices:arr(n.actions).map(a=>({intent:str(a.intent,50)})),recordableFacts:arr(index.branches.get(n.id)?.reveals).filter(k=>index.facts.has(k)&&k!=='p10.fact.skt.has-conch'&&k!=='p10.fact.skt.completed')})).slice(0,3);
}
function context(s){
 const r=raw(s);if(!free(s)||!validStore(r)||r.status!=='active')return '';
 const v=view(s),current=v.nodes.find(x=>x.here);
 const known={candidateHere:eligibleHere(s),current:current?{id:current.id,label:current.label,summary:current.summary,actions:current.actions}:null,facts:v.facts.slice(-6),rumors:v.rumors.slice(-4),sightings:v.sightings.slice(-3),relations:v.relations.slice(-3),oracle:v.oracle.slice(-2),outcomes:v.outcomes.slice(-3),aftermath:v.aftermath.slice(-2),prior:v.prior.slice(-2)};
 return '【北地冒险已知信息】'+JSON.stringify(known).slice(0,4000)+'。只按玩家实际行动、依据与当前地点推进；未知的地点、身份、结局与未亲历内容不得主动透露。询价、查看、传闻或猜测均不移动、发奖、确认事实或开启战役。可交涉、撤退、另寻线索、合理绕行，不强制战斗、集齐五处或自动授予海螺。'; 
}
function modelPrompt(s,message=''){
 const r=raw(s);if(!formal||!free(s)||!validStore(r))return '';
 const explicit=['activate','pause','resume','leave'].some(x=>explicitLifecycle(message,x));
 if(r.status!=='active'&&!explicit)return '';
 const m=str(message,1200),choices=eligibleHere(s),current=index.nodes.get(r.currentSceneId),local=current&&located(current,s)?current:null;
 const subject=/风暴之王的雷霆|巨人|海螺|神谕|王廷|北地[^。！？]{0,10}(?:消息|线索|冒险)|夜石村|父神之眼|大妇人号|莫科斯号|林·阿玛尔|格鲁堤豪格|死石裂谷|斯瓦尔德堡|铁渣熔炉|大漩涡|埃诺奥克/u.test(m);
 const action=/(?:调查|查证|营救|护送|交涉|战斗|潜入|追踪|登船|登城|前往|抵达|探访|询问.*线索|搜查|追查|向导|撤退|解救|冒险)/u.test(m);
 const relevant=explicit||subject||action&&(choices.length>0||!!local);
 if(!relevant)return '';
 const brief=context(s);
 if(!brief&&!explicit)return '';
 const exact=choices.filter(x=>m.includes(x.label));
 const picked=local??(exact.length===1?index.nodes.get(exact[0].id):choices.length===1?index.nodes.get(choices[0].id):null);
 // Only one actually local chapter's authored scene after a campaign-relevant player action. GM notes remain actor-gated and never bulk injected.
 const source=picked&&!explicit&&located(picked,s)&&picked.visibility!=='gm'?'\n【主持当前地点资料；渐进揭示，绝非玩家已知】'+JSON.stringify({id:picked.id,visible:str(picked.visible,800),actions:arr(picked.actions).slice(0,4).map(x=>({label:str(x.label,250),intent:str(x.intent,50),effect:str(x.effect,300)})),failure:str(picked.fail,250),revisit:str(picked.return,250)}).slice(0,2400)+'。资料中隐藏动机、证据、具体道具和结局需经过实际行动方能揭示或记录；禁止自动授予、自动移动、直接复述未发现内容。': '';
 return (brief?brief+'\n':'')+source+'\n仅已明确选择或真实发生时提交 /冒险事件：{类型:"手札事项",动作:"P10巨人战役",战役:"p10.skt",操作:"activate|pause|resume|leave|scene|revisit|resolve|hear|rumor|fact|oracle|relation|sighting|outcome|aftermath|complete|court-passage",场景ID:"当前已知的内部编号",依据:"本轮实际发生的正文原句"}。先实际叙事，不伪造回执。scene 须已抵达，resolve 用选项（零起）或自由解法:true及结果；fact 用事实ID（字段：事实）及摘要（实际原句），hear 用称呼及摘要（真实听闻原句）；oracle 用问题、回答；relation 用人物ID及摘要；sighting 仅真实目击物件、称呼、区域及航向；outcome 用结果维度 throne/queen/king/dragon/lords/livelihood/pacts 与摘要，不推演其它结局。完成须玩家明确确认:确认结局:true。任何资产、通行、追踪精确位置需原系统真实回执，未知不写。';
}
function gmContext(s,{actorId:viewer,currentSceneId}={}){
 const r=raw(s),n=index.nodes.get(currentSceneId||r.currentSceneId);if(!validStore(r)||r.status!=='active'||!free(s)||!n||!located(n,s)||r.currentSceneId!==n.id||!id(viewer))return '';
 // Only local notes known by the actual speaker; unrecognized reveal expressions remain closed.
 const notes=content.gmNotes.filter(g=>arr(g.refs).includes(n.id)&&arr(g.knownBy).includes(viewer));
 const actor=index.actors.get(viewer);if(!actor||!(arr(n.refs).includes(viewer)||arr(actor.places).some(k=>where(s).includes(k))))return '';
 if(!notes.length)return '';
 return '【主持者此地保密背景，不作为玩家已知信息】'+JSON.stringify(notes.map(g=>({secret:str(g.secret,400),revealWhen:str(g.revealWhen,200)||arr(g.revealWhen).map(x=>str(x,120))}))).slice(0,1200)+'。只有实际证据符合揭示条件才可告知；不要向按钮、地图、摘要、双语译文或不知情人物泄露。';
}
function nativeInventory(s,b,events,o){
 if(raw(s).status!=='active'||!free(s)||!str(o.reply))return s;
 const before=bag(b),after=bag(s);
 for(const item of after){
  if(!conchName(item.row)||after.filter(x=>x.row.实例ID===item.row.实例ID).length!==1)continue;
  const name=item.row.名称??item.row.物品??item.row.名字??'',prior=before.find(x=>x.row.实例ID===item.row.实例ID);
  if(prior&&prior.holder===item.holder)continue;
  const record=raw(s).conches[item.row.实例ID];
  const evt=arr(events).find(e=>e?.类型==='取得物品'&&e.数量===1&&e.物品===name&&e.角色===(item.holder==='player'?'主角':item.holder.slice(10))&&id(e.事件)&&str(e.依据)&&o.reply.includes(e.依据)&&s.回合结算?.已结算?.[e.事件]===true&&!b.回合结算?.已结算?.[e.事件]);
  if(!evt)continue;
  const rid='p10-skt:inventory:'+evt.事件; if(!id(rid))continue;
  const a={type:record?'custody':'conch',confirmed:true,eventId:rid,evidence:evt.依据,holder:item.holder,instanceId:item.row.实例ID,receiptId:rid};
  const q=apply(s,a,{nativeReceipts:{[rid]:{kind:'inventory',actual:true,holder:item.holder,fromHolder:prior?.holder,instanceId:item.row.实例ID}}});
  if(q.ok)s=q.state;
 }
 return s;
}
function reconcile(n,b,events,o={}){
 let s=refresh(restoreOwned(n,b));if(o.extra||o.localCombat||!free(s)||!o.message||!o.reply)return s;
 const tr=o.travelReceipt,rt=raw(s),fd=str(o.floorKey,70).replace(/[^A-Za-z0-9_.:@/-]/g,'_');
 if(rt.status==='active'&&fd&&tr?.status==='executed'&&tr.actual===true&&tr.kind==='arrival'&&tr.floorKey===o.floorKey&&str(tr.mode,80)&&!/(?:海螺|conch|传送|teleport)/iu.test(tr.mode)){
  const targets=content.campaign.filter(x=>x.chapter===10&&located(x,s)&&matchesDestination(x,tr.destinationId));
  if(targets.length===1&&!Object.values(rt.passages).some(x=>x.to===targets[0].id)){
   const rid='p10-skt:arrival:'+fd,a={type:'court-passage',confirmed:true,eventId:rid,evidence:'原旅行已结算实际抵达：'+str(tr.destination??tr.destinationId,100),sceneId:targets[0].id,receiptId:rid};
   const q=apply(s,a,{nativeReceipts:{[rid]:{kind:'arrival',actual:true,to:tr.destinationId,method:tr.mode}}});if(q.ok)s=q.state;
  }
 }
 for(const [i,e] of arr(events).entries()){
  if(e?.类型!=='手札事项'||e.动作!==KEY||e.战役!==MOD||!str(e.依据)||!o.reply.includes(e.依据))continue;
  const type=e.操作;if(['activate','pause','resume','leave'].includes(type)&&!explicitLifecycle(o.message,type))continue;
  const floor=str(o.floorKey,70).replace(/[^A-Za-z0-9_.:@/-]/g,'_');if(!floor)continue;
  const a={type,confirmed:true,eventId:'p10-skt:'+floor+':'+i,evidence:e.依据,sceneId:e.场景ID,actionIndex:e.选项,alternative:e.自由解法===true,result:e.结果,factId:e.事实,summary:e.摘要,label:e.称呼,sourceLabel:e.来源,question:e.问题,answer:e.回答,objectId:e.物件,holder:e.持有人,instanceId:e.实例ID,region:e.区域,direction:e.航向,exact:e.现位,actorId:e.人物ID,facet:e.结果维度,knownBy:e.知情者,receiptId:e.回执ID,confirmEnding:e.确认结局===true};
  const nativeReceipts={...(o.nativeReceipts??{})};
  const tr=o.travelReceipt,scene=index.nodes.get(a.sceneId||raw(s).currentSceneId);
  if(!a.receiptId&&['scene','revisit','court-passage'].includes(type)&&tr?.status==='executed'&&tr.actual===true&&tr.kind==='arrival'&&tr.floorKey===o.floorKey&&scene&&located(scene,s)&&matchesDestination(scene,tr.destinationId)&&str(tr.mode,80)){
    const rid='p10-skt:arrival:'+floor;
    if(id(rid)&&!own(raw(s).receipts,rid)){
      a.receiptId=rid;nativeReceipts[rid]={kind:'arrival',actual:true,to:tr.destinationId,method:/(?:海螺|conch)/iu.test(tr.mode)?'conch':tr.mode};
    }
  }
  const q=apply(s,a,{storyAuthority:true,storyMessage:o.message,storyReply:o.reply,nativeReceipts});if(q.ok)s=q.state;
 }
 return nativeInventory(s,b,events,o);
}
const api=Object.freeze({KEY,MOD,TITLE,raw,validStore,write,refresh,clock,where,setContent,setAuthorContent,ensureAuthor,formalAvailable,view,apply,strip,restoreOwned,filterCommands,gate,context,modelPrompt,eligibleHere,gmContext,reconcile,nativeInventory,ready,heldConches,explicitLifecycle,constants:Object.freeze({VERSION,TOWNS,FACETS})});
root.BG3P10SKT=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='object'?globalThis:this);