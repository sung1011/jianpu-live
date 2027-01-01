// ============================================================================
// 曲库主界面控制器 (Home Library Page)
// Search, Category Filter, SVG Opening Motif Preview, 1-Click Audition & Guide
// ============================================================================

import { SONG_CATALOG } from '../songs/index.js';
import { degreeToMidi } from './engine/music-theory.js';
import { renderMiniMotifSvg } from './engine/score-renderer.js';
import { ScoreAudioEngine } from './engine/audio-engine.js';
import { initTheme } from './theme.js';
import { initPWA } from './pwa.js';

const HISTORY_KEY = 'jianpu_live_recent';
const LAST_OPENED_KEY = 'jianpu_live_last_opened';

function getPracticeHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function resolveHeroSong() {
  const latestSong = SONG_CATALOG[SONG_CATALOG.length - 1] || SONG_CATALOG[0];
  try {
    const lastId = localStorage.getItem(LAST_OPENED_KEY);
    if (lastId) {
      const matched = SONG_CATALOG.find((s) => s.id === lastId);
      if (matched) return { song: matched, isRecent: true };
    }
    const history = getPracticeHistory();
    let bestSong = null;
    let bestTs = -1;
    for (const s of SONG_CATALOG) {
      const ts = Number(history[s.id]);
      if (Number.isFinite(ts) && ts > bestTs) {
        bestTs = ts;
        bestSong = s;
      }
    }
    if (bestSong) return { song: bestSong, isRecent: true };
  } catch (_) {}
  return { song: latestSong, isRecent: false };
}

function formatRecent(ts) {
  if (!ts) return '';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return '刚刚练习过';
  if (diffMin < 60) return `${diffMin} 分钟前练过`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} 小时前练过`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} 天前练过`;
}

function initHome() {
  initTheme(document.getElementById('themeToggleBtn'));
  initPWA();

  const previewAudio = new ScoreAudioEngine();
  let previewStopTimer = null;
  let activePreviewBtn = null;

  let selectedCategory = '全部曲目';
  let searchQuery = '';

  const categories = ['全部曲目', ...new Set(SONG_CATALOG.map((s) => s.category))];
  const filterTabsEl = document.getElementById('filterTabs');
  const songGridEl = document.getElementById('songGrid');
  const searchInput = document.getElementById('songSearchInput');
  const countEl = document.getElementById('libraryCount');

  // Render Hero featured motif & quick-open CTA (last opened song, or latest added song by default)
  function renderHeroFeatured() {
    const { song: featured, isRecent } = resolveHeroSong();
    if (!featured) return;

    const heroMotifTitle = document.getElementById('heroMotifTitle');
    const heroMotifMeta = document.getElementById('heroMotifMeta');
    const heroMotifMount = document.getElementById('heroMotifMount');
    const heroQuickOpenBtn = document.getElementById('heroQuickOpenBtn');
    const heroQuickOpenLabel = document.getElementById('heroQuickOpenLabel');

    if (heroMotifTitle) {
      heroMotifTitle.textContent = `${isRecent ? '最近打开' : '最新收录'} · 《${featured.title}》`;
    }
    if (heroMotifMeta) {
      heroMotifMeta.textContent = `${featured.keyDisplay} · ${featured.timeSignature}`;
    }
    if (heroMotifMount && featured.motifBars) {
      heroMotifMount.innerHTML = '';
      heroMotifMount.appendChild(renderMiniMotifSvg(featured.motifBars));
    }
    if (heroQuickOpenBtn) {
      heroQuickOpenBtn.href = `player.html?song=${encodeURIComponent(featured.id)}`;
    }
    if (heroQuickOpenLabel) {
      heroQuickOpenLabel.textContent = `立即打开《${featured.title}》动态谱`;
    }
  }

  renderHeroFeatured();

  function renderFilterTabs() {
    filterTabsEl.innerHTML = '';
    categories.forEach((cat) => {
      const count = cat === '全部曲目'
        ? SONG_CATALOG.length
        : SONG_CATALOG.filter((s) => s.category === cat).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `filter-tab ${cat === selectedCategory ? 'active' : ''}`;
      btn.textContent = `${cat} (${count})`;
      btn.addEventListener('click', () => {
        selectedCategory = cat;
        renderFilterTabs();
        renderSongCards();
      });
      filterTabsEl.appendChild(btn);
    });
  }

  function stopMotifPreview() {
    clearTimeout(previewStopTimer);
    if (activePreviewBtn) {
      activePreviewBtn.classList.remove('active');
      activePreviewBtn.querySelector('[data-preview-label]').textContent = '试听主题';
      activePreviewBtn = null;
    }
  }

  function auditionMotif(song, btn) {
    if (activePreviewBtn === btn) {
      stopMotifPreview();
      return;
    }
    stopMotifPreview();

    const ctx = previewAudio.ensureContext();
    if (!ctx) return;

    activePreviewBtn = btn;
    btn.classList.add('active');
    btn.querySelector('[data-preview-label]').textContent = '试听中...';

    const secPerBeat = 60 / (song.defaultBpm || 60);
    const startT = ctx.currentTime + 0.04;
    let beatOffset = 0;
    const timbre = song.defaultTimbre || 'jinghu';

    // Collect merged motif events
    const events = [];
    (song.motifBars || []).forEach((bar) => {
      bar.notes.forEach((n) => {
        if (n.p === '-') {
          if (events.length) events[events.length - 1].dur += n.d;
        } else if (n.p !== '0') {
          events.push({
            startBeat: beatOffset,
            dur: n.d,
            midi: degreeToMidi(n.p, n.oct || 0, song.baseRootMidi || 69),
          });
        }
        beatOffset += n.d;
      });
    });

    const scheduleAll = () => {
      const t0 = previewAudio.ctx.currentTime + 0.03;
      events.forEach((ev) => {
        previewAudio.triggerMelodyNote(
          timbre,
          ev.midi,
          null,
          t0 + ev.startBeat * secPerBeat,
          ev.dur * secPerBeat,
          0.34
        );
      });
    };

    if (ctx.state === 'running') {
      scheduleAll();
    } else {
      ctx.resume().then(scheduleAll).catch(() => {});
    }

    const totalMs = Math.ceil((beatOffset * secPerBeat + 0.4) * 1000);
    previewStopTimer = setTimeout(() => {
      if (activePreviewBtn === btn) stopMotifPreview();
    }, totalMs);
  }

  function renderSongCards() {
    const history = getPracticeHistory();
    const q = searchQuery.trim().toLowerCase();

    const filtered = SONG_CATALOG.filter((song) => {
      if (selectedCategory !== '全部曲目' && song.category !== selectedCategory) return false;
      if (!q) return true;
      const haystack = `${song.title} ${song.subtitle} ${song.composer} ${song.lyricist || ''} ${song.category} ${song.excerpt} ${(song.tags || []).join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });

    countEl.textContent = `已收录 ${SONG_CATALOG.length} 首动态简谱`;
    songGridEl.innerHTML = '';

    filtered.forEach((song) => {
      const recentStr = formatRecent(history[song.id]);
      const card = document.createElement('article');
      card.className = 'song-card';

      const motifWrap = document.createElement('div');
      motifWrap.className = 'song-motif-preview';
      if (song.motifBars) {
        motifWrap.appendChild(renderMiniMotifSvg(song.motifBars));
      }

      card.innerHTML = `
        <div>
          <div class="song-card-top">
            <div>
              <h2 class="song-card-title">${song.title}</h2>
              <p class="song-card-sub">${song.subtitle} · ${song.composer} 曲${song.lyricist ? ` / ${song.lyricist} 词` : (song.arranger ? ` / ${song.arranger} 改编` : '')}</p>
            </div>
            <span class="tag tag-accent">${song.keyDisplay}</span>
          </div>
          <div class="song-badges">
            <span class="tag">${song.category}</span>
            <span class="tag">${song.timeSignature} 拍</span>
            <span class="tag">${song.measures} 小节</span>
            <span class="tag">${song.durationLabel}</span>
            ${recentStr ? `<span class="tag tag-gold">${recentStr}</span>` : ''}
          </div>
        </div>
      `;

      const topBlock = card.firstElementChild;
      topBlock.appendChild(motifWrap);

      const excerptEl = document.createElement('p');
      excerptEl.className = 'song-excerpt';
      excerptEl.textContent = song.excerpt;
      topBlock.appendChild(excerptEl);

      const footer = document.createElement('div');
      footer.className = 'song-card-footer';
      footer.innerHTML = `
        <span class="song-card-stats">默认 ${song.defaultBpm} BPM · 难度：${song.difficulty}</span>
        <div class="song-card-actions">
          <button type="button" class="btn btn-sm" data-audition-btn>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
            <span data-preview-label>试听主题</span>
          </button>
          <a href="player.html?song=${encodeURIComponent(song.id)}" class="btn btn-primary btn-sm">
            <span>进入动态谱</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </a>
        </div>
      `;

      footer.querySelector('[data-audition-btn]').addEventListener('click', (e) => {
        auditionMotif(song, e.currentTarget);
      });

      card.appendChild(footer);
      songGridEl.appendChild(card);
    });

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'add-song-card';
      empty.style.gridColumn = '1 / -1';
      empty.innerHTML = `
        <div>
          <h3>未找到匹配的曲目</h3>
          <p>尝试换个关键词搜索，或点击「全部曲目」查看当前曲库。</p>
        </div>
      `;
      songGridEl.appendChild(empty);
    }
  }

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderSongCards();
  });

  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      renderHeroFeatured();
      renderSongCards();
    }
  });
  window.addEventListener('storage', (e) => {
    if (e.key === HISTORY_KEY || e.key === LAST_OPENED_KEY) {
      renderHeroFeatured();
      renderSongCards();
    }
  });

  renderFilterTabs();
  renderSongCards();
}

initHome();
