'use strict';
// Save backup: download or copy the save, and load it again in any browser.
const BACKUP_NUDGE = 4000; // steps between reminders to back up

function backupText(save) { return JSON.stringify({ app: 'mythcode', kind: 'save', v: 1, date: new Date().toISOString(), save }); }

// reads a backup made by backupText. Returns { save, date } or { err }.
function readBackup(text) {
  const bad = err => ({ err });
  let d; try { d = JSON.parse(String(text).trim()); } catch (e) { return bad("That isn't a complete Mythcode backup. Check that you have the whole file or all of the text."); }
  if (!d || d.app !== 'mythcode' || d.kind !== 'save' || !d.save) return bad("That isn't a Mythcode backup.");
  if (d.v !== 1) return bad('That backup was made by a newer version of the game. Reload the page and try again.');
  const s = d.save, isObj = o => !!o && typeof o === 'object' && !Array.isArray(o),
    int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  // a creature this game can't show would crash it, so that fails the whole backup; smaller problems are repaired
  const okC = c => isObj(c) && typeof c.id === 'string' && !!(sp(c.id) || {}).base && int(c.lvl, 1, 100) && Array.isArray(c.moves) && c.moves.length > 0 && c.moves.every(m => Object.hasOwn(MOVES, m));
  if (!isObj(s) || !Object.hasOwn(MAPS, s.map) || !Array.isArray(s.team) || !Array.isArray(s.cloud) || s.team.length > 6 || ![...s.team, ...s.cloud].every(okC)) return bad('That backup is damaged, so it was not loaded.');
  for (const c of [...s.team, ...s.cloud]) {
    if (!Number.isFinite(c.hp)) c.hp = stats(c).hp;
    if (!Number.isFinite(c.exp)) c.exp = expFor(c.lvl);
    if (c.held && !Object.hasOwn(ITEMS, c.held)) delete c.held;
    if (c.status && !Object.hasOwn(STATUS, c.status)) cure(c);
  }
  const fresh = newState();
  for (const k of Object.keys(fresh)) if (s[k] === null || typeof s[k] !== typeof fresh[k] || Array.isArray(s[k]) !== Array.isArray(fresh[k])) delete s[k];
  Object.assign(fresh, s);
  const inMap = p => Object.hasOwn(MAPS, p.map) && int(p.y, 0, MAPS[p.map].rows.length - 1) && int(p.x, 0, MAPS[p.map].rows[p.y].length - 1);
  if (!inMap(fresh.respawn)) fresh.respawn = newState().respawn;
  if (!inMap(fresh)) Object.assign(fresh, fresh.respawn);
  // items this version doesn't know are dropped (scripts are rebuilt from s.scripts)
  for (const k of Object.keys(fresh.bag)) if (!Number.isFinite(fresh.bag[k]) || (!Object.hasOwn(ITEMS, k) && !k.startsWith('scr_'))) delete fresh.bag[k];
  return { save: fresh, date: d.date };
}
function describeSave(s) {
  const top = s.team.reduce((m, c) => Math.max(m, c.lvl), 0);
  return `${s.name || 'Unnamed Netwalker'} · ${s.team.length ? `team of ${s.team.length}, top Lv${top}` : 'no team yet'} · ${Object.values(s.caught).filter(Boolean).length} bound · ${MAPS[s.map].name}`;
}
// a line to add after saving, once in a while
function backupNudge() {
  const S = G.state, n = S.steps || 0;
  if (n - (S.backupAt || 0) < BACKUP_NUDGE) return '';
  S.backupAt = n;
  return "You haven't backed up in a while. You can do it from SETTINGS in the menu.";
}

// The backup window is real HTML: browsers only allow downloads, file pickers and copying from a real click or key press.
// save: what to back up (or null). load: true to offer loading. Resolves with a loaded save, or null.
function backupDialog({ save, load }) {
  return new Promise(resolve => {
    const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
    const dlg = el('dialog', { id: 'backup' }); dlg.setAttribute('aria-labelledby', 'backup-h');
    const msg = el('p', { className: 'msg' }); msg.setAttribute('role', 'status');
    const say = (t, err) => { msg.textContent = t; msg.classList.toggle('err', !!err); };
    let result = null;
    const done = () => { dlg.close(); };
    dlg.append(el('h2', { id: 'backup-h', textContent: save ? 'Save backup' : 'Load a backup' }));
    if (save) {
      const mark = () => { save.backupAt = save.steps || 0; };
      const down = el('button', { textContent: 'Download file', className: 'main' });
      down.onclick = () => {
        mark();
        const url = URL.createObjectURL(new Blob([backupText(save)], { type: 'application/json' }));
        const a = el('a', { href: url, download: `mythcode-backup-${new Date().toLocaleDateString('sv')}.json` });
        dlg.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
        say('Backup file made. Look in your downloads. If nothing arrived, use Copy as text.');
      };
      const copy = el('button', { textContent: 'Copy as text' });
      copy.onclick = async () => {
        mark(); const text = backupText(save); let ok = false;
        try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
          const t = el('textarea', { value: text, readOnly: true }); dlg.append(t); t.select();
          try { ok = document.execCommand('copy'); } catch (e2) { /* blocked too */ } t.remove(); copy.focus();
        }
        say(ok ? 'Copied. Paste it somewhere safe, such as a note to yourself.' : "This browser blocked copying. Try Download file.", !ok);
      };
      dlg.append(el('p', { textContent: 'Your save lives only in this browser. Keep a copy, or use it to carry on playing on another device.' }),
        el('p', { className: 'who', textContent: describeSave(save) }), el('div', { className: 'row' }, down, copy));
    }
    if (load) {
      const file = el('input', { type: 'file', accept: '.json,application/json,text/plain', hidden: true });
      const choose = el('button', { textContent: 'Choose backup file', className: save ? '' : 'main' });
      const area = el('textarea', { rows: 2, placeholder: 'or paste backup text here', spellcheck: false }); area.setAttribute('aria-label', 'Backup text');
      const sec = el('div', { className: 'load' }), confirm = el('div', { className: 'confirm', hidden: true });
      const check = text => {
        const r = readBackup(text);
        if (r.err) { say(r.err, true); return; }
        say(''); sec.hidden = true; confirm.hidden = false;
        const when = new Date(r.date), use = el('button', { textContent: save ? 'Replace my save' : 'Load this save', className: 'main' }), no = el('button', { textContent: 'Cancel' });
        use.onclick = () => { result = r.save; done(); };
        no.onclick = () => { confirm.hidden = true; sec.hidden = false; area.value = ''; choose.focus(); };
        confirm.replaceChildren(el('p', { textContent: `Backup${isNaN(when) ? '' : ' from ' + when.toLocaleString()}:` }), el('p', { className: 'who', textContent: describeSave(r.save) }),
          ...(save ? [el('p', { className: 'err', textContent: 'Loading it erases the save you have in this browser now:' }), el('p', { className: 'who', textContent: describeSave(save) })] : []),
          el('div', { className: 'row' }, use, no));
        no.focus();
      };
      choose.onclick = () => file.click();
      file.onchange = async () => { const f = file.files[0]; file.value = ''; if (!f) return; if (f.size > 5e6) { say("That isn't a Mythcode backup.", true); return; } try { check(await f.text()); } catch (e) { say("That file couldn't be read.", true); } };
      area.oninput = () => { if (area.value.trim()) check(area.value); else say(''); };
      if (save) sec.append(el('h3', { textContent: 'Load a backup' }));
      sec.append(el('div', { className: 'row' }, choose, file), area); dlg.append(sec, confirm);
    }
    const close = el('button', { textContent: 'Close', className: 'close' }); close.onclick = done;
    dlg.append(msg, close);
    // keys belong to the window while it is open, not to the game
    for (const t of ['keydown', 'keyup', 'paste']) dlg.addEventListener(t, e => e.stopPropagation());
    dlg.addEventListener('close', () => { dlg.remove(); Input.held = {}; Input.clear(); resolve(result); });
    Input.held = {}; document.body.append(dlg); dlg.showModal();
  });
}
// title screen: back up or load. Returns the save to continue with, or undefined if nothing changed.
async function titleBackup(save) {
  const r = await backupDialog({ save, load: true });
  if (r) { r.backupAt = r.steps || 0; writeSave(r); return r; }
  if (save) writeSave(save); // remembers when the backup was made
}
