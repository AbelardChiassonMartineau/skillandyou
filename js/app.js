/* ============================================================
   Skill & You — Application monopage (SPA)
   Routeur par hash, vues (tableau de bord, catalogue, module,
   routine, badges), cycle de leçon en 3 étapes et modales.
   ============================================================ */
(function () {
  'use strict';

  const Store = window.SYStore;
  const Data = window.SY_DATA;
  const Sim = window.SYSimulator;

  const view = document.getElementById('view');
  const topbarTitle = document.getElementById('topbar-title');
  const DAY_NAMES = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

  let animTimer = null;        // animation du schéma théorique
  let moduleCtx = null;        // contexte de la page module ouverte

  /* ---------- Thème clair / sombre ---------- */
  function applyTheme() {
    const dark = Store.getState().theme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    document.getElementById('theme-btn').textContent = dark ? '🌙' : '☀️';
  }

  /* ---------- Toasts et modales ---------- */
  function toast(message, type) {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = message;
    root.appendChild(el);
    setTimeout(function () { el.remove(); }, 4200);
  }

  function closeModal() { document.getElementById('modal-root').innerHTML = ''; }

  function showModal(opts) {
    closeModal();
    const root = document.getElementById('modal-root');
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true">' +
      '<div class="modal-emoji">' + (opts.emoji || '🎉') + '</div>' +
      '<h3>' + opts.title + '</h3>' +
      '<p>' + (opts.body || '') + '</p>' +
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

  /* ---------- Notifications (révisions dues) ---------- */
  function renderNotif() {
    const due = Store.dueToday();
    const count = document.getElementById('notif-count');
    const dot = document.getElementById('routine-dot');
    count.hidden = due.length === 0;
    count.textContent = due.length;
    dot.hidden = due.length === 0;

    const panel = document.getElementById('notif-panel');
    let html = '<h4>🔔 Révisions du jour</h4>';
    if (!due.length) {
      html += '<p class="notif-empty">Aucune révision en attente aujourd\'hui. Série en cours : <strong>' + Store.streak() + ' jour(s)</strong> 🔥</p>';
    } else {
      due.forEach(function (id) {
        const found = Data.getModule(id);
        if (!found) return;
        html += '<div class="notif-item"><span>' + found.module.title + '</span>' +
          '<a class="btn btn-sm btn-primary" href="#/module/' + id + '/routine">Réviser</a></div>';
      });
    }
    panel.innerHTML = html;
  }

  /* ---------- Tableau hebdomadaire (répétition espacée) ---------- */
  function weekGridHTML() {
    const days = Store.weekDays();
    let html = '<div class="week-grid">';
    days.forEach(function (d, i) {
      html += '<div class="day-cell' + (d.done ? ' done' : '') + (d.isToday ? ' today' : '') + '">' +
        '<span class="day-name">' + DAY_NAMES[i] + '</span>' +
        '<span class="day-date">' + d.date.getDate() + '</span>' +
        '<span class="day-check">' + (d.done ? '✅' : '⬜') + '</span></div>';
    });
    return html + '</div>';
  }

  /* ---------- Anneau de progression des répétitions ---------- */
  function ringHTML(reps, validated) {
    const p = validated ? 100 : reps * 10;
    return '<div class="ring" style="--p:' + p + '"><span>' + (validated ? '✓' : reps + '/10') + '</span></div>';
  }

  /* ---------- Vue : tableau de bord ---------- */
  function renderDashboard() {
    topbarTitle.textContent = 'Tableau de bord';
    const due = Store.dueToday();
    const streak = Store.streak();
    const validated = Store.validatedCount();
    const total = Data.allModules().length;
    const badges = Store.getBadges().filter(function (b) { return Store.hasBadge(b.id); }).length;

    let html = '<div class="view-enter">';
    html += '<h1 class="page-title">Bonjour 👋</h1>';
    html += '<p class="page-sub">Prêt à maintenir votre niveau ? Voici votre activité Skill &amp; You.</p>';

    if (due.length) {
      html += '<div class="card" style="border-color:var(--primary);margin-bottom:18px">' +
        '<h3 style="margin-top:0">📌 À réviser aujourd\'hui</h3>' +
        '<p class="muted">Votre routine quotidienne vous attend : 1 session rapide par jour suffit à maintenir vos acquis à 100 %.</p>';
      due.forEach(function (id) {
        const found = Data.getModule(id);
        html += '<a class="btn btn-primary btn-sm" style="margin-right:8px" href="#/module/' + id + '/routine">→ ' + found.module.title + '</a>';
      });
      html += '</div>';
    }

    html += '<div class="grid grid-4">' +
      statCard('✅', validated + '/' + total, 'Modules validés') +
      statCard('🔥', streak + ' j', 'Série en cours') +
      statCard('🏅', badges + '/' + Store.getBadges().length, 'Badges débloqués') +
      statCard('🎯', Store.totalSessions(), 'Sessions réalisées') +
      '</div>';

    html += '<h2 class="section-title">📅 Tableau de bord hebdomadaire</h2>';
    html += '<div class="card">' + weekGridHTML() +
      '<p class="muted" style="margin-bottom:0">Inspiré de la courbe de l\'oubli d\'Ebbinghaus : une révision quotidienne maintient la maîtrise à 100 %.</p></div>';

    html += '<h2 class="section-title">▶ Reprendre l\'apprentissage</h2><div class="grid grid-2">';
    const next = Data.allModules().filter(function (x) { return !Store.isValidated(x.module.id); }).slice(0, 2);
    if (!next.length) {
      html += '<div class="card"><h3>Tout le catalogue est validé 🎓</h3><p class="muted">Continuez vos sessions quotidiennes depuis « Ma routine ».</p></div>';
    }
    next.forEach(function (x) {
      html += '<div class="card"><h3 style="margin-top:0">' + x.formation.icon + ' ' + x.module.title + '</h3>' +
        '<p class="muted">' + x.formation.title + ' · ' + x.module.duration + '</p>' +
        '<a class="btn btn-primary btn-sm" href="#/module/' + x.module.id + '">Commencer le module</a></div>';
    });
    html += '</div></div>';

    view.innerHTML = html;
  }

  function statCard(icon, value, label) {
    return '<div class="card" style="text-align:center"><div style="font-size:28px">' + icon + '</div>' +
      '<div style="font-size:24px;font-weight:800">' + value + '</div>' +
      '<div class="muted" style="font-size:13px">' + label + '</div></div>';
  }

  /* ---------- Vue : catalogue ---------- */
  function renderCatalogue() {
    topbarTitle.textContent = 'Catalogue des formations';
    let html = '<div class="view-enter"><h1 class="page-title">📚 Catalogue</h1>' +
      '<p class="page-sub">Choisissez un parcours métier et progressez jusqu\'à la maîtrise du geste (10/10).</p><div class="grid grid-2">';

    Data.formations.forEach(function (f) {
      const validated = f.modules.filter(function (m) { return Store.isValidated(m.id); }).length;
      const pct = Math.round(100 * validated / f.modules.length);
      html += '<div class="card formation-card" data-formation="' + f.id + '">' +
        '<div style="display:flex;gap:14px;align-items:center">' +
        '<div class="formation-icon">' + f.icon + '</div>' +
        '<div><h3 style="margin:0">' + f.title + '</h3>' +
        '<span class="muted" style="font-size:13px">' + f.modules.length + ' modules</span></div></div>' +
        '<p class="muted" style="line-height:1.6">' + f.description + '</p>' +
        '<div class="progress-track"><div class="progress-fill' + (pct === 100 ? ' success' : '') + '" style="width:' + pct + '%"></div></div>' +
        '<span class="muted" style="font-size:13px">' + validated + '/' + f.modules.length + ' modules validés</span>' +
        '</div>';
    });
    html += '</div></div>';
    view.innerHTML = html;

    view.querySelectorAll('[data-formation]').forEach(function (card) {
      card.addEventListener('click', function () { location.hash = '#/formation/' + card.getAttribute('data-formation'); });
    });
  }

  /* ---------- Vue : détail d'une formation ---------- */
  function renderFormation(fid) {
    const f = Data.getFormation(fid);
    if (!f) { location.hash = '#/catalogue'; return; }
    topbarTitle.textContent = f.title;

    let html = '<div class="view-enter"><a href="#/catalogue" class="btn btn-sm">← Catalogue</a>' +
      '<h1 class="page-title" style="margin-top:14px">' + f.icon + ' ' + f.title + '</h1>' +
      '<p class="page-sub">' + f.description + '</p>';

    f.modules.forEach(function (m, i) {
      const ms = Store.moduleState(m.id);
      html += '<div class="module-row' + (ms.validated ? ' validated' : '') + '">' +
        ringHTML(ms.reps, ms.validated) +
        '<div class="grow"><h3 style="margin:0 0 4px">' + (i + 1) + '. ' + m.title + (ms.validated ? ' ✓' : '') + '</h3>' +
        '<span class="muted" style="font-size:13px">' + m.level + ' · ' + m.duration + ' · Précision min. ' + Store.MIN_PRECISION + ' %</span></div>' +
        '<a class="btn ' + (ms.validated ? '' : 'btn-primary') + ' btn-sm" href="#/module/' + m.id + '">' +
        (ms.validated ? 'Réviser' : (ms.reps > 0 ? 'Continuer' : 'Commencer')) + '</a></div>';
    });
    html += '</div>';
    view.innerHTML = html;
  }

  /* ---------- Vue : module (cycle de leçon en 3 étapes) ---------- */
  function renderModule(mid, routineMode) {
    const found = Data.getModule(mid);
    if (!found) { location.hash = '#/catalogue'; return; }
    const m = found.module;
    const f = found.formation;
    moduleCtx = { module: m, formation: f, routine: !!routineMode, tab: 'theory' };
    topbarTitle.textContent = m.title;

    let html = '<div class="view-enter"><a href="#/formation/' + f.id + '" class="btn btn-sm">← ' + f.title + '</a>' +
      '<h1 class="page-title" style="margin-top:14px">' + m.title + '</h1>' +
      '<p class="page-sub">' + m.level + ' · ' + m.duration + ' · Cycle : théorie → simulateur 3D → répétition</p>';

    if (routineMode && Store.isValidated(mid)) {
      html += '<div class="card" style="border-color:var(--primary);margin-bottom:14px"><strong>📅 Mode révision quotidienne</strong> — ' +
        'une session rapide maintient votre jauge de maîtrise à 100 %.</div>';
    }

    html += '<div class="stepper">' +
      '<button class="step-tab" data-tab="theory">1 · Cours théorique</button>' +
      '<button class="step-tab" data-tab="sim">2 · Simulateur 3D</button>' +
      '<button class="step-tab" data-tab="reps">3 · Répétition (<span id="tab-reps-count">' + Store.moduleState(mid).reps + '/10</span>)</button>' +
      '</div><div id="module-tab-content"></div></div>';
    view.innerHTML = html;

    view.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () { switchTab(btn.getAttribute('data-tab')); });
    });
    switchTab(routineMode ? 'sim' : 'theory');
  }

  function switchTab(tab) {
    if (!moduleCtx) return;
    moduleCtx.tab = tab;
    stopAnim();
    Sim.unmount();

    view.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
    });

    if (tab === 'theory') renderTheoryTab();
    else if (tab === 'sim') renderSimTab();
    else renderRepsTab();
  }

  /* Étape 1 : cours théorique + schéma animé */
  function renderTheoryTab() {
    const m = moduleCtx.module;
    const t = m.theory;
    let html = '<div class="card">';
    html += '<h2 style="margin-top:0">' + m.title + '</h2><p class="muted" style="line-height:1.7">' + t.intro + '</p>';
    t.sections.forEach(function (s) {
      html += '<div class="theory-section"><h3>' + s.title + '</h3><p>' + s.text + '</p></div>';
    });
    html += '<div class="key-points"><h3>📌 Points clés à retenir</h3><ul>';
    t.keyPoints.forEach(function (k) { html += '<li>' + k + '</li>'; });
    html += '</ul></div>';

    // Schéma animé : les étapes du geste se succèdent automatiquement
    html += '<h3 style="margin-top:22px">▶ Animation explicative</h3><div class="anim-schema">';
    t.anim.forEach(function (label, i) {
      html += '<div class="anim-step" data-anim="' + i + '"><span class="anim-num">' + (i + 1) + '</span>' + label + '</div>';
    });
    html += '</div><div style="margin-top:22px"><button class="btn btn-primary" id="to-sim">▶ Passez au simulateur 3D</button></div></div>';

    document.getElementById('module-tab-content').innerHTML = html;
    document.getElementById('to-sim').addEventListener('click', function () { switchTab('sim'); });

    let current = 0;
    const steps = view.querySelectorAll('[data-anim]');
    animTimer = setInterval(function () {
      steps.forEach(function (s, i) {
        s.classList.toggle('active', i === current);
        s.classList.toggle('past', i < current);
      });
      current = (current + 1) % steps.length;
    }, 1600);
  }

  function stopAnim() {
    if (animTimer) { clearInterval(animTimer); animTimer = null; }
  }

  /* Étape 2 : simulateur 3D interactif */
  function renderSimTab() {
    const m = moduleCtx.module;
    const sc = m.scenario;
    const ms = Store.moduleState(m.id);
    const hintsOn = !ms.validated && ms.reps < Store.HINTS_UNTIL;

    let html = '<div class="sim-layout">';
    // Panneau d'instructions
    html += '<div class="card sim-instructions"><h3 style="margin-top:0">' + sc.title + '</h3>';
    html += '<p class="muted" style="font-size:13px">Vue première personne par défaut (avec parallaxe) ou orbitale via le bouton 🎥. ' +
      (sc.type === 'wires' ? 'Glissez chaque fil sur sa borne dans le bon ordre.' : 'Cliquez sur les composants dans le bon ordre.') + '</p>';

    if (sc.type === 'wires') {
      html += '<p style="font-size:13px">Fils à raccorder :</p><div style="display:flex;gap:12px;flex-wrap:wrap">';
      sc.wires.forEach(function (w) {
        html += '<span style="display:inline-flex;align-items:center;gap:6px;font-size:13px">' +
          '<span style="width:14px;height:14px;border-radius:50%;background:#' + w.hex.toString(16).padStart(6, '0') + '"></span>' +
          w.label + ' (' + w.colorName + ')</span>';
      });
      html += '</div>';
    }

    html += '<ol class="sim-steps" id="sim-steps">';
    sc.steps.forEach(function (s, i) {
      html += '<li data-step="' + i + '"><span class="step-num">' + (i + 1) + '</span><span>' + s + '</span></li>';
    });
    html += '</ol>';

    html += '<p style="margin-top:14px">' +
      (hintsOn
        ? '<span class="hint-note">💡 Aides visuelles actives</span>'
        : '<span class="hint-note off">🔒 Mode expert : aides désactivées</span>') + '</p>';
    html += '<p class="muted" style="font-size:13px">Validation de la répétition : précision ≥ ' + Store.MIN_PRECISION + ' %.</p></div>';

    // Canevas 3D
    html += '<div class="sim-canvas-wrap"><div id="simulator-canvas"></div></div></div>';
    document.getElementById('module-tab-content').innerHTML = html;

    // Mise en évidence de l'étape en cours dans la liste
    function highlightStep(index) {
      view.querySelectorAll('#sim-steps li').forEach(function (li, i) {
        li.classList.toggle('current', i === index);
        li.classList.toggle('done', i < index);
      });
    }

    Sim.mount(document.getElementById('simulator-canvas'), sc, { hints: hintsOn }, {
      onStep: function (index) { highlightStep(index); },
      onSuccess: function (result) {
        handleSuccess(m, result);
        highlightStep(sc.steps.length); // toutes les étapes sont terminées
      },
      onReplay: function () { switchTab('sim'); },
      onExit: function () { switchTab('reps'); }
    });
    highlightStep(0);
  }

  /* Étape 3 : validation par répétition (0/10) */
  function renderRepsTab() {
    const m = moduleCtx.module;
    const ms = Store.moduleState(m.id);
    let html = '<div class="card" style="text-align:center">';
    html += '<h2 style="margin-top:0">Validation par la répétition</h2>';
    html += '<p class="muted">Réussissez l\'exercice sur le simulateur 3D <strong>10 fois</strong> (précision ≥ ' + Store.MIN_PRECISION +
      ' %) pour ancrer le geste. Les aides visuelles se retirent après ' + Store.HINTS_UNTIL + ' réussites.</p>';

    html += '<div class="reps-dots" style="justify-content:center">';
    for (let i = 0; i < 10; i++) {
      html += '<span class="' + (i < ms.reps ? 'filled' : '') + '">' + (i < ms.reps ? '✓' : i + 1) + '</span>';
    }
    html += '</div>';

    if (ms.validated) {
      html += '<div class="card" style="background:var(--success-soft);border-color:var(--success)">' +
        '<h3>🏆 Module validé — maîtrise 100 %</h3>' +
        '<p class="muted">Ce module a été ajouté à votre <strong>routine quotidienne</strong>. Une session rapide par jour suffit à entretenir le geste.</p>' +
        '<a class="btn btn-primary" href="#/module/' + m.id + '/routine">▶ Session rapide du jour</a></div>';
    } else {
      html += '<button class="btn btn-primary" id="launch-rep">▶ Lancer une répétition (' + ms.reps + '/10)</button>';
    }
    html += '</div>';
    document.getElementById('module-tab-content').innerHTML = html;

    const launch = document.getElementById('launch-rep');
    if (launch) launch.addEventListener('click', function () { switchTab('sim'); });
  }

  /* ---------- Enregistrement d'une réussite ---------- */
  function handleSuccess(m, result) {
    const res = Store.recordSuccess(m.id, result);
    const newBadges = Store.checkBadges();
    renderNotif();

    const count = document.getElementById('tab-reps-count');
    if (count) count.textContent = res.reps + '/10';

    if (!res.passed) {
      toast('Précision insuffisante (' + result.precision + ' %) : la répétition n\'est pas validée. Réessayez !', 'error');
    } else if (moduleCtx && moduleCtx.routine && Store.isValidated(m.id)) {
      toast('✅ Session du jour validée ! Série : ' + Store.streak() + ' jour(s) 🔥', 'success');
    } else {
      toast('Répétition validée : ' + res.reps + '/10', 'success');
    }

    if (res.validatedNow) {
      showModal({
        emoji: '🏆',
        title: 'Module validé : ' + m.title,
        body: '10/10 répétitions réussies ! Le module rejoint votre <strong>routine quotidienne</strong>.<br>Revenez chaque jour pour une session rapide et maintenez votre série.',
        actions: [
          { label: 'Voir ma routine', class: 'btn-primary', onClick: function () { location.hash = '#/routine'; } },
          { label: 'Fermer' }
        ]
      });
    } else if (res.passed && res.reps === Store.HINTS_UNTIL) {
      toast('Bravo ' + res.reps + '/10 ! Les aides visuelles seront désactivées à la prochaine session (mode expert).', '');
    }

    newBadges.forEach(function (b) {
      setTimeout(function () { toast('🏅 Badge débloqué : ' + b.title + ' — ' + b.description, 'success'); }, 600);
    });

    if (moduleCtx && moduleCtx.tab === 'reps') renderRepsTab();
  }

  /* ---------- Vue : routine quotidienne ---------- */
  function renderRoutine() {
    topbarTitle.textContent = 'Ma routine';
    const routine = Store.routineModuleIds().map(function (id) { return Data.getModule(id); }).filter(Boolean);
    const due = Store.dueToday();

    let html = '<div class="view-enter"><h1 class="page-title">📅 Ma routine quotidienne</h1>' +
      '<p class="page-sub">Répétition espacée inspirée de la courbe de l\'oubli d\'Ebbinghaus : 1 session rapide par jour, 7j/7.</p>';

    html += '<div class="grid grid-2" style="margin-bottom:18px">' +
      statCard('🔥', Store.streak() + ' j', 'Série de jours consécutifs') +
      statCard('🎯', Store.validatedCount() + ' modules', 'Maintenus à 100 %') +
      '</div>';

    html += '<h2 class="section-title">Cette semaine</h2><div class="card">' + weekGridHTML() + '</div>';

    html += '<h2 class="section-title">Modules de la routine</h2>';
    if (!routine.length) {
      html += '<div class="card"><p class="muted" style="margin:0">Aucun module validé pour le moment. Validez un module (10/10) pour l\'ajouter automatiquement à votre routine.</p>' +
        '<a class="btn btn-primary btn-sm" style="margin-top:12px" href="#/catalogue">Explorer le catalogue</a></div>';
    } else {
      routine.forEach(function (x) {
        const doneToday = due.indexOf(x.module.id) === -1;
        html += '<div class="module-row' + (doneToday ? ' validated' : '') + '">' +
          ringHTML(10, true) +
          '<div class="grow"><h3 style="margin:0 0 4px">' + x.module.title + '</h3>' +
          '<span class="muted" style="font-size:13px">' + (doneToday ? '✅ Révision du jour faite' : '⬜ À réviser aujourd\'hui') + '</span></div>' +
          '<a class="btn btn-sm ' + (doneToday ? '' : 'btn-primary') + '" href="#/module/' + x.module.id + '/routine">Session rapide</a></div>';
      });
    }
    html += '</div>';
    view.innerHTML = html;
  }

  /* ---------- Vue : badges ---------- */
  function renderBadges() {
    topbarTitle.textContent = 'Badges';
    const earned = Store.getBadges().filter(function (b) { return Store.hasBadge(b.id); }).length;
    let html = '<div class="view-enter"><h1 class="page-title">🏅 Badges de maîtrise</h1>' +
      '<p class="page-sub">' + earned + '/' + Store.getBadges().length + ' badges débloqués.</p><div class="grid grid-3">';
    Store.getBadges().forEach(function (b) {
      const has = Store.hasBadge(b.id);
      html += '<div class="card badge-card' + (has ? '' : ' locked') + '">' +
        '<div class="badge-icon">' + b.icon + '</div><h4>' + b.title + '</h4><p>' + b.description + '</p>' +
        (has ? '<p style="margin-top:8px;color:var(--success)">✓ Débloqué</p>' : '') + '</div>';
    });
    html += '</div></div>';
    view.innerHTML = html;
  }

  /* ---------- Routeur ---------- */
  function cleanup() {
    stopAnim();
    Sim.unmount();
    moduleCtx = null;
    closeModal();
  }

  function router() {
    cleanup();
    document.getElementById('notif-panel').hidden = true;
    const hash = location.hash.replace(/^#\/?/, '');
    const parts = hash.split('/').filter(Boolean);
    document.querySelectorAll('.nav-link').forEach(function (link) { link.classList.remove('active'); });

    if (!parts.length) {
      renderDashboard();
      setActiveNav('dashboard');
    } else if (parts[0] === 'catalogue') {
      renderCatalogue();
      setActiveNav('catalogue');
    } else if (parts[0] === 'formation' && parts[1]) {
      renderFormation(parts[1]);
      setActiveNav('catalogue');
    } else if (parts[0] === 'module' && parts[1]) {
      renderModule(parts[1], parts[2] === 'routine');
      setActiveNav('catalogue');
    } else if (parts[0] === 'routine') {
      renderRoutine();
      setActiveNav('routine');
    } else if (parts[0] === 'badges') {
      renderBadges();
      setActiveNav('badges');
    } else {
      location.hash = '#/';
    }
    renderNotif();
    window.scrollTo(0, 0);
  }

  function setActiveNav(route) {
    document.querySelectorAll('.nav-link').forEach(function (link) {
      link.classList.toggle('active', link.getAttribute('data-route') === route);
    });
  }

  /* ---------- Initialisation ---------- */
  document.getElementById('theme-btn').addEventListener('click', function () {
    Store.setTheme(Store.getState().theme === 'dark' ? 'light' : 'dark');
    applyTheme();
  });

  document.getElementById('notif-btn').addEventListener('click', function () {
    const panel = document.getElementById('notif-panel');
    panel.hidden = !panel.hidden;
    if (!panel.hidden) renderNotif();
  });

  document.addEventListener('click', function (e) {
    const panel = document.getElementById('notif-panel');
    if (!panel.hidden && !e.target.closest('.notif-wrapper')) panel.hidden = true;
  });

  window.addEventListener('hashchange', router);

  applyTheme();
  router();

  // Message de bienvenue à la première visite
  if (Store.totalSessions() === 0 && Store.validatedCount() === 0) {
    showModal({
      emoji: '👋',
      title: 'Bienvenue sur Skill & You !',
      body: 'Apprenez un geste professionnel en 3 étapes :<br><strong>1.</strong> Cours théorique visuel<br><strong>2.</strong> Simulateur 3D interactif (Three.js)<br><strong>3.</strong> 10 répétitions pour valider la maîtrise<br><br>Puis entretenez vos acquis avec la routine quotidienne.',
      actions: [{ label: 'Commencer !', class: 'btn-primary', onClick: function () { location.hash = '#/catalogue'; } }]
    });
  }
})();
