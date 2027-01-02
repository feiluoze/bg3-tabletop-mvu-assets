/* Cathay player-race core, CT-01/CT-02. Pure validation/reducer, exact identity and source.
 * Native runtime supplies verified context/dice, and atomically commits actor + effect.
 * No random, global state, health/turn/action/slot/inventory mutations in this module. */
;(function(root){'use strict';
if(root.BG3CathayRace)return;
const KEY='震旦种族状态',VERSION=2;
const O=x=>x!==null&&typeof x==='object'&&!Array.isArray(x), A=x=>Array.isArray(x)?x:[], cp=x=>JSON.parse(JSON.stringify(x)),T=x=>typeof x==='string'?x.trim():'',int=(x,a=0,b=1e6)=>Number.isSafeInteger(x)&&x>=a&&x<=b, uniq=x=>[...new Set(x)], one=(x,a)=>a.includes(x);
const AB=['力量','敏捷','体质','智力','感知','魅力'], SK=['运动','体操','巧手','隐匿','奥秘','历史','调查','自然','宗教','驯兽','洞悉','医药','察觉','求生','欺瞒','威吓','表演','游说'];
const POL=['阳仪','阴仪'], SPELL={
 阳仪:[{id:'fire_bolt',name:'火焰箭',tier:0,level:1},{id:'burning_hands',name:'燃烧之手',tier:1,level:3},{id:'scorching_ray',name:'灼热射线（2环）',tier:2,level:5}],
 阴仪:[{id:'minor_illusion',name:'初级幻影',alias:'次级幻影',tier:0,level:1},{id:'thirdparty_silent_image',name:'无声幻影',tier:1,level:3,concentration:true},{id:'invisibility',name:'隐形术（2环）',tier:2,level:5,concentration:true}]
};
const VALID_TOOLS=['炼金工具','炼金用品','炼金术士用品','酿酒工具','书法工具','木匠工具','制图工具','鞋匠工具','厨师工具','厨师用具','玻璃匠工具','珠宝匠工具','皮匠工具','皮革匠工具','石匠工具','画家用品','画家用具','制陶工具','陶匠工具','铁匠工具','工匠工具','修补匠工具','织工工具','织布工具','木雕工具','伪装工具','易容工具','伪造工具','草药工具','领航工具','毒药工具','制毒工具','制毒师工具','盗贼工具','水上载具','陆上载具','乐器','游戏套组'];
const TOOL=(s)=>VALID_TOOLS.includes(s)||/^(?:乐器|游戏套组|工匠工具)[：:（(][^<>\r\n]{1,25}[）)]?$/u.test(s);
const NAMES={ct_dragonblood:'震旦龙裔',ct_human:'震旦人类',ct_skaven:'斯卡文鼠人',ct_ogre:'震旦食人魔',ct_ape:'南疆猿族',ct_qingqiu:'青丘狐',ct_construct:'震旦机关人',ct_jiangshi:'僵尸',ct_tiger:'震旦虎人'};
const FRAMES=['wood','heavy','light'],FRAME_NAMES=['木石机体','重型机体','轻型机体'],CONTROLS=['bound','free'];
const KNOWN_OBSOLETE=['houseSkill','houseTool','bullSkill','bullLanguage','bullTool'];
function properLanguage(x,excluded){return typeof x==='string'&&T(x)&&T(x).length<=30&&!excluded.includes(T(x))&&!/[<>\r\n]/u.test(x)}
function identity(a){const s=a?.种族来源??(a?.origin==='cathay'?a:null);if(!O(s)||s.origin!=='cathay'||!O(s.choices)||!Object.hasOwn(NAMES,s.ancestryId)||s.name!==NAMES[s.ancestryId])return null;
 const c=s.choices,k=s.ancestryId,p={ancestryId:k,name:s.name,origin:'cathay',choices:cp(c),dragon:k==='ct_dragonblood',human:k==='ct_human',skaven:k==='ct_skaven',ogre:k==='ct_ogre',ape:k==='ct_ape',fox:k==='ct_qingqiu',construct:k==='ct_construct',jiangshi:k==='ct_jiangshi',tiger:k==='ct_tiger'};
 if(KNOWN_OBSOLETE.some(x=>Object.hasOwn(c,x)))return null;if(!p.skaven&&(Object.hasOwn(s,'subraceId')||Object.hasOwn(s,'subrace')))return null;
 for(const r of ['skillReplacement','skillReplaceStealth','skillReplaceDeception','branchSkillReplacement'])if(c[r]!==undefined&&!SK.includes(c[r]))return null;
 if(c.branchToolReplacement!==undefined&&!TOOL(c.branchToolReplacement))return null;
 if(p.dragon){if(!POL.includes(c.currentPolarity)||!['奥秘','历史','游说'].includes(c.skill)||!['智力','感知','魅力'].includes(c.casting))return null;return {...p,index:POL.indexOf(c.currentPolarity),initialPolarity:c.currentPolarity};}
 if(p.human){if(!SK.includes(c.skill)||!properLanguage(c.language,['通用语','震旦官话']))return null;return p;}
 if(p.skaven){const b=batchProfile(s);if(!b)return null;const skills=[c.skillReplaceStealth??'隐匿',c.skillReplaceDeception??'欺瞒',...b.skills.map((k,i)=>i===0?c.branchSkillReplacement??k:k)];if(uniq(skills).length!==skills.length)return null;return {...p,...b,index:P.findIndex(x=>x.subraceId===b.subraceId)};}
 if(p.ogre)return {...p,fixed:{体质:2,力量:1}};
 if(p.ape){if(!['运动','体操'].includes(c.skill))return null;return p;}
 if(p.tiger)return {...p,fixed:{力量:2,敏捷:1}};
 let q=batch3Profile(a);if(!q)return null;
 if(q.construct&&q.index===0&&!TOOL(c.tool))return null;if(q.construct&&c.module==='工具手'&&(!TOOL(c.toolHand)||['水上载具','陆上载具','草药工具','领航工具','毒药工具','伪装工具','易容工具','伪造工具','乐器','游戏套组'].includes(c.toolHand)))return null;
 return {...p,...q};}
function level(a,n){if(int(n,1,20))return n;const r=a?.职业等级??a?.职业?.职业等级;let sum=O(r)?Object.values(r).reduce((v,x)=>v+(int(x?.等级,1,20)?x.等级:0),0):0;return int(sum,1,20)?sum:int(a?.等级,1,20)?a.等级:int(a?.level,1,20)?a.level:1}
const pb=l=>2+Math.floor((Math.max(1,Math.min(20,l))-1)/4);
function mod(a,k,ctx={}){const m=ctx.modifiers?.[k];if(int(m,-15,15))return m;const v=a?.六维属性?.[k]??a?.属性?.[k]??ctx.attributes?.[k];return int(v,1,30)?Math.floor((v-10)/2):0;}
function abilityAllocation(base,mode,choices={},idOrActor){
 const p=identity(idOrActor);if(!p||!O(base)||AB.some(k=>!int(base[k],1,20)))return {ok:false,reason:'身份或属性基础无效'};
 let delta={};
 if(p.fox){const c={...p.choices,...choices};const q=foxAllocation(base,level(idOrActor,choices.level),c);return q?{ok:true,delta:q.delta,result:q.result,tailCount:q.tailCount}:{ok:false,reason:'青丘狐尾属性未选择或超过20点'};}
 if(mode==='fixed'&&(p.construct||p.jiangshi)){const q=fixedAllocation(p,choices);if(!q)return {ok:false,reason:'请选择符合该流派或分支的固定属性'};delta=q;}
 else if(mode==='fixed'&&p.dragon)delta={魅力:2,体质:1};
 else if(mode==='fixed'&&(p.skaven||p.ogre||p.tiger))delta=cp(p.fixed);
 else if(mode==='fixed'&&p.ape){const x=choices.bonusOne??p.choices.bonusOne;if(!AB.includes(x)||x==='敏捷')return {ok:false,reason:'猿族须选非敏捷属性+1'};delta={敏捷:2,[x]:1};}
 else if(mode==='fixed'&&p.human||mode==='three'||mode==='free111'){
   const a=A(choices.stats??choices.bonusStats);if(a.length!==3||uniq(a).length!==3||a.some(k=>!AB.includes(k)))return {ok:false,reason:'请选择三个不同属性各+1'};
   delta=Object.fromEntries(a.map(k=>[k,1]));
 }else if(mode==='two'||mode==='free21'){
   const x=choices.bonusTwo,y=choices.bonusOne;if(!AB.includes(x)||!AB.includes(y)||x===y)return {ok:false,reason:'请选择两个不同属性+2/+1'};
   delta={[x]:2,[y]:1};
 }else return {ok:false,reason:'请选择合法配点模式'};
 const result=Object.fromEntries(AB.map(k=>[k,base[k]+(delta[k]??0)]));
 return AB.some(k=>result[k]>20)?{ok:false,reason:'建角属性不得超过20'}:{ok:true,delta,result};
}
const USED=['guard','spell1','spell2','harmony','shadow','poison','empower','rally','foxCommand','foxImage','foxCommandNoSave','foxEyebite','foxTrueForm','antibody','zombieEndurance'];
function fresh(p){return {version:VERSION,ancestryId:p.ancestryId,...(p.skaven?{subraceId:p.subraceId}:{}),...(p.dragon?{currentPolarity:p.initialPolarity}:{}),...(p.jiangshi?{controlState:p.initialControlState}:{}),used:Object.fromEntries(USED.map(k=>[k,0])),effects:{},refs:{},teaching:[],form:{},calendar:{longRest:0,shortRest:0},lastRest:{},receipts:[]};}
function state(a){const p=identity(a);if(!p)return null;const x=a?.[KEY];if(x===undefined)return fresh(p);
 if(!O(x)||x.version!==VERSION||x.ancestryId!==p.ancestryId||(p.skaven?x.subraceId!==p.subraceId:Object.hasOwn(x,'subraceId'))||!O(x.used)||Object.keys(x.used).length!==USED.length||USED.some(k=>!int(x.used[k],0,1e6))||!O(x.effects)||!O(x.refs)||!O(x.form)||!O(x.calendar)||!int(x.calendar.longRest)||!int(x.calendar.shortRest)||!O(x.lastRest)||!Array.isArray(x.teaching)||x.teaching.length||!Array.isArray(x.receipts)||(p.dragon?!POL.includes(x.currentPolarity):Object.hasOwn(x,'currentPolarity'))||(p.jiangshi?!CONTROLS.includes(x.controlState):Object.hasOwn(x,'controlState')))return null;
 return cp(x);}
function grants(a,l){const p=identity(a),s=state(a);if(!p||!s)return null;const L=level(a,l),c=p.choices,src='cathay:'+p.ancestryId;
 if(p.skaven)return batchGrants(a,p,L,s);if(p.fox||p.construct||p.jiangshi)return batch3Grants(a,p,L,s);
 const skills=[],languages=['通用语'],features=[],spells=[];let size='中型',creatureType='类人生物',darkvision=0,climbFt=0,carryMultiplier=1,carrySizeMultiplier=1,reachBonusFt=0,intMax=null,claw=null;
 if(p.dragon){skills.push(c.skillReplacement??c.skill);languages.push('震旦官话','龙语');features.push('阴阳护身','阴阳流转',...(L>=5?['宁和应法']:[]));for(const q of SPELL[s.currentPolarity].filter(x=>L>=x.level))spells.push({...q,source:src,casting:c.casting,castingAbility:({智力:'INT',感知:'WIS',魅力:'CHA'})[c.casting],freeUses:q.tier===0?null:1,freeRemaining:q.tier===0?null:Math.max(0,1-s.used['spell'+q.tier])});}
 if(p.human){skills.push(c.skillReplacement??c.skill);languages.push('震旦官话',T(c.language));carryMultiplier=1.25;features.push('人类负重');}
 if(p.ogre){languages.push('食人魔语');size='大型';creatureType='巨人';darkvision=18;carrySizeMultiplier=2;reachBonusFt=5;intMax=16;features.push('长臂','大块头','铁胃','战争之犬','动量');}
 if(p.ape){skills.push(c.skillReplacement??c.skill);languages.push('南疆猿语');climbFt=30;features.push('攀岩走树','猿跃','攀援止坠');}
 if(p.tiger){languages.push('震旦官话');darkvision=18;features.push('虎爪');claw={dice:L>=5?'1d8':'1d6',type:'slashing',abilityOptions:['STR','DEX'],proficient:true,rangeFt:5,action:'action'};}
 return {ancestryId:p.ancestryId,skills:uniq(skills),tools:[],vehicles:[],weapons:[],armor:[],armors:[],protection:[],saves:[],languages:uniq(languages),size,creatureType,speedFt:30,speed:9,darkvision,climbFt,climb:climbFt*.3,carryMultiplier,carrySizeMultiplier,reachBonusFt,intMax,source:src,spells,features,resistances:[],immunities:[],conditionImmunities:[],claw};}
function batchGrants(a,p,L,s){const g=batchGrant(a,L,s?.refs?.bloodContractIds),c=p.choices,src='cathay:'+p.ancestryId,spells=[];const b=p.subraceId,skills=[c.skillReplaceStealth??'隐匿',c.skillReplaceDeception??'欺瞒',...p.skills.map((x,i)=>i===0?c.branchSkillReplacement??x:x)],tools=p.tools.map((x,i)=>i===0?c.branchToolReplacement??x:x),languages=[...g.languages];
 if(b==='ct_skaven_4'){const found=Object.entries(damageCantrips).find(([id,name])=>c.cantrip===id||c.cantrip===name);if(found)spells.push({id:found[0],name:found[1],tier:0,level:1,source:src,casting:'智力',castingAbility:'INT',freeRemaining:null});}
 const features=['首鼠两端','抱头鼠窜','鼠多势众',...({ct_skaven_1:['先行潜伏','遁影','血契历练'],ct_skaven_2:['碎晶炼金'],ct_skaven_3:['腐蚀之爪','毒血'],ct_skaven_4:['恐怖十三','武器组助手','工坊行装'],ct_skaven_5:['领袖之声',...(L>=3?['收拢队形']:[])]}[b])];
 return {...g,skills:uniq(skills),tools:uniq(tools),vehicles:tools.filter(x=>x.endsWith('载具')),languages:uniq(languages),armor:[],armors:[],protection:[],source:src,speed:9,climb:(g.climbFt||0)*.3,carryMultiplier:1,carrySizeMultiplier:1,spells,features,resistances:[],immunities:g.poisonImmune?['poison','poisoned','disease']:[],conditionImmunities:g.poisonImmune?['中毒','疾病']:[],claw:b==='ct_skaven_3'?{dice:'1d'+batchDice(L).claw,type:'piercing',ability:'STR',proficient:true}:null};}
function batch3Grants(a,p,L,s){
 const c=p.choices,src='cathay:'+p.ancestryId,skills=[],tools=[],languages=['通用语'],features=[],spells=[];
 let speed=9,darkvision=0,blindsight=0,size='中型',creatureType=p.fox?'精类':p.construct?'构装体':'不死生物';
 if(p.fox){skills.push(c.skillReplacement??c.skill);languages.push('木族语');features.push('九尾成长',...([['化兵',3],['敕令',5],['祝祷',7],['幻景',10],['摄令',13],['摄心目光',16],['九尾真身',20]].filter(x=>L>=x[1]).map(x=>x[0])));for(const x of FOX_SPELLS.filter(x=>L>=x.required))spells.push({...x,level:x.required,source:src,casting:'魅力',castingAbility:'CHA',freeUses:x.max,freeRemaining:x.max===null?null:Math.max(0,x.max-(s?.used?.[x.pool]??0))});}
 if(p.construct){languages.push('震旦官话');features.push('机关躯体',FRAME_NAMES[p.index],c.module);if(p.index===0){skills.push(c.skillReplacement??c.skill);tools.push(c.branchToolReplacement??c.tool);languages.push(c.language);}if(p.index===2)speed=10.5;}
 if(p.jiangshi){languages.push(c.language);features.push('跳跃僵尸','死亡坚毅','尸爪','灵魂摄入','精华匮乏');if(s.controlState==='bound'){blindsight=3;features.push('面符');}else darkvision=18;if(p.initialControlState==='free')skills.push(c.skillReplacement??c.skill);}
 return {ancestryId:p.ancestryId,skills:uniq(skills),tools:uniq(tools),vehicles:tools.filter(x=>x.endsWith('载具')),weapons:[],armor:[],armors:[],protection:[],saves:[],languages:uniq(languages),size,creatureType,speedFt:speed/.3,speed,darkvision,blindsight,carryMultiplier:1,carrySizeMultiplier:p.construct&&p.index===1?2:1,source:src,spells,features,tailCount:p.fox?tails(L):null,module:p.construct?c.module:null,immunities:p.construct?['magicSleep']:[],resistances:p.jiangshi?(s.controlState==='bound'?['necrotic','falling']:['falling']):[],saveAdvantages:p.jiangshi&&s.controlState==='bound'?['魅惑']:[],vulnerabilities:p.jiangshi?['radiant']:[],conditionImmunities:p.construct?['魔法睡眠']:[],noFood:p.construct||p.jiangshi,noBreathing:p.construct||p.jiangshi,noSleep:p.construct||p.jiangshi,lowLightBright:p.construct&&c.module==='夜视眼',constructHealing:p.construct&&p.index===0,staticRestHours:p.construct?6:null,armorBonus:p.construct&&p.index===1?1:0,mediumDexCap:p.construct&&p.index===2?3:null,embeddedArmor:p.construct&&p.index>0,toolHand:p.construct&&c.module==='工具手'?c.toolHand:null,handWeapons:p.construct&&c.module==='兵器手'?A(c.weapons):[],claw:p.jiangshi?{dice:'1d4',type:'slashing',abilityOptions:['STR','DEX'],proficient:true}:null,form:s?.form?.fox??null};
}
function batch3Limits(p,L){const m={};if(p.fox){for(const x of FOX_SPELLS)if(x.pool)m[x.pool]=[L>=x.required?x.max:0,'long'];m.foxTrueForm=[L>=20?1:0,'long'];}
 if(p.construct&&p.choices.module==='强化抗体')m.antibody=[1,'turn'];if(p.jiangshi)m.zombieEndurance=[1,'long'];return m;}
function resources(a,l){const p=identity(a),s=state(a);if(!s||!p)return null;const L=level(a,l);const lim=p.fox||p.construct||p.jiangshi?batch3Limits(p,L):p.skaven?batchLimits(p,L):p.dragon?{guard:[pb(L),'long'],spell1:[L>=3?1:0,'long'],spell2:[L>=5?1:0,'long'],harmony:[L>=5?1:0,'short']}:{};return Object.fromEntries(Object.entries(lim).map(([key,[max,reset]])=>[key,{key,max,used:s.used[key],remaining:Math.max(0,max-s.used[key]),unlocked:max>0,reset}]));}
const bad=(actor,reason)=>({ok:false,actor,reason,effect:null}), ok=(actor,s,effect)=>({ok:true,actor:{...actor,[KEY]:s},effect,reason:''});
const id=x=>typeof x==='string'&&x.length>0&&x.length<=150&&!/[<>\r\n]/u.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const confirmed=ctx=>ctx.confirmed===true, range=(d,max)=>typeof d==='number'&&Number.isFinite(d)&&d>=0&&d<=max;
const same=(a,b)=>id(a)&&a===b, window=(ctx,kind)=>ctx.window===kind&&ctx.resultPublished!==true;
const uses=(ctx,k)=>ctx[k+'Available']===true, roll=(v,sides)=>int(v,1,sides);
const physical=t=>['钝击','穿刺','挥砍','钝击伤害','穿刺伤害','挥砍伤害','bludgeoning','piercing','slashing'].includes(T(t).toLowerCase());
function absorb(parts,budget){if(!Array.isArray(parts)||!parts.length||parts.some(x=>!O(x)||!T(x.type)||!int(x.amount)))return null;const out=cp(parts);let remaining=budget;for(const x of out)if(physical(x.type)&&remaining){const n=Math.min(x.amount,remaining);x.amount-=n;remaining-=n;}return {parts:out,reduction:budget-remaining};}
/* CT03-05 BATCH2 helpers */
const ft=x=>Number.isFinite(x)&&x>=0;
const P=[
 ['ct_skaven_1','ct_skaven','斯卡文鼠人','艾辛氏族',{敏捷:2,感知:1},[],[],['匕首','短剑','吹矢筒','手弩']],
 ['ct_skaven_2','ct_skaven','斯卡文鼠人','莫德尔氏族',{敏捷:1,智力:2},['驯兽'],['炼金工具'],[]],
 ['ct_skaven_3','ct_skaven','斯卡文鼠人','疫病氏族',{敏捷:1,体质:2},['宗教'],['瘟疫香炉'],[]],
 ['ct_skaven_4','ct_skaven','斯卡文鼠人','史库里氏族',{敏捷:1,智力:2},['奥秘'],['修补匠工具'],[]],
 ['ct_skaven_5','ct_skaven','斯卡文鼠人','摩斯氏族',{敏捷:1,力量:2},[],[],['斯卡文制式武器']],
].map(([subraceId,ancestryId,name,subrace,fixed,skills,tools,weapons])=>({subraceId,ancestryId,name,subrace,fixed,skills,tools,weapons}));
const damageCantrips={eldritch_blast:'魔能爆',fire_bolt:'火焰箭',ray_of_frost:'冷冻射线',sacred_flame:'圣火术',vicious_mockery:'恶毒嘲笑',produce_flame:'燃火术',thorn_whip:'荆棘之鞭',bone_chill:'冻寒之触',poison_spray:'毒气喷溅',shocking_grasp:'电爪',toll_the_dead:'亡者丧钟（XGE）',mind_sliver:'心灵鞭挞（TCE）','c40_acid_splash':'酸液飞溅'};

function batchProfile(a){const s=a?.种族来源??a;if(!O(s)||s.origin!=='cathay'||!O(s.choices))return null;const r=P.find(x=>x.subraceId===s.subraceId&&x.ancestryId===s.ancestryId&&x.name===s.name&&x.subrace===s.subrace);if(!r)return null;
 if(r.subraceId==='ct_skaven_4'&&!Object.entries(damageCantrips).some(([i,n])=>[i,n].includes(s.choices.cantrip)))return null;
 return {...cp(r),choices:cp(s.choices)};
}
function batchLimits(p,l){const n=pb(l),m={};switch(p?.subraceId){
 case 'ct_skaven_1':m.shadow=[1,'long'];break;
 case 'ct_skaven_3':m.poison=[1,'short'];break;
 case 'ct_skaven_4':m.empower=[l>=5?1:0,'short'];break;
 case 'ct_skaven_5':m.rally=[l>=3?n:0,'long'];break;
 }return m;}
function batchGrant(a,l,contractIds=[]){const p=batchProfile(a);if(!p)return null;const ids=new Set(A(contractIds).filter(id));return {...p,size:'中型',creatureType:'类人生物',speedFt:30,climbFt:p.subraceId==='ct_skaven_1'&&ids.size>=2?30:0,darkvision:18,skills:[...new Set([...p.skills,'隐匿','欺瞒'])],languages:['通用语','地底通用语','斯卡文语'],skillExpertise:p.subraceId==='ct_skaven_1'&&ids.size>=1?['隐匿']:[],saves:p.subraceId==='ct_skaven_5'?['感知']:[],poisonImmune:p.subraceId==='ct_skaven_3',diseaseImmune:p.subraceId==='ct_skaven_3',limits:batchLimits(p,l)};}
function batchDice(l){return {claw:l>=10?8:l>=5?6:4,poison:l>=19?5:l>=14?4:l>=7?3:2};}
function testRolls(rolls,n,sides){return Array.isArray(rolls)&&rolls.length===n&&rolls.every(x=>int(x,1,sides));}
function scoreRolls(rolls,n,sides){return testRolls(rolls,n,sides)?rolls.reduce((a,b)=>a+b,0):null;}
function skavenPack(save,allies){return ['魅惑','恐慌','擒抱','束缚'].includes(save?.condition)&&save?.type==='savingThrow'&&A(allies).some(x=>x.ally===true&&x.incapacitated===false&&ft(x.distanceFt)&&x.distanceFt<=5);}
function skavenDisengage(s,ctx){if(!id(ctx.turnId)||ctx.completed!==true||!ft(ctx.walkFt)||s.lastDisengageTurn===ctx.turnId)return null;return {state:{...s,lastDisengageTurn:ctx.turnId},extraMoveFt:ctx.walkFt};}
function bloodContract(ids,ctx){if(!id(ctx.contractId)||!id(ctx.employerId)||!id(ctx.targetId)||ctx.accepted!==true||ctx.completed!==true||ctx.closedNative!==true)return null;return [...new Set([...A(ids),ctx.contractId])];}
function poisonBlood(l,rolls,conMod,save){const dmg=scoreRolls(rolls,batchDice(l).poison,8);if(dmg===null||!int(conMod,-10,10)||typeof save!=='boolean')return null;return {poisonDamage:dmg,dc:8+pb(l)+conMod,poisoned:!save};}
function crystalMake(ctx){if(!id(ctx.itemId)||!id(ctx.creatorId)||!['烛火','端祥','恶胆'].includes(ctx.kind)||!int(ctx.creatorInt,-10,10)||!int(ctx.creatorPB,2,6)||!int(ctx.createdMinute)||ctx.toolProficient!==true||ctx.materialGpCommitted!==10||ctx.minutesCommitted!==60||!int(ctx.holderCount,0,2))return null;return {itemId:ctx.itemId,creatorId:ctx.creatorId,kind:ctx.kind,creatorInt:ctx.creatorInt,dc:8+ctx.creatorPB+ctx.creatorInt,creatorPB:ctx.creatorPB,createdMinute:ctx.createdMinute,expiresMinute:ctx.createdMinute+1440,used:false};}
function crystalRecharge(c,ctx){if(!O(c)||c.used!==false||ctx.itemId!==c.itemId||!int(ctx.minute)||ctx.minute<c.expiresMinute||ctx.minutesCommitted!==60)return null;return {...c,createdMinute:ctx.minute,expiresMinute:ctx.minute+1440};}
function crystalUse(c,ctx){if(!O(c)||c.used!==false||ctx.itemId!==c.itemId||ctx.holderAncestryId!=='ct_skaven'||!int(ctx.minute)||ctx.minute>=c.expiresMinute)return null;const r={crystal:{...c,used:true}};
 if(c.kind==='烛火'){if(ctx.attackCommitted!==true)return null;return {...r,consumeItemId:c.itemId,magic:true,baseDamage:'光耀',baseDie:'1d4',saveDC:c.dc,blinded:ctx.hit===true&&ctx.conSavePassed===false};}
 if(c.kind==='端祥'){if(ctx.bonusCommitted!==true)return null;return {...r,consumeItemId:c.itemId,nextRollBonus:c.creatorInt,expiresMinute:ctx.minute+1,blessingSuppress:true};}
 if(c.kind==='恶胆'){if(ctx.actionCommitted!==true||ctx.hitDieCommitted!==true||!int(ctx.hitDieRoll,1,20))return null;return {...r,consumeItemId:c.itemId,heal:Math.max(1,ctx.hitDieRoll+c.creatorInt)};}return null;}
function empowerPackets(packets){const targets=new Set();return A(packets).map(p=>{if(!id(p.targetId)||!int(p.amount,1)||p.hit===false||targets.has(p.targetId))return cp(p);targets.add(p.targetId);return {...cp(p),amount:p.amount+13,empowerAdded:13};});}
function rally(ctx,l){if(l<3||ctx.allyAccepted!==true||ctx.hears!==true||ctx.incapacitated!==false||ctx.bonusAvailable!==true||ctx.allyReactionAvailable!==true||!ft(ctx.startDistanceFt)||ctx.startDistanceFt>30||!ft(ctx.allyWalkFt)||!ft(ctx.actualMoveFt)||ctx.actualMoveFt>ctx.allyWalkFt/2||!ft(ctx.endDistanceFt)||ctx.endDistanceFt>=ctx.startDistanceFt||ctx.actualMoveFt<ctx.startDistanceFt-ctx.endDistanceFt)return null;return {consumeBonus:true,consumeAllyReaction:true,actualMoveFt:ctx.actualMoveFt,noOA:true,tempHpToBoth:ctx.endDistanceFt<=5?pb(l):0};}
function momentumTrack(s,ctx){if(!id(ctx.turnId)||!ft(ctx.movedFt)||ctx.ownTurn!==true)return s;const base=s.turnId===ctx.turnId?s:{turnId:ctx.turnId,selfMoveFt:0,hitIds:[]};return ctx.kind==='selfVoluntary'&&ctx.actual===true?{...base,selfMoveFt:base.selfMoveFt+ctx.movedFt}:base;}
function momentumHit(s,ctx){if(s.turnId!==ctx.turnId||s.selfMoveFt<5||ctx.ownTurn!==true||ctx.isAttack!==true||ctx.hit!==true||!id(ctx.attackId)||A(s.hitIds).includes(ctx.attackId)||!id(ctx.baseDamageType)||!int(ctx.roll,1,6))return null;return {state:{...s,hitIds:[...A(s.hitIds),ctx.attackId]},damage:{type:ctx.baseDamageType,amount:ctx.roll}};}
function reach(base,ctx){return ft(base)&&(ctx.attackKind==='meleeWeapon'||ctx.attackKind==='unarmed')?base+5:base;}
function intelligence(base,setter){if(!int(base,1,30))return null;return setter?.actual===true&&setter?.kind==='setAttribute'&&int(setter.value,1,30)?setter.value:Math.min(16,base);}
function squeeze(feet,ctx){return ctx.mediumOnly===true&&ctx.actual===true&&ft(feet)?{costFt:feet*2,attackDisadvantage:true,dexSaveDisadvantage:true,incomingAdvantage:true}:null;}
function apeJump(ctx){if(!id(ctx.turnId)||ctx.actual!==true||!ft(ctx.baseFt)||!ft(ctx.distanceFt)||!ft(ctx.availableMoveFt)||ctx.distanceFt>ctx.availableMoveFt)return null;const extra=ctx.fromSupport===true&&ctx.usedTurn!==ctx.turnId?ctx.high===true?5:10:0;if(ctx.distanceFt>ctx.baseFt+extra)return null;return {costMoveFt:ctx.distanceFt,extraCapFt:extra,usedTurn:extra?ctx.turnId:ctx.usedTurn};}
function apeFall(l,ctx){if(ctx.reactionAvailable!==true||ctx.falling!==true)return null;if(ctx.support===true&&ctx.freeHand===true&&ft(ctx.supportDistanceFt)&&ctx.supportDistanceFt<=5){if(ctx.slippery===true||ctx.swinging===true){if(!int(ctx.acrobaticsTotal,-30,100))return null;return {consumeReaction:true,hang:ctx.acrobaticsTotal>=12,fallContinues:ctx.acrobaticsTotal<12};}return {consumeReaction:true,hang:true};}
 if(!int(ctx.roll,1,6)||!int(ctx.fallDamage))return null;return {consumeReaction:true,damage:Math.max(0,ctx.fallDamage-ctx.roll-l)};}
/* CT06-08 BATCH3 verified pure helpers */
const WISCHA=['驯兽','洞悉','医药','察觉','求生','欺瞒','威吓','表演','游说'];
const WEAPONS='wp_longsword,wp_greatsword,wp_greataxe,wp_rapier,wp_longbow,wp_scimitar,wp_maul,wp_halberd,wp_warhammer,wp_shortbow,wp_heavy_crossbow,wp_monk_quarterstaff,wp_whip_barbed,wp_bell_mace,wp_iron_parry_dagger,wp_bronze_katar,wp_pike_guard,wp_flail_iron,wp_morningstar_iron,wp_sickle_moon,wp_handaxe_single,wp_club_weighted,wp_brass_knuckles,wp_pick_miner,wp_lance_knight,wp_battleaxe_dwarven,wp_light_crossbow,wp_brass_pistol,wp_leather_sling,wp_chult_blowgun,wp_east_peachwood,wp_east_coinblade'.split(',');
const TWO_HAND='wp_greatsword,wp_greataxe,wp_longbow,wp_maul,wp_halberd,wp_shortbow,wp_heavy_crossbow,wp_pike_guard,wp_lance_knight,wp_light_crossbow'.split(',');
const ONE_HAND=WEAPONS.filter(x=>!TWO_HAND.includes(x));
const MOD=[['护卫手','工具手','图像增强','快速扫描'],['兵器手','巨力足','夜视眼','强化抗体'],['螳螂臂','浮空足','肌肤移植','目标锁定']];
const ELEM={火焰:'fire',寒冷:'cold',酸蚀:'acid',毒素:'poison',闪电:'lightning'};

const FOX_SPELLS=[
 {id:'command',name:'命令术',required:5,tier:1,pool:'foxCommand',max:1,mode:'normal'},
 {id:'bless',name:'祝福术',required:7,tier:1,pool:null,max:null,concentration:true},
 {id:'srd_grant_major_image',name:'高级幻影',required:10,tier:3,pool:'foxImage',max:3,concentration:true},
 {id:'command',name:'命令术·摄令',required:13,tier:1,pool:'foxCommandNoSave',max:3,mode:'commandNoSave'},
 {id:'ct_eyebite',name:'摄心目光',required:16,tier:6,pool:'foxEyebite',max:1,concentration:true}
];
function batch3Profile(a){const s=a?.种族来源??a;if(!O(s)||s.origin!=='cathay'||!O(s.choices))return null;const c=s.choices,k=s.ancestryId,name=NAMES[k],fox=k==='ct_qingqiu',construct=k==='ct_construct',jiangshi=k==='ct_jiangshi';if(!fox&&!construct&&!jiangshi)return null;let index=-1;
 if(fox&&(!['欺瞒','游说'].includes(c.skill)||!AB.includes(c.tail1)||c.tail2!==undefined&&!AB.includes(c.tail2)||c.weapon!==undefined&&!WEAPONS.includes(c.weapon)))return null;
 if(construct){index=FRAMES.indexOf(c.frame);if(index<0||!MOD[index].includes(c.module))return null;if(index===0&&(!SK.includes(c.skill)||!TOOL(c.tool)||!properLanguage(c.language,['通用语','震旦官话'])||c.fixedStat!==undefined&&(!AB.includes(c.fixedStat)||c.fixedStat==='体质')))return null;
 if(c.module==='工具手'&&!id(c.toolHand))return null;if(c.module==='兵器手'&&(!Array.isArray(c.weapons)||c.weapons.length!==2||uniq(c.weapons).length!==2||c.weapons.some(x=>!ONE_HAND.includes(x))))return null;if(c.module==='强化抗体'&&!Object.hasOwn(ELEM,c.element))return null;if(c.module==='肌肤移植'&&!id(c.appearance))return null;}
 let controlState;if(jiangshi){if(!CONTROLS.includes(c.controlState)||!properLanguage(c.language,['通用语'])||c.fixedStat!==undefined&&!(c.controlState==='bound'?['力量','体质']:['感知','魅力']).includes(c.fixedStat)||c.controlState==='free'&&!WISCHA.includes(c.skill))return null;const x=a?.[KEY];controlState=x?.version===VERSION&&x.ancestryId===k&&CONTROLS.includes(x.controlState)?x.controlState:c.controlState;index=CONTROLS.indexOf(controlState);}
 return {ancestryId:k,name,choices:cp(c),fox,construct,jiangshi,index,...(construct?{frame:c.frame}:{}),...(jiangshi?{initialControlState:c.controlState,controlState}:{})};}
function tails(l){return [1,2,3,5,7,10,13,16,20].filter(x=>l>=x).length;}
function foxAllocation(base,l,c){if(!O(base)||AB.some(x=>!int(base[x],1,20))||!AB.includes(c.tail1)||l>=2&&!AB.includes(c.tail2))return null;const delta={魅力:1};delta[c.tail1]=(delta[c.tail1]??0)+1;if(l>=2)delta[c.tail2]=(delta[c.tail2]??0)+1;const result=Object.fromEntries(AB.map(x=>[x,base[x]+(delta[x]??0)]));return AB.every(k=>result[k]<=20)?{delta,result,tailCount:tails(l)}:null;}
function fixedAllocation(p,ctx={}){const c=p.choices;if(p.construct){if(p.index===0){const x=ctx.fixedStat??c.fixedStat;if(!AB.includes(x)||x==='体质')return null;return {体质:2,[x]:1};}return p.index===1?{体质:1,力量:2}:{体质:1,敏捷:2};}
 if(p.jiangshi){const x=ctx.fixedStat??c.fixedStat;if(!(p.initialControlState==='bound'?['力量','体质']:['感知','魅力']).includes(x))return null;return x==='体质'?{体质:3}:{体质:2,[x]:1};}return null;}
function foxSpell(l,op,ctx){const s=FOX_SPELLS.find(x=>x.id===op.spellId&&(x.mode==='commandNoSave')===(op.mode==='commandNoSave'));if(!s||l<s.required||ctx.castCommitted!==true)return null;
 if(s.pool==='foxCommandNoSave'&&(!Number.isFinite(ctx.targetCR)||ctx.targetCR<0||ctx.targetCR>=3||ctx.understands!==true||ctx.validTarget!==true||ctx.wouldSelfHarm!==false||!id(op.targetId)))return null;
 if(s.id==='bless'&&(!Array.isArray(ctx.targetIds)||ctx.targetIds.length<1||ctx.targetIds.length>3||uniq(ctx.targetIds).length!==ctx.targetIds.length||ctx.targetIds.some(x=>!id(x))))return null;
 return {...s,targetId:op.targetId??null,noSave:s.pool==='foxCommandNoSave',casting:'魅力',refreshConcentration:s.concentration===true};
}
function eyebiteStart(ctx){if(ctx.castCommitted!==true||!id(ctx.sourceId)||!int(ctx.minute)||ctx.concentrationActive!==true)return null;return {sourceId:ctx.sourceId,expiresMinute:ctx.minute+1,savedIds:[],lastTargetTurn:''};}
function eyebiteTarget(e,op,ctx){if(!O(e)||ctx.concentrationActive!==true||ctx.sourceId!==e.sourceId||!int(ctx.minute)||ctx.minute>=e.expiresMinute||!id(ctx.turnId)||e.lastTargetTurn===ctx.turnId||(ctx.actionAvailable!==true&&!(ctx.initialCastTarget===true&&e.lastTargetTurn===''))||ctx.targetVisible!==true||!ft(ctx.distanceFt)||ctx.distanceFt>60||!id(op.targetId)||A(e.savedIds).includes(op.targetId)||!['睡眠','恐慌','患病'].includes(op.choice)||typeof ctx.wisSavePassed!=='boolean')return null;
 return {effect:{...e,lastTargetTurn:ctx.turnId,savedIds:ctx.wisSavePassed?uniq([...e.savedIds,op.targetId]):e.savedIds},targetId:op.targetId,condition:ctx.wisSavePassed?null:op.choice,sourceId:e.sourceId,consumeAction:ctx.initialCastTarget===true?null:'action'};}
function foxFormEnter(ctx){if(ctx.actionAvailable!==true||ctx.level<20||!id(ctx.formId)||!id(ctx.sourceId)||!int(ctx.minute)||!int(ctx.originalHp,1)||ctx.alreadyForm===true||!Array.isArray(ctx.disabledEquipmentIds)||ctx.disabledEquipmentIds.some(x=>!id(x))||uniq(ctx.disabledEquipmentIds).length!==ctx.disabledEquipmentIds.length)return null;return {active:true,formId:ctx.formId,sourceId:ctx.sourceId,originalHp:ctx.originalHp,hp:113,maxHp:113,expiresMinute:ctx.minute+30,disabledEquipmentIds:[...ctx.disabledEquipmentIds]};}
function foxFormEnd(form,ctx){if(!form?.active||ctx.formId!==form.formId||!(ctx.bonusAvailable===true&&ctx.voluntary===true||int(ctx.minute)&&ctx.minute>=form.expiresMinute||ctx.forceEnd===true))return null;return {form:null,restoreHp:form.originalHp,restoreEquipmentIds:[...form.disabledEquipmentIds],clearCharmSource:form.sourceId,overflow:0,consumeAction:ctx.voluntary===true?'bonus':null};}
function foxFormDamage(form,ctx){if(!form?.active||ctx.formId!==form.formId||ctx.postResistance!==true||ctx.postTempHp!==true||!int(ctx.damage))return null;const left=Math.max(0,form.hp-ctx.damage);if(left>0)return {form:{...form,hp:left},overflow:0};const end=foxFormEnd(form,{formId:form.formId,forceEnd:true});return {...end,overflow:Math.max(0,ctx.damage-form.hp),overflowAlreadyMitigated:true};}
function foxTailAttack(ctx){if(!int(ctx.attackRoll,1,20)||!Array.isArray(ctx.targets)||ctx.targets.length<1||ctx.targets.length>9||uniq(ctx.targets.map(x=>x.id)).length!==ctx.targets.length||ctx.targets.some(x=>!id(x.id)||!ft(x.distanceFt)||x.distanceFt>10||!int(x.ac,1,100)))return null;const crit=ctx.attackRoll===20,total=ctx.attackRoll+10;const rows=[];
 for(const t of ctx.targets){const hit=ctx.attackRoll!==1&&(crit||total>=t.ac);if(hit&&(!Array.isArray(t.damageRolls)||t.damageRolls.length!==(crit?2:1)||t.damageRolls.some(x=>!int(x,1,10))))return null;rows.push({id:t.id,hit,damage:hit?t.damageRolls.reduce((a,b)=>a+b,0)+3:0,type:'bludgeoning'});}return {total,attackRoll:ctx.attackRoll,targets:rows};}
function foxClaw(ctx){if(!int(ctx.attackRoll,1,20)||!int(ctx.ac,1,100)||!ft(ctx.distanceFt)||ctx.distanceFt>5)return null;const total=ctx.attackRoll+14,crit=ctx.attackRoll===20,hit=ctx.attackRoll!==1&&(crit||total>=ctx.ac);if(hit&&(!Array.isArray(ctx.damageRolls)||ctx.damageRolls.length!==(crit?8:4)||ctx.damageRolls.some(x=>!int(x,1,8))))return null;return {hit,total,damage:hit?ctx.damageRolls.reduce((a,b)=>a+b,0)+4:0,type:'piercing'};}
function foxRoar(form,ctx){if(!form?.active||ctx.roarAlreadyUsed===true||!Array.isArray(ctx.targets)||uniq(ctx.targets.map(x=>x.id)).length!==ctx.targets.length)return null;const out=[];for(const t of ctx.targets){if(!id(t.id)||!ft(t.distanceFt)||t.distanceFt>30||t.hears!==true||t.immuneCharm===true)continue;if(typeof t.wisSavePassed!=='boolean')return null;if(!t.wisSavePassed)out.push({id:t.id,condition:'魅惑',sourceId:form.sourceId});}return {dc:18,targets:out,replaceOneClaw:true};}
function constructArmor(p,ctx){if(!p.construct||!int(ctx.baseAC,1,100)||!int(ctx.dexMod,-10,10))return null;let ac=ctx.baseAC;if(p.index===1)ac++;if(p.index===2&&ctx.mediumArmor===true&&int(ctx.oldDexCap,0,10))ac+=Math.min(ctx.dexMod,3)-Math.min(ctx.dexMod,ctx.oldDexCap);if(p.index===0&&p.choices.module==='护卫手'&&ctx.rangedAttack===true)ac++;return ac;}
function oneHandSwitch(p,op,ctx){if(!p.construct||p.choices.module!=='兵器手'||!A(p.choices.weapons).includes(op.templateId)||!id(ctx.slot)||!id(ctx.instanceId)||ctx.objectInteractionAvailable!==true||ctx.exactHandHeld!==true)return null;return {slot:ctx.slot,instanceId:ctx.instanceId,templateId:op.templateId,consumeObjectInteraction:true,occupiesHand:true,grantProficiency:false};}
function antibody(p,ctx){if(!p.construct||p.choices.module!=='强化抗体'||ctx.reactionAvailable!==true||ctx.damagePending!==true||ctx.usedThisTurn===true||!id(ctx.turnId)||ctx.damageType!==ELEM[p.choices.element])return null;return {damageType:ctx.damageType,resist:true,alreadyResistant:ctx.alreadyResistant===true,consumeReaction:true,turnId:ctx.turnId};}
function hoverFall(rolls){if(!Array.isArray(rolls)||rolls.some(x=>!int(x,1,6))||rolls.length===0)return null;const list=rolls.slice(),i=list.indexOf(Math.max(...list)),removed=list.splice(i,1)[0];return {removed,rolls:list,total:list.reduce((a,b)=>a+b,0)};}
function kick(p,ctx){if(!p.construct||p.choices.module!=='巨力足'||ctx.hit!==true||!int(ctx.roll,1,6)||!int(ctx.strMod,-10,10))return null;return {damage:{type:'bludgeoning',amount:Math.max(0,ctx.roll+ctx.strMod)},pushFt:['微型','小型','中型','大型'].includes(ctx.targetSize)?5:0};}
function mantis(p,ctx){if(!p.construct||p.choices.module!=='螳螂臂'||ctx.attackActionCompleted!==true||ctx.ownTurn!==true||ctx.bonusAvailable!==true)return null;return {dice:'1d6',type:'slashing',abilityOptions:['STR','DEX'],proficient:true,consumeAction:'bonus'};}
function targetLock(p,op,ctx){if(!p.construct||p.choices.module!=='目标锁定'||ctx.visible!==true||ctx.bonusAvailable!==true||!id(op.targetId))return null;return {targetId:op.targetId,consumeAction:'bonus'};}
function coverAfterLock(lock,ctx){return lock?.targetId===ctx.targetId&&ctx.visible===true&&ctx.rangedAttack===true&&ctx.cover==='half'?'none':ctx.cover;}
function embedStart(p,ctx){if(!p.construct||p.index===0||!id(ctx.itemId)||!int(ctx.minute)||ctx.proficient!==true||ctx.contactActual!==true||!['equip','unequip'].includes(ctx.mode)||ctx.mode==='equip'&&ctx.currentEmbeddedId||ctx.mode==='unequip'&&ctx.currentEmbeddedId!==ctx.itemId||ctx.living===true&&ctx.forced===true)return null;return {itemId:ctx.itemId,mode:ctx.mode,startMinute:ctx.minute,readyMinute:ctx.minute+60,contactContinuous:true};}
function embedFinish(job,ctx){if(!O(job)||ctx.itemId!==job.itemId||ctx.contactContinuous!==true||!int(ctx.minute)||ctx.minute<job.readyMinute||ctx.living===true&&ctx.forced===true)return null;return {itemId:job.itemId,mode:job.mode,embeddedArmor:job.mode==='equip'?{itemId:job.itemId}:null};}
function essenceInit(ctx){if(ctx.creationCommitted!==true||!int(ctx.minute))return null;return {essenceStartMinute:ctx.minute,lastEssenceMinute:ctx.minute,lastEssenceCheckDay:7};}
function essenceDue(cal,minute){if(!O(cal)||!int(cal.lastEssenceMinute)||!int(cal.lastEssenceCheckDay,7)||!int(minute)||minute<cal.lastEssenceMinute)return null;const day=Math.floor((minute-cal.lastEssenceMinute)/1440),out=[];for(let i=Math.max(8,cal.lastEssenceCheckDay+1);i<=day&&out.length<3650;i++)out.push({day:i,dc:i+3});return out;}
function essenceSettle(cal,minute,rolls){const due=essenceDue(cal,minute);if(due===null||!Array.isArray(rolls)||rolls.length!==due.length||rolls.some((r,i)=>r.day!==due[i].day||!int(r.total,-30,150)))return null;return {calendar:{...cal,lastEssenceCheckDay:due.at(-1)?.day??cal.lastEssenceCheckDay},checks:due.map((d,i)=>({...d,total:rolls[i].total,failed:rolls[i].total<d.dc})),exhaustionAdded:due.filter((d,i)=>rolls[i].total<d.dc).length};}
function zombieEndurance(ctx){if(ctx.hpAfter!==0||ctx.directDeath!==false||ctx.otherLifeOptionSelected===true||ctx.confirmed!==true||!id(ctx.damageEventId))return null;return {hp:1,source:'cathay:ct_jiangshi:endurance',damageEventId:ctx.damageEventId};}
function soulPreview(op,ctx){if(!id(op.targetId)||ctx.targetId!==op.targetId||ctx.targetHP!==0||ctx.targetDead!==false||ctx.targetUnconscious!==true||ctx.targetLiving!==true||!id(ctx.targetCreatureType)||['构装','构装体','不死','不死生物','construct','undead'].includes(ctx.targetCreatureType)||!ft(ctx.distanceFt)||ctx.distanceFt>5||ctx.actionAvailable!==true)return null;return {targetId:op.targetId,willDie:true,revival:'wishOnly',clearExhaustion:true,action:'action',requiresPlayerConfirm:true};}
function soulConsume(op,ctx){const q=soulPreview(op,ctx);if(!q||ctx.confirmed!==true||ctx.previewedTargetId!==op.targetId||!int(ctx.minute))return null;return {...q,kill:true,deathRestriction:'wishOnly',resetCalendar:{lastEssenceMinute:ctx.minute,lastEssenceCheckDay:7},restoreAppearance:true};}
const FACE_SOURCE='cathay:ct_jiangshi:face';
function faceTear(face,ctx){if(face?.status!=='attached'||!id(face.itemId)||ctx.actionAvailable!==true||ctx.adjacent!==true||!int(ctx.sleightTotal,-20,100)||!int(ctx.defenseTotal,-20,100)||!['运动','体操'].includes(ctx.defenseSkill))return null;return ctx.sleightTotal>ctx.defenseTotal?{face:{...face,status:'detached'},applyParalysisSource:FACE_SOURCE,consumeAction:'action'}:{face:cp(face),consumeAction:'action'};}
function faceBurn(face,ctx){if(face?.status!=='attached'||ctx.damageType!=='fire'||!int(ctx.damage,1)||!(ctx.directItemHit===true&&ctx.itemId===face.itemId||ctx.areaAffectsWornItems===true))return null;return {face:{...face,status:'burned'},applyParalysisSource:FACE_SOURCE,destroyItemId:face.itemId};}
function faceReplace(face,op,ctx){if(!O(face)||face.status==='attached'||!id(op.itemId)||ctx.actualItemId!==op.itemId||ctx.completePaper!==true||ctx.actionAvailable!==true||!ft(ctx.distanceFt)||ctx.distanceFt>5||ctx.actorCanAct!==true||face.status==='burned'&&face.itemId===op.itemId||!(face.status==='detached'&&face.itemId===op.itemId||ctx.spareAvailable===true))return null;return {face:{itemId:op.itemId,status:'attached'},removeParalysisSource:FACE_SOURCE,consumeAction:'action',useSpare:face.itemId!==op.itemId};}

function apply(actor,op,ctx={}){
 const p=identity(actor),s=state(actor);if(!p||!s)return bad(actor,'震旦身份未选择或状态无效');
 if(typeof op==='string')op={type:op};if(!O(op)||!confirmed(ctx))return bad(actor,'尚未确认本次实际使用');
 if(op.id!==undefined&&!id(op.id))return bad(actor,'行动标识无效');
 if(op.id&&s.receipts.includes(op.id))return bad(actor,'本笔行动已经结算');
 const L=level(actor,ctx.level),r=resources(actor,L),available=k=>!!r[k]?.remaining,native=(effect,k)=>{if(k)s.used[k]+=int(effect?.pointCost,1,5)?effect.pointCost:1;if(op.id)s.receipts=[...s.receipts.slice(-119),op.id];return ok(actor,s,effect);};
 const a=ctx.actorId,target=op.targetId,near=(d,max)=>range(d,max),self=()=>same(target,a),ally=()=>ctx.ally===true&&id(target)&&near(ctx.distanceFt,5);
 switch(op.type){
 case 'guard':{
  if(!p.dragon||!available('guard')||!uses(ctx,'reaction')||ctx.damagePending!==true)return bad(actor,'无可用护身次数、反应或实际伤害窗口');
  const rolls=A(op.rolls),n=L>=11?2:1;if(rolls.length!==n||rolls.some(x=>!roll(x,8)))return bad(actor,'须由原掷骰引擎提供正确护身骰');
  const budget=Math.max(1,rolls.reduce((a,b)=>a+b,0)+mod(actor,'体质',ctx)),result=absorb(op.parts,budget);
  if(!result?.reduction)return bad(actor,'本次无可减免的物理伤害');
  return native({type:'guard',...result,consumeAction:'reaction',beforeResistance:true},'guard');
 }
 case 'cast':{
  if(!p.dragon||ctx.castCommitted!==true)return bad(actor,'法术尚未通过原系统确认');
  const sp=grants(actor,L).spells.find(x=>x.id===op.spellId);
  if(!sp)return bad(actor,'本仪态或等级未解锁该种族法术');
  if(sp.tier===0)return native({type:'cast',spellId:sp.id,source:sp.source,tier:0,mode:'cantrip',casting:sp.casting});
  if(op.mode==='slot')return ctx.slotCommitted===true?native({type:'cast',spellId:sp.id,source:sp.source,tier:sp.tier,mode:'slot',casting:sp.casting}):bad(actor,'普通法术位未由原施法系统扣费');
  if(op.mode!=='free'||!available('spell'+sp.tier)||op.castTier!==undefined&&op.castTier!==sp.tier)return bad(actor,'共享免费环阶已用尽或非基础环阶');
  return native({type:'cast',spellId:sp.id,source:sp.source,tier:sp.tier,mode:'free',casting:sp.casting},'spell'+sp.tier);
 }
 case 'harmony':{
  const q=ctx.allySpell;
  if(!p.dragon||!available('harmony')||!uses(ctx,'reaction')||!id(a)||!O(q)||!id(q.actorId)||q.actorId===a||q.ally!==true||q.visible!==true||q.settled!==true||!int(q.tier,1,9)||!near(q.distanceFt,30)||!id(target)||!one(target,[a,q.actorId]))return bad(actor,'须在可见30尺盟友完成1环以上施法后，确认反应与受益对象');
  s.currentPolarity=s.currentPolarity==='阳仪'?'阴仪':'阳仪';return native({type:'harmony',targetId:target,tempHp:Math.max(1,L+mod(actor,p.choices.casting,ctx)),tempHpPolicy:'choose',consumeAction:'reaction',polarity:s.currentPolarity,keepConcentration:true},'harmony');
 }
 case 'choosePolarity':{
  if(!p.dragon||!POL.includes(op.polarity)||ctx.afterLongRest!==true||!id(ctx.restId)||ctx.restId!==s.lastRest.long||s.refs.lastPolarityChoiceRest===ctx.restId)return bad(actor,'只能在刚完成的长休选择一次当前仪态');
  s.currentPolarity=op.polarity;s.refs.lastPolarityChoiceRest=ctx.restId;return native({type:'polarity',polarity:op.polarity,keepConcentration:true});
 }
 case 'skavenDisengage':{
  if(!p.skaven)return bad(actor,'非斯卡文身份');const q=skavenDisengage({lastDisengageTurn:s.effects.lastDisengageTurn},ctx);if(!q)return bad(actor,'本回合未执行真实撤离或已触发');
  s.effects.lastDisengageTurn=q.state.lastDisengageTurn;return native({type:'extraMove',extraMoveFt:q.extraMoveFt});
 }
 case 'eshinAmbush':{
  if(!p.skaven||p.index!==0||!id(ctx.encounterId)||s.effects.eshinAmbushEncounter===ctx.encounterId||ctx.initiativeRolled!==true||ctx.beforeFirstTurn!==true||ctx.surprised!==false||ctx.incapacitated!==false||ctx.moveCommitted!==true||!ft(ctx.walkFt)||ctx.walkFt===0||!ft(ctx.actualMoveFt)||ctx.actualMoveFt>ctx.walkFt)return bad(actor,'仅本场首次先攻后、首回合前实际合法先行');
  s.effects.eshinAmbushEncounter=ctx.encounterId;return native({type:'ambushMove',actualMoveFt:ctx.actualMoveFt,tryHide:ctx.concealment===true,obeyOA:true});
 }
 case 'eshinShadow':{
  if(!p.skaven||p.index!==0||!available('shadow')||!uses(ctx,'bonus')||ctx.visible!==true||ctx.empty!==true||!range(ctx.distanceFt,30)||!id(op.targetPositionId))return bad(actor,'须附赠动作、可见30尺内空位及有效遁影次数');
  if(L>=3&&id(ctx.turnId))s.effects.eshinInvisible={turnId:ctx.turnId};
  return native({type:'teleport',targetPositionId:op.targetPositionId,consumeAction:'bonus',invisible:L>=3,invisUntilOwnNextTurnEnd:L>=3},'shadow');
 }
 case 'eshinEndInvisible':{
  if(!p.skaven||p.index!==0||!s.effects.eshinInvisible||!one(ctx.trigger,['attack','dealDamage','forceSave','ownNextTurnEnd'])||ctx.nativeConfirmed!==true)return bad(actor,'未有真实隐形结束条件');
  delete s.effects.eshinInvisible;return native({type:'endInvisible'});
 }
 case 'bloodContract':{
  if(!p.skaven||p.index!==0)return bad(actor,'非艾辛身份');const rows=bloodContract(s.refs.bloodContractIds,{...ctx,contractId:op.contractId??ctx.contractId});if(!rows)return bad(actor,'缺原雇主、契约目标与结案证据');
  s.refs.bloodContractIds=rows;return native({type:'bloodContract',count:rows.length});
 }
 case 'poisonBlood':{
  if(!p.skaven||p.index!==2||!available('poison')||ctx.clawHit!==true||!id(target))return bad(actor,'须命中实际腐蚀之爪且有毒血次数');
  const q=poisonBlood(L,op.rolls,mod(actor,'体质',ctx),ctx.conSavePassed);if(!q)return bad(actor,'原毒血骰与体质豁免尚未就绪');
  return native({type:'poisonBlood',targetId:target,damage:{type:'poison',amount:q.poisonDamage},poisonDamage:q.poisonDamage,dc:q.dc,poisoned:q.poisoned,endUntilNextOwnTurn:true},'poison');
 }
 case 'skryreEmpower':{
  if(!p.skaven||p.index!==3||!available('empower')||!id(op.castId)||ctx.castCommitted!==true||ctx.spellTier!==0||ctx.damageCantrip!==true)return bad(actor,'须在真实伤害戏法结算前宣告强化');
  s.effects.empowerCast={castId:op.castId,targetIds:[]};return native({type:'empowerCast',castId:op.castId,perTargetExtra:13,beforeResistance:true},'empower');
 }
 case 'skryreEmpowerHit':{
  const e=s.effects.empowerCast;if(!p.skaven||p.index!==3||!e||op.castId!==e.castId||!id(target)||A(e.targetIds).includes(target)||ctx.actualDamage!==true||!id(ctx.damageType)||!int(ctx.damageAmount,1))return bad(actor,'同目标本施法只强化一次实际有效伤害');
  e.targetIds=uniq([...A(e.targetIds),target]);return native({type:'empowerDamage',targetId:target,damage:{type:ctx.damageType,amount:13},beforeResistance:true});
 }
 case 'skryreEmpowerEnd':{
  if(!p.skaven||p.index!==3||s.effects.empowerCast?.castId!==op.castId||ctx.castEnded!==true)return bad(actor,'未确认施法结束');
  delete s.effects.empowerCast;return native({type:'empowerEnd'});
 }
 case 'morsRally':{
  if(!p.skaven||p.index!==4||!available('rally')||!id(target)||target===a)return bad(actor,'须实际可用收拢队形次数与盟友');
  const q=rally(ctx,L);if(!q)return bad(actor,'盟友未同意、不能反应、未真实合法靠近或超距');
  return native({type:'rally',targetId:target,...q,consumeAction:'bonus',targetConsumeAction:'reaction',tempHp:q.tempHpToBoth},'rally');
 }
 case 'ogreMove':{
  if(!p.ogre||ctx.actual!==true||!id(ctx.turnId))return bad(actor,'缺实际位移事件');
  const q=momentumTrack(s.effects.momentum??{},ctx);s.effects.momentum=q;return native({type:'momentumTrack',selfMoveFt:q.selfMoveFt??0});
 }
 case 'ogreMomentum':{
  if(!p.ogre)return bad(actor,'非食人魔身份');const q=momentumHit(s.effects.momentum??{},{...ctx,roll:op.roll});if(!q)return bad(actor,'尚无本回合自己主动位移后的实际新命中');
  s.effects.momentum=q.state;return native({type:'momentumHit',damage:q.damage});
 }
 case 'apeMove':{
  if(!p.ape||!id(ctx.turnId)||ctx.actual!==true||ctx.ownTurn!==true||ctx.voluntary!==true||!ft(ctx.movedFt)||!one(ctx.kind,['ropeClimb','climb','jump']))return bad(actor,'须本人主动实际攀跃');
  const q=s.effects.apeTurn?.turnId===ctx.turnId?s.effects.apeTurn:{turnId:ctx.turnId,jumpUsed:false,selfJumpClimbFt:0};q.selfJumpClimbFt+=ctx.movedFt;s.effects.apeTurn=q;return native({type:'apeMovementTrack',selfJumpClimbFt:q.selfJumpClimbFt});
 }
 case 'apeJump':{
  if(!p.ape)return bad(actor,'非猿族身份');const q=s.effects.apeTurn?.turnId===ctx.turnId?s.effects.apeTurn:{turnId:ctx.turnId,jumpUsed:false,selfJumpClimbFt:0};
  const j=apeJump({...ctx,usedTurn:q.jumpUsed?ctx.turnId:null});if(!j)return bad(actor,'当前跳跃超上限/剩余实际移动不足');
  if(j.extraCapFt)q.jumpUsed=true;s.effects.apeTurn=q;return native({type:'apeJump',...j});
 }
 case 'apeFall':{
  if(!p.ape)return bad(actor,'非猿族身份');const q=apeFall(L,{...ctx,roll:op.roll});if(!q)return bad(actor,'无空余反应或真实坠落支点/伤害');
  return native({type:'apeFall',...q,consumeAction:'reaction'});
 }
 /* CT06-08: native proof of cast/shape/time/target/item state, no hidden side effects */
 case 'foxCast':{
  if(!p.fox)return bad(actor,'非青丘狐身份');const q=foxSpell(L,op,ctx);if(!q||q.pool&&!available(q.pool))return bad(actor,'种族法术未解锁、次数不足或目标不合法');
  if(q.id==='ct_eyebite'){const e=eyebiteStart(ctx);if(!e)return bad(actor,'摄心目光须真实专注及原时钟');s.effects.eyebite=e;}
  return native({type:'foxCast',spellId:q.id,tier:q.tier,mode:q.mode??'free',noSave:q.noSave,casting:'魅力',targetId:q.targetId,concentration:q.concentration===true},q.pool);
 }
 case 'foxEyebiteTarget':{
  if(!p.fox||!s.effects.eyebite)return bad(actor,'摄心目光并未持续');const q=eyebiteTarget(s.effects.eyebite,op,ctx);if(!q)return bad(actor,'摄心目光缺真实专注、动作、目标/距离或该目标已成功豁免');
  s.effects.eyebite=q.effect;return native({type:'foxEyebiteTarget',targetId:q.targetId,condition:q.condition,sourceId:q.sourceId,consumeAction:q.consumeAction});
 }
 case 'foxEyebiteEnd':{
  const e=s.effects.eyebite;if(!p.fox||!e||ctx.sourceId!==e.sourceId||!(ctx.concentrationEnded===true||int(ctx.minute)&&ctx.minute>=e.expiresMinute))return bad(actor,'未有真实专注结束或到期');
  delete s.effects.eyebite;return native({type:'foxEyebiteEnd',clearSource:e.sourceId});
 }
 case 'foxFormEnter':{
  if(!p.fox||!available('foxTrueForm')||s.form.fox?.active)return bad(actor,'九尾真身未解锁、已用或当前正在变形');
  const form=foxFormEnter({...ctx,level:L,alreadyForm:false});if(!form)return bad(actor,'须实际动作、原当前生命、原时钟与装备引用');
  s.form.fox=form;return native({type:'foxFormEnter',form:cp(form),consumeAction:'action',size:'大型',ac:15,abilities:{str:16,dex:20,con:15},speedFt:30,blindsightFt:10,darkvisionFt:60,physicalNonmagicalResistance:true,keepConcentration:true,keepMentalStats:true},'foxTrueForm');
 }
 case 'foxFormDamage':{
  if(!p.fox||!s.form.fox?.active)return bad(actor,'九尾真身未开启');const q=foxFormDamage(s.form.fox,ctx);if(!q)return bad(actor,'须原免伤及临时生命处理后的真实伤害');
  if(q.form)s.form.fox=q.form;else delete s.form.fox;return native({type:'foxFormDamage',...q});
 }
 case 'foxFormHeal':{
  const f=s.form.fox;if(!p.fox||!f?.active||ctx.formId!==f.formId||ctx.healCommitted!==true||!int(ctx.actualHeal))return bad(actor,'须实际原九尾形态治疗');
  f.hp=Math.min(113,f.hp+ctx.actualHeal);return native({type:'foxFormHeal',form:cp(f),formHp:f.hp});
 }
 case 'foxFormEnd':{
  if(!p.fox||!s.form.fox?.active)return bad(actor,'九尾真身未开启');const q=foxFormEnd(s.form.fox,ctx);if(!q)return bad(actor,'真身未到期或没有实际解除动作');
  delete s.form.fox;return native({type:'foxFormEnd',...q});
 }
 case 'foxWeapon':{
  if(!p.fox||L<3||!WEAPONS.includes(op.templateId)||op.templateId!==p.choices.weapon||ctx.objectInteractionAvailable!==true||ctx.realEquipmentCommitted!==true||!id(ctx.instanceId)||!id(ctx.slot)||!O(ctx.previousEquipIds)||s.form.fox?.active)return bad(actor,'须已选真实普通模板、原物件交互、唯一武器及原装备槽位');
  if(s.refs.foxWeapon?.instanceId&&s.refs.foxWeapon.instanceId!==ctx.instanceId)return bad(actor,'已有化兵实例不能复制');
  s.refs.foxWeapon={active:true,templateId:op.templateId,instanceId:ctx.instanceId,slot:ctx.slot,previousEquipIds:cp(ctx.previousEquipIds)};return native({type:'foxWeapon',instanceId:ctx.instanceId,templateId:op.templateId,magicWeapon:true,proficient:true,nonTransferable:true,consumeObjectInteraction:true});
 }
 case 'foxWeaponReturn':{
  const w=s.refs.foxWeapon;if(!p.fox||!w?.active||ctx.objectInteractionAvailable!==true||ctx.realEquipmentCommitted!==true||ctx.instanceId!==w.instanceId)return bad(actor,'须真实收回同一尾兵');
  w.active=false;return native({type:'foxWeaponReturn',instanceId:w.instanceId,previousEquipIds:cp(w.previousEquipIds),consumeObjectInteraction:true});
 }
 case 'constructTurnStart':{
  if(!p.construct||p.choices.module!=='强化抗体'||ctx.ownTurnStarted!==true||!id(ctx.turnId)||s.effects.antibodyTurn===ctx.turnId)return bad(actor,'未到自己新回合或已刷新');
  s.used.antibody=0;s.effects.antibodyTurn=ctx.turnId;return native({type:'antibodyReset'});
 }
 case 'constructAntibody':{
  if(!p.construct||!available('antibody'))return bad(actor,'无强化抗体次数');const q=antibody(p,{...ctx,usedThisTurn:s.used.antibody>0});if(!q)return bad(actor,'须真实对应元素伤害与剩余反应');
  return native({type:'constructAntibody',...q,consumeAction:'reaction'},'antibody');
 }
 case 'constructHandSwitch':{
  const q=oneHandSwitch(p,op,ctx);if(!q||s.refs.handWeapon?.instanceId&&s.refs.handWeapon.instanceId!==q.instanceId)return bad(actor,'须同一只手已安装的真实单手普通模板与物件交互');
  s.refs.handWeapon={instanceId:q.instanceId,slot:q.slot,templateId:q.templateId};return native({type:'constructHandSwitch',...q});
 }
 case 'constructMantis':{
  const q=mantis(p,ctx);if(!q)return bad(actor,'须本人真实攻击动作已完成与剩余附赠动作');return native({type:'constructMantis',...q});
 }
 case 'constructKick':{
  if(ctx.attackCommitted!==true)return bad(actor,'须原攻击命中');const q=kick(p,{...ctx,roll:op.roll,strMod:mod(actor,'力量',ctx)});if(!q)return bad(actor,'巨力足实际攻击未命中');
  return native({type:'constructKick',...q});
 }
 case 'constructHoverFall':{
  if(!p.construct||p.choices.module!=='浮空足'||ctx.fallPending!==true)return bad(actor,'无真实坠落骰窗口');const q=hoverFall(op.rolls);if(!q)return bad(actor,'须原合计前坠落骰');return native({type:'constructHoverFall',...q});
 }
 case 'constructLock':{
  const q=targetLock(p,op,ctx);if(!q)return bad(actor,'须真实可见目标与附赠动作');s.effects.targetLock={targetId:q.targetId};return native({type:'constructLock',...q});
 }
 case 'constructLockEnd':{
  const q=s.effects.targetLock;if(!p.construct||p.choices.module!=='目标锁定'||!q||!(ctx.lostSight===true||ctx.encounterEnded===true))return bad(actor,'没有真实失去视野或遭遇结束');
  delete s.effects.targetLock;return native({type:'constructLockEnd',targetId:q.targetId});
 }
 case 'constructSkin':{
  if(!p.construct||p.choices.module!=='肌肤移植'||ctx.appearanceUnlocked!==true||ctx.appearanceHumanoid!==true||op.appearance!==p.choices.appearance)return bad(actor,'须未锁且实际确认类人生物外观');
  return native({type:'constructSkin',appearance:op.appearance,keepIdentity:true,keepSize:true,keepConstruct:true});
 }
 case 'constructEmbedStart':{
  const q=embedStart(p,{...ctx,itemId:op.itemId,currentEmbeddedId:s.refs.embeddedArmor?.itemId});if(!q||s.effects.embedJob)return bad(actor,'须真实熟练护甲、持续接触并无当前嵌装工序');
  s.effects.embedJob=q;return native({type:'constructEmbedStart',job:cp(q)});
 }
 case 'constructEmbedFinish':{
  const q=embedFinish(s.effects.embedJob,{...ctx,itemId:op.itemId});if(!p.construct||p.index===0||!q)return bad(actor,'真实连续接触尚未达到60分钟');
  if(q.embeddedArmor)s.refs.embeddedArmor=q.embeddedArmor;else delete s.refs.embeddedArmor;delete s.effects.embedJob;return native({type:'constructEmbedFinish',...q});
 }
 case 'constructEmbedCancel':{
  if(!p.construct||!s.effects.embedJob||ctx.contactInterrupted!==true)return bad(actor,'没有实际接触中断');delete s.effects.embedJob;return native({type:'constructEmbedCancel'});
 }
 case 'zombieEssenceInit':{
  if(!p.jiangshi||s.calendar.essenceStartMinute!==undefined||s.calendar.lastEssenceMinute!==undefined)return bad(actor,'精华日历已初始化');const q=essenceInit(ctx);if(!q)return bad(actor,'须真实新版建角时刻');
  Object.assign(s.calendar,q);return native({type:'zombieEssenceInit',calendar:cp(s.calendar)});
 }
 case 'zombieEssenceSettle':{
  if(!p.jiangshi||ctx.timeCommitted!==true)return bad(actor,'须原游戏时钟已实际推进');const q=essenceSettle(s.calendar,ctx.minute,op.rolls);if(!q||!q.checks.length)return bad(actor,'没有待补算的完整日序或缺实际骰子');
  s.calendar=q.calendar;return native({type:'zombieEssenceSettle',...q});
 }
 case 'zombieEndurance':{
  if(!p.jiangshi||!available('zombieEndurance'))return bad(actor,'死亡坚毅已耗尽');const q=zombieEndurance(ctx);if(!q)return bad(actor,'只有本次归零且未被直接杀死时可选死亡坚毅');
  return native({type:'zombieEndurance',...q},'zombieEndurance');
 }
 case 'zombieSoulConsume':{
  if(!p.jiangshi||A(s.refs.soulTargetIds).includes(op.targetId))return bad(actor,'无合法可摄取目标或目标已摄取');
  const q=soulConsume(op,ctx);if(!q)return bad(actor,'须已预览不可逆死亡/祈愿限制并明确确认真实五尺昏迷零生命活体');
  if(s.calendar.essenceStartMinute===undefined)s.calendar.essenceStartMinute=ctx.minute;Object.assign(s.calendar,q.resetCalendar);s.refs.soulTargetIds=uniq([...A(s.refs.soulTargetIds),op.targetId]);return native({type:'zombieSoulConsume',...q});
 }
 case 'zombieReleaseControl':{if(!p.jiangshi||s.controlState!=='bound'||ctx.controlReleaseActual!==true)return bad(actor,'须明确实际解除控制');s.controlState='free';const prior=s.refs.faceTalisman;if(prior)delete s.refs.faceTalisman;return native({type:'zombieReleaseControl',controlState:'free',removeParalysisSource:FACE_SOURCE,releaseFaceItemId:prior?.itemId??null});}
 case 'zombieAcceptControl':{if(!p.jiangshi||s.controlState!=='free'||ctx.contractActive!==true||ctx.faceAttachedActual!==true||!id(op.itemId)||ctx.actualItemId!==op.itemId)return bad(actor,'须玩家确认新契约实际生效、贴上完整实物面符');s.controlState='bound';s.refs.faceTalisman={itemId:op.itemId,status:'attached'};return native({type:'zombieAcceptControl',controlState:'bound',removeParalysisSource:FACE_SOURCE,faceItemId:op.itemId});}
 case 'zombieFaceTear':{
  if(!p.jiangshi||p.index!==0)return bad(actor,'非面符依赖身份');const q=faceTear(s.refs.faceTalisman,ctx);if(!q)return bad(actor,'须实际相邻动作和真实对抗骰');s.refs.faceTalisman=q.face;return native({type:'zombieFaceTear',...q});
 }
 case 'zombieFaceBurn':{
  if(!p.jiangshi||p.index!==0)return bad(actor,'非面符依赖身份');const q=faceBurn(s.refs.faceTalisman,ctx);if(!q)return bad(actor,'仅直接正火伤符纸或明确伤及穿戴物范围效果');
  s.refs.faceTalisman=q.face;return native({type:'zombieFaceBurn',...q});
 }
 case 'zombieFaceReplace':{
  if(!p.jiangshi||p.index!==0)return bad(actor,'非面符依赖身份');const q=faceReplace(s.refs.faceTalisman,op,ctx);if(!q)return bad(actor,'须实际完整原符或备用符与5尺内行动者');
  s.refs.faceTalisman=q.face;return native({type:'zombieFaceReplace',...q});
 }
 default:return bad(actor,'不支持此震旦种族行动');
 }
}
function rest(actor,kind,ctx={}){
 const p=identity(actor),s=state(actor);if(!p||!s||!one(kind,['short','long'])||ctx.completed!==true||!id(ctx.restId))return bad(actor,'没有已完成的明确休整凭证');
 if(s.lastRest[kind]===ctx.restId||s.lastRest.long===ctx.restId||s.lastRest.short===ctx.restId)return bad(actor,'休整已结算');
 s.used.harmony=0;
 s.calendar.shortRest++;s.lastRest.short=ctx.restId;
 if(p.fox||p.construct||p.jiangshi){const lim=batch3Limits(p,level(actor,ctx.level));for(const [k,[max,reset]] of Object.entries(lim))if(kind==='long'||reset==='short')s.used[k]=0;}
 if(p.skaven||p.ogre||p.ape){
  const lim=batchLimits(p,level(actor,ctx.level));for(const [key,[max,reset]] of Object.entries(lim))if(kind==='long'||reset==='short')s.used[key]=0;
  for(const key of ['lastDisengageTurn','eshinInvisible','empowerCast','momentum','apeTurn'])delete s.effects[key];
 }
 if(kind==='long'){s.used.guard=0;s.used.spell1=0;s.used.spell2=0;s.calendar.longRest++;s.lastRest.long=ctx.restId;if(p.dragon&&POL.includes(ctx.polarity)){s.currentPolarity=ctx.polarity;s.refs.lastPolarityChoiceRest=ctx.restId;}}
 return ok(actor,s,{type:'rest',kind,restId:ctx.restId,polarity:s.currentPolarity??null,keepConcentration:true});
}
// Human regional instruction is provided by independent background, not ancestry.
function teachingFor(){return [];}
function movementCost(){return null;}
function view(actor,ctx={}){const p=identity(actor),s=state(actor);if(!p||!s)return null;const L=level(actor,ctx.level),g=grants(actor,L);return {identity:p,level:L,proficiency:pb(L),currentPolarity:s.currentPolarity??null,controlState:s.controlState??null,resources:resources(actor,L),spells:g.spells,features:g.features,grants:g,effects:cp(s.effects),teaching:cp(s.teaching),form:cp(s.form),refs:cp(s.refs),calendar:cp(s.calendar),spellDC:p.fox?8+pb(L)+mod(actor,'魅力',ctx):p.dragon?8+pb(L)+mod(actor,p.choices.casting,ctx):p.skaven&&p.index===3?8+pb(L)+mod(actor,'智力',ctx):null,spellAttack:p.fox?pb(L)+mod(actor,'魅力',ctx):p.dragon?pb(L)+mod(actor,p.choices.casting,ctx):p.skaven&&p.index===3?pb(L)+mod(actor,'智力',ctx):null};}
/* Native growth ledger reconciliation: exact one source, no fresh attribute accumulation. */
function applyLevelChoices(prior,next,selection={}){
 const p=identity(prior),q=identity(next);if(!p||!q||p.ancestryId!==q.ancestryId||p.subraceId!==q.subraceId||p.frame!==q.frame||p.initialControlState!==q.initialControlState||p.initialPolarity!==q.initialPolarity)return {ok:false,actor:next,reason:'种族身份不一致'};
 const before=level(prior),after=level(next),c={...p.choices,...q.choices},badL=reason=>({ok:false,actor:next,reason});let a={...next,种族来源:{...next.种族来源,choices:c}};
 if(p.fox){
  if(selection.tail2!==undefined){if(!AB.includes(selection.tail2))return badL('第二尾必须选择真实属性');if(p.choices.tail2&&p.choices.tail2!==selection.tail2)return badL('已经选择的尾属性不可重复改点');c.tail2=selection.tail2;}
  if(selection.weapon!==undefined){if(!WEAPONS.includes(selection.weapon))return badL('请选普通武器模板');if(p.choices.weapon&&p.choices.weapon!==selection.weapon)return badL('已有尾兵不能在普通升级重选');c.weapon=selection.weapon;}
  if(after>=2&&!AB.includes(c.tail2))return badL('请先选择第二尾属性');if(after>=3&&!WEAPONS.includes(c.weapon))return badL('请先选择第三尾化兵模板');
  const key='ct:ct_qingqiu:tail2',ledger=O(a.能力来源)?a.能力来源:{version:1,entries:[]},rows=A(ledger.entries),owned=rows.filter(x=>x.field==='六维属性'&&x.kind==='种族'&&x.id===key);
  if(owned.length>1||owned.some(x=>x.amount!==1||!AB.includes(x.name)))return badL('第二尾来源账本异常，保留原档');
  if(after>=2){
   if(owned.length){if(owned[0].name!==c.tail2)return badL('第二尾来源与保存选择不同');}
   else{
    const v=a.六维属性?.[c.tail2];if(!int(v,1,19))return badL('第二尾属性将超过20或缺真实基础值');
    a={...a,六维属性:{...a.六维属性,[c.tail2]:v+1},能力来源:{...ledger,version:1,entries:[...rows,{field:'六维属性',name:c.tail2,kind:'种族',id:key,amount:1}]}};
   }
  }else if(owned.length){
   const stat=owned[0].name,v=a.六维属性?.[stat];if(!int(v,2,30))return badL('第二尾属性无法安全撤回');
   a={...a,六维属性:{...a.六维属性,[stat]:v-1},能力来源:{...ledger,version:1,entries:rows.filter(x=>x!==owned[0])}};
  }
 }
 a={...a,种族来源:{...a.种族来源,choices:c}};if(!identity(a))return badL('选择未通过真实种族身份校验');return {ok:true,actor:a,reason:''};
}const api=Object.freeze({KEY,VERSION,identity,state,view,apply,grants,rest,resources,teachingFor,movementCost,abilityAllocation,fixedAllocation,level,pb,mod,absorb,batchDice,damageCantrips,skavenPack,empowerPackets,reach,squeeze,intelligence,crystalMake,crystalRecharge,crystalUse,WEAPONS,ONE_HAND,tails,foxAllocation,foxTailAttack,foxClaw,foxRoar,constructArmor,hoverFall,kick,mantis,coverAfterLock,embedStart,embedFinish,essenceDue,soulPreview,applyLevelChoices});
root.BG3CathayRace=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);