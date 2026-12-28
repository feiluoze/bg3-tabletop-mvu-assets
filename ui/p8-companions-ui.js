/* P8.1 万兽旅伴 · 精修界面（深色奇幻与暖金风格、按需图鉴、自由创造、画像上传、龙蛋孵化） */
;(function(root){'use strict';
const rels=['戒备','熟悉','信任','亲近','羁绊'];
const arr=v=>Array.isArray(v)?v:[];
const txt=v=>typeof v==='string'?v.trim():'';
const locText=r=>{
 const base=[r.location?.region,r.location?.place].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(' · ');
 if(r.assignment==='寄养'&&r.boarding?.facility)return r.boarding.facility+(base?'（'+base+'）':'');
 return base||'行踪待记';
};
const speciesDisplay=r=>{
 if(r.speciesName)return r.speciesName;
 const sp=root.BG3P8Companions?.species?.(r.speciesId);
 if(sp?.name)return sp.name;
 if(r.egg)return r.egg.hatched?(r.egg.bloodline||'真龙')+'幼龙':(r.egg.bloodline||'真龙')+'龙蛋';
 return r.reference?'原系统旅伴':'自创生灵';
};
const fallbackGlyph=r=>{
 if(r.egg&&!r.egg.hatched)return '❖';
 if(arr(r.movement).includes('飞行'))return '◈';
 if(arr(r.movement).includes('水行'))return '≈';
 if(arr(r.roles).includes('骑乘'))return '♞';
 return '✦';
};
// Default art represents a species; never store it in an individual's save.
// Resolve the actual immutable loader PRIMARY_BASE/FALLBACK_BASE.
const P8_ART_IDS=new Set('dog cat raven owl ferret rat pony riding-horse warhorse mule donkey mastiff wolf boar bear panther hawk owlbear riding-lizard giant-spider giant-bat giant-rat deep-rothe steeder hippogriff griffon pegasus giant-eagle giant-seahorse dolphin'.split(' ').map(id=>'p8.'+id));
const P8_BANNERS=new Set(Array.from({length:8},(_,i)=>'P8B0'+(i+1)));
function resourceUrls(path,explicitCustom=false){
 if(typeof path!=='string'||!path||path.includes('..')||!(explicitCustom&&/^art\/[A-Za-z0-9_./-]+\.(?:webp|png|jpe?g|gif)$/iu.test(path)||(/^(?:art\/p8\/(?:[a-z0-9-]+|banners\/P8B0[1-8])\.webp|assets\/portraits\/npc\/(?:scratch|owlbear-cub)\.webp)$/u.test(path))))return [];
 const loader=root.BG3ResourceLoader;
 if(typeof loader?.buildUrls==='function'){try{const xs=loader.buildUrls(path);if(Array.isArray(xs)&&xs.length)return [...new Set(xs.filter(x=>typeof x==='string'&&/^https?:\/\//u.test(x)))];}catch{}}
 const bases=[loader?.PRIMARY_BASE,loader?.FALLBACK_BASE,root.__P7E_ASSET_BASE];
 return [...new Set(bases.filter(x=>typeof x==='string'&&/^https?:\/\//u.test(x)).map(b=>b.replace(/\/+$/u,'')+'/'+path))];
}
function safeUploadedPortrait(value){
 const v=txt(value);
 if(!v||v.length>65000)return [];
 if(/^data:image\/(?:webp|jpeg|png|gif);base64,[A-Za-z0-9+/=]+$/u.test(v))return [v];
 // Only a URL explicitly saved by the player, never an arbitrary link from model output.
 if(/^https?:\/\/\S+$/iu.test(v)){try{const u=new URL(v);return u.username||u.password?[]:[u.href];}catch{return [];}}
 if(/^art\//u.test(v))return resourceUrls(v,true);
 return [];
}
function portraitUrls(r){
 const urls=safeUploadedPortrait(r?.portrait);
 const own=root.BG3P8Links?.portraitPath?.(r);
 if(own)urls.push(...resourceUrls(own));
 if(P8_ART_IDS.has(r?.speciesId)){
  const rel=root.BG3P8Links?.speciesArtPath?.(r.speciesId)||('art/p8/'+r.speciesId.slice(3)+'.webp');
  urls.push(...resourceUrls(rel));
 }
 return [...new Set(urls)];
}
const portraitChains=new Map();
function portraitUrl(r){
 const xs=portraitUrls(r);
 if(xs.length){if(portraitChains.size>100)portraitChains.clear();portraitChains.set(xs[0],xs);}
 return xs[0]||'';
}
function applyImage(img,urls,onLoaded=()=>{},onFailed=()=>img.remove()){
 const list=Array.isArray(urls)?urls:(portraitChains.get(urls)||[urls]);
 let i=0;img.loading='lazy';img.decoding='async';
 const next=()=>{while(i<list.length&&!list[i])i++;if(i<list.length)img.src=list[i++];else{img.onerror=null;onFailed();}};
 img.onload=()=>onLoaded();img.onerror=next;next();return img;
}
function artPortrait(doc,r,large=false){
 const wrap=doc.createElement('div');wrap.className='p8-portrait'+(large?' is-large':'');
 const fallback=doc.createElement('span');fallback.className='p8-portrait-glyph';fallback.textContent=fallbackGlyph(r);fallback.setAttribute('aria-hidden','true');wrap.append(fallback);
 const urls=portraitUrls(r);
 if(urls.length){const img=doc.createElement('img');img.alt=r?.name||r?.speciesName||'';wrap.append(img);applyImage(img,urls,()=>{fallback.hidden=true;},()=>{img.remove();fallback.hidden=false;});}
 return wrap;
}
function artBanner(doc,id,title=''){
 const box=doc.createElement('div');box.className='p8-scene';box.dataset.p8Banner=id;
 if(title){const cap=doc.createElement('span');cap.className='p8-scene-caption';cap.textContent=title;box.append(cap);}
 const urls=P8_BANNERS.has(id)?resourceUrls('art/p8/banners/'+id+'.webp'):[];
 if(urls.length){const img=doc.createElement('img');img.alt='';img.setAttribute('aria-hidden','true');box.prepend(img);applyImage(img,urls,()=>{},()=>{box.hidden=true;});}else box.hidden=true;
 return box;
}
// An optional, lazily hydrated picker; choosing art does not confirm ownership.
function createOpeningPicker(doc,selected,onChange){
 const rootBox=doc.createElement('div');rootBox.className='p8-opening-picker';
 const label=doc.createElement('label');label.textContent='生灵种类（可选）';const select=doc.createElement('select');select.setAttribute('aria-label','生灵种类');
 const preview=doc.createElement('div');preview.className='p8-opening-preview';preview.hidden=true;label.append(select);rootBox.append(label,preview);
 function initOptions(cat){
  select.replaceChildren();
  const custom=doc.createElement('option');custom.value='';custom.textContent='自由描述 / 自创生灵';select.append(custom);
  for(const sp of cat){if(!root.BG3P8Links?.templateIds?.().includes(sp.id))continue;const option=doc.createElement('option');option.value=sp.id;option.textContent=sp.name;select.append(option);}
  if(root.BG3P8Links?.templateIds?.().includes(selected)&&!Array.from(select.options).some(x=>x.value===selected)){const old=doc.createElement('option');old.value=selected;old.textContent='已选生灵';select.append(old);}
  select.value=root.BG3P8Links?.templateIds?.().includes(selected)?selected:'';
 }
 let data=arr(root.BG3P8Links?.species?.()??[]);
 function sync(){
  preview.replaceChildren();const sp=data.find(x=>x.id===select.value);
  preview.hidden=!sp;
  if(!preview.hidden){const portrait=artPortrait(doc,{speciesId:select.value,name:sp?.name||'所选生灵'});const text=doc.createElement('div');const name=doc.createElement('strong');name.textContent=sp?.name||'已选生灵';text.append(name);if(sp?.temper){const p=doc.createElement('p');p.textContent=sp.temper;text.append(p);}if(P8_ART_IDS.has(select.value))preview.append(portrait);preview.append(text);}
 }
 initOptions(data);sync();
 select.onchange=()=>{selected=select.value;sync();onChange(selected);};
 let loading=null;const load=()=>loading??(loading=(async()=>{try{await root.BG3P8Links?.loadCatalog?.();if(!rootBox.isConnected)return;data=arr(root.BG3P8Links?.species?.()??[]);initOptions(data);sync();}catch{}finally{loading=null;}})());
 select.addEventListener('focus',load,{once:true});rootBox.loadCatalog=load;
 return rootBox;
}
function compressImageFile(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onerror=()=>reject(Error('无法读取所选图片。'));
  reader.onload=()=>{
   const img=new Image();
   img.onerror=()=>reject(Error('图片格式不受支持。'));
   img.onload=()=>{
    const max=256,scale=Math.min(1,max/Math.max(img.width||1,img.height||1));
    const w=Math.max(1,Math.round(img.width*scale)),h=Math.max(1,Math.round(img.height*scale));
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    canvas.getContext('2d').drawImage(img,0,0,w,h);
    let url=canvas.toDataURL('image/webp',0.82);
    if(!url.startsWith('data:image/webp')||url.length>60000)url=canvas.toDataURL('image/jpeg',0.78);
    if(url.length>64000)reject(Error('图片过大，请换一张更轻量的图片。'));
    else resolve(url);
   };
   img.src=String(reader.result);
  };
  reader.readAsDataURL(file);
 });
}

function mount(container,host){
 const doc=container.ownerDocument, state=host.read(), C=root.BG3P8Companions;
 if(!C||!state?.主角)return;
 let current=C.read(state), rows=arr(current.rows), writable=host.writable();
 const el=(tag,cl,text)=>{const x=doc.createElement(tag);if(cl)x.className=cl;if(text!=null)x.textContent=text;return x;};
 const btn=(label,fn,cl='',disabled=false)=>{const b=el('button','p8-btn '+cl,label);b.type='button';b.disabled=disabled;b.onclick=fn;return b;};
 const field=(parent,label,type='input',value='')=>{const l=el('label','p8-field',label),x=el(type);x.value=value;x.maxLength=type==='textarea'?600:120;l.append(x);parent.append(l);return x;};
 const select=(parent,label,opts,value)=>{const x=field(parent,label,'select');for(const v of opts){const o=el('option','',typeof v==='string'?v:v.label);o.value=typeof v==='string'?v:v.value;x.append(o);}x.value=value??(typeof opts[0]==='string'?opts[0]:opts[0]?.value);return x;};

 const parent=container;parent.replaceChildren();
 const banner=el('header','p8-banner');
 const heroArt=artBanner(doc,'P8B01');heroArt.classList.add('is-cover');
 const bcopy=el('div','p8-banner-copy');
 bcopy.append(el('span','p8-kicker','剑湾手札 · 万兽旅伴'),el('h3','','生灵伙伴'));
 const activeCount=rows.filter(r=>r.assignment==='随行').length;
 const restingCount=rows.filter(r=>['留驻','寄养'].includes(r.assignment)).length;
 const summaryParts=[];
 if(activeCount)summaryParts.push(`${activeCount} 位随行`);
 if(restingCount)summaryParts.push(`${restingCount} 位留驻寄养`);
 bcopy.append(el('p','',summaryParts.length?summaryParts.join(' · '):'记下与你同行的生灵、坐骑与龙蛋'));
 const bActions=el('div','p8-banner-actions');
 bActions.append(btn('生灵图鉴',()=>compendium(),''),btn('添加生灵',()=>editor(null),'is-gold',!writable));
 banner.append(heroArt,bcopy,bActions);
 parent.append(banner);

 const notice=el('p','p8-notice');notice.role='status';notice.hidden=true;parent.append(notice);
 let activeDialog=null;
 function flash(m){const target=activeDialog?.querySelector('.p8-dialog-notice')||notice;target.textContent=m;target.hidden=false;}

 async function commit(action){
  try{
   if(!host.writable())throw Error('请在最新手札中操作。');
   await host.commit(f=>{
    const z=C.apply(f,{...action,revision:C.read(f).revision},{confirmed:true,source:'manual'});
    if(!z?.ok)throw Error(z?.error||'无法完成此安排。');
    return z.state;
   });
   host.repaint();return true;
  }catch(e){flash(e.message);return false;}
 }
 function draft(text){try{host.draft(text);}catch(e){flash(e.message);}}
 function dialog(title,fn,wide=false){
  const d=el('dialog','p8-dialog'+(wide?' is-wide':''));
  const head=el('header','p8-dialog-head');
  head.append(el('h3','',title),btn('关闭',()=>d.close()));
  const body=el('div','p8-dialog-body');const dn=el('p','p8-notice p8-dialog-notice');dn.role='status';dn.hidden=true;
  d.append(head,dn,body);doc.body.append(d);activeDialog=d;
  d.addEventListener('close',()=>{d.remove();if(activeDialog===d)activeDialog=null;},{once:true});
  fn(body,d);d.showModal();return d;
 }

 function buildPortraitEl(r,large=false){return artPortrait(doc,r,large);}

 // ===== Compendium & Free Creation Browser =====
 async function compendium(){
  try{await root.BG3P8Links?.loadCatalog?.();}catch{}
  const cat=arr(root.BG3P8Links?.species?.()??[]);
  const savedTpls=arr(C.raw(host.read()).templates);
  dialog('生灵图鉴与自建模板',(body,d)=>{
   body.append(artBanner(doc,'P8B02'));
   const bar=el('div','p8-comp-bar');
   const search=el('input','p8-search');search.type='search';search.placeholder='搜索物种、习性或栖息地…';
   bar.append(search,btn('自由创造新生物',()=>{d.close();editor(null,{freeCreate:true});},'is-gold',!writable));
   body.append(bar);
   const cats=[
    {id:'all',label:'全部'},
    {id:'land',label:'陆行坐骑'},
    {id:'airwater',label:'飞行与水生'},
    {id:'underdark',label:'幽暗地域'},
    {id:'ally',label:'伴侣与侦察'},
    ...(savedTpls.length?[{id:'templates',label:'我的模板'}]:[])
   ];
   let activeCat='all';
   const pills=el('div','p8-pills');
   const listBox=el('div','p8-comp-list');
   function renderList(){
    listBox.replaceChildren();
    const q=search.value.trim().toLowerCase();
    if(activeCat==='templates'){
     for(const tp of savedTpls){
      if(q&&!`${tp.name} ${tp.speciesName} ${tp.customTraits}`.toLowerCase().includes(q))continue;
      const item=el('article','p8-comp-item');
      const top=el('div','p8-comp-mast');top.append(buildPortraitEl(tp),el('h4','',tp.name+(tp.speciesName?' · '+tp.speciesName:'')));item.append(top);
      if(tp.appearance||tp.customTraits)item.append(el('p','',tp.appearance||tp.customTraits));
      const acts=el('div','p8-dialog-actions');
      acts.append(btn('以此创建',()=>{d.close();editor(null,{template:tp});},'is-gold',!writable));
      acts.append(btn('删除模板',async()=>{if(await commit({type:'deleteTemplate',templateId:tp.id}))d.close();},'',!writable));
      item.append(acts);listBox.append(item);
     }
     if(!listBox.children.length)listBox.append(el('p','p8-empty','暂无匹配的自定义模板。'));
     return;
    }
    const filtered=cat.filter(sp=>{
     if(q&&!`${sp.name} ${arr(sp.aliases).join(' ')} ${sp.temper} ${arr(sp.places).join(' ')}`.toLowerCase().includes(q))return false;
     if(activeCat==='land')return sp.ride!=='不可'&&arr(sp.movement).includes('陆行')&&!arr(sp.movement).includes('飞行');
     if(activeCat==='airwater')return arr(sp.movement).includes('飞行')||arr(sp.movement).includes('水行');
     if(activeCat==='underdark')return /幽暗|魔索|骑蜥|骑蛛|洛斯|巨蝙蝠|巨蜘蛛/u.test(sp.name+sp.conditions+arr(sp.places).join(''));
     if(activeCat==='ally')return sp.ride==='不可';
     return true;
    });
    for(const sp of filtered){
     const item=el('article','p8-comp-item');
     const mast=el('div','p8-comp-mast');mast.append(buildPortraitEl({...sp,speciesId:sp.id}));
     const head=el('div','p8-comp-head');
     head.append(el('h4','',sp.name));if(arr(sp.roles).length)head.append(el('span','p8-pill-tag',arr(sp.roles).join(' · ')));
     head.append(el('p','p8-comp-meta',arr(sp.movement).join(' / ')+(sp.ride==='通常可'?' · 可骑乘':sp.ride==='看条件'?' · 可训练骑乘':'')));mast.append(head);item.append(mast);
     item.append(el('p','p8-comp-temper',sp.temper));
     const det=el('details','p8-comp-det');
     det.append(el('summary','','查看习性与本领'));
     if(sp.approach)det.append(el('p','','亲近方式：'+sp.approach));
     if(arr(sp.talents).length)det.append(el('p','','拿手本领：'+sp.talents.join('；')));
     if(sp.growth)det.append(el('p','','成长特点：'+sp.growth));
     if(sp.conditions)det.append(el('p','','条件说明：'+sp.conditions));
     item.append(det);
     const acts=el('div','p8-dialog-actions');
     acts.append(btn('以此登记伙伴',()=>{d.close();editor(null,{speciesId:sp.id});},'is-gold',!writable));
     item.append(acts);
     listBox.append(item);
    }
    if(!listBox.children.length)listBox.append(el('p','p8-empty','没有找到符合条件的生灵，可直接点上方「自由创造新生物」。'));
   }
   for(const c of cats){
    const pb=el('button','p8-pill'+(c.id==='all'?' is-active':''),c.label);pb.type='button';
    pb.onclick=()=>{activeCat=c.id;for(const x of pills.children)x.classList.toggle('is-active',x===pb);renderList();};
    pills.append(pb);
   }
   search.oninput=renderList;
   body.append(pills,listBox);renderList();
  },true);
 }

 // ===== Add / Edit / Free-Create Companion Dialog =====
 async function editor(r,initOpts={}){
  if(!r){try{await root.BG3P8Links?.loadCatalog?.();}catch{}}
  const tpl=initOpts.template||null;
  dialog(r?'编辑伙伴档案':(initOpts.freeCreate?'自由创造生灵':'添加生灵'),(body,d)=>{
   body.append(artBanner(doc,'P8B03'));
   const name=field(body,'称呼','input',r?.name||tpl?.name||'');name.placeholder='给它取个名字';
   const cat=arr(root.BG3P8Links?.species?.()??[]);
   let opts=null;
   if(!r&&cat.length){
    const l=el('label','p8-field','物种（可选）');
    opts=el('select');
    const o=el('option','','自创生灵');o.value='';opts.append(o);
    for(const a of cat){const x=el('option','',a.name);x.value=a.id;opts.append(x);}
    if(initOpts.speciesId)opts.value=initOpts.speciesId;
    l.append(opts);body.append(l);
    const preview=el('div','p8-template-preview');preview.hidden=true;
    const syncPreview=()=>{
     const sp=cat.find(x=>x.id===opts.value);
     preview.replaceChildren();preview.hidden=!sp;
     if(sp){const text=el('div');text.append(el('strong','',sp.name),el('p','',arr(sp.roles).join(' · ')+' · '+arr(sp.movement).join('/')),el('p','',sp.temper||''));preview.append(buildPortraitEl({speciesId:sp.id,name:sp.name}),text);}
    };
    opts.onchange=syncPreview;syncPreview();
    body.append(preview);
   }
   const spName=field(body,'物种称呼（自创可填，如星光马、蘑菇）','input',r?.speciesName||tpl?.speciesName||'');if(r?.reference)spName.closest('label').hidden=true;
   const syncCustomName=()=>{if(!r)spName.closest('label').hidden=!!opts?.value;};syncCustomName();opts?.addEventListener('change',syncCustomName);
   const appear=field(body,'外貌特征（可选）','input',r?.appearance||tpl?.appearance||'');
   appear.placeholder='例如：黑鳞金瞳、星光凝成的骏马、伞盖带斑点的小蘑菇';
   const intro=field(body,'来历与约定（可选）','textarea',r?.agreement||r?.history||'');
   intro.placeholder='例如：在森林救下的幼年狮鹫，喜欢守在营火旁。';
   const traits=field(body,'特殊设定或能力（可选）','textarea',r?.customTraits||tpl?.customTraits||'');if(r?.reference)traits.closest('label').hidden=true;
   traits.placeholder='例如：只会模仿门铃声；或仅在夜间现身的星光造物。';

   // Portrait upload + preview
   let portraitVal=r?.portrait||'';
   const pBox=el('div','p8-portrait-picker');
   const pLabel=el('span','p8-field-label','个体画像（可选）');
   const pRow=el('div','p8-portrait-row');
   const fileIn=doc.createElement('input');fileIn.type='file';fileIn.accept='image/*';fileIn.className='p8-file-input';
   const pStatus=el('span','p8-muted',portraitVal?'已设置自定义画像':'使用现有生灵画像');const uploadPreview=el('div','p8-upload-preview');
   const updatePic=()=>{uploadPreview.hidden=false;uploadPreview.replaceChildren(buildPortraitEl({...r,portrait:portraitVal,speciesId:opts?.value||r?.speciesId,name:name.value||r?.name||'预览'}));};
   fileIn.onchange=async()=>{
    const f=fileIn.files?.[0];if(!f)return;
    try{portraitVal=await compressImageFile(f);pStatus.textContent='已准备自定义画像';updatePic();}catch(e){flash(e.message);}
   };
   const clearPic=btn('恢复默认画像',()=>{portraitVal='';fileIn.value='';pStatus.textContent='已恢复默认显示';updatePic();});
   pRow.append(uploadPreview,fileIn,clearPic);pBox.append(pLabel,pRow,pStatus);body.append(pBox);if(r||portraitVal){updatePic();}else uploadPreview.hidden=true;
   opts?.addEventListener('change',()=>{if(portraitVal)updatePic();});

   const rel=select(body,'关系',rels,r?.relationship||'熟悉');
   const own=r?null:select(body,'身份',['拥有','暂借','租借','独立'],'拥有');
   let terms,days,fee;
   if(own){
    terms=el('details','p8-archive');terms.append(el('summary','','租借约定'));
    days=field(terms,'租期（天）','input','1');days.type='number';days.min='1';days.max='365';
    fee=field(terms,'费用（金币）','input','0');fee.type='number';fee.min='0';
    terms.hidden=true;own.onchange=()=>{terms.hidden=own.value!=='租借';terms.open=!terms.hidden;};
    body.append(terms);
   }
   let autoCombat=null;
   if(!r){
    const acL=el('label','p8-check'),acI=el('input');acI.type='checkbox';
    acL.append(acI,doc.createTextNode('同时根据设定生成基础战斗资料（普通宠物可不勾）'));
    body.append(acL);autoCombat=acI;
   }

   const a=el('div','p8-dialog-actions');
   a.append(btn('交给故事',()=>{
    draft(r?`我想与${r.name}谈谈它的经历与约定：${intro.value||'请根据已有事实补白，不改动已锁定内容。'}`:`我想结识一位叫${name.value||'尚未取名'}的生灵${spName.value?'（'+spName.value+'）':''}。${appear.value?appear.value+'。':''}${intro.value||traits.value} 请根据当前场景自然描写相遇与约定。`);
    d.close();
   }));
   if(!r){
    a.append(btn('存为模板',async()=>{
     if(!name.value.trim()&&!spName.value.trim()){name.focus();return;}
     await commit({type:'saveTemplate',name:name.value||spName.value,speciesName:spName.value,appearance:appear.value,customTraits:traits.value});
    },'',!writable));
   }
   a.append(btn(r?'保存档案':'加入旅途',async()=>{
    if(!name.value.trim()){name.focus();return;}
    const curr=host.read(),sc=curr.世界与场景??{},sp=cat.find(x=>x.id===opts?.value);
    const def=C.speciesDefaults?.(sp?.id);
    const action=r
     ?{type:'edit',id:r.id,patch:{name:name.value,appearance:appear.value,portrait:portraitVal,agreement:intro.value,relationship:rel.value,...(!r.reference?{speciesName:spName.value,customTraits:traits.value}:{})}}
     :{
      type:'add',name:name.value,speciesName:spName.value||sp?.name||'',appearance:appear.value,customTraits:traits.value,portrait:portraitVal,
      agreement:intro.value,history:intro.value,relationship:rel.value,ownership:own.value,permission:own.value==='拥有',assignment:'随行',
      location:{region:sc.当前区域||'',place:sc.当前地点||'',placeId:root.BG3P7Bridge?.actual?.(curr)?.placeId||''},
      ...(sp?{speciesId:sp.id,roles:sp.roles,movement:sp.movement,ride:sp.ride,conditions:sp.conditions,bodySize:def?.bodySize||'',capacity:def?.capacity||0,maxLoad:def?.maxLoad||0}:(tpl?{roles:tpl.roles,movement:tpl.movement,ride:tpl.ride,bodySize:tpl.bodySize,capacity:tpl.capacity,maxLoad:tpl.maxLoad,conditions:tpl.conditions}:{}))
     };
    if(!r&&autoCombat?.checked){
     const prof=C.generateCombatProfile(action,{source:'已确认档案'});
     action.combat=prof;action.health={maxHp:prof.maxHp,hp:prof.maxHp,tempHp:0,status:'standing'};
     action.roles=[...new Set([...arr(action.roles),'陪伴','协战'])];
    }
    if(!r&&own.value==='租借'){
     const start=C.clock(curr),end=Number(days.value),cost=Number(fee.value),id='p8-rental-'+crypto.randomUUID();
     if(start==null||!Number.isInteger(end)||end<1||end>365||!Number.isInteger(cost)||cost<0){flash('请填写有效的租期与费用。');return;}
     action.permission=true;action.fee=cost;action.eventId=id;
     action.lease={startMinute:start,dueMinute:start+1440*end,returnLocation:C.actual(curr),feeReceiptId:id};
    }
    if(await commit(action))d.close();
   },'is-gold',!writable));
   body.append(a);
  });
 }

 // ===== Details Dialog =====
 function details(r){
  dialog(r.name,(body,d)=>{
   const top=el('div','p8-detail-top');
   top.append(buildPortraitEl(r,true));
   const info=el('div');
   info.append(el('p','p8-species-line',speciesDisplay(r)+(r.stage?' · '+r.stage:'')));
   info.append(el('p','p8-loc',locText(r)));
   const badges=el('div','p8-badges');
   badges.append(el('span','p8-badge',r.assignment),el('span','p8-badge',r.ownership),el('span','p8-badge',r.relationship));
   if(r.delegatedTo)badges.append(el('span','p8-badge is-accent','交付：'+r.delegatedTo));
   info.append(badges);top.append(info);body.append(top);

   if(r.appearance)body.append(el('p','p8-description','外貌：'+r.appearance));
   if(r.agreement||r.history)body.append(el('p','p8-description',r.agreement||r.history));
   if(r.customTraits)body.append(el('p','p8-description','特别之处：'+r.customTraits));
   if(r.growth)body.append(el('p','p8-description','成长记录：'+r.growth));

   // Dragon egg incubation only for an existing recorded egg.
   if(!r.egg&&!r.reference&&writable&&(r.stage==='蛋'||/龙蛋|兽卵|生灵之卵/u.test(r.speciesName||'')||/龙蛋|兽卵/u.test(r.name||''))){
    const setup=el('div','p8-egg-box');setup.append(artBanner(doc,'P8B07'),el('p','p8-muted','这枚卵尚未安排孵育。'),btn('安排孵育',async()=>{if(await commit({type:'egg',id:r.id}))d.close();}));body.append(setup);
   }
   if(r.egg){
    const box=el('div','p8-egg-box');box.append(artBanner(doc,'P8B07'));
    box.append(el('h4','',r.egg.hatched?'已孵化 · '+r.egg.bloodline:'龙蛋孵育 · '+r.egg.bloodline));
    const bar=el('div','p8-progress');const fill=el('div','p8-progress-fill');fill.style.width=Math.min(100,r.egg.progress)+'%';bar.append(fill);
    box.append(bar,el('p','p8-muted',`进度 ${r.egg.progress}% · 环境：${r.egg.environment||'待定'} · 照料者：${r.egg.caretaker||'主角'}`));
    if(r.egg.condition)box.append(el('p','p8-muted','孵化条件：'+r.egg.condition));
    if(!r.egg.hatched&&!r.reference&&writable){
     const eActs=el('div','p8-dialog-actions');
     eActs.append(btn('剧情/魔力催孵',()=>{draft(`我照料${r.name}（${r.egg.bloodline}龙蛋），请结合当前环境与时间描写孵化进展。`);d.close();}));
     if(r.egg.progress>=100)eActs.append(btn('破壳孵化',async()=>{if(await commit({type:'egg',id:r.id,hatch:true}))d.close();},'is-gold'));
     box.append(eActs);
    }
    if(!r.reference&&writable){
     const floor=host.read(),linked=arr(root.BG3P8Links?.project?.(floor)).filter(x=>x.linkId==='myth.dragon'&&x.nativeRef&&x.stage===r.stage&&!arr(C.raw(floor).rows).some(y=>y.id!==r.id&&y.nativeRef===x.nativeRef));
     if(r.nativeRef){const n=root.BG3P8Links?.dragonResident?.(floor,r.nativeRef);if(n)box.append(el('p','p8-muted','龙巢档案：'+n.name+' · '+n.location));}
     else if(linked.length){
      const d=el('details','p8-archive');d.append(el('summary','','关联龙巢已有个体'));
      const sel=select(d,'龙巢居民',[{value:'',label:'请选择'},...linked.map(x=>({value:x.nativeRef,label:x.name+' · '+(x.location?.place||'龙巢')}))],'');
      d.append(btn('关联档案',async()=>{if(!sel.value)return;if(await commit({type:'bindNativeEgg',id:r.id,nativeRef:sel.value}))flash('已关联龙巢档案。');}));
      box.append(d);
     }
    }
    body.append(box);
   }

   // Health & Combat summary (no meaningless zeros)
   if(r.health){
    const stMap={standing:'健康',down:'倒地',stable:'稳定',dead:'已亡',retreated:'暂退'};
    body.append(el('p','p8-muted',`当前状态：${stMap[r.health.status]||r.health.status}（生命 ${r.health.hp}/${r.health.maxHp}）`));
   }

   const skills=arr(r.skills).map(s=>typeof s==='string'?s:s?.name).filter(Boolean);
   if(skills.length)body.append(el('h4','','已学会的本领'),el('p','',skills.join(' · ')));

   if(r.habits&&(arr(r.habits.likes).length||arr(r.habits.fears).length||arr(r.habits.bonds).length)){
    body.append(el('h4','','习性与偏好'));
    if(arr(r.habits.likes).length)body.append(el('p','p8-muted','喜欢：'+r.habits.likes.join('、')));
    if(arr(r.habits.fears).length)body.append(el('p','p8-muted','忌惮：'+r.habits.fears.join('、')));
    if(arr(r.habits.bonds).length)body.append(el('p','p8-muted','协作习惯：'+r.habits.bonds.join('、')));
   }

   const memories=arr(r.memories);
   if(memories.length){
    body.append(el('h4','','重要记忆'));
    for(const m of memories){
     const line=el('div','p8-mem');
     line.append(el('p','',typeof m==='string'?m:m.text||''));
     if(m?.id)line.append(
      btn(m.locked?'解锁':'锁定',async()=>{if(await commit({type:'memory',id:r.id,op:m.locked?'unlock':'lock',memoryId:m.id}))d.close();},'',!writable),
      btn('删除',async()=>{if(await commit({type:'memory',id:r.id,op:'delete',memoryId:m.id}))d.close();},'',!writable||m.locked)
     );
     body.append(line);
    }
   }
   const memory=field(body,'记下一段经历','textarea');memory.placeholder='值得以后记住的片段';
   body.append(btn('记入手札',async()=>{if(memory.value.trim()&&await commit({type:'memory',id:r.id,op:'add',text:memory.value}))d.close();},'',!writable));

   // Field locking toggle
   if(writable){
    const lockDet=el('details','p8-archive');lockDet.append(el('summary','','锁定重要档案'));
    const lockGrid=el('div','p8-options');
    const lockFields=r.reference?[['name','称呼'],['relationship','关系'],['history','来历']]:[['name','称呼'],['relationship','关系'],['appearance','外貌'],['history','来历'],['customTraits','特殊设定']];
    for(const [fk,fl] of lockFields){
     const locked=arr(r.locks).includes(fk);
     lockGrid.append(btn((locked?'已锁：':'锁定：')+fl,async()=>{if(await commit({type:'lock',id:r.id,field:fk,locked:!locked}))d.close();},locked?'is-gold':''));
    }
    lockDet.append(lockGrid);body.append(lockDet);
   }

   const x=el('div','p8-dialog-actions');
   x.append(btn('编辑档案',()=>{d.close();editor(r);},'',!writable));
   if(!r.reference)x.append(btn('本领与骑战',()=>{d.close();abilities(r);},'',!writable));
   if(r.ownership==='租借'||r.ownership==='暂借'){
    x.append(btn('安排归还',async()=>{
     const st=host.read(),here=C.actual(st);
     if(r.lease&&C.sameLocation(here,r.location)&&C.sameLocation(here,r.lease.returnLocation)&&!r.reference){
      if(await commit({type:'return',id:r.id}))d.close();
     }else{draft(`我想把${r.name}归还给原来的主人，请按已有约定与实际所在处办理。`);d.close();}
    }));
   }else if(r.ownership==='拥有'&&!r.reference){
    x.append(btn('商量放归',()=>{draft(`我想为${r.name}寻找合适的栖息地，尊重它的意愿再决定是否放归。`);d.close();}));
   }
   body.append(x);
  });
 }

 // ===== Abilities, Riding & Combat Profile Dialog =====
 function abilities(r){
  dialog(r.name+' · 本领与骑战',(body,d)=>{
   const mast=el('div','p8-detail-top');mast.append(buildPortraitEl(r),el('p','p8-loc',speciesDisplay(r)));body.append(mast);
   const roles=el('fieldset','p8-options');roles.append(el('legend','','能做什么'));
   const rc={};for(const v of ['陪伴','骑乘','驮运','协战','侦察']){const a=el('label'),i=el('input');i.type='checkbox';i.checked=arr(r.roles).includes(v);rc[v]=i;a.append(i,doc.createTextNode(v));roles.append(a);}
   body.append(roles);
   const move=el('fieldset','p8-options');move.append(el('legend','','行动方式'));
   const mc={};for(const v of ['陆行','水行','飞行','攀爬','掘洞']){const a=el('label'),i=el('input');i.type='checkbox';i.checked=arr(r.movement).includes(v);mc[v]=i;a.append(i,doc.createTextNode(v));move.append(a);}
   body.append(move);
   const skills=field(body,'已经学会的本领','textarea',arr(r.skills).join('、'));
   const gd=el('details','p8-archive');gd.append(el('summary','','骑乘与坐骑控制'));const rideArt=artBanner(doc,'P8B05');gd.append(rideArt);
   const ride=select(gd,'骑乘能力',['不可','看条件','通常可'],r.ride);
   const ctrl=select(gd,'骑战控制方式',[{value:'controlled',label:'受控坐骑（与骑手协同移动）'},{value:'independent',label:'独立意识坐骑（独立行动与攻击）'}],r.mountControl||'controlled');
   const size=select(gd,'体型',['','微型','小型','中型','大型','巨型','超巨型'],r.bodySize);
   const cap=field(gd,'可载骑手数（留空按物种默认）','input',r.capacity||'');cap.type='number';cap.min='0';cap.max='20';
   const load=field(gd,'载重上限公斤（留空按物种默认）','input',r.maxLoad||'');load.type='number';load.min='0';
   const check=(p,label,value)=>{const x=el('label','p8-check'),i=el('input');i.type='checkbox';i.checked=value===true;x.append(i,doc.createTextNode(label));p.append(x);return i;};
   const perm=check(gd,'已获同行与骑乘许可',r.permission),saddle=check(gd,'已备妥合用鞍具或安全骑乘方式',r.saddled);
   body.append(gd);

   const combat=el('details','p8-archive');combat.append(el('summary','','战斗资料（可生成或手动调整）'));combat.append(artBanner(doc,'P8B06'));
   combat.append(btn('按当前设定一键生成战斗资料',async()=>{if(await commit({type:'generateCombat',id:r.id}))d.close();},'',!writable));
   const enabled=check(combat,'启用战斗资料',!!r.combat?.approved);
   const stats={};
   for(const [k,label,def] of [['maxHp','生命上限',r.combat?.maxHp],['hp','当前生命',r.health?.hp??r.combat?.hp],['ac','护甲等级',r.combat?.ac],['speed','速度（尺）',r.combat?.speed],['initiative','先攻调整值',r.combat?.initiative],['attackBonus','攻击命中加值',r.combat?.attack?.bonus],['attackRange','攻击范围（尺）',r.combat?.attack?.range]]){
    stats[k]=field(combat,label,'input',def??'');stats[k].type='number';
   }
   const al=field(combat,'攻击名称','input',r.combat?.attack?.label||'');
   const dice=field(combat,'伤害骰','input',r.combat?.attack?.dice||'');
   const damageOptions=[['piercing','穿刺'],['slashing','挥砍'],['bludgeoning','钝击'],['fire','火焰'],['cold','寒冷'],['lightning','闪电'],['poison','毒素'],['force','力场'],['psychic','心灵'],['radiant','光耀'],['necrotic','黯蚀'],['thunder','雷鸣'],['acid','酸蚀']];const previousDamage=damageOptions.find(([id,label])=>id===r.combat?.attack?.damageType||label===r.combat?.attack?.damageType)?.[0]??'bludgeoning';const damage=select(combat,'伤害类型',damageOptions.map(([value,label])=>({value,label})),previousDamage);
   body.append(combat);

   body.append(btn('保存设置',async()=>{
    let patch={
     roles:Object.keys(rc).filter(k=>rc[k].checked),
     movement:Object.keys(mc).filter(k=>mc[k].checked),
     skills:skills.value.split(/[、，,\n]/).map(x=>x.trim()).filter(Boolean),
     ride:ride.value,mountControl:ctrl.value,bodySize:size.value,
     capacity:cap.value===''?0:Number(cap.value),
     maxLoad:load.value===''?0:Number(load.value),
     permission:perm.checked,saddled:saddle.checked
    };
    if(enabled.checked){
     if(Object.values(stats).some(x=>x.value==='')||!al.value.trim()||!dice.value.trim()){flash('请补齐战斗资料，或直接点击一键生成。');return;}
     const n=k=>Number(stats[k].value);
     patch.combat={approved:true,source:'玩家自定',maxHp:n('maxHp'),hp:n('hp'),ac:n('ac'),speed:n('speed'),initiative:n('initiative'),attack:{label:al.value,bonus:n('attackBonus'),range:n('attackRange'),dice:dice.value,damageType:damage.value}};
     patch.health={maxHp:n('maxHp'),hp:n('hp'),tempHp:r.health?.tempHp||0,status:n('hp')>0?'standing':'down'};
    }else if(r.combat)patch.combat=null;
    if(await commit({type:'edit',id:r.id,patch}))d.close();
   },'is-gold',!writable));
  });
 }

 // ===== Arrange Dialog =====
 function arrange(r){
  dialog('安排 · '+r.name,(body,d)=>{
   body.append(artBanner(doc,'P8B04'));const mast=el('div','p8-detail-top');mast.append(buildPortraitEl(r),el('p','p8-loc',locText(r)));body.append(mast);
   const cur=host.read(),here=C.actual(cur),T=root.BG3P8Travel;
   const facs=arr(root.BG3P8Links?.listBoardingFacilities?.(cur));
   const actions=el('div','p8-arrange');
   for(const key of ['随行','留驻','寄养']){
    const allowed=key==='随行'?C.sameLocation(r.location,here):r.assignment==='随行';
    actions.append(btn(key,async()=>{
     if(key==='寄养'){
      const fac=facs.find(x=>x.id===facility?.value),facName=fac?.name||'合适的马厩或照料处';
      // A nearby public stable has not agreed to take the animal yet.
      if(allowed&&!r.reference&&fac?.local&&(fac.kind==='家园/领地'||fac.kind==='神话半位面')&&C.sameLocation(here,fac.location)&&await commit({type:'assign',id:r.id,assignment:'寄养',location:here,boarding:{facility:facName}})){d.close();return;}
      draft(`我想把${r.name}寄养在${facName}，请按当地条件办理。`);d.close();
     }else if(!allowed||r.reference){
      draft(`我想安排${r.name}${key}，请按实际地点与约定处理。`);d.close();
     }else if(await commit({type:'assign',id:r.id,assignment:key,location:here}))d.close();
    },r.assignment===key?'is-gold':'',!writable||r.assignment===key));
   }
   let facility;
   if(facs.length){const options=[{value:'',label:'请选择照料地点'},...facs.map(f=>({value:f.id,label:f.name+(f.local?' · 当前所在地':' · 需前往')}))];facility=select(body,'寄养地点（可选）',options,facs.find(x=>x.local)?.id||'');}
   body.append(actions);
   if(!r.reference&&r.assignment==='随行'&&r.permission&&r.ride!=='不可'&&arr(r.roles).includes('骑乘')){
    const p=arr(T?.party?.(cur));const riders=arr(T?.ridersOf?.(r)??(r.riderId?[r.riderId]:[]));
    const riding=el('details','p8-archive');riding.append(el('summary','','安排同行者乘骑'),artBanner(doc,'P8B05'));
    if(p.length){const rider=select(riding,'同行者',p.map(x=>({value:x.id,label:x.actor?.姓名||x.actor?.name||(x.id==='player'?'我':x.id.slice(10))})),p[0].id);
     const msg=el('p','p8-muted'),act=btn('确认骑乘安排',async()=>{
      const id=rider.value,coRide=riders.some(x=>x!==id),live=host.read();
      if(riders.includes(id)){if(await commit({type:'dismount',id:r.id,riderId:id}))d.close();return;}
      const ck=T?.checkMount?.(live,r,id,{coRide});
      if(ck?.ok){if(await commit({type:'mount',id:r.id,riderId:id,coRide}))d.close();return;}
      const who=rider.selectedOptions[0]?.textContent||'同行者';
      draft('我想安排'+who+'骑乘'+r.name+'，请根据当前鞍具、体型、载重及地形自然处理。');d.close();
     },'',!writable);
     const refresh=()=>{const id=rider.value,coRide=riders.some(x=>x!==id),down=riders.includes(id);const ck=T?.checkMount?.(host.read(),r,id,{coRide});act.textContent=down?'下鞍':ck?.ok?(coRide?'共乘':'骑乘'):'由故事安排';msg.textContent=down?'正在骑乘':ck?.ok?'可以骑乘':ck?.reason||'需要先准备骑乘条件';};
     rider.onchange=refresh;refresh();riding.append(msg,act);
    }
    body.append(riding);
   }
   if(r.combat?.approved===true&&r.assignment==='随行'&&!r.reference){
    body.append(btn(r.primary?'结束主战安排':'设为协战旅伴',async()=>{if(await commit({type:'primary',id:r.id,enabled:!r.primary}))d.close();},'',!writable));
   }
   if(!r.reference&&arr(r.roles).includes('骑乘')&&r.assignment!=='归还'&&r.assignment!=='放归'){
    const delDet=el('details','p8-archive');delDet.append(el('summary','','交付随从 / 领地 / 军团使用'));
    const who=field(delDet,'交付对象（留空则收回）','input',r.delegatedTo||'');who.placeholder='例如：影心、领地骑兵队长';
    delDet.append(btn('确认交付安排',async()=>{if(await commit({type:'delegate',id:r.id,target:who.value}))d.close();},'',!writable));
    body.append(delDet);
   }
  });
 }

 // ===== Companion Card =====
 function card(r){
  const riders=arr(root.BG3P8Travel?.ridersOf?.(r)??(r.riderId?[r.riderId]:[])),playerMounted=riders.includes('player')||riders.includes('主角');
  const c=el('article','p8-card'+(riders.length?' is-mounted':''));
  const mast=el('div','p8-card-mast');
  mast.append(buildPortraitEl(r,false));
  const meta=el('div','p8-card-meta');
  const titleRow=el('div','p8-card-title');
  titleRow.append(el('h4','',r.name),el('span','p8-species-chip',speciesDisplay(r)));
  meta.append(titleRow);
  meta.append(el('p','p8-loc',locText(r)));
  const tags=el('div','p8-tags');
  tags.append(el('span','p8-tag',r.relationship),el('span','p8-tag',r.assignment));
  if(r.stage)tags.append(el('span','p8-tag',r.stage));
  if(riders.length)tags.append(el('span','p8-tag is-gold-tag',riders.length===1?'骑乘中':'共乘 · '+riders.length+' 位骑手'));
  if(r.primary)tags.append(el('span','p8-tag is-gold-tag','协战'));
  meta.append(tags);
  mast.append(meta);c.append(mast);

  // Health bar (only if injured or combat-tracked)
  if(r.health&&r.health.maxHp>0&&(r.health.hp<r.health.maxHp||r.primary||r.riderId)){
   const pct=Math.max(0,Math.min(100,Math.round((r.health.hp/r.health.maxHp)*100)));
   const hpWrap=el('div','p8-hp-row');
   const hpBar=el('div','p8-hp-bar');const hpFill=el('div','p8-hp-fill'+(pct<=35?' is-low':''));hpFill.style.width=pct+'%';hpBar.append(hpFill);
   hpWrap.append(hpBar,el('span','p8-hp-text',`${r.health.hp}/${r.health.maxHp}`));
   c.append(hpWrap);
  }
  // Egg progress bar
  if(r.egg&&!r.egg.hatched){
   const bar=el('div','p8-progress');const fill=el('div','p8-progress-fill');fill.style.width=Math.min(100,r.egg.progress)+'%';bar.append(fill);
   c.append(bar,el('p','p8-muted',`孵化中 · ${r.egg.progress}%`));
  }

  // Personality-rich short snippet (latest memory -> appearance -> history)
  const mem=arr(r.memories).at(-1),memText=typeof mem==='string'?mem:mem?.text;
  const snippet=memText||r.appearance||r.agreement||r.history;
  if(snippet)c.append(el('p','p8-memory',snippet));

  // Primary 3 actions: 互动 / 安排 / 详情 (+ contextual 骑乘/下鞍 or 参战)
  const bar=el('div','p8-card-actions');
  const sameNamed=rows.filter(x=>x.name===r.name&&!['归还','放归'].includes(x.assignment)).length>1;
  const distinguish=sameNamed?`（${locText(r)}${r.appearance?'、'+r.appearance:''}那位）`:'';
  bar.append(
   btn('互动',()=>draft(`我与${r.name}${distinguish}互动。请结合它的习性、关系和眼下处境自然描写。`),'is-gold'),
   btn('安排',()=>arrange(r),'',!writable),
   btn('详情',()=>details(r))
  );
  if(playerMounted&&!r.reference){
   bar.append(btn('下鞍',()=>commit({type:'dismount',id:r.id,riderId:'player'}),'',!writable));
  }else if(r.assignment==='随行'&&r.permission&&r.ride!=='不可'&&arr(r.roles).includes('骑乘')){
   const coRide=riders.length>0,st=host.read(),check=root.BG3P8Travel?.checkMount?.(st,r,'player',{coRide});
   bar.append(btn(coRide?'共乘':'骑乘',()=>{
    if(check?.ok&&!r.reference){void commit({type:'mount',id:r.id,riderId:'player',coRide});return;}
    draft(`我想骑上${r.name}${distinguish}，请结合它眼下的状态、鞍具和周围地形自然处理。`);
   },'',!writable));
  }
  c.append(bar);return c;
 }

 const groups=[
  ['随行旅伴',rows.filter(r=>r.assignment==='随行')],
  ['留驻与寄养',rows.filter(r=>['留驻','寄养'].includes(r.assignment))],
  ['往日伙伴',rows.filter(r=>['归还','放归'].includes(r.assignment))]
 ];
 for(const [label,items] of groups){
  if(!items.length)continue;
  const section=el('section','p8-group');
  section.append(el('h4','p8-group-label',label));if(label==='留驻与寄养')section.append(artBanner(doc,'P8B08'));
  const grid=el('div','p8-grid');
  for(const r of items)grid.append(card(r));
  section.append(grid);
  if(label==='往日伙伴'){
   const dt=el('details','p8-archive');dt.append(el('summary','','往日伙伴 · '+items.length),section);parent.append(dt);
  }else parent.append(section);
 }
 if(!rows.length){
  const emptyBox=el('div','p8-empty-state');
  emptyBox.append(el('p','','旅途中结识并愿意同行的生灵、坐骑或龙蛋，都会记在这里。直接聊天收养，或点击上方「添加生灵」与「生灵图鉴」即可开始。'));
  parent.append(emptyBox);
 }
}
root.BG3P8UI={mount,resourceUrls,portraitUrls,portraitUrl,applyImage,artPortrait,artBanner,createOpeningPicker};
})(globalThis);
