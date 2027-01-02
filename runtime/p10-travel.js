/* P10 北地旅行与往来适配器。P7/P8/P2/P3 掌握时钟、资产、原位置与账目；
 * 北地只读地理/显示 + 明确证据发给原事务。无独立财务、声望或角色复制。 */
;(function(root){'use strict';
if(root.BG3P10Travel)return;
const A=x=>Array.isArray(x)?x:[], O=x=>!!x&&typeof x==='object'&&!Array.isArray(x), T=(x,n=500)=>typeof x==='string'?x.replace(/[<>\u0000-\u001f]/gu,' ').trim().slice(0,n):'', N=x=>T(x,2000).normalize('NFKC').toLowerCase().replace(/\s+/gu,'').replace(/[’‘]/gu,"'"), eq=(a,b)=>!!N(a)&&N(a)===N(b), has=(s,k)=>!!N(k)&&N(s).includes(N(k)), own=(x,k)=>O(x)&&Object.hasOwn(x,k), cp=x=>JSON.parse(JSON.stringify(x)), vals=x=>Object.values(x??{}), ints=(x,lo=0,hi=1e8)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi, id=x=>typeof x==='string'&&/^[\p{L}\p{N}_.:+-]{1,150}$/u.test(x)&&!['__proto__','constructor','prototype'].includes(x), uniq=xs=>[...new Set(xs)], list=x=>A(x).filter(id);
const ROOTS=[
 {id:'p10.city.silverymoon',city:'SM',regionId:'SM',name:'银月城',aliases:['Silverymoon','银月城','SM-CORE','银月城（主城枢纽）','北方明珠'],atlasIds:['faerun-2901-491','sword-coast-3585-535'],mapId:'faerun-2901-491',layer:'p10-silverymoon'},
 {id:'p10.city.mithral-hall',city:'MH',regionId:'MH',name:'秘银厅',aliases:['Mithral Hall','秘银厅','MH-CORE','秘银厅（主城枢纽）','战锤故都'],atlasIds:['faerun-2692-367','sword-coast-3427-383'],mapId:'faerun-2692-367',layer:'p10-mithral-entrance'}];
const ROOTREG={SM:'银月城',MH:'秘银厅'};
const OLDROOTS=[
 {id:'sword-coast-2535-752',keys:['nw-main','faerun-1982-665'],name:'无冬城',english:'Neverwinter'},
 {id:'sword-coast-2892-1468',keys:['wd-main','faerun-2299-1301'],name:'深水城',english:'Waterdeep'},
 {id:'sword-coast-2614-597',keys:['gg-main','faerun-2046-524'],name:'冈特格瑞姆',english:'Gauntlgrym'}
];
const oldRoot=v=>OLDROOTS.find(r=>[r.id,r.name,r.english,...r.keys].some(x=>eq(x,v)));
const layerFor=(p,g,city)=>{if(p.id?.startsWith('MH')&&city==='MH'){const m=String(g?.layer??'').match(/L([0-5])/u);if(m)return ['p10-mithral-exterior','p10-mithral-entrance','p10-mithral-main','p10-mithral-forge','p10-mithral-mine','p10-mithral-deep'][Number(m[1])];}return typeof p.layer==='string'?p.layer:typeof p.map==='object'?p.map?.id:city==='SM'?'p10-silverymoon':g?.layer||'';};

const formalId=x=>/^(?:SM\d{2,3}|MH\d{2,3}|p10\.place\.[\p{L}\p{N}_.:-]+|p10\.city\.[a-z-]+)$/u.test(x??'');
let content={schema:1,formal:false,places:[],routes:[],actors:[],geography:[],links:[],atlasAliasGroups:[]}, legacy=[], lastSource=null;
const publicRow=x=>!!x&&(!x.visibility||x.visibility==='public')&&!x.secret&&!x.hidden&&!x.gm;
function configure(d){
 if(!O(d)||d.schema!==1)throw Error('北地内容格式无效');
 const valid=(x)=>O(x)&&id(x.id)&&publicRow(x);
 function unique(rows,check){let out=[],seen=new Set;for(const x of A(rows)){if(valid(x)&&check(x)&&!seen.has(x.id)){seen.add(x.id);out.push(cp(x));}}return out;}
 content={schema:1,formal:d.formal===true,
  places:unique(d.places,x=>formalId(x.id)||['SM-CORE','MH-CORE'].includes(x.id)||legacy.some(y=>y.id===x.id)).filter(x=>T(x.name)),
  routes:unique(d.routes,x=>/^p10\.route\./u.test(x.id)&&id(x.from)&&id(x.to)&&x.from!==x.to&&!A(x.requires).length&&!A(x.requiresAnyOf).length&&!x.requiresDiscovery),
  actors:unique(d.actors,x=>/^p10\.actor\./u.test(x.id)&&['person','group'].includes(x.kind)&&T(x.name)),
  geography:unique(d.geography,x=>formalId(x.id)||['SM-CORE','MH-CORE'].includes(x.id)||legacy.some(y=>y.id===x.id)),
  links:unique(d.links,x=>id(x.from)&&id(x.to)),
  atlasAliasGroups:A(d.atlasAliasGroups).filter(x=>O(x)&&id(x.canonical)&&Array.isArray(x.aliases)&&x.aliases.every(id)).map(cp)};
 if(!content.formal){content.places=[];content.routes=[];content.actors=[];content.geography=[];content.links=[];}
 return content.formal;
}
function configureLegacy(rows){legacy=A(rows).filter(x=>O(x)&&id(x.id)&&T(x.name)&&T(x.originalName)).map(x=>({id:x.id,name:x.name,originalName:x.originalName,mapId:x.id,aliases:[x.originalName],legacy:true,visibility:'public'}));return legacy.length;}
function current(){const c=root.BG3P10Content;if(c?.schema===1&&c!==lastSource){lastSource=c;configure(c);}return content;}
const geo=p=>current().geography.find(x=>x.id===p.id);
function cityOf(p){if(!p)return '';if(['SM','MH'].includes(p.city??p.regionId))return p.city??p.regionId;if(/^SM\d/u.test(p.id))return'SM';if(/^MH\d/u.test(p.id))return'MH';const r=ROOTS.find(x=>[x.id,...x.atlasIds,...x.aliases].includes(p.id));return r?.city??'';}
function normalize(p,flags={}){
 if(!p)return null;
 const g=geo(p),city=cityOf(p),r=ROOTS.find(x=>x.city===city);
 return {...p,...flags,id:p.id,name:T(p.name),aliases:uniq([p.originalName,...A(p.aliases),...A(p.atlasIds),...A(!city?g?.atlasIds:[] )].filter(Boolean)),regionId:city||p.regionId||'P10NORTH',
  mapId:city&&formalId(p.id)&&!p.id.startsWith('p10.city.')?p.id:p.mapId||g?.canonicalAtlasId||p.id,
  layer:layerFor(p,g,city),externalRegion:city?ROOTREG[city]:T(p.region||p.externalRegion||p.district||p.name),city,publicOnly:true};
}
const rootPoint=v=>ROOTS.find(r=>[r.id,r.name,...r.aliases,...r.atlasIds].some(x=>eq(x,v)));
function oldPoint(v){
 // Only coalesce atlas IDs against explicitly supplied alias groups. Different historical labels (town, ruins) stay separate.
 const d=current(),g=d.atlasAliasGroups.find(a=>[a.canonical,...a.aliases].some(x=>eq(x,v)));
 const r=rootPoint(v)||rootPoint(g?.canonical);
 if(r)return normalize(r,{formal:true});
 const direct=legacy.find(x=>eq(x.id,g?.canonical||v));
 if(direct)return normalize({...direct,aliases:uniq([...direct.aliases,...A(g?.aliases)])},{formal:true});
 return null;
}
function place(v){
 if(!id(v))return null;
 const rr=rootPoint(v);if(rr)return normalize(rr,{formal:true});const old=oldRoot(v);if(old)return normalize({id:old.id,name:old.name,originalName:old.english,aliases:old.keys,mapId:old.id,legacy:true},{formal:true});
 const direct=current().places.find(x=>x.id===v);
 const oldAnchor=legacy.find(x=>eq(x.id,v));const ax=direct?[]:current().places.filter(x=>!cityOf(x)&&A(geo(x)?.atlasIds).some(y=>eq(y,v))&&(/区域枢纽|原图/u.test(geo(x)?.layer??'')||oldAnchor&&[x.name,...A(x.aliases)].some(n=>eq(n,oldAnchor.name)||eq(n,oldAnchor.originalName))));
 const f=direct||(ax.length===1?ax[0]:null);
 if(f)return normalize(f,{formal:true});
 // The map designer's rows are browseable candidates before Gemini. They are never claimed as canonical routes.
 const m=root.BG3P10Map?.place?.(v)??root.BG3P10Map?.point?.(v);
 if(m&&publicRow(m)&&formalId(m.id))return normalize(m,{formal:m.formal===true&&current().formal,designOnly:!(m.formal===true&&current().formal)});
 return oldPoint(v);
}
function resolve(v,region='',state){
 const raw=T(v,200);if(!raw)return null;const explicit=place(raw);if(explicit)return explicit;
 const r=rootPoint(raw);if(r)return normalize(r,{formal:true});const o=oldRoot(raw);if(o)return place(o.id);
 const d=current(),hint=rootPoint(region)?.city||(/^SM$/i.test(region)?'SM':/^MH$/i.test(region)?'MH':'');
 const exact=d.places.filter(x=>[x.name,...A(x.aliases),x.originalName].some(a=>eq(a,raw))).map(x=>normalize(x,{formal:true})).filter(x=>!hint||x.city===hint);
 if(exact.length===1)return exact[0];if(exact.length>1)return null;
 const m=root.BG3P10Map?.resolve?.(raw,region,state);
 if(m&&publicRow(m)&&formalId(m.id))return normalize(m,{formal:m.formal===true&&d.formal,designOnly:!(m.formal===true&&d.formal)});
 // Legacy aliases are exact, and duplicated names may only resolve through confirmed equivalence.
 const old=legacy.filter(x=>[x.name,x.originalName,...x.aliases].some(a=>eq(a,raw))).map(x=>oldPoint(x.id)).filter(Boolean);
 const u=uniq(old.map(x=>x.id));if(u.length===1)return old[0];const linked=old.filter(isLinked);if(uniq(linked.map(x=>x.id)).length===1&&linked.length)return linked[0];
 // A player's exact existing local custom point is allowed, but never fabricate it.
 const rows=Object.entries(state?.拓展?.费伦自由纪?.location_registry??{}).filter(([k,r])=>id(k)&&eq(r?.name,raw)&&(!region||eq(r?.region,region))&&['custom','explored'].includes(r.kind));
 if(rows.length===1&&(hint||rootPoint(rows[0][1].region)))return normalize({id:rows[0][0],name:rows[0][1].name,city:hint||rootPoint(rows[0][1].region)?.city,externalRegion:rows[0][1].region,customTravel:true},{formal:false});
 return null;
}
function endpoint(v){return place(v);}
function isCore(p){return !!p&&(formalId(p.id)||['SM','MH'].includes(p.city)||p.customTravel);}
function actual(state){
 const w=state?.世界与场景??{},p=resolve(w.当前地点,w.当前区域,state);
 if(!p)return null;
 const inCity=rootPoint(w.当前区域)?.city;
 if(isCore(p)&&(!inCity||!p.city||inCity===p.city))return p;
 // Legacy anchors are recognized only once connected to a formal north route: don't hijack Neverwinter/Waterdeep travel.
 if(current().routes.some(r=>[r.from,r.to,...A(r.via)].some(k=>endpoint(k)?.id===p.id)))return p;
 return null;
}
function isLinked(p){return !!p&&current().routes.some(r=>[r.from,r.to,...A(r.via)].some(k=>endpoint(k)?.id===p.id));}
function activeTravelScope(state,scene,events,msg){const w=state?.世界与场景??{},sc=scene??w,old=actual(state),dest=resolve(sc.当前地点,sc.当前区域,state),e=A(events).find(x=>x?.类型==='手札事项'&&['旅行','赶路','出行','travel','P10旅行'].includes(x.动作)),explicit=resolve(e?.目的地ID??e?.目的地??e?.目标,w.当前区域,state);
 return !!(isCore(old)||isCore(dest)||isCore(explicit)||e?.路线ID?.startsWith('p10.route.')||old&&isLinked(old)&&explicit&&isLinked(explicit));
}
function existingOrigin(state){const w=state?.世界与场景??{},n=T(w.当前地点,120),r=T(w.当前区域,120);if(!n||!r)return null;return resolve(n,r,state)??{id:'p10-existing-scene',name:n,regionId:'P10NORTH',externalRegion:r,customTravel:true,ephemeral:true};}
function terrain(state,destination){const p=actual(state),q=typeof destination==='string'?resolve(destination,'',state):destination;return [p,q].filter(Boolean).some(x=>/^p10-mithral-(?:main|forge|mine|deep)$/u.test(x.layer||x.map?.id||''))?'地下':'';}
function samePoint(a,b){return !!a&&!!b&&(a.id===b.id||A(a.atlasIds).includes(b.id)||A(b.atlasIds).includes(a.id));}
function routeRows(){
 const d=current();return d.routes.map(x=>{
   const a=endpoint(x.from),b=endpoint(x.to),via=A(x.via).map(endpoint);
   if(!a||!b||via.length!==A(x.via).length||via.some(v=>!v)||samePoint(a,b)||[a,b,...via].some(p=>p.designOnly))return null;
   const direction=/单向|one.way/i.test(String(x.direction??''))?'单向':'双向';
   const surveyOnly=x.id==='p10.route.sea-and-desert'||x.id==='p10.route.underdark-olddelzoun'||x.id==='p10.route.north-icewind';

   return {...x,from:a.id,to:b.id,via:via.map(v=>v.id),direction,surveyOnly,mode:A(x.modes).map(v=>T(v,80)).filter(Boolean).join(' / ')||T(x.mode,80),visibility:'public',
    playerConditions:T(x.conditions,300),playerTimeBasis:T(x.timeBasis,300),playerCostBasis:T(x.costBasis,300),playerViaLabels:via.map(v=>v.name)};
  }).filter(Boolean);
}
function routeBetween(a,b,routeId=''){
 if(!a||!b||samePoint(a,b))return null;
 const routes=routeRows().filter(r=>!r.surveyOnly&&(!routeId||eq(r.id,routeId))).flatMap(r=>{
    const chain=[r.from,...r.via,r.to],i=chain.indexOf(a.id),j=chain.indexOf(b.id);
    if(i<0||j<0||i===j||i>j&&r.direction!=='双向')return [];
    const section=i<j?chain.slice(i,j+1):chain.slice(j,i+1).reverse(),via=section.slice(1,-1);
    return [{...r,from:a.id,to:b.id,via,playerViaLabels:via.map(k=>endpoint(k)?.name||k)}];
 });
 if(!routes.length)return null;if(routes.length===1)return routes[0];
 // Same verified corridor subsection may be named in multiple formally supplied corridors.
 if(routes.every(r=>JSON.stringify(r.via)===JSON.stringify(routes[0].via)))return routes[0];
 return null;
}
function knownWhere(f,p){
 if(!p)return false;if(p.visibility&&p.visibility!=='public')return false;if(!p.designOnly)return true;
 // Design-only points are plausible public geography, usable upon actual explicit narrative visit only.
 return true;
}
function routeAvailable(f,r){return !!r&&!r.surveyOnly&&routeRows().some(x=>x.id===r.id&&!x.surveyOnly);}
const movement=/(?:抵达|到达|走到|走进|进入|来到|踏入|飞抵|回到|返回|登上|靠岸|传送(?:至|到)|arrived|entered|reached)/iu;
const notFact=/(?:尚未|未能|还没|没有抵达|没到达|预计|准备|计划|如果|假设|假如|将会|将要|可能|听说|传闻|曾经|上次|并未|未曾|would|not yet|if we)/iu;
const remote=/(?:派出的|派去的|你派出的|你委派的|你的商队|你命令|你让|你的信使|你的部下|你的卫队|your caravan|your envoy)/iu;
const actorMention=(f,s)=>[f?.主角?.姓名,'你们','你','主角','我们','一行','队伍','全队','your party','you','we'].some(k=>k&&has(s,k));
const mentionPoint=(p,s)=>[p?.name,p?.originalName,...A(p?.aliases)].some(k=>T(k).length>=2&&has(s,k));
function arrivalProof(f,p,reply){return String(reply??'').split(/[。！？；\n]+/u).find(s=>movement.test(s)&&!notFact.test(s)&&!remote.test(s)&&actorMention(f,s)&&mentionPoint(p,s))||'';}
const fail=reason=>({ok:false,reason});
function validateArrival(prior,next,{old,dest,event,reply,message,mode,route,events}={}){
 if(!isCore(old)&&!isCore(dest)&&!/^p10\.route\./u.test(event?.路线ID??'')&&!route?.id?.startsWith('p10.route.'))return {ok:true};
 if(!dest||!old||!knownWhere(prior,dest))return fail('尚未确定实际出入口或可知目的地。');
 if(!arrivalProof(prior,dest,reply))return fail('尚无本人真实抵达的叙述，未移动主角。');
 if(event?.路线ID==='p10.route.sea-and-desert'||event?.路线ID==='p10.route.underdark-olddelzoun'||event?.路线ID==='p10.route.north-icewind')return fail('该条为条件性远征资料，不能当作已开放的直接路线；请先核实实际通路并分段走。');
 if(route?.id?.startsWith('p10.route.')&&!routeAvailable(prior,route))return fail('该路线尚未确认，不能按地图示意直接通行。');
 if(samePoint(old,dest))return {ok:true};
 const insideMH=dest.id==='p10.city.mithral-hall'||/^p10-mithral-(?:entrance|main|forge|mine|deep)$/u.test(dest.layer??'');
 if(insideMH&&old.layer!==dest.layer){
   const bulky=companionRows(prior).filter(x=>!x.reference&&x.assignment==='随行'&&/(?:超大型|巨型|huge|gargantuan)/iu.test(x.bodySize??'')&&root.BG3P8Companions?.sameLocation?.(x.location,root.BG3P8Companions.actual(prior)));
   if(bulky.length)return fail('巨兽需先在守护者之谷实际安排留驻/寄养，并完成真实交接后再进入秘银厅。');
   if(/大型(?:车队|马车|货车)|重型车队/u.test(message??'')&&!/(?:卸货|换装|换乘|矿车|寄存)/u.test(reply??''))return fail('大型车队须先在谷口实际卸货换装，不直接开进山厅。');
 }
 const teleport=/(?:传送|位面转移|teleport)/iu.test(String(mode??'')+' '+String(event?.方式??''));
 if(teleport)return {ok:true}; // P7 validates real teleport resource/ability and known place before this adapter.
 // Named route requires actual narrative stops, no invented endpoint shortcuts.
 if(route?.id?.startsWith('p10.route.')){
   const water=/(?:水路|水行|浅舟|乘舟|货船|独木舟|river|water)/iu.test(String(mode??'')+' '+String(event?.方式??'')),sea=/(?:海船|海路|航海|帆船|sea)/iu.test(String(mode??'')+' '+String(event?.方式??''));
   if(sea)return fail('该正式走廊不是已核实的海路。');
   if(water&&(!['p10.route.rauvin-road','p10.route.sm-everlund'].includes(route.id)||!/(?:乘舟|登船|划船|小舟|水路|河运|船夫|渡船)/u.test(reply)))return fail('未确认该走廊有实际可用的水运安排。');
   if(route.id==='p10.route.sm-mh'&&dest.id==='p10.city.mithral-hall'&&!/(?:担保|荐信|凭信|通行许可|获准|放行)/u.test(reply))return fail('入秘银厅须有实际担保或准许通行。');
   if(route.id==='p10.route.mh-orcs'&&dest.id==='p10.place.dark-arrow-keep'&&!/(?:停火信物|互市信物|调解席|熟识部族|信物|获准|放行)/u.test(reply))return fail('接近兽人互市要求实际获准或信物。');
   const ids=route.from===old.id?A(route.via):A(route.via).slice().reverse();
   for(const k of ids){const p=endpoint(k);if(!p||!arrivalProof(prior,p,reply))return fail('请先确认实际途经'+(p?.name||'中转点')+'。');}
   return {ok:true};
 }
 const sameCity=old.city&&old.city===dest.city;
 if((dest.id==='MH48'||old.id==='MH48')&&!/(?:值守队长|守卫|守门).{0,25}(?:放行|开门|许可|准许)|(?:查明|找到).{0,20}(?:旧道|通路).{0,20}(?:获准|放行)/u.test(reply))return fail('深路封门默认封闭，须有实际获准开启与通行的叙述。');
 if(dest.id==='p10.place.skt-eye-allfather'&&!/(?:开门|打开.{0,10}门|符文门.{0,10}(?:开启|打开)|已获|获准).{0,20}/u.test(reply))return fail('父神之眼需要实际找到并开启入口，不随北地交通自动解锁。');

 const line=String(reply??'');
 if(sameCity){
   if(old.layer&&dest.layer&&old.layer!==dest.layer&&!/(?:升降井|绞盘|台阶|梯道|楼梯|坡道|下井|上井|地道|栈道|换层|lift|stairs|shaft)/iu.test(line))return fail('跨层需实际找到并走过可行的通路。');
   return {ok:true};
 }
 // Unknown cross-region journey is not automatically a direct route: a genuine DM-adjudicated route with named traversed stops.
 const vias=A(event?.途经??event?.中转点).map(k=>resolve(k,'',prior));
 if(!vias.length||vias.some(p=>!p||samePoint(p,old)||samePoint(p,dest)||!arrivalProof(prior,p,line)))return fail('没有核实直接通路；可先问路，或在实际行程中逐段交代经过的中转处。');
 if(new Set(vias.map(x=>x.id)).size!==vias.length)return fail('中转路线存在重复或未确定标识。');
 return {ok:true};
}
function plan(f,target){const a=actual(f)??root.BG3P7Travel?.where?.(f),b=typeof target==='string'?resolve(target,'',f):target;const r=routeBetween(a,b);return {origin:a?.name||f?.世界与场景?.当前地点||'',destination:b?.name||'',route:r?{id:r.id,via:r.playerViaLabels,mode:r.mode,timeBasis:r.playerTimeBasis,costBasis:r.playerCostBasis,conditions:r.playerConditions}:null,note:r?'询价与计划不移动；依实际旅程、费用与到达结算。':b?'可打听实际路线，现时未确认直接通路。':'请选择可辨认的地点。'};}
const nativeJobs=f=>f?.拓展?.个人势力?.jobs?.jobs??{}, sites=f=>f?.拓展?.个人据点?.sites??{}, p2=f=>f?.拓展?.个人据点?.p2?.sites??{}, orgs=f=>f?.拓展?.个人势力?.org?.orgs??{}, people=f=>f?.拓展?.个人势力?.org?.people??{}, deals=f=>root.BG3DealingsCore?.getStore?.(f)?.entries??{};
const safeOpId=(ctx,op,...v)=>{let h=2166136261;for(const c of [ctx.floorKey,op,...v].join('|'))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return 'p10.'+op+'.'+h.toString(36);};
const outcome=(state,summary,status='pending_decision',more={})=>({state,receipt:{status,summary,...more}});
const opIntent={
 contact:/询|问|联系|回信|打听|托人|write|ask|contact/iu,
 agreement:/同意|确认|答应|签订|约定|接受|拒绝|改约|agree|sign|accept/iu,
 dispatch:/派|安排|委托|交给|护送|运货|启程|dispatch|send|escort/iu,
 result:/回报|报告|查明|结果|送到|抵达|完成|report|arriv|result/iu,
 recall:/召回|撤回|返回|返程|收兵|recall|return/iu,
 steward:/任命|委任|委托经营|管事|管理|管家|appoint|delegate/iu,
 board:/寄养|托养|留驻|留下|留在|托付|board|stable/iu,
 retrieve:/接回|领回|取回|重逢|retrieve|collect/iu,
 military:/派兵|军令|军务|调兵|军情|驻扎|military|legion/iu,
 sale:/交货|出售|卖|结款|交付|sell|deliver/iu, pay:/收到|收款|尾款|结清|collect|pay/iu,
 delay:/延期|延后|推迟|delay/iu};
const opMap={'询价':'contact','问路':'contact','接洽':'contact','答应':'agreement','拒绝':'agreement','改约':'agreement','关系记录':'agreement','护送':'dispatch','运货':'dispatch','派遣':'dispatch','委托向导':'dispatch','远征回报':'result','召回':'recall','委托经营':'steward','寄养旅伴':'board','留驻旅伴':'board','取回旅伴':'retrieve','军务':'military','交货':'sale','收款':'pay','延期':'delay'};
function evidence(item,ctx,kind){
 const raw=T(item?.依据,1200),msg=String(ctx?.message??''),reply=String(ctx?.reply??'');
 if(!id(String(ctx?.floorKey??''))||!raw||!reply.includes(raw)||notFact.test(raw)||ctx.localCombat||ctx.classified?.flags?.isHypothesis||!opIntent[kind]?.test(msg))return '';
 if(/(?:不要|先不|暂不|不必|未获|没有同意)/u.test(msg)&&kind!=='contact'&&kind!=='agreement')return '';
 return raw;
}
function actorFor(item,proof,state){
 const k=T(item.对象ID,150),n=T(item.对象,120),rows=current().actors;
 const exact=rows.filter(x=>[x.id,x.name,...A(x.aliases)].some(v=>eq(v,k||n)));
 if(exact.length>1)return null;
 const actor=exact[0];
 if(k&&(!actor||k!==actor.id)){
   const native=vals(deals(state)).filter(e=>e.disambiguator===k&&(e.party===n||!n)&&has(proof,e.party));if(native.length!==1)return null;
   return {id:k,name:native[0].party,kind:native[0].partyKind||'person',aliases:[]};
 }
 if(actor&&!([actor.name,...A(actor.aliases),n].filter(Boolean).some(x=>has(proof,x))))return null;
 if(!actor&&(!n||!has(proof,n)))return null;
 return actor?{...actor,name:actor.name}: {id:'',name:n,kind:'person',aliases:[]};
}
function entryFor(state,item,actor){const candidates=vals(deals(state)).filter(e=>e&&!['archived','cancelled'].includes(e.status)&&(!actor||e.disambiguator===actor.id&&!!actor.id||[actor.name,...A(actor.aliases)].some(x=>eq(e.party,x))));const k=T(item.往来ID,150);if(k)return candidates.find(x=>x.id===k)??null;return candidates.length===1?candidates[0]:null;}
function contact(state,item,ctx,proof,kind){
 const D=root.BG3DealingsCore;if(!D?.executeDealingAction)return outcome(state,'往来暂未就绪。','narrative_only');
 const a=actorFor(item,proof,state);if(!a)return outcome(state,'请确认实际联系人，重名时选择已有档案。');
 const e=entryFor(state,item,a);
 if(item.往来ID&&!e||e?.locked)return outcome(state,'未找到可更改的实际往来。');
 if(!e&&vals(deals(state)).filter(x=>eq(x.party,a.name)).length>1)return outcome(state,'同一联系人已有多项记录，请选择具体往来。');
 if(kind==='contact'&&e&&['agreed','active','partial','done'].includes(e.status))return outcome(state,'只询问，不改已有约定。','inquiry');
 const msg=T(item.摘要||item.条款||proof,350);if((item.摘要||item.条款)&&!has(proof,msg))return outcome(state,'请以已发生的答复作为记录。');
 if(item.操作==='关系记录'){
   if(item.双方已答应!==true||!root.BG3FactionMemory?.executeFactionAction)return outcome(state,'关系须由实际本人和授权范围确认。');
   return root.BG3FactionMemory.executeFactionAction(state,{操作:'记录关系',对象:a.name,对象类型:a.kind==='group'?'group':'person',区分线索:e?.disambiguator||a.id,关系范围:'personal',关系权限:'仅限本人实际往来',地点:state?.世界与场景?.当前地点,关系:T(item.关系,80),条款:msg,事实:msg,依据:proof},ctx);
 }
 if(kind==='agreement'&&item.操作!=='拒绝'&&(item.双方已答应!==true||!/(?:同意|答应|确认|签订|谈妥|accepted|agreed)/iu.test(proof)))return outcome(state,'约定未确认；只保留询问。','inquiry');
 const action=kind==='contact'?'询问':item.操作==='拒绝'?'拒绝':item.操作==='改约'?'附条件':'答应';
 const args={操作:action,对象:a.name,对象类型:a.kind==='group'?'group':'person',区分线索:e?.disambiguator||a.id,地点:state?.世界与场景?.当前地点,归属范围:'personal',范围说明:'实际往来，不授予组织整体权力',类别:item.类别==='trade'?'trade':item.类别==='supply'?'supply':'custom',摘要:msg,条款:msg,依据:proof};
 if(kind==='agreement')for(const k of ['货品','数量','单价','付款方式','交货地点','据点','原合同'])if(own(item,k))args[k]=item[k];
 return D.executeDealingAction(state,args,e?{...ctx,resolvedSupply:e.id}:ctx);
}
function native(state,event){const D=root.BG3DomainP1Core;if(!D?.quote||!D?.transition)return outcome(state,'原有事务系统未就绪。','narrative_only');try{
 const e={...event,scope:event.scope||'p10:'+event.id},q=D.quote(state,e);if(!q?.ok)return outcome(state,q?.reason||'原事务未获授权。','blocked_auth');const r=D.transition(state,{...e,confirmed:true,quote_token:q.token});return {state:r.state,receipt:{status:'executed',summary:T(r.receipt?.summary)||'已交给原事务系统。',native:r.receipt??null}};
 }catch(e){return outcome(state,T(e.message)||'原事务未通过。','blocked_auth');}}
function personRows(f,item){
 const a=Array.isArray(item.人员ID)?list(item.人员ID):id(item.人员ID)?[item.人员ID]:[];
 if(!a.length||uniq(a).length!==a.length||!own(orgs(f),item.组织ID)||a.some(k=>!own(people(f),k)||['pet','player'].includes(people(f)[k].kind)))return null;
 const n=ints(item.人数,1,100000)?item.人数:a.length;if(a.length>1&&n!==a.length)return null;
 return a.map(k=>({person_id:k,count:a.length===1?n:1}));
}
function dispatch(f,item,ctx,proof){
 const ps=personRows(f,item),target=T(item.目的地,120),route=T(item.路线,280),hours=item.小时,budget=item.预算??0;
 if(!ps||!target||!route||!ints(hours,1,8760)||!ints(budget,0,1e8)||!has(proof,target)||!has(proof,route)||!/(?:答应|接受|启程|出发|派出|装车|装船|已安排|departed|accepted)/iu.test(proof))return outcome(f,'须指定已有组织、实际人员、路线与已承诺的派遣条件。');
 if(budget>0&&!has(proof,String(budget)))return outcome(f,'实际授权的预算尚未明确。');
 const jid=safeOpId(ctx,'job',item.组织ID,ps.map(x=>x.person_id+':'+x.count).join(','),item.出发地据点??'',item.目的地据点??target,item.货物ID??'',item.数量??'',item.操作);
 if(nativeJobs(f)[jid])return outcome(f,'同一原派遣已登记。','deduped',{jobId:jid});
 const stock=item.操作==='运货';let e={id:jid,type:item.暂未出发===true?'job.draft':'job.dispatch',org_id:item.组织ID,job_id:jid,kind:stock?'transport':item.操作==='护送'||item.操作==='委托向导'?'custom':'intel',target,route,hours,people:ps,source:{kind:'personal'},budget,objective:T(item.任务内容||proof,280),allow_absence:item.允许离岗===true};
 if(stock){const s=item.出发地据点,d=item.目的地据点,h=p2(f)[s]?.stock?.items?.[item.货物ID],qty=item.数量;if(!id(s)||!id(d)||s===d||sites(f)[s]?.status!=='owned'||sites(f)[d]?.status!=='owned'||!h||h.reserved||!ints(qty,1,h.item?.数量??0)||!has(proof,h.item?.名称)||!has(proof,String(qty))||![sites(f)[d]?.location,sites(f)[d]?.name].some(v=>eq(v,target)))return outcome(f,'需确认实际起讫仓库、原库存实例与明确数量。');e={...e,site_id:s,target_site_id:d,transport:{site_id:s,destination:d,rows:[{stock_id:item.货物ID,quantity:qty}]}};}
 // Native P9 shared delegation lives on exactly one P8 row (not a second animal store).
 let animal=null;if(item.旅伴ID){const B=root.BG3P8Companions;animal=B?.read?.(f)?.rows?.find(x=>x.id===item.旅伴ID);if(!animal||animal.reference||animal.ownership!=='拥有'||animal.delegatedTo||animal.p9?.busy?.status==='active'||!B.sameLocation(animal.location,B.actual(f))||!has(proof,animal.name)||!/(?:交给|托付|交接|带上)/u.test(proof)||item.暂未出发||!root.BG3P9Beasts?.apply)return outcome(f,'旅伴须实际在场、由本人拥有并完成明确交接。');}
 const r=native(f,e);if(r.receipt.status!=='executed')return r;
 if(animal){const j=nativeJobs(r.state)[jid];if(!j||j.status!=='executing')return outcome(f,'原派遣尚未实际开始。');const a=root.BG3P9Beasts.apply(r.state,{type:'delegate',id:animal.id,kind:stock?'trade':'escort',target:target,jobId:jid,eventId:safeOpId(ctx,'animal',animal.id,jid),fee:0},{confirmed:true,nativeJobVerified:true});if(!a?.ok)return outcome(f,'旅伴未能实际交接，未提交本笔派遣。');return {...r,state:ctx.afterCompanions?a.state:r.state,receipt:{...r.receipt,jobId:jid,summary:'原派遣与已核实的交接按原档案办理。'}};}
 return {...r,receipt:{...r.receipt,jobId:jid}};
}
function jobControl(f,item,ctx,proof,kind){const k=item.派遣ID,j=nativeJobs(f)[k];if(!id(k)||!j)return outcome(f,'未找到该原派遣。');const e={id:safeOpId(ctx,kind,k),type:kind==='recall'?'job.recall':'job.result',org_id:j.org_id,job_id:k,evidence:proof};if(kind==='result'){if(!/(?:抵达|到达|完成|查明|交付|回报|arriv|complete|report)/iu.test(proof)||!T(item.结果)||!has(proof,item.结果))return outcome(f,'须有已经发生的回报，不提前结算货物和人员。');e.result=T(item.结果,600);e.finish=item.已完成===true;if(j.transport){const t=p2(f)[j.transport.site_id]?.stock?.transports?.[j.transport.transport_id];return ['arrived','returned'].includes(t?.status)?outcome(f,'原运单已记录实际状态，回报不重复结算。','executed',{jobId:k,transportStatus:t.status}):outcome(f,'原运单尚未实际到达或返回；不提前交割。');}}return native(f,e);}
function companion(f,item,ctx,proof,kind){
 const B=root.BG3P8Companions;if(!B?.apply)return outcome(f,'原旅伴系统未就绪。','narrative_only');const rows=B.read(f)?.rows??[],r=rows.find(x=>x.id===item.旅伴ID);
 if(!r||r.reference||!has(proof,r.name)||!B.sameLocation(r.location,B.actual(f)))return outcome(f,'请选择实际在场的旅伴编号；不能用姓名推定其它同名个体。');
 if(r.delegatedTo||r.p9?.busy?.status==='active'){
   if(kind!=='retrieve'||!root.BG3P9Enterprise?.canRecall?.(f,r))return outcome(f,'此个体仍在原委托中，尚未实际返回。');
   const jk=r.p9?.busy?.jobId;if(!jk)return outcome(f,'此个体缺少原委托归还凭据。');
   const q=root.BG3P9Beasts.apply(f,{type:'recall',id:r.id,jobId:jk,eventId:safeOpId(ctx,'animal-return',r.id,jk),proof},{confirmed:true,nativeJobVerified:true,jobReturned:true});
   return q?.ok?outcome(q.state,'已按原派遣接回该旅伴。','executed'):outcome(f,q?.error||'尚未完成交接。');
 }
 const fee=item.费用??0;if(!ints(fee,0,1e7)||fee&&!/(?:支付|付出|交付|缴纳|花费)/u.test(proof)||fee&&!has(proof,String(fee)))return outcome(f,'请先明确实际支付的费用。');
 const e={type:kind==='retrieve'?'retrieve':'assign',id:r.id,eventId:safeOpId(ctx,kind,r.id),fee};
 if(kind==='board'){
  e.assignment=item.操作==='寄养旅伴'?'寄养':'留驻';const place=T(item.寄养处,120),host=T(item.照管人,120);
  if(!/(?:寄养|托养|留在|留下|安置)/u.test(proof)||!place||!host||!has(proof,place)||!has(proof,host))return outcome(f,'须在实际地点由明确看护人接手。');
  e.boarding={facility:place,host,siteId:T(item.据点ID,80)};
 }else if(!/(?:接回|领回|取回|归还|交还)/u.test(proof))return outcome(f,'尚未实际接回。');
 const q=B.apply(f,e,{confirmed:true,narrative:true,prior:ctx.prior,floorKey:ctx.floorKey});return q?.ok?outcome(q.state,q.duplicate?'同一旅伴安排已登记。':'已记入该旅伴本人档案。',q.duplicate?'deduped':'executed'):outcome(f,q?.error||'原旅伴安排未通过。');
}
function sale(f,item,ctx,proof,kind){
 const a=actorFor(item,proof,f),entry=a&&entryFor(f,item,a),D=root.BG3DealingsCore;
 if(!entry||entry.locked||!D?.upsertManual)return outcome(f,'需明确实际已确认的原往来。');
 if(kind==='pay'||kind==='delay'){
  if(kind==='pay'){const s=p2(f)[entry.refs?.siteId]?.trade?.sales?.[entry.refs?.saleId];if(!s||!ints(item.实收,1,s.amount-(s.paid_amount??0))||!id(item.付款凭证)||!has(proof,String(item.实收))||!/(?:收到|到账|付给|结清|paid|received)/iu.test(proof))return outcome(f,'需原销售单及唯一实收凭证，不按报价入账。');}
  if(kind==='delay'&&(!ints(item.天数,1,3650)||item.双方已答应!==true))return outcome(f,'延期需双方确认。');
  return D.executeDealingAction(f,{操作:kind==='pay'?'收款':'延后',对象:entry.party,区分线索:entry.disambiguator,实收:item.实收,付款凭证:item.付款凭证,天数:item.天数,依据:proof,条款:entry.summary},{...ctx,resolvedSupply:entry.id});
 }
 if(!['agreed','active','partial'].includes(entry.status)||entry.refs?.saleId)return outcome(f,'原约定尚未可交割或已交割。');
 const sid=item.据点ID,h=p2(f)[sid]?.stock?.items?.[item.货物ID],q=item.数量,p=item.单价,site=sites(f)[sid];
 if(site?.status!=='owned'||!h||h.reserved||!ints(q,1,h.item?.数量??0)||!ints(p,1,1e6)||!id(h.item?.目录ID)||!has(proof,h.item?.名称)||!has(proof,String(q))||!has(proof,String(p))||!/(?:交付|交货|收到|交给|卸货|deliver|received)/iu.test(proof))return outcome(f,'须核实原库存、实际交割及金额。');
 if(entry.terms?.item&&![h.item.名称,h.item.目录ID].some(x=>eq(x,entry.terms.item))||entry.terms?.unitPrice!=null&&entry.terms.unitPrice!==p||entry.terms?.qty!=null&&entry.terms.qty!==q)return outcome(f,'货品或价格与约定不同，先改约。');
 const present=root.BG3DomainP1Core?.present?.(f,site)===true,t=p2(f)[item.起始仓库]?.stock?.transports?.[item.原运单ID];
 if(!present&&!(item.已确认交收===true&&t?.status==='arrived'&&t.to===sid&&A(t.summary).some(x=>eq(x.name,h.item.名称)&&x.quantity>=q)))return outcome(f,'须本人实际到场或已有原运单交割凭证。');
 const saleId=safeOpId(ctx,'sale',entry.id,sid,item.货物ID,q,p),r=native(f,{id:saleId,type:'trade.sell',site_id:sid,stock_id:item.货物ID,catalog_id:h.item.目录ID,qty:q,unit_price:p,buyer:entry.party,due_day:(f.世界与场景?.经过天数??1)+(ints(item.账期天数,0,3650)?item.账期天数:0)});
 if(r.receipt.status!=='executed')return r;
 const s=p2(r.state)[sid]?.trade?.sales?.[saleId];if(!s||s.buyer!==entry.party)return outcome(f,'原销售单未确认，不写入额外账目。');
 const remaining=Math.max(0,s.amount-(s.paid_amount??0)),u=D.upsertManual(r.state,{id:entry.id,refs:{siteId:sid,saleId},status:remaining?'partial':'done',statusLabel:remaining?'待收原账余款':'已结清',pendingFrom:remaining?'npc':'none',nextWait:remaining?'等实际收款':''},{note:proof});
 if(!u?.ok)return outcome(f,'原销售与往来引用不可同时保存，保持原状。');
 return outcome(u.state,'实际货物与销售均已登记原账。','executed',{saleId});
}
function execute(state,item,ctx={}){
 if(!O(item)||item.动作!=='P10北地往来'||state?.当前遭遇?.战斗中||ctx.localCombat)return outcome(state,'当前无适用北地事项。','narrative_only');try{
 const k=opMap[item.操作],proof=k&&evidence(item,ctx,k);
 if(!k||!proof)return outcome(state,'仅为想法、询问或未完成安排，未结算。','narrative_only');
 if(k==='contact'||k==='agreement')return contact(state,item,ctx,proof,k);
 if(k==='dispatch')return dispatch(state,item,ctx,proof);
 if(k==='result'||k==='recall')return jobControl(state,item,ctx,proof,k);
 if(k==='board'||k==='retrieve')return ctx.afterCompanions?companion(state,item,ctx,proof,k):outcome(state,'已核实旅伴安排，随原旅伴档案提交。','narrative_only');
 if(k==='sale'||k==='pay'||k==='delay')return sale(state,item,ctx,proof,k);
 if(k==='steward'){const sid=item.据点ID,mid=item.成员ID,m=p2(state)[sid]?.home?.members?.[mid];if(sites(state)[sid]?.status!=='owned'||!m?.employed||m.status!=='lodged'||!has(proof,m.name)||!/(?:同意|答应|接手)/u.test(proof))return outcome(state,'请核实实际在岗、本人同意的原有成员。');return native(state,{id:safeOpId(ctx,'steward',sid,mid),type:'steward.appoint',site_id:sid,member_id:mid});}
 if(k==='military'){const G=root.BG3LegionCore,cmd=item.原军令;if(!O(cmd)||!G?.executeMilitaryAction)return outcome(state,'军务请沿用原军令办理。');return G.executeMilitaryAction(state,{...cmd,依据:proof},ctx);}
 return outcome(state,'未执行。');
 }catch(e){return outcome(state,T(e.message)||'原事务未通过。','blocked_auth');}
}
function afterCompanions(state,prior,events,ctx={}){
 let f=state;if(ctx.localCombat||!ctx.floorKey)return f;
 for(const item of A(events)){
  if(item?.类型!=='手札事项'||item.动作!=='P10北地往来'||!item.旅伴ID)continue;
  const k=opMap[item.操作],proof=k&&evidence(item,ctx,k);if(!proof)continue;
  const B=root.BG3P8Companions,r=B?.read?.(f)?.rows?.find(x=>x.id===item.旅伴ID);
  if(!r||r.reference||!has(proof,r.name))continue;
  // Avoid treating two simultaneous model events for one individual as two handovers.
  if(A(events).some(e=>e!==item&&e?.动作==='生灵伙伴'&&(e.个体===r.id||!e.个体&&eq(e.称呼,r.name))))continue;
  if(k==='board'||k==='retrieve'){const q=companion(f,item,{...ctx,prior,afterCompanions:true},proof,k);if(q.receipt.status==='executed')f=q.state;}
  else if(k==='result'){
   const jk=item.派遣ID,j=nativeJobs(f)[jk],dest=resolve(item.实际地点ID??item.实际地点,'',f);
   if(!j||!dest||r.p9?.busy?.jobId!==jk||r.p9?.busy?.status!=='active'||r.delegatedTo!=='p9.job:'+jk||!mentionPoint(dest,proof)||!movement.test(proof))continue;
   const t=j.transport?p2(f)[j.transport.site_id]?.stock?.transports?.[j.transport.transport_id]:null;
   let confirmed=false;
   if(j.transport&&t&&['arrived','returned'].includes(t.status)){
    const s=t.status==='returned'?sites(f)[j.transport.site_id]:sites(f)[t.to];
    confirmed=!!s&&[s.location,s.name].some(v=>eq(v,dest.name)||eq(v,dest.externalRegion));
   }else if(!j.transport&&['awaiting','returning','closed','returned'].includes(j.status)&&has(j.evidence??'',proof)&&eq(j.target,dest.name))confirmed=true;
   if(!confirmed)continue;
   // This is a location receipt for exactly one existing P8 row, not a change to native party position.
   try{const store=B.raw(f),rid=safeOpId(ctx,'animal-arrived',r.id,jk,dest.id);if(store.receipts.includes(rid))continue;const rr=store.rows.find(x=>x.id===r.id);if(!rr)continue;
    rr.location={region:dest.externalRegion,place:dest.name,placeId:dest.id};store.receipts.push(rid);store.revision++;f=B.write(f,store);
   }catch{}
  }
  else if(k==='dispatch'){
   const ps=personRows(f,item);if(!ps)continue;const jid=safeOpId(ctx,'job',item.组织ID,ps.map(x=>x.person_id+':'+x.count).join(','),item.出发地据点??'',item.目的地据点??T(item.目的地,120),item.货物ID??'',item.数量??'',item.操作);
   const j=nativeJobs(f)[jid];if(!j||j.status!=='executing')continue;
   if(!/(?:交给|托付|交接|带上)/u.test(proof)||r.delegatedTo||r.p9?.busy?.status==='active')continue;
   const a=root.BG3P9Beasts?.apply?.(f,{type:'delegate',id:r.id,kind:item.操作==='运货'?'trade':'escort',target:j.target,jobId:jid,eventId:safeOpId(ctx,'animal',r.id,jid),fee:0},{confirmed:true,nativeJobVerified:true});if(a?.ok)f=a.state;
  }
 }return f;
}
function companionRows(f){try{return A(root.BG3P8Companions?.read?.(f)?.rows)}catch{return []}}
function view(f){const loc=actual(f),d=current(),local=!!loc;return {formal:d.formal,local,location:loc?.name||'',routes:routeRows().filter(r=>!r.surveyOnly&&loc&&(r.from===loc.id||r.direction==='双向'&&r.to===loc.id)).map(r=>({id:r.id,to:endpoint(r.from===loc.id?r.to:r.from)?.name,mode:r.mode,via:r.playerViaLabels,time:r.playerTimeBasis,cost:r.playerCostBasis,conditions:r.playerConditions})),contacts:local?d.actors.filter(x=>A(x.places).some(p=>endpoint(p)?.id===loc.id)).map(x=>({id:x.id,name:x.name,offer:T(x.offer,180)})):[],dealings:vals(deals(f)).filter(e=>String(e.disambiguator??'').startsWith('p10.')||d.actors.some(a=>eq(a.name,e.party))).filter(e=>!['archived','cancelled'].includes(e.status)).map(e=>({id:e.id,party:e.party,status:e.statusLabel||e.status,summary:e.summary,pendingFrom:e.pendingFrom,delivery:e.delivery})),jobs:vals(nativeJobs(f)).filter(j=>String(j.id??'').startsWith('p10.')).map(j=>({id:j.id,target:j.target,route:j.route,status:j.status,transport:j.transport??null})),animals:companionRows(f).filter(x=>!x.reference&&(/银月城|秘银厅/u.test(x.location?.region??'')||String(x.delegatedTo??'').includes('p10.'))).map(x=>({id:x.id,name:x.name,assignment:x.assignment,location:cp(x.location),boarding:x.boarding??null,delegatedTo:x.delegatedTo||'',locationEvidence:x.delegatedTo?'最后实际确认':'实际所在地'}))};}
function context(f,msg){const q=String(msg??''),loc=actual(f),v=view(f),mentions=ROOTS.some(x=>[x.name,...x.aliases].some(n=>has(q,n))),relevant=/(?:问路|报价|询价|旅程|中转|行程|商队|送货|寄养|旅伴|护送|运货|往来|委托|军务|travel|route|dispatch|boarding)/iu.test(q);const refs=current().actors.filter(x=>[x.name,...A(x.aliases)].some(n=>has(q,n))).slice(0,3);
 if(!(mentions&&relevant||loc&&relevant||refs.length||v.jobs.some(j=>has(q,j.id)||has(q,j.target))||v.dealings.some(e=>has(q,e.party))))return '';
 const lines=['【北地往来】实际行动才记原档；询价和查路线不移动、不付款，不自动承诺权限。'];
 if(loc&&v.routes.length)lines.push('当前可确认路线：'+v.routes.slice(0,4).map(x=>x.to+'（'+x.id+'）：'+[x.mode,...A(x.via),x.conditions,x.time,x.cost].filter(Boolean).join(' / ')).join('；'));
 if(!v.routes.length&&mentions&&relevant)lines.push('没有核实直接通路时，先问路；实际旅程分段叙述已走过的中转、交通方式、抵达及耗时。公开图签与示意不等于通行许可；真实抵达事件沿用动作=旅行，目的地ID/目的地、实际方式与耗时、依据；未知跨区路线可附真实途经=[已抵达地点ID]。');
 if(refs.length)lines.push('有关联系人：'+refs.map(x=>x.name+'（'+x.id+'） '+T(x.offer,100)).join('；'));
 if(relevant&&v.dealings.length)lines.push('原往来：'+v.dealings.slice(0,4).map(e=>e.id+' '+e.party+'（'+e.status+'）').join('；'));
 if(relevant&&v.jobs.length)lines.push('原派遣：'+v.jobs.slice(0,4).map(e=>e.id+' '+e.target+'（'+e.status+'）').join('；'));
 if(relevant&&v.animals.length)lines.push('旅伴个体：'+v.animals.slice(0,5).map(e=>e.id+' '+e.name+'（'+e.assignment+' '+e.location?.place+'）').join('；')+'。重名须使用实际编号。');
 lines.push('只有玩家明确选择且正文实际发生后使用手札事项：动作=P10北地往来，操作=询价/问路/接洽/答应/拒绝/改约/关系记录/护送/运货/派遣/委托向导/远征回报/召回/委托经营/寄养旅伴/留驻旅伴/取回旅伴/军务/交货/收款/延期。写原有对象/对象ID、往来ID、组织ID与人员ID数组、目的地、实际路线、小时/预算；运货用原起讫据点及货物ID、数量；旅伴用实际旅伴ID、寄养处、照管人、已付费用；依据必须逐字摘录正文实际结果。未发生时不要写。战役开启与暂停不影响正常往来。');
 return lines.join('\n').slice(0,2500);
}
const api=Object.freeze({configure,configureLegacy,current,place,point:place,resolve,actual,endpoint,isCore,isLinked,activeTravelScope,existingOrigin,terrain,samePoint,routeRows,routeBetween,knownWhere,routeAvailable,validateArrival,plan,execute,afterCompanions,view,context,roots:ROOTS});
root.BG3P10Travel=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
