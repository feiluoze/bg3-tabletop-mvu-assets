/* P9 layered interactive exploration maps — Omu, Fane, Tomb L1-L6, Typhoon Palace.
 * Schematic layouts based strictly on known adjacency; unvisited nodes stay veiled; zero spoilers!
 */
;(function(root){'use strict';
const arr=x=>Array.isArray(x)?x:[],str=x=>typeof x==='string'?x:'';
const regions=id=>id.startsWith('p9.toa.ch3.')?'omu':id.startsWith('p9.toa.ch4.')?'fane':id.match(/^p9\.toa\.ch5\.l([1-6])-/)?.[1]||(id.startsWith('p9.omgar.')?'omgar':'');
const title=g=>({
  omu:'奥姆废城',
  fane:'夜蛇神殿',
  omgar:'台风宫（独立）',
  '1':'陵墓 · 一层腐朽大厅',
  '2':'陵墓 · 二层欺诈地城',
  '3':'陵墓 · 三层倒影地库',
  '4':'陵墓 · 四层恐惧之室',
  '5':'陵墓 · 五层憎恨齿轮',
  '6':'陵墓 · 六层死神摇篮'
})[g]||'已到访场所';
const subtitle=g=>({
  omu:'沉陷丛林谷地 · 九座神龛与北壁墓门',
  fane:'地下蛇人圣殿 · 多路径潜入与交涉',
  omgar:'奥姆加岬海岸遗宫 · 不受死亡诅咒影响',
  '5':'旋转三巨轮将动态改变可通廊道'
})[g]||'分层示意图 · 已知通路与已到访房间';

// Relative SVG coordinates (0..860 x 0..500) — schematic layouts reflecting logical adjacency, never claimed as official floorplans.
const LAYOUT={
  'p9.toa.ch3.entry':[430,420],
  'p9.toa.ch3.shrine-ijin':[175,260],
  'p9.toa.ch3.shrine-kubazan':[265,165],
  'p9.toa.ch3.shrine-moa':[430,130],
  'p9.toa.ch3.shrine-nangnang':[595,165],
  'p9.toa.ch3.shrine-obolaka':[685,260],
  'p9.toa.ch3.shrine-papazotl':[615,355],
  'p9.toa.ch3.shrine-shagambi':[485,310],
  'p9.toa.ch3.shrine-unkh':[335,345],
  'p9.toa.ch3.shrine-wongo':[215,365],
  'p9.toa.ch3.tomb-gate':[430,58],
  'p9.toa.ch4.fane-01':[130,255],
  'p9.toa.ch4.fane-02':[275,255],
  'p9.toa.ch4.fane-05':[420,130],
  'p9.toa.ch4.fane-08':[420,375],
  'p9.toa.ch4.fane-11':[640,255],
  'p9.toa.ch5.l1-01':[240,250],
  'p9.toa.ch5.l1-sk1':[600,250],
  'p9.toa.ch5.l2-01':[200,250],
  'p9.toa.ch5.l2-papazotl-hall':[430,165],
  'p9.toa.ch5.l2-sk2':[650,250],
  'p9.toa.ch5.l3-01':[220,250],
  'p9.toa.ch5.l3-kubazan':[410,120],
  'p9.toa.ch5.l3-shagambi':[410,250],
  'p9.toa.ch5.l3-ijin':[410,380],
  'p9.toa.ch5.l3-mirror':[600,190],
  'p9.toa.ch5.l3-sk3':[640,340],
  'p9.toa.ch5.l4-01':[185,250],
  'p9.toa.ch5.l4-maze':[375,140],
  'p9.toa.ch5.l4-unkh':[375,360],
  'p9.toa.ch5.l4-throne':[570,220],
  'p9.toa.ch5.l4-sk4':[670,350],
  'p9.toa.ch5.l5-01':[210,250],
  'p9.toa.ch5.l5-control':[430,115],
  'p9.toa.ch5.l5-chain':[430,250],
  'p9.toa.ch5.l5-sphere':[430,385],
  'p9.toa.ch5.l5-sk5':[650,250],
  'p9.toa.ch5.l6-01':[200,250],
  'p9.toa.ch5.l6-nursery':[450,250],
  'p9.toa.ch5.l6-acererak':[685,250],
  'p9.omgar.start':[180,250],
  'p9.omgar.halls':[430,250],
  'p9.omgar.throne':[680,250]
};
const GROUP_ORDER=['omu','fane','1','2','3','4','5','6','omgar'];
const data=()=>arr(root.BG3P9CampaignMapData);
function pinKey(moduleId,group){return 'bg3-p9-custom-pins:'+moduleId+':'+group;}
function readPins(moduleId,group){try{const raw=root.localStorage?.getItem(pinKey(moduleId,group));const arrVal=JSON.parse(raw||'[]');return Array.isArray(arrVal)?arrVal:[];}catch{return [];}}
function writePins(moduleId,group,pins){try{root.localStorage?.setItem(pinKey(moduleId,group),JSON.stringify(pins.slice(-24)));}catch{}}
function fallbackPos(i,total){
  const cols=Math.max(2,Math.ceil(Math.sqrt(total)));
  const r=Math.floor(i/cols),c=i%cols;
  const x=160+(c/(Math.max(1,cols-1)))*540;
  const y=110+r*Math.min(110,280/Math.max(1,Math.ceil(total/cols)-1));
  return [x,y];
}
function project(state,moduleId){
  const api=root.BG3P9Campaign,view=arr(api?.view?.(state)?.modules).find(x=>x.id===moduleId),history=api?.raw?.(state)?.modules?.[moduleId];
  if(!view||!history)return {groups:[],current:'',nodes:[],edges:[],exits:[],gearState:'default'};
  const known=new Set(Object.entries(history.scenes||{}).filter(([,x])=>Number(x?.visits)>0).map(([k])=>k));
  const nodes=data().filter(x=>known.has(x.id)&&regions(x.id)&&(x.id.startsWith(moduleId+'.'))).map(x=>({id:x.id,name:x.name,group:regions(x.id)}));
  const ids=new Set(nodes.map(x=>x.id)),current=ids.has(view.currentSceneId)&&view.status==='active'&&arr(view.scenes).some(x=>x.id===view.currentSceneId)?view.currentSceneId:'';
  const edges=[];
  for(const row of data()){
    if(!ids.has(row.id))continue;
    const exits=api?.dynamicExits?.(state,moduleId,row.id)??arr(row.exits);
    for(const to of exits){
      if(!ids.has(to)||to===row.id||edges.some(e=>e[0]===to&&e[1]===row.id))continue;
      edges.push([row.id,to,row.exits?.includes(to)&&!exits.includes(to)?'locked':'open']);
    }
  }
  const exits=current?nodes.filter(x=>x.id!==current&&edges.some(e=>e.slice(0,2).includes(current)&&e.slice(0,2).includes(x.id))):[];
  const groups=[...new Set(nodes.map(x=>x.group))].sort((a,b)=>GROUP_ORDER.indexOf(a)-GROUP_ORDER.indexOf(b));
  return {groups,current,nodes,edges,exits,gearState:view.gearState||'default'};
}
const el=(d,t,label='',className='')=>{const e=d.createElement(t);if(label)e.textContent=label;if(className)e.className=className;return e;};
const svgEl=(d,t,attrs={})=>{const e=d.createElementNS('http://www.w3.org/2000/svg',t);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
const btn=(d,label,fn,cl='')=>{const e=el(d,'button',label,'p9-btn '+cl);e.type='button';e.onclick=fn;return e;};
function mountButton(doc,section,state,m,ctx){
  const initial=project(state,m.id);if(!initial.nodes.length)return;
  const trigger=btn(doc,'展开分层探索图',()=>open(),'p9-primary');
  section.append(trigger);
  function open(){
    const p=project(ctx.read(),m.id);if(!p.nodes.length)return;
    const dialog=el(doc,'dialog','','p9-cmap-dialog');dialog.setAttribute('aria-label','分层探索地图');
    const close=()=>{dialog.close?.();dialog.remove();trigger.focus();};
    const header=el(doc,'header','','p9-cmap-head');
    header.append(el(doc,'h3','分层探索图'),btn(doc,'收起并继续聊天',close,'p9-cmap-close'));
    const toolbar=el(doc,'div','','p9-cmap-toolbar');
    const searchInput=el(doc,'input','','p9-cmap-search');searchInput.placeholder='搜寻已到访地点…';
    let zoom=1,addPinMode=false,selected=p.nodes.find(x=>x.id===p.current)?.group||p.groups[0],focusedNode=p.current||'';
    const zoomOut=btn(doc,'−',()=>{zoom=Math.max(0.7,zoom-0.15);applyZoom();});
    const zoomIn=btn(doc,'＋',()=>{zoom=Math.min(1.6,zoom+0.15);applyZoom();});
    const recenter=btn(doc,'回到当前位置',()=>{zoom=1;selected=p.nodes.find(x=>x.id===p.current)?.group||selected;focusedNode=p.current||'';paint();});
    const pinBtn=btn(doc,'＋ 自建标记',()=>{addPinMode=!addPinMode;pinBtn.classList.toggle('p9-primary',addPinMode);});
    toolbar.append(searchInput,zoomOut,zoomIn,recenter,pinBtn);
    const body=el(doc,'div','','p9-cmap-body');
    const detailBar=el(doc,'div','','p9-cmap-detail');
    dialog.append(header,toolbar,el(doc,'p','原创示意分层图 · 仅显示已到访区域与已知通路，未探索处保持未知，非官方精确平面图。查看不会移动角色。','p9-cmap-note'),body,detailBar);
    function draft(msg){try{ctx.draft(msg);close();}catch(e){detailBar.replaceChildren(el(doc,'p',String(e.message||'无法填写行动'),'p9-cmap-note'));}}
    let svgWrap=null;
    function applyZoom(){if(svgWrap)svgWrap.style.transform=`scale(${zoom})`;}
    function renderDetail(){
      detailBar.replaceChildren();
      const target=p.nodes.find(x=>x.id===focusedNode);
      if(!target){detailBar.append(el(doc,'span','点击图上地点可远程查看或规划探察；远程查看不会移动角色。','p9-cmap-note'));return;}
      const isHere=p.current===target.id,isAdj=p.exits.some(x=>x.id===target.id);
      const left=el(doc,'div','');
      left.append(el(doc,'strong',target.name+(isHere?' · 当前所在':isAdj?' · 已知相邻':' · 既往到访')),el(doc,'small',isHere?'你正身处此处，可观察出口或请求渐进提示。':'仅查看记录，不会改变人物位置。'));
      const actions=el(doc,'div','','p9-cmap-detail-actions');
      if(isHere)actions.append(btn(doc,'观察出口与线索',()=>draft('我仔细观察当前所在处的可见出口、物件与痕迹，先不离开。'),'p9-primary'));
      else if(isAdj)actions.append(btn(doc,'探察已知通路',()=>draft('我想探察通向'+target.name+'的已知通路，确认此刻是否可通行，不直接移动。'),'p9-primary'));
      actions.append(btn(doc,'回忆此处',()=>draft('我想回忆之前在'+target.name+'见到的线索与细节。')));
      detailBar.append(left,actions);
    }
    function paint(){
      body.replaceChildren();
      const nav=el(doc,'nav','','p9-cmap-tabs');
      for(const g of p.groups){const b=btn(doc,title(g),()=>{selected=g;paint();},selected===g?'p9-primary':'');b.setAttribute('aria-pressed',String(selected===g));nav.append(b);}
      body.append(nav);
      const sub=el(doc,'div','','p9-cmap-subtitle');
      sub.append(el(doc,'span',subtitle(selected)));
      if(selected==='5')sub.append(el(doc,'span','当前齿轮档位：'+({default:'默认初始',chain:'铁链通道',sphere:'浑天仪通道',gate:'五锁门廊'}[p.gearState]||p.gearState),'p9-cmap-gear-badge'));
      body.append(sub);
      const q=searchInput.value.trim().toLowerCase();
      const rows=p.nodes.filter(n=>n.group===selected&&(!q||n.name.toLowerCase().includes(q)));
      const rowIds=new Set(rows.map(n=>n.id));
      const links=p.edges.filter(e=>rowIds.has(e[0])&&rowIds.has(e[1]));
      const canvas=el(doc,'div','','p9-cmap-canvas');
      svgWrap=el(doc,'div','','p9-cmap-zoom');
      const svg=svgEl(doc,'svg',{viewBox:'0 0 860 500',class:'p9-cmap-svg',role:'img','aria-label':title(selected)+' 示意图'});
      // Background terrain flavor per zone (zero spoilers!)
      svg.append(svgEl(doc,'rect',{x:0,y:0,width:860,height:500,rx:12,fill:selected==='omu'?'#1b2823':selected==='omgar'?'#152831':selected==='fane'?'#231b26':'#181c20'}));
      if(selected==='omu'){
        svg.append(svgEl(doc,'path',{d:'M0 320Q220 260 440 315T860 285',fill:'none',stroke:'#2c6770','stroke-width':22,'stroke-linecap':'round',opacity:.45}));
        svg.append(svgEl(doc,'path',{d:'M120 400Q430 430 740 390Q790 250 720 110Q430 42 140 110Q70 250 120 400Z',fill:'none',stroke:'#4c6b53','stroke-width':3,'stroke-dasharray':'8 6',opacity:.55}));
      }else if(selected==='omgar'){
        svg.append(svgEl(doc,'path',{d:'M0 0H860V120Q640 90 430 125T0 110Z',fill:'#245f6e',opacity:.5}));
      }else if(selected==='5'){
        // Decorative non-spoiler rotating gear silhouettes for Gears of Hate
        for(const [gx,gy,r,rot] of [[290,250,64,p.gearState==='chain'?30:0],[430,250,74,p.gearState==='sphere'?45:p.gearState==='gate'?90:0],[570,250,64,p.gearState==='gate'?60:0]]){
          svg.append(svgEl(doc,'circle',{cx:gx,cy:gy,r,fill:'none',stroke:'#8c7040','stroke-width':4,'stroke-dasharray':'10 8',opacity:.45,transform:`rotate(${rot} ${gx} ${gy})`}));
          svg.append(svgEl(doc,'circle',{cx:gx,cy:gy,r:r*0.42,fill:'#24201a',stroke:'#b08d4d','stroke-width':1.5,opacity:.5}));
        }
      }
      const pos=new Map();
      rows.forEach((n,i)=>pos.set(n.id,LAYOUT[n.id]||fallbackPos(i,rows.length)));
      for(const [a,b] of links){
        const [x1,y1]=pos.get(a),[x2,y2]=pos.get(b);
        svg.append(svgEl(doc,'line',{x1,y1,x2,y2,stroke:'#d8b979','stroke-width':3,'stroke-dasharray':'7 5',opacity:.88}));
      }
      for(const n of rows){
        const [cx,cy]=pos.get(n.id),here=p.current===n.id,sel=focusedNode===n.id;
        const g=svgEl(doc,'g',{transform:`translate(${cx} ${cy})`,class:'p9-cmap-pin'+(here?' is-here':'')+(sel?' is-sel':''),tabindex:0,role:'button','aria-label':n.name});
        if(here)g.append(svgEl(doc,'circle',{r:24,fill:'#f0cf88',opacity:.2}));
        g.append(svgEl(doc,'circle',{r:here?14:11,fill:here?'#f0cf88':'#24353a',stroke:sel?'#fff0c9':'#c8a664','stroke-width':sel?3:2}));
        g.append(svgEl(doc,'text',{y:here?30:27,'text-anchor':'middle',fill:here?'#fff0c2':'#dfd3b8','font-size':13,'font-weight':here?700:500,stroke:'#11171a','stroke-width':4,'paint-order':'stroke'}).appendChild(doc.createTextNode(n.name.slice(0,12))).parentNode);
        g.addEventListener('click',ev=>{ev.stopPropagation();focusedNode=n.id;paint();});
        svg.append(g);
      }
      // Player custom pins
      for(const pin of readPins(m.id,selected)){
        const g=svgEl(doc,'g',{transform:`translate(${pin.x} ${pin.y})`,class:'p9-cmap-user-pin'});
        g.append(svgEl(doc,'polygon',{points:'0,-10 8,6 -8,6',fill:'#64c2b5',stroke:'#112628','stroke-width':1.5}));
        g.append(svgEl(doc,'text',{y:20,'text-anchor':'middle',fill:'#a9ece2','font-size':11,stroke:'#11171a','stroke-width':3,'paint-order':'stroke'}).appendChild(doc.createTextNode(pin.label)).parentNode);
        svg.append(g);
      }
      svg.addEventListener('click',ev=>{
        if(!addPinMode)return;
        const rect=svg.getBoundingClientRect();
        const x=Math.round(((ev.clientX-rect.left)/rect.width)*860);
        const y=Math.round(((ev.clientY-rect.top)/rect.height)*500);
        const label=root.prompt?.('给这个自建标记起个名字（如：可疑裂缝、补给点）：')?.trim?.();
        if(!label)return;
        const next=[...readPins(m.id,selected),{x,y,label:label.slice(0,18)}];
        writePins(m.id,selected,next);
        addPinMode=false;pinBtn.classList.remove('p9-primary');
        paint();
      });
      svgWrap.append(svg);canvas.append(svgWrap);body.append(canvas);applyZoom();
      const cross=p.exits.filter(x=>x.group!==selected);
      if(cross.length){
        const cr=el(doc,'div','','p9-cmap-cross');cr.append(el(doc,'strong','跨层／跨区已知出口：'));
        for(const x of cross)cr.append(btn(doc,x.name+'（'+title(x.group)+'）',()=>{selected=x.group;focusedNode=x.id;paint();}));
        body.append(cr);
      }
      renderDetail();
    }
    searchInput.addEventListener('input',paint);
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    (doc.body||section).append(dialog);
    if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
    paint();
  }
}
const api={project,mountButton};root.BG3P9CampaignMap=Object.freeze(api);if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
