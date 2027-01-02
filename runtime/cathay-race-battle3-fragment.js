/* CT-06-08 native spell/control/explicit irreversible action hooks. */
function ct3is(a,name){return ctRace(a)?.ancestryId===name}
const CT_EYE_MODES={sleep:'睡眠',fear:'恐慌',sick:'患病'};
function ct3Minute(s,a){return Number.isSafeInteger(a.ctMinute)?a.ctMinute+Math.floor((s.round-1)/10):null}
function ct3Focus(a,id){return !!id&&(a.concentrating?.id===id||axList(a).some(x=>x.id===id))}
function ct3Spec(a,id){if(!ctRace(a)||!a.skills.includes(id))return null;
 if(id==='ct_zombie_soul'&&ct3is(a,'ct_jiangshi'))return {label:'灵魂摄入（不可逆，需二次确认）',cost:'action',target:'any',range:5,effects:[{kind:'ct_zombie_soul'}]};
 if(id==='ct_construct_lock'&&ct3is(a,'ct_construct'))return {label:'目标锁定',cost:'bonus',target:'enemy',range:120,effects:[{kind:'ct_construct_lock'}]};
 if(id==='ct_construct_mantis'&&ct3is(a,'ct_construct'))return a.ctAttackActionTurn===a.turns&&a.ctMantis?{label:'螳螂臂',cost:'bonus',target:'enemy',range:5,attack:'ctMantis',effects:[],ctThird:{op:'constructMantis'}}:null;
 if(!ct3is(a,'ct_qingqiu'))return null;
 if(id==='ct_fox_command_nosave')return (ctRemaining(a,'foxCommandNoSave')||a.ctPaidSkill===id)?{...SKILLS.command,label:'摄令（免豁免；已知 CR<3）',resource:null,upcast:null,effects:[{kind:'ct_fox_command_nosave'}],ctThird:{op:'foxCast',base:'command',mode:'commandNoSave'}}:null;
 const eye=/^ct_fox_eye_(start|focus)_(sleep|fear|sick)$/.exec(id);
 if(eye){const start=eye[1]==='start',name=eye[2],state=a.ctRaw['震旦种族状态']?.effects?.eyebite;if(start&&!ctRemaining(a,'foxEyebite')||!start&&(!state||!ct3Focus(a,state.sourceId)))return null;return {label:'摄心目光 · '+CT_EYE_MODES[name]+(start?'（初次）':'（专注续用）'),cost:'action',target:'enemy',range:60,resource:null,...(start?{level:6,concentration:10}:{}),effects:[{kind:'ct_fox_eyebite',mode:CT_EYE_MODES[name],start}],ctThird:{op:'eyebite',start}}}
 const base={ct_fox_command:'command',ct_fox_bless:'bless',ct_fox_image:'srd_grant_major_image'}[id];if(!base)return null;
 const key={command:'foxCommand',srd_grant_major_image:'foxImage'}[base];if(key&&!ctRemaining(a,key)&&a.ctPaidSkill!==id)return null;
 const spell=SKILLS[base]??(base==='srd_grant_major_image'?{label:'强效幻影',level:3,cost:'action',target:'cell',range:120,freeCell:true,gridOnly:true,concentration:100,effects:[{kind:'ct_illusion',duration:100}]}:null);
 if(!spell)return null;return {...spell,label:'青丘·'+({command:'敕令',bless:'祝祷',srd_grant_major_image:'幻景'})[base],resource:null,upcast:null,ctThird:{op:'foxCast',base,mode:'normal'}};
}
function ct3Understands(a,t){const spoken=a.ctLanguages??[],known=t.ctLanguages??[];return spoken.some(x=>known.includes(x))}
function ct3Living(t){return !!t&&!['undead','不死','不死生物','亡灵','construct','构装','构装体','构装生物','object','物件','unknown',''].includes(String(t.creatureType??'').toLowerCase())}
function ct3TargetAllowed(s,a,t,spec){
 const kind=spec?.effects?.[0]?.kind;
 if(kind==='ct_face_tear'||kind==='ct_face_restore'){const f=ctPaper(t);return !!f&&a!==t&&dist(a,t)<=5&&(kind==='ct_face_tear'?f.status==='attached'&&!!ctPaperItem(s,t,f.itemId):!!ctReplacement(s,a,t))}
 if(kind==='ct_ape_pull')return !!t&&a.ctHolding?.id===t.id&&t.ctHanging?.owner===a.id;
 if(kind==='ct_fox_release')return !!t&&t.effects.some(x=>x.ctB3FoxCharm&&x.ctB3FoxCharm===ctB3Form(a)?.sourceId);
 const x=spec?.ctThird,e=spec?.effects?.[0];
 if(e?.kind==='ct_zombie_soul')return !!t&&t!==a&&t.hp===0&&t.status==='down'&&ct3Living(t)&&dist(a,t)<=5;
 if(x?.mode==='normal'&&x.base==='command')return !!t&&alive(t)&&ct3Understands(a,t)&&!effect(t,'deafened')&&!['undead','不死','不死生物'].includes(String(t.creatureType??''));
 if(x?.mode==='commandNoSave'){const cr=t?.ab2CR;return !!t&&alive(t)&&Number.isFinite(cr)&&cr>=0&&cr<3&&ct3Understands(a,t)&&!effect(t,'deafened')&&!['undead','不死','不死生物'].includes(String(t.creatureType??''));}
 if(x?.op==='eyebite'&&!x.start){const q=a.ctRaw?.['震旦种族状态']?.effects?.eyebite;return !!t&&alive(t)&&q&&!q.savedIds?.includes(t.id)&&q.lastTargetTurn!==String(a.turns)&&dist(a,t)<=60&&c8CanSee(s,a,t)}
 return null;
}
function ct3Before(s,a,spec,targets){const e=spec?.effects?.[0],x=spec?.ctThird;if(e?.kind==='ct_zombie_soul'){const t=targets[0];assert(ct3TargetAllowed(s,a,t,spec),'须实际5尺内、零生命且未死亡的活体目标。');return !!ctOffer(s,a,'soul_consume','灵魂摄入：'+t.name+'将死亡，此后仅能由祈愿术复活。确认才扣本次动作。',[t]);}
 if(x?.mode==='commandNoSave')assert(ct3TargetAllowed(s,a,targets[0],spec),'摄令需要已知CR小于3、理解命令且合法目标。');
 if(x?.op==='eyebite'&&!x.start)assert(ct3TargetAllowed(s,a,targets[0],spec),'本轮已用或目标在本次摄心目光中成功豁免。');
 return true;
}
function ct3Paid(s,a,spec,targets,id){const q=spec.ctThird;if(!q||q.op==='eyebite')return;
 if(q.op==='constructMantis'){const e=ctApply(a,{type:'constructMantis'},{ownTurn:true,attackActionCompleted:a.ctAttackActionTurn===a.turns,bonusAvailable:true});assert(e,'须完成攻击动作后且有附赠动作');return;}
 if(q.op==='foxCast'){a.ctPaidSkill=id;const t=targets[0],x=ctApply(a,{type:'foxCast',spellId:q.base,mode:q.mode,targetId:t?.id},{castCommitted:true,targetIds:targets.map(t=>t.id),targetCR:t?.ab2CR,understands:!!t&&ct3Understands(a,t),validTarget:!!t&&alive(t),wouldSelfHarm:false});assert(x,'九尾种族法术次数、来源或目标不合法');}
}
function ct3Effect(s,a,targets,e,ctx){const t=targets[0];if(e.kind==='ct_fox_command_nosave'){assert(ct3TargetAllowed(s,a,t,ctx.spec),'摄令目标不合法');addEffect(t,'commanded',1,a,null,t,{c47EndTurn:t.turns+1,ctCommand:true});say(s,t.name+' · 摄令，合法命令无需豁免');return true}
 if(e.kind==='ct_fox_eyebite'){const m=ct3Minute(s,a);assert(m!==null&&t&&alive(t)&&dist(a,t)<=60&&c8CanSee(s,a,t),'摄心目光须真实时钟和可见的60尺目标。');if(e.start){const f=ctx.concentration;assert(f,'摄心目光须原生专注');const z=ctApply(a,{type:'foxCast',spellId:'ct_eyebite',mode:'normal'},{castCommitted:true,sourceId:f,minute:m,concentrationActive:true});assert(z,'摄心目光次数已耗尽。');}
 const s0=a.ctRaw['震旦种族状态']?.effects?.eyebite;assert(s0&&ct3Focus(a,s0.sourceId)&&!s0.savedIds?.includes(t.id),'摄心目光专注已结束或目标已成功抵抗');const cond=e.mode==='睡眠'?'sleep':e.mode==='恐慌'?'frightened':null;
 const passed=save(s,t,'wis',8+globalThis.BG3CathayRace.pb(a.level)+a.abilities.cha,null,0,a,cond);
 const ef=ctApply(a,{type:'foxEyebiteTarget',targetId:t.id,choice:e.mode},{sourceId:s0.sourceId,minute:m,concentrationActive:true,turnId:String(a.turns),actionAvailable:true,initialCastTarget:e.start===true,targetVisible:true,distanceFt:dist(a,t),wisSavePassed:passed});assert(ef,'摄心目光目标或本轮次数已无效');
 if(ef.condition){const k=e.mode==='睡眠'?'sleep':e.mode==='恐慌'?'frightened':'ct_eyebite_sick';addEffect(t,k,10,a,s0.sourceId,a,{ctEyebite:true});say(s,t.name+' · 摄心目光 '+e.mode);}else say(s,t.name+' · 成功抵抗摄心目光');return true}
 if(e.kind==='ct_zombie_soul'){assert(ct3TargetAllowed(s,a,t,ctx.spec),'目标不再是合法的濒死活体');const targetId=t.sourceId??(t.side==='party'?t.angelStableId:null)??(s.id+':'+t.id),m=ct3Minute(s,a),ef=ctApply(a,{type:'zombieSoulConsume',targetId},{targetId,targetHP:0,targetDead:false,targetUnconscious:true,targetLiving:true,targetCreatureType:t.creatureType,distanceFt:dist(a,t),actionAvailable:true,previewedTargetId:targetId,minute:m});assert(ef,'灵魂摄入实际目标和时钟不合法');setStatus(s,t,'dead');t.ctSoulWishOnly={receipt:s.id+':'+s.seq+':'+t.id};a.effects=a.effects.filter(x=>!['exhausted','c22_locked'].includes(x.kind));a.ctSoulClear=true;endConcentration(s,t);say(s,t.name+' · 已被摄取灵魂，仅祈愿术可复活');return true}
 if(e.kind==='ct_construct_lock'){assert(t&&alive(t)&&c8CanSee(s,a,t),'目标锁定需要实际可见目标');const ef=ctApply(a,{type:'constructLock',targetId:t.id},{visible:true,bonusAvailable:true});assert(ef,'目标锁定组件或附赠动作不合法');a.ctLockedTarget=t.id;say(s,a.name+' · 目标锁定 '+t.name);return true}
 return false;
}
function ct3Prune(s){for(const a of s.actors??[]){const q=a.ctRaw?.['震旦种族状态']?.effects?.eyebite;if(q&&(!ct3Focus(a,q.sourceId)||ct3Minute(s,a)>=q.expiresMinute)){ctApply(a,{type:'foxEyebiteEnd'},{sourceId:q.sourceId,concentrationEnded:!ct3Focus(a,q.sourceId),minute:ct3Minute(s,a)});}if(a.ctHolding){const t=actor(s,a.ctHolding.id);if(t&&(s.status==='finished'||!standing(a)||!standing(t)||dist(a,t)>Number(a.ctKitItems.find(x=>x.实例ID===a.ctHolding.ropeId)?.备注?.match(/\d+/)?.[0]??0))){ctReleaseLine(a,t);if(s.status==='active')axFall(s,t)}}
 if(a.ctLockedTarget){const t=actor(s,a.ctLockedTarget);if(s.status==='finished'||!t||!alive(t)||!c8CanSee(s,a,t)){ctApply(a,{type:'constructLockEnd'},{lostSight:s.status!=='finished',encounterEnded:s.status==='finished'});delete a.ctLockedTarget;}}}
 if(s.ctIllusions)s.ctIllusions=s.ctIllusions.filter(x=>s.round<x.until&&(!x.focus||ct3Focus(actor(s,x.owner),x.focus)));
}
