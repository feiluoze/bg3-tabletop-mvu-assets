/* P10 core: protected per-floor northern records. No new time, money or inventory authority. */
(function(root){'use strict';
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),own=(x,k)=>Object.hasOwn(x??{},k),clone=x=>JSON.parse(JSON.stringify(x));
 const reserved=k=>typeof k==='string'&&/^P10(?:[\p{Script=Han}]|_|-)/u.test(k);
 const protectedPath=x=>{const p=String(x??'').trim().replace(/^["'\x60]+|["'\x60]+$/gu,'');let d=p;try{d=decodeURIComponent(p)}catch{};return /(?:^|[/.\["'])P10(?:[\p{Script=Han}]|_|-)/u.test(d);};
 const extPath=x=>/^(?:(?:stat_data|status_current_variables)\.)?(?:\/拓展|拓展|\[\s*["']拓展["']\s*\])$/u.test(String(x??'').trim().replace(/^["'\x60]+|["'\x60]+$/gu,''));
 const rootPath=x=>['','/','stat_data','status_current_variables'].includes(String(x??'').trim().replace(/^["'\x60]+|["'\x60]+$/gu,''));
 const take=s=>Object.fromEntries(Object.entries(obj(s?.拓展)?s.拓展:{}).filter(([k])=>reserved(k)));
 function strip(s){if(!Object.keys(take(s)).length)return s;const e={...s.拓展};for(const k of Object.keys(e))if(reserved(k))delete e[k];return {...s,拓展:e};}
 function restoreOwned(n,b){const before=take(b),after=take(n);if(!Object.keys(before).length&&!Object.keys(after).length)return n;const e={...(obj(n?.拓展)?n.拓展:{})};for(const k of Object.keys(e))if(reserved(k))delete e[k];for(const [k,v] of Object.entries(before))e[k]=clone(v);return {...n,拓展:e};}
 function filterCommands(commands,prior={}){
  if(!Array.isArray(commands))return;const held=take(prior),has=Object.keys(held).length>0;
  for(let i=commands.length-1;i>=0;i--){
   const c=commands[i];let q;try{if(c?.reason==='json_patch')q=JSON.parse(c.full_match)}catch{}
   const path=q?.path??c?.args?.[0]??c?.path,from=q?.from??(['move','copy'].includes(c?.type)?c?.args?.[1]:undefined);
   if(protectedPath(path)||protectedPath(from)||(has&&from!==undefined&&(extPath(from)||rootPath(from)))){commands.splice(i,1);continue;}
   const op=q?.op??c?.type,idx=(c?.args?.length??1)-1;
   let val=q?.value;if(!q&&idx>=1)try{val=typeof c.args[idx]==='string'?JSON.parse(c.args[idx]):c.args[idx]}catch{}
   const whole=extPath(path)||rootPath(path);
   if(has&&whole&&(['remove','delete','move','copy','unset'].includes(op)||!obj(val))){commands.splice(i,1);continue;}
   if(!obj(val)&&!Array.isArray(val))continue;
   let changed=false;const scrub=v=>{if(!v||typeof v!=='object')return;for(const k of Object.keys(v)){if(reserved(k)){delete v[k];changed=true;}else scrub(v[k]);}};
   val=clone(val);scrub(val);
   if(has&&extPath(path)){for(const [k,v] of Object.entries(held))val[k]=clone(v);changed=true;}
   if(has&&rootPath(path)){val.拓展={...(obj(val.拓展)?val.拓展:{}),...clone(held)};changed=true;}
   if(changed){if(q){q.value=val;c.full_match=JSON.stringify(q);}if(idx>=1)c.args[idx]=JSON.stringify(val);}
  }
 }
 const enabled=s=>s?.拓展?.费伦自由纪?.mode==='faerun_free'&&s?.拓展?.费伦自由纪?.mode_locked===true;
 const api=Object.freeze({reserved,take,strip,restoreOwned,filterCommands,enabled});root.BG3P10Core=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);