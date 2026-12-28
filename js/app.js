/* ============================================================
   Skill & You — Interface principale « Ma Formation » (LMS)
   et routeur vers l'atelier 3D plein écran.
   - Thème clair, cartes blanches, anneaux de progression verts
   - Onglets Phase 1-4, vue par phase / vue globale, recherche
   - Bouton Atelier 3D sur chaque carte (mis en avant sur Diagnostic)
   - Validation d'un atelier 3D → note de la carte + moyenne générale
   ============================================================ */
(function () {
  'use strict';

  const Data = window.SY_DATA;
  const Store = window.SYStore;

  const view = document.getElementById('view');
  const appRoot = document.getElementById('app');
  const atelierRoot = document.getElementById('atelier-root');

  let currentPhase = 2;
  let viewMode = 'phase';       // 'phase' | 'global'
  let searchTerm = '';
  let cardsView = 'grid';       // 'grid' | 'list'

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

  /* ---------- Barre supérieure : moyenne générale ---------- */
  function renderAverageBadge() {
    const badge = document.getElementById('average-badge');
    badge.innerHTML =
      '<span class="avg-label">Moyenne générale <span class="avg-info">ⓘ</span></span>' +
      '<span class="avg-value"><strong>' + fmtNote(Store.average()) + '</strong>/20</span>';
  }

  /* ---------- Vue « Ma Formation » ---------- */
  function renderFormation() {
    document.getElementById('average-badge').style.display = '';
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
            '<input id="search-input" type="search" placeholder="Rechercher une compétence…" value="' + searchTerm + '" />' +
            '<button id="header-calendar" class="icon-btn" title="Calendrier">📅</button>' +
          '</div>' +
          '<button id="resume-btn" class="btn btn-primary">▶ Reprendre là où j\'en étais</button>' +
        '</div>' +
      '</div>' +
      '<div id="phase-tabs" class="phase-tabs card"></div>' +
      '<div id="sections-container"></div>' +
      '</div>';

    renderPhaseTabs();
    renderSections();

    document.getElementById('toggle-phase').addEventListener('click', function () { viewMode = 'phase'; renderFormation(); });
    document.getElementById('toggle-global').addEventListener('click', function () { viewMode = 'global'; renderFormation(); });
    document.getElementById('search-input').addEventListener('input', function (e) {
      searchTerm = e.target.value;
      renderSections();
    });
    document.getElementById('header-calendar').addEventListener('click', showCalendarModal);
    document.getElementById('resume-btn').addEventListener('click', function () {
      location.hash = '#/atelier/diagnostiquer';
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

  function renderSections() {
    const container = document.getElementById('sections-container');
    if (!container) return;
    const phases = viewMode === 'phase'
      ? Data.phases.filter(function (p) { return p.id === currentPhase; })
      : Data.phases;

    let html = '';
    phases.forEach(function (p) {
      p.sections.forEach(function (section) {
        const cards = section.cards.filter(function (c) {
          return !searchTerm || c.title.toLowerCase().indexOf(searchTerm.toLowerCase()) !== -1;
        });
        const doneCount = section.cards.filter(function (c) { return Store.cardProgress(c.id) === 100; }).length;
        html +=
          '<div class="card section-card">' +
            '<div class="section-header">' +
              '<h2>' + section.title + '</h2>' +
              '<div class="section-tools">' +
                '<span class="section-average">Moyenne <strong>' + fmtNote(Store.sectionAverage(section)) + '</strong></span>' +
                '<button class="icon-btn small" data-view-toggle title="Basculer vue liste / grille">🗒</button>' +
                '<span class="section-badge" title="Compétences à 100 %">' + doneCount + ' ✓</span>' +
              '</div>' +
            '</div>' +
            (cards.length
              ? '<div class="cards-grid ' + (cardsView === 'list' ? 'cards-list' : '') + '">' + cards.map(cardHTML).join('') + '</div>'
              : '<p class="muted">Aucune compétence ne correspond à votre recherche.</p>') +
          '</div>';
      });
    });
    container.innerHTML = html;

    container.querySelectorAll('[data-details]').forEach(function (btn) {
      btn.addEventListener('click', function () { showDetailsModal(btn.getAttribute('data-details')); });
    });
    container.querySelectorAll('[data-moyenne]').forEach(function (btn) {
      btn.addEventListener('click', function () { showNoteModal(btn.getAttribute('data-moyenne')); });
    });
    container.querySelectorAll('[data-atelier]').forEach(function (btn) {
      btn.addEventListener('click', function () { location.hash = '#/atelier/' + btn.getAttribute('data-atelier'); });
    });
    const viewToggle = container.querySelector('[data-view-toggle]');
    if (viewToggle) viewToggle.addEventListener('click', function () {
      cardsView = cardsView === 'grid' ? 'list' : 'grid';
      renderSections();
    });
  }

  function cardHTML(card, index) {
    const progress = Store.cardProgress(card.id);
    const note = Store.cardNote(card.id);
    const atelier = Store.getAtelier(card.id);
    const num = (index || 0) + 1;
    return (
      '<div class="comp-card' + (card.featured ? ' featured' : '') + '">' +
        '<span class="card-watermark">' + num + '</span>' +
        '<div class="comp-main">' + ringHTML(progress) +
          '<h3>' + card.title + '</h3>' +
        '</div>' +
        '<div class="comp-footer">' +
          '<button class="card-link" data-moyenne="' + card.id + '">Moyenne <strong>' + fmtNote(note) + '</strong></button>' +
          '<span class="card-dash"></span>' +
          '<button class="card-link" data-details="' + card.id + '">Détails</button>' +
        '</div>' +
        (card.atelier
          ? '<button class="btn-atelier' + (card.featured ? ' primary' : '') + '" data-atelier="' + card.id + '">' +
            (atelier ? '✓ Atelier 3D · ' + atelier.score + '/20' : '🎮 Atelier 3D') + '</button>'
          : '') +
      '</div>'
    );
  }

  /* ---------- Modales LMS ---------- */
  function showDetailsModal(cardId) {
    const card = Data.getCard(cardId);
    if (!card) return;
    const atelier = Store.getAtelier(cardId);
    showModal({
      emoji: '📘',
      title: card.title,
      body: '<p>' + card.description + '</p>' +
        '<p><strong>Note :</strong> ' + fmtNote(Store.cardNote(cardId)) + '/20 · <strong>Progression :</strong> ' + Store.cardProgress(cardId) + ' %</p>' +
        (atelier ? '<p>✅ Atelier 3D validé le ' + new Date(atelier.date).toLocaleDateString('fr-FR') + ' — score ' + atelier.score + '/20</p>' : ''),
      actions: card.atelier
        ? [{ label: '🎮 Lancer l\'atelier 3D', class: 'btn-primary', onClick: function () { location.hash = '#/atelier/' + cardId; } }, { label: 'Fermer' }]
        : [{ label: 'Fermer', class: 'btn-primary' }]
    });
  }

  function showNoteModal(cardId) {
    const card = Data.getCard(cardId);
    if (!card) return;
    const atelier = Store.getAtelier(cardId);
    showModal({
      emoji: '📊',
      title: 'Moyenne de la compétence',
      body: '<p><strong>' + card.title + '</strong></p>' +
        '<p>Note actuelle : <strong>' + fmtNote(Store.cardNote(cardId)) + '/20</strong></p>' +
        (atelier ? '<p>Score atelier 3D : <strong>' + atelier.score + '/20</strong> (validation qui a mis à jour la note)</p>' : '<p>Aucun atelier 3D validé pour le moment.</p>')
    });
  }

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
    const validated = Data.allCards().filter(function (c) { return Store.hasAtelier(c.id); });
    let body = validated.length
      ? validated.map(function (c) {
          const a = Store.getAtelier(c.id);
          return '<p>🏅 <strong>' + c.title + '</strong> — atelier validé : ' + a.score + '/20</p>';
        }).join('')
      : '<p>Aucun badge pour le moment. Validez un atelier 3D pour débloquer votre premier badge !</p>';
    showModal({ emoji: '⭐', title: 'Badges — ' + validated.length + ' atelier(s) validé(s)', body: body });
  }

  function showNotifModal() {
    const pending = Data.allCards().filter(function (c) { return c.atelier && !Store.hasAtelier(c.id); });
    let body = pending.length
      ? pending.map(function (c) {
          return '<p>🔔 <strong>' + c.title + '</strong><br><button class="btn btn-sm btn-primary" data-notif-atelier="' + c.id + '">Ouvrir l\'atelier</button></p>';
        }).join('')
      : '<p>Tout est à jour : tous les ateliers 3D sont validés ✓</p>';
    showModal({ emoji: '🔔', title: 'Notifications', body: body });
    document.querySelectorAll('[data-notif-atelier]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeModal();
        location.hash = '#/atelier/' + btn.getAttribute('data-notif-atelier');
      });
    });
  }

  function showHelpModal() {
    showModal({
      emoji: '❓',
      title: 'Aide — Skill & You',
      body: '<p><strong>Ma Formation :</strong> choisissez une phase, consultez les cartes de compétences et leurs notes.</p>' +
        '<p><strong>Atelier 3D :</strong> lancez l\'atelier depuis une carte. Caméra orbitale à la souris, presets de vue, et actions au clavier :</p>' +
        '<p>1 = INSTALL · 2 = REMOVE · 3 = CABLE · P = POWER · B = benchmark · Échap = sortir</p>' +
        '<p>La validation d\'un atelier met à jour la note de la carte et la moyenne générale (sauvegardée dans votre navigateur).</p>'
    });
  }

  function showProfileModal() {
    showModal({
      emoji: '👤',
      title: 'Profil — A',
      body: '<p>Apprenant Skill &amp; You — TP Technicien informatique de proximité</p>' +
        '<p>Moyenne générale : <strong>' + fmtNote(Store.average()) + '/20</strong><br>' +
        'Ateliers 3D validés : <strong>' + Store.validatedCount() + '</strong></p>'
    });
  }

  function showAverageModal() {
    showModal({
      emoji: 'ⓘ',
      title: 'Moyenne générale',
      body: '<p>La moyenne générale est calculée sur les ' + Data.allCards().length + ' cartes de compétence (notes sur 20).</p>' +
        '<p>La validation d\'un atelier 3D met à jour la note de la carte correspondante, puis la moyenne générale.</p>' +
        '<p>Moyenne actuelle : <strong>' + fmtNote(Store.average()) + '/20</strong></p>'
    });
  }

  /* ---------- Atelier 3D plein écran ---------- */
  function openAtelier(cardId) {
    const card = Data.getCard(cardId);
    if (!card || !card.atelier) {
      toast('Cette compétence ne possède pas d\'atelier 3D.', 'error');
      location.hash = '#/formation';
      return;
    }
    closeModal();
    appRoot.style.display = 'none';
    atelierRoot.hidden = false;
    window.SYAtelier.mount(atelierRoot, cardId, {
      onExit: function () { location.hash = '#/formation'; },
      onReplay: function () { openAtelier(cardId); },
      onComplete: function (result) {
        const res = Store.recordAtelier(cardId, result.score);
        toast('✅ Atelier validé : ' + result.score + '/20 — nouvelle moyenne générale : ' + fmtNote(res.average) + '/20', 'success');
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

    if (segs[0] === 'atelier' && segs[1]) {
      openAtelier(segs[1]);
      return;
    }

    closeAtelier();
    const params = new URLSearchParams(parts[1] || '');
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
