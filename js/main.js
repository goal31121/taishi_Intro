/* main.js — turns scroll into story time, draws the frame, and lays the words over it. */
(() => {
  const S = window.Story, SC = S.SCENES, END = S.END, $ = (q) => document.querySelector(q), { seg, pop, smooth, ease, clamp } = S;
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
  /* when the device asks for less motion we show still chapters, and offer full motion as a clear choice */
  const saved = { get: () => { try { return localStorage.getItem('story-motion') === '1'; } catch (e) { return false; } }, set: () => { try { localStorage.setItem('story-motion', '1'); } catch (e) { /* private mode */ } } };
  let still = calm.matches && !saved.get();
  const showCalm = () => root.classList.toggle('calm', still);
  const allowMotion = () => { if (still) { still = false; saved.set(); showCalm(); } };

  /* ---------- words ---------- */
  const line = (o) => S.tr(o).replace(/\n/g, S.lang === 'ja' ? '' : ' ');
  $('#rail ol').innerHTML = SC.map((s, i) => `<li><button type="button" id="go${i + 1}"><b>${i + 1}</b><span></span></button></li>`).join('');
  const rail = [...document.querySelectorAll('#rail li')];
  function words() {
    $('#script ol').innerHTML = SC.map((s) => `<li><b>${S.tr(s.title)}</b>${s.c ? `<br>${S.word('client')(line(s.c))}` : ''}<br>${S.word('maker')(line(s.m))}</li>`).join('');
    rail.forEach((li, i) => { const t = S.tr(SC[i].title); li.firstChild.setAttribute('aria-label', `${i + 1} ${t}`); li.querySelector('span').textContent = t; });
    playLabel();
  }
  const playLabel = () => $('#play').setAttribute('aria-label', S.word(root.classList.contains('playing') ? 'pause' : 'play'));
  words(); S.onLang(words);
  if (S.CONTACT_URL) { const a = $('#contact'); a.href = S.CONTACT_URL; a.hidden = false; }

  function plain(why) {
    console.warn('3D view unavailable:', why); root.classList.add('plain');
    const i = new Image(); i.src = 'assets/line_banner.png'; i.alt = S.WORDS.ja.banner; /* the banner is lettered in Japanese; the English page shows the script alone */ $('#script').prepend(i);
  }

  /* ---------- renderer ---------- */
  let R; const cv = $('#film'), ask = new URLSearchParams(location.search);
  /* no graphics card? draw a lighter picture so the motion stays smooth (?lite / ?full force it) */
  const software = (() => { try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); const l = g.getExtension('WEBGL_lose_context'); l && l.loseContext(); return /basic render|swiftshader|llvmpipe|softpipe|software/i.test(n); } catch (e) { return false; } })();
  let lite = ask.has('lite') || (software && !ask.has('full'));
  S.lite = lite;
  try {
    const context = cv.getContext('webgl2', { alpha: false, depth: true, stencil: false, antialias: !lite, powerPreference: 'high-performance' }); if (!context) throw new Error('WebGL2 not available');
    R = new THREE.WebGLRenderer({ canvas: cv, context });
  } catch (e) { return plain(e.message); }
  R.shadowMap.enabled = !lite; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 200), size = { w: 0, h: 0, aspect: 1 };
  let dpr = lite ? 0.7 : Math.min(window.devicePixelRatio || 1, 2), W = null;
  function resize() { size.w = cv.clientWidth || innerWidth; size.h = cv.clientHeight || innerHeight; size.aspect = size.w / size.h; R.setPixelRatio(dpr); R.setSize(size.w, size.h, false); measure(); }

  /* ---------- scroll <-> time ---------- */
  const room = () => Math.max(1, root.scrollHeight - innerHeight);
  const toT = () => clamp(scrollY / room()) * END, goT = (t) => scrollTo(0, (t / END) * room());
  let T = 0, clock = 0, playing = false, playT = 0, wipe = null;
  const setPlay = (v) => { playing = v; playT = toT(); root.classList.toggle('playing', v); $('#play').setAttribute('aria-pressed', v); playLabel(); };
  const jump = (t, play = false) => { if (still) { goT(t); return; } if (!wipe) wipe = { a: 0, t, play, done: false }; };
  $('#play').onclick = () => { allowMotion(); if (!playing && toT() > END - 0.5) return jump(0, true); setPlay(!playing); };
  $('#again').onclick = () => jump(0, !still);
  $('#move').onclick = () => { allowMotion(); setPlay(true); };
  calm.addEventListener('change', () => { still = calm.matches && !saved.get(); if (still) setPlay(false); showCalm(); });
  showCalm();
  rail.forEach((li, i) => { li.firstChild.onclick = () => jump(SC[i].at + 0.05, playing); });
  ['wheel', 'touchstart'].forEach((e) => addEventListener(e, (v) => { if (playing && !(v.target.closest && v.target.closest('#rail'))) setPlay(false); }, { passive: true }));
  addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && e.target.closest && e.target.closest('button, a')) return;
    if (e.key === ' ') { e.preventDefault(); $('#play').click(); return; }
    if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(e.key)) setPlay(false);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const d = e.key === 'ArrowRight' ? 1 : -1, t = toT(); let i = SC.findIndex((s) => s.at > t + 0.2); if (i < 0) i = SC.length; i = d > 0 ? i : i - 2; jump(i < 0 ? 0 : i >= SC.length ? END : SC[i].at + 0.05, playing); }
  });

  /* ---------- overlay ---------- */
  const step = $('#step'), stepN = $('#step b'), stepT = $('#step span'), hero = $('#hero'), end = $('#end'), glad = $('#glad');
  const mkSay = (el, key) => ({ el, p: el.firstElementChild, key, i: -1, n: 0, sp: [], w: 0, h: 0 }), sayC = mkSay($('#sayC'), 'c'), sayM = mkSay($('#sayM'), 'm');
  let titleI = -1, night = null, now = -2, stepBottom = 0, gladW = 0;
  function measure() { [sayC, sayM].forEach((s) => { s.w = s.el.offsetWidth; s.h = s.el.offsetHeight; }); stepBottom = step.offsetTop + step.offsetHeight; gladW = glad.offsetWidth; }
  function setSay(s, i) {
    if (s.i === i) return; s.i = i; s.n = 0; s.p.textContent = '';
    S.tr(SC[i][s.key]).split('\n').forEach((line, j) => { if (j) s.p.append(document.createElement('br')); for (const ch of line) { const e = document.createElement('i'); e.textContent = ch; s.p.append(e); } });
    s.sp = [...s.p.querySelectorAll('i')]; s.w = s.el.offsetWidth; s.h = s.el.offsetHeight;
  }
  function overlay(a) {
    const px = (n) => [(n[0] * 0.5 + 0.5) * size.w, (0.5 - n[1] * 0.5) * size.h];
    /* bubbles */
    const box = [sayC, sayM].map((s) => {
      let i = SC.findIndex((q) => { const w = q[s.key + 't']; return w && T >= w[0] && T <= w[1] + 0.3; }); if (i < 0) { s.el.style.visibility = 'hidden'; return null; }
      setSay(s, i); const w = SC[i][s.key + 't'], k = pop(T, w[0], w[1], 0.6, 0.25), n = still ? 999 : Math.floor((T - w[0] - 0.12) * (S.lang === 'ja' ? 21 : 40));
      if (n !== s.n) { s.sp.forEach((e, j) => e.classList.toggle('y', j < n)); s.n = n; }
      const [x, y] = px(s.key === 'c' ? a.c : a.m); return { s, k, x, y, l: x - s.w * (s.key === 'c' ? 0.6 : 0.4) };
    });
    const [c, m] = box, pad = 10;
    const fit = (b) => { b.l = clamp(b.l, pad, size.w - b.s.w - pad); };
    box.forEach((b) => b && fit(b));
    if (c && m && c.l + c.s.w + 6 > m.l) { const o = (c.l + c.s.w + 6 - m.l) / 2; c.l -= o; m.l += o; fit(c); fit(m); }
    box.forEach((b) => { if (!b) return; const { s, k, x, y, l } = b, top = Math.max(stepBottom + 6, y - s.h - size.h * 0.026), tx = clamp(x - l, 26, s.w - 26);
      s.el.style.setProperty('--tx', tx + 'px'); s.el.style.transformOrigin = `${tx}px 110%`; s.el.style.transform = `translate(${l.toFixed(1)}px,${top.toFixed(1)}px) scale(${k.toFixed(4)})`; s.el.style.visibility = k > 0.01 ? 'visible' : 'hidden'; });
    /* chapter title */
    let i = -1; SC.forEach((s, j) => { if (T >= s.at - 1.0) i = j; });
    if (i !== titleI) { titleI = i; if (i >= 0) { stepN.textContent = i + 1; stepT.textContent = S.tr(SC[i].title); } }
    const out = i < 0 ? 0 : i === 8 ? 84 : i === 9 ? 96.6 : SC[i + 1].at - 1.5, a0 = i < 0 ? 0 : SC[i].at - 1.0, tk = i < 0 ? 0 : ease.out(seg(T, a0, a0 + 0.55)) * (1 - ease.in(seg(T, out, out + 0.35)));
    step.style.visibility = tk > 0.01 ? 'visible' : 'hidden'; step.style.opacity = tk; step.style.transform = `translate(-50%,${((1 - tk) * -26).toFixed(1)}px)`; stepN.style.transform = `scale(${pop(T, a0 + 0.1, 1e9, 0.8).toFixed(3)})`;
    const nt = a.night > 0.5; if (nt !== night) { night = nt; root.classList.toggle('night', nt); }
    /* rail */
    let cur = -1; SC.forEach((s, j) => { if (T >= s.at - 0.2) cur = j; }); if (cur !== now) { now = cur; rail.forEach((li, j) => { li.className = j < cur ? 'did' : j === cur ? 'now' : ''; li.firstChild.toggleAttribute('aria-current', j === cur); }); }
    /* opening and closing */
    const h = 1 - smooth(seg(T, 0.9, 2.3)); hero.style.opacity = h; hero.style.visibility = h > 0.01 ? 'visible' : 'hidden';
    const e = smooth(seg(T, 99.8, 101.2)); end.style.opacity = e; end.style.visibility = e > 0.01 ? 'visible' : 'hidden';
    const g = pop(T, 98.9, 1e9, 0.8), [gx, gy] = px(a.m); glad.style.visibility = g > 0.01 ? 'visible' : 'hidden'; if (g > 0.01) glad.style.transform = `translate(${clamp(gx - gladW / 2, 8, size.w - gladW - 8).toFixed(1)}px,${(gy - glad.offsetHeight * 1.35).toFixed(1)}px) rotate(-4deg) scale(${g.toFixed(3)})`;
  }
  const wipeEl = $('#wipe');
  function runWipe(dt) {
    if (!wipe) return; const D = Math.hypot(innerWidth, innerHeight) * 0.62; wipe.a += dt / 0.42; wipeEl.style.visibility = 'visible';
    if (wipe.a >= 1 && !wipe.done) { wipe.done = true; goT(wipe.t); T = wipe.t; setPlay(wipe.play); playT = wipe.t; wipe.a = 1; }
    const k = wipe.a < 1 ? 1 - ease.io(wipe.a) : ease.io(clamp(wipe.a - 1.12)); wipeEl.style.setProperty('--r', (k * D).toFixed(1) + 'px');
    if (wipe.a > 2.15) { wipe = null; wipeEl.style.visibility = 'hidden'; }
  }

  /* ---------- loop ---------- */
  const HOLD = [[0, 0], ...SC.map((s) => [s.at - 1, (s.mt || s.ct)[1] - 0.4]), [98, END]];
  function draw() { const a = S.film.frame(W, T, clock, cam, size); R.render(scene, cam); overlay(a); }
  let last = 0, slow = 0, count = 0, eased = false;
  function tick(ms) {
    requestAnimationFrame(tick); const raw = (ms - last) / 1000, dt = Math.min(0.05, raw); last = ms;
    if (still) { const t = toT(); let h = 0; HOLD.forEach(([a, b]) => { if (t >= a) h = b; }); if (h !== T || !count++) { T = h; draw(); } return; }
    clock += dt;
    if (playing && !wipe) { playT += dt; if (playT >= END) { playT = END; goT(END); setPlay(false); } else goT(playT); }
    runWipe(dt); if (!wipe || wipe.done) { const g = toT(); T += (g - T) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(g - T) < 0.0005) T = g; }
    draw();
    /* keep it smooth on modest machines */
    if (raw < 0.25) { if (lite && !eased && dpr < 1 && count > 90 && slow < 0.0172) { dpr = Math.min(1, dpr * 1.16); count = 0; resize(); } slow = slow * 0.95 + raw * 0.05; if (++count > 60 && slow > (lite ? 0.036 : 0.026)) { const floor = lite ? 0.5 : 0.85; count = 0; eased = true;
      if (dpr > floor) { dpr = Math.max(floor, dpr * 0.82); slow = 0.016; resize(); }
      else if (!lite) { lite = true; W.key.castShadow = false; R.shadowMap.enabled = false; scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); slow = 0.016; } } }
  }

  /* ---------- load in small steps so the bar really moves ---------- */
  (async () => {
    const bar = $('#load b'), rest = () => new Promise((r) => setTimeout(r)), P = S.P;
    try {
      const f = '嬉しいご相談お見積り契約書目的機能イメージ¥ABCabc$'; await Promise.race([Promise.all([document.fonts.load('900 40px "Zen Maru Gothic"', f), document.fonts.load('700 40px "Zen Maru Gothic"', f)]).catch(() => 0), new Promise((r) => setTimeout(r, 2500))]);
      const jobs = [...S.warm, P.heartGeo, P.starGeo, P.cloudGeo, P.question, P.arrow, P.bulb, P.check, P.pompom, P.rocket];
      for (let i = 0; i < jobs.length; i++) { jobs[i](); bar.style.transform = `scaleX(${((i + 1) / (jobs.length + 3)).toFixed(3)})`; await rest(); }
      W = S.film.build(scene); W.key.castShadow = !lite; const sh = W.key.shadow; sh.mapSize.set(2048, 2048); Object.assign(sh.camera, { left: -8.5, right: 8.5, top: 8, bottom: -7, near: 1, far: 30 }); sh.normalBias = 0.035; sh.bias = -0.0004;
      await rest(); resize(); T = toT(); S.film.frame(W, T, clock, cam, size); R.compile(scene, cam); scene.traverse((o) => { if (o.material && o.material.map) R.initTexture(o.material.map); });
    } catch (e) { console.error(e); return plain(e.message); }
    addEventListener('resize', resize); document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', measure);
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
    draw(); root.classList.add('on'); window.ready = 1;
    if (!/[?&]hold/.test(location.search)) requestAnimationFrame((t) => { last = t; tick(t); });
  })();
  /* another language: repaint the props, then lay the words out again where the story stands */
  S.onLang(() => { S.repaint(); titleI = -1; sayC.i = sayM.i = -1; if (W) { draw(); measure(); draw(); } });
  /* for checking single frames: open ?hold and call Story.seek(seconds) */
  S.debug = { R, scene, cam };
  S.seek = (t, c = t) => { T = t; clock = c; draw(); return R.info.render; };
})();
