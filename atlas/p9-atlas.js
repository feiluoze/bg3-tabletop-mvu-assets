/* P9 port & peninsula — native atlas, same host transport/notes, no movement on browse. */
;(function(root){'use strict';
const P=root.BG3P9Map,D=root.BG3P9MapData;if(!P||!D||typeof map==='undefined'||typeof $==='undefined')return;
const PORT='p9-port',CHULT='chult',WORLD='faerun',rows=new Map(D.points.map(r=>[r.id,r])),p9point=p=>!!p&&(rows.has(p.id)||p.id===P.WORLD_PORT||p.id===P.WORLD_CHULT),dataPoint=id=>rows.get(id),active=()=>[PORT,CHULT].includes(m?.k)&&!document.body.classList.contains('p7-journey-active'),drawer=$('wd4-place-drawer');
let host={},p7={},district='',selected=null,backGeo=null,routeGroup='',initialized=false,knownView=false;const layerViews=new Map();
const norm9=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[\s·・'’\-/／（）():：]/gu,'');
const title=r=>r?.name||'',byId=id=>rows.get(id)||P.endpoint(id),actualId=()=>host.placeId||p7.currentPlaceId||P.resolve(scene,sceneRegion)?.id||'';
function coords(r){const p=all().find(x=>x.id===r.id);return p??null;}
function actualPoint(){const id=actualId(),r=rows.get(id);if(!r)return null;if(m?.k===PORT&&r.parent)return coords(r);if(m?.k===CHULT&&r.parent)return all().find(x=>x.id===P.PORT);if(m?.k===CHULT&&!r.parent)return coords(r);return null;}
const button=(box,label,fn,cls='p9-btn',disabled=false)=>{const b=n('button',label,cls);b.type='button';b.disabled=disabled;b.onclick=fn;box.append(b);return b;};
const tag=(box,label)=>box.append(n('span',label,'p9-tag'));
const full=r=>r?.parent?'尼安扎鲁港·'+r.name:rows.has(r?.id)?'楚尔特·'+r.name:r?.name??'目的地';
const fav=id=>(p7.favorites??[]).includes(id)||(db.favorites??[]).includes(id);
const query=(r,q)=>norm9([r.name,r.originalName,r.mapName,...r.aliases,r.district,r.parent?'尼安扎鲁港':'楚尔特'].filter(Boolean).join(' ')).includes(q);
const tools=n('section',undefined,'p9-tools');tools.id='p9-map-tools';$('wd41-ward-host').prepend(tools);tools.hidden=true;
const base={load,search,draw,go,openPoint,searchKey,eligible};
function close(restore=true){if(selected&&restore&&backGeo&&m?.k===backGeo.k){map.setView(backGeo.center,backGeo.zoom,{animate:false});}selected=null;backGeo=null;drawer.hidden=true;drawer.classList.remove('p9-drawer');drawer.replaceChildren();map.closePopup();}
function browse(k,pid){if(m?.k)layerViews.set(m.k,{center:map.getCenter(),zoom:map.getZoom()});close(false);district='';$('q').value='';load(k);if(pid){const p=all().find(x=>x.id===pid&&x.k===k);if(p){map.setView(xy(p),k===PORT?-0.8:-1.2,{animate:false});}}else if(layerViews.has(k)){const v=layerViews.get(k);map.setView(v.center,v.zoom,{animate:false});}if(innerWidth<=780)$('wd4-sheet-min')?.click();}
function draft(r,kind='ask',route=null){
 if(!r)return;target=full(r);
 const routeText=route?('可先按'+(byId(route.from)?.name??'起点')+'至'+(byId(route.to)?.name??'目的地')+'的'+route.mode+'路线核对'+(route.viaLabels?.length?'（拟经'+route.viaLabels.join('、')+'）':'')+'。'):'';
 let t=kind==='go'?'我从当前位置启程前往'+full(r)+'。'+routeText+'请按本档队伍、实际坐骑或船只、通行条件、向导与转乘安排前往。遇到新的费用、险情、人数运力不足或分队抉择先停下来确认；只有实际抵达和确切经过的时间才结算。':
 kind==='act'?'我在'+full(r)+'，想'+(route??'问问这里的情况')+'。请按目前能见到的人与实际条件处理，不自动承诺额外费用。':
 '我想问问'+full(r)+'的近况、可行交通、耗时和总报价。'+routeText+'先打听，不启程、不委派、不移动、不扣钱。';
 $('draft').value=t;controls();status('话语草稿已备好，尚未移动或结算。');
 const tab=document.querySelector(innerWidth<=780?'.wd41-mobile-tabs [data-wd41-pane="route"]':'nav.wd41-atlas-dock [data-wd41-pane="route"]');if(tab?.getAttribute('aria-pressed')!=='true')tab?.click();
}
function currentR(){const r=rows.get(actualId());if(r)return {...r,regionId:'CHULT'};const sr=String(sceneRegion??'');if(/^(?:深水城|Waterdeep)$/iu.test(sr))return P.endpoint('WD');if(/^(?:无冬城|Neverwinter)$/iu.test(sr))return P.endpoint('sword-coast-2535-752');if(/^(?:博德之门|Baldur.?s Gate)$/iu.test(sr))return P.endpoint('baldur-476-544');return null;}
function routesFor(r){const actual=currentR(),r0=r.parent?rows.get(P.PORT):r;
 if(actual&&actual.id!==r.id){const known=P.routeBetween(actual,r0);if(known)return [known];}
 return D.routes.filter(v=>v.from===r0.id||v.to===r0.id).slice(0,4);}
function drawRoute(box,route,dest){
 const from=byId(route.from),to=byId(route.to),head=n('div',undefined,'p9-route-head');head.append(n('b',title(from)+' ↔ '+title(to)),n('small',route.mode||'路线待询'));box.append(head);
 const info=n('div',undefined,'p9-route-summary');info.append(n('span','耗时参考：'+(route.timeBasis||'待询')),n('span','总价：'+(route.costBasis||'待报价')));box.append(info);
 const actual=currentR();if(actual&&host.partyCount){const group=n('div',undefined,'p9-route-group');group.append(n('small','当前同行人物：'+host.partyCount+' 位（船只、载运生灵另须核实）'));for(const a of host.modes??[]){if(route.mode?.includes(({flight:'飞行',water:'水行',climb:'攀爬'})[a.mode])&&!a.ok)group.append(n('p',a.reason));}box.append(group);}
 const details=n('details');details.append(n('summary','换乘、风险与返程'),n('p',[route.viaLabels?.length?'可能中转：'+route.viaLabels.join(' → '):'',route.conditions,route.risk?'风险：'+route.risk:'',route.retreat?'退路：'+route.retreat:''].filter(Boolean).join('\n'),'p9-detail-copy'));box.append(details);
 const btns=n('div',undefined,'p9-actions');button(btns,'问路与报价',()=>draft(dest??to,'ask',route),'p9-btn',!writable||waiting);if(actual&&dest&&actual.id!==dest.id)button(btns,'选择启程',()=>draft(dest,'go',route),'p9-btn p9-primary',!writable||waiting);box.append(btns);
}
function openRow(r,p){if(!r||!drawer)return;selected=r.id;drawer.replaceChildren();drawer.classList.add('p9-drawer');
 const h=n('div',undefined,'wd4-drawer-head'),t=n('div');t.append(n('h3',r.name,'wd4-drawer-title'),n('div',(r.parent?'尼安扎鲁港':'楚尔特')+(r.district?' · '+r.district:''),'wd4-drawer-sub'));h.append(t);button(h,'✕',()=>close(),'wd4-drawer-close');drawer.append(h);
 const flags=n('div',undefined,'p9-tags');tag(flags,actualId()===r.id?'◆ 当前位置':'○ 正在查看');if(r.parent)tag(flags,'街区示意');if(fav(r.id))tag(flags,'★ 已收藏');drawer.append(flags);
 if(r.id===P.PORT){const fig=n('img',undefined,'p9-banner');fig.src='../art/scenes/D09-ocean-voyage.webp';fig.alt='航海环境参考';fig.loading='lazy';fig.onerror=()=>fig.remove();drawer.append(fig);}
 drawer.append(n('p',r.summary||'地标现况待实地询问。','wd4-drawer-desc'));
 if(r.day||r.night){const d=n('div',undefined,'p9-scene-notes');if(r.day)d.append(n('b','日间'),n('p',r.day));if(r.night)d.append(n('b','入夜'),n('p',r.night));drawer.append(d);}
 if(r.people?.length){const d=n('div',undefined,'p9-scene-notes');d.append(n('b','可打听的人'));for(const x of r.people.slice(0,3))d.append(n('p',x.name+(x.offer?' · '+x.offer:'')));drawer.append(d);}
 const primary=n('div',undefined,'p9-actions');
 if(r.id===P.PORT)button(primary,'打开港城街区图',()=>browse(PORT),'p9-btn p9-primary');
 else if(r.parent)button(primary,'查看楚尔特半岛',()=>browse(CHULT,P.PORT),'p9-btn');
 button(primary,'问问这里',()=>draft(r,'ask'),'p9-btn',!writable||waiting);
 if(actualId()!==r.id)button(primary,'规划前往',()=>draft(r,'ask',routesFor(r)[0]),'p9-btn p9-primary',!writable||waiting);
 button(primary,fav(r.id)?'已收藏':'收藏',()=>post('p7-atlas-save',{expectedRevision:p7.revision??0,patch:{op:'favorite',id:r.id}}),'p9-btn',!writable||waiting);drawer.append(primary);
 const actions=n('div',undefined,'p9-scene-notes');actions.append(n('b','附近可做的事'));for(const a of (r.actions??[]).slice(0,3))button(actions,a,()=>draft(r,actualId()===r.id?'act':'ask',actualId()===r.id?a:null),'p9-btn',!writable||waiting);drawer.append(actions);
 if(r.near?.length){const section=n('div',undefined,'p9-scene-notes');section.append(n('b','附近去处'));for(const id of r.near.slice(0,5)){const node=byId(id);if(node)button(section,node.name,()=>{const q=coords(node);if(q)go(q);else openRow(node);},'p9-btn');}drawer.append(section);}
 for(const route of routesFor(r)){const d=n('div',undefined,'p9-route-card');drawRoute(d,route,r);drawer.append(d);}
 if(r.returnChange){const d=n('details');d.append(n('summary','回访与记录'),n('p','重返时可结合该档实际发生的'+r.returnChange+'继续。'));drawer.append(d);}
 drawer.hidden=false;drawer.scrollTop=0;map.closePopup();if(innerWidth<=780)$('wd4-sheet-min')?.click();
}
function travelBoard(){drawer.classList.add('p9-drawer');drawer.replaceChildren();selected='routes';const h=n('div',undefined,'wd4-drawer-head');h.append(n('h3','楚尔特远征','wd4-drawer-title'));button(h,'✕',()=>close(),'wd4-drawer-close');drawer.append(h);
 drawer.append(n('p','六条通行走廊 · 船期、换乘与向导按真实条件核对。查看路线不会改变所在地点。','wd4-drawer-desc'));
 const nav=n('div',undefined,'p9-filter-row');for(const c of D.corridors){const b=button(nav,c.name,()=>{routeGroup=c.id;travelBoard();});b.setAttribute('aria-pressed',String(routeGroup===c.id));}drawer.append(nav);
 const group=D.routes.filter(r=>!routeGroup||r.corridor===routeGroup);for(const r of group){const card=n('details',undefined,'p9-route-card'),sum=n('summary',P.legName(r));card.append(sum);drawRoute(card,r,byId(r.to));drawer.append(card);}
 drawer.hidden=false;drawer.scrollTop=0;if(innerWidth<=780)$('wd4-sheet-min')?.click();
}
function renderTools(){tools.hidden=!active();tools.replaceChildren();if(tools.hidden)return;
 const h=n('div',undefined,'p9-tools-head');h.append(n('strong',m.k===PORT?'尼安扎鲁港':'楚尔特'),n('small',m.k===PORT?('原创街区示意 · '+D.points.filter(r=>r.parent===P.PORT).length+' 处'):'原区域地图 · 50 处'));tools.append(h);
 const nav=n('div',undefined,'p9-filter-row');button(nav,'费伦总图',()=>browse(WORLD,P.WORLD_PORT));button(nav,'楚尔特半岛',()=>browse(CHULT,P.PORT));button(nav,'尼安扎鲁港',()=>browse(PORT));button(nav,'远征路线',travelBoard);tools.append(nav);
 const filter=n('div',undefined,'p9-filter-row');for(const label of ['全部',...new Set(D.points.filter(r=>(m.k===PORT)===!!r.parent).map(r=>r.district))]){const b=button(filter,label,()=>{district=label==='全部'?'':label;search();draw();});b.setAttribute('aria-pressed',String((district||'全部')===label));}tools.append(filter);
 const here=rows.get(actualId());if(here)tools.append(n('p','◆ 当前位置：'+here.name,'p9-position'));
}
function visible(r,q){if(knownView){const id=actualId();const known=host.visited??[];if(id!==r.id&&!known.includes(r.id))return false;}
 return (!district||r.district===district)&&(!q||query(r,q))&&(!onlyMine||fav(r.id));}
function renderList(){if(!active())return base.search();renderTools();const q=norm9($('q').value),r= D.points.filter(r=>q?visible(r,q):(m.k===PORT)===!!r.parent&&visible(r,q));$('list').replaceChildren();$('count').textContent=(m.k===PORT?'尼安扎鲁港':'楚尔特')+' · '+r.length+' 处';
 const toggle=button(tools,knownView?'角色见闻':'全览',()=>{knownView=!knownView;search();draw();});toggle.setAttribute('aria-pressed',String(knownView));
 for(const x of r){const b=n('button',x.name,'p9-list-button');b.type='button';b.dataset.placeId=x.id;b.dataset.layer=x.map.id;b.append(n('small',x.district+(actualId()===x.id?' · 当前位置':fav(x.id)?' · 收藏':'')));b.onclick=()=>{const p=coords(x);if(p)go(p);};$('list').append(b);}
 for(const x of db.custom.filter(p=>p.k===m.k&&(!q||norm9(p.t).includes(q)))){const b=n('button',x.t);b.type='button';b.onclick=()=>go({...x,user:true});$('list').append(b);}
}
load=function(k){if(selected)close(false);district='';const out=base.load(k);if(active()){renderTools();renderList();draw();}else tools.hidden=true;return out;};
search=function(){return active()?renderList():base.search();};
searchKey=function(p){const r=rows.get(p.id);return r?norm9([base.searchKey(p),r.name,...r.aliases,r.originalName,r.district].filter(Boolean).join(' ')):base.searchKey(p);};
eligible=function(p){if(p?.user||p?.kind)return base.eligible(p);if(rows.has(p?.id))return true;return base.eligible(p);};
openPoint=function(p){if(!p||!eligible(p))return;if(p.id===P.WORLD_CHULT||p.id===P.WORLD_PORT){const r=rows.get(P.PORT);openRow(r);button(drawer.querySelector('.p9-actions')||drawer,'进入楚尔特半岛',()=>browse(CHULT,P.PORT),'p9-btn p9-primary');return;}
 const r=rows.get(p.id);if(r&&!p.user){openRow(r,p);return;}if(selected)close(false);return base.openPoint(p);};
go=function(p){const r=rows.get(p?.id);if(r&&!p.user){if(m?.k!==p.k)load(p.k);if(!backGeo)backGeo={k:m.k,center:map.getCenter(),zoom:map.getZoom()};map.panTo(xy(p),{animate:false});openRow(r,p);return;}return base.go(p);};
draw=function(){if(!active())return base.draw();if(!m)return;markers.clearLayers();geo.clearLayers();const q=norm9($('q').value),b=map.getBounds(),z=map.getZoom();
 const pool=all().filter(p=>p.k===m.k&&!p.user&&rows.has(p.id)&&b.contains(xy(p))&&visible(rows.get(p.id),q));
 for(const p of all().filter(p=>p.k===m.k&&p.user&&b.contains(xy(p))))marker(p);
 if(showPins||m.k===PORT){if(m.k===PORT&&z<=-.7&&!district&&!q){for(const zone of D.zones){const group=pool.filter(p=>rows.get(p.id).district===zone.name);if(!group.length)continue;const center=[-(zone.y+zone.h*.62),zone.x+zone.w/2];L.marker(center,{icon:L.divIcon({className:'p9-cluster',html:String(group.length),iconSize:[34,34],iconAnchor:[17,17]})}).addTo(markers).bindTooltip(zone.name).on('click',()=>{district=zone.name;map.fitBounds(L.latLngBounds(group.map(xy)),{padding:[48,48],maxZoom:0,animate:false});search();draw();});}}
 else for(const p of pool)L.circleMarker(xy(p),{radius:m.k===PORT?6:5,color:'#132b2f',weight:2,fillColor:p.id===P.PORT?'#ffdb8c':'#d8b979',fillOpacity:1}).addTo(markers).bindTooltip(n('span',rows.get(p.id).name)).on('click',()=>openRow(rows.get(p.id),p));}
 const here=actualPoint();if(here&&b.contains(xy(here)))L.marker(xy(here),{icon:L.divIcon({className:'p9-current-pin',html:'◆',iconSize:[27,27],iconAnchor:[13,13]}),zIndexOffset:1000}).addTo(geo).bindTooltip('当前位置',{permanent:true,direction:'right',offset:[10,0]}).on('click',()=>go(here));for(const a of actual.filter(x=>x.kind!=='current'&&x.k===m.k&&b.contains(xy(x))))marker(a,geo);
};
$('q').addEventListener('input',()=>{if(active()){search();draw();}});$('mine').addEventListener('click',()=>{if(active()){search();draw();}});
$('research').addEventListener('change',()=>{if(active())draw();});
window.addEventListener('message',e=>{const d=e.data;if(e.source!==parent||!d||d.bg3atlas!==true||d.nonce!==nonce||d.type!=='state')return;host=d.p9??{};p7=d.p7??{};if(!initialized){initialized=true;const r=rows.get(actualId());if(r){load(r.map.id);const p=coords(r);if(p)map.setView(xy(p),-.5,{animate:false});}}
 if(active()){search();draw();}if(selected&&selected!=='routes'&&rows.has(selected)&&!drawer.hidden){const r=rows.get(selected);openRow(r);}
});
$('v160-locate')?.addEventListener('click',e=>{const r=rows.get(actualId());if(!r)return;e.stopImmediatePropagation();const p=coords(r);if(p)go(p);},true);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&selected)close();});
if(active()){renderTools();search();draw();}post('ready');
})(globalThis);
