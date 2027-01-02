;((root)=>{
'use strict';
const req=(b,m)=>{if(!b)throw Error(m)},A=x=>Array.isArray(x)?x:[];
function adapters(nativeGear,catalog,heavyCheck,ordinaryAccept){
 const rows=Array.isArray(catalog)?catalog:catalog?.adventureEquipment??catalog?.weaponsAndArmor??[];
 // Use catalog identity, not a user-supplied damage block. Source must be a normal published base row.
 const allow=r=>typeof ordinaryAccept==='function'?ordinaryAccept(r):root.BG3CathayRace?.WEAPONS?.includes(r.id);
 function template(id){
   const r=rows.find(x=>x.id===id);if(!r||r.rarity!=='common'||r.slot!=='武器'||(r.isBaseline!==true&&allow(r)!==true)||!r.rule?.dice||!['钝击','穿刺','挥砍'].includes(r.rule.kind)||r.rule.enhancement>0||r.definition?.enhancement>0||allow(r)===false)return null;
   const projection=nativeGear.resolveItem({名称:r.name,数量:1,目录ID:r.id},rows);if(!projection||!['近战武器','远程武器'].includes(projection.part))return null;
   const type=projection.part==='远程武器'?'远程武器':projection.twoHanded?'双手武器':'单手武器';
   const d={dice:r.rule.dice,kind:r.rule.kind,stat:r.rule.stat??'力量',baseTemplate:r.id,twoHanded:projection.twoHanded,requiresBothHands:projection.twoHanded,heavy:(r.tags||[]).some(t=>/重型/.test(t)),light:projection.light,category:r.rule.category??r.definition?.category??'武器'};
   if(projection.family)d.family=projection.family;
   return {normal:true,id:r.id,name:r.name,type,definition:d};
 }
 function gear(s,k,action){
   const roster=Object.fromEntries([['player',s.主角],...Object.entries(s.同伴档案||{}).map(([id,a])=>['companion:'+id,a])]);
   const next=nativeGear.transactEquipment(roster,{...action,owner:k},{catalog:rows,heavyCheck,cathayPhysical:true});
   req(next?.[k],'原生装备事务未返回实际角色');
   return {...s,主角:next.player,同伴档案:Object.fromEntries(Object.entries(next).filter(([id])=>id.startsWith('companion:')).map(([id,a])=>[id.slice(10),a]))};
 }
 function isArmor(a,r){return nativeGear.resolveItem(r,rows)?.part==='护甲'&&r.装备类型!=='盾牌'}
 function resolveTemplateChoice(v){if(typeof v!=='string')return null;if(template(v))return v;const r=rows.filter(x=>x.name===v&&template(x.id));return r.length===1?r[0].id:null}
 return {gear,template,isArmor,resolveTemplateChoice};
}
function wishMark(a,receipt){
 return {...a,状况:[...A(a.状况).filter(x=>!(x.名称==='灵魂摄入·复活限制'&&x.来源==='种族·灵魂摄入')),{名称:'灵魂摄入·复活限制',来源:'种族·灵魂摄入',结束:'DM确认',说明:'仅祈愿术复活｜'+receipt}]};
}
function validWishMark(a,receipt){return A(a?.状况).some(x=>x.名称==='灵魂摄入·复活限制'&&x.来源==='种族·灵魂摄入'&&x.说明==='仅祈愿术复活｜'+receipt)}
const api={adapters,wishMark,validWishMark};root.BG3CathayPhysicalThirdNative=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);