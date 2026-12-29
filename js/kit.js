/* kit.js — sculpting tools: signed-distance shapes -> smooth meshes, toon material, ink outline. */
(() => {
  const S = (window.Story = window.Story || {});
  const { sqrt, abs, min, max, sin, cos, PI } = Math;
  const T3 = THREE;

  /* ---------- maths ---------- */
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const smooth = (x) => x * x * (3 - 2 * x);
  const ease = {
    io: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    out: (x) => 1 - Math.pow(1 - x, 3),
    in: (x) => x * x * x,
    back: (x, s = 1.7) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2),
    elastic: (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(2, -9 * x) * cos(x * 10.5)),
    smooth,
  };
  /* in at a (springy), out at b (quick) */
  const pop = (t, a, b = 1e9, di = 0.7, dq = 0.28) =>
    t < a || t > b + dq ? 0 : t < b ? ease.elastic(seg(t, a, a + di)) : 1 - ease.in(seg(t, b, b + dq));
  const fade = (t, a, b, d = 0.4) => smooth(seg(t, a, a + d)) * (1 - smooth(seg(t, b - d, b)));
  const rnd = (i) => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  /* monotone cubic track: keys = [[t, v...], ...] -> fn(t, out) */
  function track(keys) {
    const n = keys.length, dim = keys[0].length - 1, ts = keys.map((k) => k[0]), tan = [];
    for (let d = 1; d <= dim; d++) {
      const s = [], m = new Array(n).fill(0);
      for (let i = 0; i < n - 1; i++) s.push((keys[i + 1][d] - keys[i][d]) / max(1e-6, ts[i + 1] - ts[i]));
      for (let i = 1; i < n - 1; i++) {
        if (s[i - 1] * s[i] <= 0) continue;
        const h0 = ts[i] - ts[i - 1], h1 = ts[i + 1] - ts[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
        m[i] = (w1 + w2) / (w1 / s[i - 1] + w2 / s[i]);
      }
      tan.push(m);
    }
    return (t, out = []) => {
      let i = 0;
      while (i < n - 2 && t >= ts[i + 1]) i++;
      const h = ts[i + 1] - ts[i], u = clamp((t - ts[i]) / h), u2 = u * u, u3 = u2 * u;
      for (let d = 0; d < dim; d++)
        out[d] = (2 * u3 - 3 * u2 + 1) * keys[i][d + 1] + (u3 - 2 * u2 + u) * h * tan[d][i] +
          (-2 * u3 + 3 * u2) * keys[i + 1][d + 1] + (u3 - u2) * h * tan[d][i + 1];
      return out;
    };
  }

  /* ---------- colour ---------- */
  const cache = {};
  const col = (hex) => cache[hex] || (cache[hex] = new T3.Color(hex));
  const INK = '#2a2226';

  /* ---------- distance functions ---------- */
  const len = (x, y, z) => sqrt(x * x + y * y + z * z);
  const D = {
    ell(x, y, z, rx, ry, rz) {
      const a = x / rx, b = y / ry, c = z / rz, k0 = sqrt(a * a + b * b + c * c);
      if (k0 < 1e-5) return -min(rx, ry, rz);
      const p = a / rx, q = b / ry, r = c / rz;
      return (k0 * (k0 - 1)) / sqrt(p * p + q * q + r * r);
    },
    cap(x, y, z, ax, ay, az, bx, by, bz, r0, r1 = r0) {
      const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az;
      const h = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz + 1e-9));
      return len(px - dx * h, py - dy * h, pz - dz * h) - (r0 + (r1 - r0) * h);
    },
    box(x, y, z, hx, hy, hz, r) {
      const a = abs(x) - hx + r, b = abs(y) - hy + r, c = abs(z) - hz + r;
      return len(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r;
    },
    torus(x, y, z, R, r) { return sqrt((sqrt(x * x + y * y) - R) ** 2 + z * z) - r; },
    smin(a, b, k) { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; },
    smax(a, b, k) { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; },
    extr(d2, z, h, r) { const a = d2 + r, b = abs(z) - h + r; return min(max(a, b), 0) + sqrt(max(a, 0) ** 2 + max(b, 0) ** 2) - r; },
    poly(v) {
      const n = v.length;
      return (x, y) => {
        let d = 1e9, s = 1;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const ex = v[j][0] - v[i][0], ey = v[j][1] - v[i][1], wx = x - v[i][0], wy = y - v[i][1];
          const h = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey)), bx = wx - ex * h, by = wy - ey * h;
          d = min(d, bx * bx + by * by);
          const a = y >= v[i][1], b = y < v[j][1], c = ex * wy > ey * wx;
          if ((a && b && c) || (!a && !b && !c)) s = -s;
        }
        return s * sqrt(d);
      };
    },
    line(v) {
      return (x, y) => {
        let d = 1e9;
        for (let i = 0; i < v.length - 1; i++) {
          const ex = v[i + 1][0] - v[i][0], ey = v[i + 1][1] - v[i][1], wx = x - v[i][0], wy = y - v[i][1];
          const h = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-9));
          d = min(d, (wx - ex * h) ** 2 + (wy - ey * h) ** 2);
        }
        return sqrt(d);
      };
    },
  };

  const grad = (f, x, y, z, e = 0.0015) => [
    (f(x + e, y, z) - f(x - e, y, z)) / (2 * e),
    (f(x, y + e, z) - f(x, y - e, z)) / (2 * e),
    (f(x, y, z + e) - f(x, y, z - e)) / (2 * e)];

  /* Surface nets with block skipping, then Newton-projected onto the true surface. */
  function sculpt(f, lo, hi, n, color) {
    if (S.lite) n = max(11, Math.round(n * 0.68));
    /* one spare cell all round, so nothing near the edge is left open */
    const st = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / n, B = 4;
    lo = lo.map((v) => v - st * 1.5); hi = hi.map((v) => v + st * 1.5); const size = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
    const N = size.map((s) => Math.ceil(s / st / B) * B + 1), [nx, ny, nz] = N, nxy = nx * ny;
    const v = new Float32Array(nxy * nz).fill(NaN), half = (B * st) / 2, R = half * sqrt(3) * 1.9;
    for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) for (let i = 0; i < nx - 1; i += B) {
      const d = f(lo[0] + i * st + half, lo[1] + j * st + half, lo[2] + k * st + half);
      const far = abs(d) > R;
      for (let c = k; c <= k + B; c++) for (let b = j; b <= j + B; b++) for (let a = i; a <= i + B; a++) {
        const q = a + b * nx + c * nxy;
        if (far) { if (v[q] !== v[q]) v[q] = d; }
        else v[q] = f(lo[0] + a * st, lo[1] + b * st, lo[2] + c * st);
      }
    }
    const id = new Int32Array(nxy * nz).fill(-1), P = [], idx = [];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const o = i + j * nx + k * nxy;
      let m = 0, c = 0, sx = 0, sy = 0, sz = 0;
      for (let q = 0; q < 8; q++) if (v[o + (q & 1) + ((q >> 1) & 1) * nx + (q >> 2) * nxy] < 0) m |= 1 << q;
      if (m === 0 || m === 255) continue;
      for (let q = 0; q < 8; q++) for (let ax = 0; ax < 3; ax++) {
        const w = q | (1 << ax);
        if (w === q || ((m >> q) & 1) === ((m >> w) & 1)) continue;
        const va = v[o + (q & 1) + ((q >> 1) & 1) * nx + (q >> 2) * nxy], vb = v[o + (w & 1) + ((w >> 1) & 1) * nx + (w >> 2) * nxy];
        const t = va / (va - vb);
        sx += (q & 1) + (ax === 0 ? t : 0); sy += ((q >> 1) & 1) + (ax === 1 ? t : 0); sz += (q >> 2) + (ax === 2 ? t : 0); c++;
      }
      id[o] = P.length / 3;
      P.push(lo[0] + (i + sx / c) * st, lo[1] + (j + sy / c) * st, lo[2] + (k + sz / c) * st);
    }
    const quad = (a, b, c, d, flip) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
    };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const o = i + j * nx + k * nxy, a = v[o] < 0;
      if (a !== v[o + 1] < 0) quad(id[o - nx - nxy], id[o - nxy], id[o], id[o - nx], !a);
      if (a !== v[o + nx] < 0) quad(id[o - 1 - nxy], id[o - 1], id[o], id[o - nxy], !a);
      if (a !== v[o + nxy] < 0) quad(id[o - 1 - nx], id[o - nx], id[o], id[o - 1], !a);
    }
    const pos = new Float32Array(P), nor = new Float32Array(P.length);
    for (let i = 0; i < pos.length; i += 3) {
      let x = pos[i], y = pos[i + 1], z = pos[i + 2], g;
      for (let q = 0; q < 2; q++) {
        const d = f(x, y, z); g = grad(f, x, y, z);
        const l = g[0] ** 2 + g[1] ** 2 + g[2] ** 2 + 1e-6, s = clamp(d / l, -st, st);
        x -= g[0] * s; y -= g[1] * s; z -= g[2] * s;
      }
      g = grad(f, x, y, z, 0.006);
      const l = len(...g) || 1;
      pos[i] = x; pos[i + 1] = y; pos[i + 2] = z;
      nor[i] = g[0] / l; nor[i + 1] = g[1] / l; nor[i + 2] = g[2] / l;
    }
    const G = new T3.BufferGeometry();
    G.setAttribute('position', new T3.BufferAttribute(pos, 3));
    G.setAttribute('normal', new T3.BufferAttribute(nor, 3));
    G.setIndex(idx);
    return paint(G, color || '#ffffff');
  }

  /* colour a geometry: hex or fn(x,y,z,nx,ny,nz) -> THREE.Color */
  function paint(G, c) {
    const p = G.attributes.position.array, n = G.attributes.normal.array, a = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) {
      const q = typeof c === 'function' ? c(p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2]) : col(c);
      a[i] = q.r; a[i + 1] = q.g; a[i + 2] = q.b;
    }
    G.setAttribute('color', new T3.BufferAttribute(a, 3));
    return G;
  }

  /* ---------- 2D artwork wrapped on a sculpted surface ---------- */
  function subdivide(G, L) {
    const p = Array.from(G.attributes.position.array); let idx = Array.from(G.index.array);
    for (let pass = 0; pass < 7; pass++) {
      const mid = new Map(), out = []; let split = false;
      const m = (a, b) => {
        const k = a < b ? a * 1e6 + b : b * 1e6 + a;
        if (mid.has(k)) return mid.get(k);
        const d = Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1]); let r = -1;
        if (d > L) { r = p.length / 3; p.push((p[a * 3] + p[b * 3]) / 2, (p[a * 3 + 1] + p[b * 3 + 1]) / 2, 0); split = true; }
        mid.set(k, r); return r;
      };
      for (let i = 0; i < idx.length; i += 3) {
        let [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]], ab = m(a, b), bc = m(b, c), ca = m(c, a);
        for (let r = 0; r < 2; r++) if (!((ab >= 0) || (ab < 0 && bc < 0 && ca < 0))) { [a, b, c, ab, bc, ca] = [b, c, a, bc, ca, ab]; }
        if (ab < 0) out.push(a, b, c);
        else if (bc >= 0 && ca >= 0) out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
        else if (bc >= 0) out.push(ab, b, bc, a, ab, bc, a, bc, c);
        else if (ca >= 0) out.push(a, ab, ca, ab, b, c, ab, c, ca);
        else out.push(a, ab, c, ab, b, c);
      }
      idx = out; if (!split) break;
    }
    const g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setIndex(idx);
    return g;
  }
  const onSurface = (f, x, y, z0) => { let z = z0; for (let i = 0; i < 40; i++) { const d = f(x, y, z); z -= d * 0.9; if (abs(d) < 1e-4) break; } return z; };
  function decal(shape, f, off, color, { z0 = 1.2, edge = 0.045, curve = 14 } = {}) {
    const g = subdivide(new T3.ShapeGeometry(shape, curve), edge), p = g.attributes.position, n = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = onSurface(f, x, y, z0), q = grad(f, x, y, z, 0.006), l = len(...q) || 1;
      p.setXYZ(i, x + (q[0] / l) * off, y + (q[1] / l) * off, z + (q[2] / l) * off);
      n[i * 3] = q[0] / l; n[i * 3 + 1] = q[1] / l; n[i * 3 + 2] = q[2] / l;
    }
    g.setAttribute('normal', new T3.BufferAttribute(n, 3));
    return paint(g, color);
  }
  /* rounded pen stroke along pts, optionally wrapped on f */
  function stroke(pts, r, color, f, off = 0, z0 = 1.2) {
    const c = new T3.CatmullRomCurve3(pts.map((p) => new T3.Vector3(p[0], p[1], p[2] || 0)));
    const v = c.getPoints(max(4, pts.length * 3));
    if (f) v.forEach((q) => { q.z = onSurface(f, q.x, q.y, z0) + off; });
    const k = kit(), d = new T3.CatmullRomCurve3(v);
    k.add(new T3.TubeGeometry(d, v.length, r, 5), color);
    [v[0], v[v.length - 1]].forEach((q) => k.add(new T3.SphereGeometry(r, 6, 4), color, [q.x, q.y, q.z]));
    return k.geo();
  }

  /* ---------- merge kit ---------- */
  const M = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), V = new T3.Vector3(), W = new T3.Vector3(), N3 = new T3.Matrix3();
  function kit() {
    const pos = [], nor = [], clr = [], idx = [];
    const K = {
      add(G, color, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
        const sc = Array.isArray(s) ? s : [s, s, s], base = pos.length / 3;
        M.compose(V.set(...p), Q.setFromEuler(E.set(...r)), W.set(...sc)); N3.getNormalMatrix(M);
        const a = G.attributes, c = color ? col(color) : null;
        for (let i = 0; i < a.position.count; i++) {
          V.fromBufferAttribute(a.position, i).applyMatrix4(M); pos.push(V.x, V.y, V.z);
          V.fromBufferAttribute(a.normal, i).applyMatrix3(N3).normalize(); nor.push(V.x, V.y, V.z);
          c ? clr.push(c.r, c.g, c.b) : a.color ? clr.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)) : clr.push(1, 1, 1);
        }
        const flip = sc[0] * sc[1] * sc[2] < 0, I = G.index;
        const count = I ? I.count : a.position.count;
        for (let i = 0; i < count; i += 3) {
          const x = I ? I.getX(i) : i, y = I ? I.getX(i + 1) : i + 1, z = I ? I.getX(i + 2) : i + 2;
          flip ? idx.push(base + x, base + z, base + y) : idx.push(base + x, base + y, base + z);
        }
        return K;
      },
      geo() {
        const g = new T3.BufferGeometry();
        g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new T3.Float32BufferAttribute(nor, 3));
        g.setAttribute('color', new T3.Float32BufferAttribute(clr, 3));
        g.setIndex(idx); return g;
      },
      mesh(o) { return toy(K.geo(), o); },
    };
    return K;
  }

  /* ---------- primitives (cached) ---------- */
  const memo = {}, once = (k, f) => memo[k] || (memo[k] = f());
  const G = {
    ball: () => once('ball', () => (S.lite ? new T3.SphereGeometry(1, 14, 9) : new T3.SphereGeometry(1, 20, 14))),
    /* rounded box */
    box: (w, h, d, r = 0.06, s = 2) => once(`b${w},${h},${d},${r}`, () => {
      r = min(r, w / 2, h / 2, d / 2); if (S.lite || r < 0.035) s = 1;
      const g = new T3.BoxGeometry(1, 1, 1, s * 2 + 1, s * 2 + 1, s * 2 + 1), p = g.attributes.position, n = g.attributes.normal;
      const m = s * 2 + 1, H = [w / 2 - r, h / 2 - r, d / 2 - r];
      for (let i = 0; i < p.count; i++) {
        const q = [p.getX(i), p.getY(i), p.getZ(i)], c = [], e = [];
        q.forEach((x, a) => {
          const g0 = Math.round((x + 0.5) * m), side = g0 <= s ? -1 : 1, t = side < 0 ? 1 - g0 / s : (g0 - s - 1) / s;
          c[a] = side * H[a]; e[a] = side * Math.tan((t * PI) / 4);
        });
        const l = len(...e) || 1;
        p.setXYZ(i, c[0] + (e[0] / l) * r, c[1] + (e[1] / l) * r, c[2] + (e[2] / l) * r);
        n.setXYZ(i, e[0] / l, e[1] / l, e[2] / l);
      }
      return g;
    }),
    /* rounded cylinder / cone, base at y=0 */
    cyl: (r0, r1, h, b = 0.04, s = S.lite ? 16 : 24) => once(`c${r0},${r1},${h},${b},${s}`, () => {
      const v = [new T3.Vector2(0.0001, 0)]; b = min(b, h / 2, r0, max(r1, 0.001));
      for (let i = 0; i <= 3; i++) { const a = (i / 3) * PI / 2; v.push(new T3.Vector2(r0 - b + sin(a) * b, b - cos(a) * b)); }
      for (let i = 0; i <= 3; i++) { const a = (i / 3) * PI / 2; v.push(new T3.Vector2(r1 - b + cos(a) * b, h - b + sin(a) * b)); }
      v.push(new T3.Vector2(0.0001, h));
      return new T3.LatheGeometry(v, s);
    }),
    tor: (R, r, arc = PI * 2) => once(`t${R},${r},${arc}`, () => new T3.TorusGeometry(R, r, 8, 36, arc)),
    lathe: (pts, s = 32) => new T3.LatheGeometry(new T3.SplineCurve(pts.map((p) => new T3.Vector2(...p))).getPoints(pts.length * 4), s),
  };

  /* ---------- materials ---------- */
  const ramp = (() => {
    const n = 128, d = new Uint8Array(n);
    for (let i = 0; i < n; i++) d[i] = 255 * smooth(seg(i / (n - 1), 0.36, 0.8));
    const t = new T3.DataTexture(d, n, 1, T3.RedFormat); t.minFilter = t.magFilter = T3.LinearFilter; t.needsUpdate = true; return t;
  })();
  const shared = { rim: { value: new T3.Color('#ffffff') }, rimK: { value: 0.12 }, ink: { value: 0.016 } };
  function toon(o = {}) {
    const m = new T3.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, ...o });
    m.onBeforeCompile = (s) => {
      s.uniforms.uRim = shared.rim; s.uniforms.uRimK = shared.rimK;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uRimK;')
        .replace('#include <opaque_fragment>', `float fr = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.5);
          outgoingLight += uRim * uRimK * fr * (0.4 + 0.6 * saturate(normal.y + 0.4));\n#include <opaque_fragment>`);
    };
    return m;
  }
  const inks = {};
  const ink = (hex = INK, w = 1) => inks[hex + w] || (inks[hex + w] = new T3.ShaderMaterial({
    side: T3.BackSide, fog: true,
    uniforms: { ...T3.UniformsUtils.clone(T3.UniformsLib.fog), uC: { value: col(hex) }, uW: shared.ink, uK: { value: w } },
    vertexShader: `uniform float uW, uK;\n#include <common>\n#include <fog_pars_vertex>
      void main(){ mat4 m = modelMatrix;
      #ifdef USE_INSTANCING
        m = modelMatrix * instanceMatrix;
      #endif
      vec4 wp = m * vec4(position, 1.0); float s = length(m[1].xyz);
      wp.xyz += normalize(mat3(m) * normal + 1e-6) * uW * uK * min(1.0, s * 2.0);
      vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uC;\n#include <common>\n#include <fog_pars_fragment>
      void main(){ gl_FragColor = vec4(uC, 1.0);
      #include <colorspace_fragment>
      #include <fog_fragment>
      }`,
  }));
  const plain = toon();

  /* a finished toy: toon mesh + ink outline */
  function toy(geo, { line = INK, w = 1, mat = plain, cast = true, recv = true } = {}) {
    const m = new T3.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv;
    if (line) { const o = new T3.Mesh(geo, ink(line, w)); o.matrixAutoUpdate = false; m.add(o); m.userData.ink = o; }
    return m;
  }
  const group = (...c) => { const g = new T3.Group(); c.length && g.add(...c); return g; };

  /* canvas picture on a plane */
  const pictures = [], repaint = () => pictures.forEach((f) => f()); /* after a language change */
  function picture(w, h, draw, px = 256) {
    const c = document.createElement('canvas'); c.width = w * px; c.height = h * px;
    const g = c.getContext('2d'); g.scale(px, px); g.translate(w / 2, h / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = g.lineJoin = 'round';
    const paintIt = () => { g.clearRect(-w / 2, -h / 2, w, h); g.save(); draw(g); g.restore(); }; paintIt();
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; pictures.push(() => { paintIt(); t.needsUpdate = true; });
    const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    return m;
  }
  const FONT = '"Zen Maru Gothic","Hiragino Maru Gothic ProN","Yu Gothic","Meiryo",sans-serif';

  Object.assign(S, { clamp, lerp, seg, smooth, ease, pop, fade, rnd, track, col, INK, D, sculpt, paint, decal, stroke, onSurface, kit, G, toon, ink, plain, toy, group, picture, repaint, shared, once, FONT });
})();
