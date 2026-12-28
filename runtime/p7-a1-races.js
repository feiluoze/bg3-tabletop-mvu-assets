/* P7-A.1 playable underdark ancestry & reusable independent lycanthropy state.
 * Existing strict BG3Body profile fields are the only persisted data; no separate ledger. */
;(function(root){'use strict';
const IDS=Object.freeze({myconid:'fr-myconid',kuotoa:'fr-kuotoa',gold:'goldwhisker',rat:'lycanthropy-rat',beast:'rat-form-beast',hybrid:'rat-form-hybrid'});
const SOURCES=Object.freeze({innate:'天生兽化',family:'家族传承',curse:'诅咒感染',experiment:'魔法实验',divine:'神力或剧情赋予',custom:'自定义'});
const FORMS=Object.freeze({normal:'原本形态',hybrid:'混合形态',beast:'完全兽形'});

const DEFINITIONS=Object.freeze(Object.fromEntries(Object.entries({
 rat:{name:'鼠人兽化',animal:'鼠',tag:IDS.rat,dice:'1d4',damageType:'piercing',attackLabel:'鼠形咬击',speedFt:20,size:0,hybridSize:null,strFloor:0,armor:0,description:'微小鼠形，灵活探索狭窄处。'},
 wolf:{name:'狼人兽化',animal:'狼',tag:'lycanthropy-wolf',dice:'1d8',damageType:'piercing',attackLabel:'狼形咬击',speedFt:40,size:2,hybridSize:null,strFloor:15,armor:1,description:'敏捷狼形，擅长追踪与奔跑。'},
 bear:{name:'熊人兽化',animal:'熊',tag:'lycanthropy-bear',dice:'2d8',damageType:'piercing',attackLabel:'熊形咬击',speedFt:40,size:3,hybridSize:3,strFloor:19,armor:1,description:'大型熊形，拥有强壮躯体与厚实皮毛。'},
 boar:{name:'野猪人兽化',animal:'野猪',tag:'lycanthropy-boar',dice:'2d6',damageType:'slashing',attackLabel:'野猪獠牙',speedFt:40,size:2,hybridSize:null,strFloor:17,armor:1,description:'健壮野猪形，使用獠牙近战。'},
 tiger:{name:'虎人兽化',animal:'虎',tag:'lycanthropy-tiger',dice:'1d10',damageType:'piercing',attackLabel:'虎形咬击',speedFt:40,size:3,hybridSize:null,strFloor:17,armor:0,description:'大型猛虎形，擅长潜伏和奔袭。'}
}).map(([k,v])=>[k,Object.freeze({...v,forms:FORMS,defaultSource:'curse'})])));
const genericBeast='lycanthropy-form-beast',genericHybrid='lycanthropy-form-hybrid';
const isShapeSource=s=>s?.kind==='manual'&&Object.values(DEFINITIONS).some(d=>String(s.name??'').startsWith(d.name+'：'));
const kindFromTraits=t=>Object.keys(DEFINITIONS).find(k=>(t??[]).includes(DEFINITIONS[k].tag))??null;
const formFromTraits=t=>t?.includes(IDS.beast)||t?.includes(genericBeast)?'beast':t?.includes(IDS.hybrid)||t?.includes(genericHybrid)?'hybrid':'normal';
const sizeTag=n=>['size-tiny','size-small','size-medium','size-large','size-huge','size-gargantuan'][n];
const shapeTags=new Set([IDS.beast,IDS.hybrid,genericBeast,genericHybrid]);
const identityTags=new Set(Object.values(DEFINITIONS).map(d=>d.tag));

const species=x=>{const key=String(typeof x==='string'?x:x?.种族??'').normalize('NFKC').trim().toLowerCase();return ['蕈人','myconid',IDS.myconid].includes(key)?'myconid':['寇涛鱼人','kuo-toa','kuo toa','kuotoa',IDS.kuotoa].includes(key)?'kuotoa':null;};
const facts=Object.freeze({myconid:['植物生命（兼容现行治疗）；中型，自定义外观；步行7.5米（25尺），黑暗视觉36米。','毒素伤害抗性及对抗中毒豁免优势（自动结算）。','共感孢子：动作，9米内的自愿生物可建立短暂无声交流，双方自主表达；不读取隐秘思想，不控制他人，不自动知晓未见之事（主持裁定）。','日光不适：身处直接日照时由主持裁定检定及攻击劣势；遮蔽、离开日照得以缓解。普通光照无额外限制。','菌类培育、药材、族群融念及首领专属孢子为剧情与成长，不自动获得首领能力。'],kuotoa:['中型类人生物；步行9米（30尺），游泳9米，水陆两栖；黑暗视觉36米。','湿滑体表：主动挣脱擒抱的检定有优势（自由裁定中自动提供检定依据）。','异常感知：在9米内可察觉不寻常的隐形或相邻位面存在，但不自动识破幻象、看清目标或揭露秘密，由主持裁定。','直接日照下的观察及攻击受影响，由主持按实际环境裁定；普通光照不受罚。','集体信仰可以成为长期真实剧情，不因一句宣言创造神力；允许自选信仰与人格。']});
const lore=Object.freeze({myconid:'蕈人有自主个体，能够与族群共同融念；不同群体习俗不一。短程共感孢子传的是自愿表达，不是读心。直接日光及孢子使用按实际环境，勿自行施加诅咒或死亡。玩家可成为药师、园丁、访客或离群者，正常交涉、经营和生活。',kuotoa:'寇涛鱼人两栖，善游水，拥有异常感知与湿滑体表；族群的强烈共同信仰可能随长期真实行为产生超自然影响，单一角色的一次宣言绝不自动获得神力。不要强制疯狂、迷信或追杀。',rat:'鼠人兽化独立于出身、阵营、职业和种族。金须氏族常见深侏儒鼠人，非所有深侏儒或鼠人皆属金须。原形保留原职业与装备；混合形态有手可持械、按原规则结算；完全兽形是小型鼠形、无持械与言语施法能力，装备保留但暂停效果，速度6米，天然咬击1d4穿刺（敏捷/力量择优），力量最高3、每次动作一击。两种兽形没有普通武器免疫；银制武器按真实伤害正常结算，不无故改变人格。兽化出现、治愈和控制以实际剧情与明确行动为依据。'});
const keySource=s=>Object.hasOwn(SOURCES,s)?s:'custom';
const body=()=>root.BG3Body;
const cleanTags=t=>Array.isArray(t)?t.filter(x=>typeof x==='string'):[];
function enrichFlat(rows){return (Array.isArray(rows)?rows:[]).map(r=>{const sp=species(r.name);return sp?{...r,summary:facts[sp].join(' '),facts:[...facts[sp]],source:'费伦 · 玩家种族改编'}:r;});}
function defaultProfile(id){const b=body();if(!b?.make)return null;if(id===IDS.myconid||id===IDS.kuotoa)return {...b.make({hands:2,traits:id===IDS.myconid?['fungal-life','darkvision']:['amphibious','swimming','darkvision']}),ancestryId:id};return null;}
function profile(a){const b=body(),p=a?.身体资料;return b?.validate(p)?p:null;}
function kind(a){return kindFromTraits(cleanTags(profile(a)?.base?.traits));}
function owned(a){return kind(a)!==null;}
function definition(a){return DEFINITIONS[kind(a)]??null;}
function culture(a){return cleanTags(profile(a)?.base?.traits).includes(IDS.gold);}
function source(a){return cleanTags(profile(a)?.base?.traits).find(x=>x.startsWith('lycanthropy-source-'))?.slice('lycanthropy-source-'.length)??'';}

function shape(a,f,id){if(!owned(a))return 'normal';const cur=profile(a)?.current;if(!isShapeSource(cur?.source))return 'normal';const active=body()?.current?.(a,f,id);if(active&&!active.known)return 'normal';const d=definition(a);if(!String(cur.source.name).startsWith(d.name+'：'))return 'normal';return formFromTraits(cur.form.traits);}
function acquireProfile(current,{origin='curse',gold=false,kind:chosen='rat'}={}){const b=body(),k=gold?'rat':chosen,d=DEFINITIONS[k];if(!Object.hasOwn(DEFINITIONS,k))throw Error('请选择兽化类型。');const p=b.validate(current)?structuredClone(current):b.make({hands:2});const old=kindFromTraits(p.base.traits);if(old!==k&&isShapeSource(p.current?.source))delete p.current;const t=cleanTags(p.base.traits).filter(x=>!identityTags.has(x)&&!shapeTags.has(x)&&!x.startsWith('lycanthropy-source-'));p.base.traits=[...new Set([...t,d.tag,'lycanthropy-source-'+keySource(origin),...(gold?[IDS.gold]:[])])];if(p.base.hands===null)p.base.hands=2;if(!b.validate(p))throw Error('身体资料无法容纳兽化特性。');return p;}
function rebaseProfile(current,id){const b=body(),nextNative=id?b.nativeProfile(id):null;if(!b.validate(current))return nextNative;const oldId=current.ancestryId??'';if(oldId===id)return current;const oldNative=oldId?b.nativeProfile(oldId):null,p=structuredClone(current),n=nextNative?.base??b.empty(),old=oldNative?.base;
 const reserved=new Set(old?.traits??[]),reservedQual=new Set(old?.qualifications??[]);p.base.traits=[...new Set([...p.base.traits.filter(x=>!reserved.has(x)),...n.traits])];p.base.qualifications=[...new Set([...p.base.qualifications.filter(x=>!reservedQual.has(x)),...n.qualifications])];p.base.foldable=[...new Set([...p.base.foldable.filter(x=>!(old?.foldable??[]).includes(x)),...n.foldable])];
 for(const k of b.dimensions){if(p.base[k]===null||old&&p.base[k]===old[k])p.base[k]=n[k]??null;}
 if(id)p.ancestryId=id;else delete p.ancestryId;
 // Reproject a previously selected rat form from the new real base. Other explicitly authored current shapes are retained.
 const ratForm=isShapeSource(current.current?.source)?formFromTraits(current.current.form.traits):null;
 if(ratForm){delete p.current;return shapeProfile(p,ratForm);}
 if(!b.validate(p))throw Error('新种族身体资料无效，请检查自定义身体设定。');return p;
}
function composeGold(current){const b=body();const p=structuredClone(rebaseProfile(current,'bg3:gnome')??b.make({hands:2}));p.ancestryId='bg3:gnome';p.base.hands=2;return acquireProfile(p,{origin:'family',gold:true});}
function removeCultureProfile(current){const b=body();if(!b.validate(current))return current;const p=structuredClone(current);p.base.traits=p.base.traits.filter(k=>k!==IDS.gold);if(p.current)p.current.form.traits=p.current.form.traits.filter(k=>k!==IDS.gold);return p;}

function cureProfile(current){const b=body();if(!b.validate(current))return current;const p=structuredClone(current);p.base.traits=p.base.traits.filter(k=>!identityTags.has(k)&&!shapeTags.has(k)&&!k.startsWith('lycanthropy-source-'));if(isShapeSource(p.current?.source))delete p.current;return p;}
function shapeProfile(current,form){const b=body(),k=kindFromTraits(current?.base?.traits),d=DEFINITIONS[k];if(!b.validate(current)||!d)throw Error('尚未获得兽化特性。');if(!Object.hasOwn(FORMS,form))throw Error('请选择实际形态。');const p=structuredClone(current);if(p.current&&!isShapeSource(p.current.source))throw Error('须先结束当前其他变形。');if(form==='normal'){delete p.current;return p;}const base=p.base;
 let f;if(form==='hybrid'){f={...structuredClone(base),traits:[...new Set([...base.traits.filter(t=>d.hybridSize===null||!/^size-/u.test(t)),k==='rat'?IDS.hybrid:genericHybrid,...(d.hybridSize===null?[]:[sizeTag(d.hybridSize)])])],description:d.animal+'人混合形态，保留实际持械资格与手数。'};if(d.hybridSize!==null){for(const dim of b.dimensions)if(dim!=='hands')f[dim]=null;}}
 else if(k==='rat')f={...b.empty(),standingCm:20,highestCm:30,widthCm:15,minWidthCm:10,minHeightCm:10,lengthCm:45,hands:0,traits:[IDS.rat,IDS.beast],description:'完全鼠形：不能持械、穿戴或言语施法；原装备暂存于原栏位。'};
 else f={...b.empty(),hands:0,traits:[d.tag,genericBeast,sizeTag(d.size)],description:'完全'+d.animal+'形：不能持械、穿戴或言语施法；保留原有装备栏。实际身量由身体设定确定。'};
 p.current={form:f,source:{kind:'manual',name:d.name+'：'+FORMS[form]}};if(!b.validate(p))throw Error('形态资料不合法。');return p;
}
function transact(state,id,op,opts={}){const b=body(),a=b?.actor?.(state,id);if(!a)throw Error('未找到人物。');if(state.当前遭遇?.战斗中)throw Error('先结束当前战棋结算，再切换身体；本轮战斗中的变化请主持裁定。');let p=profile(a);if(op==='acquire'){if(owned(a))return state;p=acquireProfile(p,{origin:opts.origin,gold:opts.gold===true,kind:opts.kind??'rat'});}else if(op==='cure'){if(!owned(a))return state;p=cureProfile(p);}else if(op==='culture'){if(!culture(a))return state;p=removeCultureProfile(p);}else{if(b.activeNativeShape(a,state,id))throw Error('当前其他变形尚未结束。');if(shape(a,state,id)===op)return state;p=shapeProfile(p,op);}return b.setActor(state,id,p);}
function reconcile(next,before,events,{message='',reply='',localCombat=false}={}){
 if(localCombat||before?.当前遭遇?.战斗中||!reply||!message)return next;
 const neg=/(?:如果|假如|是否|要不要|能否|可以吗|听说|未能|尚未|没有|不再|阻止|打算|将要|计划|试图|拒绝|暂不|别让|不要|不想|不能)/u;
 const independent=String(message).split(/[。！？；，,\n]+|(?:不过|但是|然而|接着|然后|同时|随后|仍然|还是)/u).map(x=>x.trim()).filter(Boolean);let result=next;
 for(const e of Array.isArray(events)?events:[]){
  if(e?.类型!=='手札事项'||!['鼠人兽化','兽化'].includes(e?.动作))continue;
  const op=e.操作,id=e.actorId??'player',proof=String(e.依据??'').trim(),chosen=e.动作==='鼠人兽化'?'rat':(op==='acquire'?e.种类:kind(result?.主角));if(!Object.hasOwn(DEFINITIONS,chosen))continue;
  if(id!=='player'||!proof||proof.length>240||!reply.includes(proof)||neg.test(proof))continue;
  const name=before?.主角?.姓名??'';
  // Positive actual actor evidence; don't turn a companion's transformation into the player's.
  if(!/(?:你|主角)/u.test(proof)&&!(name&&proof.includes(name)))continue;
  const clause=independent.find(x=>!neg.test(x)&&!/(?:让(?:他|她|它|阿斯代伦|同伴)|(?:旁观|观察|看着|询问).{0,10}(?:变成|化为|变回)|(?:我问|他|她|它|同伴).{0,8}(?:变成|化为|恢复原形))/u.test(x)&&(
   op==='acquire'?/(?:我(?:要|愿意|选择|接受)|让我).{0,20}(?:鼠人|狼人|熊人|野猪人|虎人|兽化|诅咒)/u.test(x):
   op==='cure'?/(?:治疗|解除|治愈|驱除).{0,20}(?:鼠人|狼人|熊人|野猪人|虎人|兽化|诅咒)/u.test(x):
   op==='normal'?/恢复原形|变回(?:原形|原本形态)/u.test(x):
   op==='hybrid'?/(?:变成|化为|进入|切换到?|化成).{0,10}混合形态/u.test(x):
   op==='beast'?/(?:变成|化为|进入|切换到?|化成).{0,10}(?:老鼠|鼠形|狼形|熊形|野猪形|虎形|完全兽形)/u.test(x):false));
  if(!clause)continue;
  const proved=op==='acquire'?/(?:获得|接受|成功|转变).{0,24}(?:鼠人|狼人|熊人|野猪人|虎人|兽化|诅咒)/u.test(proof):op==='cure'?/(?:治愈|解除|驱除了?|成功).{0,20}(?:鼠人|狼人|熊人|野猪人|虎人|兽化|诅咒)/u.test(proof):op==='normal'?/恢复原形|变回(?:原形|原本形态)/u.test(proof):op==='hybrid'?/混合形态/u.test(proof):op==='beast'?/老鼠|鼠形|狼形|熊形|野猪形|虎形|完全兽形/u.test(proof):false;
  if(!proved)continue;if(op==='acquire'&&chosen!=='rat'){const name=DEFINITIONS[chosen].name.replace('兽化','');if(!clause.includes(name)||!proof.includes(name))continue;}if(op!=='acquire'&&kind(result?.主角)!==chosen)continue;try{result=transact(result,id,op,{origin:e.来源,kind:chosen});}catch{}
 }return result;
}

function describe(a){const d=definition(a);if(!d)return '';if(kind(a)==='rat')return lore.rat;const size=d.size===3?'大型':'中型';return d.name+'独立于种族与职业。原形保留原有能力；混合形态可持械，兽形为'+size+'、速度'+d.speedFt*.3+'米，天然攻击'+d.dice+(d.damageType==='slashing'?'挥砍':'穿刺')+'。变形期间力量至少'+d.strFloor+(d.armor?'，护甲等级+1':'')+'；完全兽形暂停穿戴效果与施法。不会自动感染他人或获得怪物免疫；具体经历和性格由实际剧情决定。';}
function prompt(state,input,extra=false){if(extra||state?.当前遭遇?.战斗中)return '';const a=state?.主角;if(!a)return '';const text=String(input??''),sp=species(a),d=definition(a),lines=[];if(sp&&/孢子|融念|蕈|菌|阳光|光照|游泳|水下|寇涛|信仰|隐形|挣脱|药师/u.test(text))lines.push(lore[sp]);if(d)lines.push('当前'+d.name+'：'+FORMS[shape(a,state,'player')]+'（'+(SOURCES[source(a)]||'自定义')+'）'+(culture(a)?'；金须氏族文化出身':'')+'。');if(d&&/变形|兽化|老鼠|混合形态|恢复原形|诅咒|银制|狼人|熊人|虎人|野猪人/u.test(text))lines.push(describe(a));if(d||/鼠人|狼人|熊人|野猪人|虎人|兽化|诅咒/u.test(text))lines.push('仅实际实施并经正文明确确认时提交冒险事件：类型:手札事项,动作:兽化,种类:rat/wolf/bear/boar/tiger,操作:acquire/cure/normal/hybrid/beast,actorId:player,来源:innate/family/curse/experiment/divine/custom,依据:本轮正文原句。种类须与玩家明确选择一致。不直接写身体资料，不因普通受伤自动感染。');return lines.length?'【当前身体与种族】'+lines.join('\n'):'';}
const speed=a=>shape(a)==='beast'?(definition(a)?.speedFt??20)*.3:species(a)==='myconid'?7.5:species(a)==='kuotoa'?9:null;
const noGear=a=>shape(a)==='beast';
const ability=(a,k,v)=>{if(k!=='力量'||!Number.isFinite(v)||shape(a)==='normal')return v;const d=definition(a);return kind(a)==='rat'?noGear(a)?Math.min(3,v):v:Math.max(d?.strFloor??0,v);};
const armorBonus=a=>shape(a)==='normal'?0:definition(a)?.armor??0;
function combatForm(a,f,id){const form=shape(a,f,id),d=definition(a);if(form==='normal'||!d)return null;return {...d,form,sizeCategory:form==='beast'?d.size:d.hybridSize,attack:d.attackLabel};}
const check=(r,k)=>species(r)==='myconid'&&/^(?:毒素|中毒)豁免$/u.test(k)?'真菌体质':species(r)==='kuotoa'&&/^(?:挣脱擒抱|挣脱|逃脱擒抱)$/u.test(k)?'湿滑体表':null;
root.BG3P7Race=Object.freeze({IDS,SOURCES,FORMS,DEFINITIONS,kind,definition,describe,combatForm,armorBonus,species,facts,lore,enrichFlat,profile,defaultProfile,owned,culture,source,shape,acquireProfile,rebaseProfile,composeGold,cureProfile,removeCultureProfile,shapeProfile,transact,reconcile,prompt,speed,noGear,ability,check});
})(globalThis);
