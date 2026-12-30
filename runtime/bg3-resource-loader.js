/* 《剑湾手札》v1.8.1-cdn.14 统一版本化资源加载器与按需缓存（单飞去重 + 备用线路） */
(function (root) {
  'use strict';
  const VERSION = 'v1.8.1-cdn.14-assets';
  const PRIMARY_BASE = 'https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.8.1-cdn.14-assets';
  const FALLBACK_BASE = 'https://raw.githubusercontent.com/feiluoze/bg3-tabletop-mvu-assets/v1.8.1-cdn.14-assets';

  // Share read-only static asset cache across same-version iframes via parent window when accessible
  let hostStore = null;
  try {
    const win = root.parent && root.parent !== root ? root.parent : root;
    win.__BG3_STATIC_CACHE__ = win.__BG3_STATIC_CACHE__ || {};
    if (!win.__BG3_STATIC_CACHE__[VERSION]) {
      win.__BG3_STATIC_CACHE__[VERSION] = { json: new Map(), scripts: new Set(), inFlight: new Map() };
    }
    hostStore = win.__BG3_STATIC_CACHE__[VERSION];
  } catch {
    hostStore = { json: new Map(), scripts: new Set(), inFlight: new Map() };
  }

  function buildUrls(relPath) {
    const clean = String(relPath || '').replace(/^\/+/, '');
    const list = [`${PRIMARY_BASE.replace(/\/+$/, '')}/${clean}`];
    if (FALLBACK_BASE && FALLBACK_BASE !== PRIMARY_BASE) {
      list.push(`${FALLBACK_BASE.replace(/\/+$/, '')}/${clean}`);
    }
    return list;
  }

  async function fetchWithFallback(relPath, timeoutMs = 12000) {
    let lastErr = null;
    for (const u of buildUrls(relPath)) {
      try {
        const res = await fetch(u, { credentials: 'omit', cache: 'default', signal: AbortSignal.timeout(timeoutMs) });
        if (!res.ok) throw new Error(`HTTP ${res.status} (${relPath})`);
        return res;
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error(`资源加载失败：${relPath}`);
  }

  async function sha256Hex(buf) {
    const d = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(d), b => b.toString(16).padStart(2, '0')).join('');
  }

  async function loadJson(relPath) {
    const key = `json:${relPath}`;
    if (hostStore.json.has(key)) return hostStore.json.get(key);
    if (hostStore.inFlight.has(key)) return hostStore.inFlight.get(key);
    const p = (async () => {
      const res = await fetchWithFallback(relPath);
      const data = await res.json();
      hostStore.json.set(key, data);
      return data;
    })().finally(() => hostStore.inFlight.delete(key));
    hostStore.inFlight.set(key, p);
    return p;
  }

  async function loadScript(relPath, expectedSha256) {
    const key = `script:${relPath}`;
    if (hostStore.scripts.has(key)) return true;
    if (hostStore.inFlight.has(key)) return hostStore.inFlight.get(key);
    const p = (async () => {
      const res = await fetchWithFallback(relPath, 20000);
      const buf = await res.arrayBuffer();
      if (expectedSha256) {
        const actual = await sha256Hex(buf);
        if (actual !== expectedSha256) throw new Error(`资源校验不一致：${relPath}`);
      }
      const code = new TextDecoder().decode(buf);
      const blob = new Blob([code], { type: 'text/javascript' });
      const blobUrl = URL.createObjectURL(blob);
      try {
        await import(/* @vite-ignore */ blobUrl);
      } catch {
        // Fallback for classic IIFE scripts in strict iframe CSP
        const fn = new Function(code);
        fn();
      } finally {
        URL.revokeObjectURL(blobUrl);
      }
      hostStore.scripts.add(key);
      return true;
    })().finally(() => hostStore.inFlight.delete(key));
    hostStore.inFlight.set(key, p);
    return p;
  }

  async function ensureP7Content() {
    if (root.BG3P7Content && Array.isArray(root.BG3P7Content.places) && root.BG3P7Content.places.length > 0) {
      return root.BG3P7Content;
    }
    const data = await loadJson('data/p7-content.json');
    root.BG3P7Content = data;
    return data;
  }

  async function ensureArmoryPack() {
    if (root.BG3Armory?.getPack?.()?.items?.length >= 500) {
      return root.BG3Armory.getPack();
    }
    const pack = await loadJson('data/armory-v1.json');
    root.__BG3_ARMORY_PACK_V1 = pack;
    if (root.BG3Armory?.registerPack) root.BG3Armory.registerPack(pack);
    return pack;
  }

  // Safe empty skeleton so synchronous reads before async hydration never crash or overwrite saves
  if (!root.BG3P7Content) {
    root.BG3P7Content = { schema: 1, mode: 'lazy-pending', regions: [], places: [], routes: [], people: [], scenes: [], facts: [], entries: [], adventure: [] };
  }

  root.BG3ResourceLoader = {
    VERSION,
    PRIMARY_BASE,
    FALLBACK_BASE,
    loadJson,
    loadScript,
    ensureP7Content,
    ensureArmoryPack,
  };

  // Non-blocking background prefetch of shared static datasets (single-flight deduplicated!)
  if (typeof fetch === 'function') {
    ensureP7Content().catch(() => {});
    ensureArmoryPack().catch(() => {});
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
