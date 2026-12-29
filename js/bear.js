/* bear.js — the two bears: sculpt, faces, and the rig that poses them (hands and arms live in hands.js). */
(() => {
  const S = window.Story, { D, sculpt, decal, stroke, kit, toy, group, G, col, INK, clamp, lerp, seg, smooth, once, Hand, SHAPE, limb, tube, reach } = S, HS = S.HAND.SIZE;
  const { sin, cos, abs, sqrt, max, min, PI } = Math, T3 = THREE;
  const WHITE = '#fffdfa', PINK = '#f7a6a8', SUIT = '#46464d', LAPEL = '#55555e', NAVY = '#2f2f35', RED = '#ea4a36', TONGUE = '#f9a7a0', TIE = '#2b7cd0';
  const mixc = (() => { const c = new T3.Color(); return (a, b, k) => c.copy(col(a)).lerp(col(b), k); })();

  /* ---------- sculpts ---------- */
  const headF = (x, y, z) => {
    const ax = abs(x), sx = sqrt(x * x + 0.012);
    let d = D.smin(D.ell(x, y - 0.04, z, 0.74, 0.6, 0.61), D.ell(sx - 0.29, y + 0.17, z - 0.05, 0.48, 0.42, 0.49), 0.25);
    d = D.smin(d, D.ell(x, y + 0.13, z - 0.55, 0.17, 0.12, 0.11), 0.14);
    d = D.smin(d, D.ell(ax - 0.5, y - 0.5, z + 0.02, 0.215, 0.215, 0.14), 0.07);
    return D.smax(d, -D.ell(ax - 0.52, y - 0.525, z - 0.222, 0.15, 0.15, 0.115), 0.05);
  };
  const headC = (x, y, z) => {
    const ax = abs(x);
    if (z > 0) { const e = sqrt(((ax - 0.385) / 0.17) ** 2 + ((y + 0.135) / 0.105) ** 2); return mixc('#ffa7a9', WHITE, smooth(seg(e, 0.1, 1.05))); }
    return col(WHITE);
  };
  const furF = (x, y, z) => {
    let d = D.smin(D.ell(x, y - 0.7, z, 0.47, 0.46, 0.41), D.ell(x, y - 1.05, z, 0.36, 0.3, 0.31), 0.2);
    return D.smin(d, len3(x, y - 0.5, z + 0.43) - 0.1, 0.06);
  };
  const len3 = (x, y, z) => sqrt(x * x + y * y + z * z);
  const suitF = (x, y, z) => {
    const fl = 1 + 0.1 * clamp((0.75 - y) / 0.4);
    let d = D.smin(D.ell(x / fl, y - 0.74, z / fl, 0.5, 0.52, 0.43), D.ell(x, y - 1.06, z, 0.4, 0.3, 0.33), 0.2);
    return D.smax(d, 0.4 - y, 0.06);
  };
  const seatF = (x, y, z) => D.smin(D.ell(x, y - 0.46, z, 0.43, 0.24, 0.36), 9, 0.1);

  const parts = {
    head: () => once('head', () => sculpt(headF, [-0.86, -0.72, -0.74], [0.86, 0.82, 0.78], 34, headC)),
    ears: () => once('ears', () => { const k = kit(); [-1, 1].forEach((s) => k.add(decal(shape((q) => q.absellipse(s * 0.522, 0.53, 0.122, 0.122, 0, PI * 2)), headF, S.lite ? 0.017 : 0.006, PINK, { edge: 0.05 }))); return k.geo(); }),
    fur: () => once('fur', () => sculpt(furF, [-0.56, 0.16, -0.62], [0.56, 1.42, 0.5], 24, WHITE)),
    suit: () => once('suit', () => sculpt(suitF, [-0.66, 0.3, -0.56], [0.66, 1.44, 0.56], 26, SUIT)),
    seat: () => once('seat', () => sculpt(seatF, [-0.5, 0.18, -0.42], [0.5, 0.74, 0.42], 16, NAVY)),
  };

  /* ---------- face ---------- */
  function shape(fn) { const s = new T3.Shape(); fn(s); return s; }
  const MY = -0.185;
  const mouthShape = (g, tongue) => shape((s) => {
    if (tongue) { s.moveTo(-0.052, MY - 0.125); s.quadraticCurveTo(0, MY - 0.075, 0.052, MY - 0.125); s.quadraticCurveTo(0.035, MY - 0.182, 0, MY - 0.184); s.quadraticCurveTo(-0.035, MY - 0.182, -0.052, MY - 0.125); return; }
    s.moveTo(-0.098 - g, MY + g); s.quadraticCurveTo(-0.045, MY - 0.045 + g, 0, MY - 0.006 + g); s.quadraticCurveTo(0.045, MY - 0.045 + g, 0.098 + g, MY + g);
    s.bezierCurveTo(0.09 + g, MY - 0.12, 0.055 + g, MY - 0.195 - g, 0, MY - 0.197 - g); s.bezierCurveTo(-0.055 - g, MY - 0.195 - g, -0.09 - g, MY - 0.12, -0.098 - g, MY + g);
  });
  const OPEN = [0.04, 0.16, 0.32, 0.5, 0.75, 1];
  const mouths = (g) => {
    const p = g.attributes.position.array, sets = OPEN.map((m) => { const o = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const lift = p[i + 2] - S.onSurface(headF, p[i], p[i + 1], 1.2), x = p[i] * (0.72 + 0.28 * m), y = MY + (p[i + 1] - MY) * m; o[i] = x; o[i + 1] = y; o[i + 2] = S.onSurface(headF, x, y, 1.2) + lift; } return o; });
    return { g, sets };
  };
  const EX = 0.215, EY = -0.02;
  const faceParts = () => once('face', () => {
    const z = S.onSurface(headF, EX, EY, 1.2), f = {};
    const at = (g) => g.translate(0, 0, 0);
    f.z = z;
    const eye = (s) => { const k = kit(); k.add(G.ball(), '#1b1518', [0, 0, 0], [0, s * 0.3, 0], [0.054, 0.071, 0.03]); k.add(G.ball(), '#ffffff', [-0.016, 0.026, 0.024], [0, 0, 0], [0.02, 0.022, 0.012]); k.add(G.ball(), '#ffffff', [0.018, -0.024, 0.025], [0, 0, 0], [0.009, 0.01, 0.007]); return k.geo(); };
    const rel = (g, cx, cy) => at(g).translate(-cx, -cy, -z);
    const st = (pts, cx) => rel(stroke(pts.map(([x, y]) => [cx + x, EY + y]), 0.0165, INK, headF, 0.004), cx, EY);
    f.eye = {};
    [-1, 1].forEach((s) => {
      const c = s * EX, k = kit();
      k.add(st([[0.05 * s, 0.048], [0, 0.026], [-0.048 * s, 0.002]], c)); k.add(st([[0.05 * s, -0.044], [0, -0.022], [-0.048 * s, 0.002]], c));
      f.eye[s] = { open: eye(s), squint: k.geo(), closed: st([[-0.07, 0.012], [-0.036, -0.022], [0, -0.032], [0.036, -0.022], [0.07, 0.012]], c), smile: st([[-0.062, -0.026], [-0.034, 0.014], [0, 0.028], [0.034, 0.014], [0.062, -0.026]], c) };
    });
    f.brow = stroke([[-0.032, 0], [0, 0.008], [0.032, 0]], 0.0105, INK);
    const nz = S.onSurface(headF, 0, -0.098, 1.2), n = kit();
    n.add(G.ball(), '#1b1518', [0, -0.098, nz], [0, 0, 0], [0.05, 0.036, 0.03]); n.add(G.ball(), '#ffffff', [-0.013, -0.086, nz + 0.026], [0, 0, 0], [0.012, 0.007, 0.005]);
    n.add(stroke([[-0.105, MY + 0.012], [-0.062, MY - 0.026], [-0.024, MY - 0.016], [0, MY + 0.014]], 0.0115, INK, headF, 0.004));
    n.add(stroke([[0.105, MY + 0.012], [0.062, MY - 0.026], [0.024, MY - 0.016], [0, MY + 0.014]], 0.0115, INK, headF, 0.004));
    f.nose = n.geo();
    const m = kit(); m.add(decal(mouthShape(0.016), headF, 0.004, INK)); m.add(decal(mouthShape(0), headF, 0.009, RED)); m.add(decal(mouthShape(0, 1), headF, 0.013, TONGUE));
    f.mouth = mouths(m.geo());
    return f;
  });

  /* ---------- suit artwork ---------- */
  const poly = (...p) => shape((s) => { p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); });
  const suitArt = () => once('suitArt', () => {
    const k = kit(), o = { z0: 1 }, put = (sh, off, c) => k.add(decal(sh, suitF, off, c, o));
    put(poly([-0.24, 1.3], [0.24, 1.3], [0.014, 0.69], [-0.014, 0.69]), 0.004, '#ffffff');
    [-1, 1].forEach((s) => {
      const q = (a) => a.map(([x, y]) => [x * s, y]);
      const lap = q([[0.2, 1.32], [0.33, 1.2], [0.36, 1.06], [0.285, 1.035], [0.315, 0.985], [0.02, 0.66], [0.012, 0.7]]);
      put(poly(...lap), 0.013, LAPEL);
      k.add(stroke([...q([[0.36, 1.06], [0.285, 1.035]])], 0.008, INK, suitF, 0.014)); k.add(stroke(q([[0.285, 1.035], [0.315, 0.985]]), 0.008, INK, suitF, 0.014));
      k.add(stroke(q([[0.315, 0.985], [0.17, 0.82], [0.02, 0.66]]), 0.009, INK, suitF, 0.012)); k.add(stroke(q([[0.21, 1.3], [0.12, 1.0], [0.012, 0.69]]), 0.009, INK, suitF, 0.012));
      k.add(stroke(q([[0.33, 1.2], [0.36, 1.06]]), 0.008, INK, suitF, 0.014));
      put(poly(...q([[0.02, 1.17], [0.2, 1.3], [0.17, 1.02]])), 0.02, '#ffffff'); k.add(stroke(q([[0.025, 1.17], [0.17, 1.025]]), 0.007, INK, suitF, 0.022));
    });
    put(poly([-0.062, 1.17], [0.062, 1.17], [0.04, 1.08], [-0.04, 1.08]), 0.034, TIE);
    put(poly([-0.034, 1.08], [0.034, 1.08], [0.07, 0.8], [0, 0.71], [-0.07, 0.8]), 0.026, TIE);
    [[[-0.034, 1.08], [-0.052, 0.94], [-0.07, 0.8]], [[-0.07, 0.8], [0, 0.71]], [[0.07, 0.8], [0, 0.71]], [[0.034, 1.08], [0.052, 0.94], [0.07, 0.8]], [[-0.04, 1.08], [0.04, 1.08]], [[-0.062, 1.17], [-0.04, 1.08]], [[0.062, 1.17], [0.04, 1.08]]].forEach((p) => k.add(stroke(p, 0.0075, INK, suitF, 0.028)));
    k.add(stroke([[0, 0.67], [0.004, 0.55], [0.012, 0.42]], 0.008, INK, suitF, 0.004));
    [0.6, 0.5].forEach((y) => k.add(G.ball(), '#26262b', [0.05, y, S.onSurface(suitF, 0.05, y, 1)], [0, 0, 0], [0.022, 0.022, 0.012]));
    put(poly([0.24, 0.9], [0.34, 0.915], [0.335, 0.945], [0.3, 0.935], [0.27, 0.965], [0.245, 0.925]), 0.008, '#ffffff');
    return k.geo();
  });

  /* ---------- poses ----------
     arm(hand shape, wrist [out, up, front], finger direction, palm direction, elbow side) for the right arm; the left is mirrored */
  const REACH = 0.62, v3 = (a) => new T3.Vector3(...a), arm = (h, w, y, z, e, L = REACH) => ({ f: SHAPE[h], w: v3(w), y: v3(y), z: v3(z), e: v3(e), L });
  const hang = arm('relax', [0.57, 0.71, 0.14], [0.22, -0.95, 0.22], [-0.72, -0.1, -0.68], [0.32, 0.05, -1], 0.46);
  const both = (a, o = {}) => ({ L: a, R: a, ...o });
  const praying = arm('flat', [0.12, 0.73, 0.57], [-0.07, 0.95, 0.3], [-0.93, 0.0, -0.37], [0.55, -0.95, -0.15], 0.76);
  const clasped = arm('tuck', [0.262, 0.69, 0.57], [-0.76, 0.56, 0.32], [-0.36, 0.04, -0.93], [0.7, -0.85, -0.05], 0.72);
  const typing = arm('type', [0.265, 0.74, 0.6], [-0.03, -0.16, 0.98], [0, -0.98, -0.16], [0.85, -0.45, -0.4]);
  const punch = arm('fist', [0.8, 1.36, 0.3], [0.22, 0.95, 0.16], [-0.34, 0.02, 0.94], [0.9, -0.35, -0.25]);
  const POSE = {
    stand: both(hang),
    run: both(arm('fist', [0.5, 0.76, 0.2], [-0.12, 0.42, 0.9], [-0.95, 0.05, -0.15], [0.35, -0.35, -0.9]), { swing: 1, body: [0.16, 0, 0], head: [-0.08, 0, 0] }),
    pray: both(praying, { head: [0.05, 0, 0] }),
    bow: both(praying, { body: [0.42, 0, 0], head: [0.16, 0, 0] }),
    heart: both(arm('hold', [0.6, 0.72, 0.52], [-0.2, 0.42, 0.88], [-0.9, 0.05, -0.42], [0.8, -0.6, -0.2]), { body: [-0.05, 0, 0] }),
    chin: { L: arm('tuck', [0.27, 0.79, 0.52], [-0.58, 0.76, 0.3], [-0.3, -0.12, -0.94], [0.9, -0.5, 0.05]), R: hang, head: [0.03, 0.1, 0.1] },
    thumbs: { L: hang, R: arm('thumb', [0.68, 0.9, 0.46], [0.5, 0.2, 0.84], [-0.62, -0.05, 0.78], [0.35, -0.85, -0.4]), body: [-0.04, 0, 0], head: [-0.05, 0, 0.1] },
    point: { L: arm('point', [0.7, 0.92, 0.42], [0.1, 0.98, 0.16], [-0.3, 0, 0.95], [0.6, -0.75, -0.3]), R: hang, head: [-0.06, 0, -0.07] },
    clasp: both(clasped, { head: [0.1, 0, 0] }),
    claspBow: both(clasped, { body: [0.36, 0, 0], head: [0.2, 0, 0] }),
    type: both(typing, { body: [0.06, 0, 0], head: [0.04, 0, 0] }),
    magnify: { L: arm('grip', [0.52, 0.72, 0.6], [-0.1, -0.16, 0.98], [-0.95, 0.1, -0.1], [0.6, -0.7, -0.4]), R: hang, body: [0.08, 0, 0], head: [0.0, -0.08, -0.06] },
    ok: { L: arm('ok', [0.72, 0.96, 0.42], [0.16, 0.97, 0.16], [-0.2, 0, 0.97], [0.6, -0.75, -0.3]), R: hang, head: [-0.04, 0, -0.1] },
    fist: { L: punch, R: arm('fist', [0.46, 0.72, 0.36], [-0.3, 0.6, 0.74], [-0.86, 0, -0.35], [0.7, -0.5, -0.5]), body: [-0.06, 0, 0], head: [-0.12, 0, 0.05] },
    cheer: both(punch, { body: [-0.04, 0, 0], head: [-0.1, 0, 0] }),
    wave: { L: hang, R: arm('open', [0.76, 1.12, 0.42], [0.28, 0.95, 0.14], [-0.16, -0.05, 0.98], [0.75, -0.65, -0.2]), head: [-0.03, 0, 0.09] },
    hold: both(arm('hold', [0.47, 0.78, 0.5], [-0.12, 0.34, 0.93], [-0.96, 0.05, -0.2], [0.75, -0.6, -0.3])),
    offer: both(arm('hold', [0.47, 0.82, 0.6], [-0.12, 0.34, 0.93], [-0.96, 0.05, -0.2], [0.7, -0.65, -0.3]), { body: [0.1, 0, 0] }),
    toss: both(arm('palm', [0.44, 0.98, 0.6], [0.05, 0.66, 0.75], [-0.4, 0.62, -0.66], [0.7, -0.7, -0.2]), { body: [-0.03, 0, 0], head: [-0.08, 0, 0] }),
    show: { L: hang, R: arm('palm', [0.74, 0.82, 0.42], [0.74, 0.42, 0.52], [-0.2, 0.7, 0.68], [0.3, -0.9, -0.3]), head: [-0.02, 0.12, 0.06] },
    showL: { R: hang, L: arm('palm', [0.74, 0.82, 0.42], [0.74, 0.42, 0.52], [-0.2, 0.7, 0.68], [0.3, -0.9, -0.3]), head: [-0.02, -0.12, -0.06] },
    press: { L: typing, R: arm('point', [0.62, 1.1, 0.5], [0.04, 0.96, 0.28], [-0.25, -0.2, 0.94], [0.7, -0.7, -0.1]), body: [-0.06, 0, 0], head: [-0.06, 0, 0.08] },
    gasp: both(arm('spread', [0.62, 0.92, 0.46], [0.12, 0.97, 0.2], [-0.28, 0, 0.96], [0.75, -0.65, -0.1]), { body: [-0.1, 0, 0], head: [-0.08, 0, 0] }),
  };
  /* career page: raise a hand to present, draw it back to the chest, push outwards. The side is the bear's hand as seen on screen */
  [['L', -1], ['R', 1]].forEach(([k, s]) => {
    const one = (a, o) => ({ L: hang, R: hang, [k]: a, ...o });
    POSE['raise' + k] = one(arm('open', [0.8, 1.2, 0.4], [0.5, 0.85, 0.14], [-0.12, 0.1, 0.98], [0.75, -0.65, -0.2]), { body: [-0.03, 0, -0.03 * s], head: [-0.03, 0, -0.05 * s] });
    POSE['ready' + k] = one(arm('flat', [0.5, 0.98, 0.56], [0.05, 0.98, 0.18], [0.9, -0.05, 0.42], [0.7, -0.7, -0.2]), { body: [0.02, -0.16 * s, 0.07 * s], head: [0.03, 0, 0.03 * s] });
    POSE['push' + k] = one(arm('spread', [0.94, 1.1, 0.4], [0.42, 0.9, 0.1], [0.5, -0.12, 0.86], [0.4, -0.9, -0.2]), { body: [0.03, 0.14 * s, -0.13 * s], head: [0.02, 0, -0.05 * s] });
  });
  const Z3 = [0, 0, 0], PIVOT = 0.42, mt = new T3.Matrix4(), qa = new T3.Quaternion(), qb = new T3.Quaternion(), t0 = new T3.Vector3(), t1 = new T3.Vector3(), t2 = new T3.Vector3(), t3 = new T3.Vector3(), E1 = new T3.Vector3(), Fw = new T3.Vector3(), Hg = new T3.Vector3();
  /* the shoulder lifts and follows a little when the arm goes up or forward */
  const shoulder = (w, o) => { const k = smooth(seg(w.y, 0.95, 1.35)); return o.set(0.31 + 0.04 * k, 1.0 + 0.06 * k, 0.02 + 0.05 * smooth(seg(w.z, 0.2, 0.6))); };
  const frameOf = (y, x, q) => q.setFromRotationMatrix(mt.makeBasis(x, y, t3.crossVectors(x, y)));
  /* wrist angle is stored relative to the forearm, so hands always travel with their arm */
  for (const n in POSE) ['L', 'R'].forEach((k) => { const a = POSE[n][k]; if (a.q) return; reach(shoulder(a.w, t0), a.w, a.e, a.L, E1, Fw, Hg); frameOf(Fw, Hg, qa); const y = a.y.normalize(), x = t1.crossVectors(y, a.z).normalize(); frameOf(y, x, qb); a.q = qa.clone().invert().multiply(qb); a.bend = Fw.angleTo(y); });
  /* slow start, quick middle, tiny overshoot, soft stop */
  const settle = (u) => { const s = clamp(u / 0.8), a = sin(PI * seg(u, 0, 0.26)), b = sin(PI * seg(u, 0.62, 1)); return s * s * s * (s * (6 * s - 15) + 10) - 0.03 * a * a + 0.045 * b * b; };
  /* one running step: foot is planted for 32% of the cycle and moves exactly with the ground */
  const STEP = 0.4, DUTY = 0.32, STRIDE = (PI * 2 * DUTY) / (STEP * 2);
  const step = (p) => { p = p / (PI * 2); p -= Math.floor(p); if (p < DUTY) { const u = p / DUTY; return [STEP * (1 - 2 * u), 0, lerp(-0.3, 0.5, smooth(u))]; } const u = (p - DUTY) / (1 - DUTY), e = smooth(u) * 0.8 + u * 0.2; return [STEP * (2 * e - 1), sin(PI * u) * 0.24, lerp(0.5, -0.3, smooth(u)) + 0.55 * sin(PI * smooth(clamp(u * 1.5)))]; };

  class Bear {
    constructor(kind) {
      const suit = kind === 'client'; this.kind = kind; this.suit = suit;
      this.root = group(); this.sq = group(); this.hip = group(); this.neck = group(); this.head = group();
      this.root.add(this.sq); this.sq.add(this.hip); this.hip.add(this.neck); this.neck.add(this.head);
      this.neck.position.y = 1.12; this.head.position.y = 0.56;
      if (suit) { this.hip.add(toy(parts.suit()), toy(parts.seat())); const a = new T3.Mesh(suitArt(), S.plain); a.receiveShadow = true; this.hip.add(a); }
      else this.hip.add(toy(parts.fur()));
      this.head.add(toy(parts.head()), new T3.Mesh(parts.ears(), S.plain));
      /* face */
      const f = faceParts(); this.f = f; this.eyes = {};
      [-1, 1].forEach((s) => {
        const e = group(); e.position.set(s * EX, EY, f.z); this.eyes[s] = { g: e };
        for (const k in f.eye[s]) { const m = new T3.Mesh(f.eye[s][k], S.plain); e.add(m); this.eyes[s][k] = m; }
        const b = new T3.Mesh(f.brow, S.plain); b.position.set(s * 0.2, 0.135, S.onSurface(headF, s * 0.2, 0.135, 1.2) + 0.004); b.rotation.y = s * 0.25; this.head.add(e, b); this.eyes[s].brow = b;
      });
      this.head.add(new T3.Mesh(f.nose, S.plain)); { const mg = new T3.BufferGeometry(), a = f.mouth.g.attributes; mg.setAttribute('position', a.position.clone()); mg.setAttribute('normal', a.normal); mg.setAttribute('color', a.color); mg.setIndex(f.mouth.g.index); this.mouth = new T3.Mesh(mg, S.plain); this.mouth.frustumCulled = false; this.head.add(this.mouth); }
      /* legs */
      this.legs = [-1, 1].map((s) => {
        const g = group(), k = kit();
        k.add(G.ball(), suit ? '#26262b' : WHITE, [0, 0.115, 0.07], [0, 0, 0], [0.175, 0.125, 0.235]);
        const foot = toy(k.geo()); g.add(foot);
        if (!suit) { const p = kit(); p.add(G.ball(), PINK, [0, 0.12, 0.293], [0, 0, 0], [0.075, 0.055, 0.02]); g.add(new T3.Mesh(p.geo(), S.plain)); }
        const leg = limb(suit ? NAVY : WHITE); this.sq.add(g, leg); return { s, g, leg };
      });
      /* arms and hands */
      this.skin = suit ? suitF : furF;
      this.arms = [-1, 1].map((s) => {
        const tubeM = limb(suit ? SUIT : WHITE), h = group(), flip = group(), hand = new Hand(); flip.scale.x = s; flip.add(hand.mesh); h.add(flip); h.scale.setScalar(HS); this.hip.add(tubeM, h); let cuff = null;
        if (suit) { cuff = toy(once('cuff', () => { const k = kit(); k.add(G.cyl(0.13, 0.134, 0.1, 0.03, 24), '#ffffff', [0, -0.045, 0]); k.add(G.cyl(0.15, 0.156, 0.1, 0.035, 24), SUIT, [0, -0.125, 0]); return k.geo(); })); this.hip.add(cuff); }
        return { s, tube: tubeM, h, hand, cuff, w: new T3.Vector3(), e: new T3.Vector3(), q: new T3.Quaternion(), f: new Float32Array(28), g: new Float32Array(28), lag: new T3.Vector3(), sw: 0, wrist: new T3.Vector3(), elbow: new T3.Vector3() };
      });
      this.root.traverse((o) => { if (o.isMesh && !o.userData.ink && o.material === S.plain) o.receiveShadow = true; });
    }
    hand(s) { return this.arms[s < 0 ? 0 : 1].h; }
    /* world position of the middle of the grip */
    grip(s, out) { const a = this.arms[s < 0 ? 0 : 1]; return a.h.localToWorld(out.set(0, 0.2, 0.09)); }
    /* cues: [{t, p, d}] sorted. A new gesture blends from wherever the arm is, even if the last one has not finished */
    pose(cues, t) {
      let i = 0; while (i < cues.length - 1 && t >= cues[i + 1].t) i++;
      let j = max(0, i - 3), P = POSE[cues[j].p]; const v = (this.v = { body: [...(P.body || Z3)], head: [...(P.head || Z3)] });
      ['L', 'R'].forEach((k, n) => { const a = this.arms[n], p = P[k]; a.w.copy(p.w); a.e.copy(p.e); a.q.copy(p.q); a.f.set(p.f); a.L = p.L; a.lag.set(0, 0, 0); a.sw = P.swing || 0; });
      for (j++; j <= i; j++) {
        P = POSE[cues[j].p]; const u = seg(t, cues[j].t, cues[j].t + (cues[j].d || 0.6)), k = settle(u), arc = sin(PI * u) ** 2, kf = (o) => smooth(seg(u, o, o + 0.62));
        for (let q = 0; q < 3; q++) { v.body[q] = lerp(v.body[q], (P.body || Z3)[q], k); v.head[q] = lerp(v.head[q], (P.head || Z3)[q], k); }
        ['L', 'R'].forEach((key, n) => {
          const a = this.arms[n], p = P[key]; t0.subVectors(p.w, a.w); const far = min(1, t0.length() * 1.4);
          a.w.lerp(p.w, k); a.w.z += arc * 0.13 * far; a.w.x += arc * 0.05 * far; a.lag.addScaledVector(t0.normalize(), arc * far * 0.42); a.e.lerp(p.e, k); a.q.slerp(p.q, clamp(k, 0, 1.06)); a.sw = lerp(a.sw, P.swing || 0, clamp(k)); a.L = lerp(a.L, p.L, clamp(k));
          /* fingers close one after another, little finger first, thumb last */
          for (let c = 0; c < 4; c++) { const z = kf(0.06 + (3 - c) * 0.07); for (let q = c * 5; q < c * 5 + 5; q++) a.f[q] = lerp(a.f[q], p.f[q], z); } const z = kf(0.36); for (let q = 20; q < 28; q++) a.f[q] = lerp(a.f[q], p.f[q], z);
        });
      }
    }
    /* keep a ball at p (hip space, right-handed copy for side s) out of the body and the head */
    clear(p, r, s, push) {
      const F = (x, y, z) => { const b = this.skin(x, y, z); t2.set(x, y - 1.12, z).applyQuaternion(this.neckInv); return min(b, headF(t2.x, t2.y - 0.56, t2.z)); };
      const x = p.x * s, d = F(x, p.y, p.z) - r; if (d >= 0) return; const e = 0.004, gx = F(x + e, p.y, p.z) - d - r, gy = F(x, p.y + e, p.z) - d - r, gz = F(x, p.y, p.z + e) - d - r, l = sqrt(gx * gx + gy * gy + gz * gz) || 1;
      push.x -= (gx / l) * d * s; push.y -= (gy / l) * d; push.z -= (gz / l) * d;
    }
    /* final assembly. o: {x,y,z,yaw,phase,run,squash,lean,look:[x,y],tilt,eyes,mouth,brow,browY,blink,air,clock,L,R}
       L and R add to that arm: {d:[out,up,front], wag, flex, tap:[4 fingers]} */
    apply(o) {
      const v = this.v, R = o.run || 0, ph = o.phase || 0, ck = o.clock || 0;
      this.root.position.set(o.x, o.y || 0, o.z); this.root.rotation.y = o.yaw || 0;
      const q = o.squash || 1; this.sq.scale.set(1 / sqrt(q), q, 1 / sqrt(q));
      /* lean and bow from the hips, not from the feet */
      const bob = R * (0.5 - 0.5 * cos(2 * ph - DUTY * PI * 2)) * 0.11; this.hip.rotation.set(v.body[0] + (o.bend || 0), v.body[1] - R * cos(ph + 0.44) * 0.1, v.body[2] + (o.lean || 0) + R * cos(ph) * 0.05);
      this.hip.position.set(0, PIVOT, 0).sub(t0.set(0, PIVOT, 0).applyEuler(this.hip.rotation)); this.hip.position.y += bob;
      const l = o.look || [0, 0];
      this.neck.rotation.set(v.head[0] + l[1] + R * sin(ph * 2) * 0.03, v.head[1] + l[0], v.head[2] + (o.tilt || 0) - R * cos(ph) * 0.05); this.neckInv = qa.setFromEuler(this.neck.rotation).invert().clone();
      /* legs: hip, knee, ankle */
      this.legs.forEach((g, i) => {
        const [z, y, r] = step(ph + i * PI), air = o.air || 0, H = o.head || [1, 0], cy = cos(o.yaw || 0), sy = sin(o.yaw || 0), dx = R * z * (H[0] * cy - H[1] * sy), dz = R * z * (H[0] * sy + H[1] * cy); /* feet step along the path even when the body turns to the camera */ g.g.position.set(g.s * 0.22 + dx, R * y, dz + 0.01); g.g.rotation.x = R * r + air * 1.1;
        t0.set(g.s * 0.2, 0.52, 0).applyEuler(this.hip.rotation).add(this.hip.position); t1.set(g.s * 0.22 + dx, 0.13 + R * y, dz - 0.02); reach(t0, t1, t2.set(g.s * 0.15, 0, 1), 0.42, E1, Fw, Hg);
        tube(g.leg, t0, E1, t1, Hg, 0.2, 0.18, this.suit ? 0.15 : 0.16, 0.5);
      });
      /* arms */
      this.arms.forEach((a, i) => {
        const s = a.s, x = o[i ? 'R' : 'L'] || {}, sw = a.sw * R * sin(ph + (i ? 2 : 2 + PI)), W = a.wrist.copy(a.w); if (x.d) W.add(t0.set(...x.d));
        if (a.sw) { W.x += a.sw * (sw > 0 ? -0.07 * sw : -0.03 * sw); W.y += sw > 0 ? 0.13 * sw : -0.05 * sw; W.z += 0.27 * sw - 0.03 * a.sw * R; }
        a.g.set(a.f); for (let c = 0; c < 4; c++) { const idle = (0.03 + 0.025 * sin(c * 1.7)) * sin(ck * 1.25 + c * 0.55 + i * 2), t = x.tap ? x.tap[c] : 0; a.g[c * 5] += idle + t * 0.5; a.g[c * 5 + 1] += idle * 1.3 - t * 0.15; }
        a.hand.set(a.g);
        for (let n = 0; n < 3; n++) {
          reach(shoulder(W, t0), W, a.e, a.L, E1, Fw, Hg); frameOf(Fw, Hg, qa); qb.copy(qa).multiply(a.q);
          if (x.wag) qb.multiply(qa.setFromAxisAngle(t1.set(0, 0, 1), x.wag)); if (x.flex) qb.multiply(qa.setFromAxisAngle(t1.set(1, 0, 0), x.flex));
          if (a.lag.lengthSq() > 1e-5) { t1.set(0, 1, 0).applyQuaternion(qb); t1.cross(a.lag).negate(); const w = t1.length(); if (w > 1e-4) qb.premultiply(qa.setFromAxisAngle(t1.multiplyScalar(1 / w), w)); }
          if (n === 2) break; const push = Fw.set(0, 0, 0); let hit = 0;
          for (let k = 0; k < 11; k++) { const T = a.hand.tips; if (k === 0) t1.set(0, 0.02, 0); else if (k === 1) t1.set(0, 0.12, 0); else t1.copy(T[k - 2]); t1.multiplyScalar(HS).applyQuaternion(qb).add(W); t3.set(0, 0, 0); this.clear(t1, k === 0 ? 0.1 : k === 1 ? 0.085 : 0.045, s, t3); if (t3.lengthSq() > hit) { hit = t3.lengthSq(); push.copy(t3); } }
          if (!hit) { reach(shoulder(W, t0), W, a.e, a.L, E1, Fw, Hg); break; } W.add(push);
        }
        const mir = (p) => { p.x *= s; return p; }; a.elbow.copy(E1); mir(t0); mir(E1); mir(W); mir(Fw); Hg.y *= s; Hg.z *= s; Hg.multiplyScalar(s);
        a.h.position.copy(W); a.h.quaternion.set(qb.x, qb.y * s, qb.z * s, qb.w);
        if (this.suit) { tube(a.tube, t0, E1, t1.copy(W).addScaledVector(Fw, -0.08), Hg, 0.175, 0.158, 0.142, 0.15); a.cuff.position.copy(W); a.cuff.quaternion.setFromUnitVectors(t1.set(0, 1, 0), Fw); }
        else tube(a.tube, t0, E1, W, Hg, 0.165, 0.138, 0.1 * HS * 0.985, 1);
      });
      /* face */
      const eyes = o.eyes || 'open', bl = clamp(o.blink || 0);
      [-1, 1].forEach((s) => {
        const e = this.eyes[s]; for (const k in this.f.eye[s]) e[k].visible = k === eyes;
        e.open.scale.y = max(0.12, 1 - bl); e.open.position.x = clamp(l[0], -0.4, 0.4) * 0.03;
        e.brow.rotation.z = s * (o.brow || 0); e.brow.position.y = 0.128 + (o.browY || 0);
      });
      const m = o.mouth === undefined ? 0 : clamp(o.mouth); this.mouth.visible = m > 0.05;
      if (this.mouth.visible && this.mouthAt !== m) { this.mouthAt = m; let k = 0; while (k < OPEN.length - 2 && m > OPEN[k + 1]) k++; const u = clamp((m - OPEN[k]) / (OPEN[k + 1] - OPEN[k])), A = this.f.mouth.sets[k], B = this.f.mouth.sets[k + 1], p = this.mouth.geometry.attributes.position, O = p.array; for (let q = 0; q < O.length; q++) O[q] = A[q] + (B[q] - A[q]) * u; p.needsUpdate = true; }
    }
  }
  S.Bear = Bear; S.POSE = POSE; S.headF = headF; S.STRIDE = STRIDE; S.parts = parts; S.warm = [parts.head, parts.ears, parts.fur, parts.suit, parts.seat, S.HAND.build, faceParts, suitArt];
})();
