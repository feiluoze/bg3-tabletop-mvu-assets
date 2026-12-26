/* BG3 WD4.1 Official UI Visual Design System — Bold Fantasy SVG Emblems, Art Focal Points & 9 Mythic Path Identities */
;(function (root) {
  'use strict';

  const ICONS = Object.freeze({
    // Bold 20px navigation & module emblems (filled accent + crisp stroke, easily distinguishable)
    compass: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><circle cx="12" cy="12" r="9.5" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.8"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.4" fill="#12161e"/></svg>',
    hero: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M12 2.5L4.5 6v5.8c0 5.1 3.3 8.9 7.5 10.2 4.2-1.3 7.5-5.1 7.5-10.2V6L12 2.5z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="9.4" r="2.4" fill="currentColor"/><path d="M8.5 15.6c.8-1.9 2.1-2.8 3.5-2.8s2.7.9 3.5 2.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M14.5 4.5l5 5-9.8 9.8-5.2.7.7-5.2L14.5 4.5z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M13 6l5 5M4.5 19.5l3-3M16.5 2.5l5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    spell: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M12 2.2l2.3 5.9 6.2 1.6-4.7 4.2 1.1 6.3L12 17.2l-4.9 3 1.1-6.3-4.7-4.2 6.2-1.6L12 2.2z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    party: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><circle cx="9" cy="8.5" r="3" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.8"/><circle cx="16.5" cy="9.5" r="2.3" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 19.5c.6-3.4 2.7-5 5.5-5s4.9 1.6 5.5 5M14.5 19.5c.4-2.4 1.8-3.6 3.7-3.6 1.2 0 2.3.7 2.8 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    battle: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M5 19L19 5M14.5 4.5H19.5V9.5M19 19L5 5M9.5 4.5H4.5V9.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    home: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M3 11L12 3.2 21 11v9.5H3V11z" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 20.5v-6h5v6" fill="currentColor" fill-opacity=".35" stroke="currentColor" stroke-width="1.7"/></svg>',
    castle: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M4 20V8h3V5h3v3h4V5h3v3h3v12H4z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 20v-5a2 2 0 0 1 4 0v5" fill="currentColor" fill-opacity=".35" stroke="currentColor" stroke-width="1.6"/></svg>',
    banner: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M5.5 3v18M5.5 4.2h13l-2.6 4.4 2.6 4.4h-13" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    troops: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M12 2.5L4.5 6.2v5.4c0 4.9 3.2 8.7 7.5 10 4.3-1.3 7.5-5.1 7.5-10V6.2L12 2.5z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.8"/><path d="M12 6.5v10M8.5 10h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    crown: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M3.5 18.5L2.5 7.5l5.2 4 4.3-6 4.3 6 5.2-4-1 11H3.5z" fill="currentColor" fill-opacity=".24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    map: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><polygon points="3 6.2 9 3.5 15 6.2 21 3.5 21 17.8 15 20.5 9 17.8 3 20.5" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><line x1="9" y1="3.5" x2="9" y2="17.8" stroke="currentColor" stroke-width="1.6"/><line x1="15" y1="6.2" x2="15" y2="20.5" stroke="currentColor" stroke-width="1.6"/></svg>',
    mythic: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><polygon points="12 2 14.9 8.9 22 12 14.9 15.1 12 22 9.1 15.1 2 12 9.1 8.9" fill="currentColor" fill-opacity=".26" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    settings: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><circle cx="12" cy="12" r="3.4" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2.4M12 19.1v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    spark: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.7"/></svg>',
    workshop: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M4 13h16l-2.5 4.5H6.5L4 13zM7 17.5v3h10v-3M14.5 4l3.5 3.5-4.5 4.5-3.5-3.5L14.5 4z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M20 11a8 8 0 1 0 2 5.3M20 4v7h-7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    rest: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M12 3.5c-1.5 3.2-4.8 5.2-4.8 9.2a4.8 4.8 0 0 0 9.6 0c0-4-3.3-6-4.8-9.2z" fill="currentColor" fill-opacity=".26" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M5 20.5h14" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',

    // Facility & Place Category Emblems (bold, clear silhouettes)
    facBed: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M3 17V9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8M3 13h18M5 17v2.5M19 17v2.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><rect x="6" y="9" width="5" height="2.6" rx="1" fill="currentColor" fill-opacity=".4"/></svg>',
    facAlchemy: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M9 3h6M10 3v5.2L5.2 17a2.5 2.5 0 0 0 2.2 3.7h9.2a2.5 2.5 0 0 0 2.2-3.7L14 8.2V3" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7.5 15h9" stroke="currentColor" stroke-width="1.6"/></svg>',
    facForge: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M4 11h16v3.2a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V11zM8 18.2l-1 3h10l-1-3M10 4l4 4" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    facVault: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><rect x="3.5" y="5" width="17" height="14" rx="2.5" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.8"/><path d="M12 9v6M9 12h6" stroke="currentColor" stroke-width="1.4"/></svg>',
    facStore: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M3.5 8l8.5-4.5L20.5 8v8.5L12 21l-8.5-4.5V8z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3.5 8l8.5 4.5L20.5 8M12 12.5V21" stroke="currentColor" stroke-width="1.6"/></svg>',
    facShop: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M3 10l1.8-6h14.4L21 10M4.5 10v10h15V10M9.5 20v-6h5v6" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    facHerb: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M12 21V9M12 14c-4.5 0-7-2.8-7-7 4.2 0 7 2.5 7 7zM12 11c4.5 0 7-2.8 7-7-4.2 0-7 2.5-7 7z" fill="currentColor" fill-opacity=".24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    facBook: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 21V5.5z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.8"/><path d="M8 7.5h8M8 11.5h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    facTower: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M7 20L8.5 8h7L17 20H7zM6 8V4h3v2h2V4h2v2h2V4h3v4H6z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',

    // Atlas Pin Icons
    pinTavern: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M5 7h10v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V7zM15 9h2.2a2.2 2.2 0 0 1 0 4.4H15" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.8"/></svg>',
    pinShop: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M4 9l1.8-5h12.4L20 9v10H4V9z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.8"/></svg>',
    pinTemple: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M3 10l9-6 9 6M5 10v9M10 10v9M14 10v9M19 10v9M3 19h18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    pinGate: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M4 20V8a8 8 0 0 1 16 0v12M9 20v-7a3 3 0 0 1 6 0v7" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.8"/></svg>',
    pinGuild: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M12 3l8 3.5v5.5c0 4.8-3.2 8.2-8 9.8-4.8-1.6-8-5-8-9.8V6.5L12 3z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.8"/></svg>',
    pinHome: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M3 11l9-7 9 7v9H3v-9z" fill="currentColor" fill-opacity=".26" stroke="currentColor" stroke-width="1.8"/></svg>',
    pinQuest: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><polygon points="12 3 14.8 9.2 21 12 14.8 14.8 12 21 9.2 14.8 3 12 9.2 9.2" fill="currentColor" fill-opacity=".26" stroke="currentColor" stroke-width="1.7"/></svg>',

    // 9 Distinct Mythic Path Emblems (28px crests)
    mp_celestial: '<svg viewBox="0 0 28 28" width="28" height="28" fill="none"><circle cx="14" cy="14" r="5" fill="currentColor" fill-opacity=".35" stroke="currentColor" stroke-width="1.8"/><path d="M14 2v4.5M14 21.5V26M2 14h4.5M21.5 14H26M5.5 5.5l3.2 3.2M19.3 19.3l3.2 3.2M22.5 5.5l-3.2 3.2M8.7 19.3l-3.2 3.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    mp_wilds: '<svg viewBox="0 0 28 28" width="28" height="28" fill="none"><path d="M14 24V11M14 14c-6 0-9.5-3.5-9.5-9.5 6 0 9.5 3.5 9.5 9.5zM14 11.5c6 0 9.5-3.5 9.5-9.5-6 0-9.5 3.5-9.5 9.5zM8 24h12" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    mp_infernal: '<svg viewBox="0 0 28 28" width="28" height="28" fill="none"><polygon points="14 2.5 23 9.5 19.5 23.5 8.5 23.5 5 9.5" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M14 7v12M9.5 12.5h9" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    mp_dragon: '<svg viewBox="0 0 28 28" width="28" height="28" fill="none"><path d="M4 20l2-11 5 4.5 3-8.5 3 8.5 5-4.5 2 11H4z" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="14" cy="16" r="2" fill="currentColor"/></svg>',
    mp_death: '<svg viewBox="0 0 28 28" width="28" height="28" fill="none"><path d="M14 3l7 6v9l-7 7-7-7V9l7-6z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.8"/><circle cx="14" cy="13" r="3" fill="currentColor" fill-opacity=".6"/></svg>',
    mp_trickster: '<svg viewBox="0 0 28 28" width="28" height="28" fill="none"><path d="M4 9c3.5-3 7-3 10 0 3-3 6.5-3 10 0-1 8-4.5 13-10 15C8.5 22 5 17 4 9z" fill="currentColor" fill-opacity=".24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="10.2" cy="13" r="1.4" fill="currentColor"/><circle cx="17.8" cy="13" r="1.4" fill="currentColor"/></svg>',
    mp_abyss: '<svg viewBox="0 0 28 28" width="28" height="28" fill="none"><path d="M14 2l4 7 7-1-5 6 4 9-10-4-10 4 4-9-5-6 7 1 4-7z" fill="currentColor" fill-opacity=".26" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    mp_legend: '<svg viewBox="0 0 28 28" width="28" height="28" fill="none"><path d="M14 2.5L5 6.8v6.5c0 6 4 10.2 9 12.2 5-2 9-6.2 9-12.2V6.8L14 2.5z" fill="currentColor" fill-opacity=".24" stroke="currentColor" stroke-width="1.8"/><polygon points="14 8 15.8 12.2 20 12.7 16.8 15.6 17.7 19.8 14 17.6 10.3 19.8 11.2 15.6 8 12.7 12.2 12.2" fill="currentColor"/></svg>',
    mp_azata: '<svg viewBox="0 0 28 28" width="28" height="28" fill="none"><path d="M14 3l3.2 7.8L25 14l-7.8 3.2L14 25l-3.2-7.8L3 14l7.8-3.2L14 3z" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.8"/></svg>'
  });

  // Visually verified focal points for every real bundled artwork
  const ART_FOCUS = Object.freeze({
    residence: { x: 55, y: 42 },
    castle: { x: 58, y: 36 },
    celestial: { x: 50, y: 36 },
    celestial_ascendant: { x: 50, y: 36 },
    primal_wilds: { x: 50, y: 44 },
    infernal_pactlord: { x: 50, y: 38 },
    true_dragon_incarnation: { x: 50, y: 60 },
    immortal_lich: { x: 50, y: 35 },
    master_of_death: { x: 50, y: 35 },
    trickster: { x: 50, y: 42 },
    lord_of_the_abyss: { x: 50, y: 34 },
    abyssal_lord: { x: 50, y: 34 },
    legendary_mortal: { x: 58, y: 36 },
    mortal_legend: { x: 58, y: 36 }
  });

  const MYTHIC_THEMES = Object.freeze({
    celestial_ascendant: { name: '天界飞升', realm: '天界圣域', accent: '#f7e5b0', glow: 'rgba(247,229,176,.22)', emblem: 'mp_celestial', art: 'art/celestial.webp', resource: '圣光威能' },
    primal_wilds: { name: '原初荒野', realm: '荒野浮庭', accent: '#8be0a4', glow: 'rgba(139,224,164,.22)', emblem: 'mp_wilds', art: 'art/p2/wilderness-5.webp', resource: '自然精魄' },
    infernal_pactlord: { name: '地狱契约主', realm: '炼狱宫殿', accent: '#f07b67', glow: 'rgba(240,123,103,.24)', emblem: 'mp_infernal', art: 'art/p2/infernal-4.webp', resource: '契约律印' },
    true_dragon_incarnation: { name: '真龙化身', realm: '龙巢与宝库', accent: '#f0c97e', glow: 'rgba(240,201,126,.24)', emblem: 'mp_dragon', art: 'art/p2/dragon-platinum-awakened.webp', resource: '龙威吐息' },
    immortal_lich: { name: '终焉之主', realm: '苍白冥河', accent: '#8adbe6', glow: 'rgba(138,219,230,.24)', emblem: 'mp_death', art: 'art/p2/death-ossuary.jpg', resource: '魂火余烬' },
    master_of_death: { name: '终焉之主', realm: '苍白冥河', accent: '#8adbe6', glow: 'rgba(138,219,230,.24)', emblem: 'mp_death', art: 'art/p2/death-ossuary.jpg', resource: '魂火余烬' },
    trickster: { name: '诡计大师', realm: '世界尽头的酒馆', accent: '#d2a8ff', glow: 'rgba(210,168,255,.24)', emblem: 'mp_trickster', art: 'art/p2/trickster-3.jpg', resource: '命运戏法' },
    lord_of_the_abyss: { name: '深渊魔君', realm: '深渊领地', accent: '#ff7082', glow: 'rgba(255,112,130,.26)', emblem: 'mp_abyss', art: 'art/p2/abyss-domain.webp', resource: '深渊怒潮' },
    abyssal_lord: { name: '深渊魔君', realm: '深渊领地', accent: '#ff7082', glow: 'rgba(255,112,130,.26)', emblem: 'mp_abyss', art: 'art/p2/abyss-domain.webp', resource: '深渊怒潮' },
    legendary_mortal: { name: '凡人传奇', realm: '凡人传奇领域', accent: '#9cc6f8', glow: 'rgba(156,198,248,.22)', emblem: 'mp_legend', art: 'art/p3/castle.webp', resource: '传奇意志' },
    mortal_legend: { name: '凡人传奇', realm: '凡人传奇领域', accent: '#9cc6f8', glow: 'rgba(156,198,248,.22)', emblem: 'mp_legend', art: 'art/p3/castle.webp', resource: '传奇意志' },
    azata: { name: '自由灵翼', realm: '星海乐土', accent: '#96d8ff', glow: 'rgba(150,216,255,.22)', emblem: 'mp_azata', art: 'art/celestial.webp', resource: '自由咏叹' }
  });

  function classifyPlaceIcon(place) {
    const s = [place?.name, place?.desc, place?.t, ...(place?.services || [])].filter(Boolean).join(' ');
    if (/酒馆|旅店|茶廊|酒家|酒肆|客栈/.test(s)) return 'pinTavern';
    if (/神殿|月之殿|奇迹|巧手|幸运之塔|教堂|墓|死者之城/.test(s)) return 'pinTemple';
    if (/城门|南门|北门|海港|栈桥|渡口|灯塔|码头/.test(s)) return 'pinGate';
    if (/书店|书龙|木工|锻炉|草药|杂货|商行|药房|市场|钱庄|工坊|商铺/.test(s)) return 'pinShop';
    if (/堡|宫|黑杖|行会|巡卫|议会|侦探|公证/.test(s)) return 'pinGuild';
    if (/宅|庄园|联排|私宅|据点|家/.test(s)) return 'pinHome';
    return 'pinQuest';
  }

  function classifyFacilityIcon(b) {
    const k = String(b?.key || b?.type || '').toLowerCase();
    const f = Array.isArray(b?.functions) ? b.functions.join(' ') : '';
    const s = [k, f, b?.name, b?.purpose].filter(Boolean).join(' ');
    if (k === 'sanctum' || k === 'relics' || k === 'seals' || k === 'cloud_garden') return 'mythic';
    if (k === 'keep' || /领主大厅|城堡|要塞/.test(s)) return 'castle';
    if (k === 'tower' || /瞭望塔|哨塔|城楼/.test(s)) return 'facTower';
    if (/alchemy|炼金|药房|魔药/.test(s)) return 'facAlchemy';
    if (/forge|锻造|铁匠|熔炉|铁砧/.test(s)) return 'facForge';
    if (/vault|金库|账房|钱箱/.test(s)) return 'facVault';
    if (/store|仓储|库房|货仓/.test(s)) return 'facStore';
    if (/shop|店铺|商铺|铺面|货栈/.test(s)) return 'facShop';
    if (/herb|garden|药草|庭园|花庭/.test(s)) return 'facHerb';
    if (/study|gallery|书房|藏书|陈列|图书馆/.test(s)) return 'facBook';
    if (/bed|home|客房|卧室|住处|寝室|宅/.test(s)) return 'facBed';
    return 'home';
  }

  function facilityIconHtml(b) {
    return ICONS[classifyFacilityIcon(b)] || ICONS.home;
  }

  function mythicMeta(pathId) {
    return MYTHIC_THEMES[pathId] || null;
  }

  function focalOf(themeOrPath) {
    return ART_FOCUS[themeOrPath] || { x: 50, y: 42 };
  }

  const api = Object.freeze({
    ICONS,
    ART_FOCUS,
    MYTHIC_THEMES,
    classifyPlaceIcon,
    classifyFacilityIcon,
    facilityIconHtml,
    mythicMeta,
    focalOf
  });
  root.BG3DesignWD41 = api;
  root.BG3DesignWD4 = api; // Seamless backwards compatibility

  // Auto-sync SillyTavern TH-message iframe height so Opening Wizard & Status HUD never clip to a tiny strip!
  try {
    const fe = typeof window !== 'undefined' ? window.frameElement : null;
    if (fe && /^TH-message/i.test(fe.id || '') && typeof ResizeObserver === 'function') {
      const syncH = () => {
        try {
          const isCollapsedArchive = document.body?.children.length <= 2 && !!document.querySelector('details:not([open])') && !document.querySelector('#opening-wizard, #setup:not([hidden])');
          const rawH = Math.ceil(document.documentElement.scrollHeight || document.body?.scrollHeight || 0);
          const minH = isCollapsedArchive ? 48 : 320;
          const h = Math.max(minH, Math.min(2600, rawH + 16));
          fe.style.minHeight = minH + 'px';
          fe.style.height = h + 'px';
        } catch {}
      };
      const ro = new ResizeObserver(syncH);
      if (document.body) ro.observe(document.body);
      if (document.documentElement) ro.observe(document.documentElement);
      window.addEventListener('load', syncH);
      setTimeout(syncH, 120);
      setTimeout(syncH, 600);
    }
  } catch {}
})(typeof globalThis !== 'undefined' ? globalThis : window);
/* 《剑湾手札》WD4 全局奇幻手札视觉系统 (BG3DesignWD4)
 * 统一原创 SVG 图标库、九条神话道途专属视觉主题、玩家化自然中文文案映射。
 */
;(function (root) {
  'use strict';

  const SVG = (d, vb = '0 0 24 24') =>
    `<svg viewBox="${vb}" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  const ICONS = Object.freeze({
    compass: SVG('<circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8" fill="currentColor" fill-opacity="0.22"/>'),
    map: SVG('<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>'),
    hero: SVG('<path d="M12 3l6 4v5c0 4.5-2.7 7.6-6 9-3.3-1.4-6-4.5-6-9V7l6-4z"/><circle cx="12" cy="10" r="2.2"/>'),
    spell: SVG('<path d="M12 3l2.1 5.4L19.5 10l-5.4 2.1L12 17.5l-2.1-5.4L4.5 10l5.4-1.6L12 3z"/><path d="M18 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z"/>'),
    gear: SVG('<path d="M14.5 4l5.5 5.5-9.5 9.5H5v-5.5L14.5 4z"/><path d="M12 6.5l5.5 5.5"/><path d="M4 20h16"/>'),
    bag: SVG('<path d="M6 8h12l1.5 12H4.5L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><line x1="9" y1="13" x2="15" y2="13"/>'),
    home: SVG('<path d="M3 10.5L12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.5 20v-5.5h5V20"/>'),
    banner: SVG('<path d="M5 3v18"/><path d="M5 4h12l-2.5 4.5L17 13H5"/>'),
    mythic: SVG('<polygon points="12 2 14.9 8.6 22 9.3 16.6 14 18.2 21 12 17.3 5.8 21 7.4 14 2 9.3 9.1 8.6 12 2"/>'),
    settings: SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1z"/>'),
    spark: SVG('<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/>'),
    workshop: SVG('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.2 2.2-2.6-.6-.6-2.6 2.4-2z"/>'),
    refresh: SVG('<path d="M21 12a9 9 0 1 1-2.6-6.4"/><polyline points="21 3 21 9 15 9"/>'),
    coin: SVG('<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10.5c0-1 1.1-1.7 2.5-1.7s2.5.7 2.5 1.7-1.1 1.5-2.5 1.7-2.5.7-2.5 1.8 1.1 1.7 2.5 1.7 2.5-.7 2.5-1.7"/>'),
    heart: SVG('<path d="M12 20s-7-4.4-9-8.6C1.6 8.3 3.7 5 7 5c1.9 0 3.6 1 5 2.7C13.4 6 15.1 5 17 5c3.3 0 5.4 3.3 4 6.4-2 4.2-9 8.6-9 8.6z"/>'),
    bookmark: SVG('<path d="M6 4h12v17l-6-4-6 4V4z"/>'),
    pinGate: SVG('<path d="M4 20V8l4-3h8l4 3v12"/><path d="M9 20v-7a3 3 0 0 1 6 0v7"/>'),
    pinTavern: SVG('<path d="M6 6h9v10a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V6z"/><path d="M15 8h2.5a2 2 0 0 1 0 4H15"/><path d="M7 6c0-1.5 1.5-2.5 3.5-2.5S14 4.5 14 6"/>'),
    pinShop: SVG('<path d="M4 9l2-4h12l2 4"/><path d="M5 9v10h14V9"/><path d="M9 19v-5h6v5"/>'),
    pinTemple: SVG('<path d="M12 3l8 4v2H4V7l8-4z"/><path d="M6 9v9M10 9v9M14 9v9M18 9v9M3 18h18"/>'),
    pinEstate: SVG('<path d="M3 11l9-7 9 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>'),
    pinGuild: SVG('<path d="M12 3l7 3v5c0 4.8-3 8.2-7 10-4-1.8-7-5.2-7-10V6l7-3z"/>'),
    pinQuest: SVG('<circle cx="12" cy="12" r="8"/><path d="M12 8v5"/><circle cx="12" cy="16.2" r="0.6" fill="currentColor"/>')
  });

  // 9 Mythic Paths Signature Visual Themes (harmonized inside the global dark-fantasy journal language)
  const MYTHIC_THEMES = Object.freeze({
    celestial_ascendant: { id: 'celestial_ascendant', name: '天界飞升', realm: '天界圣域', accent: '#f3d284', edge: '#d8b058', surface: '#252117', ink: '#fff6dc', art: 'art/p2/angel-1.webp', crest: '太阳羽翼圣徽' },
    primal_wilds: { id: 'primal_wilds', name: '原初荒野', realm: '荒野浮庭', accent: '#7bd298', edge: '#4fa36b', surface: '#14241c', ink: '#e7f8ec', art: 'art/p2/wilderness-1.webp', crest: '古树鹿角纹章' },
    infernal_pactlord: { id: 'infernal_pactlord', name: '地狱契约主', realm: '九狱府邸', accent: '#e67862', edge: '#b53f2f', surface: '#291513', ink: '#ffe8e2', art: 'art/p2/infernal-1.webp', crest: '律法赤印' },
    trickster: { id: 'trickster', name: '诡计大师', realm: '千面剧场', accent: '#c99ef3', edge: '#8b5ec4', surface: '#20162b', ink: '#f3e8ff', art: 'art/p2/trickster-1.webp', crest: '金饰双面假面' },
    lord_of_the_abyss: { id: 'lord_of_the_abyss', name: '深渊魔君', realm: '深渊领地', accent: '#ee6f82', edge: '#a6263c', surface: '#261117', ink: '#ffe5ea', art: 'art/p2/abyss-domain.webp', crest: '裂渊黑铁冠' },
    endless_hive: { id: 'endless_hive', name: '万虫母巢', realm: '深林母巢', accent: '#a8d166', edge: '#6f9634', surface: '#1a2312', ink: '#f0f8e2', art: 'art/p2/wilderness-3.webp', crest: '甲壳蜂巢印' },
    true_dragon_incarnation: { id: 'true_dragon_incarnation', name: '真龙化身', realm: '龙王秘窟', accent: '#e7a960', edge: '#b86e28', surface: '#261910', ink: '#fff0dc', art: 'art/p2/dragon-c1.webp', crest: '龙鳞宝冠' },
    master_of_death: { id: 'master_of_death', name: '终焉之主', realm: '寂静骨殿', accent: '#8fc5cc', edge: '#4f8690', surface: '#121f24', ink: '#e4f4f6', art: 'art/p2/death-ossuary.webp', crest: '苍白冥灯' },
    mortal_legend: { id: 'mortal_legend', name: '凡人传奇', realm: '英雄殿堂', accent: '#9bbbe8', edge: '#5a7fb8', surface: '#161e2b', ink: '#ebf2ff', art: 'art/p3/castle.webp', crest: '剑盾荣耀纹' }
  });

  // Friendly player-language sanitizer for remaining technical/dev phrasing
  const COPY_RULES = [
    [/当前角色在外：([^。]+)。可查看档案与许可的记录操作，现场陈列、布置及场景互动须实际抵达。?/gu, '你目前身在$1。抵达后可进行现场布置与互动。'],
    [/远程查看，不改变人物位置/gu, '远程查看'],
    [/当前未检测到符合条件的真实生产设施，请先在建筑空间登记用途。?/gu, '需要一间已完工的对应工坊。'],
    [/填写已发生的回应与实际到岗依据/gu, '记录对方的答复'],
    [/该成员当前不满足可派遣条件/gu, '该成员当前另有要务，暂不可派遣'],
    [/已填写场景互动草稿，请由你自行发送。?/gu, '已写入对话框。'],
    [/已填入聊天框，未发送、未改账。?/gu, '已写入对话框。'],
    [/真实金库余额不足，无法完成该项支出。?/gu, '金库金币不足。'],
    [/未登记有效授权或管辖依据。?/gu, '你尚未获得这里的管理权。'],
    [/当前没有满足条件的可操作项目。?/gu, '暂无待办。'],
    [/当前分支只读；仅可浏览。?/gu, '正在回顾往日记录，仅可查阅。'],
    [/当前分支只读或正在保存。?/gu, '正在保存或处于回顾状态。'],
    [/不会修改\s*MVU\s*变量/gu, '不会改动当前存档'],
    [/不会自动推进游戏时钟/gu, '不会推进时间'],
    [/不会自动开始战斗/gu, '不会立即开战'],
    [/业务来源编号/gu, '关联事务'],
    [/数据投影/gu, '实况摘要']
  ];

  function humanizeCopy(text) {
    let s = String(text ?? '');
    for (const [re, rep] of COPY_RULES) s = s.replace(re, rep);
    return s;
  }

  function classifyPlaceIcon(place) {
    const s = String((place?.name || place?.c || '') + ' ' + (place?.en || place?.t || '') + ' ' + (place?.services || []).join(' '));
    if (place?.user || place?.kind === 'custom') return 'bookmark';
    if (place?.kind === 'site' || /宅|庄园|据点|农庄|田庄|货栈/u.test(s)) return 'pinEstate';
    if (/门|Gate|灯塔|岛|栈桥|码头/u.test(s)) return 'pinGate';
    if (/酒馆|旅店|玉舞者|茶廊|沙龙|Tavern|Inn|Portal|Dragon/iu.test(s)) return 'pinTavern';
    if (/殿|塔|墓|死者之城|Temple|House of|Tower of Luck|Font of Knowledge/iu.test(s)) return 'pinTemple';
    if (/公会|公证|宫|堡|巡卫|侦探|黑杖|钱庄|Guild|Palace|Castle|Tower/iu.test(s)) return 'pinGuild';
    if (/铺|店|市集|市场|书|药|锻炉|烤炉|车马行|Shop|Market|Forge|Crown|Nail/iu.test(s)) return 'pinShop';
    return 'pinQuest';
  }

  const api = Object.freeze({
    ICONS,
    MYTHIC_THEMES,
    humanizeCopy,
    classifyPlaceIcon
  });

  root.BG3DesignWD4 = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(globalThis);
/* 《剑湾手札》深水城精细化共享核心 (BG3WaterdeepCore) — WD0/WD1/WD2/WD3
 * 统一地名别名词典、45处重点场所索引、776条地图点位分级与冲突消歧、城市熟人/订购/寄存/自建地点记忆、
 * 哈普托斯历节庆联动与井下/暗渠浅层探索状态。绝不另建第二套经济、钱包或日历，严格复用 TA-G2 既有账本。
 */
;(function (root) {
  'use strict';
  const clone = x => JSON.parse(JSON.stringify(x));
  const O = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const A = x => Array.isArray(x) ? x : Object.values(x ?? {});
  const clean = (x, n = 300) => typeof x === 'string' ? x.replace(/[<>\u0000-\u001f]/gu, ' ').trim().slice(0, n) : '';
  const norm = x => String(x ?? '').trim().normalize('NFKC').toLowerCase().replace(/[·・\s\-_'’]+/gu, '');

  function hashStr(str) {
    let h = 2166136261 >>> 0;
    const s = String(str ?? '');
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(36);
  }
  const makeId = (p, seed) => (p + '-' + hashStr(seed || (Date.now() + ':' + Math.random()))).slice(0, 96);

  // =========================================================================
  // 1. Canonical Waterdeep Surface Wards + Harbor + Outskirts + Undercity
  // =========================================================================
  const WARDS = Object.freeze([
    { id: 'wd_castle_ward', name: '城堡区', displayName: '深水城·城堡区', en: 'Castle Ward', mapId: 'waterdeep-1281-4187', x: 1281, y: 4187, wbUid: 91511, aliases: ['城堡区', 'Castle Ward', '大市场', '大集市', '市集区', 'The Market'], summary: '政务、知识与城市公共枢纽，深水堡、皮尔吉伦宫、黑杖塔、哈欠门酒馆与大市场所在。' },
    { id: 'wd_south_ward', name: '南区', displayName: '深水城·南区', en: 'Southern Ward', mapId: 'waterdeep-2861-5228', x: 2861, y: 5228, wbUid: 91512, aliases: ['南区', 'Southern Ward', 'South Ward', '南门', '商队区'], summary: '陆路入城门户，商队广场、交道广场、车马行、旅店、马厩与玉舞者汇聚于此。' },
    { id: 'wd_north_ward', name: '北区', displayName: '深水城·北区', en: 'North Ward', mapId: 'waterdeep-2685-2526', x: 2685, y: 2526, wbUid: 91104, aliases: ['北区', '北區', 'North Ward', '巨魔颅骨巷', '德尔佐林街'], summary: '体面石屋、林荫街巷、书斋与安稳社区，适合长期定居与邻里往来。' },
    { id: 'wd_trades_ward', name: '贸易区', displayName: '深水城·贸易区', en: 'Trades Ward', mapId: 'waterdeep-2472-3924', x: 2472, y: 3924, wbUid: 91103, aliases: ['贸易区', '貿易區', 'Trades Ward', 'Trade Ward', '百草炼金市集'], summary: '昼夜灯火不息的商业与行会中心，药材、工匠、公证与钱庄汇集。' },
    { id: 'wd_dock_ward', name: '码头区', displayName: '深水城·码头区', en: 'Dock Ward', mapId: 'waterdeep-2079-5446', x: 2079, y: 5446, wbUid: 91102, aliases: ['码头区', '碼頭區', 'Dock Ward', '码头', '第七栈桥'], summary: '临港货仓、沿海航运、水手酒馆与理货行会所在，船期随季候流转。' },
    { id: 'wd_sea_ward', name: '海港区（海区）', displayName: '深水城·海港区（海区）', en: 'Sea Ward', mapId: 'waterdeep-988-1337', x: 988, y: 1337, wbUid: 91513, aliases: ['海港区', '海区', '海港区（海区）', 'Sea Ward', '贵族区', '神殿区'], summary: '大贵族宅邸、主要神殿、艺术沙龙与上层社交所在（非卸货码头）。' },
    { id: 'wd_field_ward', name: '野地区', displayName: '深水城·野地区', en: 'Field Ward', mapId: 'waterdeep-2133-945', x: 2133, y: 945, wbUid: 91514, aliases: ['野地区', '野战区', 'Field Ward'], summary: '内外北墙之间的平民手工业与外来居民聚落，房租平实、邻里互助。' },
    { id: 'wd_city_of_dead', name: '死者之城', displayName: '深水城·死者之城', en: 'City of the Dead', mapId: null, x: 2875, y: 3530, wbUid: 91515, aliases: ['死者之城', '亡者城', 'City of the Dead', '深水城墓园'], summary: '围墙环抱的园林式纪念墓园，白天供人祭扫、散步与查阅公开碑序，严禁亵渎。' },
    { id: 'wd_harbor', name: '深水港湾', displayName: '深水城·港湾与深水岛', en: 'Deepwater Harbor', mapId: 'waterdeep-1306-6728', x: 1306, y: 6728, wbUid: 91516, aliases: ['深水港湾', '港湾', '深水岛', 'Deepwater Harbor', 'Deepwater Isle', '深水灯塔'], summary: '港湾水面、深水岛与深水灯塔，往来须乘渡船或合法飞行，不可步行跨越。' },
    { id: 'wd_outskirts', name: '城门与近郊', displayName: '深水城·城门与近郊', en: 'Waterdeep Outskirts', mapId: 'waterdeep-2156-559', x: 2156, y: 559, wbUid: 91516, aliases: ['北门', 'North Gate', '崖下田庄', '崖下农庄', '城外近郊', '河门'], summary: '北门接高路通往安菲尔，南门接商道往匕首滩，城外田庄供应城中菜蔬鲜果。' },
    { id: 'wd_undercity', name: '井下与暗渠', displayName: '深水城·井下与城市下水道', en: 'Undermountain & Sewers', mapId: null, x: 2053, y: 4472, wbUid: 91542, aliases: ['井下', '地脉山', '疯法师地下城', 'Undermountain', '井下第一处歇脚台', '城市下水道', '暗渠', '骷髅港', 'Skullport'], summary: '哈欠门井下浅层与城市下水道，须主动备齐绳索照明进入，非默认探索区域。' }
  ]);

  // =========================================================================
  // 2. Complete 45 Key Locations Registry (WD01 – WD45 from 02-地点分工与别名.csv)
  // =========================================================================
  const PLACES_45 = Object.freeze([
    // --- North Ward (WD01–WD10) ---
    { code: 'WD01', ward: 'wd_north_ward', name: '巨魔颅骨巷', mapName: '巨魔颅小巷', en: 'Trollskull Alley', mapId: 'waterdeep-2381-1612', x: 2381, y: 1612, tier: 'A', wbUid: 91521, aliases: ['巨魔颅小巷', '巨魔颅骨巷', '巨魔骷髅巷', 'Trollskull Alley'], desc: '北区静谧石板小巷，五家老牌邻铺与四层老庄园环巷而立。', services: ['邻里往来', '问路', '日常采买'], npcs: ['法拉', '里沙尔', '泰莉', '阿维安', '文森特'] },
    { code: 'WD02', ward: 'wd_north_ward', name: '巨魔颅骨庄园', mapName: '巨魔颅庄园', en: 'Trollskull Manor', mapId: 'waterdeep-2420-1588', x: 2420, y: 1588, tier: 'A', wbUid: 91201, aliases: ['巨魔颅庄园', '巨魔颅骨庄园', '巨魔颅骨旧宅', '巨魔骷髅庄园', 'Trollskull Manor'], desc: '带底层酒馆前厅与上层居所的四层老宅，须经合法确权后方可改建经营。', services: ['看屋', '查权属', '修缮与酒馆经营（确权后）'], npcs: ['利夫'], gated: 'ownership' },
    { code: 'WD03', ward: 'wd_north_ward', name: '弯钉木工铺', mapName: '弯曲的钉子', en: 'The Bent Nail', mapId: 'waterdeep-2467-1620', x: 2467, y: 1620, tier: 'A', wbUid: 91521, aliases: ['弯曲的钉子', '弯钉木工铺', 'The Bent Nail'], desc: '半精灵木匠泰莉经营的精工木作与弓箭店，木屑清香常年不散。', services: ['上门量尺', '订制家具', '修缮门窗与木器'], npcs: ['泰莉·奥尔德'] },
    { code: 'WD04', ward: 'wd_north_ward', name: '蒸汽与钢铁锻炉', mapName: '蒸汽与钢铁', en: 'Steam and Steel', mapId: 'waterdeep-2457-1650', x: 2457, y: 1650, tier: 'A', wbUid: 91521, aliases: ['蒸汽与钢铁', '蒸汽与钢铁锻炉', 'Steam and Steel'], desc: '火元素裔与水元素裔夫妇合开的铁匠铺，专精兵甲锻修与金属器具。', services: ['修理兵甲工具', '定制金属件', '魔法武器维护咨询'], npcs: ['阿维安', '恩布里克'] },
    { code: 'WD05', ward: 'wd_north_ward', name: '科瑞隆之冠草药铺', mapName: '科瑞隆的王冠', en: "Corellon's Crown", mapId: 'waterdeep-2413-1636', x: 2413, y: 1636, tier: 'A', wbUid: 91521, aliases: ['科瑞隆的王冠', '科瑞隆之冠', '科瑞隆之冠草药铺', "Corellon's Crown"], desc: '三层温室塔楼草药铺，温和的精灵草药师法拉主理，常备疗伤药草与药水。', services: ['辨识草药', '长期原料采购', '治疗药水'], npcs: ['法拉·莱法利尔'] },
    { code: 'WD06', ward: 'wd_north_ward', name: '书龙宝库', mapName: '书龙宝藏书店', en: "Book Wyrm's Treasure", mapId: 'waterdeep-2304-1580', x: 2304, y: 1580, tier: 'A', wbUid: 91521, aliases: ['书龙宝藏书店', '书龙宝库', "Book Wyrm's Treasure"], hiddenAliases: ['预订巨龙的宝藏'], desc: '龙裔书商“翻页者”里沙尔主理的静谧书肆，藏有历史、地理与实用法术抄本。', services: ['购书借阅', '预订绝版古籍', '抄录与版本鉴定'], npcs: ['里沙尔', '阿德里安'] },
    { code: 'WD07', ward: 'wd_north_ward', name: '虎眼侦探社', mapName: '维雷萨的扫荡结束 / 虎眼石', en: "Vressa's Sweep Begone / Tiger's Eye", mapId: 'waterdeep-2359-1586', x: 2359, y: 1586, tier: 'A', wbUid: 91521, aliases: ['虎眼侦探社', '虎眼石', '维雷萨的扫荡结束', "Tiger's Eye"], desc: '门楣悬着橙底黑纹猫眼木牌的私家侦探所，接手寻人寻物与体面人家的调查。', services: ['失物寻人', '背景打听', '商业与私宅调查'], npcs: ['文森特·特伦奇'] },
    { code: 'WD08', ward: 'wd_north_ward', name: '德尔佐林街', mapName: '德尔佐林街', en: 'Delzorin Street', mapId: 'waterdeep-1646-1690', x: 1646, y: 1690, tier: 'B', wbUid: 91521, aliases: ['德尔佐林街', 'Delzorin Street'], desc: '贯穿北区的宽敞石板干道，沿街分布石砌联排宅与体面商铺。', services: ['寻租找房', '日常步行干道'], npcs: [] },
    { code: 'WD09', ward: 'wd_north_ward', name: '青藤花园茶廊', mapName: '青藤花园茶廊', en: 'Ivy Garden Tea Gallery', mapId: null, x: 2630, y: 2420, tier: 'B', wbUid: 91521, aliases: ['青藤花园茶廊', '青藤茶廊'], desc: '北区石墙爬满常春藤的露台茶室，学者、画师与宅邸管事常来读报议事。', services: ['饮茶读报', '约见友人', '小型画会与学术闲谈'], npcs: ['阿德里安'], original: true },
    { code: 'WD10', ward: 'wd_north_ward', name: '北区石砌联排宅', mapName: '北区石砌联排宅', en: 'North Ward Stone Townhouse', mapId: null, x: 2560, y: 2480, tier: 'A', wbUid: 91401, aliases: ['北区石砌联排宅', '北区联排宅'], desc: '德尔佐林街附近的体面三层石砌庭院住宅，含书房与客房（起手资产按存档确权）。', services: ['安居长住', '接待熟客', '据点设施改造'], npcs: [], original: true },

    // --- Dock Ward (WD11–WD14) ---
    { code: 'WD11', ward: 'wd_dock_ward', name: '老索布洛布杂货店', mapName: '老佐布洛布商店', en: 'The Old Xoblob Shop', mapId: 'waterdeep-2412-5429', x: 2412, y: 5429, tier: 'A', wbUid: 91522, aliases: ['老佐布洛布商店', '老索布洛布杂货店', '老索布洛布', 'The Old Xoblob Shop'], desc: '菲莱巷口满屋紫调的奇物杂货铺，摆满旧海图、古币与怪趣小玩意。', services: ['淘换奇物', '寄卖杂物', '打听码头风闻'], npcs: ['索布洛布'] },
    { code: 'WD12', ward: 'wd_dock_ward', name: '串龙酒馆', mapName: '烤串巨龙酒馆', en: 'The Skewered Dragon', mapId: 'waterdeep-2358-5468', x: 2358, y: 5468, tier: 'A', wbUid: 91522, aliases: ['烤串巨龙酒馆', '串龙酒馆', '穿刺巨龙', '串龙', 'The Skewered Dragon'], desc: '旧船木与沉船缆绳搭起的码头老酒馆，水手、理货员与搬运工下班聚脚处。', services: ['平价麦酒炖鱼', '找搬运散工', '听各港传闻'], npcs: ['哈伦'] },
    { code: 'WD13', ward: 'wd_dock_ward', name: '第七栈桥货仓', mapName: '第七栈桥货仓', en: 'Pier Seven Freight House', mapId: null, x: 2040, y: 5520, tier: 'A', wbUid: 91522, aliases: ['第七栈桥货仓', '第七栈桥'], desc: '紧靠南向沿海泊位的公共理货仓，管事哈伦清晨常在此核对提单与船期。', services: ['查询沿海船期', '租用临时仓位', '核对提单与订舱'], npcs: ['哈伦'], original: true },
    { code: 'WD14', ward: 'wd_dock_ward', name: '临港旧货栈', mapName: '临港旧货栈', en: 'Harborside Old Warehouse', mapId: null, x: 2140, y: 5490, tier: 'A', wbUid: 91401, aliases: ['临港旧货栈', '旧货栈'], desc: '靠近第七栈桥的木石两层私家货栈（起手资产按存档确权），与公共栈桥账目分立。', services: ['自有仓储', '中转收发', '据点经营'], npcs: [], original: true },

    // --- Trades Ward (WD15–WD20) ---
    { code: 'WD15', ward: 'wd_trades_ward', name: '百草炼金市集', mapName: '百草炼金市集', en: 'Hundred-Herbs Alchemy Market', mapId: null, x: 2460, y: 3910, tier: 'A', wbUid: 91523, aliases: ['百草炼金市集', '百草市集'], desc: '贸易区气味最杂也最热闹的药材与炼金器皿集市，常有南北药商摆摊看样。', services: ['询价看样', '采购炼金原料', '购置蒸馏器皿'], npcs: ['梅尔文'], original: true },
    { code: 'WD16', ward: 'wd_trades_ward', name: '行会公证柜', mapName: '行会公证柜', en: 'Guild Notary Desk', mapId: null, x: 2495, y: 3945, tier: 'A', wbUid: 91523, aliases: ['行会公证柜', '公证柜'], desc: '贸易区多行会联合设的契约见证处，办理手艺挂靠、大宗供货见证与账目调解。', services: ['契约公证', '行会挂靠咨询', '大宗验货与商业调解'], npcs: ['梅尔文'], original: true },
    { code: 'WD17', ward: 'wd_trades_ward', name: '银鳞钱庄汇兑处', mapName: '银鳞钱庄汇兑处', en: 'Silverscale Exchange', mapId: null, x: 2430, y: 3975, tier: 'B', wbUid: 91523, aliases: ['银鳞钱庄汇兑处', '银鳞钱庄'], desc: '深水城与匕首滩通兑的稳健钱庄，受理龙币、港月币兑换与商票验真。', services: ['币种说明与汇兑', '签发商票', '贵重品保管箱'], npcs: [], original: true },
    { code: 'WD18', ward: 'wd_trades_ward', name: '车马行', mapName: '车马行', en: "Lisa's Carriage & Caravan House", mapId: null, x: 2540, y: 4040, tier: 'A', wbUid: 91523, aliases: ['车马行', '莉莎的车马行'], desc: '兼跑城内包车与南北驿路班车的车马行，管事莉莎熟知高路与商道季候。', services: ['城内雇车', '预订往安菲尔/匕首滩班车', '代转口信'], npcs: ['莉莎'], original: true },
    { code: 'WD19', ward: 'wd_trades_ward', name: '百草街角药房', mapName: '百草街角药房', en: 'Corner Apothecary', mapId: null, x: 2445, y: 3895, tier: 'A', wbUid: 91401, aliases: ['百草街角药房', '街角药房'], desc: '前店后院的自有炼金药房（起手资产按存档确权），与百草市集分账经营。', services: ['制药生产', '接待熟客', '履约交货'], npcs: [], original: true },
    { code: 'WD20', ward: 'wd_trades_ward', name: '行会工匠铺', mapName: '行会工匠铺', en: 'Guild Workshop', mapId: null, x: 2515, y: 3960, tier: 'A', wbUid: 91401, aliases: ['行会工匠铺', '工匠铺'], desc: '临街合规匠铺与工作间（起手资产按存档确权），可承接来料加工与锻造附魔。', services: ['工坊生产', '来料加工', '委托管家打理'], npcs: [], original: true },

    // --- Castle Ward (WD21–WD26) ---
    { code: 'WD21', ward: 'wd_castle_ward', name: '哈欠门酒馆', mapName: '哈欠门酒馆', en: 'The Yawning Portal', mapId: 'waterdeep-2053-4472', x: 2053, y: 4472, tier: 'A', wbUid: 91524, aliases: ['哈欠门酒馆', '呵欠之门酒馆', '哈欠门', 'The Yawning Portal'], hiddenAliases: ['打哈欠传送门', '大口酒馆'], desc: '大堂中央敞开四十尺深井的传奇三层酒馆，掌柜杜南沉稳寡言；只喝酒住宿聊闲天也完全自在。', services: ['餐饮住宿', '结识探险者与向导', '自愿下井入口'], npcs: ['杜南'] },
    { code: 'WD22', ward: 'wd_castle_ward', name: '黑杖塔', mapName: '黑杖塔', en: 'Blackstaff Tower', mapId: 'waterdeep-989-2842', x: 989, y: 2842, tier: 'A', wbUid: 91524, aliases: ['黑杖塔', '黑杖学院', 'Blackstaff Tower'], hiddenAliases: ['布莱克斯塔夫塔'], desc: '城堡区深色石砌高塔，现任黑杖瓦杰拉·萨法尔与学徒居此；门外递信咨询不代表获准登塔。', services: ['递交学术求见信', '奥术咨询与登记', '灰衣队事务联络'], npcs: ['瓦杰拉·萨法尔'] },
    { code: 'WD23', ward: 'wd_castle_ward', name: '深水堡', mapName: '深水堡', en: 'Castle Waterdeep', mapId: 'waterdeep-1781-4238', x: 1781, y: 4238, tier: 'A', wbUid: 91524, aliases: ['深水堡', 'Castle Waterdeep'], desc: '高踞深水山东麓的宏伟要塞，城防军总署与狮鹫骑兵起降平台所在。', services: ['军务问询', '城防告示查询', '报备重大威胁'], npcs: [] },
    { code: 'WD24', ward: 'wd_castle_ward', name: '皮尔吉伦宫', mapName: '皮尔吉伦宫', en: "Piergeiron's Palace", mapId: 'waterdeep-1136-3918', x: 1136, y: 3918, tier: 'A', wbUid: 91524, aliases: ['皮尔吉伦宫', "Piergeiron's Palace", '领主宫'], desc: '深水城政务与外事宫殿，公开领主莱拉·银手办公处，外庭设市民呈文受理柜。', services: ['递交市民呈文', '查询办理进度', '申办公开文书'], npcs: ['安汀'] },
    { code: 'WD25', ward: 'wd_castle_ward', name: '大市场', mapName: '大市场', en: 'The Market', mapId: 'waterdeep-1548-2719', x: 1548, y: 2719, tier: 'A', wbUid: 91524, aliases: ['大市场', '大集市', '市集区', 'The Market'], desc: '城堡区宽阔露天市集广场，日用百货、旧家具、农产小吃与零散手艺摊云集（区别于贸易区大宗行会）。', services: ['零买日用品与食物', '淘旧家具与旅具', '现场缝补修缮'], npcs: ['安汀'] },
    { code: 'WD26', ward: 'wd_castle_ward', name: '知识之泉', mapName: '知识之泉', en: 'Font of Knowledge', mapId: 'waterdeep-1060-2740', x: 1060, y: 2740, tier: 'A', wbUid: 91524, aliases: ['知识之泉', '欧格玛神殿', 'Font of Knowledge'], desc: '欧格玛大圣殿兼全城最大公共图书馆，向守规访客开放史料阅览与付费抄录。', services: ['查阅城史与地理卷宗', '预约抄本', '请教学者'], npcs: ['安汀'] },

    // --- Sea Ward (WD27–WD31) ---
    { code: 'WD27', ward: 'wd_sea_ward', name: '月之殿', mapName: '月之殿', en: 'House of the Moon', mapId: 'waterdeep-766-1842', x: 766, y: 1842, tier: 'A', wbUid: 91526, aliases: ['月之殿', '塞伦涅神殿', 'House of the Moon'], hiddenAliases: ['月亮之家'], desc: '海港区高耸的银月高塔神殿，水手、旅人与月神信徒常来祈求夜航平安。', services: ['公开礼拜', '咨询夜航与月相习俗', '常规疗愈祈福'], npcs: [] },
    { code: 'WD28', ward: 'wd_sea_ward', name: '奇迹之殿', mapName: '奇迹之殿', en: 'House of Wonder', mapId: 'waterdeep-1150-1394', x: 1150, y: 1394, tier: 'A', wbUid: 91526, aliases: ['奇迹之殿', '密斯特拉神殿', 'House of Wonder'], hiddenAliases: ['奇迹之屋'], desc: '海港区密斯特拉大圣殿，大理石回廊间常有施法者探讨魔网与委托物品鉴定。', services: ['魔法物品付费鉴定', '请教奥术典籍', '施法服务明码报价'], npcs: [] },
    { code: 'WD29', ward: 'wd_sea_ward', name: '巧手之殿', mapName: '巧手之殿', en: 'House of Inspired Hands', mapId: 'waterdeep-696-1600', x: 696, y: 1600, tier: 'A', wbUid: 91526, aliases: ['巧手之殿', '贡德神殿', 'House of Inspired Hands'], hiddenAliases: ['灵感之手之家'], desc: '贡德信徒的发明展堂与工坊，陈列发条钟表、滑轮器械与精巧乐器配件。', services: ['观摩巧匠发明', '精修机械与乐器', '订购特制零件'], npcs: ['薇露'] },
    { code: 'WD30', ward: 'wd_sea_ward', name: '幸运之塔', mapName: '幸运之塔', en: 'Tower of Luck', mapId: 'waterdeep-922-1344', x: 922, y: 1344, tier: 'B', wbUid: 91526, aliases: ['幸运之塔', '泰摩拉神殿', 'Tower of Luck'], desc: '泰摩拉的敞亮圣塔，投币泉边常聚出发前的商旅与结伴散步的市民。', services: ['投币祈愿', '会友小憩', '公开庆典'], npcs: [] },
    { code: 'WD31', ward: 'wd_sea_ward', name: '旧帆沙龙', mapName: '旧帆沙龙', en: 'Old Sail Salon', mapId: null, x: 940, y: 1510, tier: 'B', wbUid: 91526, aliases: ['旧帆沙龙', '旧帆客厅'], desc: '海港区临街雅致石宅改设的半公开艺文客厅，定期举办室内乐、诗会与藏品鉴赏。', services: ['小型演奏与诗会', '艺术品鉴赏', '体面社交引荐'], npcs: ['薇露'], original: true },

    // --- Southern Ward (WD32–WD35) ---
    { code: 'WD32', ward: 'wd_south_ward', name: '南门', mapName: '南门', en: 'South Gate', mapId: 'waterdeep-3041-5994', x: 3041, y: 5994, tier: 'A', wbUid: 91525, aliases: ['南门', 'South Gate', '南城门'], desc: '贸易大道入城正门，城防军值守、早摊热气腾腾，是商队与远行旅人第一眼见到的深水城。', services: ['入城问路', '联系脚夫与车行', '南行匕首滩出发口'], npcs: ['莉莎'] },
    { code: 'WD33', ward: 'wd_south_ward', name: '商队广场', mapName: '商队广场', en: 'Caravan Court', mapId: 'waterdeep-2915-4713', x: 2915, y: 4713, tier: 'A', wbUid: 91525, aliases: ['商队广场', '商队院', 'Caravan Court'], hiddenAliases: ['大篷车阁'], desc: '南区宽阔的马车停泊与货箱转运场，可短期寄存行李、照料坐骑或搭伴南下。', services: ['行李寄存', '马厩寄养', '联系商队与发车日'], npcs: ['莉莎'] },
    { code: 'WD34', ward: 'wd_south_ward', name: '交道广场', mapName: '交道广场', en: 'Waymoot', mapId: 'waterdeep-2930-5895', x: 2930, y: 5895, tier: 'A', wbUid: 91525, aliases: ['交道广场', '路汇广场', 'Waymoot'], desc: '紧邻南门内侧的扇形集散广场，车夫、向导与各路旅店伙计在此接驳四方来客。', services: ['比较各档旅店', '雇车进城', '接驳南北路线'], npcs: ['伊芙·短笛'] },
    { code: 'WD35', ward: 'wd_south_ward', name: '玉舞者', mapName: '玉舞者', en: 'The Jade Dancer', mapId: 'waterdeep-2778-5636', x: 2778, y: 5636, tier: 'A', wbUid: 91525, aliases: ['玉舞者', '玉舞者酒馆', 'The Jade Dancer'], desc: '南区灯光温暖、因悬空翡翠舞者雕像闻名的乐舞厅与餐馆，菜色丰盛且气氛轻快。', services: ['用晚饭与听曲', '结识乐师班主', '打听体面住处'], npcs: ['伊芙·短笛'] },

    // --- Field Ward (WD36–WD37) ---
    { code: 'WD36', ward: 'wd_field_ward', name: '末移酒馆', mapName: '末移酒馆', en: 'The Endshift Tavern', mapId: 'waterdeep-2832-1175', x: 2832, y: 1175, tier: 'A', wbUid: 91527, aliases: ['末移酒馆', '换班酒馆', 'The Endshift Tavern'], desc: '野地区口碑实在的平价小酒馆，城防换班哨兵、手艺人、外来工匠傍晚常来吃口热饭。', services: ['平价换班饭', '介绍靠谱短工', '打听实惠租屋'], npcs: ['图尔'] },
    { code: 'WD37', ward: 'wd_field_ward', name: '共用烤炉', mapName: '共用烤炉', en: 'Community Bakehouse', mapId: null, x: 2210, y: 1010, tier: 'B', wbUid: 91527, aliases: ['共用烤炉', '巷口烤炉'], desc: '野地区几条巷子合建的砖砌大烤炉，居民合买面粉、轮流烤面包并照看彼此火候。', services: ['拼炉烘焙', '交换家常食谱', '邻里互助'], npcs: ['图尔'], original: true },

    // --- Gates, City of the Dead, Harbor, Outskirts, Undercity, Museum (WD38–WD45) ---
    { code: 'WD38', ward: 'wd_outskirts', name: '北门', mapName: '北门', en: 'North Gate', mapId: 'waterdeep-2156-559', x: 2156, y: 559, tier: 'B', wbUid: 91529, aliases: ['北门', 'Trollgate', 'North Gate'], desc: '连接高路通往安菲尔、无冬城与北地诸镇的北城门，清晨常有菜农与马车排队入城。', services: ['北行安菲尔/高路出发口', '城防入城登记'], npcs: [] },
    { code: 'WD39', ward: 'wd_city_of_dead', name: '死者之城', mapName: '死者之城', en: 'City of the Dead', mapId: null, x: 2875, y: 3530, tier: 'A', wbUid: 91528, aliases: ['死者之城', '亡者城', 'City of the Dead'], desc: '青草繁花掩映的围墙园林墓园，白天静谧安详，市民常来祭扫、散步或乘凉，严禁夜间逗留与亵渎。', services: ['祭扫先人', '园林散步', '合法查阅公开碑文'], npcs: ['塞温'] },
    { code: 'WD40', ward: 'wd_city_of_dead', name: '守园人小屋', mapName: '守园人小屋', en: "Groundskeeper's Lodge", mapId: null, x: 2790, y: 3610, tier: 'B', wbUid: 91528, aliases: ['守园人小屋', '守园处'], desc: '死者之城西门旁的石屋花房，守园人塞温照料鲜花、登记公开碑序并提醒闭园钟点。', services: ['买祭扫鲜花', '查公开家族碑序', '申请拓印许可'], npcs: ['塞温'], original: true },
    { code: 'WD41', ward: 'wd_harbor', name: '深水岛', mapName: '深水岛', en: 'Deepwater Isle', mapId: 'waterdeep-1306-6728', x: 1306, y: 6728, tier: 'B', wbUid: 91529, aliases: ['深水岛', 'Deepwater Isle'], desc: '守卫港湾入口的礁岩海岛，岛上设有海防岗哨与锚地；与码头隔水相望，须乘渡船不可步行。', services: ['港湾远眺', '预约小艇环游（受海防边界约束）'], npcs: ['米娅'], requiresBoat: true },
    { code: 'WD42', ward: 'wd_harbor', name: '深水灯塔', mapName: '深水灯塔', en: 'Deepwater Beacon', mapId: 'waterdeep-3078-6644', x: 3078, y: 6644, tier: 'B', wbUid: 91529, aliases: ['深水灯塔', 'Deepwater Beacon'], desc: '港湾外侧引航高塔，引水员与小艇手米娅常在岸边观察潮信与风向；未经许可不可登塔。', services: ['观灯听潮', '预约港湾小艇', '询问风浪与航期'], npcs: ['米娅'], requiresBoat: true },
    { code: 'WD43', ward: 'wd_outskirts', name: '崖下田庄', mapName: '崖下田庄', en: 'Undercliff Farmstead', mapId: null, x: 3360, y: 3180, tier: 'B', wbUid: 91529, aliases: ['崖下田庄', '崖下农庄', '城东农庄'], desc: '深水城东侧峭壁外的青草农园与果林，供应城中鲜菜、麦粉与马草，适合一日郊游采风。', services: ['田园郊游', '直采农产与草料', '借宿农家'], npcs: [], original: true },
    { code: 'WD44', ward: 'wd_undercity', name: '井下第一处歇脚台', mapName: '井下第一处歇脚台', en: 'First Undermountain Landing', mapId: null, x: 2053, y: 4472, tier: 'F', wbUid: 91542, aliases: ['井下第一处歇脚台', '下井落脚处', '井下入口大厅'], desc: '沿哈欠门酒馆绞盘垂降一百四十尺后抵达的石柱入口厅，须主动付费垂降方可达此，原路拉绳即可返程。', services: ['浅层探险起点', '记录折返锚点', '拉铃升回酒馆'], npcs: [], original: true, hidden: true },
    { code: 'WD45', ward: 'wd_north_ward', name: '深水城自然奇珍展馆', mapName: '深水城自然奇珍展馆', en: 'Waterdeep Museum of Natural Curiosities', mapId: null, x: 2340, y: 2150, tier: 'B', wbUid: 91529, aliases: ['深水城自然奇珍展馆', '自然奇珍展馆', '奇珍展馆'], desc: '陈列古兽化石、深海珊瑚与异域矿石的公开博物展馆；白天购票正常参观绝不强制触发窃案。', services: ['白天买票参观', '听学者导览', '查阅博物藏品'], npcs: ['卡西·丹内尔'], original: true }
  ]);

  // Known map coordinate / Chinese-name disambiguation table (WD0)
  const DISAMBIGUATION = Object.freeze({
    sharedCoords: {
      'waterdeep-1020-375': ['North Tower（北塔 · 北墙西侧瞭望塔）', 'Trolltower（巨魔塔 · 同点历史旧塔名，保留双记录不覆盖）'],
      'waterdeep-1021-751': ['Aurenaar Street（奥雷纳尔街）', 'Aureenar Street（奥林纳尔街 · 同点古今拼写异体，保留双记录）']
    },
    duplicateCn: {
      '码头街': [
        { en: 'Dock Street', label: '码头街（Dock Street · 码头区北段近栈桥）' },
        { en: 'Wharf Street', label: '码头街（Wharf Street · 码头区南段近货仓）' }
      ],
      '朝圣者休息处': [{ en: "The Pilgrim's Rest", label: '朝圣者休息处（南北两处同名点位，以附近街口区分）' }],
      '叹息少女之路': [{ en: "Sighing Maiden's Walk", label: '叹息少女之路（同街两段点位，不拆成两条街）' }],
      '特赞布里尔街': [{ en: "Tezambril's Street", label: '特赞布里尔街（同街两段点位，不拆成两条街）' }]
    }
  });

  // =========================================================================
  // 3. Shared Alias & Location Resolver (Priority: Custom -> 45 Places -> 8 Wards -> Map)
  // =========================================================================
  function getCityStore(state, liveStore = null) {
    const ta = liveStore || state?.拓展?.手札交互;
    const raw = O(ta?.controls?.__waterdeep) ? ta.controls.__waterdeep : null;
    return {
      acquaintances: O(raw?.acquaintances) ? clone(raw.acquaintances) : {},
      orders: O(raw?.orders) ? clone(raw.orders) : {},
      deposits: O(raw?.deposits) ? clone(raw.deposits) : {},
      customPlaces: O(raw?.customPlaces) ? clone(raw.customPlaces) : {},
      undercity: O(raw?.undercity) ? clone(raw.undercity) : {
        inUndercity: false,
        depth: 0,
        discoveredEntrances: [],
        exploredAreas: [],
        returnAnchor: null,
        supplies: []
      },
      visitLog: Array.isArray(raw?.visitLog) ? clone(raw.visitLog) : []
    };
  }

  function saveCityStore(state, cityStore, liveStore = null) {
    const B = root.BG3AdventureBridge;
    const store = liveStore || (B ? B.getStore(state) : (O(state?.拓展?.手札交互) ? clone(state.拓展.手札交互) : { version: 1, revision: 0, clock: 0, intents: {}, receipts: {}, controls: {}, customs: {} }));
    store.controls = O(store.controls) ? store.controls : {};
    store.controls.__waterdeep = cityStore;
    store.revision = (Number(store.revision) || 0) + 1;
    const next = clone(state);
    next.拓展 = { ...(next.拓展 ?? {}), 手札交互: store };
    return next;
  }

  function resolveWaterdeepPlace(query, state = null, options = {}) {
    const qRaw = clean(query, 240);
    const q = norm(qRaw);
    if (!q) return { found: false, ambiguous: false, reason: '未指定地点。' };

    // Priority 1: Player custom places & owned sites (preserve custom names & old saves!)
    if (state) {
      const city = getCityStore(state);
      for (const cp of Object.values(city.customPlaces)) {
        if (!cp || cp.status === 'archived') continue;
        if (norm(cp.name) === q || q.includes(norm(cp.name)) || (cp.aliases || []).some(a => norm(a) === q)) {
          return { found: true, source: 'player_custom', place: cp, ward: WARDS.find(w => w.id === cp.ward) || null, preservesCurrentPosition: options.mode === 'query' };
        }
      }
      const sites = A(state?.拓展?.个人据点?.sites);
      for (const s of sites) {
        if (s?.name && (norm(s.name) === q || q.includes(norm(s.name)))) {
          const w = WARDS.find(x => x.aliases.some(a => String(s.location || '').includes(a))) || null;
          return { found: true, source: 'owned_site', place: { id: s.id, name: s.name, location: s.location, ward: w?.id || null }, ward: w, preservesCurrentPosition: options.mode === 'query' };
        }
      }
    }

    // Disambiguate bare "港口" by context (Dock Ward shipping vs Sea Ward nobles/temples)
    if (q === '港口') {
      const ctx = clean(options.context || '', 400);
      if (/船|航|货|卸|栈桥|水手|订票|提单|出海|码头/u.test(ctx)) {
        const w = WARDS.find(x => x.id === 'wd_dock_ward');
        return { found: true, source: 'ward_context', ward: w, place: w, note: '按航运/船只语境指向码头区（Dock Ward）。', preservesCurrentPosition: options.mode === 'query' };
      }
      if (/神殿|贵族|礼拜|沙龙|豪宅|月之殿|奇迹之殿/u.test(ctx)) {
        const w = WARDS.find(x => x.id === 'wd_sea_ward');
        return { found: true, source: 'ward_context', ward: w, place: w, note: '按神殿/贵族语境指向海港区（Sea Ward）。', preservesCurrentPosition: options.mode === 'query' };
      }
      return { found: false, ambiguous: true, candidates: ['码头区（乘船/货仓/水手）', '海港区（海区，贵族宅邸与神殿）'], reason: '「港口」既可能指乘船卸货的码头区，也可能指名为海港区（海区）的贵族与神殿区，请确认想去哪一边。' };
    }

    // Disambiguate "码头街" (Dock Street vs Wharf Street)
    if (q === '码头街') {
      return { found: true, ambiguous: true, source: 'duplicate_cn', candidates: DISAMBIGUATION.duplicateCn['码头街'], ward: WARDS.find(x => x.id === 'wd_dock_ward'), note: '深水城码头区有两条中文均作「码头街」的街道（Dock Street 与 Wharf Street），约人或送货时请以附近地标区分。', preservesCurrentPosition: options.mode === 'query' };
    }

    // Disambiguate "黑杖" (Blackstaff Tower in Castle Ward vs Vajra Safahr vs Blackstaff Academy vs Post-war Gale Day>=125)
    if (/黑杖/u.test(qRaw)) {
      const p22 = PLACES_45.find(x => x.code === 'WD22');
      const wCastle = WARDS.find(x => x.id === 'wd_castle_ward');
      const aspect = /瓦杰拉|本人|大人/u.test(qRaw) ? '黑杖本人（瓦杰拉·萨法尔）' : /学院|授课|学生/u.test(qRaw) ? '黑杖学院（位于城堡区黑杖塔内）' : '黑杖塔（位于城堡区，非北区）';
      return { found: true, source: 'place_45', place: p22, ward: wCastle, aspect, preservesCurrentPosition: options.mode === 'query' };
    }

    // Priority 2: Exact or alias match among 45 key locations (including hidden legacy aliases for search!)
    for (const p of PLACES_45) {
      const keys = [p.name, p.mapName, p.en, ...(p.aliases || []), ...(p.hiddenAliases || [])].filter(Boolean);
      if (keys.some(k => norm(k) === q || (norm(k).length >= 3 && q.includes(norm(k))))) {
        return { found: true, source: 'place_45', place: p, ward: WARDS.find(w => w.id === p.ward) || null, preservesCurrentPosition: options.mode === 'query' };
      }
    }

    // Priority 3: Exact or alias match among 11 Waterdeep wards/zones
    for (const w of WARDS) {
      const keys = [w.name, w.displayName, w.en, ...(w.aliases || [])];
      if (keys.some(k => norm(k) === q || (norm(k).length >= 2 && q.includes(norm(k))))) {
        return { found: true, source: 'ward', ward: w, place: w, preservesCurrentPosition: options.mode === 'query' };
      }
    }

    return { found: false, ambiguous: false, reason: `未在深水城既有索引中精确命中「${qRaw}」，可按所在城区与附近地标作为动态探索或自建地点记录。` };
  }

  // Classify any of the 776 Waterdeep map records into A–F without mutating pts.length
  function classifyMapPoint(p) {
    if (!p || p.k !== 'waterdeep') return 'other';
    if (p.user) return 'G';
    if (PLACES_45.some(x => x.mapId && x.mapId === p.id)) return 'A';
    if (p.g === '城区示意') return 'D';
    if (/(?:lair|secret|hidden|hideout|crypt|tomb|dungeon|undermountain|skullport|密室|密道|巢穴|墓穴|地牢)/iu.test((p.t || '') + ' ' + (p.c || ''))) return 'F';
    if (/(?:street|alley|lane|way|walk|road|court|plaza|square|gate|tower|wall|pier|wharf|dock|街|巷|路|广场|门|塔|墙|栈桥|码头)/iu.test((p.t || '') + ' ' + (p.c || ''))) return 'D';
    if (/(?:tavern|inn|shop|store|market|smith|forge|book|temple|hall|guild|house|酒馆|旅店|商店|书|神殿|公会|工坊|宅)/iu.test((p.t || '') + ' ' + (p.c || ''))) return 'C';
    return 'E';
  }

  function formatDisambiguatedLabel(p) {
    if (!p || p.k !== 'waterdeep') return p?.c || p?.t || '';
    if (p.c === '码头街') return p.t === 'Wharf Street' ? '码头街（Wharf St · 南段货仓）' : '码头街（Dock St · 北段栈桥）';
    if (p.id === 'waterdeep-1020-375') return p.t === 'Trolltower' ? '巨魔塔（与北塔同点历史旧名）' : '北塔（North Tower）';
    if (p.id === 'waterdeep-1021-751') return p.t === 'Aureenar Street' ? '奥林纳尔街（Aureenar · 同点异体拼法）' : '奥雷纳尔街（Aurenaar）';
    if (p.c === '海港区') return '海港区（海区）';
    return p.c || p.t || '';
  }

  // =========================================================================
  // 4. Harptos Season & Waterdeep Festival Context (Single Clock, Zero 2nd Calendar)
  // =========================================================================
  function describeSeasonFestival(day, calendarObj = null) {
    const d = Math.max(1, Number(day) || 1);
    const cal = root.BG3FaerunCore?.deriveCalendar ? root.BG3FaerunCore.deriveCalendar(d, calendarObj) : null;
    const dateStr = cal?.date || `第 ${d} 日`;
    let festival = '';
    if (dateStr.includes('高收获节') || (d >= 41 && d <= 43)) festival = '高收获节（Highharvestide）：大市场与贸易区秋收换货、厨师订料与庆丰收宴会，可自由参加或忽略。';
    else if (/落叶月.*10|骗子之夜/u.test(dateStr) || (d >= 51 && d <= 53)) festival = '骗子之夜（Liars\' Night）：北区与南区有邻里化装提灯夜游与甜饼摊，可自在游玩或居家静处。';
    else if (/腐朽月.*20|月宴节/u.test(dateStr) || (d >= 91 && d <= 93)) festival = '月宴节（Feast of the Moon）：死者之城白日花灯祭扫、家族缅怀，港口准备入冬封航。';
    else if (/寒夜月.*2[01]|辛姆里尔/u.test(dateStr) || (d >= 121 && d <= 123)) festival = '辛姆里尔节（Simril）：寒冬星夜观星祈愿，各旅店与沙龙燃起暖炉热酒。';
    else if (/日落月.*2[0-9]|舰队苏醒/u.test(dateStr) || (d >= 210 && d <= 215)) festival = '舰队苏醒节（Fleetswake）：春冰消融、码头区复航庆典与船赛，沿海航线恢复常态。';
    return {
      day: d,
      date: dateStr,
      season: cal?.season || '夏末',
      portClosed: !!cal?.portClosed,
      festival
    };
  }

  // =========================================================================
  // 5. Real-Engine City Life, Custom Places & Undercity Semantic Executors
  // =========================================================================
  function executeCityAction(state, store, item, ctx) {
    const B = root.BG3AdventureBridge;
    const now = B ? B.clockOf(state) : ((Math.max(1, Number(state?.世界与场景?.经过天数) || 1) - 1) * 24);
    const day = Math.max(1, Number(state?.世界与场景?.经过天数) || 1);
    const action = clean(item.动作 || item.操作 || item.action || '', 48);
    const evidence = clean(item.依据 || item.原话 || ctx.reply || ctx.message || '', 300);

    // A) Persistent Custom City Place / Shop / Rental ("野地区租房开烘焙坊", "宅邸旁开花店交给认识的姑娘")
    if (['自建地点', '开店', '租房', '深水城建点', 'city_custom_place'].includes(action)) {
      const name = clean(item.名称 || item.地点 || item.店铺 || '', 80);
      if (!name) return { state, receipt: { status: 'narrative_only', summary: '请说明要建立或租住的地点名称。' } };
      const wardHint = clean(item.城区 || item.区域 || state?.世界与场景?.当前区域 || '北区', 60);
      const wRes = resolveWaterdeepPlace(wardHint, state, { mode: 'query' });
      const wardId = wRes.ward?.id || 'wd_north_ward';
      const wardName = wRes.ward?.name || wardHint;
      const city = getCityStore(state, store);
      const existing = Object.values(city.customPlaces).find(x => x.name === name && x.ward === wardId);
      const pid = existing?.id || makeId('wdcp', `${wardId}:${name}:${ctx.floorKey}`);
      const isRent = action === '租房' || item.租赁 === true;
      const rentGold = Number.isSafeInteger(item.租金) && item.租金 >= 0 ? item.租金 : 0;

      let nextState = state;
      if (isRent && rentGold > 0 && item.已付款 === true) {
        if ((nextState.主角?.金币 ?? 0) < rentGold) {
          return { state, receipt: { status: 'blocked_funds', summary: `随身金币不足 ${rentGold} 金，未完成「${name}」租赁扣款。`, reason: '金币不足' } };
        }
        nextState = clone(nextState);
        nextState.主角.金币 -= rentGold;
      }

      city.customPlaces[pid] = {
        id: pid,
        name,
        ward: wardId,
        wardName,
        near: clean(item.附近地标 || item.位置描述 || wardName + '街巷', 100),
        kind: isRent ? 'rental' : (clean(item.类型 || 'shop', 40)),
        manager: clean(item.负责人 || item.经营者 || '', 60),
        ownership: isRent ? '仅使用权（租住，不赠房契）' : '玩家自建场所',
        notes: clean(item.描述 || evidence, 240),
        status: 'active',
        dayCreated: existing?.dayCreated ?? day,
        updatedHour: now
      };
      nextState = saveCityStore(nextState, city, store);
      return {
        state: nextState,
        receipt: {
          status: 'executed',
          summary: `已在深水城「${wardName}」持久登记「${name}」（${city.customPlaces[pid].ownership}${city.customPlaces[pid].manager ? `；由${city.customPlaces[pid].manager}照看` : ''}），后续离城、切分支或重访均保持原记录。`,
          placeId: pid
        }
      };
    }

    // B) Orders, Commissions & Luggage Deposits (Bookstore special order, Carpenter furniture, Caravan deposit)
    if (['城市订购', '定制委托', '物品寄存', '取件结清', 'city_order'].includes(action)) {
      const city = getCityStore(state, store);
      const placeName = clean(item.地点 || item.店铺 || state?.世界与场景?.当前地点 || '深水城商铺', 80);
      const npc = clean(item.人物 || item.店主 || '', 60);
      const desc = clean(item.物品 || item.内容 || item.原话 || '约定事项', 180);
      const deposit = Number.isSafeInteger(item.定金) && item.定金 >= 0 ? item.定金 : 0;
      const balance = Number.isSafeInteger(item.尾款) && item.尾款 >= 0 ? item.尾款 : 0;
      const waitDays = Number.isSafeInteger(item.天数) && item.天数 > 0 ? item.天数 : 3;

      if (action === '取件结清') {
        const ord = Object.values(city.orders).find(o => o.status === 'pending' && (!item.单号 || o.id === item.单号) && (!desc || o.desc.includes(desc) || o.placeName.includes(placeName)));
        if (!ord) return { state, receipt: { status: 'narrative_only', summary: '未找到待取件的既有订购或委托单。' } };
        let nextState = state;
        const pay = Number.isSafeInteger(item.实付尾款) ? item.实付尾款 : ord.balance;
        if (pay > 0) {
          if ((nextState.主角?.金币 ?? 0) < pay) {
            return { state, receipt: { status: 'blocked_funds', summary: `随身金币不足以支付尾款 ${pay} 金（已付定金 ${ord.deposit} 金仍有效保留）。`, reason: '金币不足' } };
          }
          nextState = clone(nextState);
          nextState.主角.金币 -= pay;
        }
        ord.status = 'completed';
        ord.completedDay = day;
        nextState = saveCityStore(nextState, city, store);
        return {
          state: nextState,
          receipt: {
            status: 'executed',
            summary: `已在「${ord.placeName}」验收取回「${ord.desc}」（已抵扣原定金 ${ord.deposit} 金，结清尾款 ${pay} 金，未重复扣费）。`
          }
        };
      }

      // Create new order or deposit
      let nextState = state;
      if (deposit > 0) {
        if ((nextState.主角?.金币 ?? 0) < deposit) {
          return { state, receipt: { status: 'blocked_funds', summary: `随身金币不足定金 ${deposit} 金，未下单扣款。`, reason: '金币不足' } };
        }
        nextState = clone(nextState);
        nextState.主角.金币 -= deposit;
      }
      const oid = makeId(action === '物品寄存' ? 'dep' : 'ord', `${placeName}:${desc}:${ctx.floorKey}`);
      if (action === '物品寄存') {
        city.deposits[oid] = { id: oid, placeName, npc, item: desc, feePaid: deposit, day, status: 'stored' };
      } else {
        city.orders[oid] = { id: oid, placeName, npc, desc, deposit, balance, orderDay: day, dueDay: day + waitDays, status: 'pending' };
      }
      if (npc) {
        city.acquaintances[npc] = {
          name: npc,
          place: placeName,
          lastDay: day,
          notes: [...(city.acquaintances[npc]?.notes || []).slice(-3), `第${day}日：${desc}${deposit ? `（已付${deposit}金）` : ''}`]
        };
      }
      nextState = saveCityStore(nextState, city, store);
      return {
        state: nextState,
        receipt: {
          status: 'executed',
          summary: action === '物品寄存'
            ? `已在「${placeName}」妥善寄存「${desc}」${deposit ? `（寄存费 ${deposit} 金）` : ''}，取回前不会遗失。`
            : `已在「${placeName}」登记${npc ? `（${npc}经办）` : ''}：「${desc}」，预计第 ${day + waitDays} 日可取${deposit ? `（已付定金 ${deposit} 金，余款 ${balance} 金到货结清）` : ''}。`,
          orderId: oid
        }
      };
    }

    // C) Long-term Acquaintance Memory (Sea Ward salon friend, regular tavern/shop familiarity — NO forced favor score!)
    if (['熟人往来', '结识人物', 'acquaintance_note'].includes(action)) {
      const npc = clean(item.人物 || item.姓名 || '', 60);
      if (!npc) return { state, receipt: { status: 'narrative_only', summary: '未指明人物姓名。' } };
      const city = getCityStore(state, store);
      const place = clean(item.地点 || state?.世界与场景?.当前地点 || '深水城', 80);
      const note = clean(item.内容 || item.备注 || evidence, 200);
      const prev = city.acquaintances[npc] || { name: npc, place, faction: clean(item.势力 || '', 40), joinedFaction: false, notes: [] };
      city.acquaintances[npc] = {
        ...prev,
        place,
        lastDay: day,
        // Knowing a faction member NEVER auto-enrolls the player in the faction!
        joinedFaction: prev.joinedFaction === true,
        notes: [...(prev.notes || []).slice(-4), `第${day}日（${place}）：${note}`]
      };
      const nextState = saveCityStore(state, city, store);
      return {
        state: nextState,
        receipt: {
          status: 'executed',
          summary: `已记下与「${npc}」的往来（${place}），再访时对方会记得这段交情（认识成员不代表自动加入其所属组织）。`
        }
      };
    }

    // D) Undercity & Sewer Continuous Exploration (Prepare -> Descend -> Explore -> Record Anchor -> Retreat -> Revisit)
    if (['井下准备', '下井探索', '井下推进', '暗渠探查', '撤回地表', 'undercity_action'].includes(action)) {
      const city = getCityStore(state, store);
      const uc = city.undercity;
      let nextState = clone(state);

      if (action === '井下准备') {
        const items = Array.isArray(item.物资) ? item.物资.map(x => clean(x, 40)) : ['绳索', '火把/照明', '干粮'];
        uc.supplies = [...new Set([...(uc.supplies || []), ...items])].slice(0, 12);
        nextState = saveCityStore(nextState, city, store);
        return { state: nextState, receipt: { status: 'executed', summary: `已完成井下探险准备（已备：${uc.supplies.join('、')}），仍留在哈欠门酒馆地表，待你决定是否下井。` } };
      }

      if (action === '撤回地表') {
        const surfaceLoc = clean(item.返回地点 || '哈欠门酒馆', 60);
        const surfaceWard = /暗渠|下水道/u.test(uc.returnAnchor || '') ? '深水城·码头区' : '深水城·城堡区';
        uc.inUndercity = false;
        uc.depth = 0;
        nextState.世界与场景 = { ...(nextState.世界与场景 ?? {}), 当前区域: surfaceWard, 当前地点: surfaceLoc };
        nextState = saveCityStore(nextState, city, store);
        return { state: nextState, receipt: { status: 'executed', summary: `已沿原路安全撤回地表「${surfaceLoc}」，此前探索记录与折返锚点（${uc.returnAnchor || '井下第一处歇脚台'}）完整保留，随时可再访。` } };
      }

      // Descend / Advance / Sewer exploration
      const isSewer = action === '暗渠探查';
      const areaName = clean(item.区域 || item.地点 || (isSewer ? '深水城下水道·外段砖渠' : '井下第一处歇脚台'), 80);
      const toll = !isSewer && !uc.inUndercity ? (Number.isSafeInteger(item.费用) ? item.费用 : 1) : 0; // Yawning Portal winch fee (1g standard)
      if (toll > 0 && (nextState.主角?.金币 ?? 0) >= toll) nextState.主角.金币 -= toll;
      uc.inUndercity = true;
      uc.depth = isSewer ? 1 : Math.max(1, Number(item.深度) || (uc.depth + 1));
      uc.returnAnchor = areaName;
      if (!uc.discoveredEntrances.includes(isSewer ? '城市下水道入口' : '哈欠门井口')) {
        uc.discoveredEntrances.push(isSewer ? '城市下水道入口' : '哈欠门井口');
      }
      if (!uc.exploredAreas.includes(areaName)) uc.exploredAreas.push(areaName);
      nextState.世界与场景 = { ...(nextState.世界与场景 ?? {}), 当前区域: '深水城·井下与城市下水道', 当前地点: areaName };
      nextState = saveCityStore(nextState, city, store);
      return {
        state: nextState,
        receipt: {
          status: 'executed',
          summary: `已进入「${areaName}」（已登记安全折返点${toll ? `；已付绞盘费 ${toll} 金` : ''}；探索与战斗沿用原生规则，可随时原路撤回地表）。`
        }
      };
    }

    return null;
  }

  // =========================================================================
  // 6. Compact Live City Memory Context for AI (<= 480 chars slice inside G2's 1600-char cap!)
  // =========================================================================
  function buildCityMemoryContext(state, playerMessage = '') {
    if (!state) return '';
    const fr = state?.拓展?.费伦自由纪;
    if (!(fr?.mode === 'faerun_free' && fr?.mode_locked === true)) return '';
    const day = Math.max(1, Number(state?.世界与场景?.经过天数) || 1);
    const city = getCityStore(state);
    const lines = [];

    // Due or active bookstore/carpenter orders
    const dueOrders = Object.values(city.orders).filter(o => o.status === 'pending' && day >= o.dueDay);
    if (dueOrders.length) {
      lines.push('【深水城到货/完工通知】' + dueOrders.slice(0, 3).map(o => `${o.placeName}（${o.npc || '店主'}）的「${o.desc}」已到货/完工（已付定金${o.deposit}金，余款${o.balance}金）`).join('；'));
    }
    const pendingOrders = Object.values(city.orders).filter(o => o.status === 'pending' && day < o.dueDay);
    if (pendingOrders.length && /书|订|家具|木|取|进展/u.test(playerMessage)) {
      lines.push('【进行中的城内订购】' + pendingOrders.slice(0, 2).map(o => `${o.placeName}「${o.desc}」预计第${o.dueDay}日可取`).join('；'));
    }
    const stored = Object.values(city.deposits).filter(d => d.status === 'stored');
    if (stored.length && /寄存|行李|箱|南门|商队|取/u.test(playerMessage)) {
      lines.push('【城内寄存物品】' + stored.slice(0, 2).map(d => `${d.placeName}寄存「${d.item}」`).join('；'));
    }
    const cPlaces = Object.values(city.customPlaces).filter(p => p.status === 'active');
    if (cPlaces.length) {
      lines.push('【玩家在深水城自建/租住场所】' + cPlaces.slice(-3).map(p => `${p.wardName}「${p.name}」(${p.ownership}${p.manager ? '·' + p.manager + '照看' : ''})`).join('；'));
    }
    const acqs = Object.values(city.acquaintances);
    if (acqs.length) {
      const hit = acqs.filter(a => playerMessage.includes(a.name) || String(state?.世界与场景?.当前地点 || '').includes(a.place));
      const show = (hit.length ? hit : acqs.slice(-2)).slice(0, 3);
      lines.push('【深水城熟人记忆】' + show.map(a => `${a.name}（${a.place}）：${(a.notes || []).slice(-1)[0] || '曾有往来'}`).join('；'));
    }
    if (city.undercity.inUndercity || (city.undercity.exploredAreas.length && /井|地下|下水道|暗渠|哈欠门|骷髅港/u.test(playerMessage))) {
      lines.push(`【井下/暗渠状态】${city.undercity.inUndercity ? '当前身处地下' : '当前在地表'}；已探：${city.undercity.exploredAreas.join('、') || '尚未下井'}；折返点：${city.undercity.returnAnchor || '无'}`);
    }
    const fest = describeSeasonFestival(day, fr.calendar);
    if (fest.festival) lines.push('【近期城邦节庆（可选参加）】' + fest.festival);

    return lines.join('\n').slice(0, 480);
  }

  const api = Object.freeze({
    WARDS,
    PLACES_45,
    DISAMBIGUATION,
    getCityStore,
    saveCityStore,
    resolveWaterdeepPlace,
    classifyMapPoint,
    formatDisambiguatedLabel,
    describeSeasonFestival,
    executeCityAction,
    buildCityMemoryContext
  });

  root.BG3WaterdeepCore = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(globalThis);
;(function(root){'use strict';
const NS='费伦图志',DIMS=Object.freeze({'sword-coast':[6420,4061],faerun:[7990,5635],waterdeep:[3560,7256],baldur:[1676,1062],neverwinter:[1600,1128],'icewind-dale':[5786,4008],chult:[3982,5232],menzoberranzan:[2773,2000],'kara-tur':[2445,2625]}),o=x=>!!x&&typeof x==='object'&&!Array.isArray(x),own=(x,k)=>Object.hasOwn(x??{},k),exact=(v,keys)=>o(v)&&Object.keys(v).length===keys.length&&keys.every(k=>own(v,k)),clone=x=>JSON.parse(JSON.stringify(x)),str=(v,n=120)=>typeof v==='string'&&v.length<=n&&!!v.trim()&&!/[<>\u0000-\u001f]/u.test(v),validId=v=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,119}$/u.test(v)&&!['constructor','prototype','__proto__'].includes(v);
const point=(v,custom=false)=>exact(v,['k','id','x','y','t'])&&own(DIMS,v.k)&&validId(v.id)&&str(v.t)&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=0&&v.y>=0&&v.x<=DIMS[v.k][0]&&v.y<=DIMS[v.k][1]&&(!custom||v.id.startsWith('user-'));
const empty=()=>({version:1,custom:[],plans:{}});
function validateStore(v){return (exact(v,['version','custom','plans'])||exact(v,['version','custom','plans','favorites'])&&Array.isArray(v.favorites)&&v.favorites.length<=500&&v.favorites.every(validId)&&new Set(v.favorites).size===v.favorites.length)&&v.version===1&&Array.isArray(v.custom)&&v.custom.length<=500&&v.custom.every(x=>point(x,true))&&new Set(v.custom.map(x=>x.id)).size===v.custom.length&&o(v.plans)&&Object.keys(v.plans).every(k=>own(DIMS,k)&&Array.isArray(v.plans[k])&&v.plans[k].length<=200&&v.plans[k].every(x=>point(x)&&x.k===k));}
function get(state){const p=state?.拓展?.[NS];if(p===undefined)return empty();if(!validateStore(p))throw Error('手札资料结构无法读取；请保留原档，勿覆盖。');return clone(p);}
function set(state,next,expected){if(!validateStore(next))throw Error('手札不合法：图层、坐标或条目超限。');if(expected!==undefined&&JSON.stringify(get(state))!==expected)throw Error('手札已有其他修改，请刷新重试。');return {...state,拓展:{...state.拓展,[NS]:clone(next)}};}
function strip(state){if(!own(state?.拓展,NS))return state;const ext={...state.拓展};delete ext[NS];return {...state,拓展:ext};}
const correspond=Object.freeze([
 ['wd_castle_ward','深水城·城堡区',['城堡区','Castle Ward','大市场','大集市','市集区','黑杖塔','哈欠门酒馆','呵欠之门酒馆','深水堡','皮尔吉伦宫','知识之泉'],[['waterdeep',1281,4187]]],
 ['wd_south_ward','深水城·南区',['南区','Southern Ward','South Ward','南门','South Gate','商队广场','交道广场','Waymoot','玉舞者'],[['waterdeep',2861,5228]]],
 ['wd_trades_ward','深水城·贸易区',['贸易区','Trades Ward','Trade Ward','百草炼金市集街口','百草炼金市集','行会公证柜','银鳞钱庄','车马行'],[['waterdeep',2472,3924]]],
 ['wd_dock_ward','深水城·码头区',['码头区','Dock Ward','第七栈桥与串龙酒馆街口','串龙酒馆','烤串巨龙酒馆','老索布洛布杂货店','老佐布洛布商店'],[['waterdeep',2079,5446]]],
 ['wd_north_ward','深水城·北区',['北区','North Ward','巨魔颅骨巷口与青藤茶廊','巨魔颅骨巷','巨魔颅小巷','书龙宝库','书龙宝藏书店','科瑞隆之冠','弯钉木工铺','虎眼侦探社','青藤花园茶廊'],[['waterdeep',2685,2526]]],
 ['wd_sea_ward','深水城·海港区（海区）',['海港区','海区','Sea Ward','月之殿','奇迹之殿','巧手之殿','幸运之塔','旧帆沙龙'],[['waterdeep',988,1337]]],
 ['wd_field_ward','深水城·野地区',['野地区','Field Ward','末移酒馆','共用烤炉'],[['waterdeep',2133,945]]],
 ['wd_city_of_dead','深水城·死者之城',['死者之城','亡者城','City of the Dead','守园人小屋'],[['waterdeep',2875,3530]]],
 ['wd_harbor','深水城·港湾与深水岛',['深水岛','Deepwater Isle','深水灯塔','Deepwater Beacon'],[['waterdeep',1306,6728]]],
 ['wd_south_gate','深水城·南区',['南门随商队入城','南门','South Gate'],[['waterdeep',3041,5994]]],
 ['waterdeep','深水城',['Waterdeep'],[['sword-coast',2892,1468],['faerun',2299,1301]]],
 ['daggerford','匕首滩',['Daggerford'],[['sword-coast',3106,1613],['faerun',2480,1442]]],
 ['amphail','安菲尔',['安菲爾','Amphail'],[['sword-coast',2904,1316],['faerun',2304,1181]]],
 ['neverwinter','无冬城',['Neverwinter'],[['sword-coast',2535,752],['faerun',1982,665]]],
 ['baldur','博德之门',["Baldur's Gate"],[['sword-coast',3381,2663],['faerun',2722,2347],['baldur',355,317]]]
]);
const assets=Object.freeze({wd_dock_warehouse:'wd_dock_ward','临港旧货栈':'wd_dock_ward',wd_herbal_apothecary:'wd_trades_ward','百草街角药房':'wd_trades_ward',wd_guild_workshop:'wd_trades_ward','行会工匠铺':'wd_trades_ward',wd_north_townhouse:'wd_north_ward','北区石砌联排宅':'wd_north_ward',wd_daggerford_inn:'daggerford','匕首滩河畔驿栈':'daggerford',wd_amphail_manor:'amphail','安菲尔青草马庄':'amphail'});
const norm=x=>String(x??'').trim().normalize('NFKC').toLowerCase().replace(/[·・]/gu,'·');
// P6-A: sidecar only. No coordinate or atlas point ID is rewritten.
const NW_RECORDS=Object.freeze([{"key":"NW01","placeKey":"NW01","id":"neverwinter-319-501","k":"neverwinter","c":"搁浅的利维坦","t":"Beached Leviathan","x":319,"y":501,"aliases":[],"category":"港口与食宿","secret":false,"city":true,"details":{"districtKey":"nw_district_blacklake","districtName":"黑湖区","title":"搁浅的利维坦","summary":"位于黑湖区南缘海岸，由一艘搁浅的三层巨型海船船体改造而成的粗犷酒馆。水手、打捞客、雇佣兵与走私者混杂其间；明面正常卖酒宿客，底层船舱与近水栈桥暗藏灰市消息。5e一手书未单列，沿用4e设定。","status":"active","aliases":["Beached Leviathan"]}},{"key":"NW02","placeKey":"NW02","id":"neverwinter-655-299","k":"neverwinter","c":"蓝湖","t":"Bluelake","x":655,"y":299,"aliases":["黑湖"],"category":"河流与过桥","secret":false,"city":true,"details":{"districtKey":"nw_district_blacklake","districtName":"黑湖区","title":"黑湖","summary":"黑湖区中心的深邃内湖，以湖水墨黑得名。1451 DR火山喷发后一度灰浊，至1492 DR渐复澄净。底图AideDD误标为Bluelake（蓝湖），此处以正史黑湖定名并保留蓝湖为兼容别名。","status":"active","aliases":["Blacklake","蓝湖","Bluelake"]}},{"key":"NW03","placeKey":"NW03","id":"neverwinter-927-222","k":"neverwinter","c":"裸板酒馆","t":"Board Laid Bare","x":927,"y":222,"aliases":["摊牌酒馆"],"category":"地方生活与信仰","secret":false,"city":true,"details":{"districtKey":"nw_district_blacklake","districtName":"黑湖区","title":"裸板食肆","summary":"2e时期位于东北城门内（黑湖区缘）的禁酒鲜鱼餐馆，以奶油大份鱼餐与家庭氛围著称，初译“酒馆”有误。4e/5e未证灾后存续，1492 DR若启用应标为后人重开的老字号。","status":"unverified","aliases":["The Board Laid Bare","裸板酒馆"]}},{"key":"NW04","placeKey":"NW04","id":"neverwinter-500-551","k":"neverwinter","c":"无冬堡","t":"Castle Never","x":500,"y":551,"aliases":[],"category":"城政与通行","secret":false,"city":true,"details":{"districtKey":"nw_district_enclave","districtName":"护城者飞地","title":"无冬堡","summary":"护城者飞地北缘的旧领主城堡，1451 DR重创半毁。至1492 DR仍处于局部封锁与缓慢修缮状态，护国公实际在正义之厅办公，未迁入此堡。","status":"ruin","aliases":["Castle Never"]}},{"key":"NW05","placeKey":"NW05","id":"neverwinter-1118-781","k":"neverwinter","c":"大裂隙","t":"Chasm","x":1118,"y":781,"aliases":[],"category":"遗址与发现","secret":false,"city":true,"details":{"districtKey":"nw_district_southeast","districtName":"东南重建区（原大裂隙）","title":"大裂隙","summary":"1451 DR霍特诺山喷发时撕裂城东南的法术瘟疫裂谷，4e时期曾不断涌出畸变体。约1485 DR被达古尔特请法师以强大魔法彻底封印，1492 DR地表已成东南重建区工地。","status":"historical","aliases":["The Chasm"]}},{"key":"NW06","placeKey":"NW06","id":"neverwinter-1392-450","k":"neverwinter","c":"斗篷塔","t":"Cloak Tower","x":1392,"y":450,"aliases":[],"category":"遗址与发现","secret":false,"city":true,"details":{"districtKey":"nw_district_river","districtName":"河区（塔区）","title":"斗篷塔","summary":"位于河区，原为繁星斗篷法师结社总部。1451 DR后荒废并受法术异变侵蚀，4e曾遭外敌觊觎。1492 DR因护国公严防法师结社抱团，该塔仍以残破警戒遗迹存在。","status":"ruin","aliases":["Cloak Tower"]}},{"key":"NW07","placeKey":"NW07","id":"neverwinter-377-383","k":"neverwinter","c":"丹纳尔的机械奇迹","t":"Dannar's Mechanical Marvels","x":377,"y":383,"aliases":[],"category":"商铺与谋生","secret":false,"city":true,"details":{"districtKey":"nw_district_blacklake","districtName":"黑湖区","title":"丹纳尔的机械奇迹","summary":"2e时期位于黑湖区、获瓦罗五星金币评价的侏儒与矮人发条机械奇物工坊。4e/5e一手设定未证实灾后存续，1492 DR可作灾前老号遗址或后人借牌重开的小作坊（属未证适配）。","status":"unverified","aliases":["Dannar's Mechanical Marvels"]}},{"key":"NW08","placeKey":"NW08","id":"neverwinter-315-640","k":"neverwinter","c":"码头","t":"Docks","x":315,"y":640,"aliases":[],"category":"港口与食宿","secret":false,"city":true,"details":{"districtKey":"码头","districtName":"码头","title":"码头","summary":"无冬河入海口的不冻深水港，灾后南并护城者飞地、北接黑湖区。1492 DR商船云集，是通往深水城、博德之门与南方港口的生命线，税吏与卫队把守甚严，亦暗藏走私与海员线人。","status":"active","aliases":["The Docks","Neverwinter Docks","Docks District"]}},{"key":"NW09","placeKey":"NW09","id":"neverwinter-612-566","k":"neverwinter","c":"海豚桥","t":"Dolphin Bridge","x":612,"y":566,"aliases":[],"category":"河流与过桥","secret":false,"city":true,"details":{"districtKey":"无冬河西段","districtName":"无冬河西段","title":"海豚桥","summary":"跨无冬河最西侧的著名雕像拱桥，桥身雕有海豚与海浪纹样，连接护城者飞地与黑湖区西侧，紧邻港口鱼市，1492 DR完好通车。","status":"active","aliases":["Dolphin Bridge"]}},{"key":"NW10","placeKey":"NW10","id":"neverwinter-386-525","k":"neverwinter","c":"浮木酒馆","t":"Driftwood Tavern","x":386,"y":525,"aliases":[],"category":"港口与食宿","secret":false,"city":true,"details":{"districtKey":"nw_district_blacklake","districtName":"黑湖区","title":"浮木酒馆","summary":"位于黑湖区的高价热门酒馆，老城遗民、佣兵、船长与各地旅人常在此聚会。","status":"active","aliases":["Driftwood Tavern"]}},{"key":"NW11","placeKey":"NW11","id":"neverwinter-1187-296","k":"neverwinter","c":"倒塌之塔","t":"Fallen Tower","x":1187,"y":296,"aliases":[],"category":"遗址与发现","secret":false,"city":true,"details":{"districtKey":"nw_district_river","districtName":"河区（塔区）","title":"倒塌之塔","summary":"河区标志性酒馆，建于百年前法师火手洛姆瑙维尔遭秘法兄弟会突袭自爆倾塌的塔基之上，每夜重演火焰坠落幻象。4e曾由独耳兽人经营作中立酒馆；5e兽人撤离后仍可作三教九流混杂的廉价传奇酒馆。 店主及1492 DR实际营业情况未经独立证实，使用旧址时按存档已有事实。","status":"unverified","aliases":["The Fallen Tower"]}},{"key":"NW12","placeKey":"NW12","id":"neverwinter-90-1034","k":"neverwinter","c":"渔夫浮筏","t":"Fisher's Float","x":90,"y":1034,"aliases":["渔夫浮桥","渔夫浮标"],"category":"港口与食宿","secret":false,"city":true,"details":{"title":"渔夫浮岩","summary":"4e时期飘浮于无冬城西南近海空域的法术瘟疫浮空地浮，由渔民行会占据俯瞰鱼群。5e第二次大分裂后多数地浮坠毁，该处存废未证，1492 DR可设为已坠海浅礁或少数幸存低空浮岩。","status":"unverified","aliases":["Fisher's Float","渔夫浮筏"]}},{"key":"NW13","placeKey":"NW13","id":"neverwinter-504-935","k":"neverwinter","c":"吉斯洋基人藏身处","t":"Githyanki hideout","x":504,"y":935,"aliases":[],"category":"遗址与发现","secret":true,"city":true},{"key":"NW14","placeKey":"NW14","id":"neverwinter-777-839","k":"neverwinter","c":"永逝墓园","t":"Neverdeath/Graveyard","x":777,"y":839,"aliases":["无死墓园","不死/墓地"],"category":"地方生活与信仰","secret":false,"city":true,"details":{"districtKey":"nw_district_neverdeath","districtName":"永逝墓园","title":"永逝墓园","summary":"永逝墓园由现役主墓区与北侧旧墓室区两处地图锚点共用资料。永逝墓园南西侧现役主墓区（承接底本双墓园首点），墓碑多刻提尔与奥格玛徽记，由提尔与凯兰沃神职日常巡守，供城民祭扫安葬。","status":"active","aliases":["Neverdeath Graveyard (Main)","永逝墓园","Graveyard","Neverdeath Graveyard (Old Crypts)","永逝墓园·主墓区","永逝墓园·旧墓室区"]}},{"key":"NW15","placeKey":"NW14","id":"neverwinter-687-929","k":"neverwinter","c":"永逝墓园","t":"Neverdeath/Graveyard","x":687,"y":929,"aliases":["无死墓园","不死/墓地"],"category":"地方生活与信仰","secret":false,"city":true,"details":{"districtKey":"nw_district_neverdeath","districtName":"永逝墓园","title":"永逝墓园","summary":"永逝墓园由现役主墓区与北侧旧墓室区两处地图锚点共用资料。永逝墓园南西侧现役主墓区（承接底本双墓园首点），墓碑多刻提尔与奥格玛徽记，由提尔与凯兰沃神职日常巡守，供城民祭扫安葬。","status":"active","aliases":["Neverdeath Graveyard (Main)","永逝墓园","Graveyard","Neverdeath Graveyard (Old Crypts)","永逝墓园·主墓区","永逝墓园·旧墓室区"]}},{"key":"NW16","placeKey":"NW16","id":"neverwinter-379-667","k":"neverwinter","c":"正义之厅","t":"Hall of Justice","x":379,"y":667,"aliases":["正义大厅","司法厅"],"category":"城政与通行","secret":false,"city":true,"details":{"districtKey":"nw_district_enclave","districtName":"护城者飞地","title":"正义之厅","summary":"位于护城者飞地，原为提尔大神殿；4e改归托姆并兼作护国公府，5e提尔复活后信仰回归。1492 DR此处同时是全城最高司法宗教殿堂与达古尔特·尼弗伯爵的政务办公中枢。","status":"active","aliases":["Hall of Justice"]}},{"key":"NW17","placeKey":"NW17","id":"neverwinter-659-393","k":"neverwinter","c":"千面屋","t":"House of a Thousand Faces","x":659,"y":393,"aliases":[],"category":"地方生活与信仰","secret":false,"city":true,"details":{"districtKey":"nw_district_blacklake","districtName":"黑湖区","title":"千面屋","summary":"位于黑湖区，由灾前精品成衣店改建的酒馆兼旅店（1金币/夜），厅内遍布镜子与穿旧时服饰的人偶。","status":"active","aliases":["House of a Thousand Faces"]}},{"key":"NW18","placeKey":"NW18","id":"neverwinter-768-578","k":"neverwinter","c":"知识之殿","t":"House of Knowledge","x":768,"y":578,"aliases":["知识之家"],"category":"地方生活与信仰","secret":false,"city":true,"details":{"districtKey":"nw_district_enclave","districtName":"护城者飞地","title":"知识之殿","summary":"护城者飞地的奥格玛神殿与城邦大图书馆。1451 DR火山喷发损毁惨重，4e几近空壳；至1492 DR正持续修复并重开部分馆藏，学者高价征求灾前散佚孤本与城外古迹拓片。","status":"active","aliases":["House of Knowledge"]}},{"key":"NW19","placeKey":"NW19","id":"neverwinter-566-897","k":"neverwinter","c":"铁壶旅馆","t":"Iron Flagon Inn","x":566,"y":897,"aliases":[],"category":"商铺与谋生","secret":false,"city":true,"details":{"title":"铁壶旅馆","summary":"非威世智官方正史地点，源自AideDD地图与第三方社群指南，置于护城者飞地市集附近，作平价热闹的冒险者落脚与私活中转旅馆兼容保留。","status":"unverified","aliases":["Iron Flagon Inn"],"districtKey":"nw_district_enclave","districtName":"护城者飞地"}},{"key":"NW20","placeKey":"NW20","id":"neverwinter-349-404","k":"neverwinter","c":"杰索精品店","t":"Jaesor's Fineware","x":349,"y":404,"aliases":[],"category":"商铺与谋生","secret":false,"city":true,"details":{"districtKey":"nw_district_blacklake","districtName":"黑湖区","title":"杰索精品店","summary":"2e时期老城中由林迪尔家族等经营的精致器皿工艺作坊，呼应无冬城巧手传统。4e/5e一手设定未证灾后存续，1492 DR启用须标未证/后人复业。","status":"unverified","aliases":["Jaesor's Fineware"]}},{"key":"NW21","placeKey":"NW21","id":"neverwinter-298-444","k":"neverwinter","c":"万币钱庄","t":"Manycoins Moneylending","x":298,"y":444,"aliases":[],"category":"商铺与谋生","secret":false,"city":true,"details":{"districtKey":"nw_district_blacklake","districtName":"黑湖区","title":"万币钱庄","summary":"2e时期黑湖区的知名放贷与货币兑付铺。4e/5e正史未复现；1492 DR城内金融以沃金信徒与税务署为主，该铺仅可作未证重开的老字号。","status":"unverified","aliases":["Manycoins Moneylending"]}},{"key":"NW22","placeKey":"NW22","id":"neverwinter-648-614","k":"neverwinter","c":"马斯卡多的地图和传说","t":"Maskado's Maps and Legends","x":648,"y":614,"aliases":[],"category":"商铺与谋生","secret":false,"city":true,"details":{"districtKey":"nw_district_blacklake","districtName":"黑湖区","title":"马斯卡多的地图和传说","summary":"2e时期获瓦罗五星金币的地图与北地秘闻名铺。4e/5e正史未明言灾后存续，1492 DR若启用须标为后人重开的旧图店，勿默认原店主健在。","status":"unverified","aliases":["Maskado's Maps & Legends"]}},{"key":"NW23","placeKey":"NW23","id":"neverwinter-1277-466","k":"neverwinter","c":"商人会馆","t":"Merchant Guild Hall","x":1277,"y":466,"aliases":[],"category":"城政与通行","secret":false,"city":true,"details":{"districtKey":"nw_district_river","districtName":"河区（塔区）","title":"商人会馆","summary":"位于河区商人广场旧址。因5e《剑湾冒险者指南》明确达古尔特严禁新设强力行会，1492 DR该建筑绝非自治行会总部，仅能作旧址残楼、普通商栈或商贾怀旧聚会点。","status":"ruin","aliases":["Merchant Guild Hall"]}},{"key":"NW24","placeKey":"NW24","id":"neverwinter-187-633","k":"neverwinter","c":"月石面具","t":"Moonstone Mask","x":187,"y":633,"aliases":["月亮石面具","月光石面具"],"category":"港口与食宿","secret":false,"city":true,"details":{"districtKey":"nw_district_enclave","districtName":"护城者飞地","title":"月石面具","summary":"护城者飞地最奢华神秘的戴面具欢宴厅、酒馆与旅店，4e曾坐落于低空浮岩，5e仍确认其顶级社交与情报地位（高石台/阶桥接入）。来宾多戴面具匿名交际，各地旅客与名流云集。","status":"active","aliases":["The Moonstone Mask"]}},{"key":"NW25","placeKey":"NW25","id":"neverwinter-401-369","k":"neverwinter","c":"静默鲁特琴酒馆","t":"Mute Lute","x":401,"y":369,"aliases":["无声鲁特琴","弱音鲁特琴"],"category":"地方生活与信仰","secret":false,"city":true,"details":{"districtKey":"nw_district_blacklake","districtName":"黑湖区","title":"哑琴酒馆","summary":"2e时期黑湖区以禁乐静饮著称的特色酒馆。4e/5e一手设定未证灾后存续，1492 DR启用须标为未证复业。","status":"unverified","aliases":["The Mute Lute","静默鲁特琴酒馆"]}},{"key":"NW26","placeKey":"NW26","id":"neverwinter-1134-561","k":"neverwinter","c":"无冬河","t":"Neverwinter River","x":1134,"y":561,"aliases":[],"category":"河流与过桥","secret":false,"city":true,"details":{"title":"无冬河","summary":"发源于霍特诺山脚、贯穿无冬森林与无冬城中心注入宝剑海的终年温热河流，使无冬城港口终年不冻且冬季花开不断，是城邦命脉。","status":"active","aliases":["Neverwinter River"],"districtKey":"无冬河","districtName":"无冬河"}},{"key":"NW27","placeKey":"NW27","id":"neverwinter-698-854","k":"neverwinter","c":"海妖会旧址","t":"Old Kraken Society building","x":698,"y":854,"aliases":["克拉肯结社旧址","老海妖协会大楼"],"category":"遗址与发现","secret":true,"city":true},{"key":"NW28","placeKey":"NW28","id":"neverwinter-113-97","k":"neverwinter","c":"海盗的天空要塞","t":"Pirates' Skyhold","x":113,"y":97,"aliases":[],"category":"遗址与发现","secret":true,"city":true},{"key":"NW29","placeKey":"NW29","id":"neverwinter-1289-291","k":"neverwinter","c":"淑妮圣园","t":"Sacred Park of Sune","x":1289,"y":291,"aliases":["苏尼神圣公园"],"category":"地方生活与信仰","secret":false,"city":true,"details":{"districtKey":"nw_district_river","districtName":"河区（塔区）","title":"淑妮圣园","summary":"位于河区，无冬城素有崇敬淑妮与冬日花市的传统，但“淑妮圣园”专属地标名出自AideDD与第三方社群指南。1492 DR可作灾后荒芜、信徒正试图重耕复花的花园遗址。","status":"unverified","aliases":["Sacred Park of Sune"]}},{"key":"NW30","placeKey":"NW30","id":"neverwinter-998-274","k":"neverwinter","c":"月之碎片","t":"Shard of the Moon","x":998,"y":274,"aliases":[],"category":"地方生活与信仰","secret":false,"city":true,"details":{"districtKey":"nw_district_river","districtName":"河区（塔区）","title":"月之碎片","summary":"河区天际传说中的净化白塔；1492 DR去向未证。","status":"unverified","aliases":["Shard of the Moon","Shard of Night","暗夜碎片"]}},{"key":"NW31","placeKey":"NW31","id":"neverwinter-746-755","k":"neverwinter","c":"光辉骑士军械店","t":"Shining Knight Arms and Armor","x":746,"y":755,"aliases":["光辉骑士武器和铠甲"],"category":"商铺与谋生","secret":false,"city":true,"details":{"title":"光辉骑士军械店","summary":"源自3e电子游戏《无冬之夜1》（1372 DR）原城市核心区的著名军械铁匠铺。历经百年与火山灾变，4e/5e正史未记其存续，1492 DR仅可作借旧店名重开的护城者飞地军械铺。","status":"unverified","aliases":["Shining Knight Arms & Armor"],"districtKey":"nw_district_enclave","districtName":"护城者飞地"}},{"key":"NW32","placeKey":"NW32","id":"neverwinter-1038-685","k":"neverwinter","c":"耀蛇旅店","t":"Shining Serpent Inn","x":1038,"y":685,"aliases":["闪亮蛇旅馆"],"category":"地方生活与信仰","secret":false,"city":true,"details":{"districtKey":"nw_district_southeast","districtName":"东南重建区（原大裂隙）","title":"耀蛇旅店","summary":"昔日位于乞丐巢穴区的四层豪华大旅店，以银蛇绣纹浴袍闻名。正史明确其已毁于1451 DR霍特诺山喷发与大裂隙，1492 DR原址已成东南重建区填平空地，不再营业。","status":"historical","aliases":["Shining Serpent Inn"]}},{"key":"NW33","placeKey":"NW33","id":"neverwinter-456-647","k":"neverwinter","c":"睡龙桥","t":"Sleeping Dragon Bridge","x":456,"y":647,"aliases":[],"category":"河流与过桥","secret":false,"city":true,"details":{"districtKey":"无冬河东段","districtName":"无冬河东段","title":"睡龙桥","summary":"跨无冬河最东侧的雕像拱桥，桥身雕作盘卧沉睡巨龙，连接护城者飞地/永逝区侧与河区。4e曾因河区战乱受损，1492 DR已修复通车，为东出城门要冲。","status":"active","aliases":["Sleeping Dragon Bridge"]}},{"key":"NW34","placeKey":"NW34","id":"neverwinter-334-642","k":"neverwinter","c":"塔马伦商行","t":"Tarmalune Trade House","x":334,"y":642,"aliases":["塔玛鲁恩贸易公司"],"category":"港口与食宿","secret":false,"city":true,"details":{"districtKey":"nw_district_enclave","districtName":"护城者飞地","title":"塔马伦商行","summary":"位于护城者飞地/码头南侧，4e原为来自回归艾伯尔城邦塔马伦的海外商栈。5e第二次大分裂后艾伯尔与托瑞尔重新分离，母港断绝，1492 DR仅可作滞留商帮遗留产业或已转手本土商栈。","status":"unverified","aliases":["Tarmalune Trade House"]}},{"key":"NW35","placeKey":"NW35","id":"neverwinter-561-474","k":"neverwinter","c":"无冬城沃金神殿","t":"Temple of Waukeen Neverwinter","x":561,"y":474,"aliases":["沃金无冬神庙"],"category":"地方生活与信仰","secret":false,"city":true,"details":{"districtKey":"nw_district_blacklake","districtName":"黑湖区","title":"无冬城沃金神殿","summary":"位于黑湖区（亦关联河区沃金大道），随着无冬城重建与商路复兴成为重要宗教商贸机构，兼办商契公证与资金托管，与护国公既合作又互相提防。","status":"active","aliases":["Temple of Waukeen (Neverwinter)"]}},{"key":"NW36","placeKey":"NW36","id":"neverwinter-345-755","k":"neverwinter","c":"背叛者之墓","t":"Tomb of the Betrayers","x":345,"y":755,"aliases":[],"category":"遗址与发现","secret":true,"city":true},{"key":"NW37","placeKey":"NW37","id":"neverwinter-657-645","k":"neverwinter","c":"慰藉之塔","t":"Tower of Solace","x":657,"y":645,"aliases":["安慰之塔"],"category":"地方生活与信仰","secret":false,"city":true,"details":{"districtKey":"nw_district_river","districtName":"河区（塔区）","title":"慰藉之塔","summary":"收录于FR Wiki无冬城地点索引与AideDD地图，但未查见5e核心规则书中的1492 DR现状细目。保留编号与名称，标记为现状未证，桌面可作荒废旧塔或清修疗愈塔。","status":"unverified","aliases":["Tower of Solace"]}},{"key":"NW38","placeKey":"NW38","id":"neverwinter-477-729","k":"neverwinter","c":"利刃商行","t":"Trade of Blades","x":477,"y":729,"aliases":["刀锋商行","刀片贸易"],"category":"商铺与谋生","secret":false,"city":true,"details":{"districtKey":"nw_district_enclave","districtName":"护城者飞地","title":"利刃商行","summary":"位于护城者飞地，表面为武器军械铺，实为全城最活跃的雇佣兵招募、护卫中介与悬赏发布中心，极其契合1492 DR无冬城依赖佣兵与冒险者的社会生态。","status":"active","aliases":["Trade of Blades"]}},{"key":"NW39","placeKey":"NW39","id":"neverwinter-524-329","k":"neverwinter","c":"维尔加德庄园","t":"Vellgard Manor","x":524,"y":329,"aliases":[],"category":"地方生活与信仰","secret":false,"city":true,"details":{"districtKey":"nw_district_blacklake","districtName":"黑湖区","title":"维尔加德庄园","summary":"黑湖区一座带厚重铁门与内墙的坚固大宅。","status":"unverified","aliases":["Vellgard Manor"]}},{"key":"NW40","placeKey":"NW40","id":"neverwinter-814-691","k":"neverwinter","c":"护城者之墙","t":"Wall","x":814,"y":691,"aliases":["裂隙城墙","墙"],"category":"城政与通行","secret":false,"city":true,"details":{"districtKey":"nw_district_enclave","districtName":"护城者飞地","title":"护城者之墙","summary":"4e时期为阻挡大裂隙涌出法术瘟疫怪物而在护城者飞地东侧筑起的城内防线。约1485 DR大裂隙封印后防魔职能终结，1492 DR石料多已拆用于东南重建，仅存残段作地界与哨卡。","status":"ruin","aliases":["The Wall","Wall of the Protector"]}},{"key":"NW41","placeKey":"NW41","id":"neverwinter-562-636","k":"neverwinter","c":"飞龙桥","t":"Winged Wyvern Bridge","x":562,"y":636,"aliases":["翼龙桥","有翼飞龙桥"],"category":"河流与过桥","secret":false,"city":true,"details":{"districtKey":"无冬河中段","districtName":"无冬河中段","title":"翼龙桥","summary":"跨无冬河中段的雕像拱桥，雕作展翅双足飞龙，连接护城者飞地主干道与河北岸。全城车马最繁、卫队查验与布告张贴最密的交通咽喉。","status":"active","aliases":["Winged Wyvern Bridge","飞龙桥"]}},{"key":"NW42","placeKey":"NW42","id":"neverwinter-607-697","k":"neverwinter","c":"冬盾卫队总部","t":"Wintershield Watchmen HQ","x":607,"y":697,"aliases":["冬盾守望者总部"],"category":"城政与通行","secret":false,"city":true,"details":{"districtKey":"nw_district_enclave","districtName":"护城者飞地","title":"冬盾卫队总部","summary":"护城者飞地内的城防治安中枢。4e时期称冬盾卫队，5e《剑湾冒险者指南》多统称为无冬城卫队，由明萨恩雇佣兵骨干与本土新兵混编，负责巡街、城门盘查与治安拘捕。","status":"active","aliases":["Wintershield Watchmen HQ","无冬城卫队总部","Neverwinter Guard HQ"]}},{"key":"NR-neverwinter-river","placeKey":"NR-neverwinter-river","id":"sword-coast-2576-738","k":"sword-coast","c":"无冬河","t":"Neverwinter River","x":2576,"y":738,"aliases":[],"category":"河谷与林地","secret":false,"city":false},{"key":"NR-neverwinter-wood","placeKey":"NR-neverwinter-wood","id":"sword-coast-2705-638","k":"sword-coast","c":"无冬森林","t":"Neverwinter Wood","x":2705,"y":638,"aliases":[],"category":"河谷与林地","secret":false,"city":false},{"key":"NR-neverwinter-wood","placeKey":"NR-neverwinter-wood","id":"faerun-2133-620","k":"faerun","c":"无冬森林","t":"Neverwinter Wood","x":2133,"y":620,"aliases":[],"category":"河谷与林地","secret":false,"city":false},{"key":"NR-mount-hotenow","placeKey":"NR-mount-hotenow","id":"sword-coast-2589-612","k":"sword-coast","c":"霍特诺山","t":"Mount Hotenow","x":2589,"y":612,"aliases":[],"category":"河谷与林地","secret":false,"city":false},{"key":"NR-thundertree","placeKey":"NR-thundertree","id":"sword-coast-2622-758","k":"sword-coast","c":"雷鸣之树","t":"Thundertree","x":2622,"y":758,"aliases":[],"category":"河谷与林地","secret":false,"city":false},{"key":"NR-thundertree","placeKey":"NR-thundertree","id":"faerun-2064-662","k":"faerun","c":"雷鸣之树","t":"Thundertree","x":2064,"y":662,"aliases":[],"category":"河谷与林地","secret":false,"city":false},{"key":"NR-falcon-s-hunting-lodge","placeKey":"NR-falcon-s-hunting-lodge","id":"sword-coast-2760-739","k":"sword-coast","c":"猎鹰狩猎木屋","t":"Falcon's Hunting Lodge","x":2760,"y":739,"aliases":["猎鹰狩猎旅馆"],"category":"河谷与林地","secret":false,"city":false},{"key":"NR-logger-s-camp","placeKey":"NR-logger-s-camp","id":"sword-coast-2682-717","k":"sword-coast","c":"伐木工营地","t":"Logger's Camp","x":2682,"y":717,"aliases":[],"category":"河谷与林地","secret":false,"city":false},{"key":"NR-helm-s-hold","placeKey":"NR-helm-s-hold","id":"sword-coast-2606-790","k":"sword-coast","c":"海姆之握","t":"Helm's Hold","x":2606,"y":790,"aliases":[],"category":"近郊与海岸","secret":false,"city":false},{"key":"NR-helm-s-hold","placeKey":"NR-helm-s-hold","id":"faerun-2007-683","k":"faerun","c":"海姆之握","t":"Helm's Hold","x":2007,"y":683,"aliases":[],"category":"近郊与海岸","secret":false,"city":false},{"key":"NR-port-llast","placeKey":"NR-port-llast","id":"sword-coast-2487-674","k":"sword-coast","c":"终北港","t":"Port Llast","x":2487,"y":674,"aliases":[],"category":"近郊与海岸","secret":false,"city":false},{"key":"NR-port-llast","placeKey":"NR-port-llast","id":"faerun-1941-590","k":"faerun","c":"终北港","t":"Port Llast","x":1941,"y":590,"aliases":[],"category":"近郊与海岸","secret":false,"city":false},{"key":"NR-leilon","placeKey":"NR-leilon","id":"sword-coast-2640-1028","k":"sword-coast","c":"雷隆镇","t":"Leilon","x":2640,"y":1028,"aliases":[],"category":"近郊与海岸","secret":false,"city":false},{"key":"NR-leilon","placeKey":"NR-leilon","id":"faerun-2073-917","k":"faerun","c":"雷隆镇","t":"Leilon","x":2073,"y":917,"aliases":[],"category":"近郊与海岸","secret":false,"city":false},{"key":"NR-stormwreck-isle","placeKey":"NR-stormwreck-isle","id":"sword-coast-2526-791","k":"sword-coast","c":"风暴沉船岛","t":"Stormwreck Isle","x":2526,"y":791,"aliases":[],"category":"近郊与海岸","secret":false,"city":false},{"key":"NR-stormwreck-isle","placeKey":"NR-stormwreck-isle","id":"faerun-1976-706","k":"faerun","c":"风暴沉船岛","t":"Stormwreck Isle","x":1976,"y":706,"aliases":[],"category":"近郊与海岸","secret":false,"city":false},{"key":"NR-phandalin","placeKey":"NR-phandalin","id":"sword-coast-2713-963","k":"sword-coast","c":"凡达林","t":"Phandalin","x":2713,"y":963,"aliases":[],"category":"内陆支路","secret":false,"city":false},{"key":"NR-phandalin","placeKey":"NR-phandalin","id":"faerun-2136-865","k":"faerun","c":"凡达林","t":"Phandalin","x":2136,"y":865,"aliases":[],"category":"内陆支路","secret":false,"city":false},{"key":"NR-triboar-trail","placeKey":"NR-triboar-trail","id":"sword-coast-2777-831","k":"sword-coast","c":"三猪小径","t":"Triboar Trail","x":2777,"y":831,"aliases":[],"category":"内陆支路","secret":false,"city":false},{"key":"NR-cragmaw-castle","placeKey":"NR-cragmaw-castle","id":"sword-coast-2696-832","k":"sword-coast","c":"岳颚堡","t":"Cragmaw Castle","x":2696,"y":832,"aliases":[],"category":"内陆支路","secret":true,"city":false},{"key":"NR-cragmaw-hideout","placeKey":"NR-cragmaw-hideout","id":"sword-coast-2633-904","k":"sword-coast","c":"岳颚藏身处","t":"Cragmaw Hideout","x":2633,"y":904,"aliases":["岩喉藏身处"],"category":"内陆支路","secret":true,"city":false},{"key":"NR-neverwinter","placeKey":"NR-neverwinter","id":"sword-coast-2535-752","k":"sword-coast","c":"无冬城","t":"Neverwinter","x":2535,"y":752,"aliases":[],"category":"地图接驳","secret":false,"city":false},{"key":"NR-neverwinter","placeKey":"NR-neverwinter","id":"faerun-1982-665","k":"faerun","c":"无冬城","t":"Neverwinter","x":1982,"y":665,"aliases":[],"category":"地图接驳","secret":false,"city":false},{"key":"NR-waterdeep","placeKey":"NR-waterdeep","id":"sword-coast-2892-1468","k":"sword-coast","c":"深水城","t":"Waterdeep","x":2892,"y":1468,"aliases":[],"category":"地图接驳","secret":false,"city":false},{"key":"NR-waterdeep","placeKey":"NR-waterdeep","id":"faerun-2299-1301","k":"faerun","c":"深水城","t":"Waterdeep","x":2299,"y":1301,"aliases":[],"category":"地图接驳","secret":false,"city":false},{"key":"NR-luskan","placeKey":"NR-luskan","id":"sword-coast-2456-449","k":"sword-coast","c":"陆斯坎","t":"Luskan","x":2456,"y":449,"aliases":[],"category":"地图接驳","secret":false,"city":false},{"key":"NR-luskan","placeKey":"NR-luskan","id":"faerun-1907-404","k":"faerun","c":"陆斯坎","t":"Luskan","x":1907,"y":404,"aliases":[],"category":"地图接驳","secret":false,"city":false},{"key":"NR-high-road","placeKey":"NR-high-road","id":"sword-coast-2768-1339","k":"sword-coast","c":"大公路","t":"High Road","x":2768,"y":1339,"aliases":[],"category":"地图接驳","secret":false,"city":false},{"key":"NR-the-high-road","placeKey":"NR-the-high-road","id":"faerun-2044-771","k":"faerun","c":"大公路","t":"The High Road","x":2044,"y":771,"aliases":["大路"],"category":"地图接驳","secret":false,"city":false},{"key":"NR-triboar","placeKey":"NR-triboar","id":"sword-coast-2989-823","k":"sword-coast","c":"三猪镇","t":"Triboar","x":2989,"y":823,"aliases":[],"category":"地图接驳","secret":false,"city":false},{"key":"NR-triboar","placeKey":"NR-triboar","id":"faerun-2388-743","k":"faerun","c":"三猪镇","t":"Triboar","x":2388,"y":743,"aliases":[],"category":"地图接驳","secret":false,"city":false},{"key":"NR-gauntlgrym","placeKey":"NR-gauntlgrym","id":"sword-coast-2614-597","k":"sword-coast","c":"冈特格瑞姆","t":"Gauntlgrym","x":2614,"y":597,"aliases":[],"category":"远景保留","secret":false,"city":false},{"key":"NR-gauntlgrym","placeKey":"NR-gauntlgrym","id":"faerun-2046-524","k":"faerun","c":"冈特格瑞姆","t":"Gauntlgrym","x":2046,"y":524,"aliases":[],"category":"远景保留","secret":false,"city":false},{"key":"NR-dread-ring","placeKey":"NR-dread-ring","id":"sword-coast-2687-766","k":"sword-coast","c":"恐惧之环","t":"Dread Ring","x":2687,"y":766,"aliases":["恐惧圣环"],"category":"远景保留","secret":true,"city":false},{"key":"NR-new-sharandar","placeKey":"NR-new-sharandar","id":"sword-coast-2649-638","k":"sword-coast","c":"新夏朗达","t":"New Sharandar","x":2649,"y":638,"aliases":["新沙兰达尔"],"category":"远景保留","secret":true,"city":false},{"key":"NR-icespire-peak","placeKey":"NR-icespire-peak","id":"sword-coast-2829-924","k":"sword-coast","c":"冰塔峰","t":"Icespire Peak","x":2829,"y":924,"aliases":[],"category":"远景保留","secret":false,"city":false},{"key":"NR-icespire-peak","placeKey":"NR-icespire-peak","id":"faerun-2231-817","k":"faerun","c":"冰塔峰","t":"Icespire Peak","x":2231,"y":817,"aliases":[],"category":"远景保留","secret":false,"city":false},{"key":"NR-icespire-hold","placeKey":"NR-icespire-hold","id":"sword-coast-2903-908","k":"sword-coast","c":"冰塔要塞","t":"Icespire Hold","x":2903,"y":908,"aliases":[],"category":"远景保留","secret":true,"city":false},{"key":"NR-tower-of-storms","placeKey":"NR-tower-of-storms","id":"sword-coast-2575-969","k":"sword-coast","c":"风暴之塔","t":"Tower of Storms","x":2575,"y":969,"aliases":[],"category":"远景保留","secret":false,"city":false}]);
const nwNorm=x=>String(x??'').normalize('NFKC').trim().toLowerCase().replace(/[・･]/g,'·');
const nwBreak=/^[·（(:：/／\s-]+/u;
function nwCityContext(value){
 const v=nwNorm(value); if(/^(?:neverwinter\s+(?:river|wood)|无冬河|无冬森林)/u.test(v))return false;
 return v==='无冬城'||v==='neverwinter'||v==='never winter'||/(?:^|[·（(:：/／\s])(?:无冬城|neverwinter)(?=$|[·（(:：/／\s])/u.test(v);
}
function nwPlaceNames(row){
 return [row.key,row.placeKey,row.id,row.c,row.t,...row.aliases,row.details?.title,...(row.details?.aliases||[])].filter(Boolean).map(nwNorm);
}
function nwExact(value,row){
 let x=nwNorm(value);
 if(nwPlaceNames(row).includes(x))return true;
 // A city-qualified public map location may carry a short explanatory parenthesis.
 if(row.city){
  x=x.replace(/^(?:无冬城|neverwinter)[·（(:：/／\s]+/u,'').replace(/[）)]$/u,'');
  return nwPlaceNames(row).some(n=>x===n);
 }
 return false;
}
function nwExactCityLocation(loc,region,row){
 if(!row.city||!nwCityContext(region)&&!nwCityContext(loc))return false;
 const val=nwNorm(loc).replace(/^(?:无冬城|neverwinter)[·（(:：/／\s]+/u,'').replace(/[）)]$/u,'');
 return nwPlaceNames(row).includes(val)||nwPlaceNames(row).includes(nwNorm(loc));
}
function nwDiscovered(state){
 const reg=state?.拓展?.费伦自由纪?.location_registry??{};
 const sc=state?.世界与场景??{};
 const found=[];
 for(const row of NW_RECORDS){
  if(!row.secret)continue;
  // Trust only a confirmed visit in existing state, or a current exact actual scene. Generic mention/route draft/favourite is not a discovery.
  const visited=Object.entries(reg).some(([key,r])=>{
   if(!r||!(Number(r.visited_day)>0))return false;
   // Explicit stable key, not a title substring or named location in a different city.
   if([row.key,row.placeKey,row.id].includes(key))return true;
   return row.city?nwExactCityLocation(r.name,r.region,row):nwExact(r.name,row);
  });
  const here=row.city?nwExactCityLocation(sc.当前地点,sc.当前区域,row):nwExact(sc.当前地点,row)&&(!nwCityContext(sc.当前区域)||nwExact(sc.当前区域,row));
  if(visited||here)found.push(row.id);
 }
 return found;
}
function nwMakeRow(r,rows=[r]){
 return [r.id,r.city?'无冬城·'+r.c:r.c,[r.t,r.c,...r.aliases],rows.map(x=>[x.k,x.x,x.y])];
}
function nwResolve(value,region='',state=null){
 const x=nwNorm(value),scoped=nwCityContext(region)||nwCityContext(value);
 if(!x)return null;
 // Non-city geography first (Neverwinter River/Wood and High Road retain separate physical anchors).
 const exactId=NW_RECORDS.find(r=>r.id===value||r.key===value);
 const discovered=state?new Set(nwDiscovered(state)):new Set;
 if(exactId)return exactId.secret&&!discovered.has(exactId.id)?null:nwMakeRow(exactId);
 // Physical city location must be city-scoped; city-level records retain the actual cross-layer coordinates.
 if(scoped){
  const cityRows=NW_RECORDS.filter(r=>r.city&&nwExactCityLocation(value,region,r)&&(!r.secret||discovered.has(r.id)));
  if(cityRows.length===1)return nwMakeRow(cityRows[0]);
  // Two cemetery map pins describe one place. Do not guess a precise position when no distinct point ID is available.
  if(cityRows.length>1&&cityRows.every(y=>y.placeKey===cityRows[0].placeKey))return ['nw_named_'+cityRows[0].placeKey,'无冬城·'+cityRows[0].c,[],[]];
 }
 // No ordinary unqualified city names like Docks or Bridge are interpreted as a Neverwinter district.
 const localAlias=NW_RECORDS.find(r=>r.city&&r.c.startsWith('无冬城')&&nwPlaceNames(r).includes(x));
 if(localAlias&&!localAlias.secret)return nwMakeRow(localAlias);
 const rr=NW_RECORDS.filter(r=>!r.city&&r.key!=='NR-neverwinter'&&nwPlaceNames(r).includes(x)&&(!r.secret||discovered.has(r.id)));
 if(rr.length&&!scoped){
  const same=rr.filter(y=>y.placeKey===rr[0].placeKey);
  return nwMakeRow(same[0],same);
 }
 if(nwCityContext(value)){
  // Unknown or custom address: broad city references only, never invent a precise city pin.
  const p=NW_RECORDS.filter(r=>r.key==='NR-neverwinter');
  return ['neverwinter','无冬城',['Neverwinter'],p.map(r=>[r.k,r.x,r.y])];
 }
 return null;
}

function locate(value,region='',state=null){const nw=nwResolve(value,region,state);if(nw)return nw;if(nwCityContext(value)||nwCityContext(region))return null;const x=norm(value);if(!x||/半位面|天堂山|深渊|地狱领域|荒野浮庭|天界圣域|灵魂半位面/u.test(x))return null;const aid=assets[x]??assets[value];const row=correspond.find(r=>r[0]===aid||[r[0],r[1],...r[2]].some(t=>norm(t)===x||norm(t).length>=3&&x.startsWith(norm(t))&&/^[·（(:：\s]/u.test(x.slice(norm(t).length))));return row??null;}
function projections(state){
 const out=[],sites=state?.拓展?.个人据点?.sites??{},orgs=state?.拓展?.个人势力??{},jobs=orgs?.dispatch?.jobs??orgs?.jobs?.jobs??{},add=(kind,label,loc,ref,actualRow)=>{
  const row=actualRow||locate(loc,'',state)||locate(ref,'',state);if(!row||!str(label,120))return;for(const [k,x,y]of row[3])out.push({kind,label,k,x,y,id:k+'-'+x+'-'+y,area:row[1]});
 };
 const sc=state?.世界与场景??{};
 const orgCore=root.BG3P3Org??root.window?.parent?.BG3P3Org; const actual=locate(sc.当前地点,sc.当前区域,state)||locate(sc.当前区域,'',state);if(actual)add('current','当前位置',actual[0],null,actual);
 for(const site of Object.values(sites)){if(!site||!['owned','mapped'].includes(site.status)||!site.location||['celestial','mythic','demiplane'].includes(site.theme)||/半位面|天界圣域|荒野浮庭|云中圣域|地狱府邸/u.test(site.name??''))continue;add('site',site.name,site.location,null);}
 for(const org of Object.values(orgs?.org?.orgs??{})){if(!org||org.status==='archived')continue;const sid=typeof org.station==='string'?org.station:org.station?.site_id;const site=sites[sid];if(site&&['owned','mapped'].includes(site.status)&&site.location&&!/半位面|天界圣域|荒野浮庭/u.test(site.name??'')&&!['celestial','mythic','demiplane'].includes(site.theme))add('org',org.name+' · 驻地',site.location,null);else if(!site&&orgCore?.stationLookup){const verified=orgCore.stationLookup(state,org,sid);if(verified?.available&&verified.status==='borrowed')add('org',org.name+' · 借用驻地',verified.location,null);}}
 for(const post of Object.values(orgs?.military?.posts??{})){const site=sites[post?.site_id];if(site&&['active','paused','vacant'].includes(post.status)&&['owned','mapped'].includes(site.status)&&!['celestial','mythic','demiplane'].includes(site.theme))add('guard',post.name+' · 驻防',site.location,null);}
 for(const job of Object.values(jobs)){if(!job||!['executing','awaiting','returning','stationed'].includes(job.status))continue;const target=sites[job.target_site_id];const loc=target?.location??job.target;if(target&&['celestial','mythic','demiplane'].includes(target.theme))continue;add('task','事务目标 · '+String(job.kind??'委派'),loc,null);}
 for(const [sid,p2]of Object.entries(state?.拓展?.个人据点?.p2?.sites??{}))for(const tr of Object.values(p2?.stock?.transports??{})){if(!tr||!['transit','returning','blocked'].includes(tr.status))continue;const target=sites[tr.returning?sid:tr.to];if(target&&['owned','mapped'].includes(target.status)&&!['celestial','mythic','demiplane'].includes(target.theme))add('task','运输目的地（'+(tr.returning?'返程':tr.status==='blocked'?'受阻':'在途')+'）',target.location,null);} return out.slice(0,250);
}
function filterCommands(commands,prior={}){for(let i=commands.length-1;i>=0;i--){const c=commands[i];let patch;try{if(c?.reason==='json_patch')patch=JSON.parse(c.full_match);}catch{}const path=String(patch?.path??c?.args?.[0]??''),from=String(patch?.from??'');const protectedPath=x=>/(?:^|[\/\["'.])费伦图志(?:$|[\/\]"'.])/u.test(x);if(protectedPath(path)||protectedPath(from)){commands.splice(i,1);continue;}if(!patch?.value||!o(patch.value))continue;let touched=false;if(path==='/拓展'){if(own(patch.value,NS)){delete patch.value[NS];touched=true;}if(own(prior.拓展,NS)){patch.value[NS]=clone(prior.拓展[NS]);touched=true;}}else if(path===''||path==='/'){if(o(patch.value.拓展)){delete patch.value.拓展[NS];if(own(prior.拓展,NS))patch.value.拓展[NS]=clone(prior.拓展[NS]);touched=true;}}if(touched){c.full_match=JSON.stringify(patch);if(c.args?.length>=2)c.args[1]=JSON.stringify(patch.value);}}}
const api=Object.freeze({NS,DIMS,empty,get,set,strip,point,validateStore,correspond,assets,locate,projections,filterCommands,NW_RECORDS,nwDiscovered,nwCityContext,nwResolve});root.BG3AtlasCore=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);


