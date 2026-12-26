/* ============================================================
   Skill & You — Gestion de la progression (localStorage)
   - Compteur de répétitions (0/10) par module
   - Routine quotidienne issue de la répétition espacée
     (inspirée de la courbe de l'oubli d'Ebbinghaus)
   - Série de jours consécutifs (streak), activité hebdomadaire
   - Badges de maîtrise
   ============================================================ */
window.SYStore = (function () {
  'use strict';

  const KEY = 'skillandyou.v1';
  const MIN_PRECISION = 80; // précision minimale pour valider une réussite
  const REPS_TO_VALIDATE = 10;
  const HINTS_UNTIL = 5;    // les aides visuelles sont retirées après 5 réussites

  const DEFAULT_STATE = {
    theme: 'dark',
    modules: {},   // { moduleId: { reps, validated, bestScore, sessions } }
    activity: {},  // { 'YYYY-MM-DD': { sessions, modules: [] } }
    badges: {}     // { badgeId: dateISO }
  };

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const loaded = Object.assign(clone(DEFAULT_STATE), JSON.parse(raw));
        cleanOrphans(loaded);
        return loaded;
      }
    } catch (e) { /* stockage indisponible : on repart de l'état par défaut */ }
    return clone(DEFAULT_STATE);
  }

  // Retire la progression des modules qui ne font plus partie du catalogue
  function cleanOrphans(s) {
    if (!window.SY_DATA) return;
    const valid = {};
    window.SY_DATA.allModules().forEach(function (x) { valid[x.module.id] = true; });
    Object.keys(s.modules).forEach(function (id) { if (!valid[id]) delete s.modules[id]; });
    Object.keys(s.activity).forEach(function (k) {
      s.activity[k].modules = (s.activity[k].modules || []).filter(function (id) { return valid[id]; });
    });
  }

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function getState() { return state; }

  function setTheme(theme) { state.theme = theme; save(); }

  /** État d'un module (créé au premier appel). */
  function moduleState(id) {
    if (!state.modules[id]) {
      state.modules[id] = { reps: 0, validated: false, bestScore: 0, sessions: 0 };
    }
    return state.modules[id];
  }

  function isValidated(id) { return !!(state.modules[id] && state.modules[id].validated); }

  /** Modules validés = modules de la « routine quotidienne ». */
  function routineModuleIds() {
    return Object.keys(state.modules).filter(function (id) { return state.modules[id].validated; });
  }

  /** Clé de date locale YYYY-MM-DD. */
  function dateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function dayActivity(key) { return state.activity[key] || null; }

  /** Une journée est « faite » si au moins une session y a été enregistrée. */
  function dayDone(d) {
    const a = state.activity[dateKey(d)];
    return !!a && a.sessions > 0;
  }

  /** Enregistre la réussite d'une session sur le simulateur. */
  function recordSuccess(moduleId, result) {
    const m = moduleState(moduleId);
    m.sessions += 1;
    m.bestScore = Math.max(m.bestScore, result.precision);

    let validatedNow = false;
    const passed = result.precision >= MIN_PRECISION;
    if (passed && !m.validated) {
      m.reps = Math.min(REPS_TO_VALIDATE, m.reps + 1);
      if (m.reps >= REPS_TO_VALIDATE) { m.validated = true; validatedNow = true; }
    }

    // Activité du jour (alimente le tableau hebdomadaire et les séries)
    const key = dateKey(new Date());
    if (!state.activity[key]) state.activity[key] = { sessions: 0, modules: [] };
    state.activity[key].sessions += 1;
    if (state.activity[key].modules.indexOf(moduleId) === -1) {
      state.activity[key].modules.push(moduleId);
    }

    save();
    return { reps: m.reps, validated: m.validated, validatedNow: validatedNow, passed: passed };
  }

  /** Lundi → dimanche de la semaine courante. */
  function weekDays() {
    const now = new Date();
    const offset = (now.getDay() + 6) % 7; // lundi = 0
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      days.push({ date: d, key: dateKey(d), done: dayDone(d), isToday: dateKey(d) === dateKey(now) });
    }
    return days;
  }

  /** Série de jours consécutifs avec session (jour courant grace si pas encore fait). */
  function streak() {
    let count = 0;
    const d = new Date();
    if (!dayDone(d)) d.setDate(d.getDate() - 1); // le jour en cours est encore jouable
    while (dayDone(d)) {
      count += 1;
      d.setDate(d.getDate() - 1);
    }
    return count;
  }

  function totalSessions() {
    return Object.keys(state.activity).reduce(function (sum, k) {
      return sum + (state.activity[k].sessions || 0);
    }, 0);
  }

  function validatedCount() { return routineModuleIds().length; }

  /** Les modules de routine pas encore révisés aujourd'hui. */
  function dueToday() {
    const key = dateKey(new Date());
    const done = state.activity[key] ? state.activity[key].modules : [];
    return routineModuleIds().filter(function (id) { return done.indexOf(id) === -1; });
  }

  /* ---------- Badges ---------- */
  const BADGES = [
    { id: 'first-success', icon: '🎯', title: 'Premiers pas', description: 'Réussir votre première session sur un simulateur 3D.',
      test: function () { return totalSessions() > 0; } },
    { id: 'master-1', icon: '🥉', title: 'Première maîtrise', description: 'Valider un module complet (10/10).',
      test: function () { return validatedCount() >= 1; } },
    { id: 'perfect', icon: '💎', title: 'Sans faute', description: 'Obtenir 100 % de précision sur une session.',
      test: function () {
        return Object.keys(state.modules).some(function (id) { return state.modules[id].bestScore >= 100; });
      } },
    { id: 'streak-3', icon: '🔥', title: 'Série de 3 jours', description: 'Pratiquer 3 jours de suite.',
      test: function () { return streak() >= 3; } },
    { id: 'streak-7', icon: '👑', title: 'Semaine parfaite', description: 'Pratiquer 7 jours de suite.',
      test: function () { return streak() >= 7; } },
    { id: 'expert-3', icon: '🏆', title: 'Polyvalent', description: 'Valider 3 modules différents.',
      test: function () { return validatedCount() >= 3; } }
  ];

  /** Attribue les badges nouvellement débloqués ; retourne leur liste. */
  function checkBadges() {
    const earned = [];
    BADGES.forEach(function (b) {
      if (!state.badges[b.id] && b.test()) {
        state.badges[b.id] = new Date().toISOString();
        earned.push(b);
      }
    });
    if (earned.length) save();
    return earned;
  }

  function getBadges() { return BADGES; }
  function hasBadge(id) { return !!state.badges[id]; }

  return {
    KEY: KEY,
    MIN_PRECISION: MIN_PRECISION,
    REPS_TO_VALIDATE: REPS_TO_VALIDATE,
    HINTS_UNTIL: HINTS_UNTIL,
    getState: getState,
    setTheme: setTheme,
    moduleState: moduleState,
    isValidated: isValidated,
    routineModuleIds: routineModuleIds,
    recordSuccess: recordSuccess,
    weekDays: weekDays,
    dayDone: dayDone,
    dayActivity: dayActivity,
    dateKey: dateKey,
    streak: streak,
    totalSessions: totalSessions,
    validatedCount: validatedCount,
    dueToday: dueToday,
    getBadges: getBadges,
    hasBadge: hasBadge,
    checkBadges: checkBadges
  };
})();
