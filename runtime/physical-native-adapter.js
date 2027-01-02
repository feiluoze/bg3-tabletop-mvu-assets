;((root)=>{
'use strict';
const arr=x=>Array.isArray(x)?x:[], req=(b,m)=>{if(!b)throw Error(m)};
const ownerTag=id=>{let h=2166136261;for(const ch of id){h^=ch.codePointAt(0);h=Math.imul(h,16777619)}return 'ct-rat:'+(h>>>0).toString(16)};
function p8Adapter(P8){
 function spawnRat(state,id,eventId){
  const st=P8.raw(state),tag=ownerTag(id);
  req(!st.rows.some(r=>r.nativeRef===tag&&r.health?.status!=='dead'&&r.health?.hp>0),'已有存活巨鼠助手');
  // Unlike the p8.rat micro-size template, this uses the task's explicit giant-rat record.
  const combat={approved:true,source:'已确认档案',maxHp:7,hp:7,ac:12,speed:30,initiative:2,attack:{label:'不可自行攻击（受实际指挥动作约束）',bonus:0,dice:'1d4',damageType:'piercing',range:5},abilities:{str:7,dex:15,con:11,int:2,wis:10,cha:4}};
  req(P8.validCombat(combat),'P8使用的固定战斗档案无效');
  const r=P8.apply(state,{type:'add',name:'武器组巨鼠助手',speciesName:'巨鼠',source:'custom',ownership:'拥有',permission:true,assignment:'随行',roles:['陪伴','协战'],movement:['陆行'],ride:'不可',bodySize:'小型',capacity:0,maxLoad:0,agreement:'仅其实际主人可命令武器组行动；未获命令时回避。',conditions:'小型野兽；黑暗视觉60尺，通晓斯卡文语；物品归属及死亡按真实实体记录。',combat,health:{maxHp:7,hp:7,tempHp:0,status:'standing'},eventId:'ct-rat-'+eventId},{confirmed:true});
  req(r.ok&&!r.duplicate,'P8登记失败或凭据已使用');const next=P8.raw(r.state),rows=next.rows.filter(v=>!st.rows.some(w=>w.id===v.id));
  req(rows.length===1,'巨鼠登记出现多余实体');rows[0].nativeRef=tag;const saved=P8.write(r.state,next);return {state:saved,id:rows[0].id};
 }
 function ratDead(state,id,instanceId){const r=P8.raw(state).rows.find(x=>x.id===instanceId&&x.nativeRef===ownerTag(id));return !!r&&r.health?.status==='dead'&&r.health?.hp===0;}
 return {spawnRat,ratDead,ownerTag};
}
function guardRatAction(f,row,action,context={}){
 if(!(row?.nativeRef||'').startsWith('ct-rat:'))return null;
 // Generic P8 menus cannot turn an assistant into an independently attacking main combat pet,
 // change its fixed template, give it away, or permanently release it as an ordinary animal.
 if(context.cathayRatAuthority!==true)return '武器组巨鼠须由实际主人在震旦能力入口操作。';
 const id=context.actorId,owner=id&&ownerTag(id)===row.nativeRef;
 if(!owner)return '此武器组巨鼠已有唯一主人。';
 if(!['rename','memory','habit','lock'].includes(action.type))return '巨鼠的随队、命令、死亡及更换由武器组原生规则结算。';
 return null;
}
function fieldCrystal(f,k,c,roll){
 const a=k==='player'?f.主角:f.同伴档案?.[k.slice(10)];
 req(c.meta?.kind==='恶胆'&&!f.当前遭遇?.战斗中&&a?.生命值?.当前>0,'当前只能执行战外恶胆，战斗行动须由战棋原生负责');
 const d=Number(c.die);req([6,8,10,12].includes(d),'须选择实际生命骰');
 const key='生命骰·d'+d,p=a.职业资源?.[key];
 req(Number.isSafeInteger(p?.剩余)&&p.剩余>0,'实际生命骰不足');
 const rolled=roll(d);req(Number.isSafeInteger(rolled)&&rolled>=1&&rolled<=d,'程序掷骰无效');
 const n={...a,职业资源:{...a.职业资源,[key]:{...p,剩余:p.剩余-1}},生命值:{...a.生命值,当前:Math.min(a.生命值.最大,a.生命值.当前+Math.max(1,rolled+c.meta.mod))}};
 return k==='player'?{...f,主角:n}:{...f,同伴档案:{...f.同伴档案,[k.slice(10)]:n}};
}
function metaAdapter(actor){
 const s=actor?.震旦种族状态;req(s&&s.version===1,'真实种族状态未初始化');
 return {granted:arr(s.refs?.startingItems).includes('ct-physical-granted'),receipts:arr(s.receipts),ratId:s.refs?.assistantId??null,bridge:s.refs?.bridge??null,feast:s.effects?.feast??null};
}
function writeMeta(actor,m){
 const s=actor.震旦种族状态,r={...s.refs},e={...s.effects};
 if(m.granted)r.startingItems=[...new Set([...arr(r.startingItems),'ct-physical-granted'])];
 if(m.ratId)r.assistantId=m.ratId;else delete r.assistantId;
 if(m.bridge)r.bridge=m.bridge;else delete r.bridge;
 if(m.feast)e.feast=m.feast;else delete e.feast;
 return {...actor,震旦种族状态:{...s,refs:r,effects:e,receipts:m.receipts}};
}
function pointAdapter(C){
 return {spend(f,k,n,c){
   const a=k==='player'?f.主角:f.同伴档案[k.slice(10)];
   req(C?.identity(a)&&typeof C.apply==='function','原生震旦 core 身份/点池未就绪');
   const r=C.apply(a,{type:'spendButcher',pointCost:n,id:c.eventId},{confirmed:true,physicalCommitted:true,restId:c.restId});
   req(r.ok,r.reason||'屠宰点结算失败');
   return k==='player'?{...f,主角:r.actor}:{...f,同伴档案:{...f.同伴档案,[k.slice(10)]:r.actor}};
 }};
}function tool(a,name){return arr(a.关键物品).some(x=>x.名称===name&&x.数量>0);}
const api={p8Adapter,readMeta:metaAdapter,writeMeta,pointAdapter,tool,ownerTag,guardRatAction,fieldCrystal};
root.BG3CathayPhysicalNative=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);