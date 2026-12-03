/* AAI-E-MC2-S01-COMM01 · Peer Exchange - Choose Your Arena
   Guided buddy-pair activity. English only. Nothing is saved or sent anywhere.
   Mapped criteria: PC 1.1 to 1.4, PC 2.1 to 2.5 (metadata only). */
(function () {
  'use strict';

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function wc(s) { return (s || '').trim().split(/\s+/).filter(Boolean).length; }
  function looksPrivate(s) {
    return /\d[\d\s-]{5,}\d/.test(s) || /@/.test(s) || /password|passcode|\botp\b|aadhaar|aadhar|account number|\bpan card\b/i.test(s);
  }
  function today() { try { return new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return new Date().toDateString(); } }

  /* ---------- state: only what the activity needs. No names. ---------- */
  var S = {
    role: '', ticks: [false, false, false], arena: '',
    mine: [{ task: '', lv: '', why: '', src: '' }, { task: '', lv: '', why: '', src: '' }],
    before: '',
    partner: [{ task: '', lv: '', why: '' }, { task: '', lv: '', why: '' }],
    heard: ['', ''],
    fb: { pick: '', ev: '', rub: ['', '', '', ''], strength: '', risk: '', change: '' },
    hear: { strength: '', risk: '', change: '' },
    resp: { act: '', why: '' },
    after: '', changed: '', checked: false,
    fac: [false, false, false, false], facNote: ''
  };
  function get(path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, S); }
  function set(path, v) {
    var ks = path.split('.'), o = S;
    for (var i = 0; i < ks.length - 1; i++) { o = o[ks[i]]; }
    o[ks[ks.length - 1]] = v;
  }

  /* ---------- option sets ---------- */
  var LV = [['1', '1 · AI may help', 'assets/icons/level-1.svg'], ['2', '2 · Check closely', 'assets/icons/level-2.svg'], ['3', '3 · No AI', 'assets/icons/level-3.svg']];
  var LVNAME = { '1': 'Level 1 (AI may help)', '2': 'Level 2 (AI helps, I check closely)', '3': 'Level 3 (do not use AI)' };
  var SRC = [['own', 'My own notes'], ['official', 'Official source'], ['person', 'Authorised person']];
  var SRCNAME = { own: 'My own notes', official: 'Official source', person: 'Authorised person' };
  var YN = [['yes', 'Yes'], ['partly', 'Partly'], ['not', 'Not yet']];
  var YNNAME = { yes: 'Yes', partly: 'Partly', not: 'Not yet' };
  var ARENAS = [['work', 'Work or trade', 'assets/icons/arena-work.svg'], ['study', 'Study', 'assets/icons/arena-study.svg'], ['life', 'Life admin', 'assets/icons/arena-life.svg']];
  var ARENANAME = { work: 'Work or trade', study: 'Study', life: 'Life admin' };
  var EVNAME = { cost: 'Error cost', source: 'Source', authority: 'Authority' };
  var RUB = ['The level fits what a mistake could cost.', 'A source or a person to check with is named.', 'The arena is specific enough to repeat.', 'The human judgement that stays with the owner is named.'];
  var FRAME = {
    dis: 'I see this differently. I chose Level __ for this task because __. What do you think?',
    ans: 'Thank you. I accept / I will change / I keep my choice, because __.'
  };

  /* ---------- templates ---------- */
  function pg(path, opts) {
    return '<div class="pg" data-k="' + path + '" role="group">' + opts.map(function (o) {
      return '<button type="button" class="pgb" data-v="' + o[0] + '">' + (o[2] ? '<img src="' + o[2] + '" alt="">' : '') + '<span>' + o[1] + '</span></button>';
    }).join('') + '</div>';
  }
  var TPL = {
    arena: function (el) { return pg(el.getAttribute('data-k'), ARENAS); },
    mine: function (el) {
      var i = +el.getAttribute('data-i'), n = i + 1;
      return '<div class="tcard"><div class="tcap">Task ' + n + '</div>' +
        '<label class="fld"><span class="lab">The task</span><input class="pe-t" type="text" maxlength="120" data-k="mine.' + i + '.task" placeholder="One task you repeat, in a few words"></label>' +
        '<div class="fld"><span class="lab">How much may AI help?</span>' + pg('mine.' + i + '.lv', LV) + '</div>' +
        '<label class="fld"><span class="lab">Why?</span><input class="pe-t" type="text" maxlength="160" data-k="mine.' + i + '.why" placeholder="One short reason"></label>' +
        '<div class="fld"><span class="lab">I will check it with</span>' + pg('mine.' + i + '.src', SRC) + '</div></div>';
    },
    partner: function (el) {
      var i = +el.getAttribute('data-i'), n = i + 1;
      return '<div class="tcard"><div class="tcap">Partner task ' + n + '</div>' +
        '<label class="fld"><span class="lab">Their task, in a few words</span><input class="pe-t" type="text" maxlength="120" data-k="partner.' + i + '.task" placeholder="What you heard"></label>' +
        '<div class="fld"><span class="lab">My level for this task</span>' + pg('partner.' + i + '.lv', LV) + '</div>' +
        '<label class="fld"><span class="lab">My reason</span><input class="pe-t" type="text" maxlength="160" data-k="partner.' + i + '.why" placeholder="One short reason"></label></div>';
    },
    cmp: function (el) {
      var i = +el.getAttribute('data-i'), n = i + 1;
      return '<div class="tcard"><div class="tcap">Task ' + n + ' · <span data-bind="partner.' + i + '.task" class="clip"></span></div>' +
        '<div class="fld"><span class="lab">The level my partner said</span>' + pg('heard.' + i, LV) + '</div>' +
        '<p class="cmp-res" data-cmp="' + i + '"></p></div>';
    },
    rub: function (el) {
      var i = +el.getAttribute('data-i');
      return '<div class="rub-row"><span class="rub-q">' + RUB[i] + '</span>' + pg('fb.rub.' + i, YN) + '</div>';
    }
  };
  function build() {
    $$('[data-tpl]').forEach(function (el) {
      var html = TPL[el.getAttribute('data-tpl')](el);
      var d = document.createElement('div'); d.innerHTML = html;
      el.parentNode.replaceChild(d.firstChild, el);
    });
  }

  /* ---------- sync state <-> screen ---------- */
  function sync() {
    $$('[data-k]').forEach(function (el) {
      var v = get(el.getAttribute('data-k'));
      if (el.classList.contains('pg')) {
        $$('.pgb', el).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === String(v))); });
      } else if (el.type === 'checkbox') { el.checked = !!v; }
      else if (el.value !== v) { el.value = v == null ? '' : v; }
    });
    $$('[data-bind]').forEach(function (el) {
      var p = el.getAttribute('data-bind');
      if (p === 'round') { el.textContent = roundLabel(); return; }
      var v = get(p);
      var m = /^partner\.(\d)\.task$/.exec(p);
      el.textContent = v ? v : (m ? 'Task ' + (+m[1] + 1) : '');
    });
    $$('[data-cmp]').forEach(function (el) {
      var i = +el.getAttribute('data-cmp'), mine = S.partner[i].lv, said = S.heard[i];
      if (!mine || !said) { el.textContent = ''; el.className = 'cmp-res'; return; }
      var same = mine === said;
      el.className = 'cmp-res ' + (same ? 'same' : 'diff');
      el.textContent = same ? 'Same level. Say why you each chose it.' : 'Different levels. Ask your partner why. This is worth a check.';
    });
  }

  /* ---------- pages, order, rotation ---------- */
  var BASE = ['cover', 'pair', 'tasks', 'observe', 'compare', 'give', 'hear', 'respond', 'revise', 'close', 'done'];
  var order = BASE.slice(), idx = 0;
  var pages = {};
  $$('.page').forEach(function (p) { pages[p.getAttribute('data-id')] = p; });
  function setOrder() {
    order = BASE.slice();
    if (S.role === 'B') { var a = order.indexOf('give'), b = order.indexOf('hear'); order[a] = 'hear'; order[b] = 'give'; }
  }
  function roundLabel() {
    var id = order[idx], a = order.indexOf('give'), b = order.indexOf('hear'), first = Math.min(a, b);
    var n = order.indexOf(id) === first ? 1 : 2;
    return 'Round ' + n + ' of 2 · ' + (id === 'give' ? 'You give feedback' : 'You listen');
  }

  /* ---------- gates ---------- */
  function noNew(after, before) {
    var b = {}; (before.toLowerCase().match(/\S+/g) || []).forEach(function (w) { b[w] = 1; });
    return (after.toLowerCase().match(/\S+/g) || []).filter(function (w) { return !b[w]; }).length;
  }
  var GATE = {
    cover: function () { return null; },
    pair: function () {
      if (!S.role) { return 'Choose Partner A or Partner B.'; }
      if (!S.ticks.every(Boolean)) { return 'Tick all three boxes to go on.'; }
      return null;
    },
    tasks: function () {
      if (!S.arena) { return 'Choose your arena.'; }
      for (var i = 0; i < 2; i++) {
        var m = S.mine[i], n = i + 1;
        if (wc(m.task) < 2) { return 'Write task ' + n + ' in a few words.'; }
        if (!m.lv) { return 'Choose a level for task ' + n + '.'; }
        if (wc(m.why) < 3) { return 'Write a reason for task ' + n + ' (at least 3 words).'; }
        if (!m.src) { return 'Choose who you will check task ' + n + ' with.'; }
      }
      if (wc(S.before) < 6) { return 'Say why this arena, and what judgement stays with you (at least 6 words).'; }
      return null;
    },
    observe: function () {
      for (var i = 0; i < 2; i++) {
        var p = S.partner[i], n = i + 1;
        if (wc(p.task) < 2) { return 'Write partner task ' + n + ' in a few words.'; }
        if (!p.lv) { return 'Choose your level for partner task ' + n + '.'; }
        if (wc(p.why) < 3) { return 'Write your reason for partner task ' + n + ' (at least 3 words).'; }
      }
      return null;
    },
    compare: function () {
      if (!S.heard[0] || !S.heard[1]) { return 'Tap the level your partner said, for both tasks.'; }
      return null;
    },
    give: function () {
      var f = S.fb;
      if (f.pick === '') { return 'Choose which task you challenge.'; }
      if (!f.ev) { return 'Choose your evidence: error cost, source or authority.'; }
      if (f.rub.some(function (r) { return !r; })) { return 'Answer all four rubric lines.'; }
      if (wc(f.strength) < 4) { return 'Write one strength (at least 4 words).'; }
      if (wc(f.risk) < 4) { return 'Write one risk (at least 4 words).'; }
      if (wc(f.change) < 4) { return 'Write one change to try (at least 4 words).'; }
      if (/__/.test(f.strength + f.risk + f.change)) { return 'Fill in the blanks (__) in your feedback.'; }
      return null;
    },
    hear: function () {
      var h = S.hear;
      if (wc(h.strength) < 3 || wc(h.risk) < 3 || wc(h.change) < 3) { return 'Write the strength, the risk and the change you heard (at least 3 words each).'; }
      return null;
    },
    respond: function () {
      if (!S.resp.act) { return 'Choose accept, reject or modify.'; }
      if (wc(S.resp.why) < 5) { return 'Write your reason (at least 5 words).'; }
      if (/__/.test(S.resp.why)) { return 'Fill in the blanks (__) in your reason.'; }
      return null;
    },
    revise: function () {
      if (wc(S.after) < 6) { return 'Write your new reason (at least 6 words).'; }
      if (noNew(S.after, S.before) < 3) { return 'Your new reason needs at least 3 words that are not in the first one.'; }
      if (wc(S.changed) < 4) { return 'Say what you changed, and why (at least 4 words).'; }
      return null;
    },
    close: function () { return S.checked ? null : 'Read your record, then tick the box.'; },
    done: function () { return null; }
  };
  function privateFlag(page) {
    var bad = null;
    $$('.pe-t', page).forEach(function (el) {
      var flag = looksPrivate(el.value);
      el.classList.toggle('is-flag', flag);
      var nx = el.nextElementSibling;
      if (flag && !(nx && nx.classList.contains('flagline'))) {
        var d = document.createElement('div'); d.className = 'flagline';
        d.textContent = 'This looks like a private detail. Remove it, or use a made-up one.';
        el.parentNode.insertBefore(d, el.nextSibling);
      } else if (!flag && nx && nx.classList.contains('flagline')) { nx.parentNode.removeChild(nx); }
      if (flag && !bad) { bad = el; }
    });
    return bad;
  }
  function problem() {
    var page = pages[order[idx]];
    if (privateFlag(page)) { return 'Remove the private detail first. Use made-up details only.'; }
    return GATE[order[idx]]();
  }
  function updateGate(shake) {
    var m = problem(), g = $('gate'), nx = $('next');
    g.textContent = m || '';
    g.classList.toggle('is-bad', !!m && !!shake);
    nx.setAttribute('aria-disabled', m ? 'true' : 'false');
    if (shake && m) { g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); }
    return m;
  }

  /* ---------- timer ---------- */
  var T = { left: 0, run: false, h: null, btn: null };
  function fmtTime(s) { var m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
  function stopTimer() { clearInterval(T.h); T.h = null; T.run = false; }
  function drawTimer() {
    if (!T.btn) { return; }
    T.btn.classList.toggle('is-up', T.left <= 0);
    T.btn.textContent = T.left <= 0 ? 'Time is up. Wrap up.' : (T.run ? 'Pause ' + fmtTime(T.left) : (T.left === T.total ? 'Start timer ' + fmtTime(T.left) : 'Resume ' + fmtTime(T.left)));
  }
  function setupTimer(page) {
    stopTimer();
    $$('.pe-timer').forEach(function (b) { b.parentNode.removeChild(b); });
    var min = parseInt(page.getAttribute('data-min'), 10);
    T.btn = null;
    if (!min) { return; }
    var eb = $$('.saa-eyebrow', page)[0];
    if (!eb) { return; }
    var b = document.createElement('button'); b.type = 'button'; b.className = 'pe-timer';
    eb.appendChild(b); T.btn = b; T.total = T.left = min * 60;
    b.addEventListener('click', function () {
      if (T.left <= 0) { return; }
      if (T.run) { stopTimer(); } else {
        T.run = true;
        T.h = setInterval(function () { T.left--; if (T.left <= 0) { T.left = 0; stopTimer(); } drawTimer(); }, 1000);
      }
      drawTimer();
    });
    drawTimer();
  }

  /* ---------- show a page ---------- */
  var dotsEl = $('dots');
  function buildDots() { dotsEl.innerHTML = ''; order.forEach(function () { dotsEl.appendChild(document.createElement('span')); }); }
  function show(i) {
    idx = Math.max(0, Math.min(order.length - 1, i));
    Object.keys(pages).forEach(function (k) { pages[k].hidden = true; });
    var id = order[idx], page = pages[id];
    page.hidden = false;
    sync(); setupTimer(page);
    $$('span', dotsEl).forEach(function (d, k) { d.className = k < idx ? 'is-done' : (k === idx ? 'is-current' : ''); });
    $('count').textContent = (idx + 1) + ' / ' + order.length;
    $('back').style.visibility = idx === 0 ? 'hidden' : 'visible';
    var nx = $('next');
    nx.style.display = id === 'done' ? 'none' : '';
    nx.textContent = id === 'cover' ? 'Start' : (id === 'close' ? 'Finish' : 'Next');
    $('stage').scrollTop = 0;
    updateGate(false);
  }
  function next() { if (updateGate(true)) { focusFirstBad(); return; } show(idx + 1); }
  function focusFirstBad() {
    var page = pages[order[idx]], f = $$('.is-flag', page)[0];
    if (f) { f.focus(); }
  }

  /* ---------- evidence file ---------- */
  function lines() {
    var o = [];
    o.push('Peer Exchange · Choose Your Arena');
    o.push('Schema: AAI-E-MC2-S01-COMM01');
    o.push('Mapped criteria: PC 1.1 to 1.4, PC 2.1 to 2.5');
    o.push('Date: ' + today());
    o.push('Role: Partner ' + (S.role || '-') + '   Arena: ' + (ARENANAME[S.arena] || '-'));
    o.push('');
    o.push('MY TASK MAP (before the exchange)');
    S.mine.forEach(function (m, i) { o.push('Task ' + (i + 1) + ': ' + m.task + ' | ' + (LVNAME[m.lv] || '-') + ' | Why: ' + m.why + ' | Check with: ' + (SRCNAME[m.src] || '-')); });
    o.push('Arena reason (before): ' + S.before);
    o.push('');
    o.push("MY CLASSIFICATION OF MY PARTNER'S TASKS");
    S.partner.forEach(function (p, i) {
      var said = S.heard[i], res = !said ? '-' : (said === p.lv ? 'same level' : 'different level');
      o.push('Partner task ' + (i + 1) + ': ' + p.task + ' | My level: ' + (LVNAME[p.lv] || '-') + ' | Why: ' + p.why + ' | Partner said: ' + (LVNAME[said] || '-') + ' (' + res + ')');
    });
    o.push('');
    o.push('FEEDBACK I GAVE');
    var pk = S.fb.pick === '' ? null : +S.fb.pick;
    o.push('Challenged: ' + (pk === null ? '-' : 'Partner task ' + (pk + 1) + ' (' + S.partner[pk].task + ')') + ' | Evidence: ' + (EVNAME[S.fb.ev] || '-'));
    RUB.forEach(function (r, i) { o.push('  ' + (i + 1) + '. ' + r + ' ' + (YNNAME[S.fb.rub[i]] || '-')); });
    o.push('Strength: ' + S.fb.strength);
    o.push('Risk: ' + S.fb.risk);
    o.push('Change to try: ' + S.fb.change);
    o.push('');
    o.push('FEEDBACK I RECEIVED (in my words)');
    o.push('Strength: ' + S.hear.strength);
    o.push('Risk: ' + S.hear.risk);
    o.push('Change: ' + S.hear.change);
    o.push('My response: ' + ({ accept: 'Accept', reject: 'Reject', modify: 'Modify' }[S.resp.act] || '-') + ' | Reason: ' + S.resp.why);
    o.push('');
    o.push('MY REVISION');
    o.push('Before: ' + S.before);
    o.push('After: ' + S.after);
    o.push('What I changed, and why: ' + S.changed);
    o.push('');
    o.push('FACILITATOR CLOSE-OUT');
    ['Both partners spoke, reviewed and revised.', 'Both gave one strength, one risk and one change.', 'No private details were seen or shared.', 'Each learner kept a before-and-after record.'].forEach(function (t, i) {
      o.push((S.fac[i] ? '[x] ' : '[ ] ') + t);
    });
    if (S.facNote) { o.push('Note: ' + S.facNote); }
    o.push('');
    o.push('This record has no names. Do not add private details before you share it.');
    return o;
  }
  function recordText() { return lines().join('\r\n'); }
  function download() {
    var blob = new Blob(['﻿' + recordText()], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'peer-exchange-record-partner-' + (S.role || 'x') + '.txt';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); document.body.removeChild(a); }, 500);
  }
  function copyRecord() {
    var t = recordText(), msg = $('cp-msg');
    function done(ok) { msg.textContent = ok ? 'Copied.' : 'Copy did not work. Use Download.'; }
    function fallback() {
      try {
        var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); document.body.removeChild(ta); done(ok);
      } catch (e) { done(false); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(function () { done(true); }, fallback); } else { fallback(); }
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.pgb');
    if (b) {
      var g = b.closest('.pg'), path = g.getAttribute('data-k'), v = b.getAttribute('data-v');
      set(path, v);
      if (path === 'role') { setOrder(); buildDots(); show(idx); return; }
      sync(); updateGate(false); return;
    }
    var ins = e.target.closest && e.target.closest('[data-ins]');
    if (ins) {
      var into = ins.getAttribute('data-into'), cur = get(into) || '', add = FRAME[ins.getAttribute('data-ins')];
      if (cur.indexOf(add) < 0) { set(into, cur ? cur + ' ' + add : add); }
      sync(); updateGate(false);
      var el = document.querySelector('[data-k="' + into + '"]'); if (el) { el.focus(); }
    }
  });
  document.addEventListener('input', function (e) {
    var el = e.target, k = el.getAttribute && el.getAttribute('data-k');
    if (!k || el.type === 'checkbox') { return; }
    set(k, el.value); dirty = true; updateGate(false);
  });
  document.addEventListener('change', function (e) {
    var el = e.target, k = el.getAttribute && el.getAttribute('data-k');
    if (!k || el.type !== 'checkbox') { return; }
    set(k, el.checked); updateGate(false);
  });
  var dirty = false;
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  $('next').addEventListener('click', next);
  $('back').addEventListener('click', function () { show(idx - 1); });
  $('dl').addEventListener('click', download);
  $('dl2').addEventListener('click', download);
  $('cp').addEventListener('click', copyRecord);

  /* ---------- start ---------- */
  build();
  setOrder(); buildDots(); show(0);

  /* test hook: reads state only */
  window.__pe = { state: function () { return JSON.parse(JSON.stringify({ S: S, page: order[idx], order: order })); } };
})();
