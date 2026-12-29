/* hands.js — jointed hands and arms.
   One sculpted hand (four fingers and a thumb) is bent joint by joint, so every gesture flows into the
   next instead of being swapped. Arms have a shoulder, an elbow and a wrist, and keep their length. */
(() => {
  const S = window.Story, { D, sculpt, toy, col, clamp, lerp, seg, smooth, once } = S;
  const { sin, cos, abs, sqrt, max, min, exp, PI } = Math, T3 = THREE, RAD = PI / 180;
  const SIZE = 1.12;

  /* ---------- anatomy. +y = fingers, +z = palm, thumb at -x (mirrored for the other side) ---------- */
  const F = [[-0.126, 0.186, 0.038, 0.136, -0.5], [-0.042, 0.2, 0.039, 0.156, -0.17], [0.042, 0.196, 0.038, 0.144, 0.17], [0.124, 0.176, 0.036, 0.11, 0.5]]
    .map(([x, y, r, L, a]) => ({ x, y, r, L, a, ux: sin(a), uy: cos(a) }));
  const TH = { x: -0.098, y: 0.072, z: 0.03, r: 0.046, L: 0.176, d: (() => { const v = [-0.8, 0.55, 0.24], l = Math.hypot(...v); return v.map((q) => q / l); })() };
  const len3 = (x, y, z) => sqrt(x * x + y * y + z * z);
  const palmF = (x, y, z) => {
    let d = D.smin(D.box(x, y - 0.106, z, 0.156, 0.1, 0.064, 0.06), D.cap(x, y, z, 0, 0, 0, 0, 0.08, 0, 0.1), 0.07);
    return D.smin(d, D.ell(x + 0.082, y - 0.078, z - 0.032, 0.066, 0.078, 0.052), 0.04);
  };
  const fingF = (f, x, y, z) => D.cap(x, y, z, f.x - f.ux * 0.03, f.y - f.uy * 0.03, 0, f.x + f.ux * f.L, f.y + f.uy * f.L, 0, f.r, f.r * 0.97);
  const thumF = (x, y, z) => D.cap(x, y, z, TH.x, TH.y, TH.z, TH.x + TH.d[0] * TH.L, TH.y + TH.d[1] * TH.L, TH.z + TH.d[2] * TH.L, TH.r, 0.042);
  const handF = (x, y, z) => {
    let g = 9; for (const f of F) g = D.smin(g, fingF(f, x, y, z), 0.014);
    return D.smin(D.smin(palmF(x, y, z), g, 0.03), thumF(x, y, z), 0.035);
  };

  /* ---------- skin: each point follows a little of the palm and of the nearest finger ---------- */
  const NS = 13, S0 = -0.06, REST = 5 * NS;
  const pinkPad = (() => { const c = new T3.Color(); return (x, y, z) => { const e = sqrt((x / 0.078) ** 2 + ((y - 0.092) / 0.062) ** 2); return z < 0.02 ? col('#fffdfa') : c.copy(col('#f7a6a8')).lerp(col('#fffdfa'), smooth(seg(e, 0.78, 1.08))); }; })();
  const build = () => once('hand', () => {
    const g = sculpt(handF, [-0.3, -0.12, -0.13], [0.25, 0.43, 0.16], S.lite ? 54 : 46, pinkPad), p = g.attributes.position.array, n = p.length / 3;
    const start = new Uint32Array(n + 1), bone = [], wt = [], G = (d) => exp(-((d / 0.013) ** 2));
    for (let i = 0; i < n; i++) {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], list = [[REST, G(max(0, palmF(x, y, z)))]]; let sum = list[0][1];
      const chain = (k, s, L, w) => { if (w < 0.004) return; const u = clamp((s - S0) / (L - S0)) * (NS - 1), a = min(NS - 2, Math.floor(u)), t = u - a; list.push([k * NS + a, w * (1 - t)], [k * NS + a + 1, w * t]); sum += w; };
      F.forEach((f, k) => chain(k, (x - f.x) * f.ux + (y - f.y) * f.uy, f.L, G(max(0, fingF(f, x, y, z)))));
      chain(4, (x - TH.x) * TH.d[0] + (y - TH.y) * TH.d[1] + (z - TH.z) * TH.d[2], TH.L, G(max(0, thumF(x, y, z))));
      if (sum < 1e-9) { list[0][1] = sum = 1; }
      list.forEach(([b, w]) => { if (w / sum > 0.002) { bone.push(b * 12); wt.push(w / sum); } }); start[i + 1] = bone.length;
    }
    const c = g.attributes.color.array, pad = []; for (let i = 0; i < n; i++) if (c[i * 3 + 1] < 0.97) pad.push(i);
    return { g, n, pad, start, bone: new Uint16Array(bone), wt: new Float32Array(wt), pos: p, nor: g.attributes.normal.array };
  });

  /* ---------- finger joints -> bone matrices ---------- */
  const step = (s, a, w) => smooth(clamp((s - a) / w));
  /* v: 4 x [knuckle, middle, tip, spread, roll] + thumb [base direction, tip direction] + [index reach, thumb reach]; tips = 5 fingertips, then 4 middle joints */
  function bones(m, v, tips) {
    const put = (o, a, b, c, P, C) => { /* columns a,b,c in rest axes given as rows below */ for (let r = 0; r < 3; r++) { const q = o + r * 4; m[q] = a[r]; m[q + 1] = b[r]; m[q + 2] = c[r]; m[q + 3] = P[r] - a[r] * C[0] - b[r] * C[1] - c[r] * C[2]; } };
    for (let i = 0; i < 4; i++) {
      const f = F[i], o = i * 5, ds = (f.L - S0) / (NS - 1), go = ds * (i ? 1 : v[26]), P = [f.x + f.ux * S0, f.y + f.uy * S0, 0], cr = cos(v[o + 4]), sr = sin(v[o + 4]);
      const at = (s) => { const th = v[o] * step(s, -0.045, 0.075) + v[o + 1] * step(s, f.L * 0.4 - 0.022, 0.055) + v[o + 2] * step(s, f.L * 0.74 - 0.02, 0.045), al = lerp(f.a, v[o + 3], step(s, -0.05, 0.07)); return [th, al]; };
      for (let k = 0; k < NS; k++) {
        const s = S0 + k * ds;
        if (k) { const [t, a] = at(s - ds / 2), ct = cos(t), st = sin(t), sa = sin(a), ca = cos(a); P[0] += (ct * sa - st * sr * ca) * go; P[1] += (ct * ca + st * sr * sa) * go; P[2] += st * cr * go; }
        const [t, a] = at(s), ct = cos(t), st = sin(t), sa = sin(a), ca = cos(a);
        const u = [sa, ca, 0], sd = [ca, -sa, 0], c = [-sr * sd[0], -sr * sd[1], cr], kx = [cr * sd[0], cr * sd[1], sr];
        const d = u.map((q, j) => ct * q + st * c[j]), c2 = c.map((q, j) => ct * q - st * u[j]), z2 = c2.map((q, j) => cr * q + sr * kx[j]), s2 = kx.map((q, j) => cr * q - sr * c2[j]);
        /* rest axes: side0 = (uy,-ux,0), u0 = (ux,uy,0), z */
        const cx = s2.map((q, j) => q * f.uy + d[j] * f.ux), cy = s2.map((q, j) => -q * f.ux + d[j] * f.uy);
        put((i * NS + k) * 12, cx, cy, z2, P, [f.x + f.ux * s, f.y + f.uy * s, 0]); if (k === 8) tips[5 + i].set(P[0], P[1], P[2]);
      }
      tips[i].set(P[0], P[1], P[2]);
    }
    const d0 = TH.d, ds = (TH.L - S0) / (NS - 1), P = [TH.x + d0[0] * S0, TH.y + d0[1] * S0, TH.z + d0[2] * S0];
    const unit = (o) => { const l = len3(v[o], v[o + 1], v[o + 2]) || 1; return [v[o] / l, v[o + 1] / l, v[o + 2] / l]; }, d1 = unit(20), d2 = unit(23);
    const dir = (s) => { const a = step(s, -0.055, 0.075), b = step(s, 0.045, 0.06), q = d0.map((x, j) => lerp(lerp(x, d1[j], a), d2[j], b)), l = len3(...q) || 1; return q.map((x) => x / l); };
    for (let k = 0; k < NS; k++) {
      const s = S0 + k * ds; if (k) { const q = dir(s - ds / 2), go = ds * v[27]; P[0] += q[0] * go; P[1] += q[1] * go; P[2] += q[2] * go; }
      const d = dir(s), c = d0[0] * d[0] + d0[1] * d[1] + d0[2] * d[2], x = d0[1] * d[2] - d0[2] * d[1], y = d0[2] * d[0] - d0[0] * d[2], z = d0[0] * d[1] - d0[1] * d[0], h = 1 / max(0.05, 1 + c);
      put((4 * NS + k) * 12, [c + h * x * x, h * x * y + z, h * x * z - y], [h * x * y - z, c + h * y * y, h * y * z + x], [h * x * z + y, h * y * z - x, c + h * z * z], P, [TH.x + d0[0] * s, TH.y + d0[1] * s, TH.z + d0[2] * s]);
    }
    tips[4].set(P[0], P[1], P[2]);
  }

  class Hand {
    constructor() {
      const B = (this.B = build()), g = new T3.BufferGeometry(); this.m = new Float32Array((REST + 1) * 12); this.m.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], REST * 12); this.last = new Float32Array(28).fill(99); this.pad = 1; this.tips = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => new T3.Vector3());
      ['position', 'normal'].forEach((k) => { const a = new T3.BufferAttribute(B.g.attributes[k].array.slice(), 3); a.setUsage(T3.DynamicDrawUsage); g.setAttribute(k, a); }); g.setAttribute('color', B.g.attributes.color.clone()); g.setIndex(B.g.index);
      this.mesh = toy(g); this.mesh.frustumCulled = this.mesh.userData.ink.frustumCulled = false;
    }
    set(v) {
      let e = 0; for (let i = 0; i < 28; i++) e = max(e, abs(v[i] - this.last[i])); if (e < 0.002) return; this.last.set(v);
      const { n, start, bone, wt, pos, nor } = this.B, m = this.m, A = this.mesh.geometry.attributes, P = A.position.array, N = A.normal.array; bones(m, v, this.tips);
      for (let i = 0, j = 0; i < n; i++, j += 3) {
        const x = pos[j], y = pos[j + 1], z = pos[j + 2], a = nor[j], b = nor[j + 1], c = nor[j + 2]; let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
        for (let q = start[i]; q < start[i + 1]; q++) { const o = bone[q], w = wt[q];
          px += w * (m[o] * x + m[o + 1] * y + m[o + 2] * z + m[o + 3]); py += w * (m[o + 4] * x + m[o + 5] * y + m[o + 6] * z + m[o + 7]); pz += w * (m[o + 8] * x + m[o + 9] * y + m[o + 10] * z + m[o + 11]);
          nx += w * (m[o] * a + m[o + 1] * b + m[o + 2] * c); ny += w * (m[o + 4] * a + m[o + 5] * b + m[o + 6] * c); nz += w * (m[o + 8] * a + m[o + 9] * b + m[o + 10] * c); }
        P[j] = px; P[j + 1] = py; P[j + 2] = pz; const l = 1 / (len3(nx, ny, nz) || 1); N[j] = nx * l; N[j + 1] = ny * l; N[j + 2] = nz * l;
      }
      const k = 1 - smooth(seg((v[6] + v[11]) / 2, 0.5, 1.1)); if (abs(k - this.pad) > 0.01) { this.pad = k; const C = A.color.array, O = this.B.g.attributes.color.array, w = col('#fffdfa'); this.B.pad.forEach((i) => { i *= 3; C[i] = lerp(w.r, O[i], k); C[i + 1] = lerp(w.g, O[i + 1], k); C[i + 2] = lerp(w.b, O[i + 2], k); }); A.color.needsUpdate = true; }
      A.position.needsUpdate = A.normal.needsUpdate = true;
    }
  }

  /* ---------- hand shapes: curl 0..1 (or [knuckle, middle, tip] in degrees) index -> little ---------- */
  const shape = (curl, spread, t1, t2, roll = [0, 0, 0, 0], reach = [1, 1]) => { const o = []; curl.forEach((c, i) => { const q = Array.isArray(c) ? c : [c * 84, c * 102, c * 64]; o.push(q[0] * RAD, q[1] * RAD, q[2] * RAD, spread[i] * RAD, roll[i] * RAD); }); return new Float32Array([...o, ...t1, ...t2, ...reach]); };
  const TIGHT = [1.5, 0.5, -0.5, -1.5], ACROSS = [[-0.35, 0.5, 0.8], [0.93, 0.12, 0.34]];
  const SHAPE = {
    relax: shape([[14, 24, 14], [18, 30, 18], [22, 34, 20], [26, 38, 22]], [-5, -1.5, 2, 6], [-0.55, 0.78, 0.32], [-0.2, 0.94, 0.28]),
    open: shape([0.02, 0, 0.02, 0.04], [-15, -4.5, 6, 18], [-0.86, 0.48, 0.16], [-0.74, 0.66, 0.12]),
    spread: shape([0.06, 0.03, 0.05, 0.08], [-20, -6.5, 8, 24], [-0.92, 0.34, 0.2], [-0.8, 0.58, 0.14]),
    flat: shape([0.05, 0.03, 0.03, 0.05], TIGHT, [-0.42, 0.86, 0.3], [-0.05, 0.98, 0.18]),
    palm: shape([[10, 14, 8], [6, 12, 8], [8, 14, 8], [12, 18, 10]], [-5, -1.5, 2, 6], [-0.8, 0.56, 0.2], [-0.62, 0.78, 0.1]),
    fist: shape([1, 1, 1, 1], TIGHT, ...ACROSS),
    thumb: shape([1, 1, 1, 1], TIGHT, [-0.86, 0.46, 0.22], [-0.99, 0.1, -0.06], [0, 0, 0, 0], [1, 1.22]),
    point: shape([0.02, 1, 1, 1], [-3, 0.5, -0.5, -1.5], ...ACROSS, [0, 0, 0, 0], [1.14, 1]),
    ok: shape([[28, 62, 45], [8, 12, 8], [6, 10, 6], [4, 8, 6]], [-12, 1, 10, 21], [-1, 0.05, 0.06], [-0.6, 0.8, -0.03], [88, 0, 0, 0], [1.76, 1.5]),
    grip: shape([[74, 84, 50], [74, 84, 50], [74, 84, 50], [74, 84, 50]], TIGHT, [-0.35, 0.5, 0.8], [0.72, 0.42, 0.5]),
    hold: shape([[32, 40, 22], [30, 40, 22], [32, 40, 22], [36, 42, 24]], [-4, -1, 2, 5], [-0.62, 0.62, 0.48], [-0.3, 0.82, 0.48]),
    tuck: shape([0.86, 0.9, 0.93, 0.95], TIGHT, [-0.62, 0.74, 0.26], [-0.12, 0.98, 0.18]),
    clasp: shape([[48, 62, 34], [50, 64, 36], [52, 66, 36], [54, 66, 36]], TIGHT, [-0.6, 0.72, 0.34], [-0.05, 0.92, 0.4]),
    type: shape([[20, 42, 22], [18, 42, 22], [20, 42, 22], [24, 42, 22]], [-7, -2, 3, 9], [-0.72, 0.6, 0.34], [-0.3, 0.86, 0.42]),
  };

  /* ---------- limb: soft tube over two straight bones with a rounded joint ---------- */
  const RINGS = 16, SIDES = 12;
  function limb(color) {
    const g = new T3.BufferGeometry(), n = (RINGS + 1) * SIDES, c = col(color), idx = [], cc = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) cc.set([c.r, c.g, c.b], i * 3);
    for (let i = 0; i < RINGS; i++) for (let j = 0; j < SIDES; j++) { const a = i * SIDES + j, b = i * SIDES + ((j + 1) % SIDES); idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES); }
    ['position', 'normal'].forEach((k) => { const a = new T3.BufferAttribute(new Float32Array(n * 3), 3); a.setUsage(T3.DynamicDrawUsage); g.setAttribute(k, a); }); g.setAttribute('color', new T3.BufferAttribute(cc, 3)); g.setIndex(idx);
    const m = toy(g); m.frustumCulled = m.userData.ink.frustumCulled = false; return m;
  }
  const u1 = new T3.Vector3(), u2 = new T3.Vector3(), tg = new T3.Vector3(), ny = new T3.Vector3(), nn = new T3.Vector3(), pt = new T3.Vector3(), m0 = new T3.Vector3(), m1 = new T3.Vector3(), inw = new T3.Vector3();
  /* A shoulder, E elbow, B wrist, N hinge axis; radii at the three */
  function tube(mesh, A, E, B, N, r0, r1, r2, cap = 1) {
    const P = mesh.geometry.attributes.position, Q = mesh.geometry.attributes.normal; u1.subVectors(E, A).normalize(); u2.subVectors(B, E).normalize(); m0.lerpVectors(A, E, 0.25); m1.lerpVectors(E, B, 0.68);
    let bend = 1e9; /* radius of the bend; the inside of the elbow is kept from folding over itself */
    const ring = (i, x, y, z, r, tilt) => { nn.copy(N).addScaledVector(tg, -N.dot(tg)).normalize(); ny.crossVectors(tg, nn); const ct = cos(tilt), st = sin(tilt); for (let j = 0; j < SIDES; j++) { const q = (j / SIDES) * PI * 2, c = cos(q), s = sin(q), k = i * SIDES + j, a = nn.x * c + ny.x * s, b = nn.y * c + ny.y * s, d = nn.z * c + ny.z * s, inn = a * inw.x + b * inw.y + d * inw.z, R = inn > 0.05 ? min(r, max(0.02, bend * 0.8 - 0.012) / inn) : r; P.setXYZ(k, x + a * R, y + b * R, z + d * R); Q.setXYZ(k, a * ct + tg.x * st, b * ct + tg.y * st, d * ct + tg.z * st); } };
    inw.set(0, 0, 0); tg.copy(u1); for (let i = 0; i < 2; i++) { const a = (1 - i * 0.5) * 1.25, c = -r0 * sin(a); ring(i, A.x + u1.x * c, A.y + u1.y * c, A.z + u1.z * c, r0 * cos(a), -a); }
    for (let i = 0; i <= 2; i++) { tg.copy(u1); pt.lerpVectors(A, m0, i / 2); ring(i + 2, pt.x, pt.y, pt.z, lerp(r0, r1, (i / 2) * 0.6), 0); }
    for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t, a = u * u, b = 2 * u * t, c = t * t; pt.set(a * m0.x + b * E.x + c * m1.x, a * m0.y + b * E.y + c * m1.y, a * m0.z + b * E.z + c * m1.z); tg.set(u * (E.x - m0.x) + t * (m1.x - E.x), u * (E.y - m0.y) + t * (m1.y - E.y), u * (E.z - m0.z) + t * (m1.z - E.z)); const sp = tg.length(); tg.normalize(); inw.set(m0.x - 2 * E.x + m1.x, m0.y - 2 * E.y + m1.y, m0.z - 2 * E.z + m1.z); inw.addScaledVector(tg, -inw.dot(tg)); const cu = inw.length(); bend = cu > 1e-5 ? (2 * sp * sp) / cu : 1e9; inw.multiplyScalar(cu > 1e-5 ? 1 / cu : 0); ring(i + 4, pt.x, pt.y, pt.z, t < 0.5 ? lerp(lerp(r0, r1, 0.6), r1, t * 2) : lerp(r1, r2, (t - 0.5) * 1.2), 0); }
    inw.set(0, 0, 0); tg.copy(u2); for (let i = 1; i <= 2; i++) { pt.lerpVectors(m1, B, i / 2); ring(10 + i, pt.x, pt.y, pt.z, lerp(r1, r2, 0.6 + 0.2 * i), 0); }
    for (let i = 1; i <= 4; i++) { const a = (i / 4) * PI * 0.5, c = r2 * sin(a) * cap; ring(12 + i, B.x + u2.x * c, B.y + u2.y * c, B.z + u2.z * c, max(0.001, r2 * cos(a)), a); }
    P.needsUpdate = Q.needsUpdate = true;
  }

  /* ---------- two-bone reach. returns the elbow; f = forearm direction, h = hinge axis ---------- */
  const dv = new T3.Vector3(), pv = new T3.Vector3();
  function reach(A, W, pole, L, E, f, h) {
    const d = max(1e-4, dv.subVectors(W, A).length()), l = max(L, d * 1.012); dv.multiplyScalar(1 / d); pv.copy(pole).addScaledVector(dv, -pole.dot(dv)).normalize();
    E.lerpVectors(A, W, 0.5).addScaledVector(pv, sqrt(max(0, (l * l - d * d) / 4))); f.subVectors(W, E).normalize(); h.crossVectors(pv, dv).normalize(); return l;
  }

  Object.assign(S, { Hand, SHAPE, HAND: { SIZE, build, handF, NS }, limb, tube, reach });
})();
