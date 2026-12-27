/* P7-A.1 precise, non-destructive historical ancestry name/ID resolution. */
;(function(root){'use strict';
const mappings=Array.isArray(root.BG3P7CatalogMappings)?root.BG3P7CatalogMappings:[];
const norm=v=>String(v??'').normalize('NFKC').replace(/\s+/gu,'').toLowerCase(),eq=(a,b)=>!!norm(a)&&norm(a)===norm(b),short=v=>String(v??'').split(/[（(]/u)[0].trim(),names=(m,old)=>old?[m.oldRace,m.oldRaceId,short(m.oldRace)]:[m.newRace,m.newRaceId,short(m.newRace)],branchNames=(m,old)=>old?[m.oldBranch,m.oldBranchId,...(m.aliases??[])]:[m.newBranch,m.newBranchId];
function suffix(v){const m=/^(.*)【([^】]+)】$/u.exec(String(v??'').trim());return m?{base:m[1],memo:m[2]}:{base:String(v??'').trim(),memo:''};}
function sameBranch(m,branch,old){return branchNames(m,old).some(v=>eq(v,branch));}
function knownRace(m,raw,old){return names(m,old).some(v=>eq(v,raw));}
function combined(m,raw,old){for(const name of names(m,old)){if(!name)continue;const s=norm(raw),prefix=norm(name)+'(';if(s.startsWith(prefix)&&s.endsWith(')'))return s.slice(prefix.length,-1);}return '';}
function uniqTarget(matches){if(!matches.length)return null;const exact=new Map(matches.map(x=>[JSON.stringify([x.newRaceId,x.newBranchId,x.kind,x.oldBranch]),x]));if(exact.size===1)return [...exact.values()][0];const plain=[...exact.values()].filter(x=>x.kind==='merge'&&!x.oldBranch);if(plain.length===1&&matches.every(x=>x.newRaceId===plain[0].newRaceId&&x.newBranchId===plain[0].newBranchId))return plain[0];return null;}
function resolve(raw,sub=''){
 const a=suffix(raw),b=suffix(sub),memo=b.memo||a.memo,base=a.base,request=b.base;
 if(memo){
  const candidates=mappings.filter(x=>(x.kind==='culture'||x.kind==='season')&&sameBranch(x,memo,true)&&(knownRace(x,base,false)||knownRace(x,base,true)||combined(x,base,false)&&sameBranch(x,combined(x,base,false),false))&&(!request||sameBranch(x,request,false)||sameBranch(x,request,true)));
  const hit=uniqTarget(candidates);if(hit)return hit;
  return null; // Never erase arbitrary player annotations or interpret them as official traits.
 }
 if(request){
  const candidates=mappings.filter(x=>(knownRace(x,base,true)||knownRace(x,base,false))&&(sameBranch(x,request,true)||x.kind==='rename-wow'&&sameBranch(x,request,false)));
  return uniqTarget(candidates);
 }
 // Explicit old combined race + branch has priority; no fuzzy substring membership.
 let hit=uniqTarget(mappings.filter(x=>{const b=combined(x,base,true);return b&&sameBranch(x,b,true);}));if(hit)return hit;
 hit=uniqTarget(mappings.filter(x=>x.oldBranch&&sameBranch(x,base,true)));if(hit)return hit;
 // The removed stand-alone race points to the existing canonical parent branch.
 hit=uniqTarget(mappings.filter(x=>x.kind==='merge'&&knownRace(x,base,true)));if(hit)return hit;
 return null;
}
function draftBranch(selection){if(!selection)return '';return selection.legacyLabel?(selection.subrace?selection.subrace+'【'+selection.legacyLabel+'】':selection.legacyLabel):selection.subrace??'';}
root.BG3P7Catalog=Object.freeze({resolve,draftBranch});if(typeof module==='object'&&module.exports)module.exports=root.BG3P7Catalog;
})(globalThis);

