// ============================================================================
// Shared Theme Controller — Default: Follow System (跟随系统)
// Supports live OS theme switching + optional manual override (light / dark)
// ============================================================================

const THEME_KEY = 'jianpu_live_theme_mode'; // 'system' | 'light' | 'dark'

export function initTheme(toggleBtnEl) {
  const mql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let mode = safeGet(THEME_KEY) || 'system';
  if (!['system', 'light', 'dark'].includes(mode)) mode = 'system';

  const apply = () => {
    if (mode === 'system') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.dataset.theme = mode;
    }
    updateButton(mode, toggleBtnEl);
  };

  apply();

  // Live follow OS dark/light mode switches while in 'system' mode
  if (mql) {
    const onSystemChange = () => {
      if (mode === 'system') apply();
    };
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onSystemChange);
    } else if (typeof mql.addListener === 'function') {
      mql.addListener(onSystemChange);
    }
  }

  if (toggleBtnEl) {
    toggleBtnEl.addEventListener('click', () => {
      const sysDark = !!(mql && mql.matches);
      // From 'system', jump directly to the opposite visual theme first for instant feedback
      if (mode === 'system') {
        mode = sysDark ? 'light' : 'dark';
      } else if ((sysDark && mode === 'light') || (!sysDark && mode === 'dark')) {
        mode = sysDark ? 'dark' : 'light';
      } else {
        mode = 'system';
      }

      if (mode === 'system') safeRemove(THEME_KEY);
      else safeSet(THEME_KEY, mode);
      apply();
    });
  }
}

function updateButton(mode, btn) {
  if (!btn) return;
  const labels = {
    system: '跟随系统',
    light: '宣纸日间',
    dark: '墨韵夜间',
  };
  const label = btn.querySelector('[data-theme-label]');
  if (label) label.textContent = labels[mode];
  btn.title = `当前主题：${labels[mode]}（点击切换）`;
  btn.setAttribute('aria-label', `当前主题：${labels[mode]}，点击切换`);
}

function safeGet(k) {
  try { return localStorage.getItem(k); } catch (_) { return null; }
}

function safeSet(k, v) {
  try { localStorage.setItem(k, v); } catch (_) {}
}

function safeRemove(k) {
  try { localStorage.removeItem(k); } catch (_) {}
}
