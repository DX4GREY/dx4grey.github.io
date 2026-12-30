import { createSpatialWorld } from './world.js';
import { createStoryAudioEngine } from './audio3d.js';

const GITHUB_USER = 'DX4GREY';
const BEAT_PAUSE_MS = 420;
const OUTRO_BREATH_MS = 800;
const ACT_WATCHDOG_MS = 35000;

const storyAudio = createStoryAudioEngine();

const state = {
  content: null,
  certificates: [],
  projects: [],
  moreRepos: [],
  moreReposExpanded: true,
  activeProjectFilter: 'all',
  storyScenes: [],
  studioModels: [],
  studioModel: 'dx4',
  cameraPreset: 'orbit',
  autoSpin: true,
  activeSection: 'hero',
  bloomEnabled: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  filmOpen: false,
  filmPlaying: false,
  filmAct: 0,
  filmActElapsed: 0,
  filmLastTick: 0,
  filmRafId: 0,
  filmLastBeat: -1,
  filmBeatPhase: 'beat0', // 'beat0' | 'pause' | 'beat1' | 'outro' | 'done'
  filmActDurationMs: 14000,
  filmBeatTimer: 0,
  sfxEnabled: true,
  voiceEnabled: storyAudio.getSpeechSupported(),
  lockedPart: null,
  explodePct: 0,
  waveFreq: 100,
  warpPct: 100,
  zoomPct: 100,
  material: 'titanium',
  quoteIndex: -1,
  quoteCount: 1,
  quoteTimer: null,
  telemetry: {
    repos: 67,
    stars: 80,
    followers: 26,
    since: '2023'
  }
};

let world = null;
let revealObserver = null;

// DOM refs
const canvas = document.getElementById('world');
const navLinks = document.querySelectorAll('.nav-links a');
const menuToggleBtn = document.getElementById('menu-toggle-btn');
const mobileNav = document.getElementById('mobile-nav');
const mobileNavClose = document.getElementById('mobile-nav-close');
const mobileFilmBtn = document.getElementById('mobile-film-btn');
const filmNavBtn = document.getElementById('film-nav-btn');
const heroFilmBtn = document.getElementById('hero-film-btn');
const storyWatchBtn = document.getElementById('story-watch-btn');

const heroTelemetryEl = document.getElementById('hero-telemetry');
const heroMarqueeEl = document.getElementById('hero-marquee');

const profileCard = document.getElementById('profile-card');
const namePhilosophyEl = document.getElementById('name-philosophy');
const logoPhilosophyEl = document.getElementById('logo-philosophy');
const pillarsGridEl = document.getElementById('pillars-grid');
const stackMatrixEl = document.getElementById('stack-matrix');
const workbenchStripEl = document.getElementById('workbench-strip');

const storyPillsEl = document.getElementById('story-pills');
const storyChaptersEl = document.getElementById('story-chapters');
const timelineGridEl = document.getElementById('timeline-grid');

const studioModelSwitcher = document.getElementById('studio-model-switcher');
const studioCamPresets = document.getElementById('studio-cam-presets');
const bloomToggleBtn = document.getElementById('bloom-toggle');
const stageZoomInBtn = document.getElementById('stage-zoom-in');
const stageZoomOutBtn = document.getElementById('stage-zoom-out');
const stageAutoSpinBtn = document.getElementById('stage-autospin-btn');
const stageExplodeToggleBtn = document.getElementById('stage-explode-toggle');
const stageFloatTip = document.getElementById('stage-float-tip');
const stageFloatTitle = document.getElementById('stage-float-title');
const stageFloatDetail = document.getElementById('stage-float-detail');
const stageInspectHud = document.getElementById('stage-inspect-hud');
const stageInspectText = document.getElementById('stage-inspect-text');
const stageReadout = document.getElementById('stage-readout');
const explodeSlider = document.getElementById('explode-slider');
const explodeValue = document.getElementById('explode-value');
const waveSlider = document.getElementById('wave-slider');
const waveValue = document.getElementById('wave-value');
const warpSlider = document.getElementById('warp-slider');
const warpValue = document.getElementById('warp-value');
const zoomSlider = document.getElementById('zoom-slider');
const zoomValue = document.getElementById('zoom-value');
const materialSwitcher = document.getElementById('material-switcher');
const modelActionBtn = document.getElementById('model-action-btn');
const modelActionLabel = document.getElementById('model-action-label');
const pulseBtn = document.getElementById('pulse-btn');
const resetBtn = document.getElementById('reset-btn');
const studioSpecsEl = document.getElementById('studio-specs');

const projectFiltersEl = document.getElementById('project-filters');
const projectsFeaturedEl = document.getElementById('projects-featured');
const projectsGrid = document.getElementById('projects-grid');
const moreReposSection = document.getElementById('more-repos-section');
const moreReposToggle = document.getElementById('more-repos-toggle');
const moreReposGrid = document.getElementById('more-repos-grid');
const reposAllLink = document.getElementById('repos-all-link');

const certsList = document.getElementById('certs-list');
const contactLinksEl = document.getElementById('contact-links');
const literaryQuoteEl = document.getElementById('literary-quote');
const quoteMetaEl = document.getElementById('quote-meta');

const certModal = document.getElementById('cert-modal');
const certBackdrop = document.getElementById('cert-backdrop');
const certClose = document.getElementById('cert-close');
const certModalIssuer = document.getElementById('cert-modal-issuer');
const certModalTitle = document.getElementById('cert-modal-title');
const certModalImg = document.getElementById('cert-modal-img');
const certModalDate = document.getElementById('cert-modal-date');
const certModalId = document.getElementById('cert-modal-id');
const certModalDesc = document.getElementById('cert-modal-desc');
const certModalPdf = document.getElementById('cert-modal-pdf');

const cinemaOverlay = document.getElementById('cinema-overlay');
const cinemaAudioViz = document.getElementById('cinema-audio-viz');
const cinemaActMeta = document.getElementById('cinema-act-meta');
const cinemaVoiceBtn = document.getElementById('cinema-voice-btn');
const cinemaSfxBtn = document.getElementById('cinema-sfx-btn');
const cinemaReplayBtn = document.getElementById('cinema-replay-btn');
const cinemaExitBtn = document.getElementById('cinema-exit-btn');
const cinemaTitleOverlay = document.getElementById('cinema-title-overlay');
const cinemaEraKicker = document.getElementById('cinema-era-kicker');
const cinemaHeadline = document.getElementById('cinema-headline');
const cinemaHeadlineStroke = document.getElementById('cinema-headline-stroke');
const cinemaSubtitle = document.getElementById('cinema-subtitle');
const cinemaPrevBtn = document.getElementById('cinema-prev-btn');
const cinemaPlayBtn = document.getElementById('cinema-play-btn');
const cinemaNextBtn = document.getElementById('cinema-next-btn');
const cinemaTimeline = document.getElementById('cinema-timeline');

const MODEL_LABELS = {
  dx4: 'DX4 CORE',
  rfsuite: 'ESP32 RF LAB',
  drone: 'MINI DRONE',
  sumobot: 'SUMOBOT RC'
};

const MODEL_ACTION_LABELS = {
  dx4: 'Resonance Surge',
  rfsuite: 'RF Scan Burst',
  drone: 'Throttle Test',
  sumobot: 'Arena Attack'
};

const CATEGORY_LABELS = {
  all: 'All',
  systems: 'Systems',
  embedded: 'Embedded & RF',
  kernel: 'Kernel',
  security: 'Security'
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(iso) {
  if (!iso) return 'N/A';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  return d.toISOString().slice(0, 10);
}

function observeReveals() {
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
  }
  document.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => {
    revealObserver.observe(el);
  });
}

function updateStageReadout() {
  if (!stageReadout) return;
  const matLabel = state.material === 'wireframe' ? 'WIRE' : state.material.toUpperCase();
  const modelLabel = MODEL_LABELS[state.studioModel] || 'DX4 CORE';
  stageReadout.textContent = `${modelLabel} · ${matLabel} · ${state.explodePct}%`;
}

function setExplodeUI(pct, notifyWorld = true) {
  state.explodePct = Math.max(0, Math.min(100, Math.round(pct)));
  if (explodeSlider) explodeSlider.value = String(state.explodePct);
  if (explodeValue) explodeValue.textContent = `${state.explodePct}%`;
  if (stageExplodeToggleBtn) {
    const isExp = state.explodePct >= 20;
    stageExplodeToggleBtn.classList.toggle('is-active', isExp);
    stageExplodeToggleBtn.setAttribute('aria-pressed', String(isExp));
  }
  updateStageReadout();
  if (notifyWorld && world) world.setExplode(state.explodePct / 100);
}

function setWaveUI(val) {
  state.waveFreq = Math.max(40, Math.min(240, Math.round(val)));
  if (waveSlider) waveSlider.value = String(state.waveFreq);
  const ghz = (2.4 + (state.waveFreq - 100) * 0.0006).toFixed(3);
  if (waveValue) waveValue.textContent = `${ghz} GHz`;
  if (world) world.setWaveFrequency(state.waveFreq / 100);
}

function setWarpUI(val) {
  state.warpPct = Math.max(30, Math.min(320, Math.round(val)));
  if (warpSlider) warpSlider.value = String(state.warpPct);
  if (warpValue) warpValue.textContent = `${(state.warpPct / 100).toFixed(1)}x`;
  if (world) world.setWarpBoost(state.warpPct / 100);
}

function setZoomUI(val, notifyWorld = true) {
  state.zoomPct = Math.max(72, Math.min(145, Math.round(val)));
  if (zoomSlider) zoomSlider.value = String(state.zoomPct);
  if (zoomValue) zoomValue.textContent = `${(state.zoomPct / 100).toFixed(2).replace(/\.00$/, '.0')}x`;
  if (notifyWorld && world) world.setZoom(state.zoomPct / 100);
}

function setAutoSpinUI(enabled) {
  state.autoSpin = Boolean(enabled);
  if (stageAutoSpinBtn) {
    stageAutoSpinBtn.classList.toggle('is-active', state.autoSpin);
    stageAutoSpinBtn.setAttribute('aria-pressed', String(state.autoSpin));
  }
  if (world) world.setAutoSpin(state.autoSpin);
}

function setMaterialUI(mode) {
  const valid = ['titanium', 'obsidian', 'wireframe'].includes(mode) ? mode : 'titanium';
  state.material = valid;
  if (materialSwitcher) {
    materialSwitcher.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.material === valid);
    });
  }
  updateStageReadout();
  if (world) world.setMaterialMode(valid);
}

function setCameraPresetUI(preset) {
  const valid = ['orbit', 'macro', 'top', 'side'].includes(preset) ? preset : 'orbit';
  state.cameraPreset = valid;
  if (studioCamPresets) {
    studioCamPresets.querySelectorAll('[data-cam]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.cam === valid);
    });
  }
  if (world) world.setCameraPreset(valid);
}

function setBloomUI(enabled) {
  state.bloomEnabled = Boolean(enabled);
  if (bloomToggleBtn) {
    bloomToggleBtn.classList.toggle('is-active', state.bloomEnabled);
    bloomToggleBtn.setAttribute('aria-pressed', String(state.bloomEnabled));
    bloomToggleBtn.textContent = state.bloomEnabled ? 'Bloom On' : 'Bloom Off';
  }
  if (world) world.setBloomEnabled(state.bloomEnabled);
}

function setStudioModelUI(modelKey, shouldScroll = false) {
  const valid = ['dx4', 'rfsuite', 'drone', 'sumobot'].includes(modelKey) ? modelKey : 'dx4';
  state.studioModel = valid;
  if (studioModelSwitcher) {
    studioModelSwitcher.querySelectorAll('[data-model]').forEach((btn) => {
      const active = btn.dataset.model === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }
  if (modelActionLabel) {
    modelActionLabel.textContent = MODEL_ACTION_LABELS[valid] || 'Resonance Surge';
  }
  renderStudioSpecs(valid);
  updateStageReadout();
  if (world) {
    world.setStudioModel(valid);
    if (valid !== 'dx4') {
      state.lockedPart = null;
      world.highlightPart(null);
    }
  }
  if (shouldScroll) {
    const el = document.getElementById('studio');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function renderStudioSpecs(modelKey) {
  if (!studioSpecsEl) return;
  const spec = state.studioModels.find((m) => m.key === modelKey) || state.studioModels[0];
  if (!spec) {
    studioSpecsEl.innerHTML = '';
    return;
  }
  const isExternal = /^https?:\/\//i.test(spec.relatedHref || '');
  studioSpecsEl.innerHTML = `
    <div class="specs-head">
      <div>
        <p class="card-kicker mono">${escapeHtml(spec.subtitle)}</p>
        <h3>${escapeHtml(spec.title)}</h3>
      </div>
      ${spec.relatedHref ? `
        <a class="btn-glass small" href="${escapeHtml(spec.relatedHref)}" ${isExternal ? 'target="_blank" rel="noreferrer"' : ''}>
          ${escapeHtml(spec.relatedLabel || 'Learn more')}
        </a>
      ` : ''}
    </div>
    <p class="specs-summary">${escapeHtml(spec.summary)}</p>
    <div class="specs-grid">
      ${(spec.specs || []).map((item) => `
        <div class="spec-cell">
          <span class="mono">${escapeHtml(item.label)}</span>
          <strong>${escapeHtml(item.value)}</strong>
        </div>
      `).join('')}
    </div>
  `;
}

function syncBodyLock() {
  const locked =
    state.filmOpen ||
    certModal.classList.contains('is-open') ||
    mobileNav.classList.contains('is-open');
  document.body.classList.toggle('is-locked', locked);
}

function renderTelemetry() {
  if (!heroTelemetryEl) return;
  const t = state.telemetry;
  const items = [
    { label: 'PUBLIC REPOS', value: `${t.repos}+` },
    { label: 'GITHUB STARS', value: `${t.stars}` },
    { label: 'CORE DOMAINS', value: '04' },
    { label: 'ACTIVE SINCE', value: `${t.since}` }
  ];
  heroTelemetryEl.innerHTML = items.map((item) => `
    <div class="telemetry-cell">
      <strong class="telemetry-value">${escapeHtml(item.value)}</strong>
      <span class="telemetry-label mono">${escapeHtml(item.label)}</span>
    </div>
  `).join('');
}

function renderMarquee() {
  if (!heroMarqueeEl) return;
  const words = state.content.marquees?.primary || [];
  if (!words.length) return;
  const strip = words.map((w) => `<span>${escapeHtml(w)}</span><i aria-hidden="true">◆</i>`).join('');
  heroMarqueeEl.innerHTML = `<div class="marquee-group">${strip}</div><div class="marquee-group" aria-hidden="true">${strip}</div>`;
}

function renderAbout() {
  const id = state.content.identity;
  const quickSkills = ['C++20', 'Kotlin', 'Python', 'Linux Kernel', 'ESP32 / RF', 'Sumobot RC'];

  profileCard.innerHTML = `
    <div class="profile-head">
      <img class="profile-avatar" src="${escapeHtml(id.avatar)}" alt="DX4GREY logo" />
      <div class="profile-meta">
        <div class="profile-title-row">
          <h3>${escapeHtml(id.fullName)}</h3>
          <span class="status-pill mono">${escapeHtml(id.status || 'ACTIVE')}</span>
        </div>
        <p>${escapeHtml(id.handle)} · ${escapeHtml(id.coordinates || id.location)}</p>
      </div>
    </div>
    ${(id.bio || []).map((p) => `<p class="profile-bio">${escapeHtml(p)}</p>`).join('')}
    <div class="meta-tags">
      <span class="tag">${escapeHtml(id.university)}</span>
      ${quickSkills.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join('')}
    </div>
  `;

  namePhilosophyEl.innerHTML = id.namePhilosophy.map((item) => `
    <div class="phil-item">
      <div class="phil-token">${escapeHtml(item.token)}</div>
      <div>
        <h4>${escapeHtml(item.label)}</h4>
        <p>${escapeHtml(item.detail)}</p>
      </div>
    </div>
  `).join('');

  logoPhilosophyEl.innerHTML = id.logoPhilosophy.map((item) => `
    <button class="logo-item" type="button" data-part="${escapeHtml(item.partKey || '')}">
      <strong>${escapeHtml(item.element)}</strong>
      <span>${escapeHtml(item.meaning)}</span>
    </button>
  `).join('');

  logoPhilosophyEl.querySelectorAll('.logo-item').forEach((btn) => {
    const part = btn.dataset.part;
    btn.addEventListener('pointerenter', () => {
      if (world && part) {
        world.highlightPart(part);
        if (part !== 'monochrome') world.setExplode(0.45);
      }
    });
    btn.addEventListener('pointerleave', () => {
      if (world) {
        world.highlightPart(state.lockedPart);
        if (!state.lockedPart) world.setExplode(state.explodePct / 100);
      }
    });
    btn.addEventListener('click', () => {
      if (state.lockedPart === part) {
        state.lockedPart = null;
        btn.classList.remove('is-active');
        if (world) {
          world.highlightPart(null);
          world.setExplode(state.explodePct / 100);
        }
      } else {
        logoPhilosophyEl.querySelectorAll('.logo-item').forEach((b) => b.classList.remove('is-active'));
        state.lockedPart = part;
        btn.classList.add('is-active');
        if (world) {
          world.highlightPart(part);
          world.setExplode(part === 'monochrome' ? 0.25 : 0.65);
          world.pulseRipple();
        }
      }
    });
  });

  if (pillarsGridEl && Array.isArray(id.pillars)) {
    pillarsGridEl.innerHTML = id.pillars.map((p) => `
      <article class="glass-card pillar-card reveal">
        <span class="pillar-code mono">${escapeHtml(p.code)}</span>
        <h3>${escapeHtml(p.title)}</h3>
        <p>${escapeHtml(p.detail)}</p>
        ${Array.isArray(p.tags) ? `
          <div class="meta-tags compact">
            ${p.tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
          </div>
        ` : ''}
      </article>
    `).join('');
  }

  if (stackMatrixEl && Array.isArray(state.content.stackMatrix)) {
    stackMatrixEl.innerHTML = state.content.stackMatrix.map((grp) => `
      <article class="glass-card stack-card reveal">
        <p class="card-kicker mono">${escapeHtml(grp.group)}</p>
        <div class="meta-tags compact">
          ${(grp.items || []).map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join('')}
        </div>
      </article>
    `).join('');
  }

  if (workbenchStripEl && Array.isArray(id.workbench)) {
    workbenchStripEl.innerHTML = id.workbench.map((wb) => `
      <article class="glass-card workbench-card reveal">
        <p class="card-kicker mono">${escapeHtml(wb.label)}</p>
        <h4>${escapeHtml(wb.title)}</h4>
        <p>${escapeHtml(wb.detail)}</p>
      </article>
    `).join('');
  }

  setupLiteraryQuotes(id.literaryQuotes?.length ? id.literaryQuotes : [id.literaryQuote]);
}

function pickRandomQuoteIndex(len, excludeIdx) {
  if (len <= 1) return 0;
  let next = Math.floor(Math.random() * len);
  if (next === excludeIdx) {
    next = (next + 1 + Math.floor(Math.random() * (len - 1))) % len;
  }
  return next;
}

function updateQuoteMeta(idx, len) {
  if (!quoteMetaEl) return;
  quoteMetaEl.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(len).padStart(2, '0')} · click quote to shuffle`;
}

function setupLiteraryQuotes(rawQuotes) {
  if (!literaryQuoteEl) return;
  const quotes = (Array.isArray(rawQuotes) ? rawQuotes : []).filter(Boolean);
  if (!quotes.length) return;
  state.quoteCount = quotes.length;

  const STORAGE_KEY = 'dx4_last_quote';
  const ROTATE_MS = 9000;
  let lastIdx = -1;
  try {
    const saved = Number(sessionStorage.getItem(STORAGE_KEY));
    if (Number.isInteger(saved) && saved >= 0 && saved < quotes.length) {
      lastIdx = saved;
    }
  } catch {
    // Ignore storage errors
  }

  const saveIdx = (idx) => {
    try {
      sessionStorage.setItem(STORAGE_KEY, String(idx));
    } catch {
      // Ignore storage errors
    }
  };

  let fadeTimeout = null;
  const showQuote = (idx, animate = true) => {
    state.quoteIndex = idx;
    saveIdx(idx);
    updateQuoteMeta(idx, quotes.length);
    if (fadeTimeout) {
      clearTimeout(fadeTimeout);
      fadeTimeout = null;
    }
    if (!animate) {
      literaryQuoteEl.textContent = quotes[idx];
      literaryQuoteEl.classList.remove('is-fading');
      return;
    }
    literaryQuoteEl.classList.add('is-fading');
    fadeTimeout = window.setTimeout(() => {
      literaryQuoteEl.textContent = quotes[idx];
      literaryQuoteEl.classList.remove('is-fading');
      fadeTimeout = null;
    }, 320);
  };

  const rotateNext = () => {
    const nextIdx = pickRandomQuoteIndex(quotes.length, state.quoteIndex);
    showQuote(nextIdx, true);
  };

  const restartTimer = () => {
    if (state.quoteTimer) clearInterval(state.quoteTimer);
    if (quotes.length <= 1) return;
    state.quoteTimer = window.setInterval(() => {
      if (document.hidden || state.filmOpen) return;
      rotateNext();
    }, ROTATE_MS);
  };

  const initialIdx = pickRandomQuoteIndex(quotes.length, lastIdx);
  showQuote(initialIdx, false);
  restartTimer();

  const onManualShuffle = () => {
    if (quotes.length <= 1) return;
    rotateNext();
    restartTimer();
  };

  literaryQuoteEl.addEventListener('click', onManualShuffle);
  literaryQuoteEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onManualShuffle();
    }
  });
}

function renderStorySection() {
  storyPillsEl.innerHTML = state.storyScenes.map((sc, i) => `
    <button class="story-pill" type="button" data-act-idx="${i}">
      ${escapeHtml(sc.num)} ${escapeHtml(sc.short)}
    </button>
  `).join('');

  storyPillsEl.querySelectorAll('[data-act-idx]').forEach((btn) => {
    btn.addEventListener('click', () => openCinemaFilm(Number(btn.dataset.actIdx), true));
  });

  if (storyChaptersEl) {
    storyChaptersEl.innerHTML = state.storyScenes.map((sc, i) => `
      <article class="glass-card chapter-card reveal" data-preview-act="${i}">
        <div>
          <div class="chapter-top mono">
            <span class="chapter-num">${escapeHtml(sc.num)} · ${escapeHtml(sc.era)}</span>
            <span class="chapter-badge">${escapeHtml(sc.badge)}</span>
          </div>
          <h3>${escapeHtml(sc.headline)} <span class="muted">${escapeHtml(sc.headlineStroke)}</span></h3>
          <p class="chapter-narrative">${escapeHtml(sc.narrative)}</p>
          <p class="chapter-quote">“${escapeHtml(sc.quote)}”</p>
        </div>
        <div class="chapter-foot">
          <div class="meta-tags compact">
            ${(sc.tags || []).slice(0, 4).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
          </div>
          <button class="btn-glass small" type="button" data-act-idx="${i}">
            <span aria-hidden="true">▶</span>
            <span>Play Act ${escapeHtml(sc.num)}</span>
          </button>
        </div>
      </article>
    `).join('');

    storyChaptersEl.querySelectorAll('[data-act-idx]').forEach((btn) => {
      btn.addEventListener('click', () => openCinemaFilm(Number(btn.dataset.actIdx), true));
    });

    storyChaptersEl.querySelectorAll('[data-preview-act]').forEach((card) => {
      const idx = Number(card.dataset.previewAct);
      const sc = state.storyScenes[idx];
      card.addEventListener('pointerenter', () => {
        if (!world || !sc?.preset || state.filmOpen) return;
        world.setWaveFrequency(sc.preset.wave / 100);
        world.setWarpBoost(sc.preset.warp / 100);
      });
      card.addEventListener('pointerleave', () => {
        if (!world || state.filmOpen) return;
        world.setWaveFrequency(state.waveFreq / 100);
        world.setWarpBoost(state.warpPct / 100);
      });
    });
  }

  if (timelineGridEl && Array.isArray(state.content.timeline)) {
    timelineGridEl.innerHTML = state.content.timeline.map((item) => `
      <article class="glass-card timeline-card reveal">
        <div class="timeline-head mono">
          <span class="timeline-year">${escapeHtml(item.year)}</span>
          <span class="timeline-tag">${escapeHtml(item.tag)}</span>
        </div>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.detail)}</p>
      </article>
    `).join('');
  }
}

function renderCinemaTimeline() {
  cinemaTimeline.innerHTML = state.storyScenes.map((sc, i) => `
    <button class="film-seg" type="button" data-film-act="${i}" role="tab">
      <span class="film-seg-full">${escapeHtml(sc.num)} ${escapeHtml(sc.short)}</span>
      <span class="film-seg-short">${escapeHtml(sc.num)}</span>
      <span class="film-seg-track"><span class="film-seg-fill" id="film-fill-${i}"></span></span>
    </button>
  `).join('');

  cinemaTimeline.querySelectorAll('[data-film-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      storyAudio.playTransition();
      setCinemaAct(Number(btn.dataset.filmAct), true);
    });
  });
}

function updateFilmTimelineBars(actIndex, actProgress) {
  state.storyScenes.forEach((_, i) => {
    const fill = document.getElementById(`film-fill-${i}`);
    if (!fill) return;
    const pct = i < actIndex ? 100 : (i === actIndex ? Math.min(100, actProgress * 100) : 0);
    fill.style.width = `${pct.toFixed(1)}%`;
  });
  cinemaTimeline.querySelectorAll('.film-seg').forEach((btn, i) => {
    btn.classList.toggle('is-active', i === actIndex);
    btn.setAttribute('aria-selected', String(i === actIndex));
  });
}

function syncAudioViz() {
  if (!cinemaAudioViz) return;
  const playing = state.filmOpen && state.filmPlaying && (state.sfxEnabled || state.voiceEnabled);
  const speaking = state.filmOpen && state.filmPlaying && storyAudio.isSpeaking();
  cinemaAudioViz.classList.toggle('is-playing', playing);
  cinemaAudioViz.classList.toggle('is-speaking', speaking);

  // Drive live vocal equalizer heights from Web Audio analyser when playing neural MP3s
  const level = storyAudio.getVoiceLevel();
  const bars = cinemaAudioViz.querySelectorAll('i');
  if (speaking && level > 0.03) {
    bars.forEach((bar, i) => {
      const shape = [0.65, 1.0, 0.85, 1.15, 0.72][i] || 0.8;
      const h = Math.round(3 + Math.min(1, level * shape * 1.45) * 11);
      bar.style.height = `${h}px`;
      bar.style.animation = 'none';
    });
  } else {
    bars.forEach((bar) => {
      bar.style.height = '';
      bar.style.animation = '';
    });
  }
}

function syncAudioButtons() {
  const supported = storyAudio.getSpeechSupported();
  if (cinemaVoiceBtn) {
    cinemaVoiceBtn.disabled = !supported;
    const on = supported && state.voiceEnabled;
    cinemaVoiceBtn.classList.toggle('is-active', on);
    cinemaVoiceBtn.classList.toggle('is-muted', !on);
    cinemaVoiceBtn.setAttribute('aria-pressed', String(on));
    cinemaVoiceBtn.textContent = !supported ? 'No Voice' : (on ? 'Voice On' : 'Voice Off');
  }
  if (cinemaSfxBtn) {
    cinemaSfxBtn.classList.toggle('is-active', state.sfxEnabled);
    cinemaSfxBtn.classList.toggle('is-muted', !state.sfxEnabled);
    cinemaSfxBtn.setAttribute('aria-pressed', String(state.sfxEnabled));
    cinemaSfxBtn.textContent = state.sfxEnabled ? 'SFX On' : 'SFX Off';
  }
  syncAudioViz();
}

function clearPendingBeatTimer() {
  if (state.filmBeatTimer) {
    clearTimeout(state.filmBeatTimer);
    state.filmBeatTimer = 0;
  }
}

function computeActDurationMs(sc) {
  if (!sc) return 14000;
  const beats = sc.beats && sc.beats.length ? sc.beats : [sc.quote, sc.narrative];
  const wordCount = beats.join(' ').trim().split(/\s+/).filter(Boolean).length;
  if (state.voiceEnabled && storyAudio.getSpeechSupported()) {
    if (Array.isArray(sc.beatDurationsMs) && sc.beatDurationsMs.length >= 2) {
      return Math.max(8000, sc.beatDurationsMs[0] + BEAT_PAUSE_MS + sc.beatDurationsMs[1] + OUTRO_BREATH_MS);
    }
    return Math.max(10000, Math.round(wordCount * 460 + 2400));
  }
  return Math.max(8500, Math.round(wordCount * 260 + 2500));
}

function scheduleBeatPause() {
  clearPendingBeatTimer();
  state.filmBeatPhase = 'pause';
  state.filmBeatTimer = window.setTimeout(() => {
    if (state.filmOpen && state.filmPlaying && state.filmBeatPhase === 'pause') {
      triggerFilmBeat(1, { withAudio: true });
    }
  }, BEAT_PAUSE_MS);
}

function scheduleActOutro() {
  clearPendingBeatTimer();
  state.filmBeatPhase = 'outro';
  state.filmBeatTimer = window.setTimeout(() => {
    if (state.filmOpen && state.filmPlaying && state.filmBeatPhase === 'outro') {
      state.filmBeatPhase = 'done';
    }
  }, OUTRO_BREATH_MS);
}

function triggerFilmBeat(beatIdx, { withAudio = true } = {}) {
  const sc = state.storyScenes[state.filmAct];
  if (!sc) return;
  const beats = sc.beats && sc.beats.length ? sc.beats : [sc.quote, sc.narrative];
  const idx = beatIdx === 1 ? 1 : 0;
  const text = beats[idx] || beats[0];
  const audioUrl = Array.isArray(sc.audio) ? (sc.audio[idx] || null) : null;

  clearPendingBeatTimer();
  state.filmLastBeat = idx;
  state.filmBeatPhase = idx === 0 ? 'beat0' : 'beat1';

  cinemaSubtitle.style.opacity = '0';
  window.setTimeout(() => {
    cinemaSubtitle.textContent = text;
    cinemaSubtitle.style.opacity = '1';
  }, 110);

  if (withAudio && state.filmPlaying) {
    storyAudio.playActCue(state.filmAct, idx);
    if (state.voiceEnabled && storyAudio.getSpeechSupported()) {
      storyAudio.speakBeat(text, {
        audioUrl,
        onStart: () => syncAudioViz(),
        onDuration: (ms) => {
          if (Array.isArray(sc.beatDurationsMs)) {
            sc.beatDurationsMs[idx] = Math.round(ms);
            state.filmActDurationMs = computeActDurationMs(sc);
          }
        },
        onEnd: () => {
          syncAudioViz();
          if (!state.filmOpen || !state.filmPlaying) return;
          if (idx === 0 && state.filmLastBeat === 0) {
            scheduleBeatPause();
          } else if (idx === 1 && state.filmLastBeat === 1) {
            scheduleActOutro();
          }
        }
      });
    }
  }
  syncAudioViz();
}

function setCinemaAct(index, resetElapsed = true) {
  const scenes = state.storyScenes;
  if (!scenes.length) return;
  const clamped = ((index % scenes.length) + scenes.length) % scenes.length;
  state.filmAct = clamped;
  const sc = scenes[clamped];
  state.filmActDurationMs = computeActDurationMs(sc);
  if (resetElapsed) {
    state.filmActElapsed = 0;
  }
  state.filmLastBeat = -1;
  state.filmBeatPhase = 'beat0';
  clearPendingBeatTimer();

  // Preload current and next act narration MP3s
  const preloadUrls = [];
  if (Array.isArray(sc.audio)) preloadUrls.push(...sc.audio);
  const nextSc = scenes[clamped + 1];
  if (nextSc && Array.isArray(nextSc.audio)) preloadUrls.push(...nextSc.audio);
  storyAudio.preloadActAudio(preloadUrls);

  cinemaActMeta.textContent = `ACT ${sc.num} / 0${scenes.length} · ${sc.era}`;
  cinemaEraKicker.textContent = `${sc.era} · ${sc.badge}`;
  cinemaHeadline.textContent = sc.headline;
  cinemaHeadlineStroke.textContent = sc.headlineStroke;

  cinemaTitleOverlay.classList.remove('is-animating');
  void cinemaTitleOverlay.offsetWidth;
  cinemaTitleOverlay.classList.add('is-animating');

  if (sc.preset?.pulse && world) world.pulseRipple();
  triggerFilmBeat(0, { withAudio: state.filmPlaying });
  updateFilmTimelineBars(clamped, 0);
  if (world) world.setFilmPlayback(clamped, 0);
}

function filmTick(now) {
  if (!state.filmOpen) return;
  const dt = Math.min(80, Math.max(0, now - state.filmLastTick));
  state.filmLastTick = now;

  const voiceActive = state.voiceEnabled && storyAudio.getSpeechSupported();
  if (state.filmPlaying) {
    state.filmActElapsed += dt;

    if (!voiceActive) {
      if (state.filmLastBeat === 0 && state.filmActElapsed >= state.filmActDurationMs * 0.48) {
        triggerFilmBeat(1, { withAudio: true });
      }
      if (state.filmActElapsed >= state.filmActDurationMs) {
        state.filmBeatPhase = 'done';
      }
    } else if (state.filmActElapsed >= ACT_WATCHDOG_MS) {
      // Hard safety watchdog so an act can never hang forever
      state.filmBeatPhase = 'done';
    }

    if (state.filmBeatPhase === 'done') {
      if (state.filmAct + 1 < state.storyScenes.length) {
        setCinemaAct(state.filmAct + 1, true);
      } else {
        state.filmActElapsed = state.filmActDurationMs;
        state.filmPlaying = false;
        cinemaPlayBtn.textContent = 'Replay';
        storyAudio.pauseFilmAudio();
      }
    }
  }

  const rawProgress = state.filmActElapsed / Math.max(1000, state.filmActDurationMs);
  const progress = state.filmBeatPhase === 'done'
    ? 1
    : Math.min(voiceActive ? 0.98 : 1, rawProgress);
  updateFilmTimelineBars(state.filmAct, progress);
  syncAudioViz();
  if (world) world.setFilmPlayback(state.filmAct, progress);

  state.filmRafId = requestAnimationFrame(filmTick);
}

function openCinemaFilm(startAct = 0, autoplay = true) {
  if (!state.storyScenes.length) return;
  closeCertModal();
  setMobileNav(false);

  storyAudio.unlock();
  storyAudio.setSfxEnabled(state.sfxEnabled);
  storyAudio.setVoiceEnabled(state.voiceEnabled);
  if (autoplay) storyAudio.startFilmAudio();

  state.filmOpen = true;
  state.filmPlaying = autoplay;
  state.filmLastTick = performance.now();
  document.body.classList.add('is-cinema');
  cinemaOverlay.hidden = false;
  cinemaPlayBtn.textContent = autoplay ? 'Pause' : 'Play';
  syncAudioButtons();
  syncBodyLock();

  if (world) world.setFilmMode(true);
  setCinemaAct(startAct, true);

  if (state.filmRafId) cancelAnimationFrame(state.filmRafId);
  state.filmRafId = requestAnimationFrame(filmTick);
}

function closeCinemaFilm() {
  clearPendingBeatTimer();
  storyAudio.stopFilmAudio();
  state.filmOpen = false;
  state.filmPlaying = false;
  if (state.filmRafId) {
    cancelAnimationFrame(state.filmRafId);
    state.filmRafId = 0;
  }
  document.body.classList.remove('is-cinema');
  cinemaOverlay.hidden = true;
  syncAudioViz();
  syncBodyLock();
  if (world) world.setFilmMode(false);
}

function toggleCinemaPlay() {
  if (!state.filmOpen) return;
  const atEnd = !state.filmPlaying && state.filmAct === state.storyScenes.length - 1 && state.filmBeatPhase === 'done';
  if (atEnd) {
    state.filmPlaying = true;
    storyAudio.resumeFilmAudio();
    storyAudio.playTransition();
    setCinemaAct(0, true);
  } else {
    state.filmPlaying = !state.filmPlaying;
    if (state.filmPlaying) {
      const resumed = storyAudio.resumeFilmAudio();
      if (!resumed) {
        if (state.filmBeatPhase === 'pause') {
          scheduleBeatPause();
        } else if (state.filmBeatPhase === 'outro') {
          scheduleActOutro();
        } else {
          triggerFilmBeat(state.filmLastBeat === 1 ? 1 : 0, { withAudio: true });
        }
      }
    } else {
      clearPendingBeatTimer();
      storyAudio.pauseFilmAudio();
    }
  }
  state.filmLastTick = performance.now();
  cinemaPlayBtn.textContent = state.filmPlaying ? 'Pause' : 'Play';
  syncAudioViz();
}

function renderProjectFilters() {
  if (!projectFiltersEl) return;
  const counts = { all: state.projects.length };
  state.projects.forEach((p) => {
    const c = p.category || 'systems';
    counts[c] = (counts[c] || 0) + 1;
  });

  const keys = ['all', 'systems', 'embedded', 'kernel', 'security'].filter((k) => k === 'all' || counts[k]);
  projectFiltersEl.innerHTML = keys.map((k) => `
    <button
      class="filter-pill mono ${state.activeProjectFilter === k ? 'is-active' : ''}"
      type="button"
      role="tab"
      aria-selected="${String(state.activeProjectFilter === k)}"
      data-filter="${escapeHtml(k)}"
    >
      ${escapeHtml(CATEGORY_LABELS[k] || k)} <span>${escapeHtml(counts[k] || 0)}</span>
    </button>
  `).join('');

  projectFiltersEl.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeProjectFilter = btn.dataset.filter || 'all';
      renderProjectFilters();
      renderProjects();
    });
  });
}

function renderProjects() {
  const filter = state.activeProjectFilter;
  const filtered = filter === 'all'
    ? state.projects
    : state.projects.filter((p) => p.category === filter);

  // Flagship spotlight cards when viewing All or matching category
  const featuredList = filtered.filter((p) => p.featured);
  if (projectsFeaturedEl) {
    if (featuredList.length > 0) {
      projectsFeaturedEl.hidden = false;
      projectsFeaturedEl.innerHTML = featuredList.map((p) => `
        <a class="glass-card featured-card reveal is-visible" href="${escapeHtml(p.url)}" target="_blank" rel="noreferrer">
          <div>
            <div class="featured-kicker mono">
              <span>SPOTLIGHT · ${escapeHtml((CATEGORY_LABELS[p.category] || p.category || 'SYSTEMS').toUpperCase())}</span>
              <span class="status-pill">${escapeHtml(p.status || 'ACTIVE')}</span>
            </div>
            <div class="project-top">
              <h3 class="project-name large">${escapeHtml(p.name)}</h3>
              <span class="tag">${escapeHtml(p.language || 'Code')}</span>
            </div>
            <p class="project-desc">${escapeHtml(p.description)}</p>
            ${Array.isArray(p.highlights) && p.highlights.length ? `
              <ul class="bullet-list">
                ${p.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
              </ul>
            ` : ''}
          </div>
          <div class="project-foot">
            <span>${escapeHtml(p.role || 'Developer')} · ★ ${escapeHtml(p.stars)} · ${escapeHtml(formatDate(p.updatedAt))}</span>
            <span>Open repo ↗</span>
          </div>
        </a>
      `).join('');
    } else {
      projectsFeaturedEl.hidden = true;
      projectsFeaturedEl.innerHTML = '';
    }
  }

  // Remaining projects in grid (don't duplicate spotlighted ones on 'all')
  const gridList = filter === 'all'
    ? filtered.filter((p) => !p.featured)
    : filtered;

  projectsGrid.innerHTML = gridList.map((p) => `
    <a class="glass-card project-card reveal is-visible" href="${escapeHtml(p.url)}" target="_blank" rel="noreferrer">
      <div>
        <div class="project-kicker mono">
          <span>${escapeHtml((CATEGORY_LABELS[p.category] || p.category || 'CODE').toUpperCase())}</span>
          <span>${escapeHtml(p.status || '')}</span>
        </div>
        <div class="project-top">
          <h3 class="project-name">${escapeHtml(p.name)}</h3>
          <span class="tag">${escapeHtml(p.language || 'Code')}</span>
        </div>
        <p class="project-desc">${escapeHtml(p.description)}</p>
        ${Array.isArray(p.highlights) && p.highlights.length ? `
          <ul class="bullet-list compact">
            ${p.highlights.slice(0, 2).map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
          </ul>
        ` : ''}
      </div>
      <div class="project-foot">
        <span>★ ${escapeHtml(p.stars)} · ${escapeHtml(formatDate(p.updatedAt))}</span>
        <span>Open repo ↗</span>
      </div>
    </a>
  `).join('');

  reposAllLink.href = state.content.links.repositories;
}

function renderMoreRepos() {
  if (!moreReposSection || !moreReposGrid) return;
  if (!state.moreRepos.length) {
    moreReposSection.hidden = true;
    return;
  }
  moreReposSection.hidden = false;
  moreReposGrid.hidden = !state.moreReposExpanded;
  if (moreReposToggle) {
    moreReposToggle.textContent = state.moreReposExpanded ? 'Collapse' : `Expand (${state.moreRepos.length})`;
    moreReposToggle.setAttribute('aria-expanded', String(state.moreReposExpanded));
  }
  moreReposGrid.innerHTML = state.moreRepos.map((r) => `
    <a class="glass-card mini-repo-card" href="${escapeHtml(r.url)}" target="_blank" rel="noreferrer">
      <div class="mini-repo-top">
        <strong>${escapeHtml(r.name)}</strong>
        <span class="mono muted">${escapeHtml(r.language || 'Code')}</span>
      </div>
      <p>${escapeHtml(r.description || 'Public experiment repository on GitHub.')}</p>
      <div class="mini-repo-foot mono">
        <span>★ ${escapeHtml(r.stars)}</span>
        <span>${escapeHtml(formatDate(r.updatedAt))}</span>
      </div>
    </a>
  `).join('');
}

function renderCertificates() {
  certsList.innerHTML = state.certificates.map((c, idx) => `
    <article class="glass-card cert-showcase reveal is-visible">
      <button class="cert-thumb-btn" type="button" data-cert-idx="${idx}" aria-label="Preview ${escapeHtml(c.title)}">
        <img src="${escapeHtml(c.image)}" alt="${escapeHtml(c.title)}" loading="lazy" />
      </button>
      <div class="cert-info">
        <p class="card-kicker mono">${escapeHtml(c.issuer)}</p>
        <h3>${escapeHtml(c.title)}</h3>
        <p>${escapeHtml(c.description)}</p>
        ${Array.isArray(c.highlights) && c.highlights.length ? `
          <ul class="bullet-list compact cert-bullets">
            ${c.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
          </ul>
        ` : ''}
        <div class="cert-meta-row mono">
          <span>ISSUED <b>${escapeHtml(formatDate(c.date))}</b></span>
          <span>ID <b>${escapeHtml(c.credentialId || 'N/A')}</b></span>
        </div>
        <div class="cert-actions">
          <button class="btn-primary small" type="button" data-cert-idx="${idx}">Inspect</button>
          ${c.studioModel ? `
            <button class="btn-glass small" type="button" data-jump-model="${escapeHtml(c.studioModel)}">
              Inspect in 3D Studio
            </button>
          ` : ''}
          <a class="btn-glass small" href="${escapeHtml(c.pdf || c.image)}" target="_blank" rel="noreferrer">Open PDF ↗</a>
        </div>
      </div>
    </article>
  `).join('');

  certsList.querySelectorAll('[data-cert-idx]').forEach((btn) => {
    btn.addEventListener('click', () => openCertModal(Number(btn.dataset.certIdx)));
  });

  certsList.querySelectorAll('[data-jump-model]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setStudioModelUI(btn.dataset.jumpModel, true);
      if (world) world.pulseRipple();
    });
  });
}

function renderLinks() {
  const l = state.content.links;
  contactLinksEl.innerHTML = `
    <a class="btn-primary" href="${escapeHtml(l.telegram)}" target="_blank" rel="noreferrer">
      <span>Telegram / @Dx4Grey</span><span aria-hidden="true">↗</span>
    </a>
    <a class="btn-glass" href="${escapeHtml(l.github)}" target="_blank" rel="noreferrer">
      <span>GitHub / DX4GREY</span><span aria-hidden="true">↗</span>
    </a>
    <a class="btn-glass" href="${escapeHtml(l.sponsors)}" target="_blank" rel="noreferrer">
      <span>GitHub Sponsors</span><span aria-hidden="true">↗</span>
    </a>
  `;
}

function openCertModal(index) {
  const cert = state.certificates[index];
  if (!cert) return;
  certModalIssuer.textContent = cert.issuer;
  certModalTitle.textContent = cert.title;
  certModalImg.src = cert.image;
  certModalImg.alt = `${cert.title} certificate preview`;
  certModalDate.textContent = formatDate(cert.date);
  certModalId.textContent = cert.credentialId || 'N/A';
  certModalDesc.textContent = cert.description || '';
  certModalPdf.href = cert.pdf || cert.image;
  certModal.classList.add('is-open');
  certModal.setAttribute('aria-hidden', 'false');
  syncBodyLock();
}

function closeCertModal() {
  certModal.classList.remove('is-open');
  certModal.setAttribute('aria-hidden', 'true');
  syncBodyLock();
}

function setMobileNav(open) {
  mobileNav.classList.toggle('is-open', open);
  mobileNav.setAttribute('aria-hidden', String(!open));
  menuToggleBtn.setAttribute('aria-expanded', String(open));
  syncBodyLock();
}

function setupScroll() {
  const sections = document.querySelectorAll('[data-section]');
  const update = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    let current = 'hero';
    const midY = window.innerHeight * 0.45;
    sections.forEach((sec) => {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= midY && rect.bottom >= midY) current = sec.dataset.section;
    });
    state.activeSection = current;
    navLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === current));
    if (world) world.setScrollProgress(progress, current);
  };

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => { update(); ticking = false; });
    }
  }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  window.addEventListener('orientationchange', update, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', update, { passive: true });
  }
  update();
  observeReveals();
}

async function enrichFromGitHub() {
  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${GITHUB_USER}`, {
        headers: { Accept: 'application/vnd.github+json' }
      }),
      fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`, {
        headers: { Accept: 'application/vnd.github+json' }
      })
    ]);

    if (userRes.ok) {
      const user = await userRes.json();
      if (typeof user.public_repos === 'number') state.telemetry.repos = user.public_repos;
      if (typeof user.followers === 'number') state.telemetry.followers = user.followers;
    }

    if (reposRes.ok) {
      const repos = await reposRes.json();
      if (Array.isArray(repos)) {
        const totalStars = repos.reduce((sum, r) => sum + (Number(r.stargazers_count) || 0), 0);
        if (totalStars > 0) state.telemetry.stars = totalStars;

        const map = new Map(repos.map((r) => [r.name.toLowerCase(), r]));
        const curatedKeys = new Set(state.projects.map((p) => p.name.toLowerCase()));

        state.projects = state.projects.map((p) => {
          const live = map.get(p.name.toLowerCase());
          if (!live) return p;
          return {
            ...p,
            stars: live.stargazers_count ?? p.stars,
            language: live.language || p.language,
            description: live.description || p.description,
            updatedAt: live.updated_at || p.updatedAt,
            url: live.html_url || p.url
          };
        });

        state.moreRepos = repos
          .filter((r) => !r.fork && !curatedKeys.has(r.name.toLowerCase()))
          .slice(0, 8)
          .map((r) => ({
            name: r.name,
            language: r.language,
            description: r.description,
            stars: r.stargazers_count || 0,
            updatedAt: r.updated_at,
            url: r.html_url
          }));

        renderProjectFilters();
        renderProjects();
        renderMoreRepos();
      }
    }

    renderTelemetry();
  } catch {
    // Keep curated fallback silently
  }
}

function bindEvents() {
  filmNavBtn.addEventListener('click', () => openCinemaFilm(0, true));
  heroFilmBtn.addEventListener('click', () => openCinemaFilm(0, true));
  storyWatchBtn.addEventListener('click', () => openCinemaFilm(0, true));
  if (mobileFilmBtn) {
    mobileFilmBtn.addEventListener('click', () => openCinemaFilm(0, true));
  }

  cinemaExitBtn.addEventListener('click', closeCinemaFilm);
  if (cinemaVoiceBtn) {
    cinemaVoiceBtn.addEventListener('click', () => {
      if (!storyAudio.getSpeechSupported()) return;
      state.voiceEnabled = !state.voiceEnabled;
      storyAudio.setVoiceEnabled(state.voiceEnabled);
      syncAudioButtons();
      if (state.voiceEnabled && state.filmOpen && state.filmPlaying) {
        triggerFilmBeat(state.filmLastBeat === 1 ? 1 : 0, { withAudio: true });
      }
    });
  }
  if (cinemaSfxBtn) {
    cinemaSfxBtn.addEventListener('click', () => {
      state.sfxEnabled = !state.sfxEnabled;
      storyAudio.setSfxEnabled(state.sfxEnabled);
      syncAudioButtons();
      if (state.sfxEnabled && state.filmOpen) {
        storyAudio.unlock();
        storyAudio.playTransition();
      }
    });
  }
  cinemaReplayBtn.addEventListener('click', () => {
    state.filmPlaying = true;
    state.filmLastTick = performance.now();
    cinemaPlayBtn.textContent = 'Pause';
    storyAudio.resumeFilmAudio();
    storyAudio.playTransition();
    setCinemaAct(0, true);
  });
  cinemaPlayBtn.addEventListener('click', toggleCinemaPlay);
  cinemaPrevBtn.addEventListener('click', () => {
    storyAudio.playTransition();
    setCinemaAct(state.filmAct - 1, true);
  });
  cinemaNextBtn.addEventListener('click', () => {
    storyAudio.playTransition();
    setCinemaAct(state.filmAct + 1, true);
  });

  if (studioModelSwitcher) {
    studioModelSwitcher.querySelectorAll('[data-model]').forEach((btn) => {
      btn.addEventListener('click', () => setStudioModelUI(btn.dataset.model, false));
    });
  }

  if (studioCamPresets) {
    studioCamPresets.querySelectorAll('[data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => setCameraPresetUI(btn.dataset.cam));
    });
  }

  if (bloomToggleBtn) {
    bloomToggleBtn.addEventListener('click', () => setBloomUI(!state.bloomEnabled));
  }

  if (stageZoomInBtn) {
    stageZoomInBtn.addEventListener('click', () => setZoomUI(state.zoomPct + 12));
  }
  if (stageZoomOutBtn) {
    stageZoomOutBtn.addEventListener('click', () => setZoomUI(state.zoomPct - 12));
  }
  if (stageAutoSpinBtn) {
    stageAutoSpinBtn.addEventListener('click', () => setAutoSpinUI(!state.autoSpin));
  }
  if (stageExplodeToggleBtn) {
    stageExplodeToggleBtn.addEventListener('click', () => {
      setExplodeUI(state.explodePct > 25 ? 0 : 72);
      if (world) world.pulseRipple();
    });
  }
  if (modelActionBtn) {
    modelActionBtn.addEventListener('click', () => {
      if (world) world.triggerModelAction();
    });
  }

  if (explodeSlider) {
    explodeSlider.addEventListener('input', () => {
      state.lockedPart = null;
      logoPhilosophyEl.querySelectorAll('.logo-item').forEach((b) => b.classList.remove('is-active'));
      setExplodeUI(Number(explodeSlider.value));
    });
  }
  if (waveSlider) waveSlider.addEventListener('input', () => setWaveUI(Number(waveSlider.value)));
  if (warpSlider) warpSlider.addEventListener('input', () => setWarpUI(Number(warpSlider.value)));
  if (zoomSlider) zoomSlider.addEventListener('input', () => setZoomUI(Number(zoomSlider.value)));

  if (materialSwitcher) {
    materialSwitcher.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => setMaterialUI(btn.dataset.material));
    });
  }
  if (pulseBtn) pulseBtn.addEventListener('click', () => { if (world) world.pulseRipple(); });
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.lockedPart = null;
      logoPhilosophyEl.querySelectorAll('.logo-item').forEach((b) => b.classList.remove('is-active'));
      setExplodeUI(0);
      setWaveUI(100);
      setWarpUI(100);
      setZoomUI(100);
      setAutoSpinUI(true);
      setCameraPresetUI('orbit');
      setMaterialUI('titanium');
      if (world) {
        world.highlightPart(null);
        world.resetRotation();
      }
    });
  }

  if (moreReposToggle) {
    moreReposToggle.addEventListener('click', () => {
      state.moreReposExpanded = !state.moreReposExpanded;
      renderMoreRepos();
    });
  }

  certClose.addEventListener('click', closeCertModal);
  certBackdrop.addEventListener('click', closeCertModal);

  menuToggleBtn.addEventListener('click', () => setMobileNav(true));
  mobileNavClose.addEventListener('click', () => setMobileNav(false));
  mobileNav.addEventListener('click', (e) => {
    if (e.target === mobileNav || e.target.closest('a')) setMobileNav(false);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state.filmOpen) closeCinemaFilm();
      closeCertModal();
      setMobileNav(false);
      return;
    }
    if (state.filmOpen) {
      if (e.code === 'Space') {
        e.preventDefault();
        toggleCinemaPlay();
      } else if (e.key === 'ArrowRight') {
        storyAudio.playTransition();
        setCinemaAct(state.filmAct + 1, true);
      } else if (e.key === 'ArrowLeft') {
        storyAudio.playTransition();
        setCinemaAct(state.filmAct - 1, true);
      } else if (e.key.toLowerCase() === 'm') {
        const anyOn = state.sfxEnabled || (state.voiceEnabled && storyAudio.getSpeechSupported());
        state.sfxEnabled = !anyOn;
        if (storyAudio.getSpeechSupported()) state.voiceEnabled = !anyOn;
        storyAudio.setSfxEnabled(state.sfxEnabled);
        storyAudio.setVoiceEnabled(state.voiceEnabled);
        syncAudioButtons();
      }
      return;
    }

    // Desktop Studio keyboard shortcuts (only when Studio is active & no input/modal focused)
    const modalOpen = certModal.classList.contains('is-open') || mobileNav.classList.contains('is-open');
    const inEditable = e.target && e.target.closest('input, textarea, select, [contenteditable="true"]');
    if (state.activeSection === 'studio' && !modalOpen && !inEditable && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const key = e.key.toLowerCase();
      if (key === '1') setStudioModelUI('dx4', false);
      else if (key === '2') setStudioModelUI('rfsuite', false);
      else if (key === '3') setStudioModelUI('drone', false);
      else if (key === '4') setStudioModelUI('sumobot', false);
      else if (key === 'e') {
        setExplodeUI(state.explodePct > 25 ? 0 : 72);
        if (world) world.pulseRipple();
      } else if (key === 'w') {
        const order = ['titanium', 'obsidian', 'wireframe'];
        const next = order[(order.indexOf(state.material) + 1) % order.length];
        setMaterialUI(next);
      } else if (key === 'r' && resetBtn) {
        resetBtn.click();
      } else if (e.code === 'Space') {
        const focusedInteractive = document.activeElement && document.activeElement.closest('button, a');
        if (!focusedInteractive) {
          e.preventDefault();
          if (world) world.triggerModelAction();
        }
      }
    }
  });
}

async function init() {
  try {
    const [contentRes, certsRes] = await Promise.all([
      fetch('content.json'),
      fetch('certificates.json')
    ]);
    state.content = await contentRes.json();
    state.certificates = await certsRes.json();
    state.projects = [...(state.content.projects || [])];
    state.storyScenes = [...(state.content.storyScenes || [])];
    state.studioModels = [...(state.content.studioModels || [])];
    if (state.content.identity?.telemetry) {
      state.telemetry = { ...state.telemetry, ...state.content.identity.telemetry };
    }
  } catch {
    return;
  }

  renderTelemetry();
  renderMarquee();
  renderAbout();
  renderStorySection();
  renderCinemaTimeline();
  renderStudioSpecs(state.studioModel);
  renderProjectFilters();
  renderProjects();
  renderCertificates();
  renderLinks();
  bindEvents();

  try {
    world = createSpatialWorld(canvas);
    world.setBloomEnabled(state.bloomEnabled);
    setBloomUI(state.bloomEnabled);
    setAutoSpinUI(state.autoSpin);
    world.onExplodeChange((pct) => setExplodeUI(pct, false));
    world.onZoomChange((pct) => setZoomUI(pct, false));
    world.onInspectPart((info) => {
      if (stageInspectText && stageInspectHud) {
        if (info && info.label) {
          stageInspectHud.classList.add('is-inspecting');
          const prefix = info.locked ? '[LOCKED] ' : '';
          stageInspectText.textContent = info.detail
            ? `${prefix}${info.label} — ${info.detail}`
            : `${prefix}${info.label}`;
        } else {
          stageInspectHud.classList.remove('is-inspecting');
          stageInspectText.textContent = 'Drag 360° · Hover/Click parts · Double-click to explode';
        }
      }
      if (stageFloatTip && stageFloatTitle && stageFloatDetail) {
        if (info && info.label && info.inStudio && !info.locked && window.innerWidth > 960) {
          stageFloatTitle.textContent = info.label;
          stageFloatDetail.textContent = info.detail || '';
          const stageEl = document.querySelector('.studio-stage');
          const maxW = stageEl ? Math.max(80, stageEl.clientWidth - 260) : 400;
          const maxH = stageEl ? Math.max(60, stageEl.clientHeight - 100) : 300;
          const tx = Math.max(12, Math.min(maxW, (info.x || 0) + 18));
          const ty = Math.max(54, Math.min(maxH, (info.y || 0) + 14));
          stageFloatTip.style.left = `${tx}px`;
          stageFloatTip.style.top = `${ty}px`;
          stageFloatTip.hidden = false;
        } else {
          stageFloatTip.hidden = true;
        }
      }
    });
  } catch {
    // Graceful fallback keeps dark editorial layout intact
  }

  setupScroll();
  syncAudioButtons();
  window.addEventListener('beforeunload', () => storyAudio.dispose());
  enrichFromGitHub();
}

init();
