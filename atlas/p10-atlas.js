/* P10_ART_BEGIN */
globalThis.BG3P10PublicArt={"schema":1,"rows":[{"title":"银月城·月桥","ids":["SM01","SM-CORE","p10.city.silverymoon"],"names":["银月城","Silverymoon","月桥","Moonbridge","月之桥","银月城（主城枢纽）","北方明珠"],"regions":["银月城"],"id":"P10-01","path":"art/p10/public/P10-01.webp","visibility":"public"},{"title":"银月城·女士学院","ids":["SM07"],"names":["女士学院","The Lady's College","银月女士学院"],"regions":["银月城"],"id":"P10-02","path":"art/p10/public/P10-02.webp","visibility":"public"},{"title":"银月城·贤者宝库","ids":["SM19"],"names":["贤者宝库","Vault of the Sages","智者之库"],"regions":["银月城"],"id":"P10-03","path":"art/p10/public/P10-03.webp","visibility":"public"},{"title":"银月城·低阶试法庭","ids":["SM13"],"names":["低阶试法庭","Novice Casting Courtyard","试法沙庭"],"regions":["银月城"],"id":"P10-04","path":"art/p10/public/P10-04.webp","visibility":"public"},{"title":"银月城·演奏厅","ids":["SM25"],"names":["演奏厅","Hall of Silver Strings","银弦演奏厅"],"regions":["银月城"],"id":"P10-05","path":"art/p10/public/P10-05.webp","visibility":"public"},{"title":"银月城·河岸书市夜景","ids":["SM27"],"names":["河岸书市","Riverside Book Market","南岸书市"],"regions":["银月城"],"id":"P10-06","path":"art/p10/public/P10-06.webp","visibility":"public"},{"title":"秘银厅·山门","ids":["MH03","MH-CORE","p10.city.mithral-hall"],"names":["秘银厅","Mithral Hall","秘银大厅","密银厅","外门路标岗","Outer-Gate Signpost Watch","山道石标岗","秘银厅（主城枢纽）","战锤故都"],"regions":["秘银厅"],"id":"P10-07","path":"art/p10/public/P10-07.webp","visibility":"public"},{"title":"秘银厅·迎客门厅","ids":["MH04"],"names":["迎客门厅","Visitors' Gatehouse","秘银正门迎客厅"],"regions":["秘银厅"],"id":"P10-08","path":"art/p10/public/P10-08.webp","visibility":"public"},{"title":"秘银厅·公共炉场","ids":["MH13"],"names":["公共炉场","Public Forge Hall","大公共锻炉区"],"regions":["秘银厅"],"id":"P10-09","path":"art/p10/public/P10-09.webp","visibility":"public"},{"title":"秘银厅·上层矿井","ids":["MH19"],"names":["上层矿井","Upper Mithral Workings","上层秘银矿巷"],"regions":["秘银厅"],"id":"P10-10","path":"art/p10/public/P10-10.webp","visibility":"public"},{"title":"秘银厅·长桌饭厅","ids":["MH25"],"names":["长桌饭厅","Long-Table Refectory","氏族长桌厅"],"regions":["秘银厅"],"id":"P10-11","path":"art/p10/public/P10-11.webp","visibility":"public"},{"title":"秘银厅·深路封门","ids":["MH48"],"names":["深路封门","Deep-Road Sealed Gate","古德尔宗封门"],"regions":["秘银厅"],"id":"P10-12","path":"art/p10/public/P10-12.webp","visibility":"public"},{"title":"至高森林·林缘药圃","ids":["p10.place.hf-herb-glade"],"names":["至高森林林缘药圃","High Forest Edge Glade"],"regions":["北地","北地途中","至高森林","月之森、至高森林边缘"],"id":"P10-13","path":"art/p10/public/P10-13.webp","visibility":"public"},{"title":"冰风谷与世界之脊·雪道商队","ids":["p10.place.icewind-north"],"names":["冰风谷与世界之脊","Icewind Dale & Spine of the World"],"regions":["北地","北地途中","冰风谷","世界之脊","极北大区"],"id":"P10-14","path":"art/p10/public/P10-14.webp","visibility":"public"},{"title":"桑达巴·地表废墟寻亲营","ids":["p10.place.sd-ruin-camp","p10.place.sundabar"],"names":["桑达巴地表废墟寻亲营","Sundabar Surface Camp","桑达巴","Sundabar"],"regions":["北地","北地途中","桑达巴"],"id":"P10-15","path":"art/p10/public/P10-15.webp","visibility":"public"},{"title":"暗箭要塞周边·山道互市与火塘","ids":["p10.place.da-trade-flat","p10.place.da-firepit"],"names":["山道互市坪","Mountain-Pass Barter Flat","停火见证火塘","Truce-Witness Firepit"],"regions":["北地","北地途中","暗箭要塞","众箭","暗箭要塞与众箭相关社群"],"id":"P10-16","path":"art/p10/public/P10-16.webp","visibility":"public"}]};
/* P10 original scene art: imagery follows actual locations, never moves a character.
 * Public metadata is tiny and embedded; private gallery is requested only at an actually discovered active campaign location. */
(function(root){'use strict';
const A=x=>Array.isArray(x)?x:[],txt=x=>typeof x==='string'?x.trim():'',norm=x=>txt(x).normalize('NFKC').toLowerCase().replace(/[\s·・'’\-/／（）():：]/gu,'');
const files=x=>/^(?:art\/p10\/public|private\/art\/p10)\/P10-(?:0[1-9]|1\d|2[0-4])\.webp$/u.test(x??'');
const publicRows=()=>A(root.BG3P10PublicArt?.rows).filter(r=>r.visibility==='public'&&files(r.path)&&r.path.startsWith('art/p10/public/'));
function publicById(id){return publicRows().find(r=>A(r.ids).includes(id))??null;}
function resolvePublic(s){
 const w=s?.世界与场景??{},actual=root.BG3P10Travel?.actual?.(s)??root.BG3P10Map?.actual?.(s);
 const actualId=actual?.id??actual?.placeId??'',hit=publicById(actualId)||publicById(w.当前地点);
 if(hit)return hit;
 const loc=norm(w.当前地点),region=norm(w.当前区域);
 const opts=publicRows().filter(r=>loc&&A(r.names).some(n=>norm(n)===loc)&&A(r.regions).some(n=>norm(n)===region));
 return opts.length===1?opts[0]:null;
}
let privatePack,privatePending;
async function privateScene(s,view,read){
 if(view?.status!=='active'||typeof read!=='function')return null;
 const here=A(view.nodes).filter(n=>n.here===true&&(n.visited===true||n.here===true)).map(n=>n.id);if(!here.length)return null;
 if(!privatePack){if(!privatePending)privatePending=Promise.resolve().then(()=>read('private/p10-art.json')).then(p=>{privatePack=p?.schema===1?p:{rows:[]};return privatePack;}).catch(()=>{privatePending=undefined;return null});await privatePending;}
 return A(privatePack?.rows).find(r=>r.visibility==='author'&&files(r.path)&&r.path.startsWith('private/art/p10/')&&A(r.nodes).some(n=>here.includes(n)))??null;
}
const el=(doc,tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n;};
function mount(host,row,url){
 if(!host||!row||!files(row.path)||typeof url!=='function')return null;
 let source;try{source=url(row.path)}catch{return null}if(typeof source!=='string'||!source)return null;
 const d=host.ownerDocument,b=el(d,'button','p10-art-tile');b.type='button';b.setAttribute('aria-label','欣赏原画：'+row.title);
 const im=el(d,'img','p10-art-preview');im.alt=row.title;im.loading='eager';im.decoding='async';im.referrerPolicy='no-referrer';
 const lb=el(d,'span','p10-art-caption');lb.textContent=row.title+' · 欣赏原画';b.append(im,lb);b.hidden=true;im.onload=()=>{b.hidden=false;};im.onerror=()=>b.remove();
 b.onclick=()=>{const dlg=el(d,'dialog','p10-art-dialog');dlg.setAttribute('aria-label',row.title);const panel=el(d,'div','p10-art-dialog-panel'),full=el(d,'img','p10-art-full'),close=el(d,'button','p10-art-close');full.src=source;full.alt=row.title;close.type='button';close.textContent='关闭';close.onclick=()=>dlg.close();panel.append(full,close);dlg.append(panel);d.body.append(dlg);dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});if(typeof dlg.showModal==='function')dlg.showModal();else{dlg.open=true;close.onclick=()=>dlg.remove()}};
 host.prepend(b);im.src=source;return b;
}
root.BG3P10Art=Object.freeze({publicById,resolvePublic,privateScene,mount});
})(globalThis);

/* P10_ART_END */
/* P10 twin-city atlas, native host draft/plan/store protocol. */
;(function(root){'use strict';
const D=root.BG3P10MapData,P=root.BG3P10Map;if(!D||!P||typeof map==='undefined'||typeof $==='undefined')return;
const A=x=>Array.isArray(x)?x:[],rows=new Map(D.points.filter(r=>r.visibility==='public').map(r=>[r.id,r])),defs=new Map(D.maps.map(r=>[r.k,r])),roots=D.roots;
const layerOf=()=>defs.get(m?.k),active=()=>!!layerOf()&&!document.body.classList.contains('p7-journey-active'),norm=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[\s·・'’\-/／（）():：]/gu,'');
const drawer=$('wd4-place-drawer'), tools=n('section',undefined,'p10-tools');tools.id='p10-map-tools';tools.hidden=true;$('wd41-ward-host').prepend(tools);
let selected=null,baseView=null,filter='',savedViews=new Map(),host={},loaded=false,markLayer='';
const base={load,search,draw,go,openPoint,searchKey,eligible};
const point=r=>all().find(x=>x.id===r.id&&x.k===r.map.id),cityRoot=c=>roots.find(r=>r.city===c),current=()=>host.placeId||'',isFav=id=>A(db.favorites).includes(id);
const add=(box,tag,label,cls)=>{const e=n(tag,label,cls);box.append(e);return e;},btn=(box,label,fn,cls='p10-btn',disabled=false)=>{const b=add(box,'button',label,cls);b.type='button';b.disabled=disabled;b.onclick=fn;return b;};
function showDraft(){const tab=document.querySelector(innerWidth<=780?'.wd41-mobile-tabs [data-wd41-pane="route"]':'nav.wd41-atlas-dock [data-wd41-pane="route"]');if(tab?.getAttribute('aria-pressed')!=='true')tab?.click();}
function msg(r,mode='ask'){if(!r)return;const parentName=cityRoot(r.city)?.name??'',dest=r.root?r.name:parentName+'·'+r.name;target=dest;
 $('draft').value=mode==='go'?'我想前往'+dest+'。请核对当下通行权限、交通、时间与队伍安排；只有确实抵达后才改变所在地点与结算时间。':'我想打听'+dest+'的近况、实际入口和通行条件。只问路，不启程、不委派、不扣钱。';controls();status('已备好话语，尚未移动或结算。');showDraft();}
function close(restore=false){if(!drawer.classList.contains('p10-drawer'))return;selected=null;drawer.hidden=true;drawer.classList.remove('p10-drawer','p10-sm','p10-mh');drawer.replaceChildren();map.closePopup();if(restore&&baseView&&m?.k===baseView.k)map.setView(baseView.center,baseView.zoom,{animate:false});baseView=null;}
function browse(k,pid=null){if(!defs.has(k)&&!maps.some(x=>x.k===k))return;if(m?.k)savedViews.set(m.k,{center:map.getCenter(),zoom:map.getZoom()});close(false);filter='';$('q').value='';load(k);if(savedViews.has(k)){const v=savedViews.get(k);map.setView(v.center,v.zoom,{animate:false});}
 if(pid&&!defs.has(k)){const q=all().find(x=>x.id===pid&&x.k===k);if(q)map.setView(xy(q),Math.max(map.getZoom(),-.4),{animate:false});}
 if(innerWidth<=780)$('wd4-sheet-min')?.click();
 if(defs.has(k)){const view=savedViews.get(k);setTimeout(()=>{if(m?.k===k&&!selected){map.invalidateSize({pan:false,animate:false});if(view)map.setView(view.center,view.zoom,{animate:false});else map.fitBounds(bounds,{animate:false,padding:[14,18]});draw();}},140);}}
function heading(box,r){const h=add(box,'div',undefined,'wd4-drawer-head p10-drawer-head'),tx=add(h,'div');add(tx,'h3',r.name,'wd4-drawer-title');add(tx,'small',r.root?'北地城市':cityRoot(r.city)?.name+' · '+defs.get(r.map.id)?.layer,'wd4-drawer-sub');btn(h,'关闭',()=>close(true),'wd4-drawer-close p10-close');}
function toggleFav(id){if(!writable||waiting)return;mutate(s=>{s.favorites=A(s.favorites);s.favorites=s.favorites.includes(id)?s.favorites.filter(x=>x!==id):[...s.favorites,id];});}
function show(r){if(!r||(!r.root&&!rows.has(r.id)))return;selected=r.id;drawer.replaceChildren();drawer.classList.remove('p9-drawer');drawer.classList.add('p10-drawer',r.city==='SM'?'p10-sm':'p10-mh');heading(drawer,r);const artRow=globalThis.BG3P10Art?.publicById(r.id);if(artRow){const slot=add(drawer,"div",undefined,"p10-art-slot");globalThis.BG3P10Art.mount(slot,artRow,p=>new URL("../"+p,document.baseURI).href);}
 const flags=add(drawer,'div',undefined,'p10-flags');add(flags,'span',current()===r.id?'◆ 当前位置':'○ 正在查看');if(!r.root){add(flags,'span',r.certainty==='已校址'?'已校址':'方位示意');if(!r.inside)add(flags,'span','城外接应');}if(isFav(r.id))add(flags,'span','★ 收藏');
 const info=add(drawer,'div',undefined,'p10-info');
 if(r.root){add(info,'p','从总图进入城市图。查看地图不会改变当前位置。');}else{
 if(r.summary&&r.formal)add(info,'p',r.summary);
 else add(info,'p',r.inside?'地图标出大致街区，实际入口与通行条件需向当地人询问。':'此点位于城外接应范围，入城条件以眼下约定为准。');
 if(r.geoLayer&&r.formal)add(info,'small',r.geoLayer);
 if(r.access&&r.formal)add(info,'small',r.access);
 }
 const actions=add(drawer,'div',undefined,'p10-actions');if(r.root)btn(actions,'打开'+r.name+'地图',()=>browse(r.mapKey),'p10-btn p10-primary');
 else if(current()!==r.id)btn(actions,'问路',()=>msg(r,'ask'),'p10-btn p10-primary',!writable||waiting);
 else btn(actions,'问问这里',()=>msg(r,'ask'),'p10-btn p10-primary',!writable||waiting);
 if(!r.root&&current()!==r.id)btn(actions,'规划前往',()=>msg(r,'go'),'p10-btn',!writable||waiting);
 if(r.root)btn(actions,'打听行程',()=>msg(r,'ask'),'p10-btn',!writable||waiting);
 btn(actions,isFav(r.id)?'已收藏':'收藏',()=>toggleFav(r.id),'p10-btn',!writable||waiting);
 if(!r.root){const near=A(r.near).map(id=>rows.get(id)).filter(Boolean);if(near.length){const area=add(drawer,'section',undefined,'p10-near');add(area,'b','相关地点');for(const q of near)btn(area,q.name,()=>{const p=point(q);if(p)go(p);},'p10-btn');}}
 if(r.root){const x=add(drawer,'section',undefined,'p10-near');add(x,'b','跨图定位');for(const id of r.atlasIds){const q=all().find(p=>p.id===id);if(q)btn(x,q.k==='faerun'?'费伦大陆':'剑湾图',()=>browse(q.k,id));}}
 drawer.hidden=false;drawer.scrollTop=0;map.closePopup();if(active())draw();if(innerWidth<=780)$('wd4-sheet-min')?.click();
}
function query(r,q){return norm([r.name,r.id,...A(r.aliases),r.district,cityRoot(r.city)?.name].join(' ')).includes(q);}
function displayed(r,q){return (!filter||r.district===filter)&&(!q||query(r,q))&&(!onlyMine||isFav(r.id));}
function toolsView(){document.body.classList.toggle('p10-city-active',active());tools.hidden=!active();tools.replaceChildren();if(tools.hidden)return;const def=layerOf();tools.classList.toggle('p10-sm',def.city==='SM');tools.classList.toggle('p10-mh',def.city==='MH');
 const hd=add(tools,'div',undefined,'p10-tools-heading');add(hd,'strong',def.n);add(hd,'small','原创导航示意 · 非比例');
 const nav=add(tools,'div',undefined,'p10-filter');btn(nav,'费伦总图',()=>browse('faerun',cityRoot(def.city).atlasIds[0]));btn(nav,'剑湾',()=>browse('sword-coast',cityRoot(def.city).atlasIds[1]));btn(nav,def.city==='SM'?'秘银厅':'银月城',()=>browse(cityRoot(def.city==='SM'?'MH':'SM').mapKey));
 if(def.city==='MH'){const levels=add(tools,'div',undefined,'p10-layers');for(const m0 of D.maps.filter(x=>x.city==='MH')){const b=btn(levels,m0.layer,()=>browse(m0.k));b.setAttribute('aria-pressed',String(m0.k===def.k));}}
 const groups=add(tools,'div',undefined,'p10-filter');for(const a of ['',...new Set(D.points.filter(r=>r.map.id===def.k&&r.visibility==='public').map(r=>r.district))]){const b=btn(groups,a||'全部',()=>{filter=a;search();draw()});b.setAttribute('aria-pressed',String(a===filter));}
 const here=rows.get(current());if(here)add(tools,'p','◆ 当前：'+cityRoot(here.city).name+'·'+here.name,'p10-current');
}
function renderList(){if(!active())return base.search();toolsView();const q=norm($('q').value.trim()),out=[...rows.values()].filter(r=>(q||r.map.id===m.k)&&displayed(r,q));$('list').replaceChildren();$('count').textContent=out.length+' 处';
 for(const r of out){const b=btn($('list'),r.name,()=>{const p=point(r);if(p)go(p);},'p10-list-button');b.dataset.placeId=r.id;b.dataset.layer=r.map.id;add(b,'small',defs.get(r.map.id)?.layer+' · '+r.district+(current()===r.id?' · ◆ 当前位置':isFav(r.id)?' · ★ 收藏':''));}
 for(const x of A(db.custom).filter(p=>p.k===m.k&&(!q||norm(p.t).includes(q)))){const b=btn($('list'),x.t,()=>go({...x,user:true}),'p10-list-button');b.dataset.placeId=x.id;}
}
load=function(k){if(selected)close(false);filter='';const out=base.load(k);toolsView();if(active()){renderList();draw();}return out;};
search=function(){return active()?renderList():base.search();};
eligible=function(p){const r=rows.get(p?.id);return r?true:base.eligible(p);};
searchKey=function(p){const r=rows.get(p?.id);if(r)return norm([base.searchKey(p),r.name,...r.aliases,r.district,cityRoot(r.city)?.name].join(' '));const t=roots.find(z=>z.atlasIds.includes(p?.id));return t?norm([base.searchKey(p),...t.aliases].join(' ')):base.searchKey(p);};
openPoint=function(p){if(!p||!eligible(p))return;const r=rows.get(p.id);if(r&&!p.user){show(r);return;}const rt=roots.find(x=>x.atlasIds.includes(p.id));if(rt&&!p.user){show(P.place(rt.id));return;}if(selected)close(false);return base.openPoint(p);};
go=function(p){const r=rows.get(p?.id);if(r&&!p.user){if(m.k!==p.k)load(p.k);if(!baseView)baseView={k:m.k,center:map.getCenter(),zoom:map.getZoom()};map.panTo(xy(p),{animate:false});show(r);if(innerWidth<=780)setTimeout(()=>{if(selected===r.id&&m?.k===p.k){map.invalidateSize({pan:false,animate:false});map.setView(xy(p),Math.max(map.getZoom(),-1.15),{animate:false});map.panBy([0,Math.round(map.getSize().y*.23)],{animate:false});draw();}},120);return;}return base.go(p);};
draw=function(){if(!active())return base.draw();const box=map.getBounds(),q=norm($('q').value.trim()),city=layerOf().city;markers.clearLayers();geo.clearLayers();
 const pool=all().filter(p=>p.k===m.k&&!p.user&&rows.has(p.id)&&box.contains(xy(p))&&displayed(rows.get(p.id),q));
 for(const p of all().filter(p=>p.k===m.k&&p.user&&box.contains(xy(p))))marker(p);
 // At zoomed-out viewing, draw zones as concise rings; drill down without centering on player or changing facts.
 const crowded=pool.length>26&&map.getZoom()<=-.8&&!filter&&!q&&!selected;
 if(crowded){const families=new Map();for(const p of pool){const d=rows.get(p.id).district;const group=families.get(d)??[];group.push(p);families.set(d,group);}
 for(const [d,g] of families){const center=[g.reduce((v,p)=>v+xy(p)[0],0)/g.length,g.reduce((v,p)=>v+xy(p)[1],0)/g.length];
 L.marker(center,{icon:L.divIcon({className:'p10-cluster '+(city==='SM'?'p10-sm-cluster':'p10-mh-cluster'),html:String(g.length),iconSize:[40,40],iconAnchor:[20,20]})}).addTo(markers).bindTooltip(n('span',d)).on('click',()=>{filter=d;map.fitBounds(L.latLngBounds(g.map(xy)),{padding:[48,48],maxZoom:0,animate:false});search();draw();});}}
 else for(const p of pool){const r=rows.get(p.id);L.marker(xy(p),{icon:L.divIcon({className:'p10-pin '+(city==='SM'?'p10-pin-sm':'p10-pin-mh')+(isFav(p.id)?' p10-pin-fav':'')+(selected===p.id?' p10-pin-selected':''),html:'',iconSize:[44,44],iconAnchor:[22,22]})}).addTo(markers).bindTooltip(n('span',r.name)).on('click',()=>go(p));}
 const here=all().find(p=>p.id===current()&&p.k===m.k);if(here&&box.contains(xy(here)))L.marker(xy(here),{icon:L.divIcon({className:'p10-position',html:'◆',iconSize:[36,36],iconAnchor:[18,18]}),zIndexOffset:999}).addTo(geo).bindTooltip('当前位置',{permanent:true,direction:'right',offset:[20,0]}).on('click',()=>go(here));
 for(const x of actual.filter(x=>x.kind!=='current'&&x.k===m.k&&box.contains(xy(x))))marker(x,geo);
};
$('q').addEventListener('input',()=>{if(active()){filter='';search();draw()}});
$('mine').addEventListener('click',()=>{if(active()){search();draw()}});
$('add').addEventListener('click',()=>{if(active()&&adding&&innerWidth<=780){$('wd4-sheet-min')?.click();setTimeout(()=>map.invalidateSize({pan:false,animate:false}),140);}});
window.addEventListener('message',e=>{const d=e.data;if(e.source!==parent||!d||d.bg3atlas!==true||d.nonce!==nonce||d.type!=='state')return;host=d.p10??P.actual({世界与场景:{当前地点:d.scene,当前区域:d.sceneRegion}})??{};
 if(!loaded){loaded=true;const r=rows.get(current());if(r){browse(r.map.id);}else if(host.regionId){const c=cityRoot(host.regionId);if(c)browse(c.mapKey);}}
 if(active()){search();draw();}if(selected&&drawer.classList.contains('p10-drawer')&&!drawer.hidden){const row=P.place(selected);if(row)show(row);}
});
$('v160-locate')?.addEventListener('click',e=>{const r=rows.get(current());if(!r)return;e.stopImmediatePropagation();const p=point(r);if(p)go(p);},true);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&selected)close(true);});
if(active()){toolsView();search();draw()}post('ready');
})(globalThis);
