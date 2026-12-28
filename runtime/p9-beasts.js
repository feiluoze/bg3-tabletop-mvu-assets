/* P9-B 楚尔特生灵：P8 同一实物档案，所有行为以实际证据、钱包、地点和期限为准。 */
;(function(root){'use strict';
const KEYS=['triceratops','ankylosaurus','hadrosaurus','deinonychus','velociraptor','allosaurus','tyrannosaurus','brontosaurus','pteranodon','quetzalcoatlus','giant-crocodile','flying-snake'].map(x=>'p9.'+x);
const ids=new Set(KEYS),arr=x=>Array.isArray(x)?x:[],obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),own=(x,k)=>Object.hasOwn(x??{},k),copy=x=>JSON.parse(JSON.stringify(x)),text=(v,n=200)=>typeof v==='string'?v.trim().replace(/[<>\u0000-\u001f\u007f]/gu,' ').slice(0,n):'',safe=v=>typeof v==='string'&&/^[\p{L}\p{N}_.:+-]{1,180}$/u.test(v)&&!['__proto__','prototype','constructor'].includes(v),int=(v,min=0,max=1e8)=>Number.isSafeInteger(v)&&v>=min&&v<=max,req=(b,m)=>{if(!b)throw Error(m);};
const C=()=>root.BG3P8Companions,roleSet=new Set(['陪伴','骑乘','驮运','协战','侦察']),moveSet=new Set(['陆行','水行','飞行','攀爬','掘洞']),rideSet=new Set(['不可','看条件','通常可']),basisSet=new Set(['原卡','官方','改编','原创','待考','资料改编']);
const normalize=s=>text(s,3000).normalize('NFKC').toLowerCase(),mentions=(a,b)=>!!b&&normalize(a).includes(normalize(b));
let data={schema:1,formal:false,rows:[]},loaded=false;
function validSpecies(x){return obj(x)&&ids.has(x.id)&&!!text(x.name,80)&&arr(x.aliases).every(v=>typeof v==='string')&&Array.isArray(x.roles)&&x.roles.every(v=>roleSet.has(v))&&Array.isArray(x.movement)&&x.movement.every(v=>moveSet.has(v))&&rideSet.has(x.ride)&&['conditions','temper','approach','limits','growth','hook'].every(k=>typeof x[k]==='string')&&Array.isArray(x.talents)&&x.talents.every(v=>typeof v==='string')&&Array.isArray(x.places)&&x.places.every(v=>typeof v==='string')&&basisSet.has(x.basis)&&Array.isArray(x.sourceIds)&&x.sourceIds.every(v=>safe(v))&&typeof x.formal==='boolean';}
function setCatalog(v,markLoaded=true){
 req(obj(v)&&v.schema===1&&Array.isArray(v.rows)&&v.rows.length===KEYS.length&&v.rows.every(validSpecies)&&new Set(v.rows.map(x=>x.id)).size===KEYS.length,'楚尔特物种资料格式无效。');
 data=copy(v);loaded=markLoaded;return species();
}
function species(){return copy(data.rows);}
function getSpecies(id){return species().find(r=>r.id===id)??null;}
function defaultProfile(id){const r=getSpecies(id);if(!r)return null;
 // Ecology is descriptive; the suggested size is never a grant of load, saddle, ride or combat capability.
 return {bodySize:r.profile?.bodySize||'',capacity:0,maxLoad:0,movement:[...r.movement],ride:'不可'};
}
async function loadCatalog(loader=root.BG3ResourceLoader){if(loaded)return species();if(!loader?.loadJson)return species();return setCatalog(await loader.loadJson('data/p9-species.json'));}
function where(state){
 const native=C()?.actual?.(state)??{},sc=state?.世界与场景??{};
 const m=root.BG3P9Map?.actual?.(state)??root.BG3P7Bridge?.actual?.(state)??{};
 const id=m.placeId||native.placeId||'';
 return {region:text(native.region||sc.当前区域,120),place:text(native.place||sc.当前地点,120),placeId:text(id,180)};
}
function same(a,b){return C()?.sameLocation?.(a,b)??(!!a?.placeId&&a.placeId===b?.placeId);}
function locationId(state){const a=where(state);if(/^PN\d{2,4}$/u.test(a.placeId))return a.placeId;if(/^PN\d{2,4}$/u.test(a.place)&&/楚尔特|尼安扎鲁港|CHULT|Chult|Nyanzaru/iu.test(a.region))return a.place;const native=root.BG3P9Map?.resolve?.(a.place,a.region);return typeof native?.id==='string'?native.id:'';}
function localFacilities(state){
 const a=where(state),id=locationId(state),known={PN06:'港口兽检棚',PN22:'育幼兽栏',PN23:'驯兽师院',PN45:'城门驮站'};
 if(!own(known,id))return [];
 const point=root.BG3P9Map?.place?.(id);
 return [{id,name:point?.name||known[id],kind:id==='PN06'?'兽检与照料':'兽栏',location:{...a,placeId:id},local:true}];
}
function facility(state,id){return [...arr(root.BG3P8Links?.listBoardingFacilities?.(state)),...localFacilities(state)].find(x=>x.id===id)??null;}
function store(state){req(C()?.raw&&C()?.write&&C()?.apply,'生灵伙伴尚未准备好。');return C().raw(state);}
const active=r=>!!r&&r.reference!==true&&!['归还','放归'].includes(r.assignment)&&r.health?.status!=='dead';
const busy=r=>r?.p9?.busy?.status==='active';
const owned=r=>r.ownership==='拥有';
function availableForPersonal(r){return active(r)&&!busy(r)&&!['in_transit','returned','closed'].includes(r?.p9?.custody?.status);}
function raceEligibility(state,r){
 const reasons=[];
 if(!r||!active(r))return {ok:false,reasons:['该个体当前不在可活动状态']};
 if(busy(r))reasons.push(r.p9?.busy?.kind==='race'?'正在参赛中':'正在执行其他委托，不能同时出赛');
 if(r.p9?.custody?.status==='in_transit')reasons.push('正在跨城送还途中');
 if(['蛋','幼体','少年'].includes(r.stage))reasons.push('尚未成年，不能出赛');
 if(r.health?.status==='down'||r.health?.status==='stable'||(r.health?.hp??1)<=0)reasons.push('当前受伤休养中，须先救治');
 if(!owned(r)&&!(r.p9?.custody?.status==='active'&&r.p9.custody.allowRide===true))reasons.push('尚未获得原主人参赛许可');
 if(!r.permission)reasons.push('尚未确认随行或参赛许可');
 return {ok:reasons.length===0,reasons};
}
function availableForMount(r){return availableForPersonal(r)&&(!r.p9?.custody||r.ownership==='拥有'||r.p9.custody.allowRide===true)&&!['蛋','幼体','少年'].includes(r.stage);}
function availableForCombat(r){return availableForPersonal(r)&&(!r.p9?.custody||r.ownership==='拥有'||r.p9.custody.allowCombat===true)&&!['蛋','幼体'].includes(r.stage);}
function guardP8Action(state,row,action,ctx={}){
 if(!row)return '';if(ctx.p9Authority===true)return '';
 const t=action?.type;
 if(row?.p9?.busy?.status==='active'&&['assign','retrieve','mount','primary','return','release','delegate','generateCombat'].includes(t))
  return '这位伙伴仍在执行已接受的安排，请先完成交接或退赛。';
 if(row?.delegatedTo?.startsWith('p9.job:')&&['assign','retrieve','mount','primary','return','release','delegate'].includes(t)&&root.BG3P9Enterprise?.canRecall?.(state,row)!==true)
  return '这位伙伴仍未从原委托返回。';
 if(t==='mount'&&ids.has(row.speciesId)&&!availableForMount(row))return '幼兽或未获骑乘许可的伙伴不能骑乘。';
 if(t==='primary'&&action.enabled===true&&ids.has(row.speciesId)&&!availableForCombat(row))return '当前伙伴没有可亲自召用的协战条件。';
 if(['return','release'].includes(t)&&row.p9?.custody?.status==='active'&&!owned(row))return '请通过原交还约定完成交接，不能自行放归或转让。';
 if(t==='edit'&&row.p9?.custody?.status==='active'&&!owned(row)&&Object.keys(action.patch??{}).some(k=>['permission','ride','capacity','maxLoad','movement','combat','health','bodySize'].includes(k))&&ctx.narrative===true)return '代养资料不能代替主人许可。';
 return '';
}
function ensureP9(r){return r.p9??={version:1,custody:null,busy:null,races:[],careLog:[]};}
function dismount(r){r.primary=false;r.riderId='';r.riderIds=[];r.riderOverrides={};delete r.riderLoad;delete r.riderSize;}
function addLog(r,type,message,minute,receipt){const s=ensureP9(r);s.careLog=[...arr(s.careLog),{type,text:text(message,300),minute,receipt}].slice(-24);}
function localRow(state,s,id){const r=s.rows.find(x=>x.id===id);req(r&&active(r),'该生灵不是目前可照管的独立个体。');req(same(r.location,where(state)),'请先到生灵实际所在的地点。');return r;}
function charge(state,a,ctx){const fee=a.fee??0,prize=a.prize??0;req(int(fee,0,1e7)&&int(prize,0,1e7),'费用或奖赏无效。');
 if(ctx.narrative===true){req(fee===0&&prize===0||ctx.walletVerified===true,'本轮实际钱包付收未核对。');return state;}
 req(prize===0||ctx.prizeVerified===true,'奖金只能登记已经实际到账的金额。');
 if(!fee)return state;req(int(state?.主角?.金币,fee,1e9),'随身金币不足。');return {...state,主角:{...state.主角,金币:state.主角.金币-fee}};
}
function ensureReceipt(s,a){req(safe(a.eventId),'此事需要独立凭据。');return s.receipts.includes(a.eventId);}
function finish(state,s,a,details={}){if(!s.receipts.includes(a.eventId))s.receipts.push(a.eventId);s.revision++;const n=C().write(state,s);return {ok:true,state:n,receipt:{id:a.eventId,...details}};}
function adoption(state,a,ctx,s){
 const type=a.type,now=C().clock(state);req(now!==null,'当前游戏时间未就绪。');req(ids.has(a.speciesId)||a.speciesId===null||a.speciesId===undefined,'请选择有效物种，也可自创个体。');
 const name=text(a.name,100);req(name,'请给这个个体一个称呼。');const owner=text(a.owner,120),terms=text(a.terms,600),consent=text(a.consent,300);
 req(owner&&terms&&consent,'须明确委托人、照管或归还条件与已取得许可。');
 let until=null;if(a.dueMinute!==undefined&&a.dueMinute!==null){req(int(a.dueMinute,now+1,now+1e7),'期限须在现在之后。');until=a.dueMinute;}
 const ownership=type==='rent'?'租借':'代养';if(type==='rent')req(until!==null,'租借须有明确归还期限。');
 const loc=where(state),returnLocation=a.returnLocation??loc;req(returnLocation&&same(returnLocation,loc),'须从真实交付地点和归还条件开始登记。');
 let target=loc,facilityName='',facilityId='';
 if(a.facilityId){const f=facility(state,a.facilityId);req(f&&f.location,'找不到已拥有或实到的照管场所。');req(same(f.location,loc)||ctx.deliveryVerified===true,'尚未实际送达照管场所。');target=copy(f.location);facilityName=f.name;facilityId=f.id;}
 const sp=getSpecies(a.speciesId),approvedRide=a.allowRide===true,approvedFollow=a.allowFollow===true;
 const duration=until===null?null:until-now;
 const add={type:'add',eventId:a.eventId,name,speciesId:a.speciesId??null,speciesName:sp?.name||text(a.speciesName,80),ownership,permission:approvedFollow,assignment:approvedFollow&&same(target,loc)?'随行':'留驻',history:text(a.history||consent,600),agreement:terms,stage:['蛋','幼体','少年','成年','觉醒'].includes(a.stage)?a.stage:'',roles:[...new Set(['陪伴',...arr(sp?.roles)])]};
 if(type==='rent')add.lease={startMinute:now,dueMinute:until,returnLocation:loc,feeReceiptId:a.eventId};
 if(a.stage==='蛋'&&obj(a.egg)){
  req(int(a.egg.targetMinutes,1,1e8),'请记录实际约定的孵化时长。');
  add.egg={bloodline:text(a.egg.bloodline||sp?.name||'未鉴定物种',80),origin:text(a.egg.origin||owner,200),environment:text(a.egg.environment||facilityName||loc.place,160),caretaker:text(a.egg.caretaker||'主角',80),condition:text(a.egg.condition||'自然温养',240),startMinute:now,targetMinutes:a.egg.targetMinutes,progress:0,hatched:false,hatchedMinute:null,lairSite:''};
 }
 const before=new Set(s.rows.map(r=>r.id));const r=C().apply(state,add,{confirmed:true,p9Authority:true,floorKey:ctx.floorKey});req(r.ok,r.error||'登记失败。');
 const nextStore=store(r.state),row=nextStore.rows.find(x=>!before.has(x.id));req(row,'未创建真实个体。');
 row.location=target;if(!same(target,loc)){row.assignment='寄养';row.permission=false;}
 if(facilityId)row.boarding={facility:facilityName,siteId:facilityId,host:owner};
 const x=ensureP9(row);x.custody={kind:ownership,owner,caretaker:text(a.caretaker||'主角',120),consent,terms,status:'active',startMinute:now,dueMinute:until,returnLocation:copy(returnLocation),allowFollow:approvedFollow,allowRide:approvedRide,allowCombat:a.allowCombat===true,receipt:a.eventId};
 addLog(row,type,consent,now,a.eventId);
 let out=charge(r.state,a,ctx);return finish(out,nextStore,a,{individual:row.id,kind:ownership,duration});
}
function apply(state,a,ctx={}){
 try{
  req(obj(a)&&ctx.confirmed===true,'请先确认已真实发生的安排。');req(!state?.当前遭遇?.战斗中,'战斗结束后才能修改照管与赛事安排。');
  const s=store(state);if(ensureReceipt(s,a))return {ok:true,state,duplicate:true};
  if(a.revision!==undefined)req(a.revision===s.revision,'档案已变更，请重新打开。');
  const now=C().clock(state);req(now!==null,'当前游戏时间未就绪。');
  if(['care','rent'].includes(a.type)){if(!a.id)return adoption(state,a,ctx,s);}
  let r=localRow(state,s,a.id);
  const rec=ensureP9(r),cust=rec.custody;
  if(a.type==='care'||a.type==='rent'){
   req(!busy(r),'当前伙伴尚有未完成安排。');req(!cust||cust.status!=='active','该个体已有代养或借用约定，不得重复登记。');
   req(!owned(r),'自有伙伴无需重复向自己代养；可使用现有寄养。');
   req(a.type==='care','既有无租约生灵需先实际取得租借许可，不能覆写旧身份。');
   req(text(a.owner)&&text(a.terms)&&text(a.consent),'须明确真实主人与交还约定。');
   req(a.dueMinute==null||int(a.dueMinute,now+1,now+1e7),'照管期限无效。');
   r.ownership='代养';r.permission=a.allowFollow===true;r.assignment=r.permission?'随行':'留驻';dismount(r);
   rec.custody={kind:'代养',owner:text(a.owner,120),caretaker:text(a.caretaker||'主角',120),consent:text(a.consent,300),terms:text(a.terms,600),status:'active',startMinute:now,dueMinute:a.dueMinute??null,returnLocation:where(state),allowFollow:r.permission,allowRide:a.allowRide===true,allowCombat:a.allowCombat===true,receipt:a.eventId};
   addLog(r,a.type,a.consent,now,a.eventId);
  }else if(a.type==='handover:remote'){
   req(!busy(r),'必须先完成当前委托或退赛。');
   req(cust?.status==='active'&&['代养','租借','暂借'].includes(r.ownership),'没有有效的归还约定。');
   req(text(a.carrier)&&text(a.proof),'请写明受托跨城送还的信使/商队及实际托付经过。');
   const targetLoc=a.returnLocation||cust.returnLocation;req(targetLoc,'缺少原约定归还地点。');
   rec.busy={kind:'care',id:a.eventId,target:text(a.carrier,120)+'（送还'+text(targetLoc.place||'',60)+'）',status:'active',place:where(state),startedMinute:now,resumeAssignment:r.assignment};
   cust.status='in_transit';cust.transitCarrier=text(a.carrier,120);cust.transitReceipt=a.eventId;r.assignment='留驻';r.permission=false;dismount(r);addLog(r,'handover:remote',a.proof,now,a.eventId);
  }else if(a.type==='handover'){
   req(cust?.status==='active'||cust?.status==='in_transit','没有有效的归还约定。');
   if(cust?.status==='active')req(!busy(r),'必须先完成当前委托或退赛。');
   req(['代养','租借','暂借'].includes(r.ownership),'没有有效的归还约定。');
   req(text(a.owner)===cust.owner&&text(a.proof),'请确认原主人已实际接回。');
   if(cust.status==='active')req(same(cust.returnLocation,where(state)),'请到实际约定的归还地点，或改用「委托跨城送还」。');
   if(cust.status==='in_transit'&&rec.busy?.status==='active')rec.busy={...rec.busy,status:'closed',closedMinute:now,closeReceipt:a.eventId};
   r.assignment='归还';r.permission=false;r.delegatedTo='';dismount(r);cust.status='returned';cust.returnedMinute=now;cust.returnReceipt=a.eventId;addLog(r,'handover',a.proof,now,a.eventId);
  }else if(a.type==='transfer'){
   req(!busy(r),'该个体有未完成安排，不能转让。');
   req(cust?.status==='active'&&['代养','租借','暂借','独立'].includes(r.ownership),'该个体没有可确认的原主人约定。');
   req(text(a.owner)===cust.owner&&text(a.proof),'须原主人明确完成实际赠送或出售，不得把代养视为拥有。');
   r.ownership='拥有';r.permission=a.allowFollow===true||r.permission;r.assignment=r.permission?'随行':'留驻';r.delegatedTo='';r.lease=null;cust.status='transferred';cust.transferReceipt=a.eventId;cust.transferMinute=now;addLog(r,'transfer',a.proof,now,a.eventId);
  }else if(a.type==='train'){
   req(!busy(r),'当前伙伴已分配给其他安排。');req(!['蛋'].includes(r.stage),'蛋还不能学习技能。');
   const skill=text(a.skill,100),proof=text(a.proof,300);
   req(skill&&proof,'需要一项已经实际学会的本领与结果。');req(!arr(r.locks).includes('skills'),'本领已被玩家锁定。');
   req((owned(r)||cust?.status==='active'&&text(cust.consent)||r.permission),'须有照管或训练许可。');
   r.skills=[...new Set([...arr(r.skills),skill])].slice(0,100);
   if(a.ridingTraining===true){
    req(['成年','觉醒'].includes(r.stage)&&a.ridingConsent===true&&text(a.proof),'幼兽或未接受骑乘的个体不能训练成坐骑。');
    req(owned(r)||cust?.allowRide===true,'原主人尚未授权骑乘。');
    r.ride='看条件';r.permission=true;if(!r.roles.includes('骑乘'))r.roles.push('骑乘');
    const sp=getSpecies(r.speciesId),size=r.bodySize||sp?.profile?.bodySize,estimate={微型:0,小型:0,中型:65,大型:180,巨型:350,超巨型:650}[size]??0;
    if(size&&estimate>0){if(!r.bodySize)r.bodySize=size;if(!r.capacity)r.capacity=1;if(!r.maxLoad)r.maxLoad=estimate;rec.ridingEstimate={basis:'已认可骑乘训练后的本地保守承载估算',size,capacity:r.capacity,maxLoad:r.maxLoad,receipt:a.eventId};}
    if(a.saddleVerified===true)r.saddled=true;
    // No skill grants attacks or automatic saddle: accepted adult training enables a conservative local estimate, travel checks actual party/load/terrain.
   }
   addLog(r,'train',proof,now,a.eventId);
  }else if(a.type==='race:enter'){
   req(!busy(r),'这个伙伴已在另一件事中出场。');
   req(['PN19','PN20'].includes(locationId(state)),'须实际到达赛前集合场或街道赛段。');
   req((!ids.has(r.speciesId)&&!['蛋','幼体','少年'].includes(r.stage)||['成年','觉醒'].includes(r.stage))&&r.health?.status!=='down'&&r.health?.status!=='stable'&&(r.health?.hp??1)>0,'受伤失能或未成熟生灵不能参赛。');
   req(owned(r)||cust?.status==='active'&&cust.allowRide===true,'须实际取得主人参赛许可。');
   req(r.permission&&text(a.race)&&text(a.proof),'须已确认参赛资格、比赛与真实登记。');
   rec.busy={kind:'race',id:a.eventId,status:'active',target:text(a.race,100),place:where(state),startedMinute:now,resumeAssignment:r.assignment};
   r.assignment='留驻';r.delegatedTo='';dismount(r);addLog(r,'race:enter',a.proof,now,a.eventId);
  }else if(a.type==='race:finish'||a.type==='race:withdraw'){
   req(rec.busy?.kind==='race'&&rec.busy.status==='active','没有正在进行的这场赛事。');
   req(['PN19','PN20','PN06','PN22'].includes(locationId(state)),'须实际到达赛道或救治点处理赛果。');
   req(text(a.proof),'须有实际裁判结果或退赛经过。');
   const result=a.type==='race:withdraw'?'retired':a.result;req(['won','placed','completed','retired','injured','disqualified'].includes(result),'请记录实际赛果。');
   rec.races=[...arr(rec.races),{id:rec.busy.id,name:rec.busy.target,result,finishedMinute:now,receipt:a.eventId,proof:text(a.proof,300),prize:a.prize??0}].slice(-24);
   const resume=rec.busy.resumeAssignment;rec.busy={...rec.busy,status:'closed',closedMinute:now,closeReceipt:a.eventId};r.assignment=resume==='随行'&&r.permission&&result!=='injured'?'随行':'留驻';dismount(r);addLog(r,a.type,a.proof,now,a.eventId);
  }else if(a.type==='delegate'){
   req(!busy(r),'当前伙伴正在另一件事中，不能重复分配。');
   req(['military','trade','escort','care','training'].includes(a.kind)&&text(a.target),'须明确实际任务与执行人。');
   req(owned(r)||cust?.status==='active'&&cust.allowFollow===true,'须有实际的调派许可。');
   if(['military','trade','escort'].includes(a.kind))req(ctx.nativeJobVerified===true&&safe(a.jobId),'须已有实际原生委托，不凭描述生成军团或订单。');
   rec.busy={kind:a.kind,id:a.eventId,jobId:a.jobId||'',target:text(a.target,120),status:'active',place:where(state),startedMinute:now,resumeAssignment:r.assignment};
   r.assignment='留驻';r.delegatedTo=a.jobId?'p9.job:'+a.jobId:text(a.target,120);dismount(r);addLog(r,'delegate',a.target,now,a.eventId);
  }else if(a.type==='recall'){
   req(rec.busy?.status==='active'&&rec.busy.kind!=='race','没有可召回的委托。');
   if(rec.busy.jobId){req(a.jobId===rec.busy.jobId&&ctx.nativeJobVerified===true&&ctx.jobReturned===true,'原生委托尚未实际返回。');if(root.BG3P9Enterprise?.canRecall)req(root.BG3P9Enterprise.canRecall(state,r)===true,'原生委托尚未完成交接。');}
   else req(text(a.proof),'须实际完成召回或交接。');
   rec.busy={...rec.busy,status:'closed',closedMinute:now,closeReceipt:a.eventId};r.delegatedTo='';r.assignment=r.permission?'随行':'留驻';dismount(r);addLog(r,'recall',a.proof||'原生委托已返回',now,a.eventId);
  }else if(a.type==='care:log'){
   req(text(a.proof),'须有已发生的照管经历。');addLog(r,'care:log',a.proof,now,a.eventId);
  }else throw Error('未知生灵安排。');
  return finish(charge(state,a,ctx),s,a,{individual:r.id,kind:a.type});
 }catch(e){return {ok:false,state,error:String(e?.message??e)};}
}
const topic=/(?:代养|暂养|照管|托付|托管|交还|交接|送回|送还|跨城|兽检|兽栏|育幼|驯兽|驯养|训练|上鞍|参赛|退赛|赛果|赛事|街赛|租(?:恐龙|甲龙|三角龙|翼龙)|买(?:恐龙|甲龙|三角龙)|恐龙蛋|养(?:恐龙|甲龙|三角龙)|霸王龙|雷龙|风神翼龙|巨鳄|飞蛇|伶盗龙|恐爪龙|异特龙|鸭嘴龙|甲龙|三角龙|幼兽|坐骑|它现在|它还好|Pteranodon|dinosaur|race entry|foster)/iu;
const pronounRef=/(?:它|这只|那只|那头|那枚|小家伙|交还|送还|退赛|喂它|看它)/iu;
function isCompanionTopic(message,state=null){
 const msg=String(message??'');if(topic.test(msg))return true;
 if(state){const rows=list(state);if(rows.some(r=>r?.name&&normalize(r.name).length>=1&&mentions(msg,r.name)))return true;}
 return false;
}
function claimsMessage(message,e){
 if(e?.操作!=='add')return false;
 return /代养|替.{0,12}(?:养|照管|照顾)|受托|托付|暂养|暂管|主人回来|等.{0,12}(?:回来|取回)|交还主人/u.test(String(message??''))&&topic.test(String(message??''));
}
const opRe={care:/托付|托管|代养|交给你照管|交给你暂养|交给你照顾|请你照顾|接过|承诺照料|已经交给/u,rent:/租下|租借|租给|借给/u,handover:/交还|归还|接回|取回|收回/u,'handover:remote':/委托.{0,12}(?:送还|送回|押送|捎回)|托.{0,10}(?:商队|信使|船).{0,10}(?:送还|送回)|跨城送还/u,transfer:/赠送|赠予|转让|出售|买下|归你所有|产权交接/u,train:/学会|掌握|习得|练成|熟练|接受鞍具/u,'race:enter':/登记参赛|正式参赛|获准参赛|报名成功|出场名单/u,'race:finish':/赢得|获胜|名次|完赛|裁判宣布|获得奖赏|受伤退场|取消资格/u,'race:withdraw':/退赛|退出比赛|撤下赛道/u,'care:log':/照料|检查|更换|修好|改好|调整|加固|兽医诊治|送达|喂养|治疗|安置/u};
function evidence(e,ctx){const v=typeof e.依据==='string'?e.依据.trim():'';const reply=String(ctx.reply??'').replace(/<UpdateVariable[\s\S]*?<\/UpdateVariable>/giu,'');if(v.length<4||v.length>400||!reply.includes(v)||/(?:未能|未完成|拒绝|没有答应|还没|尚未|只是打听|试图|准备|想象|失败)/u.test(v)||!opRe[e.操作]?.test(v))return '';const ix=reply.indexOf(v);if(/^(?:[」”』，、；\s]*)(?:但|然而|却).{0,24}(?:未能|没有|拒绝|不愿|失败)/u.test(reply.slice(ix+v.length,ix+v.length+40)))return '';return v;}
function resolveSpecies(v){if(ids.has(v))return v;const n=normalize(v),m=species().filter(x=>[x.name,...arr(x.aliases)].some(a=>normalize(a)===n));return m.length===1?m[0].id:null;}
function eventAction(state,e,ctx,index){
 if(e?.类型!=='手札事项'||e.动作!=='楚尔特生灵')return null;
 const msg=String(ctx.message??'').trim(),proof=evidence(e,ctx);if(!msg||!proof||!topic.test(msg)&&!/(?:它|这只|那只|刚才那|主人|船主)/u.test(msg)||/^(?:如果|假如|能否|想知道|不要|先不|不想)/u.test(msg))return null;
 const type=e.操作,sourceId=resolveSpecies(e.模板||e.物种),name=text(e.称呼,100);
 const eventId='p9beast-'+text(ctx.floorKey,80).replace(/[^\p{L}\p{N}_.:-]/gu,'-')+'-'+index;if(!safe(eventId)||!ctx.floorKey)return null;
 const fee=e.费用??0,prize=e.奖赏??0;if(!int(fee,0,1e7)||!int(prize,0,1e7))return null;
 if(fee&&!new RegExp('(?:支付|交付|交了|付了|缴纳|扣除|花费)\\s*(?:了)?\\s*'+fee+'\\s*(?:枚|个)?\\s*(?:金币|金)','u').test(proof))return null;
 if(prize&&!new RegExp('(?:收到|获得|领到|到账)\\s*(?:了)?\\s*'+prize+'\\s*(?:枚|个)?\\s*(?:金币|金)','u').test(proof))return null;
 const a={type,eventId,proof,fee,prize};
 const owner=text(e.主人,120);
 if(['care','rent'].includes(type)&&!e.个体){
  if(!name||!mentions(proof,name)||!owner||!mentions(proof,owner)||!text(e.归还条件)||!mentions(proof,e.归还条件))return null;
  const due=e.期限分钟;if(type==='rent'&&!int(due,1,1e7))return null;
  if(!sourceId&&!text(e.物种))return null;
  Object.assign(a,{name,speciesId:sourceId,speciesName:text(e.物种,80),owner,terms:text(e.归还条件,600),consent:proof,dueMinute:int(due,1,1e7)?C().clock(state)+due:null,allowFollow:/愿意同行|同意同行|允许带走|交给你带走|让你带走/u.test(proof),allowRide:/允许骑乘|同意骑乘|允许参赛|同意参赛/u.test(proof),allowCombat:/允许协战|同意协战/u.test(proof),caretaker:text(e.照料者),stage:['蛋','幼体','少年','成年'].includes(e.阶段)&&mentions(proof,e.阶段)?e.阶段:''});
  // For an actual egg, explicit horizon and caretaker/environment may be described without special dragon power.
  if(a.stage==='蛋'&&int(e.孵化分钟,1,1e8))a.egg={targetMinutes:e.孵化分钟,caretaker:text(e.照料者||'主角',80),environment:text(e.孵化环境||where(state).place,160),origin:owner,condition:text(e.孵化条件||'自然温养',240)};
  if(e.照管处){const f=facility(state,e.照管处);if(!f||!mentions(proof,f.name)||!/(?:送达|带回|送回|安置在|接入)/u.test(proof))return null;a.facilityId=f.id;a.deliveryVerified=true;}
  return a;
 }
 const resolved=C().resolveTarget(state,{id:text(e.个体,180),name},{...ctx,evidence:proof,organic:['care:log','train'].includes(type)}),r=resolved?.row;
 if(!r||resolved.ambiguous||!active(r)||!(mentions(proof,r.name)||/它|这只|那只|那头/u.test(proof)&&/它|这只|那只|那头/u.test(msg)))return null;a.id=r.id;
 if(type==='care'){if(!owner||!mentions(proof,owner)||!text(e.归还条件)||!mentions(proof,e.归还条件))return null;Object.assign(a,{owner,terms:text(e.归还条件,600),consent:proof,dueMinute:int(e.期限分钟,1,1e7)?C().clock(state)+e.期限分钟:null,allowFollow:/愿意同行|同意同行|允许带走/u.test(proof),allowRide:/允许骑乘|同意骑乘|允许参赛/u.test(proof),allowCombat:/允许协战|同意协战/u.test(proof)});}
 else if(['handover','transfer'].includes(type)){if(!owner||owner!==r.p9?.custody?.owner||!mentions(proof,owner))return null;a.owner=owner;}
 else if(type==='handover:remote'){const carrier=text(e.照料者||e.信使||e.商队,120);if(!carrier||!mentions(proof,carrier))return null;a.carrier=carrier;}
 else if(type==='train'){const skill=text(e.本领,100);if(!skill||!mentions(proof,skill))return null;a.skill=skill;a.ridingTraining=e.骑乘训练===true&&/上鞍|鞍具|骑乘/u.test(proof);a.ridingConsent=/愿意|接受|同意/u.test(proof);a.saddleVerified=/(?:装好|套好|系好|备妥|试配成功).{0,12}(?:鞍|鞍具|马鞍)|鞍具.{0,8}(?:妥当|就绪)/u.test(proof);}
 else if(type==='race:enter'){if(!text(e.赛事)||!mentions(proof,e.赛事))return null;a.race=e.赛事;}
 else if(type==='race:finish'){if(!['won','placed','completed','injured','disqualified'].includes(e.结果))return null;a.result=e.结果;}
 else if(!['race:withdraw','care:log'].includes(type))return null;
 return a;
}
function reconcile(next,prior,events,ctx={}){
 if(ctx.localCombat||prior?.当前遭遇?.战斗中||!ctx.message||!ctx.reply||!arr(events).some(e=>e?.类型==='手札事项'&&e.动作==='楚尔特生灵'))return next;
 const base=next,flat=arr(events),oldReceipts=new Set(store(prior).receipts),after=store(next);
 // A P8 fee already accepted on this floor consumes its native wallet difference.
 const p8Paid=after.receipts.some(id=>!oldReceipts.has(id)&&id.startsWith('p8-')&&flat.some(e=>e?.动作==='生灵伙伴'&&((e.费用??0)>0||arr(e.操作列表).some(x=>(x?.费用??0)>0))));
 const run=allowFee=>{let state=base,net=0;const seen=new Set();for(const [i,e] of flat.entries()){
   const a=eventAction(state,e,ctx,i);if(!a||(!allowFee&&(a.fee||a.prize)))continue;
   const key=[a.type,a.id||a.name,a.owner||'',a.proof].join('|');if(seen.has(key))continue;
   const r=apply(state,a,{confirmed:true,narrative:true,walletVerified:allowFee,floorKey:ctx.floorKey,deliveryVerified:a.deliveryVerified===true});
   if(r.ok&&!r.duplicate){state=r.state;net+=(a.fee??0)-(a.prize??0);seen.add(key);}
  }return {state,net};};
 const a=run(!p8Paid),delta=Number(prior?.主角?.金币)-Number(next?.主角?.金币);
 return a.net!==0&&(!Number.isSafeInteger(delta)||delta!==a.net)?run(false).state:a.state;
}
function shortContext(state,input){
 const msg=String(input??'');
 const local=where(state),chult=/楚尔特|尼安扎鲁港|CHULT|Chult|Nyanzaru/iu.test(local.region)||/^PN\d+/u.test(locationId(state));
 const rows=C()?.read?.(state)?.rows??[],p9Rows=rows.filter(r=>r.p9||ids.has(r.speciesId));
 const namedHits=p9Rows.filter(r=>r?.name&&normalize(r.name).length>=1&&mentions(msg,r.name));
 const fosterHits=p9Rows.filter(r=>r.p9?.custody&&['active','in_transit'].includes(r.p9.custody.status));
 const wantsRef=topic.test(msg)||namedHits.length>0||(pronounRef.test(msg)&&(chult||fosterHits.length>0));
 if(!wantsRef)return '';
 const relevant=(namedHits.length?namedHits:p9Rows.filter(r=>same(r.location,local)||['active','in_transit'].includes(r.p9?.custody?.status)||r.p9?.busy?.status==='active')).slice(0,6);
 if(!chult&&!relevant.length)return '';
 return '【楚尔特生灵当前事项】'+JSON.stringify(relevant.map(r=>({个体:r.id,称呼:r.name,物种:r.speciesName,身份:r.ownership,状态:r.assignment,所在:r.location,照管状态:r.p9?.custody?.status,约定:r.p9?.custody?.terms,主人:r.p9?.custody?.owner,当前安排:r.p9?.busy?.status==='active'?r.p9.busy.target:undefined,可参赛:raceEligibility(state,r).ok,本领:arr(r.skills).slice(0,6)})))+'\n'+
 '生命个体保留独立编号。远在剑湾询问受托幼兽或伙伴时也沿用同一记录。同名无法唯一分辨时自然确认一个问题。先叙事，真实取得主人许可、交接、支付或赛果才提交手札事项。代养不是拥有；试看恐龙不建档。'+
 '{类型:"手札事项",动作:"楚尔特生灵",操作:"care|rent|handover|handover:remote|transfer|train|race:enter|race:finish|race:withdraw|care:log",个体:"已有个体编号（新代养可空）",称呼:"名字",物种:"物种名",模板:"可选图鉴ID",主人:"实际委托/交还人",归还条件:"明确实际条件",期限分钟:实际约定,费用:实际已付,奖赏:实际到账,阶段:"蛋|幼体|少年|成年",孵化分钟:已确定的游戏时间,照料者:"实际照管人",照管处:"实际送达地点编号",本领:"已学会本领",骑乘训练:true,赛事:"实际赛事",结果:"won|placed|completed|injured|disqualified",依据:"逐字引述已完成结果的正文原句"}。'+
 '未发生、打算、询问不记。使用物种模板不授财产、鞍具、成长、战斗数值。想拥有代养生灵必须由原主人实际转让；跨城送还先用 handover:remote；实际交还保留同一身份。委托、货运、参赛不能同时亲自使用。';
}
function list(state){return (C()?.read?.(state)?.rows??[]).filter(r=>ids.has(r.speciesId)||!!r.p9);}
const api=Object.freeze({ids:()=>[...KEYS],validSpecies,setCatalog,loadCatalog,species,getSpecies,defaultProfile,where,locationId,localFacilities,availableForPersonal,availableForMount,availableForCombat,raceEligibility,guardP8Action,apply,reconcile,shortContext,list,claimsMessage,isCompanionTopic});
root.BG3P9Beasts=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);