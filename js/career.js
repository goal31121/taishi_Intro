/* career.js — the career page. The bear raises a hand, a job window opens on that side, and a push sends it flying.
   As on the story page, everything is a function of story time T, so it can be paused, skipped or replayed. */
(() => {
  const S = window.Story, { P, G, kit, group, toon, seg, lerp, clamp, smooth, ease, pop, fade, rnd, col, Bear } = S, $ = (q) => document.querySelector(q);
  const { sin, cos, abs, max, min, PI, tan } = Math, T3 = THREE, root = document.documentElement, JOBS = S.JOBS;
  const say = (o) => (typeof o === 'string' ? o : S.tr(o)), sideOf = (i) => (i % 2 ? 1 : -1);

  /* ---------- speech: every letter has its own moment. The text and the bear's mouth both read this list ---------- */
  const CPS = { en: 18, ja: 11 }, inLang = (o, l) => (typeof o === 'string' ? o : o[l]), LANGS = ['en', 'ja'];
  /* how wide the mouth opens on a letter: wide on vowels, small on consonants, closed on spaces and punctuation */
  const openness = (c) => (/[\s、。，．,.!?！？・（）()–\-:/’'&]/.test(c) ? 0.02 : /[aeiouyAEIOUY0-9]/.test(c) ? 1 : /[a-z]/i.test(c) ? 0.3 : /[んンっッーmbp]/.test(c) ? 0.25 : /[うくすつぬふむゆるウクスツヌフムユルおこそとのほもよろオコソトノホモヨロ]/.test(c) ? 0.65 : 0.95);
  const speechOf = (lines, l) => { let t = 0; const list = []; lines.forEach((line, n) => { if (n) t += 0.22; for (const c of line) { list.push({ c, t, d: 1 / CPS[l], o: openness(c) }); t += 1 / CPS[l] + (/[。.!！?？]/.test(c) && !/\d/.test(line[line.indexOf(c) + 1] || '') ? 0.22 : /[、,:]/.test(c) ? 0.1 : 0); } }); return { list, dur: t }; };
  const both = (f) => Object.fromEntries(LANGS.map((l) => [l, speechOf(f(l), l)])), longest = (sp) => max(...LANGS.map((l) => sp[l].dur));
  const HI = both((l) => inLang(S.HELLO, l).split('\n')), BYE = both((l) => inLang(S.FINALE, l).split('\n')), TALK = JOBS.map((j) => both((l) => [j.company, j.role, j.period, j.text].map((o) => inLang(o, l))));

  /* ---------- timetable: raise -> window opens -> text is spoken -> a moment to finish reading -> push ---------- */
  const HI_AT = 0.8, HI_END = HI_AT + longest(HI) + 1.1;
  let at = HI_END + 0.6; const PLAN = JOBS.map((j, i) => { const s = at, open = s + 0.4, talk = open + 0.5, push = talk + longest(TALK[i]) + 2.6; at = push + 1.35; return { i, side: sideOf(i), s, open, talk, push, hit: push + 0.09 }; });
  const FIN = at, BYE_AT = FIN + 0.7, BYE_END = BYE_AT + longest(BYE), END = BYE_END + 2.5, hold = (i) => (i < JOBS.length ? PLAN[i].push - 0.5 : END);
  const CUES = [{ t: 0, p: 'wave' }, { t: HI_END, p: 'stand', d: 0.6 }];
  PLAN.forEach((p) => { const k = p.side < 0 ? 'L' : 'R'; CUES.push({ t: p.s, p: 'raise' + k, d: 0.6 }, { t: p.push - 0.42, p: 'ready' + k, d: 0.4 }, { t: p.push, p: 'push' + k, d: 0.26 }, { t: p.push + 0.7, p: 'stand', d: 0.55 }); });
  CUES.push({ t: FIN, p: 'cheer', d: 0.5 }, { t: FIN + 1.7, p: 'heart', d: 0.6 });
  const jobAt = (t) => { let i = -1; PLAN.forEach((p) => { if (t >= p.s) i = p.i; }); return t >= FIN ? JOBS.length : i; };

  /* ---------- words ---------- */
  const card = $('#card'), says = $('#says'), fx = $('#fx'), g2 = fx.getContext('2d');
  $('#rail ol').innerHTML = JOBS.map((_, i) => `<li><button type="button"><b>${i + 1}</b><span></span></button></li>`).join('');
  const rail = [...document.querySelectorAll('#rail li')], el = (tag, text, box) => { const e = document.createElement(tag); e.textContent = text; box.append(e); return e; };
  let shown = -1, spoken = null, cardText = [], sayText = [], ready = false, playing = false, still = false;
  const playLabel = () => $('#play').setAttribute('aria-label', S.word(playing ? 'pause' : 'play'));
  function words() {
    const ol = $('#script ol'); ol.textContent = '';
    JOBS.forEach((j, i) => { const li = document.createElement('li'); el('h2', say(j.company), li); el('p', `${say(j.role)} / ${say(j.period)}`, li); el('p', say(j.text), li); ol.append(li); rail[i].firstChild.setAttribute('aria-label', `${i + 1} ${say(j.company)}`); rail[i].querySelector('span').textContent = say(j.company); });
    $('#script > p').textContent = say(S.FINALE).replace(/\n/g, S.lang === 'ja' ? '' : ' '); playLabel(); shown = -1; spoken = null;
  }
  words();
  function plain(why) { console.warn('3D view unavailable:', why); root.classList.add('plain'); }

  /* ---------- motion preference, shared with the story page ---------- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const allowed = () => { try { return localStorage.getItem('story-motion') === '1'; } catch (e) { return false; } };
  still = calm.matches && !allowed(); S.onLang(words); root.classList.toggle('still', still);

  /* ---------- renderer ---------- */
  const ask = new URLSearchParams(location.search), cv = $('#film');
  const software = (() => { try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)), l = g.getExtension('WEBGL_lose_context'); l && l.loseContext(); return /basic render|swiftshader|llvmpipe|softpipe|software/i.test(n); } catch (e) { return false; } })();
  const lite = (S.lite = ask.has('lite') || (software && !ask.has('full')));
  let R; try { const context = cv.getContext('webgl2', { alpha: false, antialias: !lite, powerPreference: 'high-performance' }); if (!context) throw new Error('WebGL2 not available'); R = new T3.WebGLRenderer({ canvas: cv, context }); } catch (e) { return plain(e.message); }
  R.shadowMap.enabled = !lite; R.shadowMap.type = T3.PCFSoftShadowMap;
  const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(24, 1, 1, 200), EL = 0.09; let dpr = lite ? 0.8 : min(devicePixelRatio || 1, 2);

  /* ---------- stage ---------- */
  /* [ground, horizon, sky] for the greeting, each job in turn, and the finale */
  const PAL = [['#93d38b', '#e3f7e0', '#79c9f0'], ['#7fcbd8', '#d8f4f4', '#55b2e6'], ['#ffcf5c', '#fff1c4', '#ffb547'], ['#c4aeea', '#ffe6d6', '#98a6f0'], ['#7ccfa8', '#dff7ea', '#4fbda0']].map((r) => r.map((c) => new T3.Color(c))), LAST = ['#ff9ab4', '#ffe7ae', '#ff7da8'].map((c) => new T3.Color(c));
  const TONE = ['#4b9fe8', '#ffc93c', '#b79be8', '#6cc17c'], palOf = (i) => (i < 0 ? PAL[0] : i >= JOBS.length ? LAST : PAL[1 + (i % 4)]);
  const W = {}, c1 = new T3.Color();
  function build() {
    const flat = () => new T3.MeshToonMaterial({ color: '#fff', gradientMap: S.plain.gradientMap });
    W.sky = new T3.Mesh(new T3.SphereGeometry(90, 32, 24), new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, uniforms: { a: { value: new T3.Color() }, b: { value: new T3.Color() } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'uniform vec3 a,b; varying vec3 d;\nvoid main(){ gl_FragColor = vec4(mix(a,b,smoothstep(-.02,.4,normalize(d).y)),1.);\n#include <colorspace_fragment>\n}' }));
    W.ground = new T3.Mesh(new T3.PlaneGeometry(260, 160).rotateX(-PI / 2), flat()); W.ground.receiveShadow = true; scene.add(W.sky, W.ground);
    W.hill = flat(); { const k = kit(); for (let i = 0; i < 9; i++) { const r = rnd(i + 3); k.add(G.ball(), '#ffffff', [-32 + i * 8 + r * 4, -1.2, -20 - r * 4], [0, 0, 0], [6 + r * 4, 3 + r * 1.8, 5]); } scene.add(new T3.Mesh(k.geo(), W.hill)); }
    W.disc = flat(); W.rim = flat(); [[3.1, 0.09, W.rim], [2.9, 0.14, W.disc]].forEach(([r, h, m]) => { const o = new T3.Mesh(G.cyl(r, r, h, 0.04, 72), m); o.receiveShadow = true; scene.add(o); });
    const k = kit(); P.tree(k, -5.6, -6.4, 1.5); P.tree(k, 5.8, -6.8, 1.6, '#7fcf86'); P.bush(k, -2.7, -2.6, 0.6); P.bush(k, 2.8, -2.7, 0.65, '#7fcf86'); [[-2.3, -0.9], [2.35, -0.8], [-1.9, 1.3], [2.0, 1.25]].forEach(([x, z], j) => P.flower(k, x, z, ['#f58d9b', '#ffc93c', '#ffffff'][j % 3])); scene.add(k.mesh());
    W.cloudM = toon({ emissive: new T3.Color('#ffffff'), emissiveIntensity: 0.12 }); W.clouds = [...Array(6)].map((_, i) => { const m = new T3.Mesh(P.cloudGeo(), W.cloudM); m.userData = { x: -13 + i * 5.2, s: rnd(i + 9) }; m.scale.setScalar(0.9 + rnd(i) * 0.7); m.position.set(0, 5.6 + rnd(i + 5) * 2.4, -13); scene.add(m); return m; });
    W.bear = new Bear('me'); scene.add(W.bear.root); W.heart = P.heart(); W.heart.position.set(0, 0.83, 0.68); W.bear.hip.add(W.heart);
    if (lite) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(60,40,80,.4)'); r.addColorStop(1, 'rgba(60,40,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const m = new T3.Mesh(new T3.PlaneGeometry(1.9, 1.3).rotateX(-PI / 2), new T3.MeshBasicMaterial({ map: new T3.CanvasTexture(c), transparent: true, depthWrite: false })); m.position.y = 0.16; scene.add(m); }
    const hemi = new T3.HemisphereLight('#ffffff', '#e4e0f6', 0.62 * PI), key = new T3.DirectionalLight('#fff6e6', 0.46 * PI); key.position.set(-4.2, 9, 6.6); key.target.position.set(0, 1, 0); key.castShadow = !lite; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 }); key.shadow.normalBias = 0.035; key.shadow.bias = -0.0004; scene.add(hemi, key, key.target);
  }

  /* ---------- layout: windows beside the bear, or above it on narrow screens ---------- */
  const L = {};
  function layout() {
    const w = innerWidth, h = innerHeight; let ppu = (h * 0.56) / 2.45, inner = 1.42 * ppu, room = w / 2 - inner - 14; L.stack = room < 250;
    if (L.stack) ppu = (h * 0.36) / 2.45; const feet = L.stack ? h - max(138, h * 0.16) : h * 0.84;
    Object.assign(L, { w, h, ppu, feet, head: feet - 2.5 * ppu, cw: L.stack ? min(w - 24, 460) : min(room, 460) });
    L.top = L.stack ? 12 : 66; L.bottom = L.stack ? L.head - 10 : h - (h < 460 ? 56 : 84); L.inner = inner;
    R.setPixelRatio(dpr); R.setSize(w, h, false); const r = min(devicePixelRatio || 1, 2); fx.width = w * r; fx.height = h * r; g2.setTransform(r, 0, 0, r, 0, 0);
    const view = h / ppu, dist = view / (2 * tan((cam.fov * PI) / 360)), cy = (feet - h / 2) / ppu + 0.14; cam.aspect = w / h; cam.position.set(0, cy + sin(EL) * dist, cos(EL) * dist); cam.lookAt(0, cy, 0); cam.near = max(1, dist - 14); cam.far = dist + 110; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); W.sky.position.copy(cam.position);
    S.shared.ink.value = clamp((view / h) * 1.45, 0.006, 0.022); shown = -1; spoken = null;
  }
  const px = (x, y, z) => { const v = new T3.Vector3(x, y, z).project(cam); return [(v.x * 0.5 + 0.5) * L.w, (0.5 - v.y * 0.5) * L.h]; };

  /* ---------- letters ---------- */
  /* words (and a Japanese character with the punctuation that must follow it) stay on one line */
  const WORD = /\s|[（(]?[A-Za-z0-9][A-Za-z0-9.,%&/’'\-]*[、。）,.:]*|[（(]?.[、。！？ーぁぃぅぇぉっゃゅょァィゥェォッャュョ）),.:]*/gu;
  function letters(box, lines) {
    box.textContent = ''; const out = [];
    lines.forEach((line, n) => { if (n) box.append(document.createElement('br')); (line.match(WORD) || []).forEach((w) => { if (/^\s$/.test(w)) { box.append(' '); out.push({ el: null }); return; } const g = document.createElement('span'); g.className = 'w'; for (const c of w) out.push({ el: el('i', c, g), was: -1 }); box.append(g); }); }); return out;
  }
  const measure = (box, list) => { box.style.transform = 'none'; const b = box.getBoundingClientRect(); list.forEach((q) => { if (!q.el) return; const r = q.el.getBoundingClientRect(); q.x = r.left - b.left + r.width / 2; q.y = r.top - b.top + r.height / 2; }); };
  /* one entrance per speech. u runs 0..1 while a letter arrives; m is the bear's mouth, seen from the letter */
  const bounce = (u) => (u < 0.55 ? (u / 0.55) ** 2 : 1 - 0.32 * sin(PI * seg(u, 0.55, 1)));
  const ENTER = {
    pop: (u) => ({ transform: `scale(${ease.back(u, 3).toFixed(3)})` }),
    drop: (u, m, n) => ({ transform: `translateY(${((bounce(u) - 1) * 2.2).toFixed(3)}em) rotate(${((1 - u) * (n % 2 ? 28 : -28)).toFixed(1)}deg)` }),
    flip: (u, m, n, tone) => ({ transform: `perspective(5em) rotateY(${((1 - ease.out(u)) * -270).toFixed(1)}deg)`, background: u < 0.4 ? tone : '' }),
    glow: (u, m, n, tone) => ({ transform: `scale(${(1 + (1 - ease.out(u)) * 1.7).toFixed(3)})`, filter: `blur(${((1 - u) * 5).toFixed(1)}px)`, textShadow: `0 0 ${(12 * (1 - u)).toFixed(1)}px ${tone}, 0 0 ${(24 * (1 - u)).toFixed(1)}px ${tone}` }),
    fly: (u, m, n) => { const e = 1 - ease.out(u); return { transform: `translate(${(m[0] * e).toFixed(1)}px,${(m[1] * e - sin(PI * u) * 34).toFixed(1)}px) rotate(${(e * 300 * (n % 2 ? 1 : -1)).toFixed(1)}deg) scale(${(0.4 + 0.6 * u + sin(PI * u) * 0.9).toFixed(3)})` }; },
    swing: (u, m, n) => ({ transform: `rotate(${(cos(u * PI * 2.5) * (1 - u) * 80).toFixed(1)}deg)`, transformOrigin: '50% -40%' }),
    rise: (u) => ({ transform: `translateY(${((1 - ease.out(u)) * 1.6).toFixed(3)}em) scaleY(${(0.2 + 0.8 * ease.back(u, 2)).toFixed(3)})` }),
    rainbow: (u, m, n) => ({ transform: `translateY(${(-sin(PI * u) * 0.9).toFixed(3)}em) scale(${(1 + sin(PI * u) * 0.5).toFixed(3)})`, color: u < 0.92 ? `hsl(${(n * 23) % 360} 85% 52%)` : '' }),
  };
  const JOB_FX = ['drop', 'flip', 'glow', 'fly', 'swing', 'rise'], jobFx = (i) => JOB_FX[i % JOB_FX.length], IN = { pop: 0.32, drop: 0.42, flip: 0.42, glow: 0.5, fly: 0.5, swing: 0.55, rise: 0.36, rainbow: 0.6 };
  const PROPS = ['transform', 'filter', 'textShadow', 'color', 'background', 'transformOrigin'];
  function type(list, speech, t, fx, mouth, ox, oy, tone) {
    list.forEach((q, n) => { if (!q.el) return; const u = still ? 1 : seg(t, speech.list[n].t, speech.list[n].t + IN[fx]), state = u <= 0 ? 0 : u >= 1 ? 2 : 1; if (state !== 1 && q.was === state) return; q.was = state; const st = q.el.style; PROPS.forEach((k) => { st[k] = ''; }); st.opacity = state === 0 ? 0 : state === 2 ? 1 : min(1, u * 4); if (state === 1) Object.assign(st, ENTER[fx](u, [mouth[0] - ox - q.x, mouth[1] - oy - q.y], n, tone)); });
  }
  /* what is being said right now: [speech, seconds into it] */
  const talkAt = (T) => { const l = S.lang; if (T < HI_END) return [HI[l], T - HI_AT]; if (T >= FIN) return [BYE[l], T - BYE_AT]; const p = PLAN.find((q) => T >= q.talk && T < q.push - 0.42); return p ? [TALK[p.i][l], T - p.talk] : null; };
  /* the mouth moves from letter to letter exactly as they appear, and shuts when the text stops */
  function mouthAt(T) {
    const a = talkAt(T); if (!a || a[1] < 0) return null; const [sp, t] = a, L2 = sp.list; if (t >= sp.dur) return null;
    let lo = 0, hi = L2.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (L2[mid].t <= t) lo = mid; else hi = mid - 1; }
    const q = L2[lo], u = clamp((t - q.t) / q.d); if (t > q.t + q.d) return 0.06; if (S.lang === 'ja') return 0.06 + q.o * 0.94 * sin(PI * u);
    const prev = lo ? L2[lo - 1].o : 0; return max(0.06, lerp(prev, q.o, smooth(min(1, u * 1.6))));
  }

  /* ---------- job window ---------- */
  function fill(p) {
    if (shown === p.i) return; shown = p.i; const j = JOBS[p.i];
    card.classList.toggle('sample', !!j.sample); card.style.setProperty('--tone', TONE[p.i % 4]); cardText = [['h2', j.company], ['.role', j.role], ['.period', j.period], ['.text', j.text]].flatMap(([q, t]) => letters(card.querySelector(q), [say(t)]));
    /* long text: shrink a little until the window fits */
    card.style.width = L.cw + 'px'; let fs = clamp(L.w * 0.0135, L.stack ? 16 : 14, 20); do { card.style.setProperty('--fs', fs + 'px'); L.ch = card.offsetHeight; fs -= 0.5; } while (L.ch > L.bottom - L.top && fs >= 11);
    L.cx = L.stack ? (p.side < 0 ? 12 : L.w - 12 - L.cw) : p.side < 0 ? L.w / 2 - L.inner - L.cw : L.w / 2 + L.inner;
    L.cy = L.stack ? max(L.top, L.bottom - L.ch) : clamp(L.feet - 1.5 * L.ppu - L.ch / 2, L.top, max(L.top, L.bottom - L.ch)); measure(card, cardText);
  }
  function windows(T) {
    const p = PLAN.find((q) => T >= q.open && T < q.hit + 0.8); if (!p) { card.style.visibility = 'hidden'; return; }
    fill(p); const a = ease.back(seg(T, p.open, p.open + 0.5), 1.2), k = seg(T, p.hit, p.hit + 0.75), go = k * 0.45 + k * k * 0.55, s = p.side;
    const squash = k > 0 ? 0.12 * (1 - seg(k, 0, 0.25)) : 0, x = L.cx + s * go * (L.w * 0.5 + L.cw), y = L.cy - sin(k * PI * 0.7) * L.h * 0.09 + k * k * L.h * 0.05;
    card.style.transformOrigin = L.stack ? `${s < 0 ? 62 : 38}% 100%` : `${s < 0 ? 100 : 0}% 60%`;
    card.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(s * k * 24).toFixed(2)}deg) skewX(${(-s * 9 * sin(k * PI)).toFixed(2)}deg) scale(${(max(0.01, a) * (1 - squash) * (1 - 0.25 * k)).toFixed(4)},${(max(0.01, a) * (1 - 0.25 * k)).toFixed(4)})`;
    card.style.opacity = min(1, a * 2) * (1 - smooth(seg(k, 0.55, 1))); card.style.visibility = 'visible';
    type(cardText, TALK[p.i][S.lang], T >= p.push - 0.42 ? 1e9 : T - p.talk, jobFx(p.i), L.mouth, L.cx, L.cy, TONE[p.i % 4]);
  }

  /* ---------- the push: a shock ring, speed lines and bits of the window, all travelling the way it went ---------- */
  const star = (x, y, r, a) => { g2.beginPath(); for (let i = 0; i < 8; i++) { const q = a + (i * PI) / 4, d = i % 2 ? r * 0.42 : r; g2.lineTo(x + cos(q) * d, y + sin(q) * d); } g2.closePath(); g2.fill(); };
  function effects(T, clock) {
    g2.clearRect(0, 0, L.w, L.h); if (still) return; const u = L.ppu / 165;
    const p = PLAN.find((q) => T >= q.hit && T < q.hit + 1.3);
    if (p) {
      fill(p); const t = T - p.hit, s = p.side, [hx, hy] = L.stack ? [L.w / 2 + s * L.ppu * 1.05, L.head + L.ppu * 0.5] : px(s * 1.3, 1.32, 0.35), my = L.cy + L.ch / 2, tone = TONE[p.i % 4], cols = [tone, '#ffffff', '#ffd23f', '#f58d9b'];
      g2.lineCap = 'round';
      for (let j = 0; j < 2; j++) { const k = seg(t, j * 0.09, 0.5 + j * 0.09); if (k <= 0 || k >= 1) continue; const e = ease.out(k); g2.globalAlpha = 1 - k; g2.strokeStyle = j ? tone : '#ffffff'; g2.lineWidth = 11 * u * (1 - k) + 1; g2.beginPath(); g2.ellipse(hx + s * e * 70 * u, hy, 34 * u + e * 46 * u, 50 * u + e * 120 * u, 0, s > 0 ? -PI / 2 : PI / 2, s > 0 ? PI / 2 : (PI * 3) / 2); g2.stroke(); }
      for (let j = 0; j < 16; j++) { const d = rnd(j + 5) * 0.16, k = seg(t, d, d + 0.55); if (k <= 0 || k >= 1) continue; const y = my + (rnd(j + 31) - 0.5) * L.ch * 1.15, from = L.w / 2 + s * L.ppu * (L.stack ? 0.2 : 1.3), far = L.w * (0.5 + rnd(j) * 0.35), a = from + s * far * ease.io(k), b = from + s * far * ease.out(min(1, k * 1.5)); g2.globalAlpha = 0.95 * (1 - k * k); g2.strokeStyle = cols[j % 3 ? 1 : 0]; g2.lineWidth = (2.5 + rnd(j + 9) * 5) * u; g2.beginPath(); g2.moveTo(a, y); g2.lineTo(b, y); g2.stroke(); }
      for (let j = 0; j < 46; j++) { const k = seg(t, rnd(j + 60) * 0.1, 0.85 + rnd(j + 70) * 0.4); if (k <= 0 || k >= 1) continue; const e = ease.out(k), x = lerp(hx, L.cx + L.cw / 2, rnd(j + 80) * 0.7) + s * e * L.w * (0.16 + rnd(j + 90) * 0.5), y = lerp(hy, my, 0.6) + (rnd(j + 100) - 0.5) * L.ch * (0.5 + e * 1.1) + k * k * 130 * u; g2.globalAlpha = 1 - smooth(seg(k, 0.6, 1)); g2.fillStyle = cols[j % 4]; const r = (5 + rnd(j + 110) * 8) * u, q = k * 8 * s + j; if (j % 3) { g2.save(); g2.translate(x, y); g2.rotate(q); g2.scale(1, abs(cos(q * 1.3)) * 0.8 + 0.2); g2.fillRect(-r, -r * 0.65, r * 2, r * 1.3); g2.restore(); } else star(x, y, r * 1.35, q); }
    }
    if (T > FIN) { const on = smooth(seg(T, FIN, FIN + 0.8)) * (T < BYE_END ? 0.55 : 1); for (let j = 0; j < 90; j++) { const v = 60 + rnd(j) * 80, y = ((clock * v + rnd(j + 200) * (L.h + 40)) % (L.h + 40)) - 20, x = rnd(j + 300) * L.w + sin(clock * 1.4 + j) * 14, q = clock * 2.4 + j; g2.globalAlpha = on; g2.fillStyle = ['#4b9fe8', '#ffd23f', '#ffffff', '#6cc17c', '#b79be8'][j % 5]; g2.save(); g2.translate(x, y); g2.rotate(q); g2.scale(1, abs(cos(q)) * 0.8 + 0.2); g2.fillRect(-5, -3.5, 10, 7); g2.restore(); } }
    g2.globalAlpha = 1; fx.style.zIndex = T >= BYE_END ? 2 : ''; /* confetti falls behind the finished line */ sparks(T, u);
  }

  function speech(T) {
    const fin = T >= FIN, o = fin ? S.FINALE : S.HELLO, k = fin ? pop(T, BYE_AT - 0.35) : pop(T, HI_AT - 0.4, HI_END - 0.3); if (k < 0.01) { says.style.visibility = 'hidden'; return; }
    if (spoken !== o) { spoken = o; sayText = letters(says.firstElementChild, say(o).split('\n')); L.sw = says.offsetWidth; L.sh = says.offsetHeight; measure(says, sayText); }
    L.sx = (L.w - L.sw) / 2; L.sy = max(8, L.head - L.sh - L.ppu * (fin ? 0.3 : 0.12)); type(sayText, (fin ? BYE : HI)[S.lang], T - (fin ? BYE_AT : HI_AT), fin ? 'rainbow' : 'pop', L.mouth, L.sx, L.sy, '#f58d9b');
    says.style.transformOrigin = '50% 110%'; says.style.transform = `translate(${L.sx.toFixed(1)}px,${L.sy.toFixed(1)}px) scale(${k.toFixed(4)})`; says.style.visibility = 'visible';
  }

  /* little sparks around each letter as it arrives; every entrance has its own kind */
  function sparks(T, u) {
    const p = PLAN.find((q) => T >= q.talk && T < q.push - 0.42), bubble = T < HI_END || T >= FIN; if (!p && !bubble) return;
    const fin = T >= FIN, kind = p ? jobFx(p.i) : fin ? 'rainbow' : 'pop', list = p ? cardText : sayText, sp = p ? TALK[p.i][S.lang] : (fin ? BYE : HI)[S.lang], t = T - (p ? p.talk : fin ? BYE_AT : HI_AT), ox = p ? L.cx : L.sx, oy = p ? L.cy : L.sy, tone = p ? TONE[p.i % 4] : '#f58d9b', fs = p ? parseFloat(card.style.getPropertyValue('--fs')) : 18, late = kind === 'drop' ? 0.2 : 0;
    list.forEach((q, n) => {
      if (!q.el || q.x === undefined) return; const k = (t - sp.list[n].t - late) / 0.6; if (k <= 0 || k >= 1) return; const x = ox + q.x, y = oy + q.y, e = ease.out(k), r1 = rnd(n + 11), r2 = rnd(n + 57), out = (r1 - 0.5) * 2; g2.globalAlpha = (1 - k) * 0.95; g2.fillStyle = g2.strokeStyle = tone; g2.lineWidth = 2;
      if (kind === 'drop') [-1, 1].forEach((d) => { g2.beginPath(); g2.arc(x + d * e * fs * (0.7 + r1), y + fs * 0.6 - sin(PI * k) * fs * 0.5 * r2, fs * 0.17 * (1 - k * 0.6), 0, 7); g2.fill(); });
      else if (kind === 'flip') { if (n % 4) return; const r = fs * (0.25 + e * 0.5); g2.save(); g2.translate(x, y - fs * 0.6 - e * fs * 1.1); g2.rotate(e * 1.6 * (out > 0 ? 1 : -1)); g2.strokeStyle = '#e09a00'; g2.strokeRect(-r / 2, -r / 2, r, r); g2.restore(); }
      else if (kind === 'glow') star(x + out * e * fs * 1.7, y + (r2 - 0.5) * 2 * e * fs * 1.6, fs * (0.15 + 0.42 * sin(PI * k)), k * 2);
      else if (kind === 'fly') for (let j = 0; j < 4; j++) { const a = 1 - ease.out(clamp(k * 1.2 - j * 0.07)); if (a <= 0.01) continue; g2.globalAlpha = 0.7 * (1 - k) * (1 - j / 5); g2.beginPath(); g2.arc(x + (L.mouth[0] - x) * a, y + (L.mouth[1] - y) * a - sin(PI * k) * 34, fs * 0.2 * (1 - j / 6), 0, 7); g2.fill(); }
      else if (kind === 'swing') { g2.beginPath(); g2.arc(x, y - fs * 0.6, fs * (0.5 + e), PI * 0.25, PI * 0.75); g2.stroke(); }
      else if (kind === 'rise' || kind === 'pop') { g2.beginPath(); g2.arc(x + out * fs * 0.8, y - e * fs * (1 + r2 * 1.4), fs * (0.1 + 0.22 * r1) * (1 + k), 0, 7); g2.stroke(); }
      else { g2.fillStyle = `hsl(${(n * 23) % 360} 90% 60%)`; const a = r1 * PI * 2; [0, 2.1, 4.2].forEach((d) => star(x + cos(a + d) * e * fs * 2.6, y + sin(a + d) * e * fs * 2.2, fs * 0.3 * (1 - k * 0.5), k * 3)); }
    }); g2.globalAlpha = 1;
  }

  /* ---------- one frame ---------- */
  function draw(T, clock) {
    const i = jobAt(T), p = PLAN[i], n = i >= 0 ? (p ? p.s : FIN) : 0, A = palOf(i - 1), B = palOf(i), k = i < 0 ? 1 : smooth(seg(T, n - 0.3, n + 0.7)), mix = (q) => c1.copy(A[q]).lerp(B[q], k), U = W.sky.material.uniforms;
    W.ground.material.color.copy(mix(0)); W.disc.color.copy(c1).lerp(col('#ffffff'), 0.62); W.rim.color.copy(c1).lerp(col('#ffffff'), 0.25); U.a.value.copy(mix(1)); W.hill.color.copy(W.ground.material.color).lerp(c1, 0.35); S.shared.rim.value.copy(c1); S.shared.rimK.value = 0.1; U.b.value.copy(mix(2));
    W.clouds.forEach((m) => { m.position.x = m.userData.x + sin(clock * 0.12 + m.userData.s * 9) * 0.8; });
    const b = W.bear, s = p ? p.side : 0, look = p ? smooth(seg(T, p.s, p.s + 0.4)) * (1 - smooth(seg(T, p.push + 0.8, p.push + 1.2))) : 0, glance = p ? 0.5 + 0.5 * fade(T, p.push - 0.5, p.push + 1, 0.2) + 0.25 * sin((T - p.s) * 1.1) : 0;
    b.pose(CUES, T); const reachUp = p && L.stack ? fade(T, p.push - 0.05, p.push + 0.9, 0.2) * 0.3 : 0, lift = { d: [0, reachUp, 0], wag: still ? 0 : sin(T * 2.6) * 0.13 * look * (1 - (p ? smooth(seg(T, p.push - 0.6, p.push - 0.4)) : 0)) };
    const bl = (clock + 0.7) % 3.9, blink = bl < 0.14 ? sin((bl / 0.14) * PI) : 0, lips = mouthAt(T), effort = p ? fade(T, p.push - 0.35, p.push + 0.35, 0.12) : 0;
    let hop = 0; if (T > FIN && !still) [0.1, 0.65, 1.2].forEach((t) => { const q = seg(T, FIN + t, FIN + t + 0.5); hop += 0.32 * 4 * q * (1 - q); });
    b.apply({ x: 0, y: 0.14 + hop, z: 0, yaw: s * look * 0.12, squash: 1 + sin(clock * 2.1) * 0.006, look: [s * look * 0.42 * glance, T > FIN ? 0 : -0.05 * look], tilt: sin(clock * 0.9) * 0.018, eyes: T > FIN + 0.4 ? 'smile' : effort > 0.5 ? 'squint' : 'open', blink, mouth: still ? 0.6 : lips !== null ? lips : T >= BYE_END ? 0.75 : max(0.06, effort), brow: effort * 0.25, browY: 0.01, air: hop, clock, L: s < 0 ? lift : {}, R: s > 0 ? lift : {} });
    const hv = pop(T, FIN + 1.9); W.heart.visible = hv > 0.01; W.heart.scale.setScalar(max(0.001, hv * (1 + 0.03 * max(0, sin(clock * 4.6))) * 0.92));
    const jolt = p && !still ? fade(T, p.hit, p.hit + 0.35, 0.1) : 0; cam.position.x = -s * jolt * 0.05 + sin(T * 70) * jolt * 0.02;
    R.render(scene, cam); L.mouth = [L.w / 2 + s * look * L.ppu * 0.12, L.feet - 1.42 * L.ppu]; windows(T); speech(T); effects(T, clock);
    root.classList.toggle('over', T > BYE_END + 0.6 || (still && T >= FIN)); $('#next').disabled = T >= FIN;
    rail.forEach((li, j) => { li.className = j < i ? 'did' : j === i ? 'now' : ''; li.firstChild.toggleAttribute('aria-current', j === i); });
  }

  /* ---------- time and controls ---------- */
  let T = 0, clock = 0, last = 0, wipe = null, stopAt = 1e9, skip = null;
  const setPlay = (v) => { playing = v; root.classList.toggle('playing', v); playLabel(); };
  const run = (stop = 1e9) => { stopAt = stop; setPlay(true); };
  const jump = (t) => { skip = null; if (still) { T = t; draw(T, clock); } else if (!wipe) wipe = { a: 0, t, done: false }; };
  const go = (i) => { if (still) jump(hold(i)); else { stopAt = 1e9; jump(PLAN[i].s); } };
  /* "next" makes the bear push the window away right now; when paused, it stops again at the next one */
  function next() {
    if (!ready || wipe || T >= FIN) return; const i = jobAt(T); if (still) return jump(hold(i + 1));
    const wasPlaying = playing && stopAt > END; if (i < 0) { T = max(T, HI_END); } else if (T < PLAN[i].push - 0.42) skip = i;
    run(wasPlaying ? 1e9 : hold(i + 1));
  }
  $('#next').onclick = next; card.onclick = next;
  $('#again').onclick = () => { if (still) return jump(hold(0)); run(); jump(0); };
  $('#play').onclick = () => { if (!ready) return; if (still) { still = false; root.classList.remove('still'); try { localStorage.setItem('story-motion', '1'); } catch (e) { /* private mode */ } T = 0; return run(); } if (!playing && T >= END) { run(); return jump(0); } playing ? setPlay(false) : run(); };
  rail.forEach((li, i) => { li.firstChild.onclick = () => { if (ready) go(i); }; });
  addEventListener('keydown', (e) => { if (!ready) return; if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); $('#play').click(); } if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') go(clamp(jobAt(T) - 1, 0, JOBS.length - 1)); });
  function tick(ms) {
    requestAnimationFrame(tick); const dt = min(0.05, (ms - last) / 1000); last = ms; if (still) return; clock += dt;
    if (playing && !(wipe && !wipe.done)) T += dt;
    if (skip !== null) { const p = PLAN[skip]; if (T >= p.s + 0.95) { T = max(T, p.push - 0.42); skip = null; } }
    if (T >= min(stopAt, END)) { T = min(stopAt, END); if (playing) setPlay(false); }
    if (wipe) { const D = Math.hypot(innerWidth, innerHeight) * 0.62, w = $('#wipe'); wipe.a += dt / 0.4; w.style.visibility = 'visible'; if (wipe.a >= 1 && !wipe.done) { wipe.done = true; T = wipe.t; if (!playing) run(hold(max(0, jobAt(T)))); } w.style.setProperty('--r', ((wipe.a < 1 ? 1 - ease.io(wipe.a) : ease.io(clamp(wipe.a - 1.1))) * D).toFixed(1) + 'px'); if (wipe.a > 2.12) { wipe = null; w.style.visibility = 'hidden'; } }
    draw(T, clock);
  }

  /* ---------- load ---------- */
  (async () => {
    const bar = $('#load b'), rest = () => new Promise((r) => setTimeout(r)), parts = S.parts;
    try {
      const f = '経歴紹介会社ABCabc'; await Promise.race([Promise.all(['900', '700'].map((w) => document.fonts.load(`${w} 40px "Zen Maru Gothic"`, f))).catch(() => 0), new Promise((r) => setTimeout(r, 2500))]);
      const jobs = [parts.head, parts.ears, parts.fur, S.HAND.build, P.heartGeo, P.cloudGeo]; for (let i = 0; i < jobs.length; i++) { jobs[i](); bar.style.transform = `scaleX(${((i + 1) / (jobs.length + 1)).toFixed(3)})`; await rest(); }
      build(); layout(); if (still) T = hold(0); draw(T, clock);
    } catch (e) { console.error(e); return plain(e.message); }
    addEventListener('resize', () => { layout(); draw(T, clock); }); document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => { shown = -1; spoken = null; if (still) draw(T, clock); });
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); }); S.onLang(() => draw(T, clock));
    calm.addEventListener('change', () => { still = calm.matches && !allowed(); root.classList.toggle('still', still); if (still) { setPlay(false); T = hold(clamp(jobAt(T), 0, JOBS.length)); draw(T, clock); } });
    root.classList.add('on'); ready = true; window.ready = 1;
    if (!ask.has('hold')) { if (!still) run(); requestAnimationFrame((t) => { last = t; tick(t); }); }
  })();
  /* for checking single frames: open ?hold and call Story.seek(seconds) */
  S.plan = { PLAN, FIN, END, HI_AT, HI_END, BYE_AT, BYE_END, TALK }; S.mouthAt = mouthAt; S.now = () => ({ T, playing }); S.seek = (t) => { T = clock = t; draw(t, t); };
})();
