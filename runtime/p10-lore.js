/* Northern public lore on demand: current locale and actually mentioned people only. */
(function(root){'use strict';
 const arr=x=>Array.isArray(x)?x:[],txt=x=>typeof x==='string'?x.trim():'',norm=x=>txt(x).normalize('NFKC').toLowerCase().replace(/[\s·・\-—–_]/gu,'');
 const north=/(?:银月城|银月联邦|秘银厅|银月城邦|北地|冰风谷|十镇|米拉巴|夜石村|金色原野|三猪镇|雅塔|布林[·・]山德|Mirabar|Nightstone|Triboar|Yartar|Icewind Dale|Ten[ -]Towns|坚石镇|伊文路德|阿德巴堡|费尔巴堡|桑达巴|众箭|暗箭要塞|月之森|耐斯迈|Silverymoon|Mithral Hall|Sundabar|Adbar|Felbarr|Everlund|Nesmé)/iu;
 const p10id=x=>/^(?:SM\d{2,3}|MH\d{2,3}|SM-CORE|MH-CORE|p10\.city\.|p10\.place\.)/u.test(txt(x));
 const publicOnly=x=>x&&(x.visibility===undefined||x.visibility==='public')&&x.editorialHold!==true;
 const isFree=s=>root.BG3P10Core?.enabled?.(s)===true;
 const now=s=>s?.世界与场景??{};
 const where=(s,data)=>{
 const w=now(s),place=root.BG3P10Map?.actual?.(s)??root.BG3P10Travel?.actual?.(s)??{},id=typeof place==='string'?place:(place.placeId??place.id??''),ids=new Set([id,w.当前地点].filter(p10id));
 const l=norm(w.当前地点),region=norm(w.当前区域);
 const matches=arr(data?.places).filter(publicOnly).filter(x=>[x.id,x.name,...arr(x.aliases)].some(y=>norm(y)&&norm(y)===l));if(matches.length===1){ids.add(matches[0].id);if(matches[0].parent)ids.add(matches[0].parent);}
 return {ids,isNorth:ids.size>0||north.test(w.当前区域??'')||north.test(w.当前地点??''),region,location:l};
 };
 const exactMention=(row,input)=>[row.name,row.title,...arr(row.aliases),...arr(row.keys)].some(k=>norm(k).length>=2&&norm(input).includes(norm(k)));
 const skip=(s,o)=>(!isFree(s)&&!(s?.拓展?.费伦自由纪?.mode_locked===true&&where(s,{}).isNorth))||o?.extra||o?.localCombat||o?.pending||s?.当前遭遇?.战斗中;
 const gated=row=>{const w=row?.when??{};return ['secret','campaign','gm','known'].includes(row.scope)||row.sourceScope==='gameplay-example'||String(row.sourceScope??'').startsWith('campaign-')||!!w.module||arr(w.requires).length||arr(w.excludes).length||arr(w.stages).length;};
 function select(data,s,input,o={}){
  if(skip(s,o)||data?.formal!==true)return {place:null,people:[],entries:[]};
  const w=where(s,data),askedNorth=north.test(input??''),p=arr(data.places).find(x=>publicOnly(x)&&w.ids.has(x.id))??null;
  const actors=arr(data.actors).filter(publicOnly).filter(x=>exactMention(x,input)&&((p&&arr(x.places).includes(p.id))||askedNorth||w.isNorth));
  let n=0;const rows=[];
  for(const r of arr(data.worldbook).filter(publicOnly)){
   if(gated(r)||!txt(r.content))continue;
   const gateAt=arr(r.when?.at),match=exactMention(r,input),publicInquiry=match&&/(询问|打听|了解|查阅|谈及|谈论)/u.test(String(r.whenText??''))&&/(?:询问|打听|了解|查阅|谈谈|问问|是什么|怎么样)/u.test(String(input??''));if(gateAt.length&&!gateAt.some(id=>w.ids.has(id))&&!publicInquiry)continue;
   const at=arr(r.refs).some(id=>w.ids.has(id)),nearPerson=arr(r.refs).some(id=>actors.some(a=>a.id===id));
   let score=0;
   if(at&&r.scope==='place')score=8;
   else if(nearPerson&&r.scope==='person')score=7;
   else if(match&&(askedNorth||w.isNorth)&&['region','place','person','origin'].includes(r.scope))score=5;
   else if(w.isNorth&&r.scope==='region'&&(at||match))score=3;
   if(score)rows.push({row:r,score});
  }
  const entries=[];for(const {row} of rows.sort((a,b)=>b.score-a.score)){const len=txt(row.content).length;if(len>6500||n+len>5500||entries.length>=4)continue;entries.push(row);n+=len;}
  return {place:p,people:actors.slice(0,3),entries};
 }
 function applyRows(lores,book,data,s,input,o={}){
  const chosen=select(data,s,input,o),ids=new Set(arr(data?.worldbook).map(r=>Number(r.uid)).filter(Number.isFinite));let target;
  for(const list of [lores?.characterLore,lores?.globalLore,lores?.chatLore,lores?.personaLore])if(Array.isArray(list))for(let i=0;i<list.length;i++){const row=list[i];if(row?.world!==book)continue;const id=Number(row.uid??row.id);if(ids.has(id)||String(row.extensions?.source_id??'').startsWith('p10.wb.'))list[i]={...row,disable:true,constant:false,content:''};else if(id===1003&&!row.disable&&!target)target=[list,i];}
  if(!target)return {injected:false,count:0};
  const {place,people,entries}=chosen,w=now(s),time=txt(w.具体时间?.钟点),hour=Number(time.slice(0,2)),phase=time&&Number.isFinite(hour)?hour>=6&&hour<19?place?.day:place?.night:'';
  const local=place?['【当前所在：'+txt(place.name)+'】',typeof place.public==='string'?place.public:txt(place.summary),txt(phase),txt(place.access)].filter(Boolean).join('\n'):'';
  const text=[local,...people.map(a=>'【可联系：'+a.name+'】'+txt(a.offer)+'（实际是否在场依本档事实，不自动见面。）'),...entries.map(r=>'【'+txt(r.title)+'】\n'+txt(r.content))].filter(Boolean).join('\n\n').slice(0,7000);
  if(!text)return {injected:false,count:0};const [list,i]=target,r=list[i];list[i]={...r,content:txt(r.content)+'\n\n【北地·本轮相关资料】\n'+text+'\n只承接已发生事实；询价、打听、路线浏览不等于付款、交接、启程或受领委托。'};
  return {injected:true,count:entries.length,placeId:place?.id??''};
 }
 let promise;
 function load(){if(!promise)promise=Promise.resolve().then(()=>root.BG3ResourceLoader?.loadJson?.('data/p10-content.json')).then(data=>data&&data.schema===1?data:{schema:1,formal:false}).catch(()=>{promise=undefined;return {schema:1,formal:false}});return promise;}
 async function routeLore(lores,book,s,input,o={}){
  if(skip(s,o))return applyRows(lores,book,{},s,input,o);
  const w=where(s,{});if(!w.isNorth&&!north.test(input??''))return applyRows(lores,book,{},s,input,o);
  return applyRows(lores,book,root.BG3P10HostData?.publicData??await load(),s,input,o);
 }
 const api=Object.freeze({where,select,applyRows,routeLore,load});root.BG3P10Lore=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);