/* P7-A.1 playable underdark ancestry & reusable independent lycanthropy state.
 * Existing strict BG3Body profile fields are the only persisted data; no separate ledger. */
;(function(root){'use strict';
const IDS=Object.freeze({myconid:'fr-myconid',kuotoa:'fr-kuotoa',gold:'goldwhisker',rat:'lycanthropy-rat',beast:'rat-form-beast',hybrid:'rat-form-hybrid'});
const SOURCES=Object.freeze({innate:'天生兽化',family:'家族传承',curse:'诅咒感染',experiment:'魔法实验',divine:'神力或剧情赋予',custom:'自定义'});
const FORMS=Object.freeze({normal:'原本形态',hybrid:'混合形态',beast:'完全兽形'});
const DEFINITIONS=Object.freeze({rat:Object.freeze({name:'鼠人兽化',forms:FORMS,defaultSource:'curse'})});
const species=x=>{const key=String(typeof x==='string'?x:x?.种族??'').normalize('NFKC').trim().toLowerCase();return ['蕈人','myconid',IDS.myconid].includes(key)?'myconid':['寇涛鱼人','kuo-toa','kuo toa','kuotoa',IDS.kuotoa].includes(key)?'kuotoa':null;};
const facts=Object.freeze({myconid:['植物生命（兼容现行治疗）；中型，自定义外观；步行7.5米（25尺），黑暗视觉36米。','毒素伤害抗性及对抗中毒豁免优势（自动结算）。','共感孢子：动作，9米内的自愿生物可建立短暂无声交流，双方自主表达；不读取隐秘思想，不控制他人，不自动知晓未见之事（主持裁定）。','日光不适：身处直接日照时由主持裁定检定及攻击劣势；遮蔽、离开日照得以缓解。普通光照无额外限制。','菌类培育、药材、族群融念及首领专属孢子为剧情与成长，不自动获得首领能力。'],kuotoa:['中型类人生物；步行9米（30尺），游泳9米，水陆两栖；黑暗视觉36米。','湿滑体表：主动挣脱擒抱的检定有优势（自由裁定中自动提供检定依据）。','异常感知：在9米内可察觉不寻常的隐形或相邻位面存在，但不自动识破幻象、看清目标或揭露秘密，由主持裁定。','直接日照下的观察及攻击受影响，由主持按实际环境裁定；普通光照不受罚。','集体信仰可以成为长期真实剧情，不因一句宣言创造神力；允许自选信仰与人格。']});
const lore=Object.freeze({myconid:'蕈人有自主个体，能够与族群共同融念；不同群体习俗不一。短程共感孢子传的是自愿表达，不是读心。直接日光及孢子使用按实际环境，勿自行施加诅咒或死亡。玩家可成为药师、园丁、访客或离群者，正常交涉、经营和生活。',kuotoa:'寇涛鱼人两栖，善游水，拥有异常感知与湿滑体表；族群的强烈共同信仰可能随长期真实行为产生超自然影响，单一角色的一次宣言绝不自动获得神力。不要强制疯狂、迷信或追杀。',rat:'鼠人兽化独立于出身、阵营、职业和种族。金须氏族常见深侏儒鼠人，非所有深侏儒或鼠人皆属金须。原形保留原职业与装备；混合形态有手可持械、按原规则结算；完全兽形是小型鼠形、无持械与言语施法能力，装备保留但暂停效果，速度6米，天然咬击1d4穿刺（敏捷/力量择优），力量最高3、每次动作一击。两种兽形没有普通武器免疫；银制武器按真实伤害正常结算，不无故改变人格。兽化出现、治愈和控制以实际剧情与明确行动为依据。'});
const keySource=s=>Object.hasOwn(SOURCES,s)?s:'custom';
const body=()=>root.BG3Body;
const cleanTags=t=>Array.isArray(t)?t.filter(x=>typeof x==='string'):[];
function enrichFlat(rows){return (Array.isArray(rows)?rows:[]).map(r=>{const sp=species(r.name);return sp?{...r,summary:facts[sp].join(' '),facts:[...facts[sp]],source:'费伦 · 玩家种族改编'}:r;});}
function defaultProfile(id){const b=body();if(!b?.make)return null;if(id===IDS.myconid||id===IDS.kuotoa)return {...b.make({hands:2,traits:id===IDS.myconid?['fungal-life','darkvision']:['amphibious','swimming','darkvision']}),ancestryId:id};return null;}
function profile(a){const b=body(),p=a?.身体资料;return b?.validate(p)?p:null;}
function owned(a){return cleanTags(profile(a)?.base?.traits).includes(IDS.rat);}
function culture(a){return cleanTags(profile(a)?.base?.traits).includes(IDS.gold);}
function source(a){return cleanTags(profile(a)?.base?.traits).find(x=>x.startsWith('lycanthropy-source-'))?.slice('lycanthropy-source-'.length)??'';}
function shape(a,f,id){if(!owned(a))return 'normal';const p=profile(a),cur=p?.current;if(!cur||cur.source?.kind!=='manual'||!/^鼠人兽化：/.test(cur.source?.name??''))return 'normal';const active=body()?.current?.(a,f,id);if(active&&!active.known)return 'normal';if(cur.form.traits.includes(IDS.beast))return 'beast';if(cur.form.traits.includes(IDS.hybrid))return 'hybrid';return 'normal';}
function acquireProfile(current,{origin='curse',gold=false}={}){const b=body();const p=b.validate(current)?structuredClone(current):b.make({hands:2});const t=cleanTags(p.base.traits).filter(k=>k!==IDS.rat&&!k.startsWith('lycanthropy-source-'));p.base.traits=[...new Set([...t,IDS.rat,'lycanthropy-source-'+keySource(origin),...(gold?[IDS.gold]:[])])];if(p.base.hands===null)p.base.hands=2;if(!b.validate(p))throw Error('身体资料无法容纳兽化特性。');return p;}
function rebaseProfile(current,id){const b=body(),nextNative=id?b.nativeProfile(id):null;if(!b.validate(current))return nextNative;const oldId=current.ancestryId??'';if(oldId===id)return current;const oldNative=oldId?b.nativeProfile(oldId):null,p=structuredClone(current),n=nextNative?.base??b.empty(),old=oldNative?.base;
 const reserved=new Set(old?.traits??[]),reservedQual=new Set(old?.qualifications??[]);p.base.traits=[...new Set([...p.base.traits.filter(x=>!reserved.has(x)),...n.traits])];p.base.qualifications=[...new Set([...p.base.qualifications.filter(x=>!reservedQual.has(x)),...n.qualifications])];p.base.foldable=[...new Set([...p.base.foldable.filter(x=>!(old?.foldable??[]).includes(x)),...n.foldable])];
 for(const k of b.dimensions){if(p.base[k]===null||old&&p.base[k]===old[k])p.base[k]=n[k]??null;}
 if(id)p.ancestryId=id;else delete p.ancestryId;
 // Reproject a previously selected rat form from the new real base. Other explicitly authored current shapes are retained.
 const ratForm=current.current?.source?.kind==='manual'&&/^鼠人兽化：/.test(current.current.source.name)?(current.current.form.traits.includes(IDS.beast)?'beast':current.current.form.traits.includes(IDS.hybrid)?'hybrid':'normal'):null;
 if(ratForm){delete p.current;return shapeProfile(p,ratForm);}
 if(!b.validate(p))throw Error('新种族身体资料无效，请检查自定义身体设定。');return p;
}
function composeGold(current){const b=body();const p=structuredClone(rebaseProfile(current,'bg3:gnome')??b.make({hands:2}));p.ancestryId='bg3:gnome';p.base.hands=2;return acquireProfile(p,{origin:'family',gold:true});}
function removeCultureProfile(current){const b=body();if(!b.validate(current))return current;const p=structuredClone(current);p.base.traits=p.base.traits.filter(k=>k!==IDS.gold);if(p.current)p.current.form.traits=p.current.form.traits.filter(k=>k!==IDS.gold);return p;}
function cureProfile(current){const b=body();if(!b.validate(current))return current;const p=structuredClone(current);p.base.traits=p.base.traits.filter(k=>k!==IDS.rat&&!k.startsWith('lycanthropy-source-')&&k!==IDS.beast&&k!==IDS.hybrid);if(p.current?.source?.kind==='manual'&&/^鼠人兽化：/.test(p.current.source.name))delete p.current;return p;}
function shapeProfile(current,form){const b=body();if(!b.validate(current)||!current.base.traits.includes(IDS.rat))throw Error('尚未获得鼠人兽化。');if(!Object.hasOwn(FORMS,form))throw Error('请选择实际形态。');const p=structuredClone(current);if(p.current&&!(p.current.source?.kind==='manual'&&/^鼠人兽化：/.test(p.current.source.name)))throw Error('须先结束当前其他变形。');if(form==='normal'){delete p.current;return p;}const base=p.base;const f=form==='hybrid'?{...structuredClone(base),traits:[...new Set([...base.traits,IDS.hybrid])],description:'鼠人混合形态，保留实际持械资格与原有手数。'}:{...b.empty(),standingCm:20,highestCm:30,widthCm:15,minWidthCm:10,minHeightCm:10,lengthCm:45,hands:0,traits:[IDS.rat,IDS.beast],description:'完全鼠形：不能持械、穿戴或言语施法；原装备暂存于原栏位。'};p.current={form:f,source:{kind:'manual',name:'鼠人兽化：'+FORMS[form]}};if(!b.validate(p))throw Error('形态资料不合法。');return p;}
function transact(state,id,op,opts={}){const b=body(),a=b?.actor?.(state,id);if(!a)throw Error('未找到人物。');if(state.当前遭遇?.战斗中)throw Error('先结束当前战棋结算，再切换身体；本轮战斗中的变化请主持裁定。');let p=profile(a);if(op==='acquire'){if(owned(a))return state;p=acquireProfile(p,{origin:opts.origin,gold:opts.gold===true});}else if(op==='cure'){if(!owned(a))return state;p=cureProfile(p);}else if(op==='culture'){if(!culture(a))return state;p=removeCultureProfile(p);}else{if(b.activeNativeShape(a,state,id))throw Error('当前其他变形尚未结束。');if(shape(a,state,id)===op)return state;p=shapeProfile(p,op);}return b.setActor(state,id,p);}
function reconcile(next,before,events,{message='',reply='',localCombat=false}={}){
 if(localCombat||before?.当前遭遇?.战斗中||!reply||!message)return next;
 const neg=/(?:如果|假如|是否|要不要|能否|可以吗|听说|未能|尚未|没有|不再|阻止|打算|将要|计划|试图|拒绝|暂不|别让|不要|不想|不能)/u;
 const independent=String(message).split(/[。！？；，,\n]+|(?:不过|但是|然而|接着|然后|同时|随后|仍然|还是)/u).map(x=>x.trim()).filter(Boolean);let result=next;
 for(const e of Array.isArray(events)?events:[]){
  if(e?.类型!=='手札事项'||e?.动作!=='鼠人兽化')continue;
  const op=e.操作,id=e.actorId??'player',proof=String(e.依据??'').trim();
  if(id!=='player'||!proof||proof.length>240||!reply.includes(proof)||neg.test(proof))continue;
  const name=before?.主角?.姓名??'';
  // Positive actual actor evidence; don't turn a companion's transformation into the player's.
  if(!/(?:你|主角)/u.test(proof)&&!(name&&proof.includes(name)))continue;
  const clause=independent.find(x=>!neg.test(x)&&!/(?:让(?:他|她|它|阿斯代伦|同伴)|(?:旁观|观察|看着|询问).{0,10}(?:变成|化为|变回)|(?:我问|他|她|它|同伴).{0,8}(?:变成|化为|恢复原形))/u.test(x)&&(
   op==='acquire'?/(?:我(?:要|愿意|选择|接受)|让我).{0,20}(?:鼠人|兽化|诅咒)/u.test(x):
   op==='cure'?/(?:治疗|解除|治愈|驱除).{0,20}(?:鼠人|兽化|诅咒)/u.test(x):
   op==='normal'?/恢复原形|变回(?:原形|原本形态)/u.test(x):
   op==='hybrid'?/(?:变成|化为|进入|切换到?|化成).{0,10}混合形态/u.test(x):
   op==='beast'?/(?:变成|化为|进入|切换到?|化成).{0,10}(?:老鼠|鼠形|完全兽形)/u.test(x):false));
  if(!clause)continue;
  const proved=op==='acquire'?/(?:获得|接受|成功|转变).{0,24}(?:鼠人|兽化|诅咒)/u.test(proof):op==='cure'?/(?:治愈|解除|驱除了?|成功).{0,20}(?:鼠人|兽化|诅咒)/u.test(proof):op==='normal'?/恢复原形|变回(?:原形|原本形态)/u.test(proof):op==='hybrid'?/混合形态/u.test(proof):op==='beast'?/老鼠|鼠形|完全兽形/u.test(proof):false;
  if(!proved)continue;try{result=transact(result,id,op,{origin:e.来源});}catch{}
 }return result;
}
function prompt(state,input,extra=false){if(extra||state?.当前遭遇?.战斗中)return '';const a=state?.主角;if(!a)return '';const text=String(input??'');const sp=species(a),lines=[];if(sp&&/孢子|融念|蕈|菌|阳光|光照|游泳|水下|寇涛|信仰|隐形|挣脱|药师/u.test(text))lines.push(lore[sp]);if(owned(a))lines.push('当前鼠人兽化：'+FORMS[shape(a,state,'player')]+'（'+(SOURCES[source(a)]||'自定义')+'）'+(culture(a)?'；金须氏族文化出身':'')+'。');if(owned(a)&&/变形|兽化|老鼠|混合形态|恢复原形|诅咒|银制/u.test(text))lines.push(lore.rat);if(owned(a)||/鼠人|兽化|诅咒/u.test(text))lines.push('只有玩家明确亲自实施且正文确认实际结果，方可在冒险事件提交「类型:手札事项,动作:鼠人兽化,操作:acquire/cure/normal/hybrid/beast,actorId:player,来源:innate/family/curse/experiment/divine/custom,依据:本轮正文原句」。不直接写身体资料；商谈、假设和普通受伤均不变形或永久感染。');return lines.length?'【当前身体与种族】'+lines.join('\n'):'';}
const speed=a=>shape(a)==='beast'?6:species(a)==='myconid'?7.5:species(a)==='kuotoa'?9:null;
const noGear=a=>shape(a)==='beast';
const ability=(a,k,v)=>noGear(a)&&k==='力量'&&Number.isFinite(v)?Math.min(3,v):v;
const check=(r,k)=>species(r)==='myconid'&&/^(?:毒素|中毒)豁免$/u.test(k)?'真菌体质':species(r)==='kuotoa'&&/^(?:挣脱擒抱|挣脱|逃脱擒抱)$/u.test(k)?'湿滑体表':null;
root.BG3P7Race=Object.freeze({IDS,SOURCES,FORMS,DEFINITIONS,species,facts,lore,enrichFlat,profile,defaultProfile,owned,culture,source,shape,acquireProfile,rebaseProfile,composeGold,cureProfile,removeCultureProfile,shapeProfile,transact,reconcile,prompt,speed,noGear,ability,check});
})(globalThis);
