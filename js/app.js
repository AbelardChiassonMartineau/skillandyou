/* ============================================================
   Skill & You — Interface « Ma Formation » + pages de cours
   - Cartes de compétences liées aux 4 modules (67 ressources PDF)
   - Détails d'un module : liste complète des cours, cases « Terminé »,
     statuts (Lu / À faire / Exercice / TP 3D), liens PDF ./cours/…
   - Recherche instantanée + filtres par type (Tous, Cours,
     Exercices / Études de cas, Mémos, Ateliers 3D)
   - Liens directs vers les scénarios 3D Three.js
   ============================================================ */
(function () {
  'use strict';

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

  function typeBadge(type) {
    return '<span class="type-badge type-' + type + '">' + TYPE_LABELS[type] + '</span>';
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
          '<a class="btn btn-sm" href="./cours/' + r.file + '" target="_blank" rel="noopener" title="Ouvrir le PDF">📄 PDF</a>' +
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
        location.hash = '#/atelier/' + btn.getAttribute('data-scenario') +
          '?resource=' + encodeURIComponent(btn.getAttribute('data-atelier-resource')) +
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
      location.hash = '#/module/4';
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
        const moduleCards = cards.filter(function (c) { return c.moduleId; });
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
      // Carte d'information (hors modules notés)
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
    const module = Courses.getModule(card.moduleId);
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
        location.hash = '#/module/' + card.moduleId;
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
        const firstAtelier = Courses.byModule(card.moduleId).find(function (r) { return r.atelier; });
        location.hash = '#/atelier/' + module.scenario + '?card=' + card.id +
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

    renderModuleProgress();
    renderCourseList();

    document.getElementById('course-search').addEventListener('input', function (e) {
      moduleSearch = e.target.value;
      renderCourseList();
    });
    view.querySelectorAll('[data-type]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        moduleType = chip.getAttribute('data-type');
        renderCourseList();
      });
    });
  }

  function renderModuleProgress() {
    const container = document.getElementById('module-progress');
    if (!container) return;
    const moduleId = parseInt(location.hash.split('/')[2], 10);
    const stats = Store.moduleStats(moduleId);
    container.innerHTML =
      '<div class="card module-progress-card">' +
        '<div class="progress-info"><strong>Progression du module :</strong> ' + stats.done + '/' + stats.total +
        ' ressources terminées · <strong>Note : ' + fmtNote(stats.note) + '/20</strong></div>' +
        '<div class="progress-track"><div class="progress-fill" style="width:' + stats.progress + '%"></div></div>' +
      '</div>';
  }

  function renderCourseList() {
    const container = document.getElementById('course-list');
    if (!container) return;
    const moduleId = parseInt(location.hash.split('/')[2], 10);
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
      renderCourseList();
      renderModuleProgress();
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
        location.hash = '#/atelier/' + btn.getAttribute('data-scenario') + '?resource=' + encodeURIComponent(btn.getAttribute('data-notif-atelier'));
      });
    });
  }

  function showHelpModal() {
    showModal({
      emoji: '❓',
      title: 'Aide — Skill & You',
      body: '<p><strong>Ma Formation :</strong> choisissez une phase puis cliquez sur <strong>Détails</strong> d\'une carte pour accéder aux cours PDF du module.</p>' +
        '<p><strong>Cours :</strong> cochez « Terminé » pour mettre à jour la progression de la carte et la moyenne générale. Les PDF s\'ouvrent depuis <code>./cours/</code>.</p>' +
        '<p><strong>Ateliers 3D :</strong> les ressources marquées 🎮 ouvrent la scène Three.js. Raccourcis : 1 = INSTALL · 2 = REMOVE · 3 = CABLE · P = POWER · B = benchmark · Échap = sortir.</p>'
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

  /* ---------- Atelier 3D plein écran ---------- */
  function openAtelier(scenario, resourceId, cardId) {
    closeModal();
    appRoot.style.display = 'none';
    atelierRoot.hidden = false;
    window.SYAtelier.mount(atelierRoot, { scenario: scenario, resourceId: resourceId || null, cardId: cardId || null }, {
      onExit: function () {
        const r = resourceId ? Courses.get(resourceId) : null;
        location.hash = r ? '#/module/' + r.module : '#/formation';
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
  }

  function closeAtelier() {
    if (window.SYAtelier.isMounted()) window.SYAtelier.unmount();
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

    if (segs[0] === 'atelier' && segs[1]) {
      openAtelier(segs[1], params.get('resource'), params.get('card'));
      return;
    }

    closeAtelier();

    if (segs[0] === 'module' && segs[1]) {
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
