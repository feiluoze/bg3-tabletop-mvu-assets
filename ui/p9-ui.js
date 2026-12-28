/* P9.1 港城旅程与战役界面：清爽场景优先、自然语言优先、零剧透、零开发噪音。 */
;(function(root){'use strict';
const PORT='chult-2130-911', trim=v=>typeof v==='string'?v.trim():'', list=v=>Array.isArray(v)?v:[], obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const n=(doc,tag,txt='',cls='')=>{const x=doc.createElement(tag);if(txt)x.textContent=txt;if(cls)x.className=cls;return x;};
const button=(d,txt,action,primary=false)=>{const b=n(d,'button',txt,primary===true?'p9-btn p9-primary':'p9-btn');b.type='button';b.onclick=action;return b;};
const section=(d,title)=>{const s=n(d,'section','','p9-section');s.append(n(d,'h3',title));return s;};
const para=(d,text,cls='p9-copy')=>n(d,'p',text,cls);
const allOrigins=()=>list(root.BG3P9OriginData);
const raceKey=v=>trim(v).normalize('NFKC').toLowerCase().replace(/[\s·_-]/g,'');
const rank=(row,d)=>{const h=list(row.raceHint).length?row.raceHint:String(row.raceHint||'').split(/[、,，/|]/);const r=[d.race,d.subrace].map(raceKey).filter(Boolean);return h.some(x=>r.includes(raceKey(x)))?1:0;};
function originRows(d){return allOrigins().map((row,i)=>({row,i,r:rank(row,d)})).sort((a,b)=>b.r-a.r||a.i-b.i).map(v=>v.row);}
function selectedStart(d){const v=trim(d?.faerunStartLocationId);return d?.faerunMode==='faerun_free'&&!d?.faerunStartAssetId&&(/^atlas:(?:chult-|PN\d{2,})/.test(v)||(/楚尔特|丘尔特|尼安扎鲁港|南特港/.test(d?.faerunCustomRegion||'')&&v==='custom_start'));}
const sceneUrl=code=>{try{return root.BG3SceneArt?.urlFor?.(code)||'';}catch{return '';}};
function v6ArtFor(ref,state){
 try{
  const pack=root.BG3P9V6Art;if(!pack?.entries?.length||!ref)return null;
  const ids=pack.byRef?.[ref]||[];
  for(const id of ids){
   const e=pack.entries.find(x=>x.id===id);if(!e)continue;
   if(e.visibility==='moduleVisited'){
    const mod=list(campaign(state).modules).find(m=>m.id==='p9.toa'||m.id==='p9.omgar');
    if(!mod||mod.status==='off')continue;
   }
   return e;
  }
 }catch{}
 return null;
}
function v6Base(){
 try{
  const u=sceneUrl('C11');
  if(u){const idx=u.indexOf('/art/');if(idx>0)return u.slice(0,idx+1);}
  const b=root.BG3ResourceLoader?.baseUrl?.();
  if(b)return b.endsWith('/')?b:b+'/';
 }catch{}
 return '';
}
function heroUrl(code,ref,state){
 const v6=v6ArtFor(ref,state);
 if(v6?.path){const base=v6Base();if(base)return {url:base+v6.path,focus:v6.focus||[0.5,0.45],alt:v6.alt||''};}
 return {url:sceneUrl(code),focus:[0.5,0.48],alt:''};
}
function speciesArtUrl(speciesId,state){
 const v6=v6ArtFor(speciesId,state);
 if(v6?.path){const base=v6Base();if(base)return {url:base+v6.path,focus:v6.focus||[0.5,0.5],alt:v6.alt||''};}
 return null;
}
function image(d,code,alt,ref='',state=null){
 const info=heroUrl(code,ref,state);
 if(!info.url)return null;
 const x=n(d,'img','','p9-scene');
 x.alt=alt||info.alt||'';x.loading='lazy';x.decoding='async';x.src=info.url;
 x.style.objectPosition=`${Math.round(info.focus[0]*100)}% ${Math.round(info.focus[1]*100)}%`;
 x.onerror=()=>x.remove();
 return x;
}
function cleanLabel(s){return root.BG3P9Lore?.sanitizeForDisplay?.(s)||trim(s);}
function originMount(container,draft,change){
 const d=container.ownerDocument,box=n(d,'section','','p9-origin');
 box.append(n(d,'h3','你为什么来到楚尔特？'),para(d,'七类当地文化只是灵感参考，任意种族与自创背景都可直接启程。','p9-hint'));
 const txt=n(d,'textarea');txt.id='p9-origin-story';txt.maxLength=500;txt.value=draft.faerunStartContext||'';txt.placeholder='例如：刚从剑湾下船，打算在港城找个落脚处。也可留空直接开局。';txt.oninput=()=>change({faerunStartContext:txt.value},false);box.append(txt);
 const details=n(d,'details','','p9-origin-options');details.append(n(d,'summary','找一个出身灵感（可选）'));
 const row=n(d,'div','','p9-origin-grid');
 for(const v of originRows(draft)){
  const b=button(d,v.name,()=>{const value=trim(v.prompt);if(!value)return;if(txt.value.trim()){const keep=txt.value.trim();if(!keep.includes(value))txt.value=(keep+'\n'+value).slice(0,500);}else txt.value=value.slice(0,500);txt.dispatchEvent(new Event('input'));txt.focus();});
  b.dataset.p9OriginId=v.id;b.title=trim(v.prompt);row.append(b);
 }
 details.append(row);box.append(details);container.append(box);return box;
}
function local(state){const w=obj(state?.世界与场景),id=trim(w.当前地点ID);return /^PN\d+$|^chult-/.test(id)||/楚尔特|丘尔特|尼安扎鲁港|南特港/.test([w.当前区域,w.当前地点].join(' '));}
function campaign(state){try{return root.BG3P9Campaign?.view?.(state)||{modules:[]};}catch{return {modules:[]};}}
function usable(state){return local(state)||list(campaign(state).modules).some(x=>['active','paused','completed'].includes(x.status));}
function draft(ctx,text){if(!text)return;ctx.draft(text);}
function hero(d,title,caption,code,ref='',state=null,meta=''){
 const wrap=n(d,'header','','p9-hero');
 const pic=image(d,code,'',ref,state);if(pic)wrap.append(pic);
 const h=n(d,'div','','p9-hero-copy');
 const topRow=n(d,'div','','p9-hero-top');
 topRow.append(n(d,'h2',title));
 if(meta)topRow.append(n(d,'span',meta,'p9-hero-chip'));
 h.append(topRow,para(d,caption,'p9-hero-sub'));
 wrap.append(h);return wrap;
}
const activeState=Object.freeze({active:'进行中',paused:'已暂停',completed:'已完成',inactive:'尚未出发',available:'尚未出发',left:'已离开',abandoned:'已离开',off:'尚未出发',unstarted:'尚未出发'});
function beastEvent(){return 'p9:manual:'+(root.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2));}
function beastLocal(state,row){try{return root.BG3P8Companions?.sameLocation?.(row.location,root.BG3P9Beasts.where(state))===true;}catch{return false;}}
async function beastCommit(ctx,action){if(!ctx.writable())throw Error('此刻无法更改手札。');await ctx.commit(f=>{const res=root.BG3P9Beasts.apply(f,{...action,eventId:beastEvent()},{confirmed:true});if(!res?.ok)throw Error(res?.error||'暂时无法登记。');return res.state;});ctx.repaint();}
function beastSubmit(d,ctx,host,label,read){const msg=para(d,'','p9-err');msg.hidden=true;const b=button(d,label,async()=>{b.disabled=true;msg.hidden=true;try{await beastCommit(ctx,read());}catch(e){msg.textContent=e.message;msg.hidden=false;b.disabled=false;}},true);host.append(b,msg);return b;}
function beastField(d,host,label,id,tag='input'){const l=n(d,'label',label);const inp=n(d,tag);inp.id=id;inp.maxLength=240;l.append(inp);host.append(l);return inp;}
function registerCustody(d,ctx){
 const x=n(d,'details','','p9-fold');x.append(n(d,'summary','＋ 登记受托代养'));
 const form=n(d,'div','','p9-confirm-grid');
 const name=beastField(d,form,'称呼','p9-care-name'),species=beastField(d,form,'物种','p9-care-species','select'),owner=beastField(d,form,'原主','p9-care-owner'),terms=beastField(d,form,'归还约定','p9-care-terms');
 const current=()=>list(root.BG3P9Beasts?.species?.());
 function refill(){species.replaceChildren();const blank=n(d,'option','选择物种');blank.value='';species.append(blank);for(const sp of current()){const o=n(d,'option',sp.name);o.value=sp.id;species.append(o);}const custom=n(d,'option','自创生灵');custom.value='custom';species.append(custom);}
 refill();
 if(!current().length)x.addEventListener('toggle',()=>{if(x.open)Promise.resolve(root.BG3P9Beasts?.loadCatalog?.()).then(refill).catch(()=>{});},{once:true});
 const extra=beastField(d,form,'自创物种名','p9-care-custom');extra.parentElement.hidden=true;species.onchange=()=>extra.parentElement.hidden=species.value!=='custom';
 const st=beastField(d,form,'成长阶段','p9-care-stage','select');
 for(const v of ['','幼体','少年','成年']){const o=n(d,'option',v||'尚未确定');o.value=v;st.append(o);}
 beastSubmit(d,ctx,form,'确认已受托',()=>{if(!trim(name.value)||!species.value||!trim(owner.value)||!trim(terms.value)||species.value==='custom'&&!trim(extra.value))throw Error('请写明称呼、物种、原主和归还约定。');return {type:'care',name:trim(name.value),speciesId:species.value==='custom'?null:species.value,speciesName:species.value==='custom'?trim(extra.value):'',owner:trim(owner.value),terms:trim(terms.value),consent:trim(owner.value)+'已当面托付照管'+trim(name.value)+'；'+trim(terms.value),stage:st.value,allowFollow:false};});
 x.append(form);return x;
}
function careRow(d,ctx,r,state){
 if(r.p9?.custody?.status!=='active'&&r.p9?.custody?.status!=='in_transit')return null;
 const rootEl=n(d,'div','','p9-care-actions');
 if(beastLocal(state,r)&&r.p9.custody.status==='active'){
  const note=n(d,'details','','p9-fold');note.append(n(d,'summary','记下照料'));
  const proof=beastField(d,note,'已完成的照料','p9-care-note-'+r.id);
  beastSubmit(d,ctx,note,'保存记录',()=>({type:'care:log',id:r.id,proof:trim(proof.value)}));
  rootEl.append(note);
 }
 if(r.p9.custody.status==='active'){
  const remote=n(d,'details','','p9-fold');remote.append(n(d,'summary','委托跨城送还'));
  const carrier=beastField(d,remote,'承运商队／信使','p9-care-carrier-'+r.id);
  const rproof=beastField(d,remote,'托付经过','p9-care-rproof-'+r.id);
  beastSubmit(d,ctx,remote,'安排送还',()=>({type:'handover:remote',id:r.id,carrier:trim(carrier.value),proof:trim(rproof.value)}));
  rootEl.append(remote);
 }
 if(beastLocal(state,r)||r.p9.custody.status==='in_transit'){
  const ret=n(d,'details','','p9-fold');ret.append(n(d,'summary','原主已接回'));
  const given=beastField(d,ret,'接回人','p9-care-return-owner-'+r.id);given.value=r.p9.custody.owner||'';
  const ev=beastField(d,ret,'已交还的经过','p9-care-return-proof-'+r.id);
  beastSubmit(d,ctx,ret,'确认已交还',()=>({type:'handover',id:r.id,owner:trim(given.value),proof:trim(ev.value)}));
  rootEl.append(ret);
 }
 return rootEl;
}
const mine=new WeakMap();
function mount(host,ctx){
 const doc=host.ownerDocument,state=ctx.read(),here=local(state),world=obj(state?.世界与场景),title=trim(world.当前地点)||'楚尔特',clockText=[world.经过天数?'第'+world.经过天数+'日':'',trim(world.具体时间?.钟点)].filter(Boolean).join(' · ');
 const mutate=async(action)=>{if(!ctx.writable())throw Error('此刻无法更改手札。');await ctx.commit(f=>{const r=root.BG3P9Campaign.apply(f,action,{confirmed:true});if(!r?.ok)throw Error(r?.error||'暂时无法进行。');return r.state;});ctx.repaint();};
 let tab=mine.get(host)||'harbor';if(!here&&!['journal','relations'].includes(tab))tab='journal';mine.set(host,tab);
 host.replaceChildren();
 const shell=n(doc,'div','','p9-shell');host.append(shell);
 const placeRef=/尼安扎鲁港|南特港|港区|码头/.test(title)?PORT:'chult-1876-1385';
 shell.append(hero(doc,'楚尔特手札',here?title:'旅途的回声',/尼安扎鲁港|南特港|港区|码头/.test(title)?'C11':'D08',placeRef,state,clockText));
 const nav=n(doc,'nav','','p9-nav');nav.setAttribute('aria-label','楚尔特分页');
 const tabs=[...(here?[['harbor','港城'],['expedition','远征'],['beasts','兽栏赛事']]:[]),['relations','往来'],['journal','冒险手札']];
 for(const [id,name] of tabs){
  const b=button(doc,name,()=>{mine.set(host,id);mount(host,ctx);},tab===id);
  b.setAttribute('aria-pressed',String(tab===id));
  nav.append(b);
 }
 shell.append(nav);
 const area=n(doc,'div','','p9-area');shell.append(area);
 const action=(label,msg,pri=false)=>button(doc,label,()=>{try{draft(ctx,msg);}catch(e){area.prepend(para(doc,e.message,'p9-err'));}},pri);
 const openTab=id=>{const b=doc.getElementById('hud-tab-'+id);if(b)b.click();};
 const camp=campaign(state);

 if(tab==='harbor'){
  const s=section(doc,'此刻所在');
  s.append(para(doc,`你正身处「${title}」。直接聊天即可打听消息、雇人办事、照料生灵或启程。`,'p9-copy'));
  const primaryRow=n(doc,'div','','p9-actions');
  primaryRow.append(
   action('继续眼前的事',`我先留意${title}眼下正在发生的事、附近在场的人和能继续做的选择。`,true),
   button(doc,'打开地图',()=>openTab('map')),
   action('找份差事',`我想在${title}问问当地人，有没有适合我的短期差事。`),
   action('去兽栏看看','我想去附近的兽栏看看，打听驯养、寄养或赛事。')
  );
  s.append(primaryRow);
  const ent=root.BG3P9Enterprise?.recentSummary?.(state);
  if(ent){
   const note=n(doc,'div','','p9-spotlight');
   note.append(n(doc,'small','最近一笔往来'),n(doc,'strong',ent.party+' · '+ent.statusLabel),para(doc,ent.summary));
   note.append(action('接着谈这件事',`我想联系${ent.party}，继续商量${ent.summary||'上次的事'}。`));
   s.append(note);
  }
  area.append(s);return;
 }

 if(tab==='expedition'){
  const s=section(doc,'计划一段远行');
  const trip=root.BG3P9Map?.travelView?.(state);
  const snap=n(doc,'div','','p9-trip-snap');
  snap.append(
   n(doc,'span','同行：'+(Number.isFinite(trip?.partyCount)?trip.partyCount+' 位':'当前队伍'),'p9-pill'),
   n(doc,'span','出发：'+title,'p9-pill')
  );
  s.append(snap);
  const limits=list(trip?.modes).filter(v=>v?.ok===false&&trim(v.reason));
  if(limits.length){
   const warn=n(doc,'div','','p9-note-warn');
   warn.append(n(doc,'strong','当前同行提示：'));
   for(const v of limits)warn.append(para(doc,({flight:'飞行',water:'水路',climb:'攀爬'}[v.mode]||v.mode)+' — '+v.reason));
   s.append(warn);
  }
  const destInput=n(doc,'input');destInput.placeholder='想去哪里（如：基尔萨巴尔、奥罗伦加）';destInput.maxLength=150;
  const oneLine=n(doc,'input');oneLine.placeholder='或直接一句话安排（如：请阿扎卡带路，找大船先问报价）';oneLine.maxLength=240;
  const lab1=n(doc,'label','目的地');lab1.append(destInput);
  const lab2=n(doc,'label','一句话托付／安排');lab2.append(oneLine);
  s.append(lab1,lab2);
  const row=n(doc,'div','','p9-actions');
  row.append(
   button(doc,'问路线与报价',()=>{
    const custom=trim(oneLine.value),dest=trim(destInput.value);
    if(custom){draft(ctx,custom);return;}
    if(!dest){destInput.focus();return;}
    draft(ctx,`我打算前往${dest}。请先告诉我预计用时、交通方式、总报价及谁无法同行，暂不出发。`);
   },true),
   button(doc,'浏览路线图',()=>openTab('map')),
   action('换船／分批方案','如果当前船位不够或有人不能飞行，请帮我比较换大船、分批通行和走陆路各自的耗时与费用。')
  );
  s.append(row);
  const guides=list(root.BG3P9GuideData);
  if(guides.length){
   const d=n(doc,'details','','p9-fold');d.append(n(doc,'summary','港城向导（'+guides.length+' 组可询问）'));
   const gGrid=n(doc,'div','','p9-origin-grid');
   for(const g of guides)gGrid.append(action(g.name,`询问向导${g.name}是否在港、熟悉哪些路线及报价。暂不雇用。`));
   d.append(gGrid);s.append(d);
  }
  area.append(s);return;
 }

 if(tab==='beasts'){
  const s=section(doc,'兽栏与赛道');
  if(root.BG3P9Beasts?.apply)s.append(registerCustody(doc,ctx));
  let rows=[];try{rows=list(root.BG3P9Beasts?.list(state));}catch{}
  if(!rows.length)rows=list(root.BG3P8Companions?.read(state)?.rows);
  if(rows.length){
   const grid=n(doc,'div','','p9-beast-grid');
   for(const r of rows){
    const c=n(doc,'article','','p9-beast');
    const head=n(doc,'div','','p9-beast-head');
    const v6sp=speciesArtUrl(r.speciesId,state);
    const pic=r.customPortrait||r.portrait?root.BG3P8UI?.artPortrait?.(doc,r):null;
    if(pic?.nodeType)head.append(pic);
    else if(v6sp?.url){const im=n(doc,'img','','p8-portrait');im.src=v6sp.url;im.alt=v6sp.alt||r.speciesName||'';im.loading='lazy';im.style.objectPosition=`${Math.round(v6sp.focus[0]*100)}% ${Math.round(v6sp.focus[1]*100)}%`;im.onerror=()=>im.remove();head.append(im);}
    else{const p8pic=root.BG3P8UI?.artPortrait?.(doc,r);if(p8pic?.nodeType)head.append(p8pic);else head.append(n(doc,'div',(trim(r.speciesName)||'兽').slice(0,2),'p9-beast-emblem'));}
    const metaBox=n(doc,'div','','p9-beast-meta');
    metaBox.append(n(doc,'strong',trim(r.name)||'生灵伙伴'));
    const custody=r.p9?.custody,busy=r.p9?.busy,history=list(r.p9?.races);
    const sub=[trim(r.speciesName),trim(r.stage)].filter(Boolean).join(' · ');
    if(sub)metaBox.append(n(doc,'small',sub));
    const badges=n(doc,'div','','p9-pills');
    badges.append(n(doc,'span',trim(r.ownership)||(custody?.kind)||'伙伴','p9-pill'));
    if(custody?.owner)badges.append(n(doc,'span','原主：'+custody.owner,'p9-pill muted'));
    const elig=root.BG3P9Beasts?.raceEligibility?.(state,r);
    if(elig)badges.append(n(doc,'span',elig.ok?'可参赛':'不可参赛',elig.ok?'p9-pill ok':'p9-pill warn'));
    metaBox.append(badges);
    head.append(metaBox);c.append(head);
    if(elig&&!elig.ok&&elig.reasons?.length)c.append(para(doc,'原因：'+elig.reasons.slice(0,2).join('；'),'p9-beast-note'));
    if(busy?.status==='active')c.append(para(doc,(busy.kind==='race'?'参赛中：':'执行中：')+trim(busy.target),'p9-beast-note gold'));
    if(custody?.status==='active'||custody?.status==='in_transit'){
     const d=n(doc,'details','','p9-fold');d.append(n(doc,'summary',custody.status==='in_transit'?'跨城送还中 · 查看约定':'照管约定'));
     d.append(para(doc,[custody.owner&&'原主：'+custody.owner,custody.terms,custody.returnLocation?.place&&'交还地：'+custody.returnLocation.place].filter(Boolean).join(' · ')));
     c.append(d);
    }
    if(history.length){
     const rl={won:'获胜',placed:'取得名次',completed:'完赛',injured:'受伤退场',disqualified:'取消资格',retired:'退赛'};
     const d=n(doc,'details','','p9-fold');d.append(n(doc,'summary','过往赛果（'+history.length+'）'));
     for(const x of history.slice(-5).reverse())d.append(para(doc,[x.name,rl[x.result]].filter(Boolean).join(' · ')));
     c.append(d);
    }
    const acts=n(doc,'div','','p9-actions tight');
    if(busy?.status==='active'&&busy.kind==='race')acts.append(action('看台观赛',`我想在看台关注${r.name}参与的${busy.target||'赛事'}进展。`,true));
    else if(elig?.ok)acts.append(action('出赛报名',`我想了解${r.name}参加最近一场恐龙赛的条件和报名费。`));
    if(custody?.status==='active')acts.append(action('照管询问',`我想查看${r.name}目前的照料需求和归还期限。`));
    c.append(acts);
    const controls=careRow(doc,ctx,r,state);if(controls)c.append(controls);
    grid.append(c);
   }
   s.append(grid);
  }else s.append(para(doc,'还没有登记生灵伙伴。可以先去兽栏或港口看看。'));
  const raceLine=n(doc,'input');raceLine.placeholder='赛事临场一句话行动（如：稳住弯道、放弃冲刺保护受伤赛龙）';raceLine.maxLength=200;
  const raceBox=n(doc,'div','','p9-inline-act');raceBox.append(raceLine,button(doc,'送出赛场行动',()=>{if(!trim(raceLine.value)){raceLine.focus();return;}draft(ctx,trim(raceLine.value));}));
  s.append(raceBox);
  const a=n(doc,'div','','p9-actions');
  a.append(button(doc,'管理全部伙伴',()=>openTab('companions')),action('看台打听赛程','我想在看台打听最近筹备的赛事和赛规，暂不报名。',true),action('去兽栏看看','我去附近的兽栏看看，问问驯养、寄托与试骑安排。'));
  s.append(a);area.append(s);return;
 }

 if(tab==='relations'){
  const v=root.BG3P9Enterprise?.view?.(state)||{};
  const deals=list(v.dealings),jobs=list(v.jobs);
  const recent=root.BG3P9Enterprise?.recentSummary?.(state);
  if(recent){
   const s=section(doc,'最近一封信／交割结果');
   const card=n(doc,'article','','p9-spotlight');
   card.append(n(doc,'strong',recent.party+' · '+recent.statusLabel),para(doc,recent.summary));
   if(recent.remaining!=null)card.append(para(doc,'待结余款：'+recent.remaining+' 金','p9-hint'));
   const acts=n(doc,'div','','p9-actions tight');
   acts.append(action('直接回话',`我联系${recent.party}，接着商量${recent.summary||'上次的事'}。`,true),action('展开账目',`请帮我核对与${recent.party}的交付进度、已付金额和待结余额。`));
   card.append(acts);s.append(card);area.append(s);
  }
  if(deals.length||jobs.length){
   const s=section(doc,'全部约定与派遣');
   for(const r of [...deals,...jobs].slice(0,10)){
    const c=n(doc,'article','','p9-record');
    const nm=trim(r.party)||trim(r.target)||trim(r.objective)||'往来事项';
    c.append(n(doc,'strong',nm),para(doc,[trim(r.summary)||trim(r.objective),trim(r.statusLabel)||trim(r.status),r.deliveryDay!=null?'交期：第 '+r.deliveryDay+' 日':''].filter(Boolean).join(' · ')));
    c.append(action('回话',`我想查看与${nm}有关的最新进展，暂不作新约定。`));
    s.append(c);
   }
   area.append(s);
  }
  const princ=list(v.princes).filter(p=>p.formal===true);
  if(here&&princ.length){
   const s=section(doc,'港中商界名望');
   for(const r of princ){
    const item=n(doc,'article','','p9-record');
    item.append(n(doc,'strong',r.name),para(doc,trim(r.topics)||'当地重要商界人物'),action('找联系渠道',`我想打听如何与${r.name}取得联系。`));
    s.append(item);
   }
   area.append(s);
  }
  if(!recent&&!deals.length&&!jobs.length&&(!here||!princ.length)){
   const s=section(doc,'往来');
   s.append(para(doc,'眼下没有等待答复的合同或信件。'));
   if(here)s.append(action('打听港中生意','我想打听附近商行与行会的公开生意机会。',true));
   area.append(s);
  }
  return;
 }

 if(tab==='journal'){
  const cat=list(root.BG3P9Campaign?.catalog?.(state));
  if(!cat.length){const s=section(doc,'冒险手札');s.append(para(doc,'眼下没有开启的楚尔特冒险。'));area.append(s);return;}
  function handle(a){return async()=>{try{await mutate({...a,confirmed:true,eventId:'p9:manual:'+(root.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2))});}catch(e){area.prepend(para(doc,e.message,'p9-err'));}};}
  for(const c of cat.filter(c=>c.available||list(camp.modules).some(m=>m.id===c.id))){
   const m=list(camp.modules).find(x=>x.id===c.id)||{status:c.status};
   const s=section(doc,c.name);
   const statusRow=n(doc,'div','','p9-pills');
   statusRow.append(n(doc,'span',activeState[m.status]||'尚未出发',m.status==='active'?'p9-pill ok':'p9-pill'));
   if(m.chapter&&c.id==='p9.toa')statusRow.append(n(doc,'span','第 '+m.chapter+' 章','p9-pill muted'));
   if(c.id==='p9.toa'&&m.cubes)statusRow.append(n(doc,'span','谜方 '+Object.keys(m.cubes).length+'/9','p9-pill'));
   if(c.id==='p9.toa'&&m.keys)statusRow.append(n(doc,'span','钥匙 '+Object.keys(m.keys).length+'/5','p9-pill'));
   if(c.id==='p9.toa'&&m.curseSummary)statusRow.append(n(doc,'span','复生限制：'+m.curseSummary.status,m.curseActive?'p9-pill warn':'p9-pill muted'));
   s.append(statusRow);
   if(c.id==='p9.toa'&&m.curseActive&&m.curseSummary?.note)s.append(para(doc,m.curseSummary.note,'p9-hint'));
   const current=list(m.scenes).find(r=>r.id===m.currentSceneId&&r.visited>0);
   if(current){
    s.append(n(doc,'h4',cleanLabel(current.name)||'当前场景'),para(doc,cleanLabel(current.visible)));
    const acts=list(current.actions).slice(0,3);
    if(acts.length){const ar=n(doc,'div','','p9-actions tight');for(const a of acts)ar.append(action(a.label||'察看',`我尝试${a.label||'察看此处'}。也可以结合法术、伙伴或交涉处理。`));s.append(ar);}
    if(m.status==='active'){
     const hints=n(doc,'details','','p9-fold');hints.append(n(doc,'summary','需要一点提示？'));
     const hOut=para(doc,'按需展开，不直接剧透未探索区域。','p9-hint');
     const hBtns=n(doc,'div','','p9-actions tight');
     for(const [lv,lbl] of [[1,'再看一眼'],[2,'请同伴分析'],[3,'告诉我解法']]){
      hBtns.append(button(doc,lbl,()=>{const res=root.BG3P9Campaign?.hint?.(state,c.id,current.id,lv);if(res?.text)hOut.textContent=res.text;}));
     }
     hints.append(hBtns,hOut);s.append(hints);
    }
   }
   const poss=Object.values(m.possessions||{});
   if(poss.length){
    const pd=n(doc,'details','','p9-fold');pd.append(n(doc,'summary','九神影响（'+poss.length+'）'));
    for(const q of poss)pd.append(para(doc,(q.deityLabel||q.deity)+'：'+(q.impulse||'会带来轻微冲动，不替你决定行动。')));
    s.append(pd);
   }
   if(list(m.knownFacts).length){
    const details=n(doc,'details','','p9-fold');details.append(n(doc,'summary','已知线索'));
    const safeLabels={'p9.fact.toa.ch1-done':'已了解复生异常及可行动线索','p9.fact.omu.located':'已知奥姆城确切位置','p9.fact.fane.alarm':'夜蛇神殿已经进入戒备','p9.fact.soulmonger.destroyed':'噬魂器已被摧毁','p9.fact.atropal.defeated':'死神胚胎已被击败','p9.fact.omgar.cleared':'台风宫危机已解决','p9.fact.hrakhamar.reclaimed':'赫拉卡马尔矮人锻炉已光复'};
    for(const x of list(m.knownFacts)){
     const val=typeof x==='string'&&/^p9\./.test(x)?(safeLabels[x]||trim(root.BG3P9Campaign?.raw?.(state)?.modules?.[m.id]?.facts?.[x]?.evidence)):typeof x==='string'?x:trim(x.meaning)||trim(x.name)||trim(x.label);
     if(val)details.append(para(doc,cleanLabel(val)));
    }
    if(details.children.length>1)s.append(details);
   }
   if(m.status==='active'&&list(m.scenes).length){
    const sites=n(doc,'details','','p9-fold');sites.append(n(doc,'summary','当前可探索的去处'));
    for(const x of list(m.scenes).filter(x=>x.id!==m.currentSceneId))sites.append(button(doc,cleanLabel(x.name)||'察看附近',handle({module:c.id,type:'scene',sceneId:x.id})));
    if(sites.children.length>1)s.append(sites);
   }
   const row=n(doc,'div','','p9-actions');
   const leave=()=>{const b=n(doc,'div','','p9-confirm');b.append(para(doc,'离开这段冒险，已发生的经历、物品和伤亡仍会保留，临时规则移除。'),button(doc,'确认离开',handle({module:c.id,type:'leave'}),true),button(doc,'返回',()=>b.remove()));s.append(b);};
   if(m.status==='active'){row.append(action('继续探索','我想从眼下的位置继续探索，留意已经看得见的出口、物件与线索。',true),button(doc,'稍后继续',handle({module:c.id,type:'pause'})),button(doc,'离开冒险',leave));}
   else if(m.status==='paused')row.append(button(doc,'重新启程',handle({module:c.id,type:'resume'}),true),button(doc,'离开冒险',leave));
   else if(c.available&&!['completed','left','abandoned'].includes(m.status)){
    row.append(button(doc,'开启冒险',()=>{const b=n(doc,'div','','p9-confirm');b.append(para(doc,trim(c.warning)||'从这里开始新的冒险线。'),...(c.challengeNote?[para(doc,c.challengeNote,'p9-hint')]:[]),button(doc,c.id==='p9.toa'?'接受复生影响 · 跟随故事':'开启冒险',handle({module:c.id,type:'activate',pressure:'story',acceptCurse:c.id==='p9.toa'}),true),...(c.challengeReady?[button(doc,'原规则挑战（午夜 -1）',handle({module:c.id,type:'activate',pressure:'original',acceptCurse:c.id==='p9.toa'}))]:[]),button(doc,'返回',()=>b.remove()));s.append(b);},false));
   }
   s.append(row);area.append(s);
  }
  return;
 }
}
root.BG3P9UI=Object.freeze({originMount,originRows,selectedStart,usable,mount,local,heroUrl,speciesArtUrl});
})(globalThis);
