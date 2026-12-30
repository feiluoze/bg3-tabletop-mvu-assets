/* 《剑湾手札》P7-E.3 特殊能力九大类分类、逐项分解、否定识别与动态估价模块
 * - 完整继承 P7-E.2 九大类与内部 S0–S6 强度档位（玩家界面不暴露内部档位编号）
 * - 修复二：按子句逐项分解多重能力，不再因 matched.length > 0 而漏掉未知能力
 * - 否定与纯外观保护：正确识别“无法飞行”“不免疫魅惑”“看起来在燃烧但无实际火焰伤害”
 * - 条件与共享充能折算：夜晚/月光/致命触发/概率触发/共享次数合理折算；“每次休息”歧义温和澄清
 * - 生效方式三分：穿戴生效（passive）/ 主动使用（active）/ 剧情互动（narrative）
 */
(function (root) {
  'use strict';

  const TAXONOMY_VERSION = 'p7e3-abilities-v2';

  const ABILITY_CATEGORIES = Object.freeze({
    perception: '感知与侦察',
    mobility: '移动与探索',
    survival: '生存与恢复',
    defense: '防御与状态抵抗',
    combat: '战斗与行动机制',
    magic: '法术与魔法能力',
    summon: '召唤与控制',
    social: '生活、社交与经营',
    mythic: '特殊成长与神话能力',
  });

  const TIER_RANGES = Object.freeze({
    S0: [0, 0],
    S1: [5, 15],
    S2: [20, 45],
    S3: [45, 90],
    S4: [90, 180],
    S5: [180, 400],
    S6: [null, null],
  });

  // Canonical Special Ability Registry
  // effectMode: 'passive' (穿戴生效) | 'active' (主动使用) | 'narrative' (剧情互动)
  const ABILITY_REGISTRY = Object.freeze([
    // 1. 感知与侦察 (perception)
    { id: 'truesight', cat: 'perception', tier: 'S4', effectMode: 'passive', label: '真实视觉', baseCost: 110, patterns: [/真实视觉|真视|洞察幻象真容|看穿一切幻术与隐形/u] },
    { id: 'blindsight', cat: 'perception', tier: 'S3', effectMode: 'passive', label: '盲视感知', baseCost: 75, patterns: [/盲视|不靠眼睛感知周围/u] },
    { id: 'superior_darkvision', cat: 'perception', tier: 'S3', effectMode: 'passive', label: '超级黑暗视觉', baseCost: 50, patterns: [/120\s*尺黑暗视觉|超级黑暗视觉|穿透魔法黑暗/u] },
    { id: 'darkvision', cat: 'perception', tier: 'S2', effectMode: 'passive', label: '黑暗视觉', baseCost: 25, patterns: [/黑暗视觉|漆黑洞窟中看清|夜视/u] },
    { id: 'see_invisibility', cat: 'perception', tier: 'S3', effectMode: 'passive', label: '显露隐形', baseCost: 60, patterns: [/显露隐形|发现隐形生物|照破隐身|反隐/u] },
    { id: 'reveal_runes', cat: 'perception', tier: 'S1', effectMode: 'narrative', label: '揭示隐形符文', baseCost: 10, patterns: [/隐形符文|照亮.*符文|微弱魔法痕迹/u] },
    { id: 'mind_reading', cat: 'perception', tier: 'S3', effectMode: 'narrative', label: '读取思维', baseCost: 60, patterns: [/读取思维|读心术|窥探.*想法|洞悉.*念头/u] },
    { id: 'detect_magic', cat: 'perception', tier: 'S2', effectMode: 'active', label: '侦测魔法', baseCost: 25, patterns: [/侦测魔法|察觉.*魔法灵光/u] },
    { id: 'detect_traps_doors', cat: 'perception', tier: 'S2', effectMode: 'passive', label: '陷阱与密门感知', baseCost: 30, patterns: [/陷阱侦测|感知陷阱|密门感知|察觉暗门/u] },
    { id: 'danger_warning', cat: 'perception', tier: 'S3', effectMode: 'passive', label: '危险预警', baseCost: 55, patterns: [/无法被突袭|免于突袭|危险预警/u] },
    { id: 'lie_detection', cat: 'perception', tier: 'S3', effectMode: 'narrative', label: '谎言识别', baseCost: 55, patterns: [/识破谎言|谎言识别|辨别真伪|侦测谎言/u] },
    { id: 'remote_scrying', cat: 'perception', tier: 'S4', effectMode: 'narrative', label: '远程窥探', baseCost: 110, patterns: [/远程窥探|千里眼|魔眼窥视/u] },
    { id: 'soul_track', cat: 'perception', tier: 'S2', effectMode: 'narrative', label: '特定目标追踪与定位', baseCost: 25, patterns: [/灵魂感知|追踪特定生物|感应.*(?:方位|位置|人物)|追踪定位/u] },

    // 2. 移动与探索 (mobility)
    { id: 'plane_shift', cat: 'mobility', tier: 'S5', effectMode: 'active', label: '位面旅行', baseCost: 220, patterns: [/位面旅行|跨位面传送|开启位面裂隙/u] },
    { id: 'long_teleport', cat: 'mobility', tier: 'S5', effectMode: 'active', label: '长距离传送', baseCost: 190, patterns: [/长距离传送|任意门|百里传送/u] },
    { id: 'phase_wall', cat: 'mobility', tier: 'S4', effectMode: 'active', label: '穿墙与虚化通行', baseCost: 140, patterns: [/穿墙|穿透实体墙壁|虚化穿过障碍/u] },
    { id: 'gravity_walk', cat: 'mobility', tier: 'S4', effectMode: 'passive', label: '无视重力行走', baseCost: 110, patterns: [/无视重力.*(?:墙|天花板|行走)|反重力行走/u] },
    { id: 'flight', cat: 'mobility', tier: 'S4', effectMode: 'passive', label: '飞行能力', baseCost: 130, patterns: [/飞行术|飞行速度|飞行能力|持续飞行|永久飞行|获得.*飞行|自由飞翔|升空飞行|轻羽升空|能够飞行/u] },
    { id: 'short_teleport', cat: 'mobility', tier: 'S3', effectMode: 'active', label: '短距离瞬移', baseCost: 50, patterns: [/迷踪步|短距跃迁|影烟跃迁|短距离传送|瞬移至.*尺|传送能力/u] },
    { id: 'spider_climb', cat: 'mobility', tier: 'S3', effectMode: 'passive', label: '蛛行攀壁', baseCost: 55, patterns: [/蛛行|像蜘蛛一样.*墙|在墙(?:壁)?上行走|垂直墙面.*天花板|附着于墙壁和天花板|如蛛爬壁/u] },
    { id: 'climb_assist', cat: 'mobility', tier: 'S2', effectMode: 'passive', label: '攀爬辅助', baseCost: 24, patterns: [/垂直.*岩壁攀爬|自动缠绕固定锚点|攀爬速度/u] },
    { id: 'water_breathing_swim', cat: 'mobility', tier: 'S2', effectMode: 'passive', label: '水下呼吸与游弋', baseCost: 35, patterns: [/水下呼吸|水下自由呼吸/u] },
    { id: 'water_walk', cat: 'mobility', tier: 'S2', effectMode: 'passive', label: '水上行走', baseCost: 35, patterns: [/行走于水面|踏波|水上行走/u] },
    { id: 'feather_fall', cat: 'mobility', tier: 'S2', effectMode: 'passive', label: '常驻缓降免疫坠落', baseCost: 28, patterns: [/坠落时自动缓降|不受坠落伤害|免疫坠落/u] },
    { id: 'ignore_difficult_terrain', cat: 'mobility', tier: 'S2', effectMode: 'passive', label: '无视困难地形', baseCost: 30, patterns: [/不受困难地形减速|无视困难地形/u] },
    { id: 'folding_vessel', cat: 'mobility', tier: 'S3', effectMode: 'active', label: '便携载具变形', baseCost: 50, patterns: [/展开成载人划艇|便携水路载具|折叠船/u] },
    { id: 'swim_speed', cat: 'mobility', tier: 'S1', effectMode: 'passive', label: '游泳速度', baseCost: 12, patterns: [/游泳速度/u] },

    // 3. 生存与恢复 (survival)
    { id: 'resurrection_power', cat: 'survival', tier: 'S5', effectMode: 'active', label: '死亡复活能力', baseCost: 220, patterns: [/复活阵亡|死而复生/u] },
    { id: 'limb_regen', cat: 'survival', tier: 'S4', effectMode: 'passive', label: '肢体与重伤再生', baseCost: 120, patterns: [/肢体再生|断肢重生/u] },
    { id: 'steady_regen', cat: 'survival', tier: 'S4', effectMode: 'passive', label: '持续生命再生', baseCost: 110, patterns: [/每回合自动恢复生命|持续生命再生|月光下.*恢复生命|自动恢复生命/u] },
    { id: 'wound_closure', cat: 'survival', tier: 'S2', effectMode: 'passive', label: '濒死自动稳定与短休强化恢复', baseCost: 38, patterns: [/濒死时自动稳定|濒死自动稳定|生命骰回复量翻倍/u] },
    { id: 'prevent_death', cat: 'survival', tier: 'S3', effectMode: 'passive', label: '防死稳命一次', baseCost: 50, patterns: [/免于直接死亡|降为\s*1\s*点生命而不倒|受到致命攻击.*(?:免死|存活|触发)/u] },
    { id: 'sustenance_free', cat: 'survival', tier: 'S2', effectMode: 'passive', label: '无需饮食睡眠呼吸', baseCost: 30, patterns: [/无需饮食|无需睡眠|无需呼吸/u] },
    { id: 'disease_immune', cat: 'survival', tier: 'S2', effectMode: 'passive', label: '疾病免疫', baseCost: 25, patterns: [/免疫疾病|疾病免疫/u] },
    { id: 'env_adapt', cat: 'survival', tier: 'S1', effectMode: 'passive', label: '环境适应与方向感知', baseCost: 12, patterns: [/抵御严寒|驱散丛林蚊蝇|防潮防寒|提前.*预示暴风雪|指向最近.*方向/u] },
    { id: 'heal_bless_rider', cat: 'survival', tier: 'S2', effectMode: 'passive', label: '治疗附带短暂保护祝福', baseCost: 24, patterns: [/治疗盟友时.*保护祝福/u] },

    // 4. 防御与状态抵抗 (defense)
    { id: 'freedom_of_movement', cat: 'defense', tier: 'S4', effectMode: 'passive', label: '自由行动（免疫魔法麻痹与束缚＋无视困难地形）', baseCost: 115, patterns: [/免疫魔法造成的麻痹与束缚|自由行动|防止麻痹和束缚/u] },
    { id: 'invisibility_power', cat: 'defense', tier: 'S3', effectMode: 'active', label: '隐形能力', baseCost: 65, patterns: [/(?:每天|每日|每长休|每短休|能够|可以|一次|两次|三次|主动|常驻)?(?:隐形术|隐身术|隐形|隐身)/u], exclude: /显露隐形|发现隐形|隐形符文|反隐|看穿.*隐形|照破隐身/u },
    { id: 'anti_crit', cat: 'defense', tier: 'S3', effectMode: 'passive', label: '防止暴击（重击降为普通命中）', baseCost: 55, patterns: [/重击降级为普通命中|免疫暴击|防止暴击/u] },
    { id: 'displacement_blur', cat: 'defense', tier: 'S3', effectMode: 'passive', label: '移位重影干扰受击', baseCost: 55, patterns: [/制造重影干扰|受击劣势/u] },
    { id: 'spell_reflect_absorb', cat: 'defense', tier: 'S4', effectMode: 'active', label: '法术反射或吸收', baseCost: 135, patterns: [/法术反射|反弹法术|法术吸收/u] },
    { id: 'magic_resistance', cat: 'defense', tier: 'S4', effectMode: 'passive', label: '魔法抗性（对抗法术豁免优势）', baseCost: 120, patterns: [/魔法抗性|对抗法术豁免.*优势/u] },
    { id: 'status_immunity_single', cat: 'defense', tier: 'S3', effectMode: 'passive', label: '单一关键状态免疫', baseCost: 50, patterns: [/免疫恐惧|免疫魅惑|免疫麻痹|免疫束缚|免疫石化/u] },
    { id: 'mind_shield', cat: 'defense', tier: 'S2', effectMode: 'passive', label: '心灵防护与反侦测', baseCost: 38, patterns: [/阻隔预言系魔法侦测|无法随意读心|免受常规魔法定位|防止精神入侵|精神结界/u] },
    { id: 'missile_intercept', cat: 'defense', tier: 'S2', effectMode: 'active', label: '反应拦截远程攻击', baseCost: 28, patterns: [/拦截减伤|免疫魔法飞弹|面对远程.*额外提供 \+2 AC/u] },
    { id: 'anti_push', cat: 'defense', tier: 'S1', effectMode: 'passive', label: '防止强制位移', baseCost: 15, patterns: [/减少 10 尺位移|防止强制位移|不易被震退/u] },

    // 5. 战斗与行动机制 (combat)
    { id: 'returning_weapon', cat: 'combat', tier: 'S2', effectMode: 'passive', label: '投掷自动返回', baseCost: 20, patterns: [/自动飞回|飞回持有者|自动返回持有者手中|投出去.*飞回来|投掷.*(?:自动)?返回/u] },
    { id: 'siege_object_crit', cat: 'combat', tier: 'S2', effectMode: 'passive', label: '对构装与物件重击破城', baseCost: 22, patterns: [/构装体.*物件命中时视作重击/u] },
    { id: 'crit_range_expand', cat: 'combat', tier: 'S3', effectMode: 'passive', label: '暴击范围扩大', baseCost: 65, patterns: [/19.?20.*暴击|暴击范围扩大/u] },
    { id: 'vampiric_drain', cat: 'combat', tier: 'S3', effectMode: 'passive', label: '攻击吸血恢复', baseCost: 65, patterns: [/击杀恢复|命中吸血|吸取生命|命中恢复生命|能够吸血|吸血/u] },
    { id: 'auto_counter', cat: 'combat', tier: 'S3', effectMode: 'active', label: '受击反击', baseCost: 55, patterns: [/自动反击|受击反击/u] },
    { id: 'ignore_resistance', cat: 'combat', tier: 'S3', effectMode: 'passive', label: '无视特定抗性', baseCost: 55, patterns: [/无视.*抗性/u] },
    { id: 'bonus_cantrip', cat: 'combat', tier: 'S3', effectMode: 'active', label: '附赠疾施戏法', baseCost: 48, patterns: [/附赠动作施展.*戏法/u] },

    // 6. 法术与魔法能力 (magic)
    { id: 'spell_storing_pool', cat: 'magic', tier: 'S4', effectMode: 'active', label: '法术储存或回充', baseCost: 95, patterns: [/储藏法术|储存法术|释放事先储存的法术|恢复.*3 环及以下法术位/u] },
    { id: 'metamagic_extend', cat: 'magic', tier: 'S3', effectMode: 'active', label: '法术增距/延时/超魔', baseCost: 60, patterns: [/法术持续时间延长|法术距离扩大|法术范围扩大|免材料施法|超魔/u] },

    // 7. 召唤与控制 (summon)
    { id: 'planar_binding_vessel', cat: 'summon', tier: 'S4', effectMode: 'narrative', label: '异界生物收容与封印容器', baseCost: 135, patterns: [/封印异界存在|收容异界|古老封印容器|生物封印|灵魂拘束/u] },
    { id: 'summon_creature', cat: 'summon', tier: 'S4', effectMode: 'active', label: '召唤随从或灵兽', baseCost: 110, patterns: [/召唤.*(?:幽灵狼|灵兽|战狼|元素|亡灵|异界|魔宠|伙伴|灵体)/u] },
    { id: 'mind_dominate', cat: 'summon', tier: 'S4', effectMode: 'active', label: '精神控制或放逐', baseCost: 120, patterns: [/精神控制|支配目标|放逐异界/u] },

    // 8. 生活、社交与经营 (social)
    { id: 'dreamwalk_others', cat: 'social', tier: 'S3', effectMode: 'narrative', label: '潜入他人梦境', baseCost: 65, patterns: [/进入(?:别人|他人).*梦境|潜入.*梦境/u] },
    { id: 'dreamwalk_self', cat: 'social', tier: 'S2', effectMode: 'narrative', label: '梦境引导与交流', baseCost: 32, patterns: [/仅用于自己的梦境|梦境交流|托梦/u] },
    { id: 'spirit_communion', cat: 'social', tier: 'S2', effectMode: 'narrative', label: '灵魂与故人沟通', baseCost: 30, patterns: [/与.*(?:灵魂|先祖|亡魂|死去.*(?:母亲|父亲|亲人|故人)).*(?:交谈|沟通|对话)|通灵对话/u] },
    { id: 'immovable_mechanism', cat: 'social', tier: 'S3', effectMode: 'active', label: '悬停锁死机关能力', baseCost: 48, patterns: [/悬停于空中|最高承重 8000|不动铁棒/u] },
    { id: 'bag_of_holding', cat: 'social', tier: 'S2', effectMode: 'passive', label: '次元空间收纳', baseCost: 40, patterns: [/容纳 500 磅|次元袋|异次元空间收纳|空间储物/u] },
    { id: 'endless_water_personal', cat: 'social', tier: 'S2', effectMode: 'active', label: '个人与小队无限净水（含高压水柱）', baseCost: 35, patterns: [/涌出饮用水或高压水柱|无尽净水|制造净水/u] },
    { id: 'alchemy_jug_personal', cat: 'social', tier: 'S2', effectMode: 'active', label: '每日定量日用液体制造', baseCost: 28, patterns: [/倾倒清水、蜂蜜|炼金魔壶|制造食物/u] },
    { id: 'social_trade_aura', cat: 'social', tier: 'S2', effectMode: 'narrative', label: '社交与商贸增益', baseCost: 25, patterns: [/商业谈判|讨价还价|交易优惠/u] },
    { id: 'alchemy_craft_assist', cat: 'social', tier: 'S2', effectMode: 'narrative', label: '炼金与工艺辅助', baseCost: 24, patterns: [/炼金.*辅助|锻造.*辅助/u] },
    { id: 'glamoured_disguise', cat: 'social', tier: 'S1', effectMode: 'active', label: '服装外观幻化与伪装', baseCost: 12, patterns: [/外观幻化为任意体面服装|稳定伪装|改变外观|伪装变形/u] },
    { id: 'comprehend_lang', cat: 'social', tier: 'S2', effectMode: 'passive', label: '通晓语言与情绪理解', baseCost: 24, patterns: [/通晓语言|理解书面文字|心灵交流/u] },
    { id: 'remote_sending', cat: 'social', tier: 'S2', effectMode: 'active', label: '远距传讯', baseCost: 26, patterns: [/远距传讯|传递最多 25 字简讯/u] },
    { id: 'light_utility', cat: 'social', tier: 'S1', effectMode: 'active', label: '便携魔法照明与生活便利', baseCost: 10, patterns: [/20 尺明亮光照|无烟无热发出温和|无烟小火|自动清洁|维持衣物温度|照亮附近/u] },
    { id: 'guild_token_minor', cat: 'social', tier: 'S1', effectMode: 'narrative', label: '城邦行会轻度便利', baseCost: 6, patterns: [/洽谈小额委托|行会通行/u] },

    // 9. 特殊成长与神话能力 (mythic)
    { id: 'time_fate_nudge', cat: 'mythic', tier: 'S4', effectMode: 'active', label: '时间与命运微调', baseCost: 110, patterns: [/重掷.*检定|预知.*未来|命运干涉|回溯.*秒/u] },
    { id: 'mythic_indestructible', cat: 'mythic', tier: 'S3', effectMode: 'passive', label: '不可摧毁或自我修复', baseCost: 50, patterns: [/不可摧毁|自我修复|灵魂绑定/u] },
    { id: 'mythic_sentient', cat: 'mythic', tier: 'S3', effectMode: 'narrative', label: '独立意识或成长型共鸣', baseCost: 45, patterns: [/独立意识|成长型装备|随我成长|随佩戴者成长|共鸣自身神话道途/u] },
  ]);

  // S6 Super-spec house-rule detectors (NEVER silently priced or dropped!)
  const S6_PATTERNS = Object.freeze([
    { flag: '额外行动（常驻）', rx: /(?:每回合|永久|常驻).*(?:额外动作|多一次动作|多一个动作)|额外攻击次数/u },
    { flag: '无限施法', rx: /无限施法|不耗法术位.*无限|任意次数施法/u },
    { flag: '免专注/多重专注', rx: /(?:免专注|无需专注|同时维持两|多重专注)/u },
    { flag: '无限召唤', rx: /无限召唤|永久随从军团/u },
    { flag: '永久属性/无限成长', rx: /永久.*(?:提升|增加|改变).*属性|无限成长|吞噬.*无限/u },
    { flag: '无限复制/经济循环', rx: /无限复制|无限创造财富|无限生成.*金|足以持续供应(?:城市|军团)/u },
    { flag: '无限复活', rx: /无限复活|永久复活/u },
    { flag: '改写现实与因果', rx: /改写因果|重写现实|操纵时间线/u },
  ]);

  const RESTRICTION_NOTE_RX = /骑乘状态下可单手|火器发射巨响|仅在未穿护甲且未持盾时|诅咒|血契|不可自行卸下|不能在陆地呼吸/u;
  const COSMETIC_ONLY_RX = /纯气质演出|无风自动|飒飒翻飞|家族纹章|烧红的家徽|刻着.*铭文|仅装饰|纯视觉|情绪变色|不附魔|无魔法能力|没有任何魔法|不会产生真实火焰|没有火焰伤害|只是一个剧情道具|不需要实际战斗效果|纯外观|纯装饰|在月光下低语/u;
  const NEGATION_PREFIX_RX = /(?:无法|不能|不会|不可|不免疫|不具备|没有|并无|并非|实际上没有|实际上并无)\s*$/u;
  const PURE_BUILD_NOISE_RX = /^(?:给我|帮我|我想|我要|制作|打造|设计|做|一[把件个副双条枚根柄顶套]|预算|总价|不超过|控制在|点以内|普通|秘银|银质|精钢|黑曜石|黑色|红色|带兜帽的?|外观|武器|护甲|铠甲|披风|斗篷|靴子|戒指|项链|护符|腰带|手套|巨剑|长剑|细剑|匕首|战锤|长弓|链甲|强化\s*\+\d|\+\d|额外造成\s*\d+d\d+|力量(?:最低|至少|固定)\s*\d+|\d+点|\s|[，,。；;、的])+$/u;

  function dynamicMultiplier(meta = {}) {
    let mult = 1.0;
    const mode = meta.activation || 'passive';
    const uses = Number(meta.uses) || 1;

    if (mode === 'long_rest') {
      mult *= meta.isActiveNative ? 1.0 : 0.45;
      if (uses === 2) mult *= 1.6;
      else if (uses >= 3) mult *= 2.2;
    } else if (mode === 'short_rest') {
      mult *= meta.isActiveNative ? 2.0 : 0.75;
    } else if (mode === 'rest_ambiguous') {
      mult *= meta.isActiveNative ? 1.25 : 0.55;
    }

    if (meta.actionCost === 'bonus') mult *= 1.15;
    else if (meta.actionCost === 'free') mult *= 1.35;

    if (meta.requiresConcentration) mult *= 0.85;
    if (meta.conditional) mult *= 0.7;
    if (meta.probabilistic) mult *= 0.65;
    if (meta.sharedPool) mult *= 0.75;
    if (meta.scope === 'party') mult *= 1.6;
    return Math.max(0.25, Number(mult.toFixed(2)));
  }

  function detectUsageMeta(txt) {
    const meta = {
      activation: 'passive',
      uses: 1,
      requiresConcentration: /专注/u.test(txt),
      conditional: /只有夜晚|月光下|仅在夜间|仅在水中|仅.*受到致命/u.test(txt),
      probabilistic: /一定概率|几率|概率触发/u.test(txt),
      ambiguousRest: false,
      scope: /全队|所有盟友/u.test(txt) ? 'party' : 'self',
    };
    if (/每短休|短休恢复|短休后/u.test(txt)) {
      meta.activation = 'short_rest';
    } else if (/每(?:次)?长休|每日|每天|一天能|直到下一次长休/u.test(txt)) {
      meta.activation = 'long_rest';
      if (/(?:2|两|二)\s*次/u.test(txt)) meta.uses = 2;
      else if (/(?:3|三)\s*次/u.test(txt)) meta.uses = 3;
      else meta.uses = 1;
    } else if (/每次休息(?:之后|后)?/u.test(txt)) {
      meta.activation = 'rest_ambiguous';
      meta.ambiguousRest = true;
    }
    if (/附赠动作/u.test(txt)) meta.actionCost = 'bonus';
    return meta;
  }

  /**
   * Split natural-language description into independent capability clauses while keeping
   * cosmetic negation pairs ("看起来在燃烧，实际上没有魔法") intact.
   */
  function splitAbilityClauses(text) {
    const s = String(text || '').trim();
    if (!s) return [];
    // If the entire sentence is explicitly a cosmetic/no-magic statement, keep it as 1 clause
    if (/实际上(?:没有|并无)(?:任何)?(?:魔法|火焰|真实|战斗)|不会产生真实火焰|只是一个剧情道具|不需要实际战斗效果/u.test(s)) {
      return [s];
    }
    return s
      .split(/(?:[，,；;。、]+|(?:\s*(?:以及|并且|同时|外加|另外|再加一个|并能|又能|且能|但)\s*))/u)
      .map(c => c.trim())
      .filter(Boolean);
  }

  function isMatchNegated(clause, rx) {
    const m = rx.exec(clause);
    if (!m) return false;
    const prefix = clause.slice(Math.max(0, m.index - 8), m.index);
    return NEGATION_PREFIX_RX.test(prefix);
  }

  function buildClarifyQuestion(clauseText) {
    if (/梦境/u.test(clauseText)) {
      return {
        clause: clauseText,
        question: '你希望这项梦境能力如何使用？',
        options: [
          { label: '仅用于自己的梦境', mode: 'clarify_ability', abilityId: 'dreamwalk_self', activation: 'passive' },
          { label: '每次长休一次', mode: 'clarify_ability', abilityId: 'dreamwalk_others', activation: 'long_rest', uses: 1 },
          { label: '可进入他人的梦境（常驻）', mode: 'clarify_ability', abilityId: 'dreamwalk_others', activation: 'passive' },
          { label: '自由设定（房规）', mode: 'house_rule' },
        ],
      };
    }
    return {
      clause: clauseText,
      question: `「${clauseText.slice(0, 22)}${clauseText.length > 22 ? '…' : ''}」希望按哪种方式生效？`,
      options: [
        { label: '仅作外观与剧情描述（免费）', mode: 'cosmetic' },
        { label: '每次短暂触发 / 每日一次', mode: 'custom_tier', tierCost: 20, activation: 'long_rest', uses: 1 },
        { label: '持续至长休 / 实用能力', mode: 'custom_tier', tierCost: 35, activation: 'long_rest', uses: 1 },
        { label: '常驻生效（显著优势）', mode: 'custom_tier', tierCost: 60, activation: 'passive' },
        { label: '归入自由房规', mode: 'house_rule' },
      ],
    };
  }

  function analyzeSpecialAbilities(item) {
    const def = item?.definition || item?.armoryDef || {};
    const rule = item?.rule || item?.armoryRule || {};
    const fx = def.effects || {};
    const toList = v => Array.isArray(v) ? v : typeof v === 'string' && v.trim() ? [v.trim()] : [];
    const manualArr = [...new Set([...toList(fx.manual), ...toList(rule.manual), ...toList(item?.manual)])].map(t=>String(t).replace(/(?:名称|名字|命名为|取名为|外观|造型|铭文|来历|背景(?:故事)?|传说)\s*[:：]?[^，,。；;\n]*/gu,' '));
    const actionTexts = (def.actions || []).map(a => `${a.name || ''} ${a.description || ''}`);
    const fullText = [manualArr.join(' '), actionTexts.join(' '), item?.specialText || ''].filter(Boolean).join(' ').trim();

    const matched = [];
    const seenIds = new Set();
    const s6Flags = [];
    const unrecognizedClauses = [];
    const suggestedQuestions = [];
    const isSharedPool = /共享.*(?:次数|充能)|共用.*(?:次数|充能)|总共每日.*次/u.test(fullText);

    // Cosmetic override: explicit "only cosmetic / no real magic" cancels S6 & ability false positives
    const wholeCosmeticOverride = /实际上(?:没有|并无)(?:任何)?(?:魔法|火焰伤害|战斗效果)|不会产生真实火焰|只是一个剧情道具|不需要实际战斗效果/u.test(fullText);

    if (!wholeCosmeticOverride && item?.armoryCategory !== 'consumable_tool') {
      for (const s6 of S6_PATTERNS) {
        if (s6.rx.test(fullText) && !isMatchNegated(fullText, s6.rx)) {
          s6Flags.push(s6.flag);
        }
      }
    }

    // 1. Explicit structured specialAbilities (highest authority — used by one-click clarification & manual editor!)
    const resolvedClauses = new Set();
    for (const sp of item?.specialAbilities || def.specialAbilities || []) {
      if (sp.resolvedClause) resolvedClauses.add(sp.resolvedClause);
      if (sp.mode === 'cosmetic') continue;
      if (sp.mode === 'house_rule') {
        s6Flags.push(sp.label || '玩家指定自由房规能力');
        continue;
      }
      if (sp.mode === 'custom_tier' && Number.isFinite(sp.tierCost)) {
        const cid = sp.id || ('custom_' + matched.length);
        seenIds.add(cid);
        matched.push({
          id: cid,
          cat: sp.cat || 'mythic',
          tier: sp.tierCost >= 60 ? 'S3' : sp.tierCost >= 30 ? 'S2' : 'S1',
          effectMode: sp.activation === 'long_rest' ? 'active' : 'narrative',
          label: sp.label || '自定义特殊能力',
          cost: Math.ceil(sp.tierCost),
          mult: 1,
          source: 'clarified',
        });
        continue;
      }
      const reg = ABILITY_REGISTRY.find(a => a.id === sp.id);
      if (reg && !seenIds.has(reg.id)) {
        seenIds.add(reg.id);
        const mult = dynamicMultiplier({ ...sp, isActiveNative: ['short_teleport', 'remote_sending', 'bonus_cantrip', 'reveal_runes'].includes(reg.id) });
        matched.push({
          id: reg.id,
          cat: reg.cat,
          tier: reg.tier,
          effectMode: sp.activation && sp.activation !== 'passive' ? 'active' : reg.effectMode,
          label: sp.label || reg.label,
          cost: Math.ceil(reg.baseCost * mult),
          mult,
          source: 'structured',
        });
      }
    }

    // 2. Clause-level semantic normalization from manual text (ONLY for non-cosmetic items)
    if (manualArr.length && !wholeCosmeticOverride) {
      let activeMatchedCount = 0;
      for (const rawEntry of manualArr) {
        const clauses = splitAbilityClauses(rawEntry);
        for (const clause of clauses) {
          if (!clause || resolvedClauses.has(clause)) continue;
          if (COSMETIC_ONLY_RX.test(clause) || RESTRICTION_NOTE_RX.test(clause)) continue;
          // Pure negation clauses ("无法飞行", "不能召唤亡灵", "不免疫魅惑") never add abilities
          if (/^(?:无法|不能|不会|不可|不免疫|没有|并无)/u.test(clause)) continue;

          const usageMeta = detectUsageMeta(clause);
          let clauseMatchedAny = false;

          // Check S6 inside this clause so we don't also flag it as unrecognized
          if (S6_PATTERNS.some(s6 => s6.rx.test(clause) && !isMatchNegated(clause, s6.rx))) {
            clauseMatchedAny = true;
          }

          for (const reg of ABILITY_REGISTRY) {
            if (seenIds.has(reg.id)) {
              if (reg.patterns.some(rx => rx.test(clause))) clauseMatchedAny = true;
              continue;
            }
            if (reg.exclude && reg.exclude.test(clause)) continue;
            if (def.actions?.length && reg.patterns.some(rx => rx.test(actionTexts.join(' ')))) {
              if (reg.patterns.some(rx => rx.test(clause))) clauseMatchedAny = true;
              continue;
            }
            const hitRx = reg.patterns.find(rx => rx.test(clause));
            if (hitRx && !isMatchNegated(clause, hitRx)) {
              clauseMatchedAny = true;
              if (reg.id === 'ignore_difficult_terrain' && seenIds.has('freedom_of_movement')) continue;
              if (reg.id === 'climb_assist' && (seenIds.has('spider_climb') || seenIds.has('gravity_walk'))) continue;
              if (reg.id === 'spider_climb' && seenIds.has('gravity_walk')) continue;
              seenIds.add(reg.id);
              const isActiveOnly = ['short_teleport', 'remote_sending', 'bonus_cantrip', 'reveal_runes'].includes(reg.id);
              const isActiveUse = usageMeta.activation !== 'passive' || isActiveOnly;
              if (isActiveUse) activeMatchedCount++;
              const mult = dynamicMultiplier({
                ...usageMeta,
                isActiveNative: isActiveOnly,
                sharedPool: isSharedPool && isActiveUse && activeMatchedCount >= 2,
              });
              const freqTag = usageMeta.activation === 'long_rest' ? `（${usageMeta.uses}次/长休）` : usageMeta.activation === 'short_rest' ? '（短休恢复）' : usageMeta.ambiguousRest ? '（每次休息·待确认长/短休）' : '';
              matched.push({
                id: reg.id,
                cat: reg.cat,
                tier: reg.tier,
                effectMode: isActiveUse ? 'active' : reg.effectMode,
                label: `${reg.label}${freqTag}`,
                cost: Math.ceil(reg.baseCost * mult),
                mult,
                source: 'semantic',activation:usageMeta.activation,uses:usageMeta.uses,
                clause,
              });
            }
          }

          // Ambiguous "每次休息" clarification
          if (usageMeta.ambiguousRest && clauseMatchedAny) {
            suggestedQuestions.push({
              clause,
              question: '“每次休息”是指长休还是短休恢复？',
              options: [
                { label: '每次长休恢复', mode: 'set_rest', rest: 'long_rest' },
                { label: '每次短休恢复', mode: 'set_rest', rest: 'short_rest' },
              ],
            });
          }

          // If THIS specific clause wasn't recognized and isn't pure template/stat noise, flag it!
          if (!clauseMatchedAny && !item?.isBaseline && clause.length >= 4 && !PURE_BUILD_NOISE_RX.test(clause)) {
            // Skip clauses that only describe already-structured stats/damage/budget
            if (!/^(?:强化\s*\+\d|\+\d|命中\s*\+\d|护甲|AC|力量|敏捷|体质|智力|感知|魅力|额外|附加|预算|总价|保留|把这|改成|改为|换成)/u.test(clause)) {
              unrecognizedClauses.push(clause);
              suggestedQuestions.push(buildClarifyQuestion(clause));
            }
          }
        }
      }

      // Post-pass parent-subsumes-child deduplication
      if (seenIds.has('freedom_of_movement')) {
        const idx = matched.findIndex(m => m.id === 'ignore_difficult_terrain');
        if (idx >= 0) matched.splice(idx, 1);
      }
      if (seenIds.has('gravity_walk')) {
        for (const sub of ['spider_climb', 'climb_assist']) {
          const idx = matched.findIndex(m => m.id === sub);
          if (idx >= 0) matched.splice(idx, 1);
        }
      }
      if (seenIds.has('dreamwalk_others')) {
        const idx = matched.findIndex(m => m.id === 'dreamwalk_self');
        if (idx >= 0) matched.splice(idx, 1);
      }
    }

    const unrecognizedText = unrecognizedClauses.length ? unrecognizedClauses.join('；') : null;
    return {
      pending: matched.filter(m=>m.source==='semantic'),
      matched: matched.filter(m=>m.source!=='semantic'),
      s6Flags: [...new Set(s6Flags)],
      unrecognizedClauses,
      unrecognizedText,
      suggestedQuestions,
    };
  }

  /**
   * Player-facing 3-tier effect classification:
   * - passive: 穿戴生效
   * - active: 主动使用
   * - narrative: 剧情互动
   */
  function classifyItemEffects(item, pricingObj) {
    const def = item?.definition || item?.armoryDef || {};
    const rule = item?.rule || item?.armoryRule || {};
    const fx = def.effects || {};
    const passive = [];
    const active = [];
    const narrative = [];

    if (def.dice || rule.dice) passive.push(`基础武器伤害 ${def.dice || rule.dice} ${def.kind || rule.kind || ''}`.trim());
    if (def.armorBase) passive.push(`护甲等级基准 ${def.armorBase}${def.dexCap === 0 ? '' : def.dexCap === 2 ? '+敏(上限2)' : '+敏'}`);
    if (def.shieldAC) passive.push(`盾牌护甲 +${def.shieldAC}`);
    const enh = Number(def.enhancement || rule.bonus || 0);
    if (enh > 0) passive.push(`强化 +${enh}`);
    for (const ex of [...(rule.extra ? [rule.extra] : []), ...(Array.isArray(fx.extra) ? fx.extra : [])]) {
      if (!passive.some(p => p.includes(ex))) passive.push(`额外伤害 ${ex}`);
    }
    for (const [k, v] of Object.entries(fx.fixed || {})) passive.push(`${k}最低 ${v}`);
    for (const [k, v] of Object.entries(fx.ability || {})) if (v) passive.push(`${k} +${v}`);
    if (Number(fx.ac) > 0) passive.push(`护甲等级 +${fx.ac}`);
    if (Number(fx.allSaves) > 0) passive.push(`全部豁免 +${fx.allSaves}`);
    if (Number(fx.spellAttack) > 0) passive.push(`法术攻击 +${fx.spellAttack}`);
    if (Number(fx.spellDC) > 0) passive.push(`法术豁免 DC +${fx.spellDC}`);
    if (Number(fx.maxHp) > 0) passive.push(`生命上限 +${fx.maxHp}`);
    if (Number(fx.initiative) > 0) passive.push(`先攻 +${fx.initiative}`);
    if ((fx.resistances || []).length) passive.push(`抗性：${fx.resistances.join('、')}`);

    for (const act of def.actions || []) {
      active.push(`${act.name}（${act.max || 1}次/${act.recovery || '长休'}）`);
    }
    if (rule.active) active.push(`主动「${rule.active}」`);
    if (item?.armoryCategory === 'consumable_tool' && (rule.heal || rule.buff || rule.spell)) {
      active.push(rule.heal ? `使用恢复 ${rule.heal}` : rule.buff ? `使用获得「${rule.buff}」` : `施放「${rule.spell}」`);
    }

    const sp = analyzeSpecialAbilities(item);
    for (const m of sp.matched) {
      if (m.effectMode === 'active') active.push(m.label);
      else if (m.effectMode === 'narrative') narrative.push(m.label);
      else passive.push(m.label);
    }
    for (const u of sp.unrecognizedClauses) narrative.push(`待确认：${u}`);
    for (const f of sp.s6Flags) narrative.push(`自由房规：${f}`);

    return {
      passive: [...new Set(passive)],
      active: [...new Set(active)],
      narrative: [...new Set(narrative)],
    };
  }

  function priceActiveAction(act) {
    const desc = `${act.name || ''} ${act.description || ''}`;
    const max = Math.max(1, Number(act.max) || 1);
    const rec = act.recovery || '长休';
    const freqMult = rec === '短休' ? 2.0 : max >= 3 ? 2.2 : max === 2 ? 1.6 : 1.0;

    if (act.mode === '治疗' && act.amount > 0) {
      return { label: `主动「${act.name}」（${max}次/${rec}）`, cost: Math.round(Math.max(10, act.amount * 1.2) * freqMult) };
    }
    if (/隐形符文|揭示.*符文|光亮|传讯|共鸣/.test(desc)) {
      return { label: `主动「${act.name}」（${max}次/${rec}）`, cost: Math.round(10 * freqMult) };
    }
    if (/飞行|升空/.test(desc)) {
      return { label: `主动「${act.name}」（${max}次/${rec}）`, cost: Math.round(45 * freqMult) };
    }
    if (/真视|预储法术|法术位/.test(desc)) {
      return { label: `主动「${act.name}」（${max}次/${rec}）`, cost: Math.round(45 * freqMult) };
    }
    if (/迷踪步|瞬移|影烟跃迁|隐形|隐身/.test(desc)) {
      return { label: `主动「${act.name}」（${max}次/${rec}）`, cost: Math.round(25 * freqMult) };
    }
    if (/戏法/.test(desc)) {
      return { label: `主动「${act.name}」（${max}次/${rec}）`, cost: Math.round(18 * freqMult) };
    }
    if (/飞弹|光束|冲击|裁断|疾步/.test(desc)) {
      return { label: `主动「${act.name}」（${max}次/${rec}）`, cost: Math.round(15 * freqMult) };
    }
    return { label: `主动「${act.name}」（${max}次/${rec}）`, cost: Math.round(18 * freqMult) };
  }

  const API = {
    TAXONOMY_VERSION,
    ABILITY_CATEGORIES,
    TIER_RANGES,
    ABILITY_REGISTRY,
    dynamicMultiplier,
    splitAbilityClauses,
    analyzeSpecialAbilities,
    classifyItemEffects,
    priceActiveAction,
  };

  root.BG3ArmoryAbilities = API;
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : window);
