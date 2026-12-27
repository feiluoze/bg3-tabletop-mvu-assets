/* BG3 v1.6.1 Native Bilingual Narrative Core (single source of truth) */
/* Strictly presentation & outbound-copy helper. Never mutates raw chat messages, swipes, MVU state, or worldbooks. */
(function (root) {
  'use strict';

  const META_KEY = 'bg3.bilingual.v1';
  const PROMPT_ID = 'bg3-bilingual-narrative-protocol';
  const MODES = Object.freeze(['zh', 'en-zh', 'ja-zh', 'en', 'ja']);
  const DISPLAYS = Object.freeze(['zh', 'fold', 'both']);
  const HISTORIES = Object.freeze(['zh', 'orig', 'both']);
  const MODE_LABELS = Object.freeze({
    zh: '中文创作（默认）',
    'en-zh': '英文创作·中文阅读',
    'ja-zh': '日文创作·中文阅读',
    en: '英文原文',
    ja: '日文原文',
  });
  const DISPLAY_LABELS = Object.freeze({
    zh: '只看中文',
    fold: '点开原文',
    both: '双语对照',
  });
  const HISTORY_LABELS = Object.freeze({
    zh: '只送中文（默认）',
    orig: '只送原文',
    both: '完整双语',
  });
  const DEFAULT_PREFS = Object.freeze({ mode: 'zh', display: 'fold', history: 'zh' });

  // Exclusive-line prefixes — distinct from MieMie ☆‹…› and <bg3-translation>
  const ORIG_RE = /^[ \t]*〔(EN|JP)〕[ \t]?(.*)$/;
  const ZH_RE = /^[ \t]*〔中〕[ \t]?(.*)$/;
  const PARTIAL_PREFIX_RE = /^[ \t]*〔(?:E|EN|J|JP|中)?$/;
  const STORY_OPEN_RE = /^[ \t]*<bg3-story>[ \t]*$/i;
  const STORY_CLOSE_RE = /^[ \t]*<\/bg3-story>[ \t]*$/i;
  const PROTECTED_OPEN_RE = /<(letter|wanted|gazette|bg3_choices|BG3CheckRequest|UpdateVariable|details|pre|code|script|style|bg3-action|bg3-item|bg3-trade|bg3-status|bg3-scene|bg3-time|bg3-quest|bg3-letter|bg3-notice|bg3-env|bg3-tone|bg3-translation)\b/i;
  const PROTECTED_SELF_RE = /<(?:StatusPlaceHolderImpl|BG3OpeningWizard|bg3-check-display)\s*\/?>/i;
  const FENCE_RE = /^[ \t]*(`{3,}|~{3,})/;
  const MIEMIE_RE = /☆‹([^‹›\r\n]+)›\r?\n(.+)/;

  function normalizePrefs(raw) {
    const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    return {
      mode: MODES.includes(o.mode) ? o.mode : 'zh',
      display: DISPLAYS.includes(o.display) ? o.display : 'fold',
      history: HISTORIES.includes(o.history) ? o.history : 'zh',
    };
  }

  function isBilingualMode(mode) {
    return mode === 'en-zh' || mode === 'ja-zh';
  }

  function isForeignOnlyMode(mode) {
    return mode === 'en' || mode === 'ja';
  }

  function chatScopeId(ctx) {
    if (!ctx) return 'none';
    const meta = ctx.chatMetadata;
    const file = ctx.chatId || meta?.chat_id || meta?.tainted || '';
    const ch = ctx.groupId ?? ctx.characters?.[ctx.characterId]?.avatar ?? 'bg3';
    return String(ch) + '::' + String(file || (ctx.chat?.length ? 'len0-' + (ctx.chat[0]?.send_date || '') : 'new'));
  }

  // Fallback in-memory map per chat when host metadata isn't yet initialized
  const memFallback = new Map();

  function readPrefs(ctx) {
    if (ctx?.chatMetadata && typeof ctx.chatMetadata === 'object') {
      if (ctx.chatMetadata[META_KEY]) return normalizePrefs(ctx.chatMetadata[META_KEY]);
    }
    const key = chatScopeId(ctx);
    return memFallback.has(key) ? normalizePrefs(memFallback.get(key)) : { ...DEFAULT_PREFS };
  }

  function writePrefs(ctx, patch) {
    const cur = readPrefs(ctx);
    const next = normalizePrefs({ ...cur, ...(patch && typeof patch === 'object' ? patch : {}) });
    const key = chatScopeId(ctx);
    memFallback.set(key, next);
    if (ctx?.chatMetadata && typeof ctx.chatMetadata === 'object') {
      ctx.chatMetadata[META_KEY] = next;
      try {
        if (typeof ctx.saveMetadataDebounced === 'function') ctx.saveMetadataDebounced();
        else if (typeof ctx.saveMetadata === 'function') void ctx.saveMetadata();
      } catch {}
    }
    return next;
  }

  function hasBilingualMarkers(text) {
    if (typeof text !== 'string' || !text.includes('〔')) return false;
    return /^[ \t]*〔(?:EN|JP|中)〕/m.test(text);
  }

  function hasExternalMieMieMarkers(text) {
    return typeof text === 'string' && text.includes('☆‹') && MIEMIE_RE.test(text);
  }

  function detectExternalBilingual(ctx, chat) {
    const reasons = [];
    const list = Array.isArray(chat) ? chat : (Array.isArray(ctx?.chat) ? ctx.chat : []);
    for (let i = list.length - 1; i >= Math.max(0, list.length - 8); i--) {
      const m = list[i];
      if (m && !m.is_user && !m.is_system && hasExternalMieMieMarkers(m.mes)) {
        reasons.push('检测到近期消息含有外部双语标记（☆‹…›）。');
        break;
      }
    }
    try {
      const om = ctx?.extensionPrompts || ctx?.openai || null;
      const presetPrompts = ctx?.chatCompletionSettings?.prompts || om?.prompts || null;
      if (Array.isArray(presetPrompts)) {
        const active = presetPrompts.filter(p => p && p.enabled === true && /双语|bilingual|语言-中英|语言-中日|语言-单英|语言-单日/i.test(String(p.name || '')));
        if (active.length) {
          reasons.push('检测到当前预设已开启语言项：' + active.slice(0, 2).map(p => p.name).join('、') + '。');
        }
      }
    } catch {}
    return { conflict: reasons.length > 0, reasons };
  }

  // Detect protected XML/code regions line-by-line so user literals, code blocks, letters, choices, check requests,
  // update blocks, and MieMie markers are NEVER rewritten or swallowed.
  function scanLineProtection(lines) {
    const flags = new Array(lines.length).fill(false);
    let fence = null;
    const tagStack = [];
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      // Code fences
      const fm = FENCE_RE.exec(ln);
      if (fence) {
        flags[i] = true;
        if (fm && fm[1][0] === fence[0] && fm[1].length >= fence.length && /^[ \t]*$/.test(ln.slice(fm[0].length))) fence = null;
        continue;
      }
      if (fm && !tagStack.length) {
        flags[i] = true;
        fence = fm[1];
        continue;
      }
      // Track open/close protected tags (ignore <bg3-story> itself!)
      if (tagStack.length) {
        flags[i] = true;
        const top = tagStack[tagStack.length - 1];
        const closeRe = new RegExp('</\\s*' + top + '\\s*>', 'i');
        if (closeRe.test(ln)) tagStack.pop();
        continue;
      }
      if (PROTECTED_SELF_RE.test(ln) || STORY_OPEN_RE.test(ln) || STORY_CLOSE_RE.test(ln)) {
        flags[i] = true;
        continue;
      }
      const om = PROTECTED_OPEN_RE.exec(ln);
      if (om) {
        const tag = om[1].toLowerCase();
        // Self-closing or closed on same line?
        const closeRe = new RegExp('</\\s*' + tag + '\\s*>', 'i');
        const selfClose = /\/>/.test(ln.slice(om.index)) && !ln.slice(om.index).includes('</');
        flags[i] = true;
        if (!selfClose && !closeRe.test(ln.slice(om.index + om[0].length))) {
          tagStack.push(tag);
        }
        continue;
      }
      // Markdown blockquote lines & MieMie markers stay untouched
      if (/^[ \t]*>/.test(ln) || ln.includes('☆‹') || (i > 0 && /☆‹[^‹›\r\n]+›[ \t]*$/.test(lines[i - 1]))) {
        flags[i] = true;
        continue;
      }
    }
    return flags;
  }

  /**
   * Parse an assistant message string into structured segments while preserving exact original text outside markers.
   * Each returned segment is one of:
   *  - { kind: 'raw', text }
   *  - { kind: 'pair', lang: 'en'|'ja', orig, zh, rawOrig, rawZh, rawText, complete: true, index }
   *  - { kind: 'orphan', lang: 'en'|'ja', orig, rawText, streaming: boolean, index }
   *  - { kind: 'orphan-zh', zh, rawText, index }
   */
  function parseMessage(rawText, options = {}) {
    const src = typeof rawText === 'string' ? rawText : '';
    const isStreaming = Boolean(options.streaming);
    if (!src.includes('〔')) {
      return { hasBilingual: false, hasForeign: false, segments: [{ kind: 'raw', text: src }], pairs: [], orphans: [] };
    }
    // Preserve exact line endings per line via regex split
    const tokens = src.match(/[^\r\n]*(?:\r\n|\n|\r|$)/g) || [];
    if (tokens.length && tokens[tokens.length - 1] === '') tokens.pop();
    const lines = tokens.map(t => t.replace(/\r?\n$|\r$/, ''));
    const eols = tokens.map(t => (t.match(/\r\n|\n|\r$/) || [''])[0]);
    const protectedFlags = scanLineProtection(lines);

    const segments = [];
    const pairs = [];
    const orphans = [];
    let rawBuf = '';
    let pairIdx = 0;

    const flushRaw = () => {
      if (rawBuf) { segments.push({ kind: 'raw', text: rawBuf }); rawBuf = ''; }
    };

    for (let i = 0; i < lines.length; i++) {
      if (protectedFlags[i]) {
        rawBuf += tokens[i];
        continue;
      }
      const line = lines[i];
      const om = ORIG_RE.exec(line);
      if (om) {
        flushRaw();
        const lang = om[1] === 'JP' ? 'ja' : 'en';
        const origText = om[2];
        // Look ahead past AT MOST ONE blank line for a matching 〔中〕 line (strictly non-greedy!)
        let look = i + 1;
        let gapRaw = '';
        if (look < lines.length && !protectedFlags[look] && /^[ \t]*$/.test(lines[look])) {
          gapRaw = tokens[look];
          look++;
        }
        if (look < lines.length && !protectedFlags[look]) {
          const zm = ZH_RE.exec(lines[look]);
          if (zm) {
            const zhText = zm[1];
            const isLastStreaming = isStreaming && look === lines.length - 1 && !eols[look];
            if (isLastStreaming) {
              // Translation still streaming — keep original visible & mark incomplete so we never hide original prematurely!
              const seg = {
                kind: 'pair', lang, orig: origText, zh: zhText,
                rawOrig: line, rawZh: lines[look],
                rawText: tokens[i] + gapRaw + tokens[look],
                complete: false, streaming: true, index: pairIdx++,
                eol: eols[look],
              };
              segments.push(seg);
              pairs.push(seg);
            } else {
              const seg = {
                kind: 'pair', lang, orig: origText, zh: zhText,
                rawOrig: line, rawZh: lines[look],
                rawText: tokens[i] + gapRaw + tokens[look],
                complete: Boolean(zhText.trim()), streaming: false, index: pairIdx++,
                eol: eols[look],
              };
              segments.push(seg);
              pairs.push(seg);
            }
            i = look;
            continue;
          }
          // Check if the next line is a partial streaming prefix `〔` / `〔中` while streaming
          if (isStreaming && look === lines.length - 1 && PARTIAL_PREFIX_RE.test(lines[look]) && lines[look].trim().length > 0 && !ORIG_RE.test(lines[look])) {
            const seg = {
              kind: 'orphan', lang, orig: origText,
              rawText: tokens[i] + gapRaw + tokens[look],
              streaming: true, index: pairIdx++, eol: eols[look],
            };
            segments.push(seg);
            orphans.push(seg);
            i = look;
            continue;
          }
        }
        // Unpaired 〔EN〕 / 〔JP〕 — ALWAYS stay visible; NEVER steal next pair's 〔中〕!
        const seg = {
          kind: 'orphan', lang, orig: origText,
          rawText: tokens[i],
          streaming: isStreaming && i === lines.length - 1,
          index: pairIdx++, eol: eols[i],
        };
        segments.push(seg);
        orphans.push(seg);
        continue;
      }
      const zm = ZH_RE.exec(line);
      if (zm) {
        flushRaw();
        const seg = {
          kind: 'orphan-zh', zh: zm[1],
          rawText: tokens[i],
          index: pairIdx++, eol: eols[i],
        };
        segments.push(seg);
        orphans.push(seg);
        continue;
      }
      // Partial prefix `〔E` / `〔EN` / `〔` while streaming at tail — keep raw readable
      rawBuf += tokens[i];
    }
    flushRaw();

    const hasBilingual = pairs.length > 0 || orphans.length > 0;
    return { hasBilingual, hasForeign: pairs.length > 0 || orphans.some(o => o.kind === 'orphan'), segments, pairs, orphans };
  }

  /**
   * Transform ONLY paired assistant narrative blocks for outbound model history copies.
   * Never mutates the original message object or user/system/code/letter/choice/check/MVU blocks.
   */
  function rewriteHistoryText(rawText, strategy = 'zh', options = {}) {
    if (typeof rawText !== 'string' || !rawText.includes('〔')) return rawText;
    const strat = HISTORIES.includes(strategy) ? strategy : 'zh';
    if (strat === 'both') return rawText;
    const parsed = parseMessage(rawText, { streaming: false });
    if (!parsed.hasBilingual) return rawText;
    const preserveTrailingOrphan = Boolean(options.isLastContinue);
    let out = '';
    for (let i = 0; i < parsed.segments.length; i++) {
      const seg = parsed.segments[i];
      if (seg.kind === 'raw') {
        out += seg.text;
      } else if (seg.kind === 'pair') {
        const eol = seg.eol ?? '';
        if (strat === 'zh') {
          out += (seg.complete && seg.zh.trim() ? seg.zh : seg.orig) + eol;
        } else {
          out += (seg.orig.trim() ? seg.orig : seg.zh) + eol;
        }
      } else if (seg.kind === 'orphan') {
        // Keep orphan visible in all strategies (especially trailing line on continue!)
        if (preserveTrailingOrphan || i === parsed.segments.length - 1 || strat === 'orig' || strat === 'zh') {
          out += seg.rawText;
        }
      } else if (seg.kind === 'orphan-zh') {
        out += seg.kind === 'orphan-zh' && strat === 'zh' ? seg.zh + (seg.eol ?? '') : seg.rawText;
      }
    }
    return out;
  }

  /**
   * Single Chinese copy extraction for memory, extra-model analysis, auto-location, and inferEventsFromTurn.
   * Falls back to original text if translation is missing. Preserves all structured blocks verbatim.
   */
  function extractChineseForLogic(rawText) {
    return rewriteHistoryText(rawText, 'zh', { isLastContinue: false });
  }

  /**
   * Extract a tiny relevant glossary (<= 8 entries) from current scene/hero/companions only.
   * Never dumps the whole map or worldbook, and never invents transliterations for custom names.
   */
  function collectRelevantGlossary(state) {
    if (!state || typeof state !== 'object') return [];
    const out = [];
    const KNOWN = Object.freeze({
      '深水城': 'Waterdeep / ウォーターディープ',
      '无冬城': 'Neverwinter / ネヴァーウィンター',
      '博德之门': "Baldur's Gate / バルダーズ・ゲート",
      '哈欠门酒馆': 'The Yawning Portal / あくび門亭',
      '浮木酒馆': 'Driftwood Tavern',
      '精灵之歌酒馆': 'Elfsong Tavern / エルフソング亭',
      '飞龙关': "Wyrm's Crossing",
      '利文顿': 'Rivington',
      '影心': 'Shadowheart / シャドウハート',
      '盖尔': 'Gale / ゲイル',
      '阿斯代伦': 'Astarion / アスタリオン',
      '莱埃泽尔': "Lae'zel / レイゼル",
      '威尔': 'Wyll / ウィル',
      '卡菈克': 'Karlach / カーラック',
      '明萨拉': 'Minthara / ミンサラ',
      '哈尔辛': 'Halsin / ハルシン',
    });
    const hay = [
      state?.世界与场景?.当前区域,
      state?.世界与场景?.当前地点,
      ...Object.keys(state?.同伴档案 ?? {}),
      ...Object.values(state?.同伴档案 ?? {}).map(c => c?.姓名),
    ].filter(Boolean).join(' ');
    for (const [cn, tr] of Object.entries(KNOWN)) {
      if (hay.includes(cn) && out.length < 8) out.push(`${cn}（${tr}）`);
    }
    return out;
  }

  /**
   * Detect the active language & trailing incomplete prefix of a floor being continued.
   */
  function inspectContinueFloor(lastFloorText) {
    const src = typeof lastFloorText === 'string' ? lastFloorText : '';
    const parsed = parseMessage(src, { streaming: false });
    const tail = parsed.segments.at(-1);
    const hasOpenStory = /<bg3-story>\s*$/i.test(src) || (src.includes('<bg3-story>') && !src.includes('</bg3-story>'));
    if (tail && tail.kind === 'orphan') {
      return { lang: tail.lang, needsZhFor: tail.orig, hasOpenStory, hasBilingual: true };
    }
    if (parsed.pairs.length) {
      const lastPair = parsed.pairs.at(-1);
      return { lang: lastPair.lang, needsZhFor: null, hasOpenStory, hasBilingual: true };
    }
    return { lang: null, needsZhFor: null, hasOpenStory, hasBilingual: false };
  }

  function buildTurnPrompt(cfg, state, type, lastFloorText, journalOn) {
    const prefs = normalizePrefs(cfg);
    if (prefs.mode === 'zh' && type !== 'continue') return null;

    if (type === 'continue') {
      const cont = inspectContinueFloor(lastFloorText);
      const effectiveMode = cont.hasBilingual
        ? (cont.lang === 'ja' ? 'ja-zh' : 'en-zh')
        : prefs.mode;
      if (effectiveMode === 'zh') return null;
      const prefix = effectiveMode === 'ja-zh' ? '〔JP〕' : '〔EN〕';
      const langName = effectiveMode === 'ja-zh' ? '日文' : '英文';
      if (isBilingualMode(effectiveMode)) {
        const lines = [
          `【续写语言协议】本条续写沿用当前楼层的 ${langName}＋简体中文 双语格式，请勿重复输出 <bg3-story> 开始标记。`,
          cont.needsZhFor
            ? `上一行 ${prefix} 尚未配对译文：请先独占一行输出对应的「〔中〕…」忠实简体中文译文，然后再继续按「${prefix}原文」与下一行「〔中〕译文」成对续写。`
            : `请继续按独占行「${prefix}原文」紧跟下一行「〔中〕简体中文」成对输出。`,
          '检定、选项、变量更新与信笺等非正文协议仍沿用原中文格式，只输出一次。',
        ];
        return { id: PROMPT_ID, role: 'system', position: 'in_chat', depth: 0, should_scan: false, content: lines.join('\n') };
      }
      return {
        id: PROMPT_ID, role: 'system', position: 'in_chat', depth: 0, should_scan: false,
        content: `【续写语言协议】请继续使用${effectiveMode === 'ja' ? '日文' : '英文'}写作故事正文，不添加语言前缀；检定、行动选择、变量更新等非正文内容继续保持中文。`,
      };
    }

    const terms = collectRelevantGlossary(state);
    const termLine = terms.length ? `本轮相关常用名对照（未列出的自定义姓名请保持原名，不要自行音译）：${terms.join('；')}。` : '未确认对应外文名的自定义角色与地名请保持原名，不要自行音译。';

    if (prefs.mode === 'en-zh') {
      return {
        id: PROMPT_ID, role: 'system', position: 'in_chat', depth: 0, should_scan: false,
        content: [
          '【本轮叙事语言 · 英文创作＋中文阅读】',
          '本轮只为剧情正文（旁白、对白、内心独白）使用英文创作。按完整自然段输出，先写一行〔EN〕英文，紧接着下一行写〔中〕简体中文，段间空一行。',
          journalOn
            ? '请置于唯一的 <bg3-story> 与 </bg3-story> 之间；不要再使用 <bg3-translation> 标签。'
            : '正文使用独占行前缀〔EN〕与〔中〕（可置于 <bg3-story> 与 </bg3-story> 之间，不要输出折叠 HTML）。',
          '示例：\n〔EN〕“Four silver for the bed. The leak’s free.”\n〔中〕“床位四银币。漏雨算白送的。”',
          '要求：保留相同视角、时态关系、语气和信息量。中文自然顺口，笑话可换表达，但绝不扩写、加评价、加心理描写、堆砌成语或补写原文没有的比喻与称谓。说话人、否定、数额、单位、条件、承诺与行动结果必须完全一致。',
          '一对文字只描述一次事件，不替玩家做决定。控制段落长度，优先为现有检定、行动选择和状态更新留足输出空间。所有非正文内容（bg3_choices、BG3CheckRequest、UpdateVariable、letter、wanted、gazette、技能、物品与货币）沿用原中文协议，只输出一次。',
          termLine,
        ].join('\n'),
      };
    }
    if (prefs.mode === 'ja-zh') {
      return {
        id: PROMPT_ID, role: 'system', position: 'in_chat', depth: 0, should_scan: false,
        content: [
          '【本轮叙事语言 · 日文创作＋中文阅读】',
          '本轮只为剧情正文（旁白、对白、内心独白）使用日文创作。按完整自然段输出，先写一行〔JP〕日文，紧接着下一行写〔中〕简体中文，段间空一行。',
          journalOn
            ? '请置于唯一的 <bg3-story> 与 </bg3-story> 之间；不要再使用 <bg3-translation> 标签。'
            : '正文使用独占行前缀〔JP〕与〔中〕（可置于 <bg3-story> 与 </bg3-story> 之间，不要输出折叠 HTML）。',
          '示例：\n〔JP〕「まだ出港してないよ。霧が晴れるまで、ここで待つんだって」\n〔中〕“还没开船呢。听说要在这儿等雾散。”',
          '要求：保留相同视角、时态关系、语气和信息量。日语省略主语时，中文译文不得擅自补加敬称、身份称谓或性别。绝不扩写、加评价、堆砌成语或增添原文没有的心理描写。说话人、否定、数额、单位、条件、承诺与行动结果必须完全一致。',
          '一对文字只描述一次事件，不替玩家做决定。控制段落长度，优先为现有检定、行动选择和状态更新留足输出空间。所有非正文内容（bg3_choices、BG3CheckRequest、UpdateVariable、letter、wanted、gazette、技能、物品与货币）沿用原中文协议，只输出一次。',
          termLine,
        ].join('\n'),
      };
    }
    if (prefs.mode === 'en') {
      return {
        id: PROMPT_ID, role: 'system', position: 'in_chat', depth: 0, should_scan: false,
        content: [
          '【本轮叙事语言 · 英文原文】',
          '本轮仅剧情正文（旁白、对白、内心独白）使用英文自然创作，不添加〔EN〕/〔中〕前缀，也不输出中文译文。',
          '不替玩家做决定。所有非正文结构（bg3_choices 行动选项、BG3CheckRequest、UpdateVariable、letter、wanted、gazette、状态与数值键）仍沿用现有中文协议，只输出一次。',
          termLine,
        ].join('\n'),
      };
    }
    if (prefs.mode === 'ja') {
      return {
        id: PROMPT_ID, role: 'system', position: 'in_chat', depth: 0, should_scan: false,
        content: [
          '【本轮叙事语言 · 日文原文】',
          '本轮仅剧情正文（旁白、对白、内心独白）使用日文自然创作（对话用「」），不添加〔JP〕/〔中〕前缀，也不输出中文译文。',
          '不替玩家做决定。所有非正文结构（bg3_choices 行动选项、BG3CheckRequest、UpdateVariable、letter、wanted、gazette、状态与数值键）仍沿用现有中文协议，只输出一次。',
          termLine,
        ].join('\n'),
      };
    }
    return null;
  }

  /**
   * Neutralize the conflicting <bg3-translation> instruction inside the injected readerPromptId copy
   * when our card's native bilingual mode is active (never mutates the base constant).
   */
  function adaptJournalPrompt(baseContent, mode) {
    if (!isBilingualMode(mode) || typeof baseContent !== 'string') return baseContent;
    const prefix = mode === 'ja-zh' ? '〔JP〕' : '〔EN〕';
    return baseContent.replace(
      '仅在玩家要求双语时，于该对白后附 <bg3-translation lang="en">译文</bg3-translation>（en/ja/ko/de）。',
      `本轮已开启本卡原生双语：请按独占行「${prefix}原文」紧跟下一行「〔中〕简体中文」配对输出，不要使用 <bg3-translation> 标签。`
    );
  }

  /**
   * Safely append text with lightweight *italic* / **bold** inline rendering (ZERO innerHTML!).
   */
  function appendSafeInlineText(parent, text) {
    const doc = parent.ownerDocument;
    const s = String(text ?? '');
    const re = /(\*\*[^*\r\n]+\*\*|\*[^*\r\n]+\*)/g;
    let last = 0, m;
    while ((m = re.exec(s)) !== null) {
      if (m.index > last) parent.append(doc.createTextNode(s.slice(last, m.index)));
      const tok = m[0];
      if (tok.startsWith('**')) {
        const el = doc.createElement('strong');
        el.textContent = tok.slice(2, -2);
        parent.append(el);
      } else {
        const el = doc.createElement('em');
        el.textContent = tok.slice(1, -1);
        parent.append(el);
      }
      last = m.index + tok.length;
    }
    if (last < s.length) parent.append(doc.createTextNode(s.slice(last)));
  }

  function buildEntryElement(doc, seg, display, expanded, onToggle) {
    const wrap = doc.createElement('div');
    wrap.className = 'bg3-bi-entry';
    wrap.dataset.biKind = seg.kind;
    wrap.dataset.biIndex = String(seg.index ?? 0);
    wrap.dataset.biLang = seg.lang || '';
    wrap.dataset.biDisplay = display;
    wrap.dataset.biComplete = seg.complete ? 'true' : 'false';

    if (seg.kind === 'orphan') {
      wrap.classList.add('bg3-bi-orphan');
      const orig = doc.createElement('div');
      orig.className = 'bg3-bi-orig';
      orig.lang = seg.lang || '';
      appendSafeInlineText(orig, seg.orig);
      if (seg.streaming) {
        const tip = doc.createElement('span');
        tip.className = 'bg3-bi-pending';
        tip.textContent = '（译文生成中…）';
        orig.append(doc.createTextNode(' '), tip);
      }
      wrap.append(orig);
      return wrap;
    }

    if (seg.kind === 'orphan-zh') {
      wrap.classList.add('bg3-bi-orphan-zh');
      const zh = doc.createElement('div');
      zh.className = 'bg3-bi-zh';
      appendSafeInlineText(zh, seg.zh);
      wrap.append(zh);
      return wrap;
    }

    // Paired segment: Chinese on top, original below (when visible or expanded!)
    const canHideOrig = Boolean(seg.complete && seg.zh && seg.zh.trim());
    const zhRow = doc.createElement('div');
    zhRow.className = 'bg3-bi-zh-row';
    const zhEl = doc.createElement('div');
    zhEl.className = 'bg3-bi-zh';
    if (canHideOrig) {
      appendSafeInlineText(zhEl, seg.zh);
    } else if (seg.zh && seg.zh.trim()) {
      appendSafeInlineText(zhEl, seg.zh);
    }
    zhRow.append(zhEl);

    const origEl = doc.createElement('div');
    origEl.className = 'bg3-bi-orig';
    origEl.lang = seg.lang || '';
    appendSafeInlineText(origEl, seg.orig);

    if (canHideOrig) {
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'bg3-bi-toggle';
      btn.setAttribute('aria-label', seg.lang === 'ja' ? '展开或收起日文原文' : '展开或收起英文原文');
      btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      const arrow = doc.createElement('span');
      arrow.className = 'bg3-bi-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = expanded ? '▾' : '▸';
      btn.append(arrow);
      btn.addEventListener('click', ev => {
        // Long-press / text selection must NEVER accidentally toggle!
        const sel = doc.defaultView?.getSelection?.();
        if (sel && String(sel).trim().length > 0) return;
        ev.preventDefault();
        ev.stopPropagation();
        const nextOpen = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        arrow.textContent = nextOpen ? '▾' : '▸';
        origEl.hidden = !nextOpen;
        wrap.dataset.biExpanded = nextOpen ? 'true' : 'false';
        if (typeof onToggle === 'function') onToggle(nextOpen);
      });
      // Prevent toggle button visibility when not in fold mode via CSS (data-bi-display)
      zhRow.append(btn);
      const showOrig = display === 'both' || (display === 'fold' && expanded);
      origEl.hidden = !showOrig;
      wrap.dataset.biExpanded = expanded ? 'true' : 'false';
      wrap.append(zhRow, origEl);
    } else {
      // Incomplete / streaming pair: ALWAYS keep original visible!
      wrap.dataset.biExpanded = 'true';
      wrap.append(origEl);
      if (seg.zh && seg.zh.trim()) wrap.append(zhRow);
    }
    return wrap;
  }

  function applyDisplayModeToRoot(rootEl, display, expandedCheck) {
    if (!rootEl?.querySelectorAll) return;
    const d = DISPLAYS.includes(display) ? display : 'fold';
    for (const el of rootEl.querySelectorAll('.bg3-bi-entry[data-bi-kind="pair"]')) {
      el.dataset.biDisplay = d;
      const complete = el.dataset.biComplete === 'true';
      const orig = el.querySelector('.bg3-bi-orig');
      const btn = el.querySelector('.bg3-bi-toggle');
      const idx = Number(el.dataset.biIndex || 0);
      if (!complete) {
        if (orig) orig.hidden = false;
        continue;
      }
      const isExp = typeof expandedCheck === 'function' ? Boolean(expandedCheck(el, idx)) : el.dataset.biExpanded === 'true';
      if (d === 'zh') {
        if (orig) orig.hidden = true;
      } else if (d === 'both') {
        if (orig) orig.hidden = false;
      } else {
        if (orig) orig.hidden = !isExp;
        if (btn) {
          btn.setAttribute('aria-expanded', isExp ? 'true' : 'false');
          const arr = btn.querySelector('.bg3-bi-arrow');
          if (arr) arr.textContent = isExp ? '▾' : '▸';
        }
      }
    }
  }

  /**
   * Rewrite outbound Chat Completion message array copy in place (never mutates ctx.chat!).
   * Returns { changedCount, skippedReasons }.
   */
  function rewriteOutboundMessages(messages, strategy, opts = {}) {
    const out = { changedCount: 0, skipped: 0, strategy: HISTORIES.includes(strategy) ? strategy : 'zh' };
    if (!Array.isArray(messages)) return out;
    const isContinue = Boolean(opts.isContinue);
    let lastAsstIdx = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i]?.role === 'assistant') { lastAsstIdx = i; break; }
    }
    for (let i = 0; i < messages.length; i++) {
      const m = messages[i];
      if (!m || m.role !== 'assistant' || m.name === 'example_assistant') { out.skipped++; continue; }
      const isLast = isContinue && i === lastAsstIdx;
      if (typeof m.content === 'string') {
        if (!m.content.includes('〔')) { out.skipped++; continue; }
        const next = rewriteHistoryText(m.content, out.strategy, { isLastContinue: isLast });
        if (next !== m.content) { m.content = next; out.changedCount++; }
      } else if (Array.isArray(m.content)) {
        let touched = false;
        for (const part of m.content) {
          if (part && part.type === 'text' && typeof part.text === 'string' && part.text.includes('〔')) {
            const next = rewriteHistoryText(part.text, out.strategy, { isLastContinue: isLast });
            if (next !== part.text) { part.text = next; touched = true; }
          }
        }
        if (touched) out.changedCount++;
      } else {
        out.skipped++;
      }
    }
    return out;
  }

  const BILINGUAL_CSS = `
/* BG3 v1.6.1 Native Bilingual Narrative — scoped strictly to .bg3-bi-* */
.bg3-bi-group{display:grid;gap:.65rem;margin:.35rem 0}
.bg3-bi-entry{position:relative;display:grid;gap:.24rem;line-height:1.68;user-select:text;-webkit-user-select:text;overflow-wrap:anywhere}
.bg3-bi-zh-row{display:flex;align-items:flex-start;gap:.45rem}
.bg3-bi-zh{flex:1;min-width:0}
.bg3-bi-orig{font-size:.88em;line-height:1.58;opacity:.84;padding:.24rem .58rem;border-inline-start:2px solid rgba(201,159,89,.52);color:inherit;user-select:text;-webkit-user-select:text}
.bg3-bi-entry[data-bi-display="both"] .bg3-bi-orig{opacity:.88;margin-top:.12rem}
.bg3-bi-entry[data-bi-display="zh"] .bg3-bi-toggle,
.bg3-bi-entry[data-bi-display="both"] .bg3-bi-toggle{display:none!important}
.bg3-bi-toggle{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;min-width:34px;min-height:30px;padding:0 .35rem;border:1px solid rgba(201,159,89,.36);border-radius:.38rem;background:transparent;color:inherit;opacity:.76;cursor:pointer;font-size:.9em;line-height:1;transition:opacity .15s,border-color .15s,background .15s}
.bg3-bi-toggle:hover,.bg3-bi-toggle:focus-visible{opacity:1;border-color:rgba(218,179,112,.82);background:rgba(201,159,89,.12);outline:2px solid rgba(218,179,112,.55);outline-offset:1px}
.bg3-bi-pending{font-size:.82em;opacity:.72;font-style:italic}
.bg3-bi-orphan .bg3-bi-orig{border-inline-start-color:rgba(166,132,76,.75);opacity:.95}
.bg3-bi-conflict{margin-top:.35rem;padding:.42rem .58rem;border-radius:.38rem;border:1px solid rgba(218,140,86,.45);background:rgba(130,68,26,.16);font-size:.84rem;line-height:1.5}
.bg3-bi-more{margin-top:.38rem;border:1px solid rgba(201,159,89,.24);border-radius:.4rem;padding:.38rem .58rem}
.bg3-bi-more summary{cursor:pointer;font-size:.88rem;opacity:.9}
.bg3-bi-more[open] summary{margin-bottom:.38rem}
.bg3-journal .bg3-bi-orig{border-inline-start-color:rgba(148,115,67,.58);color:#52655e}
.bg3-journal[data-theme="obsidian"] .bg3-bi-orig{color:#9dbab6}
@media(max-width:680px){
  .bg3-bi-toggle{min-width:40px;min-height:40px;font-size:1.05em}
  .bg3-bi-zh-row{gap:.35rem}
  .bg3-bi-orig{font-size:.86em;padding:.24rem .48rem}
}
`;

  const api = Object.freeze({
    META_KEY,
    PROMPT_ID,
    MODES,
    DISPLAYS,
    HISTORIES,
    MODE_LABELS,
    DISPLAY_LABELS,
    HISTORY_LABELS,
    DEFAULT_PREFS,
    BILINGUAL_CSS,
    normalizePrefs,
    isBilingualMode,
    isForeignOnlyMode,
    chatScopeId,
    readPrefs,
    writePrefs,
    hasBilingualMarkers,
    hasExternalMieMieMarkers,
    detectExternalBilingual,
    parseMessage,
    rewriteHistoryText,
    extractChineseForLogic,
    collectRelevantGlossary,
    inspectContinueFloor,
    buildTurnPrompt,
    adaptJournalPrompt,
    buildEntryElement,
    applyDisplayModeToRoot,
    rewriteOutboundMessages,
  });

  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.BG3Bilingual = api;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
