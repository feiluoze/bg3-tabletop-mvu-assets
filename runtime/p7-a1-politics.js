/* P7-A.1: political observations and relations in the native dealings ledger only. */
;(function(root){'use strict';
const A=v=>Array.isArray(v)?v:[],V=v=>Object.values(v??{}),clean=(x,n=120)=>typeof x==='string'?x.replace(/[<>\x00-\x1f]/gu,' ').trim().slice(0,n):'',fold=v=>clean(v,4000).normalize('NFKC').toLowerCase(),same=(a,b)=>!!fold(a)&&fold(a)===fold(b),names=r=>[r?.id,r?.mapId,r?.name,r?.originalName,r?.mapName,...A(r?.aliases)].filter(Boolean),matches=(r,s)=>names(r).some(x=>same(x,s)),mention=(r,s)=>names(r).some(x=>clean(x).length>=2&&fold(s).includes(fold(x))),c=()=>root.BG3P7Content??{};
const REGIONS=new Set(['MEN','GR','BL','DL','MG','MD','SH','GG','SL']);
const publicPlace=r=>r&&REGIONS.has(r.regionId??r.id)&&r.visibility!=='secret'&&!A(r.requires).length&&!A(r.requiresAnyOf).length&&!r.requiresDiscovery;
function resolve(place,region){let rows=[...A(c().places),...A(c().regions)].filter(r=>publicPlace(r)&&matches(r,place));if(region)rows=rows.filter(r=>(r.regionId??r.id)===region);return rows.length===1?rows[0]:null;}
const store=f=>root.BG3DealingsCore?.getStore?.(f),entries=f=>V(store(f)?.entries),mark=r=>'p7-politics:'+r.id;
function rejected(state,reason){return {state,receipt:{status:'narrative_only',summary:reason}};}
function execute(state,item,ctx={}){
 const DL=root.BG3DealingsCore,FM=root.BG3FactionMemory;if(!DL||!FM)return rejected(state,'原有往来手札尚未就绪。');
 if(state?.当前遭遇?.战斗中)return rejected(state,'战斗中暂不登记城邦关系。');
 if(state?.拓展?.往来手札&&!DL.validateStore(state.拓展.往来手札))return rejected(state,'旧往来手札暂不能读取，本次不覆盖。');
 const mode=clean(item.操作,40),proof=clean(item.依据,240),message=String(ctx.message??''),reply=String(ctx.reply??'');
 if(!['局势记录','关系记录','私下往来','传闻','单方提议','过境许可'].includes(mode))return rejected(state,'未明确发生哪类政治往来。');
 if(!proof||!reply.includes(proof))return rejected(state,'没有本轮实际经过的依据，不登记。');
 const where=root.BG3P7Bridge?.actual(state)??{},rg=A(c().regions).find(r=>matches(r,item.地区)),place=resolve(item.地点,rg?.id||where.regionId);
 if(!place)return rejected(state,'需区分具体地点后才能记录局势。');
 const region=A(c().regions).find(r=>r.id===(place.regionId??place.id));
 if(where.regionId!==region?.id&&!(mention(region,message)&&mention(region,proof)))return rejected(state,'没有在当地或收到相关消息，不能确认远方局势。');
 const party=clean(item.对象,80),statement=clean(item.事实??item.条款??item.摘要,240),relation=clean(item.关系,70),nonbinding=mode==='传闻'||mode==='单方提议';
 if(!nonbinding&&(item.已发生!==true||item.传闻===true||item.单方提议===true||item.未获回应===true||ctx.classified?.flags?.isHypothesis))return rejected(state,'仅有设想、传闻或未落实提议，原有局势不改变。');
 if(!statement||!proof.includes(statement))return rejected(state,'局势摘要须对应本轮已经叙述的事实原句。');
 const game=store(state);if(!game)return rejected(state,'往来手札尚未就绪。');
 const day=Math.max(1,Number(state?.世界与场景?.经过天数)||1),hour=root.BG3AdventureBridge?.clockOf?.(state)??((day-1)*24+9);
 function put(entry,prior){
  if(!prior&&Object.keys(game.entries).length>=200)return rejected(state,'往来手札已满，请先归档无用条目。');
  game.entries[entry.id]=entry;if(!DL.validateStore(game))return rejected(state,'未能可靠保存，原记事保留。');
  return {state:DL.saveStore(state,game),receipt:{status:'executed',entryId:entry.id,category:'faction',grantsGold:false,grantsTroops:false,grantsDeed:false,grantsTax:false,summary:'已记下'+place.name+'实际往来；没有自动授予资源、军队、产权或税权。'}};
 }
 if(mode==='局势记录'){
  if(item.仅私密===true||item.公开可知!==true)return rejected(state,'尚未公开的消息只可记作私人往来或传闻。');
  const id=mark(place),old=game.entries[id],controller=clean(item.控制者,80);
  if(old?.locked)return rejected(state,'已锁定的原局势记录保持不动。');
  if(controller&&!proof.includes(controller))return rejected(state,'控制者须由已发生的事实确认。');
  if(controller&&[state?.主角?.姓名,...V(state?.拓展?.个人势力?.org?.orgs).map(x=>x.name)].some(x=>same(x,controller)))return rejected(state,'玩家取得管理权需由原领地治理或军务事务确认。');
  const rel=controller?'现由'+controller+'控制':'当地局势';
  if(old?.summary===statement&&old?.relation===rel)return {state,receipt:{status:'deduped',summary:'该局势已登记。'}};
  const entry=DL.normalizeEntry({...old,id,party:place.name+' · 局势',partyKind:'group',category:'faction',location:place.name,disambiguator:'地点现况',scope:'group',authorityScope:'公开观察，不授予权利',relation:rel,summary:statement,recentUpdate:statement,status:'done',statusLabel:'已发生',isPrivateOnly:false,permissions:[],delivery:null,terms:{},refs:{},evidenceLog:[...A(old?.evidenceLog).slice(-9),{day,hour,text:proof}],updatedDay:day,updatedHour:hour},state);
  return put(entry,old);
 }
 if(!party||!proof.includes(party))return rejected(state,'请明确本轮实际交涉对象，不代替其承诺。');
 if(mode==='私下往来'||mode==='传闻'){
  const prior=V(game.entries).find(e=>e.isPrivateOnly===true&&e.party===party&&e.location===place.name&&e.disambiguator==='私下政治往来');
  if(prior?.locked)return rejected(state,'已锁定的私人备忘保持不动。');
  const status=mode==='传闻'?'rumor':'memo';
  if(prior?.summary===statement&&prior?.status===status)return {state,receipt:{status:'deduped',summary:'该私人记事已登记。'}};
  const entry=DL.normalizeEntry({...prior,category:'faction',party,partyKind:item.对象类型==='person'?'person':'group',location:place.name,scope:'personal',authorityScope:'仅限亲历或明确知情者',disambiguator:'私下政治往来',relation:mode==='传闻'?'传闻未核':relation||'私人往来',summary:statement,privateNote:statement,recentUpdate:statement,isPrivateOnly:true,status,statusLabel:mode==='传闻'?'传闻未核':'私人备忘',permissions:[],delivery:null,terms:{},refs:{},evidenceLog:[...A(prior?.evidenceLog).slice(-9),{day,hour,text:proof}]},state);return put(entry,prior);
 }
 if(mode==='过境许可'&&item.双方已答应!==true)return rejected(state,'尚未双方谈妥，不能记为通行许可。');
 if(mode==='关系记录'&&(ctx.classified?.flags?.isInquiry||item.仅私密===true)&&item.双方已答应!==true)return rejected(state,'目前只是询问或私下活动，不能自动改变公开关系。');
 const normalized={动作:'势力关系',操作:mode==='单方提议'?'单方提议':mode==='过境许可'?'过境许可':'记录关系',对象:party,对象类型:item.对象类型==='person'?'person':'group',关系:relation,代表范围:['personal','branch','group','mixed'].includes(item.代表范围)?item.代表范围:'personal',代表权限:clean(item.代表权限,160),地点:place.name,依据:proof,近况:statement,摘要:statement,区分线索:clean(item.区分线索,100),状态:mode==='单方提议'?'conditional':'active',双方已答应:item.双方已答应===true};
 if(mode==='过境许可'){const allow=clean(item.准许,150),deny=clean(item.禁止,150);if((!allow&&!deny)||(allow&&!proof.includes(allow))||(deny&&!proof.includes(deny)))return rejected(state,'许可允许及限制必须有明确双方约定。');Object.assign(normalized,{许可地点:place.name,准许:allow,禁止:deny,期限:clean(item.期限,60)});}
 // No money/items/orders/army fields accepted: those use their existing native transaction APIs.
 return FM.executeFactionAction(state,normalized,ctx);
}
function atlas(f){const records=[];for(const e of entries(f)){
 if(!e||e.isPrivateOnly||!['done','active','agreed','partial'].includes(e.status)||e.paused)continue;
 if(e.id?.startsWith('p7-politics:')){const id=e.id.slice(12),r=[...A(c().places),...A(c().regions)].find(x=>x.id===id&&publicPlace(x));if(r&&e.summary)records.push({placeId:id,kind:'situation',label:clean(e.relation,80),summary:clean(e.summary,240)});}
 if(['active','agreed','partial'].includes(e.status))for(const perm of A(e.permissions)){const r=resolve(perm.place);if(!r||(!perm.allow&&!perm.deny)||(e.expireDay&&Number(f?.世界与场景?.经过天数)>e.expireDay))continue;records.push({placeId:r.id,kind:'permission',label:clean(e.party,80),summary:[perm.allow&&'许可：'+clean(perm.allow),perm.deny&&'限制：'+clean(perm.deny),perm.until&&'期限：'+clean(perm.until)].filter(Boolean).join('；')});}
 }
 // Direct projection of actual player-held governance/military rights; never create or reinterpret grants.
 const G=root.BG3GovernanceCore;try{if(G&&f?.拓展?.领地治理&&G.validateStore(f.拓展.领地治理)){const g=G.get(f);for(const t of V(g.territories)){if(t.status!=='active')continue;const gp=g.places[t.place_id];if(!gp||gp.hidden||gp.status!=='active')continue;let r=A(gp.links).map(x=>resolve(x.id)).find(Boolean)||resolve(gp.name);if(!r)continue;const rights=G.activeRights(f,t.id);if(!rights?.length)continue;for(const right of rights.slice(0,4)){const perms=A(right.permissions).map(x=>({maintain:'维护',collect:'征收',spend:'支出',settle:'安置',appoint:'任命',work:'建设',control:'管理',passage:'通行',station:'驻守',transfer:'移交'})[x]).filter(Boolean);if(perms.length)records.push({placeId:r.id,kind:'right',label:clean(t.name,80),summary:'实际已获授权：'+perms.join('、')+'；'+clean(right.authority,80)});}}}}catch{}
 const LG=root.BG3LegionCore;try{if(LG&&f?.拓展?.军务详情&&LG.validateStore(f.拓展.军务详情)){for(const o of V(LG.getStore(f).orders)){const v=o.tempControl;if(v?.active!==true||o.commsState==='blocked')continue;const r=resolve(v.place);if(!r||!LG.CONTROL_LEVELS[v.level])continue;records.push({placeId:r.id,kind:'right',label:'军务实况',summary:LG.CONTROL_LEVELS[v.level].label+' · '+clean(v.basis,120)+'；军事状态不自动改写地契。'});}}}catch{}
 return records.slice(0,200);}
function lore(f,msg,where){
 const reg=A(c().regions).find(x=>x.id===where.regionId),text=String(msg??''),political=/家族|族长|主母|议会|执政|派系|改革|政治|信仰|政变|内战|停战|教会|解救|解放|奴隶|商会|控制|统治|通行|同盟|援军|效忠|资助|势力|护卫|贸易|商队|矿场|工坊|菌园|拜师|求学|研究|实验室|council|house baenre|politic|reform|faith|alliance|trade|guild|passage|army|study|research/iu.test(text);
 const named=A(c().people).filter(p=>/^NPC-SH-A1-/.test(p.id)&&A(p.places).some(i=>A(c().places).some(x=>x.id===i&&x.regionId===where.regionId))&&mention(p,text));
 const here=REGIONS.has(where.regionId),requested=A(c().regions).filter(x=>REGIONS.has(x.id)&&mention(x,text));
 const current=atlas(f).filter(x=>(x.kind!=='permission'||political)&&(x.placeId===where.placeId||x.placeId===where.regionId||(political&&requested.some(r=>x.placeId===r.id))));
 let out=current.length?['【本档已发生的局势与本人已知权利】'+current.slice(0,4).map(x=>x.label+'：'+x.summary).join('；')+'。旧地方底稿是初始状态；以已发生事实为准。']:[];
 if((here&&(political||named.length))||requested.length===1&&political){
  const relevant=requested.length===1?requested[0]:reg,rows=A(c().entries);
  if(relevant?.id==='MEN'){const branch=rows.find(x=>x.id==='P7-SEC-BAENRE-BRANCH');if(branch)out.push('【动态政治】'+branch.body);}
  if(relevant?.id==='SH'){
   const council=A(c().people).filter(x=>/^NPC-SH-A1-/.test(x.id));let candidates=council.filter(x=>mention(x,text));if(!candidates.length&&political)candidates=council.filter(x=>A(x.topics).some(k=>fold(text).includes(fold(k))));
   if(candidates.length)for(const x of candidates.slice(0,2)){const e=rows.find(y=>A(x.entries).includes(y.id));if(e)out.push('【'+e.title+'】'+e.body);}else if(/议会|政治|法师|学派|council|wizard/i.test(text))out.push('【沙玛斯接洽】可向索雷安咨询议会；代表人物分掌研究、交易、外交、防卫与学术事务。预约接洽不自动授予法术、学籍、公民资格或商铺。');
  }
  const regional=rows.find(x=>x.id==='P7-A1-REGIONAL-PLAY');if(regional)out.push('【幽暗地区生活与经营】'+regional.body);
  if(here&&political&&relevant?.id===where.regionId)out.push('实际发生且正文给出具体事实后才可提交 /冒险事件 {类型:"手札事项",动作:"P7政治",操作:"局势记录",地区:"当前地区标准名",地点:"确切地名",已发生:true,公开可知:true,控制者:"实际已经明确的控制方（没有则省略）",事实:"正文中的事实原句",依据:"含事实的正文原句"}。未公开的联系或传闻只用 私下往来 / 传闻，写对象、事实、依据，传闻不算既成历史；双方往来用 关系记录（对象、关系、代表范围、依据，个人同意不等于全组织）；过境许可必须写双方已答应:true、明确准许/禁止。计划、询问、未履行提议不改变现实。政治观察不授予资源；真实建设、雇佣、付款、供货、军队、受封权利均走原事务执行。');
 }
 if(political&&here){const priv=entries(f).filter(e=>e?.isPrivateOnly&&e.disambiguator==='私下政治往来'&&e.party&&text.includes(e.party)&&resolve(e.location,where.regionId));if(priv.length)out.push('【仅玩家本人及明确亲历者知情】'+priv.slice(0,2).map(e=>e.party+'：'+e.privateNote+(e.status==='rumor'?'（传闻未核）':'')).join('；')+'。不得让其他NPC主动说出或凭空获知。');}
 return out.join('\n').slice(0,4200);
}
root.BG3P7Politics=Object.freeze({execute,atlas,lore,resolve});if(typeof module==='object'&&module.exports)module.exports=root.BG3P7Politics;
})(globalThis);
