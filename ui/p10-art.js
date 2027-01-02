/* P10_ART_BEGIN */
globalThis.BG3P10PublicArt={"schema":1,"rows":[{"title":"银月城·月桥","ids":["SM01","SM-CORE","p10.city.silverymoon"],"names":["银月城","Silverymoon","月桥","Moonbridge","月之桥","银月城（主城枢纽）","北方明珠"],"regions":["银月城"],"id":"P10-01","path":"art/p10/public/P10-01.webp","visibility":"public"},{"title":"银月城·女士学院","ids":["SM07"],"names":["女士学院","The Lady's College","银月女士学院"],"regions":["银月城"],"id":"P10-02","path":"art/p10/public/P10-02.webp","visibility":"public"},{"title":"银月城·贤者宝库","ids":["SM19"],"names":["贤者宝库","Vault of the Sages","智者之库"],"regions":["银月城"],"id":"P10-03","path":"art/p10/public/P10-03.webp","visibility":"public"},{"title":"银月城·低阶试法庭","ids":["SM13"],"names":["低阶试法庭","Novice Casting Courtyard","试法沙庭"],"regions":["银月城"],"id":"P10-04","path":"art/p10/public/P10-04.webp","visibility":"public"},{"title":"银月城·演奏厅","ids":["SM25"],"names":["演奏厅","Hall of Silver Strings","银弦演奏厅"],"regions":["银月城"],"id":"P10-05","path":"art/p10/public/P10-05.webp","visibility":"public"},{"title":"银月城·河岸书市夜景","ids":["SM27"],"names":["河岸书市","Riverside Book Market","南岸书市"],"regions":["银月城"],"id":"P10-06","path":"art/p10/public/P10-06.webp","visibility":"public"},{"title":"秘银厅·山门","ids":["MH03","MH-CORE","p10.city.mithral-hall"],"names":["秘银厅","Mithral Hall","秘银大厅","密银厅","外门路标岗","Outer-Gate Signpost Watch","山道石标岗","秘银厅（主城枢纽）","战锤故都"],"regions":["秘银厅"],"id":"P10-07","path":"art/p10/public/P10-07.webp","visibility":"public"},{"title":"秘银厅·迎客门厅","ids":["MH04"],"names":["迎客门厅","Visitors' Gatehouse","秘银正门迎客厅"],"regions":["秘银厅"],"id":"P10-08","path":"art/p10/public/P10-08.webp","visibility":"public"},{"title":"秘银厅·公共炉场","ids":["MH13"],"names":["公共炉场","Public Forge Hall","大公共锻炉区"],"regions":["秘银厅"],"id":"P10-09","path":"art/p10/public/P10-09.webp","visibility":"public"},{"title":"秘银厅·上层矿井","ids":["MH19"],"names":["上层矿井","Upper Mithral Workings","上层秘银矿巷"],"regions":["秘银厅"],"id":"P10-10","path":"art/p10/public/P10-10.webp","visibility":"public"},{"title":"秘银厅·长桌饭厅","ids":["MH25"],"names":["长桌饭厅","Long-Table Refectory","氏族长桌厅"],"regions":["秘银厅"],"id":"P10-11","path":"art/p10/public/P10-11.webp","visibility":"public"},{"title":"秘银厅·深路封门","ids":["MH48"],"names":["深路封门","Deep-Road Sealed Gate","古德尔宗封门"],"regions":["秘银厅"],"id":"P10-12","path":"art/p10/public/P10-12.webp","visibility":"public"},{"title":"至高森林·林缘药圃","ids":["p10.place.hf-herb-glade"],"names":["至高森林林缘药圃","High Forest Edge Glade"],"regions":["北地","北地途中","至高森林","月之森、至高森林边缘"],"id":"P10-13","path":"art/p10/public/P10-13.webp","visibility":"public"},{"title":"冰风谷与世界之脊·雪道商队","ids":["p10.place.icewind-north"],"names":["冰风谷与世界之脊","Icewind Dale & Spine of the World"],"regions":["北地","北地途中","冰风谷","世界之脊","极北大区"],"id":"P10-14","path":"art/p10/public/P10-14.webp","visibility":"public"},{"title":"桑达巴·地表废墟寻亲营","ids":["p10.place.sd-ruin-camp","p10.place.sundabar"],"names":["桑达巴地表废墟寻亲营","Sundabar Surface Camp","桑达巴","Sundabar"],"regions":["北地","北地途中","桑达巴"],"id":"P10-15","path":"art/p10/public/P10-15.webp","visibility":"public"},{"title":"暗箭要塞周边·山道互市与火塘","ids":["p10.place.da-trade-flat","p10.place.da-firepit"],"names":["山道互市坪","Mountain-Pass Barter Flat","停火见证火塘","Truce-Witness Firepit"],"regions":["北地","北地途中","暗箭要塞","众箭","暗箭要塞与众箭相关社群"],"id":"P10-16","path":"art/p10/public/P10-16.webp","visibility":"public"}]};
/* P10 original scene art: imagery follows actual locations, never moves a character.
 * Public metadata is tiny and embedded; private gallery is requested only at an actually discovered active campaign location. */
(function(root){'use strict';
const A=x=>Array.isArray(x)?x:[],txt=x=>typeof x==='string'?x.trim():'',norm=x=>txt(x).normalize('NFKC').toLowerCase().replace(/[\s·・'’\-/／（）():：]/gu,'');
const files=x=>/^(?:art\/p10\/public|private\/art\/p10)\/P10-(?:0[1-9]|1\d|2[0-4])\.webp$/u.test(x??'');
const publicRows=()=>A(root.BG3P10PublicArt?.rows).filter(r=>r.visibility==='public'&&files(r.path)&&r.path.startsWith('art/p10/public/'));
function publicById(id){return publicRows().find(r=>A(r.ids).includes(id))??null;}
function resolvePublic(s){
 const w=s?.世界与场景??{},actual=root.BG3P10Travel?.actual?.(s)??root.BG3P10Map?.actual?.(s);
 const actualId=actual?.id??actual?.placeId??'',hit=publicById(actualId)||publicById(w.当前地点);
 if(hit)return hit;
 const loc=norm(w.当前地点),region=norm(w.当前区域);
 const opts=publicRows().filter(r=>loc&&A(r.names).some(n=>norm(n)===loc)&&A(r.regions).some(n=>norm(n)===region));
 return opts.length===1?opts[0]:null;
}
let privatePack,privatePending;
async function privateScene(s,view,read){
 if(view?.status!=='active'||typeof read!=='function')return null;
 const here=A(view.nodes).filter(n=>n.here===true&&(n.visited===true||n.here===true)).map(n=>n.id);if(!here.length)return null;
 if(!privatePack){if(!privatePending)privatePending=Promise.resolve().then(()=>read('private/p10-art.json')).then(p=>{privatePack=p?.schema===1?p:{rows:[]};return privatePack;}).catch(()=>{privatePending=undefined;return null});await privatePending;}
 return A(privatePack?.rows).find(r=>r.visibility==='author'&&files(r.path)&&r.path.startsWith('private/art/p10/')&&A(r.nodes).some(n=>here.includes(n)))??null;
}
const el=(doc,tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n;};
function mount(host,row,url){
 if(!host||!row||!files(row.path)||typeof url!=='function')return null;
 let source;try{source=url(row.path)}catch{return null}if(typeof source!=='string'||!source)return null;
 const d=host.ownerDocument,b=el(d,'button','p10-art-tile');b.type='button';b.setAttribute('aria-label','欣赏原画：'+row.title);
 const im=el(d,'img','p10-art-preview');im.alt=row.title;im.loading='eager';im.decoding='async';im.referrerPolicy='no-referrer';
 const lb=el(d,'span','p10-art-caption');lb.textContent=row.title+' · 欣赏原画';b.append(im,lb);b.hidden=true;im.onload=()=>{b.hidden=false;};im.onerror=()=>b.remove();
 b.onclick=()=>{const dlg=el(d,'dialog','p10-art-dialog');dlg.setAttribute('aria-label',row.title);const panel=el(d,'div','p10-art-dialog-panel'),full=el(d,'img','p10-art-full'),close=el(d,'button','p10-art-close');full.src=source;full.alt=row.title;close.type='button';close.textContent='关闭';close.onclick=()=>dlg.close();panel.append(full,close);dlg.append(panel);d.body.append(dlg);dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});if(typeof dlg.showModal==='function')dlg.showModal();else{dlg.open=true;close.onclick=()=>dlg.remove()}};
 host.prepend(b);im.src=source;return b;
}
root.BG3P10Art=Object.freeze({publicById,resolvePublic,privateScene,mount});
})(globalThis);

/* P10_ART_END */
