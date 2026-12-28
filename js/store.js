/* ============================================================
   Skill & You — Progression et notes (localStorage)
   - Notes /20 de chaque carte de compétence
   - Résultats des ateliers 3D (score + date) qui mettent à jour
     la note de la carte correspondante et la moyenne générale
   ============================================================ */
window.SYStore = (function () {
  'use strict';

  const KEY = 'skillandyou.lms.v2';

  let state = load();

  function defaults() {
    const notes = {};
    window.SY_DATA.allCards().forEach(function (c) { notes[c.id] = c.note; });
    return { notes: notes, ateliers: {}, lastActivity: null };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const loaded = JSON.parse(raw);
        const base = defaults();
        const merged = Object.assign(base, loaded);
        cleanOrphans(merged);
        return merged;
      }
    } catch (e) { /* stockage indisponible : état par défaut */ }
    return defaults();
  }

  // Retire les notes/ateliers des cartes qui ne existent plus dans le catalogue
  function cleanOrphans(s) {
    const valid = {};
    window.SY_DATA.allCards().forEach(function (c) { valid[c.id] = true; });
    Object.keys(s.notes).forEach(function (id) { if (!valid[id]) delete s.notes[id]; });
    Object.keys(s.ateliers).forEach(function (id) { if (!valid[id]) delete s.ateliers[id]; });
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function getState() { return state; }

  function cardNote(id) {
    return typeof state.notes[id] === 'number' ? state.notes[id] : 0;
  }

  /** Progression verte à 100 % dès que la note est >= 10/20. */
  function cardProgress(id) {
    const note = cardNote(id);
    return note >= 10 ? 100 : Math.max(0, Math.round(note * 10));
  }

  /** Moyenne générale /20 calculée sur toutes les cartes. */
  function average() {
    const cards = window.SY_DATA.allCards();
    if (!cards.length) return 0;
    const sum = cards.reduce(function (acc, c) { return acc + cardNote(c.id); }, 0);
    return Math.round((sum / cards.length) * 100) / 100;
  }

  function sectionAverage(section) {
    if (!section.cards.length) return 0;
    const sum = section.cards.reduce(function (acc, c) { return acc + cardNote(c.id); }, 0);
    return Math.round((sum / section.cards.length) * 100) / 100;
  }

  function hasAtelier(id) { return !!state.ateliers[id]; }
  function getAtelier(id) { return state.ateliers[id] || null; }

  function validatedCount() { return Object.keys(state.ateliers).length; }

  /** Enregistre la validation d'un atelier 3D et met à jour la note de la carte. */
  function recordAtelier(cardId, score) {
    state.ateliers[cardId] = { score: score, date: new Date().toISOString() };
    state.notes[cardId] = score;
    state.lastActivity = new Date().toISOString();
    save();
    return { average: average(), note: cardNote(cardId) };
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
    cardNote: cardNote,
    cardProgress: cardProgress,
    average: average,
    sectionAverage: sectionAverage,
    hasAtelier: hasAtelier,
    getAtelier: getAtelier,
    validatedCount: validatedCount,
    recordAtelier: recordAtelier,
    lastActivityLabel: lastActivityLabel
  };
})();
