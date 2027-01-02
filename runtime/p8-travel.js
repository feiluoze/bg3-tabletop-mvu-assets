/* P8 travel · actual individual / party / native location, automatic body and load, single clock.
 * Eligibility is derived, never creates ownership, inventory or ledger entries. */
;(function(root){'use strict';
const A=x=>Array.isArray(x)?x:[], O=x=>!!x&&typeof x==='object'&&!Array.isArray(x), txt=x=>typeof x==='string'?x.trim():'', fold=x=>txt(x).normalize('NFKC').toLowerCase(), same=(a,b)=>!!fold(a)&&fold(a)===fold(b), copy=x=>JSON.parse(JSON.stringify(x)), goodNum=x=>Number.isFinite(x)&&x>=0;
const sizeNames=Object.freeze({'tiny':0,'微型':0,'超小型':0,'small':1,'小型':1,'medium':2,'中型':2,'large':3,'大型':3,'huge':4,'巨型':4,'gargantuan':5,'超巨型':5,'超大型':5});
const sizeOf=v=>sizeNames[fold(v).replace(/^size-/,'')]??-1;
const movementMap=Object.freeze({'陆行':'land','land':'land','walk':'land','步行':'land','徒步':'land','陆路':'land','水行':'water','water':'water','swim':'water','游泳':'water','水路':'water','渡水':'water','潜水':'water','飞行':'flight','flight':'flight','fly':'flight','air':'flight','空路':'flight','攀爬':'climb','climb':'climb','掘洞':'burrow','burrow':'burrow'});
const defaults=r=>root.BG3P8Companions?.speciesDefaults?.(r?.speciesId)??{};
const pick=(r,k)=>r?.[k]===undefined?defaults(r)[k]:r[k];
const moves=r=>new Set(A(pick(r,'movement')).map(x=>movementMap[fold(x)]).filter(Boolean));
const capacity=r=>Number.isSafeInteger(pick(r,'capacity'))?pick(r,'capacity'):0;
const maxLoad=r=>Number.isFinite(pick(r,'maxLoad'))?pick(r,'maxLoad'):0;
const unavailable=/死亡|阵亡|死去|已死|失能|无法行动|濒死|昏迷|倒地|瘫痪|disabled|dead|down|stable|retreated|unconscious|incapacitated|paralysed|paralyzed/iu;
const hasZeroHp=h=>[h?.current,h?.hp,h?.当前,h?.生命值?.当前,h?.hp?.current].some(x=>typeof x==='number'&&x<=0);
function able(a){const health=a?.health??a?.生命值;
 return !!a&&!(health===0||hasZeroHp(health)||unavailable.test(typeof health==='string'?health:txt(health?.status??health?.状态))||unavailable.test(txt(a.状态))||A(a.状况).some(x=>unavailable.test(txt(x?.名称??x?.name??x))));}
function minute(state){const w=state?.世界与场景??{},d=Number(w.经过天数),hm=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(w.具体时间?.钟点??'');
 if(Number.isSafeInteger(d)&&d>0&&hm)return (d-1)*1440+Number(hm[1])*60+Number(hm[2]);
 const p=root.BG3P7Travel?.minutesOf?.(w);if(Number.isSafeInteger(p)&&p>=0)return p;
 const h=root.BG3UnifiedGameTime?.clock?.(state);return goodNum(h)?Math.floor(h*60):null;}
function where(state){const w=state?.世界与场景??{},native=root.BG3P7Bridge?.actual?.(state);let id=txt(native?.placeId);
 if(!id){const n=root.BG3P7Travel?.where?.(state);if(n&&!n.regionOnly)id=txt(n.id);}
 return {region:txt(w.当前区域),place:txt(w.当前地点),placeId:id};}
function sameLocation(a,b){if(!O(a)||!O(b))return false;
 if(a.placeId&&b.placeId)return same(a.placeId,b.placeId);
 return same(a.region,b.region)&&same(a.place,b.place);}
function isPresent(state,row){return (root.BG3P9Beasts?.availableForPersonal?.(row)??true)&&row?.assignment==='随行'&&sameLocation(row.location,where(state));}
function rows(state){try{return A(root.BG3P8Companions?.read?.(state)?.rows);}catch{return [];}}
function actorId(v){const s=txt(v);return s==='主角'?'player':s;}
function ridersOf(r){return [...new Set([...(r?.riderId?[actorId(r.riderId)]:[]),...A(r?.riderIds).map(actorId)].filter(Boolean))];}
function party(state){const refs=new Set(rows(state).filter(x=>x.reference===true&&['营地','职业','临时友方'].includes(x.source)).map(x=>x.nativeRef).filter(Boolean));
 return [{id:'player',actor:state?.主角},...Object.entries(state?.同伴档案??{}).filter(([k,a])=>a?.位置==='在队'&&!refs.has(k)&&!refs.has(a.同伴ID)).map(([id,actor])=>({id:'companion:'+id,actor}))].filter(x=>O(x.actor));}
function actor(state,id){return party(state).find(x=>x.id===actorId(id))?.actor;}
function body(state,id){try{return root.BG3Body?.current?.(actor(state,id),state,id);}catch{return null;}}
function override(row,id){const k=actorId(id);const e=row?.riderOverrides?.[k];
 if(O(e))return e;
 // Old records contain a single override, which belonged to the first rider only; never share it.
 const first=ridersOf(row)[0];
 return first===k?{loadKg:row.riderLoad,riderSize:row.riderSize}:{};}
function bodySize(state,id,row,opts={}){
 const a=actor(state,id);if(!a)return -1;
 const b=body(state,id);const direct=A(b?.traits).map(sizeOf).find(x=>x>=0);if(direct!==undefined)return direct;
 // Active temporary shape always wins; unknown body in transformation is not a human default.
 const native=root.BG3Body?.activeNativeShape?.(a,state,id);
 if(b?.source||b?.form==='current'||b?.known===false&&native)return -1;
 const nativeSize=sizeOf(a.体型??a.bodySize);if(nativeSize>=0)return nativeSize;
 const race=fold(a.种族).split(/[（(]/u)[0].trim();
 if(['人类','human','精灵','elf','半精灵','half-elf','卓尔','drow','矮人','dwarf','龙裔','dragonborn','提夫林','tiefling','半兽人','half-orc','吉斯洋基','githyanki','歌利亚','goliath','阿斯莫','aasimar','木精灵','高等精灵','盾矮人','金矮人','灰矮人','兽人','orc','蕈人','寇涛鱼人'].includes(race))return 2;
 if(['半身人','halfling','侏儒','gnome','地底侏儒','deep gnome','狗头人','kobold','哥布林','goblin'].includes(race))return 1;
 const explicit=sizeOf(opts.riderSize??override(row,id).riderSize);if(explicit>=0)return explicit;
 // Ordinary custom characters still have an actual starting height rather than forcing a kg form.
 const h=b?.standingCm;
 if(Number.isFinite(h)&&h>0)return h<45?0:h<125?1:h<310?2:h<600?3:h<1200?4:5;
 return -1;
}
function itemWeightKg(item){
 if(!O(item))return null;
 const kg=item.weightKg??item.重量千克??item.重量公斤;if(Number.isFinite(kg)&&kg>=0)return kg;
 const raw=item.重量??item.weight;
 if(typeof raw==='string'){const q=/^([0-9]+(?:\.[0-9]+)?)\s*(?:kg|公斤|千克)$/iu.exec(raw.trim());if(q)return Number(q[1]);
 const lb=/^([0-9]+(?:\.[0-9]+)?)\s*(?:lb|lbs|磅)$/iu.exec(raw.trim());if(lb)return Number(lb[1])*0.45359237;}
 // The legacy numerical D&D weight has no unit label; treat it conservatively as kg, never silently half the known load.
 if(Number.isFinite(raw)&&raw>=0)return raw;return null;
}
function inventory(a){
 const list=[...A(a?.关键物品),...A(a?.背包),...Object.values(a?.穿戴??{}).filter(O)],seen=new Set();return list.filter(it=>{if(!O(it)||it.数量===0)return false;const id=txt(it.实例ID??it.instanceId);
 if(!id)return true;if(seen.has(id))return false;seen.add(id);return true;});}
function loadEstimate(state,id,row,opts={}){
 const a=actor(state,id),sz=bodySize(state,id,row,opts);if(!a||sz<0)return null;
 const b=body(state,id),base=[4,30,75,180,500,1500][sz];let mass=base;
 // Real body weight or dimensions can supersede broad race estimate. A live transform ignores stale humanoid body weight.
 const explicitBody=!b?.source&&b?.form!=='current'?(a.体重千克??a.体重公斤??a.weightKg):null;
 if(Number.isFinite(explicitBody)&&explicitBody>0)mass=explicitBody;
 else if(Number.isFinite(b?.standingCm)&&b.standingCm>0&&sz===2)mass=Math.max(40,Math.min(160,75*(b.standingCm/170)**2));
 const explicitCarryKg=a.当前负重千克??a.负重?.当前千克??a.装备负重千克??a.当前负重??a.负重?.当前??a.装备负重;
 let gear;
 if(Number.isFinite(explicitCarryKg)&&explicitCarryKg>=0)gear=explicitCarryKg;
 else{const all=inventory(a),known=all.map(item=>{let q=itemWeightKg(item);return q===null?null:q*(Number.isFinite(item.数量)&&item.数量>0?item.数量:1);});
  const kg=known.reduce((n,v)=>n+(v??0),0),unknown=known.filter(v=>v===null).length;
  gear=kg+(unknown?Math.min(40,Math.max(3,unknown*2)):0);
  // The default journey kit is an estimate, not an actual inventory write.
  if(!all.length)gear=20;
 }
 const estimated=mass+gear,old=override(row,id).loadKg,manual=opts.loadKg??old;
 // Explicit known heavier burden remains a lower bound. It cannot erase new armor or a larger current body.
 return Math.round(Math.max(estimated,Number.isFinite(manual)&&manual>0?manual:0)*100)/100;
}
function estimateRiderLoadKg(state,id,row,opts={}){return loadEstimate(state,actorId(id),row,opts);}
function saddleInstance(row){const g=row?.gear??{};return txt(g.saddleInstanceId??g.saddleId??(O(g.saddle)?g.saddle.instanceId??g.saddle.实例ID:undefined));}
function hasSaddleEvidence(state,row){
 const native=saddleInstance(row);
 if(native){if(rows(state).some(x=>x.id!==row.id&&!['放归','归还'].includes(x.assignment)&&saddleInstance(x)===native))return false;const items=party(state).flatMap(x=>inventory(x.actor));return items.some(it=>txt(it.实例ID??it.instanceId)===native&&/鞍|saddle/iu.test(txt(it.名称??it.name))&&!/鞍袋|鞍囊|saddlebag/iu.test(txt(it.名称??it.name)));}
 // Text gear names are only a narrative label, not proof of equipment. Explicit confirmed safe riding (including bareback) is allowed.
 return row?.saddled===true;
}
function selfDragonFlight(state){const q=state?.拓展?.神话道途?.v11??state?.拓展?.神话道途,p=q?.path_state?.true_dragon_incarnation;
 return q?.mythic?.enabled===true&&!q.mythic.frozen&&!q.mythic.legend_renounced&&q.mythic.path_id==='true_dragon_incarnation'&&p?.form==='dragon'&&able(state?.主角);}
function leaseActive(row,state,opts={}){
 if(!['租借','暂借'].includes(row?.ownership))return true;
 if(row.ownership==='暂借'&&!row.lease)return !!txt(row.agreement);
 if(!O(row.lease)||!Number.isSafeInteger(row.lease.startMinute)||!Number.isSafeInteger(row.lease.dueMinute)||row.lease.dueMinute<=row.lease.startMinute||!txt(row.lease.feeReceiptId))return false;
 const now=minute(state);if(now===null||now<row.lease.startMinute)return false;
 if(now<row.lease.dueMinute)return true;
 return !!opts.returnDestination&&sameLocation(opts.returnDestination,row.lease.returnLocation);
}
const denial=reason=>({ok:false,reason}), ok=Object.freeze({ok:true,reason:''});
const narrow=/狭窄|窄洞|绞盘|垂直井|vertical shaft|tight passage/u, noFlight=/飞行禁止|禁飞|no flight/u, underground=/洞窟|地下|幽暗|underdark|cavern/u, underWater=/水下|潜水|海底|海床|underwater|submerged/u;
function c53BloodDeep(a){
 const job=a?.职业等级?.血猎手;if(!(Number(job?.等级)>=3)||!/^渎魂圣约(?:[（(].*[）)])?$/.test(String(job.子职||''))||!a.已掌握法术与特性?.includes('渎魂宗主·深海意志'))return false;
 const rows=Array.isArray(a.状况)?a.状况:[],hands=['近战主手','近战副手','远程主手','远程副手'],rites=['烈焰血仪','冻结血仪','风暴血仪',...(job.等级>=14?['死亡血仪','神谕血仪','轰鸣血仪']:[])];
 return hands.some(k=>{const it=a.穿戴?.[k],id=it?.实例ID;if(!id)return false;return rows.some(q=>q.名称==='猩红仪式·物品·'+id&&rites.includes(String(q.说明).split('｜')[0])&&String(q.说明).endsWith('｜'+id)||q.名称==='猩红仪式·'+k&&rites.includes(String(q.说明).split('｜')[0])&&String(q.说明).endsWith('｜'+k+'·'+id)||q.名称==='猩红仪式'&&q.来源==='RC1猩红仪式:'+id&&rites.includes(q.说明)&&q.结束==='短休')});
}
function c57DeepBody(a){const j=a?.职业等级?.野蛮人;return Number(j?.等级)>=3&&/^深海道途(?:[（(].*[）)])?$/.test(String(j.子职||''))}
function breathesWater(state,id,opts={}){const z=actor(state,id);if(!able(z))return false;const w=state?.世界与场景??{},m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(w.具体时间?.钟点??''),day=w.经过天数,until=Number(A(z.状况).find(x=>x?.名称==='龟息功·至时'&&x.来源==='职业·RC1')?.说明),duration=Number(opts.travelMinutes??0);if((Number(z.职业等级?.侠客?.等级)>=2||Number(z.职业等级?.玉僧?.等级)>=2)&&m&&Number.isInteger(day)&&Number.isInteger(until)&&Number.isFinite(duration)&&duration>=0){const now=day*1440+Number(m[1])*60+Number(m[2]);if(until>now&&now+duration<=until)return true;}
 const a=actor(state,id),b=body(state,id);if(!able(a))return false;
 if(c53BloodDeep(a)||c57DeepBody(a)||c62BeastTravel(a)==='游泳')return true;const t=A(b?.traits).map(fold);if(t.some(x=>['amphibious','water-breathing','waterbreathing','aquatic-breathing'].includes(x)))return true;
 return A(a.状况).some(x=>/^(?:水下呼吸|水下呼吸术|water breathing)$/iu.test(txt(x?.名称??x?.name)));
}
function c60TravelAspect(a){const j=a?.职业等级?.野蛮人;if(!(Number(j?.等级)>=6)||!/^(?:兽心道途|荒蛮之心)(?:\s*[（(].*[）)])?$/.test(String(j?.子职||'')))return '';const r=(a.已掌握法术与特性||[]).filter(k=>/^兽之形貌·(枭|豹|鲑)$/.test(String(k)));return r.length===1?r[0].slice(-1):''}
function c62BeastTravel(a){const j=a?.职业等级?.野蛮人;if(!(Number(j?.等级)>=6)||!/^野兽道途(?:[（(].*[）)])?$/.test(String(j?.子职||'')))return '';const x=(a.已掌握法术与特性||[]).filter(k=>/^兽性之魂·(游泳|攀爬|跳跃)$/.test(String(k)));return x.length===1?x[0].slice(-2):''}
function selfMovement(state,id,mode,opts={}){
 const a=actor(state,id),b=body(state,id);if(!able(a))return false;
 const t=A(b?.traits).map(fold);
 if(mode==='land')return true;
 if(mode==='water')return (!opts.diving||breathesWater(state,id,opts))&&(c57DeepBody(a)||c60TravelAspect(a)==='鲑'||c62BeastTravel(a)==='游泳'||t.some(x=>['swimming','amphibious','swim-speed','aquatic'].includes(x)));
 if(mode==='flight')return id==='player'&&selfDragonFlight(state)||!b?.source&&t.some(x=>['flight','flying','fly-speed','flight-speed'].includes(x));
 if(mode==='climb')return c60TravelAspect(a)==='豹'||c62BeastTravel(a)==='攀爬'||t.some(x=>['climbing','climb-speed','spider-climb'].includes(x));
 if(mode==='burrow')return t.some(x=>['burrowing','burrow-speed'].includes(x));
 return false;
}
function terrainCheck(mode,terrain,opts={}){
 if(mode==='flight'&&(noFlight.test(terrain)||narrow.test(terrain)||underground.test(terrain)&&opts.clearanceConfirmed!==true))return denial('目前路线飞行净空不足或尚未确认，请改走地面路线。');
 if((mode==='land'||mode==='climb'||mode==='burrow')&&narrow.test(terrain))return denial('该路段狭窄，需下鞍或更换可行路线。');
 if(mode!=='water'&&opts.waterOnly===true)return denial('该段为水运路线，需安排船运或实际水行。');
 if(mode==='water'&&opts.dryOnly===true)return denial('该段没有可确认的水面通道，请改用地面路线。');
 return ok;
}
function checkMount(state,row,rider='player',opts={}){if(row?.speciesId==='p8.mo-kite'){const q=String(row.conditions||'').split('｜'),a=q[1]==='主角'?state?.主角:state?.同伴档案?.[q[1]],mark=(a?.状况||[]).find(x=>x.名称==='墨门注法·木鸢'&&x.说明===q[2]);if(!mark||Number(a?.职业等级?.奇械师?.等级||0)<10)return denial('木鸢注法已经失效。');const now=minute(state),start=q.length>=4?Number(q[3]):now,dur=Number(opts.travelMinutes||0);if(!Number.isSafeInteger(now)||!Number.isSafeInteger(start)||now-start+Math.max(0,dur)>4320)return denial('木鸢连续飞行不得超过72小时，请先实际落地休整。');}
 if((row?.p9||root.BG3P9Beasts?.getSpecies?.(row?.speciesId))&&root.BG3P9Beasts?.availableForMount?.(row)===false)return {ok:false,reason:'幼兽、代养未获骑乘许可或已在其他任务中的生灵不能骑乘。'};
 const id=actorId(rider),m=movementMap[fold(opts.mode)]??opts.mode??(moves(row).has('land')?'land':moves(row).has('flight')?'flight':moves(row).has('water')?'water':'climb');
 const terrain=fold(opts.terrain??currentTerrain(state,null,m));
 if(row?.c57&&actorId(rider)!==(row.c57.owner==='主角'?'player':'companion:'+row.c57.owner))return denial('只有召唤者可以骑乘这匹异界坐骑。');if(!row?.id||row.reference===true&&row.nativeRideProof!==true)return denial('此生灵仍由原系统安排，尚无当前骑乘许可。');
 if(!isPresent(state,row))return denial('坐骑不在当前队伍与地点，先实际取回或会合。');
 if(row.permission!==true||!['拥有','租借','暂借','独立','代养'].includes(row.ownership))return denial('尚未取得此生灵的骑乘许可。');
 if(!leaseActive(row,state,opts))return denial('租借期限已到或约定未确认，先归还或续约。');
 if(!able(row)||['蛋','幼体'].includes(row.stage)&&!row.adultRideProof)return denial('此生灵尚不能安全负重行动。');
 if(!A(row.roles).includes('骑乘')||!['通常可','看条件'].includes(pick(row,'ride')))return denial('此生灵尚不适合骑乘。');
 if(!hasSaddleEvidence(state,row))return denial('尚未确认合适的鞍具或安全骑乘方式。');
 const cap=capacity(row),max=maxLoad(row),sz=sizeOf(pick(row,'bodySize'));
 if(cap<1||max<=0||sz<0)return denial('坐骑的体型或载运能力尚不足。');
 if(!moves(row).has(m))return denial('此生灵无法以该方式行进。');
 const restriction=terrainCheck(m,terrain,opts);if(!restriction.ok)return restriction;
 const current=ridersOf(row),already=current.includes(id),all=[...new Set([...current,id])];
 if(!already&&current.length&&opts.coRide!==true)return denial('该坐骑已有骑手，请选择共乘安排。');
 if(all.length>cap)return denial('超过该坐骑的实际载人上限。');
 if(new Set(all).size!==all.length)return denial('骑手安排存在冲突。');
 let total=0;
 for(const rid of all){
  const a=actor(state,rid);if(!able(a))return denial('有骑手未在队或无法行动，请先下鞍。');
  if(rows(state).some(x=>x.id!==row.id&&isPresent(state,x)&&ridersOf(x).includes(rid)))return denial('有骑手已经在另一头坐骑上。');
  const rr=bodySize(state,rid,row,rid===id?opts:{});if(rr<0)return denial('骑手当前体型尚未确定。');if(rr>=sz)return denial('坐骑体型需大于每位骑手的当前体型。');
  if(m==='water'&&(opts.diving===true||underWater.test(terrain))&&!breathesWater(state,rid,opts))return denial('有骑手缺少实际水下呼吸能力，不能潜水骑行。');
  const load=loadEstimate(state,rid,row,rid===id?opts:{});if(!Number.isFinite(load)||load<=0)return denial('暂不能估算实际骑手与行李负载。');total+=load+(rid==='player'&&Number.isFinite(opts.extraLoadKg)&&opts.extraLoadKg>0?opts.extraLoadKg:0);
 }
 if(total>max)return denial('骑手与行李总负载超过坐骑的承载能力。');
 return {...ok,loadKg:total,capacity:cap,riders:all};
}
const speciesInfo=r=>root.BG3P8Companions?.species?.(r.speciesId)??{};const speciesLabel=r=>speciesInfo(r).name??'';
const matchHint=(r,h)=>!txt(h)||same(h,'坐骑')||same(h,'飞行坐骑')&&moves(r).has('flight')||[r.id,r.name,r.speciesId,speciesLabel(r),r.speciesName,...A(speciesInfo(r).aliases)].some(x=>same(x,h));
function eligibleMounts(state,hint='',opts={}){return rows(state).filter(r=>matchHint(r,hint)&&checkMount(state,r,ridersOf(r)[0]||opts.riderId||'player',opts).ok);}
function countActualMounts(state,hint='',opts={}){const isAir=['飞行坐骑','巨龙','狮鹫','飞马','角鹰兽','巨鹰','巨蝙蝠','p8.griffon','p8.pegasus','p8.hippogriff','p8.giant-eagle','p8.giant-bat'].some(x=>same(x,hint));
 // Personal companion records are never an unreserved army mount supply.
 if(opts.forMilitary===true)return 0;
 return new Set(eligibleMounts(state,hint,{...opts,mode:opts.mode??(isAir?'flight':undefined)}).map(r=>r.id)).size;}
function assessGroupTravel(state,opts={}){
 const mode=movementMap[fold(opts.mode)]??opts.mode??'land',riders=party(state),all=rows(state),special=['flight','water','climb','burrow'].includes(mode),mounted=all.filter(r=>ridersOf(r).length>0&&isPresent(state,r)),terrain=fold(opts.terrain??currentTerrain(state,null,mode));
 if(!riders.length)return denial('尚未确认旅行队伍。');
 if(mode==='flight'){const x=terrainCheck(mode,terrain,opts);if(!x.ok)return x;}
 let target=null;
 if(opts.mountId||opts.hint){const filtered=all.filter(r=>opts.mountId?same(r.id,opts.mountId):matchHint(r,opts.hint));if(filtered.length!==1)return denial(filtered.length?'有多个同名生灵，请选定具体个体。':'未找到这头已登记的坐骑。');
 target=filtered[0];if(!ridersOf(target).includes('player'))return denial('请先让主角骑上所选坐骑。');}
 const carried=new Set(A(opts.carriedIds));const used=new Set();
 for(const p of riders){
  const choices=mounted.filter(r=>ridersOf(r).includes(p.id));if(choices.length>1)return denial('队伍中存在冲突的骑乘安排。');
  if(choices.length===1){const r=choices[0];if(!used.has(r.id)){const q=checkMount(state,r,p.id,{...opts,mode,coRide:true});if(!q.ok)return q;used.add(r.id);}}
  else if(opts.requireMount===true&&p.id==='player')return denial('主角尚未骑上实际可用的坐骑。');
  else if(special&&!selfMovement(state,p.id,mode,{...opts,diving:opts.diving===true||underWater.test(terrain)}))return denial('队伍尚有人没有这一方式的交通安排，不能视作全队已可通行。');
 }
 // Do not silently attach a distant animal to a mount's passengers or assume all followers fly/swim/climb.
 for(const r of all){if(!isPresent(state,r)||used.has(r.id)||r.reference===true||carried.has(r.id))continue;
  if(!able(r)||!leaseActive(r,state,opts)||!moves(r).has(mode)&&!(mode==='land'&&!moves(r).size))return denial('随行生灵也需要可行的同行安排，可先安排留驻或选择可通行的路线。');}
 return ok;
}
function currentTerrain(state,route,mode){
 const w=state?.世界与场景??{},r=route?.mode??'',conditions=route?.playerConditions??'';
 let t=String(w.当前区域??'')+' '+String(w.当前地点??'')+' '+String(r)+' '+String(conditions);
 const from=root.BG3P7Bridge?.actual?.(state)?.regionId;
 if(from&&['MEN','GR','BL','DL','MG','MD','SH','GG','SL'].includes(from))t+=' 地下';
 if(['RT-012','RT-014'].includes(route?.id))t+=' 狭窄 绞盘';
 // An authored route with no air alternative is not enough to establish cavern passage.
 // 地下净空需由实际路线/抵达叙事确认，不能仅因原路线常走陆路就视作明文禁飞。
 return t;
}
const rideWords=/(?:骑乘|骑着|骑上|骑马|骑蜥|骑蛛|骑飞马|骑狮鹫|骑巨鹰|骑巨龙|飞行坐骑|乘龙|乘飞马|乘狮鹫|乘角鹰兽|mount(?:ed|ing)?|ride\b|riding)/iu;
const arriveWords=/前往|启程|出发|赶路|赶往|去往|返回|抵达|旅行|行程|走到|走向|飞往|飞抵|游往|攀往|爬向|我们走|我走|前进|travel|depart|journey|head to/iu;
const inquiry=/不启程|不移动|不要出发|不实际前往|暂不前往|仅(?:询问|查看)|只(?:问|看)|not yet|don't go/iu;
const flightWords=/飞行坐骑|飞行|飞往|飞抵|飞过去|空路|mount flight|air.mount|flight/iu;
function routeMode(modeText,msg,route){
 const q=fold(modeText),explicit=movementMap[q];
 if(explicit)return explicit;
 if(/潜水|水下|水行|游泳|渡水|aquatic|swim/i.test(q))return 'water';
 if(/攀爬|爬壁|沿壁|climb/i.test(q))return 'climb';
 if(/掘洞|钻地|burrow/i.test(q))return 'burrow';
 if(/飞行|空路|air|flight/i.test(q))return 'flight';
 if(/陆行|陆路|步行|徒步/i.test(q))return 'land';
 if(/潜水|水下|水行|游泳|渡水|aquatic|swim/iu.test(msg))return 'water';
 if(/攀爬|爬壁|沿壁|climb/iu.test(msg))return 'climb';
 if(/掘洞|钻地|burrow/iu.test(msg))return 'burrow';
 if(flightWords.test(msg))return 'flight';
 return 'land';
}
function terrainFacts(state,route,mode,opts={}){
 const rm=txt(route?.mode),msg=txt(opts.message),reply=txt(opts.reply),event=opts.event??{},proof=txt(event.依据);
 const confirmed=!!proof&&reply.includes(proof)&&!/计划|预计|假如|如果|不能|无法|尚未|maybe|would|will/iu.test(proof);
 const clearanceConfirmed=confirmed&&/空间足够|净空足够|洞窟宽阔|洞顶高阔|足够高|可以展翼|宽阔.*飞|clearance/iu.test(proof)&&!/禁飞|狭窄/u.test(rm);
 const waterOnly=['RT-004','RT-008'].includes(route?.id)||!!rm&&/水运|货船|驳船|木船/u.test(rm)&&!/步行|徒步|陆路|商队/.test(rm);
 const dryOnly=!!rm&&!/水|湖|海|河|船|渡|舟/.test(rm)&&/陆|徒步|步行|道路|绞盘|攀爬/.test(rm);
 /* P10_TERRAIN_HOOK_1 */
 return {terrain:currentTerrain(state,route,mode)+' '+(root.BG3P10Travel?.terrain?.(state,opts.destination)||''),waterOnly,dryOnly,clearanceConfirmed,diving:underWater.test(msg+' '+txt(event.方式))};
}
function transportEvidence(state,opts={}){const proof=txt(opts.event?.依据),reply=txt(opts.reply),msg=txt(opts.message);if(!proof||!reply.includes(proof)||/(?:预计|准备|计划|如果|尚未|不能|没有)/u.test(proof)||!/(?:抱着|抱起|抱住|背篓|提篮|背包|肩上|怀里|携带)/u.test(msg))return {carriedIds:[],extraLoadKg:0};
 const found=[];let kg=0;for(const r of rows(state)){const sz=sizeOf(pick(r,'bodySize'));if(!isPresent(state,r)||r.reference===true||!r.permission||!able(r)||!leaseActive(r,state)||sz<0||sz>1||!r.name||!proof.includes(r.name)||!msg.includes(r.name)||rows(state).filter(x=>same(x.name,r.name)&&isPresent(state,x)).length!==1)continue;
 if(!proof.split(/[。！？；\n]+/u).some(line=>line.includes(r.name)&&/(?:你|主角)/u.test(line)&&/(?:抱着|抱起|抱住|背篓|提篮|背包|肩上|怀里|携带)/u.test(line)))continue;found.push(r.id);kg+=sz===0?4:30;}
 return {carriedIds:found,extraLoadKg:kg};}
function gate(state,opts={}){
 const e=opts.event??{},msg=txt(opts.message),modeText=txt(e.方式??e.mode??opts.mode),mId=txt(e.坐骑ID??e.mountId),hint=txt(e.坐骑??e.mount??'');
 if(inquiry.test(msg))return null;
 // The companion core previews only evidence-backed pre-departure arrangements on a clone. Never persist this preview here.
 const prep=root.BG3P8Companions?.previewTravel?.(state,A(opts.events),{message:msg,reply:txt(opts.reply),floorKey:opts.floorKey,route:opts.route,destination:opts.destination});
 const travelState=prep?.state??state;
 const active=rows(travelState).some(r=>isPresent(travelState,r)&&ridersOf(r).length>0);
 const mountedRequest=!!mId||!!hint||rideWords.test(modeText)||rideWords.test(msg)&&arriveWords.test(msg);
 const ownFlightIntent=(flightWords.test(modeText)||flightWords.test(msg)&&arriveWords.test(msg))&&selfDragonFlight(travelState);
 const explicit=mountedRequest||ownFlightIntent||active&&(opts.event||opts.destination)&&arriveWords.test(msg);
 if(!explicit)return null;
 let mode=routeMode(modeText,msg,opts.route);const proof=txt(e.依据);if(proof&&txt(opts.reply).includes(proof)&&!/(?:计划|预计|尚未|不会|不能)/u.test(proof)&&/(?:腾空|飞抵|展翼飞|飞过|飞往|飞行抵达)/u.test(proof)){if(/陆行|陆路|徒步|步行/u.test(modeText+' '+msg))return {...denial('实际叙述与选定陆路方式不一致，请重新确认出行方式。'),mode:'flight'};mode='flight';}
 const dest=opts.destination?{region:txt(opts.destination.region??opts.destination.externalRegion??root.BG3P7Travel?.endpoint?.(opts.destination.regionId)?.name),place:txt(opts.destination.name??opts.destination.place),placeId:txt(opts.destination.id??opts.destination.placeId)}:null;
 const ownFlight=mode==='flight'&&!mId&&!hint&&!mountedRequest&&selfDragonFlight(travelState);
 const facts=terrainFacts(travelState,opts.route,mode,opts),transport=transportEvidence(travelState,opts);
 return {...assessGroupTravel(travelState,{mode,requireMount:mountedRequest&&!ownFlight,mountId:mId,hint,returnDestination:dest,travelMinutes:Math.max(0,Number(opts.route?.minutes??opts.route?.durationMinutes??e.分钟??0)||0),...facts,...transport}),mode};
}
function arrivalEvidence(next,prior,ctx={}){
 if(ctx.committed===true)return true;
 const finish=where(next),receipt=ctx.travelReceipt??ctx.receipt;
 if(receipt?.status==='executed'&&same(receipt.destination,finish.place))return true;
 if(receipt)return false;
 const native=root.BG3AdventureBridge?.getStore?.(next)?.travel;
 if(ctx.floorKey&&native?.lastFloorKey===ctx.floorKey&&same(native.lastDestination,finish.place))return true;
 const msg=txt(ctx.message);if(!msg||inquiry.test(msg)||/(?:只问|询问|打听|地图上|查看地图|看地图|计划路线)/u.test(msg)&&!/(?:我确认出发|我们出发|实际启程|现在出发|然后出发|再启程)/u.test(msg))return false;
 const reply=txt(ctx.reply);
 // Exact current destination and completed personal arrival, not map selection, delegation, speculation, or another person's travel.
 return reply.split(/[。！？；\n]+/u).some(line=>line.includes(finish.place)&&/(?:你们|你|我们|一行|全队|队伍|主角)/u.test(line)&&/(?:抵达|到达|走到|走进|来到|踏入|进入|回到|返回|登上|飞抵|传送至|传送到|靠岸)/u.test(line)&&!/(?:将要|准备|计划|预计|如果|假如|尚未|不能|没有|听说|委派|商队|信使|地图|梦中|回忆|曾经|上次)/u.test(line));
}
function syncFollowers(next,prior,ctx={}){
 if(!O(next)||!O(prior))return next;const core=root.BG3P8Companions,raw=core?.raw?.(next);if(!raw||!Array.isArray(raw.rows)||!raw.rows.length)return next;
 const start=where(prior),finish=where(next),moved=!sameLocation(start,finish)&&!!start.region&&!!start.place&&!!finish.region&&!!finish.place;if(!moved||!arrivalEvidence(next,prior,ctx))return next;
 const native=root.BG3AdventureBridge?.getStore?.(next)?.travel,mode=ctx.travelReceipt?.mode??ctx.receipt?.mode??(ctx.floorKey&&native?.lastFloorKey===ctx.floorKey?native.lastRoute?.mode:undefined)??'land',old=rows(prior);
 const nrows=raw.rows.map(r=>{const b=old.find(x=>x.id===r.id);
  if(!b||r.reference===true||!isPresent(prior,b)||r.assignment!=='随行'||!sameLocation(r.location,start)||!able(r))return r;
  // Only supported travel follows automatically; boat/separate carriage needs explicit proven arrangement.
  if(!moves(r).has(mode)&&!(mode==='land'&&!moves(r).size)){
   const proof=txt(ctx.reply),name=txt(r.name);
   if(!name||!proof.split(/[。！？；\n]/u).some(line=>line.includes(name)&&/(?:随船|登船|驮运|运到|装在.*车|抱着|抱起|背篓|提篮|怀里|肩上)/u.test(line)&&!/(?:计划|准备|尚未|不能|没有)/u.test(line)))return r;
  }
  return {...r,location:copy(finish)};
 });
 if(nrows.every((r,i)=>r===raw.rows[i]))return next;
 return core.write(next,{...raw,rows:nrows,revision:raw.revision+1});
}
root.BG3P8Travel=Object.freeze({minute,where,sameLocation,isPresent,rows,party,ridersOf,bodySize,estimateRiderLoadKg,hasSaddleEvidence,leaseActive,eligibleMounts,countActualMounts,checkMount,assessGroupTravel,gate,arrivalEvidence,syncFollowers,selfDragonFlight});
if(typeof module==='object'&&module.exports)module.exports=root.BG3P8Travel;
})(globalThis);
