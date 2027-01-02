/* P8.1 万兽旅伴 · single floor-owned individual registry.
 * Natural-language resolution, free creation, organic growth, dragon-egg incubation,
 * multi-rider & multi-action turn reconciliation. No template grants or background mutation. */
;(function(root){'use strict';
const KEY='P8生灵伙伴';
const arr=x=>Array.isArray(x)?x:[];
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x??{},k);
const copy=x=>JSON.parse(JSON.stringify(x));
const txt=(x,n=240)=>typeof x==='string'?x.replace(/[<>\u0000-\u001f\u007f]/gu,' ').trim().slice(0,n):'';
const safe=x=>typeof x==='string'&&/^[\p{L}\p{N}_.:+-]{1,180}$/u.test(x)&&!['__proto__','prototype','constructor'].includes(x);
const int=(x,a=0,b=1e9)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
const one=(x,a)=>a.includes(x);
const list=(x,n=20)=>[...new Set(arr(x).map(v=>txt(v,100)).filter(Boolean))].slice(0,n);
const req=(b,m)=>{if(!b)throw Error(m);};

const ASSIGN=['随行','留驻','寄养','归还','放归'];
const OWN=['拥有','租借','暂借','独立','代养'];
const REL=['戒备','熟悉','信任','亲近','羁绊'];
const RIDE=['不可','看条件','通常可'];
const ROLE=['陪伴','骑乘','驮运','协战','侦察'];
const MOVE=['陆行','水行','飞行','攀爬','掘洞'];
const STAGE=['','蛋','幼体','少年','成年','觉醒'];
const MOUNT_CTRL=['controlled','independent'];
const FIELD=[
  'name','speciesId','speciesName','appearance','portrait','customTraits',
  'agreement','history','permission','relationship','roles','movement','ride',
  'conditions','skills','growth','stage','habits','egg','gear','boarding',
  'delegatedTo','mountControl','bodySize','capacity','maxLoad','saddled','combat','health'
];
const LINKEDIT=['name','agreement','history','relationship','appearance','portrait','growth','habits'];

// Species physical & combat baseline defaults (only used to assist riding/creation, never grants ownership or combat without confirmation)
const SPECIES_DEFAULTS=Object.freeze({
  'p8.mo-kite':{bodySize:'大型',capacity:1,maxLoad:181.4,movement:['飞行'],ride:'通常可',hp:1,ac:12,speed:50},
  'p8.dog':{bodySize:'小型',capacity:0,maxLoad:25,movement:['陆行','水行'],ride:'不可',hp:11,ac:12,speed:40,attack:{label:'啃咬',bonus:3,dice:'1d6+1',damageType:'piercing',range:5}},
  'p8.cat':{bodySize:'微型',capacity:0,maxLoad:5,movement:['陆行','攀爬'],ride:'不可',hp:4,ac:12,speed:40,attack:{label:'爪击',bonus:2,dice:'1d4',damageType:'slashing',range:5}},
  'p8.raven':{bodySize:'微型',capacity:0,maxLoad:3,movement:['陆行','飞行'],ride:'不可',hp:4,ac:12,speed:50,attack:{label:'啄击',bonus:4,dice:'1d4',damageType:'piercing',range:5}},
  'p8.owl':{bodySize:'微型',capacity:0,maxLoad:3,movement:['陆行','飞行'],ride:'不可',hp:4,ac:11,speed:60,attack:{label:'利爪',bonus:3,dice:'1d4',damageType:'slashing',range:5}},
  'p8.ferret':{bodySize:'微型',capacity:0,maxLoad:4,movement:['陆行','攀爬'],ride:'不可',hp:5,ac:13,speed:30,attack:{label:'啮咬',bonus:3,dice:'1d4',damageType:'piercing',range:5}},
  'p8.rat':{bodySize:'微型',capacity:0,maxLoad:2,movement:['陆行','攀爬','水行'],ride:'不可',hp:3,ac:10,speed:20,attack:{label:'啃咬',bonus:1,dice:'1d4',damageType:'piercing',range:5}},
  'p8.pony':{bodySize:'中型',capacity:1,maxLoad:115,movement:['陆行'],ride:'通常可',hp:11,ac:10,speed:40,attack:{label:'蹄击',bonus:4,dice:'2d4+2',damageType:'bludgeoning',range:5}},
  'p8.riding-horse':{bodySize:'大型',capacity:2,maxLoad:240,movement:['陆行'],ride:'通常可',hp:13,ac:10,speed:60,attack:{label:'蹄击',bonus:5,dice:'2d4+3',damageType:'bludgeoning',range:5}},
  'p8.warhorse':{bodySize:'大型',capacity:2,maxLoad:270,movement:['陆行'],ride:'通常可',hp:19,ac:11,speed:60,attack:{label:'踏蹄',bonus:6,dice:'2d6+4',damageType:'bludgeoning',range:5}},
  'p8.mule':{bodySize:'中型',capacity:1,maxLoad:210,movement:['陆行'],ride:'看条件',hp:11,ac:10,speed:40,attack:{label:'蹄击',bonus:2,dice:'1d4+2',damageType:'bludgeoning',range:5}},
  'p8.donkey':{bodySize:'中型',capacity:1,maxLoad:190,movement:['陆行'],ride:'看条件',hp:11,ac:10,speed:40,attack:{label:'蹄击',bonus:2,dice:'1d4+2',damageType:'bludgeoning',range:5}},
  'p8.mastiff':{bodySize:'中型',capacity:1,maxLoad:95,movement:['陆行'],ride:'看条件',hp:11,ac:12,speed:40,attack:{label:'啃咬',bonus:3,dice:'1d6+1',damageType:'piercing',range:5}},
  'p8.wolf':{bodySize:'中型',capacity:0,maxLoad:60,movement:['陆行'],ride:'不可',hp:11,ac:13,speed:40,attack:{label:'扑咬',bonus:4,dice:'2d4+2',damageType:'piercing',range:5}},
  'p8.boar':{bodySize:'中型',capacity:0,maxLoad:70,movement:['陆行'],ride:'不可',hp:11,ac:11,speed:40,attack:{label:'獠牙冲撞',bonus:3,dice:'1d6+1',damageType:'slashing',range:5}},
  'p8.bear':{bodySize:'大型',capacity:1,maxLoad:220,movement:['陆行','攀爬','水行'],ride:'不可',hp:34,ac:11,speed:40,attack:{label:'利爪',bonus:5,dice:'2d6+4',damageType:'slashing',range:5}},
  'p8.panther':{bodySize:'中型',capacity:0,maxLoad:65,movement:['陆行','攀爬'],ride:'不可',hp:13,ac:12,speed:50,attack:{label:'利爪',bonus:4,dice:'1d6+2',damageType:'slashing',range:5}},
  'p8.hawk':{bodySize:'微型',capacity:0,maxLoad:4,movement:['陆行','飞行'],ride:'不可',hp:5,ac:13,speed:60,attack:{label:'俯冲利爪',bonus:5,dice:'1d4+1',damageType:'slashing',range:5}},
  'p8.owlbear':{bodySize:'大型',capacity:1,maxLoad:240,movement:['陆行'],ride:'不可',hp:59,ac:13,speed:40,attack:{label:'喙啄与利爪',bonus:7,dice:'2d8+5',damageType:'slashing',range:5}},
  'p8.riding-lizard':{bodySize:'大型',capacity:2,maxLoad:200,movement:['陆行','攀爬'],ride:'看条件',hp:19,ac:12,speed:30,attack:{label:'啃咬',bonus:4,dice:'1d8+2',damageType:'piercing',range:5}},
  'p8.giant-spider':{bodySize:'大型',capacity:1,maxLoad:180,movement:['陆行','攀爬'],ride:'不可',hp:26,ac:14,speed:30,attack:{label:'毒牙啃咬',bonus:5,dice:'1d8+3',damageType:'piercing',range:5}},
  'p8.giant-bat':{bodySize:'大型',capacity:1,maxLoad:150,movement:['陆行','飞行'],ride:'看条件',hp:22,ac:13,speed:60,attack:{label:'啃咬',bonus:4,dice:'1d6+2',damageType:'piercing',range:5}},
  'p8.giant-rat':{bodySize:'小型',capacity:0,maxLoad:20,movement:['陆行','水行'],ride:'不可',hp:7,ac:12,speed:30,attack:{label:'啃咬',bonus:4,dice:'1d4+2',damageType:'piercing',range:5}},
  'p8.deep-rothe':{bodySize:'中型',capacity:1,maxLoad:180,movement:['陆行'],ride:'看条件',hp:13,ac:10,speed:30,attack:{label:'顶撞',bonus:4,dice:'1d6+2',damageType:'piercing',range:5}},
  'p8.steeder':{bodySize:'大型',capacity:2,maxLoad:220,movement:['陆行','攀爬'],ride:'看条件',hp:30,ac:14,speed:30,attack:{label:'毒咬',bonus:5,dice:'1d8+3',damageType:'piercing',range:5}},
  'p8.hippogriff':{bodySize:'大型',capacity:2,maxLoad:220,movement:['陆行','飞行'],ride:'看条件',hp:19,ac:11,speed:60,attack:{label:'利爪',bonus:5,dice:'2d6+3',damageType:'slashing',range:5}},
  'p8.griffon':{bodySize:'大型',capacity:2,maxLoad:240,movement:['陆行','飞行'],ride:'看条件',hp:59,ac:12,speed:80,attack:{label:'喙击与利爪',bonus:6,dice:'2d6+4',damageType:'slashing',range:5}},
  'p8.pegasus':{bodySize:'大型',capacity:2,maxLoad:250,movement:['陆行','飞行'],ride:'看条件',hp:59,ac:12,speed:90,attack:{label:'蹄击',bonus:6,dice:'2d6+4',damageType:'bludgeoning',range:5}},
  'p8.giant-eagle':{bodySize:'大型',capacity:2,maxLoad:220,movement:['陆行','飞行'],ride:'看条件',hp:26,ac:13,speed:80,attack:{label:'利爪',bonus:5,dice:'2d6+3',damageType:'slashing',range:5}},
  'p8.giant-seahorse':{bodySize:'大型',capacity:2,maxLoad:200,movement:['水行'],ride:'看条件',hp:16,ac:11,speed:40,attack:{label:'冲撞',bonus:3,dice:'1d6+1',damageType:'bludgeoning',range:5}},
  'p8.dolphin':{bodySize:'中型',capacity:0,maxLoad:70,movement:['水行'],ride:'不可',hp:11,ac:12,speed:60,attack:{label:'猛撞',bonus:4,dice:'1d6+2',damageType:'bludgeoning',range:5}}
});

const empty=()=>({version:1,revision:0,serial:0,rows:[],overlays:{},receipts:[],combatLimit:1,templates:[]});
function loc(v){return {region:txt(v?.region,120),place:txt(v?.place,120),placeId:txt(v?.placeId,180)};}
function actual(f){const a=root.BG3P7Bridge?.actual?.(f)??{},sc=f?.世界与场景??{};return loc({region:sc.当前区域,place:sc.当前地点,placeId:a.placeId||''});}
function sameLocation(a,b){if(!a||!b)return false;if(a.placeId&&b.placeId)return a.placeId===b.placeId;return !!a.place&&a.place===b.place&&a.region===b.region;}
const hasLoc=x=>obj(x)&&[x.region,x.place,x.placeId].every(v=>typeof v==='string')&&Object.keys(x).every(k=>['region','place','placeId'].includes(k));
function clock(f){const s=f?.世界与场景??{},m=/^([01]\d|2[0-3]):([0-5]\d)$/u.exec(s.具体时间?.钟点??'');if(int(s.经过天数,1)&&m)return (s.经过天数-1)*1440+Number(m[1])*60+Number(m[2]);const h=root.BG3UnifiedGameTime?.clock?.(f);return Number.isFinite(h)&&h>=0?Math.floor(h*60):null;}

const TYPES={'强酸':'acid','酸蚀':'acid','酸性':'acid','寒冷':'cold','冰冻':'cold','火焰':'fire','力场':'force','闪电':'lightning','黯蚀':'necrotic','死灵':'necrotic','毒素':'poison','毒性':'poison','心灵':'psychic','光耀':'radiant','雷鸣':'thunder','钝击':'bludgeoning','穿刺':'piercing','挥砍':'slashing','劈砍':'slashing'};
const DAMAGE=['acid','cold','fire','force','lightning','necrotic','poison','psychic','radiant','thunder','bludgeoning','piercing','slashing'];
function normalizedCombat(c){if(!obj(c)||!obj(c.attack))return c;return {...c,attack:{...c.attack,dice:String(c.attack.dice??'').replace(/\s/g,''),damageType:TYPES[c.attack.damageType]??String(c.attack.damageType??'').toLowerCase()}};}
function validCombat(c){return obj(c)&&c.approved===true&&['玩家自定','已确认档案'].includes(c.source)&&int(c.maxHp,1,10000)&&int(c.hp,0,c.maxHp)&&int(c.ac,1,100)&&int(c.speed,0,300)&&int(c.initiative,-30,60)&&obj(c.attack)&&typeof c.attack.label==='string'&&!!c.attack.label.trim()&&int(c.attack.bonus,-30,100)&&/^(?:[1-9]|[12][0-9]|30)d(?:4|6|8|10|12|20)(?:\s*[+-]\s*\d{1,3})?$/u.test(c.attack.dice??'')&&DAMAGE.includes(c.attack.damageType)&&int(c.attack.range,5,300)&&(!own(c,'shortHeal')||int(c.shortHeal,0,c.maxHp))&&(!own(c,'abilities')||obj(c.abilities)&&['str','dex','con','int','wis','cha'].every(k=>int(c.abilities[k],1,30)));}
function validHealth(h){return obj(h)&&int(h.maxHp,1,10000)&&int(h.hp,0,h.maxHp)&&int(h.tempHp,0,9999)&&one(h.status,['standing','down','stable','dead','retreated'])&&(!own(h,'lastBattleId')||typeof h.lastBattleId==='string')&&(!own(h,'lastRestId')||typeof h.lastRestId==='string');}
function validMem(m){return obj(m)&&safe(m.id)&&typeof m.text==='string'&&m.text.length>0&&m.text.length<=300&&typeof m.locked==='boolean';}
function validLease(x){return obj(x)&&int(x.startMinute)&&int(x.dueMinute,x.startMinute+1)&&hasLoc(x.returnLocation)&&!!(x.returnLocation.placeId||x.returnLocation.place)&&safe(x.feeReceiptId);}
function validHabits(h){return obj(h)&&(!own(h,'likes')||Array.isArray(h.likes)&&h.likes.every(v=>typeof v==='string'))&&(!own(h,'fears')||Array.isArray(h.fears)&&h.fears.every(v=>typeof v==='string'))&&(!own(h,'bonds')||Array.isArray(h.bonds)&&h.bonds.every(v=>typeof v==='string'));}
function validEgg(e){return obj(e)&&typeof e.bloodline==='string'&&typeof e.origin==='string'&&typeof e.environment==='string'&&typeof e.caretaker==='string'&&typeof e.condition==='string'&&int(e.startMinute,0)&&int(e.targetMinutes,1,1e8)&&Number.isFinite(e.progress)&&e.progress>=0&&e.progress<=100&&typeof e.hatched==='boolean'&&(!own(e,'hatchedMinute')||e.hatchedMinute===null||int(e.hatchedMinute,0))&&(!own(e,'lairSite')||typeof e.lairSite==='string')&&(!own(e,'lastMinute')||int(e.lastMinute,e.startMinute))&&(!own(e,'elapsedMinutes')||int(e.elapsedMinutes,0,1e9));}
function validPortrait(p){return typeof p==='string'&&(p===''||p.length<=65000&&(/^(?:data:image\/(?:webp|jpeg|png|gif);base64,[A-Za-z0-9+/=]+|https?:\/\/\S+|art\/[\w./-]+)$/i.test(p)));}
function validTemplate(t){return obj(t)&&safe(t.id)&&typeof t.name==='string'&&!!t.name.trim()&&t.name.length<=100;}

function validP9Record(v){
 if(!obj(v)||v.version!==1||!Array.isArray(v.races)||!Array.isArray(v.careLog))return false;
 const validEntry=x=>obj(x)&&safe(x.receipt)&&typeof x.text==='string'&&typeof x.type==='string'&&int(x.minute);
 const c=v.custody,b=v.busy;
 if(c!=null&&(!obj(c)||!['代养','租借','暂借'].includes(c.kind)||!['active','in_transit','returned','transferred'].includes(c.status)||typeof c.owner!=='string'||!c.owner||typeof c.terms!=='string'||!c.terms||typeof c.consent!=='string'||!c.consent||typeof c.caretaker!=='string'||!int(c.startMinute)||c.dueMinute!==null&&!int(c.dueMinute,c.startMinute+1)||!hasLoc(c.returnLocation)||!safe(c.receipt)||!['allowFollow','allowRide','allowCombat'].every(k=>typeof c[k]==='boolean')))return false;
 if(b!=null&&(!obj(b)||!['race','military','trade','escort','care','training'].includes(b.kind)||!['active','closed'].includes(b.status)||!safe(b.id)||typeof b.target!=='string'||!hasLoc(b.place)||!int(b.startedMinute)||!ASSIGN.includes(b.resumeAssignment)||b.jobId!==undefined&&typeof b.jobId!=='string'))return false;
 return v.careLog.length<=24&&v.careLog.every(validEntry)&&v.races.length<=24&&v.races.every(x=>obj(x)&&safe(x.id)&&safe(x.receipt)&&typeof x.name==='string'&&['won','placed','completed','retired','injured','disqualified'].includes(x.result)&&int(x.finishedMinute)&&int(x.prize)&&typeof x.proof==='string');
}
function validRow(r){
  return obj(r)&&safe(r.id)&&safe(r.source)&&safe(r.sourceId)&&typeof r.name==='string'&&!!r.name.trim()&&r.name.length<=100&&
    (r.speciesId===null||safe(r.speciesId))&&one(r.ownership,OWN)&&hasLoc(r.location)&&one(r.assignment,ASSIGN)&&
    typeof r.permission==='boolean'&&Array.isArray(r.roles)&&r.roles.every(x=>one(x,ROLE))&&
    Array.isArray(r.movement)&&r.movement.every(x=>one(x,MOVE))&&one(r.ride,RIDE)&&one(r.relationship,REL)&&
    typeof r.conditions==='string'&&typeof r.agreement==='string'&&typeof r.history==='string'&&typeof r.growth==='string'&&
    Array.isArray(r.skills)&&r.skills.every(x=>typeof x==='string')&&
    Array.isArray(r.memories)&&r.memories.every(validMem)&&new Set(r.memories.map(m=>m.id)).size===r.memories.length&&
    Array.isArray(r.locks)&&r.locks.every(k=>FIELD.includes(k))&&
    typeof r.primary==='boolean'&&typeof r.riderId==='string'&&typeof r.saddled==='boolean'&&
    typeof r.bodySize==='string'&&int(r.capacity,0,20)&&Number.isFinite(r.maxLoad)&&r.maxLoad>=0&&
    (!own(r,'riderLoad')||Number.isFinite(r.riderLoad)&&r.riderLoad>=0)&&
    (!own(r,'riderSize')||typeof r.riderSize==='string')&&
    (!own(r,'riderIds')||Array.isArray(r.riderIds)&&new Set(r.riderIds).size===r.riderIds.length&&r.riderIds.every(v=>typeof v==='string'))&&
    (!own(r,'riderOverrides')||obj(r.riderOverrides)&&Object.entries(r.riderOverrides).every(([k,v])=>safe(k)&&obj(v)&&Object.keys(v).every(x=>['loadKg','riderSize'].includes(x))&&(!own(v,'loadKg')||Number.isFinite(v.loadKg)&&v.loadKg>0&&v.loadKg<=100000)&&(!own(v,'riderSize')||typeof v.riderSize==='string')))&&
    (!own(r,'nativeRef')||safe(r.nativeRef))&&(!own(r,'p9')||validP9Record(r.p9))&&
    (!own(r,'speciesName')||typeof r.speciesName==='string')&&
    (!own(r,'appearance')||typeof r.appearance==='string')&&
    (!own(r,'portrait')||validPortrait(r.portrait))&&
    (!own(r,'customTraits')||typeof r.customTraits==='string')&&
    (!own(r,'stage')||one(r.stage,STAGE))&&
    (!own(r,'habits')||r.habits===null||validHabits(r.habits))&&
    (!own(r,'egg')||r.egg===null||validEgg(r.egg))&&
    (!own(r,'gear')||r.gear===null||obj(r.gear))&&
    (!own(r,'boarding')||r.boarding===null||obj(r.boarding))&&
    (!own(r,'delegatedTo')||typeof r.delegatedTo==='string')&&
    (!own(r,'mountControl')||one(r.mountControl,MOUNT_CTRL))&&
    (!own(r,'recentFloor')||typeof r.recentFloor==='string')&&
    (!own(r,'eastZHContract')||(obj(r.eastZHContract)&&typeof r.eastZHContract.owner==='string'&&r.eastZHContract.owner.length>0&&r.eastZHContract.owner.length<=100&&!['__proto__','constructor','prototype'].includes(r.eastZHContract.owner)&&typeof r.eastZHContract.mode==='string'&&r.eastZHContract.mode.length<=40&&Number.isFinite(r.eastZHContract.cr)&&r.eastZHContract.cr>=0&&r.eastZHContract.cr<=5&&int(r.eastZHContract.hd,1,30)&&[4,6,8,10,12].includes(r.eastZHContract.die)&&['str','dex'].includes(r.eastZHContract.attr)&&typeof r.eastZHContract.multi==='boolean'&&int(r.eastZHContract.dice,0,r.eastZHContract.hd)&&validCombat(r.eastZHContract.base)))&&(!r.health||validHealth(r.health))&&(!r.combat||validCombat(r.combat))&&
    (!r.lease||validLease(r.lease))&&(r.ownership!=='租借'||validLease(r.lease))&&r.reference!==true;
}
function validOverlay(o){
  return obj(o)&&safe(o.source)&&safe(o.sourceId)&&obj(o.patch)&&
    Object.keys(o.patch).every(k=>LINKEDIT.includes(k))&&
    Object.entries(o.patch).every(([k,v])=>k==='habits'?validHabits(v):k==='portrait'?validPortrait(v):typeof v==='string')&&
    Array.isArray(o.memories)&&o.memories.every(validMem)&&new Set(o.memories.map(m=>m.id)).size===o.memories.length&&
    Array.isArray(o.locks)&&o.locks.every(k=>LINKEDIT.includes(k));
}
function validateStore(s){
  return obj(s)&&s.version===1&&int(s.revision)&&int(s.serial)&&
    Array.isArray(s.rows)&&s.rows.every(validRow)&&
    new Set(s.rows.map(r=>r.id)).size===s.rows.length&&
    new Set(s.rows.map(r=>r.source+':'+r.sourceId)).size===s.rows.length&&
    obj(s.overlays)&&Object.entries(s.overlays).every(([k,v])=>validOverlay(v)&&k===v.source+':'+v.sourceId)&&
    Array.isArray(s.receipts)&&s.receipts.every(safe)&&new Set(s.receipts).size===s.receipts.length&&
    int(s.combatLimit,1,6)&&s.rows.filter(r=>r.primary).length<=s.combatLimit&&
    (!own(s,'templates')||Array.isArray(s.templates)&&s.templates.every(validTemplate));
}

function raw(f){if(!own(f?.拓展,KEY))return empty();const s=f.拓展[KEY];req(validateStore(s),'生灵伙伴记录无效，保留原档。');return copy(s);}
function write(f,s){req(validateStore(s),'生灵伙伴记录无效。');return {...f,拓展:{...f.拓展,[KEY]:copy(s)}};}
function read(f){
  const s=raw(f);s.rows=s.rows.map(r=>root.BG3EastZHP8?.view?.(f,r)??r);const ids=new Set(s.rows.map(r=>r.id)),refs=new Set(s.rows.map(r=>r.source+':'+r.sourceId));
  for(const r of arr(root.BG3P8Links?.project?.(f))){
    if(!obj(r)||!safe(r.id)||!safe(r.source)||!safe(r.sourceId)||typeof r.name!=='string'||!r.name.trim()||ids.has(r.id)||refs.has(r.source+':'+r.sourceId))continue;
    // Also deduplicate if a custom dragon egg row is already linked to the same native dragon resident
    if(r.linkId==='myth.dragon'&&s.rows.some(x=>x.egg&&x.nativeRef&&x.nativeRef===r.nativeRef&&root.BG3P8Links?.dragonResident?.(f,x.nativeRef)))continue;
    const k=r.source+':'+r.sourceId,o=s.overlays[k];
    const base={...copy(r),reference:true};
    if(o){Object.assign(base,o.patch);base.memories=[...arr(base.memories),...o.memories].filter((v,i,a)=>a.findIndex(w=>w.id===v.id)===i);base.locks=o.locks;}
    s.rows.push(base);ids.add(r.id);refs.add(k);
  }
  return s;
}

function species(id){return arr(root.BG3P8Links?.species?.()).find(x=>x.id===id)??null;}
function speciesDefaults(id){return SPECIES_DEFAULTS[id]??root.BG3P9Beasts?.defaultProfile?.(id)??null;}

// Generate a balanced, D&D 5e-consistent combat profile from species or free-form traits
function generateCombatProfile(r,opts={}){
  const def=speciesDefaults(r?.speciesId);
  const sz=r?.bodySize||def?.bodySize||'中型';
  const sizeBase={'微型':{hp:5,ac:12,speed:25,bonus:2,dice:'1d4'},'小型':{hp:11,ac:12,speed:30,bonus:3,dice:'1d6+1'},'中型':{hp:16,ac:13,speed:35,bonus:4,dice:'1d8+2'},'大型':{hp:32,ac:12,speed:40,bonus:5,dice:'2d6+3'},'巨型':{hp:68,ac:14,speed:40,bonus:7,dice:'2d8+4'},'超巨型':{hp:110,ac:15,speed:40,bonus:9,dice:'2d10+5'}}[sz]||{hp:16,ac:13,speed:35,bonus:4,dice:'1d8+2'};
  const desc=String((r?.customTraits||'')+' '+(r?.appearance||'')+' '+(r?.history||'')+' '+(r?.speciesName||''));
  const isFire=/火|焰|炎|红龙|金龙|熔岩/u.test(desc),isCold=/冰|霜|寒|白龙|银龙/u.test(desc),isLight=/雷|电|蓝龙|青铜龙|星光/u.test(desc),isRadiant=/星光|圣|光耀|神圣|飞马/u.test(desc),isPoison=/毒|蛛|蛇|蘑菇|孢子/u.test(desc);
  const dmgType=opts.damageType||(def?.attack?.damageType)||(isRadiant?'radiant':isFire?'fire':isCold?'cold':isLight?'lightning':isPoison?'poison':'bludgeoning');
  const maxHp=int(opts.maxHp,1,10000)?opts.maxHp:(def?.hp??sizeBase.hp);
  const ac=int(opts.ac,1,100)?opts.ac:(def?.ac??sizeBase.ac);
  const speed=int(opts.speed,0,300)?opts.speed:(def?.speed??(arr(r?.movement).includes('飞行')?60:sizeBase.speed));
  const atkLabel=txt(opts.attackLabel,40)||(def?.attack?.label)||(isRadiant?'星光冲击':isFire?'烈焰吐息':isCold?'寒霜冲击':isPoison?'孢子突袭':'猛击');
  return {
    approved:true,
    source:opts.source==='玩家自定'?'玩家自定':'已确认档案',
    maxHp,hp:Math.min(maxHp,r?.health?.hp??maxHp),ac,speed,initiative:opts.initiative??2,
    attack:{
      label:atkLabel,
      bonus:int(opts.bonus,-30,100)?opts.bonus:(def?.attack?.bonus??sizeBase.bonus),
      dice:typeof opts.dice==='string'&&opts.dice.trim()?opts.dice.trim():(def?.attack?.dice??sizeBase.dice),
      damageType:TYPES[dmgType]??dmgType,
      range:int(opts.range,5,300)?opts.range:(def?.attack?.range??5)
    },
    abilities:opts.abilities??{str:sz==='大型'||sz==='巨型'?16:12,dex:14,con:14,int:6,wis:12,cha:10}
  };
}

function cleanHabits(h){
  if(h===null)return null;
  req(obj(h),'习性偏好格式无效。');
  return {likes:list(h.likes,15),fears:list(h.fears,15),bonds:list(h.bonds,15)};
}
function cleanEgg(e){
  if(e===null)return null;
  req(obj(e),'龙蛋孵化档案无效。');
  const out={
    bloodline:txt(e.bloodline,80),
    origin:txt(e.origin,200),
    environment:txt(e.environment,160),
    caretaker:txt(e.caretaker,80),
    condition:txt(e.condition,240),
    startMinute:int(e.startMinute,0)?e.startMinute:0,
    targetMinutes:int(e.targetMinutes,1,1e8)?e.targetMinutes:1440*7,
    progress:Number.isFinite(e.progress)?Math.max(0,Math.min(100,Math.round(e.progress*10)/10)):0,
    hatched:e.hatched===true,
    hatchedMinute:int(e.hatchedMinute,0)?e.hatchedMinute:null,
    lairSite:txt(e.lairSite,120)
  };
  req(validEgg(out),'龙蛋孵化档案无效。');
  if(own(e,'lastMinute'))out.lastMinute=int(e.lastMinute,out.startMinute)?e.lastMinute:out.startMinute;
  if(own(e,'elapsedMinutes'))out.elapsedMinutes=int(e.elapsedMinutes,0,1e9)?e.elapsedMinutes:0;
  return out;
}

function cleanPatch(p){
  const out={};
  for(const k of FIELD){
    if(!own(p,k))continue;
    const v=p[k];
    if(k==='speciesId')out[k]=v===null||!v?null:(safe(v)?v:null);
    else if(['name','speciesName','appearance','customTraits','agreement','history','conditions','growth','bodySize','delegatedTo'].includes(k))
      out[k]=txt(v,k==='name'?100:k==='bodySize'?20:k==='speciesName'?80:k==='delegatedTo'?120:k==='appearance'?240:600);
    else if(k==='portrait'){req(validPortrait(v??''),'画像格式无效。');out[k]=v??'';}
    else if(k==='stage'){req(one(v??'',STAGE),'成长阶段无效。');out[k]=v??'';}
    else if(k==='mountControl'){req(one(v,MOUNT_CTRL),'坐骑控制模式无效。');out[k]=v;}
    else if(k==='habits')out[k]=cleanHabits(v);
    else if(k==='egg')out[k]=cleanEgg(v);
    else if(k==='gear')out[k]=v===null?null:(obj(v)?{saddle:txt(v.saddle,80),saddleInstanceId:txt(v.saddleInstanceId??v.saddleId??v.saddle?.instanceId??v.saddle?.实例ID,180),barding:txt(v.barding,80),pack:txt(v.pack,80)}:null);
    else if(k==='boarding')out[k]=v===null?null:(obj(v)?{facility:txt(v.facility,120),siteId:txt(v.siteId,80),host:txt(v.host,80)}:null);
    else if(k==='permission'||k==='saddled'){req(typeof v==='boolean','请确认实际许可和鞍具状态。');out[k]=v;}
    else if(k==='relationship'){req(one(v,REL),'请选择关系。');out[k]=v;}
    else if(k==='roles'||k==='movement'){out[k]=list(v).filter(x=>one(x,k==='roles'?ROLE:MOVE));}
    else if(k==='ride'){req(one(v,RIDE),'请选择骑乘能力。');out[k]=v;}
    else if(k==='skills')out[k]=list(v,100);
    else if(k==='capacity'){req(int(v,0,20),'载人数无效。');out[k]=v;}
    else if(k==='maxLoad'){req(Number.isFinite(v)&&v>=0&&v<=100000,'负载上限无效。');out[k]=v;}
    else if(k==='health'){req(v===null||validHealth(v),'生命记录无效。');out[k]=v===null?null:copy(v);}
    else if(k==='combat'){const c=normalizedCombat(v);req(v===null||validCombat(c),'只有明确确认的完整战斗档案才可参战。');out[k]=v===null?null:copy(c);}
  }
  return out;
}

function newRow(s,a,f){
  const id='p8-'+(++s.serial),src=one(a.source,['custom','opening'])?a.source:'custom',ownr=one(a.ownership,OWN)?a.ownership:'独立';
  const sp=species(a.speciesId);
  const def=speciesDefaults(a.speciesId);
  const r={
    id,source:src,sourceId:id,name:'',speciesId:null,speciesName:txt(sp?.name,80),appearance:'',portrait:'',customTraits:'',
    ownership:ownr,location:loc(a.location??actual(f)),assignment:one(a.assignment,ASSIGN)?a.assignment:'随行',
    permission:false,
    roles:list(sp?.roles).filter(x=>ROLE.includes(x)),
    movement:list(sp?.movement??def?.movement).filter(x=>MOVE.includes(x)),
    ride:root.BG3P9Beasts?.getSpecies?.(a.speciesId)?'不可':sp?.ride??def?.ride??'不可',
    conditions:txt(sp?.conditions,600),agreement:'',history:'',growth:'',stage:'',
    habits:{likes:[],fears:[],bonds:[]},egg:null,gear:null,boarding:null,delegatedTo:'',mountControl:'controlled',
    skills:[],relationship:'熟悉',memories:[],locks:[],
    bodySize:def?.bodySize??'',capacity:def?.capacity??0,maxLoad:def?.maxLoad??0,
    saddled:false,riderId:'',riderIds:[],riderOverrides:{},health:null,combat:null,lease:null,primary:false,
    ...cleanPatch(a)
  };
  if(root.BG3P9Beasts?.getSpecies?.(r.speciesId)&&!['成年','觉醒'].includes(r.stage)&&!a.bodySize)r.bodySize='';
  req(!!r.name,'请给这个伙伴一个称呼。');
  if(r.speciesId&&!species(r.speciesId)&&!speciesDefaults(r.speciesId))r.speciesId=null;
  if(r.egg){const now=clock(f);req(r.stage==='蛋'&&!r.egg.hatched&&now!==null,'龙蛋必须明确登记为未孵化的蛋。');r.egg={...r.egg,startMinute:now,lastMinute:now,elapsedMinutes:0,progress:0,hatchedMinute:null};}
  if(r.assignment==='随行'&&!r.permission){req(!a.assignment,'需要伙伴同意同行。');r.assignment='留驻';}
  if(r.assignment==='随行')r.location=actual(f);
  for(const v of arr(a.memories)){
    const t=txt(typeof v==='string'?v:v?.text,300);
    if(t)r.memories.push({id:'p8-m-'+(++s.serial),text:t,locked:typeof v==='object'&&v?.locked===true});
  }
  if(r.ownership==='租借'){req(validLease(a.lease),'租借需要明确租期、归还地点及费用凭据。');r.lease=copy(a.lease);}
  if(r.ownership==='暂借'&&a.lease){req(validLease(a.lease),'暂借约定无效。');r.lease=copy(a.lease);}
  return r;
}

function c57Steed(r){return r?.source==='custom'&&typeof r.nativeRef==='string'&&r.nativeRef.startsWith('c57-steed:')&&r.c57?.owner===r.nativeRef.slice(10)}
function c57SteedOwner(f,r){const id=r.nativeRef.slice(10);return id==='主角'?f?.主角:f?.同伴档案?.[id]}
function c57Gone(f,r){if(!c57Steed(r))return false;const a=c57SteedOwner(f,r);return !a||['死亡','已死亡','永久死亡'].includes(a.生命状态??a.状态)||r.health?.hp===0}
function c57Retire(r){return {...r,assignment:'放归',permission:false,primary:false,saddled:false,gear:null,riderId:'',riderIds:[],riderOverrides:{},health:{...r.health,hp:0,tempHp:0,status:'dead'}}}
function summonFaithfulSteed(f,id,rank,type,form,attackBonus){const st=raw(f),a=id==='主角'?f?.主角:f?.同伴档案?.[id];req(a&&(Number(a.职业等级?.圣武士?.等级)>=5||Number(a.职业等级?.战士?.等级)>=5&&/^(突骑|骑兵|骑士)/.test(String(a.职业等级?.战士?.子职||''))&&(rank<4||Number(a.职业等级?.战士?.等级)>=13))&&a.生命值?.当前>0&&!f?.当前遭遇?.战斗中,'需要能够行动的5级圣武士');req(safe(id)&&int(rank,2,9)&&(['天界','妖精','邪魔'].includes(type)||type==='不死'&&/^黑锋之誓(?:[ ·（(]|$)/u.test(String(a.职业等级?.圣武士?.子职||'')))&&['马','骆驼','恐狼','麋鹿'].includes(form)&&int(attackBonus,-30,100),'坐骑的召唤参数无效');const ref='c57-steed:'+id,old=st.rows.find(r=>c57Steed(r)&&r.nativeRef===ref),hp=5+10*rank,combat={approved:true,source:'已确认档案',maxHp:hp,hp,ac:10+rank,speed:60,initiative:1,abilities:{str:18,dex:12,con:14,int:6,wis:12,cha:8},attack:{label:'异界猛击',bonus:attackBonus,dice:'1d8+'+rank,damageType:({天界:'radiant',妖精:'psychic',邪魔:'necrotic',不死:'necrotic'})[type],range:5}};req(!old?.riderId&&!arr(old?.riderIds).length,'先从原来的信实坐骑下鞍。');const name='信实坐骑·'+form+'（'+type+'）',row=newRow(st,{name,source:'custom',ownership:'独立',speciesName:'异界坐骑',assignment:'随行',permission:true,bodySize:'大型',capacity:1,maxLoad:244.9,roles:['陪伴','骑乘','协战'],movement:rank>=4?['陆行','飞行']:['陆行'],ride:'通常可',relationship:'信任',stage:'成年',saddled:false,combat,health:{hp,maxHp:hp,tempHp:0,status:'standing'},conditions:type==='不死'?'信实坐骑：不死灵体；若消失须重新施法。':'信实坐骑：异界灵体；非普通动物，若消失则不自动复活。',agreement:'忠于施法者；骑乘仍需符合体型、负重和鞍具条件。'},f);row.nativeRef=ref;row.sourceId=ref;row.c57={rank,type,form,owner:id};if(old){row.id=old.id;row.memories=old.memories;row.locks=old.locks;row.portrait=old.portrait??'';st.rows=st.rows.map(x=>x===old?row:x)}else st.rows.push(row);st.revision++;return write(f,st)}
function c57ExpireSteeds(f){if(!f?.拓展?.[KEY]||f?.当前遭遇?.战斗中)return f;const s=raw(f);let changed=false;s.rows=s.rows.map(r=>{if(c57Gone(f,r)&&r.assignment!=='放归'){changed=true;return c57Retire(r)}return r});if(!changed)return f;s.revision++;return write(f,s)}
function beforeReceipt(s,a){if(a.eventId==null)return false;req(safe(a.eventId),'凭据无效。');return s.receipts.includes(a.eventId);}
function finish(f,s,a){if(a.eventId)s.receipts.push(a.eventId);s.revision++;return {ok:true,state:write(f,s),store:s};}

function apply(f,a,c={}){
  try{
    req(obj(a)&&c.confirmed===true,'请先确认实际发生的操作。');
    req(!f?.当前遭遇?.战斗中||c.localCombatAuthority===true,'请在战斗结束后安排伙伴。');
    const s=raw(f);
    if(beforeReceipt(s,a))return {ok:true,state:f,duplicate:true};
    if(a.revision!==undefined)req(a.revision===s.revision,'伙伴档案已经改变，请重新打开。');
    let next=f;
    const fee=a.fee??0;
    req(int(fee,0,10000000),'费用无效。');
    if(fee){
      req(['add','assign','retrieve','return'].includes(a.type),'该操作不应支出费用。');
      req(a.eventId,'费用需有独立凭据。');
      if(c.narrative){
        req(c.feeVerified===true||int(c.prior?.主角?.金币)&&int(f.主角?.金币)&&c.prior.主角.金币-f.主角.金币===fee,'本轮尚未确认这笔实际支付，不重复扣费。');
      }else{
        req(int(f?.主角?.金币,fee),'随身金币不足。');
        next={...f,主角:{...f.主角,金币:f.主角.金币-fee}};
      }
    }
    if(a.type==='combatLimit'){
      req(int(a.limit,1,6),'主战名额需为一至六位。');
      req(s.rows.filter(r=>r.primary).length<=a.limit,'请先取消多余主战伙伴。');
      s.combatLimit=a.limit;return finish(next,s,a);
    }
    if(a.type==='saveTemplate'){
      const tpl={id:'p8-tpl-'+(++s.serial),name:txt(a.name,100),speciesName:txt(a.speciesName,80),appearance:txt(a.appearance,240),customTraits:txt(a.customTraits,400),roles:list(a.roles).filter(x=>one(x,ROLE)),movement:list(a.movement).filter(x=>one(x,MOVE)),ride:one(a.ride,RIDE)?a.ride:'不可',bodySize:txt(a.bodySize,20),capacity:int(a.capacity,0,20)?a.capacity:0,maxLoad:Number.isFinite(a.maxLoad)&&a.maxLoad>=0?a.maxLoad:0,conditions:txt(a.conditions,400)};
      req(!!tpl.name,'模板需要名称。');
      s.templates=[...arr(s.templates).filter(x=>x.name!==tpl.name),tpl].slice(-30);
      return finish(next,s,a);
    }
    if(a.type==='deleteTemplate'){
      s.templates=arr(s.templates).filter(x=>x.id!==a.templateId);
      return finish(next,s,a);
    }
    if(a.type==='add'){
      if(a.speciesId==='p8.mo-kite')req(c.eastKiteAuthority===true,'木鸢必须通过墨门真实木制鸟注法制造。');
      if(a.ownership==='代养')req(c.p9Authority===true,'代养必须走原主人照管约定。');
      const r=newRow(s,a,f);
      if(r.lease){
        req(a.eventId&&r.lease.feeReceiptId===a.eventId,'租借缺少同一笔明确费用凭据。');
        const time=clock(f);
        req(time!==null&&r.lease.startMinute===time,'租期与当前时间不符。');
        req(sameLocation(r.lease.returnLocation,actual(f)),'须在实际约定的租借地点登记。');
      }
      if(c.floorKey)r.recentFloor=txt(c.floorKey,80);
      s.rows.push(r);
      return finish(next,s,a);
    }
    let r=s.rows.find(x=>x.id===a.id),o=null,ref=false;
    if(!r){
      const found=read(f).rows.find(x=>x.id===a.id&&x.reference===true);
      req(found,'没有找到这个个体。');
      const k=found.source+':'+found.sourceId;
      o=s.overlays[k]??={source:found.source,sourceId:found.sourceId,patch:{},memories:[],locks:[]};
      r=found;ref=true;
    }
    if(c57Steed(r)){req(!c57Gone(f,r),'已消失的异界坐骑须重新施法召来。');req(!['generateCombat','egg','bindNativeEgg','delegate','return'].includes(a.type),'异界坐骑使用法术规定的实体与战斗档案。');if(a.type==='edit')req(Object.keys(a.patch||{}).every(k=>['name','appearance','portrait','gear','saddled','history','agreement','habits'].includes(k)),'异界坐骑的体型、战斗属性与控制方式由召唤法术决定。');if(a.type==='mount')req((a.riderId||'player')===(r.c57.owner==='主角'?'player':'companion:'+r.c57.owner),'只有召唤此信实坐骑的角色能取得骑乘资格。');}
    if(r.speciesId==='p8.mo-kite'){req(!['generateCombat','egg','bindNativeEgg','primary','return','delegate'].includes(a.type),'木鸢仅用于非战斗交通。');if(a.type==='edit')req(Object.keys(a.patch||{}).every(k=>['name','appearance','portrait','history','agreement'].includes(k)),'木鸢实体数据由注法决定。');if(a.type==='mount'&&!r.riderId){const now=clock(f);req(Number.isSafeInteger(now),'须有实际时间才能开始木鸢飞行。');r.conditions=r.conditions.split('｜').slice(0,3).join('｜')+'｜'+now;}}
    if(r.eastZHContract){req(a.type!=='generateCombat','鹰司契约伙伴使用本职成长结算，不重复生成战斗档案。');if(a.type==='edit')req(!Object.keys(a.patch||{}).some(k=>['combat','health','speciesId','speciesName'].includes(k)),'契约伙伴的战斗属性及种类由实际职业成长决定。');}const ctRatGuard=root.BG3CathayPhysicalNative?.guardRatAction?.(f,r,a,c);req(!ctRatGuard,ctRatGuard);const p9Guard=root.BG3P9Beasts?.guardP8Action?.(f,r,a,c);req(!p9Guard,p9Guard);
    const editable=k=>!(ref?!LINKEDIT.includes(k):!FIELD.includes(k))&&!(c.narrative&&arr(ref?o.locks:r.locks).includes(k));
    const set=(k,v)=>{if(editable(k)){if(ref)o.patch[k]=v;else r[k]=v;}};
    if(a.type==='edit'||a.type==='rename'){
      const p=cleanPatch(a.type==='rename'?{name:a.name}:a.patch??{});
      for(const [k,v] of Object.entries(p)){
        if(c.narrative&&['combat','health','ride','bodySize','capacity','maxLoad','movement','permission','egg','gear'].includes(k))continue;
        if(k==='stage'&&r.egg)continue;
        if(k==='egg')req(!r.egg&&r.stage==='蛋'&&v===null,'龙蛋孵化应通过孵化操作，不能改写进度。');
        if(k==='name')req(!!v,'称呼不能为空。');
        set(k,v);
      }
    }else if(a.type==='lock'){
      req(!c.narrative,'仅玩家可以锁定档案。');
      req((ref?LINKEDIT:FIELD).includes(a.field),'无法锁定这个字段。');
      const v=ref?o:r;
      v.locks=a.locked===false?v.locks.filter(k=>k!==a.field):[...new Set([...v.locks,a.field])];
    }else if(a.type==='memory'){
      const v=ref?o:r,old=v.memories.find(m=>m.id===a.memoryId);
      if(a.op==='add'){
        const t=txt(a.text,300);req(t,'记忆不能为空。');
        v.memories.push({id:'p8-m-'+(++s.serial),text:t,locked:false});
      }else{
        req(old,'未找到这条记忆。');
        req(!c.narrative||!old.locked,'这条记忆已由玩家锁定。');
        if(a.op==='edit'){const t=txt(a.text,300);req(t,'记忆不能为空。');old.text=t;}
        else if(a.op==='delete')v.memories=v.memories.filter(m=>m.id!==old.id);
        else if(['lock','unlock'].includes(a.op)){req(!c.narrative,'仅玩家可以锁定记忆。');old.locked=a.op==='lock';}
        else throw Error('无法处理记忆。');
      }
    }else if(a.type==='habit'){
      const cur=ref?(o.patch.habits??{likes:[],fears:[],bonds:[]}):(r.habits??{likes:[],fears:[],bonds:[]});
      const merged={
        likes:[...new Set([...arr(cur.likes),...list(a.likes,10)])].slice(-15),
        fears:[...new Set([...arr(cur.fears),...list(a.fears,10)])].slice(-15),
        bonds:[...new Set([...arr(cur.bonds),...list(a.bonds,10)])].slice(-15)
      };
      set('habits',merged);
    }else{
      req(!ref,'这个伙伴的行动由原身份系统处理。');
      req(!['归还','放归'].includes(r.assignment)||a.type==='undo','该伙伴已经离开。');
      if(a.type==='assign'){
        req(one(a.assignment,['随行','留驻','寄养']),'请选择有效安排。');
        if(a.assignment==='随行'){
          req(sameLocation(r.location,actual(f)),'伙伴不在当前地点，请先前去取回。');
          req(r.permission,'需要伙伴同意同行。');
          r.location=actual(f);
          r.boarding=null;
        }else{
          req(sameLocation(r.location,actual(f)),'须在伙伴实际所在处安排留驻。');
          if(a.location&&hasLoc(a.location)&&(a.location.place||a.location.placeId))req(sameLocation(a.location,r.location),'不能用安排操作移动伙伴。');
          r.location=actual(f);
          r.riderId='';r.riderIds=[];r.riderOverrides={};delete r.riderLoad;delete r.riderSize;r.primary=false;
          if(a.assignment==='寄养'&&obj(a.boarding))r.boarding={facility:txt(a.boarding.facility,120),siteId:txt(a.boarding.siteId,80),host:txt(a.boarding.host,80)};
        }
        r.assignment=a.assignment;
      }else if(a.type==='retrieve'){
        req(sameLocation(r.location,actual(f)),'请前往伙伴的真实所在地。');
        req(r.permission,'需要伙伴同意同行。');
        r.assignment='随行';r.location=actual(f);r.boarding=null;
      }else if(a.type==='release'){
        req(r.ownership==='拥有'||r.ownership==='独立','租借或暂借伙伴应按约归还。');
        req(sameLocation(r.location,actual(f)),'须在实际相遇地点放归。');
        r.assignment='放归';r.permission=false;r.primary=false;r.riderId='';r.riderIds=[];r.riderOverrides={};delete r.riderLoad;delete r.riderSize;
      }else if(a.type==='return'){
        req(['租借','暂借'].includes(r.ownership),'该伙伴没有需要履行的借用关系。');
        req(r.lease&&sameLocation(r.lease.returnLocation,actual(f))&&sameLocation(r.location,actual(f)),'请把伙伴带到约定的归还地点。');
        r.assignment='归还';r.permission=false;r.primary=false;r.riderId='';r.riderIds=[];r.riderOverrides={};delete r.riderLoad;delete r.riderSize;
      }else if(a.type==='mount'){
        const rider=txt(a.riderId||'player',120);
        req(!s.rows.some(x=>x.id!==r.id&&(x.riderId===rider||arr(x.riderIds).includes(rider))),'先从当前坐骑下鞍。');
        const check=root.BG3P8Travel?.checkMount?.(f,r,rider,{loadKg:a.loadKg,riderSize:a.riderSize,terrain:a.terrain,mode:a.mode,coRide:a.coRide===true});
        req(check?.ok,check?.reason||'当前骑乘条件不充分。');
        const currentRiders=[...new Set([...(r.riderId?[r.riderId]:[]),...arr(r.riderIds)])];
        if(!currentRiders.includes(rider))currentRiders.push(rider);
        r.riderId=currentRiders[0]||rider;
        r.riderIds=currentRiders;
        r.riderOverrides={...(r.riderOverrides??{})};
        if(r.riderId&&!r.riderOverrides[r.riderId]&&(Number.isFinite(r.riderLoad)||r.riderSize)){const v={};if(r.riderLoad>0)v.loadKg=r.riderLoad;if(r.riderSize)v.riderSize=r.riderSize;if(Object.keys(v).length)r.riderOverrides[r.riderId]=v;}
        if(Number.isFinite(a.loadKg)||a.riderSize){const v={...(r.riderOverrides[rider]??{})};if(Number.isFinite(a.loadKg)&&a.loadKg>0)v.loadKg=a.loadKg;if(a.riderSize)v.riderSize=txt(a.riderSize,20);r.riderOverrides[rider]=v;}
        delete r.riderLoad;delete r.riderSize;
      }else if(a.type==='dismount'){
        const who=txt(a.riderId,120);
        if(who){
          const existing=[...new Set([...(r.riderId?[r.riderId]:[]),...arr(r.riderIds)])];req(existing.includes(who),'该人物并未骑乘此坐骑。');
          r.riderIds=existing.filter(x=>x!==who);r.riderId=r.riderIds[0]||'';
          if(r.riderOverrides)delete r.riderOverrides[who];
        }else{r.riderId='';r.riderIds=[];r.riderOverrides={};delete r.riderLoad;delete r.riderSize;}
        delete r.riderLoad;delete r.riderSize;if(r.speciesId==='p8.mo-kite'&&!r.riderId)r.conditions=r.conditions.split('｜').slice(0,3).join('｜');
      }else if(a.type==='primary'){
        req(typeof a.enabled==='boolean','请选择参战安排。');
        if(a.enabled){
          req(r.assignment==='随行'&&sameLocation(r.location,actual(f))&&r.permission&&r.roles.includes('协战')&&validCombat(r.combat),'伙伴须在场、愿意并有确认过的战斗档案。');
          req(!r.health||r.health.hp>0&&r.health.status!=='dead','伙伴目前无法参战。');
          req(s.rows.filter(x=>x.id!==r.id&&x.primary).length<s.combatLimit,'主战名额已经用完。');
        }
        r.primary=a.enabled;
      }else if(a.type==='egg'){
        const now=clock(f);req(now!==null,'当前游戏时间未就绪。');
        if(!r.egg){
          req(r.stage==='蛋'||/龙蛋|兽卵|生灵之卵/u.test(r.speciesName||'')||/龙蛋|兽卵/u.test(r.name),'只有实际的蛋可以登记孵化。');
          req(sameLocation(r.location,actual(f)),'先到蛋所在地点安排孵化。');
          r.egg=cleanEgg({bloodline:a.bloodline||'未鉴定血脉',origin:a.origin||r.history||'龙蛋',environment:a.environment||actual(f).place,caretaker:a.caretaker||'主角',condition:a.condition||'自然温养',startMinute:now,lastMinute:now,elapsedMinutes:0,targetMinutes:int(a.targetMinutes,1,1e8)?a.targetMinutes:1440*7,progress:0,hatched:false,hatchedMinute:null,lairSite:a.lairSite||''});
          r.stage='蛋';
        }else{
          if(r.egg.hatched){req(!a.hatch,'此伙伴已经破壳，不能重复孵化。');req(!a.environment&&!a.caretaker&&!a.condition&&!a.lairSite,'幼体请通过正常伙伴安排管理。');}
          else{
            const caretaking=a.environment||a.caretaker||a.condition||a.lairSite;
            req(!caretaking||sameLocation(r.location,actual(f)),'须在卵实际所在处安排照料。');
            if(a.environment)r.egg.environment=txt(a.environment,160);
            if(a.caretaker)r.egg.caretaker=txt(a.caretaker,80);
            if(a.condition)r.egg.condition=txt(a.condition,240);
            if(a.lairSite)r.egg.lairSite=txt(a.lairSite,120);
            if(a.hatch===true){
              req(r.egg.progress>=100,'孵化条件尚未完成，不能提前破壳。');
              req(sameLocation(r.location,actual(f))||c.hatchWitness===true,'须实际见证或取得照料者完成孵化的记录。');
              r.egg.progress=100;r.egg.hatched=true;r.egg.hatchedMinute=now;
              r.stage='幼体';
              if(a.newName&&txt(a.newName,100)&&!arr(r.locks).includes('name'))r.name=txt(a.newName,100);
              r.growth=txt(a.growth||r.name+'破壳而出，正式成为幼体。',600);
              r.memories.push({id:'p8-m-'+(++s.serial),text:txt(a.hatchMemory||'在'+(r.egg.environment||'孵化处')+'破壳孵化。',300),locked:false});
            }
          }
        }
      }else if(a.type==='bindNativeEgg'){
        req(!c.narrative&&r.egg&&safe(a.nativeRef),'仅玩家可确认已有龙蛋与原系统的精确关联。');
        const native=root.BG3P8Links?.dragonResident?.(f,a.nativeRef);req(native&&native.id===a.nativeRef&&native.stage===r.stage,'没有对应的实际原生龙蛋/幼龙个体。');
        req(!s.rows.some(x=>x.id!==r.id&&x.nativeRef===a.nativeRef),'该原生个体已经关联。');r.nativeRef=a.nativeRef;
      }else if(a.type==='heal'||a.type==='injury'){
        req(r.health||r.combat,'没有实际生命值档案，不能凭空增加数值。');
        req(r.health?.status!=='dead'||a.type==='injury','死亡伙伴应由原复活规则处理。');
        const maxHp=r.health?.maxHp??r.combat?.maxHp;
        const curHp=r.health?.hp??maxHp;
        const nextHp=a.type==='heal'?Math.min(maxHp,a.full?maxHp:curHp+(int(a.amount,1,10000)?a.amount:Math.max(1,Math.ceil(maxHp*0.5)))):Math.max(0,curHp-(int(a.amount,1,10000)?a.amount:1));
        const status=nextHp>0?'standing':(a.status&&one(a.status,['down','stable','dead'])?a.status:'down');
        r.health={...(r.health??{maxHp,tempHp:0}),maxHp,hp:nextHp,status};
      }else if(a.type==='delegate'){
        req(sameLocation(r.location,actual(f)),'须在伙伴实际所在处交托。');
        r.delegatedTo=txt(a.target,120);req(r.delegatedTo,'请指定实际交托对象或任务。');
        if(a.facilityId){
          const facility=arr(root.BG3P8Links?.listBoardingFacilities?.(f)).find(x=>x.id===a.facilityId);
          req(facility&&hasLoc(facility.location)&&!!facility.location.place,'未找到实际拥有或已到达的交托地点。');
          req(sameLocation(r.location,facility.location)||c.deliveryVerified===true,'尚未完成真实交接，不能改变伙伴所在地。');
          r.location=loc(facility.location);r.boarding={facility:facility.name,siteId:facility.id,host:r.delegatedTo};r.assignment='寄养';
          if(r.egg&&!r.egg.hatched){r.egg.environment=txt(facility.name,160);r.egg.caretaker=r.delegatedTo;r.egg.lairSite=facility.id;}
        }else r.assignment='留驻';
        r.riderId='';r.riderIds=[];r.riderOverrides={};delete r.riderLoad;delete r.riderSize;r.primary=false;
      }else if(a.type==='generateCombat'){
        const prof=generateCombatProfile(r,a.opts??{});
        r.combat=prof;
        if(!r.roles.includes('协战'))r.roles=[...r.roles,'协战'];
        r.health=r.health?{...r.health,maxHp:prof.maxHp,hp:Math.min(r.health.hp,prof.maxHp)}:{maxHp:prof.maxHp,hp:prof.maxHp,tempHp:0,status:'standing'};
      }else throw Error('无法处理这个伙伴操作。');
    }
    if(!ref){
      if(c.floorKey)r.recentFloor=txt(c.floorKey,80);
      if(!r.combat||!r.roles.includes('协战'))r.primary=false;
      if(!r.permission){r.primary=false;r.riderId='';r.riderIds=[];r.riderOverrides={};delete r.riderLoad;delete r.riderSize;}
      if(r.health&&(r.health.hp===0||['dead','down','stable'].includes(r.health.status))){r.primary=false;r.riderId='';r.riderIds=[];r.riderOverrides={};delete r.riderLoad;delete r.riderSize;}
    }
    if(c57Steed(r)&&r.health?.hp===0)Object.assign(r,c57Retire(r));return finish(next,s,a);
  }catch(e){return {ok:false,state:f,error:String(e?.message??e)};}
}

// Advance dragon-egg incubation based on unified game time when time progresses
function syncEggs(next,prior){
  if(!obj(next)||!obj(prior))return next;
  let store;try{store=raw(next);}catch{return next;}
  const tNow=clock(next),tPrev=clock(prior);
  if(tNow===null||tPrev===null||tNow<=tPrev)return next;
  let changed=false;
  const rows=store.rows.map(r=>{
    if(!r.egg||r.egg.hatched||r.egg.progress>=100||['归还','放归'].includes(r.assignment)||r.health?.status==='dead')return r;
    const e=r.egg,start=Math.max(e.startMinute,e.lastMinute??tPrev);
    if(tNow<=start)return r;
    const oldElapsed=e.elapsedMinutes??Math.round(e.progress*e.targetMinutes/100);
    const incubating=!!e.environment&&!!e.caretaker&&!/暂停|休眠|冷却|受损|未安置|无照料|缺乏|缺失|危急|低温/u.test(e.condition||'');
    const elapsed=Math.min(e.targetMinutes,oldElapsed+(incubating?tNow-start:0));
    const progress=elapsed>=e.targetMinutes?100:Math.min(99.9,Math.round(elapsed/e.targetMinutes*1000)/10);
    changed=true;
    return {...r,egg:{...e,lastMinute:tNow,elapsedMinutes:elapsed,progress}};
  });
  return changed?write(next,{...store,rows,revision:store.revision+1}):next;
}

function restoreOwned(next,prior){const e={...next?.拓展};if(own(prior?.拓展,KEY))e[KEY]=copy(prior.拓展[KEY]);else delete e[KEY];return next?.拓展||own(prior?.拓展,KEY)?{...next,拓展:e}:next;}
function strip(f){if(!own(f?.拓展,KEY))return f;const e={...f.拓展};delete e[KEY];return {...f,拓展:e};}
function filterCommands(commands,prior={}){
  if(!Array.isArray(commands))return;
  const ownP8=own(prior?.拓展,KEY);
  const pathKind=x=>{const p=String(x??'').trim().replace(/^["'`]+|["'`]+$/gu,'');if(p.includes(KEY))return 'owned';if(!p||p==='/'||p==='stat_data'||p==='status_current_variables')return 'root';if(/^(?:(?:stat_data|status_current_variables)\.)?(?:\/拓展|拓展|\[\s*["']拓展["']\s*\])$/u.test(p))return 'ext';return 'other';};
  for(let i=commands.length-1;i>=0;i--){
    const x=commands[i];let p;try{if(x?.reason==='json_patch')p=JSON.parse(x.full_match);}catch{}
    const path=p?.path??x?.args?.[0]??x?.path??'',dest=p?.from??(x?.type==='move'?x?.args?.[1]:undefined),kind=pathKind(path),from=dest===undefined?'other':pathKind(dest);
    if(kind==='owned'||from==='owned'||ownP8&&['ext','root'].includes(from)){commands.splice(i,1);continue;}
    const op=p?.op??x?.type;
    let a=p?.value;const index=(x.args?.length??1)-1;if(!p&&index>=1)try{a=JSON.parse(x.args[index]);}catch{}
    if(ownP8&&['root','ext'].includes(kind)&&(['remove','delete','move','copy'].includes(op)||!obj(a))){commands.splice(i,1);continue;}
    if(!obj(a)&&!Array.isArray(a))continue;
    let changed=false;
    const purge=v=>{if(!obj(v)&&!Array.isArray(v))return;for(const k of Object.keys(v)){if(k===KEY){delete v[k];changed=true;}else purge(v[k]);}};
    purge(a);
    if(ownP8&&kind==='ext'){a[KEY]=copy(prior.拓展[KEY]);changed=true;}
    if(ownP8&&kind==='root'){a.拓展={...(obj(a.拓展)?a.拓展:{}),[KEY]:copy(prior.拓展[KEY])};changed=true;}
    if(changed){if(p){p.value=a;x.full_match=JSON.stringify(p);}if(x.args?.length>=2)x.args[index]=JSON.stringify(a);}
  }
}

function opening(f,d){
  const name=txt(d?.p8CompanionName,100);if(!name)return f;
  if(own(f?.拓展,KEY)&&raw(f).rows.some(x=>x.source==='opening'))throw Error('开局生灵档案已经登记。');
  const intro=txt(d?.p8CompanionIntro,600);
  const chosen=safe(d?.p8CompanionSpeciesId)?d.p8CompanionSpeciesId:null;
  const spId=chosen&&(species(chosen)||speciesDefaults(chosen))?chosen:null;
  const r=apply(f,{type:'add',name,speciesId:spId,source:'opening',ownership:'拥有',permission:true,relationship:'熟悉',roles:[...new Set(['陪伴',...arr(species(spId)?.roles).filter(x=>ROLE.includes(x))])],history:intro,assignment:'随行',eventId:'p8-opening-companion'},{confirmed:true});
  if(!r.ok)throw Error(r.error);return r.state;
}
function openingPrompt(d){
  const name=txt(d?.p8CompanionName,100);
  return name?'【开局生灵伙伴】'+name+(txt(d?.p8CompanionIntro,600)?'：'+txt(d.p8CompanionIntro,600):'')+'。按首楼已登记的同一个体承接；没有自动战斗、骑乘、资产或工资。':'';
}

const normalize=x=>txt(x,6000).normalize('NFKC').toLowerCase();
const mentions=(s,v)=>typeof v==='string'&&v.length>=1&&normalize(s).includes(normalize(v));
function phraseGrounded(proof,value){if(!value)return false;if(mentions(proof,value))return true;const v=normalize(value);if(!/^[\p{L}]{4,24}$/u.test(v))return false;let from=0,hay=normalize(proof),start=-1;for(let i=0;i<v.length;i+=2){const part=v.slice(i,i+2);if(part.length<2)continue;const j=hay.indexOf(part,from);if(j<0||start>=0&&j-start>55)return false;if(start<0)start=j;from=j+part.length;}return true;}
const relevantTopic=/生灵伙伴|宠物|坐骑|骑蜥|骑马|骑飞马|骑蛛|驮兽|骑兽|驯养|驯兽|放归|孵化|龙蛋|幼龙|收养|收留|养(?:一|两|只|个|头)|(?:租|买|借|还|寄养|托养|喂|抚摸|摸摸|带鞍|上鞍|下鞍|骑乘|骑上)(?:.{0,8})(?:马|蜥|狼|猫|犬|狗|鹰|兽|宠|它|这只|那只|那匹|那头)|(?:让|带|叫|摸|拍|指挥|训练|教|命令)(?:.{0,5})(?:它|这只|那只|那匹|那头)(?:.{0,20})(?:走|来|跟|回|留|守|等|找|送|巡视|骑|上鞍|下鞍|头|脑袋|背|脖|毛|训练|追踪|守夜|侦察|传信|寻找|学会)|companion|pet|mount|animal|familiar|hatch/iu;
const strongNegation=/^(?:我)?(?:不要|不想|不打算|拒绝|放弃|先不|暂不|不买|不租|不收养|不骑|算了)|^(?:如果|假如|要是)|(?:询问|打听|报价|能否|可不可以|怎么样|怎样)(?:.*[？?]|$)/u;
const replyFailure=/(?:没能|未能|没有(?:答应|成功|收下|租下|买下|完成|取回|交还|交接|送达)|尚未(?:完成|租|买|收|驯|抵达)|还没(?:决定|买|租|完成|交接|到达)|拒绝(?:了|你的|同意)|只是(?:询问|打听|报价|看看)|还在犹豫|failed to|refused)/iu;
const pronounRe=/(?:它|它们|这只|那只|这匹|那匹|这头|那头|刚才那|前面那|受伤的那|伤了的那)/u;
const SPECIES_LABELS={'p8.dog':'犬','p8.cat':'猫','p8.raven':'渡鸦','p8.owl':'猫头鹰','p8.ferret':'雪貂','p8.rat':'家鼠','p8.pony':'矮种马','p8.riding-horse':'骑乘马','p8.warhorse':'战马','p8.mule':'骡','p8.donkey':'驴','p8.mastiff':'獒犬','p8.wolf':'狼','p8.boar':'野猪','p8.bear':'熊','p8.panther':'黑豹','p8.hawk':'鹰','p8.owlbear':'枭熊','p8.riding-lizard':'骑蜥','p8.giant-spider':'巨蜘蛛','p8.giant-bat':'巨蝙蝠','p8.giant-rat':'巨鼠','p8.deep-rothe':'深地洛斯兽','p8.steeder':'骑蛛','p8.hippogriff':'角鹰兽','p8.griffon':'狮鹫','p8.pegasus':'飞马','p8.giant-eagle':'巨鹰','p8.giant-seahorse':'巨海马','p8.dolphin':'海豚'};
const speciesWords=r=>[r.speciesName,species(r.speciesId)?.name,...arr(species(r.speciesId)?.aliases),SPECIES_LABELS[r.speciesId],...(r.speciesId==='p8.riding-horse'?['马','骏马']:[]),...(r.speciesId==='p8.dog'?['狗']:[]),...(r.egg?['龙蛋','蛋','幼龙']:[])].filter(Boolean);
const isInjured=r=>r.health&&(r.health.hp<r.health.maxHp||['down','stable'].includes(r.health.status));
const activeRow=r=>!['归还','放归'].includes(r.assignment)&&r.health?.status!=='dead';
const descMatch=(r,msg)=>speciesWords(r).some(w=>mentions(msg,w))||!!r.appearance&&r.appearance.split(/[、，,\s·]+/).some(w=>w.length>=2&&mentions(msg,w));
const locationMatch=(r,msg)=>!!r.location?.place&&mentions(msg,r.location.place)||!!r.boarding?.facility&&mentions(msg,r.boarding.facility);
const explicitName=(r,msg)=>mentions(msg,r.id)||(r.name?.length>=2||relevantTopic.test(msg)||pronounRe.test(msg))&&mentions(msg,r.name);
const namedRows=(rows,msg)=>rows.filter(r=>explicitName(r,msg));
const recency=r=>{const m=/^f:(\d+):(\d+)$/u.exec(r.recentFloor??'');return m?Number(m[1]):null;};
const sortFloor=(a,b)=>(recency(b)??-1)-(recency(a)??-1);
function groupMatch(rows,msg,candidate){
  const n=/另外\s*([一二两三四五六七八九十0-9]+)\s*(?:只|匹|头|个)/u.exec(msg);
  const all=/(?:所有|全部|它们|这群|那群|一群)/u.test(msg);
  const present=rows.filter(r=>r.assignment==='随行'||locationMatch(r,msg));
  const named=namedRows(present,msg);
  let pool=present.filter(r=>descMatch(r,msg)&&(!n||!named.includes(r)));
  if(!pool.length&&all&&pronounRe.test(msg)&&present.length>0)pool=present;
  if(n){const k=({一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10})[n[1]]??Number(n[1]);return k>0&&pool.length===k&&pool.some(x=>x.id===candidate.id);}
  return all&&pool.length>0&&pool.some(x=>x.id===candidate.id);
}
// Resolve a model reference against player-visible identifiers, never by chosen ID or reply alone in ambiguous dialogue.
function resolveTarget(f,ref,ctx={}){
  let rows;try{rows=read(f).rows.filter(activeRow);}catch{return {row:null,ambiguous:false,candidates:[]};}
  const msg=String(ctx.message??''),proof=String(ctx.evidence??ctx.reply??''),id=txt(ref?.id,180),refName=txt(ref?.name,100);
  const explicit=rows.filter(r=>mentions(msg,r.id));const wanted=id?rows.find(r=>r.id===id):refName?rows.find(r=>r.name===refName):null;
  const choose=pool=>{const chosen=wanted&&pool.includes(wanted)?wanted:pool.length===1?pool[0]:null;return chosen&&(!id||chosen.id===id)?{row:chosen,ambiguous:false,candidates:pool}:{row:null,ambiguous:pool.length>1,candidates:pool};};
  if(explicit.length)return choose(explicit);
  const names=namedRows(rows,msg);
  let pool=names.length?names:[...rows];
  // Only disambiguate with player-stated evidence; "leave at the camp" is a destination, not proof of initial location.
  if(/受伤|伤了|伤势|负伤|流血|倒地|injured|wounded/iu.test(msg)){const injured=pool.filter(isInjured);if(injured.length)pool=injured;}
  const descriptors=pool.filter(r=>descMatch(r,msg));if(descriptors.length)pool=descriptors;
  if(/(?:寄养在|留在|住在|那家|之前在|受托在).{1,30}(?:的|那只|那匹|那头)|(?:[\p{L}]{2,20})(?:那只|那匹|那头)/u.test(msg)){
    const locs=pool.filter(r=>locationMatch(r,msg));if(locs.length)pool=locs;
  }
  if(wanted&&groupMatch(ctx.groupRows??rows,msg,wanted))return choose([wanted]);
  if(names.length||descriptors.length||/受伤|伤势|负伤|倒地/u.test(msg)&&pool.some(isInjured)){
    if(pool.length===1)return choose(pool);
    // Explicitly named several distinct individuals, each event may select one of those.
    if(wanted&&pool.includes(wanted)&&pool.filter(r=>r.name===wanted.name).length===1&&explicitName(wanted,msg)&&mentions(proof,wanted.name))return choose([wanted]);
    return {row:null,ambiguous:pool.length>1,candidates:pool};
  }
  // Pure natural pronoun needs a unique current or prior interacted individual.
  if(pronounRe.test(msg)&&(relevantTopic.test(msg)||root.BG3P9Beasts?.isCompanionTopic?.(msg))){
    const here=actual(f),present=rows.filter(r=>r.assignment==='随行'&&sameLocation(r.location,here));pool=present.length?present:rows.filter(r=>sameLocation(r.location,here));
    if(pool.length===1)return choose(pool);
    const recent=pool.filter(r=>recency(r)!==null).sort(sortFloor);
    if(recent.length&&(!recent[1]||recency(recent[0])>recency(recent[1])))return choose([recent[0]]);
    if(ctx.recentText){const historical=namedRows(pool,ctx.recentText);if(historical.length===1)return choose(historical);}
    return {row:null,ambiguous:pool.length>1,candidates:pool};
  }
  // Organic learned habits/skills/injury may arise from an actual adventure in the current scene, not a guessed remote target.
  if(ctx.organic===true){
    const present=rows.filter(r=>sameLocation(r.location,actual(f))&&r.assignment==='随行'&&mentions(proof,r.name));
    if(present.length===1&&rows.filter(r=>r.name===present[0].name).length===1)return choose(present);
  }
  return {row:null,ambiguous:false,candidates:[]};
}

function shortContextP8(f,input){
  let rows;try{rows=read(f).rows.filter(activeRow);}catch{return '';}
  const msg=String(input??'');
  const mentioned=rows.filter(r=>explicitName(r,msg)||r.appearance&&r.appearance.length>=4&&mentions(msg,r.appearance));
  const petTopic=relevantTopic.test(msg);
  if(!petTopic&&!mentioned.length)return '';
  const here=actual(f);
  const descriptors=petTopic?rows.filter(r=>descMatch(r,msg)||locationMatch(r,msg)):[],local=petTopic?rows.filter(r=>sameLocation(r.location,here)&&r.assignment==='随行'):[];
  const direct=[...new Map([...mentioned,...descriptors].map(x=>[x.id,x])).values()];
  const selected=(direct.length?direct:pronounRe.test(msg)?local.length?local.slice().sort(sortFloor):rows.filter(r=>sameLocation(r.location,here)).slice(0,3):[]).slice(0,8);
  const details=selected.map(r=>({
    个体:r.id,称呼:r.name,物种:r.speciesName||species(r.speciesId)?.name||SPECIES_LABELS[r.speciesId]||undefined,
    外貌:txt(r.appearance,60)||undefined,地点:[r.location?.region,r.location?.place].filter(Boolean).join('·'),
    安排:r.assignment,寄养处:r.boarding?.facility||undefined,身份:r.ownership,关系:r.relationship,阶段:r.stage||undefined,
    骑乘中:r.riderId?'是':undefined,本领:arr(r.skills).slice(0,6),
    习性:r.habits&&(r.habits.likes?.length||r.habits.fears?.length)?{喜:arr(r.habits.likes).slice(0,3),惧:arr(r.habits.fears).slice(0,3)}:undefined,
    成长:txt(r.growth,80)||undefined,龙蛋:r.egg&&!r.egg.hatched?{血脉:r.egg.bloodline,进度:r.egg.progress+'%',环境:r.egg.environment}:undefined,
    健康:r.health? r.health.hp+'/'+r.health.maxHp+'('+r.health.status+')':undefined,记忆:arr(r.memories).slice(-2).map(x=>x.text),
    原系统:r.reference===true?'权属由原系统处理':undefined
  }));
  return '【相关生灵伙伴】'+JSON.stringify(details)+'\n'+
    '自然语言互动即可，不必向玩家展示内部编号、载重数字或技术术语。同名无法按外貌、伤势、地点、近期互动分辨时请自然确认。'+
    '仅正文实际完成时向 /冒险事件 写手札事项，每个个体及动作独立一条；依据必须逐字引述完成结果的正文原句。'+
    '{类型:"手札事项",动作:"生灵伙伴",操作:"add|assign|retrieve|return|release|rename|memory|edit|mount|dismount|habit|egg|heal|injury|delegate",个体:"档案编号（新增或可唯一指代时省略）",称呼:"当前名字",新名:"新称呼",物种:"物种名",外貌:"简短外貌",特殊设定:"自定义设定",身份:"拥有|租借|暂借|独立",安排:"随行|留驻|寄养",寄养处:"实际寄养处",交付对象:"实际交接对象或已接受的任务",目的地:"实际交接到达的地点",来历:"短记",记忆:"本轮记忆",关系:"戒备|熟悉|信任|亲近|羁绊",新本领:"本轮实际学会的本领",成长:"本轮实际成长",阶段:"蛋|幼体|少年|成年|觉醒",偏好:"喜欢的",恐惧:"害怕的",信赖:"协作习惯",龙蛋:{血脉,环境,条件,孵化:true,新名},费用:已支付金币,租期分钟:约定时长,模板:"图鉴编号（可空）",骑乘资料:{体型,载人数,负载公斤,鞍具已确认,行动方式},依据:"实际完成的正文原句"}。'+
    '尚在打算、询问、尝试未果或拒绝不得提交。费用须对应实际钱包支付，每笔一次。成长不是自动数值或能力授予；已具备本领按实际场景叙事使用，无须另添事件。龙蛋依统一时间与真实照料地点孵化，不能用文字直接跳过进度。';
}

const completed={
  add:/(?:收养|收留|买下|购买了|租下|租借|租给|借给|租了|驯服|领养|签下|交付|成为.{0,8}(?:伙伴|坐骑)|带回|接纳|契约成立|召唤出|召唤成功)/u,
  assign:/(?:随行|同行|跟随|留驻|留下|留在|寄养|托养|休息|回营地|回庄园|等你|等我|看家|守在)/u,
  retrieve:/(?:取回|接回|领回|接到|重逢|跟上)/u,return:/(?:归还|交还|退还|还回|还给|收回坐骑)/u,release:/(?:放归|放走|回归|释放)/u,
  rename:/(?:改名|命名|叫作|称作|唤作|叫它|起名|名为|取名)/u,
  memory:/(?:记住|记得|经历|记忆|留下|印象|从此|习惯|害怕|喜欢|救|陪|学会|见证|约定)/u,
  habit:/(?:喜欢|偏爱|珍爱|爱吃|害怕|恐惧|畏惧|习惯|信赖|默契|学会|经常)/u,
  egg:/(?:孵化|破壳|孵出|温养|照料|孵育|暖窝|安置|接过|交托)/u,
  heal:/(?:治疗|治愈|痊愈|恢复|伤口愈合|止血)/u,injury:/(?:受伤|负伤|流血|撞伤|咬伤|伤口|摔伤|伤势)/u,
  delegate:/(?:交给|交托|托付|接过|交接|送达|带回|安置|接受安排|答应|巡视|巡逻|看守|传信|侦察|出发)/u,
  edit:/(?:学会|掌握|习得|熟练|练成|成长|长大|成熟|觉醒|信任|亲近|熟悉|戒备|羁绊|外貌|来历|身世|约定|鞍具|上鞍|装好)/u,
  mount:/(?:骑上|翻身上鞍|跃上|坐上|登上|跨上|乘上|上马|骑(?:着|在)|成为.{0,8}坐骑)/u,
  dismount:/(?:下鞍|下马|下来|跳下|翻身落地|离开坐骑)/u
};
const actionTopic={
  add:/(?:养|宠物|伙伴|生灵|坐骑|租|买|借|驯|召|收)/u,assign:/(?:让|带|留|回|等|休息|随行|寄养|托养|看家|随队|守|跟)/u,
  retrieve:/(?:取|接|领回|带上|跟来|回来)/u,return:/(?:还|归还|退|交回)/u,release:/(?:放|归|走)/u,
  rename:/(?:叫|名|称|唤)/u,mount:/(?:骑|乘|鞍|马背|上去)/u,dismount:/(?:下|下来|落地|下马)/u,
  delegate:/(?:让|交|送|托|安排|巡视|巡逻|看守|传信|侦察)/u
};
function actualEvidence(e,ctx){
  const reply=String(ctx.reply??'').replace(/<UpdateVariable[\s\S]*?<\/UpdateVariable>/giu,'').trim();
  const raw=typeof e.依据==='string'?e.依据.trim():'';
  const proof=txt(raw,300);
  if(proof.length<4||raw.length>300||!reply.includes(raw)||replyFailure.test(proof)||/^(?:如果|假如|要是|也许|或许|可以尝试|打算|准备|想象|试图|试着|请让)/u.test(proof))return '';
  const ix=reply.indexOf(raw),before=reply.slice(Math.max(0,ix-28),ix),after=reply.slice(ix+raw.length,ix+raw.length+40);
  if(/(?:你说|你问|你要求|你打算|你提出|你的命令|你试着)[：:“「『"']?\s*$/u.test(before)&&!/(?:答应|听令|实际|完成|成功)/u.test(proof))return '';
  if(/^(?:[」”』"'，、；\s]*)(?:但|然而|却|可惜|实际上).{0,24}(?:未能|没有|拒绝|不愿|躲开|逃走|失败)/u.test(after))return '';
  if(!completed[e.操作]?.test(proof))return '';
  return proof;
}
function ridingEvidence(e,proof,spId){
  const d=obj(e.骑乘资料)?e.骑乘资料:{},def=speciesDefaults(spId),out={};
  const size=txt(d.体型,20);
  if(size&&['微型','小型','中型','大型','巨型','超巨型'].includes(size)&&mentions(proof,size))out.bodySize=size;
  else if(def?.bodySize)out.bodySize=def.bodySize;
  const cap=/(?:载|乘|坐)(?:下|得下)?\s*(\d+)\s*(?:位|名|人)/u.exec(proof);
  if(int(d.载人数,1,20)&&cap&&Number(cap[1])===d.载人数)out.capacity=d.载人数;
  else if(def?.capacity)out.capacity=def.capacity;
  if(Number.isFinite(d.负载公斤)&&d.负载公斤>0&&d.负载公斤<=100000){
    const stated=/(?:负载|载重|承重)(?:上限|为|约)?\s*(\d+(?:\.\d+)?)\s*(?:公斤|千克|kg)/iu.exec(proof);
    if(stated&&Number(stated[1])!==d.负载公斤)return {};
    if(stated)out.maxLoad=d.负载公斤;
    else if(def?.maxLoad)out.maxLoad=def.maxLoad;
  }else if(def?.maxLoad)out.maxLoad=def.maxLoad;
  if(/(?:装好|套好|备好|系好|配备|装上|穿戴)(?:.{0,12})(?:鞍|辔|缰)|(?:鞍具|马鞍|鞍座)(?:.{0,8})(?:已经装好|可用|妥当|系牢|就绪)/u.test(proof))out.saddled=true;
  if(Array.isArray(d.行动方式)&&d.行动方式.length)out.movement=list(d.行动方式).filter(x=>one(x,MOVE)&&((def?.movement??[]).includes(x)||mentions(proof,x)||x==='陆行'&&/石路|陆地|步行/u.test(proof)||x==='攀爬'&&/岩壁|攀登/u.test(proof)));
  else if(d.陆行===true&&/陆地|石路|道路|行走|步行|陆行/u.test(proof))out.movement=['陆行'];
  else if(def?.movement)out.movement=[...def.movement];
  const hasRideProof=/(?:骑乘|可载|载人|坐骑|上鞍)/u.test(proof);
  if(hasRideProof&&out.bodySize&&out.capacity&&out.maxLoad&&out.movement?.length&&def?.ride!=='不可'){out.ride=def?.ride||'看条件';out.roles=['陪伴','骑乘'];}
  return out;
}
function evidenceMentions(r,proof,msg){
  return mentions(proof,r.name)||mentions(proof,r.id)||descMatch(r,proof)||pronounRe.test(proof)&&pronounRe.test(msg)||pronounRe.test(proof)&&explicitName(r,msg);
}
function targetFacility(f,e,proof){
  const label=txt(e.目的地||e.寄养处||e.龙蛋?.龙巢,120);
  if(!label)return null;
  const facilities=arr(root.BG3P8Links?.listBoardingFacilities?.(f));
  const exact=facilities.filter(x=>x.name===label||x.id===label||x.location?.place===label);
  const matches=exact.length?exact:/(?:半位面|龙巢)/u.test(label)?facilities.filter(x=>/神话半位面/u.test(x.kind)&&(/龙巢/u.test(label)?/龙|dragon/u.test(x.id+' '+x.name):true)):[];
  return matches.length===1&&(mentions(proof,matches[0].name)||mentions(proof,label))?matches[0]:null;
}
const delivered=/(?:已经(?:送到|送达|带回|送回|抵达|安置)|(?:送到|送达|带回|送回|送入|安置在|交接在|抵达).{0,35}(?:接过|交给|交予|照顾|照料|收下|安顿)|(?:接过|收下|收妥|接收).{0,35}(?:送达|带回|送回|安置|抵达))/u;
function eventAction(f,e,ctx,i){
  if(e?.类型!=='手札事项'||e.动作!=='生灵伙伴')return null;
  const proof=actualEvidence(e,ctx),msg=String(ctx.message??'').trim();
  if(!proof||!msg||strongNegation.test(msg))return null;
  const type=e.操作,name=txt(e.称呼,100),id=txt(e.个体,180),organic=['habit','memory','edit','heal','injury','egg'].includes(type);
  if(actionTopic[type]&&!actionTopic[type].test(msg)&&!organic)return null;
  const eventId='p8-'+txt(ctx.floorKey,80).replace(/[^\p{L}\p{N}_.:-]/gu,'-')+'-'+i;
  if(!safe(eventId)||!ctx.floorKey)return null;
  const statedFee=e.费用??0;
  if(!int(statedFee,0,10000000))return null;
  if(statedFee>0){
    const matches=[...proof.matchAll(/(?:支付|付出|交付|交了|付了|付给|扣除|缴纳|花费)\s*(?:了)?\s*(\d+)\s*(?:枚|个)?\s*(?:金币|金)/gu)].map(x=>Number(x[1]));
    if(!matches.includes(statedFee))return null;
  }
  if(type==='add'){
    if(e.身份==='代养'||root.BG3P9Beasts?.claimsMessage?.(msg,e))return null;
    if(!name||!one(e.身份,OWN)||!actionTopic.add.test(msg)||!mentions(proof,name))return null;
    const ownr=e.身份;
    if(ownr==='租借'&&!/租下|租借|租给|租了/u.test(proof)||ownr==='暂借'&&!/借|归还/u.test(proof)||ownr==='拥有'&&!/收养|收留|买下|购买了|驯服|领养|带回|接纳|属于|归你/u.test(proof))return null;
    let spId=safe(e.模板)&&(species(e.模板)||speciesDefaults(e.模板))?e.模板:null;
    if(!spId&&e.物种&&mentions(proof,e.物种)){const matches=Object.entries(SPECIES_LABELS).filter(([id,label])=>normalize(label)===normalize(e.物种)||arr(species(id)?.aliases).some(x=>normalize(x)===normalize(e.物种)));if(matches.length===1)spId=matches[0][0];}
    const permission=e.允许同行!==false&&/(?:愿意|同意|答应|接纳|跟随|随行|跟在|陪伴|收养|收留|租下|租借|租给|买下|领养|借给|交付|驯服|召唤成功|召唤出)/u.test(proof)&&!/(?:不愿同行|拒绝同行|暂不随行|暂未同意)/u.test(proof);
    const ride=ridingEvidence(e,proof,spId);
    const a={type:'add',name,ownership:ownr,permission,speciesId:spId,speciesName:txt(e.物种,80)||species(spId)?.name||SPECIES_LABELS[spId]||'',appearance:txt(e.外貌,240),customTraits:txt(e.特殊设定,400),history:txt(e.来历,600)||txt(proof,200),agreement:txt(e.约定,600),assignment:permission&&e.安排!=='留驻'&&e.安排!=='寄养'?'随行':e.安排==='寄养'?'寄养':'留驻',relationship:one(e.关系,REL)&&mentions(proof,e.关系)?e.关系:'熟悉',stage:one(e.阶段,STAGE)&&mentions(proof,e.阶段)?e.阶段:'',eventId,fee:statedFee};
    // A verified catalogue provides physical defaults; an unknown animal receives riding mechanics only from actual specific evidence.
    if(permission)Object.assign(a,ride);
    if(obj(e.龙蛋)&&/(?:龙蛋|兽卵|生灵之卵)/u.test(proof)){
      const now=clock(f);if(now===null)return null;a.stage='蛋';
      a.egg={bloodline:txt(e.龙蛋.血脉,80)||'未鉴定血脉',origin:txt(e.龙蛋.来源||e.来历,200),environment:txt(e.龙蛋.环境,160)||actual(f).place,caretaker:txt(e.龙蛋.照料者,80)||'主角',condition:txt(e.龙蛋.条件,240)||'自然温养',startMinute:now,targetMinutes:int(e.龙蛋.时长分钟,1,1e8)?e.龙蛋.时长分钟:1440*7,progress:0,hatched:false,hatchedMinute:null,lairSite:''};
    }
    if(ownr==='租借'||(ownr==='暂借'&&e.租期分钟)){
      const tm=clock(f);if(tm===null||!int(e.租期分钟,1,1e7)||!permission||!own(e,'费用'))return null;
      a.lease={startMinute:tm,dueMinute:tm+e.租期分钟,returnLocation:actual(f),feeReceiptId:eventId};
    }
    return a;
  }
  const resolved=resolveTarget(f,{id,name:type==='rename'&&e.新名===undefined?'':name},{...ctx,evidence:proof,organic});
  if(!resolved.row||resolved.ambiguous)return null;
  const row=resolved.row;
  if(!evidenceMentions(row,proof,msg))return null;
  const a={type,id:row.id,eventId};
  if(own(e,'费用'))a.fee=statedFee;
  if(type==='assign'){
    const assignment=one(e.安排,['随行','留驻','寄养'])?e.安排:(/寄养|托养/u.test(proof)?'寄养':/留驻|留下|留在|休息|回营地|回庄园|等你|等我|看家|守在/u.test(proof)?'留驻':'随行');
    const valid=assignment==='随行'?/随行|同行|跟随|跟在|一起上路/u:assignment==='寄养'?/寄养|托养|寄存/u:/留驻|留下|留在|休息|回营地|回庄园|等你|等我|看家|守在/u;
    if(!valid.test(proof))return null;
    a.assignment=assignment;if(e.寄养处&&mentions(proof,e.寄养处))a.boarding={facility:txt(e.寄养处,120)};
  }else if(type==='rename'){
    const newName=txt(e.新名||e.称呼,100);if(!newName||!mentions(proof,newName)||!mentions(msg,newName))return null;a.name=newName;
  }else if(type==='memory'){
    const mem=txt(e.记忆,300);if(!mem)return null;a.op='add';a.text=phraseGrounded(proof,mem)?mem:proof;
  }else if(type==='habit'){
    a.likes=list(e.偏好?[e.偏好]:e.likes,10).filter(x=>mentions(proof,x)&&/喜欢|偏爱|珍爱|爱吃|习惯/u.test(proof));
    a.fears=list(e.恐惧?[e.恐惧]:e.fears,10).filter(x=>mentions(proof,x)&&/害怕|恐惧|畏惧|躲避/u.test(proof));
    a.bonds=list(e.信赖?[e.信赖]:e.bonds,10).filter(x=>mentions(proof,x)&&/信赖|默契|习惯|协作/u.test(proof));
    if(!a.likes.length&&!a.fears.length&&!a.bonds.length)return null;
  }else if(type==='egg'){
    if(!row.egg&&row.stage!=='蛋')return null;const ed=obj(e.龙蛋)?e.龙蛋:{};
    if(ed.孵化===true){
      if(!row.egg||row.egg.hatched||row.egg.progress<100||!/(?:破壳|孵出|成功孵化|孵化完成)/u.test(proof))return null;
      a.hatch=true;a.hatchWitness=/见证|亲眼|眼前|照料者.{0,20}(?:报告|传来|告知)|(?:眷属|照料者|守卫).{0,30}(?:破壳|孵化完成)/u.test(proof);
      const newName=txt(ed.新名||e.新名,100);if(newName&&mentions(proof,newName)&&mentions(msg,newName))a.newName=newName;
      if(e.成长&&mentions(proof,e.成长))a.growth=txt(e.成长,600);if(e.记忆&&mentions(proof,e.记忆))a.hatchMemory=txt(e.记忆,300);
    }else{
      for(const [k,key] of [['environment','环境'],['caretaker','照料者'],['condition','条件']])if(ed[key]&&mentions(proof,ed[key]))a[k]=txt(ed[key],160);
      if(!a.environment&&!a.caretaker&&!a.condition&&!row.egg)return null;
      if(row.egg&&!a.environment&&!a.caretaker&&!a.condition)return null;
    }
  }else if(type==='heal'||type==='injury'){
    if(!row.health&&!row.combat)return null;
    if(int(e.数值,1,10000)&&new RegExp('(?:恢复|治疗|损失|造成|失去|扣除)\\s*(?:了)?\\s*'+e.数值+'\\s*(?:点|生命|HP)','iu').test(proof))a.amount=e.数值;
    else if(type==='heal'&&e.完全恢复===true&&/完全恢复|痊愈|恢复满|伤势完全愈合/u.test(proof))a.full=true;
    else return null; // Descriptive injuries alone are memories, not numerical HP changes.
  }else if(type==='delegate'){
    a.target=txt(e.交付对象||e.目标,120);
    if(!a.target||!mentions(proof,a.target))return null;
    if(e.目的地||e.寄养处){const facility=targetFacility(f,e,proof);if(!facility||!delivered.test(proof))return null;a.facilityId=facility.id;a.deliveryVerified=true;}
  }else if(type==='edit'){
    a.patch={};
    if(one(e.关系,REL)){const behavior={戒备:/戒备|警惕|防备/u,熟悉:/熟悉|放松警惕|接近/u,信任:/信任|信赖|愿意托付/u,亲近:/亲近|亲昵|蹭|依偎/u,羁绊:/羁绊|不离不弃|生死相随/u}[e.关系];if(behavior.test(proof)&&Math.abs(REL.indexOf(e.关系)-REL.indexOf(row.relationship))<=1||mentions(proof,e.关系))a.patch.relationship=e.关系;}
    const skill=txt(e.新本领,100);if(skill&&phraseGrounded(proof,skill)&&/学会|掌握|习得|熟练|练成/u.test(proof))a.patch.skills=[...new Set([...arr(row.skills),skill])];
    const growth=txt(e.成长,600);if(growth&&phraseGrounded(proof,growth)&&/成长|长大|成熟|觉醒/u.test(proof))a.patch.growth=growth;
    if(!row.egg&&one(e.阶段,STAGE)&&e.阶段&&mentions(proof,e.阶段)&&/成长|长大|成熟|觉醒/u.test(proof))a.patch.stage=e.阶段;
    if(e.外貌&&mentions(proof,e.外貌))a.patch.appearance=txt(e.外貌,240);
    if(e.来历&&mentions(proof,e.来历)&&/来历|身世|经历|出生/u.test(proof))a.patch.history=txt(e.来历,600);
    if(e.约定&&mentions(proof,e.约定)&&/约定|答应|承诺/u.test(proof))a.patch.agreement=txt(e.约定,600);
    if(e.鞍具已确认===true&&/(?:装好|套好|系好|备好).{0,12}(?:鞍|马鞍|鞍具)|鞍具.{0,8}就绪/u.test(proof))a.patch.saddled=true;
    if(!Object.keys(a.patch).length)return null;
  }else if(type==='retrieve'||type==='return'||type==='release'||type==='dismount'){
    if(type==='dismount'&&e.骑手)a.riderId=txt(e.骑手,120);
  }else if(type==='mount'){
    a.riderId=txt(e.骑手||'player',120);
    if(a.riderId!=='player'){
      if(!a.riderId.startsWith('companion:'))return null;const rider=a.riderId.slice(10);if(!mentions(msg,rider)||!mentions(proof,rider))return null;
    }
    if(Number.isFinite(e.实际负载)&&e.实际负载>0&&new RegExp('(?:负载|载重)\\s*(?:约|为)?\\s*'+e.实际负载+'\\s*(?:公斤|千克|kg)','iu').test(proof))a.loadKg=e.实际负载;
    if(e.共乘===true&&/共乘|同骑|一同上鞍|一起骑/u.test(proof))a.coRide=true;
  }else return null;
  return a;
}

function flattenEvents(events){const flat=[];for(const e of arr(events)){if(e?.类型==='手札事项'&&e.动作==='生灵伙伴'&&Array.isArray(e.操作列表)){for(const sub of e.操作列表.slice(0,12))if(obj(sub))flat.push({...sub,类型:'手札事项',动作:'生灵伙伴',依据:sub.依据??e.依据});}else flat.push(e);}return flat.slice(0,48);}
function actionFingerprint(a,e){return [a.type,a.id??'',a.name??'',a.assignment??'',a.riderId??'',a.target??'',a.op??'',String(e.依据??'').trim()].join('|');}
const tripStart=/(?:出发|启程|上路|动身|离开|前往|赶往|骑往|去深水城|去无冬城)/u;
function previewTravel(state,events,ctx={}){
  let f=state;const actionIds=[],seen=new Set();const groupRows=read(state).rows.filter(activeRow);if(!tripStart.test(String(ctx.message??''))||!ctx.reply||ctx.localCombat||state?.当前遭遇?.战斗中)return {state,actionIds};
  for(const [i,e] of flattenEvents(events).entries()){
    try{
      const a=eventAction(f,e,{...ctx,groupRows},i);if(!a||a.fee||!['mount','dismount','assign','delegate'].includes(a.type)||a.type==='assign'&&!['留驻','寄养'].includes(a.assignment)||a.type==='delegate'&&a.facilityId)continue;
      // Only a verified action before departure may arm the route preview.
      const proof=String(e.依据??'');const full=String(ctx.reply??'');const ix=full.indexOf(proof),departure=full.search(/随后.{0,10}(?:出发|启程|离开|上路)|(?:出发|启程|离开|上路|抵达|到达)/u);
      const actAt=proof.search(a.type==='mount'?/(?:骑上|上鞍|跨上|翻身|登上|跃上|坐上|骑着)/u:a.type==='dismount'?/(?:下鞍|下马|落地|跳下)/u:/(?:留在|留下|留驻|寄养|托养|休息|等你|等我|交给|托付|巡视|看守)/u);
      if(ix<0||actAt<0||departure>=0&&ix+actAt>departure)continue;
      const key=actionFingerprint(a,e);if(seen.has(key))continue;
      const res=apply(f,a,{confirmed:true,narrative:true,prior:state,floorKey:ctx.floorKey});
      if(res.ok){f=res.state;actionIds.push(a.eventId);seen.add(key);}
    }catch{}
  }
  return {state:f,actionIds};
}
function reconcile(next,prior,events,ctx={}){
  if(ctx.localCombat)return next;
  const clean=restoreOwned(next,prior);
  if(prior?.当前遭遇?.战斗中||!ctx.message||!ctx.reply)return clean;
  const moved=!sameLocation(actual(prior),actual(next));
  const pre=moved?previewTravel(prior,events,ctx):{state:prior,actionIds:[]},preIds=new Set(pre.actionIds);
  let f=preIds.size?restoreOwned(clean,pre.state):clean;
  f=root.BG3P8Travel?.syncFollowers?.(f,prior,ctx)??f;f=syncEggs(f,prior);
  const base=f,flat=flattenEvents(events),groupRows=read(prior).rows.filter(activeRow);
  const run=(allowFee)=>{let state=base,feeSum=0;const seen=new Set();
    for(const [i,e] of flat.entries()){
      try{
        const a=eventAction(state,e,{...ctx,groupRows},i);if(!a||preIds.has(a.eventId)||!allowFee&&a.fee>0)continue;
        const key=actionFingerprint(a,e);if(seen.has(key))continue;
        const res=apply(state,a,{confirmed:true,narrative:true,prior,floorKey:ctx.floorKey,feeVerified:allowFee,deliveryVerified:a.deliveryVerified===true,hatchWitness:a.hatchWitness===true});
        if(res.ok&&!res.duplicate){state=res.state;feeSum+=a.fee??0;seen.add(key);}
      }catch{}
    }return {state,feeSum};
  };
  const staged=run(true),walletDelta=Number(prior?.主角?.金币)-Number(next?.主角?.金币);
  const p8Settled=staged.feeSum&&(!Number.isSafeInteger(walletDelta)||walletDelta!==staged.feeSum)?run(false).state:staged.state;
  return c57ExpireSteeds(root.BG3P9Beasts?.reconcile?.(p8Settled,prior,events,ctx)??p8Settled);
}

function shortContext(f,input){return [shortContextP8(f,input),root.BG3P9Beasts?.shortContext?.(f,input)].filter(Boolean).join("\n");}
const api=Object.freeze({
  KEY,ASSIGN,OWN,REL,RIDE,ROLE,MOVE,STAGE,MOUNT_CTRL,SPECIES_DEFAULTS,
  empty,species,speciesDefaults,generateCombatProfile,validateStore,validCombat,
  raw,read,write,actual,sameLocation,clock,apply,syncEggs,resolveTarget,summonFaithfulSteed,c57ExpireSteeds,
  restoreOwned,strip,filterCommands,opening,openingPrompt,shortContext,previewTravel,reconcile
});
root.BG3P8Companions=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
