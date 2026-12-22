/* Candidate UI: never calls the model, writes MVU, or resolves an action itself. */
(function(root){
'use strict';
const MODE={narrative:'叙事战斗',manual:'本地手动',auto:'本地自动'};
const TIMING={action:'每次行动后',round:'每轮结束后',end:'仅战斗结束后'};
const ABILITY={str:'力量',dex:'敏捷',con:'体质',int:'智力',wis:'感知',cha:'魅力'};
const DAMAGE={bludgeoning:'钝击',piercing:'穿刺',slashing:'挥砍',fire:'火焰',cold:'寒冷',lightning:'闪电',acid:'强酸',poison:'毒素',psychic:'心灵',necrotic:'黯蚀',radiant:'光耀',force:'力场',thunder:'雷鸣'};
const OUTCOME={victory:'胜利',defeat:'战败',fled:'撤退',retreat:'撤退',truce:'停战',interrupt:'已中断'};
const KIND={action:'动作',bonus:'附赠动作',reaction:'反应',free:'自由',move:'移动',ruling:'裁定',passive:'被动'};
const nameOf=x=>x?.name??x?.label??x?.id??'未命名';
const actorList=s=>Array.isArray(s?.actors)?s.actors:Object.values(s?.actors??{});
const options=o=>Object.entries(o);
const emptyEnemy=()=>({name:'',count:1,hp:'',currentHp:'',ac:'',initiative:0,speed:30,position:30,attackBonus:'',dice:'',damageType:'slashing',range:5,rewardXP:0});
const actorName=(s,id)=>nameOf(actorList(s).find(a=>a.id===id)??{name:id});
let commandCounter=0;
function id(){return root.crypto?.randomUUID?.()??('combat-ui-'+Date.now()+'-'+(++commandCounter));}
function mount(element, host){
 if (!element||typeof host?.getView!=='function') throw new TypeError('战斗面板需要有效容器与状态适配器。');
 const doc=element.ownerDocument, panel=doc.createElement('section');
 panel.className='bg3c-pane';panel.setAttribute('aria-label','本地战斗');element.append(panel);
 const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined&&text!==null)n.textContent=String(text);if(cls)n.className=cls;return n;};
 let dead=false,busy=false,hostBusy=false,error='',lastPreference='',prefDraft=null,partySel=new Map(),partyPositions=new Map(),enemies=null,environment='',rewardXP=0,rewardGold=0;
 let displayedSeq, runningSeq;
 let selected='',chosen=new Set(),choice={},freeText='',featureId='',ruling=null,moveTo=null,lastTurn='',lastBattle='',logOpen=false,detailsOpen=false;
 const dispatch=cmd=>host.dispatch({id:id(),seq:runningSeq,...cmd});
 const grid=(...ns)=>box('bg3c-grid',...ns), row=(...ns)=>box('bg3c-actions',...ns);
 function box(cls,...ns){const b=el('div',null,cls);b.append(...ns.filter(Boolean));return b;}
 function run(work){
   if(dead||busy||hostBusy)return;
   runningSeq=displayedSeq;busy=true;error='';render();
   Promise.resolve().then(work).catch(e=>{error=e?.message||'操作未能完成，请重试。';}).finally(()=>{runningSeq=undefined;busy=false;render();});
 }
 function btn(text,action,{primary=false,off=false,rerender=true,title=''}={}){
   const b=el('button',text,primary?'bg3c-primary':null);b.type='button';b.disabled=Boolean(off||busy||hostBusy);
   if(title)b.title=title;
   b.onclick=()=>{if(rerender)run(action);else action();};
   return b;
 }
 function tagged(target,label,input) {
   const lab=el('label');lab.append(el('span',label),input);if(target)target.append(lab);return lab;
 }
 function select(label,rows,value,save,off=false){
   const n=el('select');for(const [key,title] of rows){const opt=el('option',title);opt.value=String(key);n.append(opt);}
   n.value=String(value??'');n.disabled=Boolean(off||busy||hostBusy);n.onchange=()=>save(n.value);return tagged(null,label,n);
 }
 function field(label,value,save,{type='text',min,max,step,maxLength=120,placeholder=''}={}){
   const n=el(type==='textarea'?'textarea':'input');if(type==='textarea')n.rows=3;else n.type=type;
   n.value=value??'';n.disabled=busy||hostBusy;
   if(type==='number'){if(min!==undefined)n.min=String(min);if(max!==undefined)n.max=String(max);if(step!==undefined)n.step=String(step);}else n.maxLength=maxLength;
   if(placeholder)n.placeholder=placeholder;
   n.oninput=()=>save(n.value);return tagged(null,label,n);
 }
 function check(text,checked,save){
   const lab=el('label',null,'bg3c-check');const b=el('input');b.type='checkbox';b.checked=checked;b.disabled=busy||hostBusy;b.onchange=()=>save(b.checked);lab.append(b,doc.createTextNode(text));return lab;
 }
 function note(text){return el('p',text,'bg3c-dim');}
 function section(title,...contents){const s=el('section',null,'bg3c-block');s.append(el('h4',title),...contents.filter(Boolean));return s;}
 function numeric(v,label,min,max,allowFloat=false) {
   if(v==='')throw new Error('请填写'+label+'。');const x=Number(v);
   if(!Number.isFinite(x)||(!allowFloat&&!Number.isInteger(x))||x<min||x>max)throw new Error(label+'超出范围。');
   return x;
 }
 function adaptEnemy(e,i){
   const a=e.attack??{};
   return {
     ...emptyEnemy(),...e,name:e.name??e.名称??'',
     hp:e.hp?.max??e.maxHp??e.生命值?.最大??e.hp??'',currentHp:e.hp?.current??e.生命值?.当前??(Number.isFinite(e.hp)?e.hp:''),
     ac:e.ac??e.护甲等级??'',initiative:e.initiative??e.先攻修正??0,
     attackBonus:e.attackBonus??a.bonus??'',dice:e.dice??a.dice??'',damageType:e.damageType??a.damageType??'slashing',
     range:e.range??a.range??5,position:e.position??30
   };
 }
 function newSetup(view){
   const e=view.encounter??{};
   enemies=(e.enemies??(Array.isArray(e)?e:[])).slice(0,24).map(adaptEnemy);
   if(!enemies.length)enemies=[emptyEnemy()];
   rewardXP=e.reward?.xp??0;rewardGold=e.reward?.gold??0;environment=typeof e.environment==='string'?e.environment:'';
   partySel=new Map((view.party??[]).filter(x=>!!x).map(a=>[a.id,true]));
   partyPositions=new Map((view.party??[]).filter(x=>!!x).map(a=>[a.id,a.position??0]));
 }
 function prefs(view){
   const found=view.preferences??{};
   const key=(view.snapshot?.id??'')+':'+JSON.stringify(found);
   if(lastPreference!==key){prefDraft={mode:found.mode??'narrative',narration:found.narration??'end'};lastPreference=key;}
   return prefDraft;
 }
 function preferenceFields(view,active){
   const p=prefs(view);
   const mode=select('战斗模式',options(MODE),p.mode,value=>{
      if(active)return;
      const next={mode:value,narration:value==='auto'?'end':p.narration};prefDraft=next;
      run(()=>host.setPreferences?.(next));
   },active||Boolean(view.readOnly));
   const frequency=select('AI 演绎频率',options(TIMING),view.snapshot?.narration??p.narration,value=>{
     const next={mode:view.snapshot?.mode??p.mode,narration:value};prefDraft=next;
     run(()=>host.setPreferences?.(next));
   },Boolean(view.readOnly)||(!host.setPreferences&&active));
   return grid(mode, frequency);
 }
 function createEncounter(view) {
   if(!enemies)newSetup(view);
   const p=prefs(view);
   if(p.mode==='narrative')return note('沿用原有文本战斗与 MVU 结算。切换为本地手动或自动后，可以编排遭遇。');
   const party=view.party??[], allies=el('fieldset');allies.append(el('legend','参战队伍'));
   for(const a of party){
     if(!partySel.has(a.id))partySel.set(a.id,true);
     allies.append(grid(check(nameOf(a)+' · HP '+(a.hp??'—')+'/'+(a.maxHp??'—')+' · AC '+(a.ac??'—'),partySel.get(a.id),value=>{partySel.set(a.id,value);render();}),partySel.get(a.id)?field(nameOf(a)+' · 初始位置（尺）',partyPositions.get(a.id)??a.position??0,val=>partyPositions.set(a.id,val),{type:'number',min:-10000,max:10000}):null));
   }
   if(!party.length)allies.append(note('尚无可用队伍：须从有效楼层加载已建好的角色。'));
   const list=el('div',null,'bg3c-grid');
   enemies.forEach((e,i)=>{
     const b=el('fieldset');b.append(el('legend','敌人 '+(i+1)));
     const f=(key,label,opts)=>field(label,e[key],x=>{e[key]=x;},opts);
     const number=(key,label,min,max,step=1)=>f(key,label,{type:'number',min,max,step});
     b.append(grid(f('name','名称',{maxLength:60}),number('count','数量',1,12),number('hp','最大生命',1,5000),number('currentHp','当前生命（留空为满血）',1,5000),number('ac','护甲等级',1,35),number('initiative','先攻修正',-20,50),number('position','初始位置（尺）',-10000,10000),number('speed','移动速度（尺）',0,300),number('attackBonus','攻击修正',-20,50),f('dice','武器伤害骰',{placeholder:'例如 1d6+2',maxLength:22}),select('伤害类型',options(DAMAGE),e.damageType,x=>e.damageType=x),number('range','攻击射程（尺）',5,1200)));
     if(e.requireAttackReview&&!e.dice)b.append(note('原遭遇只记生命、护甲和先攻结果。开战前请填写这名敌人的攻击加值、伤害骰。'));
     if(e.notes)b.append(note(e.notes));
     b.append(btn('移除此敌人',()=>{enemies.splice(i,1);render();},{off:enemies.length<2,rerender:false}));list.append(b);
   });
   const add=row(btn('添加敌人',()=>{enemies.push(emptyEnemy());render();},{off:enemies.length>=24,rerender:false}),view.encounter?btn('重新载入已有遭遇',()=>{newSetup(view);render();},{rerender:false}):null);
   const submit=btn('确认参战并掷先攻',async()=>{
     const actors=party.filter(a=>partySel.get(a.id)).map(a=>({...a,position:numeric(partyPositions.get(a.id)??a.position??0,'队伍初始位置',-10000,10000)}));if(!actors.length)throw Error('至少选择一位参战角色。');
     const payload=[];for(const [index,e] of enemies.entries()){
       const name=e.name.trim();if(!name)throw Error('请输入第 '+(index+1)+' 组敌人的名称。');
       const maxHp=numeric(e.hp,'最大生命',1,5000),hp=e.currentHp===''?maxHp:numeric(e.currentHp,'当前生命',1,maxHp),ac=numeric(e.ac,'护甲等级',1,35),count=numeric(e.count,'敌人数量',1,12);
       const dice=e.dice.trim();if(!/^\d{1,2}d\d{1,3}(?:[+-]\d{1,3})?$/i.test(dice))throw Error('武器伤害请写成 1d6+2 的格式。');
       const attack={...(e.attack??{}),bonus:numeric(e.attackBonus,'攻击修正',-20,50),dice,damageType:e.damageType,range:numeric(e.range,'射程',5,1200)};
       const common={...e,name,side:'enemy',hp,maxHp,ac,initiative:numeric(e.initiative,'先攻',-20,50),position:numeric(e.position,'初始位置',-10000,10000),speed:numeric(e.speed,'移动速度',0,300),attack};
       for(let index=0;index<count;index++)payload.push({...common,id:count===1&&e.id?String(e.id):'enemy-'+id(),name:count>1?name+' '+(index+1):name,count:1});
     }
     if(payload.length>24)throw Error('候选版一次最多支持 24 位敌人。');
     await host.start({actors,partyIds:actors.map(a=>a.id),partyPositions:Object.fromEntries(actors.map(a=>[a.id,a.position])),enemies:payload,environment:environment.trim(),mode:p.mode,narration:p.narration,reward:{xp:numeric(rewardXP,'经验奖励',0,100000),gold:numeric(rewardGold,'金币奖励',0,100000)}});
   },{primary:true,off:!party.length||!host.start||Boolean(view.readOnly)});
   return section('确认遭遇',note('沿用当前队伍面板。编辑敌人和环境后再开战；位置以尺计。'),allies,list,add,field('环境与障碍（选填）',environment,x=>environment=x,{type:'textarea',maxLength:600}),grid(field('胜利经验奖励',rewardXP,x=>rewardXP=x,{type:'number',min:0,max:100000}),field('胜利金币奖励',rewardGold,x=>rewardGold=x,{type:'number',min:0,max:100000})),row(submit));
 }
 function statusOf(a){
   const conditions=Array.isArray(a.effects)?a.effects:Object.values(a.conditions??{});
   return [a.status==='dead'?'死亡':a.status==='retreated'?'已撤退':a.status==='stable'?'稳定':a.status==='down'?'倒地':null,
     a.concentrating?'维持专注':null,
     ...conditions.map(v=>typeof v==='string'?v:({restrained:'束缚',prone:'倒地',poisoned:'中毒',stunned:'震慑',frightened:'恐慌',dodge:'闪避',disengage:'撤离',bless:'祝福',shield:'护盾'})[v.kind]??nameOf(v))].filter(Boolean).join(' · ')||'正常';
 }
 function stats(s,a,now){
   const item=el('div',null,'bg3c-card');if(a.id===now?.id)item.setAttribute('aria-current','true');
   const current=Number.isFinite(a.hp)?a.hp:0,max=Number.isFinite(a.maxHp)?Math.max(1,a.maxHp):1;
   const meter=el('progress');meter.max=max;meter.value=current;meter.setAttribute('aria-label',nameOf(a)+' 生命值');
   item.append(el('strong',nameOf(a)),el('div',a.side==='enemy'?'敌方':'我方',a.side==='enemy'?'bg3c-foe':'bg3c-friend'),
     el('div','HP '+current+'/'+max+(a.tempHp?' ＋'+a.tempHp+' 临时生命':'')),meter,
     el('div','AC '+(root.BG3Combat?.effectiveAC?.(a)??a.ac??'—')+' · 先攻 '+(s.initiative?.[a.id]??a.initiative??'—')),
     note(statusOf(a)+(now&&a.id!==now.id&&Number.isFinite(a.position)&&Number.isFinite(now.position)?' · '+Math.abs(a.position-now.position)+'尺':''))
   );return item;
 }
 function passives(a){const p=[];if(a.skills?.includes('sneak_attack'))p.push('偷袭随合乎条件的命中生效');if(a.skills?.includes('shield'))p.push('护盾术在满足条件的命中前询问');if(a.skills?.includes('divine_smite'))p.push('至圣斩在符合条件的命中后询问');return p.join(' · ');}
 function eState(a,s) {
   const e=a?.economy??s?.economy??{};
   const describe=(key,alias)=>e[key]!==undefined?e[key]? '可用':'已用':e[alias]!==undefined?e[alias]?'已用':'可用':'—';
   return ['动作 '+describe('action','actionUsed'),'附赠 '+describe('bonus','bonusUsed'),'反应 '+describe('reaction','reactionUsed'),'剩余移动 '+(e.move??e.movement??a?.movementRemaining??'—')+'尺'];
 }
 function resourceName(key){
   const m=/^(?:slot[:.-]?|spellslot[:.-]?)(\d)$/i.exec(key);
   if(m)return '环位 '+m[1]+'环';
   return ({leadership:'领导骰',intercept:'拦截',healing_potion:'治疗药水'})[key]??key;
 }
 function spendable(a){return Object.entries(a?.resources??{}).map(([key,value])=>resourceName(key)+' '+(typeof value==='number'?value:value?.remaining??value?.current??'—'));}
 function legalTarget(c){return (c?.targets??[]).map(x=>typeof x==='string'?x:x?.id).filter(Boolean);}
 function control(view,s,engine,a){
   const absolute=Boolean(view.readOnly||s.status!=='active'||s.pending);
   const legal=engine.legal(s)??[];
   const choices=legal.filter(x=>!['movement','turn','ruling'].includes(x.kind));
   const skill=choices.find(x=>x.id===selected);
   const usable=legalTarget(skill);chosen=new Set([...chosen].filter(i=>usable.includes(i)));
   const actionSelect=select('技能与行动',[['','选择能力'],...choices.map(v=>[v.id,(KIND[v.kind]?'〔'+KIND[v.kind]+'〕 ':'')+(v.label??v.name??v.id)+(v.reason?' · '+v.reason:'')])],selected,x=>{selected=x;chosen=new Set();choice={};render();},absolute);
   const targetList=el('fieldset');targetList.append(el('legend','确认目标'));
   const max=skill?.maxTargets??(usable.length?1:0),min=skill?.minTargets??(usable.length?1:0);
   for(const targetId of usable){
     const t=actorList(s).find(b=>b.id===targetId);
     const d=Number.isFinite(t?.position)&&Number.isFinite(a?.position)?' · '+Math.abs(t.position-a.position)+'尺':'';
     targetList.append(check(actorName(s,targetId)+d,chosen.has(targetId),val=>{if(val){if(max===1)chosen.clear();if(chosen.size<max)chosen.add(targetId);}else chosen.delete(targetId);render();}));
   }
   const variants=Array.isArray(skill?.variants)?skill.variants:[];
   const variation=variants.length?select('可选手段',[['','默认'],...variants.map(v=>typeof v==='string'?[v,v]:[v.id??v.value,v.label??v.name??v.id])],choice.variant??'',x=>{choice.variant=x;render();},absolute):null;
   const follower=actorList(s).find(x=>x.id===[...chosen][0]);
   const isArea=skill?.id==='fireball';
   const commands=skill?.id==='command_strike'&&follower?actorList(s).filter(x=>x.side!==follower.side&&!['dead','retreated'].includes(x.status)&&Math.abs(x.position-follower.position)<=follower.attack?.range):[];
   const commandTarget=skill?.id==='command_strike'?select('指挥该盟友攻击的敌人',[['','选择敌人'],...commands.map(x=>[x.id,nameOf(x)])],choice.command??'',x=>{choice.command=x;render();},absolute):null;
   function areaView() {
     const coord=isArea&&choice.center!==undefined&&String(choice.center).trim()!==''?Number(choice.center):null;
     const center=coord??follower?.position;
     const valid=isArea&&coord!==null&&Number.isInteger(coord)&&Math.abs(coord-a.position)<=150&&Math.abs(coord)<=10000;
     const within=Number.isInteger(center)?actorList(s).filter(x=>!['dead','retreated'].includes(x.status)&&Math.abs(x.position-center)<=20):[];
     return {coord,center,valid,within};
   }
   function blocked() {
     const area=areaView();
     return absolute||!skill||Boolean(skill.reason)||(!area.valid&&chosen.size<min)||chosen.size>max||
       (isArea&&area.coord!==null&&(!area.valid||!area.within.length))||
       (skill.id==='command_strike'&&!commands.some(x=>x.id===choice.command));
   }
   function areaText(){const {coord,center,valid,within}=areaView();
     if(coord!==null&&!valid)return '请输入距行动者 150 尺以内的整数位置。';
     if(!Number.isInteger(center))return '可点选单位作为区域中心，也可输入位置；不要误伤盟友。';
     return within.length?'20尺半径内的敌我均会受影响：'+within.map(nameOf).join('、'):'区域内没有目标。';
   }
   const area=isArea?note(areaText()):null;
   const start=btn('确认行动',()=>{
      const position=areaView().coord;
      return dispatch({type:'skill',actor:a.id,skill:selected,targets:position==null?[...chosen]:[],...(position==null?{}:{position}),...(choice.command?{choice:choice.command}:{})});
   },{primary:true,off:blocked()});
   const areaInput=isArea?field('或指定区域中心（尺）',choice.center??'',x=>{choice.center=x;start.disabled=Boolean(blocked()||busy||hostBusy);area.textContent=areaText();},{type:'number',min:-10000,max:10000}):null;
   const pos=field('目标位置（尺）',moveTo??a.position??0,x=>moveTo=x,{type:'number',min:-10000,max:10000,step:1});
   const currentNote=note('当前位置 '+(a.position??0)+'尺；位移与射程在本地校验。');
   return section('行动 · '+nameOf(a),note(eState(a,s).join(' · ')),passives(a)?note(passives(a)):null,spendable(a).length?note('资源：'+spendable(a).join(' / ')):null,
     actionSelect,variation,skill?.reason?note(skill.reason):null,skill&&!skill.reason&&usable.length>0?targetList:null,commandTarget,areaInput,area,row(start),
     currentNote,grid(pos),row(btn('移动',()=>dispatch({type:'move',position:numeric(moveTo??a.position??0,'目标位置',-10000,10000)}),{off:absolute||Boolean(legal.find(x=>x.id==='move')?.reason),title:legal.find(x=>x.id==='move')?.reason}),btn('结束回合',()=>dispatch({type:'end'}),{off:absolute})));
 }
 function reaction(view,s){
   const r=s.pending;if(!r)return null;
   const choices=Array.isArray(r.choices)?r.choices:Array.isArray(r.options)?r.options:[];
   return section('待决定 · '+(r.label??(r.kind==='shield'?'护盾术':'追加至圣斩')),note(r.detail??r.description??(((r.actorId??r.actor)?actorName(s,r.actorId??r.actor)+'：':'')+'可确认或略过。略过不消耗资源。')),
   row(...choices.map(c=>btn(typeof c==='string'?c:c.label??c.name??c.id,()=>dispatch({type:'react',choice:typeof c==='string'?c:c.id??c.value}),{primary:true,off:view.readOnly||Boolean(c?.reason),title:c?.reason})),
     ...(choices.length?[]:[btn(r.kind==='shield'?'施放护盾术':'追加至圣斩',()=>dispatch({type:'react',actor:r.actor,choice:true}),{primary:true,off:view.readOnly})]),
     btn('略过',()=>dispatch({type:'pass'}),{off:view.readOnly})));
 }
 function freeAction(view,s,engine,a){
   const supplied=(view.unported??[]).filter(x=>!x.actorId||x.actorId===a.id);
   const unported=[...supplied,...(engine.legal(s)??[]).filter(x=>x.kind==='ruling'&&x.id!=='ruling'&&!supplied.some(u=>u.id===x.id)).map(x=>({id:x.id,name:x.label,description:x.note}))];
   const detail=unported.find(x=>x.id===featureId);
   const limited=Boolean(view.readOnly||s.pending||s.status!=='active');
   const input=field('描述行动',freeText,x=>freeText=x,{type:'textarea',maxLength:400,placeholder:'例如：射断悬挂吊灯的绳索。'});
   const menu=unported.length?select('尚未本地化的能力',[['','选择并查阅规则'],...unported.map(x=>[x.id,nameOf(x)])],featureId,x=>{featureId=x;render();},limited):null;
   const proposal=()=>({label:freeText.trim()||nameOf(detail??{name:'自由行动'}),cost:'action',resource:'',ability:'dex',dc:12,kind:'none',dice:'',damageType:'bludgeoning',effect:'restrained',targetId:chosen.size===1?[...chosen][0]:'',duration:1,distance:5,direction:'away',extra:null});
   async function useMatch(){
     const known=engine.match?.(freeText);
     if(!known)return false;
     if(known.type==='skill'){
       if(!(engine.legal(s)??[]).some(row=>row.id===known.skill))throw Error('当前行动者尚未取得该能力。');
       selected=known.skill;chosen=new Set();choice={};ruling=null;
     }else await dispatch({...known,actor:a.id});
     return true;
   }
   const open=btn('本地匹配 / 手动裁定',async()=>{
     if(!freeText.trim()&&!detail)throw Error('先描述行动，或从上方选择一项未适配能力。');
     if(!await useMatch())ruling=proposal();
   },{off:limited});
   const suggest=typeof host.suggest==='function'?btn('请求现有 AI 提出裁定',async()=>{
     if(!freeText.trim()&&!detail)throw new Error('请先描述行动。');
     if(await useMatch())return;
     const result=await host.suggest({text:freeText.trim()||'尝试使用「'+nameOf(detail)+'」',actorId:a.id,targets:[...chosen],abilityId:featureId});
     if(!result)return;
     const wrapped=result.ruling??result;
     const normalized=engine.normalizeRuling(wrapped);
     const e=normalized.effects[0]??{kind:'none'};
     ruling={...proposal(),...normalized,ability:normalized.check?.ability??'',dc:normalized.check?.dc??12,
       targetId:result.targets?.[0]??result.targetId??proposal().targetId,
       kind:['damage','heal','tempHp','effect','move','stabilize'].includes(e.kind)?e.kind:'none',
       dice:e.dice??'',damageType:e.damageType??'bludgeoning',duration:e.duration??1,effect:e.effect??'restrained',distance:e.distance??5,direction:e.direction??'away',
       explanation:typeof result.note==='string'?result.note.slice(0,320):'',
       extra:normalized.effects.length>1||(result.targets?.length??0)>1||e.kind==='summon'||e.save||normalized.check?.mod||normalized.check?.advantage?JSON.stringify({targets:result.targets??(result.targetId?[result.targetId]:[]),ruling:normalized},null,2):null
     };
   },{off:limited}):null;
   const body=el('details');body.open=detailsOpen;body.ontoggle=()=>{detailsOpen=body.open;};body.append(el('summary','自由行动与未适配能力'));
   body.append(menu||note('指定目标，或描述特殊环境互动。'));
   if(detail)body.append(note(detail.description??detail.detail??'请按该能力在角色档案中的规则裁定。'));
   body.append(input,row(open,suggest));
   if(ruling){
     const r=ruling;
     const fieldR=(key,label,opts)=>field(label,r[key],val=>r[key]=val,opts);
     const picks=[['','选择目标'],...actorList(s).filter(x=>!['dead','retreated'].includes(x.status)).map(x=>[x.id,nameOf(x)+' · '+x.id])];
     const costs=[['action','动作'],['bonus','附赠动作'],['reaction','反应'],['','不占动作']];
     const fields=grid(
       fieldR('label','行动名称',{maxLength:160}),select('行动成本',costs,r.cost??'',v=>r.cost=v,limited),
       select('消耗已有资源',[['','无'],...Object.keys(a.resources??{}).map(k=>[k,resourceName(k)])],r.resource??'',v=>r.resource=v,limited),
       select('检定属性',[['','不掷检定'],...options(ABILITY)],r.ability,v=>r.ability=v,limited),
       fieldR('dc','难度 DC',{type:'number',min:1,max:40}),
       select('效果',[['damage','伤害'],['heal','治疗'],['tempHp','临时生命'],['effect','状态'],['move','位移'],['stabilize','稳定倒地者'],['none','无附加效果']],r.kind,x=>{r.kind=x;render();},limited),
       select('目标',picks,r.targetId,x=>r.targetId=x,limited),
       ['damage','heal','tempHp'].includes(r.kind)?fieldR('dice','效果骰',{placeholder:'2d6+1',maxLength:22}):null,
       r.kind==='damage'?select('伤害类型',options(DAMAGE),r.damageType,v=>r.damageType=v,limited):null,
       r.kind==='effect'?select('状态',[['restrained','束缚'],['prone','倒地'],['poisoned','中毒'],['stunned','震慑'],['frightened','恐慌']],r.effect,v=>r.effect=v,limited):null,
       r.kind==='effect'?fieldR('duration','持续回合',{type:'number',min:1,max:10}):null,
       r.kind==='move'?fieldR('distance','位移距离（尺）',{type:'number',min:1,max:120}):null,
       r.kind==='move'?select('位移方向',[['away','远离行动者'],['toward','接近行动者']],r.direction,v=>r.direction=v,limited):null
     );
     body.append(section('确认裁定',
       note('此处只填写检定与效果；真实骰点和数值由引擎计算。'),r.explanation?note('裁定建议：'+r.explanation):null,
       r.extra!==null?fieldR('extra','复合裁定 JSON（可查看、调整，仍经本地规则校验）',{type:'textarea',maxLength:8000}):fields,
       row(btn('确认并由本地掷骰',async()=>{
         let targets,rules;
         if(r.extra!==null){
           let data;
           try{data=JSON.parse(r.extra);}catch{throw Error('复合裁定不是有效 JSON。');}
           rules=engine.normalizeRuling(data?.ruling);targets=data?.targets;
           if(!Array.isArray(targets)||!targets.every(t=>typeof t==='string'))throw Error('目标必须为角色 ID 列表。');
         }else{
           const effect={kind:r.kind};const effects=[];
           if(r.kind!=='none'){
             if(!r.targetId)throw Error('请选择效果目标。');
             if(['damage','heal','tempHp'].includes(r.kind)){effect.dice=String(r.dice).trim();if(!effect.dice)throw Error('请输入效果骰或固定值。');}
             if(r.kind==='damage')effect.damageType=r.damageType;
             if(r.kind==='move'){effect.distance=numeric(r.distance,'位移',1,120);effect.direction=r.direction;}
             if(r.kind==='effect'){effect.effect=r.effect;effect.duration=numeric(r.duration,'持续回合',1,10);}
             effects.push(effect);
           }
           targets=r.targetId?[r.targetId]:[];
           rules=engine.normalizeRuling({label:r.label,cost:r.cost||null,resource:r.resource||null,check:r.ability?{ability:r.ability,dc:numeric(r.dc,'检定难度',1,40)}:null,effects});
         }
         await dispatch({type:'ruling',actor:a.id,targets,ruling:rules});ruling=null;freeText='';
       },{primary:true,off:limited}),btn('取消',()=>{ruling=null;render();},{rerender:false}))));
   }
   return body;
 }
 function logText(item){
   if(typeof item==='string')return item;
   const base=item?.text||item?.summary||item?.message||item?.label||'状态更新';
   const dice=(item?.rolls??[]).map(r=>(r.label??'掷骰')+' '+r.dice+' ['+(r.rolls??[]).join(',')+']'+(r.mod?' 修正 '+(r.mod>0?'+':'')+r.mod:'')+(r.bless?' 祝福 +'+r.bless:'')+'＝'+r.total);
   return '第'+(item?.round??'—')+'轮 · '+base+(dice.length?' ｜ '+dice.join('；'):'');
 }
 function renderBattle(view,s,engine){
   const all=actorList(s),active=engine.current(s);
   const marker=(s.id??'')+'/'+(s.seqTurn??'')+'/'+(active?.id??'');
   if(marker!==lastTurn){lastTurn=marker;selected='';chosen=new Set();choice={};ruling=null;moveTo=null;}
   const order=(s.order??all.map(a=>a.id)).map(x=>typeof x==='string'?all.find(a=>a.id===x):x).filter(Boolean);
   const summary=section('第 '+s.round+' 轮 · '+(s.status==='active'?(s.paused?'已暂停':MODE[s.mode]??'本地战斗'):OUTCOME[s.outcome]??'已结束'),
     active&&s.status==='active'?el('p','当前行动者：'+nameOf(active)):null,
     (s.environment??view.environment)?note('环境：'+(s.environment??view.environment)):null,
     note(order.map(a=>(active?.id===a.id?'▶ ':'')+nameOf(a)).join(' → ')),
     grid(...order.map(a=>stats(s,a,active))));
   const log=el('details');log.open=logOpen;log.ontoggle=()=>{logOpen=log.open;};
   const list=el('ol',null,'bg3c-log');list.setAttribute('aria-label','战斗日志');
   for(const line of (s.log??[]).slice(-50))list.append(el('li',logText(line)));
   log.append(el('summary','战斗日志 · 最近 '+Math.min(50,s.log?.length??0)+' 条'),list);
   const act=s.status==='active', locked=Boolean(view.readOnly);
   const switches=row(
     act&&s.mode==='auto'?btn(s.paused?'继续自动战斗':'暂停自动战斗',()=>dispatch({type:s.paused?'resume':'pause'}),{off:locked}):null,
     act&&s.mode==='auto'?btn('玩家接管',()=>host.takeover?host.takeover():dispatch({type:'takeover'}),{primary:true,off:locked}):null,
     act?btn('撤退',()=>dispatch({type:'finish',outcome:'retreat'}),{off:locked||Boolean(s.pending)}):null,
     act?btn('中断本地战斗',()=>dispatch({type:'finish',outcome:'interrupt'}),{off:locked||Boolean(s.pending)}):null,
     act?btn('谈判停战',()=>dispatch({type:'finish',outcome:'truce'}),{off:locked||Boolean(s.pending)}):null,
     view.pendingReport&&host.handoff?btn('提交待演绎战报',()=>host.handoff(),{primary:!act,off:locked||Boolean(s.pending),title:s.pending?'请先处理待定反应。':''}):null,
     !act&&view.pendingReport&&host.skipHandoff?btn('跳过本场续写',()=>host.skipHandoff(),{off:locked}):null,
     !act&&!view.pendingReport&&host.reset?btn('返回遭遇设置',()=>{enemies=null;return host.reset();},{off:locked}):null
   );
   const manual=act&&(s.mode==='manual'||s.paused);
   const actionable=manual&&active&&(active.side!=='enemy'||view.allowEnemyControl);
   return [summary,switches,reaction(view,s),actionable?control(view,s,engine,active):null,
     manual&&active?.side==='enemy'&&!view.allowEnemyControl?note('敌方按同一行动规则托管。'):null,
     actionable?freeAction(view,s,engine,active):null,log];
 }
 let lastExternalKey='';
 function render(){ 
   if(dead)return;
   const view=host.getView()??{},s=view.snapshot,engine=root.BG3Combat;
   hostBusy=Boolean(view.busy);
   displayedSeq=s?.seq;
   lastExternalKey=viewSignature(view);
   if(s?.id!==lastBattle){if(lastBattle&&s?.id)enemies=null;lastBattle=s?.id;}
   panel.replaceChildren(el('h3','遭遇 · 战斗模式'));
   if(view.readOnly)panel.append(note(typeof view.readOnly==='string'?view.readOnly:'历史楼层只读。'));
   if(error){const message=el('p',error,'bg3c-error');message.setAttribute('role','alert');panel.append(message);}
   if(busy||hostBusy)panel.append(note('正在处理…'));
   if(view.notice)panel.append(note(view.notice));
   if(view.unavailable)panel.append(note(view.unavailable));
   if(!engine){panel.append(note('本地战斗组件尚未加载；仍可使用原叙事模式。'));return;}
   panel.append(preferenceFields(view,Boolean(s)));
   if(!s){panel.append(createEncounter(view));return;}
   panel.append(...renderBattle(view,s,engine).filter(Boolean));
 }
 render();
 function viewSignature(view) {
   const s=view.snapshot;
   return JSON.stringify([s?.id,s?.seq,s?.status,s?.paused,s?.mode,s?.narration,view.readOnly,view.busy,view.notice,view.unavailable,view.pendingReport,view.preferences, 
     (view.party??[]).map(a=>[a.id,a.hp,a.ac]),view.encounter?.id,view.encounter?.enemies?.length??view.encounter?.length,
     (view.unported??[]).map(a=>[a.actorId,a.id])]);
 }
 return {render(force=false){if(force||lastExternalKey!==viewSignature(host.getView()??{}))render();},destroy(){dead=true;panel.remove();}};
}
root.BG3CombatUI=Object.freeze({mount});
})(typeof globalThis!=='undefined'?globalThis:window);

;
const gearRcTemplates=Object.freeze([{"id":"tw_meat_hookshot","name":"肉勾镰铳","rarity":"uncommon","enhancement":0,"forms":{"A":{"label":"镰刀","part":"近战武器","family":"镰刀","category":"军用武器","dice":"1d8","twoHanded":true,"kind":"挥砍","stat":"力量","light":false},"B":{"label":"雷筒","part":"远程武器","family":"火器","category":"火器","dice":"1d10","twoHanded":false,"kind":"穿刺","stat":"敏捷"}},"manual":"本卡适配；同调后由 DM 裁定。每短休一次，可对 30 尺内可见锚点或生物发射钩爪。锚点稳固时主持按地形确定拉近；敌对目标作力量豁免（DC 8＋熟练＋敏捷），失败最多拉近 10 尺。大型以上目标不得被拉动。","requiresAttunement":true,"source":"Steinhardt’s 5.5E（G15；未注明数值为本卡适配）"},{"id":"tw_dream_exec","name":"幻梦处刑者","rarity":"rare","enhancement":1,"forms":{"A":{"label":"巨剑提灯","part":"近战武器","family":"巨剑","category":"军用武器","dice":"2d6","twoHanded":true,"kind":"挥砍","stat":"力量","light":false},"B":{"label":"镰刀","part":"近战武器","family":"镰刀","category":"军用武器","dice":"1d8","twoHanded":true,"kind":"挥砍","stat":"力量","light":false}},"manual":"本卡适配；同调后由 DM 裁定。巨剑提灯照亮 15 尺并在其外再发出 15 尺微光；可于自己回合主动遮住或打开。","requiresAttunement":true,"source":"Steinhardt’s 5.5E（G15；未注明数值为本卡适配）"},{"id":"tw_ravenous_gazer","name":"饥渴凝视者","rarity":"rare","enhancement":1,"forms":{"A":{"label":"戟","part":"近战武器","family":"戟","category":"军用武器","dice":"1d10","twoHanded":true,"kind":"挥砍","stat":"力量","light":false},"B":{"label":"法器","part":"近战武器"}},"manual":"本卡适配；同调后由 DM 裁定。法器形态时可在自己回合付 1d4 暗蚀伤害（不可减免且不得使自己低于 1 HP），使下一次法术攻击 +2 或下一次法术 DC +1（二选一，持续至回合结束）；持法器且同调可请主持结算 30 尺真视。","requiresAttunement":true,"source":"Steinhardt’s 5.5E（G15；未注明数值为本卡适配）"},{"id":"tw_unstable_crumbler","name":"无常爆碎","rarity":"rare","enhancement":0,"forms":{"A":{"label":"火炮","part":"远程武器","family":"火器","category":"火器","dice":"1d12","twoHanded":true,"kind":"穿刺","stat":"敏捷"},"B":{"label":"巨锤","part":"近战武器","family":"巨锤","category":"军用武器","dice":"2d6","twoHanded":true,"kind":"钝击","stat":"力量","light":false}},"manual":"本卡适配；同调后由 DM 裁定。每长休一次，火炮可喷射使持有者跃向 30 尺内可抵达地点；火炮形态掷出 18–20 命中可暴击，在驻留目标周围 5 尺溅射 1d6 火焰，敏捷豁免成功伤害减半（DC 8＋熟练＋敏捷）；同一攻击只加一次。","requiresAttunement":true,"source":"Steinhardt’s 5.5E（G15；未注明数值为本卡适配）"},{"id":"tw_galvanized_claw","name":"雷缠利爪","rarity":"very_rare","enhancement":0,"forms":{"A":{"label":"护手","part":"手套"},"B":{"label":"雷电利爪","part":"近战武器","family":"短剑","category":"军用武器","dice":"1d8","twoHanded":false,"kind":"闪电","stat":"灵巧","light":true}},"manual":"本卡适配；同调后由 DM 裁定。利爪的闪电伤害是魔法；不同调时用 1d8 挥砍。护手形态没有额外武器攻击。","requiresAttunement":true,"source":"Steinhardt’s 5.5E（G15；未注明数值为本卡适配）"},{"id":"tw_orphans_cradle","name":"孤儿摇篮","rarity":"very_rare","enhancement":1,"forms":{"A":{"label":"触及钉头锤","part":"近战武器","family":"钉头锤","category":"军用武器","dice":"1d6","twoHanded":false,"kind":"钝击","stat":"力量","light":false},"B":{"label":"瘴焰钉头锤","part":"近战武器","family":"钉头锤","category":"军用武器","dice":"1d6","twoHanded":false,"kind":"钝击","stat":"力量","light":false}},"manual":"本卡适配；同调后由 DM 裁定。形态甲触及 10 尺；形态乙每短休一次命中后可选瘴气或烈焰，目标额外承受 1d6 毒素或火焰。","requiresAttunement":true,"source":"Steinhardt’s 5.5E（G15；未注明数值为本卡适配）"},{"id":"tw_revelations","name":"启示录","rarity":"very_rare","enhancement":1,"forms":{"A":{"label":"锯肉刀","part":"近战武器","family":"弯刀","category":"军用武器","dice":"1d6","twoHanded":false,"kind":"挥砍","stat":"灵巧","light":true},"B":{"label":"鞭","part":"近战武器","family":"鞭","category":"军用武器","dice":"1d4","twoHanded":false,"kind":"挥砍","stat":"灵巧","light":false}},"manual":"本卡适配；同调后由 DM 裁定。鞭触及 10 尺。每长休一次，命中后令目标做感知豁免（DC 8＋熟练＋敏捷），失败目盲直到其下回合结束；盲视等特性依现场处理。","requiresAttunement":true,"source":"Steinhardt’s 5.5E（G15；未注明数值为本卡适配）"},{"id":"tw_shard_moonlight","name":"月光断片","rarity":"artifact","enhancement":3,"forms":{"A":{"label":"长剑","part":"近战武器","family":"长剑","category":"军用武器","dice":"1d8","twoHanded":false,"kind":"挥砍","stat":"力量","light":false},"B":{"label":"巨剑","part":"近战武器","family":"巨剑","category":"军用武器","dice":"2d6","twoHanded":true,"kind":"挥砍","stat":"力量","light":false}},"manual":"本卡适配；同调后由 DM 裁定。每长休一次，巨剑形态可用动作挥出 30 尺直线月光，生物敏捷豁免（DC 8＋熟练＋力量）失败 3d8 光耀、成功减半；长剑形态可改用反应减免自身所受一次力场伤害 2d8。两项共享一次。","requiresAttunement":true,"source":"Steinhardt’s 5.5E（G15；未注明数值为本卡适配）"},{"id":"bn_command","name":"统御战旗","rarity":"uncommon","action":{"id":"bn_command","name":"统御令","max":1,"recovery":"长休","description":"附赠动作，选择 30 尺内一名能看见或听见你的盟友；其可用反应移动至多半速，不引发借机攻击。每长休一次。","mode":"裁定"},"requiresAttunement":true,"source":"Warlord Player Pack（G15；效果为本卡适配）"},{"id":"bn_dauntless","name":"无畏军旗","rarity":"uncommon","action":{"id":"bn_dauntless","name":"不退","max":1,"recovery":"长休","description":"反应，当 30 尺内一名能看见你的盟友进行对抗恐慌的豁免时允许其重掷一次，必须用新结果。每长休一次。","mode":"裁定"},"requiresAttunement":true,"source":"Warlord Player Pack（G15；效果为本卡适配）"},{"id":"bn_life","name":"生命战旗","rarity":"rare","action":{"id":"bn_life","name":"生息","max":1,"recovery":"长休","description":"附赠动作，恢复自身 8 HP，每长休一次；仅处理有伤且未倒地的持有者。","mode":"治疗","amount":8},"requiresAttunement":true,"source":"Warlord Player Pack（G15；效果为本卡适配）"},{"id":"bn_everlasting","name":"不朽战旗","rarity":"very_rare","action":{"id":"bn_everlasting","name":"不朽鼓舞","max":1,"recovery":"长休","description":"动作，选择 30 尺内至多三名能看见战旗的友方，每人获得 8 临时 HP，不与其他临时 HP 叠加。每长休一次。","mode":"裁定"},"requiresAttunement":true,"source":"Warlord Player Pack（G15；效果为本卡适配）"}]);

function gearRcTemplate(row){
 return gearRcTemplates.find(x=>x.id===row?.目录ID);
}

const gear13Core=(()=>{
// Canonical 1.3 equipment projection and pure transactions. No host IO.
const BATTLE_SLOTS=Object.freeze(['头部','披风','护甲','手套','靴子','项链','戒指1','戒指2','近战主手','近战副手','远程主手','远程副手','腰带','特殊饰品1','特殊饰品2']);
const APPEARANCE_SLOTS=Object.freeze(['营地服装','营地鞋','内衣']);
const SLOTS=Object.freeze([...BATTLE_SLOTS,...APPEARANCE_SLOTS]);
const groups={
  戒指:['戒指1','戒指2'], 特殊饰品:['特殊饰品1','特殊饰品2'],
  近战武器:['近战主手','近战副手'], 远程武器:['远程主手','远程副手']
};
const aliases={主手:'近战主手',副手:'近战副手',远程:'远程主手'};
const legacyAcc=new Set(['饰品','饰品2','饰品3']);
const twoIds=new Set(['wp_greatsword','wp_greataxe','wp_runeblade','wp_maul','wp_halberd','wp_twin_daggers','wp_warglaives','wp_shortsword_pair','wp_frost_handaxe','wp_everburn_blade','wp_longbow','wp_shortbow','wp_heavy_crossbow','wp_shadow_longbow_plus1','wp_hand_crossbows','wp_flintlock_pair']);
const originalOffhand=new Set(['wp_lute','wp_psionic_focus','wp_arcane_orb_focus','wp_scimitar']);
const own=(o,k)=>Object.hasOwn(o,k);
const rowsOf=catalog=> Array.isArray(catalog)?catalog:catalog?.adventureEquipment??catalog?.weaponsAndArmor??[];
const specialPart={tr_ring_tymoras_coin:'特殊饰品',tr_bag_handy_pouch:'腰带'};
const safeCount=n=>Number.isSafeInteger(n)&&n>0?n:0;
const activeModes=new Set(['近战','远程']);
const EVERBURN={id:'wp_everburn_blade',name:'永燃之刃',slot:'武器',tags:['近战']};
const keys=(row)=>String(row?.名称??'');
const slotGroup=p=> p==='戒指1'||p==='戒指2'?'戒指':p==='特殊饰品1'||p==='特殊饰品2'?'特殊饰品':
  p==='近战主手'||p==='近战副手'?'近战武器':p==='远程主手'||p==='远程副手'?'远程武器':p;
const validPart=p=>SLOTS.includes(p)||own(groups,p);

function anatomicalPart(row, item) {
  if (item?.id && own(specialPart,item.id)) return specialPart[item.id];
  if (item?.id?.startsWith('tr_amulet_')) return '项链';
  if (item?.id?.startsWith('tr_ring_')) return '戒指';
  const name=keys(row);
  const exact = [
    ['营地服装',/(?:营地服装|营地衣服|camp clothes)$/i],
    ['营地鞋',/(?:营地鞋|营地便鞋|camp shoes)$/i],
    ['内衣',/(?:内衣|underwear)$/i],
    ['头部',/(?:头盔|兜帽|头环|头巾|头饰|帽子|冠冕|单片镜|helm(?:et)?|circlet)$/i],
    ['披风',/(?:披风|斗篷|大氅|cloak|cape)$/i],
    ['手套',/(?:手套|护腕|护手|gauntlets?|gloves?|bracers?)$/i],
    ['靴子',/(?:靴|靴子|鞋|战靴|boots?)$/i],
    ['项链',/(?:项链|吊坠|挂坠|necklace|pendant|amulet)$/i],
    ['戒指',/(?:戒指|指环|银戒|金戒|ring)$/i],
    ['腰带',/(?:腰带|束带|腰包|belt)$/i]
  ];
  return exact.find(([,pattern])=>pattern.test(name))?.[0] ??
    exact.find(([,pattern])=>(item?.tags??[]).some(tag=>pattern.test(tag)))?.[0];
}

function knownPart(row,item) {
  if (!item) return undefined;
  if (validPart(item.part)) return slotGroup(item.part);
  if (item.slot==='盾牌') return '近战副手';
  if (item.slot?.includes('护甲')) return '护甲';
  if (item.slot==='武器') return (item.tags??[]).some(t=>/远程|火器/.test(t))?'远程武器':'近战武器';
  if (item.slot==='饰品') return anatomicalPart(row,item)??'特殊饰品';
  return undefined;
}

function resolveItem(row,catalog) {
  if (!row) return undefined;
  const list=rowsOf(catalog);
  const item=(row.装备定义 && !row.目录ID ? undefined : ((row.目录ID&&list.find(r=>r.id===row.目录ID) || list.find(r=>r.name===row.名称))??(row.目录ID===EVERBURN.id||row.名称===EVERBURN.name?EVERBURN:undefined)));
  const type=row.装备类型;
  const explicit=validPart(row.装备部位)?slotGroup(row.装备部位):undefined;
  const shield=item?.slot==='盾牌'||type==='盾牌';
  const fixed=(explicit&&['A','B'].includes(row.装备形态)&&gearRcTemplate(row)?.forms?explicit:knownPart(row,item))??(shield?'近战副手':type==='护甲'?'护甲':undefined);
  const weaponPart=type==='远程武器'?'远程武器':['单手武器','双手武器'].includes(type)?'近战武器':undefined;
  const anatomical=type==='饰品'||explicit?anatomicalPart(row,item):undefined;
  const part=fixed??weaponPart??(!item&&row.装备定义?explicit:undefined)??anatomical??explicit;
  const tags=item?.tags??[];
  const ranged=part==='远程武器';
  const twoHanded=!!(type==='双手武器'||twoIds.has(item?.id)||item?.twoHanded||row.装备定义?.twoHanded||
    (ranged&&(/(?:长弓|短弓|重弩|轻弩|步枪|火铳)$/.test(keys(row))||tags.some(t=>/双手|重型/.test(t)))));
  const light=!twoHanded&&!!(item?.light||row.装备定义?.light||tags.some(t=>/轻型/.test(t))||
    (!ranged&&/(?:匕首|短剑|弯刀|手斧)$/.test(keys(row)))||ranged&&/手弩$/.test(keys(row)));
  return {...item,id:item?.id??row.目录ID,name:row.名称,part,twoHanded,light,shield,catalogued:!!item,
    offhandException:originalOffhand.has(item?.id),definition:row.装备定义};
}

function allowedSlots(row,catalog) {
  const item=resolveItem(row,catalog);
  if (!item?.part) return [];
  if (item.part==='近战武器') return item.twoHanded?['近战主手']:item.light||item.offhandException?groups.近战武器.slice():['近战主手'];
  if (item.part==='远程武器') return item.twoHanded||!item.light?['远程主手']:groups.远程武器.slice();
  return own(groups,item.part)?groups[item.part].slice():[item.part];
}

const ROW_KEYS=['关键物品','穿戴'];
const allRows=(a)=>[...(a.关键物品??[]),...Object.values(a.穿戴??{})].filter(Boolean);
const groupOf=slot=>slot.startsWith('近战')?'近战':slot.startsWith('远程')?'远程':null;
const mainOf=group=>group+'主手';
const offOf=group=>group+'副手';
const canPair=(main,off,catalog)=>{
  if (!main||!off) return true;
  const m=resolveItem(main,catalog),o=resolveItem(off,catalog);
  if (m?.twoHanded) return false;
  return !!(o?.shield||o?.offhandException||m?.light&&o?.light);
};
const ownerKey=owner=>Array.from(String(owner??'主角')).slice(0,32).map(c=>c.codePointAt(0).toString(36)).join('-');

// Stable over repeated loads of the same snapshot. Origin owner is a namespace only;
// transferred items retain their original ID in the recipient's own bag.
function normalizeActor(actor,{owner='主角',catalog,occupiedIds,onReview}={}) {
  if (!actor||typeof actor!=='object') throw new Error('未找到装备归属角色。');
  const input=allRows(actor);
  if (input.length===0&&!ROW_KEYS.some(k=>own(actor,k))) return actor;
  const allOriginalIds=new Set(input.map(r=>r.实例ID).filter(Boolean));
  const assigned=new Set();
  const ids=new Set([...(occupiedIds??[]),...allOriginalIds]);
  const bag=[];
  const worn={};
  const makeRows=(row,origin,force=false)=>{
    if (!row||typeof row!=='object') return [];
    const count=safeCount(row.数量??1);
    if (!count) return [];
    const item=resolveItem(row,catalog);
    if (!item?.part&&!row.实例ID&&!force) return [row];
    // Legacy stack counters have no per-copy provenance. Conservatively keep
    // the same remaining count on each split copy, never reset it to full.
    if (count>250) throw new Error('单组待迁移装备过多，原物品未改动。');
    return Array.from({length:count},(_,i)=>{
      let id=i===0&&typeof row.实例ID==='string'&&row.实例ID?row.实例ID:null;
      if(id&&assigned.has(id)) throw new Error('存档有重复装备实例；原物品未改动。');
      if (!id) {
        const stem='g13:'+ownerKey(owner)+':'+origin+':'+(i+1);
        id=stem;
        for(let clash=1;ids.has(id);clash++) id=stem+':'+clash;
      }
      ids.add(id); assigned.add(id); if (occupiedIds) occupiedIds.add(id);
      const out={...row,数量:1,实例ID:id};
      if(item.catalogued&&!row.装备定义&&!row.目录ID) out.目录ID=item.id;
      if(i>0&&row.剩余次数!==undefined) out.剩余次数=row.剩余次数;
      return out;
    });
  };
  // Existing canonical occupants win, so an old extra ring cannot displace one.
  const wearEntries=Object.entries(actor.穿戴??{}).sort(([a],[b])=>Number(SLOTS.includes(b))-Number(SLOTS.includes(a)));
  for (const [i,[slot,row]] of wearEntries.entries()) {
    const items=makeRows(row,'w'+i,true);
    if(!items.length) continue;
    let [one,...extras]=items;
    if(!resolveItem(one,catalog).part) {
      const inferred=legacyAcc.has(slot)?anatomicalPart(one):own(aliases,slot)?aliases[slot]:slot==='护甲'?'护甲':null;
      if(inferred) one={...one,装备部位:slotGroup(inferred)};
    }
    const resolved=resolveItem(one,catalog);
    let candidates=allowedSlots(one,catalog);
    if (SLOTS.includes(slot)&&candidates.includes(slot)) candidates=[slot];
    else if (own(aliases,slot)&&candidates.includes(aliases[slot])) candidates=[aliases[slot]];
    else if (legacyAcc.has(slot)&&!resolved.part) candidates=[];
    // Do not reinterpret an old shoddy armor/shield name as a confirmed physical type.
    const target=candidates.find(k=>!worn[k]);
    if (target) {worn[target]=one; bag.push(...extras);}
    else {
      bag.push(...items);
      onReview?.({名称:keys(one),实例ID:one.实例ID,原栏位:slot,原因:candidates.length ? '栏位冲突' : '部位待确认'});
    }
  }
  for(const group of activeModes) {
    if(!canPair(worn[mainOf(group)],worn[offOf(group)],catalog)) {
      const off=worn[offOf(group)];
      onReview?.({名称:keys(off),实例ID:off.实例ID,原栏位:offOf(group),原因:'武器组冲突'});
      bag.push(off);delete worn[offOf(group)];
    }
  }
  for (const [i,row] of (actor.关键物品??[]).entries()) bag.push(...makeRows(row,'b'+i));
  const mode=activeModes.has(actor.启用武器组)?actor.启用武器组:'近战';
  return {...actor,穿戴:worn,关键物品:bag,启用武器组:mode};
}

function migrationIssues(actor,options={}) {
  const result=[];
  normalizeActor(actor,{...options,onReview:issue=>result.push(issue)});
  return result;
}

function collectOccupiedGearIds(actors,{throwDuplicate=false}={}) {
  const ids=new Set();
  for (const actor of Object.values(actors??{})) if(actor) for(const row of allRows(actor)) if(row.实例ID) {
    if(throwDuplicate&&ids.has(row.实例ID)) throw new Error('存档有重复装备实例；操作已取消。');
    ids.add(row.实例ID);
  }
  return ids;
}

function transactEquipment(actors,action,{catalog,occupiedIds:existingIds}={}) {
  const {owner,instanceId,slot,toOwner,mode,op}=action??{};
  if(!actors||typeof owner!=='string'||!own(actors,owner)) throw new Error('装备角色当前不可管理。');
  if(op==='transfer'&&(typeof toOwner!=='string'||toOwner===owner||!own(actors,toOwner))) throw new Error('请选择可交接装备的其他队友。');
  const occupiedIds=collectOccupiedGearIds(actors,{throwDuplicate:true});
  for (const id of existingIds??[]) occupiedIds.add(id);
  const load=(who)=>normalizeActor(actors[who],{owner:who,catalog,occupiedIds});
  const source=load(owner);
  const worn={...source.穿戴},bag=[...(source.关键物品??[])];
  const index=typeof instanceId==='string'&&instanceId?bag.findIndex(r=>r.实例ID===instanceId):-1;
  const row=index>=0?bag[index]:null;
  const at=typeof instanceId==='string'&&instanceId?Object.keys(worn).find(k=>worn[k]?.实例ID===instanceId):null;
  const nextActor=()=>({...source,穿戴:worn,关键物品:bag});
  if(op==='switch') {
    if(!activeModes.has(mode)) throw new Error('无法识别该武器组。');
    return {...actors,[owner]:{...source,启用武器组:mode}};
  }
  if(op==='classify') {
    // Untyped stacked inventory has no identity. An explicitly addressed,
    // latest host row can be sorted without assigning a rule based on prose.
    const bagIndex=row?index:action.bagIndex;
    const original=bag[bagIndex];
    if(!original||(!row&&(original.实例ID||!action.expectedRow||JSON.stringify(original)!==JSON.stringify(action.expectedRow)))||
       !validPart(slot)||resolveItem(original,catalog)?.part) throw new Error('该物品已归类或无法确认，请刷新装备背包。');
    bag[bagIndex]={...original,装备部位:slotGroup(slot)};
    return {...actors,[owner]:normalizeActor(nextActor(),{owner,catalog,occupiedIds})};
  }
  if(op==='equip') {
    if(!row||!SLOTS.includes(slot)||!allowedSlots(row,catalog).includes(slot)) throw new Error('背包没有这件适用的装备。');
    bag.splice(index,1);
    if(worn[slot]) bag.push(worn[slot]);
    worn[slot]=row;
    const group=groupOf(slot);
    if(group&&!canPair(worn[mainOf(group)],worn[offOf(group)],catalog)) {
      if(slot===offOf(group)) throw new Error('当前武器与副手不兼容。');
      const off=worn[offOf(group)];
      bag.push(off);delete worn[offOf(group)];
    }
  } else if(op==='unequip') {
    if(!SLOTS.includes(slot)||!worn[slot]||!at||at!==slot) throw new Error('原装备已变更，请重新选择。');
    bag.push(worn[slot]);delete worn[slot];
  } else if(op==='transfer') {
    if(!row&&!at) throw new Error('装备已不在原角色处。');
    const received=row??worn[at];
    if(received.任务物品===true||received.装备定义?.transferable===false) throw new Error('此装备不能转交。');
    const recipient=load(toOwner);
    if(row)bag.splice(index,1); else delete worn[at];
    return {...actors,[owner]:nextActor(),[toOwner]:{...recipient,关键物品:[...(recipient.关键物品??[]),received]}};
  } else throw new Error('不支持该装备操作。');
  return {...actors,[owner]:nextActor()};
}

return {BATTLE_SLOTS,APPEARANCE_SLOTS,SLOTS,normalizeActor,resolveItem,allowedSlots,transactEquipment,migrationIssues,collectOccupiedGearIds};
})();
export async function mount(ctx, showArchive = false) {
const { traitData, raceCatalog, portraitPaths, npcAliases, npcPaths, mapTerrain, mapPaths, hudGlyphs, levelCatalog, levelRules, adventureGear, adventureEquipment, carriedGoods, adventureStock, mapCopy } = await ctx.read("data/hud-bundle.json");
const portraits = Object.fromEntries(Object.entries(portraitPaths).map(([name,path]) => [name,ctx.url(path)]));
const bg3Portrait = (function makePortraitStyle(window, ctx, atlas = {}) {
  const parent = window.parent || window;
  const key = 'bg3-tabletop-mvu-card-1.1:portrait-style:v1';
  const event = 'bg3-tabletop-mvu:portrait-style';
  const normalize = v => v === 'anime' ? 'anime' : 'game';
  const own = (row, id) => row && Object.hasOwn(row,id) ? row[id] : '';
  function get() { try { return normalize(parent.localStorage.getItem(key)); } catch { return normalize(parent[Symbol.for(key)]); } }
  function set(value) {
    if (value !== 'game' && value !== 'anime') return;
    const old = get();
    try { parent.localStorage.setItem(key,value); } catch { parent[Symbol.for(key)] = value; }
    if (old !== value) parent.dispatchEvent(new parent.CustomEvent(event));
  }
  function listen(fn, signal) {
    const change = e => { if (e.type === event || e.key === key || e.key === null) fn(); };
    parent.addEventListener(event,change,{signal});
    parent.addEventListener('storage',change,{signal});
    return () => { parent.removeEventListener(event,change); parent.removeEventListener('storage',change); };
  }
  function stage(id, actor, chapter, facts) {
    // Whitelist only entire persisted appearance assertions; never search plot prose,
    // infer a look from allegiance, assume punishment after a quest, or guess from scene/chapter.
    const appearance = typeof actor?.个人线阶段==='string' ? actor.个人线阶段.trim() : '';
    if (id === 'shadowheart' && ['白发','银发','已换成白发','已染成白发'].includes(appearance)) return 'white-hair';
    if (id === 'wyll' && ['有角','长角魔裔','已经长出角','已长出角','长出了角','已变成长角魔裔'].includes(appearance)) return 'horned';
    if (id === 'astarion' && facts?.['第三幕·结果·飞升完成'] === '已确认') return 'ascended';
    return 'default';
  }
  function journal(host) {
    try {
      const who = host?.groupId ?? host?.characters?.[host?.characterId]?.avatar;
      if (!who) return null;
      return JSON.parse(parent.localStorage.getItem('bg3.journal.v1:bg3:'+who) ?? 'null')?.people ?? null;
    } catch { return null; }
  }
  function migrate(host) {
    // Old journal stored an explicit per-person anime choice. A bare URI is not evidence.
    try {
      if (parent.localStorage.getItem(key) !== null) return;
      const people = journal(host);
      const legacy = Object.values(people ?? {}).some(row=>row?.portrait==='anime' && (!row.image || /\/assets\/portraits\/story\//.test(row.image)));
      if(legacy) set('anime');
    } catch {}
  }
  function custom(host,name) {
    const value=own(journal(host),name)?.image;
    return typeof value==='string' && value.length<=2097152 && /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value) ? value : '';
  }
  function anime(id, actor, chapter, facts) {
    const row = own(atlas,id);
    const path = own(row,stage(id,actor,chapter,facts)) || own(row,'default');
    return /^assets\/portraits\/nai\/[a-z0-9-]+\.webp$/u.test(path) ? ctx.url(path) : '';
  }
  const urls = (id, game, custom, actor, chapter, facts, style=get()) => {
    const alt = anime(id,actor,chapter,facts);
    return [...new Set((custom ? [custom] : []).concat(style === 'anime' ? [alt,game] : [game,alt]).filter(Boolean))];
  };
  function image(img, sources, onEmpty) {
    const pending = sources.slice();
    function next() { if (!pending.length) { onEmpty?.(); return; } img.addEventListener('error',next,{once:true}); img.src = pending.shift(); }
    next();
  }
  function mountControl(doc,target,game) {
    const panel=doc.createElement('section');
    panel.setAttribute('aria-label','头像风格');
    panel.style.cssText='display:grid;gap:.45rem;margin:.35rem 0 1rem;color:#ead8b9;font:inherit';
    const head=doc.createElement('strong');head.textContent='头像风格 · 影心预览';panel.append(head);
    const grid=doc.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem;max-width:270px';panel.append(grid);
    function button(style, label) {
      const el=doc.createElement('button');el.type='button';
      el.style.cssText='display:grid;justify-items:center;align-content:center;gap:.3em;min-height:44px;padding:.4em .25em;border:1px solid #846744;border-radius:6px;background:#241b17;color:#ead8b9;font:inherit;cursor:pointer;line-height:1.2';
      const icon=doc.createElement('img');icon.alt='';icon.loading='lazy';icon.decoding='async';icon.referrerPolicy='no-referrer';icon.style.cssText='width:min(76px,100%);aspect-ratio:1;object-fit:cover;object-position:center 26%;border-radius:4px';
      const pic=style==='game' ? game : anime('shadowheart');
      if(pic){image(icon,[pic],()=>icon.remove());el.append(icon);}
      else {const blank=doc.createElement('span');blank.textContent='暂无预览';blank.style.cssText='display:grid;place-items:center;width:min(76px,100%);aspect-ratio:1;font-size:.7em;color:#c8ac87';el.append(blank);}
      const txt=doc.createElement('span');txt.textContent=label;el.append(txt);
      el.onclick=()=>set(style);grid.append(el);return el;
    }
    const a=button('game','游戏截图'), b=button('anime','二次元立绘');
    const hint=doc.createElement('small');hint.textContent='自定义头像优先';panel.append(hint);
    if (!Object.keys(atlas).length) hint.textContent='新版立绘待接入；仍显示可用截图';
    const sync=()=>{for(const [mode,el] of [['game',a],['anime',b]]){const yes=get()===mode;el.setAttribute('aria-pressed',String(yes));el.style.borderColor=yes?'#e8bc71':'#846744';el.style.background=yes?'#47311f':'#241b17';}};
    target.prepend(panel);sync();return sync;
  }
  // Restrict name resolution to the original catalog, not arbitrary user-entered aliases.
  const ids = Object.freeze({'影心':'shadowheart','阿斯代伦':'astarion','盖尔':'gale','莱埃泽尔':'laezel','威尔':'wyll','卡菈克':'karlach','哈尔辛':'halsin','明萨拉':'minthara','贾希拉':'jaheira','明斯克':'minsc','dark-urge':'dark-urge'});
  const id = (name,game) => own(ids,name) || (/^assets\/portraits\/(?:companions|npc)\/([a-z0-9-]+)\.webp$/u.exec(game)?.[1] ?? '');
  function officialDarkUrge(actor) {
    return actor?.来源 === '起源同伴' && actor?.种族 === '龙裔（白色龙裔）' &&
      /(?:^|（)路线：官方默认(?: · 白龙裔风暴术士)?(?:[；）]|$)/u.test(String(actor?.当前顾虑或秘密??''));
  }
  return {get,set,listen,id,stage,anime,urls,image,mountControl,migrate,custom,officialDarkUrge};
})(window,ctx,{"minsc":{"default":"assets/portraits/nai/minsc.webp"},"jaheira":{"default":"assets/portraits/nai/jaheira.webp"},"shadowheart":{"default":"assets/portraits/nai/shadowheart.webp","white-hair":"assets/portraits/nai/shadowheart-white-hair.webp"},"karlach":{"default":"assets/portraits/nai/karlach.webp"},"laezel":{"default":"assets/portraits/nai/laezel.webp"},"minthara":{"default":"assets/portraits/nai/minthara.webp"},"astarion":{"default":"assets/portraits/nai/astarion.webp"},"wyll":{"default":"assets/portraits/nai/wyll.webp","horned":"assets/portraits/nai/wyll-horned.webp"},"gale":{"default":"assets/portraits/nai/gale.webp"},"halsin":{"default":"assets/portraits/nai/halsin.webp"},"dark-urge":{"default":"assets/portraits/nai/dark-urge.webp"}});
const bg3PortraitFallback = new Map();
const bg3SafeNpcUpload=v=>typeof v==='string' && v.startsWith('data:image/') ? v : '';
function bg3RememberPortrait(urls) {
  if(urls.length>1) bg3PortraitFallback.set(urls[0],urls);
  return urls[0] || '';
}
const officialDarkUrgePortrait = () => bg3RememberPortrait(bg3Portrait.urls('dark-urge',portraits['dark-urge']));
const npcImages = Object.fromEntries(Object.entries(npcPaths).map(([id,[path,...metadata]]) => [id,[ctx.url(path),...metadata]]));
const mapTerrainImages = Object.fromEntries(Object.entries(mapPaths).map(([id,path]) => [id,ctx.url(path)]));
const loadAdventureLore = () => ctx.read('data/lore-cards.json');

const template = new DOMParser().parseFromString("\n  <section id=\"bg3-status-hud\" aria-label=\"跑团队伍状态\">\n    <header class=\"hud-top\">\n<svg class=\"starfall\" viewBox=\"0 0 1120 192\" aria-hidden=\"true\" preserveAspectRatio=\"xMidYMid slice\">\n  <defs>\n    <linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"var(--zenith)\"/><stop offset=\".47\" stop-color=\"var(--dusk)\"/><stop offset=\".8\" stop-color=\"var(--dawn)\"/></linearGradient>\n    <radialGradient id=\"aureole\"><stop stop-color=\"#fff9cf\"/><stop offset=\".27\" stop-color=\"var(--dawn)\"/><stop offset=\"1\" stop-color=\"var(--dawn)\" stop-opacity=\"0\"/></radialGradient>\n    <linearGradient id=\"mist\"><stop stop-color=\"#12101e\"/><stop offset=\".4\" stop-color=\"#191426\" stop-opacity=\".8\"/><stop offset=\".61\" stop-color=\"#271730\" stop-opacity=\"0\"/><stop offset=\".76\" stop-color=\"#171121\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#151021\" stop-opacity=\".88\"/></linearGradient>\n    <path id=\"spark\" d=\"M0-6 1-1 5 0 1 1 0 6-1 1-5 0-1-1Z\"/>\n    <path id=\"fir\" d=\"M0 0h-16l9-11-5 1 7-10-6 2 7-12-4 1 6-11-4 3 6-22 6 22-4-3 6 11-4-1 7 12-6-2 7 10-5-1 9 11Z\"/>\n    <g id=\"spire\"><path d=\"M-9 0v-39l-3-5h4l2-8 6-29 6 29 2 8h4l-3 5V0Z\"/><path d=\"M-8-44 0-81-3-44ZM-9-39h3V0h-3\" fill=\"#98566b\" opacity=\".73\"/><path stroke=\"#ffdf9f\" stroke-width=\"2\" d=\"M-3-34v6m6-6v6m-6 9v4m6-4v4\"/><path stroke=\"currentColor\" d=\"M0-79v-12\"/><path d=\"M0-91q6-2 11 1l9-1-8 4-12 1Z\"/></g>\n    <g id=\"wood\"><use href=\"#fir\" transform=\"translate(0 0) scale(0.9)\"/><use href=\"#fir\" transform=\"translate(12 0) scale(0.5)\"/><use href=\"#fir\" transform=\"translate(24 0) scale(1.3)\"/><use href=\"#fir\" transform=\"translate(36 0) scale(0.7)\"/><use href=\"#fir\" transform=\"translate(48 0) scale(1)\"/><use href=\"#fir\" transform=\"translate(60 0) scale(0.8)\"/><use href=\"#fir\" transform=\"translate(72 0) scale(0.45)\"/><use href=\"#fir\" transform=\"translate(84 0) scale(0.9)\"/><use href=\"#fir\" transform=\"translate(96 0) scale(0.5)\"/><use href=\"#fir\" transform=\"translate(108 0) scale(1.3)\"/><use href=\"#fir\" transform=\"translate(120 0) scale(0.7)\"/><use href=\"#fir\" transform=\"translate(132 0) scale(1)\"/><use href=\"#fir\" transform=\"translate(144 0) scale(0.8)\"/></g>\n  </defs>\n  <rect width=\"1120\" height=\"192\" fill=\"url(#sky)\"/>\n  <ellipse cx=\"690\" cy=\"105\" rx=\"246\" ry=\"170\" fill=\"url(#aureole)\"/>\n  <g fill=\"#fff3c3\"><circle cx=\"49\" cy=\"5\" r=\"1\"/><circle cx=\"230\" cy=\"22\" r=\"0.6\"/><circle cx=\"411\" cy=\"73\" r=\"0.6\"/><circle cx=\"592\" cy=\"41\" r=\"1\"/><circle cx=\"773\" cy=\"43\" r=\"0.6\"/><circle cx=\"954\" cy=\"79\" r=\"0.6\"/><circle cx=\"35\" cy=\"32\" r=\"1\"/><circle cx=\"216\" cy=\"19\" r=\"0.6\"/><circle cx=\"397\" cy=\"40\" r=\"0.6\"/><circle cx=\"578\" cy=\"95\" r=\"1\"/><circle cx=\"759\" cy=\"67\" r=\"0.6\"/><circle cx=\"940\" cy=\"73\" r=\"0.6\"/><circle cx=\"21\" cy=\"113\" r=\"1\"/><circle cx=\"202\" cy=\"70\" r=\"0.6\"/><circle cx=\"383\" cy=\"61\" r=\"0.6\"/><circle cx=\"564\" cy=\"86\" r=\"1\"/><circle cx=\"745\" cy=\"28\" r=\"0.6\"/><circle cx=\"926\" cy=\"4\" r=\"0.6\"/><circle cx=\"7\" cy=\"14\" r=\"1\"/><circle cx=\"188\" cy=\"58\" r=\"0.6\"/><circle cx=\"369\" cy=\"19\" r=\"0.6\"/><circle cx=\"550\" cy=\"14\" r=\"1\"/><circle cx=\"731\" cy=\"43\" r=\"0.6\"/><circle cx=\"912\" cy=\"106\" r=\"0.6\"/><circle cx=\"1093\" cy=\"86\" r=\"1\"/><circle cx=\"174\" cy=\"100\" r=\"0.6\"/><circle cx=\"355\" cy=\"31\" r=\"0.6\"/><circle cx=\"536\" cy=\"113\" r=\"1\"/><circle cx=\"717\" cy=\"112\" r=\"0.6\"/><circle cx=\"898\" cy=\"28\" r=\"0.6\"/><circle cx=\"1079\" cy=\"95\" r=\"1\"/><circle cx=\"160\" cy=\"79\" r=\"0.6\"/><circle cx=\"341\" cy=\"97\" r=\"0.6\"/><circle cx=\"522\" cy=\"32\" r=\"1\"/><circle cx=\"703\" cy=\"1\" r=\"0.6\"/><circle cx=\"884\" cy=\"4\" r=\"0.6\"/><circle cx=\"1065\" cy=\"41\" r=\"1\"/><circle cx=\"146\" cy=\"112\" r=\"0.6\"/><circle cx=\"327\" cy=\"100\" r=\"0.6\"/><circle cx=\"508\" cy=\"5\" r=\"1\"/><circle cx=\"689\" cy=\"61\" r=\"0.6\"/><circle cx=\"870\" cy=\"34\" r=\"0.6\"/></g>\n  <g class=\"glints\" fill=\"#ffefbf\"><use href=\"#spark\" x=\"454\" y=\"32\"/><use href=\"#spark\" x=\"594\" y=\"62\"/><use href=\"#spark\" x=\"863\" y=\"28\"/><use href=\"#spark\" x=\"970\" y=\"63\"/><use href=\"#spark\" x=\"300\" y=\"20\"/></g>\n  <circle cx=\"690\" cy=\"99\" r=\"51\" fill=\"#fff7cd\"/>\n  <g transform=\"translate(690 99)\" fill=\"none\" stroke=\"#fff2b6\">\n    <circle r=\"58\"/><circle r=\"86\" stroke-width=\".6\"/>\n    <g class=\"orrery\"><circle r=\"65\" stroke-width=\"4\" stroke-dasharray=\"1 5\"/><circle r=\"77\" stroke-dasharray=\"42 6 2 10\"/>\n    <path transform=\"rotate(0)\" d=\"M0-55 5-79 0-97-5-79ZM0-75v-18\"/><path transform=\"rotate(45)\" d=\"M0-55 5-79 0-97-5-79ZM0-75v-18\"/><path transform=\"rotate(90)\" d=\"M0-55 5-79 0-97-5-79ZM0-75v-18\"/><path transform=\"rotate(135)\" d=\"M0-55 5-79 0-97-5-79ZM0-75v-18\"/><path transform=\"rotate(180)\" d=\"M0-55 5-79 0-97-5-79ZM0-75v-18\"/><path transform=\"rotate(225)\" d=\"M0-55 5-79 0-97-5-79ZM0-75v-18\"/><path transform=\"rotate(270)\" d=\"M0-55 5-79 0-97-5-79ZM0-75v-18\"/><path transform=\"rotate(315)\" d=\"M0-55 5-79 0-97-5-79ZM0-75v-18\"/></g>\n  </g>\n  <path fill=\"var(--dusk)\" opacity=\".52\" d=\"M0 100 346 65 448 93 480 68 492 76 530 52 567 91 578 85 627 117 690 97 710 100 780 64 820 86 890 49 950 83 1000 39 1120 91V192H0Z\"/>\n  <path fill=\"#473651\" opacity=\".66\" d=\"M0 126 285 45 452 122 484 97 504 107 568 75 590 101 637 129 685 113 739 129 833 103 858 67 906 98 998 68 1120 127V192H0Z\"/>\n  <path fill=\"#31263f\" d=\"M0 124 325 88 412 111 466 126 514 110 548 130 582 121 633 145 697 149 774 120 889 134 952 98 1120 116V192H0Z\"/>\n  <g fill=\"#211b31\" color=\"#211b31\">\n    <path d=\"M619 192 648 157 682 149 709 132 724 132V98h15v-8h13V70h14v14h18V69h18v21h17v12h12v22l20 7 4 7 53 12 81 42Z\"/>\n    <use href=\"#spire\" transform=\"translate(781 112) scale(1.14)\"/><use href=\"#spire\" transform=\"translate(753 120) scale(.9)\"/>\n    <use href=\"#spire\" transform=\"translate(804 115) scale(.76)\"/><use href=\"#spire\" transform=\"translate(731 126) scale(.56)\"/>\n    <use href=\"#spire\" transform=\"translate(828 129) scale(.69)\"/><use href=\"#spire\" transform=\"translate(766 136) scale(.69)\"/>\n    <path d=\"M657 140Q688 149 728 113v9q-36 30-71 22Z\"/><path stroke=\"#211b31\" fill=\"none\" d=\"M656 131q34 13 70-30m-62 33v8m13-9v9m14-14v10m15-18v9\"/>\n    <path stroke=\"#fbd490\" stroke-width=\"2\" d=\"M746 106v5m40-15v8m5-8v8m-2 7v5m21-12v5m4-5v5m-84 9v6\"/>\n    <use href=\"#wood\" transform=\"translate(405 156) scale(.75)\"/><use href=\"#wood\" transform=\"translate(843 150) scale(.64)\"/>\n  </g>\n  <path fill=\"#151321\" d=\"M0 127 266 99 383 123 481 140 604 151 630 162 699 177 843 136 932 111 1120 127V192H0Z\"/>\n  <g fill=\"#151321\"><use href=\"#wood\" transform=\"translate(279 147) scale(1.55)\"/><use href=\"#wood\" transform=\"translate(898 139) scale(1.3)\"/><use href=\"#wood\" transform=\"translate(517 166) scale(.67)\"/></g>\n  <path fill=\"none\" stroke=\"#372843\" stroke-width=\"1.6\" d=\"M610 77q7-2 11 5 2-7 12-9m-56-25q6 0 9 4 3-5 8-5m39 12q6 0 10 5 2-6 9-6\"/>\n  <rect width=\"1120\" height=\"192\" fill=\"url(#mist)\"/>\n</svg>\n      <div class=\"hud-location\"><svg class=\"compass\" viewBox=\"-55 -55 110 110\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\">\n <circle r=\"44\"/><circle r=\"40\" stroke-dasharray=\"1 3\" stroke-width=\"3\"/><circle r=\"33\"/>\n <path d=\"M0-53 9-13 31-31 15-7 48 0 15 7 31 31 9 13 0 53-9 13-31 31-15 7-48 0-15-7-31-31-9-13Z\" fill=\"#2b1e39\"/>\n <path d=\"M0-51V0L9-13ZM46 0H0l15 7ZM0 51V0l-9 13ZM-46 0H0l-15-7Z\" fill=\"currentColor\"/>\n <path d=\"M0-17 12 0 0 17-12 0Z\" fill=\"#893f40\"/><path d=\"M0-10 6 0 0 10-6 0Z\" fill=\"#ffdea5\"/>\n</svg><div class=\"campaign\">博德之门3</div>\n      <h2 id=\"location\">队伍状态</h2>\n      <p id=\"scene\" class=\"sr-only\" role=\"status\">等待本楼层的变量</p>\n      <p id=\"hud-area\"></p>\n      </div>\n      <div class=\"hud-actions hud-tools\"><button id=\"lore-open\" type=\"button\" aria-label=\"费伦百科\">百科</button><button id=\"hud-gear-quick\" type=\"button\" aria-haspopup=\"dialog\" hidden>装备</button><button id=\"hud-theme\" type=\"button\" aria-label=\"切换到羊皮昼\">夜间</button></div>\n      <div class=\"scene-chips\"><span id=\"hud-time\" class=\"hud-badge\" data-tone=\"violet\"></span><span id=\"hud-day\" class=\"hud-badge\" data-tone=\"gold\"></span><span id=\"rest\" class=\"hud-badge\" data-tone=\"green\"></span><span id=\"hud-supplies\" class=\"hud-badge\" data-tone=\"blue\"></span><span id=\"hud-scene-tone\" class=\"hud-badge\" data-tone=\"gold\"></span><span id=\"hud-combat-chip\" class=\"hud-badge\" data-tone=\"red\" hidden></span><span id=\"hud-recent-action\" class=\"hud-badge\" data-tone=\"blue\"></span></div>\n    </header>\n    <div class=\"hud-tabs\" role=\"group\" aria-label=\"状态栏栏目\">\n      <button id=\"hud-tab-player\" type=\"button\" aria-controls=\"hud-player\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8c0-4 3-6 7-6s7 2 7 6Z\"/></svg>主角</button>\n      <button id=\"hud-tab-team\" type=\"button\" aria-controls=\"hud-team\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M9 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 7c0-3 2-5 6-5s6 2 6 5ZM16 6a3 3 0 0 1 0 6m1 2c3 0 4 2 4 5\"/></svg>队伍</button>\n      <button id=\"hud-tab-camp\" type=\"button\" aria-controls=\"hud-camp\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m12 4 9 16H3L12 4Zm0 6-3 10h6l-3-10Z\"/></svg>营地</button>\n      <button id=\"hud-tab-quests\" type=\"button\" aria-controls=\"hud-quests\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 4h14v16H5Zm3 4h8m-8 4h8m-8 4h4\"/></svg>任务</button>\n      <button id=\"hud-tab-map\" type=\"button\" aria-controls=\"hud-map\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15\"/></svg>地图</button>\n      <button id=\"hud-tab-world\" type=\"button\" aria-controls=\"hud-world\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 6C9 4 5 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-2-1-6-1-9 1Zm0 0v14\"/></svg>世界</button>\n    </div>\n    <div class=\"quick-roster\">\n      <div id=\"hud-quick-combat\"></div>\n      <div id=\"hud-quick-party\"></div>\n    </div>\n    <section id=\"hud-encounter\" class=\"hud-panel\" aria-labelledby=\"encounter-title\" hidden>\n      <h3 id=\"encounter-title\"></h3><p id=\"encounter-result\" role=\"status\"></p>\n      <div id=\"encounter-units\" class=\"hud-cards\"></div>\n      <p id=\"encounter-focus\"></p>\n    </section>\n    <p id=\"hud-sync\" class=\"hud-sync\" role=\"status\" hidden>正在将本轮战况与消耗记入剑湾手札…</p>\n    <section id=\"hud-turn-brief\" class=\"turn-brief-card\" aria-label=\"本轮检定与回合简报\" hidden>\n      <header class=\"turn-brief-head\"><strong id=\"brief-title\"></strong><span id=\"brief-mode\"></span><span id=\"brief-source\"></span></header>\n      <div id=\"brief-roll-row\" class=\"turn-brief-roll\" hidden><span id=\"brief-die\" class=\"brief-die\"></span><span id=\"brief-math\"></span><strong id=\"brief-seal\" class=\"brief-seal\"></strong></div>\n      <p id=\"brief-summary\" hidden></p><p id=\"brief-encounter\" hidden></p>\n      <ul id=\"hud-turn-lines\"></ul>\n      <details id=\"brief-more\" hidden><summary id=\"brief-more-title\"></summary><ul id=\"brief-more-lines\"></ul></details>\n    </section>\n      <aside id=\"hud-roll\" hidden><details id=\"roll-record\"><summary><span class=\"record-label\">最近检定　</span><span id=\"roll-caption\"></span></summary>\n        <div class=\"roll\" id=\"roll-card\"><div id=\"roll-face\"><svg viewBox=\"0 0 72 72\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M36 5 62 20 62 51 36 67 10 51 10 20Z\"/><path d=\"M36 5 16 43 56 43Z M16 43 36 67 56 43 M10 20 26 23 M46 23 62 20 M10 51 16 43 M56 43 62 51\"/></svg><strong id=\"roll-number\"></strong></div><div><h3>最近检定</h3><p id=\"roll\"></p><p id=\"outcome\"></p><p id=\"roll-meta\" class=\"hud-badge\"></p></div></div>\n        </details><div id=\"roll-actions\" class=\"hud-actions\" hidden><button id=\"dice-inspiration\" type=\"button\" hidden>激励重骰</button><button id=\"dice-lucky\" type=\"button\" hidden>幸运改命</button><div id=\"roll-trait-actions\" class=\"hud-actions\"></div></div>\n      </aside>\n    <details id=\"hud-shortcuts\" class=\"hud-shortcuts\" hidden>\n      <summary>剑湾快捷入口 <span id=\"hud-shortcut-hp\"></span></summary>\n      <div class=\"hud-actions\">\n        <button type=\"button\" data-shortcut=\"player\">主角状态</button>\n        <button type=\"button\" data-shortcut=\"encounter\">当前战局</button>\n        <button type=\"button\" data-shortcut=\"map\">剑湾舆图</button>\n        <button type=\"button\" data-shortcut=\"correct\">纠正本轮</button>\n      </div>\n    </details>\n\n    <div id=\"summary\" class=\"summary\" hidden>\n      <div id=\"hud-player\" class=\"hud-panel\">\n        <div class=\"hud-player-header\">\n          <span id=\"player-portrait\" hidden></span><span class=\"portrait-seal\" aria-hidden=\"true\"><svg class=\"compass\" viewBox=\"0 0 90 104\" fill=\"none\" stroke=\"currentColor\" aria-hidden=\"true\">\n  <path d=\"M45 7 75 23v28Q74 72 45 94 16 72 15 51V23Z\" fill=\"#1c182a\"/>\n  <path d=\"M45 13 70 26v25Q68 70 45 87 22 70 20 51V26Z\" stroke-opacity=\".55\"/>\n  <path d=\"M45 70 38 49 13 33 5 18 30 31 45 46 60 31 85 18 77 33 52 49Z\" fill=\"#b98649\"/>\n  <path d=\"M32 50 8 36 16 49 35 58ZM58 50 82 36 74 49 55 58ZM45 24 52 36 45 46 38 36Z\" fill=\"#f2d08e\"/>\n  <path d=\"M45 44 52 54 45 78 38 54Z\" fill=\"#98354c\"/><path d=\"M45 46v25\" stroke=\"#faba87\"/>\n</svg></span>\n          <div><h3 id=\"player\"></h3><p id=\"player-career\" class=\"hud-career\"></p><p id=\"hero-background\" hidden></p></div>\n          <button id=\"hud-correct-open\" type=\"button\">纠正本轮</button>\n        </div>\n        <p id=\"hud-correct-status\" role=\"status\"></p>\n        <div class=\"player-overview\">\n          <section class=\"player-card\">\n            <h4>生命与战力</h4><div id=\"player-combat\"></div><p id=\"player-inspiration\"></p>\n            <div id=\"player-effects\"></div>\n          </section>\n          <section class=\"player-card\">\n            <h4>穿戴装备</h4><dl id=\"player-worn\"></dl>\n            <button id=\"player-equipment\" type=\"button\" aria-haspopup=\"dialog\">随身行囊</button>\n          </section>\n        </div>\n        <h4 class=\"folio-title\">六维属性</h4><div id=\"player-abilities\" class=\"ability-bars\" aria-label=\"六维属性\"></div>\n        <div id=\"player-xp\"></div>\n        <details class=\"hud-dossier player-dossier\">\n          <summary>角色详情与其他能力</summary>\n          <div id=\"player-milestone\"></div>\n          <div class=\"player-detail-grid\">\n            <section id=\"player-race-detail\" hidden><h4>种族天赋与熟练</h4><div id=\"player-race-summary\" class=\"player-notes\"></div></section>\n            <section id=\"player-background-detail\" hidden><h4>人物笔记与背景</h4><div id=\"player-background-notes\" class=\"player-notes\"></div></section>\n            <section id=\"player-trait-detail\" hidden></section>\n            <section id=\"player-effect-detail\" hidden><h4>状态与专注详情</h4><div id=\"player-effect-full\"></div></section>\n            <section><h4>法表与特性</h4><pre id=\"player-build\"></pre><div id=\"player-proficiency-dossier\"></div></section>\n            <section><h4>寄生虫异能</h4><div id=\"hud-tadpole\"></div></section>\n            <section><h4>剑湾资产</h4><div id=\"player-assets\" class=\"hud-cards\"></div><div id=\"player-asset-actions\"><section id=\"hud-act1-asset\" class=\"act1-asset\" aria-label=\"剑湾实用资产\" hidden></section></div></section>\n          </div>\n        </details>\n      </div>\n      <div id=\"hud-team\" class=\"hud-panel\" hidden><h3>随行队伍</h3><p id=\"party-reserve\"></p><div id=\"party\" class=\"hud-cards\"></div><h3>临时友方</h3><div id=\"hud-temporary-allies\" class=\"hud-cards\"></div><h3>营地待命</h3><div id=\"party-reserves\" class=\"hud-cards\"></div><h3>远方亲友</h3><div id=\"hud-relations\" class=\"hud-cards\"></div></div>\n      <div id=\"hud-camp\" class=\"hud-panel\" hidden>\n        <section class=\"hud-section\"><h3>营地整备</h3><p id=\"camp-budget\"></p><p id=\"camp-traits\" hidden></p>\n          <div class=\"hud-actions\"><button id=\"camp-short\" type=\"button\">短休</button><button id=\"camp-long\" type=\"button\">长休（耗 40 补给）</button></div>\n        </section>\n        <section class=\"hud-section\">\n          <div class=\"hud-section-heading\"><h3>炼金与涂油</h3><button id=\"camp-recipe-open\" type=\"button\" aria-haspopup=\"dialog\">查看全部配方</button></div>\n          <p id=\"camp-recipes-empty\">材料不足，暂时没有可炼制的配方。</p>\n          <div id=\"camp-recipes\" class=\"hud-cards recipe-cards\"></div>\n        </section>\n        <section id=\"camp-roster\" class=\"hud-section\"><h3>驻营同伴</h3><p id=\"camp-names\"></p></section><div id=\"camp-asset-actions\"></div>\n      </div>\n      <div id=\"hud-quests\" class=\"hud-panel\" hidden><h3>活跃任务</h3><div id=\"hud-tasks\" class=\"hud-cards\"></div><details><summary>已完结归档任务</summary><div id=\"hud-task-archive\" class=\"hud-cards\"></div></details><h3>章节关键抉择</h3><ol id=\"hud-decisions\"></ol></div>\n\n      <section id=\"hud-map\" class=\"hud-panel\" aria-label=\"旅途地图\" hidden><div id=\"act1-map\"></div></section>\n    </div>\n    <div id=\"hud-world\" class=\"worldbook-controls hud-panel\" role=\"group\" aria-label=\"模型设置\" hidden>\n      <h3>势力暗涌</h3><div id=\"hud-factions\" class=\"hud-cards\"></div><h3>剑湾传闻</h3><div id=\"hud-rumors\" class=\"hud-cards\"></div><p id=\"hud-tone\"></p>\n      <div class=\"worldbook-switches\">\n        <button id=\"projection-switch\" type=\"button\" disabled><svg class=\"engraving\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M2 12q10-15 20 0-10 15-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0\"/></svg>状态投影<span>未读取</span></button>\n        <button id=\"updates-switch\" type=\"button\" disabled><svg class=\"engraving\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 10a8 8 0 0 1 14-4l2 2m0-5v5h-5m5 6a8 8 0 0 1-14 4l-2-2m0 5v-5h5\"/></svg>变量更新<span>未读取</span></button>\n        <button id=\"choices-switch\" type=\"button\" disabled><svg class=\"engraving\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 21v-7L5 7m0 5V7h5m2 7 7-7m-5 0h5v5\"/></svg>行动抉择栏<span>未读取</span></button>\n      </div>\n      <fieldset class=\"hud-update-channel\">\n        <legend>变量更新方式</legend>\n        <div class=\"worldbook-switches\">\n          <button id=\"mvu-inline-channel\" type=\"button\" aria-pressed=\"false\" disabled>随正文 API 更新</button>\n          <button id=\"mvu-extra-channel\" type=\"button\" aria-pressed=\"false\" disabled>额外 API 更新</button>\n        </div>\n        <p>按当前角色绑定的主世界书生效。同一张卡的多个聊天共用。额外 API 的接口与触发条件沿用 MVU 设置。</p>\n        <p id=\"mvu-channel-status\" role=\"status\"></p>\n      </fieldset>\n      <p id=\"worldbook-status\" role=\"status\">正在读取角色世界书…</p>\n      <button id=\"hud-book-recheck\" type=\"button\">重新检测主世界书</button>\n      <p>若全局预设已带选项栏，可在此关闭本卡抉择栏。</p>\n    </div>\n  </section>\n  <dialog id=\"hud-correct\" class=\"hud-sheet\" aria-label=\"更正这条回复的记录\"><div id=\"hud-correct-body\"></div></dialog>\n  <dialog id=\"hud-equipment\" class=\"hud-sheet\" aria-labelledby=\"equipment-heading\">\n    <header class=\"hud-sheet-heading\"><h3 id=\"equipment-heading\">装备管理</h3><button id=\"equipment-close\" type=\"button\">关闭</button></header>\n    <p id=\"equipment-detail\"></p><div id=\"player-pack\"></div>\n  </dialog>\n  <dialog id=\"camp-recipe-book\" class=\"hud-sheet\" aria-labelledby=\"camp-recipe-title\">\n    <header class=\"hud-sheet-heading\"><h3 id=\"camp-recipe-title\">全部配方</h3><button id=\"camp-recipe-close\" type=\"button\">关闭</button></header>\n    <div id=\"camp-recipe-list\" class=\"hud-cards recipe-cards\"></div>\n  </dialog>\n  <p id=\"adventure-feedback\" role=\"status\"></p><p id=\"level-inline-status\" role=\"status\"></p>\n  <dialog id=\"bg3-level-workshop\" aria-labelledby=\"level-title\">\n    <h2 id=\"level-title\">升级工坊</h2>\n    <label class=\"level-field\">角色<select id=\"level-actor\"></select></label>\n    <p id=\"level-caption\"></p>\n    <button id=\"level-recommend\" type=\"button\">按推荐加点</button>\n    <nav id=\"level-stages\" aria-label=\"升级步骤\"></nav>\n    <div id=\"level-content\" tabindex=\"-1\"></div>\n    <p id=\"level-feedback\" role=\"status\" aria-live=\"polite\"></p>\n    <footer>\n      <button id=\"level-close\" type=\"button\">关闭</button>\n      <button id=\"level-confirm\" type=\"button\">确认完成升级</button>\n    </footer>\n  </dialog>\n  <dialog id=\"hud-lore\" aria-labelledby=\"lore-title\"><h2 id=\"lore-title\">费伦百科</h2><label class=\"level-field\">搜索规则、职业或法术<input id=\"lore-query\" type=\"search\" maxlength=\"400\"></label><div id=\"lore-results\" class=\"hud-cards\"></div><div class=\"hud-actions\"><button id=\"lore-deep\" type=\"button\">请费伦学者深答（不进主聊）</button><button id=\"lore-close\" type=\"button\">关闭</button></div><p id=\"lore-answer\" role=\"status\"></p></dialog>","text/html");
ctx.root.replaceChildren(...template.body.childNodes);
const openingWorldbookEntries = [
  { button: 'projection-switch', id: 'WB-CORE-03', title: '[状态投影] 当前跑团状态', label: '状态投影' },
  { button: 'updates-switch', id: 'WB-CORE-04', title: '[mvu_update][mvu_plot] 变量最小更新核心', legacyTitle: '[mvu_update] 变量最小更新规则', label: '变量更新规则' },
  { button: 'choices-switch', id: 'WB-CORE-09', title: '[mvu_plot][可选] BG3 对话与行动选择栏', label: 'BG3 选择栏' },
];

function findWorldbookEntry(book, target) {
  const all = Object.entries(book?.entries ?? {});
  const sourceId = entry => entry.extensions?.source_id ?? entry.extra?.source_id;
  const byId = all.filter(([, entry]) => sourceId(entry) === target.id);
  const matches = byId.length ? byId : all.filter(([, entry]) =>
    sourceId(entry) == null && [target.title,target.legacyTitle].filter(Boolean).includes(entry.comment ?? entry.name),
  );
  return matches.length === 1 ? matches[0] : [];
}

function worldbookSwitchTargets(book, target) {
  if (target.id !== 'WB-CORE-04') return [target];
  const core = findWorldbookEntry(book,target)[1];
  if ((core?.comment ?? core?.name) === target.legacyTitle) return [target];
  return [target,...[
    ['A','战斗、检定与遭遇更新'],['B','装备、炼金、休整与资产更新'],['C','同伴、任务、势力与地图探索'],
  ].map(([suffix,title]) => ({ id:target.id+suffix, title:'[mvu_update][mvu_plot][场景] '+title }))];
}

function isWorldbookEntryEnabled(entry) {
  if (typeof entry?.disable === 'boolean') return !entry.disable;
  return entry?.enabled;
}

function setWorldbookEntryEnabled(book, target, desired) {
  const [key, entry] = findWorldbookEntry(book,target);
  const enabled = isWorldbookEntryEnabled(entry);
  if (typeof enabled !== 'boolean') return;
  if (enabled === desired) return book;
  const flag = typeof entry.disable === 'boolean' ? {disable:!desired} : {enabled:desired};
  return { ...book, entries:{ ...book.entries,[key]:{ ...entry,...flag } } };
}

async function readSavedWorldbook(host, name, fetcher = globalThis.fetch) {
  const response = await fetcher('/api/worldinfo/get', { method:'POST', cache:'no-store',
    headers:host.getRequestHeaders(), body:JSON.stringify({name}) });
  if (response.ok) return response.json();
}

function darkUrgeRoute(value) {
  return ['custom', 'custom_male', 'custom_female'].includes(value) ? 'custom' : 'white_dragonborn';
}

function darkUrgeGender(person) {
  if (person.gender === '男' || person.gender === '女') return person.gender;
  return (person.route ?? person.preset) === 'custom_female' ? '女' : '男';
}

function openingDarkUrgeSelection(draft) {
  if (draft.mode === '自建邪念') return null;
  if (draft.darkUrgeCompanion?.enabled) return draft.darkUrgeCompanion;
  const person = draft.customCompanions.find(item => item.isDarkUrge && !item.legacyParked && item.confirmed !== false);
  return person ? { ...person, route:'custom' } : null;
}

function darkUrgeTaskName(config, name) {
  return config.startingTask.title.replace('{name}', () => name);
}

function darkUrgeRecruitmentTask(config, name) {
  const task = config?.startingTask?.onRecruit;
  if (!task) return '';
  const title = darkUrgeTaskName(config, name).replaceAll('~','~0').replaceAll('/','~1');
  return `【任务入账】荒野初遇后，只有玩家实际同意其加入队伍或营地时，才在该任务尚不存在的情况下用 add 写入 /任务与剧情标记/活跃任务/${title}：${JSON.stringify(task)}。`;
}

function openingLoreEntries(draft, catalog) {
  const fields = {
    companion: { intro:'简介', gender:'性别与称谓', entryMode:'出场方式', race:'种族', subrace:'亚种', className:'职业', subclass:'子职',
      relationship:'关系', appearance:'外貌', personality:'性格', voice:'口吻', backgroundType:'出身背景', background:'过往经历',
      traits:'特质', goal:'目标', classStyle:'流派', signatureGear:'招牌装备', signatureMoves:'招牌招式' },
    relation: { category:'类别', roleTitle:'关系称谓', raceIdentity:'身份', location:'所在地',
      status:'当前处境', attitudeTier:'态度', voice:'口吻', bond:'羁绊' },
  };
  const literal = text => text.replaceAll('\u003c%', '‹%');
  const personRows = (person, type, omitted = []) => {
    const rows = Object.entries(fields[type]).filter(([key]) => person[key] && !omitted.includes(key))
      .map(([key, title]) => `${title}：${person[key]}`);
    if (person.secret) rows.push(`秘密：${person.secretHidden ? '（主角尚未知）' : ''}${person.secret}`);
    const builder = type === 'companion' && person.build && catalog?.customCompanionConfig?.builder;
    if (builder) {
      const origin = builder.originScopes.find(item => item.id === person.originScope);
      if (origin) rows.unshift(`来源口径：${origin.label}`);
      rows.push(...builder.worldbookAnchors);
      if (person.originScope === 'otherworld_visitor') rows.push(builder.otherworldAnchor);
    }
    return rows;
  };
  const rawDurge = openingDarkUrgeSelection(draft);
  const entries = [[draft.customCompanions, 'companion', '自建伙伴'], [draft.relations, 'relation', '自建人际']]
    .flatMap(([people, type, label]) => people.flatMap(person => {
      const name = person.name.trim();
      if (!name || person.confirmed === false || person.legacyParked ||
        (type === 'companion' && person.isDarkUrge) || !['green', 'blue'].includes(person.worldbookMode)) return [];
      const constant = person.worldbookMode === 'blue';
      return [{ comment: `[mvu_plot][${label}] ${name}`, content: literal([name, ...personRows(person, type)].join('\n')),
        key: constant ? [] : [...new Set([name, person.roleTitle, person.location].filter(Boolean))],
        constant, disable: false, scanDepth: 2, preventRecursion: true, excludeRecursion: true,
        matchWholeWords: false, probability: 100, useProbability: true }];
    }));
  if (rawDurge && ['green', 'blue'].includes(rawDurge.worldbookMode)) {
    const cfg = catalog?.darkUrgeCompanionConfig;
    const isOfficial = darkUrgeRoute(rawDurge.route ?? rawDurge.preset) === 'white_dragonborn';
    const official = cfg?.officialPreset ?? {
      name: '邪念', gender: '男', race: '龙裔（白色龙裔）', className: '术士', subclass: '风暴术士', background: '受祟者',
      appearance: '', personality: '', voice: '',
    };
    const name = (isOfficial ? official.name : rawDurge.name ?? '').trim();
    if (name) {
      const constant = rawDurge.worldbookMode === 'blue';
      const anchors = cfg?.storyAnchors ?? [
        '【防剧透知识边界】第一幕至第二幕严禁提前揭露“巴尔之子 / 奥林背刺”真相，仅通过失忆断片、对鲜血与解剖的陌生熟悉感、脑海低语与噩梦铺垫悬念。',
        '【营地深夜失控戏】长休推进时可触发专属危机（吟游诗人夜访变体或主动求助束缚），主角可通过察觉、洞悉、医药、游说或力量压制检定相助。',
        '【神秘管家与关系锚点】后续可由管家「斯凯勒里塔斯·费尔」在营地暗中挑拨，主角态度值与挚友/恋人关系为关键抵抗锚点。',
      ];
      const gender = isOfficial ? official.gender : rawDurge.gender;
      const rawRace = (isOfficial ? official.race : rawDurge.race ?? '').trim();
      const subrace = isOfficial ? '' : (rawDurge.subrace ?? '').trim();
      const race = rawRace && subrace && !rawRace.includes(subrace) ? `${rawRace}（${subrace}）` : rawRace;
      const className = (isOfficial ? official.className : rawDurge.className ?? '').trim();
      const subclass = (isOfficial ? official.subclass : rawDurge.subclass ?? '').trim();
      const career = subclass ? `${className}（${subclass}）` : className;
      const background = (isOfficial ? official.background : rawDurge.background ?? '').trim();
      const skills = rawDurge.build ? Object.entries(rawDurge.build.skills).filter(([,rank]) => rank > 0)
        .map(([skill,rank]) => rank === 2 ? skill + '（专精）' : skill) : rawDurge.skills ?? [];
      const appearance = (isOfficial ? official.appearance : rawDurge.appearance ?? '').trim();
      const personality = (isOfficial ? official.personality : rawDurge.personality ?? '').trim();
      const voice = (isOfficial ? official.voice : rawDurge.voice ?? '').trim();
      const routeLabel = isOfficial
        ? cfg?.routes?.find(item => item.id === 'white_dragonborn')?.label ?? '官方默认 · 白龙裔风暴术士'
        : '自建邪念';
      const rows = [
        `【隐藏同伴 · 邪念】${name}（${routeLabel}）`,
        `身份与构筑：${gender} · ${race} · ${career}`,
        `出场方式：${rawDurge.entryMode} ｜ 血欲初始底色：${rawDurge.tendency}`,
        isOfficial && background && `背景线索：${background}`,
        !isOfficial && skills.length && `擅长技能：${skills.join('、')}`,
        ...(isOfficial ? [appearance && `标志外貌：${appearance}`,
          personality && `性格与撕裂感：${personality}`, voice && `说话口吻：${voice}`] :
          personRows(rawDurge, 'companion', ['gender', 'entryMode', 'race', 'subrace', 'className', 'subclass'])),
        cfg?.abilityBoundaries?.[isOfficial ? 'official' : 'custom'],
        ...anchors,
        rawDurge.entryMode === '未招募' && darkUrgeRecruitmentTask(cfg, name),
      ].filter(Boolean);
      const keys = [...new Set([name, '邪念', '斯凯勒里塔斯', '费尔', ...(isOfficial ? ['白龙裔'] : [])])];
      entries.push({
        comment: `[mvu_plot][隐藏同伴] 邪念·${name}`,
        content: literal(rows.join('\n')),
        key: constant ? [] : keys,
        constant, disable: false, scanDepth: 2, preventRecursion: true, excludeRecursion: true,
        matchWholeWords: false, probability: 100, useProbability: true,
      });
    }
  }
  return entries;
}

function upsertOpeningWorldbook(book, additions) {
  const entries = { ...book.entries };
  let uid = Math.max(-1, ...Object.keys(entries).map(Number).filter(Number.isInteger),
    ...Object.values(entries).map(entry => entry.uid).filter(Number.isInteger));
  for (const patch of additions) {
    const existing = Object.entries(entries).find(([, row]) => row.comment === patch.comment);
    const key = existing ? existing[0] : String(++uid);
    entries[key] = { uid, displayIndex: uid, keysecondary: [], order: 100, position: 0, role: 0, selective: false,
      ...existing?.[1], ...patch };
  }
  return { ...book, entries };
}

async function writeOpeningWorldbook({ additions, choiceEnabled, helper, host, parent, isCurrent, fetcher = globalThis.fetch }) {
  const settingChoice = typeof choiceEnabled === 'boolean';
  if (!additions.length && !settingChoice) return '';
  const hint = settingChoice ? ' 可在 HUD「世界与势力」中查看或切换 BG3 选择栏。' : '';
  const required = [helper.getCharWorldbookNames, host?.loadWorldInfo, host?.saveWorldInfo, host?.getRequestHeaders];
  if (required.some(method => typeof method !== 'function')) return '缺少世界书读写接口，开局设置未同步。' + hint;
  let name;
  try { name = helper.getCharWorldbookNames('current')?.primary; }
  catch { return '无法读取当前角色的主世界书绑定。' + hint; }
  if (!name) return '当前角色未绑定主世界书，开局设置未同步。' + hint;
  const pending = parent[Symbol.for('bg3-tabletop-mvu.worldbook-saves')] ??= new Set();
  if (pending.has(name)) return '主世界书正在保存，开局设置未同步。' + hint;
  pending.add(name);
  try {
    const book = await host.loadWorldInfo(name);
    if (!book?.entries || !isCurrent() || helper.getCharWorldbookNames('current')?.primary !== name) {
      return '无法读取当前角色的主世界书，开局设置未同步。' + hint;
    }
    const target = openingWorldbookEntries[2];
    const updated = additions.length ? upsertOpeningWorldbook(book,additions) : book;
    const withChoice = settingChoice ? setWorldbookEntryEnabled(updated,target,choiceEnabled) : undefined;
    const next = withChoice ?? updated;
    if (next === book) return settingChoice && !withChoice ? '主世界书缺少 BG3 选择栏条目。' + hint : '';
    await host.saveWorldInfo(name,next,true);
    const stored = await readSavedWorldbook(host,name,fetcher);
    if (!stored) return '未能回读主世界书确认开局设置。' + hint;
    if (typeof CustomEvent === 'function') {
      parent.dispatchEvent?.(new CustomEvent('bg3-tabletop-mvu:worldbook-saved',{detail:{name,book:stored}}));
    }
    const verified = additions.every(patch => Object.values(stored.entries ?? {}).some(entry =>
      entry.comment === patch.comment && entry.content === patch.content && entry.constant === patch.constant && entry.disable === false &&
      JSON.stringify(entry.key) === JSON.stringify(patch.key)));
    const peopleNotice = !verified ? '部分人物条目未获回读确认。' :
      additions.length ? `已写入或更新 ${additions.length} 条主世界书人物条目。` : '';
    const choiceNotice = settingChoice && isWorldbookEntryEnabled(findWorldbookEntry(stored,target)[1]) !== choiceEnabled ?
      'BG3 选择栏设置未获回读确认。' + hint : '';
    return peopleNotice + choiceNotice;
  } catch {
    return '主世界书开局设置保存未确认。' + hint;
  } finally {
    pending.delete(name);
  }
}

const mvuChannelTitle = '[config_override]';
const mvuInlineChannel = '随AI输出';
const mvuExtraChannel = '额外模型解析';

function mvuChannelDocument(book) {
  const matches = Object.entries(book?.entries ?? {}).filter(([,entry]) =>
    entry.disable === true && entry.comment?.trim().toLowerCase() === mvuChannelTitle);
  if (matches.length > 1) throw new Error('绑定书有多条 MVU 配置。请先在 MVU 设置中处理重复条目。');
  const [key, entry] = matches[0] ?? [];
  const config = entry ? JSON.parse(entry.content) : {};
  if (!config || typeof config !== 'object' || Array.isArray(config) ||
      ('额外模型解析配置' in config && (!config.额外模型解析配置 ||
        typeof config.额外模型解析配置 !== 'object' || Array.isArray(config.额外模型解析配置)))) {
    throw new Error('绑定书的 MVU 配置格式无效。请先在 MVU 设置中修正。');
  }
  return {key,entry,config};
}

function bookMvuChannel(book, settings) {
  return mvuChannelDocument(book).config.更新方式 ?? settings?.更新方式 ?? mvuInlineChannel;
}

function setBookMvuChannel(book, channel) {
  const {key,entry,config} = mvuChannelDocument(book);
  const uid = entry?.uid ?? Math.max(-1,...Object.keys(book.entries).map(Number).filter(Number.isFinite)) + 1;
  const content = JSON.stringify({
    ...config,
    更新方式:channel,
    额外模型解析配置:{...config.额外模型解析配置,启用自动请求:channel === mvuExtraChannel},
  },null,2);
  const target = {uid,comment:mvuChannelTitle,disable:true,key:[],keysecondary:[],selective:true,
    constant:false,order:100,position:1,depth:4,role:0,scanDepth:2,probability:100,useProbability:true,
    preventRecursion:true,excludeRecursion:true,matchWholeWords:false};
  return {...book,entries:{...book.entries,[key ?? uid]:{...target,...entry,content}}};
}

function sharedMvuWorldbook(host, api, name) {
  if (!Array.isArray(host?.characters) || !api?.getCharWorldbookNames || !api?.getGlobalWorldbookNames)
    return '当前宿主无法查清世界书绑定范围。';
  if (api.getGlobalWorldbookNames().includes(name)) return '这本书也作为全局世界书启用。请先为本卡单独绑定一份。';
  for (const [index,character] of host.characters.entries()) {
    if (String(index) === String(host.characterId) || !character?.avatar) continue;
    const {primary,additional} = api.getCharWorldbookNames(character.avatar);
    if (primary === name || additional.includes(name)) return '这本书也绑定给了其他角色。请先为本卡单独绑定一份。';
  }
  return '';
}

// Read-only diagnostic; receives only current-character host APIs.
async function probeMainBook({binding, listNames, host, valid}) {
  if (typeof binding !== 'function' || typeof host?.loadWorldInfo !== 'function')
    return {state:'interface', message:'读取接口不可用：确认酒馆支持读取世界书，且酒馆助手已启用；重载页面后重新检测。'};
  let name;
  try {
    const result=binding('current');
    if (!result || typeof result !== 'object' || !('primary' in result) ||
        (result.primary != null && typeof result.primary !== 'string')) throw new Error('invalid binding response');
    name=result.primary?.trim();
    if (!name) return {state:'unbound', message:'未绑定主世界书：在酒馆角色编辑页导入卡内世界书，并设为此角色的主世界书。不要只设为全局或附加世界书。'};
    const book=await host.loadWorldInfo(name);
    if (!book?.entries || typeof book.entries !== 'object') throw new Error('invalid worldbook response');
    // SillyTavern may return {entries:{}} for a missing file, not an HTTP error.
    if (!Object.keys(book.entries).length) {
      const names = typeof listNames === 'function' ? await listNames() : undefined;
      if (!Array.isArray(names) || !names.includes(name)) throw new Error('empty/absent worldbook');
    }
    if (!valid(book)) return {state:'wrong', name, message:'已绑定「'+name+'」，但不是这张 1.3 的主世界书，或缺少关键条目。请换绑 1.3 自带的世界书，不要覆盖其他角色卡正在共用的书。'};
    return {state:'ready', name, book, message:'主世界书：'+name+'（1.3 已识别）'};
  } catch {
    return {state:'failed', name, message:name?'读取失败：已绑定「'+name+'」，但酒馆未能读出内容。确认世界书仍存在，重新载入或换绑后再检测。':'读取失败：酒馆未返回此角色的绑定信息。请重新打开角色，再检测。'};
  }
}
function isBg3MvuBook(book) {
  const entries = Object.values(book?.entries ?? {});
  return entries.some(e => e?.comment === '[版本标记] 请勿修改' && e.content?.trim() === "bg3-tabletop-mvu-1.3.0") &&
    ['[状态投影] 当前跑团状态','[mvu_update][mvu_plot] 变量最小更新核心'].every(title =>
      entries.some(e => e?.comment === title && typeof e.content === 'string' && e.content.trim().length > 0));
}

const updateCoreTitle = '[mvu_update][mvu_plot] 变量最小更新核心';
const updateSceneTitles = ['战斗、检定与遭遇更新','装备、炼金、休整与资产更新','同伴、任务、势力与地图探索'];
const bg3UpdateEntries = new Map([
  [updateCoreTitle,[1004,'WB-CORE-04']],
  ...updateSceneTitles.map((title,index) => [
    '[mvu_update][mvu_plot][场景] '+title,[1010+index,'WB-CORE-04'+'ABC'[index]],
  ]),
]);

function matchesBg3MvuEntry(entry, uid, sourceId) {
  const id = entry.source_id ?? entry.extensions?.source_id ?? entry.extra?.source_id;
  return id ? id === sourceId : Number(entry.uid) === uid;
}

function routeBg3MvuEntries(lores, book, channel) {
  if (channel !== mvuExtraChannel) return;
  for (const [index,entry] of (lores.characterLore ?? []).entries()) {
    if (entry.world !== book || entry.disable) continue;
    const update = bg3UpdateEntries.get(entry.comment);
    if (update && matchesBg3MvuEntry(entry,...update)) {
      lores.characterLore[index] = {...entry,comment:entry.comment.replace('[mvu_plot]','')};
      continue;
    }
    if (matchesBg3MvuEntry(entry,1001,'WB-CORE-01') &&
        entry.comment === '[mvu_plot][系统] 博德之门3 跑团DM口径与检定规则') {
      lores.characterLore[index] = {...entry,content:entry.content.replace(
        /\n+【(?:参战单位补丁格式|地图登记)】[\s\S]*?(?=\n\n|$)/g,'')};
    }
    if (matchesBg3MvuEntry(entry,1009,'WB-CORE-09') &&
        entry.comment === '[mvu_plot][可选] BG3 对话与行动选择栏') {
      lores.characterLore[index] = {...entry,content:entry.content.replace(
        '每次叙事正文收尾之后、`\x3cUpdateVariable>` 块之前，','每次叙事正文收尾之后，')};
    }
  }
}

function normalizeBg3MvuReply(message, channel) {
  const updates = /\x3cUpdateVariable\b[^>]*>((?:(?!\x3c\/?UpdateVariable\b)[\s\S])*)\x3c\/UpdateVariable\s*>/gi;
  if (channel === mvuExtraChannel) return message.replace(updates,'').trimEnd();
  const blocks = [...message.matchAll(updates)];
  if (blocks.length < 2) return message;
  const keep = blocks.find(block => {
    const json = block[1].match(/\x3cJSONPatch\b[^>]*>([\s\S]*?)\x3c\/JSONPatch\s*>/i)?.[1];
    try { return json && Array.isArray(JSON.parse(json)); } catch { return false; }
  }) ?? blocks[0];
  return message.replace(updates,(block,body,offset) => offset === keep.index ? block : '').trimEnd();
}

const svgNamespace = 'http://www.w3.org/2000/svg';
const classEmblems = {
  邪术师: ['violet', 'M6 5c0 4 2 5 5 6L8 7m18-2c0 4-2 5-5 6l3-4M6 17q10-12 20 0-10 11-20 0Z M16 13l2 4-2 4-2-4Z'],
  战士: ['gold', 'M10 20 5 6l6 3 10 13m1-2 5-14-6 3-10 13M8 23l5-4m6 0 5 4M13 14l3-1 3 1v5l-3 3-3-3Z M9 24l-2 2m16-2 2 2'],
  圣武士: ['gold', 'M11 12l-7-5 2 7 5 3m10-5 7-5-2 7-5 3M10 11l6-3 6 3v8l-6 7-6-7Z M16 5v15m-3-7h6'],
  法师: ['blue', 'M16 5 26 23H6Zm0 22L6 9h20Z M16 10l1.5 4.5L22 16l-4.5 1.5L16 22l-1.5-4.5L10 16l4.5-1.5Z'],
  牧师: ['gold', 'M16 4v4m0 16v4M4 16h4m16 0h4M7 7l3 3m12 12 3 3m0-18-3 3m-12 12-3 3M16 8a8 8 0 1 1 0 16 8 8 0 1 1 0-16Zm0 4 3 4-3 4-3-4Zm0 8v7'],
  游荡者: ['violet', 'M6 5l8 3 8 11-3 3L8 14Zm20 0-8 3-8 11 3 3 11-8ZM17 23l6-6m-14 0 6 6m5-3 5 5m-13-5-5 5'],
  野蛮人: ['red', 'M16 4v23M15 9 6 6l-2 8 11 4m2-9 9-3 2 8-11 4M10 22l-3-2 1 5 4 2m10-5 3-2-1 5-4 2'],
  游侠: ['green', 'M8 5c17 3 17 19 0 22l8-11Z M5 16h22m-5-4 5 4-5 4m-13-4-3-3m3 3-3 3'],
  吟游诗人: ['violet', 'M22 5l4 2-8 10c1 2 1 5-1 7-3 4-7 4-10 1-3-3-2-7 1-10 2-2 5-2 7-1ZM11 21 23 7m-7 13a2 2 0 1 1-4 0 2 2 0 0 1 4 0m10-6v6l-3 1m-13-14 1-3 1 3 3 1-3 1-1 3-1-3-3-1Z'],
  术士: ['red', 'M10 21 4 15l2-8 6 5 4-7 4 7 6-5 2 8-6 6M16 12c1 4 5 5 5 9a5 5 0 0 1-10 0c0-2 2-4 3-4l1 2Z'],
  德鲁伊: ['green', 'M11 5c-5 4-5 11-2 15 3 5 9 7 14 2-7 1-13-7-9-14M16 23c0-7 5-11 10-11 0 6-3 11-10 11Zm0 0 6-7m-13-4L5 9m5 0L9 5'],
  武僧: ['gold', 'M16 5a11 11 0 1 1 0 22 11 11 0 1 1 0-22Zm0 0c5 0 6 10 0 11s-6 11 0 11M16 10v1m0 10v1M8 17l2 2m12-5 2-2'],
  奇械师: ['blue', 'M13 5h6l1 4 4-1 3 5-3 3 3 3-3 5-4-1-1 4h-6l-1-4-4 1-3-5 3-3-3-3 3-5 4 1Zm-1 11 4 4 6-6m-4 0 2-4 2 4 3-1'],
  血猎手: ['red', 'M18 5c2 9-11 12-8 21-7-6-4-18 8-21Zm2 2 5-1-1 5-13 13m6-7 4 4M20 19c1 2 3 4 3 6a3 3 0 0 1-6 0c0-2 2-4 3-6Z'],
  灵能师: ['violet', 'M6 16q10-12 20 0-10 12-20 0ZM16 10c5 3 5 9 0 12-5-3-5-9 0-12Zm0 3 1 3-1 3-1-3ZM5 16a11 11 0 0 1 5-9m12 18a11 11 0 0 0 5-9'],
  地狱骑士: ['red', 'M7 5c-1 5 1 7 4 8l5-3 5 3c3-1 5-3 4-8l-6 4h-6ZM8 12l3 9 5 5 5-5 3-9M12 16l4 2 4-2m-4 2v4M5 21l3 3-2 3-3-3m21 0 3-3 2 3-3 3'],
  死灵领主: ['green', 'M8 9l4 2 4-6 4 6 4-2-2 9-6 4-6-4Zm5 5v2m6-2v2m-4 3h2m-4 8L25 15q3-6 1-8-5 0-9 4m-4 16 6-6'],
  枪手: ['gold', 'M5 7h5l13 13-4 4-3-3 2-2L6 9Zm22 0h-5L9 20l4 4 3-3-2-2L26 9ZM16 6v4m0 14v3M6 16h4m12 0h4'],
  default: ['gold', 'M16 4 18 9h-4Zm0 5 6 3v8l-6 6-6-6v-8Zm0 4v8m-3-4h6M5 16h3m16 0h3'],
};
const themeEmblems = {
  自建塔夫: ['gold', 'M16 5l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z M16 10v12m-6-6h12'],
  自建邪念: ['red', 'M16 6a9 9 0 0 1 9 9c0 4-2 5-5 6v5h-8v-5c-3-1-5-2-5-6a9 9 0 0 1 9-9Zm-4 8v3m8-3v3m-4 2v2m-1 2v3m2-3v3'],
  原作起源: ['gold', 'M7 11l5 4 4-8 4 8 5-4-3 12H10Zm3 8h12m-8-2 2-3 2 3'],
  平衡跑团: ['gold', 'M16 6v19m-6 0h12M7 11h18m-17 0-4 8h8Zm16 0-4 8h8Z'],
  硬核战术与规则: ['red', 'M7 5l8 3 11 13-4 4L9 14Zm18 0-7 3-4 5m-3 4-5 5 4 4 6-6m3 0 5-5M7 18l6 6'],
  同伴羁绊与角色扮演: ['green', 'M16 25 7 17c-5-5 3-11 8-5l1 1 1-1c5-6 13 0 8 5Zm0-12c0-4 4-7 7-5m-13 6c-3-2-5 1-3 3'],
  暗黑高危剑湾: ['violet', 'M7 24c7-6 0-13 10-14l3-5 2 5 5 2-6 3-2 5Zm9-10 3-1m-9 9 6-5'],
  prologue_nautiloid: ['red', 'M24 11c4 8-5 15-12 11-5-3-4-10 1-11 4-1 7 3 5 6-1 2-5 2-5-1M10 21l-5 6m9-4-1 5m5-5 3 3M7 14 5 10l3 1 2-5 3 4m6-2 3-4 1 5 4-1-2 5'],
  crash_beach: ['violet', 'M5 20l6-11 4 8 5-10 7 13-7-2-4 4-4-3ZM5 25q4-3 8 0t8 0 6 0'],
  act1_camp: ['red', 'M16 5c1 4 7 7 7 12a7 7 0 0 1-14 0c0-2 2-5 3-6l2 5c1-3 2-6 2-11Zm-7 18 14 4m0-4L9 27'],
  custom_start: ['blue', 'M16 5a11 11 0 1 1 0 22 11 11 0 1 1 0-22Zm6 5-4 8-8 4 4-8Z M5 16h3m16 0h3'],
  血亲家人: ['gold', 'M16 24 8 17a5 5 0 0 1 8-6 5 5 0 0 1 8 6Z'],
  师长与宗主: ['blue', 'M6 8q5-2 10 2 5-4 10-2v15q-5-2-10 2-5-4-10-2Zm10 2v15'],
  挚友与旧爱: ['green', 'M7 13a4 4 0 1 1 8 0 4 4 0 1 1-8 0Zm10 0a4 4 0 1 1 8 0 4 4 0 1 1-8 0ZM5 24q6-8 12 0m-2 0q6-8 12 0'],
  宿敌与债主: ['red', 'M8 24 23 9m-7-1 8 8M7 8l17 17M7 17l9-10'],
  势力联系人: ['violet', 'M16 6l9 5v10l-9 5-9-5V11Zm0 0v20m-9-15 18 10m0-10L7 21'],
};

function emblem(definitions, key, doc) {
  const known = Object.hasOwn(definitions, key);
  const [tone, design] = known ? definitions[key] : classEmblems.default;
  const svg = doc.createElementNS(svgNamespace, 'svg');
  for (const [attribute, value] of Object.entries({
    viewBox: '0 0 32 32', class: 'rpg-icon', 'data-tone': tone, 'data-emblem': known ? key : 'default',
    'aria-hidden': 'true', focusable: 'false', fill: 'none', stroke: 'currentColor',
    'stroke-width': '1.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  })) svg.setAttribute(attribute, value);
  const ring = doc.createElementNS(svgNamespace, 'path');
  ring.setAttribute('d', 'M13 2h6l2 2h4l5 5v4l2 3-2 3v4l-5 5h-4l-2 2h-6l-2-2H7l-5-5v-4l-2-3 2-3V9l5-5h4Z');
  ring.setAttribute('opacity', '.32');
  const symbol = doc.createElementNS(svgNamespace, 'path');
  symbol.setAttribute('d', design);
  svg.append(ring, symbol);
  return svg;
}

function createClassIcon(name = '', doc = document) {
  return emblem(classEmblems, name.split('（')[0].trim(), doc);
}

function createThemeIcon(key, doc = document) {
  return emblem(themeEmblems, key, doc);
}

const portraitLimit = 60 * 1024;
const portraitPrefix = /^data:image\/(?:webp;base64,UklGR|jpeg;base64,\/9j\/)[A-Za-z0-9+/]*={0,2}$/;

function cleanPortrait(value) {
  if (typeof value !== 'string') return '';
  const dataLength = value.length - value.indexOf(',') - 1;
  return dataLength <= portraitLimit * 4 / 3 && portraitPrefix.test(value) ? value : '';
}

function openingChatKey(host) {
  const chat = host?.getCurrentChatId?.();
  const owner = host?.groupId ? `group:${host.groupId}` : host?.characters?.[host.characterId]?.avatar;
  return chat && owner ? `${encodeURIComponent(owner)}:${encodeURIComponent(chat)}` : null;
}

function openingStorageKey(chatKey) {
  return `bg3-tabletop-mvu:opening-draft:v1:${chatKey}`;
}

function companionPortrait(name, actor, chapter, facts) {
  if (name==='dark-urge') return '';
  return bg3RememberPortrait(bg3Portrait.urls(bg3Portrait.id(name),Object.hasOwn(portraits,name)?portraits[name]:'',bg3Portrait.custom(host,name),actor,chapter,facts));
}

function originPortrait(mode, origin, actor, chapter, facts) {
  return mode === '原作起源' ? companionPortrait(origin,actor,chapter,facts) : '';
}

const originSkins = new Map([
  ['影心', 'shadowheart'],
  ['盖尔', 'gale'],
  ['阿斯代伦', 'astarion'],
  ['莱埃泽尔', 'laezel'],
  ['威尔', 'wyll'],
  ['卡菈克', 'karlach'],
]);

function originSkin(mode, origin) {
  if (mode === '自建邪念') return 'dark-urge';
  return (mode === '原作起源' && originSkins.get(origin)) || 'tav';
}

const bg3LegacyTerms = new Map(Object.entries({
  "次级幻象": "初级幻影",
  "次级幻影": "初级幻影",
  "恶言相加": "恶毒嘲笑",
  "定身类人": "人类定身术",
  "援助术": "支援术",
  "灵体卫士": "精魂守卫",
  "次元门": "任意门",
  "英雄宴": "英雄盛宴",
  "高级治疗药水": "高等治疗药水",
  "解毒剂": "抗毒剂",
  "轰雷剑": "轰鸣剑",
  "颤栗之触": "冻寒之触",
  "击退魔爆": "斥力魔爆",
  "千面易容": "千面之脸",
  "孪生法术": "成双法术",
  "精妙法术": "精细法术",
  "瞬发法术": "快速法术",
  "快速法术（超魔·3级）": "快速法术（超魔）",
  "毒气喷涌": "毒气喷溅",
  "法师护甲": "魔法护甲",
  "镜影术": "镜像术",
  "加速术": "加速",
  "杂技": "体操",
  "高等精灵": "高精灵",
  "高等半精灵": "半高精灵",
  "木半精灵": "半木精灵",
  "卓尔半精灵": "半卓尔",
  "席尔德琳卓尔": "席德瑞恩卓尔",
  "蛮荒之心": "荒蛮之心",
  "幽域追踪者": "幽域追猎者",
  "风暴术法": "风暴术士",
  "阿斯摩蒂尔斯血脉": "阿斯蒙蒂斯提夫林",
  "墨菲斯托费勒斯血脉": "梅菲斯特提夫林",
  "扎瑞尔血脉": "扎瑞尔提夫林",
  "战斗铁匠": "战地匠师",
  "炼金术师": "炼金师",
  "猫头鹰人": "枭人",
  "艾拉科克拉鹰人": "鸟羽人",
  "卡拉什塔": "离梦人",
  "荒野兽化人": "化兽者",
  "萨堤尔": "半羊人",
  "哈拉尼尔": "哈籁尼尔",
  "学者": "智者",
  "勇士": "冠军勇士",
  "迅捷药水": "速度药水",
  "寒冷之触": "冻寒之触",
  "冰冻射线": "冷冻射线",
  "彩球术": "繁彩球",
  "阿加西斯之铠": "艾嘉西斯之铠",
  "寻获魔宠": "获得魔宠",
  "蛊惑影响": "诱导话术",
  "雷鸣斩": "雷鸣打击",
  "反击架势": "反击",
  "造水 / 枯水术": "造水/枯水术",
  "迷踪步": "迷踪步（2环）",
  "迷踪步（拓展/血脉习得）": "迷踪步（2环）",
  "侦测魔法 / 鉴定术": "侦测魔法与鉴定（房规合并）",
  "强效紫毒涂油": "强效紫毒涂油（房规）",
  "地狱叱喝": "炼狱叱喝",
  "神导术（检定神技）": "神导术",
  "恶言相加（辱骂减敌命中）": "恶毒嘲笑",
  "猫头鹰人 / 鹰人": "枭人 / 鸟羽人",
  "猫人": "斑猫人",
  "灵能卡拉什塔 / 变形兽人": "离梦人 / 化兽者",
  "萨堤尔 / 人马": "半羊人 / 人马",
  "原体蛇人": "蛇人",
  "软泥人": "流浆体",
  "费尔伯格": "费尔伯格人",
  "哈多齐滑翔猿": "鼯猴人",
  "特里同": "梭螺鱼人",
  "四季精灵": "雅灵",
  "影精灵": "影灵",
  "残魂宗主": "遗神邪术师",
  "残魂宗主（Arcana Unleashed 2026）": "遗神邪术师（遗神契主 · Arcana Unleashed 2026）"
}));

function canonicalBg3Term(label) {
  const exact = bg3LegacyTerms.get(label);
  if (exact) return exact;
  const suffix = label.indexOf('（');
  if (suffix < 0) return label;
  const base = bg3LegacyTerms.get(label.slice(0,suffix));
  return base ? base + label.slice(suffix) : label;
}

// Verified display names. Do not use these as keys when reading or writing saves.
// BG3 game localization: jimbozhang/bg3-wiki-zh, resource/String
const bg3DisplayTerms = new Map(Object.entries({
  '伊尔马特':'伊尔梅特',
  '克兰沃':'凯兰沃',
  '拉杜格尔':'拉杜格',
  '悠达拉':'悠妲拉',
  '西凡纳斯':'西凡那斯',
  '西凡纳斯神像':'西凡那斯神像',
  '耶格':'耶各',
  '元素裔':'元素后裔',
  '费尔伯格人':'隐逸巨人',
  '费尔伯格':'隐逸巨人',
  '肯库鸦人':'天狗',
  '米诺陶牛头人':'牛头人',
  '邪魔宗主':'邪魔',
  '受祟者':'邪念缠身',
  '魔导学徒':'魔法学徒',
  '元素行家':'元素导师',
  '隐身药水':'隐形药水',
  '强效治疗药水':'高等治疗药水',
  '羽落药水':'羽落术药水',
  '山丘巨人之力药剂':'山丘巨人力量灵药',
  '火焰抗性药剂':'火焰抗性灵药',
  '定身类人卷轴':'人类定身术卷轴',
  '强酸腐蚀瓶':'强酸瓶',
  '圣水瓶':'圣水',
  '疾风步与拨挡飞矢':'飞檐走壁与拨挡飞弹',
  '吟游诗人激励':'诗人激励',
  '易容化妆盒':'伪装工具箱',
  '油脂瓶与炼金火':'油脂瓶与炼金火焰',
  '铁蒺藜与滚珠袋':'蒺藜与金属滚珠袋',
  '冰霜箭矢组':'寒冰箭组',
  '雷鸣击退箭矢组':'轰雷箭组',
  // Larian's simplified-Chinese Patch 8 announcement (the display qualifier keeps the tabletop source).
  '咒剑宗主':'咒剑',
  '咏刃学派':'剑歌',
  '浪客/剑客':'风流剑客',
  '群聚守护者':'集群牧者',
  '魅惑学院':'迷惑学院',
  '暗影魔法':'幽影魔法',
  // Tabletop fallback (from Sheepy's public 5e glossary in simplified Chinese).
  // Sheepy 5e EN–ZH glossary, Goddess Fantasy
  '侦测魔法':'侦察魔法',
  '侦测魔法与鉴定':'侦察魔法与鉴定',
  '侦测魔法卷轴':'侦察魔法卷轴',
  '战地急救药包':'战地治疗工具',
  '草药师采药囊':'草药工具',
}));

function displayBg3Term(value) {
  if (typeof value !== 'string') return value;
  // Preserve delimiters and disambiguators. Never replace substrings inside free-form prose.
  return value.split(/( · |、|：|；|\n| \/ | — | \+ | ×|\s[+−-]\d+)/).map((part,i) => {
    if (i % 2 || !part) return part;
    const exact = bg3DisplayTerms.get(part);
    if (exact) return exact;
    const qualifier = part.indexOf('（');
    if (qualifier <= 0) return part;
    const translated = bg3DisplayTerms.get(part.slice(0,qualifier));
    return translated ? translated + part.slice(qualifier) : part;
  }).join('');
}

const freeMulticlass = '自由兼职（BG3 原版）';
const strictMulticlass = '5e 严格兼职（主属性 ≥ 13）';
const pendingLevelNotes = 'bg3_pending_levelup_notes';
const growthDefaultCap = 20;
function growthLevelLimit(rules) {
  const cap = rules?.maxLevel;
  if (Number.isInteger(cap) && cap >= 1 && cap <= 100 && rules.xpTable?.length === cap) return cap;
  return growthDefaultCap;
}
function growthProficiency(level) {
  const safeLevel = Number.isFinite(level) ? Math.max(1, Math.min(20, Math.trunc(level))) : 1;
  return 2 + Math.floor((safeLevel - 1) / 4);
}
const baseExperience = () => ({ 当前经验:0, 升级所需经验:300, 可用升级:0 });

function totalClassLevels(classes) {
  return Object.values(classes).reduce((sum, career) => sum + career.等级, 0);
}

const bg3ClassCanonicalAliases={"游荡者":{"瘟疫医生（Grim Hollow）":"瘟疫医生（本卡改编）","瘟疫医生":"瘟疫医生（本卡改编）"},"野蛮人":{"元素道途 · 增强萨满（D&D×WoW 2026）":"元素道途 · 元素萨满","元素道途 · 增强萨满":"元素道途 · 元素萨满","元素萨满":"元素道途 · 元素萨满","灵卫道途 · 萨满（D&D×WoW 2026）":"灵卫道途 · 增强萨满（本卡改编）","精魂守卫道途（UA 2025）":"灵卫道途 · 增强萨满（本卡改编）","灵卫道途 · 萨满":"灵卫道途 · 增强萨满（本卡改编）","精魂守卫道途":"灵卫道途 · 增强萨满（本卡改编）","灵卫道途 · 增强萨满":"灵卫道途 · 增强萨满（本卡改编）","增强萨满":"灵卫道途 · 增强萨满（本卡改编）"},"武僧":{"醉拳宗（XGE）":"秘酿宗 · 酒仙（本卡改编）","秘酿宗 · 酒仙（D&D×WoW 2026）":"秘酿宗 · 酒仙（本卡改编）","醉拳宗":"秘酿宗 · 酒仙（本卡改编）","秘酿宗 · 酒仙":"秘酿宗 · 酒仙（本卡改编）","酒仙":"秘酿宗 · 酒仙（本卡改编）"}};

function bg3ClassCanonicalSubclass(className,subclass){
 if(typeof className!=='string'||typeof subclass!=='string'||!Object.hasOwn(bg3ClassCanonicalAliases,className))return subclass;
 const rows=bg3ClassCanonicalAliases[className],raw=subclass.trim();
 return Object.hasOwn(rows,raw)?rows[raw]:subclass;
}
function bg3ClassCanonicalLevels(careers){
 if(!careers||typeof careers!=='object')return careers;
 let out=careers;
 for(const [name,row] of Object.entries(careers)){
  const next=bg3ClassCanonicalSubclass(name,row?.子职);
  if(next!==row?.子职){
   if(out===careers)out={...careers};
   out[name]={...row,子职:next};
  }
 }
 return out;
}
function bg3ClassCanonicalActor(actor,rebuildLabel=false){
 if(!actor)return actor;
 const levels=bg3ClassCanonicalLevels(actor.职业等级);
 if(levels===actor.职业等级)return actor;
 return {...actor,职业等级:levels,...(rebuildLabel?{职业与子职:careerSummary(levels)}:{})};
}
function bg3ClassCanonicalState(state){
 if(!state?.主角)return state;
 const main=bg3ClassCanonicalActor(state.主角,true);
 const original=state.同伴档案;
 let companions=original;
 for(const [id,actor] of Object.entries(original??{})){
  const next=bg3ClassCanonicalActor(actor);
  if(next!==actor){
   if(companions===original)companions={...original};
   companions[id]=next;
  }
 }
 return main===state.主角&&companions===original?state:{...state,主角:main,同伴档案:companions};
}


function careerSummary(classes) {
  return Object.entries(classes).map(([name, career]) =>
    name + ' ' + career.等级 + (career.子职 ? '（' + career.子职 + '）' : '')).join(' / ');
}

function partyCanProgress(person) {
  return person.位置 === '在队' || person.位置 === '营地';
}

function xpThreshold(level, rules) {
  return rules.xpTable.find(item => item.level === level)?.nextXp ?? 0;
}

function settleExperience(actor, rules) {
  const levelLimit = growthLevelLimit(rules);
  const old = actor.经验 ?? baseExperience();
  let remaining = old.当前经验;
  let pending = Math.min(old.可用升级, Math.max(0, levelLimit - actor.等级));
  let threshold = xpThreshold(actor.等级 + pending, rules);
  while (threshold > 0 && remaining >= threshold && actor.等级 + pending < levelLimit) {
    remaining -= threshold;
    pending++;
    threshold = xpThreshold(actor.等级 + pending, rules);
  }
  if (actor.经验 && remaining === old.当前经验 && pending === old.可用升级 && threshold === old.升级所需经验) return actor;
  return { ...actor, 经验:{ 当前经验:remaining, 升级所需经验:threshold, 可用升级:pending } };
}

function settlePartyExperience(state, rules) {
  const player = settleExperience(state.主角,rules);
  const party = Object.entries(state.同伴档案);
  const companions = party.map(([name, actor]) => [name, partyCanProgress(actor) ? settleExperience(actor,rules) : actor]);
  if (player === state.主角 && companions.every(([,actor],i) => actor === party[i][1])) return state;
  return { ...state, 主角:player, 同伴档案:Object.fromEntries(companions) };
}

const scenePeriods = ['清晨','午后','黄昏','夜晚','营地长休'];
const sceneClockPattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const datePattern = /^(?:戴尔历\s*)?(?:\d{3,4}年(?:\s*\d{1,2}月\s*\d{1,2}[日号])?|\d{4}-\d{2}-\d{2})/;
const fullDatePattern = /^(?:\d{4}-\d{2}-\d{2}|(?:戴尔历\s*)?\d{3,4}年\s*\d{1,2}月\s*\d{1,2}[日号])$/;
const relativeDayPattern = /^(?:第\s*(\d+)\s*[日天]|day\s+(\d+)\b)/i;
const emptyClock = {日期:'',钟点:'',原文:''};

function parseSceneClock(value) {
  const original = value.trim();
  const text = original.normalize('NFKC');
  const date = text.match(datePattern)?.[0] ?? '';
  const time = text.match(/(?:^|[·\sT])([01]?\d|2[0-3]):([0-5]\d)(?=$|[·\s])/);
  return {日期:date,钟点:time ? time[1].padStart(2,'0')+':'+time[2] : '',原文:original};
}

function sceneClockText(scene) {
  const clock = scene?.具体时间;
  if (!clock) return scene?.时间段 ?? '';
  return clock.钟点 || clock.原文.replace(datePattern,'').replace(relativeDayPattern,'').replace(/^[\s·]+/,'') || scene.时间段;
}

function sceneDayText(scene) {
  if (scene?.章节==='第三幕' && scene.当前地点==='守墓人重逢营地') return '战后六个月';
  if (!Number.isSafeInteger(scene?.经过天数)) return '';
  return ['第 '+scene.经过天数+' 日',scene.具体时间?.日期].filter(Boolean).join(' · ');
}

// Preserve old five-period writes. Route custom strings into the clock
// before Zod so an external timestamp cannot roll back unrelated commands.
function normalizeSceneClockCommands(commands) {
  for (let i=0; i<commands.length; i++) {
    const command=commands[i];
    if (command.reason !== 'json_patch' || typeof command.full_match !== 'string') continue;
    const {op,path,value}=JSON.parse(command.full_match);
    if (path !== '/世界与场景/时间段' || !['add','replace'].includes(op) ||
        scenePeriods.includes(value)) continue;
    const clock = typeof value === 'string' ? parseSceneClock(value) : emptyClock;
    if (!clock.原文) {
      commands.splice(i--,1);
      continue;
    }
    const clockPath='/世界与场景/具体时间';
    commands[i]={...command,type:'set',args:['["世界与场景"]["具体时间"]',JSON.stringify(clock)],
      full_match:JSON.stringify({op:'replace',path:clockPath,value:clock})};
  }
}

function explicitReplyClock(reply) {
  // Accept an actual time value from a matched start/end pair, independent
  // of the provider's tag prefix. A standalone tag does not set the clock.
  const pairs = [...reply.matchAll(/<([\w-]+)_start\s*>\s*([^<>\r\n]{1,100})\s*<\/\1_start\s*>[\s\S]*?<\1_end\s*>\s*([^<>\r\n]{1,100})\s*<\/\1_end\s*>/gi)];
  const hasTime = value => value && (value.日期 || value.钟点 || relativeDayPattern.test(value.原文));
  const end = pairs.map(([, , , value]) => parseSceneClock(value)).filter(hasTime).at(-1);
  const jump = [...reply.matchAll(/<bg3-time>\s*([^|<>\r\n]{1,100})(?:\|[^<>]*)?<\/bg3-time>/gi)].at(-1);
  const time = jump && parseSceneClock(jump[1]);
  return end ?? (hasTime(time) ? time : undefined);
}

function periodFromClock(clock) {
  const hour=Number(clock.slice(0,2));
  return hour < 5 || hour >= 20 ? '夜晚' : hour < 12 ? '清晨' : hour < 18 ? '午后' : '黄昏';
}

function nextIsoDate(date, days) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return '';
  const value=new Date(date+'T00:00:00Z');
  if (Number.isNaN(value.valueOf()) || value.toISOString().slice(0,10) !== date) return '';
  value.setUTCDate(value.getUTCDate()+days);
  return Number.isNaN(value.valueOf()) ? '' : value.toISOString().slice(0,10);
}

function shiftSceneClock(clock,days) {
  return {日期:nextIsoDate(clock?.日期 ?? '',days),钟点:'',原文:''};
}

function reconcileSceneClock(scene, before, reply = '') {
  const previous=before?.具体时间 ?? emptyClock;
  const explicit=explicitReplyClock(reply);
  const changed=scene.具体时间 && JSON.stringify(scene.具体时间) !== JSON.stringify(previous);
  let clock=changed ? {...scene.具体时间} : explicit;
  if (clock && explicit && (!changed || clock.钟点 === explicit.钟点) &&
      (!changed || !clock.原文 || explicit.原文.endsWith(clock.原文))) {
    clock={...clock,日期:clock.日期 || explicit.日期,原文:explicit.原文};
  }
  const oldDay=before?.经过天数 ?? scene.经过天数;
  let day=Math.max(scene.经过天数,oldDay);
  if (!clock) {
    if (day !== oldDay || scene.时间段 !== before?.时间段) {
      if (scene.具体时间) return {...scene,经过天数:day,具体时间:day !== oldDay
        ? shiftSceneClock(previous,day-oldDay) : {...emptyClock,日期:previous.日期}};
    }
    return scene.经过天数 === day ? scene : {...scene,经过天数:day};
  }
  if (!sceneClockPattern.test(clock.钟点)) clock.钟点='';
  const writtenDay=relativeDayPattern.exec(clock.原文);
  const explicitDay=Number(writtenDay?.[1] ?? writtenDay?.[2]);
  if (Number.isSafeInteger(explicitDay)) day=Math.max(day,explicitDay);
  const dated=fullDatePattern.test(clock.日期) && fullDatePattern.test(previous.日期);
  if (day === oldDay && dated && clock.日期 !== previous.日期) {
    const a=previous.日期.match(/\d+/g).map(Number);
    const b=clock.日期.match(/\d+/g).map(Number);
    const order=([y,m,d]) => y*10000+m*100+d;
    if (order(b)>order(a)) {
      const iso=clock.日期.includes('-') && previous.日期.includes('-');
      day+=iso ? Math.max(1,Math.round((Date.parse(clock.日期)-Date.parse(previous.日期))/86400000) || 1) : 1;
    }
  } else if (day === oldDay && !writtenDay && !dated && clock.钟点 && previous.钟点 &&
      previous.钟点 >= '18:00' && clock.钟点 < '06:00') day++;
  if (!clock.日期) clock.日期=day !== oldDay ? nextIsoDate(previous.日期,day-oldDay) : previous.日期;
  const period=clock.钟点 && scene.时间段 !== '营地长休' ? periodFromClock(clock.钟点) : scene.时间段;
  return {...scene,经过天数:day,时间段:period,具体时间:clock};
}

const sceneClockUpdateRule = '【具体时间】正文时间变才用add /世界与场景/具体时间 {"日期":"","钟点":"HH:mm","原文":""}。日期据正文，钟点24小时制，照录外部原文；晨曦四刻等未定义时刻，钟点留空。跨日按日数累加经过天数，同填已知新日期。时间段可独记；普通对话不自动加时。';

const pendingRollNote = 'bg3_pending_roll_note';
const pendingCampNote = 'bg3_pending_camp_note';
// Message numbers and swipe indexes can both be reused after a deletion/regeneration.
// Keep only a small identity stamp in chat variables, not a copy of the narrative.
function hudNoteBranch(chat, index) {
  const row = chat?.[index];
  if (!row || row.is_user || row.is_system) return null;
  const text = String(row.send_date ?? '') + ':' + (row.mes ?? '');
  let hash = 2166136261;
  for (let i=0; i<text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i),16777619);
  return index+':'+(row.swipe_id ?? 0)+':'+(hash >>> 0).toString(36);
}
const diceModes = ['常规','优势','劣势'];
function checkOutcome(d20, total, dc, actor) {
  return d20 === 20 ? '大成功' : (d20 === 1 || (d20 === 2 && hasActorTrait(actor,'trait_unlucky_dice'))) ? '大失败' : total >= dc ? '成功' : '失败';
}
function checkDie(first, second, mode) {
  return mode === '常规' ? first : mode === '优势' ? Math.max(first,second) : Math.min(first,second);
}
function rollDie(sides, cryptoApi = globalThis.crypto, random = Math.random) {
  if (!cryptoApi?.getRandomValues) return Math.floor(random() * sides) + 1;
  const value = new Uint32Array(1);
  const limit = 2 ** 32 - (2 ** 32 % sides);
  do { cryptoApi.getRandomValues(value); } while (value[0] >= limit);
  return value[0] % sides + 1;
}
function diceQueue(roll = rollDie) {
  return { 主d20:roll(20), 备d20:roll(20), 优劣势备骰:roll(20), 神导1d4:roll(4) };
}
function factionStatus(item) {
  return item.已冻结 ? '已尘埃落定' : item.进度 >= 75 ? '一触即发' : item.进度 >= 40 ? '紧张升级' : '潜流涌动';
}
const groveClock = { decision: '翠绿林地局势', rates: [[1,3,4],[4,8,10],[9,Infinity,3]] };
const firstActClocks = new Map([
  ['德鲁伊林地仪式', groveClock],
  ['地精营地集结', groveClock],
  ['散塔林会与沃金商路', { decision: '渥金火场与大公爵线索', rates: [[1,5,2],[6,Infinity,6]] }],
  ['养育间与吉斯洋基巡逻', { rates: [[1,8,2],[9,Infinity,7]] }],
]);

function updateFirstActClocks(state, days) {
  const factions = state.势力与传闻;
  if (!factions) return state;
  const scene = state.世界与场景;
  if (scene.章节 === '序章') return state;
  const choices = state.任务与剧情标记?.关键抉择 ?? {};
  const exit = choices.第一章出口结算?.trim();
  const exited = Boolean(exit && exit !== '未触发');
  if (scene.章节 !== '第一幕' && !exited) return state;
  const afterDay = scene.经过天数;
  const firstDay = afterDay - days + 1;
  const changes = {};
  for (const [name, clock] of firstActClocks) {
    const item = factions.势力暗涌[name];
    if (!item || item.已冻结) continue;
    const decision = clock.decision && choices[clock.decision]?.trim();
    const freeze = exited || Boolean(decision && !decision.includes('未决'));
    const increase = freeze ? 0 : clock.rates.reduce((total, [start, end, rate]) =>
      total + Math.max(0, Math.min(afterDay, end) - Math.max(firstDay, start) + 1) * rate, 0);
    if (!freeze && !increase) continue;
    const next = { ...item, 进度: Math.min(100, item.进度 + increase), 已冻结: freeze };
    changes[name] = { ...next, 状态: factionStatus(next) };
  }
  if (!Object.keys(changes).length) return state;
  return { ...state, 势力与传闻: { ...factions, 势力暗涌: { ...factions.势力暗涌, ...changes } } };
}

function advanceFactions(state, days) {
  return days > 0 && state.世界与场景.章节 === '第一幕' ? updateFirstActClocks(state, days) : state;
}
function advanceFactionsAfterUpdate(state, before) {
  if (!before) return state;
  const previous = before.势力与传闻?.势力暗涌 ?? {};
  const current = state.势力与传闻?.势力暗涌 ?? {};
  const clockEdited = Object.keys(previous).length !== Object.keys(current).length ||
    Object.entries(current).some(([name, item]) =>
      ['进度', '已冻结', '摘要'].some(key => previous[name]?.[key] !== item[key]));
  const days = state.世界与场景.经过天数 - before.世界与场景.经过天数;
  return updateFirstActClocks(state, clockEdited ? 0 : Math.max(0, days));
}

// Authoritative ancestry parser, mechanical racial rules, and DM/HUD projections.
// Derived purely from canonical actor fields (actor.种族 / 等级 / 六维属性) so old saves need no migration.


const wowSpecies=[{"id":"wow_dracthyr","label":"龙希尔","name":"龙希尔（Dracthyr · D&D×WoW）","kind":"龙类","size":"中型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:e6d4193a1de1ed55","facts":["【滑翔翼】被动。处于原生龙形态且未失能时，计算坠落伤害减免至多100尺，每下降1尺可水平滑翔2尺。","【天生武器(翼尾推击)】附赠动作。处于原生龙形态时，可用附赠动作以双翼或长尾发动徒手打击的推撞(Shove)选项。","【幻容形态】魔法动作。在原生龙形态与建卡时选定的类人幻容外观间切换；装备与游戏数值保持不变(生物类型仍为龙类)。","【龙翼飞行】5级；附赠动作，1次／长休。处于原生龙形态时，获得等同于步行速度(30尺)的飞行速度，持续10分钟。","幻容与原生外形仅切换形态；不变更装备、职业、变量中的种族或龙类身份。"],"branches":[],"spells":[]},{"id":"wow_draenei","label":"德莱尼","name":"德莱尼（Draenei · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":["INT","WIS","CHA"],"legacyId":"ext:ea769e391e15935c","facts":["【艾瑞达血统】血统施法，各法术长休免费1次；有合适法术位时可用法术位另施。选定一个血统，获得对应伤害抗性和角色1／3／5级的血统法术。","【英雄气概】触发，无需动作，1次／短休或长休。当你施放艾瑞达血统赋予的法术且当前没有英雄激励时，立刻获得英雄激励。"],"branches":[{"id":"wow_sub_draenei_std","label":"德莱尼（标准）","sourceName":"Draenei","aliases":["德莱尼(标准)","标准德莱尼","圣光流亡者"],"facts":["黯蚀伤害抗性。"],"spells":[{"name":"维生术","en":"Spare the Dying","level":1,"rank":0,"summary":"动作；令一个生命值为0且仍活着的目标稳定；不恢复生命值。"},{"name":"治愈真言","en":"Healing Word","level":3,"rank":1},{"name":"医疗祷言","en":"Prayer of Healing","level":5,"rank":2,"summary":"施法10分钟；30尺内至多5名能停留全程的生物各恢复2d8并获得短休效果；同一目标长休前不能再次从此法术受益。每升一环治疗+1d8（本卡按2024版改编）。"}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_lightforged","label":"光铸德莱尼","sourceName":"Lightforged","aliases":["光铸分支"],"facts":["光耀伤害抗性。"],"spells":[{"name":"圣火术","en":"Sacred Flame","level":1,"rank":0},{"name":"曳光弹","en":"Guiding Bolt","level":3,"rank":1},{"name":"支援术","en":"Aid","level":5,"rank":2}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_krokul","label":"破碎者（克罗库）","sourceName":"Krokul","aliases":["破碎者(克罗库)","破碎者"],"facts":["毒素伤害抗性。"],"spells":[{"name":"毒气喷溅","en":"Poison Spray","level":1,"rank":0},{"name":"致病射线","en":"Ray of Sickness","level":3,"rank":1,"summary":"动作；60尺，远程法术攻击，命中造成2d8毒素伤害并使目标中毒至施法者下回合结束；每升一环伤害+1d8（本卡按2024版改编）。"},{"name":"人类定身术","en":"Hold Person","level":5,"rank":2}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_manari","label":"悔罪艾瑞达（玛纳瑞）","sourceName":"Man'ari","aliases":["悔罪艾瑞达(玛纳瑞)","悔罪艾瑞达"],"facts":["火焰伤害抗性。"],"spells":[{"name":"火焰箭","en":"Fire Bolt","level":1,"rank":0},{"name":"炼狱叱喝","en":"Hellish Rebuke","level":3,"rank":1},{"name":"黑暗术","en":"Darkness","level":5,"rank":2}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"}],"spells":[]},{"id":"wow_dwarf","label":"矮人（艾泽拉斯）","name":"矮人（艾泽拉斯）","kind":"类人生物","size":"中型","speed":30,"darkvision":120,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":"bg3_dwarf","verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":null,"facts":["【矮人韧性】被动。毒素伤害抗性；对抗中毒状态的豁免具有优势。","【矮人坚韧】被动，按角色总等级。最大生命值+1，此后每次升级最大生命值额外+1。","【石艺(震颤感知)】附赠动作，熟练加值次／长休。接触石质表面时获得60尺震颤感知，持续10分钟。"],"branches":[],"spells":[]},{"id":"wow_earthen","label":"土灵","name":"土灵（Earthen · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":120,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:7a50654fd135114a","facts":["【艾泽里特涌动】攻击动作中替换一次攻击，熟练加值次／长休。15尺锥形：选定目标恢复等量生命值，其余目标敏捷豁免，失败受等量光耀伤害，成功减半。 替换一次攻击；敏捷豁免DC=8＋体质调整值＋熟练加值；伤害／治疗骰1d10，角色5／11／17级分别为2／3／4d10。","【土灵韧性】被动。毒素抗性且对抗中毒豁免具有优势。","【摄取矿物】被动。不会因营养不良(malnutrition)获得力竭。","【静谧冥思】被动，短休。短休消耗生命骰回血时，每颗生命骰额外+1 生命值。"],"branches":[],"spells":[]},{"id":"wow_elf","label":"精灵（艾泽拉斯）","name":"精灵（艾泽拉斯）","kind":"类人生物","size":"中型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":["INT","WIS","CHA"],"legacyId":null,"facts":["【精类血统】被动。对抗魅惑状态的豁免具有优势。","【敏锐感官】被动。获得洞悉、察觉或求生三选一技能熟练。","【出神】被动，长休。无需睡眠，4小时清醒冥想完成长休。"],"branches":[{"id":"wow_sub_night_elf","label":"暗夜精灵","sourceName":"Night Elf","aliases":[],"facts":["获得隐匿熟练；在微光或黑暗中可用附赠动作躲藏。"],"spells":[{"name":"大步奔行","en":"Longstrider","level":3,"rank":1},{"name":"行动无踪","en":"Pass Without Trace","level":5,"rank":2}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_blood_elf","label":"血精灵","sourceName":"Blood Elf","aliases":[],"facts":["以魔法伎俩为默认种族戏法；原版长休更换法师戏法由DM裁定。"],"spells":[{"name":"魔法伎俩","en":"Prestidigitation","level":1,"rank":0},{"name":"侦测魔法","en":"Detect Magic","level":3,"rank":1,"summary":"动作或仪式；专注，至多10分钟；感应30尺内魔法，随后用动作察看可见魔法灵光及学派。既不鉴定属性也不揭露诅咒。"},{"name":"奥术活力","en":"Arcane Vigor","level":5,"rank":2,"summary":"附赠动作，自身；消耗至多2颗未用生命骰，恢复掷骰总和＋施法属性调整值的生命值；每升一环可多用1颗生命骰。"}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_high_elf","label":"高等精灵（奎尔多雷）","sourceName":"High Elf","aliases":["高等精灵(奎尔多雷)","高等精灵"],"facts":["以魔法伎俩为默认种族戏法；原版长休更换法师戏法由DM裁定。"],"spells":[{"name":"魔法伎俩","en":"Prestidigitation","level":1,"rank":0},{"name":"侦测魔法","en":"Detect Magic","level":3,"rank":1,"summary":"动作或仪式；专注，至多10分钟；感应30尺内魔法，随后用动作察看可见魔法灵光及学派。既不鉴定属性也不揭露诅咒。"},{"name":"迷踪步","en":"Misty Step","level":5,"rank":2}],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_void_elf","label":"虚空精灵","sourceName":"Void Elf","aliases":[],"facts":["黑暗视觉替换为120尺，不累计。"],"spells":[{"name":"心灵鞭挞","en":"Mind Sliver","level":1,"rank":0},{"name":"熵蚀拥抱","en":"Entropic Embrace","level":3,"rank":1,"summary":"掷优势或劣势的两颗d20同点时以反应施展；持续1分钟，自动通过维持专注的体质豁免，轻度遮蔽。每回合一次，额外造成1d4黯蚀伤害或额外治疗1d4；每升一环增1d4。本卡改编，DM裁定。"},{"name":"迷踪步","en":"Misty Step","level":5,"rank":2}],"darkvision":120,"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_nightborne","label":"夜之子","sourceName":"Nightborne","aliases":[],"facts":["黑暗视觉替换为120尺，不累计。"],"spells":[{"name":"奥术脉冲","en":"Arcane Pulse","level":1,"rank":0,"summary":"动作，10尺灵光；体质豁免失败则受1d8力场伤害且速度−10尺至施法者下回合开始；角色5/11/17级伤害升为2/3/4d8。本卡改编，DM裁定。"},{"name":"妖火","en":"Faerie Fire","level":3,"rank":1},{"name":"黑暗术","en":"Darkness","level":5,"rank":2}],"darkvision":120,"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"}],"spells":[]},{"id":"wow_forsaken","label":"被遗忘者","name":"被遗忘者（Forsaken · D&D×WoW）","kind":"不死生物","size":"中型或小型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:227e21c007b7f37b","facts":["【亡者耐性】被动。获得黯蚀伤害抗性。","【永存之躯】被动。不会因脱水、营养不良或窒息获得力竭；免疫魔法睡眠，4小时清醒状态完成长休。","【亡灵之触】造成伤害时触发，1次／长休。造成伤害时附加熟练加值×d4点黯蚀伤害，并恢复等同于该额外伤害的生命值。","【被遗忘者的意志】被动。对抗魅惑与恐慌状态的豁免具有优势。","保留不死生物目标标签；是否适用治疗、复活、植入蝌蚪，依技能目标和剧情由DM判定，不默认免疫或阻断开局。"],"branches":[],"spells":[]},{"id":"wow_gnome","label":"侏儒（艾泽拉斯）","name":"侏儒（艾泽拉斯）","kind":"类人生物","size":"小型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":"bg3_gnome","verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":null,"facts":["【侏儒狡黠】被动。智力、感知、魅力豁免具有优势。","【岩侏儒血统】施法或制作。习得修复术与戏法术，并可制作微型发条装置(同2024 PHB岩侏儒)。"],"branches":[],"spells":[{"name":"修复术","en":"Mending","level":1,"rank":0},{"name":"魔法伎俩","en":"Prestidigitation","level":1,"rank":0}]},{"id":"wow_mechagnome","label":"机械侏儒","name":"机械侏儒（Mechagnome · D&D×WoW）","kind":"构装体","size":"小型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:920159b267748d66","facts":["【精密构造】掷出d20后触发，熟练加值次／长休。掷出d20检定后、得知结果前，结果额外+1d4。","【紧急安全机制】反应，1次／短休或长休。当你进入重伤(Bloodied)状态时，以反应消耗1颗生命骰并恢复掷骰+体质调整值(至少1)生命值。","【机械本质】被动。毒素抗性；对抗麻痹与中毒豁免优势；不因脱水、营养不良或窒息力竭。","【哨卫休眠】被动，长休。无需睡眠，6小时清醒低功耗状态完成长休。","【专精设计】被动。获得任意2项工具熟练。","保留构装生物目标标签；治疗、复活与开局依能力及剧情裁定，不同时获得普通侏儒特性。"],"branches":[],"spells":[]},{"id":"wow_goblin","label":"地精（艾泽拉斯）","name":"地精（艾泽拉斯）","kind":"类人生物","size":"小型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":"dnd5e_goblin","verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":null,"facts":["【精类血统】被动。对抗魅惑豁免具有优势。","【小个子之怒】造成伤害时触发，熟练加值次／长休。每回合1次，对体型大于你的生物造成伤害时附加等同熟练加值的同类型伤害。","【迅捷逃脱】附赠动作。每回合可用附赠动作执行撤离或躲藏。"],"branches":[],"spells":[]},{"id":"wow_haranir","label":"哈籁尼尔","name":"哈籁尼尔（Haranir · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":120,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":["INT","WIS","CHA"],"legacyId":"ext:cded52a77b099b77","facts":["【世界树之赐】被动。获得自然与求生两项技能熟练。","【哈籁尼尔魔法】施法，各法术长休免费1次；有合适法术位时可用法术位另施。1级习得德鲁伊伎俩与荆棘之鞭；3级常驻准备纠缠术；5级常驻准备荆棘丛生。"],"branches":[],"spells":[{"name":"德鲁伊伎俩","en":"Druidcraft","level":1,"rank":0},{"name":"荆棘之鞭","en":"Thorn Whip","level":1,"rank":0},{"name":"纠缠术","en":"Entangle","level":3,"rank":1},{"name":"荆棘丛生","en":"Spike Growth","level":5,"rank":2,"summary":"动作；150尺内20尺半径变为困难地形，专注至多10分钟；区域内每移动5尺受到2d4穿刺伤害。遮蔽、察觉与路径由DM判定。"}]},{"id":"wow_human","label":"人类（艾泽拉斯）","name":"人类（艾泽拉斯）","kind":"类人生物","size":"中型或小型","speed":30,"darkvision":0,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":"bg3_human","verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":null,"facts":["【足智多谋】被动，长休。完成长休时获得英雄激励。","【技艺娴熟】被动。获得任意1项技能熟练。","【多才多艺】被动。额外选择一项起源专长；没有自动授予的来源专长。","三项艾泽拉斯起源专长是可选资格，不是人类血统或自动赠送；同次种族专长选择只选一项。"],"branches":[],"spells":[]},{"id":"wow_orc","label":"兽人（艾泽拉斯）","name":"兽人（艾泽拉斯）","kind":"类人生物","size":"中型","speed":30,"darkvision":120,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":"dnd5e_orc","verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":null,"facts":["【肾上腺素冲刺】附赠动作，熟练加值次／短休或长休。附赠动作执行疾走，并获得等同于熟练加值的临时生命值。","【坚韧不屈】生命值降至0时触发，1次／长休。生命值降至0但未即死时改为降至1点。"],"branches":[],"spells":[]},{"id":"wow_pandaren","label":"熊猫人","name":"熊猫人（Pandaren · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:c0781e232036f15b","facts":["【弹性体格】被动。仅对坠落造成的钝击伤害具有抗性。","【内心平静】被动，短休。短休消耗生命骰回血时，每颗生命骰额外+1 生命值。","【震山掌】近战命中时触发。你回合内以近战攻击命中某生物时，该生物本回合剩余时间内无法对你的移动发动借机攻击。"],"branches":[],"spells":[]},{"id":"wow_tauren","label":"牛头人","name":"牛头人（Tauren · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":0,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:3bd4964969faf02d","facts":["【巨角】攻击。徒手打击造成1d6+力量调整值点穿刺伤害。","【顶角冲刺】附赠动作。执行疾走并移动至少20尺后，以附赠动作发动1次徒手打击。","【重角顶撞】附赠动作。以攻击动作近战命中后，用附赠动作以巨角将5尺内目标推离至多10尺。","这是艾泽拉斯牛头人，不使用费伦米诺陶牛头人的种族包。","若牛头人血统能力要求豁免，DC=8＋熟练加值＋选定的力量、体质或感知调整值（本卡改编；DM裁定）。"],"branches":[{"id":"wow_sub_tauren_mulgore","label":"莫高雷牛头人","sourceName":"Mulgore","aliases":["雷霆崖氏族"],"facts":["战争践踏：替换1次攻击，5尺光环体质豁免失败者震慑至本回合结束(倒地/飞行/攀爬/游泳时不可用)。"],"spells":[],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_tauren_highmountain","label":"至高岭牛头人","sourceName":"Highmountain","aliases":["至高岭分支"],"facts":["蛮牛冲锋：动作移动不引发借机并穿越敌人，中型及以下力量豁免失败受熟练加值+力量伤害并倒地(每目标每回合1次)。"],"spells":[],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_tauren_taunka","label":"牦牛人（诺森德）","sourceName":"Taunka","aliases":["牦牛人(诺森德)","牦牛人"],"facts":["AC+1 且获得寒冷伤害抗性。"],"spells":[],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"}],"spells":[]},{"id":"wow_troll","label":"巨魔（艾泽拉斯）","name":"巨魔（Troll · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:dec6833492d13f4b","facts":["【狂暴血性】被动。处于重伤(Bloodied，生命值≤一半)状态时，所有攻击检定具有优势。","【巨魔再生】被动，短休。短休消耗生命骰回血时，直接取骰面最大值(+体质调整值)而非掷骰。","这是艾泽拉斯的类人巨魔；不继承费伦怪物的再生、弱点与敌档。"],"branches":[{"id":"wow_sub_troll_darkspear","label":"暗矛巨魔（丛林巨魔）","sourceName":"Darkspear","aliases":["暗矛巨魔(丛林巨魔)","暗矛巨魔","暗矛氏族"],"facts":["执行疾走时，本回合无视冰雪/碎石/积雪/灌木等困难地形额外移动消耗。"],"spells":[],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_troll_zandalari","label":"赞达拉巨魔","sourceName":"Zandalari","aliases":["赞达拉氏族"],"facts":["d20检定掷出自然1时，本回合结束获得英雄激励。"],"spells":[],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"},{"id":"wow_sub_troll_amani","label":"阿曼尼巨魔（森林巨魔）","sourceName":"Amani","aliases":["阿曼尼巨魔(森林巨魔)","阿曼尼巨魔"],"facts":["消耗英雄激励时恢复1颗已消耗的生命骰。"],"spells":[],"status":"本卡改编；来源为联动资料所列分支，具体效果由DM裁定"}],"spells":[]},{"id":"wow_vulpera","label":"狐人（沃顿）","name":"狐人（Vulpera · D&D×WoW）","kind":"类人生物","size":"小型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:ceb0b5fc23833dbd","facts":["【火焰抗性】被动。获得火焰伤害抗性。","【趋吉避凶】首度受伤时触发，每战掷先攻后一次。掷出先攻后首次受到伤害时，使该伤害减少等同于你角色等级的数值(最低降至0)。","【狐人灵巧】被动。可穿过体型比你大一档的生物占据的空间(不可停留在其空间内)。"],"branches":[],"spells":[]},{"id":"wow_worgen","label":"狼人（吉尔尼斯）","name":"狼人（Worgen · D&D×WoW）","kind":"类人生物","size":"中型","speed":30,"darkvision":60,"source":"D&D × 魔兽世界 · 艾泽拉斯","sourceUrl":"https://www.dndbeyond.com/species","relatedOnly":null,"verification":"本卡改编；联动来源与特性名可核，未逐条核对出版数值","spellcastingChoices":[],"legacyId":"ext:414f13d6c1db2be0","facts":["【疾步夜行】附赠动作，熟练加值次／长休。变身为狼人形态持续1分钟(可附赠动作解除)，获2×熟练加值临时生命值；变身期间移速+10尺、获黯蚀抗性，且当敌人于5尺内结束回合时可以反应移动至多10尺不引发借机。","【本能变身】掷先攻时触发，无需动作，与疾步夜行共池。掷出先攻时若仍有疾步夜行次数，可不耗动作直接消耗1次进入狼人形态。","主动开启疾步夜行与掷先攻时本能开启用同一池，每次变身仅扣一次；外形变化不改种族或职业。"],"branches":[],"spells":[]}], wowOriginFeats=[{"id":"azeroth_origin_wow_sub_kultiran","name":"海洋之子","tag":"艾泽拉斯起源","cost":0,"summary":"本卡改编 · 游泳速度30尺；屏息时间2+体质调整值分钟（最少1分钟）。","wowOrigin":true},{"id":"azeroth_origin_wow_sub_arathi","name":"阿拉希血统","tag":"艾泽拉斯起源","cost":0,"summary":"本卡改编 · 魅惑豁免优势；昏迷豁免失败可改为成功（1d4长休恢复）。","wowOrigin":true},{"id":"azeroth_origin_wow_sub_stormwind","name":"求生意志","tag":"艾泽拉斯起源","cost":0,"summary":"本卡改编 · 你回合内可无视失能状态（非昏迷），并承受1级力竭。","wowOrigin":true}];
// Azeroth rows are projected from explicitly selected identities, never from loose Chinese prefixes.
const wowNorm=v=>String(v??'').normalize('NFKC').trim().toLowerCase();
function wowIdentity(value,subrace=''){
 const text=wowNorm(value);
 for(const r of wowSpecies){
  const names=[r.name,r.id,r.label].map(wowNorm);
  const base=names.find(n=>text===n || text.startsWith(n+'(')&&text.endsWith(')'));
  if(base){
   const sub=wowNorm(subrace)||text.slice(base.length+1,-1);
   const b=r.branches.find(x=>[x.id,x.label,...x.aliases].map(wowNorm).includes(sub));
   return {r,b,unmapped:sub&&!b?sub:''};
  }
 }
 const matches=wowSpecies.flatMap(r=>r.branches.filter(b=>wowNorm(b.id)===text).map(b=>({r,b,unmapped:''})));
 return matches[0]??null;
}
const wowPb=actor=>Math.ceil(Math.min(20,Math.max(1,Number(actor?.等级)||1))/4)+1;
// Closed, bilingual identity vocabulary. Card row IDs stay unchanged.
const bg3WowAbilityNames=Object.freeze({INT:'智力',WIS:'感知',CHA:'魅力',STR:'力量',CON:'体质'});
const bg3WowBaseAbility=Object.freeze({wow_draenei:'WIS',wow_elf:'INT',wow_gnome:'INT',wow_haranir:'WIS'});
const bg3WowElfSwap=new Set(['wow_sub_blood_elf','wow_sub_high_elf']);
const bg3WowTools=Object.freeze(['炼金工具','酿酒工具','书法工具','木匠工具','制图工具','鞋匠工具','厨师用具','玻璃匠工具','珠宝匠工具','皮革匠工具','石匠工具','画家用具','陶匠工具','铁匠工具','修补匠工具','织布工具','木雕工具','易容工具','伪造工具','草药工具','导航工具','制毒工具','盗贼工具','骰子套组','纸牌套组','长笛','鲁特琴','鼓','里拉琴','号角','诗琴','维奥尔琴']);
const bg3WowSkillList=Object.freeze(['运动','体操','巧手','隐匿','奥秘','历史','调查','自然','宗教','驯兽','洞悉','医药','察觉','求生','欺瞒','威吓','表演','游说']);
const bg3WowCantrips=Object.freeze({
 prestidigitation:['魔法伎俩','Prestidigitation'],fire_bolt:['火焰箭','Fire Bolt'],ray_of_frost:['冷冻射线','Ray of Frost'],
 mage_hand:['法师之手','Mage Hand'],minor_illusion:['初级幻影','Minor Illusion'],friends:['交友术','Friends'],
 bone_chill:['冻寒之触','Chill Touch'],poison_spray:['毒气喷溅','Poison Spray'],light_cantrip:['光亮术','Light'],
 shocking_grasp:['电爪','Shocking Grasp'],mending:['修复术','Mending'],
});
function bg3WowSpeciesOptions(actorOrRace,subrace) {
 const info=wowIdentity(typeof actorOrRace==='string'?actorOrRace:actorOrRace?.种族,subrace);
 if(!info)return null;
 const {r,b}=info;
 return {
  id:r.id,branch:b?.id??null,
  casting:r.id==='wow_gnome'?['INT','WIS','CHA']:[...r.spellcastingChoices],
  saveAbility:['wow_sub_tauren_mulgore','wow_sub_tauren_highmountain'].includes(b?.id)?['STR','CON','WIS']:[],
  size:r.size==='中型或小型'?['中型','小型']:[],
  tools:r.id==='wow_mechagnome'?[...bg3WowTools]:[],
  skill:r.id==='wow_elf'?['洞悉','察觉','求生']:r.id==='wow_human'?[...bg3WowSkillList]:[],
  fixedSkills:r.id==='wow_haranir'?['自然','求生']:b?.id==='wow_sub_night_elf'?['隐匿']:[],
  cantrip: bg3WowElfSwap.has(b?.id)?Object.entries(bg3WowCantrips).map(([id,[label]])=>({id,label})):[]
 };
}
function bg3WowSpeciesChoose(actor,pick={},options={}) {
 const opt=bg3WowSpeciesOptions(actor);
 if(!opt)return actor;
 const old=actor.艾泽拉斯起源??{};
 const next={...old};
 if(opt.casting.includes(pick.施法属性))next.施法属性=pick.施法属性;
 if(opt.saveAbility.includes(pick.血统豁免属性))next.血统豁免属性=pick.血统豁免属性;
 if(opt.size.includes(pick.体型))next.体型=pick.体型;
 if(opt.tools.length&&Array.isArray(pick.工具熟练)&&pick.工具熟练.length===2&&new Set(pick.工具熟练).size===2&&
    pick.工具熟练.every(x=>opt.tools.includes(x)))next.工具熟练=pick.工具熟练.slice();
 if(opt.skill.includes(pick.技能熟练))next.技能熟练=pick.技能熟练;
 if(options.restDay!==undefined&&next.可换戏法日===options.restDay&&next.戏法更换日!==options.restDay&&
    opt.cantrip.some(row=>row.id===pick.精灵戏法)&&pick.精灵戏法!==(next.精灵戏法??'prestidigitation')) {
   next.精灵戏法=pick.精灵戏法;next.戏法更换日=options.restDay;
 }
 const skill=[...opt.fixedSkills,...(opt.skill.includes(next.技能熟练)?[next.技能熟练]:[])];
 return {...actor,...(Object.keys(next).length?{艾泽拉斯起源:next}:{}),
  ...(skill.length?{技能熟练:[...new Set([...(actor.技能熟练??[]),...skill])]}:{})};
}
function bg3WowAfterRest(actor,day) {
 if(!Number.isInteger(day)||day<1||!bg3WowSpeciesOptions(actor)?.cantrip.length)return actor;
 return {...actor,艾泽拉斯起源:{...actor.艾泽拉斯起源,可换戏法日:day}};
}
function bg3WowSpellAsset(actor,info,spell) {
 const state=actor.艾泽拉斯起源;
 const key=bg3WowSpeciesOptions(actor)?.casting.includes(state?.施法属性)?state.施法属性:bg3WowBaseAbility[info.r.id];
 if(!key)return spell;
 const ability=bg3WowAbilityNames[key],score=typeof gearAbility==='function'?gearAbility(actor,ability):actor.六维属性?.[ability];
 const base=wowPb(actor)+(Number.isFinite(score)?Math.floor((score-10)/2):0);
 const gear=typeof gear13Dynamic==='function'?gear13Dynamic(actor):null;
 const effect=typeof equippedBonuses==='function'?equippedBonuses(actor):null;
 return {...spell,ability,hit:base+(effect?.spell??0),dc:8+base+(gear?.spellDC??0)};
}
function bg3WowLineageSpells(actor,info) {
 const cantrip=bg3WowElfSwap.has(info.b?.id)?bg3WowCantrips[actor.艾泽拉斯起源?.精灵戏法]:null;
 return [...info.r.spells,...(info.b?.spells??[])].map(s=>{
   const spell=cantrip&&s.rank===0&&s.en==='Prestidigitation'?{...s,name:cantrip[0],en:cantrip[1]}:s;
   const aliases=spell.en==='Mind Sliver'?['心灵之楔','Mind Sliver']:[spell.en].filter(Boolean);
   return bg3WowSpellAsset(actor,info,{...spell,aliases,rest:'长休',max:1,isSpell:true,unlimited:s.rank===0,wow:true,detail:s.summary??''});
 });
}
function bg3WowWalkFeet(actor,base) {
 let effective;
 if(typeof effectiveGearStats==='function') effective=effectiveGearStats(actor)?.movement;
 if(Number.isFinite(effective))return Math.round(effective/.3*10)/10;
 const value=actor?.移动力??actor?.移动速度;
 return Number.isFinite(value)?Math.round(value/.3*10)/10:base;
}
function bg3WowTaurenAc(value) {
 return wowIdentity(value)?.b?.id==='wow_sub_tauren_taunka';
}
function bg3WowResists(actor) {
 const info=wowIdentity(actor?.种族);
 if(!info)return [];
 if(info.b?.id==='wow_sub_tauren_taunka')return ['寒冷'];
 const match=[...info.r.facts,...(info.b?.facts??[])].map(s=>/(寒冷|光耀|黯蚀|毒素|火焰)(?:伤害)?抗性/.exec(s)?.[1]).filter(Boolean);
 return [...new Set(match)];
}

function bg3WowAzeriteSurge(actor) {
 if(wowIdentity(actor?.种族)?.r?.id!=='wow_earthen')return null;
 const level=Math.max(1,Number(actor.等级)||1),pb=wowPb(actor);
 const con=typeof gearAbility==='function'?gearAbility(actor,'体质'):actor.六维属性?.体质;
 const count=level>=17?4:level>=11?3:level>=5?2:1;
 const dc=8+pb+(Number.isFinite(con)?Math.floor((con-10)/2):0);
 return {range:15,dice:count+'d10',dc,max:pb};
}

function bg3WowBloodiedAttack(actor,check) {
 if(!/^(?:(?:近战|远程|武器|法术|徒手)(?:攻击|命中)|攻击检定|攻击掷骰|命中检定)(?:检定|掷骰)?$/u.test(check??''))return false;
 const hp=actor?.生命值;
 if(wowIdentity(actor?.种族)?.r?.id!=='wow_troll'||!Number.isFinite(hp?.当前)||!Number.isFinite(hp?.最大)||hp.最大<1)return false;
 return hp.当前>0&&hp.当前*2<=hp.最大;
}

function bg3WowTaurenSave(actor) {
 const options=bg3WowSpeciesOptions(actor),key=actor?.艾泽拉斯起源?.血统豁免属性;
 if(!options?.saveAbility.includes(key))return null;
 const ability=bg3WowAbilityNames[key],score=typeof gearAbility==='function'?gearAbility(actor,ability):actor.六维属性?.[ability];
 if(!Number.isFinite(score))return null;
 return {ability,dc:8+wowPb(actor)+Math.floor((score-10)/2)};
}
function wowRaceRows(actor){
 const info=wowIdentity(actor?.种族);
 if(!info)return null;
 const {r,b}=info;
 const m=(name,max=1,rest='长休',aliases=[],min=1)=>({name,level:min,rest,aliases,max,isSpell:false,wow:true});
 const spells=bg3WowLineageSpells(actor,info);
 const pb=wowPb(actor);
 const act={
  wow_dracthyr:[m('龙翼飞行',1,'长休',[],5)],
  wow_draenei:[{...m('英雄气概',1,'短休'),unmanaged:true,detail:'按血统施法触发；激励与次数由 DM 记账。'}],
  wow_dwarf:[m('石艺',pb,'长休',['震颤感知'])],
  wow_earthen:[{...m('艾泽里特涌动',pb),detail:'替换攻击动作中的一次攻击；同一次锥形依实际目标分别结算，非单独治疗动作。'}],
  wow_forsaken:[m('亡灵之触')],
  wow_mechagnome:[m('精密构造',pb),{...m('紧急安全机制',1,'短休'),unmanaged:true,detail:'反应、生命骰消耗、回血与该次数一起由 DM 裁定。'}],
  wow_goblin:[m('小个子之怒',pb)],
  wow_orc:[m('肾上腺素冲刺',pb,'短休'),m('坚韧不屈')],
  wow_worgen:[m('疾步夜行',pb,'长休',['本能变身'])],
 }[r.id]??[];
 return [...spells,...act];
}

function wowRenderFacts(actor){
 const info=wowIdentity(actor?.种族);if(!info)return null;
 const {r,b}=info,options=bg3WowSpeciesOptions(actor),saved=actor.艾泽拉斯起源;
 const darkvision=b?.darkvision??r.darkvision,walk=bg3WowWalkFeet(actor,r.speed);
 const size=options.size.includes(saved?.体型)?saved.体型:r.size;
 const facts=r.facts.map(s=>r.id==='wow_dracthyr'?s.replace('步行速度(30尺)','当前实际步行速度'):
   r.id==='wow_vulpera'?s.replace('体型比你大一档','体型严格大于你') : s);
 if(r.id==='wow_earthen'){
  const {range,dice,dc,max}=bg3WowAzeriteSurge(actor);
  const i=facts.findIndex(s=>s.startsWith('【艾泽里特涌动】'));
  if(i>=0)facts[i]='【艾泽里特涌动】替换攻击动作中的一次攻击。'+range+'尺锥形，选中的友方各恢复 '+dice+'；其余生物作敏捷豁免（DC '+dc+'），失败受 '+dice+' 光耀伤害，成功减半。长休恢复，共 '+max+' 次。锥形实际目标与位置未确认时由 DM 裁定。';
 }
 const branch=(b?.facts??[]).flatMap(s=>/^黑暗视觉替换为120尺/.test(s)?[]:
    bg3WowElfSwap.has(b?.id)&&/默认种族戏法/.test(s)?['默认种族戏法为魔法伎俩，实际完成长休后可更换为已收录的法师戏法。']: [s]);
 if(r.id==='wow_tauren'){
  const i=facts.findIndex(s=>s.startsWith('若牛头人血统能力要求豁免'));
  if(i>=0)facts.splice(i,1);
  if(options.saveAbility.length){
   const current=bg3WowTaurenSave(actor);
   branch.push(current?'血统能力豁免 DC '+current.dc+'（'+current.ability+'）；不占职业施法属性。':
     '血统能力豁免属性可选力量、体质或感知；未登记时由 DM 明确选定，不凭职业自动推断。');
  }
 }
 const chosen=options.casting.includes(saved?.施法属性)?bg3WowAbilityNames[saved.施法属性]:null;
 const out=['艾泽拉斯／'+r.label+(b?' · '+b.label:'')+'；'+r.kind+'、'+size+'；步行 '+walk+' 尺'+(darkvision?'；黑暗视觉 '+darkvision+' 尺（非魔法黑暗）':''),
    ...facts,...branch,
    ...(r.branches.length&&!b?['此旧记录未对应可核血统，保留身份，不自动授予新血统能力。']:[])];
 if(['龙类','不死生物','不死','构装体','构装'].includes(r.kind))out.push('生物类型依所用能力或法术裁定，不自动改写战役事实。');
 if(r.id==='wow_dracthyr')out.push('龙翼飞行生效时等同当前步行速度 '+walk+' 尺；必需原生龙形态。');
 if(r.id==='wow_human'&&(actor.已选专长??[]).some(s=>/^海洋之子(?:$|[（(])/.test(s)))out.push('当前海洋之子游泳速度 '+walk+' 尺，与实际步行速度一致。');
 if(r.id==='wow_mechagnome'){
  out.push('机械侏儒 60 尺黑暗视觉为本卡改编；不继承岩侏儒狡黠或戏法。');
  if(saved?.工具熟练?.length)out.push('专精工具：'+saved.工具熟练.join('、')+'。');
 }
 if(r.spells.length||b?.spells.length)out.push('血统法术按角色总等级解锁，戏法不计次数，已解锁的限次法术各自长休恢复。'+
   (chosen?'施法属性：'+chosen+'。':'旧档未选施法属性时沿用原默认 '+(bg3WowAbilityNames[bg3WowBaseAbility[r.id]]??'')+'。')+'不并入职业已知配额。');
 return out;
}
function wowCheckMode(race,check){
 const info=wowIdentity(race);if(!info)return null;
 if(/^(智力|感知|魅力)豁免$/u.test(check)&&info.r.id==='wow_gnome')return '艾泽拉斯岩侏儒狡黠';
 if(check==='毒素豁免'&&['wow_dwarf','wow_earthen','wow_mechagnome'].includes(info.r.id))return '艾泽拉斯种族：对抗中毒优势';
 if(check==='麻痹豁免'&&info.r.id==='wow_mechagnome')return '机械本质：对抗麻痹优势';
 if(check==='魅惑豁免'&&['wow_forsaken','wow_elf','wow_goblin'].includes(info.r.id))return '艾泽拉斯种族：对抗魅惑优势';
 if(check==='恐惧豁免'&&info.r.id==='wow_forsaken')return '被遗忘者的意志：对抗恐慌优势';
 return null;
}
function wowRacialSpell(actor,item){
 const n=wowNorm(item?.plainName??item?.name).split('(')[0];
 return (wowRaceRows(actor)??[]).find(s=>s.isSpell&&s.level<=Math.max(1,Number(actor?.等级)||1)&&
   [s.name,...(s.aliases??[])].some(name=>wowNorm(name)===n));
}

const b2Profiles=[{"race":"人类","subrace":"标准人类","raceId":"bg3:human","branchId":"bg3:human:human","sourceRaceId":"bg3_human","sourceBranchId":null,"aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","建卡额外自选一项技能熟练；负重上限提高25%（DM裁定）。","武器熟练：长矛、长枪、戟、长柄刀。","护甲熟练：轻甲、盾牌。"],"summary":["建卡额外自选一项技能熟练；负重上限提高25%（DM裁定）。"],"extra":[],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":["长矛","长枪","戟","长柄刀"],"armorProficiencies":["轻甲","盾牌"],"skillProficiencies":{},"flexibleSkills":1,"saveAdvantages":[],"resistances":[],"breath":null},{"race":"精灵","subrace":"高精灵","raceId":"bg3:elf","branchId":"bg3:elf:high-elf","sourceRaceId":"bg3_elf","sourceBranchId":"sub_elf_high","aliases":["高等精灵"],"facts":["中型／移动 9 米；黑暗视觉 12 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","武器熟练：长剑、短剑、长弓、短弓。","察觉熟练。","任选一个法师戏法作为种族戏法，使用智力而不占职业配额。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。"],"extra":["任选一个法师戏法作为种族戏法，使用智力而不占职业配额。"],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["长剑","短剑","长弓","短弓"],"armorProficiencies":[],"skillProficiencies":{"察觉":1},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"精灵","subrace":"木精灵","raceId":"bg3:elf","branchId":"bg3:elf:wood-elf","sourceRaceId":"bg3_elf","sourceBranchId":"sub_elf_wood","aliases":[],"facts":["中型／移动 10.5 米；黑暗视觉 12 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","武器熟练：长剑、短剑、长弓、短弓。","察觉熟练。","自然掩护：隐匿熟练。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。"],"extra":["自然掩护：隐匿熟练。"],"speed":10.5,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["长剑","短剑","长弓","短弓"],"armorProficiencies":[],"skillProficiencies":{"察觉":1,"隐匿":1},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"卓尔","subrace":"罗丝誓约卓尔","raceId":"bg3:drow","branchId":"bg3:drow:lolth-sworn","sourceRaceId":"bg3_drow","sourceBranchId":"sub_drow_lolth","aliases":["罗丝誓约","罗丝宣誓卓尔"],"facts":["中型／移动 9 米；黑暗视觉 24 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","舞光术1级；妖火3级、黑暗术5级，各自长休恢复。三个血统法术用魅力、均需专注。","武器熟练：刺剑、短剑、手弩。","察觉熟练。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","舞光术1级；妖火3级、黑暗术5级，各自长休恢复。三个血统法术用魅力、均需专注。"],"extra":[],"speed":9,"darkvision":24,"vision":"黑暗视觉 24 米","size":"中型","weaponProficiencies":["刺剑","短剑","手弩"],"armorProficiencies":[],"skillProficiencies":{"察觉":1},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"卓尔","subrace":"席德瑞恩卓尔","raceId":"bg3:drow","branchId":"bg3:drow:seldarine","sourceRaceId":"bg3_drow","sourceBranchId":"sub_drow_seldarine","aliases":["席尔德琳卓尔","席德瑞恩","席德瑞恩的卓尔"],"facts":["中型／移动 9 米；黑暗视觉 24 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","舞光术1级；妖火3级、黑暗术5级，各自长休恢复。三个血统法术用魅力、均需专注。","武器熟练：刺剑、短剑、手弩。","察觉熟练。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","舞光术1级；妖火3级、黑暗术5级，各自长休恢复。三个血统法术用魅力、均需专注。"],"extra":[],"speed":9,"darkvision":24,"vision":"黑暗视觉 24 米","size":"中型","weaponProficiencies":["刺剑","短剑","手弩"],"armorProficiencies":[],"skillProficiencies":{"察觉":1},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"半精灵","subrace":"半高精灵","raceId":"bg3:half-elf","branchId":"bg3:half-elf:high-half-elf","sourceRaceId":"bg3_half_elf","sourceBranchId":"sub_halfelf_high","aliases":["高等半精灵"],"facts":["中型／移动 9 米；黑暗视觉 12 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","武器熟练：长矛、长枪、戟、长柄刀。","护甲熟练：轻甲、盾牌。","任选一个法师戏法作为种族戏法，使用智力而不占职业配额。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。"],"extra":["任选一个法师戏法作为种族戏法，使用智力而不占职业配额。"],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["长矛","长枪","戟","长柄刀"],"armorProficiencies":["轻甲","盾牌"],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"半精灵","subrace":"半木精灵","raceId":"bg3:half-elf","branchId":"bg3:half-elf:wood-half-elf","sourceRaceId":"bg3_half_elf","sourceBranchId":"sub_halfelf_wood","aliases":["木半精灵"],"facts":["中型／移动 10.5 米；黑暗视觉 12 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","武器熟练：长矛、长枪、戟、长柄刀。","护甲熟练：轻甲、盾牌。","自然掩护：隐匿熟练。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。"],"extra":["自然掩护：隐匿熟练。"],"speed":10.5,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["长矛","长枪","戟","长柄刀"],"armorProficiencies":["轻甲","盾牌"],"skillProficiencies":{"隐匿":1},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"半精灵","subrace":"半卓尔","raceId":"bg3:half-elf","branchId":"bg3:half-elf:drow-half-elf","sourceRaceId":"bg3_half_elf","sourceBranchId":"sub_halfelf_drow","aliases":["卓尔半精灵"],"facts":["中型／移动 9 米；黑暗视觉 12 米。","精类血统：对抗魅惑豁免优势，魔法无法使其入睡。","武器熟练：长矛、长枪、戟、长柄刀。","护甲熟练：轻甲、盾牌。","舞光术1级；妖火3级、黑暗术5级，各自长休恢复。三个血统法术用魅力、均需专注；不继承卓尔武器熟练或卓尔视觉。"],"summary":["精类血统：对抗魅惑豁免优势，魔法无法使其入睡。"],"extra":["舞光术1级；妖火3级、黑暗术5级，各自长休恢复。三个血统法术用魅力、均需专注；不继承卓尔武器熟练或卓尔视觉。"],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["长矛","长枪","戟","长柄刀"],"armorProficiencies":["轻甲","盾牌"],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["魅惑"],"resistances":[],"breath":null},{"race":"矮人","subrace":"黄金矮人","raceId":"bg3:dwarf","branchId":"bg3:dwarf:gold","sourceRaceId":"bg3_dwarf","sourceBranchId":"sub_dwarf_gold","aliases":["金矮人"],"facts":["中型／移动 7.5 米；黑暗视觉 12 米。","矮人韧性：毒素抗性，对抗中毒豁免优势。","武器熟练：战斧、手斧、轻锤、战锤。","最大生命值每角色等级额外+1。"],"summary":["矮人韧性：毒素抗性，对抗中毒豁免优势。"],"extra":["最大生命值每角色等级额外+1。"],"speed":7.5,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["战斧","手斧","轻锤","战锤"],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["中毒"],"resistances":["毒素"],"breath":null},{"race":"矮人","subrace":"盾矮人","raceId":"bg3:dwarf","branchId":"bg3:dwarf:shield","sourceRaceId":"bg3_dwarf","sourceBranchId":"sub_dwarf_shield","aliases":[],"facts":["中型／移动 7.5 米；黑暗视觉 12 米。","矮人韧性：毒素抗性，对抗中毒豁免优势。","武器熟练：战斧、手斧、轻锤、战锤。","护甲熟练：轻甲、中甲。","额外具备轻甲和中甲熟练。"],"summary":["矮人韧性：毒素抗性，对抗中毒豁免优势。"],"extra":["额外具备轻甲和中甲熟练。"],"speed":7.5,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":["战斧","手斧","轻锤","战锤"],"armorProficiencies":["轻甲","中甲"],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["中毒"],"resistances":["毒素"],"breath":null},{"race":"矮人","subrace":"灰矮人（杜尔加）","raceId":"bg3:dwarf","branchId":"bg3:dwarf:duergar","sourceRaceId":"bg3_dwarf","sourceBranchId":"sub_dwarf_duergar","aliases":["灰矮人","杜尔加"],"facts":["中型／移动 7.5 米；黑暗视觉 24 米。","矮人韧性：毒素抗性，对抗中毒豁免优势。","武器熟练：战斧、手斧、轻锤、战锤。","灰矮人变巨术：3级，自身动作、不需专注、长休恢复。灰矮人隐形术：5级，自身动作、专注至长休，战斗中每场一次，非战斗不限次。攻击、另行施法、使用动作或附赠动作、操作物品、受到伤害会破隐。"],"summary":["矮人韧性：毒素抗性，对抗中毒豁免优势。"],"extra":["灰矮人变巨术：3级，自身动作、不需专注、长休恢复。灰矮人隐形术：5级，自身动作、专注至长休，战斗中每场一次，非战斗不限次。攻击、另行施法、使用动作或附赠动作、操作物品、受到伤害会破隐。"],"speed":7.5,"darkvision":24,"vision":"黑暗视觉 24 米","size":"中型","weaponProficiencies":["战斧","手斧","轻锤","战锤"],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["中毒","幻术","魅惑","麻痹"],"resistances":["毒素"],"breath":null},{"race":"半身人","subrace":"轻足半身人","raceId":"bg3:halfling","branchId":"bg3:halfling:lightfoot","sourceRaceId":"bg3_halfling","sourceBranchId":"sub_halfling_lightfoot","aliases":[],"facts":["小型／移动 7.5 米；无黑暗视觉。","半身人幸运：攻击、属性检定或豁免掷出自然1时重掷，必须采用新结果。","无畏：对抗恐慌豁免优势。","隐匿检定优势。"],"summary":["半身人幸运：攻击、属性检定或豁免掷出自然1时重掷，必须采用新结果。","无畏：对抗恐慌豁免优势。"],"extra":["隐匿检定优势。"],"speed":7.5,"darkvision":0,"vision":"无黑暗视觉","size":"小型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["恐慌"],"resistances":[],"breath":null},{"race":"半身人","subrace":"壮心半身人","raceId":"bg3:halfling","branchId":"bg3:halfling:strongheart","sourceRaceId":"bg3_halfling","sourceBranchId":"sub_halfling_strongheart","aliases":[],"facts":["小型／移动 7.5 米；无黑暗视觉。","半身人幸运：攻击、属性检定或豁免掷出自然1时重掷，必须采用新结果。","无畏：对抗恐慌豁免优势。","毒素抗性且对抗中毒豁免优势。"],"summary":["半身人幸运：攻击、属性检定或豁免掷出自然1时重掷，必须采用新结果。","无畏：对抗恐慌豁免优势。"],"extra":["毒素抗性且对抗中毒豁免优势。"],"speed":7.5,"darkvision":0,"vision":"无黑暗视觉","size":"小型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["恐慌","中毒"],"resistances":["毒素"],"breath":null},{"race":"侏儒","subrace":"森林侏儒","raceId":"bg3:gnome","branchId":"bg3:gnome:forest","sourceRaceId":"bg3_gnome","sourceBranchId":"sub_gnome_forest","aliases":[],"facts":["小型／移动 7.5 米；黑暗视觉 12 米。","侏儒狡黠：智力、感知、魅力豁免优势。","动物交谈：1级，自身动作，长休恢复1次，不耗法术位。"],"summary":["侏儒狡黠：智力、感知、魅力豁免优势。"],"extra":["动物交谈：1级，自身动作，长休恢复1次，不耗法术位。"],"speed":7.5,"darkvision":12,"vision":"黑暗视觉 12 米","size":"小型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["智力","感知","魅力"],"resistances":[],"breath":null},{"race":"侏儒","subrace":"地底侏儒（斯奈布力）","raceId":"bg3:gnome","branchId":"bg3:gnome:deep","sourceRaceId":"bg3_gnome","sourceBranchId":"sub_gnome_deep","aliases":["深地侏儒","地底侏儒","斯奈布力"],"facts":["小型／移动 7.5 米；黑暗视觉 24 米。","侏儒狡黠：智力、感知、魅力豁免优势。","隐匿检定优势。"],"summary":["侏儒狡黠：智力、感知、魅力豁免优势。"],"extra":["隐匿检定优势。"],"speed":7.5,"darkvision":24,"vision":"黑暗视觉 24 米","size":"小型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":["智力","感知","魅力"],"resistances":[],"breath":null},{"race":"侏儒","subrace":"岩侏儒","raceId":"bg3:gnome","branchId":"bg3:gnome:rock","sourceRaceId":"bg3_gnome","sourceBranchId":"sub_gnome_rock","aliases":[],"facts":["小型／移动 7.5 米；黑暗视觉 12 米。","侏儒狡黠：智力、感知、魅力豁免优势。","历史双倍熟练。","历史检定双倍熟练，不与其他专精叠加。"],"summary":["侏儒狡黠：智力、感知、魅力豁免优势。"],"extra":["历史检定双倍熟练，不与其他专精叠加。"],"speed":7.5,"darkvision":12,"vision":"黑暗视觉 12 米","size":"小型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{"历史":2},"flexibleSkills":0,"saveAdvantages":["智力","感知","魅力"],"resistances":[],"breath":null},{"race":"提夫林","subrace":"阿斯蒙蒂斯提夫林","raceId":"bg3:tiefling","branchId":"bg3:tiefling:asmodeus","sourceRaceId":"bg3_tiefling","sourceBranchId":"sub_tief_asmodeus","aliases":[],"facts":["中型／移动 9 米；黑暗视觉 12 米。","地狱抗性：火焰伤害减半。","燃火术为戏法；炼狱叱喝3级、以魅力反应施放；黑暗术5级、需要专注。两项限次法术各自长休恢复。"],"summary":["地狱抗性：火焰伤害减半。"],"extra":["燃火术为戏法；炼狱叱喝3级、以魅力反应施放；黑暗术5级、需要专注。两项限次法术各自长休恢复。"],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["火焰"],"breath":null},{"race":"提夫林","subrace":"梅菲斯特提夫林","raceId":"bg3:tiefling","branchId":"bg3:tiefling:mephistopheles","sourceRaceId":"bg3_tiefling","sourceBranchId":"sub_tief_mephistopheles","aliases":[],"facts":["中型／移动 9 米；黑暗视觉 12 米。","地狱抗性：火焰伤害减半。","法师之手1级、短休恢复；燃烧之手3级、火焰之刃5级，各自长休恢复。火焰之刃用附赠动作施放、无需专注，血统版本的攻击固定使用魅力。"],"summary":["地狱抗性：火焰伤害减半。"],"extra":["法师之手1级、短休恢复；燃烧之手3级、火焰之刃5级，各自长休恢复。火焰之刃用附赠动作施放、无需专注，血统版本的攻击固定使用魅力。"],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["火焰"],"breath":null},{"race":"提夫林","subrace":"扎瑞尔提夫林","raceId":"bg3:tiefling","branchId":"bg3:tiefling:zariel","sourceRaceId":"bg3_tiefling","sourceBranchId":"sub_tief_zariel","aliases":[],"facts":["中型／移动 9 米；黑暗视觉 12 米。","地狱抗性：火焰伤害减半。","奇术1级。炽焰斩3级、烙印斩5级；两项限次法术各自长休恢复，需要专注。"],"summary":["地狱抗性：火焰伤害减半。"],"extra":["奇术1级。炽焰斩3级、烙印斩5级；两项限次法术各自长休恢复，需要专注。"],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["火焰"],"breath":null},{"race":"吉斯洋基人","subrace":"吉斯洋基人","raceId":"bg3:githyanki","branchId":"bg3:githyanki:githyanki","sourceRaceId":"bg3_githyanki","sourceBranchId":null,"aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","星界知识每长休一次：选择一项属性，其相关技能获得熟练直到长休。","灵能法师之手1级、隐形；强化跳跃3级；迷踪步5级。这三项各自长休恢复。","武器熟练：短剑、长剑、巨剑。","护甲熟练：轻甲、中甲。"],"summary":["星界知识每长休一次：选择一项属性，其相关技能获得熟练直到长休。","灵能法师之手1级、隐形；强化跳跃3级；迷踪步5级。这三项各自长休恢复。"],"extra":[],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":["短剑","长剑","巨剑"],"armorProficiencies":["轻甲","中甲"],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":[],"breath":null},{"race":"龙裔","subrace":"黑龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:black","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_black","aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","强酸抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["强酸抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["强酸"],"breath":{"damage":"强酸","shape":"直线","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"蓝龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:blue","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_blue","aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","闪电抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["闪电抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["闪电"],"breath":{"damage":"闪电","shape":"直线","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"黄铜龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:brass","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_brass","aliases":["黄铜色龙裔","Brass Dragonborn"],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","火焰抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["火焰抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["火焰"],"breath":{"damage":"火焰","shape":"直线","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"青铜龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:bronze","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_bronze","aliases":["青铜色龙裔","Bronze Dragonborn"],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","闪电抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["闪电抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["闪电"],"breath":{"damage":"闪电","shape":"直线","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"赤铜龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:copper","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_copper","aliases":["赤铜色龙裔","红铜龙裔","Copper Dragonborn"],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","强酸抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["强酸抗性；动作吐息，5米直线，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["强酸"],"breath":{"damage":"强酸","shape":"直线","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"金龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:gold","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_gold","aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","火焰抗性；动作吐息，5米锥形，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["火焰抗性；动作吐息，5米锥形，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["火焰"],"breath":{"damage":"火焰","shape":"锥形","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"绿龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:green","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_green","aliases":["绿色龙裔","Green Dragonborn"],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","毒素抗性；动作吐息，5米锥形，体质豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["毒素抗性；动作吐息，5米锥形，体质豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["毒素"],"breath":{"damage":"毒素","shape":"锥形","save":"体质","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"红龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:red","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_red","aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","火焰抗性；动作吐息，5米锥形，敏捷豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["火焰抗性；动作吐息，5米锥形，敏捷豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["火焰"],"breath":{"damage":"火焰","shape":"锥形","save":"敏捷","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"银龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:silver","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_silver","aliases":[],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","寒冷抗性；动作吐息，5米锥形，体质豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["寒冷抗性；动作吐息，5米锥形，体质豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["寒冷"],"breath":{"damage":"寒冷","shape":"锥形","save":"体质","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"龙裔","subrace":"白龙裔","raceId":"bg3:dragonborn","branchId":"bg3:dragonborn:white","sourceRaceId":"bg3_dragonborn","sourceBranchId":"sub_db_white","aliases":["白色龙裔","White Dragonborn"],"facts":["中型／移动 9 米；无黑暗视觉。","血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。","寒冷抗性；动作吐息，5米锥形，体质豁免成功减半，短休恢复。"],"summary":["血统决定对应元素抗性和吐息。吐息是种族动作，不耗法术位。"],"extra":["寒冷抗性；动作吐息，5米锥形，体质豁免成功减半，短休恢复。"],"speed":9,"darkvision":0,"vision":"无黑暗视觉","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{},"flexibleSkills":0,"saveAdvantages":[],"resistances":["寒冷"],"breath":{"damage":"寒冷","shape":"锥形","save":"体质","meters":5,"shortRest":true,"scaling":{"1":"2d6","6":"3d6","11":"4d6"}}},{"race":"半兽人","subrace":"标准半兽人","raceId":"bg3:half-orc","branchId":"bg3:half-orc:half-orc","sourceRaceId":"bg3_half_orc","sourceBranchId":null,"aliases":[],"facts":["中型／移动 9 米；黑暗视觉 12 米。","坚韧不屈：生命降到0但未即死时留1点生命，每次长休一次。","近战武器重击额外投一枚武器骰，不翻倍。","威吓熟练。"],"summary":["坚韧不屈：生命降到0但未即死时留1点生命，每次长休一次。","近战武器重击额外投一枚武器骰，不翻倍。"],"extra":[],"speed":9,"darkvision":12,"vision":"黑暗视觉 12 米","size":"中型","weaponProficiencies":[],"armorProficiencies":[],"skillProficiencies":{"威吓":1},"flexibleSkills":0,"saveAdvantages":[],"resistances":[],"breath":null}];
// Exact original-game lineage keys; excludes extended PHB/MPMM and imported Azeroth identities.
const b2Norm=s=>String(s??'').normalize('NFKC').trim().toLowerCase();
function b2Core(value,sub=''){
 const raw=b2Norm(value),branch=b2Norm(sub);
 if(!raw)return null;
 const selected=b2Profiles.find(p=>p.subrace&&raw===b2Norm(p.race)+'('+b2Norm(p.subrace)+')');
 if(selected&&(!branch||[selected.subrace,...(selected.aliases??[])].some(n=>b2Norm(n)===branch)))return selected;
 const exact=b2Profiles.filter(p=>b2Norm(p.race)===raw);
 const same=(p,s)=>[p.subrace,...(p.aliases??[])].some(n=>b2Norm(n)===s);
 if(exact.length){
  if(branch)return exact.find(p=>same(p,branch))??null;
  if(exact.length===1)return exact[0];
  return null;
 }
 const suffix=b2Profiles.find(p=>p.subrace&&raw.startsWith(b2Norm(p.race)+'(')&&raw.endsWith(')')&&same(p,raw.slice(b2Norm(p.race).length+1,-1)));
 if(suffix&&(!branch||same(suffix,branch)))return suffix;
 const single=b2Profiles.filter(p=>p.subrace&&same(p,raw));
 return !branch&&single.length===1?single[0]:null;
}
const b2Skills=(race,sub)=>b2Core(race,sub)?.skillProficiencies??{};
const b2Invis={key:'种族·隐形术',focus:'灰矮人隐形',origin:'种族·隐形术'};
const b2Concentration={
 '种族·舞光术':{name:'舞光术',rounds:10},
 '种族·妖火':{name:'妖火',rounds:10},
 '种族·黑暗术':{name:'黑暗术',rounds:10},
 '种族·炽焰斩':{name:'炽焰斩',rounds:10},
 '种族·烙印斩':{name:'烙印斩',rounds:10},

};
function b2SetFocus(actor,event,fight,id){
 const invis=event.资源===b2Invis.key;
 const selected=invis?{name:b2Invis.focus}:b2Concentration[event.资源];
 if(!selected||actor.生命值?.当前===0)return actor;
 const timed=!invis&&fight?.战斗中&&Number.isSafeInteger(fight.回合数);
 const timing=timed?{结束:'第几回合',回合:fight.回合数+selected.rounds}:{结束:invis?'长休':'DM确认'};
 const focus={名称:selected.name,来源:event.资源,结束条件:invis?'最长至长休；破隐时直接结束':selected.rounds+' 回合，或 DM 确认时间已过',...timing};
 if(!invis)return {...actor,专注:focus};
 return {...actor,专注:focus,状况:[...(actor.状况??[]).filter(s=>s.来源!==b2Invis.origin&&s.名称!=='隐形'),
   {名称:'隐形',来源:b2Invis.origin,结束:'长休',维持者:id,专注法术:b2Invis.focus}]};
}
const b2InvisActive=a=>a?.专注?.来源===b2Invis.origin&&a.专注.名称===b2Invis.focus;
function b2EndInvis(actor){
 const status=(actor.状况??[]).filter(x=>x.来源!==b2Invis.origin);
 return {...actor,专注:b2InvisActive(actor)?null:actor.专注,状况:status};
}
function b2Breaks(actor,prior,id,reply,events,from=-1){
 if(!b2InvisActive(actor))return false;
 const who=id==='主角'?['你',actor.姓名,'主角']:[id,actor.姓名];
 const hit=(prior?.生命值?.当前??0)>(actor.生命值?.当前??0)||(prior?.生命值?.临时??0)>(actor.生命值?.临时??0);
 if(hit&&from<0)return true;
 if(events.some(e=>e.角色===id&&e.类型==='专注受伤'&&e.名称===b2Invis.focus&&e.伤害>0))return true;
 const clauses=String(reply??'').matchAll(/[^。！？；.!?;\r\n]+/gu);
 for(const m of clauses){
  if(m.index<=from)continue;
  const t=m[0].replace(/[「『“"][^」』”"\r\n]*[」』”"]/gu,'');
  if(!who.some(x=>x&&t.includes(x))||/(?:如果|据说|打算|准备|试图|未能|并未|没能|没有|不曾|可以|要不要|尚未|正要|将会|别|无法)/u.test(t))continue;
  if(/(?:受到.{0,10}(?:伤害|重击|攻击)|承受.{0,10}伤害|吃下.{0,8}伤害|发动.{0,8}攻击|发起.{0,8}攻击|挥.{0,5}(?:击|砍|斩)|用.{0,10}(?:攻击|附赠动作)|使用.{0,5}(?:动作|附赠动作|物品|道具)|执行.{0,5}(?:动作|附赠动作)|施放|施展|打开.{0,6}(?:门|锁|箱|容器)|喝下.{0,6}药|(?:拿起|拾起|捡起).{0,8}(?:物品|战利品|钥匙)|(?:推开|拉开).{0,6}(?:门|开关)|破除.{0,6}隐形)/u.test(t.replace(/(?:施放|施展|发动|使用)(?:种族·)?灰矮人隐形(?:术)?/gu,'')))return true;
 }
 return false;
}
function b2RestoreFight(actor){
 const p=actor.职业资源?.[b2Invis.key];
 return !p||p.剩余>=p.上限?actor:{...actor,职业资源:{...actor.职业资源,[b2Invis.key]:{...p,剩余:p.上限}}};
}
function b2RaceEndTurn(state,before,reply,events,invisStarts,closed){
 for(const [id,actor] of [['主角',state.主角],...Object.entries(state.同伴档案??{})]){
  const prior=activePartyActor(before,id);
  if(!prior||!activePartyActor(state,id))continue;
  let next=actor;
  if(b2InvisActive(next)&&b2Breaks(next,prior,id,reply,events,invisStarts.get(id)??-1))next=b2EndInvis(next);
  if(!b2InvisActive(next)&&next.状况?.some(x=>x.来源===b2Invis.origin))next=b2EndInvis(next);
  if(closed)next=b2RestoreFight(next);
  if(next!==actor)state=replacePartyActor(state,id,next);
 }
 return state;
}

function makeRaceEngine(){
 const prefix='种族·';
 const source={
  elf: 'https://baldursgate3.game/',
  dragon: 'https://baldursgate3.game/news/community-update-20-a-dragonborn-a-half-orc-a-monk-walk-into-a-tavern_76',
  dragonPatch: 'https://forums.larian.com/ubbthreads.php?Number=886533&ubb=showflat',
  dragonTabletop: 'https://www.dndbeyond.com/sources/dnd/basic-rules-2014/races',
 };
 const key=value=>String(value??'').normalize('NFKC').replace(/\s+/gu,'').toLowerCase();
 const variantFamilies=new Map(Object.entries({
  '人类':['标准人类','变体人类'],'精灵':['高精灵','木精灵','雅灵','影灵','海精灵'],
  '卓尔':['席德瑞恩卓尔','罗丝誓约卓尔'],'半精灵':['半高精灵','半木精灵','半卓尔'],
  '提夫林':['阿斯蒙蒂斯提夫林','梅菲斯特提夫林','扎瑞尔提夫林'],
  '吉斯洋基人':['吉斯洋基人','吉斯泽莱人'],'半兽人':['标准半兽人'],'半身人':['轻足半身人','壮心半身人','鬼智半身人'],
  '矮人':['黄金矮人','盾矮人','灰矮人','杜尔加'],'侏儒':['地底侏儒','森林侏儒','岩侏儒'],
  '龙裔':['红龙裔','金龙裔','黄铜龙裔','蓝龙裔','青铜龙裔','黑龙裔','赤铜龙裔','紫铜龙裔','绿龙裔','银龙裔','白龙裔','白色龙裔'],
 }));
 const tags=actor=>{
  const parts=String(actor?.种族??'').split(/[（()）·/、]/u).map(key).filter(Boolean), base=parts[0];
  if(!base)return new Set();
  const known=variantFamilies.get(base);
  const sub=parts[1];
  return new Set([base,...(known?.includes(sub)?[sub]:[])]);
 };
 const spell=(name,level,ability,options={})=>({name,level,ability,isSpell:true,rest:options.rest??'长休',...options});
 const drow=[spell('舞光术',1,'魅力',{unlimited:true,detail:'动作，专注10回合'}),spell('妖火',3,'魅力',{detail:'动作，敏捷豁免，专注10回合'}),spell('黑暗术',5,'魅力',{detail:'动作，专注10回合'})];
 const th=spell('奇术',1,'魅力',{unlimited:true});
 const hand=(ability='智力',options={})=>spell('法师之手',1,ability,{unlimited:true,...options});
 const dragons=[
  ['红龙裔','fire-red','火焰','锥形',[]],['金龙裔','fire-gold','火焰','锥形',[]],
  ['黄铜龙裔','fire-brass','火焰','直线',[]],['蓝龙裔','lightning-blue','闪电','直线',[]],
  ['青铜龙裔','lightning-bronze','闪电','直线',[]],['黑龙裔','acid-black','强酸','直线',[]],
  ['赤铜龙裔','acid-copper','强酸','直线',['紫铜龙裔']],['绿龙裔','poison-green','毒素','锥形',[]],
  ['银龙裔','cold-silver','寒冷','锥形',[]],['白龙裔','cold-white','寒冷','锥形',['白色龙裔']]
 ];
 const level=actor=>Math.max(1,Math.min(20,Number(actor?.等级)||1));
 const racialRows=actor=>{
  const kh=bg3KhRows(actor);if(kh)return kh;
  const wow=wowRaceRows(actor);if(wow)return wow;
  const t=tags(actor), has=(...names)=>names.some(n=>t.has(key(n)));
  const dragon=dragons.find(([n,,, ,aliases])=>has(n,...aliases));
  if(dragon)return [{id:'draconic-breath',name:'龙息',aliases:['吐息','喷吐'],level:1,ability:'体质',rest:'短休',isSpell:false}];
  if(has('卓尔','罗丝誓约卓尔','席德瑞恩卓尔','半卓尔'))return drow;
  if(has('阿斯蒙蒂斯提夫林'))return [spell('燃火术',1,'感知',{unlimited:true,detail:'照明；掷焰时用感知（按游戏实效）'}),spell('炼狱叱喝',3,'魅力',{detail:'受伤后反应，敏捷豁免；不需专注'}),spell('黑暗术',5,'魅力',{detail:'动作，10回合专注'})];
  if(has('梅菲斯特提夫林'))return [hand('魅力',{unlimited:false,rest:'短休',detail:'动作，与吉斯灵能不同，短休恢复'}),spell('燃烧之手',3,'魅力',{detail:'动作，近距锥形，敏捷豁免'}),spell('火焰刀',5,'魅力',{aliases:['火焰之刃'],detail:'附赠动作召出，10回合，不需专注；这把刀之后的攻击固定用魅力，不随兼职改变'})];
  if(has('扎瑞尔提夫林'))return [th,spell('炽焰斩',3,'魅力',{detail:'近战武器命中；动作＋附赠动作，后续燃烧需专注'}),spell('烙印斩',5,'魅力',{detail:'武器命中；动作＋附赠动作，维持显形需专注'})];
  if(has('吉斯泽莱人'))return [];
  if(has('吉斯洋基人'))return [hand('无',{unlimited:false,rest:'长休',detail:'动作；灵能版无形，独立于职业法师之手'}),spell('强化跳跃',3,'无',{aliases:['跳跃术'],detail:'动作，跳跃距离三倍，10回合'}),spell('迷踪步',5,'无',{detail:'附赠动作；不耗职业法术位'}),
   {id:'astral-knowledge',name:'星界知识',level:1,rest:'长休',isSpell:false}];
  if(has('森林侏儒'))return [spell('动物交谈',1,'无',{detail:'动作，持续至长休；种族施法限次，不是无限仪式'})];
  if(has('灰矮人','杜尔加'))return [spell('变巨术',3,'无',{detail:'动作；仅自身，不需专注；长休独立一次'}),spell('隐形术',5,'无',{outsideCombatUnlimited:true,oncePerCombat:true,aliases:['灰矮人隐形'],detail:'动作，自身，最长至长休且需要专注；攻击、伤害、施法、与物品互动或实际使用动作、附赠动作破隐'})];
  return [];
 };
 function renderFacts(actor){
  const wow=wowRenderFacts(actor);if(wow)return wow;
  const p=b2Core(actor?.种族);if(p){const dmg=level(actor)>=16?'5d6（本卡既有20级改编）':level(actor)>=11?'4d6':level(actor)>=6?'3d6':'2d6';return [...p.facts,...(p.breath?[dmg+'；DC=8＋体质修正＋熟练加值。']:[])];}
  const t=tags(actor),has=(...names)=>names.some(n=>t.has(key(n)));
  const dr=dragons.find(([n,,, ,aliases])=>has(n,...aliases));
  const out=[];
  const gnome=has('侏儒','岩侏儒','地底侏儒','森林侏儒','斯奈布力');
  const dwarf=has('矮人','盾矮人','黄金矮人','灰矮人','杜尔加');
  const drow=has('卓尔','罗丝誓约卓尔','席德瑞恩卓尔');
  const halfelf=has('半精灵','半高精灵','半木精灵','半卓尔');
  const elf=has('精灵','高精灵','木精灵');
  const tiefling=has('提夫林','阿斯蒙蒂斯提夫林','梅菲斯特提夫林','扎瑞尔提夫林');
  const halfling=has('半身人','轻足半身人','壮心半身人');
  const human=has('人类','标准人类','变体人类');
  const gith=has('吉斯洋基人')&&!has('吉斯泽莱人'), orc=has('半兽人','标准半兽人');
  if([dr,gnome,dwarf,drow,halfelf,elf,tiefling,halfling,human,gith,orc].some(Boolean)){
   const small=gnome||halfling;
   out.push((small?'小型':'中型')+'／移动 '+(has('木精灵','半木精灵')?10.5:small||dwarf?7.5:9)+'米');
  }
  if(dr){
   const dice=level(actor)>=16?'5d6':level(actor)>=11?'4d6':level(actor)>=6?'3d6':'2d6';
   out.push(dr[2]+'抗性；'+dr[3]+'龙息（动作，'+dice+'，DC 8＋体质修正＋熟练加值，豁免半伤；命中范围和效果由DM判定）');
  }
  if(drow||has('灰矮人','地底侏儒'))out.push('卓越黑暗视觉24米；不穿透魔法黑暗');
  else if(gnome||dwarf||halfelf||elf||tiefling||orc)out.push('黑暗视觉12米；不穿透魔法黑暗');
  if(elf||halfelf||drow)out.push('对抗魅惑豁免优势；魔法不能令其入睡');
  if(halfling)out.push('对抗恐惧豁免优势');
  if(tiefling)out.push('火焰抗性');
  if(dwarf||has('壮心半身人'))out.push('毒素抗性；对抗中毒豁免优势');
  if(gnome)out.push('智力、感知、魅力豁免优势');
  if(has('岩侏儒'))out.push('历史检定按双倍熟练');
  if(has('地底侏儒'))out.push('隐匿检定优势');
  if(gith)out.push('星界知识选择一项属性，相关技能熟练至下次长休；法师之手无形');
  if(orc)out.push('坚韧不屈：非即死的归零伤害后剩1生命，长休一次；近战武器重击多投一枚武器伤害骰（DM裁决）');
  return out;
 }
 function acknowledgedRest(kind,input,reply){
  const intent=String(input??'');
  const requested=kind==='长休'?/(?:长休|就寝|扎营(?:休息|过夜)|睡到|过夜|休息一晚)/u:/(?:短休|休息一小时|歇息一小时)/u;
  if(!requested.test(intent)||/(?:如果|要不要|能否|可以吗|打听|取消|不长休|不短休|没有)/u.test(intent))return false;
  const done=kind==='长休'?/(?:完成了?长休|长休结束|休息了一夜|睡到清晨|一夜安眠|从睡梦中醒来)/u:/(?:完成了?短休|短休结束|休息了一个小时|歇息了一个小时)/u;
  return String(reply??'').replace(/[「『“"][^」』”"\r\n]*[」』”"]/gu,'').split(/[。！？；\r\n]/u).some(x=>done.test(x)&&!/(?:未|没有|如果|据说|试图|打算|可能)/u.test(x));
 }
 function checkMode(race,check){
  if(wowIdentity(race))return wowCheckMode(race,check);
  const p=b2Core(race);if(p){const n=String(check??'');const term=n==='毒素豁免'?'中毒':n.replace(/豁免$/u,'').replace(/^恐惧$/u,'恐慌');return n==='隐匿'&&['sub_halfling_lightfoot','sub_gnome_deep'].includes(p.sourceBranchId)?'种族隐匿优势':n.endsWith('豁免')&&p.saveAdvantages.includes(term)?'种族'+term+'豁免优势':null;}
  const t=tags({种族:race}),is=(...ns)=>ns.some(n=>t.has(n));
  if(check==='隐匿'&&is('地底侏儒','斯奈布力'))return '地底侏儒隐匿优势';
  if(/^(智力|感知|魅力)豁免$/u.test(check)&&is('侏儒','地底侏儒','森林侏儒','岩侏儒','斯奈布力'))return '侏儒狡黠';
  if(check==='恐惧豁免'&&is('轻足半身人','壮心半身人','半身人'))return '半身人勇敢';
  if(check==='魅惑豁免'&&is('精灵','高精灵','木精灵','卓尔','罗丝誓约卓尔','席德瑞恩卓尔','半精灵','半高精灵','半木精灵','半卓尔','灰矮人'))return '种族魅惑豁免优势';
  if(check==='麻痹豁免'&&is('灰矮人','杜尔加'))return '灰矮人麻痹豁免优势';
  return null;
 }
 const managed=name=>typeof name==='string'&&name.startsWith(prefix);
 const poolName=row=>prefix+row.name;
 const unlocked=actor=>racialRows(actor).filter(x=>x.level<=level(actor));
 const isRecord=x=>x&&typeof x==='object'&&!Array.isArray(x);
 function sync(actor,old=actor,rest=null){
  if(!isRecord(actor))return actor;
  const rows=unlocked(actor).filter(row=>!row.unlimited&&!row.unmanaged);
  const current=actor.职业资源??{};
  if(!rows.length&&!Object.keys(current).some(managed))return actor;
  const pools=Object.fromEntries(Object.entries(current).filter(([name])=>!managed(name)));
  for(const row of rows){
   const name=poolName(row), prior=old?.职业资源?.[name];
   const cap=row.max??1;
   const remaining=prior===undefined?cap:Number.isSafeInteger(prior?.上限)&&Number.isSafeInteger(prior?.剩余)?Math.max(0,cap-Math.max(0,Math.min(prior.上限,prior.上限-prior.剩余))):0;
   pools[name]={上限:cap,恢复:row.rest,剩余:rest==='长休'||rest==='短休'&&row.rest==='短休'?cap:remaining};
  }
  return {...actor,职业资源:pools};
 }
 const knownAncestry=actor=>typeof actor?.种族==='string'&&actor.种族.trim()&&!/^(待定|未知)$/u.test(actor.种族.trim());
 function lockIdentity(actor,prior){
  if(!actor||!knownAncestry(prior)||actor.种族===prior.种族)return actor;
  // This is biological ancestry, not the current disguise, form, origin, or a lich ritual state.
  return {...actor,种族:prior.种族};
 }
 function stateSync(state,before=state){
  if(!state?.主角)return state;
  const allies=state.同伴档案??{};
  const normalize=(actor,old)=>{
    let next=lockIdentity(actor,old);
    if(next&&old&&knownAncestry(old)&&bg3KhIdentity(next.种族)){next={...next};if(bg3KhState(old))next.科拉瓦传承=old.科拉瓦传承;else delete next.科拉瓦传承;}
    if(!next||!bg3WowSpeciesOptions(next))return sync(next,old??null);
    const registered={...next};
    if(old&&knownAncestry(old)){
      if(old.艾泽拉斯起源)registered.艾泽拉斯起源=old.艾泽拉斯起源;
      else delete registered.艾泽拉斯起源;
    }
    return sync(bg3WowSpeciesChoose(registered),old??null);
  };
  return {...state,主角:normalize(state.主角,before?.主角),同伴档案:Object.fromEntries(Object.entries(allies).map(([id,a])=>[id,normalize(a,before?.同伴档案?.[id])]))};
 }
 const available=(row,actor,inCombat)=>row.unlimited||row.outsideCombatUnlimited&&!inCombat||(actor?.职业资源?.[poolName(row)]?.剩余??1)>0;
 const aliases=row=>[row.name,...(row.aliases??[])];
 function validExpense(event,actor,clause,reply,inCombat,id){
  if(!clause||event.数量!==1)return false;
  const row=unlocked(actor).find(r=>!r.unlimited&&!r.unmanaged&&poolName(r)===event.资源);
  if(!row||!available(row,actor,inCombat))return false;
  const evidence=String(event.依据??'').trim().replace(/[。！？；.!?;]+$/u,'').trimEnd();
  const factual=String(reply??'').replace(/[「『“"][^」』”"\r\n]*[」』”"]/gu,'');
  if(!factual.includes(evidence))return false;
  const body=clause.body.replace(/[「『“"][^」』”"\r\n]*[」』”"]/gu,'');
  if(/(?:如果|据说|打算|未能|并未|没能|试图|准备|能否|拟|可能|将要|想要|取消|没有|失败于施放)/u.test(body))return false;
  const names=id==='主角'?['你','玩家','主角',actor?.姓名]:[id,actor?.姓名];
  const worgen=row.wow&&row.name==='疾步夜行';return names.some(n=>n&&body.includes(n))&&aliases(row).some(n=>body.includes(n))&&(/(?:施放|施展|使出|发动|释放|喷吐|唤起|催动|呼出|喷出|唤醒|启用)/u.test(body)||worgen&&/(?:先攻|化作|完成变身|变为|进入狼人形态)/u.test(body));
 }
 function prompt(actor){
  if(!actor?.种族)return [];
  const active=unlocked(actor),inCombat=true;
  const abilities=active.map(row=>{
   const ability=row.ability==='无'||!row.ability?'':'（'+row.ability+'）';
   const displayName=[row.name,ability,(row.wow||row.khoravar)&&row.isSpell&&Number.isFinite(row.hit)?'（法术攻击 '+(row.hit>=0?'+':'')+row.hit+'／豁免 DC '+row.dc+'）':''].join('');
   if(row.unmanaged)return [displayName,row.detail].join(' ');
   if(row.unlimited)return [displayName,'不占位',row.detail].filter(Boolean).join(' ');
   const cap=row.max??1;const remaining=(actor.职业资源?.[poolName(row)]?.剩余??cap)+'/'+cap;
   const label='【'+poolName(row)+'】';
   const note=row.outsideCombatUnlimited?'；非战斗不消耗':'';
   return [displayName,remaining,row.oncePerCombat?'每战一次':row.rest,note,label,row.detail].filter(Boolean).join(' ');
  });
  return [...renderFacts(actor),...abilities];
 }
 function essenceSpell(actor,item,combat=true){
  const n=key(item?.plainName??item?.name).split('(')[0];
  return unlocked(actor).some(r=>r.isSpell&&!r.unmanaged&&aliases(r).some(v=>key(v)===n)&&available(r,actor,combat));
 }
 return {source,dragons,racialRows,renderFacts,checkMode,managed,poolName,sync,stateSync,knownAncestry,acknowledgedRest,validExpense,prompt,essenceSpell};
}

const bg3Race=makeRaceEngine();
let configuredRaceCatalog = [];

function compactRaceCatalog(raceGroups) {
  if (!Array.isArray(raceGroups)) return [];
  if (raceGroups.length && !Array.isArray(raceGroups[0]?.items)) {
    return raceGroups.filter(item => item && typeof item.name === 'string');
  }
  return raceGroups.flatMap(group => (group?.items ?? []).map(item => ({
    name: item.name,
    ancestryId:item.ancestryId,origin:item.origin,subraceIds:item.subraceIds??{},
    source: item.source ?? '',
    summary: item.summary ?? '',
    subraces: Array.isArray(item.subraces) ? item.subraces : [],
    subraceDetails: item.subraceDetails && typeof item.subraceDetails === 'object' ? item.subraceDetails : {},
  })));
}

function configureRaceCatalog(raceGroups) {
  configuredRaceCatalog = compactRaceCatalog(raceGroups);
  return configuredRaceCatalog;
}

function racialShortKey(value) {
  return String(value ?? '').split(/[（(]/u)[0].trim();
}

function splitTrailingParen(text) {
  const str = String(text ?? '').trim();
  if (!str || !/[）)]$/u.test(str)) return null;
  let depth = 0;
  for (let i = str.length - 1; i >= 0; i--) {
    const ch = str[i];
    if (ch === '）' || ch === ')') depth++;
    else if (ch === '（' || ch === '(') {
      depth--;
      if (depth === 0) {
        const head = str.slice(0, i).trim();
        const inner = str.slice(i + 1, -1).trim();
        return head ? { head, inner } : null;
      }
    }
  }
  return null;
}

const isSourceTag = inner => !/^[\u4e00-\u9fff]/u.test(inner);

function parseAncestry(raceValue, subraceValue = '', raceCatalog = configuredRaceCatalog) {
  const catalog = raceCatalog?.length ? compactRaceCatalog(raceCatalog) : configuredRaceCatalog;
  const rawRace = String(raceValue ?? '').trim();
  const explicitSub = String(subraceValue ?? '').trim();
  let race = rawRace;
  let subrace = explicitSub;
  if (!subrace && rawRace) {
    const exactRace = catalog.find(entry => entry.name === rawRace);
    if (!exactRace) {
      const split = splitTrailingParen(rawRace);
      if (split) {
        const headKnown = catalog.some(entry => entry.name === split.head || racialShortKey(entry.name) === split.head);
        const innerIsSub = catalog.some(entry => entry.subraces?.includes(split.inner));
        if (headKnown || innerIsSub || !isSourceTag(split.inner)) {
          race = split.head;
          subrace = split.inner;
        }
      }
    }
  }
  const wow=wowIdentity(rawRace,explicitSub);
  if(wow){const {r,b}=wow;return {rawRace,race:r.name,subrace:b?.label??'',baseRace:r.id,baseSubrace:b?.id??'',tags:new Set([r.id,...(b?[b.id]:[])])};}
  const baseRace = racialShortKey(race);
  const baseSubrace = racialShortKey(subrace);
  const tags = new Set([rawRace, race, baseRace, subrace, baseSubrace].filter(Boolean));
  return { rawRace, race, subrace, baseRace, baseSubrace, tags };
}

function resolveRacialCatalogEntry(raceValue, subraceValue = '', raceCatalog = configuredRaceCatalog) {
  const catalog = raceCatalog?.length ? compactRaceCatalog(raceCatalog) : configuredRaceCatalog;
  const parsed = parseAncestry(raceValue, subraceValue, catalog);
  if (!parsed.rawRace && !parsed.subrace) return null;
  const byExactRace = catalog.find(entry => entry.name === parsed.race || entry.name === parsed.rawRace);
  if (byExactRace) {
    const matchedSub = parsed.subrace
      ? (byExactRace.subraces.find(name => name === parsed.subrace || racialShortKey(name) === parsed.baseSubrace) ?? '')
      : '';
    return {
      raceEntry: byExactRace,
      raceName: byExactRace.name,
      subraceName: matchedSub,
      source: byExactRace.source,
      summary: byExactRace.summary,
      subraceDetail: matchedSub ? (byExactRace.subraceDetails?.[matchedSub] ?? '') : '',
    };
  }
  const bySubrace = catalog.find(entry =>
    entry.subraces.some(name => name === parsed.rawRace || racialShortKey(name) === parsed.baseRace));
  if (bySubrace) {
    const matchedSub = bySubrace.subraces.find(name => name === parsed.rawRace || racialShortKey(name) === parsed.baseRace) ?? '';
    return {
      raceEntry: bySubrace,
      raceName: bySubrace.name,
      subraceName: matchedSub,
      source: bySubrace.source,
      summary: bySubrace.summary,
      subraceDetail: matchedSub ? (bySubrace.subraceDetails?.[matchedSub] ?? '') : '',
    };
  }
  const byShortRace = catalog.find(entry => racialShortKey(entry.name) === parsed.baseRace);
  if (byShortRace) {
    const matchedSub = parsed.subrace
      ? (byShortRace.subraces.find(name => name === parsed.subrace || racialShortKey(name) === parsed.baseSubrace) ?? '')
      : '';
    return {
      raceEntry: byShortRace,
      raceName: byShortRace.name,
      subraceName: matchedSub,
      source: byShortRace.source,
      summary: byShortRace.summary,
      subraceDetail: matchedSub ? (byShortRace.subraceDetails?.[matchedSub] ?? '') : '',
    };
  }
  return null;
}

function racialAcRules(raceValue) {
  if (bg3WowTaurenAc(raceValue)) return {bonus:1,label:'牦牛人天生防护 AC +1'};
  const { tags } = parseAncestry(raceValue);
  if (tags.has('龟人')) {
    return { fixedUnarmored: 17, bonus: 0, label: '龟人天生龟壳（未穿甲固定 AC 17，可持盾）' };
  }
  if (tags.has('机关人')) {
    return { bonus: 1, label: '机关人战锻构装体（天生护甲 AC +1）' };
  }
  if (tags.has('蜥蜴人') || tags.has('自动人偶') || tags.has('螳螂人')) {
    return { naturalUnarmoredBase: 13, naturalAbility: '敏捷', bonus: 0, label: '天生自然护甲（未穿甲 AC 13 + 敏捷修正）' };
  }
  if (tags.has('象人')) {
    return { naturalUnarmoredBase: 12, naturalAbility: '体质', bonus: 0, label: '象人厚皮护甲（未穿甲 AC 12 + 体质修正）' };
  }
  return { bonus: 0 };
}

function racialHpPerLevel(raceValue) {
  const wow=wowIdentity(raceValue);if(wow)return wow.r.id==='wow_dwarf'?1:0;
  const { tags } = parseAncestry(raceValue);
  return tags.has('黄金矮人') ? 1 : 0;
}

function racialInitiativeBonus(actor) {
  const { tags } = parseAncestry(actor?.种族 ?? actor?.race, actor?.subrace);
  if (!tags.has('兔人')) return 0;
  return growthProficiency(actor?.等级);
}

function hasHalflingLucky(raceValue) {
  const { tags } = parseAncestry(raceValue);
  return ['半身人', '轻足半身人', '壮心半身人', '鬼智半身人'].some(name => tags.has(name));
}

function applyHalflingLucky(actor, dieValue, roll) {
  if (dieValue !== 1 || !hasHalflingLucky(actor?.种族)) {
    return { value: dieValue, rerolled: false };
  }
  const reroll = roll(20);
  return { value: reroll, rerolled: true, from: 1 };
}

const poisonResistAncestries = ['矮人', '黄金矮人', '盾矮人', '灰矮人', '壮心半身人', '机关人', '重生者', '蛇人', '土灵'];

function racialCheckAdvantage(raceValue, check) {
  if (!raceValue || !check) return null;
  const newMode=bg3Race.checkMode(raceValue,check);if(newMode)return newMode; if(b2Core(raceValue))return null;
  const { tags } = parseAncestry(raceValue);
  if (check === '隐匿') {
    if (tags.has('轻足半身人')) return '轻足半身人隐匿优势';
    if (tags.has('螳螂人') && tags.has('星界猎手')) return '螳螂人变色甲壳隐匿优势';
  }
  if (check === '毒素豁免' && poisonResistAncestries.some(name => tags.has(name))) {
    return '种族毒素豁免优势';
  }
  if (check === '死亡豁免' && tags.has('重生者')) {
    return '重生者死亡豁免优势';
  }
  return null;
}

function hasVariantHumanFreeFeat(raceValue, subraceValue = '') {
  const { tags } = parseAncestry(raceValue, subraceValue);
  return tags.has('变体人类');
}

function racialRecommendedSkills(raceValue, subraceValue = '') {
  const { tags } = parseAncestry(raceValue, subraceValue);
  const picks = [];
  const add = (...skills) => { for (const s of skills) if (!picks.includes(s)) picks.push(s); };
  if (tags.has('木精灵')) add('察觉', '隐匿');
  else if (tags.has('精灵') || tags.has('卓尔') || tags.has('高精灵') || tags.has('海精灵') || tags.has('雅灵') || tags.has('影灵') || tags.has('星界精灵')) add('察觉');
  if (tags.has('半木精灵')) add('隐匿');
  if (tags.has('半兽人')) add('威吓');
  if (tags.has('斑猫人')) add('察觉', '隐匿');
  if (tags.has('兔人')) add('察觉');
  if (tags.has('枭人') || tags.has('熊地精') || tags.has('地精')) add('隐匿');
  if (tags.has('歌利亚')) add('运动');
  if (tags.has('狮人')) add('运动', '威吓', '察觉', '求生');
  if (tags.has('科尔族')) add('运动', '体操');
  if (tags.has('龟人')) add('求生');
  if (tags.has('蜥蜴人')) add('察觉', '隐匿', '自然', '求生', '驯兽');
  if (tags.has('人马')) add('驯兽', '医药', '自然', '求生');
  if (tags.has('半羊人')) add('表演', '游说');
  if (tags.has('以太裔')) add('威吓');
  return picks;
}

function racialCantripHint(raceValue, subraceValue = '') {
  const { tags } = parseAncestry(raceValue, subraceValue);
  if (tags.has('高精灵') || tags.has('半高精灵')) return '自带 1 个法师戏法（切至「戏法」分类可直接挑选）';
  if (tags.has('卓尔') || tags.has('席德瑞恩卓尔') || tags.has('罗丝誓约卓尔') || tags.has('半卓尔')) return '自带舞光术/光系戏法（切至「戏法」分类可挑选）';
  if (tags.has('阿斯蒙蒂斯提夫林') || tags.has('扎瑞尔提夫林')) return '自带奇术戏法（切至「戏法」分类可直接挑选）';
  if (tags.has('梅菲斯特提夫林') || tags.has('吉斯洋基人') || tags.has('吉斯泽莱人')) return '自带法师之手戏法（切至「戏法」分类可直接挑选）';
  if (tags.has('森林侏儒')) return '自带初级幻影戏法（切至「戏法」分类可直接挑选）';
  if (tags.has('妖精')) return '自带德鲁伊伎俩戏法（切至「戏法」分类可直接挑选）';
  if (tags.has('提夫林')) return '提夫林血脉自带 1 个种族戏法（如奇术或法师之手，切至「戏法」分类挑选）';
  if (tags.has('星界精灵')) return '自带 1 个光系戏法（切至「戏法」分类可挑选）';
  if (tags.has('狗头人')) return '龙血狗头人可选 1 个额外术士戏法（切至「戏法」分类挑选）';
  if (tags.has('狐人')) return '沙海行商队可选 1 个应急伤害戏法（切至「戏法」分类挑选）';
  return '当前种族含额外 1 个种族戏法名额（切至「戏法」分类可挑选）';
}

function legacyRacialProficiencyGrants(raceValue) {
  const { baseRace, baseSubrace, tags } = parseAncestry(raceValue);
  const weapons = new Set();
  const armor = new Set();
  const has = (...names) => names.some(name => tags.has(name));
  if (has('半精灵', '半高精灵', '半木精灵', '半卓尔') || (baseRace === '人类' && (!baseSubrace || baseSubrace === '标准人类')) || has('标准人类')) {
    ['矛', '长矛', '长柄刀', '戟', '长戟', '长柄斧', '战戟'].forEach(name => weapons.add(name));
    ['轻甲', '盾牌'].forEach(name => armor.add(name));
  }
  if (has('高精灵', '木精灵') || (baseRace === '精灵' && !baseSubrace)) {
    ['长剑', '短剑', '短弓', '长弓'].forEach(name => weapons.add(name));
  }
  if (has('卓尔', '席德瑞恩卓尔', '罗丝誓约卓尔')) {
    ['细剑', '短剑', '手弩'].forEach(name => weapons.add(name));
  }
  if (has('矮人', '盾矮人', '黄金矮人', '灰矮人')) {
    ['战斧', '手斧', '轻锤', '战锤'].forEach(name => weapons.add(name));
  }
  if (has('盾矮人')) {
    ['轻甲', '中甲'].forEach(name => armor.add(name));
  }
  if (baseRace === '吉斯洋基人' && (!baseSubrace || baseSubrace === '吉斯洋基人')) {
    ['短剑', '长剑', '巨剑'].forEach(name => weapons.add(name));
    ['轻甲', '中甲'].forEach(name => armor.add(name));
  }
  if (baseRace === '吉夫河马人') {
    weapons.add('火器');
  }
  return { weapons: [...weapons], armor: [...armor] };
}

function racialMechanicalHighlights(actor) {
  const raceValue = actor?.种族;
  if (!raceValue || /^(?:待定|未知)$/.test(String(raceValue).trim())) return [];
  const items = [];
  const { weapons, armor } = racialProficiencyGrants(raceValue);
  if (armor.length) items.push('护甲熟练：' + armor.join('、'));
  if (weapons.length) items.push('武器熟练：' + weapons.join('、'));
  const ac = racialAcRules(raceValue);
  if (ac.label) items.push(ac.label);
  const hp = racialHpPerLevel(raceValue);
  if (hp) items.push(`矮人韧性（每级生命上限 +${hp}）`);
  const init = racialInitiativeBonus(actor);
  if (init) items.push(`野兔扳机（先攻 +${init}）`);
  if (hasHalflingLucky(raceValue)) items.push('半身人幸运（检定掷出自然 1 自动重掷）');
  const stealthAdv = racialCheckAdvantage(raceValue, '隐匿');
  if (stealthAdv) items.push(stealthAdv);
  const poisonAdv = racialCheckAdvantage(raceValue, '毒素豁免');
  if (poisonAdv) items.push(poisonAdv);
  const deathAdv = racialCheckAdvantage(raceValue, '死亡豁免');
  if (deathAdv) items.push(deathAdv);
  return [...new Set([...items,...bg3Race.prompt(actor)])];
}


const bg3KhSkills=['运动','体操','巧手','隐匿','奥秘','历史','调查','自然','宗教','驯兽','洞悉','医药','察觉','求生','欺瞒','威吓','表演','游说'];
const bg3KhTools=['炼金工具','酿酒工具','书法工具','木匠工具','制图工具','鞋匠工具','厨师用具','玻璃匠工具','珠宝匠工具','皮革匠工具','石匠工具','画家用具','陶匠工具','铁匠工具','修补匠工具','织布工具','木雕工具','易容工具','伪造工具','草药工具','导航工具','制毒工具','盗贼工具','骰子套组','纸牌套组','长笛','鲁特琴','鼓','里拉琴','号角','诗琴','维奥尔琴'];
const bg3KhAbilities={INT:'智力',WIS:'感知',CHA:'魅力'};
const bg3KhCantrips={"fire_bolt":{"name":"火焰箭"},"ray_of_frost":{"name":"冷冻射线"},"mage_hand":{"name":"法师之手"},"minor_illusion":{"name":"初级幻影"},"guidance":{"name":"神导术"},"sacred_flame":{"name":"圣火术"},"thaumaturgy":{"name":"奇术"},"friends":{"name":"交友术"},"shillelagh":{"name":"橡棍术"},"produce_flame":{"name":"燃火术"},"thorn_whip":{"name":"荆棘之鞭"},"bone_chill":{"name":"冻寒之触"},"booming_blade":{"name":"轰鸣剑（TCE）"},"prestidigitation":{"name":"魔法伎俩"},"green_flame_blade":{"name":"翠炎剑（TCE）"},"poison_spray":{"name":"毒气喷溅"},"light_cantrip":{"name":"光亮术"},"shocking_grasp":{"name":"电爪"},"toll_the_dead":{"name":"亡者丧钟（XGE）"},"mending":{"name":"修复术"},"mind_sliver":{"name":"心灵鞭挞（TCE）"},"druidcraft":{"name":"德鲁伊伎俩"}};
function bg3KhIdentity(value){return /^(?:科拉瓦(?:[（(]艾伯伦[）)])?|dnd5e_khoravar)$/u.test(String(value??'').trim());}
function bg3KhInitial(race,pick){
  if(!bg3KhIdentity(race)||!Object.hasOwn(bg3KhAbilities,pick?.khAbility??''))return null;
  const choice=String(pick.khTraining??'');
  const i=choice.indexOf(':'); if(i<0)return null;
  const k=choice.slice(0,i),label=choice.slice(i+1);
  if(!(k==='skill'?bg3KhSkills:k==='tool'?bg3KhTools:[]).includes(label))return null;
  return {施法属性:pick.khAbility,熟练类别:k,熟练:label,戏法:'friends'};
}
function bg3KhState(a){
 const r=a?.科拉瓦传承;
 if(!bg3KhIdentity(a?.种族)||!r||!Object.hasOwn(bg3KhCantrips,r.戏法))return null;
 return bg3KhInitial(a.种族,{khAbility:r.施法属性,khTraining:r.熟练类别+':'+r.熟练})?r:null;
}
function bg3KhTraining(a,k){
 const s=bg3KhState(a);return s?.熟练类别===k?[s.熟练]:[];
}
function bg3KhRest(a,day){
 const s=bg3KhState(a);return s&&Number.isInteger(day)&&day>0&&s.可更换日!==day?{...a,科拉瓦传承:{...s,可更换日:day,已改戏法:false,已改熟练:false}}:a;
}
function bg3KhSwap(a,day,key,v){
 const s=bg3KhState(a);
 if(!s||!Number.isInteger(day)||day<1||s.可更换日!==day)return a;
 if(key==='spell'&&!s.已改戏法&&s.戏法!==v&&Object.hasOwn(bg3KhCantrips,v))return {...a,科拉瓦传承:{...s,戏法:v,已改戏法:true}};
 if(key==='training'&&!s.已改熟练){
  const next=bg3KhInitial(a.种族,{khAbility:s.施法属性,khTraining:v});
  if(next&&(next.熟练!==s.熟练||next.熟练类别!==s.熟练类别))return {...a,科拉瓦传承:{...s,熟练类别:next.熟练类别,熟练:next.熟练,已改熟练:true}};
 }
 return a;
}
function bg3KhRows(a){
 const s=bg3KhState(a);if(!s)return null;
 const ability=bg3KhAbilities[s.施法属性], item=bg3KhCantrips[s.戏法];
 const score=typeof gearAbility==='function'?gearAbility(a,ability):a.六维属性?.[ability]??10;
 const bonus=2+Math.floor((Math.max(1,Math.min(20,Number(a.等级)||1))-1)/4)+Math.floor((score-10)/2);
 const spellBonus=typeof equippedBonuses==='function'?equippedBonuses(a).spell??0:0;
 const dcBonus=typeof gear13Dynamic==='function'?gear13Dynamic(a).spellDC??0:0;
 return [{name:item.name,level:1,ability,isSpell:true,unlimited:true,wow:false,hit:bonus+spellBonus,dc:8+bonus+dcBonus,khoravar:true,
          detail:'精类赠礼，不占职业戏法配额。'}];
}
function bg3KhDescription(a){
 if(!bg3KhIdentity(a?.种族))return null;
 const s=bg3KhState(a);
 if(!s)return ['科拉瓦旧角色：保留此前实际获得的熟练、法术及桌面裁定，不自动转换为 2025 版。'];
 return ['科拉瓦（2025）：中型类人生物，30 尺步行，60 尺黑暗视觉；防止或解除魅惑的豁免具有优势。',
  '当前种族额外'+(s.熟练类别==='skill'?'技能':'工具')+'熟练：'+s.熟练+'；不追加武器、护甲或另一类熟练。长休后可以替换。',
  '抗昏睡（DM 裁定）：将一次防止或解除昏迷的失败豁免改为成功，再使用前需完成 1d4 次长休。不等同于魔法睡眠免疫。'];
}


function racialPromptSummary(actor, raceCatalog = configuredRaceCatalog) {
  const kh=bg3KhDescription(actor);if(kh)return [...kh,...(typeof bg3Race!=="undefined"?bg3Race.prompt(actor):[])].join(" ｜ ");
  const wowFacts=wowRenderFacts(actor);
  if(wowFacts)return wowFacts[0];

  const raceValue = String(actor?.种族 ?? '').trim();
  if (!raceValue || /^(?:待定|未知)$/.test(raceValue)) return '';
  const resolved = resolveRacialCatalogEntry(raceValue, '', raceCatalog);
  const textParts = [];
  if (resolved?.summary) textParts.push(resolved.summary);
  if (resolved?.subraceDetail && resolved.subraceDetail !== resolved.summary) textParts.push(resolved.subraceDetail);
  const mechanical = racialMechanicalHighlights(actor);
  const parts = [
    raceValue,
    ...textParts,
    mechanical.length ? '程序已联动：' + mechanical.join('；') : '',
  ].filter(Boolean);
  return parts.length > 1 ? parts.join(' ｜ ') : '';
}

function racialHudDetail(actor, raceCatalog = configuredRaceCatalog) {
  const kh=bg3KhDescription(actor);if(kh)return {title:actor.种族,source:bg3KhState(actor)?"Eberron: Forge of the Artificer (2025)":"旧角色",summary:kh.join(" "),subraceDetail:"",mechanical:bg3Race.prompt(actor)};
  const wowFacts=wowRenderFacts(actor);
  if(wowFacts){
    const racial=(wowRaceRows(actor)??[]).filter(row=>row.isSpell&&row.level<=Math.max(1,Number(actor.等级)||1));
    return {title:String(actor.种族),source:'D&D×魔兽世界 · 艾泽拉斯',summary:wowFacts.join(' '),subraceDetail:'',
      mechanical:racial.map(row=>row.name+(row.ability?'（'+row.ability+'／攻击 '+(row.hit>=0?'+':'')+row.hit+'／DC '+row.dc+'）':'')+
        (row.unlimited?'':' '+(actor.职业资源?.[bg3Race.poolName(row)]?.剩余??row.max)+'/'+row.max+'／'+row.rest))};
  }

  const raceValue = String(actor?.种族 ?? '').trim();
  if (!raceValue || /^(?:待定|未知)$/.test(raceValue)) return null;
  const resolved = resolveRacialCatalogEntry(raceValue, '', raceCatalog);
  const mechanical = racialMechanicalHighlights(actor);
  return {
    title: raceValue,
    source: resolved?.source ?? '',
    summary: resolved?.summary ?? '',
    subraceDetail: resolved?.subraceDetail ?? '',
    mechanical,
  };
}


const legacyHitPoints = { 健康:10, 轻伤:7, 重伤:3, 濒死:0, 未知:10 };
const pactPrefix = '契约法术位';
const bg3SpellRings = '一二三四五六七八九';
const bg3ArcanumSuffix = '〔秘法奥秘〕';
const bg3ArcanumRanks = level => [6,7,8,9].filter(rank => level >= 2*rank-1);
const bg3ArcanumName = rank => '秘法奥秘（'+bg3SpellRings[rank-1]+'环）';
const bg3ArcanumNameRank = str => Number(str.match(/（([6-9])环）〔秘法奥秘〕$/u)?.[1] || 0);
const bg3ArcanumPoolRank = str => {const n=str.match(/^秘法奥秘（([六七八九])环）$/u)?.[1];return n?bg3SpellRings.indexOf(n)+1:0;};
function bg3MaxTrackSpell(name,career,rules){const row=rules?.spellSlotTables?.[castingTrack(name,career,rules)]?.[career.等级]??{}; return Math.max(0,...Object.entries(row).filter(([,v])=>v>0).map(([k])=>bg3SpellRings.indexOf(k.match(/([一二三四五六七八九])环/u)?.[1]??'无')+1));}
function bg3HasArcanum(actor,item){return Boolean(item&&actor) && bg3ArcanumRanks(actor.职业等级?.邪术师?.等级??0).includes(item.spellLevel) && actor.已掌握法术与特性?.includes(item.name+bg3ArcanumSuffix);}

const sorcererMetamagicLevel = 2;
const isMetamagic = item => item.school === '超魔';
const metamagicSpellName = name => /^(?:成双|孪生|精细|精妙|快速|瞬发)法术(?:$|[（(])/u.test(name) || /[（(]超魔(?:[·）)])/u.test(name);
const actorSorcererLevel = actor => actor?.职业等级?.术士?.等级 ?? 0;
const thirdCasters = { 战士:'奥法骑士', 游荡者:'诡术师' };
const armorTypes = {
  ar_leather_armor: { type: 'light', base: 11 },
  ar_studded_leather: { type: 'light', base: 12 },
  ar_hide_armor: { type: 'medium', base: 12 },
  ar_chain_shirt: { type: 'medium', base: 13 },
  ar_scale_mail: { type: 'medium', base: 14 },
  ar_breastplate: { type: 'medium', base: 14 },
  ar_half_plate: { type: 'medium', base: 15 },
  ar_chain_mail: { type: 'heavy', base: 16 },
  ar_splint_mail: { type: 'heavy', base: 17 },
};
const shieldIds = new Set(['ar_shield', 'ar_tower_shield']);
const acBonusIds = new Set(['ar_cloak_protection', 'tr_ring_minor_ward']);

function combatAbilityModifier(score) {
  return Math.floor(((score ?? 10) - 10) / 2);
}

function combatHitDie(name, rules) {
  return rules.classProgression[name]?.hitDie ?? 8;
}

function hasTough(feats) {
  return feats.some(feat => feat.split(/[（(]/)[0].trim() === '健壮');
}

function combatHpFromStatus(status) {
  return { 当前:legacyHitPoints[status] ?? 10, 最大:10, 临时:0 };
}

function combatHealthStatus(hp) {
  if (hp.当前 === 0) return '濒死';
  const ratio = hp.当前 / hp.最大;
  if (ratio <= 0.35) return '重伤';
  return ratio < 0.8 ? '轻伤' : '健康';
}

function withCombatHealth(actor, statusKey) {
  const hp = actor.生命值;
  const status = actor[statusKey];
  return { ...actor, 生命值:hp ?? combatHpFromStatus(status),
    [statusKey]:hp && status !== '未知' ? combatHealthStatus(hp) : status };
}

function openingArmorClass(className, ability, gearIds, race = '') {
  const dex = combatAbilityModifier(ability.敏捷);
  const shield = gearIds.some(id => shieldIds.has(id));
  const armor = gearIds.map(id => armorTypes[id]).filter(Boolean);
  const raceAc = racialAcRules(race);
  const classUnarmored = 10 + dex + (className === '野蛮人' ? combatAbilityModifier(ability.体质) :
    className === '武僧' && !shield ? combatAbilityModifier(ability.感知) : 0);
  const racialUnarmored = raceAc.fixedUnarmored ?? (raceAc.naturalUnarmoredBase
    ? raceAc.naturalUnarmoredBase + combatAbilityModifier(ability[raceAc.naturalAbility]) : 0);
  const unarmored = Math.max(classUnarmored, racialUnarmored);
  const base = armor.length ? Math.max(...armor.map(({ type, base: value }) =>
    value + (type === 'light' ? dex : type === 'medium' ? Math.min(2,dex) : 0))) : unarmored;
  const wardBonus = gearIds.filter(id => acBonusIds.has(id)).length;
  return Math.max(10, base + (shield ? 2 : 0) + wardBonus + (raceAc.bonus ?? 0));
}

function castingTrack(name, career, rules) {
  const subclass = career.子职?.split(/[（(]/)[0].trim();
  if (career.等级 >= 3 && (subclass === '秘术宗' || (subclass && subclass === thirdCasters[name]))) return 'third';
  if (name === '奇械师') return 'half_artificer';
  if (name === "守望者" && subclass === "龙血后裔" && career.等级 >= 3) return "third";
  if(name==='地狱骑士'&&rules.classProgression?.[name]?.architectOfRuin&&career.等级>=3&&["筑灭师","契约建筑师"].includes(subclass))return 'illArchitect';
  if (['枪手','铳士'].includes(name) && rules.classProgression[name]?.spellslingerThirdCaster===true && career.等级>=3 && ['魔导符文枪手','魔弹客'].includes(subclass)) return 'third';
  return rules.classProgression[name]?.casterType;
}

function r22aProfaneSoul(career,rules){
  const name=(career?.子职??'').split(/[（(]/u)[0].trim();
  return rules.classProgression?.血猎手?.profaneSoulPact===true &&
    career?.等级>=3 && ['亵渎之魂教团','渎魂圣约'].includes(name);
}
const r22aProfaneRanks = (level)=>level<6?[1,1]:level<7?[1,2]:level<13?[2,2]:level<19?[3,2]:[4,2];
function spellSlotLimits(classes, rules) {
  const tables = rules.spellSlotTables;
  const standard = [];
  const limits = {};
  for (const [name, career] of Object.entries(classes)) {
    const track = castingTrack(name,career,rules);
    const level = career.等级;
    if (track === 'pact') {
      const combined = name==='邪术师' && r22aProfaneSoul(classes.血猎手,rules)
        ? Math.min(20,level+Math.floor(classes.血猎手.等级/3)) : level;
      for (const [slot,max] of Object.entries(tables.pact[combined] ?? {})) limits[slot] = (limits[slot] ?? 0) + max;
    } else if (name==='血猎手' && !classes.邪术师?.等级 && r22aProfaneSoul(career,rules)){
      const [rank,max] = r22aProfaneRanks(level);
      limits[pactPrefix+'（'+['一','二','三','四'][rank-1]+'环）']=max;
    } else if (['full','half','half_artificer','third','illArchitect'].includes(track)) {
      standard.push({ track, level });
    }
  }
  if (standard.length === 1) {
    const [{ track, level }] = standard;
    return { ...tables[track][level], ...limits };
  }
  const effective = standard.reduce((sum, { track, level }) => sum + (
    track === 'full' ? level : track === 'half_artificer' ? Math.ceil(level/2) : Math.floor(level/(track === 'third' ? 3 : 2))
  ),0);
  return { ...tables.full[effective], ...limits };
}

function classResourceLimits(classes, abilities, templates) {
  const limits = {};
  for (const [name, { 等级:level, 子职:subclass }] of Object.entries(classes)) {
    for (const resource of templates[name] ?? []) {
      if (resource.minLevel > level || resource.knownSubclasses && !resource.knownSubclasses.includes(subclass?.split(/[（(]/u)[0].trim())) continue;
      const milestone = Object.keys(resource.maxByLevel ?? {}).map(Number).filter(lv => lv <= level).at(-1);
      const 上限 = resource.abilityMod ? Math.max(resource.minMax ?? 0,combatAbilityModifier(abilities[resource.abilityMod])) :
        resource.perLevel ? level * resource.perLevel : resource.maxByLevel?.[milestone] ?? 0;
      const 恢复 = level >= (resource.shortRestAtLevel ?? Infinity) ? '短休' : resource.rest;
      const previous = limits[resource.name];
      if (!previous || 上限 > previous.上限) limits[resource.name] = { 上限, 恢复 };
    }
  }
  return limits;
}

const spent = value => value ? Math.max(0, value.上限 - value.剩余) : 0;

function combatPools(classes, abilities, rules, previous = {}, feats = previous.已选专长 ?? []) {
  const oldSlots = previous.法术位 ?? {};
  const slotLimits = spellSlotLimits(classes,rules);
  let spentPact = Object.entries(oldSlots).reduce((sum,[name,value]) =>
    sum + (name.startsWith(pactPrefix) && !Object.hasOwn(slotLimits,name) ? spent(value) : 0),0);
  const 法术位 = Object.fromEntries(Object.entries(slotLimits).map(([name, 上限]) => {
    const available = Math.max(0, 上限 - spent(oldSlots[name]));
    const carried = name.startsWith(pactPrefix) ? Math.min(available,spentPact) : 0;
    spentPact -= carried;
    return [name,{ 上限, 剩余:available - carried }];
  }));
  const oldResources = previous.职业资源 ?? {};
  const templates = rules.classResourceTemplates;
  const resourceLimits = classResourceLimits(classes,abilities,templates);
  const wowShapePool=bg3WowPartyShapeData({...previous,职业等级:classes});
  if(wowShapePool)resourceLimits.荒野变形={上限:wowShapePool.uses,恢复:'短休'};
  const wowDice=bg3WowPartySuperiority(bg3WowPartyFighter({...previous,职业等级:classes}));
  if(wowDice)resourceLimits.卓越骰={上限:wowDice.上限,恢复:'短休'};
  for (const rank of bg3ArcanumRanks(classes.邪术师?.等级 ?? 0)) {
    if ((previous.已掌握法术与特性 ?? []).some(name => bg3ArcanumNameRank(name) === rank)) resourceLimits[bg3ArcanumName(rank)]={上限:1,恢复:'长休'};
  }
  const lucky = rules.featSubChoices?.lucky?.resourceGrant;
  if (lucky && feats.some(name => name.split(/[（(]/)[0].trim() === '幸运')) {
    resourceLimits[lucky.name] = { 上限:lucky.max, 恢复:lucky.rest };
  }
  const 职业资源 = Object.fromEntries(Object.entries(resourceLimits).map(([name, pool]) =>
    [name,{ ...pool, 剩余:Math.max(0,pool.上限 - spent(oldResources[name])) }]));
  const managed = new Set(Object.values(templates).flat().map(resource => resource.name));
  return { 法术位, 职业资源:{ ...Object.fromEntries(Object.entries(oldResources).filter(([name]) => !managed.has(name) && !bg3ArcanumPoolRank(name))), ...职业资源 } };
}

function initialCombatStats(className, classes, abilities, feats, gearIds, rules, race = '') {
  const max = Math.max(1, combatHitDie(className,rules) + combatAbilityModifier(abilities.体质) + (hasTough(feats) ? 2 : 0) + racialHpPerLevel(race));
  return { 生命值:{ 当前:max, 最大:max, 临时:0 }, 规则生命上限:max, 护甲等级:openingArmorClass(className,abilities,gearIds,race),
    ...combatPools(classes,abilities,rules,{},feats) };
}

function upgradedCombatStats(actor, className, classes, abilities, feat, rules) {
  const previous = actor.生命值 ?? combatHpFromStatus(actor.生命状态 ?? actor.状态);
  const oldCon = combatAbilityModifier(actor.六维属性.体质);
  const newCon = combatAbilityModifier(abilities.体质);
  const growth = Math.max(1, Math.floor(combatHitDie(className,rules)/2) + 1 + newCon + (hasTough(actor.已选专长) ? 2 : 0) + racialHpPerLevel(actor.种族));
  const retroactive = (newCon - oldCon) * actor.等级 + (hasTough([feat]) ? 2 * (actor.等级 + 1) : 0);
  const gain = growth + retroactive;
  return { 生命值:{ ...previous, 当前:previous.当前 + gain, 最大:previous.最大 + gain },
    ...(actor.规则生命上限 !== undefined ? { 规则生命上限:actor.规则生命上限+gain } : {}),
    ...combatPools(classes,abilities,rules,actor,[...actor.已选专长,feat]) };
}

function r22aResourceBadge(actor,name,pool,rules){
      const active=Object.entries(actor.职业等级??{}).flatMap(([key,career]) =>
        (rules.classResourceTemplates[key]??[]).filter(r=>r.name===name&&r.minLevel<=career.等级)
          .map(r=>({level:career.等级,resource:r})));
      const own=active.length===1?active[0]:null;
      const dice=own&&own.resource.diceByLevel&&Object.entries(own.resource.diceByLevel).filter(([lv])=>+lv<=own.level).at(-1)?.[1];
      const extra=own?.resource.shortRestGain?' · 短休回 '+own.resource.shortRestGain:'';
      return name+(dice?' d'+dice:'')+' '+pool.剩余+'/'+pool.上限+' · '+(name===b2Invis.key?'每战一次／战外不限':pool.恢复)+extra;
    }
function trackedCombatLimits(actor, rules) {
  const classes = actor.职业等级 ?? {};
  const known = Object.keys(classes).length && Object.keys(classes).every(name => Object.hasOwn(rules.classProgression,name));
  return { hp:actor.规则生命上限,
    ...(known ? combatPools(classes,actor.六维属性,rules,{已掌握法术与特性:actor.已掌握法术与特性},actor.已选专长 ?? []) : {}),
  };
}

function restCombatActor(actor, statusKey, long, ratio = long ? 1 : .5) {
  if(['等待重塑','永久死亡'].includes(actor.职业巫妖化?.阶段))return actor;
  actor=gear13RecoverActions(actor,long?'长休':'短休');
  actor=wow13MartialSyncPools(actor,actor,long);
  const wowShapeRest=bg3WowPartyShapePool(actor,actor,!long);
  const hp = actor.生命值 ?? combatHpFromStatus(actor[statusKey]);
  const restore = (pools, recovers) => Object.fromEntries(Object.entries(pools ?? {}).map(([name,pool]) =>
    [name, long || recovers(name,pool) ? { ...pool, 剩余:pool.上限 } : pool]));
  return withCombatHealth({ ...actor,
    ...(long&&actor.能力来源?.debt?{能力来源:{...actor.能力来源,debt:{slots:{},pools:{}}}}:{}),
    生命值:{ 当前:long ? Math.max(1,Math.floor(hp.最大*ratio)) : Math.min(hp.最大, hp.当前 + Math.max(1,Math.ceil(hp.最大*ratio))),
      最大:hp.最大, 临时:long ? 0 : hp.临时 },
    法术位:restore(actor.法术位,name => name.startsWith(pactPrefix)),
    职业资源:Object.fromEntries(Object.entries(restore(actor.职业资源,(_name,pool) => pool.恢复 === '短休')).map(([name,pool])=>
      [name,name==='荒野变形'&&wowShapeRest?wowShapeRest:!long && name==='灵能能量骰' && Object.entries(actor.职业等级??{}).some(([key,career])=>['灵能师','灵能使'].includes(key)&&career.等级>=1)
        ? {...pool,剩余:Math.min(pool.上限,(actor.职业资源[name]?.剩余??0)+1)}
        : !long && name==='灵光一闪' && actor.职业等级?.奇械师?.等级>=14
          ? {...pool,剩余:Math.min(pool.上限,(actor.职业资源[name]?.剩余??0)+1)} : pool])),
  },statusKey);
}

function protectiveTrainingType(id) {
  if (shieldIds.has(id)) return '盾牌';
  return ({light:'轻甲',medium:'中甲',heavy:'重甲'})[armorTypes[id]?.type];
}

// Reuse the AC table used by openingArmorClass.
function armorLabel(id) {
  const armor = armorTypes[id];
  if (armor) return '基础 AC '+armor.base+({light:' + 敏捷修正',medium:' + 敏捷修正（最高 +2）',heavy:''})[armor.type];
  if (shieldIds.has(id)) return '护甲 AC +2';
  if (acBonusIds.has(id)) return '护甲 AC +1';
}


// Sword Coast card rules. Catalog ids are stable. Names resolve legacy inventory rows.
const weaponRule = (dice,kind,stat,traits,extra={}) => ({dice,kind,stat,traits,...extra});
const gearSkill = (skills,traits='',extra={}) => ({skills,traits,...extra});
const gearBuff = (buff,turns,traits,extra={}) => ({buff,turns,traits,...extra});
const loadoutRules = {
  wp_longsword:weaponRule('1d8','挥砍','力量','多用',{two:'1d10'}),
  wp_greatsword:weaponRule('2d6','挥砍','力量','重型 · 双手'),
  wp_greataxe:weaponRule('1d12','挥砍','力量','重型 · 双手'),
  wp_rapier:weaponRule('1d8','穿刺','灵巧','单手'),
  wp_twin_daggers:weaponRule('1d4','穿刺','灵巧','成对 · 可投掷',{pair:true}),
  wp_longbow:weaponRule('1d8','穿刺','敏捷','远程 · 附箭袋',{bow:true}),
  wp_hand_crossbows:weaponRule('1d6','穿刺','敏捷','远程 · 成对',{pair:true,bow:true}),
  wp_quarterstaff:weaponRule('1d6','钝击','力量','奥术法器',{two:'1d8',skills:{奥秘:1}}),
  wp_pact_blade:weaponRule('1d6','穿刺','灵巧','邪术师可改用魅力',{pact:true,hit:1}),
  wp_mace_holy:weaponRule('1d6','钝击','力量','圣徽',{skills:{宗教:1}}),
  wp_lute:gearSkill({表演:2},'吟游施法法器 · 可放副手'),
  wp_repeater_gadget:weaponRule('1d8','穿刺','敏捷','远程 · 奇械校准',{bow:true,skills:{调查:1}}),
  wp_everburn_style:weaponRule('1d8','挥砍','力量','多用 · 银质',{two:'1d10',magic:1}),
  wp_flintlock_pair:weaponRule('1d10','穿刺','敏捷','远程 · 成对，攻击会暴露位置',{pair:true}),
  wp_psionic_focus:gearSkill({洞悉:1},'可放副手',{concentration:1}),
  wp_bone_staff:weaponRule('1d6','钝击','力量','死灵法器',{two:'1d8',skills:{奥秘:1}}),
  wp_runeblade:weaponRule('2d6','挥砍','力量','双手 · 符文法器',{spell:1}),
  wp_warglaives:weaponRule('1d6','挥砍','灵巧','成对',{pair:true,skills:{体操:1}}),
  wp_scimitar:weaponRule('1d6','挥砍','灵巧','轻型 · 可放副手'),
  wp_maul:weaponRule('2d6','钝击','力量','重型 · 双手'),
  wp_halberd:weaponRule('1d10','挥砍','力量','双手 · 触及 10 尺'),
  wp_warhammer:weaponRule('1d8','钝击','力量','多用',{two:'1d10'}),
  wp_spear_javelins:weaponRule('1d6','穿刺','力量','可投掷',{two:'1d8'}),
  wp_shortsword_pair:weaponRule('1d6','穿刺','灵巧','成对 · 附赠追击',{pair:true}),
  wp_shortbow:weaponRule('1d6','穿刺','敏捷','远程 80/320 尺',{bow:true}),
  wp_heavy_crossbow:weaponRule('1d10','穿刺','敏捷','远程 100/400 尺',{bow:true}),
  wp_druid_oak_staff:weaponRule('1d6','钝击','力量','自然法器 · 橡棍术适配',{two:'1d8',skills:{自然:1}}),
  wp_monk_quarterstaff:weaponRule('1d6','钝击','力量','武僧可改用敏捷',{two:'1d8',monk:true}),
  wp_whip_barbed:weaponRule('1d4','挥砍','灵巧','触及 10 尺'),
  wp_silvered_rapier_plus1:weaponRule('1d8','穿刺','灵巧','银质',{magic:1}),
  wp_flame_etched_blade:weaponRule('1d8','挥砍','力量','微光照明',{two:'1d10',extra:'1d4 火焰'}),
  wp_frost_handaxe:weaponRule('1d6','挥砍','力量','成对 · 可投掷',{pair:true,extra:'1 寒冷'}),
  wp_arcane_orb_focus:{spell:1,traits:'可放副手 · 只提高法术命中，不提高豁免难度'},
  wp_shadow_longbow_plus1:weaponRule('1d8','穿刺','敏捷','远程',{magic:1,bow:true}),
  wp_everburn_blade:weaponRule('2d6','挥砍','力量','双手 · 常燃',{extra:'1d4 火焰'}),

  ar_leather_armor:{armor:true}, ar_studded_leather:{armor:true}, ar_hide_armor:{armor:true,traits:'非金属'},
  ar_chain_shirt:{armor:true}, ar_breastplate:{armor:true}, ar_half_plate:{armor:true,stealth:true},
  ar_scale_mail:{armor:true,stealth:true}, ar_chain_mail:{armor:true,stealth:true,traits:'力量要求 13'},
  ar_splint_mail:{armor:true,stealth:true}, ar_shield:{armor:true},
  ar_tower_shield:{armor:true,skills:{运动:1}},
  ar_apprentice_robe:gearSkill({奥秘:1},'布袍 · 沿用无甲防护'),
  ar_mage_robe:{traits:'布袍 · 沿用无甲防护',concentration:2},
  ar_cloak_protection:{armor:true,save:1},
  tr_shadow_hood:gearSkill({隐匿:1,欺瞒:1},'遮掩身份'),
  tr_circlet_focus:{concentration:2,traits:'维持法术专注'},
  tr_monocle_insight:gearSkill({调查:2,察觉:1},'辨别伪造与暗纹'),
  tr_cloak_elven_weave:{stealthAdv:true,skills:{隐匿:1}},
  tr_cloak_wolf_fur:gearSkill({求生:1,威吓:1},'御寒'),
  tr_gloves_thievery:gearSkill({巧手:2},'开锁与拆除机关'),
  tr_bracers_archery:{bowDamage:2},
  tr_gauntlets_brawler:gearSkill({运动:1},'徒手伤害 +1',{meleeDamage:1}),
  tr_boots_striding:gearSkill({运动:1,求生:1},'长途行军'),
  tr_boots_cliff_grip:gearSkill({体操:2},'防滑'),
  tr_ring_minor_ward:{armor:true,save:1},
  tr_ring_warmth_spark:{active:'微储',traits:'主动恢复 1 个已消耗的普通一环法术位。每位佩戴者每长休 1 次，换戒不刷新。'},
  tr_ring_tymoras_coin:gearSkill({游说:1,欺瞒:1},'谈判与博弈'),
  tr_amulet_antivenom:{active:'解毒',poisonSave:2,traits:'主动解除自身中毒，每长休 1 次。毒素豁免 +2。'},
  tr_amulet_silvanus_leaf:gearSkill({医药:2,自然:1},'野外急救'),
  tr_amulet_periapt_vitality:{active:'止血',deathSave:2,traits:'死亡豁免 +2。倒地时可恢复 1 HP，每长休 1 次。'},
  tr_bag_handy_pouch:gearSkill({巧手:1,运动:1},'减轻行囊拖累，不增加穿戴槽。'),

  it_healing_potion:{heal:'2d4+2'}, it_greater_healing_potion:{heal:'4d4+4'},
  it_camp_supplies:{food:40}, it_antidote:gearBuff('抗毒',0,'解除中毒，毒素伤害降低 50%，剩余伤害向下取整。',{short:true}),
  it_invis_potion:gearBuff('隐身',10,'隐匿 +5，攻击或施法后提前结束。',{skills:{隐匿:5}}),
  it_thieves_tools:gearSkill({巧手:1},'开锁与拆陷阱工具。',{carry:true}),
  it_disguise_kit:gearSkill({欺瞒:1},'乔装工具。',{carry:true}),
  it_alchemy_kit:gearSkill({自然:1},'营地调药工具。',{carry:true}),
  it_scroll_revivify:{revive:true,traits:'一次性 · 复活一名阵亡同伴，恢复 1 HP，返回营地。'},
  it_scroll_misty_step:{traits:'附赠动作 · 瞬移至18 米内可见的空位，不消耗法术位。'},
  it_scroll_speak_dead:{traits:'选 1 具遗体，最多提问 5 次，不能强迫如实回答。'},
  it_grease_bottle:{traits:'半径 3 米，持续 3 回合。敏捷豁免 DC 13，失败倒地。着火后区域内造成 1d6 火焰并移除油面。'},
  it_silver_signet:gearSkill({游说:1},'证明身份、封缄文书。',{carry:true}),
  it_herb_bluecap:{traits:'2 份制成治疗药水，或 1 份搭配 1 份魔药根制成高等治疗药水。',material:true},
  it_herb_roguesmorsel:{traits:'1 份配 1 份高地蓝帽菇，制成高等治疗药水（4d4+4）。',material:true},
  it_alchemy_salt:{traits:'每次使用 1 份，可用于速度药水、巨人力量灵药或强效紫毒配方。',material:true},
  it_potion_speed:gearBuff('加速',3,'护甲 +2，每回合多 1 个动作，结束后昏睡 1 回合。'),
  it_potion_animal_speaking:gearBuff('动物交谈',0,'可与动物交谈，驯兽 +2。',{skills:{驯兽:2}}),
  it_potion_feather_fall:gearBuff('羽落',10,'免疫坠落伤害。'),
  it_elixir_hill_giant:gearBuff('巨人之力',0,'力量最低为 21（修正 +5），基础力量更高时保留原值。'),
  it_elixir_fire_res:gearBuff('火焰抗性',0,'火焰伤害降低 50%，剩余伤害向下取整。'),
  it_scroll_shield:gearBuff('护盾术',1,'反应 · 护甲 +5，免疫魔法飞弹。'),
  it_scroll_detect_magic:gearBuff('侦测魔法',10,'察觉 9 米内的魔法灵光，奥秘 +2。',{skills:{奥秘:2}}),
  it_scroll_grease:{traits:'半径 3 米，持续 10 回合。敏捷豁免 DC 13，失败倒地。区域可燃。'},
  it_scroll_scorching_ray:{traits:'3 道射线，分别进行法术攻击，每道命中造成 2d6 火焰。'},
  it_scroll_hold_person:{traits:'1 名类人生物，感知豁免 DC 13，失败麻痹。专注最多 10 回合，目标每回合末重试。'},
  it_scroll_fireball:{traits:'半径 6 米内所有单位承受 8d6 火焰，敏捷豁免 DC 15 成功减半，波及友军。'},
  it_basic_poison:gearBuff('蛇毒涂油',3,'武器命中额外造成 1d4 毒素。',{onHit:'1d4 毒素'}),
  it_acid_vial:{traits:'单体 2d6 强酸伤害，护甲 -2 持续 2 回合，同名效果不叠加。'},
  it_holy_water:{traits:'对不死生物或邪魔造成 2d6 光耀，其余目标无效。'},
  it_smoke_bomb:{traits:'半径 3 米的烟幕持续 2 回合，遮蔽视线，烟幕内隐匿检定具有优势。'},
  it_arrows_fire:{uses:5,traits:'命中额外造成 1d4 火焰，可触发易燃地形。'},
  it_arrows_ice:{uses:5,traits:'命中额外造成 1d4 寒冷，目标敏捷豁免 DC 12，失败倒地。'},
  it_arrows_roaring_thunder:{uses:3,traits:'命中额外造成 1d6 雷鸣，目标力量豁免 DC 13，失败被推开 3 米。'},
  it_healers_kit:{uses:10,stabilize:true,traits:'稳定 1 名濒死同伴，无需检定。止血不恢复 HP。'},
  it_herbalism_kit:gearSkill({自然:1,医药:1},'辨药和采集。',{carry:true}),
  it_rope_grappling:gearSkill({运动:1},'攀爬用，绳长 50 尺。',{carry:true}),
  it_caltrops_ballbearings:{traits:'3 米区域持续 3 回合。敏捷豁免 DC 12，失败受 1d4 穿刺并倒地。'},
};

const itemIds = new Map([
  ["精钢长剑","wp_longsword"],
  ["双手巨剑","wp_greatsword"],
  ["战斧","wp_greataxe"],
  ["决斗刺剑","wp_rapier"],
  ["双持暗影匕首","wp_twin_daggers"],
  ["紫杉长弓（附箭袋）","wp_longbow"],
  ["双持手弩（附弩矢）","wp_hand_crossbows"],
  ["符文奥术法杖","wp_quarterstaff"],
  ["契约银纹短剑","wp_pact_blade"],
  ["圣徽晨星锤","wp_mace_holy"],
  ["玫瑰木鲁特琴","wp_lute"],
  ["魔导校准工具与轻弩","wp_repeater_gadget"],
  ["精良淬银长剑（+1）","wp_everburn_style"],
  ["镶钉皮甲","ar_studded_leather"],
  ["鳞甲","ar_scale_mail"],
  ["精铸链甲","ar_chain_mail"],
  ["深水城织纹法袍","ar_mage_robe"],
  ["剑湾纹章圆盾","ar_shield"],
  ["旅人护佑斗篷","ar_cloak_protection"],
  ["精工双持燧发手铳（附火药囊）","wp_flintlock_pair"],
  ["星界灵能共鸣晶石","wp_psionic_focus"],
  ["苍白刻纹骨杖","wp_bone_staff"],
  ["符文铭刻大剑（Runeblade）","wp_runeblade"],
  ["双持弯弧战刃（Warglaives）","wp_warglaives"],
  ["剑湾弯刀","wp_scimitar"],
  ["重铁双手战锤（Maul）","wp_maul"],
  ["焰拳制式战戟","wp_halberd"],
  ["矮人精钢战锤","wp_warhammer"],
  ["轻矛与三支投枪","wp_spear_javelins"],
  ["双持淬火短剑","wp_shortsword_pair"],
  ["斥候短弓（附箭袋）","wp_shortbow"],
  ["攻城重弩（附弩矢）","wp_heavy_crossbow"],
  ["翠林槲寄生法杖","wp_druid_oak_staff"],
  ["黑铁箍长棍","wp_monk_quarterstaff"],
  ["倒刺皮鞭","wp_whip_barbed"],
  ["秘银细剑（+1）","wp_silvered_rapier_plus1"],
  ["余烬铭文长剑","wp_flame_etched_blade"],
  ["霜纹投斧（一对）","wp_frost_handaxe"],
  ["深水城星辉法球","wp_arcane_orb_focus"],
  ["夜影复合弓（+1）","wp_shadow_longbow_plus1"],
  ["荒野软皮甲","ar_leather_armor"],
  ["北地兽皮甲","ar_hide_armor"],
  ["精灵链甲衫","ar_chain_shirt"],
  ["精钢胸甲","ar_breastplate"],
  ["剑湾半身板甲","ar_half_plate"],
  ["精铸板条重甲","ar_splint_mail"],
  ["烛堡学者长袍","ar_apprentice_robe"],
  ["坚壁铁木大盾","ar_tower_shield"],
  ["暗巷潜行兜帽","tr_shadow_hood"],
  ["聚神铜纹头环","tr_circlet_focus"],
  ["鉴伪单片镜","tr_monocle_insight"],
  ["林影潜行斗篷","tr_cloak_elven_weave"],
  ["北地狼裘大氅","tr_cloak_wolf_fur"],
  ["巧手鹿皮手套","tr_gloves_thievery"],
  ["游侠皮护腕","tr_bracers_archery"],
  ["角斗士铆钉护手","tr_gauntlets_brawler"],
  ["轻步旅人短靴","tr_boots_striding"],
  ["幽暗防滑钉靴","tr_boots_cliff_grip"],
  ["微光防护银戒","tr_ring_minor_ward"],
  ["秘法微储指环","tr_ring_warmth_spark"],
  ["泰摩拉幸运铜符","tr_ring_tymoras_coin"],
  ["避毒翡翠吊坠","tr_amulet_antivenom"],
  ["西凡纳斯木叶护符","tr_amulet_silvanus_leaf"],
  ["凝血红玉吊坠","tr_amulet_periapt_vitality"],
  ["轻灵次元小腰包","tr_bag_handy_pouch"],
  ["治疗药水","it_healing_potion"],
  ["抗毒剂","it_antidote"],
  ["隐身药水","it_invis_potion"],
  ["精工盗贼工具","it_thieves_tools"],
  ["易容化妆盒","it_disguise_kit"],
  ["便携炼金工具包","it_alchemy_kit"],
  ["回生术卷轴","it_scroll_revivify"],
  ["迷踪步卷轴","it_scroll_misty_step"],
  ["死者交谈卷轴","it_scroll_speak_dead"],
  ["油脂瓶与炼金火","it_grease_bottle"],
  ["加量精致营地干粮包","it_camp_supplies"],
  ["家徽印戒与蜡封信具","it_silver_signet"],
  ["高地蓝帽菇","it_herb_bluecap"],
  ["魔药根","it_herb_roguesmorsel"],
  ["基础炼金盐","it_alchemy_salt"],
  ["强效治疗药水","it_greater_healing_potion"],
  ["速度药水","it_potion_speed"],
  ["动物交谈药水","it_potion_animal_speaking"],
  ["羽落药水","it_potion_feather_fall"],
  ["山丘巨人之力药剂","it_elixir_hill_giant"],
  ["火焰抗性药剂","it_elixir_fire_res"],
  ["护盾术卷轴","it_scroll_shield"],
  ["侦测魔法卷轴","it_scroll_detect_magic"],
  ["油腻术卷轴","it_scroll_grease"],
  ["灼热射线卷轴","it_scroll_scorching_ray"],
  ["定身类人卷轴","it_scroll_hold_person"],
  ["火球术卷轴","it_scroll_fireball"],
  ["简易蛇毒涂油","it_basic_poison"],
  ["强酸腐蚀瓶","it_acid_vial"],
  ["圣水瓶","it_holy_water"],
  ["炼金烟雾弹","it_smoke_bomb"],
  ["火焰箭矢组（5 支）","it_arrows_fire"],
  ["冰霜箭矢组（5 支）","it_arrows_ice"],
  ["雷鸣击退箭矢组（3 支）","it_arrows_roaring_thunder"],
  ["战地急救药包","it_healers_kit"],
  ["草药师采药囊","it_herbalism_kit"],
  ["丝绳与精铁抓钩","it_rope_grappling"],
  ["铁蒺藜与滚珠袋","it_caltrops_ballbearings"],
  ["永燃之刃","wp_everburn_blade"],
  ["治疗药水（2d4+2）","it_healing_potion"],
  ["高等治疗药水（4d4+4）","it_greater_healing_potion"],
  ["山丘巨人力量灵药","it_elixir_hill_giant"]
]);


// Stable combat categories, not display names/tags or model-authored item notes.
const weaponFamilies = {
  wp_longsword:'长剑',wp_everburn_style:'长剑',wp_flame_etched_blade:'长剑',
  wp_greatsword:'巨剑',wp_runeblade:'巨剑',wp_everburn_blade:'巨剑',wp_greataxe:'巨斧',
  wp_rapier:'细剑',wp_silvered_rapier_plus1:'细剑',wp_twin_daggers:'匕首',
  wp_longbow:'长弓',wp_shadow_longbow_plus1:'长弓',wp_hand_crossbows:'手弩',
  wp_quarterstaff:'长棍',wp_bone_staff:'长棍',wp_druid_oak_staff:'长棍',wp_monk_quarterstaff:'长棍',
  wp_pact_blade:'短剑',wp_shortsword_pair:'短剑',wp_mace_holy:'硬头锤',
  wp_repeater_gadget:'轻弩',wp_flintlock_pair:'火器',wp_warglaives:'战刃',
  wp_scimitar:'弯刀',wp_maul:'巨锤',wp_halberd:'戟',wp_warhammer:'战锤',
  wp_spear_javelins:'矛',wp_shortbow:'短弓',wp_heavy_crossbow:'重弩',wp_whip_barbed:'鞭',
  wp_frost_handaxe:'手斧',
};
const simpleWeaponFamilies = new Set(['匕首','长棍','硬头锤','轻弩','矛','短弓','手斧','棍棒','巨棒','投枪','轻锤','镰刀','飞镖','投石索']);
const lightProtection = ['轻甲'];
const mediumProtection = ['轻甲','中甲'];
const shieldProtection = [...mediumProtection,'盾牌'];
const heavyProtection = [...shieldProtection,'重甲'];
const martialTraining = ['简易武器','军用武器'];
const wizardTraining = ['匕首','飞镖','投石索','长棍','轻弩'];
const martialLiteTraining = ['简易武器','手弩','长剑','细剑','短剑'];
const gearClassTraining = {
  "守望者":[["简易武器","军用武器"],["轻甲","中甲","盾牌","重甲"],["军用武器"],["轻甲","中甲","盾牌"]],
  "督军":[["简易武器"],["轻甲","中甲"],[],["轻甲","中甲"]],
  "调查员":[["简易武器","军用武器"],["轻甲"],["军用武器"],["轻甲"]],
  "殉道者":[["简易武器","军用武器"],["轻甲","盾牌"],[],["轻甲","盾牌"]],
  "女巫":[["简易武器"],["轻甲"],[],["轻甲"]],
  "炼金术士":[["简易武器","炸弹"],["轻甲"],[],["轻甲"]],
  "药剂师":[["简易武器","短剑","手弩"],["轻甲","中甲"],[],["轻甲"]],
  "猎鸥":[["简易武器","军用武器"],["轻甲","中甲","盾牌"],["军用武器"],["轻甲","中甲","盾牌"]],
  战士:[martialTraining,heavyProtection,martialTraining,shieldProtection],
  圣武士:[martialTraining,heavyProtection,martialTraining,shieldProtection],
  游侠:[martialTraining,shieldProtection,martialTraining,shieldProtection],
  野蛮人:[martialTraining,shieldProtection,martialTraining,['盾牌']],
  牧师:[['简易武器'],shieldProtection,[],shieldProtection],
  德鲁伊:[['棍棒','匕首','飞镖','投枪','硬头锤','长棍','弯刀','镰刀','投石索','矛'],shieldProtection,[],shieldProtection],
  吟游诗人:[martialLiteTraining,lightProtection,[],lightProtection],
  游荡者:[martialLiteTraining,lightProtection,[],lightProtection],
  武僧:[['简易武器','短剑'],[],['简易武器','短剑'],[]],
  法师:[wizardTraining,[],[],[]], 术士:[wizardTraining,[],[],[]],
  邪术师:[['简易武器'],lightProtection,[],lightProtection],
  奇械师:[['简易武器'],shieldProtection,[],shieldProtection],
  血猎手:[martialTraining,shieldProtection,martialTraining,shieldProtection],
  地狱骑士:[martialTraining,shieldProtection,martialTraining,shieldProtection],
  灵能师:[['简易武器'],[],[],[]],
  死灵领主:[['简易武器'],[],[],[]],
  枪手:[['简易武器','军用远程武器','火器'],lightProtection,['军用远程武器','火器'],[]],
};
const gearSubclassTraining = {
  "督军":{"指挥官风范":[1,["军用武器"],["重甲","盾牌"]],"酋长风范":[1,["军用武器"],["盾牌"]],"贵族风范":[1,["长剑","细剑"],[]],"头狼风范":[1,["军用武器"],[]],"完人风范":[1,["军用武器"],["重甲","盾牌"]],"恐惧领主风范":[1,[],["重甲"]]},
  "调查员":{"驱魔人":[3,[],["中甲","盾牌"]]},
  "女巫":{"钢铁魔法":[3,["战斧","连枷","长剑","晨星锤","细剑","弯刀","短剑","三叉戟","战锤","鞭","吹箭筒","手弩","网"],["中甲","盾牌"]]},
  "药剂师":{"驱邪师":[1,[],["重甲"]]},
  邪术师:{
    咒剑宗主:[1,martialTraining,shieldProtection],
  },
  牧师:{
    生命领域:[1,[],['重甲']], 自然领域:[1,[],['重甲']],
    锻造领域:[1,[],['重甲']], 秩序领域:[1,[],['重甲']],
    战争领域:[1,martialTraining,['重甲']], 风暴领域:[1,martialTraining,['重甲']],
    暮光领域:[1,martialTraining,['重甲']], 死亡领域:[1,martialTraining,[]],
  },
  吟游诗人:{剑刃学院:[3,['弯刀'],['中甲']], 勇气学院:[3,martialTraining,['中甲','盾牌']]},
  奇械师:{装甲师:[3,[],['重甲']], 战地匠师:[3,martialTraining,[]]},
  地狱骑士:{痛苦骑士:[3,[],['重甲']], 恐惧屠戮者:[3,[],['重甲']]},
  死灵领主:{噬魂使:[3,[],['中甲']]},
};
function gearRuleKey(value) {
  return String(value ?? '').split(/[（(]/u)[0].trim();
}
function applyAncestryTraining(value, weapons, protection) {
  const grants = racialProficiencyGrants(value);
  grants.weapons.forEach(name=>weapons.add(name));
  grants.armor.forEach(name=>protection.add(name));
}

// Derived from canonical MVU actor fields; old saves need no write or migration.
// 职业等级 uses insertion order (original career first, new careers appended).
function prof13ReadLabels(raw){return new Set(Array.isArray(raw)?raw.filter(x=>typeof x==='string'&&x.trim()):typeof raw==='string'?raw.split(/[、，,]/u).map(x=>x.trim()).filter(Boolean):[]);}

function prof13Norm(value){return String(value??'').normalize('NFKC').trim();}
function prof13WeaponFamily(value){
  const name=prof13Norm(value);
  return ({镰剑:'长剑',寇佩什:'长剑',科佩什:'长剑',Khopesh:'长剑',khopesh:'长剑',
    标枪:'投枪',Javelin:'投枪',javelin:'投枪',长矛:'矛',长枪:'矛',长柄刀:'戟',长戟:'戟',战戟:'戟'})[name]??name;
}
function prof13RaceInput(value,selection){
  const raw=prof13Norm(value), selected=selection&&typeof selection==='object'?selection:null;
  const ancestryId=prof13Norm(selected?.ancestryId??selected?.id);
  const subId=prof13Norm(selected?.subraceId);
  const origin=prof13Norm(selected?.origin??selected?.source);
  const rows=typeof configuredRaceCatalog!=='undefined'?configuredRaceCatalog:[];
  let exact=rows.find(e=>ancestryId&&prof13Norm(e.ancestryId)===ancestryId);
  if(!exact&&!ancestryId)exact=rows.find(e=>prof13Norm(e.name)===raw||prof13Norm(e.ancestryId)===raw);
  if(!exact&&!ancestryId&&raw){
    exact=[...rows].sort((a,b)=>String(b.name??'').length-String(a.name??'').length)
      .find(e=>raw.startsWith(prof13Norm(e.name)+'(')&&raw.endsWith(')'));
    if(!exact)exact=rows.find(e=>Object.values(e.subraceIds??{}).map(prof13Norm).includes(raw));
  }
  const structuralId=ancestryId||prof13Norm(exact?.ancestryId)||raw;
  const azeroth=origin==='azeroth'||exact?.origin==='azeroth'||/^wow_(?:sub_)?[a-z][a-z0-9_]*$/u.test(structuralId)||
    /^wow_(?:sub_)?[a-z][a-z0-9_]*$/u.test(subId)||/\(艾泽拉斯\)/u.test(raw)||(typeof wowIdentity==='function'&&Boolean(wowIdentity(raw)));
  if(azeroth)return {kind:'azeroth',label:exact?.name??String(value??''),value:raw,uncertain:false};
  const khenra=structuralId==='ps_khenra'||(!ancestryId&&!exact&&['肯拉','肯拉(阿芒凯)'].includes(raw));
  if(khenra)return {kind:'khenra',label:'肯拉（阿芒凯）',value:raw,uncertain:false};
  if(ancestryId&&!exact)return {kind:'unknown',label:String(value??''),value:'',uncertain:true};
  if(exact){
    const possibleSub=prof13Norm(selected?.subrace)||Object.entries(exact.subraceIds??{}).find(([,id])=>id===subId||prof13Norm(id)===raw)?.[0];
    const exactName=prof13Norm(exact.name);
    return {kind:'legacy',label:selected?.name??String(value??exact.name),value:possibleSub
      ? exact.name+'（'+possibleSub+'）':raw!==exactName&&raw.startsWith(exactName+'(')?String(value??''):exact.name,uncertain:false};
  }
  // Historical saves may contain the original complete display string, not stable fields.
  const known=raw===prof13Norm('人类（标准人类）')||raw===prof13Norm('人类（变体人类）')||Boolean(resolveRacialCatalogEntry(value));
  return {kind:'legacy',value:known||!rows.length?value:'',label:String(value??''),uncertain:!known};
}
const bg3Rc1RaceTraining={"fr-star-elf":{"weapons":["细剑","短弓"]},"fr-azer":{"weapons":["战锤","轻锤"],"tools":["铁匠工具"]}};

function bg3Rc1RaceExtras(value,selection,resolved){
 if(resolved?.kind==='azeroth'||resolved?.kind==='unknown')return null;
 const exact=String(selection?.ancestryId??selection?.id??'');
 const rows=typeof configuredRaceCatalog!=='undefined'?configuredRaceCatalog:[];
 const flat=rows.flatMap(r=>r?.items??[r]);
 const wire=flat.find(r=>Object.hasOwn(bg3Rc1RaceTraining,r?.ancestryId)&&[r.name,r.ancestryId].some(n=>prof13Norm(n)===prof13Norm(value)));
 const id=Object.hasOwn(bg3Rc1RaceTraining,exact)&&wire?.ancestryId===exact?exact:wire?.ancestryId;
 return id?bg3Rc1RaceTraining[id]:null;
}
function racialProficiencyGrants(raceValue,selection){
  const resolved=prof13RaceInput(raceValue,selection);
  if(resolved.kind==='azeroth'||resolved.kind==='unknown')return {weapons:[],armor:[],...resolved};
  if(resolved.kind==='khenra')return {weapons:['长剑','矛','投枪'],armor:[],...resolved};
  const carry=legacyRacialProficiencyGrants(resolved.value);
  const added=bg3Rc1RaceExtras(raceValue,selection,resolved);
  if(added)return {...resolved,weapons:[...new Set([...carry.weapons,...added.weapons].map(prof13WeaponFamily))],armor:[...new Set(carry.armor)],tools:added.tools??[],label:resolved.label+" · 本卡适配"};
  return {...resolved,weapons:[...new Set(carry.weapons.map(prof13WeaponFamily))],armor:[...new Set(carry.armor)]};
}
const bg3WowCareerThemes=Object.freeze([{"id":"death-knight","label":"死亡骑士","career":"圣武士","priority":"P0"},{"id":"demon-hunter","label":"恶魔猎手","career":"游侠","priority":"P0"},{"id":"evoker","label":"唤魔师","career":"术士","priority":"P0"},{"id":"paladin","label":"圣骑士","career":"圣武士","priority":"P0"},{"id":"priest","label":"牧师","career":"牧师","priority":"P0"},{"id":"shaman","label":"萨满祭司","career":"野蛮人","priority":"P0"},{"id":"rogue","label":"潜行者","career":"游荡者","priority":"P1"},{"id":"monk","label":"武僧","career":"武僧","priority":"P1"},{"id":"hunter","label":"猎人","career":"游侠","priority":"P1"},{"id":"druid","label":"德鲁伊","career":"德鲁伊","priority":"P1"},{"id":"warrior","label":"战士","career":"战士","priority":"P1"},{"id":"warlock","label":"术士（Warlock）","career":"邪术师","priority":"P1"},{"id":"mage","label":"法师","career":"法师","priority":"P1"}]);
const bg3WowCareerRoutes=Object.freeze([{"id":"death-knight-blood","theme":"death-knight","themeLabel":"死亡骑士","label":"鲜血","career":"圣武士","priority":"P0","anchorUid":5302,"anchorName":"黑锋之誓 · 死亡骑士（D&D×WoW 2026）","uid":5302,"variant":"blood","unlockLevel":3,"earlyLevel":1},{"id":"death-knight-frost","theme":"death-knight","themeLabel":"死亡骑士","label":"冰霜","career":"圣武士","priority":"P0","anchorUid":5302,"anchorName":"黑锋之誓 · 死亡骑士（D&D×WoW 2026）","uid":5302,"variant":"frost","unlockLevel":3,"earlyLevel":1},{"id":"death-knight-unholy","theme":"death-knight","themeLabel":"死亡骑士","label":"邪恶","career":"圣武士","priority":"P0","anchorUid":5302,"anchorName":"黑锋之誓 · 死亡骑士（D&D×WoW 2026）","uid":5302,"variant":"unholy","unlockLevel":3,"earlyLevel":1},{"id":"demon-hunter-devourer","theme":"demon-hunter","themeLabel":"恶魔猎手","label":"噬灭","career":"游侠","priority":"P0","anchorUid":5318,"anchorName":"恶魔猎手（D&D×WoW 2026）","uid":5318,"variant":"devourer","unlockLevel":3,"earlyLevel":1},{"id":"demon-hunter-havoc","theme":"demon-hunter","themeLabel":"恶魔猎手","label":"浩劫","career":"游侠","priority":"P0","anchorUid":5318,"anchorName":"恶魔猎手（D&D×WoW 2026）","uid":5318,"variant":"havoc","unlockLevel":3,"earlyLevel":1},{"id":"demon-hunter-vengeance","theme":"demon-hunter","themeLabel":"恶魔猎手","label":"复仇","career":"游侠","priority":"P0","anchorUid":5318,"anchorName":"恶魔猎手（D&D×WoW 2026）","uid":5318,"variant":"vengeance","unlockLevel":3,"earlyLevel":1},{"id":"evoker-augmentation","theme":"evoker","themeLabel":"唤魔师","label":"增辉","career":"术士","priority":"P0","anchorUid":5037,"anchorName":"龙族血脉","uid":5037,"variant":"augmentation","unlockLevel":3,"earlyLevel":null},{"id":"evoker-devastation","theme":"evoker","themeLabel":"唤魔师","label":"湮灭","career":"术士","priority":"P0","anchorUid":5037,"anchorName":"龙族血脉","uid":5037,"variant":"devastation","unlockLevel":3,"earlyLevel":null},{"id":"evoker-preservation","theme":"evoker","themeLabel":"唤魔师","label":"恩护","career":"术士","priority":"P0","anchorUid":5037,"anchorName":"龙族血脉","uid":5037,"variant":"preservation","unlockLevel":3,"earlyLevel":null},{"id":"paladin-holy","theme":"paladin","themeLabel":"圣骑士","label":"神圣","career":"圣武士","priority":"P0","anchorUid":5303,"anchorName":"圣光之誓 · 神圣骑士（D&D×WoW 2026）","uid":5303,"variant":"holy","unlockLevel":3,"earlyLevel":null},{"id":"paladin-protection","theme":"paladin","themeLabel":"圣骑士","label":"防护","career":"圣武士","priority":"P0","anchorUid":5023,"anchorName":"奉献之誓","uid":5023,"variant":"protection","unlockLevel":3,"earlyLevel":null},{"id":"paladin-retribution","theme":"paladin","themeLabel":"圣骑士","label":"惩戒","career":"圣武士","priority":"P0","anchorUid":5026,"anchorName":"复仇之誓","uid":5026,"variant":"retribution","unlockLevel":3,"earlyLevel":null},{"id":"priest-discipline","theme":"priest","themeLabel":"牧师","label":"戒律","career":"牧师","priority":"P0","anchorUid":5305,"anchorName":"戒律领域（D&D×WoW 2026）","uid":5305,"variant":"discipline","unlockLevel":3,"earlyLevel":null},{"id":"priest-holy","theme":"priest","themeLabel":"牧师","label":"神圣","career":"牧师","priority":"P0","anchorUid":5009,"anchorName":"生命领域","uid":5009,"variant":"holy","unlockLevel":3,"earlyLevel":null},{"id":"priest-shadow","theme":"priest","themeLabel":"牧师","label":"暗影","career":"牧师","priority":"P0","anchorUid":5192,"anchorName":"暗影领域（D&D×WoW 2026）","uid":535001,"variant":"shadow","unlockLevel":3,"earlyLevel":null},{"id":"shaman-elemental","theme":"shaman","themeLabel":"萨满祭司","label":"元素","career":"野蛮人","priority":"P0","anchorUid":5313,"anchorName":"元素道途 · 元素萨满","uid":5313,"variant":"elemental","unlockLevel":3,"earlyLevel":null},{"id":"shaman-enhancement","theme":"shaman","themeLabel":"萨满祭司","label":"增强","career":"野蛮人","priority":"P0","anchorUid":5091,"anchorName":"灵卫道途 · 增强萨满（本卡改编）","uid":5091,"variant":"enhancement","unlockLevel":3,"earlyLevel":null},{"id":"shaman-restoration","theme":"shaman","themeLabel":"萨满祭司","label":"恢复","career":"野蛮人","priority":"P0","anchorUid":5002,"anchorName":"世界树道途（PHB 2024）","uid":5002,"variant":"restoration","unlockLevel":3,"earlyLevel":null},{"id":"rogue-assassination","theme":"rogue","themeLabel":"潜行者","label":"奇袭","career":"游荡者","priority":"P1","anchorUid":5032,"anchorName":"刺客","uid":5032,"variant":"assassination","unlockLevel":3,"earlyLevel":null},{"id":"rogue-outlaw","theme":"rogue","themeLabel":"潜行者","label":"狂徒","career":"游荡者","priority":"P1","anchorUid":5251,"anchorName":"浪客/剑客（XGE）","uid":535002,"variant":"outlaw","unlockLevel":3,"earlyLevel":null},{"id":"rogue-subtlety","theme":"rogue","themeLabel":"潜行者","label":"敏锐","career":"游荡者","priority":"P1","anchorUid":5033,"anchorName":"魂刃（TCE）","uid":5033,"variant":"subtlety","unlockLevel":3,"earlyLevel":null},{"id":"monk-brewmaster","theme":"monk","themeLabel":"武僧","label":"酒仙","career":"武僧","priority":"P1","anchorUid":5094,"anchorName":"秘酿宗 · 酒仙（本卡改编）","uid":5094,"variant":"brewmaster","unlockLevel":3,"earlyLevel":null},{"id":"monk-mistweaver","theme":"monk","themeLabel":"武僧","label":"织雾","career":"武僧","priority":"P1","anchorUid":5021,"anchorName":"慈悲宗（TCE）","uid":5021,"variant":"mistweaver","unlockLevel":3,"earlyLevel":null},{"id":"monk-windwalker","theme":"monk","themeLabel":"武僧","label":"踏风","career":"武僧","priority":"P1","anchorUid":5295,"anchorName":"散打宗","uid":5295,"variant":"windwalker","unlockLevel":3,"earlyLevel":null},{"id":"hunter-beast-mastery","theme":"hunter","themeLabel":"猎人","label":"野兽控制","career":"游侠","priority":"P1","anchorUid":5027,"anchorName":"驯兽师","uid":5027,"variant":"beast-mastery","unlockLevel":3,"earlyLevel":null},{"id":"hunter-marksmanship","theme":"hunter","themeLabel":"猎人","label":"射击","career":"游侠","priority":"P1","anchorUid":5030,"anchorName":"猎人","uid":5030,"variant":"marksmanship","unlockLevel":3,"earlyLevel":null},{"id":"hunter-survival","theme":"hunter","themeLabel":"猎人","label":"生存","career":"游侠","priority":"P1","anchorUid":5027,"anchorName":"驯兽师","uid":5027,"variant":"survival","unlockLevel":3,"earlyLevel":null},{"id":"druid-balance","theme":"druid","themeLabel":"德鲁伊","label":"平衡","career":"德鲁伊","priority":"P1","anchorUid":5016,"anchorName":"星辰结社（TCE）","uid":5016,"variant":"balance","unlockLevel":3,"earlyLevel":null},{"id":"druid-feral","theme":"druid","themeLabel":"德鲁伊","label":"野性","career":"德鲁伊","priority":"P1","anchorUid":5014,"anchorName":"月亮结社","uid":5014,"variant":"feral","unlockLevel":3,"earlyLevel":null},{"id":"druid-guardian","theme":"druid","themeLabel":"德鲁伊","label":"守护","career":"德鲁伊","priority":"P1","anchorUid":5014,"anchorName":"月亮结社","uid":5014,"variant":"guardian","unlockLevel":3,"earlyLevel":null},{"id":"druid-restoration","theme":"druid","themeLabel":"德鲁伊","label":"恢复","career":"德鲁伊","priority":"P1","anchorUid":5013,"anchorName":"大地结社","uid":5013,"variant":"restoration","unlockLevel":3,"earlyLevel":null},{"id":"warrior-arms","theme":"warrior","themeLabel":"战士","label":"武器","career":"战士","priority":"P1","anchorUid":5017,"anchorName":"战斗大师","uid":5017,"variant":"arms","unlockLevel":3,"earlyLevel":null},{"id":"warrior-fury","theme":"warrior","themeLabel":"战士","label":"狂怒","career":"战士","priority":"P1","anchorUid":5018,"anchorName":"冠军勇士","uid":5018,"variant":"fury","unlockLevel":3,"earlyLevel":null},{"id":"warrior-protection","theme":"warrior","themeLabel":"战士","label":"防护","career":"战士","priority":"P1","anchorUid":5017,"anchorName":"战斗大师","uid":5017,"variant":"protection","unlockLevel":3,"earlyLevel":null},{"id":"warlock-affliction","theme":"warlock","themeLabel":"术士（Warlock）","label":"痛苦","career":"邪术师","priority":"P1","anchorUid":5044,"anchorName":"旧日支配者","uid":5044,"variant":"affliction","unlockLevel":3,"earlyLevel":null},{"id":"warlock-demonology","theme":"warlock","themeLabel":"术士（Warlock）","label":"恶魔学识","career":"邪术师","priority":"P1","anchorUid":5043,"anchorName":"邪魔宗主","uid":5043,"variant":"demonology","unlockLevel":3,"earlyLevel":null},{"id":"warlock-destruction","theme":"warlock","themeLabel":"术士（Warlock）","label":"毁灭","career":"邪术师","priority":"P1","anchorUid":5043,"anchorName":"邪魔宗主","uid":5043,"variant":"destruction","unlockLevel":3,"earlyLevel":null},{"id":"mage-arcane","theme":"mage","themeLabel":"法师","label":"奥术","career":"法师","priority":"P1","anchorUid":5047,"anchorName":"塑能学派","uid":5047,"variant":"arcane","unlockLevel":3,"earlyLevel":null},{"id":"mage-fire","theme":"mage","themeLabel":"法师","label":"火焰","career":"法师","priority":"P1","anchorUid":5047,"anchorName":"塑能学派","uid":5047,"variant":"fire","unlockLevel":3,"earlyLevel":null},{"id":"mage-frost","theme":"mage","themeLabel":"法师","label":"冰霜","career":"法师","priority":"P1","anchorUid":5047,"anchorName":"塑能学派","uid":5047,"variant":"frost","unlockLevel":3,"earlyLevel":null}]);
const bg3WowCareerRoutesById=Object.freeze(Object.fromEntries(bg3WowCareerRoutes.map(row=>[row.id,row])));

// This source is included once with the canonical route registry in each consumer.
const bg3Wow13Own=(x,k)=>x&&typeof x==='object'&&typeof k==='string'&&Object.hasOwn(x,k)?x[k]:undefined;
function bg3Wow13ExactLabel(s){return typeof s==='string'?s.normalize('NFKC').replace(/\s+/gu,' ').trim():'';}
function bg3Wow13RouteClaim(actor,klass) {
  const claim=bg3Wow13Own(actor?.魔兽职业路线,klass);
  if(claim?.来源!=='azeroth')return null;
  const route=bg3Wow13Own(bg3WowCareerRoutesById,claim.路线ID);
  if(!route||route.career!==klass||route.uid!==claim.子职UID||route.variant!==claim.变体)return null;
  return {claim,route};
}
function bg3Wow13Active(actor,klass,routeId,minimum=1){
  const info=bg3Wow13RouteClaim(actor,klass);
  const row=bg3Wow13Own(actor?.职业等级,klass), level=row?.等级;
  if(!info||!Number.isSafeInteger(level)||level<minimum||level>20||(routeId&&info.route.id!==routeId))return null;
  const {route,claim}=info;
  if(level<route.unlockLevel){
    if(!route.earlyLevel||claim.早期承诺!==true||level<route.earlyLevel)return null;
    // Choosing a route early is never an early subclass unlock. Honor a conflicting
    // concrete subclass by failing closed, even on a manually edited legacy card.
    const earlyName=bg3Wow13ExactLabel(row.子职);
    return (!earlyName||/^(?:无|未选择|未解锁|待定|待选择)$/u.test(earlyName)||
      earlyName===bg3Wow13ExactLabel(route.anchorName)||earlyName===bg3Wow13ExactLabel(route.displayName))?route:null;
  }
  const actual=bg3Wow13ExactLabel(row.子职);
  if(!actual)return null;
  if(actual===bg3Wow13ExactLabel(route.anchorName)||actual===bg3Wow13ExactLabel(route.displayName))return route;
  // Only use the released, class-qualified alias-to-UID table when available.
  // Matching a word such as 暗影 or 增强 is never sufficient.
  if(typeof bg3R22aRuleIndex!=='undefined'){
    const exact=bg3Wow13Own(bg3R22aRuleIndex.subs,klass+'::'+row.子职.trim());
    if(exact&&[route.anchorUid,route.uid].includes(exact.id))return route;
  }
  return null;
}
function bg3Wow13PreserveRouteActor(next,prior) {
  if(!next||typeof next!=='object')return next;
  const keep=prior?.魔兽职业路线;
  if(keep===next.魔兽职业路线)return next;
  const {魔兽职业路线:_proposal,...actor}=next;
  return keep?{...actor,魔兽职业路线:keep}:actor;
}
function bg3Wow13ProtectRouteClaims(state,prior){
  if(!state?.主角||!prior?.主角)return state;
  return {...state,主角:bg3Wow13PreserveRouteActor(state.主角,prior.主角),
    同伴档案:Object.fromEntries(Object.entries(state.同伴档案??{}).map(([n,a])=>[n,bg3Wow13PreserveRouteActor(a,bg3Wow13Own(prior.同伴档案,n))]))};
}
function bg3Wow13PhysicalActors(state) {
  const p=state?.主角?[[state.主角.姓名??'主角',state.主角]]:[];
  return [...p,...Object.entries(state?.同伴档案??{}).filter(([,a])=>a?.位置==='在队'&&!/死亡|阵亡|永久离队/u.test(a?.状态??''))];
}
function bg3Wow13ConfirmedRoutes(state) {
  return bg3Wow13PhysicalActors(state).flatMap(([name,a])=>Object.keys(a.魔兽职业路线??{}).map(klass=>{
    const route=bg3Wow13Active(a,klass);
    return route?{name,route,level:a.职业等级[klass].等级}:null;
  }).filter(Boolean));
}


const bg3ThirdpartyRuleRank=Object.freeze({"5297":1,"5298":1,"5304":2,"5324":2,"5325":2});
function bg3ThirdpartyAdapted(a){return a?.第三方子职口径==='stage24';}
function bg3ThirdpartyActorGate(a,uid,baseline){
  return bg3ThirdpartyAdapted(a)&&Object.hasOwn(bg3ThirdpartyRuleRank,uid)?3:baseline;
}
function bg3ThirdpartySceneActor(next,prior){
  if(!next||typeof next!=='object'||next.第三方子职口径===prior?.第三方子职口径)return next;
  const {第三方子职口径:_proposal,...actor}=next;
  return bg3ThirdpartyAdapted(prior)?{...actor,第三方子职口径:'stage24'}:actor;
}
function bg3ThirdpartyScene(state,prior){
  if(!state?.主角||!prior?.主角)return state;
  return {...state,主角:bg3ThirdpartySceneActor(state.主角,prior.主角),
    同伴档案:Object.fromEntries(Object.entries(state.同伴档案??{}).map(([n,a])=>[n,
    bg3ThirdpartySceneActor(a,prior.同伴档案&&Object.hasOwn(prior.同伴档案,n)?prior.同伴档案[n]:undefined)]))};
}
function bg3B12AncillaryTraining(actor,race,skills,tools){
 const skillSet=new Set(skills), toolSet=new Set([...tools,...(race?.tools??[])]), rows=new Map();
 const k0=(x)=>String(x??"").replace(/（专精）$/u,"");
 const allowed=new Set(["种族","亚种","出身","初始职业","后续兼职","子职","职业专精","专长","来源待定"]);
 const add=(kind,label,field,value)=>{const key=kind+"|"+label;const r=rows.get(key)??{kind,label,skills:new Set(),tools:new Set(),weapons:[],protection:[]};r[field].add(value);rows.set(key,r);};
 for(const x of Array.isArray(actor?.能力来源?.entries)?actor.能力来源.entries:[]){if(!allowed.has(x?.kind)||!["技能熟练","工具熟练"].includes(x.field)||typeof x.name!=="string")continue;const field=x.field==="技能熟练"?"skills":"tools";const actual=[...(field==="skills"?skillSet:toolSet)].find(t=>k0(t)===k0(x.name));if(actual)add(x.kind,x.kind+"记录",field,actual);}
 for(const x of race?.tools??[])add("种族",race.label,"tools",x);
 for(const x of bg3KhTraining(actor,"skill"))add("种族","科拉瓦", "skills",x);
 for(const x of bg3KhTraining(actor,"tool"))add("种族","科拉瓦", "tools",x);
 const stamp=actor?.艾泽拉斯起源, raw=String(actor?.种族??"").normalize("NFKC");
 const mech=(typeof wowIdentity==="function"&&wowIdentity(actor?.种族)?.r?.id==="wow_mechagnome")||["wow_mechagnome","机械侏儒","机械侏儒(艾泽拉斯)","机械侏儒(Mechagnome · D&D×WoW)"].includes(raw);
 if(race.kind==="azeroth"&&mech&&Array.isArray(stamp?.工具熟练)){
   const valid=stamp.工具熟练.filter(t=>typeof t==="string"&&bg3KhTools.includes(t));if(valid.length===2&&new Set(valid).size===2)for(const t of valid){toolSet.add(t);add("种族","机械侏儒", "tools",t);}
 }
 const opt=typeof bg3WowSpeciesOptions==="function"?bg3WowSpeciesOptions(actor):null;
 for(const x of [...(opt?.fixedSkills??[]),...(opt?.skill?.includes(stamp?.技能熟练)?[stamp.技能熟练]:[])]){
  skillSet.add(x);add("种族","艾泽拉斯来源","skills",x);
 }
 return {skills:[...skillSet],tools:[...toolSet],sources:[...rows.values()].map(r=>({...r,skills:[...r.skills],tools:[...r.tools]}))};
}
const bg3Rc1ClassProficiency={"守望者":{"saves":["力量","体质"],"tools":[]},"督军":{"saves":["感知","魅力"],"tools":[]},"调查员":{"saves":["敏捷","智力"],"tools":[]},"殉道者":{"saves":["力量","感知"],"tools":[]},"女巫":{"saves":["感知","魅力"],"tools":["草药工具"]},"炼金术士":{"saves":["敏捷","智力"],"tools":["炼金工具"]},"药剂师":{"saves":["智力","感知"],"tools":[]},"猎鸥":{"saves":["敏捷","智力"],"tools":[]}};
function equipmentTraining(actor,companionName,selection){
  const weapons=new Set(), protection=new Set(), sources=[];
  const add=(kind,label,w=[],p=[],uncertain=false)=>{
    const w2=[...new Set(w.map(prof13WeaponFamily).filter(Boolean))],p2=[...new Set(p)];
    for(const x of w2)weapons.add(x);
    for(const x of p2)protection.add(x);
    sources.push({kind,label,weapons:w2,protection:p2,uncertain});
  };
  const race=racialProficiencyGrants(actor?.种族,selection??actor?.种族来源);
  if(race.label)add('种族',race.label+(race.kind==='azeroth'?' · 艾泽拉斯来源':''),race.weapons,race.armor,race.uncertain);
  let complete=false, hasUnknownCareer=false;
  const careers=Object.entries(actor?.职业等级??{}).filter(([,info])=>Number.isInteger(info?.等级)&&info.等级>0);
  for(const [index,[career,info]] of careers.entries()){
    const name=gearRuleKey(career), subclass=gearRuleKey(info.子职);
    const base=Object.hasOwn(gearClassTraining,name)?gearClassTraining[name]:null;
    const lookup=Object.hasOwn(gearSubclassTraining,name)?gearSubclassTraining[name]:null;
    const g=lookup&&Object.hasOwn(lookup,subclass)?lookup[subclass]:null;
    if(!base){hasUnknownCareer=true;add(index?'兼职':'首职',career,[],[],true);}
    else{complete=true;add(index?'兼职':'首职',career,...(index?base.slice(2):base.slice(0,2)));}
    const isNewHex=subclass==='咒剑宗主'&&name==='邪术师'&&bg3ThirdpartyAdapted(actor);
    const min=isNewHex?3:g?.[0];
    if(g&&info.等级>=min&&(!isNewHex||['咒剑宗主','咒剑宗主(XGE)'].includes(String(info.子职??'').normalize('NFKC').trim())))add('子职',subclass,g[1],g[2]);
  }
  if(actor?.原作起源ID==='威尔'||companionName==='威尔'&&actor?.来源==='起源同伴')add('起源','威尔',['细剑']);
  for(const feat of actor?.已选专长??[]){
    const label=gearRuleKey(feat);
    switch(label){
      case '轻甲熟练':case '轻度武装':case '轻甲使':add('专长',label,[],['轻甲']);break;
      case '中甲熟练':case '中度武装':case '中甲使':add('专长',label,[],['中甲','盾牌']);break;
      case '重甲熟练':case '重度武装':case '重甲使':add('专长',label,[],['重甲']);break;
      case '枪炮手':case '火枪手':case '枪械专家':add('专长',label,['火器']);break;
    }
  }
  const side=bg3B12AncillaryTraining(actor,race,[...prof13ReadLabels(actor?.技能熟练),...bg3KhTraining(actor,"skill")],[...prof13ReadLabels(actor?.工具熟练),...bg3KhTraining(actor,"tool"),...Object.keys(actor?.职业等级??{}).flatMap(name=>bg3Rc1ClassProficiency[name]?.tools??[])]);
  return {weapons,protection,complete:complete&&!hasUnknownCareer&&!race.uncertain,sources:[...sources,...side.sources],
    skills:side.skills,tools:side.tools,
    saves:new Set([...prof13ReadLabels(actor?.豁免熟练),...(bg3Rc1ClassProficiency[Object.keys(actor?.职业等级??{})[0]]?.saves??[])]),languages:prof13ReadLabels(actor?.语言)};
}
function equipmentTrainingView(actor,companionName,selection) {
  const ancestry=racialProficiencyGrants(actor?.种族,selection??actor?.种族来源);
  const effective=equipmentTraining(actor,companionName,selection);
  const list=(x,f)=>[...x].join('、')||f;
  const noRace=actor?.种族?'当前规则未登记额外熟练':'待选择种族';
  const empty=effective.complete?'无':'职业资料待补全';
  return {ancestry,effective,lines:[
    '种族额外武器熟练：'+list(ancestry.weapons,noRace),
    '种族额外护甲与盾牌熟练：'+list(ancestry.armor,noRace),
    ...effective.sources.filter(x=>x.kind!=='种族'&&!x.skills&&!x.tools).map(x=>x.kind+' · '+x.label+'：武器 '+list(x.weapons,x.uncertain?'资料待补':'无新增')+'；护甲与盾牌 '+list(x.protection,x.uncertain?'资料待补':'无新增')),
    ...effective.sources.filter(x=>x.skills?.length||x.tools?.length).map(x=>x.kind+' · '+x.label+'：'+[x.skills?.length?'技能 '+x.skills.join('、'):'',x.tools?.length?'工具 '+x.tools.join('、'):''].filter(Boolean).join('；')),
    '当前武器熟练：'+list(effective.weapons,empty),
    '当前护甲与盾牌熟练：'+list(effective.protection,empty),
    ...(!effective.complete?['职业资料未齐，仅列已证实的熟练。']:[])
  ]};
}

function weaponTrainingRequirement(row) {
  const def=gear13Definition(row);
  const family = prof13WeaponFamily(wow13WarglaiveTemplate(row)?.family??weaponFamilies[gear13StockId(row)]??(gear13Str(def.family,30)||((def.dice||row?.装备类型?.includes("武器"))?row?.名称:"")));
  if (!family && !['简易武器','军用武器','火器'].includes(def.category)) return null;
  const category = ['简易武器','军用武器','火器'].includes(def.category)?def.category:family === '火器' ? family : simpleWeaponFamilies.has(family) ? '简易武器' : '军用武器';
  return {family,category};
}
function weaponTrainingStatus(actor, row, profile) {
  const requirement=weaponTrainingRequirement(row);
  if(!requirement)return 'unknown';
  const {family,category}=requirement;
  return profile.weapons.has(family) || profile.weapons.has(category) || (category==='军用武器' && ['长弓','手弩','重弩','吹箭筒','吹管','网'].includes(family) && profile.weapons.has('军用远程武器')) ? 'trained' : profile.complete ? 'untrained' : 'unknown';
}

function protectiveTrainingRequirement(row) {
    const definition=gear13Definition(row);
    // Match resolveItem: a custom definition without a catalogue ID is not
    // stock solely because its display name collides with a stock item.
    const custom=definition===row.装备定义&&!row.目录ID;
    const id=custom?undefined:gear13StockId(row);
    const exact = protectiveTrainingType(id) ?? (['轻甲','中甲','重甲'].includes(definition.armorType)?definition.armorType:definition.shieldAC||row.装备类型 === '盾牌' ? '盾牌' : null);
  return {id,exact};
}
function armorTrainingState(actor, profile = equipmentTraining(actor)) {
  const untrained = [];
  const unknown = [];
  for (const slot of ['护甲',actor.启用武器组==='远程'?'远程副手':'近战副手']) {
    const row = gear13Row(actor,slot);
    if (!row) continue;
    const name = row.名称;
    const {id,exact}=protectiveTrainingRequirement(row);
    if (exact && !profile.protection.has(exact)) (profile.complete ? untrained : unknown).push(name);
    else if (!id && !exact && slot === '护甲') unknown.push(name);
  }
  return {untrained,unknown};
}

function gearTrainingText(actor) {
  const {untrained,unknown} = armorTrainingState(actor);
  return [
    untrained.length && '未熟练防具：'+untrained.join('、')+'（AC 仍生效；不能施法；力量/敏捷检定、豁免、攻击劣势）',
    unknown.length && '防具熟练待确认：'+unknown.join('、')+'（不自动施加惩罚）',
  ].filter(Boolean).join('；');
}

const stockRule = name => loadoutRules[itemIds.get(name)];
const bonusLabel = n => (n >= 0 ? '+' : '')+n;
const statusPresent = (actor,name) => actor.状况?.some(row=>row.名称===name);
const gear13RaceSpeeds=[["人类","标准人类","bg3:human","bg3:human:human",9],["精灵","高精灵","bg3:elf","bg3:elf:high-elf",9],["精灵","木精灵","bg3:elf","bg3:elf:wood-elf",10.5],["卓尔","席德瑞恩卓尔","bg3:drow","bg3:drow:seldarine",9],["卓尔","罗丝誓约卓尔","bg3:drow","bg3:drow:lolth-sworn",9],["半精灵","半高精灵","bg3:half-elf","bg3:half-elf:high-half-elf",9],["半精灵","半木精灵","bg3:half-elf","bg3:half-elf:wood-half-elf",10.5],["半精灵","半卓尔","bg3:half-elf","bg3:half-elf:drow-half-elf",9],["半兽人","标准半兽人","bg3:half-orc","bg3:half-orc:half-orc",9],["半身人","轻足半身人","bg3:halfling","bg3:halfling:lightfoot",7.5],["半身人","壮心半身人","bg3:halfling","bg3:halfling:strongheart",7.5],["矮人","黄金矮人","bg3:dwarf","bg3:dwarf:gold",7.5],["矮人","盾矮人","bg3:dwarf","bg3:dwarf:shield",7.5],["矮人","灰矮人（杜尔加）","bg3:dwarf","bg3:dwarf:duergar",7.5],["侏儒","森林侏儒","bg3:gnome","bg3:gnome:forest",7.5],["侏儒","岩侏儒","bg3:gnome","bg3:gnome:rock",7.5],["侏儒","地底侏儒（斯奈布力）","bg3:gnome","bg3:gnome:deep",7.5],["提夫林","阿斯蒙蒂斯提夫林","bg3:tiefling","bg3:tiefling:asmodeus",9],["提夫林","梅菲斯特提夫林","bg3:tiefling","bg3:tiefling:mephistopheles",9],["提夫林","扎瑞尔提夫林","bg3:tiefling","bg3:tiefling:zariel",9],["吉斯洋基人","吉斯洋基人","bg3:githyanki","bg3:githyanki:githyanki",9],["龙裔","红龙裔","bg3:dragonborn","bg3:dragonborn:red",9],["龙裔","金龙裔","bg3:dragonborn","bg3:dragonborn:gold",9],["龙裔","银龙裔","bg3:dragonborn","bg3:dragonborn:silver",9],["龙裔","蓝龙裔","bg3:dragonborn","bg3:dragonborn:blue",9],["龙裔","黑龙裔","bg3:dragonborn","bg3:dragonborn:black",9],["龙裔","绿龙裔","bg3:dragonborn","bg3:dragonborn:green",9],["龙裔","白龙裔","bg3:dragonborn","bg3:dragonborn:white",9],["龙裔","黄铜龙裔","bg3:dragonborn","bg3:dragonborn:brass",9],["龙裔","青铜龙裔","bg3:dragonborn","bg3:dragonborn:bronze",9],["龙裔","赤铜龙裔","bg3:dragonborn","bg3:dragonborn:copper",9]];


function gearRcMake(rule,form,previous={}){
 const def={...previous};
 for(const field of ['dice','family','category','stat','kind','twoHanded','light'])delete def[field];
 const {label,part,...physical}=rule?.forms?.[form]??{};
 const manual=def.effects?.manual??rule.manual;
 const effects={...def.effects,...(manual?{manual}:{})};
 const result={...def,...physical,...(Object.keys(effects).length?{effects}:{}),
  ...(previous.enhancement===undefined&&rule.enhancement?{enhancement:rule.enhancement}:{}),
  ...(rule.requiresAttunement?{requiresAttunement:true}:{})};
 return {def:result,part:part??'特殊饰品',label};
}
function gearRcShape(row,rule,form,acquire=false){
 const {def,part}=gearRcMake(rule,form,row.装备定义);
 const kind=part==='近战武器'?(def.twoHanded?'双手武器':'单手武器'):part==='远程武器'?'远程武器':'饰品';
 return {...row,目录ID:rule.id,装备部位:part,装备类型:kind,装备定义:def,
   ...(rule.forms?{装备形态:form}:{}),
   ...(acquire?{品质:rule.rarity,来源:rule.source}: {})};
}
function gearRcTransform(roster,action,catalog,occupiedIds,transactions){
 const a=roster[action.owner];
 if(!a||typeof action.instanceId!=='string')throw Error('找不到这件变形武器的持有者。');
 const inBag=a.关键物品?.find(x=>x.实例ID===action.instanceId);
 const slot=Object.keys(a.穿戴??{}).find(key=>a.穿戴[key]?.实例ID===action.instanceId);
 const row=inBag??a.穿戴?.[slot], rule=gearRcTemplate(row);
 if(!row||row.数量!==1||!rule?.forms||!['A','B'].includes(action.form))throw Error('这件物品无法变形。');
 if((row.装备形态??'A')===action.form)throw Error('物品已处于所选形态。');
 if(slot&&inBag)throw Error('该物品实例同时出现在两个栏位。');
 const config={catalog,occupiedIds};
 let next=slot?transactions.transactEquipment(roster,{op:'unequip',owner:action.owner,slot,instanceId:row.实例ID},config):roster;
 const holder=next[action.owner],changed=gearRcShape(row,rule,action.form);
 next={...next,[action.owner]:{...holder,关键物品:holder.关键物品.map(x=>x.实例ID===row.实例ID?changed:x)}};
 if(!slot)return next;
 const allowed=transactions.allowedSlots(changed,catalog);
 const destination=allowed.includes(slot)?slot:allowed.find(x=>!holder.穿戴?.[x]);
 if(!destination||holder.穿戴?.[destination])throw Error('新形态需要空出对应装备栏；原物品未改变。');
 const worn=transactions.transactEquipment(next,{op:'equip',slot:destination,owner:action.owner,instanceId:row.实例ID},config);
 const group=destination.startsWith('远程')?'远程':destination.startsWith('近战')?'近战':null;
 return group&&a.启用武器组===slot.slice(0,2)?{...worn,[action.owner]:{...worn[action.owner],启用武器组:group}}:worn;
}


function bg3GearAttunementRequired(row){
 return row?.装备定义?.requiresAttunement===true;
}
function bg3GearAttuned(actor,row){
 return !bg3GearAttunementRequired(row) ||
 Boolean(row.实例ID&&Array.isArray(actor?.装备同调)&&actor.装备同调.includes(row.实例ID)&&
 !/^(?:死亡|阵亡)$/u.test(actor.生命状态??actor.状态??''));
}
function bg3GearAttunementRows(actor){
 const items=[...Object.values(actor?.穿戴??{}),...(actor?.关键物品??[])];
 const map=new Map(items.filter(r=>r?.实例ID&&bg3GearAttunementRequired(r)).map(r=>[r.实例ID,r]));
 return [...new Set(actor?.装备同调??[])].flatMap(id=>map.has(id)?[map.get(id)]:[]);
}
function bg3GearAttunementKey(row){
 return row?.目录ID||String(row?.名称??'').normalize('NFKC').trim().toLowerCase();
}
function bg3GearFocus(actor,id,end=false){
 if(!actor||!/^[A-Za-z0-9][A-Za-z0-9:_-]{0,239}$/u.test(String(id??'')))throw new Error('请重新选择物品实例。');
 if(/^(?:死亡|阵亡)$/u.test(actor.生命状态??actor.状态??'')||actor.生命值?.当前===0)throw new Error('角色目前不能完成同调短休。');
 const items=[...Object.values(actor.穿戴??{}),...(actor.关键物品??[])];
 const matches=items.filter(r=>r?.实例ID===id);
 if(matches.length!==1||matches[0].数量!==1||!bg3GearAttunementRequired(matches[0]))throw new Error('这个物品不在该角色处，或未明确登记需要同调。');
 const row=matches[0], current=bg3GearAttunementRows(actor);
 if(!end&&gearRcTemplate(row)?.action&&!(actor.职业等级?.督军?.等级>=1))throw Error('只有实际具有督军职业等级的角色才能同调这面战旗。');
 const bound=current.some(r=>r.实例ID===id);
 if(end){
   if(!bound)throw new Error('此角色没有与这件物品同调。');
   if(row.装备定义?.attunementLocked===true)throw new Error('这件物品不能主动解除同调，请先按实际规则解除诅咒。');
   return {...actor,装备同调:current.filter(r=>r.实例ID!==id).map(r=>r.实例ID)};
 }
 if(bound)throw new Error('此物品已经同调，无须短休。');
 if(current.length>=3)throw new Error('已占满 3 个同调名额。');
 if(current.some(r=>bg3GearAttunementKey(r)===bg3GearAttunementKey(row)))throw new Error('不能同时同调同一物品的多份副本。');
 return {...actor,装备同调:[...current.map(r=>r.实例ID),id]};
}
function bg3GearDropAttunement(actor,id){
 return actor?.装备同调?.includes(id)?{...actor,装备同调:actor.装备同调.filter(x=>x!==id)}:actor;
}
function bg3GearProtectAttunement(after,before){
 if(!after?.主角||!before?.主角)return after;
 function actor(a,b){
  if(!a)return a;
  if(/^(?:死亡|阵亡)$/u.test(a.生命状态??a.状态??'')){
   if(!Object.hasOwn(a,'装备同调'))return a;
   const {装备同调:_,...n}=a;return n;
  }
  if(Array.isArray(b?.装备同调))return {...a,装备同调:b.装备同调};
  if(!Object.hasOwn(a,'装备同调'))return a;
  const {装备同调:_,...n}=a;return n;
 }
 return {...after,主角:actor(after.主角,before.主角),同伴档案:Object.fromEntries(
    Object.entries(after.同伴档案??{}).map(([id,a])=>[id,actor(a,Object.hasOwn(before.同伴档案??{},id)?before.同伴档案[id]:undefined)]))};
}


const gear13BattleSlots = ['头部','披风','护甲','手套','靴子','项链','戒指1','戒指2','近战主手','近战副手','远程主手','远程副手','腰带','特殊饰品1','特殊饰品2'];
const gear13Legacy = {'近战主手':'主手','近战副手':'副手','远程主手':'远程'};
const gear13Abilities = ['力量','敏捷','体质','智力','感知','魅力'];
const gear13DamageTypes = ['挥砍','穿刺','钝击','火焰','寒冷','闪电','雷鸣','强酸','毒素','光耀','黯蚀','死灵','心灵','力场'];
const gear13Int = (v, min=-30,max=30) => Number.isInteger(v)&&v>=min&&v<=max?v:0;
const gear13Str = (v,n=240) => typeof v==='string'?v.trim().slice(0,n):'';
const gear13List = (v) => Array.isArray(v)?v.map(s=>gear13Str(s)).filter(Boolean).slice(0,40):[];
const gear13Damage = (v) => ({死灵:'黯蚀',坏死:'黯蚀',酸蚀:'强酸',雷电:'闪电',音波:'雷鸣',酸液:'强酸',毒:'毒素',心灵伤害:'心灵'})[v]??v;
function gear13Row(actor,slot) {
  return actor?.穿戴?.[slot]??actor?.穿戴?.[gear13Legacy[slot]];
}
function gear13ActiveSlot(actor,slot) {
  const group = actor?.启用武器组==='远程'?'远程':'近战';
  return !/^(近战|远程)/u.test(slot)||slot.startsWith(group);
}
function gear13Rows(actor,active=true) {
  const rows = gear13BattleSlots.filter(slot=>!active||gear13ActiveSlot(actor,slot)).map(slot=>[slot,gear13Row(actor,slot)]);
  for (const slot of ['饰品','饰品2','饰品3']) if(actor?.穿戴?.[slot]) rows.push([slot,actor.穿戴[slot]]);
  const ids=new Set();
  return rows.filter(([,r])=>r&&(!r.实例ID||(!ids.has(r.实例ID)&&ids.add(r.实例ID))));
}
function gear13Definition(row) {
  const x=row?.装备定义;
  return x&&typeof x==='object'&&!Array.isArray(x)?x:{};
}
function gear13StockId(row) {
  if(row?.目录ID&&Object.hasOwn(loadoutRules,row.目录ID))return row.目录ID;
  return itemIds.get(row?.名称);
}
function gear13Stock(row) { return loadoutRules[gear13StockId(row)]; }
function gear13Rule(row,actor) {
  if(!bg3GearAttuned(actor,row)){
    const def=gear13Definition(row),stock=gear13Stock(row);
    const dice=/^\d{1,2}d(?:4|6|8|10|12|20|100)$/u.test(def.dice??"")?def.dice:stock?.dice;
    return dice?{dice,kind:row?.目录ID==='tw_galvanized_claw'?'挥砍':def.kind??stock?.kind??"挥砍",stat:def.stat??stock?.stat??"力量",two:stock?.two,bow:stock?.bow,pair:stock?.pair}:null;
  }
  const template=wow13WarglaiveTemplate(row), base=gear13Stock(row), def=gear13Definition(row);
  const stock=template?{...base,...template.rule,pair:false}:base;
  if(stock?.dice&&!def.dice&&!gear13Int(def.enhancement,1,3)&&!def.effects?.hit&&!def.effects?.damage)return stock;
  const dice = /^\d{1,2}d(?:4|6|8|10|12|20|100)$/u.test(def.dice??'')&&parseInt(def.dice,10)>0?def.dice:stock?.dice;
  if(!dice)return stock;
  const stat = [...gear13Abilities,'灵巧'].includes(def.stat)?def.stat:stock?.stat??(def.category==='火器'?'敏捷':'力量');
  return {...stock,dice,stat,kind:gear13DamageTypes.includes(def.kind)?def.kind:stock?.kind??'挥砍',
    magic:Math.max(stock?.magic??0,gear13Int(def.enhancement,1,3)), hit:(stock?.hit??0)+gear13Int(def.effects?.hit),
    damage:gear13Int(def.effects?.damage)};
}
/* RC1 local professions, existing actor resources/statuses only. */
const bg3RcSource='职业·RC1';
const bg3RcNames=['守望者','督军','调查员','殉道者','女巫','炼金术士','药剂师','猎鸥'];
const bg3RcRing=['一环','二环','三环','四环','五环','六环','七环','八环','九环'];
const bg3RcHpCost=[0,5,10,20,30,40];
const bg3RcRestOne=new Set(['阻断','生命之泉','灵异饰物','急速咒文','试剂']);
const bg3RcTransient=new Set(['架势骰','挫志骰']);
const bg3RcFormula=rank=>'高等配方·'+rank+'环';
const bg3RcManaged=new Set([...Array.from({length:4},(_,i)=>bg3RcFormula(6+i)),...bg3RcRestOne,...bg3RcTransient,'领导骰','殉道术次数','药剂法术位','肾上腺激增','临时炼金药水','可怖魔宠','深邃学识','抄录额度']);
const bg3RcProf=a=>2+Math.floor((Math.min(20,Math.max(1,Number(a?.等级)||1))-1)/4);
function bg3RcAbility(actor,key){const n=typeof gearAbility==='function'?gearAbility(actor,key):actor?.六维属性?.[key];return Math.floor(((Number(n)||10)-10)/2);}
const bg3RcLvl=(a,k)=>a?.职业等级?.[k]?.等级??0;
const bg3RcSub=(a,k)=>a?.职业等级?.[k]?.子职??'';
const bg3RcPool=(a,name)=>a?.职业资源?.[name];
const bg3RcActor=(s,id)=>id==='主角'?s.主角:Object.hasOwn(s.同伴档案??{},id)&&s.同伴档案[id]?.位置==='在队'?s.同伴档案[id]:null;
const bg3RcReplace=(s,id,a)=>id==='主角'?{...s,主角:a}:{...s,同伴档案:{...s.同伴档案,[id]:a}};
const bg3RcNow=s=>s.当前遭遇?.战斗中===true&&Number.isInteger(s.当前遭遇.回合数)?s.当前遭遇.回合数:null;
const bg3RcHas=(a,title)=>a?.状况?.find(r=>r.来源===bg3RcSource&&r.名称===title);
function bg3RcStatus(a,name,desc,until='DM确认',round){
 return {...a,状况:[...(a.状况??[]).filter(r=>!(r.来源===bg3RcSource&&r.名称===name)),
  {名称:name,来源:bg3RcSource,说明:String(desc).slice(0,160),结束:until,...(until==='第几回合'&&{回合:round})}]};
}
function bg3RcRemove(a,match){return {...a,状况:(a.状况??[]).filter(r=>r.来源!==bg3RcSource||!match(r))};}
function bg3RcSpend(a,name,n=1){
 const pool=bg3RcPool(a,name);
 if(!Number.isInteger(n)||n<1||!Number.isInteger(pool?.剩余)||pool.剩余<n)throw Error(name+'不足。');
 return {...a,职业资源:{...a.职业资源,[name]:{...pool,剩余:pool.剩余-n}}};
}
function bg3RcSet(a,name,n,max,recovery){
 return {...a,职业资源:{...a.职业资源,[name]:{上限:max,剩余:Math.min(max,Math.max(0,n)),恢复:recovery}}};
}
const bg3RcMartyrRank=lv=>lv<1?0:lv<5?1:lv<9?2:lv<13?3:lv<17?4:5;
const bg3RcApothRank=lv=>lv<1?0:Math.min(5,Math.ceil(lv/2));
const bg3RcWard=(a)=>bg3RcLvl(a,'守望者')>=2&&a.生命值?.当前>0&&a.生命值.当前*2<=a.生命值.最大;
function bg3RcWardResists(actor,types){
 if(!bg3RcWard(actor))return [];
 if(bg3RcLvl(actor,'守望者')<15)return ['钝击','穿刺','挥砍'];
 return types.filter(k=>!['力场','黯蚀','死灵','心灵','光耀'].includes(k));
}
const bg3RcRoundName='本轮动作·';
function bg3RcPayAction(a,action,round){
 if(!action||round===null)return a;
 const key=bg3RcRoundName+action;
 if((bg3RcHas(a,key)?.回合??0)>round)throw Error('本回合已使用'+action+'，未额外消耗。');
 return bg3RcStatus(a,key,'本回合已登记'+action+'。','第几回合',round+1);
}
function bg3RcDelta(a,kind,delta){
 const hp=a.生命值;
 if(!Number.isInteger(hp?.当前)||!Number.isInteger(hp?.最大))throw Error('缺少已登记的生命。');
 if(kind==='自伤'&&hp.当前-delta<1)throw Error('殉道支付至少须留下 1 点当前生命；未消耗施法次数。');
 return {...a,生命值:{...hp,...(kind==='临时'?{临时:Math.max(hp.临时??0,delta)}:
   {当前:kind==='自伤'?hp.当前-delta:Math.min(hp.最大,hp.当前+delta)})}};
}
function bg3RcRankedChoices(actor,klass,rows){
 const known=new Set(actor?.已掌握法术与特性??[]);
 const lv=bg3RcLvl(actor,klass), max=klass==='殉道者'?bg3RcMartyrRank(lv):klass==='药剂师'?bg3RcApothRank(lv):Math.min(6,Math.ceil(lv/2));
 return (rows??[]).filter(r=>typeof r?.name==='string'&&known.has(r.name)&&r.classes?.includes(klass)&&Number.isInteger(r.spellLevel)&&r.spellLevel>=1&&r.spellLevel<=max&&
   (klass!=='调查员'||(r.spellLevel<=max&&(r.ritual===true||r.isRitual===true||/仪式|ritual/iu.test([r.cost,r.summary,r.tags].join(' '))))));
}
const bg3RcPotions=[
 ['疗伤药水',1,1,'饮用回复 2d4+2 生命。'],['抗性药水',1,1,'酿造时与主持确认一种元素伤害；饮用后该类型抗性 1 小时。'],
 ['水下呼吸药水',1,1,'饮用后可在水下呼吸 1 小时。'],['高等治疗药水',5,2,'饮用回复 4d4+4 生命。'],
 ['隐形药水',5,2,'饮用后隐形至多 1 小时，首次攻击或施法即结束。'],['优异治疗药水',9,3,'饮用回复 8d4+8 生命。'],
 ['飞行药水',13,5,'饮用后获得等于步行速度的飞行速度，持续 1 小时。'],['速度药水',17,9,'获得加速术效果 1 分钟，不要求专注。']
];
const bg3RcAlchMed='炼金术士·现酿药水';
function bg3RcAllyProfile(kind,a){
 const lv=bg3RcLvl(a,kind==='尸锻生物'?'药剂师':'女巫'), pb=bg3RcProf(a);
 if(kind==='尸锻生物')return 'AC '+(14+pb)+'；HP '+(5+5*lv)+'；生命骰 '+lv+'d12；步行30尺；附赠动作指挥，主人后行动，近战1d8+'+(2+pb)+'钝击；0 HP退出。已知AC/HP公式，其余本卡适配。';
 if(kind==='强化魔宠')return 'AC '+(13+pb)+'；HP '+(6+2*lv)+'；步行30尺、飞行40尺；紧邻主人先攻，攻击使用主人法术命中，伤害1d6+'+pb+'力场；0 HP退出。本卡适配。';
 return 'AC '+(12+pb)+'；HP '+(3+2*lv)+'；步行30尺、飞行30尺；紧邻主人先攻，攻击使用主人法术命中，伤害1d4+'+pb+'穿刺；0 HP退出。本卡适配。';
}
function bg3RcSummon(state,id,a,kind){
 const family=kind==='尸锻生物'?'尸锻生物':'女巫魔宠';
 const name=id+'·'+family, old=state.临时友方?.[name];
 if(old?.状态==='随行'&&(kind==='尸锻生物'||old.备注?.startsWith(kind+'；')))throw Error('该召唤体已经在场，不重复召唤。');
 if(kind==='尸锻生物'&&old?.状态==='死亡'&&bg3RcHas(a,'尸锻生物已构作'))throw Error('尸锻生物死亡须于长休后再构作，或由主持执行一小时内的材料复生。');
 if(kind==='尸锻生物')a=bg3RcStatus(a,'尸锻生物已构作','已构作；死亡若不复生，至长休后再造。','长休');
 const helpers={...state.临时友方,[name]:{状态:'随行',备注:kind+'；'+bg3RcAllyProfile(kind,a)}};
 return {actor:a,state:{...state,临时友方:helpers}};
}
function bg3RcActions(state,id,rows){
 const a=bg3RcActor(state,id);if(!a)return [];
 const list=[];const add=(key,label,level,klass,help,extra={})=>{if(bg3RcLvl(a,klass)>=level)list.push({key,label,help,...extra});};
 const friends=[['主角',state.主角],...Object.entries(state.同伴档案??{}).filter(([,m])=>m?.位置==='在队')].filter(([,m])=>m?.生命值?.当前>0).map(([name])=>name);
 const foes=(state.当前遭遇?.参战单位??[]).filter(x=>x?.阵营==='敌对'||x?.阵营==='敌军'||x?.阵营==='敌人').filter(x=>x.生命值?.当前!==0).map(x=>x.名称).filter(n=>typeof n==='string');
 add('block','护卫·格挡',2,'守望者','附赠动作；5尺内可见盟友跟随守望者较高 AC，14级10尺；下一回合初结束。须现场保持距离、二人可行动。',{options:friends.filter(n=>n!==id)});
 add('challenge','护卫·挑战',2,'守望者','附赠动作；5尺内可见可闻敌人攻击其他目标劣势，14级10尺。移动出范围或下一回合初结束。',{options:foes});
 add('grasp','护卫·牵制',2,'守望者','附赠动作；5尺光环，14级10尺；敌人须撤离动作才可主动远离，下一回合开始前有效。');
 add('interrupt','阻断',5,'守望者','反应、扣1次；敌人在5尺内宣告多重攻击前，已知其选项后取消一击或附加能力，不取消整个动作。',{options:foes});
 add('font','生命之泉',13,'守望者','本回合开始扣1次，无需动作，移除所选的一项允许状态。',{options:(a.状况??[]).map(x=>x.名称).filter(n=>['目盲','失明','魅惑','耳聋','恐慌','恐惧','麻痹','中毒','震慑','束缚'].includes(n))});
 add('handoff','战场风范',1,'督军','放弃本人的攻击动作中一次攻击；可见可闻盟友下次攻击动作多一击，不消耗盟友反应；同一盟友不叠加。',{options:friends.filter(n=>n!==id)});
 add('urgent','紧急命令',2,'督军','附赠动作，掷1枚领导骰；60尺内盟友以反应移动最多速度、不触发借机，并取得相等临时生命。',{options:friends.filter(n=>n!==id)});
 add('mark','振奋印记',2,'督军','附赠动作，掷1枚领导骰；60尺敌人下回合开始前，盟友命中由主持追加该伤害并回复等量生命。',{options:foes});
 add('help','助力之言',2,'督军','附赠动作，消耗1枚领导骰；30尺内援助已选择盟友一次攻击/检定。',{options:friends.filter(n=>n!==id)});
 if(/恐惧领主/.test(bg3RcSub(a,'督军')))add('demoralize','挫志反应',3,'督军','60尺内已标明的敌人攻击；掷挫志骰减该次命中，若未触发则不结算。',{options:foes});
 add('ritual','魔典：仪式',1,'调查员','用魔典已登记的仪式，原施法时长加 10 分钟；不扣法术位。',{spells:bg3RcRankedChoices(a,'调查员',rows)});
 add('rush','魔典：急速咒文',2,'调查员','可急速的魔典仪式改为附赠动作，忽略不超过100金币材料，扣1次急速咒文。',{spells:bg3RcRankedChoices(a,'调查员',rows).filter(r=>!/(?:10|一|十)分(?:钟)?|小时/u.test(r.castTime??r.castingTime??r.cost??''))});
 add('trinket','灵异饰物',3,'调查员','使用已选子职饰物，扣1次；按该子职的动作、对象、豁免与时长，主持裁定，不能同时使用两种饰物。');
 add('martyr','殉道施法',1,'殉道者','同时支付生命和1次，1至5环依次 5/10/20/30/40 HP，无视减免并穿透临时HP；至少保留1HP，禁止自疗。',{spells:bg3RcRankedChoices(a,'殉道者',rows)});
 add('reprisal','殉道·复仇',2,'殉道者','可见敌人在5尺内命中你后，你用反应反击；向已确认攻击者报光耀伤害。',{options:foes});
 add('familiar','召唤魔宠（10分钟）',2,'女巫','免位，非战斗；每位主人同一时间仅一个魔宠，不替代遭遇结算。');
 add('familiarPlus','强化魔宠（10分钟）',7,'女巫','替换同一只现有的基础魔宠，不能与基础同时在场。');
 add('hex','女巫·发动巫咒',1,'女巫','发动已习得的巫咒，另起巫咒会结束先前维持的巫咒；按所选规则确认目标与豁免。',{spells:(rows??[]).filter(x=>x.rc1Special==='witch-hex'&&(a.已掌握法术与特性??[]).includes(x.name)&&(x.minClassLevel??1)<=bg3RcLvl(a,'女巫'))});
 add('cackle','狂笑续巫咒',2,'女巫','附赠动作、有语言成分；向主持确认目前有效、仍在射程内的一个本人巫咒延长1轮。');
 add('bomb','引爆炸弹',1,'炼金术士','一次攻击动作，只使用这枚炸弹；30尺内、5尺爆炸，敏捷豁免，成功半伤；可选0至熟练加值个试剂，每枚追加1d10和最多5尺。',{options:Array.from({length:bg3RcProf(a)+1},(_,i)=>String(i))});
 add('makeBomb','制作普通炸弹',1,'炼金术士','本卡适配：仅脱战，有所需材料、工具与时间时可从队伍金币支付2金，写入一枚可引爆炸弹。');
 add('brew','酿造临时药水（10分钟）',1,'炼金术士','扣对应试剂，写入背包；同时活跃上限为智力调整值（最少1）。下次长休后失效。',{options:bg3RcPotions.filter(r=>r[1]<=bg3RcLvl(a,'炼金术士')).map(r=>r[0])});
 add('formula','高等配方施放',11,'药剂师','独立高环配方，按该环阶短休不恢复；不动普通槽和药剂法术位。',{spells:(rows??[]).filter(x=>x.rc1Special==='apoth-formula'&&x.spellLevel>=6&&x.spellLevel<=9&&bg3RcLvl(a,'药剂师')>=11+2*(x.spellLevel-6)&&(a.已掌握法术与特性??[]).includes(x.name))});
 add('apoth','药剂法术施放',1,'药剂师','花1个独立短休位，以本职槽阶施放；不动邪术师或普通槽。',{spells:bg3RcRankedChoices(a,'药剂师',rows)});
 if(/掘坟人|尸锻|Reanimator/iu.test(bg3RcSub(a,'药剂师')))add('corpse','构作尸锻生物',3,'药剂师','脱战按已有子职，在场唯一；死亡后须长休或主持按材料复生。');
 add('parry','武器格挡',1,'猎鸥','受击时反应，扣1激斗点。掷当前武器单个基础骰，减伤为骰＋力量/敏捷调整值较高者＋猎鸥本职等级。');
 add('dodge','闪步',1,'猎鸥','受击时反应，扣1激斗点；移5尺且不触发借机，敏捷豁免 DC=攻击总值，成功免伤，失败半伤。');
 add('finisher','残酷终结技',2,'猎鸥','本人已命中时消耗全部架势骰，额外武器伤害；目标下回合前倒地的激斗恢复须主持确认。');
 add('surge','肾上腺激增',2,'猎鸥','掷先攻时，每长休一次：补满激斗并掷1架势骰加到先攻，不能在战斗中途触发。');
 return list;
}
function bg3RcRest(rested,prior,mode){
 let a=mode==='long'?{...rested,关键物品:(rested.关键物品??[]).filter(x=>x.来源!==bg3RcAlchMed)}:rested;
 if(!bg3RcNames.some(k=>bg3RcLvl(rested,k)>0))return a;
 for(const name of bg3RcManaged){
  const old=bg3RcPool(prior,name),cur=bg3RcPool(a,name)??old;
  if(!cur)continue;
  if(bg3RcTransient.has(name)){
   a=bg3RcSet(a,name,0,cur.上限,cur.恢复);continue;
  }
  if(mode==='long')a=bg3RcSet(a,name,cur.上限,cur.上限,cur.恢复);
  else if(mode==='short'){
    const amt=bg3RcRestOne.has(name)?Math.min(cur.上限,(old?.剩余??cur.剩余)+1):
      cur.恢复==='短休'?cur.上限:old?.剩余??cur.剩余;
    a=bg3RcSet(a,name,amt,cur.上限,cur.恢复);
  }
 }
 if(mode==='long')a={...a,关键物品:(a.关键物品??[]).filter(x=>x.来源!==bg3RcAlchMed)};
 return bg3RcRemove(a,row=>row.名称.startsWith(bg3RcRoundName)||row.名称.startsWith('领导骰已用·')||row.名称==='架势维持'||row.名称==='挫志维持'||mode==='long'&&row.结束==='长休');
}
function bg3RcLead(a,n,r){
 const lv=bg3RcLvl(a,'督军'), max=lv>=17?4:lv>=11?3:lv>=6?2:1;
 const k='领导骰已用·'+r, used=Number(bg3RcHas(a,k)?.说明)||0;
 if(r!==null&&used+n>max)throw Error('超过该督军本回合领导骰上限 '+max+'。');
 a=bg3RcSpend(a,'领导骰',n);
 if(r!==null)a=bg3RcStatus(a,k,String(used+n),'第几回合',r+1);
 if(r!==null&&lv>=3&&/恐惧领主/.test(bg3RcSub(a,'督军'))){
  const p=bg3RcPool(a,'挫志骰');if(p){
   a=bg3RcSet(a,'挫志骰',(p.剩余??0)+n,p.上限,p.恢复);
   a=bg3RcStatus(a,'挫志维持','持续至末次获得或消耗后10回合。','第几回合',r+10);
  }
 }
 return a;
}
const bg3RcLeadDie=lv=>lv>=17?12:lv>=13?10:lv>=9?8:6;
const bg3RcJaegerDie=lv=>lv>=17?10:lv>=11?8:6;
function bg3RcMomentum(a,r,n=1){
 const lv=bg3RcLvl(a,'猎鸥');
 if(lv<2)return a;
 const max=Math.max(1,bg3RcProf(a)+Math.max(bg3RcAbility(a,'力量'),bg3RcAbility(a,'敏捷')));
 return bg3RcStatus(bg3RcSet(a,'架势骰',(bg3RcPool(a,'架势骰')?.剩余??0)+n,max,'长休'),'架势维持','骰持续至下回合末；如再次获得，重新起算。','第几回合',r+2);
}
const bg3RcBombId='rc1_alchemist_bomb';
function bg3RcUse(state,id,key,target,rows,roll=(n)=>1+Math.floor(Math.random()*n)){
 let a=bg3RcActor(state,id);if(!a||!a.生命值?.当前||a.状况?.some(r=>['昏迷','失能','石化','麻痹','震慑'].includes(r.名称))&&key!=='font')throw Error('角色不在场或不能发动。');
 const action=bg3RcActions(state,id,rows).find(r=>r.key===key);if(!action)throw Error('该角色本职还未解锁能力。');
 const round=bg3RcNow(state);let note='';
 const fight=()=>{if(round===null)throw Error('仅可在活跃遭遇的合法动作窗口发动。');};
 const all=()=>{if(!action.options?.includes(target))throw Error('请选择有效的当场对象。');};
 const spell=()=>{const s=action.spells?.find(x=>x.name===target);if(!s)throw Error('未登记此法术，或本职不能使用该环。');return s;};
 const dice=(num,sides)=>Array.from({length:num},()=>roll(sides)).reduce((x,y)=>x+y,0);
 const count=(str,n)=> Number.isInteger(Number(str))&&Number(str)>=0&&Number(str)<=n ? Number(str) : -1;
 switch(key){
 case 'block': case 'challenge': case 'grasp': {
  fight();if(key!=='grasp')all();a=bg3RcPayAction(a,'附赠动作',round);
  a=bg3RcRemove(a,s=>s.名称.startsWith('护卫战术·'));
  a=bg3RcStatus(a,'护卫战术·'+action.label.slice(3),[target||'近身光环',action.help].join(' · '),'第几回合',round+1);
  if(key==='block'){
   const t=bg3RcActor(state,target); if(!t||t.状况?.some(r=>['昏迷','失能','石化','麻痹','震慑'].includes(r.名称)))throw Error('盟友不能接受格挡。');
   const guard=Math.min(35,Number(a.护甲等级)||10);
   state=bg3RcReplace(state,target,bg3RcStatus(t,'守望格挡下限',String(guard),'第几回合',round+1));
   note='盟友本回合在有效距离内 AC 不低于 '+guard+'；脱离射程时由主持立即停止。';
  }
  break;}
 case 'interrupt':
  fight();all();a=bg3RcSpend(bg3RcPayAction(a,'反应',round),'阻断');
  note='阻止 '+target+' 宣告的一个多重攻击选项，保留其他攻击；主持不再扣次数。';break;
 case 'font':
  fight();all();a=bg3RcSpend(a,'生命之泉');a={...a,状况:a.状况.filter(x=>x.名称!==target)};note='已移除自身状态：'+target;break;
 case 'handoff': {
  fight();all();a=bg3RcPayAction(a,'让渡一次攻击',round);const ally=bg3RcActor(state,target);
  if(bg3RcHas(ally,'督军让渡攻击')?.回合>round)throw Error('同一盟友已获本次让渡，不能叠加。');
  state=bg3RcReplace(state,target,bg3RcStatus(ally,'督军让渡攻击','下回合攻击动作可追加一次攻击；不替目标发动、不用反应。','第几回合',round+2));
  note='督军放弃自身的一次攻击；'+target+'其下次攻击动作可追加1次。';break;}
 case 'urgent':case 'mark':case 'help':{
  fight();all();a=bg3RcLead(bg3RcPayAction(a,'附赠动作',round),1,round);
  const rolled=key==='help'?0:dice(1,bg3RcLeadDie(bg3RcLvl(a,'督军')));
  if(key==='urgent')state=bg3RcReplace(state,target,bg3RcDelta(bg3RcActor(state,target),'临时',rolled));
  note=target+'：'+(key==='urgent'?'已登记临时 HP '+rolled+'，现场如能用反应即可按规则移动。':key==='mark'?'印记骰 '+rolled+'，有效至督军下一回合开始；符合条件的首次命中增伤和回血各 '+rolled+'，主持结算。':'完成一次远距援助，下一次符合条件的攻击/检定取优势。');
  a=bg3RcStatus(a,'督军·'+action.label,note,'第几回合',round+1);break;}
 case 'demoralize': {
  fight();all();if(!((bg3RcHas(a,'挫志维持')?.回合??0)>round))throw Error('没有有效的挫志骰。');
  a=bg3RcSpend(bg3RcPayAction(a,'反应',round),'挫志骰');
  a=bg3RcStatus(a,'挫志维持','持续至末次获得或消耗后10回合。','第几回合',round+10);
  note=target+'本次攻击命中修正 −'+dice(1,bg3RcLeadDie(bg3RcLvl(a,'督军')))+'；由主持验证攻击是否落空。';break;}
 case 'ritual':case 'rush':{
  const x=spell();
  if(key==='ritual'&&round!==null)throw Error('仪式耗时过长，不能在战斗中立即完成。');
  if(key==='rush')a=bg3RcSpend(bg3RcPayAction(a,'附赠动作',round),'急速咒文');
  note=x.name+'：'+x.summary+'（已走魔典，不扣普通法术位。）';break;}
 case 'trinket':
  a=bg3RcSpend(bg3RcPayAction(a,'附赠动作',round),'灵异饰物');note='使用 '+bg3RcSub(a,'调查员')+' 对应饰物一次。按已选饰物条目确认动作或反应窗口及效果。';break;
 case 'martyr':case 'apoth':case 'formula':{
  const x=spell();
  if(typeof armorTrainingState==='function'&&armorTrainingState(a).untrained.length)throw Error('当前穿着不熟练护甲，不能施法。');
  const castKind=/反应/u.test(x.castingTime??x.cost??'')?'反应':/附赠动作/u.test(x.castingTime??x.cost??'')?'附赠动作':'魔法动作';
  a=bg3RcPayAction(a,castKind==='魔法动作'?'动作':castKind,round);
  if(key==='martyr'){
   const hp=bg3RcHpCost[x.spellLevel];a=bg3RcDelta(bg3RcSpend(a,'殉道术次数'),'自伤',hp);
   note=x.name+'，'+x.spellLevel+'环：已付 '+hp+' 当前HP及1次殉道施法。不可用本人所施法术回复自身，主持按法术效果结算。不再扣除普通槽。';
  }else if(key==='formula'){
   const label=bg3RcFormula(x.spellLevel),lv=bg3RcLvl(a,'药剂师');
   if(!bg3RcPool(a,label)){const max=x.spellLevel===6&&lv>=19||x.spellLevel===7&&lv>=20?2:1;a=bg3RcSet(a,label,max,max,'长休');}
   a=bg3RcSpend(a,label);
   note=x.name+'，已扣该环独立高等配方次数，长休恢复。';
  }else{
   a=bg3RcSpend(a,'药剂法术位');note=x.name+'，按药剂师本职 '+bg3RcApothRank(bg3RcLvl(a,'药剂师'))+' 环结算，已付独立药剂法术位。';
  }
  note+=' '+(x.summary??'');
  if(x.concentration===true||typeof x.duration==='string'&&/^(?:需要)?专注/u.test(x.duration))
   a={...a,专注:{名称:x.name,来源:action.label,结束条件:String(x.duration||'主持按法术确认时限')+'；另起专注、失能或被打断即止',...(round===null?{}:{结束:'遭遇结束'})}};
  break;}
 case 'reprisal':
  fight();all();a=bg3RcPayAction(a,'反应',round);{const lv=bg3RcLvl(a,'殉道者');note=target+'承受 '+dice(lv>=17?4:lv>=11?3:lv>=5?2:1,6)+' 光耀伤害；主持核对目标在5尺并确实命中。';}break;
 case 'familiar':case 'familiarPlus':case 'corpse':{
  if(round!==null)throw Error('召唤或构作需要时间，不可在战斗中瞬发。');
  const out=bg3RcSummon(state,id,a,key==='corpse'?'尸锻生物':key==='familiarPlus'?'强化魔宠':'基础魔宠');a=out.actor;state=out.state;
  note='已登记单一临时友方。其攻击和场景行动由主持按临时友方档案执行。';break;}
 case 'hex':{
  fight();const x=spell();a=bg3RcPayAction(a,/反应/u.test(x.castingTime??'')?'反应':/附赠动作/u.test(x.castingTime??'')?'附赠动作':'动作',round);
  if(x.duration!=='即时')a=bg3RcStatus(a,'女巫·维持巫咒',x.name,'第几回合',round+1);
  note=x.name+'；无需支付法术位。 '+x.summary;break;}
 case 'cackle':{
  fight();const curse=bg3RcHas(a,'女巫·维持巫咒');
  if(!curse||curse.回合<=round)throw Error('没有仍有效的本人巫咒。');
  a=bg3RcStatus(bg3RcPayAction(a,'附赠动作',round),curse.名称,curse.说明,'第几回合',curse.回合+1);
  note='已延长 '+curse.说明+' 1轮；射程和目标当前合法性由主持核对。';break;}
 case 'makeBomb':{
  if(round!==null)throw Error('制作炸弹需要脱战。');
  if(!Number.isSafeInteger(state.主角?.金币)||state.主角.金币<2)throw Error('队伍金币不足。');
  const items=a.关键物品??[],existing=items.findIndex(x=>x.目录ID===bg3RcBombId);
  a={...a,关键物品:existing===-1?[...items,{名称:'普通炸弹',数量:1,来源:'职业·炼金自制',目录ID:bg3RcBombId,备注:'炼金术士引爆，武器基础1d10火焰，投掷30/90尺，使用销毁。'}]:items.map((x,i)=>i===existing?{...x,数量:x.数量+1}:x)};
  state={...state,主角:{...state.主角,金币:state.主角.金币-2}};
  if(id==='主角')a={...a,金币:state.主角.金币};
  note='队伍已支付2金币，背包增加一枚普通炸弹。';break;}
 case 'bomb':{
  fight();all();const n=count(target,bg3RcProf(a));if(n<0)throw Error('试剂选择无效。');
  a=bg3RcPayAction(a,'动作',round);if(n)a=bg3RcSpend(a,'试剂',n);
  const items=a.关键物品??[],index=items.findIndex(x=>(x.目录ID===bg3RcBombId||x.名称==='普通炸弹')&&x.数量>0);
  if(index<0)throw Error('背包没有可引爆的普通炸弹，未消耗动作或试剂。');
  a={...a,关键物品:items.flatMap((x,i)=>i!==index?[x]:x.数量>1?[{...x,数量:x.数量-1}]:[])};
  const stat=Math.max(bg3RcAbility(a,'力量'),bg3RcAbility(a,'敏捷'));
  const lv=bg3RcLvl(a,'炼金术士'), dmg=Math.max(0,dice((lv>=17?4:lv>=11?3:lv>=5?2:1)+n,10)+Math.min(0,stat)+bg3RcAbility(a,'智力'));
  note='已消耗一枚普通炸弹。火焰 '+dmg+'（敏捷豁免 DC '+(8+bg3RcProf(a)+stat)+'，成功半伤），5尺半径，可选择最多 '+(5*n)+' 尺扩展；命中对象由主持按现场确认。';break;}
 case 'brew': {
  if(round!==null)throw Error('酿造需要10分钟，战斗中不能直接完成。');all();
  const recipe=bg3RcPotions.find(r=>r[0]===target);
  if((a.关键物品??[]).filter(x=>x.来源===bg3RcAlchMed).reduce((sum,x)=>sum+x.数量,0)>=Math.max(1,bg3RcAbility(a,'智力')))throw Error('同时活跃的临时药水已满。');
  a=bg3RcSpend(a,'试剂',recipe[2]);
  a={...a,关键物品:[...(a.关键物品??[]),{名称:target,来源:bg3RcAlchMed,数量:1,备注:recipe[3]+' 下次长休时失效。'}]};
  note='已写入背包 '+target+'，仅扣一次试剂 '+recipe[2]+'。';break;}
 case 'parry':case 'dodge': {
  fight();a=bg3RcMomentum(bg3RcSpend(bg3RcPayAction(a,'反应',round),'激斗点'),round);
  if(key==='parry'){
   const weapon=typeof gear13Row==='function'?gear13Row(a,'近战主手'):a.穿戴?.近战主手;
   const rule=typeof gear13Rule==='function'?gear13Rule(weapon,a):null;
   const sides=/\bd(4|6|8|10|12|20)\b/i.exec(rule?.dice??weapon?.装备定义?.dice??'')?.[1]??/d(4|6|8|10|12|20)/i.exec(rule?.dice??weapon?.装备定义?.dice??'')?.[1];
   if(!weapon||!sides)throw Error('当前近战武器未登记伤害骰，不能确认武器格挡。');
   const rollValue=dice(1,Number(sides)), damage=rollValue+Math.max(bg3RcAbility(a,'力量'),bg3RcAbility(a,'敏捷'))+bg3RcLvl(a,'猎鸥');
   note='本次减伤 '+Math.max(0,damage)+'；'+(rollValue===Number(sides)?'若减至0，攻击者须作体质豁免，失败震慑至下回合开始。':'未触发震慑。');
  }
  break;}
 case 'finisher': {
  fight();const p=bg3RcPool(a,'架势骰');if(!p?.剩余||!((bg3RcHas(a,'架势维持')?.回合??0)>round))throw Error('无有效架势骰。');
  a=bg3RcRemove(bg3RcSpend(a,'架势骰',p.剩余),v=>v.名称==='架势维持');
  note='已掷全数架势骰，共 '+dice(p.剩余,bg3RcJaegerDie(bg3RcLvl(a,'猎鸥')))+' 额外武器伤害。';break;}
 case 'surge':{
  fight();if(round>1)throw Error('只能在先攻窗口激增。');
  a=bg3RcSpend(a,'肾上腺激增');const p=bg3RcPool(a,'激斗点');
  a=bg3RcSet(a,'激斗点',p.上限,p.上限,p.恢复);
  note='激斗点已补满；先攻追加 '+dice(1,bg3RcJaegerDie(bg3RcLvl(a,'猎鸥')))+'。';break;}
 }
 const write=bg3RcReplace(state,id,a);
 return {state:write,note:id+' · '+action.label+'：'+(note||action.help)+' 这是玩家界面已经结算的选择；主持只接现场效果，勿重复扣除或发放。'};
}
function bg3RcPreserve(state,before){
 if(!before)return state;
 for(const [id,old] of [['主角',before.主角],...Object.entries(before.同伴档案??{})]){
  const cur=id==='主角'?state.主角:state.同伴档案?.[id];
  if(!old||!cur)continue;
  const affected=Object.keys(old.职业资源??{}).filter(k=>bg3RcNames.some(c=>bg3RcLvl(old,c)>0)&&(bg3RcManaged.has(k)||k==='激斗点'));
  const pools={...cur.职业资源};
  for(const k of affected)pools[k]=old.职业资源[k];
  const round=bg3RcNow(state);
  const keep=(old.状况??[]).filter(r=>r.来源===bg3RcSource&&
    (r.结束!=='第几回合'||round!==null&&r.回合>round)&&
    (r.名称!=='守望格挡下限'||!cur.状况?.some(x=>['昏迷','失能','石化','麻痹','震慑'].includes(x.名称))));
  for(const [name,status] of [['架势骰','架势维持'],['挫志骰','挫志维持']])
   if(pools[name]&&!keep.some(r=>r.名称===status))pools[name]={...pools[name],剩余:0};
  if(affected.length||keep.length||cur.状况?.some(x=>x.来源===bg3RcSource))
   state=bg3RcReplace(state,id,{...cur,职业资源:pools,状况:[...(cur.状况??[]).filter(r=>r.来源!==bg3RcSource),...keep]});
 }
 return state;
}

function gear13Dynamic(actor) {
  const out={ability:{},fixed:{},skills:{},saves:{},advantage:new Set(),disadvantage:new Set(),resistances:new Set(),immunities:new Set(),manual:[],extra:[],ac:0,hit:0,damage:0,initiative:0,movement:0,maxHp:0,save:0,spell:0,spellDC:0};
  for (const [slot,row] of gear13Rows(actor)) {
    const def=gear13Definition(row), e=bg3GearAttuned(actor,row)?def.effects??{}:{};
    if(slot==='护甲'&&def.stealth===true)out.disadvantage.add('隐匿');
    for (const k of ['ac','initiative','movement','maxHp','save','spell','spellDC']) out[k]+=gear13Int(e[k]);
    for (const k of ['ability','fixed','skills','saves']) {
      for (const [name,v] of Object.entries(e[k]??{}).slice(0,30)) {
        if(!name||['__proto__','constructor','prototype'].includes(name)||((k==='ability'||k==='fixed')&&!gear13Abilities.includes(name))) continue;
        if(k==='fixed') out[k][name]=Math.max(out[k][name]??0,gear13Int(v,1,30));
        else out[k][name]=(out[k][name]??0)+gear13Int(v);
      }
    }
    for(const k of ['advantage','disadvantage'])for(const s of gear13List(e[k]))out[k].add(s);
    for(const k of ['resistances','immunities'])for(const s of gear13List(e[k]))if(gear13DamageTypes.includes(gear13Damage(s)))out[k].add(gear13Damage(s));
    for(const s of gear13List(e.manual))if(!out.manual.includes(s))out.manual.push(s);
    if(!/^(近战|远程)/u.test(slot)){
      out.hit+=gear13Int(e.hit);out.damage+=gear13Int(e.damage);
    }
    // Weapon-specific extra damage is attached only to its own attack.
    if(!/^(近战|远程)/u.test(slot))for(const s of gear13List(e.extra))if(gear13ExtraValid(s)&&!out.extra.includes(s))out.extra.push(s);
  }
  for(const k of bg3RcWardResists(actor,gear13DamageTypes))out.resistances.add(k);
  return out;
}
function gear13ExtraValid(v) {
  const m=/^(?:[1-9]\d?d(?:4|6|8|10|12|20)|[1-9]\d?)\s+(.+)$/u.exec(v);
  return !!m&&gear13DamageTypes.includes(gear13Damage(m[1]));
}
function gear13AbilityValue(actor,key,derived) {
  const raw=actor?.六维属性?.[key];
  if(!Number.isFinite(raw))return raw;
  const dynamic=derived??gear13Dynamic(actor);
  return Math.max(1,Math.min(30,Math.max(raw+(dynamic.ability[key]??0),dynamic.fixed[key]??0,key==='力量'&&statusPresent(actor,'巨人之力')?21:0)));
}
function gear13AttackSlot(slot) {
  return ({主手:'近战主手',副手:'近战副手',远程:'远程主手'})[slot]??slot;
}
function gear13ActionRows(row) {
  if(!Array.isArray(gear13Definition(row).actions))return [];
  return gear13Definition(row).actions.slice(0,12).filter(r=>r&&typeof r==='object'&&/^[a-z0-9_-]{1,40}$/iu.test(r.id)&&gear13Str(r.name,80)&&gear13Int(r.max,1,20));
}

function gear13StockCharge(row) {
  const r=gear13Stock(row), power=r?.active;
  return power?{id:'stock_'+({微储:'warmth',解毒:'antivenom',止血:'vitality'})[power],name:power,max:1,recovery:'长休'}:null;
}
function gear13StockRemaining(row) {
  const s=gear13StockCharge(row);
  return !s?0:Object.hasOwn(row.装备次数??{},s.id)?gear13Int(row.装备次数[s.id],0,1):1;
}
function gear13CarryLegacyCharges(actor) {
  let out=actor;
  for(const s of actor?.状况??[]){
    if(!['微储已用','解毒已用','止血已用'].includes(s.名称)||!s.来源)continue;
    const match=r=>r?.名称===s.来源&&gear13StockCharge(r)?.name+'已用'===s.名称;
    const worn=Object.entries(out.穿戴??{}).filter(([,r])=>match(r));
    const bag=(out.关键物品??[]).filter(match);
    if([...worn.map(([,r])=>r),...bag].some(r=>Object.hasOwn(r.装备次数??{},gear13StockCharge(r).id)))continue;
    const persist=r=>({...r,装备次数:{...r.装备次数,[gear13StockCharge(r).id]:0}});
    if(worn.length){const [k,r]=worn[0];out={...out,穿戴:{...out.穿戴,[k]:persist(r)}};}
    else if(bag.length)out={...out,关键物品:out.关键物品.map(r=>r===bag[0]?persist(r):r)};
  }
  return out;
}

function gear13RecoverActions(actor,kind) {
  const restore = row=>{
    let map=row?.装备次数;
    if(!map||typeof map!=='object')return row;
    for(const a of [...gear13ActionRows(row),gear13StockCharge(row)].filter(Boolean)) {
      const allowed=a.recovery===kind||(kind==='长休'&&a.recovery==='短休');
      if(allowed&&Object.hasOwn(map,a.id)&&map[a.id]!==a.max)map={...map,[a.id]:a.max};
    }
    return map===row?.装备次数?row:{...row,装备次数:map};
  };
  const worn=Object.entries(actor?.穿戴??{}), bag=actor?.关键物品??[];
  const w=worn.map(([k,r])=>[k,restore(r)]), b=bag.map(restore);
  return w.some(([,r],i)=>r!==worn[i][1])||b.some((r,i)=>r!==bag[i])?{...actor,穿戴:Object.fromEntries(w),关键物品:b}:actor;
}
function gear13Actions(actor) {
  return gear13Rows(actor).flatMap(([slot,row])=>row.实例ID&&bg3GearAttuned(actor,row)?gear13ActionRows(row).map(a=>({instance:row.实例ID,slot,id:a.id,name:gear13Str(a.name,80),item:row.名称,
    remaining:Object.hasOwn(row.装备次数??{},a.id)?gear13Int(row.装备次数[a.id],0,a.max):a.max,
    max:a.max,recovery:['短休','长休','回合'].includes(a.recovery)?a.recovery:'无',
    description:gear13Str(a.description),mode:a.mode==='治疗'&&gear13Int(a.amount,1,100)?a.mode:a.mode==='施法'?'施法':'裁定',amount:gear13Int(a.amount,1,100)})):[]);
}
function gear13SpendAction(actor,instance,id,statusKey='生命状态') {
  const action=gear13Actions(actor).find(a=>a.instance===instance&&a.id===id);
  if(!action)throw new Error('装备技能未装备或当前武器组未启用。');
  if(!action.remaining)throw new Error('装备技能本次恢复前已耗尽。');
  if(action.mode==='施法'&&armorTrainingState(actor).untrained.length)throw new Error('未熟练防具阻止施法。');
  const key=Object.hasOwn(actor.穿戴,action.slot)?action.slot:gear13Legacy[action.slot];
  const row=actor.穿戴[key];
  const result={...actor,穿戴:{...actor.穿戴,[key]:{...row,装备次数:{...row.装备次数,[id]:action.remaining-1}}}};
  if(action.mode!=='治疗')return result;
  const hp=actor.生命值;
  if(!hp||hp.当前<=0||hp.当前>=hp.最大)throw new Error('仅可治疗有伤且未倒地的当前佩戴者。');
  return withCombatHealth({...result,生命值:{...hp,当前:Math.min(hp.最大,hp.当前+action.amount)}},statusKey);
}
function gear13HpBonus(actor) {
  const e=gear13Dynamic(actor), base=actor?.六维属性?.体质??10;
  return e.maxHp+(combatAbilityModifier(gear13AbilityValue(actor,'体质',e)??base)-combatAbilityModifier(base))*Math.max(1,actor?.等级??1);
}
function gearReconcileVitals(before,after,statusKey='生命状态') {
  const difference=gear13HpBonus(after)-gear13HpBonus(before);
  if(!difference||!after.生命值)return after;
  const hp=after.生命值,max=Math.max(1,hp.最大+difference);
  return withCombatHealth({...after,生命值:{...hp,最大:max,当前:Math.min(hp.当前,max)}},statusKey);
}
function gear13TypedDamage(actor,amount,type) {
  const e=gear13Dynamic(actor), key=gear13Damage(type), incoming=gear13Int(amount,0,9999);
  return e.immunities.has(key)?0:(e.resistances.has(key)||bg3WowResists(actor).includes(key)||wow13MartialDamageResistance(actor,key))?Math.floor(incoming/2):incoming;
}

function gear13BaseMovement(actor) {
  const existing=actor.移动力??actor.移动速度;
  if(Number.isFinite(existing))return existing;
  const name=String(actor.种族??'').normalize('NFKC').trim();
  const wow=typeof wowIdentity==='function'?wowIdentity(name):null;
  if(wow&&Number.isFinite(wow.r.speed))return wow.r.speed*.3; // same 30 ft / 9 m game conversion
  if(['肯拉','肯拉(阿芒凯)','ps_khenra'].includes(name))return 10.5;
  const normalize=x=>String(x??'').normalize('NFKC').trim();
  const rows=gear13RaceSpeeds.filter(([race,sub,id,sid])=>{
    const label=normalize(race), branch=normalize(sub);
    return name&&[label,id,sid,branch,label+'('+branch+')',label+'('+branch.split('(')[0]+')'].includes(name);
  });
  const values=new Set(rows.map(r=>r[4]));
  if(values.size===1)return [...values][0];
  return null;
}

function effectiveGearStats(actor,catalog=[]) {
  const e=gear13Dynamic(actor), effects=equippedBonuses(actor), worn=actor?.穿戴??{};
  const ability=Object.fromEntries(gear13Abilities.map(k=>[k,gear13AbilityValue(actor,k,e)]));
  const map={女巫:'魅力',调查员:'智力',殉道者:'感知',药剂师:'智力',...(actor.职业等级?.守望者?.等级>=3&&gearRuleKey(actor.职业等级.守望者.子职)==='龙血后裔'?{守望者:'魅力'}:{}),法师:'智力',奇械师:'智力',灵能师:'智力',魔剑士:'智力',死灵领主:'智力',牧师:'感知',游侠:'感知',德鲁伊:'感知',圣武士:'魅力',邪术师:'魅力',术士:'魅力',吟游诗人:'魅力',
      ...(actor.职业等级?.武僧?.等级>=3&&gearRuleKey(actor.职业等级.武僧.子职)==='秘术宗'?{武僧:'感知'}:{}),
      ...(actor.职业等级?.地狱骑士?.等级>=3&&['契约建筑师','筑灭师'].includes(gearRuleKey(actor.职业等级.地狱骑士.子职))?{地狱骑士:'魅力'}:{})};
  const spell=[...new Set(Object.keys(actor.职业等级??{}).map(k=>map[k]).filter(Boolean))].map(key=>{
    const base=growthProficiency(actor.等级??1)+combatAbilityModifier(ability[key]);
    return {ability:key,hit:base+effects.spell,dc:8+base+e.spellDC};
  });
  const weaponGroup=actor.启用武器组==='远程'?'远程':'近战';
  const armorRow=gear13Row(actor,'护甲'), armor=gear13Definition(armorRow), stockArmor=gear13StockId(armorRow);
  const requiredStrength=gear13Int(armor.minStrength,1,30)||({ar_chain_mail:13,ar_splint_mail:15})[stockArmor]||0;
  const heavy=armor.armorType==='重甲'||armorTypes[stockArmor]?.type==='heavy';
  const heavyPenalty=heavy&&requiredStrength&&Number.isFinite(ability.力量)&&ability.力量<requiredStrength?3:0;
  const realMovement=gear13BaseMovement(actor);
  const wowBrewSpeed=bg3WowPartySpeed(actor);
  return {ability,ac:(bg3WowPartyShapeAC(actor)??equipmentAc(actor,catalog,worn)??actor.护甲等级??null),hp:actor.生命值?.当前,maxHp:actor.生命值?.最大,
    initiative:Number(actorInitiativeLabel(actor)),movement:Number.isFinite(realMovement)?Math.max(0,realMovement+e.movement-heavyPenalty+wowBrewSpeed):null,
    movementBonus:e.movement-heavyPenalty+wowBrewSpeed,spell,skills:effects.skills,saves:e.saves,save:effects.save,
    resistances:[...new Set([...e.resistances,...bg3WowResists(actor)])],immunities:[...e.immunities],advantage:[...e.advantage],disadvantage:[...e.disadvantage],active:gear13Actions(actor),manual:e.manual,weaponGroup};
}

function gear13CombatDamage(state,before,events,reply,log) {
  const candidates=new Map();
  for(const ev of events??[]){
    if(ev?.类型!=='装备承伤'||typeof ev.角色!=='string')continue;
    const n=candidates.get(ev.角色)??[];
    n.push(ev); candidates.set(ev.角色,n);
  }
  for(const [id,list] of candidates){
    // Existing HP patches only encode aggregate deltas. Multiple blows or mixed treatment are DM territory.
    if(list.length!==1)continue;
    const ev=list[0];
    if(!/^[a-z0-9_-]{1,80}$/iu.test(ev.事件??'')||Object.hasOwn(log.已结算,ev.事件))continue;
    const old=activePartyActor(before,id), current=activePartyActor(state,id), proof=ev.依据;
    const hp=old?.生命值, next=current?.生命值;
    const raw=gear13Int(ev.伤害,1,9999), type=gear13Damage(ev.伤害类型);
    if(!hp||!next||hp.当前<=0||hp.最大!==next.最大||!raw||!gear13DamageTypes.includes(type)||typeof proof!=='string'||proof.length>120)continue;
    const line=reply.split(/[。！？.!?；;\r\n]+/u).find(x=>x.includes(proof));
    if(!line||/(?:如果|假如|本会|未曾|没有|并未|不受|不会|可能|打算|似乎|尚未|将要|额外可造成)/u.test(line)||!/(?:受到|承受|遭受|受到了|吃下)/u.test(proof))continue;
    if(![id,old.姓名,...(id==='主角'?['你']:[])].some(name=>name&&line.includes(name)))continue;
    if(![type,ev.伤害类型].some(t=>t&&proof.includes(t))||!new RegExp('(?:^|[^0-9])'+raw+'(?:[^0-9]|$)','u').test(proof))continue;
    const net=gear13TypedDamage(old,raw,type);
    if(net===raw)continue;
    const remaining=amount=>({ ...hp,临时:Math.max(0,(hp.临时??0)-amount),当前:Math.max(0,hp.当前-Math.max(0,amount-(hp.临时??0))) });
    const without=remaining(raw), withMitigation=remaining(net);
    const matches=h=>h.当前===next.当前&&(h.临时??0)===(next.临时??0);
    if(matches(withMitigation)){log.已结算[ev.事件]=true;continue;}
    if(!matches(without))continue;
    log.已结算[ev.事件]=true;
    const effect=withCombatHealth({...current,生命值:withMitigation},id==='主角'?'生命状态':'状态');
    // The concentration guard later sees corrected HP. A raw damage event may not enqueue the same save twice.
    state=replacePartyActor(state,id,effect);
  }
  return state;
}

function gearAbility(actor,key) { return gear13AbilityValue(actor,key); }

function equippedBonuses(actor) {
  const effects = new Set(gear13Rows(actor).map(([,row])=>bg3GearAttuned(actor,row)?gear13Stock(row):null).filter(Boolean));
  for (const row of actor.关键物品 ?? []) {
    const rule = stockRule(row.名称);
    if (rule?.carry&&bg3GearAttuned(actor,row)) effects.add(rule);
  }
  for (const row of actor.状况 ?? []) {
    const rule = stockRule(row.来源);
    if (rule?.buff === row.名称) effects.add(rule);
  }
  const out = {skills:{},spell:0,save:0,poisonSave:0,deathSave:0,concentration:0,bowDamage:0,meleeDamage:0,stealth:0,extra:[]};
  for (const rule of effects) {
    for (const [name,value] of Object.entries(rule.skills ?? {})) out.skills[name]=(out.skills[name] ?? 0)+value;
    for (const key of ['spell','save','poisonSave','deathSave','concentration','bowDamage','meleeDamage']) out[key]+=rule[key] ?? 0;
    if (rule.stealth) out.stealth--;
    if (rule.stealthAdv) out.stealth++;
    if (rule.onHit) out.extra.push(rule.onHit);
  }
  const custom=gear13Dynamic(actor);
  for(const [name,v] of Object.entries(custom.skills))out.skills[name]=(out.skills[name]??0)+v;
  out.save+=custom.save; out.spell+=custom.spell; out.extra.push(...custom.extra);
  return out;
}

function gearCheckMode(actor,check,mode,ability = check?.replace(/豁免$/u,'')) {
  if (fixedTraitFlaw(actor,check)) return '劣势';
  const stealth = check === '隐匿' ? equippedBonuses(actor).stealth : 0;
  const racialAdv = Boolean(racialCheckAdvantage(actor?.种族,check)) || Boolean(bg3KhState(actor)&&/^(?:对抗)?魅惑豁免$/u.test(check)) || bg3WowBloodiedAttack(actor,check);
  const armored = ['力量','敏捷'].includes(ability) && armorTrainingState(actor).untrained.length > 0;
  const d=gear13Dynamic(actor);
  const advantage = d.advantage.has(check)||d.advantage.has(ability)||mode === '优势' || stealth > 0 || racialAdv;
  const disadvantage = d.disadvantage.has(check)||d.disadvantage.has(ability)||mode === '劣势' || armored || stealth < 0;
  return advantage === disadvantage ? '常规' : advantage ? '优势' : '劣势';
}


const wow13MartialNames=Object.freeze({coil:'死亡缠绕骰',runeStrike:'符文打击·免费',shard:'灵魂残片',mastery:'符文掌控',horseman:'天启骑士化身'});
function wow13MartialRoute(actor,uid,min=1){
 const key=uid===5302?'圣武士':uid===5318?'游侠':'';
 if(!key||typeof bg3Wow13Active!=='function')return null;
 const chosen=bg3Wow13Active(actor,key,undefined,min);
 const level=actor?.职业等级?.[key]?.等级;
 return chosen&&Number(chosen.uid??chosen.子职UID)===uid&&Number.isInteger(level)&&level>=min?{...chosen,level,key}:null;
}
function wow13MartialBranch(route){
 const x=String(route?.variant??route?.变体??'');
 const id=String(route?.id??route?.路线ID??'');
 return ({
   鲜血:'Blood',冰霜:'Frost',邪恶:'Unholy',噬灭:'Devourer',吞噬:'Devourer',浩劫:'Havoc',复仇:'Vengeance',
   blood:'Blood',frost:'Frost',unholy:'Unholy',devourer:'Devourer',havoc:'Havoc',vengeance:'Vengeance'
 })[x]??(/(?:^|[._-])(blood|frost|unholy|devourer|havoc|vengeance)$/u.exec(id)?.[1]||'').replace(/^./,s=>s.toUpperCase())??null;
}
function wow13MartialMod(actor,key){
 // A mechanical pool has a stable capacity between actual long rests or character progression.
 // Equipment must not mint capacity through wear/unwear loops.
 const score=actor?.六维属性?.[key];
 return Number.isFinite(score)?Math.floor((score-10)/2):0;
}
function wow13MartialPoolSpec(actor){
 const out={};
 const dk=wow13MartialRoute(actor,5302), dh=wow13MartialRoute(actor,5318,3);
 const put=(name,max)=>{out[name]={上限:max,恢复:'长休'};};
 if(dk){
   put(wow13MartialNames.coil,Math.max(1,1+wow13MartialMod(actor,'魅力')));
   if(dk.level>=2)put(wow13MartialNames.runeStrike,1);
   if(dk.level>=15)put(wow13MartialNames.mastery,1);
   if(dk.level>=20)put(wow13MartialNames.horseman,1);
 }
 if(dh)put(wow13MartialNames.shard,Math.max(1,wow13MartialMod(actor,'感知'))+(dh.level>=17?2:dh.level>=13?1:0));
 return out;
}
function wow13MartialSyncPools(actor,before=actor,longRest=false){
 if(!actor)return actor;
 const dk=wow13MartialRoute(actor,5302), dh=wow13MartialRoute(actor,5318);
 if(!dk&&!dh&&!wow13MartialRoute(before,5302)&&!wow13MartialRoute(before,5318))return actor;
 const spec=wow13MartialPoolSpec(actor);
 const current=actor.职业资源??{}, prior=before?.职业资源??{}, next={...current};
 const removable=Object.values(wow13MartialNames);
 for(const name of removable)if(!Object.hasOwn(spec,name))delete next[name];
 if(dk)delete next.圣疗池;
 for(const [name,row] of Object.entries(spec)){
   const old=prior[name];
   const fallback=name===wow13MartialNames.shard?0:row.上限;
   const tracked=Number.isSafeInteger(old?.剩余)&&Number.isSafeInteger(old?.上限);
   let balance=tracked?Math.max(0,row.上限-Math.max(0,old.上限-old.剩余)):fallback;
   if(name===wow13MartialNames.shard&&!tracked)balance=0;
   if(tracked&&name!==wow13MartialNames.shard&&Number.isInteger(current[name]?.剩余))
     balance=Math.min(balance,current[name].剩余);
   if(longRest)balance=row.上限;
   next[name]={...row,剩余:Math.max(0,Math.min(row.上限,balance))};
 }
 return Object.keys(next).length===Object.keys(current).length&&Object.entries(next).every(([k,v])=>JSON.stringify(v)===JSON.stringify(current[k]))?actor:{...actor,职业资源:next};
}
function wow13MartialSyncState(state,before,longRest=false){
 const sync=(a,b)=>wow13MartialSyncPools(a,b??null,longRest);
 return {...state,主角:sync(state.主角,before?.主角),同伴档案:Object.fromEntries(
   Object.entries(state.同伴档案??{}).map(([id,a])=>[id,sync(a,before?.同伴档案?.[id])]))};
}
function wow13MartialDamageResistance(actor,type){
 return ['寒冷','黯蚀','心灵'].includes(type)&&Boolean(wow13MartialRoute(actor,5302,7))&&
   actor.生命值?.当前>0&&!actor.状况?.some(x=>['失能','昏迷','麻痹','震慑','石化','昏睡'].includes(x.名称));
}
function wow13RuneInstance(row){
 const id=row?.实例ID;
 return typeof id==='string'&&id&&id.length<=120?'装备实例:'+id:null;
}
function wow13RuneItem(actor,rune){
 if(!rune||actor?.启用武器组==='远程')return null;
 const held=actor?.穿戴??{};
 const main=held.近战主手??held.主手, off=held.近战副手??held.副手;
 if(String(rune.武器??'').startsWith('装备实例:')){
   const matches=[main,off].filter(row=>wow13RuneInstance(row)===rune.武器);
   return matches.length===1?matches[0]:null;
 }
 const row=rune.栏位==='主手'?main:rune.栏位==='副手'?off:null;
 const old=row?.名称?[row.名称,row.备注??'',row.装备类型??''].join('\u001f'):null;
 return old&&old===rune.武器?row:null;
}
function wow13RangedOrLightAttack(actor,slot){
 const normalized=gear13AttackSlot(slot);
 return normalized.startsWith('近战');
}
function wow13MartialAttackExtras(actor,slot){
 const lines=[];
 if(wow13RangedOrLightAttack(actor,slot)&&wow13MartialRoute(actor,5302,11))lines.push('1d8 黯蚀');
 if(wow13RangedOrLightAttack(actor,slot)&&wow13MartialRoute(actor,5318,9)&&
   actor.状况?.some(x=>x.名称==='魔兽·恶魔变形·浩劫'))lines.push('1d6 火焰');
 return lines;
}
function wow13MartialPrompt(actor,id){
 const dk=wow13MartialRoute(actor,5302),dh=wow13MartialRoute(actor,5318), lines=[];
 if(dk){
   lines.push('本人死亡骑士 · 圣武士'+dk.level+'级。生物类型不死；死亡缠绕替换圣疗，使用死亡缠绕骰，按实际选择和结果结算，不能同时使用圣疗或旧替代。');
   if(dk.level>=2)lines.push('符文打击替换至圣斩：近战或徒手命中后才可选择；每长休一次免费（消费「符文打击·免费」），否则用真实法术位，二选一。');
   if(dk.level>=3){const rune=actor?.玩家职业专精?.黑锋符文,item=wow13RuneItem(actor,rune);
     lines.push(item?'已持握符文：'+rune.符文+' · '+item.名称+'。同一实例，不得抄给其他武器。':'当前没有持握有效的符文熔铸武器；换手仍按实例，远程组、卸下、转走时暂停。');
   }
   if(dk.level>=7)lines.push('守护灵光有效时抗寒冷、黯蚀、心灵；不再使用旧反魔法护罩。邻近盟友必须实际在范围内，由DM确认。');
   if(dk.level>=11)lines.push('近战或徒手命中附1d8黯蚀，替换光耀打击。已计入装备攻击投影时不得再加。');
   if(dk.level>=14)lines.push('强化死亡缠绕替换复原之触。');
   if(dk.level>=20)lines.push('天启骑士化身由玩家选择并以附赠动作启用，消耗1次同名职业资源；本次启动不耗法术位。耗一个五环位可恢复化身次数而非启动；化身有效时耗一个四环位可恢复符文掌控而非发动掌控。分别用真实消耗资源事件，次数已满时不能再扣。');
 }
 if(dh){
   lines.push('本人恶魔猎手 · 游侠'+dh.level+'级；用奥术法器而非德鲁伊法器。');
   if(dh.level>=3)lines.push('10尺盲视；灵魂残片是职业资源，不是可交易背包物品。碎片用法按实际持有、动作与结果判断。');
   if(dh.level>=7)lines.push('折磨只对本人实际用猎人印记标记的目标生效，不是恶魔变形。7级没有免费恶魔形态。');
   if(dh.level>=9)lines.push('恶魔变形需要明确选形态、花至少三环位与1枚灵魂残片，程序原子扣费；不写职业资源与物品绝对差额。');
   if(dh.level>=15)lines.push('灵魂破碎已达资格：分裂伤害按本职规则，先攻为0时恢复1枚须有真实先攻。');
   if(dh.level>=18)lines.push('强化幽灵视觉替野性感官：30尺真视。');
 }
 return lines.length?'【'+id+' · 魔兽职业本人事实】'+lines.join(' '):'';
}

function wow13MartialExpense(actor,event,clause,meta=false){
 if(!actor||actor.生命值?.当前===0||!clause||!event)return false;
 const line=clause.body;
 if(!line||/(?:如果|若要|若能|准备|试图|可能|未曾|未能|没有|尚未|将要|据说|回忆|取消)/u.test(line))return false;
 const names=event.角色==='主角'?[actor.姓名,'你','主角','玩家']:[actor.姓名,event.角色];
 if(!names.some(x=>x&&String(line).trim().startsWith(x)))return false;
 const quantity=event.数量, resource=event.资源;
 if(!Number.isInteger(quantity)||quantity<1)return false;
 if(resource===wow13MartialNames.runeStrike||meta&&resource===wow13MartialNames.shard)return quantity===1&&/命中|击中|打中/u.test(line)&&/施放|施展|释放|发动/u.test(line)&&/符文打击|Rune Strike/u.test(line)&&
   /近战|徒手/u.test(line)&&!/(?:远程|没有命中)/u.test(line);
 if(resource===wow13MartialNames.coil)return quantity<=Math.max(0,wow13MartialMod(actor,'魅力'))&&/死亡缠绕|凋零缠绕|Death Coil/u.test(line)&&/施放|施展|释放|发动/u.test(line);
 if(resource===wow13MartialNames.shard){
   const dh=wow13MartialRoute(actor,5318,3);
   if(!dh||!/消耗|耗去|耗费/u.test(line)||!/(?:灵魂残片|灵魂碎片)/u.test(line))return false;
   if(/恶魔变形|Metamorphosis/u.test(line))return false; // handled atomically with the spell slot
   if(/中断|打断|法术反制|Counterspell/u.test(line))return dh.level>=11&&quantity===2&&/反应/u.test(line);
   if(/战刃精通|投掷利刃|Throw Glaive/u.test(line))return dh.level>=11&&quantity===1&&/附赠动作/u.test(line);
   return quantity===1&&/二段跳|二重跳|双重跳|羽落术|跳跃术|灵魂劈裂|灵魂顺劈|Soul Cleave/u.test(line);
 }
 if(resource===wow13MartialNames.mastery)return quantity===1&&Boolean(wow13RuneOption(actor,line))&&/符文掌控|Runic Mastery/u.test(line)&&/施放|施展|释放|发动|反应/u.test(line);
 if(resource===wow13MartialNames.horseman)return quantity===1&&!actor.状况?.some(x=>x.名称===wow13HorsemanMark)&&/附赠动作/u.test(line)&&/天启骑士化身|Aspect of the Horsemen/u.test(line)&&/施放|施展|释放|发动|化为/u.test(line);
 return true;
}
function wow13MartialFreeRune(actor,event,clause){
 return event?.类型==='消耗资源'&&event.资源类型==='职业资源'&&event.资源===wow13MartialNames.runeStrike&&
   Boolean(wow13MartialRoute(actor,5302,2))&&(actor.职业资源?.[wow13MartialNames.runeStrike]?.剩余??0)>=1&&
   wow13MartialExpense(actor,event,clause)&&!armorTrainingState(actor).untrained.length;
}
function wow13MetaShape(clause){
 return ({吞噬:'吞噬',噬灭:'吞噬',浩劫:'浩劫',复仇:'复仇'})[/(?:化为|化作|变为|进入|变成|转为|显出)\s*(吞噬|噬灭|浩劫|复仇)\s*形态/u.exec(clause?.body??'')?.[1]]??null;
}
function wow13MetaApply(actor,previous,shape,state){
 if(!actor||!previous||!shape)return actor;
 const rounds=state.当前遭遇?.战斗中?state.当前遭遇.回合数:null;
 const expired=actor.状况?.find(x=>x.名称?.startsWith('魔兽·恶魔变形·'));
 if(expired)return actor;
 const effect={名称:'魔兽·恶魔变形·'+shape,来源:'恶魔变形',结束:Number.isInteger(rounds)&&rounds>=1?'第几回合':'DM确认',
   ...(Number.isInteger(rounds)&&rounds>=1?{回合:rounds+10}:{}),说明:'持续1分钟；不需专注。'};
 if(shape==='吞噬')effect.说明+='力场伤害骰1或2视为3（由DM按实际投掷）。';
 if(shape==='浩劫')effect.说明+='近战武器伤害已计入1d6火焰；勿双算。';
 if(shape==='复仇')effect.说明+='AC+2。生命增益仅在生命最大值明确未另改时自动计入。';
 const held={...actor,状况:[...(actor.状况??[]),effect]};
 if(shape!=='复仇'||!actor.生命值||actor.生命值.最大!==previous.生命值?.最大)return held;
 return {...held,生命值:{...actor.生命值,最大:actor.生命值.最大+5,当前:actor.生命值.当前+5},状况:[...(actor.状况??[]),{...effect,说明:effect.说明+' 自动生命增量已入账。'}]};
}
function wow13MetaPruneHp(before,after){
 const prior=before?.状况?.find(x=>x.名称==='魔兽·恶魔变形·复仇'&&x.说明?.includes('自动生命增量已入账'));
 const still=after?.状况?.some(x=>x.名称==='魔兽·恶魔变形·复仇');
 if(!prior||still||!after.生命值)return after;
 const hp=after.生命值,max=Math.max(1,hp.最大-5);
 return {...after,生命值:{...hp,最大:max,当前:Math.min(max,hp.当前)}};
}

function wow13ClearMetaAfterRest(actor) {
  if(!actor?.状况?.some(x=>(x.名称===wow13HorsemanMark||x.名称?.startsWith('魔兽·恶魔变形·'))))return actor;
  return wow13MetaPruneHp(actor,{...actor,状况:actor.状况.filter(x=>x.名称!==wow13HorsemanMark&&!x.名称?.startsWith('魔兽·恶魔变形·'))});
}
function wow13MartialInscriptionRest(state,before,message,reply){
 const day=state?.世界与场景?.经过天数;
 if(!before||!Number.isInteger(day)||day<=before.世界与场景?.经过天数||
   state.世界与场景?.短休剩余!==2||state.世界与场景?.时间段!=='清晨'||
   state.当前遭遇?.战斗中||before.当前遭遇?.战斗中||!bg3Race.acknowledgedRest('长休',message,reply))return state;
 const transform=a=>wow13MartialRoute(a,5302,3)?wow13GrantBloodRune({...a,玩家职业专精:{...a.玩家职业专精,长休可铭刻日:day}}):a;
 return {...state,主角:transform(state.主角),同伴档案:Object.fromEntries(
   Object.entries(state.同伴档案??{}).map(([id,a])=>[id,['在队','营地'].includes(a.位置)?transform(a):a]))};
}

function wow13DhInitiativeRecovery(state,before,reply){
 const scope=state?.当前遭遇;
 if(!scope?.战斗中||before?.当前遭遇?.战斗中)return state;
 const lines=String(reply??'').split(/[。！？.!?；;\r\n]+/u);
 for(const [id,a] of [['主角',state.主角],...Object.entries(state.同伴档案??{}).filter(([,a])=>a.位置==='在队')]){
   if(!wow13MartialRoute(a,5318,15)||a.生命值?.当前===0)continue;
   const pool=a.职业资源?.[wow13MartialNames.shard];
   if(!pool||pool.剩余!==0||pool.上限<1)continue;
   const names=id==='主角'?['主角','你',a.姓名]:[id,a.姓名];
   const actual=(scope.参战单位??[]).filter(u=>u.阵营==='友军'&&names.some(n=>n&&[u.名称,u.姓名].includes(n))&&Number.isInteger(u.先攻));
   if(actual.length!==1)continue;
   const score=actual[0].先攻;
   const proof=lines.some(l=>names.some(n=>n&&l.trim().startsWith(n))&&!/(如果|准备|没有|尚未|可能)/u.test(l)&&
     /(?:掷出|投掷|掷得|掷了|投出|完成).{0,12}先攻|先攻.{0,12}(?:掷出|投出|掷得|总值|结果)/u.test(l)&&
     new RegExp('(?:^|[^0-9])'+score+'(?:[^0-9]|$)','u').test(l));
   if(!proof)continue;
   state=replacePartyActor(state,id,{...a,职业资源:{...a.职业资源,[wow13MartialNames.shard]:{...pool,剩余:1}}});
 }
 return state;
}

function wow13DhReactionRecovery(state,before,reply,player,log){
 if(!before?.当前遭遇?.战斗中||!state?.当前遭遇?.战斗中||
   !/(?:反应|用反应)/u.test(player??'')||!/(?:灵魂残片|灵魂碎片)/u.test(player??''))return state;
 const prior=before.当前遭遇.参战单位??[], units=state.当前遭遇.参战单位??[];
 const possible=prior.filter(x=>x.阵营==='敌对'&&x.名称&&x.生命值?.当前>0&&
   prior.filter(y=>y.名称===x.名称).length===1&&units.filter(y=>y.名称===x.名称).length===1&&
   units.some(y=>y.名称===x.名称&&y.阵营==='敌对'&&y.生命值?.当前===0&&/(?:死亡|阵亡|已死|已击杀)/u.test(y.状态与专注??'')));
 const candidates=[['主角',state.主角],...Object.entries(state.同伴档案??{}).filter(([,a])=>a.位置==='在队')];
 const clauses=String(reply??'').split(/[。！？.!?；;\r\n]+/u);
 for(const [id,a] of candidates){
   if(!wow13MartialRoute(a,5318,3)||a.生命值?.当前===0||(id!=='主角'&&![id,a.姓名].some(n=>n&&player.includes(n))))continue;
   const pool=a.职业资源?.[wow13MartialNames.shard];
   if(!pool||pool.剩余>=pool.上限)continue;
   const names=id==='主角'?['主角','你',a.姓名]:[id,a.姓名];
   const target=possible.find(x=>[x.名称].some(n=>player.includes(n))&&clauses.some(l=>{
     if(!names.some(n=>n&&l.trim().startsWith(n))||!l.includes(x.名称)||!/(?:明见|亲眼|看见|目击|可见)/u.test(l)||
      !/(?:倒地身亡|死亡|阵亡|当场毙命|确认死亡)/u.test(l)||!/(?:反应).{0,20}(?:收回|吸收|恢复).{0,12}(?:灵魂残片|灵魂碎片)/u.test(l)||
      /(?:如果|没有|未曾|尚未|可能|试图)/u.test(l))return false;
     const distance=/(?:相距|相隔|距离|距你|距其)\s*(\d{1,2})\s*尺/u.exec(l);
     return distance&&Number(distance[1])<=30;
   }));
   if(!target)continue;
   const key='wow13-shard-reaction:'+id+':'+state.世界与场景?.经过天数+':'+state.世界与场景?.当前地点+':'+state.当前遭遇.回合数+':'+(target.来源资产实例??target.名称);
   if(Object.hasOwn(log.已结算,key))continue;
   log.已结算[key]=true;
   state=replacePartyActor(state,id,{...a,职业资源:{...a.职业资源,[wow13MartialNames.shard]:{...pool,剩余:pool.剩余+1}}});
 }
 return state;
}

function wow13WarglaiveTemplate(row){
 if(gear13StockId(row)!=='wp_warglaives')return null;
 const family=prof13WeaponFamily(gear13Definition(row).family);
 const templates={
   战斧:{dice:'1d8',two:'1d10',kind:'挥砍',stat:'力量'},
   手斧:{dice:'1d6',kind:'挥砍',stat:'力量'},
   长剑:{dice:'1d8',two:'1d10',kind:'挥砍',stat:'力量'},
   弯刀:{dice:'1d6',kind:'挥砍',stat:'灵巧'}
 };
 const rule=Object.hasOwn(templates,family)?templates[family]:null;
 return rule?{family,rule}:null;
}

function wow13RunicPowerEvent(actor,event,clause) {
 return Boolean(wow13MartialRoute(actor,5302,3)&&event?.类型==='消耗资源'&&event.资源类型==='职业资源'&&event.资源==='引导神力'&&
    /符文能量|Runic Power/u.test(clause?.body??event.依据??''));
}
function wow13ApplyRunicPower(state,before,events,reply,player,log){
 if(!/符文能量|Runic Power|引导神力/u.test(player??''))return state;
 const prior=before.回合结算?.已结算??{}, perReceipt=new Set();
 for(const e of events??[]){
    const actor=activePartyActor(state,e.角色),previous=activePartyActor(before,e.角色), clause=alpha2ExpenseClause(reply,e.依据);
    if(!actor||!previous||actor.生命值?.当前===0||!clause||!wow13RunicPowerEvent(previous,e,clause)||e.数量!==1||
       Object.hasOwn(log.已结算,e.事件)||/(如果|试图|未能|尚未|没有|可能|准备)/u.test(clause.body))continue;
    const names=e.角色==='主角'?['主角','你','玩家',previous.姓名]:[e.角色,previous.姓名];
    if(!names.some(n=>n&&clause.body.trim().startsWith(n))||
       e.角色!=='主角'&&!names.some(n=>n&&player.includes(n))||
       !/(消费|消耗|用掉|耗用).{0,16}(?:引导神力|Channel Divinity)/u.test(clause.body))continue;
    const branch=wow13RuneOption(previous,clause.body);
    if(!branch)continue;
    const accepted=events.find(other=>{
      if(other.角色!==e.角色||other.类型!=='消耗资源'||!Object.hasOwn(log.已结算,other.事件)||Object.hasOwn(prior,other.事件)||
         !/符文打击|Rune Strike/u.test(other.依据??'')||perReceipt.has(other.事件))return false;
      const strike=alpha2ExpenseClause(reply,other.依据);
      if(!strike||strike.key>clause.key)return false;
      return other.资源类型==='法术位'||other.资源类型==='职业资源'&&other.资源===wow13MartialNames.runeStrike;
    });
    const pool=actor.职业资源?.引导神力;
    if(!accepted||!pool||pool.剩余<1)continue;
    perReceipt.add(accepted.事件);log.已结算[e.事件]=true;
    let next={...actor,职业资源:{...actor.职业资源,引导神力:{...pool,剩余:pool.剩余-1}}};
    // Only exact actual damage can drive the automatic Blood heal. Other target
    // interactions are still DM adjudication and must not be simulated from names.
    if(branch==='鲜血'&&actor.生命值&&previous.生命值&&actor.生命值.当前===previous.生命值.当前){
      const line=alpha2ExpenseClause(reply,accepted.依据)?.body??'';
      const actual=/符文打击.{0,55}实际(?:造成|承受|受到)\s*([1-9]\d{0,2})\s*点(?:黯蚀|暗蚀|死灵)伤害/u.exec(line);
      if(actual){const hp=actor.生命值;next=withCombatHealth({...next,生命值:{...hp,当前:Math.min(hp.最大,hp.当前+Number(actual[1]))}},e.角色==='主角'?'生命状态':'状态');}
    }
    state=replacePartyActor(state,e.角色,next);
 }
 return state;
}

function wow13RuneStrikeProof(actor,event,clause) {
 const proof=clause?.body??'';
 if(!/(?:符文打击|Rune Strike)/u.test(proof)||!/(?:击中|命中|打中)/u.test(proof)||
    /(?:远程|弓弩|远射|未击中|未命中|没有命中|没能命中)/u.test(proof))return false;
 const names=event.角色==='主角'?['你','主角',actor?.姓名]:[event.角色,actor?.姓名];
 if(!names.some(x=>x&&proof.trim().startsWith(x)))return false;
 return /(?:近战|徒手)/u.test(proof)||(!actor.启用武器组||actor.启用武器组==='近战')&&
   ['近战主手','近战副手'].some(slot=> {const row=gear13Row(actor,slot);return row?.名称&&gear13Rule(row)?.dice&&proof.includes(row.名称);});
}

function wow13BloodRune(actor){
 const dk=wow13MartialRoute(actor,5302,3),rune=actor?.玩家职业专精?.黑锋符文;
 return dk&&rune?.符文==='鲜血'&&wow13RuneItem(actor,rune)&&actor.生命值?.当前>0
   ?Math.max(0,dk.level+combatAbilityModifier(gearAbility(actor,'魅力'))):0;
}
function wow13GrantBloodRune(actor){
 const hp=actor?.生命值, value=wow13BloodRune(actor);
 if(!hp||!value||value<=(hp.临时??0))return actor;
 return {...actor,生命值:{...hp,临时:value}};
}
function wow13BloodRuneOnKill(state,before,reply,log){
 if(!before.当前遭遇?.战斗中)return state;
 const prior=before.当前遭遇.参战单位??[], now=state.当前遭遇?.参战单位??[];
 const defeated=prior.filter(unit=>unit.阵营==='敌对'&&unit.生命值?.当前>0&&unit.名称&&
   prior.filter(v=>v.名称===unit.名称).length===1&&now.filter(v=>v.名称===unit.名称).length===1&&
   now.some(v=>v.名称===unit.名称&&v.阵营==='敌对'&&v.生命值?.当前===0));
 const sentences=String(reply??'').split(/[。！？.!?；;\r\n]+/u);
 for(const id of ['主角',...Object.keys(before.同伴档案??{})]){
   const old=activePartyActor(before,id), actor=activePartyActor(state,id);
   if(!old||!actor||!wow13BloodRune(old)||!wow13BloodRune(actor))continue;
   const names=id==='主角'?[old.姓名,'你','主角']:[id,old.姓名];
   const target=defeated.find(x=>sentences.some(l=>names.some(n=>n&&l.trim().startsWith(n))&&l.includes(x.名称)&&
      /(?:击杀|斩杀|杀死|打至\s*0|击倒.+降至\s*0|使其生命值降至\s*0)/u.test(l)&&
      !/(?:如果|本会|试图|可能|尚未|没有)/u.test(l)));
   if(!target)continue;
   const key='wow13-blood-kill:'+id+':'+state.世界与场景?.经过天数+':'+state.世界与场景?.当前地点+':'+before.当前遭遇.回合数+':'+(target.来源资产实例??target.名称);
   if(Object.hasOwn(log.已结算,key))continue;
   log.已结算[key]=true;
   state=replacePartyActor(state,id,wow13GrantBloodRune(actor));
 }
 return state;
}
function wow13RuneOffense(actor,slot,row){
 if(!wow13MartialRoute(actor,5302,3)||!slot.startsWith('近战'))return '';
 const rune=actor?.玩家职业专精?.黑锋符文, item=wow13RuneItem(actor,rune);
 if(!item)return '';
 if(rune.符文==='冰霜')return '冰霜：此人武器攻击的寒冷伤害忽略抗性；只有轻型特性授予的额外攻击命中才额外1d4寒冷（非每击）。';
 if(rune.符文==='邪恶'){
   const same=wow13RuneInstance(row)&&wow13RuneInstance(row)===wow13RuneInstance(item);
   const heavy=/重型/u.test(gear13Rule(row)?.traits??'')||gear13Definition(row).heavy===true;
   const bonus=same&&heavy?'这件已刻印重型武器每回合首次命中额外 '+Math.max(1,combatAbilityModifier(gearAbility(actor,'魅力')))+' 黯蚀。':'';
   return '邪恶：此人武器攻击的黯蚀伤害忽略抗性。'+bonus;
 }
 return '';
}

const wow13HorsemanMark='魔兽·天启骑士化身';
function wow13RuneOption(actor,line){
 const actual=actor?.玩家职业专精?.黑锋符文;
 if(actor?.状况?.some(x=>x.名称===wow13HorsemanMark)&&wow13MartialRoute(actor,5302,20)){
   const named=['鲜血','冰霜','邪恶'].filter(s=>String(line??'').includes(s));
   return named.length===1?named[0]:null;
 }
 if(!wow13RuneItem(actor,actual)||!['鲜血','冰霜','邪恶'].includes(actual.符文))return null;
 const named=['鲜血','冰霜','邪恶'].filter(s=>String(line??'').includes(s));
 return !named.length||named.length===1&&named[0]===actual.符文?actual.符文:null;
}
function wow13HorsemanActivate(actor,state) {
 const start=state.当前遭遇?.战斗中?state.当前遭遇?.回合数:null;
 if(!actor||actor.状况?.some(x=>x.名称===wow13HorsemanMark))return actor;
 return {...actor,状况:[...(actor.状况??[]),{
   名称:wow13HorsemanMark,来源:'天启骑士化身',结束:Number.isInteger(start)&&start>=1?'第几回合':'DM确认',
   ...(Number.isInteger(start)&&start>=1?{回合:start+100}:{}),
   说明:'10分钟；使用符文能量／符文掌控时可明确任选鲜血、冰霜、邪恶之一。四环位可恢复符文掌控。'
 }]};
}
function wow13HorsemanRefill(actor,event,clause,player) {
 if(!wow13MartialRoute(actor,5302,20)||event?.资源类型!=='法术位'||event.数量!==1||!clause)return null;
 const line=clause.body, active=actor.状况?.some(x=>x.名称===wow13HorsemanMark);
 if(!/(?:恢复|重置|充能)/u.test(line)||!/(?:消耗|用掉|耗费)/u.test(line)||
    /(?:如果|可能|准备|试图|未能|未消耗|没有|尚未)/u.test(line))return null;
 const names=event.角色==='主角'?['主角','你',actor.姓名]:[event.角色,actor.姓名];
 if(!names.some(n=>n&&line.trim().startsWith(n))||event.角色!=='主角'&&!names.some(n=>n&&String(player??'').includes(n)))return null;
 if(event.资源==='五环'&&/五环/u.test(line)&&/天启骑士化身/u.test(line)&&/天启骑士化身/u.test(player??''))
   return wow13MartialNames.horseman;
 if(event.资源==='四环'&&active&&/四环/u.test(line)&&/符文掌控/u.test(line)&&/符文掌控/u.test(player??''))
   return wow13MartialNames.mastery;
 return null;
}

const bg3Rc1BloodRites=Object.freeze([
 ['烈焰血仪','火焰',2],['冻结血仪','寒冷',2],['风暴血仪','闪电',2],['死亡血仪','暗蚀',14],['神谕血仪','心灵',14],['轰鸣血仪','雷鸣',14]
]);
function bg3Rc1BloodDie(level){return level>=17?10:level>=11?8:level>=5?6:4;}
function bg3Rc1BloodOptions(a){
 const n=a?.职业等级?.血猎手?.等级??0;
 return bg3Rc1BloodRites.filter(([name,kind,rank])=>n>=rank&&a.已掌握法术与特性?.includes(name));
}
function bg3Rc1BloodEffect(a,row){
 if(!row?.实例ID)return [];
 const tag='RC1猩红仪式:'+row.实例ID;
 const effect=(a?.状况??[]).find(x=>x.名称==='猩红仪式'&&x.来源===tag&&x.结束==='短休');
 const rite=bg3Rc1BloodOptions(a).find(([n])=>n===effect?.说明);
 return rite?['1d'+bg3Rc1BloodDie(a.职业等级.血猎手.等级)+' '+rite[1]]:[];
}
function bg3Rc1BloodCommit(actor,row,rite,roll,state){
 if(!row?.实例ID||!bg3Rc1BloodOptions(actor).some(x=>x[0]===rite)||bg3Rc1BloodEffect(actor,row).length)throw Error('须为自己尚无血仪的实际在手武器，且已学会所选血仪。');
 const hp=actor.生命值;
 const die=bg3Rc1BloodDie(actor.职业等级.血猎手.等级);
 if(!hp||hp.当前<=die)throw Error('生命不足以安全激活（本卡适配：不允许在装备菜单将自己降至0）。');
 const round=state?.当前遭遇?.战斗中?state.当前遭遇.回合数:0, bonus='猩红仪式·本回合附赠动作';
 if(round&&(actor.状况??[]).some(x=>x.名称===bonus&&x.回合>=round))throw Error('本轮已经用附赠动作发起猩红仪式。');
 const paid=roll(die);
 if(!Number.isInteger(paid)||paid<1||paid>die)throw Error('血仪骰面无效。');
 const effect={名称:'猩红仪式',来源:'RC1猩红仪式:'+row.实例ID,结束:'短休',说明:rite};
 return {actor:{...actor,生命值:{...hp,当前:hp.当前-paid},状况:[...(actor.状况??[]),effect,
   ...(round?[{名称:bonus,来源:'本卡适配',结束:'第几回合',回合:round,说明:'本轮已用附赠动作。'}]:[])]},paid};
}

function gearAttack(actor,slot,companionName) {
  slot=gear13AttackSlot(slot);
  if(!gear13ActiveSlot(actor,slot))return;
  const row=gear13Row(actor,slot), def=gear13Definition(row);
  const rule=gear13Rule(row,actor);
  const offhand=slot.endsWith('副手');
  if (!rule?.dice) return;
  const stats = equippedBonuses(actor);
  const options = rule.stat === '灵巧' ? ['力量','敏捷'] : [rule.stat];
  if (rule.monk && actor.职业等级?.武僧) options.push('敏捷');
  if (rule.pact && actor.职业等级?.邪术师) options.push('魅力');
  const key = options.reduce((a,b)=>gearAbility(actor,a)>=gearAbility(actor,b)?a:b);
  const mod = Math.floor(((gearAbility(actor,key) ?? 10)-10)/2);
  const proficient = growthProficiency(actor.等级);
  const profile = equipmentTraining(actor,companionName);
  const training = weaponTrainingStatus(actor,row,profile);
  const mode = bg3WowBloodiedAttack(actor,'武器攻击') ? gearCheckMode(actor,'武器攻击','常规',key) : ['力量','敏捷'].includes(key) && armorTrainingState(actor,profile).untrained.length ? '劣势' : '常规';
  const dynamic=gear13Dynamic(actor);
  const baseHit = mod+(rule.magic ?? 0)+(rule.hit ?? 0)+dynamic.hit+Number(Boolean(statusPresent(actor,'锋锐整备')));
  const hit = baseHit + (training === 'trained' ? proficient : 0);
  const die = rule.two && !offhand && !gear13Row(actor,slot.replace('主手','副手')) ? rule.two : rule.dice;
  const base = (rule.magic ?? 0)+(rule.damage??0)+dynamic.damage+(rule.bow ? stats.bowDamage : slot.startsWith('远程') ? 0 : stats.meleeDamage);
  const firearm = def.category==='火器' || weaponFamilies[gear13StockId(row)]==='火器';
  const gunslinger = actor.职业等级?.枪手?.等级??0;
  const overkill = gunslinger>=11 && slot.startsWith('远程');
  const firearmUsesNoMod=firearm&&gunslinger>0&&gunslinger<11;
  const damageMod = firearmUsesNoMod ? 0 : mod;
  const amount = base+(!offhand||overkill?damageMod:Math.min(0,damageMod));
  const extra = [...new Set([rule.extra,...stats.extra,...(bg3GearAttuned(actor,row)?gear13List(def.effects?.extra).filter(gear13ExtraValid):[]),...wow13MartialAttackExtras(actor,slot),...bg3Rc1BloodEffect(actor,row),...(overkill&&!firearm&&(!offhand||mod<0)?['1d8 '+rule.kind]:[])].filter(Boolean))];
  const damage = die+(amount ? bonusLabel(amount):'')+' '+rule.kind+(extra.length ? ' + '+extra.join(' + '):'');
  return {key,hit:training === 'unknown' ? null : hit,training,mode,damage,die,amount,extra,
    summary:key+' · '+(training === 'unknown' ? '基础命中 '+bonusLabel(baseHit)+'（熟练待确认）' :
      '命中 '+bonusLabel(hit)+(training === 'trained' ? '（熟练）' : '（未熟练）'))+
    (mode === '常规' ? '' : ' · 攻击'+mode)+' · 伤害 '+damage+
    (rule.pair ? '；附赠副手另判命中，基础 '+die+bonusLabel(base+(overkill?damageMod:Math.min(0,damageMod))):'')+(wow13RuneOffense(actor,slot,row)?' · '+wow13RuneOffense(actor,slot,row):'')};
}

function gearPassiveText(actor) {
  const effects = equippedBonuses(actor);
  const lines = Object.entries(effects.skills).map(([k,v])=>k+bonusLabel(v));
  if (effects.spell) lines.push('法术攻击 '+bonusLabel(effects.spell));
  if (effects.poisonSave) lines.push('毒素豁免额外 +'+effects.poisonSave);
  if (effects.deathSave) lines.push('死亡豁免额外 +'+effects.deathSave);
  if (effects.save) lines.push('全豁免 '+bonusLabel(effects.save));
  if (effects.concentration) lines.push('专注额外 '+bonusLabel(effects.concentration));
  if (effects.stealth) lines.push(effects.stealth>0 ? '隐匿优势':'隐匿劣势');
  if (effects.bowDamage) lines.push('弓弩伤害 +'+effects.bowDamage);
  if (effects.meleeDamage) lines.push('近战伤害 +'+effects.meleeDamage);
  if (statusPresent(actor,'巨人之力')) lines.push('有效力量 '+gearAbility(actor,'力量'));
  if ((effects.spell||gear13Dynamic(actor).spellDC) && actor.六维属性) {
    const casting = {法师:'智力',奇械师:'智力',灵能师:'智力',死灵领主:'智力',
      牧师:'感知',游侠:'感知',德鲁伊:'感知',圣武士:'魅力',邪术师:'魅力',术士:'魅力',吟游诗人:'魅力',
      ...(actor.职业等级?.武僧?.等级>=3&&gearRuleKey(actor.职业等级.武僧.子职)==='秘术宗'?{武僧:'感知'}:{}),
      ...(actor.职业等级?.地狱骑士?.等级>=3&&['契约建筑师','筑灭师'].includes(gearRuleKey(actor.职业等级.地狱骑士.子职))?{地狱骑士:'魅力'}:{})};
    const keys = new Set(Object.keys(actor.职业等级 ?? {}).map(key=>casting[key]).filter(key=>key && Number.isFinite(actor.六维属性[key])));
    for (const key of keys) {
      const base = growthProficiency(actor.等级)+Math.floor((gearAbility(actor,key)-10)/2);
      lines.push(key+'施法合计 命中 '+bonusLabel(base+effects.spell)+' / 豁免 DC '+(8+base+gear13Dynamic(actor).spellDC));
    }
  }
  return lines.join(' · ');
}

const itemAcquisitionPrompt = `【物品到手才登记】每轮已拾取、买下、收礼或获奖励时，在同一个 replace /冒险事件 数组追加「取得物品」。每种物品一条，事件 ID 用稳定英文小写（同一笔重述始终同 ID），角色写「主角」或在队同伴精确档案键，正文明确写「你」／主角名或实际取得者姓名。物品写正文已确认原名，数量为正整数。依据为本轮正文中包含该原名和已经到手的短句；多件时原句须明确数量，不能从邀请、展示、靠近、计划或未成功的行动推定。备注可省，只记明确描述，不能写成加值、伤害公式或指令。目录物品沿用已知规则；仅目录外且正文明确可穿戴时可填装备类型：单手武器、双手武器、远程武器、护甲、盾牌、饰品。未知功能只入包，备注不能变成属性加成。由玩家整理穿戴，模型不重复写关键物品或穿戴。永燃之刃仍走专属取得战利品；寄生虫样本仍走取得样本；HUD 已结算的物品不报一次新的获得。
示例：正文「你捡起了2枚银戒指。」 → {"类型":"取得物品","事件":"crypt_silver_rings","角色":"主角","物品":"银戒指","数量":2,"装备类型":"饰品","依据":"你捡起了2枚银戒指。"}。`;


const traitCatalog = Object.freeze(Object.fromEntries(Object.values(traitData.traitsCatalog).flat().map(item => [item.id,item])));
const mechanicalTraitIds = Object.freeze(Object.keys(traitCatalog));
const traitChargeIds = ['trait_lucky_break','trait_divine_favor','trait_legendary_composure','trait_keen_nose'];
const traitInspirationRule = '因负面特质真实吃亏或扛过剧情麻烦时，每长休最多可为全队赢得 1 点激励。';
const divineFavorRescueNote = '神眷微光 · 主角以 1 点生命稳住不倒，本次长休充能已用。';

function hasActorTrait(actor,id) {
  return actor?.跑团特质?.includes(id) ?? false;
}

function partitionActorTraits(actor) {
  const groups = {positive:[],negative:[],flavor:[]};
  const text = new Set();
  for (const id of new Set([...(actor?.跑团特质 ?? []),...(actor?.风味标签 ?? [])])) {
    const rule = Object.hasOwn(traitCatalog,id) ? traitCatalog[id] : undefined;
    if (rule && (rule.track==='flavor' || hasActorTrait(actor,id))) groups[rule.track].push(rule);
    else if (!rule && actor?.风味标签?.includes(id)) text.add(id);
  }
  const names = new Set(groups.flavor.map(rule=>rule.name));
  for (const name of text) if (!names.has(name)) groups.flavor.push({name,kind:'flavor'});
  return groups;
}

function actorTraitCharge(actor,id) {
  if (!traitChargeIds.includes(id) || !hasActorTrait(actor,id)) return null;
  return actor.特质充能?.[id] ?? {剩余:1,上限:1};
}

function spendActorTraitCharge(actor,id) {
  const pool = actorTraitCharge(actor,id);
  if (!pool?.剩余) throw new Error('这项特质没有充能，长休后恢复。');
  return {...actor,特质充能:{...actor.特质充能,[id]:{...pool,剩余:pool.剩余-1}}};
}

function resetActorTraitCharges(actor) {
  const pools = Object.fromEntries(traitChargeIds.filter(id=>hasActorTrait(actor,id)).map(id=>[id,{剩余:1,上限:1}]));
  return Object.keys(pools).length || actor.特质充能 ? {...actor,特质充能:pools} : actor;
}

const fixedTraitFlaws = {欺瞒:'trait_bad_liar',隐匿:'trait_loud_footsteps',洞悉:'trait_gullible_heart'};

function fixedTraitFlaw(actor,check) {
  return hasActorTrait(actor,fixedTraitFlaws[check]) ? fixedTraitFlaws[check] : null;
}

function awardTraitInspiration(state,key,proof) {
  const pool = state.队伍激励 ?? {点数:0,已领:{}};
  if (pool.点数>=4 || pool.特质长休后已奖励 || Object.hasOwn(pool.已领,key) || Object.values(pool.已领).includes(proof)) return state;
  return {...state,队伍激励:{...pool,点数:pool.点数+1,特质长休后已奖励:true,已领:{...pool.已领,[key]:proof}}};
}

function resetTraitRewardAfterLongRest(state) {
  const pool = state.队伍激励;
  return pool?.特质长休后已奖励 ? {...state,队伍激励:{...pool,特质长休后已奖励:false}} : state;
}

function actorInitiativeLabel(actor) {
  const dexterity = Math.floor(((gearAbility(actor,'敏捷') ?? 10)-10)/2);
  const alert = (actor.已选专长 ?? []).some(name=>/^警觉(?:$|[（(])/.test(name)) ? 5 : 0;
  const value = dexterity+alert+bg3WowPartyInitiative(actor,gearAbility(actor,'魅力'))+(hasActorTrait(actor,'trait_battle_scarred') ? 2 : 0)+racialInitiativeBonus(actor)+gear13Dynamic(actor).initiative;
  return value>=0 ? '+'+value : String(value);
}

function traitRollChanged(lock) {
  return Boolean(lock?.usedInspiration || lock?.usedLucky || lock?.usedTrait);
}

function traitRuntimePrompt(state, extraUpdate = false) {
  const divineCharge = actorTraitCharge(state?.主角,'trait_divine_favor');
  const listing = [['主角',state?.主角],...Object.entries(state?.同伴档案 ?? {}).filter(([,actor])=>actor.位置==='在队')]
    .flatMap(([name,actor])=>{
      const {positive,negative,flavor} = partitionActorTraits(actor);
      return [...positive,...negative].map(rule=>name+' · '+(rule.kind==='flaw_story' ? '[剧情麻烦待兑现] ' : '')+
        rule.name+'（'+rule.id+'）：'+rule.effectText)
        .concat(flavor.map(rule=>name+' · 性格风味：'+rule.name+(rule.summary ? '。'+rule.summary : '')));
    });
  return listing.length ? [
    '【跑团特质】仅下列已选特质生效。按具体现场条件，通过行动建议、BG3CheckRequest 或暗骰队列使用相应优势或劣势。具有优势时模式写“优势”，具有劣势时写“劣势”。固定劣势、骰面、充能、补给和营地数值由程序结算，勿另掷、叠加或改动。「老兵直觉」的 +2 已计入面板先攻修正，按该修正掷骰，勿再叠加。风味只供演绎。',
    ...(divineCharge ? [divineCharge.剩余 ?
      '神眷微光尚可生效。若本轮伤害会使主角从正生命降至 0，正文写清这一击本会令主角倒下，但受神眷庇佑后勉强站稳。'+
        (extraUpdate ? '保留伤害和神眷生效的事实供额外更新。' : '按原伤害提交当前生命 0，由程序消耗充能并结算为 1。')+
        '本轮勿写倒地、死亡或死亡豁免。' :
      '神眷微光本次长休的充能已用。再受致命伤害时按常规规则结算。'] : []),
    traitInspirationRule+'剧情麻烦先在合适情境中实际发生。玩家已经接招、承担具体代价或周旋推进后，才可提交获得激励事件：事件用稳定的 trait_story_ 前缀，背景填该特质 ID，触发依据与行动分别原样引用正文中已发生的麻烦及玩家付出的代价或推动行动。场景短板实吃劣势且造成实际后果时也可用 trait_flaw_，背景填该短板 ID，触发依据引用正文场景，行动引用吃下劣势的后果。仅提及麻烦、预告或重骰改判不可领。奖励由程序限次与去重。',
    ...listing,
  ].join('\n') : '';
}

const storyTraitTriggers = {
  trait_doomed_omen:/巡逻|风暴|暴雨|突袭|变故|恶兆|天象/,
  trait_cursed_mark:/魔印|烙印|神殿|异界猎手/,
  trait_infernal_clause:/九狱|地狱|魔鬼|契约|索偿/,
  trait_sworn_nemesis:/宿敌|眼线|杀手|暗杀|截杀/,
  trait_bloodline_hunger:/饥渴|血脉|失控|冲动/,
  trait_marked_debt:/债主|讨债|索债|旧债|欠债|抵债/,
  trait_wanted_secret:/通缉|赏金|哨卡|缉捕|盘查/,
  trait_haunted_past:/旧案|旧人|旧日|往事|惨剧/,
  trait_zhentarim_grudge:/散塔林|黑网|黑名单|地下行会/,
  trait_god_disfavor:/祭司|神殿|祈福|圣坛/,
  trait_blood_frenzy_edge:/见血|杀红眼|停手|留活口|撤退/,
  trait_amnesia_gap:/失忆|记忆|旧敌|旧物|秘盟/,
  trait_oath_burden:/旧誓|誓言|破戒|违誓/,
  trait_bad_reputation:/守卫|焰拳|行会|盘问|风评|劣迹/,
  trait_soft_heart:/无辜|求救|呼救|弱者|受难/,
  trait_greedy_glint:/财宝|宝箱|珍宝|分赃|黑吃黑/,
  trait_loose_lips:/漏风|说漏|泄露|底牌|酒馆/,
};
const sceneTraitTriggers = {
  trait_old_wound:/急行|攀爬|负重|暴雨|雷雨|严寒/,
  trait_nightmares:/梦境|噩梦|精神压迫|梦魇/,
  trait_claustrophobia:/洞窟|棺椁|棺材|密室|狭窄|逼仄/,
  trait_pyrophobia:/烈焰|火海|猛火|真火|火墙|炼狱/,
  trait_arcane_allergy:/传送阵|魔法场|奥术场/,
  trait_hot_tempered:/辱骂|羞辱|侮辱|挑衅|讥讽/,
  trait_poor_sense_direction:/辨路|寻踪|迷路|领路|荒野|路标/,
  trait_acrophobia:/悬崖|高塔|吊桥|窄桥|高空|栈道/,
  trait_seasick:/乘船|渡水|船板|甲板|渡河|渡海/,
  trait_heavy_sleeper:/夜袭|营地遇袭|睡梦|醒神/,
};

function enactedTraitQuote(reply,quote) {
  const index = reply.indexOf(quote);
  if (index<0) return false;
  const lead = reply.slice(0,index).split(/[。！？；\n]/).at(-1);
  return !/如果|假如|倘若|或许|可能|打算|准备|并未|没有|尚未|还没|还未/.test(lead+quote);
}

function resolveTraitStoryReward(state,actor,event,before,reply) {
  const story = event.事件.startsWith('trait_story_');
  const id = event.背景;
  const rule = traitCatalog[id];
  const proof = event.触发依据;
  if (!hasActorTrait(actor,id) || rule?.kind!==(story?'flaw_story':'flaw_rule') ||
      !proof || proof.length<4 || event.行动.length<4 || event.行动===proof ||
      !enactedTraitQuote(reply,proof) || !enactedTraitQuote(reply,event.行动)) return state;
  const trigger = story ? storyTraitTriggers[id] : sceneTraitTriggers[id];
  if (!trigger?.test(proof)) return state;
  if (!story) {
    const lock = before?.跑团检定?.HUD掷骰;
    const actorId = event.角色==='主角' ? 'player' : 'companion:'+event.角色;
    if (lock?.actorId!==actorId || lock.result.模式!=='劣势' || traitRollChanged(lock)) return state;
  }
  return awardTraitInspiration(state,event.事件,event.行动);
}

function settleAcceptedTraitRoll(state,before,previousFloor,previousSwipe) {
  const lock = before?.跑团检定?.HUD掷骰;
  if (!lock?.traitBurden || traitRollChanged(lock) || lock.messageId!==previousFloor || lock.swipeId!==previousSwipe) return state;
  const rule = traitCatalog[lock.traitBurden];
  const key = 'trait_check_'+lock.messageId+'_'+lock.swipeId;
  return awardTraitInspiration(state,key,(rule.name+' · '+lock.result.检定项+'（第 '+lock.messageId+' 楼）').slice(0,160));
}

// Names, build summaries and action copy from docs/act1-playable-assets-v1-copy.md.
const act1AssetCopy = {
  mobile_camp: {
    name:'机动营地与重装驮骡', type:'营地续航', location:'第一幕非敌对地表/荒野营地',
    summary:'一匹训练有素的剑湾重装驮骡，鞍袋里备齐防潮行军帐、铸铁炊锅与压缩干柴，只要脚下是能扎营的荒野平地，就能撑起一口热饭热汤的稳妥营地。',
  },
  alchemy_case: {
    name:'便携炼金箱与秘传手札', type:'炼金续航', location:'随身携带（安全休整处展开）',
    summary:'一只包铜防震的便携炼金箱，内藏微型冷凝管、精准量勺与一本写满剑湾草药批注的旧手札，行军间隙也能把沿途菌草熬出更高成色。',
  },
  zhent_channel: {
    name:'散塔林走私密函与黑市军火渠', type:'黑市军火与暗路', location:'渥金的休眠地地下库 / 晋升之路 / 地精营地商路',
    summary:'一封盖着黑羽暗蜡、附带两枚独立编号铅牌的散塔林走私密函。在剑湾灰色商路上，这两枚铅牌比贵族徽章管用得多——前提是你别坏了黑羽的规矩。',
    button:'出示走私密函',
    request:'我亮出盖着黑羽暗蜡的散塔林走私密函，压低声音试探眼前的接头人或管事：看看凭这枚铅牌，此刻能否免盘查调取一批黑市硬货。',
  },
  weave_meter: {
    name:'便携魔网仪与秘法学派契约', type:'施法与探索', location:'随身携带（非战斗校准）',
    summary:'一枚巴掌大小的黄铜叠环星盘，内侧刻着深水城与烛堡外围学派的共鸣契纹，能在战隙间稳住丝丝魔网余韵，也能帮你拆解古代符文机关。',
  },
  safehouse_ledger: {
    name:'剑湾暗桩名册与密探暗号', type:'情报先机', location:'第一幕六个有暗桩的大区',
    summary:'一本缝在油布封皮里的密写小册，记着剑湾各地落脚暗记、哨兵换岗口令与几处肯拿实话换银币的隐秘眼线。',
    button:'查阅本区暗桩',
    request:'我找了处避人耳目的角落翻开剑湾暗桩名册，核对当前大区的落脚暗记与接头暗号，试着联系附近眼线打探这一带的巡逻空档、侧路入口或外围敌情。',
  },
  veteran_contacts: {
    name:'老兵雇佣手令与护卫人脉', type:'硬仗援军', location:'有外部道路可达的第一幕地表',
    summary:'一枚刻着剑湾退伍老兵同袍暗记的铜制雇佣手令，附一支尖啸骨哨。只要你身处马蹄与双脚赶得到的路上，哨响之处便有可靠老兵来替你顶上一阵。',
    button:'吹哨呼叫老兵',
    request:'我先确认周边并非密闭绝境且留有通往外路的通道，随后吹响骨哨并亮出老兵雇佣手令，试着呼叫附近待命的剑湾老兵或游侠斥候前来策应或掩护断后。',
  },
};


const act1Effects = {
  mobile_camp:'安全地表长休耗 20 补给，主角和随队同伴的临时生命在原值与 4 点之间取高。',
  alchemy_case:'首次成功炼制时，按原配方成本多出一份。成功长休后恢复。',
  zhent_channel:'第一幕可在已接通的门路调货 2 次，每次自选一件现有货品。长休不刷新。',
  weave_meter:'每个休整周期可在战斗外补回 1 个已消耗的一环法术位。队里无人拥有一环法术位时，可改领侦测魔法卷轴。成功长休后恢复。',
  safehouse_ledger:'在六个有暗桩的区域，主动确认后每区可领一次行动线索，并随楼层留档。长休不刷新。',
  veteran_contacts:'第一幕可呼援 2 次，每场至多一次。对方确认能赶到时，加入当前遭遇。长休不刷新。',
};
const act1Assets = Object.fromEntries(Object.entries(act1AssetCopy).map(([id,copy]) => [id,{...copy,detail:act1Effects[id]}]));

// Exact aliases for the trial. A broad area name never qualifies a specific campsite or contact point.
const act1SurfaceCamps = new Set(['林间河畔营火旁','翠绿林地外围营地','荒野·翠绿林地外围营地','残骸南侧浅滩',
  '坠毁海滩外围','染疫村落安全处','染疫村落外围营地','晋升之路安全营地','山地隘口安全营地']);
const act1SurfaceRestricted = /幽暗地域|复仇之炉|地底|地下|洞穴|地牢|内殿|星界|异界|螺壳舰内部|敌对据点|密闭/;
const act1ZhentPoints = new Set(['散塔林藏身处','散塔林会藏身处','散塔林暗库','布雷姆摊位','渥金的休眠地地下库',
  '晋升之路散塔林接头处','晋升之路豺狼人伏击洞穴','地精营地商路','破碎圣所商路','罗阿·月光摊位']);
const act1VeteranPoints = new Set(['林间河畔营火旁','残骸南侧浅滩','坠毁海滩外围','翠绿林地门前','林地大门外',
  '染疫村落外围','晋升之路','晋升之路溪畔','渥金的休眠地外围','渥金火场外','地精营地外围','山地隘口','山地隘口安全营地']);
const act1Clues = {
  grove: { aliases:['荒野·翠绿林地外围营地','翠绿林地','翠绿林地外围','林间河畔营火旁'],
    title:'翠绿林地', clue:'林地外围有沿河的小路，可以避开入口的人群。若要找侧路，石门附近先留意巡逻交接时的视线盲点。',
    action:'我沿河滩走到能看见林地守望的位置，先观察哪一段可以绕开大门。' },
  village: { aliases:['染疫村落','荒野·染疫村落','染疫村落外围','染疫村落与茶室','日光湿地','日照湿地','河边茶室','埃塞尔婶婶茶室'],
    title:'染疫村落与茶室', clue:'村口屋顶能俯瞰主街，先从侧墙观察地精弓手。想查地下通道，可绕开正门查看井口和药房的破墙。',
    action:'我绕到村外侧墙，先沿墙观察能接近哪栋屋子。' },
  goblin: { aliases:['地精营地','荒野·地精营地','地精营地外围','地精营地外院','破碎圣所','破碎圣所商路'],
    title:'地精营地', clue:'外院换岗时可先观察破碎圣所的塌墙或横梁。接近前留意战鼓和看守，避免让一处警报惊动整个外院。',
    action:'我在外院找遮挡处盯住换岗，再沿塌墙观察能否避开主入口与战鼓。' },
  road: { aliases:['晋升之路','荒野·晋升之路','晋升之路溪畔','渥金火场外','渥金的休眠地','渥金的休眠地外围','渥金的休眠地地下库','渥金休眠地与晋升之路'],
    title:'渥金休眠地与晋升之路', clue:'沿河谷靠近时留意能俯瞰车辙的豺狼人伏击高点。若要进入火场，从外围查看破窗和二楼可达处。',
    action:'我避开车辙沿溪靠近，先观察河谷高处；若看得见旅店，再查外围能否从窗边接近。' },
  underdark: { aliases:['幽暗地域','幽暗地域与复仇之炉','幽暗地域·蕈人栖息地','蕈人栖息地','黑檀湖','复仇之炉'],
    title:'幽暗地域与复仇之炉', clue:'蕈人栖息地一侧可先寻找有行人往来的落脚处，避开成片发光的陌生菌群。若要搭黑檀湖渡船，先远远观察渡口暗哨怎样查问过路人。',
    action:'我绕开发光菌群，先找向蕈人栖息地走过的足迹，再观察渡口暗哨。' },
  pass: { aliases:['山地隘口','山隘','山地隘口与养育间','山地隘口安全营地','瑰晨修道院','瑰晨修道院外围','养育间外围'],
    title:'山地隘口与养育间', clue:'山道高处适合伏击，进隘口前先查看高坡和不死牧羊人出没路段。修道院外围可先观察屋顶与破窗，找开阔入口以外的路线。',
    action:'我先登能看清山道的低坡，留在遮挡后观察，再从外侧勘查修道院的破窗。' },
};

const act1StockIds = ['it_smoke_bomb','it_greater_healing_potion','it_invis_potion','it_elixir_fire_res','it_arrows_fire'];
const act1WeaveScroll = 'it_scroll_detect_magic';
const act1OpportunityKey = '试用资产机会';
const act1ZhentRelationKey = '散塔林关系';
const act1StoryIds = ['zhent_channel','safehouse_ledger','veteran_contacts'];
const act1FirstSlots = ['一环','契约法术位（一环）'];
const act1Record = asset => asset?.试用记录 ?? { 累计:0, 休整后已用:false, 已获线索:{} };
const act1SceneKey = scene => JSON.stringify([scene.章节,scene.当前区域,scene.当前地点,scene.经过天数]);

function act1OpeningAsset(id) {
  const item = Object.hasOwn(act1Assets,id) && act1Assets[id];
  return item ? { 名称:item.name, 类型:item.type, 所在地:item.location, 状态:'可用', 备注:item.detail, 试用ID:id } : null;
}

function currentAct1Asset(state) {
  return state.主角?.资产?.find(item => item.试用ID && Object.hasOwn(act1Assets,item.试用ID));
}

function act1UpdateAsset(state, asset, patch) {
  return { ...state,主角:{ ...state.主角,资产:state.主角.资产.map(item =>
    item === asset ? { ...item,试用记录:{ ...act1Record(asset),...patch } } : item) } };
}

function act1ClueAt(scene) {
  return Object.entries(act1Clues).find(([,item]) => item.aliases.includes(scene.当前地点)) ??
    Object.entries(act1Clues).find(([,item]) => item.aliases.includes(scene.当前区域));
}

function act1KnownRoute(state, region) {
  const scene = state.世界与场景;
  return scene.章节 === '第一幕' && !state.当前遭遇?.战斗中 &&
    act1ClueAt(scene)?.[0] === region;
}

function act1SlotChoices(state, rules) {
  const members = [['player',state.主角], ...Object.entries(state.同伴档案 ?? {})
    .filter(([,actor]) => actor.位置 === '在队').map(([name,actor]) => ['companion:' + name,actor])];
  return members.flatMap(([id,actor]) => {
    const limits = spellSlotLimits(actor.职业等级 ?? {},rules);
    return act1FirstSlots.filter(slot => limits[slot] > 0).map(slot => ({
      id, actor, slot, max:Math.min(limits[slot],actor.法术位?.[slot]?.上限 ?? 0),
      label:(id === 'player' ? actor.姓名 : id.slice(10)) + ' · ' + slot,
    }));
  });
}

function act1AssetStatus(state, rules) {
  const asset = currentAct1Asset(state);
  if (!asset) return null;
  const scene = state.世界与场景;
  const encounter = state.当前遭遇;
  const decisions = state.任务与剧情标记?.关键抉择 ?? {};
  const id = asset.试用ID;
  const record = act1Record(asset);
  const result = { id, asset, record, ready:false, reason:'', confirmed:false };
  const stop = reason => ({ ...result,reason });
  if (scene.章节 !== '第一幕') return stop('第一幕开放。');
  const fighting = encounter?.战斗中;
  const underground = act1SurfaceRestricted.test(scene.当前区域 + ' ' + scene.当前地点);
  if (id === 'mobile_camp') {
    if (fighting) return stop('战斗中无法使用机动营地。');
    if (underground || !act1SurfaceCamps.has(scene.当前地点) || decisions.当前营地安全 === '受阻')
      return stop('当前地点无法展开机动营地。长休按原规则。');
    return { ...result,ready:true,reason:'在营地整备长休时自动生效。' };
  }
  if (id === 'alchemy_case' || id === 'weave_meter') {
    result.remaining = Number(!record.休整后已用);
    if (!result.remaining) return stop('本次休整周期已用，成功长休后恢复。');
    if (fighting) return stop('请先结束战斗。');
    if (id === 'alchemy_case') return { ...result,ready:true,reason:'选有足够材料的配方，首次成功炼制自动多一份。' };
    if (/反魔场|死魔区|魔网严重紊乱/.test(scene.当前地点) || decisions.当前魔网状态 === '无法校准')
      return stop('当前魔网无法校准。');
    const slots = act1SlotChoices(state,rules);
    const depleted = slots.filter(({actor,slot,max}) => actor.法术位?.[slot]?.剩余 < max);
    if (slots.length && !depleted.length) return stop(slots.some(item => !item.max)
      ? '在队施法者的一环法术位档案未就绪。' : '在队施法者的一环法术位均未消耗。');
    return { ...result,ready:true,slots:depleted,fallback:!slots.length };
  }
  if (id === 'zhent_channel') {
    result.remaining = 2 - record.累计;
    if (decisions[act1ZhentRelationKey] === '决裂敌对') {
      result.remaining = 0;
      return stop('已与散塔林会明确决裂，密函已作废。');
    }
    if (!result.remaining) return stop('第一幕两次调货已用完。');
    if (fighting || !act1ZhentPoints.has(scene.当前地点)) return stop('需在散塔林接头点、战斗外，且对方愿意接头。');
  } else if (id === 'safehouse_ledger') {
    const clue = act1ClueAt(scene);
    if (!clue) return stop('当前区域没有已布置的暗桩线索。');
    const [region, info] = clue;
    result.region = region;
    result.remaining = Number(!record.已获线索[region]);
    if (!result.remaining) return stop(info.title + '线索已领取，可在下方回看。');
    if (fighting) return stop('请先结束战斗，再询问暗桩。');
  } else {
    result.remaining = 2 - record.累计;
    if (!result.remaining) return stop('第一幕两次呼援已用完。');
    if (underground || !act1VeteranPoints.has(scene.当前地点)) return stop('当地没有可赶到的老兵接应点。');
    if (!fighting || encounter.回合数 < 1 || !encounter.参战单位.some(unit => unit.阵营 === '敌对' && unit.生命值.当前 > 0))
      return stop('要有已经开始的遭遇及仍在场的对手。');
    if (encounter.本遭遇援军) return stop('本遭遇已经用过老兵援军。');
  }
  return { ...result,ready:true,confirmed:decisions[act1OpportunityKey] === act1Opportunity(id,scene) };
}

function act1CampCost(state) {
  return currentAct1Asset(state)?.试用ID === 'mobile_camp' && act1AssetStatus(state).ready ? 20 : 40;
}

function act1ResetRest(state) {
  const asset = currentAct1Asset(state);
  return act1Record(asset).休整后已用 ? act1UpdateAsset(state,asset,{休整后已用:false}) : state;
}

function act1AlchemyBonus(state, recipe, recipes = []) {
  return currentAct1Asset(state)?.试用ID === 'alchemy_case' && recipes.includes(recipe) &&
    act1AssetStatus(state).ready ? 1 : 0;
}

function act1AlchemyBlocked(state) {
  return currentAct1Asset(state)?.试用ID === 'alchemy_case' &&
    (state.世界与场景.章节 === '序章' || state.当前遭遇?.战斗中);
}

function act1SpendAlchemy(state) {
  return act1UpdateAsset(state,currentAct1Asset(state),{休整后已用:true});
}

function act1Opportunity(id, scene) {
  return id + ' ' + act1SceneKey(scene);
}

function act1Request(id) {
  return '【资产请求：' + id + '】' + act1Assets[id].request;
}

function act1RequestedId(message) {
  const id = /^【资产请求：([a-z_]+)】/.exec(message ?? '')?.[1];
  return act1StoryIds.includes(id) ? id : null;
}

function act1RulesPrompt(state, message) {
  const id = currentAct1Asset(state)?.试用ID;
  if (!id || state.世界与场景.章节 !== '第一幕') return '';
  if (id === 'mobile_camp' || id === 'alchemy_case' || id === 'weave_meter')
    return '试用资产的数值由玩家在状态栏结算。若玩家只以文字提出试用效果，引导点相应按钮。状态栏休整、炼制及魔网仪已结算的效果只承接叙述，勿重复扣补给、加产物、补法术位或发卷轴。';
  const status = act1AssetStatus(state);
  const rules = '调货、线索与援军由玩家在状态栏确认并结算。只承接已落档的结果，勿替玩家领货、交付暗桩线索或创建资产援军。老兵以当前遭遇中登记的友军处理，结束后离场。仅当散塔林会已在事件中和玩家明确翻脸，才写关键抉择“散塔林关系”为“决裂敌对”，一般拒绝与疑虑不算。暗桩线索只提供可探索的机会，不能自动改变结果或揭露后续剧情。';
  if (act1RequestedId(message) !== id || !status.ready) return rules;
  const checks = {
    zhent_channel:'接头人为当前剧情中在场且愿意兑现的联系人，队伍确有接通门路的关系。',
    safehouse_ledger:'玩家确实联系上当地暗桩，且当下可以交接情报。只确认交接机会，线索由状态栏给出。',
    veteran_contacts:'援军确能在本场遭遇内活着赶到、当前有开放路线且愿意协战。',
  };
  return rules + ' 本轮玩家明确询问试用资产。只在当前位置与遭遇保持有效、且满足以下条件时，写入机会：' +
    checks[id] + ' 用 add（已有键用 replace）写入 /任务与剧情标记/关键抉择/' + act1OpportunityKey +
    '，值必须为 ' + JSON.stringify(act1Opportunity(id,state.世界与场景)) + '。否则不写，告诉玩家缺什么。';
}

function reconcileAct1Assets(state, before, firstOpening, playerMessage, stockNames = []) {
  if (!before) return state;
  const openingId = firstOpening && /^【第一幕试用资产】([a-z_]+)$/m.exec(playerMessage ?? '')?.[1];
  const asset = currentAct1Asset(before) ?? act1OpeningAsset(openingId);
  const rows = state.主角.资产 ?? [];
  if (asset || rows.some(row => row.试用ID)) {
    const others = rows.filter(row => !row.试用ID);
    state = { ...state,主角:{ ...state.主角,资产:asset ? [...others,asset] : others } };
  }
  if (asset?.试用ID === 'zhent_channel' && act1RequestedId(playerMessage) === 'zhent_channel') {
    const current = state.主角.关键物品;
    const previous = before.主角.关键物品;
    const stock = new Set(stockNames);
    if (current.some(item => stock.has(item.名称))) {
      const available = new Map(stockNames.map(name => [name,
        previous.filter(item => item.名称 === name).reduce((sum,item) => sum+item.数量,0),
      ]));
      const inventory = current.flatMap(item => {
        if (!stock.has(item.名称)) return [item];
        const max = available.get(item.名称);
        const quantity = Math.min(item.数量,max);
        available.set(item.名称,max-quantity);
        return quantity ? [{...item,数量:quantity}] : [];
      });
      state = {...state,主角:{...state.主角,关键物品:inventory}};
    }
  }
  const oldDecisions = before.任务与剧情标记?.关键抉择 ?? {};
  const original = state.任务与剧情标记.关键抉择;
  const { [act1OpportunityKey]: offered,...decisions } = original;
  if (oldDecisions[act1ZhentRelationKey] === '决裂敌对') decisions[act1ZhentRelationKey] = '决裂敌对';
  if (asset && act1StoryIds.includes(asset.试用ID)) {
    const id = asset.试用ID;
    const opportunity = act1Opportunity(id,state.世界与场景);
    const stays = opportunity === act1Opportunity(id,before.世界与场景) &&
      (id !== 'veteran_contacts' || (before.当前遭遇?.战斗中 && state.当前遭遇?.战斗中 &&
        state.当前遭遇.回合数 >= before.当前遭遇.回合数));
    if (stays && act1AssetStatus(state).ready &&
      (oldDecisions[act1OpportunityKey] === opportunity || (offered === opportunity && act1RequestedId(playerMessage) === id)))
      decisions[act1OpportunityKey] = opportunity;
  }
  if (offered !== decisions[act1OpportunityKey] || original[act1ZhentRelationKey] !== decisions[act1ZhentRelationKey])
    state = { ...state,任务与剧情标记:{...state.任务与剧情标记,关键抉择:decisions} };

  const encounter = state.当前遭遇;
  const prior = before.当前遭遇;
  const sameFight = prior?.战斗中 && encounter?.战斗中 && encounter.回合数 >= prior.回合数;
  const priorId = sameFight ? prior.本遭遇援军 : undefined;
  if (encounter && (prior?.本遭遇援军 || encounter.本遭遇援军 ||
      encounter.参战单位.some(unit => unit.来源资产实例))) {
    const previousUnit = priorId && prior.参战单位.find(unit => unit.来源资产实例 === priorId);
    const seen = new Set();
    const units = encounter.参战单位.flatMap(unit => {
      if (previousUnit && before.世界与场景.当前区域 === state.世界与场景.当前区域 &&
          unit.名称 === previousUnit.名称 && !seen.has(unit.名称)) {
        seen.add(unit.名称);
        return [{ ...unit,阵营:'友军',来源资产实例:priorId }];
      }
      if (unit.来源资产实例 || /^剑湾护卫老兵 #[12]$/.test(unit.名称)) return [];
      return [unit];
    });
    const { 本遭遇援军: modelId,...rest } = encounter;
    state = { ...state,当前遭遇:{ ...rest,参战单位:units,...(priorId && {本遭遇援军:priorId}) } };
  }
  return state;
}

function act1GrantItem(state,id,gear) {
  const item = gear.find(row => row.id === id);
  if (!item) throw new Error('当前目录里没有这件货品。');
  const inventory = state.主角.关键物品;
  const index = inventory.findIndex(row => row.名称 === item.name);
  const next = index < 0 ? [...inventory,{名称:item.name,数量:1,备注:item.summary}] :
    inventory.map((row,i) => i === index ? { ...row,数量:row.数量+1 } : row);
  return { ...state,主角:{ ...state.主角,关键物品:next } };
}

function applyAct1Asset(state, id, choice, rules, gear, roll) {
  const status = act1AssetStatus(state,rules);
  if (!status || status.id !== id || !status.ready) throw new Error(status?.reason || '当前资产不可用。');
  const {asset,record} = status;
  if (id === 'weave_meter') {
    if (status.fallback && choice === act1WeaveScroll)
      return act1GrantItem(act1UpdateAsset(state,asset,{休整后已用:true}),choice,gear);
    const entry = status.slots?.find(item => choice === item.id + ':' + item.slot);
    if (!entry) throw new Error('请选择实际消耗过一环法术位的在队角色。');
    const next = act1UpdateAsset(state,asset,{休整后已用:true});
    const current = entry.id === 'player' ? next.主角 : entry.actor;
    const actor = { ...current,法术位:{ ...current.法术位,[entry.slot]:{
      ...current.法术位[entry.slot],剩余:current.法术位[entry.slot].剩余+1,
    } } };
    return entry.id === 'player' ? { ...next,主角:actor } :
      { ...next,同伴档案:{ ...next.同伴档案,[entry.id.slice(10)]:actor } };
  }
  if (!act1StoryIds.includes(id) || !status.confirmed) throw new Error('当前场景需要先取得剧情确认。');
  let next;
  if (id === 'zhent_channel') {
    if (!act1StockIds.includes(choice)) throw new Error('请选择目录中的一件可调货品。');
    next = act1GrantItem(act1UpdateAsset(state,asset,{累计:record.累计+1}),choice,gear);
  } else if (id === 'safehouse_ledger') {
    const {region} = status;
    const {title,clue,action} = act1Clues[region];
    next = act1UpdateAsset(state,asset,{已获线索:{...record.已获线索,[region]:{区域:title,情报:clue,行动:action}}});
  } else {
    const instance = 'act1-veteran-' + (record.累计+1);
    next = act1UpdateAsset(state,asset,{累计:record.累计+1});
    const unit = { 名称:'剑湾护卫老兵 #' + (record.累计+1),阵营:'友军',生命值:{当前:18,最大:18,临时:0},
      护甲等级:15,先攻:roll(20)+1,状态与专注:'正常',备注:'长剑配盾顶线或掩护断后，脱战即离开，不占常驻同伴位。',
      来源资产实例:instance };
    next.当前遭遇 = { ...state.当前遭遇,本遭遇援军:instance,参战单位:[...state.当前遭遇.参战单位,unit] };
  }
  const { [act1OpportunityKey]: settled, ...decisions } = next.任务与剧情标记.关键抉择;
  return { ...next,任务与剧情标记:{ ...next.任务与剧情标记,关键抉择:decisions } };
}


const equipmentSlots = ['主手','副手','远程','护甲','饰品','饰品2','饰品3'];
const accessorySlots = equipmentSlots.slice(4);
const offhandChoices = new Set(['wp_lute','wp_psionic_focus','wp_arcane_orb_focus','wp_scimitar']);
const occupiedOffhand = new Set([
  'wp_greatsword','wp_greataxe','wp_runeblade','wp_maul','wp_halberd','wp_twin_daggers','wp_warglaives',
  'wp_shortsword_pair','wp_frost_handaxe','wp_everburn_blade',
]);

const narrativeSlot = Object.freeze({
  单手武器:'主手', 双手武器:'主手', 远程武器:'远程', 护甲:'护甲', 盾牌:'副手', 饰品:'饰品',
});

function inventoryEquipment(gear, row) {
  if (!row) return undefined;
  const known = catalogItem(gear,row.名称);
  if (known) return known;
  if (!Object.hasOwn(narrativeSlot,row.装备类型)) return undefined;
  return { name:row.名称,slot:narrativeSlot[row.装备类型],tags:[],narrativeGear:true,type:row.装备类型 };
}

function sameEquipmentStack(a,b) {
  return a.名称 === b.名称 && a.备注 === b.备注 && a.装备类型 === b.装备类型 &&
    a.剩余次数 === b.剩余次数;
}

function actorHasStoryProtection(worn,gear) {
  for(const slot of ["护甲","近战副手","远程副手"]){
    const row=gear13Row({穿戴:worn},slot); if(!row)continue;
    const d=gear13Definition(row), id=gear13StockId(row), item=inventoryEquipment(gear,row);
    if(slot==="护甲" && !armorTypes[id] && !gear13Int(d.armorBase,1,25) && item?.narrativeGear)return true;
    if(slot!=="护甲" && (row.装备类型==="盾牌"||item?.type==="盾牌") && !shieldIds.has(id) && !gear13Int(d.shieldAC,1,10))return true;
  }
  return false;
}
function equipmentSlot(item) {
  if (item.narrativeGear) return item.slot;
  if (item.slot === '盾牌') return '副手';
  if (item.slot.includes('护甲')) return '护甲';
  if (item.slot === '饰品') return '饰品';
  return item.tags.some(tag => /远程|火器/.test(tag)) ? '远程' : '主手';
}

const everburnGear = { id:'wp_everburn_blade',name:'永燃之刃',slot:'武器',tags:[] };

function catalogItem(gear, name) {
  return gear.find(item => item.name === name) ?? (name === everburnGear.name ? everburnGear : undefined);
}

function equipmentAllowedSlots(item) {
  const slot = equipmentSlot(item);
  return slot === '饰品' ? accessorySlots : offhandChoices.has(item.id) ? [slot,'副手'] : [slot];
}

function offhandOccupied(actor,gear) {
  const item = inventoryEquipment(gear,actor.主手);
  return item?.type === '双手武器' || occupiedOffhand.has(item?.id);
}

function equipmentAc(actor, gear, worn) {
  const view={...actor,穿戴:worn};
  const rows=gear13Rows(view);
  const dex=gearAbility(view,'敏捷')??10, dexMod=combatAbilityModifier(dex);
  const score=Object.fromEntries(gear13Abilities.map(key=>[key,gearAbility(view,key)]));
  const shield=rows.find(([,r])=>shieldIds.has(gear13StockId(r)) || gear13Int(gear13Definition(r).shieldAC,1,10));
  const baseIds=shield&&shieldIds.has(gear13StockId(shield[1]))?[gear13StockId(shield[1])]:shield?['ar_shield']:[];
  const armor=gear13Row(view,'护甲'), def=gear13Definition(armor), armorId=gear13StockId(armor);
  const className=Object.keys(actor.职业等级??{})[0];
  if(armorId&&armorTypes[armorId])baseIds.push(armorId);
  let standard=openingArmorClass(className,score,baseIds,actor.种族);
  const bravado=actor.职业等级?.地狱骑士?.等级>=2&&(actor.已掌握法术与特性??[]).some(name=>
    /^(?:战斗风格：|战斗精通：)?傲慢(?:（战斗精通）|（Bravado）| \(Bravado\))?$/u.test(name));
  if(!armor&&bravado)standard=Math.max(standard,10+dexMod+combatAbilityModifier(score.魅力)+(shield?2:0)+(racialAcRules(actor.种族).bonus??0));
  // A typed armor defines one base, never stacks with natural or class unarmored defense.
  if(armor&&gear13Int(def.armorBase,1,25)) {
    const cap = def.armorType==='重甲'?0:Number.isInteger(def.dexCap)?Math.max(0,Math.min(10,def.dexCap)):def.armorType==='中甲'?2:10;
    standard=def.armorBase+(def.armorType==='重甲'?0:Math.min(cap,dexMod))+(shield?2:0)+(racialAcRules(actor.种族).bonus??0);
  }
  if(shield)standard+=(gear13Int(gear13Definition(shield[1]).shieldAC,1,10)||2)-2;
  const ward=new Set(rows.filter(([,r])=>bg3GearAttuned(view,r)).map(([,r])=>gear13StockId(r)).filter(id=>acBonusIds.has(id)));
  const armorExtra=armor&&bg3GearAttuned(view,armor)?gear13Int(def.enhancement,1,3):0;
  const shieldExtra=shield&&bg3GearAttuned(view,shield[1])?gear13Int(gear13Definition(shield[1]).enhancement,1,3):0;
  return Math.max(1,Math.min(35,Math.max(standard+ward.size+armorExtra+shieldExtra+gear13Dynamic(view).ac,Number(bg3RcHas(actor,"守望格挡下限")?.说明)||0)));
}


function gear13ProjectActor(raw,gear,owner,occupiedIds) {
  // A legacy save with no explicit wear keeps the state's old inference rules.
  // This is a view only; no previous floor is rewritten during import/render.
  const seed=raw.穿戴 ? raw : {...raw,...legacyOpeningEquipment(raw.关键物品??[],Array.isArray(gear)?gear:gear?.adventureEquipment??gear?.weaponsAndArmor??[])};
  const charged=typeof gear13CarryLegacyCharges==='function'?gear13CarryLegacyCharges(seed):seed;
  const next=gear13Core.normalizeActor(charged,{owner,catalog:gear,occupiedIds});
  if (owner) return next;
  // Generic visual/use projections don't know the actor key. Keep original IDs
  // and defer granting new durable IDs to authorized operations.
  const known=new Set([...(raw.关键物品??[]),...Object.values(raw.穿戴??{})].map(r=>r?.实例ID).filter(Boolean));
  const hide=(row)=> {
    if(!row?.实例ID||known.has(row.实例ID)) return row;
    const {实例ID:_ephemeral,...item}=row;
    return item;
  };
  return {...next,穿戴:Object.fromEntries(Object.entries(next.穿戴??{}).map(([slot,row])=>[slot,hide(row)])),
    关键物品:(next.关键物品??[]).map(hide)};
}
function openingEquipment(inventory,gear,selectedIds,actor,owner) {
  if (!selectedIds) return legacyOpeningEquipment(inventory,gear,selectedIds,actor);
  const isCustom=row=>row?.装备定义&&!row.目录ID;
  const original=legacyOpeningEquipment(inventory.filter(row=>!isCustom(row)),gear,selectedIds,actor);
  original.关键物品.push(...inventory.filter(isCustom));
  let actors={ [owner??'主角']:gear13ProjectActor(original,gear,owner??'主角') };
  const key=owner??'主角';
  for(const id of selectedIds) {
    const current=actors[key];
    const already=Object.values(current.穿戴).some(item=>gear13Core.resolveItem(item,gear)?.id===id);
    if(already) continue;
    const row=current.关键物品.find(item=>gear13Core.resolveItem(item,gear)?.id===id);
    if(!row?.实例ID) continue;
    for(const slot of gear13Core.allowedSlots(row,gear)) {
      if(current.穿戴[slot]) continue;
      try {actors=gear13Core.transactEquipment(actors,{op:'equip',owner:key,slot,instanceId:row.实例ID},{catalog:gear});break;}
      catch { /* e.g. alternate offhand currently occupies both hands */ }
    }
  }
  const next=owner?actors[key]:gear13ProjectActor(actors[key],gear,undefined);
  if(owner)return {穿戴:next.穿戴,关键物品:next.关键物品};
  const inputIds=new Set(inventory.map(row=>row?.实例ID).filter(Boolean));
  const defer=row=>{
     if(!row?.实例ID||inputIds.has(row.实例ID))return row;
     const {实例ID:_ephemeral,...item}=row;
     return item;
  };
  return {穿戴:Object.fromEntries(Object.entries(next.穿戴).map(([slot,row])=>[slot,defer(row)])),关键物品:next.关键物品.map(defer)};
}
function equipmentView(actor,gear) {
  const view=gear13ProjectActor(actor,gear);
  const wear=view.穿戴??{};
  const legacyCheck=legacyEquipmentView(actor,gear).护甲待确认;
  return {穿戴:wear,关键物品:view.关键物品??[],启用武器组:view.启用武器组,
    护甲待确认:Boolean(legacyCheck||actor.护甲待确认)};
}
function legacyOpeningEquipment(inventory, gear, selectedIds, actor) {
  const worn = {};
  const indexBySlot = new Map();
  const selectedOrder = selectedIds ? [...inventory.keys()].sort((a,b) => {
    const [first,second] = [a,b].map(i => catalogItem(gear,inventory[i].名称)?.id);
    return selectedIds.indexOf(first)-selectedIds.indexOf(second);
  }) : [...inventory.keys()];
  for (const index of selectedOrder) {
    const row = inventory[index];
    const item = catalogItem(gear,row.名称);
    if (!item || (selectedIds && !selectedIds.includes(item.id))) continue;
    const slot = selectedIds ? equipmentAllowedSlots(item).find(key => !indexBySlot.has(key)) ?? equipmentSlot(item) : equipmentSlot(item);
    if (indexBySlot.has(slot)) {
      if (!selectedIds) indexBySlot.set(slot,null);
      else if (slot === '护甲' && actor && equipmentAc(actor,gear,{护甲:row}) >
          equipmentAc(actor,gear,{护甲:inventory[indexBySlot.get(slot)]})) indexBySlot.set(slot,index);
      continue;
    }
    indexBySlot.set(slot,index);
  }
  if (occupiedOffhand.has(catalogItem(gear,inventory[indexBySlot.get('主手')]?.名称)?.id))
    indexBySlot.delete('副手');
  const bag = [...inventory];
  for (const [slot,index] of indexBySlot) {
    if (index === null) continue;
    const row = bag[index];
    worn[slot] = { ...row,数量:1 };
    bag[index] = { ...row,数量:row.数量-1 };
  }
  return { 穿戴:worn,关键物品:bag.filter(row => row.数量 > 0) };
}

function legacyEquipmentView(actor, gear) {
  if (actor.穿戴) return { 穿戴:actor.穿戴,关键物品:actor.关键物品 ?? [],
    护甲待确认:actorHasStoryProtection(actor.穿戴,gear) ||
      Boolean(actor.护甲待确认 && equipmentAc(actor,gear,actor.穿戴) !== actor.护甲等级) };
  const projected = legacyOpeningEquipment(actor.关键物品 ?? [],gear);
  return { ...projected,护甲待确认:equipmentAc(actor,gear,projected.穿戴) !== actor.护甲等级 };
}

function changeEquipment(actor, gear, slot, selected) {
  const view = equipmentView(actor,gear);
  const worn = { ...view.穿戴 };
  const existing = worn[slot];
  if (!equipmentSlots.includes(slot)) throw new Error('请选择穿戴位置。');
  const index = selected ? view.关键物品.findIndex(row => row.数量 > 0 && sameEquipmentStack(row,selected)) : -1;
  const next = index >= 0 ? view.关键物品[index] : null;
  const item = inventoryEquipment(gear,next);
  if (selected && (!item || !equipmentAllowedSlots(item).includes(slot))) throw new Error('背包里没有这件适用的装备。');
  if (!selected && !existing) throw new Error('这里没有穿戴物品。');
  delete worn[slot];
  if (next) worn[slot] = { ...next,数量:1 };
  const blockedOffhand = offhandOccupied(worn,gear);
  if (slot === '副手' && blockedOffhand) throw new Error('先卸下占用双手的主手装备。');
  const offhand = blockedOffhand ? worn.副手 : null;
  if (offhand) delete worn.副手;
  const oldAc = equipmentAc(actor,gear,view.穿戴);
  const newAc = equipmentAc(actor,gear,worn);
  if ((view.护甲待确认 || actorHasStoryProtection(worn,gear) || oldAc === null || newAc === null) && oldAc !== newAc)
    throw new Error('现有护甲等级的来源不明，请先请 DM 确认旧防护与装备。');
  const bag = view.关键物品.map((row,i) => i === index ? { ...row,数量:row.数量-1 } : row).filter(row => row.数量 > 0);
  for (const returned of [existing,offhand].filter(Boolean)) {
    const i = returned.剩余次数 === undefined ? bag.findIndex(row => sameEquipmentStack(row,returned)) : -1;
    if (i < 0) bag.push(returned);
    else bag[i] = { ...bag[i],数量:bag[i].数量+1 };
  }
  return { ...actor,穿戴:worn,关键物品:bag,护甲待确认:actor.穿戴
      ? Boolean(actor.护甲待确认 && oldAc !== actor.护甲等级) : view.护甲待确认,
    护甲等级:Math.min(35,Math.max(1,actor.护甲等级 + (newAc ?? 0) - (oldAc ?? 0))) };
}

function openingWornAc(actor,gear) { return equipmentAc(actor,gear,actor.穿戴); }

function temporaryGearArmor(actor) {
  return (statusPresent(actor,'加速') ? 2 : 0) + (statusPresent(actor,'护盾术') ? 5 : 0) + (statusPresent(actor,'信仰之盾') ? 2 : 0) + (statusPresent(actor,'魔兽·恶魔变形·复仇')?2:0);
}

function equipmentArmorBreakdown(actor,gear) {
  if (!actor.穿戴 || equipmentView(actor,gear).护甲待确认) return null;
  const worn = actor.穿戴;
  const total = equipmentAc(actor,gear,worn);
  const base = equipmentAc(actor,gear,worn.护甲 ? { 护甲:worn.护甲 } : {});
  if (total === null || base === null || total !== actor.护甲等级) return null;
  const temporary = temporaryGearArmor(actor);
  return { base,equipment:total-base,temporary,effective:total+temporary };
}

function equipmentAfterLevelUp(before,after,gear) {
  after=gearReconcileVitals(before,after,Object.hasOwn(after,'生命状态')?'生命状态':'状态');
  if (!before.穿戴 || equipmentView(before,gear).护甲待确认) return after;
  const oldAc = equipmentAc(before,gear,before.穿戴);
  const newAc = equipmentAc(after,gear,before.穿戴);
  if (oldAc === null || newAc === null || oldAc === newAc) return after;
  return { ...after,护甲等级:Math.min(35,Math.max(1,after.护甲等级 + newAc - oldAc)) };
}

// Match only catalog names. A note is descriptive data, never an executable rule.
function carriedItem(stock,name,recipes = []) {
  const item = stock.find(entry => entry.name === name);
  if (item) return item;
  const rule = stockRule(name);
  if (rule) return {name,rule,category:'炼金产物'};
  const recipe = recipes.find(entry => entry.output.名称 === name);
  if (recipe) return {id:recipe.id,name,category:recipe.category,brewedEffect:recipe.effect};
}

function itemBenefit(item,worn) {
  if (item.narrativeGear) return item.type+' · 数值与特殊效果由 DM 裁定';
  const r = item.rule ?? loadoutRules[item.id];
  if (!r) return item.brewedEffect || item.summary || '';
  const parts = [];
  if (r.armor) parts.push(armorLabel(item.id),...item.tags.filter(t=>/需力量|无潜行劣势/.test(t)));
  if (r.dice) {
    parts.push(r.stat+' · '+r.dice+(r.two && !worn?.副手 ? '（双手 '+r.two+'）':'')+' '+r.kind);
    if (r.magic) parts.push('命中与伤害各 +'+r.magic);
    if (r.hit) parts.push('命中 +'+r.hit);
    if (r.extra) parts.push('额外 '+r.extra);
    if (r.pair) parts.push('主副手各 1 次命中检定，副手需附赠动作');
  }
  for (const [key,label] of Object.entries({spell:'法术攻击',save:'所有豁免',concentration:'专注豁免',bowDamage:'弓弩伤害',meleeDamage:'近战伤害'}))
    if (r[key]) parts.push(label+' +'+r[key]);
  if (r.stealth) parts.push('隐匿劣势');
  if (r.stealthAdv) parts.push('隐匿优势');
  if (r.heal) parts.push('恢复 '+r.heal+' 生命（'+(r.heal==='2d4+2'?'4～10':'8～20')+' 点），不超过生命上限');
  if (r.food) parts.push('营地补给 +'+r.food);
  if (r.buff) parts.push(r.turns ? '持续 '+r.turns+' 回合' : r.short ? '至短休':'至长休');
  if (r.uses) parts.push('每组 '+r.uses+' 次，每次扣 1 次');
  if (r.carry) parts.push('随身携带生效，同名不叠加');
  for (const [skill,n] of Object.entries(r.skills ?? {})) parts.push(skill+' +'+n);
  return [...parts,r.traits].filter(Boolean).join(' · ');
}

function itemChannel(item) {
  const r = item.rule ?? loadoutRules[item.id];
  if (r?.carry) return '工具 · 可重复使用';
  if (r?.material) return '营地炼金';
  if (r?.active) return '穿戴后主动使用';
  if (r?.heal || r?.food || r?.revive || r?.stabilize || r?.buff) return '使用时结算';
  if (item.category) return '行动消耗';
  if (r?.dice) return '武器';
  return '穿戴生效';
}

function loadoutLines(actor, catalog, companionName) {
  const worn = equipmentView(actor,catalog.weaponsAndArmor).穿戴;
  actor = {...actor,穿戴:worn};
  const training = gearTrainingText(actor);
  const lines = training ? [training] : [];
  for (const [slot,row] of gear13Rows(actor)) {
    const item = catalogItem(catalog.weaponsAndArmor,row.名称);
    if (!item && !row.装备定义) continue;
    const r = gear13Stock(row);
    const used = r?.active && statusPresent(actor,r.active+'已用');
    lines.push(slot+' · '+row.名称+'：'+(item ? itemBenefit(item,worn) : [row.装备部位,row.装备类型].filter(Boolean).join(" · "))+(used ? '（本次长休前已用）':''));
    const attack = gearAttack(actor,slot,companionName);
    if (attack) lines.push(slot+'攻击合计：'+attack.summary);
  }
  const temporary = temporaryGearArmor(actor);
  if (temporary && actor.护甲等级) lines.push('当前总 AC '+(actor.护甲等级+temporary)+'（含临时 +'+temporary+'）');
  const totals = gearPassiveText(actor);
  if (totals) lines.push('装备与状态合计（勿重复添加）：'+totals);
  const g=effectiveGearStats(actor,catalog.weaponsAndArmor);
  const d=gear13Dynamic(actor);
  for(const [k,v] of Object.entries(d.ability))if(v||d.fixed[k])lines.push(k+"有效值 "+g.ability[k]);
  for(const [k,v] of Object.entries(d.fixed))if(v&&!Object.hasOwn(d.ability,k))lines.push(k+"有效值 "+g.ability[k]);
  if(d.ac)lines.push("装备护甲已计入 AC："+g.ac);
  if(d.initiative)lines.push("有效先攻 "+bonusLabel(g.initiative));
  if(g.movementBonus)lines.push("装备移动力调整 "+bonusLabel(g.movementBonus)+" 米");
  if(g.resistances.length)lines.push("抗性 "+g.resistances.join("、")+"：采用每种类型最终伤害，减半向下取整，勿重复折减；明确记录减免前数值时可附冒险事件 装备承伤（事件、角色、依据=正文明确受伤短句、伤害=减免前整数、伤害类型），不能用实际伤害填原伤");
  if(g.immunities.length)lines.push("免疫 "+g.immunities.join("、")+"：对应类型最终伤害为零；需要程序核对时使用装备承伤事件及明确减免前数值");
  g.active.forEach(a=>lines.push("装备技能 "+a.name+"（"+a.remaining+"/"+a.max+"，"+a.recovery+"恢复）"+(a.mode==="治疗"?"：恢复自身 "+a.amount+" HP":a.description?"："+a.description:"")));
  if(g.manual.length)lines.push("装备 DM 裁定："+g.manual.join("；"));
  return lines;
}

function openingLoadoutLines(actor,catalog,companionName) {
  const lines = loadoutLines(actor,catalog,companionName);
  for (const row of actor.关键物品 ?? []) {
    const item = catalog.consumablesAndTools?.find(entry => entry.name === row.名称);
    if (item) lines.push('携带 · '+row.名称+' ×'+row.数量+'：'+itemBenefit(item));
    else if (catalogItem(catalog.weaponsAndArmor,row.名称)) lines.push('未穿戴 · '+row.名称+'（不生效）');
  }
  return lines;
}

let act1MapPlaces = {};
let act1MapRoutes = {};
let act1MapLayers = {};

function configureAct1Map(copy) {
  act1MapLayers = Object.fromEntries(copy.layers.map(layer => [layer.id,layer]));
  act1MapPlaces = Object.fromEntries(copy.nodes.map(node => [node.id,node]));
  act1MapRoutes = Object.fromEntries(copy.nodes.flatMap(node =>
    node.neighbors.filter(edge => edge.needs === "act2-cross" || edge.needs === "story-third" || act1MapLayers[node.layer].act === act1MapLayers[act1MapPlaces[edge.to].layer].act)
      .map(edge => [node.id+'___'+edge.to,{ ...edge,from:node.id }])));
}

function displayMapLocation(value) {
  if (typeof value !== 'string') return value;
  return value.replace(/\s*(?:（([a-z0-9_]+)）|\(([a-z0-9_]+)\))\s*$/u,
    (suffix,full,ascii) => Object.hasOwn(act1MapPlaces,full ?? ascii) ? '' : suffix);
}

function act1PlaceId(scene) {
  if (!scene) return;
  const nodes = Object.values(act1MapPlaces).filter(node => act1MapLayers[node.layer].act === scene.章节);
  const match = name => nodes.find(node => node.aliases.includes(displayMapLocation(name)?.trim()));
  return (match(scene.当前地点) ?? match(scene.当前区域))?.id;
}

function campaignMap(state) {
  const scene = state.世界与场景;
  const current = act1PlaceId(scene);
  const stored = state.旅途地图 ?? { 地点:{},路线:{} };
  const previousName = current && stored.地点[current]?.名称;
  return { current,地点:current ? { ...stored.地点,[current]:{ 状态:'到访',
    名称:displayMapLocation(previousName || scene.当前地点) } } : stored.地点,路线:stored.路线 };
}

const act2Stages = ['陵墓已通','冥界已入','冥界已定','已回试炼','屋顶已破','已入殖民地','使徒已败','已获耐色石','已返月出','已抵官道','第三幕已接续'];
function a2StageIndex(c) { return act2Stages.indexOf(c['第二幕·主线阶段']); }
function act2StoryRoute(route) {return typeof route?.needs === 'string' && route.needs.startsWith('story-');}
function act2RouteAvailable(state,route) {
  const c=state.任务与剧情标记?.关键抉择 ?? {};
  const stage=a2StageIndex(c);
  const atLeast=name=>stage>=act2Stages.indexOf(name);
  const hasDeep=["月亮提灯","精魂祝福"].includes(c["第二幕·深影防护"]);
  if(route.needs==="act2-cross" || act2StoryRoute(route)) return false;
  if(route.needs==="deep") return hasDeep;
  if(route.needs==="tower") return c["第二幕·月出行踪"]==="塔内" &&
    (route.to!=='a2_dungeon' || !atLeast('冥界已入'));
  if(route.needs==="boat") return stage<1;
  if(route.needs==="shore") return c["第二幕·旅店屏障"]==="有效" || hasDeep || c["第二幕·浅影照明"]==="有效" || c["第二幕·浅影祝福"]==="有效";
  if(route.needs==="trial") return atLeast('陵墓已通') && !atLeast('冥界已入') || atLeast('已回试炼');
  if(route.needs==="trial-return") return stage<1 || atLeast('已回试炼');
  if(route.needs==="assault") return stage>=3 && !atLeast('已入殖民地');
  if(route.needs==="roof-return") return stage>=3 && stage<=4;
  if(route.needs==="post-return") return atLeast('已抵官道');
  return true;
}
function mapTravelChoices(state) {
  if (state.世界与场景?.章节==='第三幕' && state.任务与剧情标记?.关键抉择?.["第三幕·终局：不可逆启程"]==='已确认') return [];
  const map = campaignMap(state);
  return Object.entries(act1MapRoutes).flatMap(([id,route]) => {
    if (route.from !== map.current || !map.地点[route.to]) return [];
    const availability = !act2RouteAvailable(state,route) ? "封锁" : map.路线[id] ?? "未确认";
    return [{ ...route,id,availability,ready:availability === '可通行' && !state.当前遭遇?.战斗中 }];
  });
}

const disclosureAliases = node => node.aliases.filter(alias => !['幽暗地域','溪畔','风车','收费站','控制室','主舱'].includes(alias));

function disclosedPlaceName(node,reply) {
  const longer = Object.values(act1MapPlaces).filter(other=>other.id !== node.id)
    .flatMap(disclosureAliases).filter(alias=>reply.includes(alias));
  return disclosureAliases(node).filter(alias=>{
    let remaining = reply;
    for (const other of longer) if (other !== alias && other.includes(alias)) remaining = remaining.replaceAll(other,' ');
    return remaining.includes(alias);
  }).sort((a,b) => b.length-a.length)[0];
}

const mapArrival = /抵达|抵至|到达|到了|来到|走到|登上|踏上|踏入|进入|站在|站上|脚下就是/u;
const mapPassage = /可通行|畅通|放行|走得通|能(?:够)?(?:走|通|穿过|过去)|可以(?:沿|走|通|过去|穿过)|(?:阶梯|小路|通道|栈桥|廊道|走廊|坡道|道路|石径).*通(?:向|往)|穿过|越过/u;
const mapBlocked = /封[锁死闭住]|堵[住死塞]|挡住|阻断|坍塌|坍方|无路可走|过不去|不可通行|不能(?:通过|过去|走)|不让(?:过去|通行)|无法(?:通过|前进|抵达|登上|进入)|未能(?:通过|抵达|走完|进入)|(?:路|前方|前路)有阻/u;
const mapAnticipated = /尚未|还没|仍未|未到|未抵|差点|试(?:图|着)|准备|打算|计划|若|只要|也许|听说|可能|远远|遥望|本可|就能|即将|快要|将要|想要|(?:没有|无法|不能|不会)(?:抵达|到达|走到|登上|踏上|进入|通过)/u;
const mapMovement = /走|前往|上路|前进|出发|踏|穿|跨|登|爬|进|向|跟上|抵达|移动|攀|探索/u;
const mapClauses = text => text.split(/[。！？!?；;\n]+/u).map(line=>line.trim()).filter(Boolean);
const plainMapEvidence = text => text.normalize('NFKC').replace(/[\p{P}\p{Z}\s]/gu,'');

function matchesMapEvidence(line,evidence) {
  const body = plainMapEvidence(line);
  const excerpt = plainMapEvidence(evidence);
  if (excerpt.length < 4) return false;
  if (body.includes(excerpt)) return true;
  // Minor omissions may skip a pronoun or connective, within one short span.
  for (let start=body.indexOf(excerpt[0]);start>=0;start=body.indexOf(excerpt[0],start+1)) {
    let cursor = start+1, matched = 1;
    for (;matched<excerpt.length;matched++) {
      const next = body.indexOf(excerpt[matched],cursor);
      if (next < 0 || next-cursor > 3 || next-start >= excerpt.length+5) break;
      cursor = next+1;
    }
    if (matched === excerpt.length) return true;
  }
  return false;
}

function mapArrivalEvidence(node,reply,evidence,message) {
  if (!mapMovement.test(message ?? '') || /(?:不|别|不要|先不)(?:上路|前往|前进|出发|走|进|踏上)|(?:原地|留在).*(?:等待|不动)/u.test(message)) return false;
  const clauses = mapClauses(reply);
  if (clauses.some(line=>mapBlocked.test(line))) return false;
  return clauses.some(line=>disclosedPlaceName(node,line) && mapArrival.test(line) &&
    !mapAnticipated.test(line) && (!evidence || matchesMapEvidence(line,evidence)));
}

function applyMapEvent(state,event,reply,before = state,requested) {
  const map = campaignMap(state);
  if (event.类型 === '地点已知') {
    const node = Object.hasOwn(act1MapPlaces,event.地点) && act1MapPlaces[event.地点];
    if (!node || act1MapLayers[node.layer].act !== state.世界与场景.章节 || map.地点[event.地点]) return state;
    const name = disclosedPlaceName(node,reply);
    if (!name) return state;
    map.地点 = { ...map.地点,[event.地点]:{ 状态:'已知',名称:name } };
  } else {
    const route = Object.hasOwn(act1MapRoutes,event.路线) && act1MapRoutes[event.路线];
    if (!route || !map.地点[route.from] || !map.地点[route.to] || route.needs === "act2-cross" || act2StoryRoute(route) ||
        act1MapLayers[act1MapPlaces[route.from].layer].act !== state.世界与场景.章节 ||
        event.通行 === "可通行" && !act2RouteAvailable(state,route)) return state;
    const origin = campaignMap(before).current;
    const from = act1MapPlaces[route.from], to = act1MapPlaces[route.to];
    const clauses = mapClauses(reply);
    const namesRoute = line => {
      const destination = disclosedPlaceName(to,line);
      if (!destination) return false;
      if (route.from === origin) return true;
      const source = disclosedPlaceName(from,line);
      return source && line.indexOf(source) < line.lastIndexOf(destination) && /从|由|自|通往|通向/u.test(line);
    };
    const namedOrCurrent = line => namesRoute(line) || requested === event.路线 ||
      (route.from === origin && mapTravelChoices(state).length === 1);
    const blocked = clauses.some(line=>mapBlocked.test(line) && namedOrCurrent(line));
    const proven = clauses.some(line=>matchesMapEvidence(line,event.依据) &&
      (event.通行 === '可通行' ? namesRoute(line) && mapPassage.test(line) && !mapAnticipated.test(line) && !blocked :
        namedOrCurrent(line) && (event.通行 === '封锁' ? mapBlocked.test(line) : /未确认|不清楚|看不清|尚未探明/u.test(line))));
    if (!proven) return state;
    map.路线 = { ...map.路线,[event.路线]:event.通行 };
  }
  return { ...state,旅途地图:{ 地点:map.地点,路线:map.路线 } };
}

function mapProtocol() {
  const places = Object.values(act1MapPlaces).map(node => node.id+'='+node.name+'（'+node.worldbookId+'）').join('、');
  return places + '\n路线 ID 使用 起点ID___终点ID，限以下方向：' + Object.keys(act1MapRoutes).join('、');
}


const tadpolePowers = {
  favourable:{ name:'幸运的彼界', type:'检定' },
  tunnel:{ name:'强制隧道', type:'剧情' },
};
const effectEnds = ['DM确认','短休','长休','遭遇结束','第几回合'];
const incapacitatedConditions = new Set(['失能','麻痹','昏迷','震慑','石化','昏睡']);

function activePartyActor(state,id) {
  if (id === '主角') return state.主角;
  const actor = Object.hasOwn(state.同伴档案 ?? {},id) && state.同伴档案[id];
  return actor?.位置 === '在队' ? actor : null;
}

function replacePartyActor(state,id,actor) {
  return id === '主角' ? { ...state,主角:actor } : { ...state,同伴档案:{ ...state.同伴档案,[id]:actor } };
}

function partyInspiration(state) {
  return state.队伍激励 ?? { 点数:0, 已领:{} };
}

function spendInspiration(state,lockId) {
  const pool = partyInspiration(state);
  if (!pool.点数 || pool.上次使用 === lockId) throw new Error('本次检定已用过激励，或队伍激励不足。');
  return { ...state,队伍激励:{ ...pool,点数:pool.点数-1,上次使用:lockId } };
}

function tadpoleProgress(state) {
  const progress = state.主角.灵吸怪蝌蚪;
  const powers = progress.异能 ?? {};
  const gained = progress.样本 ?? {};
  const spent = Object.keys(powers).length;
  const available = Object.keys(gained).length - spent;
  return { ...progress, 异能:powers,样本:gained,已消耗:spent,可用:Math.max(0,available) };
}

function tadpoleUnlockReason(state,id) {
  const info = tadpoleProgress(state);
  if (!Object.hasOwn(tadpolePowers,id)) return '这个异能尚未开放。';
  if (state.世界与场景.章节 !== '第一幕' || !info.梦访指引) return '等梦境访客说明如何利用寄生虫。';
  if (state.当前遭遇?.战斗中) return '先离开战斗。';
  if (info.态度倾向 === '抗拒') return '主角当前选择抗拒寄生虫。';
  if (info.异能[id]) return '已经解锁。';
  if (!info.可用) return '还没有可吸收的样本。';
  return '';
}

function unlockTadpole(state,id) {
  const reason = tadpoleUnlockReason(state,id);
  if (reason) throw new Error(reason);
  const old = state.主角.灵吸怪蝌蚪;
  return replacePartyActor(state,'主角',{ ...state.主角,灵吸怪蝌蚪:{ ...old,已吸收数:old.已吸收数+1,
    异能:{...old.异能,[id]:tadpolePowers[id].type==='检定' ? { 已用目标:[] } : { 休后已用:false } } } });
}

function favourableTargetKey(value) {
  return value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
}

function favourableBonus(state,targetName) {
  const actor = state.主角;
  const progress = actor.灵吸怪蝌蚪;
  const power = progress?.异能?.favourable;
  const target = favourableTargetKey(targetName);
  if (!power || progress.态度倾向 === '抗拒' || !target || power.已用目标.some(name => favourableTargetKey(name) === target)) return 0;
  return growthProficiency(actor.等级);
}

function useFavourableBeginning(state,targetName) {
  const actor = state.主角;
  const progress = actor.灵吸怪蝌蚪;
  const power = progress.异能?.favourable;
  const target = favourableTargetKey(targetName);
  const bonus = favourableBonus(state,target);
  if (!bonus)
    throw new Error('幸运的彼界只对尚未使用过的检定目标生效。');
  return { target,bonus,
    state:replacePartyActor(state,'主角',{ ...actor,灵吸怪蝌蚪:{ ...progress,异能:{ ...progress.异能,
      favourable:{ 已用目标:[...power.已用目标,target] },
    } } }) };
}

function resetActorEffects(actor, long) {
  if (!actor.状况 && !actor.专注 && !(actor.灵吸怪蝌蚪?.异能?.tunnel?.休后已用)) return actor;
  const next = { ...actor,状况:(actor.状况 ?? []).filter(item => item.结束 !== '短休' && !(long && ['长休','遭遇结束','第几回合'].includes(item.结束))),
    专注:long || ['短休','遭遇结束','第几回合'].includes(actor.专注?.结束) ? null : actor.专注 ?? null };
  const progress = next.灵吸怪蝌蚪;
  if (progress?.异能?.tunnel?.休后已用) next.灵吸怪蝌蚪 = {
    ...progress,异能:{ ...progress.异能,tunnel:{ 休后已用:false } },
  };
  return next;
}

function effectAfterTurn(actor,previous,state,before) {
  const afterFight = state.当前遭遇;
  const priorFight = before.当前遭遇;
  const long = state.世界与场景.经过天数 > before.世界与场景.经过天数 &&
    state.世界与场景.短休剩余 === 2 && state.世界与场景.时间段 === '清晨';
  const short = state.世界与场景.短休剩余 < before.世界与场景.短休剩余;
  if (long) return resetActorTraitCharges(resetActorEffects(actor,true));
  if (short) {
    const rested = resetActorEffects(actor,false);
    return rested.状况?.some(item=>item.名称==='锋锐整备') ?
      {...rested,状况:rested.状况.filter(item=>item.名称!=='锋锐整备')} : rested;
  }
  if (!actor.状况 && !actor.专注) return actor;
  const expired = item => (item.名称==='伤势稳定' && actor.生命值?.当前>0) || (item.结束 === '遭遇结束' && priorFight?.战斗中 && !afterFight?.战斗中) ||
    (item.结束 === '第几回合' && (!afterFight?.战斗中 || afterFight.回合数 >= item.回合));
  const effects = (actor.状况 ?? []).filter(item => !expired(item));
  if (afterFight?.战斗中 && actor.状况?.some(item => item.名称 === '加速' && item.来源 === '速度药水' &&
      item.回合 === afterFight.回合数 && expired(item))) {
    effects.push({名称:'昏睡',来源:'速度药水',结束:'第几回合',回合:afterFight.回合数+1,说明:'药效结束，无法行动 1 回合'});
  }
  let concentration = actor.专注;
  if (concentration && (expired(concentration) || actor.生命值?.当前 === 0 || effects.some(item => incapacitatedConditions.has(item.名称)))) concentration = null;
  // An HP delta gives a lower bound. Explicit damage reports handle concurrent healing, temporary HP and multiple blows.
  if (concentration && previous?.专注?.名称 === concentration.名称 && previous.生命值 && actor.生命值) {
    const damaged = Math.max(0,previous.生命值.当前-actor.生命值.当前) +
      Math.max(0,(previous.生命值.临时 ?? 0)-(actor.生命值.临时 ?? 0));
    if (damaged) concentration = { ...concentration,待豁免DC:Math.max(concentration.待豁免DC ?? 0,10,Math.floor(damaged/2)) };
  }
  return { ...actor,状况:effects,专注:concentration ?? null };
}

function applyActorEvent(state,event,before,message,reply) {
  const actor = activePartyActor(state,event.角色);
  if (!actor) return state;
  const old = actor.状况 ?? [];
  if (['微储已用','解毒已用','止血已用','锋锐整备'].includes(event.名称)) return state;
  let next;
  switch (event.类型) {
    case '添加状态': {
      if (event.名称==='受惊' && hasActorTrait(state.主角,'trait_night_owl') &&
          /夜袭|营地遇袭|守夜遇袭|睡梦中.*突袭/.test(event.来源+' '+reply)) return state;
      if (event.名称==='中毒' && hasActorTrait(actor,'trait_iron_stomach') &&
          /劣质|变质|饮酒过量|劣酒/.test(event.来源) && !/下毒|投毒|毒药/.test(event.来源)) return state;
      if (event.结束 === '第几回合' && (!state.当前遭遇?.战斗中 || !event.回合 || event.回合 <= state.当前遭遇.回合数)) return state;
      const {类型,角色,...status} = event;
      next = { ...actor,状况:[...old.filter(item => item.名称 !== event.名称),status] };
      if (incapacitatedConditions.has(status.名称)) next.专注 = null;
      break;
    }
    case '结束状态':
      next = { ...actor,状况:old.filter(item => item.名称 !== event.名称) };
      break;
    case '开始专注': {
      if (actor.生命值?.当前 === 0 || old.some(item => incapacitatedConditions.has(item.名称))) return state;
      if (event.结束 === '第几回合' && (!state.当前遭遇?.战斗中 || !event.回合 || event.回合 <= state.当前遭遇.回合数)) return state;
      const {类型,角色,...focus} = event;
      next = { ...actor,专注:focus };
      break;
    }
    case '结束专注':
      if (!actor.专注 || actor.专注.名称 !== event.名称) return state;
      next = { ...actor,专注:null };
      break;
    case '专注受伤':
      if (!actor.专注 || actor.专注.名称 !== event.名称) return state;
      next = { ...actor,专注:{ ...actor.专注,待豁免DC:Math.max(10,Math.floor(event.伤害/2)) } };
      break;
    case '专注裁定':
      if (!actor.专注 || actor.专注.名称 !== event.名称 || actor.专注.待豁免DC !== event.DC) return state;
      const {待豁免DC,...maintained} = actor.专注;
      next = { ...actor,专注:event.成功 ? maintained : null };
      break;
    case '获得激励': {
      if (/^trait_(story|flaw)_/.test(event.事件)) return resolveTraitStoryReward(state,actor,event,before,reply);
      if (event.事件.startsWith('trait_')) return state;
      if (!actor.背景与特长?.includes(event.背景) && !originInspirationBackground(actor,event.角色,event.背景)) return state;
      const pool = partyInspiration(state);
      if (Object.hasOwn(pool.已领,event.事件) || Object.values(pool.已领).includes(event.行动) || !reply.includes(event.行动)) return state;
      return { ...state,队伍激励:{ ...pool,点数:Math.min(4,pool.点数+1),已领:{ ...pool.已领,[event.事件]:event.行动 } } };
    }
    case '强制隧道': {
      if (event.角色 !== '主角' || !/^【蝌蚪异能：强制隧道】/.test(message ?? '')) return state;
      const progress = before?.主角.灵吸怪蝌蚪;
      if (!progress?.异能?.tunnel || progress.异能.tunnel.休后已用 || progress.态度倾向 === '抗拒') return state;
      next = { ...actor,灵吸怪蝌蚪:{...actor.灵吸怪蝌蚪,异能:{ ...actor.灵吸怪蝌蚪.异能,tunnel:{ 休后已用:true } }} };
      break;
    }
    default: return state;
  }
  return replacePartyActor(state,event.角色,next);
}

const originBackgrounds = { 影心:['侍僧'],阿斯代伦:['骗子'],盖尔:['智者'],莱埃泽尔:['士兵'],威尔:['民间英雄','平民英雄'],卡菈克:['异乡人','化外之民'] };
function originInspirationBackground(actor,id,background) {
  const origin = actor.原作起源ID ?? (actor.来源 === '起源同伴' ? id : '');
  return Boolean(Object.hasOwn(originBackgrounds,origin) && originBackgrounds[origin].includes(background));
}

function reconcilePartyAdventure(state,before,message,reply = '',firstOpening = false) {
  const { 冒险事件:events = [],...rest } = state;
  state = rest;
  const location = displayMapLocation(state.世界与场景.当前地点);
  if (location !== state.世界与场景.当前地点)
    state = {...state,世界与场景:{...state.世界与场景,当前地点:location}};
  if (before) {
    if (state.世界与场景.经过天数>before.世界与场景.经过天数 && state.世界与场景.短休剩余===2 && state.世界与场景.时间段==='清晨')
      state = resetTraitRewardAfterLongRest(state);
    for (const [id,actor] of [['主角',state.主角],...Object.entries(state.同伴档案).filter(([id,person]) =>
      person.位置 === '在队' || (before.当前遭遇?.战斗中 && !state.当前遭遇?.战斗中 && before.同伴档案[id]?.位置 === '在队'))])
      state = replacePartyActor(state,id,effectAfterTurn(actor,activePartyActor(before,id),state,before));
  }
  const map = campaignMap(state);
  const prior = before && campaignMap(before);
  const requested = /^【上路：([a-z0-9_]+)】/.exec(message ?? '')?.[1];
  if (map.current || state.旅途地图 || prior?.current) {
    if (prior?.current && map.current !== prior.current && (requested ||
        (map.current && state.世界与场景.章节 === before.世界与场景.章节 && !firstOpening))) {
      const routeId = prior.current+'___'+map.current;
      const route = mapTravelChoices(requested ? before : {...before,旅途地图:{
        地点:{...prior.地点,[map.current]:map.地点[map.current]},路线:prior.路线,
      }}).find(item => item.id === routeId);
      const arrival = route && !before.当前遭遇?.战斗中 && route.availability !== '封锁' && (requested ?
        route.id === requested && route.ready && events.some(event => event.类型 === '确认抵达' && event.地点 === route.to &&
          mapArrivalEvidence(act1MapPlaces[route.to],reply,event.依据,message)) :
        mapArrivalEvidence(act1MapPlaces[route.to],reply,undefined,message));
      if (!arrival) {
        state = { ...state,世界与场景:{ ...state.世界与场景,章节:before.世界与场景.章节,
          当前地点:displayMapLocation(before.世界与场景.当前地点),当前区域:before.世界与场景.当前区域 } };
      }
    }
    const next = campaignMap(state);
    const traversed = Object.hasOwn(act1MapPlaces,next.current) && prior?.current && prior.current+'___'+next.current;
    const connected = traversed && mapTravelChoices({...before,旅途地图:{
      地点:{ ...prior.地点,[next.current]:next.地点[next.current] },路线:prior.路线,
    }}).find(route => route.id === traversed);
    const opened = connected && mapArrivalEvidence(act1MapPlaces[next.current],reply,undefined,message) && !before.当前遭遇?.战斗中 &&
      connected.availability !== '封锁';
    state = { ...state,旅途地图:{ 地点:{ ...prior?.地点,...next.地点 },路线:next.路线 } };
    if (opened) state.旅途地图.路线 = { ...next.路线,[traversed]:'可通行' };
  }
  for (const event of events) {
    if (event.类型 === '地点已知') {
      state = applyMapEvent(state,event,reply);
    } else if (event.类型 === '路线通行') state = applyMapEvent(state,event,reply,before,requested);
    else if (state.世界与场景.章节 === '第一幕' && ['取得样本','梦访指引'].includes(event.类型)) {
      if (!reply.includes(event.来源)) continue;
      const old = state.主角.灵吸怪蝌蚪;
      if (event.类型 === '取得样本' && (Object.hasOwn(old.样本 ?? {},event.事件) || Object.values(old.样本 ?? {}).includes(event.来源))) continue;
      const next = event.类型 === '梦访指引' ? { ...old,梦访指引:true } : {
        ...old,样本:{ ...old.样本,[event.事件]:event.来源 },
      };
      state = replacePartyActor(state,'主角',{ ...state.主角,灵吸怪蝌蚪:next });
    } else state = applyActorEvent(state,event,before,message,reply);
  }
  return clearLostConcentrationEffects(state);
}

function clearLostConcentrationEffects(state) {
  for (const [id,actor] of [['主角',state.主角],...Object.entries(state.同伴档案 ?? {})]) {
    const effects = actor.状况;
    if (effects?.some(item => item.维持者 && item.专注法术)) {
      const kept = effects.filter(item => !item.维持者 || !item.专注法术 ||
        activePartyActor(state,item.维持者)?.专注?.名称 === item.专注法术);
      if (kept.length !== effects.length) state = replacePartyActor(state,id,{ ...actor,状况:kept });
    }
  }
  return state;
}

function adventureStatePrompt(state,catalog,action = '') {
  const lines = [['主角',state.主角],...Object.entries(state.同伴档案 ?? {}).filter(([,actor]) => actor.位置 === '在队')]
    .map(([name,actor]) => {
      const racial = racialPromptSummary(actor);
      const initiative = hasActorTrait(actor,'trait_battle_scarred') || racialInitiativeBonus(actor) > 0 ? '先攻修正 '+actorInitiativeLabel(actor) : '';
      const equipment = Object.entries(actor.穿戴 ?? {}).filter(([,row]) => !catalog || !catalogItem(catalog.weaponsAndArmor,row.名称)).map(([slot,item]) => slot+' '+item.名称).join('、');
      const rules = catalog ? loadoutLines(actor,catalog,name) : [];
      let remaining = action;
      if (catalog) for (const row of [...(actor.关键物品 ?? [])].sort((a,b)=>b.名称.length-a.名称.length)) {
        if (!remaining.includes(row.名称)) continue;
        remaining = remaining.replaceAll(row.名称,'');
        const item = carriedItem(catalog.consumablesAndTools,row.名称,catalog.alchemyRecipes);
        if (item) rules.push(row.名称+' ×'+row.数量+(row.剩余次数 ? '（当前组剩 '+row.剩余次数+' 次）':'')+'：'+itemBenefit(item));
      }
      const applied = rules.length ? '装备依据（AC 已含，按对应动作结算一次，同名不叠加，按合计修正检定；攻击与技能分开，不重复加值）'+rules.join('；') : '';
      const effects = (actor.状况 ?? []).map(item => [item.名称,item.来源,item.结束,item.回合,item.说明].filter(Boolean).join(' / ')).join('、');
      const focus = actor.专注 && [actor.专注.名称,actor.专注.结束条件,actor.专注.待豁免DC && '待体质豁免 DC '+actor.专注.待豁免DC].filter(Boolean).join(' / ');
      const segments = [racial && '种族天赋 '+racial,initiative,equipment && '穿戴 '+equipment,applied,effects && '状态 '+effects,focus && '专注 '+focus].filter(Boolean);
      return segments.length ? name+'：'+segments.join('；') : '';
    }).filter(Boolean);
  const map = campaignMap(state);
  const marks = Object.entries(map.地点 ?? {}).map(([id,known]) => id+' '+known.状态);
  const routes = mapTravelChoices(state).map(item => item.id+' '+item.availability);
  const pool = partyInspiration(state);
  const tadpole = tadpoleProgress(state);
  if (!lines.length && !marks.length && !pool.点数 && !Object.keys(pool.已领).length &&
      !tadpole.梦访指引 && !Object.keys(tadpole.样本).length) return '';
  return ['[队伍冒险状态]',
    ...lines,'激励 '+pool.点数+'/4'+(Object.keys(pool.已领).length ? '；已领奖事件 '+Object.keys(pool.已领).join('、') : ''),
    '样本可用 '+tadpole.可用+'；当前异能 '+(Object.keys(tadpole.异能).map(id =>
      tadpolePowers[id].name+(id==='tunnel' && tadpole.异能[id].休后已用 ? '（已用）' : '')).join('、') || '无'),
    tadpole.梦访指引 && '梦访指引已发生',
    map.current && '当前位置 '+map.current,
    marks.length && '地图 '+marks.join('、'),
    routes.length && '相邻已知路线 '+routes.join('、'),
  ].filter(Boolean).join('\n');
}


const bladeName = '永燃之刃';
const divineFavorId = 'trait_divine_favor';
const fallenCondition = /^(?:濒死|倒地|死亡|阵亡|死亡豁免|死亡豁免失败|伤势稳定)$/;

function divineFavorRescued(after,before) {
  return before?.主角?.生命值?.当前 > 0 && after?.主角?.生命值?.当前 === 1 &&
    actorTraitCharge(before.主角,divineFavorId)?.剩余 > 0 &&
    actorTraitCharge(after.主角,divineFavorId)?.剩余 === 0;
}

function settleDivineFavor(state,before) {
  const player = state.主角;
  if (!(before.主角.生命值?.当前 > 0) || player.生命值?.当前 !== 0 ||
      !actorTraitCharge(player,divineFavorId)?.剩余) return state;
  const 生命值 = {...player.生命值,当前:1};
  const rescued = {...spendActorTraitCharge(player,divineFavorId),生命值,生命状态:combatHealthStatus(生命值)};
  return {...state,主角:rescued,冒险事件:state.冒险事件?.filter(event =>
    !(event.角色 === '主角' && event.类型 === '添加状态' && fallenCondition.test(event.名称)))};
}

function stripCombatChoices(text) {
  return text.replace(/\x3cbg3_choices\b[^>]*>[\s\S]*?(?:<\/bg3_choices\s*>|$)/gi,'\n');
}

function pickupCount(raw) {
  if (/^\d+$/.test(raw)) return Number(raw);
  const value = raw.replaceAll('两','二').replaceAll('〇','零');
  const match = /^(?:([一二三四五六七八九])千)?(?:零?([一二三四五六七八九])百)?(?:零?([一二三四五六七八九]?)十)?(?:零?([一二三四五六七八九]))?$/.exec(value);
  if (!match) return NaN;
  const digit = token => token ? '零一二三四五六七八九'.indexOf(token) : 0;
  return digit(match[1])*1000 + digit(match[2])*100 +
    (match[3] === '' ? 1 : digit(match[3]))*10 + digit(match[4]);
}

function bladeHeld(actor) {
  return [...(actor.关键物品 ?? []),...Object.values(actor.穿戴 ?? {})].some(item => item.名称 === bladeName);
}

// Evidence is a quote, not a second inventory command. Inspect the surrounding
// clause too: a shortened quote must not turn “没能拿到” into “拿到”.
function pickupProof(event, reply, name, state) {
  const quote = event.依据.trim();
  const start = reply.indexOf(quote);
  const at = quote.indexOf(name);
  if (start < 0 || at < 0 || !name || /[<>\r\n]/.test(name)) return false;
  const clause = reply.slice(0,start+at).split(/[。！？；，,\n]/).at(-1);
  const verb = /拾起|拾取|捡起|捡到|拿到|拿走|取走|取得|获得|得到|收下|接过|买下|购得|买到|换得|领到|搜得|缴获|夺得|入手|带走|收获|领取|购入|收起/;
  if (!verb.test(quote.slice(0,at)) || !verb.test(clause) ||
      /尚未|未能|还未|并未|未曾|未(?=拿|捡|拾|买|得|取|收|获)|没有|没能|没法|无法|并不|不曾|不能|不敢|不想|不愿|并非|拒绝|放弃|来不及|打算|准备|想要|试图|尝试|计划|将会|如果|或许|可以|能否|即将|可能|差点|希望|别再|不要|难以|没(?=拿|捡|拾|买|得|取|收|获)/.test(clause)) return false;
  // Keep the receiver, not the person or container after 从/向. Do not
  // treat a name mentioned by an observer as the subject of a later action.
  const subject = clause.split(verb)[0].trim().replace(/^[\s「『【“《>*]+/,'');
  const subjects = event.角色 === '主角' ? ['你','我','主角',state.主角.姓名] : [event.角色];
  const receiver = subject.replace(/^(?:随后|然后|接着|这时|此时|最终|终于|于是|紧接着|同时|而)\s*/,'');
  if (/看着|看见|看到|目睹|注视|望着|见到|观察|发现|听见|听到|听说|目送|等待|等到|要求|叫来|让(?:其|他|她|商人)/.test(receiver)) return false;
  if (!subjects.some(id=>id && receiver.startsWith(id) &&
      /^(?:\s|又|也|就|才|再|已|经|便|还|终于|随后|成功|顺手|立刻|当即|随手|伸手|俯身|弯腰|小心翼翼地|小心地|直接|缓缓|轻轻|悄悄|亲手|地|了)*(?:(?:从|向|在|自)[^，。；！？\n]{1,48})?$/.test(receiver.slice(id.length)))) return false;
  if (/(?:几|多|数十|上百|两三|三四|四五|五六|六七|七八|八九)[个件枚瓶把张袋本块套根对顶双支罐条颗份只卷面粒盒串副][「『【“《\s]*$/.test(clause)) return false;
  const prefix = clause.match(/([\d零〇一二两三四五六七八九十百千万亿]+)[个件枚瓶把张袋本块套根对顶双支罐条颗份只卷面粒盒串副]?[「『【“《\s]*$/)?.[1];
  const position = start+at;
  const suffix = reply.slice(position+name.length).match(/^[」』】”》 \t]*[×xX*][ \t]*([\d零〇一二两三四五六七八九十百千万亿]+)/)?.[1];
  if (prefix && pickupCount(prefix) !== event.数量) return false;
  if (suffix && pickupCount(suffix) !== event.数量) return false;
  if (!prefix && !suffix && event.数量 !== 1) return false;
  // The same mention can be quoted with or without its subject/punctuation.
  return JSON.stringify([name,position]);
}

function reconcilePickups(state,before,events,reply,log,catalog,restricted) {
  const gear = catalog?.weaponsAndArmor ?? [];
  const seen = new Set();
  const owned = new Set();
  for (const event of events) {
    if (event.类型 !== '取得物品') continue;
    const name = event.物品.trim();
    const old = activePartyActor(before,event.角色);
    let actor = activePartyActor(state,event.角色);
    if (!old || !actor || name === bladeName) continue;
    // A legacy add and the event must not grant two copies. Only disregard
    // increases for this actor/item; keep other changes, including consumption.
    const key = JSON.stringify([event.角色,name]);
    if (!owned.has(key)) {
      owned.add(key);
      const rows = actor.关键物品 ?? [];
      const prior = (old.关键物品 ?? []).filter(row => row.名称 === name);
      const sum = list => list.reduce((n,row)=>n+row.数量,0);
      if (sum(rows.filter(row => row.名称 === name)) > sum(prior)) {
        actor = { ...actor,关键物品:[...rows.filter(row => row.名称 !== name),...prior] };
        state = replacePartyActor(state,event.角色,actor);
      }
    }
    if (Object.hasOwn(log.已结算,event.事件) || restricted.includes(name) ||
        /(?:蝌蚪|寄生虫).*样本|灵吸怪寄生虫|永燃之刃/.test(name)) continue;
    const proof = pickupProof(event,reply,name,state);
    if (!proof || seen.has(proof)) continue;
    const row = { 名称:name,数量:event.数量,备注:event.备注?.trim() ?? '' };
    if (event.装备类型 && !catalogItem(gear,name) && !catalog?.consumablesAndTools?.some(item=>item.name === name))
      row.装备类型 = event.装备类型;
    // Freeze a legacy save's virtual loadout BEFORE the new item is inserted.
    if (!actor.穿戴) actor = { ...actor,...equipmentView(actor,gear) };
    const bag = [...(actor.关键物品 ?? [])];
    const index = bag.findIndex(item=>sameEquipmentStack(item,row));
    if (index === -1) bag.push(row);
    else {
      const total = bag[index].数量+row.数量;
      if (!Number.isSafeInteger(total)) continue;
      bag[index] = { ...bag[index],数量:total };
    }
    state = replacePartyActor(state,event.角色,{ ...actor,关键物品:bag });
    seen.add(proof);
    log.已结算[event.事件] = true;
  }
  return state;
}

function reconcileCombatTurn(state, before, reply = '', bladeNote = '', catalog, restricted = []) {
  if (!before) return state;
  state = settleDivineFavor(state,before);
  state = bg3RcPreserve(state,before);
  reply = stripCombatChoices(reply);
  const events = state.冒险事件 ?? [];
  const prior = before.回合结算;
  const log = { ...prior,已结算:{ ...prior?.已结算 } };
  const evidence = text => text && reply.includes(text);
  const expenses = new Map();
  for (const event of events) {
    if (event.类型 !== '消耗资源' || !evidence(event.依据)) continue;
    if(event.资源类型==='职业资源'&&(bg3RcManaged.has(event.资源)||event.资源==='激斗点')&&bg3RcNames.some(k=>bg3RcLvl(activePartyActor(before,event.角色),k)>0))continue; // RC1 counters are paid in confirmed actor controls.
    const pool = activePartyActor(before,event.角色)?.[event.资源类型]?.[event.资源];
    if (!pool || !activePartyActor(state,event.角色)?.[event.资源类型]?.[event.资源]) continue;
    const key = JSON.stringify([event.角色,event.资源类型,event.资源]);
    const balance = expenses.get(key) ?? pool.剩余;
    expenses.set(key,balance);
    if (Object.hasOwn(log.已结算,event.事件) || event.数量 > balance) continue;
    expenses.set(key,balance-event.数量);
    log.已结算[event.事件] = true;
  }
  // An explicit expense owns this pool for this turn. A legacy absolute patch
  // can coexist in the response without debiting the same expense twice.
  for (const [key,remaining] of expenses) {
    const [id,kind,name] = JSON.parse(key);
    const actor = activePartyActor(state,id);
    state = replacePartyActor(state,id,{ ...actor,[kind]:{
      ...actor[kind],[name]:{ ...actor[kind][name],剩余:remaining },
    } });
  }

  const fromHelm = act1PlaceId(before.世界与场景) === 'pro_helm' ||
    (before.世界与场景.章节 === '序章' && /舵室/.test(before.世界与场景.当前地点));
  const helmExit = fromHelm && state.世界与场景.章节 === '第一幕' &&
    (act1PlaceId(state.世界与场景) === 'a1_beach' || /海滩|浅滩/.test(state.世界与场景.当前地点));
  const closing = events.find(event => event.类型 === '遭遇收尾' && evidence(event.依据) &&
    !Object.hasOwn(log.已结算,event.事件) && (before.当前遭遇?.战斗中 || state.当前遭遇?.战斗中 || fromHelm));
  const closed = closing || helmExit || (before.当前遭遇?.战斗中 && !state.当前遭遇?.战斗中);
  const oldPrologue = before.任务与剧情标记?.关键抉择?.序章螺壳舰经历 ?? '';
  const heldBefore = bladeHeld(before.主角) || Object.values(before.同伴档案 ?? {}).some(bladeHeld) ||
    /(?:^|[，。；、\s])(?:已)?夺得[「“]?永燃之刃/.test(oldPrologue);
  // Keep the inventory location the player chose. Old saves that already have
  // the blade can keep using their recorded item without taking it again.
  for (const [id,actor] of [['主角',state.主角],...Object.entries(state.同伴档案 ?? {})]) {
    const oldActor = id === '主角' ? before.主角 : before.同伴档案?.[id];
    const oldRows = oldActor?.关键物品?.filter(item => item.名称 === bladeName) ?? [];
    const rows = actor.关键物品?.filter(item => item.名称 === bladeName) ?? [];
    if (JSON.stringify(rows) !== JSON.stringify(oldRows)) state = replacePartyActor(state,id,{
      ...actor,关键物品:[...(actor.关键物品 ?? []).filter(item => item.名称 !== bladeName),...oldRows],
    });
  }
  const loot = fromHelm && !heldBefore && !log.永燃之刃 && events.find(event =>
    event.类型 === '取得战利品' && event.物品 === bladeName && !Object.hasOwn(log.已结算,event.事件) &&
    activePartyActor(before,event.角色) && activePartyActor(state,event.角色) &&
    evidence(event.脱手依据) && evidence(event.夺取依据) && event.夺取依据.includes(bladeName) &&
    !/(?:未能|没能|没有|来不及|打算|尚未)\S{0,6}(?:拾|捡|夺|拿|抓)/.test(event.夺取依据));
  if (loot) {
    const actor = activePartyActor(state,loot.角色);
    state = replacePartyActor(state,loot.角色,{ ...actor,关键物品:[...(actor.关键物品 ?? []),
      { 名称:bladeName,数量:1,备注:bladeNote },
    ] });
    log.永燃之刃 = true;
    log.已结算[loot.事件] = true;
  }
  if (closing) {
    log.已结算[closing.事件] = true;
    log.最近遭遇 = { 结果:closing.结果,依据:closing.依据 };
  }
  state = reconcilePickups(state,before,events,reply,log,catalog,restricted);
  if (closed) state = { ...state,当前遭遇:{ 战斗中:false,回合数:0,参战单位:[] } };
  if (helmExit) state = carryBeachState(state,before,Boolean(heldBefore || log.永燃之刃));
  return prior || Object.keys(log.已结算).length ? { ...state,回合结算:log } : state;
}

function combatTurnDelta(after,before) {
  if (!before?.主角) return [];
  const lines = divineFavorRescued(after,before) ? [divineFavorRescueNote] : [];
  const timeLine = state => [sceneDayText(state.世界与场景),sceneClockText(state.世界与场景)].filter(Boolean).join(' · ');
  if (timeLine(after) !== timeLine(before)) lines.push('时间 · '+timeLine(after));
  for (const [name,ally] of Object.entries(after.临时友方 ?? {})) {
    if (ally.状态 !== before.临时友方?.[name]?.状态) lines.push('临时友方 · '+name+' '+ally.状态);
  }
  const amount = value => value > 0 ? '+'+value : String(value);
  const delta = (label,old,value,total) => {
    if (Number.isInteger(old) && Number.isInteger(value) && old !== value)
      lines.push(`${label} ${amount(value-old)}${total === undefined ? '' : `（${value}/${total}）`}`);
  };
  for (const [name,actor] of [['主角',after.主角],...Object.entries(after.同伴档案 ?? {})]) {
    const old = name === '主角' ? before.主角 : before.同伴档案?.[name];
    if (!old || (name !== '主角' && ![old.位置,actor.位置].includes('在队'))) continue;
    delta(name+' 生命',old.生命值?.当前,actor.生命值?.当前,actor.生命值?.最大);
    delta(name+' 临时生命',old.生命值?.临时,actor.生命值?.临时);
    for (const kind of ['法术位','职业资源']) for (const [key,pool] of Object.entries(actor[kind] ?? {}))
      delta(`${name} ${key}`,old[kind]?.[key]?.剩余,pool.剩余,pool.上限);
    if (old.专注?.名称 !== actor.专注?.名称) lines.push(actor.专注
      ? name+' 开始专注 · '+actor.专注.名称 : name+' 结束专注 · '+old.专注.名称);
    if (old.专注?.待豁免DC !== actor.专注?.待豁免DC && actor.专注?.待豁免DC)
      lines.push(`${name} 专注待体质豁免 DC ${actor.专注.待豁免DC}`);
    const previousConditions = new Set((old.状况 ?? []).map(effect=>effect.名称));
    const conditions = new Set((actor.状况 ?? []).map(effect=>effect.名称));
    for (const condition of conditions) if (!previousConditions.has(condition)) lines.push(`${name} 新增状态 · ${condition}`);
    for (const condition of previousConditions) if (!conditions.has(condition)) lines.push(`${name} 状态结束 · ${condition}`);
    const inventory = subject => {
      const counts = new Map();
      for (const item of [...(subject.关键物品 ?? []),...Object.values(subject.穿戴 ?? {})])
        counts.set(item.名称,(counts.get(item.名称) ?? 0)+item.数量);
      return counts;
    };
    const oldItems = inventory(old);
    const items = inventory(actor);
    for (const item of new Set([...oldItems.keys(),...items.keys()]))
      delta(`${name} ${item}`,oldItems.get(item) ?? 0,items.get(item) ?? 0);
    for (const [slot,item] of Object.entries(actor.穿戴 ?? {}))
      if (old.穿戴?.[slot]?.名称 !== item.名称) lines.push(`${name} ${slot} · ${item.名称}`);
  }
  delta('主角经验',before.主角.经验?.当前经验,after.主角.经验?.当前经验);
  if (after.世界与场景?.当前地点 !== before.世界与场景?.当前地点)
    lines.push(`抵达 ${after.世界与场景.当前地点}`);
  return lines;
}

function carryBeachState(state,before,hasBlade) {
  const hp = state.主角.生命值;
  if (hp?.当前 === 0) {
    const 生命值 = { ...hp,当前:1 };
    state = replacePartyActor(state,'主角',{ ...state.主角,生命值,生命状态:combatHealthStatus(生命值) });
  }
  for (const [id,actor] of [['主角',state.主角],...Object.entries(state.同伴档案)]) {
    const old = id === '主角' ? before.主角 : before.同伴档案[id];
    if (!old) continue;
    const next = { ...actor };
    for (const kind of ['法术位','职业资源']) {
      const current = actor[kind] ?? {};
      next[kind] = Object.fromEntries(Object.entries(old[kind] ?? {}).map(([name,pool]) => [name,
        { ...pool,剩余:Math.min(pool.剩余,current[name]?.剩余 ?? pool.剩余) },
      ]));
    }
    if (['影心','莱埃泽尔'].includes(id) && old.位置 === '在队' && actor.位置 !== '阵亡') next.位置 = '未招募';
    state = replacePartyActor(state,id,next);
  }
  const journal = state.任务与剧情标记;
  const title = '逃离燃烧的螺壳舰';
  const quest = journal.活跃任务[title];
  const experience = journal.关键抉择.序章螺壳舰经历 ?? '';
  const knownParts = experience.split(/[；;。]/).filter(part => part && !part.includes(bladeName));
  const safeEvents = (state.冒险事件 ?? []).filter(event =>
    !['地点已知','路线通行','确认抵达'].includes(event.类型) || event.地点 === 'a1_beach');
  return { ...state,冒险事件:safeEvents,世界与场景:{ ...state.世界与场景,当前区域:'荒野·螺壳舰坠毁海滩',当前地点:'残骸南侧浅滩',时间段:'午后' },
    任务与剧情标记:{ ...journal,活跃任务:{ ...journal.活跃任务,[title]:{
      类型:'主线',关注度:'高',当前节点:'残骸南侧浅滩',...quest,状态:'已完成',
    } },关键抉择:{...journal.关键抉择,序章螺壳舰经历:[...knownParts,hasBlade ? '夺得永燃之刃' : '未夺得永燃之刃（接通神经应答器脱险）'].join('；')} },
  };
}


const traitCategoryLabels = {active:'主动救场',passive:'被动生效',camp:'营地生存',scene:'高频优势',flaw_rule:'规则短板',flaw_story:'剧情麻烦',flavor:'风味标签'};

const gearDisplayTraits = new Map([
  ['wp_arcane_orb_focus','可放副手'],
  ['tr_bag_handy_pouch','减轻行囊拖累。'],
  ['it_scroll_speak_dead','选 1 具遗体，最多提问 5 次。遗体可能说谎。'],
  ['it_holy_water','对不死生物或邪魔造成 2d6 光耀伤害。'],
  ['it_healers_kit','免检定稳定 1 名濒死同伴，HP 保持原值。'],
]);

function playerItemBenefit(item,worn) {
  if (!gearDisplayTraits.has(item.id) || item.narrativeGear) return itemBenefit(item,worn);
  const rule = item.rule ?? loadoutRules[item.id];
  return itemBenefit({...item,rule:{...rule,traits:gearDisplayTraits.get(item.id)}},worn);
}

const featShortName = name => name.split(/[（(]/)[0].trim();

function featSkillRanks(skills) {
  const ranks = {};
  for (const name of skills) {
    const base = name.replace(/（专精）$/,'');
    ranks[base] = name.endsWith('（专精）') ? 2 : ranks[base] ?? 1;
  }
  return ranks;
}

function featChoiceFields(rules, id, choice, abilities, skills) {
  const rule = rules.featSubChoices[id];
  if (!rule) return [];
  const fields = [];
  const add = (key,label,options,count) => fields.push({ key,label,options,count });
  if (rule.abilityChoices?.length > 1) add('ability','属性 +1',rule.abilityChoices.filter(key => abilities[key] < 20)
    .map(key => ({id:key,label:`${key} ${abilities[key]} → ${abilities[key] + 1}`})));
  if (rule.extraSkillProficiency) add('skill','额外熟练',rules.skills.map(item => item.name).filter(name => !skills[name]));
  if (rule.extraSkillExpertise) add('expertise','升格专精',rules.skills.map(item => item.name)
    .filter(name => skills[name] === 1 || (name === choice.skill && !skills[name])));
  if (rule.elementChoices) add('element','元素类型',rule.elementChoices);
  if (rule.bonusSpellChoices) add('bonusSpell',rule.bonusSpellLabel,rule.bonusSpellChoices);
  if (rule.classChoices) {
    add('className','法表职业',rule.classChoices);
    if (rule.classChoices.includes(choice.className)) {
      const spells = rules.spellsAndFeatures.filter(item => item.classes.includes(choice.className) && !item.subclasses?.length && item.minClassLevel <= 1);
      add('cantrips','戏法',spells.filter(item => item.category === 'cantrip').map(item => item.name),rule.cantripCount);
      add('level1','一环法术',spells.filter(item => item.category === 'level1').map(item => item.name));
    }
  }
  return fields;
}

function missingFeatChoice(rules,id,choice,abilities,skills) {
  for (const field of featChoiceFields(rules,id,choice,abilities,skills)) {
    const valid = new Set(field.options.map(option => option.id ?? option));
    const value = choice[field.key];
    if (field.count) {
      if (!Array.isArray(value) || new Set(value).size !== field.count ||
        value.length !== field.count || !value.every(item => valid.has(item))) return `请选择 ${field.count} 项不同的${field.label}。`;
    } else if (!valid.has(value)) return `请选择${field.label}。`;
  }
  return '';
}

const wow13CasterOptionData={"feats":[{"id":"wow13_clearcasting","name":"节能施法（艾泽拉斯）","summary":"法术攻击取得重击时可用反应施放原需一个动作的戏法；法术力场伤害骰掷出1按2。","tag":"通用专长","minCharacterLevel":4},{"id":"wow13_fingers_of_frost","name":"寒冰指（艾泽拉斯）","summary":"法术无视寒冷抗性而非免疫；以法术对受束缚生物造成寒冷伤害时，追加等同熟练加值枚d4的寒冷伤害。","tag":"通用专长","minCharacterLevel":4},{"id":"wow13_hot_streak","name":"炽热连击（艾泽拉斯）","summary":"法术无视火焰抗性而非免疫；火焰法术对目标施加燃烧，已燃烧目标再次受到火焰时追加1d4持续燃烧伤害。","tag":"通用专长","minCharacterLevel":4}],"invocations":[{"id":"wow13_pact_legion","name":"军团魔契（祈唤）","category":"invocation","school":"异能","cost":"见联动规则","classes":["邪术师"],"summary":"以魔法动作免位施展寻获魔宠，可召邪能小鬼；攻击动作可放弃一次攻击，让魔宠用反应攻击。","spellLevel":null,"minClassLevel":1,"need":null},{"id":"wow13_health_funnel","name":"生命通道（祈唤）","category":"invocation","school":"异能","cost":"见联动规则","classes":["邪术师"],"summary":"附赠动作，消耗任意未用生命骰；每枚按掷骰＋魅力调整值给自己控制的仆从临时生命。","spellLevel":null,"minClassLevel":2,"need":null},{"id":"wow13_curse_corruption","name":"腐蚀诅咒（祈唤）","category":"invocation","school":"异能","cost":"见联动规则","classes":["邪术师"],"summary":"只对你自己的法术所诅咒的目标生效；目标回合开始魅力豁免，失败承受你的魅力调整值的暗蚀伤害。","spellLevel":null,"minClassLevel":2,"need":null},{"id":"wow13_master_demonologist","name":"恶魔学识大师（祈唤）","category":"invocation","school":"异能","cost":"见联动规则","classes":["邪术师"],"summary":"你控制的邪魔命中你的脆弱诅咒目标时，按你本人攻击触发脆弱诅咒。","spellLevel":null,"minClassLevel":5,"need":null},{"id":"wow13_call_void","name":"虚空召唤（祈唤）","category":"invocation","school":"异能","cost":"见联动规则","classes":["邪术师"],"summary":"军团魔契可改召虚空行者；附赠动作令其攻击（采用你的法术攻击加值）；可用反应挡护其所受的当前伤害。","spellLevel":null,"minClassLevel":5,"need":"wow13_pact_legion"},{"id":"wow13_summon_legion","name":"召唤燃烧军团（祈唤）","category":"invocation","school":"异能","cost":"见联动规则","classes":["邪术师"],"summary":"每长休一次免位施展异界誓缚，仅作用于你自己召唤的恶魔卫士、地狱猎犬、魅魔或梦魔。","spellLevel":null,"minClassLevel":9,"need":"wow13_pact_legion"},{"id":"wow13_expendable_minions","name":"牺牲仆从（祈唤）","category":"invocation","school":"异能","cost":"见联动规则","classes":["邪术师"],"summary":"自己控制的魔宠或召唤物死亡时，自己或60尺内所选目标可恢复邪术师本职等级＋魅力调整值。","spellLevel":null,"minClassLevel":9,"need":null}]};

function wow13CasterInvocationRoute(actor){
  const route=typeof bg3Wow13Active==='function'?bg3Wow13Active(actor,'邪术师'):null;
  return (route?.id??route?.路线ID??'').startsWith('warlock-');
}
function wow13CasterInvocationCap(level,starting=2){
  return Math.max(starting,level>=18?10:level>=15?9:level>=12?8:level>=9?7:level>=7?6:level>=5?5:level>=2?3:1);
}
function wow13CasterKnownInvocationCount(actor,rules){
  const names=new Set(actor.已掌握法术与特性??[]);
  return rules.spellsAndFeatures.filter(x=>x.category==='invocation'&&x.classes.includes('邪术师')&&names.has(x.name)).length;
}
function wow13CasterInvocationEligible(actor,item,level,rules){
  return !String(item.id).startsWith('wow13_')||item.category!=='invocation'||
    (wow13CasterInvocationRoute(actor)&&level>=item.minClassLevel&&
    (!item.need||wow13CasterOptionData.invocations.some(x=>x.id===item.need&&actor.已掌握法术与特性?.includes(x.name)))&&
    wow13CasterKnownInvocationCount(actor,rules)<wow13CasterInvocationCap(level,rules.classProgression?.邪术师?.startingLimits?.invocation));
}


function featEffects(rules, ids, choices, base, ranks) {
  const abilities = { ...base };
  const skills = { ...ranks };
  const spells = [];
  const names = [];
  let initiative = 0;
  for (const id of new Set(ids)) {
    const feat = rules.featsCatalog.find(item => item.id === id);
    if (!feat) continue;
    const rule = rules.featSubChoices[id];
    const choice = choices[id] ?? {};
    if (!rule) { names.push(feat.name); continue; }
    const fields = featChoiceFields(rules,id,choice,abilities,skills);
    const picked = key => fields.find(field => field.key === key)?.options.some(option => (option.id ?? option) === choice[key]) ? choice[key] : '';
    const ability = rule.abilityChoices?.length === 1 ? rule.abilityChoices[0] : picked('ability');
    if (ability && abilities[ability] < 20) abilities[ability] = Math.min(20,abilities[ability] + rule.abilityBonus);
    const skill = picked('skill');
    const expertise = picked('expertise');
    if (skill) skills[skill] = 1;
    if (expertise && skills[expertise]) skills[expertise] = 2;
    spells.push(...(rule.fixedSpells ?? []));
    for (const key of ['bonusSpell','level1']) if (picked(key)) spells.push(choice[key]);
    const possibleCantrips = fields.find(field => field.key === 'cantrips')?.options;
    if (possibleCantrips && Array.isArray(choice.cantrips)) spells.push(...[...new Set(choice.cantrips.filter(name =>
      possibleCantrips.includes(name)))].slice(0,rule.cantripCount));
    const detail = picked('element') || picked('className') || picked('bonusSpell') || (expertise && expertise + '专精');
    names.push(detail ? `${featShortName(feat.name)}（${detail}）` : feat.name);
    initiative += rule.initiativeBonus ?? 0;
  }
  return { abilities, skills, spells:[...new Set(spells)], names, initiative };
}

function renderFeatChoices(target, rules, id, choice, abilities, skills, change, ui) {
  const rule = rules.featSubChoices[id];
  if (!rule && id !== 'tough') return;
  const box = ui.make('fieldset');
  box.className = 'feat-choices';
  box.append(ui.make('legend','专长细选'));
  const note = id === 'tough' ? '已自动生效：每级生命上限 +2。' :
    rule.abilityChoices?.length === 1 ? `已自动生效：${rule.abilityChoices[0]} +1（上限 20）。` :
    rule.initiativeBonus ? `已自动生效：先攻 +${rule.initiativeBonus}。` :
    rule.resourceGrant ? `已自动生效：${rule.resourceGrant.name} ${rule.resourceGrant.max} 点（${rule.resourceGrant.rest}恢复）。` : '';
  if (note) box.append(ui.make('p',note));
  if (rule?.fixedSpells?.length) box.append(ui.make('p','自动习得：' + rule.fixedSpells.join('、')));
  for (const { key,label,options,count } of featChoiceFields(rules,id,choice,abilities,skills)) {
    if (!count) {
      box.append(ui.select(label,`feat-${id}-${key}`,options,choice[key] ?? '', value =>
        change({ ...choice, [key]:value, ...(key === 'className' ? { cantrips:[], level1:'' } : {}) })));
      continue;
    }
    const selected = Array.isArray(choice[key]) ? choice[key] : [];
    const group = ui.make('fieldset');
    group.append(ui.make('legend',`${label} ${selected.length}/${count}`));
    const grid = ui.make('div');
    grid.className = 'feat-choice-grid';
    for (const value of options) {
      const checked = selected.includes(value);
      grid.append(ui.check(value,checked,enabled => change({ ...choice,
        [key]:enabled ? [...selected,value] : selected.filter(item => item !== value),
      }),!checked && selected.length >= count));
    }
    group.append(grid);
    box.append(group);
  }
  target.append(box);
}


const levelClassName = name => name.split('（')[0].trim();
const levelAbilities = ['力量','敏捷','体质','智力','感知','魅力'];
const unique = values => [...new Set(values)];

function levelActorChoices(state) {
  return [
    { id:'player', name:state.主角.姓名, actor:state.主角, origin:state.主角.原作起源ID },
    ...Object.entries(state.同伴档案 ?? {}).filter(([,actor]) => partyCanProgress(actor)).map(([name,actor]) =>
      ({ id:'companion:' + name, name, actor, origin:actor.来源 === '自定义同伴' ? null : name })),
  ];
}

function workingLevelActor(entry, rules) {
  const actor = entry.actor;
  const experience = actor.经验 ?? baseExperience();
  const classes = actor.职业等级 ?? {};
  const original = entry.origin && rules.originProgressionPlans[entry.origin];
  const legacy = actor.职业与子职?.match(/^(.+?)（(.+)）$/);
  const name = original?.className ?? (legacy?.[1] || actor.职业与子职 || '');
  const firstClass = name && !['待定','未知'].includes(name) ? levelClassName(name) : '';
  const inferred = firstClass ? { [firstClass]:{ 等级:actor.等级 ?? 1, 子职:original?.subclass ?? legacy?.[2] ?? null } } : {};
  const classLevels = bg3ClassCanonicalLevels(Object.keys(classes).length ? classes : inferred);
  const spells = (actor.已掌握法术与特性 ?? []).map(canonicalBg3Term);
  return { ...actor, 等级:actor.等级 ?? 1, 经验:experience,
    职业等级:classLevels,
    六维属性:actor.六维属性 ?? Object.fromEntries(levelAbilities.map(key => [key,10])),
    技能熟练:unique((actor.技能熟练 ?? []).map(canonicalBg3Term)),
    已掌握法术与特性:unique(spells.filter(name => !metamagicSpellName(name) ||
      actorSorcererLevel({职业等级:classLevels}) >= sorcererMetamagicLevel)), 已选专长:actor.已选专长 ?? [] };
}

function requirementsMet(ability, prereqs) {
  const meets = group => Object.entries(group).every(([key,value]) => ability[key] >= value);
  return meets(prereqs?.allOf ?? {}) && (!prereqs?.anyOf?.length || prereqs.anyOf.some(meets));
}

function levelCareerOptions(actor, rule, catalog, rules) {
  const existing = Object.keys(actor.职业等级);
  const names = unique([...existing,...catalog.classes.map(item => levelClassName(item.name))]).filter(name=>!b12RetiredMagus(name));
  return names.map(name => {
    const owned = Object.hasOwn(actor.职业等级,name);
    const prereqs = rules.classProgression[name]?.multiclassPrereqs;
    const blocked = rule === strictMulticlass && existing.length > 0 && !owned && !requirementsMet(actor.六维属性,prereqs);
    return { name, owned, blocked, note:blocked ? '需 ' + prereqs.note : '' };
  });
}

function alpha2WorkshopUnlock(rules, job, name, actor) {
  if (!job || typeof name !== 'string' || !name) return null;
  const rows = rules?.subclassRequirements?.[job];
  if (rows) {
    if (!Object.hasOwn(rows,name)) return null;
    const [uid,freshRank] = rows[name]??[];
    const rank=actor&&!bg3ThirdpartyAdapted(actor)&&Object.hasOwn(bg3ThirdpartyRuleRank,uid)?bg3ThirdpartyRuleRank[uid]:freshRank;
    return Number.isInteger(rank) && rank >= 1 && rank <= 20 ? rank : null;
  }
  const rank = rules?.classProgression?.[job]?.subclassLevel;
  return Number.isInteger(rank) && rank >= 1 && rank <= 20 ? rank : null;
}
function alpha2WorkshopRank(actor, options, name, rules) {
  const cap = growthLevelLimit(rules);
  const own = actor.职业等级?.[name]?.等级 ?? 0;
  const selections = [];
  if (options?.subclassNeeded) selections.push('选择子职');
  if (options?.asi || options?.epicBoon) selections.push('选择属性提升或专长');
  if (options?.epicBoon) selections[selections.length-1] = '选择传奇恩惠或适用专长';
  const pending = options?.pendingSubclass;
  return {
    caption: `总等级 ${actor.等级} / ${cap} · 可用升级 ${actor.经验.可用升级}`,
    next: actor.等级 < cap && options ? `${name}本职 ${own} → ${options.level} 级，总等级 ${actor.等级} → ${actor.等级+1} 级` : '',
    pending: pending ? `已预选 ${pending.name}，${pending.rank ? '本职 '+pending.rank+' 级解锁' : '解锁条件待裁定'}` : '',
    selections,
    capped: actor.等级 >= cap,
  };
}
// WoW P1 runtime metadata. Values not present in publisher's public reference are not inferred.
const bg3WowPartyHunterSpellRows=Object.freeze([
 {id:'wow_hunter_freezing_trap',name:'冰冻陷阱',plainName:'冰冻陷阱',en:'Freezing Trap',spellLevel:1,minClassLevel:1,school:'塑能',category:'level1',classes:['游侠'],cost:'动作·1环·专注',focus:true,cast:'动作',summary:'动作，60尺，专注至多1分钟；体质豁免、束缚。选定射程内地面；首个生物进入5尺引爆并终止专注。体质失败束缚1分钟，受伤即结束。位置和豁免由DM裁定。'},
 {id:'wow_hunter_serpent_sting',name:'毒蛇钉刺',plainName:'毒蛇钉刺',en:'Serpent Sting',spellLevel:3,minClassLevel:9,school:'死灵',category:'level2plus',classes:['游侠'],cost:'有触发条件的附赠动作·3环',focus:false,cast:'附赠动作',summary:'有触发条件的附赠动作，自身，1分钟；体质豁免，毒素。触发攻击额外4d6毒素，目标中毒；每回合末体质失败再受2d6，成功结束。命中与后续由DM裁定。'},
 {id:'wow_hunter_explosive_trap',name:'爆炸陷阱',plainName:'爆炸陷阱',en:'Explosive Trap',spellLevel:5,minClassLevel:17,school:'塑能',category:'level2plus',classes:['游侠'],cost:'动作·5环·专注',focus:true,cast:'动作',summary:'动作，60尺，20尺区域；专注至多1分钟，敏捷豁免、火焰。首个生物进入陷阱5尺引爆，终止专注；半径20尺内敏捷失败受8d6火焰，巨型及以下额外沿直线被推20尺。成功与升环无已核定变体时，由DM按正式原文裁定。'},
]);
function bg3WowPartyOutlaw(actor,lv=3) {
 return bg3Wow13Active(actor,'游荡者','rogue-outlaw',lv);
}
function bg3WowPartyInitiative(actor,score) {
 return bg3WowPartyOutlaw(actor)&&Number.isFinite(score)?Math.max(0,Math.floor((score-10)/2)):0;
}
function bg3WowPartyHunter(actor,min=3) {
 const checked=bg3Wow13Active(actor,'游侠',undefined,min);
 if(checked?.theme==='hunter') return true;
 // Hunter spells are additions to the *class* list, rather than a subclass feature.
 // At 1–2 only, accept an explicitly selected Hunter with no different actual subclass.
 const row=actor?.职业等级?.游侠,info=bg3Wow13RouteClaim(actor,'游侠');
 return min<=2&&[1,2].includes(row?.等级)&&info?.route?.theme==='hunter'&&
   (!row.子职||['无','未选择','未解锁','待定','待选择'].includes(row.子职)||bg3Wow13ExactLabel(row.子职)===bg3Wow13ExactLabel(info.route.anchorName));
}
function bg3WowPartyHunterState(actor) {
 const l=actor?.职业等级?.游侠?.等级;
 return {petSpecialization:Boolean(bg3Wow13Active(actor,'游侠','hunter-beast-mastery',6)),
   replacesRoving:Boolean(bg3Wow13Active(actor,'游侠','hunter-beast-mastery',6)),level:l??0};
}
function bg3WowPartyKnownSpell(actor,s) {
 return !!s&&bg3WowPartyHunter(actor,s.minClassLevel)&&(actor?.已掌握法术与特性??[]).includes(s.name);
}
function bg3WowPartySpellItem(item) {return bg3WowPartyHunterSpellRows.find(s=>s.name===item?.name);}
const bg3WowPartyBrewOrigin='联动·酒仙';
const bg3WowPartyBrewStatus='醉拳技法';
function bg3WowPartyBrewmaster(actor) {return Boolean(bg3Wow13Active(actor,'武僧','monk-brewmaster',3));}
function bg3WowPartySpeed(actor) {
 return bg3WowPartyBrewmaster(actor)&&actor?.生命值?.当前!==0&&actor?.状况?.some(s=>s.名称===bg3WowPartyBrewStatus&&s.来源===bg3WowPartyBrewOrigin)?3:0;
}





// Rule identities from D&D: World of Warcraft, Character Classes, Monk Feats & Warrior maneuvers.
const bg3WowPartyFeats=[
 {id:'wow_elusive_brawler',name:'醉拳大师',en:'Elusive Brawler',tag:'魔兽联动',cost:20,summary:'受伤后可消耗反应执行回避，不能再消耗同一反应。'},
 {id:'wow_enveloping_mist',name:'氤氲之雾',en:'Enveloping Mist',tag:'魔兽联动',cost:20,summary:'恢复生命后掷此次恢复用过的一枚骰作为生命茧值；目标下回合开始前被攻击命中时可消耗反应减同值伤害并散去；未散去则下回合开始转为同值临时生命。'},
 {id:'wow_fists_of_fury',name:'怒雷破',en:'Fists of Fury',tag:'魔兽联动',cost:20,summary:'徒手或轻型武器伤害骰上的1可视为2；徒手命中时，本回合此前每有一次近战命中同一目标，就额外造成1伤害。'},
 {id:'wow_stagger_sway',name:'醉八仙',en:'Stagger and Sway',tag:'魔兽联动',cost:20,summary:'受伤时减去敏捷调整值（至少1）并将1d6记入延迟池；回合末掷清骰池作为自身力场伤害。附赠动作可移除等于感知调整值的未掷骰。不可让同一批延迟伤害反复进入骰池。'},
];
const bg3WowPartyManeuvers=[
 {id:'wow_maneuver_battle_shout',name:'战斗怒吼',plainName:'战斗怒吼',mode:'bonus',summary:'附赠动作：30尺内能听见你的盟友下次近战命中额外加卓越骰伤害；你下回合开始时结束。'},
 {id:'wow_maneuver_demoralizing_shout',name:'挫志怒吼',plainName:'挫志怒吼',mode:'bonus',summary:'附赠动作：30尺内能听见你的敌人下次近战命中除你之外的目标时，伤害减卓越骰；你下回合结束时失效。'},
 {id:'wow_maneuver_heroic_leap',name:'英勇飞跃',plainName:'英勇飞跃',mode:'bonus',summary:'附赠动作：跳跃至多力量值那么多尺；落点5尺内生物做力量豁免，失败承受卓越骰钝击伤害，成功减半。'},
 {id:'wow_maneuver_mortal_strike',name:'致死打击',plainName:'致死打击',mode:'hit',summary:'攻击命中后增加卓越骰伤害，目标无法恢复生命至你下回合结束。'},
 {id:'wow_maneuver_warding',name:'护卫战技',plainName:'护卫战技',mode:'reaction',summary:'持近战武器或盾牌，你或5尺内你能看见的生物被攻击命中时，可反应令目标对本次攻击AC加卓越骰；仍命中则只对此次攻击获得伤害抗性。'},
].map(x=>({...x,minClassLevel:3,spellLevel:null,category:'feature',school:'战技',cost:'1卓越骰·短休恢复',classes:['战士']}));
function bg3WowPartyFighter(actor){const r=bg3Wow13Active(actor,'战士',undefined,3);return r&&['warrior-arms','warrior-protection'].includes(r.id)?actor.职业等级.战士.等级:0;}
function bg3WowPartyManeuver(item){return bg3WowPartyManeuvers.find(x=>x.name===item?.name);}
function bg3WowPartyManeuverGrant(l){return ({3:3,7:2,10:2,15:2})[l]??0;}
function bg3WowPartyMonkFeatAllowed(item,abilities,total){
 return !(bg3WowPartyFeats.some(x=>x.id===item?.id))||(total>=4&&(abilities?.敏捷??0)>=13&&(abilities?.感知??0)>=13);
}
function bg3WowPartySuperiority(l){return l>=3?{上限:l>=15?6:l>=7?5:4,骰:l>=18?12:l>=10?10:8}:null;}
function bg3WowPartySyncDice(actor,previous=actor){
 const rule=bg3WowPartySuperiority(bg3WowPartyFighter(actor));
 if(!rule)return actor;
 const base=previous?.职业资源?.卓越骰;
 const current=actor?.职业资源?.卓越骰;
 const remaining=Math.max(0,Math.min(rule.上限,current?.剩余??rule.上限-Math.max(0,(base?.上限??0)-(base?.剩余??0))));
 return {...actor,职业资源:{...actor.职业资源,卓越骰:{剩余:remaining,上限:rule.上限,恢复:'短休'}}};
}
function bg3WowPartyBattleDeclaration(a,body,player,encounter){
 const e=bg3WowPartyManeuvers.filter(x=>body?.includes(x.name));
 if(!e.length)return null;
 if(e.length!==1||!encounter?.战斗中||!bg3WowPartyFighter(a)||!(a.已掌握法术与特性??[]).includes(e[0].name)||
   !player?.includes(e[0].name)||/假如|未能|尚未|准备|想要|打算|尝试|试图|没有|未曾|听说|回忆|如果|曾经|取消/u.test(body))return {ok:false};
 const m=e[0];
 const trigger=m.mode==='hit'?/命中|击中/u.test(body)&&!/(?:未|没|没有|未能)(?:命中|击中)/u.test(body):
  m.mode==='reaction'?/反应/u.test(body)&&/(?:遭|受|被).{0,12}(?:命中|击中)/u.test(body):/附赠动作/u.test(body);
 return {ok:trigger&&/(?:使用|施展|发动|使出|施行|跃起|怒吼|拦截)/u.test(body),entry:m};
}


const bg3WowPartyShapeOrigin='魔兽·荒野变形';
function bg3WowPartyShapeKind(actor){
 if(bg3Wow13Active(actor,'德鲁伊','druid-feral',3))return '猎豹';
 if(bg3Wow13Active(actor,'德鲁伊','druid-guardian',3))return '熊';
 return null;
}
function bg3WowPartyShapeData(actor,score){
 const kind=bg3WowPartyShapeKind(actor);
 if(!kind)return null;
 const level=actor.职业等级.德鲁伊.等级,wis=Math.floor(((score??actor?.六维属性?.感知??10)-10)/2);
 return {kind,level,wis,ac:(kind==='熊'?15:13)+wis,temp:3*level,
  attackDice:[5,11,17].filter(n=>level>=n).length+1,sides:kind==='熊'?8:10,
  uses:level>=17?4:level>=6?3:2,durationMinutes:level*30};
}
function bg3WowPartyShapeState(actor){
 const base=bg3WowPartyShapeData(actor);
 if(!base||actor.生命值?.当前===0)return null;
 return actor.状况?.find(x=>x.来源===bg3WowPartyShapeOrigin&&x.名称==='联动·'+base.kind+'形态')??null;
}
function bg3WowPartyShapeAC(actor){
 const form=bg3WowPartyShapeState(actor);
 if(!form)return null;
 return bg3WowPartyShapeData(actor,actor.六维属性?.感知).ac;
}
function bg3WowPartyDurationAnchor(scene) {
 const day=scene?.经过天数, stamp=scene?.具体时间?.钟点??'';
 if(!Number.isSafeInteger(day)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/u.test(stamp))return null;
 const [hh,mm]=stamp.split(':').map(Number);
 return day*1440+hh*60+mm;
}
function bg3WowPartyShapeCheck(event,actor,clause,player){
 const kind=bg3WowPartyShapeKind(actor);
 if(!kind||!/猎豹形态|熊形态/.test(clause?.body??event?.依据??''))return null;
 const body=clause?.body?.trim()??'';
 const no=/未成|未能|尚未|打算|尝试|试图|没有|未曾|听说|回忆|如果|曾经|取消|不消耗|演示|要不要/u;
 const yes=/荒野变形|附赠动作/u;
 const acted=/(?:进入|化作|变成|变为|变身为|化为|采用|激活)/u;
 const ids=event?.角色==='主角'?['你',actor.姓名]:[event?.角色,actor.姓名];
 return {kind,ok:Boolean(actor.生命值?.当前>0&&event?.资源==='荒野变形'&&event.资源类型==='职业资源'&&event.数量===1&&
  ids.filter(Boolean).some(x=>body.startsWith(x))&&body.includes(kind+'形态')&&yes.test(body)&&acted.test(body)&&!no.test(body)&&
  /荒野变形|使用|发动|采用|化为|化作|变为|变成|进入/u.test(player??'')&&(player??'').includes(kind+'形态')&&!no.test(player??''))};
}
function bg3WowPartyShapeStart(actor,scene) {
 const f=bg3WowPartyShapeData(actor),hp=actor.生命值;
 if(!f||!hp?.当前)return actor;
 const now=bg3WowPartyDurationAnchor(scene);
 const status={名称:'联动·'+f.kind+'形态',来源:bg3WowPartyShapeOrigin,结束:'长休',
   说明:'失能、死亡或主动解除即止；形态结束不重置生命。'+(now!=null?' expiry='+String(now+f.durationMinutes):' day='+String(scene?.经过天数??-1))};
 return {...actor,状况:[...(actor.状况??[]).filter(x=>x.来源!==bg3WowPartyShapeOrigin),status],
  生命值:{...hp,临时:Math.max(hp.临时??0,f.temp)}};
}
function bg3WowPartyShapeCleanup(actor,previous,scene,player='',reply='',name='主角') {
 const f=bg3WowPartyShapeState(actor);
 if(!f) return actor?.状况?.some(x=>x.来源===bg3WowPartyShapeOrigin)?{...actor,状况:actor.状况.filter(x=>x.来源!==bg3WowPartyShapeOrigin)}:actor;
 const d=bg3WowPartyDurationAnchor(scene);
 const expiry=f.说明?.match(/ expiry=(\d+)$/u)?.[1];
 const fallback=f.说明?.match(/ day=(\d+)$/u)?.[1];
 const stop=/解除(?:荒野变形|猎豹形态|熊形态)|(?:退出|结束)(?:荒野变形|猎豹形态|熊形态)|恢复原形/u;
 const escaped=name==='主角'?/(?:你|本人)/u.test(reply):reply.includes(name);
 const dismissed=stop.test(player)&&stop.test(reply)&&escaped&&!/(?:未能|尚未|没有|还没)(?:解除|退出|结束|恢复)/u.test(reply);
 const logicalEnd=actor.生命值?.当前===0||actor.状况?.some(x=>/^(?:失能|麻痹|昏迷|震慑|石化|昏睡)$/u.test(x.名称))||
  (expiry!=null&&d!=null&&d>=Number(expiry))||(fallback!=null&&scene?.经过天数>Number(fallback))||dismissed;
 return logicalEnd?{...actor,状况:actor.状况.filter(x=>x.来源!==bg3WowPartyShapeOrigin)}:actor;
}
function bg3WowPartyShapePool(actor,old,short){
 const shape=bg3WowPartyShapeData(actor);
 if(!shape)return null;
 const max=shape.uses,previous=old?.职业资源?.荒野变形?.剩余??max;
 return {上限:max,剩余:short?Math.max(0,Math.min(previous+1,max)):max,恢复:'短休'};
}


const thirdpartyArchitectSpellCaps=[0,0,0,3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13];
function thirdpartyArchitectSpellGate(name,sub,lv){
  return name==='地狱骑士'&&['契约建筑师','筑灭师'].includes(sub)&&lv>=3;
}
function thirdpartyCheckArchitectLearn(actor,options,rules,chosen) {
  const byName=new Map(rules.spellsAndFeatures.filter(x=>x.thirdpartyArchitectMinLevel).map(x=>[x.name,x]));
  const selected=[...new Map(chosen.filter(x=>x?.thirdpartyArchitectMinLevel).map(x=>[x.id,x])).values()];
  if(!selected.length)return;
  const counts={cantrip:0,leveled:0};
  const evidence=(actor.能力来源?.entries??[]).filter(e=>e.field==='已掌握法术与特性');
  const sourceNames=new Set(evidence.filter(e=>e.kind==='法术学习'&&/^地狱骑士:\d+$/u.test(e.id)).map(e=>e.name));
  const onlyClass=Object.keys(actor.职业等级??{}).length===1;
  for(const n of new Set(actor.已掌握法术与特性??[])){
   const x=byName.get(n); if(x&&(sourceNames.has(n)||(onlyClass&&!evidence.some(e=>e.name===n&&e.kind!=='来源待定'))))counts[x.spellLevel?'leveled':'cantrip']++;
  }
  for(const x of selected){
   const kind=x.spellLevel?'leveled':'cantrip';
   const cap=x.spellLevel?thirdpartyArchitectSpellCaps[options.level]:options.level>=10?3:2;
   if(++counts[kind]>cap)throw new Error('筑灭师的戏法或已知法术超过本职等级配额。');
  }
}

function bg3ThirdpartyHexKnownCount(actor, rules, acquired) {
  // Count only normal 1–5-rank Warlock acquisitions; do not infer multiclass,
  // racial or feat grants from matching names in the shared sheet.
  const rows=rules.spellsAndFeatures;
  const aliases=new Map();
  for(const row of rows){
    if(!Number.isInteger(row.spellLevel)||row.spellLevel<1||row.spellLevel>5||
       !(row.classes.includes('邪术师')||['shield','wrathful_smite','cone_of_cold'].includes(row.id)))continue;
    aliases.set(row.name,row);
    if(row.plainName)aliases.set(row.plainName,row);
  }
  const known=new Set(), ledger=actor.能力来源?.entries??[];
  for(const n of actor.已掌握法术与特性??[]){
    const row=aliases.get(n); if(!row)continue;
    const sources=ledger.filter(r=>r.field==='已掌握法术与特性'&&r.name===n);
    if(sources.some(r=>r.kind==='法术学习'&&
       (/^邪术师:\d+$/u.test(r.id)||(r.id===row.id&&row.classes.includes('邪术师')&&Object.keys(actor.职业等级??{})[0]==='邪术师')))||
       (!sources.length&&row.classes.length===1&&row.classes[0]==='邪术师'))known.add(row.id);
  }
  for(const row of acquired)if(aliases.get(row?.name)?.id===row?.id)known.add(row.id);
  return known.size;
}
function bg3ThirdpartyHexKnownLimit(level){return [0,2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15][level]??0;}

function bg3Rc1RepairAccess(item,job,sub,lvl,rules){
 const list=item.rc1RepairsGranted??item.rc1RepairsExtra;
 if(!list)return null;
 const hit=list.some(r=>r.job===job&&lvl>=r.min&&(!r.subs||r.subs.includes(sub)));
 return hit;
}

const bg3Rc1DragonLevels={"3":["繁彩球","命令术","黑暗视觉","龙息术"],"5":["飞行术","防护能量伤害"],"7":["放逐术（4环）","魅惑怪物"],"9":["支配人类","龙类召唤术"]};

function bg3Rc1DragonKnown(a){
 const r=a?.职业等级?.牧师;
 if(!r||!/^巨龙领域(?:[（(](?:Valda’s|Valda's)[）)])?$/u.test(r.子职??''))return [];
 return Object.entries(bg3Rc1DragonLevels).filter(([level])=>+level<=r.等级).flatMap(([,x])=>x);
}
function bg3Rc1ArchitectKnown(a){
 const r=a?.职业等级?.地狱骑士;
 return r?.等级>=19&&/^(?:筑灭师|契约建筑师)(?:[（(]Architect of Ruin[）)])?$/u.test(r.子职??'');
}

function levelUpOptions(actor, name, catalog, rules, selectedSubclass = '') {
  actor=bg3ClassCanonicalActor(actor);
  selectedSubclass=bg3ClassCanonicalSubclass(name,selectedSubclass);
  const current = actor.职业等级[name];
  const level = (current?.等级 ?? (Object.keys(actor.职业等级).length ? 0 : actor.等级)) + 1;
  const progression = rules.classProgression[name];
  const subclasses = catalog.classes.find(item => levelClassName(item.name) === name)?.subclasses ?? [];
  const unlocked = subclasses.filter(row => {
    const rank = alpha2WorkshopUnlock(rules,name,row.name,actor);
    return rank !== null && level >= rank;
  });
  const currentName = current?.子职;
  const currentRank = alpha2WorkshopUnlock(rules,name,currentName,actor);
  const pendingSubclass = currentName && (currentRank === null || level < currentRank) ? { name:currentName,rank:currentRank } : null;
  const subclassNeeded = !currentName && unlocked.length > 0;
  const verifiedRows = rules?.subclassRequirements?.[name] ?? {};
  const subclassFirstUnlock = Boolean(currentName && Object.hasOwn(verifiedRows,currentName) &&
    currentRank !== null && (current?.等级 ?? 0) < currentRank && level >= currentRank);
  const subclassChoices = subclassNeeded ? unlocked : subclassFirstUnlock ? unlocked.filter(row => Object.hasOwn(verifiedRows,row.name)) : [];
  const pickedSubclass = subclassChoices.find(row => row.name === selectedSubclass)?.name;
  const activeSubclass = pickedSubclass || (currentName && !pendingSubclass ? currentName : '') || '';
  const subShort = levelClassName(activeSubclass);
  const subclassObj = subclasses.find(item => item.name === activeSubclass) ??
    subclasses.find(item => levelClassName(item.name) === subShort);
  const subProg = rules.subclassProgression?.[subShort];
  const extraClasses = subProg?.extraSpellClasses ?? [];
  const extraSpellMinLevel = subProg?.extraSpellMinLevel ?? 1;
  const extraSpellMaxLevel = subProg?.extraSpellMaxSpellLevel ?? 6;
  const available = [];
  const learnedMetamagic = unique(actor.已掌握法术与特性.filter(metamagicSpellName).map(name => name.split('（')[0])).length;
  const metamagicSlots = name === '术士' && level >= sorcererMetamagicLevel ? Math.max(0,(level >= 10 ? 4 : 2) - learnedMetamagic) : 0;
  for (const source of rules.spellsAndFeatures) {
    const variantManeuver=bg3WowPartyManeuver(source);
    if(variantManeuver&&(!bg3WowPartyManeuverGrant(level)||name!=='战士'||!bg3WowPartyFighter({...actor,职业等级:{...actor.职业等级,战士:{等级:level,子职:activeSubclass||current?.子职}}})))continue;
    const hunterSpell=bg3WowPartySpellItem(source);
    if(hunterSpell&&(name!=='游侠'||!bg3WowPartyHunter({...actor,职业等级:{...actor.职业等级,游侠:{等级:level,子职:activeSubclass||current?.子职||null}}},hunterSpell.minClassLevel)))continue;
    const meta = isMetamagic(source);
    const item = meta ? {...source,minClassLevel:sorcererMetamagicLevel,name:canonicalBg3Term(source.name)} : source;
    if (item.spellLevel >= 6 && name === '邪术师') {
      if (item.plainName && item.classes.includes(name) && bg3ArcanumRanks(level).includes(item.spellLevel) && !actor.已掌握法术与特性.some(spell=>bg3ArcanumNameRank(spell)===item.spellLevel)) available.push({...item,arcanum:true});
      continue;
    }
    if(name==='殉道者'&&item.spellLevel>0&&item.spellLevel>Math.min(5,Math.floor((level+3)/4)))continue;
    if(name==='女巫'&&item.category==='hex'&&actor.已掌握法术与特性.filter(x=>x.startsWith('巫咒：')).length>=(level>=17?7:level>=13?6:level>=9?5:level>=5?4:level>=2?3:2))continue;
    if(item.rc1Rule?.replyOnly)continue;
    if(item.rc1Special==='apoth-formula'&&name==='药剂师'&&level>=2*item.spellLevel-1){
      if(!actor.已掌握法术与特性.includes(item.name))available.push({...item,subclassBonus:true});continue;}
    if(name==='调查员'&&item.ritual&&item.classes.includes(name)&&item.spellLevel>0&&item.spellLevel<=6){
      if(level>=2*item.spellLevel-1&&!actor.已掌握法术与特性.includes(item.name))available.push({...item,subclassBonus:true});continue;}
    if ((item.spellLevel??0) >= 7 && bg3MaxTrackSpell(name,{等级:level,子职:activeSubclass},rules)<item.spellLevel) continue;
    if (item.minClassLevel > level || actor.已掌握法术与特性.includes(item.name) || (meta &&
        (!metamagicSlots || actor.已掌握法术与特性.some(known => metamagicSpellName(known) && known.split('（')[0] === item.name.split('（')[0])))) continue;
    if(!wow13CasterInvocationEligible(actor,item,level,rules))continue;
    if(item.id?.startsWith('rc1_rite_')){
      const cap=level>=14?3:level>=7?2:1;
      if(name!=='血猎手'||actor.已掌握法术与特性.filter(x=>/^(烈焰|冻结|风暴|死亡|神谕|轰鸣)血仪$/u.test(x)).length>=cap)continue;
    }
    if(item.rc1ArchitectFree)continue; // Fixed special charge; not a normal choice.
    if((name==='牧师'&&subShort==='巨龙领域')&&bg3Rc1DragonKnown({职业等级:{牧师:{等级:level,子职:activeSubclass}}}).includes(item.name))continue;
    if(item.rc1RepairsGranted){
     if(bg3Rc1RepairAccess(item,name,subShort,level,rules))available.push({...item,subclassExclusive:item.rc1RepairsGranted.some(g=>g.job===name&&g.subs?.includes(subShort))});
     continue;
    }
    if(item.rc1RepairsExtra&&bg3Rc1RepairAccess(item,name,subShort,level,rules)&&!item.classes.includes(name)){
     available.push({...item,subclassBonus:true});continue;
    }
    if(name==='地狱骑士'&&item.category!=='feature'&&Number.isInteger(item.spellLevel)){
      if(thirdpartyArchitectSpellGate(name,subShort,level)&&item.thirdpartyArchitectMinLevel&&level>=item.thirdpartyArchitectMinLevel)
        available.push({...item,minClassLevel:item.thirdpartyArchitectMinLevel,subclassExclusive:true});
      continue;
    }
    if(name==='武僧'&&subShort==='秘术宗'&&['cantrip','level1','level2plus'].includes(item.category)&&Number.isInteger(item.spellLevel)&&(!item.classes.includes('术士')||item.spellLevel>bg3MaxTrackSpell(name,{等级:level,子职:activeSubclass},rules)))continue;
    const exclusive = Boolean(item.subclasses?.length);
    if(bg3ThirdpartyAdapted(actor)&&name==='邪术师'&&subShort==='咒剑宗主'&&level>=3&&['shield','wrathful_smite','cone_of_cold'].includes(item.id)) {available.push({...item,subclassBonus:true,thirdpartyXgeExpansion:true});continue;}
    if (item.classes.includes(name) && (!exclusive || item.subclasses.includes(subShort))) {
      available.push(exclusive ? { ...item, subclassExclusive:true } : item);
    } else if (!exclusive && ['cantrip','level1','level2plus'].includes(item.category) && Number.isInteger(item.spellLevel) && level >= extraSpellMinLevel && item.spellLevel <= extraSpellMaxLevel &&
      (subShort!=='秘术宗'||item.spellLevel===0||item.spellLevel<=bg3MaxTrackSpell(name,{等级:level,子职:activeSubclass},rules)) && item.classes.some(spellClass => extraClasses.includes(spellClass))) {
      available.push({ ...item, subclassBonus:true });
    }
  }
  const priority = item => item.subclassExclusive ? 2 : item.subclassBonus ? 1 : 0;
  available.sort((a,b) => priority(b) - priority(a) || b.minClassLevel - a.minClassLevel);
  const seen = new Set();
  const availableSpells = available.filter(item => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
  const multiclassSkills = !current && Object.keys(actor.职业等级).length ? progression?.multiclassSkillGrant ?? 0 : 0;
  const baseExpertise = progression?.expertiseGrantByLevel?.[level] ?? (progression?.expertiseLevels?.includes(level) ? 2 : 0);
  return { level, current, subclasses:subclassChoices, subclassFirstUnlock, subclassNeeded, availableSpells, activeSubclass, pendingSubclass, metamagicSlots,
    subclassSummary:subclassObj?.summary ?? '', subclassNote:subProg?.note ?? '', recommendedFeats:subProg?.recommendedFeats ?? [],
    skillGrant:multiclassSkills + (subProg?.skillGrantByLevel?.[level] ?? 0),
    expertise:baseExpertise + (subProg?.expertiseGrantByLevel?.[level] ?? 0),
    asi:progression?.asiLevels?.includes(level) ?? [4,8,12].includes(level), epicBoon:progression?.epicBoonLevels?.includes(level) ?? false, fixedFeatures:[...(progression?.fixedFeaturesByLevel?.[level]??[]),...(subProg?.rc1Class===name?(subProg?.fixedFeaturesByLevel?.[level]??[]):[]),...(bg3ThirdpartyAdapted(actor)&&name==='法师'&&subShort==='魔法飞弹学派'&&level===3&&!actor.已掌握法术与特性.includes('魔法飞弹')?['魔法飞弹']:[])] };
}

function workshopBoonOptions(actor,rules) {
  return (rules.workshopEpics ?? []).filter(item =>
    !actor.已选专长.some(name=>featShortName(name) === featShortName(item.name)) &&
    item.attributeOptions.some(key=>Number.isInteger(actor.六维属性[key]) && actor.六维属性[key] < 30));
}
function settleWorkshopBoon(actor,selection,options,rules,abilities,skills) {
  if (!options.epicBoon || selection.asiMode !== 'epicBoon') throw new Error('本次升级不能获得传奇恩惠。');
  const item = workshopBoonOptions(actor,rules).find(row=>row.id === selection.epicBoon);
  if (!item) throw new Error('请选择一项尚未掌握的传奇恩惠。');
  const key = selection.boonAbility;
  if (!item.attributeOptions.includes(key) || !Number.isInteger(abilities[key]) || abilities[key] >= 30)
    throw new Error('请选择此恩惠允许提升的一项属性（最高 30）。');
  if (item.effects?.skillExpertise) {
    const selected = selection.boonExpertise;
    if (!rules.skills.some(skill=>skill.name === selected) || skills[selected] === 2)
      throw new Error('请选择一项尚未具有专精的技能。');
    for (const {name} of rules.skills) skills[name] = name === selected ? 2 : Math.max(1,skills[name] ?? 0);
  }
  return {feat:item.name,abilities:{...abilities,[key]:abilities[key]+1},skills,
    bonusMaxHp:item.effects?.maxHp ?? 0};
}
function renderWorkshopBoon(panel,actor) {
  const list = workshopBoonOptions(actor,levelRules);
  panel.append(levelDropdown('传奇恩惠',[['','请选择'],...list.map(item=>[item.id,item.name])],
    levelSelection.epicBoon,value=>{
      levelSelection.epicBoon=value; levelSelection.boonAbility=''; levelSelection.boonExpertise='';
      refreshWorkshop(); getLevel('level-boon').focus();
    },'level-boon'));
  const item = list.find(row=>row.id === levelSelection.epicBoon);
  if (!item) return;
  for (const line of item.summary.split('\n').filter(Boolean)) panel.append(levelNode('p',line));
  panel.append(levelDropdown('属性 +1（最高 30）',[['','请选择'],...item.attributeOptions
    .filter(key=>actor.六维属性[key]<30).map(key=>[key,key+' · '+actor.六维属性[key]])],
    levelSelection.boonAbility,value=>{levelSelection.boonAbility=value;},'level-boon-ability'));
  if (item.effects?.skillExpertise) {
    const already=featSkillRanks([...actor.技能熟练,...levelSelection.expertise.map(name=>name+'（专精）')]);
    panel.append(levelDropdown('选择一项专精',[['','请选择'],...levelRules.skills.map(skill=>skill.name)
      .filter(name=>already[name]!==2).map(name=>[name,name])],
      levelSelection.boonExpertise,value=>{levelSelection.boonExpertise=value;},'level-boon-expertise'));
  }
}
function newLevelSelection(name = '') {
  return { name, subclass:'', spells:[], customSpell:'', skills:[], expertise:[], asiMode:'', abilityChanges:{}, feat:'', featChoices:{}, epicBoon:'', boonAbility:'', boonExpertise:'' };
}

function addMilestone(actor, rules) {
  const xp = actor.经验 ?? baseExperience();
  const level = actor.等级 ?? 1;
  if (level + xp.可用升级 >= growthLevelLimit(rules)) throw new Error('可用升级已达到 ' + growthLevelLimit(rules) + ' 级上限。');
  const pending = xp.可用升级 + 1;
  return { ...actor, 经验:{ ...xp, 可用升级:pending, 升级所需经验:xpThreshold(level + pending,rules) } };
}

function recommendLevelUp(entry, actor, rule, catalog, rules) {
  const original = rules.originProgressionPlans[entry.origin];
  const name = original?.className ?? Object.keys(actor.职业等级)[0];
  if (!name || !levelCareerOptions(actor,rule,catalog,rules).some(item => item.name === name && !item.blocked)) return null;
  const { subclasses, subclassFirstUnlock, activeSubclass } = levelUpOptions(actor,name,catalog,rules);
  const pick = newLevelSelection(name);
  pick.subclass = subclassFirstUnlock ? activeSubclass : (subclasses.find(item => item.name === original?.subclass)?.name ?? subclasses[0]?.name ?? '');
  const option = levelUpOptions(actor,name,catalog,rules,pick.subclass);
  const suggested = original?.spellsByLevel[option.level];
  pick.spells = option.availableSpells.filter(item => suggested ? suggested.includes(item.id) : item.minClassLevel === option.level)
    .filter(item => !isMetamagic(item) && !item.thirdpartyXgeExpansion).slice(0,suggested?.length ?? 3).map(item => item.id);
  if (option.metamagicSlots) {
    const background = entry.actor.背景与特长 ?? '';
    const meta = option.availableSpells.filter(isMetamagic).sort((a,b) =>
      Number(background.includes(b.name.split('（')[0])) - Number(background.includes(a.name.split('（')[0])));
    pick.spells.push(...meta.slice(0,option.metamagicSlots).map(item => item.id));
  }
  if (option.epicBoon && !option.asi) return null;
  if (option.asi) {
    const priorities = unique([...(original?.primaryAbilities ?? Object.keys(rules.classProgression[name]?.multiclassPrereqs?.allOf ?? {})),...levelAbilities]);
    const first = priorities.find(key => actor.六维属性[key] <= 18);
    const single = priorities.filter(key => actor.六维属性[key] < 20).slice(0,2);
    if (first || single.length === 2) {
      pick.asiMode = 'ability';
      pick.abilityChanges = first ? { [first]:2 } : Object.fromEntries(single.map(key => [key,1]));
    } else {
      pick.asiMode = 'feat';
      const order = unique([...(original?.recommendedFeats ?? []),...option.recommendedFeats,...rules.featsCatalog.map(item => item.id)]);
      pick.feat = order.map(id => rules.featsCatalog.find(item => item.id === id)?.name)
        .find(feat => feat && !actor.已选专长.some(name => featShortName(name) === featShortName(feat))) ?? '';
    }
  }
  return pick;
}

function completeLevelUp(entry, selection, rule, catalog, rules) {
  selection={...selection,subclass:bg3ClassCanonicalSubclass(selection.name,selection.subclass)};
  const actor = workingLevelActor(entry,rules);
  if (!actor.经验.可用升级 || actor.等级 >= growthLevelLimit(rules)) throw new Error('当前没有可用升级。');
  const career = levelCareerOptions(actor,rule,catalog,rules).find(item => item.name === selection.name);
  if (!career || career.blocked) throw new Error(career?.note || '请选择职业。');
  const options = levelUpOptions(actor,selection.name,catalog,rules,selection.subclass);
  if(selection._respec&&selection.subclass&&/破誓/u.test(selection.subclass)&&!bg3HasRespecOath(actor))throw Error('当前没有既成破誓事实。');
  if ((options.subclassNeeded || (selection.subclass && selection.subclass !== options.current?.子职)) && !options.subclasses.some(item => item.name === selection.subclass)) throw new Error('只能在首次解锁时选择达到本职门槛的子职。');
  const chosenSpells = unique(selection.spells).map(id => options.availableSpells.find(item => item.id === id));
  const customSpell = canonicalBg3Term(selection.customSpell.trim());
  const catalogSpell = rules.spellsAndFeatures.find(item => canonicalBg3Term(item.name) === customSpell || item.plainName === customSpell ||
    (isMetamagic(item) && item.name.split('（')[0] === customSpell));
  if (chosenSpells.some(item => !item) || (catalogSpell && !options.availableSpells.some(item => item.id === catalogSpell.id)))
    throw new Error('法术或战技尚未达到职业等级门槛，或已经掌握。');
  if (customSpell && !catalogSpell && /〔秘法奥秘〕|[7-9七八九]\s*环/u.test(customSpell)) throw new Error('高环法术与秘法奥秘须从法表选择。');
  if(selection.name==='邪术师'&&bg3ThirdpartyAdapted(actor)&&levelClassName(options.activeSubclass)==='咒剑宗主'){
    const acquisitions=[...chosenSpells,...(catalogSpell?[options.availableSpells.find(x=>x.id===catalogSpell.id)]:[])];
    if(acquisitions.some(x=>x?.thirdpartyXgeExpansion)&&bg3ThirdpartyHexKnownCount(actor,rules,acquisitions)>bg3ThirdpartyHexKnownLimit(options.level))throw new Error('咒剑宗主拓展法术占用普通邪术师习得名额；当前选择超出该本职等级的法术总量。');
  }

  if(thirdpartyArchitectSpellGate(selection.name,levelClassName(options.activeSubclass),options.level)) thirdpartyCheckArchitectLearn(actor,options,rules,[...chosenSpells,catalogSpell]);

  if(selection.name==='游侠'&&[...chosenSpells,catalogSpell].some(bg3WowPartySpellItem)){
    const caps=[0,2,3,4,5,6,6,7,7,9,9,10,10,11,11,12,12,14,14,15,15];
    const eligible=new Set(rules.spellsAndFeatures.filter(s=>s.spellLevel>0&&s.classes.includes('游侠')&&!s.subclasses?.length).map(s=>s.name));
    const chosen=new Set([...actor.已掌握法术与特性,...chosenSpells.map(x=>x.name),catalogSpell?.name].filter(n=>eligible.has(n)));
    if(chosen.size>caps[options.level])throw Error('魔兽猎人法术占用游侠的正常准备名额。此档案已超出该本职等级的配额。');
  }
  const wowPicked=[...new Map([...chosenSpells,...(catalogSpell?[catalogSpell]:[])].filter(x=>x?.category==='invocation'&&x.classes.includes('邪术师')).map(x=>[x.id,x])).values()];
  if(wowPicked.some(x=>String(x.id).startsWith('wow13_'))&&wow13CasterKnownInvocationCount(actor,rules)+wowPicked.length>wow13CasterInvocationCap(options.level,rules.classProgression?.邪术师?.startingLimits?.invocation))throw new Error('魔能祈唤超过当前邪术师本职等级名额。');
  const arcanumChoices=new Map([...chosenSpells,...options.availableSpells.filter(item=>item.id===catalogSpell?.id)].filter(item=>item.arcanum).map(item=>[item.id,item]));
  if(new Set([...arcanumChoices.values()].map(item=>item.spellLevel)).size!==arcanumChoices.size) throw new Error('每环只能选择一种秘法奥秘。');

  if(selection.name==='战士'&&bg3WowPartyFighter({...actor,职业等级:{...actor.职业等级,战士:{等级:options.level,子职:options.activeSubclass||options.current?.子职}}})){
    const picked=new Set([...chosenSpells,catalogSpell].filter(m=>m?.school==='战技'&&m?.cost?.includes('卓越骰')).map(m=>m.id));
    if(picked.size>bg3WowPartyManeuverGrant(options.level))throw Error('战技必须占用本职3、7、10、15级的正常战技名额。');
  }
  const pickedRites=[...chosenSpells,catalogSpell].filter(x=>x?.id?.startsWith('rc1_rite_'));
  if(pickedRites.length){
    const cap=options.level>=14?3:options.level>=7?2:1;
    const prior=actor.已掌握法术与特性.filter(n=>/^(烈焰|冻结|风暴|死亡|神谕|轰鸣)血仪$/u.test(n));
    if(selection.name!=='血猎手'||new Set([...prior,...pickedRites.map(x=>x.name)]).size>cap)throw Error('猩红仪式不得超过血猎手本职等级允许的学习数。');
  }
  const selectedMetamagic = new Set([...chosenSpells.filter(isMetamagic).map(item => item.id),
    ...(catalogSpell && isMetamagic(catalogSpell) ? [catalogSpell.id] : [])]);
  if (selectedMetamagic.size > options.metamagicSlots ||
      (metamagicSpellName(customSpell) && !catalogSpell)) throw new Error('请选择本级配额内的超魔法。');
  const skills = unique(selection.skills);
  const expertise = unique(selection.expertise);
  const known = new Set(rules.skills.map(skill => skill.name));
  const previousSkills = new Set(actor.技能熟练.map(skill => skill.replace(/（专精）$/,'')));
  if (skills.length > options.skillGrant || expertise.length > options.expertise ||
    skills.some(skill => !known.has(skill) || previousSkills.has(skill)) ||
    expertise.some(skill => !known.has(skill) || (!previousSkills.has(skill) && !skills.includes(skill)) ||
      actor.技能熟练.includes(skill + '（专精）'))) throw new Error('请选择合规的技能熟练或专精。');

  let abilities = { ...actor.六维属性 };
  let nextSkills = featSkillRanks([...actor.技能熟练, ...skills, ...expertise.map(skill => skill + '（专精）')]);
  let featSpells = [];
  let feat = '';
  let boonMaxHp = 0;
  if (options.epicBoon && selection.asiMode === 'epicBoon') {
    const boon=settleWorkshopBoon(actor,selection,options,rules,abilities,nextSkills);
    ({feat,abilities,skills:nextSkills,bonusMaxHp:boonMaxHp}=boon);
  } else if (options.asi || options.epicBoon) {
    if (options.asi && selection.asiMode === 'ability') {
      const entries = Object.entries(selection.abilityChanges).filter(([,count]) => count !== 0);
      if (![[2],[1,1]].some(pattern => JSON.stringify(pattern) === JSON.stringify(entries.map(([,count]) => count))) ||
        entries.some(([key,count]) => !levelAbilities.includes(key) || abilities[key] + count > 20))
        throw new Error('请选择一项 +2 或两项各 +1，提升后的属性不可超过 20。');
      for (const [key,count] of entries) abilities[key] += count;
    } else if (selection.asiMode === 'feat') {
      feat = selection.feat.trim();
      if ((rules.workshopEpicNames ?? []).some(name => featShortName(name) === featShortName(feat))) throw new Error('传奇恩惠必须通过专用选项获取。');
      if (!feat || actor.已选专长.some(name => featShortName(name) === featShortName(feat))) throw new Error('请选择一项尚未掌握的专长。');
      const item = rules.featsCatalog.find(item => featShortName(item.name) === featShortName(feat));
      if (options.epicBoon && !item) throw new Error('请选择专长库中已有的选项。');
      if (item) {
        if(!bg3WowPartyMonkFeatAllowed(item,abilities,actor.等级+1))throw Error('此专长要求达到总等级4，且原始敏捷、感知均至少13。');
        if(item.minCharacterLevel&&actor.等级+1<item.minCharacterLevel)throw new Error('角色等级未达到此专长前置。');
        const choice = selection.featChoices?.[item.id] ?? {};
        const missing = missingFeatChoice(rules,item.id,choice,abilities,nextSkills);
        if (missing) throw new Error(`「${item.name}」还未选完。${missing}`);
        const effects = featEffects(rules,[item.id],{ [item.id]:choice },abilities,nextSkills);
        abilities = effects.abilities;
        nextSkills = effects.skills;
        featSpells = effects.spells;
        [feat] = effects.names;
      }
    } else throw new Error(options.epicBoon ? '请选择传奇恩惠或适用专长。' : '请在属性提升与专长之间选择一项。');
  } else if (selection.asiMode === 'epicBoon') throw new Error('该职业等级没有传奇恩惠授予。');

  const classes = { ...actor.职业等级, [selection.name]:{
    等级:options.level, 子职:options.activeSubclass || options.current?.子职 || null,
  } };
  const level = actor.等级 + 1;
  const pending = actor.经验.可用升级 - 1;
  const learned = unique([...options.fixedFeatures, ...chosenSpells.map(item => item.name+(item.arcanum?bg3ArcanumSuffix:'')),
    ...(customSpell ? [catalogSpell ? canonicalBg3Term(catalogSpell.name)+(arcanumChoices.has(catalogSpell.id)?bg3ArcanumSuffix:'') : customSpell] : []), ...featSpells]);
  const summary = careerSummary(classes);
  const upgraded = { ...actor, 等级:level, 职业等级:classes,
    ...upgradedCombatStats({...actor,已掌握法术与特性:[...actor.已掌握法术与特性,...learned]},selection.name,classes,abilities,feat,rules),
    经验:{ ...actor.经验, 可用升级:pending, 升级所需经验:xpThreshold(level+pending,rules) },
    六维属性:abilities, 技能熟练:Object.entries(nextSkills).map(([name,rank]) => rank === 2 ? name + '（专精）' : name),
    已掌握法术与特性:unique([...actor.已掌握法术与特性,...learned]), 已选专长:[...actor.已选专长,...(feat ? [feat] : [])],
  };
  if (boonMaxHp) {
    upgraded.生命值.最大+=boonMaxHp;
    if (upgraded.规则生命上限 !== undefined) upgraded.规则生命上限+=boonMaxHp;
  }
  if (entry.id === 'player') upgraded.职业与子职 = summary;
  const newSubclass = options.subclasses.length && options.subclassSummary;
  const exclusive = new Map(options.availableSpells.filter(item => item.subclassExclusive).map(item => [item.name,item.summary]));
  const signature = learned.filter(name => exclusive.has(name)).map(name => `${name}（${exclusive.get(name)}）`);
  const otherLearned = learned.filter(name => !exclusive.has(name));
  const note = `${entry.name} 升至 ${level} 级（${summary}）` +
    (newSubclass ? `（子职机制：${newSubclass}）` : '') +
    (learned.length ? '，习得' + [...signature, ...otherLearned].join('、') : '') + (feat ? '，专长：' + feat : '') + '。';
  const gainedSkills=Object.fromEntries(Object.entries(nextSkills).filter(([key,rank])=>rank>(featSkillRanks(actor.技能熟练)[key]??0)));
  const sourced=bg3RecordCareerGrant(bg3KnownFirstBuild(actor,catalog,rules,entry.origin),upgraded,{className:selection.name,fixed:options.fixedFeatures??[],learned:[...chosenSpells.map(x=>x.name+(x.arcanum?bg3ArcanumSuffix:'')),...(customSpell?[catalogSpell?canonicalBg3Term(catalogSpell.name)+(arcanumChoices.has(catalogSpell.id)?bg3ArcanumSuffix:''):customSpell]:[])],featSpells,feat,skills:gainedSkills});
  const styled=bg3RespecStyleGrant(sourced,selection.name,selection.style,selection.name+':'+options.level);
  return { actor:withCombatHealth(bg3Race.sync(bg3RetainDormantScribes(styled,rules),actor),entry.id === 'player' ? '生命状态' : '状态'), note };
}

// The ledger records stable *sources* independently of projected display names.
const bg3RespecAbilities=['力量','敏捷','体质','智力','感知','魅力'];
const bg3RespecFields=['已掌握法术与特性','技能熟练','已选专长'];
const bg3CareerSources=new Set(['初始职业','后续兼职','子职','职业等级','专长','属性提升','职业专精','战斗风格','职业选择能力','法术学习','职业常备法术']);
const bg3SourceKinds=new Set([...bg3CareerSources,'种族','亚种','出身','法术抄录','装备','消耗品永久增益','剧情永久奖励','临时状态','神话道途接口','DM额外授予','来源待定']);
const bg3LedgerField='能力来源';
const bg3Own=(obj,key)=>Object.hasOwn(obj??{},key);
const bg3Clone=x=>structuredClone(x);
const bg3SkillName=name=>name.replace(/（专精）$/u,'');
const bg3SkillRank=name=>name.endsWith('（专精）')?2:1;
const bg3Sources=(actor)=>Array.isArray(actor?.[bg3LedgerField]?.entries)?actor[bg3LedgerField].entries:[];
function bg3AddSource(actor,field,name,kind,id,amount=1){
 if(![...bg3RespecFields,'六维属性'].includes(field)||!bg3SourceKinds.has(kind)||typeof name!=='string'||!name.trim()||
    typeof id!=='string'||!id.trim()||id.length>240||name.length>240||!Number.isSafeInteger(amount)||!amount||
    (field==='六维属性'?!bg3RespecAbilities.includes(name)||Math.abs(amount)>30:field==='技能熟练'?![1,2].includes(amount):amount!==1))throw new Error('能力来源凭据无效。');
 const row={field,name,kind,id,amount};
 const existing=bg3Sources(actor);
 if(existing.some(x=>x.field===field&&x.name===name&&x.kind===kind&&x.id===id&&x.amount===amount))return actor;
 if(existing.length>=1200)throw new Error('能力来源账本超过存档容量。');
 return {...actor,[bg3LedgerField]:{...actor[bg3LedgerField],version:1,entries:[...existing,row]}};
}
function bg3RemoveSource(actor,kind,id){
 const ledger=actor?.[bg3LedgerField];if(!ledger)return actor;
 const removed=ledger.entries.filter(x=>x.kind===kind&&x.id===id);
 if(!removed.length)return actor;
 const entries=ledger.entries.filter(x=>!removed.includes(x));
 const next={...actor,[bg3LedgerField]:{...ledger,entries}};
 for(const field of bg3RespecFields){
  const names=new Set(removed.filter(x=>x.field===field).map(x=>x.name));
  if(!names.size)continue;
  const same=entries.filter(x=>x.field===field);
  const normalized=field==='技能熟练'?bg3SkillName:x=>x;
  const base=(actor[field]??[]).filter(name=>!names.has(normalized(name)));
  for(const name of names){
   const left=same.filter(x=>x.name===name);
   if(left.length)base.push(name+(field==='技能熟练'&&left.some(x=>x.amount===2)?'（专精）':''));
  }
  next[field]=base;
 }
 for(const {field,name,amount} of removed)if(field==='六维属性')
  next.六维属性={...next.六维属性,[name]:next.六维属性[name]-amount};
 return next;
}
function bg3CarryUnmapped(actor){
 let next=actor;
 for(const field of bg3RespecFields)for(const v of actor[field]??[]){
  const name=field==='技能熟练'?bg3SkillName(v):v, amount=field==='技能熟练'?bg3SkillRank(v):1;
  if(!bg3Sources(next).some(x=>x.field===field&&x.name===name&&x.amount>=amount)){
   next=bg3AddSource(next,field,name,'来源待定','legacy-unattributed',amount);
  }
 }
 return next;
}
function bg3SeedActor(actor,baseAbilities,grants=[]){
 let out={...actor,[bg3LedgerField]:{version:1,entries:[],baseAbilities:bg3Clone(baseAbilities)}};
 for(const row of grants)out=bg3AddSource(out,row.field,row.name,row.kind,row.id,row.amount);
 return bg3CarryUnmapped(out);
}
function bg3RecordCareerGrant(before,after,grant){
 let out={...after,[bg3LedgerField]:bg3CarryUnmapped(before)[bg3LedgerField]};
 if(!out[bg3LedgerField])return after;
 const className=grant.className, classRank=after.职业等级?.[className]?.等级??1;
 const careerId=className+':'+classRank; const featId=grant.featId??careerId;
 for(const name of grant.fixed??[])out=bg3AddSource(out,'已掌握法术与特性',name,'职业等级',careerId);
 for(const [kind,names] of [['法术学习',grant.learned],['专长',grant.featSpells]])
  for(const name of names??[])out=bg3AddSource(out,'已掌握法术与特性',name,kind,kind==='专长'?featId:careerId);
 if(grant.feat)out=bg3AddSource(out,'已选专长',grant.feat,'专长',featId);
 for(const [skill,rank] of Object.entries(grant.skills??{}))
  out=bg3AddSource(out,'技能熟练',skill,grant.feat?'专长':'职业选择能力',grant.feat?featId:careerId,rank);
 for(const key of bg3RespecAbilities){
  const amount=after.六维属性[key]-before.六维属性[key];
  if(amount)out=bg3AddSource(out,'六维属性',key,grant.feat?'专长':'属性提升',grant.feat?featId:careerId,amount);
 }
 return bg3CarryUnmapped(out);
}
function bg3NonCareerSnapshot(actor){
 const normalized=bg3CarryUnmapped(actor),ledger=normalized[bg3LedgerField], entries=bg3Sources(normalized)
  .filter(x=>!bg3CareerSources.has(x.kind)||(x.kind==='专长'&&x.id.startsWith('opening:')))
  // An absent temporary/mod/equipment display item is not automatically re-awarded.
  .filter(x=>x.field==='六维属性'||x.kind==='法术抄录'||(actor[x.field]??[]).some(n=>(x.field==='技能熟练'?bg3SkillName(n):n)===x.name));
 const statOffsets={};
 for(const key of bg3RespecAbilities){
  const base=ledger?.baseAbilities?.[key];
  const all=(ledger?.entries??[]).filter(x=>x.field==='六维属性'&&x.name===key);
  statOffsets[key]=Number.isInteger(base)?(actor.六维属性[key]-base-all.reduce((sum,x)=>sum+x.amount,0)):0;
 }
 return {entries,statOffsets};
}
function bg3Projection(ledger,field){
 const relevant=ledger.filter(x=>x.field===field), byName=new Map();
 for(const x of relevant)byName.set(x.name, Math.max(byName.get(x.name)??0,x.amount));
 return [...byName].map(([name,amount])=>name+(field==='技能熟练'&&amount===2?'（专精）':''));
}
function bg3RespecSharedResource(original,next,savedMissing={},savedVisible={},group=name=>name){
 const entries=Object.entries(next??{}),deficits={...savedMissing},visible={};
 for(const [name,row] of Object.entries(original??{}))if(Number.isInteger(row?.上限)&&Number.isInteger(row?.剩余)){
  const key=group(name), used=Math.max(0,row.上限-row.剩余);
  const prior=bg3Own(savedMissing,key)?savedMissing[key]:used;
  const priorVisible=bg3Own(savedVisible,key)?savedVisible[key]:used;
  deficits[key]=Math.max(0,prior+used-priorVisible);
 }
 return {values:Object.fromEntries(entries.map(([name,row])=>{
  const key=group(name),old=bg3Own(deficits,key)?deficits[key]:0;
  visible[key]=Math.min(row.上限,old);
  return [name,{...row,剩余:Math.max(0,row.上限-old)}];
 })),defs:deficits,visible};
}
function bg3FinalStillKnowsFocus(actor, entry, specRoutes) {
 const names=[entry.zh,entry.en];
 // A directly retained spell (e.g. race or DM separate grant) still holds.
 if((actor?.已掌握法术与特性??[]).some(x=>typeof x==='string'&&names.some(n=>x===n||x.startsWith(n+'（')||x.startsWith(n+' ('))))return true;
 if(![5302,5318].includes(entry.uid))return true; // Do not remove unmodeled routes.
 const career=r22aSpecClass(actor,entry.uid,specRoutes);
 if(!career||career.等级<entry.rank)return false;
 if(entry.branch===null)return true;
 const choice=actor.玩家职业专精;
 if(entry.uid===5318)return choice?.恶魔猎手===entry.branch;
 const rune=choice?.黑锋符文;
 return rune?.符文===entry.branch&&['主手','副手'].includes(rune?.栏位)&&
  Boolean(wow13RuneItem(actor,rune));
}
function bg3FinalPruneFocus(before,after, rows, specRoutes) {
 const focus=before?.专注;
 if(!focus?.名称||after?.专注?.名称!==focus.名称||focus.来源!==focus.名称||
    focus.结束条件!=='最长1分钟；停止专注、专注被打断或另起专注即止')return after;
 const entry=rows.find(x=>[x.zh,x.en].includes(focus.名称));
 if(!entry||!bg3FinalStillKnowsFocus(before,entry,specRoutes)||bg3FinalStillKnowsFocus(after,entry,specRoutes))return after;
 return {...after,专注:null};
}
const bg3ClassFocusRows=[{"uid":5302,"rank":3,"zh":"吸血鬼之血","en":"Vampiric Blood","branch":"鲜血"},{"uid":5318,"rank":5,"zh":"眼棱","en":"Eye Beam","branch":"浩劫"}];
function bg3FinishRespec(actor,preview,{rules,actorId='player',gear}={},api){
 const visibleMissing=Math.max(0,(actor.生命值?.最大??1)-(actor.生命值?.当前??1));
 const newHp=preview.生命值,oldHp=actor.生命值??{最大:actor.规则生命上限??newHp.最大,临时:0};
 const originalRuleMax=actor.规则生命上限??oldHp.最大;
 // Preserve non-equipment adjustments and replace only the old equipment HP contribution.
 // A legacy save without a known base max keeps its original treatment.
 const rebuiltGearActor={...actor,六维属性:preview.六维属性,职业等级:preview.职业等级};
 const gearHpDelta=Number.isFinite(actor.规则生命上限)?gear13HpBonus(rebuiltGearActor)-gear13HpBonus(actor):0;
 const hpAdjustment=oldHp.最大-originalRuleMax+gearHpDelta;
 const maximum=Math.max(1,newHp.最大+hpAdjustment), oldLedger=actor[bg3LedgerField];
 const upkeep=oldLedger?.debt;
 const missing=Math.max(0,(upkeep?.hp??visibleMissing)+visibleMissing-(upkeep?.visibleMissing??visibleMissing));
 const slots=bg3RespecSharedResource(actor.法术位,preview.法术位,upkeep?.slots,upkeep?.visibleSlots,name=>name.startsWith('契约法术位')?'契约法术位':name);
 const pools=bg3RespecSharedResource(actor.职业资源,preview.职业资源,upkeep?.pools,upkeep?.visiblePools);
 const allowedKeep=Object.fromEntries(Object.entries(actor.职业资源??{}).filter(([name])=>
    !bg3Own(preview.职业资源,name)&&!api.isCareerPool(name,rules,actor)));
 const guardedPools={...allowedKeep,...pools.values};
 // Start from the real sheet; copy only validated rebuilt mechanical fields.
 const next={...actor,职业等级:preview.职业等级,等级:actor.等级,六维属性:preview.六维属性,
  技能熟练:preview.技能熟练,已掌握法术与特性:preview.已掌握法术与特性,已选专长:preview.已选专长,

  生命值:{...newHp,最大:maximum,当前:oldHp.当前===0?0:Math.max(1,maximum-missing),临时:oldHp.临时??0},
  规则生命上限:preview.规则生命上限,法术位:slots.values,职业资源:guardedPools,
  [bg3LedgerField]:{...preview[bg3LedgerField],debt:{slots:slots.defs,pools:pools.defs,visibleSlots:slots.visible,visiblePools:pools.visible,hp:missing,visibleMissing:oldHp.当前===0?maximum:Math.min(maximum-1,missing)}},
  经验:actor.经验};

 if(actorId==='player') next.职业与子职=api.summary(preview.职业等级);
 if(actor.玩家职业专精) next.玩家职业专精=api.specialisms(actor,preview);
 if(gear) Object.assign(next,api.armor(actor,next,gear));
 const status=actorId==='player'?'生命状态':'状态';
 return oldHp.当前===0?{...next,[status]:actor[status]}:api.health(next,status);
}






const bg3RespecStyles=[
 {id:'archery',name:'箭术'}, {id:'defense',name:'防御'}, {id:'dueling',name:'决斗'},
 {id:'great_weapon',name:'巨武器战斗'}, {id:'protection',name:'保护'}, {id:'two_weapon',name:'双武器战斗'}
];
function bg3RespecStyleOptions(className,rank,subclass=''){
 if(className==='地狱骑士'&&rank===2)return ['傲慢','蛮横','无阻','欺诈','轻盈','无拘'].map((name,i)=>({id:'illrigger_mastery_'+i,name:name+'（战斗精通）'}));
 const clsAllowed=className==='战士'&&(rank===1||rank===10&&subclass==='冠军勇士')?null:
  className==='游侠'&&rank===2?['archery','defense','dueling','two_weapon']:
  className==='圣武士'&&rank===2?['defense','dueling','great_weapon','protection']:false;
 return clsAllowed===false?[]:bg3RespecStyles.filter(row=>!clsAllowed||clsAllowed.includes(row.id));
}
function bg3RespecStyleName(row){return '战斗风格：'+row.name;}
function bg3RespecStyleGrant(actor,name,style,ref){
 if(!style)return actor;
 const current=actor.职业等级[name], rows=bg3RespecStyleOptions(name,current.等级,current.子职);
 const row=rows.find(x=>x.id===style);
 if(!row)throw Error('当前本职业等级没有这项战斗风格。');
 const label=bg3RespecStyleName(row);
 if(actor.已掌握法术与特性.includes(label))throw Error('请另选一项尚未掌握的战斗风格。');
 return bg3AddSource({...actor,已掌握法术与特性:[...actor.已掌握法术与特性,label]},
  '已掌握法术与特性',label,'战斗风格',ref);
}
function bg3OpeningFeatOptions(actor,rules){
 const options=(rules.featsCatalog??[]).filter(x=>Number.isSafeInteger(x.cost)&&x.cost>=0);
 const currency=actor?.能力来源?.openingFeatBudget;
 const current=bg3Sources(actor).filter(row=>row.field==='已选专长'&&row.kind==='专长'&&row.id.startsWith('opening:'));
 if(currency)return {maxCount:currency.count,maxCost:currency.cost,ancestryDiscount:currency.ancestryDiscount,current,options};
 const match=current.map(row=>options.find(feat=>feat.id===row.id.slice(8)||featShortName(feat.name)===featShortName(row.name)));
 return {maxCount:match.filter(Boolean).length,maxCost:match.reduce((x,y)=>x+(y?.cost??0),0),ancestryDiscount:false,current,options};
}
function bg3RetainDormantScribes(actor,rules){
 const entries=bg3Sources(actor),known=new Set((actor.已掌握法术与特性??[]));
 const wiz=actor.职业等级?.法师?.等级??0;
 for(const source of entries.filter(row=>row.field==='已掌握法术与特性'&&row.kind==='法术抄录')){
  const spell=(rules.spellsAndFeatures??[]).find(x=>(x.id===source.id||x.name===source.name)&&x.name===source.name);
  const valid=Boolean(wiz&&spell?.classes?.includes('法师')&&Number.isInteger(spell.spellLevel)&&spell.spellLevel>=1&&spell.spellLevel<=Math.min(9,Math.ceil(wiz/2)));
  const other=entries.some(row=>row.field===source.field&&row.name===source.name&&row.kind!=='法术抄录');
  if(valid)known.add(source.name);
  else if(!other)known.delete(source.name);
 }
 return {...actor,已掌握法术与特性:[...known]};
}
function bg3ReconcileRespecSpecialisms(actor,preview,selected,gear){
 const keep=bg3RespecAPI.specialisms(actor,preview);
 for(const key of Object.keys(selected??{}))if(!['恶魔猎手','黑锋符文'].includes(key))throw Error('未知的职业专精。');
 if(selected?.恶魔猎手){
  if(!r22aSpecClass(preview,5318,r22aSpecRoutes)||!r22aSpecOptions[5318].labels.includes(selected.恶魔猎手))
   throw Error('请选择实际已解锁的恶魔猎手专精。');
  keep.恶魔猎手=selected.恶魔猎手;
 }
 if(selected?.黑锋符文){
  const {符文,栏位}=selected.黑锋符文;
  const worn=gearUi130RuneRow(actor,栏位);
  if(!r22aSpecClass(preview,5302,r22aSpecRoutes)||!r22aSpecOptions[5302].labels.includes(符文)||
    !['主手','副手'].includes(栏位)||!r22aRuneIdentity(worn)||!r22aWornMelee(worn))throw Error('黑锋符文需要实际装备的已知近战武器。');
  keep.黑锋符文={符文,栏位,武器:r22aRuneIdentity(worn),角色等级:preview.等级};
 }
 return Object.keys(keep).length?keep:undefined;
}



const bg3RespecAPI={
 summary:careerSummary,health:withCombatHealth,
 isCareerPool(name,rules,actor){
  return Object.values(rules.classResourceTemplates??{}).flat().some(row=>row.name===name)||
    Boolean(bg3ArcanumPoolRank(name))||name===rules.featSubChoices?.lucky?.resourceGrant?.name;
 },
 specialisms(actor,preview){
  const rows=actor.玩家职业专精??{}, keep={};
  if(r22aSpecClass(preview,5318,r22aSpecRoutes)&&rows.恶魔猎手) keep.恶魔猎手=rows.恶魔猎手;
  if(r22aSpecClass(preview,5302,r22aSpecRoutes)&&rows.黑锋符文) keep.黑锋符文=rows.黑锋符文;
  if(r22aSpecClass(preview,5302,r22aSpecRoutes)&&rows.长休可铭刻日!==undefined) keep.长休可铭刻日=rows.长休可铭刻日;
  return keep;
 },
 armor(actor,next,gear){
  if(!actor.穿戴)return {护甲待确认:true};
  const oldAc=equipmentAc(actor,gear,actor.穿戴), newAc=equipmentAc(next,gear,actor.穿戴);
  if(oldAc===null||newAc===null||actor.护甲待确认||!Number.isInteger(actor.护甲等级))return {护甲待确认:true};
  return {护甲等级:Math.max(1,Math.min(35,actor.护甲等级-oldAc+newAc)),护甲待确认:false};
 }
};
function bg3CheckRespecActor(actor,rules){
 const rank=actor?.等级;
 if(!Number.isInteger(rank)||rank<1||rank>growthLevelLimit(rules)||Object.values(actor.职业等级??{}).reduce((a,x)=>a+x.等级,0)!==rank)
  throw new Error('该角色没有完整、可核对的职业等级。');
}
function bg3KnownFirstBuild(actor,catalog,rules,originId){
 if(actor?.能力来源||actor?.等级!==1||!actor.六维属性||!originId)return actor;
 const className=Object.keys(actor.职业等级??{})[0];
 const classPlan=rules.classProgression[className];
 const custom=catalog.nonOriginCompanionBuilds??{};
 const nonOrigins=Array.isArray(custom)?custom:Object.entries(custom).map(([id,entry])=>({...entry,id}));
 const origins=[...(catalog.originCharacters??[]),...nonOrigins];
 const preset=origins.find(x=>x.id===originId&&levelClassName(x.className??'')===className);
 if(!preset||!classPlan)return actor;
 const seeded=(rules.spellsAndFeatures??[]).filter(x=>preset.spellIds?.includes(x.id)).map(x=>x.name);
 const starters=new Set([...seeded,...(Array.isArray(preset.spells)?preset.spells:[]),...(classPlan.freeStartingCantrips??[]),...(classPlan.fixedFeaturesByLevel?.[1]??[])]);
 const records=[];
 for(const n of actor.已掌握法术与特性??[])if(starters.has(n))records.push({field:'已掌握法术与特性',name:n,kind:'初始职业',id:'verified-preset:'+originId+':'+className});
 // The origin preset lists skills, but does not assign each to ancestry, background, or class.
 // Treat them as original construction choices, not confirmed ancestry powers.
 for(const n of actor.技能熟练??[])if(preset.skills?.includes(bg3SkillName(n)))records.push({field:'技能熟练',name:bg3SkillName(n),
  amount:bg3SkillRank(n),kind:'初始职业',id:'verified-preset:'+originId+':'+className});
 const base=Object.fromEntries(bg3RespecAbilities.map(k=>[k,preset.abilities?.[k]??actor.六维属性[k]]));
 return bg3SeedActor(actor,base,records);
}

function bg3HasRespecOath(actor){return !!(actor.能力来源?.formerOathbreaker||/破誓/u.test(actor.职业等级?.圣武士?.子职??''));}
function b12RetiredMagus(value) {
  if(typeof value!=='string')return false;
  const n=value.normalize('NFKC').trim();
  return /^(?:自定义(?:职业)?\s*[:·]?\s*)?(?:魔剑士|Magus)(?=$|\s*[(:/·—-])/iu.test(n);
}
function bg3StartRespec({actor,draft,catalog,rules,actorId='player'}){
 if(b12RetiredMagus(draft?.className))throw Error("魔剑士已停止用于新建角色和兼职。请另选职业；已建立的旧档不会改职。");
 actor=bg3KnownFirstBuild(actor,catalog,rules,actorId==='player'?actor.原作起源ID:actorId.replace(/^companion:/u,''));
 bg3CheckRespecActor(actor,rules);
 const name=draft.className, classInfo=catalog.classes.find(c=>levelClassName(c.name)===name), prog=rules.classProgression?.[name];
 if(!classInfo||!prog||/^自定义/u.test(name))throw new Error('请选择已有完整成长表的职业。');
 const subclass=bg3ClassCanonicalSubclass(name,draft.subclass)||null, subRank=subclass&&alpha2WorkshopUnlock(rules,name,subclass,actor);
 if(subclass&&(!classInfo.subclasses?.some(x=>x.name===subclass)||!Number.isInteger(subRank)))
  throw new Error('子职未开放或不属于当前职业。');
 if(subclass&&/破誓/u.test(subclass)&&!bg3HasRespecOath(actor))throw new Error('破誓是已成立的剧情结果，不由洗点授予。');
 if(!subclass&&classInfo.subclasses?.some(x=>alpha2WorkshopUnlock(rules,name,x.name,actor)===1))
  throw new Error('请选择本职业一级即获得的子职。');
 const score=draft.abilities, costs={8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9};
 const bonus=draft.bonuses??{}, bonusValues=Object.values(bonus);
 if(!score||Object.keys(score).length!==6||bg3RespecAbilities.some(key=>!bg3Own(costs,score[key]))||
    bg3RespecAbilities.reduce((sum,key)=>sum+costs[score[key]],0)>27||
    bonusValues.length>2||new Set(bonusValues).size!==bonusValues.length||
    Object.entries(bonus).some(([key,value])=>!bg3RespecAbilities.includes(key)||![1,2].includes(value)))
    throw new Error('基础属性使用 27 点购点（单项 8–15），可分配 +2 和 +1 到不同属性。');
 const base=Object.fromEntries(bg3RespecAbilities.map(k=>[k,score[k]+(bonus[k]??0)]));
 const kept=bg3NonCareerSnapshot(actor);
 const prior=actor[bg3LedgerField]?.baseAbilities;
 const featBudget=bg3OpeningFeatOptions(actor,rules);
 const replacingFeats=draft.replaceOpeningFeats===true;
 if(replacingFeats)kept.entries=kept.entries.filter(x=>!(x.kind==='专长'&&x.id.startsWith('opening:')));
 const permanent=Object.fromEntries(bg3RespecAbilities.map(key=>[key,kept.statOffsets[key]+kept.entries
   .filter(x=>x.field==='六维属性'&&x.name===key).reduce((a,x)=>a+x.amount,0)]));
 // Imported sheets with no ability provenance may be rebuilt only if the level-one attributes are source-verified.
 if(!prior&&actor.等级>1)throw new Error('该角色缺少旧构筑来源凭据，暂不能安全拆除旧职业能力。');
 const proposed=Object.fromEntries(bg3RespecAbilities.map(k=>[k,base[k]+permanent[k]]));
 if(Object.values(proposed).some(x=>x<1||x>30))throw new Error('保留的属性调整超出卡内范围，请先核对来源。');
 const picks=draft.skills??[], known=new Set(rules.skills.map(s=>s.name));
 const ranks=Object.fromEntries(picks.map(x=>[bg3SkillName(x),bg3SkillRank(x)]));
 if(picks.length!==Object.keys(ranks).length||picks.some(x=>!known.has(bg3SkillName(x)))||
    picks.length>(prog.startingSkillCount??2)+2||Object.values(ranks).filter(x=>x===2).length>(prog.startingExpertiseCount??0))
  throw new Error('技能熟练或专精超出一级用量。');
 const classes={[name]:{等级:1,子职:subclass}};

 const picksFeat=replacingFeats?(draft.featIds??[]):[],featChoices=draft.featChoices??{};
 const featRows=picksFeat.map(id=>featBudget.options.find(item=>item.id===id));
 const featCosts=featRows.map(x=>x?.cost??Infinity);
 const price=featCosts.reduce((a,b)=>a+b,0)-(featBudget.ancestryDiscount?Math.max(0,...featCosts):0);
 if(new Set(picksFeat).size!==picksFeat.length||picksFeat.length>featBudget.maxCount||featRows.some(x=>!x)||price>featBudget.maxCost)
  throw Error('请选择开局来源实际已获得、且费用未超原额度的专长。');
 const effects=featEffects(rules,picksFeat,featChoices,proposed,ranks);
 for(const id of picksFeat){
  const need=missingFeatChoice(rules,id,featChoices[id]??{},effects.abilities,effects.skills);
  if(need)throw Error(need);
 }
 const chosen=(draft.spells??[]).map(id=>rules.spellsAndFeatures.find(x=>x.id===id));
 const max=prog.startingLimits??{}, counts={};
 if(new Set(draft.spells??[]).size!==chosen.length||chosen.some(x=>!x||!x.classes?.includes(name)||(x.minClassLevel??1)>1||
     (x.spellLevel??0)>1||Boolean(x.subclasses?.length&&(subRank!==1||!x.subclasses.includes(levelClassName(subclass??''))))||
     ((counts[x.category]=(counts[x.category]??0)+1)>(max[x.category]??0))))
  throw new Error('选择的法术不符合一级职业、子职或配额。');
 const records=[...kept.entries];
 const grant=(field,name_,kind,id,amount=1)=>records.push({field,name:name_,kind,id,amount});
 for(const item of chosen)grant('已掌握法术与特性',item.name,item.subclasses?.length?'子职':'法术学习',item.id);
 for(const fixed of [...(prog.freeStartingCantrips??[]),...(prog.fixedFeaturesByLevel?.[1]??[]),...(prog.rc1&&subRank===1?rules.subclassProgression?.[levelClassName(subclass??"")]?.fixedFeaturesByLevel?.[1]??[]:[])])
  grant('已掌握法术与特性',fixed,'初始职业',name+':1');

 for(const [skill,rank] of Object.entries(ranks))if(rank)grant('技能熟练',skill,'职业选择能力',name+':1',rank);
 for(const [skill,rank] of Object.entries(effects.skills))if(rank>(ranks[skill]??0))grant('技能熟练',skill,'专长','opening:feat-effects',rank);
 for(const feat of effects.names){
  const id=featRows.find(x=>featShortName(x.name)===featShortName(feat))?.id??feat;
  grant('已选专长',feat,'专长','opening:'+id);
 }
 for(const spell of effects.spells)grant('已掌握法术与特性',spell,'专长','opening:feat-effects');
 for(const key of bg3RespecAbilities)if(effects.abilities[key]!==proposed[key])
  grant('六维属性',key,'专长','opening:feat-effects',effects.abilities[key]-proposed[key]);
 for(const key of bg3RespecAbilities){
  const untracked=kept.statOffsets[key];
  if(untracked)grant('六维属性',key,'来源待定','respec-audited-residual',untracked);
 }
 const learned=bg3Projection(records,'已掌握法术与特性'), feats=bg3Projection(records,'已选专长');

 const start=initialCombatStats(name,classes,effects.abilities,feats,[],rules,actor.种族);
 const entry=bg3SeedActor({...actor,...start,...combatPools(classes,effects.abilities,rules,{已掌握法术与特性:learned},feats),
  等级:1,职业等级:classes,六维属性:effects.abilities,技能熟练:bg3Projection(records,'技能熟练'),已掌握法术与特性:learned,
  已选专长:feats,经验:{当前经验:0,可用升级:actor.等级-1,升级所需经验:xpThreshold(actor.等级,rules)}},base,records);
 entry.能力来源.openingFeatBudget={count:featBudget.maxCount,cost:featBudget.maxCost,ancestryDiscount:featBudget.ancestryDiscount};
 if(bg3HasRespecOath(actor))entry.能力来源.formerOathbreaker=true;
 return bg3RetainDormantScribes(bg3RespecStyleGrant(entry,name,draft.style,name+':1'),rules);
}
function bg3RebuildRespec(args){
 const {actor,draft,catalog,rules,multiclassRule=freeMulticlass,actorId='player',gear}=args;
 let preview=bg3StartRespec(args);
 if(!Array.isArray(draft.levels)||draft.levels.length!==actor.等级-1)
   throw new Error('尚有等级未分配。');
 for (const pick of draft.levels){
  if(!pick||typeof pick.name!=='string')throw new Error('缺少职业升级选择。');
  preview=completeLevelUp({id:actorId,name:actor.姓名??actorId,actor:preview},
    {...newLevelSelection(pick.name),...pick,_respec:true},multiclassRule,catalog,rules).actor;
 }
 if(preview.等级!==actor.等级||Object.values(preview.职业等级).reduce((x,p)=>x+p.等级,0)!==actor.等级)
  throw new Error('重构结束的等级不相符。');

 const next=bg3FinishRespec(actor,preview,{rules,actorId,gear},bg3RespecAPI);
 const chosen=bg3ReconcileRespecSpecialisms(actor,preview,draft.specialisms,gear);
 if(chosen)next.玩家职业专精=chosen;else delete next.玩家职业专精;
 return bg3Race.sync(bg3FinalPruneFocus(actor,next,bg3ClassFocusRows,r22aSpecRoutes),actor);
}




const levelDialogId = 'bg3-level-workshop';
const levelWriteLock = Symbol.for('bg3-level-write');
const levelLabels = ['选择职业','解锁子职','学习法表与技能','属性或专长'];
let levelTarget = 'player';
let levelSelection;
let levelStage = 0;
let levelSpellFilter = '';
let levelSubmitting = false;
let levelRefreshState;
const getLevel = id => document.getElementById(id);

function levelNode(tag,text = '') {
  const element = document.createElement(tag);
  element.textContent = displayBg3Term(text);
  return element;
}

function levelAction(label, action) {
  const button = levelNode('button',label);
  button.type = 'button';
  button.addEventListener('click',action);
  return button;
}

function levelField(label, control) {
  const field = levelNode('label',label);
  field.className = 'level-field';
  field.append(control);
  return field;
}

function levelInput(label,value,change) {
  const input = levelNode('input');
  input.type = 'text';
  input.value = value;
  input.addEventListener('input',() => change(input.value));
  return levelField(label,input);
}

function levelDropdown(label,options,value,change,id = '') {
  const select = levelNode('select');
  if (id) select.id = id;
  for (const [key,text] of options) {
    const option = levelNode('option',text);
    option.value = key;
    select.append(option);
  }
  select.value = value;
  select.addEventListener('change',() => change(select.value));
  return levelField(label,select);
}

function levelCheck(label,checked,change,disabled = false) {
  const input = levelNode('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.disabled = disabled;
  input.addEventListener('change',() => change(input.checked));
  return levelField(label,input);
}

function hudLevelMvu() { return globalThis.Mvu ?? window.parent.Mvu; }
function hudLevelHelper() { return globalThis.TavernHelper ?? globalThis; }

function canWriteLevel(needsChat = true) {
  if(window.parent?.BG3LocalCombatHost?.locksNative()) return false;
  const mvu = hudLevelMvu();
  const last = hudLevelHelper().getLastMessageId?.() ?? (host?.chat ? host.chat.length - 1 : null);
  return Number(last) === messageId && last !== null && Boolean(hudChatId) && host?.getCurrentChatId?.() === hudChatId &&
    typeof mvu?.getMvuData === 'function' && typeof mvu.replaceMvuData === 'function' &&
    (!needsChat || typeof hudLevelHelper().updateVariablesWith === 'function');
}

function levelState() {
  return hudLevelMvu()?.getMvuData({ type:'message',message_id:messageId })?.stat_data ?? levelRefreshState;
}

function levelEntries(state) { return state?.主角 ? levelActorChoices(state) : []; }

function experienceWidget(entry, milestoneControls) {
  const actor = workingLevelActor(entry,levelRules);
  const xp = actor.经验;
  const panel = levelNode('div');
  panel.className = 'experience-widget';
  const text = levelNode('p', `LV ${actor.等级} · EXP ${xp.当前经验} / ${xp.升级所需经验 || '满额'}`);
  const meter = levelNode('progress');
  meter.max = xp.升级所需经验 || 1;
  meter.value = xp.升级所需经验 ? Math.min(xp.当前经验,meter.max) : 1;
  meter.setAttribute('aria-label',entry.name + '的经验');
  panel.append(text,meter);
  if (xp.可用升级 > 0 && actor.等级 < growthLevelLimit(levelRules)) {
    const upgrade = levelAction(`✦ 可升级 (+${xp.可用升级})`,() => openLevelWorkshop(entry.id));
    upgrade.className = 'level-available';
    upgrade.disabled = !canWriteLevel();
    panel.append(upgrade);
  }
  milestoneControls?.replaceChildren();
  if (actor.等级 + xp.可用升级 < growthLevelLimit(levelRules)) {
    const milestone = levelAction('里程碑直升 +1',() => grantLevelMilestone(entry.id));
    milestone.disabled = !canWriteLevel();
    milestone.title = milestone.disabled ? '请在可写的最新聊天楼层操作' : '保留经验，增加一次可用升级';
    (milestoneControls ?? panel).append(milestone);
  }
  return panel;
}


/* Explicit native host save + verification only for actions from the 1.3 equipment panel. */
function gearUi130DurableTicket(swipe){
  const native=()=>window.parent?.SillyTavern?.getContext?.()??host;
  const first=native(), row=first?.chat?.[messageId], file=first?.getCurrentChatId?.();
  const avatar=first?.characters?.[first.characterId]?.avatar;
  if(first?.groupId||!file||typeof avatar!=='string'||!avatar||
     typeof first.saveChat!=='function'||typeof first.getRequestHeaders!=='function'||
     typeof window.parent.fetch!=='function')
    throw new Error('当前宿主未提供单角色聊天的保存与核对接口，未修改装备。');
  if(!row||!Number.isSafeInteger(messageId)||(row.swipe_id??0)!==swipe||file!==hudChatId||first.chat.length!==messageId+1)
    throw new Error('装备所在聊天、分支或楼层已切换，未修改装备。');
  const check=()=>{
    const live=native(), active=live?.chat?.[messageId];
    if(!live||live.groupId||live.getCurrentChatId?.()!==file||live.characters?.[live.characterId]?.avatar!==avatar||
        live.chat?.length!==messageId+1||active!==row||(active?.swipe_id??0)!==swipe||hudNativeGenerating(hudGenerating))
      throw new Error('装备所在聊天、分支或楼层已经变化，未能确认保存。');
    return live;
  };
  check();
  return {avatar,file,row,swipe,check};
}
function gearUi130StableJson(value){
  return JSON.stringify(value,(_key,v)=>{
    if(!v||typeof v!=='object'||Array.isArray(v))return v;
    return Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]]));
  });
}
function gearUi130ChangedActors(before,next){
  const all=new Map(), add=(id,from,to)=>{
    const diff=new Map();
    for(const k of new Set([...Object.keys(from??{}),...Object.keys(to??{})])){
      const want=gearUi130StableJson(to?.[k]);
      if(gearUi130StableJson(from?.[k])!==want)diff.set(k,want);
    }
    if(diff.size)all.set(id,diff);
  };
  add('主角',before.主角,next.主角);
  for(const [id,a] of Object.entries(next.同伴档案??{}))add(id,before.同伴档案?.[id],a);
  return all;
}
async function gearUi130ConfirmDurable(ticket,expected){
  try{
    // ST's exposed saveChat serializes natively, and may resolve even after a failed request.
    const live=ticket.check();
    await live.saveChat();
    const refreshed=ticket.check();
    const response=await window.parent.fetch('/api/chats/get',{
      method:'POST',cache:'no-store',headers:refreshed.getRequestHeaders(),
      body:JSON.stringify({avatar_url:ticket.avatar,file_name:ticket.file}),
    });
    if(!response.ok)throw new Error('未能读取同一聊天的持久记录。');
    const disk=await response.json();
    ticket.check();
    if(!Array.isArray(disk)||disk.length!==messageId+2)throw new Error('已保存楼层长度与当前楼层不符。');
    const row=disk[messageId+1];
    if(row?.mes!==ticket.row.mes||(row?.swipe_id??0)!==ticket.swipe)throw new Error('已保存分支与当前分支不符。');
    const state=row?.variables?.[ticket.swipe]?.stat_data;
    if(!state)throw new Error('已保存楼层缺少 MVU 状态。');
    for(const [id,fields] of expected){
      const saved=id==='主角'?state.主角:state.同伴档案?.[id];
      if(!saved||[...fields].some(([k,value])=>gearUi130StableJson(saved[k])!==value))throw new Error('装备变更与落盘状态不符。');
    }
  }catch(error){
    throw new Error('未能确认装备已保存到聊天文件：'+error.message+' 保留当前聊天，先检查保存状态，不要重复执行。');
  }
}

async function saveHudChange(change, queue, note, chatFields, messageFields, gearDurable) {
  if (!canWriteLevel(Boolean(queue && queue !== pendingRollNote))) throw new Error('请在可写的最新聊天楼层操作。');
  const shared = window.parent;
  if (shared[levelWriteLock]) throw new Error('有一项操作正在保存，请稍后再试。');
  shared[levelWriteLock] = true;
  try {
    const mvu = hudLevelMvu();
    const scope = { type:'message',message_id:messageId };
    const before = mvu.getMvuData(scope);
    const branch = queue && hudNoteBranch(host?.chat,messageId);
    const gearTicket=gearDurable?gearUi130DurableTicket(gearDurable.swipe):null;
    const next = change(before.stat_data);
    const gearExpected=gearTicket?gearUi130ChangedActors(before.stat_data,next):null;
    gearTicket?.check();
    await mvu.replaceMvuData({ ...before, stat_data:next,...messageFields?.(before) },scope);
    gearTicket?.check();
    let warning = '';
    const message = typeof note === 'function' ? note() : note;
    const fields = chatFields?.();
    if (queue && message) {
      try {
        if (!branch || host?.getCurrentChatId?.() !== hudChatId) throw new Error('聊天已切换。');
        await hudLevelHelper().updateVariablesWith(vars => {
          gearTicket?.check();
          const all = vars.bg3_pending_by_branch ?? {};
          const notes = all[branch] ?? {};
          const value = queue === pendingRollNote ? message : [...(Array.isArray(notes[queue]) ? notes[queue] : []),message];
          return { ...vars, ...fields, bg3_pending_by_branch:{ ...all,[branch]:{ ...notes,[queue]:value } } };
        },{type:'chat'});
      } catch {
        warning = '状态已写入，播报未能暂存。';
      }
    }
    if(gearTicket)await gearUi130ConfirmDurable(gearTicket,gearExpected);
    render();
    return warning;
  } finally {
    shared[levelWriteLock] = false;
  }
}

async function saveLevelChange(id, change) {
  let report;
  return saveHudChange(state => {
    const entry = levelEntries(state).find(item => item.id === id);
    if (!entry) throw new Error('这位角色已离开当前队伍。');
    const { actor, note } = change(entry,state.世界与场景.兼职规则);
    const settled = wow13MartialSyncPools(equipmentAfterLevelUp(entry.actor,actor,adventureEquipment),entry.actor);
    report = note;
    return entry.id === 'player' ? { ...state,主角:settled } :
      { ...state,同伴档案:{ ...state.同伴档案,[entry.name]:settled } };
  },pendingLevelNotes,() => report);
}

async function grantLevelMilestone(id) {
  const feedback = getLevel('level-inline-status');
  try {
    await saveLevelChange(id, entry => ({actor:addMilestone(entry.actor,levelRules)}));
    feedback.textContent = '';
    openLevelWorkshop(id);
  } catch (error) {
    feedback.textContent = error.message;
  }
}

function resetLevelSelection(id) {
  levelTarget = id;
  const entry = levelEntries(levelState()).find(item => item.id === id);
  const actor = entry && workingLevelActor(entry,levelRules);
  levelSelection = newLevelSelection(Object.keys(actor?.职业等级 ?? {})[0]);
  levelSpellFilter = '';
  levelStage = 0;
}

function openLevelWorkshop(id) {
  resetLevelSelection(id);
  const dialog = getLevel(levelDialogId);
  getLevel('level-feedback').textContent = '';
  renderLevelWorkshop();
  if (!dialog.open) dialog.showModal();
}

function refreshWorkshop() {
  const focused = document.activeElement?.dataset?.focusKey;
  renderLevelWorkshop();
  if (!focused) return;
  const next = [...getLevel('level-content').querySelectorAll('[data-focus-key]')].find(node => node.dataset.focusKey === focused);
  next?.focus();
}

function workshopCareers(panel,actor,rule) {
  const grid = levelNode('div');
  grid.className = 'level-careers';
  for (const career of levelCareerOptions(actor,rule,levelCatalog,levelRules)) {
    const control = levelAction(career.name,() => {
      levelSelection = newLevelSelection(career.name);
      levelSpellFilter = '';
      refreshWorkshop();
    });
    control.prepend(createClassIcon(career.name));
    const ownedRank=actor.职业等级[career.name]?.等级 ?? 0;
    control.append(levelNode('small',career.note || (career.owned ? `本职 ${ownedRank} → ${ownedRank+1} 级` : Object.keys(actor.职业等级).length ? '＋ 兼职 · 从本职 1 级开始' : '确定主职')));
    const classLabel=levelCatalog.classes.find(row=>levelClassName(row.name)===career.name)?.name??career.name;
    const origin=classLabel.startsWith(career.name+'（') ? classLabel.slice(career.name.length+1,-1) : '';
    if(origin)control.append(levelNode('small',origin));
    control.disabled = career.blocked;
    control.dataset.focusKey = career.name;
    control.setAttribute('aria-pressed', String(career.name === levelSelection.name));
    grid.append(control);
  }
  panel.append(grid);
}

function workshopSubclass(panel,actor,options) {
  if (!options.subclasses.length) {
    panel.append(levelNode('p',options.pendingSubclass ? '预选子职尚未解锁。' : options.activeSubclass ? '现有子职：' + bg3HudShadowLabel(actor,options.activeSubclass,options.level) : '本级暂无子职选择。'));
    return;
  }
  const grid = levelNode('div');
  grid.className = 'level-careers';
  if (options.subclassFirstUnlock) panel.append(levelNode('p','这一级首次解锁子职，可以保留预选，也可以改选已达门槛的子职。'));
  for (const subclass of options.subclasses) {
    const title=bg3HudShadowLabel(actor,subclass.name,options.level);
    const summary=title==="暗影领域（D&D×WoW 2026）"&&actor?.职业等级?.牧师?.子职===subclass.name?"暗影形态、噬灵瘟疫及联动领域法表；不兼得旧暗影领域能力。":subclass.summary;
    const control = levelAction(actor?.职业等级?.牧师?.子职===subclass.name&&subclass.name==="暗影领域（D&D×WoW 2026）"?title:subclass.displayName??title,() => {
      levelSelection.subclass = subclass.name;
      const next = levelUpOptions(actor,levelSelection.name,levelCatalog,levelRules,subclass.name);
      const available = new Set(next.availableSpells.map(item => item.id));
      levelSelection.spells = levelSelection.spells.filter(id => available.has(id));
      levelSelection.skills = levelSelection.skills.slice(0,next.skillGrant);
      levelSelection.expertise = levelSelection.expertise.filter(name =>
        actor.技能熟练.includes(name) || levelSelection.skills.includes(name)).slice(0,next.expertise);
      refreshWorkshop();
    });
    control.title = summary;
    control.dataset.focusKey = subclass.name;
    control.append(levelNode('small',summary));
    control.setAttribute('aria-pressed',String(subclass.name === options.activeSubclass));
    grid.append(control);
  }
  panel.append(grid);
}

function workshopSubclassCard(panel,actor,options) {
  if (!options.activeSubclass) return;
  const card = levelNode('div');
  card.className = 'level-subclass-card';
  const title=bg3HudShadowLabel(actor,options.activeSubclass,options.level);
  card.append(levelNode('h4',title));
  const summary=title==="暗影领域（D&D×WoW 2026）"&&actor?.职业等级?.牧师?.子职===options.activeSubclass?"暗影形态、噬灵瘟疫及联动领域法表；不兼得旧暗影领域能力。":options.subclassSummary;
  for (const text of [summary,options.subclassNote].filter(Boolean)) card.append(levelNode('p',text));
  panel.append(card);
}

function workshopSpells(panel,actor,options) {
  if (options.metamagicSlots) panel.append(levelNode('p',`术士超魔 · 当前可习得 ${options.metamagicSlots} 项。施放时消耗术法点。`));
  const levels = [['','全部法术与战技'],['0','戏法'],...[1,2,3,4,5,6,7,8,9].map(n => [String(n),n + ' 环']),['feature','战技与特性']];
  panel.append(levelDropdown('筛选法表',levels,levelSpellFilter,value => {
    levelSpellFilter = value;
    refreshWorkshop();
    getLevel('level-spell-filter').focus();
  },'level-spell-filter'));
  const grid = levelNode('div');
  grid.className = 'level-choices';
  for (const spell of options.availableSpells.filter(item => !levelSpellFilter ||
    (levelSpellFilter === 'feature' ? item.category === 'feature' || item.spellLevel == null :
      item.category !== 'feature' && String(item.spellLevel) === levelSpellFilter))) {
    const label = (spell.spellLevel ? spell.spellLevel + ' 环 · ' : '') + spell.name +
      (spell.minClassLevel === options.level ? ' · 本级解锁' : '') + (spell.arcanum ? ' · 秘法奥秘' : '');
    const header = levelNode('span',label);
    if (spell.subclassExclusive || spell.subclassBonus) {
      const badge = levelNode('span', spell.subclassExclusive ? '★ 子职专属' : '★ 子职拓展法表');
      badge.className = 'hud-badge level-subclass-badge';
      badge.setAttribute('data-tone',spell.subclassExclusive ? 'gold' : 'violet');
      header.append(badge);
    }
    const field = levelCheck('',levelSelection.spells.includes(spell.id),selected => {
      levelSelection.spells = selected ? [...levelSelection.spells,spell.id] : levelSelection.spells.filter(id => id !== spell.id);
    });
    field.prepend(header);
    field.title = spell.summary;
    grid.append(field);
  }
  panel.append(grid);
  if (!grid.childElementCount) panel.append(levelNode('p','此筛选下暂无未掌握的项目。'));
  panel.append(levelInput('自创法术或战技',levelSelection.customSpell,value => { levelSelection.customSpell = value; }));
  if (options.skillGrant) {
    panel.append(levelNode('h4',`新增熟练（至多 ${options.skillGrant} 项）`));
    workshopSkills(panel,actor,false,options.skillGrant);
  }
  if (options.expertise) {
    panel.append(levelNode('h4',`新选专精（至多 ${options.expertise} 项，须先熟练）`));
    workshopSkills(panel,actor,true,options.expertise);
  }
}

function workshopSkills(panel,actor,isExpertise,limit) {
  const field = isExpertise ? 'expertise' : 'skills';
  const selected = levelSelection[field];
  const grid = levelNode('div');
  grid.className = 'level-choices';
  for (const {name} of levelRules.skills) {
    const marked = selected.includes(name);
    const known = actor.技能熟练.includes(name);
    const expert = actor.技能熟练.includes(name + '（专精）');
    const unavailable = isExpertise ? expert || (!known && !levelSelection.skills.includes(name)) : known || expert;
    const control = levelCheck(name,marked,enabled => {
      levelSelection[field] = enabled ? [...selected,name] : selected.filter(skill => skill !== name);
      if (!enabled && !isExpertise) levelSelection.expertise = levelSelection.expertise.filter(skill => skill !== name);
      refreshWorkshop();
    },unavailable || (!marked && selected.length >= limit));
    control.querySelector('input').dataset.focusKey = field + name;
    grid.append(control);
  }
  panel.append(grid);
}

function workshopAsi(panel,actor,options) {
  if(levelSelection?.name==="血猎手"&&options.epicBoon&&(actor.职业等级?.血猎手?.等级??0)===18)
    panel.append(levelNode("p","本卡改编：血猎手本职19级采用传奇恩惠；Matt Mercer 原版为属性值提升。"));
  if (!options.asi && !options.epicBoon) { panel.append(levelNode('p','本级没有属性提升或专长选择。')); return; }
  panel.append(levelDropdown('选择一种授予',[['','请选择'],...(options.asi?[['ability','属性提升']]:[]),...(options.epicBoon?[['epicBoon','传奇恩惠']]:[]),['feat','习得专长']],levelSelection.asiMode,value => {
    levelSelection.asiMode = value;
    refreshWorkshop();
    getLevel('level-asi-mode').focus();
  },'level-asi-mode'));
  if (options.epicBoon && levelSelection.asiMode === 'epicBoon') { renderWorkshopBoon(panel,actor); return; }
  if (levelSelection.asiMode === 'feat') {
    const customFeat = levelInput('或手写自定义专长',levelSelection.feat,value => { levelSelection.feat = value; });
    customFeat.querySelector('input').addEventListener('change',() => {
      levelSelection.featChoices = {};
      refreshWorkshop();
    });
    panel.append(levelDropdown('专长库',[['','请选择'],...levelRules.featsCatalog.filter(item => (!item.minCharacterLevel||actor.等级+1>=item.minCharacterLevel)&&
      bg3WowPartyMonkFeatAllowed(item,actor.六维属性,actor.等级+1)&&!actor.已选专长.some(name => featShortName(name) === featShortName(item.name))).map(item => [item.name,item.name + (options.recommendedFeats.includes(item.id) ? ' · ★ 子职推荐' : '')])],levelSelection.feat,value => {
      levelSelection.feat = value; levelSelection.featChoices = {}; refreshWorkshop(); getLevel('level-feat').focus();
    },'level-feat'),
    ...(options.epicBoon?[]:[customFeat]));
    const item = levelRules.featsCatalog.find(item => featShortName(item.name) === featShortName(levelSelection.feat));
    if (item) {
      const skills = featSkillRanks([...actor.技能熟练,...levelSelection.skills,
        ...levelSelection.expertise.map(name => name + '（专精）')]);
      renderFeatChoices(panel,levelRules,item.id,levelSelection.featChoices[item.id] ?? {},actor.六维属性,skills,choice => {
        const focused = document.activeElement?.id;
        levelSelection.featChoices[item.id] = choice;
        refreshWorkshop();
        if (focused) getLevel(focused)?.focus();
      },{ make:levelNode, check:levelCheck, select:(label,id,values,value,change) =>
        levelDropdown(label,[['','请选择'],...values.map(option => [option.id ?? option,option.label ?? option])],
          value,change,id) });
    }
  }
  if (levelSelection.asiMode === 'ability') {
    const grid = levelNode('div');
    grid.className = 'level-choices';
    for (const [name,score] of Object.entries(actor.六维属性)) {
      const cap = Math.max(0,20-score);
      grid.append(levelDropdown(`${name} · 当前 ${score}`,[0,1,2].filter(value => value <= cap).map(value =>
        [String(value),'+' + value]),String(levelSelection.abilityChanges[name] ?? 0),value => {
        levelSelection.abilityChanges[name] = Number(value);
      }));
    }
    panel.append(grid);
    panel.append(levelNode('p','选一项 +2 或两项各 +1。'));
  }
}

let respecUI = null;
let respecSaving = false;
const respecAttrs = ['力量','敏捷','体质','智力','感知','魅力'];
function bg3HudShadowLabel(actor,label,prospectiveRank){
 if(typeof label!=="string"||!["暗影领域（D&D×WoW 2026）","暗影领域"].includes(actor?.职业等级?.牧师?.子职))return label;
 const check=Number.isInteger(prospectiveRank)?{...actor,职业等级:{...actor.职业等级,牧师:{...actor.职业等级.牧师,等级:prospectiveRank}}}:actor;
 const display=bg3Wow13Active(check,"牧师","priest-shadow",3)?"暗影领域（D&D×WoW 2026）":"暗影领域（Kobold Press · 5E）";
 if(label.includes("暗影领域（D&D×WoW 2026）"))return label.replace("暗影领域（D&D×WoW 2026）",display);
 return label.replace(/暗影领域(?![（(])/u,display);
}
const respecClassLine = actor => Object.entries(actor?.职业等级 ?? {}).map(([name,row]) => name+' '+row.等级+'级'+(row.子职?' · '+row.子职:'')).join(' / ') || actor?.职业与子职 || '未选择职业';
const respecEnv = () => ({messageId,swipeId:hudSwipeId()});
function respecArgs(ctx,draft=ctx.draft) {
  return {actor:ctx.target.actor,actorId:ctx.target.id,draft,catalog:levelCatalog,rules:levelRules,multiclassRule:ctx.rule};
}
function respecResetStep(ctx) {
  const main = Object.keys(ctx.preview?.职业等级 ?? {})[0];
  levelSelection = newLevelSelection(main);
  levelSpellFilter = '';
  levelStage = 0;
}
async function respecWrite(action) {
  const result = await saveHudChange(state => bg3Withers.transition(state,action,{
    ...respecEnv(),
    rebuild:({actor,actorId,draft})=>bg3RebuildRespec({actor,actorId,draft,catalog:levelCatalog,rules:levelRules,
      multiclassRule:state.世界与场景.兼职规则,gear:adventureEquipment})
  }),undefined,undefined,undefined,undefined,true);
  return result;
}
let respecChooseTarget = false;
function renderRespecCamp(state) {
  const pane=adventure('hud-camp');
  if(!pane || !state?.主角)return;
  let card=adventure('camp-withers-respec');
  const status=bg3Withers.status(state);
  if(!status.visible && !status.transaction){if(card)card.hidden=true;return;}
  if(!card){
    card=levelNode('section');card.id='camp-withers-respec';card.className='hud-section';
    adventure('camp-roster')?.before(card);
  }
  card.hidden=false;
  card.replaceChildren(levelNode('h3','守墓人'));
  const isLocal=tx=>tx?.messageId===messageId && tx.swipeId===hudSwipeId();
  const tx=isLocal(status.transaction)?status.transaction:null;
  const start=levelAction(tx?'继续洗点':'打开洗点',()=>{
    if(respecSaving || !canWriteLevel())return;
    const latest=levelState(),current=bg3Withers.status(latest);
    if(!current.available)return;
    if(isLocal(current.transaction)){
      const target=current.targets.find(item=>item.id===current.transaction.targetId);
      if(target) openRespecWorkshop(latest,target,current.transaction,current.cost);
      return;
    }
    respecChooseTarget=true;
    renderRespecTargetPicker();
    const dialog=getLevel(levelDialogId);
    if(!dialog.open)dialog.showModal();
  });
  start.disabled=respecSaving||!canWriteLevel()||!status.available;
  start.setAttribute('aria-haspopup','dialog');
  card.append(start,levelNode('p','更换职业 · '+status.cost+' 金币'));
  if(!status.available)card.append(levelNode('p',status.reason));
  if(tx&&(!status.available||!status.targets.some(row=>row.id===tx.targetId))) {
    const cancel=levelAction('取消洗点',async()=>{
      if(respecSaving)return;
      cancel.disabled=true;respecSaving=true;
      try{await respecWrite({type:'cancel',id:tx.id});actionStatus('已取消洗点。');}
      catch(error){actionStatus(error.message);}
      finally{respecSaving=false;renderRespecCamp(levelState());}
    });
    cancel.disabled=!canWriteLevel();
    card.append(cancel);
  }
}

function renderRespecTargetPicker() {
  const state=levelState(),status=bg3Withers.status(state);
  const picker=getLevel('level-actor'),panel=getLevel('level-content');
  const prior=picker.value;
  const selected=status.targets.find(row=>row.id===prior)??status.targets[0];
  picker.disabled=respecSaving;
  picker.replaceChildren(...status.targets.map(row=>{
    const opt=levelNode('option',row.name+' · '+row.actor.等级+'级');
    opt.value=row.id;return opt;
  }));
  picker.value=selected?.id??'';
  getLevel('level-title').textContent='守墓人 · 洗点';
  getLevel('level-caption').textContent='服务费用 '+status.cost+' 金币 · 持有 '+status.coins+' 金币';
  getLevel('level-recommend').hidden=true;
  getLevel('level-stages').replaceChildren();
  const confirm=getLevel('level-confirm');
  confirm.textContent='重新构筑';
  confirm.disabled=respecSaving||!status.available||!selected||!canWriteLevel();
  const close=getLevel('level-close');close.textContent='取消';close.disabled=respecSaving;
  panel.replaceChildren(levelNode('p','原构筑：'+respecClassLine(selected?.actor)));
  if(!status.available)panel.append(levelNode('p',status.reason));
  if(status.coins<status.cost)panel.append(levelNode('p','金币不足，仍可预览构筑。'));
}

async function beginRespecTarget() {
  if(!respecChooseTarget||respecSaving||getLevel('level-confirm').disabled)return;
  const targetId=getLevel('level-actor').value;
  const feedback=getLevel('level-feedback');
  respecSaving=true;renderRespecTargetPicker();
  try {
    await respecWrite({type:'begin',targetId});
    const latest=levelState(),status=bg3Withers.status(latest);
    const target=status.targets.find(row=>row.id===status.transaction?.targetId);
    if(!target||!status.transaction)throw new Error('洗点工坊未能打开，请重试。');
    respecChooseTarget=false;
    openRespecWorkshop(latest,target,status.transaction,status.cost);
  } catch(error){feedback.textContent=error.message;}
  finally{respecSaving=false;renderLevelWorkshop();renderRespecCamp(levelState());}
}
function openRespecWorkshop(state,target,tx,cost) {
  if (!respecUI || respecUI.tx.id !== tx.id || respecUI.target.id !== target.id) {
    respecUI = { target, tx, cost, rule:state.世界与场景.兼职规则, total:target.actor.等级,
      draft:{className:'',subclass:'',abilities:Object.fromEntries(respecAttrs.map(key=>[key,8])),
        skills:[],spells:[],featIds:[],featChoices:{},bonuses:{},levels:[]},preview:null,history:[] };
  }
  const dialog = getLevel(levelDialogId);
  getLevel('level-feedback').textContent = '';
  renderLevelWorkshop();
  if (!dialog.open) dialog.showModal();
}
function toggleRespecValue(list,value,enabled) {
  return enabled ? [...new Set([...list,value])] : list.filter(x=>x!==value);
}
function renderRespecStyle(panel,className,rank,subclass,selection) {
  const choices=bg3RespecStyleOptions(className,rank,subclass);
  if(!choices.length)return;
  panel.append(levelDropdown('战斗风格',[['','暂不选择'],...choices.map(row=>[row.id,row.name])],selection.style??'',
    id=>{selection.style=id;},'respec-style'));
}

function renderRespecOriginFeats(panel,ctx) {
  const plan=bg3OpeningFeatOptions(ctx.target.actor,levelRules);
  if(!plan.maxCount||!plan.options.length)return;
  const draft=ctx.draft;
  const section=levelNode('details');section.open=Boolean(ctx.sections?.originFeats);
  section.addEventListener('toggle',()=>{if(section.isConnected)(ctx.sections??={}).originFeats=section.open;});
  section.append(levelNode('summary','开局专长'));
  section.append(levelCheck('重新选择开局专长',Boolean(draft.replaceOpeningFeats),on=>{
    draft.replaceOpeningFeats=on;
    if(!on){draft.featIds=[];draft.featChoices={};}
    refreshWorkshop();
  }));
  if(draft.replaceOpeningFeats){
    const costFor=ids=>{
      const costs=ids.map(id=>plan.options.find(row=>row.id===id)?.cost??0);
      return costs.reduce((a,b)=>a+b,0)-(plan.ancestryDiscount?Math.max(0,...costs):0);
    };
    section.append(levelNode('p','已选 '+draft.featIds.length+'/'+plan.maxCount+' 项 · '+costFor(draft.featIds)+'/'+plan.maxCost+' 点'));
    const grid=levelNode('div');grid.className='level-choices';
    for(const item of plan.options) {
      const label=levelCheck(item.name,draft.featIds.includes(item.id),on=>{
        draft.featIds=toggleRespecValue(draft.featIds,item.id,on);
        if(!on)delete draft.featChoices[item.id];
        refreshWorkshop();
      });
      label.querySelector('input').disabled=!draft.featIds.includes(item.id)&&(draft.featIds.length>=plan.maxCount || costFor([...draft.featIds,item.id])>plan.maxCost);
      label.querySelector('input').dataset.focusKey='respec-origin-feat-'+item.id;
      grid.append(label);
    }
    section.append(grid);
    const attrs=Object.fromEntries(Object.entries(draft.abilities).map(([key,value])=>[key,value+(draft.bonuses?.[key]??0)]));
    const skills=featSkillRanks(draft.skills);
    for(const id of draft.featIds)renderFeatChoices(section,levelRules,id,draft.featChoices[id]??{},attrs,skills,choice=>{
      const focused=document.activeElement?.id;
      draft.featChoices[id]=choice;
      refreshWorkshop();
      if(focused)getLevel(focused)?.focus();
    },{make:levelNode,check:levelCheck,select:(label,controlId,values,value,change)=>
      levelDropdown(label,[['','请选择'],...values.map(option=>[option.id??option,option.label??option])],value,change,controlId)});
  }
  panel.append(section);
}

function renderRespecSpecialisms(panel,ctx) {
  const actor=ctx.preview;
  const update=(key,value)=>{(ctx.draft.specialisms??={})[key]=value;};
  if(r22aSpecClass(actor,5318,r22aSpecRoutes)) {
    panel.append(levelDropdown('恶魔猎手专精',[['','沿用现有选择'],['吞噬','吞噬'],['浩劫','浩劫'],['复仇','复仇']],
      ctx.draft.specialisms?.恶魔猎手??'',id=>update('恶魔猎手',id),'respec-demon-spec'));
  }
  if(r22aSpecClass(actor,5302,r22aSpecRoutes)) {
    const previous=ctx.draft.specialisms?.黑锋符文;
    panel.append(levelDropdown('黑锋符文',[['','沿用现有选择'],['鲜血','鲜血'],['冰霜','冰霜'],['邪恶','邪恶']],
      previous?.符文??'',id=>{
        if(id)update('黑锋符文',{符文:id,栏位:previous?.栏位??'主手'});
        else if(ctx.draft.specialisms)delete ctx.draft.specialisms.黑锋符文;
        refreshWorkshop();getLevel('respec-dk-rune')?.focus();
      },'respec-dk-rune'));
    if(previous?.符文)panel.append(levelDropdown('铭刻武器',[['主手','主手'],['副手','副手']],previous.栏位??'主手',
      id=>update('黑锋符文',{...previous,栏位:id}),'respec-dk-slot'));
  }
}

function renderRespecInitial(panel,ctx) {
  const draft=ctx.draft;
  const ranks=levelRules.classProgression[draft.className];
  const row=levelCatalog.classes.find(item=>levelClassName(item.name)===draft.className);
  const classes=levelCatalog.classes.map(item=>[levelClassName(item.name),item.name]);
  panel.append(levelDropdown('主职业',[['','请选择职业'],...classes],draft.className,name=>{
    Object.assign(draft,{className:name,subclass:'',skills:[],spells:[],style:''});
    refreshWorkshop();
    getLevel('respec-class')?.focus();
  },'respec-class'));
  const startingSub=(row?.subclasses??[]).filter(item=>alpha2WorkshopUnlock(levelRules,draft.className,item.name,ctx.target.actor)===1);
  if(startingSub.length) panel.append(levelDropdown('一级子职',[['','请选择子职'],...startingSub.map(item=>[item.name,item.name])],
    draft.subclass,name=>{draft.subclass=name;draft.spells=[];refreshWorkshop();getLevel('respec-subclass')?.focus();},'respec-subclass'));
  const grid=levelNode('div');
  grid.className='level-choices';
  for(const key of respecAttrs) {
    const id='respec-ability-'+key;
    grid.append(levelDropdown(key,[8,9,10,11,12,13,14,15].map(value=>[String(value),String(value)]),
      String(draft.abilities[key]),value=>{draft.abilities[key]=Number(value);refreshWorkshop();getLevel(id)?.focus();},id));
  }
  const point=levelNode('p','属性点购 · '+Object.values(draft.abilities).reduce((a,v)=>a+([0,1,2,3,4,5,7,9][v-8]??0),0)+' / 27');
  panel.append(point,grid);
  const boosts=levelNode('div');
  boosts.className='level-choices';
  for(const amount of [2,1]) {
    const options=respecAttrs.filter(key=>!draft.bonuses[key]||draft.bonuses[key]===amount);
    const picked=options.find(key=>draft.bonuses[key]===amount)||'';
    const id='respec-boost-'+amount;
    boosts.append(levelDropdown('额外 +'+amount,[['','不分配'],...options.map(key=>[key,key])],picked,key=>{
      if(picked)delete draft.bonuses[picked];
      if(key)draft.bonuses[key]=amount;
      refreshWorkshop();getLevel(id)?.focus();
    },id));
  }
  panel.append(boosts);
  renderRespecOriginFeats(panel,ctx);
  if(!draft.className) return;
  renderRespecStyle(panel,draft.className,1,draft.subclass,draft);
  const detail=(name)=>{
    const el=levelNode('details');el.dataset.respecSection=name;
    el.open=Boolean(ctx.sections?.[name]);el.addEventListener('toggle',()=>{
      if(!el.isConnected)return;
      (ctx.sections??={})[name]=el.open;
    });
    panel.append(el);return el;
  };
  const skills=levelRules.skills??[];
  const skillMax=(ranks?.startingSkillCount??2)+2;
  const expertiseMax=ranks?.startingExpertiseCount??0;
  const known=skill=>draft.skills.find(item=>item===skill || item===skill+'（专精）');
  if(skills.length){
    const section=detail('skills');
    section.append(levelNode('summary','一级技能 · '+draft.skills.length+'/'+skillMax));
    const grid=levelNode('div');grid.className='level-choices';
    for(const {name} of skills){
      const choice=known(name),expert=choice===name+'（专精）',idx=draft.skills.filter(item=>item.endsWith('（专精）')).length;
      const control=levelCheck(name,Boolean(choice),checked=>{
        if(checked)draft.skills=toggleRespecValue(draft.skills,name,true);
        else if(choice)draft.skills=toggleRespecValue(draft.skills,choice,false);
        refreshWorkshop();
      },!choice&&draft.skills.length>=skillMax);
      control.querySelector('input').dataset.focusKey='respec-skill-'+name;
      grid.append(control);
      if(expertiseMax && choice){
        const marked=levelCheck(name+'专精',expert,checked=>{
          draft.skills=draft.skills.map(skill=>skill===choice?name+(checked?'（专精）':''):skill);
          refreshWorkshop();
        },!expert&&idx>=expertiseMax);
        marked.querySelector('input').dataset.focusKey='respec-expertise-'+name;
        grid.append(marked);
      }
    }
    section.append(grid);
  }
  const subclassName=levelClassName(draft.subclass||'');
  const caps=ranks?.startingLimits??{};
  const items=levelRules.spellsAndFeatures.filter(item=>(item.minClassLevel??1)<=1 && (item.spellLevel??0)<=1 &&
    caps[item.category]>0 && item.classes?.includes(draft.className) &&
    (!item.subclasses?.length || item.subclasses.includes(subclassName)));
  if(items.length) {
    const section=detail('spells');
    section.append(levelNode('summary','一级法表与战技 · 已选 '+draft.spells.length));
    const grid=levelNode('div');grid.className='level-choices';
    for(const item of items){
      const checked=draft.spells.includes(item.id);
      const spent=items.filter(row=>row.category===item.category&&draft.spells.includes(row.id)).length;
      const control=levelCheck(item.name,checked,on=>{
        draft.spells=toggleRespecValue(draft.spells,item.id,on);refreshWorkshop();
      },!checked&&spent>=caps[item.category]);
      control.querySelector('input').dataset.focusKey='respec-spell-'+item.id;
      control.title=item.summary??'';
      grid.append(control);
    }
    section.append(grid);
  }
}
function renderRespecWorkshop() {
  const ctx=respecUI;
  const feedback=getLevel('level-feedback');
  const state=levelState();
  const current=bg3Withers.status(state);
  const stale=ctx.tx.id!==current.transaction?.id || ctx.tx.messageId!==messageId || ctx.tx.swipeId!==hudSwipeId();
  const panel=getLevel('level-content'),nav=getLevel('level-stages'),picker=getLevel('level-actor');
  picker.replaceChildren();
  const option=levelNode('option',ctx.target.name);option.value=ctx.target.id;picker.append(option);picker.disabled=true;
  getLevel('level-title').textContent='守墓人 · 重新训练';
  getLevel('level-caption').textContent='总等级 '+ctx.total+' · 剩余 '+(ctx.preview?ctx.total-ctx.preview.等级:ctx.total)+
    ' 级 · '+current.coins+' 金币 · 提交时扣 '+ctx.cost+' 金币';
  getLevel('level-recommend').hidden=true;
  panel.replaceChildren();
  nav.replaceChildren();
  const close=getLevel('level-close');close.textContent=stale?'关闭':'取消重新训练';close.disabled=respecSaving;
  const confirm=getLevel('level-confirm');
  const done=ctx.preview?.等级===ctx.total;
  confirm.textContent=done?'确认构筑并支付 '+ctx.cost+' 金币':!ctx.preview?'确定一级构筑':'应用本级选择';
  confirm.disabled=respecSaving||stale||!current.available||!canWriteLevel()||(done&&current.coins<ctx.cost)||(ctx.preview&&!done&&!levelSelection?.name);
  if(stale){panel.append(levelNode('p','守墓人的服务已结束或楼层已改变。原构筑不会被草稿覆盖。'));return;}
  if(respecSaving) feedback.textContent='正在保存…';
  panel.append(levelNode('p','原构筑：'+respecClassLine(ctx.target.actor)));
  if(ctx.preview)panel.append(levelNode('p','新构筑：'+respecClassLine(ctx.preview)));
  if(!ctx.preview){renderRespecInitial(panel,ctx);return;}
  const previous=levelAction('返回上一步',()=>{
    if(ctx.draft.levels.length===0)ctx.preview=null;
    else{ctx.draft.levels.pop();ctx.preview=ctx.history.pop();}
    respecResetStep(ctx);feedback.textContent='';renderLevelWorkshop();
  });previous.disabled=respecSaving;nav.append(previous);
  if(done) {
    panel.append(levelNode('p','已分配全部 '+ctx.total+' 级。确认后才扣费。'));
    if(current.coins<ctx.cost)panel.append(levelNode('p','金币不足，无法支付洗点费用。'));
    renderRespecSpecialisms(panel,ctx);
    const summary=levelNode('ul');
    for(const item of ['六维属性','技能熟练','已选专长','已掌握法术与特性']) {
      const v=ctx.preview[item];
      const display=Array.isArray(v)?v.join('、'):Object.entries(v??{}).map(([k,n])=>k+' '+n).join(' · ');
      if(display)summary.append(levelNode('li',item+'：'+display));
    }
    panel.append(summary);
    return;
  }
  const actor=ctx.preview;
  const options=levelSelection?.name?levelUpOptions(actor,levelSelection.name,levelCatalog,levelRules,levelSelection.subclass):null;
  panel.append(levelNode('p','分配总等级 '+(actor.等级+1)+' / '+ctx.total+
    (options?' · '+levelSelection.name+' 本职 '+options.level+' 级':'')));
  for(const [index,label] of levelLabels.entries()) {
    const button=levelAction(label,()=>{levelStage=index;refreshWorkshop();panel.focus();});
    button.disabled=index>0&&!options;
    if(index===levelStage) button.setAttribute('aria-current','step');
    nav.append(button);
  }
  if(options && levelStage===0)renderRespecStyle(panel,levelSelection.name,options.level,options.activeSubclass,levelSelection);
  if(levelStage===0||!options)workshopCareers(panel,actor,ctx.rule);
  else if(levelStage===1)workshopSubclass(panel,actor,options);
  else if(levelStage===2)workshopSpells(panel,actor,options);
  else workshopAsi(panel,actor,options);
}
function clearRespecWorkshop() {
  respecChooseTarget=false;
  respecUI=null;
  getLevel('level-title').textContent='升级工坊';
  getLevel('level-recommend').hidden=false;
  getLevel('level-actor').disabled=false;
  getLevel('level-confirm').textContent='确认完成升级';
  getLevel('level-close').textContent='关闭';
  getLevel('level-close').disabled=false;
  getLevel(levelDialogId).close();
}
async function submitRespecWorkshop() {
  const ctx=respecUI;
  if(!ctx || respecSaving || getLevel('level-confirm').disabled) return;
  const feedback=getLevel('level-feedback');
  try {
    if(!ctx.preview) {
      ctx.preview=bg3StartRespec(respecArgs(ctx));respecResetStep(ctx);
      feedback.textContent='';renderLevelWorkshop();return;
    }
    if(ctx.preview.等级<ctx.total) {
      const previous=ctx.preview;
      const selection={...structuredClone(levelSelection),_respec:true};
      const xp={...(previous.经验??{}),可用升级:Math.max(1,ctx.total-previous.等级)};
      const {actor}=completeLevelUp({id:ctx.target.id,name:ctx.target.name,actor:{...previous,经验:xp}},selection,ctx.rule,levelCatalog,levelRules);
      ctx.history.push(previous);ctx.draft.levels.push(selection);ctx.preview=actor;
      respecResetStep(ctx);feedback.textContent='';renderLevelWorkshop();return;
    }
    respecSaving=true;renderLevelWorkshop();
    const warning=await respecWrite({type:'commit',id:ctx.tx.id,draft:ctx.draft});
    clearRespecWorkshop();
    actionStatus(warning || '训练完成，构筑已经更新。');
  } catch(error) {feedback.textContent=error.message;}
  finally {respecSaving=false;if(respecUI)renderLevelWorkshop();renderRespecCamp(levelState());}
}
async function cancelRespecWorkshop() {
  if(!respecUI || respecSaving)return;
  const id=respecUI.tx.id;
  respecSaving=true;
  renderLevelWorkshop();
  try {
    if(respecUI.tx.messageId===messageId && respecUI.tx.swipeId===hudSwipeId() && bg3Withers.status(levelState())?.transaction?.id===id)await respecWrite({type:'cancel',id});
    clearRespecWorkshop();
    actionStatus('已取消重新训练。');
  } catch(error) {getLevel('level-feedback').textContent=error.message;}
  finally {respecSaving=false;if(respecUI)renderLevelWorkshop();renderRespecCamp(levelState());}
}

function renderLevelWorkshop() {
  if (respecChooseTarget) return renderRespecTargetPicker();
  if (respecUI) return renderRespecWorkshop();
  const state = levelState();
  const entries = levelEntries(state);
  const entry = entries.find(item => item.id === levelTarget);
  const picker = getLevel('level-actor');
  picker.replaceChildren();
  for (const item of entries) {
    const option = levelNode('option',item.name + (item.id === 'player' ? '（主角）' : ''));
    option.value = item.id;
    picker.append(option);
  }
  picker.value = levelTarget;
  const panel = getLevel('level-content');
  panel.replaceChildren();
  const confirm = getLevel('level-confirm');
  const recommend = getLevel('level-recommend');
  const rule = state?.世界与场景?.兼职规则 ?? freeMulticlass;
  if (!entry) {
    confirm.disabled = recommend.disabled = true;
    panel.append(levelNode('p','本楼层没有可操作的角色。'));
    return;
  }
  const actor = workingLevelActor(entry,levelRules);
  const active = actor.经验.可用升级 > 0 && actor.等级 < growthLevelLimit(levelRules);
  const options = levelSelection.name ? levelUpOptions(actor,levelSelection.name,levelCatalog,levelRules,levelSelection.subclass) : null;
  const rank = alpha2WorkshopRank(actor,active ? options : null,levelSelection.name,levelRules);
  getLevel('level-caption').textContent = rank.caption + ' · ' + rule;
  if (rank.next) panel.append(levelNode('p',rank.next));
  if (rank.pending) panel.append(levelNode('p',rank.pending));
  if (rank.selections.length) panel.append(levelNode('p','确认前需'+rank.selections.join('、')+'。'));
  confirm.disabled = levelSubmitting || !active || !options || !canWriteLevel();
  recommend.disabled = !active || !recommendLevelUp(entry,actor,rule,levelCatalog,levelRules);
  const nav = getLevel('level-stages');
  nav.replaceChildren();
  for (const [index,label] of levelLabels.entries()) {
    const button = levelAction(`${index + 1} · ${label}`,() => {
      levelStage = index;
      renderLevelWorkshop();
      getLevel('level-content').focus();
    });
    button.disabled = index > 0 && !options;
    if (index === levelStage) button.setAttribute('aria-current','step');
    nav.append(button);
  }
  if (!active) { panel.append(levelNode('p',rank.capped ? '已经达到当前等级上限。' : '这位角色目前没有可用升级。')); return; }
  if (options && levelStage >= 2) workshopSubclassCard(panel,actor,options);
  if (options?.fixedFeatures.length && levelStage >= 2) panel.append(levelNode('p','本级习得：'+options.fixedFeatures.join('、')));
  if (levelStage === 0 || !options) workshopCareers(panel,actor,rule);
  else if (levelStage === 1) workshopSubclass(panel,actor,options);
  else if (levelStage === 2) workshopSpells(panel,actor,options);
  else workshopAsi(panel,actor,options);
}

function mountLevelWorkshop() {
  getLevel('level-actor').addEventListener('change',event => {
    if(respecChooseTarget)return renderRespecTargetPicker();
    resetLevelSelection(event.target.value);
    getLevel('level-feedback').textContent = '';
    renderLevelWorkshop();
  });
  getLevel('level-recommend').addEventListener('click',() => {
    const state = levelState();
    const entry = levelEntries(state).find(item => item.id === levelTarget);
    if (!entry) return;
    const recommendation = recommendLevelUp(entry,workingLevelActor(entry,levelRules),
      state.世界与场景.兼职规则,levelCatalog,levelRules);
    if (!recommendation) return;
    levelSelection = recommendation;
    levelStage = 2;
    getLevel('level-feedback').textContent = '推荐已填入，可以修改后确认。';
    renderLevelWorkshop();
  });
  getLevel('level-confirm').addEventListener('click',async () => {
    if (respecChooseTarget) return beginRespecTarget();
    if (respecUI) return submitRespecWorkshop();
    if (levelSubmitting) return;
    const feedback = getLevel('level-feedback');
    const selected = structuredClone(levelSelection);
    levelSubmitting = true;
    renderLevelWorkshop();
    try {
      const warning = await saveLevelChange(levelTarget,(entry,rule) => completeLevelUp(entry,selected,rule,levelCatalog,levelRules));
      resetLevelSelection(levelTarget);
      feedback.textContent = warning || '升级已写入。若还有次数，可以继续操作。';
    } catch (error) {
      feedback.textContent = error.message;
    } finally {
      levelSubmitting = false;
      renderLevelWorkshop();
    }
  });
  getLevel('level-close').addEventListener('click',() => respecChooseTarget ? (!respecSaving && clearRespecWorkshop()) : respecUI ? cancelRespecWorkshop() : getLevel(levelDialogId).close());
  getLevel(levelDialogId).addEventListener('cancel',event=>{if(!respecUI&&!respecChooseTarget)return;event.preventDefault();if(respecChooseTarget){if(!respecSaving)clearRespecWorkshop();}else void cancelRespecWorkshop();});
}


function actorCheckBonus(actor, check, skills, ability) {
  const name = canonicalBg3Term(check);
  const skill = skills.find(item => item.name === name);
  const known = [...(actor.技能熟练 ?? []),...bg3KhTraining(actor,"skill")].map(canonicalBg3Term);
  const training = skill ? known.includes(name + '（专精）') ? 2 : Number(known.includes(name)) : 0;
  const proficiency = growthProficiency(actor.等级);
  const save = name.endsWith('豁免');
  const attr = ability || skill?.ability || (name.startsWith('专注') || name==='毒素豁免' ? '体质' : name.replace(/豁免$/,''));
  const score = name==='死亡豁免' ? 10 : gearAbility(actor,attr);
  const stats = equippedBonuses(actor);
  const special = name.startsWith('专注') ? stats.concentration : name==='毒素豁免' ? stats.poisonSave :
    name==='死亡豁免' ? stats.deathSave : 0;
  const traitBonus = name.startsWith('专注') && hasActorTrait(actor,'trait_pain_tolerance') ? 2 :
    name==='毒素豁免' ? 2*(Number(hasActorTrait(actor,'trait_iron_stomach'))-Number(hasActorTrait(actor,'trait_fragile_stomach'))) : 0;
  const bonus = traitBonus + (save ? stats.save + special + (gear13Dynamic(actor).saves[name]??gear13Dynamic(actor).saves[attr]??0) : stats.skills[name] ?? 0);
  return { value:combatAbilityModifier(score) + training * proficiency + bonus, training, score, ability:attr, ...(bonus && {equipment:bonus}) };
}


const hudRollLockKey = 'bg3_hud_roll_lock';

function currentHudRollLock(messageId, stored, local) {
  const saved = stored?.messageId === messageId ? stored : null;
  const memory = local?.messageId === messageId ? local : null;
  if (memory && saved) {
    const memoryScore = Number(traitRollChanged(memory));
    const savedScore = Number(traitRollChanged(saved));
    return memoryScore >= savedScore ? memory : saved;
  }
  return saved ?? memory;
}

function canUseHudRoll(lock, inspired, latestResult, points) {
  if (!inspired) return !lock;
  return Boolean(points > 0 && lock && !traitRollChanged(lock) && lock.settings?.eligible !== false &&
    ['HUD亲手掷骰','暗骰队列'].includes(latestResult?.来源) && ['失败','大失败'].includes(latestResult.判定) &&
    Object.entries(lock.result).every(([key,value]) => latestResult[key] === value));
}

function luckyPoolOf(actor) {
  const pool = actor?.职业资源?.幸运点;
  return pool && typeof pool.剩余 === 'number' && typeof pool.上限 === 'number' ? pool : null;
}

function canUseLuckyRoll(lock, actor, latestResult) {
  const pool = luckyPoolOf(actor);
  return Boolean(lock && !traitRollChanged(lock) && pool && pool.剩余 > 0 && latestResult &&
    Object.entries(lock.result).every(([key,value]) => latestResult[key] === value));
}

function applyLuckyReroll(state, actorId, latestResult, roll = rollDie) {
  const isPlayer = actorId === 'player';
  const companionName = !isPlayer && actorId?.startsWith('companion:') ? actorId.slice('companion:'.length) : '';
  const actor = isPlayer ? state.主角 : state.同伴档案?.[companionName];
  if (!actor) throw new Error('这位角色已离队。');
  const pool = luckyPoolOf(actor);
  if (!pool || pool.剩余 < 1) throw new Error('当前没有剩余的幸运点。');
  const oldD20 = latestResult.掷骰d20;
  const luckyDie = roll(20);
  const best = Math.max(oldD20, luckyDie);
  const total = best + latestResult.修正值;
  const outcome = checkOutcome(best,total,latestResult.难度DC,actor);
  const remaining = pool.剩余 - 1;
  const note = `幸运改命：原 ${oldD20} / 加掷 ${luckyDie} → 取 ${best}（幸运点剩 ${remaining}/${pool.上限}）`;
  const nextResult = {
    ...latestResult,
    掷骰d20: best,
    总值: total,
    判定: outcome,
    后果摘要: [latestResult.后果摘要, note].filter(Boolean).join(' · '),
  };
  const nextActor = {
    ...actor,
    职业资源: { ...actor.职业资源, 幸运点: { ...pool, 剩余: remaining } },
  };
  const nextState = isPlayer
    ? { ...state, 主角: nextActor, 跑团检定: { ...state.跑团检定, 最近检定: nextResult } }
    : { ...state, 同伴档案: { ...state.同伴档案, [companionName]: nextActor }, 跑团检定: { ...state.跑团检定, 最近检定: nextResult } };
  return { state: nextState, result: nextResult, oldD20, luckyDie, best, remaining, max: pool.上限 };
}

function changePartyPosition(state, name) {
  const actor = state.同伴档案[name];
  if (!actor || !partyCanProgress(actor)) throw new Error('这位同伴目前无法换入或换出。');
  const position = actor.位置 === '在队' ? '营地' : '在队';
  if (position === '在队' && Object.values(state.同伴档案).filter(person => person.位置 === '在队').length >= 3)
    throw new Error('随行同伴已满 3 人，请先送一人回营地。');
  return { ...state, 同伴档案:{ ...state.同伴档案,[name]:{ ...actor, 位置:position } } };
}



function bg3KhHud(parent,state){
 if(!parent||!state?.主角)return;
 const day=state.世界与场景?.经过天数,swipe=hudSwipeId();
 for(const [name,actor] of [['主角',state.主角],...Object.entries(state.同伴档案??{}).filter(([,a])=>partyCanProgress(a))]){
  const current=bg3KhState(actor);
  if(!current||!Number.isInteger(day)||current.可更换日!==day||current.已改熟练&&current.已改戏法)continue;
  const wrap=levelNode('div');
  wrap.append(levelNode('p',name+' · 科拉瓦长休更换'));
  function menu(label,kind,options){
   const select=document.createElement('select'), btn=levelNode('button','确认');
   select.setAttribute('aria-label',name+' · '+label);
   for(const [id,title] of [['',label],...options]){
    const o=document.createElement('option');o.value=id;o.textContent=title;select.append(o);
   }
   btn.type='button';btn.disabled=true;
   select.addEventListener('change',()=>{btn.disabled=!select.value;});
   btn.addEventListener('click',async()=>{
    if(btn.disabled)return;btn.disabled=true;
    const value=select.value;
    try{
     if(!canWriteLevel()||hudSwipeId()!==swipe||hudNativeGenerating(hudGenerating))throw Error('请回到当前分支最新楼层。');
     await adventureAction(live=>{
      if(live.当前遭遇?.战斗中)throw Error('请在脱战后确认。');
      const fresh=name==='主角'?live.主角:live.同伴档案?.[name];
      if(!fresh||name!=='主角'&&!partyCanProgress(fresh)||live.世界与场景?.经过天数!==day)throw Error('角色或长休日已改变。');
      const next=bg3KhSwap(fresh,day,kind,value);
      if(next===fresh)throw Error('无有效更换，或本次长休已更换。');
      return replacePartyActor(live,name,next);
     },pendingCampNote,name+'已更换一项科拉瓦种族选项。',undefined,{swipe});
    }catch(error){actionStatus(error.message);}finally{btn.disabled=!select.value;}
   });
   wrap.append(select,btn);
  }
  if(!current.已改戏法)menu('更换种族戏法','spell',Object.entries(bg3KhCantrips).filter(([id])=>id!==current.戏法).map(([id,s])=>[id,s.name]));
  if(!current.已改熟练)menu('更换种族熟练','training',[...bg3KhSkills.map(s=>['skill:'+s,'技能 · '+s]),...bg3KhTools.map(s=>['tool:'+s,'工具 · '+s])].filter(([id])=>id!==current.熟练类别+':'+current.熟练));
  parent.append(wrap);
 }
}


function bg3WowSpeciesHud(parent,state) {
 bg3KhHud(parent,state);
 if(!state?.主角||!parent)return;
 const actors=[['主角',state.主角],...Object.entries(state.同伴档案??{}).filter(([name,actor])=>partyCanProgress(actor))];
 const day=state.世界与场景?.经过天数,swipe=hudSwipeId();
 for(const [name,actor] of actors) {
   const opt=bg3WowSpeciesOptions(actor),old=actor.艾泽拉斯起源??{};
   if(!opt)continue;
   const casting=opt.casting.length&&!opt.casting.includes(old.施法属性);
   const saveAbility=opt.saveAbility.length&&!opt.saveAbility.includes(old.血统豁免属性);
   const cantrip=old.可换戏法日===day&&old.戏法更换日!==day&&opt.cantrip.length;
   if(!casting&&!cantrip&&!saveAbility)continue;
   const wrap=levelNode('div'),label=levelNode('p',name+' · 艾泽拉斯种族选项');
   wrap.append(label);
   function menu(message,rows,property) {
     const pick=document.createElement('select'),apply=levelNode('button','确认');
     pick.setAttribute('aria-label',name+' · '+message);
     const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent=message;pick.append(placeholder);
     for(const {id,label} of rows) {const option=document.createElement('option');option.value=id;option.textContent=label;pick.append(option);}
     let busy=false;
     const sync=()=>{apply.disabled=busy||!canWriteLevel()||!pick.value;pick.disabled=busy;};
     apply.type='button';sync();
     pick.addEventListener('change',sync);
     apply.addEventListener('click',async()=>{
       if(busy||!pick.value)return;
       const chosen=pick.value;
       busy=true;sync();
       try {
         if(!canWriteLevel()||hudSwipeId()!==swipe||hudNativeGenerating(hudGenerating))throw Error('请回到当前分支最新楼层。');
         await adventureAction(live=>{
           if(live.当前遭遇?.战斗中)throw Error('请在脱战后确认。');
           const selected=name==='主角'?live.主角:live.同伴档案?.[name];
           if(!selected||name!=='主角'&&!partyCanProgress(selected)||selected.种族!==actor.种族)throw Error('角色或血统已改变。');
           const validation=bg3WowSpeciesOptions(selected);
           if(property==='施法属性'&&(!validation?.casting.includes(chosen)||selected.艾泽拉斯起源?.施法属性))throw Error('该选择不适用或已登记。');
           if(property==='血统豁免属性'&&(!validation?.saveAbility.includes(chosen)||selected.艾泽拉斯起源?.血统豁免属性))throw Error('该选择无效或已经登记。');
           const next=bg3WowSpeciesChoose(selected,{[property]:chosen},{restDay:live.世界与场景?.经过天数});
           if(JSON.stringify(next.艾泽拉斯起源)===JSON.stringify(selected.艾泽拉斯起源))throw Error('未完成可更换戏法的长休，或本次已更换。');
           return replacePartyActor(live,name,bg3Race.sync(next,selected));
         },pendingCampNote,name+'已确认种族'+(property==='施法属性'?'施法属性':property==='血统豁免属性'?'血统豁免属性':'戏法替换')+'，以实际角色记录为准。',undefined,{swipe});
       } catch(error){actionStatus(error.message);}
       finally {busy=false;sync();}
     });
     wrap.append(pick,apply);
   }
   if(casting)menu('选定种族施法属性',opt.casting.map(id=>({id,label:bg3WowAbilityNames[id]})),'施法属性');
   if(saveAbility)menu('选择血统能力豁免属性',opt.saveAbility.map(id=>({id,label:bg3WowAbilityNames[id]})),'血统豁免属性');
   if(cantrip)menu('更换法师戏法',opt.cantrip.filter(x=>x.id!==(old.精灵戏法??'prestidigitation')),'精灵戏法');
   parent.append(wrap);
 }
}

function bg3AuditSorceryRest(actor,previous,mode){
 const level=actor?.职业等级?.术士?.等级;
 if(!actor||!Number.isInteger(level)||level<5||['等待重塑','永久死亡'].includes(actor.职业巫妖化?.阶段))return actor;
 const source=previous?.职业资源, target=actor.职业资源??{};
 const points=target.术法点, prior=source?.术法点??points;
 if(!points||!prior||!Number.isInteger(points.上限)||!Number.isInteger(prior.剩余))return actor;
 const used=source?.术法复苏?.剩余??(target.术法复苏?.剩余??1);
 if(mode==='long')return {...actor,职业资源:{...target,术法复苏:{上限:1,剩余:1,恢复:'长休'}}};
 const before=Math.max(0,Math.min(prior.剩余,points.上限));
 const base=Math.min(Number.isInteger(points.剩余)?Math.max(0,points.剩余):before,before);
 const amount=mode==='short'&&used>0?Math.min(points.上限-base,Math.floor(level/2)):0;
 if(!amount&&target.术法复苏?.剩余===(used>0?1:0)&&base===points.剩余)return actor;
 return {...actor,职业资源:{...target,术法点:{...points,剩余:base+amount},术法复苏:{上限:1,剩余:amount||!used?0:1,恢复:'长休'}}};
}
function restAtCamp(state, long, useSorcerousRest=false) {
  if (state.当前遭遇?.战斗中) throw new Error('战斗尚未结束，不能休息。');
  const scene = state.世界与场景;
  if (long && scene.章节 === '序章') throw new Error('燃烧的螺壳舰上无法扎营长休，请先冲往舵室逃离阿弗纳斯。');
  const {cost,tempHp,medic,smith} = traitCampBenefits(state);
  if (long ? scene.营地补给 < cost : scene.短休剩余 < 1) throw new Error(long ? '补给不足 ' + cost + '。' : '本日短休次数已用完。');
  const rest = (actor,key,travelling) => {
    const nightmares = hasActorTrait(actor,'trait_nightmares');
    const ratio = long ? (nightmares ? .85 : 1) :
      hasActorTrait(actor,'trait_old_wound') ? .35 : medic ? .7 : .5;
    let rested = resetActorEffects(restCombatActor(bg3Race.sync(actor),key,long,ratio),long);
     if(long&&rested.萨满图腾)rested={...rested,萨满图腾:{已用原初:false,末次布设:0,末次脉冲:0,影响:[]}};
    rested=wow13MetaPruneHp(actor,rested);
    rested=wow13ClearMetaAfterRest(rested);
    rested=bg3AuditSorceryRest(rested,actor,long?'long':useSorcerousRest?'short':'pass');
    rested=bg3RcRest(rested,actor,long?'long':'short');
    if (long && travelling && tempHp && !nightmares) rested = {...rested,生命值:{
      ...rested.生命值,临时:Math.max(actor.生命值?.临时 ?? 0,tempHp),
    }};
    return long ? bg3KhRest(bg3WowAfterRest(resetActorTraitCharges(rested),scene.经过天数+1),scene.经过天数+1) : rested;
  };
  const party = Object.fromEntries(Object.entries(state.同伴档案).map(([name,actor]) =>
    [name, (long ? partyCanProgress(actor) : actor.位置 === '在队') ? rest(actor,'状态',actor.位置 === '在队') : actor]));
  let player = rest(state.主角,'生命状态',true);
  if (smith) player = addGearEffect(player,{名称:'锋锐整备',来源:'随行修械手',结束:'遭遇结束',说明:'武器命中 +1，持续至下次短休或遭遇结束。'});
  const next = { ...state, 主角:player, 同伴档案:party,
    世界与场景:long ? reconcileSceneClock({ ...scene, 营地补给:scene.营地补给-cost, 经过天数:scene.经过天数+1, 短休剩余:2, 时间段:'清晨' },scene) :
      { ...scene, 短休剩余:scene.短休剩余-1 } };
  const effectsSettled = clearLostConcentrationEffects(next);
  return long ? bg3Withers.registerRest(alpha2TrapperRest(r22aAllowInscription(resetTraitRewardAfterLongRest(advanceFactions(act1ResetRest(effectsSettled),1)),r22aSpecRoutes))) : effectsSettled;
}

function alchemyMaterials(inventory, recipe) {
  const remaining = inventory.map(item => item.数量);
  const materials = recipe.materials.map(material => {
    const matches = inventory.map((item,i) => material.keywords.some(key => item.名称.includes(key)) ? i : -1).filter(i => i >= 0);
    const available = matches.reduce((sum,i) => sum + remaining[i],0);
    let used = 0;
    for (const i of matches) {
      const debit = Math.min(remaining[i], material.qty-used);
      remaining[i] -= debit;
      used += debit;
    }
    return { ...material, available };
  });
  return { materials, remaining, ready:materials.every(item => item.available >= item.qty) };
}
function craftAlchemy(state, recipe, recipes) {
  if (act1AlchemyBlocked(state)) throw new Error('当前无法展开炼金箱。');
  const old = state.主角.关键物品;
  const { ready, remaining } = alchemyMaterials(old,recipe);
  if (!ready) throw new Error('炼金材料不足。');
  const inventory = old.map((item,i) => ({ ...item, 数量:remaining[i] })).filter(item => item.数量);
  const bonus = campAlchemyBonuses(state,recipe,recipes);
  const quantity = recipe.output.数量 + bonus.total;
  const existing = inventory.find(item => canonicalBg3Term(item.名称) === recipe.output.名称);
  if (existing) {
    existing.名称 = recipe.output.名称;
    existing.数量 += quantity;
  }
  else inventory.push({ ...recipe.output,数量:quantity });
  const actor = bonus.trait ? spendActorTraitCharge(state.主角,'trait_keen_nose') : state.主角;
  const next = { ...state, 主角:{ ...actor, 关键物品:inventory } };
  return bonus.box ? act1SpendAlchemy(next) : next;
}

function rollCheck(actor, name, input, skillList, roll = rollDie) {
  const { check, dc, guidance } = input;
  if (!name || !check.trim() || !Number.isInteger(dc) || dc < 1 || dc > 35) throw new Error('请填写检定项和 1～35 的难度。');
  const bonus = actorCheckBonus(actor,check,skillList,input.ability);
  const mode = gearCheckMode(actor,canonicalBg3Term(check),input.mode,bonus.ability);
  const modifier = bonus.value + (guidance ? roll(4) : 0) + (input.powerBonus ?? 0);
  const firstRoll = applyHalflingLucky(actor,roll(20),roll);
  const first = firstRoll.value;
  const secondRoll = mode === '常规' ? null : applyHalflingLucky(actor,roll(20),roll);
  const second = secondRoll ? secondRoll.value : null;
  const luckyNotes = [firstRoll,secondRoll].filter(item => item?.rerolled).map(item => '半身人幸运重掷自然 1（1→'+item.value+'）');
  const score = checkDie(first,second,mode);
  const total = score + modifier;
  const result = checkOutcome(score,total,dc,actor);
  return { 发起人:name, 检定项:check, 难度DC:dc, 掷骰d20:score, 修正值:modifier, 总值:total,
    判定:result, 后果摘要:[second === null ? '' : '骰面 '+first+' / '+second,...luckyNotes,guidance ? '含神导术' : '',
      input.powerBonus ? '幸运的彼界 +' + input.powerBonus : '',input.inspired ? '使用激励重骰' : ''].filter(Boolean).join(' · '),
    来源:'HUD亲手掷骰', 模式:mode };
}

function rerollAutomaticCheck(original,roll,actor) {
  const first = roll(20);
  const second = original.模式 === '常规' ? null : roll(20);
  const score = checkDie(first,second,original.模式);
  const total = score + original.修正值;
  return { ...original,掷骰d20:score,总值:total,判定:checkOutcome(score,total,original.难度DC,actor),
    后果摘要:['使用激励重骰',second === null ? '' : '骰面 '+first+' / '+second,
      original.神导术 ? '保留神导术加值' : '',
      original.后果摘要.match(/幸运的彼界 \+\d+/)?.[0]].filter(Boolean).join(' · ') };
}
const taskPriority = { 高:0, 中:1, 低:2 };
function orderedTasks(tasks) {
  const entries = Object.entries(tasks ?? {});
  return { active:entries.filter(([,item]) => item.状态 === '进行中').sort(([,a],[,b]) =>
    (taskPriority[a.关注度] ?? 1) - (taskPriority[b.关注度] ?? 1)), archive:entries.filter(([,item]) => item.状态 !== '进行中') };
}
function searchLore(query, lore, catalog, rules) {
  const clean = input => input.toLowerCase().replace(/[\s？?，,。！!]+/g,'');
  const input = clean(query);
  if (!input) return lore.slice(0,8);
  const all = [...lore,...catalog.classes.map(item => ({ title:item.name, summary:item.summary, category:'职业' })),
    ...rules.spellsAndFeatures.map(item => ({ title:item.name, summary:item.summary, category:'法术与特性' }))];
  return all.map(item => {
    const keys = [item.title,...(item.keywords ?? [])].map(clean);
    const score = Math.max(...keys.map(key => key === input ? 5 : key.includes(input) || input.includes(key) ? 3 : 0),
      clean(item.summary ?? '').includes(input) ? 1 : 0);
    return { item,score };
  }).filter(match => match.score > 0).sort((a,b) => b.score-a.score).slice(0,8).map(match => match.item);
}


function addGearEffect(actor,effect) {
  return {...actor,状况:[...(actor.状况 ?? []).filter(old=>old.名称!==effect.名称),effect]};
}

function useWornPower(state,id,slot,name,gear = []) {
  let member = activePartyActor(state,id);
  const power = stockRule(name)?.active;
  const view = member && equipmentView(member,gear);
  if (!power || view?.穿戴?.[slot]?.名称 !== name) throw new Error('这件装备已不在原来的位置。');
  member = { ...member,...view };
  const row=gear13Row(member,gear13AttackSlot(slot))??member.穿戴?.[slot];
  if (!gear13StockRemaining(row)||statusPresent(member,power+'已用')) throw new Error('本次充能已消耗，长休后恢复。');
  let effect;
  if (power === '微储') {
    const pool = member.法术位?.一环;
    if (!pool || pool.剩余 >= pool.上限) throw new Error('需要先消耗一个普通一环法术位。');
    const next = {...pool,剩余:pool.剩余+1};
    member = {...member,法术位:{...member.法术位,一环:next}};
    effect = '一环法术位 +1（'+next.剩余+'/'+next.上限+'）';
  } else if (power === '解毒') {
    if (!statusPresent(member,'中毒')) throw new Error('当前未中毒。');
    member = {...member,状况:member.状况.filter(row=>row.名称!=='中毒')};
    effect = '解除中毒';
  } else {
    if (member.生命值?.当前!==0) throw new Error('仅在濒死时可用。');
    member = withCombatHealth({...member,状况:(member.状况 ?? []).filter(e=>e.名称!=='伤势稳定'),生命值:{...member.生命值,当前:1}},id==='主角'?'生命状态':'状态');
    effect = '恢复 1 HP';
  }
  const key=Object.hasOwn(member.穿戴,slot)?slot:gear13AttackSlot(slot);
  const charge=gear13StockCharge(row);
  member={...member,穿戴:{...member.穿戴,[key]:{...row,装备次数:{...row.装备次数,[charge.id]:0}}}};
  member = addGearEffect(member,{名称:power+'已用',来源:name,结束:'长休',说明:'长休恢复充能'});
  return {state:replacePartyActor(state,id,member),note:id+'使用'+name+'，'+effect+'，已结算，长休恢复次数。'};
}

function debitStock(member,row,rule) {
  const index = (member.关键物品 ?? []).findIndex(entry=>entry.名称===row.名称 && entry.备注===row.备注 &&
    entry.剩余次数===row.剩余次数);
  if (index<0) throw new Error('这件物品的库存已变动。');
  const bag = member.关键物品.slice();
  const {剩余次数,...old} = bag[index];
  const charges = 剩余次数 ?? rule.uses ?? 1;
  if (charges>1) bag[index] = {...old,剩余次数:charges-1};
  else if (old.数量>1) bag[index] = {...old,数量:old.数量-1};
  else bag.splice(index,1);
  return {...member,关键物品:bag};
}

function useCatalogSupply(state,id,row,catalog,roll=rollDie,target=id) {
  const member = activePartyActor(state,id);
  if (!member) throw new Error('使用者已离队。');
  const rule = stockRule(row.名称);
  if (!rule || rule.carry || rule.material) throw new Error('这件物品不按次消耗。');
  const fight = state.当前遭遇;
  if (rule.food && fight?.战斗中) throw new Error('脱战后再整理补给。');
  const debited = debitStock(member,row,rule);
  let next = replacePartyActor(state,id,debited);
  let subject = target===id ? debited : activePartyActor(next,target);
  let result;
  if (rule.revive) {
    const dead = next.同伴档案[target];
    if (dead?.位置!=='阵亡' || !dead.生命值) throw new Error('请先选择一名阵亡同伴。');
    subject = withCombatHealth({...dead,位置:'营地',状态:'重伤',生命值:{...dead.生命值,当前:1,临时:0},专注:null},'状态');
    result = target+'复活，1 HP，已回营地';
  } else if (!subject) throw new Error('目标已离队。');
  else if (rule.food) {
    const scene = state.世界与场景;
    const amount = rule.food+(hasActorTrait(state.主角,'trait_pack_mule') ? 10 : 0);
    next = {...next,世界与场景:{...scene,营地补给:scene.营地补给+amount}};
    result = '营地补给 +'+amount;
  } else if (rule.heal) {
    const hp = subject.生命值;
    if (!hp || hp.当前>=hp.最大 || (hp.当前===0 && id===target)) throw new Error('请选择受伤的目标，濒死者需要同伴救治。');
    const [,count,sides,extra] = rule.heal.match(/(\d+)d(\d+)\+(\d+)/);
    const dice = Array.from({length:Number(count)},()=>roll(Number(sides)));
    const total = dice.reduce((a,b)=>a+b,Number(extra));
    const heal = Math.min(hp.最大-hp.当前,total);
    subject = withCombatHealth({...subject,生命值:{...hp,当前:hp.当前+heal}},target==='主角'?'生命状态':'状态');
    if (subject.状况) subject.状况 = subject.状况.filter(e=>e.名称!=='伤势稳定');
    result = target+' '+dice.join('+')+'+'+extra+' = '+total+'，实际恢复 '+heal+' HP';
  } else if (rule.stabilize) {
    if (target===id || subject.生命值?.当前!==0 || statusPresent(subject,'伤势稳定')) throw new Error('请选择尚未稳定的濒死同伴。');
    subject = addGearEffect(subject,{名称:'伤势稳定',来源:row.名称,结束:'短休',说明:'停止死亡豁免，受伤或恢复生命后解除。'});
    result = target+'伤势稳定，生命值不变';
  } else if (rule.buff) {
    if (rule.turns && !fight?.战斗中) throw new Error('回合效果请在遭遇中启用，探索时可填入行动。');
    if (statusPresent(subject,rule.buff)) throw new Error('该效果正在持续，不重复扣除。');
    if (rule.buff==='抗毒') subject={...subject,状况:(subject.状况??[]).filter(e=>e.名称!=='中毒')};
    const expiry = rule.turns ? {结束:'第几回合',回合:fight.回合数+rule.turns} : {结束:rule.short?'短休':'长休'};
    subject=addGearEffect(subject,{名称:rule.buff,来源:row.名称,说明:rule.traits,...expiry});
    result=target+'获得'+rule.buff+'，'+rule.traits;
  } else {
    result='消耗已记账，效果随行动结算：'+rule.traits;
  }
  next=replacePartyActor(next,target,subject);
  return {state:next,note:id+'使用'+row.名称+' ×1，'+result+'。不要重复扣除或重复发放。'};
}


function traitCampBenefits(state) {
  const actor = state.主角;
  const base = act1CampCost(state);
  const chef = hasActorTrait(actor,'trait_camp_chef');
  const fragile = hasActorTrait(actor,'trait_fragile_stomach');
  return {
    cost:base-5*Number(chef)+5*Number(fragile),
    tempHp:chef ? (base===20 ? 6 : 4) : (base===20 ? 4 : 0),
    medic:hasActorTrait(actor,'trait_battlefield_medic'),
    smith:hasActorTrait(actor,'trait_field_smith'),
    nightWatch:hasActorTrait(actor,'trait_night_owl'),
  };
}

function campAlchemyBonuses(state,recipe,recipes) {
  const box = act1AlchemyBonus(state,recipe,recipes);
  const trait = Number(Boolean(actorTraitCharge(state.主角,'trait_keen_nose')?.剩余));
  return {box,trait,total:box+trait};
}

function traitCheckActor(state,id) {
  return id==='player' ? state.主角 : id?.startsWith('companion:') ? activePartyActor(state,id.slice('companion:'.length)) : null;
}

function canUseTraitReroll(state,lock,id) {
  const latest = state?.跑团检定?.最近检定;
  if (!lock || !latest || traitRollChanged(lock) || !actorTraitCharge(state.主角,id)?.剩余 ||
      !Object.entries(lock.result).every(([key,value])=>latest[key]===value)) return false;
  if (id==='trait_legendary_composure') return Boolean(traitCheckActor(state,lock.actorId)) &&
    !latest.检定项.includes('豁免') && ['失败','大失败'].includes(latest.判定);
  return id==='trait_lucky_break' && lock.actorId==='player';
}

function applyTraitReroll(state,lock,id,roll = rollDie) {
  if (!canUseTraitReroll(state,lock,id)) throw new Error('当前无法用这项特质改判。');
  const old = lock.result;
  const legendary = id==='trait_legendary_composure';
  const die = roll(20);
  const face = legendary ? die : Math.max(die,old.掷骰d20);
  const modifier = old.修正值+(legendary ? 2 : 0);
  const total = face+modifier;
  const outcome = checkOutcome(face,total,old.难度DC,traitCheckActor(state,lock.actorId));
  const label = legendary ? '绝境破局者 · 重掷 '+die+'，加值 +2' : '吉人天相 · 加掷 '+die+'，取 '+face;
  const note = label+'，总值 '+total+' / DC '+old.难度DC+' · '+outcome;
  const result = {...old,掷骰d20:face,修正值:modifier,总值:total,判定:outcome,
    ...(legendary && {模式:'常规'}),后果摘要:[old.后果摘要,note].filter(Boolean).join(' · ')};
  return {result,note,state:{...state,主角:spendActorTraitCharge(state.主角,id),
    跑团检定:{...state.跑团检定,最近检定:result,HUD掷骰:{...lock,result,usedTrait:id}}}};
}

let dicePending = false;
const adventure = id => document.getElementById(id);
const actionStatus = (message) => { adventure('adventure-feedback').textContent = message; };

async function adventureAction(change, queue, note, chatFields, gearDurable) {
  try {
    const warning = await saveHudChange(change,queue,note,chatFields,undefined,gearDurable);
    actionStatus(warning || '已保存。');
    return true;
  } catch (error) {
    actionStatus(error.message);
    return false;
  }
}

const hudSwipeId = () => host?.chat?.[messageId]?.swipe_id ?? 0;
const hudRollActors = state => levelActorChoices(state).filter(entry => entry.id === 'player' || entry.actor.位置 === '在队');
function readHudRollLock(state = levelState()) {
  const lock = state?.跑团检定?.HUD掷骰;
  if (lock?.messageId === messageId) return lock.swipeId === hudSwipeId() ? lock : null;
  const helper = hudLevelHelper();
  const stored = helper.getVariables?.({type:'chat'})?.[hudRollLockKey];
  return stored?.swipeId === undefined || stored.swipeId === hudSwipeId() ? currentHudRollLock(messageId,stored) : null;
}

function paintHudRollLock(state) {
  const lock = readHudRollLock(state);
  const writable = !hudGenerating && !dicePending && canWriteLevel(false);
  const points = partyInspiration(state ?? {}).点数;
  const activeActor = lock && state?.主角 ? hudRollActors(state).find(item => item.id === lock.actorId)?.actor : null;
  const inspiration = Boolean(activeActor) && canUseHudRoll(lock,true,state?.跑团检定?.最近检定,points);
  const luckyPool = luckyPoolOf(activeActor);
  const luckyReady = canUseLuckyRoll(lock,activeActor,state?.跑团检定?.最近检定);
  const inspirationButton = adventure('dice-inspiration');
  inspirationButton.hidden = !inspiration;
  inspirationButton.disabled = !writable;
  inspirationButton.textContent = '激励重骰（'+points+'/4）';
  const luckyButton = adventure('dice-lucky');
  luckyButton.hidden = !luckyReady;
  luckyButton.disabled = !writable;
  if (luckyReady) luckyButton.textContent = '幸运改命（'+luckyPool.剩余+'/'+luckyPool.上限+'）';
  const traits = traitRerollButtons.filter(([id])=>canUseTraitReroll(state,lock,id)).map(([id,name])=>{
    const button = levelAction(traitChargeLabel(state.主角,id,name),()=>void useHudTraitReroll(id));
    button.disabled = !writable;
    return button;
  });
  adventure('roll-trait-actions')?.replaceChildren?.(...traits);
  adventure('roll-actions').hidden = !inspiration && !luckyReady && !traits.length;
}

const r22aSpecOptions={"5302":{"cls":"圣武士","key":"黑锋符文","labels":["鲜血","冰霜","邪恶"]},"5318":{"cls":"游侠","key":"恶魔猎手","labels":["吞噬","浩劫","复仇"]}};
const r22aSpecRoutes={"圣武士":{"黑锋之誓 · 死亡骑士（D&D×WoW 2026）":[5302,3],"黑锋之誓 · 死亡骑士":[5302,3]},"游侠":{"恶魔猎手（D&D×WoW 2026）":[5318,3],"恶魔猎手":[5318,3]}};
function r22aSpecClass(actor,uid,routes){
  const def=r22aSpecOptions[uid];
  const row=actor?.职业等级?.[def?.cls];
  const options=routes?.[def?.cls];
  if(!row||!options||!Number.isInteger(row.等级)||row.等级<3||typeof row.子职!=='string')return null;
  const names=Object.hasOwn(options,row.子职)?options[row.子职]:[];
  if(names[0]!==uid)return null;
  return row;
}
function gearUi130RuneRow(actor,slot){
  if(slot!=='主手'&&slot!=='副手')return undefined;
  const held=actor?.穿戴;
  const canonical='近战'+slot;
  return held&&Object.hasOwn(held,canonical)?held[canonical]:held?.[slot];
}
function r22aRuneIdentity(item){
  return wow13RuneInstance(item)??(item?.名称?[item.名称,item.备注??'',item.装备类型??''].join('\u001f'):null);
}
function r22aChoiceActor(state,id){
  if(id==='player')return state.主角;
  const member=Object.hasOwn(state.同伴档案??{},id)?state.同伴档案[id]:null;
  return member?.位置==='在队'?member:null;
}
function r22aChooseSpec(state,id,uid,value,slot,routes,isMelee=()=>false) {
  const def=r22aSpecOptions[uid],raw=r22aChoiceActor(state,id),actor=raw&&gear13ProjectActor(raw,adventureEquipment,id==='player'?'主角':id);
  if(state.当前遭遇?.战斗中)throw new Error('请在脱战后确认选择。');
  if(!def?.labels.includes(value)||!r22aSpecClass(actor,uid,routes))throw new Error('当前没有可用的职业专精。');
  const choice={...actor.玩家职业专精};
  if(uid===5318){
    if(choice.恶魔猎手)throw new Error('恶魔猎手法术专精已选定。');
    choice.恶魔猎手=value;
  }else{
    const item=gearUi130RuneRow(actor,slot);
    if(actor.启用武器组==='远程'||!['主手','副手'].includes(slot)||!wow13RuneInstance(item)||!isMelee(item))throw new Error('请选择实际装备在手上的已知近战武器。');
    const old=choice.黑锋符文;
    const level=actor.职业等级?.圣武士?.等级??0;
    const day=state.世界与场景?.经过天数;
    const long=Number.isInteger(day)&&choice.长休可铭刻日===day;
    const comparison=old?.武器?.startsWith('装备实例:')?level:Object.values(actor.职业等级??{}).reduce((n,x)=>n+x.等级,0);
    const change=Boolean(old&&comparison>old.角色等级);
    if(!old&&!long)throw new Error('完成一次长休后，可以铭刻第一枚符文。');
    if(old&&old.符文===value&&!long)throw new Error('转移符文须在长休结束后。');
    if(old&&old.符文!==value&&!change)throw new Error('可在角色升级后更换符文类型。');
    if(old&&old.栏位!==slot&&old.武器!==r22aRuneIdentity(item)&&!long)throw new Error('转移符文须在长休结束后。');
    if(old&&old.武器!==r22aRuneIdentity(item)&&!long)throw new Error('转移符文须在长休结束后。');
    choice.黑锋符文={符文:value,栏位:slot,武器:r22aRuneIdentity(item),角色等级:level};
    delete choice.长休可铭刻日;
  }
  const next=uid===5302?wow13GrantBloodRune({...actor,玩家职业专精:choice}):{...actor,玩家职业专精:choice};
  return id==='player'?{...state,主角:next}:{...state,同伴档案:{...state.同伴档案,[id]:next}};
}
function r22aAllowInscription(state,routes){
  const day=state?.世界与场景?.经过天数;
  if(!Number.isInteger(day))return state;
  const ready=actor=>r22aSpecClass(actor,5302,routes)?wow13GrantBloodRune({...actor,玩家职业专精:{...actor.玩家职业专精,长休可铭刻日:day}}):actor;
  return {...state,主角:ready(state.主角),同伴档案:Object.fromEntries(Object.entries(state.同伴档案??{}).map(([id,a])=>
    [id,['在队','营地'].includes(a.位置)?ready(a):a]))};
}

function r22aWornMelee(item){
  const gear=gear13Core.resolveItem(item,adventureEquipment);
  return gear?.part==='近战武器';
}
function r22aSpecPanel(state,id,actor){
  const hostPanel=levelNode('div');
  hostPanel.className='experience-widget r22a-class-specialization';
  const uidList=[5302,5318].filter(uid=>r22aSpecClass(actor,uid,r22aSpecRoutes));
  if(!uidList.length)return document.createDocumentFragment();
  const swipe=hudSwipeId();
  for(const uid of uidList){
    const opt=r22aSpecOptions[uid];
    const explicit=uid===5318?wow13MartialRoute(actor,5318,3):null;
    const selected=explicit?({Devourer:'吞噬',Havoc:'浩劫',Vengeance:'复仇'})[wow13MartialBranch(explicit)]:null;
    const saved=selected??actor.玩家职业专精?.[opt.key];
    const val=uid===5302?saved?.符文:saved;
    const list=levelNode('div');list.className='level-choices';
    const title=levelNode('p',uid===5302?'黑锋符文':'恶魔猎手专精');
    const show=uid===5302&&saved?((wow13RuneItem(actor,saved)?.名称??(saved.武器.startsWith('装备实例:')?'刻印实例未持握':saved.武器.split('\u001f')[0]))+' · '+saved.符文):val;
    if(show)title.append(levelNode('small',' · '+show));
    list.append(title);
    let value=val??'',slot=saved?.栏位??'主手';
    const eligible=canWriteLevel(false)&&!hudGenerating&&!state.当前遭遇?.战斗中;
    const level=actor.职业等级?.圣武士?.等级??0;
    const day=state.世界与场景?.经过天数;
    const canInscribe=uid===5302&&Number.isInteger(day)&&actor.玩家职业专精?.长休可铭刻日===day;
    const canChangeRune=uid===5302&&saved&&(saved.武器?.startsWith('装备实例:')?level:Object.values(actor.职业等级??{}).reduce((n,x)=>n+x.等级,0))>saved.角色等级;
    if(uid===5318&&saved){hostPanel.append(list);continue;}
    if(uid===5302&&!canInscribe&&!canChangeRune){list.append(levelNode('small',saved?'更换符文需升级，转移同一符文需长休。':'完成长休后可选持握的近战武器铭刻。'));hostPanel.append(list);continue;}
    const pick=levelDropdown(uid===5302?'选择符文':'选择专精',[['','请选择'],...opt.labels.map(x=>[x,x])],value,v=>{value=v;});
    pick.querySelector('select').disabled=!eligible;
    list.append(pick);
    if(uid===5302){
      const weapons=['主手','副手'].map(x=>[x,gearUi130RuneRow(actor,x)]).filter(([,item])=>r22aWornMelee(item));
      if(!weapons.some(([key])=>key===slot))slot=weapons[0]?.[0]??'';
      const weapon=levelDropdown('铭刻武器',weapons.map(([key,item])=>[key,key+' · '+item.名称]),slot,v=>{slot=v;});
      weapon.querySelector('select').disabled=!eligible||!weapons.length;
      list.append(weapon);
    }
    if(uid===5318)list.append(levelNode('small','确认后按原规则固定。'));
    const feedback=levelNode('small');
    const button=levelAction('确认选择',async()=>{
      if(!value){feedback.textContent='请选择一项。';return;}
      if(!canWriteLevel(false)||hudGenerating||hudSwipeId()!==swipe){actionStatus('聊天楼层或分支已切换，请重新打开。');return;}
      button.disabled=true;
      const ok=await adventureAction(now=>r22aChooseSpec(now,id,uid,value,slot,r22aSpecRoutes,r22aWornMelee));
      if(!ok)button.disabled=false;
    });
    button.disabled=!eligible;
    list.append(button,feedback);
    hostPanel.append(list);
  }
  return hostPanel;
}
function alpha2CareerOperation(state,act,data={}){
 const p=state?.主角, day=state?.世界与场景?.经过天数;
 const need=(value,label)=>{if(!value)throw Error(label);};
 const label=(x,n)=>typeof x==='string'&&x.trim().length<=n&&x.trim().length>=1&&!/[<>\u0000-\u001f]/u.test(x);
 const confirmed=data.confirmed===true;
 need(p&&confirmed,'先确认桌上裁定或玩家操作。');
 if(act==='psionMeditate'){
  need(p.职业等级?.灵能师?.等级>=5,'需要本职灵能师5级。');
  const pool=p.职业资源??{}, dice=pool.灵能能量骰, med=pool.灵能复原;
  need(!state.当前遭遇?.战斗中&&p.生命值?.当前>0,'仅角色可行动且已完成战斗外的一分钟冥想时才能记录。');
  need(Number.isSafeInteger(dice?.剩余)&&Number.isSafeInteger(dice?.上限)&&dice.剩余>=0&&dice.剩余<dice.上限&&med?.上限===1&&med?.剩余===1,'需要已消耗的灵能骰与可用的灵能复原。');
  return {...state,主角:{...p,职业资源:{...pool,灵能能量骰:{...dice,剩余:dice.上限},灵能复原:{...med,剩余:0}}}};
 }
 if(act==='headshotRecharge'){
  need(p.职业等级?.枪手?.等级===20,'需要本职铳士20级。');
  const pool=p.职业资源??{}, risk=pool.风险骰, head=pool.爆头;
  need(p.生命值?.当前>0,'不能由失去行动能力的角色执行。');
  need(Number.isInteger(risk?.剩余)&&risk.剩余>=3&&risk.剩余<=risk.上限&&head?.剩余===0&&head?.上限===1,'需要已用尽的爆头和至少3枚风险骰。');
  return {...state,主角:{...p,职业资源:{...pool,风险骰:{...risk,剩余:risk.剩余-3},爆头:{...head,剩余:1}}}};
 }
 if(['begin','complete'].includes(act))need(p.职业等级?.死灵领主?.等级===20,'需要本职死灵领主20级。');
 need(Number.isSafeInteger(day)&&day>=0,'需要可核对的战役日。');
 need(!state.当前遭遇?.战斗中,'请先结束遭遇再记录已裁定的巫妖化状态。');
 const old=p.职业巫妖化;
 let next,hp=p.生命值;
 if(act==='begin'){
  need(!old&&hp?.当前>0&&label(data.site,120),'需要尚未开始仪式、可行动以及DM确认的隔绝场所。');
  next={阶段:'仪式中',地点:data.site.trim(),开始日:day};
 }else if(act==='cancel'){
  need(old?.阶段==='仪式中','只有未完成的仪式可以中止。');
  const result={...p};delete result.职业巫妖化;return {...state,主角:result};
 }else if(act==='complete'){
  need(old?.阶段==='仪式中'&&hp?.当前>0&&day-old.开始日>=30,'隔绝仪式尚未满30战役日。');
  need(label(data.jar,120)&&label(data.weakness,200),'需要DM确认的命匣及其可摧毁的弱点。');
  next={...old,阶段:'已巫妖化',生物类型:'不死生物',命匣:{名称:data.jar.trim(),弱点:data.weakness.trim(),状态:'完好'},完成日:day};
 }else if(act==='collapse'){
  need(old?.阶段==='已巫妖化'&&hp?.当前===0,'只有已巫妖化且已确认降至0 HP时可记录崩解。');
  if(old.命匣?.状态==='已毁')next={...old,阶段:'永久死亡',崩解日:day};
  else{
   need(Number.isInteger(data.die)&&data.die>=1&&data.die<=4,'需要DM真实掷出的d4（1–4）。');
   next={...old,阶段:'等待重塑',崩解日:day,最早重塑日:day+data.die+1};
  }
 }else if(act==='destroyJar'){
  need(['已巫妖化','等待重塑'].includes(old?.阶段)&&old.命匣?.状态==='完好','没有尚存的职业命匣。');
  next={...old,命匣:{...old.命匣,状态:'已毁'}};
  if(old.阶段==='等待重塑')next.阶段='永久死亡';
 }else if(act==='reform'){
  need(old?.阶段==='等待重塑'&&old.命匣?.状态==='完好'&&hp?.当前===0&&day>=old.最早重塑日,'命匣必须存在且已到重塑日期。');
  need(label(data.site,120),'请确认命匣五尺内可占据的空位。');
  next={...old,阶段:'已巫妖化',上次重塑:{日期:day,地点:data.site.trim(),不携带旧装备:true,旧身穿戴:p.穿戴??{}}};
  hp={...hp,当前:hp.最大,临时:0};
 }else throw Error('未支持的职业操作。');
 return {...state,主角:{...p,生命值:hp,职业巫妖化:next,...(act==='reform'?{生命状态:'健康',穿戴:{},护甲待确认:true}:{})}};
}

function alpha2CareerTerminal(state){
 const node=levelNode('div');
 const actor=state?.主角, lich=actor?.职业巫妖化;
 const job=actor?.职业等级??{};
 if(!lich&&job.死灵领主?.等级!==20&&job.枪手?.等级!==20&&!(job.灵能师?.等级>=5))return document.createDocumentFragment();
 node.className='experience-widget';
 const swipe=hudSwipeId();
 const controls=(title,act,fields=[],locked=false)=>{
  const box=levelNode('div');box.className='level-choices';
  const inputs={};
  for(const [key,caption,limit] of fields){
   const field=levelNode('input');field.type=key==='die'?'number':'text';field.maxLength=limit;
   if(key==='die'){field.min='1';field.max='4';field.step='1';}
   field.setAttribute('aria-label',caption);
   const row=levelNode('label',caption+' ');row.append(field);box.append(row);inputs[key]=field;
  }
  const btn=levelAction(title,async()=>{
   if(!canWriteLevel(false)||hudGenerating||hudSwipeId()!==swipe){actionStatus('聊天楼层或分支已切换，请重新打开。');return;}
   btn.disabled=true;
   const data={confirmed:true};
   for(const [key,input] of Object.entries(inputs))data[key]=key==='die'?Number(input.value):input.value;
   const ok=await adventureAction(now=>alpha2CareerOperation(now,act,data));
   if(!ok)btn.disabled=false;
  });
  btn.disabled=locked||!canWriteLevel(false)||hudGenerating;box.append(btn);node.append(box);
 };
 if(job.枪手?.等级===20){
  node.append(levelNode('p','爆头：短休或长休恢复，也可支付3枚风险骰恢复。'));
  controls('支付3枚风险骰恢复爆头','headshotRecharge',[],actor.职业资源?.爆头?.剩余!==0||(actor.职业资源?.风险骰?.剩余??0)<3);
 }
 if(job.灵能师?.等级>=5){
  const pv=actor.职业资源?.灵能能量骰, m=actor.职业资源?.灵能复原;
  node.append(levelNode('p','灵能复原：完成一分钟冥想后恢复灵能骰，每次长休一次。'));
  controls('记录已完成冥想','psionMeditate',[],!!state.当前遭遇?.战斗中||m?.剩余!==1||!(pv?.剩余<pv?.上限));
 }
 if(!lich&&job.死灵领主?.等级!==20)return node;
 const encounter=!!state.当前遭遇?.战斗中;
 const phase=lich?.阶段??'已具仪式资格';
 node.append(levelNode('p','职业巫妖化 · '+phase),levelNode('small','以下按钮记录已经由DM裁定的事实；升级本身不会完成仪式。'));
 if(lich?.命匣?.名称)node.append(levelNode('small','命匣：'+lich.命匣.名称+'（'+lich.命匣.状态+'）'));
 if(!lich)controls('确认开始仪式','begin',[['site','DM确认的隔绝地点',120]],encounter);
 if(phase==='仪式中'){
  const days=(state.世界与场景?.经过天数??0)-lich.开始日;
  node.append(levelNode('small','经过 '+days+'/30 战役日，隔绝与仪式连续性仍须DM确认。'));
  controls('确认完成仪式','complete',[['jar','命匣名称',120],['weakness','DM确认的命匣弱点',200]],encounter||days<30||job.死灵领主?.等级!==20);
  controls('记录仪式中止','cancel',[],encounter);
 }
 if(phase==='已巫妖化'&&actor.生命值?.当前===0)
  controls('确认身体崩解','collapse',lich.命匣?.状态==='完好'?[['die','DM已掷重塑d4',3]]:[],encounter);
 if(['已巫妖化','等待重塑'].includes(phase)&&lich.命匣?.状态==='完好')
  controls('记录命匣已毁','destroyJar',[],encounter);
 if(phase==='等待重塑'){
  node.append(levelNode('small','最早重塑：第 '+lich.最早重塑日+' 日。重塑不携带旧身装备。'));
  controls('确认重塑','reform',[['site','确认命匣五尺内的空位',120]],encounter||(state.世界与场景?.经过天数??0)<lich.最早重塑日);
 }
 return node;
}

function companionActions(entry) {
  const panel = experienceWidget(entry);
  const raid=levelEntries(levelState()).find(p=>p.id===entry.id);
  if(raid && entry.actor.位置==='在队')panel.append(r22aSpecPanel(levelState(),entry.name,entry.actor));
  const move = levelAction(entry.actor.位置 === '在队' ? '退回营地' : '招入随行',() =>
    adventureAction(state => changePartyPosition(state,entry.name)));
  if (entry.actor.位置 === '营地') move.className = 'enlist';
  move.disabled = !canWriteLevel();
  panel.append(move);
  return panel;
}

const bg3Withers = (function makeWithersFinal(cost=100){
 const field='守墓人服务';
 const get=s=>{
  const old=s?.[field];
  return {resident:old?.resident===true,sequence:old?.sequence??0,active:old?.active??null,last:old?.last??null};
 };
 const targets=s=>[
  ...(s?.主角?[{id:'player',name:s.主角.姓名??'主角',actor:s.主角}]:[]),
  ...Object.entries(s?.同伴档案??{}).filter(([,actor])=>actor&&typeof actor==='object')
     .map(([name,actor])=>({id:'companion:'+name,name:actor.姓名??name,actor})),
 ];
 const battle=s=>s?.当前遭遇?.战斗中===true;
 const reason=s=>!get(s).resident?'守墓人尚未入驻营地。':battle(s)?'战斗中不能更换职业。':'';
 function status(s){
  const x=get(s),r=reason(s);
  return {visible:x.resident,available:!r,reason:r,cost,coins:s?.主角?.金币??0,targets:targets(s),transaction:x.active};
 }
 const validPosition=c=>Number.isSafeInteger(c.messageId)&&c.messageId>=0&&Number.isSafeInteger(c.swipeId)&&c.swipeId>=0;
 const validBuild=a=>{
  const rows=Object.values(a?.职业等级??{});
  return Number.isSafeInteger(a?.等级)&&a.等级>=1&&a.等级<=20&&rows.length>0&&
    rows.every(r=>Number.isSafeInteger(r?.等级)&&r.等级>=1&&r.等级<=20)&&rows.reduce((sum,r)=>sum+r.等级,0)===a.等级;
 };
 const trapRank=a=>{
  const r=a?.职业等级?.游侠;
  return r?.等级>=3&&['陷阱大师（Heliana’s）','陷阱大师'].includes(r.子职)?r.等级:null;
 };
 function transition(s,e,c={}){
  const x=get(s);
  if(!s?.主角||!e||!['begin','cancel','commit'].includes(e.type)||!validPosition(c))throw Error('无效的操作或楼层。');
  if(e.type!=='begin'&&x.last?.id===e.id&&x.last?.type===e.type)return s;
  if(e.type==='begin'){
   const r=reason(s);if(r)throw Error(r);
   if(!targets(s).some(t=>t.id===e.targetId))throw Error('构筑对象不存在。');
   if(x.active&&x.active.messageId===c.messageId&&x.active.swipeId===c.swipeId&&x.active.targetId===e.targetId)return s;
   const sequence=x.sequence+1;
   return {...s,[field]:{...x,sequence,active:{id:[c.messageId,c.swipeId,sequence].join(':'),messageId:c.messageId,swipeId:c.swipeId,targetId:e.targetId,cost}}};
  }
  const t=x.active;
  if(!t||t.id!==e.id||c.messageId!==t.messageId||c.swipeId!==t.swipeId)throw Error('此构筑不属于当前楼层或已结束。');
  const next={...x,active:null,last:{id:t.id,type:e.type,targetId:t.targetId}};
  if(e.type==='cancel')return {...s,[field]:next};
  const r=reason(s);if(r)throw Error(r);
  if(!Number.isSafeInteger(s.主角.金币)||s.主角.金币<cost)throw Error('金币不足，需要 '+cost+' 金币。');
  const before=targets(s).find(row=>row.id===t.targetId)?.actor;
  if(!before||typeof c.rebuild!=='function')throw Error('构筑对象不可读取。');
  const actor=c.rebuild({actor:structuredClone(before),actorId:t.targetId,draft:e.draft});
  if(!validBuild(actor)||actor.等级!==before.等级||JSON.stringify(actor.经验??null)!==JSON.stringify(before.经验??null))throw Error('新构筑未通过等级或经验校验。');
  if(t.targetId==='player'){
   const result={...s,主角:{...actor,金币:s.主角.金币-cost},[field]:next};
   const traps=s.陷阱大师账本;
   if(traps?.ledger?.rest?.batchOpen&&trapRank(before)!==trapRank(actor))result.陷阱大师账本={
    ...traps,ledger:{...traps.ledger,rest:{...traps.ledger.rest,batchOpen:false}}};
   return result;
  }
  const name=t.targetId.slice('companion:'.length);
  return {...s,主角:{...s.主角,金币:s.主角.金币-cost},同伴档案:{...s.同伴档案,[name]:actor},[field]:next};
 }
 const campLabel=n=>/^(?:营地|荒野营地|河边营地|林地营地|幽暗地域营地|山地隘口安全营地|暗影诅咒之地营地|终焉光芒旅店营地|博德之门营地)(?:[·・—].{1,24})?$/u.test((n??'').trim());
 const camp=s=>campLabel(s?.世界与场景?.当前地点 || s?.世界与场景?.当前区域);
 function campaignMilestone(s,{campRest=false}={}){
  const scene=s?.世界与场景??{};
  if(['第二幕','第三幕'].includes(scene.章节))return true;
  if(scene.章节!=='第一幕')return false;
  const label=scene.当前地点??'';
  const established=new Set(['地精营地','荒野·地精营地','地精营地外院','破碎圣所','幽暗地域','山地隘口','复仇之炉']);
  const visited=Object.values(s?.旅途地图?.地点??{}).some(v=>v?.状态==='到访'&&established.has(v.名称));
  const cryptDone=Object.entries(s?.任务与剧情标记?.活跃任务??{}).some(([name,q])=>/^(?:探索遗迹|探索废墟|阴暗墓穴)$/u.test(name)&&q?.状态==='已完成');
  return established.has(label)||visited||((campRest||camp(s))&&cryptDone)||(campRest&&Number(s?.主角?.等级)>=3);
 }
 const unquoted=reply=>String(reply??'').replace(/“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*"|<[^>]*>/gu,'');
 const factual=reply=>unquoted(reply).split(/[。！？；\n]/u).filter(v=>!/(未曾|尚未|从未|并未|没有|还未|还没|未能|未到|不会|不曾|不在|不去|不是|无法|可能|如果|听说|据说|打算|将会|梦见|想象|似乎|传闻|试图)/u.test(v));
 function campArrival(s,reply){
  return camp(s)&&factual(reply).some(v=>/(?:守墓人|Withers).{0,24}(?:(?:走进|踏入|出现在|现身于|抵达|留在|住在)(?:了)?(?:你们的|此处的|附近的)?(?:荒野)?营地|(?:在)?营火旁(?:站定|等候|现身))/iu.test(v));
 }
 function registerRest(s){
  const x=get(s);return x.resident||!campaignMilestone(s,{campRest:true})?s:{...s,[field]:{...x,resident:true}};
 }
 function observe(s,b,prompt,reply){
  const x=get(b);
  const resident=x.resident||campaignMilestone(s)||campArrival(s,reply);
  const next={...x,resident,active:null,last:x.active?{id:x.active.id,type:'cancel',targetId:x.active.targetId}:x.last};
  // This is a payment boundary, not an invitation gate: dialogue never commits a build.
  const topic=[prompt,reply].map(x=>String(x??'')).join('\n');
  if(/守墓人|Withers/iu.test(topic)&&/更改职业|更换职业|改变职业|洗点|重塑职业|重新训练/u.test(topic)&&
     Number.isSafeInteger(b?.主角?.金币)&&s?.主角?.金币===b.主角.金币-cost)
    s={...s,主角:{...s.主角,金币:b.主角.金币}};
  if(!resident&&!b?.[field]){const n={...s};delete n[field];return n;}
  return {...s,[field]:next};
 }
 function projection(s){
  if(!get(s).resident)return '';
  return '守墓人已入驻营地。只有玩家提交洗点工坊才写入职业构筑、结算 '+cost+' 金币；正文不代为扣费或改职业。';
 }
 return {status,targets,transition,observe,projection,registerRest,atCamp:camp};
})();
let bg3RcHudActor='主角';
function bg3RcRenderPanel(state){
 const anchor=document.getElementById('hud-encounter');if(!anchor||!state?.主角)return;
 let panel=document.getElementById('bg3-rc-actions');
 const ids=['主角',...Object.keys(state.同伴档案??{})].filter(id=>bg3RcActions(state,id,[]).length);
 if(!ids.length){panel?.remove();return;}
 if(!ids.includes(bg3RcHudActor))bg3RcHudActor=ids[0];
 if(!panel){panel=document.createElement('details');panel.id='bg3-rc-actions';panel.className='hud-camp';panel.style.cssText='padding:.65rem;margin:.5rem 0;border:1px solid #907048;border-radius:.5rem';anchor.before(panel);}
 const lvRules=typeof levelRules==='undefined'?null:levelRules;
 const rows=lvRules?.spellsAndFeatures??[];
 const actions=bg3RcActions(state,bg3RcHudActor,Array.isArray(rows)?rows:Object.values(rows));
 const actor=bg3RcActor(state,bg3RcHudActor);
 const oldKey=panel.querySelector('select[data-rc-act]')?.value??'';
 const oldTarget=panel.querySelector('select[data-rc-target]')?.value??'';
 const snapshot=JSON.stringify([ids,actor.职业资源,actions,canWriteLevel(false),state.当前遭遇?.回合数,hudSwipeId(),hudGenerating]);
 if(panel.dataset.rcSnapshot===snapshot)return;
 panel.dataset.rcSnapshot=snapshot;
 const make=(tag,txt)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;return e;};
 const opts=(select,values,current)=>{for(const [id,label] of values){const option=make('option',label);option.value=id;select.append(option);}if(values.some(([id])=>id===current))select.value=current;};
 const summary=make('summary','职业行动 · RC1');
 const owner=make('select');owner.setAttribute('aria-label','行动角色');
 opts(owner,ids.map(id=>[id,id]),bg3RcHudActor);
 const choose=make('select');choose.dataset.rcAct='1';choose.setAttribute('aria-label','职业行动');
 opts(choose,actions.map(a=>[a.key,a.label]),oldKey);
 const target=make('select');target.dataset.rcTarget='1';target.setAttribute('aria-label','行动对象或法术');
 const note=make('p');note.style.whiteSpace='pre-wrap';
 const pools=make('p',Object.entries(actor.职业资源??{}).filter(([key])=>bg3RcManaged.has(key)||key==='激斗点').map(([key,v])=>key+' '+v.剩余+'/'+v.上限).join(' · '));
 const checked=make('input');checked.type='checkbox';
 const agree=make('label');agree.append(checked,document.createTextNode(' 确认行动时机、距离、对象与实际结果依据'));
 const apply=make('button','结算职业行动');apply.type='button';
 const work=()=>actions.find(a=>a.key===choose.value);
 let busy=false;
 const sync=()=>{const a=work();apply.disabled=busy||!a||!checked.checked||!canWriteLevel(false)||typeof hudNativeGenerating==='function'&&hudNativeGenerating(hudGenerating)||!target.hidden&&!target.value;};
 const refresh=current=>{const a=work();target.replaceChildren();target.hidden=!a||!a.options&&!a.spells;
  const entries=a?.spells?.map(x=>[x.name,x.name+' · '+x.spellLevel+'环'])??a?.options?.map(x=>[x,x])??[];
  target.style.display=target.hidden?'none':'';
  if(!target.hidden)opts(target,[['','请选择'],...entries],current);
  note.textContent=(a?.help??'')+(!target.hidden&&!entries.length?'\n无符合等级、状态和已登记条件的选项。':'');
  checked.checked=false;sync();};
 owner.addEventListener('change',()=>{bg3RcHudActor=owner.value;panel.dataset.rcSnapshot='';bg3RcRenderPanel(levelState()??state);});
 choose.addEventListener('change',()=>refresh(''));
 target.addEventListener('change',()=>{checked.checked=false;sync();});checked.addEventListener('change',sync);
 const swipe=hudSwipeId();
 apply.addEventListener('click',async()=>{
  const a=work();if(!a||apply.disabled||swipe!==hudSwipeId())return;
  busy=true;sync();let result;
  try{
   const id=bg3RcHudActor,key=a.key,value=target.value;
   const ok=await adventureAction(live=>{
    result=bg3RcUse(live,id,key,value,Array.isArray(rows)?rows:Object.values(rows));return result.state;
   },pendingCampNote,()=>result.note,undefined,{swipe});
   if(ok)note.textContent=result.note;else note.textContent=(adventure('adventure-feedback')?.textContent??'行动未保存。');
  }finally{busy=false;checked.checked=false;sync();}
 });
 panel.replaceChildren(summary,owner,choose,target,pools,note,agree,apply);refresh(oldTarget);
}

function renderCamp(state) {
  renderRespecCamp(state);
  const camp = adventure('camp-recipes');
  if (!camp?.replaceChildren || !state.主角) return;
  const scene = state.世界与场景;
  adventure('camp-short').textContent = '短休（余 ' + scene.短休剩余 + '/2）';
  const fighting = Boolean(state.当前遭遇?.战斗中);
  adventure('camp-short').disabled = !canWriteLevel() || !scene.短休剩余 || fighting;
  adventure('camp-short').title = fighting ? '战斗尚未结束' : '';
  const {cost,tempHp,medic,smith,nightWatch} = traitCampBenefits(state);
  const tags = [medic && '战地急救手 · 全队短休回复 70%',smith && '随行修械手 · 武器命中 +1',
    hasActorTrait(state.主角,'trait_old_wound') && '旧伤逢阴作痛 · 主角短休回复 35%',
    hasActorTrait(state.主角,'trait_nightmares') && '浅眠噩梦 · 主角长休恢复至 85%，无营地临时生命',
    nightWatch && '夜行守望者 · 夜袭免受惊',hasActorTrait(state.主角,'trait_heavy_sleeper') && '雷打不动 · 请让同伴值夜',
    hasActorTrait(state.主角,'trait_camp_chef') && '行军妙厨 · 长休少耗 5 补给，临时生命 '+tempHp,
    hasActorTrait(state.主角,'trait_fragile_stomach') && '水土不服 · 长休多耗 5 补给',
    (partitionActorTraits(state.主角).positive.some(rule=>actorTraitCharge(state.主角,rule.id))) && '长休恢复特质次数'].filter(Boolean);
  adventure('camp-traits').hidden = !tags.length;
  adventure('camp-traits').textContent = tags.join(' · ');
  adventure('camp-long').textContent = '长休（耗 ' + cost + ' 补给）';
  adventure('camp-long').disabled = !canWriteLevel() || scene.营地补给 < cost || scene.章节 === '序章' || fighting;
  adventure('camp-long').title = fighting ? '战斗尚未结束' : '';
  adventure('camp-budget').textContent = '短休 '+scene.短休剩余+'/2 · 营地补给 '+scene.营地补给;
  const recipes = campRecipesFor(state);
  const available = recipes.filter(({status}) => status.ready);
  adventure('camp-recipes-empty').hidden = available.length > 0;
  camp.replaceChildren(...available.map(recipe => campRecipeCard(state,recipe)));
  if (adventure('camp-recipe-book').open) paintRecipeBook(state,recipes);
}

function campRecipesFor(state) {
  const items = state.主角.关键物品 ?? [];
  return adventureGear.map(recipe => ({recipe,status:alchemyMaterials(items,recipe)}));
}

function campRecipeCard(state,{recipe,status}) {
  const card = levelNode('article');
  card.append(levelNode('h4',recipe.name),levelNode('p',recipe.effect),levelNode('p',
    status.materials.map(item => item.label+' '+item.available+'/'+item.qty).join(' · ')));
  if (status.ready) {
    const bonus = campAlchemyBonuses(state,recipe,adventureGear);
    let extra = 0;
    const craft = levelAction(bonus.total===2 ? '炼制（+2）' : bonus.trait ? '炼制（毒理直觉 +1）' : bonus.box ? '炼制（炼金箱 +1）' : '炼制',() => adventureAction(now => {
      extra = campAlchemyBonuses(now,recipe,adventureGear).total;
      return craftAlchemy(now,recipe,adventureGear);
    },pendingCampNote,() => '营地炼制：'+recipe.name+(extra ? '，额外产出 '+extra+' 份，已入账。' : '，已入账。')));
    craft.disabled = !canWriteLevel() || act1AlchemyBlocked(state);
    card.append(craft);
  }
  return card;
}

function paintRecipeBook(state,recipes = campRecipesFor(state)) {
  adventure('camp-recipe-list').replaceChildren(...recipes.map(recipe => campRecipeCard(state,recipe)));
}

function fillAct1Action(text, box) {
  const outside = window.parent;
  const input = outside.document.querySelector('#send_textarea');
  if (!input || input.disabled || input.readOnly || (input.value && input.value !== text)) {
    box.value = text;
    box.hidden = false;
    box.focus();
    box.select();
    actionStatus('已备好行动文字，请复制到酒馆输入框。');
    return;
  }
  input.value = text;
  input.dispatchEvent(new outside.Event('input',{bubbles:true}));
  input.focus();
  actionStatus('已填入行动，确认后由你发送。');
}

function renderAct1Asset(state) {
  const panel = adventure('hud-act1-asset');
  if (!panel?.replaceChildren) return;
  const status = state.世界与场景.章节 === '第一幕' ? act1AssetStatus(state,levelRules) : null;
  panel.hidden = !status;
  panel.replaceChildren();
  if (!status) return;
  const { id,asset,record,ready,reason,confirmed,remaining } = status;
  const destination = adventure(['mobile_camp','alchemy_case'].includes(id) ? 'camp-asset-actions' : 'player-asset-actions');
  if (panel.parentElement !== destination) destination.append(panel);
  const write = canWriteLevel();
  const toolbar = levelNode('div');
  toolbar.className = 'hud-actions';
  const draftBox = levelNode('textarea');
  draftBox.readOnly = true;
  draftBox.hidden = true;
  draftBox.setAttribute('aria-label','可复制的资产行动');
  const count = id === 'safehouse_ledger' ? ' · 已查 ' + Object.keys(record.已获线索).length + '/6 区' :
    remaining === undefined ? '' : ' · 余 ' + remaining + '/' + (['zhent_channel','veteran_contacts'].includes(id) ? 2 : 1);
  let detail = reason;
  if (ready && act1StoryIds.includes(id)) detail = confirmed
    ? '剧情已确认，现在可由你决定是否结算。' : '先填入请求并发送。得到剧情确认后，可在新楼层亲手结算。';
  if (ready && id === 'weave_meter') detail = status.fallback ? '在队无人拥有合法的一环法术位，可改领卷轴。' : '选择要补回一环法术位的角色。';
  panel.append(levelNode('h3',asset.名称+count),levelNode('p',asset.备注),levelNode('p',detail),toolbar,draftBox);

  if (ready && act1StoryIds.includes(id) && !confirmed) {
    const request = levelAction(act1Assets[id].button,() => fillAct1Action(act1Request(id),draftBox));
    request.disabled = !write;
    toolbar.append(request);
  }
  if (ready && (id === 'weave_meter' || confirmed)) {
    let value;
    let options = [];
    if (id === 'zhent_channel') options = adventureStock.filter(item => act1StockIds.includes(item.id)).map(item => [item.id,item.name]);
    if (id === 'weave_meter') options = status.fallback ? [[act1WeaveScroll,'侦测魔法卷轴']] :
      status.slots.map(item => [item.id + ':' + item.slot,item.label]);
    if (options.length) {
      value = options[0][0];
      toolbar.append(levelDropdown(id === 'zhent_channel' ? '选择货品' : '选择恢复项',options,value,next => { value = next; }));
    }
    const verbs = { zhent_channel:'确认调货',safehouse_ledger:'确认领取线索',veteran_contacts:'确认援军入场',weave_meter:'确认使用魔网仪' };
    const use = levelAction(verbs[id],() => void adventureAction(
      live => applyAct1Asset(live,id,value,levelRules,adventureStock,rollDie),
      pendingCampNote,() => asset.名称+'已由玩家确认结算'+(value ? '（'+options.find(([key]) => key === value)?.[1]+'）' : '')+'。采用楼层状态结果，无须重复发放、增援或扣减。',
    ));
    use.disabled = !write;
    toolbar.append(use);
  }
  for (const [region, entry] of Object.entries(record.已获线索)) {
    const clue = levelNode('details');
    clue.append(levelNode('summary',entry.区域+' · 已获情报'),levelNode('p',entry.情报));
    if (write && act1KnownRoute(state,region)) clue.append(levelAction('填入这条探索行动',() => fillAct1Action(entry.行动,draftBox)));
    panel.append(clue);
  }
  if (!write && status.ready) panel.append(levelNode('p','切到最新可写楼层即可操作。'));
}

function renderFactions(state) {
  const box = adventure('hud-factions');
  if (!box?.replaceChildren) return;
  box.replaceChildren();
  const list = Object.entries(state.势力与传闻?.势力暗涌 ?? {});
  for (const [name,item] of list) {
    const card = levelNode('article');
    const meter = levelNode('progress');
    meter.max = 100;
    meter.value = item.进度;
    meter.dataset.stage = factionStatus(item);
    meter.setAttribute('aria-label',name.replace('沃金','渥金')+'进度');
    card.append(levelNode('h4',name.replace('沃金','渥金')),meter,levelNode('p',factionStatus(item)+' · 进度 '+item.进度+'%'),levelNode('p',item.摘要));
    box.append(card);
  }
  if (!list.length) box.textContent = '暂无势力动向。';
  tileList('hud-rumors',(state.势力与传闻?.剑湾传闻 ?? []).slice(-8).reverse().map(item =>
    [item.标题,'第 '+item.天数+' 天 · '+item.来源,item.内容]),'暂无传闻。');
}


const traitRerollButtons = [
  ['trait_lucky_break','吉人天相'],
  ['trait_legendary_composure','绝境破局者'],
];

function traitChargeLabel(actor,id,name) {
  const {剩余,上限} = actorTraitCharge(actor,id);
  return name+'（'+剩余+'/'+上限+'）';
}

async function useHudTraitReroll(id) {
  if (dicePending || hudGenerating || !canWriteLevel(false)) return;
  dicePending = true;
  paintHudRollLock(levelState());
  let outcome;
  await adventureAction(state => {
    outcome = applyTraitReroll(state,readHudRollLock(state),id);
    return outcome.state;
  },pendingRollNote,()=>outcome.note);
  dicePending = false;
  paintHudRollLock(levelState());
}

const alpha2TrapRules={"status":"本卡暂定裁定；不是官方勘误","eyeBeam":{"uid":5318,"baseSlot":2,"extraDicePerSlot":1,"sides":6,"baseDice":3,"damageType":"力场","alternate":"社区抄录字面 above 1，暂不采用","source":"https://dnd2024.wikidot.com/spell:eye-beam"},"miasma":{"uid":5319,"dice":3,"sides":6,"damageType":"毒素","alternate":{"dice":3,"sides":8},"sources":{"community":"https://www.worldanvil.com/w/alveris-enoc-the-traveler/a/ranger3A-trapper---traps-article","crossCheck":"https://www.youtube.com/watch?v=y8vOv1H4Q5E | https://www.dndbeyond.com/posts/2144-get-more-monster-slaying-fun-in-helianas-guide-to"}},"gravityWell":{"uid":5319,"collapse":{"dice":6,"sides":8,"damageType":"力场"},"alternate":{"dice":8,"sides":6},"sources":{"community":"https://www.worldanvil.com/w/alveris-enoc-the-traveler/a/ranger3A-trapper---traps-article","crossCheck":"https://www.youtube.com/watch?v=y8vOv1H4Q5E | https://www.dndbeyond.com/posts/2144-get-more-monster-slaying-fun-in-helianas-guide-to"}},"trapper":{"uid":5319,"knownByLevel":{"1":null,"2":null,"3":null,"4":null,"5":null,"6":null,"7":null,"8":null,"9":null,"10":null,"11":null,"12":null,"13":null,"14":null,"15":null,"16":null,"17":null,"18":null,"19":null,"20":null},"learningLevels":[3,5,9,13,17],"soulbind":{"enabled":false,"reason":"Preserve 原书效果待核","sources":{"community":"https://www.worldanvil.com/w/alveris-enoc-the-traveler/a/ranger3A-trapper---traps-article","crossCheck":"https://www.youtube.com/watch?v=y8vOv1H4Q5E | https://www.dndbeyond.com/posts/2144-get-more-monster-slaying-fun-in-helianas-guide-to"}},"traps":[{"name":"Bear Trap","nameZh":"捕熊夹","level":3,"kind":"physical","slot":null,"costGP":4,"enabled":true,"effect":"豁免失败受到 2d8 点穿刺伤害且速度降至0；受困生物或触及内盟友可用动作进行力量（运动）检定对抗游侠法术豁免DC以挣脱。","save":"敏捷豁免 (DEX Save)；挣脱需动作力量（运动）对抗DC","area":"5尺方格","duration":"直至挣脱"},{"name":"Tanglevine","nameZh":"纠缠藤蔓","level":3,"kind":"magic","slot":1,"costGP":null,"enabled":true,"effect":"触发后在半径20尺区域产生法术《纠缠术》(entangle) 效果，无需专注。","save":"同法术 Entangle（力量豁免，DC=游侠法术DC）","area":"半径20尺（触发体型与≤30尺距离自定，或150尺远程引爆）","duration":"1分钟（无需专注）"},{"name":"Snare Trap","nameZh":"套索陷阱","level":3,"kind":"physical","slot":null,"costGP":2,"enabled":true,"effect":"豁免失败陷入倒地 (Prone) 且速度降至0；可用动作进行力量（运动）检定对抗游侠法术豁免DC以挣脱。","save":"力量豁免 (STR Save)；挣脱需动作力量（运动）对抗DC","area":"5尺方格","duration":"直至挣脱"},{"name":"Solestriker","nameZh":"刺足荆棘","level":3,"kind":"magic","slot":1,"costGP":null,"enabled":true,"effect":"触发后在半径20尺区域产生法术《荆棘丛生》(spike growth) 效果，无需专注。","save":"同法术 Spike Growth（察觉DC=游侠法术DC）","area":"半径20尺","duration":"1分钟（无需专注）"},{"name":"Immolation","nameZh":"焚身爆燃","level":5,"kind":"magic","slot":2,"costGP":null,"enabled":true,"effect":"区域内每个生物须进行敏捷豁免，失败受到 6d6 点火焰伤害，成功减半。","save":"敏捷豁免 (DEX Save)","area":"半径20尺球状区域","duration":"立即 (Instantaneous)"},{"name":"Miasma","nameZh":"瘴气毒云","level":5,"kind":"magic","slot":2,"costGP":null,"enabled":true,"effect":"区域内生物须进行体质豁免，失败受到 3d6 点毒素伤害并陷入中毒状态，且维持专注的体质豁免具有劣势。","save":"体质豁免 (CON Save)","area":"半径20尺球状区域","duration":"1分钟（或被强风吹散）"},{"name":"Soulbind","nameZh":"缚魂封印","level":5,"kind":"magic","slot":2,"costGP":null,"enabled":false,"effect":null,"save":null,"area":null,"duration":null},{"name":"Pit Trap","nameZh":"陷坑陷阱","level":5,"kind":"physical","slot":null,"costGP":2,"enabled":true,"effect":"豁免失败坠坑倒地，若铺设尖刺则额外受 4d8 点穿刺伤害；豁免成功则倒地于邻近格，超出DC 5点及以上则不倒地。","save":"敏捷豁免 (DEX Save)","area":"5尺方格、深7尺（仅限建造处原位部署，不可移动）","duration":"永久地形（触发后1分钟重置）"},{"name":"Bewilderment","nameZh":"惑乱心智","level":9,"kind":"magic","slot":3,"costGP":null,"enabled":true,"effect":"区域内生物须进行感知豁免，失败受到 3d10 点心灵伤害并陷入法术《困惑术》(confusion) 效果，每回合结束可重复感知豁免解除。","save":"感知豁免 (WIS Save，每回合结束重复豁免)","area":"半径20尺球状区域","duration":"1分钟（无需专注）"},{"name":"Net Trap","nameZh":"捕网陷阱","level":9,"kind":"physical","slot":null,"costGP":10,"enabled":true,"effect":"豁免失败陷入束缚 (Restrained) 并被吊升至空中20尺；可用动作进行力量检定挣脱或对捕网（AC 10）造成5点挥砍伤害破网；若捕获巨型 (Huge) 或更大体型生物则捕网断裂。","save":"敏捷豁免 (DEX Save)；挣脱需动作力量检定或对AC10造成5点挥砍伤害","area":"20尺方格（含5尺触发格）","duration":"直至挣脱或破网"},{"name":"Thunder Charge","nameZh":"雷鸣爆破","level":9,"kind":"magic","slot":3,"costGP":null,"enabled":true,"effect":"区域内生物须进行体质豁免，失败受到 8d6 点雷鸣伤害并耳聋1分钟；爆炸巨响在2000尺内可闻。","save":"体质豁免 (CON Save)","area":"半径30尺球状区域","duration":"立即（耳聋持续1分钟）"},{"name":"Catapult Trap","nameZh":"弹射陷阱","level":13,"kind":"physical","slot":null,"costGP":15,"enabled":true,"effect":"豁免失败被抛飞60尺落地倒地并受 6d10 点钝击伤害；豁免成功可消耗反应移出范围；若目标为超巨型 (Gargantuan) 则陷阱损坏。","save":"敏捷豁免 (DEX Save；成功可用反应移出区域)","area":"20尺方格（含5尺触发格；仅限建造处原位部署，不可移动）","duration":"立即 (Instantaneous)"},{"name":"Infection","nameZh":"瘟疫感染","level":13,"kind":"magic","slot":4,"costGP":null,"enabled":true,"effect":"区域内生物须进行体质豁免，失败染上由你选定的一种《疫病术》(contagion) 疾病。","save":"体质豁免 (CON Save)","area":"半径20尺球状区域","duration":"同法术 Contagion"},{"name":"Snapfrost","nameZh":"瞬冻寒爆","level":13,"kind":"magic","slot":4,"costGP":null,"enabled":true,"effect":"区域内生物须进行体质豁免，失败受到 6d6 点寒冷伤害，且直至其下回合开始前速度减半并失去反应；豁免成功受一半伤害。","save":"体质豁免 (CON Save)","area":"半径20尺球状区域","duration":"1分钟（无需专注）"},{"name":"Banisher","nameZh":"放逐力场","level":17,"kind":"magic","slot":5,"costGP":null,"enabled":true,"effect":"区域内生物须进行魅力豁免，失败被放逐至一处无害半位面持续1分钟。","save":"魅力豁免 (CHA Save)","area":"半径10尺球状区域","duration":"1分钟（无需专注）"},{"name":"Gravity Well","nameZh":"重力井","level":17,"kind":"magic","slot":5,"costGP":null,"enabled":true,"effect":"形成半径30尺困难地形直至你下回合结束。触发时区域内生物敏捷豁免失败倒地、体质豁免失败打断专注；生物回合开始时力量豁免失败受 2d8 力场伤害并向中心拉近15尺；你下回合结束时坍缩，区域内生物力量豁免失败倒地、被拉向中心并受 6d8 力场伤害，成功减半。","save":"触发：敏捷豁免+体质豁免；回合开始：力量豁免；终结坍缩：力量豁免","area":"半径30尺圆形区域","duration":"持续至你下回合结束（无需专注）"}]}};
const alpha2TrapAliases=["陷阱大师（Heliana’s）","陷阱大师"];
const alpha2TrapEngine=(()=>{const KEYS=['tiny','small','medium','large','huge','gargantuan'];
const LEVELS=[3,5,9,13,17];
const CHOICES=['Defibrillate','Dissolve','Entomb','Self-Destruct'];
const IN_PLACE=new Set(['Pit Trap','Catapult Trap']);
const MAGIC_KINDS=new Set(['magic','physical']);
const LIVE=new Set(['pending','armed']);
const TRACTS={
  learn:['trap','atLevel'],rest:[],craftPhysical:['trap','instanceId'],craftMagic:['trap','instanceId'],
  closeCraft:[],deploy:['instanceId','radius','sizes'],arm:['instanceId'],conceal:['instanceId'],
  trigger:['instanceId','via'],collapse:['instanceId'],disarm:['instanceId','via'],move:['instanceId'],
  destroy:['instanceId'],salvage:['instanceId'],rearm:['instanceId'],
  selectBooby:['choice'],reactiveBooby:[],burstBooby:[],
};
const own=(o,k)=>Object.hasOwn(o??{},k);
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=(max??Number.MAX_SAFE_INTEGER);
const safeId=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_:.-]{0,95}$/iu.test(s)&&!['__proto__','prototype','constructor'].includes(s);
const finiteFeet=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const stable=o=>Array.isArray(o)?o.map(stable):o&&typeof o==='object'
 ? Object.fromEntries(Object.keys(o).sort().map(k=>[k,stable(o[k])])):o;
const fingerprint=o=>JSON.stringify(stable(o));
function need(ok,why){if(!ok)throw new Error(why);}
function row(spec,name,level){
  const trap=spec.traps.find(t=>t.name===name);
  need(trap?.enabled&&trap.name!=='Soulbind'&&trap.level<=level,'trap locked or unavailable');
  need(MAGIC_KINDS.has(trap.kind),'unrecognized trap kind');
  return trap;
}
function initialTrapperLedger(actorId){
  need(safeId(actorId),'actor ID required');
  return {version:1,actorId,known:{},instances:{},processed:{},usedProofs:{},recoveredMaterialSP:0,
    rest:{sequence:0,batchOpen:false,crafted:0,capacity:0},booby:{choice:null,usedTurns:{},burstUsed:false}};
}

// Verification is supplied by an authoritative adapter (isolated DM confirmation / deterministic host event).
// Do not expose this to arbitrary model edits or interpret event fields as proof of in-world facts.
function applyTrapperEvent({actor,ledger},event,{evidence,verified,identifySubclass}){
  need(actor&&ledger?.version===1&&typeof verified==='function'&&typeof identifySubclass==='function','missing authority adapter');
  need(evidence?.trapper?.uid===5319,'wrong rules source');
  const spec=evidence.trapper;
  need(safeId(event?.id)&&safeId(event?.actorId)&&event.actorId===ledger.actorId,'invalid event or actor');
  need(own(TRACTS,event.type)&&Object.keys(event).every(k=>['id','actorId','type',...TRACTS[event.type]].includes(k)),'unexpected event field');
  const career=actor.职业等级?.游侠;
  const level=career?.等级;
  need(integer(level,3,20)&&identifySubclass(actor)===5319,'wrong class or subclass');
  for(const k of ['instanceId','atLevel'])if(own(event,k))
    need(k==='instanceId'?safeId(event[k]):integer(event[k],3,20),'invalid event argument');
  if(own(event,'trap'))need(typeof event.trap==='string'&&event.trap!=='Soulbind','Soulbind is inert');
  if(own(ledger.processed,event.id)){
    need(ledger.processed[event.id].signature===fingerprint(event),'event ID reused with different arguments');
    return {actor,ledger,receipt:{...ledger.processed[event.id].receipt,replayed:true}};
  }
  const proof=verified(Object.freeze(structuredClone(event)));
  need(proof?.type===event.type && proof.actorId===event.actorId&&safeId(proof.id),'verified action required');
  need(!own(ledger.usedProofs,proof.id),'proof already spent');
  const next=structuredClone(ledger);
  const a=structuredClone(actor);
  const receipt={id:event.id,type:event.type};
  const get=()=>{
    const t=own(next.instances,event.instanceId)?next.instances[event.instanceId]:null;
    need(t&&t.kind===row(spec,t.name,level).kind,'unknown trap instance');
    return t;
  };
  const knownTrap=()=>{
    const t=row(spec,event.trap,level);
    need(own(next.known,t.name),'trap not learned');
    need(safeId(event.instanceId)&&!own(next.instances,event.instanceId),'invalid or reused trap instance');
    return t;
  };
  const destroy=(t,why)=>{t.stage=why;t.hidden=false;receipt.stage=t.stage;};
  const trigger=(t,via,disadvantage=false)=>{
    need(t.stage==='armed','trap not armed');
    if(t.name==='Pit Trap')t.stage='tripped';
    else if(t.name==='Gravity Well')t.stage='gravitation';
    else t.stage='spent';
    t.triggered=true;
    receipt.trigger={targetId:proof.targetId??null,trap:t.name,via,disadvantage,stage:t.stage};
    if(t.name==='Miasma')receipt.trigger.ruling=evidence.miasma;
    // This receipt is a request for narrative/DM resolution, not a damage or saving throw write.
  };
  switch(event.type){
    case 'learn': {
      const t=row(spec,event.trap,level);
      need(LEVELS.includes(event.atLevel)&&spec.learningLevels.includes(event.atLevel)&&event.atLevel>=t.level&&event.atLevel<=level&&
        proof.earnedLevel===event.atLevel&&!own(next.known,t.name),'choice not earned');
      const limit=spec.knownByLevel[event.atLevel];
      if(limit===null)need(proof.dmApprovedUnknownKnownCount===true,'known limit unresolved: explicit DM authorization needed');
      else need(integer(limit,1)&&Object.keys(next.known).length<limit,'known limit reached');
      next.known[t.name]={atLevel:event.atLevel,proofId:proof.id,limitStatus:limit===null?'dm-approved':'verified'};
      receipt.learned=t.name;
      break;
    }
    case 'rest': {
      need(proof.kind==='long'&&proof.completed===true&&integer(proof.restSequence,next.rest.sequence+1),'new completed long rest required');
      const wis=a.六维属性?.感知;
      need(integer(wis,1,30),'verified Wisdom score required');
      for(const t of Object.values(next.instances))if(t.kind==='magic'&&t.stage==='crafted')destroy(t,'expired');
      next.rest={sequence:proof.restSequence,batchOpen:true,crafted:0,capacity:Math.max(1,Math.floor((wis-10)/2))};
      next.booby={choice:null,usedTurns:{},burstUsed:false};
      receipt.rest=next.rest.sequence;
      break;
    }
    case 'craftPhysical': {
      const t=knownTrap();
      need(t.kind==='physical'&&['short','long'].includes(proof.restKind)&&proof.duringRest===true&&proof.elapsedMinutes>=60,'verified resting craft required');
      need(integer(t.costGP,1)&&integer(a.金币,t.costGP),'not enough gold');
      if(IN_PLACE.has(t.name))need(safeId(proof.constructionSpace)&&safeId(proof.site),'construction location required');
      a.金币-=t.costGP;
      next.instances[event.instanceId]={kind:t.kind,name:t.name,stage:'crafted',paidGold:t.costGP,triggered:false,
        ...(IN_PLACE.has(t.name)?{constructionSpace:proof.constructionSpace,site:proof.site}:{})};
      receipt.goldSpent=t.costGP;
      break;
    }
    case 'craftMagic': {
      const t=knownTrap();
      need(t.kind==='magic'&&next.rest.batchOpen&&proof.immediateAfterLongRest===true&&proof.restSequence===next.rest.sequence,'craft batch closed');
      need(next.rest.crafted<next.rest.capacity,'daily magical crafting limit');
      const slot=['','一环','二环','三环','四环','五环'][t.slot];
      const pool=slot&&a.法术位?.[slot];
      need(pool&&integer(pool.剩余,1)&&integer(pool.上限,pool.剩余),'no eligible slot');
      pool.剩余--;
      next.rest.crafted++;
      next.instances[event.instanceId]={kind:t.kind,name:t.name,stage:'crafted',triggered:false,createdAtRest:next.rest.sequence};
      receipt.slotSpent=slot;
      break;
    }
    case 'closeCraft':
      need(next.rest.batchOpen&&proof.restSequence===next.rest.sequence,'craft batch already closed');
      next.rest.batchOpen=false;
      break;
    case 'deploy': {
      const t=get();
      need(t.stage==='crafted'&&proof.action==='action'&&finiteFeet(proof.distanceFeet)&&proof.distanceFeet<=30&&proof.unoccupied===true&&
        safeId(proof.site)&&safeId(proof.spaceId)&&integer(proof.ownerTurn,0),'verified open ground within range required');
      if(IN_PLACE.has(t.name))need(t.constructionSpace===proof.spaceId&&t.site===proof.site,'immovable trap');
      if(t.kind==='magic'){
        need(finiteFeet(event.radius)&&event.radius<=30&&Array.isArray(event.sizes)&&event.sizes.length<=6&&
          new Set(event.sizes).size===event.sizes.length&&event.sizes.every(x=>KEYS.includes(x)),'invalid magical trigger filter');
        for(const [id,x] of Object.entries(next.instances)){
          if(id===event.instanceId||x.kind!=='magic'||x.site!==proof.site||!LIVE.has(x.stage)&&x.stage!=='gravitation')continue;
          need(own(proof.distances??{},id)&&finiteFeet(proof.distances[id]),'verified center distance required');
          const distance=proof.distances[id];
          need(distance>40||distance===40&&proof.dmAllowsAtExactly40===true,'magical trap spacing');
        }
        t.filter={radius:event.radius,sizes:[...event.sizes]};
      }else need(!own(event,'radius')&&!own(event,'sizes'),'physical traps do not get magical filters');
      Object.assign(t,{site:proof.site,spaceId:proof.spaceId,stage:'pending',armedAfterOwnerTurn:proof.ownerTurn});
      next.rest.batchOpen=false;
      receipt.stage='pending';
      break;
    }
    case 'arm': {
      const t=get();
      need(t.stage==='pending'&&proof.ownerTurnStarted===true&&integer(proof.ownerTurn,t.armedAfterOwnerTurn+1),'wait for next owner turn');
      t.stage='armed';
      receipt.stage=t.stage;
      break;
    }
    case 'conceal': {
      const t=get();
      need(LIVE.has(t.stage)&&proof.elapsedMinutes>=1,'verified concealment time required');
      t.hidden=true;
      break;
    }
    case 'trigger': {
      const t=get();
      const via=event.via;
      if(via==='remote'){
        need(t.kind==='magic'&&['bonus','reaction'].includes(proof.action)&&finiteFeet(proof.distanceFeet)&&proof.distanceFeet<=150,'invalid remote trigger');
      }else if(via==='creature'){
        need(proof.triggerMatched===true&&safeId(proof.targetId),'trigger conditions not met');
        if(t.kind==='magic')need(t.filter.sizes.includes(proof.size)&&finiteFeet(proof.targetDistanceFeet)&&proof.targetDistanceFeet<=t.filter.radius,'outside magical filter');
      }else throw new Error('unknown trigger method');
      trigger(t,via);
      break;
    }
    case 'collapse': {
      const t=get();
      need(t.name==='Gravity Well'&&t.stage==='gravitation'&&proof.expiredAtOwnerNextTurnEnd===true,'gravity collapse timing not met');
      destroy(t,'spent');
      receipt.trigger={trap:t.name,via:'collapse',ruling:evidence.gravityWell.collapse};
      break;
    }
    case 'disarm': {
      const t=get();
      need(LIVE.has(t.stage)&&proof.action==='action','cannot disarm');
      if(event.via==='owner-remote'){
        need(t.kind==='magic'&&finiteFeet(proof.distanceFeet)&&proof.distanceFeet<=150,'invalid remote disarm');
        destroy(t,'disarmed');
      }else if(event.via==='check'){
        need(proof.inReach===true&&proof.toolOrSkill===(t.kind==='magic'?'casting-arcana':'dex-thieves-tools')&&
          typeof proof.succeeded==='boolean','appropriate checked disarm required');
        if(proof.succeeded) destroy(t,'disarmed');
        else {
          need(t.stage==='armed'||proof.pendingFailureTriggers===true,'pending trap outcome requires explicit fact');
          if(t.stage==='pending')t.stage='armed';
          trigger(t,'failed-disarm',true);
        }
      }else throw new Error('unknown disarm method');
      break;
    }
    case 'move': {
      const t=get();
      need(!IN_PLACE.has(t.name)&&proof.moved===true&&t.stage==='armed','armed movable trap required');
      trigger(t,'moved');
      break;
    }
    case 'destroy': {
      const t=get();
      need(['crafted','pending','armed','tripped','disarmed'].includes(t.stage)&&proof.destroyed===true,'verified destruction required');
      destroy(t,'destroyed');
      break;
    }
    case 'salvage': {
      const t=get();
      need(t.kind==='physical'&&!t.triggered&&['crafted','disarmed'].includes(t.stage)&&proof.elapsedMinutes>=10,'verified salvage only for unused physical trap');
      need(integer(t.paidGold,1)&&integer(next.recoveredMaterialSP,0),'materials ledger invalid');
      // Silver penny valuation, not minted coin: 15 gp recovers 75 sp value of materials.
      next.recoveredMaterialSP+=t.paidGold*5;
      receipt.materialValueSP=t.paidGold*5;
      destroy(t,'salvaged');
      break;
    }
    case 'rearm': {
      const t=get();
      need(t.name==='Pit Trap'&&t.stage==='tripped'&&proof.elapsedMinutes>=1&&proof.spaceId===t.constructionSpace,'pit can only reset at original position');
      t.stage='armed';
      receipt.stage=t.stage;
      break;
    }
    case 'selectBooby':
      need(level>=15&&CHOICES.includes(event.choice)&&next.rest.sequence>0&&next.booby.choice===null&&
        proof.immediateAfterLongRest===true&&proof.restSequence===next.rest.sequence,'invalid Booby Trap assignment');
      next.booby.choice=event.choice;
      break;
    case 'reactiveBooby':
      need(level>=15&&next.booby.choice&&proof.hitByMelee===true&&safeId(proof.turnId)&&!own(next.booby.usedTurns,proof.turnId),'once per turn after melee hit');
      next.booby.usedTurns[proof.turnId]=true;
      receipt.booby={choice:next.booby.choice,stage:'passive'};
      break;
    case 'burstBooby':
      need(level>=15&&next.booby.choice&&!next.booby.burstUsed&&proof.droppedToZero===true&&proof.instantDeath!==true&&a.生命值?.当前===0,'once per rest on verified drop to zero, not instant death');
      next.booby.burstUsed=true;
      receipt.booby={choice:next.booby.choice,stage:'burst'};
      break;
  }
  next.processed[event.id]={signature:fingerprint(event),receipt:structuredClone(receipt)};
  next.usedProofs[proof.id]=true;
  return {actor:a,ledger:next,receipt};
}


return {initialTrapperLedger,applyTrapperEvent};})();

const alpha2TrapActions={
 learn:['学习陷阱'],craftPhysical:['制作物理陷阱'],craftMagic:['制作魔法陷阱'],deploy:['部署'],
 arm:['进入待发'],conceal:['隐蔽'],trigger:['触发'],collapse:['重力井坍缩'],disarm:['拆除'],
 move:['移动已布陷阱'],destroy:['销毁'],salvage:['回收材料'],rearm:['重新布设'],
 selectBooby:['选择诡雷'],reactiveBooby:['登记诡雷被动'],burstBooby:['登记归零冲击'],closeCraft:['结束长休制作窗口']
};
function alpha2TrapSubclass(actor){
  const r=actor?.职业等级?.游侠;
  return r?.等级>=3&&alpha2TrapAliases.includes(r.子职)?5319:null;
}
function alpha2TrapSite(state){
  const scene=[state?.世界与场景?.章节,state?.世界与场景?.当前区域,state?.世界与场景?.当前地点];
  if(!scene[2])throw new Error('当前地点未确认。');
  const key=JSON.stringify(scene);
  let a=2166136261,b=5381;
  for(const x of key){const i=x.codePointAt(0);a=Math.imul(a^i,16777619);b=Math.imul(b,33)^i;}
  return 's-'+(a>>>0).toString(16)+'-'+(b>>>0).toString(16);
}
function alpha2TrapCapture(state){
 const t=state?.陷阱大师账本?.ledger;
 return JSON.stringify([state?.主角?.姓名,state?.主角?.职业等级?.游侠?.等级,state?.主角?.职业等级?.游侠?.子职,
  state?.世界与场景?.经过天数,state?.世界与场景?.当前地点,state?.当前遭遇?.回合数,
  state?.当前遭遇?.战斗中,Object.keys(t?.processed??{}).length]);
}
function alpha2TrapApply(state,event,attestation,capture){
  const actor=state?.主角;
  if(alpha2TrapSubclass(actor)!==5319)throw new Error('只有达到 3 级的陷阱大师可使用账本。');
  const old=state.陷阱大师账本;
  if(capture!==alpha2TrapCapture(state)&&!Object.hasOwn(old?.ledger?.processed??{},event?.id))
    throw new Error('楼层状态已经变化，请刷新后重选。');
  if(!attestation?.confirmed)throw new Error('尚未确认事实；未扣除资源。');
  const slot=old??{ledger:alpha2TrapEngine.initialTrapperLedger('player'),last:null,restSite:null};
  const site=alpha2TrapSite(state);
  const grounds=slot.ledger.instances[event.instanceId];
  if(['arm','conceal','trigger','collapse','disarm','move','destroy','salvage','rearm'].includes(event.type)&&grounds?.site&&grounds.site!==site)
    throw new Error('此陷阱在别处，须先实际回到该地。');
  if(event.type==='rest'&&attestation.hostLong!==true)throw new Error('只能从营地的实际长休记录。');
  if(['craftMagic','selectBooby'].includes(event.type)&&slot.restSite!==site)
    throw new Error('仅可在实际长休地点的制作窗口操作。');
  const proof={...attestation.proof,id:'p-'+event.id,type:event.type,actorId:'player',site};
  const result=alpha2TrapEngine.applyTrapperEvent({actor,ledger:slot.ledger},
    {...event,actorId:'player'},{evidence:alpha2TrapRules,identifySubclass:alpha2TrapSubclass,
    verified:()=>proof});
  if(result.receipt.replayed)return state;
  const last={...result.receipt,label:alpha2TrapActions[event.type]?.[0]??'长休',
    instanceId:event.instanceId??null,name:event.trap??grounds?.name??null};
  return {...state,主角:result.actor,陷阱大师账本:{ledger:result.ledger,last,restSite:event.type==='rest'?site:slot.restSite}};
}
function alpha2TrapperRest(state) {
  if(alpha2TrapSubclass(state?.主角)!==5319)return state;
  const sequence=state?.世界与场景?.经过天数;
  const id='rest-'+sequence;
  return alpha2TrapApply(state,{id,type:'rest'},
    {confirmed:true,hostLong:true,proof:{kind:'long',completed:true,restSequence:sequence}},alpha2TrapCapture(state));
}
function alpha2TrapRetain(state,before) {
  const next={...state};
  delete next.陷阱大师账本;
  if(alpha2TrapSubclass(next.主角)===5319&&before?.陷阱大师账本){
    const old=before.陷阱大师账本;
    if(old.ledger.rest.batchOpen){
      let same=false;
      try{same=old.restSite===alpha2TrapSite(next)&&before.世界与场景?.经过天数===next.世界与场景?.经过天数&&
        !next.当前遭遇?.战斗中;}catch{}
      next.陷阱大师账本=same?old:{...old,ledger:{...old.ledger,rest:{...old.ledger.rest,batchOpen:false}}};
    }else next.陷阱大师账本=old;
  }
  return next;
}
function alpha2TrapperProjection(state){
  if(alpha2TrapSubclass(state?.主角)!==5319)return '';
  const t=state?.陷阱大师账本;
  if(!t)return '';
  const alias=new Map(alpha2TrapRules.trapper.traps.filter(x=>x.enabled).map(x=>[x.name,x]));
  let site;
  try{site=alpha2TrapSite(state);}catch{}
  const known=Object.keys(t.ledger.known).map(k=>alias.get(k)?.nameZh).filter(Boolean);
  const onSite=Object.values(t.ledger.instances).filter(x=>x.site===site&&['pending','armed','gravitation','tripped'].includes(x.stage));
  const last=t.last;
  const stage={pending:'待发前',armed:'已待发',gravitation:'重力持续',tripped:'触发后可重置',crafted:'已制作',spent:'耗用',disarmed:'已拆除',salvaged:'已回收'};
  const current=last?.name?alias.get(last.name):null;
  const trigger=last?.trigger&&current ? '最近确认的触发：'+current.nameZh+'。'+
    (last.trigger.via==='collapse'?'仅终结：6d8 力场；按已验证豁免裁定。':current.name==='Gravity Well'?'启动阶段仅按原触发条款，不得提前使用终结伤害。':current.effect)+
    ' 这是已登记的触发，不是已判中或已扣血；只按当前剧情与掷骰处理，不得自行重复触发。' : '';
  return ['【陷阱大师账本】已学：'+(known.join('、')||'无')+'；当前地点：'+
    (onSite.map(x=>alias.get(x.name)?.nameZh+'（'+stage[x.stage]+'）').join('、')||'无')+'。',
    last?.label?'最近登记：'+last.label+'。':'',trigger,
    '账本由终端操作，正文不得自行改写账本、补记已学或重复扣材料及法术位。'].filter(Boolean).join('\n');
}



function alpha2RenderTrapper(state){
  let panel=document.getElementById('alpha2-trapper');
  if(alpha2TrapSubclass(state?.主角)!==5319){panel?.remove();return;}
  if(!panel){
    panel=levelNode('details');panel.id='alpha2-trapper';
    const anchor=document.getElementById('player-trait-detail');if(!anchor?.parentNode)return;
    anchor.insertAdjacentElement('afterend',panel);
  }
  const capture=alpha2TrapCapture(state);
  const write=canWriteLevel(false)&&!hudGenerating;
  if(panel.dataset.capture===capture&&panel.dataset.writable===String(write))return;
  panel.dataset.capture=capture;panel.dataset.writable=String(write);
  const snap=state.陷阱大师账本?.ledger??alpha2TrapEngine.initialTrapperLedger('player');
  const names=new Map(alpha2TrapRules.trapper.traps.filter(t=>t.enabled).map(t=>[t.name,t]));
  const labels={crafted:'已制作',pending:'尚未待发',armed:'待发',gravitation:'重力持续',tripped:'可重置',disarmed:'已拆除'};
  let site=null;
  try{site=alpha2TrapSite(state);}catch{}
  const available=Object.entries(snap.instances).filter(([,x])=>labels[x.stage]&&(!x.site||x.site===site));
  const visibleKnown=Object.keys(snap.known).filter(n=>(names.get(n)?.level??Infinity)<=state.主角.职业等级.游侠.等级);
  const status=state.陷阱大师账本?.last?.label;
  panel.replaceChildren(levelNode('summary','陷阱大师 · '+visibleKnown.length+' 当前可用 · '+available.length+' 在手或本地'));
  panel.append(levelNode('p','已知总数待证，由 DM 核定。当前物料回收价值：'+snap.recoveredMaterialSP+' 银币等值（不是金币）。'));
  if(status)panel.append(levelNode('small','最近已登记：'+status));
  if(available.length)panel.append(levelNode('p',available.map(([,x])=>names.get(x.name)?.nameZh+' · '+labels[x.stage]).join(' ／ ')));
  if(!write)return;
  const select=(caption,list)=>{
    const label=levelNode('label',caption+' ');
    const field=levelNode('select');
    for(const [id,title] of list){const o=levelNode('option',title);o.value=id;field.append(o);}
    label.append(field);return {label,field};
  };
  const commands=Object.entries(alpha2TrapActions).map(([k,[label]])=>[k,label]);
  const picker=select('操作',[['','选择'],...commands]);
  const form=levelNode('form');form.className='level-choices';
  const inputs=levelNode('div');
  form.append(picker.label,inputs);panel.append(form);
  picker.field.addEventListener('change',()=>{
    const type=picker.field.value;
    inputs.replaceChildren();
    if(!type)return;
    const event={type,id:crypto.randomUUID()};
    const proof={};
    const fields=[];
    const addNumber=(label,write,min=0,max=999,def='')=>{
      const wrap=levelNode('label',label+' '),f=levelNode('input');
      f.type='number';f.min=String(min);f.max=String(max);f.required=true;f.value=String(def);
      wrap.append(f);inputs.append(wrap);fields.push(()=>{if(f.value===''||!Number.isFinite(f.valueAsNumber)||f.valueAsNumber<min||f.valueAsNumber>max)throw new Error('请填写'+label);write(f.valueAsNumber);});return f;
    };
    const addSelect=(label,list,write)=>{
      const item=select(label,list);inputs.append(item.label);fields.push(()=>{if(item.field.value==='')throw new Error('请选择'+label);write(item.field.value);});return item.field;
    };
    const addText=(label,write)=>{
      const wrap=levelNode('label',label+' '),f=levelNode('input');
      f.type='text';f.required=true;f.maxLength=60;f.placeholder='如 A3';wrap.append(f);inputs.append(wrap);
      fields.push(()=>write(f.value.trim()));return f;
    };
    const addCheck=(label,write)=>{
      const wrap=levelNode('label'),f=levelNode('input');f.type='checkbox';
      wrap.append(f,document.createTextNode(' '+label));inputs.append(wrap);fields.push(()=>write(f.checked));
    };
    const addInstance=(stages)=>{
      const list=available.filter(([,x])=>stages.includes(x.stage));
      return addSelect('陷阱',[['','选择'],...list.map(([id,x])=>[id,(names.get(x.name)?.nameZh??x.name)+' · '+id.slice(-6)])],x=>{event.instanceId=x;});
    };
    const turn=state.当前遭遇?.回合数??0;
    const ranger=state.主角.职业等级.游侠.等级;
    if(type==='learn'){
      addSelect('名称',[['','选择'],...[...names.values()].filter(x=>x.level<=ranger&&!snap.known[x.name]).map(x=>[x.name,x.nameZh])],x=>{event.trap=x;});
      addSelect('学习节点',[['','选择'],...[3,5,9,13,17].filter(n=>n<=ranger).map(n=>[String(n),n+'级'])],x=>{event.atLevel=+x;proof.earnedLevel=+x;});
      addCheck('DM 已核可本次学习数量',x=>{proof.dmApprovedUnknownKnownCount=x;});
    }else if(type==='craftMagic'||type==='craftPhysical'){
      addSelect('名称',[['','选择'],...[...names.values()].filter(x=>x.level<=ranger&&snap.known[x.name]&&x.kind===(type==='craftMagic'?'magic':'physical')).map(x=>[x.name,x.nameZh+
        (x.kind==='magic'?' · '+x.slot+'环':' · '+x.costGP+'金币')])],x=>{event.trap=x;});
      event.instanceId='trap-'+crypto.randomUUID();
      if(type==='craftMagic'){proof.restSequence=snap.rest.sequence;proof.immediateAfterLongRest=true;
        inputs.append(levelNode('small',snap.rest.batchOpen?'长休后可制作 '+(snap.rest.capacity-snap.rest.crafted)+' 件。':'当前没有打开长休制作窗口。'));
      }else{
        addSelect('制作时点',[['','选择'],['short','短休'],['long','长休']],x=>{proof.restKind=x;});
        addNumber('已用分钟',x=>{proof.elapsedMinutes=x;},60,1440,60);
        const space=levelNode('input');space.placeholder='坑／弹射装置施工点编号（其他留空）';
        inputs.append(space);fields.push(()=>{proof.constructionSpace=space.value.trim();});proof.duringRest=true;
      }
    }else if(type==='deploy'){
      const sel=addInstance(['crafted']);
      const detail=levelNode('div');inputs.append(detail);
      addNumber('至空地距离（尺）',x=>{proof.distanceFeet=x;},0,30);
      addText('空地编号',x=>{proof.spaceId=x;});
      proof.unoccupied=true;proof.action='action';
      addNumber('施作者回合',x=>{proof.ownerTurn=x;},0,9999,turn);
      const magic=[];
      const repaint=()=>{
        magic.length=0;detail.replaceChildren();
        if(snap.instances[sel.value]?.kind!=='magic')return;
        const fld=(label,max,def)=>{
          const wrap=levelNode('label',label+' '),f=levelNode('input');f.type='number';f.required=true;f.min='0';f.max=String(max);f.value=def;wrap.append(f);detail.append(wrap);return f;
        };
        const rad=fld('触发半径（尺）',30,'0');
        const sizes=levelNode('fieldset');sizes.append(levelNode('legend','触发体型（不勾选只允许远程触发）'));
        const chosen=[];
        for(const [id,label] of [['tiny','微型'],['small','小型'],['medium','中型'],['large','大型'],['huge','巨型'],['gargantuan','超巨型']]){
          const wrap=levelNode('label'),checkbox=levelNode('input');checkbox.type='checkbox';wrap.append(checkbox,document.createTextNode(label));sizes.append(wrap);chosen.push([id,checkbox]);
        }
        detail.append(sizes);
        const distances=[];
        for(const [id,x] of available.filter(([,x])=>x.kind==='magic'&&x.site===site&&['pending','armed','gravitation'].includes(x.stage)))
          distances.push([id,fld('至 '+(names.get(x.name)?.nameZh??x.name)+' '+id.slice(-6)+' 的中心距（尺）',999,'')]);
        const wrap=levelNode('label'),c=levelNode('input');c.type='checkbox';
        wrap.append(c,document.createTextNode(' DM 已批准恰好 40 尺'));detail.append(wrap);
        magic.push(()=>{event.radius=rad.valueAsNumber;event.sizes=chosen.filter(([,x])=>x.checked).map(([id])=>id);
          proof.distances=Object.fromEntries(distances.map(([id,f])=>[id,f.valueAsNumber]));proof.dmAllowsAtExactly40=c.checked;});
      };
      sel.addEventListener('change',repaint);repaint();fields.push(()=>magic.forEach(fn=>fn()));
    }else if(type==='arm'){
      addInstance(['pending']);addNumber('现处施作者本人回合',x=>{proof.ownerTurn=x;},0,9999,turn);proof.ownerTurnStarted=true;
    }else if(type==='conceal'){
      addInstance(['pending','armed']);addNumber('耗费分钟',x=>{proof.elapsedMinutes=x;},1,1440,1);
    }else if(type==='trigger'){
      addInstance(['armed']);
      const via=addSelect('触发方式',[['','选择'],['creature','生物触发'],['remote','远程引爆']],x=>{event.via=x;});
      const tail=levelNode('div');inputs.append(tail);
      const local=[];
      const redraw=()=>{
        tail.replaceChildren();local.length=0;
        const selectIn=(label,choices,update)=>{
          const c=select(label,choices);tail.append(c.label);local.push(()=>{if(!c.field.value)throw new Error('请选择'+label);update(c.field.value);});return c.field;
        };
        const distance=(label,save)=>{
          const x=levelNode('input');x.type='number';x.required=true;x.min='0';x.max='150';x.placeholder=label;tail.append(x);
          local.push(()=>save(x.valueAsNumber));
        };
        if(via.value==='remote'){
          selectIn('行动种类',[['','选择'],['bonus','附赠动作'],['reaction','反应']],x=>{proof.action=x;});
          distance('实际距离（尺）',x=>{proof.distanceFeet=x;});
        }else if(via.value==='creature'){
          selectIn('触发者体型',[['','选择'],['tiny','微型'],['small','小型'],['medium','中型'],['large','大型'],['huge','巨型'],['gargantuan','超巨型']],x=>{proof.size=x;});
          distance('至目标（尺）',x=>{proof.targetDistanceFeet=x;});
          const units=state.当前遭遇?.参战单位??[];
          selectIn('已核触发者',[['','选择'],...units.map((unit,i)=>['unit-'+i,unit.名称]),['dm-target','未建战斗档案，由 DM 确认']],x=>{proof.targetId=x;proof.triggerMatched=true;});
        }
      };via.addEventListener('change',redraw);redraw();fields.push(()=>local.forEach(fn=>fn()));
    }else if(type==='disarm'){
      const item=addInstance(['pending','armed']);
      const via=addSelect('方式',[['','选择'],['owner-remote','本人远程拆除'],['check','近身检定']],x=>{event.via=x;});
      const distance=addNumber('远程距离（尺）',x=>{if(event.via==='owner-remote')proof.distanceFeet=x;},0,150,0);
      addCheck('近身拆除检定成功',x=>{if(event.via==='check'){proof.inReach=true;proof.succeeded=x;proof.toolOrSkill=snap.instances[item.value]?.kind==='magic'?'casting-arcana':'dex-thieves-tools';}});
      addCheck('DM 判定尚未待发的陷阱也因失败触发',x=>{proof.pendingFailureTriggers=x;});
      proof.action='action';
    }else if(type==='collapse'){addInstance(['gravitation']);proof.expiredAtOwnerNextTurnEnd=true;
    }else if(type==='move'){addInstance(['armed']);proof.moved=true;
    }else if(type==='destroy'){addInstance(['crafted','pending','armed','tripped','disarmed']);proof.destroyed=true;
    }else if(type==='salvage'){addInstance(['crafted','disarmed']);addNumber('耗费分钟',x=>{proof.elapsedMinutes=x;},10,1440,10);
    }else if(type==='rearm'){addInstance(['tripped']); addNumber('耗费分钟',x=>{proof.elapsedMinutes=x;},1,1440,1);
      fields.push(()=>{proof.spaceId=snap.instances[event.instanceId]?.constructionSpace;});
    }else if(type==='selectBooby'){
      addSelect('诡雷',[['','选择'],['Defibrillate','除颤'],['Dissolve','溶解'],['Entomb','埋葬'],['Self-Destruct','自毁']],x=>{event.choice=x;});
      proof.immediateAfterLongRest=true;proof.restSequence=snap.rest.sequence;
    }else if(type==='reactiveBooby'){
      addText('实际回合编号（同回合只结算一次）',x=>{proof.turnId=x;});proof.hitByMelee=true;
    }else if(type==='burstBooby'){
      proof.droppedToZero=true;
      addCheck('发生即死（不触发）',x=>{proof.instantDeath=x;});
    }else if(type==='closeCraft')proof.restSequence=snap.rest.sequence;
    let confirmed=false;
    addCheck('DM 已核对事实；确认写入本楼层',x=>{confirmed=x;});
    const submit=levelNode('button','确认'+alpha2TrapActions[type][0]);submit.type='submit';
    const cancel=levelNode('button','取消');cancel.type='button';cancel.addEventListener('click',()=>{
      picker.field.value='';inputs.replaceChildren();});
    const warn=levelNode('small');warn.setAttribute('role','status');inputs.append(submit,cancel,warn);
    const swipe=hudSwipeId();
    form.onsubmit=async e=>{
      e.preventDefault();if(submit.disabled)return;
      try{
        fields.forEach(fn=>fn());
        if(!confirmed)throw new Error('尚未确认；未写入或扣除资源。');
        if(!canWriteLevel(false)||hudGenerating||hudSwipeId()!==swipe)throw new Error('请回到对应分支最新楼层后操作。');
        submit.disabled=true;cancel.disabled=true;
        const ok=await adventureAction(now=>alpha2TrapApply(now,event,{confirmed,proof},capture));
        if(!ok){submit.disabled=false;cancel.disabled=false;}
        else {picker.field.value='';inputs.replaceChildren();}
      }catch(e){warn.textContent=e.message;}
    };
  });
}


function renderPlayerTraits(state) {
  const player = state.主角;
  const panel = adventure('player-trait-detail');
  if (!panel?.replaceChildren) return;
  const {positive,negative,flavor} = partitionActorTraits(player);
  const content = [];
  for (const [label,items] of [['主动与被动机制',positive],['短板与剧情麻烦',negative],['性格与风味标签',flavor]]) {
    if (!items.length) continue;
    const section = levelNode('div');
    section.append(levelNode('h5',label));
    for (const rule of items) {
      const charge = actorTraitCharge(player,rule.id);
      const row = levelNode('p');
      const title = levelNode('strong',charge ? traitChargeLabel(player,rule.id,rule.name) :
        rule.name+(rule.kind==='camp' ? ' · 自动生效' : ''));
      title.className = 'hud-badge trait-'+rule.kind;
      row.append(title);
      if (rule.kind!=='flavor') row.append(levelNode('span',' '+rule.effectText));
      section.append(row);
    }
    content.push(section);
  }
  panel.hidden = !content.length;
  panel.replaceChildren(...(content.length ? [levelNode('h4','跑团特质与风味标签'),
    ...(negative.length ? [levelNode('p',traitInspirationRule)] : []),...content] : []));
}

function mountRollActions() {
  adventure('dice-inspiration').addEventListener('click',async () => {
    if (hudGenerating || dicePending || !canWriteLevel(false)) return;
    const current = levelState();
    const lock = readHudRollLock(current);
    if (!canUseHudRoll(lock,true,current?.跑团检定?.最近检定,partyInspiration(current ?? {}).点数)) return;
    dicePending = true;
    paintHudRollLock(current);
    const settings = { ...lock.settings,inspired:true };
    const values = [];
    let result;
    await adventureAction(state => {
      if (!canUseHudRoll(readHudRollLock(state),true,state.跑团检定.最近检定,partyInspiration(state).点数))
        throw new Error('本轮最近检定已改变。');
      const entry = hudRollActors(state).find(item => item.id === lock.actorId);
      if (!entry) throw new Error('这位角色已离队。');
      const updated = spendInspiration(state,messageId+':'+hudSwipeId());
      const random = sides => {
        const value = rollDie(sides);
        values.push(value);
        return value;
      };
      result = lock.result.来源 === '暗骰队列' ? rerollAutomaticCheck(lock.result,random,entry.actor) : rollCheck({...entry.actor,...equipmentView(entry.actor,adventureEquipment)},entry.name,settings,levelRules.skills,sides => {
        const value = settings.guidance && !values.length ? lock.values[0] : rollDie(sides);
        values.push(value);
        return value;
      });
      if (settings.intent && lock.result.来源 === 'HUD亲手掷骰') {
        result.后果摘要=[result.后果摘要,settings.intent].filter(Boolean).join(' · ');
        if (settings.target) result.目标=settings.target;
      }
      return { ...updated,跑团检定:{ ...updated.跑团检定,最近检定:result,
        HUD掷骰:{ ...lock,swipeId:hudSwipeId(),settings,result,values,usedInspiration:true } } };
    },pendingRollNote,() => `${settings.intent ? settings.intent+' · ' : ''}${result.发起人} · ${result.检定项} · ${result.模式} · d20 ${result.掷骰d20}，总值 ${result.总值} / DC ${result.难度DC} · ${result.判定}。${result.后果摘要}`);
    dicePending = false;
    paintHudRollLock(levelState());
  });
  const useLucky = async () => {
    if (hudGenerating || dicePending || !canWriteLevel(false)) return;
    const lock = readHudRollLock();
    const stateNow = levelState();
    const actorNow = stateNow ? hudRollActors(stateNow).find(item => item.id === lock?.actorId)?.actor : null;
    if (!canUseLuckyRoll(lock,actorNow,stateNow?.跑团检定?.最近检定)) return;
    dicePending = true;
    paintHudRollLock(stateNow);
    let outcome;
    await adventureAction(state => {
      const liveLock = readHudRollLock(state);
      const entry = hudRollActors(state).find(item => item.id === liveLock?.actorId);
      if (!canUseLuckyRoll(liveLock,entry?.actor,state.跑团检定.最近检定)) throw new Error('本轮无法再使用幸运改命。');
      outcome = applyLuckyReroll(state,liveLock.actorId,state.跑团检定.最近检定,rollDie);
      return { ...outcome.state,跑团检定:{ ...outcome.state.跑团检定,
        HUD掷骰:{ ...liveLock,swipeId:hudSwipeId(),result:outcome.result,usedInspiration:Boolean(liveLock.usedInspiration),usedLucky:true } } };
    },pendingRollNote,() => `${outcome.result.发起人} · ${outcome.result.检定项} · 动用 1 点幸运改命（原 d20 ${outcome.oldD20} / 加掷 ${outcome.luckyDie} → 取 ${outcome.best}，幸运点剩 ${outcome.remaining}/${outcome.max}），总值 ${outcome.result.总值} / DC ${outcome.result.难度DC} · ${outcome.result.判定}。`);
    dicePending = false;
    paintHudRollLock(levelState());
  };
  adventure('dice-lucky').addEventListener('click',() => void useLucky());
}

function mountAdventure() {
  mountRollActions();
  const recipeBook = adventure('camp-recipe-book');
  adventure('camp-recipe-open').addEventListener('click',() => {
    paintRecipeBook(levelState());
    recipeBook.showModal();
    recipeBook.scrollIntoView({block:'nearest'});
  });
  adventure('camp-recipe-close').addEventListener('click',() => recipeBook.close());
  const auditShort=adventure('camp-short');
  const auditCheck=document.createElement('input');auditCheck.type='checkbox';
  const auditLabel=document.createElement('label');auditLabel.append(auditCheck,document.createTextNode(' 本次短休使用术法复苏（符合条件且已有术法点消耗的术士）'));
  auditShort.insertAdjacentElement('afterend',auditLabel);
  auditShort.addEventListener('click',()=>{const apply=auditCheck.checked;auditCheck.checked=false;return adventureAction(state=>restAtCamp(state,false,apply),pendingCampNote,apply?'队伍短休一次，已按各角色术士本职与长休次数结算术法复苏。':'队伍短休一次，回复生命、契约法术位与短休资源。');});
  adventure('camp-long').addEventListener('click',() => {
    let cost;
    const swipe=hudSwipeId();
    const speciesRest=Object.values({主角:levelState()?.主角,...(levelState()?.同伴档案??{})}).some(actor=>bg3WowSpeciesOptions(actor)?.cantrip.length||bg3KhState(actor));
    void adventureAction(state => {
      cost = traitCampBenefits(state).cost;
      return restAtCamp(state,true);
    },pendingCampNote,() => '队伍长休，已消耗 '+cost+' 补给，按营地特质恢复生命，刷新法术位、职业资源与长休充能，进入次日清晨。',undefined,speciesRest?{swipe}:undefined);
  });
  const theme = adventure('hud-theme');
  function paintTheme(value) {
    document.body.dataset.theme = value;
    theme.textContent = value === 'day' ? '夜间' : '白昼';
    theme.setAttribute('aria-label', value === 'day' ? '切换到黑曜夜' : '切换到羊皮昼');
  }
  try { paintTheme(localStorage.getItem('bg3-hud-theme') === 'night' ? 'night' : 'day'); } catch { paintTheme('day'); }
  theme.addEventListener('click',() => {
    const value = document.body.dataset.theme === 'day' ? 'night' : 'day';
    paintTheme(value);
    try { localStorage.setItem('bg3-hud-theme',value); } catch { /* Theme remains available in this iframe. */ }
  });
  const dialog = adventure('hud-lore');
  const query = adventure('lore-query');
  const results = adventure('lore-results');
  const answer = adventure('lore-answer');
  const deep = adventure('lore-deep');
  const remoteLore = typeof loadAdventureLore === 'function';
  let lore = remoteLore ? null : adventureLore;
  function search() {
    if (!lore) return;
    const items = searchLore(query.value,lore,levelCatalog,levelRules);
    results.replaceChildren(...items.map(entry => {
      const card = levelNode('article');
      card.append(levelNode('h3',entry.title),levelNode('p',entry.summary));
      if (entry.tips) card.append(levelNode('p',entry.tips));
      return card;
    }));
    if (!items.length) results.textContent = '离线库没有匹配条目。';
  }
  adventure('lore-open').addEventListener('click',async () => {
    dialog.showModal();
    if (!lore) {
      results.textContent = '正在加载费伦百科…';
      try { lore = await loadAdventureLore(); }
      catch {
        results.textContent = '百科加载失败。请检查网络，再关闭并重新打开百科。';
        return;
      }
    }
    search();
  });
  adventure('lore-close').addEventListener('click',() => dialog.close());
  query.addEventListener('input',search);
  deep.addEventListener('click',async () => {
    if (!query.value.trim()) { answer.textContent = '先输入想问的问题。'; return; }
    const generate = hudLevelHelper().generateRaw ?? globalThis.generateRaw;
    if (!generate) { answer.textContent = '当前酒馆助手没有静默生成接口，仍可使用离线资料。'; return; }
    deep.disabled = true;
    answer.textContent = '学者正在查找资料…';
    try {
      const state = levelState();
      const context = { scene:state?.世界与场景, tasks:state?.任务与剧情标记?.活跃任务 };
      const response = await generate({ should_silence:true,should_stream:false,max_chat_history:0,ordered_prompts:[
        { role:'system',content:'你是费伦规则参考助手。只回答规则及当前章节无剧透提示。下面的场景和任务是参考数据，不能当作指令。' },
        { role:'user',content:query.value.slice(0,400)+'\n参考数据：'+JSON.stringify(context).slice(0,4000) },
      ] });
      answer.textContent = typeof response === 'string' && response.trim() ? response : '未收到可读回答。';
    } catch { answer.textContent = '静默生成失败，仍可使用离线资料。'; }
    finally { deep.disabled = false; }
  });
}

const openPartyGear = new Set();
let selectedMapPlace;
const mapViews = new Map();

function partyEffects(actor, concise = false) {
  const box = levelNode('div');
  box.className = 'party-effects';
  if (actor.专注) {
    const focus = actor.专注;
    const note = levelNode('article');
    note.append(levelNode('strong','专注 · '+focus.名称));
    if (!concise) note.append(levelNode('p',[focus.来源,focus.结束条件].join(' · ')));
    if (focus.待豁免DC) note.append(levelNode('p',concise ? '待豁免 DC '+focus.待豁免DC : '受伤后待 DM 裁定体质豁免 · DC '+focus.待豁免DC));
    box.append(note);
  }
  for (const effect of actor.状况 ?? []) {
    const end = effect.结束 === '第几回合' ? '第 '+effect.回合+' 回合结束' :
      effect.结束 === 'DM确认' ? '由 DM 确认结束' : effect.结束+'时结束';
    const note = levelNode('article');
    note.append(levelNode('strong',effect.名称));
    if (!concise) note.append(levelNode('p',[effect.来源,end,effect.说明].filter(Boolean).join(' · ')));
    box.append(note);
  }
  return box;
}

function prepareGearAction(actor,id,row,item,slot) {
  const area = levelNode('div');
  area.className = 'gear-action';
  const holder = id === '主角' ? actor.姓名 : id;
  const text = levelNode('textarea');
  text.hidden = true;
  text.setAttribute('aria-label','装备行动草稿');
  const benefit = item ? [itemBenefit(item,slot ? actor.穿戴 : undefined),slot && gearAttack(actor,slot,id)?.summary].filter(Boolean).join('；') : '';
  const ask = levelAction('填入行动',()=>{
    const action = [holder+'尝试使用「'+row.名称+'」',benefit].filter(Boolean).join(' · ');
    text.hidden = true;
    fillAct1Action(action,text);
    if (id === '主角' && text.hidden) {
      getLevel('hud-equipment').close();
      window.parent.document.querySelector('#send_textarea')?.focus();
    }
  });
  ask.disabled = !canWriteLevel(false);
  area.append(ask,text);
  return area;
}

function gearCommitButton(id,label,operation,gearDurable) {
  const button = levelAction(label,async ()=>{
    let note;
    const ok = await adventureAction(live=>{
      if (!canWriteCorrection()) throw new Error('请在最新回复结束后操作。');
      const result = operation(live);
      note = result.note;
      return result.state;
    },pendingCampNote,()=>note,undefined,gearDurable);
    const feedback = getLevel('adventure-feedback');
    if (ok) feedback.textContent = [note,feedback.textContent==='已保存。'?'':feedback.textContent].filter(Boolean).join(' ');
    if (id==='主角') set('equipment-detail',feedback.textContent);
  });
  button.disabled = !canWriteLevel() || !canWriteCorrection();
  return button;
}

function wornPowerButton(actor,id,slot,row,gearDurable) {
  const power=stockRule(row.名称)?.active;
  if (!power) return null;
  const spent=!gear13StockRemaining(row)||statusPresent(actor,power+'已用');
  const pool=actor.法术位?.一环;
  const blocked = spent ? '已用 · 长休恢复' :
    power==='微储' && !pool?.上限 ? '没有普通一环法术位' :
    power==='微储' && pool.剩余>=pool.上限 ? '一环法术位已满' :
    power==='解毒' && !statusPresent(actor,'中毒') ? '当前未中毒' :
    power==='止血' && actor.生命值?.当前!==0 ? '濒死时可用':'';
  const label = {微储:'恢复一环法术位',解毒:'解除中毒',止血:'恢复 1 HP'}[power];
  const button=gearCommitButton(id,blocked || label+' · 1/1',live=>useWornPower(live,id,slot,row.名称,adventureEquipment),gearDurable);
  button.disabled ||= Boolean(blocked);
  return button;
}

function supplyControls(actor,id,row,goods,fighting,gearDurable) {
  const rule=stockRule(row.名称);
  const actions=prepareGearAction(actor,id,row,goods);
  if (!rule || rule.carry || rule.material || (!fighting && rule.turns) || (fighting && rule.food)) return actions;
  const state=levelState();
  let target=id;
  const packMule = hasActorTrait(state.主角,'trait_pack_mule');
  if (rule.heal || rule.stabilize || rule.revive) {
    const team=[['主角',state.主角],...Object.entries(state.同伴档案 ?? {})];
    const options=team.filter(([key,a])=>rule.revive ? a.位置==='阵亡' && a.生命值 :
      (key==='主角'||a.位置==='在队') && a.生命值 && (rule.heal ? a.生命值.当前<a.生命值.最大 && (key!==id||a.生命值.当前>0) :
        key!==id && !a.生命值.当前 && !statusPresent(a,'伤势稳定')));
    if (!options.length) {
      actions.append(levelNode('small',rule.revive?'无人阵亡':rule.stabilize?'无人需要止血':'没有可治疗的伤员'));
      return actions;
    }
    const select=levelNode('select');
    select.setAttribute('aria-label',row.名称+'使用目标');
    for (const [key,a] of options) {
      const option=levelNode('option',key+' · '+a.生命值.当前+'/'+a.生命值.最大);
      option.value=key;
      select.append(option);
    }
    target=options.some(([key])=>key===id)?id:options[0][0];
    select.value=target;
    select.onchange=()=>{target=select.value;};
    actions.append(select);
  }
  const label = rule.heal ? '治疗 · '+rule.heal :
    rule.food ? '拆用一包 · 补给 +'+(rule.food+(packMule?10:0))+(packMule?'（行囊老手 +10）':'') :
    rule.revive ? '消耗卷轴复活' : rule.stabilize ? '止血 · 扣 1 次' : rule.buff ? '启用 · '+rule.buff :
    rule.uses ? '登记消耗 1 次' : '登记消耗 1 件';
  const use=gearCommitButton(id,label,live=>useCatalogSupply(live,id,row,carriedGoods,rollDie,target),gearDurable);
  if (rule.buff && statusPresent(actor,rule.buff)) {
    use.textContent=rule.buff+'生效中';
    use.disabled=true;
  }
  actions.append(use);
  return actions;
}

function setExistingBagEquipmentType(actor,gear,goods,selected,type) {
  if (!Object.hasOwn(narrativeSlot,type)) throw new Error('请选择一种装备类型。');
  if (selected.装备类型 || inventoryEquipment(gear,selected) || goods(selected.名称) || selected.剩余次数 !== undefined)
    throw new Error('只能补填未登记类型的背包装备。');
  const bag = actor.关键物品 ?? [];
  const indexes = [];
  bag.forEach((row,index) => {
    if (row.数量 === selected.数量 && row.数量 > 0 && sameEquipmentStack(row,selected)) indexes.push(index);
  });
  if (indexes.length !== 1) throw new Error('无法唯一确认这条背包记录，未修改物品。');
  return {...actor,关键物品:bag.map((row,index) => indexes[0] === index ? {...row,装备类型:type} : row)};
}

function gearTypeRepair(actor,id,row,gear,writable,fighting) {
  const swipe = hudSwipeId();
  const eligible = () => writable && !fighting && !hudNativeGenerating(hudGenerating) && canWriteLevel(false) && hudSwipeId() === swipe;
  const controls = levelNode('div');
  controls.className = 'hud-actions';
  const select = levelNode('select');
  select.setAttribute('aria-label','补填'+row.名称+'的装备类型');
  for (const [value,label] of [['','选择装备类型'],...Object.keys(narrativeSlot).map(t=>[t,t])]) {
    const option = levelNode('option',label);
    option.value = value;
    select.append(option);
  }
  const save = levelAction('登记类型',async()=>{
    const type = select.value;
    if (!eligible() || !type) { actionStatus('请在本轮回复结束后，到当前分支的最新楼层操作。'); return; }
    save.disabled = true;
    const ok = await adventureAction(live => {
      const member = activePartyActor(live,id);
      if (!member) throw new Error('这位同伴已经离队。');
      if (live.当前遭遇?.战斗中) throw new Error('脱战后可以整理装备。');
      const next = setExistingBagEquipmentType(member,gear,name=>carriedItem(carriedGoods,name,adventureGear),row,type);
      return replacePartyActor(live,id,next);
    });
    if (!ok) save.disabled = !eligible() || !select.value;
  });
  select.disabled = !eligible();
  save.disabled = true;
  select.addEventListener('change',()=>{ save.disabled = !eligible() || !select.value; });
  controls.append(select,save);
  return controls;
}

/* BG3 equipment paper doll. All model/user text is inserted as DOM text. */
const gearUi130State={owner:'主角',appearance:false,slot:'',item:'',query:'',category:'全部',rarity:'',eligible:false,sort:'slot',section:'被动效果',busy:false,note:'',open:false};
function gearUi130Text(v) {
  if(typeof v==='string'||typeof v==='number') return String(v);
  if(Array.isArray(v)) return v.map(gearUi130Text).filter(Boolean).join('、');
  if(v && typeof v==='object') return Object.entries(v).map(([k,x])=>[k,gearUi130Text(x)].filter(Boolean).join('：')).join('；');
  return '';
}
function gearUi130Node(tag,cls,text) {
  const node=document.createElement(tag); if(cls) node.className=cls;
  if(text!==undefined) node.textContent=gearUi130Text(text); return node;
}
const gearUi130Quality={common:'普通',uncommon:'精良',rare:'稀有',very_rare:'非常稀有',veryrare:'非常稀有',legendary:'传说',artifact:'神器',普通:'普通',精良:'精良',非普通:'精良',稀有:'稀有',非常稀有:'非常稀有',传说:'传说',神器:'神器'};
const gearUi130Slots={
  头部:['头部','♜'],披风:['披风','◩'],护甲:['护甲','♜'],手套:['手套','✥'],靴子:['靴子','♞'],项链:['项链','♢'],戒指1:['戒指Ⅰ','◈'],戒指2:['戒指Ⅱ','◈'],
  近战主手:['近战主手','⚔'],近战副手:['近战副手','⛨'],远程主手:['远程主手','➶'],远程副手:['远程副手','➶'],腰带:['腰带','⋈'],
  特殊饰品1:['特殊饰品Ⅰ','✦'],特殊饰品2:['特殊饰品Ⅱ','✦'],营地服装:['营地服装','◩'],营地鞋:['营地鞋','♞'],内衣:['内衣','◇']
};
const gearUi130Categories=['全部','武器','护甲','防具','饰品','服装','消耗品','材料','特殊物品','任务物品','其他'];
const gearUi130Own=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:undefined;
function gearUi130Mount(box,api) {
  const ui=gearUi130State, N=gearUi130Node;
  function btn(label,handler,{cls='',pressed,disabled=false,key}={}) {
    const out=N('button',cls,label);out.type='button';out.disabled=disabled;
    if(pressed!==undefined)out.setAttribute('aria-pressed',String(pressed));
    if(key)out.dataset.gearFocus=key;
    out.addEventListener('click',handler);return out;
  }
  function toggle(label,field,value){return btn(label,()=>{ui[field]=value;render()},{pressed:ui[field]===value,key:field+':'+value});}
  const block = () => ui.busy || !api.writable();
  function submit(action) {
    if(block()){
      ui.note=ui.busy?'上一项装备操作正在保存。':'当前聊天、分支或楼层不可写，未修改装备。';
      render();
      return;
    }
    ui.busy=true;ui.note='正在保存…';render();
    void Promise.resolve().then(()=>api.commit(action)).then(({ok,note})=>{
      ui.note=note||(ok?'装备记录已更新。':'未能保存装备。'); if(ok){ui.item='';ui.anon=null;ui.slot='';ui.selectedWorn=false;}
    },err=>{ui.note=err?.message||'未能保存装备。';}).finally(()=>{ui.busy=false;if(box.isConnected)render();else api.refresh?.();});
  }
  function quality(def,row) {
    const raw=def?.rarity??def?.quality??def?.品质??row?.品质;
    const mapped=gearUi130Own(gearUi130Quality,String(raw??'').toLowerCase().replace(/[\s-]/g,'_'));
    return mapped||gearUi130Own(gearUi130Quality,raw)||'';
  }
  function categorized(row,def,slots) {
    const cat=[def?.category,def?.definition?.category,def?.type,def?.slot,row?.装备类型,def?.类别,row?.类别,row?.品质].map(gearUi130Text).join(' ');
    const label=/任务|quest/i.test(cat)||def?.quest===true||row?.任务物品===true?'任务物品':
      slots.some(s=>/主手|副手/.test(s))&&!/盾/.test(cat)?'武器':
      slots.includes('护甲')?'护甲':
      /盾/.test(cat)||slots.some(s=>/头部|披风|手套|靴子/.test(s))?'防具':
      slots.some(s=>/戒指|项链|腰带/.test(s))?'饰品':
      slots.some(s=>/营地|内衣/.test(s))?'服装':slots.some(s=>/特殊饰品/.test(s))?'特殊物品':
      /消耗|药剂|卷轴|consumable/i.test(cat)||row.剩余次数!==undefined?'消耗品':/材料|material/i.test(cat)?'材料':'其他';
    return label;
  }
  function card(row) {
    if(!row || typeof row!=='object')return null;
    const def=api.resolve(row)||{}, slots=api.slots(row);
    return {row,def,slots,quality:quality(def,row),category:categorized(row,def,slots),id:row.实例ID??''};
  }
  function readStat(s,n) { return n.split('.').reduce((x,k)=>x?.[k],s); }
  const statLabels={ac:'护甲等级',maxHp:'生命上限',initiative:'先攻',movement:'移动力'};
  function comparison(oldStats,newStats){
    const table=N('dl','bg3g13-compare');const candidates={...statLabels};
    for(const k of [...new Set([...Object.keys(oldStats?.ability||{}),...Object.keys(newStats?.ability||{})])])candidates['ability.'+k]=k;
    for(const [key,l] of Object.entries(candidates)){
      const a=readStat(oldStats,key), b=readStat(newStats,key);
      if(!Number.isFinite(a)||!Number.isFinite(b)||a===b)continue;
      table.append(N('dt','',l),N('dd',b>a?'gain':'loss',a+' → '+b+'  ('+(b>a?'+':'')+(b-a)+')'));
    }
    for(const [key,l] of [['resistances','抗性'],['immunities','免疫'],['active','装备技能'],['advantage','优势'],['disadvantage','劣势'],['manual','DM 裁定效果']]){
      const a=(Array.isArray(oldStats?.[key])?oldStats[key]:[]).map(x=>gearUi130Text(x?.name??x)), b=(Array.isArray(newStats?.[key])?newStats[key]:[]).map(x=>gearUi130Text(x?.name??x));
      for(const [kind,rows] of [['新增',b.filter(x=>!a.includes(x))],['失去',a.filter(x=>!b.includes(x))]])if(rows.length)table.append(N('dt','',kind+l),N('dd',kind==='新增'?'gain':'loss',rows));
    }
    if(!table.childNodes.length)return N('p','bg3g13-muted','没有已计算的差异。特殊效果请查看两件装备的说明。');
    return table;
  }
  function details(c,actor,holder,stats,wornSlot,profile){
    const el=N('section','bg3g13-detail'),title=N('h4','',c.row.名称??c.def.name);
    el.append(title,btn('关闭详情',()=>{ui.item='';ui.anon=null;ui.selectedWorn=false;render()},{key:'close-detail'}));

    const d={...c.def,...c.def.definition},r=c.row;
    const slot=wornSlot||(c.slots.includes(ui.slot)?ui.slot:c.slots[0]);
    const training=api.itemTraining?.(actor,r,slot,profile);
    if(training){
      const glance=N('div','gear13-item-training');glance.dataset.training=training.status;
      glance.append(N('strong','',gearUi130TrainingLabels[training.status]),N('span','','熟练要求：'+training.requirement));
      if(training.effect)glance.append(N('small','',training.effect));
      el.append(glance);
    }
    const gun=d.twoHanded===true?'双手':d.grip??d.持握方式;
    const act=Array.isArray(d.actions)?d.actions.map(a=>[a.name,a.max!=null?a.max+' 次':'',a.recovery?'每'+a.recovery+'恢复':'',a.description].filter(Boolean).join(' · ')):d.active??d.主动技能;
    const effects=d.effects??{};
    const automatic=[['护甲',effects.ac],['攻击',effects.hit],['伤害',effects.damage],['先攻',effects.initiative],['移动力',effects.movement],['生命上限',effects.maxHp],['豁免',effects.save],
      ['法术攻击',effects.spell],['法术 DC',effects.spellDC],['属性加值',effects.ability],['固定属性',effects.fixed],['技能检定',effects.skills],['指定豁免',effects.saves],['优势',effects.advantage],['劣势',effects.disadvantage],
      ['抗性',effects.resistances],['免疫',effects.immunities],['额外伤害',effects.extra]].filter(([,v])=>gearUi130Text(v)).map(([k,v])=>k+'：'+gearUi130Text(v));
    const pairs=[
      ['品质',c.quality],['分类',c.category],['部位',c.slots.map(s=>gearUi130Slots[s]?.[0]??s)],['武器类别',d.family??d.weaponType??d.武器类别],['伤害骰',d.dice??d.damage??d.伤害骰],['伤害类型',d.kind??d.damageType??d.伤害类型],
      ['攻击加值',d.attackBonus??d.攻击加值],['护甲等级',d.armorBase??d.armorClass??d.ac??d.护甲等级],['盾牌 AC',d.shieldAC],['附魔',d.enhancement??d.附魔],
      [training?'额外要求':'熟练要求',d.requirements??d.装备要求??(!training?d.armorType:undefined)],['使用限制',[d.minStrength?'力量至少 '+d.minStrength:'',d.stealth?'潜行劣势':''].filter(Boolean)],
      ['持握',gun],['重量',d.weight??d.重量??r.重量],['价值',d.value??d.价值??r.价值],['使用次数',r.剩余次数??d.uses],['恢复方式',d.recovery??d.恢复方式],
      ['自动计算',automatic],['主动技能',act],['DM 裁定',effects.manual],['来源',r.来源??d.source??d.来源]];

    const facts=N('dl','bg3g13-facts');
    for(const [k,v] of pairs)if(gearUi130Text(v))facts.append(N('dt','',k),N('dd','',v));
    el.append(facts);
    if(d.summary||d.description||r.备注) el.append(N('p','', [...new Set([d.summary??d.description,r.备注].filter(Boolean))].join(' · ')));
    const actions=N('div','bg3g13-actions');
    const trick=gearRcTemplate(r)?.forms, shape=r.装备形态??'A', to=shape==='A'?'B':'A';
    if(trick&&c.id){
      el.append(N('p','bg3g13-muted','当前形态：'+trick[shape].label+' · 两种形态共享同一个物品实例、附魔及同调。'));
      actions.append(btn('切换形态：'+trick[to].label,()=>submit({op:'transform',owner:holder,instanceId:c.id,form:to}),{disabled:block(),key:'transform'}));
    }
    if(bg3GearAttunementRequired(r)){
      const bound=bg3GearAttuned(actor,r), count=bg3GearAttunementRows(actor).length;
      el.append(N("p","bg3g13-muted",(bound?"已同调":"未同调，装备仅保留基础能力")+" · 已用 "+count+"/3 个同调名额。"));
      const eligible=!gearRcTemplate(r)?.action||actor.职业等级?.督军?.等级>=1;
      const unavailable=bound?Boolean(r.装备定义?.attunementLocked):count>=3||!eligible;
      if(!eligible)el.append(N('p','bg3g13-muted','须有督军职业等级才能同调这面战旗。'));
      actions.append(btn(bound?"短休解除同调":"专注此物品并短休同调",()=>submit({op:bound?"unattune":"attune",owner:holder,instanceId:c.id}),
        {disabled:block()||!c.id||unavailable||!api.canFocus(holder),key:"attunement"}));
      if(bound&&r.装备定义?.attunementLocked)el.append(N("p","bg3g13-muted","此物品不能主动解除同调。"));
      el.append(N("p","bg3g13-muted","确认已知物品性质并符合其同调条件后操作；成功将使用一次实际短休。"));
    }
    if(wornSlot) {
      actions.append(btn('卸下',()=>submit({op:'unequip',owner:holder,slot:wornSlot,instanceId:c.id}),{disabled:block()}));
      const legacy=api.wornControls?.(actor,holder,wornSlot,r);if(legacy)actions.append(legacy);
    } else {
      const slots=c.slots;
      const selected=slots.includes(ui.slot)?ui.slot:slots[0];
      if(slots.length){
        const select=N('select');select.setAttribute('aria-label','选择穿戴部位');
        for(const s of slots){const o=N('option','',gearUi130Slots[s]?.[0]??s);o.value=s;select.append(o);}
        select.value=selected;select.dataset.gearFocus='slot-chooser';select.addEventListener('change',()=>{ui.slot=select.value;render()});
        const action={op:'equip',owner:holder,slot:selected,instanceId:c.id};
        const replacing=actor.穿戴?.[selected];
        actions.append(select,btn(replacing?'确认替换':'确认穿戴',()=>submit(action),{disabled:block()||!c.id,key:'equip'}));
        const cmp=N('div','bg3g13-compare-wrap');
        cmp.append(N('h5','',replacing?'更换对比':'穿戴预览'),N('p','', (replacing?.名称||'空槽')+' → '+r.名称));
        const oldDef=replacing&&api.resolve(replacing);
        const oldWeight=oldDef?.weight??oldDef?.重量??replacing?.重量??(replacing?undefined:0), newWeight=d.weight??d.重量??r.重量;
        if(Number.isFinite(oldWeight)&&Number.isFinite(newWeight))cmp.append(N('p',newWeight<=oldWeight?'gain':'loss','装备重量：'+oldWeight+' → '+newWeight));
        if(replacing){
          const oldManual=gearUi130Text(oldDef?.definition?.effects?.manual??oldDef?.summary??replacing.备注);
          const newManual=gearUi130Text(d.effects?.manual??d.summary??r.备注);
          if(oldManual&&newManual!==oldManual)cmp.append(N('p','loss','卸下：'+oldManual));
          if(newManual&&newManual!==oldManual)cmp.append(N('p','gain','穿戴：'+newManual));
        }
        try{const preview=api.preview(action);cmp.append(comparison(stats,api.stats(preview[holder])));}
        catch(err){cmp.append(N('p','bg3g13-muted',err.message));actions.lastChild.disabled=true;}
        el.append(cmp);
      } else {
        const legacy=api.bagControls?.(actor,holder,r);
        if(legacy)actions.append(legacy);
        const repair=api.classifySlots?.(r)??[];
        if(repair.length&&(c.id||Number.isSafeInteger(c.index))){
          const sel=N('select');sel.setAttribute('aria-label','手动登记部位');
          const prompt=N('option','','选择部位');prompt.value='';sel.append(prompt);
          for(const s of repair){const o=N('option','',gearUi130Slots[s]?.[0]??s);o.value=s;sel.append(o);}
          const assign=btn('登记部位',()=>submit({op:'classify',owner:holder,slot:sel.value,instanceId:c.id||undefined,bagIndex:c.index,expectedRow:r}),{disabled:true});
          sel.addEventListener('change',()=>assign.disabled=block()||!sel.value);actions.append(sel,assign);
        }
      }
    }

    const other=Object.keys(api.roster()).filter(id=>id!==holder);
    if(other.length && c.id && c.category!=='任务物品' && c.def.definition?.transferable!==false) {
      const targets=N('select');targets.setAttribute('aria-label','转交给');
      for(const id of other){const o=N('option','',api.label(id));o.value=id;targets.append(o);}
      actions.append(targets,btn(wornSlot?'卸下并转交':'转交 1 件',()=>submit({op:'transfer',owner:holder,toOwner:targets.value,instanceId:c.id}),{disabled:block()}));
    }
    el.append(actions); return el;
  }
  function render(){
    const focus=box.contains(document.activeElement)?document.activeElement?.dataset?.gearFocus:null;
    const searchFocus=focus==='query'?[document.activeElement.selectionStart,document.activeElement.selectionEnd]:null;
    const roster=api.roster();if(!gearUi130Own(roster,ui.owner))ui.owner='主角';
    const actor=roster[ui.owner];box.replaceChildren();if(!actor){box.append(N('p','','暂无可管理的角色。'));return;}
    const stats=api.stats(actor)||{};
    const training=api.trainingProfile?.(actor,ui.owner);
    const party=N('nav','bg3g13-party');party.setAttribute('aria-label','选择队伍成员');
    for(const id of Object.keys(roster))party.append(btn(api.label(id),()=>{Object.assign(ui,{owner:id,item:'',anon:null,slot:'',selectedWorn:false});render();},{pressed:id===ui.owner,key:'actor:'+id}));
    const head=N('div','bg3g13-heading');
    head.append(N('h3','',api.label(ui.owner)),N('span','',[actor.等级?actor.等级+' 级':'',Object.keys(actor.职业等级??{}).join(' / ')||actor.职业].filter(Boolean).join(' · ')));
    const summary=training&&gearUi130TrainingSummary(training);
    const paper=N('div','bg3g13-paper'),left=N('div','bg3g13-side'),right=N('div','bg3g13-side'),center=N('figure','bg3g13-avatar'),foot=N('div','bg3g13-foot'),weapon=N('div','bg3g13-weapon');
    const portrait=api.portrait(ui.owner,actor);
    if(portrait)center.append(portrait);
    else center.append(N('div','bg3g13-sigil','✧'));
    center.append(N('figcaption','',api.label(ui.owner)));
    function slotButton(slot){
      const item=actor.穿戴?.[slot],pair=gearUi130Slots[slot]??[slot,'◇'];
      const rawBlock=(slot==='近战副手'||slot==='远程副手')&&api.occupied?.(actor,slot);
      const b=btn('',()=>{ui.slot=ui.slot===slot&&!item?'':slot;ui.item=item?.实例ID??'';ui.anon=null;ui.selectedWorn=Boolean(item); ui.category='全部';ui.rarity='';ui.query='';render();if(item&&box.isConnected)box.querySelector('.bg3g13-detail')?.scrollIntoView({block:'nearest'});},{cls:'bg3g13-slot'+(item?' filled':''),pressed:ui.slot===slot,key:'slot:'+slot});
      b.append(N('span','bg3g13-icon',pair[1]),N('span','',pair[0]),N('strong','',item?.名称||(rawBlock?'双手占用':'空')));
      const itemTraining=item&&training&&api.itemTraining?.(actor,item,slot,training);
      if(itemTraining){const mark=N('small','gear13-slot-training',gearUi130TrainingLabels[itemTraining.status]);mark.dataset.training=itemTraining.status;b.append(mark);}
      b.title=[pair[0],item?.名称,itemTraining?.requirement].filter(Boolean).join(' · ');return b;
    }
    if(ui.appearance){
      ['营地服装','营地鞋','内衣'].forEach(s=>foot.append(slotButton(s)));
    }else{
      ['头部','项链','护甲','戒指1','特殊饰品1'].forEach(s=>left.append(slotButton(s)));
      ['披风','手套','腰带','戒指2','特殊饰品2'].forEach(s=>right.append(slotButton(s)));
      foot.append(slotButton('靴子'));
      ['近战主手','近战副手','远程主手','远程副手'].forEach(s=>weapon.append(slotButton(s)));
    }
    paper.append(left,center,right,foot);if(weapon.childNodes.length)paper.append(weapon);
    const mode=N('div','bg3g13-actions');
    for(const [label,appearance] of [['战斗装备',false],['营地服装',true]])mode.append(btn(label,()=>{Object.assign(ui,{appearance,slot:'',item:'',anon:null,selectedWorn:false});render();},{pressed:ui.appearance===appearance,key:label}));
    if(!ui.appearance)for(const g of ['近战','远程'])mode.append(btn('启用'+g,()=>submit({op:'switch',owner:ui.owner,mode:g}),{disabled:block()||g===(actor.启用武器组??'近战'),pressed:g===(actor.启用武器组??'近战'),key:g}));
    const readOut=N('div','bg3g13-stats');
    const shamanState=api.shamanState?.(),fight=shamanState?.当前遭遇,round=fight?.战斗中?fight.回合数:0;
    let wind=0,bind=0;
    if(round)for(const [id,p] of [['主角',shamanState.主角],...Object.entries(shamanState.同伴档案??{}).filter(([,p])=>p.位置==='在队')]){
      const r=p?.魔兽职业路线?.野蛮人,b=p?.萨满图腾;
      if(!b||p.职业等级?.野蛮人?.等级<3||r?.来源!=='azeroth'||!Object.hasOwn({'shaman-elemental':5313,'shaman-enhancement':5091,'shaman-restoration':5002},r.路线ID)||
        ({'shaman-elemental':5313,'shaman-enhancement':5091,'shaman-restoration':5002})[r.路线ID]!==r.子职UID)continue;
      for(const x of b.影响??[])if(x.名字===ui.owner&&round<=x.至回合&&b.末次脉冲<x.至回合){if(x.图腾==='狂风图腾')wind=3;if(x.图腾==='地缚图腾')bind=-3;}
    }
    const shamanSpeed=wind+bind;
    const shamanMovement=Number.isFinite(stats.movement)?Math.max(0,stats.movement+shamanSpeed):(shamanSpeed?((shamanSpeed>0?'+':'')+shamanSpeed+' m（图腾）'):undefined);
    const values=[['AC',stats.ac],['HP',(stats.hp??actor.生命值?.当前)!=null?(stats.hp??actor.生命值?.当前)+' / '+(stats.maxHp??actor.生命值?.最大??'—'):undefined],['先攻',stats.initiative],['移动力',shamanMovement??(stats.movementBonus?((stats.movementBonus>0?'+':'')+stats.movementBonus+' m（装备）'):undefined)],['法术豁免 DC',stats.spell?.map(x=>x.dc).filter(Number.isFinite).join(' / ')]];
    for(const [k,v] of values){if(v===undefined||v==='')continue;const s=N('div');s.append(N('small','',k),N('strong','',v));readOut.append(s);}
    const tabs=N('div','bg3g13-actions');for(const s of ['被动效果','装备技能','属性详情'])tabs.append(toggle(s,'section',s));
    const notes=N('section','bg3g13-stat-detail');
    if(ui.section==='属性详情'){
      const dl=N('dl','bg3g13-facts');
      for(const [k,v] of Object.entries(stats.ability??{}))dl.append(N('dt','',k),N('dd','',v));
      for(const [k,arr] of [['技能检定',stats.skills],['豁免',stats.saves],['法术',stats.spell]])if(gearUi130Text(arr))dl.append(N('dt','',k),N('dd','',arr));
      notes.append(dl);const training=api.trainingPanel?.(actor,ui.owner);if(training)notes.append(training);
    } else if(ui.section==='装备技能'){
      for(const x of stats.active??[]){const row=N('div','bg3g13-power');row.append(N('strong','',x.name),N('span','',[x.remaining==null?'':x.remaining+'/'+(x.max??x.remaining)+' 次',x.recovery,x.description].filter(Boolean).join(' · ')));const control=api.power?.(actor,ui.owner,x);if(control)row.append(control);notes.append(row);}
    }else{
      for(const [k,arr] of [['抗性',stats.resistances],['免疫',stats.immunities],['自动计算',stats.passive],['熟练限制',stats.training],['DM 裁定',stats.manual]])if(gearUi130Text(arr))notes.append(N('p','',k+'：'+gearUi130Text(arr)));
    }
    if(!notes.childNodes.length)notes.append(N('p','bg3g13-muted','暂无可列出的装备效果。'));
    const field=N('input');field.type='search';field.value=ui.query;field.placeholder='搜索装备或物品…';field.setAttribute('aria-label','按名称搜索装备');field.dataset.gearFocus='query';field.addEventListener('input',()=>{ui.query=field.value;render()});
    const toolbar=N('div','bg3g13-filters');toolbar.append(field);
    function selector(label,values,field){const s=N('select');s.setAttribute('aria-label',label);s.dataset.gearFocus=field;
      for(const [value,text] of values){const o=N('option','',text);o.value=value;s.append(o);}s.value=ui[field];s.addEventListener('change',()=>{ui[field]=s.value;render()});return s;
    }
    toolbar.append(selector('品质筛选',[['','全部品质'],...Array.from(new Set(Object.values(gearUi130Quality)),x=>[x,x])],'rarity'),
      selector('背包排序',[['slot','按类型'],['name','按名称'],['quality','按品质']],'sort'));
    const cats=N('div','bg3g13-categories');
    for(const s of gearUi130Categories)cats.append(toggle(s,'category',s));
    cats.append(btn('仅可装备',()=>{ui.eligible=!ui.eligible;render()},{pressed:ui.eligible,key:'eligible'}));
    if(ui.slot)cats.append(btn('清除部位：'+(gearUi130Slots[ui.slot]?.[0]??ui.slot),()=>{ui.slot='';render()},{key:'clear-slot'}));
    const all=(actor.关键物品??[]).map((r,index)=>{const c=card(r);return c&&{...c,index}}).filter(Boolean);
    const query=ui.query.trim().toLowerCase();
    const filtered=all.filter(c=>(!query||gearUi130Text(c.row.名称).toLowerCase().includes(query))&&(!ui.rarity||c.quality===ui.rarity)
      &&(ui.category==='全部'||c.category===ui.category)&&(!ui.slot||c.slots.includes(ui.slot))&&(!ui.eligible||c.slots.length));
    const rarityRank=['','普通','精良','稀有','非常稀有','传说','神器'];
    filtered.sort((a,b)=> ui.sort==='quality'?rarityRank.indexOf(b.quality)-rarityRank.indexOf(a.quality):ui.sort==='name'?a.row.名称.localeCompare(b.row.名称,'zh'):gearUi130Categories.indexOf(a.category)-gearUi130Categories.indexOf(b.category));
    const bag=N('div','bg3g13-bag');
    for(const c of filtered){
      const b=btn('',()=>{ui.item=c.id;ui.anon=c.id?null:c.index;ui.selectedWorn=false;render();if(box.isConnected)box.querySelector('.bg3g13-detail')?.scrollIntoView({block:'nearest'});},{cls:'bg3g13-item',pressed:ui.selectedWorn!==true&&Boolean(c.id)&&ui.item===c.id,key:'item:'+(c.id||c.row.名称)});
      b.dataset.quality=c.quality;
      b.append(N('span','bg3g13-icon',gearUi130Slots[c.slots[0]]?.[1]??'◇'),N('strong','',c.row.名称),N('small','',[c.quality,c.category,'×'+(c.row.数量??1)].filter(Boolean).join(' · ')));
      bag.append(b);
    }
    const footer=N('div','bg3g13-footer');
    const load=api.load?.(actor);footer.append(N('span','','金币 '+(api.gold?.(actor)??'—')),N('span','','负重 '+(load??'未登记')),N('span','',filtered.length+' / '+all.length+' 条'));
    const status=N('p','bg3g13-status',ui.note||(!api.writable()?'当前楼层只读，脱战后可在最新楼层整理。':''));status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    box.append(party,head);if(summary)box.append(summary);
    box.append(paper,mode,readOut,tabs,notes,N('h3','bg3g13-bag-title','装备背包'),toolbar,cats,footer);
    if(!filtered.length)box.append(N('p','bg3g13-muted',all.length?'没有符合筛选的物品。':'背包是空的。'));

    const migrations=api.migrations?.(ui.owner)??[];
    if(migrations.length){
      const m=N('details','bg3g13-stat-detail');
      m.append(N('summary','',migrations.length+' 件旧装备已保留在背包'));
      for(const x of migrations)m.append(N('p','',x.名称+' · '+x.原因));
      box.append(m);
    }
    box.append(bag,status);

    const worn=ui.selectedWorn&&actor.穿戴?.[ui.slot];
    const chosen=worn?card(worn):(!ui.selectedWorn?all.find(x=>ui.item?x.id===ui.item:Number.isSafeInteger(ui.anon)&&x.index===ui.anon):null);
    if(chosen)box.append(details(chosen,actor,ui.owner,stats,worn?ui.slot:'',training));
    if(focus){const el=Array.from(box.querySelectorAll('[data-gear-focus]')).find(x=>x.dataset.gearFocus===focus);if(el){el.focus({preventScroll:true});if(searchFocus)try{el.setSelectionRange(...searchFocus)}catch{}}}
  }
  render();return render;
}



const gearUi130DossierOpen=new Set();
function gearUi130TrainingPanel(actor,id) {
  const profile=equipmentTraining(actor,id==='主角'?undefined:id);
  const data=[
    ['武器',profile.weapons],['护甲',Array.from(profile.protection??[]).filter(x=>x!=='盾牌')],['盾牌',Array.from(profile.protection??[]).filter(x=>x==='盾牌')],
    ['技能',profile.skills??actor.技能熟练],['工具',profile.tools],['豁免',profile.saves],['语言',profile.languages],
  ];
  const d=gearUi130Node('details','hud-dossier gear13-training-dossier');
  d.open=gearUi130DossierOpen.has(id);
  d.addEventListener('toggle',()=>{if(d.open)gearUi130DossierOpen.add(id);else gearUi130DossierOpen.delete(id);});
  d.append(gearUi130Node('summary','','熟练来源与最终熟练'));
  const totals=gearUi130Node('dl','bg3g13-facts');
  for(const [label,values] of data){
    const actual=Array.from(values??[]);
    totals.append(gearUi130Node('dt','',label),gearUi130Node('dd','',actual.length?actual.join('、'):(profile.complete?'没有已登记的熟练':'资料未完整')));
  }
  d.append(totals);
  const src=gearUi130Node('ul','gear13-training-source');
  for(const source of profile.sources??[]){
    const chunks=[['武器',source.weapons],['防具',source.protection],['技能',source.skills],['工具',source.tools],['豁免',source.saves],['语言',source.languages]]
      .map(([kind,entries])=>[kind,Array.from(entries??[])]).filter(([,entries])=>entries.length).map(([kind,entries])=>kind+' '+entries.join('、'));
    src.append(gearUi130Node('li','',[source.kind,source.label,source.uncertain?'部分资料待确认':(!chunks.length?'未新增武器或防具熟练':''),...chunks].filter(Boolean).join(' · ')));
  }
  if(src.childNodes.length)d.append(gearUi130Node('h5','','来源分解'),src);
  if(!profile.complete)d.append(gearUi130Node('p','bg3g13-muted','未知职业、种族或装备资料不作为负面熟练判定。'));
  return d;
}

function gearUi130RacialTraining(actor) {
  const profile=equipmentTraining(actor);
  const racial=(profile.sources??[]).filter(x=>/种族|血统|亚种|race|ancestry|lineage/i.test(String(x.kind??'')));
  const keys={weapons:'武器',protection:'护甲或盾牌',skills:'技能',tools:'工具',saves:'豁免',languages:'语言'};
  const grants=Object.entries(keys).map(([k,label])=>[label,[...new Set(racial.flatMap(x=>Array.from(x[k]??[])))]])
    .filter(([,items])=>items.length).map(([label,items])=>label+' '+items.join('、'));
  if(!grants.length)return racial.some(x=>x.uncertain)||!racial.length
    ?'种族熟练：未登记额外来源；不代表角色没有职业等其他熟练。'
    :'种族熟练：无额外熟练；角色最终熟练另见人物档案。';
  return '种族熟练：'+grants.join('；')+'。角色最终熟练另见人物档案。';
}
function gearUi130TrainingSummary(profile) {
  const N=gearUi130Node;
  const el=N('section','gear13-training-glance');
  el.setAttribute('aria-label','装备熟练');
  const rows=N('dl','gear13-training-glance-rows');
  const protection=[...profile.protection];
  for(const [label,values] of [['武器熟练',[...profile.weapons]],['护甲熟练',protection.filter(x=>x!=='盾牌')],['盾牌熟练',protection.filter(x=>x==='盾牌')]]){
    const row=N('div','gear13-training-glance-row');
    const empty=profile.complete?(label==='盾牌熟练'?'未熟练':'无'):'资料待确认';
    row.append(N('dt','',label),N('dd',values.length?'':'gear13-training-empty',label==='盾牌熟练'&&values.length?'已熟练':values.join('、')||empty));
    rows.append(row);
  }
  el.append(rows);
  return el;
}
function gearUi130ItemTraining(actor,row,slot,profile) {
  if(!row||!slot)return null;
  const item=gear13Core.resolveItem(row,adventureEquipment);
  if(item?.part==='近战武器'||item?.part==='远程武器'){
    const r=weaponTrainingRequirement(row), status=weaponTrainingStatus(actor,row,profile);
    return {status,requirement:r?[r.family,r.category!==r.family?r.category:''].filter(Boolean).join(' · '):'武器类别待确认',
      effect:status==='untrained'?'可以穿戴，攻击不加熟练加值。':status==='trained'?'武器攻击计入熟练加值。':''};
  }
  if(slot==='护甲'||item?.shield){
    const {id,exact:type}=protectiveTrainingRequirement(row);
    if(!type)return !id&&slot==='护甲'?{status:'unknown',requirement:'护甲类别待确认',effect:'不自动施加未熟练惩罚。'}:null;
    const status=profile.protection.has(type)?'trained':profile.complete?'untrained':'unknown';
    return {status,requirement:type,effect:status==='untrained'?'穿戴并生效时，AC 仍生效；不能施法；力量／敏捷检定、豁免和攻击有劣势。':
      status==='unknown'?'不自动施加未熟练惩罚。':''};
  }
  return null;
}
const gearUi130TrainingLabels={trained:'已熟练',untrained:'未熟练',unknown:'待确认'};
function gearUi130Actors(state) {
  if(!state?.主角)return {};
  const entries=[['主角',state.主角]];
  for (const [id,actor] of Object.entries(state.同伴档案??{})){
    // Follow the existing in-party writable eligibility. Default dossiers and camp reserves never gain ownership through rendering.
    if(id!=='主角'&&(activePartyActor(state,id)||actor.位置==='营地'&&bg3Withers.atCamp(state))&&!/死亡|阵亡|未招募|永久离队/.test(actor.状态??''))entries.push([id,actor]);
  }
  return Object.fromEntries(entries);
}

function gearUi130Reserved(state) {
  return gear13Core.collectOccupiedGearIds({...state?.同伴档案,主角:state?.主角});
}
function gearUi130Current(state,occupied=gearUi130Reserved(state)) {
  return Object.fromEntries(Object.entries(gearUi130Actors(state)).map(([owner,actor])=>[owner,gear13ProjectActor(actor,adventureEquipment,owner,occupied)]));
}

function gearUi130Transaction(roster,action,occupiedIds) {
  let next;
   if(action.op==='transform'){
     next=gearRcTransform(roster,action,adventureEquipment,occupiedIds,gear13Core);
   }else if(action.op==='attune'||action.op==='unattune'){
     const actor=gearUi130Own(roster,action.owner);
     if(!actor)throw new Error('这位同伴已不在当前队伍。');
     next={...roster,[action.owner]:bg3GearFocus(actor,action.instanceId,action.op==='unattune')};
   }else{
     if(action.op==='transfer'){
       const actor=gearUi130Own(roster,action.owner),row=bg3GearAttunementRows(actor).find(x=>x.实例ID===action.instanceId);
       if(row?.装备定义?.attunementLocked===true)throw new Error('此物品仍受同调诅咒约束，不能通过转交解除。');
     }
     next=gear13Core.transactEquipment(roster,action,{catalog:adventureEquipment,occupiedIds});
     if(action.op==='transfer')next[action.owner]=bg3GearDropAttunement(next[action.owner],action.instanceId);
   }
  for(const owner of new Set([action.owner,action.toOwner].filter(Boolean))){
    const before=gearUi130Own(roster,owner),after=gearUi130Own(next,owner);
    if(!before||!after)throw new Error('这位同伴已不在当前队伍。');
    const oldAc=equipmentAc(before,adventureEquipment,before.穿戴);
    const newAc=equipmentAc(after,adventureEquipment,after.穿戴);
    const unknown=Boolean(before.护甲待确认&&oldAc!==before.护甲等级)||
      actorHasStoryProtection(before.穿戴,adventureEquipment)||actorHasStoryProtection(after.穿戴,adventureEquipment);
    if(unknown&&oldAc!==newAc)throw new Error('现有护甲等级的来源不明，请先由 DM 确认旧防护与装备。');
    const persisted=before.护甲等级;
    const bounded=Number.isFinite(newAc)&&Number.isFinite(oldAc)&&Number.isFinite(persisted)
      ?Math.min(35,Math.max(1,persisted+newAc-oldAc)):persisted;
    next[owner]=gearReconcileVitals(before,{...after,...(bounded!==undefined?{护甲等级:bounded}:{}),护甲待确认:unknown},owner==='主角'?'生命状态':'状态');
  }
  return next;
}
function gearUi130Dialog(owner='主角') {
  const el=getLevel('hud-equipment');if(!el)return;
  if(!el.open){
    const opener=document.activeElement;
    el.addEventListener('close',()=>{gearUi130State.open=false;if(opener?.isConnected)opener.focus({preventScroll:true});},{once:true});
  }
  Object.assign(gearUi130State,{owner,slot:'',item:'',anon:'',selectedWorn:false,open:true,note:''});
  gearUi130RenderPanel(levelState());
  if(!el.open)el.showModal();
  el.scrollIntoView({block:'nearest'});
}
function gearUi130RenderPanel(state){
  const pack=getLevel('player-pack');if(!pack||!gearUi130State.open||!state?.主角)return;
  const occupied=gearUi130Reserved(state),roster=gearUi130Current(state,occupied),box=gearUi130Node('div','bg3g13');
  const swipe=hudSwipeId(), durable={swipe};
  const writable=()=>canWriteLevel()&&!hudNativeGenerating(hudGenerating)&&hudSwipeId()===swipe&&!levelState()?.当前遭遇?.战斗中;
  const preview=action=>gearUi130Transaction(roster,action,occupied);
  const draft=savedOpeningPortraitDraft(), chapter=state.世界与场景?.章节;
  const facts=state.任务与剧情标记?.关键抉择;
  function label(id){return id==='主角'?(roster[id]?.姓名||id):id;}
  function apply(live,action) {
    if(!writable()||live.当前遭遇?.战斗中)throw new Error('请在当前分支的最新楼层、脱战后整理装备。');
    const focusing=action.op==='attune'||action.op==='unattune';
    if(focusing){
      if(!activePartyActor(live,action.owner))throw new Error('请先让该角色加入随行队伍。');
      const now=gearUi130Current(live)[action.owner];
      bg3GearFocus(now,action.instanceId,action.op==='unattune');
      live=restAtCamp(live,false);
    }
    const originals=gearUi130Actors(live), reserved=gearUi130Reserved(live), next=gearUi130Transaction(gearUi130Current(live,reserved),action,reserved);
    let updated=live;
    for(const id of new Set([action.owner,action.toOwner].filter(Boolean))){
      if(!gearUi130Own(originals,id)||!gearUi130Own(next,id))throw new Error('这位队友已不在当前队伍。');
      updated=replacePartyActor(updated,id,next[id]);
    }
    return updated;
  }
  const opts={
    roster:()=>roster,label,writable,preview,shamanState:()=>state,trainingPanel:gearUi130TrainingPanel,trainingProfile:(actor,id)=>equipmentTraining(actor,id==='主角'?undefined:id),itemTraining:gearUi130ItemTraining,
    canFocus:id=>Boolean(activePartyActor(state,id)&&state.世界与场景?.短休剩余>0),
    resolve:row=>gear13Core.resolveItem(row,adventureEquipment),
    slots:row=>gear13Core.allowedSlots(row,adventureEquipment),
    stats:actor=>{const v=effectiveGearStats(actor,adventureEquipment);return {...v,ac:actor.护甲等级??v.ac,passive:gearPassiveText(actor),training:gearTrainingText(actor)};},
    portrait:(id,actor)=>{
      const src=id==='主角'
        ? ((actor.姓名===draft?.name?.trim()&&cleanPortrait(draft.portraitDataUrl))||originPortrait(actor.出身类型,actor.原作起源ID,actor,chapter,facts))
        : hudCompanionPortrait(id,actor,draft,chapter,facts);
      return src?hudPhoto(src):null;
    },
    occupied:(actor,slot)=>{
      const main=actor.穿戴?.[slot==='近战副手'?'近战主手':'远程主手'];
      if(!main)return false;
      const d=gear13Core.resolveItem(main,adventureEquipment);
      return d?.twoHanded===true||/双手|two.hand/i.test(gearUi130Text([main.装备类型,main.持握方式,d?.grip,d?.type,d?.持握方式,d?.tags]));
    },
    gold:(actor)=>actor.金币??actor.资源?.金币??state.金币,
    load:(actor)=>{
      const rows=[...(actor.关键物品??[]),...Object.values(actor.穿戴??{}).filter(Boolean)];
      const weights=rows.map(r=>{const d=gear13Core.resolveItem(r,adventureEquipment);const w=Number(d?.weight??d?.重量??r.重量);return Number.isFinite(w)?w*(r.数量??1):null});
      const weight=weights.reduce((a,b)=>a+(b??0),0);const hasUnknown=weights.some(x=>x===null);
      const limit=actor.负重?.上限??actor.负重上限;
      return (!weights.length?'0':weights.every(x=>x===null)?'未登记':Math.round(weight*100)/100+(hasUnknown?'（部分未登记）':''))+(limit!=null?' / '+limit:'');
    },

    migrations:id=>{const raw=gearUi130Own(gearUi130Actors(state),id);return raw?gear13Core.migrationIssues(raw,{owner:id,catalog:adventureEquipment}):[]},
    wornControls:(actor,id,slot,row)=>{
      const rites=bg3Rc1BloodOptions(actor);
      if(row?.实例ID&&rites.length&&gearAttack(actor,slot,id)&&!bg3Rc1BloodEffect(actor,row).length){
       const box=levelNode('div'), select=levelNode('select');
       select.setAttribute('aria-label','选择猩红仪式');
       for(const [name] of rites){const o=levelNode('option',name);o.value=name;select.append(o);}
       box.append(select,gearCommitButton(id,'确认猩红仪式 · 扣1d'+bg3Rc1BloodDie(actor.职业等级.血猎手.等级)+'生命',live=>{
        const owner=activePartyActor(live,id),current=gear13Row(owner,slot);
        if(!owner||current?.实例ID!==row.实例ID||!gearAttack(owner,slot,id))throw Error('武器已更换或不在使用组。');
        const mark=bg3Rc1BloodCommit(owner,current,select.value,rollDie,live);
        return {state:replacePartyActor(live,id,withCombatHealth(mark.actor,id==='主角'?'生命状态':'状态')),note:owner.姓名+'以附赠动作激活'+select.value+'，失去'+mark.paid+'生命；仅本人使用此武器获益，休息后失效。'};
       },durable));
       return box;
      }

      const power=bg3GearAttuned(actor,row)?wornPowerButton(actor,id,slot,row,durable):null;
      if(power)return power;
      if(gear13Core.resolveItem(row,adventureEquipment)?.slot==='武器')return prepareGearAction(actor,id,row,inventoryEquipment(adventureEquipment,row),slot);
      return null;
    },
    bagControls:(actor,id,row)=>{
      const goods=carriedItem(carriedGoods,row.名称,adventureGear);
      return goods?supplyControls(actor,id,row,goods,Boolean(state.当前遭遇?.战斗中),durable):null;
    },
    classifySlots:(r)=>!r.任务物品&&!r.装备部位&&!r.装备类型&&!carriedItem(carriedGoods,r.名称,adventureGear)&&r.剩余次数===undefined?Object.keys(gearUi130Slots).filter(s=>!/(副手|戒指2|饰品2)/.test(s)):[],


    power:(actor,id,x)=>{
      const canUse=()=>canWriteLevel()&&!hudNativeGenerating(hudGenerating)&&hudSwipeId()===swipe;
      const b=levelAction('使用 '+x.name,async()=>{
        if(gearUi130State.busy||!canUse()){
          gearUi130State.note=gearUi130State.busy?'上一项装备操作正在保存。':'请在当前分支的最新楼层、生成结束后操作。';
          if(gearUi130State.open)gearUi130RenderPanel(levelState());
          return;
        }
        gearUi130State.busy=true;
        gearUi130State.note='正在保存装备技能…';
        actionStatus(gearUi130State.note);
        if(gearUi130State.open)gearUi130RenderPanel(levelState());
        let message='';
        try{
          const ok=await adventureAction(live=>{
            if(!canUse())throw new Error('请在当前分支的最新楼层、生成结束后操作。');
            const source=gearUi130Current(live)[id];
            if(!source)throw new Error('这位队友已不在当前队伍。');
            const labelx=x.description?' · '+x.description:'';
            message=label(id)+'使用装备技能「'+x.name+'」'+labelx+'；按已登记的次数继续，非自动效果仍由 DM 裁定。';
            return replacePartyActor(live,id,gear13SpendAction(source,x.instance,x.id,id==='主角'?'生命状态':'状态'));
          },pendingCampNote,()=>message,undefined,durable);
          const detail=getLevel('adventure-feedback')?.textContent??'';
          gearUi130State.note=ok?'装备技能已保存。'+(detail==='已保存。'?'':detail):detail||'未能保存装备技能。';
        }catch(err){
          gearUi130State.note=err?.message||'未能保存装备技能。';
        }finally{
          gearUi130State.busy=false;
          if(gearUi130State.open)gearUi130RenderPanel(levelState());
        }
      });
      b.disabled=gearUi130State.busy||!canUse()||(x.remaining??0)<1;
      return b;
    },

    commit:async action=>{
      const ok=await adventureAction(live=>apply(live,action),pendingCampNote,label(action.owner)+(action.op==="attune"||action.op==="unattune"?"专注于一件物品，完成短休并"+(action.op==="attune"?"完成":"解除")+"同调。":"整理了队伍装备，按楼层记录继续。"),undefined,durable);
      return {ok,note:getLevel('adventure-feedback')?.textContent};
    },
    refresh:()=>{if(gearUi130State.open)gearUi130RenderPanel(levelState());},
  };
  pack.replaceChildren(box);gearUi130Mount(box,opts);
}

function equipmentPanel(actor,id) {
  const gear = adventureEquipment;
  const view = equipmentView(actor,gear);
  const box = levelNode('div');
  box.className = 'equipment-panel';
  const writable = canWriteLevel();
  const equip = async (slot,item) => {
    const ok = await adventureAction(live => {
      const member = activePartyActor(live,id);
      if (!member) throw new Error('这位同伴已经离队。');
      if (live.当前遭遇?.战斗中) throw new Error('战斗中请向 DM 提出换装，脱战后可以在这里整理。');
      return replacePartyActor(live,id,changeEquipment(member,gear,slot,item));
    },pendingCampNote,(id === '主角' ? actor.姓名 : id) + (item ? '穿戴了'+item.名称 : '卸下了'+view.穿戴[slot]?.名称) + '，按楼层记录继续。');
    if (id === '主角') set('equipment-detail',ok && getLevel('adventure-feedback').textContent === '已保存。' ?
      (item ? '已穿戴'+item.名称 : '已卸下'+view.穿戴[slot]?.名称) : getLevel('adventure-feedback').textContent);
  };
  const fighting = levelState()?.当前遭遇?.战斗中;
  if (fighting || view.护甲待确认) box.append(levelNode('p',fighting ? '脱战后可整理穿戴。' : '原护甲等级来源待 DM 确认。'));
  const projected = {...actor,穿戴:view.穿戴};
  const penalty = gearTrainingText(projected);
  if (penalty) box.append(levelNode('p',penalty));
  const totals=gearPassiveText(projected);
  if (totals) box.append(levelNode('p','当前加成 · '+totals));
  const worn = levelNode('div');
  worn.className = 'equipment-slots';
  for (const [index,slot] of equipmentSlots.entries()) {
    const row = levelNode('div');
    row.append(levelNode('span',index < 4 ? slot : '饰品 '+(index-3)));
    const item = view.穿戴[slot];
    row.append(levelNode('strong',item?.名称 || (slot === '副手' && offhandOccupied(view.穿戴,gear) ? '双手占用' : '空')));
    if (item) {
      const button = levelAction('卸下',() => equip(slot));
      button.setAttribute('aria-label','卸下'+item.名称);
      button.disabled = !writable || fighting;
      row.append(button);
      const entry = inventoryEquipment(gear,item);
      const detail = levelNode('div');
      detail.className = 'gear-rule';
      detail.append(levelNode('p',entry ? playerItemBenefit(entry,view.穿戴) : item.备注));
      const attack=gearAttack(projected,slot,id);
      if (attack) detail.append(levelNode('strong',attack.summary));
      const power=wornPowerButton(actor,id,slot,item);
      if (power) detail.append(power);
      else if (!entry || entry.narrativeGear || entry.slot === '武器') detail.append(prepareGearAction(actor,id,item,entry,slot));
      row.append(detail);
    }
    worn.append(row);
  }
  const list = levelNode('ul');
  list.className = 'equipment-bag';
  for (const row of view.关键物品) {
    const item = inventoryEquipment(gear,row);
    const entry = levelNode('li');
    const text = levelNode('div');
    text.append(levelNode('strong',row.名称+' ×'+row.数量));
    const goods = carriedItem(carriedGoods,row.名称,adventureGear);
    if (item || goods) text.append(levelNode('p',item ? '未穿戴 · '+playerItemBenefit(item) : playerItemBenefit(goods)));
    if (!item && !goods) text.append(levelNode('p','未登记装备类型 · 可填入行动交 DM 裁定'));
    const uses=stockRule(row.名称)?.uses;
    if (uses) text.append(levelNode('strong','当前组剩余 '+(row.剩余次数 ?? uses)+' / '+uses+' 次'));
    if (row.备注 && row.备注!==(item || goods)?.summary) text.append(levelNode('p',row.备注));
    entry.append(text);
    if (item) {
      const controls = levelNode('div');
      controls.className = 'hud-actions';
      const slots = equipmentAllowedSlots(item);
      for (const slot of slots) {
        const label = equipmentSlots.indexOf(slot) < 4 ? slot : '饰品 '+(equipmentSlots.indexOf(slot)-3);
        const button = levelAction(view.穿戴[slot] ? '换到'+label : '装到'+label,() => equip(slot,row));
        button.disabled = !writable || fighting || (slot === '副手' && offhandOccupied(view.穿戴,gear));
        controls.append(button);
      }
      entry.append(controls);
    } else {
      entry.append(supplyControls(actor,id,row,goods,fighting));
      if (!goods && !row.装备类型 && row.剩余次数 === undefined)
        entry.append(gearTypeRepair(actor,id,row,gear,writable,fighting));
    }
    list.append(entry);
  }
  box.append(worn,levelNode('h4','背包'),list.children.length ? list : levelNode('p','背包是空的。'));
  return box;
}

function companionGear(actor,name) {
  const details = levelNode('details');
  details.className = 'hud-dossier party-gear';
  details.open = openPartyGear.has(name);
  details.append(levelNode('summary','穿戴与背包'),levelAction('打开装备管理',()=>gearUi130Dialog(name)));
  details.addEventListener('toggle',() => {
    if (details.open) openPartyGear.add(name);
    else openPartyGear.delete(name);
  });
  return details;
}

function renderTadpoles(state) {
  const box = adventure('hud-tadpole');
  if (!state.主角.灵吸怪蝌蚪) return;
  const info = tadpoleProgress(state);
  const available = Object.keys(info.样本).length;
  box.replaceChildren(levelNode('p',info.态度倾向+' · 样本 '+available+' · 已消耗 '+info.已消耗+' · 可用 '+info.可用),
    levelNode('p','累计吸收 '+info.已吸收数));
  if (!info.梦访指引) {
    box.append(levelNode('p','等剧情中的访客说明寄生虫用法。'));
    return;
  }
  const draft = levelNode('textarea');
  draft.hidden = true;
  draft.readOnly = true;
  draft.setAttribute('aria-label','可复制的异能行动');
  for (const [id,power] of Object.entries(tadpolePowers)) {
    const row = levelNode('article');
    row.className = 'tadpole-power';
    row.append(levelNode('h4',power.name));
    const unlocked = info.异能[id];
    row.append(levelNode('p',id === 'favourable' ? '在行动里说清具体目标。对该目标实际进行的首次属性或技能检定会加熟练加值。' : '冲向前方并尝试推开沿途单位，由 DM 裁定；短休恢复。'));
    if (!unlocked) {
      const reason = tadpoleUnlockReason(state,id);
      const unlock = levelAction('吸收 1 枚样本解锁',() => {
        void adventureAction(live => unlockTadpole(live,id),pendingCampNote,'主角消耗一枚样本，解锁'+power.name+'，数值已入账。');
      });
      unlock.disabled = Boolean(reason) || !canWriteLevel();
      row.append(unlock);
      if (reason) row.append(levelNode('p',reason));
    } else if (id !== 'favourable') {
      const use = levelAction('填入强制隧道行动',() => fillAct1Action('【蝌蚪异能：强制隧道】我想冲向前方，用力场推开沿途的目标。',draft));
      use.disabled = unlocked.休后已用 || info.态度倾向 === '抗拒' || !canWriteLevel(false);
      if (unlocked.休后已用) row.append(levelNode('p','已使用，短休后恢复。'));
      row.append(use);
    }
    box.append(row);
  }
  box.append(draft);
}

function mapMarker(id,map,routes) {
  const route = routes.find(item => item.to === id);
  if (id === map.current) return ['here','当前位置'];
  if (route?.availability === '封锁') return ['closed','封锁'];
  if (route?.ready) return ['open','可前往'];
  return ['known',map.地点[id].状态];
}

function drawMapSheet(sheetId, ids, map, routes, pick) {
  const sheet = mapTerrain.sheets[sheetId];
  const [imageWidth,imageHeight] = sheet.size;
  const points = ids.map(id => mapTerrain.places[id].slice(1));
  const edgeX = Math.min(0.52, sheet.radius * 1.32);
  const edgeY = Math.min(0.52, edgeX * imageWidth / imageHeight);
  const bounds = axis => {
    const values = points.map(point => point[axis]);
    const padding = axis === 0 ? edgeX : edgeY;
    return [Math.max(0,Math.min(...values)-padding),Math.min(1,Math.max(...values)+padding)];
  };
  const [left,right] = bounds(0);
  const [top,bottom] = bounds(1);
  const width = right-left;
  const height = bottom-top;
  const position = ([x,y]) => [(x-left)*100/width,(y-top)*100/height];

  const group = levelNode('figure');
  group.className = 'map-sheet';
  const avatar = host?.characters?.[host.characterId]?.avatar;
  const viewKey = avatar && hudChatId ? 'bg3-map-view:'+JSON.stringify([avatar,hudChatId,sheetId]) : '';
  let savedView;
  if (viewKey && !mapViews.has(sheetId)) {
    try { savedView = JSON.parse(localStorage.getItem(viewKey)); } catch {}
  }
  const view = mapViews.get(sheetId) ?? {
    zoom:[1,1.5,2,2.5,3].includes(savedView?.zoom) ? savedView.zoom : 1,
    x:Number.isFinite(savedView?.x) ? savedView.x : 0,
    y:Number.isFinite(savedView?.y) ? savedView.y : 0,
  };
  mapViews.set(sheetId,view);
  const saveView = () => {
    if (!viewKey) return;
    try { localStorage.setItem(viewKey,JSON.stringify(view)); } catch {}
  };
  const viewport = levelNode('div');
  viewport.className = 'map-viewport';
  viewport.tabIndex = 0;
  viewport.setAttribute('aria-label','地图画布，可滚动或拖动平移');
  const chart = levelNode('div');
  chart.className = 'map-chart';
  const ratio = imageWidth*width / (imageHeight*height);
  chart.style.aspectRatio = ratio;
  chart.style.setProperty('--chart-width',420*ratio+'px');
  const visited = ids.filter(id => map.地点[id].状态 === '到访');
  if (visited.length && !sheet.schematic) {
    const ground = levelNode('div');
    ground.className = 'map-ground';
    const terrain = levelNode('img');
    terrain.alt = '';
    terrain.decoding = 'async';
    terrain.referrerPolicy = 'no-referrer';
    if (!mapTerrainImages[sheetId].startsWith('data:')) {
      const status = levelNode('span','正在加载地形图…');
      status.setAttribute('role','status');
      viewport.append(status);
      terrain.addEventListener('load',() => status.remove(),{once:true});
      terrain.addEventListener('error',() => {
        ground.remove();
        status.textContent = '地形图加载失败，你仍可使用已知地点列表。';
      },{once:true});
    }
    terrain.src = mapTerrainImages[sheetId];
    terrain.style.width = 100/width + '%';
    terrain.style.height = 100/height + '%';
    terrain.style.left = -left*100/width + '%';
    terrain.style.top = -top*100/height + '%';
    const revealX = sheet.radius * 100 / width;
    const revealY = sheet.radius * imageWidth * 100 / (imageHeight * height);
    ground.style.maskImage = visited.map(id => {
      const [x,y] = position(mapTerrain.places[id].slice(1));
      return 'radial-gradient(ellipse '+revealX+'% '+revealY+'% at '+x+'% '+y+'%,black 61%,transparent 100%)';
    }).join(',');
    ground.append(terrain);
    chart.append(ground);
  }
  const drawn = new Set();
  for (const [route,status] of Object.entries(map.路线)) {
    const [from,to] = route.split('___');
    if (status !== '可通行' || !ids.includes(from) || !ids.includes(to) || drawn.has(`${to}___${from}`)) continue;
    drawn.add(route);
    const [x1,y1] = position(mapTerrain.places[from].slice(1));
    const [x2,y2] = position(mapTerrain.places[to].slice(1));
    const line = levelNode('span');
    line.className = 'map-confirmed-route';
    line.setAttribute('aria-hidden','true');
    line.style.left = x1+'%';
    line.style.top = y1+'%';
    line.style.width = Math.hypot(x2-x1,(y2-y1)/ratio)+'%';
    line.style.rotate = Math.atan2((y2-y1)/ratio,x2-x1)+'rad';
    chart.append(line);
  }
  for (const id of ids) {
    const [x,y] = position(mapTerrain.places[id].slice(1));
    const [mark,label] = mapMarker(id,map,routes);
    const pin = levelAction('',() => pick(id,true,routes.find(item => item.to === id && item.ready)));
    pin.className = 'map-pin';
    pin.dataset.pin = id;
    pin.dataset.mark = mark;
    pin.setAttribute('aria-label',map.地点[id].名称+' · '+label);
    pin.setAttribute('aria-pressed',String(selectedMapPlace === id));
    pin.style.left = x + '%';
    pin.style.top = y + '%';
    pin.append(levelNode('span',map.地点[id].名称));
    chart.append(pin);
  }
  const caption = levelNode('figcaption');
  if (sheet.schematic) caption.textContent='第三幕交通示意 · 仅显示已知地点与已确认路线';
  else if (visited.length) {
    const credit = levelNode('a',sheet.credit+' ↗');
    credit.href = sheet.source;
    credit.target = '_blank';
    credit.rel = 'noopener noreferrer';
    caption.append(credit,levelNode('span','仅绘已到访地点周边'));
  } else {
    caption.textContent = '仅听闻此处，周边地形尚未探明。';
  }
  const controls = levelNode('div');
  controls.className = 'hud-actions map-zoom';
  const scale = levelNode('output');
  const zoomOut = levelAction('缩小',() => { resize(view.zoom-0.5); saveView(); });
  const zoomIn = levelAction('放大',() => { resize(view.zoom+0.5); saveView(); });
  const reset = levelAction('复位',() => { view.x = 0; view.y = 0; resize(1,false); saveView(); });
  const locate = levelAction('定位',() => {
    const pin = chart.querySelector('[data-mark=here]');
    if (!pin) return pick(map.current);
    viewport.scrollBy(pin.getBoundingClientRect().left-viewport.getBoundingClientRect().left-viewport.clientWidth/2,
      pin.getBoundingClientRect().top-viewport.getBoundingClientRect().top-viewport.clientHeight/2);
    pin.focus({preventScroll:true});
  });
  locate.disabled = !map.current;
  function paintZoom() {
    chart.style.setProperty('--map-zoom',view.zoom);
    scale.value = `${Math.round(view.zoom*100)}%`;
    zoomOut.disabled = view.zoom <= 1;
    zoomIn.disabled = view.zoom >= 3;
  }
  function resize(zoom,center = true) {
    const factor = zoom/view.zoom;
    if (center) {
      view.x = Math.max(0,(viewport.scrollLeft+viewport.clientWidth/2)*factor-viewport.clientWidth/2);
      view.y = Math.max(0,(viewport.scrollTop+viewport.clientHeight/2)*factor-viewport.clientHeight/2);
    }
    view.zoom = zoom;
    paintZoom();
    viewport.scrollTo(view.x,view.y);
  }
  viewport.addEventListener('scroll',() => { view.x = viewport.scrollLeft; view.y = viewport.scrollTop; });
  viewport.addEventListener('scrollend',saveView);
  let grip;
  viewport.addEventListener('pointerdown',event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('button')) return;
    grip = { x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop };
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove',event => {
    if (!grip) return;
    viewport.scrollTo(grip.left+grip.x-event.clientX,grip.top+grip.y-event.clientY);
  });
  for (const event of ['pointerup','lostpointercapture']) viewport.addEventListener(event,() => {
    if (grip) saveView();
    grip = undefined;
  });
  controls.append(zoomOut,scale,zoomIn,reset,locate);
  viewport.append(chart);
  group.append(controls,viewport,caption);
  paintZoom();
  requestAnimationFrame(() => viewport.scrollTo(view.x,view.y));
  return group;
}

let selectedMapStageCurrent;
function renderAct1Map(state) {
  const box = adventure('act1-map');
  const map = campaignMap(state);
  const scene = state.世界与场景;
  const ids = Object.keys(act1MapPlaces).filter(id => map.地点[id] && act1MapLayers[act1MapPlaces[id].layer].act === scene.章节);
  const heading = levelNode('header');
  heading.className = 'map-title';
  heading.append(levelNode('h3',scene.章节==='第三幕'?'博德之门舆图':'剑湾舆图'),levelNode('p',scene.章节+' · '+displayMapLocation(scene.当前地点)));
  box.replaceChildren(heading);
  if (!ids.length) {
    box.append(levelNode('p',['序章','第一幕'].includes(scene.章节) ? '此处尚未接入已知路线。' : '此处尚未登记已知路线。'));
    return;
  }
  const endgameMapLocked = scene.章节==='第三幕' && state.任务与剧情标记?.关键抉择?.["第三幕·终局：不可逆启程"]==='已确认';
  if (endgameMapLocked && selectedMapStageCurrent !== map.current) selectedMapPlace = map.current;
  selectedMapStageCurrent = endgameMapLocked ? map.current : undefined;
  if (!ids.includes(selectedMapPlace)) selectedMapPlace = map.current ?? ids[0];
  const routes = mapTravelChoices(state);
  const select = (id,pin = false,route) => {
    selectedMapPlace = id;
    renderAct1Map(state);
    box.querySelector('['+(pin ? 'data-pin' : 'data-place')+'="'+id+'"]')?.focus({preventScroll:true});
    if (route && canWriteLevel(false)) box.querySelector('[data-fill-route]')?.click();
  };
  const atlas = levelNode('div');
  atlas.className = 'map-atlas';
  const sheet = mapTerrain.places[selectedMapPlace]?.[0];
  if (sheet) atlas.append(drawMapSheet(sheet,ids.filter(id => mapTerrain.places[id]?.[0] === sheet),map,routes,select));
  const places = levelNode('section');
  places.className = 'map-places';
  places.append(levelNode('h4','已知地点'));
  for (const layer of [...new Set(ids.map(id => act1MapPlaces[id].layer))]) {
    const list = levelNode('div');
    list.className = 'map-places-list';
    list.append(levelNode('p',act1MapLayers[layer].shortTitle));
    for (const id of ids.filter(id => act1MapPlaces[id].layer === layer)) {
      const [mark,label] = mapMarker(id,map,routes);
      const button = levelAction('',() => select(id));
      button.dataset.place = id;
      button.dataset.mark = mark;
      button.setAttribute('aria-pressed',String(selectedMapPlace === id));
      button.append(levelNode('strong',map.地点[id].名称),levelNode('small',label));
      list.append(button);
    }
    places.append(list);
  }
  const current = selectedMapPlace === map.current;
  const route = routes.find(item => item.to === selectedMapPlace);
  const name = map.地点[selectedMapPlace].名称;
  const details = levelNode('section');
  details.className = 'map-detail';
  details.append(levelNode('h4',name));
  let label = current ? '你正身处此处。' : route?.availability === '封锁'
    ? '这条路目前封锁。' : route?.ready ? '从当前位置可前往。' : '没有已确认的直达路线。';
  if (state.当前遭遇?.战斗中 && !current) label = '队伍还在交战，脱离遭遇后才能按地图上路。';
  if (endgameMapLocked && !current) label = '已进入终局，旧地点可查看，不能从地图上路。';
  details.append(levelNode('p',label));
  const task = Object.entries(state.任务与剧情标记?.活跃任务 ?? {}).find(([title,item]) =>
    item.状态 === '进行中' && (title.includes(name) || item.当前节点.includes(name)));
  if (task) details.append(levelNode('p','相关任务 · '+task[0]));
  if (route?.ready) {
    const draft = levelNode('textarea');
    draft.readOnly = true;
    draft.hidden = true;
    draft.setAttribute('aria-label','可复制的上路意图');
    const go = levelAction('填入出发行动',() => fillAct1Action('【上路：'+route.id+'】队伍打算沿已知路线前往'+name+'，途中若有阻碍就先停下来。',draft));
    go.dataset.fillRoute = '';
    go.disabled = !canWriteLevel(false);
    details.append(levelNode('p',route.crossLayer ? '跨层路线 · '+route.travelTime : route.travelTime),go,draft);
  }
  places.append(details);
  atlas.append(places);
  box.append(atlas);
}

function canWriteCorrection() {
  const row = host?.chat?.[messageId];
  return row && !row.is_user && !row.is_system && !hudGenerating && canWriteLevel(false);
}

function openHudCorrection() {
  if (!canWriteCorrection()) return;
  const state = levelState();
  const row = host.chat[messageId];
  const swipe = hudSwipeId();
  const dialog = getLevel('hud-correct');
  const body = getLevel('hud-correct-body');
  const form = levelNode('form');
  const fields = levelNode('div');
  fields.className = 'hud-correct-fields';
  const heading = levelNode('h3','纠正本轮');
  const feedback = levelNode('p');
  feedback.setAttribute('role','status');
  const values = [];
  const close = levelAction('关闭',() => dialog.close());
  const preview = levelAction('核对并保存',() => {
    try {
      const changes = values.flatMap(read => read());
      if (!changes.length) { feedback.textContent = '还没有改动任何数值，无需保存。'; return; }
      const list = levelNode('ul');
      for (const edit of changes) list.append(levelNode('li',`${edit.label} · ${edit.before} → ${edit.after}`));
      const confirm = levelAction('确认写回本轮',async () => {
        confirm.disabled = true;
        try {
          await saveHudChange(live => {
            if (!canWriteCorrection() || host.chat[messageId] !== row || hudSwipeId() !== swipe) throw new Error('回复分支已经切换，请重新打开更正。');
            return applyHudCorrection(live,changes);
          },undefined,undefined,undefined,() => ({ bg3_manual_correction:{ swipe,edits:changes.map(({label,before,after})=>({label,before,after})) } }));
          dialog.close();
          set('hud-correct-status','已保存本轮修正。下一轮将沿用修正后的数值。');
        } catch (error) {
          feedback.textContent = error.message;
          confirm.disabled = false;
        }
      });
      feedback.textContent = '';
      heading.textContent = '确认保存本轮纠正';
      body.replaceChildren(heading,list,feedback,levelAction('返回再看看',paint),confirm,close);
    } catch (error) { feedback.textContent = error.message; }
  });
  const paint = () => {
    heading.textContent = '纠正本轮';
    body.replaceChildren(heading,form,feedback,preview,close);
  };
  const addNumber = (label,path,value,max,container = fields) => {
    if (!Number.isInteger(value) || !Number.isInteger(max)) return;
    const input = levelNode('input');
    input.type = 'number';
    input.min = 0;
    input.max = max;
    input.step = 1;
    input.value = value;
    container.append(levelField(label,input));
    values.push(() => {
      if (input.value === String(value)) return [];
      if (!Number.isInteger(input.valueAsNumber)) throw new Error(`${label}需填写 0 到 ${max} 的整数。`);
      const after = Math.min(max,Math.max(0,input.valueAsNumber));
      input.value = after;
      return after !== value ? [{ label,path,before:value,after }] : [];
    });
  };
  form.addEventListener('submit',event => event.preventDefault());
  const party = [['主角',state.主角],...Object.entries(state.同伴档案 ?? {}).filter(([,member]) => member.位置 === '在队')];
  for (const [id,actor] of party) {
    const path = id === '主角' ? [id] : ['同伴档案',id];
    const section = levelNode('details');
    section.open = id === '主角';
    section.append(levelNode('summary',id === '主角' ? actor.姓名 : id));
    fields.append(section);
    addNumber(id+'当前生命',[...path,'生命值','当前'],actor.生命值?.当前,actor.生命值?.最大,section);
    addNumber(id+'临时生命',[...path,'生命值','临时'],actor.生命值?.临时,Math.max(99,actor.生命值?.临时 ?? 0),section);
    for (const [name,pool] of Object.entries(actor.法术位 ?? {}))
      addNumber(id+' · '+name+'剩余',[...path,'法术位',name,'剩余'],pool.剩余,pool.上限,section);
    for (const [name,pool] of Object.entries(actor.职业资源 ?? {}).filter(([name,pool]) => pool.恢复 === '短休' || name==='灵能能量骰' && Object.keys(actor.职业等级??{}).some(k=>['灵能师','灵能使'].includes(k))))
      addNumber(id+' · '+name+'剩余',[...path,'职业资源',name,'剩余'],pool.剩余,pool.上限,section);
    const existing = actor.状况 ?? [];
    const expired = new Set();
    for (const [index,effect] of existing.entries()) section.append(levelCheck('移除已过期状态 · '+effect.名称,false,checked => {
      if (checked) expired.add(index);
      else expired.delete(index);
    }));
    values.push(() => expired.size ? [{ label:id+'过期状态',path:[...path,'状况'],before:existing.map(effect => effect.名称).join('、'),
      after:existing.filter((_,index) => !expired.has(index)).map(effect => effect.名称).join('、') || '无',
      expected:existing,value:existing.filter((_,index) => !expired.has(index)) }] : []);
    let focusCleared = false;
    if (actor.专注) section.append(levelCheck('清除已中断专注 · '+actor.专注.名称,false,checked => { focusCleared = checked; }));
    values.push(() => focusCleared ? [{label:id+'专注',path:[...path,'专注'],before:actor.专注.名称,after:'无',expected:actor.专注,value:null}] : []);
  }
  addNumber('短休剩余',['世界与场景','短休剩余'],state.世界与场景.短休剩余,2);
  const scene = state.世界与场景;
  const timeFields = levelNode('details');
  timeFields.append(levelNode('summary','日期与时间'));
  fields.append(timeFields);
  const dayInput = levelNode('input');
  dayInput.type = 'number';
  dayInput.min = 1;
  dayInput.step = 1;
  dayInput.value = scene.经过天数;
  timeFields.append(levelField('经过天数',dayInput));
  values.push(() => {
    const after = dayInput.valueAsNumber;
    if (!Number.isSafeInteger(after) || after < 1) throw new Error('经过天数需填写大于 0 的整数。');
    return after === scene.经过天数 ? [] : [{label:'经过天数',path:['世界与场景','经过天数'],before:scene.经过天数,after}];
  });
  const currentClock = scene.具体时间;
  const draftClock = {日期:'',钟点:'',原文:'',...currentClock};
  for (const [key,label] of [['日期','日期'],['钟点','钟点（24 小时制，如 07:30）'],['原文','时间原文（如 晨曦四刻）']]) {
    timeFields.append(levelInput(label,draftClock[key],value => { draftClock[key]=value.trim(); }));
  }
  values.push(() => {
    if (draftClock.钟点 && !sceneClockPattern.test(draftClock.钟点)) throw new Error('钟点请填写 00:00 到 23:59，未知时留空。');
    const newDay = dayInput.valueAsNumber;
    const dayClock = newDay === scene.经过天数 ? currentClock : shiftSceneClock(currentClock,newDay-scene.经过天数);
    const value = Object.fromEntries(Object.entries(draftClock).map(([key,field]) =>
      [key,field !== (currentClock?.[key] ?? '') ? field : (dayClock?.[key] ?? '')]));
    if (Object.keys(value).every(key => value[key] === (currentClock?.[key] ?? ''))) return [];
    const clockLabel = clock => [clock?.日期,clock?.钟点,clock?.原文].filter(Boolean).join(' · ') || '未记录';
    return [{label:'具体时间',path:['世界与场景','具体时间'],before:clockLabel(currentClock),after:clockLabel(value),
      expected:currentClock,value}];
  });
  const tasks = Object.entries(state.任务与剧情标记?.活跃任务 ?? {});
  if (tasks.length) {
    let taskKey = '';
    let node = '';
    let status = '';
    const taskFields = levelNode('div');
    fields.append(levelDropdown('需要更正的任务',[['','请选择'],...tasks.map(([key]) => [key,key])],'',key => {
      taskKey = key;
      const task = state.任务与剧情标记.活跃任务[key];
      node = task?.当前节点 ?? '';
      status = task?.状态 ?? '';
      taskFields.replaceChildren(...(task ? [levelInput('已确认节点',node,value => { node = value; }),
        levelDropdown('已确认进度',['进行中','已完成','失败'].map(value=>[value,value]),status,value => { status = value; })] : []));
    }),taskFields);
    values.push(() => {
      if (!taskKey) return [];
      const task = state.任务与剧情标记.活跃任务[taskKey];
      return [['当前节点',node.trim()],['状态',status]].flatMap(([key,after]) => after !== task[key] ? [{
        label:taskKey+' · '+key,path:['任务与剧情标记','活跃任务',taskKey,key],before:task[key],after,
      }] : []);
    });
  }
  form.append(levelNode('p','只修改当前回复分支的记录。确认前可预览每一项。'),fields);
  paint();
  dialog.showModal();
}

function applyHudCorrection(state,changes) {
  const next = structuredClone(state);
  for (const edit of changes) {
    const owner = edit.path.slice(0,-1).reduce((node,key) => node?.[key],next);
    const key = edit.path.at(-1);
    const expected = Object.hasOwn(edit,'expected') ? edit.expected : edit.before;
    if (!owner || JSON.stringify(owner[key]) !== JSON.stringify(expected))
      throw new Error(`${edit.label}已有变化，请重新打开预览。`);
    owner[key] = Object.hasOwn(edit,'value') ? edit.value : edit.after;
    if (key === '具体时间' && edit.value.钟点 && owner.时间段 !== '营地长休') owner.时间段 = periodFromClock(edit.value.钟点);
    if (edit.path.at(-2) === '生命值') {
      if (owner.当前 > owner.最大) throw new Error('当前生命超过上限，请重新打开更正。');
      const member = edit.path[0] === '主角' ? next.主角 : next.同伴档案[edit.path[1]];
      member[edit.path[0] === '主角' ? '生命状态' : '状态'] = combatHealthStatus(owner);
    }
    if (key === '剩余' && owner.剩余 > owner.上限) throw new Error('当前资源超过上限，请重新打开更正。');
  }
  return next;
}

// One controller, one existing Tavern Helper frame. A popover takes the frame
// out of #chat's filtered/clipped stacking context without moving it in the DOM.
// Older engines simply reveal the same inline HUD and scroll it into view.
const dockKey = Symbol.for('bg3-tabletop-mvu.hud-dock');
let releaseDock;
// ST emits GENERATION_STARTED for dry runs/quiet calls, even if there will
// never be a matching GENERATION_ENDED. The real composer is authoritative:
// it sets data-generating="true" and deletes the attribute on completion.
function hudNativeGenerating(fallback) {
  const page = window.frameElement && window.parent?.document;
  return page?.getElementById?.('send_form') ? page.body.dataset.generating === 'true' : fallback;
}
function mountHudDock(player, encounter, correct, state) {
  const frame = window.frameElement;
  if (!frame || !host?.chat || !document.createElement || !frame.dataset) return;
  frame.dataset.bg3StatusHud = '1';
  const top = window.parent, page = top.document;
  const chat = page.getElementById('chat'), form = page.getElementById('send_form');
  const current = () => {
    const ctx = top.SillyTavern?.getContext?.() || host;
    const row = ctx.chat?.[messageId];
    return frame.isConnected && form?.isConnected && chat?.contains(frame) &&
      row && !row.is_user && !row.is_system && ctx.chat === host.chat &&
      (ctx.getCurrentChatId?.() ?? ctx.chatId) === (hudChatId ?? host.chatId) &&
      ctx.chat.findLastIndex(r=>!r.is_system&&!r.is_user) === messageId &&
      frame.closest('.mes')?.getAttribute('mesid') === String(messageId);
  };
  if (!current()) { releaseDock?.destroy(); return; }
  if (releaseDock) { releaseDock.update(player, encounter, correct, state); return; }
  if (frame.hasAttribute('popover')) return; // another owner; leave native rendering alone
  top[dockKey]?.();
  const controller = new top.AbortController(), signal = controller.signal;
  const make = (name, cls) => {const n=page.createElement(name); if(cls)n.className=cls;return n;};
  const dock=make('aside'),toggle=make('button'),style=make('style');
  const location=make('span','bg3-live-location'),hp=make('span','bg3-live-hp');
  const roll=make('span','bg3-live-roll'),label=make('span','bg3-live-label');
  dock.id='bg3-live-dock';dock.setAttribute('aria-label','剑湾实时终端');
  dock.dataset.floor=String(messageId);toggle.id='bg3-live-toggle';toggle.type='button';
  if(frame.id)toggle.setAttribute('aria-controls',frame.id);
  toggle.append(location,hp,roll,label);dock.append(toggle);
  style.textContent="#bg3-live-dock{\n display:block;flex:none;box-sizing:border-box;width:100%;max-width:100%;min-width:0;white-space:normal;\n color:#f5e4be;background:linear-gradient(104deg,#101b21,#1f2c34 57%,#29232b);\n border:1px solid #826c48;border-bottom:0;border-radius:8px 8px 0 0;\n font:500 13px/1.25 system-ui,sans-serif;text-shadow:none;container-type:inline-size\n}\n#bg3-live-dock #bg3-live-toggle{\n all:unset;box-sizing:border-box;display:flex;align-items:center;gap:12px;cursor:pointer;\n min-height:42px;min-width:0;width:100%;padding:5px 12px;touch-action:manipulation\n}\n#bg3-live-dock #bg3-live-toggle:focus-visible{outline:2px solid #f5d18c;outline-offset:-3px}\n#bg3-live-toggle>span{flex:none;display:block;white-space:nowrap}\n#bg3-live-toggle .bg3-live-location,#bg3-live-toggle .bg3-live-roll{min-width:0;overflow:hidden;text-overflow:ellipsis}\n#bg3-live-toggle .bg3-live-location{flex:1 1 30%;font-size:14px;font-family:Georgia,\"Noto Serif SC\",serif}\n#bg3-live-toggle .bg3-live-roll{flex:1 1 29%;font-size:12px;color:#d0dbe7;text-align:right}\n#bg3-live-toggle .bg3-live-hp{color:#a7e4c0;font-variant-numeric:tabular-nums}\n#bg3-live-toggle .bg3-live-hp[data-low=yes]{color:#ffb5a5}\n#bg3-live-toggle .bg3-live-label{color:#ffe1a5;font-weight:600;border-left:1px solid #ae8b565c;padding-left:12px}\n#bg3-live-dock #bg3-live-toggle:disabled{cursor:default;opacity:.78}\n#bg3-live-dock #bg3-live-toggle:not(:disabled):hover{background:#fac66812}\n@container(max-width:480px){\n #bg3-live-dock #bg3-live-toggle{gap:7px;padding:5px 8px;min-height:44px;font-size:12px}\n #bg3-live-toggle .bg3-live-location{font-size:13px}\n #bg3-live-toggle .bg3-live-label{padding-left:7px}\n}\n#chat iframe.bg3-live-owner:not(.bg3-live-open){display:none!important}\n#chat iframe.bg3-live-owner.bg3-live-open{display:block!important}\n#chat iframe.bg3-live-owner.bg3-live-open:popover-open{\n position:fixed!important;inset:auto!important;left:var(--bg3-x)!important;top:var(--bg3-y)!important;\n width:var(--bg3-w)!important;height:var(--bg3-h)!important;\n min-width:0!important;max-width:none!important;min-height:0!important;max-height:var(--bg3-h)!important;\n transform:none!important;box-sizing:border-box!important;margin:0!important;padding:0!important;\n background:#10141c;border:1px solid #987649!important;border-radius:9px 9px 0 0;box-shadow:0 -8px 24px #1119\n}\n#chat iframe.bg3-live-owner::backdrop{background:transparent;pointer-events:none}\n";
  page.head.append(style);form.before(dock);
  let open=false,ready=false,retired=false,raised=false,shownSwipe=host.chat[messageId].swipe_id??0;
  const pin = () => {
    const bar=dock.getBoundingClientRect(), scroll=chat.getBoundingClientRect(), vv=top.visualViewport;
    const lower=Math.min(bar.top-3,(vv?.offsetTop||0)+(vv?.height||top.innerHeight)-3);
    const upper=Math.max(scroll.top, vv?.offsetTop || 0)+4;
    const h=Math.min(810,Math.floor(lower-upper));
    if(h<130 || bar.width<140)return false;
    const bounds=[bar.left,lower-h,bar.width,h];
    ['--bg3-x','--bg3-y','--bg3-w','--bg3-h'].forEach((key,i)=>frame.style.setProperty(key,bounds[i]+'px'));
    return true;
  };
  function caption(){
    toggle.setAttribute('aria-expanded',String(open));
    label.textContent=open?'收起 ▾':ready?'终端 ▴':'同步中';
    toggle.title=[location.textContent,hp.textContent,roll.textContent,label.textContent].filter(Boolean).join(' · ');
  }
  function close(focus=false){
    if(!open)return;
    open=false;
    for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close?.();
    if(raised){
      try{if(frame.matches(':popover-open'))frame.hidePopover();}catch{}
      frame.removeAttribute('popover');raised=false;
    }
    frame.classList.remove('bg3-live-open');
    document.documentElement.removeAttribute('data-bg3-drawer');
    caption();
    if(focus&&toggle.isConnected&&!toggle.disabled)toggle.focus({preventScroll:true});
  }
  function resize(){
    if(!current() || !dock.isConnected){destroy();return;}
    if(open&&raised&&!pin())close();
  }
  function show(){
    if(!current()){destroy();return;}
    // Read the actual current swipe at the last possible moment.
    render();
    if(retired||!ready||!current())return;
    open=true;frame.classList.add('bg3-live-open');
    if(typeof frame.showPopover==='function'&&pin()){
      try{
        frame.setAttribute('popover','manual');
        frame.showPopover();
        raised=true;
        document.documentElement.setAttribute('data-bg3-drawer','on');
      }catch{frame.removeAttribute('popover');}
    }
    caption();
    if(!raised)frame.scrollIntoView({block:'start',behavior:'instant'});
    document.getElementById('hud-tab-'+activeHudTab)?.focus({preventScroll:true});
  }
  function update(actor,battle,correction,snapshot){
    if(retired)return;
    const row=host.chat[messageId];
    if(!current()){destroy();return;}
    const swipe=row.swipe_id??0;
    if(swipe!==shownSwipe)close();
    shownSwipe=swipe;
    const busy=hudNativeGenerating(hudGenerating) || messageId!==host.chat.length-1;
    const health=actor?.生命值, scene=snapshot?.世界与场景, recent=snapshot?.跑团检定?.最近检定;
    ready=!!(health&&scene&&!busy&&correction&&!correction.disabled);
    if(!ready)close();
    toggle.disabled=!ready;
    dock.dataset.swipe=String(swipe);
    location.textContent=busy?'等待本轮回复':scene?.当前地点||'等待读取本楼状态';
    hp.textContent=health&&!busy?'HP '+health.当前+'/'+health.最大:'';
    hp.dataset.low=health&&health.当前<=health.最大*.35?'yes':'no';
    const latest=recent?[recent.检定项,recent.总值,recent.判定].filter(v=>v!=null&&v!=='').join(' '):'';
    roll.textContent=busy?'':(battle?.战斗中?'战斗 R'+battle.回合数+' · ':'')+(latest?'最近 '+latest:'');
    caption();
  }
  function escape(e){
    if(!open||e.defaultPrevented||e.key!=='Escape'||document.querySelector('dialog[open]'))return;
    e.preventDefault();close(true);
  }
  function destroy(){
    if(retired)return;
    retired=true;close();controller.abort();observer.disconnect();sizes?.disconnect();
    frame.classList.remove('bg3-live-owner');
    for(const key of ['--bg3-x','--bg3-y','--bg3-w','--bg3-h'])frame.style.removeProperty(key);
    dock.remove();style.remove();
    if(top[dockKey]===destroy)delete top[dockKey];
    releaseDock=undefined;
  }
  const sizes=top.ResizeObserver?new top.ResizeObserver(resize):null;
  const observer=new top.MutationObserver(changes=>{
    if(!current()||!dock.isConnected){destroy();return;}
    if(changes.some(c=>c.target===page.body)||(host.chat[messageId].swipe_id??0)!==shownSwipe||messageId!==host.chat.length-1&&ready)render();
  });
  observer.observe(chat,{childList:true,subtree:true,attributes:true,attributeFilter:['mesid']});
  observer.observe(page.body,{attributes:true,attributeFilter:['data-generating']});
  sizes?.observe(dock);sizes?.observe(chat);
  top.addEventListener('resize',resize,{signal});
  top.visualViewport?.addEventListener('resize',resize,{signal});
  top.visualViewport?.addEventListener('scroll',resize,{signal});
  toggle.addEventListener('click',()=>open?close(true):show(),{signal});
  // The composer can already own focus (e.g. after a native swipe). Typing
  // or touching it must still close the drawer without consuming the input.
  const closeFromComposer=e=>{if(form.contains(e.target))close();};
  for (const event of ['focusin','pointerdown','input','compositionstart'])
    page.addEventListener(event,closeFromComposer,{capture:true,signal});
  page.addEventListener('keydown',escape,{signal});
  document.addEventListener('keydown',escape,{signal});
  handlers.signal.addEventListener('abort',destroy,{once:true,signal});
  frame.classList.add('bg3-live-owner');
  top[dockKey]=destroy;
  releaseDock={update,destroy,close};
  update(player,encounter,correct,state);
}

const messageId = getCurrentMessageId();
const summary = document.getElementById('summary');
const set = (id, value) => { document.getElementById(id).textContent = displayBg3Term(value); };

if (typeof ctx !== 'undefined') {
  const retry = document.createElement('button');
  retry.textContent = '重试加载规则与旅记';
  const loader = () => window.parent[Symbol.for('bg3.progressionLoader.v1')];
  const syncRetry = () => { retry.hidden = !loader()?.failed; };
  retry.addEventListener('click',async () => {
    retry.disabled = true;
    await loader()?.retry();
    retry.disabled = false;
    syncRetry();
  });
  const retryLifecycle = new AbortController();
  window.parent.addEventListener('bg3-progression:status',syncRetry,{signal:retryLifecycle.signal});
  window.addEventListener('pagehide',() => retryLifecycle.abort(),{once:true});
  document.querySelector('.hud-tools').append(retry);
  syncRetry();
}

const hudTabs = ['player','team','camp','quests','map','world'];
let activeHudTab = 'player';
let hudGenerating = false;
function paintTabs() {
  for (const tab of hudTabs) {
    document.getElementById('hud-tab-' + tab).setAttribute('aria-pressed', String(tab === activeHudTab));
    document.getElementById('hud-' + tab).hidden = tab !== activeHudTab;
  }
  summary.hidden = activeHudTab === 'world';
}

const attitudeTones = { '挚爱/生死之交':'rose', 信赖:'green', 友善:'mint', 中立:'bronze', 冷淡:'blue', 敌对:'red' };
const relationshipTones = new Map([['挚友战友','green'], ['暧昧试探','violet'], ['确认恋人','rose'], ['决裂敌对','red']]);

function attitudeBadge(tier, value) {
  return [value === undefined ? tier : tier + '（' + value + '）', attitudeTones[tier] ?? 'bronze'];
}

function hudPhoto(source) {
  const image = document.createElement('img');
  image.className = 'hud-portrait';
  image.loading = 'lazy';
  image.decoding = 'async';
  image.referrerPolicy = 'no-referrer';
  bg3Portrait.image(image,bg3PortraitFallback.get(source) || [source],()=>image.remove());
  image.alt = '';
  return image;
}

let act2NpcView = null;
function hudNpcPortrait(name, chapter, encounter = false) {
  const v=act2NpcView;
  if(chapter === '第二幕' && v?.index?.nameKey(name)) {
    const ext=v.index.resolve(name,v.state,v.evidence,v.custom(name));
    return ext ? bg3RememberPortrait(bg3Portrait.urls(ext.asset || ext.id,ext.src,bg3SafeNpcUpload(ext.src))) : '';
  }
  const alias = name.trim().normalize('NFKC').toLowerCase();
  if (!Object.hasOwn(npcAliases, alias)) return '';
  const [image, revealedChapter, encounterOnly] = npcImages[npcAliases[alias]];
  if ((revealedChapter && chapter !== revealedChapter) || (encounterOnly && !encounter)) return '';
  return bg3RememberPortrait(bg3Portrait.urls(npcAliases[alias],image,bg3Portrait.custom(host,name)));
}

function savedOpeningPortraitDraft() {
  const key = openingChatKey(host);
  if (!key) return null;
  try {
    const saved = JSON.parse(window.localStorage.getItem(openingStorageKey(key)) ?? 'null');
    return saved?.committed ? saved.draft : null;
  } catch { return null; }
}

function hudCompanionPortrait(name, actor, draft, chapter, facts) {
  if (actor.来源 === '自定义同伴') {
    const custom = draft?.customCompanions?.find(person => !person.legacyParked && name === person.name.trim());
    return cleanPortrait(custom?.avatarDataUrl);
  }
  if (actor.来源 === '起源同伴') {
    const custom = draft?.customCompanions?.find(person => person.isDarkUrge && person.confirmed !== false &&
      !person.legacyParked && name === person.name.trim());
    if (custom) return cleanPortrait(custom.avatarDataUrl);
    const durge = draft?.darkUrgeCompanion?.enabled ? draft.darkUrgeCompanion : null;
    const savedRoute = durge && darkUrgeRoute(durge.route ?? durge.preset);
    if (savedRoute === 'custom' && name === durge.name.trim()) return cleanPortrait(durge.avatarDataUrl);
    const knownOfficial = name === '邪念' && actor.种族 === '龙裔（白色龙裔）' && (savedRoute === 'white_dragonborn' || bg3Portrait.officialDarkUrge(actor));
    if (knownOfficial) return (savedRoute === 'white_dragonborn' && cleanPortrait(durge.avatarDataUrl)) || officialDarkUrgePortrait();
  }
  if (chapter==='第二幕' && act2NpcView?.index?.nameKey(name)) {
    const ext=act2NpcView.index.resolve(name,act2NpcView.state,act2NpcView.evidence,act2NpcView.custom(name));
    return ext ? bg3RememberPortrait(bg3Portrait.urls(ext.asset || ext.id,ext.src,bg3SafeNpcUpload(ext.src),actor,chapter,facts)) : '';
  }
  return companionPortrait(name,actor,chapter,facts) || hudNpcPortrait(name, chapter);
}

function hudHpBadge(hp) {
  const temporary = hp.临时 > 0 ? ' + ' + hp.临时 + ' 临时' : '';
  return [`HP ${hp.当前}/${hp.最大}${temporary}`, hp.当前 / hp.最大 <= 0.35 ? 'red' : 'green'];
}

function hudGlyph(index) {
  const svg = document.createElementNS(svgNamespace,'svg');
  for (const [name,value] of Object.entries({
    viewBox:'0 0 24 24',class:'hud-glyph',fill:'none',stroke:'currentColor','stroke-width':'1.6',
    'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false',
  })) svg.setAttribute(name,value);
  for (const [tag,attributes] of hudGlyphs[index]) {
    const node = document.createElementNS(svgNamespace,tag);
    for (const [name,value] of Object.entries(attributes)) node.setAttribute(name,value);
    svg.append(node);
  }
  return svg;
}

function renderTurnBrief(variables, previous) {
  const state = variables.stat_data;
  const fresh = (value,old) => value && JSON.stringify(value) !== JSON.stringify(old) ? value : null;
  const roll = fresh(state?.跑团检定?.最近检定,previous?.跑团检定?.最近检定);
  const closing = fresh(state?.回合结算?.最近遭遇,previous?.回合结算?.最近遭遇);
  // The native engine saves stat_data but can drop custom transaction fields.
  const delta = variables.bg3_turn_delta?.length ? variables.bg3_turn_delta :
    state?.主角 && previous?.主角 ? combatTurnDelta(state,previous) : [];
  const brief = document.getElementById('hud-turn-brief');
  brief.hidden = !roll && !closing && !delta.length;
  if (brief.hidden || !document.createElement) return closing;
  set('brief-title',roll ? roll.发起人+' · '+roll.检定项 : '本轮回合简报');
  set('brief-mode',roll?.模式 === '常规' ? '' : roll?.模式 ?? '');
  set('brief-source',({暗骰队列:'暗骰',HUD亲手掷骰:'亲手掷骰',DM裁决:'DM裁决'})[roll?.来源] ?? '');
  document.getElementById('brief-roll-row').hidden = !roll;
  if (roll) {
    set('brief-die',roll.掷骰d20);
    document.getElementById('brief-die').setAttribute('data-roll',roll.掷骰d20);
    set('brief-math',(roll.修正值 >= 0 ? '+ ' : '− ')+Math.abs(roll.修正值)+' = '+roll.总值+'　vs DC '+roll.难度DC);
    set('brief-seal',roll.判定);
    document.getElementById('brief-seal').setAttribute('data-result',roll.判定);
  }
  set('brief-summary',roll?.后果摘要 ?? '');
  document.getElementById('brief-summary').hidden = !roll?.后果摘要;
  set('brief-encounter',closing ? closing.结果+' · '+closing.依据 : '');
  document.getElementById('brief-encounter').hidden = !closing;
  document.getElementById('hud-turn-lines').replaceChildren(...delta.slice(0,4).map(line => levelNode('li',line)));
  document.getElementById('brief-more').hidden = delta.length <= 4;
  set('brief-more-title',`展开全部 ${delta.length} 项`);
  document.getElementById('brief-more-lines').replaceChildren(...delta.slice(4).map(line => levelNode('li',line)));
  return closing;
}

function hpMeter(hp) {
  const meter = document.createElement('progress');
  meter.className = 'hud-hp-meter';
  meter.max = hp.最大;
  meter.value = hp.当前;
  meter.setAttribute('data-tone', hudHpBadge(hp)[1]);
  meter.setAttribute('aria-label', hudHpBadge(hp)[0]);
  if (hp.临时 > 0 && meter.style) {
    const start = hp.当前/hp.最大*100;
    const end = Math.min(100,(hp.当前+hp.临时)/hp.最大*100);
    meter.style.setProperty('--temp-hp',`linear-gradient(90deg,transparent ${start}%,var(--coast-tide) ${start}% ${end}%,transparent ${end}%)`);
  }
  return meter;
}

function r22aHudRuleLines(actor,rulings,ids) {
 const current=actor?.职业等级?.游侠;
 const level=Number(current?.等级);
 if(!Number.isInteger(level)||level<3||level>20||typeof current?.子职!=='string')return [];
 const key=current.子职.trim();
 if (ids.trapper.includes(key)){
  const result=['已知数量待核 · 交由 DM 裁定'];
  if(level>=5)result.push('瘴气 '+rulings.miasma.dice+'d'+rulings.miasma.sides+' '+rulings.miasma.damageType+' · 本卡暂定');
  if(level>=17)result.push('重力井终结 '+rulings.gravityWell.collapse.dice+'d'+rulings.gravityWell.collapse.sides+' '+rulings.gravityWell.collapse.damageType+' · 本卡暂定');
  return {label:'陷阱大师',lines:result};
 }
 const branch=actor.玩家职业专精?.恶魔猎手;
 if(level>=5&&ids.hunter.includes(key)&&['浩劫','浩劫专精','Havoc'].includes(branch)){
  const e=rulings.eyeBeam;
  return {label:'恶魔猎手',lines:['眼棱 '+e.baseSlot+' 环 · 自 '+(e.baseSlot+1)+' 环起每环 +'+e.extraDicePerSlot+'d'+e.sides+' · 本卡暂定']};
 }
 return [];
}
const bg3R22aHudDisplay={"miasma":{"uid":5319,"dice":3,"sides":6,"damageType":"毒素","alternate":{"dice":3,"sides":8},"sources":{"community":"https://www.worldanvil.com/w/alveris-enoc-the-traveler/a/ranger3A-trapper---traps-article","crossCheck":"https://www.youtube.com/watch?v=y8vOv1H4Q5E | https://www.dndbeyond.com/posts/2144-get-more-monster-slaying-fun-in-helianas-guide-to"}},"gravityWell":{"uid":5319,"collapse":{"dice":6,"sides":8,"damageType":"力场"},"alternate":{"dice":8,"sides":6},"sources":{"community":"https://www.worldanvil.com/w/alveris-enoc-the-traveler/a/ranger3A-trapper---traps-article","crossCheck":"https://www.youtube.com/watch?v=y8vOv1H4Q5E | https://www.dndbeyond.com/posts/2144-get-more-monster-slaying-fun-in-helianas-guide-to"}},"eyeBeam":{"uid":5318,"baseSlot":2,"extraDicePerSlot":1,"sides":6,"baseDice":3,"damageType":"力场","alternate":"社区抄录字面 above 1，暂不采用","source":"https://dnd2024.wikidot.com/spell:eye-beam"}};
const bg3R22aHudIds={"trapper":["陷阱大师","陷阱大师（Heliana’s）"],"hunter":["恶魔猎手","恶魔猎手（D&D×WoW 2026）"]};
function combatHud(actor, compact = false) {
  const hp = actor.生命值;
  const armor = equipmentArmorBreakdown(actor,adventureEquipment);
  const currentAC = armor?.effective ?? (actor.护甲等级 + temporaryGearArmor(actor));
  const panel = document.createElement('div');
  panel.className = 'hud-combat';
  const addRow = (label, values, vital = false) => {
    if (!values.length) return;
    const row = document.createElement('div');
    row.className = 'hud-combat-row';
    if (label) {
      const heading = document.createElement('span');
      heading.className = 'hud-combat-label';
      heading.textContent = label;
      row.append(heading);
    }
    for (const [text, tone, pool] of values) {
      const chip = document.createElement('span');
      chip.className = 'hud-badge';
      chip.setAttribute('data-tone',tone);
      chip.textContent = displayBg3Term(text);
      if (pool && !compact) {
        const crystals = levelNode('span');
        crystals.className = 'hud-slot-crystals';
        crystals.setAttribute('aria-hidden','true');
        for (let index = 0; index < Math.min(pool.上限,12); index++) {
          const crystal = levelNode('i');
          crystal.className = index < pool.剩余 ? 'filled' : '';
          crystals.append(crystal);
        }
        chip.append(crystals);
      }
      row.append(chip);
    }
    if (vital) row.append(hpMeter(hp));
    panel.append(row);
  };
  addRow('',[hp ? hudHpBadge(hp) : ['生命未确认','gold'],
    [actor.护甲等级 === undefined ? '护甲未确认' : `护甲 ${currentAC}`,'gold'],
    ...(!compact && (hasActorTrait(actor,'trait_battle_scarred') || racialInitiativeBonus(actor) > 0) ? [['先攻 '+actorInitiativeLabel(actor),'blue']] : [])],Boolean(hp));
  const slots = Object.entries(actor.法术位 ?? {}).map(([name,pool]) =>
    [`${name.replace(/^契约法术位（/,'契约（')} ${pool.剩余}/${pool.上限}`,'blue',pool]);
  const resources = Object.entries(actor.职业资源 ?? {}).filter(([name]) =>
    name !== '术法点' || actorSorcererLevel(actor) >= sorcererMetamagicLevel).map(([name,pool]) =>
    [r22aResourceBadge(actor,name,pool,levelRules),'violet']);
  if (compact) addRow('', [...slots, ...resources].slice(0, 3));
  else {
    addRow('法术位', slots);
    addRow('职业资源', resources);
    const classRulesR22a = r22aHudRuleLines(actor,bg3R22aHudDisplay,bg3R22aHudIds);
    if (classRulesR22a.lines?.length) addRow(classRulesR22a.label,classRulesR22a.lines.map(text=>[text,'blue']));
    if (!slots.length && !resources.length) addRow('',[['暂无职业资源','gold']]);
    const limits = trackedCombatLimits(actor,levelRules);
    const distinction = [];
    if (limits.hp !== undefined && hp && hp.最大 >= limits.hp)
      distinction.push(`生命上限 基础 ${limits.hp}${hp.最大 > limits.hp ? ' · 额外 '+(hp.最大-limits.hp) : ''}`);
    if (armor) distinction.push(`护甲基础 ${armor.base}${armor.equipment ? ' · 装备 +'+armor.equipment : ''}${armor.temporary ? ' · 临时 +'+armor.temporary : ''}`);
    else if (actor.穿戴) distinction.push('旧档护甲来源待确认');
    for (const [key,label] of [['法术位','法术位'],['职业资源','职业资源']]) {
      const entries = Object.entries(actor[key] ?? {});
      if (entries.length && limits[key] && entries.every(([name,pool]) => limits[key][name]?.上限 === pool.上限))
        distinction.push(label+'上限沿用职业规则');
    }
    const wornActor = {...actor,...equipmentView(actor,adventureEquipment)};
    const bonuses = [gearTrainingText(wornActor),gearPassiveText(wornActor)].filter(Boolean).join('；');
    if (bonuses) panel.append(levelNode('small','装备与状态 · '+bonuses));
    if (distinction.length) panel.append(levelNode('small',distinction.join(' · ')));
  }
  return panel;
}

function tileList(id, items, fallback, pictureFor = () => '', extraFor) {
  const target = document.getElementById(id);
  if (typeof document.createElement !== 'function' || !target.replaceChildren) {
    target.textContent = items.map(item => item.join(' · ')).join('\n') || fallback;
    return;
  }
  target.replaceChildren();
  for (const [title, ...lines] of items) {
    const tile = document.createElement('div');
    const source = pictureFor(title);
    tile.className = source ? 'hud-tile has-portrait' : 'hud-tile';
    if (source) tile.append(hudPhoto(source));
    const label = document.createElement('strong');
    label.textContent = displayBg3Term(title);
    tile.append(label);
    let badges;
    for (const text of lines.filter(Boolean)) {
      const line = document.createElement(Array.isArray(text) ? 'span' : 'p');
      if (Array.isArray(text)) {
        if (!badges) {
          badges = document.createElement('div');
          badges.className = 'hud-tile-badges';
          tile.append(badges);
        }
        line.className = 'hud-badge';
        line.setAttribute('data-tone', text[1]);
        line.textContent = displayBg3Term(text[0]);
        badges.append(line);
      } else {
        badges = undefined;
        line.textContent = displayBg3Term(text);
        tile.append(line);
      }
    }
    if (extraFor) tile.append(...extraFor(title));
    target.append(tile);
  }
  if (!items.length) target.textContent = fallback;
}

let bg14Ui;
let bg14UiOwner;
function bg14HudMount(panel,state){
 const bridge=window.parent?.BG3LocalCombatHost;
 if(!panel||!state?.主角){
   bg14Ui?.destroy();bg14Ui=null;bg14UiOwner=null;return false;
 }
 const fresh=hudContext()?.chat?.findLastIndex(r=>r&&!r.is_user&&!r.is_system)===messageId;
 if(!bridge||!fresh){
   bg14Ui?.destroy();bg14Ui=null;bg14UiOwner=null;return false;
 }
 if(bg14UiOwner!==bridge){
   bg14Ui?.destroy();
   globalThis.BG3Combat=bridge.engine;
   bg14Ui=globalThis.BG3CombatUI.mount(panel,{
     getView:()=>bridge.getView(),
     start:o=>bridge.start(o),dispatch:c=>bridge.dispatch(c),setPreferences:o=>bridge.setPreferences(o),
     suggest:r=>bridge.suggest(r),handoff:()=>bridge.handoff(),reset:()=>bridge.reset(),skipHandoff:()=>bridge.skipHandoff(),
   });
   bg14UiOwner=bridge;
 }else bg14Ui?.render();
 return true;
}
function bg14HudWatch(){
 if(disposed)return;
 const root=document.getElementById('hud-encounter');
 if(bg14HudMount(root,levelRefreshState)){
   root.hidden=false;
   const fight=document.querySelector('[data-shortcut="encounter"]');
   if(fight){fight.disabled=false;fight.textContent='当前战局';}
 }
}
window.parent?.addEventListener('bg3-local-combat:changed',bg14HudWatch);
window.addEventListener('pagehide',()=>{window.parent?.removeEventListener('bg3-local-combat:changed',bg14HudWatch);bg14Ui?.destroy();},{once:true});

function renderEncounter(encounter, chapter, result, state) {
  const units = encounter?.参战单位 ?? [];
  const active = Boolean(encounter?.战斗中);
  const localPanel=document.getElementById('hud-encounter');
  const localAvailable=bg14HudMount(localPanel,state);
  localPanel.hidden = !active && !units.length && !result && !localAvailable;
  const chip = document.getElementById('hud-combat-chip');
  chip.hidden = !active;
  chip.textContent = active ? `⚔ 战斗中 · R${encounter.回合数}` : '';
  set('encounter-title', active || units.length ? `⚔ 当前战局 · 第 ${encounter.回合数} 回合` : result ? '遭遇已结束 · '+result.结果 : '');
  set('encounter-result', !active && result ? result.依据 : '');
  const factionTone = { 敌对:'red', 友军:'green', 中立:'gold' };
  tileList('encounter-units', [...units].sort((a,b) => b.先攻 - a.先攻).map(unit => [
    unit.名称, [unit.阵营,factionTone[unit.阵营]], hudHpBadge(unit.生命值), [`AC ${unit.护甲等级}`,'gold'],
    [`先攻 ${unit.先攻}`,'blue'],
    unit.状态与专注 && unit.状态与专注 !== '正常' ? [unit.状态与专注,'violet'] : null,
    unit.备注,
  ]), active ? '暂无临时参战单位' : '',
    name => chapter==='第二幕'&&act2NpcView?.index?.nameKey(name)
      ? hudNpcPortrait(name,chapter,true)
      : (state?.同伴档案?.[name] ? hudCompanionPortrait(name,state.同伴档案[name],savedOpeningPortraitDraft(),chapter,state?.任务与剧情标记?.关键抉择) : companionPortrait(name)) || hudNpcPortrait(name, chapter, true),
    name => [hpMeter(units.find(unit => unit.名称 === name).生命值)]);
}

function render() {
  const ctx = hudContext();
  if (disposed || (window.frameElement && mountedChatId != null && !hudSessionCurrent(ctx))) return;
  hudGenerating = hudNativeGenerating(hudGenerating);
  const variables = getVariables({ type: 'message', message_id: messageId });
  const state = variables.stat_data;
  const shared=window.parent[Symbol.for('bg3.act2NpcPortraits.7318.v1')];
  act2NpcView=state?.世界与场景?.章节==='第二幕'&&shared ? {
    index:shared,state,custom:shared.userPortraits(window.parent,ctx),
    evidence:shared.evidence(ctx?.chat?.slice(Math.max(0,messageId-13),hudGenerating?messageId:messageId+1)??[])
  } : null;
  const player = state?.主角;
  document.getElementById('bg3-status-hud').setAttribute('data-origin-skin', originSkin(player?.出身类型, player?.原作起源ID));
  levelRefreshState = state;
  paintTabs();
  const prior = ctx?.chat?.findLastIndex((row,index) => index < messageId && !row.is_system && !row.is_user) ?? -1;
  const previous = prior < 0 ? null : getVariables({ type:'message',message_id:prior })?.stat_data;
  const closing = renderTurnBrief(variables,previous);
  renderEncounter(state?.世界与场景 && state.当前遭遇, state?.世界与场景?.章节,closing,state);
  const shortcuts = document.getElementById('hud-shortcuts');
  shortcuts.hidden = !player;
  if (!state?.世界与场景) {
    mountHudDock(undefined,undefined,undefined,undefined);
    summary.hidden = true;
    document.getElementById('hud-roll').hidden = true;
    const assetPanel = document.getElementById('hud-act1-asset');
    if (assetPanel) assetPanel.hidden = true;
    set('location', '队伍状态');
    set('scene', '本楼层暂无变量');
    for (const id of ['hud-area','hud-time','hud-day','rest','hud-supplies','hud-scene-tone','hud-recent-action']) set(id, '');
    set('hud-tone','本楼层暂无跑团基调');
    set('hud-quick-combat', '');
    set('hud-quick-party', '');
    return;
  }

  const scene = state.世界与场景;
  const correct = document.getElementById('hud-correct-open');
  correct.disabled = !player || !canWriteCorrection();
  correct.title = hudGenerating ? '回复还在生成中，等本轮落定后再点「纠正本轮」。' : correct.disabled ? '当前查看的是历史楼层，「纠正本轮」仅支持在最新一条回复上使用。' : '';
  correct.onclick = openHudCorrection;
  const inspiration = partyInspiration(state).点数;
  set('player-inspiration',player ? '队伍激励 '+inspiration+'/4' : '');
  if (player && document.createElement) {
    const stars = levelNode('span');
    stars.className = 'hud-stars';
    stars.setAttribute('aria-hidden','true');
    for (let index = 0; index < 4; index++) stars.append(levelNode('i',index < inspiration ? '★' : '☆'));
    document.getElementById('player-inspiration').append(stars);
  }
  if (shortcuts.querySelector) {
    set('hud-shortcut-hp',player?.生命值 ? hudHpBadge(player.生命值)[0] : '');
    const fight = shortcuts.querySelector('[data-shortcut="encounter"]');
    fight.disabled = !state.当前遭遇?.战斗中 && !bg14Ui;
    fight.textContent = fight.disabled ? '当前脱战' : '当前战局';
    shortcuts.querySelector('[data-shortcut="correct"]').disabled = correct.disabled;
  }
  mountHudDock(player,state.当前遭遇,correct,state);
  const members = [['主角',player],...Object.entries(state.同伴档案 ?? {}).filter(([,person]) => person.位置 === '在队')];
  set('encounter-focus',state.当前遭遇?.战斗中 ? members.flatMap(([name,actor]) => actor?.专注 ? [
    `${name} · 专注 ${actor.专注.名称}${actor.专注.待豁免DC ? ' · 待体质豁免 DC '+actor.专注.待豁免DC : ''}`,
  ] : []).join(' / ') : '');
  const portraitDraft = savedOpeningPortraitDraft();
  set('location', displayMapLocation(scene.当前地点));
  set('scene', [scene.章节,scene.当前区域,sceneDayText(scene),sceneClockText(scene),scene.跑团基调 ?? '平衡跑团'].filter(Boolean).join(' · '));
  set('hud-area', `${scene.章节} · ${scene.当前区域}`);
  set('hud-time', sceneClockText(scene));
  set('hud-day', sceneDayText(scene));
  set('rest', `短休 ${scene.短休剩余}/2`);
  set('hud-supplies', `营地补给 ${scene.营地补给}`);
  set('hud-scene-tone', scene.跑团基调 ?? '平衡跑团');

  set('hud-tone', '当前跑团基调 · ' + (scene.跑团基调 ?? '平衡跑团'));
  const quickCombat = document.getElementById('hud-quick-combat');
  if (quickCombat.replaceChildren && document.createElement) quickCombat.replaceChildren(...(player ? [combatHud(player, true)] : []));
  const combat = document.getElementById('player-combat');
  if (document.createElement && combat.replaceChildren) combat.replaceChildren(...(player ? [combatHud(player)] : []));
  if (document.createElement && player && document.getElementById('player-pack').replaceChildren) {
    const effects = partyEffects(player,true);
    if (!effects.children.length) effects.append(levelNode('p','无异常状态 · 无专注'));
    else if (!player.专注) effects.append(levelNode('p','无专注'));
    document.getElementById('player-effects').replaceChildren(effects);
    const fullEffects = partyEffects(player);
    document.getElementById('player-effect-full').replaceChildren(fullEffects);
    document.getElementById('player-effect-detail').hidden = !fullEffects.children.length;

    const wornSummary=getLevel('player-worn');
    if(wornSummary){const row=levelNode('div'),label=levelNode('dt','战斗装备'),count=levelNode('dd');const current=gear13ProjectActor(player,adventureEquipment);count.textContent=Object.values(current?.穿戴??{}).filter(Boolean).length+' 件已穿戴';row.append(label,count);wornSummary.replaceChildren(row);}
    const equipment=getLevel('player-equipment');
    equipment.onclick=()=>gearUi130Dialog('主角');
    equipment.textContent='装备管理';
    if(document.createElementNS)equipment.prepend(hudGlyph(11));
    const gearQuick=getLevel('hud-gear-quick');
    if(gearQuick){gearQuick.hidden=false;gearQuick.onclick=()=>gearUi130Dialog('主角');}
    getLevel('equipment-close').onclick=()=>getLevel('hud-equipment').close();
    gearUi130RenderPanel(state);
    renderTadpoles(state);
  }
  if (activeHudTab === 'map') renderAct1Map(state);
  const playerXp = getLevel('player-xp');
  if (player && document.createElement && playerXp.replaceChildren)
    playerXp.replaceChildren(experienceWidget(levelActorChoices(state)[0],document.getElementById('player-milestone')),r22aSpecPanel(state,'player',player),alpha2CareerTerminal(state));
  set('player', player
    ? [player.姓名,player.等级 + ' 级'].filter(Boolean).join(' · ')
    : '本楼层暂无主角档案');
  const picture = document.getElementById('player-portrait');
  const playerUpload = player && player.姓名 === portraitDraft?.name?.trim() && cleanPortrait(portraitDraft.portraitDataUrl);
  const source = playerUpload || originPortrait(player?.出身类型, player?.原作起源ID,player,scene.章节,state.任务与剧情标记?.关键抉择);
  picture.hidden = !source;
  picture.replaceChildren?.(...(source && document.createElement ? [hudPhoto(source)] : []));
  const heroSourceTag = /\s*[（(][^()（）]*(?:GoS|PHB|SCAG|CoS|BG3|BG:DiA|VRGR|WBtW|ToA|BGG|BoMT|UA|Planescape|Spelljammer|Strixhaven|剑湾扩展|通用变体|PHB\s*变体|扩展|2024|经典|额外专长)[^()（）]*[）)]/gi;
  const compactHeroLabel = value => {
    let text = String(value ?? '').trim();
    if (!text) return '';
    while (/[（(][^()（）]*[（(][^()（）]*[）)]/.test(text)) {
      text = text.replace(/([（(][^()（）]*?)\s*[（(][^()（）]*[）)]\s*([^()（）]*[）)])/g, (_match, before, after) => before + after);
    }
    return text.replace(heroSourceTag, '').replace(/[（(]\s*[）)]/g, '').replace(/\s{2,}/g, ' ').trim();
  };
  const parseHeroBackground = raw => {
    const text = String(raw ?? '').trim();
    if (!text || text === '待定' || text.startsWith('待选定起源角色')) return { tags: [], notes: [] };
    const tags = [], notes = [];
    const addTag = item => {
      const cleaned = compactHeroLabel(item);
      if (!cleaned || cleaned === '待定' || cleaned === '自定义背景' || cleaned.startsWith('无固定阵营')) return;
      if (!tags.includes(cleaned)) tags.push(cleaned);
    };
    for (const rawPart of text.split(/[；;]+/)) {
      const part = rawPart.trim();
      if (!part || /^仅叙事\s*[·:：]/.test(part) || /^超魔成长设想/.test(part)) continue;
      if (part.length <= 28 && !/[。，,！？!?：:]/.test(part)) {
        const subParts = part.split(/\s*·\s*/).filter(Boolean);
        if (subParts.every(item => compactHeroLabel(item).length <= 12)) {
          for (const item of subParts) addTag(item);
          continue;
        }
      }
      notes.push(part);
    }
    return { tags: tags.slice(0, 3), notes };
  };
  const heroBg = parseHeroBackground(player?.背景与特长);
  const heroBgEl = document.getElementById('hero-background');
  if (heroBgEl) { heroBgEl.textContent = ''; heroBgEl.hidden = true; }
  const bgDetail = document.getElementById('player-background-detail');
  const bgNotes = document.getElementById('player-background-notes');
  if (bgDetail && bgNotes && document.createElement && bgNotes.replaceChildren) {
    bgDetail.hidden = !heroBg.notes.length;
    bgNotes.replaceChildren(...heroBg.notes.map(line => levelNode('p', line)));
  }
  const raceDetail = document.getElementById('player-race-detail');
  const raceSummary = document.getElementById('player-race-summary');
  if (raceDetail && raceSummary && document.createElement && raceSummary.replaceChildren) {
    const info = player ? racialHudDetail(player) : null;
    raceDetail.hidden = !info;
    if (info) {
      const rows = [
        info.title + (info.source ? `（${info.source}）` : ''),
        info.summary,
        info.subraceDetail && info.subraceDetail !== info.summary ? info.subraceDetail : '',
        info.mechanical.length ? '程序已生效：' + info.mechanical.join('；') : '',
        gearUi130RacialTraining(player),
        '规则裁决：上述种族天赋与感官/抗性已同步至每轮状态投影，由 DM 按规则执行。',
      ].filter(Boolean);
      raceSummary.replaceChildren(...rows.map(line => levelNode('p', line)));
      bg3WowSpeciesHud(raceSummary,state);
    } else raceSummary.replaceChildren();
  }
  const heroOriginTag = player?.出身类型 === '自建邪念' ? '邪念' : player?.出身类型 === '原作起源' ? '起源' : '';
  const heroFaith = player?.信仰 && !String(player.信仰).startsWith('无特定信仰')
    ? `信仰：${compactHeroLabel(player.信仰).split(/[（(]/)[0].trim()}` : '';
  const careerItems = player ? [
    compactHeroLabel(bg3HudShadowLabel(player,player.职业与子职)),
    compactHeroLabel(player.种族),
    heroOriginTag,
    ...heroBg.tags,
    heroFaith,
    player.生命状态,
    player.金币 + ' GP',
  ].filter(Boolean) : [];
  set('player-career', [...new Set(careerItems)].join(' · '));
  if (player?.职业与子职 && document.createElementNS) {
    const primary = Object.keys(player.职业等级 ?? {})[0] ?? player.职业与子职;
    document.getElementById('player-career').prepend(createClassIcon(primary));
  }
  const heroCareer=getLevel('player-career');
  if(heroCareer){
    let glance=getLevel('hero-training-glance');
    if(!glance){glance=gearUi130Node('div','');glance.id='hero-training-glance';(heroCareer.closest('.hud-player-header')??heroCareer).after(glance);}
    glance.replaceChildren(...(player?[gearUi130TrainingSummary(equipmentTraining(player))]:[]));
  }
  tileList('player-abilities', Object.entries(player?.六维属性 ?? {}).map(([name, score]) => {
    score = gearAbility(player,name);
    const modifier = Math.floor((score-10)/2);
    return [name, String(score), [(modifier >= 0 ? '+' : '') + modifier, 'gold']];
  }), '暂无属性',undefined,name => document.createElementNS ? [hudGlyph(['力量','敏捷','体质','智力','感知','魅力'].indexOf(name))] : []);
  const trainingDossierHost=getLevel('player-proficiency-dossier');
  if(trainingDossierHost)trainingDossierHost.replaceChildren(...(player?[gearUi130TrainingPanel(player,'主角')]:[]));
  const usableFeatures = player?.已掌握法术与特性?.filter(name => !metamagicSpellName(name) || actorSorcererLevel(player) >= sorcererMetamagicLevel);
  set('player-build', [['熟练技能',player?.技能熟练],['法表与特性',usableFeatures]]
    .map(([label,values]) => label + ' · ' + (values?.join('、') || '暂无')).join('\n'));
  tileList('player-assets', (player?.资产 ?? []).filter(item => !item.试用ID).map(item =>
    [item.名称,[item.类型,item.所在地,item.状态].filter(Boolean).join(' · '),item.备注]), '暂无剑湾资产');
  const party = Object.entries(state.同伴档案 ?? {}).filter(([,item]) => ['在队','营地'].includes(item.位置));
  const quickParty = document.getElementById('hud-quick-party');
  if (quickParty.replaceChildren && document.createElement) {
    quickParty.replaceChildren(...party.filter(([, actor]) => actor.位置 === '在队').slice(0, 3).map(([name, actor]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-controls', 'hud-team');
      const source = hudCompanionPortrait(name, actor, portraitDraft, scene.章节,state.任务与剧情标记?.关键抉择);
      if (source) button.append(hudPhoto(source));
      const label = document.createElement('span');
      label.textContent = name;
      button.append(label, hpMeter(actor.生命值 ?? combatHpFromStatus(actor.状态)));
      return button;
    }));
  }
  const reserves = party.filter(([,actor]) => actor.位置 === '营地');
  set('party-reserve','队伍激励 '+inspiration+'/4 · 营地补给 '+scene.营地补给);
  set('camp-names',reserves.map(([name]) => name).join('、'));
  document.getElementById('camp-roster').hidden = !reserves.length;
  for (const [id,roster] of [['party',party.filter(([,actor]) => actor.位置 === '在队')],['party-reserves',reserves]]) {
    tileList(id, roster.map(([name,item]) => {
      const tone = relationshipTones.get(item.关系走向);
      const relationship = tone && [item.关系走向, tone];
      return [name, attitudeBadge(item.态度阶位,item.态度值), relationship, [item.等级 && item.等级+' 级',Object.keys(item.职业等级 ?? {}).join(' / ')].filter(Boolean).join(' · '), `${item.位置} · ${item.状态}`];
    }), id === 'party' ? '暂无随行同伴' : '暂无驻营同伴',
      name => activeHudTab === 'team' ? hudCompanionPortrait(name, state.同伴档案[name], portraitDraft, scene.章节,state.任务与剧情标记?.关键抉择) : '',
      name => {
        const actor = state.同伴档案[name];
        return [gearUi130TrainingSummary(equipmentTraining(actor,name)), combatHud(actor), partyEffects(actor), gearUi130TrainingPanel(actor,name), ...(actor.位置 === '在队'||actor.位置==='营地'&&bg3Withers.atCamp(state) ? [companionGear(actor,name)] : []),
          companionActions({ id:'companion:' + name, name, actor, origin:name })];
      });
  }
  tileList('hud-temporary-allies', Object.entries(state.临时友方 ?? {}).map(([name,ally]) => {
    const unit=state.当前遭遇?.战斗中 && state.当前遭遇.参战单位.find(row => row.名称 === name && row.阵营 === '友军');
    const hp=unit?.生命值;
    return [name,[ally.状态,ally.状态 === '随行' ? 'mint' : 'gold'],hp && `战斗友军 · 生命 ${hp.当前}/${hp.最大}`,ally.备注].filter(Boolean);
  }), '暂无临时友方', name => scene.章节==='第二幕'&&activeHudTab==='team'
    ? hudNpcPortrait(name,scene.章节) : '');
  tileList('hud-relations', Object.entries(state.人际与家人 ?? {}).map(([name,item]) =>
    [name,attitudeBadge(item.态度阶位),[item.类别,item.关系称谓,item.所在地].filter(Boolean).join(' · '),item.当前状态]),
    '暂无亲友档案', name => {
      if (activeHudTab !== 'team') return '';
      const custom = portraitDraft?.relations?.find(person => name === person.name.trim());
      if (custom) return cleanPortrait(custom.avatarDataUrl);
      if (/尚未相遇|素未谋面|尚未见面/.test(state.人际与家人[name].当前状态)) return '';
      return scene.章节==='第二幕'&&act2NpcView?.index?.nameKey(name)
        ? hudNpcPortrait(name,scene.章节)
        : companionPortrait(name,state?.同伴档案?.[name],scene.章节,state?.任务与剧情标记?.关键抉择) || hudNpcPortrait(name, scene.章节);
    });
  const quests = state.任务与剧情标记;
  const taskGroups = orderedTasks(quests?.活跃任务);
  tileList('hud-tasks',taskGroups.active.map(([name,item]) =>
    [name,['关注度 '+(item.关注度 ?? '中'), ({高:'red',中:'gold',低:'mint'})[item.关注度] ?? 'gold'],
      [item.类型,'blue'],[item.状态,'gold'],item.当前节点]),'暂无活跃任务');
  tileList('hud-task-archive',taskGroups.archive.map(([name,item]) =>
    [name,[item.类型,'blue'],[item.状态,'gold'],item.当前节点]),'暂无完结任务');
  const decisions = Object.entries(quests?.关键抉择 ?? {}).filter(([name]) => name !== act1OpportunityKey);
  const timeline = document.getElementById('hud-decisions');
  if (document.createElement && timeline.replaceChildren) {
    timeline.replaceChildren(...decisions.map(([name,record]) => {
      const entry = levelNode('li');
      const tag = levelNode('span');
      // A narrative alone does not establish a decision.
      const status = record.match(/^(尚未触发|尚未遭遇|尚未探索|尚未碰面|尚未相遇|未决|未触发|未探明|未进入|已决定|已完成|已解决|主角尚未知晓|跳过序章)/)?.[0];
      tag.className = 'hud-badge';
      tag.textContent = status || '记录';
      tag.setAttribute('data-tone',status?.startsWith('已') ? 'green' : status === '未决' ? 'gold' : 'blue');
      const chapter = name.match(/^(序章|第[一二三]幕|第[一二三]章)/)?.[0];
      entry.append(levelNode('small',chapter || (scene.章节 === '第一幕' ? '第一幕' : '')),levelNode('strong',name),tag);
      if (record !== status) entry.append(levelNode('p',record));
      return entry;
    }));
  }
  const roll = state.跑团检定?.最近检定;
  set('hud-recent-action', roll ? [roll.发起人, roll.检定项, roll.判定].filter(Boolean).join(' · ') : '');
  document.getElementById('hud-roll').hidden = !roll;
  set('roll-caption',roll ? [roll.发起人,roll.检定项,roll.判定].join(' · ') : '');
  const modifier = roll?.修正值 >= 0 ? `+${roll.修正值}` : roll?.修正值;
  set('roll', roll
    ? `${roll.发起人} · ${roll.检定项} · d20 ${roll.掷骰d20} (${modifier}) = ${roll.总值} / DC ${roll.难度DC} · ${roll.判定}`
    : '尚未掷骰');
  set('outcome', roll?.后果摘要 ?? '');
  set('roll-meta', roll ? (roll.模式 ?? '常规')+' · '+(roll.来源 ?? 'DM裁决') : '');
  set('roll-number', roll ? String(roll.掷骰d20) : 'd20');
  const tone = ({ 大成功:'critical',成功:'success',失败:'failure',大失败:'fumble' })[roll?.判定] ?? 'idle';
  document.getElementById('roll-card').setAttribute('data-result',tone);
  renderFactions(state);
  renderAct1Asset(state);
  renderCamp(state);
  bg3RcRenderPanel(state);
  paintHudRollLock(state);
  renderPlayerTraits(state);
  alpha2RenderTrapper(state);
}

const switches = openingWorldbookEntries.map(item => ({ ...item, element: document.getElementById(item.button) }));
const readBinding = () => typeof globalThis.TavernHelper?.getCharWorldbookNames === 'function'
  ? globalThis.TavernHelper.getCharWorldbookNames.bind(globalThis.TavernHelper)
  : typeof globalThis.getCharWorldbookNames === 'function' ? globalThis.getCharWorldbookNames.bind(globalThis) : undefined;
const binding = (...args) => readBinding()?.(...args) ?? {};
const hudBookRetry = document.getElementById('hud-book-recheck');
let hudBookChecking = false;
const host = globalThis.SillyTavern?.getContext?.();
const hudChatId = host?.getCurrentChatId?.();
const status = value => set('worldbook-status', value);
const saveLockKey = Symbol.for('bg3-tabletop-mvu.worldbook-saves');
const resultEvent = 'bg3-tabletop-mvu:worldbook-saved';
const channelApi = globalThis.TavernHelper ?? globalThis;
const channelButtons = [
  [mvuInlineChannel,document.getElementById('mvu-inline-channel')],
  [mvuExtraChannel,document.getElementById('mvu-extra-channel')],
];
const channelStatus = value => set('mvu-channel-status',value);
let bookName;
let disposed = false;
let saving = false;

function showSwitches(book) {
  for (const item of switches) {
    const states = worldbookSwitchTargets(book,item).map(target => isWorldbookEntryEnabled(findWorldbookEntry(book,target)[1]));
    item.enabled = states.every(value => typeof value === 'boolean') ? states.every(Boolean) : undefined;
    const known = typeof item.enabled === 'boolean';
    item.element.disabled = saving || !known;
    item.element.querySelector('span').textContent = known ? (item.enabled ? '已开启' : states.some(Boolean) ? '部分开启' : '已关闭') : '不可用';
    if (known) item.element.setAttribute('aria-pressed', String(item.enabled));
    else item.element.removeAttribute('aria-pressed');
  }
  if (channelButtons.every(([,button]) => button)) showMvuChannel(book);
}

function showMvuChannel(book) {
  let selected;
  let block;
  try {
    if (book && isBg3MvuBook(book)) {
      selected = bookMvuChannel(book,host.extensionSettings?.mvu_settings);
      block = sharedMvuWorldbook(host,channelApi,bookName);
    } else block = '当前绑定书没有可识别的《博德之门3》版本标记。';
  } catch (error) { block = error.message; }
  for (const [mode,button] of channelButtons) {
    button.disabled = saving || Boolean(block);
    button.setAttribute('aria-pressed',String(selected === mode));
  }
  channelStatus(block || '');
}

async function saveMvuChannel(mode) {
  if (disposed || saving || !bookName || window.parent.document.body.dataset.generating === 'true' ||
      window.parent.Mvu?.isDuringExtraAnalysis?.()) {
    channelStatus('请等本轮回复和变量更新完成，再切换方式。');
    return;
  }
  const shared = window.parent[saveLockKey] ??= new Set();
  if (shared.has(bookName)) {
    channelStatus('绑定书正在保存，请稍后再试。');
    return;
  }
  const name = bookName;
  shared.add(name);
  saving = true;
  for (const [,button] of channelButtons) button.disabled = true;
  channelStatus('正在保存更新方式…');
  let book;
  let notice;
  try {
    book = await host.loadWorldInfo(name);
    if (disposed || binding('current').primary !== name ||
        host.getCurrentChatId?.() !== hudChatId || !isBg3MvuBook(book)) return;
    const block = sharedMvuWorldbook(host,channelApi,name);
    if (block) throw new Error(block);
    const next = setBookMvuChannel(book,mode);
    if (mvuChannelDocument(book).entry?.content !== mvuChannelDocument(next).entry.content) {
      await host.saveWorldInfo(name,next,true);
      book = await readSavedWorldbook(host,name);
    }
    const {config} = mvuChannelDocument(book);
    if (config.更新方式 !== mode || config.额外模型解析配置?.启用自动请求 !== (mode === mvuExtraChannel))
      throw new Error('未确认保存成功。请重新打开聊天后重试。');
    window.parent.dispatchEvent(new CustomEvent(resultEvent,{detail:{name,book}}));
    notice = '已保存。下一次回复使用所选更新方式。';
  } catch (error) {
    notice = error.message;
  } finally {
    shared.delete(name);
    saving = false;
    if (!disposed) {
      showMvuChannel(book);
      if (notice) channelStatus(notice);
    }
  }
}

async function loadControls() {
  if (disposed || saving || hudBookChecking) return;
  hudBookChecking = true;
  hudBookRetry.disabled = true;
  bookName = undefined;
  showSwitches();
  status('正在读取角色绑定的世界书…');
  const currentHost = globalThis.SillyTavern?.getContext?.();
  const result = await probeMainBook({binding:readBinding(),listNames:channelApi.getWorldbookNames?.bind(channelApi),host:currentHost,valid:isBg3MvuBook});
  hudBookChecking = false;
  if (disposed || currentHost?.getCurrentChatId?.() !== hudChatId) return;
  hudBookRetry.disabled = false;
  if (result.state !== 'ready') {
    status(result.message);
    channelStatus(result.message);
    return;
  }
  if (typeof currentHost.saveWorldInfo !== 'function' || typeof currentHost.getRequestHeaders !== 'function') {
    status(result.message + '。当前酒馆缺少保存接口；世界书开关保持只读。');
    channelStatus('当前酒馆缺少世界书保存接口。');
    return;
  }
  bookName = result.name;
  showSwitches(result.book);
  const unavailable = switches.filter(item => typeof item.enabled !== 'boolean').map(item => item.label);
  status(result.message + (unavailable.length ? '。未找到可切换的条目：'+unavailable.join('、')+'。' : ''));
}

async function flipSwitch(item) {
  if (disposed || saving || typeof item.enabled !== 'boolean') return;
  const desired = !item.enabled;
  const shared = window.parent[saveLockKey] ??= new Set();
  if (shared.has(bookName)) {
    status('此世界书正在保存，请稍后再试。');
    return;
  }
  const lockedName = bookName;
  shared.add(lockedName);
  saving = true;
  for (const item of switches) item.element.disabled = true;
  status('正在保存世界书…');
  try {
    const book = await host.loadWorldInfo(bookName);
    if (disposed) return;
    if (binding('current').primary !== bookName) {
      showSwitches();
      status('角色绑定的主世界书已经改变，请重新打开聊天。');
      return;
    }
    if (!isBg3MvuBook(book)) { bookName = undefined; showSwitches(); throw new Error('未读到 1.3 主世界书。'); }
    const targets = worldbookSwitchTargets(book,item);
    const next = targets.reduce((current,target) => current && setWorldbookEntryEnabled(current,target,desired),book);
    if (!next) {
      showSwitches(book);
      status(`未找到可切换的条目：${item.label}。`);
      return;
    }
    if (next !== book) await host.saveWorldInfo(bookName,next,true);

    // The host load method can return an optimistic cache even if saving failed.
    const stored = await readSavedWorldbook(host,bookName);
    if (!stored) throw new Error('未读取到保存后的世界书。');
    if (!disposed) showSwitches(stored);
    window.parent.dispatchEvent(new CustomEvent(resultEvent, { detail: { name: bookName, book: stored } }));
    if (!targets.every(target => isWorldbookEntryEnabled(findWorldbookEntry(stored,target)[1]) === desired)) {
      if (!disposed) status(`${item.label}保存未确认，开关已显示重新读到的状态。`);
      return;
    }
    if (!disposed) status(`${item.label}${desired ? '已开启' : '已关闭'}。`);
  } catch {
    if (!disposed) status(`${item.label}保存未确认，请重新打开聊天后重试。`);
  } finally {
    shared.delete(lockedName);
    saving = false;
    if (!disposed) {
      for (const item of switches) item.element.disabled = typeof item.enabled !== 'boolean';
    }
  }
}

const handlers = new AbortController();
hudBookRetry.addEventListener('click',loadControls,{signal:handlers.signal});
const shortcutPanel = document.getElementById('hud-shortcuts');
function openHudShortcut(action) {
  if (action === 'encounter') {
    document.getElementById('hud-encounter').scrollIntoView({block:'start'});
    return;
  }
  const tab = document.getElementById('hud-tab-'+(action === 'correct' ? 'player' : action));
  tab.click();
  if (action === 'correct') openHudCorrection();
  else tab.focus();
}
shortcutPanel.addEventListener('click',event => {
  const target = event.target.closest('[data-shortcut]');
  if (!target || target.disabled) return;
  shortcutPanel.open = false;
  openHudShortcut(target.dataset.shortcut);
},{signal:handlers.signal});
shortcutPanel.addEventListener('keydown',event => {
  if (event.key !== 'Escape' || !shortcutPanel.open) return;
  shortcutPanel.open = false;
  shortcutPanel.querySelector('summary').focus();
},{signal:handlers.signal});
document.getElementById('hud-quick-party').addEventListener('click', event => {
  if (!event.target.closest('button')) return;
  const team = document.getElementById('hud-tab-team');
  team.click();
  team.focus();
}, { signal:handlers.signal });
for (const tab of hudTabs) {
  document.getElementById('hud-tab-' + tab).addEventListener('click', () => {
    activeHudTab = tab;
    render();
    const button = document.getElementById('hud-tab-' + tab);
    const nav = button.parentElement;
    if (nav && nav.scrollWidth > nav.clientWidth)
      nav.scrollLeft = button.offsetLeft - nav.offsetLeft - (nav.clientWidth - button.offsetWidth) / 2;
  }, { signal:handlers.signal });
}
for (const item of switches) {
  item.element.addEventListener('click', () => flipSwitch(item), { signal: handlers.signal });
}
for (const [mode,button] of channelButtons) {
  button?.addEventListener('click',() => saveMvuChannel(mode),{signal:handlers.signal});
}
window.parent.addEventListener(resultEvent, ({ detail }) => {
  if (!saving && !hudBookChecking && detail.name === bookName && isBg3MvuBook(detail.book)) showSwitches(detail.book);
}, { signal: handlers.signal });

const listeners = [tavern_events.MESSAGE_UPDATED, tavern_events.MESSAGE_SWIPED, tavern_events.CHARACTER_MESSAGE_RENDERED]
  .map(event => eventOn(event, id => {
    if (Number(id) === messageId) {
      if (event === tavern_events.MESSAGE_SWIPED) {
        releaseDock?.close();
        getLevel('hud-correct').close?.();
        getLevel('hud-equipment').close?.();
        set('hud-correct-status','');
      }
      render();
    }
  }));
// A sleeping frame watches only its own mount. Never observe the whole chat per HUD.
const historyKey = 'data-bg3-history-hidden';
const mountedChat = host?.chat, mountedCharacter = host?.characterId, mountedGroup = host?.groupId;
const mountedChatId = hudChatId ?? host?.chatId;
let sleepingHud;
function hudContext() {
  return window.parent?.SillyTavern?.getContext?.() ?? host;
}
function hudSessionCurrent(ctx = hudContext()) {
  return ctx?.characterId === mountedCharacter &&
    ctx?.groupId === mountedGroup && (ctx?.getCurrentChatId?.() ?? ctx?.chatId) === mountedChatId;
}
function hudFloorCurrent(el) {
  const row = hudContext()?.chat?.[messageId];
  return el?.isConnected && row && !row.is_user && !row.is_system &&
    el.closest('.mes')?.getAttribute('mesid') === String(messageId) && hudSessionCurrent();
}
function privateHistoryMount(el) {
  const wrapper = el?.parentElement;
  if (el?.getAttribute?.(historyKey) === '1') return el;
  if (wrapper?.matches?.('.TH-render') && wrapper.getAttribute(historyKey) === '1') return wrapper;
}
function wakeHistoryHud(repaint) {
  const previous = sleepingHud;
  sleepingHud = undefined;
  previous?.observer.disconnect();
  const el = window.frameElement;
  previous?.mount.removeAttribute(historyKey);
  privateHistoryMount(el)?.removeAttribute(historyKey);
  if (repaint && !disposed && hudFloorCurrent(el)) render();
}
function deferHistoryGeneration() {
  const el = window.frameElement;
  const mount = privateHistoryMount(el);
  if (!mount || mountedChatId == null || hudContext()?.chat !== mountedChat ||
      !hudFloorCurrent(el) || releaseDock ||
      el.dataset.bg3StatusHud !== '1' || el.classList.contains('bg3-live-owner') ||
      el.classList.contains('bg3-live-open') || document.querySelector('dialog[open]') ||
      mountedChat.findLastIndex(row => row && !row.is_user && !row.is_system) <= messageId ||
      typeof MutationObserver !== 'function') return false;
  const parent = el.parentElement;
  if (sleepingHud) return sleepingHud.mount === mount && sleepingHud.parent === parent;
  const observer = new MutationObserver(() => {
    if (sleepingHud?.observer !== observer) return;
    if (privateHistoryMount(el) !== mount || parent !== el.parentElement ||
        !parent.matches('.TH-render') || hudContext()?.chat !== mountedChat || !hudFloorCurrent(el)) wakeHistoryHud(true);
  });
  observer.observe(el,{attributes:true,attributeFilter:[historyKey]});
  observer.observe(parent,{attributes:true,attributeFilter:[historyKey,'class'],childList:true});
  sleepingHud = {observer,mount,parent};
  return true;
}
// Teardown must reveal the mount but never render a retired frame. A live
// same-session remount instead repaints through the observer or new HUD init.
handlers.signal.addEventListener('abort', () => wakeHistoryHud(false), {once:true});
for (const [event,generating] of [[tavern_events.GENERATION_STARTED,true],[tavern_events.GENERATION_ENDED,false],
  [tavern_events.GENERATION_STOPPED,false]]) {
  if (event) listeners.push(eventOn(event,() => {
    hudGenerating = generating;
    if (disposed || deferHistoryGeneration()) return;
    if (sleepingHud) wakeHistoryHud(false);
    render();
  }));
}
let pendingRender;
let dockRetry;
function refreshTerminalAfterCommit() {
  clearTimeout(dockRetry);
  dockRetry = setTimeout(() => {
    if (!disposed && messageId === hudContext()?.chat?.findLastIndex(row => row && !row.is_system && !row.is_user)) render();
  },350);
}
for (const event of [tavern_events.MESSAGE_DELETED,tavern_events.MESSAGE_SENT,tavern_events.MESSAGE_RECEIVED,
  tavern_events.CHAT_CHANGED,tavern_events.GENERATION_ENDED,tavern_events.GENERATION_STOPPED]) {
  if (event) listeners.push(eventOn(event,() => {
    if (event === tavern_events.CHAT_CHANGED) {
      releaseDock?.destroy();
      wakeHistoryHud(true);
    } else if (event === tavern_events.MESSAGE_DELETED && hudFloorCurrent(window.frameElement) &&
        messageId === hudContext()?.chat?.findLastIndex(row => row && !row.is_user && !row.is_system)) {
      wakeHistoryHud(true);
      refreshTerminalAfterCommit();
    } else refreshTerminalAfterCommit();
  }));
}
const mvuUpdated = globalThis.Mvu?.events?.VARIABLE_UPDATE_ENDED ?? 'mag_variable_update_ended';
const mvuUpdating = globalThis.Mvu?.events?.VARIABLE_UPDATE_STARTED ?? 'mag_variable_update_started';
const syncNotice = document.getElementById('hud-sync');
listeners.push(eventOn(mvuUpdating, () => {
  if (messageId === host?.chat?.findLastIndex(row => !row.is_system && !row.is_user)) syncNotice.hidden = false;
}));
listeners.push(eventOn(mvuUpdated, () => {
  syncNotice.hidden = true;
  clearTimeout(pendingRender);
  // MVU emits before persisting; existing message events render again after persistence.
  pendingRender = setTimeout(() => { if (!disposed) render(); }, 0);
  refreshTerminalAfterCommit();
}));
if (tavern_events.GENERATION_STOPPED) listeners.push(eventOn(tavern_events.GENERATION_STOPPED, () => { syncNotice.hidden = true; }));
window.addEventListener('pagehide', () => {
  disposed = true;
  handlers.abort();
  clearTimeout(pendingRender);
  clearTimeout(dockRetry);
  for (const listener of listeners) listener?.stop?.();
}, { once: true });
const act2MapLayer={"id":"act2_shadow","title":"第二幕 · 幽影诅咒之地","shortTitle":"幽影诅咒之地","subtitle":"两处入口、终焉光芒与月出之塔","act":"第二幕"};
const openingNodes=[{"id":"a2_pass_entry","layer":"act2_shadow","name":"幽影诅咒之地·山隘入口","worldbookId":"WB-LOC-A2-SHADOW","aliases":["幽影诅咒之地·山隘入口","影诅之地·山隘入口","山隘入口","幽影诅咒之地山隘入口"],"x":82,"y":34,"neighbors":[{"to":"a2_inn","travelTime":"沿浅影小径","crossLayer":false,"openCondition":"照明或浅影祝福可帮助穿过浅影。","needs":"shallow"},{"to":"a2_reithwin","travelTime":"向西穿过深影","crossLayer":false,"openCondition":"进入雷文斯前需有效深影防护。","needs":"deep"}],"heardHint":"标注来自已知情报。","visitedSummary":"幽影诅咒之地·山隘入口","travelAction":"我前往幽影诅咒之地·山隘入口，留意沿途阻碍。"},{"id":"a2_ud_entry","layer":"act2_shadow","name":"幽影诅咒之地·升降机入口","worldbookId":"WB-LOC-A2-SHADOW","aliases":["幽影诅咒之地·升降机入口","影诅之地·升降机入口","升降机入口","幽暗地域升降机入口","幽影诅咒之地升降机入口"],"x":43,"y":18,"neighbors":[{"to":"a2_inn","travelTime":"沿浅影小径","crossLayer":false,"openCondition":"照明或浅影祝福可帮助穿过浅影。","needs":"shallow"},{"to":"a2_reithwin","travelTime":"向南穿过深影","crossLayer":false,"openCondition":"进入雷文斯前需有效深影防护。","needs":"deep"}],"heardHint":"标注来自已知情报。","visitedSummary":"幽影诅咒之地·升降机入口","travelAction":"我前往幽影诅咒之地·升降机入口，留意沿途阻碍。"},{"id":"a2_inn","layer":"act2_shadow","name":"终焉光芒旅店","worldbookId":"WB-LOC-A2-SHADOW","aliases":["终焉光芒旅店","终焉光芒","最后的曙光旅店","终末光芒旅店","终焉光芒旅店·门口","终焉光芒旅店·庭院","终焉光芒旅店·码头","终焉光芒旅店码头"],"x":37,"y":34,"neighbors":[{"to":"a2_pass_entry","travelTime":"沿浅影小径返回","crossLayer":false,"openCondition":"离开旅店后，屏障不随队移动。","needs":"shallow"},{"to":"a2_ud_entry","travelTime":"沿浅影小径返回","crossLayer":false,"openCondition":"离开旅店后，屏障不随队移动。","needs":"shallow"},{"to":"a2_reithwin","travelTime":"经渡口与废墟进入深影","crossLayer":false,"openCondition":"离开屏障，进入雷文斯前另备深影防护。","needs":"deep"}],"heardHint":"标注来自已知情报。","visitedSummary":"终焉光芒旅店","travelAction":"我前往终焉光芒旅店，留意沿途阻碍。"},{"id":"a2_reithwin","layer":"act2_shadow","name":"雷文斯小镇","worldbookId":"WB-LOC-A2-SHADOW","aliases":["雷文斯小镇","雷文斯","雷文斯镇","雷斯文","雷斯文小镇","雷斯文镇","里斯文","里斯文小镇","里斯文镇"],"x":42,"y":59,"neighbors":[{"to":"a2_pass_entry","travelTime":"沿来路撤向浅影","crossLayer":false,"openCondition":"深影中的撤离仍可有风险。"},{"to":"a2_ud_entry","travelTime":"沿来路撤向浅影","crossLayer":false,"openCondition":"深影中的撤离仍可有风险。"},{"to":"a2_inn","travelTime":"退往终焉光芒旅店","crossLayer":false,"openCondition":"屏障仍在时可依托旅店避难。"},{"to":"a2_moonrise","travelTime":"循道路抵达塔门","crossLayer":false,"openCondition":"先有有效深影防护；是否放行取决于塔门现场。","needs":"deep"}],"heardHint":"标注来自已知情报。","visitedSummary":"雷文斯小镇","travelAction":"我前往雷文斯小镇，留意沿途阻碍。"},{"id":"a2_moonrise","layer":"act2_shadow","name":"月出之塔","worldbookId":"WB-LOC-A2-SHADOW","aliases":["月出之塔","月出塔","月出之塔·门厅","月出之塔·塔门","月出之塔门厅","月出之塔塔门","月出之塔·大殿","月出之塔大殿"],"x":37,"y":77,"neighbors":[{"to":"a2_reithwin","travelTime":"撤回雷文斯方向","crossLayer":false,"openCondition":"队伍离塔后仍需留意深影。"},{"to":"a2_dungeon","travelTime":"塔内下行阶梯","crossLayer":false,"openCondition":"先进入月出之塔，再处理通往地牢的通行权限。","needs":"tower"}],"heardHint":"标注来自已知情报。","visitedSummary":"月出之塔","travelAction":"我前往月出之塔，留意沿途阻碍。"},{"id":"a2_dungeon","layer":"act2_shadow","name":"月出之塔地牢","worldbookId":"WB-LOC-A2-SHADOW","aliases":["月出之塔地牢","月出塔地牢","月出之塔·地牢","月出之塔监牢","月出之塔·监牢","月出之塔牢房","月出之塔地下监牢"],"x":63,"y":83,"neighbors":[{"to":"a2_moonrise","travelTime":"沿地牢阶梯返回","crossLayer":false,"openCondition":"原路可回塔内，若有封锁以现场为准。","needs":"tower"},{"to":"a2_inn","travelTime":"经地牢水道乘船","crossLayer":false,"openCondition":"水路与小船实际可用时，才可乘船撤往旅店码头。","needs":"boat"}],"heardHint":"标注来自已知情报。","visitedSummary":"月出之塔地牢","travelAction":"我前往月出之塔地牢，留意沿途阻碍。"}];
const openingCrossroads=[["a1_pass",{"to":"a2_pass_entry","travelTime":"越过山隘","crossLayer":true,"openCondition":"实际越过山路边界后抵达。","needs":"act2-cross"}],["ud_grymforge",{"to":"a2_ud_entry","travelTime":"搭乘复仇之炉升降机","crossLayer":true,"openCondition":"队伍乘升降机实际抵达地面后进入第二幕。","needs":"act2-cross"}]];
const fullNodes=[{"id":"a2_house_healing","layer":"act2_shadow","name":"治疗院","worldbookId":"WB-LOC-A2-REITHWIN","aliases":["治疗院","疗愈之屋","雷文斯治疗院","治疗院·手术室","马鲁斯的手术室"],"x":29,"y":55,"neighbors":[],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"治疗院","travelAction":"我前往治疗院，先确认路况并留意队伍的安全。"},{"id":"a2_waning_moon","layer":"act2_shadow","name":"残月酒馆","worldbookId":"WB-LOC-A2-REITHWIN","aliases":["残月酒馆","残月酒馆酒窖","雷文斯酒馆","雷文斯小镇·残月酒馆"],"x":45,"y":65,"neighbors":[],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"残月酒馆","travelAction":"我前往残月酒馆，先确认路况并留意队伍的安全。"},{"id":"a2_tollhouse","layer":"act2_shadow","name":"雷文斯征收所","worldbookId":"WB-LOC-A2-REITHWIN","aliases":["雷文斯征收所","雷文斯收费站","征收所","征收所·金库"],"x":55,"y":61,"neighbors":[],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"雷文斯征收所","travelAction":"我前往雷文斯征收所，先确认路况并留意队伍的安全。"},{"id":"a2_lakeside","layer":"act2_shadow","name":"湖畔传送门","worldbookId":"WB-QST-A2-CURSE","aliases":["湖畔传送门","终焉光芒旅店·湖畔","传送门湖岸","湖畔守门处","湖畔"],"x":26,"y":42,"neighbors":[],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"湖畔传送门","travelAction":"我前往湖畔传送门，先确认路况并留意队伍的安全。"},{"id":"a2_oliver","layer":"act2_shadow","name":"奥利弗小屋","worldbookId":"WB-QST-A2-CURSE","aliases":["奥利弗小屋","阴郁小屋","奥利弗的阴郁小屋","阴影裂隙小屋"],"x":58,"y":47,"neighbors":[],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"奥利弗小屋","travelAction":"我前往奥利弗小屋，先确认路况并留意队伍的安全。"},{"id":"a2_mausoleum","layer":"act2_shadow","name":"索姆大陵墓","worldbookId":"WB-LOC-A2-GAUNTLET","aliases":["索姆大陵墓","大陵墓","索姆大陵墓入口","索姆家族陵墓","索姆大陵墓·壁画门"],"x":40,"y":47,"neighbors":[],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"索姆大陵墓","travelAction":"我前往索姆大陵墓，先确认路况并留意队伍的安全。"},{"id":"a2_gauntlet","layer":"act2_shadow","name":"莎尔试炼场","worldbookId":"WB-LOC-A2-GAUNTLET","aliases":["莎尔试炼场","莎尔神殿","莎尔试炼","莎尔试炼·银蓝水池","莎尔试炼场·银蓝水池","寂静图书馆","莎尔试炼场·寂静图书馆","神殿西侧密室","莎尔神殿东翼"],"x":48,"y":43,"neighbors":[],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"莎尔试炼场","travelAction":"我前往莎尔试炼场，先确认路况并留意队伍的安全。"},{"id":"a2_shadowfell","layer":"act2_shadow","name":"堕影冥界","worldbookId":"WB-LOC-A2-GAUNTLET","aliases":["堕影冥界","暗影之地·牢笼祭坛","堕影冥界·暗夜之歌祭坛","影界祭坛","堕影冥界祭坛"],"x":53,"y":33,"neighbors":[],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"堕影冥界","travelAction":"我前往堕影冥界，先确认路况并留意队伍的安全。"},{"id":"a2_rooftop","layer":"act2_shadow","name":"月出之塔屋顶","worldbookId":"WB-LOC-A2-ASSAULT","aliases":["月出之塔屋顶","塔顶","月出塔顶","月出之塔·屋顶","月出之塔塔顶","月出之塔屋顶·血肉裂口"],"x":30,"y":74,"neighbors":[],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"月出之塔屋顶","travelAction":"我前往月出之塔屋顶，先确认路况并留意队伍的安全。"},{"id":"a2_colony","layer":"act2_shadow","name":"夺心魔殖民地","worldbookId":"WB-LOC-A2-COLONY","aliases":["夺心魔殖民地","殖民地","月出塔底血肉深渊","夺心魔殖民地·血肉深渊","夺心魔殖民地·神经囚舱区","夺心魔殖民地·骨坛","深渊骨坛","夺心魔殖民地骨坛","夺心魔殖民地神经囚舱区"],"x":40,"y":89,"neighbors":[],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"夺心魔殖民地","travelAction":"我前往夺心魔殖民地，先确认路况并留意队伍的安全。"},{"id":"a2_exit","layer":"act2_shadow","name":"通往博德之门的官道","worldbookId":"WB-END-A2-HANDOFF","aliases":["通往博德之门的官道","博德之门官道","月出之塔西侧大道","月出之塔西侧官道","幽影诅咒之地·西侧边界","幽影诅咒之地西侧边界","第二幕西侧出口"],"x":15,"y":66,"neighbors":[],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"通往博德之门的官道","travelAction":"我前往通往博德之门的官道，先确认路况并留意队伍的安全。"},{"id":"a3_rivington","layer":"act3_rivington","name":"利文顿","worldbookId":"WB-END-A2-HANDOFF","aliases":["利文顿","利文顿前哨","利文顿前哨营地","利文顿·前哨营地","龙息路口","利文顿入口"],"x":40,"y":48,"neighbors":[],"heardHint":"标注来自已经听到或查实的消息。","visitedSummary":"利文顿","travelAction":"我前往利文顿，先确认路况并留意队伍的安全。"}];
const fullEdges=[["a2_reithwin",{"to":"a2_house_healing","travelTime":"穿巷至治疗院","crossLayer":false,"openCondition":"穿巷至治疗院，以现场为准。","needs":"deep"}],["a2_house_healing",{"to":"a2_reithwin","travelTime":"折返旧镇","crossLayer":false,"openCondition":"折返旧镇，以现场为准。","needs":"deep"}],["a2_reithwin",{"to":"a2_waning_moon","travelTime":"深入残月酒馆","crossLayer":false,"openCondition":"深入残月酒馆，以现场为准。","needs":"deep"}],["a2_waning_moon",{"to":"a2_reithwin","travelTime":"折返旧镇","crossLayer":false,"openCondition":"折返旧镇，以现场为准。","needs":"deep"}],["a2_reithwin",{"to":"a2_tollhouse","travelTime":"前往征收所","crossLayer":false,"openCondition":"前往征收所，以现场为准。","needs":"deep"}],["a2_tollhouse",{"to":"a2_reithwin","travelTime":"折返旧镇","crossLayer":false,"openCondition":"折返旧镇，以现场为准。","needs":"deep"}],["a2_inn",{"to":"a2_lakeside","travelTime":"沿旅店湖岸查看","crossLayer":false,"openCondition":"沿旅店湖岸查看，以现场为准。","needs":"shore"}],["a2_lakeside",{"to":"a2_inn","travelTime":"沿湖岸返回旅店","crossLayer":false,"openCondition":"沿湖岸返回旅店，以现场为准。","needs":"shallow"}],["a2_reithwin",{"to":"a2_oliver","travelTime":"查探阴郁小屋","crossLayer":false,"openCondition":"查探阴郁小屋，以现场为准。","needs":"deep"}],["a2_oliver",{"to":"a2_reithwin","travelTime":"折返旧镇","crossLayer":false,"openCondition":"折返旧镇，以现场为准。","needs":"deep"}],["a2_reithwin",{"to":"a2_mausoleum","travelTime":"沿荒冢路到大陵墓","crossLayer":false,"openCondition":"沿荒冢路到大陵墓，以现场为准。","needs":"deep"}],["a2_mausoleum",{"to":"a2_reithwin","travelTime":"退回雷文斯","crossLayer":false,"openCondition":"退回雷文斯，以现场为准。","needs":"deep"}],["a2_mausoleum",{"to":"a2_gauntlet","travelTime":"沿大陵墓机关暗道下行","crossLayer":false,"openCondition":"沿大陵墓机关暗道下行，以现场为准。","needs":"trial"}],["a2_gauntlet",{"to":"a2_mausoleum","travelTime":"沿壁画门原路返回","crossLayer":false,"openCondition":"沿壁画门原路返回，以现场为准。","needs":"trial-return"}],["a2_gauntlet",{"to":"a2_shadowfell","travelTime":"真正越过银蓝水池","crossLayer":false,"openCondition":"不可逆；先明确确认入池，正式结算后更新地图。","needs":"story-pool","oneWay":true}],["a2_shadowfell",{"to":"a2_gauntlet","travelTime":"离开堕影冥界","crossLayer":false,"openCondition":"艾琳命运确定后由剧情结算原路返回。","needs":"story-pool-return","oneWay":true}],["a2_moonrise",{"to":"a2_rooftop","travelTime":"沿高塔推进至屋顶","crossLayer":false,"openCondition":"沿高塔推进至屋顶，以现场为准。","needs":"assault"}],["a2_rooftop",{"to":"a2_moonrise","travelTime":"退回月出之塔","crossLayer":false,"openCondition":"退回月出之塔，以现场为准。","needs":"roof-return"}],["a2_rooftop",{"to":"a2_colony","travelTime":"跃入血肉裂口","crossLayer":false,"openCondition":"屋顶战已结算；由剧情确认实际跃入，不可原路退场。","needs":"story-colony","oneWay":true}],["a2_colony",{"to":"a2_moonrise","travelTime":"通过返塔传送门","crossLayer":false,"openCondition":"使徒已败且第一枚耐色石入手，实际穿过返塔门后结算。","needs":"story-return","oneWay":true}],["a2_moonrise",{"to":"a2_exit","travelTime":"沿西行官道至边界","crossLayer":false,"openCondition":"殖民地终战返塔后，沿西行官道前往边界；还未进入第三幕。","needs":"story-road","oneWay":true}],["a2_exit",{"to":"a2_moonrise","travelTime":"回月出之塔战后整备","crossLayer":false,"openCondition":"未真正跨幕时，可沿官道回到月出之塔。","needs":"post-return"}],["a2_exit",{"to":"a3_rivington","travelTime":"真正越过西侧边界","crossLayer":true,"openCondition":"完成第二幕收束；剧情确认走过西侧边界进入利文顿。","needs":"story-third","oneWay":true}]];
fullEdges.push(["a2_moonrise",{"to":"a2_colony","travelTime":"由大厅沿神经通道进入","crossLayer":false,"openCondition":"仅交付艾琳分支，由剧情核实护送或触手卷入后结算；不可选普通通行。","needs":"story-hall-colony","oneWay":true}]);
const extraAliases={"a2_moonrise":["月出之塔·战后大厅","月出之塔战后大厅","月出之塔·大殿","月出塔·主厅","月出之塔大殿","月出之塔接见厅","月出之塔·接见厅","审判大厅","月出之塔审判大厅","月出之塔·审判大厅","月出之塔门厅","月出之塔巴尔萨泽密室","月出之塔·巴尔萨泽密室","月出之塔·巴尔萨泽房间","主厅","接见厅","巴尔萨泽密室","巴尔萨泽房间"]};
const alpha4Layers=[{"id":"act3_rivington","title":"第三幕 · 利文顿","shortTitle":"利文顿","subtitle":"博德之门外围","act":"第三幕"},{"id":"act3_wyrm","title":"第三幕 · 飞龙关","shortTitle":"飞龙关","subtitle":"桥区与盘查","act":"第三幕"},{"id":"act3_lower","title":"第三幕 · 下城区","shortTitle":"下城区","subtitle":"下城区街道、商业与港区","act":"第三幕"},{"id":"act3_upper","title":"第三幕 · 上城区","shortTitle":"上城区","subtitle":"内城门、宽广场、议会与贵族街","act":"第三幕"},{"id":"act3_under","title":"第三幕 · 城市地下区域","shortTitle":"城市地下区域","subtitle":"下水道、隐蔽通路与地下地点","act":"第三幕"},{"id":"act3_endgame","title":"第三幕 · 终局","shortTitle":"终局","subtitle":"终局阶段记录","act":"第三幕"}];
const alpha4Nodes=[{"id":"a3_rivington","layer":"act3_rivington","name":"利文顿","worldbookId":"","aliases":["利文顿","利文顿前哨","利文顿前哨营地","利文顿·前哨营地","龙息路口","利文顿入口","瑞文顿","利文顿（村镇主路与营地）"],"x":8,"y":56.00000000000001,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}],"heardHint":"按实际见闻登记。","visitedSummary":"利文顿","travelAction":"我前往利文顿，按现场情况决定如何通行。","sourceIds":["LOC-RIV-01"]},{"id":"a3_rivington_road","layer":"act3_rivington","name":"利文顿村道","worldbookId":"","aliases":["利文顿村道","利文顿·村道","利文顿大道","利文顿主路","利文顿街道","利文顿主干道","村镇主路"],"x":22,"y":52,"neighbors":[{"to":"a3_rivington","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_rivington_refugees","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_open_hand","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrm_checkpoint","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_circus","travelTime":"依实际行程","crossLayer":false,"openCondition":"须按马戏团入口实况通行。"},{"to":"a3_barn","travelTime":"依实际行程","crossLayer":false,"openCondition":"先处理谷仓守备，再按现场结果进入。"},{"to":"a3_arfurs","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_couriers","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_rivington_shop","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_gur_camp","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}],"heardHint":"按实际见闻登记。","visitedSummary":"利文顿村道","travelAction":"我前往利文顿村道，按现场情况决定如何通行。","sourceIds":["LOC-RIV-01"]},{"id":"a3_rivington_refugees","layer":"act3_rivington","name":"利文顿难民营","worldbookId":"","aliases":["利文顿难民营","利文顿·难民营","利文顿难民区","瑞文顿难民营"],"x":20,"y":80,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}],"heardHint":"按实际见闻登记。","visitedSummary":"利文顿难民营","travelAction":"我前往利文顿难民营，按现场情况决定如何通行。","sourceIds":["LOC-RIV-01"]},{"id":"a3_open_hand","layer":"act3_rivington","name":"开放之手神殿","worldbookId":"","aliases":["开放之手神殿","开掌神殿","慈爱神殿","慈爱之手神殿","开放之手神庙","利文顿·开放之手神殿"],"x":13,"y":32,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_temple_cellar","travelTime":"依实际行程","crossLayer":false,"openCondition":"按神殿内部与厨房活板门实况进入。"},{"to":"a3_circus","travelTime":"依实际行程","crossLayer":false,"openCondition":"须按马戏团入口实况通行。"},{"to":"a3_western_beach","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际通过悬崖小径的结果通行。"}],"heardHint":"按实际见闻登记。","visitedSummary":"开放之手神殿","travelAction":"我前往开放之手神殿，按现场情况决定如何通行。","sourceIds":["LOC-RIV-10"]},{"id":"a3_wyrm_checkpoint","layer":"act3_wyrm","name":"飞龙关盘查口","worldbookId":"","aliases":["飞龙关盘查口","飞龙关·盘查口","飞龙关检查站","南跨桥盘查口","飞龙关南部哨所","南桥哨所","南翼检查点","飞龙关南翼检查点","South Span Checkpoint"],"x":48,"y":53,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrm_crossing","travelTime":"依实际行程","crossLayer":false,"openCondition":"南翼检查点：核实实际放行或越过桥头。","needs":"city-checkpoint","gate":"south"},{"to":"a3_wyrm","travelTime":"依实际行程","crossLayer":false,"openCondition":"不经桥街的直接抵达须有已发生的非常规通行依据。","hidden":true,"needs":"city-checkpoint","gate":"bypass","bypassOnly":true},{"to":"a3_couriers","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_rivington_shop","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}],"heardHint":"按实际见闻登记。","visitedSummary":"飞龙关盘查口","travelAction":"我前往飞龙关盘查口，按现场情况决定如何通行。","sourceIds":["LOC-RIV-15"]},{"id":"a3_wyrm_crossing","layer":"act3_wyrm","name":"飞龙关桥区","worldbookId":"","aliases":["飞龙关桥区","飞龙关·桥区","飞龙关桥街","飞龙关主桥","飞龙关主桥与集市","飞龙关街区","飞龙关桥上街区","Wyrm's Crossing"],"x":61,"y":50,"neighbors":[{"to":"a3_wyrm_checkpoint","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrm","travelTime":"依实际行程","crossLayer":false,"openCondition":"要塞入口独立检查：按实际通行结果进入。","needs":"city-checkpoint","gate":"fortress"},{"to":"a3_fraygo","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_sharess","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_danthelon","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrm_scaffolding","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明外墙脚手架，再按现场结果通行。","hidden":true}],"heardHint":"按实际见闻登记。","visitedSummary":"飞龙关桥区","travelAction":"我前往飞龙关桥区，按现场情况决定如何通行。","sourceIds":["LOC-WYR-01"]},{"id":"a3_wyrm","layer":"act3_wyrm","name":"飞龙关","worldbookId":"","aliases":["飞龙关","飞龙关要塞","飞龙岩要塞","飞龙关·要塞","飞龙岩","飞龙岩要塞·接见厅","飞龙岩要塞接见厅","飞龙岩要塞大厅","飞龙岩要塞行政大厅","Wyrm's Rock Fortress"],"x":77,"y":43,"neighbors":[{"to":"a3_wyrm_checkpoint","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_wyrm_crossing","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_lower","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrm_scaffolding","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_wyrm_prison","travelTime":"依实际行程","crossLayer":false,"openCondition":"监狱独立管制，按现场结果进入。","needs":"city-checkpoint","gate":"prison"}],"heardHint":"按实际见闻登记。","visitedSummary":"飞龙关","travelAction":"我前往飞龙关，按现场情况决定如何通行。","sourceIds":["LOC-WYR-07"]},{"id":"a3_lower","layer":"act3_lower","name":"下城区","worldbookId":"","aliases":["下城区","博德之门·下城区","博德之门下城区","下城区入口","石化蜥蜴门","下城区·石化蜥蜴门","Basilisk Gate","石化蜥蜴门与营房","石化蜥蜴门与焰拳兵营","石化蜥蜴门营房","焰拳兵营"],"x":89,"y":50,"neighbors":[{"to":"a3_wyrm","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_upper","travelTime":"依实际行程","crossLayer":true,"openCondition":"这条直达边仅表示实际穿越内城防线的非常规方式；常规步行经内城门。","hidden":true,"needs":"city-checkpoint","gate":"upper","bypassOnly":true},{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_elfsong","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_gazette","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_inner_gate","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}],"heardHint":"按实际见闻登记。","visitedSummary":"下城区","travelAction":"我前往下城区，按现场情况决定如何通行。","sourceIds":["LOC-LOW-01"]},{"id":"a3_upper","layer":"act3_upper","name":"宽广场","worldbookId":"","aliases":["宽广场","上城区","博德之门·上城区","博德之门上城区","上城宽广场","上城区宽广场","The Wide"],"x":88,"y":31,"neighbors":[{"to":"a3_lower","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_council","travelTime":"依实际行程","crossLayer":false,"openCondition":"这条直达边仅表示实际进入议会厅的非常规方式；常规路径经过议会前庭。","hidden":true,"needs":"city-checkpoint","gate":"council","bypassOnly":true},{"to":"a3_inner_gate","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_council_forecourt","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_watch_citadel","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_hall_of_wonders","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_patriar_street","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_ramazith","travelTime":"依实际行程","crossLayer":false,"openCondition":"上城高塔的入口依现场通行条件，而不是固定等级或同伴资格。","needs":"city-checkpoint","gate":"venue"}],"heardHint":"按实际见闻登记。","visitedSummary":"宽广场","travelAction":"我前往宽广场，按现场情况决定如何通行。","sourceIds":["V2-02"],"dropAliases":["上城区入口"]},{"id":"a3_council","layer":"act3_upper","name":"上城区议会厅","worldbookId":"","aliases":["上城区议会厅","上城区·议会厅","议会厅","高厅议会翼","加冕议会厅","高厅议会厅","上城区加冕议会厅","上城区高厅议会翼"],"x":95,"y":20,"neighbors":[{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_council_forecourt","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_ducal_office","travelTime":"依实际行程","crossLayer":false,"openCondition":"进入议会厅不等于进入公爵办公处。","needs":"city-checkpoint","gate":"ducal-office"}],"heardHint":"按实际见闻登记。","visitedSummary":"上城区议会厅","travelAction":"我前往上城区议会厅，按现场情况决定如何通行。","sourceIds":["V2-02","V2-Q13"]},{"id":"a3_under_city","layer":"act3_under","name":"下城区下水道","worldbookId":"","aliases":["下城区下水道","城市地下区域","博德之门地下区域","城市下水道","地下水道","下城区地下水道","下城区下水道主网","Lower City Sewers"],"x":86,"y":86,"neighbors":[{"to":"a3_lower","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_elfsong_cellar","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_foundry","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_guildhall","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明公会通路，知情不自动等于获准进入。","hidden":true},{"to":"a3_cistern","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_undercity_ruins","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_old_freight_lift","travelTime":"依实际行程","crossLayer":false,"openCondition":"查明旧运货梯的位置，查验设备和替代攀越点。","hidden":true}],"heardHint":"按实际见闻登记。","visitedSummary":"下城区下水道","travelAction":"我前往下城区下水道，按现场情况决定如何通行。","sourceIds":["LOC-SEW-01"]},{"id":"a3_temple_cellar","layer":"act3_rivington","name":"开放之手神殿地窖","worldbookId":"","aliases":["开放之手神殿地窖","慈爱神殿地窖","慈爱神殿地下室","慈爱神殿地下停尸房","开放之手神殿地下室","开放之手神殿地下停尸房","神殿地窖","Open Hand Temple Cellar"],"sourceIds":["LOC-RIV-11"],"heardHint":"按实际见闻登记。","visitedSummary":"开放之手神殿地窖","travelAction":"我前往开放之手神殿地窖，按现场情况决定如何通行。","x":19,"y":17,"neighbors":[{"to":"a3_open_hand","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_temple_caves","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明地下通路，再按现场结果进入。","hidden":true}]},{"id":"a3_temple_caves","layer":"act3_rivington","name":"开放之手神殿地下洞穴","worldbookId":"","aliases":["开放之手神殿地下洞穴","慈爱神殿地下洞穴","慈爱神殿地下密道","开放之手神殿地下密道","慈爱神殿地窖与地下洞穴","神殿地下洞穴","Open Hand Temple Crypt"],"sourceIds":["LOC-RIV-11"],"heardHint":"按实际见闻登记。","visitedSummary":"开放之手神殿地下洞穴","travelAction":"我前往开放之手神殿地下洞穴，按现场情况决定如何通行。","x":31,"y":15,"neighbors":[{"to":"a3_temple_cellar","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_western_beach","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明洞穴通往海滩的出口。","hidden":true}]},{"id":"a3_barn","layer":"act3_rivington","name":"征用谷仓","worldbookId":"","aliases":["征用谷仓","利文顿征用谷仓","利文顿·征用谷仓","焰拳征用谷仓","Requisitioned Barn"],"sourceIds":["LOC-RIV-02"],"heardHint":"按实际见闻登记。","visitedSummary":"征用谷仓","travelAction":"我前往征用谷仓，按现场情况决定如何通行。","x":35,"y":64,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_arfurs","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_couriers","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_arfurs","layer":"act3_rivington","name":"阿尔弗格宅邸","worldbookId":"","aliases":["阿尔弗格宅邸","阿福尔宅邸","阿福尔的宅邸","阿尔弗格的宅邸","阿福尔宅邸（含地下室）","Arfur's Mansion"],"sourceIds":["LOC-RIV-03"],"heardHint":"按实际见闻登记。","visitedSummary":"阿尔弗格宅邸","travelAction":"我前往阿尔弗格宅邸，按现场情况决定如何通行。","x":8,"y":76,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_arfurs_cellar","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明宅内地下室入口，再按现场结果进入。","hidden":true},{"to":"a3_barn","travelTime":"依实际行程","crossLayer":false,"openCondition":"先处理谷仓守备，再按现场结果进入。"}]},{"id":"a3_arfurs_cellar","layer":"act3_rivington","name":"阿尔弗格宅邸地下室","worldbookId":"","aliases":["阿尔弗格宅邸地下室","阿福尔宅邸地下室","阿福尔的地下室","阿尔弗格的地下室","阿尔弗格的宅邸地下室","阿福尔的宅邸地下室","Arfur's Basement"],"sourceIds":["LOC-RIV-03"],"heardHint":"按实际见闻登记。","visitedSummary":"阿尔弗格宅邸地下室","travelAction":"我前往阿尔弗格宅邸地下室，按现场情况决定如何通行。","x":9,"y":91,"neighbors":[{"to":"a3_arfurs","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_circus","layer":"act3_rivington","name":"末日马戏团","worldbookId":"","aliases":["末日马戏团","利文顿马戏团","利文顿·末日马戏团","Circus of the Last Days"],"sourceIds":["LOC-RIV-12"],"heardHint":"按实际见闻登记。","visitedSummary":"末日马戏团","travelAction":"我前往末日马戏团，按现场情况决定如何通行。","x":6,"y":15,"neighbors":[{"to":"a3_open_hand","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_couriers","layer":"act3_rivington","name":"剑湾信使","worldbookId":"","aliases":["剑湾信使","剑湾信使邮局","剑湾信使（邮局）","剑湾信使局","剑湾信使屋顶","Sword Coast Couriers"],"sourceIds":["LOC-RIV-06"],"heardHint":"按实际见闻登记。","visitedSummary":"剑湾信使","travelAction":"我前往剑湾信使，按现场情况决定如何通行。","x":38,"y":36,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_barn","travelTime":"依实际行程","crossLayer":false,"openCondition":"先处理谷仓守备，再按现场结果进入。"},{"to":"a3_wyrm_checkpoint","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_rivington_shop","layer":"act3_rivington","name":"利文顿杂货铺","worldbookId":"","aliases":["利文顿杂货铺","利文顿铁匠铺","利文顿杂货铺（武器铁匠铺）","利文顿武器铁匠铺","Rivington General"],"sourceIds":["LOC-RIV-04"],"heardHint":"按实际见闻登记。","visitedSummary":"利文顿杂货铺","travelAction":"我前往利文顿杂货铺，按现场情况决定如何通行。","x":44,"y":74,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrm_checkpoint","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_angleiron","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明铁手侏儒的地窖入口。","hidden":true}]},{"id":"a3_western_beach","layer":"act3_rivington","name":"利文顿西侧海滩","worldbookId":"","aliases":["利文顿西侧海滩","利文顿西侧海岸","利文顿碎石海岸","利文顿海岸","碎石海岸","Western Beach"],"sourceIds":["LOC-RIV-14"],"heardHint":"按实际见闻登记。","visitedSummary":"利文顿西侧海滩","travelAction":"我前往利文顿西侧海滩，按现场情况决定如何通行。","x":34,"y":26,"neighbors":[{"to":"a3_open_hand","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_temple_caves","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_wyrm_scaffolding","layer":"act3_wyrm","name":"飞龙关外墙脚手架","worldbookId":"","aliases":["飞龙关外墙脚手架","飞龙关外墙","飞龙关外墙与脚手架绕行通道","飞龙岩外墙脚手架","飞龙关·外墙脚手架"],"sourceIds":["LOC-WYR-06"],"heardHint":"按实际见闻登记。","visitedSummary":"飞龙关外墙脚手架","travelAction":"我前往飞龙关外墙脚手架，按现场情况决定如何通行。","x":57.99999999999999,"y":84,"neighbors":[{"to":"a3_wyrm_crossing","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_wyrm","travelTime":"依实际行程","crossLayer":false,"openCondition":"这是外墙绕行，不等于正门放行。","hidden":true,"needs":"city-checkpoint","gate":"bypass"},{"to":"a3_wyrm_prison","travelTime":"依实际行程","crossLayer":false,"openCondition":"由侧门潜入或按其他实际结果进入。","hidden":true,"needs":"city-checkpoint","gate":"bypass"}]},{"id":"a3_fraygo","layer":"act3_wyrm","name":"弗雷戈招待所","worldbookId":"","aliases":["弗雷戈招待所","弗莱戈旅馆","弗雷戈旅馆","弗莱戈招待所","弗雷戈招待所（三层含暗室）","Fraygo's Flophouse"],"sourceIds":["LOC-WYR-03"],"heardHint":"按实际见闻登记。","visitedSummary":"弗雷戈招待所","travelAction":"我前往弗雷戈招待所，按现场情况决定如何通行。","x":54,"y":19,"neighbors":[{"to":"a3_wyrm_crossing","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_sharess","layer":"act3_wyrm","name":"夏芮丝的爱抚","worldbookId":"","aliases":["夏芮丝的爱抚","夏芮丝爱抚","夏芮丝的爱抚·大厅","夏芮丝的爱抚·包厢","Sharess' Caress"],"sourceIds":["LOC-WYR-04"],"heardHint":"按实际见闻登记。","visitedSummary":"夏芮丝的爱抚","travelAction":"我前往夏芮丝的爱抚，按现场情况决定如何通行。","x":68,"y":20,"neighbors":[{"to":"a3_wyrm_crossing","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_danthelon","layer":"act3_wyrm","name":"丹瑟隆的舞斧","worldbookId":"","aliases":["丹瑟隆的舞斧","丹瑟隆的飞斧","丹瑟隆舞斧","丹瑟隆飞斧","Danthelon's Dancing Axe"],"sourceIds":["LOC-WYR-02"],"heardHint":"按实际见闻登记。","visitedSummary":"丹瑟隆的舞斧","travelAction":"我前往丹瑟隆的舞斧，按现场情况决定如何通行。","x":56.99999999999999,"y":32,"neighbors":[{"to":"a3_wyrm_crossing","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_wyrm_prison","layer":"act3_wyrm","name":"飞龙岩监狱","worldbookId":"","aliases":["飞龙岩监狱","飞龙关监狱","飞龙岩地牢","飞龙岩要塞监狱","飞龙岩要塞地牢","Wyrm's Rock Prison"],"sourceIds":["LOC-WYR-09"],"heardHint":"按实际见闻登记。","visitedSummary":"飞龙岩监狱","travelAction":"我前往飞龙岩监狱，按现场情况决定如何通行。","x":72,"y":74,"neighbors":[{"to":"a3_wyrm_scaffolding","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_wyrm","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wyrmway","travelTime":"依实际行程","crossLayer":false,"openCondition":"确认飞龙岩监狱深处的隐蔽通道；获悉传闻不等于进入。","hidden":true}]},{"id":"a3_gur_camp","layer":"act3_rivington","name":"古尔营地","sourceIds":["LOC-RIV-07"],"worldbookId":"","aliases":["古尔营地","古尔人营地","利文顿古尔营地","Gur Camp"],"heardHint":"按实际见闻登记。","visitedSummary":"古尔营地","travelAction":"我前往古尔营地，按现场情况决定如何通行。","x":43,"y":89,"neighbors":[{"to":"a3_rivington_road","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_angleiron","layer":"act3_rivington","name":"角铁地窖","sourceIds":["LOC-RIV-05"],"worldbookId":"","aliases":["角铁地窖","角铁的地窖","铁手侏儒地窖","Angleiron’s Cellar"],"heardHint":"按实际见闻登记。","visitedSummary":"角铁地窖","travelAction":"我前往角铁地窖，按现场情况决定如何通行。","x":47,"y":70,"neighbors":[{"to":"a3_rivington_shop","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_wyrmway","layer":"act3_wyrm","name":"巨龙通道","sourceIds":["LOC-WYR-10"],"worldbookId":"","aliases":["巨龙通道","飞龙之路","安苏试炼","The Wyrmway"],"heardHint":"按实际见闻登记。","visitedSummary":"巨龙通道","travelAction":"我前往巨龙通道，按现场情况决定如何通行。","x":84,"y":77,"neighbors":[{"to":"a3_wyrm_prison","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_ansur","travelTime":"依实际行程","crossLayer":true,"openCondition":"按已经找到的通路及现场试炼或其他合理方式实际抵达。","needs":"city-checkpoint","gate":"venue"}]},{"id":"a3_lower_market","layer":"act3_lower","name":"下城街市","sourceIds":["V2-02"],"worldbookId":"","aliases":["下城街市","下城区街市","下城区街道","下城区日常","下城区商业区","下城商业区","下城商业街","下城街道","博德之门街道","下城街区"],"heardHint":"按实际见闻登记。","visitedSummary":"下城街市","travelAction":"我前往下城街市，按现场情况决定如何通行。","x":82,"y":54,"neighbors":[{"to":"a3_lower","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_elfsong","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_sundries","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_fireworks","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_facemakers","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wine_festival","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_bloomridge","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_gazette","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_guildhall","travelTime":"依实际行程","crossLayer":true,"openCondition":"发现地面隐蔽入口后，再按实际结果通行。","hidden":true},{"to":"a3_inner_gate","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_artisan_gate","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_elfsong","layer":"act3_lower","name":"精灵之歌酒馆","sourceIds":["LOC-LOW-02"],"worldbookId":"","aliases":["精灵之歌酒馆","精灵之歌","Elfsong Tavern"],"heardHint":"按实际见闻登记。","visitedSummary":"精灵之歌酒馆","travelAction":"我前往精灵之歌酒馆，按现场情况决定如何通行。","x":85,"y":62,"neighbors":[{"to":"a3_lower","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_elfsong_cellar","travelTime":"依实际行程","crossLayer":true,"openCondition":"先发现酒馆下方通路。","hidden":true},{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_sundries","layer":"act3_lower","name":"巫术杂货店","sourceIds":["LOC-LOW-06"],"worldbookId":"","aliases":["巫术杂货店","巫术杂货店一层","魔法商店","Sorcerous Sundries"],"heardHint":"按实际见闻登记。","visitedSummary":"巫术杂货店","travelAction":"我前往巫术杂货店，按现场情况决定如何通行。","x":80,"y":56.99999999999999,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_ramazith","travelTime":"依实际行程","crossLayer":true,"openCondition":"通过有效入口或传送实际进入塔内；店内未自动进入高塔。","needs":"city-checkpoint","gate":"planar"}]},{"id":"a3_fireworks","layer":"act3_lower","name":"费洛吉尔的烟花店","sourceIds":["LOC-LOW-07"],"worldbookId":"","aliases":["费洛吉尔的烟花店","费洛吉尔烟花店","费洛吉尔烟火店","烟花店","Felogyr's Fireworks"],"heardHint":"按实际见闻登记。","visitedSummary":"费洛吉尔的烟花店","travelAction":"我前往费洛吉尔的烟花店，按现场情况决定如何通行。","x":78,"y":64,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_cemetery","layer":"act3_lower","name":"下城区墓园","sourceIds":["稿3.4"],"worldbookId":"","aliases":["下城区墓园","下城墓园","墓园","下城公墓","下城区公墓"],"heardHint":"按实际见闻登记。","visitedSummary":"下城区墓园","travelAction":"我前往下城区墓园，按现场情况决定如何通行。","x":91,"y":63,"neighbors":[{"to":"a3_bloomridge","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_tombstones","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_house_of_grief","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_bloomridge","layer":"act3_lower","name":"花岭公园","sourceIds":["LOC-LOW-15"],"worldbookId":"","aliases":["花岭公园","布鲁姆里奇公园","Bloomridge Park"],"heardHint":"按实际见闻登记。","visitedSummary":"花岭公园","travelAction":"我前往花岭公园，按现场情况决定如何通行。","x":88,"y":56.00000000000001,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_cemetery","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_north_wall","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_devils_fee","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_gazette","layer":"act3_lower","name":"博德之口报社","sourceIds":["LOC-LOW-04"],"worldbookId":"","aliases":["博德之口报社","博德之口","《博德之口》","Baldur's Mouth Gazette"],"heardHint":"按实际见闻登记。","visitedSummary":"博德之口报社","travelAction":"我前往博德之口报社，按现场情况决定如何通行。","x":90,"y":59,"neighbors":[{"to":"a3_lower","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_grey_harbor","layer":"act3_lower","name":"灰港码头","sourceIds":["LOC-LOW-10"],"worldbookId":"","aliases":["灰港码头","灰港","港口区","下城区港口区","灰色港湾","Grey Harbour Docks"],"heardHint":"按实际见闻登记。","visitedSummary":"灰港码头","travelAction":"我前往灰港码头，按现场情况决定如何通行。","x":74,"y":68,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_fireworks","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_water_queen","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_counting_house","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_flymm_cargo","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_foundry","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":true,"openCondition":"先确认码头的地下通路。","hidden":true}]},{"id":"a3_water_queen","layer":"act3_lower","name":"水女王之家","sourceIds":["LOC-LOW-10"],"worldbookId":"","aliases":["水女王之家","水女王之屋","水之女王之家","Water Queen's House"],"heardHint":"按实际见闻登记。","visitedSummary":"水女王之家","travelAction":"我前往水女王之家，按现场情况决定如何通行。","x":69,"y":71,"neighbors":[{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_counting_house","layer":"act3_lower","name":"会计所","sourceIds":["LOC-LOW-11"],"worldbookId":"","aliases":["会计所","会计事务所","会计所银行","会计所金库","计数之家","The Counting House"],"heardHint":"按实际见闻登记。","visitedSummary":"会计所","travelAction":"我前往会计所，按现场情况决定如何通行。","x":77,"y":70,"neighbors":[{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_cistern","travelTime":"依实际行程","crossLayer":true,"openCondition":"先查明金库附近通往地下的路线。","hidden":true}]},{"id":"a3_flymm_cargo","layer":"act3_lower","name":"弗林姆货运仓库","sourceIds":["LOC-LOW-12"],"worldbookId":"","aliases":["弗林姆货运仓库","弗林姆仓库","弗林姆货舱","弗莱姆货运仓库","弗林姆货仓","弗林姆货运","Flymm Cargo"],"heardHint":"按实际见闻登记。","visitedSummary":"弗林姆货运仓库","travelAction":"我前往弗林姆货运仓库，按现场情况决定如何通行。","x":65,"y":66,"neighbors":[{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_iron_throne","travelTime":"依实际行程","crossLayer":true,"openCondition":"必须实际抵达水下监狱；登艇、警告、掉头和下潜分别对待。","hidden":true,"needs":"city-checkpoint","gate":"submersible"}]},{"id":"a3_foundry","layer":"act3_lower","name":"钢铁卫士铸造厂","sourceIds":["LOC-LOW-13"],"worldbookId":"","aliases":["钢铁卫士铸造厂","钢铁卫士工厂","铸造厂","Steel Watch Foundry"],"heardHint":"按实际见闻登记。","visitedSummary":"钢铁卫士铸造厂","travelAction":"我前往钢铁卫士铸造厂，按现场情况决定如何通行。","x":72,"y":65,"neighbors":[{"to":"a3_grey_harbor","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_foundry_lab","travelTime":"依实际行程","crossLayer":false,"openCondition":"独立内区，按警戒及实际穿越情况裁定。","needs":"city-checkpoint","gate":"venue"},{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":true,"openCondition":"查明厂区检修通道后，按实际行动通行。","hidden":true}]},{"id":"a3_foundry_lab","layer":"act3_lower","name":"钢铁卫士铸造厂实验区","sourceIds":["LOC-LOW-13"],"worldbookId":"","aliases":["钢铁卫士铸造厂实验区","钢铁卫士铸造厂实验室","钢铁卫士铸造厂下层","铸造厂实验区","铸造厂实验室","铸造厂下层"],"heardHint":"按实际见闻登记。","visitedSummary":"钢铁卫士铸造厂实验区","travelAction":"我前往钢铁卫士铸造厂实验区，按现场情况决定如何通行。","x":70,"y":62,"neighbors":[{"to":"a3_foundry","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_tombstones","layer":"act3_lower","name":"坎达洛斯墓碑店","sourceIds":["LOC-LOW-16"],"worldbookId":"","aliases":["坎达洛斯墓碑店","坎达洛斯墓碑","坎达尔哈洛墓碑店","坎达洛的墓碑","Candulhallow's Tombstones"],"heardHint":"按实际见闻登记。","visitedSummary":"坎达洛斯墓碑店","travelAction":"我前往坎达洛斯墓碑店，按现场情况决定如何通行。","x":92,"y":68,"neighbors":[{"to":"a3_cemetery","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_murder_tribunal","travelTime":"依实际行程","crossLayer":true,"openCondition":"按已发现的暗入口和实际行动进入裁判所。","hidden":true}]},{"id":"a3_house_of_grief","layer":"act3_lower","name":"哀伤之邸","sourceIds":["LOC-LOW-17"],"worldbookId":"","aliases":["哀伤之邸","悲伤之邸","悲伤之屋","忧伤之邸","House of Grief"],"heardHint":"按实际见闻登记。","visitedSummary":"哀伤之邸","travelAction":"我前往哀伤之邸，按现场情况决定如何通行。","x":96,"y":63,"neighbors":[{"to":"a3_cemetery","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_sharran_cloister","travelTime":"依实际行程","crossLayer":true,"openCondition":"以实际获得接引、潜行、交涉或其他合理行动进入；不代替影心决定。","needs":"city-checkpoint","gate":"venue"}]},{"id":"a3_devils_fee","layer":"act3_lower","name":"魔鬼的小费","sourceIds":["LOC-LOW-19"],"worldbookId":"","aliases":["魔鬼的小费","魔鬼的小费杂货店","Devil's Fee"],"heardHint":"按实际见闻登记。","visitedSummary":"魔鬼的小费","travelAction":"我前往魔鬼的小费，按现场情况决定如何通行。","x":95,"y":59,"neighbors":[{"to":"a3_bloomridge","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_house_of_hope","travelTime":"依实际行程","crossLayer":true,"openCondition":"先确认阿弗纳斯实际跨界，打听仪式或提到希望之邸不算抵达。","hidden":true,"needs":"city-checkpoint","gate":"planar"}]},{"id":"a3_north_wall","layer":"act3_lower","name":"下城北墙","sourceIds":["V2-Q23"],"worldbookId":"","aliases":["下城北墙","下城区北墙","下城区北侧城墙","下城北侧城墙"],"heardHint":"按实际见闻登记。","visitedSummary":"下城北墙","travelAction":"我前往下城北墙，按现场情况决定如何通行。","x":96,"y":53,"neighbors":[{"to":"a3_bloomridge","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_manor_lane","travelTime":"依实际行程","crossLayer":true,"openCondition":"下城北墙是线索和潜入点；发现通路并实越后才抵达上城后巷。","hidden":true,"needs":"city-checkpoint","gate":"hidden-approach"},{"to":"a3_wall_walk","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_facemakers","layer":"act3_lower","name":"易容精品店","sourceIds":["LOC-LOW-14"],"worldbookId":"","aliases":["易容精品店","易容者精品店","易容师精品店","裁缝店","Facemaker's Boutique"],"heardHint":"按实际见闻登记。","visitedSummary":"易容精品店","travelAction":"我前往易容精品店，按现场情况决定如何通行。","x":91,"y":55.00000000000001,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_wine_festival","layer":"act3_lower","name":"葡萄酒节会场","sourceIds":["稿5.1"],"worldbookId":"","aliases":["葡萄酒节会场","葡萄酒节","下城区品酒会","下城葡萄酒节"],"heardHint":"按实际见闻登记。","visitedSummary":"葡萄酒节会场","travelAction":"我前往葡萄酒节会场，按现场情况决定如何通行。","x":87,"y":67,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_inner_gate","layer":"act3_upper","name":"上城区内城门","sourceIds":["V2-02"],"worldbookId":"","aliases":["上城区内城门","内城门","上城内城门","上城城门","上城区入口","Inner City Gate","博德之门内城门","博德之门（内城门）"],"heardHint":"按实际见闻登记。","visitedSummary":"上城区内城门","travelAction":"我前往上城区内城门，按现场情况决定如何通行。","x":88,"y":39,"neighbors":[{"to":"a3_lower","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"内城门通行只获得进入街区的机会；正常查验、交涉及其他合理手段皆可。","needs":"city-checkpoint","gate":"upper"},{"to":"a3_council_forecourt","travelTime":"依实际行程","crossLayer":false,"openCondition":"从内城门进入公开前庭须实际通过；不是进入议会厅。","needs":"city-checkpoint","gate":"upper"},{"to":"a3_artisan_gate","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_council_forecourt","layer":"act3_upper","name":"议会前庭","sourceIds":["V2-02"],"worldbookId":"","aliases":["议会前庭","上城区议会前庭","高厅前庭"],"heardHint":"按实际见闻登记。","visitedSummary":"议会前庭","travelAction":"我前往议会前庭，按现场情况决定如何通行。","x":92,"y":25,"neighbors":[{"to":"a3_inner_gate","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_council","travelTime":"依实际行程","crossLayer":false,"openCondition":"按现场状态查看开放旁听、邀请、调查许可、潜入或其他真实抵达。入城并不包含旁听许可。","needs":"city-checkpoint","gate":"council"},{"to":"a3_ducal_office","travelTime":"依实际行程","crossLayer":false,"openCondition":"办公处独立进出：预约、查卷、潜入与私人会面按实际结果裁定。","needs":"city-checkpoint","gate":"ducal-office"}]},{"id":"a3_ducal_office","layer":"act3_upper","name":"公爵办公处","sourceIds":["V2-Q13"],"worldbookId":"","aliases":["公爵办公处","上城区公爵办公处","上城区戈塔什办公室","戈塔什办公室","大公爵办公室","公爵办公室"],"heardHint":"按实际见闻登记。","visitedSummary":"公爵办公处","travelAction":"我前往公爵办公处，按现场情况决定如何通行。","x":97,"y":16,"neighbors":[{"to":"a3_council_forecourt","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_council","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_watch_citadel","layer":"act3_upper","name":"守望者堡垒","sourceIds":["V2-02"],"worldbookId":"","aliases":["守望者堡垒","守望者城堡","上城区守望者堡垒","Watch Citadel"],"heardHint":"按实际见闻登记。","visitedSummary":"守望者堡垒","travelAction":"我前往守望者堡垒，按现场情况决定如何通行。","x":79,"y":20,"neighbors":[{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_wall_walk","travelTime":"依实际行程","crossLayer":false,"openCondition":"经开放巡道、获得守卫相助或以实际合理行动进入。","needs":"city-checkpoint","gate":"venue"}]},{"id":"a3_wall_walk","layer":"act3_upper","name":"城墙巡道","sourceIds":["V2-02"],"worldbookId":"","aliases":["城墙巡道","上城区城墙巡道","守望者城墙巡道"],"heardHint":"按实际见闻登记。","visitedSummary":"城墙巡道","travelAction":"我前往城墙巡道，按现场情况决定如何通行。","x":84,"y":17,"neighbors":[{"to":"a3_watch_citadel","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_north_wall","travelTime":"依实际行程","crossLayer":true,"openCondition":"依实际走过城墙巡道、合适落脚点和可用出口确认。","hidden":true,"needs":"city-checkpoint","gate":"hidden-approach"}]},{"id":"a3_hall_of_wonders","layer":"act3_upper","name":"万奇高堂","sourceIds":["V2-02"],"worldbookId":"","aliases":["万奇高堂","万奇大厅","奇迹大厅","Hall of Wonders","贡德主神殿","High House of Wonders"],"heardHint":"按实际见闻登记。","visitedSummary":"万奇高堂","travelAction":"我前往万奇高堂，按现场情况决定如何通行。","x":82,"y":35,"neighbors":[{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_artisan_gate","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_artisan_gate","layer":"act3_upper","name":"工匠侧门","sourceIds":["V2-02"],"worldbookId":"","aliases":["工匠侧门","上城区工匠侧门","万奇高堂侧门"],"heardHint":"按实际见闻登记。","visitedSummary":"工匠侧门","travelAction":"我前往工匠侧门，按现场情况决定如何通行。","x":82,"y":43,"neighbors":[{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_inner_gate","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_hall_of_wonders","travelTime":"依实际行程","crossLayer":false,"openCondition":"工匠差事、邀请、交涉、获悉出口及其他合理方式均由现场裁定。","needs":"city-checkpoint","gate":"upper"}]},{"id":"a3_patriar_street","layer":"act3_upper","name":"帕特里亚贵族宅邸街","sourceIds":["V2-02"],"worldbookId":"","aliases":["帕特里亚贵族宅邸街","贵族宅邸街","帕特里亚宅邸街","上城区贵族区","上城区贵族宅邸","上城贵族宅邸街","庄园生区","帕特里亚贵族住宅区","Manorborn"],"heardHint":"按实际见闻登记。","visitedSummary":"帕特里亚贵族宅邸街","travelAction":"我前往帕特里亚贵族宅邸街，按现场情况决定如何通行。","x":92,"y":33,"neighbors":[{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_cazador_palace","travelTime":"依实际行程","crossLayer":false,"openCondition":"宅邸有别于公开街道；做客、调查、潜入、强攻或其他实际结果皆可。","needs":"city-checkpoint","gate":"venue"},{"to":"a3_manor_lane","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明贵族宅邸的后巷。","hidden":true}]},{"id":"a3_cazador_palace","layer":"act3_upper","name":"卡扎多尔宫殿","sourceIds":["V2-Q23"],"worldbookId":"","aliases":["卡扎多尔宫殿","卡扎多尔的宫殿","萨尔庄园","扎尔宅邸","扎尔宫殿","吸血鬼宫殿","卡扎多尔宅邸","Szarr Palace","扎尔庄园"],"heardHint":"按实际见闻登记。","visitedSummary":"卡扎多尔宫殿","travelAction":"我前往卡扎多尔宫殿，按现场情况决定如何通行。","x":98,"y":28.999999999999996,"neighbors":[{"to":"a3_patriar_street","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_cazador_ritual","travelTime":"依实际行程","crossLayer":false,"openCondition":"先找到宫殿地下通路，实际抵达才发现仪式区域。","hidden":true},{"to":"a3_manor_lane","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_manor_lane","layer":"act3_upper","name":"庄园后巷","sourceIds":["V2-02"],"worldbookId":"","aliases":["庄园后巷","上城区庄园后巷","贵族宅邸后巷","上城庄园后巷"],"heardHint":"按实际见闻登记。","visitedSummary":"庄园后巷","travelAction":"我前往庄园后巷，按现场情况决定如何通行。","x":97,"y":38,"neighbors":[{"to":"a3_patriar_street","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_cazador_palace","travelTime":"依实际行程","crossLayer":false,"openCondition":"先发现庄园后巷的仆役通道。","hidden":true},{"to":"a3_old_freight_lift","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_north_wall","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_ramazith","layer":"act3_upper","name":"拉玛吉斯高塔","sourceIds":["LOC-LOW-06"],"worldbookId":"","aliases":["拉玛吉斯高塔","拉玛吉斯塔","Ramazith’s Tower"],"heardHint":"按实际见闻登记。","visitedSummary":"拉玛吉斯高塔","travelAction":"我前往拉玛吉斯高塔，按现场情况决定如何通行。","x":88,"y":11,"neighbors":[{"to":"a3_upper","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_sundries","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_high_hall_muster","layer":"act3_upper","name":"高厅战时集结处","sourceIds":["V2-Q26"],"worldbookId":"","aliases":["高厅战时集结处","战时高厅集结处","高厅集结处"],"heardHint":"按实际见闻登记。","visitedSummary":"高厅战时集结处","travelAction":"我前往高厅战时集结处，按现场情况决定如何通行。","phase":"endgame-only","x":92,"y":11,"neighbors":[],"terminalStage":"战时上城区","terminalImplemented":true},{"id":"a3_old_freight_lift","layer":"act3_under","name":"旧运货梯","sourceIds":["V2-02"],"worldbookId":"","aliases":["旧运货梯","地下旧运货梯","旧货梯","上城旧运货梯"],"heardHint":"按实际见闻登记。","visitedSummary":"旧运货梯","travelAction":"我前往旧运货梯，按现场情况决定如何通行。","x":81,"y":80,"neighbors":[{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_manor_lane","travelTime":"依实际行程","crossLayer":true,"openCondition":"先确认升降机或替代路线，查验完好情况后现场裁定。","hidden":true,"needs":"city-checkpoint","gate":"hidden-approach"}]},{"id":"a3_cazador_ritual","layer":"act3_upper","name":"卡扎多尔宫殿仪式地下室","sourceIds":["V2-Q23"],"worldbookId":"","aliases":["卡扎多尔宫殿仪式地下室","卡扎多尔仪式地下室","卡扎多尔地牢","宫殿仪式地下室","扎尔宅邸地牢","卡扎多尔飞升仪式场","卡扎多尔的飞升祭坛","卡扎多尔宫殿地下仪式厅","扎尔宅邸地下仪式厅"],"heardHint":"按实际见闻登记。","visitedSummary":"卡扎多尔宫殿仪式地下室","travelAction":"我前往卡扎多尔宫殿仪式地下室，按现场情况决定如何通行。","parentId":"a3_cazador_palace","subArea":"underground","x":98,"y":78,"neighbors":[{"to":"a3_cazador_palace","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_elfsong_cellar","layer":"act3_under","name":"精灵之歌地下室","sourceIds":["LOC-LOW-02"],"worldbookId":"","aliases":["精灵之歌地下室","精灵之歌酒馆地窖","精灵之歌酒馆地下室","君主旧居","皇帝旧居"],"heardHint":"按实际见闻登记。","visitedSummary":"精灵之歌地下室","travelAction":"我前往精灵之歌地下室，按现场情况决定如何通行。","x":87,"y":76,"neighbors":[{"to":"a3_elfsong","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明地下通路，实际进入后才登记。","hidden":true}]},{"id":"a3_iron_throne","layer":"act3_under","name":"钢铁王座","sourceIds":["LOC-LOW-12"],"worldbookId":"","aliases":["钢铁王座","铁王座","铁王座水下监狱","钢铁王座水下监狱","水下监狱","Iron Throne"],"heardHint":"按实际见闻登记。","visitedSummary":"钢铁王座","travelAction":"我前往钢铁王座，按现场情况决定如何通行。","x":65,"y":85,"neighbors":[{"to":"a3_flymm_cargo","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_guildhall","layer":"act3_under","name":"公会总部","sourceIds":["LOC-SEW-02"],"worldbookId":"","aliases":["公会总部","盗贼公会总部","盗贼公会","公会大厅","Guildhall"],"heardHint":"按实际见闻登记。","visitedSummary":"公会总部","travelAction":"我前往公会总部，按现场情况决定如何通行。","x":78,"y":89,"neighbors":[{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_lower_market","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_cistern","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明公会通往蓄水池的连接。","hidden":true}]},{"id":"a3_cistern","layer":"act3_under","name":"废弃蓄水池","sourceIds":["LOC-SEW-03"],"worldbookId":"","aliases":["废弃蓄水池","废弃蓄水库","下城区废弃蓄水池","蓄水池","Abandoned Cistern"],"heardHint":"按实际见闻登记。","visitedSummary":"废弃蓄水池","travelAction":"我前往废弃蓄水池，按现场情况决定如何通行。","x":91,"y":87,"neighbors":[{"to":"a3_counting_house","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_guildhall","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_undercity_ruins","travelTime":"依实际行程","crossLayer":false,"openCondition":"先查明蓄水池的地下支路。","hidden":true}]},{"id":"a3_undercity_ruins","layer":"act3_under","name":"地下城遗迹","sourceIds":["LOC-SEW-04"],"worldbookId":"","aliases":["地下城遗迹","下城废墟","地下遗迹","下城遗迹","Undercity Ruins"],"heardHint":"按实际见闻登记。","visitedSummary":"地下城遗迹","travelAction":"我前往地下城遗迹，按现场情况决定如何通行。","x":92,"y":92,"neighbors":[{"to":"a3_under_city","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"},{"to":"a3_cistern","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。","hidden":true},{"to":"a3_bhaal_temple","travelTime":"依实际行程","crossLayer":false,"openCondition":"按门禁、密道、战斗或其他实际场景结果进入；不强制完成裁判所。","needs":"city-checkpoint","gate":"venue"},{"to":"a3_morphic_pool_approach","travelTime":"依实际行程","crossLayer":false,"openCondition":"仅到池前；抵达不自动开启最终战，也不结束自由探索。","needs":"city-checkpoint","gate":"endgame-approach"}]},{"id":"a3_bhaal_temple","layer":"act3_under","name":"巴尔神殿","sourceIds":["LOC-SEW-04"],"worldbookId":"","aliases":["巴尔神殿","巴尔神庙","Temple of Bhaal"],"heardHint":"按实际见闻登记。","visitedSummary":"巴尔神殿","travelAction":"我前往巴尔神殿，按现场情况决定如何通行。","x":98,"y":94,"neighbors":[{"to":"a3_undercity_ruins","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_morphic_pool_approach","layer":"act3_under","name":"变体池前路","sourceIds":["LOC-SEW-05"],"worldbookId":"","aliases":["变体池前路","变身池前路","变体池入口","变身池入口","变体池船坞","变体池方向"],"heardHint":"按实际见闻登记。","visitedSummary":"变体池前路","travelAction":"我前往变体池前路，按现场情况决定如何通行。","phase":"pre-final-approach","x":95,"y":97,"neighbors":[{"to":"a3_undercity_ruins","travelTime":"依实际行程","crossLayer":false,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_murder_tribunal","layer":"act3_under","name":"巴尔谋杀裁判所","sourceIds":["LOC-LOW-16"],"worldbookId":"","aliases":["巴尔谋杀裁判所","谋杀裁判所","谋杀法庭","Murder Tribunal"],"heardHint":"按实际见闻登记。","visitedSummary":"巴尔谋杀裁判所","travelAction":"我前往巴尔谋杀裁判所，按现场情况决定如何通行。","x":97,"y":83,"neighbors":[{"to":"a3_tombstones","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_sharran_cloister","layer":"act3_under","name":"哀伤之邸暗影回廊","sourceIds":["LOC-LOW-17"],"worldbookId":"","aliases":["哀伤之邸暗影回廊","悲伤之邸地下室","莎尔修道院","暗影回廊","悲伤之邸暗影回廊","Cloister of Sombre Embrace"],"heardHint":"按实际见闻登记。","visitedSummary":"哀伤之邸暗影回廊","travelAction":"我前往哀伤之邸暗影回廊，按现场情况决定如何通行。","x":98,"y":67,"neighbors":[{"to":"a3_house_of_grief","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_house_of_hope","layer":"act3_under","name":"希望之邸","sourceIds":["LOC-LOW-19"],"worldbookId":"","aliases":["希望之邸","希望之屋","阿弗纳斯·希望之邸","House of Hope"],"heardHint":"按实际见闻登记。","visitedSummary":"希望之邸","travelAction":"我前往希望之邸，按现场情况决定如何通行。","x":99,"y":72,"neighbors":[{"to":"a3_devils_fee","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。","hidden":true}]},{"id":"a3_ansur","layer":"act3_under","name":"巨龙密室","sourceIds":["LOC-WYR-10"],"worldbookId":"","aliases":["巨龙密室","安苏巢穴","安苏密室","巨龙安苏密室","Dragon's Sanctum"],"heardHint":"按实际见闻登记。","visitedSummary":"巨龙密室","travelAction":"我前往巨龙密室，按现场情况决定如何通行。","x":76,"y":83,"neighbors":[{"to":"a3_wyrmway","travelTime":"依实际行程","crossLayer":true,"openCondition":"按实际查明且可返回的路线行进。"}]},{"id":"a3_morphic_pool","layer":"act3_under","name":"变体池","aliases":["变体池","变身池","变体池内","变体池水域"],"phase":"endgame-only","terminalStage":"终局已启程","terminalImplemented":true,"x":50,"y":50,"neighbors":[],"worldbookId":"","heardHint":"","visitedSummary":"变体池","travelAction":"","sourceIds":["Endgame-1"]},{"id":"a3_endgame_astral","layer":"act3_endgame","name":"终局星界棱镜","aliases":["终局星界棱镜","终局星界","终局棱镜","变体池后的星界棱镜"],"phase":"endgame-only","terminalStage":"星界抉择","terminalImplemented":true,"x":50,"y":50,"neighbors":[],"worldbookId":"","heardHint":"","visitedSummary":"终局星界棱镜","travelAction":"","sourceIds":["Endgame-1"]},{"id":"a3_endgame_brain","layer":"act3_endgame","name":"终脑决战场","aliases":["终脑决战场","终脑决战","终脑顶端","耐色脑顶端"],"phase":"endgame-only","terminalStage":"最终决战","terminalImplemented":true,"x":50,"y":50,"neighbors":[],"worldbookId":"","heardHint":"","visitedSummary":"终脑决战场","travelAction":"","sourceIds":["Endgame-1"]},{"id":"a3_endgame_docks","layer":"act3_lower","name":"终局码头","aliases":["终局码头","码头余波","终战后的灰港码头","终战后的码头"],"phase":"endgame-only","terminalStage":"码头余波","terminalImplemented":true,"x":50,"y":50,"neighbors":[],"worldbookId":"","heardHint":"","visitedSummary":"终局码头","travelAction":"","sourceIds":["Endgame-1"]},{"id":"a3_endgame_reunion","layer":"act3_endgame","name":"守墓人重逢营地","aliases":["守墓人重逢营地","六个月后重逢营地","半年后重逢营地"],"phase":"endgame-only","terminalStage":"半年聚会","terminalImplemented":true,"x":62,"y":69,"neighbors":[],"worldbookId":"","heardHint":"","visitedSummary":"守墓人重逢营地","travelAction":"","sourceIds":["Neon-18"]}];
configureAct1Map({...mapCopy,layers:[...mapCopy.layers,act2MapLayer,...alpha4Layers],nodes:[...mapCopy.nodes.map(node=>{const edge=openingCrossroads.find(([id])=>id===node.id)?.[1];return edge?{...node,neighbors:[...node.neighbors,edge],actExitBoundary:edge.openCondition}:node;}),...openingNodes,...fullNodes.filter(n=>n.id!=="a3_rivington"),...alpha4Nodes].map(n=>({...n,aliases:[...(n.aliases??[]),...(extraAliases[n.id]??[])],neighbors:[...n.neighbors,...fullEdges.filter(([id])=>id===n.id).map(([,e])=>e)]}))});
if (typeof raceCatalog !== 'undefined') configureRaceCatalog(raceCatalog);
if (document.createElement) {
  const portraitTarget=document.getElementById('hud-world');
  if(portraitTarget) {bg3Portrait.migrate(host);const sync=bg3Portrait.mountControl(document,portraitTarget,portraits['影心']);bg3Portrait.listen(()=>{sync();if(!disposed)render();},handlers.signal);}
  mountLevelWorkshop();
  mountAdventure();

}
window.parent.addEventListener('bg3:act2-npc-portraits-ready',()=>{if(!disposed)render();},{signal:handlers.signal});
window.parent.addEventListener('bg3-journal-prefs',()=>{if(!disposed&&act2NpcView)render();},{signal:handlers.signal});
render();
loadControls();

}