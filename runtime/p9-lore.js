;(function(root){'use strict';
const arr=x=>Array.isArray(x)?x:[], txt=x=>typeof x==='string'?x:'',canon=x=>txt(x).normalize('NFKC').trim().toLowerCase(),exact=(x,y)=>!!canon(x)&&canon(x)===canon(y);
const inChult=x=>/^(?:楚尔特|丘尔特|chult|尼安扎鲁港|南特港|尼安扎路港|port nyanzaru)(?:$|[·/／\s])/iu.test(txt(x))||/^chult-\d+-\d+$|^PN\d{2,4}$/i.test(txt(x));
const strongQuery=/楚尔特|丘尔特|尼安扎鲁港|南扎路港|南特港|port nyanzaru|chult\b/iu;
const crossRegionQuery=/代养|受托|托付|托管|寄养|向导|王子|商单|合同|尾款|船货|运单|恐龙|甲龙|三角龙|鸭嘴龙|翼龙|迅猛龙|恐爪龙|霸王龙|雷龙|巨鳄|飞蛇|姆巴拉|奥姆|奥姆加|台风宫|夜蛇|九神之墓|湮灭之墓|死亡诅咒|谜方|骷髅钥匙/iu;

function regionDiscoveries(state){
 const raw=state?.拓展?.P9发现;
 if(!raw||typeof raw!=='object')return {};
 return raw;
}
function isKnown(state,factId,actorId='player'){
 if(!factId)return false;
 const rd=regionDiscoveries(state)[factId];
 if(rd&&(rd.known===true||rd.status==='known')){
  if(actorId==='player'||!Array.isArray(rd.knownBy))return true;
  return rd.knownBy.includes(actorId);
 }
 const mod=root.BG3P9Campaign?.raw?.(state)?.modules??{};
 for(const m of Object.values(mod)){
  const f=m?.facts?.[factId];
  if(f?.known===true){
   if(actorId==='player'||!Array.isArray(f.knownBy))return true;
   return f.knownBy.includes(actorId);
  }
 }
 return false;
}
function sanitizeForDisplay(text,state){
 const s=txt(text);
 if(!s)return '';
 // Keep player-facing copy clean and immersed: strip editorial markers, spoiler tags, and待考/待核 dev notes.
 return s
  .replace(/^\s*\[(?:秘密|剧透|GM|主持)\]\s*/giu,'')
  .replace(/[（(][^）)]*(?:谜底|隐藏真相|作者用|待考|待核|暂未核实|官方勘误|原书未逐页|改编参考)[^）)]*[）)]/gu,'')
  .replace(/(?:^|[；;，,])\s*[^；;，,。]*(?:待考|待核实?|未核实|原版\s*PDF)[^；;，,。]*/gu,'')
  .replace(/\s{2,}/g,' ')
  .trim();
}
function local(state,data){
 const s=state?.世界与场景??{},region=txt(s.当前区域),loc=txt(s.当前地点),a=root.BG3P7Bridge?.actual?.(state)??{},actualIds=new Set();
 if(a.placeId)actualIds.add(a.placeId);
 const p=root.BG3P9Map?.actual?.(state);if(p?.placeId)actualIds.add(p.placeId);
 for(const x of arr(root.BG3P9Campaign?.where?.(state)))actualIds.add(x);
 if(/^PN\d{2,4}$|^chult-\d+-\d+$/.test(loc))actualIds.add(loc);
 const chult=inChult(region)||inChult(loc)||/^CHULT$|^P9-CHULT$|^p9\.chult$|^chult$/.test(a.regionId??'')||[...actualIds].some(x=>/^PN\d{2,4}$|^chult-/.test(x));
 if(chult){const hits=arr(data.places).filter(p=>[p.id,p.name,...arr(p.aliases)].some(x=>exact(x,loc)));if(hits.length===1){actualIds.add(hits[0].id);if(hits[0].parent)actualIds.add(hits[0].parent)}}
 return {chult,ids:actualIds,region,loc};
}
function regionSecretUnlocked(entry,state,where){
 const w=entry?.when??{};
 if(entry.editorialHold||entry.scope!=='secret')return false;
 if(w.module||w.discovery!=='region'||!arr(w.requires).length)return false;
 if(arr(w.at).length&&!arr(w.at).some(x=>where.ids.has(x)))return false;
 if(arr(w.excludes).some(x=>isKnown(state,x)))return false;
 return arr(w.requires).every(x=>isKnown(state,x));
}
function hasCrossRegionMemory(state,input){
 const q=canon(input);
 if(!q)return false;
 if(crossRegionQuery.test(q))return true;
 try{
  const beasts=root.BG3P9Beasts?.list?.(state)??[];
  if(beasts.some(r=>r?.name&&canon(r.name).length>=1&&q.includes(canon(r.name))))return true;
 }catch{}
 try{
  const ent=root.BG3P9Enterprise?.view?.(state);
  if(arr(ent?.dealings).some(d=>d?.party&&q.includes(canon(d.party))))return true;
  if(arr(ent?.guides).some(g=>g?.name&&q.includes(canon(g.name))))return true;
  if(arr(ent?.princes).some(p=>p?.name&&q.includes(canon(p.name))))return true;
 }catch{}
 return false;
}
function buildCrossRegionMemory(state,input){
 const q=txt(input);if(!q)return '';
 const parts=[];
 try{
  const rows=(root.BG3P9Beasts?.list?.(state)??[]).filter(r=>r&&(canon(q).includes(canon(r.name))||/代养|受托|托付|托管|寄养|它|这只|那只|那头|幼兽|蛋/iu.test(q)));
  if(rows.length){
   parts.push('【跨地记忆·受托与随行生灵】'+rows.slice(0,4).map(r=>`${r.name}(${r.speciesName||'生灵'}·${r.ownership}·${r.assignment}·所在:${r.location?.place||'待核'}${r.p9?.custody?.owner?'·原主:'+r.p9.custody.owner:''}${r.p9?.custody?.status==='in_transit'?'·转运中':''})`).join('；'));
  }
 }catch{}
 try{
  const ent=root.BG3P9Enterprise?.view?.(state);
  const deals=arr(ent?.dealings).filter(d=>d&&(canon(q).includes(canon(d.party))||/合同|商单|尾款|约定|王子|向导|货/iu.test(q))).slice(0,3);
  if(deals.length){
   parts.push('【跨地记忆·楚尔特往来】'+deals.map(d=>`${d.party}:${d.summary||''}(${d.statusLabel||d.status}${d.deliveryDay!=null?'·交期第'+d.deliveryDay+'日':''})`).join('；'));
  }
 }catch{}
 try{
  const disc=Object.entries(regionDiscoveries(state)).filter(([,v])=>v?.known===true&&v?.summary).slice(-4);
  if(disc.length&&/姆巴拉|普普|发现|线索|记得|旧闻/iu.test(q)){
   parts.push('【跨地记忆·个人已发现】'+disc.map(([,v])=>v.summary).join('；'));
  }
 }catch{}
 return parts.join('\n').slice(0,900);
}
function enabled(entry,state,where,input,opts){
 if(!entry||entry.editorialHold||!state||opts.extra||opts.localCombat||opts.pending||state.当前遭遇?.战斗中)return false;
 const w=entry.when??{},scope=entry.scope;
 // P9 content never rewrites BG3's three-act world; require actual free-mode marker when present.
 const free=state?.拓展?.费伦自由纪; if(free?.mode!=='faerun_free'||free.mode_locked!==true)return false; const mode=txt(free.mode);
 if(/原版|博德之门3|campaign|bg3/i.test(mode)&&!/自由|free/i.test(mode))return false;
 // Independent region-level secret discovery (e.g. Mbala Nanny Pu'pu without requiring ToA!)
 if(scope==='secret'&&!w.module&&w.discovery==='region')return regionSecretUnlocked(entry,state,where);
 const moduleBound=!!w.module||['campaign','secret'].includes(scope);
 if(moduleBound){if(!root.BG3P9Campaign?.gate)return false;try{if(root.BG3P9Campaign.gate(entry,state)!==true)return false}catch{return false}}
 else if(arr(w.stages).length||arr(w.requires).length||arr(w.excludes).length){
  if(w.discovery==='region'){
   if(arr(w.excludes).some(x=>isKnown(state,x))||!arr(w.requires).every(x=>isKnown(state,x)))return false;
  }else{
   if(!root.BG3P9Campaign?.gate)return false;try{if(root.BG3P9Campaign.gate(entry,state)!==true)return false}catch{return false}
  }
 }
 if(arr(w.at).length&&!arr(w.at).some(x=>where.ids.has(x)))return false;
 if(scope==='secret')return moduleBound&&(where.chult||arr(w.at).some(x=>where.ids.has(x)))&&(arr(w.requires).length>0||arr(w.at).length>0);
 if(scope==='campaign')return moduleBound&&(where.chult||arr(w.at).some(x=>where.ids.has(x)));
 const refs=arr(entry.refs),keys=arr(entry.keys).filter(x=>txt(x).trim().length>=2);
 const match=keys.some(k=>canon(input).includes(canon(k)));
 if(scope==='region')return where.chult||strongQuery.test(input);
 if(scope==='place')return where.chult&&(refs.some(x=>where.ids.has(x))||arr(w.at).some(x=>where.ids.has(x)))||!where.chult&&!arr(w.at).length&&strongQuery.test(input)&&match;
 if(scope==='person')return (where.chult||strongQuery.test(input)||crossRegionQuery.test(input))&&match;
 if(scope==='origin')return where.chult&&match||strongQuery.test(input)&&match;
 return false;
}
function select(data,state,input,opts={}){const where=local(state,data),source=arr(data.entries);const rows=source.filter(e=>enabled(e,state,where,txt(input),opts)).sort((a,b)=>{const score=r=>r.scope==='secret'?6:r.scope==='campaign'?5:r.scope==='place'?4:r.scope==='person'?3:r.scope==='origin'?2:1;return score(b)-score(a)||a.uid-b.uid});
 let n=0,out=[];for(const r of rows){const body=txt(r.content);if(!body||body.length>12000)continue;if(n+body.length>8000||out.length>=6)continue;out.push(r);n+=body.length}return out;
}
function applyRows(lores,book,data,state,input,opts={}){const selected=select(data,state,input,opts),active=new Set(selected.map(x=>x.uid)),ids=new Set(arr(data.entries).map(x=>x.uid));let base=null;
 for(const list of [lores.characterLore,lores.globalLore,lores.chatLore,lores.personaLore])if(Array.isArray(list)){for(let i=0;i<list.length;i++){const r=list[i];if(r?.world!==book)continue;let id=Number(r.uid??r.id);if(ids.has(id)||id>=940000&&r.extensions?.source_id?.startsWith('p9.wb.'))list[i]={...r,disable:true,constant:false,content:''};else if(id===1003&&!r.disable&&base===null)base=[list,i];}}
 const where=local(state,data),free=state?.拓展?.费伦自由纪,eligible=where.chult&&free?.mode==='faerun_free'&&free?.mode_locked===true&&!opts.extra&&!opts.localCombat&&!opts.pending&&!state?.当前遭遇?.战斗中;
 const current=eligible?arr(data.places).filter(x=>where.ids.has(x.id)&&x.summary).sort((a,b)=>a.id.startsWith('PN')&&!b.id.startsWith('PN')?-1:0)[0]:null;
 let localText='';if(current){const time=String(state?.世界与场景?.具体时间?.钟点??''),hour=Number(time.slice(0,2)),phase=Number.isFinite(hour)&&time?hour>=6&&hour<19?current.day:current.night:'';const names=arr(data.actors).filter(x=>arr(current.people).includes(x.id)&&arr(x.places).includes(current.id)),publicPeople=names.filter(x=>[x.name,...arr(x.aliases)].some(y=>canon(y).length>=2&&canon(input).includes(canon(y))));localText=['【当前所在：'+current.name+'】',current.summary,phase,current.access,names.length?'可接洽人物：'+names.map(x=>x.name).slice(0,4).join('、')+'（以实际在场或可联系为准）':'',...publicPeople.slice(0,2).map(x=>x.name+'：'+(x.offer??'')),arr(current.actions).length?'可选举动：'+arr(current.actions).slice(0,3).map(x=>x.label).join('、')+'。不是强制任务，不自动执行。':''].filter(Boolean).join('\n').slice(0,1800);}
 const crossMem=(!where.chult&&free?.mode==='faerun_free'&&free?.mode_locked===true&&!opts.extra&&!opts.localCombat&&!opts.pending&&!state?.当前遭遇?.战斗中)?buildCrossRegionMemory(state,input):'';
 if(base&&(localText||crossMem||selected.length)){const [list,i]=base,r=list[i],chunk=[localText,crossMem,...selected.map(x=>'【'+x.title+'】\n'+x.content)].filter(Boolean).join('\n\n');list[i]={...r,content:r.content+'\n\n【楚尔特·本轮资料】\n'+chunk};}return {selected:[...active],injected:!!base&&!!(localText||crossMem||selected.length),crossRegionMemory:!!crossMem};
}
async function routeLore(lores,book,state,input,opts={}){if(opts.extra||opts.localCombat||opts.pending||state?.当前遭遇?.战斗中)return applyRows(lores,book,{entries:[]},state,input,opts);
 // Request compact records when in Chult, querying Chult, active module, OR referencing cross-region memory (fostered beasts/guides/contracts/discoveries).
 const a=local(state,{places:[]}),progress=root.BG3P9Campaign?.view?.(state);const moduleActive=!!progress?.active||progress?.status==='active'||arr(progress?.modules).some(m=>m.status==='active');
 const cross=hasCrossRegionMemory(state,input);
 if(!a.chult&&!strongQuery.test(txt(input))&&!moduleActive&&!cross)return applyRows(lores,book,{entries:[]},state,input,opts);
 if(a.chult||strongQuery.test(txt(input))||moduleActive){
  try{const data=await root.BG3ResourceLoader.loadJson('data/p9-lore.json');return applyRows(lores,book,data,state,input,opts)}catch{return applyRows(lores,book,{entries:[]},state,input,opts)}
 }
 // Cross-region recall uses ONLY lightweight personal memory without loading the whole Chult lore book!
 return applyRows(lores,book,{entries:[]},state,input,opts);
}
const api=Object.freeze({local,enabled,select,applyRows,routeLore,regionDiscoveries,isKnown,sanitizeForDisplay,hasCrossRegionMemory,buildCrossRegionMemory});root.BG3P9Lore=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
