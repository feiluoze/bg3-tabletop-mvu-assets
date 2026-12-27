/* P7 campaign continuity. Pure, no inventory, XP, clock, or party writes. */
(function(root,factory){
 const api=factory(root); if(typeof module==='object'&&module.exports)module.exports=api; if(root)root.BG3P7Campaign=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k),obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),arr=x=>Array.isArray(x)?x:[],clone=x=>JSON.parse(JSON.stringify(x));
 const str=(x,n=512)=>typeof x==='string'?x.trim().slice(0,n):'';
 const validId=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:@/-]{0,127}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
 const ids=x=>[...new Set(arr(x).filter(validId))], lookup=(o,k)=>validId(k)&&own(o,k)?o[k]:undefined;
 const dict=x=>Object.fromEntries(Object.entries(obj(x)?x:{}).filter(([k,v])=>validId(k)&&obj(v)).map(([k,v])=>[k,clone(v)]));
 const chapterCampaign=chapter=>/^OOTA-(0[1-9]|1[0-7])$/.test(chapter||'')?'OOTA':chapter;
 const cidValid=x=>x==='OOTA'||/^LOCAL-0[1-3]$/.test(x||'')||/^CUSTOM-[A-Za-z0-9_.-]+$/.test(x||'');
 const active=r=>r&&r.status==='active', statusList=['active','paused','abandoned','completed'];
 const allowedEvidence=['witness','site','item','result','player','receipt'];
 const contentOf=ctx=>obj(ctx?.content)?ctx.content:obj(root.BG3P7Content)?root.BG3P7Content:{};
 function normalize(raw){
   const s=obj(raw)?raw:{},campaigns=dict(s.campaigns);
   for(const [k,v] of Object.entries(campaigns)){
     if(!cidValid(k)||!statusList.includes(v.status)){delete campaigns[k];continue;}
     for(const key of ['facts','scenes','party','custody','customScenes','customFacts','receipts'])v[key]=dict(v[key]);
     v.knownEntries=ids(v.knownEntries);v.recent=arr(v.recent).filter(x=>obj(x)&&validId(x.eventId)).slice(-12);
   }
   return {version:1,campaigns,processed:dict(s.processed),nativeReceipts:dict(s.nativeReceipts)};
 }
 const equal=(a,b)=>{if(a===b)return true;if(!a||!b||typeof a!==typeof b||typeof a!=='object'||Array.isArray(a)!==Array.isArray(b))return false;const ak=Object.keys(a),bk=Object.keys(b);return ak.length===bk.length&&ak.every(k=>own(b,k)&&equal(a[k],b[k]));};
 const exact=(o,allowed)=>obj(o)&&Object.keys(o).every(k=>allowed.includes(k));
 function validateStore(s){
   try{
     if(!obj(s)||!equal(s,normalize(s)))return false;
     for(const [cid,r] of Object.entries(s.campaigns)){
       if(!exact(r,['status','mode','name','facts','scenes','party','custody','receipts','customScenes','customFacts','knownEntries','recent','currentSceneId','outcome','beforePause','completionEvidence'])||!['classic','local','old'].includes(r.mode)||typeof r.name!=='string'||typeof r.currentSceneId!=='string'||typeof r.outcome!=='string')return false;
       for(const f of Object.values(r.facts))if(!exact(f,['active','known','evidence','endEvidence'])||typeof f.active!=='boolean'||typeof f.known!=='boolean'||!Array.isArray(f.evidence)||!f.evidence.every(e=>exact(e,['kind','ref','summary','eventId'])&&allowedEvidence.includes(e.kind)&&validId(e.ref)&&validId(e.eventId)&&typeof e.summary==='string'))return false;
       for(const v of Object.values(r.scenes))if(!exact(v,['visits','results','lastEventId'])||!Number.isSafeInteger(v.visits)||v.visits<1||!Array.isArray(v.results)||!validId(v.lastEventId))return false;
       for(const [id,v] of Object.entries(r.custody))if(!['held','returned'].includes(v.status)||!validId(v.itemId)||!validId(v.custodianId)||!Number.isSafeInteger(v.quantity)||v.quantity<1||!validId(v.receiptId)||!validId(v.eventId)||(v.status==='returned'&&!validId(v.returnReceiptId)))return false;
       for(const v of Object.values(r.party))if(!['split','lost','rejoined'].includes(v.status)||!validId(v.placeId)||!validId(v.receiptId)||!validId(v.eventId))return false;
       for(const v of Object.values(r.receipts))if(!exact(v,['kind','eventId','encounterId','summary'])||!validId(v.eventId)||!own(s.processed,v.eventId)||typeof v.kind!=='string'||typeof v.summary!=='string')return false;
       for(const [id,v] of Object.entries(r.customScenes))if(v.id!==id||v.campaignId!==cid||!id.startsWith('CUSTOM-'))return false;
       for(const [id,v] of Object.entries(r.customFacts))if(v.id!==id||v.campaignId!==cid||!id.startsWith('custom.'))return false;
     }
     for(const x of Object.values(s.processed))if(!cidValid(x.campaignId)||!own(s.campaigns,x.campaignId)||typeof x.type!=='string')return false;
     for(const x of Object.values(s.nativeReceipts))if(!cidValid(x.campaignId)||!own(s.campaigns,x.campaignId)||!validId(x.eventId)||!own(s.processed,x.eventId))return false;
     return true;
   }catch{return false;}
 }
 function records(ctx,s){
   const data=contentOf(ctx),chapterMap={},factMap={},sceneMap={},entryMap={};
   for(const r of arr(data.adventure))if(obj(r)&&validId(r.id)&&cidValid(chapterCampaign(r.id)))chapterMap[r.id]=r;
   for(const r of arr(data.facts))if(obj(r)&&validId(r.id))factMap[r.id]=r;
   for(const r of arr(data.scenes))if(obj(r)&&validId(r.id)&&validId(r.chapter)&&own(chapterMap,r.chapter))sceneMap[r.id]=r;
   for(const r of arr(data.entries))if(obj(r)&&validId(r.id))entryMap[r.id]=r;
   for(const [k,v] of Object.entries(s.campaigns)){
     for(const [id,r] of Object.entries(v.customScenes))if(id===r.id&&r.campaignId===k)sceneMap[id]=r;
     for(const [id,r] of Object.entries(v.customFacts))if(id===r.id&&r.campaignId===k)factMap[id]=r;
   }
   return {data,chapterMap,factMap,sceneMap,entryMap};
 }
 const sceneCid=s=>s.campaignId||chapterCampaign(s.chapter),sceneKeys=(reg,cid)=>Object.values(reg.sceneMap).filter(s=>sceneCid(s)===cid);
 function catalog(content){
   const reg=records({content},normalize());
   return ['OOTA','LOCAL-01','LOCAL-02','LOCAL-03'].map(id=>{
     const chapters=Object.values(reg.chapterMap).filter(r=>chapterCampaign(r.id)===id),scenes=sceneKeys(reg,id);
     return {id,name:id==='OOTA'?'逃离深渊':str(chapters[0]?.name,80)||'地方冒险',available:scenes.length>0,chapterCount:chapters.length,sceneCount:scenes.length};
   });
 }
 function placeSet(reg,ctx){
   const raw=ctx?.currentPlaceId;if(!validId(raw))return new Set();
   const found=new Set([raw]);
   for(const p of arr(reg.data.places)){
     if(!obj(p))continue;
     const linked=ids([p.id,p.mapId,p.entityId,p.originalMapId,p.locationId,p.originalId,...arr(p.mapIds)]);
     if(linked.includes(raw))for(const id of linked)found.add(id);
   }
   return found;
 }
 function allowedScope(def,cid){
   if(!def)return false;const scope=def.campaignId||def.campaign||def.scope;
   if(!scope||scope==='global'||scope==='全局')return true;
   const list=Array.isArray(scope)?scope:String(scope).split(/[|,]/).map(x=>x.trim());
   return list.some(x=>x===cid||chapterCampaign(x)===cid);
 }
 const isTrue=(rec,id)=>lookup(rec.facts,id)?.active===true,isKnown=(rec,id)=>isTrue(rec,id)&&lookup(rec.facts,id)?.known===true;
 function eligible(scene,rec,reg,ctx,{requirePlace=true,known=false}={}){
   if(!active(rec)||!scene)return false;
   if(arr(scene.exclude).some(id=>isTrue(rec,id)))return false;
   const groups=arr(scene.anyOf);
   if(groups.length&&!groups.some(g=>Array.isArray(g)&&g.every(id=>validId(id)&&(known?isKnown(rec,id):isTrue(rec,id)))))return false;
   if(requirePlace&&arr(scene.places).length){
     const p=placeSet(reg,ctx);if(!scene.places.some(id=>p.has(id)))return false;
   }
   return true;
 }
 function evidenceOf(a){const e=a.evidence;if(!obj(e)||!allowedEvidence.includes(e.kind)||!validId(e.ref))return null;return {kind:e.kind,ref:e.ref,summary:str(e.summary,350)};}
 const fresh=(mode,name)=>({status:'active',mode,name,facts:{},scenes:{},party:{},custody:{},receipts:{},customScenes:{},customFacts:{},knownEntries:[],recent:[],currentSceneId:'',outcome:'',beforePause:''});
 const confirmed=(a,ctx)=>{
   if(a.confirmed!==true||!validId(a.eventId))return false;
   const list=ctx?.confirmedEventIds;if(list instanceof Set)return list.has(a.eventId);if(Array.isArray(list))return list.includes(a.eventId);return list===undefined||list===null;
 };
 const receiptOk=(ctx,kind,ref)=>validId(ref)&&!!(ctx?.nativeReceiptIds||ctx?.nativeReceipts)&&(!ctx?.nativeReceiptIds||((ctx.nativeReceiptIds instanceof Set)?ctx.nativeReceiptIds.has(ref):arr(ctx.nativeReceiptIds).includes(ref)))&&(!ctx?.nativeReceipts||lookup(ctx.nativeReceipts,ref)?.kind===kind);
 function reduce(raw,a,ctx={}){
   const original=normalize(raw),fail=error=>({ok:false,state:original,error});
   if(!obj(a)||!confirmed(a,ctx))return fail('尚未确认实际行动');
   if(own(original.processed,a.eventId))return {ok:true,state:original,duplicate:true};
   if(!validateStore(original))return fail('冒险记录需要检查');
   const s=clone(original),reg=records(ctx,s),cid=a.campaignId;
   if(!cidValid(cid))return fail('无效的冒险编号');
   let rec=lookup(s.campaigns,cid),effect;
   const needEvidence=()=>evidenceOf(a),requireActive=()=>active(rec);
   const lifecycleKeys=new Set(['oota.enabled','oota.paused','oota.entry.classic','oota.entry.local','oota.entry.veteran','local1.active','local2.active','local3.active']);
   const localActive=cid.startsWith('LOCAL-')?'local'+Number(cid.slice(-2))+'.active':'';
   const lifecycleEvidence={kind:'player',ref:a.eventId,summary:'玩家明确选择'};
   const setLifecycle=(id,on)=>{
     if(!id||!lookup(reg.factMap,id))return;
     if(on)stampFact(id,true,lifecycleEvidence);
     else if(isTrue(rec,id)){const f=rec.facts[id];f.active=false;f.endEvidence={...lifecycleEvidence,eventId:a.eventId};}
   };
   const gearReturned=()=>{
     const expected=ids(ctx.classicGearCustodyIds);
     return rec?.mode==='classic'&&expected.length>0&&expected.every(id=>{
       const held=lookup(rec.custody,id);
       return held?.status==='returned'&&lookup(s.nativeReceipts,held.receiptId)?.kind==='inventory'&&lookup(s.nativeReceipts,held.returnReceiptId)?.kind==='inventory';
     });
   };
   const canSetFact=(id)=>!lifecycleKeys.has(id)&& (id!=='oota.gear.retrieved'||gearReturned());
   const updateRecent=(label)=>{rec.recent.push({eventId:a.eventId,label:str(label,160)});rec.recent=rec.recent.slice(-12);};
   const stampFact=(id,known,evidence)=> {
     if(!validId(id)||!allowedScope(lookup(reg.factMap,id),cid)||!evidence)return false;
     const def=lookup(reg.factMap,id),prior=lookup(rec.facts,id);
     if(known===true&&def.visibility==='secret'&&evidence.kind==='player'&&prior?.known!==true)return false;
     rec.facts[id]={active:true,known:prior?.known===true||known===true,evidence:[...arr(prior?.evidence),{...evidence,eventId:a.eventId}].slice(-30)};return true;
   };
   const useReceipt=(kind,ref)=>{
     if(!receiptOk(ctx,kind,ref)||own(s.nativeReceipts,ref))return false;
     s.nativeReceipts[ref]={campaignId:cid,kind,eventId:a.eventId};return true;
   };
   switch(a.type){
    case 'activate':{
     if(rec)return fail('此冒险已有记录，可以从旧记录继续');
     if(cid.startsWith('CUSTOM-'))return fail('请先创建自定义冒险');
     if(!sceneKeys(reg,cid).length)return fail('该冒险资料尚未就绪');
     if(!['local','classic','old'].includes(a.mode))return fail('请选择接入方式');
     if(a.mode==='classic'&&(cid!=='OOTA'||ctx.isNewCharacter!==true||ctx.allowClassic!==true))return fail('经典被俘需新角色明确选择');
     rec=fresh(a.mode,cid==='OOTA'?'逃离深渊':str(reg.chapterMap[cid]?.name,80));s.campaigns[cid]=rec;
     if(cid==='OOTA'){setLifecycle('oota.enabled',true);setLifecycle('oota.entry.'+(a.mode==='old'?'veteran':a.mode),true);}else setLifecycle(localActive,true);
     effect={kind:'activated',mode:a.mode};updateRecent('开启冒险');break;
    }
    case 'createCustom':{
     if(!cid.startsWith('CUSTOM-')||rec||!str(a.name,100))return fail('自定义冒险名称或编号不合法');
     rec=fresh('local',str(a.name,100));s.campaigns[cid]=rec;updateRecent('开启自定义冒险');break;
    }
    case 'pause':{
     if(!active(rec))return fail('当前没有进行中的冒险');
     rec.status='paused';rec.beforePause=rec.currentSceneId;if(cid==='OOTA')setLifecycle('oota.paused',true);updateRecent('搁置冒险');break;
    }
    case 'resume':{
     if(!rec||!['paused','abandoned'].includes(rec.status))return fail('当前冒险不能继续');
     rec.status='active';if(cid==='OOTA'){setLifecycle('oota.enabled',true);setLifecycle('oota.paused',false);}else setLifecycle(localActive,true);updateRecent('继续冒险');effect={kind:'resume',preserveHistory:true};break;
    }
    case 'leave':{
     if(!rec||!['active','paused'].includes(rec.status))return fail('没有可退出的冒险');
     rec.status='abandoned';if(cid==='OOTA'){setLifecycle('oota.enabled',false);setLifecycle('oota.paused',false);}else setLifecycle(localActive,false);rec.outcome=str(a.outcome,350);updateRecent('离开冒险');break;
    }
    case 'complete':{
     if(!requireActive()||!needEvidence()||!str(a.outcome,350))return fail('须确认实际结局');
     rec.status='completed';if(cid==='OOTA'){setLifecycle('oota.enabled',false);setLifecycle('oota.paused',false);}else setLifecycle(localActive,false);rec.outcome=str(a.outcome,350);rec.completionEvidence=needEvidence();updateRecent('冒险告一段落');break;
    }
    case 'fact':{
     if(!requireActive()||!canSetFact(a.factId)||!stampFact(a.factId,a.known===true,needEvidence()))return fail('事实编号或确认依据不合法');break;
    }
    case 'endFact':{
     if(!requireActive()||!canSetFact(a.factId)||!isTrue(rec,a.factId)||!needEvidence())return fail('须确认事实终止的依据');
     const f=rec.facts[a.factId];f.active=false;f.endEvidence={...needEvidence(),eventId:a.eventId};break;
    }
    case 'reveal':{
     if(!requireActive()||!canSetFact(a.factId)||!isTrue(rec,a.factId)||!needEvidence()||!stampFact(a.factId,true,needEvidence()))return fail('须有已成立事实与知悉依据');break;
    }
    case 'scene':{
     const scene=lookup(reg.sceneMap,a.sceneId);
     if(!scene||sceneCid(scene)!==cid||!eligible(scene,rec,reg,ctx)||(!arr(scene.places).length&&!arr(scene.people).some(id=>arr(ctx.contactIds).includes(id))&&ctx.sceneRequested!==scene.id&&ctx.currentPlaceId===undefined))return fail('当前事实或实际所在不满足该场景条件');
     rec.currentSceneId=scene.id;const v=lookup(rec.scenes,scene.id)||{visits:0,results:[]};
     v.visits=(Number.isSafeInteger(v.visits)?v.visits:0)+1;v.lastEventId=a.eventId;rec.scenes[scene.id]=v;break;
    }
    case 'resolveChoice':{
     const scene=lookup(reg.sceneMap,a.sceneId),choice=arr(scene?.choices)[a.choiceIndex];
     if(!scene||sceneCid(scene)!==cid||rec?.currentSceneId!==scene.id||!lookup(rec.scenes,scene.id)||!eligible(scene,rec,reg,ctx)||!Number.isInteger(a.choiceIndex)||!choice||!['success','failure'].includes(a.outcome)||!needEvidence())return fail('只能结算实际已进入且已确认的选择');
     const facts=arr(choice[a.outcome==='success'?'onSuccess':'onFailure']),pendingFacts=[];
     for(const id of facts){
       const def=lookup(reg.factMap,id);
       if(!allowedScope(def,cid))return fail('选择关联的事实未登记');
       if(lifecycleKeys.has(id)){if(id===localActive)setLifecycle(id,true);else if(!isTrue(rec,id))return fail('生命周期事实只能由明确启停操作写入');continue;}
       if(id==='oota.gear.retrieved'&&!gearReturned()){pendingFacts.push(id);continue;}
       if(!stampFact(id,def.visibility!=='secret',needEvidence()))return fail('选择关联的事实无法写入');
     }
     const v=rec.scenes[scene.id];v.results=arr(v.results);v.results.push({eventId:a.eventId,choiceIndex:a.choiceIndex,outcome:a.outcome,evidence:needEvidence()});
     effect={kind:'sceneResult',pendingFacts,next:ids(choice.next).filter(id=>{const q=lookup(reg.sceneMap,id);return q&&sceneCid(q)===cid&&eligible(q,rec,reg,ctx,{requirePlace:false,known:true});})};break;
    }
    case 'customFact':{
     if(!requireActive()||!validId(a.factId)||!a.factId.startsWith('custom.')||own(reg.factMap,a.factId)||!str(a.label,200))return fail('自定义事实编号或名称不合法');
     rec.customFacts[a.factId]={id:a.factId,campaignId:cid,label:str(a.label,200),visibility:['public','context','secret'].includes(a.visibility)?a.visibility:'context'};break;
    }
    case 'customScene':{
     if(!requireActive()||!validId(a.sceneId)||!a.sceneId.startsWith('CUSTOM-')||own(reg.sceneMap,a.sceneId)||!str(a.name,120))return fail('自定义场景编号或名称不合法');
     if(a.placeId&&!validId(a.placeId))return fail('无效地点编号');
     const required=ids(a.requires),exclude=ids(a.exclude);
     if([...required,...exclude].some(id=>!allowedScope(lookup(reg.factMap,id),cid)))return fail('条件事实尚未登记');
     rec.customScenes[a.sceneId]={id:a.sceneId,campaignId:cid,chapter:cid,name:str(a.name,120),places:ids([a.placeId]),people:[],entries:[],anyOf:required.length?[required]:[],exclude,choices:[],freeAction:str(a.description,600),aftermath:''};break;
    }
    case 'split':case 'lost':case 'rejoin':{
     if(!rec||!validId(a.actorId)||!validId(a.placeId)||!needEvidence()||!useReceipt('party',a.receiptId))return fail('队员状态需引用实际队伍操作回执');
     if(Array.isArray(ctx.actorIds)&&!ctx.actorIds.includes(a.actorId))return fail('队员身份未确认');
     if(a.type==='rejoin'&&a.placeId!==ctx.currentPlaceId)return fail('尚未在实际位置会合');
     rec.party[a.actorId]={status:a.type==='rejoin'?'rejoined':a.type==='lost'?'lost':'split',placeId:a.placeId,eventId:a.eventId,receiptId:a.receiptId,evidence:needEvidence()};break;
    }
    case 'custody':{
     if(!rec||!validId(a.custodyId)||!validId(a.itemId)||!validId(a.custodianId)||!Number.isSafeInteger(a.quantity)||a.quantity<1||own(rec.custody,a.custodyId)||!useReceipt('inventory',a.receiptId))return fail('寄存物须引用实际物品保管回执');
     rec.custody[a.custodyId]={status:'held',itemId:a.itemId,custodianId:a.custodianId,quantity:a.quantity,eventId:a.eventId,receiptId:a.receiptId};break;
    }
    case 'returnItem':{
     const held=lookup(rec?.custody,a.custodyId);if(held?.status!=='held'||!useReceipt('inventory',a.receiptId))return fail('物品未寄存或已取回');
     held.status='returned';held.returnEventId=a.eventId;held.returnReceiptId=a.receiptId;
     if(cid==='OOTA'&&gearReturned()&&lookup(reg.factMap,'oota.gear.retrieved'))stampFact('oota.gear.retrieved',true,{kind:'receipt',ref:a.receiptId,summary:'已核对原装备取回回执'});
     break;
    }
    case 'receipt':{
     if(!rec||!['combat','army','asset','trade','dispatch','travel','xp','relation','mission'].includes(a.kind)||!useReceipt(a.kind,a.receiptId))return fail('结算须引用未登记的原系统回执');
     if(a.encounterId&&!validId(a.encounterId))return fail('无效遭遇编号');
     if(a.encounterId&&['combat','army'].includes(a.kind)){
       const already=Object.values(s.campaigns).some(r=>Object.values(r.receipts).some(x=>x.encounterId===a.encounterId&&['combat','army'].includes(x.kind)));
       if(already)return fail('同一战斗不能在军团和原生战斗重复结算');
     }
     rec.receipts[a.receiptId]={kind:a.kind,eventId:a.eventId,encounterId:a.encounterId||'',summary:str(a.summary,250)};break;
    }
    default:return fail('未知冒险操作');
   }
   s.processed[a.eventId]={campaignId:cid,type:a.type};
   if(!validateStore(s))return fail('冒险记录校验未通过');
   return {ok:true,state:s,effect};
 }
 function entryVisible(entry,rec,ctx){
   if(!entry||entry.editorialHold||!['public','context','secret'].includes(entry.visibility))return false;
   if(arr(entry.requires).some(id=>!isKnown(rec,id))||arr(entry.requiresAnyOf).length&&!entry.requiresAnyOf.some(g=>g.every(id=>isKnown(rec,id)))||arr(entry.requiresDiscoveryPlaces).some(id=>id!==ctx?.currentPlaceId&&!arr(ctx?.discoveredPlaceIds).includes(id)))return false;
   if(entry.visibility==='secret'&&!arr(entry.requires).length&&!arr(entry.requiresAnyOf).length&&!arr(entry.requiresDiscoveryPlaces).length)return false;
   return true;
 }
 function view(raw,ctx={}){
   const s=normalize(raw),reg=records(ctx,s);
   return Object.entries(s.campaigns).map(([id,rec])=>{
     const scenes=sceneKeys(reg,id).filter(q=>eligible(q,rec,reg,ctx,{known:true})||active(rec)&&lookup(rec.scenes,q.id)&&q.id===rec.currentSceneId&&eligible(q,rec,reg,ctx)).map(q=>({id:q.id,chapter:q.chapter,name:str(q.name||reg.chapterMap[q.chapter]?.name,100),visited:!!lookup(rec.scenes,q.id)}));
     const facts=Object.entries(rec.facts).filter(([id,f])=>f.known===true).map(([id,f])=>({id,label:str(lookup(reg.factMap,id)?.label,200),active:f.active===true}));
     const party=Object.fromEntries(Object.entries(rec.party).map(([id,x])=>[id,{status:x.status,placeId:x.placeId}]));
     const custody=Object.fromEntries(Object.entries(rec.custody).map(([id,x])=>[id,{status:x.status,itemId:x.itemId,custodianId:x.custodianId,quantity:x.quantity}]));
     const receipts=Object.fromEntries(Object.entries(rec.receipts).map(([id,x])=>[id,{kind:x.kind}]));
     return {id,name:rec.name,status:rec.status,mode:rec.mode,currentSceneId:scenes.some(q=>q.id===rec.currentSceneId)?rec.currentSceneId:'',scenes,facts,outcome:rec.outcome,party,custody,receipts,recent:clone(rec.recent)};
   });
 }
 function context(raw,ctx={}){
   const s=normalize(raw),reg=records(ctx,s);
   if(ctx.isCombat||ctx.isAuxiliary||ctx.isHighPressure)return [];
   const out=[],places=placeSet(reg,ctx),contacts=new Set(ids(ctx.contactIds));
   for(const [cid,rec] of Object.entries(s.campaigns)){
     if(!active(rec))continue;
     const scenes=sceneKeys(reg,cid).filter(q=>eligible(q,rec,reg,ctx));
     const current=scenes.find(q=>q.id===rec.currentSceneId);
     const relevant=scenes.filter(q=>(eligible(q,rec,reg,ctx,{known:true})||q===current&&lookup(rec.scenes,q.id))&&(arr(q.places).some(id=>places.has(id))||arr(q.people).some(id=>contacts.has(id))||ctx.sceneRequested===q.id));
     const entryIds=new Set(relevant.flatMap(q=>arr(q.entries)));
     const selected=Object.values(reg.entryMap).filter(e=>{
       if(!allowedScope(e,cid)||!entryVisible(e,rec,ctx))return false;
       if(entryIds.has(e.id))return true;
       // Any campaign entry must belong to an actually eligible scene. Other
       // unscoped location lore is the atlas/lore runtime's responsibility.
       const scoped=arr(e.places).some(id=>places.has(id))||arr(e.people).some(id=>contacts.has(id));
       const substantive=arr(e.requires).some(id=>!['oota.enabled','oota.paused','oota.entry.classic','oota.entry.local','oota.entry.veteran','local1.active','local2.active','local3.active'].includes(id));
       // An independently gated revelation may be revisited only where relevant.
       // Generic secret dossiers gated solely by activation are never injected.
       return scoped&&substantive;
     }).slice(0,6);
     let remaining=8000;
     const included=[];
     for(const e of selected){const body=str(e.body,6000); if(body.length>remaining)continue; included.push(e); remaining-=body.length;}
     const facts=Object.entries(rec.facts).filter(([id,f])=>f.known===true&&selected.some(e=>arr(e.requires).includes(id))).slice(0,30).map(([id,f])=>({id,label:str(reg.factMap[id]?.label,200),active:f.active===true}));
     if(current||included.length)out.push({campaignId:cid,scene:current?{id:current.id,choices:arr(current.choices).map((v,i)=>({index:i,intent:str(v.intent,250)})),freeAction:str(current.freeAction,400)}:null,entries:included.map(({id,title,body})=>({id,title:str(title,150),body:str(body,6000)})),facts});
   }
   return out;
 }
 return Object.freeze({version:1,normalize,validateStore,reduce,view,context,catalog});
});

