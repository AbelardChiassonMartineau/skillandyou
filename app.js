/* ============================================================
   Skill & You — Progression des cours (localStorage)
   - Case « Terminé » par ressource (67 cours PDF)
   - Validation TP 3D par ressource lié à un scénario Three.js
   - Progression % et note /20 de chaque carte = avancement de
     son module ; la moyenne générale en découle dynamiquement.
   L'état initial est calibré pour reproduire la moyenne 13,88/20.
   ============================================================ */
window.SYStore = (function () {
  'use strict';

  const KEY = 'skillandyou.lms.v3';

  // Nombre de ressources pré-marquées « terminées » par module
  // (calibre la moyenne générale initiale à 13,88/20).
  const SEED_COUNTS = { 1: 22, 2: 9, 3: 6, 4: 10 };

  let state = load();

  function defaults() {
    const completed = {};
    window.SY_COURSES.modules.forEach(function (m) {
      const seed = SEED_COUNTS[m.id] || 0;
      window.SY_COURSES.byModule(m.id).slice(0, seed).forEach(function (r) {
        completed[r.file] = true;
      });
    });
    return { completed: completed, tp3d: {}, cardAteliers: {}, lastActivity: null };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const merged = Object.assign(defaults(), JSON.parse(raw));
        cleanOrphans(merged);
        return merged;
      }
    } catch (e) { /* stockage indisponible : état par défaut */ }
    return defaults();
  }

  function cleanOrphans(s) {
    Object.keys(s.completed).forEach(function (f) { if (!window.SY_COURSES.get(f)) delete s.completed[f]; });
    Object.keys(s.tp3d).forEach(function (f) { if (!window.SY_COURSES.get(f)) delete s.tp3d[f]; });
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function getState() { return state; }

  function isCompleted(file) { return !!state.completed[file]; }

  function toggleCompleted(file) {
    if (!window.SY_COURSES.get(file)) return;
    if (state.completed[file]) {
      delete state.completed[file];
      delete state.tp3d[file];
    } else {
      state.completed[file] = true;
    }
    state.lastActivity = new Date().toISOString();
    save();
  }

  /** Statut affiché : Lu / À faire / Exercice / TP 3D. */
  function statusOf(resource) {
    if (state.completed[resource.file]) {
      return state.tp3d[resource.file] ? 'tp3d' : 'lu';
    }
    return resource.type === 'exercices' ? 'exercice' : 'todo';
  }

  /** Statistiques d'un module : progression % et note /20. */
  function moduleStats(moduleId) {
    const resources = window.SY_COURSES.byModule(moduleId);
    const total = resources.length;
    const done = resources.filter(function (r) { return state.completed[r.file]; }).length;
    const progress = total ? Math.round((done / total) * 100) : 0;
    const note = total ? Math.round((done / total) * 2000) / 100 : 0;
    return { total: total, done: done, progress: progress, note: note };
  }

  /** Moyenne générale /20 = moyenne des notes des 4 modules. */
  function average() {
    const notes = window.SY_COURSES.modules.map(function (m) { return moduleStats(m.id).note; });
    const sum = notes.reduce(function (a, b) { return a + b; }, 0);
    return Math.round((sum / notes.length) * 100) / 100;
  }

  /** Validation d'un TP 3D lié à une ressource de cours. */
  function recordTp3d(file, score) {
    if (!window.SY_COURSES.get(file)) return;
    state.tp3d[file] = { score: score, date: new Date().toISOString() };
    state.completed[file] = true;
    state.lastActivity = new Date().toISOString();
    save();
  }

  function getTp3d(file) { return state.tp3d[file] || null; }

  /** Validation d'un atelier depuis une carte (badge de la carte). */
  function recordCardAtelier(cardId, score) {
    state.cardAteliers[cardId] = { score: score, date: new Date().toISOString() };
    state.lastActivity = new Date().toISOString();
    save();
  }

  function getCardAtelier(cardId) { return state.cardAteliers[cardId] || null; }

  function validatedCount() {
    return Object.keys(state.tp3d).length + Object.keys(state.cardAteliers).length;
  }

  function lastActivityLabel() {
    if (!state.lastActivity) return 'Aucune activité pour le moment';
    const d = new Date(state.lastActivity);
    return 'le ' + d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) +
      ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  return {
    KEY: KEY,
    getState: getState,
    isCompleted: isCompleted,
    toggleCompleted: toggleCompleted,
    statusOf: statusOf,
    moduleStats: moduleStats,
    average: average,
    recordTp3d: recordTp3d,
    getTp3d: getTp3d,
    recordCardAtelier: recordCardAtelier,
    getCardAtelier: getCardAtelier,
    validatedCount: validatedCount,
    lastActivityLabel: lastActivityLabel
  };
})();

(function () {
  'use strict';

  /* Chargement lazy de l'atelier 3D : Three.js n'est téléchargé
     qu'à l'ouverture de l'atelier, pas sur l'accueil du portail. */
  let __atelierApi = null;
  let __atelierPromise = null;
  function __loadAtelier() {
    if (!__atelierPromise) {
      __atelierPromise = import('./atelier3d.js').then(function (m) {
        __atelierApi = m;
        return m;
      });
    }
    return __atelierPromise;
  }

/* ============================================================
   Skill & You — Point d'entrée ES module
   Interface « Ma Formation » (LMS), pages de cours (67 ressources)
   et routeur vers l'atelier 3D PC & OS.
   ============================================================ */

const Data = window.SY_DATA;
const Store = window.SYStore;
const Courses = window.SY_COURSES;

const view = document.getElementById('view');
const appRoot = document.getElementById('app');
const atelierRoot = document.getElementById('atelier-root');

let currentPhase = 2;
let viewMode = 'phase';
let searchTerm = '';
let globalType = 'tous';
let cardsView = 'grid';
let moduleSearch = '';
let moduleType = 'tous';

const TYPE_LABELS = { cours: 'Cours', exercices: 'Exercices / Étude de cas', memo: 'Mémo' };
const STATUS_LABELS = { lu: 'Lu', todo: 'À faire', exercice: 'Exercice', tp3d: 'TP 3D' };
const TYPE_FILTERS = [
  ['tous', 'Tous'], ['cours', 'Cours'], ['exercices', 'Exercices / Études de cas'],
  ['memo', 'Mémos'], ['atelier3d', 'Ateliers 3D']
];

/* ---------- Utilitaires ---------- */
function fmtNote(n) { return n.toFixed(2).replace('.', ','); }

function toast(message, type) {
  const root = document.getElementById('toast-root');
  const el = document.createElement('div');
  el.className = 'toast ' + (type || '');
  el.textContent = message;
  root.appendChild(el);
  setTimeout(function () { el.remove(); }, 4500);
}

function closeModal() { document.getElementById('modal-root').innerHTML = ''; }

function showModal(opts) {
  closeModal();
  const root = document.getElementById('modal-root');
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML =
    '<div class="modal" role="dialog" aria-modal="true">' +
    (opts.emoji ? '<div class="modal-emoji">' + opts.emoji + '</div>' : '') +
    '<h3>' + opts.title + '</h3><div class="modal-body">' + (opts.body || '') + '</div>' +
    '<div class="modal-actions"></div></div>';
  const actions = backdrop.querySelector('.modal-actions');
  (opts.actions || [{ label: 'Fermer', class: 'btn-primary' }]).forEach(function (a) {
    const btn = document.createElement('button');
    btn.className = 'btn ' + (a.class || '');
    btn.textContent = a.label;
    btn.addEventListener('click', function () {
      closeModal();
      if (a.onClick) a.onClick();
    });
    actions.appendChild(btn);
  });
  root.appendChild(backdrop);
}

function ringHTML(progress) {
  return '<div class="ring" style="--p:' + progress + '"><span>' + progress + '%</span></div>';
}

function statusBadge(status) {
  return '<span class="status-badge status-' + status + '">' + STATUS_LABELS[status] + '</span>';
}

function matchesType(r, type) {
  if (type === 'tous') return true;
  if (type === 'atelier3d') return !!r.atelier;
  return r.type === type;
}

function matchesSearch(r, term) {
  if (!term) return true;
  const t = term.toLowerCase();
  return r.title.toLowerCase().indexOf(t) !== -1 || r.file.toLowerCase().indexOf(t) !== -1;
}

/* ---------- Lignes de cours (partagées) ---------- */
function courseRowHTML(r) {
  const status = Store.statusOf(r);
  const module = Courses.getModule(r.module);
  return (
    '<div class="course-row">' +
      '<label class="course-check" title="Marquer comme terminé">' +
        '<input type="checkbox" data-complete="' + r.file + '"' + (Store.isCompleted(r.file) ? ' checked' : '') + ' />' +
        '<span>Terminé</span>' +
      '</label>' +
      '<div class="course-info">' +
        '<strong>' + r.title + '</strong>' +
        '<span class="muted">' + r.file + ' · ' + TYPE_LABELS[r.type] + ' · ' + r.pages + ' p · Module ' + r.module + '</span>' +
      '</div>' +
      statusBadge(status) +
      '<div class="course-actions">' +
        '<a class="btn btn-sm" href="' + Courses.pdfUrl(r.file, r.drive) + '" target="_blank" rel="noopener" title="Ouvrir le PDF">📄 PDF</a>' +
        (r.atelier
          ? '<button class="btn btn-sm btn-primary" data-atelier-resource="' + r.file + '" data-scenario="' + r.atelier + '" data-card="' + module.cardId + '">🎮 TP 3D</button>'
          : '') +
      '</div>' +
    '</div>'
  );
}

function bindCourseRows(container, onChanged) {
  container.querySelectorAll('[data-complete]').forEach(function (cb) {
    cb.addEventListener('change', function () {
      Store.toggleCompleted(cb.getAttribute('data-complete'));
      renderAverageBadge();
      if (onChanged) onChanged();
    });
  });
  container.querySelectorAll('[data-atelier-resource]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      location.hash = '#/atelier-3d?scenario=' + btn.getAttribute('data-scenario') +
        '&resource=' + encodeURIComponent(btn.getAttribute('data-atelier-resource')) +
        '&card=' + btn.getAttribute('data-card');
    });
  });
}

/* ---------- Barre supérieure : moyenne générale ---------- */
function renderAverageBadge() {
  const badge = document.getElementById('average-badge');
  if (!badge) return;
  badge.innerHTML =
    '<span class="avg-label">Moyenne générale <span class="avg-info">ⓘ</span></span>' +
    '<span class="avg-value"><strong>' + fmtNote(Store.average()) + '</strong>/20</span>';
}

/* ---------- Vue « Ma Formation » ---------- */
function renderFormation() {
  renderAverageBadge();

  view.innerHTML =
    '<div class="view-enter">' +
    '<section class="lab-hero" aria-label="Atelier de montage PC">' +
      '<div class="lab-hero-copy">' +
        '<div class="lab-eyebrow"><span class="lab-dot"></span> LABORATOIRE INTERACTIF</div>' +
        '<h2>Atelier de montage PC</h2>' +
        '<p>Explorez les composants, assemblez votre machine et prenez en main un véritable établi virtuel.</p>' +
        '<a class="lab-cta" href="#/atelier-3d?scenario=montage">Ouvrir l’atelier 3D <span aria-hidden="true">↗</span></a>' +
      '</div>' +
      '<div class="lab-hero-art"><div class="lab-preview" aria-hidden="true"></div>' +
        '<span class="lab-art-label"><i></i> MODÈLE 3D · PBR</span></div>' +
    '</section>' +
    '<div class="formation-header">' +
      '<div>' +
        '<h1 class="page-title">Ma Formation</h1>' +
        '<p class="page-sub">TP - Technicien informatique de proximité</p>' +
        '<p class="last-activity">Dernière activité : ' + Store.lastActivityLabel() + '</p>' +
      '</div>' +
      '<div class="header-actions">' +
        '<div class="view-toggle">' +
          '<button id="toggle-phase" class="toggle-btn' + (viewMode === 'phase' ? ' active' : '') + '">📍 Vue par phase</button>' +
          '<button id="toggle-global" class="toggle-btn' + (viewMode === 'global' ? ' active' : '') + '">🗂 Vue globale</button>' +
        '</div>' +
        '<div class="header-tools">' +
          '<input id="search-input" type="search" placeholder="Rechercher un cours, une compétence…" value="' + searchTerm + '" />' +
          '<select id="type-filter" class="type-select" title="Filtrer par type">' +
            TYPE_FILTERS.map(function (f) {
              return '<option value="' + f[0] + '"' + (globalType === f[0] ? ' selected' : '') + '>' + f[1] + '</option>';
            }).join('') +
          '</select>' +
          '<button id="header-calendar" class="icon-btn" title="Calendrier">📅</button>' +
        '</div>' +
        '<button id="resume-btn" class="btn btn-primary">▶ Reprendre là où j\'en étais</button>' +
      '</div>' +
    '</div>' +
    '<div id="phase-tabs" class="phase-tabs card"></div>' +
    '<div id="sections-container"></div>' +
    '<div id="global-results"></div>' +
    '</div>';

  renderPhaseTabs();
  renderSections();
  renderGlobalResults();

  document.getElementById('toggle-phase').addEventListener('click', function () { viewMode = 'phase'; renderFormation(); });
  document.getElementById('toggle-global').addEventListener('click', function () { viewMode = 'global'; renderFormation(); });
  document.getElementById('search-input').addEventListener('input', function (e) {
    searchTerm = e.target.value;
    renderSections();
    renderGlobalResults();
  });
  document.getElementById('type-filter').addEventListener('change', function (e) {
    globalType = e.target.value;
    renderSections();
    renderGlobalResults();
  });
  document.getElementById('header-calendar').addEventListener('click', showCalendarModal);
  document.getElementById('resume-btn').addEventListener('click', function () {
    location.hash = '#/cours/4';
  });
}

function renderPhaseTabs() {
  const tabs = document.getElementById('phase-tabs');
  tabs.hidden = viewMode !== 'phase';
  if (tabs.hidden) return;
  tabs.innerHTML = Data.phases.map(function (p) {
    return '<button class="phase-tab' + (p.id === currentPhase ? ' active' : '') + '" data-phase="' + p.id + '">' + p.label + '</button>';
  }).join('');
  tabs.querySelectorAll('[data-phase]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      currentPhase = parseInt(btn.getAttribute('data-phase'), 10);
      renderPhaseTabs();
      renderSections();
      setActiveNav('phase' + currentPhase);
    });
  });
}

function cardMatchesSearch(card) {
  if (!searchTerm) return true;
  return card.title.toLowerCase().indexOf(searchTerm.toLowerCase()) !== -1;
}

function renderSections() {
  const container = document.getElementById('sections-container');
  if (!container) return;
  const phases = viewMode === 'phase'
    ? Data.phases.filter(function (p) { return p.id === currentPhase; })
    : Data.phases;

  let html = '';
  phases.forEach(function (p) {
    p.sections.forEach(function (section) {
      const cards = section.cards.filter(cardMatchesSearch);
      const doneCount = section.cards.filter(function (c) {
        return c.moduleId && Store.moduleStats(c.moduleId).progress === 100;
      }).length;
      const hasModules = section.cards.some(function (c) { return c.moduleId; });
      html +=
        '<div class="card section-card">' +
          '<div class="section-header">' +
            '<h2>' + section.title + '</h2>' +
            '<div class="section-tools">' +
              (hasModules ? '<span class="section-average">Moyenne <strong>' + fmtNote(Store.average()) + '</strong></span>' : '') +
              '<button class="icon-btn small" data-view-toggle title="Basculer vue liste / grille">🗒</button>' +
              (hasModules ? '<span class="section-badge" title="Modules à 100 %">' + doneCount + ' ✓</span>' : '') +
            '</div>' +
          '</div>' +
          (cards.length
            ? '<div class="cards-grid ' + (cardsView === 'list' ? 'cards-list' : '') + '">' + cards.map(cardHTML).join('') + '</div>'
            : '<p class="muted">Aucune compétence ne correspond à votre recherche.</p>') +
        '</div>';
    });
  });
  container.innerHTML = html;
  bindCardEvents(container);
}

function cardHTML(card, index) {
  const num = (index || 0) + 1;
  if (!card.moduleId) {
    return (
      '<div class="comp-card info-card">' +
        '<span class="card-watermark">' + num + '</span>' +
        '<div class="comp-main"><h3>' + card.title + '</h3></div>' +
        '<p class="muted card-desc">' + card.description + '</p>' +
        '<div class="comp-footer">' +
          '<span></span><button class="card-link" data-info-details="' + card.id + '">Détails</button>' +
        '</div>' +
      '</div>'
    );
  }
  const stats = Store.moduleStats(card.moduleId);
  const cardAtelier = Store.getCardAtelier(card.id);
  return (
    '<div class="comp-card' + (card.featured ? ' featured' : '') + '">' +
      '<span class="card-watermark">' + num + '</span>' +
      '<div class="comp-main">' + ringHTML(stats.progress) + '<h3>' + card.title + '</h3></div>' +
      '<div class="comp-footer">' +
        '<button class="card-link" data-moyenne="' + card.id + '">Moyenne <strong>' + fmtNote(stats.note) + '</strong></button>' +
        '<span class="card-dash"></span>' +
        '<button class="card-link" data-details="' + card.id + '">Détails</button>' +
      '</div>' +
      '<p class="muted card-desc">' + stats.done + '/' + stats.total + ' ressources terminées</p>' +
      '<button class="btn-atelier' + (card.featured ? ' primary' : '') + '" data-atelier-card="' + card.id + '">' +
        (cardAtelier ? '✓ Atelier 3D · ' + cardAtelier.score + '/20' : '🎮 Atelier 3D') + '</button>' +
    '</div>'
  );
}

function bindCardEvents(container) {
  container.querySelectorAll('[data-info-details]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const card = Data.getCard(btn.getAttribute('data-info-details'));
      showModal({ emoji: '📘', title: card.title, body: '<p>' + card.description + '</p>' });
    });
  });
  container.querySelectorAll('[data-details]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const card = Data.getCard(btn.getAttribute('data-details'));
      location.hash = '#/cours/' + card.moduleId;
    });
  });
  container.querySelectorAll('[data-moyenne]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const card = Data.getCard(btn.getAttribute('data-moyenne'));
      const stats = Store.moduleStats(card.moduleId);
      showModal({
        emoji: '📊',
        title: 'Moyenne de la compétence',
        body: '<p><strong>' + card.title + '</strong></p>' +
          '<p>Note du module : <strong>' + fmtNote(stats.note) + '/20</strong></p>' +
          '<p>Progression : <strong>' + stats.progress + ' %</strong> (' + stats.done + '/' + stats.total + ' ressources)</p>'
      });
    });
  });
  container.querySelectorAll('[data-atelier-card]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const card = Data.getCard(btn.getAttribute('data-atelier-card'));
      const module = Courses.getModule(card.moduleId);
      const scenarioByModule = { 1: 'montage', 2: 'os', 3: 'os', 4: 'diagnostic' };
      const firstAtelier = Courses.byModule(card.moduleId).find(function (r) { return r.atelier; });
      const scenario = firstAtelier ? firstAtelier.atelier : scenarioByModule[card.moduleId];
      location.hash = '#/atelier-3d?scenario=' + scenario + '&card=' + card.id +
        (firstAtelier ? '&resource=' + encodeURIComponent(firstAtelier.file) : '');
    });
  });
  const viewToggle = container.querySelector('[data-view-toggle]');
  if (viewToggle) viewToggle.addEventListener('click', function () {
    cardsView = cardsView === 'grid' ? 'list' : 'grid';
    renderSections();
  });
}

/* ---------- Résultats globaux de recherche (cours) ---------- */
function renderGlobalResults() {
  const container = document.getElementById('global-results');
  if (!container) return;
  const active = searchTerm || globalType !== 'tous';
  if (!active) { container.innerHTML = ''; return; }
  const matches = Courses.resources.filter(function (r) {
    return matchesSearch(r, searchTerm) && matchesType(r, globalType);
  });
  let html = '<div class="card section-card"><div class="section-header"><h2>🔎 Cours correspondants (' + matches.length + ')</h2></div>';
  html += matches.length
    ? '<div class="course-list">' + matches.map(courseRowHTML).join('') + '</div>'
    : '<p class="muted">Aucun cours ne correspond à votre recherche.</p>';
  html += '</div>';
  container.innerHTML = html;
  bindCourseRows(container, function () {
    renderSections();
    renderGlobalResults();
  });
}

/* ---------- Page détails d'un module (liste des cours) ---------- */
function renderModulePage(moduleId) {
  const module = Courses.getModule(moduleId);
  if (!module) { location.hash = '#/formation'; return; }
  moduleSearch = '';
  moduleType = 'tous';

  view.innerHTML =
    '<div class="view-enter">' +
      '<a href="#/formation" class="btn btn-sm">← Ma Formation</a>' +
      '<h1 class="page-title" style="margin-top:14px">' + module.title + '</h1>' +
      '<p class="page-sub">' + module.theme + ' · ' + Courses.byModule(moduleId).length + ' ressources PDF</p>' +
      '<div id="module-progress"></div>' +
      '<div class="card course-tools">' +
        '<input id="course-search" type="search" placeholder="Rechercher dans les cours…" />' +
        '<div class="type-chips">' +
          TYPE_FILTERS.map(function (f) {
            return '<button class="type-chip" data-type="' + f[0] + '">' + f[1] + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div id="course-list"></div>' +
    '</div>';

  renderModuleProgress(moduleId);
  renderCourseList(moduleId);

  document.getElementById('course-search').addEventListener('input', function (e) {
    moduleSearch = e.target.value;
    renderCourseList(moduleId);
  });
  view.querySelectorAll('[data-type]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      moduleType = chip.getAttribute('data-type');
      renderCourseList(moduleId);
    });
  });
}

function renderModuleProgress(moduleId) {
  const container = document.getElementById('module-progress');
  if (!container) return;
  const stats = Store.moduleStats(moduleId);
  container.innerHTML =
    '<div class="card module-progress-card">' +
      '<div class="progress-info"><strong>Progression du module :</strong> ' + stats.done + '/' + stats.total +
      ' ressources terminées · <strong>Note : ' + fmtNote(stats.note) + '/20</strong></div>' +
      '<div class="progress-track"><div class="progress-fill" style="width:' + stats.progress + '%"></div></div>' +
    '</div>';
}

function renderCourseList(moduleId) {
  const container = document.getElementById('course-list');
  if (!container) return;
  const resources = Courses.byModule(moduleId).filter(function (r) {
    return matchesSearch(r, moduleSearch) && matchesType(r, moduleType);
  });
  view.querySelectorAll('[data-type]').forEach(function (chip) {
    chip.classList.toggle('active', chip.getAttribute('data-type') === moduleType);
  });
  container.innerHTML = resources.length
    ? '<div class="course-list">' + resources.map(courseRowHTML).join('') + '</div>'
    : '<div class="card section-card"><p class="muted">Aucune ressource ne correspond aux filtres.</p></div>';
  bindCourseRows(container, function () {
    renderCourseList(moduleId);
    renderModuleProgress(moduleId);
  });
}

/* ---------- Modales LMS ---------- */
function showCalendarModal() {
  const now = new Date();
  const offset = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
  const names = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  let cells = '';
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    cells += '<div class="day-cell' + (d.toDateString() === now.toDateString() ? ' today' : '') + '">' +
      '<span class="day-name">' + names[i] + '</span><span class="day-date">' + d.getDate() + '</span></div>';
  }
  showModal({
    emoji: '📅',
    title: 'Calendrier de la semaine',
    body: '<div class="week-grid">' + cells + '</div><p>Dernière activité : ' + Store.lastActivityLabel() + '</p>'
  });
}

function showBadgesModal() {
  const state = Store.getState();
  const tp3d = Object.keys(state.tp3d);
  const cardAteliers = Object.keys(state.cardAteliers);
  let body = '';
  if (tp3d.length) {
    body += '<h4>🏅 TP 3D validés</h4>' + tp3d.map(function (f) {
      const r = Courses.get(f);
      return '<p><strong>' + (r ? r.title : f) + '</strong> — ' + state.tp3d[f].score + '/20</p>';
    }).join('');
  }
  if (cardAteliers.length) {
    body += '<h4>🎮 Ateliers cartes validés</h4>' + cardAteliers.map(function (id) {
      const c = Data.getCard(id);
      return '<p><strong>' + (c ? c.title : id) + '</strong> — ' + state.cardAteliers[id].score + '/20</p>';
    }).join('');
  }
  if (!body) body = '<p>Aucun badge pour le moment. Validez un TP 3D pour débloquer votre premier badge !</p>';
  showModal({ emoji: '⭐', title: 'Badges — ' + Store.validatedCount() + ' validation(s)', body: body });
}

function showNotifModal() {
  const pending = Courses.resources.filter(function (r) { return r.atelier && !Store.getTp3d(r.file); });
  const body = pending.length
    ? pending.map(function (r) {
        return '<p>🔔 <strong>' + r.title + '</strong><br><button class="btn btn-sm btn-primary" data-notif-atelier="' + r.file + '" data-scenario="' + r.atelier + '">Ouvrir le TP 3D</button></p>';
      }).join('')
    : '<p>Tout est à jour : tous les TP 3D sont validés ✓</p>';
  showModal({ emoji: '🔔', title: 'Notifications', body: body });
  document.querySelectorAll('[data-notif-atelier]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      closeModal();
      location.hash = '#/atelier-3d?scenario=' + btn.getAttribute('data-scenario') + '&resource=' + encodeURIComponent(btn.getAttribute('data-notif-atelier'));
    });
  });
}

function showHelpModal() {
  showModal({
    emoji: '❓',
    title: 'Aide — Skill & You',
    body: '<p><strong>Ma Formation :</strong> choisissez une phase puis cliquez sur <strong>Détails</strong> d\'une carte pour accéder aux cours PDF du module.</p>' +
      '<p><strong>Cours :</strong> cochez « Terminé » pour mettre à jour la progression de la carte et la moyenne générale. Les PDF s\'ouvrent depuis <code>./cours/</code>.</p>' +
      '<p><strong>Atelier 3D PC &amp; OS :</strong> cliquez sur le moniteur pour le <strong>Zoom Écran</strong> (BIOS, Terminal Diag, Ticketing, Cours). Raccourcis : 1 = INSTALL · 2 = REMOVE · 3 = CABLE · P = POWER · B = benchmark · Échap = sortir.</p>'
  });
}

function showProfileModal() {
  showModal({
    emoji: '👤',
    title: 'Profil — A',
    body: '<p>Apprenant Skill &amp; You — TP Technicien informatique de proximité</p>' +
      '<p>Moyenne générale : <strong>' + fmtNote(Store.average()) + '/20</strong><br>' +
      'Validations 3D : <strong>' + Store.validatedCount() + '</strong></p>'
  });
}

function showAverageModal() {
  showModal({
    emoji: 'ⓘ',
    title: 'Moyenne générale',
    body: '<p>La moyenne générale est calculée sur les notes /20 des 4 modules, elles-mêmes dérivées de l\'avancement des ' + Courses.resources.length + ' ressources (cases « Terminé » et TP 3D validés).</p>' +
      '<p>Moyenne actuelle : <strong>' + fmtNote(Store.average()) + '/20</strong></p>'
  });
}

/* ---------- Atelier 3D lazy-loadé (import dynamique) ---------- */
function openAtelier(scenario, resourceId, cardId) {
  closeModal();
  appRoot.style.display = 'none';
  atelierRoot.hidden = false;
  atelierRoot.innerHTML = '<div class="atelier-loading"><p>Chargement de l’atelier 3D…</p></div>';
  __loadAtelier().then(function (m) {
    atelierRoot.innerHTML = '';
    m.mountAtelier(atelierRoot, { scenario: scenario, resourceId: resourceId || null, cardId: cardId || null }, {
      onExit: function () {
        const r = resourceId ? Courses.get(resourceId) : null;
        location.hash = r ? '#/cours/' + r.module : '#/formation';
      },
      onReplay: function () { openAtelier(scenario, resourceId, cardId); },
      onComplete: function (result) {
        if (result.resourceId) {
          Store.recordTp3d(result.resourceId, result.score);
          toast('✅ TP 3D validé : ' + result.score + '/20 — moyenne générale : ' + fmtNote(Store.average()) + '/20', 'success');
        } else if (result.cardId) {
          Store.recordCardAtelier(result.cardId, result.score);
          toast('✅ Atelier validé : ' + result.score + '/20', 'success');
        }
      },
      onModel: function (loaded) {
        if (loaded) toast('Modèle 3D externe chargé depuis assets/models/', 'success');
        else toast('Modèle procédural utilisé — déposez votre .glb dans assets/models/ pour le remplacer.', '');
      }
    });
  }).catch(function () {
    atelierRoot.innerHTML = '<div class="atelier-loading"><p>Impossible de charger l’atelier 3D.</p>' +
      '<button class="btn btn-primary" id="atelier-retry">Réessayer</button> ' +
      '<a class="btn" href="#/formation">← Ma Formation</a></div>';
    const retry = document.getElementById('atelier-retry');
    if (retry) retry.addEventListener('click', function () { openAtelier(scenario, resourceId, cardId); });
  });
}

function closeAtelier() {
  if (__atelierApi && __atelierApi.isAtelierMounted()) __atelierApi.unmountAtelier();
  atelierRoot.hidden = true;
  atelierRoot.innerHTML = '';
  appRoot.style.display = '';
}

/* ---------- Routeur ---------- */
function setActiveNav(nav) {
  document.querySelectorAll('.nav-icon-btn').forEach(function (el) {
    el.classList.toggle('active', el.getAttribute('data-nav') === nav);
  });
}

function router() {
  closeModal();
  const raw = location.hash.replace(/^#\/?/, '') || 'formation';
  const parts = raw.split('?');
  const segs = parts[0].split('/').filter(Boolean);
  const params = new URLSearchParams(parts[1] || '');

  if (segs[0] === 'atelier-3d') {
    openAtelier(params.get('scenario') || 'montage', params.get('resource'), params.get('card'));
    return;
  }

  if (segs[0] === 'atelier' && segs[1]) { // compatibilité anciens liens
    openAtelier(segs[1], params.get('resource'), params.get('card'));
    return;
  }

  closeAtelier();

  if ((segs[0] === 'cours' || segs[0] === 'module') && segs[1]) {
    renderModulePage(parseInt(segs[1], 10));
    setActiveNav('phase2');
    window.scrollTo(0, 0);
    return;
  }

  if (params.get('phase')) currentPhase = parseInt(params.get('phase'), 10) || 2;
  renderFormation();
  setActiveNav('phase' + currentPhase);
  window.scrollTo(0, 0);
}

/* ---------- Initialisation ---------- */
document.getElementById('calendar-btn').addEventListener('click', showCalendarModal);
document.getElementById('badges-btn').addEventListener('click', showBadgesModal);
document.getElementById('notif-btn').addEventListener('click', showNotifModal);
document.getElementById('topbar-help-btn').addEventListener('click', showHelpModal);
document.getElementById('help-btn').addEventListener('click', showHelpModal);
document.getElementById('avatar-btn').addEventListener('click', showProfileModal);
document.getElementById('average-badge').addEventListener('click', showAverageModal);

window.addEventListener('hashchange', router);
router();

})();
