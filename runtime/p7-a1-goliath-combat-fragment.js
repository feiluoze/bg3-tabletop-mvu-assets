/* 2024 Giant Ancestry: inside the actual BG3Combat native reducer.
   Persistent resource ownership remains original actor 职业资源; snapshot is authoritative during battle. */
const p7GiantIds=['cloud','fire','frost','hill','stone','storm'];
const p7GiantLabels={cloud:'云巨人 · 瞬间移动',fire:'火巨人 · 火焰灼烧',frost:'霜巨人 · 寒霜侵袭',hill:'山丘巨人 · 击倒',stone:'石巨人 · 岩石耐性',storm:'风暴巨人 · 雷鸣反击'};
const p7GiantResource='p7_giant_ancestry',p7LargeResource='p7_goliath_large';
const p7GiantProne=a=>a.effects.some(e=>e.kind==='prone'&&e.p7GiantProne);
const p7FrostPenalty=a=>a.effects.some(e=>e.kind==='p7_giant_frost')?-10:0;
const p7ActorCreature=a=>!!(a&&!a.ab2Dummy&&!a.hiveAnchor&&!a.domainFormation&&(a.p7GiantCreature===true||a.side==='party'||!!a.creatureType));
const p7HasGiant=(a,k)=>a?.goliath2024===true&&a.goliathAncestry===k&&a.resources[p7GiantResource]>0;
function p7CanGiant(s,a,k,amount=0){
 if(!p7HasGiant(a,k)||!available(s,a)||a.goliathSkipTurn===s.seqTurn)return false;
 if(a.goliathArmed)return true;
 if(a.goliathMode==='auto')return true;
 return a.goliathMode==='lethal'&&k==='stone'&&amount>=a.hp+a.tempHp;
}
function p7SpendGiant(s,a,cost=null){spend(s,a,cost,p7GiantResource);a.goliathArmed=false;say(s,a.name+' · '+p7GiantLabels[a.goliathAncestry]);}
function p7HillLegal(t){return p7ActorCreature(t)&&t.p7GiantSizeKnown===true&&Number.isInteger(t.axSize)&&t.axSize<=3&&standing(t)&&!effect(t,'prone')&&!t.p7GiantProneImmune&&!t.hiveAnchor&&!(t.hiveMR>=1)&&!t.wildOak;}
function p7GiantHit(s,source,target,base){
 if(!source||!standing(target)||base<=0||base>=target.hp+target.tempHp)return null;
 const k=source.goliathAncestry;if(!['fire','frost','hill'].includes(k)||!p7CanGiant(s,source,k))return null;
 if(k==='hill'&&!p7HillLegal(target))return null;
 if(k==='fire'&&target.immunities.includes('fire')&&source.goliathMode==='auto'&&!source.goliathArmed)return null;
 if(k==='hill'){
   // Native conditions and immunities still apply; only spend if the state was actually set.
   addEffect(target,'prone',1,source,null,target,{expires:null,p7GiantProne:true});
   if(!p7GiantProne(target))return null;
   p7SpendGiant(s,source);say(s,target.name+'被击倒；起身需半数移动力');return null;
 }
 p7SpendGiant(s,source);
 if(k==='frost'){
   const prior=p7FrostPenalty(target);addEffect(target,'p7_giant_frost',1,source,null,source,{amount:-10});
   if(!prior&&p7FrostPenalty(target)&&current(s)?.id===target.id)target.economy.move=Math.max(0,target.economy.move-10);
   say(s,target.name+'移动速度减10尺，至'+source.name+'下回合开始；同名效果不叠加');
 }
 return {amount:roll(s,k==='fire'?'1d10':'1d6',p7GiantLabels[k]),type:k==='fire'?'fire':'cold'};
}
function p7GiantStone(s,a,value){
 if(value<=0||!p7CanGiant(s,a,'stone',value)||!a.economy.reaction||wildNoReaction(s,a))return value;
 p7SpendGiant(s,a,'reaction');const n=Math.max(0,roll(s,'1d12','岩石耐性减伤')+(a.abilities?.con??0)),remaining=Math.max(0,value-n);
 say(s,a.name+'减免'+(value-remaining)+'，剩余伤害 '+remaining);return remaining;
}
function p7GiantStorm(s,a,value,src){
 if(value<=0||!p7CanGiant(s,a,'storm',value)||!a.economy.reaction||wildNoReaction(s,a))return false;
 const source=actor(s,typeof src==='string'?src:src?.id);
 if(!p7ActorCreature(source)||!alive(source)||source.id===a.id||dist(a,source)>60)return false;
 p7SpendGiant(s,a,'reaction');damage(s,source,roll(s,'1d8','风暴巨人雷鸣反击'),'thunder',false,a.id);return true;
}
const p7LargeCells=(a,p,force=false)=>force||a?.goliathLargeActive?[p,{x:p.x+1,y:p.y},{x:p.x,y:p.y+1},{x:p.x+1,y:p.y+1}]:[p];
function p7LargeFootprintBlocked(s,p,id,force=false){
 const mover=actor(s,id);
 // Native one-cell behavior is untouched unless an actual Goliath Large Form participates.
 if(!force&&!mover?.goliathLargeActive&&!s.actors.some(x=>x.goliathLargeActive))return false;
 const cells=p7LargeCells(mover,p,force);
 return cells.some(c=>!inside(s,c)||s.grid.obstacles.some(o=>eq(o,c)&&!((mover?.abAltitude||0)>0&&Number.isFinite(o.heightFeet)&&mover.abAltitude>o.heightFeet))||s.actors.some(a=>a.id!==id&&alive(a)&&a.cell&&!a.axShadow&&Math.abs((a.abAltitude||0)-(mover?.abAltitude||0))<5&&p7LargeCells(a,a.cell).some(d=>eq(d,c))));
}
function p7LargeSpace(s,a){
 if(!s.grid||!a.cell)return false;
 return !p7LargeFootprintBlocked(s,a.cell,a.id,true);
}
function p7CloudReason(s,a,center){
 if(!available(s,a)||!p7HasGiant(a,'cloud')||!a.economy.bonus)return '云巨人次数或附赠动作不足';
 if(!s.grid||!a.cell||!inside(s,center))return '须确认可见落点';
 if(effect(a,'blinded')||effect(a,'darkness'))return '无法看见落点';
 if(eq(a.cell,center)||feet(a.cell,center)>30)return '落点必须位于30尺以内';
 if(!sight(s,a.cell,center))return '落点被遮挡';
 if(blocked(s,center,a.id)||p7LargeFootprintBlocked(s,center,a.id))return '落点空间尚未空出';
 if(s.grid.hazards?.some(q=>eq(q,center)&&['dark','darkness','黑暗'].includes(q.light))&&!a.p7GiantDarkvision)return '无法确认黑暗中的落点可见';
 if(effect(a,'infernal_no_teleport')||s.infernal&&a.side==='enemy'&&infActive(s,'decree_lockdown')&&infJurisdiction(s,a))return '当前位置无法传送';
 return '';
}
function p7GiantCloud(s,a,c){
 const center=c.cell,reason=p7CloudReason(s,a,center);assert(!reason,reason);
 p7SpendGiant(s,a,'bonus');const old={...a.cell};a.cell={...center};a.position=center.x*5;change(s,a,'cell',old,a.cell);wildSync(s);zoneMoved(s,a,old);
 for(const h of s.grid.hazards.filter(q=>eq(q,center)&&(!q.groundOnly||!a.abAltitude))){say(s,a.name+'进入'+h.label);if(h.damage&&!wildHazard(s,a,h))damage(s,a,h.damage,h.damageType);}
 say(s,a.name+'瞬移'+feet(old,center)+'尺，不消耗步行移动力、不触发借机攻击');
}
function p7EndLarge(s,a,why='大型形态结束'){
 if(!a.goliathLargeActive)return;
 const size=a.axSize,speed=a.speed;
 a.goliathLargeActive=false;a.goliathLargeSeconds=0;delete a.goliathLargeUntilTurn;
 if(a.axSize===3)a.axSize=Number.isInteger(a.goliathLargeOriginalSize)?a.goliathLargeOriginalSize:2;
 if(a.goliathLargeAppliedSpeed){a.speed=Math.max(0,a.speed-10);a.goliathLargeAppliedSpeed=false;if(current(s)?.id===a.id)a.economy.move=Math.max(0,a.economy.move-10);}
 change(s,a,'axSize',size,a.axSize);change(s,a,'speed',speed,a.speed);say(s,a.name+' · '+why);
}
function p7BeginLarge(s,a){
 assert(a.goliath2024&&a.level>=5&&!a.goliathLargeActive&&a.goliathCanLarge!==false&&a.axSize===2&&a.resources[p7LargeResource]>0&&a.economy.bonus&&available(s,a),'大型形态条件不足');
 assert(p7LargeSpace(s,a),'此处没有足够的实际大型占格空间');
 spend(s,a,'bonus',p7LargeResource);a.goliathLargeOriginalSize=a.axSize;a.goliathLargeActive=true;a.goliathLargeUntilTurn=a.turns+100;a.goliathLargeSeconds=600;
 const old=a.speed;a.axSize=3;a.speed+=10;a.goliathLargeAppliedSpeed=true;a.economy.move+=10;
 change(s,a,'axSize',2,3);change(s,a,'speed',old,a.speed);say(s,a.name+'变为大型（100回合，约10分钟），移动+10尺；不增加力量或攻击骰');
}
function p7LargeTurn(s,a){
 if(!a.goliathLargeActive)return;
 if(a.goliathLargeUntilTurn==null)a.goliathLargeUntilTurn=a.turns+Math.max(1,Math.ceil(Number(a.goliathLargeSeconds||0)/6));
 a.goliathLargeSeconds=Math.max(0,(a.goliathLargeUntilTurn-a.turns)*6);
 if(a.goliathLargeSeconds<=0)p7EndLarge(s,a,'大型形态时间届满');
}
function p7GiantRows(s,a,id,spec){
 const self=(label,reason='')=>({id,label,kind:'free',targets:[a.id],minTargets:1,maxTargets:1,reason});
 const availableReason=!available(s,a)?'当前不能行动':'';
 if(id==='p7_giant_arm'){
   if(!a.goliath2024||!['fire','frost','hill','stone','storm'].includes(a.goliathAncestry))return null;
   return self(a.goliathArmed?'取消已准备的血脉':'下一次符合条件 · '+p7GiantLabels[a.goliathAncestry],availableReason||(!a.goliathArmed&&!a.resources[p7GiantResource]?'本长休次数已用尽':''));
 }
 if(id==='p7_giant_hold'){
   if(!a.goliath2024||a.goliathAncestry==='cloud')return null;
   return self(a.goliathSkipTurn===s.seqTurn?'本回合恢复血脉策略':'本回合保留血脉次数',availableReason);
 }
 if(id==='p7_giant_cloud'){
   if(!a.goliath2024||a.goliathAncestry!=='cloud')return null;
   const reason=availableReason||(!a.resources[p7GiantResource]?'本长休次数已用尽':!a.economy.bonus?'附赠动作已用尽':!s.grid?'需要明确可见空地，旧列表请走剧情裁定':effect(a,'blinded')||effect(a,'darkness')?'无法看见落点':'');
   return {id,label:p7GiantLabels.cloud,kind:'bonus',targets:[],minTargets:0,maxTargets:0,reason};
 }
 if(id==='p7_goliath_large'){
   if(!a.goliath2024||a.level<5||a.goliathLargeActive)return null;
   return {...self('大型形态 · 10分钟',availableReason||(a.goliathCanLarge===false||a.axSize!==2?'其他形态当前生效':!a.resources[p7LargeResource]?'本长休已使用':!a.economy.bonus?'附赠动作已用尽':!p7LargeSpace(s,a)?'此处无法容纳大型生物':'')),kind:'bonus'};
 }
 if(id==='p7_goliath_large_end')return a.goliathLargeActive?self('结束大型形态',availableReason):null;
 if(id==='p7_giant_stand')return p7GiantProne(a)?self('起身 · 消耗半数移动力',availableReason||((a.economy.move??0)<Math.ceil(effectiveSpeed(a)/2)?'剩余移动不足':'')):null;
 return null;
}
function p7GiantSkill(s,a,c,id){
 if(!['p7_giant_arm','p7_giant_hold','p7_giant_cloud','p7_goliath_large','p7_goliath_large_end','p7_giant_stand'].includes(id))return false;
 const row=p7GiantRows(s,a,id);assert(row&&!row.reason,row?.reason||'未获得相应种族能力');
 assert(c.controlSource!=='auto'||id==='p7_giant_stand','托管不能自行设置有限种族能力或消耗大型形态');
 if(id==='p7_giant_cloud')p7GiantCloud(s,a,c);
 else if(id==='p7_goliath_large')p7BeginLarge(s,a);
 else if(id==='p7_goliath_large_end')p7EndLarge(s,a);
 else if(id==='p7_giant_stand'){const n=Math.ceil(effectiveSpeed(a)/2);a.economy.move-=n;a.effects=a.effects.filter(x=>x.kind!=='prone');say(s,a.name+'起身，消耗'+n+'尺移动力');}
 else if(id==='p7_giant_arm'){a.goliathArmed=!a.goliathArmed;say(s,a.name+(a.goliathArmed?'已准备下一次符合条件的血脉能力':'取消血脉准备'));}
 else {a.goliathSkipTurn=a.goliathSkipTurn===s.seqTurn?null:s.seqTurn;say(s,a.name+(a.goliathSkipTurn?'本回合保留血脉次数':'本回合恢复已设置策略'));}
 return true;
}
