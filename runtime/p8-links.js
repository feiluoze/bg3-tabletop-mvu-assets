/* v1.8.0 verified read-only source projection across camp, class/familiars and native mythic paths,
 * homes/stables/domains, and external mods. Original systems own all native mechanics. */
;(function(root){'use strict';
if(root.BG3P8Links)return;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x), entries=x=>obj(x)?Object.entries(x):[], arr=x=>Array.isArray(x)?x:[], own=(x,k)=>obj(x)&&Object.hasOwn(x,k), copy=x=>JSON.parse(JSON.stringify(x));
const txt=(x,n=160)=>typeof x==='string'?x.trim().replace(/[\u0000-\u001f<>]/gu,' ').slice(0,n):'';
const key=x=>typeof x==='string'&&x===x.trim()&&x.length>0&&x.length<=160&&!/[\u0000-\u001f]/u.test(x)&&!['__proto__','prototype','constructor'].includes(x)?x:'';
const dead=/死亡|阵亡|已死|被杀|已击杀|永久离队|失踪|失散|未招募|玩家扮演|覆灭/u;
const camp=/^(?:a[123]_camp|营地|队伍营地|第二幕营地|第三幕营地|暗影诅咒之地营地|终焉光芒旅店营地|博德之门营地|精灵之歌旅店营地|队伍的营地|冒险者营地|旅人营地|荒野营地|河边营地|林地营地|幽暗地域营地|山地隘口安全营地)(?:[·・—].{1,24})?$/u;
const labels={camp:'营地',ranger:'职业',spell:'临时友方',myth:'道途',home:'家园',mod:'外部伙伴'};
function stable(s){let h=2166136261,g=0x9e3779b9;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h=Math.imul(h^c,16777619);g=Math.imul(g^(c+i),0x85ebca6b);}return (h>>>0).toString(16).padStart(8,'0')+(g>>>0).toString(16).padStart(8,'0');}
function where(place='',region='',placeId=''){return {region:txt(region),place:txt(place),placeId:txt(placeId)};}
function scene(f){const s=f?.世界与场景??{};return where(s.当前地点,s.当前区域,root.BG3P7Bridge?.actual?.(f)?.placeId);}
const skillsOf=x=>arr(x).map(s=>txt(typeof s==='string'?s:s?.text,320)).filter(Boolean).slice(-12);
const memoryOf=(source,x)=>arr(x).flatMap((m,i)=>{const text=txt(typeof m==='string'?m:m?.text,320);return text?[{id:'refmem-'+stable(source+':'+(key(m?.id)||i)+':'+text),text,locked:true}]:[];}).slice(-12);
const assignment=a=>['在队','随行','随队'].includes(a?.位置)?'随行':'留驻';
const actorWhere=(f,a,fb='')=>assignment(a)==='随行'?scene(f):where(a?.所在地??(a?.位置==='营地'?'营地':fb));
const live=a=>obj(a)&&!dead.test(String(a.位置??'')+' '+String(a.状态??'')+' '+String(a.生命状态??''));
const readers=new Map();
function registerSource(source,reader){if(!key(source)||typeof reader!=='function'||readers.has(source))throw Error('伙伴来源已登记或无效');readers.set(source,reader);return ()=>readers.delete(source);}

function activePath(f,pathId){
 const raw=f?.拓展?.神话道途,q=raw?.v11??raw,m=q?.mythic,p=q?.path_state?.[m?.path_id];
 return m?.enabled===true&&!m?.legend_renounced&&Number.isInteger(m?.mr)&&m.mr>=1&&obj(p)&&(!pathId||m.path_id===pathId)?{m,p,path:m.path_id}:null;
}
const DRAGON_STAGES=Object.freeze({'龙蛋':'蛋','待孵化龙蛋':'蛋','孵育中的龙蛋':'蛋','dragon egg':'蛋','幼龙':'幼体','hatchling':'幼体'});
function dragonResident(f,nativeRef){
 if(!key(nativeRef))return null;
 const a=activePath(f,'true_dragon_incarnation');
 const rows=arr(a?.p?.lair?.residents).filter(x=>x?.id===nativeRef);
 if(rows.length!==1)return null;
 const r=rows[0],d=String(r.duty??'').trim().toLowerCase(),stage=Object.hasOwn(DRAGON_STAGES,d)?DRAGON_STAGES[d]:null;
 if(!stage||!txt(r.name)||!txt(r.location))return null;
 return {id:r.id,name:txt(r.name,100),location:txt(r.location),stage,duty:d,recentTask:txt(r.recent_task,320)};
}
function project(f){
const out=[],seen=new Set(),refs=new Set();
function add(kind,sourceId,x,identity=''){
 const source=labels[kind]??kind;if(key(sourceId)&&!(/^[\p{L}\p{N}_.:+-]{1,160}$/u.test(sourceId)))sourceId='native-'+stable(sourceId);const k=source+':'+sourceId;
 if(!key(sourceId)||!txt(x.name)||seen.has(k)||identity&&refs.has(identity))return;
 seen.add(k);if(identity)refs.add(identity);
 out.push({
  id:'p8ref-'+stable(k),source,sourceId,reference:true,
  nativeRef:txt(x.nativeRef),linkId:txt(x.linkId,64),
  name:txt(x.name,100),speciesId:x.speciesId??null,speciesName:txt(x.speciesName,80),
  ownership:'独立',assignment:x.assignment??'留驻',location:x.location??where(),
  permission:false,
  roles:Array.isArray(x.roles)&&x.roles.length?x.roles:['陪伴'],
  movement:[],
  ride:'不可',nativeRideProof:false,
  conditions:txt(x.conditions,320),skills:skillsOf(x.skills),
  relationship:'熟悉',agreement:'',history:'',growth:'',locks:[],
  bodySize:'',capacity:0,
  maxLoad:0,saddled:false,
  memories:memoryOf(k,x.memories),identity:txt(x.identity,500),
  primary:false,health:x.health??null,lease:null,riderId:'',
  ...(x.stage?{stage:x.stage}:{})
 });
}

// 1. Original camp companions (Scratch & Owlbear Cub)
const flags=f?.任务与剧情标记?.关键抉择??{},crew=f?.同伴档案??{},relations=f?.人际与家人??{};
for(const [name,id,speciesId]of [['挠挠','camp.scratch','p8.dog'],['枭熊幼崽','camp.cub','p8.owlbear']]){
 const candidate=own(crew,name)?crew[name]:null,a=candidate&&!/自定义同伴|自建同伴|玩家自创/u.test(String(candidate.来源??''))?candidate:null,n=own(relations,name)?relations[name]:null,flag=String(flags[name]??flags['NPC：'+name]??'');
 const established=/^(已入营|入营|已收留|已收养|已经在营地|已在营地|营地伙伴|已接入营地|已带回营地|营地|在营地)$/u.test(flag);
 const inCamp=camp.test(String(n?.所在地??''))&&/已收留|已收养|营地伙伴|同行|信赖|已入营|居住/u.test(String(n?.当前状态??'')+' '+String(n?.类别??''));
 const nativeLive=live(a)&&['营地','在队','随行','随队'].includes(a.位置);
 if(dead.test(flag+' '+String(a?.状态??'')+' '+String(a?.位置??'')+' '+String(n?.当前状态??''))||(!established&&!nativeLive&&!inCamp))continue;
 add('camp',id,{name:a?.姓名||name,linkId:id,speciesId,speciesName:name==='挠挠'?'营地白犬':'枭熊幼崽',nativeRef:key(a?.同伴ID)||name,assignment:nativeLive?assignment(a):'留驻',location:nativeLive?actorWhere(f,a,'营地'):where(n?.所在地||'营地'),identity:'营地伙伴；由原营地剧情决定去留。'},a?'actor:'+name:n?'relation:'+name:'camp:'+id);
}

// 2. All 9 Mythic Paths
const ap=activePath(f),path=ap?.path,p=ap?.p,active=!!ap;

// 2a. Primal Wilds — actual partner, original form/merge/retreat only; no inferred ride capacity.
if(active&&path==='primal_wilds'){
 const a=p.partner,id=key(a?.id);
 if(id&&txt(a.name)&&!a.mythicInactive&&!dead.test(a.status??'')&&['separate','merged','retreated'].includes(a.mode)){
  const linked=typeof a.existingPerson==='string'&&own(crew,a.existingPerson)?'actor:'+a.existingPerson:'';
  const health=Number.isInteger(a.hp)&&Number.isInteger(a.maxHP)&&a.hp>=0&&a.hp<=a.maxHP?{hp:a.hp,maxHp:a.maxHP,tempHp:0,status:a.mode==='retreated'?'retreated':a.hp===0?'down':'standing'}:null;
  add('myth','myth.wilds:'+id,{
   name:a.name,linkId:'myth.wilds',speciesName:txt(a.species||'荒野灵兽',80),
   nativeRef:id,assignment:a.mode==='separate'?'随行':'留驻',
   location:a.mode==='separate'?scene(f):where(a.mode==='merged'?'合灵（与本体同行）':'荒野浮庭'),
   roles:['陪伴','侦察'],
   identity:'原初荒野伴生灵兽 · '+({separate:'独立同行',merged:'合灵',retreated:'浮庭休整'})[a.mode],
   conditions:'合灵、重聚、休息及原生出战由原初荒野管理；可互动、培养记忆与浮庭安置。',
   memories:a.memory,health
  },linked||'wild:'+id);
 }
}

// 2b. Endless Hive — independent native members only; never generic swarm troops or inferred mounts.
if(active&&path==='endless_hive'){
 for(const id of new Set(arr(p.member_ids))){
  if(!key(id)||!own(p.member_meta,id))continue;
  const meta=p.member_meta[id],k=key(meta?.nativeKey),a=own(crew,k)?crew[k]:null;
  if(!k||!live(a)||a.同伴ID!==id)continue;
  add('myth','myth.hive:'+id,{
   name:a.姓名||meta.name,linkId:'myth.hive',speciesName:txt(meta.profile?.species||a.种族||'母巢眷属',80),
   nativeRef:k,assignment:assignment(a),location:actorWhere(f,a,'母巢半位面'),
   identity:'独立母巢眷属；正式同伴档案与独立人格保留。',
   conditions:'身份、技能、出战与去留由原母巢和同伴档案管理；普通虫群仍归母巢军团系统。',
   memories:meta.history
  },'actor:'+k);
 }
}

// 2c. True Dragon uses actual existing lair resident identity only. Original 3.0.1
// has no incubator/egg ledger. P8's own egg record can grow, but this read-only
// resident stage is never rewritten or inferred from an inventory name.
if(active&&path==='true_dragon_incarnation'){
 for(const a of arr(p.lair?.residents)){
  const d=dragonResident(f,a?.id);if(!d)continue;
  add('myth','myth.dragon:'+d.id,{
   name:d.name,linkId:'myth.dragon',speciesName:d.stage==='蛋'?'龙蛋':'幼龙',
   nativeRef:d.id,location:where(d.location),stage:d.stage,
   identity:'龙巢原居民档案 · '+d.duty,
   conditions:'保留龙巢原居民编号与实际安置；孵化和成长由已有生灵记录及实际剧情决定。',
   memories:d.recentTask?[d.recentTask]:[]
  },'dragon:'+d.id);
 }
}
// 2d. Celestial, Infernal, Abyss, Lich, Trickster and Legendary native modules
// contain relics, contracts/agents, summons/lieutenants, souls, visitors/partners,
// and training/legacy records, not a typed individual animal schema.
// Never guess a beast pool from similarly named arbitrary fields. Their real
// actor/familiar or home-pet records are handled below; registered mods can opt in.
// 3. Ranger Beast Master, Find Familiar, Paladin Find Steed & Druid Companions
const rangerKinds=[
 ['ranger.land',/(?:陆地|大地|陆行)(?:之兽|行侣)|(?:原初行侣|原初伴侣)[ ·：:（(／/—-]*(?:陆地|大地|陆行|陆)/iu],
 ['ranger.sea',/(?:海洋|水域|海行)(?:之兽|行侣)|(?:原初行侣|原初伴侣)[ ·：:（(／/—-]*(?:海洋|水域|水行|海)/iu],
 ['ranger.sky',/(?:天空|天穹|空行)(?:之兽|行侣)|(?:原初行侣|原初伴侣)[ ·：:（(／/—-]*(?:天空|天穹|空行|天)/iu]
];
const rangerKind=s=>/^\s*(?:原初行侣|原初伴侣|陆地之兽|大地之兽|陆行之兽|海洋之兽|水域之兽|海行之兽|天空之兽|天穹之兽|空行之兽)/u.test(s)&&! /尚未|未获得|无法|拒绝|已离队/u.test(s)?(rangerKinds.find(([,r])=>r.test(s))?.[0]??''):'';
const steedRe=/^(?:寻获坐骑|高等寻获坐骑|Find (?:Greater )?Steed)(?:[；，、：: ]|$)/iu;
const famRe=/^(?:寻获魔宠|魔宠召唤|女巫魔宠|召唤魔宠|链契魔宠|Find Familiar)(?:[；，、：: ]|$)/iu;
const druidRe=/^(?:德鲁伊伙伴|野火灵)(?:[；，、：: ]|$)/iu;

for(const [k,a]of entries(crew)){
 if(!live(a)||!['在队','营地','随行','随队','留驻'].includes(a.位置))continue;
 const source=String(a.来源??'').trim()+' '+String(a.种源??'').trim();
 const lk=rangerKind(source),isSteed=steedRe.test(source),fam=famRe.test(source),druid=druidRe.test(source);
 if(!lk&&!isSteed&&!fam&&!druid)continue;
 const id=key(a.同伴ID)||key(k);if(!id)continue;
 add(lk||isSteed||druid?'ranger':'spell',(lk||(isSteed?'steed':druid?'druid':'familiar'))+':'+id,{
  name:a.姓名||k,linkId:lk,speciesName:lk?'原初行侣':isSteed?'召唤坐骑':druid?'自然伙伴':'法术魔宠',
  nativeRef:k,assignment:assignment(a),location:actorWhere(f,a),
  identity:'源自原'+(lk?'职业行侣':isSteed?'寻获坐骑':druid?'德鲁伊伙伴':'法术魔宠')+'档案。',
  conditions:'原能力及主人规则负责行动与召回。'
 },'actor:'+k);
}
for(const [k,a]of entries(f?.临时友方)){
 if(a?.状态!=='随行'||own(crew,k)||!key(k))continue;
 const note=String(a.备注??''),eastBeast=/·原初行侣$/u.test(k)&&/^(鼠|猫|猫头鹰|鹰|狼|野猪|黑豹|棕熊|恐狼)；/u.exec(note)?.[1],lk=eastBeast?(['鹰','猫头鹰'].includes(eastBeast)?'ranger.sky':'ranger.land'):rangerKind(note),isSteed=steedRe.test(note),fam=(/·女巫魔宠$/u.test(k)&&/^(基础魔宠|强化魔宠)；/u.test(note))||/^(?:寻获魔宠|魔宠召唤|召唤魔宠|Find Familiar)(?:[；，、：: ]|$)/iu.test(note);
 if(!lk&&!isSteed&&!fam)continue;
 add(lk||isSteed?'ranger':'spell',(lk||(isSteed?'steed':'familiar'))+':'+k,{
  name:eastBeast?k+'（'+eastBeast+'）':k,linkId:lk,speciesId:eastBeast?({'鼠':'p8.rat','猫':'p8.cat','猫头鹰':'p8.owl','鹰':'p8.hawk','狼':'p8.wolf','野猪':'p8.boar','黑豹':'p8.panther','棕熊':'p8.bear'})[eastBeast]??null:null,speciesName:eastBeast|| (lk?'原初行侣':isSteed?'召唤坐骑':'法术魔宠'),
  nativeRef:k,assignment:'随行',location:scene(f),
  identity:eastBeast?'鹰司契约的真实职业行侣；与原生战斗来源使用同一身份。':'原临时友方，非所有物。',conditions:eastBeast?'生命骰、属性成长、同行与战斗由鹰司职业处理。':'召回、失散、死亡与攻击仍由原临时友方机制管理。'
 },'temporary:'+k);
}

// 4. Homes, Castles, Domains & Stables (single named pets only; never army/staff rosters)
const sites=f?.拓展?.个人据点?.sites??{},hsites=f?.拓展?.个人据点?.p2?.sites??{};
for(const [sid,s]of entries(hsites)){
 const site=sites[sid];if(!site||!['owned','mapped'].includes(site.status)||site.status==='mapped'&&!(path==='celestial_ascendant'&&site.theme==='celestial'&&!ap.m.frozen))continue;
 for(const [mid,a]of entries(s?.home?.members)){
  if(!key(sid)||!key(mid)||a?.id!==mid||a?.kind!=='pet'||a.count!==1||!['lodged','away','transit'].includes(a.status)||!txt(a.consent))continue;
  const identity=a.ref&&own(crew,a.ref)?'actor:'+a.ref:a.ref&&own(relations,a.ref)?'relation:'+a.ref:'home:'+sid+':'+mid;
  add('home',sid+':'+mid,{name:a.name,speciesName:'家园生灵',nativeRef:mid,location:a.status==='lodged'?where(site.location||site.name):where(a.status==='transit'?'在途':'暂离据点'),identity:'据点原生灵档案；'+(a.status==='lodged'?'已入住':a.status==='away'?'暂离':'在途'),conditions:'原家园档案负责归属和住宿；不作为受雇人员。'},identity);
 }
}

// 5. External registered mods
for(const [src,read]of readers){try{for(const a of arr(read(f))){if(!obj(a)||!key(a.id)||a.present!==true||a.acquired!==true||!txt(a.name))continue;add('mod',src+':'+a.id,{name:a.name,nativeRef:a.id,location:a.location&&where(a.location.place,a.location.region,a.location.placeId),assignment:a.following===true?'随行':'留驻',identity:'拓展原档案（独立引用）',conditions:txt(a.conditions,320)},'mod:'+src+':'+a.id);}}catch{}}
return out;
}

// Candidate locations, not a promise that paid services, space or consent exist.
// Only real owned sites or native demiplane state and actual known stable place IDs.
function listBoardingFacilities(f){
 const out=[],here=scene(f),ap=activePath(f);
 const add=(id,name,kind,location,local=false)=>{if(!key(id)||!txt(name)||!txt(location?.place)||out.some(x=>x.id===id))return;out.push({id,name:txt(name,80),kind,location,local:local===true});};
 const sites=f?.拓展?.个人据点?.sites??{};
 for(const [sid,site]of entries(sites)){
  if(!site||site.id!==sid||!['owned','mapped'].includes(site.status)||!txt(site.location))continue;
  if(site.status==='mapped'&&!(ap?.path==='celestial_ascendant'&&site.theme==='celestial'&&!ap.m.frozen))continue;
  if(site.status==='owned'&&!entries(site.buildings).some(([,b])=>['complete','upgrading'].includes(b?.status)&&['home','keep'].includes(b?.key)))continue;
  let local=false;try{local=root.BG3DomainP1Core?.present?.(f,site)===true;}catch{}
  // Without the real native predicate, match exact region/location only. Do not make
  // a remote address local merely because two sites share the same name.
  const region=txt(site.region),placeId=txt(site.placeId);
  if(!local)local=!!here.place&&site.location===here.place&&!!region&&region===here.region;
  add(sid,site.name||site.location,site.status==='mapped'?'神话半位面':'家园/领地',local?here:where(site.location,region,placeId),local);
 }
 if(ap&&!ap.m.frozen){
  const {p,path}=ap;
  if(path==='true_dragon_incarnation'&&txt(p.lair?.site_name)){
   const name=p.lair.site_name,local=name===here.place;
   add('myth:'+path,name,'神话半位面',local?here:where(name),local);
  }
  if(path==='primal_wilds'&&obj(p.court)&&!p.court.frozen&&txt(p.court.name)){
   const local=p.court.inCourt===true;
   add('myth:'+path,p.court.name,'神话半位面',local?here:where(p.court.name),local);
  }
  if(path==='endless_hive')for(const [id,a]of entries(p.nests)){
   if(a?.id!==id||a.status!=='active'||!txt(a.name)||!txt(a.location))continue;
   const local=id==='camp'?camp.test(here.place||here.region):a.location===here.place;
   add('myth:'+path+':'+id,a.name,'神话半位面',local?here:where(a.location),local);
  }
 }
 const stableRows=[
  {id:'MEN-108',map:'menzoberranzan-1025-923',name:'努尔芬马厩',region:['魔索布莱城','MEN','Menzoberranzan'],kind:'马厩'},
  {id:'MEN-120',map:'menzoberranzan-1259-792',name:'维恩·贝林德林异兽铺',region:['魔索布莱城','MEN','Menzoberranzan'],kind:'异兽寄养'},
  {id:'WD33',map:'waterdeep-2915-4713',name:'商队广场',region:['深水城','Waterdeep','WD'],kind:'马厩'}
 ];
 for(const q of root.BG3P9Beasts?.localFacilities?.(f)??[])add(q.id,q.name,q.kind,q.location,true);
 for(const x of stableRows){
  const local=[x.id,x.map].includes(here.placeId)||x.name===here.place&&x.region.includes(here.region);
  if(local)add(x.id,x.name,x.kind,here,true);
 }
 return out;
}
// A named portrait only applies to the canonical original identity, not to
// a custom creature sharing the name/species or supplied arbitrary URL.
const canonicalPortraits=Object.freeze({
 'camp.scratch':'assets/portraits/npc/scratch.webp',
 'camp.cub':'assets/portraits/npc/owlbear-cub.webp'
});
function portraitPath(row){
 if(!row||row.reference!==true||row.source!=='营地'||row.linkId!==row.sourceId||!Object.hasOwn(canonicalPortraits,row.sourceId))return '';
 if(row.id!=='p8ref-'+stable('营地:'+row.sourceId))return '';
 return canonicalPortraits[row.sourceId];
}
function speciesArtPath(speciesId){return templateIds.has(speciesId)?'art/p8/'+speciesId.slice(3)+'.webp':'';}
const templateIds=new Set('dog cat raven owl ferret rat pony riding-horse warhorse mule donkey mastiff wolf boar bear panther hawk owlbear riding-lizard giant-spider giant-bat giant-rat deep-rothe steeder hippogriff griffon pegasus giant-eagle giant-seahorse dolphin'.split(' ').map(x=>'p8.'+x));
const linkIds=new Set('camp.scratch camp.cub ranger.land ranger.sea ranger.sky myth.wilds myth.hive myth.dragon'.split(' '));
const enums={roles:new Set(['陪伴','骑乘','驮运','协战','侦察']),movement:new Set(['陆行','水行','飞行','攀爬','掘洞']),ride:new Set(['不可','看条件','通常可']),basis:new Set(['原卡','资料改编','原创'])};
const speciesKeys=['id','name','aliases','roles','movement','ride','conditions','temper','approach','talents','limits','growth','places','hook','basis','source'],linkKeys=['id','name','owner','speciesId','when','keep','example','source'];
const readable=(v,n=2000)=>typeof v==='string'&&v.length<=n&&v.trim().length>0&&!/[<>\u0000-\u001f]/u.test(v);
const strings=(x,limited)=>Array.isArray(x)&&x.length<=100&&x.every(y=>readable(y)&&(!limited||limited.has(y)))&&new Set(x).size===x.length;
const exact=(x,ks)=>obj(x)&&Object.keys(x).length===ks.length&&ks.every(k=>own(x,k));
function validSpecies(x){return exact(x,speciesKeys)&&templateIds.has(x.id)&&readable(x.name)&&strings(x.aliases)&&strings(x.roles,enums.roles)&&strings(x.movement,enums.movement)&&enums.ride.has(x.ride)&&['conditions','temper','approach','limits','growth','hook','source'].every(k=>readable(x[k]))&&strings(x.talents)&&strings(x.places)&&enums.basis.has(x.basis);}
function validLink(x){const owner=x?.id?.startsWith('camp.')?'营地':x?.id?.startsWith('ranger.')?'职业':'道途';return exact(x,linkKeys)&&linkIds.has(x.id)&&x.owner===owner&&(x.speciesId===null||templateIds.has(x.speciesId))&&['name','when','keep','example','source'].every(k=>readable(x[k]));}
let data={version:1,species:[],links:[]},loaded=false;
function setCatalog(x){if(!obj(x)||x.version!==1||!Array.isArray(x.species)||!Array.isArray(x.links)||!x.species.every(validSpecies)||!x.links.every(validLink)||new Set(x.species.map(s=>s.id)).size!==x.species.length||new Set(x.links.map(s=>s.id)).size!==x.links.length)throw Error('生灵资料格式不符');data=copy(x);loaded=true;return catalog();}
function catalog(){const c=copy(data);return {...c,species:[...c.species,...(root.BG3P9Beasts?.species?.()??[])]};}
function species(){return catalog().species;}
async function loadCatalog(loader=root.BG3ResourceLoader){if(!loaded){if(!loader?.loadJson)throw Error('图鉴尚未就绪');setCatalog(await loader.loadJson('data/p8-catalog.json'));}await root.BG3P9Beasts?.loadCatalog?.(loader).catch(()=>{});return catalog();}

const API=Object.freeze({project,registerSource,dragonResident,listBoardingFacilities,portraitPath,speciesArtPath,loadCatalog,setCatalog,catalog,species,validSpecies,validLink,templateIds:()=>[...templateIds,...(root.BG3P9Beasts?.ids?.()??[])],linkIds:()=>[...linkIds]});
root.BG3P8Links=API;if(typeof module==='object'&&module.exports)module.exports=API;
})(typeof globalThis!=='undefined'?globalThis:window);
