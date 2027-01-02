/* P8.1 ordinary creature & TRUE MOUNTED COMBAT integration.
 * Shared MVU companion store remains authoritative; no second combat engine. */
;(function(root){
'use strict';
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v), arr=v=>Array.isArray(v)?v:[], int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const own=(o,k)=>Object.hasOwn(o??{},k);
const core=()=>root.BG3P8Companions??root.window?.parent?.BG3P8Companions;
const travel=()=>root.BG3P8Travel??root.window?.parent?.BG3P8Travel;
const sizeMap={'微型':0,'小型':1,'中型':2,'大型':3,'巨型':4,'超巨型':5,tiny:0,small:1,medium:2,large:3,huge:4,gargantuan:5};
const types=new Set(['acid','bludgeoning','cold','fire','force','lightning','necrotic','piercing','poison','psychic','radiant','slashing','thunder']);
const mods=['str','dex','con','int','wis','cha'];
const clean=(s,n=70)=>typeof s==='string'?s.trim().replace(/[<>\u0000-\u001f\u007f]/gu,' ').slice(0,n):'';

function raw(s,strict=false){try{return core()?.raw?.(s)??{version:1,revision:0,rows:[]};}catch(e){if(strict)throw e;return {version:1,revision:0,rows:[]};}}
function ordinary(r){return (!(r?.p9||root.BG3P9Beasts?.getSpecies?.(r?.speciesId))||root.BG3P9Beasts?.availableForCombat?.(r)!==false)&&r?.reference!==true&&['custom','opening'].includes(r?.source)&&!['归还','放归'].includes(r?.assignment);}
function present(s,r){
 if(!ordinary(r)||r.assignment!=='随行')return false;
 if(typeof travel()?.isPresent==='function')return travel().isPresent(s,r)===true;
 const loc=r.location, sc=s?.世界与场景;
 const actual=root.BG3P7Bridge?.actual?.(s)??root.window?.parent?.BG3P7Bridge?.actual?.(s);
 if(!obj(loc)||!obj(sc))return false;
 if(loc.placeId&&actual?.placeId)return loc.placeId===actual.placeId;
 return !!loc.region&&!!loc.place&&loc.region===sc.当前区域&&loc.place===sc.当前地点;
}
function legalCombat(c){
 if(!obj(c)||c.approved!==true||!['玩家自定','已确认档案'].includes(c.source))return false;
 if(!int(c.maxHp,1,10000)||!int(c.hp,0,c.maxHp)||!int(c.ac,1,100)||!int(c.speed,0,300)||!int(c.initiative,-30,60)||!obj(c.attack))return false;
 const a=c.attack;
 if(!clean(a.label)||!int(a.bonus,-30,100)||!types.has(a.damageType)||!int(a.range,5,300)||typeof a.dice!=='string'||! /^(?:[1-9]|[12][0-9]|30)d(?:4|6|8|10|12|20)(?:[+-]\d{1,3})?$/i.test(a.dice.replace(/\s+/gu,'')))return false;
 if(c.abilities!=null&&(!obj(c.abilities)||mods.some(k=>!int(c.abilities[k],1,30))))return false;
 if(c.shortHeal!=null&&!int(c.shortHeal,0,c.maxHp))return false;
 return true;
}

// Mounts entering battle can use their confirmed combat profile OR a safe derived mount statblock
function mountCombatProfile(r){
 if(legalCombat(r?.combat))return r.combat;
 // No automatic combat profile from arbitrary story/custom trait descriptions.
 const def=core()?.speciesDefaults?.(r?.speciesId);
 if(!def||!arr(r.roles).includes('骑乘')||r.stage==='蛋'||r.stage==='幼体')return null;
 const gen=core()?.generateCombatProfile?.({...r,customTraits:'',appearance:'',history:'',speciesName:''},{source:'已确认档案'});
 return legalCombat(gen)?gen:null;
}
function vitals(r,allowMountFallback=false){
 const c=allowMountFallback?mountCombatProfile(r):r?.combat;
 if(!legalCombat(c))return null;
 const h=r.health??{hp:c.hp,maxHp:c.maxHp,tempHp:0,status:c.hp?'standing':'down'};
 if(!obj(h)||h.maxHp!==c.maxHp||!int(h.maxHp,1,10000)||!int(h.hp,0,h.maxHp)||!int(h.tempHp??0,0,9999)||!['standing','down','stable','dead','retreated'].includes(h.status))return null;
 if(h.status!=='retreated'&&((h.hp>0)!==(h.status==='standing')))return null;
 return {...h,tempHp:h.tempHp??0};
}
function signature(r,allowMountFallback=false){
 const c=allowMountFallback?mountCombatProfile(r):r?.combat;
 return JSON.stringify([r?.id,r?.source,r?.sourceId??'',c?.source,c?.maxHp,c?.ac,c?.speed,c?.initiative,c?.attack?.label,c?.attack?.bonus,c?.attack?.dice,c?.attack?.damageType,c?.attack?.range,...mods.map(k=>c?.abilities?.[k]??10)]);
}
function actorId(id){return typeof id==='string'&&id.length<=80&&!/[<>\u0000-\u001f\u007f]/u.test(id)&&!['__proto__','constructor','prototype'].includes(id)?'p8-creature:'+id:null;}
function riderToActorId(riderId,existing){
 if(riderId==='player'||riderId==='主角')return 'pc';
 if(typeof riderId==='string'&&riderId.startsWith('companion:')){
  const key=riderId.slice('companion:'.length);
  const match=arr(existing).find(x=>x.participant?.root==='同伴档案'&&x.participant?.name===key);
  if(match)return match.actor.id;
 }
 return null;
}

function eligible(s,r){
 const h=vitals(r,false);
 return ordinary(r)&&r.primary===true&&r.permission===true&&present(s,r)&&arr(r.roles).includes('协战')&&['拥有','租借','暂借','独立'].includes(r.ownership)&&!!actorId(r.id)&&h?.hp>0&&['standing','retreated'].includes(h.status);
}
function riderKey(e){return e?.participant?.root==='主角'?'player':e?.participant?.root==='同伴档案'?'companion:'+e.participant.name:'';}
function riderKeys(r){return [...new Set([r?.riderId,...arr(r?.riderIds)].filter(Boolean).map(x=>x==='主角'?'player':x))];}
function checkSeat(s,r,key,opts={}){return travel()?.checkMount?.(s,r,key,{coRide:true,...opts})??{ok:false,reason:'骑乘资格尚未核实'};}
function eligibleMountInBattle(s,r){
 if(!ordinary(r)||!present(s,r)||r.permission!==true||!riderKeys(r).length)return false;
 const h=vitals(r,true);
 return !!actorId(r.id)&&h?.hp>0&&h.status==='standing'&&riderKeys(r).every(k=>checkSeat(s,r,k).ok);
}
function bj45ScoutOwner(s,r){const B=globalThis.BG3BaiJia45;if(!B||r?.speciesId!=='p8.raven'||!ordinary(r)||!present(s,r)||r.permission!==true||!(vitals(r,false)?.hp>0))return null;const owners=[['player',s.主角],...Object.entries(s.同伴档案??{}).filter(([,a])=>a?.位置==='在队').map(([k,a])=>['companion:'+k,a])];const a=owners.find(([k,a])=>B.level(a,'crow')>=3&&B.state(a).raven===r.id);return a?.[0]||null;}
function projectParty(s,existing=[]){
 const store=raw(s), rows=arr(store.rows).map(r=>root.BG3EastZHP8?.view?.(s,r)??r), cap=int(store.combatLimit,1,6)?store.combatLimit:1;
 const activePrimary=rows.filter(r=>eligible(s,r)&&!bj45ScoutOwner(s,r));if(activePrimary.length>cap)return existing;
 const combined=[...new Map([...activePrimary,...rows.filter(r=>eligibleMountInBattle(s,r)||bj45ScoutOwner(s,r))].map(x=>[x.id,x])).values()];
 const out=existing.map(x=>({...x,actor:{...x.actor}})),used=new Set(out.map(x=>x.actor?.id));
 const knownSources=new Set(out.flatMap(x=>[x.actor?.sourceId,x.participant?.sourceId].filter(Boolean)));
 for(const r of combined){
  const id=actorId(r.id), seated=eligibleMountInBattle(s,r), c=seated?mountCombatProfile(r):r.combat, h=vitals(r,seated);
  if(!c||!h||used.has(id)||r.sourceId&&knownSources.has(r.sourceId))continue;
  const peers=rows.filter(x=>x.name===r.name&&ordinary(x)), ordinal=peers.findIndex(x=>x.id===r.id)+1;
  const name=(clean(r.name)||'生灵伙伴')+(peers.length>1?'（'+ordinal+'）':'');
  const abilities=Object.fromEntries(mods.map(k=>[k,Math.floor(((c.abilities?.[k]??10)-10)/2)]));
  const size=typeof r.sizeCategory==='number'?r.sizeCategory:sizeMap[r.bodySize??r.size??r.body?.size];
  const riderActorIds=seated?riderKeys(r).map(k=>riderToActorId(k,out)).filter(Boolean):[];
  const mountControl=r.mountControl==='independent'?'independent':'controlled', def=core()?.speciesDefaults?.(r.speciesId)??{};
  const maxLoad=r.maxLoad>0?r.maxLoad:def.maxLoad??0,capacity=r.capacity>0?r.capacity:def.capacity??0;
  // All permitted prospective riders must pass the same actual travel proof, not a string-name whitelist.
  const allowed={};
  for(const e of out){const k=riderKey(e);if(!k)continue;const empty={...r,riderId:'',riderIds:[]};
   const check=checkSeat(s,empty,k);const load=travel()?.estimateRiderLoadKg?.(s,k,r,{});
   if(check.ok&&Number.isFinite(load)&&load>0)allowed[e.actor.id]={key:k,load};
  }
  for(const e of out){const k=riderKey(e);if(seated&&riderKeys(r).includes(k)&&!allowed[e.actor.id]){
   const load=travel()?.estimateRiderLoadKg?.(s,k,r,{});
   if(Number.isFinite(load)&&load>0)allowed[e.actor.id]={key:k,load};
  }}
  const obj={id,sourceId:id,name,side:'party',...(r.c57?.type==='不死'?{creatureType:'undead'}:{}),hp:h.hp,maxHp:h.maxHp,tempHp:h.tempHp,ac:c.ac,status:'standing',position:0,speed:c.speed,initiative:c.initiative,abilities,saves:{...abilities},
   attack:{label:clean(c.attack.label),bonus:c.attack.bonus,dice:c.attack.dice.replace(/\s+/gu,''),damageType:c.attack.damageType,range:c.attack.range},
   skills:[],customSkills:[],resources:{},extraAttacks:1,freeHand:false,p8CreatureId:r.id,p8IsMount:arr(r.roles).includes('骑乘')&&Object.keys(allowed).length>0,p8MountControl:mountControl,p8Movements:arr(r.movement),p8RiderIds:riderActorIds,p8Allowed:allowed,p8Capacity:capacity,p8MaxLoad:maxLoad,p8TrainedCharge:legalCombat(r.combat)&&arr(r.skills).some(x=>/^(?:骑乘冲锋|冲锋)$/u.test(x)),p8Primary:eligible(s,r)||!!bj45ScoutOwner(s,r),bj45Bird:!!bj45ScoutOwner(s,r),...(int(size,0,5)?{sizeCategory:size}:{})};
  const contract=root.BG3EastZHP8?.link?.(s,r),owner=contract&&out.find(x=>contract.owner==='主角'?x.participant?.root==='主角':x.participant?.root==='同伴档案'&&x.participant.name===contract.owner);if(owner&&contract){obj.career={eastZHBound:{owner:owner.actor.id,mode:contract.mode,lv:contract.lv}};obj.creatureType='beast';obj.extraAttacks=contract.multi?2:contract.lv>=7?2:1;obj.attack.magical=contract.lv>=7;obj.level=contract.lv;obj.skills=['attack','dash','dodge','disengage',...(arr(r.movement).includes('飞行')?['c8_flyup','c8_flydown']:[])];}for(const rid of riderActorIds){const e=out.find(x=>x.actor.id===rid);if(e){e.actor.p8MountId=id;e.actor.p8MountControl=mountControl;obj.position=e.actor.position??0;}}
  out.push({actor:obj,participant:{id,root:'P8生灵伙伴',name:r.id,signature:signature(r,seated),mounted:seated,resources:{},importedConditions:[]},unported:[]});used.add(id);if(r.sourceId)knownSources.add(r.sourceId);
 }
 return out;
}
function preparePicked(s,all,picked,options={}){
 const out=picked.map(x=>({...x,actor:{...x.actor}})), wanted=new Set(out.map(x=>x.actor.id)), byKey=new Map(all.map(x=>[riderKey(x),x])), rows=raw(s).rows;
 for(const r of rows){
  const known=riderKeys(r), involved=wanted.has(actorId(r.id))||known.some(k=>wanted.has(byKey.get(k)?.actor.id));
  if(!involved||!known.length)continue;
  const keys=known;for(const k of keys){const e=byKey.get(k);if(!e)throw Error('有骑手不在当前参战队伍，请先下鞍。');if(!wanted.has(e.actor.id)){out.push({...e,actor:{...e.actor}});wanted.add(e.actor.id);}}
  for(const k of keys){const actual=checkSeat(s,r,k),q=actual.ok&&options.environment?checkSeat(s,r,k,{terrain:options.environment}):actual;if(!q.ok)throw Error(q.reason||'骑乘状态已变化，请下鞍核对。');}
  const id=actorId(r.id),m=all.find(x=>x.actor.id===id);
  if(!m)throw Error('坐骑没有可核实的参战档案，请确认数值或先下鞍。');
  if(!wanted.has(id)){out.push({...m,actor:{...m.actor}});wanted.add(id);}
 }
 for(const e of all){const r=rows.find(q=>q.id===e.actor.p8CreatureId),k=r&&bj45ScoutOwner(s,r);if(k&&wanted.has(byKey.get(k)?.actor.id)&&!wanted.has(e.actor.id)){out.push({...e,actor:{...e.actor}});wanted.add(e.actor.id);}} const filtered=out.filter(x=>x.participant?.root!=='P8生灵伙伴'||x.actor.p8Primary||arr(x.actor.p8RiderIds).some(id=>wanted.has(id)));
 const ids=new Set(filtered.map(x=>x.actor.id));
 for(const e of filtered){const a=e.actor;
  if(a.p8MountId&&!ids.has(a.p8MountId)){delete a.p8MountId;delete a.p8MountControl;}
  if(a.p8CreatureId)a.p8RiderIds=arr(a.p8RiderIds).filter(id=>ids.has(id));
  if(a.p8CreatureId&&a.p8Allowed)a.p8Allowed=Object.fromEntries(Object.entries(a.p8Allowed).filter(([id])=>ids.has(id)));
 }
 return filtered;
}
function validateStart(s,picked,options={}){
 const ids=new Set(picked.filter(x=>x.participant?.root==='P8生灵伙伴').map(x=>x.actor.id));
 for(const enemy of arr(options.enemies)){
  if(ids.has(enemy.id)||ids.has(enemy.sourceId)||Object.keys(enemy).some(k=>k.startsWith('p8'))||[enemy.id,enemy.sourceId].some(x=>typeof x==='string'&&x.startsWith('p8-creature:')))throw Error('生灵伙伴已有独立参战记录，请勿再添加为临时单位。');
 }
 const env=String(options.environment??'');
 if(/狭窄|窄洞|绞盘|垂直井|tight passage/iu.test(env)&&picked.some(x=>x.actor.p8MountId&&ids.has(x.actor.p8MountId)))throw Error('当前地形过于狭窄，无法骑乘开战，请先下鞍。');
}
function normalizeMountFields(input){
 const out={};
 if(typeof input.p8CreatureId==='string'&&input.id===actorId(input.p8CreatureId)&&input.side==='party'){
  Object.assign(out,{p8CreatureId:input.p8CreatureId,p8IsMount:input.p8IsMount===true,p8MountControl:input.p8MountControl==='independent'?'independent':'controlled',p8Movements:arr(input.p8Movements).filter(x=>['陆行','飞行','水行','攀爬','掘洞'].includes(x)),p8RiderIds:[...new Set(arr(input.p8RiderIds).filter(x=>typeof x==='string'))],p8Allowed:Object.fromEntries(Object.entries(input.p8Allowed??{}).filter(([id,v])=>typeof id==='string'&&typeof v?.key==='string'&&Number.isFinite(v.load)&&v.load>0)),p8Capacity:int(input.p8Capacity,1,20)?input.p8Capacity:0,p8MaxLoad:Number.isFinite(input.p8MaxLoad)&&input.p8MaxLoad>0?input.p8MaxLoad:0,p8TrainedCharge:input.p8TrainedCharge===true,p8Primary:input.p8Primary===true});
 }else if(input.side==='party'&&typeof input.p8MountId==='string'&&input.p8MountId.startsWith('p8-creature:'))out.p8MountId=input.p8MountId;
 return out;
}
function findActor(s,id){return arr(s?.actors).find(x=>x.id===id)||null;}
const mounted=(s,a)=>a?.p8MountId?findActor(s,a.p8MountId):null;
const driver=m=>arr(m?.p8RiderIds)[0]??null;
const controlled=m=>m?.p8MountControl==='controlled'&&!!driver(m);
const canAct=a=>a?.status==='standing'&&!arr(a.effects).some(e=>['prone','stunned','paralyzed','incapacitated','sleep','restrained','grappled','commanded','wild_nameless'].includes(e.kind));
const noFlight=s=>/禁飞|飞行禁止|狭窄|窄洞|绞盘|垂直井|洞窟|地下|幽暗|no flight|tight passage|underdark|cavern/iu.test(String(s?.environment??''));
function terrainSpeed(s,m){if(!canAct(m))return 0;const ms=arr(m.p8Movements),wet=/水下|水中|海中|游泳|underwater/iu.test(String(s?.environment??''));
 if(ms.includes('水行')&&wet)return m.speed;
 if((m.abAltitude||0)>0&&ms.includes('飞行'))return m.speed;
 if(ms.includes('陆行')||ms.includes('攀爬'))return m.speed;
 if(ms.includes('飞行')&&!noFlight(s))return m.speed; // only for ascent; horizontal ground travel gated below
 return 0;
}
function sameSeat(s,a,b){if(!a||!b)return false;const aid=a.p8MountId??(arr(a.p8RiderIds).length?a.id:null),bid=b.p8MountId??(arr(b.p8RiderIds).length?b.id:null);return !!aid&&aid===bid;}
function initMountedPositions(s,preferRider=false){
 if(!s||!Array.isArray(s.actors))return;
 for(const m of s.actors){
  if(!m.p8CreatureId&&!(m.c69pLevel>=7)&&!(m.c76NatDrake>=7))continue;
  m.p8RiderIds=arr(m.p8RiderIds).filter(id=>{const r=findActor(s,id);return !!r&&r.side===m.side&&r.p8MountId===m.id&&own(m.p8Allowed,id);});
  if(preferRider&&driver(m)){const r=findActor(s,driver(m));if(r)copyPosition(m,r);}
  if(controlled(m)&&m.economy)m.economy={action:0,bonus:0,reaction:0,move:0};
  for(const rid of m.p8RiderIds){const r=findActor(s,rid);r.p8MountId=m.id;r.p8MountControl=m.p8MountControl;copyPosition(r,m);}
 }
 for(const a of s.actors)if(a.p8MountId&&!arr(mounted(s,a)?.p8RiderIds).includes(a.id))delete a.p8MountId;
}
function placementMap(s,g){
 const p={...g?.placements};
 for(const m of s.actors){if(!arr(m.p8RiderIds).length)continue;const first=p[driver(m)]??p[m.id];if(first)p[m.id]=first;for(const id of m.p8RiderIds)delete p[id];}
 return p;
}
function initiative(s,init){
 for(const m of s.actors.filter(controlled)){
  const mi=init.findIndex(x=>x.id===m.id),ri=init.findIndex(x=>x.id===driver(m));if(mi<0||ri<0)continue;
  const entry=init.splice(mi,1)[0],d=init.find(x=>x.id===driver(m));entry.value=d.value;entry.mod=d.mod;init.splice(init.indexOf(d)+1,0,entry);
 }
}
function mountRemaining(s,m){const mod=arr(m.effects).reduce((n,e)=>n+(e.kind==='speed_bonus'?e.amount??0:0),0),base=Math.max(0,terrainSpeed(s,m)+mod);return Math.max(0,base+(m.p8MovementRound===s.round?(m.p8DashAdded??0)-(m.p8MovementSpent??0):0));}
function useMountMovement(s,m,n){if(m.p8MovementRound!==s.round){m.p8MovementRound=s.round;m.p8MovementSpent=0;m.p8DashAdded=0;}m.p8MovementSpent+=Math.max(0,n??0);}
function effectiveMountSpeed(s,a,baseSpeed){
 const m=mounted(s,a);if(!m)return baseSpeed;
 if(!controlled(m)||driver(m)!==a.id||!canAct(a))return 0;
 return mountRemaining(s,m);
}
function samePosition(a,b){return !!a&&!!b&&a.position===b.position&&(!a.cell&&!b.cell||a.cell?.x===b.cell?.x&&a.cell?.y===b.cell?.y)&&(a.abAltitude||0)===(b.abAltitude||0);}
function copyPosition(to,from){if(from.cell)to.cell={...from.cell};to.position=from.position;to.abAltitude=from.abAltitude||0;}
function syncMountPosition(s,a,helpers=null,forced=false,spent=null){
 if(!a)return;
 if((a.p8CreatureId||a.c69pLevel>=7||a.c76NatDrake>=7)&&arr(a.p8RiderIds).length){for(const id of a.p8RiderIds){const r=findActor(s,id);if(r?.p8MountId===a.id)copyPosition(r,a);}return;}
 const m=mounted(s,a);if(!m)return;
 if(forced||!controlled(m)||driver(m)!==a.id){detach(s,m,a,helpers,'被移离鞍座',true);return;}
 const distance=Number.isFinite(spent)?spent:(a.cell&&m.cell?5*Math.max(Math.abs(a.cell.x-m.cell.x),Math.abs(a.cell.y-m.cell.y)):Math.abs(a.position-m.position));useMountMovement(s,m,distance);copyPosition(m,a);for(const id of m.p8RiderIds){const r=findActor(s,id);if(r&&r.id!==a.id)copyPosition(r,m);}
 if(a.p8ChargePending&&Math.max(Math.abs(a.position-a.p8ChargePending.position),a.cell&&a.p8ChargePending.cell?5*Math.max(Math.abs(a.cell.x-a.p8ChargePending.cell.x),Math.abs(a.cell.y-a.p8ChargePending.cell.y)):0)>=10){if(m.p8TrainedCharge&&helpers?.addEffect)helpers.addEffect(a,'attack_bonus',1,m,null,a,{amount:2});delete a.p8ChargePending;}
}
function safeAdjacent(s,a,origin,helpers){if(!s.grid)return null;for(const [dx,dy]of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const p={x:origin.x+dx,y:origin.y+dy};if(p.x>=0&&p.y>=0&&p.x<s.grid.width&&p.y<s.grid.height&&!(helpers?.blocked?.(s,p,a.id)))return p;}return null;}
const fallDice=alt=>Math.min(20,Math.floor(alt/10))+'d6';
function detach(s,m,r,helpers,reason='',keepPosition=false){
 if(!r||r.p8MountId!==m.id)return;
 m.p8RiderIds=arr(m.p8RiderIds).filter(x=>x!==r.id);delete r.p8MountId;delete r.p8MountControl;delete r.p8ChargePending;
 const alt=r.abAltitude||0;r.abAltitude=0;
 if(!keepPosition&&r.cell){const p=safeAdjacent(s,r,m.cell??r.cell,helpers);if(p){r.cell=p;r.position=p.x*5;}}
 if(reason)helpers?.say?.(s,r.name+'因'+reason+'离开'+m.name+'鞍座');
 if(alt>=10&&helpers?.roll&&helpers?.damage){const dmg=helpers.roll(s,fallDice(alt),'坠落伤害');helpers.say?.(s,r.name+'从'+alt+'尺坠落，承受'+dmg+'点钝击伤害');helpers.damage(s,r,dmg,'bludgeoning');}
 if(reason&&r.status==='standing'&&helpers?.save&&!helpers.save(s,r,'dex',10)&&helpers.addEffect){helpers.addEffect(r,'prone',1,m,null,r);helpers.say?.(s,r.name+'落地不稳');}
}
function unseatRiders(s,m,helpers,reason='坐骑倒地或失能'){
 if(!m||!arr(m.p8RiderIds).length)return;
 const ids=[...m.p8RiderIds],alt=m.abAltitude||0;m.abAltitude=0;
 for(const id of ids){const r=findActor(s,id);detach(s,m,r,helpers,reason);}
 m.p8RiderIds=[];
 if(alt>=10&&!['dead','retreated'].includes(m.status)&&helpers?.roll&&helpers?.damage){const dmg=helpers.roll(s,fallDice(alt),'坐骑坠落伤害');helpers.damage(s,m,dmg,'bludgeoning');}
}
function reconcileMounts(before,s,helpers){
 for(const m of s.actors.filter(a=>(a.p8CreatureId||a.c69pLevel>=7||a.c76NatDrake>=7)&&arr(a.p8RiderIds).length)){
  if(m.p8SafeRetreat&&m.status==='retreated')continue;
  if(!canAct(m)){unseatRiders(s,m,helpers,'坐骑失能或倒地');continue;}
  const oldM=findActor(before,m.id);if((oldM?.abAltitude||0)>0&&!m.abAltitude&&m.p8RiderIds.some(id=>(findActor(s,id)?.abAltitude||0)>0)){unseatRiders(s,m,helpers,'坐骑突然坠落');continue;}
  for(const id of [...m.p8RiderIds]){
   const r=findActor(s,id),oldR=findActor(before,id);if(!r||r.p8MountId!==m.id){m.p8RiderIds=m.p8RiderIds.filter(x=>x!==id);continue;}
   if(r.status!=='standing'||r.axSize!=null&&m.axSize!=null&&((m.c69pLevel>=7||m.c76NatDrake>=7)? r.axSize>2||r.axSize>m.axSize:r.axSize>=m.axSize)||arr(r.effects).some(e=>['prone','stunned','paralyzed','incapacitated','sleep'].includes(e.kind))){detach(s,m,r,helpers,'骑手失能或倒地');continue;}
   if(!samePosition(r,m)){if(oldM&&!samePosition(m,oldM)&&oldR&&samePosition(r,oldR))copyPosition(r,m);else detach(s,m,r,helpers,'被移离鞍座',true);}
  }
 }
}
function groupMoveEffects(s,a,before,h){
 const m=mounted(s,a)??((a.p8CreatureId||a.c69pLevel>=7||a.c76NatDrake>=7)&&arr(a.p8RiderIds).length?a:null);if(!m||!a.cell)return;
 const peers=[m,...m.p8RiderIds.map(id=>findActor(s,id))].filter(t=>t&&t.id!==a.id);
 for(const t of peers){if(!samePosition(a,t)||t.status==='dead'||t.status==='retreated')continue;h.zoneMoved?.(s,t,before);for(const z of arr(s.grid?.hazards).filter(q=>q.x===t.cell?.x&&q.y===t.cell?.y&&(!q.groundOnly||!t.abAltitude))){h.say?.(s,t.name+'进入'+z.label);if(z.damage&&!h.wildHazard?.(s,t,z))h.damage?.(s,t,z.damage,z.damageType);}}
 if(!canAct(m))unseatRiders(s,m,h,'坐骑受地形伤害失能');else for(const id of [...m.p8RiderIds]){const r=findActor(s,id);if(r&&!canAct(r))detach(s,m,r,h,'骑手受地形伤害失能');}
}
function canBoard(s,a,m,helpers){
 if(!m?.p8IsMount||!canAct(m)||m.side!==a.side||m.id===a.id||!own(m.p8Allowed,a.id)||arr(m.p8RiderIds).includes(a.id)||m.p8RiderIds.length>=m.p8Capacity)return false;
 if(m.axSize!=null&&a.axSize!=null&&((m.c69pLevel>=7||m.c76NatDrake>=7)?a.axSize>2||a.axSize>m.axSize:m.axSize<=a.axSize))return false;
 if((m.abAltitude||0)!==(a.abAltitude||0)||helpers?.dist&&helpers.dist(a,m)>5)return false;
 if(m.abAltitude>0||/狭窄|窄洞|垂直井|tight passage/iu.test(String(s.environment??'')))return false;
 return arr(m.p8RiderIds).reduce((n,id)=>n+(m.p8Allowed[id]?.load??Infinity),m.p8Allowed[a.id].load)<=m.p8MaxLoad;
}
function turnStart(s,a){
 delete a.p8ChargePending;
 if(controlledTurn(s,a)){a.economy={action:0,bonus:0,reaction:0,move:0};return;}
 if(a.p8MountId){a.p8FootBudget=Math.max(0,a.speed);if(driver(mounted(s,a))!==a.id||!controlled(mounted(s,a)))a.economy.move=0;}
}
function controlledTurn(s,a){return controlled(a)||a?.p8CreatureId&&!a.p8Primary&&!arr(a.p8RiderIds).length;}
function allowCommand(s,a,c){if(controlledTurn(s,a)&&['skill','move','ruling'].includes(c.type))throw Error('受控坐骑随骑手行动，不能获得独立攻击、自由行动或第二份移动。');if(a?.p8MountId&&c.type==='skill'&&c.skill==='dash')throw Error('骑乘时请使用坐骑冲锋／疾走。');}
function movementCarrier(s,a){const m=mounted(s,a);return m&&controlled(m)&&driver(m)===a.id?m:a;}
function canMove(s,a){const m=mounted(s,a);if(controlledTurn(s,a))return false;const mover=m??(a?.p8CreatureId?a:null);if(mover&&arr(mover.p8Movements).includes('飞行')&&!arr(mover.p8Movements).includes('陆行')&&!arr(mover.p8Movements).includes('攀爬')&&!arr(mover.p8Movements).includes('水行')&&!mover.abAltitude)return false;if(!m)return true;return controlled(m)&&driver(m)===a.id&&canAct(a)&&canAct(m);}
function mountRows(s,a,h={}){
 const out=[];if(!a||!canAct(a)||controlledTurn(s,a))return out;const avail=h.available?h.available(s,a):true, m=mounted(s,a), base=Math.max(5,Math.ceil((a.speed||0)/2)), foot=a.p8FootBudget??a.speed??0;
 if(a.p8CreatureId&&arr(a.p8Movements).includes('飞行')){const air=(a.abAltitude||0)>0;out.push({id:'p8_mount_fly',label:air?'降落（回到地面）':'升空（升至20尺）',kind:'movement',targets:[a.id],minTargets:0,maxTargets:1,reason:!avail?'当前不能行动':!air&&noFlight(s)?'当前空间禁止升空':a.economy.move<20?'移动力不足（需20尺）':''});}
 if(m){
  const landing=a.cell?safeAdjacent(s,a,m.cell??a.cell,h):true;
  out.push({id:'p8_dismount',label:'下鞍（离开'+m.name+'）',kind:'movement',targets:[a.id],minTargets:0,maxTargets:1,reason:!avail?'当前不能行动':!landing?'附近没有落脚空间':((driver(m)===a.id&&controlled(m)?a.economy.move:foot)<(m.c69pLevel>=7?5:base)?'移动力不足':'')});
  if(controlled(m)&&driver(m)===a.id){
   const commanded=m.p8CommandRound===s.round,blocked=!avail||!canAct(m)||commanded||a.economy.bonus<=0;
   out.push({id:'p8_mount_charge',label:m.p8TrainedCharge?'骑乘冲锋（训练：移动10尺后命中+2）':'坐骑疾走',kind:'bonus',targets:[a.id],minTargets:0,maxTargets:1,reason:blocked?'坐骑行动或附赠动作不足':terrainSpeed(s,m)<=0?'无可用移动方式':''});
   out.push({id:'p8_mount_disengage',label:'坐骑撤离（免借机攻击）',kind:'bonus',targets:[a.id],minTargets:0,maxTargets:1,reason:blocked?'坐骑行动或附赠动作不足':''});
   if(arr(m.p8Movements).includes('飞行')){const air=(m.abAltitude||0)>0;out.push({id:'p8_mount_fly',label:air?'坐骑降落（回到地面）':'坐骑升空（升至20尺）',kind:'movement',targets:[a.id],minTargets:0,maxTargets:1,reason:!avail||!canAct(m)?'当前不能行动':!air&&noFlight(s)?'当前空间禁止升空':air&&a.cell&&h.blocked?.(s,a.cell,a.id,true)?'下方未有安全落点':a.economy.move<20?'移动力不足（需20尺）':''});}
  }
 }else{
  const near=s.actors.filter(m=>canBoard(s,a,m,h));if(near.length)out.push({id:'p8_mount',label:'上鞍（骑乘坐骑）',kind:'movement',targets:near.filter(m=>a.economy.move>=(m.c69pLevel>=7?5:base)).map(m=>m.id),minTargets:1,maxTargets:1,reason:!avail?'当前不能行动':!near.some(m=>a.economy.move>=(m.c69pLevel>=7?5:base))?'移动力不足':''});
 }
 return out;
}
function handleMountSkill(s,a,c,id,h){
 if(!['p8_dismount','p8_mount','p8_mount_charge','p8_mount_disengage','p8_mount_fly'].includes(id))return false;
 const row=mountRows(s,a,h).find(x=>x.id===id), targets=arr(c.targets);
 if(!row||row.reason||targets.length<row.minTargets||targets.length>row.maxTargets||targets.some(t=>!row.targets.includes(t)))throw Error(row?.reason||'没有合法骑乘行动或目标');
 const cost=Math.max(5,Math.ceil((a.speed||0)/2)), m=mounted(s,a);
 if(id==='p8_dismount'){const isDriver=controlled(m)&&driver(m)===a.id;const fee=m.c69pLevel>=7?5:cost,remaining=isDriver?Math.min((a.speed||0)-fee,a.economy.move-fee):Math.max(0,(a.p8FootBudget??a.speed??0)-fee);detach(s,m,a,h);a.economy.move=Math.max(0,remaining);delete a.p8FootBudget;h.say(s,a.name+'从'+m.name+'鞍上跃下');return true;}
 if(id==='p8_mount'){const q=findActor(s,targets[0]), left=Math.max(0,a.economy.move-(q.c69pLevel>=7?5:cost));q.p8RiderIds=[...arr(q.p8RiderIds),a.id];if(controlled(q))q.economy={action:0,bonus:0,reaction:0,move:0};a.p8MountId=q.id;a.p8MountControl=q.p8MountControl;copyPosition(a,q);a.p8FootBudget=q.c69pLevel>=7?left:0;a.economy.move=controlled(q)&&driver(q)===a.id?Math.min(left,mountRemaining(s,q)):0;h.say(s,a.name+'翻身上鞍，骑乘'+q.name);return true;}
 if(id==='p8_mount_charge'||id==='p8_mount_disengage'){h.spend(s,a,'bonus');m.p8CommandRound=s.round;
  if(id==='p8_mount_charge'){const add=terrainSpeed(s,m);useMountMovement(s,m,0);m.p8DashAdded=(m.p8DashAdded??0)+add;a.economy.move+=add;if(m.p8TrainedCharge)a.p8ChargePending={position:a.position,cell:a.cell?{...a.cell}:null};h.say(s,m.name+'疾走，移动+'+add+'尺');}
  else{for(const t of [m,...arr(m.p8RiderIds).map(i=>findActor(s,i)).filter(Boolean)])h.addEffect(t,'disengage',1,m,null,a);h.say(s,m.name+'灵巧撤离，本回合骑乘单位不触发借机攻击');}return true;
 }
 if(id==='p8_mount_fly'){const target=m??a,next=(target.abAltitude||0)>0?0:20;
  if(next===0&&target.cell&&s.grid){const old=target.abAltitude;target.abAltitude=0;const blocked=h.blocked?.(s,target.cell,target.id);target.abAltitude=old;if(blocked)throw Error('下方未有安全落点');}
  a.economy.move-=20;if(m&&controlled(m))useMountMovement(s,m,20);target.abAltitude=next;syncMountPosition(s,target,h);h.say(s,target.name+(next?'升空至20尺':'降落地面'));return true;
 }
 return false;
}
function retreatMounted(s,a,h){const m=mounted(s,a);if(!m||!controlled(m)||driver(m)!==a.id||!canAct(m))return false;m.p8SafeRetreat=true;for(const id of [m.id,...m.p8RiderIds]){const r=findActor(s,id);if(r?.status==='standing'){r.p8SafeRetreat=true;h.setStatus(s,r,'retreated');}}h.say(s,a.name+'与'+m.name+'共同撤离战斗');return true;}
function autoMountTurn(s,a){return controlledTurn(s,a)?{id:'auto:'+s.seq,seq:s.seq,actor:a.id,type:'end',controlSource:'auto',reason:'受控坐骑与骑手协同行动'}:null;}

function settle(s,env,{strict=true,reward=true,prior=s}={}){
 const snap=env?.snapshot;
 if(!reward||snap?.status!=='finished'||typeof snap.id!=='string'||!snap.id||own(prior?.回合结算?.已结算,'local-'+snap.id))return s;
 const hasP8=arr(env.participants).some(p=>p?.root==='P8生灵伙伴');if(!hasP8)return s;
 const P=core(), store=raw(s,strict), rows=arr(store.rows).map(r=>root.BG3EastZHP8?.view?.(s,r)??r);if(!P?.write||!rows.length){if(strict)throw Error('生灵伙伴档案暂不可用，未写入战斗结算。');return s;}
 let changed=false;const update=new Map();
 for(const p of arr(env.participants)){
  if(p?.root!=='P8生灵伙伴'||update.has(p.name))continue;
  const r=rows.find(x=>x.id===p.name), a=arr(snap.actors).find(x=>x.id===p.id);
  const allowFallback=p.mounted===true;
  const h=vitals(r,allowFallback);
  if(!r||!ordinary(r)||!h||p.id!==actorId(r.id)||signature(r,allowFallback)!==p.signature||!a||a.maxHp!==h.maxHp||!int(a.hp,0,h.maxHp)||!int(a.tempHp,0,9999)||!['standing','down','stable','dead','retreated'].includes(a.status)){
   if(strict)throw Error('生灵伙伴的参战档案发生变化，请核对后结束战斗。');
   continue;
  }
  if(h.lastBattleId===snap.id)continue;
  const status=a.status==='retreated'?(a.hp>0?'standing':'down'):a.status;
  if((a.hp>0)!==(status==='standing')){if(strict)throw Error('生灵伙伴战后生命状态不一致。');continue;}
  const unable=a.hp===0||a.status==='dead'||['down','stable'].includes(a.status)||a.status==='retreated'&&!a.p8SafeRetreat;
  // Sync post-battle mounted state accurately (preserve if still mounted & standing, clear if unseated/unable)
  const participants=new Map(arr(env.participants).map(x=>[x.id,x]));const omitted=riderKeys(r).filter(k=>!arr(env.participants).some(x=>k==='player'?x.root==='主角':x.root==='同伴档案'&&k==='companion:'+x.name));
  const remainingRiders=unable?[]:[...new Set([...arr(a.p8RiderIds).filter(aid=>findActor(snap,aid)?.p8MountId===a.id&&['standing','retreated'].includes(findActor(snap,aid)?.status)).map(aid=>{const q=participants.get(aid);return q?.root==='主角'?'player':q?.root==='同伴档案'?'companion:'+q.name:null;}).filter(Boolean),...omitted])];
  const next={
   ...r,
   health:{...h,hp:a.hp,maxHp:a.maxHp,tempHp:a.tempHp,status,lastBattleId:snap.id},
   ...(p.mounted||a.p8IsMount||unable?{riderId:remainingRiders[0]||'',riderIds:remainingRiders}:{}),
   ...(a.hp===0?{primary:false}:{}),...(r.c57&&a.hp===0?{assignment:'放归',permission:false,saddled:false,gear:null,health:{...h,hp:0,maxHp:a.maxHp,tempHp:0,status:'dead',lastBattleId:snap.id}}:{})
  };
  if(p.mounted||a.p8IsMount||unable){next.riderOverrides=Object.fromEntries(Object.entries(r.riderOverrides??{}).filter(([key])=>remainingRiders.includes(key)));if((r.riderId??'')!==(next.riderId??'')||!next.riderId){delete next.riderLoad;delete next.riderSize;}}
  update.set(r.id,next);changed=true;
 }
 const settled=changed?P.write(s,{...store,revision:store.revision+1,rows:rows.map(r=>update.get(r.id)??r)}):s;return P.c57ExpireSteeds?.(settled)??settled;
}

function rest(before,after,kind){
 if(!['long','short'].includes(kind)||before?.当前遭遇?.战斗中||after?.当前遭遇?.战斗中)return after;
 const bs=before?.世界与场景??{}, as=after?.世界与场景??{};
 const long=kind==='long';
 if(long?!(int(bs.经过天数,0,999999)&&int(as.经过天数,0,999999)&&as.经过天数>bs.经过天数):!(bs.经过天数===as.经过天数&&int(bs.短休剩余,1,100)&&as.短休剩余===bs.短休剩余-1))return after;
 const rid=long?'long:'+bs.经过天数+':'+as.经过天数:'short:'+bs.经过天数+':'+bs.短休剩余+':'+as.短休剩余;
 const P=core(), store=raw(after), rows=arr(store.rows);if(!P?.write||!rows.length)return after;
 const old=new Map(arr(raw(before).rows).map(r=>[r.id,r]));
 let changed=false;
 const next=rows.map(r=>{
  const original=r;r=root.BG3EastZHP8?.view?.(after,r)??r;const contract=root.BG3EastZHP8?.link?.(after,r);const h=vitals(r,!!r.health), b=old.get(r.id);
  // Only actually travelling companions rest with the party. No automatic resurrection or remote heals.
  if(!h||!b||!ordinary(r)||!present(before,b)||!present(after,r)||h.lastRestId===rid||h.status==='dead'||(h.hp===0&&h.status!=='stable'))return r;
  const hp=long?h.maxHp:contract?h.hp:Math.min(h.maxHp,h.hp+(r.combat?.shortHeal??Math.max(1,Math.ceil(h.maxHp*.5)))), tempHp=long?0:h.tempHp, status=hp>0?'standing':h.status,reset=long&&contract&&r.eastZHContract.dice!==contract.hd;
  if(hp===h.hp&&tempHp===h.tempHp&&status===h.status&&!reset&&JSON.stringify(original)===JSON.stringify(r))return r;
  changed=true;return {...r,...(reset?{eastZHContract:{...r.eastZHContract,dice:contract.hd}}:{}),health:{...h,hp,tempHp,status,lastRestId:rid}};
 });
 return changed?P.write(after,{...store,revision:store.revision+1,rows:next}):after;
}

const api=Object.freeze({
 legalCombat,vitals,eligible,eligibleMountInBattle,actorId,projectParty,preparePicked,validateStart,normalizeMountFields,
 initMountedPositions,placementMap,initiative,sameSeat,effectiveMountSpeed,syncMountPosition,unseatRiders,reconcileMounts,groupMoveEffects,turnStart,controlledTurn,allowCommand,movementCarrier,canMove,mountRows,handleMountSkill,retreatMounted,autoMountTurn,
 settle,rest
});
if(typeof module==='object'&&module.exports)module.exports=api;else root.BG3P8Combat=api;
})(globalThis);
