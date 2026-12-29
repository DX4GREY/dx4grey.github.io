import { createSpatialWorld } from './world.js';

const GITHUB_USER = 'DX4GREY';

const state = {
  content: null,
  certificates: [],
  projects: [],
  filter: 'all',
  explodePct: 0,
  waveFreq: 100,
  material: 'titanium',
  activeSection: 'hero',
  lockedPart: null,
  cliHistory: []
};

let world = null;

// DOM refs
const canvas = document.getElementById('world');
const scrollProgressEl = document.getElementById('scroll-progress');
const navLinks = document.querySelectorAll('.nav-links a');
const menuToggleBtn = document.getElementById('menu-toggle-btn');
const mobileNav = document.getElementById('mobile-nav');
const mobileNavClose = document.getElementById('mobile-nav-close');
const heroExplodeBtn = document.getElementById('hero-explode-btn');
const heroExplodeLabel = document.getElementById('hero-explode-label');

const profileCard = document.getElementById('profile-card');
const pillarsGrid = document.getElementById('pillars-grid');
const namePhilosophyEl = document.getElementById('name-philosophy');
const logoPhilosophyEl = document.getElementById('logo-philosophy');
const projectsGrid = document.getElementById('projects-grid');
const workFilters = document.getElementById('work-filters');
const reposAllLink = document.getElementById('repos-all-link');
const certsList = document.getElementById('certs-list');
const contactLinksEl = document.getElementById('contact-links');
const literaryQuoteEl = document.getElementById('literary-quote');

const explodeSlider = document.getElementById('explode-slider');
const explodeValue = document.getElementById('explode-value');
const waveSlider = document.getElementById('wave-slider');
const waveValue = document.getElementById('wave-value');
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

function setExplodeUI(pct) {
  state.explodePct = Math.max(0, Math.min(100, Math.round(pct)));
  explodeSlider.value = String(state.explodePct);
  explodeValue.textContent = `${state.explodePct}%`;
  heroExplodeLabel.textContent = state.explodePct > 20 ? 'Assemble 3D Mark' : 'Explode 3D Mark';
  if (world) world.setExplode(state.explodePct / 100);
}

function setWaveUI(val) {
  state.waveFreq = Math.max(40, Math.min(240, Math.round(val)));
  waveSlider.value = String(state.waveFreq);
  const ghz = (2.4 + (state.waveFreq - 100) * 0.0006).toFixed(3);
  waveValue.textContent = `${ghz} GHz`;
  if (world) world.setWaveFrequency(state.waveFreq / 100);
}

function setMaterialUI(mode) {
  const valid = ['titanium', 'obsidian', 'wireframe'].includes(mode) ? mode : 'titanium';
  state.material = valid;
  materialSwitcher.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.material === valid);
  });
  if (world) world.setMaterialMode(valid);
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

      if (finePointer && card.classList.contains('project-card')) {
        const px = (x / rect.width - 0.5) * 2;
        const py = (y / rect.height - 0.5) * 2;
        card.style.transform = `perspective(900px) rotateX(${-py * 3.5}deg) rotateY(${px * 3.5}deg) translateY(-2px)`;
      }
    });

    card.addEventListener('pointerleave', () => {
      if (card.classList.contains('project-card')) {
        card.style.transform = '';
      }
    });
  });
}

function renderIdentity() {
  const id = state.content.identity;
  profileCard.innerHTML = `
    <div class="profile-head">
      <img class="profile-avatar" src="${escapeHtml(id.avatar)}" alt="DX4GREY logo" />
      <div>
        <h3>${escapeHtml(id.fullName)}</h3>
        <p>${escapeHtml(id.handle)} · ${escapeHtml(id.location)}</p>
      </div>
    </div>
    ${id.bio.map((p) => `<p class="profile-bio">${escapeHtml(p)}</p>`).join('')}
    <div class="meta-tags">
      <span class="tag">${escapeHtml(id.university)}</span>
      <span class="tag">${escapeHtml(id.role)}</span>
    </div>
  `;

  pillarsGrid.innerHTML = id.pillars.map((p) => `
    <article class="glass-card pillar-card">
      <h4>${escapeHtml(p.title)}</h4>
      <p>${escapeHtml(p.stack)}</p>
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
        if (state.explodePct < 35 && part !== 'monochrome') {
          world.setExplode(0.42);
        }
      }
    });
    btn.addEventListener('pointerleave', () => {
      if (world) {
        world.highlightPart(state.lockedPart);
        if (!state.lockedPart) {
          world.setExplode(state.explodePct / 100);
        }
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

  literaryQuoteEl.textContent = id.literaryQuote;
  bindCardEffects(pillarsGrid);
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
        <span>View repo ↗</span>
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
  `;
}

function syncBodyLock() {
  const locked =
    certModal.classList.contains('is-open') ||
    cliModal.classList.contains('is-open') ||
    mobileNav.classList.contains('is-open');
  document.body.classList.toggle('is-locked', locked);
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
      appendCliLine('Commands: whoami, philosophy, logo, projects, certs, explode [0-100], material <titanium|obsidian|wireframe>, pulse, quote, clear');
      break;
    case 'whoami':
      appendCliLine(`${id.fullName} (${id.handle})`);
      appendCliLine(`${id.role} | ${id.university} | ${id.location}`);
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
      appendCliLine(`3D geometry explode set to ${state.explodePct}%.`);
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
      appendCliLine('Ripple pulse dispatched across signal wave lattice.');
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
    appendCliLine('DX4GREY shell ready. Type "help" to inspect profile or control the 3D scene.', 'dim');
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
    scrollProgressEl.style.height = `${(progress * 100).toFixed(2)}%`;

    let current = state.activeSection;
    const midY = window.innerHeight * 0.45;
    sections.forEach((sec) => {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= midY && rect.bottom >= midY) {
        current = sec.dataset.section;
      }
    });
    state.activeSection = current;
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

  // Reveal observer
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
      }
    });
  }, { threshold: 0.14 });

  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
}

async function enrichFromGitHub() {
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
  heroExplodeBtn.addEventListener('click', () => {
    setExplodeUI(state.explodePct > 20 ? 0 : 85);
    if (world) world.pulseRipple();
  });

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

  waveSlider.addEventListener('input', () => {
    setWaveUI(Number(waveSlider.value));
  });

  materialSwitcher.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setMaterialUI(btn.dataset.material);
    });
  });

  pulseBtn.addEventListener('click', () => {
    if (world) world.pulseRipple();
  });

  resetBtn.addEventListener('click', () => {
    state.lockedPart = null;
    logoPhilosophyEl.querySelectorAll('.logo-item').forEach((b) => b.classList.remove('is-active'));
    setExplodeUI(0);
    setWaveUI(100);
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
      closeCertModal();
      closeCliModal();
      setMobileNav(false);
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
  } catch {
    return;
  }

  renderIdentity();
  renderProjects();
  renderCertificates();
  renderLinks();
  bindEvents();

  try {
    world = createSpatialWorld(canvas);
  } catch {
    // Graceful fallback: CSS gradient background stays intact
  }

  setupScrollChoreography();
  enrichFromGitHub();
}

init();
