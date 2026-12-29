/* ============================================================
   Skill & You — Écran OS simulé (ES module)
   - Texture Canvas mise à jour en temps réel pour le moniteur 3D
   - Fenêtre plein écran « Zoom Écran » avec 4 onglets :
     BIOS/UEFI, Terminal Diag (commandes fonctionnelles),
     Ticketing / KB (brouillon GLPI/Jira), Cours dédié (PDF + checklist)
   ============================================================ */
import * as THREE from 'three';

export function createOSScreen(engine, scenario, callbacks) {
  const cb = callbacks || {};
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding;

  const TABS = [
    ['bios', 'BIOS / UEFI'],
    ['terminal', 'Terminal Diag'],
    ['ticket', 'Ticketing / KB'],
    ['cours', 'Cours dédié']
  ];

  const ui = {
    activeTab: 'bios',
    terminalLines: ['Skill&You Terminal Diag — tapez help pour la liste des commandes.'],
    checklist: loadChecklist()
  };

  const checklistKey = 'skillandyou.checklist.' + scenario.pdf;

  function loadChecklist() {
    try { return JSON.parse(localStorage.getItem(checklistKey)) || {}; } catch (e) { return {}; }
  }

  function saveChecklist() {
    try { localStorage.setItem(checklistKey, JSON.stringify(ui.checklist)); } catch (e) { /* ignore */ }
  }

  function changed() {
    renderTexture();
    if (cb.onChange) cb.onChange();
  }

  /* ---------- Texture du moniteur 3D ---------- */
  function renderTexture() {
    const g = ctx.createLinearGradient(0, 0, 0, 640);
    g.addColorStop(0, '#0b1026');
    g.addColorStop(1, '#101a33');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 640);

    // Barre de titre + onglets
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 1024, 56);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 22px Arial';
    ctx.fillText('Skill&You OS — ' + scenario.label, 20, 36);
    let x = 20;
    TABS.forEach(function (t) {
      const active = ui.activeTab === t[0];
      ctx.fillStyle = active ? '#4f46e5' : '#334155';
      ctx.fillRect(x, 66, 220, 40);
      ctx.fillStyle = active ? '#ffffff' : '#cbd5e1';
      ctx.font = '16px Arial';
      ctx.fillText(t[1], x + 12, 92);
      x += 232;
    });

    // Contenu simplifié par onglet
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '18px Arial';
    let y = 150;
    const line = function (text, color) {
      ctx.fillStyle = color || '#e2e8f0';
      ctx.fillText(text, 30, y);
      y += 34;
    };

    if (ui.activeTab === 'bios') {
      const bios = engine.getBiosInfo();
      line('BIOS / UEFI — ' + bios.version, '#818cf8');
      line('RAM détectée : ' + bios.ramGB + ' Go' + (bios.ramSeated ? '' : ' (contact incomplet)'));
      line('Stockage : ' + bios.storage);
      line('GPU : ' + bios.gpu);
      line('Ordre de boot : ' + bios.bootOrder);
      line('XMP : ' + (bios.xmp ? 'activé' : 'désactivé'));
    } else if (ui.activeTab === 'terminal') {
      line('Terminal Diag', '#818cf8');
      ui.terminalLines.slice(-9).forEach(function (l) { line(l); });
    } else if (ui.activeTab === 'ticket') {
      const draft = engine.getTicketDraft();
      line('Ticketing / KB — ' + draft.categorie, '#818cf8');
      line(draft.titre);
      line('Priorité : ' + draft.priorite);
      line(engine.state.ticketCreated ? 'Ticket GLPI créé ✓' : 'Brouillon — non créé');
    } else {
      const done = scenario.checklist.filter(function (c, i) { return ui.checklist[i]; }).length;
      line('Cours dédié', '#818cf8');
      line('PDF : ./cours/' + scenario.pdf);
      line('Notions clés : ' + done + '/' + scenario.checklist.length + ' validées');
    }

    // Barre de statut
    const status = engine.getStatus();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 596, 1024, 44);
    ctx.fillStyle = status.ok ? '#4ade80' : '#f87171';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('PC Status : ' + status.label + '  ·  CPU ' + Math.round(engine.state.cpu.tempC) + ' °C', 20, 625);
    texture.needsUpdate = true;
  }

  /* ---------- Fenêtre plein écran « Zoom Écran » ---------- */
  const overlay = document.createElement('div');
  overlay.className = 'os-overlay';
  overlay.hidden = true;
  overlay.innerHTML =
    '<div class="os-window">' +
      '<div class="os-titlebar">' +
        '<span class="os-title">🖥 Écran OS — ' + scenario.label + '</span>' +
        '<div class="os-tabs">' +
          TABS.map(function (t) {
            return '<button class="os-tab" data-ostab="' + t[0] + '">' + t[1] + '</button>';
          }).join('') +
        '</div>' +
        '<button class="os-close" title="Fermer le zoom">✕</button>' +
      '</div>' +
      '<div class="os-content"></div>' +
    '</div>';

  const content = overlay.querySelector('.os-content');

  function renderActiveTab() {
    overlay.querySelectorAll('[data-ostab]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-ostab') === ui.activeTab);
    });
    if (ui.activeTab === 'bios') renderBiosTab();
    else if (ui.activeTab === 'terminal') renderTerminalTab();
    else if (ui.activeTab === 'ticket') renderTicketTab();
    else renderCoursTab();
  }

  function renderBiosTab() {
    const bios = engine.getBiosInfo();
    content.innerHTML =
      '<h3>BIOS / UEFI</h3>' +
      '<table class="os-table">' +
        '<tr><td>Version</td><td>' + bios.version + '</td></tr>' +
        '<tr><td>RAM détectée</td><td>' + bios.ramGB + ' Go' + (bios.ramSeated ? '' : ' (contact incomplet)') + '</td></tr>' +
        '<tr><td>Stockage</td><td>' + bios.storage + '</td></tr>' +
        '<tr><td>GPU</td><td>' + bios.gpu + '</td></tr>' +
        '<tr><td>Alimentation</td><td>' + bios.psuWatts + ' W</td></tr>' +
      '</table>' +
      '<div class="os-field"><label>Ordre de boot</label>' +
        '<select id="os-boot-order">' +
          ['SSD 480Go', 'HDD 1To', 'Réseau PXE'].map(function (o) {
            return '<option' + (bios.bootOrder === o ? ' selected' : '') + '>' + o + '</option>';
          }).join('') +
        '</select></div>' +
      '<div class="os-field"><label><input type="checkbox" id="os-xmp"' + (bios.xmp ? ' checked' : '') + '> Activer le profil XMP</label></div>' +
      '<p class="os-hint" id="os-bios-msg"></p>';
    content.querySelector('#os-boot-order').addEventListener('change', function (e) {
      const r = engine.setBootOrder(e.target.value);
      content.querySelector('#os-bios-msg').textContent = r.message;
      changed();
    });
    content.querySelector('#os-xmp').addEventListener('change', function (e) {
      const r = engine.setXMP(e.target.checked);
      content.querySelector('#os-bios-msg').textContent = r.message;
      if (!r.ok) e.target.checked = false;
      changed();
    });
  }

  function renderTerminalTab() {
    content.innerHTML =
      '<h3>Terminal Diag</h3>' +
      '<pre class="os-terminal-output"></pre>' +
      '<form class="os-terminal-form">' +
        '<input id="os-terminal-input" type="text" autocomplete="off" placeholder="Tapez help, sysinfo, memtest, diskcheck, ipconfig, benchmark…" />' +
        '<button type="submit" class="btn btn-primary btn-sm">Exécuter</button>' +
      '</form>';
    const pre = content.querySelector('.os-terminal-output');
    pre.textContent = ui.terminalLines.join('\n');
    pre.scrollTop = pre.scrollHeight;
    content.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      const input = content.querySelector('#os-terminal-input');
      const cmd = input.value;
      if (!cmd.trim()) return;
      const result = engine.runCommand(cmd);
      if (result.clear) ui.terminalLines = [];
      else {
        ui.terminalLines.push('> ' + cmd);
        result.lines.forEach(function (l) { ui.terminalLines.push(l); });
      }
      input.value = '';
      pre.textContent = ui.terminalLines.join('\n');
      pre.scrollTop = pre.scrollHeight;
      if (cb.onCommand) cb.onCommand(cmd, result);
      changed();
    });
  }

  function renderTicketTab() {
    const draft = engine.getTicketDraft();
    content.innerHTML =
      '<h3>Ticketing / KB — brouillon GLPI / Jira</h3>' +
      '<table class="os-table">' +
        '<tr><td>Titre</td><td>' + draft.titre + '</td></tr>' +
        '<tr><td>Priorité</td><td>' + draft.priorite + '</td></tr>' +
        '<tr><td>Catégorie</td><td>' + draft.categorie + '</td></tr>' +
        '<tr><td>Codes POST</td><td>' + (draft.codesPost.join(' · ') || '—') + '</td></tr>' +
        '<tr><td>Commandes runoff</td><td>' + (draft.commandes.join(', ') || '—') + '</td></tr>' +
      '</table>' +
      '<div class="os-field"><label>Description du ticket</label>' +
        '<textarea id="os-ticket-desc" rows="5">' + draft.description + '</textarea></div>' +
      '<button id="os-ticket-create" class="btn btn-primary btn-sm">Créer le ticket GLPI</button>' +
      '<p class="os-hint" id="os-ticket-msg">' + (engine.state.ticketCreated ? 'Ticket déjà créé ✓' : '') + '</p>';
    content.querySelector('#os-ticket-create').addEventListener('click', function () {
      engine.state.ticketCreated = true;
      content.querySelector('#os-ticket-msg').textContent = 'Ticket GLPI créé ✓ — lié à la panne observée.';
      changed();
    });
  }

  function renderCoursTab() {
    content.innerHTML =
      '<h3>Cours dédié</h3>' +
      '<p><a class="btn btn-primary btn-sm" href="./cours/' + scenario.pdf + '" target="_blank" rel="noopener">📄 Ouvrir le cours PDF (' + scenario.pdf + ')</a></p>' +
      '<h4>Checklist des notions clés</h4>' +
      '<div class="os-checklist">' +
        scenario.checklist.map(function (c, i) {
          return '<label><input type="checkbox" data-notion="' + i + '"' + (ui.checklist[i] ? ' checked' : '') + '> ' + c + '</label>';
        }).join('') +
      '</div>';
    content.querySelectorAll('[data-notion]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        ui.checklist[cb.getAttribute('data-notion')] = cb.checked;
        saveChecklist();
        changed();
      });
    });
  }

  overlay.querySelector('.os-close').addEventListener('click', function () { closeFullscreen(); });
  overlay.querySelectorAll('[data-ostab]').forEach(function (b) {
    b.addEventListener('click', function () {
      ui.activeTab = b.getAttribute('data-ostab');
      renderActiveTab();
      renderTexture();
    });
  });

  function openFullscreen() {
    overlay.hidden = false;
    renderActiveTab();
    renderTexture();
  }

  function closeFullscreen() { overlay.hidden = true; }

  renderTexture();

  return {
    texture: texture,
    overlay: overlay,
    renderTexture: renderTexture,
    openFullscreen: openFullscreen,
    closeFullscreen: closeFullscreen,
    isFullscreenOpen: function () { return !overlay.hidden; },
    getActiveTab: function () { return ui.activeTab; },
    setActiveTab: function (tab) { ui.activeTab = tab; renderActiveTab(); renderTexture(); },
    destroy: function () {
      overlay.remove();
      texture.dispose();
    }
  };
}
