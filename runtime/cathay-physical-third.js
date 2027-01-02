;((root)=>{
'use strict';
const req=(x,m)=>{if(!x)throw Error(m)},A=x=>Array.isArray(x)?x:[],O=x=>x&&typeof x==='object'&&!Array.isArray(x),cp=x=>JSON.parse(JSON.stringify(x)),int=(n,a=0,b=1e9)=>Number.isSafeInteger(n)&&n>=a&&n<=b,token=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9:_-]{0,179}$/.test(s);
const who=(s,k)=>k==='player'?s.主角:k?.startsWith('companion:')?s.同伴档案?.[k.slice(10)]:null;
const put=(s,k,a)=>k==='player'?{...s,主角:a}:{...s,同伴档案:{...s.同伴档案,[k.slice(10)]:a}};
const roster=s=>Object.fromEntries([['player',s.主角],...Object.entries(s.同伴档案||{}).map(([k,v])=>['companion:'+k,v])]);
const actual=(s,k)=>{const a=who(s,k);return a&&a.生命值?.当前>0&&(k==='player'||a.位置==='在队')};
const inv=(s,k,id)=>{const list=Object.entries(roster(s)).flatMap(([owner,a])=>[...A(a.关键物品).map(r=>({owner,r,slot:null})),...Object.entries(a.穿戴||{}).filter(([,v])=>v).map(([slot,r])=>({owner,r,slot}))]);const found=list.filter(x=>x.r.实例ID===id);return token(id)&&found.length===1&&found[0].owner===k?found[0]:null};
function time(s){const w=s.世界与场景,m=String(w?.具体时间?.钟点||'').match(/^([01]\d|2[0-3]):([0-5]\d)$/);req(m&&int(w.经过天数),'需明确原生日期与钟点');return w.经过天数*1440+Number(m[1])*60+Number(m[2]);}
function hash(s){let h=2166136261;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return (h>>>0).toString(16)}
const item=(n,id,source,extra={})=>({名称:n,数量:1,备注:'',实例ID:id,来源:source,...extra});
const FACE='种族·面符',TAIL='种族·狐尾化兵',HAND='种族·嵌装兵器手',WISH='种族·灵魂摄入';
function lockedItem(row){return row?.来源===TAIL||row?.来源===HAND||row?.来源===FACE&&row?.装备定义?.transferable===false}
function gearGuardActor(a,action,physical=false){
 const q=a?.震旦种族状态,rows=[...A(a?.关键物品),...Object.values(a?.穿戴||{}).filter(Boolean)],hit=rows.find(x=>x.实例ID===action.instanceId);
 if(physical)return null; // trusted internal config only, never request data.
 if(q?.form?.fox?.active===true&&['equip','unequip','transfer','switch','classify'].includes(action.op))return '九尾真身期间装备融入形态，不能更换或使用。';
 if(lockedItem(hit))return '这是种族实体，不经普通装备操作交易、丢弃或更换。';
 if(q?.refs?.embeddedArmor?.itemId&&(hit?.实例ID===q.refs.embeddedArmor.itemId||action.slot==='护甲'))return '嵌装甲须实际拆卸一小时，存活时不得强拆。';
 if(a?.种族来源?.ancestryId==='ct_construct'&&['heavy','light'].includes(a?.种族来源?.choices?.frame)&&action.slot==='护甲'&&['equip','unequip'].includes(action.op))return '机关人护甲须通过嵌装工序。';
 if(q?.effects?.embedJob)return '当前嵌甲工序尚未完成，不能改变相关装备。';
 if(q?.refs?.handWeapon?.instanceId&&['近战主手','远程主手'].includes(action.slot))return '兵器手占据真实手位。';
 return null;
}
function gearGuard(s,k,action,physical=false){return gearGuardActor(who(s,k),action,physical)}
function allowRevive(a,spellId){return !A(a?.状况).some(x=>x.来源===WISH&&x.名称==='灵魂摄入·复活限制')||spellId==='wish'||spellId==='祈愿术'}
function create(opts){
 const C=opts.core;req(C?.identity&&typeof opts.gear==='function','需正式种族身份和原生装备事务');
 const meta=(a)=>{const r=C.state(a);req(r,'种族状态未就绪');return r};
 const save=(s,k,m)=>put(s,k,{...who(s,k),震旦种族状态:m});
 const withReceipt=(s,k,m,id)=>{req(token(id),'缺独立操作凭证');m.receipts=[...new Set([...A(m.receipts),id])].slice(-120);return save(s,k,m)};
 const check=(s,k,c)=>{req((actual(s,k)||(c.newCreation===true&&c.nativeCreationAuthority===true&&who(s,k)?.生命值?.当前>0))&&C.identity(who(s,k))&&c.confirmed===true&&token(c.eventId),'需要合法持有者、实际动作及可信确认凭据');const m=meta(who(s,k));req(!A(m.receipts).includes(c.eventId),'该操作已结算');return m};
 const stored=(s,k,id)=>{const h=inv(s,k,id);req(h&&h.slot===null,'须实际持有唯一背包实例');return h.r};
 function append(s,k,r){req(token(r.实例ID)&&!Object.values(roster(s)).some(a=>[...A(a.关键物品),...Object.values(a.穿戴||{})].some(x=>x?.实例ID===r.实例ID)),'物品实例冲突');return put(s,k,{...who(s,k),关键物品:[...A(who(s,k).关键物品),r]})}
 function remove(s,k,id,n=1){const r=stored(s,k,id);req(int(n,1,r.数量),'材料数量不足');return put(s,k,{...who(s,k),关键物品:A(who(s,k).关键物品).flatMap(x=>x.实例ID!==id?[x]:x.数量>n?[{...x,数量:x.数量-n}]:[])})}
 const gear=(s,k,op,slot,id)=>opts.gear(s,k,{op,slot,instanceId:id});
 function unequip(s,k,slot){const r=who(s,k).穿戴?.[slot];return r?gear(s,k,'unequip',slot,r.实例ID):s}
 function template(a,id){
   req(token(id)&&typeof opts.template==='function','必须选择存在的普通武器模板');
   const t=opts.template(id);req(t&&t.id===id&&t.normal===true&&O(t.definition)&&t.definition.dice&&t.definition.kind&&t.definition.stat&&['单手武器','双手武器','远程武器'].includes(t.type),'不接受自造、魔法或无基础规则的武器');
   return t;
 }
 function equipNatural(s,k,source,id,t,slot){const r=item(t.name,id,source,{装备类型:t.type,装备定义:{...t.definition,transferable:false,enhancement:0},备注:source===TAIL?'化兵：视为魔法武器，无命中或伤害加值；不可交易、丢弃或复制。':'兵器手：同一只实际手位；仅当前形态。'});
   let n=append(s,k,r);n=gear(n,k,'equip',slot,id);req(inv(n,k,id)?.slot===slot,'原生手位不允许该武器');return n;}
 function clearNatural(s,k,id){const hit=inv(s,k,id);req(hit&&hit.r.数量===1&&[TAIL,HAND].includes(hit.r.来源),'原种族武器实例缺失或重复');let n=hit.slot?unequip(s,k,hit.slot):s;return remove(n,k,id)}
 function snapshot(a){return Object.fromEntries(Object.entries(a.穿戴||{}).filter(([,r])=>r?.实例ID).map(([slot,r])=>[slot,r.实例ID]))}
 function restore(s,k,prior){let n=s;for(const [slot,id] of Object.entries(prior||{})){const hit=inv(n,k,id);if(!hit||hit.slot!==null||who(n,k).穿戴?.[slot])continue;try{n=gear(n,k,'equip',slot,id)}catch{} }return n;}
 function tailToggle(s,k,c){
  const a=who(s,k),p=C.identity(a),m=check(s,k,c);
  req(p.ancestryId==='ct_qingqiu'&&a.等级>=3&&!m.form?.fox?.active&&c.nativeInteraction===true,'3级青丘狐、原身且实际物件交互');
  let next=s;const prior=m.refs.foxWeapon;
  if(prior?.active){next=clearNatural(next,k,prior.instanceId);next=restore(next,k,prior.previousEquipIds);if(c.mode==='restore'){m.refs.foxWeapon={active:false,instanceId:prior.instanceId,templateId:prior.templateId,slot:prior.slot,previousEquipIds:{}};return withReceipt(next,k,m,c.eventId)}}
  req(c.mode==='weapon','未选择合法化兵模板');const id=prior?.instanceId??'ct-tail-'+hash(k),selected=p.choices?.weapon??p.choices?.tailWeapon??p.choices?.weaponTemplate;
  req(c.templateId===(opts.resolveTemplateChoice?.(selected)??selected)||opts.authorizedTailTemplate?.(a,c.templateId)===true,'只能使用已选择的普通武器模板');
  const t=template(a,c.templateId),slot=t.type==='远程武器'?'远程主手':'近战主手',saved=snapshot(who(next,k));
  next=equipNatural(next,k,TAIL,id,t,slot);const displaced=Object.fromEntries(Object.entries(saved).filter(([key,v])=>who(next,k).穿戴?.[key]?.实例ID!==v));m.refs.foxWeapon={active:true,instanceId:id,templateId:t.id,slot,previousEquipIds:displaced};
  return withReceipt(next,k,m,c.eventId);
 }
 function handToggle(s,k,c){
  const a=who(s,k),p=C.identity(a),m=check(s,k,c);req(p.ancestryId==='ct_construct'&&p.frame==='heavy'&&Array.isArray(p.choices?.weapons)&&p.choices.weapons.length===2&&p.choices.weapons.map(v=>opts.resolveTemplateChoice?.(v)??v).includes(c.templateId)&&(c.nativeInteraction===true||(c.newCreation===true&&c.nativeCreationAuthority===true))&&opts.component?.(a)==='兵器手','需南皋兵器手合法初始双模板和物件交互');
  const t=template(a,c.templateId);req(t.type==='单手武器'||t.type==='远程武器','兵器手仅单手模板');req(!t.definition.twoHanded&&!t.definition.requiresBothHands,'无法装入需双手的武器');
  let next=s;const id=m.refs.handWeapon?.instanceId??'ct-hand-'+hash(k);if(m.refs.handWeapon?.instanceId)next=clearNatural(next,k,id);else{for(const slot of ['近战主手','远程主手'])if(who(next,k).穿戴?.[slot])next=unequip(next,k,slot);}
  const slot=t.type==='远程武器'?'远程主手':'近战主手';req(!who(next,k).穿戴?.[slot],'需实际腾出兵器手，不可夹带第三只手');
  next=equipNatural(next,k,HAND,id,t,slot);m.refs.handWeapon={instanceId:id,slot,templateId:t.id};return withReceipt(next,k,m,c.eventId);
 }
 // Form HP belongs to core/combat. Keep equipment in its single original location, suppress it via form gate.
 function formGear(s,k,c){
   const a=who(s,k),p=C.identity(a),m=check(s,k,c);req(p.ancestryId==='ct_qingqiu'&&a.等级>=20&&c.nativeFormCommitted===true,'须原生九尾真身完成收据');
   if(c.mode==='enter'){req(m.form?.fox?.active===true,'核心形态尚未激活');req(Object.values(snapshot(a)).every(id=>m.form.fox.disabledEquipmentIds.includes(id)),'核心形态未禁用当前实际装备')}
   else if(c.mode==='restore'){req(m.form?.fox?.active!==true,'核心尚未恢复原身')}
   else throw Error('无效形态装备动作');
   return withReceipt(s,k,m,c.eventId);
 }
 function armorStart(s,k,c){
  const a=who(s,k),p=C.identity(a),m=check(s,k,c);req(p.ancestryId==='ct_construct'&&['heavy','light'].includes(p.frame)&&!s.当前遭遇?.战斗中&&!m.effects.embedJob,'需工坊/奇巧机关人及无进行中工序');
  req(['install','remove'].includes(c.mode)&&c.actualContact===true&&token(c.sceneId)&&opts.sceneId?.(s)===c.sceneId,'需同场景实际连续接触甲具');
  const h=inv(s,k,c.itemId);req(h&&opts.isArmor?.(a,h.r)===true&&opts.armorProficient?.(a,h.r)===true,'仅实际存在且熟练护甲可嵌装');
  req(c.mode==='install'&&!h.slot&&!a.穿戴?.护甲&&!m.refs.embeddedArmor?.itemId||c.mode==='remove'&&h.slot==='护甲'&&m.refs.embeddedArmor?.itemId===c.itemId,'换甲须先完成拆卸');
  m.effects.embedJob={mode:c.mode==='install'?'equip':'unequip',itemId:c.itemId,sceneId:c.sceneId,startMinute:time(s),readyMinute:time(s)+60,contactContinuous:true,progress:0};return withReceipt(s,k,m,c.eventId);
 }
 function armorTick(s,k,c){
  const a=who(s,k),m=check(s,k,c),w=m.effects.embedJob;
  req(w&&c.nativeTimeSettled===true&&token(c.sceneId)&&c.sceneId===w.sceneId&&opts.sceneId?.(s)===w.sceneId,'需当前真实、同场景时间推进收据');
  if(c.interrupted===true){delete m.effects.embedJob;return withReceipt(s,k,m,c.eventId)}
  req(c.actualContact===true&&int(c.contactMinutes,0,60)&&time(s)===w.startMinute+w.progress+c.contactMinutes,'未证明持续接触经过该段实际时间');
  w.progress+=c.contactMinutes;let next=s;if(w.progress>=60){const h=inv(s,k,w.itemId);req(h&&opts.isArmor?.(a,h.r)&&opts.armorProficient?.(a,h.r),'护甲丢失或资格变更');
   if(w.mode==='equip'){req(!h.slot&&!a.穿戴?.护甲,'装备位发生变化，不能暗中换甲');next=gear(s,k,'equip','护甲',w.itemId);m.refs.embeddedArmor={itemId:w.itemId}}
   else{req(h.slot==='护甲'&&m.refs.embeddedArmor?.itemId===w.itemId,'原嵌甲已变化');next=gear(s,k,'unequip','护甲',w.itemId);delete m.refs.embeddedArmor}
   delete m.effects.embedJob;
  }return withReceipt(next,k,m,c.eventId);
 }
 function talismanGrant(s,k,c){
  const a=who(s,k),p=C.identity(a),m=check(s,k,c);req(p.ancestryId==='ct_jiangshi'&&p.initialControlState==='bound'&&c.newCreation===true&&c.nativeCreationAuthority===true,'仅被控制者最终建角');
  if(m.refs.faceTalisman?.itemId)return s;
  const face='ct-face-'+hash(k),spare='ct-spare-'+hash(k+'|'+c.eventId),next=append(append(s,k,item('面符',face,FACE,{备注:'附着于面部，普通交易禁止。',装备定义:{transferable:false}})),k,item('备用符',spare,FACE));
  m.refs.faceTalisman={itemId:face,status:'attached'};return withReceipt(next,k,m,c.eventId);
 }
 function talismanLose(s,k,c){
  const a=who(s,k),m=check(s,k,c),id=m.refs.faceTalisman?.itemId;
  req(C.identity(a)?.controlState==='bound'&&m.refs.faceTalisman?.status==='attached'&&token(id)&&c.nativeAction===true,'无实际附着面符或原生动作');
  const r=stored(s,k,id);req(r.来源===FACE,'面符实例不符');let next=s;
  if(c.mode==='tear'){req(c.adjacent===true&&c.contestSuccess===true&&int(c.attackerTotal,-50,100)&&int(c.defenderTotal,-50,100)&&c.attackerTotal>c.defenderTotal,'必须相邻、真实巧手对抗，平手守方胜');req(c.holderId&&c.holderId!==k&&actual(s,c.holderId),'无法将完整符交给未登记撕符者，保留原状');next=remove(s,k,id);next=append(next,c.holderId,{...r,备注:'完整撕下面符，待贴回。',装备定义:{transferable:false}});}
  else if(c.mode==='burn'){req(c.actualWearHit===true&&c.fireDamage>0&&Number.isFinite(c.fireDamage),'需直接火焰击中符或明确范围伤及穿戴物实体');next=remove(s,k,id);m.refs.faceTalisman={itemId:null,status:'burned'}}
  else throw Error('无效符纸事件');
  if(c.mode==='tear')m.refs.faceTalisman={itemId:id,status:'detached'};let x=who(next,k);x={...x,状况:[...A(x.状况).filter(z=>!(z.名称==='麻痹'&&z.来源===FACE)),{名称:'麻痹',来源:FACE,结束:'DM确认',说明:'面符脱落或烧毁'}]};next=put(next,k,x);return withReceipt(next,k,m,c.eventId);
 }
 function talismanRestore(s,k,c){
  const m=check(s,k,c);req(C.identity(who(s,k))?.controlState==='bound'&&['detached','burned'].includes(m.refs.faceTalisman?.status)&&c.nativeAction===true&&c.withinFive===true&&actual(s,c.holderId),'需要5尺内可行动者真实贴符动作');
  const r=stored(s,c.holderId,c.itemId);req(r.来源===FACE&&(r.实例ID===m.refs.faceTalisman?.itemId||r.名称==='备用符'),'须原完整面符或真实备用符');
  let next=remove(s,c.holderId,r.实例ID);next=append(next,k,{...r,名称:'面符',备注:'附着于面部，普通交易禁止。',装备定义:{transferable:false}});
  m.refs.faceTalisman={itemId:r.实例ID,status:'attached'};const a=who(next,k);next=put(next,k,{...a,状况:A(a.状况).filter(z=>!(z.名称==='麻痹'&&z.来源===FACE))});return withReceipt(next,k,m,c.eventId);
 }
 function talismanCraft(s,k,c){
  const a=who(s,k),p=C.identity(a),m=check(s,k,c);req(p.ancestryId==='ct_jiangshi'&&p.controlState==='bound'&&c.nativeShortRestReceipt===true&&token(c.restId)&&m.refs.lastTalismanRest!==c.restId,'仅实际完成一次短休，以纸墨制造一张');
  const paper=stored(s,k,c.paperId),ink=stored(s,k,c.inkId);req(c.paperId!==c.inkId&&/^(纸|纸张|符纸)$/.test(paper.名称)&&/^(墨|墨水|墨汁)$/.test(ink.名称),'需不同真实纸墨材料实例');
  let n=remove(remove(s,k,c.paperId),k,c.inkId);n=append(n,k,item('备用符','ct-spare-'+hash(k+'|'+c.eventId),FACE));m.refs.lastTalismanRest=c.restId;return withReceipt(n,k,m,c.eventId);
 }
  function essenceInit(s,k,c){
  const a=who(s,k),p=C.identity(a),m=check(s,k,c);req(p.ancestryId==='ct_jiangshi'&&c.newCreation===true&&c.nativeCreationAuthority===true,'只在创角实际时间初始化精华周期');if(int(m.calendar.essenceStartMinute))return s;
  const minute=time(s);m.calendar.essenceStartMinute=minute;m.calendar.lastEssenceMinute=minute;m.calendar.lastEssenceCheckDay=7;return withReceipt(s,k,m,c.eventId);
 }
 function essenceTick(s,k,c){
  const a=who(s,k),p=C.identity(a),m=check(s,k,c);req(p.ancestryId==='ct_jiangshi'&&c.nativeClockSettled===true&&int(m.calendar.lastEssenceMinute)&&int(m.calendar.lastEssenceCheckDay,7),'需真实游戏时钟及旧周期初始化');
  const elapsed=Math.floor((time(s)-m.calendar.lastEssenceMinute)/1440),last=m.calendar.lastEssenceCheckDay;
  req(elapsed>=0&&int(elapsed,0,36500),'游戏时钟不能倒流');
  if(elapsed<=last)return s;
  req(typeof opts.essenceSave==='function'&&typeof opts.addExhaustion==='function','真实体质豁免或力竭结算未接入');
  let next=s;
  for(let day=Math.max(8,last+1);day<=elapsed;day++){
   const r=opts.essenceSave(next,k,11+day-8,day);
   req(r&&typeof r.passed==='boolean'&&r.state,'未实际执行每日体质豁免');
   next=r.state;if(!r.passed){next=opts.addExhaustion(next,k,1);req(next,'未完成原生力竭结算')}
   m.calendar.lastEssenceCheckDay=day;
  }
  return withReceipt(next,k,m,c.eventId);
 }
 function previewSoul(s,k,targetId){
   const a=who(s,k),p=C.identity(a);
   if(!actual(s,k)||p?.ancestryId!=='ct_jiangshi'||targetId===k||!token(targetId)||typeof opts.resolveSoulTarget!=='function')return null;
   const t=opts.resolveSoulTarget(s,targetId,k);
   if(!t||t.id!==targetId||t.hp!==0||t.down!==true||t.dead!==false||t.living!==true||!['类人生物','野兽','巨人','精类','龙类','邪魔','天界','元素','异怪','怪兽','植物','泥怪'].includes(t.creatureType)||!Number.isFinite(t.distanceFt)||t.distanceFt<0||t.distanceFt>5||!token(t.deathToken))return null;
   return {targetId,displayName:t.name??targetId,confirmKey:'ct-soul-'+hash(k+'|'+targetId+'|'+t.deathToken+'|'+time(s)),death:true,wishOnly:true,warning:'目标将死亡且只能由祈愿术复活；取消没有任何消耗。'};
 }
 function soulConsume(s,k,c){
   const m=check(s,k,c),v=previewSoul(s,k,c.targetId);req(v&&v.confirmKey===c.confirmKey&&c.nativeActionCommitted===true&&c.playerConfirmed===true,'必须先显示同一目标的不可逆结果，并由玩家二次确认及实际动作收据');
   req(typeof opts.killSoulTarget==='function'&&typeof opts.soulDeathCommitted==='function'&&typeof opts.clearExhaustion==='function','缺少原实体死亡/复活限制/力竭结算入口');
   let next=opts.killSoulTarget(s,c.targetId,k,{source:WISH,wishOnly:true,receipt:c.eventId});req(next&&opts.soulDeathCommitted(next,c.targetId,c.eventId)===true,'原对象未记录真实死亡并限制复活');
   next=opts.clearExhaustion(next,k);req(next,'摄取者未完成原生力竭还原');if(typeof opts.restoreAppearance==='function')next=opts.restoreAppearance(next,k);
   m.calendar.lastEssenceMinute=time(next);m.calendar.lastEssenceCheckDay=7;m.refs.soulTargetIds=[...new Set([...A(m.refs.soulTargetIds),c.targetId])];
   return withReceipt(next,k,m,c.eventId);
 }
 function zombieReleaseControl(s,k,c){
 const a=who(s,k),m=check(s,k,c);req(C.identity(a)?.controlState==='bound'&&c.controlReleaseActual===true,'须玩家明确确认实际解除控制');
 const q=C.apply(a,{type:'zombieReleaseControl',id:c.eventId},{confirmed:true,controlReleaseActual:true});req(q.ok,q.reason||'解除控制失败');
 const f=m.refs.faceTalisman,itemId=f?.itemId;let n=put(s,k,{...q.actor,状况:A(q.actor.状况).filter(z=>!(z.名称==='麻痹'&&z.来源===FACE))});
 if(itemId){for(const [hk,ha] of Object.entries(roster(n))){if(inv(n,hk,itemId)?.slot===null){n=put(n,hk,{...ha,关键物品:A(ha.关键物品).map(r=>r.实例ID===itemId?{...r,备注:'旧控制已解除；未附着。',装备定义:{...r.装备定义,transferable:true}}:r)});break}}}
 return withReceipt(n,k,meta(who(n,k)),c.eventId);
 }
 function zombieAcceptControl(s,k,c){
 const a=who(s,k);check(s,k,c);req(C.identity(a)?.controlState==='free'&&c.contractActive===true&&actual(s,c.holderId),'须玩家明确确认新契约已经实际生效及真实持符者');
 const r=stored(s,c.holderId,c.itemId);req(r.数量===1&&['面符','备用符'].includes(r.名称)&&(r.来源===FACE||r.装备定义?.transferable!==false),'须唯一实际控制面符或备用符');
 const q=C.apply(a,{type:'zombieAcceptControl',itemId:r.实例ID,id:c.eventId},{confirmed:true,contractActive:true,faceAttachedActual:true,actualItemId:r.实例ID});req(q.ok,q.reason||'重新受控失败');
 let n=remove(s,c.holderId,r.实例ID);const current=who(n,k);n=put(n,k,{...current,震旦种族状态:C.state(q.actor),状况:A(current.状况).filter(z=>!(z.名称==='麻痹'&&z.来源===FACE))});
 n=append(n,k,{...r,名称:'面符',来源:FACE,备注:'附着于面部，普通交易禁止。',装备定义:{...r.装备定义,transferable:false}});return withReceipt(n,k,meta(who(n,k)),c.eventId);
 }
 const ops={tailToggle,handToggle,formGear,armorStart,armorTick,talismanGrant,talismanLose,talismanRestore,talismanCraft,essenceInit,essenceTick,soulConsume,zombieReleaseControl,zombieAcceptControl};
 function transact(s,k,op,c){try{req(ops[op],'未知物品事务');return {ok:true,state:ops[op](s,k,c??{})}}catch(e){return {ok:false,state:s,error:String(e.message||e)}}}
 function view(s,k){
  const a=who(s,k),p=C.identity(a);if(!p)return null;const m=meta(a);let minute=null;try{minute=time(s)}catch{}
  const bag=A(a.关键物品).filter(x=>inv(s,k,x.实例ID)?.slot===null),calendar=m.calendar??{},days=minute===null||!int(calendar.lastEssenceMinute)?null:Math.floor((minute-calendar.lastEssenceMinute)/1440);
  const restoreCandidates=[],acceptCandidates=[];if(p.controlState==='free'){for(const [hk,ha] of Object.entries(roster(s))){if(!actual(s,hk))continue;for(const r of A(ha.关键物品))if(r.数量===1&&['面符','备用符'].includes(r.名称)&&(r.来源===FACE||r.装备定义?.transferable!==false)&&inv(s,hk,r.实例ID)?.slot===null)acceptCandidates.push({holderId:hk,itemId:r.实例ID,name:(hk==='player'?'主角':hk.slice(10))+' · '+r.名称});}}
  if(p.controlState==='bound'&&['detached','burned'].includes(m.refs.faceTalisman?.status)){
   for(const [hk,ha] of Object.entries(roster(s))){if(!actual(s,hk))continue;for(const r of A(ha.关键物品))if(r.来源===FACE&&(r.实例ID===m.refs.faceTalisman?.itemId||r.名称==='备用符')&&inv(s,hk,r.实例ID)?.slot===null)restoreCandidates.push({holderId:hk,itemId:r.实例ID,name:(hk==='player'?'主角':hk.slice(10))+' · '+r.名称});}
  }
  const paper=bag.find(x=>/^(纸|纸张|符纸)$/.test(x.名称)),ink=bag.find(x=>x.实例ID!==paper?.实例ID&&/^(墨|墨水|墨汁)$/.test(x.名称));
  const shortRestId=m.lastRest?.short??null,canCraftTalisman=p.controlState==='bound'&&!!shortRestId&&m.refs.lastTalismanRest!==shortRestId&&!!paper&&!!ink;
  const skinTarget=p.ancestryId==='ct_construct'&&p.choices?.module==='肌肤移植'&&typeof p.choices.appearance==='string'?p.choices.appearance:null;
  const canApplySkin=!!skinTarget&&a.身体资料?.外貌锁定!==true&&String(a.外貌??'').trim()!==skinTarget;
  return {actorId:k,controlState:p.controlState??null,acceptCandidates,foxWeapon:m.refs.foxWeapon??null,form:m.form?.fox??null,handWeapon:m.refs.handWeapon??null,embeddedArmor:m.refs.embeddedArmor??null,embedJob:m.effects.embedJob??null,armorCandidates:bag.filter(x=>opts.isArmor?.(a,x)&&opts.armorProficient?.(a,x)).map(x=>({id:x.实例ID,name:x.名称})),faceTalisman:m.refs.faceTalisman??null,spareTalismans:bag.filter(x=>x.名称==='备用符'&&x.来源===FACE).map(x=>({id:x.实例ID,name:x.名称})),restoreCandidates,canCraftTalisman,craftMaterials:paper&&ink?{paperId:paper.实例ID,inkId:ink.实例ID,restId:shortRestId}:null,skinTarget,canApplySkin,minute,essence:days===null?null:{elapsedDays:days,nextCheckDay:Math.max(8,(calendar.lastEssenceCheckDay??7)+1),nextDC:11+Math.max(0,(calendar.lastEssenceCheckDay??7)+1-8),nextAt:calendar.lastEssenceMinute+Math.max(8,(calendar.lastEssenceCheckDay??7)+1)*1440}};
 }
 function initialGrant(s,k,eventId){
  const a=who(s,k),p=C.identity(a);if(!p)return {ok:true,state:s};if(!token(eventId))return {ok:false,state:s,error:'缺创建收据'};
  let n=s;const use=(op,extra)=>{const r=transact(n,k,op,{confirmed:true,newCreation:true,nativeCreationAuthority:true,eventId:'ct-init-'+hash(eventId+'|'+k+'|'+op),...extra});if(!r.ok)throw Error(r.error);n=r.state;};
  try{
   let m=meta(a);
   if(p.ancestryId==='ct_jiangshi'){
    if(!int(m.calendar.essenceStartMinute))use('essenceInit',{});
    m=meta(who(n,k));if(p.initialControlState==='bound'&&!m.refs.faceTalisman)use('talismanGrant',{});
   }
   if(p.frame==='heavy'&&opts.component?.(a)==='兵器手'&&!m.refs.handWeapon){
    const raw=p.choices?.weapons?.[0],selected=opts.resolveTemplateChoice?.(raw)??raw;
    use('handToggle',{templateId:selected});
   }
   return {ok:true,state:n};
  }catch(e){return {ok:false,state:s,error:String(e.message||e)}}
 }
 return {transact,gearGuard,gearGuardActor,allowRevive,inv,time,snapshot,previewSoul,view,initialGrant};
}
const api={create,gearGuard,gearGuardActor,allowRevive};root.BG3CathayPhysicalThird=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);