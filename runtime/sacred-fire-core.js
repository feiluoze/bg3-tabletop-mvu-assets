/* P07 圣火：纯履历、有效属性、资源与授权规则。角色本体不因武艺/官职/信仰自动改变。 */
;(function(root){'use strict';
const K='圣火淬体',V=1,FI=881114,WA=881115;
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x),cl=x=>JSON.parse(JSON.stringify(x)),n=(v,d=0)=>Number.isFinite(+v)?+v:d, lv=a=>Math.max(1,Math.min(20,n(a?.等级,a?.level??1))), mod=x=>Math.floor((x-10)/2);
const jobs=(a,j,s)=>{const q=a?.职业等级?.[j];return q&&(q.子职===s||j==='战士'&&q.子职==='天庭龙卫')?Math.max(0,n(q.等级)):0};
const fighter=a=>jobs(a,'战士','天廷龙卫'),warlord=a=>jobs(a,'督军','昊天将军');
const types=['淬身','锻体','升格'],sources=['军府淬火礼','将门百炼礼','军府高阶仪式','剧情一层','剧情二层','龙帝亲赐','特殊背景'];
const fresh=()=>({v:V,highest_tempering_tier:0,hp_delta_applied_tier:0,tempering_sources:[],compensation:{},stance:null});
function validate(q){
 if(!obj(q)||q.v!==V||![0,1,2,3].includes(q.highest_tempering_tier)||![0,1,2,3].includes(q.hp_delta_applied_tier)||q.hp_delta_applied_tier>q.highest_tempering_tier||!Array.isArray(q.tempering_sources)||q.tempering_sources.length>32||!obj(q.compensation)||![null,'壁垒','战锤','彗星'].includes(q.stance))return false;
 const ids=new Set();let hi=0;for(const s of q.tempering_sources){if(!obj(s)||!sources.includes(s.source)||![1,2,3].includes(s.tier)||s.completed!==true||typeof s.id!=='string'||!s.id.length||s.id.length>140||ids.has(s.id)||typeof s.authority!=='string'||s.authority.length>40||s.tier===3&&(s.source!=='龙帝亲赐'||s.authority!=='申阳'))return false;ids.add(s.id);hi=Math.max(hi,s.tier)}
 return hi===q.highest_tempering_tier&&Object.keys(q.compensation).every(k=>['dragon','warlord','duplicate'].includes(k))&&Object.values(q.compensation).every(x=>['运动','察觉','威吓','历史'].includes(x))
}
function read(a){return validate(a?.[K])?cl(a[K]):fresh()}
function tier(a){return read(a).highest_tempering_tier}
function effect(a){const q=tier(a),train=warlord(a)>=1;return {tier:q,loadMultiplier:q>=1||train?2:1,endurance:q>=1||train,magicStrikes:q>=2,aging:q===3?.1:1,mental:q===3,resistances:q===3?['fire','force']:[],hpPerLevel:q,stat:q===3?{力量:2,体质:2}:q===2?{力量:1,体质:1}:q===1?{力量:1}:{},cap:q===3?22:20}}
function ability(a,key,raw){if(!Number.isFinite(raw))return raw;const e=effect(a),b=e.stat[key]??0;return b?Math.max(raw,Math.min(e.cap,raw+b)):raw}
function extraHP(a){return tier(a)*lv(a)}
function deltaFor(a,b,getAbility){const ca=getAbility?getAbility(a,'体质'):ability(a,'体质',n(a?.六维属性?.体质,10)),cb=getAbility?getAbility(b,'体质'):ability(b,'体质',n(b?.六维属性?.体质,10));return (mod(cb)-mod(ca)+tier(b)-tier(a))*lv(b)}
function proofOK(a,p){if(!obj(p)||p.verified!==true||p.completed!==true||typeof p.id!=='string'||!p.id||p.id.length>140||!sources.includes(p.source)||![1,2,3].includes(p.tier))return false;
 switch(p.source){case '军府淬火礼':return p.tier===1&&fighter(a)>=3&&['军府','卫府','天廷'].includes(p.authority);
 case '将门百炼礼':return p.tier===2&&warlord(a)>=3&&['军府','神策府','龙子'].includes(p.authority);
 case '军府高阶仪式':return p.tier===2&&fighter(a)>=10&&['军府','神策府','龙子'].includes(p.authority);
 case '剧情一层':return p.tier===1&&['军府','卫府','天廷','龙子'].includes(p.authority);
 case '剧情二层':return p.tier===2&&['龙子','神策府'].includes(p.authority);
 case '龙帝亲赐':return p.tier===3&&p.authority==='申阳';
 case '特殊背景':return p.tier===1&&p.authority==='正式背景'&&p.backgroundId&&['ct_retired_guard','ct_bastion_tempered'].includes(p.backgroundId);default:return false}}
function grant(a,p,getAbility){if(!proofOK(a,p))throw Error('缺少合法已完成仪式／授权回执');const st=read(a);if(st.tempering_sources.some(s=>s.id===p.id))return {actor:a,delta:0,duplicate:true};
 if(st.tempering_sources.some(s=>s.source===p.source&&['军府淬火礼','将门百炼礼','军府高阶仪式','龙帝亲赐','特殊背景'].includes(s.source)))return {actor:a,delta:0,duplicate:true};
 if(st.tempering_sources.length>=32)throw Error('仪式履历已满，需核对既有来源');const old=st.highest_tempering_tier;
 st.tempering_sources.push({id:p.id,source:p.source,authority:p.authority,completed:true,tier:p.tier});st.highest_tempering_tier=Math.max(old,p.tier);
 let next={...a,[K]:st};const delta=deltaFor(a,next,getAbility);
 if(st.highest_tempering_tier>old){const hp=a.生命值;if(!hp||!Number.isFinite(hp.最大)||!Number.isFinite(hp.当前))throw Error('角色缺少有效生命值');const max=Math.max(1,hp.最大+delta);const current=hp.当前>0&&a.生命状态!=='死亡'&&a.状态!=='死亡'?Math.min(max,hp.当前+Math.max(0,delta)):Math.min(hp.当前,max);st.hp_delta_applied_tier=st.highest_tempering_tier;next={...next,[K]:st,生命值:{...hp,最大:max,当前:current}};}
 return {actor:syncPools(next),delta,duplicate:false,old,tier:st.highest_tempering_tier};
}
function lock(a,old){if(!a)return a;let next={...a};if(validate(old?.[K]))next[K]=cl(old[K]);else delete next[K];return next}
function choose(a,kind,value){const q=read(a);const s=(a.技能熟练||[]);const choices=kind==='dragon'&&fighter(a)>=3?['威吓','察觉']:kind==='warlord'&&warlord(a)>=1?['威吓','历史']:kind==='duplicate'&&fighter(a)>=3&&q.tempering_sources.some(x=>x.source==='军府淬火礼')&&q.tempering_sources.some(x=>x.tier>=1&&x.source!=='军府淬火礼'&&q.tempering_sources.indexOf(x)<q.tempering_sources.findIndex(y=>y.source==='军府淬火礼'))?['运动','察觉','威吓']:[];
 if(!choices.includes(value)||q.compensation[kind]||s.includes(value)||trainingSkills(a).includes(value))throw Error('不存在该熟练选择或已经获得');q.compensation[kind]=value;return {...a,[K]:q}}
function trainingSkills(a){const q=read(a),out=[];if(fighter(a)>=3)out.push(q.compensation.dragon,q.compensation.duplicate);if(warlord(a)>=1)out.push(q.compensation.warlord);return [...new Set(out.filter(Boolean))]}
function chooseStance(a,k){if(warlord(a)<1||!['壁垒','战锤','彗星'].includes(k))throw Error('当前不具备巍京取向或选项非法');return {...a,[K]:{...read(a),stance:k}}}
function pools(a){let x={},f=fighter(a),w=warlord(a);if(tier(a)>=2)x.圣火威压=[1,'短休'];if(f>=7)x.龙卫换装护体=[2,'短休'];if(f>=10)x.龙威镇阵=[f>=18?3:2,'短休'];if(f>=15)x.圣火复燃=[1,'长休'];if(f>=18)x.昊天金身=[1,'长休'];if(w>=15)x.三军夺气=[2,'短休'];if(w>=18)x.昊天大阵=[1,'长休'];return x}
const names=['圣火威压','龙卫换装护体','龙威镇阵','圣火复燃','昊天金身','三军夺气','昊天大阵'];
function syncPools(a,mode){if(!a?.职业等级)return a;const old=a.职业资源??{},p={...old},req=pools(a);for(const name of names){if(!req[name]){delete p[name];continue}const [cap,rest]=req[name],q=old[name];p[name]={上限:cap,剩余:mode==='long'||mode==='short'&&rest==='短休'?cap:q?Math.max(0,cap-Math.max(0,n(q.上限)-n(q.剩余))):cap,恢复:rest}}
 return {...a,职业资源:p}}
function damageReduction(a,ctx={}){if(ctx.magical||!['slashing','piercing','bludgeoning'].includes(ctx.type))return 0;const pb=2+Math.floor((lv(a)-1)/4),con=Math.floor((ability(a,'体质',n(a?.六维属性?.体质,10))-10)/2);return Math.max(tier(a)>=3?pb:0,fighter(a)>=7&&ctx.mediumHeavyArmor&&ctx.weaponAttack?Math.max(1,con):0)}
function ritualEvidence(a,e,reply,message,loc){
 if(e?.类型!=='手札事项'||e?.动作!=='圣火仪式'||typeof e.依据!=='string'||e.依据.length<8||e.依据.length>240||!reply.includes(e.依据)||!/淬|锻|升格|圣火/.test(message))return null;
 const quote=e.依据;if(/(?:未|尚待|如果|将要|打算|可能|传闻|假如|尝试|拒绝|失败|梦境|伪造|准备|预约)/u.test(quote)||!/完成|礼成|亲赐|赐予|受赐/u.test(quote))return null;
 const name=a?.姓名;if(!name||!quote.includes(name)&&e.角色!=='主角'||e.角色==='主角'&&!quote.includes(name)&&!/(?:你|主角)/u.test(quote))return null;
 const source=e.仪式,auth=e.主持,rank=source==='龙帝亲赐'?3:['将门百炼礼','军府高阶仪式','剧情二层'].includes(source)?2:1;
 if(!quote.includes(auth)&&!(auth==='申阳'&&quote.includes('昊天龙帝')))return null;
 if(!/巍京|天城|神策府|卫府|军府|长垣|震旦|南皋|上阳|伏鸿|抚州/u.test(loc))return null;
 if(rank===3&&!/(?:申阳|昊天龙帝).{0,45}(?:亲赐|赐予).{0,45}升格|龙帝升格.{0,45}(?:申阳|昊天龙帝).{0,20}亲赐/u.test(quote))return null;
 const signature=[source,auth,loc,quote].join('|');let h=2166136261;for(const c of signature){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
 const p={source,authority:auth,id:'sfire-'+(h>>>0).toString(36),tier:rank,completed:true,verified:true};return proofOK(a,p)?p:null
}
function stateEvents(state,events,reply,message,getAbility){if(!state||state.当前遭遇?.战斗中)return state;let out=state;const loc=[state.世界与场景?.当前区域,state.世界与场景?.当前地点].filter(Boolean).join('·');for(const e of events??[]){const id=e.角色==='主角'?'主角':e.角色;const a=id==='主角'?out.主角:out.同伴档案?.[id];if(!a||id!=='主角'&&a.位置!=='在队')continue;const p=ritualEvidence(a,e,String(reply??''),String(message??''),loc);if(!p)continue;try{const z=grant(a,p,getAbility).actor;out=id==='主角'?{...out,主角:z}:{...out,同伴档案:{...out.同伴档案,[id]:z}}}catch{}}
 return out}
const api={K,FI,WA,validate,read,tier,effect,ability,extraHP,deltaFor,grant,lock,choose,chooseStance,trainingSkills,fighter,warlord,syncPools,pools,damageReduction,stateEvents,ritualEvidence};
root.BG3SacredFire=Object.freeze(api);if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis==='object'?globalThis:this);

