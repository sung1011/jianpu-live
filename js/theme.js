// ============================================================================
// Shared Theme Controller (宣纸日间 / 墨韵夜间, persisted in localStorage)
// ============================================================================

const THEME_KEY = 'jianpu_live_theme';

export function initTheme(toggleBtnEl) {
  const saved = safeGet(THEME_KEY);
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initial = saved || (prefersDark ? 'dark' : 'light');
  applyTheme(initial, toggleBtnEl);

  if (toggleBtnEl) {
    toggleBtnEl.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next, toggleBtnEl);
      safeSet(THEME_KEY, next);
    });
  }
}

function applyTheme(theme, btn) {
  document.documentElement.dataset.theme = theme;
  if (btn) {
    const label = btn.querySelector('[data-theme-label]');
    if (label) label.textContent = theme === 'dark' ? '宣纸日间' : '墨韵夜间';
    btn.setAttribute('aria-label', theme === 'dark' ? '切换为宣纸日间主题' : '切换为墨韵夜间主题');
  }
}

function safeGet(k) {
  try { return localStorage.getItem(k); } catch (_) { return null; }
}

function safeSet(k, v) {
  try { localStorage.setItem(k, v); } catch (_) {}
}
