/* 《剑湾手札》P7-E.1 费伦武库 UI 模块（独立挂载，不重写底层双持/战斗逻辑）
 * - 统一调用 BG3ArmoryPricing 实时估价；禁止信任 AI/外部传入的 cost 覆盖标准价
 * - 图鉴列表去掉重复“自动生效”标签，直接展示一行核心价值摘要与最终点数
 * - 原位对比只显示真实变化（六维属性、调整值、AC、命中/伤害、豁免、抗性、法术DC、移动、先攻、主动技能、预算）；绝不输出 18→18
 * - 精致单色黄铜 SVG 锁图标替换廉价 Emoji；预留美术补完 V4 FA01~FA09 替换槽位
 * - 零模型可完整使用；支持离线自然语言创建/改写/预算推荐替代方案/手动逐项增删看省点
 */
(function (root) {
  'use strict';

  const PAGE_SIZE = 36;
  // Only established weapon families share a catalogue card. Each leaf keeps its exact item ID.
  const BASE_WEAPON_FAMILIES = Object.freeze({wp_longsword:'长剑',wp_greatsword:'巨剑',wp_greataxe:'巨斧',wp_rapier:'细剑',wp_longbow:'长弓',wp_scimitar:'弯刀',wp_maul:'巨锤',wp_halberd:'长戟',wp_warhammer:'战锤',wp_shortbow:'短弓',wp_heavy_crossbow:'重弩',wp_monk_quarterstaff:'长棍',wp_whip_barbed:'鞭',wp_quarterstaff:'长棍'});
  function weaponFamilyFor(item, lookup = id => root.BG3Armory?.getItem?.(id)) {
    if (!item || !['melee','ranged','focus_staff'].includes(item.armoryCategory) || item.unique || ['custom','legacy'].includes(item.source)) return null;
    const canonical = lookup(item.id);
    if (canonical?.openingExcluded || canonical?.openingUnique || canonical?.storyUnique || canonical?.noStandardRec || canonical?.rule?.pair || item.storyUnique || item.openingUnique || item.noStandardRec || item.rule?.pair || item.armoryRule?.pair) return null;
    const base = Object.hasOwn(BASE_WEAPON_FAMILIES,item.id) ? BASE_WEAPON_FAMILIES[item.id] : '';
    const family = canonical?.definition?.family || base || '';
    if (typeof family !== 'string' || !family.trim()) return null;
    const label = item.armoryCategory === 'focus_staff' && family === '长棍' ? '法杖（长棍制式）' : family;
    return {key:item.armoryCategory+':'+family,label,family};
  }
  function groupCatalogueRows(rows, lookup) {
    const groups = [], byFamily = new Map();
    for (const item of rows) {
      const family = weaponFamilyFor(item,lookup);
      if (!family) { groups.push({family:null,items:[item]}); continue; }
      if (!byFamily.has(family.key)) { const entry={family,items:[]}; byFamily.set(family.key,entry); groups.push(entry); }
      byFamily.get(family.key).items.push(item);
    }
    return groups;
  }

  const ICON_PATHS = Object.freeze({
    头部: 'M4 14V9a8 8 0 0 1 16 0v5l-5 2v5H9v-5zM12 2v12',
    披风: 'M8 4l4 3 4-3 5 17-9-3-9 3z',
    护甲: 'M8 3l4 3 4-3 4 4-3 5v9H7v-9L4 7z',
    手套: 'M6 12V6l3-1v5V4h3v6V5h3v6l2-2 2 2-3 9H9z',
    靴子: 'M6 3h8v11l5 3 2 5H4v-7z',
    项链: 'M4 3q0 11 8 15t8-15M12 14l3 4-3 4-3-4z',
    戒指1: 'M12 7a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 7l3-4 3 4',
    戒指2: 'M12 7a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 7l3-4 3 4',
    近战主手: 'M4 20l4-4m-2-3 5 5M9 15L20 4l-1 7-8 8',
    近战副手: 'M12 3l8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6z',
    远程主手: 'M5 3q19 9 0 18L5 3m0 9h15',
    远程副手: 'M5 3q19 9 0 18L5 3m0 9h15',
    腰带: 'M2 9h20v6H2zM9 8h6v8H9z',
    特殊饰品1: 'M12 2l8 5v10l-8 5-8-5V7z',
    特殊饰品2: 'M12 2l8 5v10l-8 5-8-5V7z',
    bag: 'M5 8h14l2 12H3zM9 8V5q3-5 6 0v3',
  });

  // Reserved V4 art slots (FA01..FA09)
  const V4_ART_SLOTS = Object.freeze({
    all: 'FA01',
    melee: 'FA02',
    ranged: 'FA03',
    armor_shield: 'FA04',
    focus_staff: 'FA05',
    worn_gear: 'FA06',
    jewelry: 'FA07',
    special: 'FA08',
    consumable_tool: 'FA09',
  });

  const LOCK_SVG_CLOSED = 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5zM12 15v2';
  const LOCK_SVG_OPEN = 'M7 11V7a5 5 0 0 1 9.9-1M5 11h14v10H5zM12 15v2';

  const uiStateMap = new Map();
  const undoMap = new Map();

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = String(text);
    return node;
  }

  function svgIcon(slot, customPath) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('p7e-slot-icon');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', customPath || ICON_PATHS[slot] || ICON_PATHS.bag);
    svg.append(path);
    return svg;
  }

  function rarityColor(r) {
    return root.BG3Armory?.RARITY_COLORS?.[r] || '#b7a994';
  }
  function rarityLabel(r) {
    return root.BG3Armory?.RARITY_LABELS?.[r] || r || '普通';
  }
  function signed(n) {
    return n > 0 ? '+' + n : String(n);
  }
  function abMod(score) {
    return Math.floor(((Number(score) || 10) - 10) / 2);
  }

  const REGION_FILTER_OPTIONS = Object.freeze([
    ['all', '全部地区'],
    ['sword_coast', '剑湾与深水城'],
    ['幽暗地域', '幽暗地域'],
    ['万兽旅伴', '万兽旅伴'],
    ['楚尔特', '楚尔特'],
    ['北地', '北地'],
    ['震旦', '震旦'],
    ['海国与胧忆岛', '海国与胧忆岛'],
  ]);

  function detectDraftOriginRegion(draft) {
    if (!draft || typeof draft !== 'object') return 'sword_coast';
    const regionOf=(id,text)=>{id=String(id||'').replace(/^(?:atlas:|east:)/,'');const t=String(text||'');
      if (/^ct\./.test(id)||/震旦|巍京|上阳|南皋|上吴|抚州|伏鸿|天朝/.test(t)) return '震旦';
      if (/^(?:hg|ob)\./.test(id)||/海国|胧忆岛|春望|黑流|鸣京|八咫门|夫桅|樱原|赤雷|畿海/.test(t)) return '海国与胧忆岛';
      if (/^(?:MEN|GR|BL|DL|MG|MD|SH|GG)(?:-|$)/.test(id)||/幽暗地域|魔索布莱|布灵登|暗湖|曼托德里斯|蕈人|格莱克斯图格/.test(t)) return '幽暗地域';
      if (/^(?:PN\d|chult-)/.test(id)||/楚尔特|尼港|尼安扎鲁|奥姆加/.test(t)) return '楚尔特';
      if (/^(?:SM|MH|p10\.|icewind-dale-)/.test(id)||/北地|银月城|秘银厅|冰风谷|雅塔|布林·山德|伊文路德/.test(t)) return '北地';
      if (/万兽|旅伴|驯兽|三猪镇/.test(t)) return '万兽旅伴';
      if (/^(?:sword-coast-|waterdeep-|baldurs-gate-|neverwinter-)/.test(id)||/剑湾|深水城|博德之门|无冬城|凡达林/.test(t)) return 'sword_coast';
      return null;
    };
    const o=draft.p7Origin||{};
    for(const loc of [o.birth,o.raised,o.residence,o.departure]){const r=regionOf(loc?.id,[loc?.name,loc?.region].filter(Boolean).join(' '));if(r)return r;}
    return regionOf('',draft.backgroundType)||regionOf(draft.faerunStartLocationId,[draft.faerunCustomRegion,draft.faerunCustomLocation].filter(Boolean).join(' '))||'sword_coast';
  }

  function itemMatchesRegionFilter(x, region) {
    if (!region || region === 'all') return true;
    const sr = String(x?.sourceRegion || '');
    const rg = String(x?.regionGroup || '');
    if (region === '幽暗地域') return sr === '幽暗地域' || rg === 'p7_underdark' || /幽暗地域|魔索布莱|布灵登|暗湖|冈特格瑞姆/.test(sr);
    if (region === '万兽旅伴') return sr === '万兽旅伴' || rg === 'p8_beasts';
    if (region === '楚尔特') return sr === '楚尔特' || rg === 'p9_chult' || /楚尔特/.test(sr);
    if (region === '北地') return sr === '北地' || rg === 'p10_north' || /北地|冰风谷|银月|秘银厅|世界之脊|无冬/.test(sr);
    if (region === '震旦') return sr === '震旦' || rg === 'east_cathay';
    if (region === '海国与胧忆岛') return sr === '海国与胧忆岛' || rg === 'east_haiguo_obojima';
    if (region === 'sword_coast') return !rg && !/^(?:幽暗地域|万兽旅伴|楚尔特|北地|震旦|海国与胧忆岛)$/.test(sr);
    return true;
  }

  function getUiState(owner) {
    if (!uiStateMap.has(owner)) {
      uiStateMap.set(owner, {
        slot: '',
        showAll: false,
        q: '',
        category: 'all',
        rarity: 'all',
        region: 'all',
        source: 'all',
        sort: 'default', // 'default' | 'cost_asc' | 'cost_desc' | 'rarity_desc'
        affordable: false,
        detailId: '',
        page: 1,
        mtab: 'slots',
        drawer: '', // '' | 'nl' | 'create' | 'sets' | 'bag'
        nlText: '',
        nlResult: null,
        sheetOpen: false,
        sheetSlot: '',
        scrollTop: 0,
        editor: {
          name: '',
          slot: '武器',
          family: '巨剑',
          dice: '2d6',
          damageType: '挥砍',
          enhancement: 0,
          extraDice: '',
          extraType: '火焰',
          extraFreq: 'hit',
          extraTarget: 'any',
          abilityKey: '',
          abilityFloor: 0,
          narrative: '',
          manualPrice: '',
        },
      });
    }
    return uiStateMap.get(owner);
  }

  // ── Shared Budget Control ──
  function mountBudgetControl(container, { draft, catalog, level = 1, update, budgetInfo, compact = false }) {
    const A = root.BG3Armory;
    const modes = catalog?.equipment?.budgetModes || [];
    const curMode = modes.find(m => m.id === draft.budgetMode) || modes.find(m => m.id === 'standard');
    const box = el('div', 'p7e-budget-widget');
    box.dataset.p7eBudget = compact ? 'compact' : 'full';

    const select = el('select', 'p7e-budget-select');
    select.setAttribute('aria-label', '选择开局预算模式');
    for (const m of modes) {
      const opt = el('option');
      opt.value = m.id;
      opt.textContent = m.isRecommended && A
        ? `随等级推荐（${A.recommendedBudgetPoints(level)}点）`
        : m.label;
      select.append(opt);
    }
    select.value = draft.budgetMode;

    const pill = el('span', 'p7e-budget-pill');
    const refreshPill = info => {
      if (!info) return;
      const isFree = draft.budgetMode === 'free' || !Number.isFinite(info.remaining);
      pill.classList.toggle('is-over', !isFree && info.remaining < 0);
      if (isFree) pill.textContent = '自由不限';
      else if (info.remaining < 0) pill.textContent = `超支 ${-info.remaining} 点`;
      else pill.textContent = `剩 ${info.remaining} / ${info.spent + info.remaining} 点`;
    };
    refreshPill(budgetInfo);

    const err = el('span', 'p7e-budget-err');
    err.setAttribute('role', 'alert');
    err.hidden = true;

    let customInput = null;
    if (curMode?.isCustom) {
      const min = curMode.minPoints ?? 10;
      const max = curMode.maxPoints ?? 999;
      customInput = el('input', 'p7e-budget-input');
      customInput.id = compact ? 'p7e-budget-custom-top' : 'field-customBudgetPoints';
      customInput.type = 'number';
      customInput.inputMode = 'numeric';
      customInput.min = String(min);
      customInput.max = String(max);
      customInput.step = '1';
      customInput.placeholder = `${min}-${max}`;
      customInput.setAttribute('aria-label', `自定义开局预算点数（${min}～${max}）`);
      customInput.value = String(draft.customBudgetPoints ?? curMode.defaultPoints ?? 80);

      customInput.addEventListener('input', () => {
        err.hidden = true;
        const raw = customInput.value.trim();
        if (raw === '') return;
        const num = Number(raw);
        if (Number.isFinite(num) && Number.isInteger(num) && num >= min && num <= max) {
          update({ customBudgetPoints: num, budgetModeTouched: true }, false);
        }
      });
      const commitCustom = () => {
        const raw = customInput.value.trim();
        const num = Number(raw);
        if (raw === '' || !Number.isFinite(num) || num < min || num > max) {
          const clamped = Math.min(max, Math.max(min, Number.isFinite(num) && raw !== '' ? Math.trunc(num) : (draft.customBudgetPoints ?? curMode.defaultPoints ?? 80)));
          err.textContent = raw === '' ? `已保留 ${clamped}（请输入 ${min}～${max} 整数）` : `范围 ${min}～${max}，已修正为 ${clamped}`;
          err.hidden = false;
          customInput.value = String(clamped);
          update({ customBudgetPoints: clamped, budgetModeTouched: true }, false);
        } else {
          err.hidden = true;
          const clean = Math.trunc(num);
          customInput.value = String(clean);
          update({ customBudgetPoints: clean, budgetModeTouched: true }, false);
        }
      };
      customInput.addEventListener('blur', commitCustom);
      customInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); commitCustom(); customInput.blur(); }
      });
    }

    select.addEventListener('change', () => {
      const nextId = select.value;
      const nextMode = modes.find(m => m.id === nextId);
      const patch = { budgetMode: nextId, budgetModeTouched: true };
      if (!draft.goldEdited && nextMode) {
        if (nextMode.isRecommended && A) patch.gold = A.recommendedStartingGold(level);
        else if (nextMode.startingGold != null) patch.gold = nextMode.startingGold;
      }
      update(patch, true);
    });

    box.append(select);
    if (customInput) box.append(customInput);
    box.append(pill, err);
    container.append(box);
    return { box, refreshPill };
  }


  // Native armoury templates own the base statistics; a model may describe powers, never equipment costs.
  function forgeBaseDefinition(t) {
    const out={};
    for(const k of ['family','dice','kind','twoHanded','versatile','finesse','light','heavy','thrown','reach','ranged','category','proficiency','restriction','armorType','armorBase','dexCap','stealth','minStrength','shieldAC'])
      if(Object.hasOwn(t,k))out[k]=t[k];
    if(t.dice){out.twoHanded=!!t.twoHanded;out.stat=t.ranged?'敏捷':t.finesse?'灵巧':'力量';}
    return out;
  }
  function forgeResolveBase(family,request=''){
    const A=root.BG3Armory,templates=A?.BASE_EQUIPMENT_TEMPLATES||{};
    if(Object.hasOwn(templates,family))return {matched:true,isExoticCustom:false,template:templates[family]};
    return A?.resolveEquipmentBase?.(family||request)||{needsBaseChoice:true,template:templates['特殊饰品']||{family:'特殊饰品',slot:'特殊饰品',armoryCategory:'special'}};
  }
  function forgeText(v,n=300) {return typeof v==='string'?Array.from(v.replace(/[\u0000-\u001f\u007f<>]/gu,' ').trim()).slice(0,n).join(''):'';}
  const forgeDamageTypes=['挥砍','穿刺','钝击','火焰','寒冷','闪电','雷鸣','强酸','毒素','光耀','黯蚀','死灵','心灵','力场'];
  const forgeAbilityNames=['力量','敏捷','体质','智力','感知','魅力'];
  const forgeSkillNames=['运动','体操','巧手','隐匿','潜行','奥秘','历史','调查','自然','宗教','驯兽','洞悉','医药','察觉','生存','欺瞒','威吓','表演','游说','说服'];
  function flatForgePrice(item){
 const grades={common:['普通',10],uncommon:['精良',30],rare:['稀有',60],very_rare:['珍奇',120],legendary:['传奇',220],artifact:['神器',350]};
 const k=Object.hasOwn(grades,item.rarity)?item.rarity:'common',[label,price]=grades[k];
 const def=item.definition||item.armoryDef||{},fx=def.effects||{},passive=[];
 if(def.enhancement)passive.push('强化 +'+def.enhancement);
 if(fx.extra?.length)passive.push('附伤 '+fx.extra.join('、'));
 if(fx.fixed)for(const [name,v] of Object.entries(fx.fixed))passive.push(name+'至少 '+v);
 const active=(def.actions||[]).map(a=>a.name+' · '+a.max+' 次 / '+a.recovery+' · '+(a.mode==='治疗'?'恢复自身 '+a.amount+' 生命':a.description||'主持裁定'));
 return {pricingVersion:'forge-quality-1',baseCost:price,totalCost:price,suggestedRarity:k,breakdown:[{cat:'base',label:label+' · 品质一口价',cost:price}],summaryText:label+' · '+price+' 点',specialFlags:[],suggestedQuestions:[],pending:[],unrecognizedClauses:[],requiresHouseRule:false,hasUnrecognizedAbility:false,isProvisionalEstimate:false,effectClassification:{passive,active,narrative:[]}};
}
function forgeQuality(value,change){
 const sel=el('select');sel.setAttribute('aria-label','装备品质与固定价格');
 for(const k of ['common','uncommon','rare','very_rare','legendary','artifact'])sel.append(new Option(flatForgePrice({rarity:k}).summaryText,k));
 sel.value=flatForgePrice({rarity:value}).suggestedRarity;sel.onchange=()=>change(sel.value);return sel;
}
function forgePowers(ed,paint){
 const area=el('section','p7e-diff-box');ed.powers??=[];
 function draw(){
  area.replaceChildren();const top=el('div','p7e-row'),add=el('button','p7e-btn p7e-btn-sm','＋ 添加主动技能');
  add.type='button';add.disabled=ed.powers.length>=5;top.append(el('strong','','主动技能'),add);area.append(top);
  add.onclick=()=>{ed.powers.push({id:'forge-'+Date.now(),name:'主动技能 '+(ed.powers.length+1),max:1,recovery:'长休',mode:'裁定',description:''});draw();paint()};
  ed.powers.forEach((a,i)=>{
   const grid=el('div','p7e-grid-2');
   function field(label,key,options,limit){
    const c=el(options?'select':key==='description'?'textarea':'input'),f=el('label','p7e-field');
    if(options)for(const x of options)c.append(new Option(x,x));
    if(limit){c.type='number';c.min=1;c.max=limit}else if(!options)c.maxLength=key==='name'?60:600;
    c.value=a[key]??(limit?1:'');c.oninput=()=>{a[key]=limit?Math.max(1,Math.min(limit,Math.trunc(+c.value)||1)):c.value;paint()};
    if(limit)c.onchange=()=>c.value=a[key];
    if(key==='mode')c.onchange=()=>{a.mode=c.value;if(a.mode==='治疗')a.amount??=1;draw();paint()};
    f.append(el('span','',label),c);grid.append(f);
   }
   field('技能名称','name');field('结算方式','mode',['裁定','治疗','施法']);field('可用次数','max',null,20);field('恢复方式','recovery',['短休','长休','回合','无']);
   if(a.mode==='治疗')field('自身治疗量','amount',null,100);
   field('技能效果与范围','description');
   const remove=el('button','p7e-btn p7e-btn-sm','移除此技能');remove.type='button';remove.onclick=()=>{ed.powers.splice(i,1);draw();paint()};
   area.append(grid,el('small','','使用时登记次数。治疗自动恢复自身生命，其他效果按描述交给主持处理。'),remove);
  });
 }
 draw();return area;
}
function forgeDecodeBlueprint(v,request='',prior=null){
    if(!v||typeof v!=='object'||Array.isArray(v))throw Error('模型未给出装备草稿，请重试。');
    if(v.gear&&typeof v.gear==='object')v=v.gear;
    const name=forgeText(v.name,48); if(!name)throw Error('装备草稿缺少名称，请重试。');
    const baseInfo=forgeResolveBase(forgeText(v.family,48)||prior?.definition?.family||'',request);
    const t=baseInfo.template, definition=forgeBaseDefinition(t), effects={},manual=[];
    const raw=v.effects;
    if(raw!=null&&(typeof raw!=='object'||Array.isArray(raw)))throw Error('装备能力格式无效，请重试。');
    const fx=raw||{};
    const number=(x,lo,hi,label)=>{
      if(x===undefined||x===null||x==='')return null;
      if(!Number.isInteger(x)||x<lo||x>hi)throw Error(label+'超出可识别范围，请修改描述。');
      return x;
    };
    const enh=number(v.enhancement,0,3,'强化等级');
    if(enh){if(t.dice)definition.enhancement=enh;else effects.ac=enh;}
    for(const [k,limit] of Object.entries({ac:5,hit:5,damage:15,initiative:10,movement:18,maxHp:30,save:10,spell:5,spellDC:5})){
      const n=number(fx[k],0,limit,k);if(n)effects[k]=Math.max(effects[k]||0,n);
    }
    for(const k of ['fixed','ability','saves','skills']){
      if(fx[k]==null)continue;
      if(typeof fx[k]!=='object'||Array.isArray(fx[k]))throw Error('属性或熟练项能力格式无效。');
      const keys=k==='skills'?forgeSkillNames:forgeAbilityNames;
      const entries=Object.entries(fx[k]);const out={};
      for(const [a,vv] of entries){if(!keys.includes(a))throw Error('无法识别能力项「'+forgeText(a,24)+'」。');const n=number(vv,k==='fixed'?1:0,k==='fixed'?30:10,a);if(n)out[a]=n;}
      if(Object.keys(out).length)effects[k]=out;
    }
    const listText=(x,label)=>{
      if(x==null)return [];
      const rows=typeof x==='string'?[x]:x;
      if(!Array.isArray(rows)||rows.length>12||rows.some(s=>typeof s!=='string'))throw Error(label+'格式无效或数量超限。');
      return rows.map(s=>forgeText(s,300)).filter(Boolean);
    };
    for(const k of ['resistances','immunities']){
      const rows=listText(fx[k],k);
      if(rows.some(s=>!forgeDamageTypes.includes(s)))throw Error('无法识别伤害类型，请调整草稿。');
      if(rows.length)effects[k]=[...new Set(rows)];
    }
    for(const k of ['advantage','disadvantage']){
      for(const s of listText(fx[k],k))manual.push('特殊能力：'+s+(k==='advantage'?'检定具有优势':'检定具有劣势')+'（待裁定）');
    }
    manual.push(...listText(v.manual,'剧情能力'),...listText(fx.manual,'剧情能力'));
    const allExtra=[];
    const parseExtra=(dice,type,freq='hit',target='any')=>{
      if(!/^(?:[1-9]\d?d(?:4|6|8|10|12|20)|[1-9]\d?)$/i.test(dice)||!forgeDamageTypes.includes(type))throw Error('额外伤害骰或伤害类型无效。');
      if(freq!=='hit'||target!=='any'){
        const freqLabel={turn:'每回合一次',crit:'仅暴击',hit:'命中时'}[freq]||forgeText(freq,60);
        manual.push((freqLabel||'按条件')+' '+(target==='any'?'':forgeText(target,80)+' 时')+'额外 '+dice+' '+type+' 伤害（剧情与条件判定，不自动叠加）');
      }else allExtra.push(dice.toLowerCase()+' '+type);
    };
    if(v.extraDice||v.extraType)parseExtra(forgeText(v.extraDice,18),forgeText(v.extraType,12),v.extraFreq||'hit',v.extraTarget||'any');
    for(const rows of [v.extras,fx.extras,fx.extra]){
     if(rows==null)continue;
     if(!Array.isArray(rows)||rows.length>12)throw Error('额外伤害列表格式无效。');
     for(const r of rows){
      if(typeof r==='string'){
        const m=/^([1-9]\d?d(?:4|6|8|10|12|20)|[1-9]\d?)\s+(.+)$/i.exec(r.trim());
        if(!m)throw Error('无法识别额外伤害，请按伤害骰和类型描述。');parseExtra(m[1],m[2]);
      }else if(r&&typeof r==='object'&&!Array.isArray(r))parseExtra(forgeText(r.dice,18),forgeText(r.type,12),r.frequency||'hit',r.target||'any');
      else throw Error('额外伤害格式无效。');
     }
    }
    if(allExtra.length)effects.extra=[...new Set(allExtra)];
    // Unknown fields are preserved as explicit judge-required clauses, not silently promoted to native stats.
    for(const [k,val] of Object.entries(fx))if(!['ac','hit','damage','initiative','movement','maxHp','save','spell','spellDC','fixed','ability','saves','skills','resistances','immunities','advantage','disadvantage','extra','extras','actions','manual'].includes(k)&&!['__proto__','constructor','prototype'].includes(k)){
      manual.push('特殊设定：'+forgeText(k,36)+' '+forgeText(typeof val==='string'?val:JSON.stringify(val),180));
    }
    // All actions originate as clauses unless the host's known treatment mode can enact it.
    if(v.actions==null&&Array.isArray(fx.actions))v={...v,actions:fx.actions};if(v.actions!=null){
      if(!Array.isArray(v.actions)||v.actions.length>5)throw Error('主动能力列表格式无效。');
      const native=[];
      v.actions.forEach((a,i)=>{
        const nm=forgeText(a?.name,42),desc=forgeText(a?.description,220),max=number(a?.max,1,20,'充能次数')||1;
        if(!nm)throw Error('主动能力缺少名称。');
        const rec=['短休','长休','回合','无'].includes(a.recovery)?a.recovery:'长休';
        if(a.mode==='治疗'&&Number.isInteger(a.amount)&&a.amount>=1&&a.amount<=100)native.push({id:'forge-action-'+(i+1),name:nm,description:desc,max,recovery:rec,mode:'治疗',amount:a.amount});
        else native.push({id:'forge-action-'+(i+1),name:nm,description:desc||'按描述裁定',max,recovery:rec,mode:a.mode==='施法'?'施法':'裁定'});
      });
      if(native.length)definition.actions=native;
    }
    if(manual.length>20)throw Error('本次草稿包含太多特殊能力，请分次设计。');
    if(manual.length)effects.manual=[...new Set(manual)];
    // Non-magical cosmetic flavour belongs to summary, not a mechanic that costs points.
    if(Object.keys(effects).length)definition.effects=effects;
    return {id:'bp_ai_'+Date.now()+'_'+Math.random().toString(36).slice(2,7),name,slot:t.slot||'特殊饰品',armoryCategory:t.armoryCategory||'special',
      baseInfo,definition,rule:{},specialAbilities:[],summary:forgeText(v.summary,300)};
  }

  // Build synthetic item object from manual editor state for live BG3ArmoryPricing quoting (inherits real base templates!)
  function buildEditorDraftItem(ed) {
    const rootTemplates=root.BG3Armory?.BASE_EQUIPMENT_TEMPLATES||{};
    let t=rootTemplates[ed.family];
    if(!t||t.slot!==ed.slot){
      t=Object.values(rootTemplates).find(x=>x.slot===ed.slot)||rootTemplates['特殊饰品'];
    }
    const source=ed.sourceBlueprint||{}, prior=source.definition||{}, oldFx=prior.effects||{};
    const def=forgeBaseDefinition(t||{family:'特殊饰品'});
    const fx=JSON.parse(JSON.stringify(oldFx));
    const originalExtras=Array.isArray(oldFx.extra)?oldFx.extra:[], firstOld=source.rule?.extra||originalExtras[0]||'';
    const nextExtras=originalExtras.filter(x=>x!==firstOld),manualClauses=[];
    if(ed.extraDice)nextExtras.unshift(ed.extraDice+' '+ed.extraType);
    if(ed.extraDice&&ed.extraFreq!=='hit'){
      const ex=nextExtras.shift();
      manualClauses.push((ed.extraFreq==='turn'?'每回合一次':'仅暴击')+'额外 '+ex+' 伤害（剧情判定）');
    }
    if(nextExtras.length)fx.extra=[...new Set(nextExtras)];else delete fx.extra;
    const fixed=JSON.parse(JSON.stringify(oldFx.fixed||{}));
    const firstOldKey=Object.keys(fixed)[0];
    if(firstOldKey)delete fixed[firstOldKey];
    if(ed.abilityKey&&ed.abilityFloor>=11)fixed[ed.abilityKey]=ed.abilityFloor;
    if(Object.keys(fixed).length)fx.fixed=fixed;else delete fx.fixed;
    if(ed.narrative.trim()){const oldManual=Array.isArray(oldFx.manual)?oldFx.manual:[];manualClauses.push(...(oldManual.join('；')===ed.narrative.trim()?oldManual:[ed.narrative.trim()]));}
    if(manualClauses.length)fx.manual=[...new Set(manualClauses)];else delete fx.manual;
    if(ed.enhancement>0){if(def.dice)def.enhancement=ed.enhancement;else fx.ac=Math.max(Number(fx.ac)||0,ed.enhancement);}
    if(ed.powers?.length)def.actions=ed.powers.map((x,i)=>({...x,name:x.name.trim()||'主动技能 '+(i+1)}));else if(!ed.powers&&prior.actions?.length)def.actions=JSON.parse(JSON.stringify(prior.actions));
    if(Object.keys(fx).length)def.effects=fx;
    return {rarity:ed.quality||'common',id:'draft_'+(ed.name||'item'),name:ed.name.trim()||'未命名自制装备',slot:t.slot,armoryCategory:t.armoryCategory,
      definition:def,rule:{...Object.fromEntries(Object.entries(source.rule||{}).filter(([k])=>!['extra','extraFreq','extraTarget','magic','bonus','dice','kind','stat','versatile','twoHanded'].includes(k)))},
      specialAbilities:JSON.parse(JSON.stringify(source.specialAbilities||[])),summary:source.summary||ed.narrative.trim()};
  }

  // Build real changed-only diff lines (NO 18→18, NO +0!)
  function collectDiffLines(before, after, item, targetSlot) {
    const lines = [];
    const add = (label, txt, tone = '') => lines.push({ label, txt, tone });

    // 1. Abilities (with modifier & "already higher than floor" notice!)
    const fixed = item?.armoryDef?.effects?.fixed || item?.definition?.effects?.fixed || {};
    for (const [k, floorVal] of Object.entries(fixed)) {
      const cur = before.attributes?.[k];
      if (Number.isFinite(cur) && cur >= floorVal) {
        add(k, `当前 ${k} ${cur} 已高于 ${floorVal}，不会继续提高`, 'warn');
      }
    }
    for (const k of ['力量', '敏捷', '体质', '智力', '感知', '魅力']) {
      const a = before.attributes?.[k];
      const b = after.attributes?.[k];
      if (Number.isFinite(a) && Number.isFinite(b) && a !== b) {
        const d = b - a;
        const dm = abMod(b) - abMod(a);
        add(k, `${a} → ${b}（${signed(d)}，调整值 ${signed(abMod(a))}→${signed(abMod(b))}${dm ? ` ${signed(dm)}` : ''}）`, d > 0 ? 'pos' : 'neg');
      }
    }

    // 2. AC (only if changed!)
    if (before.ac != null && after.ac != null && before.ac !== after.ac) {
      const d = after.ac - before.ac;
      add('护甲等级', `${before.ac} → ${after.ac}（${signed(d)}）`, d > 0 ? 'pos' : 'neg');
    }

    // 3. Attacks (hit + damage, only if changed!)
    for (const sl of ['近战主手', '近战副手', '远程主手', '远程副手']) {
      const o = (before.attacks || []).find(a => a.slot === sl);
      const n = (after.attacks || []).find(a => a.slot === sl);
      if (!o && !n) continue;
      if (o?.hit !== n?.hit) {
        const d = (o?.hit != null && n?.hit != null) ? n.hit - o.hit : null;
        add(`${sl}命中`, `${o?.hit != null ? signed(o.hit) : '—'} → ${n?.hit != null ? signed(n.hit) : '—'}${d ? `（${signed(d)}）` : ''}`, d > 0 ? 'pos' : d < 0 ? 'neg' : '');
      }
      if (o?.damage !== n?.damage && n?.damage) {
        add(`${sl}伤害`, n.damage, o?.damage ? 'pos' : '');
      }
    }

    // 4. Extra stats (spell, spellDC, saves, maxHp, initiative, movement, resistances, active)
    const exA = before.extraStats || {};
    const exB = after.extraStats || {};
    for (const [key, label, unit] of [
      ['spell', '法术攻击', ''],
      ['spellDC', '法术豁免DC', ''],
      ['save', '全部豁免', ''],
      ['initiative', '先攻', ''],
      ['movement', '移动速度', '米'],
      ['maxHp', '生命上限', ''],
    ]) {
      const v0 = Number(exA[key]) || 0;
      const v1 = Number(exB[key]) || 0;
      if (v0 !== v1) {
        const d = v1 - v0;
        add(label, `${signed(d)}${unit}`, d > 0 ? 'pos' : 'neg');
      }
    }
    const resA = new Set(exA.resistances || []);
    const resB = new Set(exB.resistances || []);
    const gainedRes = [...resB].filter(r => !resA.has(r));
    const lostRes = [...resA].filter(r => !resB.has(r));
    if (gainedRes.length) add('新增抗性', gainedRes.join('、'), 'pos');
    if (lostRes.length) add('失去抗性', lostRes.join('、'), 'neg');

    const actA = new Set(exA.active || []);
    const actB = new Set(exB.active || []);
    const gainedAct = [...actB].filter(r => !actA.has(r));
    const lostAct = [...actA].filter(r => !actB.has(r));
    if (gainedAct.length) add('新增主动', gainedAct.join('、'), 'pos');
    if (lostAct.length) add('失去主动', lostAct.join('、'), 'neg');

    // 5. Attunement slot change
    const attA = (before.actor?.装备同调 || []).length;
    const attB = (after.actor?.装备同调 || []).length;
    if (attA !== attB) add('同调槽位', `${attA}/3 → ${attB}/3`, attB > 3 ? 'neg' : '');

    // 6. Budget change (clear distinction: current remaining / expected delta / refund / overage!)
    if (Number.isFinite(before.remaining) && Number.isFinite(after.remaining) && before.remaining !== after.remaining) {
      const d = after.remaining - before.remaining;
      const changeLbl = d < 0 ? `预计花费 ${-d} 点` : `预计返还 ${d} 点`;
      add('预算变化', `${changeLbl} · 换装后剩余 ${after.remaining >= 0 ? after.remaining + ' 点' : `超支 ${-after.remaining} 点`}`, after.remaining < 0 ? 'neg' : d > 0 ? 'pos' : '');
    }

    return lines;
  }

  // ── Main Armory Page ──
  function renderArmoryPage(target, ctx) {
    const {
      draft, catalog, edit, companion = false, gearOwner = '主角',
      level = 1, className = '', isCustomClass = false,
      getModel, selectGear, saveSet, applySet, craftBlueprint, askAiForge, checkTraining,
      dualReasonForItem, assetBase = '', updateBudget, budgetInfo,
      actorList = [], onSwitchActor,
    } = ctx;

    const candidateEquipSlots = bp => {
      const cat = bp?.armoryCategory || '';
      const sl = bp?.slot || '';
      if (cat === 'ranged' || sl.startsWith('远程')) return ['远程主手', '远程副手'];
      if (sl === '盾牌' || bp?.definition?.shieldAC) return ['近战副手'];
      if (cat === 'melee' || cat === 'focus_staff' || sl === '武器' || sl.startsWith('近战')) return ['近战主手', '近战副手'];
      if (sl === '护甲' || bp?.definition?.armorBase) return ['护甲'];
      if (sl === '戒指' || sl.startsWith('戒指')) return ['戒指1', '戒指2'];
      if (sl === '特殊饰品' || sl === '饰品' || sl.startsWith('特殊饰品')) return ['特殊饰品1', '特殊饰品2'];
      if (['头部', '披风', '手套', '靴子', '腰带', '项链'].includes(sl)) return [sl];
      return ['特殊饰品1', '特殊饰品2'];
    };

    const doCraftBlueprint = (bp, equipNow, preferredSlot = '') => {
      if (typeof craftBlueprint !== 'function') {
        showStatus('当前预览环境未接通开局写入，图纸已保存。', 'warn');
        return;
      }
      if(!wrap.isConnected||st.crafting)return;
      st.crafting=true;
      try {
        pushUndo();
        const q=flatForgePrice(bp);const res = craftBlueprint({...bp,cost:q.totalCost,rarity:q.suggestedRarity}, equipNow, preferredSlot);
        st.detailId = res.id;
        st.drawer = '';
        showStatus(`已制作「${res.name}」（消耗 ${res.cost} 点）并${res.slot === 'bag' ? '放入行囊' : `装备至「${res.slot}」`}。`, 'ok');
      } catch (e) {
        (undoMap.get(gearOwner)||[]).pop();
        showStatus(String(e.message || e), 'err');
      }finally{st.crafting=false;}
    };

    const loadItemIntoEditor = (srcItem, isBlueprint) => {
      const ed = st.editor;
      const def = srcItem.definition || srcItem.armoryDef || {};
      const rule = srcItem.rule || srcItem.armoryRule || {};
      ed.sourceBlueprint = JSON.parse(JSON.stringify(srcItem));ed.quality=srcItem.rarity||'common';ed.powers=structuredClone(def.actions||[]);
      const fx = def.effects || {};
      ed.name = isBlueprint ? srcItem.name : `${srcItem.name}（改）`;
      ed.slot = root.BG3Armory?.BASE_EQUIPMENT_TEMPLATES?.[def.family]?.slot || srcItem.slot || '武器';
      ed.family = def.family || (ed.slot === '武器' ? '长剑' : ed.slot === '护甲' ? '胸甲' : '特殊饰品');
      ed.dice = def.dice || '1d8';
      ed.damageType = def.kind || '挥砍';
      ed.enhancement = Number(def.enhancement || rule.bonus || 0);
      const exStr = rule.extra || (Array.isArray(fx.extra) ? fx.extra[0] : '') || '';
      const exM = /^(\d+d\d+)\s*(.+)$/i.exec(String(exStr).trim());
      ed.extraDice = exM ? exM[1] : '';
      ed.extraType = exM ? exM[2] : '火焰';
      ed.extraFreq = rule.extraFreq || 'hit';
      ed.extraTarget = rule.extraTarget || 'any';
      const fixEntries = Object.entries(fx.fixed || {});
      ed.abilityKey = fixEntries.length ? fixEntries[0][0] : '';
      ed.abilityFloor = fixEntries.length ? Number(fixEntries[0][1]) : 0;
      ed.narrative = Array.isArray(fx.manual) ? fx.manual.join('；') : (fx.manual || rule.manual || '');
      ed.manualPrice = '';
      st.drawer = 'create';
      renderDrawer();
    };

    const A = root.BG3Armory;
    const P = root.BG3ArmoryPricing;
    const st = getUiState(gearOwner);
    const model = getModel(draft);
    const allSlots = Object.keys(model.slots || {}).filter(s => !['营地服装', '营地鞋', '内衣'].includes(s));
    const itemMap = new Map((model.items || []).map(x => [x.id, x]));
    const lockedSet = new Set(draft.armoryLocks || []);
    const favSet = new Set(draft.armoryFavorites || []);
    const recentArr = Array.isArray(draft.armoryRecent) ? draft.armoryRecent : [];
    const equippedSet = new Set(Object.values(model.slots || {}).filter(Boolean));
    const carriedSet = new Set(model.bag || []);
    const isFree = draft.budgetMode === 'free';

    const wrap = el('section', 'p7e-armory');
    wrap.dataset.mtab = st.mtab;
    target.replaceChildren(wrap);

    const statusBar = el('p', 'p7e-status');
    statusBar.setAttribute('role', 'status');
    statusBar.hidden = true;
    const showStatus = (msg, tone = '') => {
      if (!msg) { statusBar.hidden = true; return; }
      statusBar.hidden = false;
      statusBar.className = 'p7e-status' + (tone ? ' is-' + tone : '');
      statusBar.textContent = msg;
    };

    const pushUndo = () => {
      const stack = undoMap.get(gearOwner) || [];
      stack.push({ gearDraft: draft.gearDraft ? JSON.parse(JSON.stringify(draft.gearDraft)) : null, gearIds: [...(draft.gearIds || [])], customGear: JSON.parse(JSON.stringify(draft.customGear||[])), armoryLocks: [...(draft.armoryLocks || [])], armoryFavorites:[...(draft.armoryFavorites||[])], armoryRecent:[...(draft.armoryRecent||[])] });
      if (stack.length > 15) stack.shift();
      undoMap.set(gearOwner, stack);
    };

    const commitSelect = request => {
      try {
        const patch = selectGear(draft, request);
        pushUndo();
        if (request.remove) { st.detailId = ''; }
        else if (request.id) {
          patch.armoryRecent = [request.id, ...recentArr.filter(x => x !== request.id)].slice(0, 20);
          st.detailId = request.id;
        }
        st.sheetOpen = false;
        showStatus('已更新装备配置。', 'ok');
        edit(patch);
      } catch (e) {
        showStatus(String(e.message || e), 'err');
      }
    };

    const toggleLock = slot => edit({ armoryLocks: lockedSet.has(slot) ? [...lockedSet].filter(s => s !== slot) : [...lockedSet, slot] });
    const toggleFav = id => edit({ armoryFavorites: favSet.has(id) ? [...favSet].filter(x => x !== id) : [id, ...favSet] });

    // 1) Compact Atmosphere Banner (reserves V4 art slot FA01!)
    const hero = el('header', 'p7e-hero');
    hero.dataset.p7eArtSlot = V4_ART_SLOTS[st.category] || 'FA01';
    const bannerImg = el('img', 'p7e-hero-bg');
    bannerImg.alt = '';
    bannerImg.src = assetBase ? assetBase.replace(/\/$/, '') + '/assets/skill-banners/sword.webp' : 'assets/skill-banners/sword.webp';
    bannerImg.onerror = () => bannerImg.remove();
    const heroMain = el('div', 'p7e-hero-main');
    heroMain.append(
      el('span', 'p7e-hero-kicker', companion ? `同伴配装 · ${gearOwner}` : `费伦武库 · ${level} 级${className ? ' · ' + className : ''}`),
      el('h3', 'p7e-hero-title', `行囊与军备（${model.items.length} 件）`),
      el('p', 'p7e-hero-sub', `AC ${model.ac ?? '—'} · 已穿 ${Object.values(model.slots || {}).filter(Boolean).length} 槽 · 已锁 ${lockedSet.size} 槽`),
    );
    const heroActions = el('div', 'p7e-hero-actions');
    const btnRec = el('button', 'p7e-btn p7e-btn-primary', '采用推荐');
    btnRec.type = 'button';
    btnRec.onclick = () => runRecommend({ style: '自动', reservePoints: 0, lockedSlots: [...lockedSet] });
    const btnPick = el('button', 'p7e-btn', '自己挑');
    btnPick.type = 'button';
    btnPick.onclick = () => { st.drawer = ''; st.mtab = 'catalog'; st.showAll = true; renderLocal(); };
    const btnNl = el('button', 'p7e-btn', '描述想法');
    btnNl.type = 'button';
    btnNl.onclick = () => { st.drawer = st.drawer === 'nl' ? '' : 'nl'; renderLocal(); };
    heroActions.append(btnRec, btnPick, btnNl);
    hero.append(bannerImg, el('div', 'p7e-hero-scrim'), heroMain, heroActions);
    wrap.append(hero);

    // 2) Top Utility Bar
    const topbar = el('div', 'p7e-topbar');
    if (actorList.length > 1 && onSwitchActor) {
      const sw = el('select', 'p7e-budget-select');
      sw.setAttribute('aria-label', '切换配装角色');
      for (const a of actorList) { const o = el('option', '', a.label); o.value = a.id; sw.append(o); }
      sw.value = gearOwner;
      sw.onchange = () => onSwitchActor(sw.value);
      topbar.append(sw);
    }
    if (updateBudget) mountBudgetControl(topbar, { draft, catalog, level, update: updateBudget, budgetInfo, compact: true });

    const search = el('input', 'p7e-search');
    search.type = 'search';
    search.placeholder = '搜名称 / 地区 / 别名 / 效果';
    search.setAttribute('aria-label', '搜索武库装备');
    search.value = st.q;
    search.oninput = () => { st.q = search.value; st.page = 1; paintCatalog(); paintDetail(); };

    const undoStack = undoMap.get(gearOwner) || [];
    const undoBtn = el('button', 'p7e-btn p7e-btn-ghost', '撤回');
    undoBtn.type = 'button';
    undoBtn.disabled = !undoStack.length;
    undoBtn.onclick = () => { const prev = undoStack.pop(); if (prev){ st.detailId=''; st.drawer=''; edit(prev); } };

    const toolBag = el('button', 'p7e-btn', `行囊 (${model.bag.length})`);
    toolBag.type = 'button';
    toolBag.onclick = () => { st.drawer = st.drawer === 'bag' ? '' : 'bag'; renderLocal(); };
    const toolSets = el('button', 'p7e-btn', '套装');
    toolSets.type = 'button';
    toolSets.onclick = () => { st.drawer = st.drawer === 'sets' ? '' : 'sets'; renderLocal(); };
    const toolCreate = el('button', 'p7e-btn', '自制／图纸');
    toolCreate.type = 'button';
    toolCreate.onclick = () => { st.drawer = st.drawer === 'create' ? '' : 'create'; renderLocal(); };
    topbar.append(search, undoBtn, toolBag, toolSets, toolCreate);
    wrap.append(topbar, statusBar);

    function runRecommend({ style = '自动', reservePoints = 0, lockedSlots = [...lockedSet], extraLocksNote = '' } = {}) {
      if (!A) return;
      try {
        const res = A.recommendOutfit({
          draft, catalog, level, style, reservePoints, lockedSlots, className,
          getModel, trySelect: (d, req) => selectGear(d, req),
          checkItemFit: (item, slot, resolvedStyle, actor) => checkTraining ? checkTraining(item, slot, resolvedStyle, actor) : true,
        });
        st.nlResult = { kind: 'recommend', ...res, extraLocksNote, lockedSlots };
        st.drawer = 'nl';
        renderLocal();
      } catch (e) { showStatus(String(e.message || e), 'err'); }
    }

    // 3) Expandable Drawers
    const drawerHost = el('div');
    wrap.append(drawerHost);

    function renderDrawer() {
      drawerHost.replaceChildren();
      if (!st.drawer) return;
      const box = el('section', 'p7e-drawer');
      const head = el('div', 'p7e-drawer-head');
      const titleMap = { nl: '描述需求 · 品质定价', create: '自制装备与图纸库', sets: '套装保存与分享', bag: `随身行囊（${model.bag.length} 件）` };
      head.append(el('h4', '', titleMap[st.drawer] || ''));
      const closeBtn = el('button', 'p7e-btn p7e-btn-ghost', '收起');
      closeBtn.type = 'button';
      closeBtn.onclick = () => { st.drawer = ''; renderLocal(); };
      head.append(closeBtn);
      box.append(head);

      if (st.drawer === 'nl') {
        const ta = el('textarea', 'p7e-textarea');
        ta.placeholder = '示例：“给我一把强化+1，每次命中附加1d4火焰伤害的巨剑”\n或：“帮我制作一把不超过50点、带有火焰附魔的巨剑”\n或：“我是十二级剑盾圣武士，留四十点买药，披风别换”';
        ta.value = st.nlText;
        ta.oninput = () => { st.nlText = ta.value; };
        const row = el('div', 'p7e-row');
        const go = el('button', 'p7e-btn p7e-btn-primary', '生成装备草稿');
        go.type = 'button';
        go.onclick = () => {
          const activeDraft = st.nlResult?.kind === 'created' ? st.nlResult.mainItem : itemMap.get(st.detailId);
          const parsed = A.parseNaturalLanguage(st.nlText, { slots: model.slots, currentItem: activeDraft, isCustomClass });
          if (parsed.kind === 'empty') { showStatus(parsed.message, 'err'); return; }
          if (parsed.kind === 'compare') { st.nlResult = { kind: 'info', text: '请在右侧对比栏点选装备，系统直接显示真实属性变化，不会新建物品。' }; renderDrawer(); return; }
          if (parsed.kind === 'edit' && activeDraft) {
            const ed = A.applyFieldEdit(activeDraft, parsed);
            const q = P ? flatForgePrice(ed.updated) : null;
            if (st.nlResult?.kind === 'created') {
              ed.updated.cost = q?.totalCost ?? ed.updated.cost;
              ed.updated.rarity = q?.suggestedRarity || ed.updated.rarity;
              st.nlResult = { ...st.nlResult, mainItem: ed.updated, mainQuote: q };
              showStatus(ed.changes.length ? `已更新草稿：${ed.changes.join('；')}` : '已按最新描述重算估价。', 'ok');
              renderDrawer();
              return;
            }
            st.nlResult = { kind: 'edit', curItem: activeDraft, ...ed, quote: q };
            renderDrawer();
            return;
          }
          if (parsed.kind === 'copy') {
            if (!activeDraft) { showStatus('请先点选要再加一件的装备。', 'err'); return; }
            if (activeDraft.unique || parsed.cloneUnique) st.nlResult = { kind: 'info', text: `「${activeDraft.name}」属于唯一物品，不能直接复制正本；如需改版请使用「自制／图纸」。` };
            else { commitSelect({ slot: 'bag', id: activeDraft.id }); st.nlResult = { kind: 'info', text: `已添加另一件独立实例「${activeDraft.name}」。` }; }
            renderDrawer();
            return;
          }
          if (parsed.kind === 'blueprint' || parsed.kind === 'create' || /(?:多少点|估价|价格|飞行|蜘蛛|麻痹|束缚|隐形|攀爬|梦境|吸血|召唤|斗篷|披风|靴子|戒指|护符|腰带|细剑|战锤|匕首|链甲|双头剑|太刀|链刃|机关弩)/u.test(st.nlText)) {
            const baseInfo = A.resolveEquipmentBase ? A.resolveEquipmentBase(st.nlText) : { matched: true, template: { family: '特殊饰品', slot: '特殊饰品', armoryCategory: 'special' } };
            const tpl = baseInfo.template;
            const fam = baseInfo.isExoticCustom ? baseInfo.exoticName : tpl.family;
            const slot = tpl.slot || '特殊饰品';
            const enh = parsed.noEnchant ? 0 : (parsed.enhancement || 0);
            const isFakeFlame = /不会产生真实火焰|没有火焰伤害|看起来.*燃烧.*没有/u.test(st.nlText);
            const dice = isFakeFlame || parsed.noEnchant ? '' : (parsed.extraDice || '');
            const dmgType = parsed.damageType || tpl.kind || '挥砍';
            const mkDraft = (en, d, freq, targ, useTpl = tpl) => ({
              id: 'bp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
              name: (parsed.noEnchant ? `普通${fam}` : `${fam}${en ? `+${en}` : ''}${d ? `·${dmgType}` : ''}`) + (parsed.blueprintOnly ? '（图纸）' : ''),
              slot: useTpl.slot || slot,
              armoryCategory: useTpl.armoryCategory || 'special',
              baseInfo,
              specialAbilities: [],
              definition: {
                ...(useTpl.dice ? { family: useTpl.family, dice: useTpl.dice, kind: useTpl.kind, twoHanded: Boolean(useTpl.twoHanded), ...(useTpl.versatile ? { versatile: useTpl.versatile } : {}), ...(useTpl.finesse ? { finesse: true } : {}), ...(useTpl.light ? { light: true } : {}), ...(useTpl.heavy ? { heavy: true } : {}), ...(useTpl.thrown ? { thrown: true } : {}), ...(useTpl.reach ? { reach: true } : {}), ...(useTpl.ranged ? { ranged: true } : {}) } : {}),
                ...(useTpl.armorBase ? { family: useTpl.family, armorType: useTpl.armorType, armorBase: useTpl.armorBase, dexCap: useTpl.dexCap } : {}),
                ...(useTpl.shieldAC ? { family: useTpl.family, shieldAC: useTpl.shieldAC } : {}),
                ...(en > 0 ? { enhancement: en } : {}),
                effects: {
                  ...(d ? { extra: [`${d} ${dmgType}`] } : {}),
                  ...(parsed.abilityFloor ? { fixed: { [parsed.abilityFloor.key]: parsed.abilityFloor.score } } : {}),
                  ...(!parsed.noEnchant ? { manual: [parsed.raw] } : {}),
                },
              },
              rule: d ? { extra: `${d} ${dmgType}`, extraFreq: freq, extraTarget: targ } : {},
              summary: parsed.raw.slice(0, 100),
            });

            const mainItem = mkDraft(enh, dice, parsed.extraFreq || 'hit', parsed.extraTarget || 'any');
            mainItem.rarity=st.forgeGrade||'common';
            const actionText=st.nlText.match(/主动(?:技能|能力|效果)[：:，, ]*(.+)/u)?.[1];
            if(actionText)mainItem.definition.actions=[{id:'forge-use',name:actionText.match(/(?:名为|叫做|「)([^」,，。]{1,15})/u)?.[1]||'装备主动技能',description:actionText.slice(0,600),mode:'裁定',max:1,recovery:/短休/u.test(actionText)?'短休':'长休'}];
            const mainQuote = P ? flatForgePrice(mainItem) : { totalCost: 0, breakdown: [], suggestedRarity: 'common' };
            mainItem.cost = mainQuote.totalCost;
            mainItem.rarity = mainQuote.suggestedRarity;

            const alternatives = [];
                        st.nlResult = { kind: 'created', mainItem, mainQuote, maxBudget: parsed.maxBudget, alternatives, blueprintOnly: parsed.blueprintOnly };
            renderDrawer();
            return;
          }
          if (parsed.missingQuestion) { st.nlResult = { kind: 'info', text: parsed.missingQuestion }; renderDrawer(); return; }
          runRecommend({
            style: parsed.style || '自动',
            reservePoints: parsed.reservePoints || 0,
            lockedSlots: [...new Set([...lockedSet, ...(parsed.lockedSlots || [])])],
            extraLocksNote: (parsed.ambiguousLocks || []).join(' '),
          });
        };
        row.append(go);
        if (typeof askAiForge === 'function') {
          const aiBtn = el('button', 'p7e-btn', 'AI 辅助设计');
          aiBtn.type = 'button';
          aiBtn.onclick = async () => {
            if (!wrap.isConnected || aiBtn.disabled) return;
            if (!st.nlText.trim()) { showStatus('请先输入你想打造的装备设想。', 'err'); return; }
            aiBtn.disabled = true; aiBtn.textContent = 'AI 构思中…';
            try {
              const curDraft = st.nlResult?.kind === 'created' ? st.nlResult.mainItem : null;
              const submitted = st.nlText.trim(), resultBefore = st.nlResult;
              const aiItem = await askAiForge(submitted, curDraft);
              if (!wrap.isConnected || st.drawer !== 'nl' || st.nlText.trim() !== submitted || st.nlResult !== resultBefore) return;
              if (aiItem) {
                if (!P?.priceItem) throw Error('武库估价尚未就绪，请稍后重试。');
                aiItem.rarity=st.forgeGrade||'common';const q = flatForgePrice(aiItem);
                aiItem.cost = q.totalCost;
                aiItem.rarity = q.suggestedRarity;
                st.nlResult = { kind: 'created', mainItem: aiItem, mainQuote: q, maxBudget: null, alternatives: [], blueprintOnly: false, fromAi: true };
                showStatus(`AI 已生成装备草稿「${aiItem.name}」，已由品质定价器核定 ${q.totalCost} 点。`, 'ok');
                renderDrawer();
              }
            } catch (e) {
              showStatus(String(e?.message || e || 'AI 辅助设计暂不可用，可继续使用本地快速生成或手动编辑。'), 'warn');
            } finally {
              aiBtn.disabled = false; aiBtn.textContent = 'AI 辅助设计';
            }
          };
          row.append(aiBtn);
        }
        box.append(el('small','','自制装备只按品质扣点。强化、附伤、主动技能和描述不额外收费。'),forgeQuality(st.forgeGrade||'common',value=>{
 st.forgeGrade=value;const r=st.nlResult;if(r?.kind==='created'){r.mainItem.rarity=value;r.mainQuote=flatForgePrice(r.mainItem);r.mainItem.cost=r.mainQuote.totalCost;}renderDrawer();
 }),ta,row);

        if (st.nlResult) {
          const dBox = el('div', 'p7e-diff-box');
          const r = st.nlResult;
          if (r.kind === 'info') {
            dBox.append(el('p', '', r.text));
          } else if (r.kind === 'created') {
            r.mainQuote=flatForgePrice(r.mainItem);r.mainItem.cost=r.mainQuote.totalCost;const isProv=false;
            const remAfter = Number.isFinite(model.remaining) ? model.remaining - r.mainQuote.totalCost : null;
            dBox.append(
              el('strong', '', `${r.mainItem.name} · ${isProv ? '暂估 ' : '估价 '}${r.mainQuote.totalCost} 点${remAfter != null ? `（制作后剩余 ${remAfter >= 0 ? remAfter + ' 点' : '超支 ' + (-remAfter) + ' 点'}）` : ''}`),
              el('small', '', '按品质一口价。附伤与主动技能可在手动调整里编辑。'),
            );
            for(const b of r.mainQuote.breakdown)dBox.append(el('div','p7e-diff-line',b.label+' · '+b.cost+' 点'));
            if(!Number.isInteger(r.mainQuote.breakdown.reduce((v,b)=>v+b.cost,0)))dBox.append(el('small','','合计不足 1 点的部分按 1 点计算。'));
            for(const m of r.mainQuote.pending||[]){
              const btn=el('button','p7e-btn p7e-btn-sm','添加「'+m.label+'」并重新计价');
              btn.type='button';btn.onclick=()=>{
                (r.mainItem.specialAbilities??=[]).push({id:m.id,activation:m.activation,uses:m.uses,label:m.label,resolvedClause:m.clause});
                r.mainQuote=flatForgePrice(r.mainItem);r.mainItem.cost=r.mainQuote.totalCost;r.mainItem.rarity=r.mainQuote.suggestedRarity;renderDrawer();
              };dBox.append(btn);
            }
            // Exotic / unmatched base switcher (never forced into greatsword!)
            const bi = r.mainItem.baseInfo;
            if (bi && (bi.isExoticCustom || bi.needsBaseChoice)) {
              const bRow = el('div', 'p7e-row');
              bRow.append(el('small', '', bi.isExoticCustom ? `${bi.note}：` : '未明确装备种类，已暂按饰品处理，也可切换基础类型：'));
              const opts = bi.isExoticCustom ? [bi.recommendedBase, ...(bi.altBases || [])] : ['长剑', '匕首', '长弓', '胸甲', '披风', '戒指', '特殊饰品'];
              for (const bName of opts) {
                const bb = el('button', 'p7e-btn p7e-btn-sm', bName);
                bb.type = 'button';
                bb.onclick = () => {
                  const t = A.BASE_EQUIPMENT_TEMPLATES?.[bName];
                  if (!t) return;
                  r.mainItem.slot = t.slot;
                  r.mainItem.armoryCategory = t.armoryCategory;
                  const oldDef=r.mainItem.definition||{};
                  r.mainItem.definition = {...forgeBaseDefinition(t),...(oldDef.effects?{effects:oldDef.effects}:{}),...(oldDef.actions?{actions:oldDef.actions}:{}),...(t.dice&&oldDef.enhancement?{enhancement:oldDef.enhancement}:{})};
                  if(!t.dice&&oldDef.enhancement)r.mainItem.definition.effects={...r.mainItem.definition.effects,ac:Math.max(oldDef.enhancement,r.mainItem.definition.effects?.ac||0)};
                  r.mainItem.baseInfo={matched:true,template:t};
                  r.mainQuote = P ? flatForgePrice(r.mainItem) : r.mainQuote;
                  r.mainItem.cost = r.mainQuote.totalCost;
                  r.mainItem.rarity = r.mainQuote.suggestedRarity;
                  renderDrawer();
                };
                bRow.append(bb);
              }
              dBox.append(bRow);
            }
            // 3-tier player-friendly effect display
            const eff = r.mainQuote.effectClassification;
            if (eff) {
              if (eff.passive.length) dBox.append(el('div', 'p7e-diff-line', `穿戴生效：${eff.passive.join(' · ')}`));
              if (eff.active.length) dBox.append(el('div', 'p7e-diff-line', `主动使用：${eff.active.join(' · ')}`));
              if (eff.narrative.length) dBox.append(el('div', 'p7e-diff-line', `剧情互动：${eff.narrative.join(' · ')}`));
            }
            if (r.mainQuote.requiresHouseRule) {
              dBox.append(el('span', 'p7e-warn', `包含超规格房规能力（${r.mainQuote.specialFlags.join('、')}）：已保留原案图纸，可在自由房规下使用。`));
            }
                        if (r.maxBudget != null && r.mainQuote.totalCost > r.maxBudget) {
              dBox.append(el('span', 'p7e-warn', `原案超过预算上限 ${r.maxBudget} 点（差 ${r.mainQuote.totalCost - r.maxBudget} 点），已保留原案，可切换到较低品质：`));
            }
            const actRow = el('div', 'p7e-row');
            const slotOpts = candidateEquipSlots(r.mainItem);
            const targetSlotSel = el('select', 'p7e-select p7e-btn-sm');
            for (const sl of slotOpts) targetSlotSel.append(new Option(`穿戴至：${sl}`, sl));
            const craftEq = el('button', 'p7e-btn p7e-btn-primary p7e-btn-sm', '制作并装备');
            craftEq.type = 'button';
            craftEq.disabled=!!(r.mainItem.baseInfo?.needsBaseChoice||(!isFree&&(r.mainQuote.requiresHouseRule||r.mainQuote.totalCost>model.remaining)));
            craftEq.onclick = () => doCraftBlueprint(r.mainItem, true, targetSlotSel.value);
            const craftBag = el('button', 'p7e-btn p7e-btn-sm', '制作并放入行囊');
            craftBag.type = 'button';
            craftBag.disabled=craftEq.disabled;
            craftBag.onclick = () => doCraftBlueprint(r.mainItem, false);
            const saveOne = (it, label) => {
              const btn = el('button', 'p7e-btn p7e-btn-sm', label);
              btn.type = 'button';
              btn.onclick = () => {
                edit({ armoryBlueprints: [it, ...(draft.armoryBlueprints || [])] });
                showStatus(`已保存图纸「${it.name}」（估价 ${it.cost} 点，未扣点未发物）。`, 'ok');
                st.nlResult = null;
              };
              return btn;
            };
            const editDraft=el('button','p7e-btn p7e-btn-sm','编辑附伤与主动技能');editDraft.type='button';editDraft.onclick=()=>loadItemIntoEditor(r.mainItem,true);
            actRow.append(targetSlotSel, craftEq, craftBag, editDraft, saveOne(r.mainItem, '保存图纸'));
            dBox.append(actRow);
            for (const alt of r.alternatives || []) {
              const ar = el('div', 'p7e-mini-row');
              ar.append(el('span', '', `${alt.label} · ${alt.quote.totalCost} 点`), saveOne(alt.item, '存此替代'));
              dBox.append(ar);
            }
          } else if (r.kind === 'edit') {
            dBox.append(el('strong', '', `修改预览：${r.curItem.name}${r.keptName ? '（保留原名）' : ''}${r.keptAppearance ? '（保留外形）' : ''}`));
            for (const c of r.changes) dBox.append(el('span', 'p7e-delta-pos', c));
            if (r.quote) dBox.append(el('strong', '', `修改后品质定价：${r.quote.totalCost} 点（${r.quote.summaryText}）`));
            const sv = el('button', 'p7e-btn p7e-btn-primary p7e-btn-sm', '另存修改图纸');
            sv.type = 'button';
            sv.onclick = () => {
              const bp = { id: 'bp_' + Date.now(), name: r.keptName ? r.curItem.name : r.curItem.name + '（改）', slot: r.curItem.slot || '武器', rarity: r.quote?.suggestedRarity || r.curItem.rarity, cost: r.quote?.totalCost ?? 0, summary: r.changes.join(' · '), definition: r.updated.definition || {}, rule: r.updated.rule || {} };
              edit({ armoryBlueprints: [bp, ...(draft.armoryBlueprints || [])] });
              showStatus(`已另存为图纸「${bp.name}」。`, 'ok');
              st.nlResult = null;
            };
            dBox.append(sv);
          } else if (r.kind === 'recommend') {
            const dAc = (r.after.ac ?? 0) - (r.before.ac ?? 0);
            dBox.append(el('strong', '', `${r.style}推荐：新增 ${r.picked.length} 件 · 花费 ${r.spentAdded} 点 · 剩余 ${Number.isFinite(r.after.remaining) ? r.after.remaining + ' 点' : '不限'}`));
            if (dAc) dBox.append(el('span', dAc > 0 ? 'p7e-delta-pos' : 'p7e-delta-neg', `护甲等级：${r.before.ac} → ${r.after.ac}（${signed(dAc)}）`));
            if (r.reservePoints) dBox.append(el('span', '', `已为你预留 ${r.reservePoints} 点余量。`));
            if (r.lockedSlots?.length) dBox.append(el('span', '', `已锁定不换：${r.lockedSlots.join('、')}`));
            for (const p of r.picked) dBox.append(el('div', 'p7e-diff-line', `${p.slot}：${p.name}（${p.cost} 点）`));
            const acts = el('div', 'p7e-row');
            const apply = el('button', 'p7e-btn p7e-btn-primary p7e-btn-sm', '采用整套方案');
            apply.type = 'button';
            apply.disabled = !r.picked.length;
            apply.onclick = () => { pushUndo(); edit({ ...r.patch, armoryLocks: r.lockedSlots }); st.nlResult = null; st.drawer = ''; showStatus(`已采用 ${r.picked.length} 件推荐装备。`, 'ok'); };
            acts.append(apply);
            dBox.append(acts);
          }
          box.append(dBox);
        }
      } else if (st.drawer === 'create') {
        const ed = st.editor;
        const g = el('div', 'p7e-grid-2');
        const mkF = (label, ctrl) => { const f = el('label', 'p7e-field'); f.append(el('span', '', label), ctrl); return f; };

        const liveBox = el('div', 'p7e-diff-box');
        const paintLiveQuote = () => {
          const itemObj = buildEditorDraftItem(ed);
          const q = P ? flatForgePrice(itemObj) : { totalCost: 0, breakdown: [], suggestedRarity: 'common', requiresHouseRule: false, specialFlags: [] };
          liveBox.replaceChildren();
          const hd = el('div', 'p7e-diff-line');
          hd.append(el('strong', '', isFree ? `房规模式 · 参考价 ${q.totalCost} 点` : `品质定价：${q.totalCost} 点`), el('span', '', rarityLabel(q.suggestedRarity)));
          liveBox.append(hd,el('small','','按品质一口价。附伤与主动技能可在手动调整里编辑。'));
          for(const m of q.pending||[]){
            const add=el('button','p7e-btn p7e-btn-sm','添加「'+m.label+'」并重新计价');add.type='button';
            add.onclick=()=>{ed.sourceBlueprint??={};(ed.sourceBlueprint.specialAbilities??=[]).push({id:m.id,activation:m.activation,uses:m.uses,label:m.label,resolvedClause:m.clause});paintLiveQuote();};liveBox.append(add);
          }
          if (q.requiresHouseRule) liveBox.append(el('span', 'p7e-warn', `含特殊房规能力：${q.specialFlags.join('、')}（保留图纸，标准模式不自动直购）`));
          // Show each active capability with a one-click remove button showing exact points saved!
          for (const b of q.breakdown) {
            if (b.cat !== 'base' && b.cost <= 0) continue;
            const br = el('div', 'p7e-diff-line');
            br.append(el('span', '', `${b.label}（${b.cost} 点）`));
            if (b.cat === 'enhancement' && ed.enhancement > 0) {
              const rm = el('button', 'p7e-btn p7e-btn-ghost p7e-btn-sm', `移除 −${b.cost}`);
              rm.type = 'button';
              rm.onclick = () => { ed.enhancement = 0; enhSel.value = '0'; paintLiveQuote(); };
              br.append(rm);
            } else if (b.cat === 'extra' && ed.extraDice) {
              const rm = el('button', 'p7e-btn p7e-btn-ghost p7e-btn-sm', `移除 −${b.cost}`);
              rm.type = 'button';
              rm.onclick = () => { ed.extraDice = ''; exDiceSel.value = ''; paintLiveQuote(); };
              br.append(rm);
            } else if (b.cat === 'ability' && ed.abilityFloor > 0) {
              const rm = el('button', 'p7e-btn p7e-btn-ghost p7e-btn-sm', `移除 −${b.cost}`);
              rm.type = 'button';
              rm.onclick = () => { ed.abilityFloor = 0; abFloorSel.value = '0'; paintLiveQuote(); };
              br.append(rm);
            }
            liveBox.append(br);
          }
        };

        const nameIn = el('input'); nameIn.value = ed.name; nameIn.placeholder = '例如：祖传巨剑 / 雷鸣试作剑'; nameIn.oninput = () => { ed.name = nameIn.value; };
        const slotSel = el('select');
        for (const s of ['武器', '护甲', '盾牌', '法器', '头部', '披风', '手套', '靴子', '腰带', '项链', '戒指', '特殊饰品']) slotSel.append(el('option', '', s));
        slotSel.value = ed.slot;
        slotSel.onchange = () => { ed.slot = slotSel.value; refreshFamilies(); paintLiveQuote(); };

        const famSel = el('select');
        function refreshFamilies(){const all=Object.values(A.BASE_EQUIPMENT_TEMPLATES||{}).filter(t=>t.slot===ed.slot);famSel.replaceChildren(...all.map(t=>new Option(t.family,t.family)));if(!all.some(t=>t.family===ed.family))ed.family=all[0]?.family||'特殊饰品';famSel.value=ed.family;}
        refreshFamilies();
        famSel.onchange = () => { ed.family = famSel.value; paintLiveQuote(); };

        const enhSel = el('select');
        for (const e of [0, 1, 2, 3]) { const o = el('option', '', e ? `强化 +${e}` : '无强化'); o.value = String(e); enhSel.append(o); }
        enhSel.value = String(ed.enhancement);
        enhSel.onchange = () => { ed.enhancement = Number(enhSel.value); paintLiveQuote(); };

        const exDiceSel = el('select');
        for (const [v, l] of [['', '无附伤'], ['1d4', '1d4'], ['1d6', '1d6'], ['1d8', '1d8'], ['2d6', '2d6']]) {
          const o = el('option', '', l); o.value = v; exDiceSel.append(o);
        }
        exDiceSel.value = ed.extraDice;
        exDiceSel.onchange = () => { ed.extraDice = exDiceSel.value; paintLiveQuote(); };

        const extraKind=el('select');for(const type of new Set([...forgeDamageTypes,ed.extraType]))extraKind.append(new Option(type,type));extraKind.value=ed.extraType;extraKind.onchange=()=>{ed.extraType=extraKind.value;paintLiveQuote()};
        const exFreqSel = el('select');
        for (const [v, l] of [['hit', '每次命中'], ['turn', '每回合1次'], ['crit', '仅暴击']]) { const o = el('option', '', l); o.value = v; exFreqSel.append(o); }
        exFreqSel.value = ed.extraFreq;
        exFreqSel.onchange = () => { ed.extraFreq = exFreqSel.value; paintLiveQuote(); };

        const abKeySel = el('select');
        for (const [v, l] of [['', '无属性保底'], ['力量', '力量'], ['敏捷', '敏捷'], ['体质', '体质'], ['智力', '智力'], ['感知', '感知'], ['魅力', '魅力']]) { const o = el('option', '', l); o.value = v; abKeySel.append(o); }
        abKeySel.value = ed.abilityKey;
        abKeySel.onchange = () => { ed.abilityKey = abKeySel.value; paintLiveQuote(); };

        const abFloorSel = el('select');
        abFloorSel.append(new Option('无', '0'));
        for (let s = 18; s <= 30; s++) abFloorSel.append(new Option(s === 30 ? '30（特殊房规）' : `最低 ${s}`, String(s)));
        abFloorSel.value = String(ed.abilityFloor);
        abFloorSel.onchange = () => { ed.abilityFloor = Number(abFloorSel.value); paintLiveQuote(); };

        g.append(mkF('名称', nameIn),mkF('品质 · 一口价',forgeQuality(ed.quality||'common',v=>{ed.quality=v;paintLiveQuote()})), mkF('槽位', slotSel), mkF('基础模板', famSel), mkF('强化等级', enhSel), mkF('额外附伤', exDiceSel),mkF('附伤类型',extraKind), mkF('附伤频率', exFreqSel), mkF('属性保底项', abKeySel), mkF('保底数值', abFloorSel));
                const narrIn = el('textarea');narrIn.rows=3; narrIn.value = ed.narrative; narrIn.placeholder = '外观/铭文免费；特殊功能注明由剧情判定';
        narrIn.oninput = () => { ed.narrative = narrIn.value; if(ed.sourceBlueprint?.definition?.effects)delete ed.sourceBlueprint.definition.effects.manual; paintLiveQuote(); };
        g.append(mkF('外观与剧情效果', narrIn));

        box.append(g,forgePowers(ed,paintLiveQuote),liveBox);
        paintLiveQuote();

        const row = el('div', 'p7e-row');
        const mkEditorBp = () => {
          const nm = ed.name.trim();
          if (!nm) { showStatus('请先填写名称。', 'err'); return null; }
          const itemObj = buildEditorDraftItem(ed);
          const q = P ? flatForgePrice(itemObj) : { totalCost: 0, suggestedRarity: 'common' };
          const finalCost=q.totalCost;
          return { ...itemObj, id: 'bp_' + Date.now(), cost: finalCost, referenceCost: q.totalCost, rarity: q.suggestedRarity, pricing: q };
        };
        const btnCraftEq = el('button', 'p7e-btn p7e-btn-primary', '制作并装备');
        btnCraftEq.type = 'button';
        btnCraftEq.onclick = () => { const bp = mkEditorBp(); if (bp) doCraftBlueprint(bp, true); };
        const btnCraftBag = el('button', 'p7e-btn', '放入行囊');
        btnCraftBag.type = 'button';
        btnCraftBag.onclick = () => { const bp = mkEditorBp(); if (bp) doCraftBlueprint(bp, false); };
        const btnSave = el('button', 'p7e-btn', '仅存图纸');
        btnSave.type = 'button';
        btnSave.onclick = () => {
          const bp = mkEditorBp(); if (!bp) return;
          edit({ armoryBlueprints: [bp, ...(draft.armoryBlueprints || [])] });
          showStatus(`已保存图纸「${bp.name}」（${bp.cost} 点，未扣点未发物）。`, 'ok');
        };
        const btnImp = el('button', 'p7e-btn p7e-btn-ghost', '导入图纸');
        btnImp.type = 'button';
        btnImp.onclick = () => {
          const raw = window.prompt('粘贴图纸分享代码：');
          if (!raw) return;
          try {
            const bp = A.importBlueprintJson(raw);
            const q = P ? flatForgePrice(bp) : null;
            if (!isFree && q) { bp.cost = q.totalCost; bp.rarity = q.suggestedRarity; }
            edit({ armoryBlueprints: [bp, ...(draft.armoryBlueprints || [])] });
            showStatus(`已导入图纸「${bp.name}」并重算标准报价。`, 'ok');
          } catch (e) { showStatus(e.message, 'err'); }
        };
        row.append(btnCraftEq, btnCraftBag, btnSave, btnImp);
        box.append(row);

        const bps = draft.armoryBlueprints || [];
        for (const [idx, bp] of bps.entries()) {
          const r = el('div', 'p7e-mini-row');
          r.append(el('span', '', `${bp.favorite ? '★ ' : ''}${bp.name} · ${flatForgePrice(bp).totalCost} 点`));
          const ops = el('div', 'p7e-row');
          const mkEq = el('button', 'p7e-btn p7e-btn-primary p7e-btn-sm', '制作并装备');
          mkEq.type = 'button'; mkEq.onclick = () => doCraftBlueprint(bp, true);
          const mkBg = el('button', 'p7e-btn p7e-btn-sm', '放入行囊');
          mkBg.type = 'button'; mkBg.onclick = () => doCraftBlueprint(bp, false);
          const edBtn = el('button', 'p7e-btn p7e-btn-ghost p7e-btn-sm', '编辑');
          edBtn.type = 'button'; edBtn.onclick = () => loadItemIntoEditor(bp, true);
          const cpBtn = el('button', 'p7e-btn p7e-btn-ghost p7e-btn-sm', '复制');
          cpBtn.type = 'button';
          cpBtn.onclick = () => {
            const copy = JSON.parse(JSON.stringify(bp));
            copy.id = 'bp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
            copy.name = `${bp.name}（副本）`;
            edit({ armoryBlueprints: [copy, ...bps] });
            showStatus(`已复制图纸「${copy.name}」（仅复制设计，不影响已有实物）。`, 'ok');
          };
          const favBtn = el('button', 'p7e-btn p7e-btn-ghost p7e-btn-sm', bp.favorite ? '已藏' : '收藏');
          favBtn.type = 'button';
          favBtn.onclick = () => {
            const next = bps.map((b, i) => i === idx ? { ...b, favorite: !b.favorite } : b);
            edit({ armoryBlueprints: next });
          };
          const more = el('details', 'p7e-bp-more');
          more.append(el('summary', 'p7e-btn p7e-btn-ghost p7e-btn-sm', '更多'));
          const exp = el('button', 'p7e-btn p7e-btn-ghost p7e-btn-sm', '导出');
          exp.type = 'button'; exp.onclick = () => window.prompt('复制图纸分享代码：', A.exportBlueprintJson(bp));
          const del = el('button', 'p7e-btn p7e-btn-ghost p7e-btn-sm', '删除');
          del.type = 'button'; del.onclick = () => edit({ armoryBlueprints: bps.filter((_, i) => i !== idx) });
          more.append(exp, del);
          ops.append(mkEq, mkBg, edBtn, cpBtn, favBtn, more);
          r.append(ops); box.append(r);
        }
      } else if (st.drawer === 'sets') {
        const nameIn = el('input', 'p7e-search'); nameIn.placeholder = '输入套装名称';
        const row = el('div', 'p7e-row');
        const saveBtn = el('button', 'p7e-btn p7e-btn-primary', '保存当前套装');
        saveBtn.type = 'button';
        saveBtn.onclick = () => { const nm = nameIn.value.trim(); if (!nm) { showStatus('请输入套装名称。', 'err'); return; } try { saveSet(nm); showStatus(`已保存套装「${nm}」。`, 'ok'); edit({}); } catch (e) { showStatus(e.message, 'err'); } };
        const expBtn = el('button', 'p7e-btn', '导出套装');
        expBtn.type = 'button';
        expBtn.onclick = () => window.prompt('复制套装分享代码：', A.exportSetJson(nameIn.value.trim() || '我的套装', { slots: model.slots, bag: model.bag }, { levelHint: level }));
        row.append(nameIn, saveBtn, expBtn); box.append(row);
        for (const t of model.setTemplates || []) {
          const r = el('div', 'p7e-mini-row');
          r.append(el('span', '', t.name));
          const ap = el('button', 'p7e-btn p7e-btn-sm', '套用');
          ap.type = 'button';
          ap.onclick = () => { try { pushUndo(); edit(applySet(t.ref || t.id)); } catch (e) { showStatus(e.message, 'err'); } };
          r.append(ap); box.append(r);
        }
      } else if (st.drawer === 'bag') {
        if (!model.bag.length) box.append(el('p', 'p7e-warn', '行囊里暂无未穿戴装备。'));
        for (const id of model.bag) {
          const x = itemMap.get(id); if (!x) continue;
          const r = el('div', 'p7e-mini-row');
          const lbl = el('button', 'p7e-btn p7e-btn-ghost p7e-btn-sm', `${x.name}（${Number.isFinite(x.cost) ? x.cost + '点' : '非卖'}）`);
          lbl.type = 'button';
          lbl.onclick = () => { st.detailId = id; st.mtab = 'detail'; st.drawer = ''; renderLocal(); };
          const rm = el('button', 'p7e-btn p7e-btn-ghost p7e-btn-sm', '移除');
          rm.type = 'button';
          rm.onclick = () => commitSelect({ slot: 'bag', id, remove: true });
          r.append(lbl, rm); box.append(r);
        }
      }
      drawerHost.append(box);
    }

    function dLabel(d, t) { return `${d}${t}`; }

    // 4) Mobile Tabs
    const mtabs = el('nav', 'p7e-mobile-tabs');
    for (const [k, label] of [['slots', '穿戴'], ['catalog', '图鉴'], ['detail', '对比']]) {
      const tb = el('button', 'p7e-btn', label);
      tb.type = 'button';
      tb.setAttribute('aria-pressed', String(st.mtab === k));
      tb.onclick = () => { st.mtab = k; wrap.dataset.mtab = k; for (const c of mtabs.children) c.setAttribute('aria-pressed', String(c === tb)); };
      mtabs.append(tb);
    }
    wrap.append(mtabs);

    // 5) 3-Column Grid
    const grid = el('div', 'p7e-grid');
    const colSlots = el('section', 'p7e-col p7e-col-slots');
    const colCatalog = el('section', 'p7e-col p7e-col-catalog');
    const colDetail = el('section', 'p7e-col p7e-col-detail');
    grid.append(colSlots, colCatalog, colDetail);
    wrap.append(grid);

    function paintSlots() {
      colSlots.replaceChildren();
      colSlots.append(el('h4', 'p7e-col-title', '当前穿戴'));

      const stats = el('div', 'p7e-stats');
      const acBox = el('div', 'p7e-ac-box');
      acBox.append(el('strong', '', model.ac ?? '—'), el('small', '', 'AC'));
      const meta = el('div', 'p7e-stat-meta');
      const attunedCount = (model.actor?.装备同调 || []).length;
      meta.append(el('small','','同调就是角色与魔法装备建立联系。标明需要同调的装备，穿上后先保留基础能力，完成一次短休同调才会启用魔法效果。通常最多同时同调 3 件，奇械师在 10、14、18 级各增加 1 个位置。'));meta.append(el('span', '', `同调 ${attunedCount}/${3+[10,14,18].filter(n=>(model.actor?.职业等级?.奇械师?.等级||0)>=n).length} · 已锁 ${lockedSet.size} 槽`));
      for (const atk of (model.attacks || []).slice(0, 1)) {
        meta.append(el('span', '', `${atk.name} · 命中 ${atk.hit == null ? '待定' : signed(atk.hit)}`));
      }
      stats.append(acBox, meta);
      colSlots.append(stats);

      // Clean 2x3 six-ability grid (never cramped on one tiny line!)
      if (model.attributes?.力量 != null) {
        const abGrid = el('div', 'p7e-ab-grid');
        for (const [k, short] of [['力量', '力量'], ['敏捷', '敏捷'], ['体质', '体质'], ['智力', '智力'], ['感知', '感知'], ['魅力', '魅力']]) {
          const val = model.attributes[k];
          const cell = el('div', 'p7e-ab-cell');
          cell.append(el('small', '', short), el('strong', '', `${val}`), el('span', '', signed(abMod(val))));
          abGrid.append(cell);
        }
        colSlots.append(abGrid);
      }

      const list = el('div', 'p7e-slot-list');
      for (const slot of allSlots) {
        const id = model.slots[slot];
        const x = id ? itemMap.get(id) : null;
        const row = el('div', 'p7e-slot-row');
        const btn = el('button', 'p7e-slot-btn');
        btn.type = 'button';
        btn.dataset.slot = slot;
        btn.setAttribute('aria-pressed', String(st.slot === slot && !st.showAll));
        btn.setAttribute('aria-label', `${slot}：${x ? x.name : '空槽'}`);
        const tx = el('span', 'p7e-slot-text');
        tx.append(el('span', 'p7e-slot-label', slot), el('span', 'p7e-slot-name' + (x ? '' : ' is-empty'), x ? x.name : '未装备'));
        const dot = el('span', 'p7e-dot'); dot.style.background = x ? rarityColor(x.rarity) : 'transparent';
        btn.append(svgIcon(slot), tx, dot);
        btn.onclick = () => {
          st.slot = slot; st.showAll = false; st.page = 1;
          if (id) st.detailId = id;
          if (window.matchMedia('(max-width: 900px)').matches) { st.sheetSlot = slot; st.sheetFamily = ''; st.sheetOpen = true; paintSheet(); }
          else { paintSlots(); paintFilters(); paintCatalog(); paintDetail(); }
        };
        const lk = el('button', 'p7e-lock-btn');
        lk.type = 'button';
        lk.append(svgIcon('', lockedSet.has(slot) ? LOCK_SVG_CLOSED : LOCK_SVG_OPEN));
        lk.title = lockedSet.has(slot) ? '已锁定（推荐不换）' : '锁定此槽';
        lk.setAttribute('aria-label', `${lockedSet.has(slot) ? '解锁' : '锁定'}${slot}`);
        lk.setAttribute('aria-pressed', String(lockedSet.has(slot)));
        lk.onclick = () => toggleLock(slot);
        row.append(btn, lk);
        list.append(row);
      }
      colSlots.append(list);
    }

    const artBannerHost = el('div', 'p7e-art-banner-host');
    const filterHost = el('div');
    const listHost = el('div', 'p7e-list');
    const pagerHost = el('div', 'p7e-pager');
    colCatalog.append(el('h4', 'p7e-col-title', '武库图鉴'), artBannerHost, filterHost, listHost, pagerHost);

    function paintArtBanner() {
      artBannerHost.replaceChildren();
      const sa = root.BG3SceneArt;
      const code = V4_ART_SLOTS[st.category] || 'FA01';
      const url = sa?.urlFor ? sa.urlFor(code, assetBase ? assetBase.replace(/\/?$/, '/') : undefined) : '';
      if (!url) return;
      const fig = el('div', 'p7e-art-banner');
      const img = el('img');
      img.src = url;
      img.alt = sa.labelOf?.(code) || '费伦武库';
      img.loading = 'lazy';
      img.onerror = () => { fig.remove(); };
      const cap = el('span', 'p7e-art-cap', sa.labelOf?.(code) || '费伦武库');
      fig.append(img, cap);
      artBannerHost.append(fig);
    }

    const originRegion = detectDraftOriginRegion(draft);
    const isOriginRegionalRec = x => Boolean(x?.regionGroup && originRegion !== 'sword_coast' && itemMatchesRegionFilter(x, originRegion));
    function filterItems() {
      const needle = st.q.trim().toLowerCase();
      const rows = (model.items || []).filter(x => {
        if (x.openingExcluded || x.armoryCategory === 'consumable_tool' || x.slot === 'bag') return false;
        if (st.slot && !st.showAll && !(x.slots || []).includes(st.slot)) return false;
        if (st.category !== 'all' && x.armoryCategory !== st.category) return false;
        if (st.rarity !== 'all' && x.rarity !== st.rarity) return false;
        if (st.region !== 'all' && !itemMatchesRegionFilter(x, st.region)) return false;
        if (st.source === 'favorite' && !favSet.has(x.id)) return false;
        if (st.source === 'baseline' && !x.isBaseline) return false;
        if (st.source === 'new' && x.isBaseline) return false;
        if (st.source === 'custom' && x.source !== 'custom' && x.source !== 'legacy') return false;
        if (st.affordable && Number.isFinite(model.remaining) && (!Number.isFinite(x.cost) || x.cost > model.remaining) && !equippedSet.has(x.id)) return false;
        if (needle) {
          const family = weaponFamilyFor(x);
          const hay = [x.name, x.nameEn, ...(x.aliases || []), family?.family, family?.label, x.sourceRegion, x.coreLine, x.summary, ...(x.tags || []), x.slot].filter(Boolean).join(' ').toLowerCase();
          if (!hay.includes(needle)) return false;
        }
        return true;
      });
      const rRank = r => A?.RARITY_RANK?.[r] || 1;
      rows.sort((a, b) => {
        if (st.sort === 'cost_asc') return (a.cost ?? 99999) - (b.cost ?? 99999);
        if (st.sort === 'cost_desc') return (b.cost ?? -1) - (a.cost ?? -1);
        if (st.sort === 'rarity_desc') return rRank(b.rarity) - rRank(a.rarity) || (b.cost ?? 0) - (a.cost ?? 0);
        const fa = favSet.has(a.id) ? 0 : 1, fb = favSet.has(b.id) ? 0 : 1;
        if (fa !== fb) return fa - fb;
        const ra = recentArr.indexOf(a.id), rb = recentArr.indexOf(b.id);
        if (ra !== -1 || rb !== -1) return (ra === -1 ? 999 : ra) - (rb === -1 ? 999 : rb);
        const oa = isOriginRegionalRec(a) ? 0 : 1, ob = isOriginRegionalRec(b) ? 0 : 1;
        if (oa !== ob) return oa - ob;
        return (a.cost ?? 9999) - (b.cost ?? 9999) || a.name.localeCompare(b.name, 'zh-CN');
      });
      return rows;
    }

    function paintFilters() {
      paintArtBanner();
      filterHost.replaceChildren();
      const catRow = el('div', 'p7e-filter-pills');
      const cats = [{ id: 'all', short: '全部' }, ...(A?.CATEGORIES || []).filter(c => c.id !== 'consumable_tool')];
      for (const c of cats) {
        const p = el('button', 'p7e-pill', c.short);
        p.type = 'button';
        p.setAttribute('aria-pressed', String(st.category === c.id));
        p.onclick = () => { st.category = c.id; st.page = 1; hero.dataset.p7eArtSlot = V4_ART_SLOTS[c.id] || 'FA01'; paintFilters(); paintCatalog(); paintDetail(); };
        catRow.append(p);
      }
      const line = el('div', 'p7e-filter-row');
      if (st.slot) {
        const scope = el('button', 'p7e-pill', st.showAll ? '显示全部' : `适配：${st.slot} · 显示全部`);
        scope.type = 'button';
        scope.setAttribute('aria-pressed', String(!st.showAll));
        scope.onclick = () => { st.showAll = !st.showAll; st.page = 1; paintFilters(); paintCatalog(); paintDetail(); };
        line.append(scope);
      }
      const rSel = el('select'); rSel.setAttribute('aria-label', '品质筛选');
      for (const [v, l] of [['all', '全部品质'], ['common', '普通'], ['uncommon', '精良'], ['rare', '稀有'], ['very_rare', '珍奇'], ['legendary', '传奇'], ['story', '剧情']]) rSel.append(new Option(l, v));
      rSel.value = st.rarity; rSel.onchange = () => { st.rarity = rSel.value; st.page = 1; paintCatalog(); paintDetail(); };

      const sSel = el('select'); sSel.setAttribute('aria-label', '来源筛选');
      for (const [v, l] of [['all', '全部来源'], ['favorite', '收藏'], ['new', '武库新增'], ['baseline', '原卡沿用'], ['custom', '自制']]) sSel.append(new Option(l, v));
      sSel.value = st.source; sSel.onchange = () => { st.source = sSel.value; st.page = 1; paintCatalog(); paintDetail(); };

      const sortSel = el('select'); sortSel.setAttribute('aria-label', '排序方式');
      for (const [v, l] of [['default', '默认排序'], ['cost_asc', '价格低→高'], ['cost_desc', '价格高→低'], ['rarity_desc', '品质优先']]) sortSel.append(new Option(l, v));
      sortSel.value = st.sort; sortSel.onchange = () => { st.sort = sortSel.value; st.page = 1; paintCatalog(); paintDetail(); };

      const aff = el('button', 'p7e-pill', '买得起');
      aff.type = 'button'; aff.setAttribute('aria-pressed', String(st.affordable));
      aff.onclick = () => { st.affordable = !st.affordable; st.page = 1; paintFilters(); paintCatalog(); paintDetail(); };
      const regSel = el('select'); regSel.setAttribute('aria-label', '地区筛选');
      for (const [v, l] of REGION_FILTER_OPTIONS) regSel.append(new Option(v === originRegion && v !== 'sword_coast' ? l + '（出身）' : l, v));
      regSel.value = st.region || 'all'; regSel.onchange = () => { st.region = regSel.value; st.page = 1; paintCatalog(); paintDetail(); };
      line.append(regSel, rSel, sSel, sortSel, aff);
      filterHost.append(catRow, line);
    }

    function paintCatalog() {
      const savedScroll = listHost.scrollTop;
      const filteredItems = filterItems();
      const allRows = groupCatalogueRows(filteredItems);
      const totalPages = Math.max(1, Math.ceil(allRows.length / PAGE_SIZE));
      if (st.page > totalPages) st.page = totalPages;
      const rows = allRows.slice((st.page - 1) * PAGE_SIZE, st.page * PAGE_SIZE);

      listHost.replaceChildren();
      for (const entry of rows) {
        const familyGroup = entry.items.length > 1;
        const x = entry.items.find(item => item.id === st.detailId) || entry.items[0];
        const card = el('button', 'p7e-item-card');
        if(familyGroup)card.dataset.armoryFamily=entry.family.key;
        card.type = 'button';
        card.setAttribute('aria-pressed', String(entry.items.some(item => item.id === st.detailId)));
        if (familyGroup) card.setAttribute('aria-label', `${entry.family.label}，${entry.items.length} 种装备变体`);
        const dot = el('span', 'p7e-dot'); dot.style.background = rarityColor(x.rarity);
        const body = el('span', 'p7e-item-body');
        const hd = el('span', 'p7e-item-head');
        hd.append(el('span', 'p7e-item-name', (entry.items.some(item=>favSet.has(item.id)) ? '★ ' : '') + (familyGroup ? entry.family.label + ' · ' + entry.items.length + ' 种' : x.name)));
        // Clean one-liner replacing repetitive "自动生效" tags!
        const core = x.coreLine || (P ? P.coreSummaryLine(x) : x.summary || '');
        const subText = familyGroup ? entry.items.slice(0,3).map(item=>item.name).join(' / ') + (entry.items.length>3?' …':'') : `${rarityLabel(x.rarity)} · ${(x.slots || [])[0] || x.slot}${x.sourceRegion ? ' · ' + x.sourceRegion : ''}${core ? ' · ' + core : ''}`;
        body.append(hd, el('span', 'p7e-item-sub', subText));
        const rt = el('span', 'p7e-item-right');
        const costs = entry.items.map(item=>item.cost).filter(Number.isFinite);
        const range = costs.length ? (Math.min(...costs)===Math.max(...costs)?`${costs[0]} 点`:`${Math.min(...costs)}–${Math.max(...costs)} 点`) : '房规／不限';
        rt.append(el('strong', '', familyGroup ? range : Number.isFinite(x.cost) ? `${x.cost} 点` : x.unavailable ? '房规' : (x.refCost ? `参考${x.refCost}` : '不限')));
        if (entry.items.some(isOriginRegionalRec)) rt.append(el('span', 'p7e-tag', '出身推荐'));
        if (familyGroup) rt.append(el('span', 'p7e-tag', '选变体'));
        else if (x.unique) rt.append(el('span', 'p7e-tag', '唯一'));
        card.append(dot, body, rt);
        card.onclick = () => {
          st.detailId = x.id;
          st.scrollTop = listHost.scrollTop;
          if (window.matchMedia('(max-width: 900px)').matches) st.mtab = 'detail';
          paintCatalog();
          paintDetail();
          wrap.dataset.mtab = st.mtab;
        };
        listHost.append(card);
      }
      if (!rows.length) listHost.append(el('p', 'p7e-warn', '该筛选下暂无装备，试试点「显示全部」或清除筛选。'));
      listHost.scrollTop = savedScroll;

      pagerHost.replaceChildren();
      const prev = el('button', 'p7e-btn p7e-btn-sm', '上一页');
      prev.type = 'button'; prev.disabled = st.page <= 1;
      prev.onclick = () => { st.page--; paintCatalog(); listHost.scrollTop = 0; };
      const next = el('button', 'p7e-btn p7e-btn-sm', '下一页');
      next.type = 'button'; next.disabled = st.page >= totalPages;
      next.onclick = () => { st.page++; paintCatalog(); listHost.scrollTop = 0; };
      pagerHost.append(prev, el('span', '', `${allRows.length} 组 · ${filteredItems.length} 件 · ${st.page}/${totalPages}`), next);
    }

    function closeDetail() {
      st.detailId = '';
      if (st.mtab === 'detail') st.mtab = 'catalog';
      renderLocal();
    }
    function paintDetail() {
      colDetail.replaceChildren();
      const x = itemMap.get(st.detailId);
      colDetail.hidden = !x && st.mtab !== 'detail';
      const title = el('h4', 'p7e-col-title p7e-detail-title', '换装对比与详情');
      const close = el('button', 'p7e-btn p7e-detail-close', '×');
      close.type = 'button';
      close.setAttribute('aria-label', '关闭装备详情');
      close.title = '关闭装备详情';
      close.onclick = closeDetail;
      title.append(close);
      colDetail.append(title);
      if (!x) { colDetail.append(el('p', 'p7e-warn', '点击左侧槽位或中间装备，查看真实数值变化。')); return; }

      const box = el('div', 'p7e-detail-card');
      const family = weaponFamilyFor(x);
      if (family) {
        const variants = filterItems().filter(item=>weaponFamilyFor(item)?.key===family.key);
        if (!variants.some(item=>item.id===x.id)) variants.unshift(x);
        if (variants.length>1) {
          const label = el('label', 'p7e-row');
          label.append(el('strong','',''+family.label+' · 选择变体'));
          const variant = el('select', 'p7e-budget-select');
          variant.dataset.armoryFamilyVariant=family.key;
          variant.setAttribute('aria-label',family.label+'装备变体');
          variant.style.maxWidth='100%'; variant.style.minWidth='0'; variant.style.width='100%';
          for (const item of variants) variant.append(new Option(item.name+' · '+(Number.isFinite(item.cost)?item.cost+' 点':item.unavailable?'房规':'不限'),item.id));
          variant.value=x.id;
          variant.onchange=()=>{if(!variants.some(item=>item.id===variant.value))return;st.detailId=variant.value;paintCatalog();paintDetail();};
          label.append(variant);box.append(label);
        }
      }
      const head = el('div', 'p7e-row');
      const dot = el('span', 'p7e-dot'); dot.style.background = rarityColor(x.rarity);
      head.append(dot, el('strong', '', x.name));
      const favBtn = el('button', 'p7e-btn p7e-btn-ghost p7e-btn-sm', favSet.has(x.id) ? '★ 已收藏' : '☆ 收藏');
      favBtn.type = 'button'; favBtn.onclick = () => toggleFav(x.id);
      head.append(favBtn);
      box.append(head);

      const priceText = Number.isFinite(x.cost) ? `${x.cost} 点` : (x.refCost ? `非卖（参考 ${x.refCost} 点）` : '自由房规');
      box.append(el('small', '', `${rarityLabel(x.rarity)} · ${(x.slots || [])[0] || x.slot} · ${priceText}`));

      // Effect summary (clean, natural)
      const eff = A ? A.classifyEffects(x) : { auto: [], active: [], narrative: [] };
      const ul = el('ul', 'p7e-eff-list');
      for (const l of eff.auto) ul.append(el('li', '', l));
      for (const l of eff.active) ul.append(el('li', '', l));
      for (const l of eff.narrative) ul.append(el('li', '', `由剧情判定：${l}`));
      if (!ul.children.length) ul.append(el('li', '', x.summary || ''));
      box.append(ul);

      if (dualReasonForItem) {
        const dr = dualReasonForItem(x.id);
        if (dr) box.append(el('span', 'p7e-warn', `副手提示：${dr}`));
      }

      const validSlots = (x.slots || []).filter(s => allSlots.includes(s));
      const defaultSlot = validSlots.includes(st.slot) ? st.slot : validSlots.find(s => !model.slots[s]) || validSlots[0] || 'bag';
      const pick = el('select', 'p7e-budget-select');
      pick.setAttribute('aria-label', '选择穿戴部位');
      for (const s of [...validSlots, 'bag']) pick.append(new Option(s === 'bag' ? '放入行囊' : s, s));
      pick.value = defaultSlot;

      const diffHost = el('div', 'p7e-diff-box');
      const actHost = el('div', 'p7e-row');

      const paintDiff = () => {
        diffHost.replaceChildren(); actHost.replaceChildren();
        if (x.unavailable) { diffHost.append(el('span', 'p7e-warn', x.unavailable)); return; }
        const targetSlot = pick.value;
        const already = targetSlot === 'bag' ? carriedSet.has(x.id) : model.slots[targetSlot] === x.id;
        if (already) {
          diffHost.append(el('span', '', targetSlot === 'bag' ? '已在行囊中。' : `已穿戴在「${targetSlot}」。`));
          const rm = el('button', 'p7e-btn', targetSlot === 'bag' ? '移除' : '卸下至行囊');
          rm.type = 'button';
          rm.onclick = () => commitSelect(targetSlot === 'bag' ? { slot: 'bag', id: x.id, remove: true } : { slot: targetSlot, id: null });
          actHost.append(rm);
          return;
        }
        try {
          const patch = selectGear(draft, { slot: targetSlot, id: x.id });
          const next = getModel({ ...draft, ...patch });
          if (next.error) throw new Error(next.error);
          const lines = collectDiffLines(model, next, x, targetSlot);
          if (!lines.length) diffHost.append(el('span', '', '穿戴后核心数值不变。'));
          for (const ln of lines) {
            const dRow = el('div', 'p7e-diff-line');
            const cls = ln.tone === 'pos' ? 'p7e-delta-pos' : ln.tone === 'neg' ? 'p7e-delta-neg' : ln.tone === 'warn' ? 'p7e-warn' : '';
            dRow.append(el('span', '', ln.label), el('span', cls, ln.txt));
            diffHost.append(dRow);
          }
          const displaced = Object.entries(model.slots || {}).filter(([s, id]) => id && next.slots[s] !== id && id !== x.id);
          if (displaced.length) diffHost.append(el('span', 'p7e-warn', '将卸下：' + displaced.map(([s, id]) => `${s}「${itemMap.get(id)?.name || id}」→ 行囊`).join('；')));
          if (Number.isFinite(next.remaining) && next.remaining < 0) diffHost.append(el('span', 'p7e-warn', `超预算 ${-next.remaining} 点（可先保留草稿）`));
          const go = el('button', 'p7e-btn p7e-btn-primary', targetSlot === 'bag' ? '加入行囊' : `换上（${targetSlot}）`);
          go.type = 'button'; go.onclick = () => commitSelect({ slot: targetSlot, id: x.id });
          actHost.append(go);
        } catch (e) { diffHost.append(el('span', 'p7e-warn', String(e.message || e))); }
      };

      pick.onchange = paintDiff;
      paintDiff();
      box.append(pick, diffHost, actHost);

      // 3-tier player-friendly effect breakdown + "Craft variant from this item" button
      const pInfo = x.pricing || (P ? P.priceItem(x) : null);
      const effCls = pInfo?.effectClassification || (root.BG3ArmoryAbilities?.classifyItemEffects ? root.BG3ArmoryAbilities.classifyItemEffects(x) : null);
      if (effCls && (effCls.passive.length || effCls.active.length || effCls.narrative.length)) {
        const efBox = el('div', 'p7e-diff-box');
        if (effCls.passive.length) efBox.append(el('div', 'p7e-diff-line', `穿戴生效：${effCls.passive.join(' · ')}`));
        if (effCls.active.length) efBox.append(el('div', 'p7e-diff-line', `主动使用：${effCls.active.join(' · ')}`));
        if (effCls.narrative.length) efBox.append(el('div', 'p7e-diff-line', `剧情互动：${effCls.narrative.join(' · ')}`));
        box.append(efBox);
      }

      const remixBtn = el('button', 'p7e-btn p7e-btn-ghost p7e-btn-sm', '以此为蓝本改造');
      remixBtn.type = 'button';
      remixBtn.onclick = () => loadItemIntoEditor(x, false);
      box.append(remixBtn);

      // Fold 1: Player-friendly pricing breakdown (no dev jargon, no conflicting dual rarity!)
      if (pInfo && pInfo.breakdown?.length) {
        const pd = el('details');
        pd.open=true;pd.append(el('summary', '', '价格明细'));
        for (const b of pInfo.breakdown) {
          const r = el('div', 'p7e-diff-line');
          r.append(el('span', '', b.label), el('span', '', `${b.cost} 点`));
          pd.append(r);
        }
        const tot = el('div', 'p7e-diff-line');
        tot.append(el('strong', '', '合计'), el('strong', '', `${pInfo.totalCost} 点`));
        pd.append(tot);
        box.append(pd);
      }

      // Fold 2: Lore & source
      const det = el('details');
      det.append(el('summary', '', '来源与故事'));
      if (x.story) det.append(el('p', '', x.story));
      det.append(el('small', '', `来源：${x.armorySource || (x.isBaseline ? '原卡沿用' : '费伦武库')} · ${x.acquisition || '商店／开局'}`));
      box.append(det);

      colDetail.append(box);
    }

    // Mobile Half-Sheet Slot Selector
    const sheetHost = el('div');
    wrap.append(sheetHost);
    function paintSheet() {
      sheetHost.replaceChildren();
      if (!st.sheetOpen || !st.sheetSlot) return;
      const slot = st.sheetSlot;
      const backdrop = el('div', 'p7e-sheet-backdrop');
      backdrop.onclick = e => { if (e.target === backdrop) { st.sheetOpen = false; paintSheet(); } };
      const sheet = el('div', 'p7e-sheet');
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-label', `更换 ${slot}`);
      const sh = el('div', 'p7e-sheet-head');
      sh.append(el('strong', '', `选择「${slot}」`), el('button', 'p7e-btn p7e-btn-ghost', '关闭'));
      sh.lastChild.onclick = () => { st.sheetOpen = false; paintSheet(); };

      const sb = el('div', 'p7e-sheet-body');
      const curId = model.slots[slot];
      const candidates = (model.items || []).filter(x => !x.openingExcluded && x.armoryCategory !== 'consumable_tool' && (x.slots || []).includes(slot) && !x.unavailable);
      const families = groupCatalogueRows(candidates);
      const active = families.find(entry=>entry.family?.key===st.sheetFamily && entry.items.length>1);
      if (active) {
        const back = el('button','p7e-btn p7e-btn-sm','返回武器家族');
        back.type='button';back.onclick=()=>{st.sheetFamily='';paintSheet();};
        sb.append(back,el('strong','',active.family.label+' · '+active.items.length+' 种变体'));
      }
      for (const entry of active ? active.items.map(item=>({family:null,items:[item]})) : families.slice(0,48)) {
        const isGroup = entry.items.length>1;
        const x = entry.items.find(item=>item.id===curId)||entry.items[0];
        const card = el('button', 'p7e-item-card');
        card.type = 'button';
        if(isGroup)card.dataset.armorySheetFamily=entry.family.key;
        card.setAttribute('aria-pressed', String(entry.items.some(item=>item.id===curId)));
        const dot = el('span', 'p7e-dot'); dot.style.background = rarityColor(x.rarity);
        const bd = el('span', 'p7e-item-body');
        bd.append(el('span', 'p7e-item-name', isGroup?entry.family.label+' · '+entry.items.length+' 种':x.name), el('span', 'p7e-item-sub', isGroup?entry.items.slice(0,3).map(item=>item.name).join(' / ')+(entry.items.length>3?' …':''):x.coreLine || x.summary || ''));
        const costs=entry.items.map(item=>item.cost).filter(Number.isFinite);
        const price=costs.length?(Math.min(...costs)===Math.max(...costs)?`${costs[0]}点`:`${Math.min(...costs)}–${Math.max(...costs)}点`):'不限';
        card.append(dot, bd, el('strong', '', price));
        card.onclick = () => { if(isGroup){st.sheetFamily=entry.family.key;paintSheet();}else commitSelect({slot,id:x.id}); };
        sb.append(card);
      }

      const sf = el('div', 'p7e-sheet-foot');
      if (curId) {
        const un = el('button', 'p7e-btn', '卸下');
        un.type = 'button'; un.onclick = () => commitSelect({ slot, id: null });
        sf.append(un);
      }
      const allBtn = el('button', 'p7e-btn p7e-btn-primary', '完整图鉴筛选');
      allBtn.type = 'button';
      allBtn.onclick = () => { st.sheetOpen = false; st.mtab = 'catalog'; st.slot = slot; st.showAll = false; renderLocal(); };
      sf.append(allBtn);
      sheet.append(sh, sb, sf);
      backdrop.append(sheet);
      sheetHost.append(backdrop);
    }

    function renderLocal() {
      btnNl.setAttribute('aria-pressed', String(st.drawer === 'nl'));
      toolCreate.setAttribute('aria-pressed', String(st.drawer === 'create'));
      toolSets.setAttribute('aria-pressed', String(st.drawer === 'sets'));
      toolBag.setAttribute('aria-pressed', String(st.drawer === 'bag'));
      wrap.dataset.mtab = st.mtab;
      for (const c of mtabs.children) {
        const isActive = (c.textContent === '穿戴' && st.mtab === 'slots') || (c.textContent === '图鉴' && st.mtab === 'catalog') || (c.textContent === '对比' && st.mtab === 'detail');
        c.setAttribute('aria-pressed', String(isActive));
      }
      renderDrawer();
      paintSlots();
      paintFilters();
      paintCatalog();
      paintDetail();
      paintSheet();
    }

    wrap.onkeydown = e => {
      if (e.key !== 'Escape') return;
      if (st.sheetOpen) { st.sheetOpen = false; paintSheet(); e.stopPropagation(); }
      else if (st.drawer) { st.drawer = ''; renderLocal(); e.stopPropagation(); }
      else if (st.detailId || st.mtab === 'detail') { closeDetail(); e.stopPropagation(); }
    };

    renderLocal();
  }

  root.BG3ArmoryUI = { mountBudgetControl, renderArmoryPage, V4_ART_SLOTS, forgeDecodeBlueprint, forgeBaseDefinition, weaponFamilyFor, groupCatalogueRows };
  if (typeof module === 'object' && module.exports) module.exports = root.BG3ArmoryUI;
})(typeof globalThis !== 'undefined' ? globalThis : window);
