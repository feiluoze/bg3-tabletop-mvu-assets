/* P7-A.1 2024 Goliath. Same native actor pools + body.current + status, no secondary ledger. */
;(function(root){'use strict';
const AID='ext:a42e77e7e3eadb69',POOL='种族·巨人先祖',LARGE='种族·大型形态',STONE='种族·岩石耐性',SOURCE='歌利亚·大型形态',STATUS='大型形态',MODE=['manual','auto','off','lethal'];
const BLOOD=Object.freeze({
 cloud:{label:"云巨人血脉（Cloud's Jaunt）",short:'云巨人',name:'云之漫步',detail:'附赠动作；传送至9米内可见且未被占据的位置，不耗步行距离。'},
 fire:{label:"火巨人血脉（Fire's Burn）",short:'火巨人',name:'火之灼烧',detail:'攻击命中并造成伤害后，额外1d10火焰伤害，不另耗动作。'},
 frost:{label:"霜巨人血脉（Frost's Chill）",short:'霜巨人',name:'霜之冷冽',detail:'攻击命中并造成伤害后，额外1d6寒冷伤害；目标移动速度减3米至使用者下回合开始。'},
 hill:{label:"山丘巨人血脉（Hill's Tumble）",short:'山丘巨人',name:'丘之倾倒',detail:'攻击命中大型或更小生物并造成伤害后使其倒地，无需额外豁免；免疫者除外。'},
 stone:{label:"石巨人血脉（Stone's Endurance）",short:'石巨人',name:'石之坚韧',detail:'承伤时用反应减免1d12＋体质调整值，最低0。'},
 storm:{label:"风暴巨人血脉（Storm's Thunder）",short:'风暴巨人',name:'风暴之雷',detail:'受到18米内生物伤害时用反应，对伤害来源造成1d8雷鸣伤害。'}
});
const own=(o,k)=>Object.hasOwn(o??{},k),clone=x=>JSON.parse(JSON.stringify(x)),obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),n=x=>Number.isSafeInteger(x)&&x>=0,level=a=>Math.min(20,Math.max(1,Number(a?.等级??a?.level??1)||1)),maxUses=a=>2+Math.floor((level(a)-1)/4);
function label(a){return typeof a==='string'?a:[a?.种族,a?.race,a?.subrace,a?.种族来源?.name,a?.种族来源?.subrace].filter(Boolean).join(' ');}
function identity(a){const s=label(a),id=a?.种族来源?.subraceId??a?.subraceId??'';return /歌利亚|Goliath/i.test(s)||id.startsWith(AID+':')||a?.种族来源?.ancestryId===AID;}
function ancestry(a){if(!identity(a))return null;const s=label(a),id=String(a?.种族来源?.subraceId??a?.subraceId??'');if(/MPMM|高地歌利亚/.test(s)||id===AID+':ext-85834b9da91f5bfa')return null;
 for(const [k,v]of Object.entries(BLOOD))if(id===AID+':'+k||s.includes(v.short+'血脉')||s===v.label)return k;return null;}
const is2024=a=>!!ancestry(a),mode=a=>MODE.includes(a?.歌利亚用法)?a.歌利亚用法:'manual';
function read(a,key=POOL){const p=a?.职业资源?.[key];return n(p?.剩余)&&n(p?.上限)?{remaining:Math.min(p.剩余,p.上限),max:p.上限}: {remaining:0,max:key===POOL&&is2024(a)?maxUses(a):key===LARGE&&is2024(a)&&level(a)>=5?1:0};}
function spend(a,key=POOL){if(!is2024(a)||key===LARGE&&level(a)<5||!read(a,key).remaining)throw Error('当前能力已不可用，长休后恢复。');const p=a.职业资源[key];return {...a,职业资源:{...a.职业资源,[key]:{...p,剩余:p.剩余-1}}};}
function rows(a){if(!identity(a))return null;if(!is2024(a))return [{name:'岩石耐性',id:'goliath-mpmm-stone',level:1,max:maxUses(a),rest:'长休',goliath:true,isSpell:false,detail:'MPMM旧版：承伤时反应减免1d12＋体质调整值。'}];const b=BLOOD[ancestry(a)];return [{name:'巨人先祖',id:'goliath-ancestry',level:1,max:maxUses(a),rest:'长休',isSpell:false,goliath:true,aliases:[b.name,b.short+'血脉'],detail:b.short+' · '+b.detail},{name:'大型形态',id:'goliath-large',level:5,max:1,rest:'长休',isSpell:false,goliath:true,detail:'附赠动作，空间足够时大型10分钟，力量检定优势、移动+3米；提前结束无需动作。'}];}
function facts(a){if(!identity(a))return null;if(!is2024(a))return ['歌利亚 MPMM旧版：保留原先御寒、岩石耐性与熟练实际记录，不自动切换；强壮体格仅提高负重计算。'];return ['2024 歌利亚：基础中型类人生物，基础移动10.5米。强壮体格：挣脱擒抱属性检定优势、负重按大一级体型计算。',BLOOD[ancestry(a)].short+' · '+BLOOD[ancestry(a)].detail,'大型形态5级解锁，独立长休一次，持续10分钟。',...(active(a)?['当前大型形态生效，剩余约 '+Math.ceil(src(a).remainingSec/60)+' 分钟；基础移动+3米，力量检定优势。']:[])];}
function goliathNativeProfile(id){if(id!==AID||!root.BG3Body?.make)return null;return {...root.BG3Body.make({hands:2,traits:['powerful-build','size-medium']}),ancestryId:AID};}
function isLargeSource(s){return s?.kind==='status'&&s?.name===STATUS&&s?.statusName===STATUS&&s?.statusSource===SOURCE;}
function sourceValid(s){return isLargeSource(s)&&Object.keys(s).sort().join(',')===['kind','name','statusName','statusSource','remainingSec','clockSec','round'].sort().join(',')&&n(s.remainingSec)&&s.remainingSec>0&&s.remainingSec<=600&&(s.clockSec===null||n(s.clockSec))&&(s.round===null||n(s.round));}
const src=a=>a?.身体资料?.current?.source;
const active=a=>is2024(a)&&sourceValid(src(a))&&(a?.状况??[]).some(x=>x.名称===STATUS&&x.来源===SOURCE);
function clock(f){const w=f?.世界与场景??{},m=/^([01]\d|2[0-3]):([0-5]\d)$/u.exec(w.具体时间?.钟点??'');if(n(w.经过天数)&&w.经过天数>0&&m)return ((w.经过天数-1)*1440+Number(m[1])*60+Number(m[2]))*60;const hour=root.BG3UnifiedGameTime?.clock?.(f);return n(hour)?hour*3600:null;}
const round=f=>f?.当前遭遇?.战斗中===true&&n(f.当前遭遇.回合数)?f.当前遭遇.回合数:null;
function profile(a){const p=a?.身体资料;if(root.BG3Body?.validate?.(p))return clone(p);return goliathNativeProfile(AID);}
function unrelated(a,f,id){const p=profile(a);if(p?.current&&!isLargeSource(p.current.source)){const current=root.BG3Body?.current?.(a,f,id);if(current?.form==='current'||current?.source)return true;}return !!root.BG3Body?.activeNativeShape?.(a,f,id)||Boolean(root.BG3P7Race?.owned?.(a)&&root.BG3P7Race?.shape?.(a,f,id)!=='original'&&root.BG3P7Race?.shape?.(a,f,id)!=='normal');}
function canLarge(a,f,id){return is2024(a)&&level(a)>=5&&!active(a)&&!unrelated(a,f,id);}
function physical(a,f,id,seconds=600,opts={}){if(!is2024(a)||level(a)<5||!n(seconds)||seconds<1||seconds>600)throw Error('大型形态尚不可用。');const p=profile(a);if(!p)throw Error('当前身体资料不可用。');if(!opts.fromCombat&&unrelated(a,f,id))throw Error('当前另一个变形仍在生效。');
 const base=p.base;const form={...clone(base),standingCm:null,highestCm:null,widthCm:null,minWidthCm:null,minHeightCm:null,lengthCm:null,traits:[...new Set([...base.traits.filter(x=>!/^size-/u.test(x)),'powerful-build','size-large'])],description:'大型形态，所占空间扩大；实际高度、净空与通行由场景确定。'};
 const current={form,source:{kind:'status',name:STATUS,statusName:STATUS,statusSource:SOURCE,remainingSec:seconds,clockSec:clock(f),round:round(f)}};
 const status=[...(a.状况??[]).filter(x=>x.来源!==SOURCE),{名称:STATUS,来源:SOURCE,结束:'DM确认',说明:'剩余约 '+Math.ceil(seconds/60)+' 分钟；大型、移动+3米、力量检定优势。'}];
 return {...a,身体资料:{...p,current},状况:status};
}
function end(a){if(!a)return a;const p=a.身体资料,next={...a,状况:(a.状况??[]).filter(x=>x.来源!==SOURCE)};if(isLargeSource(p?.current?.source)){next.身体资料={...p};delete next.身体资料.current;}return next;}
function activate(a,f,id,spaceOK){if(spaceOK!==true)throw Error('需要确认实际空间足够容纳大型身体。');if(!canLarge(a,f,id))throw Error('当前形态或等级不允许大型形态。');return physical(spend(a,LARGE),f,id);}
function settleActor(a,f,id,before=null){if(!active(a))return isLargeSource(src(a))?end(a):a;if(unrelated(a,f,id))return end(a);const s=src(a),now=clock(f),r=round(f),elapsedClock=now!==null&&s.clockSec!==null?Math.max(0,now-s.clockSec):0,elapsedRound=r!==null&&s.round!==null&&r>=s.round?(r-s.round)*6:0,sec=s.remainingSec-Math.max(elapsedClock,elapsedRound);if(sec<=0)return end(a);if(sec===s.remainingSec&&now===s.clockSec&&r===s.round)return a;const out=physical(a,f,id,sec);if(s.clockSec!==null&&(now===null||now<s.clockSec))out.身体资料.current.source.clockSec=s.clockSec;return out;}
function setActor(f,id,a){if(id==='player'||id==='主角')return {...f,主角:a};const k=id.startsWith('companion:')?id.slice(10):id;if(!own(f.同伴档案,k))throw Error('未找到角色');return {...f,同伴档案:{...f.同伴档案,[k]:a}};}
function getActor(f,id){return id==='player'||id==='主角'?f.主角:f.同伴档案?.[id.startsWith('companion:')?id.slice(10):id];}
function change(f,id,op,arg){const a=getActor(f,id);if(!a||!identity(a))throw Error('当前角色不是歌利亚。');if(op==='mode'){if(!MODE.includes(arg))throw Error('请选择有效策略');return setActor(f,id,{...a,歌利亚用法:arg});}
 if(f.当前遭遇?.战斗中)throw Error('战斗中请从行动栏使用此能力。');
 if(op==='large')return setActor(f,id,activate(a,f,id,arg===true));if(op==='end')return setActor(f,id,end(a));if(op==='cloud'){if(ancestry(a)!=='cloud'||arg?.visible!==true||arg?.unoccupied!==true||typeof arg?.distanceFt!=='number'||arg.distanceFt<0||arg.distanceFt>30)throw Error('云之漫步需要9米内实际可见空位。');return setActor(f,id,spend(a));}throw Error('未知能力。');}
function migration(f,id,k){const a=getActor(f,id);if(!identity(a)||is2024(a)||!own(BLOOD,k)||f.当前遭遇?.战斗中)throw Error('仅允许在非战斗中主动将旧版歌利亚改用2024规则。');const label='歌利亚（Goliath）（'+BLOOD[k].label+'）',oldPool=a.职业资源?.['种族·岩石耐性']??a.职业资源?.岩石耐性,spent=oldPool&&n(oldPool.上限)&&n(oldPool.剩余)?Math.max(0,oldPool.上限-oldPool.剩余):0,cap=maxUses(a);
 let next={...a,种族:label,职业资源:{...a.职业资源,[POOL]:{上限:cap,剩余:Math.max(0,cap-spent),恢复:'长休'}}};
 delete next.职业资源[STONE];if(level(a)>=5)next.职业资源[LARGE]={上限:1,剩余:1,恢复:'长休'};
 // Remove only source-identifiable old ancestry grant entries; never remove another skill source.
 if(Array.isArray(a.能力来源?.entries)){const oldIds=new Set(a.能力来源.entries.filter(e=>e.field==='技能熟练'&&e.name==='运动'&&['种族','亚种'].includes(e.kind)).map(e=>e.id));let es=a.能力来源.entries.filter(e=>!oldIds.has(e.id)||e.field!=='技能熟练'||e.name!=='运动');next.能力来源={...a.能力来源,entries:es};if(oldIds.size&&!es.some(e=>e.field==='技能熟练'&&e.name==='运动'))next.技能熟练=(a.技能熟练??[]).filter(x=>x!=='运动');}
 if(!root.BG3Body?.validate?.(next.身体资料))next.身体资料=goliathNativeProfile(AID);
 return setActor(f,id,next);}
function view(a,f,id){const b=active(a),s=src(a);return {version:identity(a)?is2024(a)?'2024':'legacy':null,lineage:ancestry(a),largeActive:b,largeSeconds:b?s.remainingSec:0,baseSize:2,canLarge:canLarge(a,f,id),mode:mode(a),ancestryUse:read(a),largeUse:read(a,LARGE)};}
function combatProjection(a,f,id){if(identity(a)&&!is2024(a))return {goliathLegacyStone:true,goliathAncestry:'stone',goliathMode:mode(a)};if(!is2024(a))return {};const v=view(a,f,id),other=unrelated(a,f,id);return {goliath2024:true,goliathAncestry:v.lineage,goliathMode:v.mode,goliathLargeActive:v.largeActive&&!other,goliathLargeSeconds:other?0:v.largeSeconds,goliathLargeOriginalSize:2,goliathCanLarge:!other&&(v.canLarge||v.largeActive)};}
function combatCommit(a,f,id,battleActor){if(!is2024(a)||battleActor?.goliath2024!==true)return a;if(!battleActor.goliathLargeActive||unrelated(a,f,id))return active(a)||isLargeSource(src(a))?end(a):a;const sec=Number.isSafeInteger(battleActor.goliathLargeSeconds)?battleActor.goliathLargeSeconds:Math.max(0,((battleActor.goliathLargeUntilTurn??0)-(battleActor.turns??0))*6);if(sec<=0)return end(a);return physical(a,f,id,Math.min(600,sec),{fromCombat:true});}
function speed(a){if(!identity(a))return null;if(root.BG3P7Race?.noGear?.(a)||unrelated(a,undefined,undefined))return null;const m=a.移动力??a.移动速度;return (Number.isFinite(m)?m:is2024(a)?10.5:9)+(active(a)?3:0);}
function advantage(a,check,ability){if(!identity(a)||!check||/豁免|攻击|命中/u.test(check))return false;if(/挣脱擒抱|摆脱擒抱|脱离擒抱|解除擒抱/u.test(check))return true;return active(a)&&(['力量','力量检定','运动'].includes(check)||ability==='力量'&&/检定|举起|推开|攀爬|跳跃/u.test(check));}
function capacity(a,strength){if(!identity(a)||!Number.isFinite(strength)||unrelated(a,undefined,undefined))return null;const b=root.BG3Body?.current?.(a),size=b?.traits?.includes('size-large')?3:b?.traits?.includes('size-medium')?2:active(a)?3:2;const pb=size>2?Math.pow(2,size-1):2;return {size,carrySize:Math.min(5,size+1),lb:Math.round(strength*15*pb),kg:Math.round(strength*15*pb*0.45359237*100)/100};}
function reconcile(f,before,ctx={}){if(!f?.主角)return f;let next=f;const entries=[['player',f.主角],...Object.entries(f.同伴档案??{}).map(([k,a])=>['companion:'+k,a])];for(const [id,a]of entries){if(identity(a)&&!ctx.localCombat){const old=before&&getActor(before,id);let b=a;if(active(old)&&sourceValid(src(a))&&!active(a))b={...a,状况:[...(a.状况??[]).filter(e=>e.来源!==SOURCE),...old.状况.filter(e=>e.来源===SOURCE)]};next=setActor(next,id,settleActor(b,next,id));}}
 if(ctx.localCombat||before?.当前遭遇?.战斗中||f.当前遭遇?.战斗中)return next;
 const a=next.主角,old=before?.主角,p=String(ctx.message??'').trim(),reply=String(ctx.reply??'').replace(/[「『“"][^」』”"\r\n]*[」』”"]/gu,'');if(!is2024(a)||!p)return next;const actual=re=>p.split(/[。；，！？\r\n]/u).some(x=>re.test(x)&&!/(?:如果|假设|不(?:再|想|会|要|去|使用|变|进入|发动|启用|恢复|结束|传送)|别|阻止|曾经|会怎么样|能否|可以吗|打算|准备)/u.test(x));
 if(active(a)&&actual(/恢复原形|结束大型形态/u)&&/恢复原形|身形恢复|变回中型|大型形态结束/u.test(reply))return setActor(next,'player',end(a));
 if(!active(a)&&actual(/变成大型形态|进入大型形态|发动大型形态|启用大型形态/u)&&/空间足够|空间宽敞|净空足够/u.test(reply)&&/你.{0,40}(?:进入大型形态|变为大型|变成大型|身形扩大)/u.test(reply)&&!/(?:未能|不能|无法)(?:进入|变大|变为大型)/u.test(reply)){try{return change(next,'player','large',true);}catch{return next;}}
 // Non-combat short teleport: explicit actual request + concrete destination evidence, no movement across location ids.
 if(ancestry(a)==='cloud'&&actual(/云巨人.{0,8}(?:传送|跳跃)|云之漫步/u)&&read(a).remaining>0&&before?.世界与场景?.当前地点===f.世界与场景?.当前地点&&before?.世界与场景?.当前区域===f.世界与场景?.当前区域){
 for(const clause of reply.split(/[。！？；\r\n]/u)){const m=/(\d+(?:\.\d+)?)\s*(?:米|尺)/u.exec(clause);if(!m||!/你.{0,30}(?:传送|瞬移|抵达)/u.test(clause)||!/可见|看得见|看清/u.test(clause)||!/空位|无人占据|未被占据/u.test(clause)||/未能|尝试|无法|如果|计划|可以传送/u.test(clause))continue;const d=Number(m[1])*(m[0].includes('米')?1/0.3:1);try{return change(next,'player','cloud',{visible:true,unoccupied:true,distanceFt:d});}catch{}}
 }return next;}
function filterCommands(commands,prior){const pools=[POOL,LARGE,STONE],unescape=x=>x.replace(/~1/g,'/').replace(/~0/g,'~');
 for(let i=commands.length-1;i>=0;i--){const c=commands[i];let p;try{if(c?.reason==='json_patch')p=JSON.parse(c.full_match);}catch{}const path=String(p?.path??c?.args?.[0]??'');
  if(/(?:^|[\/["'.])歌利亚用法(?:$|[\/\]"'.])/u.test(path)||pools.some(k=>path.includes(k)&&path.includes('职业资源'))||p?.value?.来源===SOURCE){commands.splice(i,1);continue;}
  if(!p?.value||typeof p.value!=='object')continue;let changed=false;
  const clean=v=>{if(!v||typeof v!=='object')return;if(Array.isArray(v)){for(let j=v.length-1;j>=0;j--)if(v[j]?.来源===SOURCE){v.splice(j,1);changed=true;}else clean(v[j]);return;}for(const k of Object.keys(v)){if(k==='歌利亚用法'||k==='职业资源'&&obj(v[k])){if(k==='歌利亚用法'){delete v[k];changed=true;}else for(const n of pools)if(own(v[k],n)){delete v[k][n];changed=true;}}else clean(v[k]);}};
  const retainPools=(target,old)=>{if(!obj(target))return;for(const k of pools){if(own(target,k)){delete target[k];changed=true;}if(own(old,k)){target[k]=clone(old[k]);changed=true;}}};
  const keep=(v,old)=>{if(!obj(v))return;if(own(old,'歌利亚用法')){v.歌利亚用法=old.歌利亚用法;changed=true;}if(Array.isArray(v.状况)&&active(old)){v.状况.push(...old.状况.filter(e=>e.来源===SOURCE));changed=true;}if(obj(v.职业资源)||pools.some(k=>own(old?.职业资源,k))){if(!obj(v.职业资源))v.职业资源={};retainPools(v.职业资源,old?.职业资源);}};
  clean(p.value);
  if(path==='/主角')keep(p.value,prior.主角);
  if(path==='/同伴档案')for(const [k,v]of Object.entries(p.value))keep(v,prior.同伴档案?.[k]);
  let m=/^\/同伴档案\/([^/]+)(?:\/(职业资源|状况))?$/u.exec(path);
  const old=path.startsWith('/主角/')?prior.主角:m?prior.同伴档案?.[unescape(m[1])]:null;
  if(m&&!m[2])keep(p.value,old);
  if((path==='/主角/职业资源'||m?.[2]==='职业资源')&&obj(p.value))retainPools(p.value,old?.职业资源);
  if((path==='/主角/状况'||m?.[2]==='状况')&&Array.isArray(p.value)&&active(old)){p.value.push(...old.状况.filter(e=>e.来源===SOURCE));changed=true;}
  if(changed){c.full_match=JSON.stringify(p);if(c.args?.length>=2)c.args[1]=JSON.stringify(p.value);}
 }}
root.BG3Goliath=Object.freeze({AID,POOL,LARGE,STONE,SOURCE,STATUS,BLOOD,MODE,identity,ancestry,is2024,mode,maxUses,read,spend,rows,facts,nativeProfile:goliathNativeProfile,isLargeSource,sourceValid,active,clock,round,physical,end,activate,canLarge,settleActor,change,migration,view,combatProjection,combatCommit,speed,advantage,capacity,reconcile,filterCommands});
})(globalThis);
