import { createSpatialWorld } from './world.js';

const GITHUB_USER = 'DX4GREY';

const SECTOR_MAP = {
  hero: 'SEC 01',
  identity: 'SEC 02',
  story: 'SEC 03',
  work: 'SEC 04',
  studio: 'SEC 05',
  certs: 'SEC 06',
  signal: 'SEC 07'
};

const FILM_ACT_MS = 7500;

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
  filter: 'all',
  explodePct: 0,
  waveFreq: 100,
  warpPct: 100,
  material: 'titanium',
  activeSection: 'hero',
  lockedPart: null,
  cliHistory: []
};

let world = null;

// DOM refs
const canvas = document.getElementById('world');
const scrollProgressEl = document.getElementById('scroll-progress');
const railSectorEl = document.getElementById('rail-sector');
const heroWatermark = document.getElementById('hero-watermark');
const navLinks = document.querySelectorAll('.nav-links a');
const menuToggleBtn = document.getElementById('menu-toggle-btn');
const mobileNav = document.getElementById('mobile-nav');
const mobileNavClose = document.getElementById('mobile-nav-close');
const heroExplodeBtn = document.getElementById('hero-explode-btn');
const heroExplodeLabel = document.getElementById('hero-explode-label');
const heroPulseBtn = document.getElementById('hero-pulse-btn');
const heroAutoBtn = document.getElementById('hero-auto-btn');
const autoExploreNavBtn = document.getElementById('auto-explore-nav-btn');
const storyWatchBtn = document.getElementById('story-watch-btn');
const storyActsGrid = document.getElementById('story-acts-grid');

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

const statRepos = document.getElementById('stat-repos');
const statStars = document.getElementById('stat-stars');
const statFollowers = document.getElementById('stat-followers');
const statSince = document.getElementById('stat-since');

const marqueePrimary = document.getElementById('marquee-primary');
const marqueeSecondary = document.getElementById('marquee-secondary');
const profileCard = document.getElementById('profile-card');
const stackMatrixEl = document.getElementById('stack-matrix');
const pillarsGrid = document.getElementById('pillars-grid');
const namePhilosophyEl = document.getElementById('name-philosophy');
const logoPhilosophyEl = document.getElementById('logo-philosophy');
const timelineListEl = document.getElementById('timeline-list');
const projectsGrid = document.getElementById('projects-grid');
const workFilters = document.getElementById('work-filters');
const reposAllLink = document.getElementById('repos-all-link');
const certsList = document.getElementById('certs-list');
const contactLinksEl = document.getElementById('contact-links');
const literaryQuoteEl = document.getElementById('literary-quote');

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

const cliOpenBtn = document.getElementById('cli-open-btn');
const cliModal = document.getElementById('cli-modal');
const cliBackdrop = document.getElementById('cli-backdrop');
const cliClose = document.getElementById('cli-close');
const cliOutput = document.getElementById('cli-output');
const cliForm = document.getElementById('cli-form');
const cliInput = document.getElementById('cli-input');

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
  explodeSlider.value = String(state.explodePct);
  explodeValue.textContent = `${state.explodePct}%`;
  heroExplodeLabel.textContent = state.explodePct > 20 ? 'Assemble 3D Core' : 'Explode 3D Core';
  updateStageReadout();
  if (world) world.setExplode(state.explodePct / 100);
}

function setWaveUI(val) {
  state.waveFreq = Math.max(40, Math.min(240, Math.round(val)));
  waveSlider.value = String(state.waveFreq);
  const ghz = (2.4 + (state.waveFreq - 100) * 0.0006).toFixed(3);
  waveValue.textContent = `${ghz} GHz`;
  if (world) world.setWaveFrequency(state.waveFreq / 100);
}

function setWarpUI(val) {
  state.warpPct = Math.max(30, Math.min(320, Math.round(val)));
  warpSlider.value = String(state.warpPct);
  warpValue.textContent = `${(state.warpPct / 100).toFixed(1)}x`;
  if (world) world.setWarpBoost(state.warpPct / 100);
}

function setMaterialUI(mode) {
  const valid = ['titanium', 'obsidian', 'wireframe'].includes(mode) ? mode : 'titanium';
  state.material = valid;
  materialSwitcher.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.material === valid);
  });
  updateStageReadout();
  if (world) world.setMaterialMode(valid);
}

function syncBodyLock() {
  const locked =
    state.filmOpen ||
    certModal.classList.contains('is-open') ||
    cliModal.classList.contains('is-open') ||
    mobileNav.classList.contains('is-open');
  document.body.classList.toggle('is-locked', locked);
}

function bindCardEffects(root = document) {
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.querySelectorAll('.glass-card').forEach((card) => {
    if (card.dataset.fxBound) return;
    card.dataset.fxBound = '1';

    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mx', `${x}px`);
      card.style.setProperty('--my', `${y}px`);

      if (finePointer && (card.classList.contains('project-card') || card.classList.contains('act-card'))) {
        const px = (x / rect.width - 0.5) * 2;
        const py = (y / rect.height - 0.5) * 2;
        card.style.transform = `perspective(900px) rotateX(${-py * 3.2}deg) rotateY(${px * 3.2}deg) translateY(-2px)`;
      }
    });

    card.addEventListener('pointerleave', () => {
      if (card.classList.contains('project-card') || card.classList.contains('act-card')) {
        card.style.transform = '';
      }
    });
  });
}

function renderMarquees() {
  const m = state.content.marquees;
  if (!m) return;
  const buildTrack = (words) => {
    const html = words.map((w) => `<span class="marquee-item">${escapeHtml(w)}<span class="marquee-star">✦</span></span>`).join('');
    return html + html;
  };
  marqueePrimary.innerHTML = buildTrack(m.primary || []);
  marqueeSecondary.innerHTML = buildTrack(m.secondary || []);
}

function renderIdentity() {
  const id = state.content.identity;
  const tel = id.telemetry || {};
  if (statRepos) statRepos.textContent = String(tel.repos ?? 67);
  if (statStars) statStars.textContent = String(tel.stars ?? 80);
  if (statFollowers) statFollowers.textContent = String(tel.followers ?? 26);
  if (statSince) statSince.textContent = String(tel.since ?? '2023');

  profileCard.innerHTML = `
    <div class="profile-head">
      <img class="profile-avatar" src="${escapeHtml(id.avatar)}" alt="DX4GREY logo" />
      <div>
        <h3>${escapeHtml(id.fullName)}</h3>
        <p>${escapeHtml(id.handle)} · ${escapeHtml(id.status || id.location)}</p>
      </div>
    </div>
    <p class="profile-coords mono">${escapeHtml(id.coordinates || id.location)}</p>
    ${id.bio.map((p) => `<p class="profile-bio">${escapeHtml(p)}</p>`).join('')}
    <div class="meta-tags">
      <span class="tag">${escapeHtml(id.university)}</span>
      <span class="tag">${escapeHtml(id.role)}</span>
    </div>
  `;

  stackMatrixEl.innerHTML = (state.content.stackMatrix || []).map((grp) => `
    <div class="stack-group">
      <h4>${escapeHtml(grp.group)}</h4>
      <div class="stack-chips">
        ${grp.items.map((item) => `<span class="stack-chip">${escapeHtml(item)}</span>`).join('')}
      </div>
    </div>
  `).join('');

  pillarsGrid.innerHTML = id.pillars.map((p) => `
    <article class="glass-card pillar-card">
      <span class="pillar-code">${escapeHtml(p.code || '')}</span>
      <h4>${escapeHtml(p.title)}</h4>
      <p>${escapeHtml(p.detail || p.stack || '')}</p>
    </article>
  `).join('');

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
        if (state.explodePct < 35 && part !== 'monochrome') world.setExplode(0.45);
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
          world.setExplode(part === 'monochrome' ? 0.28 : 0.68);
          world.pulseRipple();
        }
      }
    });
  });

  literaryQuoteEl.textContent = id.literaryQuote;
  bindCardEffects(pillarsGrid);
}

// ================= REAL-TIME 3D FILM SHOWCASE & CINEMA PLAYER =================
function renderStoryActsGrid() {
  if (!storyActsGrid) return;
  storyActsGrid.innerHTML = state.storyScenes.map((sc, i) => `
    <button class="glass-card act-card" type="button" data-act-idx="${i}">
      <div class="act-card-top">
        <span class="act-num">${escapeHtml(sc.num)}</span>
        <span class="act-play-tag">▶ PLAY ACT</span>
      </div>
      <div>
        <p class="act-era">${escapeHtml(sc.era)} · ${escapeHtml(sc.badge)}</p>
        <h3>${escapeHtml(sc.headline)} ${escapeHtml(sc.headlineStroke)}</h3>
        <p>${escapeHtml(sc.narrative)}</p>
      </div>
    </button>
  `).join('');

  storyActsGrid.querySelectorAll('[data-act-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openCinemaFilm(Number(btn.dataset.actIdx), true);
    });
  });
  bindCardEffects(storyActsGrid);
}

function renderCinemaTimeline() {
  if (!cinemaTimeline) return;
  cinemaTimeline.innerHTML = state.storyScenes.map((sc, i) => `
    <button class="film-seg" type="button" data-film-act="${i}" role="tab">
      <span class="film-seg-full">${escapeHtml(sc.num)} ${escapeHtml(sc.short)}</span>
      <span class="film-seg-short">${escapeHtml(sc.num)}</span>
      <span class="film-seg-track"><span class="film-seg-fill" id="film-fill-${i}"></span></span>
    </button>
  `).join('');

  cinemaTimeline.querySelectorAll('[data-film-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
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
  if (cinemaTimeline) {
    cinemaTimeline.querySelectorAll('.film-seg').forEach((btn, i) => {
      btn.classList.toggle('is-active', i === actIndex);
      btn.setAttribute('aria-selected', String(i === actIndex));
    });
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
  cinemaActMeta.textContent = `ACT ${sc.num} / 0${scenes.length} · ${sc.era} · ${sc.badge}`;
  cinemaEraKicker.textContent = `${sc.era} · ${sc.badge}`;
  cinemaHeadline.textContent = sc.headline;
  cinemaHeadlineStroke.textContent = sc.headlineStroke;

  cinemaTitleOverlay.classList.remove('is-animating');
  void cinemaTitleOverlay.offsetWidth;
  cinemaTitleOverlay.classList.add('is-animating');

  if (sc.preset?.pulse && world) world.pulseRipple();
  if (clamped === 5 && world) {
    setMaterialUI('titanium');
    setExplodeUI(12);
    setWarpUI(115);
  }
  updateFilmSubtitle(0);
  updateFilmTimelineBars(clamped, 0);
  if (world) world.setFilmPlayback(clamped, 0);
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
  closeCliModal();
  closeCertModal();
  setMobileNav(false);

  state.filmOpen = true;
  state.filmPlaying = autoplay;
  state.filmLastTick = performance.now();
  document.body.classList.add('is-cinema');
  cinemaOverlay.hidden = false;
  if (autoExploreNavBtn) autoExploreNavBtn.classList.add('is-active');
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
  if (autoExploreNavBtn) autoExploreNavBtn.classList.remove('is-active');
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

function renderTimeline() {
  timelineListEl.innerHTML = (state.content.timeline || []).map((entry) => `
    <article class="glass-card timeline-card reveal">
      <div class="timeline-year">${escapeHtml(entry.year)}</div>
      <p class="timeline-tag">${escapeHtml(entry.tag)}</p>
      <h3>${escapeHtml(entry.title)}</h3>
      <p>${escapeHtml(entry.detail)}</p>
    </article>
  `).join('');
  bindCardEffects(timelineListEl);
}

function renderProjects() {
  const list = state.filter === 'all'
    ? state.projects
    : state.projects.filter((p) => p.category === state.filter);

  projectsGrid.innerHTML = list.map((p, idx) => `
    <a class="glass-card project-card reveal is-visible" href="${escapeHtml(p.url)}" target="_blank" rel="noreferrer">
      <div>
        <div class="project-card-top">
          <span class="project-index">${String(idx + 1).padStart(2, '0')} · ${escapeHtml(p.category.toUpperCase())}</span>
          <span class="tag">${escapeHtml(p.language || 'Code')}</span>
        </div>
        <h3 class="project-name">${escapeHtml(p.name)}</h3>
        <p class="project-desc">${escapeHtml(p.description)}</p>
      </div>
      <div class="project-foot">
        <span>★ ${escapeHtml(p.stars)} · Updated ${escapeHtml(formatDate(p.updatedAt))}</span>
        <span>Open repo ↗</span>
      </div>
    </a>
  `).join('');

  reposAllLink.href = state.content.links.repositories;
  bindCardEffects(projectsGrid);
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
          <button class="btn-primary small" type="button" data-cert-idx="${idx}">Inspect Certificate</button>
          <a class="btn-glass small" href="${escapeHtml(c.pdf || c.image)}" target="_blank" rel="noreferrer">Open PDF ↗</a>
        </div>
      </div>
    </article>
  `).join('');

  certsList.querySelectorAll('[data-cert-idx]').forEach((btn) => {
    btn.addEventListener('click', () => openCertModal(Number(btn.dataset.certIdx)));
  });
  bindCardEffects(certsList);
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
    <button id="footer-cli-btn" class="btn-glass" type="button">
      <span class="mono">&gt;_ Terminal</span>
    </button>
  `;
  const footerCliBtn = document.getElementById('footer-cli-btn');
  if (footerCliBtn) footerCliBtn.addEventListener('click', openCliModal);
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

function appendCliLine(text, cls = '') {
  state.cliHistory.push({ text, cls });
  const el = document.createElement('div');
  el.className = `cli-line ${cls}`.trim();
  el.textContent = text;
  cliOutput.appendChild(el);
  cliOutput.scrollTop = cliOutput.scrollHeight;
}

function handleCliCommand(raw) {
  const input = raw.trim();
  if (!input) return;
  appendCliLine(`dx4grey@grey-space:~$ ${input}`, 'cmd');

  const [cmdRaw, argRaw] = input.split(/\s+/);
  const cmd = cmdRaw.toLowerCase();
  const arg = argRaw?.toLowerCase();
  const id = state.content.identity;

  switch (cmd) {
    case 'help':
      appendCliLine('Commands: film, story [1-6], whoami, stack, journey, philosophy, logo, projects, certs, explode [0-100], warp [0.3-3.2], material <titanium|obsidian|wireframe>, pulse, quote, clear');
      break;
    case 'film':
    case 'auto':
      appendCliLine('Launching real-time 3D Origin Film...');
      openCinemaFilm(0, true);
      break;
    case 'story': {
      const n = arg !== undefined ? parseInt(arg, 10) : 1;
      const idx = Number.isNaN(n) ? 0 : Math.max(0, Math.min(state.storyScenes.length - 1, n - 1));
      openCinemaFilm(idx, true);
      break;
    }
    case 'whoami':
      appendCliLine(`${id.fullName} (${id.handle})`);
      appendCliLine(`${id.role} | ${id.university} | ${id.location}`);
      break;
    case 'stack':
      (state.content.stackMatrix || []).forEach((g) => appendCliLine(`${g.group}: ${g.items.join(', ')}`));
      break;
    case 'journey':
      (state.content.timeline || []).forEach((t) => appendCliLine(`[${t.year}] ${t.title}: ${t.detail}`));
      break;
    case 'philosophy':
      id.namePhilosophy.forEach((n) => appendCliLine(`${n.token}: ${n.detail}`));
      break;
    case 'logo':
      id.logoPhilosophy.forEach((l) => appendCliLine(`- ${l.element}: ${l.meaning}`));
      break;
    case 'projects':
      state.projects.forEach((p) => appendCliLine(`- ${p.name} [${p.language}] (stars: ${p.stars})`));
      break;
    case 'certs':
      state.certificates.forEach((c) => appendCliLine(`- ${c.title} | ${c.issuer} (${formatDate(c.date)})`));
      break;
    case 'explode': {
      const pct = arg !== undefined ? parseInt(arg, 10) : (state.explodePct > 20 ? 0 : 80);
      setExplodeUI(Number.isNaN(pct) ? 80 : pct);
      appendCliLine(`3D core explode set to ${state.explodePct}%.`);
      break;
    }
    case 'warp': {
      const mult = arg !== undefined ? parseFloat(arg) : 2.2;
      const pct = Number.isNaN(mult) ? 220 : Math.round(mult * 100);
      setWarpUI(pct);
      appendCliLine(`Deep-space warp drift set to ${(state.warpPct / 100).toFixed(1)}x.`);
      break;
    }
    case 'material': {
      const mode = arg === 'wire' ? 'wireframe' : arg;
      if (['titanium', 'obsidian', 'wireframe'].includes(mode)) {
        setMaterialUI(mode);
        appendCliLine(`Material finish switched to ${mode}.`);
      } else {
        appendCliLine('Usage: material <titanium|obsidian|wireframe>', 'dim');
      }
      break;
    }
    case 'pulse':
      if (world) world.pulseRipple();
      appendCliLine('3D shockwave pulse launched through orbital space.');
      break;
    case 'quote':
      appendCliLine(`"${id.literaryQuote}"`);
      break;
    case 'clear':
      state.cliHistory = [];
      cliOutput.innerHTML = '';
      break;
    default:
      appendCliLine(`Unknown command: ${cmd}. Type "help" for available commands.`, 'dim');
  }
}

function openCliModal() {
  if (state.cliHistory.length === 0) {
    appendCliLine('DX4GREY orbital shell ready. Type "help" or "film" to launch the 3D Origin Film.', 'dim');
  }
  cliModal.classList.add('is-open');
  cliModal.setAttribute('aria-hidden', 'false');
  syncBodyLock();
  window.setTimeout(() => cliInput.focus(), 120);
}

function closeCliModal() {
  cliModal.classList.remove('is-open');
  cliModal.setAttribute('aria-hidden', 'true');
  syncBodyLock();
}

function setMobileNav(open) {
  mobileNav.classList.toggle('is-open', open);
  mobileNav.setAttribute('aria-hidden', String(!open));
  menuToggleBtn.setAttribute('aria-expanded', String(open));
  syncBodyLock();
}

function setupScrollChoreography() {
  const sections = document.querySelectorAll('[data-section]');
  const update = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    const pct = Math.round(progress * 100);
    scrollProgressEl.style.height = `${pct}%`;

    let current = state.activeSection;
    const midY = window.innerHeight * 0.45;
    sections.forEach((sec) => {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= midY && rect.bottom >= midY) {
        current = sec.dataset.section;
      }
    });
    state.activeSection = current;
    if (railSectorEl) {
      railSectorEl.textContent = `${SECTOR_MAP[current] || 'SEC 01'} · ${String(pct).padStart(2, '0')}%`;
    }
    if (heroWatermark) {
      const shift = Math.min(180, window.scrollY * 0.16);
      heroWatermark.style.transform = `translate(calc(-50% - ${shift}px), -50%)`;
    }

    navLinks.forEach((a) => {
      a.classList.toggle('is-active', a.dataset.nav === current);
    });
    if (world) world.setScrollProgress(progress, current);
  };

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    }
  }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add('is-visible');
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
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
      if (statRepos && typeof user.public_repos === 'number') statRepos.textContent = String(user.public_repos);
      if (statFollowers && typeof user.followers === 'number') statFollowers.textContent = String(user.followers);
      if (statSince && user.created_at) statSince.textContent = String(user.created_at).slice(0, 4);
    }

    if (reposRes.ok) {
      const repos = await reposRes.json();
      const totalStars = repos.reduce((sum, r) => sum + (r.fork ? 0 : (r.stargazers_count || 0)), 0);
      if (statStars) statStars.textContent = String(totalStars);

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
    }
  } catch {
    // Keep curated fallback values silently
  }
}

function bindEvents() {
  heroExplodeBtn.addEventListener('click', () => {
    setExplodeUI(state.explodePct > 20 ? 0 : 85);
    if (world) world.pulseRipple();
  });

  heroPulseBtn.addEventListener('click', () => {
    if (world) world.pulseRipple();
  });

  if (heroAutoBtn) heroAutoBtn.addEventListener('click', () => openCinemaFilm(0, true));
  if (autoExploreNavBtn) autoExploreNavBtn.addEventListener('click', () => openCinemaFilm(0, true));
  if (storyWatchBtn) storyWatchBtn.addEventListener('click', () => openCinemaFilm(0, true));

  if (cinemaExitBtn) cinemaExitBtn.addEventListener('click', closeCinemaFilm);
  if (cinemaReplayBtn) cinemaReplayBtn.addEventListener('click', () => {
    state.filmPlaying = true;
    state.filmLastTick = performance.now();
    cinemaPlayBtn.textContent = 'Pause';
    setCinemaAct(0, true);
  });
  if (cinemaPlayBtn) cinemaPlayBtn.addEventListener('click', toggleCinemaPlay);
  if (cinemaPrevBtn) cinemaPrevBtn.addEventListener('click', () => setCinemaAct(state.filmAct - 1, true));
  if (cinemaNextBtn) cinemaNextBtn.addEventListener('click', () => setCinemaAct(state.filmAct + 1, true));

  workFilters.querySelectorAll('.pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filter = btn.dataset.filter;
      workFilters.querySelectorAll('.pill-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderProjects();
    });
  });

  explodeSlider.addEventListener('input', () => {
    state.lockedPart = null;
    logoPhilosophyEl.querySelectorAll('.logo-item').forEach((b) => b.classList.remove('is-active'));
    setExplodeUI(Number(explodeSlider.value));
  });

  waveSlider.addEventListener('input', () => setWaveUI(Number(waveSlider.value)));
  warpSlider.addEventListener('input', () => setWarpUI(Number(warpSlider.value)));

  materialSwitcher.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => setMaterialUI(btn.dataset.material));
  });

  pulseBtn.addEventListener('click', () => {
    if (world) world.pulseRipple();
  });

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

  certClose.addEventListener('click', closeCertModal);
  certBackdrop.addEventListener('click', closeCertModal);

  cliOpenBtn.addEventListener('click', openCliModal);
  cliClose.addEventListener('click', closeCliModal);
  cliBackdrop.addEventListener('click', closeCliModal);
  cliForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = cliInput.value;
    cliInput.value = '';
    handleCliCommand(val);
  });

  menuToggleBtn.addEventListener('click', () => setMobileNav(true));
  mobileNavClose.addEventListener('click', () => setMobileNav(false));
  mobileNav.addEventListener('click', (e) => {
    if (e.target === mobileNav || e.target.closest('a')) setMobileNav(false);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state.filmOpen) closeCinemaFilm();
      closeCertModal();
      closeCliModal();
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

  bindCardEffects(document);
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

  renderMarquees();
  renderIdentity();
  renderStoryActsGrid();
  renderCinemaTimeline();
  renderTimeline();
  renderProjects();
  renderCertificates();
  renderLinks();
  bindEvents();

  try {
    world = createSpatialWorld(canvas);
  } catch {
    // Graceful fallback keeps editorial CSS gradient & typography crisp
  }

  setupScrollChoreography();
  enrichFromGitHub();
}

init();
