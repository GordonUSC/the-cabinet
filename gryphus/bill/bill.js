/* GATES: content waiting on Gordon's go. All false = none of it is fetched or shown.
   Flip one to true AND deploy bill/gates.js with it. */
const GATES = { lineup2027: false, saKickoff: false, mayfield: false };
/* Gryphus 2027, direction B "The Bill". Everything here enhances markup that already reads without script. */
const startBill = () => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
  };
  let toastTimer;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2400); }

  /* one sound at a time: the mood player (real 2026 Gryphus artists), a listening room player, the after-hours player */
  function hush(except) {
    if (except !== 'mood') mood.stop();
    if (except !== 'room') room.stop();
    if (except !== 'night') night.stop();
  }


  /* ---------- hear the mood: only real music by Gryphus 2026 artists, via each artist's official Spotify player ---------- */
  const mood = (() => {
    const box = $('[data-realmood]');
    if (!box) return { stop() {} };
    const play = $('[data-rm-play]', box), next = $('[data-rm-next]', box), now = $('[data-rm-now]', box), slot = $('[data-rm-slot]', box);
    const artists = $$('.note[data-spotify]').map(n => ({ id: n.dataset.spotify, name: $('h3', n).textContent.trim() }));
    let i = artists.length ? Math.floor(Math.random() * artists.length) : 0;
    function stop() { if (slot.firstChild) { slot.replaceChildren(); next.hidden = true; play.textContent = '\u25B6 Hear the mood'; } }
    function embed() {
      const a = artists[i]; if (!a) return;
      hush('mood');
      const f = document.createElement('iframe');
      f.src = 'https://open.spotify.com/embed/artist/' + a.id + '?theme=0';
      f.title = a.name + ' on Spotify'; f.loading = 'lazy';
      f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      slot.replaceChildren(f);
      now.textContent = 'Now: ' + a.name + ', Gryphus 2026. Press play in the player.';
      next.hidden = false; play.textContent = '\u25A0 Stop';
    }
    play.addEventListener('click', e => { e.preventDefault(); if (slot.firstChild) { stop(); now.textContent = 'Stopped.'; } else embed(); });
    next.addEventListener('click', () => { i = (i + 1) % artists.length; embed(); });
    return { stop };
  })();

  /* ---------- the listening room ---------- */
  const room = (() => {
    const liner = $('#liner');
    const notes = $$('.note', liner);
    const acts = $$('.act[data-artist]');
    let current = null, frame = null, hint = null;
    notes.forEach(n => {
      const slot = document.createElement('div');
      slot.className = 'player';
      n.append(slot);
    });
    function placeholder(note) {
      const slot = $('.player', note);
      const id = note.dataset.spotify;
      const name = $('h3', note).textContent;
      slot.innerHTML = id
        ? `<button class="load" type="button"><span aria-hidden="true">▶</span><span>Listen to ${name}<small>Open the Spotify player here</small></span></button><p class="fine">Spotify loads only when you choose to listen. Nothing plays by itself.</p><p class="status" role="status"></p>`
        : '<p class="fine">Part of the 2026 story. A verified music link is still to come.</p>';
    }
    function stop(msg) {
      clearTimeout(hint);
      if (frame) { frame.remove(); frame = null; if (current) { placeholder(current); if (msg) $('.status', current).textContent = msg; } }
    }
    function select(id, focus) {
      const note = notes.find(n => n.dataset.id === id) || notes[1];
      stop();
      notes.forEach(n => n.classList.toggle('on', n === note));
      acts.forEach(a => a.setAttribute('aria-current', String(a.dataset.artist === note.dataset.id)));
      current = note;
      placeholder(note);
      if (focus) note.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'nearest' });
    }
    function load() {
      if (!current || !current.dataset.spotify) return;
      hush('room');
      const slot = $('.player', current);
      const name = $('h3', current).textContent;
      slot.innerHTML = '<div class="bar"><span>Spotify · artist catalog</span><button type="button" class="close">Close + stop</button></div><p class="status" role="status">Choose a track in the player. Nothing plays automatically.</p>';
      frame = document.createElement('iframe');
      frame.title = name + ' on Spotify';
      frame.src = 'https://open.spotify.com/embed/artist/' + current.dataset.spotify + '?theme=0';
      frame.height = '352';
      frame.loading = 'lazy';
      frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      slot.insertBefore(frame, slot.lastChild);
      const keep = current;
      hint = setTimeout(() => { if (frame && current === keep) $('.status', keep).textContent = 'If the player is unavailable, use Open in Spotify.'; }, 10000);
    }
    acts.forEach(a => a.addEventListener('click', e => { e.preventDefault(); select(a.dataset.artist, true); }));
    acts.forEach(a => { const n = a.querySelector('.n'), tm = a.querySelector('.t'), d = a.closest('.day'); const day = d && d.querySelector('h3') ? d.querySelector('h3').childNodes[0].textContent.trim() : ''; if (n) a.setAttribute('aria-label', n.textContent + (day ? ', ' + day : '') + (tm ? ' ' + tm.textContent : '')); });
    liner.addEventListener('click', e => {
      if (e.target.closest('.load')) load();
      else if (e.target.closest('.close')) { stop('Player closed.'); $('.load', current)?.focus(); }
    });
    const start = location.hash.startsWith('#n-') ? location.hash.slice(3) : 'delvon';
    select(start, false);
    return { stop };
  })();

  /* ---------- the after-hours secret ---------- */
  const night = (() => {
    const box = $('#secret');
    if (!box) return { stop() {} };
    const slot = $('[data-embed]', box);
    function stop() { if (slot.firstChild) slot.replaceChildren(); }
    function embed() {
      if (slot.firstChild) return;
      hush('night');
      const f = document.createElement('iframe');
      f.src = 'https://open.spotify.com/embed/artist/74oX0NocVrrkOf0Mtir1wB';
      f.height = '152'; f.loading = 'lazy'; f.title = 'Disko Cowboy on Spotify';
      f.allow = 'encrypted-media; clipboard-write; picture-in-picture';
      slot.append(f);
    }
    box.addEventListener('toggle', () => { if (box.open) embed(); else stop(); });
    return { stop };
  })();
  document.addEventListener('click', e => { if (e.target.closest('.gm-play')) { room.stop('Player closed for the sound sketch.'); night.stop(); } }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { room.stop('Player closed while you were away.'); } });

  /* ---------- the weekend wall ---------- */
  const cards = $$('.hb');
  const names = Object.fromEntries(cards.map(c => [c.dataset.id, $('.save', c).dataset.name]));
  let saved = store.get('gryphus-weekend', []).filter(id => names[id]);
  function renderSaved() {
    $('#saved-count').textContent = saved.length + ' MOMENT' + (saved.length === 1 ? '' : 'S');
    const list = $('#saved-list');
    list.replaceChildren();
    if (!saved.length) {
      const p = document.createElement('p'); p.className = 'empty';
      p.textContent = 'What’s your first stop? Add an experience above and it lands here.';
      list.append(p);
    } else saved.forEach(id => {
      const row = document.createElement('div'), t = document.createElement('span'), b = document.createElement('button');
      row.className = 'item'; t.textContent = names[id]; b.type = 'button'; b.textContent = '×';
      b.setAttribute('aria-label', 'Remove ' + names[id]);
      b.onclick = () => { saved = saved.filter(x => x !== id); persist(); };
      row.append(t, b); list.append(row);
    });
    cards.forEach(c => { const on = saved.includes(c.dataset.id), b = $('.save', c); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'On my weekend ✓' : 'Add to my weekend +'; });
  }
  function persist() {
    if (!store.set('gryphus-weekend', saved)) $('.stub .small').textContent = 'This browser cannot save between visits. Copy your weekend to keep it.';
    renderSaved();
  }
  cards.forEach(c => $('.save', c).addEventListener('click', () => {
    const id = c.dataset.id;
    if (saved.includes(id)) { saved = saved.filter(x => x !== id); toast('Removed from your weekend'); }
    else { saved.push(id); toast(names[id] + ' added to your weekend'); }
    persist();
  }));
  renderSaved();
  $('#copy-plan').addEventListener('click', async () => {
    const page = (location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname)) ? 'https://gordonusc.github.io/the-cabinet/gryphus/' : location.origin + location.pathname;
    const text = 'My Gryphus weekend · April 30 to May 2, 2027\nFlat Rock Ranch, Comfort, Texas\n\n' +
      (saved.length ? saved.map(id => '• ' + names[id]).join('\n') : 'Come explore the weekend with me.') +
      '\n\nA wish list while the 2027 program takes shape.\n' + page;
    try { await navigator.clipboard.writeText(text); $('#copy-status').textContent = 'Copied. Paste it into a message to your people.'; }
    catch {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
      a.download = 'my-gryphus-weekend.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      $('#copy-status').textContent = 'Your weekend has been downloaded as a text file.';
    }
  });
  const groups = { all: null, move: ['race', 'ride', 'demos', 'run', 'skills'], gather: ['music', 'taste', 'family', 'expo'], slow: ['camp', 'recover'] };
  $$('.filters button').forEach(b => b.addEventListener('click', () => {
    $$('.filters button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const g = groups[b.dataset.filter];
    $('#wall').classList.toggle('filtered', !!g);
    cards.forEach(c => { c.hidden = !!g && !g.includes(c.dataset.id); });
  }));

  /* ---------- the mark on the masthead ---------- */
  const marks = $$('.mark .pick');
  const review = store.get('gryphus-design-review', {});
  const param = new URLSearchParams(location.search).get('logo');
  function setMark(id, announce) {
    marks.forEach(b => { const on = b.dataset.logo === id; b.setAttribute('aria-pressed', String(on)); $('.lab', b).textContent = on ? 'On the masthead now ✓' : 'Try it on the masthead ↗'; });
    $('.brand img').src = 'logos/' + id + '-symbol.svg';
    document.documentElement.dataset.logo = id;
    if (announce) toast($('h3', marks.find(b => b.dataset.logo === id).closest('.mark')).textContent + ' is on the masthead');
  }
  const startMark = marks.length ? (['open-sky', 'trail-stamp', 'heritage-sun'].find(x => x === param || (!param && x === review.logo)) || 'open-sky') : 'open-sky';
  setMark(startMark, false);
  marks.forEach(b => b.addEventListener('click', () => {
    setMark(b.dataset.logo, true);
    const r = store.get('gryphus-design-review', {}); r.logo = b.dataset.logo; store.set('gryphus-design-review', r);
    const url = new URL(location.href); url.searchParams.set('logo', b.dataset.logo); history.replaceState(null, '', url);
  }));

  /* ---------- quiet reveals, only when motion is welcome ---------- */
  const reveal = $$('.inview');
  if (reduced.matches || !('IntersectionObserver' in window)) reveal.forEach(el => el.classList.add('seen'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { threshold: 0.12 });
    reveal.forEach(el => io.observe(el));
  }
  /* the ribbon can be paused for good */
  const ribbon = $('.ribbon');
  if (ribbon && !reduced.matches) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn sr'; b.textContent = 'Pause the moving ribbon';
    b.addEventListener('focus', () => b.classList.remove('sr')); b.addEventListener('blur', () => b.classList.add('sr'));
    b.addEventListener('click', () => { ribbon.classList.toggle('paused'); b.textContent = ribbon.classList.contains('paused') ? 'Play the moving ribbon' : 'Pause the moving ribbon'; });
    ribbon.prepend(b);
  }
};
/* gated content goes into the page first, so every listener below binds to it */
if (Object.values(GATES).some(Boolean)) {
  const s = document.createElement('script'); s.src = 'bill/gates.js?v=2';
  s.onload = s.onerror = startBill; document.head.append(s);
} else startBill();
