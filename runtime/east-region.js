;(function(root){'use strict';
const text=x=>typeof x==='string'?x:'', A=x=>Array.isArray(x)?x:[], norm=x=>text(x).normalize('NFKC').trim().toLowerCase(), eq=(x,y)=>!!norm(x)&&norm(x)===norm(y);
function create(region,lore){
 const places=A(region?.places).filter(p=>p?.public===true&&p.start===true);
 const old=A(region?.legacy), routes=A(region?.routes), records=A(lore?.records).filter(r=>r?.visibility==='routed-public'&&r.route&&r.source?.constant===false&&r.source?.prevent_recursion===true&&r.source?.exclude_recursion===true&&r.source?.activation?.scan_generated_lore===false&&!A(r.source.requires_all).length&&!A(r.source.activation?.unlock).length&&!r.source.unlock_evidence&&r.source.category!=='隐秘'&&!r.id.includes('-SEC-'));
 function resolve(value,regionName=''){const s=norm(value).replace(/^atlas:/,'');if(!s)return null;
   const exact=places.filter(p=>eq(p.id,s)||eq(p.name,s)||A(p.alias).some(x=>eq(x,s)));
   if(exact.length===1)return exact[0];
   const scoped=places.filter(p=>eq(p.location,s)&&[p.region,p.parent,p.city].some(x=>eq(x,regionName)));return scoped.length===1?scoped[0]:null;
 }
 function actual(state){const w=state?.世界与场景??{},location=text(w.当前地点),name=text(w.当前区域);
   // Never infer arrival from birthplace, route draft, asset, or the earlier start id.
   const exact=resolve(location,name);
   return exact&&([exact.region,exact.parent,exact.city].some(x=>eq(x,name))||(eq(name,exact.parent.split('·')[0])&&[exact.name,...A(exact.alias)].some(x=>eq(x,location))))?exact:null;
 }
 function legacyStatus(id){const key=norm(id).replace(/^atlas:/,'');const r=old.find(x=>eq(x.id,key));return r?{id:r.id,name:r.name,map:r.map,target:null,migration:'retain_unresolved'}:null;}
 const ask=/^(?:\s*[/！!])?\s*(?:请问|查询|查阅|打听|询问|了解|介绍|关于|告诉我|我想知道|我想了解|我想问|我问|问一下|请介绍|能否介绍|能否告诉|怎么去|如何前往|前往|去往|路线|旅行)/u;
 const queryTail=/(?:[？?]|是什么|怎么去|如何前往|有什么|是怎样的|在哪里|怎么走|多少天|需要多久|怎么通行)\s*$/u;
 function explicitQuery(input){const q=text(input).trim();return q.length>0&&q.length<=1000&&(ask.test(q)||queryTail.test(q));}
 function select(state,input,opts={}){
   if(!state||opts.extra||opts.localCombat||opts.pending||state.当前遭遇?.战斗中)return {place:null,rows:[],route:null,body:''};
   const here=actual(state),q=text(input),ask=explicitQuery(q),query=norm(q);
   const place=here&&state?.拓展?.费伦自由纪?.mode==='faerun_free'&&state?.拓展?.费伦自由纪?.mode_locked===true?here:null;
   // On the original BG3 path, an explicit question about eastern geography/culture is allowed.
   // Mere name mentions, or unrelated NPC dialogue, do not turn the campaign into an eastern scenario.
   const hits=records.map(r=>({r,local:!!place&&A(r.route.at).some(x=>eq(x,place.id)),query:ask&&A(r.route.query).some(x=>norm(x).length>=2&&query.includes(norm(x)))})).filter(x=>x.local||x.query).sort((a,b)=>Number(b.local)-Number(a.local)||a.r.id.localeCompare(b.r.id));
   let chars=0,out=[];for(const hit of hits){const b=text(hit.r.source.content);if(!b||out.length>=6||chars+b.length>8000)continue;out.push(hit.r);chars+=b.length;}
   const route=ask&&/行程|路线|多久|多少天|怎么去|怎么走|如何前往|旅行|航程/u.test(q)?routes.find(r=>{const ends=text(r.label).split('—');return ends.length===2&&ends.every(t=>t.length>=2&&query.includes(norm(t)));}):null;
   const localText=place?'【当前所在地】'+place.name+'。当地可接触的日常生活与服务：'+place.services+'。以实际在场和可行行动为准。':'';
   const routeText=route?'【行程参考】'+route.label+'：'+route.time+'。'+route.conditions+'。这是行程参考，不代表已启程、已抵达、已获许可或货物已交付。':'';
   const chunks=[localText,routeText].filter(Boolean),kept=[];let budget=chunks.join('\n\n').length;for(const r of out){const n=text(r.source.content).length+(chunks.length?2:0);if(budget+n>8000)continue;chunks.push(r.source.content);budget+=n;kept.push(r.id);}const body=chunks.join('\n\n');
   return {place:place?.id??null,rows:kept,route:route?.id??null,body};
 }
 function routeLore(lores,book,state,input,opts={}){
   const result=select(state,input,opts);if(!result.body)return {...result,injected:false};
   // Use the same ephemeral prompt-level lore hook as P9. No persisted worldbook, MVU or player record writes.
   for(const rows of [lores?.characterLore,lores?.globalLore,lores?.chatLore,lores?.personaLore])if(Array.isArray(rows)){let i=rows.findIndex(r=>r?.world===book&&Number(r.uid??r.id)===1003&&!r.disable);if(i>=0){const r=rows[i];rows[i]={...r,content:text(r.content)+'\n\n【东方·本轮资料】\n'+result.body};return {...result,injected:true};}}
   return {...result,injected:false};
 }
 const starts=()=>places.map(p=>({id:p.id,region:p.region,location:p.location,desc:p.desc}));
 function routeReferences(){return routes.map(({id,label,time,conditions})=>({id,label,time,conditions,mode:'reference',autoTravel:false}));}
 return Object.freeze({resolve,actual,legacyStatus,explicitQuery,select,routeLore,starts,routeReferences});
}
const api=Object.freeze({create});root.BG3EastRegion=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);

