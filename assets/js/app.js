/*
 * The UN-Wrapped 2026 · Derepente
 * Motor de stories: una sola fuente de tiempo (performance.now + rAF),
 * máquina de estados y pausas combinables (manual, mantener pulsado,
 * página oculta, zoom). Sin dependencias.
 */
(function () {
  'use strict';

  var CFG = window.UNWRAPPED;
  if (!CFG) return;
  var STORIES = CFG.STORIES;
  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- DOM ---------- */
  var stage = doc.getElementById('stage');
  var wrap = doc.getElementById('stories');
  var barsEl = doc.getElementById('bars');
  var hintEl = doc.getElementById('hint');
  var live = doc.getElementById('live');
  var pauseBtn = doc.getElementById('pauseBtn');
  var soundBtn = doc.getElementById('soundBtn');
  var fsBtn = doc.getElementById('fsBtn');
  var prevBtn = doc.getElementById('prevBtn');
  var nextBtn = doc.getElementById('nextBtn');
  var toastEl = doc.getElementById('toast');
  var copyBox = doc.getElementById('copybox');
  var copyInput = doc.getElementById('copyInput');

  // Montaje de las stories desde la configuración.
  wrap.innerHTML = STORIES.map(function (s, i) {
    return '<section class="story" id="s' + s.id + '" data-theme="' + s.theme + '" data-kind="' + (s.kind || 'story') +
      '" aria-roledescription="story" aria-label="' + esc(s.label) + '" aria-hidden="true" inert>' + s.html + '</section>';
  }).join('');
  var secs = Array.prototype.slice.call(wrap.children);
  // La decoración va en su propia capa recortada: nunca genera desplazamiento ni tapa el texto.
  secs.forEach(function (sec) {
    var layer = doc.createElement('div'); layer.className = 'decos'; layer.setAttribute('aria-hidden', 'true');
    Array.prototype.slice.call(sec.children).forEach(function (c) { if (c.classList.contains('deco')) layer.appendChild(c); });
    sec.insertBefore(layer, sec.firstChild);
  });
  var noscript = doc.getElementById('noscript-copy'); if (noscript) noscript.remove();

  // Barra: solo las stories con duración (03–13).
  var PLAY = []; STORIES.forEach(function (s, i) { if (s.duration) PLAY.push(i); });
  barsEl.innerHTML = PLAY.map(function () { return '<li><i></i></li>'; }).join('');
  var fills = Array.prototype.slice.call(barsEl.querySelectorAll('i'));
  var FINAL = STORIES.length - 1;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- estado ---------- */
  var S = {
    index: 0,          // story visible
    elapsed: 0,        // ms transcurridos en la story actual (única fuente de tiempo)
    last: 0,           // marca de performance.now() del último frame
    manual: false,     // pausa con el botón
    hold: false,       // pausa al mantener pulsado
    hidden: false,     // página oculta
    zoom: false,       // zoom del usuario
    started: false
  };
  var rafId = 0;

  function isPaused() { return S.manual || S.hold || S.hidden || S.zoom; }
  function current() { return STORIES[S.index]; }

  /* ---------- reproducción ---------- */
  function show(i, seek) {
    i = Math.max(0, Math.min(FINAL, i));
    var prev = secs[S.index];
    if (prev && i !== S.index) { prev.classList.remove('is-active'); prev.setAttribute('aria-hidden', 'true'); prev.setAttribute('inert', ''); }
    S.index = i; S.elapsed = seek || 0; S.last = performance.now();
    var s = STORIES[i], sec = secs[i];
    // reinicia las animaciones de esta story desde el principio (o desde seek)
    sec.classList.remove('is-active'); void sec.offsetWidth;
    // en pausa manual, el contenido se muestra completo para poder leerlo
    sec.style.setProperty('--seek', (S.manual ? -60000 : -S.elapsed) + 'ms');
    sec.classList.add('is-active'); sec.removeAttribute('aria-hidden'); sec.removeAttribute('inert');
    sec.scrollTop = 0;
    S.full = S.manual; S.lastCount = null;
    sec.classList.remove('forgot');
    var z = sec.querySelector('.zero'); if (z) z.classList.remove('done');
    runFx();
    stage.setAttribute('data-theme', s.theme);
    stage.classList.toggle('is-cover', s.kind === 'cover');
    stage.classList.toggle('is-final', s.kind === 'final');
    hintEl.textContent = s.hint || '';
    if (s.kind === 'cover') { /* nada */ }
    else if (s.kind === 'final') { announce('Final. ' + s.label); }
    else { announce((PLAY.indexOf(i) + 1) + ' de ' + PLAY.length + '. ' + s.label); }
    paintBars();
    applyPause();
    save();
  }
  function next() {
    hideCopy(); hideSheet(false);
    if (S.index >= FINAL) return;
    if (S.index === 0) { start(); return; }
    show(S.index + 1);
  }
  function prev() {
    hideCopy(); hideSheet(false);
    if (S.index <= 1) { show(1); return; } // la primera story vuelve a empezar; la portada no consume tiempo
    show(S.index - 1);
  }
  function start() {
    S.started = true;
    audio.start();
    show(1);
  }
  function replay() {
    S.manual = false; updatePauseBtn(); hideSheet(false); hideCopy();
    audio.restart();
    show(1);
  }

  function tick(now) {
    var s = current();
    var dt = Math.min(now - S.last, 250); // evita saltos tras un parón del sistema
    S.last = now;
    if (s.duration && !isPaused()) {
      S.elapsed += dt;
      if (S.elapsed >= s.duration) { show(S.index + 1); }
    }
    paintBars();
    runFx();
    rafId = requestAnimationFrame(tick);
  }
  /* efectos con lógica: contadores y "se olvida", sobre el mismo reloj */
  function runFx() {
    var s = current(); if (!s.fx) return;
    var sec = secs[S.index], vt = S.full ? 1e9 : S.elapsed;
    if (s.fx.counter) {
      var c = s.fx.counter, p = Math.max(0, Math.min(1, (vt - c.start) / c.dur));
      if (reduceMotion) p = vt >= c.start ? 1 : 0;
      var v = Math.round(c.from * Math.pow(1 - p, 2.2));
      if (v !== S.lastCount) {
        sec.querySelectorAll('[data-count]').forEach(function (n) { n.textContent = v; });
        if (c.dots) sec.querySelectorAll('.dots52 i').forEach(function (d, k) { d.classList.toggle('off', k >= v); });
        if (v === 0 && S.lastCount !== null && !S.full) { var z = sec.querySelector('.zero'); if (z) z.classList.add('done'); }
        S.lastCount = v;
      }
    }
    if (s.fx.forget != null) sec.classList.toggle('forgot', !S.full && vt >= s.fx.forget);
  }
  function paintBars() {
    var pos = PLAY.indexOf(S.index);
    var s = current();
    for (var k = 0; k < fills.length; k++) {
      var v;
      if (S.index === FINAL) v = 1;
      else if (S.index === 0) v = 0;
      else if (k < pos) v = 1;
      else if (k > pos) v = 0;
      else v = s.duration ? Math.min(1, S.elapsed / s.duration) : 0;
      fills[k].style.transform = 'scaleX(' + v + ')';
    }
  }

  /* ---------- pausas ---------- */
  function applyPause() {
    var p = isPaused();
    stage.classList.toggle('is-paused', p);
    audio.sync(p);
  }
  function setManual(v) { S.manual = v; updatePauseBtn(); S.last = performance.now(); applyPause(); save(); }
  function updatePauseBtn() {
    pauseBtn.setAttribute('aria-pressed', S.manual ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', S.manual ? 'Reanudar' : 'Pausar');
    pauseBtn.querySelector('.i-pause').style.display = S.manual ? 'none' : '';
    pauseBtn.querySelector('.i-play').style.display = S.manual ? '' : 'none';
  }

  /* ---------- gestos ---------- */
  // Tap: derecha avanza, izquierda (30 %) retrocede. Mantener = pausa temporal.
  // Swipe horizontal: avanza/retrocede. Dos dedos o zoom: se cancela todo.
  var G = { id: null, x: 0, y: 0, t: 0, timer: 0, multi: false, moved: false };
  var pointers = {};
  function interactive(t) { return t && t.closest && t.closest('button,a,input,[data-nonav],.copybox,.sheet'); }
  stage.addEventListener('pointerdown', function (e) {
    pointers[e.pointerId] = true;
    if (Object.keys(pointers).length > 1) { cancelGesture(true); return; }
    if (e.button && e.button !== 0) return;
    if (interactive(e.target)) return;
    G.id = e.pointerId; G.x = e.clientX; G.y = e.clientY; G.t = performance.now(); G.moved = false; G.multi = false;
    clearTimeout(G.timer);
    G.timer = setTimeout(function () { if (G.id !== null && !G.moved) { S.hold = true; S.last = performance.now(); applyPause(); } }, 220);
  });
  stage.addEventListener('pointermove', function (e) {
    if (e.pointerId !== G.id) return;
    if (Math.abs(e.clientX - G.x) > 12 || Math.abs(e.clientY - G.y) > 12) G.moved = true;
  });
  stage.addEventListener('pointerup', function (e) {
    delete pointers[e.pointerId];
    if (e.pointerId !== G.id) return;
    clearTimeout(G.timer);
    var wasHold = S.hold, dx = e.clientX - G.x, dy = e.clientY - G.y, dur = performance.now() - G.t;
    G.id = null;
    if (wasHold) { S.hold = false; S.last = performance.now(); applyPause(); return; } // soltar no navega
    if (G.multi || S.zoom || isZoomed()) return;
    if (current().kind === 'cover') return; // la portada solo arranca con «Empezar»
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3 && dur < 800) { dx < 0 ? next() : prev(); return; }
    if (G.moved) return; // desplazamiento vertical (contenido ampliado o pantalla baja)
    var r = stage.getBoundingClientRect();
    if (e.clientX - r.left < r.width * 0.3) prev(); else if (current().kind !== 'final') next();
  });
  stage.addEventListener('pointercancel', function (e) { delete pointers[e.pointerId]; cancelGesture(false); });
  function cancelGesture(multi) {
    clearTimeout(G.timer); G.id = null; G.multi = multi;
    if (S.hold) { S.hold = false; S.last = performance.now(); applyPause(); }
  }
  // Evita el menú contextual al mantener pulsado sobre la story (no sobre botones).
  stage.addEventListener('contextmenu', function (e) { if (!interactive(e.target) && e.pointerType !== 'mouse') e.preventDefault(); });

  // Botones
  doc.getElementById('startBtn').addEventListener('click', start);
  doc.getElementById('replayBtn').addEventListener('click', replay);
  doc.getElementById('shareBtn').addEventListener('click', share);
  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);
  pauseBtn.addEventListener('click', function () { setManual(!S.manual); });
  doc.getElementById('copyClose').addEventListener('click', hideCopy);

  // Teclado
  doc.addEventListener('keydown', function (e) {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); if (S.index === 0) start(); else next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); if (S.index > 0) prev(); }
    else if ((e.key === ' ' || e.key === 'k') && S.index > 0 && !(e.target && /^(BUTTON|A)$/.test(e.target.tagName))) { e.preventDefault(); setManual(!S.manual); }
    else if (e.key === 'Escape') { hideCopy(); hideSheet(true); }
  });

  /* ---------- zoom (Visual Viewport API) ---------- */
  function isZoomed() { return !!(window.visualViewport && visualViewport.scale > 1.02); }
  if (window.visualViewport) {
    var onVV = function () {
      var z = isZoomed();
      if (z !== S.zoom) { S.zoom = z; S.last = performance.now(); applyPause(); }
    };
    visualViewport.addEventListener('resize', onVV);
    visualViewport.addEventListener('scroll', onVV);
  }

  /* ---------- visibilidad e interrupciones ---------- */
  function setHidden(h) { if (S.hidden === h) return; S.hidden = h; S.last = performance.now(); applyPause(); if (h) save(); }
  doc.addEventListener('visibilitychange', function () { setHidden(doc.visibilityState === 'hidden'); });
  window.addEventListener('pagehide', function () { setHidden(true); save(); });
  window.addEventListener('pageshow', function () { setHidden(doc.visibilityState === 'hidden'); S.last = performance.now(); });
  window.addEventListener('blur', function () { /* el menú de compartir quita el foco: no pausamos por blur para no romper Web Share */ });

  /* ---------- estado en la sesión (sin datos personales) ---------- */
  var KEY = 'unwrapped2026';
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify({ i: S.index, e: Math.round(S.elapsed), m: S.manual, st: S.started, snd: audio.on })); } catch (e) {} }
  function restore() {
    try {
      var d = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (!d || !d.st || d.i <= 0) return false;
      S.started = true; audio.on = !!d.snd;
      // al volver a cargar, la story queda en pausa en el mismo punto
      S.manual = d.i !== FINAL; updatePauseBtn();
      show(d.i, Math.max(0, Math.min(d.e || 0, (STORIES[d.i].duration || 1) - 50)));
      return true;
    } catch (e) { return false; }
  }

  /* ---------- pantalla completa (opcional, solo si existe) ---------- */
  var fsOK = !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
  if (fsOK) {
    fsBtn.hidden = false;
    fsBtn.addEventListener('click', function () {
      var on = doc.fullscreenElement || doc.webkitFullscreenElement;
      try {
        if (on) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
        else { var p = (root.requestFullscreen || root.webkitRequestFullscreen).call(root); if (p && p.catch) p.catch(function () {}); }
      } catch (e) {}
    });
    var onFs = function () { fsBtn.setAttribute('aria-pressed', (doc.fullscreenElement || doc.webkitFullscreenElement) ? 'true' : 'false'); };
    doc.addEventListener('fullscreenchange', onFs); doc.addEventListener('webkitfullscreenchange', onFs);
  }

  /* ---------- audio (opcional; arquitectura preparada) ---------- */
  var audio = (function () {
    var A = CFG.AUDIO || {}, el = null, api = { on: false };
    if (!A.src) { api.start = api.restart = api.sync = function () {}; return api; }
    soundBtn.hidden = false;
    el = new Audio(A.src); el.preload = 'auto'; el.loop = false; el.volume = A.volume || 0.6;
    api.on = true;
    function label() { soundBtn.setAttribute('aria-pressed', api.on ? 'true' : 'false'); soundBtn.setAttribute('aria-label', api.on ? 'Silenciar' : 'Activar sonido'); soundBtn.classList.toggle('is-off', !api.on); }
    api.start = function () { if (api.on) { var p = el.play(); if (p && p.catch) p.catch(function () { api.on = false; label(); }); } label(); };
    api.restart = function () { try { el.currentTime = 0; } catch (e) {} api.start(); };
    api.sync = function (paused) {
      if (!el) return;
      var stop = paused || !api.on || STORIES[S.index].kind === 'cover';
      if (stop) el.pause(); else if (el.paused && S.started) { var p = el.play(); if (p && p.catch) p.catch(function () {}); }
      if (STORIES[S.index].kind === 'final' && !el.paused) fadeOut();
    };
    function fadeOut() { var v0 = el.volume, t0 = performance.now(), D = A.fadeOutMs || 1500;
      (function f(t) { var p = Math.min(1, (t - t0) / D); el.volume = v0 * (1 - p); if (p < 1) requestAnimationFrame(f); else { el.pause(); el.volume = A.volume || 0.6; } })(t0); }
    soundBtn.addEventListener('click', function () { api.on = !api.on; label(); api.sync(isPaused()); save(); });
    label();
    return api;
  })();

  /* ---------- compartir ----------
   * 1) Web Share API (hoja nativa del sistema: WhatsApp, Mensajes, Mail, LinkedIn…
   *    según las apps instaladas). 2) Si no existe o falla (no por cancelación):
   *    hoja propia con WhatsApp, LinkedIn y Copiar enlace. Se comparte siempre el
   *    enlace al microsite; la tarjeta que ve quien lo recibe sale de las etiquetas OG. */
  var SHARE_URL = CFG.SITE.url;
  var sheet = doc.getElementById('sheet');
  function share() {
    var data = { title: CFG.SITE.title, text: CFG.SITE.shareText, url: SHARE_URL };
    var can = !!navigator.share;
    try { if (can && navigator.canShare) can = navigator.canShare(data); } catch (e) { can = false; }
    if (can) {
      navigator.share(data).catch(function (err) { if (!err || err.name !== 'AbortError') openSheet(); });
      return;
    }
    openSheet();
  }
  function openSheet() {
    hideCopy();
    var txt = CFG.SITE.shareText + ' ' + SHARE_URL;
    doc.getElementById('shareWa').href = 'https://wa.me/?text=' + encodeURIComponent(txt);
    doc.getElementById('shareLi').href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(SHARE_URL);
    sheet.hidden = false;
    doc.getElementById('shareWa').focus();
  }
  function hideSheet(refocus) { if (sheet.hidden) return; sheet.hidden = true; if (refocus) doc.getElementById('shareBtn').focus(); }
  doc.getElementById('sheetClose').addEventListener('click', function () { hideSheet(true); });
  doc.getElementById('shareCopy').addEventListener('click', function () { hideSheet(false); copyLink(); doc.getElementById('shareBtn').focus(); });
  ['shareWa', 'shareLi'].forEach(function (id) { doc.getElementById(id).addEventListener('click', function () { setTimeout(function () { hideSheet(false); }, 300); }); });
  function copyLink() {
    var txt = SHARE_URL;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(txt).then(function () { toast('Enlace copiado'); }, function () { showCopy(); });
    } else showCopy();
  }
  function showCopy() { copyBox.hidden = false; copyInput.value = SHARE_URL; copyInput.focus(); copyInput.select(); }
  function hideCopy() { if (!copyBox.hidden) copyBox.hidden = true; }
  var toastT = 0;
  function toast(m) { toastEl.textContent = m; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2200); }

  /* ---------- lector de pantalla ---------- */
  function announce(t) { if (live) live.textContent = t; }

  /* ---------- precarga progresiva de imágenes ---------- */
  function preload() {
    var urls = [];
    secs.forEach(function (sec) { sec.querySelectorAll('img').forEach(function (im) { urls.push(im.getAttribute('src')); }); });
    urls.filter(function (u, i) { return urls.indexOf(u) === i; }).forEach(function (u) { var im = new Image(); im.decoding = 'async'; im.src = u; });
  }

  /* ---------- arranque ---------- */
  updatePauseBtn();
  if (!restore()) show(0);
  root.classList.add('js-ready');
  S.last = performance.now();
  rafId = requestAnimationFrame(tick);
  if ('requestIdleCallback' in window) requestIdleCallback(preload, { timeout: 1500 }); else setTimeout(preload, 600);

  // Exposición mínima para QA (no se usa en producción).
  window.__UNWRAPPED_STATE__ = function () { return { index: S.index, id: STORIES[S.index].id, elapsed: Math.round(S.elapsed), paused: isPaused(), manual: S.manual, hold: S.hold, hidden: S.hidden, zoom: S.zoom }; };
})();
