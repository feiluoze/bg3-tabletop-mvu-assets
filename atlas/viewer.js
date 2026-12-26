
'use strict';
const $=id=>document.getElementById(id),core=globalThis.BG3AtlasCore,name=p=>p.c||p.t,xy=p=>[-p.y,p.x],n=(tag,t,cls)=>{let e=document.createElement(tag);if(t!==undefined)e.textContent=t;if(cls)e.className=cls;return e;},nonce=document.documentElement.dataset.bg3AtlasNonce||decodeURIComponent(location.hash.slice(1)),post=(type,v={})=>parent.postMessage({bg3atlas:true,nonce,type,...v},'*'),norm=x=>String(x??'').normalize('NFKC').toLowerCase();
if(maps.length!==9||pts.length!==3269)throw Error('图册数据未通过完整性检查');
const map=L.map('map',{crs:L.CRS.Simple,minZoom:-6,maxZoom:3,zoomSnap:.25,preferCanvas:true,attributionControl:true}),markers=L.layerGroup().addTo(map),geo=L.layerGroup().addTo(map),lines=L.layerGroup().addTo(map);
let m,img,bounds,db=core.empty(),expected=JSON.stringify(db),actual=[],known=[],writable=false,showPins=false,onlyMine=false,adding=false,waiting=false,pendingImport=null,target=null,connected=false,scene='',sceneRegion='',nwDiscoveredIds=[],isFree=false,initialized=false;
const aliases=new Map();
for(const row of core.correspond){for(const [k,x,y] of row[3])aliases.set(k+'-'+x+'-'+y,[row[0],row[1],...row[2]]);}
function clean(p){return {k:p.k,id:p.id,x:p.x,y:p.y,t:name(p).slice(0,120)};}
function privateName(p){return /(?:\b(?:lair|secret|hidden|hideout|hideaway|den|crypt|tomb|dungeon)\b|密室|密道|密窟|秘密|隐蔽|巢穴|地穴|墓穴|藏身处|地牢)/iu.test(p.t+' '+(p.c||''));}
function eligible(p){if(p.user)return true;const nw=core.NW_RECORDS?.find(r=>r.id===p.id);if(nw)return !nw.secret||nwDiscoveredIds.includes(nw.id);return p.kind||$('research').checked||!privateName(p)||[p.t,p.c].includes(scene);}
function all(){return [...db.custom.map(x=>({...x,user:true})),...pts];}
function searchKey(p){return norm([name(p),p.t,...(p.a??[]),...(aliases.get(p.id)??[])].join(' '));}
function status(s){$('status').textContent=s;}
function controls(){for(const k of ['add','undo','clear','imp','confirmImport'])$(k).disabled=!writable||waiting; $('fillDraft').disabled=!writable||!target;$('exp').disabled=false;}
function load(k){const next=maps.find(a=>a.k===k);if(!next)return;m=next;$('sel').value=k;$('source').textContent=m.n+' · '+(m.artist??'来源页')+' · '+m.url;bounds=L.latLngBounds([[-m.h,0],[0,m.w]]);
 if(img)img.remove();img=L.imageOverlay('maps/'+k+'.jpg',bounds,{alt:m.n+' 中文底图',attribution:'AideDD Atlas · '+m.artist}).addTo(map);img.on('error',()=>status('图层加载失败，请确认本地候选资源完整。'));img.on('load',()=>{if(!waiting&&connected)status(writable?'图册已就绪':'图册已就绪（回顾模式）');});map.closePopup();map.fitBounds(bounds,{animate:false});draw();search();plan();}
function marker(p,type=markers){const color=p.user?'#51d8cc':p.kind==='current'?'#fff1a3':p.kind==='site'?'#7fe5cc':p.kind==='org'?'#a4bfe8':p.kind==='guard'?'#aab0e6':p.kind==='task'?'#ddad78':p.c?'#ffcd71':'#d17c46';const label=p.kind?p.label:name(p);
 return L.circleMarker(xy(p),{radius:p.kind?8:p.user?7:p.c?4:3,color:'#24201a',weight:1.5,fillColor:color,fillOpacity:.93}).addTo(type).bindTooltip(n('span',label)).on('click',()=>p.kind?openFact(p):openPoint(p));}
function draw(){if(!m)return;markers.clearLayers();geo.clearLayers();const b=map.getBounds(),z=map.getZoom();for(const p of all())if(p.k===m.k&&b.contains(xy(p))&&eligible(p)&&(p.user||showPins&&(aliases.has(p.id)||z>-2.7&&p.c||z>-1.6)))marker(p);for(const p of actual)if(p.k===m.k&&b.contains(xy(p))&&eligible(p))marker(p,geo);}
function pointBtn(box,label,fn,disabled=false){let b=n('button',label);b.type='button';b.disabled=disabled;b.onclick=fn;box.append(b);}
function openPoint(p){if(!eligible(p))return;const box=n('div');box.append(n('strong',name(p)));if(p.t&&p.c&&p.t!==p.c)box.append(n('small',p.t));const alt=[...(p.a??[]),...(aliases.get(p.id)??[])].filter(x=>x!==name(p)&&x!==p.t&&!core.correspond.some(row=>row[0]===x));if(alt.length)box.append(n('small','别名：'+[...new Set(alt)].join(' / ')));box.append(n('small',p.g==='城区示意'?'城区估算中心，不是门牌':p.user?'玩家自建标记 · 未确认抵达':'地图地名 · 不表示已探索'));
 pointBtn(box,'加入行程',()=>mutate(s=>{const a=s.plans[p.k]??(s.plans[p.k]=[]);if(a.length>=200)throw Error('本图最多登记200站');a.push(clean(p));}),!writable||waiting);
 const sub=maps.find(a=>a.k!==p.k&&(a.n===p.c||a.n===name(p)));if(sub)pointBtn(box,'进入详图',()=>load(sub.k));
 pointBtn(box,'规划旅程',()=>draftTo(name(p)));
 if(p.user)pointBtn(box,'删除标记',()=>mutate(s=>{s.custom=s.custom.filter(x=>x.id!==p.id);}),!writable||waiting);
 L.popup().setLatLng(xy(p)).setContent(box).openOn(map);}
function openFact(p){const box=n('div');box.append(n('strong',p.label),n('small',p.area+' · 地区示意；不是精确门牌或在途所在点。'));pointBtn(box,'查看地理地点',()=>{const x=pts.find(x=>x.k===p.k&&x.id===p.id);if(x)openPoint(x);});pointBtn(box,'规划前往地区',()=>draftTo(p.area));L.popup().setLatLng(xy(p)).setContent(box).openOn(map);}
function go(p){if(!eligible(p))return;if(m.k!==p.k)load(p.k);map.setView(xy(p),0,{animate:false});p.kind?openFact(p):openPoint(p);}
function search(){if(!m)return;const q=norm($('q').value.trim()),rows=all().filter(p=>(!onlyMine||p.user)&&eligible(p)&&(q?searchKey(p).includes(q):p.k===m.k));rows.sort((a,b)=>Number(!!b.user)-Number(!!a.user)||Number(!!b.c)-Number(!!a.c));$('count').textContent=(onlyMine?'个人标记 · ':'')+rows.length+' 处'+(rows.length>120?'（前120处；输入更多字符缩小范围）':'');$('list').replaceChildren();
 for(const p of rows.slice(0,120)){const b=n('button',name(p));b.type='button';b.dataset.placeId=p.id;b.dataset.layer=p.k;if(q)b.append(n('small',(maps.find(t=>t.k===p.k)?.n??p.k)+(p.t&&p.t!==name(p)?' / '+p.t:'')));b.onclick=()=>go(p);$('list').append(b);}
 $('facts').replaceChildren();const unique=new Set;for(const p of actual){if(!eligible(p))continue;const key=p.kind+'|'+p.label+'|'+p.area;if(unique.has(key))continue;unique.add(key);const preferred=actual.find(x=>x.label===p.label&&x.kind===p.kind&&x.k===m.k)??p;const b=n('button',p.label);b.dataset.factKind=p.kind;b.append(n('small',p.area));b.onclick=()=>go(preferred);$('facts').append(b);}if(!actual.length)$('facts').append(n('small','尚无有据可查的地图定位。'));}
function plan(){if(!m)return;const allPlan=db.plans[m.k]??[];const indices=allPlan.map((p,i)=>({p,i})).filter(x=>eligible(x.p)).map(x=>x.i);const a=indices.map(i=>allPlan[i]);lines.clearLayers();if(a.length>1&&a.length===allPlan.length)L.polyline(a.map(xy),{color:'#df9f68',weight:3,dashArray:'7 7'}).addTo(lines);for(let i=0;i<a.length;i++)L.circleMarker(xy(a[i]),{radius:5,fillColor:'#e9a76b',color:'#211a12',weight:1,fillOpacity:1}).addTo(lines).bindTooltip(n('span',(i+1)+' · '+a[i].t));
 $('route').replaceChildren();if(!a.length)$('route').append(n('small','选中地点后加入行程。'));for(let i=0;i<a.length;i++){let row=n('div',undefined,'route-row'),t=n('span',(i+1)+' · '+a[i].t),b=n('button','移除');b.type='button';b.disabled=!writable||waiting;b.onclick=()=>mutate(s=>s.plans[m.k].splice(indices[i],1));row.append(t,b);$('route').append(row);}}
function mutate(fn){if(!writable||waiting){status('正在保存或处于回顾状态。');return;}try{const s=JSON.parse(JSON.stringify(db));fn(s);if(!core.validateStore(s))throw Error('手札数据非法或超限。');waiting=true;controls();status('正在保存手札…');post('save',{expected,store:s});}catch(e){status(e.message);}}
function draftTo(dest){target=dest;$('draft').value='我计划前往'+dest+'。请先确认可行路线、交通、实际时间与限制；没有确认前不移动、不扣费或结算。';controls();status('行程草稿已备好。');}
function convertImport(v){if(core.validateStore(v))return v;if(!v||typeof v!=='object'||!Array.isArray(v.custom)||!v.plans||typeof v.plans!=='object')throw Error('不是受支持的旅人手札格式。');const out=core.empty();let dropped=0;const normal=(p,i,isCustom)=>{if(!p||!Object.hasOwn(core.DIMS,p.k)){dropped++;return null;}const id=typeof p.id==='string'&&/^[a-z0-9_.:-]+$/i.test(p.id)?p.id:'user-import-'+i;const row={k:p.k,id:isCustom&&!id.startsWith('user-')?'user-'+id:id,x:p.x,y:p.y,t:String(p.c??p.t??'').slice(0,120)};if(!core.point(row,isCustom)){dropped++;return null;}return row;};out.custom=v.custom.map((p,i)=>normal(p,i,true)).filter(Boolean);for(const [k,a]of Object.entries(v.plans)){if(!Object.hasOwn(core.DIMS,k)||!Array.isArray(a)){dropped+=Array.isArray(a)?a.length:1;continue;}out.plans[k]=a.map((p,i)=>normal(p,i,false)).filter(Boolean);}if(!core.validateStore(out))throw Error('导入无效或条目超出限制；原手札未改变。');return {out,dropped};}
for(const a of maps)$('sel').add(new Option(a.n,a.k));$('sel').onchange=e=>{onlyMine=false;$('mine').setAttribute('aria-pressed','false');$('q').value='';load(e.target.value);};$('q').oninput=search;$('research').onchange=()=>{map.closePopup();draw();search();};$('fit').onclick=()=>map.fitBounds(bounds,{animate:false});$('pins').onclick=()=>{showPins=!showPins;$('pins').setAttribute('aria-pressed',String(showPins));$('pins').textContent=showPins?'隐藏地标':'显示地标';draw();};$('mine').onclick=()=>{onlyMine=!onlyMine;$('mine').setAttribute('aria-pressed',String(onlyMine));search();};$('undo').onclick=()=>mutate(s=>s.plans[m.k]?.pop());$('clear').onclick=()=>mutate(s=>delete s.plans[m.k]);
$('add').onclick=()=>{if(!writable)return;const t=$('markName').value.trim();if(!t){status('请先填写标记名称。');return;}adding=!adding;$('add').textContent=adding?'取消选点':'在图上标记';$('markHint').textContent=adding?'点击当前地图上的位置。':'按下后点选图面。';};
map.on('click',e=>{if(!adding||!bounds.contains(e.latlng))return;const t=$('markName').value.trim();adding=false;$('add').textContent='在图上标记';$('markHint').textContent='按下后点选图面。';if(!t)return;mutate(s=>s.custom.push({k:m.k,t,id:'user-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),x:Math.round(e.latlng.lng*10)/10,y:Math.round(-e.latlng.lat*10)/10}));});
map.on('moveend',draw);$('exp').onclick=()=>{const a=n('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));a.download='剑湾手札-费伦图志.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('imp').onclick=()=>$('file').click();$('file').onchange=async e=>{try{const file=e.target.files?.[0];if(!file)return;if(file.size>2*1024*1024)throw Error('手札文件超过2MB');let v=convertImport(JSON.parse(await file.text())),d=v.dropped??0;pendingImport=v.out??v;$('importText').textContent='准备替换当前手札：'+pendingImport.custom.length+'个标记，'+Object.values(pendingImport.plans).reduce((n,a)=>n+a.length,0)+'站。'+(d?'已排除'+d+'条不匹配九图的旧记录。':'')+' 不会写角色位置、产权或时间。';$('importPreview').hidden=false;}catch(e){status(e.message);}finally{e.target.value='';}};
$('cancelImport').onclick=()=>{pendingImport=null;$('importPreview').hidden=true;};$('confirmImport').onclick=()=>{if(pendingImport){const x=pendingImport;mutate(s=>Object.assign(s,x));pendingImport=null;$('importPreview').hidden=true;}};
$('fillDraft').onclick=()=>{if(target)post('draft',{destination:target,text:draft.value.slice(0,2000)});};
window.addEventListener('message',e=>{const d=e.data;if(e.source!==parent||!d||d.bg3atlas!==true||d.nonce!==nonce)return;if(d.type==='state'){window.__bg3LegionAtlas=(d.legion&&typeof d.legion==='object')?d.legion:{orders:Array.isArray(d.legion)?d.legion:[],garrisons:[]};window.__bg3FactionPerms=Array.isArray(d.permissions)?d.permissions:[];if(!core.validateStore(d.store)){status('宿主手札无法验证。');return;}connected=true;db=d.store;expected=d.expected;actual=Array.isArray(d.markers)?d.markers:[];known=d.known??[];writable=!!d.writable;scene=d.scene??'';sceneRegion=d.sceneRegion??'';nwDiscoveredIds=Array.isArray(d.nwDiscovered)?d.nwDiscovered:[];isFree=!!d.free;waiting=false;if(!initialized){initialized=true;const nwHere=core.nwCityContext(sceneRegion)||core.nwCityContext(scene);const current=actual.find(x=>x.kind==='current'&&x.k==='neverwinter')??actual.find(x=>x.kind==='current'&&x.k==='waterdeep')??actual.find(x=>x.kind==='current'&&x.k==='sword-coast')??actual.find(x=>x.kind==='current');load(nwHere?'neverwinter':current?.k??(isFree?'waterdeep':'sword-coast'));if(current&&current.k===m.k)map.setView(xy(current),-1,{animate:false});}else{draw();search();plan();}controls();}else if(d.type==='ok'||d.type==='error'){waiting=false;status(d.message??'');controls();}else if(d.type==='draft'){$('draft').value=d.text??$('draft').value;status(d.message);}});
controls();post('ready');setTimeout(()=>{if(!connected){status('离线浏览模式');load('sword-coast');}},1200);

/* === WD3 Waterdeep Atlas Experience Layer (preserves 3269-point integrity, zero auto-move/auto-spend) === */
;(function(){
  const WD = globalThis.BG3WaterdeepCore;
  if (!WD || !document.getElementById('list')) return;
  let wdCat = 'all', wdWardFilter = '';

  // Enrich aliases map with ALL 45 Waterdeep key places (including hidden legacy aliases for search!)
  for (const p45 of WD.PLACES_45) {
    if (p45.mapId) {
      const prev = aliases.get(p45.mapId) || [];
      aliases.set(p45.mapId, [...new Set([...prev, p45.name, p45.mapName, p45.en, ...(p45.aliases || []), ...(p45.hiddenAliases || [])].filter(Boolean))]);
    }
  }
  for (const w of WD.WARDS) {
    if (w.mapId) {
      const prev = aliases.get(w.mapId) || [];
      aliases.set(w.mapId, [...new Set([...prev, w.name, w.displayName, w.en, ...(w.aliases || [])].filter(Boolean))]);
    }
  }

  // Build Waterdeep Quick-Ward Bar + Category Filter inside aside (visible when viewing waterdeep layer)
  const wdTools = n('section', undefined, 'wd-atlas-tools');
  wdTools.id = 'wd-atlas-tools';
  wdTools.append(n('h2', '深水城速览与筛选'));
  const catRow = n('div', undefined, 'wd-chip-row');
  for (const [k, lbl] of [['all', '全部地点'], ['key45', '重点地标'], ['mine', '资产与自建'], ['npc', '熟人去处']]) {
    const b = n('button', lbl, 'wd-chip' + (k === 'all' ? ' is-active' : ''));
    b.type = 'button';
    b.dataset.wdCat = k;
    b.onclick = () => {
      wdCat = k;
      catRow.querySelectorAll('button').forEach(x => x.classList.toggle('is-active', x.dataset.wdCat === k));
      search();
    };
    catRow.append(b);
  }
  wdTools.append(catRow);

  const wardRow = n('div', undefined, 'wd-ward-grid');
  for (const w of WD.WARDS.filter(x => x.id !== 'wd_undercity')) {
    const b = n('button', w.name.replace('（海区）', ''), 'wd-ward-btn');
    b.type = 'button';
    b.title = w.displayName + '：' + w.summary;
    b.dataset.wdWard = w.id;
    b.onclick = () => {
      wdWardFilter = wdWardFilter === w.id ? '' : w.id;
      wardRow.querySelectorAll('button').forEach(x => x.classList.toggle('is-active', x.dataset.wdWard === wdWardFilter));
      if (m?.k !== 'waterdeep') load('waterdeep');
      map.setView([-w.y, w.x], -0.75, { animate: false });
      status(w.displayName + ' · ' + w.summary);
      search();
    };
    wardRow.append(b);
  }
  wdTools.append(wardRow);
  const railAnchor = document.getElementById('wd41-ward-host') || document.querySelector('aside.wd4-atlas-rail .check') || $('q')?.closest('label');
  if (railAnchor) railAnchor.before(wdTools);

  // Enhance popup with 45-place rich info, services, acquaintances, disambiguation & lightweight "前往 / 询问" drafts
  const baseOpenPoint = openPoint;
  openPoint = function(p) {
    if (!eligible(p)) return;
    if (p.k !== 'waterdeep') return baseOpenPoint(p);
    const p45 = WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode));
    const wardObj = p45 ? WD.WARDS.find(w => w.id === p45.ward) : WD.WARDS.find(w => w.mapId === p.id);
    const box = n('div', undefined, 'wd-popup');
    const titleText = p45 ? p45.name : WD.formatDisambiguatedLabel(p);
    box.append(n('strong', titleText));
    if (p.t && p.t !== titleText) box.append(n('small', p.t + (wardObj ? ' · ' + wardObj.displayName : '')));
    else if (wardObj) box.append(n('small', wardObj.displayName));

    // Show public aliases (strictly hiding mistranslated hiddenAliases!)
    const hiddenSet = new Set(p45?.hiddenAliases || []);
    const pubAlt = [...(p45?.aliases || []), ...(p.a || [])].filter(x => x && x !== titleText && x !== p.t && !hiddenSet.has(x));
    if (pubAlt.length) box.append(n('small', '常见称呼：' + [...new Set(pubAlt)].slice(0, 5).join(' / ')));

    // Duplicate coordinate / duplicate Chinese street disambiguation note
    if (WD.DISAMBIGUATION.sharedCoords[p.id]) {
      box.append(n('small', '同点双记录：' + WD.DISAMBIGUATION.sharedCoords[p.id].join('；')));
    }
    if (p45) {
      box.append(n('p', p45.desc, 'wd-pop-desc'));
      if (p45.services?.length) box.append(n('small', '已知服务：' + p45.services.join('、')));
      if (p45.npcs?.length) box.append(n('small', '常见熟人：' + p45.npcs.join('、')));
      if (p45.requiresBoat) box.append(n('small', '提示：隔水相望，须预约渡船或合法飞行，不可步行跨越。'));
    } else if (wardObj) {
      box.append(n('p', wardObj.summary, 'wd-pop-desc'));
    } else {
      box.append(n('small', p.user ? '你在旅途中记下的私人地点。' : '深水城图志地标 · 未经探索不自动透露内部秘密'));
    }

    const actions = n('div', undefined, 'wd-pop-actions');
    pointBtn(actions, '前往草稿', () => {
      target = titleText;
      $('draft').value = '我打算前往' + titleText + '。请按当前所在位置与合理方式安排路程，未确认前不扣费或推进远途。';
      controls();
      status('已备好前往「' + titleText + '」的聊天草稿。');
    });
    pointBtn(actions, '打听询问', () => {
      target = titleText;
      $('draft').value = '我想向附近的人打听一下关于' + titleText + '的情况和怎么去（先打听，不立刻移动或花钱）。';
      controls();
      status('已生成打听「' + titleText + '」的草稿。');
    });
    pointBtn(actions, '加入行程', () => mutate(s => {
      const a = s.plans[p.k] ?? (s.plans[p.k] = []);
      if (a.length >= 200) throw Error('本图最多登记200站');
      a.push({ k: 'waterdeep', id: p.id || ('wd-' + (p45?.code || 'pt')), x: p.x, y: p.y, t: titleText.slice(0, 120) });
    }), !writable || waiting);
    if (p.user) pointBtn(actions, '删除标记', () => mutate(s => { s.custom = s.custom.filter(x => x.id !== p.id); }), !writable || waiting);
    box.append(actions);
    L.popup({ maxWidth: innerWidth <= 700 ? 255 : 300, autoPanPadding: [12, 16] }).setLatLng(xy(p)).setContent(box).openOn(map);
  };

  // Enhance search to support text-only Waterdeep key places (like 死者之城 / 青藤茶廊 / 守园人小屋) & category chips!
  const baseSearch = search;
  search = function() {
    if (!m || m.k !== 'waterdeep') {
      wdTools.hidden = true;
      return baseSearch();
    }
    wdTools.hidden = false;
    const q = norm($('q').value.trim());
    // Text-only / non-point 45 key locations (excluding hidden WD44 unless discovered/research checked)
    const textOnly45 = WD.PLACES_45.filter(x => !x.mapId && (!x.hidden || $('research').checked)).map(x => ({
      k: 'waterdeep', id: 'wd-text-' + x.code, wdCode: x.code, x: x.x, y: x.y, t: x.en, c: x.name,
      a: [...(x.aliases || []), ...(x.hiddenAliases || [])], g: x.ward === 'wd_city_of_dead' ? '城区示意' : '重点场所'
    }));
    let pool = [...db.custom.map(x => ({ ...x, user: true })), ...textOnly45, ...pts.filter(p => p.k === 'waterdeep')];
    pool = pool.filter(p => eligible(p));
    if (onlyMine || wdCat === 'mine') pool = pool.filter(p => p.user || actual.some(a => a.k === 'waterdeep' && Math.hypot(a.x - p.x, a.y - p.y) < 120));
    else if (wdCat === 'key45') pool = pool.filter(p => p.wdCode || WD.PLACES_45.some(x => x.mapId === p.id));
    else if (wdCat === 'npc') pool = pool.filter(p => {
      const m45 = WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode));
      return !!(m45 && m45.npcs && m45.npcs.length);
    });
    if (wdWardFilter) {
      const wObj = WD.WARDS.find(x => x.id === wdWardFilter);
      if (wObj) pool = pool.filter(p => {
        const m45 = WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode));
        if (m45) return m45.ward === wdWardFilter;
        return Math.hypot(p.x - wObj.x, p.y - wObj.y) <= 950;
      });
    }
    if (q) {
      pool = pool.filter(p => {
        const m45 = WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode));
        const extraStr = m45 ? [m45.name, m45.mapName, m45.en, ...(m45.aliases || []), ...(m45.hiddenAliases || []), ...(m45.npcs || []), ...(m45.services || [])].join(' ') : '';
        return norm(searchKey(p) + ' ' + extraStr).includes(q);
      });
    }
    pool.sort((a, b) => Number(!!b.user) - Number(!!a.user) || Number(!!b.wdCode || WD.PLACES_45.some(x => x.mapId === b.id)) - Number(!!a.wdCode || WD.PLACES_45.some(x => x.mapId === a.id)));
    $('count').textContent = '深水城 · ' + pool.length + ' 处' + (pool.length > 120 ? '（显示前120处；输入关键词或选城区缩小范围）' : '');
    $('list').replaceChildren();
    for (const p of pool.slice(0, 120)) {
      const m45 = WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode));
      const lbl = m45 ? m45.name : WD.formatDisambiguatedLabel(p);
      const b = n('button', lbl);
      b.type = 'button';
      b.dataset.placeId = p.id;
      b.dataset.layer = 'waterdeep';
      if (m45) b.append(n('small', (WD.WARDS.find(w => w.id === m45.ward)?.name || '') + ' · ' + m45.desc.slice(0, 28)));
      else if (p.t && p.t !== lbl) b.append(n('small', p.t));
      b.onclick = () => { map.setView(xy(p), 0, { animate: false }); openPoint(p); };
      $('list').append(b);
    }
    // Preserve actual facts list
    $('facts').replaceChildren();
    const unique = new Set();
    for (const p of actual) {
      const key = p.kind + '|' + p.label + '|' + p.area;
      if (unique.has(key)) continue;
      unique.add(key);
      const preferred = actual.find(x => x.label === p.label && x.kind === p.kind && x.k === m.k) ?? p;
      const b = n('button', p.label);
      b.dataset.factKind = p.kind;
      b.append(n('small', p.area));
      b.onclick = () => go(preferred);
      $('facts').append(b);
    }
    if (!actual.length) $('facts').append(n('small', '尚无有据可查的地图定位。'));
  };
  // Rebind input/filter handlers to enhanced Waterdeep search so alias & text-only 45-place search works live!
  $('q').oninput = search;
  $('research').onchange = () => { map.closePopup(); draw(); search(); };
  $('mine').onclick = () => { onlyMine = !onlyMine; $('mine').setAttribute('aria-pressed', String(onlyMine)); search(); };
  const baseLoadWd = load;
  load = function(k) { baseLoadWd(k); search(); };
  if (m?.k === 'waterdeep') search();
})();

/* === WD4 Atlas Interactive Experience Layer === */
;(function(){
  const D4 = globalThis.BG3DesignWD4;
  const WD = globalThis.BG3WaterdeepCore;
  if (!D4 || !document.getElementById('wd4-place-drawer')) return;
  const drawer = $('wd4-place-drawer');
  let favs = new Set();
  try { favs = new Set(JSON.parse(localStorage.getItem('bg3_wd4_atlas_favs') || '[]')); } catch {}
  const saveFavs = () => { try { localStorage.setItem('bg3_wd4_atlas_favs', JSON.stringify([...favs])); } catch {} };

  // Desktop collapsible rail toggle
  const railBtn = $('wd4-rail-toggle');
  if (railBtn) {
    railBtn.onclick = () => {
      const collapsed = document.body.classList.toggle('wd4-rail-collapsed');
      railBtn.setAttribute('aria-pressed', String(!collapsed));
      setTimeout(() => map.invalidateSize({ pan: false }), 200);
    };
  }
  // Mobile 3-state bottom sheet controls
  const setSheet = mode => {
    document.body.classList.remove('wd4-sheet-collapsed', 'wd4-sheet-full');
    if (mode === 'min') document.body.classList.add('wd4-sheet-collapsed');
    else if (mode === 'full') document.body.classList.add('wd4-sheet-full');
    setTimeout(() => map.invalidateSize({ pan: false }), 200);
  };
  if ($('wd4-sheet-min')) $('wd4-sheet-min').onclick = () => setSheet('min');
  if ($('wd4-sheet-half')) $('wd4-sheet-half').onclick = () => setSheet('half');
  if ($('wd4-sheet-full')) $('wd4-sheet-full').onclick = () => setSheet('full');

  // Move WD tools cleanly into left rail top
  const wdTools = $('wd-atlas-tools');
  const rail = document.querySelector('aside.wd4-atlas-rail');
  const chk = document.querySelector('aside.wd4-atlas-rail .check');
  if (wdTools && chk && chk.parentNode && !document.getElementById('wd41-ward-host')) chk.parentNode.insertBefore(wdTools, chk);

  // Add SVG Pin Marker Renderer for Waterdeep key points & owned/custom places
  const origMarker = marker;
  marker = function(p, type = markers) {
    const p45 = p.k === 'waterdeep' && WD ? WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode)) : null;
    if (p.user || p.kind === 'site' || p.kind === 'current' || p45) {
      const iconKey = D4.classifyPlaceIcon(p45 || p);
      const cls = p.kind === 'site' || p.kind === 'current' ? 'wd4-svg-pin pin-home' : p.user ? 'wd4-svg-pin pin-custom' : 'wd4-svg-pin';
      const label = p.kind ? p.label : (p45 ? p45.name : (WD ? WD.formatDisambiguatedLabel(p) : name(p)));
      const icon = L.divIcon({
        className: 'wd4-pin-wrap',
        html: '<span class="' + cls + '">' + (D4.ICONS[iconKey] || D4.ICONS.pinQuest) + '</span>',
        iconSize: [26, 26],
        iconAnchor: [13, 13]
      });
      return L.marker(xy(p), { icon, title: label }).addTo(type).bindTooltip(n('span', label)).on('click', () => p.kind ? openFact(p) : openPoint(p));
    }
    return origMarker(p, type);
  };

  // Replace crowded map popup with sleek On-Demand Right Detail Drawer (Desktop) / Bottom Sheet (Mobile)!
  function closeDrawer() {
    drawer.hidden = true;
    drawer.replaceChildren();
  }
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && !drawer.hidden) closeDrawer(); });

  openPoint = function(p) {
    if (!eligible(p)) return;
    const p45 = p.k === 'waterdeep' && WD ? WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode)) : null;
    const wardObj = p45 && WD ? WD.WARDS.find(w => w.id === p45.ward) : (WD ? WD.WARDS.find(w => w.mapId === p.id) : null);
    const titleText = p45 ? p45.name : (WD ? WD.formatDisambiguatedLabel(p) : name(p));
    const pid = p.id || ('wd-' + (p45?.code || titleText));
    const isHere = Boolean(scene && (scene.includes(titleText) || (p.t && scene.includes(p.t))));

    drawer.replaceChildren();
    const head = n('div', undefined, 'wd4-drawer-head');
    const titleBox = n('div');
    titleBox.append(n('h3', titleText, 'wd4-drawer-title'));
    const subParts = [];
    if (p.t && p.t !== titleText) subParts.push(p.t);
    if (wardObj) subParts.push(wardObj.displayName);
    if (subParts.length) titleBox.append(n('div', subParts.join(' · '), 'wd4-drawer-sub'));
    const closeBtn = n('button', '✕', 'wd4-drawer-close');
    closeBtn.type = 'button';
    closeBtn.title = '关闭详情';
    closeBtn.onclick = closeDrawer;
    head.append(titleBox, closeBtn);
    drawer.append(head);
const scArt5={"A02":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/A02-faerun-free-adventure.webp","A01":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/A01-bg3-campaign.webp","A03":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/A03-adventurer-camp.webp","A04":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/A04-harborside-warehouse.webp","A05":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/A05-corner-apothecary.webp","A06":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/A06-guild-workshop.webp","A07":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/A07-north-ward-townhouse.webp","A08":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/A08-daggerford-riverside-inn.webp","A09":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/A09-amphail-horse-ranch.webp","A10":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/A10-trollskull-manor.webp","A11":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/A11-noble-estate.webp","A12":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/A12-wizard-tower.webp","B01":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B01-waterdeep-panorama.webp","B02":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B02-waterdeep-castle-ward.webp","B03":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B03-waterdeep-sea-ward.webp","B04":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B04-waterdeep-north-ward.webp","B05":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B05-waterdeep-trades-ward.webp","B06":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B06-waterdeep-dock-ward.webp","B07":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B07-waterdeep-south-ward.webp","B08":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B08-waterdeep-field-ward.webp","B09":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B09-waterdeep-city-of-the-dead.webp","B10":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B10-yawning-portal.webp","B11":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B11-trollskull-alley.webp","B12":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B12-blackstaff-tower.webp","B13":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B13-castle-waterdeep.webp","B14":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B14-waterdeep-market.webp","B15":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B15-waterdeep-sewers.webp","B16":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/B16-undermountain-entrance.webp","C01":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/C01-adventurers-guild.webp","C02":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/C02-merchant-guildhall.webp","C03":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/C03-knightly-order-hall.webp","C04":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/C04-secret-society-hideout.webp","C05":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/C05-temple-congregation-hall.webp","C06":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/C06-lord-council-chamber.webp","C07":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/C07-barracks-training-yard.webp","C08":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/C08-castle-armory.webp","C09":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/C09-noble-reception-room.webp","C10":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/C10-overland-trade-caravan.webp","C11":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/C11-maritime-trade-fleet.webp","C12":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/C12-correspondence-journal.webp","D01":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/D01-sword-coast-road.webp","D02":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/D02-faerun-forest.webp","D03":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/D03-mountain-pass.webp","D04":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/D04-river-valley-village.webp","D05":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/D05-northern-glaciers.webp","D06":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/D06-underdark.webp","D07":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/D07-desert-ruins.webp","D08":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/D08-tropical-jungle.webp","D09":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/D09-ocean-voyage.webp","D10":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/D10-ancient-ruins.webp","D11":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/D11-cave-dungeon.webp","D12":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.5.0-cdn.9-assets/art/scenes/D12-faerun-town-street.webp"},scPick5=(function scenePicker(s, wd = false) {
  const matches = [
    [/哈欠门|打呵欠.*门|Yawning Portal/i, 'B10'],
    [/巨魔颅骨庄园|巨魔颅庄园|巨魔颅骨酒馆|Trollskull Manor/i, 'A10'],
    [/巨魔颅.*巷|Trollskull Alley/i, 'B11'],
    [/黑杖塔|黑棒塔/, 'B12'],
    [/深水堡|深水城堡/, 'B13'],
    [/大市场|集市广场/, 'B14'],
    [/下水道/, 'B15'],
    [/地脉迷城|山下迷宫|地下城入口|Undermountain/i, 'B16'],
    [/旧货栈|港口货栈/, 'A04'],
    [/药房|药铺/, 'A05'],
    [/工匠铺|铁匠铺/, 'A06'],
    [/联排宅|联排住宅/, 'A07'],
    [/驿栈|驿站/, 'A08'],
    [/马庄|马场/, 'A09'],
    [/庄园/, 'A11'],
    [/法师塔|巫师塔/, 'A12'],
    [/冒险者?公会|冒险团/, 'C01'],
    [/商会/, 'C02'],
    [/骑士团/, 'C03'],
    [/秘密组织|地下组织|盗贼公会/, 'C04'],
    [/神殿|教团/, 'C05'],
    [/议事厅|领主大厅/, 'C06'],
    [/军营|训练场/, 'C07'],
    [/军械库|武库/, 'C08'],
    [/会客厅/, 'C09'],
    [/商队|商路/, 'C10'],
    [/船队|商船/, 'C11'],
    [/营地|宿营/, 'A03'],
    [/螺壳舰|鹦鹉螺舰/, 'A01'],
    [/幽暗地域/, 'D06'],
    [/冰川|雪原|冰风谷/, 'D05'],
    [/荒漠|沙漠/, 'D07'],
    [/丛林|楚尔特/, 'D08'],
    [/航行|海上|甲板|海域/, 'D09'],
    [/遗迹|废墟/, 'D10'],
    [/洞穴|地牢|洞窟/, 'D11'],
    [/海岸|沿海|海崖/, 'D01'],
    [/森林|树林|林地/, 'D02'],
    [/山脉|山道|隘口|山地/, 'D03'],
    [/河谷|村庄|乡村|农场/, 'D04']
  ];
  for (const [re, id] of matches) if (re.test(s)) return id;
  if (wd || s.includes('深水城')) {
    for (const [i, re] of [/城堡区/, /海港区|海区|海滨区/, /北区/, /贸易区|商业区/, /码头区/, /南区/, /野地区|野外区|田野区/, /死者之城|亡者之城/].entries()) {
      if (re.test(s)) return 'B0' + (i + 2);
    }
    return 'B01';
  }
  if (/街道|城镇|市集|小镇/.test(s)) return 'D12';
});
const landscape=scArt5[scPick5(titleText+' '+(wardObj?.displayName||''),!!wardObj||!!p45||p.k==='waterdeep')];if(landscape){const pic=n('img');pic.alt=titleText;pic.style.cssText='display:block;width:100%;height:clamp(72px,13vh,140px);object-fit:cover;border-radius:6px;margin:6px 0';pic.onerror=()=>pic.remove();pic.src=landscape;drawer.append(pic)}

    const badges = n('div', undefined, 'wd4-drawer-badge-row');
    if (wardObj) badges.append(n('span', wardObj.name, 'wd4-badge'));
    if (p45?.requiresBoat) badges.append(n('span', '需乘渡船或飞行', 'wd4-badge'));
    if (isHere) badges.append(n('span', '你当前在此', 'wd4-badge'));
    if (p.user) badges.append(n('span', '个人标记', 'wd4-badge'));
    if (badges.childNodes.length) drawer.append(badges);

    if (p45) {
      drawer.append(n('p', p45.desc, 'wd4-drawer-desc'));
      if (p45.services?.length) {
        const sRow = n('div', undefined, 'wd4-drawer-meta');
        sRow.innerHTML = '<strong>可办事项：</strong>' + p45.services.join(' · ');
        drawer.append(sRow);
      }
      if (p45.npcs?.length) {
        const nRow = n('div', undefined, 'wd4-drawer-meta');
        nRow.innerHTML = '<strong>常见熟人：</strong>' + p45.npcs.join('、');
        drawer.append(nRow);
      }
    } else if (wardObj) {
      drawer.append(n('p', wardObj.summary, 'wd4-drawer-desc'));
    } else {
      drawer.append(n('p', p.user ? '你在旅途中记下的私人地点。' : '费伦图册收录的地标，可前往实地探访或向附近居民打听。', 'wd4-drawer-desc'));
    }

    const hiddenSet = new Set(p45?.hiddenAliases || []);
    const pubAlt = [...(p45?.aliases || []), ...(p.a || [])].filter(x => x && x !== titleText && x !== p.t && !hiddenSet.has(x));
    if (pubAlt.length) {
      const aRow = n('div', undefined, 'wd4-drawer-meta');
      aRow.innerHTML = '<strong>常用称呼：</strong>' + [...new Set(pubAlt)].slice(0, 4).join(' / ');
      drawer.append(aRow);
    }
    if (WD?.DISAMBIGUATION?.sharedCoords?.[p.id]) {
      const cRow = n('div', undefined, 'wd4-drawer-meta');
      cRow.innerHTML = '<strong>同址提示：</strong>' + WD.DISAMBIGUATION.sharedCoords[p.id].join('；');
      drawer.append(cRow);
    }

    const actions = n('div', undefined, 'wd4-drawer-actions');
    const primaryBtn = n('button', isHere ? '就地互动' : '前往此处', 'is-primary');
    primaryBtn.type = 'button';
    primaryBtn.onclick = () => {
      target = titleText;
      $('draft').value = isHere
        ? '我在' + titleText + '环顾四周，看看眼下有什么可以打理或交谈的。'
        : '我打算前往' + titleText + '。请结合当前位置与合理方式安排行程。';
      controls();
      status(isHere ? '已为你备好「' + titleText + '」互动话语。' : '已为你备好前往「' + titleText + '」的行程草稿。');
    };
    const askBtn = n('button', '打听见闻');
    askBtn.type = 'button';
    askBtn.onclick = () => {
      target = titleText;
      $('draft').value = '我想向附近的人打听一下关于' + titleText + '的消息与路线。';
      controls();
      status('已备好打听「' + titleText + '」的话语。');
    };
    const favBtn = n('button', favs.has(pid) ? '已收藏' : '收藏');
    favBtn.type = 'button';
    favBtn.onclick = () => {
      if (favs.has(pid)) favs.delete(pid); else favs.add(pid);
      saveFavs();
      favBtn.textContent = favs.has(pid) ? '已收藏' : '收藏';
      status(favs.has(pid) ? '已收藏「' + titleText + '」。' : '已取消收藏「' + titleText + '」。');
    };
    const routeBtn = n('button', '加入行程');
    routeBtn.type = 'button';
    routeBtn.disabled = !writable || waiting;
    routeBtn.onclick = () => mutate(s => {
      const a = s.plans[p.k] ?? (s.plans[p.k] = []);
      if (a.length >= 200) throw Error('单张地图最多规划 200 站');
      a.push({ k: p.k, id: pid, x: p.x, y: p.y, t: titleText.slice(0, 120) });
    });
    const dispatchHereBtn = n('button', '派人到此');
    dispatchHereBtn.type = 'button';
    dispatchHereBtn.dataset.atlasAction = 'legion-dispatch';
    dispatchHereBtn.title = '派出部队或守卫前往此地，不移动主角位置';
    dispatchHereBtn.onclick = () => {
      parent.postMessage({ bg3atlas: true, nonce, type: 'legion-dispatch', target: titleText, mapKey: p.k, nodeId: pid }, '*');
      status('已打开「' + titleText + '」派兵界面（主角仍在原地）。');
    };
    actions.append(primaryBtn, dispatchHereBtn, askBtn, favBtn, routeBtn);
    const lgData = window.__bg3LegionAtlas || { orders: [], garrisons: [] };
    const lgOrders = Array.isArray(lgData) ? lgData : (lgData.orders || []);
    const lgGarrisons = Array.isArray(lgData.garrisons) ? lgData.garrisons : [];
    const relOrders = lgOrders.filter(o =>
      (o.dest && (o.dest.name === titleText || o.dest.name?.includes(titleText) || titleText.includes(o.dest.name || ''))) ||
      (o.lastKnown && (o.lastKnown.name === titleText || titleText.includes(o.lastKnown.name || ''))) ||
      (o.origin && o.origin.name === titleText)
    );
    const relGarr = lgGarrisons.filter(g => g.location && (g.location.includes(titleText) || titleText.includes(g.location) || g.siteName === titleText));
    const relPerms = (window.__bg3FactionPerms || []).filter(pr => pr.place && (pr.place === titleText || pr.place.includes(titleText) || titleText.includes(pr.place)));
    if (relPerms.length) {
      const pmBox = n('div', undefined, 'wd4-drawer-meta');
      pmBox.innerHTML = '<strong>相关许可与约定：</strong>' + relPerms.map(pr => {
        const segs = [];
        if (pr.allow) segs.push('准' + pr.allow);
        if (pr.deny) segs.push('禁' + pr.deny);
        if (pr.until) segs.push(pr.until);
        return pr.party + (pr.authorityScope ? '（' + pr.authorityScope + '）' : '') + '：' + (segs.join(' · ') || pr.relation || '已有约定');
      }).join('；');
      drawer.append(pmBox);
      const pmBtn = n('button', '查看往来');
      pmBtn.type = 'button';
      pmBtn.dataset.atlasAction = 'dealings-inspect';
      pmBtn.onclick = () => parent.postMessage({ bg3atlas: true, nonce, type: 'dealings-inspect', target: titleText }, '*');
      actions.append(pmBtn);
    }
    if (relOrders.length) {
      const lgBox = n('div', undefined, 'wd4-drawer-meta');
      lgBox.innerHTML = '<strong>相关军情：</strong>' + relOrders.map(o => (o.campaign ? '[' + o.campaign + ']' : '') + o.title + '（' + (o.commsBlocked ? '上次来报在' + (o.lastKnown?.name || '途中') : o.statusLabel) + ' · ' + o.unitSummary + '）').join('；');
      drawer.append(lgBox);
      const inspectBtn = n('button', '相关军情');
      inspectBtn.type = 'button';
      inspectBtn.dataset.atlasAction = 'legion-inspect';
      inspectBtn.onclick = () => parent.postMessage({ bg3atlas: true, nonce, type: 'legion-inspect', orderId: relOrders[0].id }, '*');
      actions.append(inspectBtn);
    }
    if (relGarr.length) {
      const gBox = n('div', undefined, 'wd4-drawer-meta');
      gBox.innerHTML = '<strong>本地驻军：</strong>' + relGarr.map(g => g.siteName + '·' + g.postName + '（' + g.count + '人当班）').join('；');
      drawer.append(gBox);
    }
    const relAllies = relOrders.flatMap(o => o.allies || []);
    if (relAllies.length) {
      const aBox = n('div', undefined, 'wd4-drawer-meta');
      aBox.innerHTML = '<strong>相关势力：</strong>' + relAllies.map(a => a.faction).join('、');
      drawer.append(aBox);
    }
    const sub = maps.find(a => a.k !== p.k && (a.n === p.c || a.n === titleText));
    if (sub) {
      const enterBtn = n('button', '进入详图', 'is-primary');
      enterBtn.type = 'button';
      enterBtn.onclick = () => { closeDrawer(); load(sub.k); };
      actions.append(enterBtn);
    }
    if (p.user) {
      const delBtn = n('button', '删除标记');
      delBtn.type = 'button';
      delBtn.disabled = !writable || waiting;
      delBtn.onclick = () => { mutate(s => { s.custom = s.custom.filter(x => x.id !== p.id); }); closeDrawer(); };
      actions.append(delBtn);
    }
    drawer.append(actions);
    drawer.hidden = false;
  };
})();

/* === WD4.1 Progressive Disclosure Dock & Fantasy Location Dossier === */
;(function(){
  const D41 = globalThis.BG3DesignWD41;
  const WD = globalThis.BG3WaterdeepCore;
  if (!D41 || !document.getElementById('wd41-pane-places')) return;

  // Progressive disclosure pane switching (click active dock icon again on desktop to collapse rail!)
  let activePane = 'places';
  const paneIds = ['places', 'filter', 'route', 'mine'];
  function setPane(id, toggleCollapse = false) {
    if (toggleCollapse && window.innerWidth > 780 && activePane === id && !document.body.classList.contains('wd4-rail-collapsed')) {
      document.body.classList.add('wd4-rail-collapsed');
      document.querySelectorAll('[data-wd41-pane]').forEach(b => b.setAttribute('aria-pressed', 'false'));
      setTimeout(() => map.invalidateSize({ pan: false }), 180);
      return;
    }
    document.body.classList.remove('wd4-rail-collapsed');
    activePane = id;
    for (const k of paneIds) {
      const p = $('wd41-pane-' + k);
      if (p) p.hidden = k !== id;
    }
    document.querySelectorAll('[data-wd41-pane]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.wd41Pane === id)));
    setTimeout(() => map.invalidateSize({ pan: false }), 180);
  }
  document.querySelectorAll('nav.wd41-atlas-dock [data-wd41-pane]').forEach(b => {
    b.onclick = () => setPane(b.dataset.wd41Pane, true);
  });
  document.querySelectorAll('.wd41-mobile-tabs [data-wd41-pane]').forEach(b => {
    b.onclick = () => {
      document.body.classList.remove('wd4-sheet-collapsed');
      setPane(b.dataset.wd41Pane, false);
    };
  });

  // Split WD3's wd-atlas-tools cleanly into Progressive Panes (Ward buttons -> places pane, Category chips -> filter pane!)
  const wdTools = $('wd-atlas-tools');
  if (wdTools) {
    const chips = wdTools.querySelector('.wd-chip-row');
    const wards = wdTools.querySelector('.wd-ward-grid');
    if (wards && $('wd41-ward-host')) $('wd41-ward-host').append(wards);
    if (chips && $('wd41-cat-host')) $('wd41-cat-host').append(chips);
    wdTools.remove();
  }
  // Ensure typing in #q automatically opens 'places' pane to show matches
  $('q').addEventListener('input', () => { if (activePane !== 'places') setPane('places', false); });

  // Upgrade Right Location Dossier header with bold category SVG emblem medallion
  const baseOpenPoint41 = openPoint;
  openPoint = function(p) {
    baseOpenPoint41(p);
    const drawer = $('wd4-place-drawer');
    if (!drawer || drawer.hidden) return;
    const head = drawer.querySelector('.wd4-drawer-head');
    if (head && !head.querySelector('.wd41-place-emblem')) {
      const p45 = p.k === 'waterdeep' && WD ? WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode)) : null;
      const icoKey = D41.classifyPlaceIcon(p45 || p);
      const emb = n('div', undefined, 'wd41-place-emblem');
      emb.innerHTML = D41.ICONS[icoKey] || D41.ICONS.pinQuest;
      head.prepend(emb);
    }
  };
})();


/* P6-A Neverwinter Atlas: append to the live WD4.1 viewer. Existing maps, route store and host protocol are reused. */
;(function(){
 const rows=core.NW_RECORDS;if(!Array.isArray(rows)||!rows.length)return;
 const byId=new Map(rows.map(r=>[r.id,r]));
 const cityRows=rows.filter(x=>x.city);
 const regionRows=rows.filter(x=>!x.city);
 const cityMap='neverwinter';
 const stateFav=()=>Array.isArray(db.favorites)?db.favorites:[];
 const hereCity=()=>core.nwCityContext(sceneRegion)||core.nwCityContext(scene);
 const getRow=p=>!p.user?byId.get(p.id):null;
 const baseSearch=search,baseOpen=openPoint,baseLoad=load,baseMarker=marker,baseSearchKey=searchKey;
 let view='local',selectedCat='',selectedDistrict='',history=[],selectedId=null;
 const allowedRow=r=>r&&!r.secret||r&&nwDiscoveredIds.includes(r.id);
 const safeDetails=r=>allowedRow(r)?r?.details:null;
 const label=p=>{
  const r=getRow(p);
  if(!r)return name(p);
  const alias=safeDetails(r)?.title||r.c;
  return r.placeKey==='NW14'?alias+(r.key==='NW14'?'（东北图点）':'（西南图点）'):alias;
 };
 const fullLabel=p=>p.k===cityMap?'无冬城·'+label(p):label(p);
 const regionName=p=>maps.find(x=>x.k===p.k)?.n||p.k;
 const stateWord=r=>{
  const status=safeDetails(r)?.status;
  if(['open','operating','正常营业'].includes(status))return '正常营业';
  if(['active','开放','在用'].includes(status))return '现存地标';
  if(['historical','history','archive','ruin','历史遗址','历史','遗址'].includes(status))return '历史遗址';
  if(['restricted','closed','sealed','封闭','受限','封存'].includes(status))return '通行受限';
  if(['disputed','uncertain','高争议','争议'].includes(status))return '史况不明';
  if(['present','existing','landmark','现存','地标'].includes(status))return '现存地标';
  if(r?.secret)return '已发现';
  return '现况待查';
 };
 // These shortcuts are geographic parts of the existing map, not asserted political boundaries.
 const quick=[['港湾',315,640],['北岸',655,299],['南岸',379,667],['东部',1118,781]];
 const host=$('wd41-ward-host'),catHost=$('wd41-cat-host');
 const pane=n('section',undefined,'nw-atlas-panel');pane.id='nw-atlas-panel';pane.hidden=true;
 pane.append(n('h3','无冬城','nw-title'));
 const links=n('div',undefined,'nw-chip-grid');
 let mapNav=n('div',undefined,'nw-chip-grid nw-nav');
 const btn=(box,t,fn,cls='nw-chip')=>{const b=n('button',t,cls);b.type='button';b.onclick=fn;box.append(b);return b;};
 let back=btn(mapNav,'返回上图',()=>{
  const h=history.pop();if(!h)return;
  load(h.k);map.setView(h.center,h.zoom,{animate:false});$('q').value=h.q;view=h.view;selectedCat=h.selectedCat;selectedDistrict=h.selectedDistrict||'';search();
 });back.id='nw-nav-back';back.hidden=true;
 function jump(k,dest){
  if(!m)return;
  if(m.k!==k){history.push({k:m.k,center:map.getCenter(),zoom:map.getZoom(),q:$('q').value,view,selectedCat});if(history.length>12)history.shift();}
  closeDetails();$('q').value='';selectedCat='';selectedDistrict='';view='local';
  load(k);
  if(dest){map.setView(xy(dest),k===cityMap?-0.5:-1,{animate:false});}
  search();
 }
 function crossCity(k){const dest=regionRows.find(r=>r.k===k&&r.key==='NR-neverwinter');jump(k,dest);}
 btn(mapNav,'剑湾地图',()=>crossCity('sword-coast'));
 btn(mapNav,'费伦地图',()=>crossCity('faerun'));
 pane.append(mapNav);
 const modeRow=n('div',undefined,'nw-chip-grid');
 const modeBtns=[['local','城内地点'],['region','周边地标'],['mine','收藏与自建']].map(([k,t])=>{
  const b=btn(modeRow,t,()=>{view=k;selectedCat='';selectedDistrict='';onlyMine=false;$('mine').setAttribute('aria-pressed','false');$('q').value='';search();});b.dataset.nwView=k;return b;
 });pane.append(modeRow);
 const locTitle=n('small','图面定位（非行政边界）','nw-loc-label');
 pane.append(locTitle,links);
 const districtGroup=r=>{const d=safeDetails(r)?.districtName||'';return d.startsWith('无冬河')?'无冬河':d;};
 const districtGroups=new Map();for(const r of cityRows){const d=districtGroup(r);if(!d||!allowedRow(r))continue;const a=districtGroups.get(d)||[];a.push(r);districtGroups.set(d,a);}
 if(districtGroups.size)locTitle.textContent='城区定位';
 const quickRows=districtGroups.size?[...districtGroups.entries()].map(([district,a])=>{const q=a[0];return [district,q.x,q.y]}):quick;
 for(const [label,x,y]of quickRows){const b=btn(links,label,()=>{map.setView([-y,x],0,{animate:false});if(districtGroups.size){selectedDistrict=selectedDistrict===label?'':label;view='local';selectedCat='';q.value='';search();}});b.dataset.nwDistrict=label;}
 const cats=n('section',undefined,'nw-atlas-categories');cats.id='nw-atlas-categories';cats.hidden=true;
 cats.append(n('h3','无冬城 · 场所分类','nw-title'));
 const catRows=n('div',undefined,'nw-chip-grid');cats.append(catRows);
 host?.append(pane);catHost?.append(cats);
 // A back action remains visible on regional maps. Doesn't change actual character location.
 const returnHost=n('div',undefined,'nw-return-host');returnHost.hidden=true;host?.prepend(returnHost);
 const regionalBack=btn(returnHost,'返回上图',()=>{if(history.length)back.click();else jump(cityMap);});regionalBack.id='nw-regional-back';
 function refreshChips(){
  pane.hidden=m?.k!==cityMap;cats.hidden=pane.hidden;
  for(const e of document.querySelectorAll('#wd41-ward-host .wd-ward-grid,#wd41-cat-host .wd-chip-row')){e.hidden=m?.k!=='waterdeep';e.style.display=m?.k==='waterdeep'?'':'none';}
  returnHost.hidden=m?.k===cityMap||history.length===0;
  back.hidden=history.length===0;
  for(const b of modeBtns)b.classList.toggle('is-active',b.dataset.nwView===view);
  locTitle.hidden=links.hidden=view!=='local';for(const b of links.querySelectorAll('[data-nw-district]'))b.classList.toggle('is-active',b.dataset.nwDistrict===selectedDistrict);
  catRows.replaceChildren();const values=[...new Set((view==='region'?regionRows:cityRows).filter(allowedRow).map(r=>r.category))];
  for(const c of ['全部',...values]){
   const b=btn(catRows,c,()=>{selectedCat=c==='全部'?'':c;search();});
   b.classList.toggle('is-active',(selectedCat||'全部')===c);
  }
 }
 // Add aliases only to the search path for eligible rows. Raw identifiers/GM keys never appear in UI labels.
 searchKey=function(p){
  const r=getRow(p);if(!r||!allowedRow(r))return baseSearchKey(p);
  return norm([baseSearchKey(p),r.c,r.t,...r.aliases,safeDetails(r)?.title,...(safeDetails(r)?.aliases||[]),r.city?'无冬城':'',r.category].filter(Boolean).join(' '));
 };
 function matches(p,q){
  if(!q)return true;
  const sk=searchKey(p);
  if(sk.includes(q))return true;
  // spaces/hyphens/Chinese punctuation don't prevent matching an established alias.
  const flat=x=>x.replace(/[\s·・'’\-_/／（）():：]/gu,'');
  return !!flat(q)&&flat(sk).includes(flat(q));
 }
 function refreshFacts(){
  $('facts').replaceChildren();const seen=new Set();
  for(const p of actual){if(!eligible(p))continue;const k=p.kind+'|'+p.label+'|'+p.area;if(seen.has(k))continue;seen.add(k);
   const pref=actual.find(x=>x.k===m.k&&x.kind===p.kind&&x.label===p.label&&eligible(x))||p;
   const b=n('button',p.label);b.dataset.factKind=p.kind;b.append(n('small',p.area));b.onclick=()=>go(pref);$('facts').append(b);
  }
  if(!seen.size)$('facts').append(n('small','尚无有据可查的地图定位。'));
 }
 search=function(){
  if(!m)return;
  refreshChips();
  // All other map search stays native. An explicitly searched Neverwinter alias still works outside the city.
  if(m.k!==cityMap){baseSearch();return;}
  const q=norm($('q').value.trim());
  let pool=all().filter(p=>eligible(p));
  if(view==='mine'||onlyMine)pool=pool.filter(p=>(p.k===cityMap||byId.has(p.id))&&(p.user||stateFav().includes(p.id)));
  else if(view==='region')pool=pool.filter(p=>!p.user&&getRow(p)&&!getRow(p).city);
  else if(q)pool=pool.filter(p=>p.k===cityMap||getRow(p));
  else pool=pool.filter(p=>p.k===cityMap);
  if(selectedCat)pool=pool.filter(p=>getRow(p)?.category===selectedCat);if(selectedDistrict&&!q)pool=pool.filter(p=>districtGroup(getRow(p))===selectedDistrict);
  pool=pool.filter(p=>matches(p,q)).sort((a,b)=>Number(!!b.user)-Number(!!a.user)||Number(b.k===cityMap)-Number(a.k===cityMap));
  $('list').replaceChildren();$('count').textContent='无冬城 · '+pool.length+' 处';
  for(const p of pool.slice(0,120)){
   const r=getRow(p),b=n('button',label(p));
   b.type='button';b.dataset.placeId=p.id;b.dataset.layer=p.k;
   b.append(n('small',[p.k===cityMap?(p.t&&p.t!==label(p)?p.t:''):regionName(p),p.user?'玩家自建':(r&&stateWord(r)==='现况待查'?'现况待查':safeDetails(r)?.districtName||r?.category),stateFav().includes(p.id)?'★':''].filter(Boolean).join(' · ')));
   b.onclick=()=>{if(p.k!==m.k)jump(p.k,p);else map.setView(xy(p),0,{animate:false});openPoint(p);};$('list').append(b);
  }
  refreshFacts();
  if(selectedId){const selected=all().find(p=>p.id===selectedId);if(!selected||!eligible(selected))closeDetails();else{const b=$('wd4-place-drawer')?.querySelector('[data-nw-favorite]');if(b){b.textContent=stateFav().includes(selectedId)?'已收藏':'收藏';b.disabled=!writable||waiting;}}}
 };
 // Stable geographic IDs for all controls. Don't project any simulated location into state.
 const drawer=$('wd4-place-drawer');
 function closeDetails(){if(drawer){drawer.hidden=true;drawer.replaceChildren();}map.closePopup();selectedId=null;}
 function draft(p,ask){
  const t=fullLabel(p);target=t;
  $('draft').value=ask?'我想先向人打听'+t+'的现况与可行路线，不立即移动、订票或花钱。':actual.some(x=>x.kind==='current'&&x.id===p.id&&x.k===p.k)?'我在'+t+'环顾四周，了解眼下可交谈或办理的事情。':'我计划前往'+t+'。请按实际当前位置确认路线、通行条件、交通、费用与时间；未经确认不移动、不扣费、不结算。';
  controls();status('已备好行动草稿，尚未启程。');
  const tab=document.querySelector(innerWidth<=780?'.wd41-mobile-tabs [data-wd41-pane="route"]':'nav.wd41-atlas-dock [data-wd41-pane="route"]');
  if(tab?.getAttribute('aria-pressed')!=='true')tab?.click();if(innerWidth<=780)closeDetails();
 }
 function districtLinks(p,r,actions){
  if(r?.key==='NR-neverwinter')btn(actions,'进入无冬城详图',()=>jump(cityMap),'is-primary');
  else if(!r?.city&&r){
   const sub=maps.find(x=>x.k!==p.k&&(x.n===p.c||x.n===r.c));if(sub)btn(actions,'进入详图',()=>jump(sub.k),'is-primary');
   for(const alt of regionRows.filter(x=>x.placeKey===r.placeKey&&x.k!==r.k&&!x.secret))btn(actions,'在'+regionName(alt)+'查看',()=>{jump(alt.k,alt);const p2=pts.find(x=>x.id===alt.id);if(p2)openPoint(p2);});
  }
 }
 openPoint=function(p){
  if(!eligible(p))return;
  const r=getRow(p);if(!r&&p.k!==cityMap){selectedId=null;return baseOpen(p);}
  if(!drawer)return baseOpen(p);
  selectedId=p.id;drawer.replaceChildren();
  const h=n('div',undefined,'wd4-drawer-head'),title=n('div');
  title.append(n('h3',label(p),'wd4-drawer-title'));
  title.append(n('div',p.k===cityMap?'无冬城'+(r?.t?' · '+r.t:''):regionName(p)+(r?.t?' · '+r.t:''),'wd4-drawer-sub'));
  const cls=btn(h,'✕',closeDetails,'wd4-drawer-close');cls.title='关闭详情';h.prepend(title);drawer.append(h);
  const badges=n('div',undefined,'wd4-drawer-badge-row');
  if(r){
   badges.append(n('span',safeDetails(r)?.districtName||r.category,'wd4-badge'),n('span',stateWord(r),'wd4-badge'));
  }else if(p.user)badges.append(n('span','个人标记','wd4-badge'));
  const cur=actual.some(x=>x.kind==='current'&&x.id===p.id&&x.k===p.k);
  if(cur)badges.append(n('span','你当前在此','wd4-badge'));
  drawer.append(badges);
  const d=safeDetails(r);
  if(d?.summary)drawer.append(n('p',d.summary,'wd4-drawer-desc'));
  else if(p.user)drawer.append(n('p','你在旅途中记下的私人地点。','wd4-drawer-desc'));
  else drawer.append(n('p',r?.placeKey==='NW14'?'同一墓园在原图中有两处标记；实际通行以现场为准。':'图志收录的地名，可打听眼下情况。图面记录不表示已探访或仍正常营业。','wd4-drawer-desc'));
  // Historical art may be used only as generic mood, never as a reconstruction of a particular Neverwinter landmark.
  const art = r?.category==='河谷与林地'?'D02-faerun-forest.webp':r?.category==='近郊与海岸'?'D01-sword-coast-road.webp':r?.city&&r.category==='港口与食宿'?'A04-harborside-warehouse.webp':r?.city&&r.category==='商铺与谋生'?'D12-faerun-town-street.webp':'';
  if(art){
   const fig=n('figure',undefined,'nw-mood');const pic=n('img');pic.alt='环境示意';pic.src='../art/scenes/'+art;pic.onerror=()=>fig.remove();fig.append(pic,n('figcaption','环境示意'));drawer.append(fig);
  }
  if(r){const alt=[...new Set([...r.aliases,...(d?.aliases||[])])].filter(x=>x!==r.t&&x!==label(p));if(alt.length)drawer.append(n('div','别名：'+alt.join(' / '),'wd4-drawer-meta'));}
  const actions=n('div',undefined,'wd4-drawer-actions');
  btn(actions,cur?'就地互动':'前往草稿',()=>draft(p,false),'is-primary').disabled=!writable||waiting;
  btn(actions,'打听见闻',()=>draft(p,true)).disabled=!writable||waiting;
  const fv=btn(actions,stateFav().includes(p.id)?'已收藏':'收藏',()=>mutate(s=>{const a=s.favorites??(s.favorites=[]),i=a.indexOf(p.id);if(i>=0)a.splice(i,1);else{if(a.length>=500)throw Error('收藏已满，请先整理。');a.push(p.id);}}));fv.dataset.nwFavorite='true';fv.disabled=!writable||waiting;
  btn(actions,'加入行程',()=>mutate(s=>{const a=s.plans[p.k]??(s.plans[p.k]=[]);if(a.length>=200)throw Error('单张地图最多规划 200 站');a.push({k:p.k,id:p.id,x:p.x,y:p.y,t:fullLabel(p).slice(0,120)});})).disabled=!writable||waiting;
  districtLinks(p,r,actions);
  // Reuse existing map operations. Destination name is city-qualified so generic "码头" cannot misidentify Waterdeep.
  const dispatch=btn(actions,'派人到此',()=>post('legion-dispatch',{target:fullLabel(p),mapKey:p.k,nodeId:p.id}));dispatch.disabled=!writable||waiting;dispatch.dataset.atlasAction='legion-dispatch';
  const scopedNames=[fullLabel(p),r?.city?'无冬城·'+r.c:label(p)];
  const perms=(window.__bg3FactionPerms||[]).filter(x=>x.place&&scopedNames.includes(x.place));
  if(perms.length){
   drawer.append(n('div','已有约定：'+perms.map(x=>[x.party,x.allow||x.deny||x.relation,x.until].filter(Boolean).join(' · ')).join('；'),'wd4-drawer-meta'));
   const b=btn(actions,'查看往来',()=>post('dealings-inspect',{target:fullLabel(p)}));b.dataset.atlasAction='dealings-inspect';
  }
  const orders=(window.__bg3LegionAtlas?.orders||[]).filter(o=>[o.dest,o.lastKnown,o.origin].some(x=>x&&(x.id===p.id||scopedNames.includes(x.name))));
  if(orders.length){drawer.append(n('div','相关军情：'+orders.map(o=>o.title+' · '+(o.statusLabel||o.lastKnown?.name||'待确认')).join('；'),'wd4-drawer-meta'));btn(actions,'相关军情',()=>post('legion-inspect',{orderId:orders[0].id}));}
  if(p.user)btn(actions,'删除标记',()=>{mutate(s=>{s.custom=s.custom.filter(x=>x.id!==p.id);if(s.favorites)s.favorites=s.favorites.filter(x=>x!==p.id);});closeDetails();}).disabled=!writable||waiting;
  drawer.append(actions);drawer.hidden=false;
 };
 marker=function(p,type=markers){const r=getRow(p);if(!r||p.user||p.kind)return baseMarker(p,type);
  const color=r.secret?'#c2a7e7':'#e9b86e';
  return L.circleMarker(xy(p),{radius:5,color:'#17171a',weight:1.8,fillColor:color,fillOpacity:.93}).addTo(type).bindTooltip(n('span',label(p))).on('click',()=>openPoint(p));
 };
 load=function(k){closeDetails();selectedCat='';selectedDistrict='';view='local';return baseLoad(k);};
 // At full city scale show the pins deliberately, independent of the other large maps' density threshold.
 const oldDraw=draw;draw=function(){oldDraw();if(m?.k!==cityMap||!showPins)return;let b=map.getBounds();for(const p of all())if(p.k===cityMap&&!p.user&&eligible(p)&&b.contains(xy(p))&&map.getZoom()<=-1.6&&!aliases.has(p.id))marker(p);};
 // Preserve old WD filters. The search input and favorite toggle need to re-read the current wrapper.
 $('q').addEventListener('input',()=>search());
 $('research').addEventListener('change',()=>{if(selectedId&&!eligible(all().find(p=>p.id===selectedId)||{}))closeDetails();draw();search();});
 $('mine').addEventListener('click',()=>{if(m?.k===cityMap){view=onlyMine?'mine':'local';selectedCat='';selectedDistrict='';search();}});
 // Stable aliases are also considered by map marker rendering; no need to insert points or mutate official geometry.
 for(const r of rows)if(!r.secret)aliases.set(r.id,[...new Set([...(aliases.get(r.id)||[]),r.c,r.t,...r.aliases])]);
 // The base map's load event might run before this script in offline mode.
 if(m)search();
})();
