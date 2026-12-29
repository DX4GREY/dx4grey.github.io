import { createSpatialWorld } from './world.js';

const GITHUB_USER = 'DX4GREY';
const FILM_ACT_MS = 7500;
const FEATURED_COUNT = 6;

const state = {
  content: null,
  certificates: [],
  projects: [],
  storyScenes: [],
  filmOpen: false,
  filmPlaying: false,
  filmAct: 0,
  filmActElapsed: 0,
  filmLastTick: 0,
  filmRafId: 0,
  filmLastBeat: -1,
  lockedPart: null,
  explodePct: 0,
  waveFreq: 100,
  warpPct: 100,
  material: 'titanium',
  quoteIndex: -1,
  quoteTimer: null
};

let world = null;

// DOM refs
const canvas = document.getElementById('world');
const navLinks = document.querySelectorAll('.nav-links a');
const menuToggleBtn = document.getElementById('menu-toggle-btn');
const mobileNav = document.getElementById('mobile-nav');
const mobileNavClose = document.getElementById('mobile-nav-close');
const filmNavBtn = document.getElementById('film-nav-btn');
const heroFilmBtn = document.getElementById('hero-film-btn');
const storyWatchBtn = document.getElementById('story-watch-btn');
const storyPillsEl = document.getElementById('story-pills');

const profileCard = document.getElementById('profile-card');
const namePhilosophyEl = document.getElementById('name-philosophy');
const logoPhilosophyEl = document.getElementById('logo-philosophy');
const projectsGrid = document.getElementById('projects-grid');
const reposAllLink = document.getElementById('repos-all-link');
const certsList = document.getElementById('certs-list');
const contactLinksEl = document.getElementById('contact-links');
const literaryQuoteEl = document.getElementById('literary-quote');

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
const cinemaActMeta = document.getElementById('cinema-act-meta');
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

const stageReadout = document.getElementById('stage-readout');
const explodeSlider = document.getElementById('explode-slider');
const explodeValue = document.getElementById('explode-value');
const waveSlider = document.getElementById('wave-slider');
const waveValue = document.getElementById('wave-value');
const warpSlider = document.getElementById('warp-slider');
const warpValue = document.getElementById('warp-value');
const materialSwitcher = document.getElementById('material-switcher');
const pulseBtn = document.getElementById('pulse-btn');
const resetBtn = document.getElementById('reset-btn');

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

function updateStageReadout() {
  if (!stageReadout) return;
  const label = state.material === 'wireframe' ? 'WIRE' : state.material.toUpperCase();
  stageReadout.textContent = `${label} · ${state.explodePct}%`;
}

function setExplodeUI(pct) {
  state.explodePct = Math.max(0, Math.min(100, Math.round(pct)));
  if (explodeSlider) explodeSlider.value = String(state.explodePct);
  if (explodeValue) explodeValue.textContent = `${state.explodePct}%`;
  updateStageReadout();
  if (world) world.setExplode(state.explodePct / 100);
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

function syncBodyLock() {
  const locked =
    state.filmOpen ||
    certModal.classList.contains('is-open') ||
    mobileNav.classList.contains('is-open');
  document.body.classList.toggle('is-locked', locked);
}

function renderAbout() {
  const id = state.content.identity;
  const quickSkills = ['C++20', 'Kotlin', 'Python', 'Linux Kernel', 'ESP32 / RF', 'Sumobot RC'];

  profileCard.innerHTML = `
    <div class="profile-head">
      <img class="profile-avatar" src="${escapeHtml(id.avatar)}" alt="DX4GREY logo" />
      <div>
        <h3>${escapeHtml(id.fullName)}</h3>
        <p>${escapeHtml(id.handle)} · ${escapeHtml(id.location)}</p>
      </div>
    </div>
    ${id.bio.slice(0, 2).map((p) => `<p class="profile-bio">${escapeHtml(p)}</p>`).join('')}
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
        if (!state.lockedPart) world.setExplode(0);
      }
    });
    btn.addEventListener('click', () => {
      if (state.lockedPart === part) {
        state.lockedPart = null;
        btn.classList.remove('is-active');
        if (world) {
          world.highlightPart(null);
          world.setExplode(0);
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

function setupLiteraryQuotes(rawQuotes) {
  if (!literaryQuoteEl) return;
  const quotes = (Array.isArray(rawQuotes) ? rawQuotes : []).filter(Boolean);
  if (!quotes.length) return;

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

function renderStoryPills() {
  storyPillsEl.innerHTML = state.storyScenes.map((sc, i) => `
    <button class="story-pill" type="button" data-act-idx="${i}">
      ${escapeHtml(sc.num)} ${escapeHtml(sc.short)}
    </button>
  `).join('');

  storyPillsEl.querySelectorAll('[data-act-idx]').forEach((btn) => {
    btn.addEventListener('click', () => openCinemaFilm(Number(btn.dataset.actIdx), true));
  });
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
    btn.addEventListener('click', () => setCinemaAct(Number(btn.dataset.filmAct), true));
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

function updateFilmSubtitle(progress) {
  const sc = state.storyScenes[state.filmAct];
  if (!sc) return;
  const beats = sc.beats && sc.beats.length ? sc.beats : [sc.quote, sc.narrative];
  const beatIdx = progress < 0.5 ? 0 : 1;
  if (beatIdx !== state.filmLastBeat) {
    state.filmLastBeat = beatIdx;
    cinemaSubtitle.style.opacity = '0';
    window.setTimeout(() => {
      cinemaSubtitle.textContent = beats[beatIdx] || beats[0];
      cinemaSubtitle.style.opacity = '1';
    }, 120);
  }
}

function setCinemaAct(index, resetElapsed = true) {
  const scenes = state.storyScenes;
  if (!scenes.length) return;
  const clamped = ((index % scenes.length) + scenes.length) % scenes.length;
  state.filmAct = clamped;
  if (resetElapsed) state.filmActElapsed = 0;
  state.filmLastBeat = -1;

  const sc = scenes[clamped];
  cinemaActMeta.textContent = `ACT ${sc.num} / 0${scenes.length} · ${sc.era}`;
  cinemaEraKicker.textContent = `${sc.era} · ${sc.badge}`;
  cinemaHeadline.textContent = sc.headline;
  cinemaHeadlineStroke.textContent = sc.headlineStroke;

  cinemaTitleOverlay.classList.remove('is-animating');
  void cinemaTitleOverlay.offsetWidth;
  cinemaTitleOverlay.classList.add('is-animating');

  if (sc.preset?.pulse && world) world.pulseRipple();
  updateFilmSubtitle(0);
  updateFilmTimelineBars(clamped, 0);
  if (world) world.setFilmPlayback(clamped, 0);
}

function filmTick(now) {
  if (!state.filmOpen) return;
  const dt = Math.min(80, Math.max(0, now - state.filmLastTick));
  state.filmLastTick = now;

  if (state.filmPlaying) {
    state.filmActElapsed += dt;
    if (state.filmActElapsed >= FILM_ACT_MS) {
      if (state.filmAct + 1 < state.storyScenes.length) {
        setCinemaAct(state.filmAct + 1, true);
      } else {
        state.filmActElapsed = FILM_ACT_MS;
        state.filmPlaying = false;
        cinemaPlayBtn.textContent = 'Replay';
      }
    }
  }

  const progress = Math.min(1, state.filmActElapsed / FILM_ACT_MS);
  updateFilmSubtitle(progress);
  updateFilmTimelineBars(state.filmAct, progress);
  if (world) world.setFilmPlayback(state.filmAct, progress);

  state.filmRafId = requestAnimationFrame(filmTick);
}

function openCinemaFilm(startAct = 0, autoplay = true) {
  if (!state.storyScenes.length) return;
  closeCertModal();
  setMobileNav(false);

  state.filmOpen = true;
  state.filmPlaying = autoplay;
  state.filmLastTick = performance.now();
  document.body.classList.add('is-cinema');
  cinemaOverlay.hidden = false;
  cinemaPlayBtn.textContent = autoplay ? 'Pause' : 'Play';
  syncBodyLock();

  if (world) world.setFilmMode(true);
  setCinemaAct(startAct, true);

  if (state.filmRafId) cancelAnimationFrame(state.filmRafId);
  state.filmRafId = requestAnimationFrame(filmTick);
}

function closeCinemaFilm() {
  state.filmOpen = false;
  state.filmPlaying = false;
  if (state.filmRafId) {
    cancelAnimationFrame(state.filmRafId);
    state.filmRafId = 0;
  }
  document.body.classList.remove('is-cinema');
  cinemaOverlay.hidden = true;
  syncBodyLock();
  if (world) world.setFilmMode(false);
}

function toggleCinemaPlay() {
  if (!state.filmOpen) return;
  if (!state.filmPlaying && state.filmAct === state.storyScenes.length - 1 && state.filmActElapsed >= FILM_ACT_MS) {
    setCinemaAct(0, true);
    state.filmPlaying = true;
  } else {
    state.filmPlaying = !state.filmPlaying;
  }
  state.filmLastTick = performance.now();
  cinemaPlayBtn.textContent = state.filmPlaying ? 'Pause' : 'Play';
}

function renderProjects() {
  const list = state.projects.slice(0, FEATURED_COUNT);
  projectsGrid.innerHTML = list.map((p) => `
    <a class="glass-card project-card reveal is-visible" href="${escapeHtml(p.url)}" target="_blank" rel="noreferrer">
      <div>
        <div class="project-top">
          <h3 class="project-name">${escapeHtml(p.name)}</h3>
          <span class="tag">${escapeHtml(p.language || 'Code')}</span>
        </div>
        <p class="project-desc">${escapeHtml(p.description)}</p>
      </div>
      <div class="project-foot">
        <span>★ ${escapeHtml(p.stars)} · ${escapeHtml(formatDate(p.updatedAt))}</span>
        <span>Open repo ↗</span>
      </div>
    </a>
  `).join('');

  reposAllLink.href = state.content.links.repositories;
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
        <div class="cert-meta-row mono">
          <span>ISSUED <b>${escapeHtml(formatDate(c.date))}</b></span>
          <span>ID <b>${escapeHtml(c.credentialId || 'N/A')}</b></span>
        </div>
        <div class="cert-actions">
          <button class="btn-primary small" type="button" data-cert-idx="${idx}">Inspect</button>
          <a class="btn-glass small" href="${escapeHtml(c.pdf || c.image)}" target="_blank" rel="noreferrer">Open PDF ↗</a>
        </div>
      </div>
    </article>
  `).join('');

  certsList.querySelectorAll('[data-cert-idx]').forEach((btn) => {
    btn.addEventListener('click', () => openCertModal(Number(btn.dataset.certIdx)));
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

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add('is-visible');
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
}

async function enrichRepos() {
  try {
    const res = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=updated`, {
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!res.ok) return;
    const repos = await res.json();
    const map = new Map(repos.map((r) => [r.name.toLowerCase(), r]));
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
    renderProjects();
  } catch {
    // Keep curated fallback silently
  }
}

function bindEvents() {
  filmNavBtn.addEventListener('click', () => openCinemaFilm(0, true));
  heroFilmBtn.addEventListener('click', () => openCinemaFilm(0, true));
  storyWatchBtn.addEventListener('click', () => openCinemaFilm(0, true));

  cinemaExitBtn.addEventListener('click', closeCinemaFilm);
  cinemaReplayBtn.addEventListener('click', () => {
    state.filmPlaying = true;
    state.filmLastTick = performance.now();
    cinemaPlayBtn.textContent = 'Pause';
    setCinemaAct(0, true);
  });
  cinemaPlayBtn.addEventListener('click', toggleCinemaPlay);
  cinemaPrevBtn.addEventListener('click', () => setCinemaAct(state.filmAct - 1, true));
  cinemaNextBtn.addEventListener('click', () => setCinemaAct(state.filmAct + 1, true));

  if (explodeSlider) {
    explodeSlider.addEventListener('input', () => {
      state.lockedPart = null;
      logoPhilosophyEl.querySelectorAll('.logo-item').forEach((b) => b.classList.remove('is-active'));
      setExplodeUI(Number(explodeSlider.value));
    });
  }
  if (waveSlider) waveSlider.addEventListener('input', () => setWaveUI(Number(waveSlider.value)));
  if (warpSlider) warpSlider.addEventListener('input', () => setWarpUI(Number(warpSlider.value)));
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
      setMaterialUI('titanium');
      if (world) {
        world.highlightPart(null);
        world.resetRotation();
      }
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
        setCinemaAct(state.filmAct + 1, true);
      } else if (e.key === 'ArrowLeft') {
        setCinemaAct(state.filmAct - 1, true);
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
    state.projects = [...state.content.projects];
    state.storyScenes = [...(state.content.storyScenes || [])];
  } catch {
    return;
  }

  renderAbout();
  renderStoryPills();
  renderCinemaTimeline();
  renderProjects();
  renderCertificates();
  renderLinks();
  bindEvents();

  try {
    world = createSpatialWorld(canvas);
  } catch {
    // Graceful fallback keeps dark editorial layout intact
  }

  setupScroll();
  enrichRepos();
}

init();
