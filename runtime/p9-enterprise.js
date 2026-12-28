/* P9-C 商议、向导与远征：薄适配，原手札、P2/P3/P8 持有唯一账目。 */
;(function(root){'use strict';
if(root.BG3P9Enterprise)return;
const arr=x=>Array.isArray(x)?x:[], vals=x=>Object.values(x??{}),obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),own=(x,k)=>obj(x)&&Object.hasOwn(x,k),clone=x=>JSON.parse(JSON.stringify(x));
const clean=(x,n=220)=>typeof x==='string'?x.replace(/[<>\u0000-\u001f]/gu,' ').trim().slice(0,n):'',fold=x=>clean(x,5000).normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'"),int=(x,lo=0,hi=1e8)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi,non=x=>!!clean(x),safe=x=>typeof x==='string'&&/^[\p{L}\p{N}_.:+-]{1,100}$/u.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const same=(a,b)=>non(a)&&fold(a)===fold(b),mention=(src,target)=>non(target)&&fold(src).includes(fold(target)),hash=s=>{let a=2166136261,b=0x9e3779b9;for(const c of String(s)){a=Math.imul(a^c.charCodeAt(0),16777619);b=Math.imul(b+c.charCodeAt(0),0x85ebca6b);}return(a>>>0).toString(36)+(b>>>0).toString(36);};
const topics=[['p9.person.ekene-afa','Ekene-Afa','武器、鞍具金工、护卫','赛季急单与远征供货撞期'],['p9.person.ifan-talroa','Ifan Talro’a','兽栏、驯兽、坐骑交易','竞赛收益与动物伤势'],['p9.person.jobal','Jobal','向导、雇佣、路线消息','登记向导与独立领路人的利益'],['p9.person.kwayothe','Kwayothé','果品、饮料、补给','歉收时保本或平价'],['p9.person.wakanga-otamu','Wakanga O’tamu','魔法、遗物、学识','保密要求与研究价值'],['p9.person.zhanthi','Zhanthi','宝石、贵重货物、商路','失货赔偿与家族信誉'],['p9.person.jessamine','Jessamine','药材、毒物、私密委托','隐私和渠道安全']]; 
const designs=topics.map(([id,name,topics,tension])=>({id,name,aliases:[],topics,tension,basis:'策划候选（01总设计，待正式资料校订）',formal:false}));
let content={schema:1,formal:false,actors:[],places:[]};
function configure(d){if(!obj(d)||d.schema!==1)throw Error('地区资料格式不符');content={schema:1,formal:d.formal===true,actors:arr(d.actors).filter(a=>obj(a)&&safe(a.id)&&['person','group'].includes(a.kind)&&non(a.name)&&!a.secret&&!a.hidden),places:arr(d.places).filter(p=>obj(p)&&safe(p.id)&&non(p.name))};return content.formal;}
function current(){if(root.BG3P9Content?.schema===1&&root.BG3P9Content!==current.last){current.last=root.BG3P9Content;configure(current.last);}return content;}
function princeRows(){const d=current();return designs.map(seed=>{const candidates=d.actors.filter(a=>same(a.id,seed.id)||[a.name,...arr(a.aliases)].some(n=>same(n,seed.name)));if(d.formal&&candidates.length===1){const a=candidates[0];return {id:a.id,name:a.name,aliases:[...new Set([seed.name,...arr(a.aliases)])].filter(n=>!same(n,a.name)),topics:clean(a.offer,220),tension:'',basis:clean(a.basis,80)||'正式地区交付',formal:true,places:arr(a.places),ties:arr(a.ties).filter(id=>d.actors.some(x=>x.id===id&&(/^p9\.person\.prince-|^p9\.group\.merchant-princes/.test(id))))};}return clone(seed);});}
function partyResolve(v){const seed=princeRows(),formal=current().formal?current().actors:[],rows=[...formal,...seed.filter(x=>!formal.some(y=>y.id===x.id))];const hits=rows.filter(x=>[x.id,x.name,...arr(x.aliases)].some(k=>same(k,v)));if(hits.length!==1)return null;return hits[0];}
const getNative=f=>root.BG3DealingsCore?.getStore?.(f);
const nativeJobs=f=>f?.拓展?.个人势力?.jobs?.jobs??{};
const nativeSites=f=>f?.拓展?.个人据点?.sites??{};
const p2=f=>f?.拓展?.个人据点?.p2?.sites??{};
const here=f=>({place:clean(f?.世界与场景?.当前地点),region:clean(f?.世界与场景?.当前区域)});
const isChult=f=>/楚尔特|尼安扎鲁|南特港|Chult|Nyanzaru/iu.test(here(f).region+' '+here(f).place)||/^PN\d+$/u.test(root.BG3P9Map?.actual?.(f)?.placeId??'');
const isP9Id=x=>typeof x==='string'&&x.startsWith('p9.');
function linkEntries(f){return vals(getNative(f)?.entries).filter(e=>e&&non(e.party)&&!['archived','cancelled'].includes(e.status)&&(isP9Id(e.disambiguator)||partyResolve(e.party)||isChult(f)&&/楚尔特|尼安扎鲁|南特港|Chult|Nyanzaru/i.test(e.location??'')));}
function saleFor(f,e){return p2(f)[e?.refs?.siteId]?.trade?.sales?.[e?.refs?.saleId]??null;}
function advance(e){const m=/^预付款待原账核对：([1-9]\d{0,8}) 金；凭证 ([\p{L}\p{N}_.:+-]{1,100})$/u.exec(e?.recentUpdate??'');return m?{amount:Number(m[1]),id:m[2]}:null;}
function view(f){
 const rs=princeRows(),dealings=linkEntries(f).map(e=>{const s=saleFor(f,e);return {id:e.id,party:e.party,summary:e.summary,status:e.status,statusLabel:e.statusLabel,pendingFrom:e.pendingFrom,nextWait:e.nextWait,deliveryDay:e.delivery?.next??s?.due_day??null,remaining:s?Math.max(0,s.amount-(s.paid_amount??0)):null,entry:clone(e)};});
 const jobs=vals(nativeJobs(f)).filter(j=>j?.id?.startsWith('p9.')||/楚尔特|尼安扎鲁|南特港|Chult/i.test(j.target+' '+j.route)).map(clone);
 const supplies=Object.entries(p2(f)).flatMap(([siteId,s])=>vals(s.stock?.transports).filter(t=>jobs.some(j=>j.transport?.site_id===siteId&&j.transport?.transport_id===t.id)||/^p9\./.test(t.id??'')).map(t=>({...clone(t),siteId})));
 let forces=[];try{forces=arr(root.BG3LegionCore?.inspectForces?.(f)).map(x=>({id:x.id,name:x.name,total:x.total,available:x.available,siteId:x.siteId??'',orgId:x.orgId??''}));}catch{}
 const sites=vals(nativeSites(f)).filter(s=>s?.status==='owned'||s?.status==='mapped').map(s=>({id:s.id,name:s.name,location:s.location,status:s.status}));
 let people=[],orgs=[];try{const v=root.BG3P3Core?.view?.(f);people=arr(v?.org?.people??v?.people).filter(x=>x?.id&&x?.name).map(clone);orgs=arr(v?.org?.orgs??v?.orgs).map(clone);}catch{}
 const guides=current().formal?current().actors.filter(a=>a.kind==='person'&&a.id.startsWith('p9.person.guide-')).map(a=>({id:a.id,name:a.name,offer:a.offer,places:arr(a.places),formal:true})):[];
 return {formal:current().formal,princes:rs,guides,dealings,jobs,supplies,relations:dealings.filter(x=>x.entry.category==='faction'),sites,forces,people,orgs,local:isChult(f)};
}
function draft(action,row={}){const p=clean(row.party||row.name||row.target||'当地联系人');const t=clean(row.summary||row.objective);switch(action){case 'reply':return '我联系'+p+'，接着商量'+(t||'上次的事')+'。';case 'route':return '我向'+p+'询问亲自走过的路线、风险和报价；现在只是询价。';case 'trade':return '我和'+p+'核对上次的交付、库存、实际到账及余款。';case 'recall':return '请确认'+p+'所带的人员、货物和生灵现在何处，我考虑安排返程。';default:return '我想找'+p+'谈谈目前能合作的事务。';}}
const badProof=/(?:尚未|未曾|并未|没有|如果|假设|可能|似乎|试图|打算|计划|传闻|would|not yet|hypothetical)/iu;
const intentions={contact:/问|找|联系|写信|托问|引荐|商量|talk|ask|contact|letter/iu,agree:/约|答应|谈妥|同意|雇|购买|租|签|agree|hire|contract/iu,dispatch:/派|请|带队|护送|送信|委托|运货|远征|dispatch|escort|guide|expedition|send/iu,recall:/召回|撤回|返回|返程|终止|取回|接回|领回|recall|return|cancel/iu,result:/结果|回报|交班|回来|确认|查看|report|result/iu,sell:/交货|交付|交给|卖|交易|送达|卸货|deliver|sell/iu,pay:/收款|订金|尾款|付款|结账|payment|collect|deposit/iu,delay:/延期|推迟|延后|delay|defer/iu,steward:/委托|交给|照看|照管|管事|经营|delegate|manage/iu,politics:/竞选|支持|盟约|关系|交涉|调停|见面|politic|support|alliance|talk/iu};
const opMap={'接洽':'contact','询价':'contact','询问向导':'contact','问路':'contact','托问':'contact','答应':'agree','签约':'agree','附条件':'agree','拒绝':'agree','关系记录':'politics','竞选':'politics','记下支持':'politics','传闻':'politics','委托向导':'dispatch','远征派遣':'dispatch','护送':'dispatch','运货':'dispatch','派遣':'dispatch','运输召回':'recall','召回':'recall','远征回报':'result','交货':'sell','收款':'pay','尾款':'pay','延期':'delay','委托经营':'steward','交托旅伴':'animal','取回旅伴':'animal'};
function reject(state,summary,status='pending_decision'){return {state,receipt:{status,summary}};}
function actualProof(item,ctx,kind){const msg=String(ctx.message??''),reply=String(ctx.reply??''),raw=String(item.依据??'');if(!non(raw)||raw.length>1200||!reply.includes(raw)||badProof.test(raw)||ctx.localCombat||ctx.classified?.flags?.isHypothesis)return '';const re=intentions[kind];return re&&!re.test(msg)?'':raw;}
function resolveContact(item,state,proof,ctx){
 const id=clean(item.对象ID,100),name=clean(item.对象,100);if(!name&&!id)return null;
 const actor=partyResolve(id||name);if(actor&&[actor.name,...arr(actor.aliases),name].filter(Boolean).every(n=>!mention(proof,n)))return null;
 if(id&&(!actor||actor.id!==id))return null;
 if(!actor&&(!name||!mention(proof,name)))return null;
 // Inquiries may be remote but a real counterpart and communication must be grounded.
 return {id:actor?.id??null,name:actor?.name??name,kind:actor?.kind==='group'?'group':'person',actor};
}
function resolveExactEntry(f,item,contact){
 const rows=vals(getNative(f)?.entries).filter(x=>x&&x.status!=='archived'&&x.status!=='cancelled'&&(contact?([contact.name,...arr(contact.actor?.aliases)].some(n=>same(n,x.party))||x.disambiguator===contact.id):true));
 const explicit=clean(item.往来ID,100);if(explicit)return rows.find(x=>x.id===explicit)??null;return rows.length===1?rows[0]:null;
}
function native(f,e){const b=root.BG3DomainP1Core;if(!b?.quote||!b?.transition)return reject(f,'原据点事务未就绪。','narrative_only');try{const cleanEvent={...e,scope:e.scope||'p9:'+e.id},q=b.quote(f,cleanEvent);if(!q?.ok)return reject(f,q?.reason||'原事务核验未通过。','blocked_auth');const r=b.transition(f,{...cleanEvent,confirmed:true,quote_token:q.token});return {state:r.state,receipt:{status:'executed',summary:clean(r.receipt?.summary)||'已交由原有事务办理。',native:r.receipt??null}};}catch(e){return reject(f,clean(e.message)||'原事务未通过。','blocked_auth');}}
function uniqOnFloor(ctx,op,...values){return 'p9.'+op+':'+hash([ctx.floorKey??'unknown',...values].join('|'));}
function record(f,entry,patch,proof,ctx){
 const D=root.BG3DealingsCore;if(!entry||entry.locked||!D?.upsertManual)return reject(f,'原往来已锁定或不可核验。','blocked_auth');const st=getNative(f);if(!st||!st.entries[entry.id])return reject(f,'尚无对应原往来。');
 const n=D.upsertManual(f,{id:entry.id,...patch},{note:proof});return n.ok?{state:n.state,receipt:{status:'executed',entryId:entry.id,summary:patch.summary||'实际事项已归入原往来。'}}:reject(f,n.receipt?.summary||n.reason||'原往来未保存。');
}
function updateContact(state,item,ctx,kind,proof){
 const D=root.BG3DealingsCore;if(!D?.executeDealingAction)return reject(state,'原往来未就绪。','narrative_only');
 const a=resolveContact(item,state,proof,ctx);if(!a)return reject(state,'请问具体联系哪位？');
 const entry=resolveExactEntry(state,item,a);if(vals(getNative(state)?.entries).filter(e=>same(e.party,a.name)).length>1&&!entry)return reject(state,'这位联系人已有多笔往来，请指明哪一项。');
 const exactId=clean(item.往来ID,100);if(exactId&&!entry)return reject(state,'未找到对应原往来。');
 const fuzzy=D.resolvePartyMatches?.(state,a.name,a.id??'');if(!entry&&fuzzy?.candidates?.length)return reject(state,'存在近似姓名的旧往来，请在手札明确区分联系人后再登记。');
 if(entry?.locked)return reject(state,'这份往来由玩家锁定，保持原状。');
 if(kind==='contact'&&entry&&['agreed','active','partial','done'].includes(entry.status))return reject(state,'已有约定保持原状；询价可继续聊天，不改旧合同。','inquiry');
 // Alias stable normalization and native per-floor dedupe. Do not supersede an unrelated named actor.
 if(entry&&a.id&&entry.disambiguator&&entry.disambiguator!==a.id&&entry.disambiguator.startsWith('p9.'))return reject(state,'原往来对应另一位联系人。');
 const detail=clean(item.摘要||item.条款||item.事实||proof,360);
 if((item.摘要||item.条款||item.事实)&&!mention(proof,detail))return reject(state,'需要本轮已发生的实际内容，不能只登记模型推测。');
 if(kind==='politics'){
  // All political notes are personal/witnessed. No permissions, alliances, governance or office.
  const isRumor=item.操作==='传闻';const rel=clean(item.关系,80);if(!isRumor&&(!item.已发生||!mention(proof,detail)))return reject(state,'目前尚未确认实际关系变化。');
  if(/封地|征税|获封|授兵|调兵|即位|当选|已成为王子|任命/u.test(detail)&&item.操作==='竞选')return reject(state,'竞选结果不能授予公职、财产或兵权；实际权利须走原授权。');
  if(!root.BG3FactionMemory?.executeFactionAction)return reject(state,'原势力关系尚未就绪。');
  return root.BG3FactionMemory.executeFactionAction(state,{操作:isRumor?'传闻':'记录关系',对象:a.name,对象类型:a.kind,区分线索:entry?.disambiguator||a.id||'',代表范围:'personal',代表权限:'仅本人真实交涉，不代表全城及组织',地点:here(state).place,关系:rel,近况:detail,事实:detail,依据:proof,仅私密:item.仅私密===true},ctx);
 }
 if(kind==='agree'&&item.操作!=='附条件'&&item.操作!=='拒绝'&&item.双方已答应!==true)return reject(state,'只有双方已经答应才登记协议。');
 if(kind==='agree'&&(!/(?:答应|同意|签下|签字|谈妥|确认|拒绝|条件|agree|accept|sign|declin)/iu.test(proof)))return reject(state,'尚未见双方实际成立的约定。');
 const action=kind==='contact'?'托问':item.操作==='附条件'?'附条件':item.操作==='拒绝'?'拒绝':'答应';
 const args={操作:action,对象:a.name,对象类型:a.kind,区分线索:entry?.disambiguator||a.id||'',地点:here(state).place,代表范围:'personal',范围说明:'仅本次真实约定，不自动授予权利',类别:item.类别==='trade'?'trade':item.类别==='supply'?'supply':'custom',摘要:detail,条款:detail,依据:proof};
 for(const k of ['物品','数量','单价','留存数量','可少送','周期','关联原合同','据点'])if(item[k]!==undefined&&kind==='agree')args[k]=item[k];
 const res=D.executeDealingAction(state,args,entry?{...ctx,resolvedSupply:entry.id}:ctx);return res;
}
function peopleRows(item,f){const a=arr(item.人员ID).filter(safe),org=clean(item.组织ID,100),p=f?.拓展?.个人势力?.org?.people??{};if(!a.length&&safe(item.人员ID))a.push(item.人员ID);if(!a.length||new Set(a).size!==a.length||!own(f?.拓展?.个人势力?.org?.orgs,org))return null;const n=int(item.人数,1,100000)?item.人数:1;if(a.length>1&&n!==a.length&&n!==1)return null;for(const id of a){if(!own(p,id)||p[id].kind==='pet'||p[id].kind==='player')return null;}return {org,rows:a.map(pid=>({person_id:pid,count:a.length===1?n:1}))};}
function jobKey(item,ctx){return uniqOnFloor(ctx,'job',item.组织ID,arr(item.人员ID).join(',')||item.人员ID,item.出发地据点??'',item.目的地据点??item.目的地??'',item.货物ID??'',item.数量??'',item.操作);}
function dispatch(f,item,ctx,proof){
 const spec=peopleRows(item,f);if(!spec)return reject(f,'请从实际组织名册指定哪些成员参加（没有现有人手不能派遣）。');
 const target=clean(item.目的地,160),route=clean(item.路线,300),hours=item.小时,budget=item.预算??0;
 if(!target||!route||!int(hours,1,8760)||!int(budget,0,1e8)||!mention(proof,target)||!/(?:收到命令|答应|接受|启程|出发|派出|同意带队|装车|装船|已安排|agreed|departed|dispatched|accepted)/iu.test(proof))return reject(f,'需要确切目的地、路线、实际确认用时与派遣结果。');
 if(!mention(proof,route)&&item.路线已确认!==true)return reject(f,'路线未核实，不按估算擅自派人。');
 const jid=jobKey(item,ctx),old=nativeJobs(f)[jid];if(old)return {state:f,receipt:{status:'deduped',summary:'同一派遣已办理。',jobId:jid}};
 if(item.旅伴ID){const rows=root.BG3P8Companions?.read?.(f)?.rows??[],r=rows.find(x=>x.id===item.旅伴ID);if(!r||r.reference||r.ownership!=='拥有'||r.delegatedTo||r.p9?.busy?.status==='active'||!root.BG3P8Companions?.sameLocation?.(r.location,root.BG3P8Companions.actual(f))||!mention(proof,r.name)||!/(?:交给|交托|托付|交接|带上)/u.test(proof))return reject(f,'旅伴需为真实已拥有、在场、未被托付的个体，实际交接后方可派用。');}
 const stock=item.操作==='运货';let e={id:jid,type:item.暂未出发===true?'job.draft':'job.dispatch',org_id:spec.org,job_id:jid,kind:stock?'transport':item.操作==='护送'?'custom':item.操作==='委托向导'?'custom':'intel',target,route,hours,people:spec.rows,source:{kind:'personal'},budget,objective:clean(item.任务内容||proof,280),allow_absence:item.允许离岗===true};
 if(stock){
  const sid=clean(item.出发地据点,100),dst=clean(item.目的地据点,100),row=clean(item.货物ID,100),qty=item.数量;
  const origin=nativeSites(f)[sid],dest=nativeSites(f)[dst],held=p2(f)[sid]?.stock?.items?.[row];
  if(!origin||origin.status!=='owned'||!dest||dest.status!=='owned'||sid===dst||!held||held.reserved||!int(qty,1,held.item?.数量??0)||!mention(proof,held.item?.名称))return reject(f,'需实际起讫仓库、未保留货物实例及明确数量；货物不会凭空出现。');
  if(!same(dest.location,target)&&!same(dest.name,target))return reject(f,'目的地与实际目的仓库不一致。');
  e={...e,site_id:sid,target_site_id:dst,transport:{site_id:sid,destination:dst,rows:[{stock_id:row,quantity:qty}]}};
 }
 if(item.暂未出发===true&&item.旅伴ID)return reject(f,'草拟运送不交托旅伴；出发确认后再安排。');
 const out=native(f,e);if(out.receipt.status==='executed')out.receipt={...out.receipt,jobId:jid,summary:'已用真实在册人员登记'+(stock?'原仓库运单':'原有派遣')+'，预算 '+budget+' 金；未创建人员或额外账本。'};
 return out;
}
function canRecall(f,row){
 const target=String(row?.delegatedTo??''),id=row?.p9?.busy?.jobId??(target.startsWith('p9.job:')?target.slice(7):'');
 if(!safe(id)||target!=='p9.job:'+id)return false;
 const j=nativeJobs(f)[id];if(!j||!['closed','returned'].includes(j.status)||j.finished==null)return false;
 if(j.transport){const t=p2(f)[j.transport.site_id]?.stock?.transports?.[j.transport.transport_id];if(!t||!['arrived','returned'].includes(t.status))return false;}
 return !!root.BG3P8Companions?.sameLocation?.(row.location,root.BG3P8Companions.actual(f));
}
function afterCompanions(state,prior,events,ctx={}){
 let f=state;const B=root.BG3P9Beasts;if(!B?.apply||ctx.localCombat)return f;
 for(const item of arr(events)){if(item?.类型!=='手札事项'||item.动作!=='P9经营'||!item.旅伴ID)continue;
  try{const kind=opMap[item.操作],proof=actualProof(item,ctx,kind==='animal'?'recall':kind);if(!proof)continue;const row=root.BG3P8Companions?.read?.(f)?.rows?.find(r=>r.id===item.旅伴ID);if(!row||!mention(proof,row.name))continue;
   if(kind==='dispatch'){const id=jobKey(item,ctx),j=nativeJobs(f)[id];if(!j||j.status!=='executing'||!/(?:交给|交托|托付|交接|带上)/u.test(proof))continue;
    const a=B.apply(f,{type:'delegate',id:row.id,kind:item.操作==='运货'?'trade':'escort',target:j.target,jobId:id,eventId:uniqOnFloor(ctx,'animal',row.id,id),fee:0},{confirmed:true,nativeJobVerified:true});if(a?.ok)f=a.state;
   }else if(item.操作==='取回旅伴'&&canRecall(f,row)&&/(?:归还|交还|接回|取回|领回)/u.test(proof)){const id=row.p9?.busy?.jobId??String(row.delegatedTo).slice(7);const r=B.apply(f,{type:'recall',id:row.id,jobId:id,eventId:uniqOnFloor(ctx,'animal-return',row.id,id)},{confirmed:true,nativeJobVerified:true,jobReturned:true});if(r?.ok)f=r.state;}
  }catch{}
 }
 return f;
}
function jobControl(f,item,ctx,kind,proof){const id=clean(item.派遣ID,100),j=nativeJobs(f)[id];if(!safe(id)||!j)return reject(f,'未找到真实原派遣。');const e={id:uniqOnFloor(ctx,kind,id),type:kind==='recall'?'job.recall':'job.result',org_id:j.org_id,job_id:id,evidence:proof};if(kind==='result'){if(!/(?:抵达|到达|完成|查明|交付|回报|arrived|complete|report)/iu.test(proof)||!non(item.结果)||!mention(proof,item.结果))return reject(f,'请登记已经发生且确有依据的远征结果。');e.result=clean(item.结果,600);e.finish=item.已完成===true;}return native(f,e);}
function exactSale(f,item,ctx,proof){
 const a=resolveContact(item,f,proof,ctx);if(!a)return reject(f,'请指明实际买主。');const entry=resolveExactEntry(f,item,a);
 if(!entry||entry.locked||!['agreed','active','partial'].includes(entry.status)||entry.refs?.saleId)return reject(f,'须选定尚未立原销售单的真实已谈妥约定。');
 const sid=clean(item.据点ID||item.目的地据点,100),site=nativeSites(f)[sid],row=clean(item.货物ID,100),held=p2(f)[sid]?.stock?.items?.[row],qty=item.数量??entry.terms?.qty,price=item.单价??entry.terms?.unitPrice;
 if(!site||site.status!=='owned'||!held||held.reserved||!int(qty,1,held.item?.数量??0)||!int(price,1,1e6)||!safe(held.item?.目录ID)||!mention(proof,held.item?.名称)||!/(?:交付|交货|收到|交给|卸货|deliver|received)/iu.test(proof))return reject(f,'需要实际在场的原库存、交货数量和已发生的交割依据。');
 if(entry.terms?.item&&!same(entry.terms.item,held.item.名称)&&!same(entry.terms.item,held.item.目录ID)||entry.terms?.unitPrice!=null&&entry.terms.unitPrice!==price||entry.terms?.qty!=null&&entry.terms.qty!==qty)return reject(f,'报价/货品与原约定不同，请先确认改约。');
 const origin=clean(item.起始仓库,100),transport=clean(item.原运单ID,100);
 if(origin||transport){const t=p2(f)[origin]?.stock?.transports?.[transport];if(!t||t.status!=='arrived'||t.to!==sid||!arr(t.summary).some(x=>same(x.name,held.item.名称)&&x.quantity>=qty))return reject(f,'原运单未实际到达目的仓库；不能提前交货或收尾款。');}
 let present=false;try{present=root.BG3DomainP1Core?.present?.(f,site)===true;}catch{}
 if(!present&&!(origin&&transport&&item.已确认交收===true))return reject(f,'尚未亲自到场或确认原运单实际交割。');
 const D=root.BG3DealingsCore,day=f?.世界与场景?.经过天数??1;
 const saleId=uniqOnFloor(ctx,'sale',entry.id,sid,row,qty,price),r=native(f,{id:saleId,type:'trade.sell',site_id:sid,stock_id:row,catalog_id:held.item.目录ID,qty,unit_price:price,buyer:entry.party,due_day:day+(int(item.账期天数,0,3650)?item.账期天数:0)});
 if(r.receipt.status!=='executed')return r;
 const actual=p2(r.state)[sid]?.trade?.sales?.[saleId];if(!actual||actual.buyer!==entry.party)return reject(f,'原生销售凭证未确认，未写入任何P9收款。');
 // Link exactly one native receipt; never make a shadow balance.
 const adv=advance(entry);let saleState=r.state;
 if(adv){if(adv.amount>actual.amount)return reject(f,'已核对预付款超过本笔销售额，请先与原账核对。');const collect=native(saleState,{id:'p9.advance:'+hash(saleId+':'+adv.id),type:'trade.collect',site_id:sid,sale_id:saleId,amount:adv.amount,payment_id:adv.id,reason:'已确认原交收前预付款凭据'});if(collect.receipt.status!=='executed')return reject(f,'原销售与此前预付款无法一次安全入账，保留原货及待核对凭据。');saleState=collect.state;}
 const sale=p2(saleState)[sid]?.trade?.sales?.[saleId],remaining=Math.max(0,sale.amount-(sale.paid_amount??0));
 const patch={refs:{siteId:sid,saleId},status:remaining?'partial':'done',statusLabel:remaining?'余款 '+remaining+' 金':'已结清',summary:entry.summary||'实际交货',pendingFrom:remaining?'npc':'none',nextWait:remaining?'等'+entry.party+'支付原账余款':'',recentUpdate:adv?'原预付款已依唯一凭据入原销售单：'+adv.amount+' 金':'实际交货已立原销售单'};
 const rec=record(saleState,entry,patch,proof,ctx);
 if(rec.receipt.status!=='executed')return reject(f,'原销售与往来引用不能原子化保存，保持原状。');
 return {...rec,receipt:{...rec.receipt,saleId,siteId:sid,summary:'已交付实际库存并登记原销售单；'+(adv?'已核对先前预付款 '+adv.amount+' 金；':'')+'余款 '+remaining+' 金，其他款项只按实际原生收款凭证入账。'}};
}function payment(f,item,ctx,kind,proof){
 const a=resolveContact(item,f,proof,ctx),entry=a&&resolveExactEntry(f,item,a);if(!entry||entry.locked)return reject(f,'请指明实际往来单。');const sale=saleFor(f,entry);
 if(!sale){
  if(kind==='pay'&&int(item.实收,1,1e8)&&/(?:订金|预付)/u.test(proof)&&/(?:付给|已付|付清|收到|到账|转交)/u.test(proof)&&mention(proof,String(item.实收))&&safe(item.付款凭证)&&['agreed','active','partial'].includes(entry.status)){
   // P2 has no pre-sale advance liability. Witnessed receipt lives in the SAME native agreement;
   // apply it once ONLY at native sale. Any subsequent cash collection uses that sale's receipts.
   const prev=advance(entry);if(prev)return prev.amount===item.实收&&prev.id===item.付款凭证?{state:f,receipt:{status:'deduped',summary:'同笔预付款已记入原往来待核对。'}}:reject(f,'已有一笔预付款待原账核对；新付款需要原凭据和原销售单。');
   return record(f,entry,{recentUpdate:'预付款待原账核对：'+item.实收+' 金；凭证 '+item.付款凭证,status:'agreed',statusLabel:'预付款待原账核对'},proof,ctx);
  }  return reject(f,'没有对应原销售单；未增加金币。','narrative_only');
 }
 const DL=root.BG3DealingsCore;if(!DL?.executeDealingAction)return reject(f,'原往来未就绪。');
 if(kind==='pay'){const amount=item.实收;if(!int(amount,1,sale.amount-(sale.paid_amount??0))||!mention(proof,String(amount))||!/(?:交付|付给|收到|结清|转交|到账|paid|received)/iu.test(proof)||!safe(item.付款凭证))return reject(f,'须有原账待收款、实际收到的金额和唯一付款凭证，不能提前收尾款。');return DL.executeDealingAction(f,{操作:'收款',对象:entry.party,区分线索:entry.disambiguator,实收:amount,付款凭证:item.付款凭证,依据:proof,条款:entry.summary},{...ctx,resolvedSupply:entry.id});}
 if(!int(item.天数,1,3650)||item.双方已答应!==true||!/(?:延后|延期|推迟|defer|delay)/iu.test(proof))return reject(f,'延期需双方确认实际天数。');return DL.executeDealingAction(f,{操作:'延后',对象:entry.party,区分线索:entry.disambiguator,天数:item.天数,依据:proof,条款:entry.summary},{...ctx,resolvedSupply:entry.id});
}
function steward(f,item,ctx,proof){const sid=clean(item.据点ID,100),mid=clean(item.成员ID,100),site=nativeSites(f)[sid],m=p2(f)[sid]?.home?.members?.[mid];if(!site||site.status!=='owned'||!m||!m.employed||m.status!=='lodged'||m.kind==='pet'||!mention(proof,m.name)||!/(?:答应|同意|接下|接手|agreed|accepted)/iu.test(proof))return reject(f,'仅能任命实际入住在岗、本人同意的员工。');const a=native(f,{id:uniqOnFloor(ctx,'steward',sid,mid),type:'steward.appoint',site_id:sid,member_id:mid});if(a.receipt.status!=='executed')return a;return {...a,receipt:{...a.receipt,summary:'已任命原据点管事；原权限与金额上限保留，不自动授权续租、出售、签约。'}};}
function execute(state,item,ctx={}){
 if(!obj(item)||item.动作!=='P9经营'||state?.当前遭遇?.战斗中)return reject(state,'战斗中或无经营行动，不改变原档。','narrative_only');
 try{const kind=opMap[item.操作];if(!kind)return reject(state,'未识别经营事项。');if(kind==='animal')return {state,receipt:{status:'narrative_only',summary:'旅伴交接与返程按真实原派遣结果处理。'}};
 const proof=actualProof(item,ctx,kind);if(!proof)return reject(state,'没有本轮实际经过的依据；仅询价、计划、传闻不扣费、不调人。','narrative_only');
 if(['contact','agree','politics'].includes(kind))return updateContact(state,item,ctx,kind,proof);
 if(kind==='dispatch')return dispatch(state,item,ctx,proof);if(kind==='recall'||kind==='result')return jobControl(state,item,ctx,kind,proof);
 if(kind==='sell')return exactSale(state,item,ctx,proof);if(kind==='pay'||kind==='delay')return payment(state,item,ctx,kind,proof);if(kind==='steward')return steward(state,item,ctx,proof);return reject(state,'当前不支持。');
 }catch(e){return reject(state,clean(e.message)||'原事务未通过。','blocked_auth');}
}
function recentSummary(f){
 const v=view(f);
 const latestDeal=v.dealings.slice().sort((a,b)=>(b.deliveryDay??0)-(a.deliveryDay??0))[0]||null;
 const latestJob=v.jobs.slice(-1)[0]||null;
 if(latestDeal)return {kind:'dealing',party:latestDeal.party,summary:latestDeal.summary,statusLabel:latestDeal.statusLabel||latestDeal.status,deliveryDay:latestDeal.deliveryDay,remaining:latestDeal.remaining};
 if(latestJob)return {kind:'job',party:latestJob.target||'远征',summary:latestJob.objective||latestJob.route||'执行中',statusLabel:latestJob.status,deliveryDay:null,remaining:null};
 return null;
}
function context(f,msg){
 const q=String(msg??''),active=isChult(f),refs=princeRows().filter(r=>[r.name,r.id,...r.aliases].some(n=>mention(q,n))),v=view(f),localRecord=v.dealings.filter(r=>mention(q,r.party)),guideRefs=v.guides.filter(g=>mention(q,g.name));
 const crossContract=/合同|商单|尾款|运单|船货|委托|代养|寄养|向导|护送|军团/iu.test(q)&&(v.dealings.length>0||v.jobs.length>0||v.guides.length>0);
 const relevant=active&&/(贸易|买|卖|经营|商人王子|远征|向导|护送|军团|交货|收款|雇|寄养|trade|merchant|guide|expedition|deliver|hire)/iu.test(q)||refs.length>0||localRecord.length>0||guideRefs.length>0||crossContract;if(!relevant)return '';
 const lines=[];if(refs.length)lines.push('当前查问线索：'+refs.slice(0,3).map(r=>r.name+'（'+r.topics+'；'+(r.formal?'正式资料':'策划候选，须由实际剧情确认')+'）').join('；')+'。身份不代表玩家权利。');
 if(guideRefs.length)lines.push('相关向导：'+guideRefs.slice(0,3).map(g=>g.name+(g.offer?'（'+g.offer+'）':'')).join('；')+'。承诺、伤情与失约按实际往来记住。');
 const showDeals=localRecord.length?localRecord:(crossContract?v.dealings:[]);
 if(showDeals.length)lines.push('既有往来：'+showDeals.slice(0,4).map(e=>e.id+' '+e.party+'（'+e.statusLabel+'） '+e.summary).join('；'));
 if(v.jobs.length)lines.push('相关原派遣：'+v.jobs.slice(0,4).map(j=>j.id+' '+j.target+' '+j.status).join('；'));
 if(active||refs.length||localRecord.length||guideRefs.length||crossContract)lines.push('【楚尔特经营】仅当玩家明确表达意图且正文真实发生后，提交一个手札事项：动作=P9经营，操作=接洽/询价/答应/附条件/拒绝/关系记录/竞选/委托向导/远征派遣/护送/运货/召回/远征回报/交货/收款/延期/委托经营/取回旅伴。对象、对象ID、往来ID从实际记录选；派遣写组织ID、人员ID（字符串数组）、人数、目的地、路线、小时、预算、依据；运货还须出发地据点、目的地据点、货物ID、数量。真实交付写据点ID、货物ID、数量、单价、原运单ID、起始仓库；收款须往来ID、实收、唯一付款凭证。依据逐字摘本轮正文，问价只记询问不移动、不付款、未确认不授予权利。现有手札、组织、仓库、军团、旅伴唯一保存。');
 return lines.join('\n').slice(0,2600);
}
const API=Object.freeze({configure,princeRows,view,recentSummary,draft,execute,afterCompanions,canRecall,context,jobKey});root.BG3P9Enterprise=API;if(typeof module==='object'&&module.exports)module.exports=API;
})(globalThis);
