/* 《剑湾手札》v1.8.1-cdn.18 轻量卡内更新器、恢复入口与冒险终端引导器
 * - 独立保留版本检查、更新清单拉取、恢复提示能力（即使公网业务模块失效，更新器仍可独立工作）
 * - 按需从公网/本地加载完整冒险终端 runtime/hub-bootstrap.js（带 SHA-256 校验与备用线路）
 */
(function (root) {
  'use strict';
  const RELEASE = 'v1.8.1-cdn.18';
  const PRIMARY_BASE = 'https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@v1.8.1-cdn.18-assets';
  const FALLBACK_BASE = 'https://raw.githubusercontent.com/feiluoze/bg3-tabletop-mvu-assets/v1.8.1-cdn.18-assets';
  const HUB_PATH = 'runtime/hub-bootstrap.js';
  const HUB_SHA256 = '5c9624358eb0bd8ab4859c5b31b57914e06c0e445c3fda74a4b6db9a96656953';
  const LATEST_URLS = [
    'https://cdn.jsdelivr.net/gh/feiluoze/bg3-tabletop-mvu-assets@release-1.3/updater/latest.json',
    'https://raw.githubusercontent.com/feiluoze/bg3-tabletop-mvu-assets/release-1.3/updater/latest.json',
  ];

  const hostWin = (() => { try { return root.parent && root.parent !== root ? root.parent : root; } catch { return root; } })();
  if (hostWin.__BG3_HUB_BOOT_VERSION__ === RELEASE && hostWin.__BG3_HUB_BOOTED__) return;
  hostWin.__BG3_HUB_BOOT_VERSION__ = RELEASE;

  async function sha256Hex(buf) {
    const d = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(d), b => b.toString(16).padStart(2, '0')).join('');
  }

  async function fetchFirst(urls, timeoutMs = 15000) {
    let err = null;
    for (const u of urls) {
      try {
        const r = await fetch(u, { credentials: 'omit', cache: 'default', signal: AbortSignal.timeout(timeoutMs) });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r;
      } catch (e) { err = e; }
    }
    throw err || new Error('网络资源暂时不可达');
  }

  function mountFallbackRecoveryButton(reason) {
    try {
      const doc = hostWin.document;
      if (!doc || doc.getElementById('bg3-slim-recovery-btn')) return;
      const btn = doc.createElement('button');
      btn.id = 'bg3-slim-recovery-btn';
      btn.type = 'button';
      btn.textContent = '剑湾手札 · 更新与重试';
      btn.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:2147483000;padding:8px 12px;border-radius:8px;border:1px solid #c9a86a;background:#1a1612;color:#f0e4cc;font-size:13px;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.45);';
      btn.onclick = async () => {
        btn.disabled = true;
        btn.textContent = '正在重试加载终端…';
        try {
          await bootHub();
          btn.remove();
        } catch (e) {
          btn.disabled = false;
          btn.textContent = '暂时无法加载，点击重试';
          try {
            const latestRes = await fetchFirst(LATEST_URLS, 8000);
            const latest = await latestRes.json();
            hostWin.alert(`《剑湾手札》当前版本：${RELEASE}\n最新正式版本：${latest.release || '未知'}\n终端加载提示：${String(e.message || reason)}\n\n可检查网络或稍后重试；旧档数据安全保留。`);
          } catch {
            hostWin.alert(`《剑湾手札》当前版本：${RELEASE}\n暂时无法连接资源线路（${String(e.message || reason)}），请检查网络或本地资源服务后重试。`);
          }
        }
      };
      doc.body.appendChild(btn);
    } catch {}
  }

  async function bootHub() {
    if (hostWin.__BG3_HUB_BOOTED__ === RELEASE) return true;
    const urls = [`${PRIMARY_BASE.replace(/\/+$/, '')}/${HUB_PATH}`];
    if (FALLBACK_BASE && FALLBACK_BASE !== PRIMARY_BASE) urls.push(`${FALLBACK_BASE.replace(/\/+$/, '')}/${HUB_PATH}`);
    let buf, last;for (const target of urls) {try {const response=await fetchFirst([target],25000);const candidate=await response.arrayBuffer();if(HUB_SHA256&&await sha256Hex(candidate)!==HUB_SHA256)throw new Error('冒险终端脚本校验不一致');buf=candidate;break;}catch(error){last=error;}}if(!buf)throw last||new Error('冒险终端加载失败');
    const code = new TextDecoder().decode(buf);
    const fn = new Function(code);
    fn();
    hostWin.__BG3_HUB_BOOTED__ = RELEASE;
    try { hostWin.document?.getElementById('bg3-slim-recovery-btn')?.remove(); } catch {}
    return true;
  }

  root.BG3SlimUpdater = {
    release: RELEASE,
    bootHub,
    checkLatest: async () => (await fetchFirst(LATEST_URLS, 8000)).json(),
  };

  bootHub().catch(err => {
    console.warn('[BG3 Slim Updater] Hub deferred:', err);
    mountFallbackRecoveryButton(err?.message || '网络波动');
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
