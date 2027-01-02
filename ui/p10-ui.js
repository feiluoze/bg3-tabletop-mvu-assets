/* P10 northern journal: no permanent dashboard, no duplicate ledger. */
(function(root){'use strict';
 const sess=new WeakMap(),arr=x=>Array.isArray(x)?x:[],txt=x=>typeof x==='string'?x.trim():'';
 const el=(doc,tag,text,cls)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
 function usable(state){return root.BG3P10HostData?.needsData?.(state,'')===true;}
 function town(state){const w=state?.世界与场景??{};const all=[w.当前区域,w.当前地点].filter(Boolean).join(' ');return /秘银厅|Mithral Hall|\bMH\d{2}/iu.test(all)?'mithral':/银月城|Silverymoon|\bSM\d{2}/iu.test(all)?'silver':'north';}
 function mount(host,ctx){
  if(!host||typeof ctx.read!=='function')return;
  const doc=host.ownerDocument,s=ctx.read(),st=sess.get(host)||{tab:'now',generation:0};sess.set(host,st);
  const generation=++st.generation,w=s?.世界与场景??{},theme=town(s),box=el(doc,'section','','p10-journal p10-'+theme);
  const heading=theme==='mithral'?'秘银厅':theme==='silver'?'银月城':'北地手札';
  const hero=el(doc,'header','','p10-hero');hero.append(el(doc,'div','北地诸国','p10-eyebrow'),el(doc,'h2',heading));
  const loc=txt(w.当前地点);if(loc)hero.append(el(doc,'p',loc,'p10-location'));
  box.append(hero);
  const nav=el(doc,'nav','','p10-journal-nav'),body=el(doc,'div','','p10-journal-body');box.append(nav,body);host.replaceChildren(box);
  const campaignAvailable=()=>root.BG3P10SKT?.formalAvailable?.()===true||!['off',undefined].includes(root.BG3P10SKT?.raw?.(s)?.status);
  if(st.tab==='skt'&&!campaignAvailable())st.tab='now';
  let campaignButton=null;const buttons=[['now','此间'],['academy','学院与工艺'],['skt','冒险手札']];
  const button=(label,fn,cls='')=>{const b=el(doc,'button',label,cls);b.type='button';b.onclick=fn;return b;};
  for(const [id,title] of buttons){const b=button(title,()=>{st.tab=id;mount(host,ctx);});b.setAttribute('aria-pressed',String(st.tab===id));if(id==='skt'){campaignButton=b;b.hidden=!campaignAvailable();}nav.append(b);}
  const current=()=>generation===st.generation&&host.contains(box);
  const read=ctx.resourceRead;
  const draft=ctx.draft??ctx.promptChat;
  const emit=message=>{if(typeof draft==='function')draft(message);};
  const showNow=async()=>{let data;try{data=await root.BG3P10HostData?.ensurePublic?.(read)}catch{}if(!current())return;if(campaignButton)campaignButton.hidden=!campaignAvailable();
    body.replaceChildren();const id=root.BG3P10Lore?.where?.(s,data)?.ids??new Set();
    const row=arr(data?.places).find(x=>(x.visibility??'public')==='public'&&id.has(x.id));
    const detail=txt(row?.public)||txt(row?.summary);if(detail)body.append(el(doc,'p',detail,'p10-scene'));
    root.BG3P10Art?.mount(body,root.BG3P10Art.resolvePublic(s),ctx.resourceUrl);
    if(ctx.openMap)body.append(button('查看地图',()=>ctx.openMap(),'p10-primary'));
    const people=arr(data?.actors).filter(a=>(a.visibility??'public')==='public'&&arr(a.places).some(p=>id.has(p))).slice(0,3);
    if(people.length&&draft){const list=el(doc,'div','','p10-local-people');list.append(el(doc,'h3','可以打听'));
      for(const a of people){const b=button(a.name,()=>emit('我想打听'+a.name+'是否方便见面。'));list.append(b);}
      body.append(list);}
    if(draft){const other=el(doc,'div','','p10-quiet-actions');other.append(button('问问当地的近况',()=>emit('我问问这里最近有什么值得留意的事。')),button('找个地方歇脚',()=>emit('我想在附近找个合适的地方歇脚，先问问条件。')));body.append(other);}
  };
  if(st.tab==='now'){void showNow();return;}
  if(st.tab==='academy'){
    Promise.resolve(root.BG3P10HostData?.ensurePublic?.(read)).then(()=>{if(!current())return;if(campaignButton)campaignButton.hidden=!campaignAvailable();
      if(root.BG3P10AcademyHUDMount){root.BG3P10AcademyHUDMount(body);}else if(root.BG3P10AcademyUI?.mount){root.BG3P10AcademyUI.mount(body,{...ctx,promptChat:draft,draft,actualPlace:ctx.actualPlace,read:ctx.read});}
      else st.tab='now',void showNow();
    });return;
  }
  if(st.tab==='skt'){
    Promise.resolve(root.BG3P10HostData?.ensurePublic?.(read)).then(async()=>{if(!current())return;
      const a=root.BG3P10SKT;if(a?.raw?.(s)?.status&&a.raw(s).status!=='off')await root.BG3P10HostData?.ensureAuthor?.(read,{authorized:true});
      if(current()&&root.BG3P10SKTUI?.mount)root.BG3P10SKTUI.mount(body,{...ctx,read:ctx.read,ensureAuthor:()=>root.BG3P10HostData.ensureAuthor(read,{authorized:true}),draft,promptChat:draft});
    });
  }
 }
 const api=Object.freeze({usable,town,mount});root.BG3P10UI=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);