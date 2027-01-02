;(function(root){'use strict';
const text=x=>typeof x==='string'?x:'', A=x=>Array.isArray(x)?x:[], norm=x=>text(x).normalize('NFKC').trim().toLowerCase(), eq=(x,y)=>!!norm(x)&&norm(x)===norm(y);
function create(region,lore){
 const places=A(region?.places).filter(p=>p?.public===true&&p.start===true);
 const old=A(region?.legacy), routes=A(region?.routes), records=A(lore?.records);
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

 // Match race/body/background from actual actor records. A place name, NPC dialogue or raw description cannot grant a rule.
 function raceActors(state,q){const team=[['主角',state.主角],...Object.entries(state.同伴档案||{}).filter(([,a])=>a?.位置==='在队')].filter(([,a])=>a);
   const named=team.filter(([id,a])=>[id,a.姓名].some(n=>typeof n==='string'&&n.length>=2&&q.includes(norm(n))));
   const chosen=named.length?named:/(同伴|队友|伙伴|我们|队伍|全队)/u.test(q)?team:team.filter(([id])=>id==='主角');return chosen.map(([,a])=>a);
 }
 function raceLevel(a){const levels=a?.职业等级??a?.职业?.职业等级;const n=levels&&typeof levels==='object'?Object.values(levels).reduce((v,x)=>v+(Number.isInteger(x?.等级)?x.等级:0),0):0;return n>0?n:Number(a?.等级??a?.角色等级??a?.level??1)||1}
 function raceMatches(a,m){const z=a?.种族来源,p=a?.震旦种族状态;
   if(m.backgroundId||m.backgroundIds){const b=a?.震旦背景?.backgroundId;if(m.backgroundId&&b!==m.backgroundId||m.backgroundIds&&!m.backgroundIds.includes(b))return false;}
   if(m.ancestryId&&(z?.origin!=='cathay'||z.ancestryId!==m.ancestryId))return false;
   if(m.subraceId&&z?.subraceId!==m.subraceId)return false;
   if(m.frame&&z?.choices?.frame!==m.frame||m.frames&&!m.frames.includes(z?.choices?.frame))return false;
   if(m.controlState&&p?.controlState!==m.controlState)return false;
   if(m.minLevel&&raceLevel(a)<m.minLevel)return false;
   return true;
 }
 function raceTailText(r,actor){if(!r.raceMatch?.tailByLevel||!actor)return r;const l=raceLevel(actor),levels=[1,2,3,5,7,10,13,16,20];const body=r.source.content.split('\n').filter(line=>{const m=line.match(/^(\d+)\. /);return !m||levels[Number(m[1])-1]<=l}).join('\n');return {...r,source:{...r.source,content:body}}}

 function select(state,input,opts={}){
   if(!state||opts.extra||opts.localCombat||opts.pending||state.当前遭遇?.战斗中)return {place:null,rows:[],route:null,body:''};
   const here=actual(state),q=text(input),ask=explicitQuery(q),query=norm(q);
   const place=here&&state?.拓展?.费伦自由纪?.mode==='faerun_free'&&state?.拓展?.费伦自由纪?.mode_locked===true?here:null;
   // On the original BG3 path, an explicit question about eastern geography/culture is allowed.
   // Mere name mentions, or unrelated NPC dialogue, do not turn the campaign into an eastern scenario.
   const flags=state.任务与剧情标记?.关键抉择||{},jobs=state.任务与剧情标记?.活跃任务||{};
   const free=state.拓展?.费伦自由纪?.mode==='faerun_free'&&state.拓展.费伦自由纪.mode_locked===true;
   const loc=free?norm(state.世界与场景?.当前地点):'';
   const reason=/(查阅|请教|探索|调查|打听|询问|修习|研读|进入|抵达|前往|拜访|找|追踪|施展|使用|发动|翻开|购买|问|查看|学习|拜会|穿过|寻找|施放|前去|雇佣|参观|前往|研究|看看|拜访|我要|我去|了解|搭乘|拿出|打算)/u.test(query);
   const resolved=v=>v===true||typeof v==='string'&&/^(?:已确认|已取得|已获得|已解锁|已核实|已查明|已揭示|已发现|已完成|已证实|已掌握|属实|确认|实证|完成|是)(?:$|[，。：:·\s])/u.test(v.trim());
   const hits=[],clues=[],raceTeam=raceActors(state,query);
   const hgRI=globalThis.BG3RegionalIdentity,hgNames=hgRI?.namedGods?.(query)??new Set(),hgFaithScene=hgRI?.faithRelated?.(query)??false;
   const hgFaithIds=new Set(raceTeam.filter(a=>!hgRI?.localFaith?.(a)).map(a=>hgRI?.find?.(a?.信仰)?.id).filter(Boolean));
   for(const [key,re] of Object.entries({'西疆地下通路实证':/西疆地下|井下三城|轮井城|灰穗仓|失灯市|西井脚市|西疆密道/,'长垣节点交易证据':/长垣|北线铁料/,'南疆军援证据':/南疆|山地部族/,'京师九狱渗透情报':/京师九狱|京师渗透|巍京.*九狱/,'玉廷西境预案':/西境监察|昭明.*失控/,'青莲密使身份':/玉庭剑青莲|青莲密使/,'南皋旧役真相':/南皋旧役/})){
    if(!resolved(flags[key])&&re.test(query+loc))clues.push(key);
   }
   const eastHere=free&&(/震旦|北疆|西疆|东疆|南疆|京畿|中原|巍京|魄魅|农昌|南阳|长垣|上阳|南皋|抚州|伏鸿|上吴|雍昌|蕹昌|南离|龙门关|蝰门关|鳌门关/.test(String(state.世界与场景?.当前区域??""))|| /震旦|巍京|魄魅|农昌|南阳|长垣|上阳|南皋|抚州|伏鸿|上吴|龙门关|蝰门关|鳌门关/.test(String(state.世界与场景?.当前地点??"")));
   for(const r of records){
     if(r.id.startsWith("WWD-")&&!eastHere&&!ask)continue;
     if(r.hgDeityId){if(hgNames.has(r.hgDeityId)||(!hgNames.size&&hgFaithScene&&hgFaithIds.has(r.hgDeityId)))hits.push({r,score:hgNames.has(r.hgDeityId)?210:145});continue;}
     const rm=r.raceMatch,matched=rm?raceTeam.find(a=>raceMatches(a,rm)):null;
     if(rm&&!matched&&!(rm.common&&ask&&r.route.query.some(k=>query.includes(norm(k)))))continue;
     if(rm&&!rm.common&&!r.route.query.some(k=>query.includes(norm(k))))continue;
     const gate=r.gate;
     if(gate&&!resolved(flags[gate])&&jobs[gate]?.状态!=='已完成')continue;
     if(r.bound?.some(id=>opts.active?.has(id)))continue;
     const local=!!place&&r.route.at.includes(place.id);
     let score=local?24:0;
     const exact=norm(r.source.title);
     if(query.includes(exact)&&exact.length>=2)score=180;
     for(const k of r.route.query){
       if(k.length<2)continue;
       if(loc&&loc===k&&!r.rule)score=Math.max(score,35);
       if(!query.includes(k))continue;
       const specific=r.unique.includes(k);
       if(!(rm&&matched)&&!ask&&!reason&&!place&&!gate&&(!specific||k.length<3))continue;
       if(r.rule&&!specific&&!/(武学|震旦|海国|卦师|绝技|东方法术|东方职业|东方专长)/.test(query))continue;
       if(r.rule&&!(rm&&matched)&&!ask&&!reason&&!query.includes('东方'))continue;
       score=Math.max(score,(specific?85:40)+Math.min(k.length,30)+(local?12:0)+(r.route.focus===k?18:0));
     }
     if(rm?.common&&matched&&/(我的种族|本人种族|角色种族|查看种族|种族条目|种族能力|种族特质)/u.test(query))score=Math.max(score,130);
     if(score)hits.push({r:raceTailText(r,matched),score});
   }
   hits.sort((a,b)=>b.score-a.score||a.r.order-b.r.order);
   const out=[],bound=new Set();let ruleCount=0;
   for(const {r} of hits){
      if(r.rule&&ruleCount>=2||r.bound?.some(x=>bound.has(x)))continue;
      if(r.rule)ruleCount++;
      for(const x of r.bound||[])bound.add(x);
      if(r.id==='CT16-STORY-2004'&&!resolved(flags['西疆地下通路实证'])&&jobs['西疆地下通路实证']?.状态!=='已完成'){
        out.push({...r,source:{content:'【西疆地下传闻】西井脚市有商贩和地下居民做碎铜、干货生意。地表客商偶尔能听到轮井城、灰穗仓和失灯市的名字。须亲自查明入口或取得可靠通路凭据，才能确认地下路线。'}});
      }else out.push(r.gate?{...r,source:{content:'【知情与场景条件】'+r.condition+' 仅按当前亲历范围叙述。\n'+r.source.content}}:r);
   }
   const route=ask&&/行程|路线|多久|多少天|怎么去|怎么走|如何前往|旅行|航程/u.test(q)?routes.find(r=>{const ends=text(r.label).split('—');return ends.length===2&&ends.every(t=>t.length>=2&&query.includes(norm(t)));}):null;
   const localText=place?'【当前所在地】'+place.name+'。当地可接触的日常生活与服务：'+place.services+'。以实际在场和可行行动为准。':'';
   const routeText=route?'【行程参考】'+route.label+'：'+route.time+'。'+route.conditions+'。这是行程参考，不代表已启程、已抵达、已获许可或货物已交付。':'';
   const hint=(out.length||place)?'本轮只使用符合现场与人物知情范围的资料。已启用的职业规则及实际结算优先。仅在实际取得证据后，才在任务与剧情标记的关键抉择中以对应情报名称为键，写入“已确认：具体依据”。'+clues.join('。')+'':'';const chunks=[localText,routeText,hint].filter(Boolean),kept=[];let budget=chunks.join('\n\n').length;for(const r of out){if(kept.length>=6)break;const n=text(r.source.content).length+(chunks.length?2:0);if(budget+n>8000)continue;chunks.push(r.source.content);budget+=n;kept.push(r.id);}const body=chunks.join('\n\n');
   return {place:place?.id??null,rows:kept,route:route?.id??null,body};
 }
 function routeLore(lores,book,state,input,opts={}){
   const active=new Set((lores?.characterLore||[]).filter(x=>x.world===book&&!x.disable).map(x=>Number(x.uid??x.id)));
   const result=select(state,input,{...opts,active});if(!result.body)return {...result,injected:false};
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
