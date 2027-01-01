// ============================================================================
// PWA Offline Registration, Dynamic Top-Bar Status Icon & Boot Update Check
// States:
//   - online       (翠绿): 在线，已就绪（点击可手动检查更新）
//   - offline      (琥珀): 离线模式运行中（读取本地缓存）
//   - updating     (靛蓝): 正在检查或后台下载曲库更新（旋转图标）
//   - update-ready (朱红): 新版本已就绪（点击立即刷新切换）
// ============================================================================

const STATUS_META = {
  online: {
    label: '在线',
    title: '在线 · 曲库已支持离线使用（点击手动检查更新）',
    icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"></path><path d="M1.42 9a16 16 0 0 1 21.16 0"></path><path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path><line x1="12" y1="20" x2="12.01" y2="20"></line></svg>`,
  },
  offline: {
    label: '离线',
    title: '离线模式运行中 · 已启用本地离线曲库',
    icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="1" x2="23" y2="23"></line><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"></path><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"></path><path d="M10.71 5.05A16 16 0 0 1 22.58 9"></path><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"></path><path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path><line x1="12" y1="20" x2="12.01" y2="20"></line></svg>`,
  },
  updating: {
    label: '更新中',
    title: '正在检查或下载最新曲库…',
    icon: `<svg class="net-spin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>`,
  },
  'update-ready': {
    label: '有更新',
    title: '发现新版本曲库，点击立即刷新生效',
    icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`,
  },
};

let toastEl = null;
let currentStatus = 'online';
let swRegistration = null;
let waitingWorkerRef = null;
let isInstallingUpdate = false;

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

function setNetStatus(status) {
  currentStatus = status;
  const meta = STATUS_META[status] || STATUS_META.online;

  const btn = document.getElementById('netStatusBtn');
  if (btn) {
    btn.dataset.status = status;
    btn.title = meta.title;
    btn.setAttribute('aria-label', `${meta.label}：${meta.title}`);
    const iconSlot = btn.querySelector('.net-status-icon');
    const labelSlot = btn.querySelector('.net-status-label');
    if (iconSlot) iconSlot.innerHTML = meta.icon;
    if (labelSlot) labelSlot.textContent = meta.label;
  }

  const badge = document.getElementById('offlineStatusBadge');
  if (badge) {
    const footerText = {
      online: '在线 · 曲库支持完全离线使用（启动时自动检查更新）',
      offline: '离线模式运行中 · 已启用本地缓存',
      updating: '正在检查或更新本地曲库缓存…',
      'update-ready': '发现新版本曲库 · 点击顶部「有更新」或下方按钮立即刷新',
    };
    badge.textContent = footerText[status] || footerText.online;
    badge.classList.remove('hidden');
  }
}

function settleStatus() {
  if (!navigator.onLine) {
    setNetStatus('offline');
  } else if (waitingWorkerRef) {
    setNetStatus('update-ready');
  } else if (isInstallingUpdate) {
    setNetStatus('updating');
  } else {
    setNetStatus('online');
  }
}

function applyWaitingUpdate() {
  if (!waitingWorkerRef) return;
  setNetStatus('updating');
  waitingWorkerRef.postMessage({ type: 'SKIP_WAITING' });
}

function showUpdateBanner(waitingWorker) {
  waitingWorkerRef = waitingWorker;
  isInstallingUpdate = false;
  setNetStatus('update-ready');

  const el = ensureToast();
  el.innerHTML = `
    <span class="pwa-toast-text">发现新版本曲库，刷新即可体验最新内容</span>
    <div class="pwa-toast-actions">
      <button type="button" id="pwaApplyUpdateBtn" class="btn btn-primary btn-sm">立即更新</button>
      <button type="button" id="pwaDismissBtn" class="btn btn-sm">稍后</button>
    </div>
  `;
  el.classList.remove('hidden');

  el.querySelector('#pwaApplyUpdateBtn').addEventListener('click', applyWaitingUpdate);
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

async function runUpdateCheck(minSpinMs = 0) {
  if (!navigator.onLine) {
    setNetStatus('offline');
    return;
  }
  if (!swRegistration) {
    settleStatus();
    return;
  }
  const startedAt = performance.now();
  setNetStatus('updating');
  try {
    await swRegistration.update();
  } catch (_) {
    // Offline or network hiccup: silently settle below
  }
  const elapsed = performance.now() - startedAt;
  const waitMore = Math.max(0, minSpinMs - elapsed);
  if (waitMore > 0) {
    await new Promise((r) => setTimeout(r, waitMore));
  }
  settleStatus();
}

export function initPWA() {
  // Initial immediate render before SW resolves
  setNetStatus(navigator.onLine ? 'online' : 'offline');

  window.addEventListener('online', () => {
    settleStatus();
  });
  window.addEventListener('offline', () => {
    isInstallingUpdate = false;
    setNetStatus('offline');
  });

  // Top toolbar status button click behavior
  const statusBtn = document.getElementById('netStatusBtn');
  if (statusBtn) {
    statusBtn.addEventListener('click', () => {
      if (currentStatus === 'update-ready' && waitingWorkerRef) {
        applyWaitingUpdate();
      } else if (currentStatus === 'online') {
        runUpdateCheck(520);
      } else if (currentStatus === 'offline') {
        const el = ensureToast();
        el.innerHTML = `<span class="pwa-toast-text">当前处于离线状态，已使用本地缓存曲库运行</span>`;
        el.classList.remove('hidden');
        setTimeout(() => {
          if (el && !el.querySelector('#pwaApplyUpdateBtn')) el.classList.add('hidden');
        }, 2600);
      }
    });
  }

  if (!('serviceWorker' in navigator)) return;

  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  const register = async () => {
    try {
      const hadController = !!navigator.serviceWorker.controller;
      const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      swRegistration = reg;

      const trackInstalling = (worker) => {
        if (!worker) return;
        const onState = () => {
          if (worker.state === 'installed') {
            isInstallingUpdate = false;
            if (navigator.serviceWorker.controller) {
              showUpdateBanner(worker);
            } else {
              settleStatus();
              showOfflineReadyToast();
            }
          } else if (worker.state === 'activated' || worker.state === 'redundant') {
            isInstallingUpdate = false;
            settleStatus();
          }
        };

        if (worker.state === 'installing') {
          isInstallingUpdate = true;
          setNetStatus('updating');
          worker.addEventListener('statechange', onState);
        } else {
          onState();
        }
      };

      if (reg.waiting && hadController) {
        showUpdateBanner(reg.waiting);
      } else if (reg.installing) {
        trackInstalling(reg.installing);
      }

      reg.addEventListener('updatefound', () => {
        trackInstalling(reg.installing);
      });

      // Single boot-only silent update check (no background polling!)
      if (navigator.onLine && !waitingWorkerRef && !isInstallingUpdate) {
        await runUpdateCheck(0);
      } else {
        settleStatus();
      }
    } catch (_) {
      settleStatus();
    }
  };

  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
}
