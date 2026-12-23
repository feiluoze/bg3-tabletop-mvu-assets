;(function(root){
const manifest={"id":"bg3-dragon","version":"3.0.0","requiredHost":"v1.4.1-cdn.14","data":{"officialRuntime":"dragon-v3","runtimeSha":"53551c93b16ec6b66deeae68f4f360546864d6c64d2ae467f5a1e46fa0e6b271","bookSha":"002ac26c6a8653c7f3913afcb36fdb601196b4622a15e71b357fdbd940013d97"},"sha256":"700148a55e0e42b7cde9ccd1dc655d3dd86ac9e70ea41987c83dc81f33fab1c5"};
const rows=[{"uid":0,"name":"[神话台账] 真龙化身当前状态","content":"<% {const stat=typeof getvar==='function'?getvar('stat_data',{scope:'message',withMsg:{},defaults:{}}):{};const raw=stat?.拓展?.神话道途;const n=raw?.mythic;const d=raw?.path_state?.true_dragon_incarnation;if(n?.enabled===true&&n.path_id==='true_dragon_incarnation'&&n.legend_renounced!==true&&Number.isInteger(n.mr)&&n.mr>=0&&n.mr<=5){const r=n.mr;const route=['platinum','chromatic','ruby'].includes(d?.route)?d.route:null;const names={platinum:'白金龙',chromatic:'五色龙',ruby:'红宝石龙'};const safe=(v,len=100)=>typeof v==='string'?v.replace(/[<>{}\\r\\n]/gu,' ').trim().slice(0,len):'';const ar=v=>Array.isArray(v)?v:[];const lv=Number(stat?.主角?.等级)||3;const pb=lv>=17?6:lv>=13?5:lv>=9?4:lv>=5?3:2;const h=d?.lair??{};const cap=[0,0,1,1,2,3][r];const hIdx=Math.max(0,Math.min(cap,['dormant','stirring','awakened','ascendant'].indexOf(h.stage)));const stage=['沉眠','萌动','觉醒','超凡'][hIdx];const battle=raw?.combat_state?.dragon??{};const fracture=d?.fracture?.state;const place=String(stat?.世界与场景?.当前区域??'')+' '+String(stat?.世界与场景?.当前地点??'');const locs=[stat?.世界与场景?.当前区域,stat?.世界与场景?.当前地点,stat?.世界与场景?.当前地点ID,stat?.冒险地图?.当前地点];const inLair=[h.site_id,h.site_name].some(x=>typeof x==='string'&&x.trim()&&locs.includes(x));const projection=r>=4&&hIdx>=2&&h.projection===true; %><% if(r===0){ %>【真龙化身】待觉醒；路线未确认不授予路线能力。<% }else{ %>【真龙化身 V3】MR <%= 'ⅠⅡⅢⅣⅤ'[r-1] %> · MP <%= Number.isInteger(n.mp_current)?Math.max(0,Math.min(r+2,n.mp_current)):0 %>/<%= r+2 %> · PB <%= pb %> · 路线：<%= route?names[route]:'待确认' %>。<% if(route){const allowed=['original',...(r>=2?['half']:[]),...(r>=3?['dragon']:[]),...(r>=5?['shifted']:[])];const form=allowed.includes(d.form)?d.form:'original';const label={original:'原貌',half:'半龙',dragon:'真龙',shifted:'化形'};const wings=d.wings_exposed===true||form==='dragon';const maxLR=r===5?2:r===4?1:0,maxLA=r===5?3:r===4?2:0;const lr=Number.isInteger(d.resources?.resistance_left)?Math.max(0,Math.min(maxLR,d.resources.resistance_left)):maxLR;const la=Number.isInteger(battle.legendary_points)?Math.max(0,Math.min(maxLA,battle.legendary_points)):maxLA;const t={\"breath_recharge\":\"吐息充能：回合初1d6，5–6本回合一次常规吐息减1 MP，额外费用照付。\",\"fast_healing\":\"快速愈合：回合初有生命而半血以下恢复2PB。\",\"magic_absorption\":\"吸收魔法：法术豁免优势，每战首次成功抵抗敌法术回1MP并获3PB临时生命。\",\"treasure_sense\":\"宝藏感知：先攻+PB、免突袭、察觉调查优势。\",\"deadly_claws\":\"致命利爪：武器法术攻击重击19–20，已有更宽沿用；重击+2PB路线伤。\",\"dragon_majesty\":\"巨龙威仪：游说威吓察觉+PB，30尺敌抗龙威及恐慌劣势。\"};const ts=[...new Set(ar(h.traits).filter(k=>Object.hasOwn(t,k)))].slice(0,hIdx); %>\n形态 <%= label[form] %> <%= r>=2&&wings?'· 飞行 '+[0,0,30,40,60,80][r]+' 尺':'' %> · 宝库 <%= stage %> · DC +<%= Math.min(2,hIdx) %>。<%= r>=4?'传奇抗性 '+lr+'/'+maxLR+'，传奇行动 '+la+'/'+maxLA+'。':'' %> <%= fracture==='severe'?'裂痕严重：停新晋升及传奇抗性，保留次数。':fracture==='shaken'?'动摇：仅记录实际变化。':'' %>\n<% if(route==='chromatic'){const map={fire:'火焰',lightning:'闪电',poison:'毒素',acid:'强酸',cold:'寒冷'};const chosen=r>=4?Object.keys(map):[...new Set(ar(d.resist_choices).filter(k=>Object.hasOwn(map,k)))].slice(0,2); %>五色抗性 <%= chosen.map(k=>map[k]).join('、')||'待选' %>。<% }else{ %>当前路线抗性：<%= route==='platinum'?'光耀、寒冷':'心灵、力场' %>。<% } %>\n<% if(ts.length){ %>实装宝库特质：<%= ts.map(k=>t[k]).join('；') %><% } %><% if(projection||inLair&&r>=4){ %>\n<%= projection?'巢穴投影已展开（'+(hIdx===3?60:30)+'尺随身）':'真实巢址内（'+(r>=5?60:30)+'尺）' %>；先攻20每轮一次，同值其他生物先行。<% } %><% } %><% if(r<5&&Number(stat?.主角?.等级)>=[3,7,11,15,18][r]&&n.ascension_ready!==true&&fracture!=='severe'){ %>\n等级已达下一阶门槛；真实冒险进度满足后按本体置 ascension_ready，玩家确认晋升。<% } %><% } %><% } } %>","enabled":true,"strategy":{"type":"constant","keys":[],"keys_secondary":{"logic":"and_any","keys":[]},"scan_depth":2},"position":{"type":"at_depth","role":"system","depth":1,"order":130},"probability":100,"recursion":{"prevent_incoming":true,"prevent_outgoing":true,"delay_until":null},"effect":{"sticky":null,"cooldown":null,"delay":null}},{"uid":1,"name":"[mvu_plot] 真龙化身主持原则","content":"<% {const stat=typeof getvar==='function'?getvar('stat_data',{scope:'message',withMsg:{},defaults:{}}):{};const raw=stat?.拓展?.神话道途;const n=raw?.mythic;const d=raw?.path_state?.true_dragon_incarnation;if(n?.enabled===true&&n.path_id==='true_dragon_incarnation'&&n.legend_renounced!==true&&Number.isInteger(n.mr)&&n.mr>=0&&n.mr<=5){const r=n.mr;const route=['platinum','chromatic','ruby'].includes(d?.route)?d.route:null;const names={platinum:'白金龙',chromatic:'五色龙',ruby:'红宝石龙'};const safe=(v,len=100)=>typeof v==='string'?v.replace(/[<>{}\\r\\n]/gu,' ').trim().slice(0,len):'';const ar=v=>Array.isArray(v)?v:[];const lv=Number(stat?.主角?.等级)||3;const pb=lv>=17?6:lv>=13?5:lv>=9?4:lv>=5?3:2;const h=d?.lair??{};const cap=[0,0,1,1,2,3][r];const hIdx=Math.max(0,Math.min(cap,['dormant','stirring','awakened','ascendant'].indexOf(h.stage)));const stage=['沉眠','萌动','觉醒','超凡'][hIdx];const battle=raw?.combat_state?.dragon??{};const fracture=d?.fracture?.state;const place=String(stat?.世界与场景?.当前区域??'')+' '+String(stat?.世界与场景?.当前地点??'');const locs=[stat?.世界与场景?.当前区域,stat?.世界与场景?.当前地点,stat?.世界与场景?.当前地点ID,stat?.冒险地图?.当前地点];const inLair=[h.site_id,h.site_name].some(x=>typeof x==='string'&&x.trim()&&locs.includes(x));const projection=r>=4&&hIdx>=2&&h.projection===true; %><% if(r>=1&&route){ %>只演绎当前路线、阶位、形态、已实装效果。龙的身体通过洞穴光线、翼避屋梁、爪尖拨动硬币等与当前行动有关的细节呈现，不每段重复鳞片威压，不因原貌写成力量消失。保留原职业、种族、信仰、文化与亲密关系；旁人依据实际所见所闻反应，不能自动跪拜、识破，守墓人自称吾、称对方汝。\n<% if(route==='platinum'){ %>白金龙逐渐关注受托者安危，承诺代价、弱者与受赠者本人意愿，可主动审判及严厉惩处。不强制行善。<% }else if(route==='chromatic'){ %>五色龙按当前偏好表现红龙骄傲、蓝龙秩序、绿龙操纵、黑龙残酷、白龙狩猎本能，可并存；领地、权力与财产更重要，允许真挚偏爱、赦免与慷慨。<% }else{ %>红宝石龙留意记忆差异、灵能感知与求知欲。萨迪沃的传说和跨世界记录并非费伦既成历史；回响自主决定、不等同读心。<% } %>\n不修改既成事实，不代玩家选择显形、接受赠礼、收服敌人、耗传奇抗性、进入神话阶段或决定阵营。冲突只对真实不确定部分检定，敌方重要不构成新增免疫。<% } %><% } } %>","enabled":true,"strategy":{"type":"constant","keys":[],"keys_secondary":{"logic":"and_any","keys":[]},"scan_depth":2},"position":{"type":"at_depth","role":"system","depth":1,"order":120},"probability":100,"recursion":{"prevent_incoming":true,"prevent_outgoing":true,"delay_until":null},"effect":{"sticky":null,"cooldown":null,"delay":null}},{"uid":2,"name":"[mvu_update] 真龙化身唯一记账方","content":"<% {const stat=typeof getvar==='function'?getvar('stat_data',{scope:'message',withMsg:{},defaults:{}}):{};const raw=stat?.拓展?.神话道途;const n=raw?.mythic;const d=raw?.path_state?.true_dragon_incarnation;if(n?.enabled===true&&n.path_id==='true_dragon_incarnation'&&n.legend_renounced!==true&&Number.isInteger(n.mr)&&n.mr>=0&&n.mr<=5){const r=n.mr;const route=['platinum','chromatic','ruby'].includes(d?.route)?d.route:null;const names={platinum:'白金龙',chromatic:'五色龙',ruby:'红宝石龙'};const safe=(v,len=100)=>typeof v==='string'?v.replace(/[<>{}\\r\\n]/gu,' ').trim().slice(0,len):'';const ar=v=>Array.isArray(v)?v:[];const lv=Number(stat?.主角?.等级)||3;const pb=lv>=17?6:lv>=13?5:lv>=9?4:lv>=5?3:2;const h=d?.lair??{};const cap=[0,0,1,1,2,3][r];const hIdx=Math.max(0,Math.min(cap,['dormant','stirring','awakened','ascendant'].indexOf(h.stage)));const stage=['沉眠','萌动','觉醒','超凡'][hIdx];const battle=raw?.combat_state?.dragon??{};const fracture=d?.fracture?.state;const place=String(stat?.世界与场景?.当前区域??'')+' '+String(stat?.世界与场景?.当前地点??'');const locs=[stat?.世界与场景?.当前区域,stat?.世界与场景?.当前地点,stat?.世界与场景?.当前地点ID,stat?.冒险地图?.当前地点];const inLair=[h.site_id,h.site_name].some(x=>typeof x==='string'&&x.trim()&&locs.includes(x));const projection=r>=4&&hIdx>=2&&h.projection===true; %><% if(r<5&&fracture!=='severe'){ %>本体等级门槛 MR Ⅰ/Ⅱ/Ⅲ/Ⅳ/Ⅴ 为3/7/11/15/18。最低等级与自然冒险进度实际成立时，仅可写 /拓展/神话道途/mythic/ascension_ready=true，待玩家确认。无固定导师、宝物或支线试炼。<% } %>\n战斗、形态、潜能、装备、宝库及休息资源以宿主真实记账为准。已记录的结果不是新指令；禁止直接替玩家扣MP、刷新锁、体型、装备、背包、事件或道途数据。由玩家主动提交本地动作；仅未实装效果交给主持裁定并保留可复核结果，不得二次修改本地已结算值。<% } } %>","enabled":true,"strategy":{"type":"constant","keys":[],"keys_secondary":{"logic":"and_any","keys":[]},"scan_depth":2},"position":{"type":"at_depth","role":"system","depth":1,"order":119},"probability":100,"recursion":{"prevent_incoming":true,"prevent_outgoing":true,"delay_until":null},"effect":{"sticky":null,"cooldown":null,"delay":null}},{"uid":20,"name":"[mvu_plot] 真龙化身 V3 · 已解锁战斗规则","content":"<% {const stat=typeof getvar==='function'?getvar('stat_data',{scope:'message',withMsg:{},defaults:{}}):{};const raw=stat?.拓展?.神话道途;const n=raw?.mythic;const d=raw?.path_state?.true_dragon_incarnation;if(n?.enabled===true&&n.path_id==='true_dragon_incarnation'&&n.legend_renounced!==true&&Number.isInteger(n.mr)&&n.mr>=0&&n.mr<=5){const r=n.mr;const route=['platinum','chromatic','ruby'].includes(d?.route)?d.route:null;const names={platinum:'白金龙',chromatic:'五色龙',ruby:'红宝石龙'};const safe=(v,len=100)=>typeof v==='string'?v.replace(/[<>{}\\r\\n]/gu,' ').trim().slice(0,len):'';const ar=v=>Array.isArray(v)?v:[];const lv=Number(stat?.主角?.等级)||3;const pb=lv>=17?6:lv>=13?5:lv>=9?4:lv>=5?3:2;const h=d?.lair??{};const cap=[0,0,1,1,2,3][r];const hIdx=Math.max(0,Math.min(cap,['dormant','stirring','awakened','ascendant'].indexOf(h.stage)));const stage=['沉眠','萌动','觉醒','超凡'][hIdx];const battle=raw?.combat_state?.dragon??{};const fracture=d?.fracture?.state;const place=String(stat?.世界与场景?.当前区域??'')+' '+String(stat?.世界与场景?.当前地点??'');const locs=[stat?.世界与场景?.当前区域,stat?.世界与场景?.当前地点,stat?.世界与场景?.当前地点ID,stat?.冒险地图?.当前地点];const inLair=[h.site_id,h.site_name].some(x=>typeof x==='string'&&x.trim()&&locs.includes(x));const projection=r>=4&&hIdx>=2&&h.projection===true; %><% if(r>=1&&route){const die=r>=4?10:8;const breath=(pb+1)+'d'+die; %>【真龙战斗】所有形态共享生命、装备、资源、法术与专注；装备与法器仍生效，同次攻击不叠第二套基础骰。龙语、鳞甲：无甲 13+敏捷/体质调整较高者，与已有AC择优；穿甲AC+1，盾牌按本体一次。<% if(r>=2){ %>展翼与收爪尾免费；盲视<%= r>=4?60:30 %>尺，只感知实际存在。<% } %><% if(r>=3){ %>附赠动作切换原貌、半龙、真龙，战外免费，不耗MP；真龙步速+10、近战触及+<%= r>=4?10:5 %>尺，回合首次命中额外1d8路线伤并按骰面提升；每短休或长休后首次真龙得8PB临时生命（若始终真龙则休整结束），切换不刷新。多重攻击或原职业完整攻击序列二选一：啃咬一次+双爪，动作如潮独立。龙威附赠1MP，<%= [0,0,0,30,60,90][r] %>尺感豁失败恐慌一分钟，每目标回合末重豁。<% } %>\n<% if(r>=2){ %>天生武器力量或敏捷较高+PB命中、同属性伤害一次；龙爪<%= r>=5?'3d8':r===4?'2d8':'1d8' %>挥砍，可一击改擒抱。<% if(r>=3){ %>啃咬<%= r>=5?'4d10+3d8':r===4?'3d10+2d8':'2d10+1d8' %>穿刺+路线伤；尾击<%= r>=5?'4d8':r===4?'3d8':'2d8' %>钝击、触及额外5尺。<% } } %>\nDC=max(8+PB+最高属性调整值,有效职业法术DC)+尚未计入宝库加值，≤35。基础吐息主动作或替换一次攻击，1MP；附赠动作2MP；三方式合计同回合一次。非施法不能法术反制；敌真实耗传奇抗性抵挡吐息/终极回1MP、其下次豁免−2，直接剥除不触发。<% if(r>=2){ %>法术、职业能力或武器附伤可任选保留原类型或路线转换；伤害原始d4→d6、d6→d8<%= r>=4?'、d8→d10':'' %>各只提升一次，治疗骰/基础武器骰不变。<% } %><%= r>=4?'原始免疫半伤，原始抗性全伤，不二次忽略。':'忽略抗性。' %> 混伤一次掷骰按类型均分；重击提升骰后翻倍。\n<% if(route==='platinum'){ %>【白金龙】<%= r>=4?45:30 %>尺锥：敏豁<%= breath %>光耀，对邪魔不死额外PB，成功总半伤；治疗吐息 PBd6<%= r>=3?'且清中毒、疾病、恐慌、麻痹':'' %>。<% if(r>=2){ %>力量豁免失败推20尺倒地，或武器攻击、力量检定劣势且所造成物理伤半减至下回合末。龙翼庇护反应1MP，使本人或30尺友受伤半减，先获3PB临时生命；15尺内攻击者推10尺。<% } %><% if(r>=3){ %>麻痹吐息2MP，体豁失败麻痹至目标下回合末。<% } %><% if(r===5){ %>终极巴哈姆特的吐息：3MP主动作，长休一次，60尺锥敏豁2PBd10力场+光耀无视抗免，成功半伤，死者化灰；60尺指定友治2PBd8、清非永久负面，死亡≤一小时、自愿且灵魂自由的指定者满血复活，身体毁有可辨遗存才重建。神话阶段白金光辉满血后重置传奇抗性并免费触发该治疗复活部分，十轮内同一反应可保护第二受同一伤害友军。<% } %>\n<% }else if(route==='chromatic'){ %>【五色龙】<%= r>=4?45:30 %>尺锥或<%= r>=4?90:60 %>×5尺线；火电酸敏豁、毒冰体豁，<%= breath %>元素伤，成功半伤。每目标单独记录实际五色伤，换元素先解除后一类型抗免至下回合末、追加PBd<%= r>=2?8:6 %>同元素；首击完全免疫不记，同一击多附伤择一、独立多击分开、追加不递归、脱战清空。<% if(r>=2){ %>击杀或击破关键防护得3PB临时生命，每战首次击败强敌或元素交替共享回1MP。尾扫反应1MP：近战受击或敌离开触及时先结算2d8+PB钝击与元素混伤，力豁失败倒地、速度0至当前回合末。<% } %><% if(r>=3){ %>龙后的威严：恐慌免疫者也感豁，失败保留行动但攻豁−2至你下回合末；攻恐慌、压制、半血以下敌优势，每回合首击+2PB路线伤。<% } %><% if(r===5){ %>终极五首吐息：3MP主动作长休一次，60尺锥敏豁2PBd10火电毒酸寒冷混伤无视抗免，成功半伤无控制，失败恐慌至你下回合末、免疫者依威严压制；其间有效命中触发一次元素交替。神话阶段龙后的愤怒满血重置终极次数并免费基础吐息，十轮内每自身回合首次常规吐息双向异元素，重叠分别结算、只一次费用。<% } %>\n<% }else{ %>【红宝石龙】异怪与灵能控制豁免优势，60尺联系愿交流的有思想者不等同读心，灵能无言语姿势。<%= r>=4?45:30 %>尺锥，宝石吐息<%= breath %>；失败另移动15尺或失反应且专注劣势至你下回合初，或选宝石专属；成功半伤无附效。紫晶力场/力豁：压向地面至多30尺、落地倒地；翡翠心灵/智豁：打断一条非永久心灵控制联系。<% if(r>=2){ %>念力偏转反应1MP：自己或30尺友受远攻/法术，攻击−PB或伤减半，另拉30尺敌15尺。<% } %><% if(r>=3){ %>水晶光耀/敏豁：破隐形至你下回合末；蓝宝石雷鸣/体豁：耳聋、阻言语施法至目标下回合末；黄玉暗蚀/体豁：禁止恢复生命、最大生命降实际所受伤至你下回合末，恢复上限不回血。灵能反制1MP同反应：60尺敌灵能/心爆/控思想法术智豁，失败中断并PBd8心灵；成功照常。重力奇点附赠1MP，60尺点15尺范围力豁，失败拉中心最近空位，飞行按真实高度坠落倒地。<% } %><% if(r===5){ %>终极萨迪沃的奇点：3MP主动作长休一次，60尺点半径25尺，智豁2PBd10力场心灵无视抗免；失败震慑至你下回合末并直接剥一层剩余传奇抗性；主动耗抗性改判仅半伤、不额外剥除。获本回合额外附赠动作。神话阶段多元回响满血后传60尺可见空位并额外主动作，十轮内每自身回合一项攻击/吐息/法术可从60尺可见另一位置发出，按该处射程掩护，回响无独立资源。<% } %><% } %>\n<% if(r>=4){ %>传奇抗性：本人豁免失败、生效前选耗一次改成功，无豁免效果不适用，长休刷新。传奇行动本人正常回合初补满，其他真实生物回合末一项、不耗反应：1点爪/尾/半速移动，2点振翼10尺自选敌敏豁失败2d6+力调钝伤倒地并可飞半速不借机；<%= r===5?'3点立即一次基础1MP吐息不另付MP。':'' %>额外行动不新增窗口、不能行动则无。<% } %><% if(r===5){ %>常驻龙类，免麻痹、魔法睡眠与恐慌；化形只取亲见外形及基本移动，不复制记忆、神职、传奇能力、装备，不借体型挤杀。神话阶段每长休一次，归零前玩家选择满血、解除昏迷与阻行动非永久控制，无动作反应MP；原伤不重复扣，一次致命事件只选一种保命来源，不拦无归零直接死亡。<% } %><% } %><% } } %>","enabled":true,"strategy":{"type":"selective","keys":["真龙","龙翼","龙威","吐息","元素交替","神话阶段","半龙","青年龙","成年龙","古龙","传奇抗性","武器攻击","战斗"],"keys_secondary":{"logic":"and_any","keys":[]},"scan_depth":2},"position":{"type":"at_depth","role":"system","depth":1,"order":100},"probability":100,"recursion":{"prevent_incoming":true,"prevent_outgoing":true,"delay_until":null},"effect":{"sticky":null,"cooldown":null,"delay":null}},{"uid":21,"name":"[mvu_plot] 真龙化身 V3 · 现实龙巢与所选路线","content":"<% {const stat=typeof getvar==='function'?getvar('stat_data',{scope:'message',withMsg:{},defaults:{}}):{};const raw=stat?.拓展?.神话道途;const n=raw?.mythic;const d=raw?.path_state?.true_dragon_incarnation;if(n?.enabled===true&&n.path_id==='true_dragon_incarnation'&&n.legend_renounced!==true&&Number.isInteger(n.mr)&&n.mr>=0&&n.mr<=5){const r=n.mr;const route=['platinum','chromatic','ruby'].includes(d?.route)?d.route:null;const names={platinum:'白金龙',chromatic:'五色龙',ruby:'红宝石龙'};const safe=(v,len=100)=>typeof v==='string'?v.replace(/[<>{}\\r\\n]/gu,' ').trim().slice(0,len):'';const ar=v=>Array.isArray(v)?v:[];const lv=Number(stat?.主角?.等级)||3;const pb=lv>=17?6:lv>=13?5:lv>=9?4:lv>=5?3:2;const h=d?.lair??{};const cap=[0,0,1,1,2,3][r];const hIdx=Math.max(0,Math.min(cap,['dormant','stirring','awakened','ascendant'].indexOf(h.stage)));const stage=['沉眠','萌动','觉醒','超凡'][hIdx];const battle=raw?.combat_state?.dragon??{};const fracture=d?.fracture?.state;const place=String(stat?.世界与场景?.当前区域??'')+' '+String(stat?.世界与场景?.当前地点??'');const locs=[stat?.世界与场景?.当前区域,stat?.世界与场景?.当前地点,stat?.世界与场景?.当前地点ID,stat?.冒险地图?.当前地点];const inLair=[h.site_id,h.site_name].some(x=>typeof x==='string'&&x.trim()&&locs.includes(x));const projection=r>=4&&hIdx>=2&&h.projection===true; %><% if(r>=1&&route){ %>【龙巢与宝库】私人空间营地非战斗进出并回原处，真实巢址需取得使用权，搬迁不复制。居民按真实到达、意愿与住处记录，不日常经营模拟。收藏按自有实际唯一实例ID、真实价或可靠成交记录，任务物品可仍随身展示（不可当实物再交付）、借物不计财富，开放阶段永久保留、取物撤依赖效果。\n当前宝库 <%= stage %>。<% if(fracture!=='severe'&&hIdx===0&&r>=2){ %>萌动条件：当前实物价值500金币或一件来历明确、玩家真正珍视的实物。<% }else if(fracture!=='severe'&&hIdx===1&&r>=4){ %>觉醒条件：5,000金币或两件独立来源藏品且一件改变人物/地点命运。<% }else if(fracture!=='severe'&&hIdx===2&&r>=5){ %>超凡条件：20,000金币或重大事件独特藏品加一件个人经历的不同藏品。<% } %>开库不消耗原物与财富。<% if(hIdx>=0){ %>龙巢休整解普通疲劳及中毒；一件武器/法器视为魔法、每回合首击/伤害法术+1d6路线伤。<% } %><% if(hIdx>=1){ %>任意地短休回半MP向下取整，龙巢休整2PB临时生命，DC+1；可再指定一件装备，防具/饰品专注优势及近战反伤PB。<% } %><% if(hIdx>=2){ %>龙巢休整另除可解诅咒及力竭，DC总+2；附伤升2d6，每战一次重击/五环以上施法15尺敏豁PBd6路线伤半伤，防具免重击额外伤。<% } %><% if(r>=4&&(projection||inLair)){ %>巢穴效果以主人为中心<%= projection?(hIdx===3?60:30):(r===5?60:30) %>尺，先攻20每轮一次，可使区域20尺见方形成困难地形/半身掩护。<% if(route==='platinum'){ %>友军每轮首伤减PB、魅惑恐慌豁免优势、敌对邪魔不死攻−1；选择30尺光墙阻敌远攻至下轮。<% }else if(route==='chromatic'){ %>每本人回合初选元素，敌困难地形；每敌每回合首伤主人反伤2PB，巢穴动作30×10尺元素爆发相应豁免PBd8失败倒地、成功半伤不倒。<% }else{ %>自愿友无声联系、免突袭、豁免+1，敌专注劣势，自身回合免费传15尺；巢穴动作交换两个目标位置，非自愿魅豁，任一成功不交换。<% } } %><% if(hIdx>=3){ %>龙巢休后全队4PB临时生命、选一路线抗性至下次长休；范围冲击共两次及命中下次豁免−1，防具全豁免+1。<% } %>临时生命不叠，附魔与特质长休换，空位可立即填。\n<% if(route==='platinum'&&r>=2){ %>龙之赠礼：按本人同意和愿望授永久本领，免费名额不限；相同来源效果升级/刷新。<%= r>=3?'可约骑乘共飞协同战斗。':'' %><%= r>=4?'可委托守护者。':'' %><%= r>=5?'可向共历灾难的群体扩展庇护。':'' %>赠礼不默认效忠好感婚恋。<% }else if(route==='chromatic'&&r>=2){ %>臣服与贡品：可向实际战败者或势力提出条款，记录承诺、利益、触发、违约、实付；威胁不等忠诚，未发生的交付不入库。<%= r>=3?'可任命代理人。':'' %><%= r>=4?'建立领地与定期贡约。':'' %><%= r>=5?'接受其他巨龙效忠及实际势力。':'' %><% }else if(route==='ruby'&&r>=2){ %>龙视：感知异界真实对应经历；<%= r>=3?'主动交流与技艺交换。':'' %><%= r>=4?'自愿实物交换及短暂来访，实物从交出方移除。':'' %><%= r>=5?'共享能力、共同施法或融合实际自愿经历。':'' %>回响独立人格，跨世界知识是可调查线索，不能当费伦亲历。<% } %><% if(r===5&&route!=='ruby'){ %>可偶遇自身回响，主动跨世界联络不是本路线专长。<% } %>\n真实巢址区域效果仅在该定居点，不自动远程转移、破解剧情锁或搬运囚犯。<% } %><% } } %>","enabled":true,"strategy":{"type":"selective","keys":["龙巢","宝库","藏品","龙之赠礼","臣服","贡品","回响","龙视","巢穴","移交"],"keys_secondary":{"logic":"and_any","keys":[]},"scan_depth":2},"position":{"type":"at_depth","role":"system","depth":1,"order":100},"probability":100,"recursion":{"prevent_incoming":true,"prevent_outgoing":true,"delay_until":null},"effect":{"sticky":null,"cooldown":null,"delay":null}},{"uid":22,"name":"[mvu_plot] 真龙化身 V3 · 裂痕与转入","content":"<% {const stat=typeof getvar==='function'?getvar('stat_data',{scope:'message',withMsg:{},defaults:{}}):{};const raw=stat?.拓展?.神话道途;const n=raw?.mythic;const d=raw?.path_state?.true_dragon_incarnation;if(n?.enabled===true&&n.path_id==='true_dragon_incarnation'&&n.legend_renounced!==true&&Number.isInteger(n.mr)&&n.mr>=0&&n.mr<=5){const r=n.mr;const route=['platinum','chromatic','ruby'].includes(d?.route)?d.route:null;const names={platinum:'白金龙',chromatic:'五色龙',ruby:'红宝石龙'};const safe=(v,len=100)=>typeof v==='string'?v.replace(/[<>{}\\r\\n]/gu,' ').trim().slice(0,len):'';const ar=v=>Array.isArray(v)?v:[];const lv=Number(stat?.主角?.等级)||3;const pb=lv>=17?6:lv>=13?5:lv>=9?4:lv>=5?3:2;const h=d?.lair??{};const cap=[0,0,1,1,2,3][r];const hIdx=Math.max(0,Math.min(cap,['dormant','stirring','awakened','ascendant'].indexOf(h.stage)));const stage=['沉眠','萌动','觉醒','超凡'][hIdx];const battle=raw?.combat_state?.dragon??{};const fracture=d?.fracture?.state;const place=String(stat?.世界与场景?.当前区域??'')+' '+String(stat?.世界与场景?.当前地点??'');const locs=[stat?.世界与场景?.当前区域,stat?.世界与场景?.当前地点,stat?.世界与场景?.当前地点ID,stat?.冒险地图?.当前地点];const inLair=[h.site_id,h.site_name].some(x=>typeof x==='string'&&x.trim()&&locs.includes(x));const projection=r>=4&&hIdx>=2&&h.projection===true; %><% if(r>=1&&route){ %>【本质裂痕】知情自愿、直接否定本质：<%= route==='platinum'?'蓄意出卖明确承诺庇护的无辜者。':route==='chromatic'?'永久交出支配自身或宝库的权利。':'永久把思考与记忆的最终决定权彻底移交他者。' %>首次动摇不扣资源，另一件独立未补救事件为严重，暂停新道途和宝库晋升及传奇抗性使用，保留次数；真实补救后移除对应记录。受迫、权宜、战败、慈善、撤退、清除有害记忆、拒师或普通理念冲突不计。<% if(r>=3){ %>可主动预览转入凡人传奇，恢复原生类型和装备，撤依赖能力，保留独立成长、复活、关系、真实财富及独立赠礼；实物移至可达容器或保留可取回清单，不吞物。<% } %><% } %><% } } %>","enabled":true,"strategy":{"type":"selective","keys":["裂痕","本质","粉碎火花","转入凡人传奇"],"keys_secondary":{"logic":"and_any","keys":[]},"scan_depth":2},"position":{"type":"at_depth","role":"system","depth":1,"order":100},"probability":100,"recursion":{"prevent_incoming":true,"prevent_outgoing":true,"delay_until":null},"effect":{"sticky":null,"cooldown":null,"delay":null}},{"uid":23,"name":"[mvu_plot] 真龙化身 · 已接受导师会面","content":"<% {const stat=typeof getvar==='function'?getvar('stat_data',{scope:'message',withMsg:{},defaults:{}}):{};const raw=stat?.拓展?.神话道途;const n=raw?.mythic;const d=raw?.path_state?.true_dragon_incarnation;if(n?.enabled===true&&n.path_id==='true_dragon_incarnation'&&n.legend_renounced!==true&&Number.isInteger(n.mr)&&n.mr>=0&&n.mr<=5){const r=n.mr;const route=['platinum','chromatic','ruby'].includes(d?.route)?d.route:null;const names={platinum:'白金龙',chromatic:'五色龙',ruby:'红宝石龙'};const safe=(v,len=100)=>typeof v==='string'?v.replace(/[<>{}\\r\\n]/gu,' ').trim().slice(0,len):'';const ar=v=>Array.isArray(v)?v:[];const lv=Number(stat?.主角?.等级)||3;const pb=lv>=17?6:lv>=13?5:lv>=9?4:lv>=5?3:2;const h=d?.lair??{};const cap=[0,0,1,1,2,3][r];const hIdx=Math.max(0,Math.min(cap,['dormant','stirring','awakened','ascendant'].indexOf(h.stage)));const stage=['沉眠','萌动','觉醒','超凡'][hIdx];const battle=raw?.combat_state?.dragon??{};const fracture=d?.fracture?.state;const place=String(stat?.世界与场景?.当前区域??'')+' '+String(stat?.世界与场景?.当前地点??'');const locs=[stat?.世界与场景?.当前区域,stat?.世界与场景?.当前地点,stat?.世界与场景?.当前地点ID,stat?.冒险地图?.当前地点];const inLair=[h.site_id,h.site_name].some(x=>typeof x==='string'&&x.trim()&&locs.includes(x));const projection=r>=4&&hIdx>=2&&h.projection===true; %><% if(r>=1&&route){const m=d?.mentor??{};const rs=Number(m.active_mr??0);const yes=Number.isInteger(rs)&&rs>=1;const source={\"platinum\":[\"老人分面包时数人数，询问守夜人是否吃过；若无人守夜主动提出替守一班。\",\"金丝雀靠近真实新入库藏品，询问选择理由；无藏品不捏造取得。\",\"邀请一起飞行，问玩家希望怕龙的人先看哪一面；可拒绝、落地、变形。\",\"一位金龙提出共护玩家已知危险地点；无领地讨论真实受赠者困难。\",\"来客等在巢外提出解决实际危险的请求；若无合适请求，则以客人身份赴宴。\"],\"chromatic\":[\"宝石或水面映出眼睛，询问是否遗失财产；若无则问最值得偷哪件。\",\"提出礼物与昂贵交换条件；仅报价不产债务。\",\"询问最危险部下的真实欲望，无部下可讨论真实对手。\",\"可提出接触龙巫教派系或巨龙机会，落实会面才记联系人。\",\"邀请平等盟约、效忠或公开竞争，允许拒绝，不自动写利益转移。\"],\"ruby\":[\"红色宫殿的声音修补星图，询问玩家来自哪颗星。\",\"提出陌生世界记忆，不替玩家承认。\",\"真实回响或假想分歧，询问玩家是否愿交流，不能擅自创建联系人。\",\"它可首次自称萨迪沃，但身份与记忆缺口仍可质疑和查证。\",\"询问将消失的记忆由谁保存，允许保留、共享、归还、研究或终止而非吞并玩家。\"]};if(yes&&!m.paused&&Number.isInteger(rs)&&rs>=1&&rs===r&&rs>(m.seen??0)){const mn=route==='platinum'?(m.identified?'巴哈姆特':'带金丝雀的老人'):route==='chromatic'?(m.identified?'提亚马特':'镜中女王'):(m.identified?'自称萨迪沃的回响':'红色宫殿里的声音'); %>【玩家已接受的导师会面】<%= mn %> · MR <%= 'ⅠⅡⅢⅣⅤ'[rs-1] %>。<%= source[route][rs-1] %> 可拒绝、推迟、反驳，已识破无需重复猜身份。不强迫来访、不代玩家签约，不以导师阻塞成长。<% } } %><% } } %>","enabled":true,"strategy":{"type":"constant","keys":[],"keys_secondary":{"logic":"and_any","keys":[]},"scan_depth":2},"position":{"type":"at_depth","role":"system","depth":1,"order":103},"probability":100,"recursion":{"prevent_incoming":true,"prevent_outgoing":true,"delay_until":null},"effect":{"sticky":null,"cooldown":null,"delay":null}},{"uid":24,"name":"[mvu_plot] 真龙化身 · 当前同伴与场景","content":"<% {const stat=typeof getvar==='function'?getvar('stat_data',{scope:'message',withMsg:{},defaults:{}}):{};const raw=stat?.拓展?.神话道途;const n=raw?.mythic;const d=raw?.path_state?.true_dragon_incarnation;if(n?.enabled===true&&n.path_id==='true_dragon_incarnation'&&n.legend_renounced!==true&&Number.isInteger(n.mr)&&n.mr>=0&&n.mr<=5){const r=n.mr;const route=['platinum','chromatic','ruby'].includes(d?.route)?d.route:null;const names={platinum:'白金龙',chromatic:'五色龙',ruby:'红宝石龙'};const safe=(v,len=100)=>typeof v==='string'?v.replace(/[<>{}\\r\\n]/gu,' ').trim().slice(0,len):'';const ar=v=>Array.isArray(v)?v:[];const lv=Number(stat?.主角?.等级)||3;const pb=lv>=17?6:lv>=13?5:lv>=9?4:lv>=5?3:2;const h=d?.lair??{};const cap=[0,0,1,1,2,3][r];const hIdx=Math.max(0,Math.min(cap,['dormant','stirring','awakened','ascendant'].indexOf(h.stage)));const stage=['沉眠','萌动','觉醒','超凡'][hIdx];const battle=raw?.combat_state?.dragon??{};const fracture=d?.fracture?.state;const place=String(stat?.世界与场景?.当前区域??'')+' '+String(stat?.世界与场景?.当前地点??'');const locs=[stat?.世界与场景?.当前区域,stat?.世界与场景?.当前地点,stat?.世界与场景?.当前地点ID,stat?.冒险地图?.当前地点];const inLair=[h.site_id,h.site_name].some(x=>typeof x==='string'&&x.trim()&&locs.includes(x));const projection=r>=4&&hIdx>=2&&h.projection===true; %><% if(r>=1&&route){const cmp=stat?.同伴档案??{};const present=k=>{const x=cmp[k];return x&&['队伍','在队','出战','随队','同行','队伍中','在队伍'].includes(x.位置)&&!['死亡','永久离队','未招募'].includes(x.状态);}; %><% if(route==='platinum'&&/安苏|龙之试炼|巨龙圣所|巨龙遗骸/u.test(place)){ %>现场青铜龙及死亡气息可感知，不凭血缘读取往事。实际复活先核死亡时间、灵魂自由及愿回；其他有据办法可尝试。<% } %><% if(present('莱埃泽尔')){ %>莱埃泽尔熟悉吉斯龙骑兵，骑乘按关系与现场态度回应；龙神力量不自动指挥契约龙。<% } %><% if(route==='chromatic'&&/阿弗纳斯/u.test(place)&&(present('威尔')||present('卡菈克'))){ %>可讨论龙后、魔鬼间真实利益冲突与具体交易，不自动解除契约。<% }else if(route==='platinum'&&present('卡菈克')&&r>=2){ %>若卡菈克已经主动提出触碰愿望，可按实际需求考虑赠礼；分清体表散热和引擎内故障，不预设已治愈。<% } %><% if(present('盖尔')){ %>盖尔可能关注正在变化的法器。<% } %><% if(route==='ruby'&&present('影心')){ %>影心可能谨慎看待记忆库，按她当前知情阶段决定具体理由。<% } %><% if(route==='platinum'&&r>=2&&present('阿斯代伦')){ %>阿斯代伦可能问赠礼可否收回，按关系发展。<% } %><% if(route==='ruby'&&/星界棱镜|灵能|主脑|耐色脑/u.test(place)){ %>感知眼前灵能干扰，不等同识破屏障、寄生物、隐藏身份各自真相。抵消单次控制须按实际能力。<% } %><% } %><% } } %>","enabled":true,"strategy":{"type":"selective","keys":["安苏","龙之试炼","莱埃泽尔","威尔","卡菈克","影心","盖尔","阿斯代伦","灵能","龙","龙巢"],"keys_secondary":{"logic":"and_any","keys":[]},"scan_depth":2},"position":{"type":"at_depth","role":"system","depth":1,"order":90},"probability":100,"recursion":{"prevent_incoming":true,"prevent_outgoing":true,"delay_until":null},"effect":{"sticky":null,"cooldown":null,"delay":null}}];
root.BG3OfficialDragonManifest=Object.freeze(manifest);root.BG3OfficialDragonRows=Object.freeze(rows);root.BG3OfficialDragonFactory=function({win,hub,bookName}){const window={parent:win,addEventListener(){},removeEventListener(){}};
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // src/paths/true_dragon_incarnation.mjs
  var true_dragon_incarnation_exports = {};
  __export(true_dragon_incarnation_exports, {
    createView: () => dragonView,
    default: () => true_dragon_incarnation_default,
    theme: () => dragonTheme
  });

  // src/registry/index.mjs
  var safe = (x) => typeof x === "string" && x.trim() !== "" && x.trim() === x && !["__proto__", "prototype", "constructor"].includes(x) && !/[\x00-\x1f]/.test(x);
  var obj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  var nat = (x) => Number.isSafeInteger(x) && x >= 0;
  function requireField(ok3, key3) {
    if (!ok3) throw new TypeError("道途模块字段无效：" + key3);
  }
  function freeze(tree) {
    if (tree && typeof tree === "object") {
      for (const child of Object.values(tree)) freeze(child);
      Object.freeze(tree);
    }
    return tree;
  }
  function validateTheme(input) {
    requireField(obj(input) && typeof input.badge === "function" && typeof input.heroClass === "string" && /^mp-[a-z][a-z0-9-]*$/.test(input.heroClass) && obj(input.vars) && Object.keys(input.vars).length === 2, "theme");
    const vars = {};
    for (const mode of ["obsidian", "parchment"]) {
      const src = input.vars[mode];
      requireField(obj(src), "theme.vars." + mode);
      const entries = Object.entries(src);
      requireField(entries.every(([k, v]) => /^--mp-[a-z][a-z0-9-]*$/.test(k) && typeof v === "string" && v.length > 0 && v.length <= 1024 && /^[a-z0-9#(),.% +/-]+$/i.test(v) && !v.includes("/*") && [...v.matchAll(/([a-z][a-z0-9-]*)\(/gi)].every(
        ([, fn]) => /^(?:rgb|rgba|hsl|hsla|var|calc|linear-gradient|radial-gradient|color-mix)$/i.test(fn)
      )), "theme.vars." + mode);
      vars[mode] = Object.fromEntries(entries);
    }
    const layout = {};
    for (const k of ["renderHero", "renderFrame"]) {
      if (input[k] === void 0) continue;
      requireField(typeof input[k] === "function", "theme." + k);
      layout[k] = input[k];
    }
    if (input.barTitle !== void 0) {
      requireField(safe(input.barTitle) && input.barTitle.length <= 64, "theme.barTitle");
      layout.barTitle = input.barTitle;
    }
    if (input.css !== void 0) {
      requireField(typeof input.css === "string" && input.css.length <= 65536 && !/@import\b|\burl\s*\(|image-set\s*\(/i.test(input.css), "theme.css");
      layout.css = input.css;
    }
    return freeze({ badge: input.badge, vars, heroClass: input.heroClass, ...layout });
  }
  function validatePath(input) {
    requireField(obj(input), "module");
    const { theme, ...data } = input;
    const p = structuredClone(data);
    if (theme !== void 0) p.theme = validateTheme(theme);
    for (const k of ["id", "name", "description", "summary"]) requireField(safe(p[k]), k);
    for (const k of ["awaken", "form"]) {
      const gate = p[k];
      requireField(obj(gate) && nat(gate.minRank) && gate.minRank <= 5 && obj(gate.resonance) && Object.entries(gate.resonance).every(([key3, v]) => safe(key3) && nat(v)), k);
    }
    requireField(p.form.minRank >= Math.max(1, p.awaken.minRank), "form.minRank");
    requireField(obj(p.abilities) && Object.keys(p.abilities).length === 5, "abilities");
    const ids = /* @__PURE__ */ new Set();
    for (let i = 1; i <= 5; i++) {
      requireField(Array.isArray(p.abilities[i]), "MR " + i);
      for (const a2 of p.abilities[i]) {
        requireField(obj(a2) && safe(a2.id) && safe(a2.name) && safe(a2.description) && nat(a2.cost) && !ids.has(a2.id), "abilities." + i);
        ids.add(a2.id);
      }
    }
    requireField(Array.isArray(p.worldbook), "worldbook");
    const uids = /* @__PURE__ */ new Set();
    for (const entry of p.worldbook) {
      requireField(obj(entry) && nat(entry.uid) && !uids.has(entry.uid) && safe(entry.comment) && Array.isArray(entry.key) && entry.key.length > 0 && entry.key.every(safe) && typeof entry.content === "string" && entry.content.trim(), "worldbook.entry");
      uids.add(entry.uid);
    }
    return freeze(p);
  }
  var PathRegistry = class {
    #items = /* @__PURE__ */ new Map();
    constructor(modules = []) {
      for (const spec of modules) this.register(spec);
    }
    register(spec) {
      const p = validatePath(spec);
      if (this.has(p.id)) throw new Error("重复的道途 ID：" + p.id);
      const used = new Set(this.list().flatMap((m) => m.worldbook.map((w) => w.uid)));
      if (p.worldbook.some((w) => used.has(w.uid))) throw new Error("道途世界书 UID 重复");
      this.#items.set(p.id, p);
      return p;
    }
    has(id2) {
      return this.#items.has(id2);
    }
    get(id2) {
      return this.#items.get(id2);
    }
    list() {
      return Array.from(this.#items.values());
    }
    renderSummary(id2) {
      return this.get(id2)?.summary ?? "";
    }
  };

  // src/data/dragon-v3-data.mjs
  var DRAGON = "true_dragon_incarnation";
  var DRAGON_LEVELS = Object.freeze([3, 7, 11, 15, 18]);
  var DRAGON_PHASES = Object.freeze(["未觉醒", "龙鳞", "半龙", "青年龙", "成年龙", "古龙"]);
  var DRAGON_FLY_SPEED = Object.freeze([0, 0, 30, 40, 60, 80]);
  var DRAGON_BREATH_RANGE = Object.freeze([0, 30, 30, 30, 45, 45]);
  var DRAGON_LINE_RANGE = Object.freeze([0, 60, 60, 60, 90, 90]);
  var DRAGON_FRIGHT_RANGE = Object.freeze([0, 0, 0, 30, 60, 90]);
  var DRAGON_BLINDSIGHT = Object.freeze([0, 0, 30, 30, 60, 60]);
  var DRAGON_REACH_BONUS = Object.freeze([0, 0, 0, 5, 10, 10]);
  var DRAGON_LR_MAX = Object.freeze([0, 0, 0, 0, 1, 2]);
  var DRAGON_LA_MAX = Object.freeze([0, 0, 0, 0, 2, 3]);
  var DRAGON_HOARD_MAX_STAGE = Object.freeze(["dormant", "dormant", "stirring", "stirring", "awakened", "ascendant"]);
  var DRAGON_HOARD_ORDER = Object.freeze(["dormant", "stirring", "awakened", "ascendant"]);
  var DRAGON_FORMS = Object.freeze({
    original: { id: "original", name: "原貌", desc: "保留原本外貌与体型，Ⅱ阶起仍可展开双翼飞行，全部道途能力常驻有效。" },
    half: { id: "half", name: "半龙", desc: "显露龙翼、利爪与龙尾（Ⅱ阶起可用龙爪与 30/40/60/80 尺飞行）。" },
    dragon: { id: "dragon", name: "真龙", desc: "完整真龙形态（Ⅲ阶大型、Ⅳ阶巨型、Ⅴ阶超巨型；地面速度 +10 尺、触及 +5/+10 尺、每回合首击 +1d8、休整后首变获 8×PB 临时生命）。" },
    shifted: { id: "shifted", name: "化形", desc: "古龙专属（Ⅴ阶）：化为曾观察过的类人或野兽外形，保留龙类本质与基本运动方式。" }
  });
  var DRAGON_ROUTES = Object.freeze({
    platinum: {
      id: "platinum",
      name: "白金龙",
      deity: "巴哈姆特",
      color: "#d8e4f5",
      accent: "#e2c275",
      notice: "一群逃难者中，谁会被落在最后",
      specialty: "群体救援、复活、光耀吐息、控制",
      gameplay: "授予龙之赠礼，选择守护者，为领地提供庇护",
      damage_types: ["radiant"],
      resistances: ["光耀", "寒冷"],
      exclusive_label: "龙之赠礼",
      mythic_phase_name: "白金光辉",
      ultimate_name: "巴哈姆特的吐息",
      reaction_name: "龙翼庇护",
      mentor_anonymous: "带着金丝雀的老人",
      mentor_true_name: "巴哈姆特",
      summary: "以光耀与庇护守护弱者，亦能以白金烈焰严厉审判施暴者；可授予永久龙之赠礼，五阶释放群体治疗与一小时内复活。",
      prompt: "优先呈现谁需要保护、谁在利用弱者、承诺的代价与受赠者本人的意愿。允许主动审判与严厉惩处。守护对象有自己的选择。正义与仁慈都能带来决定性胜利。"
    },
    chromatic: {
      id: "chromatic",
      name: "五色龙",
      deity: "提亚马特",
      color: "#d86655",
      accent: "#e2a45c",
      notice: "眼前这座城究竟听谁的命令",
      specialty: "五种伤害、恐惧、连续攻击",
      gameplay: "接受臣服、收取贡品、争夺领地与其他巨龙的效忠",
      damage_types: ["fire", "lightning", "poison", "acid", "cold"],
      resistances: ["自选五色二项（Ⅳ阶起全部五种）"],
      exclusive_label: "臣服与贡品",
      mythic_phase_name: "龙后的愤怒",
      ultimate_name: "五首吐息",
      reaction_name: "尾扫",
      mentor_anonymous: "镜中的女王",
      mentor_true_name: "提亚马特",
      summary: "驾驭火电毒酸寒五色元素交替破抗破免，以龙威压制强敌（甚至令恐慌免疫者攻豁 -2），接受战败者臣服与定期贡约。",
      prompt: "按当前偏好表现红龙的骄傲、蓝龙的秩序、绿龙的操纵、黑龙的残酷或白龙的狩猎本能。可以兼有多项。优先展现争夺、威胁与所有权。允许真挚偏爱、策略性宽恕及慷慨的奖赏，记住敌人和部下各自的底线。"
    },
    ruby: {
      id: "ruby",
      name: "红宝石龙",
      deity: "萨迪沃",
      color: "#d94c7a",
      accent: "#c8a6ff",
      notice: "为什么一件陌生的东西会让自己如此怀念",
      specialty: "心灵感应、重力、传送、灵能反制",
      gameplay: "接触其他世界的自己，交换记忆、技艺与实物",
      damage_types: ["force", "psychic"],
      resistances: ["心灵", "力场"],
      exclusive_label: "龙视",
      mythic_phase_name: "多元回响",
      ultimate_name: "萨迪沃的奇点",
      reaction_name: "念力偏转 / 灵能反制",
      mentor_anonymous: "红色宫殿里的声音",
      mentor_true_name: "萨迪沃的回响",
      summary: "擅长心灵感应、力场/心灵五系宝石吐息、重力奇点与灵能反制；通过「龙视」联络其他世界的自己交换记忆、技艺与实物。",
      prompt: "优先展现记忆差异、灵能感官与求知欲。感知某种联系不等于知道答案。回响具有独立选择。不能将噪声、梦境、其他世界的记录直接写成玩家在费伦亲历的历史。"
    }
  });
  var DRAGON_ROUTE_IDS = Object.freeze(Object.keys(DRAGON_ROUTES));
  var CHROMATIC_ELEMENTS = Object.freeze({
    fire: { id: "fire", name: "火焰", save: "敏捷" },
    lightning: { id: "lightning", name: "闪电", save: "敏捷" },
    acid: { id: "acid", name: "强酸", save: "敏捷" },
    poison: { id: "poison", name: "毒素", save: "体质" },
    cold: { id: "cold", name: "寒冷", save: "体质" }
  });
  var CHROMATIC_ELEMENT_IDS = Object.freeze(Object.keys(CHROMATIC_ELEMENTS));
  var RUBY_GEMS = Object.freeze({
    amethyst: { id: "amethyst", name: "紫晶", min_mr: 1, type: "力场", save: "力量", effect: "压向地面，飞行目标下降至多 30 尺，落地则倒地" },
    emerald: { id: "emerald", name: "翡翠", min_mr: 1, type: "心灵", save: "智力", effect: "打断目标当前维持的一条非永久心灵控制连接" },
    crystal: { id: "crystal", name: "水晶", min_mr: 3, type: "光耀", save: "敏捷", effect: "暴露真实轮廓，隐形失效，直至你下回合结束" },
    sapphire: { id: "sapphire", name: "蓝宝石", min_mr: 3, type: "雷鸣", save: "体质", effect: "震聋并阻断言语施法至该目标下回合结束" },
    topaz: { id: "topaz", name: "黄玉", min_mr: 3, type: "暗蚀", save: "体质", effect: "无法恢复生命，最大生命降低实际所受伤害值至你下回合结束（恢复上限不回血）" }
  });
  var DRAGON_NATURAL_WEAPONS = Object.freeze({
    claw: { name: "龙爪", min_mr: 2, dice: { 2: "1d8", 3: "1d8", 4: "2d8", 5: "3d8" }, dmgType: "挥砍", note: "可将一次攻击换为擒抱" },
    bite: { name: "啃咬", min_mr: 3, dice: { 3: "2d10", 4: "3d10", 5: "4d10" }, extra: { 3: "1d8", 4: "2d8", 5: "3d8" }, dmgType: "穿刺", note: "另加路线伤害" },
    tail: { name: "尾击", min_mr: 3, dice: { 3: "2d8", 4: "3d8", 5: "4d8" }, dmgType: "钝击", note: "额外触及 5 尺" }
  });
  var DRAGON_HOARD_STAGES = Object.freeze({
    dormant: {
      id: "dormant",
      name: "沉眠",
      min_mr: 1,
      wealth_gp: 0,
      story_req: "自动开放（不要求藏品）",
      attuned_cap: 1,
      trait_cap: 0,
      dc_bonus: 0,
      weapon_extra: "1d6",
      projection_radius: 0,
      benefit: "龙巢休息解除普通疲劳与中毒。1 件武器/法器视为魔法物品，每回合首次命中或伤害法术额外造成 1d6 路线伤害。"
    },
    stirring: {
      id: "stirring",
      name: "萌动",
      min_mr: 2,
      wealth_gp: 500,
      story_req: "一件能说清来历、且玩家明确珍视的实物",
      attuned_cap: 2,
      trait_cap: 1,
      dc_bonus: 1,
      weapon_extra: "1d6",
      projection_radius: 0,
      benefit: "任意地点短休回 MP 上限一半（向下取整）；龙巢休息获 2×PB 临时生命；法术与龙类能力 DC +1；可再附魔 1 件装备（防具/饰品赋专注优势与近战反伤 PB）。"
    },
    awakened: {
      id: "awakened",
      name: "觉醒",
      min_mr: 4,
      wealth_gp: 5e3,
      story_req: "两件来源不同的藏品，其中一件曾改变一名角色或一处地点的命运",
      attuned_cap: 2,
      trait_cap: 2,
      dc_bonus: 2,
      weapon_extra: "2d6",
      projection_radius: 30,
      benefit: "龙巢休息另除可解诅咒与力竭；DC +2；投影半径 30 尺；武器附伤升 2d6，每战 1 次重击或五环+法术引发 15 尺 PBd6 范围冲击（敏豁半伤）；防具免重击额外伤害。"
    },
    ascendant: {
      id: "ascendant",
      name: "超凡",
      min_mr: 5,
      wealth_gp: 2e4,
      story_req: "一件承载重大事件的独特藏品，配合一件记录个人经历的不同藏品",
      attuned_cap: 2,
      trait_cap: 3,
      dc_bonus: 2,
      weapon_extra: "2d6",
      projection_radius: 60,
      benefit: "投影半径 60 尺；龙巢休息后全队获 4×PB 临时生命及 1 种路线抗性；范围冲击每战共 2 次并使目标下次豁免 -1；防具全豁免 +1。"
    }
  });
  var DRAGON_TRAITS = Object.freeze({
    breath_recharge: { id: "breath_recharge", name: "吐息充能", desc: "本人回合开始投 1d6，5—6 时本回合一发常规吐息减免 1 MP（额外费用照付，骰值随回合保存）。" },
    fast_healing: { id: "fast_healing", name: "快速愈合", desc: "本人回合开始时生命高于零且低于一半，恢复 2×PB 生命。" },
    magic_absorption: { id: "magic_absorption", name: "吸收魔法", desc: "对法术豁免具有优势；每战首次成功抵抗敌方法术恢复 1 MP，并获 3×PB 临时生命。" },
    treasure_sense: { id: "treasure_sense", name: "宝藏感知", desc: "先攻 +PB，免疫突袭，察觉和调查检定具有优势。" },
    deadly_claws: { id: "deadly_claws", name: "致命利爪", desc: "武器与法术攻击天然 19—20 重击，重击额外造成 2×PB 路线伤害（已有更宽范围则沿用）。" },
    dragon_majesty: { id: "dragon_majesty", name: "巨龙威仪", desc: "游说、威吓及察觉 +PB，30 尺内敌人对恐慌和龙威的豁免具有劣势。" }
  });
  var DRAGON_TRAIT_IDS = Object.freeze(Object.keys(DRAGON_TRAITS));
  var DRAGON_BELL_EXAMPLE = Object.freeze({
    id: "ferryman_bell",
    name: "渡船人的铜铃",
    basis: "曾在浓雾中为难民指路",
    stages: {
      platinum: [
        "沉眠：迷途者能辨明铃声方向",
        "萌动：雾中 30 尺内盟友不会彼此走散",
        "觉醒：用反应令 30 尺内一名坠水或坠崖者移至最近安全落点",
        "超凡：每长休一次，以动作将 60 尺内自愿且遇险的人一起转移至视野内的一处安全地面"
      ],
      chromatic: [
        "沉眠：登船者能听懂持铃人的一句命令",
        "萌动：铃响时 30 尺内盟友抵抗强制位移具有优势",
        "觉醒：用动作迫使 30 尺内敌人力量豁免，失败向指定方向退让 15 尺",
        "超凡：每长休一次，指定长 60 尺通道，一分钟内敌人首次进入须感知豁免，失败被迫退出"
      ],
      ruby: [
        "沉眠：可重放最后一句在铃旁说过的话",
        "萌动：可让指定一人听见 60 尺内的无声讯息",
        "觉醒：用附赠动作与 30 尺内自愿盟友交换位置",
        "超凡：每长休一次，打开通往当天亲自停靠过的同位面码头的双向入口，持续一分钟"
      ]
    }
  });
  var DRAGON_MENTOR_SCENES = Object.freeze({
    platinum: [
      "老人分面包时先数了一遍人数。「还差一个。替你守夜的那位吃过了吗？」若无人守夜，改为主动替玩家守一班。",
      "一只金丝雀啄了啄新进宝库的物件。「它好像很喜欢。你呢？为什么偏偏留下这一件？」记住玩家真正给出的理由。",
      "他请玩家带他飞一程。途中问「如果有人害怕你，你希望他先看见你的哪一面？」允许落地、变形或拒绝。",
      "一位金龙愿意拜访领地，主动提出共同保护一处玩家已知的危险地点。若无领地，改为讨论一位受赠者遇到的困难。",
      "来客在龙巢外等候。「今天我有件事想托付给你。你愿意听吗？」从现实中未解决的危险选择请求；否则以客人身份赴宴。"
    ],
    chromatic: [
      "宝石或水面映出一只巨大的眼睛。「你清点了三次。说吧，少了什么？」若没有遗失物，她问最值得偷走的是哪件。",
      "她提出一份礼物与另一份明显更昂贵的交换条件。玩家可以只听报价或反过来开价。未接受不产生债务。",
      "「告诉我，你手下最危险的那个人，想要什么？」若没有部下，她会挑一位真实对手，讨论如何让对方为你办事。",
      "她提供一次接触龙巫教派系或其他巨龙的机会。允许玩家绕开她直接谈判。只在会面落实后记录联系人。",
      "「我给你留了一个位置。别急着道谢。先说说看，你准备拿什么来换？」回应改变双方对待彼此的方式。"
    ],
    ruby: [
      "红色宫殿里有人在修补一幅星图。每补上一颗星，就有另一颗熄灭。「你从哪一颗来？」",
      "它请玩家听一段陌生记忆。「这段回忆里有你的声音。你记得自己说过这句话吗？」不替玩家承认。",
      "第一个回响说出与玩家选择完全相反的决定。声音问「你愿意让他知道，你当时还有别的选择吗？」",
      "它第一次自称萨迪沃，或在已识破时承认自己的记忆有缺口。允许玩家向第三个来源求证。",
      "它请玩家决定一段即将消失的记忆应当由谁保存。允许分别保留、共享、交还本人、研究复苏或终止联络。不会自动吞并玩家。"
    ]
  });
  var DRAGON_API_MODES = Object.freeze({
    collect: "核对藏品实例与来历。分别说明市场价值、纪念意义及适用的故事条件。引用现有价格依据，无依据时数值留空。提出一个可用的收藏效果。不得决定宝库最终阶位。",
    grow: "生成沉眠、萌动、觉醒、超凡四段效果。每段指明新增或替换哪一条，保留原有附魔。核心用途来自一段真实经历，至少一项可用于非战斗场景。",
    gift: "阅读受赠者亲口表达的意愿与能力。给出一项改变实际处境的永久赠礼，说明独立生效还是依赖持续供能。不给赠礼暗加服从条款。",
    tribute: "区分自愿、恐惧、利益与控制。给出对方能履行的承诺、回报、明确的触发事件与违约可能。提案不算已交付。玩家可自行修改条款。",
    echo: "创建或续写同一回响。写一个与玩家共同的起点、一个分歧、一项可交换的知识或实物和对方真实诉求。新联动世界以玩家选择为准，不覆盖费伦事实。",
    resident: "核对入住同意及实际抵达。返回一项擅长的具体工作和在何种情形下会离开。没有发生的任务不发放奖励。",
    region: "说明地点、媒介、覆盖、持久性、事前可见的成本、反制与后续变化。用现有藏品解决实际困难。若目标超出当前范围，给出能立即保护的对象。"
  });
  var DRAGON_COMPANION_HOOKS = Object.freeze([
    "安苏与君主：白金龙能辨认青铜龙特征与死亡气息，不凭血缘读出博德安往事；复活先核查死亡时间与灵魂状态。",
    "莱埃泽尔与红龙：按她作为吉斯洋基战士对龙骑兵的理解回应，骑乘邀请视为尊重、试探或冒犯；五色龙不自动指挥契约红龙。",
    "威尔、卡菈克与阿弗纳斯：五色龙可将龙后与魔鬼矛盾作谈判筹码，不自动解除他人契约；白金龙赠礼区分体表散热与引擎故障。",
    "盖尔、影心与阿斯代伦：盖尔关注变化法器，影心对记忆库谨慎，阿斯代伦会先问赠礼能否收回；按实际知情阶段决定。",
    "蝌蚪、君主与耐色脑：红宝石龙识别灵能干扰并可反制单次控制；屏障、寄生与真实身份分别判断。"
  ]);

  // src/core/mentor-core.mjs
  var MENTOR_ANGEL = "celestial_ascendant";
  var MENTOR_DEVIL = "infernal_pactlord";
  var MENTOR_PATHS = /* @__PURE__ */ new Set([MENTOR_ANGEL, MENTOR_DEVIL]);
  var arr = (x) => Array.isArray(x) ? x : [];
  var clamp = (n, min, max, fb = min) => Number.isInteger(n) ? Math.max(min, Math.min(max, n)) : fb;
  function escapeMentorText(raw, maxLen = 240) {
    if (typeof raw !== "string") return "";
    return raw.replace(/<%|%>/g, " ").replace(/[<>]/g, " ").replace(/\{\{|\}\}/g, " ").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/gu, " ").trim().slice(0, maxLen);
  }
  function normalizeMentorState(raw, pathId, mr = 0) {
    const s = raw && typeof raw === "object" ? raw : {};
    const path = MENTOR_PATHS.has(s.path) ? s.path : MENTOR_PATHS.has(pathId) ? pathId : "";
    const offered = clamp(s.offered, 0, 5, 0);
    const seen = clamp(s.seen, 0, 5, 0);
    const paused = s.paused === true;
    const known = s.known === true || s.identified === true;
    const seenNoteIds = /* @__PURE__ */ new Set();
    const notes = [];
    for (const n of arr(s.notes)) {
      if (!n || typeof n !== "object") continue;
      const id2 = escapeMentorText(String(n.id ?? ""), 64);
      const text = escapeMentorText(String(n.text ?? ""), 180);
      if (!id2 || !text || seenNoteIds.has(id2)) continue;
      seenNoteIds.add(id2);
      notes.push({ id: id2, text });
    }
    const facts = arr(s.facts).filter((f) => f && typeof f === "object" && escapeMentorText(f.source_id, 64) && escapeMentorText(f.summary, 200)).map((f) => ({
      source_id: escapeMentorText(f.source_id, 64),
      hook: escapeMentorText(f.hook, 48),
      summary: escapeMentorText(f.summary, 200)
    })).slice(-40);
    const triggered_hooks = [...new Set(arr(s.triggered_hooks).map((x) => escapeMentorText(x, 120)).filter(Boolean))].slice(-60);
    const rawLetter = s.letter_of_intro && typeof s.letter_of_intro === "object" ? s.letter_of_intro : null;
    const letter_of_intro = rawLetter && ["offered", "held", "used"].includes(rawLetter.status) ? { status: rawLetter.status, receipt_id: escapeMentorText(rawLetter.receipt_id, 80) } : null;
    const rawPact = s.pact_proposal && typeof s.pact_proposal === "object" ? s.pact_proposal : null;
    const pact_proposal = rawPact ? {
      draft_text: escapeMentorText(rawPact.draft_text, 600),
      signed: rawPact.signed === true,
      rejected: rawPact.rejected === true,
      equal_guest_only: rawPact.equal_guest_only === true
    } : { draft_text: "", signed: false, rejected: false, equal_guest_only: false };
    const rawInv = s.pending_invite && typeof s.pending_invite === "object" ? s.pending_invite : null;
    const pending_invite = rawInv && Number.isInteger(rawInv.r) && rawInv.r === mr && mr >= 1 && mr <= 5 ? { r: rawInv.r, displayed: rawInv.displayed === true } : null;
    const rawSes = s.active_session && typeof s.active_session === "object" ? s.active_session : null;
    const active_session = rawSes && rawSes.path_id === path && Number.isInteger(rawSes.mr) && rawSes.mr === mr && ["opening", "talk"].includes(rawSes.kind) ? {
      branch_id: escapeMentorText(rawSes.branch_id, 80),
      path_id: path,
      mr: rawSes.mr,
      kind: rawSes.kind,
      msg_id: escapeMentorText(rawSes.msg_id, 80),
      question: escapeMentorText(rawSes.question, 300),
      hook_key: escapeMentorText(rawSes.hook_key, 120),
      hook_text: escapeMentorText(rawSes.hook_text, 400)
    } : null;
    return {
      path,
      offered,
      seen,
      paused,
      known,
      identified: known,
      notes: notes.slice(-6),
      facts,
      triggered_hooks,
      letter_of_intro,
      pact_proposal,
      pending_invite,
      active_session
    };
  }
  function mentorView(m, s = {}, action = "", safe2 = false) {
    const p = m?.path_id;
    const r = m?.mr;
    if (!m?.enabled || m?.legend_renounced || !MENTOR_PATHS.has(p) || !Number.isInteger(r) || r < 1 || r > 5 || !safe2) {
      return null;
    }
    if (s.path && s.path !== p) return null;
    if (action === "rest" && !s.paused && r > (s.offered || 0) && r > (s.seen || 0)) {
      return { kind: "invite", path: p, r };
    }
    if (action === "visit") {
      return { kind: r > (s.seen || 0) ? "opening" : "talk", path: p, r };
    }
    return null;
  }
  function mentorCommit(m, rawState = {}, e = {}, safe2 = true) {
    const s = normalizeMentorState(rawState, m?.path_id, m?.mr);
    const act = e.kind === "invite" ? "rest" : "visit";
    const v = mentorView(m, s, act, safe2);
    if (!v || e.path && e.path !== v.path || e.r != null && e.r !== v.r) {
      if (e.kind === "end_session") return { ...s, active_session: null };
      if (e.kind === "dismiss_invite") return { ...s, pending_invite: null };
      return s;
    }
    const t = structuredClone(s);
    t.path = v.path;
    switch (e.kind) {
      case "invite":
        if (v.kind === "invite" && e.displayed !== false) {
          t.offered = v.r;
          t.pending_invite = { r: v.r, displayed: true };
        }
        break;
      case "dismiss_invite":
        t.pending_invite = null;
        break;
      case "opening":
        if (v.kind === "opening") {
          t.seen = v.r;
          t.offered = Math.max(t.offered, v.r);
          t.pending_invite = null;
          if (v.path === MENTOR_ANGEL && v.r >= 2) {
            t.known = true;
            t.identified = true;
          }
          if (v.path === MENTOR_DEVIL && v.r >= 4) {
            t.known = true;
            t.identified = true;
          }
          if (e.hook_key && !t.triggered_hooks.includes(e.hook_key)) {
            t.triggered_hooks.push(e.hook_key);
          }
          if (e.fact_source_id && e.fact_summary) {
            t.facts = [...t.facts.filter((f) => f.source_id !== e.fact_source_id), { source_id: escapeMentorText(e.fact_source_id, 64), hook: escapeMentorText(e.fact_hook || "", 48), summary: escapeMentorText(e.fact_summary, 200) }].slice(-40);
          }
        }
        break;
      case "start_session":
        t.pending_invite = null;
        t.active_session = {
          branch_id: escapeMentorText(e.branch_id || "", 80),
          path_id: v.path,
          mr: v.r,
          kind: v.kind,
          msg_id: escapeMentorText(e.msg_id || "msg_" + Date.now().toString(36), 80),
          question: escapeMentorText(e.question || "", 300),
          hook_key: escapeMentorText(e.hook_key || "", 120),
          hook_text: escapeMentorText(e.hook_text || "", 400)
        };
        break;
      case "end_session":
        t.active_session = null;
        break;
      case "pause":
        t.paused = true;
        t.pending_invite = null;
        break;
      case "resume":
        t.paused = false;
        break;
      case "identified":
        t.known = true;
        t.identified = true;
        break;
      case "note": {
        const id2 = escapeMentorText(String(e.id || ""), 64);
        const text = escapeMentorText(String(e.text || ""), 180);
        if (id2 && text) {
          t.notes = [...t.notes.filter((x) => x.id !== id2), { id: id2, text }].slice(-6);
        }
        break;
      }
      case "record_fact": {
        const sid = escapeMentorText(String(e.source_id || ""), 64);
        const sum = escapeMentorText(String(e.summary || ""), 200);
        if (sid && sum) {
          t.facts = [...t.facts.filter((f) => f.source_id !== sid), { source_id: sid, hook: escapeMentorText(e.hook || "", 48), summary: sum }].slice(-40);
        }
        if (e.hook_key && !t.triggered_hooks.includes(e.hook_key)) {
          t.triggered_hooks.push(e.hook_key);
        }
        break;
      }
      case "letter_action": {
        if (v.path !== MENTOR_DEVIL) break;
        if (e.action === "offer") {
          if (!t.letter_of_intro) t.letter_of_intro = { status: "offered", receipt_id: "" };
        } else if (e.action === "accept") {
          t.letter_of_intro = { status: "held", receipt_id: "" };
        } else if (e.action === "lookup_success") {
          const rec = escapeMentorText(String(e.receipt_id || ""), 80);
          if (t.letter_of_intro?.status === "held" && rec) {
            t.letter_of_intro = { status: "used", receipt_id: rec };
          }
        } else if (e.action === "lookup_failed") {
        }
        break;
      }
      case "pact_draft_change": {
        if (v.path !== MENTOR_DEVIL) break;
        const nextText = escapeMentorText(String(e.draft_text || ""), 600);
        if (nextText !== t.pact_proposal.draft_text) {
          t.pact_proposal.draft_text = nextText;
          t.pact_proposal.signed = false;
        }
        break;
      }
      case "pact_sign": {
        if (v.path !== MENTOR_DEVIL) break;
        if (t.pact_proposal.draft_text && !t.pact_proposal.rejected) {
          t.pact_proposal.signed = true;
        }
        break;
      }
      case "pact_reject": {
        if (v.path !== MENTOR_DEVIL) break;
        t.pact_proposal.signed = false;
        t.pact_proposal.rejected = true;
        t.pact_proposal.equal_guest_only = true;
        if (e.also_pause_visits === true) t.paused = true;
        break;
      }
      case "pact_reopen": {
        if (v.path !== MENTOR_DEVIL) break;
        t.pact_proposal.rejected = false;
        t.pact_proposal.equal_guest_only = false;
        break;
      }
      default:
        return s;
    }
    return t;
  }

  // src/core/infernal-v21.mjs
  var INFERNAL = "infernal_pactlord";
  var INFERNAL_EDICT_IDS = Object.freeze(["decree_lockdown", "decree_exaction", "decree_monopoly"]);
  var INFERNAL_DECREES = Object.freeze({
    decree_lockdown: { id: "decree_lockdown", name: "封锁敕令", short: "禁传送 · 禁隐身 · 离域倒地", summary: "范围内敌人无法传送、位面转移、遁入以太或魔法隐身；每名敌人每回合首次试图脱离你或签约盟友触及、或尝试传送/隐身时，受 (PB)d6 炼狱真火并过力量豁免，失败速度归 0 且倒地至本回合末。" },
    decree_exaction: { id: "decree_exaction", name: "征税敕令", short: "屈膝失反应 · 夺取临血 · 减伤罚金", summary: "颁布瞬间及每回合开始，无动作指定范围内 1 敌过感知豁免：失败屈膝倒地、本轮失反应、你夺取 PB×4 临时生命且目标至下回合末伤害 -PB；成功仍受 PB×2 固定炼狱真火罚金。" },
    decree_monopoly: { id: "decree_monopoly", name: "垄断敕令", short: "施法/疗愈反噬 · 盟友专精特许", summary: "对敌：范围内敌人每回合首次施放 ≥1 环法术或回血受 (PB)d6 炼狱真火，疗愈减半且专注劣势。对友（免费附赠）：指定自身或 1 名自愿盟友签下专精特许（武器/徒手或单一法术学派），攻击 +2 且法术 DC +2（上限 35）或等效升 1 环。" }
  });
  var cap = (n) => n ? n + 2 : 0;
  var pbFor = (level, mr) => Number.isSafeInteger(level) && level >= 1 ? level >= 17 ? 6 : level >= 13 ? 5 : level >= 9 ? 4 : level >= 5 ? 3 : 2 : mr ? mr + 1 : 2;
  var clamp2 = (n, max) => Number.isInteger(n) ? Math.max(0, Math.min(n, max)) : 0;
  var nonNeg = (n) => Number.isInteger(n) && n >= 0 ? n : 0;
  var temps = ["weaver", "arbiter", "tyrant"];
  var fractures = ["none", "tarnished", "backlash"];
  var check = (ok3, msg) => {
    if (!ok3) throw new RangeError(msg);
  };
  function baseCombat() {
    return { active_powers: { decree_of_hellfire: false }, turn_flags: {}, round_flags: {}, combat_flags: {}, long_rest_flags: {} };
  }
  function infernalLimits(p, mr, level) {
    const pb = pbFor(level, mr);
    const baseCap = cap(mr);
    const locks = mr >= 2 ? nonNeg(p?.contract_locks) : 0;
    const unpaid = nonNeg(p?.unpaid_long_rest_debt);
    const effectiveCap = mr ? Math.max(1, baseCap - locks - unpaid) : 0;
    const deficitMax = p?.fracture === "backlash" ? Math.floor(pb / 2) : pb;
    const phase = ["未觉醒", "炼狱初契", "恶咒转嫁", "地狱敕令", "九狱法庭", "狱火真形"][mr] ?? "未觉醒";
    const penetration = mr >= 4 ? "穿透火焰免疫（免疫降抗性、抗性无视）" : mr >= 1 ? "无视火焰抗性" : "无";
    return {
      pb,
      mp_base_max: baseCap,
      locked_boon_mp: locks,
      unpaid_long_rest_debt: unpaid,
      mp_effective_max: effectiveCap,
      mp_max: effectiveCap,
      deficit_max: deficitMax,
      phase,
      penetration,
      court_state: mr < 4 ? "locked" : p?.court_state === "suppressed" ? "suppressed" : "expanded",
      creature_type: mr >= 5 ? "邪魔（魔鬼）" : null,
      fly_speed: mr >= 5 ? 40 : 0
    };
  }
  function normalizeInfernal(s, raw, old) {
    const m = s.mythic, mr = m.mr, p = raw?.path_state?.[INFERNAL] ?? {}, b = raw?.combat_state ?? {}, c = baseCombat();
    const fracture = fractures.includes(p.fracture) ? p.fracture : "none";
    const temperament = temps.includes(p.temperament) ? p.temperament : "weaver";
    const courtState = mr < 4 ? "locked" : p.court_state === "suppressed" ? "suppressed" : "expanded";
    const debt = clamp2(p.overdraft_debt, 8);
    const unpaid = clamp2(p.unpaid_long_rest_debt, 8);
    const legacyLocks = Array.isArray(p.contracts) ? p.contracts.filter((x) => x?.boon_status === "active" && x?.boon_granted?.type === "continuous").length : 0;
    const contractLocks = mr >= 2 ? Number.isInteger(p.contract_locks) ? nonNeg(p.contract_locks) : legacyLocks : 0;
    const rawLocks = p.long_rest_locks ?? {};
    const longRestLocks = { decree_of_hellfire: mr >= 5 ? rawLocks.decree_of_hellfire === 0 ? 0 : 1 : 0 };
    const legacyCoins = Array.isArray(p.soul_coins) ? p.soul_coins.filter((x) => x?.status === "held").length : 0;
    const soulCoins = mr >= 5 ? Number.isInteger(p.soul_coins) ? nonNeg(p.soul_coins) : legacyCoins : 0;
    s.path_state[INFERNAL] = {
      schema_version: "2.0",
      temperament,
      overdraft_debt: debt,
      unpaid_long_rest_debt: unpaid,
      contract_locks: contractLocks,
      court_state: courtState,
      long_rest_locks: longRestLocks,
      soul_coins: soulCoins,
      fracture,
      mentor: normalizeMentorState(p.mentor, INFERNAL, mr)
    };
    if (!old) {
      c.active_powers.decree_of_hellfire = mr >= 5 && b.active_powers?.decree_of_hellfire === true;
    }
    s.combat_state = c;
    const limits = infernalLimits(s.path_state[INFERNAL], mr);
    m.mp_current = Math.min(m.mp_current, limits.mp_effective_max);
    return s;
  }
  function stepInfernal(s, e) {
    const m = s.mythic, p = s.path_state[INFERNAL], c = s.combat_state, mr = m.mr;
    const rank2 = (n) => check(mr >= n, "当前阶位尚不可用");
    let effect = {};
    switch (e.type) {
      case "set_court":
        rank2(4);
        check(e.state === "expanded" || e.state === "suppressed", "九狱法庭状态无效");
        p.court_state = e.state;
        effect = { court_state: e.state };
        break;
      case "set_temperament":
        check(temps.includes(e.temperament), "炼狱气质无效");
        p.temperament = e.temperament;
        effect = { temperament: e.temperament };
        break;
      case "fracture":
        rank2(1);
        check(e.confirmed === true && ["violate", "repair"].includes(e.action), "须确认裂痕变动或合法修复");
        if (e.action === "repair") {
          p.fracture = "none";
        } else {
          p.fracture = p.fracture === "none" ? "tarnished" : "backlash";
          if (p.fracture === "backlash") m.ascension_ready = false;
        }
        effect = { fracture: p.fracture };
        break;
      case "short_rest":
        c.active_powers.decree_of_hellfire = false;
        if (p.overdraft_debt > 0) p.overdraft_debt = Math.max(0, p.overdraft_debt - 1);
        effect = { overdraft_debt: p.overdraft_debt };
        break;
      case "long_rest": {
        c.active_powers.decree_of_hellfire = false;
        p.unpaid_long_rest_debt = p.overdraft_debt;
        p.long_rest_locks = { decree_of_hellfire: mr >= 5 ? 1 : 0 };
        const lim = infernalLimits(p, mr, e.level);
        m.mp_current = lim.mp_effective_max;
        effect = { mp_restored: m.mp_current, unpaid_long_rest_debt: p.unpaid_long_rest_debt };
        const inv = mentorView(m, p.mentor, "rest", e.mentor_safe === true);
        if (inv) effect.mentor_invite = inv;
        break;
      }
      case "mentor_commit": {
        p.mentor = mentorCommit(m, p.mentor, e.event ?? {}, e.safe !== false);
        effect = { mentor: p.mentor };
        break;
      }
      case "start_combat":
      case "end_combat":
        c.active_powers.decree_of_hellfire = false;
        break;
      default:
        throw new RangeError("未知地狱契约主操作");
    }
    return { state: s, effect };
  }

  // src/core/action-receipt.mjs
  var LICH = "immortal_lich";
  var LICH_ACTIONS = Object.freeze({
    bone_bastion: [2, 1],
    spell_erosion: [2, 1],
    desecrated_ground: [4, 2],
    realm_of_the_dead: [5, 4],
    command_graveguard: [3, 0],
    absolute_death_verdict: [5, 0],
    corpse_rupture: [4, 0],
    graveguard_special: [3, 0],
    sanctuary: [4, 1],
    undead_control: [4, 1],
    stillness_resistance: [3, 1],
    necromantic_sight: [1, 0],
    corpse_anatomy: [2, 0]
  });
  var PATHS = Object.freeze({
    celestial_ascendant: { heaven_sword: 2, sacred_aura: 4, manifestation: 5, ultimate: 5 },
    infernal_pactlord: { edict: 2, court_of_nine_hells: 4, manifestation: 5 }
  });
  var cleanTarget = (v) => typeof v === "string" && v.length <= 160 && /^[^<>\x00-\x1f\x7f]+$/u.test(v) ? v.trim() : "";
  function normalizeActionReceipt(value, mythic) {
    if (!value || mythic?.enabled !== true || mythic.legend_renounced || value.path_id !== mythic.path_id) return;
    const { path_id, action_id, mp } = value;
    if (!Number.isInteger(mythic.mr) || !Number.isInteger(mp) || mp > 7) return;
    if (path_id === LICH) {
      if (!Object.hasOwn(LICH_ACTIONS, action_id)) return;
      const [rank2, floor] = LICH_ACTIONS[action_id];
      if (mythic.mr < rank2 || mp < floor) return;
      const target = cleanTarget(value.target), zone_center = cleanTarget(value.zone_center);
      const command = ["attack", "guard", "hold", "follow"].includes(value.command) ? value.command : null;
      if (action_id === "command_graveguard" && (!command || ["attack", "guard"].includes(command) && !target)) return;
      if (["desecrated_ground", "realm_of_the_dead"].includes(action_id) && !zone_center) return;
      if (["spell_erosion", "absolute_death_verdict", "undead_control"].includes(action_id) && !target) return;
      return {
        path_id,
        action_id,
        mp,
        ...target ? { target } : {},
        ...zone_center ? { zone_center } : {},
        ...command ? { command } : {},
        ...value.settled === true ? { settled: true } : {},
        ...value.temporary_hp === 25 && action_id === "realm_of_the_dead" ? { temporary_hp: 25 } : {}
      };
    }
    const actions = PATHS[path_id];
    if (!actions || !Object.hasOwn(actions, action_id) || mythic.mr < actions[action_id] || mp < (action_id === "ultimate" ? 0 : 1)) return;
    const receipt = { path_id, action_id, mp };
    if (action_id === "edict" || action_id === "court_of_nine_hells" && value.edict_id != null) {
      const target = cleanTarget(value.target);
      if (!target || !INFERNAL_EDICT_IDS.includes(value.edict_id)) return;
      Object.assign(receipt, { target, edict_id: value.edict_id });
    }
    return receipt;
  }

  // src/integration/sword-prose.mjs
  var PATH = "celestial_ascendant";
  function swordNarrationTicket(value) {
    const { floor, swipe, paid } = value ?? {};
    return Number.isSafeInteger(floor) && floor >= 0 && Number.isSafeInteger(swipe) && swipe >= 0 && [1, 2].includes(paid) ? { floor, swipe, paid } : void 0;
  }
  var swordIsActive = (s) => s?.mythic?.enabled === true && !s.mythic.legend_renounced && s.mythic.path_id === PATH && s.mythic.mr >= 2 && s.combat_state?.active_powers?.heaven_sword === true;
  function stageSwordNarration(before, after, floor, chat, user) {
    if (!swordIsActive(after) || swordIsActive(before) || floor?.当前遭遇?.战斗中 !== true || after.action_receipt?.action_id !== "heaven_sword") return after;
    const index = chat?.findLastIndex((row) => row && !row.is_user && !row.is_system) ?? -1;
    const paid = before?.mythic?.mp_current - after.mythic.mp_current;
    const ticket = swordNarrationTicket({ floor: index, swipe: chat?.[index]?.swipe_id ?? 0, paid });
    const offset = user && user.is_user && !user.is_system && chat?.at(-1) === user ? 2 : 1;
    if (!ticket || index !== chat.length - offset || paid !== after.action_receipt.mp) return after;
    return { ...after, sword_prose: ticket };
  }

  // src/core/celestial-v20.mjs
  var CELESTIAL = "celestial_ascendant";
  var CELESTIAL_ROUTES = Object.freeze({
    salvation: {
      id: "salvation",
      name: "救赎路线",
      en: "Redemption",
      short: "圣光护佑 · 守护之翼",
      summary: "以宽恕、托举与守护弱者为本：圣光护佑赋予临时生命、清除异常并提升法术豁免 DC；守护之翼以反应减半伤害或重掷豁免；与惩戒路线共用天界圣域。"
    },
    retribution: {
      id: "retribution",
      name: "惩戒路线",
      en: "Retribution",
      short: "天界神剑 · 圣怒连斩",
      summary: "以斩断恶行、铁血审判为本：天界神剑为攻击附注高额光耀；神话 Ⅱ 阶起神话之力于短休与长休均可回满，攻击动作可穿插低阶权能并对邪恶强敌扩大重击范围；共用天界圣域。"
    }
  });
  var CELESTIAL_SANCTUARY_TIERS = Object.freeze([
    null,
    { level: 1, name: "云海中的残破祭坛", relic_cap: 1, feature: "开放圣物供奉（1 槽）与基础圣印承载。" },
    { level: 2, name: "晨曦礼拜堂", relic_cap: 2, feature: "开放七美德圣印初铸（★）、供奉扩至 2 槽；解锁圣泉（圣域短/长休清 1 级力竭与常规毒病，全队获 PB×2 临时生命）。" },
    { level: 3, name: "白银圣殿", relic_cap: 3, feature: "开放圣印进阶强化（★★ → ★★★）、供奉扩至 3 槽。" },
    { level: 4, name: "浮空天界宫殿", relic_cap: 4, feature: "供奉扩至 4 槽；解锁高阶圣物共鸣（可指定 1 件已供奉圣物为主祭圣物，数值效果小幅升阶）。" },
    { level: 5, name: "七重天上圣城", relic_cap: 5, feature: "完整圣域、供奉达 5 槽；解锁七美德共鸣（4 名出战队员各戴 1 枚三星圣印时，全队抗邪魔/不死/异怪豁免 +1，每长休 1 次豁免失败重掷取高）。" }
  ]);
  var CELESTIAL_SEALS = Object.freeze({
    humility: {
      id: "humility",
      name: "谦逊",
      symbol: "白百合",
      tiers: {
        1: "所有豁免检定 +1。",
        2: "豁免 +1，对抗恐慌与魅惑豁免自带优势。",
        3: "豁免 +1，常驻免疫恐慌与魅惑。"
      }
    },
    charity: {
      id: "charity",
      name: "仁爱",
      symbol: "圣心",
      tiers: {
        1: "施放治疗法术或能力时，治疗量额外 +PB。",
        2: "治疗量 +PB，溢出治疗至多 PB×2 转为目标临时生命。",
        3: "维持上述效果；每回合首次治疗友军时，同时回复自身 PB×2 点生命（不超本次治疗量）。"
      }
    },
    chastity: {
      id: "chastity",
      name: "贞洁",
      symbol: "白鸽",
      tiers: {
        1: "对抗精神控制、惑控与附身豁免自带优势。",
        2: "维持上述优势，并获得心灵伤害抗性。",
        3: "获得心灵伤害抗性，免疫精神支配、附身夺舍与非自愿读心。"
      }
    },
    gratitude: {
      id: "gratitude",
      name: "感恩",
      symbol: "麦穗",
      tiers: {
        1: "每回合首次接受治疗时，额外恢复 +PB 点生命。",
        2: "每回合首次接受治疗时，额外恢复 +PB×2 点生命。",
        3: "维持上述额外回复，且同时获得 PB×2 点临时生命（遵循 5E 不叠加）。"
      }
    },
    temperance: {
      id: "temperance",
      name: "节制",
      symbol: "圣杯",
      tiers: {
        1: "每长休 1 次（非战或短休），恢复 1 项低阶职业资源（1–2 环槽 / 1 引导神力 / 2 气或术法点 / 1 狂暴或战技骰）。",
        2: "恢复额度升至中阶（至多 3 环槽 / 3 气或术法点 / 常规短休资源）。",
        3: "保留长休恢复；每场战斗首次消耗低或中阶职业资源（至多 3 环槽或基础职业点，不含动作如潮）时免除本次消耗。"
      }
    },
    patience: {
      id: "patience",
      name: "忍耐",
      symbol: "沙漏",
      tiers: {
        1: "最大生命值提高 +PB×2。",
        2: "最大生命值提高 +PB×4，短休生命骰额外 +PB。",
        3: "维持生命加成；每长休 1 次承受致命伤害时保留 1 点生命（遵循复生互斥铁律）。"
      }
    },
    diligence: {
      id: "diligence",
      name: "勤勉",
      symbol: "羽翼",
      tiers: {
        1: "先攻 +2，移动速度 +5 尺。",
        2: "先攻 +3，移动速度 +10 尺，战斗首轮无视困难地形。",
        3: "保留上述效果；每场战斗首回合额外获得 1 个附赠动作。"
      }
    }
  });
  var CELESTIAL_SEAL_IDS = Object.freeze(Object.keys(CELESTIAL_SEALS));
  var CELESTIAL_RELICS = Object.freeze({
    blood_of_lathander: {
      id: "blood_of_lathander",
      name: "洛山达之血",
      effect_name: "晨曦永照",
      summary: "全队获得暗蚀伤害抗性；每长休 1 次，任一队员濒死倒地时受晨曦救援恢复 PB×3 生命（遵循复生互斥）。",
      primary_boost: "主祭共鸣：晨曦救援提升至每长休 2 次。"
    },
    selunes_spear: {
      id: "selunes_spear",
      name: "塞伦涅的暗夜之矛",
      effect_name: "银月庇佑",
      summary: "全队获得 60 尺黑暗视觉，且感知豁免检定自带优势。",
      primary_boost: "主祭共鸣：黑暗视觉延至 120 尺，且全队感知豁免额外 +1。"
    },
    devotees_mace: {
      id: "devotees_mace",
      name: "信徒钉头锤",
      effect_name: "神恩祷告",
      summary: "全队每回合首次受到治疗时，额外恢复 1d4 点生命值。",
      primary_boost: "主祭共鸣：额外恢复提升至 1d6 点生命值。"
    },
    sacred_star: {
      id: "sacred_star",
      name: "神圣星辰",
      effect_name: "星辰裁决",
      summary: "每名队员每回合首次武器攻击命中，额外造成 1d4 点光耀伤害。",
      primary_boost: "主祭共鸣：额外光耀伤害提升至 1d6。"
    },
    idol_of_selune: {
      id: "idol_of_selune",
      name: "苏伦涅的神像",
      effect_name: "月光指引",
      summary: "全队察觉与洞悉检定 +2。",
      primary_boost: "主祭共鸣：全队察觉与洞悉检定提升至 +3。"
    },
    reviving_hands: {
      id: "reviving_hands",
      name: "复苏之手",
      effect_name: "仁慈之触",
      summary: "全队对倒地或濒死目标施加治疗时，额外恢复 PB×2 点生命值。",
      primary_boost: "主祭共鸣：额外恢复提升至 PB×3 点生命值。"
    },
    amulet_of_devout: {
      id: "amulet_of_devout",
      name: "虔诚护符",
      effect_name: "虔信共鸣",
      summary: "全队法术及职业能力豁免 DC +1（同类供奉加值不叠加）。",
      primary_boost: "主祭共鸣：额外赋予全队法术专注豁免优势（DC 加值仍封顶 +1）。"
    },
    luminous_armour: {
      id: "luminous_armour",
      name: "光耀甲",
      effect_name: "圣辉折射",
      summary: "队员每回合首次受到近战攻击后，对攻击者反弹 PB 点光耀伤害。",
      primary_boost: "主祭共鸣：反弹伤害提升至 PB+2 点光耀伤害。"
    }
  });
  var CELESTIAL_RELIC_IDS = Object.freeze(Object.keys(CELESTIAL_RELICS));
  var PHASES = ["未觉醒", "圣光初曜", "晨曦庇护", "圣堂飞升", "天光永昼", "炽天之主"];
  var str = (x, max = 80) => typeof x === "string" ? x.trim().slice(0, max) : "";
  var clamp3 = (n, min, max, fb = min) => Number.isInteger(n) ? Math.max(min, Math.min(max, n)) : fb;
  var pbFor2 = (level, mr) => Number.isSafeInteger(level) && level >= 1 ? level >= 17 ? 6 : level >= 13 ? 5 : level >= 9 ? 4 : level >= 5 ? 3 : 2 : mr ? mr + 1 : 2;
  var check2 = (ok3, msg = "天界飞升者操作无效") => {
    if (!ok3) throw new RangeError(msg);
  };
  function blankSeals() {
    return Object.fromEntries(CELESTIAL_SEAL_IDS.map((k) => [k, { stars: 0, wearer: "" }]));
  }
  function normalizeRelicEntry(raw) {
    if (typeof raw === "string" && Object.hasOwn(CELESTIAL_RELICS, raw)) {
      const r = CELESTIAL_RELICS[raw];
      return { id: r.id, name: r.name, effect_name: r.effect_name, summary: r.summary, primary_boost: r.primary_boost, custom: false };
    }
    if (raw && typeof raw === "object") {
      const rid = str(raw.id, 60);
      if (Object.hasOwn(CELESTIAL_RELICS, rid)) {
        const r = CELESTIAL_RELICS[rid];
        return { id: r.id, name: r.name, effect_name: r.effect_name, summary: r.summary, primary_boost: r.primary_boost, custom: false };
      }
      const name = str(raw.name, 60);
      const effectName = str(raw.effect_name, 40) || "神圣共鸣";
      const summary = str(raw.summary, 200);
      if (name && summary) {
        return { id: rid || "custom_" + name.slice(0, 20), name, effect_name: effectName, summary, primary_boost: str(raw.primary_boost, 120), custom: true };
      }
    }
    return null;
  }
  function sevenVirtuesActive(sanctuary) {
    if (!sanctuary || sanctuary.level < 5) return false;
    const wearers = /* @__PURE__ */ new Set();
    for (const sid of CELESTIAL_SEAL_IDS) {
      const s = sanctuary.seals?.[sid];
      if (s && s.stars >= 3 && s.wearer) wearers.add(s.wearer);
    }
    return wearers.size >= 4;
  }
  function celestialLimits(p, mr, level) {
    const pb = pbFor2(level, mr);
    const mpMax = mr > 0 ? mr + 2 : 0;
    const route = p?.route === "retribution" || p?.stance === "retribution" ? "retribution" : "salvation";
    const recovery = mr < 2 ? "长休" : route === "retribution" ? "短休与长休" : "长休（短休回半）";
    const shortRestRecover = mr < 2 ? 0 : route === "retribution" ? mpMax : Math.floor(mpMax / 2);
    const sanctuaryLv = mr > 0 ? clamp3(p?.sanctuary?.level, 1, mr, 1) : 0;
    const tier = CELESTIAL_SANCTUARY_TIERS[sanctuaryLv] ?? null;
    const fracture = p?.fracture === "stalled" ? "stalled" : p?.fracture === "dimmed" ? "dimmed" : "none";
    const stalled = fracture === "stalled";
    const resonanceActive = !stalled && sevenVirtuesActive(p?.sanctuary);
    return {
      pb,
      mp_max: mpMax,
      route,
      recovery,
      short_rest_recover: shortRestRecover,
      phase: PHASES[mr] ?? "未觉醒",
      sanctuary_level: sanctuaryLv,
      sanctuary_name: tier?.name ?? "未开启",
      relic_cap: tier?.relic_cap ?? 0,
      penetration: mr >= 4 ? "穿透光耀免疫（免疫降抗性、抗性无视）" : mr >= 1 ? "无视光耀抗性" : "无",
      fly_speed: mr >= 5 ? 40 : 0,
      creature_type: mr >= 5 ? "天界生物" : null,
      seven_virtues_active: resonanceActive,
      ascension_blocked: stalled
    };
  }
  function normalizeCelestial(s, raw = s) {
    const mr = s.mythic.mr;
    const p = raw?.path_state?.[CELESTIAL] ?? {};
    const route = p.route === "retribution" || p.stance === "retribution" ? "retribution" : "salvation";
    const fracture = p.fracture === "stalled" ? "stalled" : p.fracture === "dimmed" ? "dimmed" : "none";
    const rawSan = p.sanctuary ?? {};
    const sanLv = mr > 0 ? clamp3(rawSan.level, 1, mr, 1) : 0;
    const relicCap = sanLv > 0 ? CELESTIAL_SANCTUARY_TIERS[sanLv].relic_cap : 0;
    const seenRelics = /* @__PURE__ */ new Set();
    const relics = [];
    for (const item of Array.isArray(rawSan.relics) ? rawSan.relics : []) {
      const norm = normalizeRelicEntry(item);
      if (norm && !seenRelics.has(norm.id) && relics.length < relicCap) {
        seenRelics.add(norm.id);
        relics.push(norm);
      }
    }
    const primaryRelic = sanLv >= 4 && seenRelics.has(str(rawSan.primary_relic, 60)) ? str(rawSan.primary_relic, 60) : "";
    const seals = blankSeals();
    const usedWearers = /* @__PURE__ */ new Set();
    const rawSeals = rawSan.seals ?? {};
    for (const sid of CELESTIAL_SEAL_IDS) {
      const entry = rawSeals[sid] ?? {};
      const stars = clamp3(entry.stars, 0, 3, 0);
      let wearer = stars >= 1 ? str(entry.wearer, 40) : "";
      if (wearer && usedWearers.has(wearer)) wearer = "";
      if (wearer) usedWearers.add(wearer);
      seals[sid] = { stars, wearer };
    }
    const sanObj = {
      level: sanLv,
      relics,
      primary_relic: primaryRelic,
      seals,
      resonance_reroll: sanLv >= 5 && sevenVirtuesActive({ level: sanLv, seals }) ? rawSan.resonance_reroll === 0 ? 0 : 1 : 0
    };
    const rawLocks = p.long_rest_locks ?? {};
    const locks = {
      astral_salvation: mr >= 3 ? rawLocks.astral_salvation === 0 ? 0 : 1 : 0,
      dawn_of_light: mr >= 5 ? rawLocks.dawn_of_light === 0 ? 0 : 1 : 0
    };
    s.schema_version = "2.0";
    s.path_state[CELESTIAL] = {
      schema_version: "2.0",
      route,
      sanctuary: sanObj,
      long_rest_locks: locks,
      fracture,
      mentor: normalizeMentorState(p.mentor, CELESTIAL, mr)
    };
    s.combat_state = { active_powers: { dawn_of_light: mr >= 5 && raw?.combat_state?.active_powers?.dawn_of_light === true }, turn_flags: {}, round_flags: {}, combat_flags: {} };
    return s;
  }
  function stepCelestial(input, e) {
    const s = normalizeCelestial(structuredClone(input), input);
    const m = s.mythic;
    const p = s.path_state[CELESTIAL];
    const san = p.sanctuary;
    check2(m.enabled && m.path_id === CELESTIAL && !m.legend_renounced, "天界飞升者未处于有效状态");
    const mr = m.mr;
    const lim = celestialLimits(p, mr, e.level);
    const effect = {};
    switch (e.type) {
      case "set_route": {
        check2(e.route === "salvation" || e.route === "retribution", "路线无效");
        p.route = e.route;
        effect.route = e.route;
        break;
      }
      case "assign_seal": {
        check2(mr >= 1, "需先觉醒至神话 Ⅰ 阶");
        check2(CELESTIAL_SEAL_IDS.includes(e.seal_id), "未知美德圣印");
        const seal = san.seals[e.seal_id];
        check2(seal.stars >= 1, "该美德圣印尚未铸造");
        const wearer = str(e.wearer, 40);
        if (wearer) {
          for (const sid of CELESTIAL_SEAL_IDS) {
            if (sid !== e.seal_id && san.seals[sid].wearer === wearer) {
              san.seals[sid].wearer = "";
            }
          }
        }
        seal.wearer = wearer;
        san.resonance_reroll = san.level >= 5 && sevenVirtuesActive(san) ? san.resonance_reroll === 0 ? 0 : 1 : 0;
        effect.seal_id = e.seal_id;
        effect.wearer = wearer;
        break;
      }
      case "enshrine_relic": {
        check2(mr >= 1 && san.level >= 1, "天界圣域尚未开启");
        check2(san.relics.length < lim.relic_cap, `当前圣域最多供奉 ${lim.relic_cap} 件圣物`);
        const relic = normalizeRelicEntry(e.relic ?? e.relic_id);
        check2(relic, "无效圣物条目");
        check2(!san.relics.some((x) => x.id === relic.id), "该圣物已在供奉中");
        san.relics.push(relic);
        effect.enshrined = relic.id;
        break;
      }
      case "retrieve_relic": {
        const rid = str(e.relic_id, 60);
        const before = san.relics.length;
        san.relics = san.relics.filter((x) => x.id !== rid);
        check2(san.relics.length < before, "未找到对应供奉圣物");
        if (san.primary_relic === rid) san.primary_relic = "";
        effect.retrieved = rid;
        break;
      }
      case "set_primary_relic": {
        check2(san.level >= 4, "圣域 Lv.Ⅳ 起解锁主祭圣物");
        const rid = str(e.relic_id, 60);
        check2(rid === "" || san.relics.some((x) => x.id === rid), "仅可指定当前已供奉的圣物为主祭圣物");
        san.primary_relic = rid;
        effect.primary_relic = rid;
        break;
      }
      case "fracture": {
        check2(mr >= 1 && e.confirmed === true && ["violate", "atone"].includes(e.action), "须确认裂痕变更");
        if (e.action === "atone") {
          p.fracture = "none";
        } else {
          p.fracture = p.fracture === "none" ? "dimmed" : "stalled";
          if (p.fracture === "stalled") m.ascension_ready = false;
        }
        effect.fracture = p.fracture;
        break;
      }
      case "short_rest": {
        s.combat_state.active_powers.dawn_of_light = false;
        if (lim.short_rest_recover > 0) {
          m.mp_current = Math.min(lim.mp_max, m.mp_current + lim.short_rest_recover);
          effect.mp_restored = lim.short_rest_recover;
        }
        break;
      }
      case "long_rest": {
        s.combat_state.active_powers.dawn_of_light = false;
        m.mp_current = lim.mp_max;
        p.long_rest_locks = { astral_salvation: mr >= 3 ? 1 : 0, dawn_of_light: mr >= 5 ? 1 : 0 };
        if (san.level >= 5 && sevenVirtuesActive(san)) san.resonance_reroll = 1;
        effect.mp_restored = m.mp_current;
        const inv = mentorView(m, p.mentor, "rest", e.mentor_safe === true);
        if (inv) effect.mentor_invite = inv;
        break;
      }
      case "mentor_commit": {
        p.mentor = mentorCommit(m, p.mentor, e.event ?? {}, e.safe !== false);
        effect.mentor = p.mentor;
        break;
      }
      case "start_combat":
      case "end_combat":
      case "start_round":
      case "start_turn":
        if (e.type === "end_combat") s.combat_state.active_powers.dawn_of_light = false;
        break;
      default:
        throw new RangeError("未知天界飞升者操作");
    }
    return { state: s, effect };
  }

  // src/data/death-v3-data.mjs
  var DEATH_BRANCHES = Object.freeze({
    soul_shepherd: {
      id: "soul_shepherd",
      name: "冥河牧魂者",
      subtitle: "顺流 · 牧守灵魂",
      tagline: "引导亡魂归岸，斩断僭越复生，为生者停舟延命。",
      first_night: "灯光下，一纸征召令缝在男人的影子上。河水漫过墨迹，他终于能抬起脚了。可他走到水边，又停了下来。「有个马夫替我捎过一封信。我想问问他，那封信送到了没有。」他是渡口的第一位乘客。"
    },
    skeleton_king: {
      id: "skeleton_king",
      name: "逆流骸王",
      subtitle: "截流 · 支配死者",
      tagline: "逆流截断冥河，统御亡灵副官与死者军势，筑就沉渊不朽。",
      first_night: "河水沿着甲片向上流。死者扯下胸前的军徽，单膝跪下，等候命令。岸上的男人低头看了看自己的双手。「刚才……我一点也没感觉到。」你获得第一名副官（无魂披甲士兵），士兵的灵魂仍可自由离开，除非你主动扣留。"
    }
  });
  var SHEPHERD_ECHOES = Object.freeze({
    blade_echo: {
      id: "blade_echo",
      name: "断执武魂",
      short: "标记首击 +(PB)d6 · 重击 19–20",
      summary: "武器与徒手攻击命中背负「死亡预兆」的目标时，每回合首次额外造成 (PB)d6 苍白蚀伤，重击范围扩至 19–20。"
    },
    mirror_echo: {
      id: "mirror_echo",
      name: "明镜法魂",
      short: "重伤敌豁免 -1 · 反制/解除优势",
      summary: "施放伤害或控制法术时，目标若处于重伤（半血以下）对抗你的豁免额外 -1；反制法术与解除魔法检定自带优势。"
    },
    river_echo: {
      id: "river_echo",
      name: "渡川行魂",
      short: "先攻 +PB · 移速 +10 · 10 尺虚化滑步",
      summary: "先攻 +PB，移速 +10 尺；每回合可无消耗进行 1 次 10 尺灵界虚化滑步（无视实体阻挡与借机攻击）。"
    },
    mercy_echo: {
      id: "mercy_echo",
      name: "守望慈魂",
      short: "延缓死亡 60 尺 · 清控 + PB×2 临生",
      summary: "「延缓死亡」保护范围扩至 60 尺，触发时立刻为该盟友清除 1 项非永久控制并在缓刑结束后赋予 PB×2 临时生命。"
    },
    sentinel_echo: {
      id: "sentinel_echo",
      name: "静默哨魂",
      short: "60 尺真视灵界 · 察觉/洞悉 +PB",
      summary: "常驻 60 尺真视灵界（看穿隐形与灵体），察觉与洞悉检定 +PB（严守防剧透红线）。"
    }
  });
  var SHEPHERD_ECHO_IDS = Object.freeze(Object.keys(SHEPHERD_ECHOES));
  var FERRY_TIERS = Object.freeze([
    null,
    { level: 1, name: "浅滩渡口", echo_cap: 1, execute_hp: 0, dc_bonus: 0, summary: "开放 1 枚基础魂息槽，接待第一位渡客。" },
    { level: 2, name: "忘川泊岸", echo_cap: 2, execute_hp: 0, dc_bonus: 1, summary: "开放 2 枚基础魂息槽，神话豁免 DC +1（守 35 上限）。" },
    { level: 3, name: "支流津渡", echo_cap: 2, execute_hp: 45, dc_bonus: 1, summary: "解锁「死亡裁决」（≤45 HP）与独立「彼岸独有铭记」槽位；渡口休整清诅咒与力竭。" },
    { level: 4, name: "沉寂渡厅", echo_cap: 3, execute_hp: 70, dc_bonus: 2, summary: "基础魂息扩至 3 槽（与独有铭记并存），神话豁免 DC +2（守 35 上限），裁决线升至 70 HP。" },
    { level: 5, name: "永恒渡口", echo_cap: 3, execute_hp: 100, dc_bonus: 2, summary: "裁决线达 100 HP；渡口接纳无名者，全队休整获长效抗暗蚀与抗精神支配庇护。" }
  ]);
  var WITHERS_MENTOR_META = Object.freeze({
    anonymous_ledger_label: "账簿边注（无署名）",
    title_before_known: "守墓人",
    voice_note: "守墓人对白沿用游戏简中口吻，自称「吾」，称对方为「汝」，句子简短克制；与导师分歧不产生裂痕；未获知身份前界面与正文只称守墓人，未曾谋面时仅见无署名账簿边注。"
  });
  var WITHERS_SCENES = Object.freeze({
    soul_shepherd: [
      { rank: 1, title: "鞋一双", opening: "他在乘客的名字旁添上「鞋一双」。「此人尚有很长的路要走。汝可曾问过，他欲往何处？」" },
      { rank: 2, title: "多出的一日", opening: "若玩家曾延缓某人的死亡，他翻到对应的记录。「汝为他多争取了一日。他又是如何度过这一日的？」（按实际延长的时间调整台词）" },
      { rank: 3, title: "改页之名", opening: "他把一个名字抄到另一页。「此后，若再有人向吾索要这个灵魂，吾便叫他来见汝。」" },
      { rank: 4, title: "同日死者", opening: "「这些人死于同一日。汝又怎知，他们愿往同一处？」他让一名不愿随人群离开的亡魂说出自己的打算。" },
      { rank: 5, title: "渡者署名", opening: "他把笔递了过来。「吾已记下死者的姓名。至于送他们渡河之人……汝愿在何处署名？」" }
    ],
    skeleton_king: [
      { rank: 1, title: "跪者为谁", opening: "他翻过死者的手腕。「那名士兵早已离去。如今跪在汝面前的，又是谁？」" },
      { rank: 2, title: "旧主之信", opening: "「它们从前的主人也曾深信，它们会永远效忠于他。」他指向那件仍能控制亡灵的物品。" },
      { rank: 3, title: "多留几行", opening: "他的笔停在玩家的名字旁。「记下汝的死期并非难事。只是，吾恐怕得多留几行。」" },
      { rank: 4, title: "万军之声", opening: "「一万人皆能听见汝的号令。若其中一人向汝求饶，汝可听得见？」（若军中没有灵魂，他改问谁能替这些死者说话）" },
      { rank: 5, title: "臣民名册", opening: "他取出一本空白的名册。「那一本记载死者的姓名。这一本，记载汝的臣民。汝想先写下谁的名字？」" }
    ]
  });

  // src/core/lich-v21.mjs
  var LICH2 = "immortal_lich";
  var LICH_MANIFESTATIONS = Object.freeze({
    arcane: {
      id: "arcane",
      name: "秘法骸王",
      short: "法典融合 · 死灵秘印",
      summary: "1–5 阶法典可直接用 1/3/5/7/9 环本体法术位施放而不耗 MP（不二次扣费）；本体法术豁免 DC +1/+2/+3（上限 35）；施放死灵法术可触发死灵秘印。"
    },
    deathlord: {
      id: "deathlord",
      name: "冥渊死骑",
      short: "短休回满 · 吸血蚀刃",
      summary: "补全重甲与军用武器熟练；MR Ⅱ 起神话之力短休与长休均回满（4–5 阶法典明确每长休一次）；武器附带 1d6→2d6 苍白蚀伤并吸血回 PB 生命，额外攻击可用 1 攻替施 1–3 阶法典。"
    }
  });
  var LICH_POWERS = Object.freeze({
    deadly_magic: { id: "deadly_magic", name: "致命魔法", short: "豁免 -2 · 禁施法", summary: "每回合限 1 次，令 1 道法术或法典伤害无视暗蚀抗性并迫使目标豁免 -2，豁免失败至其下回合末无法施放 ≥1 环法术。" },
    withering_life: { id: "withering_life", name: "枯萎生命", short: "力/敏 -2 · 衰败伤 +PB", summary: "命中目标时同步削减其力量或敏捷检定 -2，并造成额外 PB 点持续衰败伤。" },
    magic_devourer: { id: "magic_devourer", name: "魔力吞噬者", short: "抗法/腐化魔法额外回能", summary: "成功抵抗敌方法术，或每次施放「腐化魔法」成功剥除增益后，额外结算一次回复 1 MP 与 PB×3 临时生命。" },
    indestructible_bones: { id: "indestructible_bones", name: "不灭之骨", short: "物理减伤 PB · 免重击额外伤", summary: "物理非魔法伤害减免 PB 点，免疫毒素、疾病与重击额外伤害。" },
    death_of_elements: { id: "death_of_elements", name: "元素之死", short: "元素转苍白蚀伤", summary: "可将任意元素法术/武器附伤转为苍白蚀伤并享受冥河穿透阶梯。" },
    fear_control: { id: "fear_control", name: "恐惧掌控", short: "恐慌/重伤敌攻 -2 · 亡灵优势", summary: "30 尺内陷入恐慌或重伤的敌人攻击检定 -2，且你的不死仆从与副官对其攻击自带优势。" }
  });
  var LICH_POWER_IDS = Object.freeze(Object.keys(LICH_POWERS));
  var LICH_WORKSHOP_PARTS = Object.freeze({
    adamantine_plating: { id: "adamantine_plating", group: "躯壳改造", name: "精金覆骨", summary: "AC +1，获非魔法物理抗性（已有则改为免疫重击额外伤害）。" },
    putrid_regeneration: { id: "putrid_regeneration", group: "躯壳改造", name: "腐肉再生质", summary: "自身回合开始若 HP > 0 且上轮未受光耀/火焰伤，自动回复 PB 点生命。" },
    bone_blade_limbs: { id: "bone_blade_limbs", group: "躯壳改造", name: "骸骨刃肢", summary: "近战触及 +5 尺；每回合首次近战命中额外 1d6 暗蚀（MR Ⅳ 起 2d6）。" },
    shadow_shroud: { id: "shadow_shroud", group: "灵体回路", name: "幽影魂衣", summary: "黑暗视觉延至 120 尺，微光/黑暗中隐匿优势且可用附赠动作沿阴影瞬移 30 尺。" },
    nether_sight: { id: "nether_sight", group: "灵体回路", name: "冥眼视界", summary: "30 尺盲视，攻击忽视半身掩护（严禁充当剧透雷达）。" },
    ethereal_afterimage: { id: "ethereal_afterimage", group: "灵体回路", name: "虚体残影", summary: "反应（1/战）短暂虚体化至下回合开始，获力场与光耀外全伤害抗性，移动不引发借机。" },
    spell_eater_rune: { id: "spell_eater_rune", group: "符印铭刻", name: "噬咒骨铭", summary: "法术豁免优势；反应（1/战）令针对自身的法术攻击劣势，或令 30 尺内敌方施法者本次专注豁免劣势。" },
    netherfire_core: { id: "netherfire_core", group: "符印铭刻", name: "冥火导流核", summary: "攻击与法术伤害可转苍白蚀伤（共享主人穿透阶梯），每回合首次蚀伤额外 +PB。" },
    soul_siphon_sigil: { id: "soul_siphon_sigil", group: "符印铭刻", name: "灵魂虹吸铭文", summary: "附赠动作（1/短休），30 尺活物过体质豁免，失败受 (PB)d6 暗蚀并回复副官等量生命（成功半伤）。" },
    phylactery_link: { id: "phylactery_link", group: "命匣共鸣", name: "命匣分灵契", summary: "反应，替 30 尺内主人分担一次攻击的一半伤害；同位面内主人随时感知其存亡方位。" },
    wailing_core: { id: "wailing_core", group: "命匣共鸣", name: "哀恸嚎声核", summary: "主动作或替 1 次攻击（1/战），20 尺敌我识别锥形，体质豁免失败受 (PB)d6 心灵+暗蚀并恐慌至其下回合末。" },
    blight_sac: { id: "blight_sac", group: "命匣共鸣", name: "腐朽瘟疫囊", summary: "每回合首次命中活物过体质豁免，失败至主人下回合末禁疗且受不死盟友暗蚀伤 +PB。" }
  });
  var LICH_WORKSHOP_PART_IDS = Object.freeze(Object.keys(LICH_WORKSHOP_PARTS));
  var pbFor3 = (level, mr) => Number.isSafeInteger(level) && level >= 1 ? level >= 17 ? 6 : level >= 13 ? 5 : level >= 9 ? 4 : level >= 5 ? 3 : 2 : mr ? mr + 1 : 2;
  var str2 = (x, max = 160) => typeof x === "string" ? x.trim().slice(0, max) : "";
  var esc = (x, max = 200) => str2(x, max).replace(new RegExp("<%|%>", "g"), " ").replace(/[<>]/g, " ").replace(/\{\{|\}\}/g, " ");
  var pick = (x, list) => list.includes(x) ? x : list[0];
  var uniq = (xs, allow, max) => [...new Set((Array.isArray(xs) ? xs : []).filter((x) => typeof x === "string" && allow.includes(x)))].slice(0, max);
  var safeStrList = (xs, max = 16) => [...new Set((Array.isArray(xs) ? xs : []).map((x) => esc(x, 180)).filter(Boolean))].slice(0, max);
  var yes = (ok3, msg) => {
    if (!ok3) throw new RangeError(msg || "终焉之主操作无效");
  };
  function deathVerdictThreshold(mr) {
    return mr >= 5 ? 100 : mr === 4 ? 70 : mr === 3 ? 45 : 0;
  }
  function lichLimits(p, mr, level) {
    const pb = pbFor3(level, mr);
    const branch = p?.branch === "soul_shepherd" ? "soul_shepherd" : p?.branch === "skeleton_king" ? "skeleton_king" : "undecided";
    const man = p?.manifestation === "deathlord" ? "deathlord" : "arcane";
    const mpMax = mr ? mr + 2 : 0;
    const powerSlots = mr >= 4 ? 2 : mr >= 2 ? 1 : 0;
    const workshopSlots = mr >= 5 ? 4 : mr >= 4 ? 3 : mr >= 2 ? 2 : 0;
    const ferryLv = mr >= 1 ? Math.max(1, Math.min(mr, p?.ferry?.level || mr)) : 0;
    const ferryTier = ferryLv ? FERRY_TIERS[ferryLv] : null;
    let recovery = "长休";
    if (mr >= 2) {
      recovery = branch === "skeleton_king" && man === "deathlord" ? "短休与长休（回满）" : "长休（短休回半）";
    }
    const shortRestRecover = mr < 2 ? 0 : branch === "skeleton_king" && man === "deathlord" ? mpMax : Math.floor(mpMax / 2);
    const phaseShepherd = ["未觉醒", "浅滩执灯", "忘川停舟", "虚幻支流", "沉寂截断", "永恒渡口"][mr] ?? "未觉醒";
    const phaseKing = ["未觉醒", "亡灵副官", "控制亡灵", "星界命匣", "亡灵军团", "死者的国度"][mr] ?? "未觉醒";
    const phase = branch === "soul_shepherd" ? phaseShepherd : branch === "skeleton_king" ? phaseKing : "营地的第一夜";
    const penetration = mr >= 4 ? "穿透暗蚀免疫（免疫降抗性、抗性无视）" : mr >= 1 ? "无视暗蚀抗性" : "无";
    return {
      pb,
      branch,
      manifestation: man,
      recovery,
      short_rest_recover: shortRestRecover,
      mp_max: mpMax,
      power_slots: powerSlots,
      workshop_slots: workshopSlots,
      ferry_level: ferryLv,
      echo_slots: ferryTier?.echo_cap ?? 0,
      execute_hp: deathVerdictThreshold(mr),
      dc_bonus: branch === "soul_shepherd" ? ferryTier?.dc_bonus ?? 0 : man === "arcane" ? mr >= 5 ? 3 : mr >= 3 ? 2 : mr >= 1 ? 1 : 0 : 0,
      phase,
      penetration,
      aura_state: mr < 4 ? "locked" : p?.aura_state === "suppressed" ? "suppressed" : "expanded",
      tributary_state: mr < 3 ? "locked" : p?.ferry?.tributary_state === "suppressed" ? "suppressed" : "expanded",
      creature_type: branch === "skeleton_king" && mr >= 5 ? "不死生物" : null,
      ascension_blocked: p?.fracture === "desynced"
    };
  }
  function normalizeWithersMentor(raw, mr) {
    const m = raw && typeof raw === "object" ? raw : {};
    const seenIds = /* @__PURE__ */ new Set();
    const notes = [];
    for (const x of Array.isArray(m.notes) ? m.notes : []) {
      if (!x || typeof x !== "object") continue;
      const id2 = esc(String(x.id ?? ""), 64);
      const text = esc(String(x.text ?? ""), 180);
      if (!id2 || !text || seenIds.has(id2)) continue;
      seenIds.add(id2);
      notes.push({ id: id2, text });
    }
    const rawSes = m.active_session && typeof m.active_session === "object" ? m.active_session : null;
    const active_session = rawSes && Number.isInteger(rawSes.mr) && rawSes.mr === mr && ["opening", "talk"].includes(rawSes.kind) ? { mr: rawSes.mr, kind: rawSes.kind, question: esc(rawSes.question || "", 300), msg_id: esc(rawSes.msg_id || "", 80) } : null;
    return {
      met_withers: m.met_withers === true,
      known: m.known === true,
      offered: Number.isInteger(m.offered) ? Math.max(0, Math.min(5, m.offered)) : 0,
      seen: Number.isInteger(m.seen) ? Math.max(0, Math.min(5, m.seen)) : 0,
      paused: m.paused === true,
      notes: notes.slice(-6),
      active_session
    };
  }
  function normalizeSoulRegistry(raw) {
    const out = {};
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      for (const [k, v] of Object.entries(raw)) {
        const sid = esc(k, 80);
        if (sid && ["ferried", "coin", "bound", "phylactery"].includes(v)) out[sid] = v;
      }
    }
    return out;
  }
  function normalizeLich(s, raw = s) {
    const mr = s.mythic.mr;
    const p = raw.path_state?.[LICH2] ?? {};
    const b = raw.combat_state ?? {};
    const isLegacyLich = mr >= 1 && !p.branch && (p.schema_version === "2.0" || p.manifestation || p.phylactery_status || p.lieutenant?.name || Array.isArray(p.powers) && p.powers.length > 0);
    const branch = p.branch === "soul_shepherd" ? "soul_shepherd" : p.branch === "skeleton_king" || isLegacyLich ? "skeleton_king" : "undecided";
    const migrationSnapshot = p.migration_snapshot ?? (isLegacyLich ? { migrated_from: "immortal_lich_v2.0", had_lieutenant: Boolean(p.lieutenant?.name), original_manifestation: p.manifestation || "arcane" } : null);
    const man = p.manifestation === "deathlord" ? "deathlord" : "arcane";
    const temperament = pick(p.temperament, ["scholar", "sovereign", "keeper"]);
    const phylStatus = pick(p.phylactery_status ?? p.phylactery?.vessel_status, ["intact", "damaged", "destroyed"]);
    const powerSlots = mr >= 4 ? 2 : mr >= 2 ? 1 : 0;
    const workshopSlots = mr >= 5 ? 4 : mr >= 4 ? 3 : mr >= 2 ? 2 : 0;
    const powers = uniq(p.powers, LICH_POWER_IDS, powerSlots);
    const auraState = mr < 4 ? "locked" : p.aura_state === "suppressed" ? "suppressed" : "expanded";
    const rawLocks = p.long_rest_locks ?? {};
    const locks = {
      deathlord_high_codex: mr >= 4 ? rawLocks.deathlord_high_codex === 0 ? 0 : 1 : 0,
      absolute_death: mr >= 5 ? rawLocks.absolute_death === 0 ? 0 : 1 : 0,
      flood_pale_river: mr >= 5 ? rawLocks.flood_pale_river === 0 ? 0 : 1 : 0
    };
    const rawLt = p.lieutenant ?? {};
    const hasExistingLt = Boolean(rawLt.name || rawLt.status === "active");
    const ltStatus = branch === "skeleton_king" && mr >= 1 ? hasExistingLt ? pick(rawLt.status, ["active", "reforming", "awaiting"]) : "active" : "locked";
    const forged = mr >= 2 ? uniq(rawLt.forged_parts, LICH_WORKSHOP_PART_IDS, 12) : [];
    const equipped = mr >= 2 ? uniq(rawLt.equipped_parts, forged, workshopSlots) : [];
    const lt = {
      status: ltStatus,
      name: branch === "skeleton_king" && mr >= 1 ? esc(rawLt.name, 80) || "无名甲士" : "",
      source: branch === "skeleton_king" && mr >= 1 ? esc(rawLt.source, 120) || "第一夜营地披甲遗骸（无魂）" : "",
      soul_mode: pick(rawLt.soul_mode, ["echo", "bound"]),
      bound_soul_id: esc(rawLt.bound_soul_id, 80),
      ally_index: esc(rawLt.ally_index, 80),
      slot_cap: workshopSlots,
      forged_parts: forged,
      equipped_parts: equipped,
      custom_inscriptions: mr >= 2 ? safeStrList(rawLt.custom_inscriptions, 8) : [],
      self_inscription: mr >= 3 ? esc(rawLt.self_inscription, 160) : ""
    };
    const rawFerry = p.ferry ?? {};
    const ferryLv = mr >= 1 ? Math.max(1, Math.min(mr, Number.isInteger(rawFerry.level) ? rawFerry.level : mr)) : 0;
    const echoCap = ferryLv ? FERRY_TIERS[ferryLv]?.echo_cap ?? 1 : 0;
    const ferry = {
      level: ferryLv,
      first_passenger_status: pick(rawFerry.first_passenger_status, ["waiting", "asked_letter", "ferried"]),
      standard_echoes: uniq(rawFerry.standard_echoes, SHEPHERD_ECHO_IDS, echoCap),
      unique_imprint: mr >= 3 && rawFerry.unique_imprint && typeof rawFerry.unique_imprint === "object" && esc(rawFerry.unique_imprint.name, 80) ? {
        source_id: esc(rawFerry.unique_imprint.source_id, 64),
        name: esc(rawFerry.unique_imprint.name, 80),
        effect: esc(rawFerry.unique_imprint.effect, 320),
        world_use: esc(rawFerry.unique_imprint.world_use, 240)
      } : null,
      ferried_souls: safeStrList(rawFerry.ferried_souls, 30),
      tributary_state: mr < 3 ? "locked" : rawFerry.tributary_state === "suppressed" ? "suppressed" : "expanded"
    };
    const fracture = pick(p.fracture, ["none", "flickering", "desynced"]);
    const soulRegistry = normalizeSoulRegistry(p.soul_registry);
    const mentor = normalizeWithersMentor(p.mentor, mr);
    const rawDelay = b.delay_death && typeof b.delay_death === "object" && b.delay_death.active ? b.delay_death : null;
    const delayDeath = rawDelay && esc(rawDelay.event_id, 64) ? { active: true, event_id: esc(rawDelay.event_id, 64), target: esc(rawDelay.target, 60), kind: pick(rawDelay.kind, ["lethal_hp", "instant_death", "soul_snatch"]) } : null;
    s.schema_version = "3.0";
    s.path_state[LICH2] = {
      schema_version: "3.0",
      branch,
      first_night_seen: p.first_night_seen === true || branch !== "undecided",
      manifestation: man,
      temperament,
      phylactery_status: phylStatus,
      powers,
      aura_state: auraState,
      long_rest_locks: locks,
      lieutenant: lt,
      ferry,
      soul_registry: soulRegistry,
      imprint_cache: p.imprint_cache && typeof p.imprint_cache === "object" ? p.imprint_cache : {},
      mentor,
      fracture,
      ...migrationSnapshot ? { migration_snapshot: migrationSnapshot } : {}
    };
    s.combat_state = {
      active_powers: {
        realm_of_the_dead: mr >= 5 && b.active_powers?.realm_of_the_dead === true,
        bone_bastion: b.active_powers?.bone_bastion ?? { active: false, temporary_hp: 0 }
      },
      delay_death: delayDeath,
      turn_flags: {},
      round_flags: {},
      combat_flags: {},
      long_rest_flags: { manifestation_switch_open: b.long_rest_flags?.manifestation_switch_open !== false }
    };
    return s;
  }
  function requireLichAdvance(s) {
    const p = s.path_state[LICH2];
    yes(p?.fracture !== "desynced", "本质裂痕二阶期间不能晋升");
  }
  function stepLich(raw, e) {
    const s = normalizeLich(structuredClone(raw));
    const m = s.mythic;
    const p = s.path_state[LICH2];
    const c = s.combat_state;
    const mr = m.mr;
    yes(m.enabled && m.path_id === LICH2 && !m.legend_renounced);
    const lim = lichLimits(p, mr, e.level);
    const effect = {};
    switch (e.type) {
      case "choose_branch": {
        yes(mr >= 1, "需先觉醒至神话 Ⅰ 阶");
        yes(p.branch === "undecided", "死亡道途分支已永久锁定，不可更改");
        yes(e.branch === "soul_shepherd" || e.branch === "skeleton_king", "无效分支");
        yes(e.confirmed === true, "须确认分支选择不可撤销");
        p.branch = e.branch;
        p.first_night_seen = true;
        if (e.branch === "soul_shepherd") {
          p.ferry.level = Math.max(1, mr);
          const startEcho = SHEPHERD_ECHO_IDS.includes(e.starting_echo) ? e.starting_echo : SHEPHERD_ECHO_IDS[0];
          p.ferry.standard_echoes = [startEcho];
          p.ferry.first_passenger_status = "waiting";
        } else {
          p.lieutenant.status = "active";
          if (!p.lieutenant.name) p.lieutenant.name = "无名甲士";
          if (!p.lieutenant.source) p.lieutenant.source = "第一夜营地披甲遗骸（无魂）";
        }
        effect.branch = p.branch;
        effect.skipped_scene = e.skip_scene === true;
        break;
      }
      case "set_echoes": {
        yes(p.branch === "soul_shepherd", "仅冥河牧魂者可装配渡客魂息");
        yes(Array.isArray(e.echoes) && e.echoes.length <= lim.echo_slots && e.echoes.every((x) => SHEPHERD_ECHO_IDS.includes(x)), "魂息选择无效或超过槽位上限");
        p.ferry.standard_echoes = [...new Set(e.echoes)];
        effect.standard_echoes = p.ferry.standard_echoes;
        break;
      }
      case "set_unique_imprint": {
        yes(p.branch === "soul_shepherd" && mr >= 3, "MR Ⅲ 起解锁独立彼岸铭记槽");
        if (!e.imprint) {
          p.ferry.unique_imprint = null;
        } else {
          const name = esc(e.imprint.name, 80);
          yes(name, "铭记名称不能为空");
          p.ferry.unique_imprint = {
            source_id: esc(e.imprint.source_id || "imp_" + Date.now().toString(36), 64),
            name,
            effect: esc(e.imprint.effect, 320),
            world_use: esc(e.imprint.world_use, 240)
          };
        }
        effect.unique_imprint = p.ferry.unique_imprint;
        break;
      }
      case "set_tributary": {
        yes(p.branch === "soul_shepherd" && mr >= 3, "MR Ⅲ 起解锁苍白支流");
        yes(e.state === "expanded" || e.state === "suppressed", "支流状态无效");
        p.ferry.tributary_state = e.state;
        effect.tributary_state = e.state;
        break;
      }
      case "claim_soul": {
        const sid = esc(e.soul_id, 80);
        const dest = e.destination;
        yes(sid && ["ferried", "coin", "bound", "phylactery"].includes(dest), "灵魂归属参数无效");
        const existing = p.soul_registry[sid];
        yes(!existing || existing === dest, `灵魂「${sid}」已归属于「${existing}」，受排他归属律禁止重复占用`);
        p.soul_registry[sid] = dest;
        if (dest === "ferried" && !p.ferry.ferried_souls.includes(sid)) {
          p.ferry.ferried_souls = [...p.ferry.ferried_souls, sid].slice(-30);
        }
        effect.soul_id = sid;
        effect.destination = dest;
        break;
      }
      case "delay_death_start": {
        yes(p.branch === "soul_shepherd" && mr >= 2, "MR Ⅱ 起解锁延缓死亡");
        const eid = esc(e.event_id, 64);
        yes(eid, "延缓死亡需要唯一事件编号");
        if (!c.delay_death) {
          c.delay_death = { active: true, event_id: eid, target: esc(e.target || "主角", 60), kind: pick(e.kind, ["lethal_hp", "instant_death", "soul_snatch"]) };
          effect.delayed = true;
        } else {
          effect.delayed = false;
          effect.already_active_id = c.delay_death.event_id;
        }
        break;
      }
      case "delay_death_resolve": {
        if (!c.delay_death) {
          effect.outcome = "none";
          break;
        }
        const cur = c.delay_death;
        c.delay_death = null;
        if (e.healed === true || e.combat_ended === true || e.source_cancelled === true) {
          effect.outcome = "saved";
        } else {
          effect.outcome = cur.kind === "lethal_hp" ? "dying_at_0hp_no_redamage" : cur.kind;
        }
        break;
      }
      case "set_manifestation": {
        yes(p.branch === "skeleton_king", "仅逆流骸王可切换战斗形态");
        yes(e.manifestation === "arcane" || e.manifestation === "deathlord", "战斗形态无效");
        yes(mr <= 1 || c.long_rest_flags.manifestation_switch_open === true || e.oocConfirmed === true, "仅可在长休后切换战斗形态");
        p.manifestation = e.manifestation;
        if (mr >= 2) c.long_rest_flags.manifestation_switch_open = false;
        effect.manifestation = e.manifestation;
        break;
      }
      case "set_powers": {
        yes(p.branch === "skeleton_king" && mr >= 2, "MR Ⅱ 起解锁亡灵专长");
        yes(Array.isArray(e.powers) && e.powers.length <= lim.power_slots && e.powers.every((x) => LICH_POWER_IDS.includes(x)), "亡灵专长选择无效或超过槽位上限");
        p.powers = [...new Set(e.powers)];
        effect.powers = p.powers;
        break;
      }
      case "set_aura": {
        yes(p.branch === "skeleton_king" && mr >= 4, "MR Ⅳ 起解锁冥渊死域");
        yes(e.state === "expanded" || e.state === "suppressed", "领域状态无效");
        p.aura_state = e.state;
        effect.aura_state = e.state;
        break;
      }
      case "update_lieutenant": {
        yes(p.branch === "skeleton_king" && mr >= 1, "仅逆流骸王可管理亡灵副官");
        if (e.name != null) p.lieutenant.name = esc(e.name, 80) || p.lieutenant.name;
        if (e.source != null) p.lieutenant.source = esc(e.source, 120);
        if (e.soul_mode === "echo" || e.soul_mode === "bound") {
          if (e.soul_mode === "bound") {
            yes(mr >= 3, "MR Ⅲ 起方可为副官束缚灵魂");
            if (e.bound_soul_id) {
              const sid = esc(e.bound_soul_id, 80);
              const curOwner = p.soul_registry[sid];
              yes(!curOwner || curOwner === "bound", `灵魂「${sid}」已被「${curOwner}」排他占用`);
              p.soul_registry[sid] = "bound";
              p.lieutenant.bound_soul_id = sid;
            }
          }
          p.lieutenant.soul_mode = e.soul_mode;
        }
        if (Array.isArray(e.equipped_parts) && mr >= 2) {
          p.lieutenant.equipped_parts = uniq(e.equipped_parts, LICH_WORKSHOP_PART_IDS, lim.workshop_slots);
        }
        if (e.self_inscription != null && mr >= 3) {
          p.lieutenant.self_inscription = esc(e.self_inscription, 160);
        }
        effect.lieutenant = p.lieutenant;
        break;
      }
      case "mentor_commit": {
        const ev = e.event ?? {};
        const mnt = p.mentor;
        if (ev.kind === "meet_withers") mnt.met_withers = true;
        else if (ev.kind === "identified") {
          mnt.met_withers = true;
          mnt.known = true;
        } else if (ev.kind === "pause") mnt.paused = true;
        else if (ev.kind === "resume") mnt.paused = false;
        else if (ev.kind === "invite" && !mnt.paused && mr > mnt.offered && mr > mnt.seen) mnt.offered = mr;
        else if (ev.kind === "start_session") {
          mnt.active_session = { mr, kind: mr > mnt.seen ? "opening" : "talk", question: esc(ev.question || "", 300), msg_id: esc(ev.msg_id || "wm_" + Date.now().toString(36), 80) };
        } else if (ev.kind === "opening") {
          mnt.seen = Math.max(mnt.seen, mr);
          mnt.offered = Math.max(mnt.offered, mr);
        } else if (ev.kind === "end_session") {
          mnt.active_session = null;
        } else if (ev.kind === "note" && ev.id && ev.text) {
          const nid = esc(String(ev.id), 64);
          const ntxt = esc(String(ev.text), 180);
          if (nid && ntxt) mnt.notes = [...mnt.notes.filter((x) => x.id !== nid), { id: nid, text: ntxt }].slice(-6);
        }
        effect.mentor = mnt;
        break;
      }
      case "short_rest": {
        c.active_powers.realm_of_the_dead = false;
        const before = m.mp_current;
        if (lim.short_rest_recover > 0) {
          m.mp_current = Math.min(lim.mp_max, before + lim.short_rest_recover);
        }
        effect.mp_restored = m.mp_current - before;
        break;
      }
      case "long_rest": {
        c.active_powers.realm_of_the_dead = false;
        c.delay_death = null;
        c.long_rest_flags.manifestation_switch_open = true;
        const before = m.mp_current;
        m.mp_current = lim.mp_max;
        p.long_rest_locks = {
          deathlord_high_codex: mr >= 4 ? 1 : 0,
          absolute_death: mr >= 5 ? 1 : 0,
          flood_pale_river: mr >= 5 ? 1 : 0
        };
        effect.mp_restored = m.mp_current - before;
        break;
      }
      case "end_combat":
        c.active_powers.realm_of_the_dead = false;
        c.delay_death = null;
        break;
      case "start_combat":
      case "start_round":
      case "start_turn":
      case "world_time":
      case "damage_resolved":
      case "incapacitated":
        break;
      case "fracture": {
        yes(mr >= 1 && e.confirmed === true, "须确认裂痕变更");
        if (e.action === "atone" || e.action === "repair") p.fracture = "none";
        else {
          p.fracture = p.fracture === "none" ? "flickering" : "desynced";
          if (p.fracture === "desynced") m.ascension_ready = false;
        }
        effect.fracture = p.fracture;
        break;
      }
      default:
        throw new RangeError("未知终焉之主操作");
    }
    return { state: s, effect };
  }

  // src/data/trickster-skills-v3.json
  var trickster_skills_v3_default = {
    schema_version: "3.0",
    path_id: "trickster",
    summary: {
      skill_count: 18,
      total_tier_abilities: 54,
      combo_count: 24
    },
    progression_caps: {
      "1": {
        max_skills: 2,
        max_tier: 1
      },
      "2": {
        max_skills: 4,
        max_tier: 2
      },
      "3": {
        max_skills: 6,
        max_tier: 2
      },
      "4": {
        max_skills: 8,
        max_tier: 3
      },
      "5": {
        max_skills: 10,
        max_tier: 3
      }
    },
    skills: [
      {
        id: "athletics",
        name: "神话运动",
        en: "Mythic Athletics",
        ability: "str",
        ability_zh: "力量",
        group: "体魄与破界",
        proficiency_bonus_if_expert: "若已具备运动专精，运动检定常驻额外 +2，且推撞/擒抱可作用体型大两级目标。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "碎盾破防",
            action: "附赠 / 替1攻",
            cost: "1 MP",
            settlement: "local",
            desc: "对触及目标过运动检定，成功撕碎其 1 项伤害抗性（免疫降抗性）至下回合末，并击退 10 尺或令其倒地。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "徒手拆阵",
            action: "主动作 / 替1攻",
            cost: "1 MP",
            settlement: "hybrid",
            desc: "可徒手撕裂魔法护盾、力场屏障或超自然束缚（过运动对抗施法者 DC），并可抓起并投掷大型及以下生物至多 20 尺造成 (PB)d6 钝击与倒地。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "手撕法则",
            action: "主动作或反应",
            cost: "2 MP",
            settlement: "manual",
            desc: "以运动检定直接对抗空间与物理魔法：抓住正试图传送的敌人强行拽回原地、徒手撕开《力场墙》或《迷宫术》出口、扯断《定身术》或魔法监禁、在巨龙俯冲时将其硬生生摔落在地。"
          }
        ]
      },
      {
        id: "acrobatics",
        name: "神话体操",
        en: "Mythic Acrobatics",
        ability: "dex",
        ability_zh: "敏捷",
        group: "体魄与破界",
        proficiency_bonus_if_expert: "若已具备体操专精，先攻 +2 且移动速度常驻 +10 尺。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "逆势反击",
            action: "被动 + 反应",
            cost: "0 MP",
            settlement: "hybrid",
            desc: "脱离敌方触及绝不引发借机攻击；离开触及或敌近战未命中时，以反应发动免费武器攻击或戏法反击，命中令目标失衡（下次攻击劣势）。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "踏浪登壁",
            action: "被动 + 无动作",
            cost: "0 MP",
            settlement: "hybrid",
            desc: "自由沿垂直墙面、天花板与水面奔行且跳跃距离翻倍；每当敌人对你发动攻击（无论命中与否），你可借力顺势滑步 10 尺不引发借机。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "御空踏箭",
            action: "被动 + 独立反应",
            cost: "1 MP（额外反击）",
            settlement: "manual",
            desc: "可踩踏空气、飞来的箭矢、法术光束或落石作为短暂支点实现无翼滞空与折跃；每名不同敌人每轮首次对你落空或被你擦身时，均可独立触发 1 次逆势反击（每轮总上限 PB 次）。"
          }
        ]
      },
      {
        id: "sleight_of_hand",
        name: "神话巧手",
        en: "Mythic Sleight of Hand",
        ability: "dex",
        ability_zh: "敏捷",
        group: "诡秘与窃取",
        proficiency_bonus_if_expert: "若已具备巧手专精，窃取检定常驻优势且触及延伸 +10 尺。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "窃魔妙手",
            action: "附赠 / 替1攻",
            cost: "1 MP（杂物 0 MP）",
            settlement: "hybrid",
            desc: "15 尺内过巧手检定，成功窃取钥匙、药水、装备、紧握武器（神器须对抗其意志与防护而非一律禁止），或摘除目标 1 个活跃魔法增益并转移至自身。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "顺手牵权",
            action: "附赠 / 主动作",
            cost: "1 MP",
            settlement: "hybrid",
            desc: "过巧手检定窃取目标 1 项伤害抗性、反应动作、特殊感官（如真视/黑暗视觉）、1 枚法术位或 **1 层传奇抗性**——偷走的传奇抗性归你持有并可实际使用（持续至战终或长休）！"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "概念神偷",
            action: "主动作",
            cost: "2 MP",
            settlement: "manual",
            desc: "过巧手检定窃取抽象或顶级特质：伤害免疫、飞行能力（目标坠落而你获得飞行）、1 次传奇动作、诅咒、声音、重量或一段短期记忆——所窃能力完整归你持有使用，到期后仅撤除临时来源。"
          }
        ]
      },
      {
        id: "stealth",
        name: "神话隐匿",
        en: "Mythic Stealth",
        ability: "dex",
        ability_zh: "敏捷",
        group: "诡秘与窃取",
        proficiency_bonus_if_expert: "若已具备隐匿专精，隐匿状态下首次攻击命中额外 +PB 伤害且不显形至动作结束。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "暗影盲点",
            action: "附赠动作",
            cost: "0 MP",
            settlement: "local",
            desc: "即使仅在微光或普通视线死角也能隐匿，突破常规黑暗视觉与普通察觉的被动侦测。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "无痕匿迹",
            action: "附赠动作",
            cost: "1 MP",
            settlement: "hybrid",
            desc: "同步隐去脚步声、气味、热量、魔法波动与地面踪迹，使盲视、颤动感知与《侦测魔法》难以锁定你，持续 10 分钟。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "抹除存在",
            action: "主动作或附赠",
            cost: "2 MP",
            settlement: "manual",
            desc: "从预言系探知、敌方锁定目标甚至观察者的短期记忆中暂时隐去（敌方需过感知豁免才能记起你刚才在场）；可同时隐藏 1 名盟友、1 件物品、一片区域或某次事件留下的全部痕迹。"
          }
        ]
      },
      {
        id: "arcana",
        name: "神话奥秘",
        en: "Mythic Arcana",
        ability: "int",
        ability_zh: "智力",
        group: "秘法与规则",
        proficiency_bonus_if_expert: "若已具备奥秘专精，法术攻击与戏法伤害额外 +PB。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "寻常戏法",
            action: "被动 + 附赠",
            cost: "0 / 1 MP",
            settlement: "hybrid",
            desc: "长休任选 2 项 1 环非治疗法术降格为无限次戏法（治疗法术按每短休 PB 次单独计次）；可耗 1 MP 过奥秘检定窃取 60 尺内敌方 1 枚低阶法术位（1–3 环）并保留至本战结束。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "魔网截胡",
            action: "附赠 / 反应",
            cost: "1 MP",
            settlement: "hybrid",
            desc: "取消每战两次限制：施放任意高环法术时可花 1 MP 令其以低 1 环槽施放；可窃取敌方正在维持的专注法术控制权，或偷取敌人掌握的某项法术的 1 次使用机会（哪怕你未学会）。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "九环窃法",
            action: "主动作 / 反应",
            cost: "2 MP",
            settlement: "manual",
            desc: "戏法化上限扩至可额外降格 1 项 2 环法术；可过奥秘窃取最高 **9 环法术位** 及未学会的敌方法术使用机会，**并保留至下次长休**；可强行改写 60 尺内已施放法术的目标、施法者或归属。"
          }
        ]
      },
      {
        id: "history",
        name: "神话历史",
        en: "Mythic History",
        ability: "int",
        ability_zh: "智力",
        group: "秘法与规则",
        proficiency_bonus_if_expert: "若已具备历史专精，援引古代律法与先例时检定常驻优势。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "失落典故",
            action: "探索 / 附赠",
            cost: "0 MP",
            settlement: "manual",
            desc: "迅速辨识遗失历史、古代城邦旧制、古老铭文与失传文明的隐藏运作方式，揭露常规调查忽略的渊源。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "纠错编年",
            action: "探索 / 主动作",
            cost: "1 MP",
            settlement: "manual",
            desc: "识破被篡改的历史文献、伪造的家谱、虚假契约年代与历史矛盾，当场瓦解基于伪造权威的说辞与魔法印记。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "旧法重临",
            action: "主动作",
            cost: "2 MP",
            settlement: "manual",
            desc: "援引费伦历史上真实存在且从未正式废止的古老条约、豁免权或技艺，短暂重现旧日遗迹结构、物品巅峰状态或失落身份（仅限临时重现与局部生效，不覆盖存档既有历史事实）。"
          }
        ]
      },
      {
        id: "investigation",
        name: "神话调查",
        en: "Mythic Investigation",
        ability: "int",
        ability_zh: "智力",
        group: "秘法与规则",
        proficiency_bonus_if_expert: "若已具备调查专精，识破机关与弱点后对其首击伤害 +PB×2。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "拆解机关",
            action: "探索 / 附赠",
            cost: "0 MP",
            settlement: "hybrid",
            desc: "一眼看穿陷阱机关、魔法结构、暗门密道与奇异物品的隐藏触发逻辑。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "破绽剖析",
            action: "附赠动作",
            cost: "1 MP",
            settlement: "local",
            desc: "找出契约条文漏洞、敌方仪式节点、强敌护甲与魔法的致命破绽，令目标至下回合末 AC -3 且全豁免 -2。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "推演奇径",
            action: "主动作 / 探索",
            cost: "2 MP",
            settlement: "manual",
            desc: "察觉当前局势与世界规则中的逻辑悖论，推演出原本不存在于常规路线中的破局捷径，允许提前绕过或改写重要剧情节点。"
          }
        ]
      },
      {
        id: "nature",
        name: "神话自然",
        en: "Mythic Nature",
        ability: "int",
        ability_zh: "智力",
        group: "秘法与规则",
        proficiency_bonus_if_expert: "若已具备自然专精，利用环境造成的伤害提升 +PB。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "元素弱点",
            action: "附赠动作",
            cost: "0 MP",
            settlement: "hybrid",
            desc: "洞察自然规律、天气先兆、元素相克与地形弱点，令本次元素攻击额外附加 +PB 伤害并标出易伤属性。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "逆时催生",
            action: "主动作",
            cost: "1 MP",
            settlement: "local",
            desc: "30 尺内瞬间催生荆棘林、唤来局地骤雨/浓雾或软化岩石地形，令敌军减速并陷入束缚或倒地。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "篡改物性",
            action: "主动作",
            cost: "2 MP",
            settlement: "manual",
            desc: "短暂改写 30 尺内局部自然规律（持续至下回合末或 1 分钟）：让烈焰转为冻结物体、令水流倒灌高处、让石墙如液体般流动、令雷电绕过友军改道、或偏转局部重力方向。"
          }
        ]
      },
      {
        id: "religion",
        name: "神话宗教",
        en: "Mythic Religion",
        ability: "int",
        ability_zh: "智力",
        group: "秘法与规则",
        proficiency_bonus_if_expert: "若已具备宗教专精，对抗神术与邪魔/天界效应豁免 +2。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "渎神通识",
            action: "探索 / 附赠",
            cost: "0 MP",
            settlement: "manual",
            desc: "精准掌握费伦诸神教义、神术礼仪、禁忌空子与神殿机关的真实运作规则。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "冒领神恩",
            action: "附赠 / 反应",
            cost: "1 MP",
            settlement: "hybrid",
            desc: "以宗教检定临时冒用特定教派信徒资格（通过仅限信徒的神殿门禁与圣物认证），或干扰 60 尺内敌方神术祈祷令其偏斜。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "篡改受祝",
            action: "主动作 / 反应",
            cost: "2 MP",
            settlement: "manual",
            desc: "过宗教检定对抗神性来源 DC：短暂借用不属于自己的神术施法资格（至高 6 环）、将敌方神圣仪式/治疗的受益对象改写为己方、或欺骗具备明确判定的神圣结界。"
          }
        ]
      },
      {
        id: "animal_handling",
        name: "神话驯兽",
        en: "Mythic Animal Handling",
        ability: "wis",
        ability_zh: "感知",
        group: "感知与通灵",
        proficiency_bonus_if_expert: "若已具备驯兽专精，同行动物与魔兽伙伴攻击与豁免常驻 +2。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "万兽亲和",
            action: "附赠 / 探索",
            cost: "0 MP",
            settlement: "manual",
            desc: "与任何野兽无障碍沟通、瞬间安抚敌意猛兽、读取其近期所见情报并令其协助侦察或搬运。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "御使魔兽",
            action: "主动作",
            cost: "1 MP",
            settlement: "hybrid",
            desc: "影响范围扩大至枭熊、狮鹫、移位兽、地狱猎犬、异界野兽与非传统魔兽，可令敌方坐骑/战兽倒戈或停攻 1 分钟。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "契约巨兽",
            action: "主动作 / 长期互动",
            cost: "2 MP",
            settlement: "manual",
            desc: "可尝试以驯兽检定结合真实互动、交易、威望与魅力，与巨龙、传奇魔兽或其他超凡巨兽建立平等伙伴、坐骑或追随关系（完整智慧生物保有自主意志，绝非无脑洗脑）。"
          }
        ]
      },
      {
        id: "insight",
        name: "神话洞悉",
        en: "Mythic Insight",
        ability: "wis",
        ability_zh: "感知",
        group: "感知与通灵",
        proficiency_bonus_if_expert: "若已具备洞悉专精，对抗欺瞒与幻术豁免常驻优势。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "照见虚实",
            action: "被动 / 附赠",
            cost: "0 MP",
            settlement: "manual",
            desc: "精准识破凡俗谎言、微表情破绽与真实情绪波动，战斗中看穿敌人下一步意图令其对你攻击劣势（1/短休）。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "窥破心锁",
            action: "探索 / 主动作",
            cost: "1 MP",
            settlement: "manual",
            desc: "察觉目标是否正遭受精神控制、记忆篡改、灵魂契约束缚或隐蔽动机，并看清其心理防线弱点。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "命运断层",
            action: "探索 / 主动作",
            cost: "2 MP",
            settlement: "manual",
            desc: "通过主动洞悉检定察觉人物言行与命运轨迹之间的矛盾断层，允许玩家凭借合理线索提前发现原作隐藏秘密（绝不无依据被动剧透全盘幕后）。"
          }
        ]
      },
      {
        id: "medicine",
        name: "神话医药",
        en: "Mythic Medicine",
        ability: "wis",
        ability_zh: "感知",
        group: "感知与通灵",
        proficiency_bonus_if_expert: "若已具备医药专精，所有治疗与伤势转移效率额外 +PB。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "妙手回春",
            action: "附赠 / 主动作",
            cost: "1 MP",
            settlement: "local",
            desc: "无需法术位以医药检定施展超凡急救，回复目标 (PB)d6+PB 生命并立刻清除中毒与常规疾病。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "移花接伤",
            action: "主动作 / 反应",
            cost: "1 MP",
            settlement: "hybrid",
            desc: "将友军身上的伤势、流血或负态抽离并重新分配，或强行延迟致命伤发作 1 轮（类似“先欠着，下回合再痛”）。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "欺瞒死神",
            action: "主动作",
            cost: "2 MP",
            settlement: "manual",
            desc: "以荒诞却自洽的急救手法处理超自然创伤、修复残缺躯体，甚至对刚死亡不超过 1 分钟的目标尝试逆转死亡结算（过医药检定，成功以 PB×4 生命重返战场）。"
          }
        ]
      },
      {
        id: "perception",
        name: "神话察觉",
        en: "Mythic Perception",
        ability: "wis",
        ability_zh: "感知",
        group: "感知与通灵",
        proficiency_bonus_if_expert: "若已具备察觉专精，免疫受惊且被动察觉常驻 +3。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "洞察裂隙",
            action: "附赠 / 探索",
            cost: "1 MP（探索 0 MP）",
            settlement: "hybrid",
            desc: "不再限于战斗！探索中一眼发现隐蔽危险与暗格；战斗中标出 60 尺内强敌弱点，令下次己方攻击无视掩护与重击免疫且命中即重击，或令目标下次豁免劣势。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "破妄真眼",
            action: "附赠动作",
            cost: "1 MP",
            settlement: "hybrid",
            desc: "穿透魔法隐形、幻象伪装、魔法黑暗与以太界非实体目标，持续 10 分钟，并标出所有潜行伏兵位置。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "窥见缝隙",
            action: "探索 / 主动作",
            cost: "2 MP",
            settlement: "manual",
            desc: "直接看见现实世界的缝隙、位面边界、隐藏通路与命运节点异常，可在战场中强行点出 1 处“现实薄弱点”供全队连续发动无视掩护的重击打击。"
          }
        ]
      },
      {
        id: "survival",
        name: "神话生存",
        en: "Mythic Survival",
        ability: "wis",
        ability_zh: "感知",
        group: "感知与通灵",
        proficiency_bonus_if_expert: "若已具备生存专精，全队野外行军速度翻倍且免受普通环境力竭。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "绝处逢生",
            action: "探索 / 被动",
            cost: "0 MP",
            settlement: "manual",
            desc: "在荒野、幽暗地域或战乱废墟中总能找到补给、清晰踪迹与安全营地，全队适应常规恶劣气候。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "位面足迹",
            action: "探索 / 附赠",
            cost: "1 MP",
            settlement: "manual",
            desc: "可在熔岩、毒沼、堕影冥界等极端环境中庇护全队生存，并能追踪传送法术残留与位面裂隙痕迹。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "不可能捷径",
            action: "探索 / 主动作",
            cost: "2 MP",
            settlement: "manual",
            desc: "在看似无路之处找出“不可能存在的捷径”——大幅缩短长途旅途、穿越位面缝隙、或随时在异常环境中推开直通「世界尽头的酒馆」的后门。"
          }
        ]
      },
      {
        id: "deception",
        name: "神话欺瞒",
        en: "Mythic Deception",
        ability: "cha",
        ability_zh: "魅力",
        group: "魅力与戏命",
        proficiency_bonus_if_expert: "若已具备欺瞒专精，误导与伪装检定常驻 +2。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "误导戏法",
            action: "附赠或反应",
            cost: "1 MP",
            settlement: "local",
            desc: "① 附赠对 30 尺内敌人过欺瞒检定，成功令其至下回合末 AC -PB（封顶 -5）；② 反应在敌方单体攻击/法术命中你时过欺瞒，成功偏转导向 15 尺内另一名敌人。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "瞒天过器",
            action: "附赠 / 探索",
            cost: "1 MP",
            settlement: "manual",
            desc: "欺骗魔法机关、警报法阵、魔法物品同调限制与真言术/侦测阵营法术，让装备误以为你满足职业或种族前置。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "欺骗规则",
            action: "主动作 / 反应",
            cost: "2 MP",
            settlement: "manual",
            desc: "直接欺骗具备明确判定逻辑的超凡力量：说服只放莎尔信徒的圣门放你通过、让敌方法术误判施法者或友军身份、令敌方召唤物误认你为真正主人。"
          }
        ]
      },
      {
        id: "intimidation",
        name: "神话威吓",
        en: "Mythic Intimidation",
        ability: "cha",
        ability_zh: "魅力",
        group: "魅力与戏命",
        proficiency_bonus_if_expert: "若已具备威吓专精，陷入恐慌的敌人在你面前全豁免额外 -2。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "震慑喝断",
            action: "附赠 / 替1攻",
            cost: "0 / 1 MP",
            settlement: "local",
            desc: "60 尺内过威吓检定：0 MP 令目标本轮失反应；1 MP 令其过感知豁免陷入恐慌并降低攻击（**删除“目标有传奇抗性不可尝试”禁令**，强敌可正常耗传奇抗性抵挡）。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "崩心缴械",
            action: "主动作",
            cost: "1 MP",
            settlement: "hybrid",
            desc: "30 尺内威吓至多 PB 名敌人过感知豁免，失败被迫扔下武器、仓皇逃跑、当场投降或在恐慌中做出错误指令。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "吓破胆魄",
            action: "主动作",
            cost: "2 MP",
            settlement: "manual",
            desc: "突破常规恐惧免疫，以威吓检定震慑传奇生物与超凡存在（传奇抗性可正常消耗）；残血 ≤ PB×12 的普通敌人在豁免大失败时可能当场吓死或晕厥。"
          }
        ]
      },
      {
        id: "performance",
        name: "神话表演",
        en: "Mythic Performance",
        ability: "cha",
        ability_zh: "魅力",
        group: "魅力与戏命",
        proficiency_bonus_if_expert: "若已具备表演专精，实体化幻象持续时间翻倍且 DC +2。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "百面千声",
            action: "附赠 / 探索",
            cost: "0 MP",
            settlement: "manual",
            desc: "完美模仿任意见过人物的声线、神态与体态，并能随手编织栩栩如生的感官微幻象吸引全场目光。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "假戏真做",
            action: "主动作",
            cost: "1 MP",
            settlement: "hybrid",
            desc: "让精彩演出、虚构道具与舞台幻象获得临时实体效果（如用幻象绳索真正捆住敌人、奏响战歌为全队赋予临时生命与祝福）。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "入戏成真",
            action: "主动作",
            cost: "2 MP",
            settlement: "manual",
            desc: "让虚构身份、故事片段或庆典短暂成为现实：扮演传奇骑士即刻获其战技、演奏战争史诗召来故事中的英灵助战、摆出幻象盛宴让队友真正吃饱回血。"
          }
        ]
      },
      {
        id: "persuasion",
        name: "神话游说",
        en: "Mythic Persuasion",
        ability: "cha",
        ability_zh: "魅力",
        group: "魅力与戏命",
        proficiency_bonus_if_expert: "若已具备游说专精，说服检定 D20 低于 10 视作 10（探索与非战）。",
        tiers: [
          {
            tier: 1,
            min_mr: 1,
            title: "化敌为谈",
            action: "附赠 / 探索",
            cost: "0 / 1 MP",
            settlement: "manual",
            desc: "非单纯魅惑术！以巧舌缓和敌意、暂停剑拔弩张的冲突、说服敌军小兵质疑雇主待遇而消极怠工。"
          },
          {
            tier: 2,
            min_mr: 2,
            title: "万物可谈",
            action: "主动作",
            cost: "1 MP",
            settlement: "manual",
            desc: "游说对象扩展至亡魂、有灵魔法物品、元素与敌方召唤物（例如认真和敌方召唤恶魔谈加班费与休假，说服其当场罢工或倒戈）。"
          },
          {
            tier: 3,
            min_mr: 4,
            title: "说服现实",
            action: "主动作",
            cost: "2 MP",
            settlement: "manual",
            desc: "尝试以逻辑荒诞却自洽的说辞说服抽象事物与魔法效果：说服紧锁的铁门自己其实没上锁、说服烈焰别烧伤自己人、说服刚刚阵亡的战士“你还没打完这回合”。"
          }
        ]
      }
    ],
    combo_tricks: [
      {
        id: "cmb_steal_presence",
        name: "无影失格",
        skills: [
          "sleight_of_hand",
          "stealth"
        ],
        min_mr: 2,
        cost: "1 MP",
        action: "附赠",
        settlement: "manual",
        desc: "偷走自己的存在感：本轮即使当面行动，敌人也须过感知豁免才能意识到你在眼前，你的首次攻击必带优势。"
      },
      {
        id: "cmb_steal_wound",
        name: "窃伤移痛",
        skills: [
          "sleight_of_hand",
          "medicine"
        ],
        min_mr: 2,
        cost: "1 MP",
        action: "主动作",
        settlement: "hybrid",
        desc: "从 1 名友军身上顺手偷走 (PB)d6 点伤口（为其回血）并塞进 15 尺内 1 名敌人怀里（造成等额力场/穿刺痛击）。"
      },
      {
        id: "cmb_spoof_caster",
        name: "冒名施法",
        skills: [
          "arcana",
          "deception"
        ],
        min_mr: 2,
        cost: "1 MP",
        action: "反应",
        settlement: "manual",
        desc: "敌方施放增益或范围法术时，欺骗魔网让你冒充真正施法者，将增益改挂己方或把法术反制目标指向原施法者。"
      },
      {
        id: "cmb_mock_herald",
        name: "假扮神使",
        skills: [
          "religion",
          "performance"
        ],
        min_mr: 3,
        cost: "2 MP",
        action: "主动作",
        settlement: "manual",
        desc: "惟妙惟肖地扮演某位神祇的使者，短暂借来 1 次等效神圣冲击或群体圣疗，并令狂热信徒陷入自我怀疑。"
      },
      {
        id: "cmb_talk_back_dead",
        name: "劝魂返岗",
        skills: [
          "medicine",
          "persuasion"
        ],
        min_mr: 3,
        cost: "2 MP",
        action: "主动作",
        settlement: "manual",
        desc: "一边急救一边诚恳说服刚倒下或刚死亡 1 轮内的角色“现在躺下太不划算”，使其立刻以 PB×5 生命起身再战。"
      },
      {
        id: "cmb_ancient_statute",
        name: "古法免责",
        skills: [
          "history",
          "investigation"
        ],
        min_mr: 2,
        cost: "1 MP",
        action: "探索/主动作",
        settlement: "manual",
        desc: "翻出从未废止的古代城邦/位面条约漏洞，合法驳回通缉令、契约追债或城防搜查，甚至反客为主宣称享有豁免权。"
      },
      {
        id: "cmb_steal_distance",
        name: "窃距缩地",
        skills: [
          "survival",
          "sleight_of_hand"
        ],
        min_mr: 3,
        cost: "1 MP",
        action: "附赠",
        settlement: "manual",
        desc: "顺手把你与 60 尺内目标之间的“空间距离”折叠塞进口袋，瞬间一步跨至目标身侧或将远方物体直接摸入手中。"
      },
      {
        id: "cmb_gravity_waltz",
        name: "逆重华尔兹",
        skills: [
          "acrobatics",
          "nature"
        ],
        min_mr: 3,
        cost: "1 MP",
        action: "附赠",
        settlement: "hybrid",
        desc: "短暂偏转自身与 15 尺内敌人的局部重力，令自己无翼踏空滑行 40 尺，同时令范围内敌人失衡浮空或重摔倒地。"
      },
      {
        id: "cmb_scare_blessed",
        name: "渎圣威压",
        skills: [
          "intimidation",
          "religion"
        ],
        min_mr: 3,
        cost: "1 MP",
        action: "主动作",
        settlement: "manual",
        desc: "专门针对受神性庇护的天界、圣武士或神殿牧师，以戳破其信仰破绽的威吓剥除 1 项神圣增益并迫使其恐慌。"
      },
      {
        id: "cmb_fictional_spell",
        name: "书页幻咒",
        skills: [
          "performance",
          "arcana"
        ],
        min_mr: 4,
        cost: "2 MP",
        action: "主动作",
        settlement: "manual",
        desc: "朗诵一段虚构的史诗魔法桥段，让魔网信以为真，短暂具现 1 次等效 5–6 环的原创华丽法术效果。"
      },
      {
        id: "cmb_shatter_spell_wall",
        name: "破壁拆阵",
        skills: [
          "athletics",
          "arcana"
        ],
        min_mr: 3,
        cost: "1 MP",
        action: "主动作",
        settlement: "manual",
        desc: "以蛮力夹带奥秘指法硬生生把敌方《力场墙》《反魔法场》边缘掰开一道缺口，让全队鱼贯而入。"
      },
      {
        id: "cmb_phantom_ambush",
        name: "虚实双影",
        skills: [
          "stealth",
          "performance"
        ],
        min_mr: 2,
        cost: "1 MP",
        action: "附赠",
        settlement: "hybrid",
        desc: "原地留下一个极其欠揍的挑衅幻影吸引火力，本体彻底隐匿滑向敌后准备必中重击。"
      },
      {
        id: "cmb_seam_snipe",
        name: "裂隙穿甲",
        skills: [
          "perception",
          "investigation"
        ],
        min_mr: 2,
        cost: "1 MP",
        action: "附赠",
        settlement: "local",
        desc: "精准标出护甲与结界接缝，令本回合针对目标的下一次攻击自动重击且无视护甲与抗性。"
      },
      {
        id: "cmb_beast_con",
        name: "坐骑叛变",
        skills: [
          "animal_handling",
          "deception"
        ],
        min_mr: 2,
        cost: "1 MP",
        action: "附赠",
        settlement: "manual",
        desc: "让敌方战马、狮鹫或魔兽误以为你才是带肉干的真正主人，当场把背上的敌方骑士甩飞。"
      },
      {
        id: "cmb_truth_roast",
        name: "诛心揭短",
        skills: [
          "insight",
          "intimidation"
        ],
        min_mr: 2,
        cost: "1 MP",
        action: "附赠",
        settlement: "local",
        desc: "精准点中敌人内心最深处的隐秘恐惧或虚荣破绽，造成心灵重创并迫使其失神失反应。"
      },
      {
        id: "cmb_nature_shortcut",
        name: "林影折径",
        skills: [
          "nature",
          "survival"
        ],
        min_mr: 2,
        cost: "1 MP",
        action: "主动作",
        settlement: "manual",
        desc: "借由树影、水洼或风道折叠空间，带全队瞬间跨越 120 尺复杂险峻地形直抵伏击点。"
      },
      {
        id: "cmb_contract_counterfeiter",
        name: "契约改字",
        skills: [
          "investigation",
          "deception"
        ],
        min_mr: 3,
        cost: "2 MP",
        action: "探索/主动作",
        settlement: "manual",
        desc: "发现魔鬼或商会契约的标点与定义漏洞后，以巧妙话术与伪造注脚令条款反过来对自己有利。"
      },
      {
        id: "cmb_gravity_slam",
        name: "借力抛龙",
        skills: [
          "athletics",
          "acrobatics"
        ],
        min_mr: 3,
        cost: "1 MP",
        action: "反应/主动作",
        settlement: "hybrid",
        desc: "借敌人冲锋或扑击的动能顺势过肩摔飞 20 尺，撞击另一名敌人造成双份钝击与倒地。"
      },
      {
        id: "cmb_prophecy_swap",
        name: "借古喻今",
        skills: [
          "history",
          "insight"
        ],
        min_mr: 2,
        cost: "1 MP",
        action: "探索/附赠",
        settlement: "manual",
        desc: "从目标言谈中瞬间比对出其隐藏的古老宗派或历史身份，提前在对话中掌握主动筹码。"
      },
      {
        id: "cmb_cure_with_joke",
        name: "荒诞止血",
        skills: [
          "medicine",
          "performance"
        ],
        min_mr: 2,
        cost: "1 MP",
        action: "附赠",
        settlement: "local",
        desc: "用极其浮夸却莫名有效的舞台包扎与台词振奋士气，为 30 尺内盟友回复生命并解除恐慌。"
      },
      {
        id: "cmb_beast_courier",
        name: "信鸽偷天",
        skills: [
          "animal_handling",
          "sleight_of_hand"
        ],
        min_mr: 2,
        cost: "0 MP",
        action: "探索/附赠",
        settlement: "manual",
        desc: "派出一只路过的小鸟或老鼠以你的巧手检定远程摸走 120 尺外目标腰间的钥匙、信件或药瓶。"
      },
      {
        id: "cmb_tavern_doorway",
        name: "巷尾推门",
        skills: [
          "survival",
          "perception"
        ],
        min_mr: 3,
        cost: "1 MP",
        action: "探索/主动作",
        settlement: "manual",
        desc: "在任何破败门框、衣柜或树洞上察觉混沌海缝隙，一推即直达「世界尽头的酒馆」大厅。"
      },
      {
        id: "cmb_divine_audit",
        name: "神谕查账",
        skills: [
          "religion",
          "persuasion"
        ],
        min_mr: 4,
        cost: "2 MP",
        action: "主动作",
        settlement: "manual",
        desc: "当场用某位神祇自己的教义条文反过来质询其牧师或神圣造物，迫使其因逻辑自相矛盾而停滞 1 轮。"
      },
      {
        id: "cmb_fate_pickpocket",
        name: "顺手换命",
        skills: [
          "sleight_of_hand",
          "perception"
        ],
        min_mr: 4,
        cost: "2 MP",
        action: "反应",
        settlement: "manual",
        desc: "在两名敌人同时行动的瞬间，把一名敌人掷出的高骰与另一名敌人的低骰悄悄掉包。"
      }
    ]
  };

  // src/data/trickster-coincidences-v3.json
  var trickster_coincidences_v3_default = {
    schema_version: "3.0",
    path_id: "trickster",
    summary: {
      total_events: 108,
      categories: [
        "damage",
        "control",
        "movement",
        "buff_debuff",
        "spell_anomaly",
        "resource_recovery",
        "item_anomaly",
        "friend_foe_mixup",
        "environment",
        "summon_interaction",
        "fate_dice",
        "non_combat_encounter"
      ]
    },
    anti_repeat_window: 8,
    events: [
      {
        id: "coinc_001",
        roll: 1,
        category: "damage",
        min_mr: 1,
        name: "松动砖石",
        desc: "一块早该掉下来的屋檐砖石精准砸中目标脑门，造成 (PB)d6 钝击伤害。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_002",
        roll: 2,
        category: "damage",
        min_mr: 1,
        name: "力场折射",
        desc: "一缕打偏的魔网余波诡异折返，弹中 30 尺内另一名敌人造成 (PB)d6 力场伤害。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_003",
        roll: 3,
        category: "damage",
        min_mr: 1,
        name: "火盆翻倒",
        desc: "附近火盆或油灯莫名震落，火花溅中目标造成 (PB)d6 火焰伤害。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_004",
        roll: 4,
        category: "damage",
        min_mr: 2,
        name: "回旋弹跳",
        desc: "射偏的箭矢绕柱弹回，扎中另一名敌军后心造成 (PB)d6 穿刺伤害。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_005",
        roll: 5,
        category: "damage",
        min_mr: 2,
        name: "剑鞘卡刃",
        desc: "敌人的兵刃意外磕到自己护甲，震伤手腕承受 (PB)d4+PB 钝击伤害。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_006",
        roll: 6,
        category: "damage",
        min_mr: 3,
        name: "连锁绊撞",
        desc: "一名敌人失足扑撞身旁同伙，两人双双承受 (PB)d6 钝击并倒地。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_007",
        roll: 7,
        category: "damage",
        min_mr: 3,
        name: "雷云点名",
        desc: "晴空中凭空劈下一道专挑金属头盔的微弱静电，造成 (PB)d8 闪电伤害。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_008",
        roll: 8,
        category: "damage",
        min_mr: 4,
        name: "星界碎光",
        desc: "现实缝隙漏出一枚锐利星光碎片，穿透目标抗性造成 (PB)d8 力场伤害。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_009",
        roll: 9,
        category: "damage",
        min_mr: 5,
        name: "命运反噬",
        desc: "目标原本准备用来杀伤己方的劲力悉数弹回自身，承受 (PB×2)d6 力场伤害。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_010",
        roll: 10,
        category: "control",
        min_mr: 1,
        name: "失衡倾覆",
        desc: "目标踩中一颗极其圆润的碎石骤然滑倒在地，本轮移速减半。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_011",
        roll: 11,
        category: "control",
        min_mr: 1,
        name: "影子绊脚",
        desc: "目标自己的影子仿佛慢了半拍，竟把它自己绊得踉跄失反应。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_012",
        roll: 12,
        category: "control",
        min_mr: 1,
        name: "风迷双眼",
        desc: "一阵恰到好处的灰尘灌进目标眼眶，使其下次攻击承受劣势。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_013",
        roll: 13,
        category: "control",
        min_mr: 2,
        name: "披风蒙头",
        desc: "强风把目标华丽的披风掀起来严严实实盖住脸，至下回合末陷入目盲。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_014",
        roll: 14,
        category: "control",
        min_mr: 2,
        name: "靴带打结",
        desc: "目标两只靴子的系带离奇缠成死结，本轮移动速度归 0。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_015",
        roll: 15,
        category: "control",
        min_mr: 3,
        name: "连环喷嚏",
        desc: "一阵莫名奇痒让目标连打三个响亮喷嚏，本轮失去反应且专注检定劣势。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_016",
        roll: 16,
        category: "control",
        min_mr: 3,
        name: "铁甲卡扣",
        desc: "目标盔甲关节突然锈死卡住，至下回合末 AC -2 且无法冲刺。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_017",
        roll: 17,
        category: "control",
        min_mr: 4,
        name: "时空卡顿",
        desc: "目标的动作莫名慢了半拍，下回合仅能在移动与主动作中二选一。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_018",
        roll: 18,
        category: "control",
        min_mr: 5,
        name: "宿命定格",
        desc: "一阵荒诞的静默笼罩目标，迫使其过感知豁免，失败震慑 1 轮。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_019",
        roll: 19,
        category: "movement",
        min_mr: 1,
        name: "裂隙瞬步",
        desc: "战场缝隙微张，你或 30 尺内 1 名盟友免费瞬移至多 15 尺不引发借机。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_020",
        roll: 20,
        category: "movement",
        min_mr: 1,
        name: "顺风推背",
        desc: "一阵清爽顺风托起你的衣角，你本轮剩余移动速度额外 +15 尺。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_021",
        roll: 21,
        category: "movement",
        min_mr: 2,
        name: "双敌互换",
        desc: "两名 40 尺内的敌人眨眼间离奇互换了站位，彼此一脸茫然。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_022",
        roll: 22,
        category: "movement",
        min_mr: 2,
        name: "石板弹跳",
        desc: "敌人脚下松动的石板猛地一翘，将其往你指定的方向弹飞 10 尺。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_023",
        roll: 23,
        category: "movement",
        min_mr: 3,
        name: "误入包围",
        desc: "目标慌乱退步却刚好踩进己方队友的攻击范围，触发一次免费借机攻击。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_024",
        roll: 24,
        category: "movement",
        min_mr: 3,
        name: "空中垫脚",
        desc: "一根飞过的箭或浮石刚好停在你脚下，助你无伤越过 20 尺地形障碍。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_025",
        roll: 25,
        category: "movement",
        min_mr: 4,
        name: "阵型洗牌",
        desc: "混沌微澜令 30 尺内至多两名敌军与一名自愿盟友瞬间重新落位。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_026",
        roll: 26,
        category: "movement",
        min_mr: 4,
        name: "传送跑偏",
        desc: "目标下一次试图传送或撤离时，落点偏离 15 尺并跌倒在地。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_027",
        roll: 27,
        category: "movement",
        min_mr: 5,
        name: "缩地成寸",
        desc: "你与 30 尺内全体自愿盟友瞬间各自免费折跃至多 20 尺。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_028",
        roll: 28,
        category: "buff_debuff",
        min_mr: 1,
        name: "莫名顺手",
        desc: "你突然觉得兵器轻若无物，下一次攻击检定获得优势。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_029",
        roll: 29,
        category: "buff_debuff",
        min_mr: 1,
        name: "气势漏风",
        desc: "敌首慷慨激昂的战吼突然破音，目标至下回合末攻击与威吓均劣势。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_030",
        roll: 30,
        category: "buff_debuff",
        min_mr: 2,
        name: "天降吉兆",
        desc: "一枚不知哪来的幸运草落入你衣领，你获得 PB×3 点临时生命。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_031",
        roll: 31,
        category: "buff_debuff",
        min_mr: 2,
        name: "护甲松脱",
        desc: "目标胸甲搭扣啪嗒弹开，直至其花附赠整理前 AC -2。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_032",
        roll: 32,
        category: "buff_debuff",
        min_mr: 3,
        name: "全队鼓舞",
        desc: "敌人滑稽的失误逗笑了全队，你与 30 尺内盟友下次豁免 +PB。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_033",
        roll: 33,
        category: "buff_debuff",
        min_mr: 3,
        name: "弱点显形",
        desc: "一束斜射阳光恰好照亮目标护甲裂缝，下次对其命中伤害额外 +(PB)d6。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_034",
        roll: 34,
        category: "buff_debuff",
        min_mr: 4,
        name: "增益串台",
        desc: "目标身上 1 项活跃增益（如祝福或加速）莫名跳到了你或 1 名盟友身上 1 轮。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_035",
        roll: 35,
        category: "buff_debuff",
        min_mr: 4,
        name: "抗性打盹",
        desc: "目标对下一次伤害的抗性突然忘记生效，承受全额伤害。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_036",
        roll: 36,
        category: "buff_debuff",
        min_mr: 5,
        name: "天命偏宠",
        desc: "直至你下回合结束，你获得全豁免优势与 +2 AC。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_037",
        roll: 37,
        category: "spell_anomaly",
        min_mr: 1,
        name: "忘词结巴",
        desc: "敌方施法者突然忘记咒语最后一个音节，下一次施法需先过浓度/智力检定否则延后。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_038",
        roll: 38,
        category: "spell_anomaly",
        min_mr: 1,
        name: "魔网打结",
        desc: "目标维持的专注法术轻微抖动，立刻须过一次 DC 10+PB 的专注豁免。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_039",
        roll: 39,
        category: "spell_anomaly",
        min_mr: 2,
        name: "法术变色",
        desc: "敌人蓄力的烈焰变成了一群只会乱咬人的发光火花蝴蝶，伤害减半且令其分心。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_040",
        roll: 40,
        category: "spell_anomaly",
        min_mr: 2,
        name: "法术位错发",
        desc: "魔网结算出错，1 枚低阶法术位凭空出现在己方施法者身上（本战有效）。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_041",
        roll: 41,
        category: "spell_anomaly",
        min_mr: 3,
        name: "误疗敌手",
        desc: "敌方的下一次治疗法术魔力走偏，顺手为你或最虚弱的盟友回复了等额半数生命。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_042",
        roll: 42,
        category: "spell_anomaly",
        min_mr: 3,
        name: "反制空挥",
        desc: "敌方原本留着反制你的反应动作被一声假咳嗽骗出，本轮失去反应。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_043",
        roll: 43,
        category: "spell_anomaly",
        min_mr: 4,
        name: "咒语回声",
        desc: "你本回合施放的戏法或低阶法术在空气中产生回声，免费向另一名敌人再弹射一次（半伤）。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_044",
        roll: 44,
        category: "spell_anomaly",
        min_mr: 4,
        name: "法阵倒转",
        desc: "敌方刚铺下的有害地面法术认错阵营，本轮只灼伤敌人而不伤己方。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_045",
        roll: 45,
        category: "spell_anomaly",
        min_mr: 5,
        name: "奥术奇点",
        desc: "你下一次施放 3 环及以下法术或 1–2 阶神话奇谋不消耗法术位与 MP。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_046",
        roll: 46,
        category: "resource_recovery",
        min_mr: 1,
        name: "混沌回涌",
        desc: "混沌海涟漪送来一线先机，你立刻恢复 1 点 MP（满则获 PB×3 临血）。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_047",
        roll: 47,
        category: "resource_recovery",
        min_mr: 1,
        name: "暗袋遗瓶",
        desc: "你摸了摸口袋竟发现一瓶早已忘掉的简易治疗药水，立刻回复 2d4+PB 生命。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_048",
        roll: 48,
        category: "resource_recovery",
        min_mr: 2,
        name: "巧劲回气",
        desc: "一次漂亮的闪避让你呼吸大畅，恢复 1 点职业短休资源或 1 点 MP。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_049",
        roll: 49,
        category: "resource_recovery",
        min_mr: 2,
        name: "借风回蓝",
        desc: "你顺手接住一缕散逸魔力，恢复 1 枚已消耗的 1–2 环法术位（无环位则回 1 MP）。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_050",
        roll: 50,
        category: "resource_recovery",
        min_mr: 3,
        name: "连环回涌",
        desc: "混沌海再次垂青，你与 1 名盟友各恢复 PB×3 临时生命且你回 1 MP。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_051",
        roll: 51,
        category: "resource_recovery",
        min_mr: 3,
        name: "硬币微光",
        desc: "你口袋里的幸运硬币微微发烫，若「硬币翻面」已用则下次短休额外多 1 次储备。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_052",
        roll: 52,
        category: "resource_recovery",
        min_mr: 4,
        name: "魔网补贴",
        desc: "魔网莫名退还了你 1 枚至多 4 环的法术位或 2 点 MP（每战限触发 1 次）。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_053",
        roll: 53,
        category: "resource_recovery",
        min_mr: 4,
        name: "二次呼吸",
        desc: "你与 30 尺内 1 名盟友同时恢复 PB×4 点生命值。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_054",
        roll: 54,
        category: "resource_recovery",
        min_mr: 5,
        name: "混沌泉眼",
        desc: "你立刻恢复 2 点 MP 且本回合获得 1 个额外附赠动作（每战限 1 次）。",
        tone: "favorable_or_disruptive",
        settlement: "local_or_hybrid"
      },
      {
        id: "coinc_055",
        roll: 55,
        category: "item_anomaly",
        min_mr: 1,
        name: "剑柄油滑",
        desc: "目标武器柄莫名打滑，至下回合末首次武器攻击劣势。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_056",
        roll: 56,
        category: "item_anomaly",
        min_mr: 1,
        name: "箭袋漏底",
        desc: "敌方弓手的箭袋底部松开，几支箭哗啦掉在脚边，本轮失去反应。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_057",
        roll: 57,
        category: "item_anomaly",
        min_mr: 2,
        name: "武器认错主",
        desc: "敌人的魔法武器短暂把你认成主人，本回合拒绝伤害你（伤害减半）。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_058",
        roll: 58,
        category: "item_anomaly",
        min_mr: 2,
        name: "药水变酒",
        desc: "敌人刚掏出的治疗药水离奇变成了一口烈性麦酒，饮下反倒微醺失准。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_059",
        roll: 59,
        category: "item_anomaly",
        min_mr: 3,
        name: "盾牌卡手",
        desc: "敌方盾卫的盾带卡死，本轮无法获得盾牌 AC 加成。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_060",
        roll: 60,
        category: "item_anomaly",
        min_mr: 3,
        name: "法杖罢工",
        desc: "敌方法师的法杖顶端突然开出一朵小雏菊，本次法术攻击减值 -PB。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_061",
        roll: 61,
        category: "item_anomaly",
        min_mr: 4,
        name: "魔戒松动",
        desc: "目标 1 件非神器饰品的增益效果莫名休眠 1 轮。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_062",
        roll: 62,
        category: "item_anomaly",
        min_mr: 4,
        name: "战利品飞来",
        desc: "一颗敌方腰间滚落的金币或普通药水骨碌碌滚到了你脚边。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_063",
        roll: 63,
        category: "item_anomaly",
        min_mr: 5,
        name: "兵器倒戈",
        desc: "目标手中的非神器武器短暂产生自主意识，自顾自拍了主人一记造成 (PB)d6 钝击。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_064",
        roll: 64,
        category: "friend_foe_mixup",
        min_mr: 1,
        name: "误撞同伙",
        desc: "目标挥空后收不住力，胳膊肘狠狠顶在身旁 5 尺内同伙肋下造成 PB 伤害。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_065",
        roll: 65,
        category: "friend_foe_mixup",
        min_mr: 1,
        name: "口令听岔",
        desc: "一名敌人听错了指挥官的吼声，往反方向白跑了 10 尺。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_066",
        roll: 66,
        category: "friend_foe_mixup",
        min_mr: 2,
        name: "流矢误友",
        desc: "目标射偏的远程攻击险些擦中自己人，令另一名敌人本轮失去反应。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_067",
        roll: 67,
        category: "friend_foe_mixup",
        min_mr: 2,
        name: "战旗蒙眼",
        desc: "敌方旗手挥舞战旗用力过猛，旗布盖住了旁边弓手的视线。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_068",
        roll: 68,
        category: "friend_foe_mixup",
        min_mr: 3,
        name: "错递增益",
        desc: "敌方辅助一时手滑，把下一次鼓舞或护盾套到了离得最近的己方队友头上。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_069",
        roll: 69,
        category: "friend_foe_mixup",
        min_mr: 3,
        name: "内讧猜疑",
        desc: "两名敌人因互相绊脚当场拌嘴，下回合均无法彼此提供夹击优势。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_070",
        roll: 70,
        category: "friend_foe_mixup",
        min_mr: 4,
        name: "全员走位撞车",
        desc: "20 尺内两名敌人冲锋路线撞在一起，双双失衡倒地。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_071",
        roll: 71,
        category: "friend_foe_mixup",
        min_mr: 4,
        name: "误击友军",
        desc: "目标下一次近战攻击若落空，将顺势砍中 5 尺内随机一名敌方同伙。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_072",
        roll: 72,
        category: "friend_foe_mixup",
        min_mr: 5,
        name: "阵营迷糊",
        desc: "一名普通敌人突然真诚怀疑自己是不是站错了队，跳过本轮攻击改为原地思考人生。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_073",
        roll: 73,
        category: "environment",
        min_mr: 1,
        name: "地板吱呀",
        desc: "敌人脚下木板或碎石发出响亮咯吱声，令其潜行彻底暴露。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_074",
        roll: 74,
        category: "environment",
        min_mr: 1,
        name: "斜光晃眼",
        desc: "一束穿过窗缝或云隙的光斑恰好照进目标眼睛，令其下次攻击劣势。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_075",
        roll: 75,
        category: "environment",
        min_mr: 2,
        name: "微风灭烛",
        desc: "战场一侧火把突然熄灭，为你创造出一片绝佳的隐匿暗影角落。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_076",
        roll: 76,
        category: "environment",
        min_mr: 2,
        name: "酒桶滚落",
        desc: "角落里不知哪来的空木桶滚进战团，将 1 名敌人撞退 5 尺并化作你的半掩护。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_077",
        roll: 77,
        category: "environment",
        min_mr: 3,
        name: "地脉微震",
        desc: "脚下泥土轻微一抖，15 尺内所有敌方站立者须过敏捷豁免否则倒地。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_078",
        roll: 78,
        category: "environment",
        min_mr: 3,
        name: "烟雾散开",
        desc: "一阵怪风吹散了敌方用来藏身的浓雾或毒烟，却把你的烟幕留得好好的。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_079",
        roll: 79,
        category: "environment",
        min_mr: 4,
        name: "天降奇伞",
        desc: "无论你在高处跌落多少尺，身旁总恰好出现蓬松干草堆或挂毯缓冲，本次跌落伤害归 0。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_080",
        roll: 80,
        category: "environment",
        min_mr: 4,
        name: "门扉自闭",
        desc: "一扇木门或石闸啪地自己关上，恰好挡住赶来增援的敌方小兵 1 轮。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_081",
        roll: 81,
        category: "environment",
        min_mr: 5,
        name: "现实折叠",
        desc: "地面像地毯一样微微拱起，为你和盟友铺出一条无视困难地形的捷径。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_082",
        roll: 82,
        category: "summon_interaction",
        min_mr: 1,
        name: "召唤物走神",
        desc: "敌方召唤物突然被路过的蝴蝶吸引，本轮动作延迟或攻击劣势。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_083",
        roll: 83,
        category: "summon_interaction",
        min_mr: 1,
        name: "契约小字",
        desc: "敌方召唤出的小魔鬼突然掏出小本本核对工时，本轮失去反应。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_084",
        roll: 84,
        category: "summon_interaction",
        min_mr: 2,
        name: "召唤物抱怨",
        desc: "敌方召唤的元素生物对主人发出一声不满低鸣，移动速度减半。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_085",
        roll: 85,
        category: "summon_interaction",
        min_mr: 2,
        name: "路过萌宠",
        desc: "一只不知从哪钻出来的流浪猫蹭过敌人小腿，令其差点摔跤并失反应。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_086",
        roll: 86,
        category: "summon_interaction",
        min_mr: 3,
        name: "召唤物罢工",
        desc: "敌方 1 名非首领召唤物认真考虑了待遇问题，本回合拒绝攻击你。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_087",
        roll: 87,
        category: "summon_interaction",
        min_mr: 3,
        name: "己方召唤振奋",
        desc: "你或盟友的召唤物/伙伴莫名士气大振，下次攻击自带优势并 +PB 伤害。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_088",
        roll: 88,
        category: "summon_interaction",
        min_mr: 4,
        name: "野鬼帮腔",
        desc: "空气中飘过一声戏谑叹息，吓得敌方不死仆从齐刷刷退后 5 尺。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_089",
        roll: 89,
        category: "summon_interaction",
        min_mr: 4,
        name: "召唤物倒戈",
        desc: "敌方 1 名普通召唤物误认口令，本回合转头拍了原主人一下。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_090",
        roll: 90,
        category: "summon_interaction",
        min_mr: 5,
        name: "酒馆串门客",
        desc: "一道混沌微隙闪过，酒馆里某位热心酒客顺手扔出一只酒杯砸晕了 1 名杂兵 1 轮。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_091",
        roll: 91,
        category: "fate_dice",
        min_mr: 1,
        name: "骰缘微偏",
        desc: "你本轮下一次属性检定获得 +2 幸运加值。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_092",
        roll: 92,
        category: "fate_dice",
        min_mr: 1,
        name: "厄运传染",
        desc: "触发目标的下一次豁免检定承受 -2 减值。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_093",
        roll: 93,
        category: "fate_dice",
        min_mr: 2,
        name: "重掷福利",
        desc: "你获得 1 枚临时幸运点（本战有效），可重掷一次任意 D20。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_094",
        roll: 94,
        category: "fate_dice",
        min_mr: 2,
        name: "顺延大吉",
        desc: "你下一次攻击的重击门槛临时再降 1 点（例如 18–20 变为 17–20，至下回合末）。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_095",
        roll: 95,
        category: "fate_dice",
        min_mr: 3,
        name: "点数借贷",
        desc: "敌方刚才浪费的高出目仿佛借给了你，你下次检定直接 +PB。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_096",
        roll: 96,
        category: "fate_dice",
        min_mr: 3,
        name: "强敌失手",
        desc: "指定 30 尺内 1 名敌人，其下一次攻击检定若掷出 1–3 均视作天然 1。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_097",
        roll: 97,
        category: "fate_dice",
        min_mr: 4,
        name: "双骰择优",
        desc: "你与 1 名盟友的下一次豁免检定自动获得优势。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_098",
        roll: 98,
        category: "fate_dice",
        min_mr: 4,
        name: "传奇动摇",
        desc: "强敌下一次消耗传奇抗性时，必须额外付出 1 次反应动作作为代价。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_099",
        roll: 99,
        category: "fate_dice",
        min_mr: 5,
        name: "命运红利",
        desc: "立刻获得 1 次免费「命运偏斜」（0 MP，本战有效）。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_100",
        roll: 100,
        category: "non_combat_encounter",
        min_mr: 1,
        name: "肖像画歪",
        desc: "贴在墙上的通缉令把你的脸画得像个完全不认识的路人，守卫多看了两眼还是放你走了。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_101",
        roll: 101,
        category: "non_combat_encounter",
        min_mr: 1,
        name: "钥匙滑落",
        desc: "看守打哈欠时，腰间的牢房或仓库钥匙不偏不倚滑进你脚边的阴影里。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_102",
        roll: 102,
        category: "non_combat_encounter",
        min_mr: 2,
        name: "门锁自开",
        desc: "你刚轻轻敲了两下，生锈的老锁居然自己咔哒一声弹开了。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_103",
        roll: 103,
        category: "non_combat_encounter",
        min_mr: 2,
        name: "偶拾秘信",
        desc: "一阵穿堂风把一页写着有用线索的便条吹到你靴面上。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_104",
        roll: 104,
        category: "non_combat_encounter",
        min_mr: 3,
        name: "贵人认错",
        desc: "门卫把你误认成了某位姗姗来迟的贵宾，毕恭毕敬地请你们直接进了内厅。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_105",
        roll: 105,
        category: "non_combat_encounter",
        min_mr: 3,
        name: "酒账免单",
        desc: "酒馆老板今天恰好中了赌局，高兴地请你们全队免费吃喝并附赠一条地方传闻。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_106",
        roll: 106,
        category: "non_combat_encounter",
        min_mr: 4,
        name: "奇货压底",
        desc: "你在杂货摊最底下的破箱子里翻出一件老板根本不识货的精良魔法小玩意。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_107",
        roll: 107,
        category: "non_combat_encounter",
        min_mr: 4,
        name: "巧遇熟人",
        desc: "转角恰好撞见一位曾在「世界尽头的酒馆」喝过酒的旅行者，对方愿意顺手帮你们解围。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      },
      {
        id: "coinc_108",
        roll: 108,
        category: "non_combat_encounter",
        min_mr: 5,
        name: "荒诞捷径",
        desc: "你推开一扇看似死胡同的杂物间木门，门后竟直接通向你们苦苦寻找的目标大厅侧廊。",
        tone: "favorable_or_disruptive",
        settlement: "hybrid_or_narrative"
      }
    ]
  };

  // src/core/tavern-partners.mjs
  var PARTNER_SCHEMA_VERSION = "tavern_partner_v1";
  var PARTNER_PRESET_ROLES = Object.freeze([
    { id: "mythic_mentor", label: "神话导师", desc: "传授神话技能指导、奇谋组合、跨世界知识与晋升点评。" },
    { id: "chief_advisor", label: "首席顾问", desc: "参与重大局势推演、谈判筹谋与多方博弈建议。" },
    { id: "co_owner", label: "共同经营者", desc: "共享酒馆议事席位，协助制定特权规则与拓展异界人脉。" },
    { id: "tavern_manager", label: "酒馆管理者", desc: "维持酒馆秩序、接待高危来客与调度日常事务。" },
    { id: "bartender", label: "酒保", desc: "调制跨世界特调饮品、倾听秘闻并调节馆内气氛。" },
    { id: "chef", label: "厨师", desc: "烹制原世界特色料理，提供长休氛围与奇异食谱互动。" },
    { id: "planar_liaison", label: "异界联络人", desc: "引荐其他位面或作品来客、开辟特殊旅行入口。" },
    { id: "info_broker", label: "情报提供者", desc: "依自身知识范围交换秘密、动向与隐藏线索。" },
    { id: "merchant", label: "商人", desc: "提供原世界珍奇商品、材料与跨界以物易物。" },
    { id: "gear_supplier", label: "装备供应商", desc: "打造或引荐可对接本体装备库的特色装备与武器。" },
    { id: "magic_researcher", label: "魔法研究者", desc: "研究魔网异常、跨体系力量转译与法术实验。" },
    { id: "trick_researcher", label: "奇谋研究者", desc: "协助构思「现实漏洞」奇谋方案与技能组合。" },
    { id: "adventure_companion", label: "冒险伙伴", desc: "可受邀同行，按本体队友规则参与冒险。" },
    { id: "resident_guest", label: "常驻客人", desc: "长期留驻酒馆休闲、闲谈、博弈或触发日常奇遇。" },
    { id: "special_investor", label: "特殊投资者", desc: "提供稀有资源、特殊人脉、庇护或异界资助。" },
    { id: "partner", label: "普通合伙人", desc: "平等自由的合作关系，按约定提供灵活协助。" }
  ]);
  var PARTNER_ROLE_MAP = Object.freeze(Object.fromEntries(PARTNER_PRESET_ROLES.map((r) => [r.id, r])));
  var PARTNER_STATUS_LABELS = Object.freeze({
    active_in_tavern: "当前在店",
    away: "暂时离店",
    pending_story_invite: "待剧情邀请",
    companion: "正式同行中",
    ended: "已解除合作",
    deceased: "已故"
  });
  var VALID_STATUSES = new Set(Object.keys(PARTNER_STATUS_LABELS));
  var VALID_AVATAR_SOURCES = /* @__PURE__ */ new Set(["host_npc", "mod_asset", "custom_url", "uploaded_ref", "default_placeholder"]);
  var VALID_TEACH_MODES = /* @__PURE__ */ new Set(["mastered", "borrowed", "requires_medium", "mentor_only"]);
  var arr2 = (x) => Array.isArray(x) ? x : [];
  var str3 = (x, max = 240) => typeof x === "string" ? x.trim().slice(0, max) : "";
  var strList = (x, maxItems = 16, maxLen = 160) => arr2(x).map((v) => str3(v, maxLen)).filter(Boolean).slice(0, maxItems);
  var check3 = (ok3, msg = "合伙人操作未满足条件") => {
    if (!ok3) throw new RangeError(msg);
  };
  var _seq = 1;
  function allocStableId(prefix) {
    const ts = Date.now().toString(36);
    const n = (_seq++).toString(36);
    return `${prefix}_${ts}_${n}`;
  }
  function normalizePartnerPortrait(raw) {
    const p = raw && typeof raw === "object" ? raw : {};
    const source_type = VALID_AVATAR_SOURCES.has(p.source_type) ? p.source_type : "default_placeholder";
    let ref = str3(p.ref, 400);
    if (ref.startsWith("data:image/") && ref.length > 400) ref = "";
    return {
      source_type,
      ref,
      description: str3(p.description, 400),
      generation_prompt: str3(p.generation_prompt, 800)
    };
  }
  function normalizePartnerCharacter(raw) {
    const c = raw && typeof raw === "object" ? raw : {};
    return {
      ref: str3(c.ref, 100),
      name: str3(c.name, 80),
      aliases: strList(c.aliases, 8, 60),
      origin_work: str3(c.origin_work, 100) || "原创 / 费伦",
      origin_world: str3(c.origin_world, 100) || "费伦",
      timeline: str3(c.timeline, 120),
      race: str3(c.race, 80),
      identity: str3(c.identity, 140),
      appearance: str3(c.appearance, 400),
      personality: str3(c.personality, 400),
      speech_style: str3(c.speech_style, 240),
      values: strList(c.values, 8, 100),
      background: str3(c.background, 800),
      knowledge_scope: strList(c.knowledge_scope, 12, 120),
      abilities: strList(c.abilities, 16, 160),
      relationships: strList(c.relationships, 12, 160),
      goals: strList(c.goals, 8, 140),
      preferences: strList(c.preferences, 10, 120),
      limitations: strList(c.limitations, 10, 160)
    };
  }
  function normalizeServiceItem(x, kind = "service") {
    if (typeof x === "string") {
      const t = str3(x, 160);
      return t ? { id: allocStableId(kind), name: t, desc: "", cost_note: "", library_ref: "", acquisition: "mastered" } : null;
    }
    if (!x || typeof x !== "object") return null;
    const name = str3(x.name || x.title, 100);
    if (!name) return null;
    return {
      id: str3(x.id, 64) || allocStableId(kind),
      name,
      desc: str3(x.desc || x.description || x.effect, 360),
      cost_note: str3(x.cost_note || x.cost || x.condition, 140),
      library_ref: str3(x.library_ref || x.ref, 120),
      acquisition: VALID_TEACH_MODES.has(x.acquisition) ? x.acquisition : "mastered",
      related_skills: strList(x.related_skills, 4, 40)
    };
  }
  function normalizePartnershipBlock(raw) {
    const p = raw && typeof raw === "object" ? raw : {};
    const rawRoles = strList(p.roles, 10, 48);
    const roles = rawRoles.length ? rawRoles : ["partner"];
    const custom_roles = strList(p.custom_roles, 6, 48);
    const mentor = p.mentor === true || roles.includes("mythic_mentor") || roles.includes("神话导师");
    return {
      roles,
      custom_roles,
      motivation: str3(p.motivation, 400),
      arrival_scene: str3(p.arrival_scene, 400),
      cooperation_terms: strList(p.cooperation_terms, 10, 180),
      presence_preference: str3(p.presence_preference, 120) || "随兴到访",
      mentor,
      mentor_domains: strList(p.mentor_domains, 10, 80),
      special_privileges: arr2(p.special_privileges).map((x) => normalizeServiceItem(x, "priv")).filter(Boolean).slice(0, 12),
      services: arr2(p.services).map((x) => normalizeServiceItem(x, "svc")).filter(Boolean).slice(0, 12),
      teachable_skills: arr2(p.teachable_skills).map((x) => normalizeServiceItem(x, "teach")).filter(Boolean).slice(0, 16),
      mythic_tricks: arr2(p.mythic_tricks).map((x) => normalizeServiceItem(x, "mtrk")).filter(Boolean).slice(0, 12),
      unique_goods: arr2(p.unique_goods).map((x) => normalizeServiceItem(x, "good")).filter(Boolean).slice(0, 16),
      travel_destinations: strList(p.travel_destinations, 8, 120),
      support_abilities: arr2(p.support_abilities).map((x) => normalizeServiceItem(x, "sup")).filter(Boolean).slice(0, 10)
    };
  }
  function normalizePartnerInteraction(raw) {
    const i = raw && typeof raw === "object" ? raw : {};
    return {
      greeting: str3(i.greeting, 320),
      dialogue_examples: strList(i.dialogue_examples, 8, 220),
      daily_topics: strList(i.daily_topics, 10, 140),
      special_events: strList(i.special_events, 10, 200),
      companion_reactions: strList(i.companion_reactions, 8, 180),
      relationship_hooks: strList(i.relationship_hooks, 8, 180)
    };
  }
  function normalizePartnerReferences(raw) {
    const r = raw && typeof raw === "object" ? raw : {};
    return {
      canon_facts: strList(r.canon_facts, 16, 180),
      save_facts: strList(r.save_facts, 16, 180),
      original_additions: strList(r.original_additions, 16, 180),
      uncertain_details: strList(r.uncertain_details, 16, 180)
    };
  }
  function normalizePartnerMemory(raw) {
    const m = raw && typeof raw === "object" ? raw : {};
    return {
      first_met: str3(m.first_met, 160),
      joined_at: str3(m.joined_at, 80),
      key_experiences: strList(m.key_experiences, 30, 220),
      promises: strList(m.promises, 16, 180),
      relation_summary: str3(m.relation_summary, 240) || "初识合作",
      granted_abilities: arr2(m.granted_abilities).map((x) => normalizeServiceItem(x, "grant")).filter(Boolean).slice(0, 24),
      completed_trades: strList(m.completed_trades, 30, 180),
      special_events_log: strList(m.special_events_log, 20, 200),
      cross_relations: strList(m.cross_relations, 16, 160),
      location: str3(m.location, 80) || "世界尽头的酒馆",
      is_companion: m.is_companion === true,
      chat_digest: str3(m.chat_digest, 360)
    };
  }
  function normalizePartnerInstance(raw) {
    if (!raw || typeof raw !== "object") return null;
    const ch = normalizePartnerCharacter(raw.character ?? raw);
    if (!ch.name) return null;
    const instance_id = str3(raw.instance_id, 64) || allocStableId("tp");
    const status = VALID_STATUSES.has(raw.status) ? raw.status : "active_in_tavern";
    const memory = normalizePartnerMemory(raw.memory);
    if (status === "companion") memory.is_companion = true;
    if (status === "ended" || status === "deceased") memory.is_companion = false;
    return {
      schema_version: PARTNER_SCHEMA_VERSION,
      instance_id,
      template_id: str3(raw.template_id, 64),
      host_npc_id: str3(raw.host_npc_id, 80),
      source_ability_id: str3(raw.source_ability_id, 64) || `src_${instance_id}`,
      canon_ref: {
        origin_work: ch.origin_work,
        name: ch.name,
        timeline: ch.timeline
      },
      join_mode: raw.join_mode === "story_invite" ? "story_invite" : "direct",
      status,
      character: ch,
      partnership: normalizePartnershipBlock(raw.partnership),
      interaction: normalizePartnerInteraction(raw.interaction),
      references: normalizePartnerReferences(raw.references),
      portrait: normalizePartnerPortrait(raw.portrait),
      memory
    };
  }
  function normalizePartnersList(rawList) {
    const seenInst = /* @__PURE__ */ new Set();
    const seenHost = /* @__PURE__ */ new Set();
    const out = [];
    for (const item of arr2(rawList)) {
      const p = normalizePartnerInstance(item);
      if (!p) continue;
      if (seenInst.has(p.instance_id)) continue;
      if (p.host_npc_id && seenHost.has(p.host_npc_id)) continue;
      seenInst.add(p.instance_id);
      if (p.host_npc_id) seenHost.add(p.host_npc_id);
      out.push(p);
      if (out.length >= 80) break;
    }
    return out;
  }
  function normalizeMasteredTeachings(rawList) {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const x of arr2(rawList)) {
      if (!x || typeof x !== "object") continue;
      const id2 = str3(x.teaching_id || x.id, 64);
      const name = str3(x.name, 100);
      if (!id2 || !name || seen.has(id2)) continue;
      seen.add(id2);
      out.push({
        teaching_id: id2,
        name,
        desc: str3(x.desc, 360),
        acquisition: VALID_TEACH_MODES.has(x.acquisition) ? x.acquisition : "mastered",
        source_partner_id: str3(x.source_partner_id, 64),
        source_partner_name: str3(x.source_partner_name, 80),
        source_ability_id: str3(x.source_ability_id, 64),
        library_ref: str3(x.library_ref, 120),
        active: x.active !== false
      });
      if (out.length >= 100) break;
    }
    return out;
  }
  function normalizeSceneContext(raw, partners) {
    const sc = raw && typeof raw === "object" ? raw : {};
    const validIds = new Set(arr2(partners).map((p) => p.instance_id));
    return {
      in_tavern: sc.in_tavern === true,
      active_partner_ids: arr2(sc.active_partner_ids).map((x) => str3(x, 64)).filter((id2) => validIds.has(id2)).slice(0, 8)
    };
  }
  function upsertPartnerInTavern(tavern, payload) {
    const joinMode = payload.join_mode === "story_invite" ? "story_invite" : "direct";
    const incomingHostNpc = str3(payload.host_npc_id, 80);
    if (incomingHostNpc) {
      const dup = tavern.partners.find((p) => p.host_npc_id === incomingHostNpc);
      check3(!dup, `该现有人物（${dup?.character?.name ?? incomingHostNpc}）已在合伙人列表中，禁止重复创建`);
    }
    const desiredStatus = payload.status || (joinMode === "story_invite" ? "pending_story_invite" : "active_in_tavern");
    const inst = normalizePartnerInstance({
      ...payload,
      join_mode: joinMode,
      status: desiredStatus,
      memory: {
        ...payload.memory ?? {},
        joined_at: payload.memory?.joined_at || (joinMode === "direct" ? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) : ""),
        first_met: payload.memory?.first_met || (joinMode === "story_invite" ? "等待酒馆初遇演绎" : "直接受邀加入世界尽头的酒馆")
      }
    });
    check3(inst, "合伙人档案缺少姓名");
    const idx = tavern.partners.findIndex((p) => p.instance_id === inst.instance_id);
    if (idx >= 0) tavern.partners[idx] = inst;
    else tavern.partners.push(inst);
    return inst;
  }
  function patchPartnerFields(tavern, instanceId, patch) {
    const target = tavern.partners.find((p) => p.instance_id === instanceId);
    check3(target, "未找到指定合伙人");
    const next = structuredClone(target);
    if (patch.character && typeof patch.character === "object") {
      for (const [k, v] of Object.entries(patch.character)) {
        if (k !== "ref" || v) next.character[k] = v;
      }
      next.character = normalizePartnerCharacter(next.character);
      next.canon_ref = { origin_work: next.character.origin_work, name: next.character.name, timeline: next.character.timeline };
    }
    if (patch.partnership && typeof patch.partnership === "object") {
      next.partnership = normalizePartnershipBlock({ ...next.partnership, ...patch.partnership });
    }
    if (patch.interaction && typeof patch.interaction === "object") {
      next.interaction = normalizePartnerInteraction({ ...next.interaction, ...patch.interaction });
    }
    if (patch.references && typeof patch.references === "object") {
      next.references = normalizePartnerReferences({ ...next.references, ...patch.references });
    }
    if (patch.portrait && typeof patch.portrait === "object") {
      next.portrait = normalizePartnerPortrait({ ...next.portrait, ...patch.portrait });
    }
    const idx = tavern.partners.findIndex((p) => p.instance_id === instanceId);
    tavern.partners[idx] = next;
    return next;
  }
  function setPartnerStatus(tavern, instanceId, nextStatus, note = "") {
    check3(VALID_STATUSES.has(nextStatus), "无效合伙人状态");
    const target = tavern.partners.find((p) => p.instance_id === instanceId);
    check3(target, "未找到指定合伙人");
    target.status = nextStatus;
    if (nextStatus === "companion") {
      target.memory.is_companion = true;
      target.memory.location = "随行队伍";
    } else if (nextStatus === "active_in_tavern") {
      target.memory.is_companion = false;
      target.memory.location = "世界尽头的酒馆";
      if (!target.memory.joined_at) target.memory.joined_at = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    } else if (nextStatus === "away") {
      target.memory.is_companion = false;
      target.memory.location = "游历中";
    } else if (nextStatus === "ended") {
      target.memory.is_companion = false;
      target.partnership.mentor = false;
      for (const t of tavern.mastered_teachings) {
        if (t.source_partner_id === instanceId && t.acquisition === "borrowed") {
          t.active = false;
        }
      }
    } else if (nextStatus === "deceased") {
      target.memory.is_companion = false;
      target.partnership.mentor = false;
    }
    if (note) {
      target.memory.key_experiences = [...target.memory.key_experiences, str3(note, 220)].slice(-30);
    }
    return target;
  }
  function grantPartnerTeaching(tavern, instanceId, teaching) {
    const target = tavern.partners.find((p) => p.instance_id === instanceId);
    check3(target, "未找到指定合伙人");
    const name = str3(teaching?.name, 100);
    check3(name, "教学能力名称不能为空");
    const acquisition = VALID_TEACH_MODES.has(teaching?.acquisition) ? teaching.acquisition : "mastered";
    const entry = {
      teaching_id: str3(teaching?.teaching_id, 64) || allocStableId("tchg"),
      name,
      desc: str3(teaching?.desc, 360),
      acquisition,
      source_partner_id: target.instance_id,
      source_partner_name: target.character.name,
      source_ability_id: target.source_ability_id,
      library_ref: str3(teaching?.library_ref, 120),
      active: true
    };
    const idx = tavern.mastered_teachings.findIndex((x) => x.teaching_id === entry.teaching_id);
    if (idx >= 0) tavern.mastered_teachings[idx] = entry;
    else tavern.mastered_teachings.push(entry);
    target.memory.granted_abilities = [
      ...target.memory.granted_abilities.filter((x) => x.name !== name),
      { id: entry.teaching_id, name, desc: entry.desc, cost_note: acquisition, library_ref: entry.library_ref, acquisition, related_skills: [] }
    ].slice(-24);
    return entry;
  }

  // src/core/trickster-v3.mjs
  var TRICKSTER = "trickster";
  var TRICKSTER_SKILLS_V3 = Object.freeze(trickster_skills_v3_default.skills);
  var TRICKSTER_SKILL_MAP = Object.freeze(Object.fromEntries(trickster_skills_v3_default.skills.map((s) => [s.id, s])));
  var TRICKSTER_SKILL_IDS = Object.freeze(trickster_skills_v3_default.skills.map((s) => s.id));
  var TRICKSTER_COMBOS_V3 = Object.freeze(trickster_skills_v3_default.combo_tricks);
  var TRICKSTER_COINCIDENCES_V3 = Object.freeze(trickster_coincidences_v3_default.events);
  var TRICKSTER_TRICKS = Object.freeze({
    sleight_of_hand: { id: "sleight_of_hand", name: "窃魔妙手", skill: "巧手", mapTo: "sleight_of_hand" },
    shatter_guard: { id: "shatter_guard", name: "碎盾破防", skill: "运动", mapTo: "athletics" },
    turn_the_tables: { id: "turn_the_tables", name: "逆势反击", skill: "体操", mapTo: "acrobatics" },
    misdirection: { id: "misdirection", name: "误导戏法", skill: "欺瞒", mapTo: "deception" },
    absurd_heckle: { id: "absurd_heckle", name: "嘲弄喝断", skill: "游说", mapTo: "persuasion" },
    completely_normal_spell: { id: "completely_normal_spell", name: "寻常戏法", skill: "奥秘", mapTo: "arcana" },
    spot_the_seam: { id: "spot_the_seam", name: "洞察裂隙", skill: "察觉", mapTo: "perception" }
  });
  var TRICKS = Object.freeze(TRICKSTER_SKILL_IDS);
  var TAVERN_TIERS = Object.freeze([
    null,
    { level: 1, name: "无名小酒馆", scope: "进入、休息、饮酒、邀请已认识的角色。" },
    { level: 2, name: "异乡人的酒馆", scope: "随机接待费伦各地的特殊旅客与奇异商客。" },
    { level: 3, name: "位面交汇处", scope: "接待 D&D 多元宇宙其他位面与晶壁系来客。" },
    { level: 4, name: "万界酒馆", scope: "接待其他作品、跨世界观与已安装联动 Mod 角色。" },
    { level: 5, name: "世界尽头的酒馆", scope: "主动邀请指定世界与指定身份的特殊客人。" }
  ]);
  var TAVERN_VISITOR_MODES = Object.freeze({
    faerun_only: "纯费伦",
    dnd_multiverse: "D&D 多元宇宙",
    installed_mods: "已安装 Mod 联动",
    open_crossover: "开放跨世界",
    targeted: "指定世界或人物"
  });
  var DEFAULT_TAVERN_RULES = Object.freeze([
    { id: "base_lang", text: "所有客人自动理解彼此语言。", builtin: true, active: true },
    { id: "base_nodeath", text: "酒馆内禁止真正的死亡。", builtin: true, active: true },
    { id: "base_nosoul", text: "未经老板许可，不得在馆内收取他人灵魂。", builtin: true, active: true },
    { id: "base_nodamage", text: "未经允许，不得破坏酒馆陈设与结构。", builtin: true, active: true },
    { id: "base_tab", text: "老板能立刻察觉谁没有支付酒钱。", builtin: true, active: true },
    { id: "base_barter", text: "客人可用故事、知识、记忆或特殊物品抵付酒资。", builtin: true, active: true },
    { id: "base_gods", text: "神祇化身与超凡存在同样须遵守基本待客规则。", builtin: true, active: true }
  ]);
  var PRESET_TAVERN_VISITORS = Object.freeze([
    {
      visitor_id: "preset_faerun_bard",
      name: "“银舌”维斯珀",
      origin_world: "费伦 · 深水城",
      mode_tag: "faerun_only",
      identity: "流浪琴师与冷门秘闻贩子",
      summary: "随身带着三把调音诡异的鲁特琴，愿用博德之门贵族丑闻换一杯烈酒。",
      hook: "可交换地方秘闻或临时表演心得。"
    },
    {
      visitor_id: "preset_sigil_cartographer",
      name: "指针匠科拉",
      origin_world: "D&D 多元宇宙 · 印记城",
      mode_tag: "dnd_multiverse",
      identity: "位面门扉测绘师（提夫林）",
      summary: "正在绘制一张每小时都会自己改写的传送门地图，对老板的酒馆后门大感兴趣。",
      hook: "可交易位面捷径情报或奇异小饰品。"
    },
    {
      visitor_id: "preset_planar_chef",
      name: "流浪厨师巴尔托",
      origin_world: "费伦 · 幽暗地域商路",
      mode_tag: "faerun_only",
      identity: "怪异食材料理人",
      summary: "坚信发光蘑菇与火蜥蜴尾能炖出令人忘忧的佳肴，正在寻找敢试菜的酒馆。",
      hook: "可免费试吃获得临时增益或触发轻松酒馆奇遇。"
    }
  ]);
  var PHASES2 = ["未觉醒", "初触混沌", "破律诡术", "窃命易轨", "混沌剧场", "重写宿命"];
  var FRACTURES = ["none", "dull", "stagnant"];
  var VISITOR_MODE_KEYS = Object.keys(TAVERN_VISITOR_MODES);
  var arr3 = (x) => Array.isArray(x) ? x : [];
  var str4 = (x, max = 120) => typeof x === "string" ? x.trim().slice(0, max) : "";
  var clamp4 = (n, min, max, fb = min) => Number.isInteger(n) ? Math.max(min, Math.min(max, n)) : fb;
  var check4 = (ok3, msg = "未满足诡计条件") => {
    if (!ok3) throw new RangeError(msg);
  };
  var pbForLevel = (level) => !Number.isSafeInteger(level) || level < 1 ? null : level >= 17 ? 6 : level >= 13 ? 5 : level >= 9 ? 4 : level >= 5 ? 3 : 2;
  var pbFallback = (mr) => mr >= 5 ? 6 : mr === 4 ? 5 : mr === 3 ? 4 : mr === 2 ? 3 : 2;
  function trickSlotCap(mr) {
    return [0, 2, 4, 6, 8, 10][clamp4(mr, 0, 5, 0)] ?? 0;
  }
  function trickTierCap(mr) {
    return [0, 1, 2, 2, 3, 3][clamp4(mr, 0, 5, 0)] ?? 0;
  }
  function tricksterLimits(p, mr, level) {
    const pb = pbForLevel(level) ?? pbFallback(mr);
    const mpMax = mr > 0 ? mr + 2 : 0;
    const slots = trickSlotCap(mr);
    const tierCap = trickTierCap(mr);
    const fracture = normalizeFracture(p?.fracture);
    const stalled = fracture === "stagnant";
    const critThreshold = stalled ? 20 : mr >= 3 ? 18 : mr >= 1 ? 19 : 20;
    const shortRestRecover = mr >= 2 ? Math.floor(mpMax / 2) : 0;
    const arcanaTier = p?.mythic_skills?.arcana ?? 0;
    const cantripLimit = arcanaTier >= 3 ? 3 : arcanaTier >= 1 ? 2 : 0;
    const maxStealSpellLevel = arcanaTier >= 3 ? 9 : arcanaTier >= 2 ? Math.min(6, pb + 1) : arcanaTier >= 1 ? 3 : 0;
    const tavernTier = mr > 0 ? TAVERN_TIERS[mr] : null;
    return {
      pb,
      slots,
      tier_cap: tierCap,
      mp_max: mpMax,
      short_rest_recover: shortRestRecover,
      recovery: mr >= 2 ? "长休（短休回半）" : "长休",
      phase: PHASES2[mr] ?? "未觉醒",
      crit_threshold: critThreshold,
      crit_ignores_immunity: mr >= 5 && !stalled,
      coincidence_allowed: mr >= 1 && !stalled,
      coincidence_pool_size: TRICKSTER_COINCIDENCES_V3.filter((c) => c.min_mr <= mr).length,
      theater_state: mr < 4 ? "locked" : p?.theater_state === "suppressed" ? "suppressed" : "expanded",
      cantrip_limit: cantripLimit,
      max_steal_spell_level: maxStealSpellLevel,
      tavern_level: mr,
      tavern_name: tavernTier?.name ?? "未开启",
      ascension_blocked: stalled,
      fracture
    };
  }
  function normalizeFracture(raw) {
    if (raw === "stagnant" || raw === "script_locked" || raw === "二阶·命运凝滞") return "stagnant";
    if (raw === "dull" || raw === "一阶·笑意干涸" || raw === "一阶·狂想枯竭") return "dull";
    return "none";
  }
  function normalizeSkillMap(rawSkills, legacyEquipped, mr) {
    const maxSkills = trickSlotCap(mr);
    const maxTier = trickTierCap(mr);
    const out = {};
    if (rawSkills && typeof rawSkills === "object" && !Array.isArray(rawSkills)) {
      for (const [k, v] of Object.entries(rawSkills)) {
        if (Object.hasOwn(TRICKSTER_SKILL_MAP, k) && Object.keys(out).length < maxSkills) {
          const tier = clamp4(v, 1, Math.max(1, maxTier), 1);
          if (maxTier > 0) out[k] = Math.min(tier, maxTier);
        }
      }
    }
    if (Object.keys(out).length === 0 && Array.isArray(legacyEquipped) && maxSkills > 0) {
      for (const oldId of legacyEquipped) {
        const mapped = TRICKSTER_TRICKS[oldId]?.mapTo ?? (Object.hasOwn(TRICKSTER_SKILL_MAP, oldId) ? oldId : null);
        if (mapped && !out[mapped] && Object.keys(out).length < maxSkills) {
          out[mapped] = 1;
        }
      }
    }
    return out;
  }
  function normalizeCustomTricks(list) {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const x of arr3(list)) {
      if (!x || typeof x !== "object") continue;
      const id2 = str4(x.trick_id || x.id, 64);
      const name = str4(x.name, 80);
      if (!id2 || !name || seen.has(id2)) continue;
      seen.add(id2);
      out.push({
        trick_id: id2,
        name,
        skills: arr3(x.skills).filter((s) => Object.hasOwn(TRICKSTER_SKILL_MAP, s)).slice(0, 3),
        action: str4(x.action, 40) || "主动作",
        cost: str4(x.cost, 40) || "1 MP",
        dc_note: str4(x.dc_note, 80),
        settlement_mode: ["local", "hybrid", "manual"].includes(x.settlement_mode) ? x.settlement_mode : "manual",
        library_ref: str4(x.library_ref, 100),
        desc: str4(x.desc, 500),
        repeatable: x.repeatable !== false
      });
      if (out.length >= 40) break;
    }
    return out;
  }
  function normalizeStolenLedger(raw) {
    const s = raw && typeof raw === "object" ? raw : {};
    const normSlot = (x) => x && typeof x === "object" && Number.isInteger(x.level) && x.level >= 1 && x.level <= 9 ? { id: str4(x.id, 60) || "slot_" + x.level, level: x.level, source: str4(x.source, 60) || "敌方施法者", expires: str4(x.expires, 24) || "long_rest" } : null;
    const normAbility = (x) => x && typeof x === "object" && str4(x.name, 80) ? { id: str4(x.id, 60) || "ab_" + str4(x.name, 20), name: str4(x.name, 80), source: str4(x.source, 60) || "窃取目标", library_ref: str4(x.library_ref, 100), expires: str4(x.expires, 24) || "combat_end" } : null;
    const normRes = (x) => x && typeof x === "object" && str4(x.type, 40) ? { id: str4(x.id, 60) || "res_" + str4(x.type, 20), type: str4(x.type, 40), kind: x.kind === "immunity" ? "immunity" : "resistance", source: str4(x.source, 60) || "窃取目标", expires: str4(x.expires, 24) || "combat_end" } : null;
    const normLR = (x) => x && typeof x === "object" && Number.isInteger(x.remaining) && x.remaining >= 0 ? { id: str4(x.id, 60) || "lr_1", source: str4(x.source, 60) || "传奇强敌", remaining: clamp4(x.remaining, 0, 5, 1), expires: str4(x.expires, 24) || "long_rest" } : null;
    return {
      spell_slots: arr3(s.spell_slots).map(normSlot).filter(Boolean).slice(0, 12),
      abilities: arr3(s.abilities).map(normAbility).filter(Boolean).slice(0, 20),
      resistances: arr3(s.resistances).map(normRes).filter(Boolean).slice(0, 16),
      legendary_resistances: arr3(s.legendary_resistances).map(normLR).filter(Boolean).slice(0, 8)
    };
  }
  function normalizeTavern(raw, mr) {
    const t = raw && typeof raw === "object" ? raw : {};
    const mode = VISITOR_MODE_KEYS.includes(t.visitor_mode) ? t.visitor_mode : "faerun_only";
    const normVisitor = (v) => v && typeof v === "object" && str4(v.name, 60) ? {
      visitor_id: str4(v.visitor_id, 60) || "vis_" + str4(v.name, 20),
      name: str4(v.name, 60),
      origin_world: str4(v.origin_world, 80) || "费伦",
      identity: str4(v.identity, 100),
      summary: str4(v.summary, 300),
      hook: str4(v.hook, 200),
      relation: str4(v.relation, 40) || "普通客人",
      notes: str4(v.notes, 300)
    } : null;
    const customRules = arr3(t.custom_rules).filter((r) => r && typeof r === "object" && str4(r.text, 200)).map((r) => ({ id: str4(r.id, 50) || "rule_" + str4(r.text, 16), text: str4(r.text, 200), active: r.active !== false })).slice(0, 20);
    const trades = arr3(t.trades).filter((x) => x && typeof x === "object" && str4(x.item_name, 80)).map((x) => ({
      trade_id: str4(x.trade_id, 60),
      visitor_name: str4(x.visitor_name, 60),
      item_name: str4(x.item_name, 80),
      cost_note: str4(x.cost_note, 120),
      library_ref: str4(x.library_ref, 100),
      acquired_at: str4(x.acquired_at, 40)
    })).slice(0, 60);
    const currentVisitors = arr3(t.current_visitors).map(normVisitor).filter(Boolean).slice(0, 8);
    const regulars = arr3(t.regulars).map(normVisitor).filter(Boolean).slice(0, 24);
    const history = arr3(t.visitor_history).map((x) => str4(x, 80)).filter(Boolean).slice(0, 60);
    const partners = normalizePartnersList(t.partners);
    const masteredTeachings = normalizeMasteredTeachings(t.mastered_teachings);
    const sceneContext = normalizeSceneContext(t.scene_context, partners);
    return {
      level: mr,
      visitor_mode: mode,
      refresh_ready: t.refresh_ready === false ? false : true,
      current_visitors: currentVisitors.length ? currentVisitors : mr >= 1 ? [PRESET_TAVERN_VISITORS[0]] : [],
      regulars,
      visitor_history: history,
      custom_rules: customRules,
      trades,
      partners,
      mastered_teachings: masteredTeachings,
      scene_context: sceneContext
    };
  }
  function normalizeCombatTrickster(rawCombat, mr) {
    const prev = rawCombat?.trickster && typeof rawCombat.trickster === "object" ? rawCombat.trickster : {};
    const trickFateActive = mr >= 5 && (prev.trick_fate_active === true || rawCombat?.active_powers?.trick_fate === true);
    return {
      trick_fate_active: trickFateActive,
      trick_fate_target: trickFateActive ? str4(prev.trick_fate_target, 60) : "",
      jester_privilege_remaining: trickFateActive ? prev.jester_privilege_remaining === 0 ? 0 : 1 : 0,
      coincidences_triggered: clamp4(prev.coincidences_triggered, 0, 999, 0),
      recent_coincidence_ids: arr3(prev.recent_coincidence_ids).map((x) => str4(x, 24)).filter(Boolean).slice(-8),
      fate_dice_log: arr3(prev.fate_dice_log).slice(-12)
    };
  }
  function normalizeTrickster(s, raw = s) {
    const p = raw?.path_state?.[TRICKSTER] ?? {};
    const mr = s.mythic.mr;
    const fracture = normalizeFracture(p.fracture);
    const mythicSkills = normalizeSkillMap(p.mythic_skills, p.tricks_equipped, mr);
    const customTricks = normalizeCustomTricks(p.custom_tricks);
    const customCoincidences = arr3(p.custom_coincidences).filter((c) => c && typeof c === "object" && str4(c.name, 60) && str4(c.desc, 240)).map((c) => ({ id: str4(c.id, 40) || "cc_" + str4(c.name, 16), category: str4(c.category, 32) || "non_combat_encounter", min_mr: clamp4(c.min_mr, 1, 5, 1), name: str4(c.name, 60), desc: str4(c.desc, 240) })).slice(0, 40);
    const cantripSpells = arr3(p.cantrip_spells).map((x) => str4(x, 60)).filter(Boolean).slice(0, 3);
    const stolenLedger = normalizeStolenLedger(p.stolen_ledger);
    const tavern = normalizeTavern(p.tavern, mr);
    const theaterState = mr < 4 ? "locked" : p.theater_state === "suppressed" ? "suppressed" : "expanded";
    const flipCoin = mr >= 3 ? p.flip_coin_remaining === 0 ? 0 : 1 : 0;
    const trickFate = mr >= 5 ? p.long_rest_locks?.trick_fate === 0 ? 0 : 1 : 0;
    const prevCombat = raw?.combat_state && typeof raw.combat_state === "object" ? raw.combat_state : {};
    const tkCombat = normalizeCombatTrickster(prevCombat, mr);
    s.schema_version = "3.0";
    s.path_state[TRICKSTER] = {
      schema_version: "3.0",
      mythic_skills: mythicSkills,
      // Keep tricks_equipped mirror for compatibility with any legacy readers
      tricks_equipped: Object.keys(mythicSkills),
      custom_tricks: customTricks,
      custom_coincidences: customCoincidences,
      cantrip_spells: cantripSpells,
      stolen_ledger: stolenLedger,
      tavern,
      flip_coin_remaining: flipCoin,
      theater_state: theaterState,
      long_rest_locks: { trick_fate: trickFate },
      fracture
    };
    s.combat_state = {
      active_powers: { ...prevCombat.active_powers ?? {}, trick_fate: tkCombat.trick_fate_active },
      turn_flags: { ...prevCombat.turn_flags ?? {} },
      round_flags: { ...prevCombat.round_flags ?? {} },
      combat_flags: { ...prevCombat.combat_flags ?? {} },
      trickster: tkCombat
    };
    return s;
  }
  function rollLocalCoincidence(p, mr, rng = Math.random) {
    const recent = new Set(p?.recent_coincidence_ids ?? []);
    const all = [...TRICKSTER_COINCIDENCES_V3, ...arr3(p?.custom_coincidences)].filter((c) => c.min_mr <= mr);
    const fresh = all.filter((c) => !recent.has(c.id));
    const pool = fresh.length ? fresh : all;
    if (!pool.length) return null;
    const idx = Math.floor(rng() * pool.length);
    return pool[idx];
  }
  function stepTrickster(input, e) {
    const s = normalizeTrickster(structuredClone(input), input);
    const m = s.mythic;
    const p = s.path_state[TRICKSTER];
    const cb = s.combat_state.trickster;
    check4(m.enabled && m.path_id === TRICKSTER && !m.legend_renounced, "诡计大师未处于有效状态");
    const mr = m.mr;
    const lim = tricksterLimits(p, mr, e.level);
    const effect = {};
    switch (e.type) {
      case "short_rest": {
        cb.trick_fate_active = false;
        cb.trick_fate_target = "";
        cb.jester_privilege_remaining = 0;
        s.combat_state.active_powers.trick_fate = false;
        const before = m.mp_current;
        if (mr >= 2 && lim.short_rest_recover > 0) {
          m.mp_current = Math.min(lim.mp_max, before + lim.short_rest_recover);
        }
        effect.mp_restored = m.mp_current - before;
        if (mr >= 3) p.flip_coin_remaining = 1;
        break;
      }
      case "long_rest": {
        const before = m.mp_current;
        m.mp_current = lim.mp_max;
        effect.mp_restored = m.mp_current - before;
        if (mr >= 3) p.flip_coin_remaining = 1;
        if (mr >= 5) p.long_rest_locks.trick_fate = 1;
        cb.trick_fate_active = false;
        cb.trick_fate_target = "";
        cb.jester_privilege_remaining = 0;
        s.combat_state.active_powers.trick_fate = false;
        p.stolen_ledger.spell_slots = p.stolen_ledger.spell_slots.filter((x) => x.expires === "permanent");
        p.stolen_ledger.abilities = p.stolen_ledger.abilities.filter((x) => x.expires === "permanent");
        p.stolen_ledger.resistances = p.stolen_ledger.resistances.filter((x) => x.expires === "permanent");
        p.stolen_ledger.legendary_resistances = p.stolen_ledger.legendary_resistances.filter((x) => x.expires === "permanent" && x.remaining > 0);
        p.tavern.refresh_ready = true;
        break;
      }
      case "end_combat": {
        cb.trick_fate_active = false;
        cb.trick_fate_target = "";
        cb.jester_privilege_remaining = 0;
        s.combat_state.active_powers.trick_fate = false;
        p.stolen_ledger.spell_slots = p.stolen_ledger.spell_slots.filter((x) => x.expires !== "combat_end");
        p.stolen_ledger.abilities = p.stolen_ledger.abilities.filter((x) => x.expires !== "combat_end");
        p.stolen_ledger.resistances = p.stolen_ledger.resistances.filter((x) => x.expires !== "combat_end");
        p.stolen_ledger.legendary_resistances = p.stolen_ledger.legendary_resistances.filter((x) => x.expires !== "combat_end" && x.remaining > 0);
        break;
      }
      case "start_combat":
      case "start_round":
      case "start_turn":
        break;
      case "set_skill": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ");
        const sid = str4(e.skill_id, 40);
        check4(Object.hasOwn(TRICKSTER_SKILL_MAP, sid), "未知神话技能");
        const tier = clamp4(e.tier, 0, lim.tier_cap, 0);
        if (tier === 0) {
          delete p.mythic_skills[sid];
        } else {
          const exists = Object.hasOwn(p.mythic_skills, sid);
          check4(exists || Object.keys(p.mythic_skills).length < lim.slots, `当前阶位最多掌握 ${lim.slots} 项神话技能`);
          p.mythic_skills[sid] = tier;
        }
        p.tricks_equipped = Object.keys(p.mythic_skills);
        effect.mythic_skills = { ...p.mythic_skills };
        break;
      }
      case "set_tricks": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ");
        const next = {};
        for (const rawId of arr3(e.ids)) {
          const mapped = TRICKSTER_TRICKS[rawId]?.mapTo ?? (Object.hasOwn(TRICKSTER_SKILL_MAP, rawId) ? rawId : null);
          check4(mapped, "包含未知神话技能");
          next[mapped] = Math.min(lim.tier_cap, Math.max(1, p.mythic_skills[mapped] ?? 1));
        }
        check4(Object.keys(next).length <= lim.slots, `当前最多掌握 ${lim.slots} 项神话技能`);
        p.mythic_skills = next;
        p.tricks_equipped = Object.keys(next);
        effect.mythic_skills = { ...next };
        break;
      }
      case "save_custom_trick": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ");
        const name = str4(e.trick?.name, 80);
        check4(name, "原创奇谋名称不能为空");
        const tid = str4(e.trick?.trick_id, 64) || "ctk_" + Date.now().toString(36);
        const nextTrick = {
          trick_id: tid,
          name,
          skills: arr3(e.trick?.skills).filter((k) => Object.hasOwn(TRICKSTER_SKILL_MAP, k)).slice(0, 3),
          action: str4(e.trick?.action, 40) || "主动作",
          cost: str4(e.trick?.cost, 40) || "1 MP",
          dc_note: str4(e.trick?.dc_note, 80),
          settlement_mode: ["local", "hybrid", "manual"].includes(e.trick?.settlement_mode) ? e.trick.settlement_mode : "manual",
          library_ref: str4(e.trick?.library_ref, 100),
          desc: str4(e.trick?.desc, 500),
          repeatable: e.trick?.repeatable !== false
        };
        const idx = p.custom_tricks.findIndex((x) => x.trick_id === tid);
        if (idx >= 0) p.custom_tricks[idx] = nextTrick;
        else p.custom_tricks.push(nextTrick);
        effect.saved_trick_id = tid;
        break;
      }
      case "remove_custom_trick": {
        const tid = str4(e.trick_id, 64);
        p.custom_tricks = p.custom_tricks.filter((x) => x.trick_id !== tid);
        effect.removed_trick_id = tid;
        break;
      }
      case "set_cantrips": {
        check4((p.mythic_skills.arcana ?? 0) >= 1, "需先掌握神话奥秘（寻常戏法）");
        const list = [...new Set(arr3(e.spells).map((x) => str4(x, 60)).filter(Boolean))].slice(0, lim.cantrip_limit);
        p.cantrip_spells = list;
        effect.cantrip_spells = list;
        break;
      }
      case "record_coincidence": {
        check4(lim.coincidence_allowed, "当前无法触发荒诞巧合");
        const picked = e.coincidence_id ? [...TRICKSTER_COINCIDENCES_V3, ...p.custom_coincidences].find((c) => c.id === e.coincidence_id) : rollLocalCoincidence({ recent_coincidence_ids: cb.recent_coincidence_ids, custom_coincidences: p.custom_coincidences }, mr);
        check4(picked, "未找到对应荒诞巧合");
        cb.coincidences_triggered += 1;
        cb.recent_coincidence_ids = [...cb.recent_coincidence_ids.filter((id2) => id2 !== picked.id), picked.id].slice(-8);
        effect.coincidence = picked;
        break;
      }
      case "set_theater": {
        check4(mr >= 4, "需先晋升至 MR Ⅳ 解锁混沌剧场");
        check4(e.state === "expanded" || e.state === "suppressed", "剧场状态无效");
        p.theater_state = e.state;
        effect.theater_state = e.state;
        break;
      }
      case "set_tavern_mode": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ");
        check4(VISITOR_MODE_KEYS.includes(e.mode), "来客模式无效");
        p.tavern.visitor_mode = e.mode;
        effect.visitor_mode = e.mode;
        break;
      }
      case "add_tavern_rule": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ");
        const text = str4(e.text, 200);
        check4(text, "酒馆规则内容不能为空");
        const rid = "rule_" + Date.now().toString(36);
        p.tavern.custom_rules.push({ id: rid, text, active: true });
        effect.rule_id = rid;
        break;
      }
      case "remove_tavern_rule": {
        const rid = str4(e.rule_id, 50);
        p.tavern.custom_rules = p.tavern.custom_rules.filter((r) => r.id !== rid);
        effect.removed_rule_id = rid;
        break;
      }
      case "toggle_regular": {
        const vid = str4(e.visitor_id, 60);
        const exists = p.tavern.regulars.some((r) => r.visitor_id === vid);
        if (exists) {
          p.tavern.regulars = p.tavern.regulars.filter((r) => r.visitor_id !== vid);
        } else {
          const found = p.tavern.current_visitors.find((v) => v.visitor_id === vid);
          check4(found, "未在当前来客中找到该角色");
          p.tavern.regulars.push(structuredClone(found));
        }
        effect.regulars_count = p.tavern.regulars.length;
        break;
      }
      case "refresh_tavern_local": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ");
        const eligible = PRESET_TAVERN_VISITORS.filter((v) => p.tavern.visitor_mode !== "faerun_only" || v.mode_tag === "faerun_only");
        const nextVis = eligible.length ? eligible : [PRESET_TAVERN_VISITORS[0]];
        p.tavern.current_visitors = nextVis.map((v) => ({ ...v, relation: "普通客人", notes: "" }));
        p.tavern.refresh_ready = false;
        effect.visitors = p.tavern.current_visitors.length;
        break;
      }
      case "partner_upsert": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ 开启酒馆");
        const inst = upsertPartnerInTavern(p.tavern, e.partner ?? {});
        effect.partner_id = inst.instance_id;
        effect.status = inst.status;
        break;
      }
      case "partner_patch_fields": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ");
        const updated = patchPartnerFields(p.tavern, str4(e.instance_id, 64), e.patch ?? {});
        effect.partner_id = updated.instance_id;
        break;
      }
      case "partner_set_status": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ");
        const updated = setPartnerStatus(p.tavern, str4(e.instance_id, 64), str4(e.status, 32), str4(e.note, 220));
        effect.partner_id = updated.instance_id;
        effect.status = updated.status;
        break;
      }
      case "partner_confirm_story_join": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ");
        const updated = setPartnerStatus(p.tavern, str4(e.instance_id, 64), "active_in_tavern", str4(e.note, 220) || "在酒馆初遇并正式达成合作");
        effect.partner_id = updated.instance_id;
        effect.status = updated.status;
        break;
      }
      case "partner_set_roles": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ");
        const updated = patchPartnerFields(p.tavern, str4(e.instance_id, 64), {
          partnership: {
            roles: arr3(e.roles),
            custom_roles: arr3(e.custom_roles),
            mentor: e.mentor === true || arr3(e.roles).includes("mythic_mentor"),
            ...Array.isArray(e.mentor_domains) ? { mentor_domains: e.mentor_domains } : {}
          }
        });
        effect.partner_id = updated.instance_id;
        effect.mentor = updated.partnership.mentor;
        break;
      }
      case "partner_record_memory": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ");
        const pid = str4(e.instance_id, 64);
        const target = p.tavern.partners.find((x) => x.instance_id === pid);
        check4(target, "未找到指定合伙人");
        if (str4(e.experience, 220)) target.memory.key_experiences = [...target.memory.key_experiences, str4(e.experience, 220)].slice(-30);
        if (str4(e.promise, 180)) target.memory.promises = [...target.memory.promises, str4(e.promise, 180)].slice(-16);
        if (str4(e.trade, 180)) target.memory.completed_trades = [...target.memory.completed_trades, str4(e.trade, 180)].slice(-30);
        if (str4(e.relation_summary, 240)) target.memory.relation_summary = str4(e.relation_summary, 240);
        if (str4(e.chat_digest, 360)) target.memory.chat_digest = str4(e.chat_digest, 360);
        effect.partner_id = pid;
        break;
      }
      case "partner_grant_teaching": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ");
        const entry = grantPartnerTeaching(p.tavern, str4(e.instance_id, 64), e.teaching ?? {});
        effect.teaching_id = entry.teaching_id;
        effect.acquisition = entry.acquisition;
        break;
      }
      case "partner_set_scene": {
        check4(mr >= 1, "需先觉醒至 MR Ⅰ");
        const validIds = new Set(p.tavern.partners.map((x) => x.instance_id));
        p.tavern.scene_context = {
          in_tavern: e.in_tavern === true,
          active_partner_ids: arr3(e.active_partner_ids).map((x) => str4(x, 64)).filter((id2) => validIds.has(id2)).slice(0, 8)
        };
        effect.scene_context = p.tavern.scene_context;
        break;
      }
      case "fracture": {
        check4(mr >= 1 && e.confirmed === true, "须确认裂痕变更");
        if (e.action === "atone") {
          p.fracture = "none";
        } else if (e.action === "violate") {
          p.fracture = p.fracture === "none" ? "dull" : "stagnant";
          if (p.fracture === "stagnant") m.ascension_ready = false;
        } else if (FRACTURES.includes(e.fracture)) {
          p.fracture = e.fracture;
          if (p.fracture === "stagnant") m.ascension_ready = false;
        } else {
          throw new RangeError("未知裂痕操作");
        }
        effect.fracture = p.fracture;
        break;
      }
      default:
        throw new RangeError("未知诡计大师事件");
    }
    return { state: s, effect };
  }

  // src/core/dragon-v3.mjs
  var FORMS = ["original", "half", "dragon", "shifted"];
  var MYTHIC_PREFS = ["ask", "prefer_mythic", "prefer_other"];
  var FRACTURE_STATES = ["none", "shaken", "severe"];
  var object = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  var str5 = (x, max = 120) => typeof x === "string" ? x.trim().slice(0, max) : "";
  var esc2 = (x, max = 240) => str5(x, max).replace(new RegExp("<%|%>", "g"), " ").replace(/[<>]/g, " ").replace(/\{\{|\}\}/g, " ");
  var clamp5 = (n, min, max, fb = min) => Number.isInteger(n) ? Math.max(min, Math.min(max, n)) : fb;
  var pbFor4 = (level, mr) => Number.isSafeInteger(level) && level >= 1 ? level >= 17 ? 6 : level >= 13 ? 5 : level >= 9 ? 4 : level >= 5 ? 3 : 2 : mr ? mr + 1 : 2;
  var ok = (state, effect = {}) => ({ ok: true, state, effect });
  var check5 = (v, msg) => {
    if (!v) throw new RangeError(msg);
  };
  var uniqAllowed = (xs, allow, max) => [...new Set((Array.isArray(xs) ? xs : []).filter((x) => typeof x === "string" && allow.includes(x)))].slice(0, max);
  var FORBIDDEN_AI_TEXT = new RegExp([["<scr", "ipt"].join(""), ["java\\s*", "script:"].join(""), ["JSON", "Patch"].join("")].join("|"), "i");
  function upgradeDieFace(sides, mr) {
    if (!Number.isInteger(sides) || sides >= 10) return sides;
    if (mr >= 4 && sides === 8) return 10;
    if (mr >= 2 && sides === 6) return 8;
    if (mr >= 2 && sides === 4) return 6;
    return sides;
  }
  function dragonLimits(p, mr, level) {
    const r = clamp5(mr, 0, 5, 0);
    const pb = pbFor4(level, r);
    const hoardStage = DRAGON_HOARD_STAGES[p?.lair?.stage] ? p.lair.stage : "dormant";
    const stageDef = DRAGON_HOARD_STAGES[hoardStage];
    const form = FORMS.includes(p?.form) ? p.form : "original";
    const breathDieSides = upgradeDieFace(8, r);
    const isDragonForm = form === "dragon";
    const canFly = r >= 2;
    const flySpeed = canFly ? DRAGON_FLY_SPEED[r] ?? 0 : 0;
    const fracturedSevere = p?.fracture?.state === "severe";
    return {
      pb,
      mp_max: r > 0 ? r + 2 : 0,
      recovery: hoardStage !== "dormant" ? "长休回满，短休回半" : "长休回满",
      phase: DRAGON_PHASES[r] ?? "未觉醒",
      next_level: DRAGON_LEVELS[r] ?? null,
      ascension_blocked: fracturedSevere,
      hoard_cap_stage: DRAGON_HOARD_MAX_STAGE[r] ?? "dormant",
      hoard_stage: hoardStage,
      hoard_attuned_cap: stageDef.attuned_cap,
      hoard_trait_cap: stageDef.trait_cap,
      dc_bonus: stageDef.dc_bonus,
      breath_dice: `${pb + 1}d${breathDieSides}`,
      breath_range: DRAGON_BREATH_RANGE[r] ?? 30,
      line_range: DRAGON_LINE_RANGE[r] ?? 60,
      fright_range: DRAGON_FRIGHT_RANGE[r] ?? 0,
      blindsight: DRAGON_BLINDSIGHT[r] ?? 0,
      fly_speed: flySpeed,
      ground_speed_bonus: isDragonForm && r >= 3 ? 10 : 0,
      reach_bonus: isDragonForm && r >= 3 ? DRAGON_REACH_BONUS[r] ?? 0 : 0,
      shift_thp: r >= 3 ? 8 * pb : 0,
      legendary_resistance_max: DRAGON_LR_MAX[r] ?? 0,
      legendary_actions_max: DRAGON_LA_MAX[r] ?? 0,
      projection_radius: stageDef.projection_radius,
      creature_type: r >= 5 ? "龙类（常驻）" : r >= 3 && isDragonForm ? "龙类（真龙形态）" : "原生物类型"
    };
  }
  function normalizeTreasure(item) {
    if (!object(item)) return null;
    const id2 = esc2(item.id || "", 64);
    const name = esc2(item.name || "", 80);
    if (!id2 || !name) return null;
    const stageIdx = clamp5(item.growth_stage, 0, 3, 0);
    return {
      id: id2,
      instance_id: esc2(item.instance_id || id2, 80),
      name,
      source: esc2(item.source || "", 120),
      basis: esc2(item.basis || "", 200),
      ownership: ["owned", "portable", "display", "borrowed"].includes(item.ownership) ? item.ownership : "owned",
      market_gp: Number.isFinite(item.market_gp) && item.market_gp >= 0 ? Math.floor(item.market_gp) : null,
      price_source: item.price_source ? esc2(item.price_source, 80) : null,
      story_tags: Array.isArray(item.story_tags) ? [...new Set(item.story_tags.filter((t) => ["personal", "changed_fate", "major_event"].includes(t)))] : [],
      growing: item.growing === true,
      growth_stage: stageIdx,
      stage_notes: Array.isArray(item.stage_notes) ? item.stage_notes.map((x) => esc2(String(x), 180)).slice(0, 4) : [],
      effect_summary: esc2(item.effect_summary || "", 200),
      is_quest_item: item.is_quest_item === true,
      location: ["vault", "portable", "display"].includes(item.location) ? item.location : item.ownership === "portable" ? "portable" : "vault"
    };
  }
  function computeHoardValuation(treasures) {
    const seen = /* @__PURE__ */ new Set();
    let totalGp = 0;
    let personalCount = 0;
    let changedFateCount = 0;
    let majorEventCount = 0;
    let distinctSources = /* @__PURE__ */ new Set();
    for (const t of treasures) {
      if (t.ownership === "borrowed") continue;
      if (seen.has(t.instance_id)) continue;
      seen.add(t.instance_id);
      if (Number.isFinite(t.market_gp) && t.market_gp > 0) totalGp += t.market_gp;
      if (t.source) distinctSources.add(t.source);
      if (t.story_tags.includes("personal")) personalCount += 1;
      if (t.story_tags.includes("changed_fate")) changedFateCount += 1;
      if (t.story_tags.includes("major_event")) majorEventCount += 1;
    }
    return {
      totalGp,
      distinctOwned: seen.size,
      distinctSources: distinctSources.size,
      canUnlock: {
        dormant: true,
        stirring: totalGp >= 500 || personalCount >= 1,
        awakened: totalGp >= 5e3 || distinctSources.size >= 2 && changedFateCount >= 1,
        ascendant: totalGp >= 2e4 || majorEventCount >= 1 && personalCount >= 1 && seen.size >= 2
      }
    };
  }
  function normalizeDragon(s, raw = s) {
    const m = s.mythic;
    const r = raw?.mythic ?? {};
    const mr = clamp5(r.mr, 0, 5, 0);
    const p = object(raw?.path_state?.[DRAGON]) ? raw.path_state[DRAGON] : {};
    const prevCb = object(raw?.combat_state) ? raw.combat_state : {};
    const dCb = object(prevCb.dragon) ? prevCb.dragon : {};
    const route = DRAGON_ROUTE_IDS.includes(p.route) ? p.route : null;
    const rawForm = FORMS.includes(p.form) ? p.form : "original";
    const form = rawForm === "dragon" && mr < 3 || rawForm === "shifted" && mr < 5 ? "original" : rawForm;
    const rawLair = object(p.lair) ? p.lair : {};
    const maxHoardIdx = DRAGON_HOARD_ORDER.indexOf(DRAGON_HOARD_MAX_STAGE[mr] ?? "dormant");
    const rawStageIdx = DRAGON_HOARD_ORDER.indexOf(rawLair.stage);
    const stage = rawStageIdx >= 0 ? DRAGON_HOARD_ORDER[Math.min(rawStageIdx, maxHoardIdx)] : "dormant";
    const stageDef = DRAGON_HOARD_STAGES[stage];
    const seenInst = /* @__PURE__ */ new Set();
    const treasures = [];
    for (const rawItem of Array.isArray(rawLair.treasures) ? rawLair.treasures : []) {
      const t = normalizeTreasure(rawItem);
      if (!t || seenInst.has(t.instance_id)) continue;
      seenInst.add(t.instance_id);
      treasures.push(t);
    }
    const attuned = Array.isArray(rawLair.attuned) ? rawLair.attuned.filter((x) => object(x) && esc2(x.id, 64) && esc2(x.name, 80)).map((x) => ({
      id: esc2(x.id, 64),
      name: esc2(x.name, 80),
      slot: ["weapon", "armor", "focus", "trinket"].includes(x.slot) ? x.slot : "weapon"
    })).slice(0, stageDef.attuned_cap) : [];
    const traits = uniqAllowed(rawLair.traits, DRAGON_TRAIT_IDS, stageDef.trait_cap);
    const residents = Array.isArray(rawLair.residents) ? rawLair.residents.filter((x) => object(x) && esc2(x.id, 64) && esc2(x.name, 60)).map((x) => ({
      id: esc2(x.id, 64),
      name: esc2(x.name, 60),
      duty: esc2(x.duty || "", 120),
      location: esc2(x.location || "", 80),
      leave_when: esc2(x.leave_when || "", 120),
      recent_task: esc2(x.recent_task || "", 160)
    })).slice(0, 60) : [];
    const regionalEffects = Array.isArray(rawLair.regional_effects) ? rawLair.regional_effects.filter((x) => object(x) && esc2(x.name, 80)).map((x) => ({
      id: esc2(x.id || "", 64),
      site_id: esc2(x.site_id || "", 64),
      name: esc2(x.name, 80),
      summary: esc2(x.summary || "", 240),
      end_condition: esc2(x.end_condition || "", 120)
    })).slice(0, 30) : [];
    const rawRes = object(p.resources) ? p.resources : {};
    const lrMax = DRAGON_LR_MAX[mr] ?? 0;
    const resources = {
      resistance_left: clamp5(rawRes.resistance_left, 0, lrMax, lrMax),
      ultimate_breath_left: mr >= 5 ? clamp5(rawRes.ultimate_breath_left, 0, 1, 1) : 0,
      mythic_phase_left: mr >= 5 ? clamp5(rawRes.mythic_phase_left, 0, 1, 1) : 0,
      mythic_phase_pref: MYTHIC_PREFS.includes(rawRes.mythic_phase_pref) ? rawRes.mythic_phase_pref : "ask",
      shift_thp_available: rawRes.shift_thp_available === false ? false : true,
      last_rest_id: esc2(rawRes.last_rest_id || "", 120),
      rest_receipts: Array.isArray(rawRes.rest_receipts)?[...new Set(rawRes.rest_receipts.map(v=>esc2(v,120)).filter(Boolean))].slice(-120):[],
      last_shift_grant:esc2(rawRes.last_shift_grant||"",120)
    };
    const rawRD = object(p.route_data) ? p.route_data : {};
    const routeData = {};
    if (route === "platinum") {
      routeData.gifts = Array.isArray(rawRD.gifts) ? rawRD.gifts.filter((x) => object(x) && esc2(x.recipient_id, 64) && esc2(x.name, 80)).map((x) => ({
        id: esc2(x.id || "", 64),
        recipient_id: esc2(x.recipient_id, 64),
        recipient_name: esc2(x.recipient_name || "", 60),
        name: esc2(x.name, 80),
        effect: esc2(x.effect || "", 240),
        independent: x.independent !== false,
        consent_ref: esc2(x.consent_ref || "", 80)
      })).slice(0, 50) : [];
    } else if (route === "chromatic") {
      routeData.pacts = Array.isArray(rawRD.pacts) ? rawRD.pacts.filter((x) => object(x) && esc2(x.party_id, 64) && esc2(x.terms, 240)).map((x) => ({
        id: esc2(x.id || "", 64),
        party_id: esc2(x.party_id, 64),
        party_name: esc2(x.party_name || "", 60),
        kind: ["voluntary", "fear", "interest", "control"].includes(x.kind) ? x.kind : "interest",
        terms: esc2(x.terms, 240),
        player_offer: esc2(x.player_offer || "", 200),
        due_event: esc2(x.due_event || "", 120),
        breach: esc2(x.breach || "", 120),
        delivered: x.delivered === true,
        status: ["proposed", "active", "fulfilled", "breached", "forgiven"].includes(x.status) ? x.status : "proposed"
      })).slice(0, 50) : [];
    } else if (route === "ruby") {
      routeData.echoes = Array.isArray(rawRD.echoes) ? rawRD.echoes.filter((x) => object(x) && esc2(x.echo_id, 64) && esc2(x.name, 60)).map((x) => ({
        echo_id: esc2(x.echo_id, 64),
        name: esc2(x.name, 60),
        world: esc2(x.world || "", 80),
        divergence: esc2(x.divergence || "", 200),
        request: esc2(x.request || "", 200),
        offer: esc2(x.offer || "", 200),
        relationship: esc2(x.relationship || "contact", 40),
        exchanged: Array.isArray(x.exchanged) ? x.exchanged.map((v) => esc2(String(v), 120)).slice(0, 20) : []
      })).slice(0, 40) : [];
    }
    const rawMentor = object(p.mentor) ? p.mentor : {};
    const mentor = {
      offered: clamp5(rawMentor.offered,0,5,0),
      active_mr:clamp5(rawMentor.active_mr,0,mr,0),
      seen: clamp5(rawMentor.seen, 0, 5, 0),
      paused: rawMentor.paused === true,
      identified: rawMentor.identified === true,
      notes: Array.isArray(rawMentor.notes) ? rawMentor.notes.map((x) => esc2(String(x), 180)).filter(Boolean).slice(-10) : []
    };
    const rawFrac = object(p.fracture) ? p.fracture : {};
    const fracRecords = Array.isArray(rawFrac.records) ? rawFrac.records.filter((x) => object(x) && esc2(x.fact_ref, 80) && esc2(x.reason, 200)).map((x) => ({
      fact_ref: esc2(x.fact_ref, 80),
      reason: esc2(x.reason, 200),
      remediated: x.remediated === true
    })).slice(0, 20) : [];
    const activeFracCount = fracRecords.filter((x) => !x.remediated).length;
    const fracState = activeFracCount >= 2 ? "severe" : activeFracCount === 1 ? "shaken" : FRACTURE_STATES.includes(rawFrac.state) && !fracRecords.length ? rawFrac.state : "none";
    const resistChoices = route === "chromatic" ? mr >= 4 ? [...CHROMATIC_ELEMENT_IDS] : uniqAllowed(p.resist_choices, CHROMATIC_ELEMENT_IDS, 2) : [];
    const laMax = DRAGON_LA_MAX[mr] ?? 0;
    const dragonCombat = {
      legendary_points: clamp5(dCb.legendary_points, 0, laMax, laMax),
      last_window: esc2(dCb.last_window || "", 80),
      last_refresh_turn: esc2(dCb.last_refresh_turn || "", 80),
      lair_action_round: Number.isInteger(dCb.lair_action_round) ? dCb.lair_action_round : -1,
      lair_action_used: dCb.lair_action_used === true,
      shockwave_used: clamp5(dCb.shockwave_used, 0, 2, 0),
      target_elements: object(dCb.target_elements) ? Object.fromEntries(Object.entries(dCb.target_elements).filter(([, v]) => CHROMATIC_ELEMENT_IDS.includes(v)).slice(0, 40)) : {},
      target_save_debuff: object(dCb.target_save_debuff) ? Object.fromEntries(Object.entries(dCb.target_save_debuff).filter(([, v]) => Number.isInteger(v) && v < 0).slice(0, 40)) : {},
      mythic_phase_rounds: clamp5(dCb.mythic_phase_rounds, 0, 10, 0),
      queued_action: esc2(dCb.queued_action || "", 200),
      recharge_die: Number.isInteger(dCb.recharge_die) && dCb.recharge_die >= 1 && dCb.recharge_die <= 6 ? dCb.recharge_die : null,
      first_hit_used: dCb.first_hit_used === true,
      victory_mp_recovered: dCb.victory_mp_recovered === true,
      event_dedup: Array.isArray(dCb.event_dedup) ? [...new Set(dCb.event_dedup.map((x) => esc2(String(x), 80)).filter(Boolean))].slice(-60) : []
    };
    s.schema_version = "3.0";
    m.path_id = DRAGON;
    m.mr = mr;
    const mpMax = mr > 0 ? mr + 2 : 0;
    m.mp_current = clamp5(r.mp_current, 0, mpMax, mpMax);
    m.ascension_ready = mr < 5 && r.ascension_ready === true && fracState !== "severe";
    const prevOther = object(s.path_state) ? Object.fromEntries(Object.entries(s.path_state).filter(([k]) => k !== DRAGON)) : {};
    s.path_state = {
      ...prevOther,
      [DRAGON]: {
        ...structuredClone(p),schema_version: "3.0",
        route,
        form,
        wings_exposed:mr>=2&&(form==="dragon"||p.wings_exposed===true||(p.wings_exposed==null&&form==="half")),
        resist_choices: resistChoices,
        appearance: {
          scales: esc2(p.appearance?.scales || "", 60),
          horns: esc2(p.appearance?.horns || "", 60),
          original_type: esc2(p.appearance?.original_type || "", 60)
        },
        lair: {
          stage,
          site_id: esc2(rawLair.site_id || "", 64),
          site_name: esc2(rawLair.site_name || "私人龙巢", 80),
          projection: rawLair.projection === true,
          treasures,
          attuned,
          traits,
          residents,
          regional_effects: regionalEffects
        },
        resources,
        route_data: routeData,
        api_records:(globalThis.BG3DragonAi??globalThis.window?.parent?.BG3DragonAi)?.normalizeRecords(p.api_records)??(Array.isArray(p.api_records)?structuredClone(p.api_records):[]),
        mentor,
        fracture: {
          state: fracState,
          records: fracRecords
        }
      }
    };
    s.combat_state = {
      active_powers: object(prevCb.active_powers) ? { ...prevCb.active_powers } : {},
      turn_flags: object(prevCb.turn_flags) ? { ...prevCb.turn_flags } : {},
      round_flags: object(prevCb.round_flags) ? { ...prevCb.round_flags } : {},
      combat_flags: object(prevCb.combat_flags) ? { ...prevCb.combat_flags } : {},
      dragon: dragonCombat
    };
    return s;
  }
  function stepDragon(raw, e = {}) {
    const s = normalizeDragon(structuredClone(raw), raw);
    const m = s.mythic;
    const p = s.path_state[DRAGON];
    const cb = s.combat_state.dragon;
    const level = e.level ?? e.evidence?.level;
    const lim = dragonLimits(p, m.mr, level);
    check5(m.enabled && m.path_id === DRAGON, "真龙化身未启用");
    const effect = {};
    switch (e.type) {
      case "select_route": {
        check5(DRAGON_ROUTE_IDS.includes(e.route), "龙族路线无效");
        check5(!p.route || p.route === e.route, "路线已在 MR Ⅰ 确认锁定，不可静默更改");
        check5(e.confirmed === true, "请先预览并明确确认路线");
        if (p.route === e.route) return ok(s,{route:p.route,unchanged:true});
        p.route = e.route;
        if (e.route === "platinum") p.route_data = { gifts: [] };
        else if (e.route === "chromatic") p.route_data = { pacts: [] };
        else if (e.route === "ruby") p.route_data = { echoes: [] };
        effect.route = e.route;
        break;
      }
      case "set_appearance":
        if (e.scales != null) p.appearance.scales = esc2(e.scales, 60);
        if (e.horns != null) p.appearance.horns = esc2(e.horns, 60);
        if (e.original_type != null) p.appearance.original_type = esc2(e.original_type, 60);
        break;
      case "set_resist_choices": {
        check5(p.route === "chromatic", "仅五色龙需自选两项抗性");
        if (m.mr >= 4) {
          p.resist_choices = [...CHROMATIC_ELEMENT_IDS];
        } else {
          const picked = uniqAllowed(e.elements, CHROMATIC_ELEMENT_IDS, 2);
          check5(picked.length <= 2, "Ⅳ阶前最多选两项五色抗性");
          p.resist_choices = picked;
        }
        effect.resist_choices = p.resist_choices;
        break;
      }
      case "toggle_wings":
        check5(m.mr>=2,"半龙阶段才可展开龙翼");check5(p.form!=="dragon"||e.active===true,"完整真龙保有双翼");p.wings_exposed=e.active===true;break;
      case "switch_form": {
        const target = e.form;
        check5(FORMS.includes(target), "形态无效");
        if (target === "half") check5(m.mr >= 2,"半龙形态需要 MR Ⅱ");
        if (target === "dragon") check5(m.mr >= 3, "青年龙（MR Ⅲ）解锁完整真龙形态");
        if (target === "shifted") check5(m.mr >= 5, "古龙（MR Ⅴ）解锁自由化形");
        p.form=target;if(target==="dragon"||target==="half")p.wings_exposed=true;
        effect.form = target;
        effect.mp_cost = 0;
        if (target === "dragon" && p.resources.shift_thp_available) {
          p.resources.shift_thp_available = false;
          effect.temp_hp_granted = lim.shift_thp;
        } else {
          effect.temp_hp_granted = 0;
        }
        break;
      }
      case "use_breath": {
        check5(m.mr >= 1 && p.route, "须先觉醒并确认路线");
        const kind = ["base", "bonus", "paralyze", "ultimate"].includes(e.kind) ? e.kind : "base";
        const cost = kind === "ultimate" ? 3 : kind === "bonus" || kind === "paralyze" ? 2 : 1;
        if (kind === "paralyze") check5(p.route === "platinum" && m.mr >= 3, "麻痹吐息限白金龙 MR Ⅲ+");
        if (kind === "ultimate") {
          check5(m.mr >= 5, "终极吐息需古龙（MR Ⅴ）");
          check5(p.resources.ultimate_breath_left > 0, "终极吐息本长休已用");
        }
        check5(m.mp_current >= cost, `神话之力不足（需 ${cost} MP）`);
        m.mp_current -= cost;
        if (kind === "ultimate") p.resources.ultimate_breath_left = 0;
        effect.kind = kind;
        effect.mp_cost = cost;
        effect.counterspellable = false;
        break;
      }
      case "chromatic_element_hit": {
        check5(p.route === "chromatic", "仅五色龙拥有元素交替");
        check5(CHROMATIC_ELEMENT_IDS.includes(e.element), "元素无效");
        const tid = esc2(e.target_id || "", 64);
        check5(tid, "缺少目标 ID");
        if (e.is_bonus_damage === true || e.fully_immune_first_hit === true) {
          effect.triggered = false;
          break;
        }
        const prev = cb.target_elements[tid];
        if (prev && prev !== e.element) {
          cb.target_elements[tid] = e.element;
          effect.triggered = true;
          effect.bonus_dice = `${lim.pb}d${upgradeDieFace(6, m.mr)}`;
          effect.bypass_type = e.element;
          if (m.mr >= 2 && !cb.victory_mp_recovered) {
            cb.victory_mp_recovered = true;
            const before = m.mp_current;
            m.mp_current = Math.min(lim.mp_max, before + 1);
            effect.mp_recovered = m.mp_current - before;
          }
        } else {
          cb.target_elements[tid] = e.element;
          effect.triggered = false;
        }
        break;
      }
      case "apply_frightful_presence": {
        check5(m.mr >= 3, "龙威需青年龙（MR Ⅲ）");
        if (e.spend_mp !== false) {
          check5(m.mp_current >= 1, "神话之力不足（需 1 MP）");
          m.mp_current -= 1;
        }
        const immune = e.target_immune_fear === true;
        const saveFailed = e.save_failed === true;
        if (!saveFailed) {
          effect.outcome = "resisted";
        } else if (immune && p.route === "chromatic") {
          effect.outcome = "majesty_suppressed";
          effect.penalty = { attack: -2, save: -2 };
        } else if (immune) {
          effect.outcome = "immune";
        } else {
          effect.outcome = "frightened";
        }
        break;
      }
      case "enemy_spent_lr": {
        const tid = esc2(e.target_id || "target", 64);
        if (e.direct_strip === true) {
          effect.restored = 0;
          effect.save_debuff = 0;
        } else {
          const before = m.mp_current;
          m.mp_current = Math.min(lim.mp_max, before + 1);
          cb.target_save_debuff[tid] = -2;
          effect.restored = m.mp_current - before;
          effect.save_debuff = -2;
        }
        break;
      }
      case "spend_legendary_resistance":
        check5(p.resources.resistance_left > 0, "传奇抗性已耗尽");
        check5(p.fracture.state!=="severe","严重裂痕暂停传奇抗性使用，次数保留");
        p.resources.resistance_left -= 1;
        effect.resistance_left = p.resources.resistance_left;
        break;
      case "spend_legendary_action": {
        check5(m.mr >= 4, "传奇行动需成年龙（MR Ⅳ）");
        const winId = esc2(e.window_id || "", 80);
        const cost = Number.isInteger(e.cost) ? e.cost : 0;
        check5(winId, "缺少结束时机窗口号 window_id");
        if (e.is_extra_action === true || e.is_reaction === true) {
          effect.executed = false;
          effect.reason = "no_window_for_extra_or_reaction";
          break;
        }
        if (cb.last_window === winId) {
          effect.executed = false;
          effect.reason = "duplicate_window";
          break;
        }
        check5(cost >= 1 && cost <= 3, "传奇行动花费需为 1–3");
        if (cost === 3) check5(m.mr >= 5, "3 点吐息传奇行动需古龙（MR Ⅴ）");
        check5(cb.legendary_points >= cost, "传奇行动点不足");
        cb.legendary_points -= cost;
        cb.last_window = winId;
        effect.executed = true;
        effect.legendary_points = cb.legendary_points;
        break;
      }
      case "refresh_legendary_turn": {
        const turnId = esc2(e.turn_id || "", 80);
        if (e.is_extra_action === true || e.is_reroll === true || !turnId || cb.last_refresh_turn === turnId) {
          effect.refreshed = false;
          break;
        }
        cb.legendary_points = lim.legendary_actions_max;
        cb.first_hit_used = false;
        cb.last_refresh_turn = turnId;
        effect.refreshed = true;
        effect.legendary_points = cb.legendary_points;
        break;
      }
      case "toggle_projection":
        check5(p.lair.stage === "awakened" || p.lair.stage === "ascendant", "宝库觉醒后方可展开巢穴投影");
        p.lair.projection = e.active === true;
        effect.projection = p.lair.projection;
        break;
      case "use_lair_action": {
        check5(m.mr >= 4, "巢穴动作需成年龙（MR Ⅳ）");
        check5(p.lair.projection || e.in_real_lair === true, "仅在实体巢穴或已展开投影内可用");
        const round = Number.isInteger(e.round) ? e.round : 0;
        if (cb.lair_action_round === round && cb.lair_action_used) {
          effect.executed = false;
          effect.reason = "already_used_this_round";
          break;
        }
        cb.lair_action_round = round;
        cb.lair_action_used = true;
        effect.executed = true;
        break;
      }
      case "trigger_mythic_phase": {
        check5(m.mr >= 5, "神话阶段需古龙（MR Ⅴ）");
        const evId = esc2(e.event_id || "",80);
        if (evId && cb.event_dedup.includes("mythic:" + evId)) {
          effect.activated = false;
          effect.reason = "duplicate_lethal_event";
          break;
        }
        check5(p.resources.mythic_phase_left > 0, "神话阶段本长休已用");
        p.resources.mythic_phase_left = 0;
        cb.mythic_phase_rounds = 10;
        if (evId) cb.event_dedup.push("mythic:" + evId);
        if (p.route === "platinum") {
          p.resources.resistance_left = DRAGON_LR_MAX[m.mr];
          effect.extra = "重置传奇抗性，立即免费释放白金光辉治疗与复活部分";
        } else if (p.route === "chromatic") {
          p.resources.ultimate_breath_left = 1;
          effect.extra = "重置五首吐息，立即免费喷吐一次基础吐息，一分钟内常规吐息双方向";
        } else if (p.route === "ruby") {
          effect.extra = "传送 60 尺并获额外主动作，一分钟内每回合可自 60 尺回响点施法/吐息";
        }
        effect.activated = true;
        effect.full_heal = true;
        break;
      }
      case "set_mythic_pref":
        check5(MYTHIC_PREFS.includes(e.pref), "偏好无效");
        p.resources.mythic_phase_pref = e.pref;
        break;
      case "add_treasure": {
        const t = normalizeTreasure(e.item);
        check5(t, "藏品数据无效");
        const idx = p.lair.treasures.findIndex((x) => x.instance_id === t.instance_id);
        if (idx >= 0) p.lair.treasures[idx] = { ...p.lair.treasures[idx], ...t };
        else p.lair.treasures.push(t);
        effect.treasure_id = t.instance_id;
        break;
      }
      case "remove_treasure":
        p.lair.treasures = p.lair.treasures.filter((x) => x.instance_id !== esc2(e.instance_id || "", 80));
        break;
      case "toggle_portable_treasure": {
        const id2 = esc2(e.instance_id || "", 80);
        const t = p.lair.treasures.find((x) => x.instance_id === id2);
        check5(t, "未找到对应藏品");
        t.location = t.location === "portable" ? "vault" : "portable";
        effect.location = t.location;
        break;
      }
      case "advance_hoard_stage": {
        const target = e.stage;
        check5(DRAGON_HOARD_ORDER.includes(target), "宝库阶段无效");
        check5(p.fracture.state !== "severe", "严重裂痕期间暂停宝库晋升");
        const capIdx = DRAGON_HOARD_ORDER.indexOf(lim.hoard_cap_stage);
        const tIdx = DRAGON_HOARD_ORDER.indexOf(target);
        check5(tIdx <= capIdx, `当前阶位宝库上限为「${DRAGON_HOARD_STAGES[lim.hoard_cap_stage].name}」`);
        const val = computeHoardValuation(p.lair.treasures);
        check5(val.canUnlock[target], "尚未满足该阶段的财富或收藏故事条件");
        p.lair.stage = target;
        effect.stage = target;
        break;
      }
      case "set_traits": {
        const picked = uniqAllowed(e.traits, DRAGON_TRAIT_IDS, lim.hoard_trait_cap);
        check5(Array.isArray(e.traits) && picked.length <= lim.hoard_trait_cap, `当前宝库最多装备 ${lim.hoard_trait_cap} 项特质`);
        p.lair.traits = picked;
        effect.traits = picked;
        break;
      }
      case "set_attuned": {
        check5(Array.isArray(e.items) && e.items.length <= lim.hoard_attuned_cap, `当前宝库最多附魔 ${lim.hoard_attuned_cap} 件装备`);
        p.lair.attuned = e.items.filter((x) => object(x) && esc2(x.id, 64) && esc2(x.name, 80)).map((x) => ({
          id: esc2(x.id, 64),
          name: esc2(x.name, 80),
          slot: ["weapon", "armor", "focus", "trinket"].includes(x.slot) ? x.slot : "weapon"
        }));
        break;
      }
      case "set_lair_site":
        p.lair.site_id = esc2(e.site_id || "", 64);
        p.lair.site_name = esc2(e.site_name || "私人龙巢", 80);
        break;
      case "add_resident": {
        check5(e.consent === true && e.arrived === true, "居民须自愿且实际抵达");
        const id2 = esc2(e.id || "", 64);
        const name = esc2(e.name || "", 60);
        check5(id2 && name, "缺少居民名称");
        p.lair.residents = [...p.lair.residents.filter((x) => x.id !== id2), {
          id: id2,
          name,
          duty: esc2(e.duty || "", 120),
          location: esc2(e.location || p.lair.site_name, 80),
          leave_when: esc2(e.leave_when || "", 120),
          recent_task: esc2(e.recent_task || "", 160)
        }];
        break;
      }
      case "grant_gift": {
        check5(p.route === "platinum"&&m.mr>=2, "仅白金龙 MR Ⅱ起可授予龙之赠礼");
        check5(e.consent === true, "受赠者未同意，不得强行赠礼");
        const g = {
          id: esc2(e.id || "gf_" + Date.now().toString(36), 64),
          recipient_id: esc2(e.recipient_id || "", 64),
          recipient_name: esc2(e.recipient_name || "", 60),
          name: esc2(e.name || "", 80),
          effect: esc2(e.effect || "", 240),
          independent: e.independent !== false,
          consent_ref: esc2(e.consent_ref || "player_confirmed", 80)
        };
        check5(g.recipient_id && g.name, "赠礼缺少对象或名称");
        p.route_data.gifts = [...(p.route_data.gifts ?? []).filter((x) => !(x.recipient_id === g.recipient_id && x.id === g.id)), g];
        effect.gift = g;
        break;
      }
      case "record_pact": {
        check5(p.route === "chromatic"&&m.mr>=2, "仅五色龙 MR Ⅱ起可记录臣服与贡约");
        const pact = {
          id: esc2(e.id || "pk_" + Date.now().toString(36), 64),
          party_id: esc2(e.party_id || "", 64),
          party_name: esc2(e.party_name || "", 60),
          kind: ["voluntary", "fear", "interest", "control"].includes(e.kind) ? e.kind : "interest",
          terms: esc2(e.terms || "", 240),
          player_offer: esc2(e.player_offer || "", 200),
          due_event: esc2(e.due_event || "", 120),
          breach: esc2(e.breach || "", 120),
          delivered: e.delivered === true,
          status: ["proposed", "active", "fulfilled", "breached", "forgiven"].includes(e.status) ? e.status : "proposed"
        };
        check5(pact.party_id && pact.terms, "贡约缺少对象或条款");
        p.route_data.pacts = [...(p.route_data.pacts ?? []).filter((x) => x.id !== pact.id), pact];
        effect.pact = pact;
        break;
      }
      case "upsert_echo": {
        check5(p.route === "ruby"&&m.mr>=3, "仅红宝石龙 MR Ⅲ起可主动联络回响");
        const ec = {
          echo_id: esc2(e.echo_id || "ec_" + Date.now().toString(36), 64),
          name: esc2(e.name || "", 60),
          world: esc2(e.world || "", 80),
          divergence: esc2(e.divergence || "", 200),
          request: esc2(e.request || "", 200),
          offer: esc2(e.offer || "", 200),
          relationship: esc2(e.relationship || "contact", 40),
          exchanged: Array.isArray(e.exchanged) ? e.exchanged.map((v) => esc2(String(v), 120)).slice(0, 20) : []
        };
        check5(ec.name && ec.world, "回响缺少名称或世界");
        p.route_data.echoes = [...(p.route_data.echoes ?? []).filter((x) => x.echo_id !== ec.echo_id), ec];
        effect.echo = ec;
        break;
      }
      case "record_fracture": {
        check5(e.voluntary_direct_denial === true, "仅知情、自愿、直接否定龙性本质时登记裂痕");
        const ref = esc2(e.fact_ref || "", 80);
        const reason = esc2(e.reason || "", 200);
        check5(ref && reason, "缺少事实引用或原因");
        if (!p.fracture.records.some((x) => x.fact_ref === ref)) {
          p.fracture.records.push({ fact_ref: ref, reason, remediated: false });
        }
        const active2 = p.fracture.records.filter((x) => !x.remediated).length;
        p.fracture.state = active2 >= 2 ? "severe" : active2 === 1 ? "shaken" : "none";
        if (p.fracture.state === "severe") m.ascension_ready = false;
        effect.fracture_state = p.fracture.state;
        break;
      }
      case "remediate_fracture": {
        const ref = esc2(e.fact_ref || "", 80);
        for (const rec of p.fracture.records) if (rec.fact_ref === ref) rec.remediated = true;
        const active2 = p.fracture.records.filter((x) => !x.remediated).length;
        p.fracture.state = active2 >= 2 ? "severe" : active2 === 1 ? "shaken" : "none";
        effect.fracture_state = p.fracture.state;
        break;
      }
      case "mentor_action": {
        if (e.action === "pause"){p.mentor.paused=true;p.mentor.active_mr=0;}
        else if(e.action==="accept"){check5(m.mr>0&&p.route,"请先觉醒并选定路线");p.mentor.paused=false;p.mentor.offered=Math.max(p.mentor.offered,m.mr);p.mentor.active_mr=m.mr;}
        else if(e.action==="defer"){p.mentor.active_mr=0;}
        else if (e.action === "resume") p.mentor.paused = false;
        else if (e.action === "identify") p.mentor.identified = true;
        else if(e.action==="mark_seen"&&p.mentor.active_mr===m.mr){p.mentor.seen=Math.max(p.mentor.seen,m.mr);p.mentor.active_mr=0;}
        else if (e.action === "note" && esc2(e.text, 180)) p.mentor.notes = [...p.mentor.notes, esc2(e.text, 180)].slice(-10);
        break;
      }
      case "short_rest": {
        const receipt=esc2(e.receipt||e.rest_id||e.eventId||"",120);
        if(receipt&&p.resources.rest_receipts.includes(receipt)){effect.duplicate_rest=true;break;}
        if(receipt)p.resources.rest_receipts.push(receipt);
        if (p.lair.stage !== "dormant") {
          m.mp_current = Math.min(lim.mp_max, m.mp_current + Math.floor(lim.mp_max / 2));
        }
        p.resources.shift_thp_available = p.form!=="dragon"||m.mr<3;
        if(!p.resources.shift_thp_available){p.resources.last_shift_grant=receipt;effect.temp_hp_granted=lim.shift_thp;}
        effect.mp_current = m.mp_current;
        break;
      }
      case "long_rest": {
        const restId = esc2(e.receipt||e.rest_id||e.eventId||"",120);
        if (restId && (p.resources.last_rest_id === restId||p.resources.rest_receipts.includes(restId))) {
          effect.duplicate_rest = true;
          break;
        }
        if (restId){p.resources.last_rest_id=restId;p.resources.rest_receipts.push(restId);}
        m.mp_current = lim.mp_max;
        p.resources.resistance_left = DRAGON_LR_MAX[m.mr] ?? 0;
        p.resources.ultimate_breath_left = m.mr >= 5 ? 1 : 0;
        p.resources.mythic_phase_left = m.mr >= 5 ? 1 : 0;
        p.resources.shift_thp_available = p.form!=="dragon"||m.mr<3;
        if(!p.resources.shift_thp_available){p.resources.last_shift_grant=restId;effect.temp_hp_granted=lim.shift_thp;}
        cb.legendary_points = DRAGON_LA_MAX[m.mr] ?? 0;
        cb.last_window = "";
        cb.last_refresh_turn = "";
        cb.lair_action_round = -1;
        cb.lair_action_used = false;
        cb.mythic_phase_rounds = 0;
        const capIdx = DRAGON_HOARD_ORDER.indexOf(p.lair.stage);
        let grown = 0;
        for (const t of p.lair.treasures) {
          if (t.growing && t.growth_stage < capIdx) {
            t.growth_stage += 1;
            grown += 1;
          }
        }
        if(!p.mentor.paused&&p.route&&m.mr>p.mentor.seen&&m.mr>p.mentor.offered){p.mentor.offered=m.mr;effect.mentor_offer=m.mr;}
        effect.grown_treasures = grown;
        effect.mp_current = m.mp_current;
        break;
      }
      case "start_combat":
        cb.legendary_points = DRAGON_LA_MAX[m.mr] ?? 0;
        cb.last_window = "";
        cb.last_refresh_turn = "";
        cb.lair_action_round = -1;
        cb.lair_action_used = false;
        cb.shockwave_used = 0;
        cb.target_elements = {};
        cb.target_save_debuff = {};
        cb.victory_mp_recovered = false;
        cb.first_hit_used = false;
        break;
      case "end_combat":
        cb.last_window = "";
        cb.target_elements = {};
        cb.target_save_debuff = {};
        cb.mythic_phase_rounds = 0;
        cb.queued_action = "";
        break;
      case "start_round":
      case "start_turn":
      case "next_round":
      case "next_turn":
        break;
      default:
        check5(false, "未知真龙化身操作");
    }
    return ok(s, effect);
  }
  function buildDragonHoardSummary(p) {
    return computeHoardValuation(p?.lair?.treasures ?? []);
  }

  // src/data/legendary-v3-data.mjs
  var LEGEND_SKILLS = Object.freeze([
    "运动",
    "体操",
    "巧手",
    "隐匿",
    "奥秘",
    "历史",
    "调查",
    "自然",
    "宗教",
    "驯兽",
    "洞悉",
    "医药",
    "察觉",
    "生存",
    "欺瞒",
    "威吓",
    "表演",
    "游说"
  ]);
  var LEGEND_SAVE_NAMES = Object.freeze({
    str: "力量",
    dex: "敏捷",
    con: "体质",
    int: "智力",
    wis: "感知",
    cha: "魅力"
  });
  var LEGEND_ARTS_V3 = Object.freeze({
    action_surge: {
      id: "action_surge",
      name: "动作如潮",
      en: "Action Surge",
      min_mr: 2,
      short: "每短休额外主动作",
      base: "每短休 1 次，自己回合内额外获得 1 个主动作（用于施法时遵守常规同回合施法限制）。",
      upgrade: "本职已有则升阶：短休可用次数 +1；发动时额外获得 PB×3 点临时生命并解除自身倒地、擒抱或束缚。"
    },
    combat_superiority: {
      id: "combat_superiority",
      name: "卓越战技",
      en: "Combat Superiority",
      min_mr: 2,
      short: "3 战技 · 3 枚 d8 卓越骰",
      base: "习得 3 项战技与 3 枚 d8 卓越骰（短休回满，战技 DC 取本体最高）。",
      upgrade: "本职已有则升阶：卓越骰上限 +2、骰面升一档（上限 d12）；每战首次用尽卓越骰时额外免费获 1 枚 d8。"
    },
    indomitable: {
      id: "indomitable",
      name: "不屈意志",
      en: "Indomitable",
      min_mr: 2,
      short: "豁免失败重掷 +PB",
      base: "每长休 2 次（神话 Ⅳ 阶起短休回 1 次），豁免失败时无动作重掷并额外 +PB。",
      upgrade: "本职已有则升阶：可用次数 +1；凡经由不屈改判成功的法术或区域伤害豁免，所受伤害直接降为 0。"
    },
    evasion_cunning: {
      id: "evasion_cunning",
      name: "反射与灵巧",
      en: "Evasion & Cunning",
      min_mr: 2,
      short: "反射闪避 · 灵巧动作",
      base: "获得游荡者反射闪避（敏捷豁免伤害成功零伤、失败半伤）与灵巧动作（附赠疾走、撤离或躲藏）。",
      upgrade: "本职已有则升阶：已有反射闪避者扩展至体质豁免伤害；已有灵巧动作者移速 +10 尺且脱离触及不耗附赠动作。"
    },
    precision_strike: {
      id: "precision_strike",
      name: "要害突袭",
      en: "Precision Strike",
      min_mr: 2,
      short: "精准追伤 3d6 / 4d6",
      base: "每回合限 1 次，武器或法术攻击命中夹击、受控或具优势的目标时，额外造成 3d6 点精准伤害（神话 Ⅳ 阶升至 4d6）。",
      upgrade: "本职已有则升阶：拥有「偷袭」者偷袭骰永久额外 +2d6，且可花 1 英雄点对孤立目标强行触发偷袭。"
    },
    arcane_mastery: {
      id: "arcane_mastery",
      name: "奥术研习",
      en: "Arcane Mastery",
      min_mr: 2,
      short: "短休回槽 · 范围豁免盟友",
      req: "须具施法能力",
      base: "短休回满英雄点后花 1 英雄点恢复总环阶至多 ⌈角色等级÷2⌉（单槽最高 6 环）的法术位；范围法术可豁免至多 PB 名盟友不受伤害。",
      upgrade: "本职已有则升阶：已有奥术回想或法术塑形者单槽恢复上限提至 7 环，且本体法术豁免 DC 额外 +1（神话 Ⅳ 阶起 +2，守 35 上限）。"
    },
    reliable_talent: {
      id: "reliable_talent",
      name: "老手经验",
      en: "Reliable Talent",
      min_mr: 2,
      short: "熟练检定保底 10 · 专精",
      base: "所有已熟练的技能与工具检定出目低于 10 时视作 10；再获 1 项技能与 1 项工具专精。",
      upgrade: "本职已有则升阶：已有「可靠才能」者保底出目提至 12，且先攻检定同步享受该保底。"
    },
    tactical_command: {
      id: "tactical_command",
      name: "战地号令",
      en: "Tactical Command",
      min_mr: 2,
      short: "号令盟友反击 +PB",
      base: "附赠动作或反应（每回合一次），令 30 尺内 1 名盟友耗其反应立刻发动 1 次武器攻击或戏法（额外 +PB 伤害），并获 1 轮抗恐慌与魅惑优势。",
      upgrade: "本职已有则升阶：已有类似协同指令能力者，每短休至多 PB 次发动时不消耗该盟友自身的反应动作。"
    },
    stroke_of_luck: {
      id: "stroke_of_luck",
      name: "幸运一击",
      en: "Stroke of Luck",
      min_mr: 5,
      short: "失手改命中 / 检定视作 20",
      base: "一次攻击失手时可改为命中，或在属性检定失败时将 d20 视为 20。短休或长休后恢复一次，无需拥有游荡者职业。",
      upgrade: "本职已有则升阶：额外获得一次使用次数。"
    }
  });
  var LEGEND_FEATS_V3 = Object.freeze({
    dual_concentration: {
      id: "dual_concentration",
      name: "双重专注",
      short: "同时维持两项专注",
      desc: "同时维持两项不同的专注效果。受伤时只掷一次专注豁免，失败由玩家选一项结束。失去意识时全部结束。施放第三项时先指定替换对象。"
    },
    rapid_casting: {
      id: "rapid_casting",
      name: "快速施法",
      short: "同回合连续耗槽施法",
      desc: "在你自己的回合内，只要动作与法术位足够，允许连续使用多个消耗法术位的法术。并不额外提供动作。"
    },
    keen_reaction: {
      id: "keen_reaction",
      name: "敏锐反应",
      short: "每轮两次反应",
      desc: "每次正常恢复反应时再获得一次，可在同一轮分别反制两次施法，或先招架再借机攻击。同一触发事件只响应一次。"
    },
    relentless_attacks: {
      id: "relentless_attacks",
      name: "连续攻击",
      short: "完整攻击动作 +1 击",
      desc: "每次完整攻击动作额外攻击一次，兼容职业的额外攻击。单次攻击、借机攻击不扩展为完整动作。"
    },
    spell_mastery: {
      id: "spell_mastery",
      name: "法术精通",
      short: "一/二环各一随意施放",
      desc: "选一个已掌握的一环法术和一个二环法术，可按基础环级随意施放，保留材料、动作和专注。若有同名特性，增加不同法术。"
    },
    survival_instinct: {
      id: "survival_instinct",
      name: "生存本能",
      short: "每轮首次归零锁 1 HP",
      desc: "每轮首次因伤害将降至 0 生命时可保留 1 点。触发后不再消耗同一事件中的其他保命能力。无伤害的直接死亡不触发。"
    },
    first_strike: {
      id: "first_strike",
      name: "先发制人",
      short: "自由调整先攻顺位",
      desc: "掷先攻后可把自己的位置移至指定参战者之前或之后，包括队列首位。只移动自己的原有回合。"
    },
    skill_master: {
      id: "skill_master",
      name: "技能大师",
      short: "指定熟练技能总值保底 20",
      desc: "选一项熟练技能。进行该技能检定时，最终总值不足 20 则按 20 计算。可与专精共存，不视为天然 20。"
    }
  });
  var LEGEND_FEAT_IDS_V3 = Object.freeze(Object.keys(LEGEND_FEATS_V3));
  var LEGEND_SIGNATURE_PRESETS = Object.freeze({
    fighter_momentum: {
      id: "fighter_momentum",
      name: "战士 · 乘胜追击",
      role: "战士向",
      desc: "自己的回合内亲自击倒一名仍在参战的敌人，立即获得一个主动作。可以接连触发。每个敌方个体每场战斗仅贡献一次，复活和重复倒地不复制奖励。没有固定连杀上限。"
    },
    caster_triple_cast: {
      id: "caster_triple_cast",
      name: "施法者 · 三重施法",
      role: "施法者向",
      desc: "发动传奇如潮时，本回合共可使用三个主动作施法（含原动作及传奇如潮提供的动作，额外补一个仅限施法的动作）。本回合开始维持的法术可令同时专注上限达到三项，直到自然结束或被打断。"
    },
    rogue_ambush_expert: {
      id: "rogue_ambush_expert",
      name: "游荡者 · 伏击专家",
      role: "游荡者向",
      desc: "战斗首次排定先攻后，在第一名参战者前取得一次额外回合，原位置保留。这个回合对尚未行动的敌人，命中的攻击自动重击。额外回合不刷新传奇行动点。伏击不会触发自身。"
    },
    healer_last_line: {
      id: "healer_last_line",
      name: "治疗者 · 最后的防线",
      role: "治疗者向",
      desc: "你对盟友施放恢复生命的法术时，可以让范围内一名倒地且尚未死亡的盟友也获得相同的单体治疗量，随后该盟友可立即用反应移动或攻击。扩散治疗不再触发自身。"
    },
    bard_field_command: {
      id: "bard_field_command",
      name: "吟游诗人 · 临场指挥",
      role: "吟游诗人向",
      desc: "盟友消耗你给予的激励骰并由失败转为成功后，该盟友可立即使用一个主动作。一次激励只结算一次，额外动作中仍可使用正常职业能力。"
    }
  });
  var LEGEND_SIGNATURE_IDS = Object.freeze(Object.keys(LEGEND_SIGNATURE_PRESETS));
  var LEGEND_ACTION_MENU = Object.freeze([
    { cost: 1, min_mr: 3, label: "半速移动（免借机）或单次武器/徒手/动作戏法" },
    { cost: 1, min_mr: 3, label: "可替代单次攻击的战技（含该次攻击）" },
    { cost: 2, min_mr: 4, label: "完整攻击动作（含额外攻击）或动作职业能力" },
    { cost: 2, min_mr: 4, label: "指挥 1 名自愿盟友用反应移动并攻击一次" },
    { cost: 3, min_mr: 5, label: "施展 1 个已掌握的动作法术（不限环级，付原槽）" }
  ]);
  var SHATTER_EXIT_NOTES = Object.freeze({
    celestial_ascendant: "天使收起最后一对羽翼；被救活的人依然活着，若有人留在圣域先交代其去处。",
    infernal_pactlord: "魔鬼失去由道途赋予的执行权；真实签订且独立有效的义务保留（威尔与米佐拉的契约不会因此解除）。",
    immortal_lich: "牧魂者关闭渡口，已获释亡魂不再受缚；骸王失去命匣重构与支配能力，独立人格副官自行决定去留。仅逆转道途导致的不死化。",
    trickster: "诡计大师失去继续改写规则的能力；酒馆熟人仍记得他，已经发生的事不会自动撤销。",
    true_dragon_incarnation: "真龙化身恢复原生生物类型、原有血统与装备，撤销依赖道途的飞行、投影、临时附魔与支配；保留独立成长物品、已完成复活、关系、历史、独立赠礼与真实财富（收藏空间关闭前须将实物转移至可达容器或留作只读领回清单）。"
  });

  // src/core/legendary-v05.mjs
  var LEGEND = "legendary_mortal";
  var LEGEND_FORMER_PATHS = Object.freeze(["celestial_ascendant", "infernal_pactlord", "immortal_lich", "trickster", "true_dragon_incarnation"]);
  var LEGEND_ABILITIES = Object.freeze(["str", "dex", "con", "int", "wis", "cha"]);
  var LEGEND_ARTS = LEGEND_ARTS_V3;
  var LEGEND_ART_IDS = Object.freeze(Object.keys(LEGEND_ARTS));
  var LEGEND_BOONS = Object.freeze({
    combat_prowess: {
      id: "combat_prowess",
      name: "战斗技艺恩惠",
      en: "Boon of Combat Prowess",
      short: "每回合失手改判命中",
      desc: "每回合限 1 次，当你的一次武器或法术攻击检定失手时，可直接改判为命中（不消耗英雄点）。"
    },
    irresistible_offense: {
      id: "irresistible_offense",
      name: "势不可挡恩惠",
      en: "Boon of Irresistible Offense",
      short: "常驻无视抗性 · 暴击追伤",
      desc: "你的全部攻击与法术伤害常驻无视非神性抗性（免疫降抗性）；攻击掷出天然 20 时，额外附加等同你最高六维属性值的伤害。"
    },
    high_magic: {
      id: "high_magic",
      name: "高等魔法恩惠",
      en: "Boon of High Magic",
      short: "额外最高环法术位 · 专注优势",
      req: "须具施法能力",
      desc: "额外获得 1 枚当前已解锁最高环阶的法术位（仅在实际拥有九环法术位时增加九环位，无可用环级时保留此项资格），且维持法术专注的体质豁免常驻优势。"
    },
    spell_recall: {
      id: "spell_recall",
      name: "法术记忆恩惠",
      en: "Boon of Spell Recall",
      short: "短休免槽施放 1–5 环法术",
      req: "须具施法能力",
      desc: "每短休至多 ⌊PB÷2⌋ 次（按实际 PB 计算），施放 1–5 环本体法术时可声明发动本恩惠，令本次施法不消耗法术位。"
    },
    fate: {
      id: "fate",
      name: "命运恩惠",
      en: "Boon of Fate",
      short: "每短休 1 次 60 尺 ±2d4",
      desc: "每短休 1 次，当 60 尺内你或任意生物掷出 d20 检定时，无动作直接对其出目施加 +2d4 或 -2d4 修正（可与英雄点叠用）。"
    },
    fortitude: {
      id: "fortitude",
      name: "传奇强韧恩惠",
      en: "Boon of Fortitude",
      short: "生命上限 +40 · 受疗追回",
      desc: "最大生命值永久额外 +40；每回合首次接受治疗或消耗生命骰时，额外恢复等于你体质调整值（至少 +3）的生命值。"
    }
  });
  var LEGEND_BOON_IDS = Object.freeze(Object.keys(LEGEND_BOONS));
  var PHASES3 = ["未觉醒", "冒险家", "多面手", "开拓者", "英雄", "活着的传奇"];
  var LEVELS = [3, 7, 11, 15, 18];
  var CAPS = [20, 20, 20, 22, 22, 24];
  var LR_MAX = [0, 0, 1, 2, 3, 3];
  var LA_MAX = [0, 0, 0, 1, 2, 3];
  var GRANTED_PICKS = [0, 0, 1, 2, 3, 4];
  var L_FEAT_CAP = [0, 0, 0, 1, 2, 3];
  var object2 = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  var str6 = (x, max = 120) => typeof x === "string" ? x.trim().slice(0, max) : "";
  var esc3 = (x, max = 240) => str6(x, max).replace(new RegExp("<%|%>", "g"), " ").replace(/[<>]/g, " ").replace(/\{\{|\}\}/g, " ");
  var uniqAllowed2 = (xs, allow, max) => [...new Set((Array.isArray(xs) ? xs : []).filter((x) => typeof x === "string" && allow.includes(x)))].slice(0, max);
  var uniqStrings = (xs, max) => [...new Set((Array.isArray(xs) ? xs : []).map((x) => esc3(x, 60)).filter(Boolean))].slice(0, max);
  var count = (n, max) => Number.isInteger(n) && n >= 0 && n <= max ? n : 0;
  var pbFor5 = (level, mr) => Number.isSafeInteger(level) && level >= 1 ? level >= 17 ? 6 : level >= 13 ? 5 : level >= 9 ? 4 : level >= 5 ? 3 : 2 : mr ? mr + 1 : 2;
  var ok2 = (state, effect = {}) => ({ ok: true, state, effect });
  var check6 = (v, msg) => {
    if (!v) throw new RangeError(msg);
  };
  var FORBIDDEN_AI_TEXT2 = new RegExp([["<scr", "ipt"].join(""), ["java\\s*", "script:"].join(""), ["JSON", "Patch"].join("")].join("|"), "i");
  function legendLimits(p, mr, level) {
    const safeMr = count(mr, 5);
    const pb = pbFor5(level, safeMr);
    const mpMax = safeMr > 0 ? safeMr + 2 : 0;
    const featSlots = safeMr >= 4 ? 2 : safeMr >= 2 ? 1 : 0;
    const grantedPicks = GRANTED_PICKS[safeMr] ?? 0;
    const boonSlots = safeMr >= 5 ? 2 : safeMr >= 4 ? 1 : 0;
    const lFeatSlots = L_FEAT_CAP[safeMr] ?? 0;
    const statBonusAll = safeMr >= 5 ? 2 : safeMr >= 3 ? 1 : 0;
    const abilityCap = CAPS[safeMr] ?? 20;
    const bonusHp = safeMr >= 1 ? pb * 5 + (p?.epic_boons?.includes("fortitude") ? 40 : 0) : 0;
    const concCap = safeMr >= 5 && p?.signature_active_id === "caster_triple_cast" ? 3 : p?.legendary_feats?.includes("dual_concentration") ? 2 : 1;
    return {
      pb,
      mp_max: mpMax,
      recovery: "短休与长休",
      phase: PHASES3[safeMr] ?? "未觉醒",
      feat_slots: featSlots,
      granted_picks: grantedPicks,
      // Keep art_slots alias = granted_picks for compatibility with legacy readers (never truncates study_records!)
      art_slots: grantedPicks,
      boon_slots: boonSlots,
      legendary_feat_slots: lFeatSlots,
      stat_bonus_all: statBonusAll,
      ability_cap_override: abilityCap,
      bonus_hp: bonusHp,
      concentration_cap: concCap,
      next_level: LEVELS[safeMr] ?? null,
      ascension_blocked: false,
      legendary_resistance_max: LR_MAX[safeMr] ?? 0,
      legendary_actions_max: LA_MAX[safeMr] ?? 0,
      limit_break_max: safeMr >= 5 ? 1 : 0,
      ability_points: 0,
      expertise_slots: 2,
      grandmaster_slots: 0,
      grandmaster_floor: 0,
      short_rest_heal: 0,
      spent_points: 0
    };
  }
  function cleanupFormerSources(host, former) {
    if (!object2(host) || !LEGEND_FORMER_PATHS.includes(former)) return host;
    const owns = (x) => {
      if (!object2(x)) return false;
      const owners = [
        x.source_path_id,
        x.owner_path_id,
        x.source?.path_id,
        x.source?.owner_path_id,
        typeof x.source === "string" ? x.source : null
      ].filter((v) => typeof v === "string" && v);
      return owners.length > 0 && owners.every((v) => v === former || v === "mythic:" + former);
    };
    const output = { ...host };
    const filter = (xs, key3) => {
      if (Array.isArray(xs)) return xs.filter((x) => !owns(x));
      if (object2(xs)) return Object.fromEntries(Object.entries(xs).filter(([k, x]) => !owns(x) && !(key3 === "path_state" && k === former)));
      return xs;
    };
    for (const key3 of ["effects", "active_effects", "buffs", "summons", "bindings", "resources", "conditions", "marks", "contracts", "hooks", "path_state", "rest_state"]) {
      if (Object.hasOwn(host, key3)) output[key3] = filter(host[key3], key3);
    }
    if (object2(host.combat_state)) {
      const combat = { ...host.combat_state };
      for (const key3 of ["active_powers", "active_effects", "effects", "summons", "resources", "bindings", "hooks", "turn_flags", "round_flags", "combat_flags", "long_rest_flags"]) {
        if (Object.hasOwn(combat, key3)) combat[key3] = filter(combat[key3], key3);
      }
      output.combat_state = combat;
    }
    return output;
  }
  function normalizeStudyRecords(list) {
    const seen = /* @__PURE__ */ new Set();
    const out = [];
    for (const x of Array.isArray(list) ? list : []) {
      if (!object2(x)) continue;
      const id2 = esc3(x.id || "", 64);
      const name = esc3(x.name || "", 80);
      if (!id2 || !name) continue;
      const dedupKey = `${esc3(x.source_id || "local", 64)}::${id2}`;
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      out.push({
        id: id2,
        name,
        mode: ["study", "invent", "standard"].includes(x.mode) ? x.mode : "study",
        source_id: esc3(x.source_id || "local", 64),
        evidence: Array.isArray(x.evidence) ? x.evidence.map((v) => esc3(String(v), 64)).filter(Boolean).slice(0, 12) : [],
        basis: esc3(x.basis || "", 240),
        trigger: esc3(x.trigger || "", 160),
        action: esc3(x.action || "", 80),
        range: esc3(x.range || "", 80),
        target: esc3(x.target || "", 120),
        cost: x.cost && object2(x.cost) ? x.cost : null,
        check: x.check ? esc3(String(x.check), 120) : null,
        success: esc3(x.success || "", 300),
        failure: x.failure ? esc3(String(x.failure), 200) : null,
        duration: x.duration ? esc3(String(x.duration), 120) : null,
        recovery: x.recovery ? esc3(String(x.recovery), 120) : null,
        world_use: esc3(x.world_use || "", 200),
        executor: ["local", "narrative", "hybrid"].includes(x.executor) ? x.executor : "narrative",
        version: Number.isInteger(x.version) && x.version >= 1 ? x.version : 1
      });
    }
    return out;
  }
  function normalizeLegend(s, raw = s) {
    const m = s.mythic;
    const r = raw?.mythic ?? {};
    const mr = count(r.mr, 5);
    const p = raw?.path_state?.[LEGEND] ?? {};
    const prevCb = object2(raw?.combat_state) ? raw.combat_state : {};
    const former = LEGEND_FORMER_PATHS.includes(p.former_path_id) ? p.former_path_id : null;
    const origin = p.origin === "shattered" || r.legend_renounced === true && former ? "shattered" : "direct";
    const limits = legendLimits(p, mr);
    if (s !== raw && object2(raw?.path_state)) {
      const kept = former ? cleanupFormerSources(structuredClone(raw), former) : structuredClone(raw);
      if (object2(kept.path_state)) s.path_state = { ...kept.path_state };
    }
    const mpCurrent = Number.isInteger(r.mp_current) ? Math.max(0, Math.min(limits.mp_max, r.mp_current)) : limits.mp_max;
    Object.assign(m, {
      path_id: LEGEND,
      mr,
      mp_current: mpCurrent,
      ascension_ready: mr < 5 && r.ascension_ready === true,
      legend_renounced: origin === "shattered"
    });
    const rawLocks = p.long_rest_locks ?? {};
    const studyRecords = normalizeStudyRecords(p.study_records);
    const grantedArts = uniqAllowed2(p.cross_class_arts, LEGEND_ART_IDS, limits.granted_picks);
    const bonusSkills = uniqAllowed2(p.bonus_skills, LEGEND_SKILLS, 2);
    const bonusSave = LEGEND_ABILITIES.includes(p.bonus_save) ? p.bonus_save : "";
    const legendaryFeats = uniqAllowed2(p.legendary_feats, LEGEND_FEAT_IDS_V3, limits.legendary_feat_slots);
    const lrLeft = Number.isInteger(p.resistance_left) ? Math.max(0, Math.min(limits.legendary_resistance_max, p.resistance_left)) : limits.legendary_resistance_max;
    const laPts = Number.isInteger(p.legendary_points) ? Math.max(0, Math.min(limits.legendary_actions_max, p.legendary_points)) : limits.legendary_actions_max;
    const hasStroke = grantedArts.includes("stroke_of_luck");
    const strokeMax = hasStroke ? p.stroke_of_luck_upgraded === true ? 2 : 1 : 0;
    const strokeUsed = Number.isInteger(p.stroke_of_luck_used) && p.stroke_of_luck_used >= 0 ? Math.min(2, p.stroke_of_luck_used) : 0;
    const strokeLeft = hasStroke ? Math.max(0, strokeMax - strokeUsed) : 0;
    const sigHist = Array.isArray(p.signature_history) ? p.signature_history.filter((x) => object2(x) && esc3(x.id, 64) && esc3(x.name, 80)).map((x) => ({
      id: esc3(x.id, 64),
      name: esc3(x.name, 80),
      desc: esc3(x.desc || "", 500)
    })).slice(-20) : [];
    const concList = Array.isArray(p.concentration_list) ? p.concentration_list.filter((x) => object2(x) && esc3(x.id, 64) && esc3(x.spell, 80)).map((x) => ({
      id: esc3(x.id, 64),
      spell: esc3(x.spell, 80),
      source: esc3(x.source || "legendary_mortal", 64),
      ends_on: esc3(x.ends_on || "专注中断", 80)
    })).slice(0, limits.concentration_cap) : [];
    const teachRecords = Array.isArray(p.teach_records) ? p.teach_records.filter((x) => object2(x) && esc3(x.learner, 60) && esc3(x.ability_name, 80)).map((x) => ({
      id: esc3(x.id || "tc_" + Date.now().toString(36), 64),
      learner: esc3(x.learner, 60),
      ability_name: esc3(x.ability_name, 80),
      note: esc3(x.note || "", 240)
    })).slice(-40) : [];
    const adventureNotes = Array.isArray(p.adventure_notes) ? p.adventure_notes.filter((x) => typeof x === "string" && x.trim()).map((x) => esc3(x, 240)).slice(-40) : [];
    const prevOtherPaths = object2(s.path_state) ? Object.fromEntries(Object.entries(s.path_state).filter(([k]) => k !== LEGEND && k !== former)) : {};
    s.schema_version = "3.0";
    s.path_state = {
      ...prevOtherPaths,
      [LEGEND]: {
        schema_version: "3.0",
        origin,
        former_path_id: origin === "shattered" ? former : null,
        bonus_feats: uniqStrings(p.bonus_feats, limits.feat_slots),
        bonus_skills: bonusSkills,
        bonus_save: bonusSave,
        // Granted free picks (capped by MR), compatibility index:
        cross_class_arts: grantedArts,
        granted_picks_used: grantedArts.length,
        epic_boons: uniqAllowed2(p.epic_boons, LEGEND_BOON_IDS, limits.boon_slots),
        legendary_feats: legendaryFeats,
        // UNLIMITED study & custom invention library!
        study_records: studyRecords,
        adventure_notes: adventureNotes,
        teach_records: teachRecords,
        signature_active_id: mr >= 5 ? esc3(p.signature_active_id || "", 64) : "",
        signature_history: sigHist,
        resistance_left: lrLeft,
        legendary_points: laPts,
        stroke_of_luck_upgraded: p.stroke_of_luck_upgraded === true,
        stroke_of_luck_used: strokeUsed,
        stroke_of_luck_left: strokeLeft,
        last_refresh_turn: esc3(p.last_refresh_turn || "", 80),
        last_window: esc3(p.last_window || "", 80),
        queued_action: esc3(p.queued_action || "", 200),
        concentration_list: concList,
        momentum_used_targets: uniqStrings(p.momentum_used_targets, 60),
        long_rest_locks: { legendary_surge: mr >= 5 ? rawLocks.legendary_surge === 0 ? 0 : 1 : 0 },
        fracture: "none"
      }
    };
    s.combat_state = {
      active_powers: object2(prevCb.active_powers) ? { ...prevCb.active_powers } : {},
      turn_flags: object2(prevCb.turn_flags) ? { ...prevCb.turn_flags } : {},
      round_flags: object2(prevCb.round_flags) ? { ...prevCb.round_flags } : {},
      combat_flags: object2(prevCb.combat_flags) ? { ...prevCb.combat_flags } : {}
    };
    return s;
  }
  function enterLegend(raw, e = {}) {
    const m = raw?.mythic;
    const from = m?.path_id;
    const mr = m?.mr;
    check6(m?.enabled === true && m.legend_renounced !== true && LEGEND_FORMER_PATHS.includes(from) && Number.isInteger(mr) && mr >= 3 && mr <= 5 && e.confirmed === true, "未满足粉碎火花转入凡人传奇条件");
    const s = cleanupFormerSources(structuredClone(raw), from);
    const oldMax = Math.max(1, mr + 2);
    const oldMp = Number.isInteger(m.mp_current) ? Math.max(0, Math.min(oldMax, m.mp_current)) : oldMax;
    const mpMax = mr + 2;
    const nextMp = Math.min(mpMax, Math.ceil(oldMp / oldMax * mpMax));
    s.mythic = {
      enabled: true,
      path_id: LEGEND,
      mr,
      mp_current: nextMp,
      ascension_ready: false,
      legend_renounced: true
    };
    delete s.action_receipt;
    delete s.sword_prose;
    s.path_state = {
      ...object2(s.path_state) ? s.path_state : {},
      [LEGEND]: {
        schema_version: "3.0",
        origin: "shattered",
        former_path_id: from,
        bonus_feats: [],
        bonus_skills: [],
        bonus_save: "",
        cross_class_arts: [],
        epic_boons: [],
        legendary_feats: [],
        study_records: [],
        adventure_notes: [],
        teach_records: [],
        signature_active_id: "",
        signature_history: [],
        resistance_left: LR_MAX[mr] ?? 0,
        legendary_points: LA_MAX[mr] ?? 0,
        last_refresh_turn: "",
        last_window: "",
        queued_action: "",
        concentration_list: [],
        momentum_used_targets: [],
        long_rest_locks: { legendary_surge: mr >= 5 ? 1 : 0 },
        fracture: "none"
      }
    };
    s.combat_state = { active_powers: {}, turn_flags: {}, round_flags: {}, combat_flags: {} };
    delete s.rest_state;
    return ok2(normalizeLegend(s, s), {
      type: "legend_renunciation",
      former_path_id: from,
      exit_note: SHATTER_EXIT_NOTES[from] || "",
      liquidated: true,
      ...mr >= 5 ? { restore_original_creature_type: true } : {}
    });
  }
  function legendAbilityScore(base, bonus, mr) {
    if (!Number.isFinite(base)) return base;
    const cap3 = legendLimits(null, mr).ability_cap_override;
    if (base >= cap3) return Math.min(30, base);
    const add = Number.isInteger(bonus) && bonus >= 0 ? bonus : legendLimits(null, mr).stat_bonus_all;
    return Math.min(30, Math.min(cap3, base + add));
  }
  function stepLegend(raw, e = {}) {
    const s = normalizeLegend(structuredClone(raw), raw);
    const m = s.mythic;
    const p = s.path_state[LEGEND];
    const level = e.level ?? e.evidence?.level;
    const lim = legendLimits(p, m.mr, level);
    check6(m.enabled && m.path_id === LEGEND, "凡人传奇未启用");
    const effect = {};
    switch (e.type) {
      case "mark_ready":
        check6(m.mr < 5 && Number.isInteger(level) && level >= lim.next_level && (e.dmConfirmed === true || e.achievementConfirmed === true), "尚未满足晋升等级或冒险成就");
        m.ascension_ready = true;
        break;
      case "advance": {
        check6(m.mr < 5 && m.ascension_ready && Number.isInteger(level) && level >= lim.next_level, "尚未满足晋升条件");
        const oldMax = lim.mp_max;
        const oldLr = lim.legendary_resistance_max;
        const oldLa = lim.legendary_actions_max;
        m.mr += 1;
        const nextLim = legendLimits(p, m.mr, level);
        m.mp_current = Math.min(nextLim.mp_max, m.mp_current + (nextLim.mp_max - oldMax));
        p.resistance_left = Math.min(nextLim.legendary_resistance_max, p.resistance_left + Math.max(0, nextLim.legendary_resistance_max - oldLr));
        p.legendary_points = Math.min(nextLim.legendary_actions_max, p.legendary_points + Math.max(0, nextLim.legendary_actions_max - oldLa));
        m.ascension_ready = false;
        if (m.mr === 5) p.long_rest_locks.legendary_surge = 1;
        effect.mr = m.mr;
        break;
      }
      case "renounce": {
        check6(m.mr < 3 && p.origin === "direct" && e.confirmed === true, "仅神话 Ⅲ 阶前的直选凡人可重选道途");
        const blank = {
          mythic: { enabled: true, path_id: null, mr: 0, mp_current: 0, ascension_ready: false, legend_renounced: false },
          path_state: {},
          combat_state: { active_powers: {}, turn_flags: {}, round_flags: {}, combat_flags: {} }
        };
        if (s.story_state) blank.story_state = s.story_state;
        return ok2(blank, { legend: false });
      }
      case "set_skills": {
        const skills = uniqAllowed2(e.skills, LEGEND_SKILLS, 2);
        check6(Array.isArray(e.skills) && skills.length <= 2, "博学最多选择 2 项技能");
        p.bonus_skills = skills;
        effect.bonus_skills = skills;
        break;
      }
      case "set_save": {
        check6(m.mr >= 3, "神话 Ⅲ 阶起解锁额外豁免熟练");
        check6(LEGEND_ABILITIES.includes(e.save), "豁免属性无效");
        p.bonus_save = e.save;
        effect.bonus_save = e.save;
        break;
      }
      case "set_feats": {
        check6(m.mr >= 2, "神话 Ⅱ 阶起解锁免费专长");
        const list = uniqStrings(e.feats, lim.feat_slots);
        check6(Array.isArray(e.feats) && e.feats.filter((x) => str6(x, 60)).length <= lim.feat_slots, `当前最多登记 ${lim.feat_slots} 项免费专长`);
        p.bonus_feats = list;
        effect.bonus_feats = list;
        break;
      }
      case "set_arts": {
        check6(m.mr >= 2, "神话 Ⅱ 阶起解锁直接习得技艺");
        const ids = uniqAllowed2(e.arts, LEGEND_ART_IDS, lim.granted_picks);
        check6(Array.isArray(e.arts) && ids.length === e.arts.length && ids.length <= lim.granted_picks, `直接习得最多选择 ${lim.granted_picks} 项（不限制自由研习与创作总数）`);
        for (const aid of ids) {
          if (LEGEND_ARTS[aid].min_mr > m.mr) throw new RangeError(`「${LEGEND_ARTS[aid].name}」需神话 ${LEGEND_ARTS[aid].min_mr} 阶方可选择`);
        }
        p.cross_class_arts = ids;
        p.granted_picks_used = ids.length;
        if (ids.includes("stroke_of_luck")) {
          const up = e.hasNativeStrokeOfLuck === true || p.stroke_of_luck_upgraded === true;
          p.stroke_of_luck_upgraded = up;
          p.stroke_of_luck_left = Math.max(0, (up ? 2 : 1) - (p.stroke_of_luck_used || 0));
        } else {
          p.stroke_of_luck_left = 0;
        }
        effect.cross_class_arts = ids;
        break;
      }
      case "spend_stroke_of_luck": {
        check6(p.cross_class_arts.includes("stroke_of_luck"), "尚未习得幸运一击");
        check6(p.stroke_of_luck_left > 0, "幸运一击本休整已用尽");
        p.stroke_of_luck_used = (p.stroke_of_luck_used || 0) + 1;
        p.stroke_of_luck_left = Math.max(0, (p.stroke_of_luck_upgraded === true ? 2 : 1) - p.stroke_of_luck_used);
        effect.stroke_of_luck_left = p.stroke_of_luck_left;
        break;
      }
      case "set_boons": {
        check6(m.mr >= 4, "神话 Ⅳ 阶起解锁传奇恩惠");
        const ids = uniqAllowed2(e.boons, LEGEND_BOON_IDS, lim.boon_slots);
        check6(Array.isArray(e.boons) && ids.length === e.boons.length && ids.length <= lim.boon_slots, `请选择至多 ${lim.boon_slots} 项不重复的传奇恩惠`);
        p.epic_boons = ids;
        effect.epic_boons = ids;
        break;
      }
      case "set_legendary_feats": {
        check6(m.mr >= 3, "神话 Ⅲ 阶起解锁传奇专长");
        const ids = uniqAllowed2(e.feats, LEGEND_FEAT_IDS_V3, lim.legendary_feat_slots);
        check6(Array.isArray(e.feats) && ids.length === e.feats.length && ids.length <= lim.legendary_feat_slots, `最多选择 ${lim.legendary_feat_slots} 项传奇专长`);
        p.legendary_feats = ids;
        effect.legendary_feats = ids;
        break;
      }
      case "add_study_record": {
        const rec = e.record;
        check6(object2(rec) && esc3(rec.name, 80), "研习或创作记录缺少名称");
        const rid = esc3(rec.id || "st_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6), 64);
        const src = esc3(rec.source_id || "local", 64);
        const dup = p.study_records.some((x) => x.id === rid && x.source_id === src);
        if (dup) {
          effect.duplicate = true;
          effect.record_id = rid;
        } else {
          p.study_records.push(normalizeStudyRecords([{ ...rec, id: rid, source_id: src }])[0]);
          effect.duplicate = false;
          effect.record_id = rid;
        }
        break;
      }
      case "add_note": {
        const txt = esc3(e.text, 240);
        check6(txt, "冒险笔记不能为空");
        p.adventure_notes = [...p.adventure_notes, txt].slice(-40);
        break;
      }
      case "record_teaching": {
        check6(m.mr >= 4, "神话 Ⅳ 阶起可传授本领");
        const learner = esc3(e.learner, 60);
        const ability_name = esc3(e.ability_name, 80);
        check6(learner && ability_name, "须填写受教者与传授本领");
        p.teach_records = [...p.teach_records, { id: esc3("tc_" + Date.now().toString(36), 64), learner, ability_name, note: esc3(e.note || "", 240) }].slice(-40);
        break;
      }
      case "set_signature": {
        check6(m.mr >= 5, "神话 Ⅴ 阶解锁专属传奇职业特性");
        const sid = esc3(e.id || "", 64);
        check6(sid, "专属特性 ID 不能为空");
        if (LEGEND_SIGNATURE_PRESETS[sid]) {
          const preset = LEGEND_SIGNATURE_PRESETS[sid];
          if (!p.signature_history.some((x) => x.id === sid)) {
            p.signature_history.push({ id: preset.id, name: preset.name, desc: preset.desc });
          }
        } else {
          const name = esc3(e.name || "", 80);
          const desc = esc3(e.desc || "", 500);
          check6(name && desc, "自定义专属特性须含名称与规则");
          const idx = p.signature_history.findIndex((x) => x.id === sid);
          if (idx >= 0) p.signature_history[idx] = { id: sid, name, desc };
          else p.signature_history.push({ id: sid, name, desc });
        }
        p.signature_active_id = sid;
        effect.signature_active_id = sid;
        break;
      }
      case "spend_legendary_resistance": {
        check6(p.resistance_left > 0, "传奇抗性已耗尽");
        p.resistance_left -= 1;
        effect.resistance_left = p.resistance_left;
        break;
      }
      case "spend_legendary_action": {
        check6(m.mr >= 3, "神话 Ⅲ 阶解锁传奇行动");
        const winId = esc3(e.window_id || "", 80);
        const cost = Number.isInteger(e.cost) ? e.cost : 0;
        check6(winId, "缺少结束时机窗口号 window_id");
        if (p.last_window === winId) {
          effect.executed = false;
          effect.reason = "duplicate_window";
          break;
        }
        check6(cost >= 1 && cost <= 3, "传奇行动花费需为 1–3");
        if (cost >= 2) check6(m.mr >= 4, "花费 2 点的传奇行动需神话 Ⅳ 阶");
        if (cost >= 3) check6(m.mr >= 5, "花费 3 点的传奇行动需神话 Ⅴ 阶");
        check6(p.legendary_points >= cost, "传奇行动点不足");
        p.legendary_points -= cost;
        p.last_window = winId;
        effect.executed = true;
        effect.legendary_points = p.legendary_points;
        break;
      }
      case "set_queued_action": {
        p.queued_action = esc3(e.text || "", 200);
        effect.queued_action = p.queued_action;
        break;
      }
      case "refresh_legendary_turn": {
        const turnId = esc3(e.turn_id || "", 80);
        if (e.is_extra_action === true || e.is_reroll === true || !turnId || p.last_refresh_turn === turnId) {
          effect.refreshed = false;
          break;
        }
        p.legendary_points = lim.legendary_actions_max;
        p.last_refresh_turn = turnId;
        effect.refreshed = true;
        effect.legendary_points = p.legendary_points;
        break;
      }
      case "trigger_legendary_surge": {
        check6(m.mr >= 5, "神话 Ⅴ 阶解锁传奇如潮");
        check6(p.long_rest_locks.legendary_surge > 0, "传奇如潮本长休已用");
        check6(m.mp_current >= 3, "英雄点不足（需 3 点）");
        m.mp_current -= 3;
        p.long_rest_locks.legendary_surge = 0;
        effect.surge_active = true;
        effect.counts_as_voluntary_enemy_lr_spend = false;
        break;
      }
      case "enemy_spent_lr": {
        check6(m.mr >= 4, "神话 Ⅳ 阶解锁抓住破绽");
        if (e.direct_strip === true) {
          effect.restored = 0;
        } else {
          const before = m.mp_current;
          m.mp_current = Math.min(lim.mp_max, before + 1);
          effect.restored = m.mp_current - before;
        }
        break;
      }
      case "conc_add": {
        const cid = esc3(e.id || "cc_" + Date.now().toString(36), 64);
        const spell = esc3(e.spell || "", 80);
        check6(spell, "专注法术名不能为空");
        if (p.concentration_list.length >= lim.concentration_cap) {
          const dropId = esc3(e.replace_id || "", 64);
          check6(dropId && p.concentration_list.some((x) => x.id === dropId), `当前最多维持 ${lim.concentration_cap} 项专注，须先指定替换项`);
          p.concentration_list = p.concentration_list.filter((x) => x.id !== dropId);
        }
        p.concentration_list.push({ id: cid, spell, source: esc3(e.source || "legendary_mortal", 64), ends_on: esc3(e.ends_on || "专注中断", 80) });
        effect.concentration_list = p.concentration_list;
        break;
      }
      case "conc_drop": {
        const dropId = esc3(e.id || "", 64);
        p.concentration_list = p.concentration_list.filter((x) => x.id !== dropId);
        effect.concentration_list = p.concentration_list;
        break;
      }
      case "short_rest":
        m.mp_current = lim.mp_max;
        p.stroke_of_luck_used = 0;
        if (p.cross_class_arts.includes("stroke_of_luck")) {
          p.stroke_of_luck_left = p.stroke_of_luck_upgraded === true ? 2 : 1;
        }
        effect.mp_restored = m.mp_current;
        break;
      case "long_rest":
        m.mp_current = lim.mp_max;
        p.resistance_left = lim.legendary_resistance_max;
        p.legendary_points = lim.legendary_actions_max;
        p.stroke_of_luck_used = 0;
        if (p.cross_class_arts.includes("stroke_of_luck")) {
          p.stroke_of_luck_left = p.stroke_of_luck_upgraded === true ? 2 : 1;
        }
        p.last_refresh_turn = "";
        p.last_window = "";
        p.momentum_used_targets = [];
        if (m.mr >= 5) p.long_rest_locks.legendary_surge = 1;
        effect.mp_restored = m.mp_current;
        break;
      case "start_combat":
        p.legendary_points = lim.legendary_actions_max;
        p.last_window = "";
        p.momentum_used_targets = [];
        break;
      case "end_combat":
        p.last_window = "";
        p.queued_action = "";
        break;
      case "start_round":
      case "start_turn":
      case "next_round":
      case "next_turn":
        break;
      default:
        check6(false, "未知凡人传奇操作");
    }
    return ok2(s, effect);
  }

  // src/core/v11.mjs
  var ANGEL = CELESTIAL;
  var MAX_MR = 5;
  var LEVELS2 = [3, 7, 11, 15, 18];
  var object3 = (x) => x && typeof x === "object" && !Array.isArray(x);
  var validId = (x) => typeof x === "string" && /^[a-z][a-z0-9_]{0,79}$/.test(x) && x !== "constructor" && x !== "prototype";
  var STORY_SIGNAL = /^[a-z0-9_:-]{1,96}$/i;
  var PROTO_KEYS = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
  var CELESTIAL_MANIFESTATIONS = Object.freeze({});
  var CELESTIAL_CODEX_SPELLS = Object.freeze({});
  var EDICT_IDS = Object.freeze([]);
  function normalizeStoryState(rawStory) {
    if (!object3(rawStory)) return void 0;
    const signals = Array.isArray(rawStory.signals) ? [...new Set(rawStory.signals.filter((x) => typeof x === "string" && STORY_SIGNAL.test(x) && !PROTO_KEYS.has(x)))].slice(0, 200) : [];
    const last_day = Number.isSafeInteger(rawStory.last_day) && rawStory.last_day >= 1 ? rawStory.last_day : null;
    if (!signals.length && last_day === null) return void 0;
    return { signals, last_day };
  }
  var clamp6 = (x, max, fallback = 0) => Number.isInteger(x) ? Math.min(max, Math.max(0, x)) : fallback;
  var check7 = (x, msg) => {
    if (!x) throw new RangeError(msg);
  };
  var cap2 = (mr) => mr ? mr + 2 : 0;
  var blankCombat = () => ({
    active_powers: {},
    turn_flags: {},
    round_flags: {},
    combat_flags: {}
  });
  function createV11(enabled = false) {
    return { mythic: { enabled: enabled === true, path_id: null, mr: 0, mp_current: 0, ascension_ready: false, legend_renounced: false }, path_state: {}, combat_state: blankCombat() };
  }
  function normalizeV11(raw, { enabled } = {}) {
    const s = createV11(enabled ?? raw?.mythic?.enabled === true);
    const m = s.mythic;
    const old = !object3(raw?.mythic);
    const a2 = old ? {} : raw.mythic;
    m.legend_renounced = a2.legend_renounced === true;
    const story = normalizeStoryState(raw?.story_state);
    if (story) s.story_state = story;
    if (a2.path_id === LEGEND) return normalizeLegend(s, raw);
    if (m.legend_renounced) return s;
    const id2 = old ? raw?.当前道途 : a2.path_id;
    m.path_id = validId(id2) ? id2 : null;
    if ([ANGEL, INFERNAL, LICH2, TRICKSTER, DRAGON].includes(m.path_id)) s.schema_version = "2.0";
    m.mr = clamp6(old ? raw?.阶位 : a2.mr, MAX_MR);
    const oldPool = raw?.神话之力;
    const spent = clamp6(oldPool?.上限, 100, cap2(m.mr)) - clamp6(oldPool?.剩余 ?? oldPool?.当前, 100, cap2(m.mr));
    m.mp_current = clamp6(old ? cap2(m.mr) - Math.max(0, spent) : a2.mp_current, cap2(m.mr));
    m.ascension_ready = m.mr < MAX_MR && a2.ascension_ready === true;
    const receipt = normalizeActionReceipt(raw?.action_receipt, m);
    if (receipt) s.action_receipt = receipt;
    const ps = raw?.path_state;
    if (object3(ps)) {
      for (const [key3, value] of Object.entries(ps)) if (validId(key3) && object3(value)) s.path_state[key3] = structuredClone(value);
    }
    if (m.path_id === ANGEL) return normalizeCelestial(s, raw);
    if (m.path_id === INFERNAL) return normalizeInfernal(s, raw, old);
    if (m.path_id === LICH2) return normalizeLich(s, raw);
    if (m.path_id === TRICKSTER) return normalizeTrickster(s, raw);
    if (m.path_id === DRAGON) return normalizeDragon(s, raw);
    return s;
  }
  function deriveV11(raw, { level, levelCap } = {}) {
    const { mythic: m, path_state: p } = normalizeV11(raw);
    if (m.path_id === LEGEND) {
      const limits = legendLimits(p[LEGEND], m.mr, level);
      const reachable = !Number.isSafeInteger(levelCap) || limits.next_level == null || limits.next_level <= levelCap;
      return { ...limits, can_advance: m.enabled && m.mr < MAX_MR && reachable && m.ascension_ready };
    }
    if (m.path_id === ANGEL) {
      const limits = celestialLimits(p[ANGEL], m.mr, level);
      return { ...limits, next_level: LEVELS2[m.mr] ?? null, can_advance: m.enabled && m.mr < MAX_MR && !m.legend_renounced && m.ascension_ready && !limits.ascension_blocked };
    }
    if (m.path_id === INFERNAL) {
      const limits = infernalLimits(p[INFERNAL], m.mr, level);
      return { ...limits, mp_max: limits.mp_effective_max, next_level: LEVELS2[m.mr] ?? null, can_advance: m.enabled && m.mr < MAX_MR && !m.legend_renounced && m.ascension_ready && p[INFERNAL]?.fracture !== "backlash" };
    }
    if (m.path_id === LICH2) {
      const limits = lichLimits(p[LICH2], m.mr, level);
      return { ...limits, next_level: LEVELS2[m.mr] ?? null, can_advance: m.enabled && m.mr < MAX_MR && !m.legend_renounced && m.ascension_ready && !limits.ascension_blocked };
    }
    if (m.path_id === TRICKSTER) {
      const limits = tricksterLimits(p[TRICKSTER], m.mr, level);
      return { ...limits, next_level: LEVELS2[m.mr] ?? null, can_advance: m.enabled && m.mr < MAX_MR && !m.legend_renounced && m.ascension_ready && !limits.ascension_blocked };
    }
    if (m.path_id === DRAGON) {
      const limits = dragonLimits(p[DRAGON], m.mr, level);
      return { ...limits, next_level: LEVELS2[m.mr] ?? null, can_advance: m.enabled && m.mr < MAX_MR && !m.legend_renounced && m.ascension_ready && !limits.ascension_blocked };
    }
    return { mp_max: cap2(m.mr), recovery: "长休", phase: "未觉醒", next_level: LEVELS2[m.mr] ?? null, can_advance: false };
  }
  var RESULT = (state, effect = {}) => ({ state, effect });
  function transitionV11(raw, e) {
    const s = normalizeV11(raw), m = s.mythic;
    if (e.type === "set_enabled") {
      check7(typeof e.enabled === "boolean", "总开关无效");
      m.enabled = e.enabled;
      return RESULT(s);
    }
    if(e.type==="select_path"&&!m.path_id&&!m.legend_renounced&&e.path_id===DRAGON)m.enabled=true;
    check7(m.enabled, "神话系统尚未启用");
    if (["mark_ready", "advance"].includes(e.type) && Number.isSafeInteger(e.levelCap)) {
      const need = LEVELS2[m.mr];
      check7(Number.isSafeInteger(e.level) && e.level <= e.levelCap && (!need || need <= e.levelCap), "当前本体等级上限尚未开放该阶位");
    }
    if (m.path_id === LEGEND) return stepLegend(s, e);
    check7(!m.legend_renounced, "凡人传奇已放弃神话晋升");
    if (["end_combat", "long_rest", "renounce"].includes(e.type)) delete s.action_receipt;
    if (["start_combat", "end_combat", "long_rest", "renounce"].includes(e.type)) delete s.sword_prose;
    if (e.type === "select_path") {
      check7(!m.path_id && e.path_id===DRAGON, "仅能选择真龙化身");
      m.path_id = e.path_id;
      if (e.path_id === ANGEL && (e.route === "salvation" || e.route === "retribution")) {
        s.path_state[ANGEL] = { route: e.route };
      }
      return RESULT(normalizeV11(s));
    }
    if (m.path_id === ANGEL && !["mark_ready", "advance", "renounce"].includes(e.type)) return stepCelestial(s, e);
    if (m.path_id === INFERNAL && !["mark_ready", "advance", "renounce"].includes(e.type)) return stepInfernal(s, e);
    if (m.path_id === LICH2 && !["mark_ready", "advance", "renounce"].includes(e.type)) return stepLich(s, e);
    if (m.path_id === TRICKSTER && !["mark_ready", "advance", "renounce"].includes(e.type)) return stepTrickster(s, e);
    if (m.path_id === DRAGON && !["mark_ready", "advance", "renounce"].includes(e.type)) return stepDragon(s, e);
    const mr = m.mr;
    if (e.type === "mark_ready") {
      check7(mr < MAX_MR && m.path_id && Number.isInteger(e.level) && e.level >= LEVELS2[mr] && e.dmConfirmed === true && s.path_state[DRAGON]?.fracture?.state !== "severe", "未满足等级、剧情或裂痕门槛");
      m.ascension_ready = true;
    } else if (e.type === "advance") {
      check7(deriveV11(s).can_advance && Number.isInteger(e.level) && e.level >= LEVELS2[mr] && m.path_id, "未满足晋升门槛");
      if (m.path_id === LICH2) requireLichAdvance(s);
      m.mr++;
      m.mp_current += cap2(m.mr) - cap2(mr);
      m.ascension_ready = false;
      const ca = s.path_state[ANGEL];
      if (m.path_id === ANGEL && ca) {
        if (m.mr === 1 && ca.sanctuary.level < 1) ca.sanctuary.level = 1;
        if (m.mr === 3) ca.long_rest_locks.astral_salvation = 1;
        if (m.mr === 5) ca.long_rest_locks.dawn_of_light = 1;
      }
      const inf = s.path_state[INFERNAL];
      if (m.path_id === INFERNAL && inf) {
        if (m.mr === 4) inf.court_state = "expanded";
        if (m.mr === 5) inf.long_rest_locks = { decree_of_hellfire: 1 };
      }
      const lich = s.path_state[LICH2];
      if (m.path_id === LICH2 && lich) {
        if (m.mr === 3) {
          lich.lieutenant.status = "awaiting";
          lich.lieutenant.slot_cap = 2;
        }
        if (m.mr === 4) {
          lich.aura_state = "expanded";
          lich.lieutenant.slot_cap = 3;
          lich.long_rest_locks.deathlord_high_codex = 1;
        }
        if (m.mr === 5) {
          lich.lieutenant.slot_cap = 4;
          lich.long_rest_locks.absolute_death = 1;
        }
      }
      const tr = s.path_state[TRICKSTER];
      if (m.path_id === TRICKSTER && tr) {
        if (m.mr === 3) {
          tr.flip_coin_remaining = 1;
        }
        if (m.mr === 4) {
          tr.theater_state = "expanded";
        }
        if (m.mr === 5) {
          tr.long_rest_locks = { trick_fate: 1 };
        }
      }
      const dg = s.path_state[DRAGON];
      if (m.path_id === DRAGON && dg) {
        dg.resources.resistance_left = Math.min(DRAGON_LR_MAX[m.mr], (dg.resources.resistance_left ?? 0) + Math.max(0, DRAGON_LR_MAX[m.mr] - DRAGON_LR_MAX[mr]));
        if (s.combat_state?.dragon) s.combat_state.dragon.legendary_points = Math.min(DRAGON_LA_MAX[m.mr], (s.combat_state.dragon.legendary_points ?? 0) + Math.max(0, DRAGON_LA_MAX[m.mr] - DRAGON_LA_MAX[mr]));
        if (m.mr === 5) {
          dg.resources.ultimate_breath_left = 1;
          dg.resources.mythic_phase_left = 1;
        }
      }
    } else if (e.type === "renounce") {
      if(mr>=3) throw Error("请在独立凡人传奇面板预览并完成转入。");
      check7(e.confirmed === true, "须确认放弃火花");
      const next=createV11(true);next.path_state=structuredClone(s.path_state);if(s.story_state)next.story_state=s.story_state;return RESULT(next,{legend:false});
    } else throw new RangeError("未知神话操作");
    return RESULT(s);
  }

  // mythic-assets:generated-assets
  var mythicImages = {"true_dragon_incarnation":{"emblem":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_icon5_ancient_v1.webp","icons":["https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_icon1_scales_v1.webp","https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_icon2_wings_v1.webp","https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_icon3_presence_v1.webp","https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_icon4_lair_v1.webp","https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_icon5_ancient_v1.webp"],"routes":{"platinum":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_emblem_platinum_v3.webp","chromatic":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_emblem_chromatic_v1.webp","ruby":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_emblem_ruby_v6_final.webp"}}};

  // BG3_DRAGON_NAI_ART_V3 - original 35 supplied NAI assets; local static CDN only.
  var dragonArtURL = Object.freeze({"routes.platinum":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_emblem_platinum_v3.webp","routes.chromatic":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_emblem_chromatic_v1.webp","routes.ruby":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_emblem_ruby_v6_final.webp","ranks.1":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_icon1_scales_v1.webp","ranks.2":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_icon2_wings_v1.webp","ranks.3":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_icon3_presence_v1.webp","ranks.4":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_icon4_lair_v1.webp","ranks.5":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_icon5_ancient_v1.webp","lairs.platinum.dormant":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_lair_platinum_1_dormant_v2.webp","lairs.platinum.stirring":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_lair_platinum_2_stirring_v1.webp","lairs.platinum.awakened":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_lair_platinum_3_awakened_v2.webp","lairs.platinum.ascendant":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_lair_platinum_4_ascendant_v3.webp","lairs.chromatic.dormant":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_lair_chromatic_1_dormant_v1.webp","lairs.chromatic.stirring":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_lair_chromatic_2_stirring_v1.webp","lairs.chromatic.awakened":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_lair_chromatic_3_awakened_v1.webp","lairs.chromatic.ascendant":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_lair_chromatic_4_ascendant_v2.webp","lairs.ruby.dormant":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_lair_ruby_1_dormant_v1.webp","lairs.ruby.stirring":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_lair_ruby_2_stirring_v1.webp","lairs.ruby.awakened":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_lair_ruby_3_awakened_v1.webp","lairs.ruby.ascendant":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_lair_ruby_4_ascendant_v1.webp","skills.platinum.exclusive_label":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_skill_platinum_gift_gilt_v2.webp","skills.platinum.mythic_phase_name":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_skill_platinum_radiance_gilt_v1.webp","skills.platinum.ultimate_name":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_skill_platinum_breath_gilt_v1.webp","skills.chromatic.exclusive_label":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_skill_chromatic_tribute_gilt_v2.webp","skills.chromatic.mythic_phase_name":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_skill_chromatic_wrath_gilt_v1.webp","skills.chromatic.ultimate_name":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_skill_chromatic_fivefold_breath_gilt_v6.webp","skills.ruby.exclusive_label":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_skill_ruby_sight_gilt_v1.webp","skills.ruby.mythic_phase_name":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_skill_ruby_echoes_gilt_v1.webp","skills.ruby.ultimate_name":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_skill_ruby_singularity_gilt_v1.webp","systems.hoard":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_sys_hoard_gilt_v1.webp","systems.treasure_sense":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_sys_treasure_sense_gilt_v1.webp","systems.lair_projection":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_sys_lair_projection_gilt_v1.webp","systems.blood_molt":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_sys_blood_molt_gilt_v1.webp","systems.breath":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_sys_breath_gilt_v1.webp","systems.dragon_form":"https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@a75ae86c85d6d0aac21357c58bb0b5ef2b2ad5e8/workshop/mods/bg3-dragon/3.0.0/art/dragon_sys_dragon_form_gilt_v1.webp"});
  var dragonArtLabels = Object.freeze({"routes.platinum":"白金龙","routes.chromatic":"五色龙","routes.ruby":"红宝石龙","ranks.1":"龙鳞","ranks.2":"龙翼","ranks.3":"龙威","ranks.4":"巢穴","ranks.5":"古龙","lairs.platinum.dormant":"白金龙 · 沉眠","lairs.platinum.stirring":"白金龙 · 萌动","lairs.platinum.awakened":"白金龙 · 觉醒","lairs.platinum.ascendant":"白金龙 · 超凡","lairs.chromatic.dormant":"五色龙 · 沉眠","lairs.chromatic.stirring":"五色龙 · 萌动","lairs.chromatic.awakened":"五色龙 · 觉醒","lairs.chromatic.ascendant":"五色龙 · 超凡","lairs.ruby.dormant":"红宝石龙 · 沉眠","lairs.ruby.stirring":"红宝石龙 · 萌动","lairs.ruby.awakened":"红宝石龙 · 觉醒","lairs.ruby.ascendant":"红宝石龙 · 超凡","skills.platinum.exclusive_label":"龙之赠礼","skills.platinum.mythic_phase_name":"白金光辉","skills.platinum.ultimate_name":"巴哈姆特的吐息","skills.chromatic.exclusive_label":"臣服与贡品","skills.chromatic.mythic_phase_name":"龙后的愤怒","skills.chromatic.ultimate_name":"五首吐息","skills.ruby.exclusive_label":"龙视","skills.ruby.mythic_phase_name":"多元回响","skills.ruby.ultimate_name":"萨迪沃的奇点","systems.hoard":"龙之宝藏","systems.treasure_sense":"宝藏感知","systems.lair_projection":"巢穴投影","systems.blood_molt":"龙血蜕变","systems.breath":"龙息","systems.dragon_form":"龙形变身"});
  var dragonArtAllowedSet = new Set(Object.values(dragonArtURL));
  function dragonArtAllowed(src) { return typeof src === "string" && (dragonArtAllowedSet.has(src) || src.startsWith("data:image/webp;base64,")); }
  function dragonArtImg(parent,key,cls="dg-art-icon",before=false) {
    const src=dragonArtURL[key];
    if(!parent||!src) return null;
    const img=parent.ownerDocument.createElement("img");
    img.className=cls; img.alt=dragonArtLabels[key]||""; img.src=src; img.dataset.dragonArt=key;
    img.draggable=false; img.decoding="async";
    if(cls!=="dg-art-lair") img.loading="lazy";
    if(before) parent.prepend(img); else parent.append(img);
    return img;
  }
  function dragonArtCaption(parent,key,text) {
    const row=parent.ownerDocument.createElement("div"); row.className="dg-art-caption";
    dragonArtImg(row,key); const label=parent.ownerDocument.createElement("span"); label.textContent=text; row.append(label); parent.append(row);
    return row;
  }

  // src/ui/dragon.mjs
  var id = DRAGON;
  var activeTab = "overview";
  var previewRoute = "platinum";
  function renderDragonHero({ doc, el, state, ranks: ranks3, seal, level }) {
    const s = state.v11 ?? normalizeV11({ mythic: { enabled: true, path_id: id, mr: state.阶位, mp_current: state.神话之力?.剩余 ?? 0 } });
    const m = s.mythic;
    const p = s.path_state[id] ?? {};
    const d = dragonLimits(p, m.mr, level);
    const mr = m.mr;
    const rm = p.route ? DRAGON_ROUTES[p.route] : null;
    const formObj = DRAGON_FORMS[p.form] ?? DRAGON_FORMS.original;
    const hero = el("header", "dg-banner");
    if (p.route) hero.dataset.route = p.route;
    const inner = el("div", "dg-banner-inner");
    hero.append(inner);
    const medal = el("div", "dg-medal");
    const routeSrc = mythicImages.true_dragon_incarnation?.routes?.[p.route] ?? mythicImages.true_dragon_incarnation?.emblem;
    if (dragonArtAllowed(routeSrc)) {
      const img = doc.createElement("img");
      img.className = "dg-medal-img";
      img.src = routeSrc;
      img.alt = rm ? `${rm.name}泥金塔罗立绘` : "真龙化身泥金塔罗立绘";
      img.dataset.dragonArt = p.route ? "routes."+p.route : "ranks.5";
      img.draggable = false;
      img.decoding = "async";
      medal.append(img);
    } else if (seal) medal.append(seal);
    else {
      const svgNS = "http://www.w3.org/2000/svg";
      const sg = doc.createElementNS(svgNS, "svg");
      sg.setAttribute("viewBox", "0 0 64 64");
      sg.setAttribute("width", "46");
      sg.setAttribute("height", "46");
      sg.setAttribute("fill", "none");
      sg.setAttribute("stroke", "currentColor");
      sg.setAttribute("stroke-width", "1.8");
      sg.style.color = "var(--dg-gold)";
      for (const [tag, attrs2] of [
        ["polygon", { points: "32,4 58,32 32,60 6,32" }],
        ["polygon", { points: "32,14 48,32 32,50 16,32" }],
        ["ellipse", { cx: "32", cy: "32", rx: "5", ry: "13", fill: "currentColor", "fill-opacity": "0.35" }],
        ["circle", { cx: "32", cy: "32", r: "2.2", fill: "currentColor" }]
      ]) {
        const node = doc.createElementNS(svgNS, tag);
        for (const [k, v] of Object.entries(attrs2)) node.setAttribute(k, v);
        sg.append(node);
      }
      medal.append(sg);
    }
    inner.append(medal);
    const main = el("div", "dg-banner-main");
    const top = el("div", "dg-banner-top");
    top.append(
      el("span", "dg-eyebrow", rm ? `真龙化身 · ${rm.name}（${rm.deity}）` : "真龙化身 · 待选路线"),
      el("span", "dg-rank-seal", mr > 0 ? `神话 ${ranks3[mr]} 阶 · ${d.phase}` : "未觉醒")
    );
    main.append(top);
    main.append(el("h2", "dg-banner-title", "真龙化身"));
    const pills = el("div", "dg-pills");
    if (Number.isInteger(level)) pills.append(el("span", "dg-pill", `${level} 级`));
    pills.append(el("span", "dg-pill dg-pill-lit", `形态：${formObj.name}`));
    if(d.fly_speed)pills.append(el("span","dg-pill",p.wings_exposed?"飞行能力 "+d.fly_speed+" 尺（双翼展开）":"飞行能力 "+d.fly_speed+" 尺（双翼未显露）"));
    if (d.blindsight) pills.append(el("span", "dg-pill", `盲视 ${d.blindsight} 尺`));
    pills.append(el("span", "dg-pill", `宝库：${DRAGON_HOARD_STAGES[d.hoard_stage].name}`));
    if (d.legendary_resistance_max) pills.append(el("span", "dg-pill dg-pill-lit", `传奇抗性 ${p.resources?.resistance_left ?? d.legendary_resistance_max}/${d.legendary_resistance_max}`));
    if (d.legendary_actions_max) pills.append(el("span", "dg-pill dg-pill-lit", `传奇行动 ${s.combat_state?.dragon?.legendary_points ?? d.legendary_actions_max}/${d.legendary_actions_max}`));
    main.append(pills);
    const foot = el("div", "dg-banner-foot");
    const rail = el("div", "dg-rail");
    for (let i = 1; i <= 5; i++) {
      const rankNode = el("span", "dg-step dg-art-rank" + (i <= mr ? " is-lit" : "") + (i === mr ? " is-now" : ""));
      dragonArtImg(rankNode,"ranks."+i,"dg-art-rank-img");
      rankNode.append(el("span","dg-art-rank-number",ranks3[i]));
      rankNode.title=dragonArtLabels["ranks."+i];
      rail.append(rankNode);
    }
    const pool = el("div", "dg-pool");
    pool.append(
      el("span", "dg-pool-text", `神话之力 ${m.mp_current}/${d.mp_max}`),
      el("span", "dg-pool-rec", d.recovery)
    );
    foot.append(rail, pool);
    main.append(foot);
    inner.append(main);
    return hero;
  }
  var dragonCss = `

#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-art-heading{display:flex;align-items:center;gap:9px;line-height:1.35}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-art-icon{width:46px;height:46px;object-fit:contain;display:block;flex:none;border-radius:3px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-art-entry{width:min(170px,60%);height:auto;display:block;margin:.2rem auto;border:1px solid var(--dg-gold-line);border-radius:3px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-step.dg-art-rank{width:38px;height:auto;min-height:42px;display:flex;flex-direction:column;gap:2px;padding:2px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-art-rank-img{width:32px;height:32px;object-fit:contain;opacity:.45}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-step.is-lit .dg-art-rank-img{opacity:1}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-art-rank-number{font-size:11px;line-height:1.1}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-art-lair{width:100%;max-height:480px;object-fit:contain;height:auto;display:block;background:var(--dg-bg);border:1px solid var(--dg-gold-line);border-radius:3px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] button:has(.dg-art-act){display:inline-flex;gap:6px;align-items:center;text-align:left;white-space:normal}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-art-act{width:33px;height:33px;object-fit:contain;display:block;flex:none}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-art-caption{display:flex;gap:9px;align-items:center;color:var(--dg-muted);font-size:12.5px;line-height:1.45;overflow-wrap:anywhere}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"]{
  --dg-bg:#111319;--dg-surface:#191c25;--dg-surface-hi:#222733;--dg-ink:#f2ede4;--dg-muted:#adb2bf;
  --dg-accent:#d9b56e;--dg-accent-soft:rgba(217,181,110,.15);--dg-gold:#d9b56e;--dg-gold-line:rgba(217,181,110,.36);
  --dg-line:rgba(164,172,188,.24);--dg-btn-ink:#16130c;
  background:radial-gradient(ellipse 80% 42% at 50% 0%,rgba(217,181,110,.14),transparent 65%),var(--dg-bg);
  border:1.5px solid var(--dg-gold-line);border-radius:4px;
}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"][data-theme="parchment"]{
  --dg-bg:#f7f2e7;--dg-surface:#fffdf7;--dg-surface-hi:#eee6d6;--dg-ink:#242529;--dg-muted:#5c5d63;
  --dg-accent:#6e4c1e;--dg-accent-soft:rgba(110,76,30,.10);--dg-gold:#6e4c1e;--dg-gold-line:rgba(126,94,46,.36);
  --dg-line:rgba(104,100,92,.26);--dg-btn-ink:#fffdf7;
  background:var(--dg-bg);
}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-banner[data-route="chromatic"]{--dg-gold:#e08a62;--dg-gold-line:rgba(224,138,98,.42);--dg-accent-soft:rgba(216,102,85,.15)}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-banner[data-route="ruby"]{--dg-gold:#d97aa0;--dg-gold-line:rgba(217,122,160,.42);--dg-accent-soft:rgba(217,76,122,.15)}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .mp-body{padding:16px 20px 22px;gap:12px}
@media(max-width:560px){#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .mp-body{padding:12px}}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-banner-inner{display:grid;grid-template-columns:86px minmax(0,1fr);gap:14px;align-items:center}
@media(max-width:540px){#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-banner-inner{grid-template-columns:minmax(0,1fr);justify-items:center;text-align:center}}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-medal{width:84px;height:122px;border-radius:8px;border:1.5px solid var(--dg-gold-line);display:grid;place-items:center;background:var(--dg-surface);overflow:hidden}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-medal-img{width:100%;height:100%;object-fit:cover;display:block}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-route-thumb{width:100%;max-width:170px;aspect-ratio:832/1216;border-radius:4px;border:1px solid var(--dg-gold-line);object-fit:cover;display:block;margin:0 auto 4px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-banner-main{display:grid;gap:7px;min-width:0;width:100%}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-banner-top{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-eyebrow{font-size:11.5px;letter-spacing:.12em;color:var(--dg-gold);font-weight:600}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-rank-seal{font-size:12px;color:var(--dg-gold);padding:3px 9px;border:1px solid var(--dg-gold-line);border-radius:2px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-banner-title{margin:0;font:700 25px/1.15 Georgia,"Songti SC",serif;color:var(--dg-ink);letter-spacing:.08em}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-pills{display:flex;flex-wrap:wrap;gap:6px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-pill{font-size:11.5px;padding:2px 8px;border:1px solid var(--dg-line);border-radius:2px;color:var(--dg-muted);background:var(--dg-surface)}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-pill-lit{border-color:var(--dg-gold-line);background:var(--dg-accent-soft);color:var(--dg-gold);font-weight:600}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-banner-foot{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding-top:6px;border-top:1px solid var(--dg-line)}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-rail{display:flex;gap:6px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-step{display:grid;place-items:center;width:23px;height:23px;border:1px solid var(--dg-line);font-size:11.5px;color:var(--dg-muted)}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-step.is-lit{border-color:var(--dg-gold-line);color:var(--dg-gold)}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-step.is-now{background:var(--dg-accent);color:var(--dg-btn-ink);border-color:var(--dg-accent);font-weight:700}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-pool{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-pool-text{color:var(--dg-ink);font-weight:700}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-pool-rec{color:var(--dg-gold)}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;border-top:1px solid var(--dg-line);border-bottom:1px solid var(--dg-gold-line)}
@media(max-width:580px){#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-tabs{grid-template-columns:repeat(3,minmax(0,1fr))}}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-tab{min-height:36px;padding:6px 4px;border:none;border-bottom:2px solid transparent;background:transparent;color:var(--dg-muted);cursor:pointer;font-size:12.5px;font-weight:600}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-tab[aria-selected="true"]{color:var(--dg-gold);border-bottom-color:var(--dg-gold);background:var(--dg-accent-soft)}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-folio{display:grid;gap:12px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-folio[hidden]{display:none}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-box{display:grid;gap:10px;padding:14px;border-radius:3px;border:1px solid var(--dg-line);background:linear-gradient(175deg,var(--dg-surface-hi),var(--dg-surface))}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-box-head{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:6px 10px;padding-bottom:7px;border-bottom:1px solid var(--dg-line)}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-box h3{margin:0;font-size:15px;color:var(--dg-gold)}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-sub{margin:0;font-size:12.5px;line-height:1.58;color:var(--dg-muted);overflow-wrap:anywhere}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
@media(max-width:640px){#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-grid,#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-grid-3{grid-template-columns:minmax(0,1fr)}}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-card{display:grid;gap:6px;padding:11px;border-radius:3px;border:1px solid var(--dg-line);background:var(--dg-bg);overflow-wrap:anywhere}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-card[data-selected="true"]{border-color:var(--dg-gold);box-shadow:inset 3px 0 0 var(--dg-gold)}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-tag{font-size:11px;padding:2px 7px;border:1px solid var(--dg-gold-line);color:var(--dg-gold);border-radius:2px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-btn{min-height:34px;padding:5px 12px;border-radius:3px;border:1px solid var(--dg-gold-line);background:var(--dg-surface);color:var(--dg-ink);font-size:12.5px;font-weight:600;cursor:pointer}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-btn-primary{background:var(--dg-accent);color:var(--dg-btn-ink);border-color:var(--dg-accent);font-weight:700}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-input,#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-select{min-height:34px;padding:5px 10px;border-radius:3px;border:1px solid var(--dg-line);background:var(--dg-bg);color:var(--dg-ink);font-size:12.5px;flex:1 1 130px;min-width:0}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-more{border:1px dashed var(--dg-line);padding:6px 10px;border-radius:3px;font-size:12px;color:var(--dg-muted)}
#bg3-mythic-panel[data-mythic-path="true_dragon_incarnation"] .dg-more summary{cursor:pointer;color:var(--dg-gold)}
`;

  function dragonInventoryRefs(floor) {
    const team=[["pc",floor?.主角??{}],...Object.entries(floor?.同伴档案??{}).filter(([,v])=>v?.位置==="在队")],out=[],seen=new Set();
    for(const [owner,a] of team){const bag=Array.isArray(a.关键物品)?a.关键物品:[],worn=Object.values(a.穿戴??{});
    for (const [i,row] of [...bag,...worn].entries()) {
      if(!row||typeof row!=='object')continue;
      const name=String(row.名称??row.物品名称??row.name??"").trim();
      if(!name||name==="无"||name==="未装备"||row.数量===0)continue;
      const live=typeof row.实例ID==='string'&&row.实例ID.trim();
      let hash=2166136261;for(const c of JSON.stringify([name,row.目录ID??"",row.来源??"",row.装备定义??""]))hash=Math.imul(hash^c.charCodeAt(0),16777619);
      if(owner!=="pc")for(const ch of owner)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
      const id=live?row.实例ID.trim():"legacy-ref:"+((hash>>>0).toString(16));
      if(seen.has(id))continue;seen.add(id);
      out.push({id,name,item:structuredClone(row),owner,live:!!live,location:i<bag.length?"bag":"equipped"});
    }}return out;
  }
  function validateDragonInventory(floor,previous,next) {
    const old=previous?.path_state?.[DRAGON]?.lair?.treasures??[],p=next?.path_state?.[DRAGON];
    if(next?.mythic?.path_id!==DRAGON||!p)return;
    const refs=dragonInventoryRefs(floor), seen=new Set();
    for (const t of p.lair.treasures) {
      if(seen.has(t.instance_id))throw Error("重复藏品实例");seen.add(t.instance_id);
      const before=old.find(x=>x.instance_id===t.instance_id);
      if(!before){
        const ref=refs.find(x=>x.id===t.instance_id);
        if(!ref)throw Error("藏品必须对应当前主角或在队同伴的实际持有物品实例。");
        if(ref.name!==t.name)throw Error("物品名称和实际实例不一致。");
        const known=Number(ref.item.价值);
        if(t.market_gp!=null&&(!Number.isFinite(known)||known<0||known!==t.market_gp))throw Error("估值没有实际物品价格依据。");
        if(t.location==="vault")throw Error("本接口仅支持随身或展示登记，不能伪造入库转移。");
      }else if(before.location!=="vault"&&t.location==="vault")throw Error("本接口仅支持随身或展示登记，不能伪造入库转移。");
    }
  }
  function applyDragonFloor(floor,prev,next) {
    const p=next?.path_state?.[DRAGON],old=prev?.path_state?.[DRAGON],a=floor?.主角;
    validateDragonInventory(floor,prev,next);
    let out={...floor,拓展:{...floor?.拓展,神话道途:next}};
    const active=next?.mythic?.enabled&&next.mythic.path_id===DRAGON;
    if(active&&p&&old&&a?.生命值&&p.form==="dragon"&&!p.resources.shift_thp_available&&(
      old.resources?.shift_thp_available!==false||p.resources.last_shift_grant&&p.resources.last_shift_grant!==(old.resources?.last_shift_grant||""))){
      if(floor?.当前遭遇?.战斗中||win.BG3LocalCombatHost?.locksNative?.())throw Error("本地战斗中请使用战斗栏变形，避免重复结算。");
      const amount=dragonLimits(p,next.mythic.mr,a.等级).shift_thp;
      if(amount)out={...out,主角:{...a,生命值:{...a.生命值,临时:Math.max(Number(a.生命值.临时)||0,amount)}}};
    }
    return out;
  }
  function dragonConfig(floor){
    const raw=floor?.拓展?.神话道途,m=raw?.mythic;
    if(m?.enabled!==true||m.path_id!==DRAGON||m.mr<1||!raw.path_state?.[DRAGON]?.route)return null;
    const n=normalizeV11(raw),p=n.path_state[DRAGON],a=floor.主角??{},limits=dragonLimits(p,m.mr,a.等级);
    const actual=Number(a.熟练加值),pb=Number.isInteger(actual)&&actual>0?actual:limits.pb;
    const high=Math.max(-5,...["力量","敏捷","体质","智力","感知","魅力"].map(k=>Number.isFinite(Number(a.六维属性?.[k]))?Math.floor((Number(a.六维属性[k])-10)/2):-5));
    const dc=Math.min(35,Math.max(8+pb+high,Number(a.法术豁免DC)||0)+limits.dc_bonus);
    const worn=a.穿戴??{},ids=new Set((p.lair.attuned??[]).map(x=>x.id)),att=(slot)=>typeof worn[slot]?.实例ID==="string"&&ids.has(worn[slot].实例ID),armor=worn.护甲,armorDef=armor?.装备定义??{},armorKnown=["轻甲","中甲","重甲","布甲"].includes(armorDef.armorType),shield=Object.values(worn).find(x=>x?.装备类型==="盾牌"||Number(x?.装备定义?.shieldAC)>0);const inRealLair=!!p.lair.site_name&&p.lair.site_name===""+(floor.世界与场景?.当前地点??"");return {owner:"pc",mr:m.mr,mp:m.mp_current,mp_max:limits.mp_max,pb,dc,attack:pb+high,...structuredClone(p),limits:{...limits,pb},combat:structuredClone(n.combat_state.dragon),attunedArmor:["护甲","头部","披风","项链","戒指1","戒指2","左戒指","右戒指","手套","靴子"].some(att),attunedWeapon:{attack:att("近战主手")||att("主手"),ranged:att("远程主手"),offhand:att("近战副手")||att("副手")},inRealLair,...(armorKnown?{armored:armorDef.armorType!=="布甲"}:!armor?{armored:false}:{}),...(shield?{shieldBonus:Number(shield.装备定义?.shieldAC)||2}:{})};
  }
  function prepareDragonShatter(floor,{confirmed=false}={}){
    const raw=floor?.拓展?.神话道途;
    check5(confirmed&&raw?.mythic?.enabled&&raw.mythic.path_id===DRAGON&&raw.mythic.mr>=3,"尚未满足转入凡人传奇条件");
    check5(!floor?.当前遭遇?.战斗中&&!win.BG3LocalCombatHost?.locksNative?.(),"先结束战斗");
    const n=normalizeV11(raw),p=n.path_state[DRAGON],refs=dragonInventoryRefs(floor);
    const unresolved=p.lair.treasures.filter(t=>t.location==='vault'&&!refs.some(x=>x.id===t.instance_id));
    if(unresolved.length)throw Error("先核对未能定位的旧藏品，不会销毁物品："+unresolved.map(t=>t.name).join("、"));
    if(p.lair.residents.some(r=>!r.location||r.location===p.lair.site_name))throw Error("请先为龙巢居民记录实际安全地点；现有关系仍保留");
    p.exit_snapshot={form:p.form,lair:structuredClone(p.lair),route_data:structuredClone(p.route_data),prepared:true};
    p.form="original";p.lair.projection=false;p.lair.traits=[];p.lair.attuned=[];
    return {...floor,拓展:{...floor.拓展,神话道途:n}};
  }
  function dragonPanelIntent(card,label){
    const doc=card.ownerDocument,host=doc.defaultView;
    if(host?.BG3LocalCombatHost?.locksNative?.())throw Error("请在本地战斗技能栏操作；不会在此重复耗费。");
    const input=doc.getElementById("send_textarea");if(!input)throw Error("当前没有可用的对话输入框。");
    const text="我打算使用"+label.replace(/（[^）]*）/g,"")+"，请选择合法目标并按当前实际动作、资源及豁免结算。若失败或放弃不扣费。";
    input.value=(input.value.trim()?input.value.trim()+"\n":"")+text;input.dispatchEvent(new host.Event("input",{bubbles:true}));
  }

  function dragonView() {
    return {
      render({ card, rawState, path, ranks: ranks3, floor, level, levelCap, el, button, preview, writable, workspace, encounter, dragonDesign }) {
        const s = normalizeV11(rawState, rawState?.mythic ? {} : { enabled: true });
        const m = s.mythic;
        const p = s.path_state[id] ?? {};
        const cb = s.combat_state?.dragon ?? {};
        const d = deriveV11(s, { level, levelCap });
        const mr = m.mr;
        const pb = d.pb;
        const live = writable && m.enabled;
        const add = (where, tag, cls, txt) => {
          const n = el(tag, cls, txt);
          where.append(n);
          return n;
        };
        const act = (where, label, evFnOrObj, primary = false) => {
          if (!live) return null;
          const b = button(label, () => {
            const ev = typeof evFnOrObj === "function" ? evFnOrObj() : evFnOrObj;
            if (!ev) return;
            if(["use_breath","apply_frightful_presence","spend_legendary_resistance","trigger_mythic_phase"].includes(ev.type)){dragonPanelIntent(card,label);return;}
            if(ev.type==="switch_form"&&encounter?.战斗中){dragonPanelIntent(card,label);return;}
            preview(transitionV11(s, ev).state, label);
          }, primary ? "dg-btn dg-btn-primary" : "dg-btn");
          where.append(b);
          return b;
        };
        if (m.path_id !== id) {
          const entry = add(card, "section", "dg-box");
          add(entry, "h3", "", path.name);
          dragonArtImg(entry,"ranks.5","dg-art-entry");
          add(entry, "p", "dg-sub", path.description);
          if (!m.path_id && !m.legend_renounced) {
            const row = add(entry, "div", "dg-actions");
            act(row, "选择真龙化身", { type: "select_path", path_id: id }, true);
          }
          return;
        }
        if (workspace) card.classList.remove("mp-box");
        if (!p.route) {
          const pickBox = add(card, "section", "dg-box");
          add(pickBox, "h3", "", "选择你的龙族路线（预览全部三条，确认前不写入）");
          add(pickBox, "p", "dg-sub", "无需龙族血统或向神明宣誓，保留原本种族、职业、信仰与关系。选定后永久决定路线天性、吐息与龙神关系。");
          const g3 = add(pickBox, "div", "dg-grid-3");
          const detailArea = add(pickBox, "div", "dg-card");
          const renderPreview = (rk) => {
            previewRoute = rk;
            const rObj = DRAGON_ROUTES[rk];
            detailArea.replaceChildren();
            add(detailArea, "strong", "", `${rObj.name} · ${rObj.deity}（${rObj.exclusive_label}）`);
            add(detailArea, "p", "dg-sub", `最先注意：${rObj.notice}`);
            add(detailArea, "p", "dg-sub", `战斗特长：${rObj.specialty}`);
            add(detailArea, "p", "dg-sub", rObj.summary);
            add(detailArea, "p", "dg-sub", `抗性：${rObj.resistances.join("、")}｜终极吐息：${rObj.ultimate_name}｜神话阶段：${rObj.mythic_phase_name}`);
            if (live) {
              const rRow = add(detailArea, "div", "dg-actions");
              act(rRow, `确认走「${rObj.name}」路线`, { type: "select_route", route: rk, confirmed: true }, true);
            }
            for (const cardNode of g3.children) cardNode.dataset.selected = String(cardNode.dataset.route === rk);
          };
          for (const rk of DRAGON_ROUTE_IDS) {
            const rObj = DRAGON_ROUTES[rk];
            const rc = add(g3, "div", "dg-card");
            rc.dataset.route = rk;
            const tSrc = mythicImages.true_dragon_incarnation?.routes?.[rk];
            if (dragonArtAllowed(tSrc)) {
              const thumb = card.ownerDocument.createElement("img");
              thumb.className = "dg-route-thumb";
              thumb.src = tSrc;
              thumb.alt = rObj.name;
              thumb.dataset.dragonArt = "routes."+rk;
              thumb.decoding = "async";
              thumb.draggable = false;
              rc.append(thumb);
            }
            add(rc, "strong", "", rObj.name);
            add(rc, "p", "dg-sub", rObj.gameplay);
            const pbBtn = button("预览路线", () => renderPreview(rk), "dg-btn");
            rc.append(pbBtn);
          }
          renderPreview(previewRoute);
          return;
        }
        if (!mr) {
          const box = add(card, "section", "dg-box");
          add(box, "h3", "", `真龙化身 · ${DRAGON_ROUTES[p.route].name} · 待觉醒`);
          dragonArtImg(box,"routes."+p.route,"dg-route-thumb");
          add(box, "p", "dg-sub", "已选定路线。达到 3 级并在安静营地达成自然共鸣后，确认即可晋升神话 Ⅰ 阶「龙鳞」。");
          const row = add(box, "div", "dg-actions");
          if (d.can_advance && level >= d.next_level) act(row, "觉醒神话 Ⅰ 阶 · 龙鳞", { type: "advance", level }, true);
          act(row, "放弃火花重选道途", { type: "renounce", confirmed: true });
          return;
        }
        const rm = DRAGON_ROUTES[p.route];
        const val = buildDragonHoardSummary(p);
        const tabDefs = [
          ["overview", "首页"],
          ["combat", "战斗栏"],
          ["lair", "龙巢与宝库"],
          ["route", rm.exclusive_label],
          ["mentor", "导师与进阶"]
        ];
        const tabBar = add(card, "nav", "dg-tabs");
        tabBar.setAttribute("role", "tablist");
        const folios = {};
        const btns = {};
        const selectTab = (key3) => {
          activeTab = key3;
          for (const [k] of tabDefs) {
            if (folios[k]) folios[k].hidden = k !== key3;
            if (btns[k]) btns[k].setAttribute("aria-selected", String(k === key3));
          }
        };
        for (const [k, label] of tabDefs) {
          const b = add(tabBar, "button", "dg-tab", label);
          b.type = "button";
          b.setAttribute("role", "tab");
          b.onclick = () => selectTab(k);
          btns[k] = b;
        }
        const fOver = add(card, "div", "dg-folio");
        folios.overview = fOver;
        const formBox = add(fOver, "section", "dg-box");
        const fh = add(formBox, "div", "dg-box-head");
        dragonArtImg(add(fh, "h3", "dg-art-heading", "龙躯形态切换（非战自由 · 战内附赠 · 0 MP）"),"systems.dragon_form","dg-art-icon",true);
        add(fh, "span", "dg-tag", d.creature_type);
        const fg = add(formBox, "div", "dg-grid");
        for (const fm of Object.values(DRAGON_FORMS)) {
          if (fm.id === "half" && mr < 2) continue;
          if (fm.id === "dragon" && mr < 3) continue;
          if (fm.id === "shifted" && mr < 5) continue;
          const on = p.form === fm.id;
          const c = add(fg, "div", "dg-card");
          c.dataset.selected = String(on);
          add(c, "strong", "", fm.name);
          add(c, "p", "dg-sub", fm.desc);
          if(fm.id === "dragon") dragonArtCaption(c,"systems.blood_molt","龙血蜕变 · 每次休整后首次化为真龙时获得 "+d.shift_thp+" 临时生命（"+(p.resources?.shift_thp_available?"可用":"已触发")+"）");
          if (live && !on) act(c, `切换为${fm.name}`, { type: "switch_form", form: fm.id, level }, true);
        }
        if(mr>=2&&p.form!=="dragon")act(formBox,p.wings_exposed?"收起龙翼":"展开龙翼",{type:"toggle_wings",active:!p.wings_exposed});
        const sumBox = add(fOver, "section", "dg-box");
        add(sumBox, "h3", "", `核心数值 · 神话 ${ranks3[mr]} 阶（${d.phase}）`);
        add(sumBox, "p", "dg-sub", `基础吐息：${d.breath_dice}（${d.breath_range} 尺锥形，1 MP，不可法术反制）｜神话之力：${m.mp_current}/${d.mp_max}（${d.recovery}）｜飞行能力：${d.fly_speed || 0} 尺${p.wings_exposed?"（双翼展开）":"（双翼未显露）"}｜盲视：${d.blindsight || 0} 尺｜触及加值：+${d.reach_bonus} 尺。`);
        if (p.route === "chromatic" && mr < 4) {
          const resRow = add(sumBox, "div", "dg-actions");
          add(resRow, "span", "dg-sub", `五色抗性（最多 2 项）：${(p.resist_choices ?? []).map((k) => CHROMATIC_ELEMENTS[k]?.name).join("、") || "未选"}`);
          for (const elObj of Object.values(CHROMATIC_ELEMENTS)) {
            const picked = (p.resist_choices ?? []).includes(elObj.id);
            act(resRow, (picked ? "✓ " : "") + elObj.name, () => {
              const next = new Set(p.resist_choices ?? []);
              if (next.has(elObj.id)) next.delete(elObj.id);
              else if (next.size < 2) next.add(elObj.id);
              else return null;
              return { type: "set_resist_choices", elements: [...next] };
            }, picked);
          }
        }
        const fComb = add(card, "div", "dg-folio");
        folios.combat = fComb;
        const bBox = add(fComb, "section", "dg-box");
        dragonArtImg(add(bBox, "h3", "dg-art-heading", "吐息与天生武器"),"systems.breath","dg-art-icon",true);
        const bRow = add(bBox, "div", "dg-actions");
        act(bRow, `喷吐基础吐息（${d.breath_dice} · 1 MP）`, { type: "use_breath", kind: "base" }, true);
        act(bRow, "附赠吐息（2 MP）", { type: "use_breath", kind: "bonus" });
        if (p.route === "platinum" && mr >= 3) act(bRow, "麻痹吐息（2 MP）", { type: "use_breath", kind: "paralyze" });
        if (mr >= 5 && (p.resources?.ultimate_breath_left ?? 0) > 0) {
          dragonArtImg(act(bRow, `${rm.ultimate_name}（3 MP · 长休）`, { type: "use_breath", kind: "ultimate" }, true),"skills."+p.route+".ultimate_name","dg-art-act",true);
        } else if(mr >= 5) {
          dragonArtCaption(bBox,"skills."+p.route+".ultimate_name",rm.ultimate_name+" · 本次长休已使用");
        }
        if (mr >= 3) act(bRow, `龙威（${d.fright_range} 尺 · 1 MP）`, { type: "apply_frightful_presence", save_failed: false });
        const wMore = add(bBox, "details", "dg-more");
        add(wMore, "summary", "", "查看天生武器与宝石吐息表");
        for (const nw of Object.values(DRAGON_NATURAL_WEAPONS)) {
          if (mr >= nw.min_mr) add(wMore, "p", "dg-sub", `· ${nw.name}：${nw.dice[Math.min(5, mr)]} ${nw.dmgType}（${nw.note}）`);
        }
        if (p.route === "ruby") {
          for (const gm of Object.values(RUBY_GEMS)) {
            if (mr >= gm.min_mr) add(wMore, "p", "dg-sub", `· ${gm.name}吐息（${gm.type}/${gm.save}豁）：${gm.effect}`);
          }
        }
        const lBox = add(fComb, "section", "dg-box");
        add(lBox, "h3", "", "传奇资源与神话阶段");
        add(lBox, "p", "dg-sub", `传奇抗性：${p.resources?.resistance_left ?? 0}/${d.legendary_resistance_max}（仅长休）｜传奇行动：${cb.legendary_points ?? 0}/${d.legendary_actions_max}｜投影：${p.lair?.projection ? `已展开（${d.projection_radius} 尺）` : "未展开"}。`);
        const lRow = add(lBox, "div", "dg-actions");
        if (d.legendary_resistance_max > 0) act(lRow, "消耗 1 次传奇抗性", { type: "spend_legendary_resistance" });
        if (d.projection_radius > 0) {
          dragonArtImg(act(lRow, p.lair?.projection ? "收起巢穴投影" : "展开巢穴投影", { type: "toggle_projection", active: !p.lair?.projection }),"systems.lair_projection","dg-art-act",true);
        }
        if (mr >= 5 && (p.resources?.mythic_phase_left ?? 0) > 0) {
          dragonArtImg(act(lRow, `触发神话阶段 · ${rm.mythic_phase_name}`, { type: "trigger_mythic_phase", event_id: "manual_" + Date.now().toString(36) }, true),"skills."+p.route+".mythic_phase_name","dg-art-act",true);
        } else if(mr >= 5) {
          dragonArtCaption(lBox,"skills."+p.route+".mythic_phase_name",rm.mythic_phase_name+" · 本次长休已使用");
        }
        const fLair = add(card, "div", "dg-folio");
        folios.lair = fLair;
        if(live&&dragonDesign){for(const mode of ["collect","grow","resident","region"])(globalThis.BG3DragonAi??globalThis.window?.parent?.BG3DragonAi)?.renderPanel(fLair,mode,dragonDesign); }
        const hBox = add(fLair, "section", "dg-box");
        const hh = add(hBox, "div", "dg-box-head");
        dragonArtImg(add(hh, "h3", "dg-art-heading", `${p.lair?.site_name || "私人龙巢"} · 宝库「${DRAGON_HOARD_STAGES[d.hoard_stage].name}」`),"systems.hoard","dg-art-icon",true);
        add(hh, "span", "dg-tag", `估值 ${val.totalGp} gp · ${val.distinctOwned} 件藏品`);
        dragonArtImg(hBox,"lairs."+p.route+"."+d.hoard_stage,"dg-art-lair");
        add(hBox, "p", "dg-sub", DRAGON_HOARD_STAGES[d.hoard_stage].benefit);
        const nextStageIdx = DRAGON_HOARD_ORDER.indexOf(d.hoard_stage) + 1;
        const capIdx = DRAGON_HOARD_ORDER.indexOf(d.hoard_cap_stage);
        if (nextStageIdx <= capIdx) {
          const ns = DRAGON_HOARD_STAGES[DRAGON_HOARD_ORDER[nextStageIdx]];
          const canGo = val.canUnlock[ns.id];
          add(hBox, "p", "dg-sub", `下一宝库「${ns.name}」：需 ${ns.wealth_gp} gp 或「${ns.story_req}」。`);
          if (live && canGo) act(hBox, `开启「${ns.name}」宝库`, { type: "advance_hoard_stage", stage: ns.id }, true);
        }
        const tBox = add(fLair, "section", "dg-box");
        add(tBox, "h3", "", `藏品列表（${(p.lair?.treasures ?? []).length} 件 · 随真实长休自动成长）`);
        for (const tr of p.lair?.treasures ?? []) {
          const tc = add(tBox, "div", "dg-card");
          add(tc, "strong", "", `${tr.name}${tr.growing ? ` · 成长 ${tr.growth_stage + 1}/4` : ""}${tr.location === "portable" ? " · 随身" : ""}`);
          add(tc, "p", "dg-sub", tr.effect_summary || tr.basis || "已入库收藏，保留唯一实例 ID。");
          if (live) {
            const rRow = add(tc, "div", "dg-actions");
            act(rRow,"移除收藏登记（不删除实物）",{type:"remove_treasure",instance_id:tr.instance_id});
          }
        }
        if (live) {
          const addRow = add(tBox, "div", "dg-actions");
          const options=dragonInventoryRefs(floor);
          const choose=add(addRow,"select","dg-input");
          for(const ref of options){const o=add(choose,"option","",ref.name+(ref.live?"":"（旧档随身引用）"));o.value=ref.id;}
          const bsIn=add(addRow,"input","dg-input");bsIn.placeholder="实际来历或纪念意义";
          if(options.length)act(addRow,"收录持有物品",()=>{
            const ref=options.find(x=>x.id===choose.value);if(!ref)return null;
            const id2=ref.id,known=Number(ref.item.价值);const bell=ref.name===DRAGON_BELL_EXAMPLE.name;
            return {type:"add_treasure",item:{id:id2,instance_id:id2,name:ref.name,basis:bsIn.value.trim(),source:bsIn.value.trim()||"已核对持有物品",market_gp:Number.isFinite(known)&&known>=0?known:null,price_source:Number.isFinite(known)&&known>=0?"本体物品目录":null,story_tags:bsIn.value.trim()?["personal"]:[],growing:bell,growth_stage:0,stage_notes:bell?DRAGON_BELL_EXAMPLE.stages[p.route]:[],effect_summary:bell?DRAGON_BELL_EXAMPLE.stages[p.route][0]:"",ownership:"owned",location:"portable",is_quest_item:ref.item.任务物品===true}};
          },true);
          else add(addRow,"p","dg-sub","队伍背包和装备暂无可核对藏品。不会生成虚构物品。");
          if(p.lair.residents?.length){const rb=add(tBox,"section","dg-box");add(rb,"h3","","龙巢居民的实际安置");for(const r of p.lair.residents){const row=add(rb,"div","dg-actions");add(row,"span","",r.name);const loc=add(row,"input","dg-input");loc.value=r.location;loc.placeholder="实际安全地点";act(row,"确认实际去处",()=>{if(!loc.value.trim()||!card.ownerDocument.defaultView.confirm("该居民已实际同意并抵达？"))return null;return {type:"add_resident",...r,location:loc.value.trim(),consent:true,arrived:true};});}}

        }
        if (d.hoard_trait_cap > 0) {
          const trBox = add(fLair, "section", "dg-box");
          const trh = add(trBox, "div", "dg-box-head");
          add(trh, "h3", "", "宝库特质");
          add(trh, "span", "dg-tag", `${(p.lair?.traits ?? []).length}/${d.hoard_trait_cap}`);
          const tg = add(trBox, "div", "dg-grid");
          const curSet = new Set(p.lair?.traits ?? []);
          for (const tr of Object.values(DRAGON_TRAITS)) {
            const on = curSet.has(tr.id);
            const c = add(tg, "div", "dg-card");
            c.dataset.selected = String(on);
            const traitTitle=add(c, "strong", tr.id==="treasure_sense"?"dg-art-heading":"", tr.name);
            if(tr.id==="treasure_sense") dragonArtImg(traitTitle,"systems.treasure_sense","dg-art-icon",true);
            add(c, "p", "dg-sub", tr.desc);
            if (live && (on || curSet.size < d.hoard_trait_cap)) {
              act(c, on ? "卸下" : "装配", () => {
                const next = new Set(p.lair?.traits ?? []);
                if (next.has(tr.id)) next.delete(tr.id);
                else next.add(tr.id);
                return { type: "set_traits", traits: [...next] };
              }, !on);
            }
          }
        }
        const fRoute = add(card, "div", "dg-folio");
        folios.route = fRoute;
        if(live&&dragonDesign){const mode={platinum:"gift",chromatic:"tribute",ruby:"echo"}[p.route];if(mode)(globalThis.BG3DragonAi??globalThis.window?.parent?.BG3DragonAi)?.renderPanel(fRoute,mode,dragonDesign);}
        const exBox = add(fRoute, "section", "dg-box");
        dragonArtImg(add(exBox, "h3", "dg-art-heading", `${rm.name} · ${rm.exclusive_label}`),"skills."+p.route+".exclusive_label","dg-art-icon",true);
        if (p.route === "platinum") {
          for (const gf of p.route_data?.gifts ?? []) {
            const c = add(exBox, "div", "dg-card");
            add(c, "strong", "", `${gf.recipient_name || gf.recipient_id} · ${gf.name}`);
            add(c, "p", "dg-sub", gf.effect);
          }
          if (!(p.route_data?.gifts ?? []).length) add(exBox, "p", "dg-sub", "Ⅱ阶起可向愿意接受的同伴或居民授予永久龙之赠礼（绝不暗加服从条款）。");
        } else if (p.route === "chromatic") {
          for (const pk of p.route_data?.pacts ?? []) {
            const c = add(exBox, "div", "dg-card");
            add(c, "strong", "", `${pk.party_name || pk.party_id}（${pk.status}）`);
            add(c, "p", "dg-sub", `${pk.terms}｜履行时机：${pk.due_event || "待定"}`);
          }
          if (!(p.route_data?.pacts ?? []).length) add(exBox, "p", "dg-sub", "Ⅱ阶起可向战败者、部族或势力谈定臣服与定期贡约。");
        } else if (p.route === "ruby") {
          for (const ec of p.route_data?.echoes ?? []) {
            const c = add(exBox, "div", "dg-card");
            add(c, "strong", "", `${ec.name}（${ec.world}）`);
            add(c, "p", "dg-sub", `分歧：${ec.divergence}｜诉求：${ec.request}`);
          }
          if (!(p.route_data?.echoes ?? []).length) add(exBox, "p", "dg-sub", "Ⅱ阶起可感知异世界中的自己，Ⅲ阶可主动联络与交换技艺或实物。");
        }
        const fMen = add(card, "div", "dg-folio");
        folios.mentor = fMen;
        const mBox = add(fMen, "section", "dg-box");
        const mName = p.mentor?.identified ? rm.mentor_true_name : rm.mentor_anonymous;
        add(mBox, "h3", "", `导师 · ${mName}`);
        if(p.mentor?.active_mr===mr)add(mBox,"p","dg-sub",DRAGON_MENTOR_SCENES[p.route][Math.max(0,mr-1)]);else add(mBox,"p","dg-sub",p.mentor?.paused?"来访已暂停。":p.mentor?.offered===mr&&p.mentor.seen<mr?"当前阶位的导师会晤已就绪，可决定是否接受。":"可在当前安全场景主动会晤。");
        if (live) {
          const mRow = add(mBox, "div", "dg-actions");
          act(mRow, p.mentor?.paused ? "恢复导师来访" : "暂停导师来访", { type: "mentor_action", action: p.mentor?.paused ? "resume" : "pause" });
          if(p.mentor?.active_mr===mr){act(mRow,"结束已实际展开的会晤",{type:"mentor_action",action:"mark_seen",mr});act(mRow,"延后来访",{type:"mentor_action",action:"defer"});}
          else act(mRow,"主动会晤",{type:"mentor_action",action:"accept"});
          if (!p.mentor?.identified) act(mRow, "标记已辨认真实身份", { type: "mentor_action", action: "identify" });
        }
        if (mr >= 3) {
          const shBox = add(fMen, "section", "dg-box");
          add(shBox, "h3", "", "转入凡人传奇");
          add(shBox, "p", "dg-sub", "粉碎火花转入凡人传奇后恢复原生类型，保留独立成长物品、已完成复活、关系、真实财富与独立赠礼。");
          if(live){const b=button("前往凡人传奇面板",()=>hub?.openTab?.("bg3-legendary"),"dg-btn");shBox.append(b);}
        }
        selectTab(tabDefs.some(([k]) => k === activeTab) ? activeTab : "overview");
      }
    };
  }
  var dragonTheme = {
    barTitle: "✦ 真龙化身 V3",
    heroClass: "mp-dragon",
    badge: (doc) => {
      const src = mythicImages.true_dragon_incarnation?.emblem;
      if (!dragonArtAllowed(src)) return null;
      const img = doc.createElement("img");
      img.className = "dg-medal-img";
      img.src = src;
      img.alt = "";
      img.draggable = false;
      return img;
    },
    renderHero: renderDragonHero,
    vars: { obsidian: {}, parchment: {} },
    css: dragonCss
  };

  // src/paths/true_dragon_incarnation.mjs
  var a = (id2, name, cost, description) => ({ id: id2, name, cost, description });
  var true_dragon_incarnation_default = validatePath({
    id: DRAGON,
    name: "真龙化身",
    tag: "龙裔 · 龙巢与宝库",
    summary: "白金/五色/红宝石三系龙神路线，真龙变形、吐息与四阶成长宝库",
    description: "无需龙族血统或向神明宣誓，通过星界火花觉醒巨龙权柄。永久选择白金龙（巴哈姆特）、五色龙（提亚马特）或红宝石龙（萨迪沃），经营龙巢与四阶成长宝库，体验真龙变形、龙威、传奇抗性与行动、巢穴投影与古龙神话阶段。",
    awaken: { minRank: 0, resonance: {} },
    form: { minRank: 1, resonance: {} },
    worldbook: [],
    abilities: {
      1: [a("dragon_scales", "龙鳞（吐息 · 路线抗性 · 私人龙巢）", 1, "学会龙语、无甲 13+敏/体（穿甲 +1）、路线抗性与基础吐息（不可法术反制），开启沉眠宝库。")],
      2: [a("half_dragon", "半龙（龙翼 30 尺 · 龙爪 · 盲视 · 萌动宝库）", 1, "自由显露龙翼飞行 30 尺、龙爪与 30 尺盲视，伤害骰升阶并开启萌动宝库（短休回半 MP）。")],
      3: [a("young_dragon", "青年龙（真龙形态 · 龙威 · 多重攻击）", 1, "附赠动作切换原貌/半龙/大型真龙（0 MP，休整后首变获 8×PB 临时生命）；飞行 40 尺与 30 尺龙威。")],
      4: [a("adult_dragon", "成年龙（巨型 · 传奇抗性/行动 · 巢穴投影）", 0, "巨型真龙、飞行 60 尺、盲视 60 尺、触及 +10 尺；获 1 次传奇抗性、2 点传奇行动与 30 尺觉醒巢穴投影。")],
      5: [a("ancient_dragon", "古龙（超巨型 · 化形 · 终极吐息 · 神话阶段）", 3, "常驻龙类本质与自由化形、飞行 80 尺；获 2 次传奇抗性、3 点传奇行动、路线终极吐息与每长休 1 次神话阶段。")]
    }
  });

  // src/integration/legendary-host.mjs
  var attrs = { str: "力量", dex: "敏捷", con: "体质", int: "智力", wis: "感知", cha: "魅力" };
  var short = (name) => String(name ?? "").split(/[（(]/)[0].trim();
  var rank = "（专精）";
  var active = (s) => s?.mythic?.enabled === true && s.mythic.path_id === LEGEND;
  var unique = (xs) => [...new Set(xs)];
  var genuineLevel = (a2) => Number.isSafeInteger(a2?.等级) && a2.等级 > 0 ? a2.等级 : null;
  var unrestricted = /* @__PURE__ */ new Set([
    "alert",
    "actor",
    "tough",
    "great_weapon_master",
    "sharpshooter",
    "fey_touched",
    "shadow_touched",
    "telepathic",
    "observant",
    "sentinel",
    "skill_expert",
    "magic_initiate",
    "mobile"
  ]);
  function featEligible(feat, actor, rules, helpers) {
    if (!actor || feat.id === "lucky") return false;
    if (helpers.isFeatEligible) return helpers.isFeatEligible(feat, actor, rules) === true;
    return unrestricted.has(feat.id);
  }
  function legendNativeEvidence(state, rules, helpers = {}) {
    const actor = state?.主角;
    const level = genuineLevel(actor);
    const cap3 = Number.isSafeInteger(helpers.levelLimit) && helpers.levelLimit >= level && level ? helpers.levelLimit : null;
    const skills = new Set((rules?.skills ?? []).map((x) => x.name));
    const training = unique((actor?.技能熟练 ?? []).filter((x) => skills.has(x)));
    const mastery = unique((actor?.技能熟练 ?? []).filter((x) => x.endsWith(rank) && skills.has(x.slice(0, -rank.length))).map((x) => x.slice(0, -rank.length)));
    const owned = (rules?.featsCatalog ?? []).filter((feat) => actor?.已选专长?.some((x) => short(x) === short(feat.name))).map((x) => x.id);
    const baseAbilities = Object.fromEntries(Object.entries(attrs).map(([key3, label]) => [key3, actor?.六维属性?.[label]]));
    const catalog = (rules?.featsCatalog ?? []).map((feat) => {
      const rule = rules.featSubChoices?.[feat.id];
      const hasComplexChoice = rule?.classChoices || rule?.bonusSpellChoices || rule?.extraSkillProficiency;
      const choices = helpers.featChoices?.(feat, actor, rules) ?? (rule?.abilityChoices?.length > 1 ? { ability: rule.abilityChoices.filter((key3) => actor?.六维属性?.[key3] < 20) } : rule?.elementChoices ? { element: rule.elementChoices } : {});
      const eligible = featEligible(feat, actor, rules, helpers) && !owned.includes(feat.id) && (!hasComplexChoice || Boolean(helpers.featChoices)) && Object.values(choices).every((xs) => xs.length);
      return { id: feat.id, name: feat.name, eligible, choices };
    });
    return { level, cap: cap3, baseAbilities, catalog, owned, eligible: training.filter((x) => !mastery.includes(x)), mastery };
  }
  function projectLegendActor(actor, state, rules, helpers = {}) {
    if (!actor || !active(state)) return actor;
    const { mr } = state.mythic;
    const path = state.path_state?.[LEGEND];
    if (!path) return actor;
    const native = legendNativeEvidence({ 主角: actor }, rules, helpers);
    const hp = actor.生命值;
    let bonus = helpers.hpApplied === true ? 0 : legendLimits(path, mr, native.level).bonus_hp;
    const stats = { ...actor.六维属性 };
    const feats = [], spells = new Set(actor.已掌握法术与特性 ?? []);
    const seen = new Set(native.owned);
    for (const selected of path.extra_feats?.slice(0, legendLimits(path, mr).feat_slots) ?? []) {
      const feat = native.catalog.find((x) => x.id === selected.id && x.eligible);
      if (!feat || seen.has(feat.id)) continue;
      const options = Object.entries(feat.choices), choices = selected.choices ?? {};
      if (Object.keys(choices).length !== options.length || !options.every(([k, xs]) => xs.includes(choices[k]))) continue;
      const rule = rules?.featSubChoices?.[feat.id];
      const ability = rule?.abilityChoices?.length === 1 ? rule.abilityChoices[0] : choices.ability;
      if (ability && Number.isSafeInteger(stats[ability]) && stats[ability] < 20)
        stats[ability] = Math.min(20, stats[ability] + (rule?.abilityBonus ?? 0));
      for (const spell of rule?.fixedSpells ?? []) spells.add(spell);
      if (rule?.bonusSpellChoices?.includes(choices.bonusSpell)) spells.add(choices.bonusSpell);
      if (feat.id === "tough" && native.level && helpers.hpApplied !== true) bonus += 2 * native.level;
      feats.push(choices.element ? short(feat.name) + "（" + choices.element + "）" : feat.name);
      seen.add(feat.id);
    }
    for (const [key3, label] of Object.entries(attrs)) if (Number.isSafeInteger(stats[label]))
      stats[label] = legendAbilityScore(stats[label], path.ability_bonuses?.[key3], mr);
    const extra = new Set(path.extra_expertise?.filter((x) => native.eligible.includes(x)));
    const training = (actor.技能熟练 ?? []).map((x) => extra.has(x) ? x + rank : x);
    const result = { ...actor, 六维属性: stats, 技能熟练: training };
    if (feats.length) {
      result.已选专长 = [...actor.已选专长 ?? [], ...feats];
      result.已掌握法术与特性 = [...spells];
    }
    if (hp && Number.isInteger(hp.当前) && Number.isInteger(hp.最大) && bonus > 0) {
      result.生命值 = { ...hp, 最大: hp.最大 + bonus, 当前: Math.min(hp.最大 + bonus, hp.当前) };
    }
    return result;
  }
  var formerOwns = (item, former) => {
    if (!item || typeof item !== "object") return false;
    const sources = [
      item.来源,
      item.source_path_id,
      item.owner_path_id,
      item.source?.path_id,
      item.source?.owner_path_id,
      typeof item.source === "string" ? item.source : null
    ].filter((x) => typeof x === "string" && x);
    return sources.length > 0 && sources.every((x) => x === former || x === "mythic:" + former);
  };
  function cleanNativeActor(actor, former) {
    if (!actor || typeof actor !== "object") return actor;
    const old = actor.状况;
    const effects = Array.isArray(old) ? old.filter((x) => !formerOwns(x, former)) : old;
    const dropConcentration = formerOwns(actor.专注, former);
    if (effects?.length === old?.length && !dropConcentration) return actor;
    return {
      ...actor,
      ...effects?.length !== old?.length ? { 状况: effects } : {},
      ...dropConcentration ? { 专注: null } : {}
    };
  }
  function committedHpBonus(actor, state, rules) {
    if (!active(state)) return 0;
    const raw = actor?.生命值?.最大;
    const projected = projectLegendActor(actor, state, rules)?.生命值?.最大;
    if (Number.isInteger(raw) && Number.isInteger(projected)) return projected - raw;
    return legendLimits(state.path_state?.[LEGEND], state.mythic.mr, genuineLevel(actor)).bonus_hp;
  }
  function applyLegendWriteToFloor(floor, prevLegend, nextLegend, rules, { withCombatHealth } = {}) {
    if (!floor?.主角 || !nextLegend) return floor;
    const from = prevLegend?.mythic?.path_id;
    const cleanup = active(nextLegend) && !active(prevLegend) && LEGEND_FORMER_PATHS.includes(from) && nextLegend.path_state?.[LEGEND]?.former_path_id === from;
    let current = cleanup ? cleanNativeActor(floor.主角, from) : floor.主角;
    const old = committedHpBonus(current, prevLegend, rules), next = committedHpBonus(current, nextLegend, rules);
    const delta = next - old, hp = current.生命值;
    if (delta && hp && Number.isInteger(hp.当前) && Number.isInteger(hp.最大) && hp.最大 > 0) {
      const max = Math.max(1, hp.最大 + delta);
      const value = Math.min(max, hp.当前);
      const updated = { ...current, 生命值: { ...hp, 当前: value, 最大: max } };
      current = withCombatHealth?.(updated, "生命状态") ?? updated;
    }
    const companions = cleanup && floor.同伴档案 && Object.fromEntries(
      Object.entries(floor.同伴档案).map(([name, actor]) => [name, cleanNativeActor(actor, from)])
    );
    const ext = cleanup ? cleanupFormerSources(floor.拓展, from) : floor.拓展;
    return { ...floor, 主角: current, ...companions ? { 同伴档案: companions } : {}, 拓展: { ...ext, 神话道途: nextLegend } };
  }

  // src/integration/legend-native-config.mjs
  var bundledNativeLevelCap = 20;
  var bundledLegendRules = { "skills": [{ "id": "athletics", "name": "运动", "ability": "力量", "summary": "攀爬岩壁、强行破门、水中搏浪与推撞擒抱。" }, { "id": "acrobatics", "name": "体操", "ability": "敏捷", "summary": "在湿滑残骸或窄梁保持平衡、翻滚脱困与挣脱擒抱。" }, { "id": "sleight_of_hand", "name": "巧手", "ability": "敏捷", "summary": "撬锁、拆除陷阱、顺手牵羊与藏匿小物件。" }, { "id": "stealth", "name": "隐匿", "ability": "敏捷", "summary": "借阴影与地形潜行、隐蔽气息、抢占伏击先机。" }, { "id": "arcana", "name": "奥秘", "ability": "智力", "summary": "辨识法术符文、魔法器物、魔网异常与位面生物。" }, { "id": "history", "name": "历史", "ability": "智力", "summary": "回忆剑湾旧史、城邦权谋、古帝国遗迹与战史典故。" }, { "id": "investigation", "name": "调查", "ability": "智力", "summary": "搜索暗格机关、拼凑现场线索、拆穿伪造账簿与幻象。" }, { "id": "nature", "name": "自然", "ability": "智力", "summary": "识别毒草魔植、野兽习性、天象变化与地形隐患。" }, { "id": "religion", "name": "宗教", "ability": "智力", "summary": "辨识神祇徽记、邪教仪轨、亡灵忌讳与神圣誓约。" }, { "id": "animal_handling", "name": "驯兽", "ability": "感知", "summary": "安抚受惊坐骑与林间野兽，读懂动物情绪。" }, { "id": "insight", "name": "洞悉", "ability": "感知", "summary": "察言观色，识破NPC话里的隐瞒、试探或真实意图。" }, { "id": "medicine", "name": "医药", "ability": "感知", "summary": "应急止血、判断伤势毒理、稳定濒死同伴。" }, { "id": "perception", "name": "察觉", "ability": "感知", "summary": "第一时间发现暗哨、陷阱绊线、隐藏门扉与异常声响。" }, { "id": "survival", "name": "求生", "ability": "感知", "summary": "荒野追踪足迹、辨别方向、寻水觅食与挑安全营地。" }, { "id": "deception", "name": "欺瞒", "ability": "魅力", "summary": "编造可信借口、伪装身份、面不改色地兜售谎言。" }, { "id": "intimidation", "name": "威吓", "ability": "魅力", "summary": "凭气势、武器或隐晦威胁迫使对手退让或招供。" }, { "id": "performance", "name": "表演", "ability": "魅力", "summary": "奏乐讲演、吸引酒馆人群注意，借演出掩护队友行动。" }, { "id": "persuasion", "name": "游说", "ability": "魅力", "summary": "以理服人或动之以情，谈成同盟、讨价还价或化解敌意。" }], "featsCatalog": [{ "id": "alert", "name": "警觉（Alert）", "tag": "先手", "cost": 20, "summary": "先攻 +5 且绝不会被伏击突袭，永远抢在敌人出手前掌控局面。" }, { "id": "war_caster", "name": "战地施法者", "tag": "施法", "cost": 20, "summary": "维持法术专注获得优势，并可用借机攻击反手甩出戏法。" }, { "id": "lucky", "name": "幸运（Lucky）", "tag": "跑团", "cost": 25, "summary": "每天拥有 3 次改命重掷机会，关键检定或敌方暴击时逆转乾坤。" }, { "id": "actor", "name": "演员（Actor）", "tag": "社交", "cost": 15, "summary": "魅力 +1，擅长伪装口音与腔调，假扮他人时表演与欺瞒检定获得优势。" }, { "id": "tough", "name": "健壮（Tough）", "tag": "生存", "cost": 20, "summary": "体魄远超常人，每级获得额外生命上限，前排硬扛底气十足。" }, { "id": "great_weapon_master", "name": "巨武器大师", "tag": "近战", "cost": 20, "summary": "重武器挥砍可牺牲命中换取巨额重创，击倒敌人时顺势追击。" }, { "id": "sharpshooter", "name": "神射手", "tag": "远程", "cost": 20, "summary": "远程射击无视高地/半掩护惩罚，擅长远程精准点杀。" }, { "id": "fey_touched", "name": "妖精触及（TCE）", "tag": "拓展", "cost": 25, "summary": "智/感/魅其一 +1；受妖精荒野魔力浸染，额外习得迷踪步与一道 1 环惑控/预言法术。" }, { "id": "shadow_touched", "name": "暗影触及（TCE）", "tag": "拓展", "cost": 25, "summary": "智/感/魅其一 +1；沾染堕影冥界微光，额外习得隐形术与一道 1 环幻术/死灵法术。" }, { "id": "telepathic", "name": "心灵感应（TCE）", "tag": "拓展", "cost": 20, "summary": "智/感/魅其一 +1；无需寄生虫共鸣即可无声传音，并额外习得侦测思想。" }, { "id": "observant", "name": "敏锐观察", "tag": "探索", "cost": 15, "summary": "智力或感知 +1，擅长读唇术与捕捉蛛丝马迹，被动察觉与被动调查 +5。" }, { "id": "sentinel", "name": "哨兵（Sentinel）", "tag": "控场", "cost": 20, "summary": "借机攻击命中即令敌人停步，并能替身旁受袭队友立刻反击。" }, { "id": "skill_expert", "name": "技能专家（Skill Expert）", "tag": "泛用", "cost": 20, "summary": "任意属性 +1，额外习得 1 项技能熟练，并将 1 项已熟练技能升格为双倍加值的专精。" }, { "id": "magic_initiate", "name": "魔导学徒（Magic Initiate）", "tag": "施法", "cost": 20, "summary": "跨职业习得 2 项戏法与 1 项每次长休可免费施放一次的 1 环法术。" }, { "id": "elemental_adept", "name": "元素行家（Elemental Adept）", "tag": "施法", "cost": 20, "summary": "选定火、冷、电、雷或强酸之一：法术无视该元素抗性，伤害骰掷出 1 视作 2。" }, { "id": "mobile", "name": "灵活移动（Mobile）", "tag": "机动", "cost": 20, "summary": "移动速度提升，疾走时无视困难地形，近战攻击目标后当回合脱离不触发其借机攻击。" }], "featSubChoices": { "skill_expert": { "abilityChoices": ["力量", "敏捷", "体质", "智力", "感知", "魅力"], "abilityBonus": 1, "extraSkillProficiency": 1, "extraSkillExpertise": 1, "note": "任意一项六维 +1（上限 20），额外习得 1 项技能熟练，并将 1 项已熟练技能升格为专精。" }, "elemental_adept": { "elementChoices": ["火焰", "冷冻", "闪电", "雷鸣", "强酸"], "note": "选择 1 种元素类型，写入专长名并使该元素法术无视抗性、伤害骰 1 视作 2。" }, "fey_touched": { "abilityChoices": ["智力", "感知", "魅力"], "abilityBonus": 1, "fixedSpells": ["迷踪步（2环）"], "bonusSpellCount": 1, "bonusSpellLabel": "1 环惑控 / 预言法术（任选 1 项）", "bonusSpellChoices": ["祝福术", "脆弱诅咒", "猎人印记", "命令术", "睡眠术", "魅惑人类", "塔莎狂笑术", "不谐低语", "动物交谈", "侦测魔法与鉴定（房规合并）", "英雄气概", "灾祸术"], "note": "智力/感知/魅力其一 +1；自动习得迷踪步（2环）与 1 道 1 环惑控/预言法术。" }, "shadow_touched": { "abilityChoices": ["智力", "感知", "魅力"], "abilityBonus": 1, "fixedSpells": ["隐形术（2环）"], "bonusSpellCount": 1, "bonusSpellLabel": "1 环幻术 / 死灵法术（任选 1 项）", "bonusSpellChoices": ["易容术", "无声幻影", "七彩喷射", "虚假生命", "致伤术", "致病射线", "造成恐惧"], "note": "智力/感知/魅力其一 +1；自动习得隐形术（2环）与 1 道 1 环幻术/死灵法术。" }, "magic_initiate": { "classChoices": ["吟游诗人", "牧师", "德鲁伊", "术士", "邪术师", "法师"], "cantripCount": 2, "level1Count": 1, "note": "任选 1 个施法职业法表，跨职业习得该职业的 2 项戏法与 1 项 1 环法术。" }, "telepathic": { "abilityChoices": ["智力", "感知", "魅力"], "abilityBonus": 1, "fixedSpells": ["侦测思想"], "note": "智力/感知/魅力其一 +1；自动习得侦测思想并拥有无声心灵传音能力。" }, "observant": { "abilityChoices": ["智力", "感知"], "abilityBonus": 1, "note": "智力或感知 +1，被动察觉与被动调查 +5，且能读唇。" }, "actor": { "abilityChoices": ["魅力"], "abilityBonus": 1, "note": "魅力 +1，假扮他人时欺瞒与表演检定获得优势。" }, "alert": { "initiativeBonus": 5, "note": "先攻 +5 且无法被突袭。" }, "lucky": { "resourceGrant": { "name": "幸运点", "max": 3, "rest": "长休" }, "note": "获得 3 点长休恢复的「幸运点」写入职业资源栏。" } }, "classProgression": { "邪术师": { "fullName": "邪术师", "hitDie": 8, "subclassLevel": 1, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "魅力": 13 }, "note": "魅力 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "pact", "startingLimits": { "cantrip": 2, "level1": 3, "feature": 1, "invocation": 2 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "战士": { "fullName": "战士", "hitDie": 10, "subclassLevel": 3, "asiLevels": [4, 6, 8, 12], "multiclassPrereqs": { "anyOf": [{ "力量": 13 }, { "敏捷": 13 }], "note": "力量或敏捷 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "none", "startingLimits": { "cantrip": 0, "level1": 0, "feature": 3, "invocation": 0 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "圣武士": { "fullName": "圣武士", "hitDie": 10, "subclassLevel": 3, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "力量": 13, "魅力": 13 }, "note": "力量 ≥ 13 且 魅力 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "half", "startingLimits": { "cantrip": 0, "level1": 3, "feature": 2, "invocation": 0 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "法师": { "fullName": "法师", "hitDie": 6, "subclassLevel": 2, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "智力": 13 }, "note": "智力 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "full", "startingLimits": { "cantrip": 3, "level1": 4, "feature": 1, "invocation": 0 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "牧师": { "fullName": "牧师", "hitDie": 8, "subclassLevel": 1, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "感知": 13 }, "note": "感知 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "full", "startingLimits": { "cantrip": 3, "level1": 4, "feature": 2, "invocation": 0 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "游荡者": { "fullName": "游荡者", "hitDie": 8, "subclassLevel": 3, "asiLevels": [4, 8, 10, 12], "multiclassPrereqs": { "allOf": { "敏捷": 13 }, "note": "敏捷 ≥ 13" }, "multiclassSkillGrant": 1, "expertiseLevels": [1, 6], "casterType": "none", "startingLimits": { "cantrip": 0, "level1": 0, "feature": 3, "invocation": 0 }, "startingSkillCount": 4, "startingExpertiseCount": 2 }, "野蛮人": { "fullName": "野蛮人", "hitDie": 12, "subclassLevel": 3, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "力量": 13 }, "note": "力量 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "none", "startingLimits": { "cantrip": 0, "level1": 1, "feature": 2, "invocation": 0 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "游侠": { "fullName": "游侠", "hitDie": 10, "subclassLevel": 3, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "敏捷": 13, "感知": 13 }, "note": "敏捷 ≥ 13 且 感知 ≥ 13" }, "multiclassSkillGrant": 1, "expertiseLevels": [], "casterType": "half", "startingLimits": { "cantrip": 0, "level1": 3, "feature": 2, "invocation": 0 }, "startingSkillCount": 3, "startingExpertiseCount": 0 }, "吟游诗人": { "fullName": "吟游诗人", "hitDie": 8, "subclassLevel": 3, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "魅力": 13 }, "note": "魅力 ≥ 13" }, "multiclassSkillGrant": 1, "expertiseLevels": [3, 10], "casterType": "full", "startingLimits": { "cantrip": 2, "level1": 4, "feature": 2, "invocation": 0 }, "startingSkillCount": 3, "startingExpertiseCount": 0 }, "术士": { "fullName": "术士", "hitDie": 6, "subclassLevel": 1, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "魅力": 13 }, "note": "魅力 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "full", "startingLimits": { "cantrip": 4, "level1": 3, "feature": 1, "invocation": 2 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "德鲁伊": { "fullName": "德鲁伊", "hitDie": 8, "subclassLevel": 2, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "感知": 13 }, "note": "感知 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "full", "startingLimits": { "cantrip": 3, "level1": 4, "feature": 2, "invocation": 0 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "武僧": { "fullName": "武僧", "hitDie": 8, "subclassLevel": 3, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "敏捷": 13, "感知": 13 }, "note": "敏捷 ≥ 13 且 感知 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "none", "startingLimits": { "cantrip": 0, "level1": 0, "feature": 3, "invocation": 0 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "奇械师": { "fullName": "奇械师（Artificer · 拓展）", "hitDie": 8, "subclassLevel": 3, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "智力": 13 }, "note": "智力 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "half", "startingLimits": { "cantrip": 2, "level1": 3, "feature": 1, "invocation": 2 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "血猎手": { "fullName": "血猎手（Blood Hunter · 拓展）", "hitDie": 10, "subclassLevel": 3, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "anyOf": [{ "力量": 13, "智力": 13 }, { "敏捷": 13, "智力": 13 }], "note": "（力量或敏捷 ≥ 13）且 智力 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "none", "startingLimits": { "cantrip": 0, "level1": 0, "feature": 3, "invocation": 0 }, "startingSkillCount": 3, "startingExpertiseCount": 0 }, "灵能师": { "fullName": "灵能师（Psion / Mystic · 拓展）", "hitDie": 6, "subclassLevel": 3, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "智力": 13 }, "note": "智力 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "pact", "startingLimits": { "cantrip": 3, "level1": 2, "feature": 2, "invocation": 0 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "地狱骑士": { "fullName": "地狱骑士（Illrigger · MCDM）", "hitDie": 10, "subclassLevel": 3, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "力量": 13, "魅力": 13 }, "note": "力量 ≥ 13 且 魅力 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "none", "startingLimits": { "cantrip": 2, "level1": 2, "feature": 2, "invocation": 0 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "魔剑士": { "fullName": "魔剑士（Magus · 经典剑法双修）", "hitDie": 8, "subclassLevel": 3, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "anyOf": [{ "力量": 13, "智力": 13 }, { "敏捷": 13, "智力": 13 }], "note": "（力量或敏捷 ≥ 13）且 智力 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "half", "startingLimits": { "cantrip": 3, "level1": 3, "feature": 2, "invocation": 0 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "死灵领主": { "fullName": "死灵领主（Necromancer · Valda’s）", "hitDie": 6, "subclassLevel": 3, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "智力": 13 }, "note": "智力 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "full", "startingLimits": { "cantrip": 3, "level1": 2, "feature": 1, "invocation": 0 }, "startingSkillCount": 2, "startingExpertiseCount": 0 }, "枪手": { "fullName": "枪手（Gunslinger · CR / Valda’s）", "hitDie": 10, "subclassLevel": 3, "asiLevels": [4, 8, 12], "multiclassPrereqs": { "allOf": { "敏捷": 13 }, "note": "敏捷 ≥ 13" }, "multiclassSkillGrant": 0, "expertiseLevels": [], "casterType": "none", "startingLimits": { "cantrip": 0, "level1": 1, "feature": 3, "invocation": 0 }, "startingSkillCount": 2, "startingExpertiseCount": 0 } } };
  function configuredLevelCap(host) {
    const live = host?.BG3LegendNative?.levelCap;
    return Number.isSafeInteger(live) && live > 0 ? live : bundledNativeLevelCap;
  }

  // src/integration/legendary-actions.mjs
  var key = "神话道途";
  var names = { "动作如潮": "action_surge", "狂暴": "rage", "引导神力": "channel_divinity", "荒野变形": "wild_shape", "荒野形态": "wild_shape", "卓越骰": "superiority_dice", "诗人激励": "bardic_inspiration", "吟游激励": "bardic_inspiration", "气点": "ki", "术法点": "sorcery_points" };
  var requires = { "动作如潮": ["战士"], "狂暴": ["野蛮人"], "引导神力": ["圣武士", "牧师"], "荒野变形": ["德鲁伊"], "荒野形态": ["德鲁伊"], "卓越骰": ["战士"], "诗人激励": ["吟游诗人"], "吟游激励": ["吟游诗人"], "气点": ["武僧"], "术法点": ["术士"] };
  var slotLevels = { "一环": 1, "二环": 2, "三环": 3, "契约法术位（一环）": 1, "契约法术位（二环）": 2, "契约法术位（三环）": 3 };
  function poolEntry(group, id2, value) {
    const current = value?.剩余, max = value?.上限;
    if (!Number.isInteger(current) || !Number.isInteger(max) || current < 0 || max <= current) return;
    const slot = group === "法术位", kind = slot ? "spell_slot" : names[id2];
    return { label: "恢复" + id2, choice: "restore", group, evidence: {
      verified: true,
      bonus_action_available: true,
      pool: { verified: true, source: "class", has: true, id: id2, kind, current, max, ...slot ? { slot_level: slotLevels[id2] } : {} }
    } };
  }
  function availableLegendCraft(floor, rules) {
    const actor = floor?.主角, m = floor?.拓展?.[key]?.mythic;
    if (!actor || m?.enabled !== true || m.path_id !== LEGEND || m.mr < 4 || floor?.当前遭遇?.战斗中 !== false || !Number.isInteger(actor.生命值?.当前) || actor.生命值.当前 < 1) return [];
    const out = [];
    if (actor.生命值.当前 < actor.生命值.最大) out.push({ label: "调整呼吸", choice: "heal", evidence: { verified: true, bonus_action_available: true } });
    const classes = Object.keys(actor.职业等级 ?? {});
    const hasCaster = classes.some((k) => Boolean(rules?.classProgression?.[k]?.casterType));
    for (const [id2, value] of Object.entries(actor.法术位 ?? {})) {
      if ((hasCaster || classes.includes("邪术师")) && Object.hasOwn(slotLevels, id2)) {
        const e = poolEntry("法术位", id2, value);
        if (e) out.push(e);
      }
    }
    for (const [id2, value] of Object.entries(actor.职业资源 ?? {})) {
      if (!Object.hasOwn(requires, id2) || !requires[id2].some((k) => classes.includes(k))) continue;
      if (id2 === "卓越骰" && !String(actor.职业等级?.战士?.子职 ?? "").includes("战斗大师")) continue;
      const e = poolEntry("职业资源", id2, value);
      if (e) out.push(e);
    }
    return out;
  }
  function applyNativeLegendCraft(floor, event, rules, roll) {
    if (event.type !== "tempered_craft" || !["restore", "heal"].includes(event.choice)) throw Error("缺少本体战斗凭据，未使用次数。");
    const live = availableLegendCraft(floor, rules).find((o) => o.choice === event.choice && (o.choice === "heal" || o.evidence.pool.id === event.evidence?.pool?.id));
    if (!live || JSON.stringify(live.evidence) !== JSON.stringify(event.evidence)) throw Error("本体条件发生变化，未使用次数。");
    let actor = floor.主角;
    const evidence = event.choice === "heal" ? { ...live.evidence, dice: [roll(8), roll(8)] } : live.evidence;
    const { state, effect } = transitionV11(floor.拓展[key], { type: "tempered_craft", choice: event.choice, level: actor.等级, evidence });
    if (effect.heal) {
      const hp = actor.生命值;
      actor = { ...actor, 生命值: { ...hp, 当前: Math.min(hp.最大, hp.当前 + effect.heal) } };
    }
    if (effect.restore) {
      const group = live.group, entry = actor[group][effect.restore.id];
      actor = { ...actor, [group]: { ...actor[group], [effect.restore.id]: { ...entry, 剩余: entry.剩余 + effect.restore.amount } } };
    }
    return { ...floor, 主角: actor, 拓展: { ...floor.拓展, [key]: state } };
  }
  function legendBrowserRoll(sides) {
    const v = new Uint8Array(1);
    globalThis.crypto.getRandomValues(v);
    if (sides !== 8) throw Error("不支持的传奇恢复骰");
    return (v[0] & 7) + 1;
  }

  // src/ui/mythic-image.mjs
  function mythicImage(doc, path, index, cls) {
    const assets = mythicImages[path];
    const src = index === null ? assets?.emblem : assets?.icons?.[index];
    if (!(src?.startsWith("data:image/webp;base64,") || (path === "true_dragon_incarnation" && dragonArtAllowed(src)))) return null;
    const img = doc.createElement("img");
    img.className = cls + " " + (index === null ? "mp-raster-emblem" : "mp-raster-skill");
    img.src = src;
    img.alt = "";
    img.draggable = false;
    img.decoding = "async";
    return img;
  }

  // src/ui/native-draft.mjs
  var labels = {
    edict: "地狱敕令",
    court_of_nine_hells: "九狱法庭",
    manifestation: "本相解放",
    heaven_sword: "天堂之剑",
    sacred_aura: "神圣光环",
    bone_bastion: "骸骨壁垒",
    spell_erosion: "蚀魔破法",
    desecrated_ground: "凋零死域",
    realm_of_the_dead: "亡者国度",
    command_graveguard: "副官指令"
  };
  var edicts = {
    edict_forbiddance: "禁行条款",
    edict_interdiction: "禁攻条款",
    edict_blood_siphon: "榨血条款",
    edict_isolation: "孤立条款",
    edict_disenfranchisement: "失权条款",
    edict_collective_liability: "连坐条款"
  };
  function actionDraft(state) {
    const receipt = normalizeActionReceipt(state?.action_receipt, state?.mythic);
    if (!receipt) return "";
    const name = receipt.action_id === "ultimate" ? state.path_state?.celestial_ascendant?.stance === "salvation" ? "不灭晨曦" : "断绝永劫" : labels[receipt.action_id];
    if (!name) return "";
    let target = "";
    if (receipt.target && receipt.edict_id) {
      const start = receipt.action_id === "edict" ? "，对" : "，并对";
      target = start + "「" + receipt.target + "」宣读「" + edicts[receipt.edict_id] + "」";
    } else if (receipt.path_id === "immortal_lich") {
      if (receipt.target) target = "，目标：「" + receipt.target + "」";
      else if (receipt.zone_center) target = "，固定中心：「" + receipt.zone_center + "」";
    }
    if (receipt.action_id === "command_graveguard") {
      const commands = { attack: "攻击", guard: "护卫", hold: "驻守", follow: "跟随" };
      const who = receipt.target ? "「" + receipt.target + "」" : "";
      return "我命令亡骸副官" + commands[receipt.command] + who + "。";
    }
    return (receipt.action_id === "edict" ? "我发动" : "我使用") + "「" + name + "」" + target + "。" + (receipt.mp ? "（面板已扣 " + receipt.mp + " MP。）" : "");
  }
  function usableComposerBox(doc) {
    const box = doc?.getElementById?.("send_textarea");
    if (!box || box.localName !== "textarea" || box.disabled || box.readOnly) return null;
    return box;
  }
  function writeDraftToComposer(doc, host, draft) {
    const text = typeof draft === "string" ? draft.trim() : "";
    const box = usableComposerBox(doc);
    if (!text || !box) return "missing";
    if (box.value !== "") return "draft";
    box.value = text;
    const EventCtor = host?.Event ?? globalThis.Event;
    if (typeof EventCtor === "function") {
      box.dispatchEvent(new EventCtor("input", { bubbles: true }));
    }
    return "filled";
  }
  function appendDraftToComposer(doc, host, draft) {
    const text = typeof draft === "string" ? draft.trim() : "";
    const box = usableComposerBox(doc);
    if (!text || !box) return "missing";
    const current = box.value ?? "";
    if (!current.trim()) {
      box.value = text;
    } else if (current.trimEnd().endsWith(text)) {
      return "already";
    } else {
      box.value = current.trimEnd() + "\n" + text;
    }
    const EventCtor = host?.Event ?? globalThis.Event;
    if (typeof EventCtor === "function") {
      box.dispatchEvent(new EventCtor("input", { bubbles: true }));
      box.dispatchEvent(new EventCtor("change", { bubbles: true }));
    }
    return current.trim() ? "appended" : "filled";
  }
  async function copyDraftText(host, draft) {
    const text = typeof draft === "string" ? draft.trim() : "";
    if (!text) return false;
    const nav = host?.navigator ?? globalThis.navigator;
    if (typeof nav?.clipboard?.writeText === "function") {
      try {
        await nav.clipboard.writeText(text);
        return true;
      } catch {
      }
    }
    return false;
  }
  function handoffPanelReceipt(doc, host, state) {
    return writeDraftToComposer(doc, host, actionDraft(state));
  }
  function roleplayDraftHelpers(pathId, mr = 0, state = null) {
    if (!pathId) {
      return [
        {
          id: "spark_resonance",
          label: "体察无名火花",
          cost: "纯叙事 · 0 MP",
          summary: "尝试感受星界火花对当前遭遇或心念的回应，不预设结果。",
          text: "我凝神体察意识边缘那缕无名火花的微弱震颤，留意眼前的境遇与自己的念头是否牵动了它。"
        }
      ];
    }
    if (mr === 0) {
      const mr0ByPath = {
        celestial_ascendant: {
          id: "celestial_mr0_omen",
          label: "倾听天界余晖",
          cost: "MR 0 共鸣 · 0 MP",
          summary: "尝试回应心中微弱的天界光辉，交由剧情自然裁定是否触发觉醒契机。",
          text: "我静下心来回应体内那缕微弱而澄澈的星界余晖，观察眼前的抉择或异象是否唤起更清晰的共鸣。"
        },
        infernal_pactlord: {
          id: "infernal_mr0_omen",
          label: "权衡利害筹码",
          cost: "MR 0 共鸣 · 0 MP",
          summary: "在对话或僵局中审视各方所求与筹码，为后续契约直觉铺垫。",
          text: "我冷静打量眼前景况里各方的筹码与顾忌，任由体内那缕炽热火花随我的权衡一同跃动。"
        },
        immortal_lich: {
          id: "lich_mr0_omen",
          label: "感受死生寒意",
          cost: "MR 0 共鸣 · 0 MP",
          summary: "体察指尖与周遭的微弱寒意，交由剧情自然接续。",
          text: "我垂目感受体内渗出的微弱寒意，留意四周是否残留着死灵气息或值得记录的异状。"
        },
        trickster: {
          id: "trickster_mr0_omen",
          label: "捕捉反常巧合",
          cost: "MR 0 共鸣 · 0 MP",
          summary: "留意看似严密的局面中是否有微妙的破绽或岔路。",
          text: "我打量着眼前看似只有一条路的局势，留意其中是否有反常的细节或可试探的微小岔路。"
        }
      };
      return mr0ByPath[pathId] ? [mr0ByPath[pathId]] : [];
    }
    if (pathId === "celestial_ascendant") {
      const items = [
        {
          id: "celestial_sense",
          label: "天界感知",
          cost: "专注 · 0 MP",
          summary: "感知 60 尺内未受遮蔽的天界、邪魔、不死气息与圣亵地点。",
          text: "我开启天界感知，留意六十尺内是否存在未受遮蔽的天界、邪魔、不死气息或圣亵之地；若有遮蔽，请按察觉或洞悉核对。"
        }
      ];
      if (mr >= 2) {
        items.push({
          id: "celestial_holy_word",
          label: "圣言交涉",
          cost: "交涉 · 0 MP",
          summary: "符合天界本质的庄重劝说或威慑，由 DM 裁定是否触发优势。",
          text: "我以坦诚而庄重的天界圣言向对方陈述立场或予以震慑，具体交互反应与检定条件交由当前场景裁定。"
        });
      }
      return items;
    }
    if (pathId === "infernal_pactlord") {
      return [
        {
          id: "infernal_desire",
          label: "欲望鉴识",
          cost: "探索 · 0 MP",
          summary: "察言观色，辨识对方当前最迫切却不愿明言的诉求（非读心）。",
          text: "我仔细观察对方的言行神态与当前处境，试着以欲望鉴识判断其最迫切却藏而不露的诉求，不越界读心。"
        },
        {
          id: "infernal_review",
          label: "契约审视",
          cost: "交涉 · 0 MP",
          summary: "逐字核查约定、文书或誓言的措辞与漏洞。",
          text: "我逐条审视眼前的约定、誓言或文书措辞，查验其中是否存在隐晦约束或可利用的条款漏洞。"
        }
      ];
    }
    if (pathId === "immortal_lich") {
      const items = [
        {
          id: "lich_sight",
          label: "死灵灵视",
          cost: "探索 · 0 MP",
          summary: "辨识近处可感知的死亡印迹与负能量残留。",
          text: "我动用死灵灵视，感知周遭残留的负能量印迹、近期死亡痕迹或未安息的死灵气息。"
        }
      ];
      if (mr >= 2) {
        items.push({
          id: "lich_anatomy",
          label: "亡者解剖洞察",
          cost: "检视 · 0 MP",
          summary: "检视遗骸死亡经过、结构特征及是否可作为合法载体。",
          text: "我上前检视眼前的遗骸与伤痕，判断其死亡经过、结构完好程度与是否可作为合法载体。"
        });
      }
      return items;
    }
    if (pathId === "trickster") {
      const frac = state?.path_state?.trickster?.fracture;
      const items = [];
      if (!frac || frac === "none") {
        items.push({
          id: "trickster_intuition",
          label: "破绽直觉",
          cost: "常驻 · 0 MP",
          summary: "指出具体反直觉破绽，向 DM 争取相应技能的优势。",
          text: "我指出眼前说法或局势中一处具体的反直觉破绽，借此试探对方或为接下来的行动争取相应优势。"
        });
      }
      items.push({
        id: "trickster_prank",
        label: "无害恶作剧",
        cost: "探索 · 0 MP",
        summary: "在 30 尺内制造持续约 1 分钟的无害小把戏。",
        text: "我顺手在三十尺内制造一个一分钟内消散的无害小把戏，用来吸引注意或观察周围人的真实反应。"
      });
      return items;
    }
    return [];
  }

  // src/ui/lich.mjs
  var selectedStartEcho = SHEPHERD_ECHO_IDS[0];
  var lichLabels = {
    scholar: "冷酷学者",
    sovereign: "骸骨君王",
    keeper: "守望孤魂",
    intact: "完好",
    damaged: "受损",
    destroyed: "已毁",
    none: "状态完好",
    flickering: "一阶 · 魂火摇曳",
    desynced: "二阶 · 沉渊失谐",
    locked: "未解锁",
    awaiting: "待唤灵",
    active: "随行",
    reforming: "待重塑",
    echo: "无魂躯壳",
    bound: "束缚灵魂"
  };

  // src/integration/sword-command.mjs
  var EVENT = Object.freeze({ type: "activate", id: "heaven_sword" });
  var swordUserCommand = "使用天堂之剑";

  // src/ui/sword-native-send.mjs
  function swordSendContext(host, doc) {
    const context = host.SillyTavern?.getContext?.(), helper = host.TavernHelper, box = usableComposerBox(doc);
    const chat = context?.chat, floor = chat?.at(-1);
    if (!box || box.value || !floor || floor.is_user || floor.is_system || context?.onlineStatus === "no_connection" || typeof helper?.createChatMessages !== "function" || typeof context?.generate !== "function") return;
    return { chat, floor, id: context.getCurrentChatId?.() ?? context.chatId, helper, box };
  }
  async function sendSwordTurn(host, doc, expected) {
    const initial = swordSendContext(host, doc);
    if (!initial || !expected || initial.chat !== expected.chat || initial.floor !== expected.floor || initial.id !== expected.id) return "blocked";
    const { chat, floor, id: id2, helper, box } = initial;
    const index = chat.length - 1, swipe = floor.swipe_id ?? 0;
    const current = () => host.SillyTavern?.getContext?.();
    const read = () => {
      const ctx = current(), row = ctx?.chat?.[index + 1];
      return ctx?.chat === chat && (ctx.getCurrentChatId?.() ?? ctx.chatId) === id2 && chat[index] === floor && (floor.swipe_id ?? 0) === swipe && row?.is_user && !row.is_system && row.mes === swordUserCommand ? ctx : void 0;
    };
    let inserted = false;
    try {
      await helper.createChatMessages([{ role: "user", message: swordUserCommand }], { insert_before: "end", refresh: "affected" });
      const ctx = read();
      if (!ctx) return "unconfirmed";
      inserted = true;
      const generating = typeof ctx.isGenerating === "function" ? ctx.isGenerating() : ctx.isGenerating;
      if (box.value || generating || doc.body?.dataset?.generating === "true" || chat.length !== index + 2) return "sent";
      await ctx.generate("normal", { automatic_trigger: true });
      return "continued";
    } catch {
      return inserted || read() ? "sent" : "unconfirmed";
    }
  }

  // src/core/rank-profile.mjs
  var MYTHIC_RELEASE_RANK_CAP = 5;
  var MYTHIC_RANK_LEVELS = Object.freeze([3, 7, 11, 15, 18]);
  var profiles = /* @__PURE__ */ new WeakSet();
  var safeLevel = (level) => Number.isSafeInteger(level) && level >= 1;
  function makeRankProfile({ verifiedLevelCap = 20, enableExtendedRanks = false } = {}) {
    const hostCap = safeLevel(verifiedLevelCap) ? verifiedLevelCap : null;
    const maxRank = MYTHIC_RELEASE_RANK_CAP;
    const profile = Object.freeze({ maxRank, verifiedLevelCap: hostCap });
    profiles.add(profile);
    return profile;
  }
  var releaseProfile = makeRankProfile();
  var trustedProfile = (profile) => profiles.has(profile) ? profile : releaseProfile;
  var rankProfileMax = (profile) => trustedProfile(profile).maxRank;

  // src/worldbook/forced_plots.mjs
  var ALLOWED_ACTS = Object.freeze(["序章", "第一幕", "第二幕", "第三幕"]);
  var TRIGGER_MODES = Object.freeze(["camp_priority", "camp_only", "any_non_combat", "immediate"]);
  var PROTO_KEYS2 = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
  var PATH_ID_RE = /^[a-z][a-z0-9_]{0,63}$/;
  var STAGE_ID_RE = /^[a-z0-9_-]{1,64}$/i;
  var UNSAFE_TEXT_RE = /[<>]|\{\{|\}\}|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u;
  var BANNED_WORD_RE = /\u5251\u6e7e\u8dd1\u56e2\u5f55/u;
  var isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  function freezeDeep(tree) {
    if (tree && typeof tree === "object") {
      for (const child of Object.values(tree)) freezeDeep(child);
      Object.freeze(tree);
    }
    return tree;
  }
  function assertSafeText(value, fieldName, { allowEmpty = false } = {}) {
    if (typeof value !== "string") throw new TypeError(`强制剧情字段无效（须为字符串）：${fieldName}`);
    if (UNSAFE_TEXT_RE.test(value) || BANNED_WORD_RE.test(value)) {
      throw new TypeError(`强制剧情字段含禁止符号或禁词：${fieldName}`);
    }
    const trimmed = value.trim();
    if (!allowEmpty && !trimmed) throw new TypeError(`强制剧情字段不能为空：${fieldName}`);
    return trimmed;
  }
  function assertBoolean(value, fieldName) {
    if (typeof value !== "boolean") throw new TypeError(`强制剧情布尔字段无效：${fieldName}`);
    return value;
  }
  function assertIntInRange(value, min, max, fieldName) {
    if (!Number.isSafeInteger(value) || value < min || value > max) {
      throw new RangeError(`强制剧情整数字段越界（${min}..${max}）：${fieldName}`);
    }
    return value;
  }
  function assertProbability(value, fieldName) {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError(`强制剧情概率字段越界（0..1）：${fieldName}`);
    }
    return value;
  }
  function validateForcedPlotPath(spec) {
    if (!isObject(spec)) throw new TypeError("道途强制剧情配置必须是对象");
    const pathId = typeof spec.pathId === "string" ? spec.pathId.trim() : "";
    if (!PATH_ID_RE.test(pathId) || PROTO_KEYS2.has(pathId)) {
      throw new TypeError(`道途强制剧情 pathId 无效：${String(spec.pathId)}`);
    }
    const displayName = assertSafeText(spec.displayName, `${pathId}.displayName`);
    const startAtMr = assertIntInRange(spec.startAtMr ?? 0, 0, 5, `${pathId}.startAtMr`);
    const defaultMode = spec.defaultMode ?? "camp_priority";
    if (!TRIGGER_MODES.includes(defaultMode)) {
      throw new TypeError(`道途强制剧情 defaultMode 无效：${String(defaultMode)}`);
    }
    const defaultCooldownDays = assertIntInRange(spec.defaultCooldownDays ?? 1, 0, 365, `${pathId}.defaultCooldownDays`);
    const defaultProbability = assertProbability(spec.defaultProbability ?? 1, `${pathId}.defaultProbability`);
    if (!Array.isArray(spec.stages) || spec.stages.length === 0) {
      throw new TypeError(`道途强制剧情 stages 必须是非空数组：${pathId}`);
    }
    const seenIds = /* @__PURE__ */ new Set();
    const stages = spec.stages.map((rawStage, index) => {
      if (!isObject(rawStage)) throw new TypeError(`道途强制剧情 stage[${index}] 必须是对象`);
      const id2 = typeof rawStage.id === "string" ? rawStage.id.trim() : "";
      if (!STAGE_ID_RE.test(id2) || PROTO_KEYS2.has(id2) || `${pathId}:${id2}`.length > 96) {
        throw new TypeError(`道途强制剧情 stage.id 无效：${pathId}.${String(rawStage.id)}`);
      }
      if (seenIds.has(id2)) throw new Error(`道途强制剧情 stage.id 重复：${pathId}.${id2}`);
      seenIds.add(id2);
      const enabled = assertBoolean(rawStage.enabled ?? false, `${pathId}.${id2}.enabled`);
      const label = assertSafeText(rawStage.label, `${pathId}.${id2}.label`);
      const rankLabel = assertSafeText(rawStage.rankLabel, `${pathId}.${id2}.rankLabel`);
      const minLevel = assertIntInRange(rawStage.minLevel, 1, 12, `${pathId}.${id2}.minLevel`);
      const maxLevel = assertIntInRange(rawStage.maxLevel, minLevel, 12, `${pathId}.${id2}.maxLevel`);
      const minMr = assertIntInRange(rawStage.minMr, 0, 5, `${pathId}.${id2}.minMr`);
      const maxMr = assertIntInRange(rawStage.maxMr, minMr, 5, `${pathId}.${id2}.maxMr`);
      if (!Array.isArray(rawStage.allowedActs) || rawStage.allowedActs.length === 0) {
        throw new TypeError(`道途强制剧情 allowedActs 必须是非空数组：${pathId}.${id2}`);
      }
      const allowedActs = [...new Set(rawStage.allowedActs)].map((act) => {
        if (typeof act !== "string" || !ALLOWED_ACTS.includes(act)) {
          throw new TypeError(`道途强制剧情 allowedActs 含非法幕章：${pathId}.${id2}.${String(act)}`);
        }
        return act;
      });
      const cooldownDays = assertIntInRange(rawStage.cooldownDays ?? defaultCooldownDays, 0, 365, `${pathId}.${id2}.cooldownDays`);
      const triggerMode = rawStage.triggerMode ?? defaultMode;
      if (!TRIGGER_MODES.includes(triggerMode)) {
        throw new TypeError(`道途强制剧情 triggerMode 无效：${pathId}.${id2}.${String(triggerMode)}`);
      }
      const probability = assertProbability(rawStage.probability ?? defaultProbability, `${pathId}.${id2}.probability`);
      const allowPrologue = assertBoolean(rawStage.allowPrologue ?? false, `${pathId}.${id2}.allowPrologue`);
      const allowInCombat = assertBoolean(rawStage.allowInCombat ?? false, `${pathId}.${id2}.allowInCombat`);
      const skipLowerWhenHigherReady = assertBoolean(
        rawStage.skipLowerWhenHigherReady ?? true,
        `${pathId}.${id2}.skipLowerWhenHigherReady`
      );
      const triggerWhen = assertSafeText(rawStage.triggerWhen ?? "", `${pathId}.${id2}.triggerWhen`, { allowEmpty: !enabled });
      const prompt = assertSafeText(rawStage.prompt ?? "", `${pathId}.${id2}.prompt`, { allowEmpty: !enabled });
      const outcome = assertSafeText(rawStage.outcome ?? "", `${pathId}.${id2}.outcome`, { allowEmpty: !enabled });
      const choiceHint = assertSafeText(rawStage.choiceHint ?? "", `${pathId}.${id2}.choiceHint`, { allowEmpty: true });
      return {
        id: id2,
        label,
        rankLabel,
        enabled,
        minLevel,
        maxLevel,
        minMr,
        maxMr,
        allowedActs,
        cooldownDays,
        triggerMode,
        probability,
        allowPrologue,
        allowInCombat,
        skipLowerWhenHigherReady,
        triggerWhen,
        prompt,
        outcome,
        choiceHint
      };
    });
    return freezeDeep({
      pathId,
      displayName,
      startAtMr,
      defaultMode,
      defaultCooldownDays,
      defaultProbability,
      stages
    });
  }

  // src/worldbook/paths/celestial_ascendant/forced_plots.mjs
  var forcedPlots = validateForcedPlotPath({
    pathId: "celestial_ascendant",
    displayName: "天界飞升者",
    startAtMr: 0,
    defaultMode: "camp_priority",
    defaultCooldownDays: 1,
    defaultProbability: 1,
    stages: [
      {
        id: "mr0_omen",
        label: "未觉醒前兆（空槽）",
        rankLabel: "MR 0",
        enabled: false,
        minLevel: 1,
        maxLevel: 2,
        minMr: 0,
        maxMr: 0,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 示例：'主角在营地休整或夜晚静息，棱镜圣辉与宿主的良知/决断产生最初呼应时。'
        triggerWhen: "",
        // 示例：填入梦境/感官异象正文提示词
        prompt: "",
        // 示例：填入不跨阶赋权的预期收束说明
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr1_awakening",
        label: "初阶觉醒（空槽）",
        rankLabel: "MR Ⅰ",
        enabled: false,
        minLevel: 3,
        maxLevel: 4,
        minMr: 1,
        maxMr: 1,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅰ 天界直觉与圣痕的日常显化填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr2_tempering",
        label: "圣剑淬炼（空槽）",
        rankLabel: "MR Ⅱ",
        enabled: false,
        minLevel: 5,
        maxLevel: 6,
        minMr: 2,
        maxMr: 2,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅱ 天堂之剑与救赎/惩戒倾向拉扯填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr3_crossroads",
        label: "蜕变定型抉择（空槽）",
        rankLabel: "MR Ⅲ",
        enabled: false,
        minLevel: 7,
        maxLevel: 8,
        minMr: 3,
        maxMr: 3,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅲ 光耀羽翼显形与救赎/惩戒定型分歧填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr4_ascendance",
        label: "神圣光环超凡（空槽）",
        rankLabel: "MR Ⅳ",
        enabled: false,
        minLevel: 9,
        maxLevel: 10,
        minMr: 4,
        maxMr: 4,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅳ 神圣光环、凡性边界与队友审视填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr5_apotheosis",
        label: "初展真翼（空槽）",
        rankLabel: "MR Ⅴ",
        enabled: false,
        minLevel: 11,
        maxLevel: 12,
        minMr: 5,
        maxMr: 5,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅴ 初次稳定显现天界本相、生物类型实际变化填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      }
    ]
  });

  // src/worldbook/paths/infernal_pactlord/forced_plots.mjs
  var forcedPlots2 = validateForcedPlotPath({
    pathId: "infernal_pactlord",
    displayName: "地狱契约主",
    startAtMr: 0,
    defaultMode: "camp_priority",
    defaultCooldownDays: 1,
    defaultProbability: 1,
    stages: [
      {
        id: "mr0_omen",
        label: "未觉醒前兆（空槽）",
        rankLabel: "MR 0",
        enabled: false,
        minLevel: 1,
        maxLevel: 2,
        minMr: 0,
        maxMr: 0,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕星界火花与九狱秩序/交易本能初啼的前兆填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr1_awakening",
        label: "初阶觉醒（空槽）",
        rankLabel: "MR Ⅰ",
        enabled: false,
        minLevel: 3,
        maxLevel: 4,
        minMr: 1,
        maxMr: 1,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅰ 欲望鉴识、债权直觉与契约审视填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr2_tempering",
        label: "敕令立威（空槽）",
        rankLabel: "MR Ⅱ",
        enabled: false,
        minLevel: 5,
        maxLevel: 6,
        minMr: 2,
        maxMr: 2,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅱ 地狱敕令与正式契约名录启封填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr3_crossroads",
        label: "炼狱蜕变定型（空槽）",
        rankLabel: "MR Ⅲ",
        enabled: false,
        minLevel: 7,
        maxLevel: 8,
        minMr: 3,
        maxMr: 3,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅲ 魔鬼视界、支配欲与气质定型填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr4_ascendance",
        label: "九狱法庭超凡（空槽）",
        rankLabel: "MR Ⅳ",
        enabled: false,
        minLevel: 9,
        maxLevel: 10,
        minMr: 4,
        maxMr: 4,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅳ 九狱法庭、巴托契约通则与管辖摩擦填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr5_apotheosis",
        label: "初立炼狱权柄（空槽）",
        rankLabel: "MR Ⅴ",
        enabled: false,
        minLevel: 11,
        maxLevel: 12,
        minMr: 5,
        maxMr: 5,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅴ 魔鬼生命形态成形、初立独立权柄及其行使边界填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      }
    ]
  });

  // src/worldbook/paths/immortal_lich/forced_plots.mjs
  var forcedPlots3 = validateForcedPlotPath({
    pathId: "immortal_lich",
    displayName: "永生巫妖",
    startAtMr: 0,
    defaultMode: "camp_priority",
    defaultCooldownDays: 1,
    defaultProbability: 1,
    stages: [
      {
        id: "mr0_omen",
        label: "未觉醒前兆（空槽）",
        rankLabel: "MR 0",
        enabled: false,
        minLevel: 1,
        maxLevel: 2,
        minMr: 0,
        maxMr: 0,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕负能量位面寒意与死生疏离前兆填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr1_awakening",
        label: "凡躯染霜觉醒（空槽）",
        rankLabel: "MR Ⅰ",
        enabled: false,
        minLevel: 3,
        maxLevel: 4,
        minMr: 1,
        maxMr: 1,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅰ 死灵灵视、体温下降与冥火蚀生填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr2_tempering",
        label: "星界命匣初胚（空槽）",
        rankLabel: "MR Ⅱ",
        enabled: false,
        minLevel: 5,
        maxLevel: 6,
        minMr: 2,
        maxMr: 2,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅱ 命匣载体筹备、亡者解剖与凡情褪色填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr3_crossroads",
        label: "命匣锚魂蜕变（空槽）",
        rankLabel: "MR Ⅲ",
        enabled: false,
        minLevel: 7,
        maxLevel: 8,
        minMr: 3,
        maxMr: 3,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅲ 灵魂锚定命匣、凡性献祭与不再进食呼吸填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr4_ascendance",
        label: "凋零死域超凡（空槽）",
        rankLabel: "MR Ⅳ",
        enabled: false,
        minLevel: 9,
        maxLevel: 10,
        minMr: 4,
        maxMr: 4,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅳ 躯壳容器化、人性锚点考验与亡灵统御填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr5_apotheosis",
        label: "不死之躯初成（空槽）",
        rankLabel: "MR Ⅴ",
        enabled: false,
        minLevel: 11,
        maxLevel: 12,
        minMr: 5,
        maxMr: 5,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅴ 首次稳定维持不死之躯、亡者国度与命匣重构填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      }
    ]
  });

  // src/worldbook/paths/trickster/forced_plots.mjs
  var forcedPlots4 = validateForcedPlotPath({
    pathId: "trickster",
    displayName: "诡计大师",
    startAtMr: 0,
    defaultMode: "camp_priority",
    defaultCooldownDays: 1,
    defaultProbability: 1,
    stages: [
      {
        id: "mr0_omen",
        label: "未觉醒前兆（空槽）",
        rankLabel: "MR 0",
        enabled: false,
        minLevel: 1,
        maxLevel: 2,
        minMr: 0,
        maxMr: 0,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕概率涟漪、微小反常巧合与既视感前兆填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr1_awakening",
        label: "凡躯涉诡觉醒（空槽）",
        rankLabel: "MR Ⅰ",
        enabled: false,
        minLevel: 3,
        maxLevel: 4,
        minMr: 1,
        maxMr: 1,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅰ 破绽直觉与诡命之骰的首次拨动填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr2_tempering",
        label: "荒诞巧合淬炼（空槽）",
        rankLabel: "MR Ⅱ",
        enabled: false,
        minLevel: 5,
        maxLevel: 6,
        minMr: 2,
        maxMr: 2,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅱ 荒诞巧合、错位魔术与对必然性的反叛填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr3_crossroads",
        label: "裂律行者蜕变（空槽）",
        rankLabel: "MR Ⅲ",
        enabled: false,
        minLevel: 7,
        maxLevel: 8,
        minMr: 3,
        maxMr: 3,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅲ 未发生结果的残影与破规代价审视填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr4_ascendance",
        label: "荒诞剧场超凡（空槽）",
        rankLabel: "MR Ⅳ",
        enabled: false,
        minLevel: 9,
        maxLevel: 10,
        minMr: 4,
        maxMr: 4,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅳ 荒诞剧场法则改写与秩序势力交涉填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      },
      {
        id: "mr5_apotheosis",
        label: "首度改写因果（空槽）",
        rankLabel: "MR Ⅴ",
        enabled: false,
        minLevel: 11,
        maxLevel: 12,
        minMr: 5,
        maxMr: 5,
        allowedActs: ["第一幕", "第二幕", "第三幕"],
        cooldownDays: 1,
        triggerMode: "camp_priority",
        probability: 1,
        allowPrologue: false,
        allowInCombat: false,
        skipLowerWhenHigherReady: true,
        // 建议围绕 MR Ⅴ 首度稳定触及既定因果、防占卜屏蔽与实际后果填写
        triggerWhen: "",
        prompt: "",
        outcome: "",
        choiceHint: ""
      }
    ]
  });

  // src/core/advanced-ranks.mjs
  var ADVANCED_RECEIPT_KINDS = Object.freeze([
    "public_check_failed",
    "public_check_announced",
    "hostile_hit_confirmed",
    "ally_hit_confirmed",
    "save_failed_confirmed",
    "encounter_unit_verified",
    "native_long_rest",
    "story_milestone_verified",
    "corpse_verified",
    "contract_violation_verified",
    "ally_movement_announced",
    "status_verified"
  ]);
  var paths = {
    celestial_ascendant: [
      ["星灯长明", "亲眼见到一处真实庇护所因战役后果而失去守护，或见证队伍建立新的去处。", "此前只听见的银海号声，这次从营火里传来。受庇护者认出了光，不必把主角奉作神明。它没有替人选择留下或离开。", "守护的对象从个别的人，扩展到愿意靠近的一群人。", "星灯余晖", "active", "守护范围内一名自愿友方刚被敌人命中，伤害尚未写入。", "ally_hit_confirmed", "damage_reduction", 6, 2, "short_rest", "本次伤害", "只为这一名友方减免最多 6 点该次伤害；不治疗，不消负面状态，不低于 0。"],
      ["银海誓线", "主线冲突留下明确的责任归属，且当事人已经真正在处理撤离、赔偿、追责或重建。", "巴拉基尔送来的不是神谕，而是银海中失落誓言的回音。救赎者能把求助者的名字带给证人；惩戒者能让证人在指认案件前不受胁迫。", "同样拒绝暴虐；两条路分别从挽回受害者和制止施害者着手。", "银海证言", "active", "一名自愿证人已在场，并正进行公开的交涉或作证检定。", "public_check_announced", "check_bonus", 2, 1, "short_rest", "本次公开检定", "为证人这一次交涉或作证检定 +2，不改证词、DC 或对方立场；不是测谎。"],
      ["断蔓之剑", "真实主线中的持续侵害已被定位，队伍已能指认其载体或执行者。", "过去剑只能标出一道不可逾越的线。如今圣焰先在受害者的束缚上亮起，让当事人看见哪里值得动手。", "先识别伤害从哪里延续，再落剑；惩戒不把无辜者一同判罪。", "斩缚引路", "active", "战役已确认一个仍在运作的控制来源，而且有人发起公开解除检定。", "public_check_announced", "check_bonus", 3, 2, "long_rest", "本次公开检定", "对一次已有的解除检定 +3，不直接解除诅咒、契约、支配或主线机关。"],
      ["拂晓同袍", "一场真实的主线危机迫使在场角色彼此托付，而非由主角一人解决。", "新的双翼第一次被同伴看到时，并非为接受赞颂，而是因为对方需要你守住撤退的那一步。", "光翼的力量可借给愿意接受护送的人，不代替对方决定。", "翼下通途", "active", "一名自愿友方已宣布沿规则允许的相邻路线移动。", "ally_movement_announced", "movement_allowance", 10, 2, "long_rest", "本次移动", "本次最多额外移动 10 尺；不飞越障碍、不传送、不免借机攻击。"],
      ["天门守望", "已有战役冲突完成一次可信收束，且建立了可继续承担责任的人员或安排。", "露妮娅的来信第一次不是寄给迷失者，而是寄给一个能从费伦守住门槛的同道。只开一扇门，让在场的人亲自决定要不要走。", "能在位面边缘稳定引导，但守护仍取决于真实的人、地与约定。", "天门引渡", "active", "当前剧情已确认一个可用的位面边界或安全撤离窗口及其进出规则。", "story_milestone_verified", "scene_setup", null, 4, "long_rest", "当场", "为既有通道筹备一次受护引渡；逐人同意、原门槛与风险照旧，不开新传送门。"]
    ],
    infernal_pactlord: [
      ["赤印留痕", "玩家以魔鬼权能介入的主线交易已出现真实后果，债权与担保可被当事人查证。", "一份原本能被双方各说各话的约定留下了一条火痕。有人想找证人，有人想烧掉文书，接下来要处理的是实际争议。", "识别可执行的义务不等于有权征收；言语承诺不会自动变成灵魂交易。", "熔印查证", "active", "有已签并存续的明文契约，违约已由原条款与实际履行证据确认。", "contract_violation_verified", "scene_setup", null, 1, "short_rest", "当场", "准备一次只涉及已确认条款的查证或对质；不自动没收财物、灵魂或转移债权。"],
      ["阿弗纳斯公证", "真实争议的签署方开始争论管辖、代理权限或履行证据。", "九狱的回信谈的是谁有权签字，不是授勋。对方可以承认你的印记，也可以要求真实证人或拒绝进入你的管辖。", "地狱法庭的存在感不等于任何势力承认你拥有爵位。", "印鉴公证", "active", "公开检定正在解释一份实际存在、当事人已知的契约。", "public_check_announced", "check_bonus", 2, 1, "short_rest", "本次公开检定", "对一次相关调查、历史或说服检定 +2；不得伪造有效授权或事后加条款。"],
      ["代偿账册", "主线交涉中一个已经确认的交换或盟约产生实质亏损，且当事人正在选择谁承担。", "契约在失信之外显出另一条路：债主可以接受可验证的代偿，代偿者也可以拒绝。那是谈判，不是天生有权替别人签名。", "能设计履行方式，不拥有任何人的同意。", "对价保全", "active", "一名自愿友方在维持已确认的盟约现场被敌人击中，伤害尚未写入。", "ally_hit_confirmed", "damage_reduction", 7, 2, "long_rest", "本次伤害", "仅减免该友方本次伤害最多 7 点。不产生债务、反伤或灵魂权利。"],
      ["九狱共署", "已发生的主线选择带来至少两个权力主体对同一案件的正面争执，各自意图真实存在。", "法庭中响起不止一种声音。别人有可能承认这一次裁决，却不因此宣誓效忠，也可能借你裁决留下的先例反过来对付你。", "被听见与管辖成立是两件事；授权只在实际受理范围内。", "见证敕令", "active", "正式对质仍在场，契约违约和原条款均已确认。", "contract_violation_verified", "scene_setup", null, 2, "long_rest", "当场", "把一条既有争议提交一次对质或仲裁。不越权封行动、不自动施加惩罚。"],
      ["双重授权", "通过实际战役关系取得相应位面权柄持有者的明确授权，或完成不涉及借权的独立契约成就。", "面对两种彼此冲突的力量，九狱只承认签得下来的部分。真实授予者可以附条件、撤回授权；没有授予或已失效，就走自有契约权柄的路线。", "能谈及天堂之剑或恶魔愤怒的授权，不等于有资格默认使用任何一项。", "授权附款", "active", "原授权的授予者、能力、范围、有效期和双方同意都已入账，或准备修订已存在的独立契约。", "story_milestone_verified", "scene_setup", null, 3, "long_rest", "当场", "核对并准备一次授权仪式或契约修订。借来的实际技能只由已接通、独立验证的授权规则结算，严禁凭此复制其他道途技能。"]
    ],
    immortal_lich: [
      ["第二重封蜡", "实际威胁接触过命匣、载体或其保护条件，且玩家在善后已取得可核实的线索。", "命匣还能让灵魂回来，但有人开始学会看见往返的痕迹。冷却的火焰在碎片上勾勒出可查证的接触点。", "死后的归路是有条件的安全，不是绝对不灭。", "魂锚验痕", "active", "本体确认命匣与一件证物真实存在，公开调查尚未掷骰。", "public_check_announced", "check_bonus", 2, 1, "short_rest", "本次公开检定", "仅为辨识命匣干涉痕迹的一次调查 +2，不直接得知来源、幕后真名或灵魂归属。"],
      ["灰白证人", "主线事件留下可验证的遗骸，但遗骸与灵魂未必仍在同一处。", "你第一次能清楚区分骨头上留下的创伤，与死者是否愿意开口。被占有的灵魂不会听见这道呼唤。", "能辨别所处边界，不把能碰到的尸骨视为可以征用的人。", "遗骨回勘", "active", "本体证实该遗骸可调查、尚未被消耗，且是当前案件的真实遗留物。", "corpse_verified", "scene_setup", null, 1, "scene", "当场", "在场景可观察范围内准备一次法术或调查；不虚构死者证词、不转移灵魂、不制造军势。"],
      ["拘魂裂隙", "一个明确的主线势力暴露了侵占、囚禁或毁坏魂魄的真实手段。", "裂隙打开的一瞬，你看到的不是可供取用的灵魂，而是有人在它身上钉下了什么。此后与夺魂者对抗时，你能护住这一丝回路。", "魂体可护，不自动处理灵魂的所有权或授权。", "命匣回锁", "active", "本体确认你因魂魄扰动或强制分离的一次豁免失败，尚未提交结果。", "save_failed_confirmed", "save_bonus", 3, 2, "long_rest", "本次豁免", "该次豁免 +3 并按原 DC、原骰面复算；不越过自然骰特殊规则，不复活。"],
      ["死域疆界", "真实敌人在巫妖死域附近改过一次战术后，战役确实进入后续冲突。", "曾经只能侵蚀人的黑雾，开始沿边缘合拢。盟友要不要接近，仍由他们自己判断。", "成熟的死域能暂时收束伤害，而不必拿新尸体去维持。", "枯界折伤", "active", "本体确认死域仍有效，且一名自愿友方在其内被敌命中，伤害未写入。", "ally_hit_confirmed", "damage_reduction", 8, 2, "long_rest", "本次伤害", "该一名友方本次伤害减免最多 8；不叠死域减伤，不制造尸体或恢复命匣。"],
      ["归途立碑", "一条涉及主角不死本质的真实主线已经收束，以及命匣已有能被查证的照看安排。", "一具空壳在命匣外守候。有人因此愿意托付自己的愿望，有人离开。你能承诺的是安排由谁维持，不是永远没有代价。", "保存根基与继续成长是两件事，不提前兑换真死。", "冥契继守", "active", "命匣完整且本体已确认合法守护者或受认可的封存地点。", "status_verified", "scene_setup", null, 4, "long_rest", "当场", "准备一次命匣维护或迁移，不自动加余能、不补发重构、不新增灵魂或副官。"]
    ],
    trickster: [
      ["偏门开场", "队伍随真实主线遇到一条被认为只有一种解法的障碍，且已发现第二种可执行手段。", "不是天降钥匙，而是本来就坏掉的铰链、值班表漏写的一栏、或者敌人一直没有收走的岔路。主角开始在局面落定前注意到这些。", "能发现漏洞，不让不存在的工具或证据凭空出现。", "空档借位", "active", "本体确认一个公开的易位、潜行或表演检定就要发起，且备用手段已存在。", "public_check_announced", "check_bonus", 2, 1, "short_rest", "本次公开检定", "一次对应公开检定 +2，不叠加同次荒诞改判或其他神话改骰。"],
      ["笑场错步", "一个真实敌人已经因队伍上次的花招改变站位或学会防备。", "你不重复那个笑话。如今能做的是在敌人盯着上一场的道具时，让同伴走另一小步。", "戏法需要观众做出实际反应，不能重写他们的记忆。", "场边滑步", "active", "同伴自愿移动，通道和落点仍真实可用。", "ally_movement_announced", "movement_allowance", 10, 1, "short_rest", "本次移动", "沿已有可行路径额外移动最多 10 尺；不免借机攻击或通过封锁。"],
      ["替换台词", "一段已发生的任务误会被当事人挑明，但局面尚未完全锁死。", "戏本少了一句，不是因为你抹掉了历史，而是因为有人一直没有把自己的那句说出口。", "可以借一口气补救失手，不撤销已经发生的剧情后果。", "半拍救场", "active", "一项自己的公开社交或表演检定刚失败，尚未公布或提交。", "public_check_failed", "check_bonus", 3, 2, "long_rest", "本次公开检定", "以原骰面、原 DC 加 3 复算一次；自然骰规则照旧，已落地的后果不可回滚。"],
      ["灯斜半幕", "一次已经验证的围捕、撤退或舞台冲突，让一名实际队友经历了选择后果。", "舞台灯照偏半寸，能留下真正的破绽。对手仍击中了那个地方，只是同伴终于赶在伤势落定前挪开一点。", "荒诞影响眼前可验证的结果，不制造免伤或重播整回合。", "灯影护幕", "active", "一名自愿友方在确认的战斗中被命中，伤害尚未写入。", "ally_hit_confirmed", "damage_reduction", 7, 2, "long_rest", "本次伤害", "仅减免同伴该次伤害最多 7；不替换命中对象，不叠加同一命中的神话减免。"],
      ["命运副本", "主线已有一次不可撤销的结果；玩家真切找到一条尚可向前推进的既存因果链。", "你没有撕毁原本，而是把本来被折住的一页翻开了。走另一条线，代价要由往后真正发生的事承担。", "可利用多条尚存的后路；不覆盖过去，不代写任何人的选择。", "保留异稿", "active", "主线已登记原结果与一项仍可执行、未被封死的下一步。", "story_milestone_verified", "scene_setup", null, 4, "long_rest", "当场", "整理一次备选方案及其原有先决条件，不回档、不补发战利品、不创建序列外战斗。"]
    ],
    legendary_mortal: [
      ["第二门手艺", "真实主线已经需要角色使用一门自己确实掌握的专长或技能承担关键工作。", "同伴不再问你当年放弃了什么，而是把真正难做的活交给你练熟的那双手。", "本事来自训练而不是星界火花，不要求角色拒绝信仰或魔法。", "并专取长", "active", "角色用本人已专精的技能开始一次公开的非战斗检定。", "public_check_announced", "check_bonus", 2, 0, "short_rest", "本次公开检定", "原技能 +2，不更换检定技能、不过叠凡人宗师最低骰面或额外神话改骰。"],
      ["硬仗同肩", "一个真实任务中的共同动作证明角色能把本领教给愿意合作的人。", "别人接住了你的动作节奏，并不是因为你拥有神谕，而是你终于学会说清楚：哪一步先迈。", "可传授已练成的技艺；不能赋给同伴永久熟练。", "并肩抢步", "active", "友方同意接受指挥，并已宣布可达路线上的移动。", "ally_movement_announced", "movement_allowance", 10, 0, "short_rest", "本次移动", "本次沿原路线额外移动最多 10 尺，不免反应或障碍。"],
      ["击不垮的人", "真实主线的一次挫折被主角承担，不要求玩家必须失败；已确认的长期压力可作为同等锚点。", "别人看到的是凡人倒退一步又站稳。没有第二条命借给你，只有在还未定局时再抓住一次机会。", "凡躯会受伤，也会练出辨别险情的本能。", "绝地稳身", "active", "自己的已公开非死亡豁免刚失败，且尚未提交。", "save_failed_confirmed", "save_bonus", 3, 0, "long_rest", "本次豁免", "按原掷骰、原 DC 加 3 复算；与既有传奇抗性对同一事件二选一。"],
      ["扛得住的旗", "队伍的真实任务已经中止过一次或出现险情，其后确有重组与责任分担。", "不灭的是队伍重整的办法，不是主角的肉身。你曾替别人开路，也同样有人接得住你。", "能带队承受危局，不直接加永久最大生命。", "挡在身前", "active", "可接应的自愿友方在确认的实际战斗中被命中，伤害还未写入。", "ally_hit_confirmed", "damage_reduction", 9, 0, "long_rest", "本次伤害", "该友方本次最多减免 9，不改攻击目标、不给额外动作。"],
      ["传给后来的人", "真实的长期冒险任务已有可传承成果，且现有同伴、盟友或组织愿意接过其中一部分。", "同伴将自己的笔记同你那一本放在一处。传奇不靠有人把你立成偶像，而在于人离开后也有人知道怎么做下去。", "自治的凡人道路不借火花，也不在此封死后续职业成长。", "凡人传薪", "active", "确有已验证的冒险成果与愿意接受的对象，资源和授业机会实际存在。", "story_milestone_verified", "scene_setup", null, 0, "long_rest", "当场", "准备一次实地传授或交接；不凭空发职业等级、专长、资源或新阵营声望。"]
    ]
  };
  var requirements = {
    celestial_ascendant: [
      ["willing_ally", "within_guard_area", "pending_hostile_hit", "unmodified_mythic_event"],
      ["willing_witness", "witness_present", "on_topic_public_check", "pending_roll", "unmodified_mythic_event"],
      ["verified_active_coercion", "existing_removal_check", "pending_roll", "unmodified_mythic_event"],
      ["willing_ally", "legal_route", "pending_movement", "unmodified_mythic_event"],
      ["verified_open_passage", "valid_passage_rules", "involved_travelers_consented"]
    ],
    infernal_pactlord: [
      ["signed_live_contract", "verified_contract_breach", "clause_applies", "no_new_obligation"],
      ["existing_disclosed_contract", "on_topic_public_check", "pending_roll", "unmodified_mythic_event"],
      ["willing_ally", "existing_alliance_applies", "pending_hostile_hit", "unmodified_mythic_event"],
      ["signed_live_contract", "verified_contract_breach", "actual_hearing", "accepted_jurisdiction"],
      ["formal_agreement_verified", "actual_parties_consented", "terms_and_validity_verified"]
    ],
    immortal_lich: [
      ["existing_phylactery", "physical_evidence_exists", "on_topic_public_check", "pending_roll", "unmodified_mythic_event"],
      ["usable_verified_remains", "remains_unconsumed", "relevant_existing_corpse"],
      ["actor_is_target", "actual_soul_disturbance", "save_failure_uncommitted", "unmodified_mythic_event"],
      ["willing_ally", "within_active_death_zone", "pending_hostile_hit", "unmodified_mythic_event"],
      ["intact_phylactery", "verified_lawful_custody", "actual_maintenance_site"]
    ],
    trickster: [
      ["existing_alternative_method", "on_topic_public_check", "pending_roll", "unmodified_mythic_event"],
      ["willing_ally", "legal_route", "pending_movement", "unmodified_mythic_event"],
      ["actor_is_target", "social_or_performance_check", "public_failure_uncommitted", "unmodified_mythic_event"],
      ["willing_ally", "pending_hostile_hit", "unmodified_mythic_event"],
      ["prior_story_outcome_committed", "alternative_still_available", "existing_prerequisites_kept"]
    ],
    legendary_mortal: [
      ["actor_is_target", "existing_expertise", "noncombat_public_check", "pending_roll", "unmodified_mythic_event"],
      ["willing_ally", "legal_route", "pending_movement", "unmodified_mythic_event"],
      ["actor_is_target", "public_non_death_save", "save_failure_uncommitted", "unmodified_mythic_event"],
      ["willing_ally", "can_intercept", "pending_hostile_hit", "unmodified_mythic_event"],
      ["verified_adventure_legacy", "recipient_willing", "existing_teaching_opportunity"]
    ]
  };
  function materialize(pathId, row, i) {
    const [title, milestone, scene, trait, label, kind, trigger, receipt, type, amount, costMp, limit, duration, effect] = row;
    const rank2 = i + 6, id2 = pathId + "_" + rank2;
    return Object.freeze({ id: id2, rank: rank2, title, milestone, scene, trait, power: Object.freeze({
      id: id2 + "_power",
      label,
      kind,
      trigger,
      proof: trigger,
      costMp,
      limit,
      duration,
      effect,
      receipt: Object.freeze({ event: receipt, operation: type, amount, requirements: Object.freeze(requirements[pathId][i]) }),
      resolution: Object.freeze({ type, amount })
    }) });
  }
  var ADVANCED_RANKS = Object.freeze(Object.fromEntries(Object.entries(paths).map(([pathId, rows]) => [pathId, Object.freeze(Object.fromEntries(rows.map((row, i) => [i + 6, materialize(pathId, row, i)])))])));

  // src/ui/path-growth-guide.mjs
  var MYTHIC_LEVELS = Object.freeze(MYTHIC_RANK_LEVELS.slice(0, MYTHIC_RELEASE_RANK_CAP));
  var ROMAN = ["0", "Ⅰ", "Ⅱ", "Ⅲ", "Ⅳ", "Ⅴ", "Ⅵ", "Ⅶ", "Ⅷ", "Ⅸ", "Ⅹ"];
  var validProfile = (profile, levelCap) => Number.isSafeInteger(levelCap) && levelCap !== profile?.verifiedLevelCap ? void 0 : profile;
  var FORCED_PLOTS_BY_PATH = Object.freeze({
    celestial_ascendant: forcedPlots,
    infernal_pactlord: forcedPlots2,
    immortal_lich: forcedPlots3,
    trickster: forcedPlots4
  });
  var FRACTURE_BLOCKERS = Object.freeze({
    celestial_ascendant: { key: "stalled", label: "本质裂痕「阻滞」", tip: "须在剧情中完成赎罪，解除阻滞后才可继续晋升。" },
    infernal_pactlord: { key: "backlash", label: "本质裂痕「律法反噬」", tip: "须按契约规则完成合法修复，才可继续晋升。" },
    immortal_lich: { key: "desynced", label: "命匣失谐（二阶裂痕）", tip: "须完成修复重铸，解除失谐后才可继续晋升。" },
    trickster: { key: "script_locked", label: "本质裂痕「定稿」", tip: "须打破绝对既定约束，重新夺回选择权后才可晋升。" }
  });
  var TRIGGER_MODE_LABELS = Object.freeze({
    camp_priority: "营地优先",
    camp_only: "仅营地休整",
    any_non_combat: "任意非战斗",
    immediate: "即时窗口"
  });
  function parseFloorContext(floor, flags = {}) {
    const ready = Boolean(floor && typeof floor === "object" && !Array.isArray(floor));
    const actor = ready && floor.主角 && typeof floor.主角 === "object" ? floor.主角 : null;
    const scene = ready && floor.世界与场景 && typeof floor.世界与场景 === "object" ? floor.世界与场景 : null;
    const encounter = ready && floor.当前遭遇 && typeof floor.当前遭遇 === "object" ? floor.当前遭遇 : null;
    const rawName = typeof actor?.姓名 === "string" ? actor.姓名.trim() : "";
    const actorName = rawName && !/^(?:待命名|待定|待选|未知)$/.test(rawName) ? rawName : rawName;
    const level = Number.isInteger(actor?.等级) && actor.等级 >= 1 ? actor.等级 : null;
    const chapter = typeof scene?.章节 === "string" ? scene.章节.trim() : "";
    const days = Number.isInteger(scene?.经过天数) && scene.经过天数 >= 1 ? scene.经过天数 : null;
    const timePeriod = typeof scene?.时间段 === "string" ? scene.时间段.trim() : "";
    const clock = typeof scene?.具体时间?.钟点 === "string" ? scene.具体时间.钟点.trim() : "";
    const inCombat = encounter?.战斗中 === true;
    const round = Number.isInteger(encounter?.回合数) && encounter.回合数 >= 0 ? encounter.回合数 : null;
    const {
      writable = true,
      accessible = true,
      bound = true,
      valid = true,
      generating = false,
      enabled = true
    } = flags;
    let readOnlyReason = "";
    if (!ready) readOnlyReason = "楼层未就绪";
    else if (!valid) readOnlyReason = "存档只读";
    else if (!accessible) readOnlyReason = "接口只读";
    else if (!bound) readOnlyReason = "世界书未挂载";
    else if (!enabled) readOnlyReason = "模块未启用";
    else if (generating) readOnlyReason = "生成中锁定";
    return {
      ready,
      actorName,
      level,
      chapter,
      days,
      timePeriod,
      clock,
      inCombat,
      round,
      writable: Boolean(writable && !readOnlyReason),
      readOnlyReason
    };
  }
  function renderFloorContextStrip(doc, context, { pathId = null, mr = 0, nextLevel = null, rankProfile, levelCap } = {}) {
    const strip = doc.createElement("section");
    strip.className = "mw-context-strip";
    strip.setAttribute("aria-label", "本体上下文同步");
    const pills = doc.createElement("div");
    pills.className = "mw-context-pills";
    const addPill = (text, tone = "", cls = "") => {
      if (!text) return;
      const span = doc.createElement("span");
      span.className = ["mw-ctx-pill", cls].filter(Boolean).join(" ");
      if (tone) span.dataset.tone = tone;
      span.textContent = text;
      pills.append(span);
    };
    if (!context?.ready) {
      addPill("本体楼层未就绪 · 仅可预览", "warn");
    } else {
      addPill(context.actorName || "主角待命名", "actor", "mw-ctx-actor");
      addPill(context.level != null ? "Lv." + context.level : "等级未确认", "num", "mw-ctx-num");
      if (context.chapter) addPill(context.chapter, "");
      const timeText = [
        context.days != null ? "第 " + context.days + " 天" : "",
        context.timePeriod,
        context.clock
      ].filter(Boolean).join(" · ");
      if (timeText) addPill(timeText, "num", "mw-ctx-num");
      addPill(
        context.inCombat ? "⚔ 战斗中" + (context.round != null ? " · R" + context.round : "") : "探索 / 非战",
        context.inCombat ? "combat" : "explore",
        "mw-ctx-num"
      );
    }
    if (context?.readOnlyReason && (context.ready || context.readOnlyReason !== "楼层未就绪")) {
      addPill("只读 · " + context.readOnlyReason, "warn");
    }
    strip.append(pills);
    const notes = [];
    if (pathId && mr < rankProfileMax(validProfile(rankProfile, levelCap)) && context?.level != null && Number.isInteger(nextLevel) && context.level < nextLevel) {
      notes.push("当前 Lv." + context.level + "，下阶 MR " + ROMAN[mr + 1] + " 建议 Lv." + nextLevel + "（差 " + (nextLevel - context.level) + " 级）");
    }
    if (context?.ready && !context.inCombat && ["infernal_pactlord", "immortal_lich", "trickster"].includes(pathId) && mr >= 2) {
      notes.push("当前非战斗：战场主动权能需在遭遇战中发动，探索交涉可使用下方纯文本草稿");
    }
    if (notes.length) {
      const impact = doc.createElement("p");
      impact.className = "mw-ctx-impact";
      impact.textContent = notes.join("；") + "。";
      strip.append(impact);
    }
    return strip;
  }
  function renderRoleplayDraftHelpers({ doc, button, pathId, mr = 0, state = null, draftOnly, heading = "" }) {
    if (typeof draftOnly !== "function") return null;
    const helpers = roleplayDraftHelpers(pathId, mr, state);
    if (!helpers.length) return null;
    const box = doc.createElement("section");
    box.className = "mw-draft-helpers";
    box.setAttribute("aria-label", heading || "纯文本叙事辅助草稿");
    const head = doc.createElement("div");
    head.className = "mw-draft-helpers-head";
    const title = doc.createElement("strong");
    title.className = "mw-draft-helpers-title";
    title.textContent = heading || (mr === 0 ? "未觉醒共鸣试探（纯文本草稿）" : "常驻与探索演练（纯文本草稿）");
    const note = doc.createElement("span");
    note.className = "mw-draft-helpers-note";
    note.textContent = "仅填入输入框，不改写存档与骰点";
    head.append(title, note);
    box.append(head);
    const list = doc.createElement("div");
    list.className = "mw-draft-helpers-list";
    for (const item of helpers) {
      const row = doc.createElement("article");
      row.className = "mw-draft-helper-item";
      const copy = doc.createElement("div");
      copy.className = "mw-draft-helper-copy";
      const top = doc.createElement("div");
      top.className = "mw-draft-helper-top";
      const name = doc.createElement("strong");
      name.textContent = item.label;
      const cost = doc.createElement("span");
      cost.className = "mw-draft-helper-cost";
      cost.textContent = item.cost;
      top.append(name, cost);
      const desc = doc.createElement("p");
      desc.textContent = item.summary;
      copy.append(top, desc);
      const btn = button("拟定" + item.label, () => draftOnly(item.text), "mw-draft-helper-btn");
      row.append(copy, btn);
      list.append(row);
    }
    box.append(list);
    return box;
  }

  // src/ui/workspace-style.mjs
  var workspaceStyles = `
#bg3-mythic-panel[data-mythic-workspace]{
  --mw-bg:var(--bg3h-sf,#1b212d);
  --mw-sf2:var(--bg3h-sf2,#222937);
  --mw-head:var(--bg3h-sf2,#222937);
  --mw-hero-deep:var(--bg3h-bg,#141821);
  --mw-line:var(--bg3h-rule,rgba(209,169,102,.3));
  --mw-hero-edge:var(--bg3h-gold,#c99f59);
  --mw-ink:var(--bg3h-ink,#efe5d4);
  --mw-soft:var(--bg3h-muted,#b5a285);
  --mw-accent:var(--bg3h-title,#f2d497);
  --mw-gold:var(--bg3h-gold,#c99f59);
  --mw-gold2:var(--bg3h-gold2,#e8c47a);
  --mw-pri:var(--bg3h-pri,linear-gradient(135deg,#46331c,#634621 52%,#3d2b16));
  --mw-priI:var(--bg3h-priI,#fff5df);
  --mw-priB:var(--bg3h-priB,#e0b76a);
  --mw-edge-top:rgba(235,212,165,.34);
  --mw-glow:rgba(209,169,102,.14);
  --mw-selection:rgba(209,169,102,.13);
  --mw-ok:var(--bg3h-ok,rgba(46,125,94,.22));
  --mw-okI:var(--bg3h-okI,#a8ebd0);
  --mw-okB:var(--bg3h-okB,rgba(116,204,168,.46));
  --mw-warn:var(--bg3h-warn,rgba(196,126,42,.24));
  --mw-warnI:var(--bg3h-warnI,#ffdf9e);
  --mw-warnB:var(--bg3h-warnB,rgba(235,180,90,.62));
  --mw-err:var(--bg3h-err,rgba(176,58,48,.24));
  --mw-errI:var(--bg3h-errI,#ffc4bc);
  --mw-errB:var(--bg3h-errB,rgba(226,110,98,.54));
  --mw-tide:#4fa3a8;
  --mw-tideI:#aee6e8;
  --mw-shadow:0 4px 14px rgba(0,0,0,.22);
  --mw-inset:12px;
  --mw-gap:6px;
  --mw-radius:8px;
  position:relative;inset:auto;margin:0;padding:0;width:100%;max-width:none;max-height:none;
  display:block;box-sizing:border-box;border:0;background:none;color:var(--mw-ink);
  border-radius:0;overflow:visible;box-shadow:none;min-width:0;height:auto;min-height:0;
  font-variant-numeric:normal;
}
#bg3-mythic-panel[data-mythic-workspace][data-theme=parchment]{
  --mw-bg:var(--bg3h-sf,#fffdf7);
  --mw-sf2:var(--bg3h-sf2,#f4ead6);
  --mw-head:var(--bg3h-sf2,#f4ead6);
  --mw-hero-deep:var(--bg3h-bg,#faf4e8);
  --mw-line:var(--bg3h-rule,rgba(154,117,66,.3));
  --mw-hero-edge:var(--bg3h-gold,#9a7542);
  --mw-ink:var(--bg3h-ink,#2d241c);
  --mw-soft:var(--bg3h-muted,#6c543b);
  --mw-accent:var(--bg3h-title,#5b3818);
  --mw-gold:var(--bg3h-gold,#9a7542);
  --mw-gold2:var(--bg3h-gold2,#b88d4b);
  --mw-pri:var(--bg3h-pri,linear-gradient(135deg,#1d4940,#265c51 54%,#193d36));
  --mw-priI:var(--bg3h-priI,#fcf7eb);
  --mw-priB:var(--bg3h-priB,#b99252);
  --mw-edge-top:rgba(255,250,238,.72);
  --mw-glow:rgba(154,117,66,.12);
  --mw-selection:rgba(154,117,66,.12);
  --mw-ok:var(--bg3h-ok,#e5f3eb);
  --mw-okI:var(--bg3h-okI,#1c593e);
  --mw-okB:var(--bg3h-okB,#86bfa2);
  --mw-warn:var(--bg3h-warn,#f9edd2);
  --mw-warnI:var(--bg3h-warnI,#7a480d);
  --mw-warnB:var(--bg3h-warnB,#cfa054);
  --mw-err:var(--bg3h-err,#fae7e4);
  --mw-errI:var(--bg3h-errI,#87261e);
  --mw-errB:var(--bg3h-errB,#d48c84);
  --mw-tide:#1d646e;
  --mw-tideI:#1d646e;
  --mw-shadow:0 4px 12px rgba(42,27,12,.09);
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=celestial_ascendant]{
  --mw-accent:var(--bg3h-title,#f2d497);
  --mw-hero-edge:var(--bg3h-gold,#c99f59);
  --mw-glow:rgba(232,196,122,.14);
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=celestial_ascendant][data-theme=parchment]{
  --mw-accent:#684214;
  --mw-hero-edge:#9a7542;
  --mw-glow:rgba(154,117,66,.13);
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=infernal_pactlord]{
  --mw-accent:#efad86;
  --mw-hero-edge:#a55e42;
  --mw-glow:rgba(201,77,88,.14);
  --mw-selection:rgba(196,98,64,.14);
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=infernal_pactlord][data-theme=parchment]{
  --mw-accent:#7b2f20;
  --mw-hero-edge:#9e5940;
  --mw-glow:rgba(155,44,55,.11);
  --mw-selection:rgba(155,68,48,.11);
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=immortal_lich]{
  --mw-accent:#9cd8cf;
  --mw-hero-edge:#538882;
  --mw-glow:rgba(79,163,168,.15);
  --mw-selection:rgba(79,163,168,.13);
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=immortal_lich][data-theme=parchment]{
  --mw-accent:#1a524b;
  --mw-hero-edge:#587f76;
  --mw-glow:rgba(29,100,110,.11);
  --mw-selection:rgba(29,100,110,.10);
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=trickster]{
  --mw-accent:#d6aef4;
  --mw-hero-edge:#8c6aa8;
  --mw-glow:rgba(156,126,224,.15);
  --mw-selection:rgba(156,126,224,.13);
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=trickster][data-theme=parchment]{
  --mw-accent:#5e2973;
  --mw-hero-edge:#7f6094;
  --mw-glow:rgba(104,52,138,.11);
  --mw-selection:rgba(104,52,138,.10);
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=legendary_mortal]{
  --mw-accent:var(--bg3h-title,#f2d497);
  --mw-hero-edge:var(--bg3h-gold,#c99f59);
  --mw-glow:rgba(209,169,102,.14);
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=legendary_mortal][data-theme=parchment]{
  --mw-accent:#5b3818;
  --mw-hero-edge:#9a7542;
  --mw-glow:rgba(154,117,66,.12);
}

#bg3-mythic-panel[data-mythic-workspace]:focus{outline:none}
#bg3-mythic-panel[data-mythic-workspace] [hidden]{display:none!important}
#bg3-mythic-panel[data-mythic-workspace] :is(.mp-skin-frame,.ct-frame,.if-rim){display:none}
#bg3-mythic-panel[data-mythic-workspace] .mp-body{display:block;min-width:0;padding:0;max-height:none;overflow:visible}
#bg3-mythic-panel[data-mythic-workspace] :is(button,summary){min-height:44px;min-width:44px}

/* Compact, L2-elevated unified header with 1px top gradient accent & subtle <=0.16 corner glow */
#bg3-mythic-panel[data-mythic-workspace] .mw-header{
  position:relative;display:grid;grid-template-columns:48px minmax(0,1fr) auto auto;
  align-items:center;gap:10px;padding:8px 10px 8px 12px;margin:0 0 6px;
  border:1px solid var(--mw-line);border-radius:var(--mw-radius);
  background-color:var(--mw-head);
  background-image:
    linear-gradient(90deg,transparent 6%,var(--mw-edge-top) 50%,transparent 94%),
    radial-gradient(ellipse at 6% 0%,var(--mw-glow),transparent 62%),
    linear-gradient(155deg,var(--mw-head),var(--mw-hero-deep));
  background-size:100% 1px,100% 100%,100% 100%;
  background-position:top,0 0,0 0;
  background-repeat:no-repeat;
  color:var(--mw-ink);box-shadow:var(--mw-shadow);
}
#bg3-mythic-panel[data-mythic-workspace] .mw-crest{
  position:relative;display:grid;place-items:center;width:48px;height:48px;min-width:0;flex:none;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-crest > :is(img,svg){
  position:relative;width:100%;height:100%;max-height:48px;object-fit:contain;filter:drop-shadow(0 2px 5px rgba(0,0,0,.35));
}
#bg3-mythic-panel[data-mythic-workspace] .mw-identity{
  display:grid;gap:3px;align-content:center;text-align:left;min-width:0;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-name{
  margin:0;font:700 clamp(1.08rem,2.4vw,1.38rem)/1.2 var(--bg3h-serif,"Noto Serif SC","Songti SC",Georgia,serif);
  color:var(--mw-accent);letter-spacing:.04em;overflow-wrap:anywhere;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-identity .mp-small,
#bg3-mythic-panel[data-mythic-workspace] .mw-status{
  color:var(--mw-soft);font-size:11.5px;line-height:1.3;font-variant-numeric:tabular-nums;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-status{display:flex;gap:3px 5px;flex-wrap:wrap}
#bg3-mythic-panel[data-mythic-workspace] .mw-status span{
  border:1px solid var(--mw-line);background:var(--mw-selection);padding:1px 6px;border-radius:4px;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-tags{
  display:flex;flex-direction:column;align-items:flex-end;gap:3px;text-align:right;min-width:0;
  font-variant-numeric:tabular-nums;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-rank{
  padding:1px 7px;border:1px solid var(--mw-line);color:var(--mw-accent);
  background:var(--mw-selection);border-radius:4px;
  font:700 12px/1.35 Georgia,serif;letter-spacing:.06em;white-space:nowrap;
  font-variant-numeric:tabular-nums;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-meter{display:grid;justify-items:end;gap:2px}
#bg3-mythic-panel[data-mythic-workspace] .mw-meter-label{
  display:flex;gap:5px;align-items:baseline;justify-content:flex-end;white-space:nowrap;
  color:var(--mw-soft);font-size:11px;font-variant-numeric:tabular-nums;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-meter-label b{color:var(--mw-ink);font-size:12px;font-variant-numeric:tabular-nums}
#bg3-mythic-panel[data-mythic-workspace] .mw-meter small{color:var(--mw-soft);font-size:10.5px;font-variant-numeric:tabular-nums}
#bg3-mythic-panel[data-mythic-workspace] .mw-crystals{display:flex;gap:4px;justify-content:flex-end;padding:1px 0}
#bg3-mythic-panel[data-mythic-workspace] .mw-crystals span{
  display:block;width:8px;height:11px;
  clip-path:polygon(50% 0,100% 27%,100% 73%,50% 100%,0 73%,0 27%);
  background:var(--mw-line);
}
#bg3-mythic-panel[data-mythic-workspace] .mw-crystals .mw-charged{background:var(--mw-accent)}

#bg3-mythic-panel[data-mythic-workspace] .mw-toolbar{
  display:flex;align-items:center;justify-content:flex-end;gap:4px;flex:none;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-entry-top{
  display:flex;align-items:center;justify-content:space-between;gap:6px;margin:0 0 6px;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-entry-top .mw-context-strip{flex:1 1 auto;margin:0}
#bg3-mythic-panel[data-mythic-workspace] .mw-toolbar :is(.mp-close,.mw-settings){
  color:var(--mw-soft);background:var(--mw-bg);border:1px solid var(--mw-line);
  box-shadow:none;border-radius:6px;position:static;min-width:44px;width:44px;min-height:44px;padding:0;font-size:1rem;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-toolbar button:is(:hover,[aria-expanded=true]){
  background:var(--mw-selection);border-color:var(--mw-hero-edge);color:var(--mw-accent);
}

/* Base Floor Context Strip (本体上下文同步条) */
#bg3-mythic-panel[data-mythic-workspace] .mw-context-strip{
  display:flex;flex-direction:column;gap:3px;padding:5px 10px;margin:0 0 6px;
  border:1px solid var(--mw-line);border-radius:7px;background:var(--mw-hero-deep);min-width:0;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-context-pills{
  display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;min-width:0;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-ctx-pill{
  display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;
  border:1px solid var(--mw-line);background:var(--mw-bg);color:var(--mw-ink);
  font-size:11.5px;line-height:1.35;white-space:nowrap;font-variant-numeric:tabular-nums;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-ctx-pill[data-tone=actor]{color:var(--mw-accent);font-weight:600}
#bg3-mythic-panel[data-mythic-workspace] .mw-ctx-pill[data-tone=combat]{background:var(--mw-err);border-color:var(--mw-errB);color:var(--mw-errI);font-weight:600}
#bg3-mythic-panel[data-mythic-workspace] .mw-ctx-pill[data-tone=explore]{background:rgba(79,163,168,.12);border-color:rgba(79,163,168,.38);color:var(--mw-tideI)}
#bg3-mythic-panel[data-mythic-workspace] .mw-ctx-pill[data-tone=warn]{background:var(--mw-warn);border-color:var(--mw-warnB);color:var(--mw-warnI);font-weight:600}
#bg3-mythic-panel[data-mythic-workspace] .mw-ctx-impact{
  margin:0;font-size:11.5px;line-height:1.35;color:var(--mw-soft);overflow-wrap:anywhere;font-variant-numeric:tabular-nums;
}

/* Navigation Tabs */
#bg3-mythic-panel[data-mythic-workspace] .mw-nav{
  display:flex;align-items:stretch;gap:6px;border-bottom:1px solid var(--mw-line);
  padding:0 0 6px;margin:0 0 8px;flex-wrap:wrap;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-nav button{
  display:inline-flex;align-items:center;justify-content:center;gap:5px;
  background:transparent;color:var(--mw-soft);border:1px solid transparent;border-radius:6px;
  box-shadow:none;min-height:44px;padding:4px 12px;font-size:12.5px;font-weight:600;min-width:78px;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-nav button:hover{
  background:var(--mw-selection);color:var(--mw-ink);
}
#bg3-mythic-panel[data-mythic-workspace] .mw-nav button[aria-pressed=true]{
  background:var(--mw-selection);color:var(--mw-accent);
  border-color:var(--mw-line);border-bottom-color:var(--mw-accent);
  box-shadow:inset 0 -2px 0 var(--mw-accent);
}
#bg3-mythic-panel[data-mythic-workspace] .mw-nav-mark{font-size:11px;opacity:.75}

/* Work Area & Cards (L1 on L0 with 1px top accent) */
#bg3-mythic-panel[data-mythic-workspace] .mw-work{position:relative;min-width:0;overflow:visible;overflow-wrap:anywhere}
#bg3-mythic-panel[data-mythic-workspace] .mw-work :is(.ct-content,.mp-stack,.if-content){min-width:0;max-width:100%}
#bg3-mythic-panel[data-mythic-workspace] .mw-work :is([data-mythic-page],.ct-tools){border-color:var(--mw-line);box-shadow:none}
#bg3-mythic-panel[data-mythic-workspace] .mw-work :is(.ct-block,.mp-box){
  border-radius:var(--mw-radius);background:var(--mw-bg);border:1px solid var(--mw-line);box-shadow:var(--mw-shadow);
  background-image:linear-gradient(90deg,transparent 6%,var(--mw-edge-top) 50%,transparent 94%);
  background-size:100% 1px;background-position:top;background-repeat:no-repeat;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-work :is(.ct-block,.mp-box)::before,
#bg3-mythic-panel[data-mythic-workspace] .mw-work :is(.ct-block,.mp-box)::after{display:none}
#bg3-mythic-panel[data-mythic-workspace] .mw-work :is(.ct-title,[data-mythic-page] > .mp-heading){
  color:var(--mw-accent);font:700 1rem/1.35 var(--bg3h-serif,"Noto Serif SC","Songti SC",Georgia,serif);letter-spacing:.04em;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-diagnostics{
  margin:8px 0 0;padding:10px var(--mw-inset);background:var(--mw-bg);border:1px solid var(--mw-line);border-radius:var(--mw-radius);
}
#bg3-mythic-panel[data-mythic-workspace] .mw-work > .mp-note:empty{display:none}
#bg3-mythic-panel[data-mythic-workspace] .mw-work > .mp-row{margin-top:8px}

/* Feedback & Draft Action Controls */
#bg3-mythic-panel[data-mythic-workspace] .mw-feedback{
  display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px 10px;
  margin:0 0 8px;padding:7px var(--mw-inset);color:var(--mw-ink);
  border:1px solid var(--mw-line);border-inline-start:3px solid var(--mw-hero-edge);
  border-radius:4px var(--mw-radius) var(--mw-radius) 4px;background:var(--mw-sf2);
}
#bg3-mythic-panel[data-mythic-workspace] .mw-feedback:has(.mp-note:empty):not(:has(button)){display:none}
#bg3-mythic-panel[data-mythic-workspace] .mw-feedback .mp-note{color:var(--mw-ink);font-size:12.5px;font-weight:600;line-height:1.4}
#bg3-mythic-panel[data-mythic-workspace] .mw-feedback-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#bg3-mythic-panel[data-mythic-workspace] .mw-feedback-actions button{
  padding:4px 10px;color:var(--mw-accent);border:1px solid var(--mw-line);background:var(--mw-bg);border-radius:6px;font-size:12px;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-feedback-actions button:hover{
  border-color:var(--mw-hero-edge);background:var(--mw-selection);
}
#bg3-mythic-panel[data-mythic-workspace] .mw-draft-text{grid-column:1/-1;color:var(--mw-soft);font-size:12px}
#bg3-mythic-panel[data-mythic-workspace] .mw-draft-text summary{display:flex;align-items:center;gap:6px;cursor:pointer;min-height:44px}
#bg3-mythic-panel[data-mythic-workspace] .mw-draft-text summary::before{content:'▸';color:var(--mw-accent)}
#bg3-mythic-panel[data-mythic-workspace] .mw-draft-text[open] summary::before{content:'▾'}
#bg3-mythic-panel[data-mythic-workspace] .mw-draft-text p,
#bg3-mythic-panel[data-mythic-workspace] .mw-review-draft{
  margin:0 0 4px;padding:6px 10px;border-inline-start:2px solid var(--mw-line);
  background:var(--mw-selection);color:var(--mw-ink);font-size:12.5px;line-height:1.5;white-space:pre-wrap;user-select:text;
}
#bg3-mythic-panel[data-mythic-workspace] .mw-review-draft{margin:6px 0 8px}
#bg3-mythic-panel[data-mythic-workspace] .mw-review-error{color:var(--mw-errI);font-size:12.5px;margin-top:6px}
#bg3-mythic-panel[data-mythic-workspace] .mw-review-error:empty{display:none}

/* Sticky Review Bar */
#bg3-mythic-panel[data-mythic-workspace] .ct-review:not([hidden]){
  position:sticky;bottom:0;z-index:5;margin:6px 0 0;width:auto;max-width:none;inset:auto;transform:none;
  color:var(--mw-ink);background:var(--mw-sf2);border:1px solid var(--mw-hero-edge);
  border-top:2px solid var(--mw-accent);border-radius:var(--mw-radius);
  padding:9px var(--mw-inset);box-shadow:0 -8px 24px rgba(0,0,0,.35);
}
#bg3-mythic-panel[data-mythic-workspace] .ct-review .ct-review-copy{display:grid;gap:4px;margin-bottom:6px}
#bg3-mythic-panel[data-mythic-workspace] .ct-review .mp-heading{line-height:1.35;font-size:15px;letter-spacing:.03em;color:var(--mw-accent)}
#bg3-mythic-panel[data-mythic-workspace] .ct-review .mp-accent{
  background:var(--mw-pri);color:var(--mw-priI);border-color:var(--mw-priB);
}

/* Growth Guide (Blockers + Read-only Milestones) & Pure-text Draft Helpers */
#bg3-mythic-panel .mw-guide{display:grid;gap:8px;margin-top:6px;font-variant-numeric:tabular-nums}
#bg3-mythic-panel .mw-blockers,
#bg3-mythic-panel .mw-milestones,
#bg3-mythic-panel .mw-draft-helpers{
  border:1px solid var(--mw-line,var(--edge));border-radius:var(--mw-radius,8px);
  background:var(--mw-hero-deep,var(--bg));padding:8px 10px;display:grid;gap:6px;
}
#bg3-mythic-panel .mw-guide-head,
#bg3-mythic-panel .mw-draft-helpers-head{
  display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;
}
#bg3-mythic-panel .mw-guide-title,
#bg3-mythic-panel .mw-draft-helpers-title{
  margin:0;font-size:13px;font-weight:700;color:var(--mw-accent,var(--gold));
}
#bg3-mythic-panel .mw-draft-helpers-note{font-size:11.5px;color:var(--mw-soft,var(--soft))}
#bg3-mythic-panel .mw-guide-badge,
#bg3-mythic-panel .mw-milestone-pill,
#bg3-mythic-panel .mw-draft-helper-cost{
  display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;font-size:11px;font-weight:600;
  border:1px solid var(--mw-line,var(--edge));background:var(--mw-bg,var(--layer));color:var(--mw-ink,var(--ink));
  font-variant-numeric:tabular-nums;
}
#bg3-mythic-panel .mw-guide-badge[data-tone=ok],
#bg3-mythic-panel .mw-milestone-pill[data-tone=completed]{background:var(--mw-ok);border-color:var(--mw-okB);color:var(--mw-okI)}
#bg3-mythic-panel .mw-guide-badge[data-tone=wait],
#bg3-mythic-panel .mw-milestone-pill[data-tone=eligible]{background:var(--mw-warn);border-color:var(--mw-warnB);color:var(--mw-warnI)}
#bg3-mythic-panel .mw-milestone-pill[data-tone=triggered]{background:rgba(79,163,168,.16);border-color:rgba(79,163,168,.46);color:var(--mw-tideI)}
#bg3-mythic-panel .mw-check-list,
#bg3-mythic-panel .mw-milestone-list{list-style:none;margin:0;padding:0;display:grid;gap:5px}
#bg3-mythic-panel .mw-check-item{
  display:grid;grid-template-columns:20px minmax(0,1fr);gap:6px;align-items:start;
  padding:5px 7px;border-radius:6px;border:1px solid var(--mw-line,var(--edge));background:var(--mw-bg,var(--layer));
}
#bg3-mythic-panel .mw-check-mark{
  display:grid;place-items:center;width:18px;height:18px;border-radius:50%;font-size:11px;font-weight:700;margin-top:1px;
  border:1px solid var(--mw-line,var(--edge));
}
#bg3-mythic-panel .mw-check-item[data-met=true] .mw-check-mark{background:var(--mw-ok);border-color:var(--mw-okB);color:var(--mw-okI)}
#bg3-mythic-panel .mw-check-item[data-met=false] .mw-check-mark{background:var(--mw-warn);border-color:var(--mw-warnB);color:var(--mw-warnI)}
#bg3-mythic-panel .mw-check-copy{display:grid;gap:1px;min-width:0}
#bg3-mythic-panel .mw-check-copy strong{font-size:12px;color:var(--mw-ink,var(--ink))}
#bg3-mythic-panel .mw-check-copy p,
#bg3-mythic-panel .mw-milestones-meta,
#bg3-mythic-panel .mw-milestone-sub,
#bg3-mythic-panel .mw-draft-helper-copy p{
  margin:0;font-size:11.5px;line-height:1.4;color:var(--mw-soft,var(--soft));overflow-wrap:anywhere;
}
#bg3-mythic-panel .mw-milestones-summary{
  cursor:pointer;display:flex;align-items:center;gap:6px;min-height:44px;font-weight:600;
  color:var(--mw-accent,var(--gold));font-size:12.5px;list-style:none;
}
#bg3-mythic-panel .mw-milestones-summary::-webkit-details-marker{display:none}
#bg3-mythic-panel .mw-milestones-summary::before{content:'▸';color:var(--mw-accent,var(--gold))}
#bg3-mythic-panel .mw-milestones[open] .mw-milestones-summary::before{content:'▾'}
#bg3-mythic-panel .mw-milestone-item{
  padding:6px 8px;border-radius:6px;border:1px solid var(--mw-line,var(--edge));
  background:var(--mw-bg,var(--layer));display:grid;gap:2px;
}
#bg3-mythic-panel .mw-milestone-top{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
#bg3-mythic-panel .mw-milestone-top strong{font-size:12px;color:var(--mw-ink,var(--ink))}
#bg3-mythic-panel .mw-draft-helpers-list{display:grid;gap:6px}
#bg3-mythic-panel .mw-draft-helper-item{
  display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;
  padding:6px 8px;border-radius:6px;border:1px solid var(--mw-line,var(--edge));background:var(--mw-bg,var(--layer));
}
#bg3-mythic-panel .mw-draft-helper-copy{flex:1 1 180px;display:grid;gap:2px;min-width:0}
#bg3-mythic-panel .mw-draft-helper-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#bg3-mythic-panel .mw-draft-helper-top strong{font-size:12.5px;color:var(--mw-ink,var(--ink))}
#bg3-mythic-panel .mw-draft-helper-btn{
  flex:none;min-height:44px;padding:5px 11px;border-radius:6px;font-size:12px;font-weight:600;
  border:1px solid var(--mw-line,var(--edge));background:var(--mw-sf2,var(--layer));color:var(--mw-accent,var(--gold));
}
#bg3-mythic-panel .mw-draft-helper-btn:hover{border-color:var(--mw-hero-edge,var(--gold));background:var(--mw-selection)}

/* Entry Grid overrides inside workspace */
#bg3-mythic-panel[data-mythic-workspace] .mpe-entry{padding:0}
#bg3-mythic-panel[data-mythic-workspace] .mpe-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr))}
#bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-single]{grid-template-columns:minmax(0,36rem)}
#bg3-mythic-panel[data-mythic-workspace] .mpe-card[data-path=infernal_pactlord] .mpe-choose{
  background:linear-gradient(135deg,#5a271c,#7a3727);border-color:#c2785b;color:#fff2e8;
}
#bg3-mythic-panel[data-mythic-workspace][data-theme=parchment] .mpe-card[data-path=infernal_pactlord] .mpe-choose{
  background:linear-gradient(135deg,#742c1d,#8f3a28);border-color:#a86048;color:#fcf7eb;
}

/* Motion Settings (Hub v2 lite / static / prefers-reduced-motion) */
#bg3-floating-hub-root[data-motion="static"] #bg3-mythic-panel *,
#bg3-floating-hub-root[data-motion="static"] #bg3-mythic-panel *::before,
#bg3-floating-hub-root[data-motion="static"] #bg3-mythic-panel *::after,
#bg3-floating-hub-root[data-motion="lite"] #bg3-mythic-panel *,
#bg3-floating-hub-root[data-motion="lite"] #bg3-mythic-panel *::before,
#bg3-floating-hub-root[data-motion="lite"] #bg3-mythic-panel *::after{
  animation:none!important;
  transition:none!important;
}
@media(prefers-reduced-motion:reduce){
  #bg3-mythic-panel *,
  #bg3-mythic-panel *::before,
  #bg3-mythic-panel *::after{
    animation:none!important;
    transition:none!important;
  }
}

/* 390px Mobile Responsive Layout: Zero absolute-toolbar overlap, >=44px targets, zero horizontal overflow */
@media(max-width:480px){
  #bg3-mythic-panel[data-mythic-workspace]{--mw-inset:10px;--mw-gap:6px}
  #bg3-mythic-panel[data-mythic-workspace] .mw-header{
    grid-template-columns:44px minmax(0,1fr) auto;
    grid-template-rows:auto auto;
    gap:6px 8px;
    padding:8px var(--mw-inset);
  }
  #bg3-mythic-panel[data-mythic-workspace] .mw-crest{grid-column:1;grid-row:1;width:44px;height:44px}
  #bg3-mythic-panel[data-mythic-workspace] .mw-identity{grid-column:2;grid-row:1;min-width:0}
  #bg3-mythic-panel[data-mythic-workspace] .mw-header .mw-name{font-size:1.06rem}
  #bg3-mythic-panel[data-mythic-workspace] .mw-toolbar{
    position:static;grid-column:3;grid-row:1;align-self:start;justify-self:end;
  }
  #bg3-mythic-panel[data-mythic-workspace] .mw-header .mw-tags{
    position:static;grid-column:1/-1;grid-row:2;
    flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;
    padding-top:6px;border-top:1px solid var(--mw-line);text-align:left;gap:6px;
  }
  #bg3-mythic-panel[data-mythic-workspace] .mw-meter{justify-items:start}
  #bg3-mythic-panel[data-mythic-workspace] .mw-meter-label{justify-content:flex-start}
  #bg3-mythic-panel[data-mythic-workspace] .mw-crystals{justify-content:flex-start}
  #bg3-mythic-panel[data-mythic-workspace] .mw-entry-top{align-items:flex-start}
  #bg3-mythic-panel[data-mythic-workspace] .mw-nav{gap:4px}
  #bg3-mythic-panel[data-mythic-workspace] .mw-nav button{flex:1 1 0;min-width:0;padding:4px 6px;font-size:12px}
  #bg3-mythic-panel[data-mythic-workspace] .mw-feedback{grid-template-columns:minmax(0,1fr);gap:6px;padding:7px var(--mw-inset)}
  #bg3-mythic-panel[data-mythic-workspace] .mw-feedback-actions button{flex:1 1 auto}
  #bg3-mythic-panel[data-mythic-workspace] .ct-review:not([hidden]){padding:8px var(--mw-inset)}
  #bg3-mythic-panel .mw-draft-helper-btn{width:100%}
}
`;
  var triadCss = `
#bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-triad]{grid-template-columns:repeat(3,minmax(0,1fr))}
@media(max-width:740px){#bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-triad]{grid-template-columns:minmax(0,1fr)}}

#bg3-mythic-panel[data-mythic-workspace] .mpe-card[data-path=immortal_lich] .mpe-choose{
  background:linear-gradient(135deg,#1d4940,#265c51);border-color:#69a89a;color:#eefaf6;
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=immortal_lich] .mw-header .mw-name,
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=immortal_lich] .mw-rank{color:var(--li-accent)}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=immortal_lich] .mw-header .mw-crystals .mw-charged{
  background:var(--li-accent);border-color:var(--li-rule);
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=immortal_lich] .mw-nav button[aria-pressed=true]{
  color:var(--li-accent);border-color:var(--li-rule);box-shadow:inset 0 -2px 0 var(--li-accent);
}
@media(min-width:741px){
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-triad]{gap:10px}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-entry:has([data-triad]){padding:6px 4px}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-entry:has([data-triad]) .mpe-head{padding:4px 3px 8px}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-triad] .mpe-card{gap:8px}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-triad] .mpe-preview{padding-top:8px;gap:8px}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-triad] .mpe-mast{display:grid;justify-items:center;text-align:center;gap:4px}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-triad] .mpe-emblem{width:56px}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-triad] h3{font-size:clamp(1.04rem,1.8vw,1.35rem);white-space:nowrap}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-triad] .mpe-description{line-height:1.45;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-triad] .mpe-detail p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
}

#bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet]{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#bg3-mythic-panel[data-mythic-workspace] .mpe-card[data-path=trickster]{--sigil-glow:rgba(156,126,224,.14)}
#bg3-mythic-panel[data-mythic-workspace] .mpe-card[data-path=trickster] .mpe-choose{
  background:linear-gradient(135deg,#3e2a57,#563b7a);border-color:#a587ce;color:#f7f0ff;
}
#bg3-mythic-panel[data-mythic-workspace][data-theme=parchment] .mpe-card[data-path=trickster] .mpe-choose{
  background:linear-gradient(135deg,#5a2c6b,#733a87);border-color:#8b64a3;color:#fcf7eb;
}
@media(max-width:600px){#bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet]{grid-template-columns:minmax(0,1fr)}}

@media(min-width:601px){
  #bg3-mythic-panel[data-mythic-workspace] .mpe-entry:has([data-quartet]){padding:2px 4px}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-entry:has([data-quartet]) .mpe-head{padding:2px 4px 6px}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-entry:has([data-quartet]) .mpe-kicker{display:none}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-entry:has([data-quartet]) .mpe-title{font-size:1.45rem}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet] .mpe-card{gap:5px;padding:8px 10px}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet] .mpe-emblem{width:40px}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet] .mpe-origin,
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet] .mpe-rank{font-size:.72em}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet] h3{font-size:1.06rem}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet] .mpe-description,
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet] .mpe-detail p{
    display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:1.35;font-size:.82em;
  }
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet] .mpe-preview{padding-top:5px;gap:6px}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet] .mpe-icon{width:34px;height:34px}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet] .mpe-detail strong{font-size:.9em}
}

#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=trickster] .mw-header{
  background-color:var(--mw-head);
  background-image:
    linear-gradient(90deg,transparent 6%,var(--mw-edge-top) 50%,transparent 94%),
    radial-gradient(ellipse at 10% 0%,var(--mw-glow),transparent 62%),
    linear-gradient(155deg,var(--mw-head),var(--mw-hero-deep));
  background-size:100% 1px,100% 100%,100% 100%;
  background-position:top,0 0,0 0;
  background-repeat:no-repeat;
  border-color:var(--tk-line);
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=trickster] .mw-header .mw-crystals .mw-charged{
  background:var(--tk-accent);border-color:var(--tk-accent);
}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=trickster] .mw-rank{color:var(--tk-accent)}
#bg3-mythic-panel[data-mythic-workspace][data-mythic-path=trickster] .tk-toggle input[type=checkbox]{
  appearance:auto;flex:none;width:18px;height:18px;min-height:18px;min-width:18px;margin:0;padding:0;accent-color:var(--tk-accent);
}
@media(min-width:601px) and (max-height:1200px){
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet] .mpe-description,
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet] .mpe-detail p{-webkit-line-clamp:1}
  #bg3-mythic-panel[data-mythic-workspace] .mpe-grid[data-quartet] .mpe-card{gap:4px}
}
`;

  // src/ui/path-entry-view.mjs
  function renderPathEntry({ doc, paths: paths2, selectedPath = null, canChoose = false, onChoose, blockedReason = "" }) {
    const el = (tag, cls, label = "") => {
      const node = doc.createElement(tag);
      if (cls) node.className = cls;
      if (label) node.textContent = label;
      return node;
    };
    const root = el("section", "mpe-entry");
    root.setAttribute("aria-label", "无名火花");
    const head = el("header", "mpe-head");
    head.append(el("span", "mpe-kicker", "神话道途"), el("h2", "mpe-title", "无名火花"), el(
      "p",
      "mpe-intro",
      selectedPath ? "道途已选定，在成长页查看觉醒条件。" : paths2.length ? "选择道途，预览 MR Ⅰ 权能。" : "尚未装入道途。"
    ));
    root.append(head);
    const options = selectedPath ? paths2.filter((path) => path.id === (selectedPath.id ?? selectedPath)) : paths2;
    if (options.length) {
      const cards = el("div", "mpe-grid");
      if (options.length === 3) cards.dataset.triad = "";
      if (options.length === 4) cards.dataset.quartet = "";
      if (options.length === 1) cards.dataset.single = "";
      for (const path of options) {
        const card = el("article", "mpe-card");
        card.dataset.path = path.id;
        const mast = el("div", "mpe-mast");
        const crest = mythicImage(doc, path.id, null, "mpe-emblem");
        if (crest) mast.append(crest);
        const name = el("div", "mpe-name");
        name.append(el("span", "mpe-origin", path.tag ?? path.summary), el("h3", null, path.name));
        mast.append(name);
        const description = el("p", "mpe-description", path.description);
        description.title = path.description;
        card.append(mast, description);
        const first = path.abilities?.[1]?.[0];
        if (first) {
          const preview = el("div", "mpe-preview");
          const icon = mythicImage(doc, path.id, 0, "mpe-icon");
          if (icon) preview.append(icon);
          const detail = el("div", "mpe-detail");
          const blurb = el("p", null, first.description);
          blurb.title = first.description;
          detail.append(el("span", "mpe-rank", "MR Ⅰ · 能力预览"), el("strong", null, first.name), blurb);
          preview.append(detail);
          card.append(preview);
        }
        if (!selectedPath && canChoose && typeof onChoose === "function") {
          const button = el("button", "mpe-choose", "选择" + path.name);
          button.type = "button";
          button.addEventListener("click", () => onChoose(path));
          card.append(button);
        }
        cards.append(card);
      }
      root.append(cards);
    }
    if (blockedReason) root.append(el("p", "mpe-notice", blockedReason));
    return root;
  }
  var pathEntryCss = `
#bg3-mythic-panel .mpe-entry{
  --entry-text:var(--bg3h-ink,#efe5d4);
  --entry-muted:var(--bg3h-muted,#b5a285);
  --entry-gold:var(--bg3h-title,#f2d497);
  --entry-paper:var(--bg3h-sf,#1b212d);
  --entry-line:var(--bg3h-rule,rgba(209,169,102,.3));
  --entry-top:rgba(235,212,165,.34);
  --entry-btn:var(--bg3h-pri,linear-gradient(135deg,#46331c,#634621 52%,#3d2b16));
  --entry-btnI:var(--bg3h-priI,#fff5df);
  --entry-btnB:var(--bg3h-priB,#e0b76a);
  color:var(--entry-text);max-width:70rem;margin:0 auto;padding:clamp(.4rem,2%,1rem);min-width:0;
}
#bg3-mythic-panel[data-theme="parchment"] .mpe-entry{
  --entry-text:var(--bg3h-ink,#2d241c);
  --entry-muted:var(--bg3h-muted,#6c543b);
  --entry-gold:var(--bg3h-title,#5b3818);
  --entry-paper:var(--bg3h-sf,#fffdf7);
  --entry-line:var(--bg3h-rule,rgba(154,117,66,.3));
  --entry-top:rgba(255,250,238,.72);
  --entry-btn:var(--bg3h-pri,linear-gradient(135deg,#1d4940,#265c51 54%,#193d36));
  --entry-btnI:var(--bg3h-priI,#fcf7eb);
  --entry-btnB:var(--bg3h-priB,#b99252);
}
#bg3-mythic-panel .mpe-head{text-align:center;padding:6px 6px 10px;background:radial-gradient(ellipse at 50% 0%,rgba(209,169,102,.14),transparent 65%)}
#bg3-mythic-panel .mpe-kicker,#bg3-mythic-panel .mpe-origin,#bg3-mythic-panel .mpe-rank{color:var(--entry-gold);font-size:.78rem;letter-spacing:.08em;font-variant-numeric:tabular-nums}
#bg3-mythic-panel .mpe-head .mpe-title{color:var(--entry-gold);font-size:clamp(1.35rem,2.6vw,1.8rem);margin:2px 0;font-family:var(--bg3h-serif,"Noto Serif SC","Songti SC",Georgia,serif);letter-spacing:.06em}
#bg3-mythic-panel .mpe-intro,#bg3-mythic-panel .mpe-description,#bg3-mythic-panel .mpe-detail p,#bg3-mythic-panel .mpe-notice{margin:0;color:var(--entry-muted);line-height:1.5}
#bg3-mythic-panel .mpe-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr));gap:10px;align-items:stretch}
#bg3-mythic-panel .mpe-grid[data-single]{grid-template-columns:minmax(0,36rem);justify-content:center}
#bg3-mythic-panel .mpe-card{
  --sigil-glow:rgba(209,169,102,.14);
  background-color:var(--entry-paper);
  background-image:
    linear-gradient(90deg,transparent 6%,var(--entry-top) 50%,transparent 94%),
    radial-gradient(ellipse at 12% 4%,var(--sigil-glow),transparent 58%);
  background-size:100% 1px,100% 100%;
  background-position:top,0 0;
  background-repeat:no-repeat;
  border:1px solid var(--entry-line);border-radius:9px;
  padding:10px 12px;display:flex;flex-direction:column;gap:6px;min-width:0;
  box-shadow:0 4px 14px rgba(0,0,0,.18);overflow-wrap:anywhere;
}
#bg3-mythic-panel .mpe-card[data-path="infernal_pactlord"]{--sigil-glow:rgba(201,77,88,.14)}
#bg3-mythic-panel .mpe-card[data-path="immortal_lich"]{--sigil-glow:rgba(79,163,168,.15)}
#bg3-mythic-panel .mpe-card[data-path="trickster"]{--sigil-glow:rgba(156,126,224,.15)}
#bg3-mythic-panel .mpe-mast,#bg3-mythic-panel .mpe-preview{display:flex;gap:.6rem;align-items:center}
#bg3-mythic-panel .mpe-mast .mpe-emblem{object-fit:contain;width:clamp(42px,14%,56px);height:auto;aspect-ratio:1;filter:drop-shadow(0 2px 6px rgba(0,0,0,.35))}
#bg3-mythic-panel .mpe-name h3{font-size:clamp(1.06rem,1.8vw,1.32rem);margin:2px 0 0;color:var(--entry-gold);font-family:var(--bg3h-serif,"Noto Serif SC",Georgia,serif)}
#bg3-mythic-panel .mpe-preview{border-block-start:1px solid var(--entry-line);padding:6px 0 0;margin-top:auto;align-items:flex-start}
#bg3-mythic-panel .mpe-preview .mpe-icon{flex:none;width:36px;height:36px;object-fit:contain;border-radius:6px}
#bg3-mythic-panel .mpe-detail strong{display:block;margin:1px 0 0;font-size:.94rem;color:var(--entry-text)}
#bg3-mythic-panel .mpe-detail p{margin-top:2px;font-size:.84em}
#bg3-mythic-panel .mpe-card .mpe-choose{
  min-height:44px;border:1px solid var(--entry-btnB);border-radius:7px;
  background:var(--entry-btn);color:var(--entry-btnI);font-weight:700;cursor:pointer;
}
#bg3-mythic-panel .mpe-card .mpe-choose:hover{filter:brightness(1.08)}
#bg3-mythic-panel .mpe-card .mpe-choose:focus-visible{outline:2px solid var(--entry-gold);outline-offset:2px}
#bg3-mythic-panel .mpe-notice{margin:.5rem 0}
@media(max-width:480px){
 #bg3-mythic-panel .mpe-head{padding:4px 2px 6px}
 #bg3-mythic-panel .mpe-kicker,#bg3-mythic-panel .mpe-description{display:none}
 #bg3-mythic-panel .mpe-head .mpe-title{font-size:1.3rem}
 #bg3-mythic-panel .mpe-grid{gap:8px}
 #bg3-mythic-panel .mpe-card{padding:8px 10px;gap:5px}
 #bg3-mythic-panel .mpe-mast .mpe-emblem{width:40px}
 #bg3-mythic-panel .mpe-preview{padding:5px 0 0;gap:6px}
 #bg3-mythic-panel .mpe-preview .mpe-icon{width:32px;height:32px}
 #bg3-mythic-panel .mpe-detail p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:.81rem}
}
`;

  // src/core/index.mjs
  var POWER_POLICY = Object.freeze({ perRank: 1, awakenBonus: 2, recovery: "长休", maxRank: 5 });
  var keyOK = (k) => typeof k === "string" && !!k && k.trim() === k && !["__proto__", "constructor", "prototype"].includes(k) && !/[\x00-\x1f]/.test(k);
  var object4 = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  var nat2 = (n) => Number.isSafeInteger(n) && n >= 0;
  var number = (n, d) => nat2(n) ? n : d;
  var keys = (xs) => Array.isArray(xs) ? [...new Set(xs.filter(keyOK))] : [];
  var rest = (k) => k === "长休" || k === "短休";
  function check8(condition, message) {
    if (!condition) throw new RangeError(message);
  }
  var powerCap = (rank2) => rank2 === 0 ? 0 : rank2 * POWER_POLICY.perRank + POWER_POLICY.awakenBonus;
  function normalizeState(raw) {
    const s = object4(raw) ? structuredClone(raw) : {};
    const id2 = keyOK(s.当前道途) ? s.当前道途 : null;
    const active2 = s.阶段 === "无名火花" || s.阶段 === "已定型" || !!id2;
    const rank2 = Math.min(POWER_POLICY.maxRank, Math.max(active2 ? 1 : 0, number(s.阶位, 0)));
    const pool = object4(s.神话之力) ? s.神话之力 : {};
    const max = powerCap(rank2);
    const oldCap = number(pool.上限, max);
    const spent = oldCap - Math.min(oldCap, number(pool.剩余, oldCap));
    const records = object4(s.共鸣记录) ? Object.entries(s.共鸣记录) : [];
    return {
      ...s,
      阶段: id2 ? "已定型" : rank2 ? "无名火花" : "未觉醒",
      阶位: rank2,
      当前道途: id2,
      神话之力: {
        ...pool,
        上限: max,
        剩余: Math.max(0, max - spent),
        恢复: rest(pool.恢复) ? pool.恢复 : POWER_POLICY.recovery
      },
      共鸣记录: Object.fromEntries(records.filter(([k, v]) => keyOK(k) && nat2(v))),
      已解锁能力: keys(s.已解锁能力),
      因果印记: keys(s.因果印记)
    };
  }
  function validateState(s, { legacyPower = false } = {}) {
    if (!object4(s) || !object4(s.神话之力) || !object4(s.共鸣记录)) return false;
    const pool = s.神话之力;
    return nat2(s.阶位) && s.阶位 <= POWER_POLICY.maxRank && (s.当前道途 === null ? s.阶段 === (s.阶位 ? "无名火花" : "未觉醒") : keyOK(s.当前道途) && s.阶段 === "已定型" && s.阶位 > 0) && nat2(pool.剩余) && nat2(pool.上限) && pool.剩余 <= pool.上限 && (pool.上限 === powerCap(s.阶位) || legacyPower && pool.上限 === s.阶位) && rest(pool.恢复) && Object.entries(s.共鸣记录).every(([k, v]) => keyOK(k) && nat2(v)) && [s.已解锁能力, s.因果印记].every((xs) => Array.isArray(xs) && keys(xs).length === xs.length);
  }
  function awaken(raw) {
    const s = normalizeState(raw);
    check8(s.阶位 === 0, "火花已经觉醒");
    s.阶段 = "无名火花";
    s.阶位 = 1;
    s.神话之力.剩余 = s.神话之力.上限 = powerCap(s.阶位);
    return s;
  }
  function unlock(s, path) {
    const ids = new Set(s.已解锁能力);
    for (let rank2 = 1; rank2 <= s.阶位; rank2++)
      for (const a2 of path.abilities[rank2]) ids.add(a2.id);
    s.已解锁能力 = [...ids];
    return s;
  }
  function formPath(raw, id2, registry) {
    const s = normalizeState(raw);
    check8(s.阶段 === "无名火花", "仅无名火花阶段可定型");
    const path = registry?.get(id2);
    check8(path, "道途尚未接入");
    s.阶段 = "已定型";
    s.当前道途 = id2;
    return unlock(s, path);
  }
  function advanceRank(raw, registry) {
    const s = normalizeState(raw);
    check8(s.阶位 > 0 && s.阶位 < POWER_POLICY.maxRank, "当前阶位无法晋升");
    const oldCap = s.神话之力.上限;
    s.阶位++;
    s.神话之力.上限 = powerCap(s.阶位);
    s.神话之力.剩余 += s.神话之力.上限 - oldCap;
    check8(nat2(s.神话之力.上限), "神话之力上限越界");
    if (!s.当前道途) return s;
    const path = registry?.get(s.当前道途);
    check8(path, "晋升前请重新接入当前道途");
    return unlock(s, path);
  }

  // src/ui/sigil.mjs
  function sigil(doc) {
    function svg(tag, props) {
      const node = doc.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [name, value] of Object.entries(props)) node.setAttribute(name, value);
      return node;
    }
    const seal = svg("svg", { viewBox: "0 0 200 200", class: "mp-sigil", "aria-hidden": "true", fill: "none", stroke: "currentColor" });
    for (const r of [80, 76, 62, 48]) seal.append(svg("circle", { cx: 100, cy: 100, r, opacity: r === 76 ? 1 : 0.42 }));
    for (let i = 0; i < 24; i++) {
      const transform = "rotate(" + i * 15 + " 100 100)";
      seal.append(svg("path", { transform, d: i % 6 === 0 ? "M100 3L105 22L100 39L95 22Z M100 3V39" : i % 3 === 0 ? "M100 13L104 26L100 32L96 26Z" : "M100 26V32" }));
      if (i % 3 === 0) seal.append(svg("path", { transform, d: "M76 42L100 30L124 42 M88 53L100 38L112 53", opacity: 0.65 }));
    }
    seal.append(svg("path", { d: "M100 53Q104 95 140 100Q104 105 100 147Q96 105 60 100Q96 95 100 53Z", fill: "currentColor" }));
    seal.append(svg("path", { d: "M72 72L100 88L128 72L112 100L128 128L100 112L72 128L88 100Z" }));
    seal.append(svg("path", { d: "M100 89L105 100L100 111L95 100Z", fill: "var(--bg)" }));
    return seal;
  }

  // src/ui/style.mjs
  var styles = `
#bg3-mythic-panel {
  --ink:var(--bg3h-ink,#efe5d4); --gold:var(--bg3h-title,#f2d497); --soft:var(--bg3h-muted,#b5a285);
  --edge:var(--bg3h-rule,rgba(209,169,102,.3)); --bg:var(--bg3h-bg,#141821);
  --layer:var(--bg3h-sf,#1b212d); --glow:rgba(209,169,102,.14); --active:var(--bg3h-priI,#241b11); --lit:#a8ebd0;
  --mw-ok:var(--bg3h-ok,rgba(46,125,94,.22)); --mw-okI:var(--bg3h-okI,#a8ebd0); --mw-okB:var(--bg3h-okB,rgba(116,204,168,.46));
  --mw-warn:var(--bg3h-warn,rgba(196,126,42,.24)); --mw-warnI:var(--bg3h-warnI,#ffdf9e); --mw-warnB:var(--bg3h-warnB,rgba(235,180,90,.62));
  --mw-tideI:#aee6e8;
  color-scheme: dark; position:fixed; inset:0; z-index:100210;
  width:min(764px,96vw); max-width:96vw; height:fit-content; max-height:94dvh;
  padding:0; margin:auto; overflow:auto; overscroll-behavior:contain;
  color:var(--ink); background:var(--bg); border:1px solid var(--bg3h-gold,#c99f59);
  border-radius:12px; box-shadow:0 20px 60px rgba(0,0,0,.66); text-align:left;
  font:14px/1.55 var(--bg3h-sans,system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif);
  text-shadow:none; overflow-wrap:anywhere;
}
#bg3-mythic-panel::backdrop {background:rgba(5,8,16,.72)}
#bg3-mythic-panel[data-theme=parchment] {
  --ink:var(--bg3h-ink,#2d241c); --gold:var(--bg3h-title,#5b3818); --soft:var(--bg3h-muted,#6c543b);
  --edge:var(--bg3h-rule,rgba(154,117,66,.3)); --bg:var(--bg3h-bg,#faf4e8);
  --layer:var(--bg3h-sf,#fffdf7); --glow:rgba(154,117,66,.12); --active:var(--bg3h-priI,#fcf7eb); --lit:#1c593e;
  --mw-ok:var(--bg3h-ok,#e5f3eb); --mw-okI:var(--bg3h-okI,#1c593e); --mw-okB:var(--bg3h-okB,#86bfa2);
  --mw-warn:var(--bg3h-warn,#f9edd2); --mw-warnI:var(--bg3h-warnI,#7a480d); --mw-warnB:var(--bg3h-warnB,#cfa054);
  --mw-tideI:#1d646e;
  color-scheme:light;
}
#bg3-mythic-panel, #bg3-mythic-panel * {box-sizing:border-box; min-width:0}
#bg3-mythic-panel * {margin:0; padding:0; text-shadow:none}
#bg3-mythic-panel button,#bg3-mythic-panel input {
  appearance:none; display:inline-flex; justify-content:center; align-items:center;
  width:auto; max-width:100%; height:auto; min-height:44px; min-width:44px;
  font:inherit; font-weight:600; cursor:pointer; background:var(--layer); color:var(--gold);
  padding:7px 14px; border:1px solid var(--edge); border-radius:6px; box-shadow:none;
}
#bg3-mythic-panel input {width:100px; cursor:text; font-variant-numeric:tabular-nums}
#bg3-mythic-panel button:hover {border-color:var(--gold)}
#bg3-mythic-panel button:disabled {cursor:default;opacity:.55}
#bg3-mythic-panel :focus-visible {outline:2px solid var(--gold); outline-offset:2px}
#bg3-mythic-panel button.mp-accent {
  background:var(--bg3h-pri,linear-gradient(135deg,#46331c,#634621 52%,#3d2b16));
  color:var(--bg3h-priI,#fff5df); border-color:var(--bg3h-priB,#e0b76a);
}
#bg3-mythic-panel button.mp-close {font:24px serif; padding:0; border:none; background:none}
#bg3-mythic-panel .mp-row {display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap}
#bg3-mythic-panel .mp-bar {padding:7px 14px 7px 20px; position:sticky; top:0; background:var(--bg); z-index:1; border-bottom:1px solid var(--edge)}
#bg3-mythic-panel .mp-heading {color:var(--gold); font:700 17px/1.35 var(--bg3h-serif,"Noto Serif SC","Songti SC",Georgia,serif);letter-spacing:.06em}
#bg3-mythic-panel .mp-body {padding:16px 20px; display:grid; gap:14px}
#bg3-mythic-panel .mp-hero {
  display:grid; grid-template-columns:150px 1fr; gap:16px; align-items:center;
  background-color:var(--layer);
  background-image:linear-gradient(90deg,transparent 6%,rgba(235,212,165,.3) 50%,transparent 94%),radial-gradient(ellipse at 12% 10%,var(--glow),transparent 62%);
  background-size:100% 1px,100% 100%; background-position:top,0 0; background-repeat:no-repeat;
  border:1px solid var(--edge); border-radius:8px; padding:18px;
}
#bg3-mythic-panel .mp-sigil {width:100%; height:auto; display:block; color:var(--gold); margin:auto}
#bg3-mythic-panel .mp-title {font:700 28px/1.3 var(--bg3h-serif,"Noto Serif SC","Songti SC",Georgia,serif); letter-spacing:.08em}
#bg3-mythic-panel .mp-stack {display:grid; gap:10px}
#bg3-mythic-panel .mp-small {font-size:13.5px; color:var(--soft); font-variant-numeric:tabular-nums}
#bg3-mythic-panel .mp-track {display:flex; justify-content:space-between; align-items:center; background:linear-gradient(var(--edge),var(--edge)) center / 100% 1px no-repeat}
#bg3-mythic-panel .mp-rank {display:grid; place-items:center; width:34px; height:34px; font:15px Georgia,serif; font-variant-numeric:tabular-nums; color:var(--soft); border:1px solid var(--edge); background:var(--bg); border-radius:50%}
#bg3-mythic-panel .mp-on {background:var(--gold); color:var(--active)}
#bg3-mythic-panel .mp-well {height:7px; border:1px solid var(--edge); background:var(--bg); border-radius:8px; overflow:hidden}
#bg3-mythic-panel .mp-fill {height:100%; background:var(--gold)}
#bg3-mythic-panel .mp-box {
  background-color:var(--layer);
  background-image:linear-gradient(90deg,transparent 6%,rgba(235,212,165,.26) 50%,transparent 94%);
  background-size:100% 1px; background-position:top; background-repeat:no-repeat;
  border:1px solid var(--edge); padding:12px 14px; border-radius:8px;
}
#bg3-mythic-panel .mp-empty {text-align:center; border-style:dashed; color:var(--soft)}
#bg3-mythic-panel .mp-good {color:var(--lit)}
#bg3-mythic-panel .mp-note {color:var(--gold)}
#bg3-mythic-panel .mp-note:empty {display:none}
#bg3-mythic-panel .mp-powers {display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:8px}
#bg3-mythic-panel .mp-power {display:grid;gap:6px;background:var(--bg);padding:9px;text-align:center;border-radius:6px}
#bg3-mythic-panel .mp-controls {display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#bg3-mythic-panel .mp-controls>* {flex:auto}
#bg3-mythic-panel .mp-controls input {width:64px;padding:7px}
#bg3-mythic-panel .mp-level {display:grid;grid-template-columns:34px minmax(0,1fr);gap:14px;padding:13px 0;border-bottom:1px solid var(--edge)}
#bg3-mythic-panel .mp-level .mp-stack {gap:4px}
#bg3-mythic-panel .mp-level:not(.mp-lit) .mp-heading {color:var(--soft)}
#bg3-mythic-panel .mp-lit .mp-small {color:var(--ink)}
#bg3-mythic-panel .mp-lit .mp-row .mp-small {color:var(--lit)}
@media(max-width:580px) {
  #bg3-mythic-panel .mp-powers,#bg3-mythic-panel .mp-controls {display:grid;grid-template-columns:1fr}
  #bg3-mythic-panel .mp-level {gap:8px}
  #bg3-mythic-panel .mp-level .mp-row {gap:4px}
  #bg3-mythic-panel input {width:72px}
  #bg3-mythic-panel .mp-body {padding:12px; gap:14px}
  #bg3-mythic-panel .mp-bar {padding:4px 9px 4px 14px}
  #bg3-mythic-panel .mp-hero {grid-template-columns:1fr; padding:14px 16px 18px; gap:2px; background:radial-gradient(ellipse 100px 80px at 50% 18%,var(--glow),transparent),var(--layer)}
  #bg3-mythic-panel .mp-sigil {width:104px}
  #bg3-mythic-panel .mp-title {font-size:26px}
  #bg3-mythic-panel .mp-box {padding:12px}
  #bg3-mythic-panel .mp-row button:not(.mp-close) {flex:1 1 auto}
}

/* Path accents apply after the default day/night palette. No animation loop. */
#bg3-mythic-panel:has(.mp-hero-celestial) {
  --ink:var(--mp-celestial-ink); --gold:var(--mp-celestial-gold);
  --soft:var(--mp-celestial-soft); --edge:var(--mp-celestial-edge);
  --bg:var(--mp-celestial-bg); --layer:var(--mp-celestial-layer);
  --glow:var(--mp-celestial-glow); --active:var(--mp-celestial-active); --lit:var(--mp-celestial-lit);
}
#bg3-mythic-panel .mp-hero-celestial {
  background:
    radial-gradient(ellipse 145px 99px at 100px 50%,var(--glow),transparent),
    linear-gradient(135deg,var(--layer) 52%,var(--mp-celestial-border));
  outline-color:var(--mp-celestial-border);
}
#bg3-mythic-panel .mp-hero-celestial,
#bg3-mythic-panel .mp-celestial-card {
  position:relative;
  border-color:var(--edge);
}
#bg3-mythic-panel .mp-hero-celestial::after,
#bg3-mythic-panel .mp-celestial-card::after {
  content:""; position:absolute; inset:4px; pointer-events:none;
  background:
    linear-gradient(var(--gold),var(--gold)) left top / 13px 1px,
    linear-gradient(var(--gold),var(--gold)) left top / 1px 13px,
    linear-gradient(var(--gold),var(--gold)) right top / 13px 1px,
    linear-gradient(var(--gold),var(--gold)) right top / 1px 13px,
    linear-gradient(var(--gold),var(--gold)) left bottom / 13px 1px,
    linear-gradient(var(--gold),var(--gold)) left bottom / 1px 13px,
    linear-gradient(var(--gold),var(--gold)) right bottom / 13px 1px,
    linear-gradient(var(--gold),var(--gold)) right bottom / 1px 13px;
  background-repeat:no-repeat;
  opacity:.72;
}
#bg3-mythic-panel .mp-celestial-card {
  background:linear-gradient(175deg,var(--mp-celestial-border),transparent 105px),var(--layer);
  outline:1px solid var(--mp-celestial-border); outline-offset:-4px;
}
#bg3-mythic-panel .mp-celestial-sigil {max-width:160px}
#bg3-mythic-panel .mp-hero-celestial .mp-track {position:relative; isolation:isolate}
#bg3-mythic-panel .mp-hero-celestial .mp-track::before {
  content:""; position:absolute; z-index:-1; top:calc(50% - 1px); left:17px; height:2px;
  width:calc((100% - 34px) * var(--mp-rank-ratio));
  background:var(--gold); box-shadow:0 0 6px var(--mp-celestial-sheen);
}
#bg3-mythic-panel .mp-hero-celestial .mp-track .mp-on {
  box-shadow:0 0 9px var(--mp-celestial-border), inset 0 0 0 2px var(--mp-celestial-border);
}
#bg3-mythic-panel button.mp-celestial-primary:not(:disabled):not(.mp-accent) {
  background:linear-gradient(155deg,var(--mp-celestial-border),var(--layer));
  border-color:var(--gold);
}
#bg3-mythic-panel .mp-hero-celestial .mp-on {
  border-color:var(--gold); box-shadow:inset 0 0 0 2px var(--mp-celestial-border);
}
#bg3-mythic-panel .mp-hero-celestial .mp-rank[aria-current=step] {
  outline:1px solid var(--gold); outline-offset:2px;
}
#bg3-mythic-panel .mp-hero-celestial .mp-fill {
  background:linear-gradient(90deg,var(--gold),var(--mp-celestial-sheen),var(--gold));
}
#bg3-mythic-panel .mp-celestial-card .mp-lit {
  background:linear-gradient(90deg,var(--mp-celestial-border),transparent 85%);
  border-left:2px solid var(--gold);
  padding-inline:10px;
}
#bg3-mythic-panel .mp-celestial-card .mp-level:not(.mp-lit) {border-left:2px solid var(--edge);padding-inline:10px}
#bg3-mythic-panel .mp-celestial-card .mp-level .mp-rank {position:relative}
#bg3-mythic-panel .mp-power {border:1px solid var(--edge)}
#bg3-mythic-panel .mp-power[data-mythic-active] {
  border-color:var(--gold);
  background:linear-gradient(180deg,var(--mp-celestial-border),var(--bg) 75%);
}
#bg3-mythic-panel:has([data-mythic-active]) .mp-hero-celestial {
  border-color:var(--gold);
  box-shadow:inset 0 0 26px var(--mp-celestial-border);
}
#bg3-mythic-panel:has([data-mythic-active]) .mp-celestial-sigil {
  filter:drop-shadow(0 0 7px var(--mp-celestial-sheen));
}
@media(prefers-reduced-motion:no-preference) {
  #bg3-mythic-panel .mp-hero-celestial {transition:box-shadow 160ms ease-out}
  #bg3-mythic-panel .mp-celestial-sigil {transition:filter 160ms ease-out}
}
@media(max-width:580px) {
  #bg3-mythic-panel .mp-hero-celestial {
    background:radial-gradient(ellipse 110px 88px at 50% 46px,var(--glow),transparent),var(--layer);
  }
  #bg3-mythic-panel .mp-celestial-sigil {width:116px}
}

#bg3-mythic-panel .mp-path-choices {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
#bg3-mythic-panel .mp-path-choices > * {align-content:normal;grid-template-rows:auto auto auto 1fr auto}
#bg3-mythic-panel .mp-path-choices button:last-child {align-self:end}
#bg3-mythic-panel .mp-path-choices .mp-choice-seal {width:48px;height:48px;color:var(--gold)}
#bg3-mythic-panel .mp-path-choices .if-choice {border-color:#a15f3e}
#bg3-mythic-panel .mp-path-choices .if-seal {width:48px;height:48px;color:#b66a46}
@media(max-width:580px){#bg3-mythic-panel .mp-path-choices{grid-template-columns:minmax(0,1fr)}}

/* Compiled raster plates already carry their own brass frame. */
#bg3-mythic-panel .mp-raster-emblem {object-fit:contain;filter:drop-shadow(0 2px 6px #25130665)}
#bg3-mythic-panel .ct-heraldry:has(.mp-raster-emblem),
#bg3-mythic-panel .if-hero:has(.mp-raster-emblem) > .mp-raster-emblem {
 background:radial-gradient(ellipse closest-side,color-mix(in srgb,var(--gold) 22%,transparent),transparent);
}
#bg3-mythic-panel .mp-path-choices .mp-raster-emblem {width:48px;height:48px}
#bg3-mythic-panel :is(.mp-power,.if-war-slot):has(.mp-raster-skill) {background:none;clip-path:none;border:none}
#bg3-mythic-panel :is(.mp-power button.mp-celestial-primary,.if-war-slot button):has(.mp-raster-skill) {
  clip-path:none;border-radius:6px;background:transparent;box-shadow:none;
}
#bg3-mythic-panel .mp-raster-skill {width:44px;height:44px;max-width:100%;object-fit:contain;border-radius:5px;box-shadow:0 2px 5px #150d0960}
#bg3-mythic-panel :is(.mp-combat-utility,.if-utils) .mp-raster-skill {width:24px;height:24px}
#bg3-mythic-panel :is(.mp-combat-locked,.if-war-slot[data-locked],.mp-level:not(.mp-lit),.if-tile:not(.if-open)) .mp-raster-skill {filter:grayscale(.75) brightness(.58);opacity:.82}
#bg3-mythic-panel button:not(:disabled):hover > .mp-raster-skill {filter:brightness(1.13)}
#bg3-mythic-panel :is(.mp-power,.if-war-slot)[data-mythic-active] .mp-raster-skill {
  box-shadow:0 0 9px var(--mp-if-heat,var(--gold)),0 0 0 1px var(--gold);
}
#bg3-mythic-panel :is(.mp-power,.if-war-slot)[data-mythic-active] button:has(.mp-raster-skill)::after {
  position:absolute;inset-block-start:1px;inset-inline-end:1px;content:attr(data-turns);
  color:var(--active);background:var(--gold);border-radius:3px;font:700 11px/1.5 system-ui,sans-serif;padding:0 4px;
}
#bg3-mythic-panel .if-war-slot button:has(.mp-raster-skill) {position:relative}
#bg3-mythic-panel .if-war-slot[data-mythic-active]:has(.mp-raster-skill) {
  background:none;
}
#bg3-mythic-panel .if-war-slot[data-mythic-active] button:has(.mp-raster-skill) {
  background:linear-gradient(154deg,color-mix(in srgb,var(--mp-if-heat) 20%,var(--layer)),var(--bg));
  box-shadow:inset 0 0 0 1px var(--edge);
  color:var(--gold);
}
#bg3-mythic-panel .mp-combat-rank:has(.mp-raster-skill),#bg3-mythic-panel .if-tile-seal:has(.mp-raster-skill) {align-self:start}
`;

  // src/ui/panel.mjs
  var ranks = ["0", "Ⅰ", "Ⅱ", "Ⅲ", "Ⅳ", "Ⅴ"];
  function locationStamp(host) {
    const c = host?.SillyTavern?.getContext?.();
    return JSON.stringify([c?.characterId, c?.chatId, c?.getCurrentChatId?.(), c?.chat?.length, c?.chat?.at(-1)?.swipe_id]);
  }
  function readFloor(host, ctx) {
    if (typeof ctx?.readLatestFloor === "function") {
      try {
        const latest = ctx.readLatestFloor();
        if (latest && latest.ready && latest.statData) return latest.statData;
        if (latest && latest.ready === false) return void 0;
      } catch {
      }
    }
    const chat = host?.SillyTavern?.getContext?.()?.chat;
    let floor = -1;
    if (Array.isArray(chat)) for (let i = chat.length - 1; i >= 0; i--) {
      if (chat[i] && !chat[i].is_system && !chat[i].is_user) {
        floor = i;
        break;
      }
    }
    const options = { type: "message", message_id: floor < 0 || !chat?.length || floor === chat.length - 1 ? "latest" : floor };
    const mvu = host?.Mvu, helper = host?.TavernHelper;
    let data;
    if (typeof mvu?.getMvuData === "function") data = mvu.getMvuData(options);
    else if (typeof helper?.getVariables === "function") data = helper.getVariables(options);
    return data?.stat_data;
  }
  function floorReady(host, ctx) {
    if (typeof ctx?.readLatestFloor === "function") {
      try {
        const latest = ctx.readLatestFloor();
        return Boolean(latest?.ready);
      } catch {
        return false;
      }
    }
    if (!host?.Mvu?.getMvuData && !host?.TavernHelper?.getVariables) return true;
    return !!readFloor(host, ctx);
  }
  function viewState(raw) {
    if (!raw?.mythic && !["celestial_ascendant", "infernal_pactlord", "immortal_lich", "trickster", "true_dragon_incarnation"].includes(raw?.当前道途)) return normalizeState(raw);
    const s = normalizeV11(raw), m = s.mythic, d = deriveV11(s);
    return { 阶段: m.path_id ? "已定型" : m.mr ? "无名火花" : "未觉醒", 当前道途: m.path_id, 阶位: m.mr, 神话之力: { 剩余: m.mp_current, 上限: d.mp_max, 恢复: d.recovery ?? "长休" }, v11: s };
  }
  function openPanel({ host, ctx, registry, book: book2, key: key3, views = /* @__PURE__ */ new Map(), trialTools, swordProse, mount, onBack }) {
    const doc = host.document;
    const workspace = mount?.ownerDocument === doc && typeof mount.append === "function";
    const hosted = workspace && !!mount.closest("#bg3-tab-content");
    let activePage = "power", previousPath, previousRank, originFocus;
    const workspaceDraft = /* @__PURE__ */ Object.create(null);
    const previous = doc.activeElement;
    const el = (name, cls, text) => {
      const node = doc.createElement(name);
      if (cls) node.className = cls;
      if (text != null) node.textContent = text;
      return node;
    };
    function row(...items) {
      const wrap = el("div", "mp-row");
      wrap.append(...items);
      return wrap;
    }
    const title = (text) => el("div", "mp-heading", text);
    const muted = (text) => el("div", "mp-small", text);
    const style = el("style", "", styles);
    style.id = "bg3-mythic-style";
    const dialog = el(workspace ? "section" : "dialog");if(workspace){dialog.style.background="var(--mp-bg,#151b26)";dialog.style.color="#e9e3d3";dialog.style.padding="8px";dialog.style.borderRadius="10px";}
    if (workspace) dialog.dataset.mythicWorkspace = "";
    if (hosted) dialog.tabIndex = -1;
    dialog.id = "bg3-mythic-panel";
    dialog.setAttribute("aria-label", "神话道途");
    const body = el("div", "mp-body");
    const frame = el("div", "mp-skin-frame");
    frame.setAttribute("aria-hidden", "true");
    const review = el("section", "ct-review");
    review.setAttribute("aria-label", "确认操作");
    review.hidden = true;
    let liveCss = "", toolsExpanded = false, pendingHandoff, pendingDraft;
    const note = el("div", "mp-note");
    note.setAttribute("role", "status");
    const feedbackBar = el("div", "mw-feedback");
    let gone = false, busy = false, unsubscribe, selectedTheme;
    let appliedVars = [];
    let readinessTimer, remainingChecks = 20, binding = false, bindingAttempted = false, bindingFailed = false;
    let visibleReadiness;
    const openingStamp = locationStamp(host);
    function readReadiness() {
      let bound = false, accessible = false;
      const hasWriter = typeof ctx.runStateTransaction === "function" || typeof ctx.writeModData === "function";
      try {
        bound = ctx.getBoundWorldbooks().additional.includes(book2);
      } catch {
      }
      try {
        accessible = hasWriter && (ctx.readModData?.(key3) !== void 0 || floorReady(host, ctx));
      } catch {
      }
      return { bound, accessible };
    }
    function scheduleReadiness() {
      if (gone || remainingChecks <= 0 || readinessTimer != null) return;
      readinessTimer = host.setTimeout(() => {
        readinessTimer = void 0;
        void checkReadiness();
      }, 250);
    }
    async function checkReadiness() {
      if (gone || !dialog.isConnected || openingStamp !== locationStamp(host)) return;
      remainingChecks--;
      const r = readReadiness(), chat = host.SillyTavern?.getContext?.();
      const generating = typeof chat?.isGenerating === "function" ? chat.isGenerating() : chat?.isGenerating;
      if (!r.bound && !binding && !bindingAttempted && !bindingFailed && !generating && doc.body.dataset.generating !== "true") {
        let available;
        try {
          available = ctx.listWorldbooks?.();
        } catch {
        }
        if (!Array.isArray(available) || available.includes(book2) || remainingChecks <= 0) {
          binding = true;
          bindingAttempted = true;
          try {
            await ctx.bindWorldbook(book2);
          } catch {
            bindingFailed = true;
          } finally {
            binding = false;
          }
          if (gone || !dialog.isConnected || openingStamp !== locationStamp(host)) return;
        }
      }
      const next = readReadiness();
      if (!next.bound && remainingChecks <= 0) bindingFailed = true;
      const signature = JSON.stringify([next.bound, next.accessible, bindingFailed]);
      if (signature !== visibleReadiness && review.hidden) draw();
      if (!next.bound && !bindingFailed || !next.accessible) scheduleReadiness();
    }
    function close() {
      if (gone) return;
      gone = true;
      if (readinessTimer != null) host.clearTimeout(readinessTimer);
      try {
        unsubscribe?.();
      } catch {
      }
      dialog.removeEventListener("cancel", close);
      dialog.removeEventListener("close", close);
      if (hostEscHandler) {
        host.removeEventListener("keydown", hostEscHandler, true);
        hostEscHandler = null;
      }
      if (dialog.open) dialog.close();
      dialog.onpointerdown = dialog.onkeydown = null;
      dialog.remove();
      style.remove();
      if (!workspace && previous?.isConnected) previous.focus?.({ preventScroll: true });
    }
    function button(text, action, cls) {
      const node = el("button", cls, text);
      node.type = "button";
      node.onclick = async () => {
        if (gone || busy) return;
        busy = true;
        try {
          await action();
        } catch (err) {
          if (!gone) {
            const feedback = !review.hidden ? review.querySelector(".mw-review-error") ?? note : note;
            feedback.textContent = err?.message || "请刷新后再试。";
            feedback.scrollIntoView?.({ block: "nearest" });
          }
        } finally {
          busy = false;
        }
      };
      return node;
    }
    function draw(message = "") {
      const scrollTop = workspace ? body.querySelector(".mw-work")?.scrollTop ?? 0 : body.scrollTop;
      const scrollChain = [];
      if (workspace) {
        for (let p = mount; p && p !== doc.body; p = p.parentElement) if (p.scrollTop) scrollChain.push([p, p.scrollTop]);
      }
      const oldFocus = doc.activeElement;
      const keyOf = (n) => n?.getAttribute("data-focus-key") ?? n?.getAttribute("aria-label") ?? n?.textContent;
      const focusKey = workspace ? body.contains(oldFocus) ? keyOf(oldFocus) : originFocus : null;
      originFocus = null;
      let raw, stamp, floor, accessible = false, bound = false;
      const hasWriter = typeof ctx.runStateTransaction === "function" || typeof ctx.writeModData === "function";
      try {
        stamp = locationStamp(host);
        floor = readFloor(host, ctx);
        const fromFloor = floor?.拓展 && typeof floor.拓展 === "object" && Object.hasOwn(floor.拓展, key3) ? structuredClone(floor.拓展[key3]) : void 0;
        let fromMod;
        try {
          fromMod = structuredClone(ctx.readModData?.(key3));
        } catch {
        }
        raw = fromFloor !== void 0 ? fromFloor : fromMod;
        accessible = hasWriter && (raw !== void 0 || floorReady(host, ctx));
      } catch {
      }
      try {
        bound = ctx.getBoundWorldbooks().additional.includes(book2);
      } catch {
      }
      visibleReadiness = JSON.stringify([bound, accessible, bindingFailed]);
      const valid = raw === void 0 || !!raw?.mythic || validateState(raw, { legacyPower: true });
      const state = viewState(raw);
      const readEncounter = () => readFloor(host, ctx)?.当前遭遇;
      const levelCap = configuredLevelCap(host);
      const readLegendNative = (latestFloor = readFloor(host, ctx)) => {
        const rules = bundledLegendRules ?? {};
        const evidence = legendNativeEvidence(latestFloor, rules, { levelLimit: levelCap });
        const skills = (rules.skills ?? []).map((row2) => ({ id: row2.name, label: row2.name, proficient: evidence.eligible.includes(row2.name) || evidence.mastery.includes(row2.name), expertise: evidence.mastery.includes(row2.name) }));
        return {
          ...evidence,
          abilityScores: evidence.baseAbilities,
          ownedFeats: evidence.owned,
          tempered: availableLegendCraft(latestFloor, rules),
          feats: evidence.catalog.map((f) => ({ ...f, label: f.name, choiceGroups: Object.entries(f.choices ?? {}).map(([id2, options]) => ({ id: id2, label: id2, options: options.map((x) => ({ id: x, label: x })) })) })),
          skills
        };
      };
      let level, encounter;
      try {
        level = floor?.主角?.等级;
        if (levelCap && level > levelCap) level = void 0;
        encounter = floor?.当前遭遇;
      } catch {
      }
      const pathId = state.阶段 === "已定型" ? state.当前道途 : null;
      const isLegend = pathId === LEGEND;
      const legendNative = isLegend ? readLegendNative() : void 0;
      const showSummary = workspace && (pathId || state.阶位 > 0);
      if (pathId) dialog.dataset.mythicPath = pathId;
      else delete dialog.dataset.mythicPath;
      if (previousPath !== pathId || previousRank === 0 && state.阶位 > 0) activePage = pathId && state.阶位 === 0 ? "growth" : "power";
      previousPath = pathId;
      previousRank = state.阶位;
      const hostContext = workspace ? host.SillyTavern?.getContext?.() : null;
      const workspaceScope = JSON.stringify([hostContext?.characterId, hostContext?.chatId, hostContext?.getCurrentChatId?.()]);
      const currentPath = registry.get(pathId);
      selectedTheme = currentPath?.theme;
      if (barHeading) barHeading.textContent = selectedTheme?.barTitle ?? "✦ 神话道途";
      const hasCustomLayout = typeof selectedTheme?.renderHero === "function";
      const skinCss = selectedTheme?.css ?? "";
      const css = styles + skinCss + (workspace ? workspaceStyles + pathEntryCss + triadCss : "");
      if (liveCss !== css) {
        style.textContent = css;
        liveCss = css;
      }
      applySkinVars();
      review.replaceChildren();
      review.hidden = true;
      frame.replaceChildren();
      if (!workspace && selectedTheme?.renderFrame) {
        const ornament = selectedTheme.renderFrame({ doc, el, state, path: currentPath });
        if (ornament?.ownerDocument === doc) frame.append(ornament);
      }
      const pool = state.神话之力;
      const name = (s) => s.当前道途 ? registry.get(s.当前道途)?.name || s.当前道途 : s.阶段;
      const hero = el("div", "mp-hero");
      const details = el("div", "mp-stack");
      const track = el("div", "mp-track");
      track.style.setProperty("--mp-rank-ratio", String(state.阶位 / 5));
      for (const [i, numeral] of ranks.entries()) {
        const rank2 = el("span", "mp-rank" + (i <= state.阶位 ? " mp-on" : ""), numeral);
        if (i === state.阶位) rank2.setAttribute("aria-current", "step");
        track.append(rank2);
      }
      const well = el("div", "mp-well");
      const fill = el("div", "mp-fill");
      const percentage = pool.上限 ? 100 * pool.剩余 / pool.上限 : 0;
      fill.style.width = String(percentage) + "%";
      well.append(fill);
      details.append(
        row(el("div", "mp-title", state.当前道途 ? name(state) : "无名火花"), muted(state.阶段 === "无名火花" ? "已觉醒" : state.阶段)),
        row(muted("神话阶位"), title("MR " + ranks[state.阶位])),
        track
      );
      if (!isLegend) details.append(row(muted("神话之力 · " + pool.恢复 + "恢复"), title(pool.剩余 + " / " + pool.上限)), well);
      let seal;
      if (selectedTheme) {
        hero.classList.add(selectedTheme.heroClass);
        try {
          const candidate = selectedTheme.badge(doc);
          if (candidate?.ownerDocument === doc && (candidate.namespaceURI === "http://www.w3.org/2000/svg" && candidate.localName === "svg" || candidate.localName === "img" && /^data:image\/webp;base64,/.test(candidate.getAttribute("src") ?? ""))) {
            candidate.setAttribute("aria-hidden", "true");
            candidate.setAttribute("focusable", "false");
            seal = candidate;
          }
        } catch {
        }
      }
      const layout = !workspace && hasCustomLayout ? selectedTheme.renderHero({ doc, el, state, path: currentPath, ranks, seal, level, floor }) : null;
      if (layout?.ownerDocument === doc) {
        layout.classList.add(selectedTheme.heroClass);
      } else if (!workspace) hero.append(seal ?? sigil(doc), details);
      else if (showSummary) {
        hero.className = "mw-header";
        const d = state.v11 ? deriveV11(state.v11, { level, levelCap }) : null;
        const caption = el("div", "mw-identity");
        caption.append(el("h2", "mw-name", currentPath?.name ?? "神话道途"));
        if (d?.phase) caption.append(muted(d.phase));
        const p = state.v11?.path_state?.[pathId];
        const lich = pathId === "immortal_lich";
        const trick = pathId === "trickster";
        const tTemper = { gambler: "概率破局者", jester: "剧场讽刺者", fey_wanderer: "荒野迷客" };
        const stance = trick ? tTemper[p?.temperament] : lich ? lichLabels[p?.temperament] : { salvation: "救赎", retribution: "惩戒" }[p?.stance];
        const trickBadges = trick ? [state.阶位 === 5 ? "生命本质：因果异数（保留原类型）" : null, "荒诞筹码 " + (state.v11?.combat_state?.wild_chips ?? 0) + "/3", { dull: "无趣", script_locked: "定稿" }[p?.fracture]] : [];
        const lichBadges = lich ? [state.阶位 === 5 ? "生物类型：不死生物" : null, state.阶位 >= 3 ? lichLabels[p?.phylactery?.vessel_status] : null, p?.phylactery?.vessel_status === "intact" ? lichLabels[p.phylactery.stability] : null] : [];
        const fracture = { dimmed: "黯淡", stalled: "阻滞", tarnished: "信用受损", backlash: "律法反噬", flickering: "魂火摇曳", desynced: "命匣失谐" }[p?.fracture];
        if (isLegend) {
          const status = el("div", "mw-status");
          const former = registry.get(p?.former_path_id)?.name;
          if (former) status.append(el("span", "", "曾行之路：" + former));
          status.append(el("span", "", "属性上限 " + d.ability_cap_override));
          if (d.bonus_hp) status.append(el("span", "", "生命韧性 +" + d.bonus_hp));
          caption.append(status);
        }
        if (!isLegend && (stance || fracture || p?.overdraft_debt)) {
          const status = el("div", "mw-status");
          for (const label of [stance, fracture, ...lichBadges, ...trickBadges, p?.overdraft_debt ? "债务 " + p.overdraft_debt : null].filter(Boolean)) status.append(el("span", "", label));
          caption.append(status);
        }
        const tags = el("div", "mw-tags");
        tags.append(el("span", "mw-rank", "MR " + ranks[state.阶位]));
        if (pool.上限 > 0) {
          const meter = el("div", "mw-meter");
          const count2 = el("div", "mw-meter-label");
          count2.append(el("span", "", "神话之力"), el("b", "", pool.剩余 + " / " + pool.上限 + " MP"));
          const crystals = el("div", "mw-crystals");
          crystals.setAttribute("aria-hidden", "true");
          for (let i = 0; i < pool.上限; i++) crystals.append(el("span", i < pool.剩余 ? "mw-charged" : ""));
          meter.append(count2, crystals);
          if (d?.locked_boon_mp) meter.append(el("small", "", "锁定 " + d.locked_boon_mp + " MP"));
          tags.append(meter);
        }
        const crest = el("div", "mw-crest");
        crest.setAttribute("aria-hidden", "true");
        if(pathId===DRAGON){const art=mythicImages.true_dragon_incarnation||{},src=art.routes?.[p?.route]??art.emblem;
          if(src){const im=doc.createElement('img');im.src=src;im.alt=DRAGON_ROUTES[p?.route]?.name??'真龙化身';im.draggable=false;im.style.cssText='width:100%;height:100%;object-fit:contain;border-radius:3px';crest.append(im);}else if(seal)crest.append(seal);
          if(p?.route){const rr=DRAGON_ROUTES[p.route];if(rr)caption.append(muted(rr.name+' · '+rr.deity));}
          const rr=el('div','dg-art-workspace-ranks');rr.style.cssText='display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-top:4px';
          for(let k=0;k<5;k++){const src=art.icons?.[k];if(!src)continue;const icon=doc.createElement('img');icon.src=src;icon.alt='MR '+(k+1);icon.title='神话 '+(k+1)+' 阶';icon.draggable=false;icon.style.cssText='width:25px;height:25px;object-fit:contain;border-radius:2px;opacity:'+(k+1<=state.阶位?'1':'.42');rr.append(icon);}caption.append(rr);
        }else if (seal || !lich) crest.append(seal ?? sigil(doc));
        hero.append(crest, caption, tags);
      }
      const paths2 = registry.list().filter((p) => !p.advancedOnly || p.id === pathId);
      const activeView = registry.has(state.当前道途) && views.get(state.当前道途);
      const slots = el("section", hasCustomLayout ? "ct-content" : "mp-stack");
      if (!workspace && state.阶段 !== "已定型") slots.append(row(title(paths2.length ? "选择道途" : "道途插槽")));
      const choices = !workspace && !pathId && paths2.length ? el("div", "mp-path-choices") : slots;
      if (choices !== slots) slots.append(choices);
      if (!workspace && !paths2.length) slots.append(el("div", "mp-box mp-empty", "底座已就绪，待装入具体道途模块"));
      const toolDrawer = workspace ? el("section", "ct-tools mw-diagnostics") : hasCustomLayout ? el("details", "ct-tools") : null;
      const tools = el("section", toolDrawer ? "ct-tools-content" : "mp-stack");
      if (workspace) {
        toolDrawer.id = "bg3-mythic-diagnostics";
        toolDrawer.hidden = !toolsExpanded;
        toolDrawer.append(title("校准与日志"), tools);
      } else if (toolDrawer) {
        toolDrawer.open = toolsExpanded;
        const summary = el("summary", "", "校准与日志");
        summary.addEventListener("click", () => {
          toolsExpanded = !toolDrawer.open;
        });
        toolDrawer.append(summary, tools);
      }
      const bookLabel = el("span", bound ? "mp-good" : "mp-note", bound ? "附加世界书 · 已绑定" : "附加世界书 · 待核验");
      const commands = el("div", "mp-stack");
      function guard() {
        if (gone || stamp !== locationStamp(host)) throw Error("会话或楼层已变更，请重新打开面板。");
        const chat = host.SillyTavern?.getContext?.();
        const generating = typeof chat?.isGenerating === "function" ? chat.isGenerating() : chat?.isGenerating;
        if (generating || doc.body.dataset.generating === "true")
          throw Error("请等待本轮生成结束。");
      }
      const adjust = () => {
        const actions = row();
        if (!state.阶位) {
          if (!paths2.length) actions.append(button("唤醒火花", () => preview(awaken(state)), "mp-accent"));
        } else {
          if (!state.v11 && state.阶位 < 5) actions.append(button("晋升一阶", () => preview((activeView?.advance ?? advanceRank)(state, registry), "晋升一阶")));
          const input = el("input");
          input.type = "number";
          input.min = "0";
          input.max = String(pool.上限);
          input.step = "1";
          input.value = String(pool.剩余);
          input.setAttribute("aria-label", "神话之力剩余");
          actions.append(row(muted("余量"), input, button("调整余量", () => {
            const remaining = input.valueAsNumber;
            if (!Number.isSafeInteger(remaining) || remaining < 0 || remaining > pool.上限) throw Error("请输入 0 至 " + pool.上限 + " 的整数。");
            preview({ ...state, 神话之力: { ...pool, 剩余: remaining } });
          })));
        }
        commands.replaceChildren(state.v11 ? muted(state.v11.mythic.legend_renounced ? "已转入凡人传奇。" : "神话资源随战斗与长休更新。") : actions);
      };
      const snapshot = JSON.stringify(raw);
      const preserveStory = (prev, updated) => {
        const story = normalizeStoryState(prev?.story_state);
        if (story && updated && typeof updated === "object" && !updated.story_state) {
          return { ...updated, story_state: story };
        }
        return updated;
      };
      const canBroadcastSword = (next, handoff) => Boolean(swordProse && handoff && next?.mythic?.path_id === "celestial_ascendant" && next?.action_receipt?.action_id === "heaven_sword" && encounter?.战斗中 === true && raw?.combat_state?.active_powers?.heaven_sword !== true);
      async function commit(next, recheck, handoff, continueSword = false) {
        const send = continueSword ? swordSendContext(host, doc) : void 0;
        if (continueSword && !send) throw Error("暂不能直接续写（输入框有草稿或酒馆未就绪）；可选择只发动。");
        if (!next?.mythic && !validateState(next)) throw Error("请核对调整值。");
        function check9(prev, latestFloor) {
          guard();
          if (JSON.stringify(prev) !== snapshot) throw Error("存档已改变，请刷新后重新确认。");
          if (!latestFloor) {
            recheck?.();
            return next;
          }
          const event = recheck?.(readLegendNative(latestFloor));
          if (!event?.type) return next;
          const result = transitionV11(prev, event);
          if (!result.ok || JSON.stringify(result.state) !== JSON.stringify(next)) throw Error("本体状态已变更，请重新选择。");
          return result.state;
        }
        guard();
        if (!ctx.getBoundWorldbooks().additional.includes(book2)) throw Error("请先核验附加世界书。");
        const stage = (previous2, updated, floor2) => swordProse && handoff ? stageSwordNarration(previous2, updated, floor2, host.SillyTavern?.getContext?.()?.chat) : updated;
        const expectedNext = stage(raw, preserveStory(raw, next), floor);
        if (continueSword && (!canBroadcastSword(next, handoff) || !expectedNext.sword_prose)) throw Error("当前楼层不能直接续写，尚未发动。");
        if (typeof ctx.readModData === "function") check9(ctx.readModData(key3));
        if (typeof ctx.runStateTransaction === "function") {
          await ctx.runStateTransaction((latestFloor) => {
            const previous2 = latestFloor?.拓展?.[key3];
            const updated = stage(previous2, preserveStory(previous2, check9(previous2, latestFloor)), latestFloor);
            if(next?.mythic?.path_id===DRAGON||previous2?.mythic?.path_id===DRAGON)return applyDragonFloor(latestFloor,previous2,updated);
            if (next?.mythic?.path_id === LEGEND) {
              return applyLegendWriteToFloor(latestFloor, previous2, updated, bundledLegendRules ?? {});
            }
            const ext = latestFloor?.拓展 && typeof latestFloor.拓展 === "object" && !Array.isArray(latestFloor.拓展) ? latestFloor.拓展 : {};
            return { ...latestFloor, 拓展: { ...ext, [key3]: updated } };
          }, { requireValidation: true });
        } else {
          check9(ctx.readModData(key3));
          await ctx.writeModData(key3, (prev) => stage(prev, preserveStory(prev, check9(prev)), readFloor(host, ctx)));
        }
        if (gone) return;
        guard();
        const afterFloor = readFloor(host, ctx);
        const saved = afterFloor?.拓展 && Object.hasOwn(afterFloor.拓展, key3) ? afterFloor.拓展[key3] : ctx.readModData?.(key3);
        const same = JSON.stringify(saved) === JSON.stringify(expectedNext);
        if (!same) {
          draw("读回数据不一致，请核对最新楼层。");
          return;
        }
        let status = "已保存到最新楼层。";
        const receipt = saved?.action_receipt;
        const newAction = handoff && receipt && (receipt.mp > 0 ? raw?.mythic?.mp_current - saved.mythic.mp_current === receipt.mp : receipt.path_id === "immortal_lich" && receipt.action_id === "command_graveguard" ? JSON.stringify(raw?.path_state?.immortal_lich?.graveguard) !== JSON.stringify(saved.path_state?.immortal_lich?.graveguard) : receipt.action_id === "ultimate" && saved.combat_state?.long_rest_flags?.ultimate_miracle_used === true && raw?.combat_state?.long_rest_flags?.ultimate_miracle_used !== true);
        if (newAction && swordProse && saved.sword_prose && receipt.action_id === "heaven_sword") {
          pendingDraft = null;
          pendingHandoff = null;
          status = "天堂之剑已开启。照常输入行动，下一轮正文会接上。";
          if (continueSword) {
            const result = await sendSwordTurn(host, doc, send);
            status = result === "continued" ? "天堂之剑已开启，已请求正文续写。" : result === "sent" ? "天堂之剑已开启，行动已提交；请回到酒馆查看或继续。" : "天堂之剑已开启，未能确认续写；请先查看聊天记录。";
          }
        } else if (newAction) {
          const result = handoffPanelReceipt(doc, host, saved);
          pendingDraft = null;
          pendingHandoff = result === "filled" ? null : { stamp, saved };
          if (result === "filled") status = "行动已填入输入框，等你发送。";
          else if (result === "draft") status = "权能已记账，原草稿未改；可复制或追加。";
          else status = "权能已记账，暂未填入输入框；可在下方复制。";
        }
        try {
          ctx.refresh?.();
        } catch {
        }
        if (!gone) draw(status);
      }
      const applyLegendAction = typeof ctx.runStateTransaction === "function" ? async (event, name2, verify) => {
        guard();
        if (!ctx.getBoundWorldbooks().additional.includes(book2)) throw Error("请先核验附加世界书。");
        await ctx.runStateTransaction((floor2) => {
          guard();
          if (verify) event = verify(readLegendNative(floor2));
          if (JSON.stringify(floor2.拓展?.[key3]) !== snapshot) throw Error("存档已改变，请重新确认。");
          return applyNativeLegendCraft(floor2, event, bundledLegendRules ?? {}, legendBrowserRoll);
        }, { requireValidation: true });
        if (!gone) {
          guard();
          draw(name2 + "已结算。");
        }
      } : void 0;
      function preview(next, action = "校准神话状态", recheck, handoff = false) {
        guard();
        note.textContent = "";
        const after = viewState(next);
        const beforePool = state.神话之力, afterPool = after.神话之力;
        const updates = [];
        if (state.当前道途 !== after.当前道途 && after.当前道途) updates.push(name(after));
        if (state.阶位 !== after.阶位) updates.push("MR " + ranks[state.阶位] + " → " + ranks[after.阶位]);
        if (beforePool.剩余 !== afterPool.剩余 || beforePool.上限 !== afterPool.上限) updates.push("神话之力 " + beforePool.剩余 + "/" + beforePool.上限 + " → " + afterPool.剩余 + "/" + afterPool.上限 + " MP");
        const change = updates.join("　·　");
        if (workspace && body.contains(doc.activeElement)) originFocus = keyOf(doc.activeElement);
        const target = workspace || toolDrawer ? review : commands;
        if (toolDrawer) review.hidden = false;
        const description = el("div", "ct-review-copy");
        description.append(title(action));
        if (change) description.append(muted(change));
        const autoSword = canBroadcastSword(next, handoff);
        if (workspace && handoff && !autoSword) {
          const draft = actionDraft(next);
          if (draft) description.append(el("p", "mw-review-draft", draft));
        }
        const activate = button(autoSword ? "只发动" : workspace && handoff ? "确认发动" : "确认写入", () => commit(next, recheck, handoff), autoSword ? "" : "mp-accent");
        if (!autoSword) activate.setAttribute("aria-label", "确认写入");
        const buttons = row(button("取消", () => draw()), activate);
        if (autoSword) {
          description.append(muted("可以直接把发动行动送入正文，也可以保留草稿、只发动。"));
          buttons.append(button("发动并续写", () => commit(next, recheck, handoff, true), "mp-accent"));
        }
        const reviewError = el("p", "mw-review-error");
        reviewError.setAttribute("role", "alert");
        target.replaceChildren(description, buttons, reviewError);
        if (!toolDrawer) target.scrollIntoView?.({ block: "center" });
        target.querySelector?.("button")?.focus?.({ preventScroll: true });
        if (workspace) target.scrollIntoView?.({ block: "nearest" });
      }
      function renderFeedbackBar(messageText = "") {
        if (pendingHandoff && (pendingHandoff.stamp !== stamp || JSON.stringify(pendingHandoff.saved) !== snapshot)) {
          pendingHandoff = null;
        }
        if (pendingDraft && pendingDraft.stamp !== stamp) {
          pendingDraft = null;
        }
        note.textContent = messageText;
        const activeText = pendingHandoff ? actionDraft(pendingHandoff.saved) : pendingDraft ? pendingDraft.text : "";
        const children = [note];
        if (activeText) {
          const actions = el("div", "mw-feedback-actions");
          const copyBtn = button("复制草稿", async () => {
            const ok3 = await copyDraftText(host, activeText);
            note.textContent = ok3 ? "已复制行动草稿，可直接粘贴发送。" : "剪贴板不可用，请展开下方文本手动复制。";
            if (!ok3 && fallback) fallback.open = true;
          });
          const appendBtn = button("追加到输入框", () => {
            guard();
            const res = appendDraftToComposer(doc, host, activeText);
            if (res === "filled" || res === "appended") {
              pendingDraft = null;
              if (pendingHandoff) {
                pendingHandoff = null;
                draw(res === "appended" ? "已追加到输入框末尾，等你发送。" : "行动已填入输入框，等你发送。");
              } else {
                renderFeedbackBar(res === "appended" ? "已追加到输入框末尾，未改动存档。" : "已填入输入框，未改动存档。");
              }
            } else if (res === "already") {
              note.textContent = "输入框末尾已包含该行动草稿。";
            } else {
              note.textContent = "暂未找到可用的酒馆输入框，请使用「复制草稿」。";
            }
          });
          const retryBtn = button("重新填入", () => {
            guard();
            if (pendingHandoff) {
              const retained = pendingHandoff;
              const latestFloor = readFloor(host, ctx);
              const latestSaved = latestFloor?.拓展?.[key3] ?? ctx.readModData?.(key3);
              if (pendingHandoff !== retained || retained.stamp !== locationStamp(host) || JSON.stringify(latestSaved) !== JSON.stringify(retained.saved)) {
                pendingHandoff = null;
                draw("楼层已变更，未填入旧行动。");
                return;
              }
              const done2 = handoffPanelReceipt(doc, host, retained.saved);
              if (done2 === "filled") {
                pendingHandoff = null;
                draw("行动已填入输入框，等你发送。");
              } else {
                note.textContent = done2 === "draft" ? "输入框还有草稿，未覆盖；可点击「复制草稿」或「追加到输入框」。" : "暂未找到可用的酒馆输入框。";
              }
              return;
            }
            const done = writeDraftToComposer(doc, host, activeText);
            if (done === "filled") {
              pendingDraft = null;
              renderFeedbackBar("已填入输入框，未发送，也未改动存档。");
            } else {
              note.textContent = done === "draft" ? "输入框还有草稿，未覆盖；可点击「复制草稿」或「追加到输入框」。" : "暂未找到可用的酒馆输入框。";
            }
          });
          actions.append(copyBtn, appendBtn, retryBtn);
          var fallback = el("details", "mw-draft-text");
          fallback.append(el("summary", "", "查看行动文本"), el("p", "", activeText));
          children.push(actions, fallback);
        }
        feedbackBar.replaceChildren(...children);
      }
      const draftOnly = (text) => {
        guard();
        const result = writeDraftToComposer(doc, host, text);
        if (result === "filled") {
          pendingDraft = null;
          renderFeedbackBar("已填入输入框，未发送，也未改动存档。");
        } else if (result === "draft") {
          pendingDraft = { stamp, text };
          renderFeedbackBar("输入框已有草稿，未覆盖；可选择「复制草稿」或「追加到输入框」。");
        } else {
          pendingDraft = { stamp, text };
          renderFeedbackBar("未找到可用的酒馆输入框，可在下方「复制草稿」。");
        }
        feedbackBar.scrollIntoView?.({ block: "nearest" });
      };
      const chatState = host?.SillyTavern?.getContext?.();
      const isGeneratingNow = (typeof chatState?.isGenerating === "function" ? chatState.isGenerating() : chatState?.isGenerating) || doc.body?.dataset?.generating === "true";
      const floorContext = parseFloorContext(floor, {
        writable: accessible && valid && bound && state.v11?.mythic.enabled !== false,
        accessible,
        bound,
        valid,
        generating: Boolean(isGeneratingNow),
        enabled: state.v11?.mythic.enabled !== false
      });
      const contextStrip = workspace ? renderFloorContextStrip(doc, floorContext, {
        pathId,
        mr: state.阶位,
        nextLevel: state.v11 ? deriveV11(state.v11, { level, levelCap })?.next_level : null
      }) : null;
      if (workspace && !pathId && !state.v11?.mythic.legend_renounced) {
        const selectable = accessible && valid && bound && Number(level)>=3;
        slots.append(renderPathEntry({
          doc,
          paths: paths2,
          canChoose: selectable,
          blockedReason: !valid ? "当前存档仅供查看。" : !accessible ? "楼层变量尚未就绪。" : !bound && !bindingFailed ? "正在连接道途世界书…" : "",
          onChoose: (path) => {
            if (!selectable || !registry.has(path.id)) return;
            try {
              if (views.has(path.id)) {
                const current = normalizeV11(raw, raw?.mythic ? {} : { enabled: true });
                preview(transitionV11(current, { type: "select_path", path_id: path.id }).state, "选择" + path.name);
              } else {
                preview(formPath(state.阶位 === 0 ? awaken(state) : state, path.id, registry), "选择" + path.name);
              }
            } catch (err) {
              note.textContent = err?.message || "请刷新后再试。";
            }
          }
        }));
        /* unused spark draft removed */
      } else if (workspace && state.v11?.mythic.legend_renounced && !isLegend) {
        slots.append(el("h2", "mw-name", "凡人传奇"));
      }
      for (const path of workspace && (!pathId || state.v11?.mythic.legend_renounced && !isLegend) ? [] : paths2) {
        if (pathId && pathId !== path.id) continue;
        const card = el("div", hasCustomLayout ? "mp-stack" : "mp-stack mp-box");
        const view = views.get(path.id);
        if (view) {
          if (state.v11?.mythic.legend_renounced && !isLegend) continue;
          view.render({ card, path, state, rawState: raw, floor, level, levelCap, legendNative, readLegendNative, applyLegendAction, encounter, readEncounter, readFloorState: () => readFloor(host, ctx), draftOnly, registry, preview, commit, el, button, row, title, muted, ranks, workspace, workspaceScope, workspaceDraft, dragonDesign:ctx.dragonDesign, writable: accessible && valid && bound });
          choices.append(card);
          continue;
        }
        card.append(title(path.name), muted(registry.renderSummary(path.id)));
        if (!state.当前道途 && accessible && valid && bound)
          card.append(button("选择" + path.name, () => preview(formPath(state.阶位 === 0 ? awaken(state) : state, path.id, registry), "激活" + path.name), "mp-accent"));
        choices.append(card);
      }
      tools.append(toolDrawer ? bookLabel : row(title("安全校准"), bookLabel), row(button("刷新状态", () => draw())));
      if (!bound && bindingFailed) slots.prepend(row(muted("道途世界书未能连接。"), button("重试连接", () => {
        guard();
        bindingFailed = false;
        bindingAttempted = false;
        remainingChecks = 20;
        draw();
        return checkReadiness();
      }, "mp-accent")));
      if (accessible && valid && bound) adjust();
      else commands.append(muted(!valid ? "存档格式待核对，当前仅供查看。" : !accessible ? "等待楼层变量就绪。" : "等待连接道途世界书。"));
      const trial = typeof trialTools === "function" && accessible && valid && bound && !state.v11?.mythic.legend_renounced && state.v11?.mythic.enabled !== false && state.阶位 < 5 && ["celestial_ascendant", "infernal_pactlord", "immortal_lich", "trickster"].includes(pathId) ? row(button("测试：直升 MR Ⅴ", () => preview(trialTools(raw), "仅在试玩对话使用：直升 MR Ⅴ"), "mp-accent")) : null;
      if (typeof trialTools === "function" && accessible && valid && bound) {
        const legendDev = el("details", "mw-legend-dev");
        legendDev.append(el("summary", "", "开发测试 · 凡人传奇"));
        const choices2 = el("select");
        choices2.setAttribute("aria-label", "曾行之路测试来源");
        for (const id2 of LEGEND_FORMER_PATHS) {
          const option = el("option", "", registry.get(id2)?.name ?? id2);
          option.value = id2;
          choices2.append(option);
        }
        if (pathId && LEGEND_FORMER_PATHS.includes(pathId)) choices2.value = pathId;
        legendDev.append(choices2);
        for (const mr of [3, 4, 5]) legendDev.append(button("测试传奇 MR " + ranks[mr], () => {
          preview(trialTools(raw, { legendRank: mr, former: choices2.value }), "测试清算：" + registry.get(choices2.value)?.name + " → 凡人传奇 MR " + ranks[mr]);
        }));
        tools.append(legendDev);
      }
      renderFeedbackBar(message);
      tools.append(commands);
      note.classList.toggle("ct-tool-toast", !!toolDrawer);
      if (workspace) {
        let choose = function(id2) {
          if (activePage !== id2) work.scrollTop = 0;
          activePage = id2;
          for (const child of groups) child.hidden = (child.dataset.mythicPage ?? "power") !== id2;
          for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.focusKey === id2));
          if (trial) trial.hidden = id2 !== "growth";
        };
        const nav = el("nav", "mw-nav");
        nav.setAttribute("aria-label", "道途分类");
        const pages = [["power", "权能", "✦"], ["growth", "成长", "◇"], ["records", pathId === "infernal_pactlord" ? "契约" : pathId === "immortal_lich" ? "命匣" : pathId === "trickster" ? "戏法" : isLegend ? "来路" : "铭刻", "✧"]];
        const card = choices.firstElementChild;
        const groups = Array.from(card?.children ?? []);
        const buttons = [];
        const work = el("div", "mw-work");
        work.tabIndex = 0;
        work.setAttribute("aria-label", "道途内容");
        if (pathId && state.阶位 > 0) {
          for (const [id2, label, glyph] of pages) {
            if (!groups.some((g) => (g.dataset.mythicPage ?? "power") === id2) && !(id2 === "growth" && trial)) continue;
            const b = button(label, () => choose(id2));
            const mark = el("span", "mw-nav-mark", glyph);
            mark.setAttribute("aria-hidden", "true");
            b.prepend(mark);
            b.setAttribute("aria-label", label);
            b.dataset.focusKey = id2;
            buttons.push(b);
            nav.append(b);
          }
          const first = buttons[0]?.dataset.focusKey;
          choose(buttons.some((b) => b.dataset.focusKey === activePage) ? activePage : first ?? "power");
        } else if (pathId) choose("growth");
        const columns = el("div", "mw-columns");
        if (pathId) columns.dataset.selected = "";
        const settings = button("⚙", () => {
          toolsExpanded = !toolsExpanded;
          toolDrawer.hidden = !toolsExpanded;
          settings.setAttribute("aria-expanded", String(toolsExpanded));
          if (toolsExpanded) toolDrawer.scrollIntoView?.({ block: "nearest" });
        }, "mw-settings");
        settings.setAttribute("aria-label", "校准与日志");
        settings.setAttribute("aria-controls", toolDrawer.id);
        settings.setAttribute("aria-expanded", String(toolsExpanded));
        const contentHead = el("div", "mw-toolbar");
        if (!hosted) contentHead.append(exit);
        contentHead.append(settings);
        if (showSummary) hero.append(contentHead);
        else {
          const entryTop = el("div", "mw-entry-top");
          if (contextStrip) entryTop.append(contextStrip);
          entryTop.append(contentHead);
          work.append(entryTop);
        }
        work.append(feedbackBar, slots, ...trial ? [trial] : [], toolDrawer);
        if (nav.childElementCount) columns.append(nav);
        columns.append(work);
        body.replaceChildren(...showSummary ? [hero, ...contextStrip ? [contextStrip] : []] : [], columns);
        work.scrollTop = scrollTop;
        for (const [p, top] of scrollChain) p.scrollTop = top;
        if (focusKey) {
          const nodes = Array.from(body.querySelectorAll("button,input,select,summary"));
          nodes.find((n) => !n.closest("[hidden]") && (n.getAttribute("data-focus-key") ?? n.getAttribute("aria-label") ?? n.textContent) === focusKey)?.focus?.({ preventScroll: true });
        }
        if (workspace && dialog.isConnected && !dialog.contains(doc.activeElement)) settings.focus({ preventScroll: true });
      } else if (toolDrawer) body.replaceChildren(layout ?? hero, ...trial ? [trial] : [], slots, toolDrawer, feedbackBar);
      else {
        tools.append(feedbackBar);
        body.replaceChildren(layout ?? hero, ...trial ? [trial] : [], slots, tools);
      }
    }
    const leave = () => {
      close();
      onBack?.();
    };
    const exit = button(workspace ? "←" : "×", workspace ? leave : close, "mp-close");
    exit.setAttribute("aria-label", workspace ? "返回道途列表" : "关闭");
    const barHeading = workspace ? null : title("✦ 神话道途");
    const bar = workspace ? row(exit) : row(barHeading, exit);
    bar.classList.add("mp-bar");
    if (workspace) dialog.append(body, review, frame);
    else dialog.append(bar, body, review, frame);
    if (!workspace) dialog.onpointerdown = (event) => event.stopPropagation();
    let hostEscHandler = null;
    if (!workspace) {
      hostEscHandler = (event) => {
        if (event.key !== "Escape" || gone) return;
        event.preventDefault();
        event.stopPropagation();
        close();
      };
      host.addEventListener("keydown", hostEscHandler, true);
    }
    dialog.onkeydown = (event) => {
      if (event.key === "Escape") {
        if (hosted && review.hidden && !toolsExpanded) return;
        event.preventDefault();
        event.stopPropagation();
        if (workspace && !review.hidden) {
          draw();
        } else if (workspace && !hosted) leave();
        else if (workspace && toolsExpanded) {
          toolsExpanded = false;
          draw();
        } else close();
      }
    };
    dialog.addEventListener("cancel", close);
    dialog.addEventListener("close", close);
    function applySkinVars() {
      for (const k of appliedVars) dialog.style.removeProperty(k);
      appliedVars = [];
      for (const [k, v] of Object.entries(selectedTheme?.vars[dialog.dataset.theme] ?? {})) {
        dialog.style.setProperty(k, v);
        appliedVars.push(k);
      }
    }
    function theme(value) {
      dialog.dataset.theme = value === "parchment" ? value : "obsidian";
      applySkinVars();
    }
    try {
      theme(ctx.getTheme?.());
      unsubscribe = ctx.onThemeChange?.(theme);
      draw();
      doc.head.append(style);
      (workspace ? mount : doc.body).append(dialog);
      if (!workspace) dialog.showModal();
      (hosted ? dialog : exit).focus({ preventScroll: true });
      const ready = readReadiness();
      if (!ready.bound || !ready.accessible) scheduleReadiness();
    } catch (error) {
      close();
      throw error;
    }
    return close;
  }

  // src/mod/index.mjs
  var book = bookName;
  var key2 = "神话道途";
  var ranks2 = ["0", "Ⅰ", "Ⅱ", "Ⅲ", "Ⅳ", "Ⅴ"];
  var knownPaths = ["celestial_ascendant", "infernal_pactlord", "immortal_lich", "trickster", "true_dragon_incarnation", "legendary_mortal"];
  function boot(paths2 = [], frame = window, modules = /* @__PURE__ */ new Map(), trialTools, workspaceMount, swordProse = false) {
    const host = frame.parent;
    const registry = new PathRegistry(paths2.map(({ theme, ...path }) => {
      const mod = modules.get(path.id);
      return { ...path, theme: mod?.theme ?? mod?.default?.theme };
    }));
    const views = /* @__PURE__ */ new Map();
    for (const [id2, mod] of modules) {
      if (registry.has(id2) && typeof mod.createView === "function") views.set(id2, mod.createView(mod));
    }
    let bound, handle, close, surface, disposed = false;
    function dismiss() {
      const end = close, old = surface;
      close = surface = void 0;
      try {
        end?.();
      } finally {
        old?.cleanup();
      }
    }
    function isTabHub(hub) {
      return typeof hub?.tabContentSelector === "string" && typeof hub?.openTab === "function";
    }
    function isModEnabled() {
      if (bound===undefined) return true;
      if (typeof handle?.isEnabled === "function") return Boolean(handle.isEnabled());
      const found = (bound ?? host?.BG3Hub)?.listMods?.()?.find((m) => m.id === spec.id);
      return found ? Boolean(found.enabled) : Boolean(spec.enabledByDefault);
    }
    async function toggleData(ctx, on, data) {
      const applyUpdate = (prev) => {
        const base = prev ?? data;
        const next = normalizeV11(base, { enabled: on });
        const story = normalizeStoryState(base?.story_state);
        if (story && !next.story_state) next.story_state = story;
        return next;
      };
      if (typeof ctx?.runStateTransaction === "function") {
        await ctx.runStateTransaction((floor) => {
          const previous = floor?.拓展?.[key2];
          const next = applyUpdate(previous);
          if (previous?.mythic?.path_id === "legendary_mortal" || next?.mythic?.path_id === "legendary_mortal") {
            return applyLegendWriteToFloor(floor, previous, next, bundledLegendRules ?? {});
          }
          const ext = floor?.拓展 && typeof floor.拓展 === "object" && !Array.isArray(floor.拓展) ? floor.拓展 : {};
          return { ...floor, 拓展: { ...ext, [key2]: next } };
        }, { requireValidation: true });
        return;
      }
      await ctx?.writeModData?.(key2, applyUpdate);
    }
    function readLiveSnapshot(ctx) {
      let floor;
      let ready2 = false;
      if (typeof ctx?.readLatestFloor === "function") {
        try {
          const latest = ctx.readLatestFloor();
          ready2 = Boolean(latest?.ready && latest?.statData);
          floor = latest?.statData ?? void 0;
        } catch {
          floor = void 0;
        }
      }
      if (!floor) {
        try {
          floor = readFloor(host, ctx);
          ready2 = Boolean(floor && typeof floor === "object");
        } catch {
          floor = void 0;
        }
      }
      let raw = floor?.拓展 && typeof floor.拓展 === "object" && Object.hasOwn(floor.拓展, key2) ? floor.拓展[key2] : void 0;
      if (raw === void 0 && typeof ctx?.readModData === "function") {
        try {
          raw = ctx.readModData(key2);
          if (raw !== void 0) ready2 = true;
        } catch {
        }
      }
      return { ready: ready2, floor, raw };
    }
    const spec = {
      id: "bg3-dragon",
      name: "真龙化身",
      version: "3.0.0",
      summary: "真龙化身 V3 · 白金、五色与红宝石龙，龙巢宝库及传奇行动。",
      worldbooks: [book],
      dataKey: key2,
      enabledByDefault: false,
      tab: {
        icon: "✦",
        label: "道途",
        title: "无名火花 · 神话道途",
        order: 100,
        mode: "panel",
        render(container, ctx) {
          if (disposed) return;
          dismiss();
          try {
            close = openPanel({
              host,
              ctx,
              registry,
              book,
              key: key2,
              views,
              trialTools,
              swordProse,
              mount: container,
              onBack: () => {
                dismiss();
                if (typeof bound?.openTab === "function") bound.openTab("hub");
              }
            });
          } catch (error) {
            dismiss();
            throw error;
          }
          return () => dismiss();
        },
        onLeave() {
          dismiss();
        }
      },
      getStatus(ctx) {
        const enabled = isModEnabled();
        if (!enabled) {
          return { badge: "", detail: "未启用（世界书已解绑 · 0 Token，既有存档保留）。" };
        }
        let available = null;
        let boundBooks = null;
        try {
          available = ctx?.listWorldbooks?.();
        } catch {
        }
        try {
          boundBooks = ctx?.getBoundWorldbooks?.();
        } catch {
        }
        if (Array.isArray(available) && !available.includes(book)) {
          return { badge: "", detail: `未检测到世界书《${book}》，请先导入世界书后再使用。` };
        }
        if (boundBooks && Array.isArray(boundBooks.additional) && !boundBooks.additional.includes(book)) {
          return { badge: "", detail: `世界书《${book}》尚未挂载到当前角色，请刷新或重新启用。` };
        }
        const { ready: ready2, floor, raw } = readLiveSnapshot(ctx);
        if (!ready2) {
          return { badge: "待开局/未初始化", detail: "世界书已挂载；待楼层变量就绪后可在「道途」面板选择。" };
        }
        const actorName = typeof floor?.主角?.姓名 === "string" && floor.主角.姓名.trim() ? floor.主角.姓名.trim() : "";
        const level = Number.isInteger(floor?.主角?.等级) ? floor.主角.等级 : null;
        const actorTag = [actorName, level != null ? `Lv.${level}` : ""].filter(Boolean).join(" ");
        if (!raw || !raw.mythic && !knownPaths.includes(raw.当前道途) && !raw.阶位) {
          return {
            badge: "未觉醒 · 无名火花",
            detail: [actorTag, "世界书已挂载，尚未选定神话道途（可在「道途」面板选取）。"].filter(Boolean).join(" · ")
          };
        }
        const norm = normalizeV11(raw);
        const m = norm.mythic;
        const d = deriveV11(norm, { level });
        if (m.path_id === "legendary_mortal") {
          const lg = norm.path_state?.legendary_mortal ?? {};
          const former = lg.former_path_id;
          const formerName = former ? registry.get(former)?.name ?? former : "";
          const artsCount = (lg.cross_class_arts ?? []).length;
          const boonsCount = (lg.epic_boons ?? []).length;
          return {
            badge: `凡人传奇 · MR ${ranks2[m.mr]}`,
            detail: [
              actorTag,
              d.phase || "",
              `英雄点 ${m.mp_current}/${d.mp_max}`,
              formerName ? `曾行：${formerName}` : "直选凡人",
              m.mr >= 2 ? `技艺 ${artsCount}/${d.art_slots}` : "",
              m.mr >= 4 ? `恩惠 ${boonsCount}/${d.boon_slots}` : "",
              m.ascension_ready ? "晋升就绪" : ""
            ].filter(Boolean).join(" · ")
          };
        }
        if (!m.path_id) {
          return {
            badge: m.mr > 0 ? `无名火花 · MR ${ranks2[m.mr]}` : "未觉醒 · 无名火花",
            detail: [
              actorTag,
              m.mr > 0 ? `MP ${m.mp_current}/${d.mp_max}` : "待选择神话道途"
            ].filter(Boolean).join(" · ")
          };
        }
        const pathName = registry.get(m.path_id)?.name ?? m.path_id;
        const rawFrac = norm.path_state?.[m.path_id]?.fracture;
        const frac = typeof rawFrac === "string" ? rawFrac : rawFrac?.state;
        const fracText = frac && frac !== "none" ? frac === "stalled" ? "裂痕·羽翼黯淡" : frac === "dimmed" ? "裂痕·圣光蒙尘" : frac === "backlash" ? "裂痕·律法反噬" : frac === "tarnished" ? "裂痕·信用受损" : frac === "desynced" ? "裂痕·命匣失谐" : frac === "flickering" ? "裂痕·魂火摇曳" : frac === "stagnant" ? "裂痕·命运凝滞" : frac === "dull" ? "裂痕·狂想枯竭" : frac === "severe" ? "裂痕·严重" : frac === "shaken" ? "裂痕·动摇" : "存在裂痕" : "";
        const ca = m.path_id === "celestial_ascendant" ? norm.path_state?.celestial_ascendant : null;
        const caRoute = ca ? ca.route === "retribution" ? "惩戒路线" : "救赎路线" : "";
        const caSan = ca && m.mr >= 1 ? `圣域 Lv.${ranks2[ca.sanctuary?.level ?? 1]} · 圣物 ${(ca.sanctuary?.relics ?? []).length}/${d.relic_cap ?? 1}` : "";
        const inf = m.path_id === "infernal_pactlord" ? norm.path_state?.infernal_pactlord : null;
        const infDebt = inf ? `赤字 ${inf.overdraft_debt}/${d.deficit_max ?? d.pb ?? 2}` : "";
        const infCourt = inf && m.mr >= 4 ? inf.court_state === "suppressed" ? "法庭收敛" : "法庭展开" : "";
        const infCoins = inf && m.mr >= 5 && inf.soul_coins > 0 ? `灵魂硬币 ${inf.soul_coins}` : "";
        const li = m.path_id === "immortal_lich" ? norm.path_state?.immortal_lich : null;
        const liMan = li ? li.manifestation === "deathlord" ? "冥渊战将" : "秘法巫妖" : "";
        const liPhyl = li ? `命匣：${li.phylactery_status === "destroyed" ? "已毁" : li.phylactery_status === "damaged" ? "受损" : "完好"}` : "";
        const liAura = li && m.mr >= 4 ? li.aura_state === "suppressed" ? "光环收敛" : "光环展开" : "";
        const tr = m.path_id === "trickster" ? norm.path_state?.trickster : null;
        const trSlots = tr && m.mr >= 1 ? `奇谋 ${(tr.tricks_equipped ?? []).length}/${d.slots ?? 1}` : "";
        const trTheater = tr && m.mr >= 4 ? tr.theater_state === "suppressed" ? "剧场收敛" : "剧场展开" : "";
        return {
          badge: `${pathName} · MR ${ranks2[m.mr]}`,
          detail: [
            actorTag,
            caRoute || liMan || d.phase || "",
            `MP ${m.mp_current}/${d.mp_max}`,
            caSan,
            infDebt,
            infCourt,
            infCoins,
            liPhyl,
            liAura,
            trSlots,
            trTheater,
            m.ascension_ready ? "晋升就绪" : "",
            fracText
          ].filter(Boolean).join(" · ")
        };
      },
      async onEnable(ctx) {
        let data;
        try {
          data = await ctx?.readModData?.(key2);
        } catch {
          data = void 0;
        }
        if (data != null) {
          if (data.mythic || knownPaths.includes(data.当前道途)) {
            await toggleData(ctx, true, data);
          }
          return;
        }
        try {
          if (!disposed) await ctx?.notify?.("待楼层变量就绪，可在面板选择神话道途。", "info");
        } catch {
        }
      },
      onOpen(ctx) {
        if (disposed) return;
        if (isTabHub(bound)) {
          bound.openTab(spec.id);
          return;
        }
        dismiss();
        surface = workspaceMount?.({ host, hub: bound, onClose: dismiss });
        try {
          close = openPanel({ host, ctx, registry, book, key: key2, views, trialTools, swordProse, mount: surface?.mount, onBack: dismiss });
        } catch (error) {
          dismiss();
          throw error;
        }
      },
      async onDisable(ctx) {
        dismiss();
        let data;
        try {
          data = await ctx?.readModData?.(key2);
        } catch {
          return;
        }
        if (data?.mythic || knownPaths.includes(data?.当前道途)) {
          await toggleData(ctx, false, data);
        }
      },
      onUnmount() {
        bound = void 0;
        dispose();
      }
    };
    function detach() {
      host.removeEventListener("bg3-hub-ready", ready);
      const q = host.__BG3_HUB_QUEUE__;
      const index = Array.isArray(q) ? q.indexOf(attach) : -1;
      if (index >= 0) q.splice(index, 1);
    }
    function dispose() {
      if (disposed) return;
      disposed = true;
      detach();
      frame.removeEventListener("pagehide", dispose);
      dismiss();
      if (bound) {
        if (handle?.unregister) handle.unregister();
        else bound.unregisterMod?.(spec.id);
      }
      bound = void 0;
      handle = void 0;
    }
    win.BG3DragonCore=Object.freeze({getConfig:dragonConfig,prepareShatter:prepareDragonShatter,inventoryRefs:dragonInventoryRefs});
    return {spec,dispose(){dismiss();disposed=true;bound=void 0;handle=void 0;},normalize:normalizeV11,transition:transitionV11,applyFloor:applyDragonFloor,getConfig:dragonConfig,prepareShatter:prepareDragonShatter,inventoryRefs:dragonInventoryRefs,limits:dragonLimits,hoard:computeHoardValuation,upgradeDieFace};
    function attach(hub) {
      if (!hub?.ready || disposed || bound) return;
      handle = hub.registerMod(spec);
      bound = hub;
      detach();
    }
    function ready() {
      attach(host.BG3Hub);
    }
    frame.addEventListener("pagehide", dispose, { once: true });
    if (host.BG3Hub?.ready) ready();
    else {
      host.addEventListener("bg3-hub-ready", ready);
      (host.__BG3_HUB_QUEUE__ ??= []).push(attach);
    }
    return dispose;
  }

  // install.mjs
  return boot(JSON.parse('[{"id":"true_dragon_incarnation","name":"真龙化身","tag":"龙裔 · 龙巢与宝库","summary":"白金/五色/红宝石三系龙神路线，真龙变形、吐息与四阶成长宝库","description":"无需龙族血统或向神明宣誓，通过星界火花觉醒巨龙权柄。永久选择白金龙（巴哈姆特）、五色龙（提亚马特）或红宝石龙（萨迪沃），经营龙巢与四阶成长宝库，体验真龙变形、龙威、传奇抗性与行动、巢穴投影与古龙神话阶段。","awaken":{"minRank":0,"resonance":{}},"form":{"minRank":1,"resonance":{}},"worldbook":[],"abilities":{"1":[{"id":"dragon_scales","name":"龙鳞（吐息 · 路线抗性 · 私人龙巢）","cost":1,"description":"学会龙语、无甲 13+敏/体（穿甲 +1）、路线抗性与基础吐息（不可法术反制），开启沉眠宝库。"}],"2":[{"id":"half_dragon","name":"半龙（龙翼 30 尺 · 龙爪 · 盲视 · 萌动宝库）","cost":1,"description":"自由显露龙翼飞行 30 尺、龙爪与 30 尺盲视，伤害骰升阶并开启萌动宝库（短休回半 MP）。"}],"3":[{"id":"young_dragon","name":"青年龙（真龙形态 · 龙威 · 多重攻击）","cost":1,"description":"附赠动作切换原貌/半龙/大型真龙（0 MP，休整后首变获 8×PB 临时生命）；飞行 40 尺与 30 尺龙威。"}],"4":[{"id":"adult_dragon","name":"成年龙（巨型 · 传奇抗性/行动 · 巢穴投影）","cost":0,"description":"巨型真龙、飞行 60 尺、盲视 60 尺、触及 +10 尺；获 1 次传奇抗性、2 点传奇行动与 30 尺觉醒巢穴投影。"}],"5":[{"id":"ancient_dragon","name":"古龙（超巨型 · 化形 · 终极吐息 · 神话阶段）","cost":3,"description":"常驻龙类本质与自由化形、飞行 80 尺；获 2 次传奇抗性、3 点传奇行动、路线终极吐息与每长休 1 次神话阶段。"}]}}]'), window, /* @__PURE__ */ new Map([["true_dragon_incarnation", true_dragon_incarnation_exports]]));

};
})(globalThis);
