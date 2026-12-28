// Lumo's stories and short videos: what plays, the sound and the taps. Nothing is stored nor sent.
(function () {
  'use strict';
  function all(q, box) { return Array.prototype.slice.call((box || document).querySelectorAll(q)); }
  function play(v) { var p = v.play(); if (p) p.catch(function () { /* the browser wants a touch first: the poster stays */ }); }
  /** The sound button says what its video does, also when something else changes it. */
  function heard(v, b) {
    function show() { var on = !v.muted && v.volume > 0; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Quitar sonido' : 'Activar sonido'); }
    v.addEventListener('volumechange', show);
    show();
  }

  // The hearts and bookmarks answer, only in this page.
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button[aria-label="Me gusta"],button[aria-label="Guardar"]');
    if (!b) return;
    if (b.getAttribute('aria-label') === 'Guardar') { var i = b.querySelector('.i'); i.setAttribute('fill', i.getAttribute('fill') === 'none' ? 'currentColor' : 'none'); return; }
    if (b.classList.toggle('liked')) b.querySelector('.i').setAttribute('fill', 'currentColor'); else b.querySelector('.i').setAttribute('fill', 'none');
  });

  /* A person's story. */
  var story = document.getElementById('story');
  if (story) {
    var PHOTO = 9000, frames = all('.frame', story), fills = all('.bars b', story), stage = story.querySelector('.stage'), button = story.querySelector('.snd');
    var at = 0, spent = 0, last = 0, held = false, down = null, still = 0;
    var go = function (url) { if (url) location.href = url; };
    var film = function () { return frames[at].querySelector('video'); };
    var show = function (n) {
      if (n < 0) { if (story.dataset.prev) return go(story.dataset.prev); n = 0; }
      if (n >= frames.length) return go(story.dataset.next);
      var before = film(), loud = before ? !before.muted : false;
      if (before) before.pause();
      at = n; spent = 0;
      frames.forEach(function (f, i) { f.hidden = i !== n; });
      fills.forEach(function (f, i) { f.style.width = i < n ? '100%' : '0'; });
      var v = film();
      if (button) button.hidden = !v;
      if (v) { v.currentTime = 0; if (loud) v.muted = false; play(v); }
    };
    all('video', story).forEach(function (v) { if (button) heard(v, button); });
    if (button) button.addEventListener('click', function () { var v = film(); if (v) v.muted = !v.muted; });
    // A tap goes on (its right side) or back (its left third); held, or with more fingers, it waits.
    stage.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button,a,input')) return;
      down = { x: e.clientX, y: e.clientY, t: Date.now(), one: e.isPrimary }; held = true;
    });
    stage.addEventListener('pointerup', function (e) {
      held = false;
      if (!down || !down.one || !e.isPrimary || Date.now() - down.t > 350 || Math.abs(e.clientX - down.x) > 12 || Math.abs(e.clientY - down.y) > 12) { down = null; return; }
      down = null;
      var r = stage.getBoundingClientRect(), part = (e.clientX - r.left) / r.width;
      if (part < 1 / 3) show(spent > 1500 ? at : at - 1); else if (part > 2 / 3) show(at + 1);
      else { still = still ? 0 : Infinity; }
    });
    stage.addEventListener('pointercancel', function () { held = false; down = null; if (still !== Infinity) still = Date.now() + 5000; });
    document.addEventListener('keydown', function (e) {
      if (e.target.matches('input')) return;
      if (e.key === 'ArrowRight') show(at + 1); else if (e.key === 'ArrowLeft') show(at - 1); else if (e.key === 'Escape') go('/');
    });
    var tick = function (now) {
      requestAnimationFrame(tick);
      var passed = Math.min(100, now - last); last = now;
      var v = film(), typing = document.activeElement && document.activeElement.matches('input'), wait = held || typing || still > Date.now() || document.hidden;
      if (still !== Infinity && still <= Date.now()) still = 0;
      if (v) {
        if (wait && !v.paused) v.pause(); else if (!wait && v.paused && !v.ended) play(v);
        if (v.ended) return show(at + 1);
        spent = v.currentTime * 1000;
        fills[at].style.width = (v.duration ? v.currentTime / v.duration * 100 : 0) + '%';
      } else {
        if (!wait) spent += passed;
        fills[at].style.width = Math.min(100, spent / PHOTO * 100) + '%';
        if (spent >= PHOTO) show(at + 1);
      }
    };
    show(0);
    requestAnimationFrame(tick);
    return;
  }

  /* Short videos: the one on the screen plays, alone; in the posts, without its page. */
  var feed = document.getElementById('reels'), loud = false;
  if (feed) {
    var first = feed.querySelector('[data-id="' + feed.dataset.first + '"]');
    if (first) feed.scrollTop = first.offsetTop;
  }
  all('.clip,.reel').forEach(function (box) {
    var v = box.querySelector('video'), b = box.querySelector('.snd');
    if (b) {
      heard(v, b);
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); v.muted = !v.muted; loud = !v.muted; });
      v.addEventListener('volumechange', function () { if (!v.paused) loud = !v.muted; });
    }
    if (feed) box.querySelector('.stage').addEventListener('click', function (e) {
      if (e.target.closest('button,a')) return;
      if (v.paused) play(v); else v.pause();
    });
    v.addEventListener('play', function () { box.classList.remove('held'); });
    v.addEventListener('pause', function () { if (box.dataset.seen) box.classList.add('held'); });
    new IntersectionObserver(function (seen) {
      if (seen[0].intersectionRatio >= 0.6) {
        box.dataset.seen = '1';
        if (feed) {
          v.muted = !loud;
          var url = '/reels/' + box.dataset.id + '/';
          if (location.pathname !== url) history.replaceState(null, '', url);
        }
        play(v);
      } else { delete box.dataset.seen; v.pause(); box.classList.remove('held'); if (feed) v.currentTime = 0; }
    }, { threshold: [0, 0.6] }).observe(box);
  });
})();
