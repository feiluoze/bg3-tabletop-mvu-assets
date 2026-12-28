/* P9 Chult integration: stable native map identities and suggested travel, no independent ledger. */
;(function(root){'use strict';
const D=root.BG3P9MapData??{points:[],routes:[],corridors:[]},A=x=>Array.isArray(x)?x:[],norm=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/\s+/g,'').trim(),text=x=>typeof x==='string'?x.trim():'',same=(a,b)=>!!norm(a)&&norm(a)===norm(b);
const REGION='CHULT',PORT='chult-2130-911',MAP='p9-port',WORLD_PORT='faerun-1997-5069',WORLD_CHULT='faerun-1924-5340';
const aliases=['楚尔特','丘尔特','Chult','尼安扎鲁港','南特港','南扎路港','纽安札鲁港','Port Nyanzaru','Nyanzaru','尼安扎路港'];
function scope(v){const t=norm(v);return aliases.some(a=>same(a,t)||t.startsWith(norm(a)+'·')||t.startsWith(norm(a)+':')||t.startsWith(norm(a)+'/'))||same(t,REGION)||same(t,MAP);}
const pointMap=new Map(A(D.points).map(r=>[r.id,r]));
function place(id){if(id===WORLD_PORT)return pointMap.get(PORT)??null;return pointMap.get(id)??null;}
function keys(r){return [r.name,r.originalName,r.mapName,...A(r.aliases)].filter(Boolean);}
function resolve(value,region='',opts={}){
 const v=text(value);if(!v)return null;if(v===WORLD_PORT)return place(PORT);if(pointMap.has(v))return place(v);
 const pref=v.match(/^([^·：:／/]+)[·：:／/]\s*(.+)$/u);
 const scoped=scope(region)||pref&&scope(pref[1]);const term=pref&&scope(pref[1])?pref[2]:v;
 const good=A(D.points).filter(r=>keys(r).some(k=>same(k,term))&&(!r.parent||scoped||r.id===PORT));
 if(good.length===1)return good[0];
 return null;
}
function actual(state){const s=state?.世界与场景??{},region=text(s.当前区域),here=text(s.当前地点);
 if(!scope(region)&&!scope(here)&&!pointMap.has(here)&&here!==WORLD_PORT)return null;
 const r=resolve(here,region);
 if(r)return {regionId:REGION,placeId:r.id};
 if(scope(region))return {regionId:REGION,placeId:''};
 return null;
}
function locate(value,region='',state=null){const r=resolve(value,region);if(!r||!r.map||!Number.isFinite(r.map.x)||!Number.isFinite(r.map.y))return null;
 // PN points on the port schematic are distinct stable IDs. The regional and world root remain the original two points.
 const pts=[[r.map.id,r.map.x,r.map.y,r.id]];
 if(r.id===PORT)pts.push(['faerun',1997,5069,WORLD_PORT]);
 return [r.id,(r.parent?'尼安扎鲁港':'楚尔特')+'·'+r.name,keys(r),pts];
}
function isP9(p){return p?.regionId===REGION||p?.id===WORLD_PORT||p?.id===WORLD_CHULT||pointMap.has(p?.id);}
const rootId=id=>place(id)?.parent===PORT?PORT:id===WORLD_PORT?PORT:id;
const ext=Object.freeze({WD:{id:'WD',name:'深水城',aliases:['Waterdeep'],regionId:'WD',mapId:'faerun-2299-1301'},'baldur-476-544':{id:'baldur-476-544',name:'灰港',aliases:['博德之门','Baldur’s Gate'],regionId:'BG',externalRegion:'博德之门',mapId:'baldur-476-544'},'sword-coast-2535-752':{id:'sword-coast-2535-752',name:'无冬城',aliases:['Neverwinter'],regionId:'NW',externalRegion:'无冬城',mapId:'sword-coast-2535-752'}});
function endpoint(id){return place(id)||ext[id]||null;}
function travelOrigin(f){const sc=f?.世界与场景??{},a=actual(f);if(a?.placeId)return {...place(a.placeId),regionId:REGION,mapId:a.placeId};const r=text(sc.当前区域),here=text(sc.当前地点);if(/^(?:博德之门|Baldur.?s Gate)$/iu.test(r))return {...ext['baldur-476-544'],regionOnly:!same(here,'灰港')&&!same(here,'灰港码头')};if(/^(?:无冬城|Neverwinter)$/iu.test(r))return {...ext['sword-coast-2535-752'],regionOnly:true};return null;}
function legName(r){return (endpoint(r.from)?.name??r.from)+' ↔ '+(endpoint(r.to)?.name??r.to);}
function routeBetween(a,b,id=''){
 if(!a||!b)return null;const from=rootId(a.id),to=rootId(b.id);
 if(from===to){const inner=A(D.routes).find(r=>r.id===id&&place(r.from)?.parent===PORT&&place(r.to)?.parent===PORT&&((r.from===a.id&&r.to===b.id)||(r.direction==='双向'&&r.to===a.id&&r.from===b.id)));return inner??null;}
 const source=A(D.routes),variant=source.find(r=>id===r.id&&A(r.originAlternatives).some(x=>(from===x&&to===PORT)||(r.direction==='双向'&&to===x&&from===PORT)));
 if(variant)return {...variant,from:from===PORT?to:from,to:PORT};
 const direct=source.find(r=>(!id||id===r.id)&&((r.from===from&&r.to===to)||r.direction==='双向'&&r.to===from&&r.from===to));
 if(direct)return direct;
 if(id)return null; // Explicit leg must be valid for the actual start and end.
 if(!isP9(a)&&!isP9(b))return null;
 const pending=[{id:from,legs:[],stops:[from]}],visited=new Set([from]);
 while(pending.length){const at=pending.shift();for(const r of source){let n=r.from===at.id?r.to:r.direction==='双向'&&r.to===at.id?r.from:null;
 if(!n||visited.has(n))continue;const legs=[...at.legs,r],stops=[...at.stops,n];
 if(n===to){const mode=[...new Set(legs.flatMap(x=>A(x.modes).length?x.modes:[x.mode]))].join(' / ');
 return {id:'p9.route.composite',from,to,direction:'双向',via:stops.slice(1,-1),viaLabels:stops.slice(1,-1).map(x=>endpoint(x)?.name).filter(Boolean),mode,modes:mode.split(' / '),kind:'mixed',conditions:legs.map(x=>x.conditions).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join('；'),timeBasis:'按各段船期、道路及实际换乘分别估算，未确定前不扣时间。',costBasis:'由确切运输和服务报价决定；无自动收费。',alternatives:'遇阻在最近安全地点折返或换乘。',visibility:'public',requires:[],legs,guide:legs.some(x=>x.guide),playerViaLabels:stops.slice(1,-1).map(x=>endpoint(x)?.name).filter(Boolean)};}
 visited.add(n);pending.push({id:n,legs,stops});
 }}
 return null;
}
const uncertain=/(?:预计|计划|假如|如果|尚未|不能|没能|未能|还要|听说|传闻|将要|打算|will\b|would\b|could\b|not yet)/iu;
const who=/(?:你们|你|我们|一行|全队|队伍|主角|your party|you|we)/iu;
const boat=/(?:登船|登上.{0,8}船|登上.{0,8}舟|搭乘|乘坐|乘船|乘上|搭船|上船|驾船|驾驶|划着|划船|撑舟|划舟|坐上|搭上|船队载着|载你们|载我们|aboard|boarded|sailed|rowed)/iu;
function provenLine(reply,rx){return String(reply??'').split(/[。！？；\n]/u).some(line=>!uncertain.test(line)&&rx.test(line)&&who.test(line));}
function transportProof(reply,mode){return provenLine(reply,new RegExp('(?=.*(?:'+boat.source+'))(?=.*(?:'+(mode==='sea'?'海船|商船|帆船|海上|出海|航海|远洋|海路|船|ship|sea':'舟|船|河|独木舟|木筏|canoe|boat|river')+'))','iu'));}
function landProof(reply){return provenLine(reply,/(?:徒步|步行|沿岸|山路|山道|森林|林地|穿过|走过|走了|沿.*(?:路|岸)|攀|跋涉|向导领|骑乘|骑着|land|walked)/iu);}
function legalTeleport(mode,reply){return /传送|位面转移|teleport/iu.test(mode);}
function validateArrival(prior,next,opts={}){
 const {route,old,dest,event={},message='',reply='',mode=''}=opts;
 if(!isP9(old)&&!isP9(dest)&&!String(route?.id??'').startsWith('p9.route.'))return {ok:true};
 if(legalTeleport(mode,reply))return {ok:true}; // Existing P7 teleport authority validates resources and destination before calling this.
 const from=rootId(old?.id),to=rootId(dest?.id),inside=from===PORT&&to===PORT;
 if(inside)return {ok:true};
 if(!old||!dest)return {ok:false,reason:'尚未确定出发地点或实际抵达地。'};
 const found=route??routeBetween(old,dest);
 const seaProof=transportProof(reply,'sea'),riverProof=transportProof(reply,'river'),land=landProof(reply),flying=provenLine(reply,/(?:飞抵|飞过|飞行|飞往|展翼飞|flew)/iu);
 const legs=found?.legs??(found?[found]:[]),sea=legs.some(r=>r.kind==='sea'||r.kind==='mixed'&&/海船|海路|海运|沿海/u.test(r.mode)),river=legs.some(r=>r.kind==='river'),landLeg=legs.some(r=>r.kind==='land'||r.kind==='mixed'),optional=legs.some(r=>r.kind==='alternatives'),boatMode=/海路|海船|帆船|水路|独木舟|小舟|货船|water|sea/iu.test(mode+' '+message),flightMode=/飞行|空路|flight/iu.test(mode);
 if(!found&&(!isP9(old)||!isP9(dest)))return {ok:false,reason:'跨地区旅行尚无可确认的接驳路线，请先确定航程与交通。'};
 if(sea&&!seaProof&&!flying)return {ok:false,reason:'海路需有队伍实际登船、航行或合法空路的事实，不能只报抵达。'};
 if(optional&&!seaProof&&!riverProof&&!land&&!flying)return {ok:false,reason:'尚未确认实际采用的水路或陆路通行方式及抵达经过。'};
 if(river&&!riverProof&&!land&&!flying)return {ok:false,reason:'河道需要确认舟具或沿岸陆路，不可把不同水系视作直通。'};
 if(landLeg&&sea&&!land&&!flying)return {ok:false,reason:'海陆联运还需确认实际转陆路及抵达过程。'};
 if(landLeg&&boatMode&&!sea&&!river&&!land)return {ok:false,reason:'内陆路段不能只靠船行，请实际换乘或沿陆路前往。'};
 if(!found&&!land&&!riverProof&&!seaProof&&!flying)return {ok:false,reason:'此处尚无已知通路，请在实际探索中确认地貌、路段与抵达经过。'};
 if(flying||flightMode){
  const p8=root.BG3P8Travel?.gate?.(prior,{event:{...event,方式:'飞行'},events:opts.events??[],message,reply,floorKey:opts.floorKey,route:found,destination:dest});
  const group=p8??root.BG3P8Travel?.assessGroupTravel?.(prior,{mode:'flight',terrain:found?.conditions??''});
  if(!group?.ok)return {ok:false,reason:group?.reason??'尚未确认全队飞行安排；先分队、换船或改走地面。'};
 }
 if(sea||riverProof){const seats=Number(event.船位??event.可载人数);
 const party=root.BG3P8Travel?.party?.(prior)??[{id:'player'},...Object.entries(prior.同伴档案??{}).filter(([,a])=>a?.位置==='在队').map(([id])=>({id}))];
 if(Number.isSafeInteger(seats)&&seats>=0&&seats<party.length&&new RegExp('(?:船位|座位|可载|载人)\\s*(?:只有|为|剩|是)?\\s*'+seats+'','u').test(reply))return {ok:false,reason:'船位尚不足 '+(party.length-seats)+' 个，换船或使用现有分队安排后再出发。'};
 }
 const fee=event.费用;if(Number.isSafeInteger(fee)&&fee>0){
 const delta=Number(prior.主角?.金币)-Number(next.主角?.金币),proof=new RegExp('(?:支付|付了|交了|付出|交付|支付了|扣除|缴纳)\\s*'+fee+'\\s*(?:枚|个)?\\s*(?:金币|金)','u');
 if(!Number.isFinite(delta)||delta<fee||!proof.test(reply))return {ok:false,reason:'船费或向导费尚无实际支付记录，先按已确认报价办理；不会重复扣费。'};
 }
 if(dest.id==='chult-1434-3084'&&!Object.values(prior.拓展?.费伦自由纪?.location_registry??{}).some(r=>same(r?.name,'奥姆')&&Number(r?.visited_day)>0)){
 if(!provenLine(reply,/(?:找到|发现|辨认|确认|定位|地图|向导|探明|循着|沿着).{0,30}(?:奥姆|路线|坐标|方位|废城)/u))return {ok:false,reason:'奥姆的实际方位与入口仍需通过探索或可信线索确认；总图所见不等于已抵达。'};
 }
 return {ok:true};
}
function travelView(f){const here=actual(f),P=root.BG3P8Travel;const party=P?.party?.(f)??[{id:'player'}];const modes=[];
 for(const m of ['flight','water','climb']){const r=P?.assessGroupTravel?.(f,{mode:m});if(r)modes.push({mode:m,ok:!!r.ok,reason:text(r.reason)});}
 const reg=f?.拓展?.费伦自由纪?.location_registry??{};const visited=Object.entries(reg).filter(([id,r])=>pointMap.has(id)&&Number(r?.visited_day)>0).map(([id])=>id);return {placeId:here?.placeId??'',regionId:here?.regionId??'',partyCount:party.length,modes,visited};}
root.BG3P9Map=Object.freeze({data:D,REGION,PORT,MAP,WORLD_PORT,WORLD_CHULT,scope,place,resolve,actual,locate,isP9,endpoint,travelOrigin,routeBetween,validateArrival,travelView,legName});if(typeof module==='object'&&module.exports)module.exports=root.BG3P9Map;
})(globalThis);
