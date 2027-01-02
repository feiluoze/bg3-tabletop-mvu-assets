/* Player-facing campaign selector and accessible relationship map. No internal IDs or undiscovered passages in DOM. */
(function(root){'use strict';
const arr=x=>Array.isArray(x)?x:[],txt=(x,n=600)=>typeof x==='string'?x.slice(0,n):'';
function el(d,t,value='',className=''){const e=d.createElement(t);if(value)e.textContent=value;if(className)e.className=className;return e}
const svgEl=(d,t,attrs={})=>{const x=d.createElementNS('http://www.w3.org/2000/svg',t);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));return x};
function btn(d,label,cb,cl=''){const x=el(d,'button',label,'p10-skt-btn '+cl);x.type='button';x.addEventListener('click',cb);return x}
function buildGraph(v){
 const nodes=arr(v.nodes).map(n=>({key:'scene:'+n.id,kind:'scene',label:n.label,summary:n.summary,here:n.here,visited:n.visited,source:n.here?'当前所在':n.visited?'亲历过':'听来的地点'}));
 const edges=arr(v.links).map(x=>({from:'scene:'+x.from,to:'scene:'+x.to}));
 const known=new Set(nodes.map(n=>n.key));
 for(const f of arr(v.facts)){const n={key:'fact:'+f.key,kind:'fact',label:txt(f.summary,12)+'…',summary:f.summary,source:f.source||'已证实的线索'};nodes.push(n);if(known.has('scene:'+f.sceneId))edges.push({from:'scene:'+f.sceneId,to:n.key});}
 for(const a of arr(v.relations)){const n={key:'person:'+a.key,kind:'person',label:a.label,summary:a.summary,source:a.source||'见过或确知的人'};nodes.push(n);if(known.has('scene:'+a.sceneId))edges.push({from:'scene:'+a.sceneId,to:n.key});}
 return {nodes,edges};
}
function mount(host,ctx){
 if(!host||typeof ctx?.read!=='function'||!root.BG3P10SKT)return null;
 const api=root.BG3P10SKT,d=host.ownerDocument;
 let artEpoch=0;let old=host.querySelector(':scope > .p10-skt-card');old?.remove();
 const v0=api.view(ctx.read());if(!v0.available||!v0.formalAvailable&&v0.status==='off')return null;
 const section=el(d,'section','','p10-skt-card');host.append(section);let msg='',busy=false;
 const get=()=>api.view(ctx.read());const warning=(s)=>{msg=s;paint();if(ctx.notify)ctx.notify(s)};
 const eventId=()=> 'p10-skt:manual:'+ (root.crypto?.randomUUID?.()??Date.now().toString(36)+':'+Math.random().toString(36).slice(2));
 async function change(type,extras={}){
  if(busy)return;if(ctx.writable?.()===false){warning('这轮记录仅供查看，请返回当前对话。');return;}busy=true;msg='';paint();
  try{
   if((type==='activate'||type==='resume')&&!api.ready()){
    const loaded=ctx.ensureAuthor?await ctx.ensureAuthor():await api.ensureAuthor(ctx.readResource,{authorized:true});
    if(!loaded?.ok&&!api.ready())throw Error(loaded?.error||'暂时不能开启这段冒险。');
   }
   const a={type,confirmed:true,eventId:eventId(),...extras};const out=await ctx.apply(a,{manual:true});
   if(out?.ok===false)throw Error(out.error||'未完成');
   msg='';
  }catch(e){msg=txt(e?.message||'未完成，请稍后重试。',180);}
  finally{busy=false;paint();}
 }
 function draft(message){if(typeof ctx.draft!=='function')return;ctx.draft(message)}
 function renderRecord(parent,v){
  const here=v.nodes.find(n=>n.here);
  if(v.status==='active'&&here){
   const x=el(d,'div','','p10-skt-now');x.append(el(d,'strong',here.label),el(d,'p',here.summary));
   if(here.actions.length){const a=here.actions[0];x.append(btn(d,a.label,()=>draft('我想在'+here.label+'尝试：'+a.label+'。请按实际情况回应，我没有预先执行。'),'p10-skt-primary'));}
   if(here.actions.length>1){const details=el(d,'details');details.append(el(d,'summary','其他可尝试的做法'));for(const a of here.actions.slice(1))details.append(btn(d,a.label,()=>draft('我想在'+here.label+'尝试：'+a.label+'。请按实际情况回应。')));x.append(details);}
   parent.append(x);
  }
  const groups=[
   ['听来的消息',v.rumors.map(x=>({label:x.source||'传闻',summary:x.summary})),()=>{
    draft('我想核实刚才听到的北地消息，只询问，不移动或作承诺。');
   }],
   ['证实的线索',v.facts.map(x=>({label:x.source||'线索',summary:x.summary}))],
   ['见过的人',v.relations.map(x=>({label:x.label,summary:x.summary}))],
   ['最新目击',v.sightings.map(x=>({label:x.label,summary:[x.region,x.direction,x.note,x.exact].filter(Boolean).join(' · ')}))],
   ['神谕答复',v.oracle.map(x=>({label:x.question,summary:x.answer}))],
   ['未完的余波',[...v.outcomes,...v.aftermath].map(x=>({label:x.label,summary:x.summary}))],['此前经历',arr(v.prior)]
  ];
  for(const [title,rows,cb] of groups){if(!rows.length)continue;const dt=el(d,'details','','p10-skt-record'),sum=el(d,'summary',title);dt.append(sum);for(const row of rows.slice(-12)){const card=el(d,'article','','p10-skt-item');card.append(el(d,'strong',row.label),el(d,'p',row.summary));dt.append(card);}if(cb&&v.status==='active')dt.append(btn(d,'核实消息',cb));parent.append(dt);}
 }
 function paint(){
  const epoch=++artEpoch,v=get();section.replaceChildren();const head=el(d,'header','','p10-skt-head');head.append(el(d,'h3',api.TITLE),el(d,'span',v.statusLabel||'未开启','p10-skt-tag'));section.append(head);
  if(msg)section.append(el(d,'p',msg,'p10-skt-notice'));
  if(v.status==='off'){section.append(el(d,'p','北方有些不寻常的消息。你可以接受这一段冒险，也可以照常在北地生活。'));const start=btn(d,busy?'正在准备…':'开启可选冒险',()=>change('activate'),'p10-skt-primary');start.disabled=busy||ctx.writable?.()===false;section.append(start);return;}
  if(v.status==='paused')section.append(el(d,'p','旅途暂歇。已经发生的事和手上的东西都保留，北地生活照常。'));
  if(v.status==='abandoned')section.append(el(d,'p','你已离开这段旅程。旧日经历仍在，不会再主动推送冒险线索。'));
  if(v.status==='completed')section.append(el(d,'p','这一段旅程已经结束。仍可回访曾经走过的地方。'));
  renderRecord(section,v);if(v.status==='active'&&typeof ctx.resourceRead==='function')void root.BG3P10Art?.privateScene(ctx.read(),v,ctx.resourceRead).then(row=>{if(row&&epoch===artEpoch&&section.isConnected&&get().status==='active'&&get().nodes.some(n=>n.here&&row.nodes.includes(n.id))){const slot=el(d,'div','','p10-art-slot');section.insertBefore(slot,section.children[1]??null);root.BG3P10Art.mount(slot,row,ctx.resourceUrl);}});
  if(['active','paused'].includes(v.status)&&ctx.writable?.()!==false){
   const extra=el(d,'details','','p10-skt-record');extra.append(el(d,'summary','补记此前亲历的事'));
   const note=el(d,'textarea');note.maxLength=500;note.rows=3;note.placeholder='只写你确定已经发生的经历';note.setAttribute('aria-label','此前经历');
   const save=btn(d,'记入手札',()=>{const word=note.value.trim();if(!word)return;change('history',{actualPrior:true,summary:word,evidence:word})});
   extra.append(note,save);section.append(extra);
  }
  const bar=el(d,'div','','p10-skt-actions');
  const graph=buildGraph(v);if(graph.nodes.length)bar.append(btn(d,'打开足迹与线索',()=>openGraph(), 'p10-skt-primary'));
  if(v.status==='active'){bar.append(btn(d,'暂停旅程',()=>change('pause')),btn(d,'离开这段冒险',()=>change('leave')));if(v.canComplete)bar.append(btn(d,'确认此段告一段落',()=>change('complete',{confirmEnding:true,evidence:'玩家确认目前这段旅程告一段落'})));}
  if(['paused','abandoned'].includes(v.status)){bar.append(btn(d,'继续这段旅程',()=>change('resume'),'p10-skt-primary'));if(v.status==='paused')bar.append(btn(d,'离开这段冒险',()=>change('leave')));}
  for(const b of bar.querySelectorAll('button'))b.disabled=busy||ctx.writable?.()===false;
  section.append(bar);
 }
 function openGraph(){
  const v=get(),g=buildGraph(v);if(!g.nodes.length)return;
  const trigger=d.activeElement,dialog=el(d,'dialog','','p10-skt-dialog');dialog.setAttribute('aria-label','足迹与线索');let selected=g.nodes.find(x=>x.here)?.key??g.nodes[0].key,mode='list',query='';
  const close=()=>{dialog.close?.();dialog.remove();trigger?.focus?.()};
  const header=el(d,'header','','p10-skt-dialog-head');header.append(el(d,'h3','足迹与线索'),btn(d,'返回聊天',close));dialog.append(header);
  const tools=el(d,'div','','p10-skt-tools'),search=el(d,'input');search.type='search';search.placeholder='搜索已知地点、人物或线索';search.setAttribute('aria-label','搜索已知记录');tools.append(search,btn(d,'文字记录',()=>{mode='list';draw()}),btn(d,'关系图',()=>{mode='graph';draw()}));dialog.append(tools);
  const body=el(d,'div','','p10-skt-graph-body'),detail=el(d,'div','','p10-skt-detail');dialog.append(body,detail);search.addEventListener('input',()=>{query=search.value.trim().toLowerCase();draw()});
  function detailView(){detail.replaceChildren();const n=g.nodes.find(x=>x.key===selected);if(!n)return;detail.append(el(d,'strong',n.label),el(d,'small',n.source),el(d,'p',n.summary));if(n.kind==='scene'){detail.append(btn(d,n.here?'观察此处':'回忆此前所见',()=>{draft(n.here?'我仔细观察眼前的地点和已知出口，先不离开。':'我想回忆此前在'+n.label+'听到或见过的事情，不移动。');close()}));}}
  function click(n){selected=n.key;draw()}
  function list(rows){const wrap=el(d,'div','','p10-skt-list');for(const n of rows){const b=btn(d,n.label,()=>click(n),selected===n.key?'is-selected':'');b.setAttribute('aria-pressed',String(selected===n.key));b.append(el(d,'small',n.source));wrap.append(b)}body.append(wrap)}
  function map(rows){
   // Positions are derived only from the already-known rows, not from hidden graph layout.
   const width=Math.max(260,Math.floor(body.clientWidth-10)),maxCols=width<480?2:Math.min(4,Math.floor(width/170)),cols=Math.max(1,Math.min(maxCols,rows.length,Math.ceil(Math.sqrt(rows.length)))),lines=Math.ceil(rows.length/cols),height=Math.max(220,lines*125+70);
   const svg=svgEl(d,'svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':'已知足迹与线索关系示意图',class:'p10-skt-svg'});
   svg.append(svgEl(d,'rect',{x:0,y:0,width,height,rx:12,fill:'#12222b'}));
   const pos=new Map();rows.forEach((n,i)=>pos.set(n.key,[cols===1?width/2:70+(i%cols)*((width-140)/(cols-1)),65+Math.floor(i/cols)*125]));
   for(const e of g.edges){if(!pos.has(e.from)||!pos.has(e.to))continue;const a=pos.get(e.from),b=pos.get(e.to);svg.append(svgEl(d,'line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'#607991','stroke-width':3,'stroke-dasharray':'7 5'}))}
   for(const n of rows){const [x,y]=pos.get(n.key),active=n.key===selected;const group=svgEl(d,'g',{transform:'translate('+x+' '+y+')',role:'button',tabindex:0,'aria-label':n.label,class:'p10-skt-node'});
    if(n.here)group.append(svgEl(d,'circle',{r:31,fill:'#80bdda',opacity:.2}));const color=n.kind==='person'?'#cba775':n.kind==='fact'?'#8abed0':'#b6d8ee';
    group.append(svgEl(d,'circle',{r:23,fill:active?'#2f617d':'#203644',stroke:color,'stroke-width':active?4:2}));
    const dot=svgEl(d,'text',{x:0,y:6,'text-anchor':'middle','font-size':15,fill:color});dot.textContent=n.kind==='person'?'人':n.kind==='fact'?'线':n.here?'此':'地';group.append(dot);
    const label=svgEl(d,'text',{x:0,y:51,'text-anchor':'middle',fill:'#e5edf5','font-size':14,'paint-order':'stroke',stroke:'#12222b','stroke-width':3});label.textContent=txt(n.label,width<480?9:12);group.append(label);
    group.addEventListener('click',()=>click(n));group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();click(n)}});svg.append(group);
   }
   body.append(svg);
  }
  function draw(){
   body.replaceChildren();const rows=g.nodes.filter(n=>!query||[n.label,n.summary,n.source].some(x=>txt(x).toLowerCase().includes(query)));
   if(!rows.length){body.append(el(d,'p','没有找到相符的已知记录。'));detail.replaceChildren();return;}
   if(!rows.some(n=>n.key===selected))selected=rows[0].key;
   if(mode==='graph')map(rows);else list(rows);detailView();
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});(d.body||host).append(dialog);if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');draw();
 }
 paint();return {refresh:paint,destroy:()=>section.remove()};
}
const ui=Object.freeze({mount,buildGraph});root.BG3P10SKTUI=ui;if(typeof module==='object'&&module.exports)module.exports=ui;
})(typeof globalThis==='object'?globalThis:this);