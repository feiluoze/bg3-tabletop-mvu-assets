/* P7-A atlas UI — uses the live atlas viewer's existing transport and storage.
 * The journey view is a schematic: region cards never create new map points.
 * No map browsing operation is a movement/payment transaction.
 */
;(function(root){
'use strict';
const src=root.BG3P7AtlasData||{regions:[],places:[],routes:[]};
const asList=x=>Array.isArray(x)?x:typeof x==='string'?x.split('|').map(s=>s.trim()).filter(Boolean):[];
const flat=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[\s·・'’\-_/／（）():：]/gu,'').replace(/baazar/g,'bazaar');
const isText=x=>typeof x==='string'&&x.trim();
const cn=p=>p?.name||p?.mapName||p?.originalName||'';
const strict=(row,q)=>[cn(row),row?.mapName,row?.originalName,...asList(row?.aliases)].filter(isText).some(s=>flat(s)===flat(q));
const present=row=>row&&!row.hidden&&isText(cn(row));
const statePublic=(value)=>value&&typeof value==='object'?value:{};
const normalizeRows=(base,added)=>{const map=new Map((base||[]).map(r=>[r.id,r]));for(const r of Array.isArray(added)?added:[])if(r?.id&&present(r))map.set(r.id,r);return [...map.values()];};
const api={flat,strict,cn,asList,present,normalizeRows};root.BG3P7AtlasUI=api;
if(typeof module==='object'&&module.exports){module.exports=api;return;}
if(typeof core==='undefined'||typeof maps==='undefined'||!$||!$('map'))return;
const city='menzoberranzan',cityRegion='MEN',JOURNEY='p7-journey';
let p7={},view='map',journey=false,region='',category='',district='',selected=null,backGeo=null,mobileClosed=false;
const regions=src.regions||[];
const rr=id=>regions.find(v=>v.id===id);
const custom=()=>Array.isArray(p7.custom)?p7.custom:[];
let cachedState=null,cachedRows=[],cachedMap=new Map(); function rows(){if(cachedState!==p7){cachedState=p7;cachedRows=normalizeRows(src.places,p7.visiblePlaces).concat(custom().filter(present).map(r=>({...r,user:true})));cachedMap=new Map(cachedRows.filter(r=>r.mapId).map(r=>[r.mapId,r]));}return cachedRows;}
const regionRows=()=>regions;
const routes=()=>[...new Map([...(src.routes||[]),...(p7.visibleRoutes||[])].filter(v=>v?.id&&!v.hidden&&v.from&&v.to).map(v=>[v.id,v])).values()];
function byKey(id){return rows().find(v=>v.id===id)||rr(id)||(src.external||[]).find(v=>v.id===id);}
function p7Row(p){if(!p||p.user)return null;rows();return cachedMap.get(p.id);}
function nameOf(r){return cn(r);}
function full(r){const nm=nameOf(r)||'',rn=rr(r.regionId)?.name;return rn&&nm!==rn?rn+'·'+nm:nm;}
function favorite(id){return (p7.favorites||[]).includes(id)||(p7.favorites||[]).includes(rows().find(r=>r.mapId===id)?.id)||(db.favorites||[]).includes(id);}
function current(r){if(!r)return false;return (p7.currentPlaceId===r.id||p7.currentPlaceId===r.mapId)||actual.some(x=>x.kind==='current'&&r.mapId&&x.id===r.mapId)||!r.mapId&&strict(r,[sceneRegion,scene].find(x=>strict(r,x))||'__NOT_CURRENT__');}
function currentRegion(r){const explicit=r.id==='WD'?flat(r.name)===flat(sceneRegion)||flat(r.name)===flat(scene):strict(r,sceneRegion)||strict(r,scene);return p7.currentRegionId===r.id||explicit||rows().some(p=>p.regionId===r.id&&current(p));}
function hiddenRow(p){const r=p7Row(p);return r&&r.hidden;}
function clearDrawer(restore=true){if(selected&&restore&&backGeo&&m?.k===backGeo.k&&!journey){map.setView(backGeo.center,backGeo.zoom,{animate:false});}backGeo=null;selected=null;drawer.hidden=true;drawer.classList.remove('p7-dossier');drawer.replaceChildren();map.closePopup();}
const drawer=$('wd4-place-drawer');
function button(parent,text,fn,cls='p7-btn',disabled=false){const b=n('button',text,cls);b.type='button';b.disabled=!!disabled;b.onclick=fn;parent.append(b);return b;}
function tag(parent,text){if(!isText(text))return;parent.append(n('span',text,'wd4-badge'));}
function readAction(text){return typeof text==='string'?text:typeof text==='object'?String(text?.text||text?.label||''):'';}
function stateLabel(v){const k=String(v||'').toLowerCase();if(/historic|ruin|旧址|遗址|历史|废墟/.test(k))return '旧址';if(/closed|restricted|封闭|封锁|受限|停业/.test(k))return '通行受限';if(/present|active|open|正常|开放|在用/.test(k))return '现况明确';return '现况待询';}
const baseEligible=eligible,baseKey=searchKey,baseOpen=openPoint,baseLoad=load,baseDraw=draw,baseSearch=search,baseGo=go,baseMarker=marker;
eligible=function(p){if(!p)return false;const r=p7Row(p);if(r)return !r.hidden&&present(r);return baseEligible(p);};
searchKey=function(p){const r=p7Row(p);if(r&&!present(r))return '';return norm([baseKey(p),r&&nameOf(r),r?.district,...asList(r?.aliases),r&&rr(r.regionId)?.name].filter(Boolean).join(' '));};
const nativePoint=r=>r?.mapId&&all().find(p=>p.id===r.mapId);
function selectRow(r){if(!r||!present(r))return;const p=nativePoint(r);if(p&&p.k===city&&!journey){if(!backGeo)backGeo={k:m.k,center:map.getCenter(),zoom:map.getZoom()};map.setView(xy(p),0,{animate:false});}openRow(r,p);}
function newName(p){const r=p7Row(p);if(!r||!present(r))return name(p);return nameOf(r);}
function labelSub(r){let a=[];if(r.originalName&&r.originalName!==nameOf(r))a.push(r.originalName);if(r.district)a.push(r.district);
 const same=rows().filter(x=>present(x)&&x.id!==r.id&&x.regionId===r.regionId&&flat(nameOf(x))===flat(nameOf(r)));
 if(same.length&&Number.isFinite(r.x)&&Number.isFinite(r.y)&&!r.district){
  // Disambiguate using original map coordinates as relative map quadrants (not inferred wards).
  a.push((r.x<1386?'西':'东')+(r.y<1000?'北':'南')+'图点');}
 if(same.length&&same.some(x=>x.district===r.district)&&r.mapId)a.push('图点 '+String(r.mapId).split('-').slice(-2).join('·'));
 return a.join(' · ');
}
function favoriteToggle(r,p){const id=r.id||p?.id;if(!writable||waiting)return;
 post('p7-atlas-save',{expectedRevision:p7.revision??0,patch:{op:'favorite',id}});
}
function setRegion(id){region=id;category=district='';$('q').value='';search();}
function draftAction(row,mode='ask',route=null){if(!row||!present(row))return;const dest=full(row),from=route&&byKey(route.from),to=route&&byKey(route.to);
 target=dest;
 let copy='';
 if(mode==='route-go'&&route){const direct=routeDirection(route);if(!direct)return;target=full(direct.dest);copy='我从当前位置启程前往'+full(direct.dest)+'，选择'+(readAction(route.mode)||'现有合法路线')+'的可行交通。请核对真实通行、船只、向导、当地局势和已有交易条件，若无新阻碍就概括普通旅途；遇到新的费用、险情或关键剧情先停下来让我处理。按实际抵达与明确已经经过的时间记账。';}
 else if(mode==='ask')copy='我想向当地人问问'+dest+'的近况和可行路线。先打听，不启程、不委派、不扣钱。';
 else if(mode==='interact')copy='我在'+dest+'，看看有什么可以交谈或处理的事。';
 else if(mode==='dispatch')copy='我想委派现有可用的人员去'+dest+'。先确认人员、路线、预算、风险和回撤条件；主角留在原地，未确认前不执行。';
 else if(mode==='route'&&route)copy='我想了解从'+full(from||row)+'到'+full(to||row)+'的'+(readAction(route.mode)||'路线')+'。'+(routeVia(route).length?'拟经 '+routeVia(route).join('、')+'。':'')+'请按本档当前位置、通行与能力核实中转、收费与时间；先报价，未确认前不移动、不扣钱。';
 else copy='我计划亲自前往'+dest+'。请按本档当前位置确认可行的路线、交通、中转、通行条件、耗时与费用；没有确定方案并得到确认前不要移动或扣费。';
 $('draft').value=copy;controls();status('行动草稿已备好，尚未启程或扣费。');
 const tab=document.querySelector(innerWidth<=780?'.wd41-mobile-tabs [data-wd41-pane="route"]':'nav.wd41-atlas-dock [data-wd41-pane="route"]');
 if(tab?.getAttribute('aria-pressed')!=='true')tab?.click();
 if(innerWidth<=780)clearDrawer(false);
}
function routeDirection(route){const a=byKey(route.from),b=byKey(route.to),standing=r=>r&&(current(r)||!String(r.id).startsWith('SITE-')&&r.regionId&&r.regionId!=='WD'&&r.regionId===p7.currentRegionId||r.id==='sword-coast-2535-752'&&/^(?:无冬城|Neverwinter)$/iu.test(sceneRegion||''));if(standing(a))return {from:a,dest:b};if(String(route.direction).includes('双向')&&standing(b))return {from:b,dest:a};return null;}
function routeVia(route){const labels=asList(route.viaLabels);return labels.length?labels:asList(route.via).map(x=>byKey(x)).filter(present).map(full);} function routeFacts(route){const lines=[];const d=route.travel||{};if(isText(readAction(route.mode)))lines.push('方式：'+readAction(route.mode));if(isText(readAction(route.timeBasis)))lines.push('耗时参考：'+readAction(route.timeBasis));if(isText(readAction(route.costBasis)))lines.push('费用参考：'+readAction(route.costBasis));if(routeVia(route).length)lines.push('可能中转：'+routeVia(route).join('、'));if(isText(readAction(route.conditions)))lines.push('通行条件：'+readAction(route.conditions));if(d.environment)lines.push('环境：'+d.environment);if(d.guide)lines.push('向导：'+d.guide);if(d.risks)lines.push('风险：'+d.risks);if(d.surface)lines.push('地表连接：'+d.surface);if(d.special)lines.push('特别注意：'+d.special);if(isText(readAction(route.alternatives)))lines.push('遇阻可尝试：'+readAction(route.alternatives));if(d.basis)lines.push(d.basis);if(!route.timeBasis||!route.costBasis)lines.push('具体耗时、费用与通行状况需向导确认。');return lines.join('\n');}
function addBanner(el){const img=n('img',undefined,'p7-banner');img.src='../art/scenes/D06-underdark.webp';img.alt='幽暗地域环境示意';img.loading='lazy';img.onerror=()=>img.remove();el.append(img);}
function openRow(r,p){if(!present(r)||!drawer)return;selected=r.id;drawer.classList.add('p7-dossier');drawer.replaceChildren();
 const head=n('div',undefined,'wd4-drawer-head'),title=n('div');title.append(n('h3',nameOf(r),'wd4-drawer-title'));const sub=[r.regionId?rr(r.regionId)?.name:'幽暗地域',labelSub(r)].filter(v=>v&&v!==nameOf(r)).join(' · ');if(sub)title.append(n('div',sub,'wd4-drawer-sub'));head.append(title);button(head,'✕',()=>clearDrawer(),'wd4-drawer-close');drawer.append(head);
 addBanner(drawer);
 const tags=n('div',undefined,'wd4-drawer-badge-row');tag(tags,r.district||r.tier);if(r.mapId)tag(tags,stateLabel(r.era));if(r.user)tag(tags,'自建地点');if(current(r))tag(tags,'◆ 当前位置');else tag(tags,'○ 正在查看');drawer.append(tags);
 if(r.summary)drawer.append(n('p',r.summary,'wd4-drawer-desc'));
 else if(r.user)drawer.append(n('p','你的私人地点，可随旅程补记。','wd4-drawer-desc'));
 else drawer.append(n('p',r.mapId?'向当地人打听这里的现况，也可前往踏访。':'可从这里询问通行与落脚处。','wd4-drawer-desc'));
 if(isText(r.access))drawer.append(n('p',r.access,'p7-soft'));
 const localPolitics=(p7.politics||[]).filter(x=>x.placeId===r.id);if(localPolitics.length){const details=n('details',undefined,'p7-soft');details.append(n('summary','当前局势与通行'));for(const x of localPolitics.slice(0,6)){const row=n('p');row.append(n('b',x.label+'：'),document.createTextNode(x.summary));details.append(row);}drawer.append(details);}
 const knownActions=asList(r.actions).map(readAction).filter(isText);if(knownActions.length){const box=n('div',undefined,'p7-soft');box.append(n('div','在这里','p7-action-label'),n('div',knownActions.slice(0,5).join(' · ')));drawer.append(box);}
 const rel=asList(r.related).map(byKey).filter(present);if(rel.length){const b=n('div',undefined,'p7-filter-row');for(const v of rel.slice(0,5))button(b,nameOf(v),()=>selectRow(v));drawer.append(b);}
 const action=n('div',undefined,'wd4-drawer-actions'),off=!writable||waiting;
 button(action,current(r)?'就地互动':'亲自前往',()=>draftAction(r,current(r)?'interact':'travel'),'is-primary',off);
 button(action,'问路',()=>draftAction(r,'ask'),'',off);
 const id=p?.id||r.id;const fb=button(action,favorite(id)?'已收藏':'收藏',()=>favoriteToggle(r,p),'',off);fb.dataset.p7Favorite=id;
 if(p&&p.k===city)button(action,'加入行程',()=>mutate(s=>{const a=s.plans[p.k]??(s.plans[p.k]=[]);if(a.length>=200)throw Error('本图最多登记200站');a.push({k:p.k,id:p.id,x:p.x,y:p.y,t:full(r).slice(0,120)});}), '',off);
 // Delegation only opens the existing host panel with a true map ID, otherwise prepares a natural-language draft for known target name.
 button(action,'委派人员',()=>p?post('legion-dispatch',{target:full(r),mapKey:p.k,nodeId:p.id}):draftAction(r,'dispatch'),'',off);
 if(r.id==='MEN')button(action,'打开城图',()=>{clearDrawer(false);leaveJourney(city);},'is-primary');if(p&&p.k!==city)button(action,'在地图查看',()=>{clearDrawer(false);leaveJourney(p.k);baseGo(p);},'');
 if(r.user&&r.id)button(action,'编辑',()=>openCustom(r),'',off);
 drawer.append(action);
 const outgoing=routes().filter(x=>x.from===r.id||String(x.direction).includes('双向')&&x.to===r.id||r.id===r.regionId&&(byKey(x.from)?.regionId===r.id||byKey(x.to)?.regionId===r.id));
 if(outgoing.length){drawer.append(n('h4','来往路线','p7-guide-title'));for(const v of outgoing.slice(0,5)){const dest=byKey(v.to===r.id?v.from:v.to);if(!present(dest))continue;const box=n('div',undefined,'p7-quote');const detail=n('details',undefined,'p7-route-detail'),title=n('summary',nameOf(byKey(v.from))+' ↔ '+nameOf(byKey(v.to)));detail.append(title,n('small',v.travel?.estimate?'约 '+v.travel.estimate+' · '+readAction(v.mode):readAction(v.mode)),n('p',routeFacts(v),'p7-route-facts'));box.append(detail);const actions=n('div',undefined,'p7-route-actions');button(actions,'问路与报价',()=>draftAction(dest,'route',v),'p7-btn',off);const dir=routeDirection(v);if(dir&&present(dir.dest))button(actions,'启程前往'+nameOf(dir.dest),()=>draftAction(dir.dest,'route-go',v),'p7-btn p7-route-go',off);box.append(actions);drawer.append(box);}}
 drawer.hidden=false;
}
function openCustom(r){clearDrawer(false);selected='custom-editor';drawer.classList.add('p7-dossier');
 const head=n('div',undefined,'wd4-drawer-head');head.append(n('h3',r?'修改私人地点':'新建私人地点','wd4-drawer-title'));button(head,'✕',()=>clearDrawer(false),'wd4-drawer-close');drawer.append(head);
 const form=n('section',undefined,'p7-city-tools');const lab=n('label','地点名称'),inp=n('input');inp.type='text';inp.maxLength=120;inp.value=r?.name||'';inp.placeholder='地点名称';lab.append(inp);form.append(lab);
 const label=n('label','所属地区（可不选）');const selectEl=n('select');selectEl.append(new Option('未定位',''));for(const v of regions)selectEl.append(new Option(v.name,v.id));selectEl.value=r?.regionId||region||'';label.append(selectEl);form.append(label);const more=n('details');more.append(n('summary','别名（选填）'));const aliasInput=n('input');aliasInput.type='text';aliasInput.maxLength=1200;aliasInput.placeholder='用顿号或 | 分隔';aliasInput.value=asList(r?.aliases).join(' | ');more.append(aliasInput);form.append(more);
 const b=n('div',undefined,'wd4-drawer-actions');button(b,'保存',()=>{const v=inp.value.trim();if(!v||!writable||waiting)return;post('p7-atlas-save',{expectedRevision:p7.revision??0,patch:{op:'custom:add',id:r?.id||('p7-custom-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2))),name:v,regionId:selectEl.value||'未定位',aliases:[...new Set(aliasInput.value.split(/[|、]/u).map(s=>s.trim()).filter(Boolean))].slice(0,10)}});clearDrawer(false);status('正在保存私人地点…');},'is-primary');if(r)button(b,'删除',()=>{if(!writable||waiting)return;post('p7-atlas-save',{expectedRevision:p7.revision??0,patch:{op:'custom:remove',id:r.id}});clearDrawer(false);});form.append(b);drawer.append(form);drawer.hidden=false;inp.focus();
}
const menu=$('sel');if(![...menu.options].some(x=>x.value===JOURNEY))menu.add(new Option('幽暗地域 · 旅程图',JOURNEY));
const journeyPanel=n('section');journeyPanel.id=JOURNEY;journeyPanel.hidden=true;$('map').after(journeyPanel);
const tools=n('section',undefined,'p7-city-tools');tools.id='p7-city-tools';$('wd41-ward-host')?.append(tools);tools.hidden=true;
const cityTitle=n('h3','魔索布莱城');tools.append(cityTitle);const cityNav=n('div',undefined,'p7-journey-nav');button(cityNav,'地下旅程',()=>enterJourney('MEN'));button(cityNav,'费伦总图',()=>leaveJourney('faerun'));tools.append(cityNav);
const filters=n('div',undefined,'p7-filter-row');tools.append(filters);
const cityCats=n('div',undefined,'p7-filter-row');tools.append(cityCats);
function placeKind(r){const v=(cn(r)+' '+(r?.mapName||'')+' '+(r?.originalName||'')).toLowerCase();if(/家族|宅|庄园|hall of house|\bhouse\b|residence|villa/.test(v))return '家族与居所';if(/学院|学校|教院|神殿|祭坛|学者|academy|school|temple|shrine|college/.test(v))return '学术与信仰';if(/店|铺|集市|市场|酒馆|工坊|商|旅店|bazaar|baazar|market|shop|inn|tavern|trade|forge/.test(v))return '商贸与工艺';if(/农场|牧|湖|渡|码头|渔|farm|lake|dock|pond|pier|ferry/.test(v))return '水陆与生计';return '街路与地标';}
function refreshFilters(){document.body.classList.toggle('p7-city-active',!journey&&m?.k===city);tools.hidden=journey||m?.k!==city;filters.replaceChildren();cityCats.replaceChildren();if(tools.hidden)return;
 const c=[...new Set(rows().filter(r=>r.regionId==='MEN'&&present(r)).map(r=>r.district).filter(isText))];
 for(const v of (c.length?['全部城区',...c]:[])){const b=button(filters,v,()=>{district=v==='全部城区'?'':v;search();});b.setAttribute('aria-pressed',String((district||'全部城区')===v));}
 for(const v of ['全部','重点','普通','家族与居所','学术与信仰','商贸与工艺','水陆与生计','街路与地标','收藏与自建']){const b=button(cityCats,v,()=>{category=v==='全部'?'':v;search();});b.setAttribute('aria-pressed',String((category||'全部')===v));}
}
function makeRegionRow(r){return {...r,regionId:r.id,summary:r.summary||''};}
function journeyList(){const q=flat($('q').value),regs=regionRows();let pool=rows().filter(r=>present(r)&&(!region||r.regionId===region));
 if(onlyMine||category==='收藏与自建')pool=pool.filter(r=>r.user||favorite(r.mapId||r.id));
 if(q)pool=pool.filter(r=>flat([full(r),labelSub(r),...asList(r.aliases)].join(' ')).includes(q));
 $('list').replaceChildren();const c=$('count');
 if((!region&&!q)&&!onlyMine){c.textContent='幽暗地域 · '+regs.length+' 处';for(const r of regs){const b=n('button',r.name);b.type='button';b.append(n('small',r.id==='SH'?'远途方向':currentRegion(r)?'◆ 当前位置':'地区浏览'));b.onclick=()=>{setRegion(r.id);openRow(makeRegionRow(r));};$('list').append(b);}return;}
 c.textContent=(rr(region)?.name||'幽暗地域')+' · '+pool.length+' 处';
 for(const r of pool){const b=n('button',nameOf(r));b.type='button';b.dataset.p7Place=r.id;b.append(n('small',[labelSub(r),favorite(r.mapId||r.id)?'★':''].filter(Boolean).join(' · ')));b.onclick=()=>selectRow(r);$('list').append(b);}
}
function journeyBoard(){journeyPanel.replaceChildren();
 const hero=n('header',undefined,'p7-journey-hero');hero.append(n('small','费伦 · 地底世界'),n('h2','幽暗地域'),n('p','地底之路连通洞窟、城邦与地表；路途与通行依眼前局势而定。'));journeyPanel.append(hero);
 const body=n('div',undefined,'p7-journey-body');const tabs=n('div',undefined,'p7-journey-tabs');for(const [k,t] of [['map','旅程图'],['list','地点列表']]){const b=button(tabs,t,()=>{view=k;search();});b.setAttribute('aria-pressed',String(view===k));}button(tabs,'魔索城图',()=>leaveJourney(city));button(tabs,'费伦总图',()=>leaveJourney('faerun'));if(writable)button(tabs,'新建地点',()=>openCustom());body.append(tabs);
 const selectedRegion=rr(region);if(selectedRegion){const b=n('div',undefined,'p7-filter-row');button(b,'全部地区',()=>setRegion(''));b.append(n('b',selectedRegion.name));body.append(b);}
 const mapBoard=n('div',undefined,'p7-board'+(view==='list'?' p7-list':''));
 for(const r of regionRows()){const btn=n('button',undefined,'p7-node'+(r.id==='SH'?' is-distant':'')+(currentRegion(r)?' is-current':'')+(region===r.id?' is-viewed':''));btn.type='button';btn.dataset.p7Region=r.id;btn.append(n('b',r.name));const hint=currentRegion(r)?'当前位置':region===r.id?'正在查看':r.id==='SH'?'远方 · 独立行程':(rows().filter(x=>present(x)&&x.regionId===r.id).length||'')+(rows().some(x=>present(x)&&x.regionId===r.id)?' 处可查地点':'向当地人打听');btn.append(n('small',hint,currentRegion(r)?'p7-here':region===r.id?'p7-viewed':''));btn.onclick=()=>{setRegion(r.id);openRow(makeRegionRow(r));};mapBoard.append(btn);}
 body.append(n('div','◆ 实际所在　○ 浏览地区。示意布局不代表坐标、邻接、距离或通行。','p7-legend'),mapBoard);
 if(view==='list'&&selectedRegion){for(const r of rows().filter(x=>present(x)&&x.regionId===region)){const b=n('div',undefined,'p7-route-row');b.append(n('b',nameOf(r)));button(b,'查看',()=>selectRow(r));body.append(b);}}
 const routeRows=routes().filter(v=>!region||v.from===region||v.to===region||byKey(v.from)?.regionId===region||byKey(v.to)?.regionId===region);
 body.append(n('h3','行程线索','p7-guide-title'));if(routeRows.length){body.append(n('p','以已知路径为参考，实际通行请先确认。','p7-legend'));for(const v of routeRows){const from=byKey(v.from),to=byKey(v.to);if(!present(from)||!present(to))continue;const row=n('div',undefined,'p7-route-row');row.dataset.p7Route=v.id;const detail=n('details',undefined,'p7-route-detail'),title=n('summary',nameOf(from)+' ⇢ '+nameOf(to));detail.append(title,n('small',(v.travel?.estimate?'约 '+v.travel.estimate+' · ':'')+(v.mode||'路线待询')),n('p',routeFacts(v),'p7-route-facts'));row.append(detail);const actions=n('div',undefined,'p7-route-actions');button(actions,'问路与报价',()=>draftAction(to,'route',v),'p7-btn',!writable||waiting);const dir=routeDirection(v);if(dir&&present(dir.dest))button(actions,'启程前往'+nameOf(dir.dest),()=>draftAction(dir.dest,'route-go',v),'p7-btn p7-route-go',!writable||waiting);row.append(actions);body.append(row);}}
 else{const row=n('div',undefined,'p7-route-row');const nm=selectedRegion?.name||'下一处';const t=n('b','先向向导打听');t.append(n('small','暂无已确认路线可直接引用，继续探索时可以请当地人说明交通、中转与费用。'));row.append(t);if(selectedRegion)button(row,'问'+nm+'的路',()=>draftAction(makeRegionRow(selectedRegion),'ask'),'p7-btn',!writable);body.append(row);}
 journeyPanel.append(body);
}
function enterJourney(r=''){clearDrawer(false);if(!journey)memo={k:m?.k,center:m?map.getCenter():null,zoom:m?map.getZoom():null};journey=true;region=r;district=category='';menu.value=JOURNEY;$('q').value='';journeyPanel.hidden=false;document.body.classList.add('p7-journey-active');if(innerWidth<=780)document.getElementById('wd4-sheet-min')?.click();$('source').textContent='幽暗地域 · 旅行线索';search();}
let memo=null;
function leaveJourney(k){if(journey){journey=false;journeyPanel.hidden=true;document.body.classList.remove('p7-journey-active');}region='';category=district='';clearDrawer(false);baseLoad(k||memo?.k||'faerun');if(!k&&memo?.center&&m?.k===memo.k)map.setView(memo.center,memo.zoom,{animate:false});setTimeout(()=>map.invalidateSize({pan:false}),0);search();}
load=function(k){if(k===JOURNEY){enterJourney();return;}if(journey){leaveJourney(k);return;}clearDrawer(false);category=district='';baseLoad(k);refreshFilters();};
const prevSelect=menu.onchange;menu.onchange=e=>{if(e.target.value===JOURNEY){enterJourney();return;}if(journey){leaveJourney(e.target.value);return;}prevSelect?.(e);};
openPoint=function(p){if(!eligible(p))return;const r=p7Row(p);if(r&&present(r)){openRow(r,p);return;}if(p?.k!==city){clearDrawer(false);baseOpen(p);
 // Preserve original world geometry and add underearth link only for established Menzoberranzan anchors.
 if(/^(menzoberranzan|魔索布莱城)$/iu.test(String(p?.t||p?.c||''))||p?.c==='魔索布莱城')button(drawer.querySelector('.wd4-drawer-actions')||drawer,'地下旅程',()=>enterJourney('MEN'),'p7-btn');return;}
 if(p?.user){baseOpen(p);return;} // Do not invent current status for the original map point.
};
go=function(p){if(!eligible(p))return;if(p.k===city){if(journey||m?.k!==city)load(city);if(!backGeo)backGeo={k:m.k,center:map.getCenter(),zoom:map.getZoom()};map.setView(xy(p),0,{animate:false});openPoint(p);return;}return baseGo(p);};
search=function(){if(!m&&!journey)return;refreshFilters();if(journey){journeyBoard();journeyList();return;}if(m?.k!==city){return baseSearch();}
 const q=flat($('q').value);let points=all().filter(p=>p.k===city&&eligible(p));if(category==='收藏与自建'||onlyMine)points=points.filter(p=>p.user||favorite(p.id));else if(category)points=points.filter(p=>p7Row(p)?.tier===category||placeKind(p7Row(p)||p)===category);
 if(district)points=points.filter(p=>p7Row(p)?.district===district);
 if(q)points=points.filter(p=>flat(searchKey(p)).includes(q));
 $('count').textContent='魔索布莱城 · '+points.length+' 处';$('list').replaceChildren();for(const p of points){const r=p7Row(p),b=n('button',newName(p));b.type='button';b.dataset.placeId=p.id;b.dataset.layer=p.k;b.append(n('small',[r&&labelSub(r),p.user?'个人标记':'',favorite(p.id)?'★':''].filter(Boolean).join(' · ')));b.onclick=()=>go(p);$('list').append(b);}
 $('facts').replaceChildren();for(const p of actual.filter(x=>eligible(x))){const b=n('button',p.label);b.dataset.factKind=p.kind;b.append(n('small',p.area));b.onclick=()=>baseGo(p);$('facts').append(b);}
};
marker=function(p,type=markers){const r=p7Row(p);if(!r||!present(r)||p.user||p.kind)return baseMarker(p,type);return L.circleMarker(xy(p),{radius:5,color:'#131a23',weight:2,fillColor:r.tier==='重点'?'#d4b47a':'#8bb3c1',fillOpacity:.95}).addTo(type).bindTooltip(n('span',nameOf(r))).on('click',()=>go(p));};
draw=function(){if(journey)return;if(m?.k!==city)return baseDraw();markers.clearLayers();geo.clearLayers();const b=map.getBounds(),z=map.getZoom();const pool=all().filter(p=>p.k===city&&eligible(p)&&b.contains(xy(p)));for(const p of pool.filter(p=>p.user))marker(p);
 if(showPins){const publicPins=pool.filter(p=>!p.user);if(z>-0.8){for(const p of publicPins)marker(p);}else{const cells=new Map();for(const p of publicPins){const pt=map.latLngToLayerPoint(xy(p));const key=Math.floor(pt.x/52)+'/'+Math.floor(pt.y/52);const g=cells.get(key)||[];g.push(p);cells.set(key,g);}for(const g of cells.values()){if(g.length===1){marker(g[0]);continue;}const av=[g.reduce((s,p)=>s-p.y,0)/g.length,g.reduce((s,p)=>s+p.x,0)/g.length];L.marker(av,{icon:L.divIcon({className:'p7-cluster',html:String(g.length),iconSize:[28,28],iconAnchor:[14,14]})}).addTo(markers).on('click',()=>map.fitBounds(L.latLngBounds(g.map(xy)),{maxZoom:0,padding:[40,40]}));}}}
 for(const p of actual.filter(p=>p.k===city&&eligible(p)&&b.contains(xy(p)))){if(p.kind==='current'){L.marker(xy(p),{icon:L.divIcon({className:'p7-current-marker',html:'<span>◆</span>',iconSize:[24,24],iconAnchor:[12,12]}),zIndexOffset:1000,title:'当前位置'}).addTo(geo).bindTooltip(n('span','当前位置'),{permanent:true,direction:'right',offset:[10,0]}).on('click',()=>{const r=p7Row(p);if(present(r))openRow(r,p);else openFact(p);});}else baseMarker(p,geo);}
};
$('q').addEventListener('input',()=>search());
$('mine').addEventListener('click',()=>{if(journey||m?.k===city)search();});
$('research').addEventListener('change',()=>{if(journey||m?.k===city){draw();search();}});
const fit=$('fit'),oldFit=fit.onclick;fit.onclick=e=>journey?setRegion(''):oldFit?.(e);
const locate=$('v160-locate');locate?.addEventListener('click',e=>{const actualPlace=rows().find(current),actualReg=regions.find(currentRegion);if(actualPlace&&present(actualPlace)){e.stopImmediatePropagation();const p=nativePoint(actualPlace);if(p){load(p.k);go(p);}else{enterJourney(actualPlace.regionId||'');openRow(actualPlace);}}else if(actualReg){e.stopImmediatePropagation();enterJourney(actualReg.id);openRow(makeRegionRow(actualReg));}},true);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&selected)clearDrawer();});
window.addEventListener('message',e=>{const d=e.data;if(e.source!==parent||!d||d.bg3atlas!==true||d.nonce!==nonce||d.type!=='state')return;const old=p7;p7=statePublic(d.p7);if(!old.currentRegionId&&!old.currentPlaceId&&(p7.currentRegionId||p7.currentPlaceId)&&regions.some(r=>r.id===p7.currentRegionId)){const p=rows().find(x=>x.id===p7.currentPlaceId);if(p?.mapId&&nativePoint(p)?.k===city){load(city);const pt=nativePoint(p);map.setView(xy(pt),-0.4,{animate:false});}else if(!journey)enterJourney(p7.currentRegionId);}
 if(selected){const r=rows().find(x=>x.id===selected);if(r&&!present(r))clearDrawer(false);const b=drawer.querySelector('[data-p7-favorite]');if(b){b.textContent=favorite(b.dataset.p7Favorite)?'已收藏':'收藏';b.disabled=!writable||waiting;}}if(journey||m?.k===city){search();draw();}}); document.addEventListener('click',e=>{if(journey&&e.target.closest?.('#p5-governance,#p5-manage'))leaveJourney(memo?.k||city);},true);
let previousNarrow=innerWidth<=780;window.addEventListener('resize',()=>{const narrow=innerWidth<=780;if(journey&&narrow&&!previousNarrow)document.getElementById('wd4-sheet-min')?.click();previousNarrow=narrow;}); if(m){refreshFilters();if(m.k===city){search();draw();}} post('ready');
})(globalThis);
