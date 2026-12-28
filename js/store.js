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
