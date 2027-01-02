/* P10 Native atlas identities: browse-only design points cannot create movement/ownership. */
;(function(root){'use strict';
const D=root.BG3P10MapData??{points:[],roots:[],maps:[]},A=x=>Array.isArray(x)?x:[],text=x=>typeof x==='string'?x.trim():'',norm=x=>text(x).normalize('NFKC').toLowerCase().replace(/[\s·・'’\-/／（）():：]/gu,''),same=(x,y)=>!!norm(x)&&norm(x)===norm(y);
const visible=r=>r?.visibility==='public';
const points=new Map(A(D.points).filter(visible).map(r=>[r.id,Object.freeze({...r,regionId:r.city,mapId:r.map.id,designOnly:!(D.formal&&r.formal)})]));
const roots=new Map(A(D.roots).map(r=>[r.id,Object.freeze({...r,root:true,regionId:r.city,mapId:r.mapKey,designOnly:false})]));
const rootFor=v=>[...roots.values()].find(r=>[r.id,r.city,r.name,...A(r.aliases),...A(r.atlasIds),r.mapKey].some(k=>same(k,v)))??A(D.maps).map(m=>m.k===v?[...roots.values()].find(r=>r.city===m.city):null).find(Boolean)??null;
const canonicalAtlasId=value=>{const v=text(value);return A(D.atlasAliasGroups).find(g=>[g.canonical,...A(g.aliases)].some(id=>same(id,v)))?.canonical??rootFor(v)?.atlasIds?.[0]??v;};
const place=v=>points.get(v)??roots.get(v)??rootFor(v);
function resolve(v,region='',state=null){
 if(region&&typeof region==='object'){state=region;region=text(state?.世界与场景?.当前区域)}
 let val=text(v);if(!val)return null;const exact=points.get(val)??roots.get(val);if(exact)return exact;
 const rt=rootFor(val);if(rt)return rt;
 const pref=val.match(/^([^·：:/／]+)[·：:/／](.+)$/u);let city=rootFor(region)?.city||'';
 if(pref&&rootFor(pref[1])){city=rootFor(pref[1]).city;val=pref[2].trim();}
 const matches=[...points.values()].filter(r=>(!city||city===r.city)&&[r.name,...A(r.aliases)].some(x=>same(x,val)));
 return matches.length===1?matches[0]:null;
}
function scope(v){return !!rootFor(v)||points.has(text(v))||!!(text(v).match(/^([^·：:/／]+)[·：:/／]/u)&&rootFor(text(v).match(/^([^·：:/／]+)[·：:/／]/u)[1]));}
function actual(state){const s=state?.世界与场景??{},here=text(s.当前地点),region=text(s.当前区域);const r=resolve(here,region,state);
 if(r&&(!r.designOnly||points.has(here)||scope(region))&&(!rootFor(region)||r.city===rootFor(region)?.city)){return {regionId:r.city,placeId:r.id,actual:true,designOnly:!!r.designOnly}}
 const rt=rootFor(region);return rt?{regionId:rt.city,placeId:'',actual:true}:null;
}
function locate(value,region='',state=null){const r=resolve(value,region,state);if(!r)return null;
 if(r.root){const coords=A(r.atlasIds).map(id=>{const m=id.match(/^(faerun|sword-coast)-(\d+)-(\d+)$/u);return m?[m[1],Number(m[2]),Number(m[3]),id]:null}).filter(Boolean);return [r.id,r.name,[r.name,...A(r.aliases)],coords];}
 const m=r.map;if(!m||!Number.isFinite(m.x)||!Number.isFinite(m.y))return null;return [r.id,(r.city==='SM'?'银月城':'秘银厅')+'·'+r.name,[r.name,...A(r.aliases)],[[m.id,m.x,m.y,r.id]]];
}
function travelView(f){const here=actual(f);return {...(here??{}),visited:A(root.BG3P7Bridge?.atlas?.(f)?.visited).filter(id=>points.has(id)),formal:!!D.formal};}
const api=Object.freeze({place,point:place,resolve,scope,actual,locate,travelView,rootFor,canonicalAtlasId,formal:!!D.formal});
root.BG3P10Map=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
