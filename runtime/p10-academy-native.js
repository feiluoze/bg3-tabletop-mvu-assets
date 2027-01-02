(function(g){'use strict';
const fail=m=>{throw Error(m)};
function forgeItem(s,e,o){
const A=g.BG3Armory;if(!A)fail('原武库未加载');
const id='p10:crafted:'+encodeURIComponent(o.id),name=String(e.成品名??o.label).trim();if(!name)fail('须有真实装备名称');
const known=e.目录ID?A.getItem(e.目录ID):null;if(e.目录ID&&!known)fail('未找到该正式装备目录');
const remarks=[o.work,e.成品记录].filter(Boolean).join('；');
if(known){
if(known.openingUnique||known.storyUnique||['story','quest','artifact'].includes(known.rarity)||!Number.isFinite(known.cost))fail('不可复制唯一或故事装备');
const definition=known.definition??{},slot=known.slot,type=slot==='盾牌'?'盾牌':slot==='护甲'?'护甲':slot==='武器'?(definition.twoHanded?'双手武器':known.armoryCategory==='ranged'?'远程武器':'单手武器'):'饰品';
return A.projectInventoryRow(known,{名称:name,数量:1,实例ID:id,装备类型:type,...(slot==='盾牌'?{装备部位:'近战副手'}:slot==='护甲'?{装备部位:'护甲'}:{}),备注:remarks});
}
const base=A.resolveEquipmentBase(e.基础装备??o.label);if(!base.matched)fail('需要明确武库基础装备模板');const t=base.template;
const enh=Number(e.强化??0);if(!Number.isInteger(enh)||enh<0||enh>3)fail('强化需遵循 +0 至 +3 的原装备规则');
if(base.isExoticCustom&&!e.基础装备)fail('请明确选用的基础装备');
const def={};for(const k of ['family','dice','kind','twoHanded','versatile','finesse','light','heavy','thrown','reach','ranged','category','proficiency','restriction','armorType','armorBase','dexCap','stealth','minStrength','shieldAC'])if(t[k]!=null)def[k]=t[k];
if(enh)def.enhancement=enh;
const type=t.slot==='盾牌'?'盾牌':t.slot==='护甲'?'护甲':t.slot==='武器'?(t.armoryCategory==='ranged'?'远程武器':t.twoHanded?'双手武器':'单手武器'):'饰品';
return {名称:name,数量:1,实例ID:id,装备类型:type,装备部位:type==='盾牌'?'近战副手':type==='护甲'?'护甲':type==='远程武器'?'远程武器':type.includes('手武器')?'近战武器':t.slot,装备定义:def,备注:remarks};
}
function modifyItem(s,item,e){const type=e.类型;if(type!=='基础强化')fail('该数值修改需要原规则裁定，不能凭文字授予');const n=Number(e.强化);if(!Number.isInteger(n)||n<0||n>3)fail('仅原规则 +0 至 +3 强化');if(!item.装备定义&&item.目录ID&&g.BG3Armory?.definitionFor(item.目录ID))item.装备定义=structuredClone(g.BG3Armory.definitionFor(item.目录ID));if(!item.装备定义)fail('原装备定义未取得，不能覆盖其数值');item.装备定义={...item.装备定义,enhancement:n};item.备注=[item.备注,e.成品记录].filter(Boolean).join('；');return item}
function dealingInquiry(s,o,e,ctx){const D=g.BG3DealingsCore;if(!D)return '';const r=D.executeDealingAction(s,{操作:'托问',对象:o.smith,区分线索:o.id,地点:o.target,物品:o.label,条款:o.work||'工坊询价',依据:e.依据??e.凭据},{...ctx,floorKey:ctx.floorKey??e.回执ID});if(r?.receipt?.entryId){Object.assign(s,r.state);return r.receipt.entryId}return ''}
function dealingUpdate(s,o,e,ctx){const D=g.BG3DealingsCore;if(!D||!o.dealingId)return;const store=D.getStore(s),entry=store.entries[o.dealingId];if(!entry||entry.locked)return;const status=o.status==='询价'?'inquired':o.status==='已报价'?'agreed':o.status==='已取消'?'cancelled':o.status==='已取回'?'done':'active';const r=D.upsertManual(s,{id:entry.id,summary:[o.label,o.status,o.work].filter(Boolean).join(' · '),status,statusLabel:o.status},{note:String(e.依据??e.凭据??'工艺登记').slice(0,200)});if(r?.state)Object.assign(s,r.state)}g.BG3P10AcademyNative={forgeItem,modifyItem,dealingInquiry,dealingUpdate};
})(globalThis);
