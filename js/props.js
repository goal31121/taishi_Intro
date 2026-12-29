/* props.js — everything the bears touch, plus scenery pieces. */
(() => {
  const S = window.Story, { D, sculpt, kit, toy, group, G, once, toon, picture, stroke, INK, FONT, PI2 = Math.PI * 2 } = S;
  const { sin, cos, abs, max, min, sqrt, PI } = Math, T3 = THREE, P = (S.P = {});
  const C = (S.C = { green: '#5fb760', leaf: '#6cc17c', mint: '#a8e0bd', pink: '#f58d9b', rose: '#ffc4c9', blue: '#4b9fe8', sky: '#a9d8f8', sun: '#ffc93c', orange: '#ff9a3c', wood: '#f2c48d', bark: '#c98f5f', white: '#fffdfa', grey: '#d9dbe3', steel: '#b9bdc9', dark: '#46464d', red: '#e8505b', violet: '#b79be8' });
  const bare = { line: null };

  /* ---------- puffy symbols from the banner ---------- */
  /* two soft lobes meeting in a point, puffed like a cushion */
  const lobe = (x, y) => { const h = S.clamp(((x - 0.225) * -0.225 + (y - 0.17) * -0.53) / (0.225 ** 2 + 0.53 ** 2)); return sqrt((x - 0.225 + 0.225 * h) ** 2 + (y - 0.17 + 0.53 * h) ** 2 + 0.006) - 0.31 + 0.2 * h; };
  const heartF = (x, y, z) => { const d = D.smin(lobe(x, y), lobe(-x, y), 0.09); return D.extr(d, z * (1 + 0.55 * (x * x + y * y)), 0.235, 0.225); };
  P.heartGeo = () => once('heart', () => {
    const k = kit(); k.add(sculpt(heartF, [-0.62, -0.56, -0.3], [0.62, 0.56, 0.3], 32, C.pink));
    k.add(stroke([[-0.37, 0.2], [-0.33, 0.29], [-0.24, 0.35]], 0.034, '#ffffff', heartF, -0.012, 0.6)); k.add(G.ball(), '#ffffff', [-0.395, 0.1, S.onSurface(heartF, -0.395, 0.1, 0.6)], [0, 0, 0], [0.028, 0.03, 0.014]);
    return k.geo();
  });
  P.heart = () => toy(P.heartGeo());
  const starPts = (() => { const o = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const a = (i * PI) / 2, u = j / 8, p = [cos(a), sin(a)], q = [cos(a + PI / 2), sin(a + PI / 2)], w = 0.1, c = [(p[0] + q[0]) * w, (p[1] + q[1]) * w], v = 1 - u; o.push([v * v * p[0] + 2 * v * u * c[0] + u * u * q[0], v * v * p[1] + 2 * v * u * c[1] + u * u * q[1]]); } return o; })();
  P.starGeo = () => once('star', () => { const f = D.poly(starPts.map(([x, y]) => [x * 0.78, y])); return sculpt((x, y, z) => D.extr(f(x, y) - 0.1, z, 0.17, 0.12), [-1, -1.2, -0.25], [1, 1.2, 0.25], 28, C.sun); });
  P.starLo = () => once('starLo', () => { const k = [], n = 8, o = starPts.filter((_, i) => i % 4 === 0); const p = [0, 0, 0.16]; o.forEach(([x, y]) => p.push(x * 0.85, y, 0)); for (let i = 0; i < n; i++) k.push(0, i + 1, ((i + 1) % n) + 1); const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setIndex(k); g.computeVertexNormals(); return g; });
  P.star = (c) => toy(P.starGeo(), { w: 0.8 });
  const qPts = (() => { const o = []; for (let i = 0; i <= 14; i++) { const a = PI * 0.92 - (i / 14) * PI * 1.42; o.push([cos(a) * 0.24, 0.26 + sin(a) * 0.24]); } o.push([0.01, -0.06], [0, -0.17]); return o; })();
  P.question = () => toy(once('q', () => { const l = D.line(qPts); return sculpt((x, y, z) => min(sqrt(l(x, y) ** 2 + z * z) - 0.095, sqrt(x * x + (y + 0.42) ** 2 + z * z) - 0.105), [-0.4, -0.58, -0.16], [0.4, 0.66, 0.16], 28, '#5aa7ea'); }));
  P.dropGeo = (c) => once('drop' + c, () => sculpt((x, y, z) => D.cap(x, y, z, 0, -0.06, 0, 0, 0.17, 0, 0.1, 0.015), [-0.16, -0.22, -0.16], [0.16, 0.24, 0.16], 14, c));
  P.drop = (c) => toy(P.dropGeo(c), { w: 0.8 });
  const arrowF = (() => { const f = D.poly([[-0.75, 0.24], [0.05, 0.24], [0.05, 0.56], [0.75, 0], [0.05, -0.56], [0.05, -0.24], [-0.75, -0.24]]); return (x, y, z) => D.extr(f(x, y) - 0.05, z, 0.2, 0.12); })();
  P.arrow = () => toy(once('arrow', () => sculpt(arrowF, [-0.95, -0.75, -0.3], [0.95, 0.75, 0.3], 28, '#57b85a')));
  const checkF = (() => { const l = D.line([[-0.26, 0.02], [-0.07, -0.18], [0.28, 0.22]]); return (x, y, z) => sqrt(l(x, y) ** 2 + z * z) - 0.085; })();
  P.check = () => toy(once('check', () => sculpt(checkF, [-0.4, -0.32, -0.12], [0.42, 0.36, 0.12], 22, C.green)));
  P.burst = (c = C.orange) => { const g = group(); [[-0.5, 0], [0, 0.12], [0.5, 0]].forEach(([a, e]) => { const k = kit(); k.add(once('ray' + c, () => sculpt((x, y, z) => D.cap(x, y, z, 0, 0, 0, 0, 0.27, 0, 0.034, 0.05), [-0.1, -0.1, -0.1], [0.1, 0.36, 0.1], 14, c))); const m = toy(k.geo(), { w: 0.6 }); m.position.set(sin(a) * (0.34 + e), cos(a) * (0.34 + e), 0); m.rotation.z = -a; g.add(m); }); return g; };

  P.bulb = () => {
    const g = group(), glow = toon({ emissive: new T3.Color('#ffcf4a'), emissiveIntensity: 0 });
    const glass = toy(once('bulbG', () => sculpt((x, y, z) => D.smin(sqrt(x * x + (y - 0.12) ** 2 + z * z) - 0.27, D.cap(x, y, z, 0, -0.08, 0, 0, -0.2, 0, 0.14), 0.12), [-0.34, -0.4, -0.34], [0.34, 0.46, 0.34], 20, '#ffe27a')), { mat: glow });
    const k = kit(); k.add(G.cyl(0.13, 0.145, 0.19, 0.03), C.steel, [0, -0.47, 0]); k.add(G.tor(0.142, 0.018), '#8d92a0', [0, -0.35, 0], [PI / 2, 0, 0]); k.add(G.tor(0.138, 0.018), '#8d92a0', [0, -0.42, 0], [PI / 2, 0, 0]);
    k.add(G.ball(), '#6b707e', [0, -0.48, 0], [0, 0, 0], [0.07, 0.05, 0.07]); k.add(stroke([[-0.08, 0.02, 0.26], [-0.05, 0.14, 0.275], [0, 0.04, 0.28], [0.05, 0.14, 0.275], [0.08, 0.02, 0.26]], 0.017, '#f0603f'));
    const rays = group(); for (let i = 0; i < 7; i++) { const a = -PI * 0.68 + (i / 6) * PI * 1.36, m = new T3.Mesh(G.ball(), new T3.MeshBasicMaterial({ color: '#ff9a3c' })); m.scale.set(0.026, 0.085, 0.026); m.position.set(sin(a) * 0.47, 0.12 + cos(a) * 0.47, 0); m.rotation.z = -a; rays.add(m); }
    g.add(glass, k.mesh(), rays); g.userData = { glow, rays }; return g;
  };

  /* ---------- hand-held ---------- */
  P.envelope = () => {
    const k = kit(); k.add(G.box(0.74, 0.5, 0.07, 0.03), '#fffaf0');
    [[[-0.34, 0.2], [0, -0.04], [0.34, 0.2]], [[-0.34, -0.2], [-0.1, 0.01]], [[0.34, -0.2], [0.1, 0.01]]].forEach((p) => k.add(stroke(p.map(([x, y]) => [x, y, 0.037]), 0.009, '#d8b98f')));
    k.add(P.heartGeo(), null, [0, -0.03, 0.045], [0, 0, 0], 0.2); return k.mesh();
  };
  P.magnifier = () => {
    const g = group(), k = kit(); k.add(G.tor(0.34, 0.052), '#3a3a42', [0, 0.72, 0]); k.add(G.tor(0.335, 0.02), '#6a6a76', [0, 0.72, 0.045]);
    k.add(G.cyl(0.045, 0.045, 0.2, 0.02), '#8c8f9b', [0, 0.2, 0]); k.add(G.cyl(0.07, 0.06, 0.42, 0.05), '#3a3a42', [0, -0.2, 0]); g.add(k.mesh());
    const L = kit(); L.add(G.cyl(0.32, 0.32, 0.02, 0.008), '#e4f4ff', [0, 0.72, -0.01], [PI / 2, 0, 0]);
    L.add(G.ball(), '#1b1518', [0.05, 0.71, 0.018], [0, 0, 0], [0.115, 0.15, 0.018]); L.add(G.ball(), '#ffffff', [0.015, 0.77, 0.036], [0, 0, 0], [0.044, 0.048, 0.008]); L.add(G.ball(), '#ffffff', [0.09, 0.66, 0.035], [0, 0, 0], [0.02, 0.022, 0.006]);
    L.add(stroke([[-0.25, 0.7, 0.022], [-0.22, 0.83, 0.022], [-0.12, 0.93, 0.022]], 0.017, '#8cc8f5')); L.add(stroke([[-0.17, 0.64, 0.022], [-0.155, 0.71, 0.022]], 0.013, '#8cc8f5'));
    g.add(new T3.Mesh(L.geo(), S.plain)); return g;
  };
  P.pompom = () => toy(once('pom', () => {
    const k = kit(); k.add(G.ball(), '#ffb92e', [0, 0, 0], [0, 0, 0], 0.27); const n = 110, q = new T3.Quaternion(), e = new T3.Euler(), u = new T3.Vector3(0, 1, 0), v = new T3.Vector3(), pet = new T3.SphereGeometry(1, 5, 4);
    for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, r = sqrt(1 - y * y), a = i * 2.39996; v.set(cos(a) * r, y, sin(a) * r); e.setFromQuaternion(q.setFromUnitVectors(u, v)); k.add(pet, i % 3 ? '#ffd84f' : '#ffc53a', [v.x * 0.3, v.y * 0.3, v.z * 0.3], [e.x, e.y, e.z], [0.055, 0.12, 0.055]); }
    return k.geo();
  }), { w: 0.8 });
  P.stamp = () => { const k = kit(); k.add(G.cyl(0.36, 0.36, 0.14, 0.04), '#b93b45', [0, 0, 0]); k.add(G.cyl(0.3, 0.2, 0.42, 0.06), C.red, [0, 0.13, 0]); k.add(G.ball(), C.red, [0, 0.66, 0], [0, 0, 0], [0.27, 0.25, 0.27]); k.add(G.ball(), '#ffffff', [-0.09, 0.75, 0.2], [0, 0, 0], [0.05, 0.05, 0.02]); return k.mesh(); };

  /* ---------- paper ---------- */
  const label = (g, t, y, s, c = '#3a3034') => { g.fillStyle = c; g.font = `900 ${s}px ${FONT}`; g.fillText(t, 0, y); };
  /* lettering in the current language, from PROPS in story.js */
  const word = (g, k, y, c) => { const [t, s] = S.tr(S.PROPS)[k]; label(g, t, y, s, c); };
  const rule = (g, x0, x1, y, c, w = 0.05) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); };
  P.card = (kind) => {
    const bg = { goal: '#ffd9dc', func: '#d3ebff', image: '#fff0b8' }[kind], g = group(toy(G.box(0.86, 0.86, 0.08, 0.06), { mat: S.plain }));
    g.children[0].geometry = S.paint(g.children[0].geometry.clone(), bg); g.children[0].userData.ink.geometry = g.children[0].geometry;
    const p = picture(0.8, 0.8, (c) => {
      word(c, kind, 0.25);
      if (kind === 'goal') { [['#f0606c', 0.2], ['#ffffff', 0.14], ['#f0606c', 0.075]].forEach(([q, r]) => { c.fillStyle = q; c.beginPath(); c.arc(0, -0.1, r, 0, 7); c.fill(); }); }
      if (kind === 'func') { c.translate(0, -0.1); c.fillStyle = '#4b9fe8'; for (let i = 0; i < 8; i++) { c.rotate(PI / 4); c.fillRect(-0.045, -0.225, 0.09, 0.12); } c.beginPath(); c.arc(0, 0, 0.16, 0, 7); c.fill(); c.fillStyle = bg; c.beginPath(); c.arc(0, 0, 0.07, 0, 7); c.fill(); }
      if (kind === 'image') { c.fillStyle = '#ffffff'; c.strokeStyle = '#e0a11b'; c.lineWidth = 0.03; c.beginPath(); c.roundRect(-0.25, -0.3, 0.5, 0.38, 0.05); c.fill(); c.stroke(); c.fillStyle = '#ffb52e'; c.beginPath(); c.arc(0.11, -0.19, 0.05, 0, 7); c.fill(); c.fillStyle = '#6cc17c'; c.beginPath(); c.moveTo(-0.2, 0.05); c.lineTo(-0.06, -0.16); c.lineTo(0.06, -0.01); c.lineTo(0.11, -0.07); c.lineTo(0.2, 0.05); c.fill(); }
    }); p.position.z = 0.043; g.add(p); return g;
  };
  P.contract = () => {
    const g = group(toy(once('paper', () => S.paint(G.box(1.42, 1.86, 0.08, 0.04).clone(), '#fffdf6')))), p = picture(1.36, 1.8, (c) => {
      word(c, 'contract', -0.64); rule(c, -0.2, 0.2, -0.47, '#f58d9b', 0.03);
      [-0.28, -0.12, 0.04].forEach((y, i) => rule(c, -0.48, [0.48, 0.42, 0.2][i], y, '#d5d2cb', 0.055)); rule(c, -0.48, -0.1, 0.5, '#b8b4ac', 0.02); c.strokeStyle = '#4b6fae'; c.lineWidth = 0.028; c.beginPath(); c.moveTo(-0.44, 0.44); c.bezierCurveTo(-0.36, 0.26, -0.34, 0.54, -0.26, 0.4); c.bezierCurveTo(-0.2, 0.3, -0.2, 0.5, -0.12, 0.4); c.stroke();
    });
    p.position.z = 0.043; const m = picture(0.74, 0.74, (c) => { c.strokeStyle = '#dd3a48'; c.lineWidth = 0.045; c.beginPath(); c.arc(0, 0, 0.31, 0, 7); c.stroke(); word(c, 'stamp', 0.015, '#dd3a48'); });
    m.position.set(0.3, -0.45, 0.047); m.rotation.z = 0.14; m.renderOrder = 2; g.add(p, m); g.userData.mark = m; return g;
  };
  P.quote = () => {
    const g = group(toy(once('paper2', () => S.paint(G.box(0.98, 1.22, 0.06, 0.04).clone(), '#fffdf6')))), p = picture(0.94, 1.18, (c) => {
      word(c, 'quote', -0.4); [-0.17, -0.02, 0.13].forEach((y, i) => { rule(c, -0.33, 0.02 - i * 0.05, y, '#d5d2cb', 0.05); rule(c, 0.18, 0.33, y, '#a9d8f8', 0.05); }); c.fillStyle = '#ffe9a8'; c.beginPath(); c.roundRect(-0.37, 0.27, 0.74, 0.21, 0.05); c.fill(); const [cur, cs] = S.tr(S.PROPS).money; c.fillStyle = '#e2603a'; c.font = `900 ${cs}px ${FONT}`; c.fillText(cur, -0.2, 0.38); rule(c, -0.05, 0.26, 0.375, '#f0a03c', 0.06);
    }); p.position.z = 0.033; g.add(p); return g;
  };

  /* ---------- the service being built: one window that travels through the whole story ---------- */
  P.service = () => {
    const root = group(), k = kit(); k.add(G.box(2.6, 1.8, 0.13, 0.1), '#ffffff'); root.add(k.mesh());
    const bl = [], add = (geo, c, x, y, z) => { const mat = toon({ vertexColors: false, color: c }), m = toy(geo, { mat, w: 0.75 }), g = group(m); g.position.set(x, y, z); root.add(g); bl.push({ g, m, mat, c: new T3.Color(c), x, y, z, home: new T3.Vector3(x, y, z) }); return g; };
    add(G.box(2.4, 0.22, 0.08, 0.05), C.green, 0, 0.73, 0.08);
    const hero = add(G.box(1.24, 0.78, 0.1, 0.06), '#ffc4c9', -0.54, 0.16, 0.09); const ht = P.heart(); ht.scale.setScalar(0.52); ht.position.z = 0.1; hero.add(ht);
    add(G.box(0.92, 0.15, 0.08, 0.06), '#4c4a57', 0.68, 0.45, 0.085); add(G.box(0.92, 0.09, 0.07, 0.04), '#c9ccd8', 0.68, 0.25, 0.08); add(G.box(0.7, 0.09, 0.07, 0.04), '#c9ccd8', 0.57, 0.11, 0.08);
    add(G.box(0.56, 0.2, 0.11, 0.09), C.pink, 0.52, -0.12, 0.1);
    add(G.box(0.72, 0.44, 0.1, 0.06), '#8fcbf6', -0.8, -0.56, 0.09); add(G.box(0.72, 0.44, 0.1, 0.06), '#ffd55e', 0, -0.56, 0.09); add(G.box(0.72, 0.44, 0.1, 0.06), '#93d9a2', 0.8, -0.56, 0.09);
    const d = kit(); [C.red, C.sun, '#ffffff'].forEach((c, i) => d.add(G.ball(), c, [-1.08 + i * 0.13, 0, 0.045], [0, 0, 0], [0.045, 0.045, 0.02])); bl[0].g.add(d.mesh({ w: 0.5 }));
    const frame = group(), f = kit(), R = 0.022; const HX = 0.36, HY = 0.18, L = 4 * (HX + HY); for (let i = 0; i < 16; i++) { let d = ((i + 0.5) / 16) * L, x, y, h = false; if (d < 2 * HX) { x = d - HX; y = HY; } else if ((d -= 2 * HX) < 2 * HY) { x = HX; y = HY - d; h = true; } else if ((d -= 2 * HY) < 2 * HX) { x = HX - d; y = -HY; } else { d -= 2 * HX; x = -HX; y = d - HY; h = true; } f.add(G.ball(), '#ff4f6a', [x, y, 0], [0, 0, 0], h ? [R, 0.044, R] : [0.044, R, R]); }
    frame.add(new T3.Mesh(f.geo(), S.plain)); frame.position.set(0.52, -0.12, 0.2); root.add(frame);
    const bar = group(), bk = kit(); bk.add(G.box(2.2, 0.24, 0.12, 0.12), '#ffffff'); bar.add(bk.mesh()); const fl = toy(S.paint(G.box(2.08, 0.15, 0.12, 0.07).clone(), C.green), { w: 0.5 }); const fg = group(fl); fl.position.x = 1.04; fg.position.set(-1.04, 0, 0.04); bar.add(fg); bar.position.set(0, -1.16, 0.1); root.add(bar);
    const checks = [[-0.54, 0.16], [0.95, 0.38], [0.52, -0.12], [0.8, -0.56]].map(([x, y]) => { const c = P.check(); c.position.set(x, y, 0.28); root.add(c); return c; });
    root.userData = { bl, frame, bar, fill: fg, checks }; return root;
  };

  /* ---------- furniture ---------- */
  P.laptop = () => {
    const g = group(), k = kit(); k.add(G.box(1.12, 0.055, 0.76, 0.027), '#c9ccd6'); k.add(G.box(0.94, 0.02, 0.34, 0.01), '#7c808e', [0, 0.026, -0.1]); k.add(G.box(0.3, 0.02, 0.16, 0.01), '#aeb2be', [0, 0.026, -0.29]);
    const lid = group(), l = kit(); l.add(G.box(1.12, 0.76, 0.045, 0.022), '#c9ccd6', [0, 0.38, 0]); l.add(G.cyl(0.075, 0.075, 0.01, 0.003), '#ffffff', [0, 0.4, 0.02], [PI / 2, 0, 0]);
    const scr = new T3.Mesh(new T3.PlaneGeometry(1.02, 0.64), new T3.MeshBasicMaterial({ color: '#e6f6ff' })); scr.position.set(0, 0.4, -0.0245); scr.rotation.y = PI; lid.add(l.mesh(), scr); lid.position.set(0, 0.02, 0.37); lid.rotation.x = 0.36; g.add(k.mesh(), lid); return g;
  };
  P.desk = () => { const k = kit(); k.add(G.box(2.5, 0.11, 1.15, 0.05), C.wood, [0, 0.5, 0]); k.add(G.box(2.2, 0.42, 0.08, 0.03), '#e5ad72', [0, 0.24, 0.4]); [-1, 1].forEach((s) => k.add(G.box(0.1, 0.46, 0.96, 0.03), '#d99c60', [s * 1.12, 0.23, 0])); return k.mesh(); };
  P.mug = (c) => { const k = kit(); k.add(G.cyl(0.1, 0.115, 0.22, 0.025), c); k.add(G.tor(0.065, 0.02), c, [0.13, 0.11, 0]); k.add(G.cyl(0.09, 0.09, 0.01, 0.003), '#8a5a3c', [0, 0.215, 0]); return k.mesh({ w: 0.8 }); };
  P.table = () => { const k = kit(); k.add(G.cyl(0.62, 0.62, 0.09, 0.04), C.wood, [0, 0.6, 0]); k.add(G.cyl(0.07, 0.07, 0.6, 0.02), C.bark); k.add(G.cyl(0.34, 0.3, 0.07, 0.03), C.bark); return k.mesh(); };
  P.lamp = () => { const k = kit(); k.add(G.cyl(0.16, 0.16, 0.04, 0.02), '#ef7d8b'); k.add(stroke([[0, 0.03, 0], [-0.1, 0.3, 0], [0.02, 0.55, 0], [0.16, 0.62, 0]], 0.022, '#5b5a66')); k.add(G.cyl(0.2, 0.07, 0.2, 0.02), '#ef7d8b', [0.22, 0.46, 0], [0, 0, 0.35]); return k.mesh(); };

  P.rocket = () => {
    const g = group(), k = kit(); k.add(G.lathe([[0.001, 0.12], [0.34, 0.16], [0.52, 0.7], [0.54, 1.3], [0.44, 1.95], [0.24, 2.45], [0.001, 2.72]]), C.white); g.add(k.mesh());
    const n = kit(); n.add(G.lathe([[0.45, 1.92], [0.355, 2.2], [0.245, 2.46], [0.12, 2.68], [0.001, 2.78]]), C.red); n.add(G.ball(), C.sun, [0, 2.83, 0], [0, 0, 0], 0.09);
    const fin = once('fin', () => { const f = D.poly([[0, 0], [0.5, -0.32], [0.52, 0.12], [0.06, 0.72]]); return sculpt((x, y, z) => D.extr(f(x, y) - 0.04, z, 0.09, 0.06), [-0.14, -0.46, -0.16], [0.66, 0.86, 0.16], 22, C.red); });
    for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + PI / 4; n.add(fin, null, [cos(a) * 0.4, 0.36, sin(a) * 0.4], [0, -a, 0]); }
    n.add(G.tor(0.23, 0.05), C.steel, [0, 1.42, 0.5]); n.add(G.ball(), C.sky, [0, 1.42, 0.47], [0, 0, 0], [0.22, 0.22, 0.09]); n.add(stroke([[-0.12, 1.45, 0.555], [-0.09, 1.52, 0.55], [-0.03, 1.56, 0.545]], 0.016, '#ffffff')); n.add(P.heartGeo(), null, [0, 0.82, 0.5], [0, 0, 0], 0.4); n.add(G.cyl(0.24, 0.3, 0.14, 0.03), '#6d7080'); g.add(n.mesh());
    const fl = group(); [['#ff8a3c', 0.3, 1.2], ['#ffd54d', 0.2, 0.85], ['#fff7d6', 0.11, 0.5]].forEach(([c, r, h], i) => { const m = new T3.Mesh(new T3.SphereGeometry(1, 20, 14), new T3.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false })); m.scale.set(r, h * 0.62, r); m.position.y = -h * 0.42; m.renderOrder = i; fl.add(m); }); fl.position.y = 0.06; g.add(fl); g.userData.flame = fl; return g;
  };

  /* ---------- scenery (merged into the station kits) ---------- */
  const leafG = () => once('leaf', () => sculpt((x, y, z) => { let d = D.ell(x, y, z, 0.62, 0.66, 0.6); [[0.42, -0.2, 0.1, 0.42], [-0.42, -0.16, 0.08, 0.44], [0.12, 0.42, 0.02, 0.42], [-0.05, -0.22, 0.4, 0.42], [0.0, -0.2, -0.36, 0.42]].forEach(([a, b, c, r]) => { d = D.smin(d, sqrt((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) - r, 0.1); }); return d; }, [-1, -0.9, -0.95], [1, 1, 0.95], 18));
  P.cloudGeo = () => once('cloud', () => sculpt((x, y, z) => { let d = 9; [[0, 0.12, 0, 0.62], [0.68, 0, 0.05, 0.44], [-0.7, -0.02, 0, 0.46], [1.18, -0.12, 0, 0.27], [-1.2, -0.14, 0, 0.28], [0.3, 0.3, -0.1, 0.42]].forEach(([a, b, c, r]) => { d = D.smin(d, sqrt((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) - r, 0.16); }); return D.smax(d, -0.34 - y, 0.12); }, [-1.6, -0.5, -0.75], [1.6, 0.95, 0.75], 26, '#ffffff'));
  P.tree = (k, x, z, s = 1, c = C.leaf) => { k.add(G.cyl(0.13, 0.1, 1.1, 0.03), C.bark, [x, 0, z], [0, 0, 0], s); k.add(leafG(), c, [x, 1.75 * s, z], [0, x * 3, 0], s); };
  P.bush = (k, x, z, s = 0.5, c = C.leaf) => k.add(leafG(), c, [x, 0.4 * s, z], [0, x * 2, 0], [s * 1.25, s * 0.85, s]);
  P.flower = (k, x, z, c = C.pink) => { k.add(G.cyl(0.02, 0.02, 0.26, 0.005, 8), C.green, [x, 0, z]); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; k.add(G.box(0.1, 0.1, 0.05, 0.05), c, [x + cos(a) * 0.075, 0.3 + sin(a) * 0.075, z]); } k.add(G.box(0.08, 0.08, 0.08, 0.04), C.sun, [x, 0.3, z + 0.015]); };
  P.house = (k, x, z) => {
    k.add(G.box(3.3, 2.5, 2.0, 0.12), '#fff3e2', [x, 1.25, z]); k.add(G.box(3.7, 0.28, 2.4, 0.12), '#ef7d8b', [x, 2.6, z]); k.add(G.box(3.0, 0.5, 1.8, 0.16), '#f79aa5', [x, 2.9, z]);
    for (let i = 0; i < 7; i++) k.add(G.box(0.49, 0.1, 0.8, 0.05), i % 2 ? '#ffffff' : C.pink, [x - 1.44 + i * 0.48, 2.02, z + 1.3], [0.45, 0, 0]);
    k.add(G.box(0.86, 1.5, 0.12, 0.06), '#9ad0f2', [x + 0.9, 0.78, z + 1.0]); k.add(G.ball(), C.sun, [x + 0.6, 0.76, z + 1.09], [0, 0, 0], 0.05);
    k.add(G.box(1.5, 1.0, 0.1, 0.06), '#ffffff', [x - 0.65, 1.12, z + 1.0]); k.add(G.box(1.34, 0.84, 0.12, 0.04), '#bfe6fa', [x - 0.65, 1.12, z + 1.0]); k.add(G.box(0.06, 0.86, 0.14, 0.02), '#ffffff', [x - 0.65, 1.12, z + 1.0]);
    k.add(G.cyl(0.5, 0.5, 0.12, 0.05), '#ffffff', [x, 3.55, z + 0.86], [PI / 2, 0, 0]); k.add(P.heartGeo(), null, [x, 3.53, z + 1.0], [0, 0, 0], 0.62);
  };
  P.mailbox = (k, x, z) => { k.add(G.cyl(0.06, 0.06, 0.85, 0.02), '#ffffff', [x, 0, z]); k.add(G.box(0.5, 0.42, 0.66, 0.18), C.red, [x, 1.0, z]); k.add(G.box(0.34, 0.06, 0.04, 0.02), '#7d2630', [x, 1.05, z + 0.32]); };
  P.parasol = (k, x, z) => { k.add(G.cyl(0.05, 0.05, 3.3, 0.02), '#ffffff', [x, 0, z]); for (let i = 0; i < 10; i++) { const g = once('par', () => new T3.SphereGeometry(1, 8, 12, 0, PI / 5, 0, PI / 2)); k.add(g, i % 2 ? '#ffffff' : '#4bb0dd', [x, 2.75, z], [0, (i * PI) / 5, 0], [1.75, 0.75, 1.75]); } k.add(G.ball(), '#4bb0dd', [x, 3.55, z], [0, 0, 0], 0.1); };
  P.plant = (k, x, z, s = 1) => { k.add(G.cyl(0.2, 0.27, 0.4, 0.05), '#ffffff', [x, 0, z], [0, 0, 0], s); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.add(G.ball(), i % 2 ? C.leaf : C.green, [x + cos(a) * 0.2 * s, (0.75 + (i % 3) * 0.14) * s, z + sin(a) * 0.2 * s], [sin(a) * 0.6, 0, -cos(a) * 0.6], [0.11 * s, 0.36 * s, 0.07 * s]); } };
  P.balloon = (c) => { const k = kit(); k.add(G.ball(), c, [0, 0, 0], [0, 0, 0], [0.36, 0.43, 0.36]); k.add(G.cyl(0.07, 0.02, 0.08, 0.01, 12), c, [0, -0.5, 0]); k.add(G.ball(), '#ffffff', [-0.14, 0.17, 0.28], [0, 0, 0], [0.05, 0.08, 0.03]); k.add(G.cyl(0.008, 0.008, 1.5, 0.002, 6), '#ffffff', [0, -2, 0]); return k.mesh(); };
  P.gear = (c, n = 9) => { const k = kit(); k.add(G.tor(0.34, 0.14), c); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; k.add(G.box(0.2, 0.2, 0.24, 0.05), c, [cos(a) * 0.52, sin(a) * 0.52, 0], [0, 0, a]); } return k.mesh(); };
})();
