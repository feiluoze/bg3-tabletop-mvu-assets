/* Derived P10 companion catalog. Entitlement, custody, load and combat are still P8. */
(function(root){'use strict';
 const ordinary=new Set(['p10.mountain-goat','p10.axebeak','p10.reindeer']),clone=v=>JSON.parse(JSON.stringify(v));
 let data=[],loaded=false;function set(v){if(v?.schema!==1||v.formal!==true||!Array.isArray(v.rows)){data=[];return data}const list=v.rows;if(list.length!==3||new Set(list.map(x=>x.id)).size!==3||list.some(x=>!ordinary.has(x.id)||typeof x.name!=='string'||!x.name||x.ride!=='不可'||!Array.isArray(x.movement)||!x.movement.every(n=>['陆行','水行','飞行','攀爬','掘洞'].includes(n))))throw Error('北地生灵资料格式无效');data=clone(list);return species()}
 function species(){return clone(data)}function ids(){return data.map(x=>x.id)}
 async function loadCatalog(loader){if(loaded)return species();if(!loader?.loadJson)return [];const rows=set(await loader.loadJson('data/p10-species.json'));loaded=true;return rows;}
 root.BG3P10Species=Object.freeze({species,ids,set,loadCatalog,getSpecies:id=>species().find(x=>x.id===id)??null});
})(globalThis);
