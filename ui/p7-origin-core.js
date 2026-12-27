/* P7-0 | optional hometown profile, shared pure opening helpers. */
;(function(root){'use strict';
const KEY='P7故乡', LOCATION=['birth','raised','residence','departure'], TEXT=['identity','person','ties','note'], FIELDS=[...LOCATION,...TEXT];
const LABELS={birth:'出生地',raised:'成长地',residence:'常住地',departure:'从哪里出发',identity:'当地身份',person:'认识的人',ties:'牵挂或往来',note:'我的故事'};
const clean=(v,n=120)=>typeof v==='string'?v.normalize('NFKC').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n).replace(/[\uD800-\uDBFF]$/,''):'';
const strId=v=>clean(v,120).replace(/[^A-Za-z0-9:_-]/g,'');
const loc=v=>{const o=v&&typeof v==='object'&&!Array.isArray(v)?v:typeof v==='string'?{name:v}:{};const name=clean(o.name);return {id:name?strId(o.id):'',name,region:name?clean(o.region):''};};
const normalize=v=>{const out={version:1};for(const k of LOCATION)out[k]=loc(v?.[k]);for(const k of TEXT)out[k]=clean(v?.[k],k==='note'?500:240);out.locks=Array.isArray(v?.locks)?[...new Set(v.locks.filter(k=>FIELDS.includes(k)))]:[];return out;};
const blank=(o,k)=>LOCATION.includes(k)?!o[k]?.name:!o[k];
const configured=v=>{const o=normalize(v);return FIELDS.some(k=>!blank(o,k));};
const labels=o=>{o=normalize(o);return [o.birth.name&&('出生于'+o.birth.name),o.raised.name&&('在'+o.raised.name+'长大'),o.residence.name&&('常住'+o.residence.name),o.departure.name&&('从'+o.departure.name+'出发'),o.identity].filter(Boolean);};
const summary=o=>labels(o).join(' · ');
const hash=s=>{let h=2166136261;for(const c of String(s)){h=Math.imul(h^(c.codePointAt(0)||0),16777619);}return (h>>>0).toString(36);};
let customSerial=0;function custom(name,region='',prior,unique=false){const n=clean(name),r=clean(region);const stable=unique?(root.crypto?.randomUUID?.().replace(/-/g,'')??hash(Date.now()+'-'+(++customSerial)+'-'+Math.random())):hash(r+'\0'+n);return n?{id:prior?.id?.startsWith('p7-home:')?prior.id:'p7-home:'+stable,name:n,region:r}:loc({});}
const known=[
['sword-coast-2892-1468','深水城','Waterdeep|深水'],['sword-coast-2535-752','无冬城','Neverwinter'],['sword-coast-3381-2663','博德之门',"Baldur's Gate"],['sword-coast-3585-535','银月城','Silverymoon'],['sword-coast-4481-1866','艾弗瑞斯卡','Evereska'],['sword-coast-453-2636','永聚岛','Evermeet'],['sword-coast-3427-383','秘银厅','Mithral Hall'],['sword-coast-3793-366','费尔巴堡','Citadel Felbarr'],['sword-coast-4161-297','阿德巴堡','Citadel Adbar'],['sword-coast-2776-305','米拉巴','Mirabar'],['sword-coast-2904-1316','安菲尔','Amphail'],['sword-coast-3106-1613','匕首滩','Daggerford'],['sword-coast-2713-963','凡达林','Phandalin'],['faerun-2820-4071','门农','Memnon'],['faerun-3127-3092','安姆','Amn'],['faerun-1924-5340','楚尔特','Chult'],['faerun-6179-5103','大裂谷','Great Rift'],['sword-coast-1924-2337','月影群岛','Moonshae Isles'],
['MEN','魔索布莱城','Menzoberranzan|魔索'],['GR','格莱克斯图格','Gracklstugh'],['BL','布灵登石城','Blingdenstone'],['DL','暗湖与斯卢布鲁多普','Darklake|Sloobludop'],['MG','永光菌林及蕈人聚落','Neverlight Grove'],['MD','曼托德里斯','Mantol-Derith'],['SH','沙玛斯','Sshamath'],['WD','深水城卓尔社群','Waterdeep Drow'],['GG','冈特格瑞姆','Gauntlgrym']];
const arr=v=>Array.isArray(v)?v:typeof v==='string'?v.split('|'): [];
function list(content={},start=[]){const out=new Map();for(const [id,name,aliases] of known)out.set(id,{id,name,region:name,aliases:aliases.split('|'),kind:'region'});for(const r of content.regions??[]){if(!r?.id||!r.name||r.visibility==='secret')continue;const old=out.get(r.id);out.set(r.id,{id:r.id,name:r.name,region:r.name,aliases:[...arr(old?.aliases),...arr(r.aliases)],kind:'region'});}
for(const x of content.knownOrigins??[]){if(!x?.id||!x.name)continue;const old=out.get(x.id);out.set(x.id,{id:x.id,name:x.name,region:out.get(x.regionId)?.name||x.name,aliases:[...arr(old?.aliases),...arr(x.aliases)],kind:'region',mapId:x.mapId||''});}
for(const rec of content.originSuggestions??[]){for(const x of rec.choices??[]){if(!x.id||!x.name||out.has(x.id))continue;out.set(x.id,{id:x.id,name:x.name,region:out.get(x.regionId)?.name||x.name,aliases:[],kind:'region'});}}
for(const p of content.places??[]){const name=p?.name||p?.mapName;if(!name||!p.id||p.visibility==='secret'||p.visibility==='context'||p.hidden===true||p.discovered===false||p.requires?.length||p.requiresAnyOf?.length)continue;const r=out.get(p.regionId);if(!r)continue;out.set(p.id,{id:p.id,name,region:r.name,aliases:[...arr(p.aliases),p.originalName,p.mapName].filter(Boolean),kind:'place',mapId:p.mapId||'',district:p.district||''});}
for(const s of start??[]){if(!s.id||!s.location||!s.region)continue;out.set(s.id,{id:s.id,name:s.location,region:s.region,aliases:[s.region],kind:'start'});}
return [...out.values()];}
const fold=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\s·'’()._\-]+/g,'');
function search(rows,q){const needle=fold(q);return needle?rows.filter(x=>[x.name,x.region,x.district,...x.aliases].some(t=>fold(t).includes(needle))):rows;}
function resolve(rows,name,region=''){const n=fold(name),r=fold(region);const hits=rows.filter(x=>[x.name,...x.aliases].some(v=>fold(v)===n)&&(!r||fold(x.region)===r));if(hits.length===1)return loc(hits[0]);const regional=hits.filter(v=>v.kind==='region'&&fold(v.name)===n);if(regional.length===1)return loc(regional[0]);return custom(name,region);}
const raceKey=value=>{
 const n=fold(value).replace(/(?:均常见|平民|盟友|佣工)$/,'');
 const synonyms={
 '地底侏儒':'深侏儒','地下侏儒':'深侏儒','deepgnome':'深侏儒','svirfneblin':'深侏儒','deepgnomesvirfneblin':'深侏儒',
 'duergar':'灰矮人','graydwarf':'灰矮人','greydwarf':'灰矮人','黄金矮人':'金矮人','golddwarf':'金矮人','shielddwarf':'盾矮人',
 '黑暗精灵':'卓尔','drow':'卓尔','darkelf':'卓尔','drowdarkelf':'卓尔','半黑暗精灵':'半卓尔',
 'rockgnome':'岩侏儒','forestgnome':'森林侏儒','sunelf':'日精灵','goldelf':'日精灵','moonelf':'月精灵','silverelf':'月精灵','woodelf':'木精灵','wildelf':'野精灵','seaelf':'海精灵',
 'gnome':'侏儒','dwarf':'矮人','elf':'精灵','human':'人类','halfling':'半身人','tiefling':'提夫林','myconid':'蕈人','kuotoa':'寇涛鱼人','golddwarf':'金矮人','goblin':'哥布林','地精族':'哥布林','地精':'哥布林'
 };return synonyms[n]||n;};
function raceTokens(values){const tokens=new Set();for(const raw of arr(values)){const s=String(raw??'').normalize('NFKC').trim();if(!s)continue;for(const part of [s,...s.split(/[()\/、,，;；|]/g)]){const k=raceKey(part);if(k&&!/^(?:任意|任何|自建|自定义|原卡未内置)/.test(k))tokens.add(k);}}return [...tokens];}
function raceRank(values,draft){const tokens=raceTokens(values),sub=raceTokens([draft?.subrace]),base=raceTokens([draft?.race]);if(!tokens.length)return 0;if(sub.some(k=>tokens.includes(k)))return 5;if(base.some(k=>tokens.includes(k)))return 3;return 0;}
function recommend(draft,content,starts){const rows=list(content,starts),race=String(draft?.race??'')+' '+String(draft?.subrace??'');
const research=[...(content?.originSuggestions??[])].map(o=>({o,rank:raceRank(o.races,draft)})).filter(x=>x.rank>0).sort((a,b)=>b.rank-a.rank);
const researchIds=[...new Set(research.flatMap(({o})=>o.choices?.map(x=>x.id)??[]))];
const preferred=researchIds.flatMap(id=>{const x=rows.find(r=>r.id===id);return [id,x?.region,x?.name].filter(Boolean);});
const formal=(content?.origins??[]).map(o=>{const rank=raceRank(o.races,draft),raised=rows.find(x=>x.id===o.upbringing),departure=rows.find(x=>x.id===o.start);const location=raised||departure;if(!rank||!location)return null;const affinity=preferred.findIndex(p=>p===location.id||p===location.region||p===location.name);const score=rank*100+(affinity>=0?Math.max(1,40-affinity):0);return {o,raised,departure,score,region:location.region};}).filter(Boolean).sort((a,b)=>b.score-a.score||a.o.id.localeCompare(b.o.id));
const results=[];const usedRegion=new Set();const makeResult=({o,raised,departure})=>{const r=raised||departure,t=departure||raised;const show=x=>x.region&&x.region!==x.name?x.region+' · '+x.name:x.name;const identity=arr(o.identities)[0]||'';return {id:o.id,title:o.name||r.name,raised:loc(r),departure:loc(t),hint:show(r)+(r.id!==t.id?' → '+show(t):''),identity:/[、或\/]/.test(identity)?'':identity};};
for(const item of formal){if(usedRegion.has(item.region))continue;results.push(makeResult(item));usedRegion.add(item.region);if(results.length===3)return results;}
for(const item of formal){if(results.some(x=>x.id===item.o.id))continue;results.push(makeResult(item));if(results.length===3)return results;}
if(results.length)return results;
if(researchIds.length)return researchIds.slice(0,3).map(id=>{const x=rows.find(r=>r.id===id);return x&&{id,title:x.name,raised:loc(x),departure:loc(x),hint:'',identity:''};}).filter(Boolean);
let ids;
if(/深侏儒|地底侏儒|svirfneblin|deepgnome/i.test(race))ids=['BL','MD','MEN'];
else if(/灰矮人|杜尔加|duergar/i.test(race))ids=['GR','MD','GG'];
else if(/卓尔|黑暗精灵|drow/i.test(race))ids=['MEN','SH','WD'];
else if(/盾矮人|矮人|dwarf/i.test(race))ids=/金矮人|gold/i.test(race)?['faerun-6179-5103','sword-coast-2776-305','GG']:['GG','sword-coast-3427-383','sword-coast-3793-366'];
else if(/精灵|elf/i.test(race))ids=['sword-coast-4481-1866','sword-coast-3585-535','sword-coast-453-2636'];
else if(/半身人|halfling/i.test(race))ids=['sword-coast-2904-1316','sword-coast-3106-1613','faerun-3127-3092'];
else if(/蕈人|myconid/i.test(race))ids=['MG','BL'];
else if(/寇涛|kuo.?toa/i.test(race))ids=['DL'];
else if(/猫人|龟人|蛙人|tabaxi|tortle|grung/i.test(race))ids=['faerun-1924-5340','sword-coast-2892-1468','sword-coast-3381-2663'];
else if(/元素裔|genasi/i.test(race))ids=['faerun-2820-4071','sword-coast-2892-1468','sword-coast-3381-2663'];
else ids=['sword-coast-2892-1468','sword-coast-2535-752','sword-coast-3381-2663'];
return ids.map(id=>{const x=rows.find(r=>r.id===id);return x&&{id,title:x.name,raised:loc(x),departure:loc(x),hint:'',identity:''};}).filter(Boolean).slice(0,3);
}
function fill(base,patch){const old=normalize(base),n=normalize(patch);for(const k of FIELDS)if(!old.locks.includes(k)&&blank(old,k)&&!blank(n,k))old[k]=n[k];return old;}
function mergeAI(base,proposal,rows){const p={};if(!proposal||typeof proposal!=='object'||Array.isArray(proposal))return normalize(base);for(const k of LOCATION){const v=proposal[k],n=typeof v==='string'?v:v?.name;const r=typeof v==='object'?v?.region:'';if(clean(n))p[k]=resolve(rows,n,r);}for(const k of TEXT)if(k!=='note'&&typeof proposal[k]==='string')p[k]=proposal[k];return fill(base,p);}
function parseNote(note,rows){const s=clean(note,500);const result={};const rx={birth:/(?:出生(?:于|在)?|生在|生于)\s*([^，。；、,;\n]{1,45})/,raised:/(?:在)\s*([^，。；、,;\n]{1,30}?)(?:由[^，。；、,;\n]{1,30}?)?\s*(?:长大|成长|抚养长大|养大)/,residence:/(?:常住|定居(?:于|在)?|居住于)\s*([^，。；、,;\n]{1,45})/,departure:/(?:从|自)\s*([^，。；、,;\n]{1,30}?)\s*(?:出发|启程)/};for(const k of LOCATION){const m=rx[k].exec(s);if(!m)continue;const word=m[1].trim();const exact=rows.filter(x=>fold(x.name)===fold(word)||x.aliases.some(a=>fold(a)===fold(word)));if(exact.length)result[k]=resolve(rows,word);else if(!/由|父亲|母亲|养大|家人|朋友|回去|店铺/.test(word))result[k]=custom(word);}return result;}
const api=Object.freeze({KEY,FIELDS,LOCATION,TEXT,LABELS,normalize,blank,configured,summary,labels,custom,loc,list,search,resolve,recommend,fill,mergeAI,parseNote});root.BG3P7Origin=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);

