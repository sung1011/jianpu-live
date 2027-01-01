// ============================================================================
// PWA Offline Registration & Initial-Only Update Checker
// - Serves everything 100% offline from Cache Storage once installed
// - Checks for SW updates ONLY on initial page load (silently ignored offline)
// - Surfaces a clean non-intrusive toast when a new song/app version is ready
// ============================================================================

let toastEl = null;

function ensureToast() {
  if (toastEl) return toastEl;
  toastEl = document.createElement('div');
  toastEl.id = 'pwaUpdateToast';
  toastEl.className = 'pwa-toast hidden';
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');
  document.body.appendChild(toastEl);
  return toastEl;
}

function showUpdateBanner(waitingWorker) {
  const el = ensureToast();
  el.innerHTML = `
    <span class="pwa-toast-text">发现新版本曲库，刷新即可体验最新内容</span>
    <div class="pwa-toast-actions">
      <button type="button" id="pwaApplyUpdateBtn" class="btn btn-primary btn-sm">立即更新</button>
      <button type="button" id="pwaDismissBtn" class="btn btn-sm">稍后</button>
    </div>
  `;
  el.classList.remove('hidden');

  el.querySelector('#pwaApplyUpdateBtn').addEventListener('click', () => {
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  });
  el.querySelector('#pwaDismissBtn').addEventListener('click', () => {
    el.classList.add('hidden');
  });
}

function showOfflineReadyToast() {
  const el = ensureToast();
  el.innerHTML = `<span class="pwa-toast-text">曲库已缓存到本地，断网也能完整演奏</span>`;
  el.classList.remove('hidden');
  setTimeout(() => {
    if (el && !el.querySelector('#pwaApplyUpdateBtn')) {
      el.classList.add('hidden');
    }
  }, 3600);
}

function syncOfflineBadge() {
  const badge = document.getElementById('offlineStatusBadge');
  if (!badge) return;
  if (!navigator.onLine) {
    badge.textContent = '离线模式运行中 · 已启用本地缓存';
    badge.classList.remove('hidden');
  } else {
    badge.textContent = '支持离线使用 · 启动时自动检查更新';
    badge.classList.remove('hidden');
  }
}

export function initPWA() {
  syncOfflineBadge();
  window.addEventListener('online', syncOfflineBadge);
  window.addEventListener('offline', syncOfflineBadge);

  if (!('serviceWorker' in navigator)) return;

  // Reload once smoothly when the newly activated SW takes control after user confirms update
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  // Register on initial load; updateViaCache: 'none' ensures the single boot check never reads a stale sw.js
  const register = async () => {
    try {
      const hadController = !!navigator.serviceWorker.controller;
      const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });

      // If an updated SW is already waiting from a previous visit
      if (reg.waiting && hadController) {
        showUpdateBanner(reg.waiting);
      }

      reg.addEventListener('updatefound', () => {
        const nextWorker = reg.installing;
        if (!nextWorker) return;
        nextWorker.addEventListener('statechange', () => {
          if (nextWorker.state === 'installed') {
            if (navigator.serviceWorker.controller) {
              // New version downloaded in background; invite user to reload
              showUpdateBanner(nextWorker);
            } else {
              // First-ever offline precache complete!
              showOfflineReadyToast();
            }
          }
        });
      });

      // Perform a single silent update check on startup only (no periodic polling!)
      if (navigator.onLine) {
        reg.update().catch(() => {});
      }
    } catch (_) {
      // Fail silently on unsupported origins (e.g. file:// preview)
    }
  };

  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
}
