
function v160AttachDrawerArt(drawer, p){
  if(!drawer || !p || p.user || drawer.hidden) return;
  drawer.querySelector('.v160-scene-fig')?.remove();
  drawer.querySelector('.nw-mood')?.remove();
  const SA = globalThis.BG3SceneArt;
  if(!SA) return;
  const info = (typeof bg4Places !== 'undefined' && bg4Places[p.id]) ? bg4Places[p.id] : null;
  const res = SA.resolve({
    placeId: p.id,
    placeName: name(p) || '',
    region: p.k === 'neverwinter' ? '无冬城' : p.k === 'baldur' ? '博德之门' : p.k === 'waterdeep' ? '深水城' : '',
    district: info?.[2] || '',
    category: info?.[0] || '',
    mapKey: p.k,
    baseOverride: '../'
  });
  if(!res?.url || res.code === 'D12' && !['sword-coast','faerun'].includes(p.k)) return;
  const fig = n('figure', undefined, 'v160-scene-fig');
  const pic = n('img');
  pic.src = res.url;
  pic.alt = res.label || name(p);
  pic.loading = 'lazy';
  pic.decoding = 'async';
  pic.style.objectPosition = res.focal || '50% 45%';
  pic.onerror = () => fig.remove();
  const cap = n('figcaption', undefined, 'v160-scene-cap');
  cap.append(n('span', res.label || name(p)), n('span', '放大查看', 'v160-scene-zoom'));
  fig.append(pic, cap);
  const pTitle = name(p) || '';
  const lbCap = (res.label && !res.label.includes(pTitle) && !pTitle.includes(res.label)) ? pTitle + ' · ' + res.label : (pTitle || res.label || '');
  fig.onclick = () => SA.openLightbox?.(res.url, lbCap);
  const head = drawer.querySelector('.wd4-drawer-head');
  if(head) head.after(fig); else drawer.prepend(fig);
}


/* BG3 v1.6.0 Unified 106-Scene Art Resolver & Lightbox (70 legacy + 36 V3 dual-city) */
;(function(root){'use strict';
  const BASE = "https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/";
  const FILES = Object.freeze({"A01":"A01-bg3-campaign.webp","A02":"A02-faerun-free-adventure.webp","A03":"A03-adventurer-camp.webp","A04":"A04-harborside-warehouse.webp","A05":"A05-corner-apothecary.webp","A06":"A06-guild-workshop.webp","A07":"A07-north-ward-townhouse.webp","A08":"A08-daggerford-riverside-inn.webp","A09":"A09-amphail-horse-ranch.webp","A10":"A10-trollskull-manor.webp","A11":"A11-noble-estate.webp","A12":"A12-wizard-tower.webp","B01":"B01-waterdeep-panorama.webp","B02":"B02-waterdeep-castle-ward.webp","B03":"B03-waterdeep-sea-ward.webp","B04":"B04-waterdeep-north-ward.webp","B05":"B05-waterdeep-trades-ward.webp","B06":"B06-waterdeep-dock-ward.webp","B07":"B07-waterdeep-south-ward.webp","B08":"B08-waterdeep-field-ward.webp","B09":"B09-waterdeep-city-of-the-dead.webp","B10":"B10-yawning-portal.webp","B11":"B11-trollskull-alley.webp","B12":"B12-blackstaff-tower.webp","B13":"B13-castle-waterdeep.webp","B14":"B14-waterdeep-market.webp","B15":"B15-waterdeep-sewers.webp","B16":"B16-undermountain-entrance.webp","C01":"C01-adventurers-guild.webp","C02":"C02-merchant-guildhall.webp","C03":"C03-knightly-order-hall.webp","C04":"C04-secret-society-hideout.webp","C05":"C05-temple-congregation-hall.webp","C06":"C06-lord-council-chamber.webp","C07":"C07-barracks-training-yard.webp","C08":"C08-castle-armory.webp","C09":"C09-noble-reception-room.webp","C10":"C10-overland-trade-caravan.webp","C11":"C11-maritime-trade-fleet.webp","C12":"C12-correspondence-journal.webp","D01":"D01-sword-coast-road.webp","D02":"D02-faerun-forest.webp","D03":"D03-mountain-pass.webp","D04":"D04-river-valley-village.webp","D05":"D05-northern-glaciers.webp","D06":"D06-underdark.webp","D07":"D07-desert-ruins.webp","D08":"D08-tropical-jungle.webp","D09":"D09-ocean-voyage.webp","D10":"D10-ancient-ruins.webp","D11":"D11-cave-dungeon.webp","D12":"D12-faerun-town-street.webp","E01":"E01-legion-muster.webp","E02":"E02-legion-march.webp","E03":"E03-command-pavilion.webp","E04":"E04-frontline-messenger.webp","E05":"E05-field-infirmary.webp","E06":"E06-triumphant-return.webp","E07":"E07-pitched-battle.webp","E08":"E08-wall-defense.webp","E09":"E09-siege-camp.webp","E10":"E10-forest-ambush.webp","E11":"E11-mountain-pass-defense.webp","E12":"E12-naval-battle.webp","E13":"E13-underdark-war.webp","E14":"E14-arcane-battlefield.webp","E15":"E15-battlefield-parley.webp","E16":"E16-castle-surrender.webp","E17":"E17-postwar-reconstruction.webp","E18":"E18-war-council.webp","NWV01":"NWV01-neverwinter-panorama.webp","NWV02":"NWV02-neverwinter-dockside.webp","NWV03":"NWV03-neverwinter-river-bridge.webp","NWV04":"NWV04-castle-never.webp","NWV05":"NWV05-protectors-wall.webp","NWV06":"NWV06-blacklake.webp","NWV07":"NWV07-beached-leviathan.webp","NWV08":"NWV08-driftwood-tavern.webp","NWV09":"NWV09-moonstone-mask.webp","NWV10":"NWV10-dannars-mechanical-marvels.webp","NWV11":"NWV11-hall-of-justice.webp","NWV12":"NWV12-neverdeath-graveyard.webp","NWV13":"NWV13-house-of-knowledge.webp","NWV14":"NWV14-neverwinter-wood.webp","NWV15":"NWV15-mount-hotenow.webp","NWV16":"NWV16-thundertree.webp","NWV17":"NWV17-helms-hold.webp","NWV18":"NWV18-phandalin.webp","BGV01":"BGV01-baldurs-gate-panorama.webp","BGV02":"BGV02-rivington.webp","BGV03":"BGV03-wyrms-crossing.webp","BGV04":"BGV04-wyrms-rock.webp","BGV05":"BGV05-basilisk-gate.webp","BGV06":"BGV06-gray-harbor.webp","BGV07":"BGV07-elfsong-tavern.webp","BGV08":"BGV08-the-wide.webp","BGV09":"BGV09-lower-city-steeps.webp","BGV10":"BGV10-sorcerous-sundries.webp","BGV11":"BGV11-ramaziths-tower.webp","BGV12":"BGV12-water-queens-house.webp","BGV13":"BGV13-seatower-of-balduran.webp","BGV14":"BGV14-baldurs-mouth.webp","BGV15":"BGV15-manorborn.webp","BGV16":"BGV16-low-lantern.webp","BGV17":"BGV17-cliffside-cemetery.webp","BGV18":"BGV18-lower-city-sewers.webp","V7-01":"V7-01.webp","V7-02":"V7-02.webp","V7-03":"V7-03.webp","V7-04":"V7-04.webp","V7-05":"V7-05.webp","V7-06":"V7-06.webp","V7-07":"V7-07.webp","V7-08":"V7-08.webp","V7-09":"V7-09.webp","V7-10":"V7-10.webp","V7-11":"V7-11.webp","V7-12":"V7-12.webp","V7-13":"V7-13.webp","V7-14":"V7-14.webp","V7-15":"V7-15.webp","V7-16":"V7-16.webp","V7-17":"V7-17.webp","V7-18":"V7-18.webp","V7-19":"V7-19.webp","V7-23":"V7-23.webp","V7-24":"V7-24.webp","V10-01":"V10-01.webp","V10-02":"V10-02.webp","V10-03":"V10-03.webp","V10-04":"V10-04.webp","V10-05":"V10-05.webp","V10-06":"V10-06.webp","V10-07":"V10-07.webp","V10-08":"V10-08.webp","V10-09":"V10-09.webp","V10-10":"V10-10.webp","V10-11":"V10-11.webp","V10-12":"V10-12.webp","V10-13":"V10-13.webp","V10-14":"V10-14.webp","V10-15":"V10-15.webp","V10-16":"V10-16.webp"});
  const NAMES = Object.freeze({"A01":"《博德之门 3》原战役","A02":"费伦自由冒险","A03":"冒险者营地","A04":"临港旧货栈","A05":"百草街角药房","A06":"行会工匠铺","A07":"北区石砌联排宅","A08":"匕首滩河畔驿栈","A09":"安菲尔青草马庄","A10":"巨魔颅骨庄园","A11":"贵族庄园","A12":"法师高塔","B01":"深水城全景","B02":"深水城·城堡区","B03":"深水城·海港区","B04":"深水城·北区","B05":"深水城·贸易区","B06":"深水城·码头区","B07":"深水城·南区","B08":"深水城·野地区","B09":"死者之城","B10":"哈欠门酒馆","B11":"巨魔颅骨巷","B12":"黑杖塔","B13":"深水堡","B14":"大市场","B15":"深水城下水道","B16":"地脉迷城入口","C01":"冒险者公会","C02":"商会大厅","C03":"骑士团厅堂","C04":"地下组织暗堂","C05":"神殿礼拜堂","C06":"领主议事厅","C07":"兵营与校场","C08":"城堡军械库","C09":"贵族会客厅","C10":"陆路商队","C11":"海上商船队","C12":"往来手札","D01":"剑湾海岸大道","D02":"费伦古林","D03":"险峻山口","D04":"河谷村落","D05":"北境冰川","D06":"幽暗地域","D07":"荒漠遗迹","D08":"热带丛林","D09":"远海航行","D10":"古代遗迹","D11":"洞穴与地牢","D12":"普通城镇街道","E01":"军团集结","E02":"军团行军","E03":"前线帅帐","E04":"前线信使","E05":"战地医护","E06":"凯旋归城","E07":"野战交锋","E08":"城墙守御","E09":"围城营地","E10":"林间伏击","E11":"隘口拒敌","E12":"海上接战","E13":"地底战事","E14":"奥术战场","E15":"战前交涉","E16":"城池受降","E17":"战后重建","E18":"军事会议","NWV01":"无冬城全景","NWV02":"无冬城·港口栈桥","NWV03":"无冬河桥景","NWV04":"无冬堡","NWV05":"护城者之墙","NWV06":"蓝湖（黑湖区）","NWV07":"搁浅的利维坦","NWV08":"浮木酒馆","NWV09":"月石面具","NWV10":"丹纳尔的机械奇迹","NWV11":"正义之厅","NWV12":"永逝墓园","NWV13":"知识之殿","NWV14":"无冬森林","NWV15":"霍特诺山","NWV16":"雷鸣之树","NWV17":"海姆之握","NWV18":"凡达林","BGV01":"博德之门全景","BGV02":"利文顿","BGV03":"飞龙关桥市","BGV04":"飞龙岩","BGV05":"石化蜥蜴门","BGV06":"灰港","BGV07":"精灵之歌酒馆","BGV08":"宽阔广场","BGV09":"下城街巷（陡坡区）","BGV10":"巫术杂货店","BGV11":"拉玛吉斯高塔","BGV12":"水之女王之家","BGV13":"巴尔德兰海塔","BGV14":"博德之口","BGV15":"上城庄园街","BGV16":"低悬灯笼","BGV17":"悬崖边公墓","BGV18":"下城地下水道","V7-01":"巍京日城","V7-02":"巍京月城","V7-03":"巍京浮空天城","V7-04":"上阳","V7-05":"南皋","V7-06":"上吴","V7-07":"抚州","V7-08":"伏鸿","V7-09":"蝰门关","V7-10":"龙门关","V7-11":"鳌门关","V7-12":"西疆绿洲商路","V7-13":"黑雷神都","V7-14":"赤雷鸣京","V7-15":"樱原春望城","V7-16":"风涛天座圣峰","V7-17":"夫桅黑流港","V7-18":"回潮阶渡口","V7-19":"胧忆岛八咫门驿局","V7-23":"西境矿冶工厂","V7-24":"鲛人海底聚落","V10-01":"南离","V10-02":"蕹昌","V10-03":"松风港","V10-04":"崎峡","V10-05":"雪掩峡","V10-06":"秋虹城","V10-07":"落霞大社","V10-08":"鹰回城","V10-09":"丹叶城","V10-10":"浅沙堰","V10-11":"风津神社","V10-12":"雪顶峰","V10-13":"双礁渡","V10-14":"紫玉林","V10-15":"陆央湖","V10-16":"北原藩"});
  const FOCALS = Object.freeze({"A01":"50% 42%","A02":"50% 45%","A03":"50% 52%","A04":"50% 50%","A05":"50% 46%","A06":"50% 48%","A07":"50% 44%","A08":"50% 48%","A09":"50% 50%","A10":"50% 42%","A11":"50% 42%","A12":"50% 35%","B01":"50% 45%","B02":"50% 44%","B03":"50% 45%","B04":"50% 44%","B05":"50% 48%","B06":"50% 48%","B07":"50% 48%","B08":"50% 50%","B09":"50% 48%","B10":"50% 45%","B11":"50% 48%","B12":"50% 35%","B13":"50% 38%","B14":"50% 48%","B15":"50% 52%","B16":"50% 48%","C01":"50% 45%","C02":"50% 45%","C03":"50% 42%","C04":"50% 48%","C05":"50% 40%","C06":"50% 42%","C07":"50% 48%","C08":"50% 48%","C09":"50% 45%","C10":"50% 48%","C11":"50% 48%","C12":"50% 50%","D01":"50% 48%","D02":"50% 48%","D03":"50% 45%","D04":"50% 48%","D05":"50% 45%","D06":"50% 48%","D07":"50% 48%","D08":"50% 48%","D09":"50% 48%","D10":"50% 45%","D11":"50% 50%","D12":"50% 48%","E01":"50% 45%","E02":"50% 48%","E03":"50% 45%","E04":"50% 45%","E05":"50% 48%","E06":"50% 44%","E07":"50% 48%","E08":"50% 42%","E09":"50% 48%","E10":"50% 48%","E11":"50% 45%","E12":"50% 48%","E13":"50% 48%","E14":"50% 45%","E15":"50% 45%","E16":"50% 42%","E17":"50% 46%","E18":"50% 44%","NWV01":"50% 44%","NWV02":"52% 48%","NWV03":"50% 46%","NWV04":"50% 40%","NWV05":"50% 45%","NWV06":"50% 46%","NWV07":"52% 44%","NWV08":"50% 45%","NWV09":"50% 44%","NWV10":"52% 48%","NWV11":"50% 42%","NWV12":"50% 48%","NWV13":"50% 42%","NWV14":"50% 48%","NWV15":"50% 40%","NWV16":"50% 44%","NWV17":"50% 44%","NWV18":"50% 48%","BGV01":"50% 45%","BGV02":"52% 48%","BGV03":"50% 45%","BGV04":"50% 42%","BGV05":"50% 45%","BGV06":"50% 46%","BGV07":"50% 45%","BGV08":"50% 46%","BGV09":"50% 48%","BGV10":"50% 46%","BGV11":"50% 36%","BGV12":"50% 44%","BGV13":"50% 42%","BGV14":"50% 46%","BGV15":"50% 44%","BGV16":"52% 48%","BGV17":"50% 46%","BGV18":"50% 50%","V7-01":"50% 50%","V7-02":"50% 50%","V7-03":"50% 50%","V7-04":"50% 50%","V7-05":"50% 50%","V7-06":"50% 50%","V7-07":"50% 50%","V7-08":"50% 50%","V7-09":"50% 50%","V7-10":"50% 50%","V7-11":"50% 50%","V7-12":"50% 50%","V7-13":"50% 50%","V7-14":"50% 50%","V7-15":"50% 50%","V7-16":"50% 50%","V7-17":"50% 50%","V7-18":"50% 50%","V7-19":"50% 50%","V7-23":"50% 50%","V7-24":"50% 50%","V10-01":"50% 50%","V10-02":"50% 50%","V10-03":"50% 50%","V10-04":"50% 50%","V10-05":"50% 50%","V10-06":"50% 50%","V10-07":"50% 50%","V10-08":"50% 50%","V10-09":"50% 50%","V10-10":"50% 50%","V10-11":"50% 50%","V10-12":"50% 50%","V10-13":"50% 50%","V10-14":"50% 50%","V10-15":"50% 50%","V10-16":"50% 50%"});
  const EXACT = Object.freeze({"neverwinter-319-501":"NWV07","neverwinter-655-299":"NWV06","neverwinter-927-222":"NWV08","neverwinter-500-551":"NWV04","neverwinter-1118-781":"NWV05","neverwinter-1392-450":"NWV05","neverwinter-377-383":"NWV10","neverwinter-315-640":"NWV02","neverwinter-612-566":"NWV03","neverwinter-386-525":"NWV08","neverwinter-1187-296":"NWV05","neverwinter-90-1034":"NWV02","neverwinter-504-935":"NWV05","neverwinter-777-839":"NWV12","neverwinter-687-929":"NWV12","neverwinter-379-667":"NWV11","neverwinter-659-393":"NWV06","neverwinter-768-578":"NWV13","neverwinter-566-897":"NWV08","neverwinter-349-404":"NWV06","neverwinter-298-444":"NWV05","neverwinter-648-614":"NWV13","neverwinter-1277-466":"C02","neverwinter-187-633":"NWV09","neverwinter-401-369":"NWV08","neverwinter-1134-561":"NWV03","neverwinter-698-854":"NWV12","neverwinter-113-97":"NWV02","neverwinter-1289-291":"NWV06","neverwinter-998-274":"NWV01","neverwinter-746-755":"NWV05","neverwinter-1038-685":"NWV08","neverwinter-456-647":"NWV03","neverwinter-334-642":"NWV02","neverwinter-561-474":"C05","neverwinter-345-755":"NWV12","neverwinter-657-645":"NWV11","neverwinter-477-729":"A06","neverwinter-524-329":"NWV06","neverwinter-814-691":"NWV05","neverwinter-562-636":"NWV03","neverwinter-607-697":"NWV11","baldur-355-317":"BGV01","baldur-698-317":"BGV05","baldur-259-208":"BGV05","baldur-201-314":"BGV15","baldur-770-485":"BGV05","baldur-322-383":"BGV09","baldur-455-229":"BGV05","baldur-254-305":"BGV15","baldur-259-449":"BGV15","baldur-198-534":"BGV13","baldur-389-553":"BGV13","baldur-169-296":"BGV15","baldur-1483-718":"BGV04","baldur-1470-553":"BGV02","baldur-314-341":"BGV15","baldur-290-354":"BGV15","baldur-220-407":"BGV15","baldur-508-327":"BGV14","baldur-415-387":"BGV06","baldur-1468-671":"BGV03","baldur-601-262":"BGV10","baldur-298-246":"BGV11","baldur-403-436":"BGV12","baldur-486-265":"BGV07","baldur-605-467":"BGV16","baldur-609-343":"BGV07","baldur-878-579":"BGV17","baldur-241-667":"BGV18","baldur-476-544":"BGV06","baldur-1558-912":"BGV02","baldur-1462-753":"BGV03","baldur-364-248":"BGV08","baldur-365-354":"BGV09","baldur-196-507":"BGV15","baldur-285-472":"BGV09","baldur-535-250":"BGV09","baldur-724-441":"BGV09","baldur-619-362":"BGV09","baldur-261-584":"BGV13","baldur-274-255":"BGV07","baldur-264-338":"BGV07","baldur-523-287":"BGV07","baldur-223-459":"BGV15","baldur-240-421":"BGV15","baldur-202-482":"BGV15","baldur-264-512":"BGV15","baldur-180-404":"BGV15","baldur-276-487":"BGV15","baldur-139-527":"BGV15","baldur-253-334":"BGV15","baldur-377-370":"BGV15","baldur-273-323":"BGV15","baldur-903-617":"BGV06","baldur-757-689":"BGV06","baldur-813-613":"BGV06","baldur-882-513":"BGV17","baldur-752-469":"BGV06","baldur-742-551":"BGV17","baldur-215-160":"BGV02","baldur-913-162":"BGV02","baldur-962-131":"BGV08","baldur-813-231":"BGV02","baldur-1114-176":"BGV02","baldur-1400-350":"BGV02","baldur-1401-603":"BGV02","baldur-1060-310":"BGV01","baldur-1636-959":"BGV02","baldur-64-100":"D01","nw-p6c-pe-plaza":"NWV05","nw-p6c-pe-market":"NWV05","nw-p6c-pe-notice":"NWV11","nw-p6c-pe-tax":"NWV11","nw-p6c-pe-court":"NWV11","nw-p6c-pe-prison":"NWV11","nw-p6c-pe-mint":"NWV05","nw-p6c-pe-post":"C02","nw-p6c-pe-well":"NWV05","nw-p6c-pe-bell":"NWV05","nw-p6c-pe-bath":"NWV05","nw-p6c-pe-stable":"NWV05","nw-p6c-pe-clinic":"C05","nw-p6c-pe-grave-gate":"NWV12","nw-p6c-pe-wall-south":"NWV05","nw-p6c-pe-wall-sw":"NWV11","nw-p6c-pe-wall-mid":"NWV05","nw-p6c-pe-barracks":"NWV11","nw-p6c-pe-mintarn":"NWV11","nw-p6c-pe-quiver":"NWV05","nw-p6c-pe-anvil":"A06","nw-p6c-pe-tannery":"A06","nw-p6c-pe-alch":"NWV05","nw-p6c-pe-scribe":"NWV13","nw-p6c-pe-tailor":"NWV05","nw-p6c-pe-jewel":"NWV05","nw-p6c-pe-bakery":"NWV05","nw-p6c-pe-tav-harp":"NWV08","nw-p6c-pe-tav-hound":"NWV08","nw-p6c-pe-tav-stag":"NWV08","nw-p6c-pe-carpenter":"A06","nw-p6c-pe-ropes":"NWV05","nw-p6c-pe-spice":"NWV05","nw-p6c-pe-pawnbroker":"NWV05","nw-p6c-pe-glass":"NWV10","nw-p6c-pe-books":"NWV13","nw-p6c-pe-storage":"A04","nw-p6c-pe-street-high":"NWV05","nw-p6c-pe-street-lore":"NWV05","nw-p6c-pe-alley-coin":"NWV05","nw-p6c-pe-temple-tymor":"NWV11","nw-p6c-pe-guild-build":"C02","nw-p6c-dk-pier-1":"NWV02","nw-p6c-dk-pier-2":"NWV02","nw-p6c-dk-pier-3":"NWV02","nw-p6c-dk-harbormaster":"NWV02","nw-p6c-dk-beacon":"NWV02","nw-p6c-dk-fishmarket":"NWV02","nw-p6c-dk-warehouse-n":"NWV02","nw-p6c-dk-warehouse-s":"NWV02","nw-p6c-dk-shipwright":"NWV02","nw-p6c-dk-sailmaker":"NWV02","nw-p6c-dk-tav-anchor":"NWV08","nw-p6c-dk-inn-gull":"NWV08","nw-p6c-dk-smuggle-stair":"D11","nw-p6c-dk-ferry":"NWV02","nw-p6c-dk-moon-jetty":"NWV02","nw-p6c-dk-castle-quay":"NWV02","nw-p6c-dk-umberlee":"NWV02","nw-p6c-dk-docks-lane":"NWV02","nw-p6c-bl-northgate":"NWV05","nw-p6c-bl-westgate":"NWV05","nw-p6c-bl-promenade":"NWV06","nw-p6c-bl-island-gazebo":"NWV06","nw-p6c-bl-salon":"NWV09","nw-p6c-bl-library":"NWV06","nw-p6c-bl-estate-n":"NWV06","nw-p6c-bl-estate-e":"NWV06","nw-p6c-bl-estate-w":"NWV06","nw-p6c-bl-estate-s":"NWV06","nw-p6c-bl-perfume":"NWV06","nw-p6c-bl-clock":"NWV10","nw-p6c-bl-art":"NWV06","nw-p6c-bl-inn-swan":"NWV09","nw-p6c-bl-tav-willow":"NWV09","nw-p6c-bl-watch":"NWV06","nw-p6c-bl-apothecary":"NWV06","nw-p6c-bl-temple-selune":"NWV11","nw-p6c-bl-stables":"NWV06","nw-p6c-bl-street-noble":"NWV06","nw-p6c-bl-street-old":"NWV06","nw-p6c-bl-alley-whisper":"NWV06","nw-p6c-bl-school":"NWV06","nw-p6c-bl-sewer":"D11","nw-p6c-bl-fountain":"NWV06","nw-p6c-rv-eastgate":"NWV05","nw-p6c-rv-ne-tower":"NWV11","nw-p6c-rv-mill":"A06","nw-p6c-rv-sawmill":"A06","nw-p6c-rv-dye":"A06","nw-p6c-rv-foundry":"A06","nw-p6c-rv-alch-row":"NWV03","nw-p6c-rv-mage-shop":"NWV01","nw-p6c-rv-guild-merch":"NWV03","nw-p6c-rv-guild-mason":"A06","nw-p6c-rv-tav-ember":"NWV08","nw-p6c-rv-inn-moon":"NWV01","nw-p6c-rv-market-e":"NWV03","nw-p6c-rv-stable-e":"NWV03","nw-p6c-rv-shrine-gond":"NWV11","nw-p6c-rv-shrine-sune":"NWV03","nw-p6c-rv-tower-plaza":"NWV03","nw-p6c-rv-ruin-cellar":"D11","nw-p6c-rv-river-bridge-e":"NWV03","nw-p6c-rv-canal":"NWV03","nw-p6c-rv-warehouse-e":"A04","nw-p6c-rv-street-river":"NWV03","nw-p6c-rv-street-moon":"NWV01","nw-p6c-rv-clinic-e":"C05","nw-p6c-rv-watch-e":"NWV11","nw-p6c-rv-bakery-e":"NWV03","nw-p6c-td-barricade-w":"NWV11","nw-p6c-td-barricade-n":"NWV11","nw-p6c-td-barricade-e":"NWV11","nw-p6c-td-camp":"NWV11","nw-p6c-td-smith-t":"A06","nw-p6c-td-inn-banner":"NWV08","nw-p6c-td-se-gate":"NWV05","nw-p6c-td-ruin-plaza":"NWV05","nw-p6c-td-mason-t":"A06","nw-p6c-td-shrine-t":"NWV11","nw-p6c-td-street-east":"NWV05","nw-p6c-td-lookout":"NWV05","nw-p6c-td-old-well":"NWV05","nw-p6c-td-herb":"NWV05","nw-p6c-td-watch-s":"NWV11","nw-p6c-td-scrap":"NWV05","nw-p6c-nd-chapel":"NWV12","nw-p6c-nd-keeper":"NWV12","nw-p6c-nd-crypt-old":"NWV12","nw-p6c-nd-garden":"NWV12","nw-p6c-nd-gate-e":"NWV12","nw-p6c-nd-south-wall":"NWV12","bg-p6c-uc-caldwell":"BGV15","bg-p6c-uc-belt":"BGV15","bg-p6c-uc-ravengard":"BGV15","bg-p6c-uc-stelmane":"BGV15","bg-p6c-uc-oberon":"BGV15","bg-p6c-uc-portyr":"BGV15","bg-p6c-uc-dlusker":"BGV15","bg-p6c-uc-durinbold":"BGV15","bg-p6c-uc-eltan":"BGV15","bg-p6c-uc-wide-statue":"BGV15","bg-p6c-uc-wide-stall":"BGV08","bg-p6c-uc-wide-book":"BGV15","bg-p6c-uc-salon":"BGV07","bg-p6c-uc-jeweler":"BGV15","bg-p6c-uc-tailor":"BGV15","bg-p6c-uc-apothecary":"BGV15","bg-p6c-uc-watch-post":"BGV15","bg-p6c-uc-archive":"BGV15","bg-p6c-uc-court":"BGV15","bg-p6c-uc-temple-oghma":"BGV15","bg-p6c-uc-temple-helm":"BGV15","bg-p6c-uc-temple-sune":"BGV15","bg-p6c-uc-temple-ilmater":"BGV15","bg-p6c-uc-fountain":"BGV15","bg-p6c-uc-garden-pub":"BGV15","bg-p6c-uc-stables":"BGV15","bg-p6c-uc-alley-silk":"BGV15","bg-p6c-uc-alley-banner":"BGV15","bg-p6c-uc-watch-citadel-y":"BGV15","bg-p6c-uc-inn-griffon":"BGV07","bg-p6c-uc-courier":"BGV15","bg-p6c-uc-baths":"BGV15","bg-p6c-uc-old-gate-n":"BGV15","bg-p6c-uc-wall-tower-s":"BGV15","bg-p6c-lc-basilisk-inn":"BGV07","bg-p6c-lc-guild-smith":"BGV09","bg-p6c-lc-guild-thief":"BGV09","bg-p6c-lc-smithy-1":"BGV09","bg-p6c-lc-smithy-2":"A06","bg-p6c-lc-leather":"BGV09","bg-p6c-lc-alch-1":"A05","bg-p6c-lc-alch-2":"A05","bg-p6c-lc-pawn":"BGV09","bg-p6c-lc-bookbind":"A06","bg-p6c-lc-bakery-l":"BGV09","bg-p6c-lc-butcher":"BGV09","bg-p6c-lc-tailor-l":"BGV09","bg-p6c-lc-stable-l":"BGV09","bg-p6c-lc-courier-l":"BGV14","bg-p6c-lc-temple-gond":"BGV09","bg-p6c-lc-temple-tym":"BGV09","bg-p6c-lc-barracks-ff":"BGV09","bg-p6c-lc-barracks-st":"BGV09","bg-p6c-lc-bloom-park":"BGV09","bg-p6c-lc-bloom-shop":"BGV09","bg-p6c-lc-steeps-stair":"BGV09","bg-p6c-lc-eastway-plaza":"BGV09","bg-p6c-lc-brampton-inn":"BGV07","bg-p6c-lc-brampton-coop":"A06","bg-p6c-lc-alley-shadow":"BGV09","bg-p6c-lc-alley-heap":"BGV09","bg-p6c-lc-warehouse-l":"A04","bg-p6c-lc-storage-l":"A04","bg-p6c-lc-clinic-l":"BGV09","bg-p6c-lc-moneylender":"BGV09","bg-p6c-lc-theatre":"BGV09","bg-p6c-lc-school-l":"BGV09","bg-p6c-lc-watch-l":"BGV09","bg-p6c-lc-tanner":"A06","bg-p6c-gh-pier-w":"BGV06","bg-p6c-gh-pier-c":"BGV06","bg-p6c-gh-pier-e":"BGV06","bg-p6c-gh-pier-f":"BGV06","bg-p6c-gh-customs":"BGV06","bg-p6c-gh-harbormaster":"BGV06","bg-p6c-gh-lighthouse":"BGV06","bg-p6c-gh-drydock":"BGV06","bg-p6c-gh-chandler":"BGV06","bg-p6c-gh-fish":"BGV06","bg-p6c-gh-sail":"BGV06","bg-p6c-gh-spice-wh":"BGV06","bg-p6c-gh-quarantine":"BGV06","bg-p6c-gh-tav-oar":"BGV16","bg-p6c-gh-inn-tide":"BGV16","bg-p6c-gh-smug-cove":"BGV18","bg-p6c-gh-street":"BGV06","bg-p6c-oc-bg-yard":"BGV02","bg-p6c-oc-bg-inn":"BGV02","bg-p6c-oc-bg-horse":"BGV02","bg-p6c-oc-bg-smith":"BGV02","bg-p6c-oc-bg-shrine":"C05","bg-p6c-oc-nc-chapel1":"C05","bg-p6c-oc-nc-inn":"BGV02","bg-p6c-oc-nc-herb":"BGV02","bg-p6c-oc-nc-square":"BGV02","bg-p6c-oc-lc-bazaar":"BGV08","bg-p6c-oc-lc-gate":"BGV08","bg-p6c-oc-lc-tea":"BGV08","bg-p6c-oc-lc-smith":"BGV08","bg-p6c-oc-lc-inn":"BGV08","bg-p6c-oc-se-quarry":"BGV02","bg-p6c-oc-se-tav":"BGV02","bg-p6c-oc-se-stable":"BGV02","bg-p6c-oc-wk-keep":"BGV02","bg-p6c-oc-wk-mill":"BGV02","bg-p6c-oc-wk-inn":"BGV02","bg-p6c-oc-wk-road":"BGV02","bg-p6c-oc-td-crypt":"BGV17","bg-p6c-oc-td-digger":"BGV17","bg-p6c-oc-td-ruin":"BGV17","bg-p6c-oc-rv-barge":"BGV06","bg-p6c-oc-rv-hemp":"BGV06","bg-p6c-oc-rv-inn":"BGV06","bg-p6c-oc-sf-market":"BGV02","bg-p6c-oc-sf-tav":"BGV02","bg-p6c-oc-sf-pen":"BGV02","bg-p6c-oc-sf-tanner":"BGV02","bg-p6c-oc-ts-shrine-1":"C05","bg-p6c-oc-ts-inn":"BGV02","bg-p6c-oc-ts-tea":"BGV02","bg-p6c-oc-ts-road":"BGV02","bg-p6c-oc-dh-lookout":"BGV01","bg-p6c-wc-gate-n":"BGV03","bg-p6c-wc-market":"BGV03","bg-p6c-wc-inn-caress":"BGV07","bg-p6c-wc-smithy":"BGV03","bg-p6c-wc-alch":"BGV03","bg-p6c-wc-barracks":"BGV04","bg-p6c-wc-pier":"BGV04","bg-p6c-rv-inn-1":"BGV02","bg-p6c-rv-smithy":"BGV02","bg-p6c-rv-mill":"BGV02","bg-p6c-rv-barn":"BGV02","bg-p6c-rv-well":"BGV02","bg-p6c-rv-stable":"BGV02","bg-p6c-rv-post":"BGV02","bg-p6c-rv-bakery":"BGV02","bg-p6c-rv-beach":"BGV02","bg-p6c-rv-shrine":"BGV02","bg-p6c-rv-road-s":"BGV02","bg-p6c-uc-grate-harbor":"BGV18","bg-p6c-uc-grate-basilisk":"BGV18","bg-p6c-uc-grate-bloom":"BGV18","bg-p6c-uc-cistern":"BGV18","bg-p6c-uc-grate-rivington":"BGV18","east-map.ct.weijing":"V7-01","east-map.landmark.weijing":"V7-01","east-map.ct.shangyang":"V7-04","east-map.landmark.shangyang":"V7-04","east-map.ct.nangao":"V7-05","east-map.landmark.nangao":"V7-05","east-map.ct.shangwu":"V7-06","east-map.landmark.shangwu":"V7-06","east-map.ct.fuzhou":"V7-07","east-map.landmark.fuzhou":"V7-07","east-map.ct.fuhong":"V7-08","east-map.landmark.fuhong":"V7-08","east-map.ct.kuimen":"V7-09","east-map.landmark.kuimen":"V7-09","east-map.ct.longmen":"V7-10","east-map.landmark.longmen":"V7-10","east-map.ct.aomen":"V7-11","east-map.landmark.aomen":"V7-11","east-map.hg.shendu":"V7-13","east-map.landmark.hg.shendu":"V7-13","east-map.hg.mingjing":"V7-14","east-map.hg.chilei":"V7-14","east-map.landmark.hg.mingjing":"V7-14","east-map.hg.chunwang":"V7-15","east-map.hg.yingyuan":"V7-15","east-map.landmark.hg.chunwang":"V7-15","east-map.hg.tianzuo":"V7-16","east-map.landmark.hg.tianzuo":"V7-16","east-map.hg.heiliu":"V7-17","east-map.landmark.hg.heiliu":"V7-17","east-map.nav.huichao":"V7-18","east-map.nav.obojima":"V7-19","east-map.ct.nanli":"V10-01","east-map.ct.wengchang":"V10-02","east-map.hg.songfeng":"V10-03","east-map.hg.qixia":"V10-04","east-map.hg.xueyan":"V10-05","east-map.hg.qiuhong":"V10-06","east-map.hg.luoxia":"V10-07","east-map.hg.yinghui":"V10-08","east-map.hg.danye":"V10-09","east-map.hg.qiansha":"V10-10","east-map.hg.fengjin":"V10-11","east-map.hg.xueding":"V10-12","east-map.hg.shuangqiao":"V10-13","east-map.hg.ziyu":"V10-14","east-map.hg.heilei.lake":"V10-15","east-map.hg.beiyuan":"V10-16","east-map.hg.heilei":"V10-15","east-map.hg.fengtao":"V10-16"});
  const STARTS = Object.freeze({"wd_south_gate":"B07","wd_castle_ward":"B02","wd_sea_ward":"B03","wd_north_ward":"B04","wd_trades_ward":"B05","wd_dock_ward":"B06","wd_field_ward":"B08","nw_docks":"NWV02","nw_dolphin_bridge":"NWV03","bgfree_rivington":"BGV02","bgfree_crossing":"BGV03","bgfree_lower":"BGV05","bgfree_elfsong":"BGV07","bgfree_port":"BGV06","bgfree_upper":"BGV08","daggerford":"A08","amphail":"A09","ct.weijing.jiuying":"V7-02","ct.shangyang.west-market":"V7-04","ct.shangyang.tongjing":"V7-04","ct.nangao.forge":"V7-05","ct.shangwu.baiye":"V7-06","ct.fuzhou.outer-port":"V7-07","ct.fuhong.market":"V7-08","ct.kuimen.market":"V7-09","ct.longmen.grain":"V7-10","ct.aomen.ferry":"V7-11","ct.baishipu":"V7-12","hg.chilei.mingjing":"V7-14","hg.yingyuan.chunwang":"V7-15","hg.fuwei.heiliu":"V7-17","hg.jihai.huichao":"V7-18","ob.bazhi.post":"V7-19","ct.weijing.chengtian":"V7-01","ct.nanli.city":"V10-01","ct.wengchang.city":"V10-02","hg.heilei.luyang":"V10-15","hg.fengtao.beiyuan":"V10-16"});

  const urlFor = (code, baseOverride) => {
    const f = FILES[code];
    if (!f) return '';
    const b = baseOverride !== undefined ? baseOverride : BASE;
    return b + 'art/scenes/' + f;
  };
  const focalOf = code => FOCALS[code] || '50% 45%';
  const labelOf = code => NAMES[code] || '';

  const txt = x => String(x ?? '').normalize('NFKC').trim();
  const isWD = s => /深水城|Waterdeep|巨魔颅|哈欠门|黑杖塔|深水堡|死者之城|亡者城|骷髅港|地脉迷城/iu.test(s);
  const isNW = s => /(?:无冬城|無冬城|Neverwinter(?!\s+(?:Wood|Woods|Forest|River))|护城者|蓝湖|黑湖|月石面具|浮木酒馆|丹纳尔|搁浅的利维坦|永逝墓园|无冬堡|无冬河|海豚桥|睡龙桥|飞龙桥|冬盾|塔马伦|知识之殿|正义之厅|裸板|耀蛇|铁壶|七星广场|月之碎片)/iu.test(s);
  const isNWOut = s => /(?:无冬森林|Neverwinter\s+(?:Wood|Woods|Forest)|霍特诺|Mount\s+Hotenow|雷鸣之树|Thundertree|海姆之握|Helm.?s\s+Hold|凡达林|Phandalin|雷隆|Leilon|终北港|拉斯特港|Port\s+Llast|风暴沉船|Stormwreck)/iu.test(s);
  const isBG = s => /(?:博德之门(?!\s*3|\s*III|代|游戏|卡|角色卡)|博德城|Baldur.?s\s+Gate(?!\s*3)|利文顿|里文顿|Rivington|飞龙关|飞龙岩|Wyrm.?s\s+(?:Crossing|Rock)|石化蜥蜴门|Basilisk\s+Gate|灰港|Gray\s+Harbor|精灵之歌|Elfsong|巫术杂货|Sorcerous\s+Sundries|拉玛吉斯|Ramazith|水之女王|Water\s+Queen|巴尔德兰海塔|Seatower|博德之口|Baldur.?s\s+Mouth|低悬灯笼|Low\s+Lantern|悬崖边公墓|Cliffside\s+Cemetery|宽阔广场|The\s+Wide|上城区|下城区|下城东街|庄园区|Manorborn|陡坡区|The\s+Steeps|堆边区|花岭区|布兰普顿|东大道|黑门区|北礼拜堂|诺洛兰|小卡林杉|石眼区|白堡|残垣区|河脉区|猪蹄区|双歌区|尘鹰丘|夏芮丝|丹瑟隆)/iu.test(s);

  function pickCode(opts = {}) {
    const startId = txt(opts.startId);
    if (startId && STARTS[startId]) return STARTS[startId];

    const pid = txt(opts.placeId);
    if (pid && EXACT[pid]) return EXACT[pid];

    const name = txt(opts.placeName);
    const region = txt(opts.region);
    const district = txt(opts.district);
    const cat = txt(opts.category);
    const all = [region, district, name].filter(Boolean).join(' ');
    const eastExact=Object.freeze({"日城":"V7-01","日城书院":"V7-01","巍京日城":"V7-01","巍京":"V7-01","月城":"V7-02","月城街市":"V7-02","巍京月城":"V7-02","旧影坊":"V7-02","天城":"V7-03","浮空天城":"V7-03","登天阶":"V7-03","巍京浮空天城":"V7-03","上阳":"V7-04","上阳西市":"V7-04","铜井坊":"V7-04","南皋":"V7-05","铸坊街":"V7-05","上吴":"V7-06","百业桥":"V7-06","抚州":"V7-07","抚州外港":"V7-07","抚州·外港":"V7-07","伏鸿":"V7-08","榕下市":"V7-08","蝰门关":"V7-09","蝰门关·马市":"V7-09","龙门关":"V7-10","龙门关·运粮场":"V7-10","鳌门关":"V7-11","鳌门关·旧渡":"V7-11","白石铺":"V7-12","西疆绿洲":"V7-12","长牙之路":"V7-12","黑雷神都":"V7-13","神都":"V7-13","黑雷·神都":"V7-13","赤雷鸣京":"V7-14","鸣京":"V7-14","赤雷 · 鸣京":"V7-14","赤雷·鸣京":"V7-14","樱原春望城":"V7-15","春望城":"V7-15","樱原 · 春望城":"V7-15","樱原·春望城":"V7-15","天座圣峰":"V7-16","风涛·天座圣峰":"V7-16","夫桅黑流港":"V7-17","黑流港":"V7-17","夫桅·黑流港":"V7-17","回潮阶":"V7-18","回潮阶渡口":"V7-18","八咫门驿局":"V7-19","胧忆岛八咫门驿局":"V7-19","胧忆岛":"V7-19","青脊矿镇":"V7-23","西境四厂外围":"V7-23","西境矿冶工厂":"V7-23","鲛人海底聚落":"V7-24","鲛人聚落":"V7-24","海底城邦":"V7-24","南离":"V10-01","蕹昌":"V10-02","松风港":"V10-03","崎峡":"V10-04","雪掩峡":"V10-05","秋虹城":"V10-06","落霞大社":"V10-07","鹰回城":"V10-08","丹叶城":"V10-09","浅沙堰":"V10-10","风津神社":"V10-11","雪顶峰":"V10-12","双礁渡":"V10-13","紫玉林":"V10-14","陆央湖":"V10-15","北原藩":"V10-16","黑雷 · 陆央湖":"V10-15","风涛 · 北原藩":"V10-16","巍京·承天埠":"V7-01","巍京·旧影坊":"V7-02","上吴·百业桥":"V7-06","上阳·西市":"V7-04","上阳·铜井坊":"V7-04","南皋·铸坊街":"V7-05","伏鸿·榕下市":"V7-08","黑雷·陆央湖":"V10-15","风涛·北原藩":"V10-16","樱原国·春望城":"V7-15","畿海·回潮阶":"V7-18","胧忆岛·八咫门驿局":"V7-19"});
    if (name&&Object.hasOwn(eastExact,name)) return eastExact[name];
    const cityKey = txt(opts.mapKey) || (isNW(all) ? 'neverwinter' : isBG(all) ? 'baldur' : isWD(all) ? 'waterdeep' : isNWOut(all) ? 'nw-around' : '');

    // 1. Surrounding Neverwinter settlements & wilderness (specific before city!)
    if (/无冬森林|Neverwinter\s+(?:Wood|Woods|Forest)/iu.test(all)) return 'NWV14';
    if (/霍特诺|Mount\s+Hotenow/iu.test(all)) return 'NWV15';
    if (/雷鸣之树|Thundertree/iu.test(all)) return 'NWV16';
    if (/海姆之握|Helm.?s\s+Hold/iu.test(all)) return 'NWV17';
    if (/凡达林|Phandalin/iu.test(all)) return 'NWV18';
    if (/雷隆|Leilon|风暴沉船|Stormwreck|终北港|拉斯特港|Port\s+Llast/iu.test(all)) return 'D01';

    // 2. Neverwinter exact places & districts (NEVER Waterdeep B01..B16!)
    if (cityKey === 'neverwinter' || isNW(all)) {
      if (/搁浅的利维坦|Beached\s+Leviathan/iu.test(all)) return 'NWV07';
      if (/月石面具|Moonstone\s+Mask/iu.test(all)) return 'NWV09';
      if (/浮木酒馆|Driftwood\s+Tavern/iu.test(all)) return 'NWV08';
      if (/丹纳尔|机械奇迹|Dannar|齿轮|钟表|玻璃/iu.test(all)) return 'NWV10';
      if (/正义之厅|Hall\s+of\s+Justice|冬盾|裁审/iu.test(all)) return 'NWV11';
      if (/永逝墓园|Neverdeath|背叛者之墓|引灯礼拜堂|守墓|墓廊|静默石碑/iu.test(all)) return 'NWV12';
      if (/知识之殿|House\s+of\s+Knowledge|马斯卡多|抄书|旧卷书肆|奥格玛/iu.test(all)) return 'NWV13';
      if (/无冬堡|Castle\s+Never/iu.test(all)) return 'NWV04';
      if (/无冬河|海豚桥|睡龙桥|飞龙桥|东段木便桥|Bridge/iu.test(all)) return 'NWV03';
      if (/码头|栈桥|渔夫浮筏|港务|鱼市|造船|帆布|塔马伦|锈锚|海鸥|低潮石阶|灯塔/iu.test(all)) return 'NWV02';
      if (/蓝湖|黑湖|Bluelake|Blacklake|千面屋|杰索|维尔加德|银镜|霜冠|松影|垂柳|白鹅|淑妮/iu.test(all)) return 'NWV06';
      if (/护城者之墙|Wall|大裂隙|Chasm|裂隙|南门|东门|北门|西哨|七星广场|护城者/iu.test(all)) return 'NWV05';
      if (cat === '暗道' || /地下|墓室|旧水闸|断窖/iu.test(all)) return 'D11';
      if (cat === '食宿' || /酒馆|旅店|旅社|客栈|驿舍|清吧/iu.test(all)) return 'NWV08';
      if (cat === '神殿') return 'C05';
      if (cat === '仓储') return 'A04';
      if (cat === '工坊') return 'A06';
      if (cat === '商铺' && /药|草/.test(name)) return 'A05';
      if (cat === '行会') return 'C02';
      if (/无冬城|Neverwinter/iu.test(name) && !district) return 'NWV01';
      if (district === '蓝湖区') return 'NWV06';
      if (district === '码头区') return 'NWV02';
      if (district === '河区') return 'NWV03';
      if (district === '永逝墓园') return 'NWV12';
      if (district === '塔区') return 'NWV05';
      if (district === '护城者飞地') return 'NWV05';
      return 'NWV01';
    }

    // 3. Baldur's Gate exact places & districts (NEVER Waterdeep B01..B16!)
    if (cityKey === 'baldur' || isBG(all)) {
      if (/利文顿|里文顿|Rivington/iu.test(all)) return 'BGV02';
      if (/飞龙岩|Wyrm.?s\s+Rock/iu.test(all)) return 'BGV04';
      if (/飞龙关|Wyrm.?s\s+Crossing|丹瑟隆|夏芮丝/iu.test(all)) return 'BGV03';
      if (/石化蜥蜴门|Basilisk\s+Gate|黑龙门|悬崖门|堆门/iu.test(all)) return 'BGV05';
      if (/精灵之歌|Elfsong|羞愧的美人鱼|脸红的美人鱼|Blushing\s+Mermaid|三旧桶|三只老酒桶|头盔与斗篷|阔绰鲟鱼|挥霍鲟鱼/iu.test(all)) return 'BGV07';
      if (/巫术杂货|Sorcerous\s+Sundries/iu.test(all)) return 'BGV10';
      if (/拉玛吉斯|Ramazith/iu.test(all)) return 'BGV11';
      if (/水之女王|Water\s+Queen|海女堂|安博里/iu.test(all)) return 'BGV12';
      if (/巴尔德兰海塔|Seatower|海门/iu.test(all)) return 'BGV13';
      if (/博德之口|Baldur.?s\s+Mouth|售报/iu.test(all)) return 'BGV14';
      if (/低悬灯笼|Low\s+Lantern|潮声客栈|断桨酒馆/iu.test(all)) return 'BGV16';
      if (/悬崖边公墓|Cliffside\s+Cemetery|残垣区|Tumbledown|洞察公园|石棺坡/iu.test(all)) return 'BGV17';
      if (/宽阔广场|宽广场|The\s+Wide|小卡林杉|织毯集市/iu.test(all)) return 'BGV08';
      if (/下水道|暗渠|排水|蓄水池|砖渠|暗闸|涵洞|Sewer/iu.test(all)) return 'BGV18';
      if (/灰港|Gray\s+Harbor|会计事务所|港滨医院|河脉区|巴尔杜兰眺望|冲萨河|修船坞|航海/iu.test(all)) return 'BGV06';
      if (/庄园区|Manorborn|至高大厅|城卫堡垒|奇迹大厅|幸运女士|神殿区|上城区|贝尔特|斯泰尔梅恩|雷文加德|考德威尔|波提尔|奥伯隆|德卢斯克|杜林博尔德|埃尔坦|银盾|简纳斯|万萨姆普|胡恩|博尔穆尔|欧玛恩|里林|曼多尔凯/iu.test(all)) return 'BGV15';
      if (/陡坡区|The\s+Steeps|堆边区|花岭区|布兰普顿|东大道|下城区/iu.test(all)) return 'BGV09';
      if (/黑门区|北礼拜堂|诺洛兰|石眼区|白堡|猪蹄区|双歌区/iu.test(all)) return cat === '神殿' ? 'C05' : 'BGV02';
      if (cat === '食宿') return 'BGV07';
      if (cat === '仓储') return 'A04';
      if (cat === '工坊') return 'A06';
      if (cat === '商铺' && /药|草/.test(name)) return 'A05';
      if (cat === '神殿') return 'C05';
      if (/博德之门|博德城|Baldur.?s\s+Gate|尘鹰丘/iu.test(name) && !district) return 'BGV01';
      return 'BGV01';
    }

    // 4. Waterdeep exact places & wards
    if (cityKey === 'waterdeep' || isWD(all)) {
      if (/哈欠门|Yawning\s+Portal/iu.test(all)) return 'B10';
      if (/巨魔颅.*庄园|巨魔颅.*酒馆|Trollskull\s+Manor/iu.test(all)) return 'A10';
      if (/巨魔颅.*巷|Trollskull\s+Alley/iu.test(all)) return 'B11';
      if (/黑杖塔|Blackstaff/iu.test(all)) return 'B12';
      if (/深水堡|Castle\s+Waterdeep/iu.test(all)) return 'B13';
      if (/大市场|大集市|Market/iu.test(all)) return 'B14';
      if (/下水道|Sewer/iu.test(all)) return 'B15';
      if (/地脉迷城|Undermountain|骷髅港|Skullport/iu.test(all)) return 'B16';
      if (/死者之城|亡者城|City\s+of\s+the\s+Dead/iu.test(all)) return 'B09';
      if (/城堡区|Castle\s+Ward/iu.test(all)) return 'B02';
      if (/海港区|海区|Sea\s+Ward/iu.test(all)) return 'B03';
      if (/北区|North\s+Ward/iu.test(all)) return 'B04';
      if (/贸易区|Trades\s+Ward/iu.test(all)) return 'B05';
      if (/码头区|Dock\s+Ward/iu.test(all)) return 'B06';
      if (/南区|Southern\s+Ward/iu.test(all)) return 'B07';
      if (/野地区|Field\s+Ward/iu.test(all)) return 'B08';
      return 'B01';
    }

    // 5. Generic estates / Sword Coast / wilderness types
    if (/匕首滩|Daggerford/iu.test(all)) return 'A08';
    if (/安菲[尔爾]|Amphail/iu.test(all)) return 'A09';
    if (/货栈|仓库|warehouse/iu.test(all)) return 'A04';
    if (/药房|药铺|草药|炼金/iu.test(all)) return 'A05';
    if (/工坊|铁匠|铸造|木工|作坊/iu.test(all)) return 'A06';
    if (/联排宅|民居|residence/iu.test(opts.estateType || '')) return 'A07';
    if (/庄园|贵族|estate|mansion/iu.test(all)) return 'A11';
    if (/法师塔|巫师塔|tower/iu.test(all)) return 'A12';
    if (/营地|camp/iu.test(all)) return 'A03';
    if (/冒险者?公会|guild/iu.test(all)) return 'C01';
    if (/商会|商行/iu.test(all)) return 'C02';
    if (/骑士团/iu.test(all)) return 'C03';
    if (/神殿|教堂|圣堂/iu.test(all)) return 'C05';
    if (/森林|林地|wood|forest/iu.test(all)) return 'D02';
    if (/山|隘口|pass|mountain/iu.test(all)) return 'D03';
    if (/冰川|雪|icewind/iu.test(all)) return 'D05';
    if (/幽暗地域|underdark|menzo/iu.test(all)) return 'D06';
    if (/沙漠|荒漠|desert/iu.test(all)) return 'D07';
    if (/丛林|jungle|chult/iu.test(all)) return 'D08';
    if (/航海|海面|ocean|voyage/iu.test(all)) return 'D09';
    if (/遗迹|ruin/iu.test(all)) return 'D10';
    if (/洞穴|地牢|地下|dungeon|cave/iu.test(all)) return 'D11';
    if (/海岸|大道|road|coast/iu.test(all)) return 'D01';
    if (opts.fallback === 'opening_main') return 'A01';
    if (opts.fallback === 'opening_free') return 'A02';
    return 'D12';
  }

  function resolve(opts = {}) {
    if (opts.customBanner && typeof opts.customBanner === 'string' && /^(?:https?:|data:|blob:|\.\.?\/|\/)/i.test(opts.customBanner)) {
      return { code: 'CUSTOM', url: opts.customBanner, label: opts.customLabel || '自定义原画', focal: '50% 45%', tier: 'custom' };
    }
    const code = pickCode(opts);
    return { code, url: urlFor(code, opts.baseOverride), label: labelOf(code), focal: focalOf(code), tier: 'scene' };
  }

  // Shared full-screen lightbox (no external deps, Esc or backdrop closes cleanly!)
  function openLightbox(url, caption) {
    if (!url || typeof document === 'undefined') return;
    document.getElementById('v160-lightbox')?.remove();
    const wrap = document.createElement('div');
    wrap.id = 'v160-lightbox';
    wrap.className = 'v160-lightbox';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', caption || '场景原画');
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'v160-lightbox-close';
    closeBtn.textContent = '关闭';
    const img = document.createElement('img');
    img.src = url;
    img.alt = caption || '场景原画';
    img.decoding = 'async';
    const cap = document.createElement('div');
    cap.className = 'v160-lightbox-cap';
    cap.textContent = caption || '';
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    closeBtn.onclick = close;
    wrap.onclick = e => { if (e.target === wrap) close(); };
    wrap.append(closeBtn, img, ...(caption ? [cap] : []));
    document.body.append(wrap);
    document.addEventListener('keydown', onKey);
    closeBtn.focus?.();
  }

  const urls = Object.freeze(Object.fromEntries(Object.keys(FILES).map(k => [k, urlFor(k)])));
  const api = Object.freeze({ BASE, FILES, NAMES, FOCALS, EXACT, STARTS, urls, urlFor, focalOf, labelOf, pickCode, resolve, openLightbox });
  root.BG3SceneArt = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

const bg4Places={"baldur-355-317":["城门","老城门一带的车道和人行道分流。等人时说清在门的哪一侧，免得与整座城混称。"],"baldur-698-317":["城门","东侧的门洞里回荡着车轮声。找焰拳问遗失物，或在卸车场雇一名认路的脚夫。"],"baldur-259-208":["城门","北来的车把式在门外喂马。可问城外住店、牲口安置和下一班北行车队。"],"baldur-201-314":["城门","石阶旁站岗的卫兵会指明递送公文的窗口。送货与进入值勤区各有门路。"],"baldur-770-485":["城门","崖风把叫卖声吹得很远。背行李的人常在此打听缓坡和绕开台阶的路。"],"baldur-322-383":["城门","工匠的推车常在换班时挤在门口。问运送大件器材的时段比扛着机器硬挤省事。"],"baldur-455-229":["城门","货担从门旁狭道穿行，附近有人收旧木箱。能雇挑夫，也能把空箱换作车费。"],"baldur-254-305":["政务","高厅的公开前廊供人候见、递呈、询问听证日。议员的随员会先问来意与代表身份。"],"baldur-259-449":["城门","来送花、布料和食材的人在这里等管家点收。找某一家须说出宅名和约见对象。"],"baldur-198-534":["城门","咸风穿过门洞，临水台阶上有人等小艇。先问潮时，再决定背着货走哪条路。"],"baldur-389-553":["城防","海塔临水的一面适合辨认进港船只。水手熟悉信号，普通过客可在岸上打听旗意。"],"baldur-169-296":["城防","守望者堡垒外可报失、问巡逻路线和递交证言。留有案号的人更容易找到经手者。"],"baldur-1483-718":["城防","桥头是车马交接处，通行的人与进要塞办事的人各走一侧。可问值班、投递或等同行者。"],"baldur-1470-553":["信仰","安静的长椅和捐助箱留给求助者。可请求临时照料，也能留下干净衣物与食物。"],"baldur-314-341":["工艺","展柜里的齿轮靠手柄慢慢咬合。讲解员能介绍匠人、演示时段和修理门路。"],"baldur-290-354":["信仰","贡德信徒把破损机件带到这里求教。可以请人评估修复难度，或旁听工具的祝圣。"],"baldur-220-407":["信仰","投币的人把出门前的担忧说给神职者听。祈福、还愿或捐献不保证掷骰结果。"],"baldur-382-178":["信仰","花瓣与香气从庭院飘出。来客可以委托花艺，问音乐礼仪，或安静观赏装饰。"],"baldur-546-238":["信仰","候诊处放着干净布条。愿意帮忙的人可以整理药包，神职者能指路到合适的照护处。"],"baldur-336-291":["信仰","抄写台旁摆着不同笔迹的样张。可询问古文字、寻找抄手或委托比对两份契约。"],"baldur-171-440":["信仰","旅行者在守夜前来此祈愿。护卫可交换沿途见闻，家属能托人给值勤者递口信。"],"baldur-403-436":["信仰","船主下水前在这里献礼。询问潮汐、海葬与失船消息时，祭司和水手的说法可能不同。"],"baldur-637-342":["食宿","刀鞘挂在椅背上，长桌容得下整队旅人。可找人拼桌、商量次日护送或借地整理行装。"],"baldur-486-265":["食宿","水手喜欢跟着副歌拍桌。问船上的伙食、缺员和靠港日子，可以先请掌勺人喝一杯。"],"baldur-609-343":["食宿","酒保知道空床和哪桌在等人。歌声偶尔从梁间响起，常客也会停下手里那一局牌。"],"baldur-264-338":["食宿","披风有人代收，门厅可以等客。约见体面雇主、订安静房间或请人转交署名拜帖。"],"baldur-537-369":["食宿","茶罐按香气排在后柜，角桌适合看账和会友。常客可以寄下一小罐自己惯喝的茶。"],"baldur-605-467":["食宿","船身随水轻摇，灯影落在舷窗上。甲板上问潮讯，舱里听曲，各有不同的谈话伙伴。"],"baldur-940-113":["演艺","后台木箱标着换景次序。可以买票看演出、投递剧本、应征替角或帮忙修一件道具。"],"baldur-289-438":["食宿","烤肉按桌切分，店家愿意替赶早路的人留一包冷餐。喊朋友聚餐先谈好分账。"],"baldur-523-287":["食宿","今日鱼价写在板上，跑堂会推荐适合分食的菜。包间能谈生意，隔壁并不保证听不见。"],"baldur-274-255":["食宿","三只酒桶的粉笔标记随新酒换掉。可试饮、问整桶进价，或把空桶托人运回酒坊。"],"baldur-1172-196":["食宿","车夫在门边换干袜子。房钱、草料和车位分开谈，同行者可约在天亮时一同上路。"],"baldur-276-377":["食宿","熟客把冗长的店名缩成只有彼此听懂的叫法。带旧口信来找人时让掌柜辨认落款。"],"baldur-419-240":["商铺","二手书页夹着旧藏书票。可寄售、寻缺卷、比较版次，顺便请店主留意下一批旧书。"],"baldur-508-327":["商铺","排字声从楼里传出。公开售报、登广告、投更正和私下见编辑是几件不同的事。"],"baldur-490-228":["生活","柜台收走外衣发回木牌。问热水、洗衣和包间，离开前记得取回原来的寄物。"],"baldur-657-286":["生活","前厅陈列棺木与铭牌样式。安排安葬、寻访旧墓或委托刻字，各自需要不同的经手人。"],"baldur-415-387":["商铺","排队窗口办理凭证与存取咨询。大额业务需见经办人，柜台凭据并不通行内部金库。"],"baldur-1468-671":["商铺","桥面店铺陈列打磨好的武器。问修柄、试重、出售旧甲，或请掌柜引荐熟悉材料的工匠。"],"baldur-445-260":["商铺","彩纸包的烟花按用途分架。可订节庆表演、约交货，仓库和临街柜台分开管理。"],"baldur-653-433":["商铺","柜台上的样品带着师傅戳记。可询手工定制、修旧或按样估价，先问清是谁实际承做。"],"baldur-780-282":["生活","围栏旁挂着不同尺寸的鞍具。可看驯养、问兽医与饲料，特殊坐骑要先说明习性。"],"baldur-72-132":["生活","马夫用木牌分辨寄养的马。说好草料、照看人和取回时间；别与另一处兽园混用寄存单。"],"baldur-1374-322":["商铺","案边的采购人拿着盐腌清单。可谈整批供应、挑适合长途的肉干或找冷藏运输的门路。"],"baldur-370-187":["商铺","早炉先出小圆面包，傍晚还有留给熟客的长条。订船用干粮要说清装船日期。"],"baldur-185-583":["生活","石池边的蒸汽掩住远处的谈话。可以等搓洗、预约小间，或让侍者去找干燥替衣。"],"baldur-601-262":["商铺","大厅接待买卷轴和求鉴定的客人。进书库、登塔和购买普通材料的条件分别商量。"],"baldur-1464-687":["商铺","闻香罐里每种香料各放一撮。商人肯按产地分装，整船订货与街头零买有不同报价。"],"baldur-1359-608":["工艺","图册留着擦掉重画的轮廓。可自带纹样、谈遮盖旧痕；魔法效果须另有确实依据。"],"baldur-223-459":["宅邸","门房分开收账单和拜帖。要见主人可说明引荐人，交货则找当班管事点数。"],"baldur-878-579":["生活","守墓人用旧簿核对墓碑。可买花、找家族墓位、问石匠，不必每次来都惊动亡者。"],"baldur-302-203":["工艺","院内摆着拆散的车轴。修轮可以等，改造货厢先量门宽、载重和牲口数量。"],"baldur-355-197":["商铺","墙上挂着远地货样。打听外埠订货、寻找懂异乡口音的中间人，或请人估算交期。"],"baldur-654-374":["商铺","旅行者摊开手绘路线讨论装备。可找向导、补绳索，或出售自己亲历的路况消息。"],"baldur-240-421":["宅邸","前院的交接台能暂放小件。来访者可约见家人或雇工，私宅各层并非公共道路。"],"baldur-752-469":["生活","走廊里有晒干的床单和药草味。问诊、探视伤员或送来补给，先找值班护理人。"],"baldur-202-482":["宅邸","院门开合时可见等候的送货员。能托人转话、预约拜访，旧相识按先前关系接待。"],"baldur-742-551":["生活","树荫下有人写生、散步和下棋。适合约同伴聊私事，也可以找长椅读完一封长信。"],"baldur-264-512":["宅邸","礼车在门前依次停靠。裁缝、乐手和正式宾客走不同的接待路线，先找对应的管家。"],"baldur-298-246":["奥术","从街上就能辨认高塔。想求教可经巫术杂货店递交研究摘要，获邀之后再谈内部陈设。"],"baldur-180-404":["宅邸","邻里知道送信应敲哪扇门。拜访、归还借物或雇用人手都能从一句自我介绍开始。"],"baldur-276-487":["商铺","招牌下常有人相约碰头。先向熟悉街面的居民问清当日用途，现场经营者以本档为准。"],"baldur-241-667":["地下","沿排水沟可辨认旧石工的修补痕。实际入口和通行条件取决于已发现的路与当前水位。"],"baldur-139-527":["宅邸","家纹能帮递帖人认门。求赞助先说明项目与引荐关系，财产和继承以本档为准。"],"baldur-253-334":["宅邸","宅前守卫接待公务和访客。旧家名可能比主人留得更久，问清现任管事再约见。"],"baldur-377-370":["宅邸","画框与包裹从侧门送入。想求画像、修画或拜访收藏者，可先问家里负责陈设的人。"],"baldur-903-617":["地标","临水处看得见远帆。适合辨认来船、约人等日落，或听本地人讲巴尔杜兰的旧闻。"],"baldur-215-160":["街区","赶早的车夫和牲口贩在门外停留，沿马厩找草料、车队和临时护送的差事。"],"baldur-285-472":["街区","坡路旁有花摊与小院。买花可以请人写卡，久住的人也会在这里找园丁和短租房。"],"baldur-724-441":["街区","河风吹过晾衣绳。渔户和修补工在门前劳作，能问到小船渡河和按日计酬的活。"],"baldur-1636-959":["道路","贴着湾岸走，仓门与栈桥交替出现。大车绕开石阶，行人能沿水边找装卸地点。"],"baldur-1060-310":["街区","坡上摊位靠布篷遮尘。出城前可挑廉价路粮，询问哪段土路刚被雨冲坏。"],"baldur-619-362":["道路","沿路铺面把货筐摆到门口。辨认东去的路牌、找换车点，或跟熟人约在铺前会合。"],"baldur-476-544":["港口","潮线和吊臂标出装船位置。可问舱位、托运、寄货、打听失船或跟着工头干半日活。"],"baldur-535-250":["街区","回收商把旧木、破铜和织物分堆。可以淘配件、卖边角料，也能问谁肯接小修补。"],"baldur-962-131":["街区","香料和烤饼气味混在院落间。问异乡货源、翻译与借宿，先听居民怎样称呼自己的街巷。"],"baldur-196-507":["街区","宅门之间有供雇工走的巷道。求荐、上工与正式赴宴各有惯例，别把整个区当作一户。"],"baldur-913-162":["街区","钟声提醒信众礼拜时辰。印刷匠和抄手能介绍委托，巷里也有不接待外人的安静小院。"],"baldur-757-689":["水路","顺流看港，逆流问渡口。船工辨水色、浅滩与风势；河上行程保留出发岸和原目的地。"],"baldur-813-613":["街区","沿河的小巷在高处汇合，搬货人知道最省脚力的坡。可问临水仓位和运价。"],"baldur-1558-912":["城郊","铁匠、邮局、农庄与旅店挨着道路。南来的旅客可在镇上过夜，隔日再决定是否过桥。"],"baldur-261-584":["街区","海塔的轮廓在屋顶之间露出。绳匠收工后最清楚哪艘船要换缆，适合找修船的门路。"],"baldur-1400-350":["街区","赶牲口的人给车马让道。清早适合谈草料、寄养和长途运输，傍晚可问剩余摊位。"],"baldur-813-231":["街区","石阶把相邻两排房子分成上下两层。要找具体住户，问清从坡顶还是坡底进门。"],"baldur-273-323":["街区","不同神殿各有施济、授课与祈祷时段。能约抄手或寻医，神职人员不共享所有告解。"],"baldur-365-354":["街区","斜坡令满载的车走得很慢。搬家先请脚夫看路，轻装时可穿行阶梯和小巷。"],"baldur-364-248":["市集","白日有丝绸、干酪、卷轴和热食，艺人在广场边聚起听众。日落后摊贩收走木架。"],"baldur-64-100":["道路","车辙从城外伸向远方。可加入商队、等天气转好、分段旅行或折回原处。"],"baldur-882-513":["街区","旧石与新木混在一起。问石匠哪片能走、哪座院落有人住，残墙后也可能只是寻常人家。"],"baldur-1401-603":["街区","河岸边的歌声和渡船号子相互呼应。可寻乐手、找船家，或沿水边步行。"],"baldur-1114-176":["街区","路边院落能歇脚、饮马、修辕。借宿时问清院门关闭的时辰和守夜人的位置。"],"baldur-1462-753":["桥市","沿桥悬挑的楼板下有水声。靠栏等人、进店试武器，或朝飞龙岩方向打听通行。"]};
const p6cExtraPts=[{"k":"neverwinter","t":"Seven Suns Plaza","c":"七星广场","x":492,"y":684,"g":"地标","id":"nw-p6c-pe-plaza","a":["护城者飞地","护城者广场","中心广场"]},{"k":"neverwinter","t":"Protector's Market","c":"护城者集市","x":430,"y":712,"g":"地标","id":"nw-p6c-pe-market","a":["护城者飞地","恩克莱夫市集","大市集"]},{"k":"neverwinter","t":"Adventurers' Noticeboard","c":"佣兵公告亭","x":515,"y":672,"g":"地标","id":"nw-p6c-pe-notice","a":["护城者飞地","委托榜","悬赏亭"]},{"k":"neverwinter","t":"Customs & Tithe Office","c":"税关登记处","x":418,"y":668,"g":"地标","id":"nw-p6c-pe-tax","a":["护城者飞地","市政收税所","登记厅"]},{"k":"neverwinter","t":"Court of Restitution","c":"提尔裁审小庭","x":396,"y":692,"g":"地标","id":"nw-p6c-pe-court","a":["护城者飞地","正义小庭","审理堂"]},{"k":"neverwinter","t":"Enclave Lockup","c":"西翼羁押所","x":442,"y":636,"g":"地标","id":"nw-p6c-pe-prison","a":["护城者飞地","城卫地牢"]},{"k":"neverwinter","t":"Neverwinter Assay House","c":"铸币与验银房","x":362,"y":638,"g":"地标","id":"nw-p6c-pe-mint","a":["护城者飞地","验金所"]},{"k":"neverwinter","t":"Northern Courier Post","c":"快马信驿站","x":540,"y":686,"g":"地标","id":"nw-p6c-pe-post","a":["护城者飞地","信使站","驿站"]},{"k":"neverwinter","t":"Old Oak Well","c":"老橡树水井","x":468,"y":764,"g":"地标","id":"nw-p6c-pe-well","a":["护城者飞地","石井巷"]},{"k":"neverwinter","t":"Enclave Belltower","c":"护城者钟楼","x":588,"y":732,"g":"地标","id":"nw-p6c-pe-bell","a":["护城者飞地","报时楼"]},{"k":"neverwinter","t":"Emberstone Baths","c":"暖泉公共浴堂","x":412,"y":742,"g":"地标","id":"nw-p6c-pe-bath","a":["护城者飞地","蒸汽浴堂","澡堂"]},{"k":"neverwinter","t":"High Road Stables","c":"高路大马厩","x":526,"y":782,"g":"地标","id":"nw-p6c-pe-stable","a":["护城者飞地","飞地马厩","车马行"]},{"k":"neverwinter","t":"House of Mild Mercy","c":"白鸽疗伤所","x":628,"y":746,"g":"地标","id":"nw-p6c-pe-clinic","a":["护城者飞地","伤病诊所","医馆"]},{"k":"neverwinter","t":"Neverdeath Gatehouse","c":"墓园北侧守门岗","x":642,"y":818,"g":"地标","id":"nw-p6c-pe-grave-gate","a":["护城者飞地","墓园门"]},{"k":"neverwinter","t":"South Gate","c":"南门城关","x":474,"y":922,"g":"地标","id":"nw-p6c-pe-wall-south","a":["护城者飞地","高路南门","主南门"]},{"k":"neverwinter","t":"Seapoint Watchtower","c":"海角哨塔","x":316,"y":868,"g":"地标","id":"nw-p6c-pe-wall-sw","a":["护城者飞地","西南角楼"]},{"k":"neverwinter","t":"Wall East Gate","c":"护墙东闸","x":792,"y":616,"g":"地标","id":"nw-p6c-pe-wall-mid","a":["护城者飞地","东内门"]},{"k":"neverwinter","t":"Wintershield Barracks","c":"卫队南营房","x":634,"y":692,"g":"地标","id":"nw-p6c-pe-barracks","a":["护城者飞地","冬盾营"]},{"k":"neverwinter","t":"Mintarn Garrison House","c":"明萨恩驻所","x":580,"y":668,"g":"地标","id":"nw-p6c-pe-mintarn","a":["护城者飞地","雇佣兵营地"]},{"k":"neverwinter","t":"Twenty in a Quiver","c":"箭袋二十矢弓箭铺","x":506,"y":728,"g":"地标","id":"nw-p6c-pe-quiver","a":["护城者飞地","二十箭","弓箭店"]},{"k":"neverwinter","t":"Cinderhammer Forge","c":"炭锤铁匠铺","x":454,"y":738,"g":"地标","id":"nw-p6c-pe-anvil","a":["护城者飞地","南街铁铺"]},{"k":"neverwinter","t":"Greywolf Leatherworks","c":"灰狼制革坊","x":368,"y":796,"g":"地标","id":"nw-p6c-pe-tannery","a":["护城者飞地","皮甲铺","皮具店"]},{"k":"neverwinter","t":"Pinebough Apothecary","c":"松针炼金柜","x":554,"y":742,"g":"地标","id":"nw-p6c-pe-alch","a":["护城者飞地","草药铺","药剂店"]},{"k":"neverwinter","t":"Inkquill Scriptorium","c":"墨羽抄书铺","x":722,"y":616,"g":"地标","id":"nw-p6c-pe-scribe","a":["护城者飞地","文书铺","抄写屋"]},{"k":"neverwinter","t":"Silverneedle Tailors","c":"银梭裁缝铺","x":494,"y":766,"g":"地标","id":"nw-p6c-pe-tailor","a":["护城者飞地","成衣店","斗篷铺"]},{"k":"neverwinter","t":"Northstar Goldsmith","c":"北星金银匠","x":392,"y":646,"g":"地标","id":"nw-p6c-pe-jewel","a":["护城者飞地","珠宝铺","首饰店"]},{"k":"neverwinter","t":"Hearthcrust Bakery","c":"热炉黑麦面包坊","x":456,"y":696,"g":"地标","id":"nw-p6c-pe-bakery","a":["护城者飞地","面包店","糕点铺"]},{"k":"neverwinter","t":"Copper String Tavern","c":"铜弦小酒馆","x":536,"y":714,"g":"地标","id":"nw-p6c-pe-tav-harp","a":["护城者飞地","铜弦"]},{"k":"neverwinter","t":"Grey Hound Lodge","c":"灰犬驿舍","x":384,"y":834,"g":"地标","id":"nw-p6c-pe-tav-hound","a":["护城者飞地","灰犬旅店"]},{"k":"neverwinter","t":"Twin Antler Taproom","c":"双角鹿酒馆","x":666,"y":728,"g":"地标","id":"nw-p6c-pe-tav-stag","a":["护城者飞地","鹿角酒馆"]},{"k":"neverwinter","t":"Longplane Carpentry","c":"长刨木工坊","x":428,"y":826,"g":"地标","id":"nw-p6c-pe-carpenter","a":["护城者飞地","木匠铺"]},{"k":"neverwinter","t":"Seabreeze Chandlery","c":"海风索具行","x":360,"y":728,"g":"地标","id":"nw-p6c-pe-ropes","a":["护城者飞地","缆绳店"]},{"k":"neverwinter","t":"Southwind Teas & Spices","c":"南风茶果铺","x":418,"y":704,"g":"地标","id":"nw-p6c-pe-spice","a":["护城者飞地","香料店","茶庄"]},{"k":"neverwinter","t":"Brass Scale Pawnshop","c":"黄铜天平典当行","x":548,"y":818,"g":"地标","id":"nw-p6c-pe-pawnbroker","a":["护城者飞地","当铺"]},{"k":"neverwinter","t":"Glimmersand Glassworks","c":"萤沙玻璃作坊","x":610,"y":778,"g":"地标","id":"nw-p6c-pe-glass","a":["护城者飞地","玻璃铺"]},{"k":"neverwinter","t":"Battered Tome Bookshop","c":"旧卷书肆","x":704,"y":650,"g":"地标","id":"nw-p6c-pe-books","a":["护城者飞地","旧书店","书铺"]},{"k":"neverwinter","t":"Enclave Strongroom","c":"飞地货栈","x":330,"y":790,"g":"地标","id":"nw-p6c-pe-storage","a":["护城者飞地","南区仓库","寄存库"]},{"k":"neverwinter","t":"Enclave Way","c":"飞地大道","x":466,"y":678,"g":"地标","id":"nw-p6c-pe-street-high","a":["护城者飞地","主街"]},{"k":"neverwinter","t":"Scholars' Walk","c":"书香长廊","x":724,"y":594,"g":"地标","id":"nw-p6c-pe-street-lore","a":["护城者飞地","知识巷"]},{"k":"neverwinter","t":"Coiners' Lane","c":"钱币巷","x":352,"y":682,"g":"地标","id":"nw-p6c-pe-alley-coin","a":["护城者飞地","银巷"]},{"k":"neverwinter","t":"Shrine of Lady Luck","c":"幸运星小祠","x":562,"y":698,"g":"地标","id":"nw-p6c-pe-temple-tymor","a":["护城者飞地","泰摩拉神龛"]},{"k":"neverwinter","t":"Builders' Guildhall","c":"石匠与重建公所","x":688,"y":706,"g":"地标","id":"nw-p6c-pe-guild-build","a":["护城者飞地","工匠公所","泥瓦行会"]},{"k":"neverwinter","t":"Pier One (Sea Berth)","c":"一号外海栈桥","x":268,"y":636,"g":"地标","id":"nw-p6c-dk-pier-1","a":["码头区","北栈桥","大船码头"]},{"k":"neverwinter","t":"Pier Two (Fishermen's Wharf)","c":"二号渔获栈桥","x":248,"y":668,"g":"地标","id":"nw-p6c-dk-pier-2","a":["码头区","渔人码头"]},{"k":"neverwinter","t":"Pier Three (Timber Dock)","c":"三号木材栈桥","x":286,"y":688,"g":"地标","id":"nw-p6c-dk-pier-3","a":["码头区","木料码头"]},{"k":"neverwinter","t":"Harbormaster's Office","c":"港务总署","x":318,"y":616,"g":"地标","id":"nw-p6c-dk-harbormaster","a":["码头区","船政所","海港办"]},{"k":"neverwinter","t":"Neverwinter Harbor Light","c":"口岸灯塔","x":228,"y":612,"g":"地标","id":"nw-p6c-dk-beacon","a":["码头区","海口灯塔"]},{"k":"neverwinter","t":"Morning Tide Fishmarket","c":"早潮鱼市","x":302,"y":668,"g":"地标","id":"nw-p6c-dk-fishmarket","a":["码头区","鲜鱼市场"]},{"k":"neverwinter","t":"Saltworks Warehouse","c":"北岸盐仓","x":338,"y":608,"g":"地标","id":"nw-p6c-dk-warehouse-n","a":["码头区","海盐库"]},{"k":"neverwinter","t":"Bonded Wharf Warehouse","c":"南岸保税货栈","x":348,"y":696,"g":"地标","id":"nw-p6c-dk-warehouse-s","a":["码头区","保税仓"]},{"k":"neverwinter","t":"Keelbend Shipwrights","c":"龙骨造船厂","x":292,"y":718,"g":"地标","id":"nw-p6c-dk-shipwright","a":["码头区","修船坞"]},{"k":"neverwinter","t":"Crispsail Loft","c":"白帆缝补棚","x":324,"y":704,"g":"地标","id":"nw-p6c-dk-sailmaker","a":["码头区","帆布行"]},{"k":"neverwinter","t":"Rusty Anchor Tap","c":"锈锚水手酒馆","x":274,"y":654,"g":"地标","id":"nw-p6c-dk-tav-anchor","a":["码头区","锈锚酒馆"]},{"k":"neverwinter","t":"Seagull Rest Boarding","c":"海鸥歇脚旅社","x":312,"y":738,"g":"地标","id":"nw-p6c-dk-inn-gull","a":["码头区","海鸥旅店"]},{"k":"neverwinter","t":"Lowtide Steps","c":"低潮石阶","x":284,"y":594,"g":"地标","id":"nw-p6c-dk-smuggle-stair","a":["码头区","旧水阶"]},{"k":"neverwinter","t":"Riverfront Ferry Landing","c":"河口摆渡棚","x":382,"y":578,"g":"地标","id":"nw-p6c-dk-ferry","a":["码头区","渡口"]},{"k":"neverwinter","t":"Moonstone Mask Jetty","c":"月石渡船码头","x":222,"y":638,"g":"地标","id":"nw-p6c-dk-moon-jetty","a":["码头区","浮岛渡头"]},{"k":"neverwinter","t":"Castle Quay","c":"城堡旧运河岸","x":432,"y":558,"g":"地标","id":"nw-p6c-dk-castle-quay","a":["码头区","内港岸"]},{"k":"neverwinter","t":"Waveservant Shrine","c":"浪涛小龛","x":246,"y":702,"g":"地标","id":"nw-p6c-dk-umberlee","a":["码头区","安博里小祠"]},{"k":"neverwinter","t":"Saltway Street","c":"咸水长街","x":356,"y":658,"g":"地标","id":"nw-p6c-dk-docks-lane","a":["码头区","码头街"]},{"k":"neverwinter","t":"North Gate (Luskan Road)","c":"蓝湖北门","x":488,"y":178,"g":"地标","id":"nw-p6c-bl-northgate","a":["蓝湖区","北城门","卢斯坎门"]},{"k":"neverwinter","t":"West Postern Gate","c":"海岸西哨门","x":318,"y":356,"g":"地标","id":"nw-p6c-bl-westgate","a":["蓝湖区","西小门"]},{"k":"neverwinter","t":"Blacklake Promenade","c":"湖畔垂柳步道","x":628,"y":258,"g":"地标","id":"nw-p6c-bl-promenade","a":["蓝湖区","蓝湖长堤"]},{"k":"neverwinter","t":"Mirrorwater Pavilion","c":"湖心石亭","x":610,"y":314,"g":"地标","id":"nw-p6c-bl-island-gazebo","a":["蓝湖区","湖心亭"]},{"k":"neverwinter","t":"Silverglass Salon","c":"银镜沙龙","x":558,"y":272,"g":"地标","id":"nw-p6c-bl-salon","a":["蓝湖区","贵族茶馆"]},{"k":"neverwinter","t":"Lakeside Athenaeum","c":"北岸私藏书楼","x":688,"y":318,"g":"地标","id":"nw-p6c-bl-library","a":["蓝湖区","私人图书馆"]},{"k":"neverwinter","t":"Pineshade Manor","c":"松影老宅","x":576,"y":224,"g":"地标","id":"nw-p6c-bl-estate-n","a":["蓝湖区","北宅"]},{"k":"neverwinter","t":"Frostcrown Estate","c":"霜冠邸","x":722,"y":268,"g":"地标","id":"nw-p6c-bl-estate-e","a":["蓝湖区","贵族庄园"]},{"k":"neverwinter","t":"Ambercourt House","c":"琥珀园宅","x":446,"y":286,"g":"地标","id":"nw-p6c-bl-estate-w","a":["蓝湖区","琥珀庄园"]},{"k":"neverwinter","t":"Old Manor Hall","c":"旧领主议事旧厅","x":488,"y":396,"g":"地标","id":"nw-p6c-bl-estate-s","a":["蓝湖区","蓝湖议事馆"]},{"k":"neverwinter","t":"Winterorchid Perfumery","c":"冬兰香氛坊","x":392,"y":424,"g":"地标","id":"nw-p6c-bl-perfume","a":["蓝湖区","香露店"]},{"k":"neverwinter","t":"Brassgear Horology","c":"黄铜齿轮铺","x":368,"y":366,"g":"地标","id":"nw-p6c-bl-clock","a":["蓝湖区","钟表店"]},{"k":"neverwinter","t":"Indigo Canvas Gallery","c":"靛蓝画廊","x":432,"y":342,"g":"地标","id":"nw-p6c-bl-art","a":["蓝湖区","画铺","古董店"]},{"k":"neverwinter","t":"White Swan Inn","c":"白鹅湖畔客栈","x":514,"y":368,"g":"地标","id":"nw-p6c-bl-inn-swan","a":["蓝湖区","白鹅旅馆"]},{"k":"neverwinter","t":"Weeping Willow House","c":"垂柳清吧","x":694,"y":376,"g":"地标","id":"nw-p6c-bl-tav-willow","a":["蓝湖区","柳树酒馆"]},{"k":"neverwinter","t":"Blacklake Watchpost","c":"北岸卫队分驻所","x":462,"y":444,"g":"地标","id":"nw-p6c-bl-watch","a":["蓝湖区","北岸岗亭"]},{"k":"neverwinter","t":"Moondrop Elixir Shop","c":"月露药剂阁","x":584,"y":360,"g":"地标","id":"nw-p6c-bl-apothecary","a":["蓝湖区","高档药铺"]},{"k":"neverwinter","t":"Chapel of the Silver Lady","c":"银月小礼拜堂","x":642,"y":206,"g":"地标","id":"nw-p6c-bl-temple-selune","a":["蓝湖区","塞伦涅神龛"]},{"k":"neverwinter","t":"Northgate Bridle & Stable","c":"北门良马行","x":416,"y":258,"g":"地标","id":"nw-p6c-bl-stables","a":["蓝湖区","贵族马厩"]},{"k":"neverwinter","t":"Crownstone Avenue","c":"冠冕大道","x":540,"y":314,"g":"地标","id":"nw-p6c-bl-street-noble","a":["蓝湖区","贵族大道"]},{"k":"neverwinter","t":"Castle North Slope","c":"城堡北坡道","x":356,"y":466,"g":"地标","id":"nw-p6c-bl-street-old","a":["蓝湖区","北堡街"]},{"k":"neverwinter","t":"Whispering Alley","c":"低语巷","x":612,"y":424,"g":"地标","id":"nw-p6c-bl-alley-whisper","a":["蓝湖区","书画巷"]},{"k":"neverwinter","t":"Blacklake Academy","c":"蓝湖启蒙学堂","x":724,"y":398,"g":"地标","id":"nw-p6c-bl-school","a":["蓝湖区","贵族学堂"]},{"k":"neverwinter","t":"Old Blacklake Sluice","c":"蓝湖旧水闸","x":488,"y":492,"g":"地标","id":"nw-p6c-bl-sewer","a":["蓝湖区","北岸暗渠"]},{"k":"neverwinter","t":"Three-Fish Fountain","c":"三鱼石泉","x":344,"y":384,"g":"地标","id":"nw-p6c-bl-fountain","a":["蓝湖区","杰索广场"]},{"k":"neverwinter","t":"East Gate (Triboar Road)","c":"无冬东门","x":1428,"y":392,"g":"地标","id":"nw-p6c-rv-eastgate","a":["河区","东城门","三猪门"]},{"k":"neverwinter","t":"Northeast Bastion","c":"东北瞭望碉楼","x":1316,"y":198,"g":"地标","id":"nw-p6c-rv-ne-tower","a":["河区","北角楼"]},{"k":"neverwinter","t":"Swiftwater Gristmill","c":"急流大水磨","x":1208,"y":512,"g":"地标","id":"nw-p6c-rv-mill","a":["河区","河岸磨坊"]},{"k":"neverwinter","t":"Timberrun Sawmill","c":"北河锯木场","x":1326,"y":518,"g":"地标","id":"nw-p6c-rv-sawmill","a":["河区","伐木厂"]},{"k":"neverwinter","t":"Rainbow Vat Dyeworks","c":"虹池染坊","x":1054,"y":412,"g":"地标","id":"nw-p6c-rv-dye","a":["河区","染色铺"]},{"k":"neverwinter","t":"Riverbend Foundry","c":"铁锤铸造厂","x":1142,"y":434,"g":"地标","id":"nw-p6c-rv-foundry","a":["河区","大铁厂"]},{"k":"neverwinter","t":"Crucible Row","c":"坩埚小街","x":1086,"y":326,"g":"地标","id":"nw-p6c-rv-alch-row","a":["河区","炼金巷"]},{"k":"neverwinter","t":"Stardust Arcana","c":"星尘奥法铺","x":1352,"y":432,"g":"地标","id":"nw-p6c-rv-mage-shop","a":["河区","法师商店","卷轴店"]},{"k":"neverwinter","t":"Merchants' Ledger Hall","c":"商贸契约堂","x":1246,"y":444,"g":"地标","id":"nw-p6c-rv-guild-merch","a":["河区","商行办事处"]},{"k":"neverwinter","t":"Masons' Yard","c":"石工与雕塑院","x":1218,"y":368,"g":"地标","id":"nw-p6c-rv-guild-mason","a":["河区","石雕场"]},{"k":"neverwinter","t":"Ember & Malt","c":"余烬与麦芽酒馆","x":1112,"y":246,"g":"地标","id":"nw-p6c-rv-tav-ember","a":["河区","麦芽酒馆"]},{"k":"neverwinter","t":"Moonshadow Lodgings","c":"月影客房","x":972,"y":318,"g":"地标","id":"nw-p6c-rv-inn-moon","a":["河区","月下旅店"]},{"k":"neverwinter","t":"Eastbridge Market","c":"东街早市","x":1184,"y":396,"g":"地标","id":"nw-p6c-rv-market-e","a":["河区","河区市集"]},{"k":"neverwinter","t":"Forestway Stables","c":"林道骡马驿","x":1338,"y":336,"g":"地标","id":"nw-p6c-rv-stable-e","a":["河区","东门车行"]},{"k":"neverwinter","t":"Chapel of the Wonderbringer","c":"巧匠小祠","x":1164,"y":474,"g":"地标","id":"nw-p6c-rv-shrine-gond","a":["河区","贡德神龛"]},{"k":"neverwinter","t":"Rosegate Courtyard","c":"红莲花园外苑","x":1262,"y":268,"g":"地标","id":"nw-p6c-rv-shrine-sune","a":["河区","圣园前庭"]},{"k":"neverwinter","t":"Cloak Tower Yard","c":"斗篷塔前坪","x":1368,"y":476,"g":"地标","id":"nw-p6c-rv-tower-plaza","a":["河区","法师广场"]},{"k":"neverwinter","t":"Collapsed Tower Cellar","c":"旧塔断窖","x":1162,"y":274,"g":"地标","id":"nw-p6c-rv-ruin-cellar","a":["河区","倒塌塔地窖"]},{"k":"neverwinter","t":"Eastfoot Timber Bridge","c":"东段木便桥","x":1054,"y":548,"g":"地标","id":"nw-p6c-rv-river-bridge-e","a":["河区","东木桥"]},{"k":"neverwinter","t":"Old Canal Embankment","c":"旧渠堤坝","x":918,"y":488,"g":"地标","id":"nw-p6c-rv-canal","a":["河区","内堤"]},{"k":"neverwinter","t":"Eastbank Timber Yard","c":"东河木材仓","x":1286,"y":496,"g":"地标","id":"nw-p6c-rv-warehouse-e","a":["河区","东货栈"]},{"k":"neverwinter","t":"Warmriver Road","c":"暖河大道","x":1018,"y":456,"g":"地标","id":"nw-p6c-rv-street-river","a":["河区","北河街"]},{"k":"neverwinter","t":"Shardview Lane","c":"月影坡","x":958,"y":256,"g":"地标","id":"nw-p6c-rv-street-moon","a":["河区","浮塔街"]},{"k":"neverwinter","t":"Redblossom Infirmary","c":"红花医舍","x":1228,"y":294,"g":"地标","id":"nw-p6c-rv-clinic-e","a":["河区","河区诊所"]},{"k":"neverwinter","t":"River District Watch","c":"河区城卫岗","x":1362,"y":366,"g":"地标","id":"nw-p6c-rv-watch-e","a":["河区","东区岗亭"]},{"k":"neverwinter","t":"Warmstone Flatbreads","c":"暖炉圆饼铺","x":1024,"y":344,"g":"地标","id":"nw-p6c-rv-bakery-e","a":["河区","圆饼铺"]},{"k":"neverwinter","t":"Chasm West Barricade","c":"裂隙西哨垒","x":862,"y":728,"g":"地标","id":"nw-p6c-td-barricade-w","a":["塔区","西防线"]},{"k":"neverwinter","t":"Chasm North Watch","c":"裂隙北哨塔","x":964,"y":622,"g":"地标","id":"nw-p6c-td-barricade-n","a":["塔区","北哨垒"]},{"k":"neverwinter","t":"East Trench Fort","c":"东壕石堡","x":1336,"y":696,"g":"地标","id":"nw-p6c-td-barricade-e","a":["塔区","东防堡"]},{"k":"neverwinter","t":"Vanguard Sellsword Camp","c":"佣兵前沿营地","x":918,"y":636,"g":"地标","id":"nw-p6c-td-camp","a":["塔区","前沿营"]},{"k":"neverwinter","t":"Battleaxe Smithy","c":"战斧铁匠棚","x":798,"y":728,"g":"地标","id":"nw-p6c-td-smith-t","a":["塔区","东墙铁铺"]},{"k":"neverwinter","t":"Tattered Banner Inn","c":"破旗客栈","x":866,"y":654,"g":"地标","id":"nw-p6c-td-inn-banner","a":["塔区","战旗旅店"]},{"k":"neverwinter","t":"Southeast Ash Gate","c":"东南残门","x":1296,"y":868,"g":"地标","id":"nw-p6c-td-se-gate","a":["塔区","灰烬门"]},{"k":"neverwinter","t":"Broken Pillar Square","c":"断柱广场","x":1268,"y":624,"g":"地标","id":"nw-p6c-td-ruin-plaza","a":["塔区","旧塔广场"]},{"k":"neverwinter","t":"Fillstone Yard","c":"裂隙封填料场","x":1388,"y":608,"g":"地标","id":"nw-p6c-td-mason-t","a":["塔区","填石场"]},{"k":"neverwinter","t":"Vigil Lantern Shrine","c":"守夜小石龛","x":892,"y":762,"g":"地标","id":"nw-p6c-td-shrine-t","a":["塔区","长明龛"]},{"k":"neverwinter","t":"Serpent Way","c":"耀蛇长街","x":1024,"y":646,"g":"地标","id":"nw-p6c-td-street-east","a":["塔区","裂隙北街"]},{"k":"neverwinter","t":"Chasm Rim Lookout","c":"裂隙边缘观哨台","x":1068,"y":718,"g":"地标","id":"nw-p6c-td-lookout","a":["塔区","裂隙边"]},{"k":"neverwinter","t":"East Ash Well","c":"东郊苦井","x":1348,"y":774,"g":"地标","id":"nw-p6c-td-old-well","a":["塔区","苦水井"]},{"k":"neverwinter","t":"Ashroot Apothecary","c":"灰烬草药棚","x":1178,"y":606,"g":"地标","id":"nw-p6c-td-herb","a":["塔区","东南药铺"]},{"k":"neverwinter","t":"Southwall Beacon","c":"南墙烽火台","x":944,"y":898,"g":"地标","id":"nw-p6c-td-watch-s","a":["塔区","东南角楼"]},{"k":"neverwinter","t":"Salvager's Row","c":"旧物拆解市集","x":1204,"y":672,"g":"地标","id":"nw-p6c-td-scrap","a":["塔区","拾荒市集"]},{"k":"neverwinter","t":"Lantern Chapel of Kelemvor","c":"引灯礼拜堂","x":748,"y":868,"g":"地标","id":"nw-p6c-nd-chapel","a":["永逝墓园","墓园礼拜堂","凯兰沃小祠"]},{"k":"neverwinter","t":"Gravedigger's Lodge","c":"守墓人石屋","x":796,"y":894,"g":"地标","id":"nw-p6c-nd-keeper","a":["永逝墓园","守墓小屋"]},{"k":"neverwinter","t":"Hall of Fallen Lords","c":"旧领主墓廊","x":714,"y":908,"g":"地标","id":"nw-p6c-nd-crypt-old","a":["永逝墓园","旧墓室入口"]},{"k":"neverwinter","t":"Quiet Stele Garden","c":"静默石碑园","x":672,"y":846,"g":"地标","id":"nw-p6c-nd-garden","a":["永逝墓园","西墓园"]},{"k":"neverwinter","t":"Graveyard East Postern","c":"墓园东便门","x":832,"y":916,"g":"地标","id":"nw-p6c-nd-gate-e","a":["永逝墓园","墓园侧门"]},{"k":"neverwinter","t":"Neverdeath South Wall","c":"墓园南护墙","x":756,"y":962,"g":"地标","id":"nw-p6c-nd-south-wall","a":["永逝墓园","南墓墙"]},{"k":"baldur","t":"Caldwell Manor","c":"考德威尔庄园","x":214,"y":344,"g":"地标","id":"bg-p6c-uc-caldwell","a":["上城区","考德威尔宅"]},{"k":"baldur","t":"Belt Estate","c":"贝尔特家族邸","x":238,"y":378,"g":"地标","id":"bg-p6c-uc-belt","a":["上城区","贝尔特宅"]},{"k":"baldur","t":"Ravengard Residence","c":"雷文加德府邸","x":284,"y":326,"g":"地标","id":"bg-p6c-uc-ravengard","a":["上城区","大公爵宅"]},{"k":"baldur","t":"Stelmane Manor","c":"斯泰尔梅恩邸","x":184,"y":366,"g":"地标","id":"bg-p6c-uc-stelmane","a":["上城区","斯泰尔梅恩宅"]},{"k":"baldur","t":"Oberon Estate","c":"奥伯隆府邸","x":228,"y":434,"g":"地标","id":"bg-p6c-uc-oberon","a":["上城区","奥伯隆宅"]},{"k":"baldur","t":"Portyr Estate","c":"波提尔家族庄园","x":268,"y":412,"g":"地标","id":"bg-p6c-uc-portyr","a":["上城区","波提尔宅"]},{"k":"baldur","t":"Dlusker Villa","c":"德卢斯克宅邸","x":162,"y":436,"g":"地标","id":"bg-p6c-uc-dlusker","a":["上城区","德卢斯克邸"]},{"k":"baldur","t":"Durinbold House","c":"杜林博尔德邸","x":148,"y":476,"g":"地标","id":"bg-p6c-uc-durinbold","a":["上城区","杜林博尔德宅"]},{"k":"baldur","t":"Eltan Manor","c":"埃尔坦老宅","x":206,"y":488,"g":"地标","id":"bg-p6c-uc-eltan","a":["上城区","埃尔坦邸"]},{"k":"baldur","t":"Beloved Ranger Statue","c":"挚爱骑兵雕像","x":368,"y":256,"g":"地标","id":"bg-p6c-uc-wide-statue","a":["上城区","宽广场雕像","明斯克雕像"]},{"k":"baldur","t":"The Wide Arcade","c":"宽广场名品市集","x":388,"y":240,"g":"地标","id":"bg-p6c-uc-wide-stall","a":["上城区","宽广场市集"]},{"k":"baldur","t":"Giltpage Booksellers","c":"鎏金装帧书铺","x":346,"y":268,"g":"地标","id":"bg-p6c-uc-wide-book","a":["上城区","上城书店"]},{"k":"baldur","t":"Pearlcup Tea Salon","c":"珍珠茶沙龙","x":292,"y":236,"g":"地标","id":"bg-p6c-uc-salon","a":["上城区","贵族茶室"]},{"k":"baldur","t":"Golden Balance Jewelers","c":"金秤珠宝行","x":332,"y":286,"g":"地标","id":"bg-p6c-uc-jeweler","a":["上城区","上城珠宝店"]},{"k":"baldur","t":"Velvet & Crest Tailors","c":"天鹅绒裁缝庄","x":318,"y":256,"g":"地标","id":"bg-p6c-uc-tailor","a":["上城区","上城成衣店"]},{"k":"baldur","t":"White Lily Apothecaries","c":"白百合药房","x":280,"y":294,"g":"地标","id":"bg-p6c-uc-apothecary","a":["上城区","上城药房"]},{"k":"baldur","t":"Watch North Barracks","c":"上城守望岗楼","x":240,"y":254,"g":"地标","id":"bg-p6c-uc-watch-post","a":["上城区","北岗楼"]},{"k":"baldur","t":"Hall of Records","c":"市政档案阁","x":228,"y":304,"g":"地标","id":"bg-p6c-uc-archive","a":["上城区","公文档案处"]},{"k":"baldur","t":"Upper Magistrate Court","c":"公正听证厅","x":268,"y":292,"g":"地标","id":"bg-p6c-uc-court","a":["上城区","高厅法庭"]},{"k":"baldur","t":"Shrine of Oghma","c":"知识之泉小殿","x":248,"y":344,"g":"地标","id":"bg-p6c-uc-temple-oghma","a":["上城区","奥格玛礼拜堂"]},{"k":"baldur","t":"Shrine of the Vigilant","c":"警卫者之眼小祠","x":210,"y":318,"g":"地标","id":"bg-p6c-uc-temple-helm","a":["上城区","海姆神龛"]},{"k":"baldur","t":"Rosemirror Sanctum","c":"玫瑰镜圣所","x":298,"y":384,"g":"地标","id":"bg-p6c-uc-temple-sune","a":["上城区","淑妮礼拜堂"]},{"k":"baldur","t":"Shrine of Ilmater","c":"忍耐者小祠","x":330,"y":312,"g":"地标","id":"bg-p6c-uc-temple-ilmater","a":["上城区","伊尔玛特神龛"]},{"k":"baldur","t":"Lily Fountain Court","c":"百合喷泉庭","x":260,"y":444,"g":"地标","id":"bg-p6c-uc-fountain","a":["上城区","庄园广场"]},{"k":"baldur","t":"Emerald Terrace Garden","c":"翡翠露台花园","x":182,"y":466,"g":"地标","id":"bg-p6c-uc-garden-pub","a":["上城区","西墙花园"]},{"k":"baldur","t":"Silver Saddle Stables","c":"银鞍皇家马厩","x":284,"y":212,"g":"地标","id":"bg-p6c-uc-stables","a":["上城区","上城马厩"]},{"k":"baldur","t":"Silkway Lane","c":"丝绸短街","x":316,"y":314,"g":"地标","id":"bg-p6c-uc-alley-silk","a":["上城区","上城商街"]},{"k":"baldur","t":"Crestwalk","c":"纹章大道","x":216,"y":388,"g":"地标","id":"bg-p6c-uc-alley-banner","a":["上城区","庄园大道"]},{"k":"baldur","t":"Citadel Muster Yard","c":"城卫操练场","x":166,"y":266,"g":"地标","id":"bg-p6c-uc-watch-citadel-y","a":["上城区","西墙校场"]},{"k":"baldur","t":"Golden Griffon House","c":"金狮鹫雅舍","x":372,"y":294,"g":"地标","id":"bg-p6c-uc-inn-griffon","a":["上城区","狮鹫旅馆"]},{"k":"baldur","t":"Dovecote Express","c":"鸽羽私信局","x":344,"y":344,"g":"地标","id":"bg-p6c-uc-courier","a":["上城区","上城信局"]},{"k":"baldur","t":"Alabaster Baths","c":"白石温水浴馆","x":298,"y":346,"g":"地标","id":"bg-p6c-uc-baths","a":["上城区","上城浴堂"]},{"k":"baldur","t":"North Inner Postern","c":"北角内哨门","x":330,"y":212,"g":"地标","id":"bg-p6c-uc-old-gate-n","a":["上城区","内北门"]},{"k":"baldur","t":"Cliffwatch Bastion","c":"西南海崖角楼","x":158,"y":520,"g":"地标","id":"bg-p6c-uc-wall-tower-s","a":["上城区","海门角楼"]},{"k":"baldur","t":"Basilisk Gate Lodge","c":"蜥蜴门旅舍","x":672,"y":330,"g":"地标","id":"bg-p6c-lc-basilisk-inn","a":["下城区","东门旅店"]},{"k":"baldur","t":"Ironmongers' Guildhall","c":"黑铁锻造行会","x":488,"y":286,"g":"地标","id":"bg-p6c-lc-guild-smith","a":["下城区","铁匠行会"]},{"k":"baldur","t":"Old Teahouse Front","c":"老旧茶馆（暗流传闻）","x":612,"y":394,"g":"地标","id":"bg-p6c-lc-guild-thief","a":["下城区","无名茶馆"]},{"k":"baldur","t":"Redforge Armory","c":"红炉军械铺","x":518,"y":266,"g":"地标","id":"bg-p6c-lc-smithy-1","a":["下城区","下城铁匠铺"]},{"k":"baldur","t":"Anchor & Anvil","c":"铁锚修补炉","x":392,"y":368,"g":"地标","id":"bg-p6c-lc-smithy-2","a":["下城区","陡坡铁铺"]},{"k":"baldur","t":"Tawny Hide Leatherworks","c":"褐鹿皮具铺","x":456,"y":304,"g":"地标","id":"bg-p6c-lc-leather","a":["下城区","皮甲店"]},{"k":"baldur","t":"Greenvial Apothecary","c":"翠瓶草药铺","x":574,"y":284,"g":"地标","id":"bg-p6c-lc-alch-1","a":["下城区","巫术巷药铺"]},{"k":"baldur","t":"Simmerherb Clinic","c":"百草煎剂屋","x":332,"y":424,"g":"地标","id":"bg-p6c-lc-alch-2","a":["下城区","花岭药屋"]},{"k":"baldur","t":"Three-Silver Pawn","c":"三枚银币当铺","x":480,"y":352,"g":"地标","id":"bg-p6c-lc-pawn","a":["下城区","下城当铺"]},{"k":"baldur","t":"Parchment & Stitch","c":"羊皮装订坊","x":540,"y":294,"g":"地标","id":"bg-p6c-lc-bookbind","a":["下城区","装订铺"]},{"k":"baldur","t":"Warmoven Loaves","c":"热炉圆包坊","x":416,"y":260,"g":"地标","id":"bg-p6c-lc-bakery-l","a":["下城区","下城面包店"]},{"k":"baldur","t":"Cleaver's Row","c":"铁钩肉铺","x":524,"y":232,"g":"地标","id":"bg-p6c-lc-butcher","a":["下城区","肉市"]},{"k":"baldur","t":"Greystitch Tailors","c":"灰线成衣坊","x":466,"y":386,"g":"地标","id":"bg-p6c-lc-tailor-l","a":["下城区","成衣铺"]},{"k":"baldur","t":"Eastgate Wagon Yard","c":"东门车马行","x":648,"y":304,"g":"地标","id":"bg-p6c-lc-stable-l","a":["下城区","下城马厩"]},{"k":"baldur","t":"Mouth Newsstand","c":"博德之口售报亭","x":506,"y":314,"g":"地标","id":"bg-p6c-lc-courier-l","a":["下城区","报摊"]},{"k":"baldur","t":"Clockwork Chapel","c":"齿轮小圣堂","x":352,"y":396,"g":"地标","id":"bg-p6c-lc-temple-gond","a":["下城区","贡德小祠"]},{"k":"baldur","t":"Shrine of Fair Odds","c":"骰子酒神小龛","x":602,"y":336,"g":"地标","id":"bg-p6c-lc-temple-tym","a":["下城区","幸运小龛"]},{"k":"baldur","t":"Flaming Fist East Post","c":"焰拳东门哨营","x":686,"y":384,"g":"地标","id":"bg-p6c-lc-barracks-ff","a":["下城区","东门焰拳营"]},{"k":"baldur","t":"Seatower Outer Yard","c":"海塔外营","x":284,"y":548,"g":"地标","id":"bg-p6c-lc-barracks-st","a":["下城区","焰拳码头营"]},{"k":"baldur","t":"Bloomridge Terrace","c":"花岭小花园","x":274,"y":444,"g":"地标","id":"bg-p6c-lc-bloom-park","a":["下城区","花岭公园"]},{"k":"baldur","t":"Honeybloom Pastries","c":"花蜜点心铺","x":302,"y":476,"g":"地标","id":"bg-p6c-lc-bloom-shop","a":["下城区","点心店"]},{"k":"baldur","t":"The Steeps Stairway","c":"长石梯道","x":348,"y":358,"g":"地标","id":"bg-p6c-lc-steeps-stair","a":["下城区","陡坡阶梯"]},{"k":"baldur","t":"Eastway Crossroads","c":"东大道车马坪","x":626,"y":362,"g":"地标","id":"bg-p6c-lc-eastway-plaza","a":["下城区","东街口"]},{"k":"baldur","t":"Cliffbreeze Boarding","c":"崖风小旅社","x":728,"y":412,"g":"地标","id":"bg-p6c-lc-brampton-inn","a":["下城区","布兰普顿旅馆"]},{"k":"baldur","t":"Brampton Cooperage","c":"箍桶与货箱坊","x":704,"y":466,"g":"地标","id":"bg-p6c-lc-brampton-coop","a":["下城区","木桶铺"]},{"k":"baldur","t":"Dimlamp Alley","c":"窄灯巷","x":558,"y":352,"g":"地标","id":"bg-p6c-lc-alley-shadow","a":["下城区","旧巷"]},{"k":"baldur","t":"Heapside Lane","c":"堆门车辙街","x":476,"y":212,"g":"地标","id":"bg-p6c-lc-alley-heap","a":["下城区","堆边街"]},{"k":"baldur","t":"Eastquay Tea Depot","c":"东港茶叶仓","x":536,"y":404,"g":"地标","id":"bg-p6c-lc-warehouse-l","a":["下城区","茶货栈"]},{"k":"baldur","t":"Harborvault Lockers","c":"海湾寄存石库","x":344,"y":492,"g":"地标","id":"bg-p6c-lc-storage-l","a":["下城区","下城寄存库"]},{"k":"baldur","t":"Cliffside Remedy Hut","c":"崖边义诊屋","x":698,"y":488,"g":"地标","id":"bg-p6c-lc-clinic-l","a":["下城区","下城医馆"]},{"k":"baldur","t":"Copperscale Exchange","c":"铜秤钱庄","x":432,"y":398,"g":"地标","id":"bg-p6c-lc-moneylender","a":["下城区","兑换铺"]},{"k":"baldur","t":"Pennysong Stage","c":"木板小戏台","x":376,"y":422,"g":"地标","id":"bg-p6c-lc-theatre","a":["下城区","下城戏院"]},{"k":"baldur","t":"Heapside Reading Room","c":"东坊夜校","x":640,"y":272,"g":"地标","id":"bg-p6c-lc-school-l","a":["下城区","识字屋"]},{"k":"baldur","t":"Midwall Fist Post","c":"北坡巡逻哨","x":580,"y":260,"g":"地标","id":"bg-p6c-lc-watch-l","a":["下城区","中墙哨所"]},{"k":"baldur","t":"Eastcliff Tannery","c":"东崖鞣皮场","x":748,"y":444,"g":"地标","id":"bg-p6c-lc-tanner","a":["下城区","皮作坊"]},{"k":"baldur","t":"West Pier One","c":"西港一号码头","x":338,"y":524,"g":"地标","id":"bg-p6c-gh-pier-w","a":["灰港","一号栈桥"]},{"k":"baldur","t":"Central Merchant Wharf","c":"中港商船栈桥","x":456,"y":470,"g":"地标","id":"bg-p6c-gh-pier-c","a":["灰港","主码头"]},{"k":"baldur","t":"East Pier Two","c":"东港二号码头","x":572,"y":496,"g":"地标","id":"bg-p6c-gh-pier-e","a":["灰港","二号栈桥"]},{"k":"baldur","t":"Chionthar Ferry Jetty","c":"摆渡与快艇埠","x":644,"y":514,"g":"地标","id":"bg-p6c-gh-pier-f","a":["灰港","南岸渡头"]},{"k":"baldur","t":"Gray Harbor Customs","c":"灰港海关总厅","x":442,"y":424,"g":"地标","id":"bg-p6c-gh-customs","a":["灰港","海港税署"]},{"k":"baldur","t":"Harbormaster House","c":"港务长办公室","x":494,"y":440,"g":"地标","id":"bg-p6c-gh-harbormaster","a":["灰港","港务厅"]},{"k":"baldur","t":"Harbor Beacon Tower","c":"灰港小灯塔","x":406,"y":564,"g":"地标","id":"bg-p6c-gh-lighthouse","a":["灰港","港湾灯标"]},{"k":"baldur","t":"Gray Harbor Drydock","c":"灰港修船坞","x":540,"y":468,"g":"地标","id":"bg-p6c-gh-drydock","a":["灰港","造船厂"]},{"k":"baldur","t":"Anchor & Coil Chandlery","c":"锚链航海百货","x":492,"y":466,"g":"地标","id":"bg-p6c-gh-chandler","a":["灰港","航海铺"]},{"k":"baldur","t":"Saltfin Fish Market","c":"灰港咸鱼市","x":598,"y":476,"g":"地标","id":"bg-p6c-gh-fish","a":["灰港","海鲜早市"]},{"k":"baldur","t":"Bluecanvas Sail Loft","c":"蓝帆缝造阁","x":524,"y":492,"g":"地标","id":"bg-p6c-gh-sail","a":["灰港","制帆坊"]},{"k":"baldur","t":"Calishite Spice Depot","c":"南方香料货栈","x":612,"y":448,"g":"地标","id":"bg-p6c-gh-spice-wh","a":["灰港","香料仓"]},{"k":"baldur","t":"Quarantine Jetty","c":"检疫隔离栈道","x":368,"y":568,"g":"地标","id":"bg-p6c-gh-quarantine","a":["灰港","检疫台"]},{"k":"baldur","t":"Broken Oar Taproom","c":"断桨酒馆","x":554,"y":442,"g":"地标","id":"bg-p6c-gh-tav-oar","a":["灰港","水手酒馆"]},{"k":"baldur","t":"Tidewatch Inn","c":"潮声客栈","x":632,"y":468,"g":"地标","id":"bg-p6c-gh-inn-tide","a":["灰港","港口旅馆"]},{"k":"baldur","t":"Reefstone Landing","c":"海塔暗礁梯","x":324,"y":578,"g":"地标","id":"bg-p6c-gh-smug-cove","a":["灰港","暗礁阶"]},{"k":"baldur","t":"Harborfront Walk","c":"灰港滨水街","x":514,"y":434,"g":"地标","id":"bg-p6c-gh-street","a":["灰港","码头大道"]},{"k":"baldur","t":"Blackgate Caravan Yard","c":"黑门车队歇脚场","x":194,"y":152,"g":"地标","id":"bg-p6c-oc-bg-yard","a":["黑门区","北门车场"]},{"k":"baldur","t":"Horseshoe & Lantern","c":"马蹄与铁灯旅店","x":152,"y":134,"g":"地标","id":"bg-p6c-oc-bg-inn","a":["黑门区","黑门旅店"]},{"k":"baldur","t":"Northway Horse Fair","c":"北郊马市","x":242,"y":138,"g":"地标","id":"bg-p6c-oc-bg-horse","a":["黑门区","牲口市"]},{"k":"baldur","t":"Rimiron Farrier","c":"车轮铁匠棚","x":176,"y":178,"g":"地标","id":"bg-p6c-oc-bg-smith","a":["黑门区","蹄铁铺"]},{"k":"baldur","t":"Shrine of Safe Roads","c":"旅途守护小龛","x":284,"y":168,"g":"地标","id":"bg-p6c-oc-bg-shrine","a":["黑门区","路边神龛"]},{"k":"baldur","t":"Norchapel Hall","c":"北礼拜堂正堂","x":892,"y":148,"g":"地标","id":"bg-p6c-oc-nc-chapel1","a":["北礼拜堂区","诺洛兰圣堂","北堂"]},{"k":"baldur","t":"Bellrest Boarding","c":"钟声歇脚屋","x":842,"y":176,"g":"地标","id":"bg-p6c-oc-nc-inn","a":["北礼拜堂区","诺洛兰旅舍"]},{"k":"baldur","t":"Calmleaf Herb Stall","c":"宁神草棚","x":936,"y":184,"g":"地标","id":"bg-p6c-oc-nc-herb","a":["北礼拜堂区","北堂药铺"]},{"k":"baldur","t":"Chapel Green","c":"礼拜堂前石坪","x":874,"y":198,"g":"地标","id":"bg-p6c-oc-nc-square","a":["北礼拜堂区","北堂集坪"]},{"k":"baldur","t":"Calishite Carpet Bazaar","c":"卡林杉织毯集市","x":988,"y":152,"g":"地标","id":"bg-p6c-oc-lc-bazaar","a":["小卡林杉","沙漠集市","卡林杉市集"]},{"k":"baldur","t":"Oasis Arch Gate","c":"小卡林杉彩门","x":938,"y":134,"g":"地标","id":"bg-p6c-oc-lc-gate","a":["小卡林杉","沙漠拱门"]},{"k":"baldur","t":"Moonspice Teahouse","c":"香料月光茶屋","x":1018,"y":176,"g":"地标","id":"bg-p6c-oc-lc-tea","a":["小卡林杉","卡林杉茶馆"]},{"k":"baldur","t":"Curvedblade Brassworks","c":"弯刀铜艺铺","x":976,"y":186,"g":"地标","id":"bg-p6c-oc-lc-smith","a":["小卡林杉","铜匠铺"]},{"k":"baldur","t":"Goldsand Caravanserai","c":"金沙客舍","x":1044,"y":146,"g":"地标","id":"bg-p6c-oc-lc-inn","a":["小卡林杉","沙旅店"]},{"k":"baldur","t":"Stonyeyes Stone Yard","c":"石眼采石场","x":844,"y":248,"g":"地标","id":"bg-p6c-oc-se-quarry","a":["石眼区","石匠场"]},{"k":"baldur","t":"Gravelstone Tap","c":"碎石酒馆","x":794,"y":266,"g":"地标","id":"bg-p6c-oc-se-tav","a":["石眼区","石匠酒馆"]},{"k":"baldur","t":"Stoneridge Pack Mules","c":"灰岩驮马棚","x":868,"y":224,"g":"地标","id":"bg-p6c-oc-se-stable","a":["石眼区","石眼马棚"]},{"k":"baldur","t":"Whitekeep Courtyard","c":"白堡石寨","x":1138,"y":162,"g":"地标","id":"bg-p6c-oc-wk-keep","a":["白堡","白塔院"]},{"k":"baldur","t":"Whitekeep Windmill","c":"白堡风磨","x":1178,"y":198,"g":"地标","id":"bg-p6c-oc-wk-mill","a":["白堡","外城风车"]},{"k":"baldur","t":"Chalkwall Tavern","c":"白墙小酒馆","x":1094,"y":206,"g":"地标","id":"bg-p6c-oc-wk-inn","a":["白堡","白堡酒馆"]},{"k":"baldur","t":"Hillside Cart Road","c":"北麓坡道","x":1244,"y":218,"g":"地标","id":"bg-p6c-oc-wk-road","a":["白堡","山脚大道"]},{"k":"baldur","t":"Old Coffin Slope","c":"无名石棺坡","x":898,"y":544,"g":"地标","id":"bg-p6c-oc-td-crypt","a":["残垣区","坟坡"]},{"k":"baldur","t":"Spade & Clay Shack","c":"铁锹墓工屋","x":846,"y":526,"g":"地标","id":"bg-p6c-oc-td-digger","a":["残垣区","墓工小屋"]},{"k":"baldur","t":"Broken Arch Chapel","c":"断拱旧礼拜室","x":918,"y":488,"g":"地标","id":"bg-p6c-oc-td-ruin","a":["残垣区","塌顶祠"]},{"k":"baldur","t":"Riverveins Barge Landing","c":"河脉驳船埠","x":798,"y":636,"g":"地标","id":"bg-p6c-oc-rv-barge","a":["河脉区","东河埠"]},{"k":"baldur","t":"Ropemakers' Basin","c":"麻绳浸水池","x":842,"y":624,"g":"地标","id":"bg-p6c-oc-rv-hemp","a":["河脉区","麻绳坊"]},{"k":"baldur","t":"Mudfoot Boarding","c":"泥脚水手屋","x":782,"y":594,"g":"地标","id":"bg-p6c-oc-rv-inn","a":["河脉区","河脉旅舍"]},{"k":"baldur","t":"Sow's Foot Meat Market","c":"猪蹄屠宰市集","x":1384,"y":384,"g":"地标","id":"bg-p6c-oc-sf-market","a":["猪蹄区","肉食市"]},{"k":"baldur","t":"Greasepot Tavern","c":"油锅酒馆","x":1344,"y":366,"g":"地标","id":"bg-p6c-oc-sf-tav","a":["猪蹄区","猪蹄酒馆"]},{"k":"baldur","t":"East Hill Stockyards","c":"东郊牲畜栏","x":1424,"y":336,"g":"地标","id":"bg-p6c-oc-sf-pen","a":["猪蹄区","猪圈坪"]},{"k":"baldur","t":"Gluepot Tannery","c":"骨胶与制革棚","x":1438,"y":412,"g":"地标","id":"bg-p6c-oc-sf-tanner","a":["猪蹄区","东皮作坊"]},{"k":"baldur","t":"Shrine of Two Songs","c":"双歌晨光祠","x":1382,"y":578,"g":"地标","id":"bg-p6c-oc-ts-shrine-1","a":["双歌区","双歌小祠"]},{"k":"baldur","t":"Quietnote Inn","c":"琴声小客舍","x":1326,"y":616,"g":"地标","id":"bg-p6c-oc-ts-inn","a":["双歌区","双歌旅店"]},{"k":"baldur","t":"Southbreeze Goods","c":"南风杂货铺","x":1436,"y":594,"g":"地标","id":"bg-p6c-oc-ts-tea","a":["双歌区","双歌杂货"]},{"k":"baldur","t":"Crossing Descent","c":"下山石坡街","x":1456,"y":514,"g":"地标","id":"bg-p6c-oc-ts-road","a":["双歌区","飞龙坡"]},{"k":"baldur","t":"Dusthawk Summit","c":"尘鹰崖顶瞭望处","x":1076,"y":356,"g":"地标","id":"bg-p6c-oc-dh-lookout","a":["尘鹰丘","山顶观景台"]},{"k":"baldur","t":"Crossing North Arch","c":"飞龙桥北关口","x":1448,"y":636,"g":"地标","id":"bg-p6c-wc-gate-n","a":["飞龙关","北桥头"]},{"k":"baldur","t":"Bridgeway Stalls","c":"桥街摊位廊","x":1474,"y":658,"g":"地标","id":"bg-p6c-wc-market","a":["飞龙关","飞龙关市集"]},{"k":"baldur","t":"Sharess' Caress Courtyard","c":"夏芮丝的爱抚外院","x":1442,"y":682,"g":"地标","id":"bg-p6c-wc-inn-caress","a":["飞龙关","夏芮丝外院","彩灯阁"]},{"k":"baldur","t":"Bridgehead Blades","c":"桥头修刃铺","x":1492,"y":684,"g":"地标","id":"bg-p6c-wc-smithy","a":["飞龙关","飞龙关铁铺"]},{"k":"baldur","t":"Roadside Balms","c":"旅途药膏摊","x":1454,"y":698,"g":"地标","id":"bg-p6c-wc-alch","a":["飞龙关","桥头药摊"]},{"k":"baldur","t":"Wyrm's Rock Guardhouse","c":"飞龙岩外哨","x":1472,"y":728,"g":"地标","id":"bg-p6c-wc-barracks","a":["飞龙岩","桥堡岗"]},{"k":"baldur","t":"Rockfoot Dock","c":"堡下补给水埠","x":1454,"y":738,"g":"地标","id":"bg-p6c-wc-pier","a":["飞龙岩","堡下码头"]},{"k":"baldur","t":"Southwind Crossing Inn","c":"南风驿舍","x":1538,"y":868,"g":"地标","id":"bg-p6c-rv-inn-1","a":["利文顿","利文顿旅店"]},{"k":"baldur","t":"Wheatfield Forge","c":"麦田铁匠铺","x":1516,"y":892,"g":"地标","id":"bg-p6c-rv-smithy","a":["利文顿","利文顿铁铺"]},{"k":"baldur","t":"Rivington Windmill","c":"南坡大风磨","x":1586,"y":888,"g":"地标","id":"bg-p6c-rv-mill","a":["利文顿","利文顿磨坊"]},{"k":"baldur","t":"Old Barn Market","c":"老谷仓集棚","x":1564,"y":846,"g":"地标","id":"bg-p6c-rv-barn","a":["利文顿","利文顿市集"]},{"k":"baldur","t":"Rivington Village Well","c":"村口老石井","x":1546,"y":902,"g":"地标","id":"bg-p6c-rv-well","a":["利文顿","利文顿水井"]},{"k":"baldur","t":"Coastway Stables","c":"南路大马厩","x":1502,"y":856,"g":"地标","id":"bg-p6c-rv-stable","a":["利文顿","利文顿马厩"]},{"k":"baldur","t":"Rivington Courier Hut","c":"利文顿信使棚","x":1528,"y":842,"g":"地标","id":"bg-p6c-rv-post","a":["利文顿","剑湾信使南站"]},{"k":"baldur","t":"Orchard Pie Bakery","c":"果馅面包屋","x":1574,"y":926,"g":"地标","id":"bg-p6c-rv-bakery","a":["利文顿","南村面包坊"]},{"k":"baldur","t":"Southbank Cove","c":"南岸浅滩","x":1476,"y":816,"g":"地标","id":"bg-p6c-rv-beach","a":["利文顿","冲萨河滩"]},{"k":"baldur","t":"Chauntea's Field Shrine","c":"丰收石龛","x":1598,"y":916,"g":"地标","id":"bg-p6c-rv-shrine","a":["利文顿","裳提亚小祠"]},{"k":"baldur","t":"Coastway South Fork","c":"湾岸南哨路口","x":1608,"y":944,"g":"地标","id":"bg-p6c-rv-road-s","a":["利文顿","南路口"]},{"k":"baldur","t":"Harbor North Grate","c":"灰港北段砖渠口","x":428,"y":464,"g":"地标","id":"bg-p6c-uc-grate-harbor","a":["下水道与暗渠","灰港暗渠","砖渠"]},{"k":"baldur","t":"Basilisk Gate Cistern","c":"东门排水竖井","x":684,"y":344,"g":"地标","id":"bg-p6c-uc-grate-basilisk","a":["下水道与暗渠","东门暗渠"]},{"k":"baldur","t":"Bloomridge Sluice","c":"花岭西暗闸","x":284,"y":492,"g":"地标","id":"bg-p6c-uc-grate-bloom","a":["下水道与暗渠","花岭暗渠"]},{"k":"baldur","t":"Old Central Cistern","c":"旧城中央蓄水池","x":514,"y":374,"g":"地标","id":"bg-p6c-uc-cistern","a":["下水道与暗渠","地下蓄水厅"]},{"k":"baldur","t":"Southbank Stone Culvert","c":"南岸旧石涵洞","x":1504,"y":834,"g":"地标","id":"bg-p6c-uc-grate-rivington","a":["下水道与暗渠","南岸暗洞"]}];
const p6cMeta={"nw-p6c-pe-plaza":["广场","重建后最热闹的石砌广场，喷泉边常有公告牌、吟游诗人和找活的佣兵。","护城者飞地","neverwinter"],"nw-p6c-pe-market":["集市","彩棚排成两长街，日用品、盐腌鱼干、皮甲修补和北方毛皮都在此买卖。","护城者飞地","neverwinter"],"nw-p6c-pe-notice":["政务","木棚下钉满商队护卫、清理墓园残匪与寻找失踪货车的委托纸条。","护城者飞地","neverwinter"],"nw-p6c-pe-tax":["政务","办开店执照、报关大宗货物和查验通行文书的石屋，柜台后永远排着队。","护城者飞地","neverwinter"],"nw-p6c-pe-court":["政务","正义之厅旁的日常断案处，商事纠纷和轻罪多在此由牧师与法官当场裁定。","护城者飞地","neverwinter"],"nw-p6c-pe-prison":["军务","厚石墙与铁栅窗的临时牢房，抓到的窃贼和醉闹佣兵通常关在这里候审。","护城者飞地","neverwinter"],"nw-p6c-pe-mint":["商铺","商人们验看旧时代金币成色和兑换汇票的稳妥去处，门口常站两名持戟卫士。","护城者飞地","neverwinter"],"nw-p6c-pe-post":["行会","往深水城、卢斯坎与凡达林发急信的驿站，马厩里总备着几匹耐跑的北地骏马。","护城者飞地","neverwinter"],"nw-p6c-pe-well":["地标","据说是大灾变前幸存的老井，清甜井水养活了半个南街坊，晨间总挤满提桶妇人。","护城者飞地","neverwinter"],"nw-p6c-pe-bell":["地标","早晚敲钟报出开闭城门与换班时辰，登高能望见无冬河两岸和远方的大裂隙烟尘。","护城者飞地","neverwinter"],"nw-p6c-pe-bath":["食宿","引自地热暗脉的温水浴池，风尘仆仆的旅人和工匠花几枚银币就能泡去寒气。","护城者飞地","neverwinter"],"nw-p6c-pe-stable":["交通","提供马匹寄养、草料、修蹄和双轮货车租赁，门外常停着南下深水城的车队。","护城者飞地","neverwinter"],"nw-p6c-pe-clinic":["神殿","凯兰沃与伊尔玛特牧师合开的义诊棚，缝合伤口、配退烧草药比大药铺便宜不少。","护城者飞地","neverwinter"],"nw-p6c-pe-grave-gate":["城门","通往永逝墓园的铁栅门岗，守卫天黑后收紧盘查，只放持神殿信物或送葬队伍入内。","护城者飞地","neverwinter"],"nw-p6c-pe-wall-south":["城门","直通剑湾高路的主城门，明萨恩雇佣兵与无冬城卫队在此共同检查南来商旅。","护城者飞地","neverwinter"],"nw-p6c-pe-wall-sw":["军务","扼守西南海崖的厚重石塔，能早半个时辰发现沿海岸靠近的船帆。","护城者飞地","neverwinter"],"nw-p6c-pe-wall-mid":["城门","护城者之墙上的重型内城闸门，将相对安宁的飞地与东边动荡的大裂隙隔开。","护城者飞地","neverwinter"],"nw-p6c-pe-barracks":["军务","冬盾卫队与新编城卫队操练、领饷和擦拭枪戟的院落，墙根靠满备用塔盾。","护城者飞地","neverwinter"],"nw-p6c-pe-mintarn":["军务","领主重金聘来的海岛雇佣军团驻地，纪律严明但性情倨傲，与本地老市民偶有口角。","护城者飞地","neverwinter"],"nw-p6c-pe-quiver":["商铺","由老箭匠学徒守着的老字号，专做防潮牛角复合弓、羽箭与野外修补弦具。","护城者飞地","neverwinter"],"nw-p6c-pe-anvil":["工坊","炉火终日不息的街坊锻炉，修补锁子甲、打制马蹄铁和日常铁器手艺扎实。","护城者飞地","neverwinter"],"nw-p6c-pe-tannery":["工坊","空气里飘着松脂与熟皮味，出售轻皮甲、箭袋、结实背包与防雨油布斗篷。","护城者飞地","neverwinter"],"nw-p6c-pe-alch":["商铺","货架上摆满采自无冬森林的药草酊剂、解毒膏、防冻油和普通治疗药水。","护城者飞地","neverwinter"],"nw-p6c-pe-scribe":["商铺","毗邻知识之殿的小铺，可代写契约、装订旅行日志、购买羊皮纸与封印火漆。","护城者飞地","neverwinter"],"nw-p6c-pe-tailor":["商铺","做工精细的北方呢子大衣与体面礼服，也能帮冒险者连夜缝补撕裂的披风。","护城者飞地","neverwinter"],"nw-p6c-pe-jewel":["商铺","专收旧遗迹里的散碎宝石与古钱，也承接镶嵌印章戒指和修补银链的细活。","护城者飞地","neverwinter"],"nw-p6c-pe-bakery":["食宿","每天黎明飘出麦香和蜂蜜烤饼味，行脚商常在这里买上几条够吃五天的行军干粮。","护城者飞地","neverwinter"],"nw-p6c-pe-tav-harp":["食宿","面积不大但酒酿清爽，吟游诗人学徒常来试弹新曲，消息灵通且价格公道。","护城者飞地","neverwinter"],"nw-p6c-pe-tav-hound":["食宿","离南门不远的小旅店，床铺干净、马槽充足，适合进出城的普通商人和猎户落脚。","护城者飞地","neverwinter"],"nw-p6c-pe-tav-stag":["食宿","卫队下班后常聚的地方，黑麦烈酒配烤鹿肉串是招牌，墙上挂着几对旧鹿角。","护城者飞地","neverwinter"],"nw-p6c-pe-carpenter":["工坊","重建期最忙的手艺铺之一，承接修门窗、打箱柜、修车轮和定制家具。","护城者飞地","neverwinter"],"nw-p6c-pe-ropes":["商铺","卖麻绳、抓钩、滑轮、防潮灯油、火折与撬棍，几乎是下墓园和进遗迹的必逛小店。","护城者飞地","neverwinter"],"nw-p6c-pe-spice":["商铺","来自安姆与深水城的肉桂、红茶、干果和葡萄酒，店东是个爱打听各地风物的半身人。","护城者飞地","neverwinter"],"nw-p6c-pe-pawnbroker":["商铺","急着用钱时可以把旧首饰、杂物和战利品押在这里，老板眼力毒但从不问来路太细。","护城者飞地","neverwinter"],"nw-p6c-pe-glass":["工坊","烧制彩色窗玻璃、药水瓶和防风提灯罩，后院常堆着成筐耐火白砂。","护城者飞地","neverwinter"],"nw-p6c-pe-books":["商铺","专门淘换灾前旧手稿、剑湾地方志和残缺地图的窄店，满屋都是干纸与霉香。","护城者飞地","neverwinter"],"nw-p6c-pe-storage":["仓储","由商人联手看守的干燥石库，按周或按月出租上锁隔间供旅人寄存笨重行李。","护城者飞地","neverwinter"],"nw-p6c-pe-street-high":["街巷","连接睡龙桥头与南门的主干道，石板平整，昼夜有灯柱和巡卫经过。","护城者飞地","neverwinter"],"nw-p6c-pe-street-lore":["街巷","通往知识之殿的幽静石巷，两侧多是抄书匠、装裱师与神殿侍从的住所。","护城者飞地","neverwinter"],"nw-p6c-pe-alley-coin":["街巷","正义之厅与码头之间的小巷，汇聚了验银房、小典当与几间低调的私人账房。","护城者飞地","neverwinter"],"nw-p6c-pe-temple-tymor":["神殿","广场转角处的露天拱龛，出城的旅人和赌客习惯丢进一枚铜板求个平安。","护城者飞地","neverwinter"],"nw-p6c-pe-guild-build":["行会","统筹修复城墙与民居的工匠协会，找靠谱木匠、石匠或承接大工程都得先来这里。","护城者飞地","neverwinter"],"nw-p6c-dk-pier-1":["码头","吃水最深的远洋栈桥，停靠往来深水城、博德之门与月影岛的大帆船。","码头区","neverwinter"],"nw-p6c-dk-pier-2":["码头","天没亮就满是刚捕来的银鳞鳕鱼和螃蟹，空气里弥漫着浓重的海腥与盐味。","码头区","neverwinter"],"nw-p6c-dk-pier-3":["码头","专门卸放沿无冬河漂运下来的上好冬木原材，码头工人号子声响彻河口。","码头区","neverwinter"],"nw-p6c-dk-harbormaster":["政务","查询船期、补缴泊位费和打听近海海盗风声最准确的地方，门口挂着每日潮汐牌。","码头区","neverwinter"],"nw-p6c-dk-beacon":["地标","高耸于河口北礁的石砌灯塔，入夜后燃起永不熄灭的魔导冷火为商船引航。","码头区","neverwinter"],"nw-p6c-dk-fishmarket":["集市","湿滑石板上摆满木桶与冰块，除了鲜鱼，还能买到鲸油灯料、海盐和干贝。","码头区","neverwinter"],"nw-p6c-dk-warehouse-n":["仓储","堆满防水麻袋的大仓库，常年雇佣年轻力壮的装卸工搬运腌货和皮料。","码头区","neverwinter"],"nw-p6c-dk-warehouse-s":["仓储","暂存待检大宗商货的地方，墙高门厚，守夜犬每晚都在栈道上巡走。","码头区","neverwinter"],"nw-p6c-dk-shipwright":["工坊","斜坡木架上常停着待填缝刷漆的平底驳船和受损帆船，敲打声整日不断。","码头区","neverwinter"],"nw-p6c-dk-sailmaker":["工坊","二层敞亮阁楼里铺满厚实亚麻帆布，水手们来此修补破帆或买防雨油布。","码头区","neverwinter"],"nw-p6c-dk-tav-anchor":["食宿","水手和搬运工喝廉价麦酒、拼桌骰戏的地方，耳目灵通但最好别在醉汉面前露财。","码头区","neverwinter"],"nw-p6c-dk-inn-gull":["食宿","提供简陋但便宜的通铺和热水盆，非常适合赶早船的乘客和刚靠岸的水手。","码头区","neverwinter"],"nw-p6c-dk-smuggle-stair":["暗道","退潮时才显露出的青苔石阶，常有人趁夜色在此卸下不想过关的私货。","码头区","neverwinter"],"nw-p6c-dk-ferry":["交通","不愿绕桥的市民花几个铜板便可坐平底渡船穿过冰凉的无冬河口去北岸。","码头区","neverwinter"],"nw-p6c-dk-moon-jetty":["交通","专门接送客人前往月石面具悬岛酒馆的小码头，傍晚起就有提灯渡船往返。","码头区","neverwinter"],"nw-p6c-dk-castle-quay":["码头","昔日为无冬堡运送粮草和建材的石堤，如今多停着垂钓小舟和卫队巡逻艇。","码头区","neverwinter"],"nw-p6c-dk-umberlee":["神殿","出海水手临行前丢下铜币祈祷风平浪静的海边小庙，屋檐下挂满贝壳风铃。","码头区","neverwinter"],"nw-p6c-dk-docks-lane":["街巷","贯穿各座货栈与酒馆的鹅卵石坡道，雨天滑脚，两旁常挤满手推车与卸货木箱。","码头区","neverwinter"],"nw-p6c-bl-northgate":["城门","面朝北境与卢斯坎商道的坚固门楼，过往旅人必须登记随行武装和目的。","蓝湖区","neverwinter"],"nw-p6c-bl-westgate":["城门","靠近北岸海岸悬崖的侧门，平常只放行渔夫、巡逻骑兵与近郊樵夫。","蓝湖区","neverwinter"],"nw-p6c-bl-promenade":["街巷","环绕黑湖东、北岸的幽雅石板路，黄昏时湖面倒映灯火，是城中最安静的散步处。","蓝湖区","neverwinter"],"nw-p6c-bl-island-gazebo":["地标","矗立在黑湖浅水礁石上的六角石亭，私密交谈或晚间约见神秘熟人的绝佳地点。","蓝湖区","neverwinter"],"nw-p6c-bl-salon":["食宿","旧贵族后裔与体面商人谈生意的雅致会所，供应高价花果茶和吟游诗人竖琴曲。","蓝湖区","neverwinter"],"nw-p6c-bl-library":["地标","由老学者集资重建的小型书阁，收录了不少灾前家族家谱和北境历史抄本。","蓝湖区","neverwinter"],"nw-p6c-bl-estate-n":["府邸","高墙深院的旧式石砌庄园，院中松树苍翠，据说原主家族在大灾变后辗转深水城经商。","蓝湖区","neverwinter"],"nw-p6c-bl-estate-e":["府邸","雕花铁门气派十足的大宅，常有体面马车进出，门房对外来陌生人盘问甚严。","蓝湖区","neverwinter"],"nw-p6c-bl-estate-w":["府邸","窗台常年种满抗寒橙花的双层洋房，主人热衷于收购古代陶瓷和异域乐器。","蓝湖区","neverwinter"],"nw-p6c-bl-estate-s":["政务","昔日贵族碰头的旧厅堂，如今一半改为档案库，另一半出租给商贸公证官使用。","蓝湖区","neverwinter"],"nw-p6c-bl-perfume":["商铺","调制松露香膏、玫瑰浴盐与掩盖体味的草本香囊，深得贵妇与潜行者青睐。","蓝湖区","neverwinter"],"nw-p6c-bl-clock":["工坊","与丹纳尔的机械奇迹隔巷相望，专注修怀表、精密锁芯与小型发条八音盒。","蓝湖区","neverwinter"],"nw-p6c-bl-art":["商铺","出售北境风景油画、银框肖像和少量真伪难辨的古精灵瓷器。","蓝湖区","neverwinter"],"nw-p6c-bl-inn-swan":["食宿","价格高于南岸飞地，但客房隔音极佳、壁炉烧得旺，适合不想被打扰的贵族与法师。","蓝湖区","neverwinter"],"nw-p6c-bl-tav-willow":["食宿","面向湖面的小阳台很受年轻学者欢迎，晚间供应温热果酒和烤杏仁派。","蓝湖区","neverwinter"],"nw-p6c-bl-watch":["军务","负责维护蓝湖区治安与城北巡逻的小营地，对夜间持械闯入贵族街巷的人毫不客气。","蓝湖区","neverwinter"],"nw-p6c-bl-apothecary":["商铺","装修考究的炼金药房，除了常见治疗药水，也按订单代调高价抗毒与安神药剂。","蓝湖区","neverwinter"],"nw-p6c-bl-temple-selune":["神殿","蓝湖区居民祈祷和举行夜祷的白石小教堂，与河区遥远的月之碎片遥相辉映。","蓝湖区","neverwinter"],"nw-p6c-bl-stables":["交通","专售与寄养血统优良的乘用骏马和带绒帘的轻便四轮马车。","蓝湖区","neverwinter"],"nw-p6c-bl-street-noble":["街巷","蓝湖区最体面的石板长街，每隔五十步就立着一盏擦得锃亮的铁艺路灯。","蓝湖区","neverwinter"],"nw-p6c-bl-street-old":["街巷","沿着无冬堡北侧城壕蜿蜒而下的陡坡路，连接繁华商铺与静谧的北岸河岸。","蓝湖区","neverwinter"],"nw-p6c-bl-alley-whisper":["街巷","紧邻千面屋后墙的窄巷，白天安静无声，入夜后偶有兜帽人低声交接信件。","蓝湖区","neverwinter"],"nw-p6c-bl-school":["地标","教导算数、历史与礼仪的石屋私塾，常向外聘请识字法师或退役游侠授课。","蓝湖区","neverwinter"],"nw-p6c-bl-sewer":["暗道","排泄湖水进入无冬河的古老石拱水闸，铁栅锈迹斑斑，是进入北岸地下暗道的潜在入口。","蓝湖区","neverwinter"],"nw-p6c-bl-fountain":["地标","杰索精品店与静默鲁特琴酒馆门口的小三角广场，常有艺人靠着喷泉台歇脚。","蓝湖区","neverwinter"],"nw-p6c-rv-eastgate":["城门","直通无冬森林与三猪镇商道的主东门，货车出入频繁，守卫对木材和野兽格外警惕。","河区","neverwinter"],"nw-p6c-rv-ne-tower":["军务","扼守森林来路的高耸石碉，夜晚常能看见远方无冬森林树海的暗影。","河区","neverwinter"],"nw-p6c-rv-mill":["工坊","借无冬河终年不冻的暖流日夜转动大木轮，全城三分之一的面粉出自此处。","河区","neverwinter"],"nw-p6c-rv-sawmill":["工坊","堆满新砍松杉木板与锯末的河畔工场，供应重建所需的梁柱和木盾坯子。","河区","neverwinter"],"nw-p6c-rv-dye":["工坊","院子里晾着鲜红、钴蓝与明黄色的长布匹，石槽散发微酸的植物染料气味。","河区","neverwinter"],"nw-p6c-rv-foundry":["工坊","替城防军与商队批量打造车轴、锚链、铁栅和重甲部件的大型高炉作坊。","河区","neverwinter"],"nw-p6c-rv-alch-row":["街巷","聚集了数家小型炼金与药水工坊，空气里时常飘散着淡淡的硫磺与薰衣草混杂气味。","河区","neverwinter"],"nw-p6c-rv-mage-shop":["商铺","紧邻斗篷塔外围的小店，出售法术抄写墨水、低阶组件、水晶球与鉴定咨询服务。","河区","neverwinter"],"nw-p6c-rv-guild-merch":["行会","商人会馆旁的仲裁与运单公证厅，长途商队常在这里雇佣可靠押运与核算运费。","河区","neverwinter"],"nw-p6c-rv-guild-mason":["工坊","堆放着未完工的石柱、喷泉石雕与修复城墙用的花岗岩方砖。","河区","neverwinter"],"nw-p6c-rv-tav-ember":["食宿","工匠和木匠最爱的晚间去处，铜锅炖牛肉配温热麦酒实在又管饱。","河区","neverwinter"],"nw-p6c-rv-inn-moon":["食宿","仰头就能望见浮在半空的「月之碎片」圣塔，吸引不少外地施法者和信徒住店。","河区","neverwinter"],"nw-p6c-rv-market-e":["集市","卖铁器、木工工具、林中菌菇和山货的露天市集，价格比飞地集市略实惠些。","河区","neverwinter"],"nw-p6c-rv-stable-e":["交通","专营山地骡马和结实篷车，向东前往三猪镇或凡达林的商队常在这里补充马具。","河区","neverwinter"],"nw-p6c-rv-shrine-gond":["神殿","工匠们挂满铜齿轮和木刻模型的红砖小教堂，祈求锻炉平安、机械顺畅。","河区","neverwinter"],"nw-p6c-rv-shrine-sune":["地标","淑妮圣园外围修剪精致的玫瑰拱门和石凳，情侣与诗人常来此歇脚写信。","河区","neverwinter"],"nw-p6c-rv-tower-plaza":["广场","多识会法师偶有进出斗篷塔的空旷石坪，外人虽可路过却不宜随意在塔门施法。","河区","neverwinter"],"nw-p6c-rv-ruin-cellar":["暗道","倒塌之塔旁被碎石半掩的石阶入口，传言下面还通着灾前施法者的废弃实验室。","河区","neverwinter"],"nw-p6c-rv-river-bridge-e":["桥梁","战后搭起的宽阔木梁便桥，方便东区工匠运料往来河两岸，有卫队常驻收查。","河区","neverwinter"],"nw-p6c-rv-canal":["地标","分隔蓝湖区东缘与河区居民坊的低矮石堤，沿岸长满芦苇和老柳树。","河区","neverwinter"],"nw-p6c-rv-warehouse-e":["仓储","存放干木、生漆和建筑铁件的露天棚院，夜里有护院提着风灯绕圈巡查。","河区","neverwinter"],"nw-p6c-rv-street-river":["街巷","紧贴无冬河北岸伸展的宽阔车路，水汽蒸腾，冬天也极少结冰。","河区","neverwinter"],"nw-p6c-rv-street-moon":["街巷","从裸板酒馆绕向月之碎片底下的静谧石坡，抬头常能听见高空清脆的铃音。","河区","neverwinter"],"nw-p6c-rv-clinic-e":["神殿","淑妮圣园信徒支持的干净医舍，接治烧伤、木工外伤与旅途风寒。","河区","neverwinter"],"nw-p6c-rv-watch-e":["军务","巡视东门、磨坊与斗篷塔一带的卫队值班点，也可在此报案寻物。","河区","neverwinter"],"nw-p6c-rv-bakery-e":["食宿","烤得焦香的蒜油扁面包夹咸肉，是东区工匠最常见的午餐。","河区","neverwinter"],"nw-p6c-td-barricade-w":["军务","挡在大裂隙西侧的木栅与石垒，卫队日夜警戒，严防裂缝深处的异物窜入飞地。","塔区","neverwinter"],"nw-p6c-td-barricade-n":["军务","俯瞰大裂隙北沿的高架木塔，望远镜与号角齐备，一旦有烟尘异常立即鸣钟。","塔区","neverwinter"],"nw-p6c-td-barricade-e":["军务","扼守裂隙东侧的坚固石寨，佣兵和冒险团常在这里集合准备深入废墟清剿。","塔区","neverwinter"],"nw-p6c-td-camp":["军务","十余顶皮帐围成半圆，愿意冒风险去大裂隙边缘拾荒或护卫的人都在此歇脚。","塔区","neverwinter"],"nw-p6c-td-smith-t":["工坊","就在护城者之墙东侧，专接刃口开卷修补、箭簇补给和重甲铆钉翻新。","塔区","neverwinter"],"nw-p6c-td-inn-banner":["食宿","常住着雇佣兵、赏金猎人和测绘员，酒水粗糙但消息极快，适合找向导。","塔区","neverwinter"],"nw-p6c-td-se-gate":["城门","面朝东南荒野的偏僻城门，目前仅作巡逻与临时运土之用，盘查严格。","塔区","neverwinter"],"nw-p6c-td-ruin-plaza":["广场","塔区灾变前最繁华的街心广场，如今只剩半截雕刻柱础，偶尔有旧货贩子摆摊。","塔区","neverwinter"],"nw-p6c-td-mason-t":["工坊","堆积如山的碎石和石灰桶，工人们正缓慢修筑围栏和加固塌陷的街基。","塔区","neverwinter"],"nw-p6c-td-shrine-t":["神殿","由守望者亲手砌成的小祭坛，入夜燃起油灯悼念死于大裂隙灾难的故人。","塔区","neverwinter"],"nw-p6c-td-street-east":["街巷","绕过大裂隙北缘通往东区的干道，石砖多有修补痕迹，夜晚需结伴同行。","塔区","neverwinter"],"nw-p6c-td-lookout":["地标","用铁索围起的危险断崖边缘，往下望去深不见底，偶有硫磺冷风自地底升起。","塔区","neverwinter"],"nw-p6c-td-old-well":["地标","塔区残存居民取水的旧井，水质偏硬需煮沸饮用，旁边的废宅常被拾荒者当作落脚点。","塔区","neverwinter"],"nw-p6c-td-herb":["商铺","简陋木棚里卖止血粉、解毒炭和防腐油膏，主顾大多是准备进裂隙探险的小队。","塔区","neverwinter"],"nw-p6c-td-watch-s":["军务","扼守南墙东段的石砌烽火楼，晴天能望见远方通往雷隆的沿海商道。","塔区","neverwinter"],"nw-p6c-td-scrap":["集市","贩卖从塌楼里挖出的旧铜具、残破瓷器、生锈古兵器与来源不明的密封铁匣。","塔区","neverwinter"],"nw-p6c-nd-chapel":["神殿","永逝墓园内供送葬家属点灯祈祷的灰石礼拜堂，钟声低沉肃穆。","永逝墓园","neverwinter"],"nw-p6c-nd-keeper":["政务","管理墓地名册、出租铁锹和登记入葬许可的小石屋，墙上挂满锈迹斑斑的钥匙串。","永逝墓园","neverwinter"],"nw-p6c-nd-crypt-old":["暗道","雕像半毁的古老石阶地下墓廊，非获神职许可不得擅入，深处常传出奇怪回响。","永逝墓园","neverwinter"],"nw-p6c-nd-garden":["地标","立满无名市民与灾变遇难者纪念碑的青草园，石凳旁常摆着新鲜的白雏菊。","永逝墓园","neverwinter"],"nw-p6c-nd-gate-e":["城门","供搬运石材与巡逻守卫通行的偏门，平时用粗铁链锁着。","永逝墓园","neverwinter"],"nw-p6c-nd-south-wall":["地标","高耸厚实的墓园外围石墙，将墓地与城南荒草坡隔开。","永逝墓园","neverwinter"],"bg-p6c-uc-caldwell":["府邸","石柱门廊气派十足的帕特里亚大宅，庭院修剪得一丝不苟。","上城区","baldur"],"bg-p6c-uc-belt":["府邸","门楣刻着旧家徽的宽敞石邸，常有城防军老友和商会代表登门拜访。","上城区","baldur"],"bg-p6c-uc-ravengard":["府邸","戒备森严但装饰朴素的府邸，反映着大公爵务实刚毅的行伍作风。","上城区","baldur"],"bg-p6c-uc-stelmane":["府邸","高墙深院的优雅宅邸，花坛里栽满紫丁香，常有文官和政要马车进出。","上城区","baldur"],"bg-p6c-uc-oberon":["府邸","世代经营海运保险的老家族宅第，门口石狮被摩挲得光滑发亮。","上城区","baldur"],"bg-p6c-uc-portyr":["府邸","与焰拳渊源颇深的贵族庄园，前院常停着传递军务快信的轻骑。","上城区","baldur"],"bg-p6c-uc-dlusker":["府邸","临近庄园区西南角墙的静谧府邸，窗台上摆着来自南方的白瓷花盆。","上城区","baldur"],"bg-p6c-uc-durinbold":["府邸","墙面嵌满精细铁艺灯架的双层石宅，夜晚常常传出室内乐合奏声。","上城区","baldur"],"bg-p6c-uc-eltan":["府邸","纪念焰拳创立者家族的老宅邸，门厅陈列着几面退役的古旧旗帜。","上城区","baldur"],"bg-p6c-uc-wide-statue":["地标","宽阔广场中央最显眼的石雕，常有外地孩子和吟游诗人围在基座下仰望听故事。","上城区","baldur"],"bg-p6c-uc-wide-stall":["集市","白天摆满香料、丝绸、古董、花卉和精美小食的露天集市，暮鼓响起前必须清场。","上城区","baldur"],"bg-p6c-uc-wide-book":["商铺","出售族谱、史籍、旅行画册与礼仪指南的精致书铺，纸张带着淡淡雪松香。","上城区","baldur"],"bg-p6c-uc-salon":["食宿","品尝卡林杉红茶与精致糖渍果点的地方，是听取上城风闻与体面社交的好去处。","上城区","baldur"],"bg-p6c-uc-jeweler":["商铺","承接婚戒定制、徽章金印雕刻和高端宝石鉴定，柜台前配有专职守卫。","上城区","baldur"],"bg-p6c-uc-tailor":["商铺","专做贵族晚宴礼服、丝绒披风与家族纹章刺绣，手艺冠绝全城。","上城区","baldur"],"bg-p6c-uc-apothecary":["商铺","门面雅致，配制安神香露、养颜药膏以及价格不菲的高品质治疗药水。","上城区","baldur"],"bg-p6c-uc-watch-post":["军务","城卫军维持上城治安与执行宵禁的石塔，天黑后无通行牌的外来者会被礼貌劝出内门。","上城区","baldur"],"bg-p6c-uc-archive":["政务","保存全城地契、商行契约、遗嘱与贵族登记册的防火石屋，查阅须缴手续费。","上城区","baldur"],"bg-p6c-uc-court":["政务","审理重大产权纠纷与上城案件的庄严厅堂，旁听席对体面市民有限开放。","上城区","baldur"],"bg-p6c-uc-temple-oghma":["神殿","上城学者与书记官晨间默祷之处，门口放着免费借阅的城市地图册。","上城区","baldur"],"bg-p6c-uc-temple-helm":["神殿","守望者卫兵换班前后经常停步致敬的小礼拜堂，灯火通明。","上城区","baldur"],"bg-p6c-uc-temple-sune":["神殿","以彩绘玻璃窗和大理石喷泉闻名的华美小殿，婚礼与艺术沙龙多在此举办。","上城区","baldur"],"bg-p6c-uc-temple-ilmater":["神殿","神殿区闹中取静的小石堂，门口总留着给寒门信徒准备的清水和面包。","上城区","baldur"],"bg-p6c-uc-fountain":["广场","庄园区核心的小花园广场，午后常见侍女、家庭教师和遛狗的贵族老人。","上城区","baldur"],"bg-p6c-uc-garden-pub":["地标","背靠高墙、俯瞰西郊贸易之路的小庭院，傍晚夕阳景色极佳。","上城区","baldur"],"bg-p6c-uc-stables":["交通","代管贵族马匹与四轮软垫马车，备有熟识内城巷道的车夫可雇。","上城区","baldur"],"bg-p6c-uc-alley-silk":["街巷","连接宽阔广场与神殿区的整洁石街，两旁都是成衣、香露与瓷器铺子。","上城区","baldur"],"bg-p6c-uc-alley-banner":["街巷","贯通庄园区主要府邸的宽道，青石铺面每天由杂役清扫得一尘不染。","上城区","baldur"],"bg-p6c-uc-watch-citadel-y":["军务","城卫军清晨列队操练的平整石场，甲胄铿锵声能传出半条街。","上城区","baldur"],"bg-p6c-uc-inn-griffon":["食宿","低调考究的私人式旅社，适合不愿在三只老酒桶露面的豪商与法师。","上城区","baldur"],"bg-p6c-uc-courier":["商铺","承接内城加急书函与加密契据投递，保证当天送到收件人府门。","上城区","baldur"],"bg-p6c-uc-baths":["食宿","引温热清水并熏以熏衣草香的会员制浴馆，也可买昂贵的单次日票。","上城区","baldur"],"bg-p6c-uc-old-gate-n":["城门","面向宽阔广场东北角的小型石门，白天放行商贩手推车。","上城区","baldur"],"bg-p6c-uc-wall-tower-s":["军务","扼守海门与庄园区交界的高塔，海雾起时能看见下方灰港的桅杆尖。","上城区","baldur"],"bg-p6c-lc-basilisk-inn":["食宿","紧靠石化蜥蜴门的实在旅店，刚进城的冒险者常在此先睡一晚再找活干。","下城区","baldur"],"bg-p6c-lc-guild-smith":["行会","下城工匠与打铁铺的联合公所，想买大宗精良兵器或找铁匠定做装备常来此询问。","下城区","baldur"],"bg-p6c-lc-guild-thief":["街巷","看似普通的狭窄茶馆，街坊间流传着在这里留暗号能联系到「行会」中介的说法。","下城区","baldur"],"bg-p6c-lc-smithy-1":["商铺","堆边区口碑扎实的武器护甲铺，长剑、链甲衫和替盾牌加固包边都能当场搞定。","下城区","baldur"],"bg-p6c-lc-smithy-2":["工坊","替海员与车夫修锁具、车轮箍、鱼叉和随身短刀的实用小铁铺。","下城区","baldur"],"bg-p6c-lc-leather":["商铺","出售旅行皮甲、结实长靴、防水行囊和背带，老板喜欢跟顾客讨价还价。","下城区","baldur"],"bg-p6c-lc-alch-1":["商铺","紧邻巫术杂货店不远的老药店，日常治疗药水、解毒剂和驱虫油膏货源充足。","下城区","baldur"],"bg-p6c-lc-alch-2":["商铺","帮码头工和街坊治跌打扭伤、风寒咳嗽的实惠小药铺。","下城区","baldur"],"bg-p6c-lc-pawn":["商铺","柜台后堆满怀表、二手长靴、旧银烛台和铜镜，收售周转极快。","下城区","baldur"],"bg-p6c-lc-bookbind":["工坊","修补破损日志、订做账本、调制黑蓝墨水和出售密封火漆的窄屋。","下城区","baldur"],"bg-p6c-lc-bakery-l":["食宿","黎明时分整条堆边区都能闻到麦香，行商最爱成袋买这里的耐存硬麦饼。","下城区","baldur"],"bg-p6c-lc-butcher":["商铺","堆门附近最热闹的早市摊位，新鲜牛肉、腌猪肉与烟熏香肠价格公道。","下城区","baldur"],"bg-p6c-lc-tailor-l":["商铺","缝制耐穿帆布外套、毛呢旅袍与雨篷，也帮雇佣兵修补破洞。","下城区","baldur"],"bg-p6c-lc-stable-l":["交通","出入东大道商队更换骡马、修理车轮和寄养坐骑的大院子。","下城区","baldur"],"bg-p6c-lc-courier-l":["商铺","每天清早堆满新印的《博德之口》小报，卖报童的吆喝声盖过街口车轮声。","下城区","baldur"],"bg-p6c-lc-temple-gond":["神殿","陡坡区工匠常来祷告的小殿，门口摆着一台会按时滴答报时的铜水钟。","下城区","baldur"],"bg-p6c-lc-temple-tym":["神殿","街口石壁上凿出的神龛，押注或远行的商人都爱摸一把底座祈求好运。","下城区","baldur"],"bg-p6c-lc-barracks-ff":["军务","焰拳巡街队日常集结与换防的小营院，可在此报失、查通缉榜或雇佣持牌护卫。","下城区","baldur"],"bg-p6c-lc-barracks-st":["军务","拱卫巴尔德兰海塔与西南港口的练兵校场，高墙外便是奔流的冲萨河口。","下城区","baldur"],"bg-p6c-lc-bloom-park":["广场","下城区难得的一片安静绿地，种满忍冬藤与白蔷薇，居民午后爱来下棋聊天。","下城区","baldur"],"bg-p6c-lc-bloom-shop":["食宿","出售热蜂蜜卷饼与杏仁酥，是附近孩子和刚值完夜班的卫兵最爱的去处。","下城区","baldur"],"bg-p6c-lc-steeps-stair":["街巷","连接陡坡区高处与灰港水岸的百级石阶，挑夫肩挑货物一步一顿喘气而上。","下城区","baldur"],"bg-p6c-lc-eastway-plaza":["广场","商贩、马车和街头艺人的天然汇合处，问东郊路况或买实用装备非常方便。","下城区","baldur"],"bg-p6c-lc-brampton-inn":["食宿","靠悬崖门不远的平价小旅馆，虽略显潮湿但胜在清静安全。","下城区","baldur"],"bg-p6c-lc-brampton-coop":["工坊","替港口船只大量赶制水桶、腌肉桶与防水货箱，满院子都是新锯橡木的清香。","下城区","baldur"],"bg-p6c-lc-alley-shadow":["街巷","只在两头挂着一盏油灯的曲折石巷，白日无人注意，入夜却颇为幽深。","下城区","baldur"],"bg-p6c-lc-alley-heap":["街巷","满是车轮深辙的繁忙货街，连接堆门与北侧澡堂、烟花店。","下城区","baldur"],"bg-p6c-lc-warehouse-l":["仓储","紧靠岸边的大砖仓，存放来自南方海路的茶叶、肉桂与布匹。","下城区","baldur"],"bg-p6c-lc-storage-l":["仓储","有焰拳联保的干燥储物仓库，供冒险者和跑海商人按月租用带铁锁的隔间。","下城区","baldur"],"bg-p6c-lc-clinic-l":["神殿","港滨医院分设的简易包扎点，方便卸货受伤的码头工就近处理伤口。","下城区","baldur"],"bg-p6c-lc-moneylender":["商铺","与会计事务所相邻的小兑换柜，专门把外邦古币和碎银零钱换成通用金币。","下城区","baldur"],"bg-p6c-lc-theatre":["地标","每晚演些闹剧、海盗传说与英雄歌谣的露天木台，一张板凳只要几枚铜板。","下城区","baldur"],"bg-p6c-lc-school-l":["地标","工匠子女学算账识字的小院，有时也请退休抄书匠代人读信写信。","下城区","baldur"],"bg-p6c-lc-watch-l":["军务","驻守在内城墙中段的焰拳小岗，方便控制下城与宽阔广场间的阶梯人流。","下城区","baldur"],"bg-p6c-lc-tanner":["工坊","借崖风吹散异味的露天作坊，专制结实的牛皮水袋、马具和护腿。","下城区","baldur"],"bg-p6c-gh-pier-w":["码头","紧邻海塔东侧的坚固石码头，主要停靠运粮船和焰拳巡江快艇。","灰港","baldur"],"bg-p6c-gh-pier-c":["码头","灰港最繁忙的深水泊位，往来深水城、无冬城与安姆的商船多在此停靠装卸。","灰港","baldur"],"bg-p6c-gh-pier-e":["码头","木桩密集的长栈桥，常有小驳船和渔帆在此交易鲜鱼与干货。","灰港","baldur"],"bg-p6c-gh-pier-f":["码头","提供横渡冲萨河前往对岸的付费小船，白天半个时辰一班。","灰港","baldur"],"bg-p6c-gh-customs":["政务","核验进出口货单、征收泊位税和发布航道通告的厚石大楼。","灰港","baldur"],"bg-p6c-gh-harbormaster":["政务","想包船出海、核对船员名单或打听近期海难消息，先找港务长的书记官准没错。","灰港","baldur"],"bg-p6c-gh-lighthouse":["地标","位于巴尔德兰海塔东侧堤角的矮胖石塔，夜雾里为入港舵手标出暗礁边缘。","灰港","baldur"],"bg-p6c-gh-drydock":["工坊","架设着巨大绞盘与木撑架的修船坪，能替远洋帆船更换断裂的主桅。","灰港","baldur"],"bg-p6c-gh-chandler":["商铺","绳索、防水油布、六分仪、海图、鱼钩与防潮铁灯一应俱全。","灰港","baldur"],"bg-p6c-gh-fish":["集市","清晨潮气未散时最喧闹的露天市场，海鸥成群盘旋等着捡漏。","灰港","baldur"],"bg-p6c-gh-sail":["工坊","挂满巨幅帆布的敞棚工坊，海风穿堂而过，工人盘腿飞针走线。","灰港","baldur"],"bg-p6c-gh-spice-wh":["仓储","飘着丁香、豆蔻与胡椒味道的砖仓，门口常有守卫核对进出提货木牌。","灰港","baldur"],"bg-p6c-gh-quarantine":["政务","来自远海疫情港口的船只必须先在此停泊三日，由神殿医师登船核验。","灰港","baldur"],"bg-p6c-gh-tav-oar":["食宿","挤满赤膊搬运工和刚下船的水手，咸鱼炖汤配粗麦酒只要几个铜板。","灰港","baldur"],"bg-p6c-gh-inn-tide":["食宿","推窗就能听见拍岸水声，赶早班海船的商旅最爱在这里定一间小房。","灰港","baldur"],"bg-p6c-gh-smug-cove":["暗道","退潮时藏在石堤阴影里的陡梯，常有陌生小舟趁雾色悄悄靠岸。","灰港","baldur"],"bg-p6c-gh-street":["街巷","绕着半月形港湾铺展的宽石路，货车、板车和搬运工终日川流不息。","灰港","baldur"],"bg-p6c-oc-bg-yard":["交通","所有来不及在闭门前入城的北来商队都在此扎营，篝火与铃铛声整夜不停。","黑门区","baldur"],"bg-p6c-oc-bg-inn":["食宿","便宜喧闹的城外大旅店，门外马厩能同时栓下二十多匹拉货挽马。","黑门区","baldur"],"bg-p6c-oc-bg-horse":["集市","买卖驮骡、耕牛与骑乘矮马的尘土广场，马贩子拍着胸脯保证脚力。","黑门区","baldur"],"bg-p6c-oc-bg-smith":["工坊","专给北来商车打铁箍、换马掌，价钱实惠且随到随修。","黑门区","baldur"],"bg-p6c-oc-bg-shrine":["神殿","行人出发前祈求平安抵达无冬城或深水城的石砌小龛。","黑门区","baldur"],"bg-p6c-oc-nc-chapel1":["神殿","外城区少有的宽敞石砌大礼拜堂，几派善良神祇的信徒共享礼拜时段与救济厅。","北礼拜堂区","baldur"],"bg-p6c-oc-nc-inn":["食宿","环境朴实安全的城外旅店，多住着前来参礼的乡民和手艺人。","北礼拜堂区","baldur"],"bg-p6c-oc-nc-herb":["商铺","修女与草药师合开的平价小铺，卖止咳糖浆、薄荷膏和干净绷带。","北礼拜堂区","baldur"],"bg-p6c-oc-nc-square":["广场","每逢休沐日摆出鸡蛋、蜂蜜、粗布和木勺的邻里小集。","北礼拜堂区","baldur"],"bg-p6c-oc-lc-bazaar":["集市","挂满彩绸天幕的热闹巷市，香料、铜灯、地毯、宝石与甜茶一应俱全。","小卡林杉","baldur"],"bg-p6c-oc-lc-gate":["城门","外城中难得的独立泥砖围墙入口，守门小伙机灵且对外客既客气又警惕。","小卡林杉","baldur"],"bg-p6c-oc-lc-tea":["食宿","矮桌与软垫围成一圈，薄荷甜茶配蜂蜜坚果糕，也是听取南方海路消息的好地方。","小卡林杉","baldur"],"bg-p6c-oc-lc-smith":["工坊","锻打精美弯刀、镶银短剑、水烟壶与雕花黄铜油灯。","小卡林杉","baldur"],"bg-p6c-oc-lc-inn":["食宿","仿照南方商队驿馆筑成的回字形小楼，中庭有小喷泉和几株盆栽棕榈。","小卡林杉","baldur"],"bg-p6c-oc-se-quarry":["工坊","半人马与矮人混杂的石匠地盘，院里码满灰白条石、墓碑坯与磨盘。","石眼区","baldur"],"bg-p6c-oc-se-tav":["食宿","满桌都是沾着石粉的大汉，说话嗓门洪亮，一杯黑啤能喝半个晚上。","石眼区","baldur"],"bg-p6c-oc-se-stable":["交通","专租擅长爬陡坡的壮硕驮骡和石料平板车。","石眼区","baldur"],"bg-p6c-oc-wk-keep":["地标","白墙斑驳的老式小寨，居民多是守本分的城外农户与工匠，彼此熟识互助。","白堡","baldur"],"bg-p6c-oc-wk-mill":["工坊","立在山坡北麓的旧木风车，替周边村户研磨麦粉。","白堡","baldur"],"bg-p6c-oc-wk-inn":["食宿","简朴干净的邻里小馆，常卖刚出炉的土豆炖羊肉。","白堡","baldur"],"bg-p6c-oc-wk-road":["街巷","沿着陡峭山崖北麓伸向东翼猪蹄区与双歌区的漫长车路。","白堡","baldur"],"bg-p6c-oc-td-crypt":["地标","爬满青苔的旧墓与石砌陵寝错落分布，夜里起雾时格外寂静。","残垣区","baldur"],"bg-p6c-oc-td-digger":["商铺","卖松木棺材、灯笼蜡烛、香纸并承接挖掘新墓地的生计小棚。","残垣区","baldur"],"bg-p6c-oc-td-ruin":["暗道","半塌的石拱下留着一段幽深地窖梯，传闻偶尔有落魄流浪汉或盗墓贼藏身其中。","残垣区","baldur"],"bg-p6c-oc-rv-barge":["码头","沿着冲萨河岸搭起的简陋木跳板，停靠运送煤炭、芦苇与河鱼的小驳船。","河脉区","baldur"],"bg-p6c-oc-rv-hemp":["工坊","散发淡淡草根味的河畔池塘，专将粗麻搓成耐水缆绳供灰港购买。","河脉区","baldur"],"bg-p6c-oc-rv-inn":["食宿","河运脚夫便宜凑合一夜的木楼，炉灶上常热着咸鱼汤。","河脉区","baldur"],"bg-p6c-oc-sf-market":["集市","东翼居民采买廉价鲜肉、猪油与腌蹄的喧闹集市，地面终日湿漉漉。","猪蹄区","baldur"],"bg-p6c-oc-sf-tav":["食宿","大铁锅煎香肠与油炸薯块的香气飘出半条巷，是附近屠夫和脚夫的晚间天堂。","猪蹄区","baldur"],"bg-p6c-oc-sf-pen":["交通","收拢从南面乡野赶来的猪牛羊群，空气混杂着草料和牲畜味。","猪蹄区","baldur"],"bg-p6c-oc-sf-tanner":["工坊","把屠宰场剩下的兽皮与骨蹄加工成粗皮革与木工胶的小院。","猪蹄区","baldur"],"bg-p6c-oc-ts-shrine-1":["神殿","两位小众神祇信徒合建的简洁神龛，常能听到安静平和的晚祷吟唱。","双歌区","baldur"],"bg-p6c-oc-ts-inn":["食宿","比飞龙关安静许多的小旅馆，屋前有几株老苹果树。","双歌区","baldur"],"bg-p6c-oc-ts-tea":["商铺","卖肥皂、蜡烛、盐、线团与粗陶碗的街坊便利铺。","双歌区","baldur"],"bg-p6c-oc-ts-road":["街巷","连接猪蹄区、双歌区与飞龙关桥头的繁忙弯道，商队马车在此减速排队。","双歌区","baldur"],"bg-p6c-oc-dh-lookout":["地标","光秃陡峭的荒丘高点，站在此处可将整座博德之门、灰港风帆与冲萨河尽收眼底。","尘鹰丘","baldur"],"bg-p6c-wc-gate-n":["城门","通往飞龙关石桥的第一道拱门，行人、板车和牲口在此汇成嘈杂的长队。","飞龙关","baldur"],"bg-p6c-wc-market":["集市","挤满桥面两侧的狭窄木摊，卖烤串、热馅饼、草帽、二手护膝与小玩意。","飞龙关","baldur"],"bg-p6c-wc-inn-caress":["食宿","灯火暧昧精致、乐声轻扬的享乐与社交大宅，一楼吧台也对普通体面旅人开放。","飞龙关","baldur"],"bg-p6c-wc-smithy":["工坊","替过桥佣兵磨刀、修扣带、补锅和卖简易箭矢的小铺子。","飞龙关","baldur"],"bg-p6c-wc-alch":["商铺","出售防蚊草膏、治脚泡药水、普通止血药与醒酒薄荷露。","飞龙关","baldur"],"bg-p6c-wc-barracks":["军务","焰拳扼守冲萨河咽喉要道的厚石闸门，日常核验大宗货物与过境商队文书。","飞龙岩","baldur"],"bg-p6c-wc-pier":["码头","供焰拳运粮小船和急信快艇靠泊的窄石阶，非公务船只不得擅停。","飞龙岩","baldur"],"bg-p6c-rv-inn-1":["食宿","过桥往南第一家宽敞旅社，院子里能停四五辆篷车，晚饭炖菜分量十足。","利文顿","baldur"],"bg-p6c-rv-smithy":["工坊","打造镰刀、马掌、车轴铁件，也顺手修补旅人的长剑与胸甲扣环。","利文顿","baldur"],"bg-p6c-rv-mill":["工坊","木扇迎着河风缓缓转动，替南郊农庄磨出雪白小麦面粉。","利文顿","baldur"],"bg-p6c-rv-barn":["集市","周边农夫售卖鲜牛奶、土鸡蛋、南瓜、苹果酒和干草捆的露天谷仓。","利文顿","baldur"],"bg-p6c-rv-well":["地标","街坊打水和歇脚聊天的中心角落，石沿被几代人的麻绳磨出深深凹槽。","利文顿","baldur"],"bg-p6c-rv-stable":["交通","南来商队进城前休整换马的土院，也卖耐用草料和修补马鞍。","利文顿","baldur"],"bg-p6c-rv-post":["商铺","收寄南往烛堡、埃尔托瑞尔与卡林杉书信的小木棚，门口栓着几只机警信鸽。","利文顿","baldur"],"bg-p6c-rv-bakery":["食宿","卖苹果肉桂派与热麦包的温馨小屋，深受过桥小孩和车夫喜爱。","利文顿","baldur"],"bg-p6c-rv-beach":["地标","飞龙岩西南下方铺满卵石的小河滩，常有村人在此洗衣服或乘小舟撒网。","利文顿","baldur"],"bg-p6c-rv-shrine":["神殿","田埂边的朴素石祭坛，农人每逢播种和秋收都会献上一束金黄麦穗。","利文顿","baldur"],"bg-p6c-rv-road-s":["街巷","通往烛堡与阿姆方向的分岔土路，木质路牌清晰标着里程。","利文顿","baldur"],"bg-p6c-uc-grate-harbor":["暗道","石堤下方半掩在青苔里的铁栅排水口，是城内修缮工下渠疏通的常用入口。","下水道与暗渠","baldur"],"bg-p6c-uc-grate-basilisk":["暗道","街角厚重铁盖下的深砖竖井，下去便是纵横交错的博德之门旧蓄水拱道。","下水道与暗渠","baldur"],"bg-p6c-uc-grate-bloom":["暗道","靠近海塔外缘的石拱暗闸，雨季水流湍急，旱季里则可顺着干石台穿行。","下水道与暗渠","baldur"],"bg-p6c-uc-cistern":["暗道","砖石穹顶宽阔幽深的地下蓄水大厅，回声清亮，常被当地脚夫口耳相传当作抄近道的地标。","下水道与暗渠","baldur"],"bg-p6c-uc-grate-rivington":["暗道","冲萨河南岸芦苇丛边的旧石涵洞，雨水顺此排入河中，洞内阴凉潮湿。","下水道与暗渠","baldur"]};
Object.assign(bg4Places,p6cMeta);


'use strict';
const $=id=>document.getElementById(id),core=globalThis.BG3AtlasCore,name=p=>p.c||p.t,xy=p=>[-p.y,p.x],n=(tag,t,cls)=>{let e=document.createElement(tag);if(t!==undefined)e.textContent=t;if(cls)e.className=cls;return e;},nonce=document.documentElement.dataset.bg3AtlasNonce||decodeURIComponent(location.hash.slice(1)),post=(type,v={})=>parent.postMessage({bg3atlas:true,nonce,type,...v},'*'),norm=x=>String(x??'').normalize('NFKC').toLowerCase();
if(maps.length!==20||pts.length!==3148+(globalThis.BG3P9MapData?.points.filter(r=>r.parent==='chult-2130-911').length??0))throw Error('图册数据未通过完整性检查');
const map=L.map('map',{crs:L.CRS.Simple,minZoom:-6,maxZoom:3,zoomSnap:.25,preferCanvas:true,attributionControl:true}),markers=L.layerGroup().addTo(map),geo=L.layerGroup().addTo(map),lines=L.layerGroup().addTo(map);
let m,img,bounds,db=core.empty(),expected=JSON.stringify(db),actual=[],known=[],writable=false,showPins=false,onlyMine=false,adding=false,waiting=false,pendingImport=null,target=null,connected=false,scene='',sceneRegion='',nwDiscoveredIds=[],isFree=false,initialized=false;
const aliases=new Map();
for(const row of core.correspond){for(const [k,x,y] of row[3])aliases.set(k+'-'+x+'-'+y,[row[0],row[1],...row[2]]);}
function clean(p){return {k:p.k,id:p.id,x:p.x,y:p.y,t:name(p).slice(0,120)};}
function privateName(p){return /(?:\b(?:lair|secret|hidden|hideout|hideaway|den|crypt|tomb|dungeon)\b|密室|密道|密窟|秘密|隐蔽|巢穴|地穴|墓穴|藏身处|地牢)/iu.test(p.t+' '+(p.c||''));}
function eligible(p){if(p.user)return true;const nw=core.NW_RECORDS?.find(r=>r.id===p.id);if(nw)return !nw.secret||nwDiscoveredIds.includes(nw.id);return p.kind||$('research').checked||!privateName(p)||[p.t,p.c].includes(scene);}
function all(){return [...db.custom.filter(x=>Object.hasOwn(core.DIMS,x.k)).map(x=>({...x,user:true})),...pts,...p6cExtraPts];}
const p6cAliases={"baldur-274-255":"三只老酒桶 老酒桶旅店","baldur-264-338":"头盔与斗篷 盔与篷酒馆","baldur-486-265":"脸红的美人鱼 美人鱼酒馆","baldur-605-467":"低悬灯笼号","baldur-523-287":"挥霍鲟鱼酒馆","baldur-403-436":"水母圣殿 海女堂 安博里神殿"};function searchKey(p){return norm([p6cAliases[p.id]||'',(name(p).includes('北礼拜堂')||p.t==='Norchapel')?'诺洛兰 Norchapel':'',...(bg4Places[p.id]||[]),name(p),p.t,...(p.a??[]),...(aliases.get(p.id)??[])].join(' '));}
function status(s){$('status').textContent=s;}
function controls(){for(const k of ['add','undo','clear','imp','confirmImport'])$(k).disabled=!writable||waiting; $('fillDraft').disabled=!writable||!target;$('exp').disabled=false;}
function load(k){const next=maps.find(a=>a.k===k);if(!next)return;m=next;try{bgFilter();}catch{}$('sel').value=k;$('source').textContent=m.n+' · '+(m.artist??'来源页')+' · '+m.url;bounds=L.latLngBounds([[-m.h,0],[0,m.w]]);
 if(img)img.remove();img=L.imageOverlay(k==='p9-port'?'p9-port.svg':k==='faerun'?'maps/faerun-display.webp':'maps/'+k+'.jpg',bounds,{alt:m.n+' 中文底图',attribution:m.group?(m.artist+' · '+(m.group==='overview'?'导航示意':'原典地图')):k==='p9-port'?'本卡原创街区示意（非比例）':'AideDD Atlas · '+m.artist}).addTo(map);{const layerImage=img;let retry=0;layerImage.on('error',()=>{if(img!==layerImage)return;if(m.group){status('东方底图暂不可用，可继续搜索地名。');return;}if(retry===0){retry++;layerImage.setUrl('https://raw.githubusercontent.com/feiluoze/bg3-tabletop-mvu-assets/v1.9.0-cdn.3-assets/atlas/maps/'+(k==='faerun'?'faerun-display.webp':k+'.jpg'));}else if(k==='faerun'&&retry===1){retry++;layerImage.setUrl('https://raw.githubusercontent.com/feiluoze/bg3-tabletop-mvu-assets/v1.9.0-cdn.3-assets/atlas/maps/faerun.jpg');}else status('图层加载失败，请重试。');});}img.on('load',()=>{if(!waiting&&connected)status(writable?'图册已就绪':'图册已就绪（回顾模式）');});map.closePopup();map.fitBounds(bounds,{animate:false});draw();search();plan();}
function marker(p,type=markers){const color=p.user?'#51d8cc':p.kind==='current'?'#fff1a3':p.kind==='site'?'#7fe5cc':p.kind==='org'?'#a4bfe8':p.kind==='guard'?'#aab0e6':p.kind==='task'?'#ddad78':p.c?'#ffcd71':'#d17c46';const label=p.kind?p.label:name(p);
 return L.circleMarker(xy(p),{radius:p.kind?8:p.user?7:p.c?4:3,color:'#24201a',weight:1.5,fillColor:color,fillOpacity:.93}).addTo(type).bindTooltip(n('span',label)).on('click',()=>p.kind?openFact(p):openPoint(p));}
function draw(){if(!m)return;markers.clearLayers();geo.clearLayers();const b=map.getBounds(),z=map.getZoom();for(const p of all())if(p.k===m.k&&b.contains(xy(p))&&eligible(p)&&(p.user||showPins&&(aliases.has(p.id)||z>-2.7&&p.c||z>-1.6)))marker(p);for(const p of actual)if(p.k===m.k&&b.contains(xy(p))&&eligible(p))marker(p,geo);}
function pointBtn(box,label,fn,disabled=false){let b=n('button',label);b.type='button';b.disabled=disabled;b.onclick=fn;box.append(b);}
function openPoint(p){if(!eligible(p))return;const box=n('div');box.append(n('strong',name(p)));if(p.t&&p.c&&p.t!==p.c)box.append(n('small',p.t));const alt=[...(p.a??[]),...(aliases.get(p.id)??[])].filter(x=>x!==name(p)&&x!==p.t&&!core.correspond.some(row=>row[0]===x));if(alt.length)box.append(n('small','常用称呼：'+[...new Set(alt)].slice(0,2).join(' / ')));box.append(n('small',p.g==='城区示意'?'城区估算中心，不是门牌':p.user?'玩家自建标记 · 未确认抵达':'地图地名 · 不表示已探索'));
 pointBtn(box,'加入行程',()=>mutate(s=>{const a=s.plans[p.k]??(s.plans[p.k]=[]);if(a.length>=200)throw Error('本图最多登记200站');a.push(clean(p));}),!writable||waiting);
 const sub=maps.find(a=>a.k!==p.k&&(a.n===p.c||a.n===name(p)));if(sub)pointBtn(box,'进入详图',()=>load(sub.k));
 pointBtn(box,'规划旅程',()=>draftTo(name(p)));
 if(p.user)pointBtn(box,'删除标记',()=>mutate(s=>{s.custom=s.custom.filter(x=>x.id!==p.id);}),!writable||waiting);
 L.popup().setLatLng(xy(p)).setContent(box).openOn(map);}
function openFact(p){const box=n('div');box.append(n('strong',p.label),n('small',p.area+' · 地区示意；不是精确门牌或在途所在点。'));pointBtn(box,'查看地理地点',()=>{const x=pts.find(x=>x.k===p.k&&x.id===p.id);if(x)openPoint(x);});pointBtn(box,'规划前往地区',()=>draftTo(p.area));L.popup().setLatLng(xy(p)).setContent(box).openOn(map);}
function go(p){if(!eligible(p))return;if(m.k!==p.k)load(p.k);map.setView(xy(p),0,{animate:false});p.kind?openFact(p):openPoint(p);}
let bgCategory='',nwCategory='';
function bgFilter(){
 let box=$('bg-filter');
 if(!box){
  box=n('select');box.id='bg-filter';box.className='bg4-filter-select';box.setAttribute('aria-label','博德之门地点分类');
  for(const x of ['',...new Set(Object.entries(bg4Places).filter(([id,a])=>!id.startsWith('nw-p6c-')).map(([,a])=>a[0])),'我的地点']){const o=n('option',x||'博德之门 · 全部地点');o.value=x;box.append(o)}
  $('list').before(box);box.onchange=()=>{bgCategory=box.value;search()};
 }
 box.hidden=m.k!=='baldur';
 if(box.hidden){box.value='';bgCategory=''}
 let nwBox=$('nw-filter');
 if(!nwBox){
  nwBox=n('select');nwBox.id='nw-filter';nwBox.className='bg4-filter-select';nwBox.setAttribute('aria-label','无冬城地点分类');
  for(const x of ['',...["广场","集市","政务","军务","商铺","行会","地标","食宿","交通","神殿","城门","工坊","仓储","街巷","码头","暗道","府邸","桥梁"],'我的地点']){const o=n('option',x||'无冬城 · 全部地点');o.value=x;nwBox.append(o)}
  $('list').before(nwBox);nwBox.onchange=()=>{nwCategory=nwBox.value;search()};
 }
 nwBox.hidden=m.k!=='neverwinter';
 if(nwBox.hidden){nwBox.value='';nwCategory=''}
}

function search(){if(!m)return;bgFilter();const q=norm($('q').value.trim()),rows=all().filter(p=>!bgCategory||(p.k==='baldur'&&(bgCategory==='我的地点'?p.user:bg4Places[p.id]?.[0]===bgCategory))).filter(p=>!nwCategory||(p.k==='neverwinter'&&(nwCategory==='我的地点'?p.user:bg4Places[p.id]?.[0]===nwCategory))).filter(p=>(!onlyMine||p.user)&&eligible(p)&&(q?searchKey(p).includes(q):p.k===m.k));rows.sort((a,b)=>Number(!!b.user)-Number(!!a.user)||Number(!!b.c)-Number(!!a.c));$('count').textContent=(onlyMine?'个人标记 · ':'')+rows.length+' 处'+(rows.length>260?'（前260处；输入更多字符缩小范围）':'');$('list').replaceChildren();
 for(const p of rows.slice(0,260)){const b=n('button',name(p));b.type='button';b.dataset.placeId=p.id;b.dataset.layer=p.k;if(q)b.append(n('small',(maps.find(t=>t.k===p.k)?.n??p.k)+(p.t&&p.t!==name(p)?' / '+p.t:'')));b.onclick=()=>go(p);$('list').append(b);}
 $('facts').replaceChildren();const unique=new Set;for(const p of actual){if(!eligible(p))continue;const key=p.kind+'|'+p.label+'|'+p.area;if(unique.has(key))continue;unique.add(key);const preferred=actual.find(x=>x.label===p.label&&x.kind===p.kind&&x.k===m.k)??p;const b=n('button',p.label);b.dataset.factKind=p.kind;b.append(n('small',p.area));b.onclick=()=>go(preferred);$('facts').append(b);}if(!actual.length)$('facts').append(n('small','尚无有据可查的地图定位。'));}
function plan(){if(!m)return;const allPlan=db.plans[m.k]??[];const indices=allPlan.map((p,i)=>({p,i})).filter(x=>eligible(x.p)).map(x=>x.i);const a=indices.map(i=>allPlan[i]);lines.clearLayers();if(a.length>1&&a.length===allPlan.length)L.polyline(a.map(xy),{color:'#df9f68',weight:3,dashArray:'7 7'}).addTo(lines);for(let i=0;i<a.length;i++)L.circleMarker(xy(a[i]),{radius:5,fillColor:'#e9a76b',color:'#211a12',weight:1,fillOpacity:1}).addTo(lines).bindTooltip(n('span',(i+1)+' · '+a[i].t));
 $('route').replaceChildren();if(!a.length)$('route').append(n('small','选中地点后加入行程。'));for(let i=0;i<a.length;i++){let row=n('div',undefined,'route-row'),t=n('span',(i+1)+' · '+a[i].t),b=n('button','移除');b.type='button';b.disabled=!writable||waiting;b.onclick=()=>mutate(s=>s.plans[m.k].splice(indices[i],1));row.append(t,b);$('route').append(row);}}
function mutate(fn){if(!writable||waiting){status('正在保存或处于回顾状态。');return;}try{const s=JSON.parse(JSON.stringify(db));fn(s);if(!core.validateStore(s))throw Error('手札数据非法或超限。');waiting=true;controls();status('正在保存手札…');post('save',{expected,store:s});}catch(e){status(e.message);}}
function draftTo(dest){target=dest;$('draft').value='我计划前往'+dest+'。请先确认可行路线、交通、实际时间与限制；没有确认前不移动、不扣费或结算。';controls();status('行程草稿已备好。');}
function convertImport(v){if(core.validateStore(v))return v;if(!v||typeof v!=='object'||!Array.isArray(v.custom)||!v.plans||typeof v.plans!=='object')throw Error('不是受支持的旅人手札格式。');const out=core.empty();let dropped=0;const normal=(p,i,isCustom)=>{if(!p||!Object.hasOwn(core.DIMS,p.k)){dropped++;return null;}const id=typeof p.id==='string'&&/^[a-z0-9_.:-]+$/i.test(p.id)?p.id:'user-import-'+i;const row={k:p.k,id:isCustom&&!id.startsWith('user-')?'user-'+id:id,x:p.x,y:p.y,t:String(p.c??p.t??'').slice(0,120)};if(!core.point(row,isCustom)){dropped++;return null;}return row;};out.custom=v.custom.map((p,i)=>normal(p,i,true)).filter(Boolean);for(const [k,a]of Object.entries(v.plans)){if(!Object.hasOwn(core.DIMS,k)||!Array.isArray(a)){dropped+=Array.isArray(a)?a.length:1;continue;}out.plans[k]=a.map((p,i)=>normal(p,i,false)).filter(Boolean);}if(!core.validateStore(out))throw Error('导入无效或条目超出限制；原手札未改变。');return {out,dropped};}
for(const [label,filter] of [['费伦及旧地区',a=>!a.group],['东方诸境',a=>a.group&&a.group!=='haiguo-detail'],['海国详图',a=>a.group==='haiguo-detail']]){const group=document.createElement('optgroup');group.label=label;for(const a of maps.filter(filter))group.append(new Option(a.n,a.k));$('sel').append(group);}$('sel').onchange=e=>{onlyMine=false;$('mine').setAttribute('aria-pressed','false');$('q').value='';load(e.target.value);};$('q').oninput=search;$('research').onchange=()=>{map.closePopup();draw();search();};$('fit').onclick=()=>map.fitBounds(bounds,{animate:false});$('pins').onclick=()=>{showPins=!showPins;$('pins').setAttribute('aria-pressed',String(showPins));$('pins').textContent=showPins?'隐藏地标':'显示地标';draw();};$('mine').onclick=()=>{onlyMine=!onlyMine;$('mine').setAttribute('aria-pressed',String(onlyMine));search();};$('undo').onclick=()=>mutate(s=>s.plans[m.k]?.pop());$('clear').onclick=()=>mutate(s=>delete s.plans[m.k]);
$('add').onclick=()=>{if(!writable)return;const t=$('markName').value.trim();if(!t){status('请先填写标记名称。');return;}adding=!adding;$('add').textContent=adding?'取消选点':'在图上标记';$('markHint').textContent=adding?'点击当前地图上的位置。':'按下后点选图面。';};
map.on('click',e=>{if(!adding||!bounds.contains(e.latlng))return;const t=$('markName').value.trim();adding=false;$('add').textContent='在图上标记';$('markHint').textContent='按下后点选图面。';if(!t)return;mutate(s=>s.custom.push({k:m.k,t,id:'user-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),x:Math.round(e.latlng.lng*10)/10,y:Math.round(-e.latlng.lat*10)/10}));});
map.on('moveend',draw);$('exp').onclick=()=>{const a=n('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));a.download='剑湾手札-费伦图志.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('imp').onclick=()=>$('file').click();$('file').onchange=async e=>{try{const file=e.target.files?.[0];if(!file)return;if(file.size>2*1024*1024)throw Error('手札文件超过2MB');let v=convertImport(JSON.parse(await file.text())),d=v.dropped??0;pendingImport=v.out??v;$('importText').textContent='准备替换当前手札：'+pendingImport.custom.length+'个标记，'+Object.values(pendingImport.plans).reduce((n,a)=>n+a.length,0)+'站。'+(d?'已排除'+d+'条不匹配九图的旧记录。':'')+' 不会写角色位置、产权或时间。';$('importPreview').hidden=false;}catch(e){status(e.message);}finally{e.target.value='';}};
$('cancelImport').onclick=()=>{pendingImport=null;$('importPreview').hidden=true;};$('confirmImport').onclick=()=>{if(pendingImport){const x=pendingImport;mutate(s=>Object.assign(s,x));pendingImport=null;$('importPreview').hidden=true;}};
$('fillDraft').onclick=()=>{if(target)post('draft',{destination:target,text:draft.value.slice(0,2000)});};
window.addEventListener('message',e=>{const d=e.data;if(e.source!==parent||!d||d.bg3atlas!==true||d.nonce!==nonce)return;if(d.type==='state'){window.__bg3LegionAtlas=(d.legion&&typeof d.legion==='object')?d.legion:{orders:Array.isArray(d.legion)?d.legion:[],garrisons:[]};window.__bg3FactionPerms=Array.isArray(d.permissions)?d.permissions:[];if(!core.validateStore(d.store)){status('宿主手札无法验证。');return;}connected=true;db=d.store;expected=d.expected;actual=Array.isArray(d.markers)?d.markers:[];known=d.known??[];writable=!!d.writable;scene=d.scene??'';sceneRegion=d.sceneRegion??'';nwDiscoveredIds=Array.isArray(d.nwDiscovered)?d.nwDiscovered:[];isFree=!!d.free;waiting=false;if(!initialized){initialized=true;const nwHere=core.nwCityContext(sceneRegion)||core.nwCityContext(scene);const current=actual.find(x=>x.kind==='current'&&x.k==='neverwinter')??actual.find(x=>x.kind==='current'&&x.k==='waterdeep')??actual.find(x=>x.kind==='current'&&x.k==='sword-coast')??actual.find(x=>x.kind==='current');load(nwHere?'neverwinter':current?.k??(isFree?'waterdeep':'sword-coast'));if(current&&current.k===m.k)map.setView(xy(current),-1,{animate:false});}else{draw();search();plan();}controls();}else if(d.type==='ok'||d.type==='error'){waiting=false;status(d.message??'');controls();}else if(d.type==='draft'){$('draft').value=d.text??$('draft').value;status(d.message);}});
controls();post('ready');setTimeout(()=>{if(!connected){status('离线浏览模式');load('sword-coast');}},1200);

/* === WD3 Waterdeep Atlas Experience Layer (preserves 3093-point base integrity, zero auto-move/auto-spend) === */
;(function(){
  const WD = globalThis.BG3WaterdeepCore;
  if (!WD || !document.getElementById('list')) return;
  let wdCat = 'all', wdWardFilter = '';

  // Enrich aliases map with ALL 45 Waterdeep key places (including hidden legacy aliases for search!)
  for (const p45 of WD.PLACES_45) {
    if (p45.mapId) {
      const prev = aliases.get(p45.mapId) || [];
      aliases.set(p45.mapId, [...new Set([...prev, p45.name, p45.mapName, p45.en, ...(p45.aliases || []), ...(p45.hiddenAliases || [])].filter(Boolean))]);
    }
  }
  for (const w of WD.WARDS) {
    if (w.mapId) {
      const prev = aliases.get(w.mapId) || [];
      aliases.set(w.mapId, [...new Set([...prev, w.name, w.displayName, w.en, ...(w.aliases || [])].filter(Boolean))]);
    }
  }

  // Build Waterdeep Quick-Ward Bar + Category Filter inside aside (visible when viewing waterdeep layer)
  const wdTools = n('section', undefined, 'wd-atlas-tools');
  wdTools.id = 'wd-atlas-tools';
  wdTools.append(n('h2', '深水城速览与筛选'));
  const catRow = n('div', undefined, 'wd-chip-row');
  for (const [k, lbl] of [['all', '全部地点'], ['key45', '重点地标'], ['mine', '资产与自建'], ['npc', '熟人去处']]) {
    const b = n('button', lbl, 'wd-chip' + (k === 'all' ? ' is-active' : ''));
    b.type = 'button';
    b.dataset.wdCat = k;
    b.onclick = () => {
      wdCat = k;
      catRow.querySelectorAll('button').forEach(x => x.classList.toggle('is-active', x.dataset.wdCat === k));
      search();
    };
    catRow.append(b);
  }
  wdTools.append(catRow);

  const wardRow = n('div', undefined, 'wd-ward-grid');
  for (const w of WD.WARDS.filter(x => x.id !== 'wd_undercity')) {
    const b = n('button', w.name.replace('（海区）', ''), 'wd-ward-btn');
    b.type = 'button';
    b.title = w.displayName + '：' + w.summary;
    b.dataset.wdWard = w.id;
    b.onclick = () => {
      wdWardFilter = wdWardFilter === w.id ? '' : w.id;
      wardRow.querySelectorAll('button').forEach(x => x.classList.toggle('is-active', x.dataset.wdWard === wdWardFilter));
      if (m?.k !== 'waterdeep') load('waterdeep');
      map.setView([-w.y, w.x], -0.75, { animate: false });
      status(w.displayName + ' · ' + w.summary);
      search();
    };
    wardRow.append(b);
  }
  wdTools.append(wardRow);
  const railAnchor = document.getElementById('wd41-ward-host') || document.querySelector('aside.wd4-atlas-rail .check') || $('q')?.closest('label');
  if (railAnchor) railAnchor.before(wdTools);

  // Enhance popup with 45-place rich info, services, acquaintances, disambiguation & lightweight "前往 / 询问" drafts
  const baseOpenPoint = openPoint;
  openPoint = function(p) {
    if (!eligible(p)) return;
    if (p.k !== 'waterdeep') return baseOpenPoint(p);
    const p45 = WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode));
    const wardObj = p45 ? WD.WARDS.find(w => w.id === p45.ward) : WD.WARDS.find(w => w.mapId === p.id);
    const box = n('div', undefined, 'wd-popup');
    const titleText = p45 ? p45.name : WD.formatDisambiguatedLabel(p);
    box.append(n('strong', titleText));
    if (p.t && p.t !== titleText) box.append(n('small', p.t + (wardObj ? ' · ' + wardObj.displayName : '')));
    else if (wardObj) box.append(n('small', wardObj.displayName));

    // Show public aliases (strictly hiding mistranslated hiddenAliases!)
    const hiddenSet = new Set(p45?.hiddenAliases || []);
    const pubAlt = [...(p45?.aliases || []), ...(p.a || [])].filter(x => x && x !== titleText && x !== p.t && !hiddenSet.has(x));
    if (pubAlt.length) box.append(n('small', '常见称呼：' + [...new Set(pubAlt)].slice(0, 5).join(' / ')));

    // Duplicate coordinate / duplicate Chinese street disambiguation note
    if (WD.DISAMBIGUATION.sharedCoords[p.id]) {
      box.append(n('small', '同点双记录：' + WD.DISAMBIGUATION.sharedCoords[p.id].join('；')));
    }
    if (p45) {
      box.append(n('p', p45.desc, 'wd-pop-desc'));
      if (p45.services?.length) box.append(n('small', '已知服务：' + p45.services.join('、')));
      if (p45.npcs?.length) box.append(n('small', '常见熟人：' + p45.npcs.join('、')));
      if (p45.requiresBoat) box.append(n('small', '提示：隔水相望，须预约渡船或合法飞行，不可步行跨越。'));
    } else if (wardObj) {
      box.append(n('p', wardObj.summary, 'wd-pop-desc'));
    } else {
      box.append(n('small', p.user ? '你在旅途中记下的私人地点。' : '深水城图志地标 · 未经探索不自动透露内部秘密'));
    }

    const actions = n('div', undefined, 'wd-pop-actions');
    pointBtn(actions, '前往此处', () => {
      target = titleText;
      $('draft').value = '我打算前往' + titleText + '。请按当前所在位置与合理方式安排路程，未确认前不扣费或推进远途。';
      controls();
      status('已备好前往「' + titleText + '」的聊天草稿。');
    });
    pointBtn(actions, '打听询问', () => {
      target = titleText;
      $('draft').value = '我想向附近的人打听一下关于' + titleText + '的情况和怎么去（先打听，不立刻移动或花钱）。';
      controls();
      status('已生成打听「' + titleText + '」的草稿。');
    });
    pointBtn(actions, '加入行程', () => mutate(s => {
      const a = s.plans[p.k] ?? (s.plans[p.k] = []);
      if (a.length >= 200) throw Error('本图最多登记200站');
      a.push({ k: 'waterdeep', id: p.id || ('wd-' + (p45?.code || 'pt')), x: p.x, y: p.y, t: titleText.slice(0, 120) });
    }), !writable || waiting);
    if (p.user) pointBtn(actions, '删除标记', () => mutate(s => { s.custom = s.custom.filter(x => x.id !== p.id); }), !writable || waiting);
    box.append(actions);
    L.popup({ maxWidth: innerWidth <= 700 ? 255 : 300, autoPanPadding: [12, 16] }).setLatLng(xy(p)).setContent(box).openOn(map);
  };

  // Enhance search to support text-only Waterdeep key places (like 死者之城 / 青藤茶廊 / 守园人小屋) & category chips!
  const baseSearch = search;
  search = function() {
    if (!m || m.k !== 'waterdeep') {
      wdTools.hidden = true;
      return baseSearch();
    }
    wdTools.hidden = false;
    const q = norm($('q').value.trim());
    // Text-only / non-point 45 key locations (excluding hidden WD44 unless discovered/research checked)
    const textOnly45 = WD.PLACES_45.filter(x => !x.mapId && (!x.hidden || $('research').checked)).map(x => ({
      k: 'waterdeep', id: 'wd-text-' + x.code, wdCode: x.code, x: x.x, y: x.y, t: x.en, c: x.name,
      a: [...(x.aliases || []), ...(x.hiddenAliases || [])], g: x.ward === 'wd_city_of_dead' ? '城区示意' : '重点场所'
    }));
    let pool = [...db.custom.map(x => ({ ...x, user: true })), ...textOnly45, ...pts.filter(p => p.k === 'waterdeep')];
    pool = pool.filter(p => eligible(p));
    if (onlyMine || wdCat === 'mine') pool = pool.filter(p => p.user || actual.some(a => a.k === 'waterdeep' && Math.hypot(a.x - p.x, a.y - p.y) < 120));
    else if (wdCat === 'key45') pool = pool.filter(p => p.wdCode || WD.PLACES_45.some(x => x.mapId === p.id));
    else if (wdCat === 'npc') pool = pool.filter(p => {
      const m45 = WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode));
      return !!(m45 && m45.npcs && m45.npcs.length);
    });
    if (wdWardFilter) {
      const wObj = WD.WARDS.find(x => x.id === wdWardFilter);
      if (wObj) pool = pool.filter(p => {
        const m45 = WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode));
        if (m45) return m45.ward === wdWardFilter;
        return Math.hypot(p.x - wObj.x, p.y - wObj.y) <= 950;
      });
    }
    if (q) {
      pool = pool.filter(p => {
        const m45 = WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode));
        const extraStr = m45 ? [m45.name, m45.mapName, m45.en, ...(m45.aliases || []), ...(m45.hiddenAliases || []), ...(m45.npcs || []), ...(m45.services || [])].join(' ') : '';
        return norm(searchKey(p) + ' ' + extraStr).includes(q);
      });
    }
    pool.sort((a, b) => Number(!!b.user) - Number(!!a.user) || Number(!!b.wdCode || WD.PLACES_45.some(x => x.mapId === b.id)) - Number(!!a.wdCode || WD.PLACES_45.some(x => x.mapId === a.id)));
    $('count').textContent = '深水城 · ' + pool.length + ' 处' + (pool.length > 120 ? '（显示前260处；输入关键词或选城区缩小范围）' : '');
    $('list').replaceChildren();
    for (const p of pool.slice(0, 120)) {
      const m45 = WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode));
      const lbl = m45 ? m45.name : WD.formatDisambiguatedLabel(p);
      const b = n('button', lbl);
      b.type = 'button';
      b.dataset.placeId = p.id;
      b.dataset.layer = 'waterdeep';
      if (m45) b.append(n('small', (WD.WARDS.find(w => w.id === m45.ward)?.name || '') + ' · ' + m45.desc.slice(0, 28)));
      else if (p.t && p.t !== lbl) b.append(n('small', p.t));
      b.onclick = () => { map.setView(xy(p), 0, { animate: false }); openPoint(p); };
      $('list').append(b);
    }
    // Preserve actual facts list
    $('facts').replaceChildren();
    const unique = new Set();
    for (const p of actual) {
      const key = p.kind + '|' + p.label + '|' + p.area;
      if (unique.has(key)) continue;
      unique.add(key);
      const preferred = actual.find(x => x.label === p.label && x.kind === p.kind && x.k === m.k) ?? p;
      const b = n('button', p.label);
      b.dataset.factKind = p.kind;
      b.append(n('small', p.area));
      b.onclick = () => go(preferred);
      $('facts').append(b);
    }
    if (!actual.length) $('facts').append(n('small', '尚无有据可查的地图定位。'));
  };
  // Rebind input/filter handlers to enhanced Waterdeep search so alias & text-only 45-place search works live!
  $('q').oninput = search;
  $('research').onchange = () => { map.closePopup(); draw(); search(); };
  $('mine').onclick = () => { onlyMine = !onlyMine; $('mine').setAttribute('aria-pressed', String(onlyMine)); search(); };
  const baseLoadWd = load;
  load = function(k) { baseLoadWd(k); search(); };
  if (m?.k === 'waterdeep') search();
})();

/* === WD4 Atlas Interactive Experience Layer === */
;(function(){
  const D4 = globalThis.BG3DesignWD4;
  const WD = globalThis.BG3WaterdeepCore;
  if (!D4 || !document.getElementById('wd4-place-drawer')) return;
  const drawer = $('wd4-place-drawer');
  let favs = new Set();
  try { favs = new Set(JSON.parse(localStorage.getItem('bg3_wd4_atlas_favs') || '[]')); } catch {}
  const saveFavs = () => { try { localStorage.setItem('bg3_wd4_atlas_favs', JSON.stringify([...favs])); } catch {} };

  // Desktop collapsible rail toggle
  const railBtn = $('wd4-rail-toggle');
  if (railBtn) {
    railBtn.onclick = () => {
      const collapsed = document.body.classList.toggle('wd4-rail-collapsed');
      railBtn.setAttribute('aria-pressed', String(!collapsed));
      setTimeout(() => map.invalidateSize({ pan: false }), 200);
    };
  }
  // Mobile 3-state bottom sheet controls
  const setSheet = mode => {
    document.body.classList.remove('wd4-sheet-collapsed', 'wd4-sheet-full');
    if (mode === 'min') document.body.classList.add('wd4-sheet-collapsed');
    else if (mode === 'full') document.body.classList.add('wd4-sheet-full');
    setTimeout(() => map.invalidateSize({ pan: false }), 200);
  };
  if ($('wd4-sheet-min')) $('wd4-sheet-min').onclick = () => setSheet('min');
  if ($('wd4-sheet-half')) $('wd4-sheet-half').onclick = () => setSheet('half');
  if ($('wd4-sheet-full')) $('wd4-sheet-full').onclick = () => setSheet('full');

  // Move WD tools cleanly into left rail top
  const wdTools = $('wd-atlas-tools');
  const rail = document.querySelector('aside.wd4-atlas-rail');
  const chk = document.querySelector('aside.wd4-atlas-rail .check');
  if (wdTools && chk && chk.parentNode && !document.getElementById('wd41-ward-host')) chk.parentNode.insertBefore(wdTools, chk);

  // Add SVG Pin Marker Renderer for Waterdeep key points & owned/custom places
  const origMarker = marker;
  marker = function(p, type = markers) {
    const p45 = p.k === 'waterdeep' && WD ? WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode)) : null;
    if (p.user || p.kind === 'site' || p.kind === 'current' || p45) {
      const iconKey = D4.classifyPlaceIcon(p45 || p);
      const cls = p.kind === 'site' || p.kind === 'current' ? 'wd4-svg-pin pin-home' : p.user ? 'wd4-svg-pin pin-custom' : 'wd4-svg-pin';
      const label = p.kind ? p.label : (p45 ? p45.name : (WD ? WD.formatDisambiguatedLabel(p) : name(p)));
      const icon = L.divIcon({
        className: 'wd4-pin-wrap',
        html: '<span class="' + cls + '">' + (D4.ICONS[iconKey] || D4.ICONS.pinQuest) + '</span>',
        iconSize: [26, 26],
        iconAnchor: [13, 13]
      });
      return L.marker(xy(p), { icon, title: label }).addTo(type).bindTooltip(n('span', label)).on('click', () => p.kind ? openFact(p) : openPoint(p));
    }
    return origMarker(p, type);
  };

  // Replace crowded map popup with sleek On-Demand Right Detail Drawer (Desktop) / Bottom Sheet (Mobile)!
  function closeDrawer() {
    drawer.hidden = true;
    drawer.replaceChildren();
  }
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && !drawer.hidden) closeDrawer(); });

  openPoint = function(p) {
    if (!eligible(p)) return;
    const p45 = p.k === 'waterdeep' && WD ? WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode)) : null;
    const wardObj = p45 && WD ? WD.WARDS.find(w => w.id === p45.ward) : (WD ? WD.WARDS.find(w => w.mapId === p.id) : null);
    const titleText = p45 ? p45.name : (WD ? WD.formatDisambiguatedLabel(p) : name(p));
    const pid = p.id || ('wd-' + (p45?.code || titleText));
    const isHere = Boolean(scene && (scene.includes(titleText) || (p.t && scene.includes(p.t))));

    drawer.replaceChildren();
    const head = n('div', undefined, 'wd4-drawer-head');
    const titleBox = n('div');
    titleBox.append(n('h3', titleText, 'wd4-drawer-title'));
    const subParts = [];
    if (p.t && p.t !== titleText) subParts.push(p.t);
    if (wardObj) subParts.push(wardObj.displayName);
    if (subParts.length) titleBox.append(n('div', subParts.join(' · '), 'wd4-drawer-sub'));
    const closeBtn = n('button', '✕', 'wd4-drawer-close');
    closeBtn.type = 'button';
    closeBtn.title = '关闭详情';
    closeBtn.onclick = closeDrawer;
    head.append(titleBox, closeBtn);
    drawer.append(head);
const scArt5={"A02":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/A02-faerun-free-adventure.webp","A01":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/A01-bg3-campaign.webp","A03":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/A03-adventurer-camp.webp","A04":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/A04-harborside-warehouse.webp","A05":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/A05-corner-apothecary.webp","A06":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/A06-guild-workshop.webp","A07":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/A07-north-ward-townhouse.webp","A08":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/A08-daggerford-riverside-inn.webp","A09":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/A09-amphail-horse-ranch.webp","A10":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/A10-trollskull-manor.webp","A11":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/A11-noble-estate.webp","A12":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/A12-wizard-tower.webp","B01":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B01-waterdeep-panorama.webp","B02":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B02-waterdeep-castle-ward.webp","B03":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B03-waterdeep-sea-ward.webp","B04":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B04-waterdeep-north-ward.webp","B05":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B05-waterdeep-trades-ward.webp","B06":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B06-waterdeep-dock-ward.webp","B07":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B07-waterdeep-south-ward.webp","B08":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B08-waterdeep-field-ward.webp","B09":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B09-waterdeep-city-of-the-dead.webp","B10":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B10-yawning-portal.webp","B11":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B11-trollskull-alley.webp","B12":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B12-blackstaff-tower.webp","B13":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B13-castle-waterdeep.webp","B14":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B14-waterdeep-market.webp","B15":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B15-waterdeep-sewers.webp","B16":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/B16-undermountain-entrance.webp","C01":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/C01-adventurers-guild.webp","C02":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/C02-merchant-guildhall.webp","C03":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/C03-knightly-order-hall.webp","C04":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/C04-secret-society-hideout.webp","C05":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/C05-temple-congregation-hall.webp","C06":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/C06-lord-council-chamber.webp","C07":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/C07-barracks-training-yard.webp","C08":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/C08-castle-armory.webp","C09":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/C09-noble-reception-room.webp","C10":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/C10-overland-trade-caravan.webp","C11":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/C11-maritime-trade-fleet.webp","C12":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/C12-correspondence-journal.webp","D01":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/D01-sword-coast-road.webp","D02":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/D02-faerun-forest.webp","D03":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/D03-mountain-pass.webp","D04":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/D04-river-valley-village.webp","D05":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/D05-northern-glaciers.webp","D06":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/D06-underdark.webp","D07":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/D07-desert-ruins.webp","D08":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/D08-tropical-jungle.webp","D09":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/D09-ocean-voyage.webp","D10":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/D10-ancient-ruins.webp","D11":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/D11-cave-dungeon.webp","D12":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.9.0-cdn.3-assets/art/scenes/D12-faerun-town-street.webp"},scPick5=(function scenePicker(s, wd = false) {
  const matches = [
    [/哈欠门|打呵欠.*门|Yawning Portal/i, 'B10'],
    [/巨魔颅骨庄园|巨魔颅庄园|巨魔颅骨酒馆|Trollskull Manor/i, 'A10'],
    [/巨魔颅.*巷|Trollskull Alley/i, 'B11'],
    [/黑杖塔|黑棒塔/, 'B12'],
    [/深水堡|深水城堡/, 'B13'],
    [/大市场|集市广场/, 'B14'],
    [/下水道/, 'B15'],
    [/地脉迷城|山下迷宫|地下城入口|Undermountain/i, 'B16'],
    [/旧货栈|港口货栈/, 'A04'],
    [/药房|药铺/, 'A05'],
    [/工匠铺|铁匠铺/, 'A06'],
    [/联排宅|联排住宅/, 'A07'],
    [/驿栈|驿站/, 'A08'],
    [/马庄|马场/, 'A09'],
    [/庄园/, 'A11'],
    [/法师塔|巫师塔/, 'A12'],
    [/冒险者?公会|冒险团/, 'C01'],
    [/商会/, 'C02'],
    [/骑士团/, 'C03'],
    [/秘密组织|地下组织|盗贼公会/, 'C04'],
    [/神殿|教团/, 'C05'],
    [/议事厅|领主大厅/, 'C06'],
    [/军营|训练场/, 'C07'],
    [/军械库|武库/, 'C08'],
    [/会客厅/, 'C09'],
    [/商队|商路/, 'C10'],
    [/船队|商船/, 'C11'],
    [/营地|宿营/, 'A03'],
    [/螺壳舰|鹦鹉螺舰/, 'A01'],
    [/幽暗地域/, 'D06'],
    [/冰川|雪原|冰风谷/, 'D05'],
    [/荒漠|沙漠/, 'D07'],
    [/丛林|楚尔特/, 'D08'],
    [/航行|海上|甲板|海域/, 'D09'],
    [/遗迹|废墟/, 'D10'],
    [/洞穴|地牢|洞窟/, 'D11'],
    [/海岸|沿海|海崖/, 'D01'],
    [/森林|树林|林地/, 'D02'],
    [/山脉|山道|隘口|山地/, 'D03'],
    [/河谷|村庄|乡村|农场/, 'D04']
  ];
  for (const [re, id] of matches) if (re.test(s)) return id;
  if (wd || s.includes('深水城')) {
    for (const [i, re] of [/城堡区/, /海港区|海区|海滨区/, /北区/, /贸易区|商业区/, /码头区/, /南区/, /野地区|野外区|田野区/, /死者之城|亡者之城/].entries()) {
      if (re.test(s)) return 'B0' + (i + 2);
    }
    return 'B01';
  }
  if (/街道|城镇|市集|小镇/.test(s)) return 'D12';
});
const landscape=scArt5[scPick5(titleText+' '+(wardObj?.displayName||''),!!wardObj||!!p45||p.k==='waterdeep')];if(landscape){const pic=n('img');pic.alt=titleText;pic.style.cssText='display:block;width:100%;height:clamp(72px,13vh,140px);object-fit:cover;border-radius:6px;margin:6px 0';pic.onerror=()=>pic.remove();pic.src=landscape;drawer.append(pic)}

    const badges = n('div', undefined, 'wd4-drawer-badge-row');
    if (wardObj) badges.append(n('span', wardObj.name, 'wd4-badge'));
    if (p45?.requiresBoat) badges.append(n('span', '需乘渡船或飞行', 'wd4-badge'));
    if (isHere) badges.append(n('span', '你当前在此', 'wd4-badge'));
    if (p.user) badges.append(n('span', '个人标记', 'wd4-badge'));
    if (badges.childNodes.length) drawer.append(badges);

    if (p45) {
      drawer.append(n('p', p45.desc, 'wd4-drawer-desc'));
      if (p45.services?.length) {
        const sRow = n('div', undefined, 'wd4-drawer-meta');
        sRow.innerHTML = '<strong>可办事项：</strong>' + p45.services.join(' · ');
        drawer.append(sRow);
      }
      if (p45.npcs?.length) {
        const nRow = n('div', undefined, 'wd4-drawer-meta');
        nRow.innerHTML = '<strong>常见熟人：</strong>' + p45.npcs.join('、');
        drawer.append(nRow);
      }
    } else if (wardObj) {
      drawer.append(n('p', wardObj.summary, 'wd4-drawer-desc'));
    } else {
      drawer.append(n('p', p.user ? '你在旅途中记下的私人地点。' : '费伦图册收录的地标，可前往实地探访或向附近居民打听。', 'wd4-drawer-desc'));
    }

    const hiddenSet = new Set(p45?.hiddenAliases || []);
    const pubAlt = [...(p45?.aliases || []), ...(p.a || [])].filter(x => x && x !== titleText && x !== p.t && !hiddenSet.has(x));
    if (pubAlt.length) {
      const aRow = n('div', undefined, 'wd4-drawer-meta');
      aRow.innerHTML = '<strong>常用称呼：</strong>' + [...new Set(pubAlt)].slice(0, 4).join(' / ');
      drawer.append(aRow);
    }
    if (WD?.DISAMBIGUATION?.sharedCoords?.[p.id]) {
      const cRow = n('div', undefined, 'wd4-drawer-meta');
      cRow.innerHTML = '<strong>同址提示：</strong>' + WD.DISAMBIGUATION.sharedCoords[p.id].join('；');
      drawer.append(cRow);
    }

    const actions = n('div', undefined, 'wd4-drawer-actions');
    const primaryBtn = n('button', isHere ? '就地互动' : '前往此处', 'is-primary');
    primaryBtn.type = 'button';
    primaryBtn.onclick = () => {
      target = titleText;
      $('draft').value = isHere
        ? '我在' + titleText + '环顾四周，看看眼下有什么可以打理或交谈的。'
        : '我打算前往' + titleText + '。请结合当前位置与合理方式安排行程。';
      controls();
      status(isHere ? '已为你备好「' + titleText + '」互动话语。' : '已为你备好前往「' + titleText + '」的行程草稿。');
    };
    const askBtn = n('button', '打听见闻');
    askBtn.type = 'button';
    askBtn.onclick = () => {
      target = titleText;
      $('draft').value = '我想向附近的人打听一下关于' + titleText + '的消息与路线。';
      controls();
      status('已备好打听「' + titleText + '」的话语。');
    };
    const favBtn = n('button', favs.has(pid) ? '已收藏' : '收藏');
    favBtn.type = 'button';
    favBtn.onclick = () => {
      if (favs.has(pid)) favs.delete(pid); else favs.add(pid);
      saveFavs();
      favBtn.textContent = favs.has(pid) ? '已收藏' : '收藏';
      status(favs.has(pid) ? '已收藏「' + titleText + '」。' : '已取消收藏「' + titleText + '」。');
    };
    const routeBtn = n('button', '加入行程');
    routeBtn.type = 'button';
    routeBtn.disabled = !writable || waiting;
    routeBtn.onclick = () => mutate(s => {
      const a = s.plans[p.k] ?? (s.plans[p.k] = []);
      if (a.length >= 200) throw Error('单张地图最多规划 200 站');
      a.push({ k: p.k, id: pid, x: p.x, y: p.y, t: titleText.slice(0, 120) });
    });
    const dispatchHereBtn = n('button', '派人到此');
    dispatchHereBtn.type = 'button';
    dispatchHereBtn.dataset.atlasAction = 'legion-dispatch';
    dispatchHereBtn.title = '派出部队或守卫前往此地，不移动主角位置';
    dispatchHereBtn.onclick = () => {
      parent.postMessage({ bg3atlas: true, nonce, type: 'legion-dispatch', target: titleText, mapKey: p.k, nodeId: pid }, '*');
      status('已打开「' + titleText + '」派兵界面（主角仍在原地）。');
    };
    actions.append(primaryBtn, dispatchHereBtn, askBtn, favBtn, routeBtn);
    const lgData = window.__bg3LegionAtlas || { orders: [], garrisons: [] };
    const lgOrders = Array.isArray(lgData) ? lgData : (lgData.orders || []);
    const lgGarrisons = Array.isArray(lgData.garrisons) ? lgData.garrisons : [];
    const relOrders = lgOrders.filter(o =>
      (o.dest && (o.dest.name === titleText || o.dest.name?.includes(titleText) || titleText.includes(o.dest.name || ''))) ||
      (o.lastKnown && (o.lastKnown.name === titleText || titleText.includes(o.lastKnown.name || ''))) ||
      (o.origin && o.origin.name === titleText)
    );
    const relGarr = lgGarrisons.filter(g => g.location && (g.location.includes(titleText) || titleText.includes(g.location) || g.siteName === titleText));
    const relPerms = (window.__bg3FactionPerms || []).filter(pr => pr.place && (pr.place === titleText || pr.place.includes(titleText) || titleText.includes(pr.place)));
    if (relPerms.length) {
      const pmBox = n('div', undefined, 'wd4-drawer-meta');
      pmBox.innerHTML = '<strong>相关许可与约定：</strong>' + relPerms.map(pr => {
        const segs = [];
        if (pr.allow) segs.push('准' + pr.allow);
        if (pr.deny) segs.push('禁' + pr.deny);
        if (pr.until) segs.push(pr.until);
        return pr.party + (pr.authorityScope ? '（' + pr.authorityScope + '）' : '') + '：' + (segs.join(' · ') || pr.relation || '已有约定');
      }).join('；');
      drawer.append(pmBox);
      const pmBtn = n('button', '查看往来');
      pmBtn.type = 'button';
      pmBtn.dataset.atlasAction = 'dealings-inspect';
      pmBtn.onclick = () => parent.postMessage({ bg3atlas: true, nonce, type: 'dealings-inspect', target: titleText }, '*');
      actions.append(pmBtn);
    }
    if (relOrders.length) {
      const lgBox = n('div', undefined, 'wd4-drawer-meta');
      lgBox.innerHTML = '<strong>相关军情：</strong>' + relOrders.map(o => (o.campaign ? '[' + o.campaign + ']' : '') + o.title + '（' + (o.commsBlocked ? '上次来报在' + (o.lastKnown?.name || '途中') : o.statusLabel) + ' · ' + o.unitSummary + '）').join('；');
      drawer.append(lgBox);
      const inspectBtn = n('button', '相关军情');
      inspectBtn.type = 'button';
      inspectBtn.dataset.atlasAction = 'legion-inspect';
      inspectBtn.onclick = () => parent.postMessage({ bg3atlas: true, nonce, type: 'legion-inspect', orderId: relOrders[0].id }, '*');
      actions.append(inspectBtn);
    }
    if (relGarr.length) {
      const gBox = n('div', undefined, 'wd4-drawer-meta');
      gBox.innerHTML = '<strong>本地驻军：</strong>' + relGarr.map(g => g.siteName + '·' + g.postName + '（' + g.count + '人当班）').join('；');
      drawer.append(gBox);
    }
    const relAllies = relOrders.flatMap(o => o.allies || []);
    if (relAllies.length) {
      const aBox = n('div', undefined, 'wd4-drawer-meta');
      aBox.innerHTML = '<strong>相关势力：</strong>' + relAllies.map(a => a.faction).join('、');
      drawer.append(aBox);
    }
    const sub = maps.find(a => a.k !== p.k && (a.n === p.c || a.n === titleText));
    if (sub) {
      const enterBtn = n('button', '进入详图', 'is-primary');
      enterBtn.type = 'button';
      enterBtn.onclick = () => { closeDrawer(); load(sub.k); };
      actions.append(enterBtn);
    }
    if (p.user) {
      const delBtn = n('button', '删除标记');
      delBtn.type = 'button';
      delBtn.disabled = !writable || waiting;
      delBtn.onclick = () => { mutate(s => { s.custom = s.custom.filter(x => x.id !== p.id); }); closeDrawer(); };
      actions.append(delBtn);
    }
    drawer.append(actions);
    drawer.hidden = false;
  };
})();

/* === WD4.1 Progressive Disclosure Dock & Fantasy Location Dossier === */
;(function(){
  const D41 = globalThis.BG3DesignWD41;
  const WD = globalThis.BG3WaterdeepCore;
  if (!D41 || !document.getElementById('wd41-pane-places')) return;

  // Progressive disclosure pane switching (click active dock icon again on desktop to collapse rail!)
  let activePane = 'places';
  const paneIds = ['places', 'filter', 'route', 'mine'];
  function setPane(id, toggleCollapse = false) {
    if (toggleCollapse && window.innerWidth > 780 && activePane === id && !document.body.classList.contains('wd4-rail-collapsed')) {
      document.body.classList.add('wd4-rail-collapsed');
      document.querySelectorAll('[data-wd41-pane]').forEach(b => b.setAttribute('aria-pressed', 'false'));
      setTimeout(() => map.invalidateSize({ pan: false }), 180);
      return;
    }
    document.body.classList.remove('wd4-rail-collapsed');
    activePane = id;
    for (const k of paneIds) {
      const p = $('wd41-pane-' + k);
      if (p) p.hidden = k !== id;
    }
    document.querySelectorAll('[data-wd41-pane]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.wd41Pane === id)));
    setTimeout(() => map.invalidateSize({ pan: false }), 180);
  }
  document.querySelectorAll('nav.wd41-atlas-dock [data-wd41-pane]').forEach(b => {
    b.onclick = () => setPane(b.dataset.wd41Pane, true);
  });
  document.querySelectorAll('.wd41-mobile-tabs [data-wd41-pane]').forEach(b => {
    b.onclick = () => {
      document.body.classList.remove('wd4-sheet-collapsed');
      setPane(b.dataset.wd41Pane, false);
    };
  });

  // Split WD3's wd-atlas-tools cleanly into Progressive Panes (Ward buttons -> places pane, Category chips -> filter pane!)
  const wdTools = $('wd-atlas-tools');
  if (wdTools) {
    const chips = wdTools.querySelector('.wd-chip-row');
    const wards = wdTools.querySelector('.wd-ward-grid');
    if (wards && $('wd41-ward-host')) $('wd41-ward-host').append(wards);
    if (chips && $('wd41-cat-host')) $('wd41-cat-host').append(chips);
    wdTools.remove();
  }
  // Ensure typing in #q automatically opens 'places' pane to show matches
  $('q').addEventListener('input', () => { if (activePane !== 'places') setPane('places', false); });

  // Upgrade Right Location Dossier header with bold category SVG emblem medallion
  const baseOpenPoint41 = openPoint;
  openPoint = function(p) {
    baseOpenPoint41(p);
    const pane=$('wd4-place-drawer');if(pane){pane.querySelector('.bg4-place')?.remove();const info=bg4Places[p.id];if(info&&!p.user&&!pane.hidden){for(const oldDesc of pane.querySelectorAll('.wd4-drawer-desc')){if(/费伦图册收录的地标/.test(oldDesc.textContent||''))oldDesc.remove();}const detail=n('section',undefined,'bg4-place');const badge=n('span',info[2]?info[2]+' · '+info[0]:info[0],'wd4-badge');const desc=n('p',info[1],'wd4-drawer-desc');detail.append(badge,desc);const h=pane.querySelector('.wd4-drawer-head');if(h)h.after(detail);else pane.prepend(detail);}}try{v160AttachDrawerArt(pane,p);}catch{}
    const drawer = $('wd4-place-drawer');
    if (!drawer || drawer.hidden) return;
    const head = drawer.querySelector('.wd4-drawer-head');
    if (head && !head.querySelector('.wd41-place-emblem')) {
      const p45 = p.k === 'waterdeep' && WD ? WD.PLACES_45.find(x => (x.mapId && x.mapId === p.id) || (p.wdCode && x.code === p.wdCode)) : null;
      const icoKey = D41.classifyPlaceIcon(p45 || p);
      const emb = n('div', undefined, 'wd41-place-emblem');
      emb.innerHTML = D41.ICONS[icoKey] || D41.ICONS.pinQuest;
      head.prepend(emb);
    }
  };
})();


/* P6-A Neverwinter Atlas: append to the live WD4.1 viewer. Existing maps, route store and host protocol are reused. */
;(function(){
 const rows=core.NW_RECORDS;if(!Array.isArray(rows)||!rows.length)return;
 const byId=new Map(rows.map(r=>[r.id,r]));
 const cityRows=rows.filter(x=>x.city);
 const regionRows=rows.filter(x=>!x.city);
 const cityMap='neverwinter';
 const stateFav=()=>Array.isArray(db.favorites)?db.favorites:[];
 const hereCity=()=>core.nwCityContext(sceneRegion)||core.nwCityContext(scene);
 const getRow=p=>!p.user?byId.get(p.id):null;
 const baseSearch=search,baseOpen=openPoint,baseLoad=load,baseMarker=marker,baseSearchKey=searchKey;
 let view='local',selectedCat='',selectedDistrict='',history=[],selectedId=null;
 const allowedRow=r=>r&&!r.secret||r&&nwDiscoveredIds.includes(r.id);
 const safeDetails=r=>allowedRow(r)?r?.details:null;
 const label=p=>{
  const r=getRow(p);
  if(!r)return name(p);
  const alias=safeDetails(r)?.title||r.c;
  return r.placeKey==='NW14'?alias+(r.key==='NW14'?'·主墓区':'·旧墓室区'):alias;
 };
 const fullLabel=p=>p.k===cityMap?'无冬城·'+label(p):label(p);
 const regionName=p=>maps.find(x=>x.k===p.k)?.n||p.k;
 const stateWord=r=>{
  const status=safeDetails(r)?.status;
  if(['open','operating','正常营业'].includes(status))return '正常营业';
  if(['active','开放','在用'].includes(status))return '现存地标';
  if(['historical','history','archive','ruin','历史遗址','历史','遗址'].includes(status))return '历史遗址';
  if(['restricted','closed','sealed','封闭','受限','封存'].includes(status))return '通行受限';
  if(['disputed','uncertain','高争议','争议'].includes(status))return '史况不明';
  if(['present','existing','landmark','现存','地标'].includes(status))return '现存地标';
  if(r?.secret)return '已发现';
  return '现况待查';
 };
 // These shortcuts are geographic parts of the existing map, not asserted political boundaries.
 const quick=[['港湾',315,640],['北岸',655,299],['南岸',379,667],['东部',1118,781]];
 const host=$('wd41-ward-host'),catHost=$('wd41-cat-host');
 const pane=n('section',undefined,'nw-atlas-panel');pane.id='nw-atlas-panel';pane.hidden=true;
 pane.append(n('h3','无冬城','nw-title'));
 const links=n('div',undefined,'nw-chip-grid');
 let mapNav=n('div',undefined,'nw-chip-grid nw-nav');
 const btn=(box,t,fn,cls='nw-chip')=>{const b=n('button',t,cls);b.type='button';b.onclick=fn;box.append(b);return b;};
 let back=btn(mapNav,'返回上图',()=>{
  const h=history.pop();if(!h)return;
  load(h.k);map.setView(h.center,h.zoom,{animate:false});$('q').value=h.q;view=h.view;selectedCat=h.selectedCat;selectedDistrict=h.selectedDistrict||'';search();
 });back.id='nw-nav-back';back.hidden=true;
 function jump(k,dest){
  if(!m)return;
  if(m.k!==k){history.push({k:m.k,center:map.getCenter(),zoom:map.getZoom(),q:$('q').value,view,selectedCat});if(history.length>12)history.shift();}
  closeDetails();$('q').value='';selectedCat='';selectedDistrict='';view='local';
  load(k);
  if(dest){map.setView(xy(dest),k===cityMap?-0.5:-1,{animate:false});}
  search();
 }
 function crossCity(k){const dest=regionRows.find(r=>r.k===k&&r.key==='NR-neverwinter');jump(k,dest);}
 btn(mapNav,'剑湾地图',()=>crossCity('sword-coast'));
 btn(mapNav,'费伦地图',()=>crossCity('faerun'));
 pane.append(mapNav);
 const modeRow=n('div',undefined,'nw-chip-grid');
 const modeBtns=[['local','城内地点'],['region','周边地标'],['mine','收藏与自建']].map(([k,t])=>{
  const b=btn(modeRow,t,()=>{view=k;selectedCat='';selectedDistrict='';onlyMine=false;$('mine').setAttribute('aria-pressed','false');$('q').value='';search();});b.dataset.nwView=k;return b;
 });pane.append(modeRow);
 const locTitle=n('small','城区位置','nw-loc-label');
 pane.append(locTitle,links);
 const districtGroup=r=>{const d=safeDetails(r)?.districtName||'';return d.startsWith('无冬河')?'无冬河':d;};
 const districtGroups=new Map();for(const r of cityRows){const d=districtGroup(r);if(!d||!allowedRow(r))continue;const a=districtGroups.get(d)||[];a.push(r);districtGroups.set(d,a);}
 if(districtGroups.size)locTitle.textContent='城区定位';
 const quickRows=districtGroups.size?[...districtGroups.entries()].map(([district,a])=>{const q=a[0];return [district,q.x,q.y]}):quick;
 for(const [label,x,y]of quickRows){const b=btn(links,label,()=>{map.setView([-y,x],0,{animate:false});if(districtGroups.size){selectedDistrict=selectedDistrict===label?'':label;view='local';selectedCat='';q.value='';search();}});b.dataset.nwDistrict=label;}
 const cats=n('section',undefined,'nw-atlas-categories');cats.id='nw-atlas-categories';cats.hidden=true;
 cats.append(n('h3','无冬城 · 场所分类','nw-title'));
 const catRows=n('div',undefined,'nw-chip-grid');cats.append(catRows);
 host?.append(pane);catHost?.append(cats);
 // A back action remains visible on regional maps. Doesn't change actual character location.
 const returnHost=n('div',undefined,'nw-return-host');returnHost.hidden=true;host?.prepend(returnHost);
 const regionalBack=btn(returnHost,'返回上图',()=>{if(history.length)back.click();else jump(cityMap);});regionalBack.id='nw-regional-back';
 function refreshChips(){
  pane.hidden=m?.k!==cityMap;cats.hidden=pane.hidden;
  for(const e of document.querySelectorAll('#wd41-ward-host .wd-ward-grid,#wd41-cat-host .wd-chip-row')){e.hidden=m?.k!=='waterdeep';e.style.display=m?.k==='waterdeep'?'':'none';}
  returnHost.hidden=m?.k===cityMap||history.length===0;
  back.hidden=history.length===0;
  for(const b of modeBtns)b.classList.toggle('is-active',b.dataset.nwView===view);
  locTitle.hidden=links.hidden=view!=='local';for(const b of links.querySelectorAll('[data-nw-district]'))b.classList.toggle('is-active',b.dataset.nwDistrict===selectedDistrict);
  catRows.replaceChildren();const values=[...new Set((view==='region'?regionRows:cityRows).filter(allowedRow).map(r=>r.category))];
  for(const c of ['全部',...values]){
   const b=btn(catRows,c,()=>{selectedCat=c==='全部'?'':c;search();});
   b.classList.toggle('is-active',(selectedCat||'全部')===c);
  }
 }
 // Add aliases only to the search path for eligible rows. Raw identifiers/GM keys never appear in UI labels.
 searchKey=function(p){
  const r=getRow(p);if(!r||!allowedRow(r))return baseSearchKey(p);
  return norm([baseSearchKey(p),r.c,r.t,...r.aliases,safeDetails(r)?.title,...(safeDetails(r)?.aliases||[]),r.city?'无冬城':'',r.category].filter(Boolean).join(' '));
 };
 function matches(p,q){
  if(!q)return true;
  const sk=searchKey(p);
  if(sk.includes(q))return true;
  // spaces/hyphens/Chinese punctuation don't prevent matching an established alias.
  const flat=x=>x.replace(/[\s·・'’\-_/／（）():：]/gu,'');
  return !!flat(q)&&flat(sk).includes(flat(q));
 }
 function refreshFacts(){
  $('facts').replaceChildren();const seen=new Set();
  for(const p of actual){if(!eligible(p))continue;const k=p.kind+'|'+p.label+'|'+p.area;if(seen.has(k))continue;seen.add(k);
   const pref=actual.find(x=>x.k===m.k&&x.kind===p.kind&&x.label===p.label&&eligible(x))||p;
   const b=n('button',p.label);b.dataset.factKind=p.kind;b.append(n('small',p.area));b.onclick=()=>go(pref);$('facts').append(b);
  }
  if(!seen.size)$('facts').append(n('small','尚无有据可查的地图定位。'));
 }
 search=function(){
  if(!m)return;
  refreshChips();
  // All other map search stays native. An explicitly searched Neverwinter alias still works outside the city.
  if(m.k!==cityMap){baseSearch();return;}
  const q=norm($('q').value.trim());
  let pool=all().filter(p=>eligible(p));
  if(view==='mine'||onlyMine)pool=pool.filter(p=>(p.k===cityMap||byId.has(p.id))&&(p.user||stateFav().includes(p.id)));
  else if(view==='region')pool=pool.filter(p=>!p.user&&getRow(p)&&!getRow(p).city);
  else if(q)pool=pool.filter(p=>p.k===cityMap||getRow(p));
  else pool=pool.filter(p=>p.k===cityMap);
  if(selectedCat)pool=pool.filter(p=>getRow(p)?.category===selectedCat);if(selectedDistrict&&!q)pool=pool.filter(p=>districtGroup(getRow(p))===selectedDistrict);if(typeof nwCategory!=='undefined'&&nwCategory)pool=pool.filter(p=>nwCategory==='我的地点'?p.user:bg4Places[p.id]?.[0]===nwCategory);
  pool=pool.filter(p=>matches(p,q)).sort((a,b)=>Number(!!b.user)-Number(!!a.user)||Number(b.k===cityMap)-Number(a.k===cityMap));
  $('list').replaceChildren();$('count').textContent='无冬城 · '+pool.length+' 处';
  for(const p of pool.slice(0,260)){
   const r=getRow(p),b=n('button',label(p));
   b.type='button';b.dataset.placeId=p.id;b.dataset.layer=p.k;
   b.append(n('small',[p.k===cityMap?(p.t&&p.t!==label(p)?p.t:''):regionName(p),p.user?'玩家自建':(r&&stateWord(r)==='现况待查'?'现况待查':safeDetails(r)?.districtName||r?.category),stateFav().includes(p.id)?'★':''].filter(Boolean).join(' · ')));
   b.onclick=()=>{if(p.k!==m.k)jump(p.k,p);else map.setView(xy(p),0,{animate:false});openPoint(p);};$('list').append(b);
  }
  refreshFacts();
  if(selectedId){const selected=all().find(p=>p.id===selectedId);if(!selected||!eligible(selected))closeDetails();else{const b=$('wd4-place-drawer')?.querySelector('[data-nw-favorite]');if(b){b.textContent=stateFav().includes(selectedId)?'已收藏':'收藏';b.disabled=!writable||waiting;}}}
 };
 // Stable geographic IDs for all controls. Don't project any simulated location into state.
 const drawer=$('wd4-place-drawer');
 function closeDetails(){if(drawer){drawer.hidden=true;drawer.replaceChildren();}map.closePopup();selectedId=null;}
 function draft(p,ask){
  const t=fullLabel(p);target=t;
  $('draft').value=ask?'我想先向人打听'+t+'的现况与可行路线，不立即移动、订票或花钱。':actual.some(x=>x.kind==='current'&&x.id===p.id&&x.k===p.k)?'我在'+t+'环顾四周，了解眼下可交谈或办理的事情。':'我计划前往'+t+'。请按实际当前位置确认路线、通行条件、交通、费用与时间；未经确认不移动、不扣费、不结算。';
  controls();status('已备好行动草稿，尚未启程。');
  const tab=document.querySelector(innerWidth<=780?'.wd41-mobile-tabs [data-wd41-pane="route"]':'nav.wd41-atlas-dock [data-wd41-pane="route"]');
  if(tab?.getAttribute('aria-pressed')!=='true')tab?.click();if(innerWidth<=780)closeDetails();
 }
 function districtLinks(p,r,actions){
  if(r?.key==='NR-neverwinter')btn(actions,'进入无冬城详图',()=>jump(cityMap),'is-primary');
  else if(!r?.city&&r){
   const sub=maps.find(x=>x.k!==p.k&&(x.n===p.c||x.n===r.c));if(sub)btn(actions,'进入详图',()=>jump(sub.k),'is-primary');
   for(const alt of regionRows.filter(x=>x.placeKey===r.placeKey&&x.k!==r.k&&!x.secret))btn(actions,'在'+regionName(alt)+'查看',()=>{jump(alt.k,alt);const p2=pts.find(x=>x.id===alt.id);if(p2)openPoint(p2);});
  }
 }
 openPoint=function(p){
  if(!eligible(p))return;
  const r=getRow(p);if(!r&&p.k!==cityMap){selectedId=null;return baseOpen(p);}
  if(!drawer)return baseOpen(p);
  selectedId=p.id;drawer.replaceChildren();
  const h=n('div',undefined,'wd4-drawer-head'),title=n('div');
  title.append(n('h3',label(p),'wd4-drawer-title'));
  title.append(n('div',p.k===cityMap?'无冬城'+(r?.t?' · '+r.t:''):regionName(p)+(r?.t?' · '+r.t:''),'wd4-drawer-sub'));
  const cls=btn(h,'✕',closeDetails,'wd4-drawer-close');cls.title='关闭详情';h.prepend(title);drawer.append(h);
  const badges=n('div',undefined,'wd4-drawer-badge-row');
  if(r){
   badges.append(n('span',safeDetails(r)?.districtName||r.category,'wd4-badge'),n('span',stateWord(r),'wd4-badge'));
  }else if(p.user)badges.append(n('span','个人标记','wd4-badge'));
  const cur=actual.some(x=>x.kind==='current'&&x.id===p.id&&x.k===p.k);
  if(cur)badges.append(n('span','你当前在此','wd4-badge'));
  drawer.append(badges);
  const d=safeDetails(r);
  if(d?.summary)drawer.append(n('p',d.summary,'wd4-drawer-desc'));
  else if(p.user)drawer.append(n('p','你在旅途中记下的私人地点。','wd4-drawer-desc'));
  else if(bg4Places[p.id]){const info=bg4Places[p.id];if(info[2])drawer.append(n('span',info[2]+' · '+info[0],'wd4-badge'));drawer.append(n('p',info[1],'wd4-drawer-desc'));}else drawer.append(n('p',r?.placeKey==='NW14'?'永逝墓园占地广阔，分为主墓区与旧墓室区两处游览入口，实际通行以现场为准。':'图志收录之地，可前往踏访或向当地人打听近况。','wd4-drawer-desc'));try{v160AttachDrawerArt(drawer,p);}catch{}
  // Historical art may be used only as generic mood, never as a reconstruction of a particular Neverwinter landmark.
  const art = r?.category==='河谷与林地'?'D02-faerun-forest.webp':r?.category==='近郊与海岸'?'D01-sword-coast-road.webp':r?.city&&r.category==='港口与食宿'?'A04-harborside-warehouse.webp':r?.city&&r.category==='商铺与谋生'?'D12-faerun-town-street.webp':'';
  if(art){
   const fig=n('figure',undefined,'nw-mood');const pic=n('img');pic.alt='环境示意';pic.src='../art/scenes/'+art;pic.onerror=()=>fig.remove();fig.append(pic,n('figcaption','环境示意'));drawer.append(fig);
  }
  if(r){const alt=[...new Set([...r.aliases,...(d?.aliases||[])])].filter(x=>x!==r.t&&x!==label(p));/* P6-A.1/v1.6.0: aliases remain searchable without raw drawer dump */}
  const actions=n('div',undefined,'wd4-drawer-actions');
  btn(actions,cur?'就地互动':'前往此处',()=>draft(p,false),'is-primary').disabled=!writable||waiting;
  btn(actions,'打听见闻',()=>draft(p,true)).disabled=!writable||waiting;
  const fv=btn(actions,stateFav().includes(p.id)?'已收藏':'收藏',()=>mutate(s=>{const a=s.favorites??(s.favorites=[]),i=a.indexOf(p.id);if(i>=0)a.splice(i,1);else{if(a.length>=500)throw Error('收藏已满，请先整理。');a.push(p.id);}}));fv.dataset.nwFavorite='true';fv.disabled=!writable||waiting;
  btn(actions,'加入行程',()=>mutate(s=>{const a=s.plans[p.k]??(s.plans[p.k]=[]);if(a.length>=200)throw Error('单张地图最多规划 200 站');a.push({k:p.k,id:p.id,x:p.x,y:p.y,t:fullLabel(p).slice(0,120)});})).disabled=!writable||waiting;
  districtLinks(p,r,actions);
  // Reuse existing map operations. Destination name is city-qualified so generic "码头" cannot misidentify Waterdeep.
  const dispatch=btn(actions,'派人到此',()=>post('legion-dispatch',{target:fullLabel(p),mapKey:p.k,nodeId:p.id}));dispatch.disabled=!writable||waiting;dispatch.dataset.atlasAction='legion-dispatch';
  const scopedNames=[fullLabel(p),r?.city?'无冬城·'+r.c:label(p)];
  const perms=(window.__bg3FactionPerms||[]).filter(x=>x.place&&scopedNames.includes(x.place));
  if(perms.length){
   drawer.append(n('div','已有约定：'+perms.map(x=>[x.party,x.allow||x.deny||x.relation,x.until].filter(Boolean).join(' · ')).join('；'),'wd4-drawer-meta'));
   const b=btn(actions,'查看往来',()=>post('dealings-inspect',{target:fullLabel(p)}));b.dataset.atlasAction='dealings-inspect';
  }
  const orders=(window.__bg3LegionAtlas?.orders||[]).filter(o=>[o.dest,o.lastKnown,o.origin].some(x=>x&&(x.id===p.id||scopedNames.includes(x.name))));
  if(orders.length){drawer.append(n('div','相关军情：'+orders.map(o=>o.title+' · '+(o.statusLabel||o.lastKnown?.name||'待确认')).join('；'),'wd4-drawer-meta'));btn(actions,'相关军情',()=>post('legion-inspect',{orderId:orders[0].id}));}
  if(p.user)btn(actions,'删除标记',()=>{mutate(s=>{s.custom=s.custom.filter(x=>x.id!==p.id);if(s.favorites)s.favorites=s.favorites.filter(x=>x!==p.id);});closeDetails();}).disabled=!writable||waiting;
  drawer.append(actions);drawer.hidden=false;try{if(!drawer.querySelector('.v160-scene-fig'))v160AttachDrawerArt(drawer,p);}catch{}
 };
 marker=function(p,type=markers){const r=getRow(p);if(!r||p.user||p.kind)return baseMarker(p,type);
  const color=r.secret?'#c2a7e7':'#e9b86e';
  return L.circleMarker(xy(p),{radius:5,color:'#17171a',weight:1.8,fillColor:color,fillOpacity:.93}).addTo(type).bindTooltip(n('span',label(p))).on('click',()=>openPoint(p));
 };
 load=function(k){closeDetails();selectedCat='';selectedDistrict='';view='local';return baseLoad(k);};
 // At full city scale show the pins deliberately, independent of the other large maps' density threshold.
 const oldDraw=draw;draw=function(){oldDraw();if(m?.k!==cityMap||!showPins)return;let b=map.getBounds();for(const p of all())if(p.k===cityMap&&!p.user&&eligible(p)&&b.contains(xy(p))&&map.getZoom()<=-1.6&&!aliases.has(p.id))marker(p);};
 // Preserve old WD filters. The search input and favorite toggle need to re-read the current wrapper.
 $('q').addEventListener('input',()=>search());
 $('research').addEventListener('change',()=>{if(selectedId&&!eligible(all().find(p=>p.id===selectedId)||{}))closeDetails();draw();search();});
 $('mine').addEventListener('click',()=>{if(m?.k===cityMap){view=onlyMine?'mine':'local';selectedCat='';selectedDistrict='';search();}});
 // Stable aliases are also considered by map marker rendering; no need to insert points or mutate official geometry.
 for(const r of rows)if(!r.secret)aliases.set(r.id,[...new Set([...(aliases.get(r.id)||[]),r.c,r.t,...r.aliases])]);
 // The base map's load event might run before this script in offline mode.
 if(m)search();
})();


;(function(){
  const normLoc = x => String(x||'').normalize('NFKC').toLowerCase().replace(/[\p{P}\p{Z}\s]/gu,'');
  function wireLocate(){
    const btn = document.getElementById('v160-locate');
    if(!btn || btn.dataset.v160Wired) return;
    btn.dataset.v160Wired = '1';
    btn.onclick = () => {
      try {
        const scName = normLoc(typeof scene !== 'undefined' ? scene : '');
        const scReg = normLoc(typeof sceneRegion !== 'undefined' ? sceneRegion : '');
        const list = typeof all === 'function' ? all() : [];
        let hit = scName ? list.find(p => normLoc(name(p)) === scName || normLoc(p.t) === scName) : null;
        if(!hit && scName) hit = list.find(p => normLoc(name(p)).includes(scName) || (p.a||[]).some(a => normLoc(a) === scName));
        if(!hit && scReg) hit = list.find(p => /无冬城/.test(scReg) ? p.k === 'neverwinter' : /博德之门/.test(scReg) ? p.k === 'baldur' : /深水城/.test(scReg) ? p.k === 'waterdeep' : false);
        if(hit && typeof go === 'function') go(hit);
        else if(typeof status === 'function') status('当前地点尚未在图志标出，可手动搜索或新增标记。');
      } catch {}
    };
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireLocate);
  else wireLocate();
})();
/* EAST_VIEWER_START */
;(function(){
 const westOpen=openPoint,westDraw=draw,eastLabelLayer=L.layerGroup().addTo(map);
 openPoint=function(p){if(!p.id?.startsWith('east-map.')||p.user)return westOpen(p);if(!eligible(p))return;const drawer=$('wd4-place-drawer');if(!drawer)return westOpen(p);drawer.replaceChildren();const header=n('div',undefined,'wd4-drawer-head'),label=n('div');label.append(n('h3',name(p),'wd4-drawer-title'),n('div',maps.find(m=>m.k===p.k)?.n||'东方诸境','wd4-drawer-sub'));const close=n('button','×','wd4-drawer-close');close.type='button';close.onclick=()=>{drawer.hidden=true;drawer.replaceChildren();};header.append(label,close);drawer.append(header,n('span',p.g,'wd4-badge'),n('p',p.k==='east-overview'?'本作航旅总图用于地区导览，不用于精确丈量或确认抵达。':p.g==='父城定位'?'地图标示的是原典城镇的位置，不是城内市集、街道或渡口的精确门牌。':p.g==='地区定位'||p.g==='湖区定位'?'此标记表示区域范围，不代表具体建筑或已抵达。':'地名源于原典区域图。','wd4-drawer-desc'));if(p.art&&/^art\/scenes\/V(?:7|10)-\d{2}\.webp$/.test(p.art)){const fig=n('figure',undefined,'nw-mood'),im=n('img');im.src='../'+p.art;im.alt=name(p)+' · 环境意象';im.loading='lazy';im.onerror=()=>{if(im.dataset.rawFallback)return fig.remove();im.dataset.rawFallback='1';im.src='https://raw.githubusercontent.com/feiluoze/bg3-tabletop-mvu-assets/v1.9.0-cdn.3-assets/'+p.art;};fig.append(im,n('figcaption','环境意象 · 不代表实际抵达'));drawer.append(fig);}if(p.eastDetail)pointBtn(drawer,'进入详图',()=>{drawer.hidden=true;load(p.eastDetail);});if(p.k!=='east-overview')pointBtn(drawer,'返回东方总图',()=>{drawer.hidden=true;load('east-overview');});if(p.k.startsWith('haiguo-'))pointBtn(drawer,'返回海国总图',()=>{drawer.hidden=true;load('haiguo');});if(p.g!=='导航入口')pointBtn(drawer,'规划旅程',()=>draftTo(name(p)));drawer.hidden=false;};
 draw=function(){westDraw();eastLabelLayer.clearLayers();if(!m?.group)return;for(const label of m.labels??[]){if(m.k==='east-overview'&&label.pointId?.startsWith('east-map.landmark.hg.'))continue;const major=label.kind.startsWith('major'),sea=label.kind==='sea'||label.kind==='major-sea',ink=m.artStyle==='ink';const el=n('span',label.text);el.style.cssText='display:block;white-space:nowrap;transform:translate(-50%,-50%);width:max-content;pointer-events:none;font-family:KaiTi,STKaiti,Songti SC,serif;font-weight:'+(major||label.kind==='landmark'?'bold':'600')+';font-size:'+(major?'23px':'15px')+';color:'+(ink?'#4c3329':sea?'#f9e9b9':label.kind==='state'?'#742f26':'#3b2b1b')+';'+(label.kind==='landmark'?(ink?'background:#f4ebdfb0;border-bottom:1px solid #a15c4c7d;padding:1px 3px;':'background:#eddfb7e8;border:1px solid #8c603c;border-radius:3px;padding:2px 4px;'):'')+'text-shadow:'+(ink?'0 1px 2px #f5ede0,0 0 4px #f5ede0':sea?'0 1px 3px #213b40,0 0 2px #213b40':'0 1px 2px #f3e2b8,0 0 3px #f3e2b8');L.marker([-label.y,label.x],{icon:L.divIcon({html:el,iconSize:[0,0],iconAnchor:[0,0],className:'east-atlas-text'}),interactive:false,keyboard:false,zIndexOffset:-100}).addTo(eastLabelLayer);}const b=map.getBounds();for(const p of all())if(p.k===m.k&&p.id?.startsWith('east-map.')&&b.contains(xy(p))&&eligible(p)&&(!showPins||!(aliases.has(p.id)||map.getZoom()>-2.7&&p.c||map.getZoom()>-1.6)))marker(p);};
 const eastArtGallery=[{"subject":"巍京日城","kind":"scene","path":"art/scenes/V7-01.webp"},{"subject":"巍京月城","kind":"scene","path":"art/scenes/V7-02.webp"},{"subject":"巍京浮空天城","kind":"scene","path":"art/scenes/V7-03.webp"},{"subject":"上阳","kind":"scene","path":"art/scenes/V7-04.webp"},{"subject":"南皋","kind":"scene","path":"art/scenes/V7-05.webp"},{"subject":"上吴","kind":"scene","path":"art/scenes/V7-06.webp"},{"subject":"抚州","kind":"scene","path":"art/scenes/V7-07.webp"},{"subject":"伏鸿","kind":"scene","path":"art/scenes/V7-08.webp"},{"subject":"蝰门关","kind":"scene","path":"art/scenes/V7-09.webp"},{"subject":"龙门关","kind":"scene","path":"art/scenes/V7-10.webp"},{"subject":"鳌门关","kind":"scene","path":"art/scenes/V7-11.webp"},{"subject":"西疆绿洲商路","kind":"scene","path":"art/scenes/V7-12.webp"},{"subject":"黑雷神都","kind":"scene","path":"art/scenes/V7-13.webp"},{"subject":"赤雷鸣京","kind":"scene","path":"art/scenes/V7-14.webp"},{"subject":"樱原春望城","kind":"scene","path":"art/scenes/V7-15.webp"},{"subject":"风涛天座圣峰","kind":"scene","path":"art/scenes/V7-16.webp"},{"subject":"夫桅黑流港","kind":"scene","path":"art/scenes/V7-17.webp"},{"subject":"回潮阶渡口","kind":"scene","path":"art/scenes/V7-18.webp"},{"subject":"胧忆岛八咫门驿局","kind":"scene","path":"art/scenes/V7-19.webp"},{"subject":"西境矿冶工厂","kind":"scene","path":"art/scenes/V7-23.webp"},{"subject":"鲛人海底聚落","kind":"scene","path":"art/scenes/V7-24.webp"},{"subject":"赢鱼","kind":"species","path":"art/east/species/V7-25.webp"},{"subject":"穷奇","kind":"species","path":"art/east/species/V7-26.webp"},{"subject":"天狗","kind":"species","path":"art/east/species/V7-27.webp"},{"subject":"狰","kind":"species","path":"art/east/species/V7-28.webp"},{"subject":"肥遗","kind":"species","path":"art/east/species/V7-29.webp"},{"subject":"蛊雕","kind":"species","path":"art/east/species/V7-30.webp"},{"subject":"九尾狐","kind":"species","path":"art/east/species/V7-31.webp"},{"subject":"旋龟","kind":"species","path":"art/east/species/V7-32.webp"},{"subject":"狌狌","kind":"species","path":"art/east/species/V7-33.webp"},{"subject":"虎鲛","kind":"species","path":"art/east/species/V7-34.webp"},{"subject":"夸父","kind":"species","path":"art/east/species/V7-35.webp"},{"subject":"凤凰化身","kind":"species","path":"art/east/species/V7-36.webp"},{"subject":"俑士禁卫","kind":"species","path":"art/east/species/V7-37.webp"},{"subject":"玉狮","kind":"species","path":"art/east/species/V7-38.webp"},{"subject":"墨狮","kind":"species","path":"art/east/species/V7-39.webp"},{"subject":"护法金刚","kind":"species","path":"art/east/species/V7-40.webp"},{"subject":"铸坊铜狮","kind":"species","path":"art/east/species/V7-41.webp"},{"subject":"雷暴巨狮","kind":"species","path":"art/east/species/V7-42.webp"},{"subject":"护法重像","kind":"species","path":"art/east/species/V7-43.webp"},{"subject":"天狮","kind":"species","path":"art/east/species/V7-44.webp"},{"subject":"天廷龙马","kind":"species","path":"art/east/species/V7-45.webp"},{"subject":"玛瑙鸦人","kind":"species","path":"art/east/species/V7-46.webp"},{"subject":"大月鸟","kind":"species","path":"art/east/species/V7-47.webp"},{"subject":"契约火凤凰","kind":"species","path":"art/east/species/V7-48.webp"},{"subject":"海国人族","kind":"ancestry","path":"art/east/ancestry/V8-01.webp"},{"subject":"海国精族","kind":"ancestry","path":"art/east/ancestry/V8-02.webp"},{"subject":"海国灵族","kind":"ancestry","path":"art/east/ancestry/V8-03.webp"},{"subject":"海国鬼族","kind":"ancestry","path":"art/east/ancestry/V8-04.webp"},{"subject":"海国狐族","kind":"ancestry","path":"art/east/ancestry/V8-05.webp"},{"subject":"海国鼠人","kind":"ancestry","path":"art/east/ancestry/V8-06.webp"},{"subject":"海国云族","kind":"ancestry","path":"art/east/ancestry/V8-07.webp"},{"subject":"海国蛇人","kind":"ancestry","path":"art/east/ancestry/V8-08.webp"},{"subject":"海国鲛人","kind":"ancestry","path":"art/east/ancestry/V8-09.webp"},{"subject":"天朝龙裔","kind":"culture","path":"art/east/culture/V8-10.webp"},{"subject":"洪荒龙裔","kind":"culture","path":"art/east/culture/V8-11.webp"},{"subject":"青丘狐","kind":"culture","path":"art/east/culture/V8-12.webp"},{"subject":"机关人","kind":"culture","path":"art/east/culture/V8-13.webp"},{"subject":"僵尸","kind":"culture","path":"art/east/culture/V8-14.webp"},{"subject":"斯卡文离井者","kind":"culture","path":"art/east/culture/V8-15.webp"},{"subject":"西疆食人魔","kind":"culture","path":"art/east/culture/V8-16.webp"},{"subject":"飙龙妙影","kind":"person","path":"art/east/person/V9-01.webp"},{"subject":"镔龙昭明","kind":"person","path":"art/east/person/V9-02.webp"},{"subject":"玉龙元伯","kind":"person","path":"art/east/person/V9-03.webp"},{"subject":"溟龙胤隐","kind":"person","path":"art/east/person/V9-04.webp"},{"subject":"烛龙离祷","kind":"person","path":"art/east/person/V9-05.webp"},{"subject":"龙帝申阳","kind":"person","path":"art/east/person/V9-06.webp"},{"subject":"月后桂阴","kind":"person","path":"art/east/person/V9-07.webp"},{"subject":"南离","kind":"scene","path":"art/scenes/V10-01.webp"},{"subject":"蕹昌","kind":"scene","path":"art/scenes/V10-02.webp"},{"subject":"松风港","kind":"scene","path":"art/scenes/V10-03.webp"},{"subject":"崎峡","kind":"scene","path":"art/scenes/V10-04.webp"},{"subject":"雪掩峡","kind":"scene","path":"art/scenes/V10-05.webp"},{"subject":"秋虹城","kind":"scene","path":"art/scenes/V10-06.webp"},{"subject":"落霞大社","kind":"scene","path":"art/scenes/V10-07.webp"},{"subject":"鹰回城","kind":"scene","path":"art/scenes/V10-08.webp"},{"subject":"丹叶城","kind":"scene","path":"art/scenes/V10-09.webp"},{"subject":"浅沙堰","kind":"scene","path":"art/scenes/V10-10.webp"},{"subject":"风津神社","kind":"scene","path":"art/scenes/V10-11.webp"},{"subject":"雪顶峰","kind":"scene","path":"art/scenes/V10-12.webp"},{"subject":"双礁渡","kind":"scene","path":"art/scenes/V10-13.webp"},{"subject":"紫玉林","kind":"scene","path":"art/scenes/V10-14.webp"},{"subject":"陆央湖","kind":"scene","path":"art/scenes/V10-15.webp"},{"subject":"北原藩","kind":"scene","path":"art/scenes/V10-16.webp"}];
 function openEastArt(){const old=document.getElementById('east-art-gallery');if(old){old.showModal();return;}const d=n('dialog');d.id='east-art-gallery';d.style.cssText='width:min(94vw,1100px);max-height:88vh;overflow:auto;background:#162126;color:#f2dec0;border:1px solid #8d7655;border-radius:12px;box-sizing:border-box;padding:14px';
 const toolbar=n('div');toolbar.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px';toolbar.append(n('h2','东方诸境 · 图鉴'));const close=n('button','关闭','wd4-top-btn');close.type='button';close.onclick=()=>d.close();toolbar.append(close);d.append(toolbar,n('p','公开环境与代表性形象，仅供视觉参考；不会开放隐藏地点、改变种族目录或角色外貌。'));
 const cats=[['全部',''],['场景','scene'],['生灵','species'],['海国族群','ancestry'],['文化形象','culture'],['龙廷人物','person']],controls=n('div'),grid=n('div');controls.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px';
 function drawGallery(k){grid.replaceChildren();for(const x of eastArtGallery.filter(x=>!k||x.kind===k)){const f=n('figure');f.style.cssText='margin:0;padding:6px;border:1px solid #66563d;border-radius:7px';const img=n('img');img.src='../'+x.path;img.alt=x.subject;img.loading='lazy';img.style.cssText='display:block;width:100%;aspect-ratio:'+(x.kind==='scene'?'16/9':'2/3')+';object-fit:cover;border-radius:5px';img.onerror=()=>{if(img.dataset.rawFallback)return img.remove();img.dataset.rawFallback='1';img.src='https://raw.githubusercontent.com/feiluoze/bg3-tabletop-mvu-assets/v1.9.0-cdn.3-assets/'+x.path;};f.append(img,n('figcaption',x.subject));grid.append(f);}}
 for(const [label,k] of cats){const b=n('button',label,'wd4-top-btn');b.type='button';b.onclick=()=>drawGallery(k);controls.append(b);}d.append(controls,grid);document.body.append(d);drawGallery('scene');d.showModal();}
 const top=document.querySelector('.wd4-top-actions');if(top&&!document.getElementById('east-art-entry')){const b=n('button','东方图鉴','wd4-top-btn');b.id='east-art-entry';b.type='button';b.onclick=openEastArt;top.append(b);}if(top&&!document.getElementById('east-atlas-entry')){const btn=n('button','东方总图','wd4-top-btn');btn.id='east-atlas-entry';btn.type='button';btn.onclick=()=>load('east-overview');top.prepend(btn);}
})();
/* EAST_VIEWER_END */
