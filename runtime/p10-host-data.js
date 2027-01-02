/* Shared data hydration. Only authorized optional campaign loads author data. */
(function(root){'use strict';
 let pending,publicData,authorPending;
 const empty=Object.freeze({schema:1,formal:false,places:[],actors:[],routes:[],origins:[],species:[],campaign:[],facts:[],worldbook:[],geography:[],links:[],branches:[]});
 function install(data){
  publicData=data?.schema===1?data:empty;root.BG3P10Content=publicData;
  root.BG3P10SKT?.setContent?.(publicData);root.BG3P10Travel?.configure?.(publicData);root.BG3P10Academy?.configureContent?.(publicData);root.BG3P10Map?.configure?.(publicData);
  return publicData;
 }
 const defaultRead=path=>root.BG3ResourceLoader?.loadJson?.(path);
 async function ensurePublic(read=defaultRead){
  if(publicData)return publicData;
  if(!pending)pending=Promise.resolve().then(()=>read('data/p10-content.json')).then(data=>{if(data?.schema!==1)throw Error('北地资料读取失败');return install(data)}).catch(()=>{pending=undefined;return empty;});
  return pending;
 }
 async function ensureAuthor(read=defaultRead,{authorized=false}={}){
  if(authorized!==true)return {ok:false,error:'请先确认参加冒险。'};
  const data=await ensurePublic(read);const api=root.BG3P10SKT;if(data.formal!==true||!api?.ensureAuthor)return {ok:false,error:'战役资料尚未就绪。'};
  if(api.ready?.()===true)return {ok:true};
  if(!authorPending)authorPending=Promise.resolve().then(()=>api.ensureAuthor(read,{authorized:true})).catch(()=>({ok:false,error:'暂时不能读取战役资料。'})).finally(()=>{authorPending=undefined;});
  return authorPending;
 }
 function needsData(s,input){const w=s?.世界与场景??{};return /银月城|秘银厅|银月联邦|北地|冰风谷|十镇|坚石镇|伊文路德|阿德巴堡|费尔巴堡|桑达巴|众箭|耐斯迈|米拉巴|夜石村|金色原野|三猪镇|雅塔|布林[·・]山德|风暴之王的雷霆|Silverymoon|Mithral Hall|Sundabar|Everlund|Adbar|Felbarr|Mirabar|Nightstone|Triboar|Yartar|Icewind Dale|Ten[ -]Towns/iu.test([w.当前区域,w.当前地点,input].filter(Boolean).join(' '))||Object.keys(root.BG3P10Core?.take?.(s)??{}).length>0;}
 const api=Object.freeze({install,ensurePublic,ensureAuthor,needsData,get publicData(){return publicData;}});root.BG3P10HostData=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);