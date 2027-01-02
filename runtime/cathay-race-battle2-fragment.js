/* CT 03–05 battle adapter. Exact branch ID; all actions use native economy, dice, target checks. */
function ctBranch(a,id){return ctRace(a)?.subraceId===id}
function ctSecondSpec(a,id){const p=ctRace(a);if(!p||!a.skills.includes(id))return null;
 if(id==='ct_eshin_shadow'){if(!ctBranch(a,'ct_skaven_1')||!ctRemaining(a,'shadow'))return null;const q=SKILLS.misty_step;return q?{...q,label:'艾辛·遁影',level:null,cost:'bonus',range:30,resource:null,upcast:null}:null}
 if(id==='ct_plague_claw'){if(!ctBranch(a,'ct_skaven_3')||!a.ctClaw)return null;return {label:'腐蚀之爪',target:'enemy',cost:'action',attack:'ctClaw',range:5,effects:[]}}
 if(id==='ct_tiger_claw'&&p.tiger&&a.ctTigerClaw)return {label:'虎爪',target:'enemy',cost:'action',attack:'ctTigerClaw',range:5,effects:[]};
 const g=globalThis.BG3CathayRace.grants(a.ctRaw,a.level),m=/^ct2_spell_(.+?)(?:_(empower|free|slot|point))?$/.exec(id);if(!m)return null;
 const base=m[1],mode=m[2],sp=g?.spells?.find(x=>x.id===base);if(!sp)return null;
 let q=SKILLS[base]??(base==='false_life'?{label:'虚假生命',level:1,cost:'action',target:'self',effects:[{kind:'ct_false_life'}]}:base==='enhance_ability'?{label:'增强属性',level:2,cost:'action',target:'ally',range:5,concentration:600,effects:[{kind:'ct_enhance'}]}:null);if(!q)return null;
 const op=ctBranch(a,'ct_skaven_4')&&mode==='empower'?'skryreEmpower':null;
 if(op==='skryreEmpower'&&!ctRemaining(a,'empower')&&a.ctPaidSkill!==id)return null;
 const resource=mode==='slot'?'slot'+(sp.tier??sp.level??1):null;
 return {...q,label:'种族·'+(sp.name??q.label)+(mode==='empower'?'（恐怖十三）':mode==='point'?'（屠宰点）':mode==='free'?'（免费）':mode==='slot'?'（法术位）':''),resource,upcast:mode==='slot'?q.upcast:null,ctSpecial:op?{op,base,mode,tier:sp.tier??q.level??0}:null};
}
function ctSecondPaid(s,a,spec,id){const q=spec.ctSpecial;if(!q)return;a.ctPaidSkill=id;const c={castCommitted:true,slotCommitted:q.mode==='slot',damageCantrip:q.op==='skryreEmpower',spellTier:spec.level};const castId=s.id+':'+s.seq+':'+id;const e=ctApply(a,{type:q.op,spellId:q.base,mode:q.mode,castId},c);assert(e,'震旦种族施法点数或法术来源已失效');if(q.op==='skryreEmpower')a.ctEmpowered={castId,skill:id};globalThis.BG3CathayRaceBridge.refreshUnit(a);}
function ctEshinBefore(s,a,center){if(!ctBranch(a,'ct_skaven_1')||!s.grid||!a.cell||!center)return false;const e=ctApply(a,{type:'eshinShadow',targetPositionId:'cell:'+center.x+':'+center.y},{bonusAvailable:true,visible:sight(s,a.cell,center),empty:!blocked(s,center,a.id),distanceFt:feet(a.cell,center),turnId:String(a.turns)});if(!e)return false;if(a.level>=3)addEffect(a,'invisible',2,a,null,a,{ctEshinShadow:true,c47EndTurn:a.turns+1});say(s,a.name+' · 艾辛遁影');return true}
function ctReveal(a,trigger='attack'){if(!a?.effects)return;if(trigger!=='cast'&&a.ctRaw?.['震旦种族状态']?.effects?.eshinInvisible){ctApply(a,{type:'eshinEndInvisible'},{trigger,nativeConfirmed:true});a.effects=a.effects.filter(e=>!e.ctEshinShadow);}if(trigger==='attack'||trigger==='cast')a.effects=a.effects.filter(e=>!e.ctInvisibility);}
function ctPlaguePoison(s,a,t,p,packets){if(!ctBranch(a,'ct_skaven_3')||p.weapon!=='ctClaw'||!ctRemaining(a,'poison'))return;if(!ctOffer(s,a,'plague_poison','腐蚀之爪命中：是否注入毒血？',[t]))return;const n=a.level>=19?5:a.level>=14?4:a.level>=7?3:2,rolls=Array.from({length:n},()=>roll(s,'1d8','毒血'));const dc=8+globalThis.BG3CathayRace.pb(a.level)+a.abilities.con;const ok=save(s,t,'con',dc,null,0,a,'poisoned');const ef=ctApply(a,{type:'poisonBlood',targetId:t.id,rolls},{clawHit:true,conSavePassed:ok});if(!ef)return;packets.push({type:'poison',value:ef.damage.amount});if(ef.poisoned&&!cvImmune(t,'poisoned'))addEffect(t,'poisoned',2,a,null,a,{c47EndTurn:a.turns+1});say(s,a.name+' · 毒血 '+ef.damage.amount+'毒素；'+(ok?'目标豁免成功':'目标中毒'));}
function ctEmpowerPackets(s,a,t,packets,src,ctx){
 const u=typeof src==='string'?actor(s,src):src,e=u?.ctEmpowered;if(!e||!ctBranch(u,'ct_skaven_4')||!(ctx?.profile?.c16Spell?.skill===e.skill||s.ec3SpellContext?.id===e.skill&&s.ec3SpellContext.owner===u.id))return packets;
 const hit=packets.find(q=>q.amount>0);if(!hit)return packets;
 const q=ctApply(u,{type:'skryreEmpowerHit',castId:e.castId,targetId:t.id},{actualDamage:true,damageType:hit.type,damageAmount:hit.amount});
 return q?[...packets,{type:q.damage.type,amount:q.damage.amount}]:packets;
}
function ctEndBatch(s){if(s.pending||s.beams9||s.missiles9)return;for(const u of s.actors){if(u.ctPaidSkill&&u.c15SlowCast?.run?.id!==u.ctPaidSkill)delete u.ctPaidSkill;}for(const u of s.actors)if(u.ctEmpowered){ctApply(u,{type:'skryreEmpowerEnd',castId:u.ctEmpowered.castId},{castEnded:true});delete u.ctEmpowered;}}
function ctTurnStart(s,a){}
function ctRatOrder(s,init){for(const row of [...init]){const a=actor(s,row.id),o=a?.ctRatOwner&&init.find(q=>q.id===a.ctRatOwner);if(!o)continue;const i=init.indexOf(row);init.splice(i,1);row.value=o.value;init.splice(init.indexOf(o)+1,0,row);}}
