;((root)=>{
'use strict';
const req=(b,m)=>{if(!b)throw Error(m)}, arr=x=>Array.isArray(x)?x:[], obj=x=>x&&typeof x==='object'&&!Array.isArray(x), clone=x=>JSON.parse(JSON.stringify(x)), token=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9:_-]{0,119}$/.test(x), int=(x,lo=0,hi=1e9)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi;
const ident=a=>a?.种族来源?.origin==='cathay'?a.种族来源:null;
const who=(f,k)=>k==='player'?f?.主角:k?.startsWith('companion:')?f?.同伴档案?.[k.slice(10)]:null;
const put=(f,k,a)=>k==='player'?{...f,主角:a}:{...f,同伴档案:{...f.同伴档案,[k.slice(10)]:a}};
const all=f=>[['player',f.主角],...Object.entries(f.同伴档案||{}).map(([k,a])=>['companion:'+k,a])];
const present=(f,k)=>{const a=who(f,k);return a&&a.生命值?.当前>0&&(k==='player'||a.位置==='在队')};
const ownItem=(f,k,id)=>{const a=who(f,k);const rows=all(f).flatMap(([owner,x])=>[...arr(x?.关键物品).map(r=>({owner,r,bag:true})),...Object.values(x?.穿戴||{}).filter(Boolean).map(r=>({owner,r,bag:false}))]);const hit=rows.filter(x=>x.r.实例ID===id);req(token(id)&&hit.length===1&&hit[0].owner===k&&hit[0].bag,'需要实际持有唯一背包实例（不可重复、不可在穿戴栏直接消耗）');return hit[0].r};
const uuid=(k,event,n)=>{let h=2166136261;for(const c of k+'|'+event+'|'+n){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return 'ct-physical-'+(h>>>0).toString(16)+'-'+n};
const card=(n,id,extra={})=>({名称:n,数量:1,备注:'',来源:'种族·震旦八族',实例ID:id,...extra});
const group={
 ct_skaven_4:[['防毒面具',{装备类型:'饰品',装备部位:'头部',装备定义:{effects:{disadvantage:['察觉'],manual:['免疫吸入性疾病与毒素；仅佩戴时生效。']}}}],['处理布甲',{装备类型:'护甲',装备部位:'护甲',装备定义:{armorType:'布甲',armorBase:10,dexCap:8,effects:{manual:['免疫接触性毒素与皮肤刺激；仅穿戴时生效。']}}}],['护目镜',{装备类型:'饰品',装备部位:'头部',装备定义:{effects:{manual:['提供30尺黑暗视觉，与原有视觉取远。']}}}]]
};
const sub=(a,v)=>ident(a)?.subraceId===v;
const crKinds=['烛火','端祥','恶胆'];
function make(opts={}){
 const meta=opts.readMeta,write=opts.writeMeta,advance=opts.advanceMinutes,point=opts.points;
 req(typeof meta==='function'&&typeof write==='function'&&typeof advance==='function','缺少真实 core refs/统一时钟适配');
 // refs.physical is one namespace; no second item, resource or creature ledger. Receipts only guard a transaction.
 const mget=a=>clone(meta(a)||{granted:false,receipts:[],ratId:null,bridge:null,feast:null});
 const mput=(f,k,m)=>put(f,k,write(who(f,k),m));
 const receipt=(f,k,id)=>{req(token(id),'操作凭据无效');const m=mget(who(f,k));req(!arr(m.receipts).includes(id),'同一操作已经结算');return m};
 const record=(f,k,m,id)=>{m.receipts=[...arr(m.receipts),id].slice(-120);return mput(f,k,m)};
 const append=(f,k,rows)=>{const ids=new Set(all(f).flatMap(([,a])=>[...arr(a?.关键物品),...Object.values(a?.穿戴||{}).filter(Boolean)].map(r=>r?.实例ID)));req(rows.every(r=>token(r.实例ID)&&!ids.has(r.实例ID)&&ids.add(r.实例ID)),'物品实例冲突');return put(f,k,{...who(f,k),关键物品:[...arr(who(f,k).关键物品),...rows]})};
 const rm=(f,k,id,n=1)=>{const r=ownItem(f,k,id);req(int(n,1,r.数量),'物品数量不足');return put(f,k,{...who(f,k),关键物品:arr(who(f,k).关键物品).flatMap(q=>q.实例ID!==id?[q]:q.数量>n?[{...q,数量:q.数量-n}]:[])})};
 const edit=(f,k,id,repl)=>{ownItem(f,k,id);return put(f,k,{...who(f,k),关键物品:arr(who(f,k).关键物品).map(q=>q.实例ID===id?repl:q)})};
 const now=f=>{const w=f?.世界与场景,d=w?.经过天数,k=String(w?.具体时间?.钟点||'').match(/^([01]\d|2[0-3]):([0-5]\d)$/);req(int(d)&&k,'需要原生确定游戏钟点');return d*1440+Number(k[1])*60+Number(k[2])};
 const clock=(f,n)=>{const before=now(f),next=advance(f,n);req(now(next)===before+n,'原生游戏时间结算不符');return next};
 const ready=(f,k)=>req(present(f,k)&&!f?.当前遭遇?.战斗中,'须实际在队、可行动且非战斗');
 const roll=(d)=>{req(typeof opts.roll==='function','缺少程序掷骰');const v=opts.roll(d);req(int(v,1,d),'程序骰值无效');return v};
 const getCrystal=r=>{if(r?.来源!=='种族·碎晶炼金'||r.数量!==1||!token(r.实例ID))return null;try{const q=JSON.parse(r.备注);return crKinds.includes(q.kind)&&token(q.maker)&&int(q.mod,-5,10)&&int(q.pb,2,6)&&int(q.until)&&int(q.born)&&q.until===q.born+1440?q:null}catch{return null}};
 function makeGrant(f,k,c){
   const a=who(f,k),id=ident(a),m=mget(a);req(id&&c.newCreation===true&&c.confirmed===true,'仅最终创建时一次授予，非读档或升级');if(m.granted)return f;
   const g=group[id.subraceId]||[];req(token(c.eventId),'创建凭据缺失');let next=append(f,k,g.map(([n,extra],i)=>card(n,uuid(k,c.eventId,i),extra)));
   m.granted=true;
   if(id.subraceId==='ct_skaven_4'){req(typeof opts.spawnRat==='function','P8巨鼠入口未就绪；不提交半套发物');const r=opts.spawnRat(next,k,c.eventId);req(r&&token(r.id)&&r.state,'P8巨鼠登记失败');next=r.state;m.ratId=r.id}
   return record(next,k,m,c.eventId);
 }
 function makeCrystal(f,k,c){
   ready(f,k);const a=who(f,k);req(sub(a,'ct_skaven_2')&&c.confirmed===true&&typeof opts.tool==='function'&&opts.tool(a,'炼金工具'),'需实际炼金工具及合法莫德尔身份');
   req(crKinds.includes(c.kind),'碎晶选择无效');const m=receipt(f,k,c.eventId);req(arr(a.关键物品).filter(getCrystal).length<3,'已携带3枚碎晶');
   req(int(f.主角?.金币,10),'真实队伍金币不足10');const mod=opts.mod(a,'智力'),pb=opts.pb(a);req(int(mod,-5,10)&&int(pb,2,6),'制作者属性无效');
   let next={...f,主角:{...f.主角,金币:f.主角.金币-10}};next=clock(next,60);const born=now(next);
   next=append(next,k,[{...card('碎晶·'+c.kind,uuid(k,c.eventId,0)),来源:'种族·碎晶炼金',备注:JSON.stringify({kind:c.kind,maker:uuid(k,'maker',0),mod,pb,born,until:born+1440})}]);return record(next,k,m,c.eventId);
 }
 function recharge(f,k,c){
   ready(f,k);const a=who(f,k),m=receipt(f,k,c.eventId),r=ownItem(f,k,c.itemId),v=getCrystal(r);
   req(sub(a,'ct_skaven_2')&&c.confirmed===true&&opts.tool?.(a,'炼金工具')&&v&&v.until<=now(f),'仅莫德尔实际持有已过期未用碎晶及工具可免费充能');
   let next=clock(f,60);const born=now(next);next=edit(next,k,c.itemId,{...r,备注:JSON.stringify({...v,born,until:born+1440})});return record(next,k,m,c.eventId);
 }
 function transferAllowed(f,k,to,id){
   const q=getCrystal(ownItem(f,k,id));if(!q)return true;
   return ident(who(f,to))?.ancestryId==='ct_skaven'&&arr(who(f,to).关键物品).filter(getCrystal).length<3;
 }
 function consumeCrystal(f,k,c){
   const a=who(f,k),m=receipt(f,k,c.eventId),r=ownItem(f,k,c.itemId),v=getCrystal(r);
   req(ident(a)?.ancestryId==='ct_skaven'&&v&&now(f)<v.until&&c.confirmed===true,'碎晶过期、身份或实际持有不符');
   // Action, attack/save and per-target combat settlement must be the same native transaction.
   req(typeof opts.crystalEffect==='function','碎晶战斗/生命骰结算入口未就绪');
   const next=opts.crystalEffect(f,k,{...c,meta:clone(v)});req(next&&next!==f,'未实际执行碎晶能力');
   return record(rm(next,k,c.itemId),k,m,c.eventId);
 }
 function replaceRat(f,k,c){
   ready(f,k);const a=who(f,k),m=receipt(f,k,c.eventId);req(sub(a,'ct_skaven_4')&&m.granted&&token(m.ratId)&&c.actualRatColony===true&&c.confirmed===true,'需实际鼠群地点及已登记助手');
   req(typeof opts.ratDead==='function'&&opts.ratDead(f,k,m.ratId)&&typeof opts.spawnRat==='function','旧助手未确认死亡或P8入口不可用');
   const next=clock(f,roll(4)*60),r=opts.spawnRat(next,k,c.eventId);req(r?.state&&token(r.id)&&r.id!==m.ratId,'P8新助手缺少独立实例');m.ratId=r.id;return record(r.state,k,m,c.eventId);
 }
 function length(r){let m=String(r?.备注).match(/^CT-索桥绳：(\d+)尺$/);return m&&int(+m[1],1,10000)?+m[1]:null}
 const ops={makeGrant,makeCrystal,recharge,consumeCrystal,replaceRat};
 function transact(f,k,op,c={}){try{req(Object.hasOwn(ops,op)&&who(f,k),'未知种族实物操作');const valid=opts.identity??root.BG3CathayRace?.identity;req(typeof valid==='function'&&valid(who(f,k)),'未通过正式震旦角色身份校验');const state=ops[op](f,k,c);return {ok:true,state}}catch(e){return {ok:false,state:f,error:String(e.message||e)}}}
  function view(f,k){
   const a=who(f,k),id=ident(a);if(!id)return null;
   let minute=null;try{minute=now(f)}catch{}
   const crystals=arr(a.关键物品).flatMap(r=>{const q=getCrystal(r);if(!q)return [];try{ownItem(f,k,r.实例ID)}catch{return []}return [{id:r.实例ID,...q,expired:minute===null?null:minute>=q.until}]});
   let m=null;try{m=mget(a)}catch{}
   const bag=arr(a.关键物品),rations=bag.filter(r=>r?.实例ID&&r.数量>0&&/^(?:口粮|干粮|旅行口粮|旅行干粮)$/.test(r.名称)).map(r=>({id:r.实例ID,name:r.名称,qty:r.数量}));
   const ropes=bag.filter(r=>r?.实例ID&&r.数量===1&&length(r)!==null).map(r=>({id:r.实例ID,name:r.名称,feet:length(r)}));
   const pins=bag.filter(r=>r?.实例ID&&r.数量===1&&r.名称==='岩钉').map(r=>r.实例ID);
   const hammer=bag.find(r=>r?.实例ID&&r.数量>=1&&r.名称==='小锤')?.实例ID??null;
   const sceneId=opts.sceneId?.(f)??null;
   return {crystals,minute,sceneId,rations,ropes,pins,hammer,feast:m?.feast??null,bridge:m?.bridge??null,
    canCreate:sub(a,'ct_skaven_2')&&present(f,k)&&!f?.当前遭遇?.战斗中&&minute!==null&&opts.tool?.(a,'炼金工具')&&crystals.length<3&&f.主角?.金币>=10,
    canRecharge:sub(a,'ct_skaven_2')&&present(f,k)&&!f?.当前遭遇?.战斗中&&minute!==null&&opts.tool?.(a,'炼金工具')&&crystals.some(r=>r.expired===true),
    canReplaceRat:sub(a,'ct_skaven_4')&&present(f,k)&&!f?.当前遭遇?.战斗中&&minute!==null&&!!m?.granted&&!!m?.ratId&&opts.ratDead?.(f,k,m.ratId)===true,
};
 }
 return Object.freeze({transact,transferAllowed,crystal:getCrystal,group,view});
}
function transferGuard(actors,owner,toOwner,instanceId){
 const src=actors?.[owner],dst=actors?.[toOwner];if(!src||!dst||!token(instanceId))return null;
 const row=arr(src.关键物品).find(r=>r?.实例ID===instanceId)||Object.values(src.穿戴||{}).find(r=>r?.实例ID===instanceId);
 if(!row||row.来源!=='种族·碎晶炼金')return null;
 if(ident(dst)?.ancestryId!=='ct_skaven')return '碎晶只能转交给斯卡文鼠人。';
 const held=arr(dst.关键物品).filter(r=>r?.来源==='种族·碎晶炼金'&&r.数量===1).length;
 if(held>=3)return '接收者已携带3枚碎晶，无法继续转交。';
 return null;
}
const api=Object.freeze({create:make,transferGuard});root.BG3CathayPhysical=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);