/* P7-A.1 — travel evidence validator / route lookup, no additional save store.
 * All time and locations are staged BEFORE original Domain restoreOwned tick.
 * The bridge writes the existing travel receipt only; it never calls its old fallback twice. */
;(function(root){'use strict';
const list=x=>Array.isArray(x)?x:[], txt=x=>typeof x==='string'?x.trim():'', copy=x=>JSON.parse(JSON.stringify(x)), norm=x=>txt(x).normalize('NFKC').toLowerCase().replace(/岗特格瑞姆/g,'冈特格瑞姆'), clean=x=>txt(x).replace(/[<>]/g,'').slice(0,200), direct=x=>norm(x);
const data=()=>root.BG3P7Content??{places:[],regions:[],routes:[],travelExternal:[]};
const routeAction=e=>e?.类型==='手札事项'&&['旅行','赶路','出行','travel'].includes(e.动作);
const locationNames={WD:'深水城',GG:'冈特格瑞姆',DL:'暗湖与斯卢布鲁多普',MG:'永光菌林及蕈人聚落'};
function region(id){const a=data().regions.find(x=>x.id===id);return a?{...a,regionId:id,name:locationNames[id]??a.name,regionOnly:true,aliases:[a.name,...list(a.aliases)]}:null;}
function endpoint(id){return data().places.find(x=>x.id===id)||data().travelExternal?.find(x=>x.id===id||list(x.endpointAliases).includes(id))||region(id);}
function names(p){return [p?.name,p?.originalName,p?.mapName,...list(p?.aliases),p?.id,p?.mapId].map(norm).filter(Boolean);}
function exact(p,v){return names(p).includes(norm(v));}
function mentioned(p,v){const s=norm(v);return names(p).filter(n=>n.length>=2&&!/^[a-z]+-\d/i.test(n)).some(n=>s.includes(n));}
function area(p){return p?.externalRegion||locationNames[p?.regionId]||region(p?.regionId)?.name||p?.name;}
function where(state){const sc=state?.世界与场景??{},b=root.BG3P7Bridge?.actual?.(state)||{},special=data().travelExternal?.find(x=>exact(x,sc.当前地点)||x.id==='sword-coast-2535-752'&&exact(x,sc.当前区域));if(special)return special;return (b.placeId&&endpoint(b.placeId))||(b.regionId&&region(b.regionId))||(/^(?:深水城|waterdeep)$/iu.test(sc.当前区域??'')?region('WD'):null)||null;}
function matchLoc(value,state){let c=norm(value);if(!c)return null;const full=c.match(/^(.+?)[·・：:]\s*(.+)$/u);if(full){const found=matchLoc(full[2],state);if(found&&[norm(area(found)),norm(region(found.regionId)?.name)].includes(norm(full[1])))return found;}
 const a=[...list(data().regions).map(x=>region(x.id)),...list(data().places),...list(data().travelExternal)].filter(x=>exact(x,c));
 // Primary settlement names are explicit region selections rather than arbitrarily selecting one palace.
 const whole=a.find(x=>x.regionOnly&&[norm(x.name),norm(x.originalName),norm(x.aliases?.[0])].includes(c));
 if(whole)return whole;
 const same=a.filter(x=>!x.regionOnly);
 if(same.length===1)return same[0]; const loc=where(state), narrowed=same.filter(x=>x.regionId===loc?.regionId);
 return narrowed.length===1?narrowed[0]:a.length===1?a[0]:null;
}
function related(a,b){if(!a||!b)return false;if(a.id===b.id)return true;if(a.externalRegion||b.externalRegion)return a.id===b.id;return a.regionId===b.regionId&&!!a.regionId&&!a.id.startsWith('SITE-')&&!b.id.startsWith('SITE-');}
function routeBetween(a,b,id=''){return data().routes.find(r=>(!id||r.id===id)&&(r.id!=='RT-012'||[r.from,r.to].includes(a?.id)&&[r.from,r.to].includes(b?.id)&&a?.id!==b?.id)&&((related(a,endpoint(r.from))&&related(b,endpoint(r.to)))||String(r.direction).includes('双向')&&related(a,endpoint(r.to))&&related(b,endpoint(r.from))));}
function availableRoute(f,r){if(!r)return true;const gated=r.visibility==='secret'||r.requiresDiscovery||list(r.requires).length||list(r.requiresAnyOf).length||list(r.requiresDiscoveryPlaces).length;return !gated||Boolean(root.BG3P7Bridge?.atlas?.(f)?.visibleRoutes?.some(x=>x.id===r.id));}
function knownWhere(f,p){if(!p||p.regionOnly)return true;const gated=p.visibility==='secret'||p.requiresDiscovery||list(p.requires).length||list(p.requiresAnyOf).length||list(p.requiresDiscoveryPlaces).length;return !gated||Boolean(root.BG3P7Bridge?.atlas?.(f)?.visiblePlaces?.some(x=>x.id===p.id));}
const arrival=/抵达|到达|到达了|来到|进入|走进|踏入|登上|靠岸|抵达了|传送(?:至|到|抵)|回到|返回|arriv(?:e|ed|es)|reached|entered|stepped into|landed/iu;
const nonFact=/尚未|未能|没能|还没|没有抵达|没到达|预计|计划|如果|假如|可以|将会|将要|准备|可能|传闻|据说|等待|并未|(?:你们|你|队伍)将|will |would |might |not yet|could |if /iu;
function actor(f){return [f?.主角?.姓名,'你','你们','我们','主角','一行人','一行','冒险者们','队伍','同行者与','全队','your party','you','we'].filter(Boolean);}
function proof(reply,p,f){return txt(reply).split(/[。！？；\n]+/u).find(s=>arrival.test(s)&&!nonFact.test(s)&&mentioned(p,s)&&actor(f).some(a=>norm(s).includes(norm(a)))&&!/(?:派出的|派去的|你派出的|你委派的|你的商队|你命令|你让|你的信使|你的部下|你的卫队|your caravan|your envoy)/iu.test(s));}
function intent(msg){return /(?:前往|启程|出发|到达|亲自去|赶路|赶往|回到|返回|沿.*(?:路线|原路)|带我们去|带我去|我们去|我们走|我要去|我要走|我去|我走|走进|走向|去往|进入|探索|直接去|直达|走吧|就按|确认路线|同意出发|传送|登船|journey|depart|travel to|let.s go|head to|teleport to)/iu.test(msg);}
function inquiryOnly(msg){
 const t=txt(msg);
 if(/不启程|不移动|未确认前|未获确认|尚不出发|暂不启程|暂不前往|不实际前往|不要出发|no travel|don't go/iu.test(t))return true;
 const clauses=t.split(/[。；！？\n，,]+|(?:然后|随后|接着|之后|再(?!问|考虑))/u).map(x=>x.trim()).filter(Boolean);
 const noTravel=/只问|只想问|问好|打听|先确认|询问|怎么去|如何去|多少钱|问路|要多久|多久能到|计划|以后|假如|假设|如果|将来|看地图|收藏|远程|派(?:遣|出|人|手下|家族|商队|卫队|信使)|委派|让.*(?:商队|信使|护卫|部下|人手).*去|ask about|how to|plan to|send (?:a|my|the)|if we/iu;
 const explicitPersonal=/(?:带我们去|带我去|跟我(?:走|出发)|我亲自同行|我亲自押运|我也随行|我确认并(?:启程|出发)|我们(?:出发|启程|走)|我(?:们)?搭船|我跟着|我(?:直接|亲自)?(?:前往|出发|启程))/iu;
 if(/(?:假如|如果|假设|if we)/iu.test(t)&&!/(?:现在决定|我决定|我确认并|实际出发)/u.test(t))return true;
 if(clauses.some(x=>intent(x)&&(!noTravel.test(x)||explicitPersonal.test(x))))return false;
 return noTravel.test(t);
}
const unknownClock={清晨:360,午后:720,黄昏:1080,夜晚:1320,'营地长休':1380};
function minutesOf(sc){const d=Number(sc?.经过天数);if(!Number.isSafeInteger(d)||d<1)return null;const m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(sc?.具体时间?.钟点??'');const n=m?Number(m[1])*60+Number(m[2]):unknownClock[sc?.时间段];return Number.isFinite(n)?(d-1)*1440+n:null;}
function withMinutes(sc,minute,calendar,derive){let day=Math.floor(minute/1440)+1,hm=minute%1440,h=Math.floor(hm/60),m=hm%60,t=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0'),date=derive?.(day,calendar)?.date??sc?.具体时间?.日期??'';
return {...sc,经过天数:day,时间段:h<5||h>=20?'夜晚':h<12?'清晨':h<18?'午后':'黄昏',具体时间:{日期:date,钟点:t,原文:[date,t].filter(Boolean).join(' ')}};}
function chinese(n){if(/^\d+$/u.test(n))return +n;const a={零:0,〇:0,一:1,两:2,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9};if(n==='半')return .5;let v=0,k=0;for(const c of n){if(c==='十'||c==='百'){v+=(k||1)*(c==='十'?10:100);k=0;}else if(Object.hasOwn(a,c))k=a[c];else return NaN;}return v+k;}
function elapsed(quote,e){const qs=txt(quote), matches=[...qs.matchAll(/(\d+|[零〇一二两三四五六七八九十百半]+)\s*(?:个)?(分钟|小时|时辰|昼夜|天|日|周|minute[s]?|hour[s]?|day[s]?|week[s]?)/giu)].filter(m=>!/(?:第|预计|约计|还需|需再|将来|还要|只须|从|至|到|每天|每隔)$/u.test(qs.slice(0,m.index).slice(-4)));
const vals=matches.map(m=>{let n=chinese(m[1]),u=m[2].toLowerCase();return n*(/^(?:分钟|minute)/.test(u)?1:/^(?:小时|hour)/.test(u)?60:u==='时辰'?120:/^(?:周|week)/.test(u)?10080:1440);}).filter(v=>v>0&&Number.isSafeInteger(v));
 const claimed=Number(e?.分钟??(Number.isFinite(e?.小时)?e.小时*60:Number.isFinite(e?.天数)?e.天数*1440:0));
 if(claimed>0&&claimed<=527040&&vals.includes(claimed))return claimed;return vals.length===1?vals[0]:null;}
function rawTravelScope(prior,proposed,ev,msg){
 const old=where(prior), raw=where({...prior,世界与场景:proposed??prior.世界与场景}), event=ev.find(routeAction),id=String(event?.路线ID??event?.路线??'').match(/RT-\d{3}/u)?.[0];
 let dest=matchLoc(event?.目的地ID??event?.目的地??event?.目标,prior);
 if(!dest&&raw&&(!old||raw.id!==old.id)&&!raw.regionOnly)dest=raw;
 if(!dest){const all=[...data().regions.map(r=>region(r.id)),...data().places,...list(data().travelExternal)].filter(x=>mentioned(x,msg));const exacts=all.filter(x=>!x.regionOnly&&names(x).some(n=>n.length>=3&&norm(msg).includes(n)&&n===norm(x.name)));const reg=all.filter(x=>x.regionOnly);dest=exacts.length===1?exacts[0]:reg.length===1?reg[0]:null;}
 if(id){const r=data().routes.find(r=>r.id===id);if(r&&old&&!dest){dest=related(old,endpoint(r.from))?endpoint(r.to):related(old,endpoint(r.to))?endpoint(r.from):null;}}
 if(!dest&&proposed?.当前地点&&proposed.当前地点!==prior?.世界与场景?.当前地点&&old&&!old.externalRegion&&old.regionId!=='WD'){const v=String(proposed.当前地点).trim(),r=String(proposed.当前区域??prior.世界与场景.当前区域).trim();let hash=2166136261;for(const c of norm(r+'\u0000'+v))hash=Math.imul(hash^c.codePointAt(0),16777619)>>>0;dest=matchLoc(v,prior)||{id:'p7-explored-'+hash.toString(36),name:v,regionId:old.regionId,externalRegion:r,customTravel:true};}
 if(!dest&&raw&&(!old||raw.id!==old.id))dest=raw;
 let route=routeBetween(old,dest,id);if(!route&&!id)route=routeBetween(old,dest);
 const oldP7=old&&!old.externalRegion&&old.regionId!=='WD', newP7=dest&&!dest.externalRegion&&dest.regionId!=='WD';
 // Never replace the original independent three-city/Sword Coast travel logic unless a specific P7 route participates.
 return {scope:!!(id||route||oldP7||newP7),old,dest,event,id,route};
}
function restoreScene(next,prior,clockToo){const v={...next.世界与场景,当前区域:prior.世界与场景?.当前区域,当前地点:prior.世界与场景?.当前地点};if(clockToo)for(const k of ['经过天数','时间段','具体时间'])if(Object.hasOwn(prior.世界与场景??{},k))v[k]=copy(prior.世界与场景[k]);const out={...next,世界与场景:v};{const st=out.拓展?.费伦自由纪,old=prior.拓展?.费伦自由纪;if(st&&old)out.拓展={...out.拓展,费伦自由纪:{...st,location_registry:copy(old.location_registry),milestones:{...st.milestones,gale_unlocked:Number(v.经过天数)>=125}}};}return out;}
function teleportOk(prior,next,reply,mode,proofLine,dest){
 if(!/(?:传送|位面转移|teleport|plane shift)/iu.test(mode+' '+proofLine))return true;
 const caps=root.BG3LegionCore?.detectTeleportCapabilities?.(prior)??[];
 const self=caps.filter(c=>['teleport','planar_teleport'].includes(c.kind));
 const npc=/(?:法师|祭司|导师|向导|术士|wizard|mage|guide).{0,24}(?:为你|带你|带领你|将你|送你|escorted you|teleported you)/iu.test(reply);
 const known=knownWhere(prior,dest);
 if(!known||(!npc&&!self.length))return false;
 // Existing action engine remains authority for resources; never debit a slot twice here.
 const spent=!!Object.entries(prior.主角?.法术位??{}).some(([k,v])=>Number(v?.当前??v?.剩余??0)>Number(next.主角?.法术位?.[k]?.当前??next.主角?.法术位?.[k]?.剩余??0))||
 list(prior.主角?.关键物品).some(v=>/传送卷轴|归途之石|位面罗盘/u.test(v.名称??'')&&Number(v.数量)>Number(list(next.主角?.关键物品).find(x=>x.实例ID===v.实例ID&&x.名称===v.名称)?.数量??0));
 // NPC service consumes its own resource; personal casting must have an actual deduction.
 return npc||spent;
}
function reconcile(next,prior,events,opts={}){
 const {message='',reply='',floorKey='',rawScene=next.世界与场景,localCombat=false}=opts;
 if(!root.BG3FaerunCore?.isFreeMode?.(prior))return {state:next,receipt:null};
 const {scope,old,dest,event,id,route}=rawTravelScope(prior,rawScene,list(events),message);
 if(!scope)return {state:next,receipt:null};
 const travelWords=/(?:路线|交通|行程|旅程|启程|问路|抵达|前往|向导|渡船|船资|往来|路费|耗时|journey|route|travel|depart)/iu;const asked=Boolean(event||id||intent(message)||dest&&travelWords.test(message)||old&&dest&&old.id!==dest.id);
 if(!asked)return {state:next,receipt:null};
 const isChange=rawScene?.当前区域!==prior.世界与场景?.当前区域||rawScene?.当前地点!==prior.世界与场景?.当前地点;
 const deny=(reason,freeze=false)=>({state:isChange||freeze?restoreScene(next,prior,freeze):next,receipt:{status:'pending_decision',summary:reason,floorKey}});
 if(localCombat||prior.当前遭遇?.战斗中||next.当前遭遇?.战斗中)return deny('战斗期间不得直接结算跨地旅程。');
 if(inquiryOnly(message)){const separate=/(?:我(?:还|又|同时)?(?:买下|采购|支付|付给|交钱|领赏|使用法术|施法|饮用|领取)|另(?:买|付|领取))/u.test(message);const remote=/(?:委派|派遣|派出|派人|商队|信使|卫队)/u.test(message);const q=deny('仅打听路线或委派，主角未移动，未结算本人旅程。',!!event||isChange||!separate&&!remote);if(!separate&&!remote){q.state={...q.state,主角:{...q.state.主角,金币:prior.主角?.金币},世界与场景:{...q.state.世界与场景,营地补给:prior.世界与场景?.营地补给}};}return q;}
 if(!intent(message)&&!isChange)return deny('需要玩家实际启程和正文抵达的依据。');
 if(!intent(message)||!dest)return deny('未明确主角亲自启程或尚未确定目的地。',!!event);
 if(id&&!route)return deny('所选路线不从实际所在地通往该目的地；请确认前段行程。');
 if(route&&!availableRoute(prior,route)||!knownWhere(prior,dest))return deny('此通行线索尚未确认，不能直接前往。',true);
 const signed=root.BG3FactionMemory?.atlasPermissions?.(prior)??[];const denial=signed.find(p=>[norm(dest.name),norm(area(dest))].includes(norm(p.place))&&/(?:主角|本人|访客|普通旅人|平民|任何人|全员).*(?:不得|禁止|拒绝|不准|不允许)|(?:不得|禁止|拒绝|不准|不允许).*(?:主角|本人|访客|普通旅人|平民|任何人|全员)/u.test(p.deny??''));if(denial&&!/(?:放行|获准|许可|同意通行|成功潜入|成功绕行|突破封锁)/u.test(reply))return deny('当前真实通行约定尚未解除，先协商或另找可行路线。');
 const evidence=proof(reply,dest,prior), exactQuote=txt(event?.依据);
 if(!evidence||exactQuote&&!txt(reply).includes(exactQuote)){const midway=matchLoc(rawScene?.当前地点,prior);if(midway&&midway.id!==dest.id&&knownWhere(prior,midway)&&proof(reply,midway,prior)&&minutesOf(next.世界与场景)>minutesOf(prior.世界与场景))return {state:next,receipt:{status:'pending_decision',summary:'已实际抵达中转处，继续旅程前保留处理机会。',floorKey}};return deny('故事尚未确认队伍实际抵达，保留原位置及已有途中时间。');}
 const mode=txt(event?.方式)||((/海船|海路|帆船|渡海/u.test(message))?'sea':(/暗湖|浅舟|货船|水路/u.test(message))?'water':'land');const sea=/海船|海路|帆船|渡海|海上|sea/iu.test(mode)&&!/(?:暗湖|地下|浅舟)/u.test(mode);const cal=root.BG3FaerunCore?.deriveCalendar?.(prior.世界与场景?.经过天数??1,prior.拓展?.费伦自由纪?.calendar);if(sea&&cal?.portClosed&&['RT-010','RT-016'].includes(route?.id)&&!/(?:特别获准|合法破冰|破冰航线|港口已解封|解除封港|特许航班)/u.test(reply))return deny('地表北方海运处于封港期，请改走陆路或确认合法特许交通。',true);
 if(!teleportOk(prior,next,reply,mode,evidence,dest))return deny('传送的能力、消耗或抵达依据不足；未完成移动。',true);
 const initial=minutesOf(prior.世界与场景), current=minutesOf(next.世界与场景);let duration=initial!==null&&current!==null&&current>initial?current-initial:elapsed(exactQuote&&exactQuote.includes(evidence)?exactQuote:evidence,event);
 if(duration===null||duration===undefined){if(/传送|teleport/iu.test(mode+' '+evidence))duration=0;else return deny('实际抵达需明确已经发生的耗时，不能用路线估算强行结算。',!!event);}
 if(duration<0||duration>527040)return deny('旅程耗时超出单次可核对范围，请分段说明。',true);
 const oldStore=root.BG3AdventureBridge?.getStore?.(prior);
 if(floorKey&&oldStore?.travel?.lastFloorKey===floorKey)return {state:restoreScene(next,prior,true),receipt:{status:'deduped',summary:'此楼层旅程已结算。',floorKey}};
 let scene={...next.世界与场景};
 if(initial!==null&&(!Number.isFinite(current)||current<=initial)){scene=withMinutes(scene,initial+duration,prior.拓展?.费伦自由纪?.calendar,root.BG3FaerunCore?.deriveCalendar);}
 // Respect exact authored landmark only when arrival mentions it. A city arrival is not proof of visiting its palace.
 const rawLoc=matchLoc(rawScene?.当前地点,prior),precise=rawLoc&&mentioned(rawLoc,evidence)&&related(rawLoc,dest)?rawLoc:dest;
 scene.当前地点=precise.name;scene.当前区域=precise.externalRegion||area(precise);
 let result={...next,世界与场景:scene};
 const currentStore=next.拓展?.费伦自由纪;if(currentStore){
   const st=copy(currentStore), registry=st.location_registry??(st.location_registry={});
   const key=precise.mapId||precise.id;let match=Object.entries(registry).find(([k,r])=>[key,precise.id].includes(k)||norm(r.name)===norm(precise.name)&&norm(r.region)===norm(scene.当前区域));
   if(match)match[1].visited_day=scene.经过天数;else registry[key]={name:precise.name,region:scene.当前区域,kind:precise.mapId?'map':'explored',owner:'',notes:'',visited_day:scene.经过天数};
   st.milestones={...st.milestones,gale_unlocked:scene.经过天数>=125};result.拓展={...next.拓展,费伦自由纪:st};
 }
 const routeText=(route?endpoint(route.from)?.name+' ↔ '+endpoint(route.to)?.name:[prior.世界与场景?.当前地点,scene.当前地点].join(' → '))||scene.当前地点;
 return {state:result,receipt:{status:'executed',summary:'已抵达'+scene.当前地点+'；实际经过'+(duration>=1440?Math.floor(duration/1440)+'日'+(duration%1440?Math.round(duration%1440/60)+'小时':''):duration>=60?Math.floor(duration/60)+'小时'+(duration%60?duration%60+'分钟':''):duration+'分钟')+'，沿用统一游戏时钟与真实交易结果。',floorKey,destination:scene.当前地点,route:routeText,days:duration/1440,hours:duration/60,mode:sea?'sea':/(?:暗湖|水路|浅舟|货船|water)/iu.test(mode)?'water':'land'}};
}
function record(store,receipt,clock){if(!receipt||receipt.status!=='executed')return false;store.travel={lastRoute:{route:receipt.route,days:Math.max(1,Math.ceil(receipt.days)),hours:Math.ceil(receipt.hours),minutes:Math.round(receipt.hours*60),mode:receipt.mode},lastDestination:receipt.destination,lastPace:'standard',activePlan:null,lastClockHour:clock,lastFloorKey:receipt.floorKey||null};return true;}
root.BG3P7Travel=Object.freeze({routeAction,where,endpoint,matchLoc,routeBetween,availableRoute,knownWhere,minutesOf,elapsed,reconcile,record});if(typeof module==='object'&&module.exports)module.exports=root.BG3P7Travel;
})(globalThis);
